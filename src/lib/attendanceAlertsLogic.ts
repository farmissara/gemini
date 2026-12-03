import type {
  AttendanceRecord,
  InfirmaryVisit,
  LeaveRequest,
  SchoolFeatureFlags,
  Student,
  SystemConfig,
} from '../types.ts';
import { getHolidayForDate, isWeekendDate, type ThaiHoliday } from './thaiHolidays.ts';
import { parseAttendanceTimeMinutes } from './selfieCleanupLogic.ts';

export const DEFAULT_SCHOOL_START_TIME = '08:00';
export const DEFAULT_LATE_CUTOFF_TIME = '08:30';
export const DEFAULT_ABSENCE_CUTOFF_TIME = '09:00';
export const DEFAULT_CHECKOUT_START_TIME = '15:30';
export const DEFAULT_ABSENCE_GRACE_MINUTES = 20;
export const DEFAULT_CHECKOUT_GRACE_MINUTES = 30;
export const MIN_ABSENCE_GRACE_MINUTES = 0;
export const MAX_ABSENCE_GRACE_MINUTES = 240;
export const DEFAULT_CONSECUTIVE_ABSENCE_DAYS = 2;
export const MIN_CONSECUTIVE_ABSENCE_DAYS = 2;
export const MAX_CONSECUTIVE_ABSENCE_DAYS = 15;
export const DEFAULT_EXAM_WARNING_THRESHOLD_PERCENT = 85;
export const MIN_EXAM_WARNING_THRESHOLD_PERCENT = 80;
export const MAX_EXAM_WARNING_THRESHOLD_PERCENT = 95;
export const DEFAULT_ACADEMIC_RISK_MISSING_THRESHOLD = 2;
export const MIN_ACADEMIC_RISK_MISSING_THRESHOLD = 1;
export const MAX_ACADEMIC_RISK_MISSING_THRESHOLD = 10;
export const DEFAULT_ACADEMIC_RISK_MIN_SCORE_PERCENT = 50;
export const MIN_ACADEMIC_RISK_MIN_SCORE_PERCENT = 30;
export const MAX_ACADEMIC_RISK_MIN_SCORE_PERCENT = 75;
export const DEFAULT_HOMEROOM_DIGEST_TIME = '09:15';

export interface AttendanceAlertPolicy {
  schoolStartTime: string;
  lateCutoffTime: string;
  absenceCutoffTime: string;
  checkoutStartTime: string;
  absenceAlertGraceMinutes: number;
  autoNotifyParentOnAbsent: boolean;
  autoNotifyMissingCheckinAfterCutoff: boolean;
  autoNotifyParentsMissingCheckin: boolean;
  consecutiveAbsenceAlertDays: number;
  safeCheckoutAlertEnabled: boolean;
  autoNotifyParentOnCheckout: boolean;
  checkoutAlertGraceMinutes: number;
  examEligibilityWarningThresholdPercent: number;
  autoNotifyExamEligibilityRisk: boolean;
  parentPickupPassEnabled: boolean;
  requirePickupPassForEarlyExit: boolean;
  msRemediationEnabled: boolean;
  autoNotifyParentOnRemediation: boolean;
  academicRiskWarningEnabled: boolean;
  academicRiskMissingAssignmentsThreshold: number;
  academicRiskMinScorePercent: number;
  autoNotifyAcademicRisk: boolean;
  homeroomDigestEnabled: boolean;
  homeroomDigestTime: string;
  autoSendHomeroomDigest: boolean;
}

export function normalizeCutoffTime(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallback;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return fallback;
  }
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function normalizeAbsenceGraceMinutes(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_ABSENCE_GRACE_MINUTES;
  return Math.min(MAX_ABSENCE_GRACE_MINUTES, Math.max(MIN_ABSENCE_GRACE_MINUTES, Math.round(num)));
}

