import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Ambulance, Camera, CheckCircle2, FileAudio, LocateFixed, Mic, ShieldAlert, Trash2, Video } from 'lucide-react';
import type { AuthUser, School, Student, Teacher } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { appendAuditLog } from '../../lib/auditLog';
import { sendEduVerseNotification } from '../../lib/pushNotifications';
import { getSupabaseClient } from '../../services/supabase/client';
import { resolveOwnStudent } from '../../lib/attendanceScope';

export type EmergencyIncidentType =
  | 'danger'
  | 'medical'
  | 'violence'
  | 'accident'
  | 'other';

interface EmergencySOSButtonProps {
  lang: 'th' | 'en';
  currentUser: AuthUser | null;
  activeSchool: School;
  students?: Student[];
  teachers?: Teacher[];
}

const EMERGENCY_TYPES: Array<{
  id: EmergencyIncidentType;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'danger', labelTh: 'อันตราย/ภัยคุกคาม', labelEn: 'Danger or threat' },
  { id: 'medical', labelTh: 'เจ็บป่วยฉุกเฉิน', labelEn: 'Medical emergency' },
  { id: 'violence', labelTh: 'ถูกทำร้าย/ล่วงละเมิด', labelEn: 'Violence or abuse' },
  { id: 'accident', labelTh: 'อุบัติเหตุ', labelEn: 'Accident' },
  { id: 'other', labelTh: 'ช่วยเหลือด่วน', labelEn: 'Urgent help' },
];

function normalizeRoom(value?: string | null): string {
  return (value || '')
    .toLowerCase()
    .replace(/ห้อง/g, '')
    .replace(/room/g, '')
    .replace(/[^a-z0-9ก-๙]+/g, '')
    .trim();
}

