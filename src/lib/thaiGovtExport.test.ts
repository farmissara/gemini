import assert from 'node:assert/strict';
import test from 'node:test';
import type { Course, GradeRecord, Student, Teacher } from '../types.ts';
import {
  buildDmcStudentExportRows,
  buildSchoolMisCourseGradeRows,
  buildSchoolMisTeacherRows,
  buildSgsNietsGpaxRows,
  isValidThaiNationalId,
  validateDmcReadiness,
} from './thaiGovtExport.ts';

function computeValidThaiId(first12: string): string {
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(first12[i]) * (13 - i);
  }
  const check = (11 - (sum % 11)) % 10;
  return `${first12}${check}`;
}

const VALID_ID_1 = computeValidThaiId('110080123456');
const VALID_ID_2 = computeValidThaiId('130990011223');

function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: 'stu-1',
    schoolId: 'sch-1',
    studentIdNumber: '67001',
    nationalId: VALID_ID_1,
    prefixTh: 'เด็กชาย',
    firstNameTh: 'กิตติ',
    lastNameTh: 'รักเรียน',
    firstNameEn: 'Kitti',
    lastNameEn: 'Rakrian',
    gender: 'male',
    dateOfBirth: '2012-05-15',
    gradeLevel: 'ม.1',
    room: 'ห้อง 1',
    status: 'active',
    avatarUrl: '',
    gpa: 3.5,
    guardianName: 'สมชาย รักเรียน',
    guardianRelation: 'บิดา',
    guardianPhone: '0812345678',
    guardianEmail: 'parent@example.com',
    enrolledDate: '2024-05-16',
    ...overrides,
  };
}

function makeCourse(overrides: Partial<Course> = {}): Course {
  return {
    id: 'course-1',
    schoolId: 'sch-1',
    code: 'ท21101',
    titleTh: 'ภาษาไทยพื้นฐาน',
    titleEn: 'Thai Language 1',
    category: 'core',
    courseType: 'core',
    learningArea: 'thai',
    credits: 1.5,
    teacherName: 'ครูสมศรี',
    teacherEmail: 'somsri@school.ac.th',
    department: 'ภาษาไทย',
    schedule: 'Mon 08:30',
    room: 'ม.1/1',
    academicYear: '2568',
    semester: '1',
    enrolledStudentIds: ['stu-1'],
    description: '',
    ...overrides,
  };
}

test('isValidThaiNationalId validates official 13-digit check digits and rejects invalid ones', () => {
  assert.equal(isValidThaiNationalId(VALID_ID_1), true);
  assert.equal(isValidThaiNationalId(`${VALID_ID_1.slice(0, 12)}${(Number(VALID_ID_1[12]) + 1) % 10}`), false);
  assert.equal(isValidThaiNationalId('1111111111111'), false);
  assert.equal(isValidThaiNationalId('12345'), false);
  assert.equal(isValidThaiNationalId(''), false);
});

test('validateDmcReadiness flags missing fields and bad national IDs accurately', () => {
  const ready = makeStudent();
  const broken = makeStudent({
    id: 'stu-2',
    studentIdNumber: '67002',
    nationalId: '1100801234569',
    dateOfBirth: '',
    guardianName: '',
  });
  // Ensure broken nationalId is definitely invalid check digit if it happened to match
  if (isValidThaiNationalId(broken.nationalId)) {
    broken.nationalId = '1100801234568';
  }

  const summary = validateDmcReadiness([ready, broken]);
  assert.equal(summary.totalRecords, 2);
  assert.equal(summary.readyCount, 1);
  assert.equal(summary.issueCount, 1);
  assert.equal(summary.readinessPercent, 50);
  assert.equal(summary.issues[0].studentId, 'stu-2');
  assert.equal(summary.issues[0].issues.length, 3);
});

