import { useCallback, useEffect, useRef, useState } from 'react';
import {
  canUserAccessEmergencyIncident,
  canUserManageEmergencyIncident,
  fetchEmergencyIncidentsForSchool,
  normalizeEmergencyIncidentRow,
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

export function useEmergencyIncidentMonitor({
  currentUser,
  schoolId,
  teachers = [],
  ownStudentIds = [],
}: UseEmergencyIncidentMonitorParams) {
  const [activeIncidentId, setActiveIncidentId] = useState<string | null>(null);
  const [openIncidents, setOpenIncidents] = useState<EmergencyIncidentRecord[]>([]);
  const seenIncidentIdsRef = useRef<Set<string>>(new Set());
  const urlCheckedRef = useRef(false);

  const canManage = canUserManageEmergencyIncident(currentUser?.role);

  const openIncident = useCallback((incidentId: string) => {
    if (!incidentId) return;
    seenIncidentIdsRef.current.add(incidentId);
    setActiveIncidentId(incidentId);
  }, []);

  const closeIncident = useCallback(() => {
    setActiveIncidentId(null);
  }, []);

  const refreshOpenIncidents = useCallback(async () => {
    if (!currentUser || !schoolId) {
      setOpenIncidents([]);
      return;
    }
    const items = await fetchEmergencyIncidentsForSchool({
      schoolId,
      currentUser,
      teachers,
      ownStudentIds,
      includeClosed: false,
    });
    setOpenIncidents(items);

    if (canManage) {
      const nextOpen = items.find(
        (item) => item.status === 'open' && !seenIncidentIdsRef.current.has(item.id)
      );
      if (nextOpen) {
        seenIncidentIdsRef.current.add(nextOpen.id);
        setActiveIncidentId((prev) => prev || nextOpen.id);
      }
    }
  }, [currentUser, schoolId, teachers, ownStudentIds, canManage]);

  // Handle ?emergency=<id> deep links on mount
  useEffect(() => {
    if (urlCheckedRef.current || typeof window === 'undefined' || !currentUser || !schoolId) {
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
  }, [currentUser, schoolId]);

  // Listen for in-app events (notification dispatch, NotificationCenter clicks, local SOS state sync)
  useEffect(() => {
    if (!currentUser || !schoolId) return;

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
      const notifSchool =
        typeof detail?.schoolId === 'string'
          ? detail.schoolId
          : typeof metadata.schoolId === 'string'
            ? metadata.schoolId
            : schoolId;
      if (notifSchool && notifSchool !== schoolId) return;
      if (seenIncidentIdsRef.current.has(incidentId)) return;
      seenIncidentIdsRef.current.add(incidentId);
      setActiveIncidentId(incidentId);
    };

    const handleEmergencyUpdated = (event: Event) => {
      const detail = (event as CustomEvent<{ schoolId?: string }>).detail;
      if (detail?.schoolId && detail.schoolId !== schoolId) return;
      void refreshOpenIncidents();
    };

    window.addEventListener('eduverse:open-emergency', handleOpenEmergency);
    window.addEventListener('eduverse:notification', handleNotification);
    window.addEventListener('eduverse:emergency-updated', handleEmergencyUpdated);

    return () => {
      window.removeEventListener('eduverse:open-emergency', handleOpenEmergency);
      window.removeEventListener('eduverse:notification', handleNotification);
      window.removeEventListener('eduverse:emergency-updated', handleEmergencyUpdated);
    };
  }, [currentUser, schoolId, canManage, openIncident, refreshOpenIncidents]);

  // Supabase realtime + fallback polling
  useEffect(() => {
    if (!currentUser || !schoolId) {
      setOpenIncidents([]);
      return;
    }

    void refreshOpenIncidents();

    const client = getSupabaseClient();
    const channel = client
      ? client
          .channel(`emergency-monitor:${schoolId}:${currentUser.id}`)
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
                if (
                  payload.eventType === 'INSERT' &&
                  normalized.status === 'open' &&
                  canManage &&
                  canUserAccessEmergencyIncident(normalized, currentUser, teachers, ownStudentIds) &&
                  !seenIncidentIdsRef.current.has(normalized.id)
                ) {
                  seenIncidentIdsRef.current.add(normalized.id);
                  setActiveIncidentId(normalized.id);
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
    }, 5000);

    return () => {
      window.clearInterval(intervalId);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [currentUser, schoolId, canManage, teachers, ownStudentIds, refreshOpenIncidents]);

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
