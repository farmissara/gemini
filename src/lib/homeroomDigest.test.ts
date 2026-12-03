import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSchoolHomeroomDigests } from './homeroomDigest.ts';
import type {
  Assignment,
  AttendanceRecord,
  Course,
  GradeRecord,
  InfirmaryVisit,
  ParentPickupPass,
  PeriodAttendanceRecord,
  Student,
  Teacher,
} from '../types.ts';

function makeStudent(id: string, name: string, gradeLevel: string, room: string): Student {
  const [firstNameTh, lastNameTh = 'ดี'] = name.split(' ');
  return {
    id,
    schoolId: 'school-1',
    studentIdNumber: id.toUpperCase(),
    prefixTh: 'ด.ช.',
    firstNameTh,
    lastNameTh,
    firstNameEn: firstNameTh,
    lastNameEn: lastNameTh,
    gender: 'male',
    dateOfBirth: '2012-01-01',
    gradeLevel,
    room,
    status: 'active',
    avatarUrl: '',
    gpa: 3.0,
    guardianName: 'ผู้ปกครอง',
    guardianRelation: 'บิดา/มารดา',
    guardianPhone: '0812345678',
    guardianEmail: '',
    enrolledDate: '2026-05-01',
  };
}

describe('homeroomDigest aggregation engine', () => {
  it('aggregates missing check-in, infirmary, missing checkout, pickup passes, MS risk, and R risk per room and respects feature flags', () => {
    const today = '2026-06-18';
    const stu1 = makeStudent('stu-1', 'กิตติ ห้องหนึ่ง', 'ม.1', '1/1');
    const stu2 = makeStudent('stu-2', 'มานะ ห้องหนึ่ง', 'ม.1', '1/1');
    const stu3 = makeStudent('stu-3', 'สมศรี ห้องสอง', 'ม.1', '1/2');

    const teachers: Teacher[] = [
      {
        id: 't-1',
        schoolId: 'school-1',
        teacherIdNumber: 'T1',
        fullNameTh: 'ครูเอ 1/1',
        fullNameEn: 'Teacher A',
        gender: 'female',
        email: 'a@school.ac.th',
        department: 'ไทย',
        academicStanding: 'ครู',
        academicDegree: 'ค.บ.',
        major: 'ภาษาไทย',
        teacherLicenseNo: 'L1',
        teachingSubjects: ['ภาษาไทย'],
        teachingGrades: ['ม.1'],
        phone: '0810000001',
        avatarUrl: '',
        homeroomClasses: ['ม.1/1'],
      },
    ];

    const course: Course = {
      id: 'c-1',
      schoolId: 'school-1',
      code: 'ท21101',
      titleTh: 'ภาษาไทย 1',
      titleEn: 'Thai 1',
      category: 'core',
      credits: 1.5,
      totalHours: 40,
      minAttendanceHours: 32,
      department: 'ภาษาไทย',
      teacherName: 'ครูเอ 1/1',
      teacherEmail: 'a@school.ac.th',
      schedule: 'Mon 08:30',
      academicYear: '2569',
      semester: '1',
      room: '1/1',
      enrolledStudentIds: ['stu-1', 'stu-2'],
      description: 'ภาษาไทย',
    };

    // stu-1 checked in AND no checkout; stu-2 did NOT check in; stu-3 checked in AND checked out
    const attendance: AttendanceRecord[] = [
      { id: 'att-1', schoolId: 'school-1', studentId: 'stu-1', date: today, time: '07:45', status: 'present', recordType: 'check_in', checkinMethod: 'qr_scanner' },
      { id: 'att-3a', schoolId: 'school-1', studentId: 'stu-3', date: today, time: '07:40', status: 'present', recordType: 'check_in', checkinMethod: 'qr_scanner' },
      { id: 'att-3b', schoolId: 'school-1', studentId: 'stu-3', date: today, time: '16:05', status: 'present', recordType: 'check_out', checkinMethod: 'qr_scanner' },
    ];

    const infirmaryVisits: InfirmaryVisit[] = [
      {
        id: 'inf-1',
        schoolId: 'school-1',
        studentId: 'stu-1',
        studentName: 'กิตติ ห้องหนึ่ง',
        gradeRoom: 'ม.1/1',
        visitDate: today,
        visitTime: '10:30',
        temperature: 37.5,
        symptoms: 'ปวดศีรษะ',
        category: 'headache',
        treatment: 'พักดูอาการ',
        status: 'resting',
        recordedByNurse: 'ครูพยาบาล',
        parentNotified: true,
      },
    ];

    const pickupPasses: ParentPickupPass[] = [
      {
        id: 'pass-1',
        schoolId: 'school-1',
        studentId: 'stu-1',
        studentName: 'กิตติ ห้องหนึ่ง',
        gradeRoom: 'ม.1/1',
        passCode: 'ABC234',
        pickupType: 'infirmary_pickup',
        delegateName: 'คุณแม่กิตติ',
        delegateRelation: 'มารดา',
        delegatePhone: '0899998888',
        pickupDate: today,
        validUntil: `${today}T23:59:59Z`,
        status: 'active',
        createdByUserId: 'p-1',
        createdByName: 'คุณแม่กิตติ',
        createdAt: `${today}T10:35:00Z`,
      },
    ];

    const periodAttendance: PeriodAttendanceRecord[] = [
      { id: 'pa1', schoolId: 'school-1', studentId: 'stu-2', courseId: course.id, courseCode: course.code, date: '2026-06-15', periodNumber: 1, timeSlot: '08:30', status: 'present', verifiedByTeacherId: 't-1', verifiedByTeacherName: 'ครูเอ 1/1', checkMethod: 'teacher_proxy' },
      { id: 'pa2', schoolId: 'school-1', studentId: 'stu-2', courseId: course.id, courseCode: course.code, date: '2026-06-16', periodNumber: 1, timeSlot: '08:30', status: 'absent', verifiedByTeacherId: 't-1', verifiedByTeacherName: 'ครูเอ 1/1', checkMethod: 'teacher_proxy' },
      { id: 'pa3', schoolId: 'school-1', studentId: 'stu-2', courseId: course.id, courseCode: course.code, date: '2026-06-17', periodNumber: 1, timeSlot: '08:30', status: 'absent', verifiedByTeacherId: 't-1', verifiedByTeacherName: 'ครูเอ 1/1', checkMethod: 'teacher_proxy' },
    ];

    const assignments: Assignment[] = [
      { id: 'asg-1', schoolId: 'school-1', courseId: course.id, courseCode: course.code, titleTh: 'งาน 1', titleEn: 'Work 1', description: '', dueDate: '2026-06-10', points: 10, maxScore: 10, status: 'active', submittedStudentIds: ['stu-1'] },
      { id: 'asg-2', schoolId: 'school-1', courseId: course.id, courseCode: course.code, titleTh: 'งาน 2', titleEn: 'Work 2', description: '', dueDate: '2026-06-12', points: 10, maxScore: 10, status: 'active', submittedStudentIds: ['stu-1'] },
    ];

    const grades: GradeRecord[] = [
      { id: 'g-2', schoolId: 'school-1', studentId: 'stu-2', courseId: course.id, academicYear: '2569', semester: '1', midtermScore: 10, finalScore: 0, assignmentScore: 0, quizScore: 0, totalScore: 10, letterGrade: 'ร', gradePoint: 0 },
    ];

    const digests = buildSchoolHomeroomDigests({
      students: [stu1, stu2, stu3],
      teachers,
      courses: [course],
      attendance,
      periodAttendance,
      infirmaryVisits,
      pickupPasses,
      assignments,
      grades,
      dateStr: today,
      includeExamRisk: true,
      includeAcademicRisk: true,
      includePickupPasses: true,
    });

    assert.equal(digests.length, 2);
    const room1 = digests.find((d) => d.room === '1/1');
    const room2 = digests.find((d) => d.room === '1/2');
    assert.ok(room1);
    assert.ok(room2);

    assert.equal(room1.homeroomTeachers.length, 1);
    assert.equal(room1.homeroomTeachers[0].id, 't-1');
    assert.equal(room1.missingCheckinCount, 1);
    assert.equal(room1.infirmaryRestingCount, 1);
    assert.equal(room1.activePickupPassesCount, 1);
    assert.equal(room1.examRiskCount, 1);
    assert.equal(room1.academicRiskCount, 1);
    assert.ok(room1.totalAlertsCount >= 5);

    assert.equal(room2.totalAlertsCount, 0);

    // Feature flags disabled: pickup passes, exam risk, academic risk excluded
    const disabledDigests = buildSchoolHomeroomDigests({
      students: [stu1, stu2, stu3],
      teachers,
      courses: [course],
      attendance,
      periodAttendance,
      infirmaryVisits,
      pickupPasses,
      assignments,
      grades,
      dateStr: today,
      includeExamRisk: false,
      includeAcademicRisk: false,
      includePickupPasses: false,
    });
    const room1Disabled = disabledDigests.find((d) => d.room === '1/1');
    assert.ok(room1Disabled);
    assert.equal(room1Disabled.activePickupPassesCount, 0);
    assert.equal(room1Disabled.examRiskCount, 0);
    assert.equal(room1Disabled.academicRiskCount, 0);
  });
});
