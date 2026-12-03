import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateStudentCourseAcademicRisk,
  evaluateSchoolAcademicRiskWarnings,
} from './academicRiskWarning.ts';
import type {
  Assignment,
  Course,
  GradeRecord,
  HomeworkSubmission,
  Student,
  Teacher,
} from '../types.ts';

function makeStudent(id: string, studentIdNumber: string, name: string, room = '4/1'): Student {
  const [firstNameTh, lastNameTh = 'ตั้งใจ'] = name.split(' ');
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
    gpa: 2.8,
    guardianName: 'ผู้ปกครอง',
    guardianRelation: 'บิดา/มารดา',
    guardianPhone: '0811112222',
    guardianEmail: '',
    enrolledDate: '2026-05-01',
  };
}

function makeCourse(): Course {
  return {
    id: 'course-sci',
    schoolId: 'school-1',
    code: 'ว31101',
    titleTh: 'วิทยาศาสตร์พื้นฐาน',
    titleEn: 'Core Science',
    category: 'core',
    credits: 1.5,
    department: 'วิทยาศาสตร์',
    teacherName: 'ครูวิภา ประจำชั้น',
    teacherEmail: 'wipa@school.ac.th',
    schedule: 'Tue 10:10-11:00',
    academicYear: '2569',
    semester: '1',
    room: '4/1',
    enrolledStudentIds: ['stu-1', 'stu-2', 'stu-3'],
    description: 'วิทยาศาสตร์ ม.4',
  };
}

function makeTeacher(): Teacher {
  return {
    id: 'teacher-wipa',
    schoolId: 'school-1',
    teacherIdNumber: 'T002',
    fullNameTh: 'ครูวิภา ประจำชั้น',
    fullNameEn: 'Wipa Homeroom',
    gender: 'female',
    email: 'wipa@school.ac.th',
    department: 'วิทยาศาสตร์',
    academicStanding: 'ครู',
    academicDegree: 'วท.บ.',
    major: 'วิทยาศาสตร์',
    teacherLicenseNo: 'TL-002',
    teachingSubjects: ['วิทยาศาสตร์พื้นฐาน'],
    teachingGrades: ['ม.4'],
    phone: '0810000002',
    avatarUrl: '',
    homeroomClasses: ['4/1'],
  };
}

function makeAssignment(id: string, dueDate: string, titleTh: string): Assignment {
  return {
    id,
    schoolId: 'school-1',
    courseId: 'course-sci',
    courseCode: 'ว31101',
    titleTh,
    titleEn: titleTh,
    description: titleTh,
    dueDate,
    points: 10,
    maxScore: 10,
    status: 'active',
    submittedStudentIds: [],
  };
}

