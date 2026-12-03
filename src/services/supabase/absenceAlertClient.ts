import { getSupabaseClient } from './client';
import type { LeaveRequest } from '../../types';

export interface AbsenceAlertSweepClientResult {
  schoolId: string;
  dateStr: string;
  nowTimeBangkok: string;
  isInstructionalDay: boolean;
  holidayNameTh?: string;
  pastCutoffWithGrace: boolean;
  cutoffTime: string;
  graceMinutes: number;
  consecutiveThresholdDays: number;
  skippedReason?: string;
  dryRun: boolean;
  missingStudentsCount: number;
  missingStudents: Array<{
    studentId: string;
    studentIdNumber: string;
    fullName: string;
    gradeLevel: string;
    room: string;
  }>;
  consecutiveAbsentCount: number;
  consecutiveAbsentStudents: Array<{
    studentId: string;
    studentIdNumber: string;
    fullName: string;
    gradeLevel: string;
    room: string;
    streakDays: number;
    dates: string[];
  }>;
  parentNotificationsStored: number;
  parentPushDelivered: number;
  parentEmailSent: number;
  staffNotified: boolean;
  staffPushDelivered: number;
  staffEmailSent: number;
}

async function getAccessTokenOrThrow(): Promise<string> {
  const client = getSupabaseClient();
  if (!client) {
    throw new Error('Supabase client is not configured.');
  }
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (sessionError || !accessToken) {
    throw new Error('กรุณาเข้าสู่ระบบก่อนดำเนินการ');
  }
  return accessToken;
}

export async function runAbsenceAlertSweepOnServer(params: {
  schoolId: string;
  dryRun?: boolean;
  notifyParents?: boolean;
  notifyStaff?: boolean;
  targetStudentIds?: string[];
}): Promise<AbsenceAlertSweepClientResult> {
  const accessToken = await getAccessTokenOrThrow();
  const response = await fetch('/api/attendance/absence-alerts/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | (AbsenceAlertSweepClientResult & { ok?: boolean; message?: string })
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `Absence check failed (${response.status})`);
  }
  return payload;
}

export async function dispatchRecordedAbsenceAlertsOnServer(params: {
  schoolId: string;
  items: Array<{
    studentId: string;
    eventId: string;
    date?: string;
    title: string;
    body: string;
  }>;
}): Promise<{
  storedCount: number;
  pushDelivered: number;
  emailSent: number;
  emailFailed: number;
}> {
  if (!params.schoolId || params.items.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }
  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (!accessToken) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const response = await fetch('/api/attendance/absence-alerts/notify-recorded', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; storedCount?: number; pushDelivered?: number; emailSent?: number; emailFailed?: number; message?: string }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `Dispatch absence notifications failed (${response.status})`);
  }
  return {
    storedCount: payload.storedCount ?? 0,
    pushDelivered: payload.pushDelivered ?? 0,
    emailSent: payload.emailSent ?? 0,
    emailFailed: payload.emailFailed ?? 0,
  };
}

export interface SafeCheckoutSweepClientResult {
  schoolId: string;
  dateStr: string;
  nowTimeBangkok: string;
  isInstructionalDay: boolean;
  holidayNameTh?: string;
  pastCheckoutCutoffWithGrace: boolean;
  checkoutStartTime: string;
  checkoutGraceMinutes: number;
  skippedReason?: string;
  dryRun: boolean;
  missingCheckoutCount: number;
  infirmaryRestingCount: number;
  missingCheckoutStudents: Array<{
    studentId: string;
    studentIdNumber: string;
    fullName: string;
    gradeLevel: string;
    room: string;
    checkInTime?: string;
    hasApprovedLeave: boolean;
    reason: 'checked_in_no_checkout' | 'resting_in_infirmary';
    infirmaryStatus?: string;
    bedNumber?: string;
    symptoms?: string;
  }>;
  parentNotificationsStored: number;
  parentPushDelivered: number;
  parentEmailSent: number;
  staffNotified: boolean;
  staffPushDelivered: number;
  staffEmailSent: number;
}

