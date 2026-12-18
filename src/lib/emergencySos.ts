import { appendAuditLog } from './auditLog';
import { resolveOwnStudent, resolveOwnTeacher } from './attendanceScope';
import { sendEduVerseNotification } from './pushNotifications';
import { canonicalSchoolRoom, findHomeroomTeachersForRoom } from './timetableRoomMatch';
import { getSupabaseClient } from '../services/supabase/client';
import type { AuthUser, School, Student, Teacher, UserRole } from '../types';

function safeGetSupabaseClient() {
  try {
    return getSupabaseClient();
  } catch {
    return null;
  }
}

export type EmergencyIncidentType =
  | 'danger'
  | 'medical'
  | 'violence'
  | 'accident'
  | 'other';

export type EmergencyIncidentStatus =
  | 'open'
  | 'acknowledged'
  | 'responding'
  | 'resolved'
  | 'cancelled';

export interface EmergencyIncidentRecord {
  id: string;
  school_id: string;
  reporter_user_id: string;
  reporter_name: string;
  reporter_role: string;
  incident_type: EmergencyIncidentType;
  latitude: number | null;
  longitude: number | null;
  location_accuracy_meters: number | null;
  location_error: string | null;
  target_user_ids: string[];
  target_student_ids: string[];
  evidence_paths: string[];
  evidence_types: string[];
  status: EmergencyIncidentStatus;
  created_at: string;
  acknowledged_at?: string | null;
  acknowledged_by?: string | null;
  resolved_at?: string | null;
  resolved_by?: string | null;
  resolution_note?: string | null;
  // Client-side resilience helpers (not sent to Supabase columns)
  place_note?: string;
  detail_note?: string;
  synced_to_server?: boolean;
  local_evidence?: Array<{ kind: 'photo' | 'video' | 'audio'; dataUrl: string; name: string }>;
}

export interface ParsedEmergencyLocationContext {
  placeNote: string;
  detailNote: string;
  gpsError: string;
}

export interface ReporterEmergencyContext {
  roomLabel?: string;
  bloodType?: string;
  allergies?: string[];
  chronicDiseases?: string[];
  emergencyContactName?: string;
  emergencyPhone?: string;
  homeroomTeacherNames?: string[];
}

export const EMERGENCY_INCIDENT_TYPES: Array<{
  id: EmergencyIncidentType;
  labelTh: string;
  labelEn: string;
  shortTh: string;
  shortEn: string;
  hintTh: string;
  hintEn: string;
}> = [
  {
    id: 'medical',
    labelTh: 'เจ็บป่วยฉุกเฉิน',
    labelEn: 'Medical emergency',
    shortTh: 'เจ็บป่วย',
    shortEn: 'Medical',
    hintTh: 'เป็นลม เจ็บหน้าอก หอบหืด แพ้รุนแรง',
    hintEn: 'Fainting, asthma, severe symptoms',
  },
  {
    id: 'accident',
    labelTh: 'อุบัติเหตุ',
    labelEn: 'Accident',
    shortTh: 'อุบัติเหตุ',
    shortEn: 'Accident',
    hintTh: 'หกล้ม บาดเจ็บ รถชน ของหล่นทับ',
    hintEn: 'Fall, injury, campus accident',
  },
  {
    id: 'danger',
    labelTh: 'อันตราย / ภัยคุกคาม',
    labelEn: 'Danger or threat',
    shortTh: 'อันตราย',
    shortEn: 'Danger',
    hintTh: 'บุคคลน่าสงสัย ไฟไหม้ สารเคมี ไฟรั่ว',
    hintEn: 'Intruder, fire, hazard',
  },
  {
    id: 'violence',
    labelTh: 'ถูกทำร้าย / ทะเลาะวิวาท',
    labelEn: 'Violence or abuse',
    shortTh: 'ถูกทำร้าย',
    shortEn: 'Violence',
    hintTh: 'ทำร้ายร่างกาย ข่มขู่ ถูกล่วงละเมิด',
    hintEn: 'Assault, bullying, threat',
  },
  {
    id: 'other',
    labelTh: 'ขอความช่วยเหลือด่วน',
    labelEn: 'Urgent assistance',
    shortTh: 'ช่วยเหลือด่วน',
    shortEn: 'Urgent help',
    hintTh: 'ติดลิฟต์ หลงทาง เหตุด่วนอื่นๆ',
    hintEn: 'Stuck, lost, other urgent help',
  },
];

export const EMERGENCY_STATUS_META: Record<
  EmergencyIncidentStatus,
  { labelTh: string; labelEn: string; tone: 'danger' | 'warning' | 'info' | 'success' | 'neutral' }
> = {
  open: { labelTh: 'รอรับเรื่องด่วน', labelEn: 'Awaiting response', tone: 'danger' },
  acknowledged: { labelTh: 'รับเรื่องแล้ว', labelEn: 'Acknowledged', tone: 'warning' },
  responding: { labelTh: 'กำลังเข้าช่วยเหลือ', labelEn: 'Responding', tone: 'info' },
  resolved: { labelTh: 'ปิดเคสเรียบร้อย', labelEn: 'Resolved', tone: 'success' },
  cancelled: { labelTh: 'ยกเลิกเคส', labelEn: 'Cancelled', tone: 'neutral' },
};

