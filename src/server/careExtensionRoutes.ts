import express, { Router, type Request, type Response } from 'express';
import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { consumeDistributedRateLimit } from './rateLimiter.ts';
import { logStructured } from './observability.ts';
import {
  deliverWebPushBatch,
  getVapidConfig,
  sanitizePushMessagePayload,
  type StoredPushSubscription,
} from './pushRoutes.ts';
import { recordNotificationDeliveryLog } from './notificationDeliveryQueue.ts';
import { getBangkokClockParts, parseAttendanceTimeMinutes } from '../lib/selfieCleanupLogic.ts';
import {
  isSchoolInstructionalDay,
  normalizeAttendanceAlertPolicy,
} from '../lib/attendanceAlertsLogic.ts';
import { buildSchoolHomeroomDigests } from '../lib/homeroomDigest.ts';
import {
  authenticateAbsenceActor,
  deliverPrivateParentAbsenceNotifications,
  fetchSchoolActiveLeaveRequests,
  fetchSchoolActiveStudents,
  fetchSchoolInfirmaryVisitsForDate,
  fetchSchoolRecentAttendance,
  hasDailyStaffAlertAlreadySent,
  isMissingTableOrColumnError,
  notifySchoolStaffAbsenceSummary,
  type RecordedAbsenceAlertItem,
  type ScheduledSchoolTickHandler,
} from './absenceAlertRoutes.ts';
import type {
  Assignment,
  Course,
  ExamRemediationLog,
  GradeRecord,
  HomeworkSubmission,
  ParentPickupPass,
  PeriodAttendanceRecord,
  Teacher,
  TimetableSlot,
} from '../types.ts';

const PASS_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Graceful fallback store used only if the optional SQL migration 20261205000001 has not been applied yet
const fallbackPickupPassesBySchool = new Map<string, Map<string, ParentPickupPass>>();
const fallbackRemediationsBySchool = new Map<string, Map<string, ExamRemediationLog>>();

export function generatePickupPassCode(length = 6): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += PASS_ALPHABET[bytes[i] % PASS_ALPHABET.length];
  }
  return out;
}

export function parsePickupPassScanInput(rawInput: string): { passId?: string; passCode: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) return { passCode: '' };
  const match = trimmed.match(/^EDUVERSE:PICKUP:([^:]+):([A-Za-z0-9]+)$/i);
  if (match) {
    return { passId: match[1].trim(), passCode: match[2].trim().toUpperCase() };
  }
  return { passCode: trimmed.toUpperCase() };
}

function getFallbackPassMap(schoolId: string): Map<string, ParentPickupPass> {
  let map = fallbackPickupPassesBySchool.get(schoolId);
  if (!map) {
    map = new Map<string, ParentPickupPass>();
    fallbackPickupPassesBySchool.set(schoolId, map);
  }
  return map;
}

function getFallbackRemediationMap(schoolId: string): Map<string, ExamRemediationLog> {
  let map = fallbackRemediationsBySchool.get(schoolId);
  if (!map) {
    map = new Map<string, ExamRemediationLog>();
    fallbackRemediationsBySchool.set(schoolId, map);
  }
  return map;
}

async function resolveSchoolPolicy(admin: SupabaseClient, schoolId: string) {
  const { data: schoolRow, error } = await admin
    .from('schools')
    .select('id, name_th, status, feature_flags')
    .eq('id', schoolId)
    .maybeSingle();

  if (error || !schoolRow) {
    return null;
  }

  const rawFlags =
    schoolRow.feature_flags && typeof schoolRow.feature_flags === 'object'
      ? (schoolRow.feature_flags as Record<string, unknown>)
      : {};
  return {
    schoolNameTh: String(schoolRow.name_th || 'โรงเรียน'),
    policy: normalizeAttendanceAlertPolicy(rawFlags),
  };
}

async function resolveAccessibleStudentIdsForParent(
  admin: SupabaseClient,
  schoolId: string,
  profileId: string,
  directStudentId: string | null,
): Promise<Set<string>> {
  const allowed = new Set<string>();
  if (directStudentId) allowed.add(directStudentId);

  const { data: links } = await admin
    .from('parent_student_links')
    .select('student_id')
    .eq('school_id', schoolId)
    .eq('profile_id', profileId);

  for (const row of (links || []) as Array<{ student_id?: string | null }>) {
    if (typeof row.student_id === 'string' && row.student_id.trim()) {
      allowed.add(row.student_id.trim());
    }
  }
  return allowed;
}

function mapPickupPassRow(row: Record<string, unknown>): ParentPickupPass {
  return {
    id: String(row.id || ''),
    schoolId: String(row.school_id || ''),
    studentId: String(row.student_id || ''),
    studentIdNumber: typeof row.student_id_number === 'string' ? row.student_id_number : undefined,
    studentName: String(row.student_name || ''),
    gradeRoom: String(row.grade_room || ''),
    passCode: String(row.pass_code || ''),
    pickupType: (row.pickup_type as ParentPickupPass['pickupType']) || 'regular_delegate',
    delegateName: String(row.delegate_name || ''),
    delegateRelation: String(row.delegate_relation || ''),
    delegatePhone: String(row.delegate_phone || ''),
    reason: typeof row.reason === 'string' ? row.reason : undefined,
    pickupDate: String(row.pickup_date || ''),
    validUntil: String(row.valid_until || ''),
    status: (row.status as ParentPickupPass['status']) || 'active',
    createdByUserId: String(row.created_by_user_id || ''),
    createdByName: String(row.created_by_name || ''),
    createdAt: String(row.created_at || ''),
    verifiedAt: typeof row.verified_at === 'string' ? row.verified_at : undefined,
    verifiedByUserId: typeof row.verified_by_user_id === 'string' ? row.verified_by_user_id : undefined,
    verifiedByName: typeof row.verified_by_name === 'string' ? row.verified_by_name : undefined,
    verifiedLocation:
      row.verified_location === 'gate' || row.verified_location === 'infirmary' || row.verified_location === 'homeroom'
        ? row.verified_location
        : undefined,
    verificationNote: typeof row.verification_note === 'string' ? row.verification_note : undefined,
  };
}

