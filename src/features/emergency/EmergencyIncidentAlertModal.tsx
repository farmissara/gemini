import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, MapPin, UserCheck } from 'lucide-react';
import type { AuthUser, School } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { getSupabaseClient } from '../../services/supabase/client';
import { appendAuditLog } from '../../lib/auditLog';

interface EmergencyIncidentRow {
  id: string;
  school_id: string;
  reporter_name: string;
  reporter_role: string;
  incident_type: 'danger' | 'medical' | 'violence' | 'accident' | 'other';
  latitude: number | null;
  longitude: number | null;
  location_accuracy_meters: number | null;
  location_error: string | null;
  target_user_ids: string[];
  target_student_ids: string[];
  evidence_paths: string[];
  evidence_types: string[];
  status: 'open' | 'acknowledged' | 'responding' | 'resolved' | 'cancelled';
  created_at: string;
}

interface EmergencyIncidentAlertModalProps {
  incidentId: string | null;
  onClose: () => void;
  lang: 'th' | 'en';
  currentUser: AuthUser | null;
  activeSchool: School;
}

const INCIDENT_LABELS: Record<EmergencyIncidentRow['incident_type'], { th: string; en: string }> = {
  danger: { th: 'อันตราย/ภัยคุกคาม', en: 'Danger or threat' },
  medical: { th: 'เจ็บป่วยฉุกเฉิน', en: 'Medical emergency' },
  violence: { th: 'ถูกทำร้าย/ล่วงละเมิด', en: 'Violence or abuse' },
  accident: { th: 'อุบัติเหตุ', en: 'Accident' },
  other: { th: 'ช่วยเหลือด่วน', en: 'Urgent help' },
};