export const EMERGENCY_QUICK_LOCATIONS_TH = [
  'ห้องเรียน',
  'อาคารเรียน',
  'ห้องพยาบาล',
  'โรงอาหาร',
  'สนามกีฬา',
  'ห้องน้ำ / ทางเดิน',
] as const;

export const EMERGENCY_QUICK_LOCATIONS_EN = [
  'Classroom',
  'Academic building',
  'Infirmary',
  'Cafeteria',
  'Sports field',
  'Restroom / Hallway',
] as const;

export const EMERGENCY_LOCAL_STORAGE_KEY = 'eduverse_emergency_incidents_v1';
export const EMERGENCY_BROADCAST_CHANNEL = 'eduverse_emergency_sos_channel';
const LOCAL_INCIDENTS_STORAGE_KEY = EMERGENCY_LOCAL_STORAGE_KEY;
const MAX_LOCAL_INCIDENTS = 60;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuidString(value: string | null | undefined): boolean {
  return Boolean(value && UUID_RE.test(value.trim()));
}

export function getIncidentTypeLabel(type: EmergencyIncidentType, lang: 'th' | 'en'): string {
  const found = EMERGENCY_INCIDENT_TYPES.find((item) => item.id === type);
  if (!found) return lang === 'th' ? 'เหตุฉุกเฉิน' : 'Emergency';
  return lang === 'th' ? found.labelTh : found.labelEn;
}

export function getEmergencyRoleLabel(role: string, lang: 'th' | 'en'): string {
  if (role === 'student') return lang === 'th' ? 'นักเรียน' : 'Student';
  if (role === 'teacher') return lang === 'th' ? 'ครู' : 'Teacher';
  if (role === 'parent') return lang === 'th' ? 'ผู้ปกครอง' : 'Parent';
  if (role === 'super_admin') return lang === 'th' ? 'ผู้ดูแลระบบ' : 'Super Admin';
  return lang === 'th' ? 'ผู้บริหาร' : 'Administrator';
}

export function encodeLocationContext(params: {
  placeNote?: string;
  detailNote?: string;
  gpsError?: string | null;
}): string | null {
  const place = (params.placeNote || '').replace(/[\r\n|]+/g, ' ').trim();
  const detail = (params.detailNote || '').replace(/[\r\n|]+/g, ' ').trim();
  const gpsError = (params.gpsError || '').replace(/[\r\n|]+/g, ' ').trim();

  if (!place && !detail) {
    return gpsError || null;
  }

  const parts: string[] = [];
  if (place) parts.push(`สถานที่: ${place}`);
  if (detail) parts.push(`รายละเอียด: ${detail}`);
  if (gpsError) parts.push(`GPS: ${gpsError}`);
  return parts.join(' | ');
}

export function parseLocationContext(
  locationError?: string | null,
  directPlaceNote?: string,
  directDetailNote?: string
): ParsedEmergencyLocationContext {
  const result: ParsedEmergencyLocationContext = {
    placeNote: (directPlaceNote || '').trim(),
    detailNote: (directDetailNote || '').trim(),
    gpsError: '',
  };

  const raw = (locationError || '').trim();
  if (!raw) return result;

  const segments = raw.split('|').map((s) => s.trim()).filter(Boolean);
  let matchedTagged = false;

  for (const segment of segments) {
    if (segment.startsWith('สถานที่:')) {
      matchedTagged = true;
      if (!result.placeNote) {
        result.placeNote = segment.slice('สถานที่:'.length).trim();
      }
    } else if (segment.startsWith('รายละเอียด:')) {
      matchedTagged = true;
      if (!result.detailNote) {
        result.detailNote = segment.slice('รายละเอียด:'.length).trim();
      }
    } else if (segment.startsWith('GPS:')) {
      matchedTagged = true;
      result.gpsError = segment.slice('GPS:'.length).trim();
    }
  }

  if (!matchedTagged) {
    result.gpsError = raw;
  }

  return result;
}