test('buildDmcStudentExportRows formats Buddhist Era birth dates and Thai headers', () => {
  const rows = buildDmcStudentExportRows([makeStudent()], { code: 'SCH-01', nameTh: 'โรงเรียนทดสอบ' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['รหัสสถานศึกษา'], 'SCH-01');
  assert.equal(rows[0]['เลขประจำตัวประชาชน'], VALID_ID_1);
  assert.equal(rows[0]['วันเดือนปีเกิด (พ.ศ.)'], '15/05/2555');
  assert.equal(rows[0]['เพศ'], 'ชาย');
});

test('buildSchoolMisCourseGradeRows filters by academicYear/semester and resolves grades', () => {
  const students = [makeStudent()];
  const courses = [
    makeCourse(),
    makeCourse({
      id: 'course-2',
      code: 'ค21201',
      titleTh: 'คณิตศาสตร์เพิ่มเติม',
      courseType: 'elective',
      learningArea: 'math',
      credits: 1.0,
    }),
  ];
  const grades: GradeRecord[] = [
    {
      id: 'g-1',
      studentId: 'stu-1',
      courseId: 'course-1',
      academicYear: '2568',
      semester: '1',
      quizScore: 20,
      midtermScore: 20,
      finalScore: 25,
      assignmentScore: 20,
      totalScore: 85,
      letterGrade: '4',
      gradePoint: 4.0,
    },
    {
      id: 'g-2',
      studentId: 'stu-1',
      courseId: 'course-2',
      academicYear: '2567',
      semester: '2',
      midtermScore: 15,
      finalScore: 20,
      assignmentScore: 15,
      quizScore: 10,
      totalScore: 60,
      letterGrade: '2',
      gradePoint: 2.0,
    },
  ];

  const rows = buildSchoolMisCourseGradeRows(students, courses, grades, '2568', '1', 'thai');
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['รหัสวิชา'], 'ท21101');
  assert.equal(rows[0]['กลุ่มสาระการเรียนรู้'], 'ภาษาไทย');
  assert.equal(rows[0]['ผลการเรียน (SchoolMIS)'], '4');
});

test('buildSchoolMisTeacherRows maps employment type and license expiry to BE format', () => {
  const teacher: Teacher = {
    id: 't-1',
    teacherIdNumber: 'T-001',
    fullNameTh: 'สมศรี ใจดี',
    fullNameEn: 'Somsri Jaidee',
    gender: 'female',
    email: 'somsri@school.ac.th',
    phone: '0890000000',
    avatarUrl: '',
    academicDegree: 'ค.ม.',
    major: 'ภาษาไทย',
    academicStanding: 'ครูชำนาญการพิเศษ',
    department: 'ภาษาไทย',
    teacherLicenseNo: 'คส-12345',
    teacherLicenseExpiry: '2028-06-30',
    employmentType: 'civil_servant',
    startWorkingDate: '2015-05-01',
    teachingSubjects: ['ท21101'],
    homeroomClasses: ['ม.1 ห้อง 1'],
    teachingGrades: ['ม.1'],
  };

  const rows = buildSchoolMisTeacherRows([teacher], { code: 'SCH-01', nameTh: 'โรงเรียนทดสอบ' });
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['ประเภทการจ้าง'], 'ข้าราชการครู');
  assert.equal(rows[0]['วันหมดอายุใบประกอบฯ'], '30/06/2571');
  assert.equal(rows[0]['วันที่บรรจุ/เริ่มงาน'], '01/05/2558');
});

test('buildSgsNietsGpaxRows computes GPAX and 8-learning-area GPAs', () => {
  const student = makeStudent({ nationalId: VALID_ID_2 });
  const thai = makeCourse({ id: 'c-th', code: 'ท31101', learningArea: 'thai', credits: 1.0 });
  const math = makeCourse({ id: 'c-ma', code: 'ค31101', learningArea: 'math', credits: 2.0 });
  const grades: GradeRecord[] = [
    {
      id: 'g-th',
      studentId: 'stu-1',
      courseId: 'c-th',
      academicYear: '2568',
      semester: '1',
      midtermScore: 25,
      finalScore: 35,
      assignmentScore: 15,
      quizScore: 10,
      totalScore: 85,
      letterGrade: '4',
      gradePoint: 4.0,
    },
    {
      id: 'g-ma',
      studentId: 'stu-1',
      courseId: 'c-ma',
      academicYear: '2568',
      semester: '1',
      midtermScore: 20,
      finalScore: 25,
      assignmentScore: 15,
      quizScore: 10,
      totalScore: 70,
      letterGrade: '3',
      gradePoint: 3.0,
    },
  ];

  const rows = buildSgsNietsGpaxRows([student], [thai, math], grades, 'thai', {
    code: 'SCH-01',
    nameTh: 'โรงเรียนทดสอบ',
  });
  assert.equal(rows.length, 1);
  assert.equal(rows[0]['GPA ภาษาไทย'], 4);
  assert.equal(rows[0]['GPA คณิตศาสตร์'], 3);
  assert.equal(rows[0]['GPA ศิลปะ'], '-');
  assert.equal(rows[0]['สถานะจบ/ผ่านเกณฑ์'], 'ปกติ');
  assert.equal(rows[0]['GPAX สะสม'], 3.33);
});
