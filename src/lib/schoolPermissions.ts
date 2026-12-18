import { useEffect, useState } from 'react';
import type { AppLanguage, OrganizationType } from '../types';
import { getOrgTerms, normalizeOrganizationType } from './orgTerminology';

export type SchoolPolicyId =
  | 'teacher_grade_entry'
  | 'teacher_attendance'
  | 'teacher_homework'
  | 'teacher_sdq_screening'
  | 'teacher_infirmary_access'
  | 'student_view_grades'
  | 'student_submit_homework'
  | 'student_self_checkin'
  | 'student_treasure_game'
  | 'student_upload_portfolio'
  | 'parent_realtime_attendance';

export interface SchoolRolePolicy {
  id: SchoolPolicyId;
  role: 'teacher' | 'student' | 'parent';
  titleTh: string;
  descTh: string;
  category: 'academic' | 'student_care' | 'communication';
  enabled: boolean;
}

export type SchoolPermissionsState = Record<SchoolPolicyId, boolean>;

export const SCHOOL_PERMISSIONS_UPDATED_EVENT = 'eduverse:school-permissions-updated';

export const DEFAULT_SCHOOL_ROLE_POLICIES: SchoolRolePolicy[] = [
  {
    id: 'teacher_grade_entry',
    role: 'teacher',
    titleTh: 'อนุญาตให้ครูบันทึกและแก้ไขคะแนนสอบ ปพ.1',
    descTh: 'ครูประจำวิชาสามารถกรอกคะแนนเก็บ กลางภาค และปลายภาคได้โดยตรง',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'teacher_attendance',
    role: 'teacher',
    titleTh: 'อนุญาตให้ครูเช็คชื่อเข้าแถวและเช็คชื่อรายคาบ',
    descTh: 'ครูสามารถบันทึกเวลาเรียนและสแกน QR Code ประจำคาบเรียนได้',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'teacher_homework',
    role: 'teacher',
    titleTh: 'อนุญาตให้ครูสั่งการบ้านและตรวจงานออนไลน์ (LMS)',
    descTh: 'สร้างงาน มอบหมายแบบฝึกหัด และให้คะแนนพร้อมข้อเสนอแนะแก่นักเรียน',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'teacher_sdq_screening',
    role: 'teacher',
    titleTh: 'อนุญาตให้ครูประเมินพฤติกรรม & คัดกรอง SDQ สพฐ.',
    descTh: 'บันทึกแบบประเมินจุดเด่นจุดพัฒนา และส่งต่อข้อมูลการดูแลช่วยเหลือนักเรียน',
    category: 'student_care',
    enabled: true,
  },
  {
    id: 'teacher_infirmary_access',
    role: 'teacher',
    titleTh: 'อนุญาตให้ครูดูประวัติสุขภาพและการรักษาห้องพยาบาล',
    descTh: 'ตรวจสอบข้อมูลการแพ้ยา ประวัติการเจ็บป่วย และการส่งตัวไปห้องพยาบาล',
    category: 'student_care',
    enabled: true,
  },
  {
    id: 'student_view_grades',
    role: 'student',
    titleTh: 'อนุญาตให้นักเรียนดูผลการเรียนและพิมพ์ใบรายงานผล',
    descTh: 'นักเรียนสามารถดูเกรดเฉลี่ย GPA และดาวน์โหลดเอกสาร ปพ. ได้ด้วยตนเอง',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'student_submit_homework',
    role: 'student',
    titleTh: 'อนุญาตให้นักเรียนส่งการบ้านและไฟล์งานผ่านระบบ',
    descTh: 'อัปโหลดการบ้าน ตรวจสอบสถานะการส่ง และดูคะแนนที่ครูตรวจแล้ว',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'student_self_checkin',
    role: 'student',
    titleTh: 'อนุญาตให้นักเรียนเช็คชื่อเข้า-ออกด้วยมือถือและพิกัด GPS',
    descTh: 'นักเรียนสามารถถ่ายเซลฟี่หรือสแกน QR ประจำคาบจากอุปกรณ์ของตนเองได้',
    category: 'student_care',
    enabled: true,
  },
  {
    id: 'student_treasure_game',
    role: 'student',
    titleTh: 'อนุญาตให้นักเรียนเข้าเล่น "เกมล่าสมบัติ 3D" และโหมดเกมการเรียนรู้',
    descTh: 'เข้าสู่สนามประลองความรู้ 3D เพื่อทำข้อสอบและสะสมเหรียญรางวัล',
    category: 'academic',
    enabled: true,
  },
  {
    id: 'student_upload_portfolio',
    role: 'student',
    titleTh: 'อนุญาตให้นักเรียนสร้างและอัปโหลดแฟ้มผลงาน Portfolio (TCAS)',
    descTh: 'บันทึกเกียรติบัตร กิจกรรม และผลงานเพื่อยื่นประกอบการศึกษาต่อ',
    category: 'student_care',
    enabled: true,
  },
  {
    id: 'parent_realtime_attendance',
    role: 'parent',
    titleTh: 'อนุญาตให้ผู้ปกครองดูเวลาผ่านประตูโรงเรียนแบบ Real-time',
    descTh: 'ตรวจสอบเวลาที่บุตรหลานสแกนบัตรผ่านประตูอัตโนมัติของโรงเรียน',
    category: 'student_care',
    enabled: true,
  },
];

