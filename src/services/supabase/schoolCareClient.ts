import { getSupabaseClient } from './client';
import type {
  ExamRemediationLog,
  ExamRemediationType,
  ParentPickupPass,
  PickupPassType,
} from '../../types';

const PICKUP_PASSES_STORAGE_PREFIX = 'eduverse_pickup_passes_v1_';
const REMEDIATIONS_STORAGE_PREFIX = 'eduverse_ms_remediations_v1_';

function safeReadLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function safeWriteLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

async function getAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

export function getCachedPickupPasses(schoolId: string): ParentPickupPass[] {
  return safeReadLocal<ParentPickupPass[]>(`${PICKUP_PASSES_STORAGE_PREFIX}${schoolId}`, []);
}

export function setCachedPickupPasses(schoolId: string, passes: ParentPickupPass[]): void {
  safeWriteLocal(`${PICKUP_PASSES_STORAGE_PREFIX}${schoolId}`, passes.slice(0, 200));
}

export function getCachedRemediations(schoolId: string): ExamRemediationLog[] {
  return safeReadLocal<ExamRemediationLog[]>(`${REMEDIATIONS_STORAGE_PREFIX}${schoolId}`, []);
}

export function setCachedRemediations(schoolId: string, logs: ExamRemediationLog[]): void {
  safeWriteLocal(`${REMEDIATIONS_STORAGE_PREFIX}${schoolId}`, logs.slice(0, 400));
}

export async function fetchSchoolPickupPasses(schoolId: string): Promise<{
  passes: ParentPickupPass[];
  disabledByAdmin?: boolean;
}> {
  const token = await getAccessToken();
  if (!token) {
    return { passes: getCachedPickupPasses(schoolId) };
  }
  const response = await fetch(`/api/school-care/pickup-passes?schoolId=${encodeURIComponent(schoolId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; disabledByAdmin?: boolean; passes?: ParentPickupPass[]; message?: string }
    | null;
  if (!response.ok || !payload) {
    return { passes: getCachedPickupPasses(schoolId) };
  }
  const passes = Array.isArray(payload.passes) ? payload.passes : [];
  if (!payload.disabledByAdmin) {
    setCachedPickupPasses(schoolId, passes);
  }
  return { passes, disabledByAdmin: payload.disabledByAdmin };
}

export async function createPickupPassOnServer(params: {
  schoolId: string;
  studentId: string;
  pickupType: PickupPassType;
  delegateName: string;
  delegateRelation: string;
  delegatePhone: string;
  reason?: string;
  pickupDate?: string;
}): Promise<ParentPickupPass> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนสร้างบัตรรับตัวนักเรียน');
  }
  const response = await fetch('/api/school-care/pickup-passes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; pass?: ParentPickupPass; message?: string }
    | null;
  if (!response.ok || !payload?.pass) {
    throw new Error(payload?.message || `สร้างบัตรรับตัวไม่สำเร็จ (${response.status})`);
  }
  const next = [payload.pass, ...getCachedPickupPasses(params.schoolId).filter((p) => p.id !== payload.pass!.id)];
  setCachedPickupPasses(params.schoolId, next);
  return payload.pass;
}

export async function verifyPickupPassOnServer(params: {
  schoolId: string;
  passId?: string;
  scanCode?: string;
  location?: 'gate' | 'infirmary' | 'homeroom';
  recordCheckout?: boolean;
  note?: string;
}): Promise<{ pass: ParentPickupPass; checkOutRecorded: boolean; storedCount: number }> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนยืนยันบัตรรับตัว');
  }
  const response = await fetch('/api/school-care/pickup-passes/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; pass?: ParentPickupPass; checkOutRecorded?: boolean; storedCount?: number; message?: string }
    | null;
  if (!response.ok || !payload?.pass) {
    throw new Error(payload?.message || `ยืนยันบัตรรับตัวไม่สำเร็จ (${response.status})`);
  }
  const updated = getCachedPickupPasses(params.schoolId).map((p) =>
    p.id === payload.pass!.id ? payload.pass! : p,
  );
  setCachedPickupPasses(params.schoolId, updated);
  return {
    pass: payload.pass,
    checkOutRecorded: Boolean(payload.checkOutRecorded),
    storedCount: payload.storedCount ?? 0,
  };
}

export async function cancelPickupPassOnServer(params: {
  schoolId: string;
  passId: string;
}): Promise<ParentPickupPass> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนยกเลิกบัตรรับตัว');
  }
  const response = await fetch('/api/school-care/pickup-passes/cancel', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; pass?: ParentPickupPass; message?: string }
    | null;
  if (!response.ok || !payload?.pass) {
    throw new Error(payload?.message || `ยกเลิกบัตรรับตัวไม่สำเร็จ (${response.status})`);
  }
  const updated = getCachedPickupPasses(params.schoolId).map((p) =>
    p.id === payload.pass!.id ? payload.pass! : p,
  );
  setCachedPickupPasses(params.schoolId, updated);
  return payload.pass;
}

export async function fetchSchoolRemediations(schoolId: string): Promise<{
  remediations: ExamRemediationLog[];
  disabledByAdmin?: boolean;
}> {
  const token = await getAccessToken();
  if (!token) {
    return { remediations: getCachedRemediations(schoolId) };
  }
  const response = await fetch(`/api/school-care/remediations?schoolId=${encodeURIComponent(schoolId)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; disabledByAdmin?: boolean; remediations?: ExamRemediationLog[] }
    | null;
  if (!response.ok || !payload) {
    return { remediations: getCachedRemediations(schoolId) };
  }
  const remediations = Array.isArray(payload.remediations) ? payload.remediations : [];
  if (!payload.disabledByAdmin) {
    setCachedRemediations(schoolId, remediations);
  }
  return { remediations, disabledByAdmin: payload.disabledByAdmin };
}

export async function createRemediationLogOnServer(params: {
  schoolId: string;
  studentId: string;
  courseId: string;
  courseCode?: string;
  courseTitleTh?: string;
  remediationType: ExamRemediationType;
  creditedHours: number;
  activityTitle: string;
  notes?: string;
  completedDate?: string;
}): Promise<ExamRemediationLog> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึกชั่วโมงซ่อมเสริม');
  }
  const response = await fetch('/api/school-care/remediations', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; remediation?: ExamRemediationLog; message?: string }
    | null;
  if (!response.ok || !payload?.remediation) {
    throw new Error(payload?.message || `บันทึกชั่วโมงซ่อมเสริมไม่สำเร็จ (${response.status})`);
  }
  const next = [
    payload.remediation,
    ...getCachedRemediations(params.schoolId).filter((r) => r.id !== payload.remediation!.id),
  ];
  setCachedRemediations(params.schoolId, next);
  return payload.remediation;
}