export async function runSafeCheckoutSweepOnServer(params: {
  schoolId: string;
  dryRun?: boolean;
  notifyParents?: boolean;
  notifyStaff?: boolean;
  targetStudentIds?: string[];
}): Promise<SafeCheckoutSweepClientResult> {
  const accessToken = await getAccessTokenOrThrow();
  const response = await fetch('/api/attendance/absence-alerts/safe-checkout/run', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | (SafeCheckoutSweepClientResult & { ok?: boolean; message?: string })
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `Safe checkout check failed (${response.status})`);
  }
  return payload;
}

export async function notifyStudentSelfCheckoutOnServer(params: {
  schoolId: string;
  studentId: string;
  recordId?: string;
  date?: string;
  time?: string;
  gateName?: string;
}): Promise<{
  storedCount: number;
  pushDelivered: number;
  emailSent: number;
  emailFailed: number;
}> {
  if (!params.schoolId || !params.studentId) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }
  const client = getSupabaseClient();
  if (!client) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }
  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (!accessToken) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const response = await fetch('/api/attendance/absence-alerts/self-checkout-notify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; storedCount?: number; pushDelivered?: number; emailSent?: number; emailFailed?: number; message?: string }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `Self-checkout notify failed (${response.status})`);
  }
  return {
    storedCount: payload.storedCount ?? 0,
    pushDelivered: payload.pushDelivered ?? 0,
    emailSent: payload.emailSent ?? 0,
    emailFailed: payload.emailFailed ?? 0,
  };
}

export async function dispatchExamEligibilityAlertsOnServer(params: {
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
  emailFailed: number;
  staffNotified: boolean;
  staffPushDelivered: number;
  staffEmailSent: number;
}> {
  if (!params.schoolId || (params.parentItems.length === 0 && !params.staffSummary)) {
    return {
      storedCount: 0,
      pushDelivered: 0,
      emailSent: 0,
      emailFailed: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }
  const client = getSupabaseClient();
  if (!client) {
    return {
      storedCount: 0,
      pushDelivered: 0,
      emailSent: 0,
      emailFailed: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }
  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData?.session?.access_token;
  if (!accessToken) {
    return {
      storedCount: 0,
      pushDelivered: 0,
      emailSent: 0,
      emailFailed: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  const response = await fetch('/api/attendance/absence-alerts/exam-eligibility/notify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | {
        ok?: boolean;
        storedCount?: number;
        pushDelivered?: number;
        emailSent?: number;
        emailFailed?: number;
        staffNotified?: boolean;
        staffPushDelivered?: number;
        staffEmailSent?: number;
        message?: string;
      }
    | null;
  if (!response.ok || !payload) {
    throw new Error(payload?.message || `Exam eligibility alert dispatch failed (${response.status})`);
  }
  return {
    storedCount: payload.storedCount ?? 0,
    pushDelivered: payload.pushDelivered ?? 0,
    emailSent: payload.emailSent ?? 0,
    emailFailed: payload.emailFailed ?? 0,
    staffNotified: Boolean(payload.staffNotified),
    staffPushDelivered: payload.staffPushDelivered ?? 0,
    staffEmailSent: payload.staffEmailSent ?? 0,
  };
}

export async function submitParentExcuseOnServer(params: {
  schoolId?: string;
  studentId: string;
  leaveType: 'sick' | 'personal';
  startDate: string;
  endDate: string;
  reason: string;
}): Promise<LeaveRequest> {
  const accessToken = await getAccessTokenOrThrow();
  const response = await fetch('/api/attendance/absence-alerts/parent-excuse', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(params),
  });
  const payload = (await response.json().catch(() => null)) as
    | { ok?: boolean; leaveRequest?: LeaveRequest; message?: string }
    | null;
  if (!response.ok || !payload?.leaveRequest) {
    throw new Error(payload?.message || `ส่งคำชี้แจงไม่สำเร็จ (${response.status})`);
  }
  return payload.leaveRequest;
}
