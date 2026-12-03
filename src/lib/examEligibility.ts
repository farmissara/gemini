import type {
  AttendanceRecord,
  Course,
  DayOfWeek,
  ExamRemediationLog,
  LeaveRequest,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
} from '../types.ts';

export type ExamEligibilityRiskTier = 'safe' | 'warning' | 'critical';

export interface StudentCourseEligibility {
  totalScheduledHours: number;
  minRequiredHours: number;
  attendedHours: number;
  attendancePercent: number;
  isAtRiskMs: boolean; // < 80% threshold under MOE rules
  riskTier: ExamEligibilityRiskTier;
  warningThresholdPercent: number;
  maxAbsentHoursRemaining: number;
  recordedCount: number;
  presentPeriodsCount: number;
  latePeriodsCount: number;
  absentPeriodsCount: number;
  approvedLeavePeriodsCount: number;
  officialLeavePeriodsCount: number;
  remediatedHours: number;
  remediationRecordsCount: number;
  sourceLabel: 'period_log' | 'daily_attendance' | 'baseline_timetable';
}

export interface ExamEligibilityWarningItem {
  student: Student;
  course: Course;
  eligibility: StudentCourseEligibility;
  subjectTeacherIds: string[];
  subjectTeacherNames: string[];
  homeroomTeacherIds: string[];
  homeroomTeacherNames: string[];
}

const DEFAULT_WARNING_THRESHOLD_PERCENT = 85;

function clampWarningThreshold(value?: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_WARNING_THRESHOLD_PERCENT;
  }
  return Math.min(95, Math.max(80, Math.round(value)));
}

function normalizeRoomToken(value?: string | null): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .replace(/^ห้อง\s*/i, '')
    .replace(/^room\s*/i, '')
    .replace(/\s+/g, '');
}