export const EmergencyIncidentAlertModal: React.FC<EmergencyIncidentAlertModalProps> = ({
  incidentId,
  onClose,
  lang,
  currentUser,
  activeSchool,
}) => {
  const [incident, setIncident] = useState<EmergencyIncidentRow | null>(null);
  const [evidenceUrls, setEvidenceUrls] = useState<Array<{ kind: string; url: string }>>([]);
  const [acknowledging, setAcknowledging] = useState(false);

  useEffect(() => {
    if (!incidentId) {
      setIncident(null);
      setEvidenceUrls([]);
      return;
    }

    let active = true;
    const client = getSupabaseClient();
    if (!client) return;

    const loadIncident = async () => {
      const { data, error } = await client
        .from('emergency_incidents')
        .select('*')
        .eq('id', incidentId)
        .eq('school_id', activeSchool.id)
        .maybeSingle();
      if (!active) return;
      if (error) {
        console.error('Could not load emergency incident:', error.message);
        setIncident(null);
        return;
      }
      setIncident((data || null) as EmergencyIncidentRow | null);
    };

    void loadIncident();

    const channel = client
      .channel(`emergency-incident-modal:${incidentId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'emergency_incidents',
          filter: `id=eq.${incidentId}`,
        },
        (payload) => {
          if (payload.new) setIncident(payload.new as EmergencyIncidentRow);
        }
      )
      .subscribe();

    return () => {
      active = false;
      void client.removeChannel(channel);
    };
  }, [incidentId, activeSchool.id]);

  useEffect(() => {
    if (!incident || incident.evidence_paths.length === 0) {
      setEvidenceUrls([]);
      return;
    }
    let active = true;
    const client = getSupabaseClient();
    if (!client) return;

    void Promise.all(
      incident.evidence_paths.map(async (path, index) => {
        const { data, error } = await client.storage
          .from('emergency-evidence')
          .createSignedUrl(path, 3600);
        if (error || !data?.signedUrl) return null;
        return {
          kind: incident.evidence_types[index] || 'other',
          url: data.signedUrl,
        };
      })
    ).then((items) => {
      if (active) setEvidenceUrls(items.filter((item): item is { kind: string; url: string } => Boolean(item)));
    });

    return () => {
      active = false;
    };
  }, [incident]);

  const label = useMemo(() => {
    if (!incident) return lang === 'th' ? 'เหตุฉุกเฉิน' : 'Emergency';
    const text = INCIDENT_LABELS[incident.incident_type];
    return lang === 'th' ? text.th : text.en;
  }, [incident, lang]);

  const createdTime = incident
    ? new Date(incident.created_at).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '';

  const acknowledge = async () => {
    if (!incident || !currentUser || acknowledging) return;
    setAcknowledging(true);
    const client = getSupabaseClient();
    if (client) {
      const { error } = await client
        .from('emergency_incidents')
        .update({
          status: 'acknowledged',
          acknowledged_at: new Date().toISOString(),
          acknowledged_by: currentUser.id,
        })
        .eq('id', incident.id)
        .eq('school_id', activeSchool.id);
      if (error) {
        console.error('Could not acknowledge emergency incident:', error.message);
        setAcknowledging(false);
        return;
      }
    }
    appendAuditLog(activeSchool.id, {
      actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
      actorRole: currentUser.role,
      actionType: 'emergency_sos',
      targetLabel: incident.reporter_name,
      details: `รับเรื่องฉุกเฉิน ${incident.id} แล้ว`,
    });
    setAcknowledging(false);
  };

  const locationUrl =
    incident?.latitude != null && incident.longitude != null
      ? `https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`
      : null;

  return (
    <BaseModal
      isOpen={Boolean(incidentId)}
      onClose={onClose}
      hideHeader
      title={lang === 'th' ? 'แจ้งเหตุฉุกเฉินด่วน' : 'Emergency Alert'}
      maxWidthClass="max-w-lg"
      showMobileHandle
      fullscreen
      role="alertdialog"
      closeDisabled={incident?.status === 'open'}
      bodyClassName="p-4 sm:p-5 space-y-4 overflow-y-auto"
    >
      {incident ? (
        <>
          <div className="rounded-2xl border-2 border-rose-500 bg-rose-50 dark:bg-rose-950/40 p-4 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto text-rose-700" />
            <p className="mt-2 text-xs font-black text-rose-700">
              {lang === 'th' ? 'เหตุฉุกเฉินกำลังรอการรับเรื่อง' : 'Emergency awaiting response'}
            </p>
            <h2 className="mt-1 text-xl font-black text-[var(--color-text-title)]">{label}</h2>
            <p className="mt-1 text-sm font-bold text-[var(--color-text-body)]">
              {incident.reporter_name}
            </p>
            <p className="text-xs text-[var(--color-text-muted)]">
              {createdTime} · {
                incident.reporter_role === 'student'
                  ? (lang === 'th' ? 'นักเรียน' : 'Student')
                  : incident.reporter_role === 'teacher'
                    ? (lang === 'th' ? 'ครู' : 'Teacher')
                    : incident.reporter_role === 'parent'
                      ? (lang === 'th' ? 'ผู้ปกครอง' : 'Parent')
                      : (lang === 'th' ? 'ผู้บริหาร' : 'Administrator')
              }
            </p>
          </div>

          {locationUrl && (
            <a
              href={locationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full min-h-[52px] rounded-xl border border-sky-300 bg-sky-50 dark:bg-sky-950/30 text-sky-800 dark:text-sky-200 flex items-center justify-center gap-2 px-3 text-sm font-black"
            >
              <MapPin className="w-5 h-5" />
              {lang === 'th' ? 'เปิดพิกัดบนแผนที่' : 'Open location map'}
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          {!locationUrl && incident.location_error && (
            <div className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-3 text-xs font-bold text-amber-900 text-center">
              {lang === 'th'
                ? `ไม่มีพิกัด: ${incident.location_error}`
                : `Location unavailable: ${incident.location_error}`}
            </div>
          )}

          {evidenceUrls.length > 0 && (
            <div className="space-y-2">
              <p className="text-sm font-black text-[var(--color-text-title)]">
                {lang === 'th' ? 'หลักฐานที่แนบมา' : 'Attached evidence'}
              </p>
              {evidenceUrls.map((evidence, index) => (
                <div key={`${evidence.url}-${index}`} className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-black/5">
                  {evidence.kind === 'photo' ? (
                    <a href={evidence.url} target="_blank" rel="noopener noreferrer">
                      <img src={evidence.url} alt={`Emergency evidence ${index + 1}`} className="w-full max-h-[360px] object-contain bg-black" />
                    </a>
                  ) : evidence.kind === 'video' ? (
                    <video src={evidence.url} controls preload="metadata" className="w-full max-h-[360px] bg-black" />
                  ) : (
                    <audio src={evidence.url} controls preload="metadata" className="w-full p-2" />
                  )}
                </div>
              ))}
            </div>
          )}

          {incident.status === 'open' ? (
            <button
              type="button"
              onClick={() => void acknowledge()}
              disabled={acknowledging}
              className="w-full min-h-[56px] rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-base font-black flex items-center justify-center gap-2"
            >
              <UserCheck className="w-5 h-5" />
              {acknowledging
                ? (lang === 'th' ? 'กำลังรับเรื่อง...' : 'Acknowledging...')
                : (lang === 'th' ? 'รับเรื่องและจะช่วยเหลือ' : 'Acknowledge and respond')}
            </button>
          ) : (
            <div className="w-full min-h-[56px] rounded-2xl bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center justify-center gap-2 font-black">
              <CheckCircle2 className="w-5 h-5" />
              {lang === 'th' ? 'มีผู้รับเรื่องแล้ว' : 'Incident acknowledged'}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] text-xs font-bold text-[var(--color-text-muted)]"
          >
            {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
          </button>
        </>
      ) : (
        <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
          {lang === 'th' ? 'กำลังโหลดข้อมูลเหตุฉุกเฉิน...' : 'Loading emergency incident...'}
        </div>
      )}
    </BaseModal>
  );
};
