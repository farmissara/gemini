import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  FileAudio,
  HeartPulse,
  LocateFixed,
  Mic,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Siren,
  Trash2,
  Video,
  XCircle,
} from 'lucide-react';
import type { AuthUser, School, Student, Teacher } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import {
  canReporterCancelEmergencyIncident,
  EMERGENCY_INCIDENT_TYPES,
  EMERGENCY_QUICK_LOCATIONS_EN,
  EMERGENCY_QUICK_LOCATIONS_TH,
  EMERGENCY_STATUS_META,
  getIncidentTypeLabel,
  submitEmergencyIncident,
  transitionEmergencyIncidentStatus,
  type EmergencyIncidentRecord,
  type EmergencyIncidentType,
} from '../../lib/emergencySos';

interface EmergencySOSButtonProps {
  lang: 'th' | 'en';
  currentUser: AuthUser | null;
  activeSchool: School;
  students?: Student[];
  teachers?: Teacher[];
  variant?: 'floating' | 'navbar';
  openCaseCount?: number;
  hasBottomNav?: boolean;
  onOpenActiveCase?: (incidentId: string) => void;
}

type GpsState =
  | { status: 'idle' }
  | { status: 'locating' }
  | { status: 'ready'; lat: number; lng: number; accuracy: number }
  | { status: 'unavailable'; reason: string };

interface EvidenceAttachment {
  file: File;
  kind: 'photo' | 'video' | 'audio';
  previewUrl?: string;
}

const HOLD_DURATION_MS = 1400;

const INCIDENT_ICONS: Record<EmergencyIncidentType, React.ComponentType<{ className?: string }>> = {
  medical: HeartPulse,
  accident: AlertTriangle,
  danger: ShieldAlert,
  violence: Siren,
  other: PhoneCall,
};

