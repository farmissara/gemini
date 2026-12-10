import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildTeacherPeriodAttendanceScope,
  filterAttendanceForTeacherScope,
  filterPeriodAttendanceForCourses,
  filterPeriodAttendanceForTeacherScope,
  getCourseRosterStudentIds,
  getTeacherHomeroomStudents,
} from './attendanceScope';
import { isSchoolWideTimetableActivity } from './courseTeacherFilter';
import type {
  AttendanceRecord,
  AuthUser,
  Course,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
} from '../types';

const makeStudent = (id: string, room: string, gradeLevel = 'มัธยมศึกษาปีที่ 4 (M.4)'): Student => ({
  id,
  schoolId: 'school-1',
  studentIdNumber: id,
  firstNameEn: id,
  lastNameEn: 'Student',
  firstNameTh: id,
  lastNameTh: 'นักเรียน',
  gender: 'other',
  dateOfBirth: '2010-01-01',
  gradeLevel,
  room,
  status: 'active',
  avatarUrl: '',
  gpa: 3,
  guardianName: '',
  guardianRelation: '',
  guardianPhone: '',
  guardianEmail: '',
  enrolledDate: '2026-01-01',
});

const makeCourse = (overrides: Partial<Course> = {}): Course => ({
  id: 'course-1',
  schoolId: 'school-1',
  code: 'SCI-1',
  titleEn: 'Science',
  titleTh: 'วิทยาศาสตร์',
  category: 'core',
  credits: 1,
  teacherName: 'ครูสมหญิง',
  teacherEmail: 'teacher@school.test',
  department: 'วิทยาศาสตร์',
  schedule: '',
  room: '401',
  academicYear: '2569',
  semester: '1',
  enrolledStudentIds: [],
  description: '',
  ...overrides,
});

const makePeriodRecord = (courseId: string, studentId: string): PeriodAttendanceRecord => ({
  id: `${courseId}-${studentId}`,
  schoolId: 'school-1',
  courseId,
  courseCode: 'SCI-1',
  periodNumber: 1,
  timeSlot: '08:30 - 09:20',
  date: '2026-11-26',
  studentId,
  status: 'present',
  verifiedByTeacherId: 'teacher-1',
  verifiedByTeacherName: 'ครูสมหญิง',
  checkMethod: 'teacher_proxy',
});

test('getTeacherHomeroomStudents restricts teachers to their assigned rooms and fails closed without a linked profile', () => {
  const teacherUser: AuthUser = {
    id: 'user-1',
    schoolId: 'school-1',
    role: 'teacher',
    fullNameTh: 'ครูสมหญิง',
    fullNameEn: 'Somying',
    email: 'teacher@school.test',
    avatarUrl: '',
    teacherRecordId: 'teacher-1',
  };
  const teacher = {
    id: 'teacher-1',
    schoolId: 'school-1',
    email: 'teacher@school.test',
    teacherIdNumber: 'T-1',
    fullNameTh: 'ครูสมหญิง',
    fullNameEn: 'Somying',
    gender: 'other',
    phone: '',
    avatarUrl: '',
    academicDegree: '',
    major: '',
    academicStanding: '',
    department: '',
    teacherLicenseNo: '',
    teachingSubjects: [],
    homeroomClasses: ['ห้อง 401 (วิทย์-คณิต)', 'ม.4/2'],
    teachingGrades: [],
  } satisfies Teacher;
  const students = [makeStudent('s401', '401'), makeStudent('s402', '402'), makeStudent('s42', '2')];

  assert.deepEqual(
    getTeacherHomeroomStudents(teacherUser, [teacher], students).map((student) => student.id),
    ['s401', 's42']
  );
  assert.deepEqual(getTeacherHomeroomStudents(teacherUser, [], students), []);
});

test('period attendance records are filtered to course students', () => {
  const students = [makeStudent('s401', '401'), makeStudent('s402', '402')];
  const course = makeCourse({ enrolledStudentIds: ['s401'] });
  const roomCourse = makeCourse({ id: 'course-room', enrolledStudentIds: [], room: '402' });

  assert.deepEqual(getCourseRosterStudentIds(course, students), ['s401']);
  assert.deepEqual(getCourseRosterStudentIds(roomCourse, students), ['s402']);
  assert.deepEqual(
    filterPeriodAttendanceForCourses(
      [
        makePeriodRecord('course-1', 's401'),
        makePeriodRecord('course-1', 's402'),
        makePeriodRecord('unowned-course', 's401'),
      ],
      [course],
      students
    ).map((record) => record.id),
    ['course-1-s401']
  );
});

