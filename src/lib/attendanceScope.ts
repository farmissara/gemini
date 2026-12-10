import {
  AttendanceRecord,
  AuthUser,
  Course,
  LeaveRequest,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
} from '../types';
import { extractShortThaiGradePrefix, normalizeTimetableRoomKey } from './timetableRoomMatch';
import { resolveSlotStudents } from './timetableAttendanceStatus';

export function resolveOwnStudent(currentUser: AuthUser | null | undefined, students: Student[]): Student | undefined {
  if (!currentUser || students.length === 0) return undefined;

  if (currentUser.studentRecordId) {
    const linkedStudent = students.find((s) => s.id === currentUser.studentRecordId);
    if (linkedStudent) return linkedStudent;
  }

  const byId = students.find((s) => s.id === currentUser.id);
  if (byId) return byId;

  if (currentUser.studentIdNumber) {
    const targetCode = currentUser.studentIdNumber.trim().toLowerCase();
    const byStudentCode = students.find((s) => (s.studentIdNumber || '').trim().toLowerCase() === targetCode);
    if (byStudentCode) return byStudentCode;
  }

  if (currentUser.role === 'parent' && currentUser.childrenStudentIds?.length) {
    const child = students.find((s) => currentUser.childrenStudentIds?.includes(s.id));
    if (child) return child;
  }

  const thName = (currentUser.fullNameTh || '').trim().toLocaleLowerCase();
  const enName = (currentUser.fullNameEn || '').trim().toLocaleLowerCase();
  const byName = students.find((s) => {
    const fullTh = `${s.firstNameTh} ${s.lastNameTh}`.trim().toLocaleLowerCase();
    const fullEn = `${s.firstNameEn} ${s.lastNameEn}`.trim().toLocaleLowerCase();
    return (
      (thName && thName === fullTh) ||
      (enName && enName === fullEn)
    );
  });
  if (byName) return byName;

  return undefined;
}

export function resolveOwnTeacher(currentUser: AuthUser | null | undefined, teachers: Teacher[]): Teacher | undefined {
  if (!currentUser || teachers.length === 0) return undefined;

  if (currentUser.teacherRecordId) {
    const linkedTeacher = teachers.find((t) => t.id === currentUser.teacherRecordId);
    if (linkedTeacher) return linkedTeacher;
  }

  const byId = teachers.find((t) => t.id === currentUser.id);
  if (byId) return byId;

  if (currentUser.teacherIdNumber) {
    const code = currentUser.teacherIdNumber.trim().toLowerCase();
    const byCode = teachers.find((t) => t.teacherIdNumber.trim().toLowerCase() === code);
    if (byCode) return byCode;
  }

  if (currentUser.email) {
    const email = currentUser.email.trim().toLowerCase();
    const byEmail = teachers.find((t) => t.email?.trim().toLowerCase() === email);
    if (byEmail) return byEmail;
  }

  return undefined;
}

function normalizeAssignedRoom(value: string): string {
  return normalizeTimetableRoomKey(value.replace(/\s*\([^)]*\)\s*$/, '').trim());
}