function mapRemediationRow(row: Record<string, unknown>): ExamRemediationLog {
  return {
    id: String(row.id || ''),
    schoolId: String(row.school_id || ''),
    studentId: String(row.student_id || ''),
    courseId: String(row.course_id || ''),
    courseCode: typeof row.course_code === 'string' ? row.course_code : undefined,
    courseTitleTh: typeof row.course_title_th === 'string' ? row.course_title_th : undefined,
    remediationType: (row.remediation_type as ExamRemediationLog['remediationType']) || 'makeup_class',
    creditedHours: Number(row.credited_hours) || 0,
    activityTitle: String(row.activity_title || ''),
    notes: typeof row.notes === 'string' ? row.notes : undefined,
    completedDate: String(row.completed_date || ''),
    status: (row.status as ExamRemediationLog['status']) || 'approved',
    recordedByUserId: String(row.recorded_by_user_id || ''),
    recordedByName: String(row.recorded_by_name || ''),
    approvedByName: typeof row.approved_by_name === 'string' ? row.approved_by_name : undefined,
    createdAt: String(row.created_at || ''),
  };
}

async function listSchoolPickupPasses(admin: SupabaseClient, schoolId: string): Promise<ParentPickupPass[]> {
  const { data, error } = await admin
    .from('school_pickup_passes')
    .select('*')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      return Array.from(getFallbackPassMap(schoolId).values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
    }
    throw new Error(`Could not load pickup passes: ${error.message}`);
  }
  return ((data || []) as Array<Record<string, unknown>>).map(mapPickupPassRow);
}

async function listSchoolRemediations(admin: SupabaseClient, schoolId: string): Promise<ExamRemediationLog[]> {
  const { data, error } = await admin
    .from('exam_remediation_logs')
    .select('*')
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
    .limit(400);

  if (error) {
    if (isMissingTableOrColumnError(error)) {
      return Array.from(getFallbackRemediationMap(schoolId).values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt),
      );
    }
    throw new Error(`Could not load remediation logs: ${error.message}`);
  }
  return ((data || []) as Array<Record<string, unknown>>).map(mapRemediationRow);
}

async function fetchSchoolTeachers(admin: SupabaseClient, schoolId: string): Promise<Teacher[]> {
  const { data, error } = await admin
    .from('teachers')
    .select('id, school_id, teacher_id_number, full_name_th, full_name_en, email, homeroom_classes, department')
    .eq('school_id', schoolId);

  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    schoolId: String(row.school_id || schoolId),
    teacherIdNumber: String(row.teacher_id_number || row.id || ''),
    fullNameTh: String(row.full_name_th || ''),
    fullNameEn: String(row.full_name_en || ''),
    gender: 'other',
    email: String(row.email || ''),
    phone: '',
    avatarUrl: '',
    academicDegree: '',
    major: '',
    academicStanding: '',
    department: String(row.department || ''),
    teacherLicenseNo: '',
    teachingSubjects: [],
    homeroomClasses: Array.isArray(row.homeroom_classes)
      ? row.homeroom_classes.filter((c): c is string => typeof c === 'string')
      : [],
    teachingGrades: [],
  }));
}

async function fetchSchoolCourses(admin: SupabaseClient, schoolId: string): Promise<Course[]> {
  const { data, error } = await admin
    .from('courses')
    .select('*')
    .eq('school_id', schoolId);
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    schoolId: String(row.school_id || schoolId),
    code: String(row.code || ''),
    titleEn: String(row.title_en || ''),
    titleTh: String(row.title_th || ''),
    category: String(row.category || 'core'),
    credits: Number(row.credits) || 1,
    totalHours: typeof row.total_hours === 'number' ? row.total_hours : undefined,
    minAttendanceHours: typeof row.min_attendance_hours === 'number' ? row.min_attendance_hours : undefined,
    teacherName: String(row.teacher_name || ''),
    teacherEmail: String(row.teacher_email || ''),
    department: String(row.department || ''),
    schedule: String(row.schedule || ''),
    room: String(row.room || ''),
    academicYear: String(row.academic_year || ''),
    semester: String(row.semester || ''),
    enrolledStudentIds: Array.isArray(row.enrolled_student_ids)
      ? row.enrolled_student_ids.filter((id): id is string => typeof id === 'string')
      : [],
    description: String(row.description || ''),
  }));
}

async function fetchSchoolPeriodAttendance(admin: SupabaseClient, schoolId: string): Promise<PeriodAttendanceRecord[]> {
  const { data, error } = await admin
    .from('period_attendance')
    .select('*')
    .eq('school_id', schoolId)
    .limit(3000);
  if (error || !data) return [];
  return (data as Array<Record<string, unknown>>).map((row) => ({
    id: String(row.id || ''),
    schoolId: String(row.school_id || schoolId),
    studentId: String(row.student_id || ''),
    courseId: String(row.course_id || ''),
    courseCode: String(row.course_code || ''),
    date: String(row.date || ''),
    periodNumber: typeof row.period_number === 'number' ? row.period_number : Number(row.period_number) || 1,
    timeSlot: String(row.time_slot || ''),
    status: (row.status as PeriodAttendanceRecord['status']) || 'present',
    verifiedByTeacherId: String(row.verified_by_teacher_id || ''),
    verifiedByTeacherName: String(row.verified_by_teacher_name || ''),
    checkMethod: (row.check_method as PeriodAttendanceRecord['checkMethod']) || 'teacher_proxy',
    recordType: row.record_type === 'check_out' ? 'check_out' : 'check_in',
  }));
}

