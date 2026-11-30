import type {
  AttendanceCheckType,
  AttendanceRecord,
  LeaveRequest,
  Student,
  Teacher,
} from '../types';
import { resolveStudentGateStatusForDate } from './timetableAttendanceStatus';
import { normalizeTeacherName } from './timetableTeachers';

export type MonitorAudienceScope = 'all' | 'students' | 'teachers';
export type MonitorSummaryCategory = 'present' | 'late' | 'leave' | 'absent';

export interface MonitorPersonSummaryItem {
  id: string;
  personType: 'student' | 'teacher';
  name: string;
  subtitle: string;
  avatarUrl?: string;
  category: MonitorSummaryCategory;
  isExplicitAbsent?: boolean;
  hasPendingLeave?: boolean;
  checkInTime?: string;
  checkOutTime?: string;
  checkInRecord?: AttendanceRecord;
  checkOutRecord?: AttendanceRecord;
  leave?: LeaveRequest;
  guardianPhone?: string;
  phone?: string;
}

export interface MonitorEventItem {
  id: string;
  record: AttendanceRecord;
  personType: 'student' | 'teacher';
  personName: string;
  departmentOrRoom: string;
  recordType: AttendanceCheckType;
  status: AttendanceRecord['status'];
  timeLabel: string;
  photoSource?: string;
  avatarUrl?: string;
}

export interface SchoolMonitorSummaryCounts {
  total: number;
  attended: number;
  present: number;
  late: number;
  leave: number;
  absent: number;
  rate: number;
}

export interface SchoolAttendanceMonitorSnapshot {
  date: string;
  counts: {
    all: SchoolMonitorSummaryCounts;
    students: SchoolMonitorSummaryCounts;
    teachers: SchoolMonitorSummaryCounts;
  };
  people: MonitorPersonSummaryItem[];
  events: MonitorEventItem[];
}

function buildCounts(items: MonitorPersonSummaryItem[]): SchoolMonitorSummaryCounts {
  let present = 0;
  let late = 0;
  let leave = 0;
  let absent = 0;

  for (const item of items) {
    if (item.category === 'present') present += 1;
    else if (item.category === 'late') late += 1;
    else if (item.category === 'leave') leave += 1;
    else absent += 1;
  }

  const total = items.length;
  const attended = present + late;
  const rate = total > 0 ? Math.min(100, Math.round((attended / total) * 100)) : 0;

  return {
    total,
    attended,
    present,
    late,
    leave,
    absent,
    rate,
  };
}

function normalizeText(value?: string | null): string {
  return (value || '').trim().toLowerCase();
}

const TEACHER_ROLE_PREFIX_RE =
  /^(ครู|อาจารย์|ผู้บริหาร|ผู้ดูแลระบบ|บุคลากร|รองผู้อำนวยการ|ผู้อำนวยการ|staff|teacher|admin|super_admin)/i;
const TEACHER_REMARKS_RE =
  /^(ครู|อาจารย์|ผู้บริหาร|ผู้ดูแลระบบ|บุคลากร|รองผู้อำนวยการ|ผู้อำนวยการ)|บันทึกเช็คชื่อแทนครู/;

interface RosterLookup {
  studentById: Map<string, Student>;
  studentByCode: Map<string, Student>;
  studentByName: Map<string, Student>;
  teacherByToken: Map<string, Teacher>;
  teacherByName: Map<string, Teacher>;
}

function buildRosterLookup(students: Student[], teachers: Teacher[]): RosterLookup {
  const studentById = new Map<string, Student>();
  const studentByCode = new Map<string, Student>();
  const studentByName = new Map<string, Student>();

  for (const stu of students) {
    studentById.set(stu.id, stu);
    if (stu.studentIdNumber) studentByCode.set(normalizeText(stu.studentIdNumber), stu);
    const fullTh = normalizeTeacherName(`${stu.firstNameTh} ${stu.lastNameTh}`);
    if (fullTh && !studentByName.has(fullTh)) studentByName.set(fullTh, stu);
  }

  const teacherByToken = new Map<string, Teacher>();
  const teacherByName = new Map<string, Teacher>();

  for (const teacher of teachers) {
    if (teacher.id) teacherByToken.set(normalizeText(teacher.id), teacher);
    if (teacher.teacherIdNumber) teacherByToken.set(normalizeText(teacher.teacherIdNumber), teacher);
    const fullTh = normalizeTeacherName(teacher.fullNameTh || '');
    if (fullTh && !teacherByName.has(fullTh)) teacherByName.set(fullTh, teacher);
    const fullEn = normalizeTeacherName(teacher.fullNameEn || '');
    if (fullEn && !teacherByName.has(fullEn)) teacherByName.set(fullEn, teacher);
  }

  return { studentById, studentByCode, studentByName, teacherByToken, teacherByName };
}