export function normalizeEmergencyIncidentRow(
  row: Record<string, unknown>,
  localOverride?: EmergencyIncidentRecord
): EmergencyIncidentRecord {
  const parsedContext = parseLocationContext(
    typeof row.location_error === 'string' ? row.location_error : localOverride?.location_error,
    typeof row.place_note === 'string' ? row.place_note : localOverride?.place_note,
    typeof row.detail_note === 'string' ? row.detail_note : localOverride?.detail_note
  );

  const statusRaw = String(row.status || localOverride?.status || 'open');
  const status: EmergencyIncidentStatus =
    statusRaw === 'acknowledged' ||
    statusRaw === 'responding' ||
    statusRaw === 'resolved' ||
    statusRaw === 'cancelled'
      ? statusRaw
      : 'open';

  const typeRaw = String(row.incident_type || localOverride?.incident_type || 'other');
  const incidentType: EmergencyIncidentType =
    typeRaw === 'danger' ||
    typeRaw === 'medical' ||
    typeRaw === 'violence' ||
    typeRaw === 'accident'
      ? typeRaw
      : 'other';

  return {
    id: String(row.id || localOverride?.id || ''),
    school_id: String(row.school_id || localOverride?.school_id || ''),
    reporter_user_id: String(row.reporter_user_id || localOverride?.reporter_user_id || ''),
    reporter_name: String(row.reporter_name || localOverride?.reporter_name || 'ผู้แจ้งเหตุ'),
    reporter_role: String(row.reporter_role || localOverride?.reporter_role || 'student'),
    incident_type: incidentType,
    latitude: typeof row.latitude === 'number' ? row.latitude : localOverride?.latitude ?? null,
    longitude: typeof row.longitude === 'number' ? row.longitude : localOverride?.longitude ?? null,
    location_accuracy_meters:
      typeof row.location_accuracy_meters === 'number'
        ? row.location_accuracy_meters
        : localOverride?.location_accuracy_meters ?? null,
    location_error:
      typeof row.location_error === 'string'
        ? row.location_error
        : localOverride?.location_error ?? null,
    target_user_ids: Array.isArray(row.target_user_ids)
      ? row.target_user_ids.map(String)
      : localOverride?.target_user_ids || [],
    target_student_ids: Array.isArray(row.target_student_ids)
      ? row.target_student_ids.map(String)
      : localOverride?.target_student_ids || [],
    evidence_paths: Array.isArray(row.evidence_paths)
      ? row.evidence_paths.map(String)
      : localOverride?.evidence_paths || [],
    evidence_types: Array.isArray(row.evidence_types)
      ? row.evidence_types.map(String)
      : localOverride?.evidence_types || [],
    status,
    created_at: String(row.created_at || localOverride?.created_at || new Date().toISOString()),
    acknowledged_at:
      typeof row.acknowledged_at === 'string'
        ? row.acknowledged_at
        : localOverride?.acknowledged_at ?? null,
    acknowledged_by:
      typeof row.acknowledged_by === 'string'
        ? row.acknowledged_by
        : localOverride?.acknowledged_by ?? null,
    resolved_at:
      typeof row.resolved_at === 'string' ? row.resolved_at : localOverride?.resolved_at ?? null,
    resolved_by:
      typeof row.resolved_by === 'string' ? row.resolved_by : localOverride?.resolved_by ?? null,
    resolution_note:
      typeof row.resolution_note === 'string'
        ? row.resolution_note
        : localOverride?.resolution_note ?? null,
    place_note: parsedContext.placeNote || undefined,
    detail_note: parsedContext.detailNote || undefined,
    synced_to_server:
      typeof row.synced_to_server === 'boolean'
        ? row.synced_to_server
        : localOverride?.synced_to_server ?? true,
    local_evidence: localOverride?.local_evidence,
  };
}

export function collectTeacherTargetIds(
  teachers: readonly Teacher[],
  ownStudent?: Student
): string[] {
  const matchedTeachers = ownStudent
    ? findHomeroomTeachersForRoom(
        teachers,
        canonicalSchoolRoom(ownStudent.gradeLevel, ownStudent.room)
      )
    : [];

  const source = matchedTeachers.length > 0 ? matchedTeachers : teachers;
  const ids = new Set<string>();
  for (const teacher of source) {
    if (teacher.id) ids.add(teacher.id);
    if (teacher.teacherIdNumber) ids.add(teacher.teacherIdNumber);
    if (teacher.email) ids.add(teacher.email.trim().toLowerCase());
  }
  return Array.from(ids).slice(0, 40);
}

export function canUserAccessEmergencyIncident(
  incident: Pick<
    EmergencyIncidentRecord,
    'school_id' | 'reporter_user_id' | 'target_user_ids' | 'target_student_ids'
  >,
  currentUser: AuthUser | null | undefined,
  teachers: readonly Teacher[] = [],
  ownStudentIds: readonly string[] = []
): boolean {
  if (!currentUser) return false;
  if (incident.school_id && currentUser.schoolId && incident.school_id !== currentUser.schoolId && currentUser.role !== 'super_admin') {
    return false;
  }

  if (currentUser.role === 'admin' || currentUser.role === 'super_admin') {
    return true;
  }

  if (incident.reporter_user_id && incident.reporter_user_id === currentUser.id) {
    return true;
  }

  if (currentUser.role === 'teacher') {
    const targetUserIds = Array.isArray(incident.target_user_ids) ? incident.target_user_ids : [];
    if (targetUserIds.length === 0) return true;

    const ownTeacher = resolveOwnTeacher(currentUser, [...teachers]);
    const myIdentifiers = new Set<string>(
      [
        currentUser.id,
        currentUser.teacherRecordId,
        currentUser.teacherIdNumber,
        currentUser.email?.trim().toLowerCase(),
        ownTeacher?.id,
        ownTeacher?.teacherIdNumber,
        ownTeacher?.email?.trim().toLowerCase(),
      ]
        .filter((v): v is string => Boolean(v && v.trim()))
        .map((v) => v.trim())
    );
    return targetUserIds.some((id) => myIdentifiers.has(id) || myIdentifiers.has(id.toLowerCase()));
  }

  if (currentUser.role === 'parent') {
    const targetStudentIds = Array.isArray(incident.target_student_ids)
      ? incident.target_student_ids
      : [];
    if (targetStudentIds.length === 0) return false;
    const childIds = new Set<string>(
      [
        ...ownStudentIds,
        currentUser.studentRecordId,
        ...(currentUser.childrenStudentIds || []),
      ].filter((v): v is string => Boolean(v && v.trim()))
    );
    return targetStudentIds.some((id) => childIds.has(id));
  }

  return false;
}

