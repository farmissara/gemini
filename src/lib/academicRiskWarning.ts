import type {
  Assignment,
  Course,
  GradeRecord,
  HomeworkSubmission,
  Student,
  Teacher,
  TimetableSlot,
} from '../types.ts';
import {
  normalizeAcademicRiskMinScorePercent,
  normalizeAcademicRiskMissingThreshold,
} from './attendanceAlertsLogic.ts';

export type AcademicRiskTier = 'safe' | 'warning' | 'critical';

export interface StudentCourseAcademicRisk {
  riskTier: AcademicRiskTier;
  isRiskR: boolean;
  totalAssignmentsCount: number;
  missingAssignmentsCount: number;
  overdueMissingCount: number;
  missingAssignmentTitles: string[];
  hasScoreData: boolean;
  formativeScorePercent: number | null;
  letterGrade?: string;
  reasonsTh: string[];
}

export interface AcademicRiskWarningItem {
  student: Student;
  course: Course;
  risk: StudentCourseAcademicRisk;
  subjectTeacherIds: string[];
  subjectTeacherNames: string[];
  homeroomTeacherIds: string[];
  homeroomTeacherNames: string[];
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
      return Boolean(
        gradeLower && roomLower && clsLower.includes(gradeLower) && normalizeRoomToken(cls).includes(roomLower),
      );
    }),
  );

  return {
    ids: matched.map((t) => t.id),
    names: matched.map((t) => t.fullNameTh || t.fullNameEn || 'ครูประจำชั้น'),
  };
}

export function calculateStudentCourseAcademicRisk(params: {
  student: Student;
  course: Course;
  assignments?: Assignment[];
  homeworkSubmissions?: HomeworkSubmission[];
  grades?: GradeRecord[];
  todayDateStr: string;
  missingAssignmentsThreshold?: number;
  minScorePercent?: number;
}): StudentCourseAcademicRisk {
  const {
    student,
    course,
    assignments = [],
    homeworkSubmissions = [],
    grades = [],
    todayDateStr,
  } = params;

  const missingThreshold = normalizeAcademicRiskMissingThreshold(params.missingAssignmentsThreshold);
  const minScorePercent = normalizeAcademicRiskMinScorePercent(params.minScorePercent);

  const courseAssignments = assignments.filter(
    (a) => a.courseId === course.id || (Boolean(a.courseCode) && a.courseCode === course.code),
  );

  const submittedAssignmentIds = new Set<string>();
  for (const sub of homeworkSubmissions) {
    if (!studentMatchesId(student, sub.studentId)) continue;
    if (sub.status === 'pending') continue;
    if (sub.assignmentId) submittedAssignmentIds.add(sub.assignmentId);
  }

  const missingAssignments: Assignment[] = [];
  let overdueMissingCount = 0;
  for (const a of courseAssignments) {
    const hasSubmittedViaArray =
      (a.submittedStudentIds || []).some((id) => studentMatchesId(student, id));
    const hasSubmittedViaSub = submittedAssignmentIds.has(a.id);
    if (!hasSubmittedViaArray && !hasSubmittedViaSub) {
      missingAssignments.push(a);
      const isOverdue = Boolean(a.dueDate && a.dueDate < todayDateStr) || a.status === 'closed';
      if (isOverdue) overdueMissingCount += 1;
    }
  }

  const grade = grades.find(
    (g) => g.courseId === course.id && studentMatchesId(student, g.studentId),
  );

  let hasScoreData = false;
  let formativeScorePercent: number | null = null;
  if (grade) {
    const preFinal = (Number(grade.midtermScore) || 0) + (Number(grade.assignmentScore) || 0) + (Number(grade.quizScore) || 0);
    const finalScore = Number(grade.finalScore) || 0;
    const totalScore = Number(grade.totalScore) || 0;
    if (finalScore > 0 || totalScore > 0) {
      hasScoreData = true;
      formativeScorePercent = Math.round(totalScore);
    } else if (preFinal > 0) {
      hasScoreData = true;
      formativeScorePercent = Math.round((preFinal / 60) * 100);
    }
  }

  const letterGrade = grade?.letterGrade?.trim();
  const isExplicitR = letterGrade === 'ร' || letterGrade === '0';
  const totalMissingCount = missingAssignments.length;

  const reasonsTh: string[] = [];
  if (letterGrade === 'ร') reasonsTh.push('ติด ร ในสมุดพกคะแนน');
  else if (letterGrade === '0') reasonsTh.push('ผลการเรียนปัจจุบัน 0');
  if (overdueMissingCount > 0) {
    reasonsTh.push(`ค้างส่งงานเลยกำหนด ${overdueMissingCount} ชิ้น`);
  } else if (totalMissingCount >= missingThreshold) {
    reasonsTh.push(`ยังไม่ส่งงาน ${totalMissingCount} ชิ้น`);
  }
  if (hasScoreData && formativeScorePercent !== null && formativeScorePercent < minScorePercent) {
    reasonsTh.push(`คะแนนเก็บสะสม ${formativeScorePercent}% (ต่ำกว่าเกณฑ์ ${minScorePercent}%)`);
  }

  let riskTier: AcademicRiskTier = 'safe';
  if (
    isExplicitR ||
    overdueMissingCount >= missingThreshold ||
    totalMissingCount >= missingThreshold + 1 ||
    (hasScoreData && formativeScorePercent !== null && formativeScorePercent < Math.max(20, minScorePercent - 10))
  ) {
    riskTier = 'critical';
  } else if (
    overdueMissingCount >= 1 ||
    totalMissingCount >= missingThreshold ||
    (hasScoreData && formativeScorePercent !== null && formativeScorePercent < minScorePercent)
  ) {
    riskTier = 'warning';
  }

  return {
    riskTier,
    isRiskR: riskTier === 'critical',
    totalAssignmentsCount: courseAssignments.length,
    missingAssignmentsCount: totalMissingCount,
    overdueMissingCount,
    missingAssignmentTitles: missingAssignments.map((a) => a.titleTh || a.titleEn || a.id),
    hasScoreData,
    formativeScorePercent,
    letterGrade,
    reasonsTh,
  };
}