function formatFileSizeMb(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const EmergencySOSButton: React.FC<EmergencySOSButtonProps> = ({
  lang,
  currentUser,
  activeSchool,
  students = [],
  teachers = [],
  variant = 'floating',
  openCaseCount = 0,
  hasBottomNav = true,
  onOpenActiveCase,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [incidentType, setIncidentType] = useState<EmergencyIncidentType>('medical');
  const [placeNote, setPlaceNote] = useState('');
  const [detailNote, setDetailNote] = useState('');
  const [gpsState, setGpsState] = useState<GpsState>({ status: 'idle' });
  const [isSending, setIsSending] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [submittedIncident, setSubmittedIncident] = useState<EmergencyIncidentRecord | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [evidenceFiles, setEvidenceFiles] = useState<EvidenceAttachment[]>([]);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartedRef = useRef<number | null>(null);
  const holdTriggeredRef = useRef(false);
  const modalMountedRef = useRef(true);
  const evidenceRef = useRef<EvidenceAttachment[]>([]);

  useEffect(() => {
    evidenceRef.current = evidenceFiles;
  }, [evidenceFiles]);

  useEffect(() => {
    modalMountedRef.current = true;
    return () => {
      modalMountedRef.current = false;
      if (holdTimerRef.current !== null) window.clearInterval(holdTimerRef.current);
      evidenceRef.current.forEach((item) => {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      });
    };
  }, []);

  const submittedIncidentId = submittedIncident?.id;
  useEffect(() => {
    if (!submittedIncidentId) return;
    const handleUpdated = (event: Event) => {
      const detail = (
        event as CustomEvent<{ incidentId?: string; incident?: EmergencyIncidentRecord }>
      ).detail;
      if (detail?.incidentId === submittedIncidentId && detail.incident) {
        setSubmittedIncident(detail.incident);
      }
    };
    window.addEventListener('eduverse:emergency-updated', handleUpdated);
    return () => {
      window.removeEventListener('eduverse:emergency-updated', handleUpdated);
    };
  }, [submittedIncidentId]);

  const clearEvidencePreviews = useCallback((items: EvidenceAttachment[]) => {
    items.forEach((item) => {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    });
  }, []);

  const resetHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartedRef.current = null;
    setHoldProgress(0);
  }, []);

  const probeLocation = useCallback((): Promise<GpsState> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const unavailable: GpsState = {
          status: 'unavailable',
          reason:
            lang === 'th'
              ? 'เบราว์เซอร์หรืออุปกรณ์นี้ไม่รองรับ GPS'
              : 'Device or browser does not support GPS',
        };
        if (modalMountedRef.current) setGpsState(unavailable);
        resolve(unavailable);
        return;
      }

      if (modalMountedRef.current) setGpsState({ status: 'locating' });

      const toReady = (position: GeolocationPosition): GpsState => ({
        status: 'ready',
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: Number.isFinite(position.coords.accuracy)
          ? Math.round(position.coords.accuracy)
          : 0,
      });

      const toReason = (err: GeolocationPositionError): string => {
        if (err.code === err.PERMISSION_DENIED) {
          return lang === 'th'
            ? 'ยังไม่ได้อนุญาตสิทธิ์ตำแหน่ง (ส่งแจ้งเหตุได้โดยระบุสถานที่)'
            : 'Location permission denied (you can type your location instead)';
        }
        if (err.code === err.TIMEOUT) {
          return lang === 'th'
            ? 'รับสัญญาณ GPS ช้า (ส่งแจ้งเหตุได้ทันทีโดยระบุจุดเกิดเหตุ)'
            : 'GPS timed out (you can still send with a location note)';
        }
        return lang === 'th'
          ? 'ไม่พบสัญญาณ GPS (ส่งแจ้งเหตุได้ทันทีโดยระบุจุดเกิดเหตุ)'
          : 'GPS signal unavailable (you can still send with a location note)';
      };

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const ready = toReady(position);
          if (modalMountedRef.current) setGpsState(ready);
          resolve(ready);
        },
        (firstError) => {
          if (firstError.code === firstError.PERMISSION_DENIED) {
            const unavailable: GpsState = {
              status: 'unavailable',
              reason: toReason(firstError),
            };
            if (modalMountedRef.current) setGpsState(unavailable);
            resolve(unavailable);
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (position) => {
              const ready = toReady(position);
              if (modalMountedRef.current) setGpsState(ready);
              resolve(ready);
            },
            (secondError) => {
              const unavailable: GpsState = {
                status: 'unavailable',
                reason: toReason(secondError),
              };
              if (modalMountedRef.current) setGpsState(unavailable);
              resolve(unavailable);
            },
            { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 4500, maximumAge: 15000 }
      );
    });
  }, [lang]);

  const openModal = () => {
    resetHold();
    holdTriggeredRef.current = false;
    setSubmittedIncident(null);
    setError(null);
    setWarnings([]);
    setPlaceNote('');
    setDetailNote('');
    setEvidenceFiles((prev) => {
      clearEvidencePreviews(prev);
      return [];
    });
    setIsOpen(true);
    void probeLocation();
  };

  const closeModal = () => {
    resetHold();
    setEvidenceFiles((prev) => {
      clearEvidencePreviews(prev);
      return [];
    });
    setIsOpen(false);
  };

  const addEvidence = (
    event: React.ChangeEvent<HTMLInputElement>,
    kind: 'photo' | 'video' | 'audio'
  ) => {
    const incoming = event.target.files;
    // Allow picking the exact same file again if removed and re-added
    event.target.value = '';
    if (!incoming || incoming.length === 0) return;

    const file = incoming[0];
    const maxBytes =
      kind === 'photo' ? 8 * 1024 * 1024 : kind === 'audio' ? 12 * 1024 * 1024 : 40 * 1024 * 1024;

    if (file.size > maxBytes) {
      setError(
        lang === 'th'
          ? `ไฟล์${kind === 'photo' ? 'รูปภาพ' : kind === 'video' ? 'วิดีโอ' : 'เสียง'}มีขนาดใหญ่เกินกำหนด`
          : `The selected ${kind} file exceeds the size limit`
      );
      return;
    }

    setError(null);
    const previewUrl = kind === 'photo' ? URL.createObjectURL(file) : undefined;
    setEvidenceFiles((current) => {
      const existing = current.find((item) => item.kind === kind);
      if (existing?.previewUrl) URL.revokeObjectURL(existing.previewUrl);
      const next = current.filter((item) => item.kind !== kind);
      return [...next, { file, kind, previewUrl }].slice(0, 3);
    });
  };

  const removeEvidence = (kind: 'photo' | 'video' | 'audio') => {
    setEvidenceFiles((current) => {
      const target = current.find((item) => item.kind === kind);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return current.filter((item) => item.kind !== kind);
    });
  };

  const submitEmergency = useCallback(async () => {
    if (!currentUser || isSending || holdTriggeredRef.current) return;
    holdTriggeredRef.current = true;
    resetHold();
    setIsSending(true);
    setError(null);
    setWarnings([]);

    try {
      // Reuse already-acquired GPS immediately so SOS doesn't stall indoors;
      // if still locating, race a brief 1.8s GPS window before sending anyway.
      let resolvedGps = gpsState;
      if (resolvedGps.status === 'idle' || resolvedGps.status === 'locating') {
        resolvedGps = await Promise.race<GpsState>([
          probeLocation(),
          new Promise<GpsState>((resolve) =>
            window.setTimeout(
              () =>
                resolve({
                  status: 'unavailable',
                  reason:
                    lang === 'th'
                      ? 'ข้ามการรอพิกัดเพื่อให้ส่งแจ้งเหตุได้ทันที'
                      : 'Sent without waiting for slow GPS lock',
                }),
              1800
            )
          ),
        ]);
      }

      const location =
        resolvedGps.status === 'ready'
          ? { lat: resolvedGps.lat, lng: resolvedGps.lng, accuracy: resolvedGps.accuracy }
          : null;
      const locationError =
        resolvedGps.status === 'unavailable' ? resolvedGps.reason : null;

      const result = await submitEmergencyIncident({
        lang,
        currentUser,
        activeSchool,
        incidentType,
        placeNote,
        detailNote,
        location,
        locationError,
        evidenceFiles: evidenceFiles.map(({ file, kind }) => ({ file, kind })),
        students,
        teachers,
      });

      const nextWarnings = [result.evidenceWarning, result.serverSyncWarning].filter(
        (w): w is string => Boolean(w)
      );

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([180, 70, 240]);
        } catch {
          // ignore vibration errors
        }
      }

      setWarnings(nextWarnings);
      setSubmittedIncident(result.incident);
    } catch (err) {
      holdTriggeredRef.current = false;
      setError(
        err instanceof Error
          ? err.message
          : lang === 'th'
            ? 'เกิดข้อผิดพลาดระหว่างส่งแจ้งเหตุ กรุณาลองอีกครั้งหรือโทรสายด่วนทันที'
            : 'Could not dispatch emergency alert. Please retry or call emergency services.'
      );
    } finally {
      setIsSending(false);
    }
  }, [
    currentUser,
    isSending,
    resetHold,
    gpsState,
    probeLocation,
    lang,
    activeSchool,
    incidentType,
    placeNote,
    detailNote,
    evidenceFiles,
    students,
    teachers,
  ]);

  const beginHold = () => {
    if (isSending || submittedIncident || holdTimerRef.current !== null) return;
    holdTriggeredRef.current = false;
    holdStartedRef.current = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      if (holdStartedRef.current === null) return;
      const elapsed = Date.now() - holdStartedRef.current;
      const progress = Math.min(100, (elapsed / HOLD_DURATION_MS) * 100);
      setHoldProgress(progress);
      if (elapsed >= HOLD_DURATION_MS) {
        resetHold();
        void submitEmergency();
      }
    }, 30);
  };

  const handleCancelSubmittedIncident = async () => {
    if (!submittedIncident || !currentUser || isCancelling) return;
    setIsCancelling(true);
    setError(null);
    const { incident, error: cancelError } = await transitionEmergencyIncidentStatus({
      incident: submittedIncident,
      nextStatus: 'cancelled',
      currentUser,
      schoolId: activeSchool.id,
      resolutionNote:
        lang === 'th' ? 'ผู้แจ้งกดยกเลิกสัญญาณ SOS (แจ้งผิดพลาด)' : 'Cancelled by reporter',
      lang,
    });
    setSubmittedIncident(incident);
    if (cancelError) {
      setError(cancelError);
    }
    setIsCancelling(false);
  };

  const quickLocations =
    lang === 'th' ? EMERGENCY_QUICK_LOCATIONS_TH : EMERGENCY_QUICK_LOCATIONS_EN;

  const remainingSeconds = Math.max(
    0,
    ((HOLD_DURATION_MS * (1 - holdProgress / 100)) / 1000)
  ).toFixed(1);

  return (
    <>
      {variant === 'navbar' ? (
        <button
          type="button"
          onClick={openModal}
          data-guide-id="nav-emergency-sos"
          className="relative inline-flex items-center gap-1.5 h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white text-xs font-black tracking-wide shadow-xs transition cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/60"
          aria-label={lang === 'th' ? 'แจ้งเหตุฉุกเฉิน SOS' : 'Emergency SOS'}
          title={lang === 'th' ? 'แจ้งเหตุฉุกเฉินและส่งพิกัดด่วน (SOS)' : 'Send Emergency SOS alert'}
        >
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>SOS</span>
          {openCaseCount > 0 && (
            <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-rose-700 text-[10px] font-black tabular-nums">
              {openCaseCount}
            </span>
          )}
        </button>
      ) : (
        <button
          type="button"
          onClick={openModal}
          className={`fixed right-3 ${
            hasBottomNav ? 'bottom-[74px]' : 'bottom-4'
          } z-[48] h-12 px-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white shadow-[0_10px_28px_-4px_rgba(225,29,72,0.45)] ring-2 ring-white/90 dark:ring-slate-900/90 inline-flex items-center gap-1.5 cursor-pointer transition`}
          aria-label={lang === 'th' ? 'แจ้งเหตุฉุกเฉินและส่งพิกัดด่วน' : 'Emergency SOS and current location'}
        >
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span className="text-xs font-black tracking-wider">SOS</span>
          {openCaseCount > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-white text-rose-700 text-[10px] font-black tabular-nums">
              {openCaseCount}
            </span>
          )}
        </button>
      )}

      <BaseModal
        isOpen={isOpen}
        onClose={closeModal}
        title={
          submittedIncident
            ? lang === 'th'
              ? 'ส่งสัญญาณฉุกเฉินแล้ว'
              : 'Emergency Alert Sent'
            : lang === 'th'
              ? 'แจ้งเหตุฉุกเฉิน (SOS)'
              : 'Emergency SOS Alert'
        }
        subtitle={
          submittedIncident
            ? `${lang === 'th' ? 'รหัสเคส' : 'Case'} ${submittedIncident.id}`
            : lang === 'th'
              ? `${activeSchool.nameTh} · ส่งถึงครูที่ปรึกษาและผู้บริหารทันที`
              : `${activeSchool.nameEn} · Instant alert to homeroom teachers & staff`
        }
        icon={<ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />}
        maxWidthClass="max-w-lg"
        showMobileHandle
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4"
      >
        {!submittedIncident ? (
          <>
            {/* Live GPS pre-check banner (never blocks submission) */}
            <div
              className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-xs ${
                gpsState.status === 'ready'
                  ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                  : gpsState.status === 'locating'
                    ? 'border-sky-200 dark:border-sky-800/70 bg-sky-50 dark:bg-sky-950/35 text-sky-900 dark:text-sky-200'
                    : 'border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200'
              }`}
            >
              <div className="flex items-start gap-2 min-w-0">
                <LocateFixed className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  {gpsState.status === 'ready' ? (
                    <>
                      <div className="font-bold">
                        {lang === 'th' ? 'พร้อมส่งพิกัดตำแหน่งปัจจุบัน' : 'Current GPS coordinates ready'}
                      </div>
                      <div className="text-[11px] opacity-90 tabular-nums truncate">
                        {gpsState.lat.toFixed(5)}, {gpsState.lng.toFixed(5)} (±{gpsState.accuracy}{' '}
                        {lang === 'th' ? 'ม.' : 'm'})
                      </div>
                    </>
                  ) : gpsState.status === 'locating' ? (
                    <>
                      <div className="font-bold">
                        {lang === 'th' ? 'กำลังดึงพิกัด GPS...' : 'Acquiring GPS location...'}
                      </div>
                      <div className="text-[11px] opacity-90">
                        {lang === 'th'
                          ? 'ไม่ต้องรอจนเสร็จ สามารถระบุจุดเกิดเหตุแล้วกดส่งได้ทันที'
                          : 'You can add a room note and send immediately'}
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="font-bold">
                        {lang === 'th' ? 'ส่งเหตุฉุกเฉินได้แม้ไม่มีสัญญาณ GPS' : 'SOS sends even without GPS'}
                      </div>
                      <div className="text-[11px] opacity-90">
                        {gpsState.status === 'unavailable' ? gpsState.reason : ''}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void probeLocation()}
                className="shrink-0 h-8 px-2.5 rounded-lg border border-current/25 bg-white/70 dark:bg-slate-900/50 text-[11px] font-bold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                title={lang === 'th' ? 'ค้นหาพิกัดใหม่' : 'Refresh GPS'}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${gpsState.status === 'locating' ? 'animate-spin' : ''}`}
                />
                <span>{lang === 'th' ? 'รีเฟรช' : 'Retry'}</span>
              </button>
            </div>

            {/* Incident Type Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? '1. เลือกประเภทเหตุฉุกเฉิน' : '1. Select emergency type'}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EMERGENCY_INCIDENT_TYPES.map((item, idx) => {
                  const Icon = INCIDENT_ICONS[item.id];
                  const selected = incidentType === item.id;
                  const spanClass =
                    idx === EMERGENCY_INCIDENT_TYPES.length - 1 ? 'sm:col-span-2' : '';
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => setIncidentType(item.id)}
                      className={`${spanClass} text-left rounded-xl border px-3 py-2.5 transition cursor-pointer flex items-start gap-2.5 ${
                        selected
                          ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/45 text-rose-950 dark:text-rose-100 ring-1 ring-rose-500/40'
                          : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-[var(--color-text-body)]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-rose-600 text-white'
                            : 'bg-[var(--color-card-subtle)] text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-bold leading-snug">
                          {lang === 'th' ? item.labelTh : item.labelEn}
                        </span>
                        <span className="block text-[11px] text-[var(--color-text-muted)] leading-snug mt-0.5">
                          {lang === 'th' ? item.hintTh : item.hintEn}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Place / Room Note */}
            <div className="space-y-2">
              <label
                htmlFor="sos-place-note"
                className="block text-xs font-bold text-[var(--color-text-title)]"
              >
                {lang === 'th'
                  ? '2. จุดเกิดเหตุ / ห้อง / รายละเอียดเพิ่มเติม (ไม่บังคับ)'
                  : '2. Exact location or brief note (optional)'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {quickLocations.map((preset) => {
                  const active = placeNote === preset;
                  return (
                    <button
                      type="button"
                      key={preset}
                      onClick={() => setPlaceNote(active ? '' : preset)}
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                          : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
              <input
                id="sos-place-note"
                type="text"
                value={placeNote}
                maxLength={120}
                onChange={(e) => setPlaceNote(e.target.value)}
                placeholder={
                  lang === 'th'
                    ? 'ระบุอาคาร ชั้น หรือจุดสังเกต เช่น อาคาร 2 ชั้น 3 หน้าห้องสมุด'
                    : 'Building, floor, or landmark (e.g. Building 2, Room 304)'
                }
                className="w-full h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)]"
              />
              <input
                type="text"
                value={detailNote}
                maxLength={180}
                onChange={(e) => setDetailNote(e.target.value)}
                aria-label={lang === 'th' ? 'อาการหรือสถานการณ์' : 'Situation detail'}
                placeholder={
                  lang === 'th'
                    ? 'ระบุอาการหรือสิ่งที่ต้องการด่วน (เช่น เพื่อนเป็นลม ต้องการรถพยาบาล)'
                    : 'Optional details (e.g. student fainted, need nurse)'
                }
                className="w-full h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)]"
              />
            </div>

            {/* Evidence Attachments */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => addEvidence(event, 'photo')}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              capture="environment"
              className="hidden"
              onChange={(event) => addEvidence(event, 'video')}
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              capture="user"
              className="hidden"
              onChange={(event) => addEvidence(event, 'audio')}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th' ? '3. แนบหลักฐานภาพ/เสียง (ไม่บังคับ)' : '3. Attach evidence (optional)'}
                </span>
                <span className="text-[10px] text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'รูป 8MB · คลิป 40MB · เสียง 12MB' : 'Photo 8MB · Clip 40MB · Audio 12MB'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { kind: 'photo' as const, icon: Camera, labelTh: 'ถ่ายรูป', labelEn: 'Photo' },
                    { kind: 'video' as const, icon: Video, labelTh: 'วิดีโอสั้น', labelEn: 'Video' },
                    { kind: 'audio' as const, icon: Mic, labelTh: 'เสียง', labelEn: 'Audio' },
                  ]
                ).map(({ kind, icon: Icon, labelTh, labelEn }) => {
                  const evidence = evidenceFiles.find((item) => item.kind === kind);
                  return (
                    <div
                      key={kind}
                      className={`relative rounded-xl border p-2 text-center transition flex flex-col items-center justify-center min-h-[76px] ${
                        evidence
                          ? 'border-emerald-400 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200'
                          : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (kind === 'photo') photoInputRef.current?.click();
                          if (kind === 'video') videoInputRef.current?.click();
                          if (kind === 'audio') audioInputRef.current?.click();
                        }}
                        className="w-full flex flex-col items-center justify-center gap-1 cursor-pointer"
                      >
                        {evidence?.previewUrl ? (
                          <img
                            src={evidence.previewUrl}
                            alt={evidence.file.name}
                            className="w-10 h-10 rounded-lg object-cover border border-emerald-300 dark:border-emerald-700"
                          />
                        ) : kind === 'audio' ? (
                          <FileAudio className="w-5 h-5" />
                        ) : (
                          <Icon className="w-5 h-5" />
                        )}
                        <span className="text-[11px] font-bold truncate max-w-full">
                          {evidence
                            ? formatFileSizeMb(evidence.file.size)
                            : lang === 'th'
                              ? labelTh
                              : labelEn}
                        </span>
                      </button>
                      {evidence && (
                        <button
                          type="button"
                          onClick={() => removeEvidence(kind)}
                          aria-label={lang === 'th' ? 'ลบไฟล์แนบ' : 'Remove attachment'}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>{lang === 'th' ? 'ลบ' : 'Remove'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2.5 text-xs font-medium text-rose-900 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Press and hold trigger */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onPointerDown={(e) => {
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // ignore environments without pointer capture
                  }
                  beginHold();
                }}
                onPointerUp={resetHold}
                onPointerCancel={resetHold}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    beginHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    e.preventDefault();
                    resetHold();
                  }
                }}
                disabled={isSending}
                className="relative w-full min-h-[58px] overflow-hidden rounded-2xl bg-rose-700 hover:bg-rose-800 disabled:opacity-70 text-white text-sm font-black flex items-center justify-center gap-2 select-none touch-none cursor-pointer shadow-sm transition"
              >
                <span
                  className="absolute inset-y-0 left-0 bg-rose-500 transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <ShieldAlert className="w-5 h-5 relative z-10 shrink-0" />
                <span className="relative z-10 tabular-nums">
                  {isSending
                    ? lang === 'th'
                      ? 'กำลังส่งสัญญาณฉุกเฉิน...'
                      : 'Sending emergency alert...'
                    : holdProgress > 0
                      ? lang === 'th'
                        ? `กดค้างไว้อีก ${remainingSeconds} วิ...`
                        : `Keep holding (${remainingSeconds}s)...`
                      : lang === 'th'
                        ? 'กดค้าง 1.4 วิ เพื่อส่ง SOS ทันที'
                        : 'Press and hold 1.4s to send SOS'}
                </span>
              </button>

              <p className="text-[11px] text-center text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? 'ระบบบันทึกตำแหน่งเฉพาะขณะส่งแจ้งเหตุ ไม่ติดตามตลอดเวลา'
                  : 'Location is captured once on dispatch and never tracked in the background.'}
              </p>
            </div>
          </>
        ) : (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 text-center space-y-2 ${
                submittedIncident.status === 'cancelled'
                  ? 'border-[var(--color-border)] bg-[var(--color-card-subtle)]'
                  : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35'
              }`}
            >
              {submittedIncident.status === 'cancelled' ? (
                <XCircle className="w-12 h-12 mx-auto text-[var(--color-text-muted)]" />
              ) : (
                <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-600 dark:text-emerald-400" />
              )}
              <h3 className="text-base font-extrabold text-[var(--color-text-title)]">
                {submittedIncident.status === 'cancelled'
                  ? lang === 'th'
                    ? 'ยกเลิกเคสฉุกเฉินแล้ว'
                    : 'Emergency alert cancelled'
                  : submittedIncident.status === 'open'
                    ? lang === 'th'
                      ? 'แจ้งเหตุฉุกเฉินถึงเจ้าหน้าที่แล้ว'
                      : 'Emergency responders notified'
                    : lang === 'th'
                      ? EMERGENCY_STATUS_META[submittedIncident.status].labelTh
                      : EMERGENCY_STATUS_META[submittedIncident.status].labelEn}
              </h3>
              <p className="text-xs text-[var(--color-text-body)]">
                {getIncidentTypeLabel(submittedIncident.incident_type, lang)}
                {submittedIncident.place_note ? ` · ${submittedIncident.place_note}` : ''}
              </p>
              <div className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                {submittedIncident.latitude != null && submittedIncident.longitude != null
                  ? `GPS ${submittedIncident.latitude.toFixed(5)}, ${submittedIncident.longitude.toFixed(5)}`
                  : submittedIncident.location_error || ''}
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-3 py-2.5 text-xs font-medium text-rose-900 dark:text-rose-200 flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {warnings.length > 0 && (
              <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                {warnings.map((msg, idx) => (
                  <p key={idx}>{msg}</p>
                ))}
              </div>
            )}

            {/* Quick Emergency Hotlines */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 space-y-2">
              <div className="text-xs font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'โทรฉุกเฉินเร่งด่วน (แตะเพื่อโทร)' : 'Quick Emergency Hotlines'}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { number: '1669', labelTh: 'การแพทย์ฉุกเฉิน 1669', labelEn: 'Medical EMS 1669' },
                  { number: '191', labelTh: 'เหตุด่วนเหตุร้าย 191', labelEn: 'Police 191' },
                  { number: '199', labelTh: 'ดับเพลิง/กู้ภัย 199', labelEn: 'Fire & Rescue 199' },
                  ...(activeSchool.phone?.trim()
                    ? [
                        {
                          number: activeSchool.phone.trim(),
                          labelTh: `ห้องธุรการ (${activeSchool.phone.trim()})`,
                          labelEn: `School (${activeSchool.phone.trim()})`,
                        },
                      ]
                    : []),
                ].map((line) => (
                  <a
                    key={line.number}
                    href={`tel:${line.number.replace(/[^0-9+]/g, '')}`}
                    className="h-10 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-rose-50 dark:hover:bg-rose-950/30 text-xs font-bold text-[var(--color-text-title)] inline-flex items-center gap-2 transition"
                  >
                    <PhoneCall className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
                    <span className="truncate">{lang === 'th' ? line.labelTh : line.labelEn}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = submittedIncident.id;
                  closeModal();
                  if (onOpenActiveCase) {
                    onOpenActiveCase(id);
                  } else {
                    window.dispatchEvent(
                      new CustomEvent('eduverse:open-emergency', { detail: { incidentId: id } })
                    );
                  }
                }}
                className="flex-1 min-h-[44px] rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer transition"
              >
                {lang === 'th' ? 'ติดตามสถานะเคส' : 'Track case status'}
              </button>
              {(submittedIncident.status === 'open' &&
                (canReporterCancelEmergencyIncident(submittedIncident, currentUser) ||
                  submittedIncident.reporter_user_id === currentUser?.id)) && (
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => void handleCancelSubmittedIncident()}
                  className="min-h-[44px] px-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-xs font-bold text-[var(--color-text-body)] cursor-pointer transition disabled:opacity-60"
                >
                  {isCancelling
                    ? lang === 'th'
                      ? 'กำลังยกเลิก...'
                      : 'Cancelling...'
                    : lang === 'th'
                      ? 'แจ้งผิดพลาด / ยกเลิกเคส'
                      : 'False alarm / Cancel'}
                </button>
              )}
            </div>
          </div>
        )}
      </BaseModal>
    </>
  );
};