function resolveRecordPerson(
  rec: AttendanceRecord,
  lookup: RosterLookup
): { isTeacher: boolean; matchedTeacher?: Teacher; matchedStudent?: Student } {
  const recNameNorm = normalizeTeacherName(rec.userName || '');
  const recStudentNorm = normalizeText(rec.studentId);
  const recTeacherNorm = normalizeText(rec.teacherId);

  if (rec.userType === 'teacher' || Boolean(rec.teacherId)) {
    const matchedTeacher =
      lookup.teacherByToken.get(recTeacherNorm) ||
      lookup.teacherByToken.get(recStudentNorm) ||
      (recNameNorm ? lookup.teacherByName.get(recNameNorm) : undefined);
    return { isTeacher: true, matchedTeacher };
  }

  if (rec.userType === 'student') {
    const matchedStudent =
      lookup.studentById.get(rec.studentId) ||
      lookup.studentByCode.get(recStudentNorm) ||
      (recNameNorm ? lookup.studentByName.get(recNameNorm) : undefined);
    return { isTeacher: false, matchedStudent };
  }

  // userType omitted (e.g., hydrated from Supabase `attendance` table)
  const directStudent =
    lookup.studentById.get(rec.studentId) ||
    lookup.studentByCode.get(recStudentNorm);
  if (directStudent) {
    return { isTeacher: false, matchedStudent: directStudent };
  }

  const directTeacher =
    lookup.teacherByToken.get(recStudentNorm) ||
    (recNameNorm && !lookup.studentByName.has(recNameNorm) ? lookup.teacherByName.get(recNameNorm) : undefined);
  if (directTeacher) {
    return { isTeacher: true, matchedTeacher: directTeacher };
  }

  if (
    TEACHER_ROLE_PREFIX_RE.test((rec.userRole || '').trim()) ||
    TEACHER_REMARKS_RE.test((rec.remarks || '').trim())
  ) {
    const fallbackTeacher = recNameNorm ? lookup.teacherByName.get(recNameNorm) : undefined;
    return { isTeacher: true, matchedTeacher: fallbackTeacher };
  }

  const nameStudent = recNameNorm ? lookup.studentByName.get(recNameNorm) : undefined;
  return { isTeacher: false, matchedStudent: nameStudent };
}

export function enrichAttendanceRecordsFromRosters(
  records: AttendanceRecord[],
  students: Student[],
  teachers: Teacher[]
): AttendanceRecord[] {
  if (records.length === 0) return records;
  const lookup = buildRosterLookup(students, teachers);
  return records.map((rec) => {
    const { isTeacher, matchedTeacher, matchedStudent } = resolveRecordPerson(rec, lookup);
    if (isTeacher) {
      const nextTeacherId = rec.teacherId || matchedTeacher?.id;
      const nextDept = rec.userDepartmentOrRoom || matchedTeacher?.department || undefined;
      const nextRole = rec.userRole || matchedTeacher?.academicStanding || 'ครู/บุคลากร';
      const nextAvatar = rec.userAvatar || matchedTeacher?.avatarUrl;
      if (
        rec.userType === 'teacher' &&
        rec.teacherId === nextTeacherId &&
        rec.userDepartmentOrRoom === nextDept &&
        rec.userRole === nextRole &&
        rec.userAvatar === nextAvatar
      ) {
        return rec;
      }
      return {
        ...rec,
        userType: 'teacher',
        ...(nextTeacherId ? { teacherId: nextTeacherId } : {}),
        ...(nextDept ? { userDepartmentOrRoom: nextDept } : {}),
        ...(nextRole ? { userRole: nextRole } : {}),
        ...(nextAvatar ? { userAvatar: nextAvatar } : {}),
      };
    }

    if (matchedStudent && !rec.userType) {
      const nextDept =
        rec.userDepartmentOrRoom ||
        [matchedStudent.gradeLevel, matchedStudent.room].filter(Boolean).join(' · ') ||
        undefined;
      const nextAvatar = rec.userAvatar || matchedStudent.avatarUrl;
      return {
        ...rec,
        userType: 'student',
        ...(nextDept ? { userDepartmentOrRoom: nextDept } : {}),
        ...(nextAvatar ? { userAvatar: nextAvatar } : {}),
      };
    }

    return rec;
  });
}