describe('academicRiskWarning early-warning engine', () => {
  it('distinguishes safe, warning, and critical ("เสี่ยงติด ร") based on overdue assignments and score %', () => {
    const course = makeCourse();
    const stuCritical = makeStudent('stu-1', '66001', 'สมชาย ค้างงาน');
    const stuWarning = makeStudent('stu-2', '66002', 'ปิยะ คะแนนน้อย');
    const stuSafe = makeStudent('stu-3', '66003', 'มานี ครบถ้วน');

    const assignments: Assignment[] = [
      makeAssignment('a1', '2026-06-01', 'ใบงานที่ 1'),
      makeAssignment('a2', '2026-06-05', 'ใบงานที่ 2'),
      makeAssignment('a3', '2026-06-20', 'โครงงานปลายภาค'),
    ];

    const homeworkSubmissions: HomeworkSubmission[] = [
      // stu-2 submitted all 3
      { id: 's1', schoolId: 'school-1', studentId: 'stu-2', studentName: 'ปิยะ คะแนนน้อย', studentRoom: '4/1', assignmentId: 'a1', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'ใบงานที่ 1', dueDate: '2026-06-01', status: 'graded', score: 4, maxScore: 10 },
      { id: 's2', schoolId: 'school-1', studentId: 'stu-2', studentName: 'ปิยะ คะแนนน้อย', studentRoom: '4/1', assignmentId: 'a2', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'ใบงานที่ 2', dueDate: '2026-06-05', status: 'graded', score: 4, maxScore: 10 },
      { id: 's3', schoolId: 'school-1', studentId: 'stu-2', studentName: 'ปิยะ คะแนนน้อย', studentRoom: '4/1', assignmentId: 'a3', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'โครงงานปลายภาค', dueDate: '2026-06-20', status: 'submitted', maxScore: 10 },
      // stu-3 submitted all 3
      { id: 's4', schoolId: 'school-1', studentId: 'stu-3', studentName: 'มานี ครบถ้วน', studentRoom: '4/1', assignmentId: 'a1', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'ใบงานที่ 1', dueDate: '2026-06-01', status: 'graded', score: 9, maxScore: 10 },
      { id: 's5', schoolId: 'school-1', studentId: 'stu-3', studentName: 'มานี ครบถ้วน', studentRoom: '4/1', assignmentId: 'a2', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'ใบงานที่ 2', dueDate: '2026-06-05', status: 'graded', score: 9, maxScore: 10 },
      { id: 's6', schoolId: 'school-1', studentId: 'stu-3', studentName: 'มานี ครบถ้วน', studentRoom: '4/1', assignmentId: 'a3', courseCode: 'ว31101', courseTitleTh: 'วิทยาศาสตร์พื้นฐาน', assignmentTitle: 'โครงงานปลายภาค', dueDate: '2026-06-20', status: 'submitted', maxScore: 10 },
    ];

    const grades: GradeRecord[] = [
      // stu-2 has pre-final 27/60 = 45% (below 50% minScorePercent, above critical 40%) -> warning
      {
        id: 'g2',
        schoolId: 'school-1',
        studentId: 'stu-2',
        courseId: course.id,
        academicYear: '2569',
        semester: '1',
        midtermScore: 15,
        finalScore: 0,
        assignmentScore: 8,
        quizScore: 4,
        totalScore: 0,
        letterGrade: '0',
        gradePoint: 0,
      },
      // Wait: letterGrade '0' is explicit fail; let's test pre-final score percent cleanly with non-0/non-ร letter or ungraded draft
    ];
    grades[0].letterGrade = '1';

    grades.push({
      id: 'g3',
      schoolId: 'school-1',
      studentId: 'stu-3',
      courseId: course.id,
      academicYear: '2569',
      semester: '1',
      midtermScore: 26,
      finalScore: 34,
      assignmentScore: 18,
      quizScore: 9,
      totalScore: 87,
      letterGrade: '4',
      gradePoint: 4,
    });

    const criticalRes = calculateStudentCourseAcademicRisk({
      student: stuCritical,
      course,
      assignments,
      homeworkSubmissions,
      grades,
      todayDateStr: '2026-06-10',
      missingAssignmentsThreshold: 2,
      minScorePercent: 50,
    });
    assert.equal(criticalRes.overdueMissingCount, 2);
    assert.equal(criticalRes.missingAssignmentsCount, 3);
    assert.equal(criticalRes.riskTier, 'critical');
    assert.equal(criticalRes.isRiskR, true);

    const warningRes = calculateStudentCourseAcademicRisk({
      student: stuWarning,
      course,
      assignments,
      homeworkSubmissions,
      grades,
      todayDateStr: '2026-06-10',
      missingAssignmentsThreshold: 2,
      minScorePercent: 50,
    });
    assert.equal(warningRes.missingAssignmentsCount, 0);
    assert.equal(warningRes.formativeScorePercent, 45);
    assert.equal(warningRes.riskTier, 'warning');
    assert.equal(warningRes.isRiskR, false);

    const safeRes = calculateStudentCourseAcademicRisk({
      student: stuSafe,
      course,
      assignments,
      homeworkSubmissions,
      grades,
      todayDateStr: '2026-06-10',
      missingAssignmentsThreshold: 2,
      minScorePercent: 50,
    });
    assert.equal(safeRes.riskTier, 'safe');

    const schoolWarnings = evaluateSchoolAcademicRiskWarnings({
      students: [stuCritical, stuWarning, stuSafe],
      courses: [course],
      assignments,
      homeworkSubmissions,
      grades,
      teachers: [makeTeacher()],
      todayDateStr: '2026-06-10',
      missingAssignmentsThreshold: 2,
      minScorePercent: 50,
    });

    assert.equal(schoolWarnings.length, 2);
    assert.equal(schoolWarnings[0].student.id, 'stu-1');
    assert.equal(schoolWarnings[0].risk.riskTier, 'critical');
    assert.deepEqual(schoolWarnings[0].subjectTeacherIds, ['teacher-wipa']);
    assert.deepEqual(schoolWarnings[0].homeroomTeacherIds, ['teacher-wipa']);
    assert.equal(schoolWarnings[1].student.id, 'stu-2');
    assert.equal(schoolWarnings[1].risk.riskTier, 'warning');
  });
});
