import type {
  Assignment,
  AttendanceRecord,
  Course,
  ExamRemediationLog,
  GradeRecord,
  HomeworkSubmission,
  InfirmaryVisit,
  LeaveRequest,
  ParentPickupPass,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
} from '../types.ts';
import {
  selectMissingCheckinStudents,
  selectMissingCheckoutStudents,
} from './attendanceAlertsLogic.ts';
import {
  evaluateSchoolExamEligibilityWarnings,
  type ExamEligibilityWarningItem,
} from './examEligibility.ts';
import {
  evaluateSchoolAcademicRiskWarnings,
  type AcademicRiskWarningItem,
} from './academicRiskWarning.ts';

export interface HomeroomRoomDigest {
  roomKey: string;
  gradeLevel: string;
  room: string;
  homeroomTeachers: Teacher[];
  totalStudentsCount: number;
  missingCheckinCount: number;
  missingCheckinStudents: Array<{ studentId: string; fullName: string }>;
  infirmaryRestingCount: number;
  missingCheckoutCount: number;
  activePickupPassesCount: number;
  examRiskCount: number;
  examRiskItems: ExamEligibilityWarningItem[];
  academicRiskCount: number;
  academicRiskItems: AcademicRiskWarningItem[];
  totalAlertsCount: number;
  summaryTitleTh: string;
  summaryBodyTh: string;
}

function normalizeRoomToken(value?: string | null): string {
  return (value || '')
    .trim()
    .toLowerCase()
    .replace(/^ห้อง\s*/i, '')
    .replace(/^room\s*/i, '')
    .replace(/\s+/g, '');
}

function teacherMatchesRoom(teacher: Teacher, student: Student): boolean {
  const gradeLower = (student.gradeLevel || '').trim().toLowerCase();
  const roomNorm = normalizeRoomToken(student.room);
  return (teacher.homeroomClasses || []).some((cls) => {
    const clsNorm = normalizeRoomToken(cls);
    if (!clsNorm || !roomNorm) return false;
    if (clsNorm === roomNorm) return true;
    const fullRoomNorm = normalizeRoomToken(`${student.gradeLevel}/${student.room}`);
    if (fullRoomNorm && clsNorm === fullRoomNorm) return true;
    if (gradeLower && cls.trim().toLowerCase().includes(gradeLower) && clsNorm.includes(roomNorm)) {
      return true;
    }
    return clsNorm.endsWith(`/${roomNorm}`) || roomNorm.endsWith(`/${clsNorm}`);
  });
}

