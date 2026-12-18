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
  Siren,
  UserCheck,
  Volume2,
  X,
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
  playEmergencySiren,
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
  { status: 'open', labelTh: 'แจ้งเหตุฉุกเฉิน', labelEn: 'Reported' },
  { status: 'acknowledged', labelTh: 'รับเรื่องแล้ว', labelEn: 'Acknowledged' },
  { status: 'responding', labelTh: 'กำลังเข้าช่วย', labelEn: 'Responding' },
  { status: 'resolved', labelTh: 'ปิดเคสเรียบร้อย', labelEn: 'Resolved' },
];

function formatElapsedTime(createdAtIso: string, nowMs: number, lang: 'th' | 'en'): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(createdAtIso).getTime()) / 1000));
  if (diffSec < 60) {
    return lang === 'th' ? `${diffSec} วินาทีที่ผ่านมา` : `${diffSec}s ago`;
  }
  const mins = Math.floor(diffSec / 60);
  const secs = diffSec % 60;
  if (mins < 60) {
    return lang === 'th' ? `${mins} นาที ${secs} วินาที` : `${mins}m ${secs}s ago`;
  }
  const hours = Math.floor(mins / 60);
  const remMins = mins % 60;
  return lang === 'th' ? `${hours} ชม. ${remMins} นาที` : `${hours}h ${remMins}m ago`;
}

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
  const [nowMs, setNowMs] = useState(() => Date.now());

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
    setNowMs(Date.now());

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

  // Live 1-second elapsed timer while an incident popup is open
  useEffect(() => {
    if (!incidentId || !incident || incident.status === 'resolved' || incident.status === 'cancelled') {
      return;
    }
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [incidentId, incident?.status]);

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

  const elapsedText = incident ? formatElapsedTime(incident.created_at, nowMs, lang) : '';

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

  const isCriticalOpen = !incident || incident.status === 'open';

  const topAlarmBarClass = !statusMeta || incident?.status === 'open'
    ? 'bg-rose-700 text-white border-b border-rose-800'
    : statusMeta.tone === 'warning'
      ? 'bg-amber-600 text-white border-b border-amber-700'
      : statusMeta.tone === 'info'
        ? 'bg-sky-700 text-white border-b border-sky-800'
        : statusMeta.tone === 'success'
          ? 'bg-emerald-700 text-white border-b border-emerald-800'
          : 'bg-slate-700 text-white border-b border-slate-800';

  const summaryHeroSurface = !statusMeta || incident?.status === 'open'
    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50'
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
      title={lang === 'th' ? 'แจ้งเตือนเหตุฉุกเฉินร้ายแรง SOS' : 'CRITICAL EMERGENCY SOS ALERT'}
      fullscreen
      hideHeader
      zIndexClass="z-[120]"
      role="alertdialog"
      surfaceClassName="bg-[var(--color-canvas)]"
      bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden"
    >
      {/* Full-Width Sticky Critical Alarm Strip */}
      <header className={`no-print shrink-0 px-4 sm:px-6 lg:px-8 py-3.5 shadow-md ${topAlarmBarClass}`}>
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              {isCriticalOpen ? (
                <Siren className="w-6 h-6 text-white animate-pulse" />
              ) : (
                <ShieldAlert className="w-6 h-6 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-white/90">
                  {isCriticalOpen
                    ? lang === 'th'
                      ? 'CRITICAL EMERGENCY ALERT · แจ้งเตือนด่วนเต็มหน้าจอ'
                      : 'CRITICAL EMERGENCY ALERT'
                    : lang === 'th'
                      ? 'ศูนย์ติดตามเหตุฉุกเฉิน SOS'
                      : 'EMERGENCY RESPONSE CENTER'}
                </span>
                {incident && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-black/25 text-white tabular-nums">
                    {elapsedText}
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-xl font-black text-white truncate">
                {incident
                  ? `${incidentLabel} — ${incident.reporter_name}`
                  : lang === 'th'
                    ? 'กำลังโหลดข้อมูลเหตุฉุกเฉิน...'
                    : 'Loading emergency alert...'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isCriticalOpen && (
              <button
                type="button"
                onClick={() => playEmergencySiren()}
                title={lang === 'th' ? 'เล่นเสียงสัญญาณเตือนอีกครั้ง' : 'Replay alert tone'}
                className="h-9 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition"
              >
                <Volume2 className="w-4 h-4" />
                <span className="hidden sm:inline">{lang === 'th' ? 'เสียงเตือน' : 'Sound'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition shadow-xs"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'th' ? 'ย่อหน้าต่าง' : 'Minimize'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Full-Screen Command Content */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        <div className="max-w-5xl mx-auto">
          {loading && !incident ? (
            <div className="py-10 space-y-4">
              <div className="skeleton-shimmer h-36 rounded-2xl" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-7 skeleton-shimmer h-56 rounded-2xl" />
                <div className="lg:col-span-5 skeleton-shimmer h-56 rounded-2xl" />
              </div>
            </div>
          ) : !incident ? (
            <div className="py-16 text-center space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8 max-w-lg mx-auto">
              <AlertTriangle className="w-12 h-12 mx-auto text-amber-500" />
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-[var(--color-text-title)]">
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
                className="h-10 px-5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
              >
                {lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Column: Critical Situation, Location/Map & Evidence */}
              <div className="lg:col-span-7 space-y-5">
                {/* Critical Incident Summary Hero */}
                <section className={`rounded-2xl border p-5 sm:p-6 space-y-4 ${summaryHeroSurface}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-black text-[var(--color-text-title)]">
                      <span
                        className={`w-2.5 h-2.5 rounded-full ${
                          incident.status === 'open'
                            ? 'bg-rose-600 animate-ping'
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
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
                      <Clock className="w-4 h-4" />
                      {createdTimeText}
                    </span>
                  </div>

                  <div>
                    <div className="text-2xl sm:text-3xl font-black text-[var(--color-text-title)] leading-tight">
                      {incidentLabel}
                    </div>
                    <div className="mt-1.5 text-base sm:text-lg font-extrabold text-[var(--color-text-body)]">
                      {incident.reporter_name}
                      <span className="font-semibold text-[var(--color-text-muted)]">
                        {' '}
                        · {getEmergencyRoleLabel(incident.reporter_role, lang)}
                        {reporterContext.roomLabel ? ` · ${reporterContext.roomLabel}` : ''}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-medium text-[var(--color-text-muted)] tabular-nums">
                      {lang === 'th' ? 'รหัสเคส:' : 'Case ID:'} {incident.id}
                    </div>
                  </div>

                  {/* Lifecycle Stepper */}
                  {incident.status !== 'cancelled' ? (
                    <div className="pt-2 grid grid-cols-4 gap-2">
                      {PROGRESS_STEPS.map((step, index) => {
                        const completed = index <= activeStepIndex;
                        const current = index === activeStepIndex;
                        return (
                          <div key={step.status} className="space-y-1.5">
                            <div
                              className={`h-2 rounded-full transition-colors ${
                                completed
                                  ? incident.status === 'resolved'
                                    ? 'bg-emerald-500'
                                    : 'bg-rose-600 dark:bg-rose-500'
                                  : 'bg-black/10 dark:bg-white/10'
                              }`}
                            />
                            <div
                              className={`text-[11px] truncate ${
                                current
                                  ? 'font-black text-[var(--color-text-title)]'
                                  : completed
                                    ? 'font-bold text-[var(--color-text-body)]'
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
                    <div className="pt-1 flex items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)]">
                      <XCircle className="w-4 h-4 shrink-0" />
                      <span>
                        {incident.resolution_note ||
                          (lang === 'th' ? 'เคสนี้ถูกยกเลิกแล้ว' : 'This incident was cancelled.')}
                      </span>
                    </div>
                  )}
                </section>

                {/* Location & Incident Context */}
                <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black text-[var(--color-text-title)] flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                      {lang === 'th' ? 'สถานที่เกิดเหตุและพิกัด GPS' : 'Location & Live GPS'}
                    </h3>
                    {incident.latitude != null && incident.longitude != null && (
                      <button
                        type="button"
                        onClick={() => void handleCopyCoordinates()}
                        className="h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-body)] hover:text-[var(--color-text-title)] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedCoords ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{lang === 'th' ? 'คัดลอกแล้ว' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{lang === 'th' ? 'คัดลอกพิกัด' : 'Copy GPS'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {parsedContext.placeNote && (
                    <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 px-3.5 py-2.5 text-sm font-bold text-[var(--color-text-title)]">
                      {lang === 'th' ? 'จุดเกิดเหตุ:' : 'Place:'} {parsedContext.placeNote}
                    </div>
                  )}

                  {parsedContext.detailNote && (
                    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3.5 py-2.5 text-sm text-[var(--color-text-body)]">
                      {parsedContext.detailNote}
                    </div>
                  )}

                  {locationUrl && incident.latitude != null && incident.longitude != null ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div>
                        <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                          {lang === 'th' ? 'พิกัดจากอุปกรณ์ผู้แจ้ง' : 'Reporter Coordinates'}
                        </div>
                        <div className="text-sm font-bold text-[var(--color-text-title)] tabular-nums">
                          {incident.latitude.toFixed(6)}, {incident.longitude.toFixed(6)}
                          {incident.location_accuracy_meters
                            ? ` (±${incident.location_accuracy_meters} ${lang === 'th' ? 'ม.' : 'm'})`
                            : ''}
                        </div>
                      </div>
                      <a
                        href={locationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-10 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black inline-flex items-center gap-2 transition"
                      >
                        <Navigation className="w-4 h-4" />
                        <span>{lang === 'th' ? 'เปิดแผนที่นำทาง' : 'Open Map'}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  ) : (
                    <div className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3.5 py-2.5">
                      {parsedContext.gpsError ||
                        (lang === 'th'
                          ? 'ไม่มีพิกัด GPS จากอุปกรณ์ผู้แจ้ง — กรุณาดูจุดเกิดเหตุหรือติดต่อสอบถามโดยตรง'
                          : 'No GPS coordinates captured from reporter device')}
                    </div>
                  )}
                </section>

                {/* Evidence Attachments */}
                {evidenceUrls.length > 0 && (
                  <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
                    <h3 className="text-sm font-black text-[var(--color-text-title)]">
                      {lang === 'th' ? 'ภาพถ่าย / เสียง / วิดีโอที่แนบมา' : 'Attached Evidence'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                className="w-full max-h-[280px] object-contain bg-slate-950"
                              />
                            </a>
                          ) : evidence.kind === 'video' ? (
                            <video
                              src={evidence.url}
                              controls
                              preload="metadata"
                              className="w-full max-h-[280px] bg-slate-950"
                            />
                          ) : (
                            <audio src={evidence.url} controls preload="metadata" className="w-full p-2" />
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                )}
              </div>

              {/* Right Column: Urgent Action Panel, Health & Guardian Info, Hotlines */}
              <div className="lg:col-span-5 space-y-5">
                {actionError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-xs font-semibold text-rose-900 dark:text-rose-200"
                  >
                    {actionError}
                  </div>
                )}

                {/* Primary Staff Lifecycle Action Card */}
                {canManage && incident.status !== 'resolved' && incident.status !== 'cancelled' && (
                  <section className="rounded-2xl border border-rose-300 dark:border-rose-800 bg-[var(--color-card)] p-5 space-y-4 shadow-sm">
                    <div>
                      <h3 className="text-sm font-black text-[var(--color-text-title)]">
                        {lang === 'th' ? 'สั่งการและตอบสนองทันที' : 'Immediate Response Actions'}
                      </h3>
                      <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                        {incident.status === 'open'
                          ? lang === 'th'
                            ? 'กดรับเรื่องทันทีเพื่อแจ้งให้ผู้แจ้งเหตุและทีมครูทราบว่ากำลังเข้าช่วยเหลือ'
                            : 'Acknowledge immediately to notify the reporter and school staff.'
                          : lang === 'th'
                            ? 'อัปเดตสถานะการเข้าช่วยเหลือหรือบันทึกผลเมื่อคลี่คลายเหตุการณ์แล้ว'
                            : 'Update live response progress or resolve when complete.'}
                      </p>
                    </div>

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
                          className="w-full h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 text-xs text-[var(--color-text-title)]"
                        />
                      </div>
                    )}

                    <div className="flex flex-col gap-2.5">
                      {incident.status === 'open' && (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleTransition('acknowledged')}
                          className="w-full min-h-[56px] px-5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-base font-black inline-flex items-center justify-center gap-2.5 cursor-pointer transition shadow-sm"
                        >
                          <UserCheck className="w-5 h-5" />
                          <span>
                            {busyAction === 'acknowledged'
                              ? lang === 'th'
                                ? 'กำลังรับเรื่อง...'
                                : 'Acknowledging...'
                              : lang === 'th'
                                ? 'รับเรื่องทันที (เข้าช่วยเหลือ)'
                                : 'Acknowledge Case Now'}
                          </span>
                        </button>
                      )}

                      {(incident.status === 'open' || incident.status === 'acknowledged') && (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleTransition('responding')}
                          className={`w-full min-h-[48px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60 ${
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
                                ? 'กำลังเดินทางไปจุดเกิดเหตุ'
                                : 'En Route / Responding'}
                          </span>
                        </button>
                      )}

                      {(incident.status === 'acknowledged' || incident.status === 'responding') && (
                        <button
                          type="button"
                          disabled={Boolean(busyAction)}
                          onClick={() => void handleTransition('resolved')}
                          className="w-full min-h-[52px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition"
                        >
                          <CheckCircle2 className="w-5 h-5" />
                          <span>
                            {busyAction === 'resolved'
                              ? lang === 'th'
                                ? 'กำลังปิดเคส...'
                                : 'Resolving...'
                              : lang === 'th'
                                ? 'ปิดเคสเรียบร้อยแล้ว'
                                : 'Mark Case Resolved'}
                          </span>
                        </button>
                      )}
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2 border-t border-[var(--color-border)]">
                      <button
                        type="button"
                        disabled={Boolean(busyAction)}
                        onClick={() => void handleTransition('cancelled')}
                        className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                      >
                        {lang === 'th' ? 'ยกเลิกเคส (แจ้งซ้ำ / แจ้งผิดพลาด)' : 'Cancel as duplicate / false alarm'}
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
                      >
                        {lang === 'th' ? 'ย่อหน้าต่าง' : 'Minimize'}
                      </button>
                    </div>
                  </section>
                )}

                {/* Resolution Outcome Note */}
                {incident.status === 'resolved' && incident.resolution_note && (
                  <div className="rounded-2xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 px-4 py-3.5 text-xs text-emerald-900 dark:text-emerald-200">
                    <div className="font-bold">
                      {lang === 'th' ? 'บันทึกผลการช่วยเหลือ' : 'Resolution summary'}
                    </div>
                    <p className="mt-1">{incident.resolution_note}</p>
                  </div>
                )}

                {/* Reporter Safety, Health & Emergency Contact */}
                {(reporterContext.emergencyPhone ||
                  reporterContext.bloodType ||
                  reporterContext.allergies?.length ||
                  reporterContext.chronicDiseases?.length ||
                  reporterContext.homeroomTeacherNames?.length) && (
                  <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-[var(--color-text-title)] flex items-center gap-2">
                        <HeartPulse className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                        {lang === 'th' ? 'ข้อมูลสุขภาพและผู้ติดต่อฉุกเฉิน' : 'Safety & Medical Info'}
                      </h3>
                      {reporterContext.bloodType && (
                        <span className="text-xs font-black text-rose-700 dark:text-rose-300">
                          {lang === 'th' ? `กรุ๊ปเลือด ${reporterContext.bloodType}` : `Blood ${reporterContext.bloodType}`}
                        </span>
                      )}
                    </div>

                    <div className="space-y-2 text-xs text-[var(--color-text-body)]">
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
                      {reporterContext.emergencyPhone && (
                        <a
                          href={`tel:${reporterContext.emergencyPhone.replace(/[^0-9+]/g, '')}`}
                          className="w-full h-11 px-4 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-black inline-flex items-center justify-center gap-2"
                        >
                          <Phone className="w-4 h-4" />
                          <span>{lang === 'th' ? 'โทรหาผู้ปกครอง/ผู้ติดต่อ' : 'Call Emergency Contact'}</span>
                          <span className="tabular-nums">({reporterContext.emergencyPhone})</span>
                        </a>
                      )}
                    </div>

                    {(reporterContext.allergies?.length || reporterContext.chronicDiseases?.length) ? (
                      <div className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3.5 py-2.5 space-y-1">
                        {reporterContext.allergies && reporterContext.allergies.length > 0 && (
                          <div>
                            <strong>{lang === 'th' ? 'แพ้ยา/อาหาร:' : 'Allergies:'}</strong>{' '}
                            {reporterContext.allergies.join(', ')}
                          </div>
                        )}
                        {reporterContext.chronicDiseases && reporterContext.chronicDiseases.length > 0 && (
                          <div>
                            <strong>{lang === 'th' ? 'โรคประจำตัว:' : 'Conditions:'}</strong>{' '}
                            {reporterContext.chronicDiseases.join(', ')}
                          </div>
                        )}
                      </div>
                    ) : null}
                  </section>
                )}

                {/* Emergency Hotlines */}
                <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'สายด่วนฉุกเฉิน' : 'Emergency Hotlines'}
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    <a
                      href="tel:1669"
                      className="h-11 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 text-xs font-black flex flex-col items-center justify-center leading-tight hover:bg-rose-100 dark:hover:bg-rose-950/70 transition"
                    >
                      <span className="tabular-nums text-sm">1669</span>
                      <span className="text-[10px] font-semibold">{lang === 'th' ? 'การแพทย์' : 'EMS'}</span>
                    </a>
                    <a
                      href="tel:191"
                      className="h-11 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs font-black flex flex-col items-center justify-center leading-tight hover:bg-[var(--color-card)] transition"
                    >
                      <span className="tabular-nums text-sm">191</span>
                      <span className="text-[10px] font-semibold">{lang === 'th' ? 'ตำรวจ' : 'Police'}</span>
                    </a>
                    <a
                      href="tel:199"
                      className="h-11 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] text-xs font-black flex flex-col items-center justify-center leading-tight hover:bg-[var(--color-card)] transition"
                    >
                      <span className="tabular-nums text-sm">199</span>
                      <span className="text-[10px] font-semibold">{lang === 'th' ? 'ดับเพลิง' : 'Fire'}</span>
                    </a>
                  </div>
                  {activeSchool.phone && (
                    <a
                      href={`tel:${activeSchool.phone.replace(/[^0-9+]/g, '')}`}
                      className="w-full h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-title)] inline-flex items-center justify-center gap-2 hover:bg-[var(--color-card)] transition"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{lang === 'th' ? 'โทรห้องธุรการโรงเรียน' : 'Call School Office'}</span>
                      <span className="tabular-nums text-[var(--color-text-muted)]">{activeSchool.phone}</span>
                    </a>
                  )}
                </section>

                {/* Reporter Cancel Option */}
                {!canManage && isReporter && incident.status !== 'resolved' && incident.status !== 'cancelled' && (
                  <button
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleTransition('cancelled')}
                    className="w-full min-h-[44px] px-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-body)] cursor-pointer disabled:opacity-60"
                  >
                    {busyAction === 'cancelled'
                      ? lang === 'th'
                        ? 'กำลังยกเลิก...'
                        : 'Cancelling...'
                      : lang === 'th'
                        ? 'ยกเลิกเคส (แจ้งผิดพลาด)'
                        : 'Cancel SOS'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </BaseModal>
  );
};
