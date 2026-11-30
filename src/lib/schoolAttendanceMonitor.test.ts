import assert from 'node:assert/strict';
import test from 'node:test';
import type { AttendanceRecord, LeaveRequest, Student, Teacher } from '../types';
import {
  buildSchoolAttendanceMonitorSnapshot,
  enrichAttendanceRecordsFromRosters,
} from './schoolAttendanceMonitor.ts';

const baseStudents: Student[] = [
  {
    id: 'stu-1',
    studentIdNumber: '66001',
    firstNameTh: 'ด.ช. กวิน',
    lastNameTh: 'ใจดี',
    firstNameEn: 'Kawin',
    lastNameEn: 'Jaidee',
    gender: 'male',
    dateOfBirth: '2014-05-10',
    gradeLevel: 'ป.6',
    room: '6/1',
    gpa: 3.8,
    status: 'active',
    avatarUrl: 'https://example.com/stu1.jpg',
    guardianName: 'นายสมศักดิ์ ใจดี',
    guardianRelation: 'บิดา',
    guardianPhone: '0811111111',
    guardianEmail: 'parent1@example.com',
    enrolledDate: '2024-05-15',
  },
  {
    id: 'stu-2',
    studentIdNumber: '66002',
    firstNameTh: 'ด.ญ. มานี',
    lastNameTh: 'มีตา',
    firstNameEn: 'Manee',
    lastNameEn: 'Meeta',
    gender: 'female',
    dateOfBirth: '2014-06-12',
    gradeLevel: 'ป.6',
    room: '6/1',
    gpa: 3.5,
    status: 'active',
    avatarUrl: 'https://example.com/stu2.jpg',
    guardianName: 'นางมีนา มีตา',
    guardianRelation: 'มารดา',
    guardianPhone: '',
    guardianEmail: 'parent2@example.com',
    enrolledDate: '2024-05-15',
  },
  {
    id: 'stu-3',
    studentIdNumber: '66003',
    firstNameTh: 'ด.ช. ปิติ',
    lastNameTh: 'รักเรียน',
    firstNameEn: 'Piti',
    lastNameEn: 'Rakrian',
    gender: 'male',
    dateOfBirth: '2015-03-20',
    gradeLevel: 'ป.5',
    room: '5/2',
    gpa: 3.2,
    status: 'active',
    avatarUrl: 'https://example.com/stu3.jpg',
    guardianName: 'นายสมชาย รักเรียน',
    guardianRelation: 'บิดา',
    guardianPhone: '',
    guardianEmail: 'parent3@example.com',
    enrolledDate: '2024-05-15',
  },
  {
    id: 'stu-4',
    studentIdNumber: '66004',
    firstNameTh: 'ด.ญ. ชูใจ',
    lastNameTh: 'สดใส',
    firstNameEn: 'Chujai',
    lastNameEn: 'Sodsai',
    gender: 'female',
    dateOfBirth: '2016-08-05',
    gradeLevel: 'ป.4',
    room: '4/1',
    gpa: 3.6,
    status: 'active',
    avatarUrl: 'https://example.com/stu4.jpg',
    guardianName: 'นางใจดี สดใส',
    guardianRelation: 'มารดา',
    guardianPhone: '0899999999',
    guardianEmail: 'parent4@example.com',
    enrolledDate: '2024-05-15',
  },
];

const baseTeachers: Teacher[] = [
  {
    id: 'tch-1',
    teacherIdNumber: 'T-001',
    fullNameTh: 'นางสาวผุสรัตน์ บำรุงนา',
    fullNameEn: 'Phussarat Bamrungna',
    gender: 'female',
    email: 'tch1@example.com',
    department: 'กลุ่มสาระคณิตศาสตร์',
    avatarUrl: 'https://example.com/tch1.jpg',
    phone: '0822222222',
    academicDegree: 'ค.ม.',
    major: 'คณิตศาสตร์',
    academicStanding: 'ครูชำนาญการพิเศษ (คศ.3)',
    teacherLicenseNo: 'TL-001',
    teachingSubjects: ['คณิตศาสตร์'],
    homeroomClasses: ['ป.6/1'],
    teachingGrades: ['ป.6'],
  },
  {
    id: 'tch-2',
    teacherIdNumber: 'T-002',
    fullNameTh: 'นายสมชาย พัฒนา',
    fullNameEn: 'Somchai Pattana',
    gender: 'male',
    email: 'tch2@example.com',
    department: 'กลุ่มสาระวิทยาศาสตร์',
    avatarUrl: 'https://example.com/tch2.jpg',
    phone: '0833333333',
    academicDegree: 'วท.บ.',
    major: 'วิทยาศาสตร์',
    academicStanding: 'ครูชำนาญการ (คศ.2)',
    teacherLicenseNo: 'TL-002',
    teachingSubjects: ['วิทยาศาสตร์'],
    homeroomClasses: ['ป.5/2'],
    teachingGrades: ['ป.5'],
  },
];

