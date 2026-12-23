import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildCorrectionPrefillFromHistoryRow,
  buildPersonalDailyAttendanceRows,
  formatDurationLabel,
  formatThaiShortDateLabel,
  resolveRecordPhotoSource,
} from './personalAttendanceHistory';
import type { AttendanceCorrectionRequest, AttendanceRecord, LeaveRequest } from '../types';

test('formatThaiShortDateLabel formats weekday and Buddhist 2-digit year', () => {
  // 2026-11-26 is Thursday (พฤ), 2026 + 543 = 2569 -> 69
  assert.equal(formatThaiShortDateLabel('2026-11-26'), 'พฤ 26/11/69');
});

test('formatDurationLabel calculates worked/attended hours and minutes cleanly', () => {
  assert.equal(formatDurationLabel('10:40', '20:27'), '9:47');
  assert.equal(formatDurationLabel('07:50:12', '15:50:00'), '7:59');
  assert.equal(formatDurationLabel('10:00', undefined), undefined);
});

test('buildPersonalDailyAttendanceRows merges gate check-in, check-out, leave, absent, and correction for both teacher and student', () => {
  const attendance: AttendanceRecord[] = [
    {
      id: 'att-1',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-11-26',
      time: '07:45:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      photoUrl: 'sch-1/u-1/att-1.jpg',
    },
    {
      id: 'att-2',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_out',
      date: '2026-11-26',
      time: '16:30:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-3',
      studentId: 'u-teacher-1',
      recordType: 'check_in',
      date: '2026-11-25',
      time: '08:19:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
  ];
  const leaves: LeaveRequest[] = [
    {
      id: 'lv-1',
      userId: 't-1',
      userName: 'ครูสมศรี',
      userRole: 'teacher',
      leaveType: 'sick',
      startDate: '2026-11-24',
      endDate: '2026-11-24',
      reason: 'ไข้หวัด',
      status: 'approved',
      createdAt: '2026-11-24T06:00:00Z',
    },
  ];
  const corrections: AttendanceCorrectionRequest[] = [
    {
      id: 'corr-1',
      schoolId: 'sch-1',
      requesterId: 't-1',
      requesterName: 'ครูสมศรี',
      requesterRole: 'teacher',
      targetScope: 'gate_checkin',
      issueType: 'late_arrival',
      date: '2026-11-25',
      originalTime: '08:19',
      requestedTime: '08:00',
      requestedStatus: 'present',
      reason: 'ติดภารกิจหน้าเสาธง',
      stage: 'pending_admin',
      createdAt: '2026-11-25T08:30:00Z',
    },
  ];

  const rows = buildPersonalDailyAttendanceRows({
    targetIds: ['t-1', 'u-teacher-1'],
    attendance,
    leaveRequests: leaves,
    correctionRequests: corrections,
    schoolId: 'sch-1',
    todayDateStr: '2026-11-26',
    daysLookback: 7,
  });

  const nov26 = rows.find((r) => r.date === '2026-11-26');
  const nov25 = rows.find((r) => r.date === '2026-11-25');
  const nov24 = rows.find((r) => r.date === '2026-11-24');
  const nov23 = rows.find((r) => r.date === '2026-11-23');

  assert.ok(nov26 && nov25 && nov24 && nov23);
  assert.equal(nov26.statusKey, 'present');
  assert.equal(nov26.checkInTime, '07:45');
  assert.equal(nov26.checkOutTime, '16:30');
  assert.equal(nov26.durationLabel, '8:45');

  assert.equal(nov25.statusKey, 'late');
  assert.equal(nov25.correctionRequest?.id, 'corr-1');

  assert.equal(nov24.statusKey, 'leave');
  assert.equal(nov24.statusLabelTh, 'ลาป่วย');

  assert.equal(nov23.statusKey, 'absent');
});

test('resolveRecordPhotoSource returns only an attendance photo, never a profile avatar', () => {
  assert.equal(
    resolveRecordPhotoSource({
      id: '1',
      studentId: 's1',
      date: '2026-11-26',
      time: '07:50',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      photoStoragePath: 'sch-1/u1/1.jpg',
    }),
    'sch-1/u1/1.jpg'
  );
  assert.equal(
    resolveRecordPhotoSource({
      id: '2',
      studentId: 's1',
      date: '2026-11-26',
      time: '07:50',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      photoUrl: 'data:image/jpeg;base64,abc',
    }),
    'data:image/jpeg;base64,abc'
  );
  assert.equal(
    resolveRecordPhotoSource({
      id: '3',
      studentId: 's1',
      date: '2026-11-26',
      time: '07:50',
      status: 'present',
      checkinMethod: 'selfie_geofence',
      userAvatar: 'https://example.com/profile.jpg',
    }),
    undefined
  );
});

test('buildPersonalDailyAttendanceRows re-evaluates legacy late check-ins against school lateCutoffTime', () => {
  const attendance: AttendanceRecord[] = [
    {
      id: 'att-tue',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-22',
      time: '08:01:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-mon',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-21',
      time: '08:50:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-fri',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-18',
      time: '08:07:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-thu',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-17',
      time: '13:48:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-wed-exact',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-16',
      time: '08:30:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-tue-approved-late',
      studentId: 't-1',
      teacherId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-15',
      time: '08:10:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
  ];
  const corrections: AttendanceCorrectionRequest[] = [
    {
      id: 'corr-approved-late',
      schoolId: 'sch-1',
      requesterId: 't-1',
      requesterName: 'ครูสมศรี',
      requesterRole: 'teacher',
      targetScope: 'gate_checkin',
      issueType: 'late_arrival',
      date: '2026-12-15',
      originalTime: '08:10',
      requestedTime: '08:10',
      requestedStatus: 'late',
      reason: 'อนุมัติบันทึกมาสาย',
      stage: 'approved',
      createdAt: '2026-12-15T09:00:00Z',
    },
  ];

  const rows = buildPersonalDailyAttendanceRows({
    targetIds: ['t-1'],
    attendance,
    leaveRequests: [],
    correctionRequests: corrections,
    schoolId: 'sch-1',
    todayDateStr: '2026-12-23',
    daysLookback: 14,
    lateCutoffTime: '08:30',
  });

  const byDate = new Map(rows.map((r) => [r.date, r]));
  assert.equal(byDate.get('2026-12-23')?.statusKey, 'pending_today');
  assert.equal(byDate.get('2026-12-22')?.statusKey, 'present');
  assert.equal(byDate.get('2026-12-22')?.statusLabelTh, 'ปกติ');
  assert.equal(byDate.get('2026-12-21')?.statusKey, 'late');
  assert.equal(byDate.get('2026-12-18')?.statusKey, 'present');
  assert.equal(byDate.get('2026-12-17')?.statusKey, 'late');
  assert.equal(byDate.get('2026-12-16')?.statusKey, 'present');
  assert.equal(byDate.get('2026-12-15')?.statusKey, 'late');
  assert.equal(byDate.get('2026-12-14')?.statusKey, 'absent');
});

test('buildPersonalDailyAttendanceRows identifies missing checkout, in-progress today, early checkout, partial day, and complete days', () => {
  const attendance: AttendanceRecord[] = [
    // Today check-in only -> in progress (not flagged incomplete)
    {
      id: 'att-today',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-23',
      time: '08:05:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    // Past day check-in only -> missing checkout (incomplete)
    {
      id: 'att-missing-out',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-22',
      time: '08:01:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    // Full day late arrival (08:50 - 16:54 = 8:04 >= 7:00 and 16:54 >= 15:30) -> complete
    {
      id: 'att-full-in',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-21',
      time: '08:50:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-full-out',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_out',
      date: '2026-12-21',
      time: '16:54:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    // Early checkout (08:00 - 13:00 < 15:30) -> early_checkout (incomplete)
    {
      id: 'att-early-in',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-18',
      time: '08:00:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-early-out',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_out',
      date: '2026-12-18',
      time: '13:00:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    // Partial day even though checkout >= 15:30 (13:48 - 16:00 = 2:12 < 7:00) -> incomplete_hours
    {
      id: 'att-partial-in',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-17',
      time: '13:48:00',
      status: 'late',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-partial-out',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_out',
      date: '2026-12-17',
      time: '16:00:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    // Exact boundary day (08:30 - 15:30 = 7:00) -> complete
    {
      id: 'att-exact-in',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_in',
      date: '2026-12-16',
      time: '08:30:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
    {
      id: 'att-exact-out',
      studentId: 't-1',
      userType: 'teacher',
      recordType: 'check_out',
      date: '2026-12-16',
      time: '15:30:00',
      status: 'present',
      checkinMethod: 'selfie_geofence',
    },
  ];
  const leaves: LeaveRequest[] = [
    {
      id: 'lv-15',
      userId: 't-1',
      userName: 'ครูสมศรี',
      userRole: 'teacher',
      leaveType: 'sick',
      startDate: '2026-12-15',
      endDate: '2026-12-15',
      reason: 'ป่วย',
      status: 'approved',
      createdAt: '2026-12-15T06:00:00Z',
    },
  ];

  const rows = buildPersonalDailyAttendanceRows({
    targetIds: ['t-1'],
    attendance,
    leaveRequests: leaves,
    schoolId: 'sch-1',
    todayDateStr: '2026-12-23',
    daysLookback: 14,
    lateCutoffTime: '08:30',
    checkoutStartTime: '15:30',
  });
  const byDate = new Map(rows.map((r) => [r.date, r]));

  const dec23 = byDate.get('2026-12-23')!;
  assert.equal(dec23.completenessKey, 'in_progress');
  assert.equal(dec23.completenessLabelTh, 'กำลังปฏิบัติงาน');
  assert.equal(dec23.isIncomplete, false);

  const dec22 = byDate.get('2026-12-22')!;
  assert.equal(dec22.statusKey, 'present');
  assert.equal(dec22.completenessKey, 'missing_checkout');
  assert.equal(dec22.completenessLabelTh, 'ลืมลงเวลาออก');
  assert.equal(dec22.isIncomplete, true);
  assert.deepEqual(buildCorrectionPrefillFromHistoryRow(dec22), {
    targetScope: 'gate_checkout',
    issueType: 'forgot_checkout',
    date: '2026-12-22',
    originalTime: '',
  });

  const dec21 = byDate.get('2026-12-21')!;
  assert.equal(dec21.statusKey, 'late');
  assert.equal(dec21.completenessKey, 'complete');
  assert.equal(dec21.isIncomplete, false);

  const dec18 = byDate.get('2026-12-18')!;
  assert.equal(dec18.completenessKey, 'early_checkout');
  assert.equal(dec18.completenessLabelTh, 'ออกก่อนเวลา');
  assert.equal(dec18.isIncomplete, true);
  assert.deepEqual(buildCorrectionPrefillFromHistoryRow(dec18), {
    targetScope: 'gate_checkout',
    issueType: 'time_mismatch',
    date: '2026-12-18',
    originalTime: '13:00',
  });

  const dec17 = byDate.get('2026-12-17')!;
  assert.equal(dec17.completenessKey, 'incomplete_hours');
  assert.equal(dec17.completenessLabelTh, 'ไม่เต็มวัน');
  assert.equal(dec17.isIncomplete, true);

  const dec16 = byDate.get('2026-12-16')!;
  assert.equal(dec16.completenessKey, 'complete');
  assert.equal(dec16.isIncomplete, false);

  const dec15 = byDate.get('2026-12-15')!;
  assert.equal(dec15.statusKey, 'leave');
  assert.equal(dec15.completenessKey, 'not_applicable');
  assert.equal(dec15.isIncomplete, false);

  const dec14 = byDate.get('2026-12-14')!;
  assert.equal(dec14.statusKey, 'absent');
  assert.equal(dec14.completenessKey, 'not_applicable');
  assert.equal(dec14.isIncomplete, false);
});

