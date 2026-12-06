import assert from 'node:assert/strict';
import test from 'node:test';
import type { AdmissionApplicant, LeaveRequest, Student, StudentPdpaConsentRecord, Teacher } from '../types.ts';
import {
  analyzeTeacherLicenseExpiry,
  buildStudentFromAdmission,
  calculateTeacherLeaveQuotaSummary,
} from './schoolHrAndOpsStore.ts';
import {
  computePdpaSummary,
  DEFAULT_PDPA_PURPOSES,
  maskNationalId,
  savePdpaConsent,
} from './pdpaCompliance.ts';

function makeTeacher(overrides: Partial<Teacher> = {}): Teacher {
  return {
    id: 't-1',
    schoolId: 'sch-1',
    teacherIdNumber: 'T-001',
    fullNameTh: 'สมศรี ใจดี',
    fullNameEn: 'Somsri Jaidee',
    gender: 'female',
    email: 'somsri@school.ac.th',
    phone: '0890000000',
    avatarUrl: '',
    academicDegree: 'ค.บ.',
    major: 'คณิตศาสตร์',
    academicStanding: 'ครูชำนาญการ',
    department: 'คณิตศาสตร์',
    teacherLicenseNo: 'คส-99999',
    teachingSubjects: ['ค21101'],
    homeroomClasses: [],
    teachingGrades: ['ม.1'],
    ...overrides,
  };
}

test('analyzeTeacherLicenseExpiry detects expired, expiring soon, valid, and unspecified dates', () => {
  const ref = new Date(2026, 11, 1); // Dec 1, 2026
  assert.equal(analyzeTeacherLicenseExpiry(undefined, ref).status, 'unspecified');
  assert.equal(analyzeTeacherLicenseExpiry('2026-11-20', ref).status, 'expired');
  assert.equal(analyzeTeacherLicenseExpiry('2027-02-15', ref).status, 'expiring_soon');
  assert.equal(analyzeTeacherLicenseExpiry('2028-12-01', ref).status, 'valid');
});

test('calculateTeacherLeaveQuotaSummary reconciles approved teacher leave requests against quotas', () => {
  const teacher = makeTeacher({
    annualLeaveQuotas: { sickDays: 30, personalDays: 10, otherDays: 15 },
  });
  const requests: LeaveRequest[] = [
    {
      id: 'l-1',
      schoolId: 'sch-1',
      userId: 't-1',
      userName: 'สมศรี ใจดี',
      userRole: 'teacher',
      leaveType: 'sick',
      startDate: '2026-11-02',
      endDate: '2026-11-04', // 3 days
      reason: 'ไข้หวัด',
      status: 'approved',
      createdAt: '2026-11-01T08:00:00Z',
    },
    {
      id: 'l-2',
      schoolId: 'sch-1',
      userId: 'other-id',
      userName: 'สมศรี ใจดี',
      userRole: 'teacher',
      leaveType: 'personal',
      startDate: '2026-11-10',
      endDate: '2026-11-11', // 2 days (matched by fullNameTh)
      reason: 'ธุระส่วนตัว',
      status: 'approved',
      createdAt: '2026-11-09T08:00:00Z',
    },
    {
      id: 'l-3',
      schoolId: 'sch-1',
      userId: 't-1',
      userName: 'สมศรี ใจดี',
      userRole: 'teacher',
      leaveType: 'official',
      startDate: '2026-11-20',
      endDate: '2026-11-20',
      reason: 'รออนุมัติไม่ควรนับ',
      status: 'pending',
      createdAt: '2026-11-19T08:00:00Z',
    },
    {
      id: 'l-4',
      schoolId: 'sch-1',
      userId: 't-1',
      userName: 'นักเรียน ก',
      userRole: 'student',
      leaveType: 'sick',
      startDate: '2026-11-01',
      endDate: '2026-11-05',
      reason: 'student leave ignored',
      status: 'approved',
      createdAt: '2026-11-01T08:00:00Z',
    },
  ];

  const summary = calculateTeacherLeaveQuotaSummary(teacher, requests);
  assert.equal(summary.sickUsed, 3);
  assert.equal(summary.sickRemaining, 27);
  assert.equal(summary.personalUsed, 2);
  assert.equal(summary.personalRemaining, 8);
  assert.equal(summary.otherUsed, 0);
  assert.equal(summary.totalUsedDays, 5);
});