const sampleAttendance: AttendanceRecord[] = [
  {
    id: 'att-1',
    studentId: 'stu-1',
    date: '2026-11-30',
    time: '07:45:10',
    status: 'present',
    checkinMethod: 'selfie_geofence',
    recordType: 'check_in',
    userType: 'student',
    userName: 'ด.ช. กวิน ใจดี',
    photoUrl: 'school-1/u1/att-1.jpg',
  },
  {
    id: 'att-2',
    studentId: 'stu-2',
    date: '2026-11-30',
    time: '08:12:00',
    status: 'late',
    checkinMethod: 'qr_scanner',
    recordType: 'check_in',
    userType: 'student',
    userName: 'ด.ญ. มานี มีตา',
  },
  {
    id: 'att-3',
    studentId: 'tch-1',
    teacherId: 'tch-1',
    date: '2026-11-30',
    time: '08:47:00',
    status: 'late',
    checkinMethod: 'selfie_geofence',
    recordType: 'check_in',
    userType: 'teacher',
    userName: 'นางสาวผุสรัตน์ บำรุงนา',
    photoUrl: 'school-1/u-tch1/att-3.jpg',
  },
  {
    id: 'att-4',
    studentId: 'stu-1',
    date: '2026-11-30',
    time: '15:35:00',
    status: 'present',
    checkinMethod: 'selfie_geofence',
    recordType: 'check_out',
    userType: 'student',
    userName: 'ด.ช. กวิน ใจดี',
  },
  {
    id: 'att-yesterday',
    studentId: 'stu-1',
    date: '2026-11-29',
    time: '07:50:00',
    status: 'present',
    checkinMethod: 'selfie_geofence',
    recordType: 'check_in',
    userType: 'student',
    userName: 'ด.ช. กวิน ใจดี',
  },
];

const sampleLeaves: LeaveRequest[] = [
  {
    id: 'lv-1',
    userId: 'stu-3',
    userName: 'ด.ช. ปิติ รักเรียน',
    userRole: 'student',
    leaveType: 'sick',
    startDate: '2026-11-30',
    endDate: '2026-11-30',
    reason: 'ไข้หวัด',
    status: 'approved',
    createdAt: '2026-11-30T06:00:00Z',
  },
  {
    id: 'lv-2',
    userId: 'tch-2',
    userName: 'นายสมชาย พัฒนา',
    userRole: 'teacher',
    leaveType: 'official',
    startDate: '2026-11-30',
    endDate: '2026-11-30',
    reason: 'อบรม สพฐ.',
    status: 'pending',
    createdAt: '2026-11-30T07:00:00Z',
  },
];

test('buildSchoolAttendanceMonitorSnapshot aggregates school-wide students and teachers for selected date', () => {
  const snapshot = buildSchoolAttendanceMonitorSnapshot({
    date: '2026-11-30',
    students: baseStudents,
    teachers: baseTeachers,
    attendance: sampleAttendance,
    leaveRequests: sampleLeaves,
  });

  // Students: stu-1 present, stu-2 late, stu-3 approved leave, stu-4 absent/unchecked
  assert.deepEqual(snapshot.counts.students, {
    total: 4,
    attended: 2,
    present: 1,
    late: 1,
    leave: 1,
    absent: 1,
    rate: 50,
  });

  // Teachers: tch-1 late, tch-2 pending leave (still counted in absent/unchecked with hasPendingLeave flag)
  assert.deepEqual(snapshot.counts.teachers, {
    total: 2,
    attended: 1,
    present: 0,
    late: 1,
    leave: 0,
    absent: 1,
    rate: 50,
  });

  // Combined school-wide
  assert.deepEqual(snapshot.counts.all, {
    total: 6,
    attended: 3,
    present: 1,
    late: 2,
    leave: 1,
    absent: 2,
    rate: 50,
  });

  const tch2Summary = snapshot.people.find((p) => p.id === 'tch:tch-2');
  assert.equal(tch2Summary?.hasPendingLeave, true);

  const stu1Summary = snapshot.people.find((p) => p.id === 'stu:stu-1');
  assert.equal(stu1Summary?.checkInTime, '07:45');
  assert.equal(stu1Summary?.checkOutTime, '15:35');

  // Events only from 2026-11-30, newest first
  assert.equal(snapshot.events.length, 4);
  assert.deepEqual(
    snapshot.events.map((e) => e.id),
    ['att-4', 'att-3', 'att-2', 'att-1']
  );
  assert.equal(snapshot.events[0].recordType, 'check_out');
  assert.equal(snapshot.events[1].personType, 'teacher');
});

