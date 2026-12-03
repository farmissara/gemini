import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateStudentCourseEligibility,
  evaluateSchoolExamEligibilityWarnings,
} from './examEligibility.ts';
import type {
  AttendanceRecord,
  Course,
  ExamRemediationLog,
  LeaveRequest,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
} from '../types.ts';

function makeStudent(id: string, studentIdNumber: string, name: string, room = '4/1'): Student {
  const [firstNameTh, lastNameTh = 'รักเรียน'] = name.split(' ');
  return {
    id,
    schoolId: 'school-1',
    studentIdNumber,
    prefixTh: 'นาย',
    firstNameTh,
    lastNameTh,
    firstNameEn: firstNameTh,
    lastNameEn: lastNameTh,
    gender: 'male',
    dateOfBirth: '2010-05-01',
    gradeLevel: 'ม.4',
    room,
    status: 'active',
    avatarUrl: '',
    gpa: 3.2,
    guardianName: 'ผู้ปกครอง',
    guardianRelation: 'บิดา/มารดา',
    guardianPhone: '0811112222',
    guardianEmail: '',
    enrolledDate: '2026-05-01',
  };
}

function makeCourse(overrides?: Partial<Course>): Course {
  return {
    id: 'course-math',
    schoolId: 'school-1',
    code: 'ค31101',
    titleTh: 'คณิตศาสตร์พื้นฐาน',
    titleEn: 'Core Mathematics',
    category: 'core',
    credits: 1.5,
    totalHours: 40,
    minAttendanceHours: 32, // allows max 8 missed hours before <80% (มส.)
    department: 'คณิตศาสตร์',
    teacherName: 'ครูสมชาย ใจดี',
    teacherEmail: 'somchai@school.ac.th',
    schedule: 'Mon 09:20-10:10',
    academicYear: '2569',
    semester: '1',
    room: '4/1',
    enrolledStudentIds: ['stu-1', 'stu-2', 'stu-3'],
    description: 'คณิตศาสตร์พื้นฐาน ม.4',
    ...overrides,
  };
}

function makeTeachers(): Teacher[] {
  return [
    {
      id: 'teacher-subj',
      schoolId: 'school-1',
      teacherIdNumber: 'T001',
      fullNameTh: 'ครูสมชาย ใจดี',
      fullNameEn: 'Somchai Jaidee',
      gender: 'male',
      email: 'somchai@school.ac.th',
      department: 'คณิตศาสตร์',
      academicStanding: 'ครูชำนาญการ',
      academicDegree: 'ค.บ.',
      major: 'คณิตศาสตร์',
      teacherLicenseNo: 'TL-001',
      teachingSubjects: ['คณิตศาสตร์พื้นฐาน'],
      teachingGrades: ['ม.4'],
      phone: '0810000001',
      avatarUrl: '',
      homeroomClasses: [],
    },
    {
      id: 'teacher-homeroom',
      schoolId: 'school-1',
      teacherIdNumber: 'T002',
      fullNameTh: 'ครูวิภา ประจำชั้น',
      fullNameEn: 'Wipa Homeroom',
      gender: 'female',
      email: 'wipa@school.ac.th',
      department: 'วิทยาศาสตร์',
      academicStanding: 'ครู',
      academicDegree: 'วท.บ.',
      major: 'วิทยาศาสตร์ทั่วไป',
      teacherLicenseNo: 'TL-002',
      teachingSubjects: ['วิทยาศาสตร์'],
      teachingGrades: ['ม.4'],
      phone: '0810000002',
      avatarUrl: '',
      homeroomClasses: ['4/1'],
    },
  ];
}

