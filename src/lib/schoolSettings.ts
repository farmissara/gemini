import { GradeRecord, GradingSystem, OrganizationType, School } from '../types';

export const DEFAULT_SEMESTER_OPTIONS = ['1', '2', 'Summer'];
export const DEFAULT_TEACHING_LOAD_MIN_PERIODS = 12;
export const DEFAULT_TEACHING_LOAD_MAX_PERIODS = 22;

export const DEFAULT_STAFF_POSITION_OPTIONS = [
  'นักการภารโรง',
  'พนักงานขับรถ / รปภ.',
  'เจ้าหน้าที่ธุรการ',
  'เจ้าหน้าที่การเงินและพัสดุ',
  'นักวิชาการศึกษา / แนะแนว',
  'พยาบาลประจำโรงเรียน',
  'ครูอัตราจ้าง',
  'ครูผู้ช่วย',
  'ครู',
  'หัวหน้ากลุ่มสาระการเรียนรู้',
  'รองผู้อำนวยการ',
  'ผู้อำนวยการ',
];

export const COMPANY_STAFF_POSITION_OPTIONS = [
  'พนักงานปฏิบัติการ / ธุรการ',
  'เจ้าหน้าที่บัญชีและการเงิน',
  'เจ้าหน้าที่ทรัพยากรบุคคล (HR Officer)',
  'เจ้าหน้าที่การตลาด / ขาย',
  'นักพัฒนาซอฟต์แวร์ / เจ้าหน้าที่ IT',
  'หัวหน้าทีม (Team Lead / Supervisor)',
  'ผู้จัดการฝ่ายทรัพยากรบุคคล (HR Manager)',
  'ผู้จัดการแผนก (Department Manager)',
  'ผู้อำนวยการฝ่าย (Director / VP)',
  'รองกรรมการผู้จัดการ',
  'กรรมการผู้จัดการ / ประธานเจ้าหน้าที่บริหาร (CEO / MD)',
];

export const GOVERNMENT_STAFF_POSITION_OPTIONS = [
  'พนักงานจ้างทั่วไป / ลูกจ้างชั่วคราว',
  'พนักงานขับรถ / ช่างเทคนิค',
  'เจ้าพนักงานธุรการ',
  'นักวิชาการเงินและบัญชี',
  'นักทรัพยากรบุคคล (HR)',
  'นักวิเคราะห์นโยบายและแผน',
  'พนักงานราชการ',
  'ข้าราชการปฏิบัติการ / ชำนาญการ',
  'หัวหน้าฝ่าย',
  'ผู้อำนวยการกอง / หัวหน้าส่วนราชการ',
  'รองปลัด / รองผู้อำนวยการ',
  'ปลัด / ผู้อำนวยการหน่วยงาน',
];

export const TRAINING_CENTER_STAFF_POSITION_OPTIONS = [
  'เจ้าหน้าที่ประสานงานผู้เรียน',
  'เจ้าหน้าที่ธุรการและการเงิน',
  'เจ้าหน้าที่โสตทัศนศึกษา / IT',
  'ผู้ช่วยวิทยากร',
  'วิทยากรประจำหลักสูตร',
  'หัวหน้าฝ่ายวิชาการและหลักสูตร',
  'ผู้จัดการศูนย์ฝึกอบรม',
  'ผู้อำนวยการสถาบัน',
];

export function getDefaultStaffPositionsForOrgType(
  orgType?: OrganizationType | string | null
): string[] {
  switch (orgType) {
    case 'company':
      return [...COMPANY_STAFF_POSITION_OPTIONS];
    case 'government':
      return [...GOVERNMENT_STAFF_POSITION_OPTIONS];
    case 'training_center':
      return [...TRAINING_CENTER_STAFF_POSITION_OPTIONS];
    default:
      return [...DEFAULT_STAFF_POSITION_OPTIONS];
  }
}

export function getSchoolSemesterOptions(school?: Pick<School, 'semesterOptions'>): string[] {
  const options = school?.semesterOptions?.map((term) => term.trim()).filter(Boolean) || [];
  return options.length > 0 ? [...new Set(options)] : DEFAULT_SEMESTER_OPTIONS;
}

export function formatSemesterLabel(semester: string): string {
  const normalized = semester.trim();
  if (!normalized) return '';
  if (/^(ภาคเรียนที่|ภาคฤดูร้อน|เทอม)/.test(normalized)) return normalized;
  if (/^\d+$/.test(normalized)) return `ภาคเรียนที่ ${normalized}`;
  return normalized.toLowerCase() === 'summer' ? 'ภาคฤดูร้อน (Summer)' : normalized;
}