export function normalizeConsecutiveAbsenceDays(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_CONSECUTIVE_ABSENCE_DAYS;
  return Math.min(MAX_CONSECUTIVE_ABSENCE_DAYS, Math.max(MIN_CONSECUTIVE_ABSENCE_DAYS, Math.round(num)));
}

export function normalizeCheckoutGraceMinutes(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_CHECKOUT_GRACE_MINUTES;
  return Math.min(MAX_ABSENCE_GRACE_MINUTES, Math.max(MIN_ABSENCE_GRACE_MINUTES, Math.round(num)));
}

export function normalizeExamWarningThresholdPercent(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_EXAM_WARNING_THRESHOLD_PERCENT;
  return Math.min(
    MAX_EXAM_WARNING_THRESHOLD_PERCENT,
    Math.max(MIN_EXAM_WARNING_THRESHOLD_PERCENT, Math.round(num)),
  );
}

export function normalizeAcademicRiskMissingThreshold(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_ACADEMIC_RISK_MISSING_THRESHOLD;
  return Math.min(
    MAX_ACADEMIC_RISK_MISSING_THRESHOLD,
    Math.max(MIN_ACADEMIC_RISK_MISSING_THRESHOLD, Math.round(num)),
  );
}

export function normalizeAcademicRiskMinScorePercent(value: unknown): number {
  const num =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value.trim())
        : NaN;
  if (!Number.isFinite(num)) return DEFAULT_ACADEMIC_RISK_MIN_SCORE_PERCENT;
  return Math.min(
    MAX_ACADEMIC_RISK_MIN_SCORE_PERCENT,
    Math.max(MIN_ACADEMIC_RISK_MIN_SCORE_PERCENT, Math.round(num)),
  );
}

export function normalizeAttendanceAlertPolicy(
  flags?: Partial<SchoolFeatureFlags> | Record<string, unknown> | null,
  configFallback?: Partial<SystemConfig> | null,
): AttendanceAlertPolicy {
  const raw = (flags || {}) as Partial<SchoolFeatureFlags>;
  return {
    schoolStartTime: normalizeCutoffTime(
      raw.schoolStartTime ?? configFallback?.schoolStartTime,
      DEFAULT_SCHOOL_START_TIME,
    ),
    lateCutoffTime: normalizeCutoffTime(
      raw.lateCutoffTime ?? configFallback?.lateCutoffTime,
      DEFAULT_LATE_CUTOFF_TIME,
    ),
    absenceCutoffTime: normalizeCutoffTime(
      raw.absenceCutoffTime ?? configFallback?.absenceCutoffTime,
      DEFAULT_ABSENCE_CUTOFF_TIME,
    ),
    checkoutStartTime: normalizeCutoffTime(
      raw.checkoutStartTime ?? configFallback?.checkoutStartTime,
      DEFAULT_CHECKOUT_START_TIME,
    ),
    absenceAlertGraceMinutes: normalizeAbsenceGraceMinutes(raw.absenceAlertGraceMinutes),
    autoNotifyParentOnAbsent: raw.autoNotifyParentOnAbsent !== false,
    autoNotifyMissingCheckinAfterCutoff: raw.autoNotifyMissingCheckinAfterCutoff !== false,
    autoNotifyParentsMissingCheckin: raw.autoNotifyParentsMissingCheckin !== false,
    consecutiveAbsenceAlertDays: normalizeConsecutiveAbsenceDays(raw.consecutiveAbsenceAlertDays),
    safeCheckoutAlertEnabled: raw.safeCheckoutAlertEnabled !== false,
    autoNotifyParentOnCheckout: raw.autoNotifyParentOnCheckout !== false,
    checkoutAlertGraceMinutes: normalizeCheckoutGraceMinutes(raw.checkoutAlertGraceMinutes),
    examEligibilityWarningThresholdPercent: normalizeExamWarningThresholdPercent(
      raw.examEligibilityWarningThresholdPercent,
    ),
    autoNotifyExamEligibilityRisk: raw.autoNotifyExamEligibilityRisk !== false,
    parentPickupPassEnabled: raw.parentPickupPassEnabled !== false,
    requirePickupPassForEarlyExit: raw.requirePickupPassForEarlyExit === true,
    msRemediationEnabled: raw.msRemediationEnabled !== false,
    autoNotifyParentOnRemediation: raw.autoNotifyParentOnRemediation !== false,
    academicRiskWarningEnabled: raw.academicRiskWarningEnabled !== false,
    academicRiskMissingAssignmentsThreshold: normalizeAcademicRiskMissingThreshold(
      raw.academicRiskMissingAssignmentsThreshold,
    ),
    academicRiskMinScorePercent: normalizeAcademicRiskMinScorePercent(raw.academicRiskMinScorePercent),
    autoNotifyAcademicRisk: raw.autoNotifyAcademicRisk !== false,
    homeroomDigestEnabled: raw.homeroomDigestEnabled !== false,
    homeroomDigestTime: normalizeCutoffTime(raw.homeroomDigestTime, DEFAULT_HOMEROOM_DIGEST_TIME),
    autoSendHomeroomDigest: raw.autoSendHomeroomDigest !== false,
  };
}