export function canUserManageEmergencyIncident(
  role: UserRole | undefined
): boolean {
  return role === 'teacher' || role === 'admin' || role === 'super_admin';
}

export function canReporterCancelEmergencyIncident(
  incident: Pick<EmergencyIncidentRecord, 'reporter_user_id' | 'status'> | null | undefined,
  currentUser: Pick<AuthUser, 'id' | 'role'> | null | undefined
): boolean {
  if (!incident || !currentUser) return false;
  if (canUserManageEmergencyIncident(currentUser.role)) return false;
  return incident.reporter_user_id === currentUser.id && incident.status === 'open';
}

export function isActiveEmergencyStatus(status: EmergencyIncidentStatus): boolean {
  return status === 'open' || status === 'acknowledged' || status === 'responding';
}

export function shouldAutoOpenEmergencyPopup(params: {
  incident: Pick<
    EmergencyIncidentRecord,
    'id' | 'school_id' | 'reporter_user_id' | 'target_user_ids' | 'target_student_ids' | 'status'
  >;
  currentUser: AuthUser | null | undefined;
  teachers?: readonly Teacher[];
  ownStudentIds?: readonly string[];
  seenIds?: ReadonlySet<string>;
}): boolean {
  const { incident, currentUser, teachers = [], ownStudentIds = [], seenIds } = params;
  if (!currentUser || !canUserManageEmergencyIncident(currentUser.role)) {
    return false;
  }
  if (incident.status !== 'open') {
    return false;
  }
  if (incident.reporter_user_id && incident.reporter_user_id === currentUser.id) {
    return false;
  }
  if (seenIds?.has(incident.id)) {
    return false;
  }
  return canUserAccessEmergencyIncident(incident, currentUser, teachers, ownStudentIds);
}

let lastSirenPlayedAt = 0;

export function playEmergencySiren(): void {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  if (now - lastSirenPlayedAt < 1800) return;
  lastSirenPlayedAt = now;

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const pattern: Array<{ freq: number; start: number; dur: number }> = [
      { freq: 880, start: 0, dur: 0.18 },
      { freq: 660, start: 0.2, dur: 0.18 },
      { freq: 920, start: 0.42, dur: 0.18 },
      { freq: 660, start: 0.62, dur: 0.18 },
      { freq: 960, start: 0.85, dur: 0.28 },
    ];

    const startTime = ctx.currentTime + 0.02;
    for (const note of pattern) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freq, startTime + note.start);
      gain.gain.setValueAtTime(0.001, startTime + note.start);
      gain.gain.exponentialRampToValueAtTime(0.18, startTime + note.start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + note.start + note.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime + note.start);
      osc.stop(startTime + note.start + note.dur + 0.02);
    }

    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore Web Audio restrictions when autoplay is blocked
  }
}

export function resolveReporterEmergencyContext(
  incident: Pick<EmergencyIncidentRecord, 'reporter_user_id' | 'reporter_name' | 'reporter_role' | 'target_student_ids'>,
  students: readonly Student[],
  teachers: readonly Teacher[]
): ReporterEmergencyContext {
  if (incident.reporter_role === 'student' || incident.reporter_role === 'parent') {
    const targetIds = new Set(incident.target_student_ids || []);
    const matchedStudent =
      students.find((s) => targetIds.has(s.id) || s.id === incident.reporter_user_id) ||
      students.find(
        (s) => `${s.firstNameTh} ${s.lastNameTh}`.trim() === incident.reporter_name.trim()
      );
    if (matchedStudent) {
      const roomLabel = canonicalSchoolRoom(matchedStudent.gradeLevel, matchedStudent.room) || matchedStudent.room;
      const homeroomTeachers = findHomeroomTeachersForRoom(teachers, roomLabel);
      const primaryGuardian = matchedStudent.guardians?.find((g) => g.isPrimary) || matchedStudent.guardians?.[0];
      return {
        roomLabel: roomLabel || undefined,
        bloodType: matchedStudent.bloodType,
        allergies: matchedStudent.allergies,
        chronicDiseases: matchedStudent.chronicDiseases,
        emergencyContactName:
          matchedStudent.emergencyContact ||
          primaryGuardian?.name ||
          matchedStudent.guardianName ||
          undefined,
        emergencyPhone:
          matchedStudent.emergencyPhone ||
          primaryGuardian?.phone ||
          matchedStudent.guardianPhone ||
          matchedStudent.motherPhone ||
          matchedStudent.fatherPhone ||
          matchedStudent.phone ||
          undefined,
        homeroomTeacherNames: homeroomTeachers.map((t) => t.fullNameTh).filter(Boolean),
      };
    }
  }

  if (incident.reporter_role === 'teacher' || incident.reporter_role === 'admin') {
    const matchedTeacher = teachers.find(
      (t) =>
        t.id === incident.reporter_user_id ||
        t.fullNameTh.trim() === incident.reporter_name.trim()
    );
    if (matchedTeacher) {
      return {
        roomLabel: matchedTeacher.department || matchedTeacher.homeroomClasses?.[0] || undefined,
        emergencyPhone: matchedTeacher.phone || undefined,
      };
    }
  }

  return {};
}