test('buildStudentFromAdmission maps applicant fields into an active enrolled Student', () => {
  const applicant: AdmissionApplicant = {
    id: 'adm-1',
    schoolId: 'sch-1',
    applicationNo: 'ADM-2569-001',
    academicYear: '2569',
    prefixTh: 'เด็กหญิง',
    firstNameTh: 'มานี',
    lastNameTh: 'มีใจ',
    nationalId: '1100801234561',
    dateOfBirth: '2014-03-10',
    gender: 'female',
    applyingGradeLevel: 'ม.1',
    programTrack: 'วิทย์-คณิต',
    guardianName: 'วิชัย มีใจ',
    guardianPhone: '0899999999',
    examScore: 88,
    documentsComplete: true,
    status: 'passed',
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-05T00:00:00Z',
  };

  const student = buildStudentFromAdmission(applicant, '69001', 'ห้อง 1');
  assert.equal(student.schoolId, 'sch-1');
  assert.equal(student.studentIdNumber, '69001');
  assert.equal(student.firstNameTh, 'มานี');
  assert.equal(student.lastNameTh, 'มีใจ');
  assert.equal(student.gradeLevel, 'ม.1');
  assert.equal(student.room, 'ห้อง 1');
  assert.equal(student.academicTrack, 'วิทย์-คณิต');
  assert.equal(student.status, 'active');
});

test('maskNationalId masks 13-digit Thai IDs while preserving first and last digits', () => {
  assert.equal(maskNationalId('1100801234567'), '1-xxxx-xxxxx-56-7');
  assert.equal(maskNationalId('1-1008-01234-56-7'), '1-xxxx-xxxxx-56-7');
  assert.equal(maskNationalId(''), '-');
  assert.equal(maskNationalId('123'), '••••••');
});

test('computePdpaSummary summarizes coverage and consent statuses across purposes', () => {
  const students = [
    { id: 'stu-1' },
    { id: 'stu-2' },
    { id: 'stu-3' },
  ] as Student[];

  const consents: StudentPdpaConsentRecord[] = [
    {
      id: 'p-1',
      schoolId: 'sch-1',
      studentId: 'stu-1',
      guardianName: 'ผู้ปกครอง 1',
      guardianRelation: 'บิดา',
      purposes: {
        health_sdq: 'granted',
        photo_attendance: 'granted',
        official_id_moe: 'granted',
        external_ai: 'withdrawn',
      },
      consentDate: '2026-11-01',
      updatedBy: 'parent',
      updatedAt: '2026-11-01T00:00:00Z',
    },
    {
      id: 'p-2',
      schoolId: 'sch-1',
      studentId: 'stu-2',
      guardianName: 'ผู้ปกครอง 2',
      guardianRelation: 'มารดา',
      purposes: {
        health_sdq: 'withdrawn',
        photo_attendance: 'pending',
        official_id_moe: 'granted',
        external_ai: 'granted',
      },
      consentDate: '2026-11-02',
      updatedBy: 'admin',
      updatedAt: '2026-11-02T00:00:00Z',
    },
  ];

  const metrics = computePdpaSummary(students, consents);
  assert.equal(metrics.totalStudents, 3);
  assert.equal(metrics.recordedCount, 2);
  assert.equal(metrics.coveragePercent, 67);
  assert.equal(metrics.byPurpose.health_sdq.granted, 1);
  assert.equal(metrics.byPurpose.health_sdq.withdrawn, 1);
  assert.equal(metrics.byPurpose.health_sdq.pending, 1);
  assert.equal(metrics.byPurpose.official_id_moe.granted, 2);
  assert.equal(metrics.byPurpose.official_id_moe.pending, 1);
});

test('savePdpaConsent marks device-only records as local-only', async () => {
  const result = await savePdpaConsent({
    id: 'pdpa-local',
    schoolId: 'default-school',
    studentId: 'student-local',
    guardianName: 'ผู้ปกครอง',
    guardianRelation: 'มารดา',
    purposes: { ...DEFAULT_PDPA_PURPOSES },
    consentDate: '2026-12-06',
    updatedBy: 'ผู้ปกครอง',
    updatedAt: '2026-12-06T00:00:00.000Z',
  });

  assert.equal(result.persistence, 'local-only');
  assert.equal(result.records[0]?.studentId, 'student-local');
});
