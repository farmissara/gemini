import { loadXlsx } from './lazyXlsx';
import type { Course, GradeRecord, GradingSystem, School, Student, Teacher } from '../types';
import { calculateStudentAcademicSummary, getStudentPrefixTh, resolveEffectiveGrade } from './moeGrading';
import { COURSE_LEARNING_AREA_OPTIONS, getCourseType, inferCourseLearningArea } from './courseClassification';
import { STUDENT_STATUS_DETAILS } from '../data/studentAcademicData';

export type GovtExportFormatId = 'dmc_students' | 'schoolmis_grades' | 'schoolmis_teachers' | 'sgs_niets_gpax';

export interface GovtValidationIssue {
  studentId: string;
  studentIdNumber: string;
  fullName: string;
  gradeRoom: string;
  issues: string[];
}

export interface GovtExportReadinessSummary {
  totalRecords: number;
  readyCount: number;
  issueCount: number;
  readinessPercent: number;
  issues: GovtValidationIssue[];
}

/**
 * Validates Thai 13-digit National ID using the official Department of Provincial Administration checksum.
 */
export function isValidThaiNationalId(raw?: string | null): boolean {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length !== 13) return false;
  if (/^(\d)\1{12}$/.test(digits)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits[i]) * (13 - i);
  }
  const checkDigit = (11 - (sum % 11)) % 10;
  return checkDigit === Number(digits[12]);
}

export function validateDmcReadiness(students: Student[]): GovtExportReadinessSummary {
  const issues: GovtValidationIssue[] = [];
  for (const s of students) {
    const rowIssues: string[] = [];
    const digits = String(s.nationalId || '').replace(/\D/g, '');
    if (!digits) {
      rowIssues.push('ไม่มีเลขประจำตัวประชาชน 13 หลัก');
    } else if (!isValidThaiNationalId(digits)) {
      rowIssues.push('เลขประจำตัวประชาชน 13 หลักไม่ถูกต้องตามหลักตรวจสอบ (Check Digit)');
    }
    if (!s.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(s.dateOfBirth)) {
      rowIssues.push('ขาดวันเดือนปีเกิดรูปแบบ YYYY-MM-DD');
    }
    if (!s.firstNameTh?.trim() || !s.lastNameTh?.trim()) {
      rowIssues.push('ชื่อหรือนามสกุลภาษาไทยไม่ครบ');
    }
    if (!s.guardianName?.trim()) {
      rowIssues.push('ยังไม่ระบุชื่อผู้ปกครอง');
    }
    if (rowIssues.length > 0) {
      issues.push({
        studentId: s.id,
        studentIdNumber: s.studentIdNumber || '-',
        fullName: `${getStudentPrefixTh(s)}${s.firstNameTh} ${s.lastNameTh}`.trim(),
        gradeRoom: `${s.gradeLevel || '-'} ${s.room || ''}`.trim(),
        issues: rowIssues,
      });
    }
  }
  const totalRecords = students.length;
  const issueCount = issues.length;
  const readyCount = Math.max(0, totalRecords - issueCount);
  const readinessPercent = totalRecords > 0 ? Math.round((readyCount / totalRecords) * 100) : 100;
  return { totalRecords, readyCount, issueCount, readinessPercent, issues };
}

function formatThaiBuddhistDate(isoDate?: string): string {
  if (!isoDate) return '';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  const ceYear = Number(match[1]);
  const beYear = ceYear < 2400 ? ceYear + 543 : ceYear;
  return `${match[3]}/${match[2]}/${beYear}`;
}

function mapStudentStatusTh(status: Student['status']): string {
  return STUDENT_STATUS_DETAILS[status]?.labelTh || status;
}

function mapGenderTh(gender: Student['gender']): string {
  if (gender === 'male') return 'ชาย';
  if (gender === 'female') return 'หญิง';
  return 'อื่นๆ';
}

function getCourseLearningAreaLabelTh(course: Course): string {
  const areaId = inferCourseLearningArea(course);
  return COURSE_LEARNING_AREA_OPTIONS.find((opt) => opt.id === areaId)?.labelTh || 'อื่นๆ';
}