export function evaluateSchoolAcademicRiskWarnings(params: {
  students: Student[];
  courses: Course[];
  assignments?: Assignment[];
  homeworkSubmissions?: HomeworkSubmission[];
  grades?: GradeRecord[];
  teachers?: Teacher[];
  timetableSlots?: TimetableSlot[];
  todayDateStr: string;
  missingAssignmentsThreshold?: number;
  minScorePercent?: number;
}): AcademicRiskWarningItem[] {
  const {
    students,
    courses,
    assignments = [],
    homeworkSubmissions = [],
    grades = [],
    teachers = [],
    timetableSlots = [],
    todayDateStr,
    missingAssignmentsThreshold,
    minScorePercent,
  } = params;

  const warnings: AcademicRiskWarningItem[] = [];

  for (const course of courses) {
    const courseSlots = timetableSlots.filter(
      (slot) => slot.courseId === course.id || slot.courseCode === course.code,
    );
    const subjectTeachers = resolveTeachersForCourse(course, teachers, courseSlots);

    for (const student of students) {
      if (student.status && student.status !== 'active') continue;

      const isEnrolled = Boolean(course.enrolledStudentIds?.includes(student.id));
      const hasGrade = grades.some(
        (g) => g.courseId === course.id && studentMatchesId(student, g.studentId),
      );
      const hasSub = homeworkSubmissions.some(
        (s) =>
          (s.courseCode === course.code || assignments.some((a) => a.id === s.assignmentId && a.courseId === course.id)) &&
          studentMatchesId(student, s.studentId),
      );
      const matchesCourseRoom = Boolean(course.room && roomsRoughlyMatch(course.room, student.room));
      const matchesSlotRoom = courseSlots.some(
        (slot) => slot.classRoom && roomsRoughlyMatch(slot.classRoom, student.room),
      );

      if (!isEnrolled && !hasGrade && !hasSub && !matchesCourseRoom && !matchesSlotRoom) {
        continue;
      }

      const risk = calculateStudentCourseAcademicRisk({
        student,
        course,
        assignments,
        homeworkSubmissions,
        grades,
        todayDateStr,
        missingAssignmentsThreshold,
        minScorePercent,
      });

      if (risk.riskTier === 'safe') continue;

      const homeroomTeachers = resolveHomeroomTeachersForStudent(student, teachers);
      warnings.push({
        student,
        course,
        risk,
        subjectTeacherIds: subjectTeachers.ids,
        subjectTeacherNames: subjectTeachers.names,
        homeroomTeacherIds: homeroomTeachers.ids,
        homeroomTeacherNames: homeroomTeachers.names,
      });
    }
  }

  return warnings.sort((a, b) => {
    if (a.risk.riskTier !== b.risk.riskTier) {
      return a.risk.riskTier === 'critical' ? -1 : 1;
    }
    if (a.risk.overdueMissingCount !== b.risk.overdueMissingCount) {
      return b.risk.overdueMissingCount - a.risk.overdueMissingCount;
    }
    return (a.risk.formativeScorePercent ?? 100) - (b.risk.formativeScorePercent ?? 100);
  });
}