function normalizeNameToken(value?: string | null): string {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function roomsRoughlyMatch(a?: string | null, b?: string | null): boolean {
  const ta = normalizeRoomToken(a);
  const tb = normalizeRoomToken(b);
  if (!ta || !tb) return false;
  return ta === tb || ta.includes(tb) || tb.includes(ta);
}

function studentMatchesId(student: Student, idValue?: string | null): boolean {
  if (!idValue) return false;
  if (idValue === student.id) return true;
  return Boolean(student.studentIdNumber && idValue === student.studentIdNumber);
}

function studentMatchesLeaveRequest(student: Student, req: LeaveRequest): boolean {
  if (req.userRole !== 'student' || req.status !== 'approved') return false;
  if (studentMatchesId(student, req.userId)) return true;
  const fullName = normalizeNameToken(`${student.firstNameTh} ${student.lastNameTh}`);
  const reqName = normalizeNameToken(req.userName);
  return Boolean(fullName && reqName && fullName === reqName);
}

function getWeekdayFromIsoDate(dateStr: string): DayOfWeek | null {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const day = dt.getUTCDay();
  const map: Record<number, DayOfWeek | null> = {
    0: null,
    1: 'mon',
    2: 'tue',
    3: 'wed',
    4: 'thu',
    5: 'fri',
    6: null,
  };
  return map[day] ?? null;
}

function enumerateWeekdayDates(startDate: string, endDate: string, maxDays = 60): string[] {
  const m1 = startDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const m2 = endDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m1 || !m2) return [];
  const start = new Date(Date.UTC(Number(m1[1]), Number(m1[2]) - 1, Number(m1[3])));
  const end = new Date(Date.UTC(Number(m2[1]), Number(m2[2]) - 1, Number(m2[3])));
  if (end < start) return [startDate.trim()];

  const dates: string[] = [];
  const cursor = new Date(start.getTime());
  while (cursor <= end && dates.length < maxDays) {
    const dow = cursor.getUTCDay();
    if (dow >= 1 && dow <= 5) {
      const y = String(cursor.getUTCFullYear()).padStart(4, '0');
      const m = String(cursor.getUTCMonth() + 1).padStart(2, '0');
      const d = String(cursor.getUTCDate()).padStart(2, '0');
      dates.push(`${y}-${m}-${d}`);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}

function resolveRiskTier(params: {
  attendancePercent: number;
  isAtRiskMs: boolean;
  recordedCount: number;
  missedCount: number;
  maxAbsentHoursRemaining: number;
  warningThresholdPercent: number;
}): ExamEligibilityRiskTier {
  const {
    attendancePercent,
    isAtRiskMs,
    recordedCount,
    missedCount,
    maxAbsentHoursRemaining,
    warningThresholdPercent,
  } = params;
  if (isAtRiskMs || attendancePercent < 80) return 'critical';
  if (
    recordedCount >= 3 &&
    (attendancePercent < warningThresholdPercent ||
      (missedCount > 0 && maxAbsentHoursRemaining <= 2))
  ) {
    return 'warning';
  }
  return 'safe';
}

export const calculateStudentCourseEligibility = ({
  student,
  course,
  timetableSlots = [],
  attendance = [],
  periodAttendance = [],
  leaveRequests = [],
  remediationLogs = [],
  warningThresholdPercent,
}: {
  student: Student;
  course?: Course;
  timetableSlots?: TimetableSlot[];
  attendance?: AttendanceRecord[];
  periodAttendance?: PeriodAttendanceRecord[];
  leaveRequests?: LeaveRequest[];
  remediationLogs?: ExamRemediationLog[];
  warningThresholdPercent?: number;
}): StudentCourseEligibility => {
  const threshold = clampWarningThreshold(warningThresholdPercent);
  const matchingRemediations = remediationLogs.filter(
    (log) =>
      log.status === 'approved' &&
      studentMatchesId(student, log.studentId) &&
      (!course || log.courseId === course.id || (Boolean(log.courseCode) && log.courseCode === course.code)),
  );
  const remediatedHours = matchingRemediations.reduce(
    (sum, item) => sum + Math.max(0, Number(item.creditedHours) || 0),
    0,
  );
  const remediationRecordsCount = matchingRemediations.length;

  const courseSlots = course
    ? timetableSlots.filter(
        (slot) =>
          (slot.courseId === course.id || slot.courseCode === course.code) &&
          (!slot.classRoom || roomsRoughlyMatch(slot.classRoom, student.room)),
      )
    : [];

  const periodsPerWeek = Math.max(1, courseSlots.length || Math.round((course?.credits || 1) * 2));
  const totalScheduledHours =
    course?.totalHours || courseSlots[0]?.totalSemesterHours || periodsPerWeek * 20;
  const minRequiredHours = course?.minAttendanceHours || Math.ceil(totalScheduledHours * 0.8);
  const maxAllowedMissHours = Math.max(0, totalScheduledHours - minRequiredHours);

  const studentApprovedLeaves = leaveRequests.filter((req) =>
    studentMatchesLeaveRequest(student, req),
  );

  // Deduplicate period attendance logs for this student & course by date + periodNumber (prefer check_in)
  const rawPeriodRecords = course
    ? periodAttendance.filter(
        (rec) =>
          studentMatchesId(student, rec.studentId) &&
          (rec.courseId === course.id || rec.courseCode === course.code),
      )
    : [];

  const dedupedPeriodMap = new Map<string, PeriodAttendanceRecord>();
  for (const rec of rawPeriodRecords) {
    const key = `${rec.date}::${rec.periodNumber ?? 0}`;
    const existing = dedupedPeriodMap.get(key);
    if (!existing || (existing.recordType === 'check_out' && rec.recordType !== 'check_out')) {
      dedupedPeriodMap.set(key, rec);
    }
  }
  const studentPeriodRecords = Array.from(dedupedPeriodMap.values());

  // Build map of approved leave sessions relevant to this course
  // Key: `${date}::${periodNumber}` -> leaveType ('sick' | 'personal' | 'official' | ...)
  const courseHourlyLeaveMap = new Map<string, LeaveRequest['leaveType']>();
  const fullDayLeaveMap = new Map<string, LeaveRequest['leaveType']>();

  for (const req of studentApprovedLeaves) {
    if (req.leaveScope === 'period_hourly') {
      const targetPeriod = req.periodNumber ?? 1;
      const matchesCourseDirect = Boolean(
        course &&
          ((req.courseId && req.courseId === course.id) ||
            (req.courseCode && req.courseCode === course.code)),
      );
      const dayDow = getWeekdayFromIsoDate(req.startDate);
      const matchesSlotOnDay = Boolean(
        !req.courseId &&
          !req.courseCode &&
          dayDow &&
          courseSlots.some((slot) => slot.dayOfWeek === dayDow && slot.periodNumber === targetPeriod),
      );
      if (matchesCourseDirect || matchesSlotOnDay) {
        courseHourlyLeaveMap.set(`${req.startDate}::${targetPeriod}`, req.leaveType);
      }
    } else {
      for (const dateStr of enumerateWeekdayDates(req.startDate, req.endDate)) {
        fullDayLeaveMap.set(dateStr, req.leaveType);
      }
    }
  }

  // Expand full-day leaves onto course slots for that weekday when course context exists
  const expandedCourseLeaveSlots = new Map<string, LeaveRequest['leaveType']>(courseHourlyLeaveMap);
  if (course) {
    for (const [dateStr, leaveType] of fullDayLeaveMap.entries()) {
      const dow = getWeekdayFromIsoDate(dateStr);
      if (!dow) continue;
      const slotsOnDay = courseSlots.filter((slot) => slot.dayOfWeek === dow);
      if (slotsOnDay.length > 0) {
        for (const slot of slotsOnDay) {
          const key = `${dateStr}::${slot.periodNumber}`;
          if (!expandedCourseLeaveSlots.has(key)) {
            expandedCourseLeaveSlots.set(key, leaveType);
          }
        }
      } else if (studentPeriodRecords.length > 0) {
        // Course has no explicit weekday slots in timetable; count 1 representative session for full-day leave
        const hasAnyLogOnDate = studentPeriodRecords.some((r) => r.date === dateStr);
        if (!hasAnyLogOnDate) {
          expandedCourseLeaveSlots.set(`${dateStr}::0`, leaveType);
        }
      }
    }
  }

  // 1) Prefer period-level calculation when period logs or course-specific hourly leaves exist
  if (studentPeriodRecords.length > 0 || courseHourlyLeaveMap.size > 0) {
    let presentPeriodsCount = 0;
    let latePeriodsCount = 0;
    let absentPeriodsCount = 0;
    let approvedLeavePeriodsCount = 0;
    let officialLeavePeriodsCount = 0;
    const coveredSlotKeys = new Set<string>();

    for (const rec of studentPeriodRecords) {
      const slotKey = `${rec.date}::${rec.periodNumber ?? 0}`;
      coveredSlotKeys.add(slotKey);
      const matchingLeaveType =
        expandedCourseLeaveSlots.get(slotKey) ?? fullDayLeaveMap.get(rec.date);

      if (rec.status === 'present') {
        presentPeriodsCount += 1;
      } else if (rec.status === 'late') {
        latePeriodsCount += 1;
      } else if (rec.status === 'excused') {
        if (matchingLeaveType === 'official') {
          officialLeavePeriodsCount += 1;
        } else {
          approvedLeavePeriodsCount += 1;
        }
      } else if (rec.status === 'absent') {
        if (matchingLeaveType === 'official') {
          officialLeavePeriodsCount += 1;
        } else if (matchingLeaveType) {
          approvedLeavePeriodsCount += 1;
        } else {
          absentPeriodsCount += 1;
        }
      }
    }

    for (const [slotKey, leaveType] of expandedCourseLeaveSlots.entries()) {
      if (coveredSlotKeys.has(slotKey)) continue;
      if (leaveType === 'official') {
        officialLeavePeriodsCount += 1;
      } else {
        approvedLeavePeriodsCount += 1;
      }
    }

    const attendedCount = presentPeriodsCount + latePeriodsCount + officialLeavePeriodsCount;
    const missedCount = absentPeriodsCount + approvedLeavePeriodsCount;
    const recordedCount = attendedCount + missedCount;
    const creditedAgainstMissed = Math.min(missedCount, remediatedHours);
    const effectiveAttendedCount = attendedCount + creditedAgainstMissed;
    const effectiveMissedCount = Math.max(0, missedCount - remediatedHours);
    const rawRate = recordedCount > 0 ? effectiveAttendedCount / recordedCount : 0.95;
    const attendedHours = Math.min(totalScheduledHours, Math.round(totalScheduledHours * rawRate));
    const attendancePercent = Math.round(rawRate * 100);
    const maxAbsentHoursRemaining = Math.max(0, maxAllowedMissHours - effectiveMissedCount);
    const isAtRiskMs = attendancePercent < 80 || effectiveMissedCount > maxAllowedMissHours;

    return {
      totalScheduledHours,
      minRequiredHours,
      attendedHours,
      attendancePercent,
      isAtRiskMs,
      riskTier: resolveRiskTier({
        attendancePercent,
        isAtRiskMs,
        recordedCount,
        missedCount: effectiveMissedCount,
        maxAbsentHoursRemaining,
        warningThresholdPercent: threshold,
      }),
      warningThresholdPercent: threshold,
      maxAbsentHoursRemaining,
      recordedCount,
      presentPeriodsCount,
      latePeriodsCount,
      absentPeriodsCount,
      approvedLeavePeriodsCount,
      officialLeavePeriodsCount,
      remediatedHours,
      remediationRecordsCount,
      sourceLabel: 'period_log',
    };
  }

  // 2) Fallback to daily attendance records + full-day approved leaves
  const dailyByDate = new Map<string, AttendanceRecord>();
  for (const rec of attendance) {
    if (!studentMatchesId(student, rec.studentId) || rec.recordType === 'check_out') continue;
    if (!dailyByDate.has(rec.date)) {
      dailyByDate.set(rec.date, rec);
    }
  }

  if (dailyByDate.size > 0 || fullDayLeaveMap.size > 0) {
    let presentPeriodsCount = 0;
    let latePeriodsCount = 0;
    let absentPeriodsCount = 0;
    let approvedLeavePeriodsCount = 0;
    let officialLeavePeriodsCount = 0;

    for (const [dateStr, rec] of dailyByDate.entries()) {
      const leaveType = fullDayLeaveMap.get(dateStr);
      if (rec.status === 'present') {
        presentPeriodsCount += 1;
      } else if (rec.status === 'late') {
        latePeriodsCount += 1;
      } else if (rec.status === 'sick' || rec.status === 'leave') {
        if (leaveType === 'official') officialLeavePeriodsCount += 1;
        else approvedLeavePeriodsCount += 1;
      } else if (rec.status === 'absent') {
        if (leaveType === 'official') officialLeavePeriodsCount += 1;
        else if (leaveType) approvedLeavePeriodsCount += 1;
        else absentPeriodsCount += 1;
      }
    }

    for (const [dateStr, leaveType] of fullDayLeaveMap.entries()) {
      if (dailyByDate.has(dateStr)) continue;
      if (leaveType === 'official') officialLeavePeriodsCount += 1;
      else approvedLeavePeriodsCount += 1;
    }

    const attendedCount = presentPeriodsCount + latePeriodsCount + officialLeavePeriodsCount;
    const missedCount = absentPeriodsCount + approvedLeavePeriodsCount;
    const recordedCount = attendedCount + missedCount;
    const creditedAgainstMissed = Math.min(missedCount, remediatedHours);
    const effectiveAttendedCount = attendedCount + creditedAgainstMissed;
    const effectiveMissedCount = Math.max(0, missedCount - remediatedHours);
    const rawRate = recordedCount > 0 ? effectiveAttendedCount / recordedCount : 0.95;
    const attendedHours = Math.min(totalScheduledHours, Math.round(totalScheduledHours * rawRate));
    const attendancePercent = Math.round(rawRate * 100);
    const maxAbsentHoursRemaining = Math.max(0, maxAllowedMissHours - effectiveMissedCount);
    const isAtRiskMs = attendancePercent < 80 || effectiveMissedCount > maxAllowedMissHours;

    return {
      totalScheduledHours,
      minRequiredHours,
      attendedHours,
      attendancePercent,
      isAtRiskMs,
      riskTier: resolveRiskTier({
        attendancePercent,
        isAtRiskMs,
        recordedCount,
        missedCount: effectiveMissedCount,
        maxAbsentHoursRemaining,
        warningThresholdPercent: threshold,
      }),
      warningThresholdPercent: threshold,
      maxAbsentHoursRemaining,
      recordedCount,
      presentPeriodsCount,
      latePeriodsCount,
      absentPeriodsCount,
      approvedLeavePeriodsCount,
      officialLeavePeriodsCount,
      remediatedHours,
      remediationRecordsCount,
      sourceLabel: 'daily_attendance',
    };
  }

  // 3) Fallback to baseline 95% with timetable scheduled hours when no logs exist yet
  const attendancePercent = 95;
  const attendedHours = Math.min(totalScheduledHours, Math.round((totalScheduledHours * attendancePercent) / 100));
  return {
    totalScheduledHours,
    minRequiredHours,
    attendedHours,
    attendancePercent,
    isAtRiskMs: false,
    riskTier: 'safe',
    warningThresholdPercent: threshold,
    maxAbsentHoursRemaining: Math.max(0, attendedHours - minRequiredHours + remediatedHours),
    recordedCount: 0,
    presentPeriodsCount: 0,
    latePeriodsCount: 0,
    absentPeriodsCount: 0,
    approvedLeavePeriodsCount: 0,
    officialLeavePeriodsCount: 0,
    remediatedHours,
    remediationRecordsCount,
    sourceLabel: 'baseline_timetable',
  };
};

function resolveTeachersForCourse(
  course: Course,
  teachers: Teacher[],
  timetableSlots: TimetableSlot[],
): { ids: string[]; names: string[] } {
  const idSet = new Set<string>();
  const nameSet = new Set<string>();

  const matchTeacher = (name?: string | null, email?: string | null) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanName = normalizeNameToken(name);
    for (const t of teachers) {
      if (cleanEmail && t.email?.trim().toLowerCase() === cleanEmail) {
        idSet.add(t.id);
        nameSet.add(t.fullNameTh || t.fullNameEn || cleanEmail);
      } else if (
        cleanName &&
        (normalizeNameToken(t.fullNameTh) === cleanName ||
          normalizeNameToken(t.fullNameEn) === cleanName)
      ) {
        idSet.add(t.id);
        nameSet.add(t.fullNameTh || t.fullNameEn || name!.trim());
      }
    }
    if (name && name.trim()) {
      nameSet.add(name.trim());
    }
  };

  matchTeacher(course.teacherName, course.teacherEmail);
  for (const slot of timetableSlots) {
    if (slot.courseId !== course.id && slot.courseCode !== course.code) continue;
    if (slot.teacherName) matchTeacher(slot.teacherName, undefined);
    if (slot.coTeacherName) matchTeacher(slot.coTeacherName, undefined);
  }

  return {
    ids: Array.from(idSet),
    names: Array.from(nameSet),
  };
}

function resolveHomeroomTeachersForStudent(
  student: Student,
  teachers: Teacher[],
): { ids: string[]; names: string[] } {
  const matched = teachers.filter((t) =>
    (t.homeroomClasses || []).some((cls) => {
      if (roomsRoughlyMatch(cls, student.room)) return true;
      const clsLower = cls.trim().toLowerCase();
      const gradeLower = (student.gradeLevel || '').trim().toLowerCase();
      const roomLower = normalizeRoomToken(student.room);
      return Boolean(gradeLower && roomLower && clsLower.includes(gradeLower) && normalizeRoomToken(cls).includes(roomLower));
    }),
  );

  return {
    ids: matched.map((t) => t.id),
    names: matched.map((t) => t.fullNameTh || t.fullNameEn || 'ครูประจำชั้น'),
  };
}

export function evaluateSchoolExamEligibilityWarnings(params: {
  students: Student[];
  courses: Course[];
  timetableSlots?: TimetableSlot[];
  attendance?: AttendanceRecord[];
  periodAttendance?: PeriodAttendanceRecord[];
  leaveRequests?: LeaveRequest[];
  remediationLogs?: ExamRemediationLog[];
  teachers?: Teacher[];
  warningThresholdPercent?: number;
}): ExamEligibilityWarningItem[] {
  const {
    students,
    courses,
    timetableSlots = [],
    attendance = [],
    periodAttendance = [],
    leaveRequests = [],
    remediationLogs = [],
    teachers = [],
    warningThresholdPercent,
  } = params;

  const threshold = clampWarningThreshold(warningThresholdPercent);
  const warnings: ExamEligibilityWarningItem[] = [];

  const periodKeysByCourseStudent = new Set<string>();
  for (const rec of periodAttendance) {
    if (rec.courseId) periodKeysByCourseStudent.add(`${rec.courseId}::${rec.studentId}`);
    if (rec.courseCode) periodKeysByCourseStudent.add(`${rec.courseCode}::${rec.studentId}`);
  }

  for (const course of courses) {
    const courseSlots = timetableSlots.filter(
      (slot) => slot.courseId === course.id || slot.courseCode === course.code,
    );
    const subjectTeachers = resolveTeachersForCourse(course, teachers, courseSlots);

    for (const student of students) {
      if (student.status && student.status !== 'active') continue;

      const isEnrolled = Boolean(course.enrolledStudentIds?.includes(student.id));
      const hasPeriodLog =
        periodKeysByCourseStudent.has(`${course.id}::${student.id}`) ||
        periodKeysByCourseStudent.has(`${course.code}::${student.id}`) ||
        (student.studentIdNumber
          ? periodKeysByCourseStudent.has(`${course.id}::${student.studentIdNumber}`) ||
            periodKeysByCourseStudent.has(`${course.code}::${student.studentIdNumber}`)
          : false);
      const matchesCourseRoom = Boolean(course.room && roomsRoughlyMatch(course.room, student.room));
      const matchesSlotRoom = courseSlots.some(
        (slot) => slot.classRoom && roomsRoughlyMatch(slot.classRoom, student.room),
      );

      if (!isEnrolled && !hasPeriodLog && !matchesCourseRoom && !matchesSlotRoom) {
        continue;
      }

      const eligibility = calculateStudentCourseEligibility({
        student,
        course,
        timetableSlots: courseSlots,
        attendance,
        periodAttendance,
        leaveRequests,
        remediationLogs,
        warningThresholdPercent: threshold,
      });

      if (eligibility.riskTier === 'safe') continue;

      const homeroomTeachers = resolveHomeroomTeachersForStudent(student, teachers);
      warnings.push({
        student,
        course,
        eligibility,
        subjectTeacherIds: subjectTeachers.ids,
        subjectTeacherNames: subjectTeachers.names,
        homeroomTeacherIds: homeroomTeachers.ids,
        homeroomTeacherNames: homeroomTeachers.names,
      });
    }
  }

  return warnings.sort((a, b) => {
    if (a.eligibility.riskTier !== b.eligibility.riskTier) {
      return a.eligibility.riskTier === 'critical' ? -1 : 1;
    }
    if (a.eligibility.attendancePercent !== b.eligibility.attendancePercent) {
      return a.eligibility.attendancePercent - b.eligibility.attendancePercent;
    }
    return a.eligibility.maxAbsentHoursRemaining - b.eligibility.maxAbsentHoursRemaining;
  });
}