export function isRealEmailAddress(email?: string | null): boolean {
  if (typeof email !== 'string') return false;
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) return false;
  if (trimmed.endsWith('.invalid') || trimmed.endsWith('@accounts.eduverse.invalid')) {
    return false;
  }
  return true;
}

export function shiftIsoDate(dateStr: string, deltaDays: number): string {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() + deltaDays);
  const y = String(dt.getUTCFullYear()).padStart(4, '0');
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isSchoolInstructionalDay(
  dateStr: string,
  schoolId?: string,
  customHolidays: ThaiHoliday[] = [],
): { instructional: boolean; reason?: 'weekend' | 'holiday'; holidayNameTh?: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { instructional: false, reason: 'holiday' };
  }
  if (isWeekendDate(dateStr)) {
    return { instructional: false, reason: 'weekend', holidayNameTh: 'วันหยุดสุดสัปดาห์ (เสาร์-อาทิตย์)' };
  }
  const customMatch = customHolidays.find((h) => h.date === dateStr && h.isSchoolDayOff !== false);
  if (customMatch) {
    return { instructional: false, reason: 'holiday', holidayNameTh: customMatch.nameTh };
  }
  const official = getHolidayForDate(dateStr, schoolId);
  if (official && official.isSchoolDayOff !== false) {
    return { instructional: false, reason: 'holiday', holidayNameTh: official.nameTh };
  }
  return { instructional: true };
}

export function hasPassedCutoffWithGrace(
  nowMinutes: number,
  absenceCutoffTime: string,
  graceMinutes: number = DEFAULT_ABSENCE_GRACE_MINUTES,
): boolean {
  const cutoffMinutes = parseAttendanceTimeMinutes(absenceCutoffTime);
  if (cutoffMinutes === null) return false;
  return nowMinutes >= cutoffMinutes + normalizeAbsenceGraceMinutes(graceMinutes);
}

function studentMatchesLeaveRequest(
  student: Pick<Student, 'id' | 'studentIdNumber' | 'firstNameTh' | 'lastNameTh'>,
  req: Pick<LeaveRequest, 'userId' | 'userName'>,
): boolean {
  if (req.userId === student.id) return true;
  if (student.studentIdNumber && req.userId === student.studentIdNumber) return true;
  const fullName = `${student.firstNameTh || ''} ${student.lastNameTh || ''}`.trim().toLowerCase();
  const reqName = (req.userName || '').trim().toLowerCase();
  return Boolean(fullName && reqName && fullName === reqName);
}