test('buildSchoolAttendanceMonitorSnapshot includes unlinked admin/staff check-ins in teacher summary', () => {
  const adminCheckin: AttendanceRecord = {
    id: 'att-admin',
    studentId: 'usr-admin-1',
    date: '2026-11-30',
    time: '07:30:00',
    status: 'present',
    checkinMethod: 'selfie_geofence',
    recordType: 'check_in',
    userType: 'teacher',
    userName: 'ผู้อำนวยการโรงเรียน',
    userRole: 'ผู้บริหาร (Admin)',
  };

  const snapshot = buildSchoolAttendanceMonitorSnapshot({
    date: '2026-11-30',
    students: [],
    teachers: [],
    attendance: [adminCheckin],
    leaveRequests: [],
  });

  assert.equal(snapshot.counts.teachers.total, 1);
  assert.equal(snapshot.counts.teachers.present, 1);
  assert.equal(snapshot.people[0].name, 'ผู้อำนวยการโรงเรียน');
});

test('buildSchoolAttendanceMonitorSnapshot classifies Supabase teacher check-ins without userType or teacherId as teacher', () => {
  // Mirrors rows returned from Supabase `mapAttendanceDbRow` where userType/teacherId are omitted
  // and `studentId` may hold the teacher's auth UUID instead of `teacher.id`.
  const hydratedFromSupabase: AttendanceRecord[] = [
    {
      id: 'att-sup-1',
      studentId: 'auth-uuid-teacher-1',
      date: '2026-11-30',
      time: '07:58:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
      userName: 'นางสาวผุสรัตน์ บำรุงนา',
      remarks: 'ครูชำนาญการพิเศษ (คศ.3) (นางสาวผุสรัตน์ บำรุงนา) ถ่ายรูปเซลฟี่เช็คชื่อเข้าผ่านมือถือ',
    },
    {
      id: 'att-sup-2',
      studentId: 'auth-uuid-teacher-1',
      date: '2026-11-30',
      time: '08:47:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
      userName: 'นางสาวผุสรัตน์ บำรุงนา',
    },
    {
      id: 'att-sup-3',
      studentId: 'auth-uuid-unlinked-director',
      date: '2026-11-30',
      time: '07:40:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      recordType: 'check_in',
      userName: 'ผู้อำนวยการโรงเรียน',
      remarks: 'ผู้บริหาร / ผู้ดูแลระบบ (Admin) (ผู้อำนวยการโรงเรียน) ถ่ายรูปเซลฟี่เช็คชื่อเข้าผ่านมือถือ',
    },
  ];

  const snapshot = buildSchoolAttendanceMonitorSnapshot({
    date: '2026-11-30',
    students: baseStudents,
    teachers: baseTeachers,
    attendance: hydratedFromSupabase,
    leaveRequests: [],
  });

  // Both teachers/staff should be classified as teacher and counted in attended/present
  assert.equal(snapshot.events.every((ev) => ev.personType === 'teacher'), true);
  assert.equal(snapshot.events[0].departmentOrRoom, 'กลุ่มสาระคณิตศาสตร์');
  assert.equal(snapshot.counts.teachers.present, 2);
  assert.equal(snapshot.counts.teachers.attended, 2);
  assert.equal(snapshot.counts.all.attended, 2);

  const enriched = enrichAttendanceRecordsFromRosters(hydratedFromSupabase, baseStudents, baseTeachers);
  assert.equal(enriched[0].userType, 'teacher');
  assert.equal(enriched[0].teacherId, 'tch-1');
  assert.equal(enriched[1].userType, 'teacher');
  assert.equal(enriched[2].userType, 'teacher');
});

