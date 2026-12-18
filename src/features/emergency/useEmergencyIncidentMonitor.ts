import { useCallback, useEffect, useRef, useState } from 'react';
import {
  canUserManageEmergencyIncident,
  EMERGENCY_BROADCAST_CHANNEL,
  EMERGENCY_LOCAL_STORAGE_KEY,
  fetchEmergencyIncidentsForSchool,
  normalizeEmergencyIncidentRow,
  playEmergencySiren,
  shouldAutoOpenEmergencyPopup,
  upsertLocalEmergencyIncident,
  type EmergencyIncidentRecord,
} from '../../lib/emergencySos';
import { getSupabaseClient } from '../../services/supabase/client';
import type { AuthUser, Teacher } from '../../types';

interface UseEmergencyIncidentMonitorParams {
  currentUser: AuthUser | null | undefined;
  schoolId: string | undefined;
  teachers?: readonly Teacher[];
  ownStudentIds?: readonly string[];
}

const EMPTY_TEACHERS: readonly Teacher[] = [];
const EMPTY_STUDENT_IDS: readonly string[] = [];

function areIncidentListsEqual(
  prev: readonly EmergencyIncidentRecord[],
  next: readonly EmergencyIncidentRecord[]
): boolean {
  if (prev.length !== next.length) return false;
  for (let i = 0; i < prev.length; i++) {
    const a = prev[i];
    const b = next[i];
    if (
      a.id !== b.id ||
      a.status !== b.status ||
      a.acknowledged_at !== b.acknowledged_at ||
      a.resolved_at !== b.resolved_at ||
      a.resolution_note !== b.resolution_note
    ) {
      return false;
    }
  }
  return true;
}

function triggerCriticalAlertFeedback(): void {
  playEmergencySiren();
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate([320, 120, 320, 120, 480]);
    } catch {
      // Ignore vibration permission restrictions
    }
  }
}