export function buildDmcStudentExportRows(
  students: Student[],
  school?: Pick<School, 'code' | 'nameTh'>
): Record<string, string | number>[] {
  const schoolCode = school?.code || '';
  return students.map((s) => ({
    'รหัสสถานศึกษา': schoolCode,
    'ชื่อสถานศึกษา': school?.nameTh || '',
    'เลขประจำตัวประชาชน': String(s.nationalId || '').replace(/\D/g, ''),
    'เลขประจำตัวนักเรียน': s.studentIdNumber || '',
    'คำนำหน้า': getStudentPrefixTh(s).trim(),
    'ชื่อ': s.firstNameTh || '',
    'นามสกุล': s.lastNameTh || '',
    'ชื่อ (EN)': s.firstNameEn || '',
    'นามสกุล (EN)': s.lastNameEn || '',
    'เพศ': mapGenderTh(s.gender),
    'วันเดือนปีเกิด (พ.ศ.)': formatThaiBuddhistDate(s.dateOfBirth),
    'ระดับชั้น': s.gradeLevel || '',
    'ห้อง': s.room || '',
    'สถานะนักเรียน': mapStudentStatusTh(s.status),
    'สัญชาติ': s.nationality || 'ไทย',
    'ศาสนา': s.religion || 'พุทธ',
    'ชื่อบิดา': s.fatherName || '',
    'ชื่อมารดา': s.motherName || '',
    'ชื่อผู้ปกครอง': s.guardianName || '',
    'ความสัมพันธ์ผู้ปกครอง': s.guardianRelation || '',
    'เบอร์โทรผู้ปกครอง': s.guardianPhone || '',
    'ที่อยู่': s.address || '',
  }));
}

export function buildSchoolMisCourseGradeRows(
  students: Student[],
  courses: Course[],
  grades: GradeRecord[],
  academicYear: string,
  semester: string,
  gradingSystem: GradingSystem = 'thai'
): Record<string, string | number>[] {
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  return grades
    .filter((g) => {
      if (academicYear && g.academicYear && g.academicYear !== academicYear) return false;
      if (semester && g.semester && g.semester !== semester) return false;
      return studentMap.has(g.studentId) && courseMap.has(g.courseId);
    })
    .map((g) => {
      const student = studentMap.get(g.studentId)!;
      const course = courseMap.get(g.courseId)!;
      const resolved = resolveEffectiveGrade(g, course, gradingSystem, false);
      const areaLabel = getCourseLearningAreaLabelTh(course);
      const rawType = getCourseType(course);
      const courseType =
        rawType === 'elective' ? 'เพิ่มเติม' : rawType === 'activities' ? 'กิจกรรมพัฒนาผู้เรียน' : 'พื้นฐาน';
      return {
        'ปีการศึกษา': g.academicYear || academicYear,
        'ภาคเรียน': g.semester || semester,
        'รหัสวิชา': course.code,
        'ชื่อรายวิชา': course.titleTh || course.titleEn,
        'กลุ่มสาระการเรียนรู้': areaLabel,
        'ประเภทวิชา': courseType,
        'หน่วยกิต': course.credits,
        'เลขประจำตัวนักเรียน': student.studentIdNumber,
        'เลขประจำตัวประชาชน': String(student.nationalId || '').replace(/\D/g, ''),
        'ชื่อ-สกุล': `${getStudentPrefixTh(student)}${student.firstNameTh} ${student.lastNameTh}`.trim(),
        'ชั้น': student.gradeLevel,
        'ห้อง': student.room,
        'คะแนนเก็บ': Number(g.assignmentScore || 0) + Number(g.quizScore || 0),
        'คะแนนกลางภาค': Number(g.midtermScore || 0),
        'คะแนนปลายภาค': Number(g.finalScore || 0),
        'คะแนนรวม': Number(g.totalScore || 0),
        'ผลการเรียน (SchoolMIS)': resolved.letter,
        'ค่าระดับคะแนน': resolved.isSpecial ? resolved.letter : resolved.point.toFixed(1),
      };
    });
}

export function buildSchoolMisTeacherRows(
  teachers: Teacher[],
  school?: Pick<School, 'code' | 'nameTh'>
): Record<string, string | number>[] {
  const empMap: Record<NonNullable<Teacher['employmentType']>, string> = {
    civil_servant: 'ข้าราชการครู',
    government_employee: 'พนักงานราชการ',
    school_employee: 'ลูกจ้างประจำ/โรงเรียน',
    contract: 'ครูอัตราจ้าง',
  };
  return teachers.map((t) => ({
    'รหัสสถานศึกษา': school?.code || '',
    'รหัสบุคลากร': t.teacherIdNumber || '',
    'ชื่อ-สกุล (ไทย)': t.fullNameTh || '',
    'ชื่อ-สกุล (EN)': t.fullNameEn || '',
    'ตำแหน่ง': t.positionTitle || 'ครูผู้สอน',
    'ประเภทการจ้าง': t.employmentType ? empMap[t.employmentType] : 'ไม่ระบุ',
    'กลุ่มสาระ/ฝ่าย': t.department || '',
    'วิทยฐานะ': t.academicStanding || '',
    'วุฒิการศึกษาสูงสุด': t.academicDegree || '',
    'วิชาเอก': t.major || '',
    'เลขที่ใบประกอบวิชาชีพ': t.teacherLicenseNo || '',
    'วันหมดอายุใบประกอบฯ': t.teacherLicenseExpiry ? formatThaiBuddhistDate(t.teacherLicenseExpiry) : '',
    'วันที่บรรจุ/เริ่มงาน': t.startWorkingDate ? formatThaiBuddhistDate(t.startWorkingDate) : '',
    'อีเมล': t.email || '',
    'เบอร์โทร': t.phone || '',
    'รายวิชาที่สอน': (t.teachingSubjects || []).join(', '),
  }));
}