export function getOrgAwarePolicyCopy(
  policy: SchoolRolePolicy,
  organizationType?: OrganizationType | string | null,
  lang: AppLanguage = 'th'
): { title: string; desc: string } {
  const orgType = normalizeOrganizationType(organizationType);
  const terms = getOrgTerms(orgType, lang);

  if (orgType === 'school' && lang === 'th') {
    return { title: policy.titleTh, desc: policy.descTh };
  }

  const isTh = lang === 'th';

  if (orgType === 'company') {
    const companyMap: Record<SchoolPolicyId, { th: [string, string]; en: [string, string] }> = {
      teacher_grade_entry: {
        th: [`อนุญาตให้${terms.leader}บันทึกและแก้ไขคะแนนประเมิน KPI`, `หัวหน้างาน/HR สามารถกรอกผลประเมิน KPI และคะแนนสมรรถนะทีมงานได้โดยตรง`],
        en: ['Allow Managers / HR to record and edit KPI scores', 'Managers can directly enter KPI and competency evaluation scores'],
      },
      teacher_attendance: {
        th: [`อนุญาตให้${terms.leader}บันทึกเวลาทำงานและตรวจการลงเวลาทีม`, `หัวหน้างานสามารถบันทึกเวลาปฏิบัติงานและสแกน QR Code ประจำกะงานได้`],
        en: ['Allow Managers / HR to record shift attendance', 'Managers can log working hours and scan shift QR codes'],
      },
      teacher_homework: {
        th: [`อนุญาตให้${terms.leader}มอบหมายงานและตรวจงานผ่าน LMS`, `สร้างภาระงาน มอบหมายหลักสูตรอบรม และให้ข้อเสนอแนะแก่${terms.memberPlural}`],
        en: ['Allow Managers / HR to assign tasks and review work', 'Create tasks, assign training modules, and provide team feedback'],
      },
      teacher_sdq_screening: {
        th: [`อนุญาตให้${terms.leader}บันทึกวินัยองค์กรและประเมินพฤติกรรมทีม`, `บันทึกจุดเด่น จุดพัฒนา และข้อมูลการดูแลพนักงานในสังกัด`],
        en: ['Allow Managers / HR to log workplace conduct reviews', 'Record strengths, development points, and staff support notes'],
      },
      teacher_infirmary_access: {
        th: [`อนุญาตให้${terms.leader}ดูประวัติสุขภาพและสวัสดิการห้องพยาบาล`, `ตรวจสอบข้อมูลการแพ้ยา ประวัติการเจ็บป่วยฉุกเฉิน และการปฐมพยาบาลพนักงาน`],
        en: ['Allow Managers / HR to view wellness & first aid records', 'Check allergy alerts and emergency first aid logs for employees'],
      },
      student_view_grades: {
        th: [`อนุญาตให้${terms.member}ดูผลประเมิน KPI และดาวน์โหลดรายงานผล`, `${terms.member}สามารถตรวจสอบผลประเมิน KPI และดาวน์โหลดใบสรุปผลงานได้ด้วยตนเอง`],
        en: ['Allow Employees to view KPI scores and download reports', 'Employees can review KPI results and download performance summaries'],
      },
      student_submit_homework: {
        th: [`อนุญาตให้${terms.member}ส่งงานที่ได้รับมอบหมายและไฟล์งานผ่านระบบ`, `อัปโหลดงาน ตรวจสอบสถานะการส่ง และดูผลตรวจจาก${terms.leader}`],
        en: ['Allow Employees to submit assigned tasks online', 'Upload deliverables, track status, and read manager feedback'],
      },
      student_self_checkin: {
        th: [`อนุญาตให้${terms.member}ลงเวลาเข้า-ออกงานด้วยมือถือและพิกัด GPS`, `${terms.member}สามารถถ่ายเซลฟี่หรือสแกน QR เพื่อลงเวลาเข้างานจากอุปกรณ์ตนเองได้`],
        en: ['Allow Employees mobile GPS & selfie clock-in', 'Employees can clock in/out from their own device using GPS or QR'],
      },
      student_treasure_game: {
        th: [`อนุญาตให้${terms.member}เข้าใช้งานกิจกรรมฝึกทักษะ 3D และเกมอบรม`, `เข้าสู่กิจกรรมจำลองพัฒนาทักษะเพื่อทบทวนความรู้และสะสมแต้มรางวัล`],
        en: ['Allow Employees to join 3D skill challenges', 'Participate in interactive training challenges and earn points'],
      },
      student_upload_portfolio: {
        th: [`อนุญาตให้${terms.member}สร้างและอัปโหลดแฟ้มผลงานและใบรับรองทักษะ`, `บันทึกเกียรติบัตร โครงการ และผลงานเพื่อประกอบการพิจารณาเลื่อนตำแหน่ง`],
        en: ['Allow Employees to upload performance portfolios', 'Store certificates, project highlights, and competency records'],
      },
      parent_realtime_attendance: {
        th: [`อนุญาตให้${terms.guardian}ดูเวลาเข้า-ออกงานและประกาศสำคัญแบบ Real-time`, `ตรวจสอบสถานะการลงเวลาผ่านประตูและเอกสารประสานงานของ${terms.orgUnit}`],
        en: ['Allow External Contacts to view real-time check-in status', 'Check gate entry logs and company coordination notices'],
      },
    };
    const [title, desc] = isTh ? companyMap[policy.id].th : companyMap[policy.id].en;
    return { title, desc };
  }

  if (orgType === 'government') {
    const govMap: Record<SchoolPolicyId, { th: [string, string]; en: [string, string] }> = {
      teacher_grade_entry: {
        th: [`อนุญาตให้${terms.leader}บันทึกและแก้ไขคะแนนประเมินผลปฏิบัติงาน`, `หัวหน้ากอง/หัวหน้าฝ่ายสามารถบันทึกผลประเมินสมรรถนะและ KPI ประจำรอบได้โดยตรง`],
        en: ['Allow Unit Heads to record performance evaluations', 'Supervisors can enter official performance and KPI scores directly'],
      },
      teacher_attendance: {
        th: [`อนุญาตให้${terms.leader}บันทึกเวลาปฏิบัติราชการและตรวจสอบการลงเวลา`, `หัวหน้าส่วนงานสามารถบันทึกเวลาเข้าปฏิบัติงานและสแกน QR ประจำช่วงงานได้`],
        en: ['Allow Unit Heads to record official timekeeping', 'Supervisors can log duty attendance and scan shift QR codes'],
      },
      teacher_homework: {
        th: [`อนุญาตให้${terms.leader}มอบหมายภาระงานและตรวจรับงานผ่านระบบ`, `สร้างภาระงาน มอบหมายหลักสูตรพัฒนา และให้ข้อเสนอแนะแก่${terms.memberPlural}`],
        en: ['Allow Unit Heads to assign and review official tasks', 'Assign tasks, training modules, and provide feedback to personnel'],
      },
      teacher_sdq_screening: {
        th: [`อนุญาตให้${terms.leader}ประเมินพฤติกรรมและวินัยการปฏิบัติงาน`, `บันทึกผลการประเมินจุดเด่น จุดพัฒนา และดูแลสวัสดิภาพบุคลากรในสังกัด`],
        en: ['Allow Unit Heads to log personnel conduct reviews', 'Record strengths, development feedback, and personnel welfare'],
      },
      teacher_infirmary_access: {
        th: [`อนุญาตให้${terms.leader}ดูประวัติสุขภาพและสวัสดิการห้องพยาบาล`, `ตรวจสอบข้อมูลการแพ้ยา ประวัติการเจ็บป่วย และการปฐมพยาบาลของบุคลากร`],
        en: ['Allow Unit Heads to view personnel wellness records', 'Review allergy alerts and first aid logs for staff members'],
      },
      student_view_grades: {
        th: [`อนุญาตให้${terms.member}ดูผลประเมินปฏิบัติงานและพิมพ์รายงานผล`, `${terms.member}สามารถตรวจสอบผลประเมินรายรอบและดาวน์โหลดรายงานผลได้ด้วยตนเอง`],
        en: ['Allow Personnel to view performance evaluation reports', 'Personnel can inspect periodic scores and download summaries'],
      },
      student_submit_homework: {
        th: [`อนุญาตให้${terms.member}ส่งภาระงานและเอกสารผ่านระบบ`, `อัปโหลดงานมอบหมาย ตรวจสอบสถานะ และดูข้อเสนอแนะจากหัวหน้างาน`],
        en: ['Allow Personnel to submit assigned deliverables online', 'Upload official deliverables, track status, and read feedback'],
      },
      student_self_checkin: {
        th: [`อนุญาตให้${terms.member}ลงเวลาปฏิบัติราชการด้วยมือถือและพิกัด GPS`, `${terms.member}สามารถถ่ายเซลฟี่หรือสแกน QR ลงเวลาเข้างานจากอุปกรณ์ตนเองได้`],
        en: ['Allow Personnel mobile GPS & selfie duty check-in', 'Personnel can clock in from their device via GPS or QR'],
      },
      student_treasure_game: {
        th: [`อนุญาตให้${terms.member}เข้าร่วมกิจกรรมจำลองพัฒนาทักษะ (3D)`, `เข้าสู่กิจกรรมทบทวนความรู้ระเบียบงานและพัฒนาสมรรถนะแบบโต้ตอบ`],
        en: ['Allow Personnel to join 3D skill simulations', 'Participate in interactive knowledge and compliance challenges'],
      },
      student_upload_portfolio: {
        th: [`อนุญาตให้${terms.member}จัดทำแฟ้มประวัติผลงานและวุฒิบัตร`, `บันทึกวุฒิบัตร ผลงานราชการ และประวัติการอบรมเพื่อประกอบการประเมิน`],
        en: ['Allow Personnel to build service portfolios', 'Store certificates, commendations, and training records'],
      },
      parent_realtime_attendance: {
        th: [`อนุญาตให้${terms.guardian}ดูสถานะการลงเวลาและหนังสือเวียนแบบ Real-time`, `ตรวจสอบข้อมูลการประสานงานและประกาศสำคัญของ${terms.orgUnit}`],
        en: ['Allow External Coordinators to view real-time status', 'Check gate logs and agency announcements'],
      },
    };
    const [title, desc] = isTh ? govMap[policy.id].th : govMap[policy.id].en;
    return { title, desc };
  }

  if (orgType === 'training_center') {
    const trainMap: Record<SchoolPolicyId, { th: [string, string]; en: [string, string] }> = {
      teacher_grade_entry: {
        th: [`อนุญาตให้${terms.leader}บันทึกและแก้ไขคะแนนสอบ/ผลประเมินคอร์ส`, `วิทยากรสามารถกรอกคะแนน Pre-test / Post-test และผลจบหลักสูตรได้โดยตรง`],
        en: ['Allow Instructors to record course assessment scores', 'Instructors can directly enter pre/post-test and course completion grades'],
      },
      teacher_attendance: {
        th: [`อนุญาตให้${terms.leader}เช็คชื่อผู้เข้าอบรมรายรอบสอน`, `วิทยากรสามารถบันทึกเวลาเข้าอบรมและสร้าง/สแกน QR Code ประจำรอบได้`],
        en: ['Allow Instructors to check session attendance', 'Instructors can record session check-ins and generate QR codes'],
      },
      teacher_homework: {
        th: [`อนุญาตให้${terms.leader}สั่งแบบฝึกหัดและตรวจงานออนไลน์ (LMS)`, `สร้างแบบฝึกหัด มอบหมายงาน และให้คะแนนพร้อมข้อเสนอแนะแก่ผู้เข้าอบรม`],
        en: ['Allow Instructors to assign exercises & review work', 'Create practice drills, review submissions, and give trainee feedback'],
      },
      teacher_sdq_screening: {
        th: [`อนุญาตให้${terms.leader}บันทึกติดตามผลและพฤติกรรมการเรียนรู้`, `บันทึกจุดเด่น จุดพัฒนา และคำแนะนำรายบุคคลของผู้เข้าอบรม`],
        en: ['Allow Instructors to log learner progress notes', 'Record trainee strengths, learning habits, and coaching notes'],
      },
      teacher_infirmary_access: {
        th: [`อนุญาตให้${terms.leader}ดูประวัติสุขภาพและการปฐมพยาบาล`, `ตรวจสอบข้อมูลการแพ้ยาและบันทึกห้องปฐมพยาบาลระหว่างเข้าอบรม`],
        en: ['Allow Instructors to view trainee first aid records', 'Check allergy alerts and first aid visit history'],
      },
      student_view_grades: {
        th: [`อนุญาตให้${terms.member}ดูผลคะแนนสอบและดาวน์โหลดเกียรติบัตร`, `${terms.member}สามารถตรวจสอบคะแนนทดสอบและดาวน์โหลดใบรับรองผลได้ด้วยตนเอง`],
        en: ['Allow Trainees to view test scores and certificates', 'Trainees can review exam scores and download completion reports'],
      },
      student_submit_homework: {
        th: [`อนุญาตให้${terms.member}ส่งแบบฝึกหัดและไฟล์งานผ่านระบบ`, `อัปโหลดแบบฝึกหัด ตรวจสอบสถานะการส่ง และดูผลตรวจจากวิทยากร`],
        en: ['Allow Trainees to submit practice work online', 'Upload assignments, check submission status, and read instructor notes'],
      },
      student_self_checkin: {
        th: [`อนุญาตให้${terms.member}เช็คชื่อเข้าอบรมด้วยมือถือและพิกัด GPS`, `${terms.member}สามารถถ่ายเซลฟี่หรือสแกน QR ประจำรอบอบรมจากอุปกรณ์ตนเองได้`],
        en: ['Allow Trainees mobile GPS & selfie session check-in', 'Trainees can check into sessions using their own device GPS or QR'],
      },
      student_treasure_game: {
        th: [`อนุญาตให้${terms.member}เข้าเล่นกิจกรรมเกมทบทวนความรู้ 3D`, `เข้าสู่สนามประลองความรู้ 3D เพื่อทบทวนข้อสอบและสะสมแต้มรางวัล`],
        en: ['Allow Trainees to play 3D review games', 'Join interactive 3D quiz arenas to reinforce course material'],
      },
      student_upload_portfolio: {
        th: [`อนุญาตให้${terms.member}สร้างและอัปโหลดแฟ้มผลงานและเกียรติบัตรอบรม`, `บันทึกเกียรติบัตร โครงงาน และผลงานจากการเข้าอบรมไว้ในระบบ`],
        en: ['Allow Trainees to build course portfolios', 'Store certificates, capstone projects, and training outputs'],
      },
      parent_realtime_attendance: {
        th: [`อนุญาตให้${terms.guardian}ดูเวลาเข้าอบรมแบบ Real-time`, `ตรวจสอบเวลาที่ผู้เข้าอบรมสแกนบัตรเข้าสถาบันและข่าวสารประกาศ`],
        en: ['Allow Contacts / Parents to view real-time check-in', 'Track trainee entry logs and institute announcements'],
      },
    };
    const [title, desc] = isTh ? trainMap[policy.id].th : trainMap[policy.id].en;
    return { title, desc };
  }

  // English fallback for school
  const schoolEn: Record<SchoolPolicyId, [string, string]> = {
    teacher_grade_entry: ['Allow Teachers to edit Pp.1 & Gradebook scores', 'Subject teachers can enter formative, midterm, and final scores directly'],
    teacher_attendance: ['Allow Teachers to record assembly & period attendance', 'Teachers can log attendance and scan period QR codes'],
    teacher_homework: ['Allow Teachers to assign & grade online homework (LMS)', 'Create assignments, attach resources, and provide student feedback'],
    teacher_sdq_screening: ['Allow Teachers to log behavior & OBEC SDQ screening', 'Record behavioral strengths, concerns, and student care referrals'],
    teacher_infirmary_access: ['Allow Teachers to view student health & infirmary logs', 'Inspect allergy alerts, medical history, and infirmary visits'],
    student_view_grades: ['Allow Students to view grades & download reports', 'Students can check GPA/grades and download Pp. transcripts'],
    student_submit_homework: ['Allow Students to submit homework & files online', 'Upload assignments, check due status, and read teacher feedback'],
    student_self_checkin: ['Allow Students mobile GPS & selfie check-in', 'Students can check in via selfie or period QR from their device'],
    student_treasure_game: ['Allow Students to play 3D Treasure Hunt & learning games', 'Enter 3D knowledge arenas to complete quizzes and earn rewards'],
    student_upload_portfolio: ['Allow Students to build & upload TCAS Portfolio', 'Save certificates, activities, and projects for admissions'],
    parent_realtime_attendance: ['Allow Parents to view real-time school gate attendance', 'Check real-time automatic gate scan logs for their children'],
  };
  const [title, desc] = schoolEn[policy.id];
  return { title, desc };
}