export async function dispatchAcademicRiskAlertsOnServer(params: {
  schoolId: string;
  parentItems: Array<{
    studentId: string;
    eventId: string;
    date?: string;
    title: string;
    body: string;
  }>;
  staffSummary?: {
    categoryKey?: string;
    title: string;
    body: string;
    dedupeDaily?: boolean;
  };
}): Promise<{
  storedCount: number;
  pushDelivered: number;
  emailSent: number;
  staffNotified: boolean;
}> {
  const token = await getAccessToken();
  if (!token) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, staffNotified: false };
  }
  const response = await fetch('/api/school-care/academic-risk/notify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | {
        ok?: boolean;
        storedCount?: number;
        pushDelivered?: number;
        emailSent?: number;
        staffNotified?: boolean;
        message?: string;
      }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `ส่งแจ้งเตือนเสี่ยงติด ร ไม่สำเร็จ (${response.status})`);
  }
  return {
    storedCount: payload.storedCount ?? 0,
    pushDelivered: payload.pushDelivered ?? 0,
    emailSent: payload.emailSent ?? 0,
    staffNotified: Boolean(payload.staffNotified),
  };
}

export interface HomeroomDigestClientResult {
  schoolId: string;
  dateStr: string;
  dryRun: boolean;
  roomsEvaluated: number;
  roomsWithAlerts: number;
  digestsSent: number;
  pushDelivered: number;
  digests: Array<{
    roomKey: string;
    gradeLevel: string;
    room: string;
    totalStudentsCount: number;
    missingCheckinCount: number;
    infirmaryRestingCount: number;
    missingCheckoutCount: number;
    activePickupPassesCount: number;
    examRiskCount: number;
    academicRiskCount: number;
    totalAlertsCount: number;
    summaryTitleTh: string;
    summaryBodyTh: string;
    homeroomTeacherNames: string[];
  }>;
}

export async function runHomeroomDigestOnServer(params: {
  schoolId: string;
  dryRun?: boolean;
  dedupeDaily?: boolean;
  targetRoomKey?: string;
}): Promise<HomeroomDigestClientResult> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนส่งสรุปครูประจำชั้น');
  }
  const response = await fetch('/api/school-care/homeroom-digest/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | (HomeroomDigestClientResult & { ok?: boolean; message?: string })
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `ส่งสรุปครูประจำชั้นไม่สำเร็จ (${response.status})`);
  }
  return payload;
}
