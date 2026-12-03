import express, { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { consumeDistributedRateLimit } from './rateLimiter.ts';
import { acquireSchedulerLock } from './schedulerLock.ts';
import { logStructured } from './observability.ts';
import { dispatchResendFallbackEmails, recordNotificationDeliveryLog } from './notificationDeliveryQueue.ts';
import {
  deliverWebPushBatch,
  getVapidConfig,
  sanitizePushMessagePayload,
  type StoredPushSubscription,
} from './pushRoutes.ts';
import { getBangkokClockParts } from '../lib/selfieCleanupLogic.ts';
import {
  detectConsecutiveAbsentStudents,
  hasPassedCheckoutCutoffWithGrace,
  hasPassedCutoffWithGrace,
  isRealEmailAddress,
  isSchoolInstructionalDay,
  normalizeAttendanceAlertPolicy,
  selectMissingCheckinStudents,
  selectMissingCheckoutStudents,
  shiftIsoDate,
} from '../lib/attendanceAlertsLogic.ts';
import type { AttendanceRecord, InfirmaryVisit, LeaveRequest, Student } from '../types.ts';

const SCHEDULE_INTERVAL_MS = 5 * 60 * 1000;
const INITIAL_SWEEP_DELAY_MS = 45 * 1000;
const DB_PAGE_SIZE = 1000;
const MAX_RECORDED_NOTIFY_ITEMS = 120;

interface ActorContext {
  id: string;
  role: string;
  effectiveRole: string;
  schoolId: string | null;
  fullName: string;
  studentId: string | null;
}

export interface RecordedAbsenceAlertItem {
  studentId: string;
  eventId: string;
  date?: string;
  title: string;
  body: string;
}

export interface MissingStudentPreviewItem {
  studentId: string;
  studentIdNumber: string;
  fullName: string;
  gradeLevel: string;
  room: string;
}

export interface ConsecutiveAbsentPreviewItem {
  studentId: string;
  studentIdNumber: string;
  fullName: string;
  gradeLevel: string;
  room: string;
  streakDays: number;
  dates: string[];
}

export interface AbsenceAlertSweepResult {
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
  missingStudents: MissingStudentPreviewItem[];
  consecutiveAbsentCount: number;
  consecutiveAbsentStudents: ConsecutiveAbsentPreviewItem[];
  parentNotificationsStored: number;
  parentPushDelivered: number;
  parentEmailSent: number;
  staffNotified: boolean;
  staffPushDelivered: number;
  staffEmailSent: number;
}

export interface SafeCheckoutStudentPreviewItem {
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
}

export interface SafeCheckoutSweepResult {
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
  missingCheckoutStudents: SafeCheckoutStudentPreviewItem[];
  parentNotificationsStored: number;
  parentPushDelivered: number;
  parentEmailSent: number;
  staffNotified: boolean;
  staffPushDelivered: number;
  staffEmailSent: number;
}

function getSupabaseClients(getEnv: EnvReader, accessToken?: string) {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return null;

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const userClient =
    anonKey && accessToken
      ? createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
        })
      : null;

  return { admin, userClient };
}

function formatBangkokTimeLabel(minutes: number): string {
  const safe = Math.max(0, Math.min(23 * 60 + 59, Math.round(minutes)));
  const hh = String(Math.floor(safe / 60)).padStart(2, '0');
  const mm = String(safe % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function isMissingTableOrColumnError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  return (
    err.code === '42P01' ||
    err.code === '42703' ||
    err.code === 'PGRST204' ||
    err.code === 'PGRST205' ||
    /does not exist|schema cache|could not find/i.test(err.message || '')
  );
}

export async function authenticateAbsenceActor(
  req: Request,
  res: Response,
  getEnv: EnvReader,
): Promise<{ actor: ActorContext; admin: SupabaseClient } | null> {
  const authorization = req.get('authorization') || '';
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'AUTH_REQUIRED', message: 'กรุณาเข้าสู่ระบบก่อนดำเนินการ' });
    return null;
  }

  const clients = getSupabaseClients(getEnv, match[1]);
  if (!clients || !clients.userClient) {
    res.status(503).json({
      error: 'SERVICE_ROLE_UNAVAILABLE',
      message: 'ระบบหลังบ้าน Supabase Service Role ยังไม่พร้อมใช้งาน',
    });
    return null;
  }

  const { data: authData, error: authError } = await clients.userClient.auth.getUser(match[1]);
  if (authError || !authData.user) {
    res.status(401).json({ error: 'INVALID_SESSION', message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    return null;
  }

  const { data: profile, error: profileError } = await clients.admin
    .from('user_profiles')
    .select('id, school_id, role, status, full_name_th, full_name_en, student_id')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError || !profile || profile.status !== 'active') {
    res.status(403).json({ error: 'FORBIDDEN', message: 'บัญชีนี้ไม่มีสิทธิ์ใช้งาน' });
    return null;
  }

  const role = String(profile.role || '');
  const schoolId = typeof profile.school_id === 'string' ? profile.school_id.trim() || null : null;
  let effectiveRole = role;

  if (role === 'teacher' && schoolId && authData.user.email) {
    const { data: teacherRow } = await clients.admin
      .from('teachers')
      .select('is_school_admin')
      .eq('school_id', schoolId)
      .ilike('email', authData.user.email)
      .maybeSingle();
    if (teacherRow?.is_school_admin) {
      effectiveRole = 'admin';
    }
  }

  const fullName = String(profile.full_name_th || profile.full_name_en || authData.user.email || 'ผู้ใช้งาน');

  return {
    actor: {
      id: String(profile.id),
      role,
      effectiveRole,
      schoolId,
      fullName,
      studentId: typeof profile.student_id === 'string' ? profile.student_id : null,
    },
    admin: clients.admin,
  };
}

export async function fetchSchoolActiveStudents(admin: SupabaseClient, schoolId: string): Promise<Student[]> {
  const collected: Student[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await admin
      .from('students')
      .select('id, school_id, student_id_number, first_name_th, last_name_th, first_name_en, last_name_en, grade_level, room, status')
      .eq('school_id', schoolId)
      .range(offset, offset + DB_PAGE_SIZE - 1);

    if (error) {
      if (isMissingTableOrColumnError(error)) break;
      throw new Error(`Could not load school students: ${error.message}`);
    }

    const batch = (data || []) as Array<Record<string, unknown>>;
    if (batch.length === 0) break;

    for (const row of batch) {
      const id = typeof row.id === 'string' ? row.id : '';
      if (!id) continue;
      collected.push({
        id,
        schoolId: String(row.school_id || schoolId),
        studentIdNumber: String(row.student_id_number || id),
        prefixTh: '',
        firstNameTh: String(row.first_name_th || ''),
        lastNameTh: String(row.last_name_th || ''),
        firstNameEn: String(row.first_name_en || ''),
        lastNameEn: String(row.last_name_en || ''),
        gender: 'other',
        dateOfBirth: '',
        gradeLevel: String(row.grade_level || ''),
        room: String(row.room || ''),
        status: (row.status as Student['status']) || 'active',
        guardianName: '',
        guardianRelation: '',
        guardianPhone: '',
        guardianEmail: '',
        enrolledDate: '',
        avatarUrl: '',
        gpa: 0,
        enrolledRooms: [],
      });
    }

    if (batch.length < DB_PAGE_SIZE) break;
    offset += DB_PAGE_SIZE;
  }

  return collected;
}

export async function fetchSchoolRecentAttendance(
  admin: SupabaseClient,
  schoolId: string,
  fromDate: string,
): Promise<AttendanceRecord[]> {
  const collected: AttendanceRecord[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await admin
      .from('attendance')
      .select('id, school_id, student_id, date, time, status, checkin_method, remarks, record_type, user_name')
      .eq('school_id', schoolId)
      .gte('date', fromDate)
      .range(offset, offset + DB_PAGE_SIZE - 1);

    if (error) {
      if (isMissingTableOrColumnError(error)) break;
      throw new Error(`Could not load attendance logs: ${error.message}`);
    }

    const batch = (data || []) as Array<Record<string, unknown>>;
    if (batch.length === 0) break;

    for (const row of batch) {
      const id = typeof row.id === 'string' ? row.id : '';
      const studentId = typeof row.student_id === 'string' ? row.student_id : '';
      const date = typeof row.date === 'string' ? row.date : '';
      if (!id || !studentId || !date) continue;
      collected.push({
        id,
        schoolId: String(row.school_id || schoolId),
        studentId,
        date,
        time: String(row.time || ''),
        status: (row.status as AttendanceRecord['status']) || 'present',
        checkinMethod: (row.checkin_method as AttendanceRecord['checkinMethod']) || 'manual',
        remarks: typeof row.remarks === 'string' ? row.remarks : undefined,
        recordType: row.record_type === 'check_out' ? 'check_out' : 'check_in',
        userName: typeof row.user_name === 'string' ? row.user_name : undefined,
      });
    }

    if (batch.length < DB_PAGE_SIZE) break;
    offset += DB_PAGE_SIZE;
  }

  return collected;
}