export function getSchoolPermissionsStorageKey(schoolId: string): string {
  return `eduverse_school_perms_${schoolId || 'default'}`;
}

export function getSchoolRolePolicies(
  schoolId: string,
  organizationType?: OrganizationType | string | null,
  lang: AppLanguage = 'th'
): SchoolRolePolicy[] {
  const fallback = DEFAULT_SCHOOL_ROLE_POLICIES.map((p) => {
    const localized = getOrgAwarePolicyCopy(p, organizationType, lang);
    return { ...p, titleTh: localized.title, descTh: localized.desc };
  });
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(getSchoolPermissionsStorageKey(schoolId));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SchoolRolePolicy>[];
    if (!Array.isArray(parsed)) return fallback;
    const savedById = new Map(parsed.map((item) => [item.id, item]));
    return fallback.map((def) => {
      const saved = savedById.get(def.id);
      return saved && typeof saved.enabled === 'boolean'
        ? { ...def, enabled: saved.enabled }
        : def;
    });
  } catch {
    return fallback;
  }
}

export function saveSchoolRolePolicies(schoolId: string, policies: SchoolRolePolicy[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getSchoolPermissionsStorageKey(schoolId), JSON.stringify(policies));
    window.dispatchEvent(
      new CustomEvent(SCHOOL_PERMISSIONS_UPDATED_EVENT, { detail: { schoolId, policies } })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function getSchoolPermissionMap(schoolId: string): Record<SchoolPolicyId, boolean> {
  const list = getSchoolRolePolicies(schoolId);
  return list.reduce((acc, item) => {
    acc[item.id] = item.enabled;
    return acc;
  }, {} as Record<SchoolPolicyId, boolean>);
}

export function isSchoolPolicyEnabled(
  policyMap: Partial<Record<SchoolPolicyId, boolean>> | undefined,
  policyId: SchoolPolicyId
): boolean {
  if (!policyMap) return true;
  return policyMap[policyId] !== false;
}

function isSamePermissionMap(
  a: Record<SchoolPolicyId, boolean>,
  b: Record<SchoolPolicyId, boolean>
): boolean {
  const keysA = Object.keys(a) as SchoolPolicyId[];
  const keysB = Object.keys(b) as SchoolPolicyId[];
  if (keysA.length !== keysB.length) return false;
  return keysA.every((key) => a[key] === b[key]);
}

export function useSchoolPermissions(schoolId: string): Record<SchoolPolicyId, boolean> {
  const [policyMap, setPolicyMap] = useState<Record<SchoolPolicyId, boolean>>(() =>
    getSchoolPermissionMap(schoolId)
  );

  useEffect(() => {
    const applyLatest = () => {
      const next = getSchoolPermissionMap(schoolId);
      setPolicyMap((prev) => (isSamePermissionMap(prev, next) ? prev : next));
    };
    applyLatest();
    if (typeof window === 'undefined') return;
    const handleUpdate = (event: Event) => {
      const custom = event as CustomEvent<{ schoolId?: string }>;
      if (!custom.detail?.schoolId || custom.detail.schoolId === schoolId) {
        applyLatest();
      }
    };
    const handleStorage = (event: StorageEvent) => {
      if (event.key === getSchoolPermissionsStorageKey(schoolId)) {
        applyLatest();
      }
    };
    window.addEventListener(SCHOOL_PERMISSIONS_UPDATED_EVENT, handleUpdate);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(SCHOOL_PERMISSIONS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener('storage', handleStorage);
    };
  }, [schoolId]);

  return policyMap;
}