describe('examEligibility early-warning engine', () => {
  it('reconciles period attendance and approved leaves without double-counting and respects official leave', () => {
    const student = makeStudent('stu-1', '66001', 'ธนากร ก');
    const course = makeCourse();
    const timetableSlots: TimetableSlot[] = [
      {
        id: 'slot-1',
        schoolId: 'school-1',
        dayOfWeek: 'mon',
        periodNumber: 2,
        startTime: '09:20',
        endTime: '10:10',
        courseId: course.id,
        courseCode: course.code,
        courseTitleTh: course.titleTh,
        courseTitleEn: course.titleEn,
        teacherName: 'ครูสมชาย ใจดี',
        room: '401',
        classRoom: '4/1',
        colorTag: 'blue',
      },
    ];

    // 10 periods recorded:
    // - 7 present
    // - 1 absent (period 2 on 2026-06-15, Monday) BUT student has approved hourly sick leave for that slot -> counted once as approvedLeave
    // - 1 absent without leave (2026-06-16) -> absentPeriodsCount = 1
    // - 1 excused covered by full-day official leave (2026-06-17) -> officialLeavePeriodsCount = 1 (counts as attended)
    const periodAttendance: PeriodAttendanceRecord[] = [
      ...Array.from({ length: 7 }, (_, idx) => ({
        id: `p-ok-${idx}`,
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: `2026-06-0${idx + 1}`,
        periodNumber: 2,
        timeSlot: '09:20-10:10',
        status: 'present' as const,
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy' as const,
      })),
      {
        id: 'p-sick',
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: '2026-06-15',
        periodNumber: 2,
        timeSlot: '09:20-10:10',
        status: 'absent',
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy',
      },
      {
        id: 'p-absent',
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: '2026-06-16',
        periodNumber: 2,
        timeSlot: '09:20-10:10',
        status: 'absent',
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy',
      },
      {
        id: 'p-official',
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: '2026-06-17',
        periodNumber: 2,
        timeSlot: '09:20-10:10',
        status: 'excused',
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy',
      },
    ];

    const leaveRequests: LeaveRequest[] = [
      {
        id: 'leave-hourly',
        schoolId: 'school-1',
        userId: student.id,
        userName: 'ธนากร ก',
        userRole: 'student',
        leaveType: 'sick',
        leaveScope: 'period_hourly',
        courseId: course.id,
        courseCode: course.code,
        periodNumber: 2,
        startDate: '2026-06-15',
        endDate: '2026-06-15',
        reason: 'ไปหาหมอ',
        status: 'approved',
        createdAt: '2026-06-15T08:00:00Z',
      },
      {
        id: 'leave-official',
        schoolId: 'school-1',
        userId: student.id,
        userName: 'ธนากร ก',
        userRole: 'student',
        leaveType: 'official',
        leaveScope: 'full_day',
        startDate: '2026-06-17',
        endDate: '2026-06-17',
        reason: 'แข่งทักษะวิชาการตัวแทนโรงเรียน',
        status: 'approved',
        createdAt: '2026-06-17T07:00:00Z',
      },
    ];

    const result = calculateStudentCourseEligibility({
      student,
      course,
      timetableSlots,
      periodAttendance,
      leaveRequests,
      warningThresholdPercent: 85,
    });

    // Attended = 7 present + 1 official leave = 8; Missed = 1 absent + 1 approved sick leave = 2; Total = 10 -> 80%
    assert.equal(result.presentPeriodsCount, 7);
    assert.equal(result.officialLeavePeriodsCount, 1);
    assert.equal(result.approvedLeavePeriodsCount, 1);
    assert.equal(result.absentPeriodsCount, 1);
    assert.equal(result.recordedCount, 10);
    assert.equal(result.attendancePercent, 80);
    assert.equal(result.isAtRiskMs, false);
    assert.equal(result.riskTier, 'warning');
    assert.equal(result.maxAbsentHoursRemaining, 6); // 8 max allowed - 2 missed = 6
    assert.equal(result.sourceLabel, 'period_log');
  });

  it('classifies warning (<85%) vs critical (<80% มส.) and resolves subject + homeroom teachers', () => {
    const sCritical = makeStudent('stu-1', '66001', 'กิตติ มส.');
    const sWarning = makeStudent('stu-2', '66002', 'ปิยะ เตือน');
    const sSafe = makeStudent('stu-3', '66003', 'สมศรี ปกติ');
    const course = makeCourse();
    const teachers = makeTeachers();

    const makeLogs = (studentId: string, present: number, absent: number): PeriodAttendanceRecord[] => [
      ...Array.from({ length: present }, (_, i) => ({
        id: `${studentId}-p-${i}`,
        schoolId: 'school-1',
        studentId,
        courseId: course.id,
        courseCode: course.code,
        date: `2026-06-${String(i + 1).padStart(2, '0')}`,
        periodNumber: 1,
        timeSlot: '08:30-09:20',
        status: 'present' as const,
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy' as const,
      })),
      ...Array.from({ length: absent }, (_, i) => ({
        id: `${studentId}-a-${i}`,
        schoolId: 'school-1',
        studentId,
        courseId: course.id,
        courseCode: course.code,
        date: `2026-07-${String(i + 1).padStart(2, '0')}`,
        periodNumber: 1,
        timeSlot: '08:30-09:20',
        status: 'absent' as const,
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy' as const,
      })),
    ];

    const periodAttendance = [
      ...makeLogs('stu-1', 7, 3), // 70% -> critical
      ...makeLogs('stu-2', 21, 4), // 84% -> warning (<85%, >=80%)
      ...makeLogs('stu-3', 19, 1), // 95% -> safe
    ];

    const warnings = evaluateSchoolExamEligibilityWarnings({
      students: [sCritical, sWarning, sSafe],
      courses: [course],
      periodAttendance,
      teachers,
      warningThresholdPercent: 85,
    });

    assert.equal(warnings.length, 2);
    assert.equal(warnings[0].student.id, 'stu-1');
    assert.equal(warnings[0].eligibility.riskTier, 'critical');
    assert.equal(warnings[0].eligibility.isAtRiskMs, true);
    assert.deepEqual(warnings[0].subjectTeacherIds, ['teacher-subj']);
    assert.deepEqual(warnings[0].homeroomTeacherIds, ['teacher-homeroom']);

    assert.equal(warnings[1].student.id, 'stu-2');
    assert.equal(warnings[1].eligibility.riskTier, 'warning');
    assert.equal(warnings[1].eligibility.isAtRiskMs, false);
  });

  it('uses daily attendance fallback combined with approved full-day leaves when period logs do not exist', () => {
    const student = makeStudent('stu-1', '66001', 'วันดี ข');
    const course = makeCourse({ totalHours: 20, minAttendanceHours: 16 });
    const attendance: AttendanceRecord[] = [
      { id: 'd1', schoolId: 'school-1', studentId: student.id, date: '2026-06-15', time: '07:50', status: 'present', recordType: 'check_in', checkinMethod: 'qr_scanner' },
      { id: 'd2', schoolId: 'school-1', studentId: student.id, date: '2026-06-16', time: '07:50', status: 'present', recordType: 'check_in', checkinMethod: 'qr_scanner' },
      { id: 'd3', schoolId: 'school-1', studentId: student.id, date: '2026-06-17', time: '07:50', status: 'present', recordType: 'check_in', checkinMethod: 'qr_scanner' },
      { id: 'd4', schoolId: 'school-1', studentId: student.id, date: '2026-06-18', time: '07:50', status: 'absent', recordType: 'check_in', checkinMethod: 'qr_scanner' },
    ];
    const leaveRequests: LeaveRequest[] = [
      {
        id: 'l-daily',
        schoolId: 'school-1',
        userId: student.id,
        userName: 'วันดี ข',
        userRole: 'student',
        leaveType: 'sick',
        leaveScope: 'full_day',
        startDate: '2026-06-19',
        endDate: '2026-06-19',
        reason: 'ไข้หวัด',
        status: 'approved',
        createdAt: '2026-06-19T07:00:00Z',
      },
    ];

    const res = calculateStudentCourseEligibility({
      student,
      course,
      attendance,
      leaveRequests,
      warningThresholdPercent: 85,
    });
    // 3 present, 1 absent, 1 approved full-day sick leave -> 3 / 5 = 60%
    assert.equal(res.sourceLabel, 'daily_attendance');
    assert.equal(res.attendancePercent, 60);
    assert.equal(res.riskTier, 'critical');
    assert.equal(res.isAtRiskMs, true);
  });

  it('credits approved MS remediation hours to restore exam eligibility while ignoring unapproved logs', () => {
    const student = makeStudent('stu-1', '66001', 'มานะ ซ่อมเสริม');
    const course = makeCourse({ totalHours: 40, minAttendanceHours: 32 });

    const periodAttendance: PeriodAttendanceRecord[] = [
      ...Array.from({ length: 7 }, (_, i) => ({
        id: `p-${i}`,
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: `2026-06-${String(i + 1).padStart(2, '0')}`,
        periodNumber: 1,
        timeSlot: '08:30-09:20',
        status: 'present' as const,
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy' as const,
      })),
      ...Array.from({ length: 3 }, (_, i) => ({
        id: `a-${i}`,
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        date: `2026-06-${String(i + 15).padStart(2, '0')}`,
        periodNumber: 1,
        timeSlot: '08:30-09:20',
        status: 'absent' as const,
        verifiedByTeacherId: 'teacher-subj',
        verifiedByTeacherName: 'ครูสมชาย ใจดี',
        checkMethod: 'teacher_proxy' as const,
      })),
    ];

    const withoutRem = calculateStudentCourseEligibility({
      student,
      course,
      periodAttendance,
      warningThresholdPercent: 85,
    });
    assert.equal(withoutRem.attendancePercent, 70);
    assert.equal(withoutRem.isAtRiskMs, true);
    assert.equal(withoutRem.riskTier, 'critical');

    const remediationLogs: ExamRemediationLog[] = [
      {
        id: 'rem-1',
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        remediationType: 'makeup_class',
        creditedHours: 2,
        activityTitle: 'ชดเชยเวลาเรียนหลังเลิกเรียน',
        completedDate: '2026-06-20',
        status: 'approved',
        recordedByUserId: 'teacher-subj',
        recordedByName: 'ครูสมชาย ใจดี',
        createdAt: '2026-06-20T16:00:00Z',
      },
      {
        id: 'rem-pending',
        schoolId: 'school-1',
        studentId: student.id,
        courseId: course.id,
        courseCode: course.code,
        remediationType: 'assignment_credit',
        creditedHours: 5,
        activityTitle: 'รอตรวจ',
        completedDate: '2026-06-21',
        status: 'pending',
        recordedByUserId: 'teacher-subj',
        recordedByName: 'ครูสมชาย ใจดี',
        createdAt: '2026-06-21T16:00:00Z',
      },
    ];

    const withRem = calculateStudentCourseEligibility({
      student,
      course,
      periodAttendance,
      remediationLogs,
      warningThresholdPercent: 85,
    });
    // 7 present + 2 credited hours = 9 / 10 = 90% (>=85% threshold -> safe!)
    assert.equal(withRem.remediatedHours, 2);
    assert.equal(withRem.remediationRecordsCount, 1);
    assert.equal(withRem.attendancePercent, 90);
    assert.equal(withRem.isAtRiskMs, false);
    assert.equal(withRem.riskTier, 'safe');
  });
});
