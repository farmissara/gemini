import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  detectConsecutiveAbsentStudents,
  hasPassedCheckoutCutoffWithGrace,
  hasPassedCutoffWithGrace,
  isRealEmailAddress,
  isSchoolInstructionalDay,
  normalizeAttendanceAlertPolicy,
  selectMissingCheckinStudents,
  selectMissingCheckoutStudents,
  selectNotifiableAbsentStudents,
} from './attendanceAlertsLogic.ts';
import type { AttendanceRecord, InfirmaryVisit, LeaveRequest, Student } from '../types.ts';

function makeStudent(id: string, studentIdNumber: string, name: string, status: Student['status'] = 'active'): Student {
  const [firstNameTh, lastNameTh = 'ใจดี'] = name.split(' ');
  return {
    id,
    schoolId: 'school-1',
    studentIdNumber,
    prefixTh: 'เด็กชาย',
    firstNameTh,
    lastNameTh,
    firstNameEn: firstNameTh,
    lastNameEn: lastNameTh,
    gender: 'other',
    dateOfBirth: '2012-01-01',
    gradeLevel: 'ม.1',
    room: '1',
    status,
    avatarUrl: '',
    gpa: 3.5,
    guardianName: 'ผู้ปกครองทดสอบ',
    guardianRelation: 'บิดา/มารดา',
    guardianPhone: '0812345678',
    guardianEmail: '',
    enrolledDate: '2026-05-01',
  };
}