function findLatestRecord(records: AttendanceRecord[]): AttendanceRecord | undefined {
  if (records.length === 0) return undefined;
  return records
    .slice()
    .sort((a, b) => (b.time || '').localeCompare(a.time || ''))[0];
}

function findStudentCheckOutRecord(
  student: Student,
  dateStr: string,
  attendance: AttendanceRecord[]
): AttendanceRecord | undefined {
  const stuId = student.id;
  const stuCode = normalizeText(student.studentIdNumber);
  const stuName = normalizeText(`${student.firstNameTh} ${student.lastNameTh}`);

  const matches = attendance.filter((rec) => {
    if (rec.date !== dateStr) return false;
    if (rec.userType === 'teacher') return false;
    if (rec.recordType !== 'check_out') return false;
    if (rec.studentId === stuId) return true;
    if (stuCode && normalizeText(rec.studentId) === stuCode) return true;
    const recName = normalizeText(rec.userName);
    return Boolean(stuName && recName && recName === stuName);
  });

  return findLatestRecord(matches);
}

function findStudentLeaveForDate(
  student: Student,
  dateStr: string,
  leaveRequests: LeaveRequest[]
): LeaveRequest | undefined {
  const stuId = student.id;
  const stuCode = normalizeText(student.studentIdNumber);
  const stuName = normalizeText(`${student.firstNameTh} ${student.lastNameTh}`);

  const matching = leaveRequests.filter((req) => {
    if (req.userRole !== 'student') return false;
    if (req.status === 'rejected') return false;
    if (req.startDate > dateStr || (req.endDate || req.startDate) < dateStr) return false;
    if (req.userId === stuId) return true;
    if (stuCode && normalizeText(req.userId) === stuCode) return true;
    const reqName = normalizeText(req.userName);
    return Boolean(stuName && reqName && reqName === stuName);
  });

  return matching.find((req) => req.status === 'approved') || matching[0];
}

function collectTeacherIdTokens(teacher: Teacher): Set<string> {
  const tokens = new Set<string>();
  if (teacher.id) tokens.add(normalizeText(teacher.id));
  if (teacher.teacherIdNumber) tokens.add(normalizeText(teacher.teacherIdNumber));
  return tokens;
}

function recordMatchesTeacher(rec: AttendanceRecord, teacher: Teacher, idTokens: Set<string>): boolean {
  if (rec.teacherId && idTokens.has(normalizeText(rec.teacherId))) return true;
  if (rec.studentId && idTokens.has(normalizeText(rec.studentId))) return true;
  const teacherNorm = normalizeTeacherName(teacher.fullNameTh);
  return Boolean(teacherNorm && normalizeTeacherName(rec.userName || '') === teacherNorm);
}

function findTeacherLeaveForDate(
  teacher: Teacher,
  idTokens: Set<string>,
  dateStr: string,
  leaveRequests: LeaveRequest[]
): LeaveRequest | undefined {
  const teacherNorm = normalizeTeacherName(teacher.fullNameTh);
  const matching = leaveRequests.filter((req) => {
    if (req.userRole !== 'teacher') return false;
    if (req.status === 'rejected') return false;
    if (req.startDate > dateStr || (req.endDate || req.startDate) < dateStr) return false;
    if (req.userId && idTokens.has(normalizeText(req.userId))) return true;
    return Boolean(teacherNorm && normalizeTeacherName(req.userName || '') === teacherNorm);
  });

  return matching.find((req) => req.status === 'approved') || matching[0];
}