export function useEmergencyIncidentMonitor({
  currentUser,
  schoolId,
  teachers = EMPTY_TEACHERS,
  ownStudentIds = EMPTY_STUDENT_IDS,
}: UseEmergencyIncidentMonitorParams) {
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);
  const [openIncidents, setOpenIncidents] = useState<EmergencyIncidentRecord[]>([]);
  const seenIncidentIdsRef = useRef<Set<string>>(new Set());
  const urlCheckedRef = useRef(false);

  // Keep latest objects in refs so effects & callbacks never loop on array identity changes
  const currentUserRef = useRef(currentUser);
  currentUserRef.current = currentUser;
  const teachersRef = useRef(teachers);
  teachersRef.current = teachers;
  const ownStudentIdsRef = useRef(ownStudentIds);
  ownStudentIdsRef.current = ownStudentIds;

  const userId = currentUser?.id || '';
  const userRole = currentUser?.role;
  const canManage = canUserManageEmergencyIncident(userRole);

  const openIncident = useCallback((incidentId: string) => {
    if (!incidentId) return;
    seenIncidentIdsRef.current.add(incidentId);
    setActiveIncidentId(incidentId);
  }, []);

  const closeIncident = useCallback(() => {
    setActiveIncidentId(null);
  }, []);

  const triggerCriticalPopupIfEligible = useCallback(
    (incident: EmergencyIncidentRecord) => {
      const user = currentUserRef.current;
      if (
        shouldAutoOpenEmergencyPopup({
          incident,
          currentUser: user,
          teachers: teachersRef.current,
          ownStudentIds: ownStudentIdsRef.current,
          seenIds: seenIncidentIdsRef.current,
        })
      ) {
        seenIncidentIdsRef.current.add(incident.id);
        setActiveIncidentId((prev) => prev || incident.id);
        triggerCriticalAlertFeedback();
      }
    },
    []
  );

  const refreshOpenIncidents = useCallback(async () => {
    const user = currentUserRef.current;
    if (!user || !schoolId) {
      setOpenIncidents((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const items = await fetchEmergencyIncidentsForSchool({
      schoolId,
      currentUser: user,
      teachers: teachersRef.current,
      ownStudentIds: ownStudentIdsRef.current,
      includeClosed: false,
    });

    setOpenIncidents((prev) => (areIncidentListsEqual(prev, items) ? prev : items));

    for (const item of items) {
      if (
        shouldAutoOpenEmergencyPopup({
          incident: item,
          currentUser: user,
          teachers: teachersRef.current,
          ownStudentIds: ownStudentIdsRef.current,
          seenIds: seenIncidentIdsRef.current,
        })
      ) {
        seenIncidentIdsRef.current.add(item.id);
        setActiveIncidentId((prev) => prev || item.id);
        triggerCriticalAlertFeedback();
        break;
      }
    }
  }, [schoolId]);

  // Reset per-session seen cache when authenticated account or school changes
  useEffect(() => {
    seenIncidentIdsRef.current.clear();
    setActiveIncidentId(null);
  }, [userId, schoolId]);

  // Handle ?emergency=<id> deep links on mount
  useEffect(() => {
    if (urlCheckedRef.current || typeof window === 'undefined' || !userId || !schoolId) {
      return;
    }
    urlCheckedRef.current = true;
    try {
      const sp = new URLSearchParams(window.location.search);
      const deepIncidentId = sp.get('emergency')?.trim();
      if (deepIncidentId) {
        seenIncidentIdsRef.current.add(deepIncidentId);
        setActiveIncidentId(deepIncidentId);
      }
    } catch {
      // Ignore malformed URL query
    }
  }, [userId, schoolId]);

  // Re-check open emergencies when teacher/student list changes after async school load
  useEffect(() => {
    if (!userId || !schoolId) return;
    void refreshOpenIncidents();
  }, [userId, schoolId, canManage, teachers.length, ownStudentIds.length, refreshOpenIncidents]);

  // Listen for instant in-app, cross-tab BroadcastChannel, and localStorage events
  useEffect(() => {
    if (!userId || !schoolId) return;

    const handleOpenEmergency = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      if (typeof detail?.incidentId === 'string' && detail.incidentId) {
        openIncident(detail.incidentId);
      }
    };

    const handleNotification = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      const metadata =
        detail?.metadata && typeof detail.metadata === 'object'
          ? (detail.metadata as Record<string, unknown>)
          : {};
      const incidentId =
        typeof detail?.incidentId === 'string'
          ? detail.incidentId
          : typeof metadata.incidentId === 'string'
            ? metadata.incidentId
            : null;
      if (!incidentId || !canManage) return;

      const reporterUserId =
        typeof metadata.reporterUserId === 'string' ? metadata.reporterUserId : '';
      if (reporterUserId && reporterUserId === userId) return;

      const notifSchool =
        typeof detail?.schoolId === 'string'
          ? detail.schoolId
          : typeof metadata.schoolId === 'string'
            ? metadata.schoolId
            : schoolId;
      if (notifSchool && notifSchool !== schoolId) return;

      // Refresh from local/remote cache so we validate role & target access before auto-popping
      void refreshOpenIncidents();
    };

    const handleEmergencyPayload = (detail?: {
      schoolId?: string;
      incidentId?: string;
      incident?: EmergencyIncidentRecord;
    }) => {
      if (!detail || (detail.schoolId && detail.schoolId !== schoolId)) return;
      if (detail.incident) {
        upsertLocalEmergencyIncident(detail.incident, { emit: false });
        triggerCriticalPopupIfEligible(detail.incident);
      }
      void refreshOpenIncidents();
    };

    const handleEmergencyUpdated = (event: Event) => {
      handleEmergencyPayload(
        (event as CustomEvent<{
          schoolId?: string;
          incidentId?: string;
          incident?: EmergencyIncidentRecord;
        }>).detail
      );
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === EMERGENCY_LOCAL_STORAGE_KEY) {
        void refreshOpenIncidents();
      }
    };

    const handleFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshOpenIncidents();
      }
    };

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel(EMERGENCY_BROADCAST_CHANNEL);
        bc.onmessage = (msg) => {
          handleEmergencyPayload(
            msg.data as {
              schoolId?: string;
              incidentId?: string;
              incident?: EmergencyIncidentRecord;
            }
          );
        };
      }
    } catch {
      bc = null;
    }

    window.addEventListener('eduverse:open-emergency', handleOpenEmergency);
    window.addEventListener('eduverse:notification', handleNotification);
    window.addEventListener('eduverse:emergency-updated', handleEmergencyUpdated);
    window.addEventListener('storage', handleStorage);
    window.addEventListener('focus', handleFocusOrVisible);
    document.addEventListener('visibilitychange', handleFocusOrVisible);

    return () => {
      window.removeEventListener('eduverse:open-emergency', handleOpenEmergency);
      window.removeEventListener('eduverse:notification', handleNotification);
      window.removeEventListener('eduverse:emergency-updated', handleEmergencyUpdated);
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleFocusOrVisible);
      document.removeEventListener('visibilitychange', handleFocusOrVisible);
      if (bc) {
        try {
          bc.close();
        } catch {
          // Ignore close error
        }
      }
    };
  }, [userId, schoolId, canManage, openIncident, refreshOpenIncidents, triggerCriticalPopupIfEligible]);

  // Supabase realtime + active fallback polling
  useEffect(() => {
    if (!userId || !schoolId) {
      setOpenIncidents((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    void refreshOpenIncidents();

    const client = getSupabaseClient();
    const channel = client
      ? client
          .channel(`emergency-monitor:${schoolId}:${userId}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'emergency_incidents',
              filter: `school_id=eq.${schoolId}`,
            },
            (payload) => {
              const raw = (payload.new || null) as Record<string, unknown> | null;
              if (raw && typeof raw.id === 'string') {
                const normalized = normalizeEmergencyIncidentRow(raw);
                upsertLocalEmergencyIncident(normalized, { emit: false });
                if (payload.eventType === 'INSERT') {
                  triggerCriticalPopupIfEligible(normalized);
                }
              }
              void refreshOpenIncidents();
            }
          )
          .subscribe()
      : null;

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void refreshOpenIncidents();
      }
    }, 2500);

    return () => {
      window.clearInterval(intervalId);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [userId, schoolId, refreshOpenIncidents, triggerCriticalPopupIfEligible]);

  return {
    activeIncidentId,
    openIncidents,
    openIncidentCount: openIncidents.filter((item) => item.status === 'open').length,
    activeCaseCount: openIncidents.length,
    openIncident,
    closeIncident,
    refreshOpenIncidents,
  };
}