function readAllLocalEmergencyIncidents(): EmergencyIncidentRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_INCIDENTS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => normalizeEmergencyIncidentRow(item));
  } catch {
    return [];
  }
}

function writeAllLocalEmergencyIncidents(list: EmergencyIncidentRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    const compact = list.slice(0, MAX_LOCAL_INCIDENTS).map((item) => ({
      ...item,
      // Avoid blowing localStorage quota with large video/audio blobs; only keep small photo previews
      local_evidence: item.local_evidence?.filter(
        (ev) => ev.kind === 'photo' && ev.dataUrl.length < 180_000
      ),
    }));
    localStorage.setItem(LOCAL_INCIDENTS_STORAGE_KEY, JSON.stringify(compact));
  } catch (err) {
    console.warn('Could not write local emergency incidents:', err);
  }
}

export function emitEmergencyIncidentUpdated(detail: {
  schoolId: string;
  incidentId: string;
  incident?: EmergencyIncidentRecord;
}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('eduverse:emergency-updated', { detail }));
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const channel = new BroadcastChannel(EMERGENCY_BROADCAST_CHANNEL);
      channel.postMessage(detail);
      channel.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in unsupported contexts
  }
}

export function upsertLocalEmergencyIncident(
  incident: EmergencyIncidentRecord,
  options?: { emit?: boolean }
): EmergencyIncidentRecord {
  const normalized = normalizeEmergencyIncidentRow(
    incident as unknown as Record<string, unknown>,
    incident
  );
  const current = readAllLocalEmergencyIncidents();
  const next = [normalized, ...current.filter((item) => item.id !== normalized.id)]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, MAX_LOCAL_INCIDENTS);
  writeAllLocalEmergencyIncidents(next);
  if (options?.emit !== false) {
    emitEmergencyIncidentUpdated({
      schoolId: normalized.school_id,
      incidentId: normalized.id,
      incident: normalized,
    });
  }
  return normalized;
}