describe('attendanceAlertsLogic', () => {
  it('normalizes policy defaults, config fallbacks, and clamps bounds safely', () => {
    const fallback = normalizeAttendanceAlertPolicy(undefined, {
      schoolStartTime: '07:45',
      lateCutoffTime: '08:10',
      absenceCutoffTime: '08:50',
      checkoutStartTime: '15:40',
    });
    assert.equal(fallback.schoolStartTime, '07:45');
    assert.equal(fallback.lateCutoffTime, '08:10');
    assert.equal(fallback.absenceCutoffTime, '08:50');
    assert.equal(fallback.absenceAlertGraceMinutes, 20);
    assert.equal(fallback.consecutiveAbsenceAlertDays, 2);
    assert.equal(fallback.autoNotifyParentOnAbsent, true);
    assert.equal(fallback.autoNotifyMissingCheckinAfterCutoff, true);
    assert.equal(fallback.autoNotifyParentsMissingCheckin, true);
    assert.equal(fallback.safeCheckoutAlertEnabled, true);
    assert.equal(fallback.autoNotifyParentOnCheckout, true);
    assert.equal(fallback.checkoutAlertGraceMinutes, 30);
    assert.equal(fallback.examEligibilityWarningThresholdPercent, 85);
    assert.equal(fallback.autoNotifyExamEligibilityRisk, true);

    const clamped = normalizeAttendanceAlertPolicy({
      absenceCutoffTime: '25:99',
      absenceAlertGraceMinutes: 999,
      consecutiveAbsenceAlertDays: 1,
      autoNotifyParentOnAbsent: false,
      safeCheckoutAlertEnabled: false,
      autoNotifyParentOnCheckout: false,
      checkoutAlertGraceMinutes: 999,
      examEligibilityWarningThresholdPercent: 99,
      autoNotifyExamEligibilityRisk: false,
    });
    assert.equal(clamped.absenceCutoffTime, '09:00');
    assert.equal(clamped.absenceAlertGraceMinutes, 240);
    assert.equal(clamped.consecutiveAbsenceAlertDays, 2);
    assert.equal(clamped.autoNotifyParentOnAbsent, false);
    assert.equal(clamped.safeCheckoutAlertEnabled, false);
    assert.equal(clamped.autoNotifyParentOnCheckout, false);
    assert.equal(clamped.checkoutAlertGraceMinutes, 240);
    assert.equal(clamped.examEligibilityWarningThresholdPercent, 95);
    assert.equal(clamped.autoNotifyExamEligibilityRisk, false);
  });

  it('filters synthetic .invalid accounts from email notifications', () => {
    assert.equal(isRealEmailAddress('parent@gmail.com'), true);
    assert.equal(isRealEmailAddress('  Kru.Admin@school.ac.th '), true);
    assert.equal(isRealEmailAddress('p_66001@accounts.eduverse.invalid'), false);
    assert.equal(isRealEmailAddress('test@demo.invalid'), false);
    assert.equal(isRealEmailAddress('not-an-email'), false);
    assert.equal(isRealEmailAddress(null), false);
  });

  it('skips weekends, Thai public/lunar holidays, and custom school holidays', () => {
    // 2026-12-05 is Saturday AND Father's Day
    assert.equal(isSchoolInstructionalDay('2026-12-05').instructional, false);
    // 2026-12-07 is Father's Day observed (Monday)
    const observed = isSchoolInstructionalDay('2026-12-07');
    assert.equal(observed.instructional, false);
    // 2026-03-03 is Makha Bucha Day (Tuesday)
    const makhaBucha = isSchoolInstructionalDay('2026-03-03');
    assert.equal(makhaBucha.instructional, false);
    // Custom school holiday on regular Wednesday
    const customOff = isSchoolInstructionalDay('2026-06-17', 'school-1', [
      {
        id: 'custom-1',
        date: '2026-06-17',
        nameTh: 'วันกีฬาสีโรงเรียน',
        nameEn: 'Sports Day',
        type: 'school',
        isSchoolDayOff: true,
      },
    ]);
    assert.equal(customOff.instructional, false);
    assert.equal(customOff.holidayNameTh, 'วันกีฬาสีโรงเรียน');
    // Regular instructional Thursday
    assert.equal(isSchoolInstructionalDay('2026-06-18').instructional, true);
  });

  it('evaluates cutoff + grace minutes accurately', () => {
    assert.equal(hasPassedCutoffWithGrace(9 * 60 + 19, '09:00', 20), false);
    assert.equal(hasPassedCutoffWithGrace(9 * 60 + 20, '09:00', 20), true);
    assert.equal(hasPassedCutoffWithGrace(9 * 60, '09:00', 0), true);
  });

  it('selects only active missing check-in students and respects full-day approved leaves', () => {
    const s1 = makeStudent('stu-1', '1001', 'สมชาย ก'); // Present at gate
    const s2 = makeStudent('stu-2', '1002', 'สมหญิง ข'); // Approved sick leave
    const s3 = makeStudent('stu-3', '1003', 'สมปอง ค'); // Missing check-in (has check_out only or nothing)
    const s4 = makeStudent('stu-4', '1004', 'สมศรี ง'); // Pending leave only -> still missing check-in
    const s5 = makeStudent('stu-5', '1005', 'ลาออก จ', 'graduated'); // Inactive

    const attendance = [
      { id: 'a1', schoolId: 'school-1', studentId: 'stu-1', date: '2026-06-18', status: 'present', recordType: 'check_in' },
      { id: 'a2', schoolId: 'school-1', studentId: 'stu-3', date: '2026-06-18', status: 'present', recordType: 'check_out' },
    ] as AttendanceRecord[];

    const leaveRequests = [
      {
        id: 'l1',
        schoolId: 'school-1',
        userId: 'stu-2',
        userName: 'สมหญิง ข',
        userRole: 'student',
        leaveType: 'sick',
        startDate: '2026-06-18',
        endDate: '2026-06-18',
        reason: 'ไข้สูง',
        status: 'approved',
        createdAt: '2026-06-18T07:00:00Z',
      },
      {
        id: 'l2',
        schoolId: 'school-1',
        userId: 'stu-4',
        userName: 'สมศรี ง',
        userRole: 'student',
        leaveType: 'personal',
        startDate: '2026-06-18',
        endDate: '2026-06-18',
        reason: 'รออนุมัติ',
        status: 'pending',
        createdAt: '2026-06-18T07:10:00Z',
      },
    ] as LeaveRequest[];

    const missing = selectMissingCheckinStudents({
      students: [s1, s2, s3, s4, s5],
      attendance,
      leaveRequests,
      dateStr: '2026-06-18',
    });

    assert.deepEqual(
      missing.map((s) => s.id),
      ['stu-3', 'stu-4'],
    );
  });

  it('distinguishes homeroom gate-exclusion vs period attendance absence notifications', () => {
    const s1 = makeStudent('stu-1', '1001', 'มานะ ก'); // Scanned present at morning gate, skipped period 3
    const s2 = makeStudent('stu-2', '1002', 'ปิติ ข'); // Approved hourly leave for period 3

    const gateAttendance = [
      { id: 'g1', schoolId: 'school-1', studentId: 'stu-1', date: '2026-06-18', status: 'present', recordType: 'check_in' },
    ] as AttendanceRecord[];

    const leaveRequests = [
      {
        id: 'l-hourly',
        schoolId: 'school-1',
        userId: 'stu-2',
        userName: 'ปิติ ข',
        userRole: 'student',
        leaveType: 'sick',
        leaveScope: 'period_hourly',
        periodNumber: 3,
        startDate: '2026-06-18',
        endDate: '2026-06-18',
        reason: 'เข้าห้องพยาบาลคาบ 3',
        status: 'approved',
        createdAt: '2026-06-18T10:00:00Z',
      },
    ] as LeaveRequest[];

    // Homeroom import with excludePresentGateAttendance: true skips s1 (already at school) & s2?
    // Actually s2 has hourly leave only, so for homeroom s2 is flagged unless checked in, whereas period 3 skips s2
    const homeroomNotify = selectNotifiableAbsentStudents({
      students: [s1, s2],
      records: [
        { studentId: 'stu-1', date: '2026-06-18', status: 'absent' },
        { studentId: 'stu-2', date: '2026-06-18', status: 'absent' },
      ],
      gateAttendance,
      leaveRequests,
      excludePresentGateAttendance: true,
    });
    assert.deepEqual(
      homeroomNotify.map((item) => item.student.id),
      ['stu-2'],
    );

    // Period 3 attendance: s1 DID check in at gate, but skipped period 3 -> MUST notify parent; s2 has hourly leave for period 3 -> MUST skip
    const periodNotify = selectNotifiableAbsentStudents({
      students: [s1, s2],
      records: [
        { studentId: 'stu-1', date: '2026-06-18', status: 'absent', periodNumber: 3, courseId: 'c1' },
        { studentId: 'stu-2', date: '2026-06-18', status: 'absent', periodNumber: 3, courseId: 'c1' },
      ],
      gateAttendance,
      leaveRequests,
      excludePresentGateAttendance: false,
    });
    assert.deepEqual(
      periodNotify.map((item) => item.student.id),
      ['stu-1'],
    );
  });

  it('detects consecutive absences across instructional days while skipping weekends', () => {
    // Friday 2026-06-19 + Monday 2026-06-22 = 2 consecutive instructional days (Sat/Sun ignored)
    const s1 = makeStudent('stu-1', '1001', 'อาทิตย์ ก'); // Absent Fri + missing Mon
    const s2 = makeStudent('stu-2', '1002', 'จันทร์ ข'); // Absent Fri + Approved leave Mon -> streak broken

    const attendance = [
      { id: 'a1', schoolId: 'school-1', studentId: 'stu-1', date: '2026-06-19', status: 'absent', recordType: 'check_in' },
      { id: 'a2', schoolId: 'school-1', studentId: 'stu-2', date: '2026-06-19', status: 'absent', recordType: 'check_in' },
    ] as AttendanceRecord[];

    const leaveRequests = [
      {
        id: 'l-mon',
        schoolId: 'school-1',
        userId: 'stu-2',
        userName: 'จันทร์ ข',
        userRole: 'student',
        leaveType: 'sick',
        startDate: '2026-06-22',
        endDate: '2026-06-22',
        reason: 'ลาป่วย',
        status: 'approved',
        createdAt: '2026-06-22T07:00:00Z',
      },
    ] as LeaveRequest[];

    const flagged = detectConsecutiveAbsentStudents({
      students: [s1, s2],
      attendance,
      leaveRequests,
      upToDateStr: '2026-06-22',
      thresholdDays: 2,
      extraAbsentStudentIdsOnTargetDate: new Set(['stu-1']),
    });

    assert.equal(flagged.length, 1);
    assert.equal(flagged[0].student.id, 'stu-1');
    assert.equal(flagged[0].streakDays, 2);
    assert.deepEqual(flagged[0].dates, ['2026-06-22', '2026-06-19']);
  });

  it('evaluates Safe Checkout grace cutoff and selects missing checkout & infirmary students accurately', () => {
    assert.equal(hasPassedCheckoutCutoffWithGrace(16 * 60 + 29, '16:00', 30), false);
    assert.equal(hasPassedCheckoutCutoffWithGrace(16 * 60 + 30, '16:00', 30), true);
    assert.equal(hasPassedCheckoutCutoffWithGrace(15 * 60 + 30, '15:30', 0), true);

    const s1 = makeStudent('stu-1', '1001', 'Checked Out');
    const s2 = makeStudent('stu-2', '1002', 'Missing Checkout');
    const s3 = makeStudent('stu-3', '1003', 'Infirmary Resting');
    const s4 = makeStudent('stu-4', '1004', 'Sent Home');
    const s5 = makeStudent('stu-5', '1005', 'Graduated Student', 'graduated');

    const attendance = [
      { id: 'c1', schoolId: 'school-1', studentId: 'stu-1', date: '2026-06-18', time: '07:45', status: 'present', recordType: 'check_in' },
      { id: 'c1-out', schoolId: 'school-1', studentId: 'stu-1', date: '2026-06-18', time: '16:05', status: 'present', recordType: 'check_out' },
      { id: 'c2', schoolId: 'school-1', studentId: 'stu-2', date: '2026-06-18', time: '07:50', status: 'present', recordType: 'check_in' },
      { id: 'c3', schoolId: 'school-1', studentId: 'stu-3', date: '2026-06-18', time: '08:05', status: 'late', recordType: 'check_in' },
      { id: 'c4', schoolId: 'school-1', studentId: 'stu-4', date: '2026-06-18', time: '07:55', status: 'present', recordType: 'check_in' },
      { id: 'c5', schoolId: 'school-1', studentId: 'stu-5', date: '2026-06-18', time: '07:55', status: 'present', recordType: 'check_in' },
    ] as AttendanceRecord[];

    const infirmaryVisits = [
      {
        id: 'inf-1',
        schoolId: 'school-1',
        studentId: 'stu-3',
        studentName: 'Infirmary Resting',
        gradeRoom: 'ม.1/1',
        visitDate: '2026-06-18',
        visitTime: '13:20',
        symptoms: 'ปวดศีรษะ มีไข้',
        category: 'fever',
        temperature: 38.2,
        treatment: 'พักดูอาการ',
        bedNumber: 'เตียง 2',
        status: 'resting',
        recordedByNurse: 'พยาบาล',
        parentNotified: true,
      },
      {
        id: 'inf-2',
        schoolId: 'school-1',
        studentId: 'stu-4',
        studentName: 'Sent Home',
        gradeRoom: 'ม.1/1',
        visitDate: '2026-06-18',
        visitTime: '11:00',
        symptoms: 'ท้องเสีย',
        category: 'stomachache',
        temperature: 36.8,
        treatment: 'ผู้ปกครองรับกลับบ้าน',
        status: 'sent_home',
        recordedByNurse: 'พยาบาล',
        parentNotified: true,
      },
    ] as InfirmaryVisit[];

    const flagged = selectMissingCheckoutStudents({
      students: [s1, s2, s3, s4, s5],
      attendance,
      leaveRequests: [],
      infirmaryVisits,
      dateStr: '2026-06-18',
    });

    assert.deepEqual(
      flagged.map((item) => [item.student.id, item.reason]),
      [
        ['stu-3', 'resting_in_infirmary'],
        ['stu-2', 'checked_in_no_checkout'],
      ],
    );
    assert.equal(flagged[0].infirmaryVisit?.bedNumber, 'เตียง 2');
    assert.equal(flagged[1].checkInTime, '07:50');
  });
});
