import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canReporterCancelEmergencyIncident,
  canUserAccessEmergencyIncident,
  collectTeacherTargetIds,
  encodeLocationContext,
  mergeEmergencyIncidents,
  parseLocationContext,
  resolveReporterEmergencyContext,
  shouldAutoOpenEmergencyPopup,
  submitEmergencyIncident,
  transitionEmergencyIncidentStatus,
  listLocalEmergencyIncidentsForSchool,
  type EmergencyIncidentRecord,
} from './emergencySos';
import { isNotificationVisibleForUser } from './pushNotifications';
import type { AuthUser, School, Student, Teacher } from '../types';

function installMockLocalStorage() {
  const store = new Map<string, string>();
  const storage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
  const win = {
    dispatchEvent: () => true,
    localStorage: storage,
  };
  Object.defineProperty(globalThis, 'window', { value: win, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'CustomEvent', {
    value: class MockCustomEvent<T = unknown> {
      type: string;
      detail?: T;
      constructor(type: string, init?: { detail?: T }) {
        this.type = type;
        this.detail = init?.detail;
      }
    },
    configurable: true,
    writable: true,
  });
}

const makeSchool = (id = 'school-1'): School => ({
  id,
  code: 'SCH-01',
  nameTh: 'โรงเรียนทดสอบ',
  nameEn: 'Test School',
  slug: 'test-school',
  type: 'public',
  province: 'กรุงเทพมหานคร',
  address: '123 ถนนสุขุมวิท',
  phone: '02-123-4567',
  email: 'info@test.ac.th',
  primaryColor: '#2563eb',
  studentsCount: 100,
  teachersCount: 10,
  academicYear: '2569',
  currentSemester: '1',
  createdAt: '2026-01-01',
  status: 'active',
});

const makeStudent = (overrides: Partial<Student> = {}): Student => ({
  id: 'stu-1',
  schoolId: 'school-1',
  studentIdNumber: '69001',
  firstNameEn: 'Somchai',
  lastNameEn: 'Jaidee',
  firstNameTh: 'สมชาย',
  lastNameTh: 'ใจดี',
  gender: 'male',
  dateOfBirth: '2012-05-10',
  gradeLevel: 'มัธยมศึกษาปีที่ 2 (M.2)',
  room: 'ม.2/1',
  status: 'active',
  avatarUrl: '',
  gpa: 3.5,
  guardianName: 'คุณสมศรี ใจดี',
  guardianRelation: 'มารดา',
  guardianPhone: '081-234-5678',
  guardianEmail: 'parent@test.ac.th',
  bloodType: 'O',
  allergies: ['ถั่วลิสง'],
  enrolledDate: '2026-05-01',
  ...overrides,
});

const makeTeacher = (overrides: Partial<Teacher> = {}): Teacher => ({
  id: 'tch-record-101',
  schoolId: 'school-1',
  teacherIdNumber: 'T-101',
  fullNameTh: 'ครูอารี มีเมตตา',
  fullNameEn: 'Aree Teacher',
  gender: 'female',
  email: 'aree@test.ac.th',
  phone: '089-999-0001',
  avatarUrl: '',
  academicDegree: 'ค.บ.',
  major: 'วิทยาศาสตร์',
  academicStanding: 'ครูชำนาญการ',
  department: 'วิทยาศาสตร์',
  teacherLicenseNo: '12345',
  teachingSubjects: ['วิทยาศาสตร์'],
  homeroomClasses: ['ม.2/1'],
  teachingGrades: ['ม.2'],
  ...overrides,
});

test('collectTeacherTargetIds and canUserAccessEmergencyIncident match teachers via teacherRecordId and email even when auth id differs', () => {
  const student = makeStudent();
  const homeroomTeacher = makeTeacher();
  const otherTeacher = makeTeacher({
    id: 'tch-record-202',
    teacherIdNumber: 'T-202',
    email: 'other@test.ac.th',
    homeroomClasses: ['ม.3/1'],
  });

  const targetIds = collectTeacherTargetIds([homeroomTeacher, otherTeacher], student);
  assert.ok(targetIds.includes('tch-record-101'));
  assert.ok(targetIds.includes('T-101'));
  assert.ok(!targetIds.includes('tch-record-202'));

  const incident: EmergencyIncidentRecord = {
    id: 'sos-test-1',
    school_id: 'school-1',
    reporter_user_id: 'auth-student-1',
    reporter_name: 'สมชาย ใจดี',
    reporter_role: 'student',
    incident_type: 'medical',
    latitude: null,
    longitude: null,
    location_accuracy_meters: null,
    location_error: null,
    target_user_ids: targetIds,
    target_student_ids: ['stu-1'],
    evidence_paths: [],
    evidence_types: [],
    status: 'open',
    created_at: new Date().toISOString(),
  };

  const homeroomAuthUser: AuthUser = {
    id: 'auth-uuid-999', // distinct from tch-record-101!
    schoolId: 'school-1',
    role: 'teacher',
    email: 'aree@test.ac.th',
    fullNameTh: 'ครูอารี มีเมตตา',
    fullNameEn: 'Aree Teacher',
    avatarUrl: '',
    teacherRecordId: 'tch-record-101',
  };
  const unrelatedAuthUser: AuthUser = {
    id: 'auth-uuid-888',
    schoolId: 'school-1',
    role: 'teacher',
    email: 'other@test.ac.th',
    fullNameTh: 'ครูสมศักดิ์',
    fullNameEn: 'Somsak',
    avatarUrl: '',
    teacherRecordId: 'tch-record-202',
  };
  const parentUser: AuthUser = {
    id: 'auth-parent-1',
    schoolId: 'school-1',
    role: 'parent',
    email: 'parent@test.ac.th',
    fullNameTh: 'คุณสมศรี',
    fullNameEn: 'Somsri',
    avatarUrl: '',
    childrenStudentIds: ['stu-1'],
  };
  const otherStudentUser: AuthUser = {
    id: 'auth-student-2',
    schoolId: 'school-1',
    role: 'student',
    email: 'stu2@test.ac.th',
    fullNameTh: 'สมหญิง',
    fullNameEn: 'Somying',
    avatarUrl: '',
    studentRecordId: 'stu-2',
  };
  const reporterStudentUser: AuthUser = {
    id: 'auth-student-1',
    schoolId: 'school-1',
    role: 'student',
    email: 'stu1@test.ac.th',
    fullNameTh: 'สมชาย ใจดี',
    fullNameEn: 'Somchai',
    avatarUrl: '',
    studentRecordId: 'stu-1',
  };

  assert.equal(
    canUserAccessEmergencyIncident(incident, homeroomAuthUser, [homeroomTeacher, otherTeacher]),
    true
  );
  assert.equal(
    canUserAccessEmergencyIncident(incident, unrelatedAuthUser, [homeroomTeacher, otherTeacher]),
    false
  );
  assert.equal(canUserAccessEmergencyIncident(incident, parentUser, [], ['stu-1']), true);
  assert.equal(canUserAccessEmergencyIncident(incident, otherStudentUser), false);
  assert.equal(canUserAccessEmergencyIncident(incident, reporterStudentUser), true);

  // Notification visibility also respects teacherRecordId match
  assert.equal(
    isNotificationVisibleForUser(
      {
        id: 'notif-sos-1',
        title: 'SOS',
        body: 'Help',
        category: 'system',
        timestamp: new Date().toISOString(),
        read: false,
        schoolId: 'school-1',
        targetUserIds: targetIds,
        targetRoles: ['teacher'],
      },
      homeroomAuthUser,
      'school-1'
    ),
    true
  );
});

test('encodeLocationContext and parseLocationContext preserve place note, situation detail, and GPS error cleanly', () => {
  const encoded = encodeLocationContext({
    placeNote: 'อาคาร 2 ชั้น 3',
    detailNote: 'เพื่อนหน้ามืดล้ม',
    gpsError: 'สัญญาณ GPS อ่อน',
  });
  assert.ok(encoded?.includes('สถานที่: อาคาร 2 ชั้น 3'));
  const parsed = parseLocationContext(encoded);
  assert.equal(parsed.placeNote, 'อาคาร 2 ชั้น 3');
  assert.equal(parsed.detailNote, 'เพื่อนหน้ามืดล้ม');
  assert.equal(parsed.gpsError, 'สัญญาณ GPS อ่อน');

  // Legacy plain error string still parses cleanly as gpsError
  const legacyParsed = parseLocationContext('ผู้แจ้งยังไม่ได้อนุญาตให้ใช้พิกัดตำแหน่ง');
  assert.equal(legacyParsed.placeNote, '');
  assert.equal(legacyParsed.gpsError, 'ผู้แจ้งยังไม่ได้อนุญาตให้ใช้พิกัดตำแหน่ง');
});

test('resolveReporterEmergencyContext retrieves student room, blood type, allergies, and guardian phone', () => {
  const student = makeStudent();
  const teacher = makeTeacher();
  const ctx = resolveReporterEmergencyContext(
    {
      reporter_user_id: 'auth-student-1',
      reporter_name: 'สมชาย ใจดี',
      reporter_role: 'student',
      target_student_ids: ['stu-1'],
    },
    [student],
    [teacher]
  );

  assert.equal(ctx.roomLabel, 'ม.2/1');
  assert.equal(ctx.bloodType, 'O');
  assert.deepEqual(ctx.allergies, ['ถั่วลิสง']);
  assert.equal(ctx.emergencyPhone, '081-234-5678');
  assert.deepEqual(ctx.homeroomTeacherNames, ['ครูอารี มีเมตตา']);
});

test('submitEmergencyIncident and transitionEmergencyIncidentStatus work offline/without GPS through full lifecycle', async () => {
  installMockLocalStorage();
  const school = makeSchool();
  const student = makeStudent();
  const teacher = makeTeacher();

  const studentUser: AuthUser = {
    id: 'local-student-1',
    schoolId: school.id,
    role: 'student',
    email: 'stu1@test.ac.th',
    fullNameTh: 'สมชาย ใจดี',
    fullNameEn: 'Somchai',
    avatarUrl: '',
    studentRecordId: student.id,
  };
  const staffUser: AuthUser = {
    id: 'local-teacher-1',
    schoolId: school.id,
    role: 'teacher',
    email: 'aree@test.ac.th',
    fullNameTh: 'ครูอารี มีเมตตา',
    fullNameEn: 'Aree',
    avatarUrl: '',
    teacherRecordId: teacher.id,
  };

  const result = await submitEmergencyIncident({
    lang: 'th',
    currentUser: studentUser,
    activeSchool: school,
    incidentType: 'accident',
    placeNote: 'โรงอาหาร',
    detailNote: 'หกล้มข้อเท้าแพลง',
    location: null,
    locationError: 'ไม่มีสัญญาณ GPS ในอาคาร',
    evidenceFiles: [],
    students: [student],
    teachers: [teacher],
  });

  assert.equal(result.incident.status, 'open');
  assert.equal(result.incident.place_note, 'โรงอาหาร');
  assert.equal(result.incident.detail_note, 'หกล้มข้อเท้าแพลง');

  const storedAfterCreate = listLocalEmergencyIncidentsForSchool(school.id);
  assert.equal(storedAfterCreate.length, 1);

  const acked = await transitionEmergencyIncidentStatus({
    incident: result.incident,
    nextStatus: 'acknowledged',
    currentUser: staffUser,
    schoolId: school.id,
  });
  assert.equal(acked.error, null);
  assert.equal(acked.incident.status, 'acknowledged');

  const responding = await transitionEmergencyIncidentStatus({
    incident: acked.incident,
    nextStatus: 'responding',
    currentUser: staffUser,
    schoolId: school.id,
  });
  assert.equal(responding.incident.status, 'responding');

  const resolved = await transitionEmergencyIncidentStatus({
    incident: responding.incident,
    nextStatus: 'resolved',
    currentUser: staffUser,
    schoolId: school.id,
    resolutionNote: 'นำส่งห้องพยาบาลเรียบร้อย',
  });
  assert.equal(resolved.incident.status, 'resolved');
  assert.equal(resolved.incident.resolution_note, 'นำส่งห้องพยาบาลเรียบร้อย');

  // Verify merge preserves place/detail metadata across remote rows
  const merged = mergeEmergencyIncidents(
    [
      {
        id: resolved.incident.id,
        school_id: school.id,
        reporter_user_id: studentUser.id,
        reporter_name: 'สมชาย ใจดี',
        reporter_role: 'student',
        incident_type: 'accident',
        latitude: null,
        longitude: null,
        location_accuracy_meters: null,
        location_error: resolved.incident.location_error,
        target_user_ids: [],
        target_student_ids: ['stu-1'],
        evidence_paths: [],
        evidence_types: [],
        status: 'resolved',
        resolution_note: 'นำส่งห้องพยาบาลเรียบร้อย',
        created_at: resolved.incident.created_at,
      },
    ],
    listLocalEmergencyIncidentsForSchool(school.id)
  );
  assert.equal(merged[0]?.place_note, 'โรงอาหาร');
  assert.equal(merged[0]?.status, 'resolved');
});

test('shouldAutoOpenEmergencyPopup pops up immediately on open SOS for assigned teachers/admins without interrupting reporter or duplicate alerts', () => {
  const teacher = makeTeacher();
  const student = makeStudent();
  const targetIds = collectTeacherTargetIds([teacher], student);

  const openIncident: EmergencyIncidentRecord = {
    id: 'sos-popup-1',
    school_id: 'school-1',
    reporter_user_id: 'auth-student-1',
    reporter_name: 'สมชาย ใจดี',
    reporter_role: 'student',
    incident_type: 'danger',
    latitude: 13.7563,
    longitude: 100.5018,
    location_accuracy_meters: 15,
    location_error: null,
    target_user_ids: targetIds,
    target_student_ids: ['stu-1'],
    evidence_paths: [],
    evidence_types: [],
    status: 'open',
    created_at: new Date().toISOString(),
  };

  const teacherUser: AuthUser = {
    id: 'auth-teacher-1',
    schoolId: 'school-1',
    role: 'teacher',
    email: 'aree@test.ac.th',
    fullNameTh: 'ครูอารี มีเมตตา',
    fullNameEn: 'Aree',
    avatarUrl: '',
    teacherRecordId: teacher.id,
  };

  const selfTeacherUser: AuthUser = {
    ...teacherUser,
    id: 'auth-student-1',
  };

  const studentUser: AuthUser = {
    id: 'auth-student-1',
    schoolId: 'school-1',
    role: 'student',
    email: 'stu1@test.ac.th',
    fullNameTh: 'สมชาย ใจดี',
    fullNameEn: 'Somchai',
    avatarUrl: '',
    studentRecordId: student.id,
  };

  assert.equal(
    shouldAutoOpenEmergencyPopup({
      incident: openIncident,
      currentUser: teacherUser,
      teachers: [teacher],
      seenIds: new Set(),
    }),
    true
  );

  // Already seen should not re-trigger
  assert.equal(
    shouldAutoOpenEmergencyPopup({
      incident: openIncident,
      currentUser: teacherUser,
      teachers: [teacher],
      seenIds: new Set(['sos-popup-1']),
    }),
    false
  );

  // Acknowledged incident does not hijack screen automatically
  assert.equal(
    shouldAutoOpenEmergencyPopup({
      incident: { ...openIncident, status: 'acknowledged' },
      currentUser: teacherUser,
      teachers: [teacher],
      seenIds: new Set(),
    }),
    false
  );

  // Reporter does not get hijacked by own SOS
  assert.equal(
    shouldAutoOpenEmergencyPopup({
      incident: openIncident,
      currentUser: selfTeacherUser,
      teachers: [teacher],
      seenIds: new Set(),
    }),
    false
  );

  // Students do not receive staff critical popups
  assert.equal(
    shouldAutoOpenEmergencyPopup({
      incident: openIncident,
      currentUser: studentUser,
      teachers: [teacher],
      seenIds: new Set(),
    }),
    false
  );
});

test('canReporterCancelEmergencyIncident allows reporter cancel only while incident is open', async () => {
  installMockLocalStorage();
  const school = makeSchool();
  const student = makeStudent();
  const teacher = makeTeacher();

  const studentUser: AuthUser = {
    id: 'auth-student-1',
    schoolId: school.id,
    role: 'student',
    email: 'stu1@test.ac.th',
    fullNameTh: 'สมชาย ใจดี',
    fullNameEn: 'Somchai',
    avatarUrl: '',
    studentRecordId: student.id,
  };
  const otherStudentUser: AuthUser = {
    ...studentUser,
    id: 'auth-student-2',
    studentRecordId: 'stu-2',
  };
  const teacherUser: AuthUser = {
    id: 'auth-teacher-1',
    schoolId: school.id,
    role: 'teacher',
    email: 'aree@test.ac.th',
    fullNameTh: 'ครูอารี มีเมตตา',
    fullNameEn: 'Aree',
    avatarUrl: '',
    teacherRecordId: teacher.id,
  };

  const created = await submitEmergencyIncident({
    lang: 'th',
    currentUser: studentUser,
    activeSchool: school,
    incidentType: 'medical',
    placeNote: 'ห้องสมุด',
    location: null,
    locationError: null,
    evidenceFiles: [],
    students: [student],
    teachers: [teacher],
  });

  assert.equal(canReporterCancelEmergencyIncident(created.incident, studentUser), true);
  assert.equal(canReporterCancelEmergencyIncident(created.incident, otherStudentUser), false);
  assert.equal(canReporterCancelEmergencyIncident(created.incident, teacherUser), false);

  const acked = await transitionEmergencyIncidentStatus({
    incident: created.incident,
    nextStatus: 'acknowledged',
    currentUser: teacherUser,
    schoolId: school.id,
  });

  assert.equal(canReporterCancelEmergencyIncident(acked.incident, studentUser), false);

  const blockedCancel = await transitionEmergencyIncidentStatus({
    incident: acked.incident,
    nextStatus: 'cancelled',
    currentUser: studentUser,
    schoolId: school.id,
  });
  assert.ok(blockedCancel.error);
  assert.equal(blockedCancel.incident.status, 'acknowledged');
});
