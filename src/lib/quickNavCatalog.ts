import type { NavTab } from '../components/layout/Sidebar';
import type { SchoolFeatureFlags, UserRole } from '../types';
import { isTabEnabledByFeatureFlags } from './schoolFeatureFlags';

export interface QuickNavEntry {
  tab: NavTab;
  labelTh: string;
  labelEn: string;
  categoryTh: string;
  categoryEn: string;
  keywords: string[];
  roles: UserRole[];
}

export const QUICK_NAV_CATALOG: QuickNavEntry[] = [
  {
    tab: 'dashboard',
    labelTh: 'หน้าหลักภาพรวม',
    labelEn: 'Overview Dashboard',
    categoryTh: 'ภาพรวม',
    categoryEn: 'Overview',
    keywords: ['dashboard', 'home', 'หน้าหลัก', 'ภาพรวม', 'สรุป'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'students',
    labelTh: 'ทะเบียนนักเรียน (DMC)',
    labelEn: 'Student Registry',
    categoryTh: 'ทะเบียน',
    categoryEn: 'Registry',
    keywords: ['student', 'dmc', 'นักเรียน', 'ทะเบียน', 'ย้ายเข้า'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'teachers',
    labelTh: 'บุคลากรและครู',
    labelEn: 'Faculty & Staff',
    categoryTh: 'ทะเบียน',
    categoryEn: 'Registry',
    keywords: ['teacher', 'staff', 'pa', 'ครู', 'บุคลากร', 'ว.pa'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'courses',
    labelTh: 'รายวิชา & หลักสูตร',
    labelEn: 'Courses & Curriculum',
    categoryTh: 'วิชาการ',
    categoryEn: 'Academics',
    keywords: ['course', 'subject', 'รายวิชา', 'หลักสูตร', 'หน่วยกิต'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'timetable',
    labelTh: 'ตารางเรียน & ตารางสอน',
    labelEn: 'Timetable & Schedule',
    categoryTh: 'วิชาการ',
    categoryEn: 'Academics',
    keywords: ['timetable', 'schedule', 'ตารางสอน', 'ตารางเรียน', 'คาบ'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'attendance',
    labelTh: 'เช็คชื่อหน้าเสาธง & คาบเรียน',
    labelEn: 'Attendance Console',
    categoryTh: 'งานประจำวัน',
    categoryEn: 'Daily',
    keywords: ['attendance', 'checkin', 'เช็คชื่อ', 'มาเรียน', 'ขาดเรียน'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'mobile_checkin',
    labelTh: 'สแกนเช็คชื่อ / แจ้งลา',
    labelEn: 'Mobile Check-in & Leave',
    categoryTh: 'งานประจำวัน',
    categoryEn: 'Daily',
    keywords: ['qr', 'selfie', 'gps', 'leave', 'เช็คชื่อมือถือ', 'ลาป่วย', 'ลากิจ'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'homework',
    labelTh: 'การบ้าน & ส่งงานออนไลน์',
    labelEn: 'Homework Tracker',
    categoryTh: 'งานประจำวัน',
    categoryEn: 'Daily',
    keywords: ['homework', 'assignment', 'การบ้าน', 'ส่งงาน', 'ตรวจงาน'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'gradebook',
    labelTh: 'สมุดคะแนน ปพ.5 & ตัดเกรด ปพ.1',
    labelEn: 'Gradebook & Transcripts',
    categoryTh: 'วัดผล',
    categoryEn: 'Grading',
    keywords: ['grade', 'pp5', 'pp1', 'ปพ.5', 'ปพ.1', 'ปพ.6', 'คะแนน', 'เกรด'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'tuition_billing',
    labelTh: 'จัดเก็บค่าเทอม & ใบเสร็จ e-Receipt',
    labelEn: 'Tuition Billing & PromptPay',
    categoryTh: 'การเงิน',
    categoryEn: 'Finance',
    keywords: ['tuition', 'invoice', 'receipt', 'promptpay', 'ค่าเทอม', 'ใบเสร็จ', 'พร้อมเพย์'],
    roles: ['super_admin', 'admin', 'parent'],
  },
  {
    tab: 'hr_payroll',
    labelTh: 'HR เงินเดือน OT · สวัสดิการ & โบนัส',
    labelEn: 'HR, Payroll, OT, Benefits & Bonus',
    categoryTh: 'บริหารบุคคล & ค่าตอบแทน',
    categoryEn: 'HR & Payroll',
    keywords: [
      'hr',
      'payroll',
      'salary',
      'payslip',
      'ot',
      'overtime',
      'shift',
      'bonus',
      'kpi',
      'sso',
      'pvd',
      'tax',
      'welfare',
      'leave',
      'เงินเดือน',
      'สลิป',
      'กะงาน',
      'สวัสดิการ',
      'ประกันสังคม',
      'กองทุน',
      'โบนัส',
      'ปรับเงินเดือน',
      '50 ทวิ',
      'รับรองเงินเดือน',
      'ลาพักร้อน',
    ],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'parent_chat',
    labelTh: 'แชทครู–ผู้ปกครอง & นัดหมาย',
    labelEn: 'Teacher-Parent Chat & Appointments',
    categoryTh: 'การสื่อสาร',
    categoryEn: 'Comms',
    keywords: ['chat', 'parent', 'appointment', 'office hours', 'แชท', 'ผู้ปกครอง', 'นัดหมาย'],
    roles: ['super_admin', 'admin', 'teacher', 'parent'],
  },
  {
    tab: 'student_development_book',
    labelTh: 'สมุดบันทึกพัฒนาคุณภาพผู้เรียน',
    labelEn: 'Quality Development Book',
    categoryTh: 'วัดผล',
    categoryEn: 'Grading',
    keywords: ['quality', 'พัฒนาคุณภาพ', 'คุณลักษณะ', 'อ่านคิดวิเคราะห์'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'qualitative_summary',
    labelTh: 'สรุปผลประเมินรายระดับชั้น',
    labelEn: 'Grade-Level Qualitative Summary',
    categoryTh: 'วัดผล',
    categoryEn: 'Grading',
    keywords: ['summary', 'qualitative', 'สรุประดับชั้น', 'คุณลักษณะอันพึงประสงค์'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'central_exam_hub',
    labelTh: 'คลังข้อสอบกลาง 8 กลุ่มสาระ',
    labelEn: 'Central Exam Hub',
    categoryTh: 'การเรียนรู้',
    categoryEn: 'Learning',
    keywords: ['exam', 'quiz', 'ข้อสอบ', 'คลังข้อสอบ'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'behavior_sdq',
    labelTh: 'พฤติกรรม & คัดกรอง SDQ',
    labelEn: 'Behavior & SDQ Screening',
    categoryTh: 'ดูแลช่วยเหลือนักเรียน',
    categoryEn: 'Student Care',
    keywords: ['sdq', 'behavior', 'พฤติกรรม', 'คัดกรอง', 'คะแนนความประพฤติ'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'infirmary',
    labelTh: 'ห้องพยาบาล & สุขภาพนักเรียน',
    labelEn: 'Infirmary & Health',
    categoryTh: 'ดูแลช่วยเหลือนักเรียน',
    categoryEn: 'Student Care',
    keywords: ['health', 'infirmary', 'ห้องพยาบาล', 'ป่วย', 'น้ำหนักส่วนสูง'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'student_id_cards',
    labelTh: 'บัตรประจำตัวนักเรียน QR',
    labelEn: 'Digital Student ID Cards',
    categoryTh: 'ทะเบียน',
    categoryEn: 'Registry',
    keywords: ['id card', 'qr', 'บัตรนักเรียน', 'พิมพ์บัตร'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'portfolio',
    labelTh: 'แฟ้มสะสมผลงาน (Portfolio)',
    labelEn: 'Student Portfolio',
    categoryTh: 'การเรียนรู้',
    categoryEn: 'Learning',
    keywords: ['portfolio', 'tcas', 'แฟ้มผลงาน', 'เกียรติบัตร'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'announcements',
    labelTh: 'ประกาศข่าวสาร & หนังสือยินยอม',
    labelEn: 'Announcements & Consent',
    categoryTh: 'สื่อสาร',
    categoryEn: 'Communication',
    keywords: ['announcement', 'ประกาศ', 'ข่าวสาร', 'ขออนุญาต'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'school_operations',
    labelTh: 'ห้องสมุด พัสดุ-ครุภัณฑ์ & รับสมัครนักเรียน',
    labelEn: 'Library, Assets & Admissions',
    categoryTh: 'งานสนับสนุน',
    categoryEn: 'Operations',
    keywords: ['library', 'asset', 'admission', 'ห้องสมุด', 'ยืมคืน', 'พัสดุ', 'ครุภัณฑ์', 'รับสมัคร'],
    roles: ['super_admin', 'admin', 'teacher'],
  },
  {
    tab: 'executive_monitor',
    labelTh: 'รายงานผู้บริหาร (Executive Monitor)',
    labelEn: 'Executive Monitor',
    categoryTh: 'รายงาน',
    categoryEn: 'Reports',
    keywords: ['executive', 'monitor', 'ผู้บริหาร', 'สถิติโรงเรียน'],
    roles: ['super_admin', 'admin'],
  },
  {
    tab: 'executive_warning',
    labelTh: 'สัญญาณเตือนภัยนักเรียนเสี่ยง (EWS)',
    labelEn: 'Early Warning System',
    categoryTh: 'รายงาน',
    categoryEn: 'Reports',
    keywords: ['warning', 'risk', 'เสี่ยง', 'ขาดเรียนบ่อย', 'ติด ร'],
    roles: ['super_admin', 'admin'],
  },
  {
    tab: 'games',
    labelTh: 'EduBattle Arena เกมตอบคำถาม',
    labelEn: 'EduBattle Arena',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['game', 'arcade', 'edubattle', 'เกม', 'แข่งขัน'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'school_farm',
    labelTh: 'เมืองอาชีพ & ฟาร์มชุมชนจำลอง',
    labelEn: 'Career Valley & Life City',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['farm', 'city', 'ฟาร์ม', 'เมืองจำลอง', 'ธนาคาร', 'โรงพยาบาล', 'ตำรวจ', 'วัด', 'ตลาด'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'boss_raid',
    labelTh: 'ศึกปราบบอสทั้งโรงเรียน (Boss Raid)',
    labelEn: 'School Boss Raid',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['boss', 'raid', 'บอส', 'ตีบอส'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'subject_labs',
    labelTh: 'ห้องแล็บจำลองวิทยาศาสตร์',
    labelEn: 'Subject Lab Simulation',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['lab', 'simulation', 'แล็บ', 'ทดลอง'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'study_streak',
    labelTh: 'ภารกิจวินัยต่อเนื่อง (Study Streak)',
    labelEn: 'Study Streak',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['streak', 'mission', 'เช็คชื่อต่อเนื่อง', 'ภารกิจ'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'hall_of_fame',
    labelTh: 'ทำเนียบเกียรติยศ (Hall of Fame)',
    labelEn: 'Hall of Fame',
    categoryTh: 'เกม & นวัตกรรม',
    categoryEn: 'Arcade & Labs',
    keywords: ['hall', 'fame', 'leaderboard', 'ทำเนียบ', 'อันดับ'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'career_quest',
    labelTh: 'Career Quest AI แนะแนวอาชีพ',
    labelEn: 'Career Quest AI',
    categoryTh: 'AI แนะแนว',
    categoryEn: 'AI Guidance',
    keywords: ['career', 'แนะแนว', 'อาชีพ', 'tcas'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'socratic_tutor',
    labelTh: 'ติวเตอร์ AI (Socratic Tutor)',
    labelEn: 'Socratic AI Tutor',
    categoryTh: 'AI การเรียนรู้',
    categoryEn: 'AI Learning',
    keywords: ['tutor', 'ai', 'ติว', 'ติวเตอร์'],
    roles: ['super_admin', 'admin', 'teacher', 'student'],
  },
  {
    tab: 'system_settings',
    labelTh: 'ตั้งค่าโรงเรียน ระบบ & GPS',
    labelEn: 'System & School Settings',
    categoryTh: 'ตั้งค่า',
    categoryEn: 'Settings',
    keywords: ['settings', 'gps', 'config', 'ตั้งค่า', 'ปีการศึกษา', 'ภาคเรียน'],
    roles: ['super_admin', 'admin'],
  },
  {
    tab: 'admin_superadmin_desk',
    labelTh: 'ศูนย์ประสานงานส่วนกลาง',
    labelEn: 'Super Admin Desk',
    categoryTh: 'ตั้งค่า',
    categoryEn: 'Settings',
    keywords: ['desk', 'support', 'ประสานงาน', 'ติดต่อส่วนกลาง'],
    roles: ['super_admin', 'admin'],
  },
  {
    tab: 'super_admin_approvals',
    labelTh: 'อนุมัติเปิดใช้โรงเรียนใหม่',
    labelEn: 'Pending School Approvals',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['approve', 'school', 'registration', 'อนุมัติ', 'โรงเรียนใหม่'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_schools',
    labelTh: 'สถานศึกษาในระบบ & เข้าตรวจสอบ',
    labelEn: 'Schools & Tenant Inspection',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['schools', 'tenant', 'inspect', 'สถานศึกษา', 'ตรวจสอบโรงเรียน'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_packages',
    labelTh: 'แพ็กเกจ SaaS & Feature Flags',
    labelEn: 'SaaS Packages & Feature Flags',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['package', 'tier', 'feature', 'flag', 'แพ็กเกจ', 'โมดูล'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_promotions',
    labelTh: 'โปรโมชัน & สัญญาโรงเรียน',
    labelEn: 'Promotions & Subscriptions',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['promo', 'subscription', 'โปรโมชัน', 'สมาชิก'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_permissions',
    labelTh: 'สิทธิ์มาตรฐานบทบาท & บัญชีผู้ใช้',
    labelEn: 'Global RBAC & User Accounts',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['rbac', 'permission', 'account', 'สิทธิ์', 'บัญชีผู้ใช้'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_central_exams',
    labelTh: 'คลังข้อสอบกลาง (ผู้พัฒนา)',
    labelEn: 'Central Exam Bank Manager',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['exam', 'central', 'คลังข้อสอบกลาง'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_exam_payment',
    labelTh: 'ตั้งค่ารับเงิน PromptPay ผู้พัฒนา',
    labelEn: 'Developer PromptPay Settings',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['promptpay', 'payment', 'รับเงิน'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_audit',
    labelTh: 'Audit Log ส่วนกลางทั้งระบบ',
    labelEn: 'Platform Audit Logs',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['audit', 'log', 'ประวัติระบบ'],
    roles: ['super_admin'],
  },
  {
    tab: 'super_admin_backup',
    labelTh: 'สำรองและกู้คืนไฟล์ในเครื่อง',
    labelEn: 'Local Backup & Restore',
    categoryTh: 'ผู้พัฒนาระบบ',
    categoryEn: 'Developer',
    keywords: ['backup', 'restore', 'สำรองข้อมูล', 'กู้คืน'],
    roles: ['super_admin'],
  },
];

const DEVELOPER_ONLY_TABS = new Set<NavTab>([
  'super_admin_console',
  'super_admin_approvals',
  'super_admin_schools',
  'super_admin_packages',
  'super_admin_promotions',
  'super_admin_permissions',
  'super_admin_central_exams',
  'super_admin_exam_payment',
  'super_admin_audit',
  'super_admin_backup',
  'admin_superadmin_desk',
]);

export function getQuickNavCategoryId(entry: Pick<QuickNavEntry, 'tab' | 'categoryEn'>): string | null {
  switch (entry.tab) {
    case 'students':
    case 'teachers':
    case 'courses':
    case 'timetable':
    case 'gradebook':
    case 'qualitative_summary':
      return 'academic_setup';
    case 'attendance':
    case 'mobile_checkin':
    case 'homework':
    case 'announcements':
    case 'parent_chat':
    case 'central_exam_hub':
      return 'daily_work';
    case 'behavior_sdq':
    case 'infirmary':
    case 'student_id_cards':
    case 'student_development_book':
    case 'portfolio':
      return 'student_care';
    case 'tuition_billing':
    case 'hr_payroll':
    case 'school_operations':
    case 'system_settings':
    case 'school_gps':
    case 'school_permissions':
    case 'admin_student_accounts':
    case 'admin_saas_audit':
      return 'administration';
    case 'realtime_daily':
    case 'executive_monitor':
    case 'obec_executive_dashboard':
    case 'pp6_executive_dashboard':
    case 'report_insights':
    case 'executive_warning':
      return 'report_monitor';
    case 'games':
    case 'school_farm':
    case 'study_streak':
    case 'boss_raid':
    case 'hall_of_fame':
    case 'subject_labs':
    case 'realworld_quests':
    case 'career_quest':
    case 'socratic_tutor':
    case 'ai_diagnostic':
      return 'innovation';
    default:
      return null;
  }
}

export function getQuickNavEntries(
  role: UserRole,
  featureFlags?: SchoolFeatureFlags,
  isSuperAdminSchoolView = false,
  organizationType?: string | null,
): QuickNavEntry[] {
  return QUICK_NAV_CATALOG.filter((entry) => {
    if (!entry.roles.includes(role)) return false;
    if (
      entry.tab === 'hr_payroll' &&
      role === 'student' &&
      organizationType !== 'company' &&
      organizationType !== 'government'
    ) {
      return false;
    }
    if (role === 'super_admin' && !isSuperAdminSchoolView) {
      return DEVELOPER_ONLY_TABS.has(entry.tab);
    }
    if (role === 'super_admin' && isSuperAdminSchoolView && entry.tab.startsWith('super_admin_') && entry.tab !== 'super_admin_schools') {
      return false;
    }
    return isTabEnabledByFeatureFlags(entry.tab, featureFlags, role);
  });
}
