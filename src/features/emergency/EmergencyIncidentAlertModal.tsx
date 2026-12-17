import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  HeartPulse,
  MapPin,
  Navigation,
  Phone,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import type { AuthUser, School, Student, Teacher } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { getSupabaseClient } from '../../services/supabase/client';
import {
  canUserManageEmergencyIncident,
  EMERGENCY_STATUS_META,
  fetchEmergencyIncidentById,
  getEmergencyRoleLabel,
  getIncidentTypeLabel,
  normalizeEmergencyIncidentRow,
  parseLocationContext,
  resolveReporterEmergencyContext,
  transitionEmergencyIncidentStatus,
  upsertLocalEmergencyIncident,
  type EmergencyIncidentRecord,
  type EmergencyIncidentStatus,
} from '../../lib/emergencySos';

interface EmergencyIncidentAlertModalProps {
  incidentId: string | null;
  onClose: () => void;
  lang: 'th' | 'en';
  currentUser: AuthUser | null;
  activeSchool: School;
  students?: Student[];
  teachers?: Teacher[];
}

const PROGRESS_STEPS: Array<{
  status: Exclude<EmergencyIncidentStatus, 'cancelled'>;
  labelTh: string;
  labelEn: string;
}> = [
  { status: 'open', labelTh: 'แจ้งเหตุ', labelEn: 'Reported' },
  { status: 'acknowledged', labelTh: 'รับเรื่อง', labelEn: 'Acknowledged' },
  { status: 'responding', labelTh: 'กำลังเข้าช่วย', labelEn: 'Responding' },
  { status: 'resolved', labelTh: 'เสร็จสิ้น', labelEn: 'Resolved' },
];