export function listLocalEmergencyIncidentsForSchool(schoolId: string): EmergencyIncidentRecord[] {
  if (!schoolId) return [];
  return readAllLocalEmergencyIncidents()
    .filter((item) => item.school_id === schoolId)
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export function getLocalEmergencyIncidentById(
  schoolId: string,
  incidentId: string
): EmergencyIncidentRecord | null {
  return (
    readAllLocalEmergencyIncidents().find(
      (item) => item.id === incidentId && (!schoolId || item.school_id === schoolId)
    ) || null
  );
}

export function mergeEmergencyIncidents(
  remoteRows: readonly Record<string, unknown>[],
  localRows: readonly EmergencyIncidentRecord[]
): EmergencyIncidentRecord[] {
  const byId = new Map<string, EmergencyIncidentRecord>();
  const localMap = new Map(localRows.map((item) => [item.id, item]));

  for (const raw of remoteRows) {
    const id = typeof raw.id === 'string' ? raw.id : '';
    if (!id) continue;
    byId.set(id, normalizeEmergencyIncidentRow(raw, localMap.get(id)));
  }

  for (const localItem of localRows) {
    if (!byId.has(localItem.id)) {
      byId.set(localItem.id, localItem);
    }
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function fetchEmergencyIncidentsForSchool(params: {
  schoolId: string;
  currentUser: AuthUser | null | undefined;
  teachers?: readonly Teacher[];
  ownStudentIds?: readonly string[];
  includeClosed?: boolean;
}): Promise<EmergencyIncidentRecord[]> {
  const { schoolId, currentUser, teachers = [], ownStudentIds = [], includeClosed = true } = params;
  if (!schoolId || !currentUser) return [];

  const localRows = listLocalEmergencyIncidentsForSchool(schoolId);
  const client = safeGetSupabaseClient();

  let merged = localRows;
  if (client) {
    try {
      let query = client
        .from('emergency_incidents')
        .select('*')
        .eq('school_id', schoolId)
        .order('created_at', { ascending: false })
        .limit(40);
      if (!includeClosed) {
        query = query.in('status', ['open', 'acknowledged', 'responding']);
      }
      const { data, error } = await query;
      if (!error && Array.isArray(data)) {
        merged = mergeEmergencyIncidents(data as Record<string, unknown>[], localRows);
      }
    } catch {
      merged = localRows;
    }
  }

  return merged
    .filter((item) => (includeClosed ? true : isActiveEmergencyStatus(item.status)))
    .filter((item) => canUserAccessEmergencyIncident(item, currentUser, teachers, ownStudentIds));
}

export async function fetchEmergencyIncidentById(
  schoolId: string,
  incidentId: string
): Promise<EmergencyIncidentRecord | null> {
  const localItem = getLocalEmergencyIncidentById(schoolId, incidentId);
  const client = safeGetSupabaseClient();
  if (!client) return localItem;

  try {
    const { data, error } = await client
      .from('emergency_incidents')
      .select('*')
      .eq('id', incidentId)
      .eq('school_id', schoolId)
      .maybeSingle();
    if (error || !data) return localItem;
    const normalized = normalizeEmergencyIncidentRow(data as Record<string, unknown>, localItem || undefined);
    upsertLocalEmergencyIncident(normalized, { emit: false });
    return normalized;
  } catch {
    return localItem;
  }
}

function readFileAsThumbnailDataUrl(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    if (!file.type.startsWith('image/') || file.size > 4 * 1024 * 1024) {
      resolve(null);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : null;
      resolve(result);
    };
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export interface SubmitEmergencyIncidentParams {
  lang: 'th' | 'en';
  currentUser: AuthUser;
  activeSchool: School;
  incidentType: EmergencyIncidentType;
  placeNote?: string;
  detailNote?: string;
  location: { lat: number; lng: number; accuracy: number } | null;
  locationError: string | null;
  evidenceFiles: Array<{ file: File; kind: 'photo' | 'video' | 'audio' }>;
  students?: readonly Student[];
  teachers?: readonly Teacher[];
}

export interface SubmitEmergencyIncidentResult {
  incident: EmergencyIncidentRecord;
  evidenceWarning: string | null;
  serverSyncWarning: string | null;
}

export async function submitEmergencyIncident(
  params: SubmitEmergencyIncidentParams
): Promise<SubmitEmergencyIncidentResult> {
  const {
    lang,
    currentUser,
    activeSchool,
    incidentType,
    placeNote = '',
    detailNote = '',
    location,
    locationError,
    evidenceFiles,
    students = [],
    teachers = [],
  } = params;

  const incidentId = `sos-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const nowIso = new Date().toISOString();

  const ownStudentForReporter =
    currentUser.role === 'student' || currentUser.role === 'parent'
      ? resolveOwnStudent(currentUser, [...students])
      : undefined;

  const reporterName = ownStudentForReporter
    ? `${ownStudentForReporter.firstNameTh} ${ownStudentForReporter.lastNameTh}`.trim()
    : currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email || 'ผู้แจ้งเหตุ';

  const targetUserIds = collectTeacherTargetIds(teachers, ownStudentForReporter);
  const targetStudentIds =
    currentUser.role === 'student' || currentUser.role === 'parent'
      ? ownStudentForReporter
        ? [ownStudentForReporter.id]
        : currentUser.studentRecordId
          ? [currentUser.studentRecordId]
          : []
      : [];

  const encodedLocationError = encodeLocationContext({
    placeNote,
    detailNote,
    gpsError: location ? null : locationError,
  });

  const incidentLabel = getIncidentTypeLabel(incidentType, lang);
  const reporterRoleLabel = getEmergencyRoleLabel(currentUser.role, lang);
  const locationParts: string[] = [];
  if (placeNote.trim()) locationParts.push(placeNote.trim());
  if (location) {
    locationParts.push(
      lang === 'th'
        ? `พิกัด ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)} (±${location.accuracy} ม.)`
        : `GPS ${location.lat.toFixed(5)}, ${location.lng.toFixed(5)} (±${location.accuracy}m)`
    );
  } else {
    locationParts.push(locationError || (lang === 'th' ? 'ไม่มีพิกัด GPS' : 'GPS unavailable'));
  }
  if (detailNote.trim()) locationParts.push(detailNote.trim());
  const summaryLine = locationParts.join(' · ');

  const localEvidence: Array<{ kind: 'photo' | 'video' | 'audio'; dataUrl: string; name: string }> = [];
  for (const ev of evidenceFiles) {
    if (ev.kind === 'photo') {
      const dataUrl = await readFileAsThumbnailDataUrl(ev.file);
      if (dataUrl) {
        localEvidence.push({ kind: 'photo', dataUrl, name: ev.file.name });
      }
    }
  }

  const client = safeGetSupabaseClient();
  const evidencePaths: string[] = [];
  const evidenceTypes: string[] = [];
  let evidenceWarning: string | null = null;
  let serverSyncWarning: string | null = null;
  let syncedToServer = false;

  if (client && evidenceFiles.length > 0 && isUuidString(currentUser.id)) {
    for (const [index, evidence] of evidenceFiles.entries()) {
      const rawExtension = evidence.file.name.split('.').pop()?.toLowerCase() || '';
      const safeExtension = /^[a-z0-9]{1,8}$/.test(rawExtension)
        ? rawExtension
        : evidence.kind === 'photo'
          ? 'jpg'
          : evidence.kind === 'video'
            ? 'mp4'
            : 'm4a';
      const path = `${activeSchool.id}/${currentUser.id}/${incidentId}/${evidence.kind}-${index + 1}.${safeExtension}`;
      const { error: uploadError } = await client.storage
        .from('emergency-evidence')
        .upload(path, evidence.file, {
          contentType: evidence.file.type || undefined,
          upsert: false,
          cacheControl: '3600',
        });
      if (uploadError) {
        console.error('Could not upload emergency evidence:', uploadError);
        evidenceWarning =
          lang === 'th'
            ? 'ส่งสัญญาณฉุกเฉินแล้ว แต่อัปโหลดไฟล์แนบบางส่วนไม่สำเร็จ'
            : 'Alert sent, but some attachments could not be uploaded.';
      } else {
        evidencePaths.push(path);
        evidenceTypes.push(evidence.kind);
      }
    }
  }

  if (client) {
    if (!isUuidString(currentUser.id)) {
      serverSyncWarning =
        lang === 'th'
          ? 'บันทึกแจ้งเหตุในโหมดออฟไลน์/เดโมแล้ว'
          : 'Saved emergency alert locally (offline/demo session).';
    } else {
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
          location_error: encodedLocationError,
          target_user_ids: targetUserIds,
          target_student_ids: targetStudentIds,
          evidence_paths: evidencePaths,
          evidence_types: evidenceTypes,
          status: 'open',
          created_at: nowIso,
        });
        if (insertError) throw insertError;
        syncedToServer = true;
      } catch (insertFailure) {
        console.error('Could not persist emergency incident:', insertFailure);
        serverSyncWarning =
          lang === 'th'
            ? 'แจ้งเตือนในเครื่องแล้ว แต่บันทึกลงฐานข้อมูลกลางไม่สำเร็จ กรุณาโทรประสานงานเพิ่มเติม'
            : 'Local alert triggered, but cloud sync failed. Please also call staff directly.';
      }
    }
  }

  const incident = upsertLocalEmergencyIncident({
    id: incidentId,
    school_id: activeSchool.id,
    reporter_user_id: currentUser.id,
    reporter_name: reporterName,
    reporter_role: currentUser.role,
    incident_type: incidentType,
    latitude: location?.lat ?? null,
    longitude: location?.lng ?? null,
    location_accuracy_meters: location?.accuracy ?? null,
    location_error: encodedLocationError,
    target_user_ids: targetUserIds,
    target_student_ids: targetStudentIds,
    evidence_paths: evidencePaths,
    evidence_types: evidenceTypes,
    status: 'open',
    created_at: nowIso,
    place_note: placeNote.trim() || undefined,
    detail_note: detailNote.trim() || undefined,
    synced_to_server: syncedToServer,
    local_evidence: localEvidence,
  });

  appendAuditLog(activeSchool.id, {
    actorName: reporterName,
    actorRole: currentUser.role,
    actionType: 'emergency_sos',
    targetLabel: reporterName,
    details: `${incidentLabel} · ${summaryLine} · Incident ${incidentId}`,
  });

  const notificationBase = {
    title: `🚨 ฉุกเฉิน: ${incidentLabel} — ${reporterName} (${reporterRoleLabel})`,
    body: `${summaryLine} · กรุณาตรวจสอบและตอบกลับทันที`,
    category: 'system' as const,
    priority: 'urgent' as const,
    tag: incidentId,
    dedupeByTag: false,
    schoolId: activeSchool.id,
    dispatchRemotePush: true,
    excludeSelf: true,
    emergencyIncidentId: incidentId,
    data: {
      url: '/?tab=dashboard&emergency=' + encodeURIComponent(incidentId),
      incidentId,
      incidentType,
      latitude: location?.lat,
      longitude: location?.lng,
      locationError: encodedLocationError,
      evidenceCount: evidencePaths.length,
    },
    metadata: {
      schoolId: activeSchool.id,
      incidentId,
      incidentType,
      reporterUserId: currentUser.id,
      location,
      placeNote: placeNote.trim() || undefined,
    },
  };

  if (currentUser.role === 'student' || currentUser.role === 'parent') {
    await sendEduVerseNotification({
      ...notificationBase,
      ...(targetUserIds.length > 0 ? { targetUserIds } : {}),
      targetRoles: ['teacher'],
    });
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

  return {
    incident,
    evidenceWarning,
    serverSyncWarning,
  };
}

export async function transitionEmergencyIncidentStatus(params: {
  incident: EmergencyIncidentRecord;
  nextStatus: 'acknowledged' | 'responding' | 'resolved' | 'cancelled';
  currentUser: AuthUser;
  schoolId: string;
  resolutionNote?: string;
  lang?: 'th' | 'en';
}): Promise<{ incident: EmergencyIncidentRecord; error: string | null }> {
  const { incident, nextStatus, currentUser, schoolId, resolutionNote, lang = 'th' } = params;
  const nowIso = new Date().toISOString();
  const actorName = currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email || 'เจ้าหน้าที่';
  const cleanNote = (resolutionNote || '').trim() || undefined;

  const patch: Partial<EmergencyIncidentRecord> & Record<string, unknown> = {
    status: nextStatus,
  };

  if (nextStatus === 'acknowledged' || (nextStatus === 'responding' && !incident.acknowledged_at)) {
    patch.acknowledged_at = incident.acknowledged_at || nowIso;
    patch.acknowledged_by = incident.acknowledged_by || (isUuidString(currentUser.id) ? currentUser.id : null);
  }
  if (nextStatus === 'resolved' || nextStatus === 'cancelled') {
    patch.resolved_at = nowIso;
    patch.resolved_by = isUuidString(currentUser.id) ? currentUser.id : null;
    if (cleanNote) {
      patch.resolution_note = cleanNote;
    } else if (nextStatus === 'cancelled' && incident.reporter_user_id === currentUser.id) {
      patch.resolution_note = lang === 'th' ? 'ผู้แจ้งขอยกเลิกเหตุฉุกเฉิน' : 'Cancelled by reporter';
    }
  }

  const isReporterCancel =
    !canUserManageEmergencyIncident(currentUser.role) &&
    nextStatus === 'cancelled' &&
    incident.reporter_user_id === currentUser.id;

  if (isReporterCancel && incident.status !== 'open') {
    return {
      incident,
      error:
        lang === 'th'
          ? 'เจ้าหน้าที่รับเรื่องแล้วหรือเคสถูกปิดแล้ว ไม่สามารถยกเลิกด้วยตนเองได้'
          : 'This incident is already being handled or closed and can no longer be cancelled.',
    };
  }

  let syncError: string | null = null;
  let serverRow: Record<string, unknown> | null = null;
  const client = safeGetSupabaseClient();
  if (client && isUuidString(currentUser.id)) {
    const dbPatch: Record<string, unknown> = {
      status: patch.status,
      ...(patch.acknowledged_at !== undefined ? { acknowledged_at: patch.acknowledged_at } : {}),
      ...(patch.acknowledged_by !== undefined ? { acknowledged_by: patch.acknowledged_by } : {}),
      ...(patch.resolved_at !== undefined ? { resolved_at: patch.resolved_at } : {}),
      ...(patch.resolved_by !== undefined ? { resolved_by: patch.resolved_by } : {}),
      ...(patch.resolution_note !== undefined ? { resolution_note: patch.resolution_note } : {}),
    };

    let query = client
      .from('emergency_incidents')
      .update(dbPatch)
      .eq('id', incident.id)
      .eq('school_id', schoolId);
    if (isReporterCancel) {
      query = query.eq('status', 'open');
    }

    const { data, error } = await query.select('*').maybeSingle();
    if (error) {
      syncError = error.message;
    } else if (data) {
      serverRow = data as Record<string, unknown>;
    } else if (isReporterCancel) {
      const latest = await fetchEmergencyIncidentById(schoolId, incident.id);
      if (latest && latest.status !== 'open') {
        return {
          incident: latest,
          error:
            lang === 'th'
              ? 'เจ้าหน้าที่รับเรื่องแล้วหรือเคสถูกปิดแล้ว ไม่สามารถยกเลิกด้วยตนเองได้'
              : 'Staff already acknowledged this incident.',
        };
      }
    }
  }

  if (syncError) {
    return { incident, error: syncError };
  }

  const mergedSource = serverRow
    ? normalizeEmergencyIncidentRow(serverRow, incident)
    : incident;

  const updated = upsertLocalEmergencyIncident({
    ...mergedSource,
    status: nextStatus,
    acknowledged_at:
      (patch.acknowledged_at as string | null | undefined) ?? mergedSource.acknowledged_at,
    acknowledged_by:
      (patch.acknowledged_by as string | null | undefined) ?? mergedSource.acknowledged_by,
    resolved_at: (patch.resolved_at as string | null | undefined) ?? mergedSource.resolved_at,
    resolved_by: (patch.resolved_by as string | null | undefined) ?? mergedSource.resolved_by,
    resolution_note:
      (patch.resolution_note as string | null | undefined) ?? mergedSource.resolution_note,
  });

  const statusMeta = EMERGENCY_STATUS_META[nextStatus];
  appendAuditLog(schoolId, {
    actorName,
    actorRole: currentUser.role,
    actionType: 'emergency_sos',
    targetLabel: incident.reporter_name,
    details: `${statusMeta.labelTh}${cleanNote ? ` · ${cleanNote}` : ''} · ${incident.id}`,
  });

  if (nextStatus === 'cancelled' && incident.reporter_user_id === currentUser.id) {
    await sendEduVerseNotification({
      title: `ℹ️ ยกเลิกเหตุฉุกเฉิน — ${incident.reporter_name}`,
      body:
        cleanNote ||
        (lang === 'th'
          ? 'ผู้แจ้งกดยกเลิกสัญญาณ SOS แล้ว (แจ้งผิดพลาด/สถานการณ์ปลอดภัย)'
          : 'Reporter cancelled the SOS alert.'),
      category: 'system',
      priority: 'normal',
      tag: `${incident.id}-cancelled`,
      dedupeByTag: true,
      schoolId,
      targetRoles: ['teacher', 'admin', 'super_admin'],
      dispatchRemotePush: true,
      excludeSelf: true,
      emergencyIncidentId: incident.id,
      metadata: { schoolId, incidentId: incident.id },
    });
  } else if (nextStatus === 'acknowledged' || nextStatus === 'responding' || nextStatus === 'resolved') {
    await sendEduVerseNotification({
      title:
        nextStatus === 'resolved'
          ? `✅ ปิดเคสฉุกเฉินแล้ว — ${incident.reporter_name}`
          : `🛡️ ${statusMeta.labelTh} — ${incident.reporter_name}`,
      body: cleanNote
        ? `${actorName}: ${cleanNote}`
        : lang === 'th'
          ? `${actorName} อัปเดตสถานะเป็น "${statusMeta.labelTh}"`
          : `${actorName} updated status to "${statusMeta.labelEn}"`,
      category: 'system',
      priority: 'normal',
      tag: `${incident.id}-${nextStatus}`,
      dedupeByTag: true,
      schoolId,
      ...(incident.reporter_user_id ? { targetUserIds: [incident.reporter_user_id] } : {}),
      ...(incident.target_student_ids.length > 0 ? { targetStudentIds: incident.target_student_ids } : {}),
      dispatchRemotePush: true,
      excludeSelf: true,
      metadata: { schoolId, incidentId: incident.id },
    });
  }

  return { incident: updated, error: null };
}