const LEARNING_AREA_LABELS = [
  'ภาษาไทย',
  'คณิตศาสตร์',
  'วิทยาศาสตร์และเทคโนโลยี',
  'สังคมศึกษา ศาสนา และวัฒนธรรม',
  'สุขศึกษาและพลศึกษา',
  'ศิลปะ',
  'การงานอาชีพ',
  'ภาษาต่างประเทศ',
] as const;

export function buildSgsNietsGpaxRows(
  students: Student[],
  courses: Course[],
  grades: GradeRecord[],
  gradingSystem: GradingSystem = 'thai',
  school?: Pick<School, 'code' | 'nameTh'>
) {
  const courseMap = new Map(courses.map((c) => [c.id, c]));

  return students.map((student) => {
    const studentGrades = grades.filter((g) => g.studentId === student.id);
    const summary = calculateStudentAcademicSummary({
      student,
      courses,
      grades: studentGrades,
      gradingSystem,
    });

    const areaCreditsAndPoints = new Map<string, { credits: number; points: number }>();
    for (const label of LEARNING_AREA_LABELS) {
      areaCreditsAndPoints.set(label, { credits: 0, points: 0 });
    }

    for (const g of studentGrades) {
      const course = courseMap.get(g.courseId);
      if (!course) continue;
      const resolved = resolveEffectiveGrade(g, course, gradingSystem, false);
      if (resolved.isSpecial) continue;
      const areaName = getCourseLearningAreaLabelTh(course);
      const bucket = areaCreditsAndPoints.get(areaName);
      if (bucket) {
        const credit = Number(course.credits || 1);
        bucket.credits += credit;
        bucket.points += resolved.point * credit;
      }
    }

    const gpaxNum = summary.gpax ?? summary.annualGradeAverage ?? 0;
    const hasPendingSpecialGrades = studentGrades.some((g) =>
      ['ร', 'มส.', 'มผ'].includes((g.letterGrade || '').trim())
    );

    const row: Record<string, string | number> = {
      'รหัสสถานศึกษา': school?.code || '',
      'เลขประจำตัวประชาชน': String(student.nationalId || '').replace(/\D/g, ''),
      'เลขประจำตัวนักเรียน': student.studentIdNumber || '',
      'คำนำหน้า': getStudentPrefixTh(student).trim(),
      'ชื่อ': student.firstNameTh || '',
      'นามสกุล': student.lastNameTh || '',
      'ระดับชั้น': student.gradeLevel || '',
      'ห้อง': student.room || '',
      'หน่วยกิตรวมที่ได้': Number(summary.earnedCredits.toFixed(1)),
      'GPAX สะสม': Number(gpaxNum.toFixed(2)),
      'สถานะจบ/ผ่านเกณฑ์': hasPendingSpecialGrades ? 'ติด ร/มส' : 'ปกติ',
    };

    for (const label of LEARNING_AREA_LABELS) {
      const bucket = areaCreditsAndPoints.get(label);
      row[`GPA ${label}`] =
        bucket && bucket.credits > 0 ? Number((bucket.points / bucket.credits).toFixed(2)) : '-';
    }
    return row;
  });
}

export async function downloadGovtExportFile(
  format: GovtExportFormatId,
  fileFormat: 'xlsx' | 'csv',
  rows: Record<string, string | number>[],
  schoolCode: string = 'school'
): Promise<void> {
  const XLSX = await loadXlsx();
  const safeRows = rows.length > 0 ? rows : [{ info: 'ไม่พบข้อมูลสำหรับส่งออก' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const baseName = `${schoolCode || 'school'}_${format}_${dateStamp}`;

  if (fileFormat === 'csv') {
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    return;
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, format.slice(0, 31));
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([out], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${baseName}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