async function fetchSchoolAssignmentsAndSubmissions(admin: SupabaseClient, schoolId: string): Promise<{
  assignments: Assignment[];
  homeworkSubmissions: HomeworkSubmission[];
  grades: GradeRecord[];
  timetableSlots: TimetableSlot[];
}> {
  const [assignRes, subRes, gradeRes, slotRes] = await Promise.all([
    admin.from('school_assignments').select('*').eq('school_id', schoolId).limit(500),
    admin.from('homework_submissions').select('*').eq('school_id', schoolId).limit(2000),
    admin.from('grades').select('*').eq('school_id', schoolId).limit(2000),
    admin.from('timetable_slots').select('*').eq('school_id', schoolId).limit(1000),
  ]);

  const assignments: Assignment[] = !assignRes.error && Array.isArray(assignRes.data)
    ? (assignRes.data as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id || ''),
        schoolId: String(row.school_id || schoolId),
        courseId: String(row.course_id || ''),
        courseCode: typeof row.course_code === 'string' ? row.course_code : undefined,
        titleTh: String(row.title_th || ''),
        titleEn: String(row.title_en || ''),
        dueDate: String(row.due_date || ''),
        points: Number(row.points) || 10,
        submittedStudentIds: Array.isArray(row.submitted_student_ids)
          ? row.submitted_student_ids.filter((id): id is string => typeof id === 'string')
          : [],
        status: row.status === 'closed' ? 'closed' : 'active',
      }))
    : [];

  const homeworkSubmissions: HomeworkSubmission[] = !subRes.error && Array.isArray(subRes.data)
    ? (subRes.data as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id || ''),
        schoolId: String(row.school_id || schoolId),
        assignmentId: String(row.assignment_id || ''),
        assignmentTitle: String(row.assignment_title || ''),
        courseCode: String(row.course_code || ''),
        courseTitleTh: String(row.course_title_th || ''),
        studentId: String(row.student_id || ''),
        studentName: String(row.student_name || ''),
        studentRoom: String(row.student_room || ''),
        dueDate: String(row.due_date || ''),
        status: (row.status as HomeworkSubmission['status']) || 'pending',
        maxScore: Number(row.max_score) || 10,
      }))
    : [];

  const grades: GradeRecord[] = !gradeRes.error && Array.isArray(gradeRes.data)
    ? (gradeRes.data as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id || ''),
        schoolId: String(row.school_id || schoolId),
        studentId: String(row.student_id || ''),
        courseId: String(row.course_id || ''),
        academicYear: String(row.academic_year || ''),
        semester: String(row.semester || ''),
        midtermScore: Number(row.midterm_score) || 0,
        finalScore: Number(row.final_score) || 0,
        assignmentScore: Number(row.assignment_score) || 0,
        quizScore: Number(row.quiz_score) || 0,
        totalScore: Number(row.total_score) || 0,
        letterGrade: String(row.letter_grade || ''),
        gradePoint: Number(row.grade_point) || 0,
      }))
    : [];

  const timetableSlots: TimetableSlot[] = !slotRes.error && Array.isArray(slotRes.data)
    ? (slotRes.data as Array<Record<string, unknown>>).map((row) => ({
        id: String(row.id || ''),
        schoolId: String(row.school_id || schoolId),
        dayOfWeek: (row.day_of_week as TimetableSlot['dayOfWeek']) || 'mon',
        periodNumber: Number(row.period_number) || 1,
        startTime: String(row.start_time || ''),
        endTime: String(row.end_time || ''),
        courseId: String(row.course_id || ''),
        courseCode: String(row.course_code || ''),
        courseTitleTh: String(row.course_title_th || ''),
        courseTitleEn: String(row.course_title_en || ''),
        teacherName: String(row.teacher_name || ''),
        room: String(row.room || ''),
        classRoom: String(row.class_room || ''),
        colorTag: 'blue',
      }))
    : [];

  return { assignments, homeworkSubmissions, grades, timetableSlots };
}