export const EmergencyIncidentAlertModal: React.FC<EmergencyIncidentAlertModalProps> = ({
  incidentId,
  onClose,
  lang,
  currentUser,
  activeSchool,
  students = [],
  teachers = [],
}) => {
  const [incident, setIncident] = useState<EmergencyIncidentRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [evidenceUrls, setEvidenceUrls] = useState<Array<{ kind: string; url: string; name?: string }>>([]);
  const [busyAction, setBusyAction] = useState<EmergencyIncidentStatus | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [copiedCoords, setCopiedCoords] = useState(false);

  useEffect(() => {
    if (!incidentId) {
      setIncident(null);
      setEvidenceUrls([]);
      setActionError(null);
      setResolutionNote('');
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    setActionError(null);

    void fetchEmergencyIncidentById(activeSchool.id, incidentId).then((loaded) => {
      if (!active) return;
      setIncident(loaded);
      setResolutionNote(loaded?.resolution_note || '');
      setLoading(false);
    });

    const handleLocalUpdate = (event: Event) => {
      const detail = (event as CustomEvent<{ incidentId?: string; incident?: EmergencyIncidentRecord }>).detail;
      if (detail?.incidentId === incidentId && detail.incident) {
        setIncident(detail.incident);
        setLoading(false);
      }
    };
    window.addEventListener('eduverse:emergency-updated', handleLocalUpdate);

    const client = getSupabaseClient();
    const channel = client
      ? client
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
              if (!active || !payload.new) return;
              const normalized = normalizeEmergencyIncidentRow(
                payload.new as Record<string, unknown>
              );
              upsertLocalEmergencyIncident(normalized, { emit: false });
              setIncident(normalized);
              setLoading(false);
            }
          )
          .subscribe()
      : null;

    return () => {
      active = false;
      window.removeEventListener('eduverse:emergency-updated', handleLocalUpdate);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [incidentId, activeSchool.id]);

  useEffect(() => {
    if (!incident) {
      setEvidenceUrls([]);
      return;
    }

    const fallbackLocal = (incident.local_evidence || []).map((item) => ({
      kind: item.kind,
      url: item.dataUrl,
      name: item.name,
    }));

    if (incident.evidence_paths.length === 0) {
      setEvidenceUrls(fallbackLocal);
      return;
    }

    let active = true;
    const client = getSupabaseClient();
    if (!client) {
      setEvidenceUrls(fallbackLocal);
      return;
    }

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
      if (!active) return;
      const remoteUrls = items.filter((item): item is { kind: string; url: string } =>
        Boolean(item)
      );
      setEvidenceUrls(remoteUrls.length > 0 ? remoteUrls : fallbackLocal);
    });

    return () => {
      active = false;
    };
  }, [incident]);

  const parsedContext = useMemo(
    () =>
      incident
        ? parseLocationContext(incident.location_error, incident.place_note, incident.detail_note)
        : { placeNote: '', detailNote: '', gpsError: '' },
    [incident]
  );

  const reporterContext = useMemo(
    () =>
      incident ? resolveReporterEmergencyContext(incident, students, teachers) : {},
    [incident, students, teachers]
  );

  const canManage = canUserManageEmergencyIncident(currentUser?.role);
  const isReporter = Boolean(incident && currentUser && incident.reporter_user_id === currentUser.id);
  const statusMeta = incident ? EMERGENCY_STATUS_META[incident.status] : null;
  const incidentLabel = incident ? getIncidentTypeLabel(incident.incident_type, lang) : '';

  const activeStepIndex = useMemo(() => {
    if (!incident) return 0;
    if (incident.status === 'cancelled') return -1;
    return PROGRESS_STEPS.findIndex((s) => s.status === incident.status);
  }, [incident]);

  const createdTimeText = incident
    ? new Date(incident.created_at).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '';

  const locationUrl =
    incident?.latitude != null && incident.longitude != null
      ? `https://www.google.com/maps?q=${incident.latitude},${incident.longitude}`
      : null;

  const handleTransition = async (
    nextStatus: 'acknowledged' | 'responding' | 'resolved' | 'cancelled'
  ) => {
    if (!incident || !currentUser || busyAction) return;
    setBusyAction(nextStatus);
    setActionError(null);

    const { incident: updated, error } = await transitionEmergencyIncidentStatus({
      incident,
      nextStatus,
      currentUser,
      schoolId: activeSchool.id,
      resolutionNote,
      lang,
    });

    if (error) {
      setActionError(
        lang === 'th'
          ? `อัปเดตสถานะไม่สำเร็จ: ${error}`
          : `Could not update status: ${error}`
      );
    } else {
      setIncident(updated);
    }
    setBusyAction(null);
  };

  const handleCopyCoordinates = async () => {
    if (!incident || incident.latitude == null || incident.longitude == null) return;
    const text = `${incident.latitude.toFixed(6)}, ${incident.longitude.toFixed(6)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCoords(true);
      window.setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const headerToneSurface = !statusMeta
    ? 'border-[var(--color-border)] bg-[var(--color-card-subtle)]'
    : statusMeta.tone === 'danger'
      ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40'
      : statusMeta.tone === 'warning'
        ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35'
        : statusMeta.tone === 'info'
          ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/35'
          : statusMeta.tone === 'success'
            ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35'
            : 'border-[var(--color-border)] bg-[var(--color-card-subtle)]';

  return (
    <BaseModal
      isOpen={Boolean(incidentId)}
      onClose={onClose}
      title={lang === 'th' ? 'ศูนย์ติดตามเหตุฉุกเฉิน SOS' : 'Emergency Incident Response'}
      subtitle={incident ? `${lang === 'th' ? 'เคส' : 'Case'} ${incident.id}` : undefined}
      icon={<ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
      maxWidthClass="max-w-xl"
      showMobileHandle
      role="alertdialog"
      bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4"
    >
      {loading && !incident ? (
        <div className="py-10 space-y-3">
          <div className="skeleton-shimmer h-24 rounded-2xl" />
          <div className="skeleton-shimmer h-16 rounded-xl" />
          <div className="skeleton-shimmer h-12 rounded-xl" />
        </div>
      ) : !incident ? (
        <div className="py-10 text-center space-y-3">
          <AlertTriangle className="w-11 h-11 mx-auto text-amber-500" />
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[var(--color-text-title)]">
              {lang === 'th' ? 'ไม่พบข้อมูลเหตุฉุกเฉินนี้' : 'Emergency incident not found'}
            </h3>
            <p className="text-xs text-[var(--color-text-muted)] max-w-sm mx-auto">
              {lang === 'th'
                ? 'เคสอาจถูกลบหรือบัญชีของคุณไม่มีสิทธิ์เข้าถึงข้อมูลเหตุการณ์ในโรงเรียนนี้'
                : 'This record may no longer exist or is outside your school access scope.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
          >
            {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
          </button>
        </div>
      ) : (
        <>
          {/* Summary Banner */}
          <div className={`rounded-2xl border p-4 space-y-2 ${headerToneSurface}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--color-text-title)]">
                <span
                  className={`w-2 h-2 rounded-full ${
                    incident.status === 'open'
                      ? 'bg-rose-600 animate-pulse'
                      : incident.status === 'acknowledged'
                        ? 'bg-amber-500'
                        : incident.status === 'responding'
                          ? 'bg-sky-500'
                          : incident.status === 'resolved'
                            ? 'bg-emerald-500'
                            : 'bg-slate-400'
                  }`}
                />
                <span>{lang === 'th' ? statusMeta?.labelTh : statusMeta?.labelEn}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {createdTimeText}
              </span>
            </div>

            <div>
              <h3 className="text-lg font-black text-[var(--color-text-title)] leading-snug">
                {incidentLabel}
              </h3>
              <p className="text-sm font-bold text-[var(--color-text-body)] mt-0.5">
                {incident.reporter_name}
                <span className="font-normal text-[var(--color-text-muted)]">
                  {' '}
                  · {getEmergencyRoleLabel(incident.reporter_role, lang)}
                  {reporterContext.roomLabel ? ` · ${reporterContext.roomLabel}` : ''}
                </span>
              </p>
            </div>

            {/* Lifecycle Stepper */}
            {incident.status !== 'cancelled' ? (
              <div className="pt-2 grid grid-cols-4 gap-1.5">
                {PROGRESS_STEPS.map((step, index) => {
                  const completed = index <= activeStepIndex;
                  const current = index === activeStepIndex;
                  return (
                    <div key={step.status} className="space-y-1">
                      <div
                        className={`h-1.5 rounded-full transition-colors ${
                          completed
                            ? incident.status === 'resolved'
                              ? 'bg-emerald-500'
                              : 'bg-rose-600 dark:bg-rose-500'
                            : 'bg-black/10 dark:bg-white/10'
                        }`}
                      />
                      <div
                        className={`text-[10px] truncate ${
                          current
                            ? 'font-extrabold text-[var(--color-text-title)]'
                            : completed
                              ? 'font-semibold text-[var(--color-text-body)]'
                              : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {lang === 'th' ? step.labelTh : step.labelEn}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
                <XCircle className="w-4 h-4 shrink-0" />
                <span>
                  {incident.resolution_note ||
                    (lang === 'th' ? 'เคสนี้ถูกยกเลิกแล้ว' : 'This incident was cancelled.')}
                </span>
              </div>
            )}
          </div>

          {/* Location & Situation Context */}
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                {lang === 'th' ? 'สถานที่และรายละเอียดเหตุการณ์' : 'Location & Incident Context'}
              </span>
              {incident.latitude != null && incident.longitude != null && (
                <button
                  type="button"
                  onClick={() => void handleCopyCoordinates()}
                  className="h-7 px-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[11px] font-semibold text-[var(--color-text-body)] hover:text-[var(--color-text-title)] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedCoords ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span>{lang === 'th' ? 'คัดลอกแล้ว' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>{lang === 'th' ? 'คัดลอกพิกัด' : 'Copy GPS'}</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {parsedContext.placeNote && (
              <div className="text-xs text-[var(--color-text-title)] font-semibold">
                {lang === 'th' ? 'จุดเกิดเหตุ:' : 'Place:'} {parsedContext.placeNote}
              </div>
            )}

            {parsedContext.detailNote && (
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs text-[var(--color-text-body)]">
                {parsedContext.detailNote}
              </div>
            )}

            {locationUrl && incident.latitude != null && incident.longitude != null ? (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span className="text-xs font-medium text-[var(--color-text-body)] tabular-nums">
                  {incident.latitude.toFixed(6)}, {incident.longitude.toFixed(6)}
                  {incident.location_accuracy_meters
                    ? ` (±${incident.location_accuracy_meters} ${lang === 'th' ? 'ม.' : 'm'})`
                    : ''}
                </span>
                <a
                  href={locationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'เปิดแผนที่นำทาง' : 'Open Map'}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : (
              <div className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2">
                {parsedContext.gpsError ||
                  (lang === 'th'
                    ? 'ไม่มีพิกัด GPS จากอุปกรณ์ผู้แจ้ง'
                    : 'No GPS coordinates captured from reporter device')}
              </div>
            )}
          </div>

          {/* Reporter Emergency Contact & Health Info */}
          {(reporterContext.emergencyPhone ||
            reporterContext.bloodType ||
            reporterContext.allergies?.length ||
            reporterContext.chronicDiseases?.length ||
            reporterContext.homeroomTeacherNames?.length) && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                  <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  {lang === 'th' ? 'ข้อมูลติดต่อฉุกเฉินและสุขภาพ' : 'Safety & Emergency Contact'}
                </span>
                {reporterContext.bloodType && (
                  <span className="text-xs font-extrabold text-rose-700 dark:text-rose-300">
                    {lang === 'th' ? `กรุ๊ปเลือด ${reporterContext.bloodType}` : `Blood ${reporterContext.bloodType}`}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-body)]">
                <div className="space-y-0.5 min-w-0">
                  {reporterContext.emergencyContactName && (
                    <div>
                      {lang === 'th' ? 'ผู้ติดต่อ:' : 'Contact:'}{' '}
                      <strong className="text-[var(--color-text-title)]">
                        {reporterContext.emergencyContactName}
                      </strong>
                    </div>
                  )}
                  {reporterContext.homeroomTeacherNames &&
                    reporterContext.homeroomTeacherNames.length > 0 && (
                      <div className="text-[var(--color-text-muted)]">
                        {lang === 'th' ? 'ครูที่ปรึกษา:' : 'Homeroom:'}{' '}
                        {reporterContext.homeroomTeacherNames.join(', ')}
                      </div>
                    )}
                </div>
                {reporterContext.emergencyPhone && (
                  <a
                    href={`tel:${reporterContext.emergencyPhone.replace(/[^0-9+]/g, '')}`}
                    className="h-9 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{reporterContext.emergencyPhone}</span>
                  </a>
                )}
              </div>

              {(reporterContext.allergies?.length || reporterContext.chronicDiseases?.length) ? (
                <div className="text-[11px] text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3 py-2 space-y-0.5">
                  {reporterContext.allergies && reporterContext.allergies.length > 0 && (
                    <div>
                      {lang === 'th' ? 'แพ้ยา/อาหาร:' : 'Allergies:'}{' '}
                      {reporterContext.allergies.join(', ')}
                    </div>
                  )}
                  {reporterContext.chronicDiseases && reporterContext.chronicDiseases.length > 0 && (
                    <div>
                      {lang === 'th' ? 'โรคประจำตัว:' : 'Conditions:'}{' '}
                      {reporterContext.chronicDiseases.join(', ')}
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* Evidence Attachments */}
          {evidenceUrls.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'หลักฐานที่แนบมา' : 'Attached evidence'}
              </div>
              <div className="space-y-2">
                {evidenceUrls.map((evidence, index) => (
                  <div
                    key={`${evidence.url}-${index}`}
                    className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                  >
                    {evidence.kind === 'photo' ? (
                      <a href={evidence.url} target="_blank" rel="noopener noreferrer">
                        <img
                          src={evidence.url}
                          alt={evidence.name || `Emergency evidence ${index + 1}`}
                          className="w-full max-h-[320px] object-contain bg-slate-950"
                        />
                      </a>
                    ) : evidence.kind === 'video' ? (
                      <video
                        src={evidence.url}
                        controls
                        preload="metadata"
                        className="w-full max-h-[320px] bg-slate-950"
                      />
                    ) : (
                      <audio src={evidence.url} controls preload="metadata" className="w-full p-2" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Resolution / Outcome Note */}
          {incident.status === 'resolved' && incident.resolution_note && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
              <div className="font-bold">
                {lang === 'th' ? 'บันทึกผลการช่วยเหลือ' : 'Resolution summary'}
              </div>
              <p className="mt-0.5">{incident.resolution_note}</p>
            </div>
          )}

          {actionError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-medium text-rose-900 dark:text-rose-200"
            >
              {actionError}
            </div>
          )}

          {/* Staff Lifecycle Controls */}
          {canManage && incident.status !== 'resolved' && incident.status !== 'cancelled' && (
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-3">
              {(incident.status === 'acknowledged' || incident.status === 'responding') && (
                <div className="space-y-1.5">
                  <label
                    htmlFor="sos-resolution-note"
                    className="block text-xs font-bold text-[var(--color-text-title)]"
                  >
                    {lang === 'th'
                      ? 'บันทึกการช่วยเหลือ / หมายเหตุปิดเคส (ไม่บังคับ)'
                      : 'Response / resolution note (optional)'}
                  </label>
                  <input
                    id="sos-resolution-note"
                    type="text"
                    maxLength={220}
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    placeholder={
                      lang === 'th'
                        ? 'เช่น ปฐมพยาบาลเรียบร้อย แจ้งผู้ปกครองรับทราบแล้ว'
                        : 'e.g. First aid provided, guardian notified'
                    }
                    className="w-full h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs text-[var(--color-text-title)]"
                  />
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                {incident.status === 'open' && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleTransition('acknowledged')}
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>
                      {busyAction === 'acknowledged'
                        ? lang === 'th'
                          ? 'กำลังรับเรื่อง...'
                          : 'Acknowledging...'
                        : lang === 'th'
                          ? 'รับเรื่องทันที'
                          : 'Acknowledge Case'}
                    </span>
                  </button>
                )}

                {(incident.status === 'open' || incident.status === 'acknowledged') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleTransition('responding')}
                    className={`flex-1 min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60 ${
                      incident.status === 'acknowledged'
                        ? 'bg-sky-600 hover:bg-sky-700 text-white'
                        : 'border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/40 text-sky-900 dark:text-sky-200 hover:bg-sky-100 dark:hover:bg-sky-950/70'
                    }`}
                  >
                    <Navigation className="w-4 h-4" />
                    <span>
                      {busyAction === 'responding'
                        ? lang === 'th'
                          ? 'กำลังอัปเดต...'
                          : 'Updating...'
                        : lang === 'th'
                          ? 'กำลังเข้าช่วยเหลือ'
                          : 'En Route / Responding'}
                    </span>
                  </button>
                )}

                {(incident.status === 'acknowledged' || incident.status === 'responding') && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleTransition('resolved')}
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {busyAction === 'resolved'
                        ? lang === 'th'
                          ? 'กำลังปิดเคส...'
                          : 'Resolving...'
                        : lang === 'th'
                          ? 'ปิดเคสเรียบร้อย'
                          : 'Mark Resolved'}
                    </span>
                  </button>
                )}
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={() => void handleTransition('cancelled')}
                  className="text-[11px] font-semibold text-[var(--color-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                >
                  {lang === 'th' ? 'ยกเลิกเคส (แจ้งซ้ำ / แจ้งผิดพลาด)' : 'Cancel as duplicate / false alarm'}
                </button>
              </div>
            </div>
          )}

          {/* Reporter Cancel Option */}
          {!canManage && isReporter && incident.status !== 'resolved' && incident.status !== 'cancelled' && (
            <div className="flex flex-col sm:flex-row gap-2">
              <a
                href="tel:1669"
                className="flex-1 min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4" />
                <span>{lang === 'th' ? 'โทร 1669 (การแพทย์ฉุกเฉิน)' : 'Call 1669 (Medical EMS)'}</span>
              </a>
              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleTransition('cancelled')}
                className="min-h-[44px] px-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-body)] cursor-pointer disabled:opacity-60"
              >
                {busyAction === 'cancelled'
                  ? lang === 'th'
                    ? 'กำลังยกเลิก...'
                    : 'Cancelling...'
                  : lang === 'th'
                    ? 'ยกเลิกเคส (แจ้งผิดพลาด)'
                    : 'Cancel SOS'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[40px] rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-body)] cursor-pointer transition"
          >
            {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
          </button>
        </>
      )}
    </BaseModal>
  );
};