export async function fetchSchoolActiveLeaveRequests(
  admin: SupabaseClient,
  schoolId: string,
  fromDate: string,
): Promise<LeaveRequest[]> {
  const { data, error } = await admin
    .from('leave_requests')
    .select('id, school_id, user_id, user_name, user_role, grade_level_or_department, leave_scope, period_number, leave_type, start_date, end_date, reason, status')
    .eq('school_id', schoolId)
    .eq('user_role', 'student')
    .eq('status', 'approved')
    .gte('end_date', fromDate);

  if (error) {
    if (isMissingTableOrColumnError(error)) return [];
    throw new Error(`Could not load leave requests: ${error.message}`);
  }

  return ((data || []) as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    schoolId: String(row.school_id || schoolId),
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    userRole: 'student',
    gradeLevelOrDepartment: String(row.grade_level_or_department || ''),
    leaveScope: row.leave_scope === 'period_hourly' ? 'period_hourly' : 'full_day',
    periodNumber: typeof row.period_number === 'number' ? row.period_number : undefined,
    leaveType: (row.leave_type as LeaveRequest['leaveType']) || 'personal',
    startDate: String(row.start_date || ''),
    endDate: String(row.end_date || ''),
    reason: String(row.reason || ''),
    status: 'approved',
    createdAt: '',
  }));
}

export async function fetchSchoolInfirmaryVisitsForDate(
  admin: SupabaseClient,
  schoolId: string,
  dateStr: string,
): Promise<InfirmaryVisit[]> {
  const { data, error } = await admin
    .from('school_student_records')
    .select('payload')
    .eq('school_id', schoolId)
    .eq('record_kind', 'infirmary');

  if (error) {
    if (isMissingTableOrColumnError(error)) return [];
    throw new Error(`Could not load infirmary records: ${error.message}`);
  }

  const visits: InfirmaryVisit[] = [];
  for (const row of (data || []) as Array<{ payload?: unknown }>) {
    if (!row?.payload || typeof row.payload !== 'object') continue;
    const visit = row.payload as InfirmaryVisit;
    if (visit.visitDate === dateStr && visit.studentId) {
      visits.push(visit);
    }
  }
  return visits;
}

export async function hasDailyStaffAlertAlreadySent(
  admin: SupabaseClient,
  schoolId: string,
  categoryKey: string,
): Promise<boolean> {
  try {
    const { count, error } = await admin
      .from('notification_delivery_logs')
      .select('id', { count: 'exact', head: true })
      .eq('school_id', schoolId)
      .eq('category', categoryKey);
    if (error) return false;
    return (count || 0) > 0;
  } catch {
    return false;
  }
}