export async function runHomeroomDigestForSchool(
  admin: SupabaseClient,
  getEnv: EnvReader,
  schoolId: string,
  options?: {
    dryRun?: boolean;
    dedupeDaily?: boolean;
    targetRoomKey?: string;
    teacherEmailFilter?: string;
  },
) {
  const { dateStr: todayBangkok } = getBangkokClockParts();
  const schoolInfo = await resolveSchoolPolicy(admin, schoolId);
  if (!schoolInfo) {
    throw new Error('ไม่พบข้อมูลโรงเรียน');
  }
  if (!schoolInfo.policy.homeroomDigestEnabled) {
    return {
      schoolId,
      dateStr: todayBangkok,
      dryRun: options?.dryRun === true,
      skippedReason: 'disabled_by_admin',
      roomsEvaluated: 0,
      roomsWithAlerts: 0,
      digestsSent: 0,
      pushDelivered: 0,
      digests: [],
    };
  }

  const [
    students,
    teachers,
    courses,
    attendance,
    periodAttendance,
    leaveRequests,
    infirmaryVisits,
    pickupPasses,
    remediationLogs,
    academicExtras,
  ] = await Promise.all([
    fetchSchoolActiveStudents(admin, schoolId),
    fetchSchoolTeachers(admin, schoolId),
    fetchSchoolCourses(admin, schoolId),
    fetchSchoolRecentAttendance(admin, schoolId, todayBangkok),
    fetchSchoolPeriodAttendance(admin, schoolId),
    fetchSchoolActiveLeaveRequests(admin, schoolId, todayBangkok),
    fetchSchoolInfirmaryVisitsForDate(admin, schoolId, todayBangkok),
    schoolInfo.policy.parentPickupPassEnabled ? listSchoolPickupPasses(admin, schoolId) : Promise.resolve([]),
    schoolInfo.policy.msRemediationEnabled ? listSchoolRemediations(admin, schoolId) : Promise.resolve([]),
    fetchSchoolAssignmentsAndSubmissions(admin, schoolId),
  ]);

  let digests = buildSchoolHomeroomDigests({
    students,
    teachers,
    courses,
    attendance,
    periodAttendance,
    leaveRequests,
    infirmaryVisits,
    pickupPasses,
    remediationLogs,
    timetableSlots: academicExtras.timetableSlots,
    assignments: academicExtras.assignments,
    homeworkSubmissions: academicExtras.homeworkSubmissions,
    grades: academicExtras.grades,
    dateStr: todayBangkok,
    examWarningThresholdPercent: schoolInfo.policy.examEligibilityWarningThresholdPercent,
    academicMissingThreshold: schoolInfo.policy.academicRiskMissingAssignmentsThreshold,
    academicMinScorePercent: schoolInfo.policy.academicRiskMinScorePercent,
    includeExamRisk: schoolInfo.policy.autoNotifyExamEligibilityRisk,
    includeAcademicRisk: schoolInfo.policy.academicRiskWarningEnabled,
    includePickupPasses: schoolInfo.policy.parentPickupPassEnabled,
  });

  if (options?.targetRoomKey) {
    digests = digests.filter((d) => d.roomKey === options.targetRoomKey);
  }
  if (options?.teacherEmailFilter) {
    const emailLower = options.teacherEmailFilter.trim().toLowerCase();
    digests = digests.filter((d) =>
      d.homeroomTeachers.some((t) => t.email?.trim().toLowerCase() === emailLower),
    );
  }

  const actionable = digests.filter((d) => d.totalAlertsCount > 0);
  if (options?.dryRun) {
    return {
      schoolId,
      dateStr: todayBangkok,
      dryRun: true,
      roomsEvaluated: digests.length,
      roomsWithAlerts: actionable.length,
      digestsSent: 0,
      pushDelivered: 0,
      digests: digests.map((d) => ({
        roomKey: d.roomKey,
        gradeLevel: d.gradeLevel,
        room: d.room,
        totalStudentsCount: d.totalStudentsCount,
        missingCheckinCount: d.missingCheckinCount,
        infirmaryRestingCount: d.infirmaryRestingCount,
        missingCheckoutCount: d.missingCheckoutCount,
        activePickupPassesCount: d.activePickupPassesCount,
        examRiskCount: d.examRiskCount,
        academicRiskCount: d.academicRiskCount,
        totalAlertsCount: d.totalAlertsCount,
        summaryTitleTh: d.summaryTitleTh,
        summaryBodyTh: d.summaryBodyTh,
        homeroomTeacherNames: d.homeroomTeachers.map((t) => t.fullNameTh || t.fullNameEn),
      })),
    };
  }

  let digestsSent = 0;
  let totalPushDelivered = 0;
  const dedupeDaily = options?.dedupeDaily !== false;
  const vapid = getVapidConfig(getEnv);

  const [{ data: appSubs }, { data: staffProfiles }] = await Promise.all([
    admin
      .from('app_push_subscriptions')
      .select('id, profile_id, role, endpoint, p256dh, auth')
      .eq('school_id', schoolId)
      .eq('enabled', true)
      .in('role', ['admin', 'teacher']),
    admin
      .from('user_profiles')
      .select('id, email, role')
      .eq('school_id', schoolId)
      .eq('status', 'active')
      .in('role', ['admin', 'teacher']),
  ]);

  const profileIdByEmail = new Map<string, string>();
  for (const p of (staffProfiles || []) as Array<{ id?: string; email?: string | null }>) {
    if (p.id && p.email) profileIdByEmail.set(p.email.trim().toLowerCase(), p.id);
  }

  for (const digest of actionable) {
    const categoryKey = `homeroom_digest:${digest.roomKey}:${todayBangkok}`;
    if (dedupeDaily && (await hasDailyStaffAlertAlreadySent(admin, schoolId, categoryKey))) {
      continue;
    }

    const teacherProfileIds = new Set<string>();
    for (const teacher of digest.homeroomTeachers) {
      const pid = teacher.email ? profileIdByEmail.get(teacher.email.trim().toLowerCase()) : undefined;
      if (pid) teacherProfileIds.add(pid);
    }

    const targetSubs: StoredPushSubscription[] = ((appSubs || []) as Array<{
      id: string;
      profile_id: string;
      role: string;
      endpoint: string;
      p256dh: string;
      auth: string;
    }>)
      .filter((s) =>
        teacherProfileIds.size > 0
          ? teacherProfileIds.has(s.profile_id) || s.role === 'admin'
          : true,
      )
      .map((s) => ({
        source: 'app',
        id: s.id,
        endpoint: s.endpoint,
        p256dh: s.p256dh,
        auth: s.auth,
      }));

    let pushDelivered = 0;
    let pushFailed = 0;
    const msg = sanitizePushMessagePayload({
      title: digest.summaryTitleTh,
      body: digest.summaryBodyTh,
      url: '/',
      category: 'attendance',
      priority: 'normal',
      tag: `homeroom-digest:${digest.roomKey}:${todayBangkok}`,
    });

    if (vapid.configured && vapid.valid && targetSubs.length > 0 && msg) {
      const pushRes = await deliverWebPushBatch({
        serviceClient: admin,
        subscriptions: targetSubs,
        message: msg,
        vapid,
      });
      pushDelivered = pushRes.delivered;
      pushFailed = pushRes.failures;
    }

    await recordNotificationDeliveryLog({
      serviceClient: admin,
      schoolId,
      channel: 'web_push',
      category: categoryKey,
      attemptedCount: Math.max(1, targetSubs.length),
      deliveredCount: pushDelivered,
      failedCount: pushFailed,
    });

    digestsSent += 1;
    totalPushDelivered += pushDelivered;
  }

  return {
    schoolId,
    dateStr: todayBangkok,
    dryRun: false,
    roomsEvaluated: digests.length,
    roomsWithAlerts: actionable.length,
    digestsSent,
    pushDelivered: totalPushDelivered,
    digests: actionable.map((d) => ({
      roomKey: d.roomKey,
      gradeLevel: d.gradeLevel,
      room: d.room,
      totalStudentsCount: d.totalStudentsCount,
      missingCheckinCount: d.missingCheckinCount,
      infirmaryRestingCount: d.infirmaryRestingCount,
      missingCheckoutCount: d.missingCheckoutCount,
      activePickupPassesCount: d.activePickupPassesCount,
      examRiskCount: d.examRiskCount,
      academicRiskCount: d.academicRiskCount,
      totalAlertsCount: d.totalAlertsCount,
      summaryTitleTh: d.summaryTitleTh,
      summaryBodyTh: d.summaryBodyTh,
      homeroomTeacherNames: d.homeroomTeachers.map((t) => t.fullNameTh || t.fullNameEn),
    })),
  };
}

export const scheduledHomeroomDigestTick: ScheduledSchoolTickHandler = async ({
  admin,
  getEnv,
  schoolId,
  flags,
  todayBangkok,
  nowMinutes,
}) => {
  const policy = normalizeAttendanceAlertPolicy(flags);
  if (!policy.homeroomDigestEnabled || !policy.autoSendHomeroomDigest) return;
  const targetMinutes = parseAttendanceTimeMinutes(policy.homeroomDigestTime);
  if (targetMinutes === null || nowMinutes < targetMinutes) return;
  if (!isSchoolInstructionalDay(todayBangkok).instructional) return;

  const result = await runHomeroomDigestForSchool(admin, getEnv, schoolId, {
    dryRun: false,
    dedupeDaily: true,
  });
  if (result.digestsSent > 0) {
    logStructured('info', 'scheduled_homeroom_digest_sent', {
      meta: { schoolId, digestsSent: result.digestsSent, pushDelivered: result.pushDelivered },
    });
  }
};