test('teacher period attendance scope matches course ID or course code', () => {
  const students = new Set(['s401']);
  const courses = [makeCourse({ id: 'course-uuid', code: 'ว21203' })];
  const records = [
    { ...makePeriodRecord('course-uuid', 's401'), courseCode: 'ว21203' },
    { ...makePeriodRecord('ว21203', 's401'), courseCode: 'ว21203' },
    { ...makePeriodRecord('slot-course-id', 's401'), courseCode: '' },
    { ...makePeriodRecord('other-course', 's401'), courseCode: 'OTHER' },
    { ...makePeriodRecord('course-uuid', 's402'), courseCode: 'ว21203' },
  ];

  assert.deepEqual(
    filterPeriodAttendanceForTeacherScope(records, courses, students, ['slot-course-id']).map((record) => record.id),
    ['course-uuid-s401', 'ว21203-s401', 'slot-course-id-s401'],
  );
});

test('teacher period attendance scope includes assigned school-wide activities such as scouts', () => {
  const scoutSlot: TimetableSlot = {
    id: 'scout-slot',
    schoolId: 'school-1',
    academicYear: '2569',
    semester: '1',
    courseCode: 'ก1(23)',
    courseTitleTh: 'ลูกเสือ',
    courseTitleEn: 'Scouting',
    classRoom: 'ม.4/1',
    teacherName: 'ครูสมหญิง',
    dayOfWeek: 'wed',
    periodNumber: 6,
    startTime: '14:30',
    endTime: '15:20',
    room: 'สนาม',
    colorTag: 'sky',
  };
  const students = [makeStudent('s401', '1'), makeStudent('s402', '2')];
  const scope = buildTeacherPeriodAttendanceScope([scoutSlot], [], students, new Set());

  assert.equal(isSchoolWideTimetableActivity(scoutSlot), true);
  assert.deepEqual(scope.courseKeys, ['ก1(23)']);
  assert.equal(scope.studentIds.has('s401'), true);
  assert.equal(scope.studentIds.has('s402'), false);
  assert.deepEqual(
    filterPeriodAttendanceForTeacherScope(
      [
        { ...makePeriodRecord('ก1(23)', 's401'), courseCode: 'ก1(23)' },
        { ...makePeriodRecord('other', 's401'), courseCode: 'OTHER' },
        { ...makePeriodRecord('ก1(23)', 's402'), courseCode: 'ก1(23)' },
      ],
      [],
      scope.studentIds,
      scope.courseKeys,
    ).map((record) => record.id),
    ['ก1(23)-s401'],
  );
});

test('filterAttendanceForTeacherScope preserves teacher own check-ins across user id and teacher id while excluding other teachers', () => {
  const teacherUser: AuthUser = {
    id: 'auth-uid-1',
    schoolId: 'school-1',
    role: 'teacher',
    fullNameTh: 'ครูผุสรัตน์',
    fullNameEn: 'Phussarut',
    email: 'phussarut@school.test',
    avatarUrl: '',
    teacherRecordId: 'teacher-1',
    isSchoolAdmin: true,
  };
  const teacher: Teacher = {
    id: 'teacher-1',
    schoolId: 'school-1',
    email: 'phussarut@school.test',
    teacherIdNumber: 'T-001',
    fullNameTh: 'ครูผุสรัตน์',
    fullNameEn: 'Phussarut',
    gender: 'female',
    phone: '',
    avatarUrl: '',
    academicDegree: '',
    major: '',
    academicStanding: 'ครูชำนาญการพิเศษ',
    department: 'วิชาการ',
    teacherLicenseNo: '',
    teachingSubjects: [],
    homeroomClasses: ['ม.4/1'],
    teachingGrades: [],
    isSchoolAdmin: true,
  };
  const records: AttendanceRecord[] = [
    {
      id: 'att-admin-self',
      schoolId: 'school-1',
      studentId: 'auth-uid-1',
      date: '2026-11-30',
      time: '08:47:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
      photoUrl: 'school-1/auth-uid-1/att-admin-self.jpg',
    },
    {
      id: 'att-teacher-self',
      schoolId: 'school-1',
      studentId: 'teacher-1',
      date: '2026-11-29',
      time: '07:50:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
    },
    {
      id: 'att-homeroom-student',
      schoolId: 'school-1',
      studentId: 'stu-401',
      date: '2026-11-30',
      time: '07:45:00',
      status: 'present',
      checkinMethod: 'qr_scanner',
      recordType: 'check_in',
    },
    {
      id: 'att-other-teacher',
      schoolId: 'school-1',
      studentId: 'teacher-other',
      date: '2026-11-30',
      time: '07:40:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
    },
    {
      id: 'att-unassigned-student',
      schoolId: 'school-1',
      studentId: 'stu-999',
      date: '2026-11-30',
      time: '07:42:00',
      status: 'present',
      checkinMethod: 'qr_scanner',
      recordType: 'check_in',
    },
  ];

  const scoped = filterAttendanceForTeacherScope(records, teacherUser, [teacher], ['stu-401']);
  assert.deepEqual(
    scoped.map((r) => r.id),
    ['att-admin-self', 'att-teacher-self', 'att-homeroom-student']
  );
});