export function studentMatchesClassLabel(student: Student, classLabel: string): boolean {
  const target = normalizeAssignedRoom(classLabel);
  if (!target) return false;

  const room = (student.room || '').trim();
  const shortGrade = extractShortThaiGradePrefix(student.gradeLevel || '');
  const labels = [room, ...(student.enrolledRooms || [])];
  if (room && student.gradeLevel) {
    labels.push(`${student.gradeLevel}/${room}`);
    if (shortGrade) {
      labels.push(`${shortGrade}/${room}`);
      const strippedRoom = room.replace(/^(?:ห้องเรียน|ห้อง|room|class)\s*/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (strippedRoom) {
        labels.push(strippedRoom);
        labels.push(`${shortGrade}/${strippedRoom}`);
        labels.push(`${shortGrade} ${strippedRoom}`);
      }
    }
  }

  return labels.some((label) => {
    const normalized = normalizeAssignedRoom(label);
    return Boolean(normalized && normalized === target);
  });
}

export function getTeacherHomeroomStudents(
  currentUser: AuthUser | null | undefined,
  teachers: Teacher[],
  students: Student[]
): Student[] {
  if (currentUser?.role !== 'teacher') return students;

  const teacher = resolveOwnTeacher(currentUser, teachers);
  const classLabels = teacher?.homeroomClasses || [];
  if (classLabels.length === 0) return [];

  const schoolId = teacher?.schoolId || currentUser.schoolId;
  return students.filter((student) => {
    if (schoolId && student.schoolId && student.schoolId !== schoolId) return false;
    return classLabels.some((classLabel) => studentMatchesClassLabel(student, classLabel));
  });
}

export function getCourseRosterStudentIds(course: Course, students: Student[]): string[] {
  const studentsById = new Map(
    students
      .filter((student) => !course.schoolId || !student.schoolId || student.schoolId === course.schoolId)
      .map((student) => [student.id, student])
  );
  if (course.enrolledStudentIds.length > 0) {
    return course.enrolledStudentIds.filter((studentId) => studentsById.has(studentId));
  }
  if (!course.room) return [];
  return students
    .filter((student) => studentsById.has(student.id) && studentMatchesClassLabel(student, course.room))
    .map((student) => student.id);
}

export function filterPeriodAttendanceForCourses(
  records: PeriodAttendanceRecord[],
  courses: Course[],
  students: Student[]
): PeriodAttendanceRecord[] {
  const allowedStudentIdsByCourse = new Map(
    courses.map((course) => [course.id, new Set(getCourseRosterStudentIds(course, students))])
  );
  return records.filter((record) => allowedStudentIdsByCourse.get(record.courseId)?.has(record.studentId));
}

export function filterPeriodAttendanceForTeacherScope(
  records: PeriodAttendanceRecord[],
  courses: Course[],
  allowedStudentIds: ReadonlySet<string>,
  additionalCourseKeys: readonly string[] = []
): PeriodAttendanceRecord[] {
  const allowedCourseKeys = new Set(
    [...courses.flatMap((course) => [course.id, course.code]), ...additionalCourseKeys]
      .map((key) => key.trim().toLocaleLowerCase())
      .filter(Boolean)
  );
  return records.filter((record) =>
    allowedStudentIds.has(record.studentId) &&
    (
      allowedCourseKeys.has(record.courseId.trim().toLocaleLowerCase()) ||
      allowedCourseKeys.has((record.courseCode || '').trim().toLocaleLowerCase())
    )
  );
}

export function buildTeacherPeriodAttendanceScope(
  slots: readonly TimetableSlot[],
  courses: Course[],
  students: Student[],
  initialStudentIds: ReadonlySet<string>
): { studentIds: Set<string>; courseKeys: string[] } {
  const studentIds = new Set(initialStudentIds);
  const courseKeys = new Set<string>();
  const resolvedRosterKeys = new Set<string>();

  slots.forEach((slot) => {
    [slot.courseId, slot.courseCode].forEach((key) => {
      if (key?.trim()) courseKeys.add(key.trim());
    });

    const rosterKey = [slot.schoolId, slot.courseId, slot.courseCode, slot.classRoom, slot.room].join('|');
    if (resolvedRosterKeys.has(rosterKey)) return;
    resolvedRosterKeys.add(rosterKey);

    resolveSlotStudents(slot, courses, students).forEach((student) => {
      studentIds.add(student.id);
      studentIds.add(student.studentIdNumber);
    });
  });

  return { studentIds, courseKeys: Array.from(courseKeys) };
}

export interface CurrentUserAttendanceProfile {
  targetId: string;
  userName: string;
  userRoleLabel: string;
  departmentOrRoom: string;
  avatarUrl: string;
  userType: 'student' | 'teacher';
  idNumber: string;
  isSelf: boolean;
  isLinkedToStudentRecord: boolean;
  isLinkedToTeacherRecord: boolean;
  linkedStudent?: Student;
  linkedTeacher?: Teacher;
}

export function resolveCurrentUserAttendanceProfile(
  currentUser: AuthUser | null | undefined,
  teachers: Teacher[] = [],
  students: Student[] = []
): CurrentUserAttendanceProfile {
  if (!currentUser) {
    const fallbackStudent = students[0];
    return {
      targetId: fallbackStudent?.id || '',
      userName: fallbackStudent ? `${fallbackStudent.firstNameTh} ${fallbackStudent.lastNameTh}` : 'ผู้ใช้งานทั่วไป',
      userRoleLabel: fallbackStudent ? `นักเรียน (${fallbackStudent.gradeLevel} ห้อง ${fallbackStudent.room})` : 'นักเรียน',
      departmentOrRoom: fallbackStudent?.room || '401',
      avatarUrl: fallbackStudent?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200',
      userType: 'student',
      idNumber: fallbackStudent?.studentIdNumber || 'STU-001',
      isSelf: false,
      isLinkedToStudentRecord: Boolean(fallbackStudent),
      isLinkedToTeacherRecord: false,
      linkedStudent: fallbackStudent,
    };
  }

  // 1. Student User
  if (currentUser.role === 'student') {
    const ownStudent = resolveOwnStudent(currentUser, students);
    const targetId = ownStudent?.id || currentUser.studentRecordId || currentUser.id;
    const userName = currentUser.fullNameTh || (ownStudent ? `${ownStudent.firstNameTh} ${ownStudent.lastNameTh}` : 'นักเรียน');
    const userRoleLabel = ownStudent
      ? `นักเรียน (${ownStudent.gradeLevel} ห้อง ${ownStudent.room})`
      : `นักเรียน (${currentUser.gradeLevel || 'ม.4'} ห้อง ${currentUser.room || '401'})`;
    const departmentOrRoom = ownStudent?.room || currentUser.room || 'ห้องเรียน';
    const avatarUrl = currentUser.avatarUrl || ownStudent?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200';
    const idNumber = ownStudent?.studentIdNumber || currentUser.studentIdNumber || currentUser.id;

    return {
      targetId,
      userName,
      userRoleLabel,
      departmentOrRoom,
      avatarUrl,
      userType: 'student',
      idNumber,
      isSelf: true,
      isLinkedToStudentRecord: Boolean(ownStudent),
      isLinkedToTeacherRecord: false,
      linkedStudent: ownStudent,
    };
  }

  // 2. Teacher User
  if (currentUser.role === 'teacher') {
    const ownTeacher = resolveOwnTeacher(currentUser, teachers);
    const targetId = ownTeacher?.id || currentUser.id;
    const userName = currentUser.fullNameTh || ownTeacher?.fullNameTh || 'อาจารย์';
    const userRoleLabel = ownTeacher?.academicStanding || currentUser.academicStanding || 'ครูผู้สอน';
    const departmentOrRoom = ownTeacher?.department || currentUser.department || 'กลุ่มสาระการเรียนรู้';
    const avatarUrl = currentUser.avatarUrl || ownTeacher?.avatarUrl || 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200';
    const idNumber = ownTeacher?.teacherIdNumber || currentUser.teacherIdNumber || currentUser.id;

    return {
      targetId,
      userName,
      userRoleLabel,
      departmentOrRoom,
      avatarUrl,
      userType: 'teacher',
      idNumber,
      isSelf: true,
      isLinkedToStudentRecord: false,
      isLinkedToTeacherRecord: Boolean(ownTeacher),
      linkedTeacher: ownTeacher,
    };
  }

  // 3. Super Admin & Admin User
  if (currentUser.role === 'super_admin' || currentUser.role === 'admin') {
    const linkedTeacher = resolveOwnTeacher(currentUser, teachers);
    const targetId = currentUser.id || linkedTeacher?.id || 'adm-1';
    const userName = currentUser.fullNameTh || 'ผู้ดูแลระบบ';
    const userRoleLabel = currentUser.role === 'super_admin'
      ? 'ผู้ดูแลระบบสูงสุด (Super Admin)'
      : 'ผู้บริหาร / ผู้ดูแลระบบ (Admin)';
    const departmentOrRoom = currentUser.department || linkedTeacher?.department || 'ฝ่ายบริหารและวิชาการ';
    const avatarUrl = currentUser.avatarUrl || linkedTeacher?.avatarUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200';
    const idNumber = currentUser.teacherIdNumber || linkedTeacher?.teacherIdNumber || currentUser.id;

    return {
      targetId,
      userName,
      userRoleLabel,
      departmentOrRoom,
      avatarUrl,
      userType: 'teacher', // Stored under faculty/staff category in DB
      idNumber,
      isSelf: true,
      isLinkedToStudentRecord: false,
      isLinkedToTeacherRecord: Boolean(linkedTeacher),
      linkedTeacher,
    };
  }

  // 4. Parent User
  const ownStudent = resolveOwnStudent(currentUser, students);
  return {
    targetId: ownStudent?.id || currentUser.id,
    userName: currentUser.fullNameTh || 'ผู้ปกครอง',
    userRoleLabel: ownStudent ? `ผู้ปกครองของ ${ownStudent.firstNameTh}` : 'ผู้ปกครอง',
    departmentOrRoom: ownStudent ? `ห้อง ${ownStudent.room}` : 'ผู้ปกครอง',
    avatarUrl: currentUser.avatarUrl || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200',
    userType: 'student',
    idNumber: ownStudent?.studentIdNumber || currentUser.id,
    isSelf: true,
    isLinkedToStudentRecord: Boolean(ownStudent),
    isLinkedToTeacherRecord: false,
    linkedStudent: ownStudent,
  };
}

export function isRestrictedAttendanceViewer(currentUser: AuthUser | null | undefined): boolean {
  return currentUser?.role === 'student' || currentUser?.role === 'parent';
}

export function resolveLinkedStudentsForUser(
  currentUser: AuthUser | null | undefined,
  students: Student[]
): Student[] {
  if (!currentUser) return [];
  if (currentUser.role !== 'student' && currentUser.role !== 'parent') {
    return students;
  }

  if (currentUser.role === 'student') {
    const own = resolveOwnStudent(currentUser, students);
    return own ? [own] : [];
  }

  // Parent strict scoping: match by explicit childrenStudentIds, studentRecordId, or verified guardianEmail
  const linkedMap = new Map<string, Student>();
  if (currentUser.childrenStudentIds?.length) {
    const idSet = new Set(currentUser.childrenStudentIds);
    students.forEach((s) => {
      if (idSet.has(s.id)) linkedMap.set(s.id, s);
    });
  }
  if (currentUser.studentRecordId) {
    const matched = students.find((s) => s.id === currentUser.studentRecordId);
    if (matched) linkedMap.set(matched.id, matched);
  }
  const userEmail = (currentUser.email || '').trim().toLowerCase();
  if (userEmail) {
    students.forEach((s) => {
      const primaryGuardianEmail = (s.guardianEmail || '').trim().toLowerCase();
      const extraGuardianMatch = s.guardians?.some(
        (g) => (g.email || '').trim().toLowerCase() === userEmail
      );
      if ((primaryGuardianEmail && primaryGuardianEmail === userEmail) || extraGuardianMatch) {
        linkedMap.set(s.id, s);
      }
    });
  }
  return Array.from(linkedMap.values());
}

export function isAllowedProgramModeForRole(
  role: AuthUser['role'] | undefined,
  mode: 'school_erp' | 'lms_classroom' | 'parent_portal'
): boolean {
  if (!role || role === 'super_admin') {
    return true;
  }
  if (role === 'admin' || role === 'teacher') {
    return mode === 'school_erp' || mode === 'lms_classroom';
  }
  if (role === 'student') {
    // Students can only stay in their student dashboard/tabs or virtual LMS (never parent_portal)
    return mode === 'school_erp' || mode === 'lms_classroom';
  }
  if (role === 'parent') {
    // Parents are strictly locked to Parent Portal
    return mode === 'parent_portal';
  }
  return true;
}

export function getAllowedStudentScope(
  currentUser: AuthUser | null | undefined,
  students: Student[]
): { restricted: boolean; allowedStudents: Student[]; allowedIds: Set<string>; ownStudent?: Student } {
  if (!currentUser || !isRestrictedAttendanceViewer(currentUser)) {
    return {
      restricted: false,
      allowedStudents: students,
      allowedIds: new Set(students.map((s) => s.id)),
      ownStudent: undefined,
    };
  }

  if (currentUser.role === 'parent') {
    const children = resolveLinkedStudentsForUser(currentUser, students);
    const allowedIds = new Set<string>();
    children.forEach((child) => {
      allowedIds.add(child.id);
      if (child.studentIdNumber) allowedIds.add(child.studentIdNumber);
    });
    return {
      restricted: true,
      allowedStudents: children,
      allowedIds,
      ownStudent: children[0],
    };
  }

  const ownStudent = resolveOwnStudent(currentUser, students);
  const allowedStudents = ownStudent ? [ownStudent] : [];
  const allowedIds = new Set<string>([currentUser.id]);
  if (ownStudent) {
    allowedIds.add(ownStudent.id);
    if (ownStudent.studentIdNumber) {
      allowedIds.add(ownStudent.studentIdNumber);
    }
  }
  if (currentUser.studentIdNumber) {
    allowedIds.add(currentUser.studentIdNumber);
  }

  return {
    restricted: true,
    allowedStudents,
    allowedIds,
    ownStudent,
  };
}

export function filterAttendanceForUser(
  records: AttendanceRecord[],
  currentUser: AuthUser | null | undefined,
  students: Student[]
): AttendanceRecord[] {
  const scope = getAllowedStudentScope(currentUser, students);
  if (!scope.restricted) return records;

  return records.filter((rec) => {
    if (rec.userType === 'teacher') return false;
    if (scope.allowedIds.has(rec.studentId)) return true;
    const recName = (rec.userName || '').trim().toLowerCase();
    return scope.allowedStudents.some((s) => {
      const fullTh = `${s.firstNameTh} ${s.lastNameTh}`.trim().toLowerCase();
      return recName && fullTh && recName.includes(fullTh);
    });
  });
}

export function filterLeaveRequestsForUser(
  requests: LeaveRequest[],
  currentUser: AuthUser | null | undefined,
  students: Student[]
): LeaveRequest[] {
  const scope = getAllowedStudentScope(currentUser, students);
  if (!scope.restricted) return requests;

  return requests.filter((req) => {
    if (req.userRole === 'teacher') return false;
    if (scope.allowedIds.has(req.userId)) return true;
    const reqName = (req.userName || '').trim().toLowerCase();
    return scope.allowedStudents.some((s) => {
      const fullTh = `${s.firstNameTh} ${s.lastNameTh}`.trim().toLowerCase();
      return reqName && fullTh && recNameMatch(reqName, fullTh);
    });
  });
}

function recNameMatch(a: string, b: string): boolean {
  return Boolean(a && b && a.includes(b));
}

export function filterPeriodAttendanceForUser(
  records: PeriodAttendanceRecord[],
  currentUser: AuthUser | null | undefined,
  students: Student[]
): PeriodAttendanceRecord[] {
  const scope = getAllowedStudentScope(currentUser, students);
  if (!scope.restricted) return records;

  return records.filter((rec) => scope.allowedIds.has(rec.studentId));
}

export function collectStaffAttendanceIds(
  currentUser: AuthUser | null | undefined,
  teachers: Teacher[]
): Set<string> {
  const ids = new Set<string>();
  const ownTeacher = resolveOwnTeacher(currentUser, teachers);
  if (currentUser?.id) ids.add(currentUser.id);
  if (currentUser?.teacherRecordId) ids.add(currentUser.teacherRecordId);
  if (currentUser?.teacherIdNumber) ids.add(currentUser.teacherIdNumber);
  if (ownTeacher?.id) ids.add(ownTeacher.id);
  if (ownTeacher?.teacherIdNumber) ids.add(ownTeacher.teacherIdNumber);
  return ids;
}

export function filterAttendanceForTeacherScope(
  records: AttendanceRecord[],
  currentUser: AuthUser | null | undefined,
  teachers: Teacher[],
  teacherStudentIds: Iterable<string>
): AttendanceRecord[] {
  const studentIdSet =
    teacherStudentIds instanceof Set ? teacherStudentIds : new Set(teacherStudentIds);
  const ownStaffIds = collectStaffAttendanceIds(currentUser, teachers);

  return records.filter(
    (record) =>
      studentIdSet.has(record.studentId) ||
      ownStaffIds.has(record.studentId) ||
      Boolean(record.teacherId && ownStaffIds.has(record.teacherId))
  );
}