export function createCareExtensionRouter(getEnv: EnvReader) {
  const router = Router();
  router.use(express.json({ limit: '64kb' }));

  // 1. List Parent Pickup Passes (staff sees school passes; parent sees linked children only)
  router.get('/pickup-passes', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      const requestedSchoolId = typeof req.query.schoolId === 'string' ? req.query.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({ error: 'CROSS_SCHOOL_FORBIDDEN', message: 'ไม่สามารถเข้าถึงข้อมูลข้ามโรงเรียนได้' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.parentPickupPassEnabled) {
        return res.json({ ok: true, disabledByAdmin: true, passes: [] });
      }

      let passes = await listSchoolPickupPasses(auth.admin, targetSchoolId);
      if (auth.actor.effectiveRole === 'parent' || auth.actor.effectiveRole === 'student') {
        const allowedStudents =
          auth.actor.effectiveRole === 'parent'
            ? await resolveAccessibleStudentIdsForParent(
                auth.admin,
                targetSchoolId,
                auth.actor.id,
                auth.actor.studentId,
              )
            : new Set(auth.actor.studentId ? [auth.actor.studentId] : []);
        passes = passes.filter((p) => allowedStudents.has(p.studentId));
      }

      return res.json({ ok: true, passes });
    } catch (err) {
      return res.status(500).json({
        error: 'PICKUP_PASS_LIST_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถโหลดรายการบัตรรับตัวได้',
      });
    }
  });

  // 2. Create Parent Pickup Pass (Parent for linked child, or Staff for school student)
  router.post('/pickup-passes', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher', 'parent'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'ไม่มีสิทธิ์สร้างบัตรรับตัวนักเรียน' });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }
      if (
        requestedSchoolId &&
        auth.actor.effectiveRole !== 'super_admin' &&
        requestedSchoolId !== auth.actor.schoolId
      ) {
        return res.status(403).json({ error: 'CROSS_SCHOOL_FORBIDDEN', message: 'ไม่สามารถสร้างรายการข้ามโรงเรียนได้' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.parentPickupPassEnabled) {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: 'ผู้ดูแลระบบโรงเรียนปิดการใช้งานบัตรรับตัวนักเรียน (Parent Pickup Pass) อยู่',
        });
      }

      const rate = await consumeDistributedRateLimit(
        getEnv,
        'pickup-pass-create',
        `${targetSchoolId}:${auth.actor.id}`,
        20,
        10 * 60 * 1000,
      );
      if (!rate.allowed) {
        return res.status(429).json({ error: 'RATE_LIMITED', message: 'สร้างบัตรรับตัวบ่อยเกินไป กรุณารอสักครู่' });
      }

      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      const delegateName = typeof body.delegateName === 'string' ? body.delegateName.trim().slice(0, 120) : '';
      const delegateRelation = typeof body.delegateRelation === 'string' ? body.delegateRelation.trim().slice(0, 60) : '';
      const delegatePhone = typeof body.delegatePhone === 'string' ? body.delegatePhone.trim().slice(0, 40) : '';
      const reason = typeof body.reason === 'string' ? body.reason.trim().slice(0, 240) : '';
      const pickupType =
        body.pickupType === 'early_dismissal' || body.pickupType === 'infirmary_pickup'
          ? body.pickupType
          : 'regular_delegate';

      if (!studentId || !delegateName) {
        return res.status(400).json({ error: 'INVALID_INPUT', message: 'กรุณาระบุนักเรียนและชื่อผู้มารับตัว' });
      }

      if (auth.actor.effectiveRole === 'parent') {
        const allowedStudents = await resolveAccessibleStudentIdsForParent(
          auth.admin,
          targetSchoolId,
          auth.actor.id,
          auth.actor.studentId,
        );
        if (!allowedStudents.has(studentId)) {
          return res.status(403).json({ error: 'STUDENT_NOT_LINKED', message: 'ไม่พบสิทธิ์ผู้ปกครองสำหรับนักเรียนคนนี้' });
        }
      }

      const { data: studentRow } = await auth.admin
        .from('students')
        .select('id, student_id_number, first_name_th, last_name_th, grade_level, room')
        .eq('school_id', targetSchoolId)
        .eq('id', studentId)
        .maybeSingle();

      if (!studentRow) {
        return res.status(404).json({ error: 'STUDENT_NOT_FOUND', message: 'ไม่พบข้อมูลนักเรียนในโรงเรียน' });
      }

      const { dateStr: todayBangkok } = getBangkokClockParts();
      const pickupDate =
        typeof body.pickupDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.pickupDate.trim())
          ? body.pickupDate.trim()
          : todayBangkok;
      const validUntil = new Date(`${pickupDate}T18:30:00+07:00`).toISOString();
      const id = `pkp-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      const passCode = generatePickupPassCode(6);
      const studentName =
        `${String(studentRow.first_name_th || '')} ${String(studentRow.last_name_th || '')}`.trim() ||
        String(studentRow.student_id_number || studentId);
      const gradeRoom = `${String(studentRow.grade_level || '')}/${String(studentRow.room || '')}`;
      const createdAt = new Date().toISOString();

      const newPass: ParentPickupPass = {
        id,
        schoolId: targetSchoolId,
        studentId,
        studentIdNumber: String(studentRow.student_id_number || ''),
        studentName,
        gradeRoom,
        passCode,
        pickupType,
        delegateName,
        delegateRelation,
        delegatePhone,
        reason: reason || undefined,
        pickupDate,
        validUntil,
        status: 'active',
        createdByUserId: auth.actor.id,
        createdByName: auth.actor.fullName,
        createdAt,
      };

      const { error: insertError } = await auth.admin.from('school_pickup_passes').insert({
        id: newPass.id,
        school_id: newPass.schoolId,
        student_id: newPass.studentId,
        student_id_number: newPass.studentIdNumber || null,
        student_name: newPass.studentName,
        grade_room: newPass.gradeRoom,
        pass_code: newPass.passCode,
        pickup_type: newPass.pickupType,
        delegate_name: newPass.delegateName,
        delegate_relation: newPass.delegateRelation,
        delegate_phone: newPass.delegatePhone,
        reason: newPass.reason || '',
        pickup_date: newPass.pickupDate,
        valid_until: newPass.validUntil,
        status: newPass.status,
        created_by_user_id: auth.actor.id,
        created_by_name: newPass.createdByName,
        created_at: newPass.createdAt,
        updated_at: newPass.createdAt,
      });

      if (insertError) {
        if (isMissingTableOrColumnError(insertError)) {
          getFallbackPassMap(targetSchoolId).set(newPass.id, newPass);
        } else {
          throw new Error(insertError.message);
        }
      }

      await notifySchoolStaffAbsenceSummary({
        admin: auth.admin,
        getEnv,
        schoolId: targetSchoolId,
        categoryKey: `pickup_pass_new:${newPass.id}`,
        title: `🪪 ผู้ปกครองออกบัตรรับตัว: ${newPass.studentName}`,
        body: `ผู้รับตัว: ${newPass.delegateName}${newPass.delegateRelation ? ` (${newPass.delegateRelation})` : ''} • รหัสรับตัว ${newPass.passCode}`,
        dedupeDaily: false,
        sendEmailFallback: false,
      }).catch(() => {});

      return res.json({ ok: true, pass: newPass });
    } catch (err) {
      return res.status(500).json({
        error: 'PICKUP_PASS_CREATE_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถสร้างบัตรรับตัวได้',
      });
    }
  });

  // 3. Verify Parent Pickup Pass at Gate or Infirmary (Staff only)
  router.post('/pickup-passes/verify', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'STAFF_REQUIRED', message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ยืนยันบัตรรับตัวได้' });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.parentPickupPassEnabled) {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: 'ผู้ดูแลระบบโรงเรียนปิดการใช้งานบัตรรับตัวนักเรียนอยู่',
        });
      }

      const rawScan = typeof body.scanCode === 'string' ? body.scanCode : typeof body.passCode === 'string' ? body.passCode : '';
      const parsed = parsePickupPassScanInput(rawScan);
      const passIdInput = typeof body.passId === 'string' ? body.passId.trim() : parsed.passId;
      const passCodeInput = parsed.passCode;
      const verifiedLocation =
        body.location === 'infirmary' || body.location === 'homeroom' ? body.location : 'gate';
      const verificationNote = typeof body.note === 'string' ? body.note.trim().slice(0, 200) : '';

      if (!passIdInput && !passCodeInput) {
        return res.status(400).json({ error: 'PASS_CODE_REQUIRED', message: 'กรุณาระบุรหัสบัตรรับตัวหรือสแกน QR' });
      }

      const passes = await listSchoolPickupPasses(auth.admin, targetSchoolId);
      const matched = passes.find((p) => {
        if (passIdInput && p.id === passIdInput) {
          return !passCodeInput || p.passCode.toUpperCase() === passCodeInput;
        }
        return passCodeInput && p.passCode.toUpperCase() === passCodeInput && p.status === 'active';
      });

      if (!matched) {
        return res.status(404).json({ error: 'PASS_NOT_FOUND', message: 'ไม่พบบัตรรับตัวหรือรหัสไม่ถูกต้อง' });
      }
      if (matched.status !== 'active') {
        return res.status(409).json({
          error: 'PASS_NOT_ACTIVE',
          message:
            matched.status === 'verified'
              ? `บัตรรับตัวนี้ถูกยืนยันรับตัวไปแล้วเมื่อ ${matched.verifiedAt || ''}`
              : 'บัตรรับตัวนี้ถูกยกเลิกหรือหมดอายุแล้ว',
        });
      }

      const verifiedAt = new Date().toISOString();
      const { dateStr: todayBangkok, minutes: nowMinutes } = getBangkokClockParts();
      const hh = String(Math.floor(nowMinutes / 60)).padStart(2, '0');
      const mm = String(nowMinutes % 60).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;

      const updatedPass: ParentPickupPass = {
        ...matched,
        status: 'verified',
        verifiedAt,
        verifiedByUserId: auth.actor.id,
        verifiedByName: auth.actor.fullName,
        verifiedLocation,
        verificationNote: verificationNote || undefined,
      };

      const { error: updateErr } = await auth.admin
        .from('school_pickup_passes')
        .update({
          status: 'verified',
          verified_at: verifiedAt,
          verified_by_user_id: auth.actor.id,
          verified_by_name: auth.actor.fullName,
          verified_location: verifiedLocation,
          verification_note: verificationNote || null,
          updated_at: verifiedAt,
        })
        .eq('school_id', targetSchoolId)
        .eq('id', matched.id);

      if (updateErr) {
        if (isMissingTableOrColumnError(updateErr)) {
          getFallbackPassMap(targetSchoolId).set(matched.id, updatedPass);
        } else {
          throw new Error(updateErr.message);
        }
      }

      // Record check_out attendance if requested (default true)
      if (body.recordCheckout !== false) {
        await auth.admin.from('attendance').insert({
          id: `att-pkp-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
          school_id: targetSchoolId,
          student_id: matched.studentId,
          user_name: matched.studentName,
          date: todayBangkok,
          time: timeStr,
          status: 'present',
          record_type: 'check_out',
          checkin_method: 'qr_scanner',
          remarks: `รับตัวกลับบ้านโดย ${matched.delegateName} (${matched.delegateRelation || 'ผู้ปกครอง'}) · รหัส ${matched.passCode}`,
        }).then(() => undefined, () => undefined);
      }

      // Notify parents privately
      const parentItems: RecordedAbsenceAlertItem[] = [
        {
          studentId: matched.studentId,
          eventId: `pickup_verified:${matched.id}`,
          date: todayBangkok,
          title: `✅ ยืนยันส่งมอบตัวนักเรียนแล้ว: ${matched.studentName}`,
          body: `${matched.delegateName}${matched.delegateRelation ? ` (${matched.delegateRelation})` : ''} รับตัวนักเรียนเรียบร้อยเวลา ${timeStr} น. โดย ${auth.actor.fullName} (รหัสบัตร ${matched.passCode})`,
        },
      ];
      const notifyRes = await deliverPrivateParentAbsenceNotifications({
        admin: auth.admin,
        getEnv,
        schoolId: targetSchoolId,
        items: parentItems,
      }).catch(() => ({ storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 }));

      return res.json({ ok: true, pass: updatedPass, checkOutRecorded: body.recordCheckout !== false, ...notifyRes });
    } catch (err) {
      return res.status(500).json({
        error: 'PICKUP_PASS_VERIFY_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถยืนยันบัตรรับตัวได้',
      });
    }
  });

  // 4. Cancel Parent Pickup Pass
  router.post('/pickup-passes/cancel', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      const body = (req.body || {}) as Record<string, unknown>;
      const passId = typeof body.passId === 'string' ? body.passId.trim() : '';
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId || !passId) {
        return res.status(400).json({ error: 'INVALID_INPUT', message: 'กรุณาระบุรหัสบัตรรับตัว' });
      }

      const passes = await listSchoolPickupPasses(auth.admin, targetSchoolId);
      const matched = passes.find((p) => p.id === passId);
      if (!matched) {
        return res.status(404).json({ error: 'PASS_NOT_FOUND', message: 'ไม่พบบัตรรับตัว' });
      }

      if (auth.actor.effectiveRole === 'parent') {
        const allowed = await resolveAccessibleStudentIdsForParent(
          auth.admin,
          targetSchoolId,
          auth.actor.id,
          auth.actor.studentId,
        );
        if (!allowed.has(matched.studentId)) {
          return res.status(403).json({ error: 'FORBIDDEN', message: 'ไม่มีสิทธิ์ยกเลิกบัตรรับตัวนี้' });
        }
      } else if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'FORBIDDEN', message: 'ไม่มีสิทธิ์ยกเลิกบัตรรับตัว' });
      }

      const updated: ParentPickupPass = { ...matched, status: 'cancelled' };
      const { error: updErr } = await auth.admin
        .from('school_pickup_passes')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq('school_id', targetSchoolId)
        .eq('id', passId);

      if (updErr) {
        if (isMissingTableOrColumnError(updErr)) {
          getFallbackPassMap(targetSchoolId).set(passId, updated);
        } else {
          throw new Error(updErr.message);
        }
      }
      return res.json({ ok: true, pass: updated });
    } catch (err) {
      return res.status(500).json({
        error: 'PICKUP_PASS_CANCEL_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถยกเลิกบัตรรับตัวได้',
      });
    }
  });

  // 5. List MS Remediation Logs
  router.get('/remediations', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      const requestedSchoolId = typeof req.query.schoolId === 'string' ? req.query.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.msRemediationEnabled) {
        return res.json({ ok: true, disabledByAdmin: true, remediations: [] });
      }

      let logs = await listSchoolRemediations(auth.admin, targetSchoolId);
      if (auth.actor.effectiveRole === 'parent' || auth.actor.effectiveRole === 'student') {
        const allowed =
          auth.actor.effectiveRole === 'parent'
            ? await resolveAccessibleStudentIdsForParent(
                auth.admin,
                targetSchoolId,
                auth.actor.id,
                auth.actor.studentId,
              )
            : new Set(auth.actor.studentId ? [auth.actor.studentId] : []);
        logs = logs.filter((l) => allowed.has(l.studentId));
      }

      return res.json({ ok: true, remediations: logs });
    } catch (err) {
      return res.status(500).json({
        error: 'REMEDIATION_LIST_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลการซ่อมเสริม มส. ได้',
      });
    }
  });

  // 6. Create MS Remediation Log (Staff only)
  router.post('/remediations', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'STAFF_REQUIRED', message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่บันทึกชั่วโมงซ่อมเสริม มส. ได้' });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.msRemediationEnabled) {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: 'ผู้ดูแลระบบโรงเรียนปิดการใช้งานระบบซ่อมเสริมแก้ มส. อยู่',
        });
      }

      const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';
      const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
      const courseCode = typeof body.courseCode === 'string' ? body.courseCode.trim() : '';
      const courseTitleTh = typeof body.courseTitleTh === 'string' ? body.courseTitleTh.trim() : '';
      const activityTitle = typeof body.activityTitle === 'string' ? body.activityTitle.trim().slice(0, 200) : '';
      const notes = typeof body.notes === 'string' ? body.notes.trim().slice(0, 400) : '';
      const creditedHours = Math.min(100, Math.max(1, Math.round(Number(body.creditedHours) || 0)));
      const remediationType =
        body.remediationType === 'assignment_credit' || body.remediationType === 'medical_waiver'
          ? body.remediationType
          : 'makeup_class';
      const { dateStr: todayBangkok } = getBangkokClockParts();
      const completedDate =
        typeof body.completedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.completedDate.trim())
          ? body.completedDate.trim()
          : todayBangkok;

      if (!studentId || !courseId || !activityTitle || !creditedHours) {
        return res.status(400).json({ error: 'INVALID_INPUT', message: 'กรุณากรอกข้อมูลนักเรียน รายวิชา กิจกรรม และจำนวนชั่วโมงให้ครบ' });
      }

      const createdAt = new Date().toISOString();
      const newLog: ExamRemediationLog = {
        id: `rem-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
        schoolId: targetSchoolId,
        studentId,
        courseId,
        courseCode: courseCode || undefined,
        courseTitleTh: courseTitleTh || undefined,
        remediationType,
        creditedHours,
        activityTitle,
        notes: notes || undefined,
        completedDate,
        status: 'approved',
        recordedByUserId: auth.actor.id,
        recordedByName: auth.actor.fullName,
        approvedByName: auth.actor.fullName,
        createdAt,
      };

      const { error: insertError } = await auth.admin.from('exam_remediation_logs').insert({
        id: newLog.id,
        school_id: newLog.schoolId,
        student_id: newLog.studentId,
        course_id: newLog.courseId,
        course_code: newLog.courseCode || '',
        course_title_th: newLog.courseTitleTh || '',
        remediation_type: newLog.remediationType,
        credited_hours: newLog.creditedHours,
        activity_title: newLog.activityTitle,
        notes: newLog.notes || '',
        completed_date: newLog.completedDate,
        status: newLog.status,
        recorded_by_user_id: auth.actor.id,
        recorded_by_name: newLog.recordedByName,
        approved_by_name: newLog.approvedByName || '',
        created_at: newLog.createdAt,
        updated_at: newLog.createdAt,
      });

      if (insertError) {
        if (isMissingTableOrColumnError(insertError)) {
          getFallbackRemediationMap(targetSchoolId).set(newLog.id, newLog);
        } else {
          throw new Error(insertError.message);
        }
      }

      if (schoolInfo.policy.autoNotifyParentOnRemediation) {
        await deliverPrivateParentAbsenceNotifications({
          admin: auth.admin,
          getEnv,
          schoolId: targetSchoolId,
          items: [
            {
              studentId,
              eventId: `ms_remediation:${newLog.id}`,
              date: completedDate,
              title: `📚 บันทึกชั่วโมงซ่อมเสริมแก้ มส. (+${creditedHours} ชม.)`,
              body: `วิชา ${courseCode ? `${courseCode} ` : ''}${courseTitleTh || courseId}: "${activityTitle}" • ชดเชยแล้ว ${creditedHours} ชั่วโมง โดย ${auth.actor.fullName}`,
            },
          ],
        }).catch(() => {});
      }

      return res.json({ ok: true, remediation: newLog });
    } catch (err) {
      return res.status(500).json({
        error: 'REMEDIATION_CREATE_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถบันทึกข้อมูลซ่อมเสริมได้',
      });
    }
  });

  // 7. Dispatch Academic Risk ("เสี่ยงติด ร / งานค้าง / คะแนนเก็บไม่ครบ") alerts
  router.post('/academic-risk/notify', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'STAFF_REQUIRED', message: 'เฉพาะครูหรือผู้ดูแลระบบเท่านั้นที่ส่งแจ้งเตือนเสี่ยงติด ร ได้' });
      }

      const body = (req.body || {}) as {
        schoolId?: unknown;
        parentItems?: unknown;
        staffSummary?: { categoryKey?: unknown; title?: unknown; body?: unknown; dedupeDaily?: unknown };
      };

      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const schoolInfo = await resolveSchoolPolicy(auth.admin, targetSchoolId);
      if (!schoolInfo?.policy.academicRiskWarningEnabled) {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: 'ผู้ดูแลระบบโรงเรียนปิดการใช้งานระบบเฝ้าระวังเสี่ยงติด ร อยู่',
        });
      }

      const rawParentItems = Array.isArray(body.parentItems) ? body.parentItems : [];
      const sanitizedItems: RecordedAbsenceAlertItem[] = rawParentItems
        .slice(0, 120)
        .filter((e): e is Record<string, unknown> => Boolean(e && typeof e === 'object'))
        .map((e) => ({
          studentId: typeof e.studentId === 'string' ? e.studentId.trim() : '',
          eventId: typeof e.eventId === 'string' ? e.eventId.trim() : '',
          date: typeof e.date === 'string' ? e.date.trim() : undefined,
          title: typeof e.title === 'string' ? e.title.trim() : '',
          body: typeof e.body === 'string' ? e.body.trim() : '',
        }))
        .filter((item) => item.studentId && item.eventId && item.title && item.body);

      const parentRes = sanitizedItems.length > 0
        ? await deliverPrivateParentAbsenceNotifications({
            admin: auth.admin,
            getEnv,
            schoolId: targetSchoolId,
            items: sanitizedItems,
          })
        : { storedCount: 0, pushDelivered: 0, emailSent: 0, emailFailed: 0 };

      let staffRes = { sent: false, pushDelivered: 0, emailSent: 0 };
      if (
        body.staffSummary &&
        typeof body.staffSummary.title === 'string' &&
        typeof body.staffSummary.body === 'string' &&
        body.staffSummary.title.trim() &&
        body.staffSummary.body.trim()
      ) {
        const { dateStr } = getBangkokClockParts();
        staffRes = await notifySchoolStaffAbsenceSummary({
          admin: auth.admin,
          getEnv,
          schoolId: targetSchoolId,
          categoryKey:
            typeof body.staffSummary.categoryKey === 'string' && body.staffSummary.categoryKey.trim()
              ? body.staffSummary.categoryKey.trim().slice(0, 80)
              : `academic_risk:${dateStr}`,
          title: body.staffSummary.title.trim().slice(0, 120),
          body: body.staffSummary.body.trim().slice(0, 480),
          dedupeDaily: body.staffSummary.dedupeDaily !== false,
        });
      }

      return res.json({
        ok: true,
        ...parentRes,
        staffNotified: staffRes.sent,
        staffPushDelivered: staffRes.pushDelivered,
        staffEmailSent: staffRes.emailSent,
      });
    } catch (err) {
      return res.status(500).json({
        error: 'ACADEMIC_RISK_NOTIFY_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถส่งแจ้งเตือนเสี่ยงติด ร ได้',
      });
    }
  });

  // 8. Run or Preview Homeroom Daily Digest
  router.post('/homeroom-digest/run', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateAbsenceActor(req, res, getEnv);
      if (!auth) return;

      if (!['admin', 'super_admin', 'teacher'].includes(auth.actor.effectiveRole)) {
        return res.status(403).json({ error: 'STAFF_REQUIRED', message: 'เฉพาะครูประจำชั้นหรือผู้ดูแลระบบเท่านั้น' });
      }

      const body = (req.body || {}) as Record<string, unknown>;
      const requestedSchoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
      const targetSchoolId =
        auth.actor.effectiveRole === 'super_admin' && requestedSchoolId
          ? requestedSchoolId
          : auth.actor.schoolId;

      if (!targetSchoolId) {
        return res.status(400).json({ error: 'SCHOOL_REQUIRED', message: 'ไม่พบรหัสโรงเรียน' });
      }

      const result = await runHomeroomDigestForSchool(auth.admin, getEnv, targetSchoolId, {
        dryRun: body.dryRun === true,
        dedupeDaily: body.dryRun === true ? true : body.dedupeDaily !== false,
        targetRoomKey: typeof body.targetRoomKey === 'string' ? body.targetRoomKey.trim() : undefined,
      });

      if (result.skippedReason === 'disabled_by_admin') {
        return res.status(403).json({
          error: 'FEATURE_DISABLED',
          message: 'ผู้ดูแลระบบโรงเรียนปิดการใช้งานสรุปแจ้งเตือนประจำวันสำหรับครูประจำชั้นอยู่',
        });
      }

      return res.json({ ok: true, ...result });
    } catch (err) {
      return res.status(500).json({
        error: 'HOMEROOM_DIGEST_FAILED',
        message: err instanceof Error ? err.message : 'ไม่สามารถสร้างสรุปแจ้งเตือนประจำวันสำหรับครูประจำชั้นได้',
      });
    }
  });

  return router;
}