export function calculateGrade(
  total: number,
  gradingSystem: GradingSystem
): { letter: GradeRecord['letterGrade']; point: number } {
  if (gradingSystem === 'international') {
    if (total >= 90) return { letter: 'A', point: 4.0 };
    if (total >= 80) return { letter: 'B', point: 3.0 };
    if (total >= 70) return { letter: 'C', point: 2.0 };
    if (total >= 60) return { letter: 'D', point: 1.0 };
    return { letter: 'F', point: 0.0 };
  }

  if (total >= 80) return { letter: '4', point: 4.0 };
  if (total >= 75) return { letter: '3.5', point: 3.5 };
  if (total >= 70) return { letter: '3', point: 3.0 };
  if (total >= 65) return { letter: '2.5', point: 2.5 };
  if (total >= 60) return { letter: '2', point: 2.0 };
  if (total >= 55) return { letter: '1.5', point: 1.5 };
  if (total >= 50) return { letter: '1', point: 1.0 };
  return { letter: '0', point: 0.0 };
}

export function getGradingSystemLabel(gradingSystem: GradingSystem): string {
  return gradingSystem === 'international'
    ? 'เกณฑ์สากล (A, B, C, D, F · เต็ม 4.0)'
    : 'เกณฑ์ไทย สพฐ. (4, 3.5, 3, 2.5, 2, 1.5, 1, 0)';
}

export function getGradingScaleLegend(gradingSystem: GradingSystem): string {
  return gradingSystem === 'international'
    ? 'เกณฑ์สากล: A(90+) B(80-89) C(70-79) D(60-69) F(<60)'
    : 'เกณฑ์ไทย: 4(80+) 3.5(75-79) 3(70-74) 2.5(65-69) 2(60-64) 1.5(55-59) 1(50-54) 0(<50)';
}

export function getSchoolSettingsUpdate(updates: Partial<School>) {
  return {
    ...(updates.nameTh !== undefined && updates.nameTh.trim() ? { name_th: updates.nameTh.trim() } : {}),
    ...(updates.nameEn !== undefined && updates.nameEn.trim() ? { name_en: updates.nameEn.trim() } : {}),
    ...(updates.type !== undefined ? { type: updates.type } : {}),
    ...(updates.organizationType !== undefined ? { organization_type: updates.organizationType } : {}),
    ...(updates.academicYear !== undefined ? { academic_year: updates.academicYear } : {}),
    ...(updates.currentSemester !== undefined ? { current_semester: updates.currentSemester } : {}),
    ...(updates.semesterOptions !== undefined ? { semester_options: updates.semesterOptions } : {}),
    ...(updates.teachingLoadMinPeriods !== undefined
      ? { teaching_load_min_periods: updates.teachingLoadMinPeriods }
      : {}),
    ...(updates.teachingLoadMaxPeriods !== undefined
      ? { teaching_load_max_periods: updates.teachingLoadMaxPeriods }
      : {}),
    ...(updates.gradingSystem !== undefined ? { grading_system: updates.gradingSystem } : {}),
    ...(updates.staffPositionOptions !== undefined ? { staff_position_options: updates.staffPositionOptions } : {}),
    ...(updates.roomOptions !== undefined ? { room_options: updates.roomOptions } : {}),
    ...(updates.gradeLevelInternationalMappings !== undefined
      ? { grade_level_international_mappings: updates.gradeLevelInternationalMappings }
      : {}),
    ...(updates.showPrimaryCourseCredits !== undefined
      ? { show_primary_course_credits: updates.showPrimaryCourseCredits }
      : {}),
    ...(updates.logoUrl !== undefined ? { logo_url: updates.logoUrl || null } : {}),
    ...(updates.studentLoginIdentifierType !== undefined
      ? { student_login_identifier_type: updates.studentLoginIdentifierType }
      : {}),
    ...(updates.customLoginSlug !== undefined
      ? { custom_login_slug: updates.customLoginSlug || null }
      : {}),
    ...(updates.studentDefaultPasswordType !== undefined
      ? { student_default_password_type: updates.studentDefaultPasswordType }
      : {}),
    ...(updates.studentDefaultPasswordNote !== undefined
      ? { student_default_password_note: updates.studentDefaultPasswordNote || null }
      : {}),
    ...(updates.studentIdMinLength !== undefined
      ? { student_id_min_length: updates.studentIdMinLength }
      : {}),
    ...(updates.studentIdMaxLength !== undefined
      ? { student_id_max_length: updates.studentIdMaxLength }
      : {}),
    ...(updates.studentIdDigitsOnly !== undefined
      ? { student_id_digits_only: updates.studentIdDigitsOnly }
      : {}),
    ...(updates.studentIdExample !== undefined
      ? { student_id_example: updates.studentIdExample || null }
      : {}),
    ...(updates.studentShortIdPasswordPrefix !== undefined
      ? { student_short_id_password_prefix: updates.studentShortIdPasswordPrefix || null }
      : {}),
  };
}