export const EmergencySOSButton: React.FC<EmergencySOSButtonProps> = ({
  lang,
  currentUser,
  activeSchool,
  students = [],
  teachers = [],
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [incidentType, setIncidentType] = useState<EmergencyIncidentType>('danger');
  const [isSending, setIsSending] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [evidenceFiles, setEvidenceFiles] = useState<Array<{ file: File; kind: 'photo' | 'video' | 'audio' }>>([]);
  const [locationStatus, setLocationStatus] = useState<string | null>(null);
  const [includeLocation, setIncludeLocation] = useState(true);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartedRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (holdTimerRef.current !== null) window.clearInterval(holdTimerRef.current);
  }, []);

  const resetHold = () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartedRef.current = null;
    setHoldProgress(0);
  };

  const openModal = () => {
    setSent(false);
    setError(null);
    setLocationStatus(null);
    setIncludeLocation(true);
    setEvidenceFiles([]);
    setIsOpen(true);
  };

  const addEvidence = (
    incoming: FileList | null,
    kind: 'photo' | 'video' | 'audio'
  ) => {
    if (!incoming || incoming.length === 0) return;
    const file = incoming[0];
    const maxBytes =
      kind === 'photo' ? 8 * 1024 * 1024 :
      kind === 'audio' ? 12 * 1024 * 1024 :
      40 * 1024 * 1024;
    if (file.size > maxBytes) {
      setError(
        lang === 'th'
          ? `ไฟล์${kind === 'photo' ? 'รูปภาพ' : kind === 'video' ? 'วิดีโอ' : 'เสียง'}ใหญ่เกินกำหนด`
          : `The ${kind} file is too large`
      );
      return;
    }
    setError(null);
    setEvidenceFiles((current) => {
      const next = current.filter((item) => item.kind !== kind);
      return [...next, { file, kind }].slice(0, 3);
    });
  };

  const removeEvidence = (kind: 'photo' | 'video' | 'audio') => {
    setEvidenceFiles((current) => current.filter((item) => item.kind !== kind));
  };

  const getLocation = (): Promise<
    { lat: number; lng: number; accuracy: number } | { locationError: string }
  > =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ locationError: 'อุปกรณ์หรือเบราว์เซอร์ไม่รองรับ GPS' });
        return;
      }

      const toPosition = (position: GeolocationPosition) => ({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: Number.isFinite(position.coords.accuracy)
          ? Math.round(position.coords.accuracy)
          : 0,
      });

      navigator.geolocation.getCurrentPosition(
        (position) => resolve(toPosition(position)),
        (firstError) => {
          if (firstError.code === firstError.PERMISSION_DENIED) {
            resolve({ locationError: 'ผู้แจ้งยังไม่ได้อนุญาตให้ใช้พิกัดตำแหน่ง' });
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (position) => resolve(toPosition(position)),
            (secondError) => {
              if (secondError.code === secondError.PERMISSION_DENIED) {
                resolve({ locationError: 'ผู้แจ้งยังไม่ได้อนุญาตให้ใช้พิกัดตำแหน่ง' });
              } else if (secondError.code === secondError.TIMEOUT) {
                resolve({ locationError: 'อุปกรณ์ไม่รับสัญญาณ GPS ภายในเวลาที่กำหนด' });
              } else {
                resolve({ locationError: 'ไม่สามารถอ่านพิกัดตำแหน่งปัจจุบันได้' });
              }
            },
            { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
          );
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 0 }
      );
    });

  const submitEmergency = async () => {
    if (!currentUser || isSending) return;
    resetHold();
    setIsSending(true);
    setError(null);

    const locationResult = includeLocation
      ? await getLocation()
      : { locationError: 'ผู้แจ้งเลือกไม่แนบพิกัดตำแหน่ง' };
    const location = 'locationError' in locationResult ? null : locationResult;
    const locationError =
      'locationError' in locationResult ? locationResult.locationError : null;
    setLocationStatus(locationError);
    const incidentId = `sos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const selectedType = EMERGENCY_TYPES.find((item) => item.id === incidentType);
    const reporterName =
      currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email || 'ผู้แจ้งเหตุ';
    const locationText = location
      ? `พิกัด ${location.lat.toFixed(6)}, ${location.lng.toFixed(6)} (ความแม่นยำ ±${location.accuracy} ม.)`
      : `ไม่ได้รับพิกัดจากอุปกรณ์ — ${locationError || 'สัญญาณตำแหน่งไม่พร้อมใช้งาน'}`;
    const incidentLabel = lang === 'th'
      ? selectedType?.labelTh || 'เหตุฉุกเฉิน'
      : selectedType?.labelEn || 'Emergency';

    appendAuditLog(activeSchool.id, {
      actorName: reporterName,
      actorRole: currentUser.role,
      actionType: 'emergency_sos',
      targetLabel: reporterName,
      details: `${incidentLabel} · ${locationText} · Incident ${incidentId}`,
    });

    const client = getSupabaseClient();
    const ownStudent =
      currentUser.role === 'student' || currentUser.role === 'parent'
        ? resolveOwnStudent(currentUser, students)
        : undefined;
    const homeroomTeacherIds = ownStudent
      ? teachers
          .filter((teacher) =>
            (teacher.homeroomClasses || []).some((className) =>
              normalizeRoom(className) === normalizeRoom(ownStudent.room)
              || normalizeRoom(className).includes(normalizeRoom(ownStudent.gradeLevel))
            )
          )
          .map((teacher) => teacher.id)
      : [];
    const targetUserIds = Array.from(new Set(homeroomTeacherIds)).slice(0, 20);
    const targetStudentIds =
      currentUser.role === 'student' || currentUser.role === 'parent'
        ? ownStudent
          ? [ownStudent.id]
          : currentUser.studentRecordId
            ? [currentUser.studentRecordId]
            : []
        : [];
    const evidencePaths: string[] = [];
    const evidenceTypes: string[] = [];

    if (client) {
      for (const [index, evidence] of evidenceFiles.entries()) {
        const rawExtension = evidence.file.name.split('.').pop()?.toLowerCase() || '';
        const safeExtension = /^[a-z0-9]{1,8}$/.test(rawExtension) ? rawExtension : (
          evidence.kind === 'photo' ? 'jpg' :
          evidence.kind === 'video' ? 'mp4' :
          'm4a'
        );
        const path =
          `${activeSchool.id}/${currentUser.id}/${incidentId}/` +
          `${evidence.kind}-${index + 1}.${safeExtension}`;
        const { error: uploadError } = await client.storage
          .from('emergency-evidence')
          .upload(path, evidence.file, {
            contentType: evidence.file.type || undefined,
            upsert: false,
            cacheControl: '3600',
          });
        if (uploadError) {
          console.error('Could not upload emergency evidence:', uploadError);
          setError(
            lang === 'th'
              ? 'ส่งข้อความฉุกเฉินแล้วแต่อัปโหลดหลักฐานบางส่วนไม่สำเร็จ'
              : 'The alert was sent, but some evidence could not be uploaded.'
          );
        } else {
          evidencePaths.push(path);
          evidenceTypes.push(evidence.kind);
        }
      }
    }

    if (client) {
      try {
        const { error: insertError } = await client.from('emergency_incidents').insert({
          id: incidentId,
          school_id: activeSchool.id,
          reporter_user_id: currentUser.id,
          reporter_name: reporterName,
          reporter_role: currentUser.role,
          incident_type: incidentType,
          latitude: location?.lat ?? null,
          longitude: location?.lng ?? null,
          location_accuracy_meters: location?.accuracy ?? null,
          location_error: locationError,
          target_user_ids: targetUserIds,
          target_student_ids: targetStudentIds,
          evidence_paths: evidencePaths,
          evidence_types: evidenceTypes,
          status: 'open',
        });
        if (insertError) throw insertError;
      } catch (insertFailure) {
        console.error('Could not persist emergency incident:', insertFailure);
      }
    }

    const notificationBase = {
      title: `🚨 ฉุกเฉิน: ${incidentLabel} — ${reporterName}`,
      body: `${locationText} · กรุณาตรวจสอบและตอบกลับทันที`,
      category: 'system' as const,
      priority: 'urgent' as const,
      tag: incidentId,
      dedupeByTag: false,
      schoolId: activeSchool.id,
      dispatchRemotePush: true,
      excludeSelf: true,
      data: {
        url: '/?tab=dashboard&emergency=' + encodeURIComponent(incidentId),
        incidentId,
        incidentType,
        latitude: location?.lat,
        longitude: location?.lng,
        locationError,
        evidenceCount: evidencePaths.length,
      },
      metadata: {
        schoolId: activeSchool.id,
        incidentId,
        incidentType,
        location,
      },
    };

    if (currentUser.role === 'student' || currentUser.role === 'parent') {
      if (targetUserIds.length > 0) {
        await sendEduVerseNotification({
          ...notificationBase,
          targetUserIds,
          targetRoles: ['teacher'],
        });
      } else {
        await sendEduVerseNotification({
          ...notificationBase,
          targetRoles: ['teacher'],
        });
      }
      if (targetStudentIds.length > 0) {
        await sendEduVerseNotification({
          ...notificationBase,
          targetStudentIds,
          targetRoles: ['parent'],
        });
      }
      await sendEduVerseNotification({
        ...notificationBase,
        targetRoles: ['admin', 'super_admin'],
      });
    } else if (currentUser.role === 'teacher') {
      await sendEduVerseNotification({
        ...notificationBase,
        targetRoles: ['admin', 'super_admin'],
      });
    } else {
      await sendEduVerseNotification({
        ...notificationBase,
        targetRoles: ['teacher', 'admin', 'super_admin'],
      });
    }

    setIsSending(false);
    setSent(true);
  };

  const beginHold = () => {
    if (isSending || sent) return;
    holdStartedRef.current = Date.now();
    holdTimerRef.current = window.setInterval(() => {
      if (holdStartedRef.current === null) return;
      const elapsed = Date.now() - holdStartedRef.current;
      const progress = Math.min(100, (elapsed / 1600) * 100);
      setHoldProgress(progress);
      if (elapsed >= 1600) {
        resetHold();
        void submitEmergency();
      }
    }, 40);
  };

  return (
    <>
      <button
        type="button"
        onClick={openModal}
        className="fixed right-3 bottom-[68px] z-[48] w-[58px] h-[58px] rounded-full bg-rose-600 text-white shadow-[0_10px_30px_rgba(225,29,72,.38)] border-4 border-white/90 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-transform"
        aria-label={lang === 'th' ? 'แจ้งเหตุฉุกเฉินและส่งพิกัดด่วน' : 'Emergency SOS and current location'}
      >
        <ShieldAlert className="w-5 h-5" />
        <span className="text-[9px] font-black leading-none mt-0.5">SOS</span>
      </button>

      <BaseModal
        isOpen={isOpen}
        onClose={() => {
          resetHold();
          setIsOpen(false);
        }}
        hideHeader
        title={lang === 'th' ? 'แจ้งเหตุฉุกเฉิน' : 'Emergency SOS'}
        maxWidthClass="max-w-md"
        showMobileHandle
        bodyClassName="p-5 space-y-4"
      >
        {!sent ? (
          <>
            <div className="text-center">
              <div className="w-14 h-14 mx-auto rounded-full bg-rose-100 text-rose-700 border border-rose-300 flex items-center justify-center">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="mt-3 type-section-title text-rose-700">
                {lang === 'th' ? 'ปุ่มแจ้งเหตุฉุกเฉิน SOS' : 'Emergency SOS'}
              </h2>
              <p className="type-meta mt-1">
                {lang === 'th'
                  ? 'ใช้เฉพาะเมื่อต้องการความช่วยเหลือจริง กดค้าง 1.6 วินาทีเพื่อส่ง'
                  : 'Use only for real emergencies. Press and hold for 1.6 seconds.'}
              </p>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3 text-left space-y-2">
              <div className="flex gap-2 text-xs text-[var(--color-text-body)]">
                <LocateFixed className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  {lang === 'th'
                    ? 'ระบบจะขอพิกัดเฉพาะเมื่อกดค้างส่ง ไม่ติดตามตำแหน่งตลอดเวลา'
                    : 'Location is requested only when the SOS is sent. It is not continuously tracked.'}
                </span>
              </div>
              <div className="flex gap-2 text-xs text-[var(--color-text-body)]">
                <Ambulance className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  {lang === 'th'
                    ? 'จะแจ้งครู ผู้บริหาร และผู้ปกครองที่เกี่ยวข้องผ่านแอปและการแจ้งเตือน'
                    : 'Teachers, administrators and related guardians are notified.'}
                </span>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={includeLocation}
              onClick={() => setIncludeLocation((current) => !current)}
              className={`w-full min-h-[48px] rounded-xl border px-3 py-2 flex items-center justify-between gap-3 text-left ${
                includeLocation
                  ? 'border-sky-300 bg-sky-50 text-sky-900'
                  : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-body)]'
              }`}
            >
              <span className="flex items-center gap-2 text-xs font-bold">
                <LocateFixed className="w-4 h-4" />
                {lang === 'th' ? 'แนบพิกัดตำแหน่งฉุกเฉิน' : 'Attach emergency location'}
              </span>
              <span
                className={`relative w-10 h-6 rounded-full transition ${
                  includeLocation ? 'bg-sky-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition ${
                    includeLocation ? 'left-5' : 'left-1'
                  }`}
                />
              </span>
            </button>

            <div className="grid grid-cols-2 gap-2">
              {EMERGENCY_TYPES.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setIncidentType(item.id)}
                  className={`min-h-[42px] px-2 py-2 rounded-xl border text-xs font-bold ${
                    incidentType === item.id
                      ? 'border-rose-500 bg-rose-50 text-rose-800'
                      : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)]'
                  }`}
                >
                  {lang === 'th' ? item.labelTh : item.labelEn}
                </button>
              ))}
            </div>

            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(event) => addEvidence(event.target.files, 'photo')}
            />
            <input
              ref={videoInputRef}
              type="file"
              accept="video/*"
              capture="environment"
              className="hidden"
              onChange={(event) => addEvidence(event.target.files, 'video')}
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              capture="user"
              className="hidden"
              onChange={(event) => addEvidence(event.target.files, 'audio')}
            />

            <div className="space-y-2">
              <p className="text-xs font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'แนบหลักฐาน (ไม่บังคับ)' : 'Evidence (optional)'}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { kind: 'photo' as const, icon: Camera, labelTh: 'ถ่ายรูป', labelEn: 'Photo' },
                  { kind: 'video' as const, icon: Video, labelTh: 'คลิปสั้น', labelEn: 'Short clip' },
                  { kind: 'audio' as const, icon: Mic, labelTh: 'บันทึกเสียง', labelEn: 'Audio' },
                ]).map(({ kind, icon: Icon, labelTh, labelEn }) => {
                  const evidence = evidenceFiles.find((item) => item.kind === kind);
                  return (
                    <button
                      type="button"
                      key={kind}
                      onClick={() => {
                        if (kind === 'photo') photoInputRef.current?.click();
                        if (kind === 'video') videoInputRef.current?.click();
                        if (kind === 'audio') audioInputRef.current?.click();
                      }}
                      className={`min-h-[68px] rounded-xl border px-2 py-2 text-[11px] font-bold flex flex-col items-center justify-center gap-1 ${
                        evidence
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)]'
                      }`}
                    >
                      {kind === 'audio' ? <FileAudio className="w-5 h-5" /> : <Icon className="w-5 h-5" />}
                      <span className="truncate max-w-full">
                        {evidence ? evidence.file.name : (lang === 'th' ? labelTh : labelEn)}
                      </span>
                      {evidence && (
                        <span
                          role="button"
                          tabIndex={0}
                          onClick={(event) => {
                            event.stopPropagation();
                            removeEvidence(kind);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' || event.key === ' ') {
                              event.preventDefault();
                              event.stopPropagation();
                              removeEvidence(kind);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[10px] text-rose-700"
                        >
                          <Trash2 className="w-3 h-3" />
                          {lang === 'th' ? 'ลบ' : 'Remove'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[var(--color-text-muted)]">
                {lang === 'th'
                  ? 'รูปไม่เกิน 8 MB · คลิปไม่เกิน 40 MB · เสียงไม่เกิน 12 MB'
                  : 'Photo 8 MB max · Clip 40 MB max · Audio 12 MB max'}
              </p>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 flex gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              type="button"
              onPointerDown={beginHold}
              onPointerUp={resetHold}
              onPointerCancel={resetHold}
              onPointerLeave={resetHold}
              disabled={isSending}
              className="relative w-full min-h-[56px] overflow-hidden rounded-2xl bg-rose-700 text-white text-sm font-black flex items-center justify-center gap-2 select-none touch-none"
            >
              <span
                className="absolute inset-y-0 left-0 bg-rose-500 transition-[width] duration-75"
                style={{ width: `${holdProgress}%` }}
              />
              <span className="relative z-10">
                {isSending
                  ? (lang === 'th' ? 'กำลังส่ง...' : 'Sending...')
                  : (lang === 'th' ? 'กดค้างส่ง SOS' : 'Press and hold to send SOS')}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full min-h-[38px] text-xs font-bold text-[var(--color-text-muted)]"
            >
              {lang === 'th' ? 'ยกเลิก' : 'Cancel'}
            </button>
          </>
        ) : (
          <div className="py-3 text-center space-y-3">
            <CheckCircle2 className="w-14 h-14 mx-auto text-emerald-600" />
            <h2 className="type-section-title">
              {lang === 'th' ? 'ส่งแจ้งเหตุฉุกเฉินแล้ว' : 'Emergency alert sent'}
            </h2>
            <p className="type-meta">
              {lang === 'th'
                ? 'ผู้รับแจ้งควรรีบติดต่อและประสานความช่วยเหลือ หากอันตรายร้ายแรงให้โทร 191 หรือ 1669'
                : 'Recipients should respond immediately. For severe danger, call local emergency services.'}
            </p>
            {locationStatus && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                {lang === 'th' ? `ไม่มีพิกัด: ${locationStatus}` : `Location unavailable: ${locationStatus}`}
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-[var(--color-primary)] text-white text-sm font-bold"
            >
              {lang === 'th' ? 'ปิด' : 'Close'}
            </button>
          </div>
        )}
      </BaseModal>
    </>
  );
};