export function buildSchoolHomeroomDigests(params: {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  attendance: AttendanceRecord[];
  periodAttendance?: PeriodAttendanceRecord[];
  leaveRequests?: LeaveRequest[];
  infirmaryVisits?: InfirmaryVisit[];
  pickupPasses?: ParentPickupPass[];
  remediationLogs?: ExamRemediationLog[];
  timetableSlots?: TimetableSlot[];
  assignments?: Assignment[];
  homeworkSubmissions?: HomeworkSubmission[];
  grades?: GradeRecord[];
  dateStr: string;
  examWarningThresholdPercent?: number;
  academicMissingThreshold?: number;
  academicMinScorePercent?: number;
  includeExamRisk?: boolean;
  includeAcademicRisk?: boolean;
  includePickupPasses?: boolean;
}): HomeroomRoomDigest[] {
  const {
    students,
    teachers,
    courses,
    attendance,
    periodAttendance = [],
    leaveRequests = [],
    infirmaryVisits = [],
    pickupPasses = [],
    remediationLogs = [],
    timetableSlots = [],
    assignments = [],
    homeworkSubmissions = [],
    grades = [],
    dateStr,
    examWarningThresholdPercent,
    academicMissingThreshold,
    academicMinScorePercent,
    includeExamRisk = true,
    includeAcademicRisk = true,
    includePickupPasses = true,
  } = params;

  const activeStudents = students.filter((s) => !s.status || s.status === 'active');

  const missingCheckinAll = selectMissingCheckinStudents({
    students: activeStudents,
    attendance,
    leaveRequests,
    dateStr,
  });
  const missingCheckinIds = new Set(missingCheckinAll.map((s) => s.id));

  const safeCheckoutAll = selectMissingCheckoutStudents({
    students: activeStudents,
    attendance,
    leaveRequests,
    infirmaryVisits,
    dateStr,
  });
  const infirmaryIds = new Set(
    safeCheckoutAll.filter((s) => s.reason === 'resting_in_infirmary').map((s) => s.student.id),
  );
  const missingCheckoutIds = new Set(
    safeCheckoutAll.filter((s) => s.reason === 'checked_in_no_checkout').map((s) => s.student.id),
  );

  const examWarningsAll = includeExamRisk
    ? evaluateSchoolExamEligibilityWarnings({
        students: activeStudents,
        courses,
        timetableSlots,
        attendance,
        periodAttendance,
        leaveRequests,
        remediationLogs,
        teachers,
        warningThresholdPercent: examWarningThresholdPercent,
      })
    : [];

  const academicWarningsAll = includeAcademicRisk
    ? evaluateSchoolAcademicRiskWarnings({
        students: activeStudents,
        courses,
        assignments,
        homeworkSubmissions,
        grades,
        teachers,
        timetableSlots,
        todayDateStr: dateStr,
        missingAssignmentsThreshold: academicMissingThreshold,
        minScorePercent: academicMinScorePercent,
      })
    : [];

  const activePickupPassesByStudent = new Set<string>();
  if (includePickupPasses) {
    for (const p of pickupPasses) {
      if (p.status === 'active' && p.pickupDate === dateStr) {
        activePickupPassesByStudent.add(p.studentId);
      }
    }
  }

  const roomMap = new Map<string, { gradeLevel: string; room: string; students: Student[] }>();
  for (const stu of activeStudents) {
    const key = `${stu.gradeLevel || ''}/${stu.room || ''}`;
    const existing = roomMap.get(key);
    if (existing) {
      existing.students.push(stu);
    } else {
      roomMap.set(key, {
        gradeLevel: stu.gradeLevel || '',
        room: stu.room || '',
        students: [stu],
      });
    }
  }

  const digests: HomeroomRoomDigest[] = [];
  for (const [roomKey, bucket] of roomMap.entries()) {
    const repStudent = bucket.students[0];
    const roomStudentIds = new Set(bucket.students.map((s) => s.id));
    const homeroomTeachers = teachers.filter((t) => teacherMatchesRoom(t, repStudent));

    const missingCheckinStudents = bucket.students
      .filter((s) => missingCheckinIds.has(s.id))
      .map((s) => ({
        studentId: s.id,
        fullName: `${s.firstNameTh} ${s.lastNameTh}`.trim() || s.studentIdNumber,
      }));

    const infirmaryRestingCount = bucket.students.filter((s) => infirmaryIds.has(s.id)).length;
    const missingCheckoutCount = bucket.students.filter((s) => missingCheckoutIds.has(s.id)).length;
    const activePickupPassesCount = bucket.students.filter((s) =>
      activePickupPassesByStudent.has(s.id),
    ).length;

    const examRiskItems = examWarningsAll.filter((w) => roomStudentIds.has(w.student.id));
    const academicRiskItems = academicWarningsAll.filter((w) => roomStudentIds.has(w.student.id));
    const distinctExamStudents = new Set(examRiskItems.map((w) => w.student.id)).size;
    const distinctAcademicStudents = new Set(academicRiskItems.map((w) => w.student.id)).size;

    const totalAlertsCount =
      missingCheckinStudents.length +
      infirmaryRestingCount +
      missingCheckoutCount +
      activePickupPassesCount +
      distinctExamStudents +
      distinctAcademicStudents;

    const summaryParts: string[] = [];
    if (missingCheckinStudents.length > 0) {
      summaryParts.push(`ยังไม่เช็คอิน ${missingCheckinStudents.length} คน`);
    }
    if (infirmaryRestingCount > 0) {
      summaryParts.push(`อยู่ห้องพยาบาล ${infirmaryRestingCount} คน`);
    }
    if (missingCheckoutCount > 0) {
      summaryParts.push(`ยังไม่เช็คเอาท์ ${missingCheckoutCount} คน`);
    }
    if (activePickupPassesCount > 0) {
      summaryParts.push(`รอรับตัวผู้ปกครอง ${activePickupPassesCount} ราย`);
    }
    if (distinctExamStudents > 0) {
      summaryParts.push(`เสี่ยง มส. ${distinctExamStudents} คน`);
    }
    if (distinctAcademicStudents > 0) {
      summaryParts.push(`เสี่ยงติด ร/งานค้าง ${distinctAcademicStudents} คน`);
    }

    const displayRoom = roomKey.startsWith('/') ? bucket.room : roomKey;
    const summaryTitleTh = `📋 สรุปห้องประจำชั้น ${displayRoom} (${dateStr})`;
    const summaryBodyTh =
      summaryParts.length > 0
        ? `ห้อง ${displayRoom}: ${summaryParts.join(' • ')}`
        : `ห้อง ${displayRoom}: นักเรียนเรียบร้อยดี ไม่มีรายการแจ้งเตือนความเสี่ยงในวันนี้`;

    digests.push({
      roomKey,
      gradeLevel: bucket.gradeLevel,
      room: bucket.room,
      homeroomTeachers,
      totalStudentsCount: bucket.students.length,
      missingCheckinCount: missingCheckinStudents.length,
      missingCheckinStudents,
      infirmaryRestingCount,
      missingCheckoutCount,
      activePickupPassesCount,
      examRiskCount: distinctExamStudents,
      examRiskItems,
      academicRiskCount: distinctAcademicStudents,
      academicRiskItems,
      totalAlertsCount,
      summaryTitleTh,
      summaryBodyTh,
    });
  }

  return digests.sort((a, b) => b.totalAlertsCount - a.totalAlertsCount);
}