export async function deliverPrivateParentAbsenceNotifications(params: {
  admin: SupabaseClient;
  getEnv: EnvReader;
  schoolId: string;
  items: RecordedAbsenceAlertItem[];
}): Promise<{
  storedCount: number;
  pushDelivered: number;
  emailSent: number;
  emailFailed: number;
}> {
  const { admin, getEnv, schoolId, items } = params;
  if (items.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const uniqueStudentIds = Array.from(new Set(items.map((item) => item.studentId).filter(Boolean)));
  if (uniqueStudentIds.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const [{ data: parentLinks }, { data: directParentProfiles }] = await Promise.all([
    admin
      .from('parent_student_links')
      .select('profile_id, student_id')
      .eq('school_id', schoolId)
      .in('student_id', uniqueStudentIds),
    admin
      .from('user_profiles')
      .select('id, student_id, email, full_name_th, status, role')
      .eq('school_id', schoolId)
      .eq('role', 'parent')
      .eq('status', 'active')
      .in('student_id', uniqueStudentIds),
  ]);

  const parentIdsByStudent = new Map<string, Set<string>>();
  for (const row of (parentLinks || []) as Array<{ profile_id?: string; student_id?: string }>) {
    if (!row.profile_id || !row.student_id) continue;
    if (!parentIdsByStudent.has(row.student_id)) {
      parentIdsByStudent.set(row.student_id, new Set());
    }
    parentIdsByStudent.get(row.student_id)!.add(row.profile_id);
  }
  for (const row of (directParentProfiles || []) as Array<{ id?: string; student_id?: string | null }>) {
    if (!row.id || !row.student_id) continue;
    if (!parentIdsByStudent.has(row.student_id)) {
      parentIdsByStudent.set(row.student_id, new Set());
    }
    parentIdsByStudent.get(row.student_id)!.add(row.id);
  }

  const allCandidateParentIds = Array.from(
    new Set(Array.from(parentIdsByStudent.values()).flatMap((set) => Array.from(set))),
  );
  if (allCandidateParentIds.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const [{ data: activeParentProfiles }, { data: preferences }] = await Promise.all([
    admin
      .from('user_profiles')
      .select('id, email, full_name_th, status, role')
      .eq('school_id', schoolId)
      .eq('role', 'parent')
      .eq('status', 'active')
      .in('id', allCandidateParentIds),
    admin
      .from('parent_notification_preferences')
      .select('profile_id, push_enabled, attendance_enabled')
      .in('profile_id', allCandidateParentIds),
  ]);

  const profileById = new Map<string, { id: string; email?: string | null; full_name_th?: string | null }>();
  for (const p of (activeParentProfiles || []) as Array<{ id: string; email?: string | null; full_name_th?: string | null }>) {
    profileById.set(p.id, p);
  }

  const prefById = new Map<string, { push_enabled?: boolean; attendance_enabled?: boolean }>();
  for (const pref of (preferences || []) as Array<{ profile_id: string; push_enabled?: boolean; attendance_enabled?: boolean }>) {
    prefById.set(pref.profile_id, pref);
  }

  const rowsToInsert: Array<{
    recipient_profile_id: string;
    school_id: string;
    student_id: string;
    event_key: string;
    category: 'attendance';
    title: string;
    body: string;
  }> = [];

  const seenEventRecipient = new Set<string>();
  const itemByKey = new Map<string, RecordedAbsenceAlertItem>();

  for (const item of items) {
    const parentSet = parentIdsByStudent.get(item.studentId);
    if (!parentSet || parentSet.size === 0) continue;
    const eventKey = `${schoolId}:${item.studentId}:${item.eventId}`;

    for (const parentId of parentSet) {
      if (!profileById.has(parentId)) continue;
      const pref = prefById.get(parentId);
      if (pref && pref.attendance_enabled === false) continue;

      const compositeKey = `${parentId}::${eventKey}`;
      if (seenEventRecipient.has(compositeKey)) continue;
      seenEventRecipient.add(compositeKey);

      rowsToInsert.push({
        recipient_profile_id: parentId,
        school_id: schoolId,
        student_id: item.studentId,
        event_key: eventKey,
        category: 'attendance',
        title: item.title.slice(0, 120),
        body: item.body.slice(0, 480),
      });
      itemByKey.set(compositeKey, item);
    }
  }

  if (rowsToInsert.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const { data: insertedRows, error: insertError } = await admin
    .from('parent_notifications')
    .upsert(rowsToInsert, {
      onConflict: 'recipient_profile_id,event_key',
      ignoreDuplicates: true,
    })
    .select('id, recipient_profile_id, student_id, event_key, title, body');

  if (insertError) {
    if (!isMissingTableOrColumnError(insertError)) {
      logStructured('warn', 'parent_notifications_insert_error', { message: insertError.message });
    }
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const newlyInserted = (insertedRows || []) as Array<{
    id: string;
    recipient_profile_id: string;
    student_id: string;
    event_key: string;
    title: string;
    body: string;
  }>;

  if (newlyInserted.length === 0) {
    return { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };
  }

  const insertedRecipientIds = Array.from(new Set(newlyInserted.map((r) => r.recipient_profile_id)));
  const vapid = getVapidConfig(getEnv);

  const [{ data: appSubs }, { data: parentSubs }] = await Promise.all([
    admin
      .from('app_push_subscriptions')
      .select('id, profile_id, endpoint, p256dh, auth')
      .eq('school_id', schoolId)
      .eq('enabled', true)
      .eq('role', 'parent')
      .in('profile_id', insertedRecipientIds),
    admin
      .from('parent_push_subscriptions')
      .select('id, profile_id, endpoint, p256dh, auth')
      .in('profile_id', insertedRecipientIds),
  ]);

  const subsByProfile = new Map<string, StoredPushSubscription[]>();
  for (const s of (appSubs || []) as Array<{ id: string; profile_id: string; endpoint: string; p256dh: string; auth: string }>) {
    if (!subsByProfile.has(s.profile_id)) subsByProfile.set(s.profile_id, []);
    subsByProfile.get(s.profile_id)!.push({ source: 'app', id: s.id, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
  }
  for (const s of (parentSubs || []) as Array<{ id: string; profile_id: string; endpoint: string; p256dh: string; auth: string }>) {
    const pref = prefById.get(s.profile_id);
    if (pref && pref.push_enabled === false) continue;
    if (!subsByProfile.has(s.profile_id)) subsByProfile.set(s.profile_id, []);
    subsByProfile.get(s.profile_id)!.push({ source: 'parent', id: s.id, endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth });
  }

  let pushDelivered = 0;
  let pushAttempted = 0;
  let pushFailed = 0;
  let emailSent = 0;
  let emailFailed = 0;

  for (const row of newlyInserted) {
    const subs = subsByProfile.get(row.recipient_profile_id) || [];
    let rowPushDelivered = 0;

    if (vapid.configured && vapid.valid && subs.length > 0) {
      const safeMessage = sanitizePushMessagePayload({
        title: row.title,
        body: row.body,
        url: '/',
        category: 'attendance',
        priority: 'urgent',
        tag: `parent-att-${row.student_id}-${Date.now()}`,
      });
      if (safeMessage) {
        pushAttempted += subs.length;
        const batchRes = await deliverWebPushBatch({
          serviceClient: admin,
          subscriptions: subs,
          message: safeMessage,
          vapid,
        });
        rowPushDelivered = batchRes.delivered;
        pushDelivered += batchRes.delivered;
        pushFailed += batchRes.failures;
      }
    }

    if (rowPushDelivered === 0) {
      const profile = profileById.get(row.recipient_profile_id);
      const email = profile?.email;
      if (isRealEmailAddress(email)) {
        const emailRes = await dispatchResendFallbackEmails({
          getEnv,
          recipients: [
            {
              email: email!.trim(),
              name: profile?.full_name_th || undefined,
            },
          ],
          subject: row.title,
          bodyText: `${row.body}\n\nกรุณาเข้าสู่ระบบ BaanPakKru (บ้านพักครู) เพื่อดูรายละเอียดหรือแจ้งเหตุผล/ยื่นใบลาออนไลน์ได้ทันที`,
        });
        emailSent += emailRes.sent;
        emailFailed += emailRes.failed;
      }
    }
  }

  if (pushAttempted > 0) {
    void recordNotificationDeliveryLog({
      serviceClient: admin,
      schoolId,
      channel: 'web_push',
      category: 'attendance',
      attemptedCount: pushAttempted,
      deliveredCount: pushDelivered,
      failedCount: pushFailed,
    });
  }
  if (emailSent > 0 || emailFailed > 0) {
    void recordNotificationDeliveryLog({
      serviceClient: admin,
      schoolId,
      channel: 'email_fallback',
      category: 'attendance',
      attemptedCount: emailSent + emailFailed,
      deliveredCount: emailSent,
      failedCount: emailFailed,
    });
  }

  return {
    storedCount: newlyInserted.length,
    pushDelivered,
    emailSent,
    emailFailed,
  };
}

export async function notifySchoolStaffAbsenceSummary(params: {
  admin: SupabaseClient;
  getEnv: EnvReader;
  schoolId: string;
  categoryKey: string;
  title: string;
  body: string;
  dedupeDaily?: boolean;
  sendEmailFallback?: boolean;
}): Promise<{ sent: boolean; pushDelivered: number; emailSent: number }> {
  const { admin, getEnv, schoolId, categoryKey, title, body, dedupeDaily = true, sendEmailFallback = true } = params;

  if (dedupeDaily) {
    const alreadySent = await hasDailyStaffAlertAlreadySent(admin, schoolId, categoryKey);
    if (alreadySent) {
      return { sent: false, pushDelivered: 0, emailSent: 0 };
    }
  }

  const [{ data: appSubs }, { data: staffProfiles }] = await Promise.all([
    admin
      .from('app_push_subscriptions')
      .select('id, profile_id, role, endpoint, p256dh, auth')
      .eq('school_id', schoolId)
      .eq('enabled', true)
      .in('role', ['admin', 'teacher']),
    admin
      .from('user_profiles')
      .select('id, email, full_name_th, role')
      .eq('school_id', schoolId)
      .eq('status', 'active')
      .in('role', ['admin', 'teacher']),
  ]);

  const subs: StoredPushSubscription[] = ((appSubs || []) as Array<{
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }>).map((s) => ({
    source: 'app',
    id: s.id,
    endpoint: s.endpoint,
    p256dh: s.p256dh,
    auth: s.auth,
  }));

  const vapid = getVapidConfig(getEnv);
  let pushDelivered = 0;
  let pushFailed = 0;
  const safeMessage = sanitizePushMessagePayload({
    title,
    body,
    url: '/',
    category: 'attendance',
    priority: 'urgent',
    tag: categoryKey.slice(0, 80),
  });

  if (vapid.configured && vapid.valid && subs.length > 0 && safeMessage) {
    const pushRes = await deliverWebPushBatch({
      serviceClient: admin,
      subscriptions: subs,
      message: safeMessage,
      vapid,
    });
    pushDelivered = pushRes.delivered;
    pushFailed = pushRes.failures;
  }

  let emailSent = 0;
  if (sendEmailFallback && pushDelivered === 0) {
    const emailTargets = ((staffProfiles || []) as Array<{ email?: string | null; full_name_th?: string | null }>)
      .filter((p) => isRealEmailAddress(p.email))
      .slice(0, 30)
      .map((p) => ({
        email: p.email!.trim(),
        name: p.full_name_th || undefined,
      }));

    if (emailTargets.length > 0) {
      const emailRes = await dispatchResendFallbackEmails({
        getEnv,
        recipients: emailTargets,
        subject: title,
        bodyText: `${body}\n\nเปิดระบบ BaanPakKru (บ้านพักครู) หน้าเช็คชื่อเข้า-ออก เพื่อตรวจสอบและติดตามนักเรียน`,
      });
      emailSent = emailRes.sent;
    }
  }

  await recordNotificationDeliveryLog({
    serviceClient: admin,
    schoolId,
    channel: pushDelivered > 0 || subs.length > 0 ? 'web_push' : 'email_fallback',
    category: categoryKey,
    attemptedCount: Math.max(1, subs.length),
    deliveredCount: pushDelivered + emailSent,
    failedCount: pushFailed,
  });

  return {
    sent: pushDelivered > 0 || emailSent > 0 || subs.length === 0,
    pushDelivered,
    emailSent,
  };
}

export async function runAbsenceAlertSweepForSchool(
  admin: SupabaseClient,
  getEnv: EnvReader,
  schoolId: string,
  options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    forceOutsideCutoff?: boolean;
    targetStudentIds?: string[];
    now?: Date;
  },
): Promise<AbsenceAlertSweepResult> {
  const cleanSchoolId = schoolId.trim();
  const { dateStr: todayBangkok, minutes: nowMinutes } = getBangkokClockParts(options?.now);
  const nowTimeBangkok = formatBangkokTimeLabel(nowMinutes);
  const dryRun = options?.dryRun === true;

  const { data: schoolRow, error: schoolError } = await admin
    .from('schools')
    .select('id, name_th, status, feature_flags')
    .eq('id', cleanSchoolId)
    .maybeSingle();

  if (schoolError || !schoolRow) {
    throw new Error('ไม่พบข้อมูลโรงเรียน');
  }

  const featureFlags =
    schoolRow.feature_flags && typeof schoolRow.feature_flags === 'object'
      ? (schoolRow.feature_flags as Record<string, unknown>)
      : {};
  const policy = normalizeAttendanceAlertPolicy(featureFlags);
  const calendarStatus = isSchoolInstructionalDay(todayBangkok, cleanSchoolId);
  const pastCutoffWithGrace = hasPassedCutoffWithGrace(
    nowMinutes,
    policy.absenceCutoffTime,
    policy.absenceAlertGraceMinutes,
  );

  if (!calendarStatus.instructional && !dryRun && !options?.forceOutsideCutoff) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: false,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCutoffWithGrace,
      cutoffTime: policy.absenceCutoffTime,
      graceMinutes: policy.absenceAlertGraceMinutes,
      consecutiveThresholdDays: policy.consecutiveAbsenceAlertDays,
      skippedReason: calendarStatus.reason === 'weekend' ? 'WEEKEND' : 'HOLIDAY',
      dryRun,
      missingStudentsCount: 0,
      missingStudents: [],
      consecutiveAbsentCount: 0,
      consecutiveAbsentStudents: [],
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  if (!pastCutoffWithGrace && !dryRun && !options?.forceOutsideCutoff) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: calendarStatus.instructional,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCutoffWithGrace: false,
      cutoffTime: policy.absenceCutoffTime,
      graceMinutes: policy.absenceAlertGraceMinutes,
      consecutiveThresholdDays: policy.consecutiveAbsenceAlertDays,
      skippedReason: 'BEFORE_CUTOFF',
      dryRun,
      missingStudentsCount: 0,
      missingStudents: [],
      consecutiveAbsentCount: 0,
      consecutiveAbsentStudents: [],
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  const lookbackStartDate = shiftIsoDate(todayBangkok, -30);
  const [students, recentAttendance, approvedLeaves] = await Promise.all([
    fetchSchoolActiveStudents(admin, cleanSchoolId),
    fetchSchoolRecentAttendance(admin, cleanSchoolId, lookbackStartDate),
    fetchSchoolActiveLeaveRequests(admin, cleanSchoolId, lookbackStartDate),
  ]);

  let missingStudents = calendarStatus.instructional
    ? selectMissingCheckinStudents({
        students,
        attendance: recentAttendance,
        leaveRequests: approvedLeaves,
        dateStr: todayBangkok,
      })
    : [];

  if (options?.targetStudentIds && options.targetStudentIds.length > 0) {
    const allowedSet = new Set(options.targetStudentIds);
    missingStudents = missingStudents.filter((s) => allowedSet.has(s.id));
  }

  const missingStudentIdsToday = new Set(missingStudents.map((s) => s.id));
  const consecutiveList = detectConsecutiveAbsentStudents({
    students,
    attendance: recentAttendance,
    leaveRequests: approvedLeaves,
    upToDateStr: todayBangkok,
    thresholdDays: policy.consecutiveAbsenceAlertDays,
    schoolId: cleanSchoolId,
    extraAbsentStudentIdsOnTargetDate: pastCutoffWithGrace ? missingStudentIdsToday : undefined,
  });

  const missingPreview: MissingStudentPreviewItem[] = missingStudents.map((s) => ({
    studentId: s.id,
    studentIdNumber: s.studentIdNumber,
    fullName: `${s.firstNameTh} ${s.lastNameTh}`.trim() || s.studentIdNumber,
    gradeLevel: s.gradeLevel,
    room: s.room,
  }));

  const consecutivePreview: ConsecutiveAbsentPreviewItem[] = consecutiveList.map((entry) => ({
    studentId: entry.student.id,
    studentIdNumber: entry.student.studentIdNumber,
    fullName: `${entry.student.firstNameTh} ${entry.student.lastNameTh}`.trim() || entry.student.studentIdNumber,
    gradeLevel: entry.student.gradeLevel,
    room: entry.student.room,
    streakDays: entry.streakDays,
    dates: entry.dates,
  }));

  if (dryRun) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: calendarStatus.instructional,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCutoffWithGrace,
      cutoffTime: policy.absenceCutoffTime,
      graceMinutes: policy.absenceAlertGraceMinutes,
      consecutiveThresholdDays: policy.consecutiveAbsenceAlertDays,
      dryRun: true,
      missingStudentsCount: missingPreview.length,
      missingStudents: missingPreview,
      consecutiveAbsentCount: consecutivePreview.length,
      consecutiveAbsentStudents: consecutivePreview,
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  let parentNotificationsStored = 0;
  let parentPushDelivered = 0;
  let parentEmailSent = 0;
  let staffNotified = false;
  let staffPushDelivered = 0;
  let staffEmailSent = 0;

  const shouldNotifyParents =
    options?.notifyParents !== undefined ? options.notifyParents : policy.autoNotifyParentsMissingCheckin;

  if (shouldNotifyParents && missingStudents.length > 0) {
    const parentItems: RecordedAbsenceAlertItem[] = missingStudents.map((s) => {
      const fullName = `${s.firstNameTh} ${s.lastNameTh}`.trim() || s.studentIdNumber;
      const classLabel = s.room ? `${s.gradeLevel} ห้อง ${s.room}`.trim() : s.gradeLevel;
      return {
        studentId: s.id,
        eventId: `absent:${todayBangkok}`,
        date: todayBangkok,
        title: `⚠️ ยังไม่พบการเข้าเรียน: ${fullName}`,
        body: `ระบบยังไม่พบการเช็คชื่อของ ${fullName}${classLabel ? ` (${classLabel})` : ''} วันที่ ${todayBangkok} หลังเวลาตัดขาดเรียน ${policy.absenceCutoffTime} น. หากลาป่วย/ลากิจสามารถแจ้งเหตุผลหรือยื่นใบลาได้ทันที`,
      };
    });

    const parentRes = await deliverPrivateParentAbsenceNotifications({
      admin,
      getEnv,
      schoolId: cleanSchoolId,
      items: parentItems,
    });
    parentNotificationsStored = parentRes.storedCount;
    parentPushDelivered = parentRes.pushDelivered;
    parentEmailSent = parentRes.emailSent;
  }

  const shouldNotifyStaff =
    options?.notifyStaff !== undefined ? options.notifyStaff : policy.autoNotifyMissingCheckinAfterCutoff;

  if (shouldNotifyStaff && missingPreview.length > 0) {
    const sampleNames = missingPreview.slice(0, 4).map((m) => m.fullName).join(', ');
    const moreText = missingPreview.length > 4 ? ` และอีก ${missingPreview.length - 4} คน` : '';
    const staffRes = await notifySchoolStaffAbsenceSummary({
      admin,
      getEnv,
      schoolId: cleanSchoolId,
      categoryKey: `attendance_cutoff:${todayBangkok}`,
      title: `📋 สรุปนักเรียนยังไม่สแกนเข้าเรียน (${missingPreview.length} คน)`,
      body: `วันที่ ${todayBangkok} หลังเวลา ${policy.absenceCutoffTime} น. พบนักเรียนยังไม่เช็คชื่อ ${missingPreview.length} คน (${sampleNames}${moreText})`,
      dedupeDaily: !options?.forceOutsideCutoff,
    });
    staffNotified = staffRes.sent;
    staffPushDelivered = staffRes.pushDelivered;
    staffEmailSent = staffRes.emailSent;
  }

  if (consecutivePreview.length > 0) {
    const consecSample = consecutivePreview
      .slice(0, 3)
      .map((c) => `${c.fullName} (${c.streakDays} วันติด)`)
      .join(', ');
    await notifySchoolStaffAbsenceSummary({
      admin,
      getEnv,
      schoolId: cleanSchoolId,
      categoryKey: `consecutive_absent:${todayBangkok}`,
      title: `🚨 เตือนนักเรียนขาดเรียนต่อเนื่อง (${consecutivePreview.length} คน)`,
      body: `พบนักเรียนขาดเรียนต่อเนื่องตั้งแต่ ${policy.consecutiveAbsenceAlertDays} วันเรียนขึ้นไป: ${consecSample}`,
      dedupeDaily: true,
    });
  }

  return {
    schoolId: cleanSchoolId,
    dateStr: todayBangkok,
    nowTimeBangkok,
    isInstructionalDay: calendarStatus.instructional,
    holidayNameTh: calendarStatus.holidayNameTh,
    pastCutoffWithGrace,
    cutoffTime: policy.absenceCutoffTime,
    graceMinutes: policy.absenceAlertGraceMinutes,
    consecutiveThresholdDays: policy.consecutiveAbsenceAlertDays,
    dryRun: false,
    missingStudentsCount: missingPreview.length,
    missingStudents: missingPreview,
    consecutiveAbsentCount: consecutivePreview.length,
    consecutiveAbsentStudents: consecutivePreview,
    parentNotificationsStored,
    parentPushDelivered,
    parentEmailSent,
    staffNotified,
    staffPushDelivered,
    staffEmailSent,
  };
}

export async function runSafeCheckoutAlertSweepForSchool(
  admin: SupabaseClient,
  getEnv: EnvReader,
  schoolId: string,
  options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    forceOutsideCutoff?: boolean;
    targetStudentIds?: string[];
    now?: Date;
  },
): Promise<SafeCheckoutSweepResult> {
  const cleanSchoolId = schoolId.trim();
  const { dateStr: todayBangkok, minutes: nowMinutes } = getBangkokClockParts(options?.now);
  const nowTimeBangkok = formatBangkokTimeLabel(nowMinutes);
  const dryRun = options?.dryRun === true;

  const { data: schoolRow, error: schoolError } = await admin
    .from('schools')
    .select('id, name_th, status, feature_flags')
    .eq('id', cleanSchoolId)
    .maybeSingle();

  if (schoolError || !schoolRow) {
    throw new Error('ไม่พบข้อมูลโรงเรียน');
  }

  const featureFlags =
    schoolRow.feature_flags && typeof schoolRow.feature_flags === 'object'
      ? (schoolRow.feature_flags as Record<string, unknown>)
      : {};
  const policy = normalizeAttendanceAlertPolicy(featureFlags);
  const calendarStatus = isSchoolInstructionalDay(todayBangkok, cleanSchoolId);
  const pastCheckoutCutoffWithGrace = hasPassedCheckoutCutoffWithGrace(
    nowMinutes,
    policy.checkoutStartTime,
    policy.checkoutAlertGraceMinutes,
  );

  if (!calendarStatus.instructional && !dryRun && !options?.forceOutsideCutoff) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: false,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCheckoutCutoffWithGrace,
      checkoutStartTime: policy.checkoutStartTime,
      checkoutGraceMinutes: policy.checkoutAlertGraceMinutes,
      skippedReason: calendarStatus.reason === 'weekend' ? 'WEEKEND' : 'HOLIDAY',
      dryRun,
      missingCheckoutCount: 0,
      infirmaryRestingCount: 0,
      missingCheckoutStudents: [],
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  if (!pastCheckoutCutoffWithGrace && !dryRun && !options?.forceOutsideCutoff) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: calendarStatus.instructional,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCheckoutCutoffWithGrace: false,
      checkoutStartTime: policy.checkoutStartTime,
      checkoutGraceMinutes: policy.checkoutAlertGraceMinutes,
      skippedReason: 'BEFORE_CHECKOUT_CUTOFF',
      dryRun,
      missingCheckoutCount: 0,
      infirmaryRestingCount: 0,
      missingCheckoutStudents: [],
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  const [students, todayAttendance, approvedLeaves, todayInfirmaryVisits] = await Promise.all([
    fetchSchoolActiveStudents(admin, cleanSchoolId),
    fetchSchoolRecentAttendance(admin, cleanSchoolId, todayBangkok),
    fetchSchoolActiveLeaveRequests(admin, cleanSchoolId, todayBangkok),
    fetchSchoolInfirmaryVisitsForDate(admin, cleanSchoolId, todayBangkok),
  ]);

  let missingCheckout = calendarStatus.instructional || dryRun || options?.forceOutsideCutoff
    ? selectMissingCheckoutStudents({
        students,
        attendance: todayAttendance,
        leaveRequests: approvedLeaves,
        infirmaryVisits: todayInfirmaryVisits,
        dateStr: todayBangkok,
      })
    : [];

  if (options?.targetStudentIds && options.targetStudentIds.length > 0) {
    const allowedSet = new Set(options.targetStudentIds);
    missingCheckout = missingCheckout.filter((entry) => allowedSet.has(entry.student.id));
  }

  const previewItems: SafeCheckoutStudentPreviewItem[] = missingCheckout.map((entry) => ({
    studentId: entry.student.id,
    studentIdNumber: entry.student.studentIdNumber,
    fullName: `${entry.student.firstNameTh} ${entry.student.lastNameTh}`.trim() || entry.student.studentIdNumber,
    gradeLevel: entry.student.gradeLevel,
    room: entry.student.room,
    checkInTime: entry.checkInRecord?.time,
    hasApprovedLeave: entry.hasApprovedLeave,
    reason: entry.reason,
    infirmaryStatus: entry.infirmaryVisit?.status,
    bedNumber: entry.infirmaryVisit?.bedNumber,
    symptoms: entry.infirmaryVisit?.symptoms,
  }));

  const infirmaryRestingCount = previewItems.filter((item) => item.reason === 'resting_in_infirmary').length;

  if (dryRun) {
    return {
      schoolId: cleanSchoolId,
      dateStr: todayBangkok,
      nowTimeBangkok,
      isInstructionalDay: calendarStatus.instructional,
      holidayNameTh: calendarStatus.holidayNameTh,
      pastCheckoutCutoffWithGrace,
      checkoutStartTime: policy.checkoutStartTime,
      checkoutGraceMinutes: policy.checkoutAlertGraceMinutes,
      dryRun: true,
      missingCheckoutCount: previewItems.length,
      infirmaryRestingCount,
      missingCheckoutStudents: previewItems,
      parentNotificationsStored: 0,
      parentPushDelivered: 0,
      parentEmailSent: 0,
      staffNotified: false,
      staffPushDelivered: 0,
      staffEmailSent: 0,
    };
  }

  let parentNotificationsStored = 0;
  let parentPushDelivered = 0;
  let parentEmailSent = 0;
  let staffNotified = false;
  let staffPushDelivered = 0;
  let staffEmailSent = 0;

  const shouldNotifyParents =
    options?.notifyParents !== undefined ? options.notifyParents : policy.safeCheckoutAlertEnabled;

  if (shouldNotifyParents && missingCheckout.length > 0) {
    const parentItems: RecordedAbsenceAlertItem[] = missingCheckout.map((entry) => {
      const fullName = `${entry.student.firstNameTh} ${entry.student.lastNameTh}`.trim() || entry.student.studentIdNumber;
      const classLabel = entry.student.room
        ? `${entry.student.gradeLevel} ห้อง ${entry.student.room}`.trim()
        : entry.student.gradeLevel;

      if (entry.reason === 'resting_in_infirmary' && entry.infirmaryVisit) {
        const bedInfo = entry.infirmaryVisit.bedNumber ? ` (${entry.infirmaryVisit.bedNumber})` : '';
        const symptomInfo = entry.infirmaryVisit.symptoms ? ` อาการ: ${entry.infirmaryVisit.symptoms}` : '';
        return {
          studentId: entry.student.id,
          eventId: `checkout-infirmary:${todayBangkok}`,
          date: todayBangkok,
          title: `🏥 แจ้งเตือนเลิกเรียน (อยู่ห้องพยาบาล): ${fullName}`,
          body: `พ้นเวลาเลิกเรียน ${policy.checkoutStartTime} น. แล้ว แต่ ${fullName}${classLabel ? ` (${classLabel})` : ''} ยังพักรักษาตัวอยู่ที่ห้องพยาบาล${bedInfo}${symptomInfo} กรุณาติดต่อห้องพยาบาลหรือครูประจำชั้นเพื่อรับกลับบ้านอย่างปลอดภัย`,
        };
      }

      return {
        studentId: entry.student.id,
        eventId: `checkout-missing:${todayBangkok}`,
        date: todayBangkok,
        title: `🔔 ยังไม่พบการสแกนกลับบ้าน: ${fullName}`,
        body: `พ้นเวลาเลิกเรียน ${policy.checkoutStartTime} น. แล้ว แต่ระบบยังไม่พบการสแกนเช็คเอาท์กลับบ้านของ ${fullName}${classLabel ? ` (${classLabel})` : ''}${entry.checkInRecord?.time ? ` (เข้าเรียน ${entry.checkInRecord.time} น.)` : ''} กรุณาตรวจสอบกับบุตรหลานหรือครูประจำชั้น`,
      };
    });

    const parentRes = await deliverPrivateParentAbsenceNotifications({
      admin,
      getEnv,
      schoolId: cleanSchoolId,
      items: parentItems,
    });
    parentNotificationsStored = parentRes.storedCount;
    parentPushDelivered = parentRes.pushDelivered;
    parentEmailSent = parentRes.emailSent;
  }

  const shouldNotifyStaff =
    options?.notifyStaff !== undefined ? options.notifyStaff : policy.safeCheckoutAlertEnabled;

  if (shouldNotifyStaff && previewItems.length > 0) {
    const infirmaryNames = previewItems
      .filter((i) => i.reason === 'resting_in_infirmary')
      .slice(0, 3)
      .map((i) => `${i.fullName}${i.bedNumber ? ` (${i.bedNumber})` : ''}`)
      .join(', ');
    const otherSample = previewItems
      .filter((i) => i.reason !== 'resting_in_infirmary')
      .slice(0, 4)
      .map((i) => i.fullName)
      .join(', ');

    const bodyParts: string[] = [
      `วันที่ ${todayBangkok} หลังเวลาเลิกเรียน ${policy.checkoutStartTime} น. ยังไม่พบการสแกนเช็คเอาท์กลับบ้าน ${previewItems.length} คน`,
    ];
    if (infirmaryRestingCount > 0) {
      bodyParts.push(`🏥 ยังพักที่ห้องพยาบาล ${infirmaryRestingCount} คน (${infirmaryNames})`);
    }
    if (otherSample) {
      bodyParts.push(`รายชื่อรอเช็คเอาท์: ${otherSample}${previewItems.length - infirmaryRestingCount > 4 ? '...' : ''}`);
    }

    const staffRes = await notifySchoolStaffAbsenceSummary({
      admin,
      getEnv,
      schoolId: cleanSchoolId,
      categoryKey: `safe_checkout:${todayBangkok}`,
      title: infirmaryRestingCount > 0
        ? `🏥 เตือนปลอดภัยเลิกเรียน: ค้างเช็คเอาท์ ${previewItems.length} คน (อยู่ห้องพยาบาล ${infirmaryRestingCount} คน)`
        : `🔔 เตือนปลอดภัยเลิกเรียน: ยังไม่พบการสแกนกลับบ้าน ${previewItems.length} คน`,
      body: bodyParts.join(' • '),
      dedupeDaily: !options?.forceOutsideCutoff,
    });
    staffNotified = staffRes.sent;
    staffPushDelivered = staffRes.pushDelivered;
    staffEmailSent = staffRes.emailSent;
  }

  return {
    schoolId: cleanSchoolId,
    dateStr: todayBangkok,
    nowTimeBangkok,
    isInstructionalDay: calendarStatus.instructional,
    holidayNameTh: calendarStatus.holidayNameTh,
    pastCheckoutCutoffWithGrace,
    checkoutStartTime: policy.checkoutStartTime,
    checkoutGraceMinutes: policy.checkoutAlertGraceMinutes,
    dryRun: false,
    missingCheckoutCount: previewItems.length,
    infirmaryRestingCount,
    missingCheckoutStudents: previewItems,
    parentNotificationsStored,
    parentPushDelivered,
    parentEmailSent,
    staffNotified,
    staffPushDelivered,
    staffEmailSent,
  };
}

export type ScheduledSchoolTickHandler = (params: {
  admin: SupabaseClient;
  getEnv: EnvReader;
  schoolId: string;
  flags: Record<string, unknown>;
  todayBangkok: string;
  nowMinutes: number;
}) => Promise<void>;

export async function runScheduledAbsenceAlertSweep(
  getEnv: EnvReader,
  onSchoolTick?: ScheduledSchoolTickHandler,
): Promise<void> {
  const clients = getSupabaseClients(getEnv);
  if (!clients) return;
  const { admin } = clients;

  const { data: schools, error } = await admin
    .from('schools')
    .select('id, status, feature_flags')
    .eq('status', 'active');

  if (error || !schools) return;

  const { dateStr: todayBangkok, minutes: nowMinutes } = getBangkokClockParts();
  if (!isSchoolInstructionalDay(todayBangkok).instructional) {
    return;
  }

  for (const row of schools as Array<{ id?: string | null; feature_flags?: Record<string, unknown> | null }>) {
    const schoolId = typeof row.id === 'string' ? row.id.trim() : '';
    if (!schoolId) continue;

    const flags = row.feature_flags && typeof row.feature_flags === 'object' ? row.feature_flags : {};
    const policy = normalizeAttendanceAlertPolicy(flags);

    if (
      (policy.autoNotifyMissingCheckinAfterCutoff || policy.autoNotifyParentsMissingCheckin) &&
      hasPassedCutoffWithGrace(nowMinutes, policy.absenceCutoffTime, policy.absenceAlertGraceMinutes)
    ) {
      try {
        const result = await runAbsenceAlertSweepForSchool(admin, getEnv, schoolId);
        if (result.parentNotificationsStored > 0 || result.staffNotified) {
          logStructured('info', 'absence_alert_sweep_school', {
            meta: {
              schoolId,
              missingStudentsCount: result.missingStudentsCount,
              parentNotificationsStored: result.parentNotificationsStored,
              staffNotified: result.staffNotified,
            },
          });
        }
      } catch (err) {
        logStructured('warn', 'absence_alert_sweep_school_error', {
          message: err instanceof Error ? err.message : String(err),
          meta: { schoolId },
        });
      }
    }

    if (
      policy.safeCheckoutAlertEnabled &&
      hasPassedCheckoutCutoffWithGrace(nowMinutes, policy.checkoutStartTime, policy.checkoutAlertGraceMinutes)
    ) {
      try {
        const checkoutResult = await runSafeCheckoutAlertSweepForSchool(admin, getEnv, schoolId);
        if (checkoutResult.parentNotificationsStored > 0 || checkoutResult.staffNotified) {
          logStructured('info', 'safe_checkout_sweep_school', {
            meta: {
              schoolId,
              missingCheckoutCount: checkoutResult.missingCheckoutCount,
              infirmaryRestingCount: checkoutResult.infirmaryRestingCount,
              parentNotificationsStored: checkoutResult.parentNotificationsStored,
              staffNotified: checkoutResult.staffNotified,
            },
          });
        }
      } catch (err) {
        logStructured('warn', 'safe_checkout_sweep_school_error', {
          message: err instanceof Error ? err.message : String(err),
          meta: { schoolId },
        });
      }
    }

    if (onSchoolTick) {
      try {
        await onSchoolTick({ admin, getEnv, schoolId, flags, todayBangkok, nowMinutes });
      } catch (err) {
        logStructured('warn', 'scheduled_school_tick_error', {
          message: err instanceof Error ? err.message : String(err),
          meta: { schoolId },
        });
      }
    }
  }
}

export function startAbsenceAlertScheduler(
  getEnv: EnvReader,
  onSchoolTick?: ScheduledSchoolTickHandler,
): () => void {
  let isRunning = false;

  const triggerSweep = () => {
    if (isRunning) return;
    isRunning = true;
    void (async () => {
      const lease = await acquireSchedulerLock(getEnv, 'absence-alert-sweep', 4 * 60 * 1000);
      if (!lease.acquired) return;
      try {
        await runScheduledAbsenceAlertSweep(getEnv, onSchoolTick);
      } finally {
        await lease.release();
      }
    })()
      .catch((err) => {
        logStructured('error', 'absence_alert_sweep_error', {
          message: err instanceof Error ? err.message : String(err),
        });
      })
      .finally(() => {
        isRunning = false;
      });
  };

  const initialTimer = setTimeout(triggerSweep, INITIAL_SWEEP_DELAY_MS);
  const intervalTimer = setInterval(triggerSweep, SCHEDULE_INTERVAL_MS);
  initialTimer.unref?.();
  intervalTimer.unref?.();

  return () => {
    clearTimeout(initialTimer);
    clearInterval(intervalTimer);
  };
}

export function createAbsenceAlertRouter(getEnv: EnvReader) {
  const router = Router();
  router.use(express.json({ limit: '64kb' }));

  // 1. Run or preview missing check-in / absence alert sweep
  router.post('/run', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({
          error: 'STAFF_REQUIRED',
          message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ตรวจสอบรายการขาดเรียนได้',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        dryRun?: unknown;
        notifyParents?: unknown;
        notifyStaff?: unknown;
        targetStudentIds?: unknown;
      };

      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({
          error: 'CROSS_SCHOOL_FORBIDDEN',
          message: 'ไม่สามารถตรวจข้อมูลข้ามโรงเรียนได้',
        });
      }

      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;
      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const dryRun = body.dryRun === true;
      if (!dryRun) {
        const rate = await consumeDistributedRateLimit(
          getEnv,
          'absence-sweep-manual',
          `${targetSchoolId}:${auth.actor.id}`,
          12,
          5 * 60 * 1000,
        );
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(rate.retryAfterSeconds));
          return res.status(429).json({
            error: 'RATE_LIMITED',
            message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่',
          });
        }
      }

      const targetStudentIds = Array.isArray(body.targetStudentIds)
        ? body.targetStudentIds
            .filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
            .map((v) => v.trim())
            .slice(0, 500)
        : undefined;

      const result = await runAbsenceAlertSweepForSchool(auth.admin, getEnv, targetSchoolId, {
        dryRun,
        notifyParents: typeof body.notifyParents === 'boolean' ? body.notifyParents : undefined,
        notifyStaff: typeof body.notifyStaff === 'boolean' ? body.notifyStaff : undefined,
        forceOutsideCutoff: !dryRun,
        targetStudentIds,
      });

      return res.json({ ok: true, ...result });
    } catch (err) {
      logStructured('error', 'absence_alert_run_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'ABSENCE_ALERT_RUN_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบรายชื่อนักเรียนที่ยังไม่สแกนได้',
      });
    }
  });

  // 2. Dispatch private parent alerts immediately when teacher records absent (homeroom/period/manual)
  router.post('/notify-recorded', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({
          error: 'STAFF_REQUIRED',
          message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ส่งแจ้งเตือนผู้ปกครองได้',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        items?: unknown;
      };
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({
          error: 'CROSS_SCHOOL_FORBIDDEN',
          message: 'ไม่สามารถส่งแจ้งเตือนข้ามโรงเรียนได้',
        });
      }

      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;
      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const rawItems = Array.isArray(body.items) ? body.items : [];
      const sanitizedItems: RecordedAbsenceAlertItem[] = rawItems
        .slice(0, MAX_RECORDED_NOTIFY_ITEMS)
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry) => ({
          studentId: typeof entry.studentId === 'string' ? entry.studentId.trim() : '',
          eventId: typeof entry.eventId === 'string' ? entry.eventId.trim() : '',
          date: typeof entry.date === 'string' ? entry.date.trim() : undefined,
          title: typeof entry.title === 'string' ? entry.title.trim() : '',
          body: typeof entry.body === 'string' ? entry.body.trim() : '',
        }))
        .filter((item) => item.studentId && item.eventId && item.title && item.body);

      if (sanitizedItems.length === 0) {
        return res.status(400).json({
          error: 'INVALID_ITEMS',
          message: 'กรุณาระบุข้อมูลแจ้งเตือนที่ถูกต้อง',
        });
      }

      const rate = await consumeDistributedRateLimit(
        getEnv,
        'absence-notify-recorded',
        `${targetSchoolId}:${auth.actor.id}`,
        40,
        5 * 60 * 1000,
      );
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่',
        });
      }

      const result = await deliverPrivateParentAbsenceNotifications({
        admin: auth.admin,
        getEnv,
        schoolId: targetSchoolId,
        items: sanitizedItems,
      });

      return res.json({ ok: true, ...result });
    } catch (err) {
      logStructured('error', 'absence_notify_recorded_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'NOTIFY_RECORDED_FAILED',
        message: 'ไม่สามารถจัดส่งแจ้งเตือนผู้ปกครองได้',
      });
    }
  });

  // 3. Parent quick-response / online excuse submission directly from alert
  router.post('/parent-excuse', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (auth.actor.role !== 'parent') {
        return res.status(403).json({
          error: 'PARENT_REQUIRED',
          message: 'เฉพาะบัญชีผู้ปกครองเท่านั้นที่ส่งคำชี้แจง/ใบลาจากกล่องแจ้งเตือนได้',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        studentId?: unknown;
        leaveType?: unknown;
        startDate?: unknown;
        endDate?: unknown;
        reason?: unknown;
      };

      const targetSchoolId =
        (typeof body.schoolId === 'string' && body.schoolId.trim()) || auth.actor.schoolId || '';
      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      const leaveType = body.leaveType === 'sick' ? 'sick' : 'personal';
      const { dateStr: todayBangkok } = getBangkokClockParts();
      const startDate =
        typeof body.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startDate.trim())
          ? body.startDate.trim()
          : todayBangkok;
      const endDate =
        typeof body.endDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.endDate.trim())
          ? body.endDate.trim()
          : startDate;
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';

      if (!targetSchoolId || !studentId || !reason) {
        return res.status(400).json({
          error: 'INVALID_PAYLOAD',
          message: 'กรุณาเลือกนักเรียนและระบุเหตุผลการลา',
        });
      }

      if (auth.actor.schoolId && targetSchoolId !== auth.actor.schoolId) {
        return res.status(403).json({ error: 'CROSS_SCHOOL_FORBIDDEN', message: 'ข้อมูลไม่ตรงกับโรงเรียนของบัญชี' });
      }

      const rate = await consumeDistributedRateLimit(
        getEnv,
        'parent-excuse',
        auth.actor.id,
        15,
        10 * 60 * 1000,
      );
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งคำชี้แจงถี่เกินกำหนด กรุณารอสักครู่',
        });
      }

      const [{ data: linkRow }, { data: studentRow }] = await Promise.all([
        auth.admin
          .from('parent_student_links')
          .select('student_id')
          .eq('profile_id', auth.actor.id)
          .eq('school_id', targetSchoolId)
          .eq('student_id', studentId)
          .maybeSingle(),
        auth.admin
          .from('students')
          .select('id, school_id, student_id_number, first_name_th, last_name_th, grade_level, room')
          .eq('school_id', targetSchoolId)
          .eq('id', studentId)
          .maybeSingle(),
      ]);

      const isAuthorizedChild = Boolean(linkRow) || auth.actor.studentId === studentId;
      if (!isAuthorizedChild || !studentRow) {
        return res.status(403).json({
          error: 'CHILD_ACCESS_DENIED',
          message: 'บัญชีผู้ปกครองนี้ไม่ได้ผูกกับนักเรียนที่เลือก',
        });
      }

      const studentName =
        `${String(studentRow.first_name_th || '')} ${String(studentRow.last_name_th || '')}`.trim() ||
        String(studentRow.student_id_number || studentId);
      const roomLabel = [studentRow.grade_level, studentRow.room].filter(Boolean).join(' ').trim();
      const leaveId = `leave-parent-${studentId}-${Date.now()}`;
      const nowIso = new Date().toISOString();

      const row = {
        id: leaveId,
        school_id: targetSchoolId,
        user_id: studentId,
        user_name: studentName,
        user_role: 'student',
        grade_level_or_department: roomLabel || null,
        leave_scope: 'full_day',
        leave_type: leaveType,
        start_date: startDate,
        end_date: endDate < startDate ? startDate : endDate,
        reason: `[ผู้ปกครองแจ้ง: ${auth.actor.fullName}] ${reason}`.slice(0, 500),
        status: 'pending',
        created_at: nowIso,
        updated_at: nowIso,
      };

      const { error: insertError } = await auth.admin.from('leave_requests').insert(row);
      if (insertError) {
        return res.status(500).json({
          error: 'LEAVE_INSERT_FAILED',
          message: `ไม่สามารถบันทึกใบลาได้: ${insertError.message}`,
        });
      }

      const leaveTypeLabel = leaveType === 'sick' ? 'ลาป่วย' : 'ลากิจ';
      await notifySchoolStaffAbsenceSummary({
        admin: auth.admin,
        getEnv,
        schoolId: targetSchoolId,
        categoryKey: `parent_leave_${leaveId}`,
        title: `📝 ผู้ปกครองส่งใบ${leaveTypeLabel}: ${studentName}`,
        body: `${studentName}${roomLabel ? ` (${roomLabel})` : ''} วันที่ ${row.start_date} • ${reason} (โดย ${auth.actor.fullName})`,
        dedupeDaily: false,
      });

      return res.json({
        ok: true,
        leaveRequest: {
          id: leaveId,
          schoolId: targetSchoolId,
          userId: studentId,
          userName: studentName,
          userRole: 'student',
          gradeLevelOrDepartment: roomLabel,
          leaveScope: 'full_day',
          leaveType,
          startDate: row.start_date,
          endDate: row.end_date,
          reason: row.reason,
          status: 'pending',
          createdAt: nowIso,
        },
      });
    } catch (err) {
      logStructured('error', 'parent_excuse_submit_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'PARENT_EXCUSE_FAILED',
        message: 'ไม่สามารถส่งคำชี้แจง/ใบลาได้ กรุณาลองใหม่',
      });
    }
  });

  // 4. Safe Checkout Alert sweep (missing checkout + resting in infirmary after dismissal)
  router.post('/safe-checkout/run', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({
          error: 'STAFF_REQUIRED',
          message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ตรวจสอบรายการเลิกเรียนได้',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        dryRun?: unknown;
        notifyParents?: unknown;
        notifyStaff?: unknown;
        targetStudentIds?: unknown;
      };

      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({
          error: 'CROSS_SCHOOL_FORBIDDEN',
          message: 'ไม่สามารถตรวจข้อมูลข้ามโรงเรียนได้',
        });
      }

      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;
      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const dryRun = body.dryRun === true;
      if (!dryRun) {
        const rate = await consumeDistributedRateLimit(
          getEnv,
          'safe-checkout-sweep-manual',
          `${targetSchoolId}:${auth.actor.id}`,
          12,
          5 * 60 * 1000,
        );
        if (!rate.allowed) {
          res.setHeader('Retry-After', String(rate.retryAfterSeconds));
          return res.status(429).json({
            error: 'RATE_LIMITED',
            message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่',
          });
        }
      }

      const targetStudentIds = Array.isArray(body.targetStudentIds)
        ? body.targetStudentIds
            .filter((v): v is string => typeof v === 'string' && Boolean(v.trim()))
            .map((v) => v.trim())
            .slice(0, 500)
        : undefined;

      const result = await runSafeCheckoutAlertSweepForSchool(auth.admin, getEnv, targetSchoolId, {
        dryRun,
        notifyParents: typeof body.notifyParents === 'boolean' ? body.notifyParents : undefined,
        notifyStaff: typeof body.notifyStaff === 'boolean' ? body.notifyStaff : undefined,
        forceOutsideCutoff: !dryRun,
        targetStudentIds,
      });

      return res.json({ ok: true, ...result });
    } catch (err) {
      logStructured('error', 'safe_checkout_run_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'SAFE_CHECKOUT_RUN_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถตรวจสอบรายชื่อยังไม่เช็คเอาท์ได้',
      });
    }
  });

  // 5. Student self-checkout immediate Safe Checkout notification to linked parents
  router.post('/self-checkout-notify', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['student', 'teacher', 'admin', 'super_admin'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({
          error: 'FORBIDDEN',
          message: 'บัญชีนี้ไม่มีสิทธิ์ส่งแจ้งเตือนการออกจากโรงเรียน',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        studentId?: unknown;
        recordId?: unknown;
        date?: unknown;
        time?: unknown;
        gateName?: unknown;
      };

      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({
          error: 'CROSS_SCHOOL_FORBIDDEN',
          message: 'ข้อมูลไม่ตรงกับโรงเรียนของบัญชี',
        });
      }

      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;
      const studentId =
        (typeof body.studentId === 'string' && body.studentId.trim()) ||
        auth.actor.studentId ||
        '';
      if (!targetSchoolId || !studentId) {
        return res.status(400).json({
          error: 'INVALID_PAYLOAD',
          message: 'กรุณาระบุโรงเรียนและรหัสนักเรียน',
        });
      }

      if (auth.actor.role === 'student' && auth.actor.studentId && auth.actor.studentId !== studentId) {
        return res.status(403).json({
          error: 'STUDENT_SCOPE_FORBIDDEN',
          message: 'ไม่สามารถส่งแจ้งเตือนแทนนักเรียนคนอื่นได้',
        });
      }

      const rate = await consumeDistributedRateLimit(
        getEnv,
        'self-checkout-notify',
        `${targetSchoolId}:${auth.actor.id}`,
        12,
        5 * 60 * 1000,
      );
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่',
        });
      }

      const { data: studentRow } = await auth.admin
        .from('students')
        .select('id, student_id_number, first_name_th, last_name_th, grade_level, room')
        .eq('school_id', targetSchoolId)
        .eq('id', studentId)
        .maybeSingle();

      if (!studentRow) {
        return res.status(404).json({
          error: 'STUDENT_NOT_FOUND',
          message: 'ไม่พบข้อมูลนักเรียนในโรงเรียนนี้',
        });
      }

      const { dateStr: todayBangkok, minutes: nowMinutes } = getBangkokClockParts();
      const dateStr =
        typeof body.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.date.trim())
          ? body.date.trim()
          : todayBangkok;
      const timeStr =
        typeof body.time === 'string' && body.time.trim()
          ? body.time.trim().slice(0, 16)
          : formatBangkokTimeLabel(nowMinutes);
      const gateName =
        typeof body.gateName === 'string' && body.gateName.trim()
          ? body.gateName.trim().slice(0, 80)
          : '';
      const recordId =
        typeof body.recordId === 'string' && body.recordId.trim()
          ? body.recordId.trim().slice(0, 80)
          : `${Date.now()}`;

      const fullName =
        `${String(studentRow.first_name_th || '')} ${String(studentRow.last_name_th || '')}`.trim() ||
        String(studentRow.student_id_number || studentId);
      const classLabel = [studentRow.grade_level, studentRow.room].filter(Boolean).join(' ').trim();

      const result = await deliverPrivateParentAbsenceNotifications({
        admin: auth.admin,
        getEnv,
        schoolId: targetSchoolId,
        items: [
          {
            studentId,
            eventId: `checkout:${dateStr}:${recordId}`,
            date: dateStr,
            title: `🟢 แจ้งเตือนปลอดภัยช่วงเลิกเรียน: ${fullName}`,
            body: `${fullName}${classLabel ? ` (${classLabel})` : ''} สแกนเช็คเอาท์ออกจากโรงเรียนเรียบร้อยแล้ว เวลา ${timeStr} น.${gateName ? ` ณ ${gateName}` : ''} (${dateStr})`,
          },
        ],
      });

      return res.json({ ok: true, ...result });
    } catch (err) {
      logStructured('error', 'self_checkout_notify_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'SELF_CHECKOUT_NOTIFY_FAILED',
        message: 'ไม่สามารถส่งแจ้งเตือนผู้ปกครองได้',
      });
    }
  });

  // 6. Exam Eligibility Early-Warning notifications (parents + staff)
  router.post('/exam-eligibility/notify', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({
          error: 'STAFF_REQUIRED',
          message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ส่งแจ้งเตือนเฝ้าระวังสิทธิ์สอบได้',
        });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        parentItems?: unknown;
        staffSummary?: {
          categoryKey?: unknown;
          title?: unknown;
          body?: unknown;
          dedupeDaily?: unknown;
        };
      };

      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({
          error: 'CROSS_SCHOOL_FORBIDDEN',
          message: 'ไม่สามารถส่งแจ้งเตือนข้ามโรงเรียนได้',
        });
      }

      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;
      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const rate = await consumeDistributedRateLimit(
        getEnv,
        'exam-eligibility-notify',
        `${targetSchoolId}:${auth.actor.id}`,
        30,
        5 * 60 * 1000,
      );
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        return res.status(429).json({
          error: 'RATE_LIMITED',
          message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่',
        });
      }

      const rawParentItems = Array.isArray(body.parentItems) ? body.parentItems : [];
      const sanitizedParentItems: RecordedAbsenceAlertItem[] = rawParentItems
        .slice(0, MAX_RECORDED_NOTIFY_ITEMS)
        .filter((entry): entry is Record<string, unknown> => Boolean(entry && typeof entry === 'object'))
        .map((entry) => ({
          studentId: typeof entry.studentId === 'string' ? entry.studentId.trim() : '',
          eventId: typeof entry.eventId === 'string' ? entry.eventId.trim() : '',
          date: typeof entry.date === 'string' ? entry.date.trim() : undefined,
          title: typeof entry.title === 'string' ? entry.title.trim() : '',
          body: typeof entry.body === 'string' ? entry.body.trim() : '',
        }))
        .filter((item) => item.studentId && item.eventId && item.title && item.body);

      const parentResult = sanitizedParentItems.length > 0
        ? await deliverPrivateParentAbsenceNotifications({
            admin: auth.admin,
            getEnv,
            schoolId: targetSchoolId,
            items: sanitizedParentItems,
          })
        : { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };

      let staffResult = { sent: false, pushDelivered: 0, emailSent: 0 };
      if (
        body.staffSummary &&
        typeof body.staffSummary === 'object' &&
        typeof body.staffSummary.title === 'string' &&
        typeof body.staffSummary.body === 'string' &&
        body.staffSummary.title.trim() &&
        body.staffSummary.body.trim()
      ) {
        const { dateStr: todayBangkok } = getBangkokClockParts();
        const categoryKey =
          typeof body.staffSummary.categoryKey === 'string' && body.staffSummary.categoryKey.trim()
            ? body.staffSummary.categoryKey.trim().slice(0, 80)
            : `exam_eligibility:${todayBangkok}`;
        staffResult = await notifySchoolStaffAbsenceSummary({
          admin: auth.admin,
          getEnv,
          schoolId: targetSchoolId,
          categoryKey,
          title: body.staffSummary.title.trim().slice(0, 120),
          body: body.staffSummary.body.trim().slice(0, 480),
          dedupeDaily: body.staffSummary.dedupeDaily !== false,
        });
      }

      return res.json({
        ok: true,
        ...parentResult,
        staffNotified: staffResult.sent,
        staffPushDelivered: staffResult.pushDelivered,
        staffEmailSent: staffResult.emailSent,
      });
    } catch (err) {
      logStructured('error', 'exam_eligibility_notify_error', {
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({
        error: 'EXAM_ELIGIBILITY_NOTIFY_FAILED',
        message: 'ไม่สามารถส่งแจ้งเตือนเฝ้าระวังสิทธิ์สอบได้',
      });
    }
  });

  return router;
}