export function hasApprovedLeaveForDate(
  student: Pick<Student, 'id' | 'studentIdNumber' | 'firstNameTh' | 'lastNameTh'>,
  leaveRequests: LeaveRequest[],
  dateStr: string,
  periodNumber?: number,
): boolean {
  return leaveRequests.some((req) => {
    if (req.userRole !== 'student' || req.status !== 'approved') return false;
    if (!req.startDate || !req.endDate) return false;
    if (req.startDate > dateStr || req.endDate < dateStr) return false;
    if (!studentMatchesLeaveRequest(student, req)) return false;

    if (periodNumber !== undefined) {
      if (req.leaveScope === 'period_hourly') {
        return req.periodNumber === periodNumber;
      }
      return true;
    }

    return req.leaveScope !== 'period_hourly';
  });
}

function buildStudentMatchKeySet(student: Pick<Student, 'id' | 'studentIdNumber'>): Set<string> {
  const keys = new Set<string>([student.id]);
  if (student.studentIdNumber) keys.add(student.studentIdNumber);
  return keys;
}

export function selectMissingCheckinStudents(params: {
  students: Student[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  dateStr: string;
}): Student[] {
  const { students, attendance, leaveRequests, dateStr } = params;
  const recordedIds = new Set<string>();

  for (const rec of attendance) {
    if (rec.date !== dateStr) continue;
    if (rec.recordType === 'check_out') continue;
    if (rec.studentId) recordedIds.add(rec.studentId);
  }

  return students.filter((student) => {
    if (student.status && student.status !== 'active') return false;
    const keys = buildStudentMatchKeySet(student);
    for (const k of keys) {
      if (recordedIds.has(k)) return false;
    }
    if (hasApprovedLeaveForDate(student, leaveRequests, dateStr)) {
      return false;
    }
    return true;
  });
}

export function hasPassedCheckoutCutoffWithGrace(
  nowMinutes: number,
  checkoutStartTime: string,
  graceMinutes: number = DEFAULT_CHECKOUT_GRACE_MINUTES,
): boolean {
  const checkoutMinutes = parseAttendanceTimeMinutes(checkoutStartTime);
  if (checkoutMinutes === null) return false;
  return nowMinutes >= checkoutMinutes + normalizeCheckoutGraceMinutes(graceMinutes);
}

export interface MissingCheckoutStudentItem {
  student: Student;
  checkInRecord?: AttendanceRecord;
  checkInTime?: string;
  infirmaryVisit?: InfirmaryVisit;
  hasApprovedLeave: boolean;
  reason: 'checked_in_no_checkout' | 'resting_in_infirmary';
}

export function selectMissingCheckoutStudents(params: {
  students: Student[];
  attendance: AttendanceRecord[];
  leaveRequests?: LeaveRequest[];
  infirmaryVisits?: InfirmaryVisit[];
  dateStr: string;
}): MissingCheckoutStudentItem[] {
  const {
    students,
    attendance,
    leaveRequests = [],
    infirmaryVisits = [],
    dateStr,
  } = params;

  const checkInByStudentKey = new Map<string, AttendanceRecord>();
  const checkedOutStudentKeys = new Set<string>();

  for (const rec of attendance) {
    if (rec.date !== dateStr || !rec.studentId) continue;
    if (rec.recordType === 'check_out') {
      checkedOutStudentKeys.add(rec.studentId);
      continue;
    }
    if (rec.status === 'present' || rec.status === 'late') {
      if (!checkInByStudentKey.has(rec.studentId)) {
        checkInByStudentKey.set(rec.studentId, rec);
      }
    }
  }

  // Track latest infirmary visit per student key on dateStr
  const activeInfirmaryByKey = new Map<string, InfirmaryVisit>();
  const sentHomeByInfirmaryKeys = new Set<string>();
  for (const visit of infirmaryVisits) {
    if (visit.visitDate !== dateStr || !visit.studentId) continue;
    if (visit.status === 'sent_home') {
      sentHomeByInfirmaryKeys.add(visit.studentId);
      activeInfirmaryByKey.delete(visit.studentId);
    } else if (visit.status === 'resting' || visit.status === 'hospital') {
      if (!sentHomeByInfirmaryKeys.has(visit.studentId)) {
        activeInfirmaryByKey.set(visit.studentId, visit);
      }
    } else if (visit.status === 'discharged') {
      activeInfirmaryByKey.delete(visit.studentId);
    }
  }

  const results: MissingCheckoutStudentItem[] = [];

  for (const student of students) {
    if (student.status && student.status !== 'active') continue;
    const keys = buildStudentMatchKeySet(student);

    let hasCheckOut = false;
    let checkInRecord: AttendanceRecord | undefined;
    let activeInfirmary: InfirmaryVisit | undefined;
    let sentHomeFromInfirmary = false;

    for (const k of keys) {
      if (checkedOutStudentKeys.has(k)) hasCheckOut = true;
      if (!checkInRecord && checkInByStudentKey.has(k)) {
        checkInRecord = checkInByStudentKey.get(k);
      }
      if (sentHomeByInfirmaryKeys.has(k)) sentHomeFromInfirmary = true;
      if (!activeInfirmary && activeInfirmaryByKey.has(k)) {
        activeInfirmary = activeInfirmaryByKey.get(k);
      }
    }

    if (hasCheckOut || sentHomeFromInfirmary) continue;
    if (!checkInRecord && !activeInfirmary) continue;

    results.push({
      student,
      checkInRecord,
      checkInTime: checkInRecord?.time,
      infirmaryVisit: activeInfirmary,
      hasApprovedLeave: hasApprovedLeaveForDate(student, leaveRequests, dateStr),
      reason: activeInfirmary ? 'resting_in_infirmary' : 'checked_in_no_checkout',
    });
  }

  return results.sort((a, b) => {
    if (a.reason !== b.reason) {
      return a.reason === 'resting_in_infirmary' ? -1 : 1;
    }
    return `${a.student.firstNameTh} ${a.student.lastNameTh}`.localeCompare(
      `${b.student.firstNameTh} ${b.student.lastNameTh}`,
      'th',
    );
  });
}

export interface AbsentRecordInput {
  studentId: string;
  date: string;
  status: string;
  recordType?: string;
  periodNumber?: number;
  courseCode?: string;
  courseId?: string;
}

export interface NotifiableAbsentStudentItem<T extends AbsentRecordInput> {
  student: Student;
  record: T;
}

export function selectNotifiableAbsentStudents<T extends AbsentRecordInput>(params: {
  students: Student[];
  records: T[];
  gateAttendance?: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  excludePresentGateAttendance?: boolean;
}): Array<NotifiableAbsentStudentItem<T>> {
  const {
    students,
    records,
    gateAttendance = [],
    leaveRequests,
    excludePresentGateAttendance = false,
  } = params;

  const studentLookup = new Map<string, Student>();
  for (const student of students) {
    if (student.status && student.status !== 'active') continue;
    studentLookup.set(student.id, student);
    if (student.studentIdNumber) {
      studentLookup.set(student.studentIdNumber, student);
    }
  }

  const gateExcusedOrPresentByDate = new Map<string, Set<string>>();
  if (excludePresentGateAttendance) {
    for (const rec of gateAttendance) {
      if (rec.recordType === 'check_out') continue;
      if (!['present', 'late', 'sick', 'leave'].includes(rec.status)) continue;
      if (!gateExcusedOrPresentByDate.has(rec.date)) {
        gateExcusedOrPresentByDate.set(rec.date, new Set<string>());
      }
      gateExcusedOrPresentByDate.get(rec.date)!.add(rec.studentId);
    }
  }

  const seenStudentDates = new Set<string>();
  const results: Array<NotifiableAbsentStudentItem<T>> = [];

  for (const record of records) {
    if (record.recordType === 'check_out') continue;
    if (record.status !== 'absent') continue;
    const student = studentLookup.get(record.studentId);
    if (!student) continue;

    const dedupeKey = `${student.id}::${record.date}::${record.courseId || ''}::${record.periodNumber ?? ''}`;
    if (seenStudentDates.has(dedupeKey)) continue;
    seenStudentDates.add(dedupeKey);

    if (hasApprovedLeaveForDate(student, leaveRequests, record.date, record.periodNumber)) {
      continue;
    }

    if (excludePresentGateAttendance) {
      const presentSet = gateExcusedOrPresentByDate.get(record.date);
      const keys = buildStudentMatchKeySet(student);
      let hasGatePresent = false;
      if (presentSet) {
        for (const k of keys) {
          if (presentSet.has(k)) {
            hasGatePresent = true;
            break;
          }
        }
      }
      if (hasGatePresent) continue;
    }

    results.push({ student, record });
  }

  return results;
}

export interface ConsecutiveAbsentStudentSummary {
  student: Student;
  streakDays: number;
  dates: string[];
}

export function detectConsecutiveAbsentStudents(params: {
  students: Student[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  upToDateStr: string;
  thresholdDays?: number;
  schoolId?: string;
  customHolidays?: ThaiHoliday[];
  extraAbsentStudentIdsOnTargetDate?: Set<string>;
  lookbackDays?: number;
}): ConsecutiveAbsentStudentSummary[] {
  const {
    students,
    attendance,
    leaveRequests,
    upToDateStr,
    schoolId,
    customHolidays = [],
    extraAbsentStudentIdsOnTargetDate,
    lookbackDays = 30,
  } = params;
  const threshold = normalizeConsecutiveAbsenceDays(params.thresholdDays);

  // Collect ordered instructional dates descending from upToDateStr
  const instructionalDatesDesc: string[] = [];
  for (let offset = 0; offset < lookbackDays; offset += 1) {
    const candidate = shiftIsoDate(upToDateStr, -offset);
    if (isSchoolInstructionalDay(candidate, schoolId, customHolidays).instructional) {
      instructionalDatesDesc.push(candidate);
    }
  }
  if (instructionalDatesDesc.length < threshold) return [];

  // Index attendance by date -> studentId -> set of statuses (ignoring check_out)
  const statusesByDateAndStudent = new Map<string, Map<string, Set<string>>>();
  for (const rec of attendance) {
    if (rec.recordType === 'check_out') continue;
    if (!statusesByDateAndStudent.has(rec.date)) {
      statusesByDateAndStudent.set(rec.date, new Map());
    }
    const byStudent = statusesByDateAndStudent.get(rec.date)!;
    if (!byStudent.has(rec.studentId)) {
      byStudent.set(rec.studentId, new Set());
    }
    byStudent.get(rec.studentId)!.add(rec.status);
  }

  const flagged: ConsecutiveAbsentStudentSummary[] = [];

  for (const student of students) {
    if (student.status && student.status !== 'active') continue;
    const keys = buildStudentMatchKeySet(student);
    const absentDates: string[] = [];

    for (const dateStr of instructionalDatesDesc) {
      if (hasApprovedLeaveForDate(student, leaveRequests, dateStr)) {
        break;
      }

      const dayMap = statusesByDateAndStudent.get(dateStr);
      const dayStatuses = new Set<string>();
      if (dayMap) {
        for (const k of keys) {
          const found = dayMap.get(k);
          if (found) {
            for (const st of found) dayStatuses.add(st);
          }
        }
      }

      if (
        dayStatuses.has('present') ||
        dayStatuses.has('late') ||
        dayStatuses.has('sick') ||
        dayStatuses.has('leave')
      ) {
        break;
      }

      const isExplicitAbsent = dayStatuses.has('absent');
      const isMissingTargetDay =
        dateStr === upToDateStr &&
        Boolean(extraAbsentStudentIdsOnTargetDate) &&
        Array.from(keys).some((k) => extraAbsentStudentIdsOnTargetDate!.has(k));

      if (isExplicitAbsent || isMissingTargetDay) {
        absentDates.push(dateStr);
      } else {
        break;
      }
    }

    if (absentDates.length >= threshold) {
      flagged.push({
        student,
        streakDays: absentDates.length,
        dates: absentDates,
      });
    }
  }

  return flagged.sort((a, b) => b.streakDays - a.streakDays);
}