export function buildSchoolAttendanceMonitorSnapshot(params: {
  date: string;
  students: Student[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
}): SchoolAttendanceMonitorSnapshot {
  const { date, students, teachers, attendance, leaveRequests } = params;

  const activeStudents = students.filter((s) => s.status === 'active');
  const studentList = activeStudents.length > 0 ? activeStudents : students;

  const lookup = buildRosterLookup(students, teachers);
  const dateAttendanceRaw = attendance.filter((rec) => rec.date === date);
  const resolvedByRecord = new Map<AttendanceRecord, ReturnType<typeof resolveRecordPerson>>();
  const dateAttendance = dateAttendanceRaw.map((rec) => {
    const resolved = resolveRecordPerson(rec, lookup);
    const enriched = resolved.isTeacher
      ? {
          ...rec,
          userType: 'teacher' as const,
          teacherId: rec.teacherId || resolved.matchedTeacher?.id,
        }
      : rec;
    resolvedByRecord.set(enriched, resolved);
    return enriched;
  });

  // 1. Build Student Person Summary
  const studentPeople: MonitorPersonSummaryItem[] = studentList.map((stu) => {
    const gate = resolveStudentGateStatusForDate(stu, date, dateAttendance);
    const explicitOut = findStudentCheckOutRecord(stu, date, dateAttendance);
    const checkOutTime =
      explicitOut?.time?.slice(0, 5) ||
      (gate.record?.checkOutTime ? gate.record.checkOutTime.slice(0, 5) : undefined);
    const leave = findStudentLeaveForDate(stu, date, leaveRequests);

    let category: MonitorSummaryCategory = 'absent';
    let isExplicitAbsent = false;
    let hasPendingLeave = false;

    if (gate.status === 'present') {
      category = 'present';
    } else if (gate.status === 'late') {
      category = 'late';
    } else if (leave?.status === 'approved' || gate.status === 'leave') {
      category = 'leave';
    } else {
      category = 'absent';
      isExplicitAbsent = gate.status === 'absent';
      hasPendingLeave = leave?.status === 'pending';
    }

    const subtitleParts = [stu.gradeLevel, stu.room].filter(Boolean);
    return {
      id: `stu:${stu.id}`,
      personType: 'student',
      name: `${stu.firstNameTh} ${stu.lastNameTh}`.trim() || `${stu.firstNameEn} ${stu.lastNameEn}`.trim(),
      subtitle: subtitleParts.join(' · ') || stu.studentIdNumber || '-',
      avatarUrl: stu.avatarUrl,
      category,
      isExplicitAbsent,
      hasPendingLeave,
      checkInTime: gate.time,
      checkOutTime,
      checkInRecord: gate.record,
      checkOutRecord: explicitOut,
      leave,
      guardianPhone: stu.guardianPhone,
    };
  });

  // 2. Build Teacher / Staff Person Summary
  const matchedTeacherRecordIds = new Set<string>();
  const teacherPeople: MonitorPersonSummaryItem[] = teachers.map((teacher) => {
    const idTokens = collectTeacherIdTokens(teacher);
    const teacherRecords = dateAttendance.filter((rec) => {
      const resolved = resolvedByRecord.get(rec);
      return Boolean(resolved?.isTeacher) && recordMatchesTeacher(rec, teacher, idTokens);
    });
    teacherRecords.forEach((rec) => matchedTeacherRecordIds.add(rec.id));

    const checkIns = teacherRecords.filter((rec) => (rec.recordType || 'check_in') === 'check_in');
    const checkOuts = teacherRecords.filter((rec) => rec.recordType === 'check_out');

    const preferredIn =
      checkIns.find((r) => r.status === 'present') ||
      checkIns.find((r) => r.status === 'late') ||
      checkIns[0];
    const latestOut = findLatestRecord(checkOuts);
    const checkOutTime =
      latestOut?.time?.slice(0, 5) ||
      (preferredIn?.checkOutTime ? preferredIn.checkOutTime.slice(0, 5) : undefined);

    const leave = findTeacherLeaveForDate(teacher, idTokens, date, leaveRequests);

    let category: MonitorSummaryCategory = 'absent';
    let isExplicitAbsent = false;
    let hasPendingLeave = false;

    if (preferredIn?.status === 'present') {
      category = 'present';
    } else if (preferredIn?.status === 'late') {
      category = 'late';
    } else if (
      leave?.status === 'approved' ||
      preferredIn?.status === 'sick' ||
      preferredIn?.status === 'leave'
    ) {
      category = 'leave';
    } else {
      category = 'absent';
      isExplicitAbsent = preferredIn?.status === 'absent';
      hasPendingLeave = leave?.status === 'pending';
    }

    return {
      id: `tch:${teacher.id}`,
      personType: 'teacher',
      name: teacher.fullNameTh || teacher.fullNameEn || '-',
      subtitle: teacher.department || teacher.academicStanding || 'ครู/บุคลากร',
      avatarUrl: teacher.avatarUrl,
      category,
      isExplicitAbsent,
      hasPendingLeave,
      checkInTime: preferredIn?.time ? preferredIn.time.slice(0, 5) : undefined,
      checkOutTime,
      checkInRecord: preferredIn,
      checkOutRecord: latestOut,
      leave,
      phone: teacher.phone,
    };
  });

  // Include admin / unlinked staff check-ins on that date if they aren't in the teachers roster
  const extraStaffByKey = new Map<string, AttendanceRecord[]>();
  for (const rec of dateAttendance) {
    const resolved = resolvedByRecord.get(rec);
    if (!resolved?.isTeacher || matchedTeacherRecordIds.has(rec.id)) continue;
    const key = rec.teacherId || rec.studentId || rec.userName || rec.id;
    const existing = extraStaffByKey.get(key) || [];
    existing.push(rec);
    extraStaffByKey.set(key, existing);
  }

  for (const [key, records] of extraStaffByKey.entries()) {
    const checkIns = records.filter((r) => (r.recordType || 'check_in') === 'check_in');
    const checkOuts = records.filter((r) => r.recordType === 'check_out');
    const preferredIn =
      checkIns.find((r) => r.status === 'present') ||
      checkIns.find((r) => r.status === 'late') ||
      checkIns[0] ||
      records[0];
    const latestOut = findLatestRecord(checkOuts);
    const category: MonitorSummaryCategory =
      preferredIn.status === 'present'
        ? 'present'
        : preferredIn.status === 'late'
          ? 'late'
          : preferredIn.status === 'sick' || preferredIn.status === 'leave'
            ? 'leave'
            : 'absent';

    teacherPeople.push({
      id: `staff:${key}`,
      personType: 'teacher',
      name: preferredIn.userName || 'บุคลากร',
      subtitle: preferredIn.userDepartmentOrRoom || preferredIn.userRole || 'บุคลากร',
      avatarUrl: preferredIn.userAvatar,
      category,
      isExplicitAbsent: preferredIn.status === 'absent',
      checkInTime:
        (preferredIn.recordType || 'check_in') === 'check_in' && preferredIn.time
          ? preferredIn.time.slice(0, 5)
          : undefined,
      checkOutTime: latestOut?.time?.slice(0, 5) || preferredIn.checkOutTime?.slice(0, 5),
      checkInRecord: (preferredIn.recordType || 'check_in') === 'check_in' ? preferredIn : undefined,
      checkOutRecord: latestOut,
    });
  }

  // 3. Build Check-in / Check-out Event Feed (newest first)
  const events: MonitorEventItem[] = dateAttendance
    .slice()
    .sort((a, b) => (b.time || '').localeCompare(a.time || ''))
    .map((rec) => {
      const resolved = resolvedByRecord.get(rec) || resolveRecordPerson(rec, lookup);
      const isTeacher = resolved.isTeacher;
      const matchedTeacher = resolved.matchedTeacher;
      const matchedStudent = resolved.matchedStudent;

      const personName =
        rec.userName ||
        (matchedStudent
          ? `${matchedStudent.firstNameTh} ${matchedStudent.lastNameTh}`.trim()
          : matchedTeacher?.fullNameTh || 'ผู้ใช้งาน');

      const departmentOrRoom =
        rec.userDepartmentOrRoom ||
        (matchedStudent
          ? [matchedStudent.gradeLevel, matchedStudent.room].filter(Boolean).join(' · ')
          : matchedTeacher?.department || rec.userRole || (isTeacher ? 'ครู/บุคลากร' : 'นักเรียน'));

      return {
        id: rec.id,
        record: rec,
        personType: isTeacher ? 'teacher' : 'student',
        personName,
        departmentOrRoom,
        recordType: rec.recordType === 'check_out' ? 'check_out' : 'check_in',
        status: rec.status,
        timeLabel: rec.time ? rec.time.slice(0, 5) : '-',
        photoSource: rec.photoUrl || rec.photoStoragePath || undefined,
        avatarUrl: rec.userAvatar || matchedStudent?.avatarUrl || matchedTeacher?.avatarUrl,
      };
    });

  const allPeople = [...teacherPeople, ...studentPeople];

  return {
    date,
    counts: {
      all: buildCounts(allPeople),
      students: buildCounts(studentPeople),
      teachers: buildCounts(teacherPeople),
    },
    people: allPeople,
    events,
  };
}
