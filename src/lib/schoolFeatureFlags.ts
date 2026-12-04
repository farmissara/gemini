import type {
  AppProgramMode,
  CustomMenuLabelsMap,
  GameControlId,
  OrganizationType,
  PackageFeatureCategoryId,
  PackageLevelConfig,
  PackageLevelId,
  SchoolFeatureFlagKey,
  SchoolFeatureFlags,
  SchoolTier,
  UserRole,
} from '../types';
import { getOrgTerms, normalizeOrganizationType } from './orgTerminology';
import { DEFAULT_SELFIE_RETENTION_MINUTES, normalizeSelfieRetentionMinutes } from './selfieCleanupLogic';
import {
  DEFAULT_ABSENCE_CUTOFF_TIME,
  DEFAULT_ABSENCE_GRACE_MINUTES,
  DEFAULT_ACADEMIC_RISK_MIN_SCORE_PERCENT,
  DEFAULT_ACADEMIC_RISK_MISSING_THRESHOLD,
  DEFAULT_CHECKOUT_GRACE_MINUTES,
  DEFAULT_CHECKOUT_START_TIME,
  DEFAULT_CONSECUTIVE_ABSENCE_DAYS,
  DEFAULT_EXAM_WARNING_THRESHOLD_PERCENT,
  DEFAULT_HOMEROOM_DIGEST_TIME,
  DEFAULT_LATE_CUTOFF_TIME,
  DEFAULT_SCHOOL_START_TIME,
  normalizeAttendanceAlertPolicy,
} from './attendanceAlertsLogic';

const FEATURE_FLAGS_PREFIX = 'eduverse_feature_flags_v1_';
const PACKAGE_CATALOG_STORAGE_KEY = 'eduverse_package_catalog_v1';

export interface FeatureFlagDescriptor {
  key: SchoolFeatureFlagKey;
  category: PackageFeatureCategoryId;
  minLevel: PackageLevelId;
  isAiModule?: boolean;
  labelTh: string;
  labelEn: string;
  descTh: string;
  tabIds: string[];
  programModes?: AppProgramMode[];
}

export const PACKAGE_CATEGORY_META: {
  id: PackageFeatureCategoryId;
  labelTh: string;
  labelEn: string;
}[] = [
  { id: 'academics', labelTh: 'งานวิชาการ & ทะเบียนหลัก', labelEn: 'Core Academics & SIS' },
  { id: 'student_care', labelTh: 'เช็คชื่อ กิจการ & สุขภาพ', labelEn: 'Attendance, Care & Health' },
  { id: 'finance_portal', labelTh: 'แฟ้มผลงาน & พอร์ทัลผู้ปกครอง', labelEn: 'Portfolio & Portal' },
  { id: 'learning_games', labelTh: 'LMS คลังข้อสอบ เกม & แล็บ 3D', labelEn: 'LMS, Exams, Games & Labs' },
  { id: 'ai_suite', labelTh: 'ชุดปัญญาประดิษฐ์ (AI Suite)', labelEn: 'AI Intelligence Suite' },
];

export const AI_FEATURE_FLAG_KEYS: SchoolFeatureFlagKey[] = [
  'ai_diagnostic',
  'socratic_tutor',
  'realworld_quests',
  'career_quest',
];

export type GameControlCategoryId = 'city_life' | 'arcade' | 'battle' | 'lab_growth';

export interface GameControlDescriptor {
  id: GameControlId;
  parentFlag: SchoolFeatureFlagKey;
  category: GameControlCategoryId;
  labelTh: string;
  labelEn: string;
  descTh: string;
  descEn: string;
  tabId?: string;
  subTabId?: string;
}

export const GAME_CONTROL_CATEGORY_META: Array<{
  id: GameControlCategoryId;
  labelTh: string;
  labelEn: string;
}> = [
  { id: 'city_life', labelTh: 'เมืองจำลอง & ฟาร์มอาชีพ', labelEn: 'City Life & Farm' },
  { id: 'arcade', labelTh: 'Arcade ฝึกสมอง', labelEn: 'Brain Arcade' },
  { id: 'battle', labelTh: 'แข่งขัน & ดวลสด', labelEn: 'Battles & Co-op' },
  { id: 'lab_growth', labelTh: 'แล็บจำลอง & ความก้าวหน้า', labelEn: 'Labs & Milestones' },
];

export const GAME_CONTROL_CATALOG: GameControlDescriptor[] = [
  {
    id: 'school_farm',
    parentFlag: 'school_farm',
    category: 'city_life',
    labelTh: 'เมืองจำลองชุมชน & ฟาร์มอาชีพ',
    labelEn: 'Life City Sim & Career Farm',
    descTh: 'เดินชมเมือง ร้านค้า บริษัท ตลาด ธนาคาร โรงพยาบาล สถานีตำรวจ วัด และเลือกอาชีพ',
    descEn: 'Interactive town simulation with shops, companies, market, bank, hospital, police & temple',
    tabId: 'school_farm',
  },
  {
    id: 'meteor_blaster',
    parentFlag: 'games_3d',
    category: 'arcade',
    labelTh: 'Meteor Math Blaster',
    labelEn: 'Meteor Math Blaster',
    descTh: 'ยิงอุกกาบาตสมการคณิตและสูตรฟิสิกส์กลางอวกาศ',
    descEn: 'Space equation shooter for math and physics',
    subTabId: 'meteor_blaster',
  },
  {
    id: 'concept_match',
    parentFlag: 'games_3d',
    category: 'arcade',
    labelTh: 'Match & Memory Blitz',
    labelEn: 'Match & Memory Blitz',
    descTh: 'จับคู่ความรู้ความเร็วสูงและพลิกการ์ดความจำ 8 กลุ่มสาระ',
    descEn: 'High-speed concept matching and memory cards',
    subTabId: 'concept_match',
  },
  {
    id: 'word_builder',
    parentFlag: 'games_3d',
    category: 'arcade',
    labelTh: 'Word Builder Puzzle',
    labelEn: 'Word Builder Puzzle',
    descTh: 'ต่อคำศัพท์สองภาษาจากคำใบ้และสะสมสตรีค',
    descEn: 'Bilingual vocabulary tile puzzle',
    subTabId: 'word_builder',
  },
  {
    id: 'chrono_sort',
    parentFlag: 'games_3d',
    category: 'arcade',
    labelTh: 'ChronoSort Rush',
    labelEn: 'ChronoSort Rush',
    descTh: 'แยกหมวดสายพานด่วนและเรียงลำดับไทม์ไลน์-อัลกอริทึม',
    descEn: 'Conveyor classification and timeline sorting',
    subTabId: 'chrono_sort',
  },
  {
    id: 'arena_1v1',
    parentFlag: 'games_3d',
    category: 'battle',
    labelTh: '1v1 Speed Duel',
    labelEn: '1v1 Speed Duel',
    descTh: 'ดวลตอบคำถามจับเวลา 15 วินาที พร้อมตัวช่วย 50/50 และโล่',
    descEn: 'Timed 1v1 quiz battle with lifelines',
    subTabId: 'arena',
  },
  {
    id: 'battle_royale_3d',
    parentFlag: 'games_3d',
    category: 'battle',
    labelTh: '3D Battle Royale',
    labelEn: '3D Battle Royale',
    descTh: 'วิ่งสำรวจเกาะ 3 มิติ ล่าหีบความรู้และแอร์ดรอปคูณคะแนน',
    descEn: '3D island treasure & knowledge battle',
    subTabId: 'battle_royale_3d',
  },
  {
    id: 'live_room',
    parentFlag: 'games_3d',
    category: 'battle',
    labelTh: 'ห้องแข่งสด 6-Digit PIN (Live Arena)',
    labelEn: 'Live Classroom Arena (6-Digit PIN)',
    descTh: 'เปิดห้องสร้างรหัส PIN 6 หลักแข่งตอบสดพร้อมกันทั้งห้อง',
    descEn: 'Real-time classroom quiz race with 6-digit PIN',
    subTabId: 'live_room',
  },
  {
    id: 'boss_raid',
    parentFlag: 'boss_raid',
    category: 'battle',
    labelTh: 'Co-op Boss Raid',
    labelEn: 'Co-op Boss Raid',
    descTh: 'ภารกิจร่วมมือปาร์ตี้ห้องเรียนพิชิตบอสตอบปัญหา',
    descEn: 'Collaborative classroom boss battle',
    tabId: 'boss_raid',
  },
  {
    id: 'subject_labs',
    parentFlag: 'subject_labs',
    category: 'lab_growth',
    labelTh: 'Interactive Subject Labs',
    labelEn: 'Interactive Subject Labs',
    descTh: 'ห้องแล็บจำลองทดลองเคมี ฟิสิกส์ โค้ด และภาษา',
    descEn: 'Interactive science, coding & language simulations',
    tabId: 'subject_labs',
    subTabId: 'subject_labs',
  },
  {
    id: 'study_streak',
    parentFlag: 'study_streak',
    category: 'lab_growth',
    labelTh: 'Study Streak & ภารกิจการเรียน',
    labelEn: 'Study Streak Pass',
    descTh: 'สะสมวินัยการเรียนต่อเนื่อง EXP และรางวัลประจำวัน',
    descEn: 'Daily learning discipline & streak pass',
    tabId: 'study_streak',
  },
  {
    id: 'hall_of_fame',
    parentFlag: 'hall_of_fame',
    category: 'lab_growth',
    labelTh: 'หอเกียรติยศ 3D (Hall of Fame)',
    labelEn: '3D Hall of Fame',
    descTh: 'จัดแสดงผลงานดีเด่นและเกียรติบัตรนักเรียนแบบ 3 มิติ',
    descEn: '3D showcase of student awards and certificates',
    tabId: 'hall_of_fame',
  },
];

export const normalizeGameControls = (
  raw?: Partial<Record<GameControlId, boolean>> | null
): Partial<Record<GameControlId, boolean>> => {
  if (!raw || typeof raw !== 'object') return {};
  const result: Partial<Record<GameControlId, boolean>> = {};
  for (const item of GAME_CONTROL_CATALOG) {
    if (typeof raw[item.id] === 'boolean') {
      result[item.id] = raw[item.id];
    }
  }
  return result;
};

export const normalizeCustomMenuLabels = (raw?: unknown): CustomMenuLabelsMap | undefined => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const result: CustomMenuLabelsMap = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const cleanKey = key.trim();
    if (!cleanKey || cleanKey.length > 64) continue;
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const entry = val as { th?: unknown; en?: unknown };
    const th = typeof entry.th === 'string' ? entry.th.trim().slice(0, 60) : '';
    const en = typeof entry.en === 'string' ? entry.en.trim().slice(0, 60) : '';
    if (!th && !en) continue;
    result[cleanKey] = {
      ...(th ? { th } : {}),
      ...(en ? { en } : {}),
    };
  }
  return Object.keys(result).length > 0 ? result : undefined;
};

export const FEATURE_FLAG_LABELS: FeatureFlagDescriptor[] = [
  // Category 1: Core Academics & SIS (Level 1)
  {
    key: 'students',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'ทะเบียนนักเรียน (DMC & Profile)',
    labelEn: 'Student Directory',
    descTh: 'จัดเก็บประวัตินักเรียน สถานะศึกษา นำเข้า/ส่งออก DMC',
    tabIds: ['students'],
  },
  {
    key: 'teachers',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'บุคลากรครู & แฟ้ม ว.PA',
    labelEn: 'Faculty & Staff',
    descTh: 'ทะเบียนครู โครงสร้างบริหาร และผลงาน ว.PA',
    tabIds: ['teachers'],
  },
  {
    key: 'courses',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'รายวิชา & หลักสูตร',
    labelEn: 'Courses & Curriculum',
    descTh: 'จัดการรายวิชา หน่วยกิต และการลงทะเบียนเรียน',
    tabIds: ['courses'],
  },
  {
    key: 'timetable',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'ตารางเรียน ตารางสอน & ปฏิทิน',
    labelEn: 'Timetable & Calendar',
    descTh: 'จัดตารางสอน วันหยุดราชการ และซิงค์ .ics',
    tabIds: ['timetable'],
  },
  {
    key: 'gradebook',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'บันทึกคะแนน ปพ.5 & ตัดเกรด ปพ.1',
    labelEn: 'Gradebook & Transcripts',
    descTh: 'กรอกคะแนน เกรดเฉลี่ย GPA/GPAX เอกสาร ปพ. และสมุดบันทึกพัฒนาคุณภาพผู้เรียน',
    tabIds: ['gradebook', 'student_development_book', 'qualitative_summary'],
  },
  {
    key: 'homework',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'การบ้าน & ส่งงานออนไลน์',
    labelEn: 'Homework & Tasks',
    descTh: 'สั่งการบ้าน ตรวจงาน และติดตามงานค้างส่ง',
    tabIds: ['homework'],
  },
  {
    key: 'announcements',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'ประกาศข่าวสาร & หนังสือยินยอม',
    labelEn: 'Announcements & Consent',
    descTh: 'ประกาศข่าวสารโรงเรียนและแบบฟอร์มขออนุญาตผู้ปกครอง',
    tabIds: ['announcements'],
  },
  {
    key: 'student_id_cards',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'บัตรนักเรียนดิจิทัล & QR',
    labelEn: 'Digital Student ID',
    descTh: 'บัตรประจำตัวนักเรียนพร้อม QR Code ประจำตัว',
    tabIds: ['student_id_cards'],
  },
  {
    key: 'school_operations',
    category: 'academics',
    minLevel: 'level_1',
    labelTh: 'ห้องสมุด พัสดุ-ครุภัณฑ์ & รับสมัครนักเรียน',
    labelEn: 'Library, Assets & Admissions',
    descTh: 'ระบบยืม-คืนหนังสือ ทะเบียนครุภัณฑ์โรงเรียน และรับสมัครนักเรียนใหม่พร้อมโอนเข้าทะเบียน',
    tabIds: ['school_operations'],
  },

  // Category 2: Attendance, Care & Health (Level 2)
  {
    key: 'attendance',
    category: 'student_care',
    minLevel: 'level_2',
    labelTh: 'สแกนเช็คชื่อหน้าประตู (QR/RFID)',
    labelEn: 'Gate QR Check-in',
    descTh: 'สแกนเข้า-ออกโรงเรียน รายงานมาสาย และจุดสแกนกลุ่ม',
    tabIds: ['attendance'],
  },
  {
    key: 'mobile_checkin',
    category: 'student_care',
    minLevel: 'level_2',
    labelTh: 'เช็คชื่อมือถือ GPS & ยื่นใบลา',
    labelEn: 'Mobile Check-in & Leave',
    descTh: 'เช็คอินเข้าเรียนรายคาบ ตรวจพิกัด GPS และอนุมัติใบลา',
    tabIds: ['mobile_checkin'],
  },
  {
    key: 'behavior_sdq',
    category: 'student_care',
    minLevel: 'level_2',
    labelTh: 'ระบบดูแลช่วยเหลือ & SDQ สพฐ.',
    labelEn: 'Student Care & SDQ',
    descTh: 'บันทึกพฤติกรรม คะแนนความดี/วินัย และประเมิน SDQ',
    tabIds: ['behavior_sdq'],
  },
  {
    key: 'infirmary',
    category: 'student_care',
    minLevel: 'level_2',
    labelTh: 'ห้องพยาบาล & เวชระเบียน',
    labelEn: 'School Infirmary',
    descTh: 'บันทึกการเข้าห้องพยาบาล จ่ายยา และประวัติแพ้ยา',
    tabIds: ['infirmary'],
  },

  // Category 3: Portfolio & Parent Portal (Level 2)
  {
    key: 'portfolio',
    category: 'finance_portal',
    minLevel: 'level_2',
    labelTh: 'แฟ้มผลงานดิจิทัล (TCAS Portfolio)',
    labelEn: 'Digital Portfolio',
    descTh: 'สะสมเกียรติบัตร โครงงาน และสร้างแฟ้มผลงานนักเรียน',
    tabIds: ['portfolio'],
  },
  {
    key: 'parent_portal',
    category: 'finance_portal',
    minLevel: 'level_2',
    labelTh: 'พอร์ทัลผู้ปกครอง (Parent Portal)',
    labelEn: 'Parent Portal Mode',
    descTh: 'หน้าติดตามเวลาเรียน เกรด การลา และประกาศสำหรับผู้ปกครอง',
    tabIds: [],
    programModes: ['parent_portal'],
  },

  // Category 4: LMS, Central Exams, Analytics, Games & 3D Labs (Level 3)
  {
    key: 'lms_classroom',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'LMS ห้องเรียนออนไลน์เสมือนจริง',
    labelEn: 'Virtual LMS Classroom',
    descTh: 'บทเรียนออนไลน์ คลังสื่อ และแบบทดสอบในชั้นเรียน',
    tabIds: ['lms_classroom'],
    programModes: ['lms_classroom'],
  },
  {
    key: 'central_exam_hub',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'คลังข้อสอบกลางมาตรฐาน 8 สาระ',
    labelEn: 'Central Exam Hub',
    descTh: 'คลังข้อสอบมาตรฐาน O-NET / A-Level ส่งคะแนนเข้า ปพ.5',
    tabIds: ['central_exam_hub'],
  },
  {
    key: 'executive_warning',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'วิเคราะห์ & พยากรณ์กลุ่มเสี่ยงผู้บริหาร',
    labelEn: 'Early Warning Analytics',
    descTh: 'ระบบเฝ้าระวังนักเรียนเสี่ยงออกกลางคันหรือเวลาเรียนไม่ครบ',
    tabIds: ['executive_warning'],
  },
  {
    key: 'subject_labs',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'ห้องแล็บจำลองเสมือนจริง (Subject Labs)',
    labelEn: 'Subject Lab Sim',
    descTh: 'แล็บทดลองวิทย์ คณิต ฟิสิกส์ เคมี ชีวะ แบบโต้ตอบ',
    tabIds: ['subject_labs'],
  },
  {
    key: 'games_3d',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'เกมแข่งขัน 3D & EduArena Arcade',
    labelEn: '3D & EduArena Games',
    descTh: 'เกมตอบคำถาม 3 มิติ และมินิเกม 8 สาระการเรียนรู้',
    tabIds: ['games', 'edu_battle', 'edu_battle_3d'],
  },
  {
    key: 'boss_raid',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'ภารกิจบอสเรดตอบปัญหาแบบทีม',
    labelEn: 'Co-op Boss Raid',
    descTh: 'กิจกรรมร่วมมือพิชิตโจทย์ท้าทายพร้อมระบบปาร์ตี้ห้องเรียน',
    tabIds: ['boss_raid'],
  },
  {
    key: 'study_streak',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'Study Streak & ภารกิจการเรียน',
    labelEn: 'Study Streak Pass',
    descTh: 'ระบบสะสมวินัยการเรียนต่อเนื่อง EXP และของรางวัล',
    tabIds: ['study_streak'],
  },
  {
    key: 'school_farm',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'เมืองอาชีพแสนสนุก (Career Valley & Farm)',
    labelEn: 'Career Valley & Farm',
    descTh: 'เกมจำลองอาชีพ เกษตร ประมง คาเฟ่ และทุนสร้างกิจการจากวินัยการเรียน',
    tabIds: ['school_farm'],
  },
  {
    key: 'hall_of_fame',
    category: 'learning_games',
    minLevel: 'level_3',
    labelTh: 'หอเกียรติยศ 3D (Hall of Fame)',
    labelEn: '3D Hall of Fame',
    descTh: 'จัดแสดงผลงานดีเด่นและเกียรติบัตรนักเรียนแบบ 3 มิติ',
    tabIds: ['hall_of_fame'],
  },

  // Category 5: AI Intelligence Suite (Level 4)
  {
    key: 'ai_diagnostic',
    category: 'ai_suite',
    minLevel: 'level_4',
    isAiModule: true,
    labelTh: 'AI วิเคราะห์จุดอ่อน & เสริมทักษะ',
    labelEn: 'AI Skill Diagnostics',
    descTh: 'วิเคราะห์ช่องว่างการเรียนรู้รายบุคคลและแนะนำแนวทางซ่อมเสริม',
    tabIds: ['ai_diagnostic'],
  },
  {
    key: 'socratic_tutor',
    category: 'ai_suite',
    minLevel: 'level_4',
    isAiModule: true,
    labelTh: 'AI Socratic Tutor (ติวเตอร์ถาม-ตอบ)',
    labelEn: 'AI Socratic Tutor',
    descTh: 'ผู้ช่วยสอนตั้งคำถามนำคิดทีละขั้นไม่บอกคำตอบลัด',
    tabIds: ['socratic_tutor'],
  },
  {
    key: 'realworld_quests',
    category: 'ai_suite',
    minLevel: 'level_4',
    isAiModule: true,
    labelTh: 'AI เควสต์การเรียนรู้จากภาพถ่าย',
    labelEn: 'Snap & Solve Quests',
    descTh: 'ถ่ายภาพโจทย์หรือสิ่งรอบตัวเพื่อถอดความรู้สู่ภารกิจจริง',
    tabIds: ['realworld_quests'],
  },
  {
    key: 'career_quest',
    category: 'ai_suite',
    minLevel: 'level_4',
    isAiModule: true,
    labelTh: 'Career Quest AI (เส้นทางสู่อาชีพในฝัน)',
    labelEn: 'Career Quest AI',
    descTh: 'Vibe Quiz 5 ข้อ การ์ดความพร้อมเทียบเกรดจริง Role-Play และโค้ชอาชีพ',
    tabIds: ['career_quest'],
  },
];

const LEVEL_1_FEATURES: Record<SchoolFeatureFlagKey, boolean> = {
  students: true,
  teachers: true,
  courses: true,
  timetable: true,
  gradebook: true,
  homework: true,
  announcements: true,
  student_id_cards: true,
  school_operations: true,
  attendance: false,
  mobile_checkin: false,
  behavior_sdq: false,
  infirmary: false,
  portfolio: false,
  parent_portal: false,
  lms_classroom: false,
  central_exam_hub: false,
  executive_warning: false,
  subject_labs: false,
  games_3d: false,
  boss_raid: false,
  study_streak: false,
  school_farm: false,
  hall_of_fame: false,
  ai_diagnostic: false,
  socratic_tutor: false,
  realworld_quests: false,
  career_quest: false,
};

const LEVEL_2_FEATURES: Record<SchoolFeatureFlagKey, boolean> = {
  ...LEVEL_1_FEATURES,
  attendance: true,
  mobile_checkin: true,
  behavior_sdq: true,
  infirmary: true,
  portfolio: true,
  parent_portal: true,
};

const LEVEL_3_FEATURES: Record<SchoolFeatureFlagKey, boolean> = {
  ...LEVEL_2_FEATURES,
  lms_classroom: true,
  central_exam_hub: true,
  executive_warning: true,
  subject_labs: true,
  games_3d: true,
  boss_raid: true,
  study_streak: true,
  school_farm: true,
  hall_of_fame: true,
};

const LEVEL_4_FEATURES: Record<SchoolFeatureFlagKey, boolean> = {
  ...LEVEL_3_FEATURES,
  ai_diagnostic: true,
  socratic_tutor: true,
  realworld_quests: true,
  career_quest: true,
};

export const DEFAULT_PACKAGE_CATALOG: PackageLevelConfig[] = [
  {
    id: 'level_1',
    levelNumber: 1,
    nameTh: 'Level 1 · Free Starter',
    nameEn: 'Level 1 · Free Starter',
    audienceTh: 'สำหรับโรงเรียนเริ่มต้นใช้งานฟรี (จำกัด 200 คน)',
    audienceEn: 'Free starter plan for small schools (up to 200 students)',
    descriptionTh: 'ใช้งานฟรีตลอดไป ครบชุดงานทะเบียนนักเรียน ครู ตารางสอน ปพ.5-ปพ.1 การบ้าน บัตรนักเรียน และประกาศ',
    yearlyPriceThb: 0,
    monthlyPriceThb: 0,
    maxStudents: 200,
    isAvailable: true,
    highlightBadgeTh: 'ฟรีเริ่มต้น',
    features: { ...LEVEL_1_FEATURES },
  },
  {
    id: 'level_2',
    levelNumber: 2,
    nameTh: 'Level 2 · Standard Campus',
    nameEn: 'Level 2 · Standard Campus',
    audienceTh: 'สำหรับโรงเรียนที่ต้องการระบบเช็คชื่อ ดูแลช่วยเหลือ & พอร์ทัลผู้ปกครอง',
    audienceEn: 'For growing schools adding care, GPS check-in & parent portal',
    descriptionTh: 'เพิ่มระบบเช็คชื่อ QR/GPS มือถือ ใบลา ห้องพยาบาล SDQ แฟ้มผลงาน และพอร์ทัลผู้ปกครอง',
    yearlyPriceThb: 11900,
    monthlyPriceThb: 1190,
    maxStudents: 1500,
    isAvailable: true,
    features: { ...LEVEL_2_FEATURES },
  },
  {
    id: 'level_3',
    levelNumber: 3,
    nameTh: 'Level 3 · Pro Learning & Arcade',
    nameEn: 'Level 3 · Pro Learning & Arcade',
    audienceTh: 'สำหรับโรงเรียนยุคใหม่เน้น Active Learning & แล็บจำลอง',
    audienceEn: 'For interactive classrooms, LMS, exams & 3D labs',
    descriptionTh: 'เพิ่ม LMS ห้องเรียนออนไลน์ คลังข้อสอบ 8 สาระ พยากรณ์กลุ่มเสี่ยง เกมแข่งขัน 3D และห้องแล็บเสมือนจริง',
    yearlyPriceThb: 19900,
    monthlyPriceThb: 1990,
    maxStudents: 3000,
    isAvailable: true,
    highlightBadgeTh: 'ยอดนิยม',
    features: { ...LEVEL_3_FEATURES },
  },
  {
    id: 'level_4',
    levelNumber: 4,
    nameTh: 'Level 4 · Enterprise AI Complete',
    nameEn: 'Level 4 · Enterprise AI Complete',
    audienceTh: 'สำหรับโรงเรียนชั้นนำครบทุกโมดูล + ชุด AI เต็มรูปแบบ',
    audienceEn: 'All-inclusive campus suite with Career Quest AI & Tutors',
    descriptionTh: 'เปิดใช้ทุกโมดูล 100% พร้อม Career Quest AI, Socratic Tutor, AI Diagnostic และ Snap & Solve เต็มระบบ',
    yearlyPriceThb: 29900,
    monthlyPriceThb: 2990,
    maxStudents: 5000,
    isAvailable: true,
    highlightBadgeTh: 'ครบทุกฟีเจอร์',
    features: { ...LEVEL_4_FEATURES },
  },
];

export function normalizeSchoolTier(tier?: SchoolTier | string | null): PackageLevelId {
  if (tier === 'level_1' || tier === 'small') return 'level_1';
  if (tier === 'level_2' || tier === 'standard') return 'level_2';
  if (tier === 'level_3') return 'level_3';
  if (tier === 'level_4' || tier === 'enterprise') return 'level_4';
  return 'level_1';
}

export function getPackageLevelLabel(
  tier: SchoolTier | string | undefined,
  lang: 'th' | 'en' = 'th',
  catalog: PackageLevelConfig[] = getStoredPackageCatalog()
): string {
  const normalized = normalizeSchoolTier(tier);
  const found = catalog.find((item) => item.id === normalized);
  if (found) return lang === 'th' ? found.nameTh : found.nameEn;
  return normalized.toUpperCase();
}

export function getStoredPackageCatalog(): PackageLevelConfig[] {
  if (typeof window === 'undefined') return DEFAULT_PACKAGE_CATALOG;
  try {
    const raw = window.localStorage.getItem(PACKAGE_CATALOG_STORAGE_KEY);
    if (!raw) return DEFAULT_PACKAGE_CATALOG;
    const parsed = JSON.parse(raw) as PackageLevelConfig[];
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PACKAGE_CATALOG;
    return DEFAULT_PACKAGE_CATALOG.map((def) => {
      const override = parsed.find((p) => p.id === def.id);
      if (!override) return def;
      return {
        ...def,
        ...override,
        features: {
          ...def.features,
          ...(override.features || {}),
        },
      };
    });
  } catch {
    return DEFAULT_PACKAGE_CATALOG;
  }
}

export function cachePackageCatalog(catalog: PackageLevelConfig[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PACKAGE_CATALOG_STORAGE_KEY, JSON.stringify(catalog));
  } catch {
    // ignore storage quota errors
  }
}

export function buildFlagsFromLevel(
  tier: SchoolTier,
  catalog: PackageLevelConfig[] = getStoredPackageCatalog(),
  allowStudentsAi?: boolean,
  autoDeleteSelfiesAfterCheckout: boolean = true,
  selfieRetentionAfterCheckoutMinutes: number = DEFAULT_SELFIE_RETENTION_MINUTES
): SchoolFeatureFlags {
  const levelId = normalizeSchoolTier(tier);
  const pkg = catalog.find((item) => item.id === levelId) || DEFAULT_PACKAGE_CATALOG.find((item) => item.id === levelId)!;
  const anyAiEnabled = AI_FEATURE_FLAG_KEYS.some((k) => Boolean(pkg.features[k]));
  return {
    ...pkg.features,
    tier: levelId,
    allowStudentsAi: allowStudentsAi !== undefined ? allowStudentsAi : anyAiEnabled,
    autoDeleteSelfiesAfterCheckout,
    selfieRetentionAfterCheckoutMinutes: normalizeSelfieRetentionMinutes(selfieRetentionAfterCheckoutMinutes),
    schoolStartTime: DEFAULT_SCHOOL_START_TIME,
    lateCutoffTime: DEFAULT_LATE_CUTOFF_TIME,
    absenceCutoffTime: DEFAULT_ABSENCE_CUTOFF_TIME,
    checkoutStartTime: DEFAULT_CHECKOUT_START_TIME,
    absenceAlertGraceMinutes: DEFAULT_ABSENCE_GRACE_MINUTES,
    autoNotifyParentOnAbsent: true,
    autoNotifyMissingCheckinAfterCutoff: true,
    autoNotifyParentsMissingCheckin: true,
    consecutiveAbsenceAlertDays: DEFAULT_CONSECUTIVE_ABSENCE_DAYS,
    safeCheckoutAlertEnabled: true,
    autoNotifyParentOnCheckout: true,
    checkoutAlertGraceMinutes: DEFAULT_CHECKOUT_GRACE_MINUTES,
    examEligibilityWarningThresholdPercent: DEFAULT_EXAM_WARNING_THRESHOLD_PERCENT,
    autoNotifyExamEligibilityRisk: true,
    parentPickupPassEnabled: true,
    requirePickupPassForEarlyExit: false,
    msRemediationEnabled: true,
    autoNotifyParentOnRemediation: true,
    academicRiskWarningEnabled: true,
    academicRiskMissingAssignmentsThreshold: DEFAULT_ACADEMIC_RISK_MISSING_THRESHOLD,
    academicRiskMinScorePercent: DEFAULT_ACADEMIC_RISK_MIN_SCORE_PERCENT,
    autoNotifyAcademicRisk: true,
    homeroomDigestEnabled: true,
    homeroomDigestTime: DEFAULT_HOMEROOM_DIGEST_TIME,
    autoSendHomeroomDigest: true,
  };
}

const DEFAULT_ATTENDANCE_POLICY_FLAGS = {
  schoolStartTime: DEFAULT_SCHOOL_START_TIME,
  lateCutoffTime: DEFAULT_LATE_CUTOFF_TIME,
  absenceCutoffTime: DEFAULT_ABSENCE_CUTOFF_TIME,
  checkoutStartTime: DEFAULT_CHECKOUT_START_TIME,
  absenceAlertGraceMinutes: DEFAULT_ABSENCE_GRACE_MINUTES,
  autoNotifyParentOnAbsent: true,
  autoNotifyMissingCheckinAfterCutoff: true,
  autoNotifyParentsMissingCheckin: true,
  consecutiveAbsenceAlertDays: DEFAULT_CONSECUTIVE_ABSENCE_DAYS,
  safeCheckoutAlertEnabled: true,
  autoNotifyParentOnCheckout: true,
  checkoutAlertGraceMinutes: DEFAULT_CHECKOUT_GRACE_MINUTES,
  examEligibilityWarningThresholdPercent: DEFAULT_EXAM_WARNING_THRESHOLD_PERCENT,
  autoNotifyExamEligibilityRisk: true,
  parentPickupPassEnabled: true,
  requirePickupPassForEarlyExit: false,
  msRemediationEnabled: true,
  autoNotifyParentOnRemediation: true,
  academicRiskWarningEnabled: true,
  academicRiskMissingAssignmentsThreshold: DEFAULT_ACADEMIC_RISK_MISSING_THRESHOLD,
  academicRiskMinScorePercent: DEFAULT_ACADEMIC_RISK_MIN_SCORE_PERCENT,
  autoNotifyAcademicRisk: true,
  homeroomDigestEnabled: true,
  homeroomDigestTime: DEFAULT_HOMEROOM_DIGEST_TIME,
  autoSendHomeroomDigest: true,
};

export const TIER_PRESETS: Record<SchoolTier, SchoolFeatureFlags> = {
  level_1: { ...LEVEL_1_FEATURES, tier: 'level_1', allowStudentsAi: false, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  level_2: { ...LEVEL_2_FEATURES, tier: 'level_2', allowStudentsAi: false, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  level_3: { ...LEVEL_3_FEATURES, tier: 'level_3', allowStudentsAi: false, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  level_4: { ...LEVEL_4_FEATURES, tier: 'level_4', allowStudentsAi: true, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  small: { ...LEVEL_1_FEATURES, tier: 'level_1', allowStudentsAi: false, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  standard: { ...LEVEL_2_FEATURES, tier: 'level_2', allowStudentsAi: false, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
  enterprise: { ...LEVEL_4_FEATURES, tier: 'level_4', allowStudentsAi: true, autoDeleteSelfiesAfterCheckout: true, selfieRetentionAfterCheckoutMinutes: DEFAULT_SELFIE_RETENTION_MINUTES, ...DEFAULT_ATTENDANCE_POLICY_FLAGS },
};

export const ORGANIZATION_EXCLUDED_FLAGS: Record<OrganizationType, SchoolFeatureFlagKey[]> = {
  school: [],
  training_center: [
    'parent_portal',
    'behavior_sdq',
    'infirmary',
    'school_farm',
    'boss_raid',
  ],
  company: [
    'parent_portal',
    'behavior_sdq',
    'infirmary',
    'subject_labs',
    'games_3d',
    'boss_raid',
    'study_streak',
    'school_farm',
    'hall_of_fame',
    'socratic_tutor',
    'realworld_quests',
    'career_quest',
  ],
  government: [
    'parent_portal',
    'behavior_sdq',
    'infirmary',
    'subject_labs',
    'games_3d',
    'boss_raid',
    'study_streak',
    'school_farm',
    'hall_of_fame',
    'socratic_tutor',
    'realworld_quests',
    'career_quest',
  ],
};

/**
 * Applies an organization-type module preset while strictly respecting the
 * organization's current package tier entitlements (never unlocks higher-tier
 * modules that are not already granted by currentFlags or package catalog).
 */
export function applyOrganizationPresetToFlags(
  organizationType: OrganizationType,
  currentFlags: SchoolFeatureFlags,
  catalog: PackageLevelConfig[] = getStoredPackageCatalog()
): SchoolFeatureFlags {
  const normalizedTier = normalizeSchoolTier(currentFlags.tier);
  const pkg =
    catalog.find((item) => item.id === normalizedTier) ||
    DEFAULT_PACKAGE_CATALOG.find((item) => item.id === normalizedTier) ||
    DEFAULT_PACKAGE_CATALOG[0];

  const excludedSet = new Set<SchoolFeatureFlagKey>(
    ORGANIZATION_EXCLUDED_FLAGS[organizationType] || []
  );

  const nextFlags: SchoolFeatureFlags = {
    ...currentFlags,
    tier: normalizedTier,
    customMenuLabels: normalizeCustomMenuLabels(currentFlags.customMenuLabels),
  };

  for (const desc of FEATURE_FLAG_LABELS) {
    const key = desc.key;
    if (excludedSet.has(key)) {
      nextFlags[key] = false;
    } else {
      // Enable within tier limits (or keep true if already explicitly unlocked by super_admin)
      const allowedInTier = Boolean(pkg.features[key]);
      const alreadyEnabled = Boolean(currentFlags[key]);
      nextFlags[key] = allowedInTier || alreadyEnabled;
    }
  }

  const anyAiEnabled = AI_FEATURE_FLAG_KEYS.some((k) => Boolean(nextFlags[k]));
  nextFlags.allowStudentsAi = anyAiEnabled ? Boolean(currentFlags.allowStudentsAi) : false;

  return nextFlags;
}

export const getSchoolFeatureFlags = (
  schoolId: string,
  fallbackTier: SchoolTier = 'level_1'
): SchoolFeatureFlags => {
  const catalog = getStoredPackageCatalog();
  const baseDefault = buildFlagsFromLevel(fallbackTier, catalog);
  if (typeof window === 'undefined') return baseDefault;
  try {
    const raw = window.localStorage.getItem(`${FEATURE_FLAGS_PREFIX}${schoolId}`);
    if (!raw) return baseDefault;
    const parsed = JSON.parse(raw) as Partial<SchoolFeatureFlags>;
    const normalizedTier = normalizeSchoolTier(parsed.tier || fallbackTier);
    const tierPreset = buildFlagsFromLevel(normalizedTier, catalog);
    const policy = normalizeAttendanceAlertPolicy(parsed);
    return {
      ...tierPreset,
      ...parsed,
      ...policy,
      tier: normalizedTier,
      allowStudentsAi:
        typeof parsed.allowStudentsAi === 'boolean'
          ? parsed.allowStudentsAi
          : tierPreset.allowStudentsAi,
      autoDeleteSelfiesAfterCheckout:
        typeof parsed.autoDeleteSelfiesAfterCheckout === 'boolean'
          ? parsed.autoDeleteSelfiesAfterCheckout
          : tierPreset.autoDeleteSelfiesAfterCheckout,
      selfieRetentionAfterCheckoutMinutes:
        parsed.selfieRetentionAfterCheckoutMinutes !== undefined
          ? normalizeSelfieRetentionMinutes(parsed.selfieRetentionAfterCheckoutMinutes)
          : tierPreset.selfieRetentionAfterCheckoutMinutes,
      gameControls: normalizeGameControls(parsed.gameControls),
      customMenuLabels: normalizeCustomMenuLabels(parsed.customMenuLabels),
    };
  } catch {
    return baseDefault;
  }
};

export const saveSchoolFeatureFlags = (schoolId: string, flags: SchoolFeatureFlags): void => {
  if (typeof window === 'undefined') return;
  try {
    const policy = normalizeAttendanceAlertPolicy(flags);
    const normalized: SchoolFeatureFlags = {
      ...flags,
      ...policy,
      tier: normalizeSchoolTier(flags.tier),
      autoDeleteSelfiesAfterCheckout: flags.autoDeleteSelfiesAfterCheckout !== false,
      selfieRetentionAfterCheckoutMinutes: normalizeSelfieRetentionMinutes(
        flags.selfieRetentionAfterCheckoutMinutes
      ),
      gameControls: normalizeGameControls(flags.gameControls),
      customMenuLabels: normalizeCustomMenuLabels(flags.customMenuLabels),
    };
    window.localStorage.setItem(`${FEATURE_FLAGS_PREFIX}${schoolId}`, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
};

// Tabs that are always accessible to keep navigation and Super Admin controls working
const PROTECTED_SYSTEM_TABS = new Set<string>([
  'dashboard',
  'system_settings',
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
  'school_gps',
  'school_permissions',
  'admin_student_accounts',
  'admin_saas_audit',
  'realtime_daily',
  'executive_monitor',
  'obec_executive_dashboard',
  'pp6_executive_dashboard',
  'report_insights',
  'tuition_billing',
  'hr_payroll',
  'parent_chat',
]);

const EDU_BATTLE_HUB_GAME_IDS: GameControlId[] = [
  'meteor_blaster',
  'concept_match',
  'word_builder',
  'chrono_sort',
  'arena_1v1',
  'battle_royale_3d',
  'live_room',
  'subject_labs',
];

export const isGameEnabledByFeatureFlags = (
  gameId: GameControlId,
  flags?: SchoolFeatureFlags,
  _userRole?: UserRole
): boolean => {
  if (!flags) return true;
  const descriptor = GAME_CONTROL_CATALOG.find((item) => item.id === gameId);
  if (!descriptor) return true;
  if (flags[descriptor.parentFlag] === false) return false;
  if (flags.gameControls && flags.gameControls[gameId] === false) return false;
  return true;
};

export const setGameControlEnabled = (
  flags: SchoolFeatureFlags,
  gameId: GameControlId,
  enabled: boolean,
  allowEnableParentModule: boolean = true
): SchoolFeatureFlags => {
  const descriptor = GAME_CONTROL_CATALOG.find((item) => item.id === gameId);
  const nextGameControls = {
    ...normalizeGameControls(flags.gameControls),
    [gameId]: enabled,
  };
  const nextFlags: SchoolFeatureFlags = {
    ...flags,
    gameControls: nextGameControls,
  };
  if (descriptor && enabled && allowEnableParentModule) {
    nextFlags[descriptor.parentFlag] = true;
  }
  return nextFlags;
};

export const countEnabledGames = (flags?: SchoolFeatureFlags, userRole?: UserRole): number => {
  return GAME_CONTROL_CATALOG.filter((item) =>
    isGameEnabledByFeatureFlags(item.id, flags, userRole)
  ).length;
};

export const isTabEnabledByFeatureFlags = (
  tabId: string,
  flags?: SchoolFeatureFlags,
  userRole?: UserRole
): boolean => {
  if (!flags) return true;
  if (PROTECTED_SYSTEM_TABS.has(tabId)) return true;

  const matched = FEATURE_FLAG_LABELS.find((item) => item.tabIds.includes(tabId));
  if (!matched) return true;

  const isModuleEnabled = flags[matched.key] !== false;
  if (!isModuleEnabled) return false;

  // Enforce individual game toggles for standalone game tabs and EduBattle hub
  if (
    tabId === 'school_farm' ||
    tabId === 'boss_raid' ||
    tabId === 'subject_labs' ||
    tabId === 'study_streak' ||
    tabId === 'hall_of_fame'
  ) {
    if (!isGameEnabledByFeatureFlags(tabId as GameControlId, flags, userRole)) {
      return false;
    }
  }

  if (tabId === 'games' || tabId === 'edu_battle' || tabId === 'edu_battle_3d') {
    const anySubGameEnabled = EDU_BATTLE_HUB_GAME_IDS.some((gid) =>
      isGameEnabledByFeatureFlags(gid, flags, userRole)
    );
    if (!anySubGameEnabled) return false;
  }

  // Enforce School Admin toggle for student AI usage
  if (matched.isAiModule && userRole === 'student' && flags.allowStudentsAi === false) {
    return false;
  }

  return true;
};

export const isProgramModeEnabledByFeatureFlags = (
  mode: AppProgramMode,
  flags?: SchoolFeatureFlags
): boolean => {
  if (!flags) return true;
  if (mode === 'lms_classroom') return flags.lms_classroom !== false;
  if (mode === 'parent_portal') return flags.parent_portal !== false;
  return true;
};

export const getRequiredPackageLevelForTab = (tabId: string): PackageLevelId | null => {
  const matched = FEATURE_FLAG_LABELS.find((item) => item.tabIds.includes(tabId));
  return matched ? matched.minLevel : null;
};

export const countEnabledFeatures = (features: Record<SchoolFeatureFlagKey, boolean>): number => {
  return FEATURE_FLAG_LABELS.reduce((sum, item) => sum + (features[item.key] ? 1 : 0), 0);
};

export function getSchoolStudentQuotaLimit(
  flags?: SchoolFeatureFlags,
  catalog: PackageLevelConfig[] = getStoredPackageCatalog(),
  fallbackTier: SchoolTier = 'level_1'
): { maxStudents: number; levelId: PackageLevelId; levelLabelTh: string } {
  const levelId = normalizeSchoolTier(flags?.tier || fallbackTier);
  const pkg =
    catalog.find((item) => item.id === levelId) ||
    DEFAULT_PACKAGE_CATALOG.find((item) => item.id === levelId) ||
    DEFAULT_PACKAGE_CATALOG[0];
  return {
    maxStudents: Math.max(1, Number(pkg.maxStudents) || 200),
    levelId,
    levelLabelTh: pkg.nameTh,
  };
}

export function checkStudentAdditionQuota(params: {
  currentStudentCount: number;
  addingCount: number;
  maxStudents: number;
  userRole?: UserRole;
}): { allowed: boolean; remaining: number; overflow: number } {
  if (params.userRole === 'super_admin') {
    return {
      allowed: true,
      remaining: Math.max(0, params.maxStudents - params.currentStudentCount),
      overflow: 0,
    };
  }
  const safeCurrent = Math.max(0, params.currentStudentCount);
  const safeAdding = Math.max(0, params.addingCount);
  const nextTotal = safeCurrent + safeAdding;
  const remaining = Math.max(0, params.maxStudents - safeCurrent);
  return {
    allowed: nextTotal <= params.maxStudents,
    remaining,
    overflow: Math.max(0, nextTotal - params.maxStudents),
  };
}

export function getOrgAwarePackageCategoryMeta(
  organizationType?: OrganizationType | string | null,
  lang: 'th' | 'en' = 'th'
): Array<{ id: PackageFeatureCategoryId; label: string; labelTh: string; labelEn: string }> {
  const orgType = normalizeOrganizationType(organizationType);
  const isTh = lang === 'th';

  if (orgType === 'company') {
    const map: Record<PackageFeatureCategoryId, { th: string; en: string }> = {
      academics: { th: 'บุคลากร โครงการ & โครงสร้างบริษัท', en: 'HR Directory, Projects & Ops' },
      student_care: { th: 'ลงเวลาทำงาน ใบลา & สวัสดิการพนักงาน', en: 'Timekeeping, Leave & Wellness' },
      finance_portal: { th: 'แฟ้มผลงาน & พอร์ทัลผู้ประสานงาน', en: 'Portfolio & Coordinator Portal' },
      learning_games: { th: 'ศูนย์อบรม LMS วัดผล & วิเคราะห์ทีม', en: 'Training LMS, Assessments & Analytics' },
      ai_suite: { th: 'ชุดปัญญาประดิษฐ์ (Enterprise AI)', en: 'Enterprise AI Suite' },
    };
    return PACKAGE_CATEGORY_META.map((cat) => ({
      id: cat.id,
      labelTh: map[cat.id].th,
      labelEn: map[cat.id].en,
      label: isTh ? map[cat.id].th : map[cat.id].en,
    }));
  }

  if (orgType === 'government') {
    const map: Record<PackageFeatureCategoryId, { th: string; en: string }> = {
      academics: { th: 'ทะเบียนบุคลากร กอง/ฝ่าย & งานอำนวยการ', en: 'Personnel, Divisions & Operations' },
      student_care: { th: 'ลงเวลาปฏิบัติราชการ ใบลา & สวัสดิการ', en: 'Timekeeping, Leave & Welfare' },
      finance_portal: { th: 'แฟ้มประวัติผลงาน & พอร์ทัลผู้ประสานงาน', en: 'Service Portfolio & Portal' },
      learning_games: { th: 'ศูนย์พัฒนาบุคลากร LMS & ประเมิน KPI', en: 'Staff Development LMS & KPIs' },
      ai_suite: { th: 'ชุดปัญญาประดิษฐ์ภาครัฐ (Gov AI)', en: 'Public Sector AI Suite' },
    };
    return PACKAGE_CATEGORY_META.map((cat) => ({
      id: cat.id,
      labelTh: map[cat.id].th,
      labelEn: map[cat.id].en,
      label: isTh ? map[cat.id].th : map[cat.id].en,
    }));
  }

  if (orgType === 'training_center') {
    const map: Record<PackageFeatureCategoryId, { th: string; en: string }> = {
      academics: { th: 'ทะเบียนผู้เข้าอบรม วิทยากร & หลักสูตร', en: 'Trainees, Instructors & Courses' },
      student_care: { th: 'เช็คชื่อรอบอบรม ใบลา & ดูแลผู้เรียน', en: 'Check-in, Leave & Trainee Care' },
      finance_portal: { th: 'แฟ้มผลงาน เกียรติบัตร & พอร์ทัลผู้ติดต่อ', en: 'Portfolio & Coordinator Portal' },
      learning_games: { th: 'ห้องอบรม LMS คลังข้อสอบ & กิจกรรมจำลอง', en: 'LMS, Exams & Interactive Labs' },
      ai_suite: { th: 'ชุดปัญญาประดิษฐ์ช่วยสอน (Training AI)', en: 'Training AI Suite' },
    };
    return PACKAGE_CATEGORY_META.map((cat) => ({
      id: cat.id,
      labelTh: map[cat.id].th,
      labelEn: map[cat.id].en,
      label: isTh ? map[cat.id].th : map[cat.id].en,
    }));
  }

  return PACKAGE_CATEGORY_META.map((cat) => ({
    ...cat,
    label: isTh ? cat.labelTh : cat.labelEn,
  }));
}

export function getOrgAwareFeatureFlagLabel(
  desc: FeatureFlagDescriptor,
  organizationType?: OrganizationType | string | null,
  lang: 'th' | 'en' = 'th'
): { label: string; labelTh: string; labelEn: string; descTh: string; descEn: string; desc: string } {
  const orgType = normalizeOrganizationType(organizationType);
  const terms = getOrgTerms(orgType, lang);
  const isTh = lang === 'th';

  if (orgType === 'school') {
    return {
      label: isTh ? desc.labelTh : desc.labelEn,
      labelTh: desc.labelTh,
      labelEn: desc.labelEn,
      descTh: desc.descTh,
      descEn: desc.descTh,
      desc: desc.descTh,
    };
  }

  const overrides: Partial<
    Record<
      OrganizationType,
      Partial<Record<SchoolFeatureFlagKey, { labelTh: string; labelEn: string; descTh: string; descEn: string }>>
    >
  > = {
    company: {
      students: {
        labelTh: 'ทะเบียนพนักงาน & แผนก',
        labelEn: 'Employee Directory & Departments',
        descTh: 'จัดเก็บประวัติพนักงาน ตำแหน่งงาน สาขา/แผนก และสถานะการทำงาน',
        descEn: 'Manage employee profiles, roles, branches/departments, and status',
      },
      teachers: {
        labelTh: 'หัวหน้างาน HR & โครงสร้างทีม',
        labelEn: 'Managers, HR & Team Structure',
        descTh: 'บริหารหัวหน้าแผนก ทีม HR ผังสายบังคับบัญชา และเวรรับผิดชอบ',
        descEn: 'Manage department heads, HR staff, org hierarchy, and duty shifts',
      },
      courses: {
        labelTh: 'หลักสูตรอบรมภายใน & โครงการ',
        labelEn: 'Internal Training & Projects',
        descTh: 'จัดการหลักสูตรอบรมพนักงาน โครงการ และกลุ่มผู้รับผิดชอบ',
        descEn: 'Manage employee training courses, projects, and team assignments',
      },
      timetable: {
        labelTh: 'ตารางกะงาน ตารางอบรม & ปฏิทิน',
        labelEn: 'Shift Schedule & Company Calendar',
        descTh: 'จัดตารางกะ/รอบงาน วันหยุดบริษัท และซิงค์ปฏิทิน .ics',
        descEn: 'Manage shifts, corporate holidays, and .ics calendar sync',
      },
      gradebook: {
        labelTh: 'ประเมินผล KPI & สมรรถนะพนักงาน',
        labelEn: 'KPI & Employee Evaluation',
        descTh: 'บันทึกคะแนน KPI ผลประเมินประจำรอบ และแผนพัฒนาบุคลากร (IDP)',
        descEn: 'Record KPI scores, periodic appraisals, and individual development plans',
      },
      homework: {
        labelTh: 'งานมอบหมาย & ติดตามภาระงาน (Tasks)',
        labelEn: 'Assigned Tasks & Deliverables',
        descTh: 'มอบหมายงานให้พนักงาน ตรวจส่งงาน และติดตามงานค้าง',
        descEn: 'Assign tasks to staff, review submissions, and track pending deliverables',
      },
      announcements: {
        labelTh: 'ประกาศบริษัท & หนังสือเวียนรับทราบ',
        labelEn: 'Company Notices & Policy Ack',
        descTh: 'ประกาศข่าวสารองค์กร นโยบาย HR และแบบฟอร์มลงนามรับทราบ',
        descEn: 'Broadcast company announcements, HR notices, and acknowledgement forms',
      },
      student_id_cards: {
        labelTh: 'บัตรพนักงานดิจิทัล & QR',
        labelEn: 'Digital Employee Badge & QR',
        descTh: 'บัตรประจำตัวพนักงานดิจิทัลพร้อม QR Code สำหรับสแกนเข้างาน',
        descEn: 'Digital employee ID badge with personal QR code for check-in',
      },
      school_operations: {
        labelTh: 'คลังเอกสาร พัสดุ-ครุภัณฑ์ & รับสมัครงาน',
        labelEn: 'Docs, Company Assets & Recruitment',
        descTh: 'ทะเบียนเอกสาร คลังครุภัณฑ์บริษัท และรับสมัครพนักงานใหม่เข้าระบบ',
        descEn: 'Document center, company asset registry, and new hire onboarding',
      },
      attendance: {
        labelTh: 'สแกนลงเวลาหน้าประตู / Kiosk (QR/RFID)',
        labelEn: 'Office Gate & Kiosk Timekeeping',
        descTh: 'สแกนเข้า-ออกงาน รายงานมาสาย และจุดลงเวลา Kiosk ประจำสาขา',
        descEn: 'Branch gate/kiosk clock-in, lateness tracking, and daily time logs',
      },
      mobile_checkin: {
        labelTh: 'ลงเวลาทำงานมือถือ GPS & ยื่นใบลา',
        labelEn: 'Mobile GPS Clock-in & E-Leave',
        descTh: 'ลงเวลาเข้า-ออกงานด้วย GPS/เซลฟี่ และยื่น-อนุมัติใบลาออนไลน์',
        descEn: 'Mobile GPS/selfie attendance check-in and online leave approvals',
      },
      behavior_sdq: {
        labelTh: 'บันทึกวินัยองค์กร & พฤติกรรมพนักงาน',
        labelEn: 'Workplace Conduct & Review',
        descTh: 'บันทึกความดี พฤติกรรมการทำงาน และคะแนนวินัยประจำแผนก',
        descEn: 'Record commendations, workplace conduct, and department discipline logs',
      },
      infirmary: {
        labelTh: 'ห้องพยาบาล & สวัสดิการพนักงาน',
        labelEn: 'First Aid & Staff Wellness',
        descTh: 'บันทึกการใช้ห้องพยาบาล ปฐมพยาบาลเบื้องต้น และข้อมูลแพ้ยาพนักงาน',
        descEn: 'First aid visit logs, medical dispensing, and allergy records for staff',
      },
      portfolio: {
        labelTh: 'แฟ้มผลงาน & ใบรับรองทักษะพนักงาน',
        labelEn: 'Staff Portfolio & Skill Certificates',
        descTh: 'สะสมเกียรติบัตร ผลงานโครงการ และประวัติการผ่านอบรมของพนักงาน',
        descEn: 'Collect project achievements, certificates, and training milestones',
      },
      parent_portal: {
        labelTh: 'พอร์ทัลผู้ติดต่อประสานงาน / ผู้ดูแลภายนอก',
        labelEn: 'External Coordinator Portal',
        descTh: 'หน้าติดตามสถานะ เอกสารอนุมัติ และประกาศสำหรับผู้ติดต่อประสานงาน',
        descEn: 'Portal for emergency or external contacts to view notices and status',
      },
      lms_classroom: {
        labelTh: 'ศูนย์อบรมพนักงานออนไลน์ (LMS)',
        labelEn: 'Corporate Training LMS',
        descTh: 'หลักสูตรอบรม Onboarding คลังสื่อ และบทเรียนพัฒนาทักษะทีม',
        descEn: 'Onboarding courses, knowledge base, and skill training modules',
      },
      central_exam_hub: {
        labelTh: 'คลังแบบทดสอบวัดความรู้พนักงาน',
        labelEn: 'Staff Assessment Hub',
        descTh: 'แบบทดสอบมาตรฐานสายงาน ข้อสอบประเมินผล และส่งคะแนนเข้า KPI',
        descEn: 'Standardized skill assessments and competency exams synced to KPIs',
      },
      executive_warning: {
        labelTh: 'วิเคราะห์ความเสี่ยงขาด-ลางานผู้บริหาร (EWS)',
        labelEn: 'Workforce Risk Analytics (EWS)',
        descTh: 'เฝ้าระวังพนักงานขาดงานสะสม การลาบ่อย หรือภาระงานค้างส่ง',
        descEn: 'Monitor excessive absence patterns, leave trends, and overdue tasks',
      },
      subject_labs: {
        labelTh: 'ห้องปฏิบัติการทักษะจำลอง',
        labelEn: 'Interactive Skill Labs',
        descTh: 'ชุดฝึกจำลองสถานการณ์ด้านเทคนิค โค้ด และทักษะเฉพาะทาง',
        descEn: 'Hands-on simulation labs for technical, coding, and domain skills',
      },
      games_3d: {
        labelTh: 'กิจกรรมฝึกทักษะ Gamification (3D)',
        labelEn: '3D Skill Challenge Arcade',
        descTh: 'กิจกรรมตอบคำถามแข่งขันแบบทีมเพื่อเสริมสร้างการมีส่วนร่วมในการอบรม',
        descEn: 'Interactive 3D knowledge challenges for engaging team training',
      },
      boss_raid: {
        labelTh: 'ภารกิจท้าทายทีม (Co-op Challenge)',
        labelEn: 'Team Co-op Challenge',
        descTh: 'กิจกรรมตอบคำถามร่วมมือกันทั้งแผนกเพื่อพิชิตเป้าหมายทีม',
        descEn: 'Department team-building quiz raid to achieve shared targets',
      },
      study_streak: {
        labelTh: 'วินัยการอบรม & สะสมแต้มพัฒนาตนเอง',
        labelEn: 'Learning Streak & Points',
        descTh: 'ติดตามความต่อเนื่องในการพัฒนาทักษะและสะสมคะแนนประจำเดือน',
        descEn: 'Track continuous skill learning streaks and monthly engagement points',
      },
      school_farm: {
        labelTh: 'จำลองระบบนิเวศองค์กร & ธุรกิจ',
        labelEn: 'Business & Eco Simulation',
        descTh: 'กิจกรรมจำลองการบริหารทรัพยากรและบทบาทการทำงานในองค์กร',
        descEn: 'Interactive resource management and organizational role simulation',
      },
      hall_of_fame: {
        labelTh: 'หอเกียรติยศพนักงานดีเด่น (3D)',
        labelEn: 'Employee Hall of Fame (3D)',
        descTh: 'จัดแสดงผลงานดีเด่น รางวัล และใบรับรองความสำเร็จของพนักงาน',
        descEn: '3D showcase of top employee achievements, awards, and certifications',
      },
      ai_diagnostic: {
        labelTh: 'AI วิเคราะห์จุดแข็ง-จุดพัฒนาพนักงาน',
        labelEn: 'AI Skill Gap Diagnostics',
        descTh: 'วิเคราะห์ช่องว่างทักษะรายบุคคลและแนะนำหลักสูตร Reskill/Upskill',
        descEn: 'Diagnose individual skill gaps and recommend tailored upskilling paths',
      },
      socratic_tutor: {
        labelTh: 'AI ที่ปรึกษาการเรียนรู้พนักงาน',
        labelEn: 'AI Learning Mentor',
        descTh: 'ผู้ช่วย AI แนะนำการเรียนรู้และถาม-ตอบเชิงลึกสำหรับการอบรมองค์กร',
        descEn: 'Guided AI mentor supporting interactive reflection during training',
      },
      realworld_quests: {
        labelTh: 'AI ภารกิจปฏิบัติงานจริงจากภาพถ่าย',
        labelEn: 'Field Verification Quests AI',
        descTh: 'ถ่ายภาพหน้างานหรืออุปกรณ์เพื่อตรวจสอบความถูกต้องและสรุปงาน',
        descEn: 'Analyze field or equipment photos into verified operational tasks',
      },
      career_quest: {
        labelTh: 'เข็มทิศสายอาชีพ & เส้นทางเติบโตองค์กร',
        labelEn: 'Career & Competency Path AI',
        descTh: 'ประเมินความพร้อมสายอาชีพ เทียบสมรรถนะจริง และวางแผนเติบโตในองค์กร',
        descEn: 'Assess competency readiness and plan internal career progression',
      },
    },
    government: {
      students: {
        labelTh: 'ทะเบียนเจ้าหน้าที่ & กอง/ฝ่าย',
        labelEn: 'Personnel & Division Registry',
        descTh: 'จัดเก็บประวัติข้าราชการ/เจ้าหน้าที่ ตำแหน่ง สังกัดสำนัก/กอง และสถานะ',
        descEn: 'Manage officials, staff profiles, bureau/division hierarchy, and status',
      },
      teachers: {
        labelTh: 'หัวหน้าส่วนงาน / ผอ.กอง & เวรปฏิบัติการ',
        labelEn: 'Division Heads & Duty Roster',
        descTh: 'บริหารหัวหน้าส่วนงาน สายบังคับบัญชา และตารางเวรปฏิบัติราชการ',
        descEn: 'Manage bureau/section heads, org chart, and official duty schedules',
      },
      courses: {
        labelTh: 'โครงการ & หลักสูตรพัฒนาบุคลากร',
        labelEn: 'Agency Programs & Training',
        descTh: 'จัดการแผนงาน โครงการอบรม และกลุ่มผู้รับผิดชอบในหน่วยงาน',
        descEn: 'Manage agency programs, training curricula, and unit assignments',
      },
      timetable: {
        labelTh: 'ตารางปฏิบัติราชการ & ปฏิทินวันหยุด',
        labelEn: 'Duty Schedule & Official Calendar',
        descTh: 'จัดตารางปฏิบัติราชการ ตารางเวร วันหยุดราชการ และซิงค์ .ics',
        descEn: 'Organize duty shifts, public holidays, and .ics calendar sync',
      },
      gradebook: {
        labelTh: 'ประเมินผลการปฏิบัติงาน & สมรรถนะ (KPI)',
        labelEn: 'Performance & Competency Review',
        descTh: 'บันทึกคะแนนประเมินผลปฏิบัติงาน รายงานสรุป และแผนพัฒนาบุคลากร',
        descEn: 'Record official performance scores, evaluations, and development plans',
      },
      homework: {
        labelTh: 'ภาระงานมอบหมาย & ติดตามผลปฏิบัติงาน',
        labelEn: 'Official Task Tracking',
        descTh: 'มอบหมายภาระงาน ตรวจรับรายงาน และติดตามงานค้างส่งรายกอง/ฝ่าย',
        descEn: 'Assign tasks, verify official submissions, and track pending actions',
      },
      announcements: {
        labelTh: 'ประกาศหน่วยงาน & หนังสือเวียนราชการ',
        labelEn: 'Agency Circulars & Notices',
        descTh: 'เผยแพร่หนังสือเวียน ประกาศคำสั่ง และแบบฟอร์มตอบรับการรับทราบ',
        descEn: 'Publish official circulars, announcements, and acknowledgement forms',
      },
      student_id_cards: {
        labelTh: 'บัตรประจำตัวเจ้าหน้าที่ดิจิทัล & QR',
        labelEn: 'Digital Personnel ID & QR',
        descTh: 'บัตรประจำตัวเจ้าหน้าที่ดิจิทัลพร้อม QR Code ยืนยันตัวตนและสแกนลงเวลา',
        descEn: 'Digital personnel ID badge with QR code for verification and check-in',
      },
      school_operations: {
        labelTh: 'คลังเอกสาร ทะเบียนครุภัณฑ์ & รับสมัครบุคลากร',
        labelEn: 'Archive, Public Assets & Recruitment',
        descTh: 'ระบบห้องสมุด/เอกสาร ทะเบียนครุภัณฑ์หน่วยงาน และรับสมัครบุคลากรใหม่',
        descEn: 'Document archive, public asset registry, and personnel recruitment',
      },
      attendance: {
        labelTh: 'สแกนลงเวลาปฏิบัติราชการ (QR/RFID)',
        labelEn: 'Official Gate Timekeeping (QR/RFID)',
        descTh: 'สแกนเข้า-ออกสำนักงาน รายงานมาสาย และจุดสแกนกลุ่มหน้างาน',
        descEn: 'Office gate check-in/out, tardiness summary, and group scanning',
      },
      mobile_checkin: {
        labelTh: 'ลงเวลาปฏิบัติงานมือถือ GPS & ยื่นใบลา',
        labelEn: 'Mobile GPS Duty Check-in & E-Leave',
        descTh: 'ลงเวลาปฏิบัติงานใน/นอกสถานที่ด้วย GPS และอนุมัติใบลาออนไลน์',
        descEn: 'Mobile GPS on-site/field check-in and digital leave approval',
      },
      behavior_sdq: {
        labelTh: 'วินัยบุคลากร & พฤติกรรมการปฏิบัติงาน',
        labelEn: 'Personnel Conduct & Discipline',
        descTh: 'บันทึกคุณความดี วินัยบุคลากร และแบบประเมินพฤติกรรมการปฏิบัติงาน',
        descEn: 'Log commendations, conduct reviews, and discipline records',
      },
      infirmary: {
        labelTh: 'ห้องพยาบาล & สวัสดิการบุคลากร',
        labelEn: 'First Aid & Staff Welfare',
        descTh: 'บันทึกการรับบริการห้องพยาบาล ประวัติแพ้ยา และสวัสดิการสุขภาพบุคลากร',
        descEn: 'Medical room logs, allergy records, and personnel health welfare',
      },
      portfolio: {
        labelTh: 'แฟ้มประวัติผลงาน & วุฒิบัตรบุคลากร',
        labelEn: 'Service Portfolio & Certificates',
        descTh: 'รวบรวมผลงานดีเด่น วุฒิบัตรอบรม และประวัติการปฏิบัติงานของเจ้าหน้าที่',
        descEn: 'Collect awards, training certificates, and service records',
      },
      parent_portal: {
        labelTh: 'พอร์ทัลผู้ประสานงานภายนอก / หน่วยงานเครือข่าย',
        labelEn: 'External Coordinator Portal',
        descTh: 'ช่องทางติดตามประกาศ หนังสือเวียน และประสานงานสำหรับผู้ติดต่อภายนอก',
        descEn: 'Portal for external coordinators tracking notices and coordination',
      },
      lms_classroom: {
        labelTh: 'ศูนย์พัฒนาบุคลากรออนไลน์ (LMS)',
        labelEn: 'Personnel Development LMS',
        descTh: 'หลักสูตรอบรมระเบียบราชการ หลักสูตรพัฒนาทักษะ และคลังสื่อความรู้',
        descEn: 'Public-sector compliance training, courses, and digital media library',
      },
      central_exam_hub: {
        labelTh: 'คลังข้อสอบวัดความรู้บุคลากร',
        labelEn: 'Staff Knowledge Assessment Hub',
        descTh: 'คลังแบบทดสอบความรู้กฎระเบียบ มาตรฐานงาน และส่งคะแนนเข้าประเมินผล',
        descEn: 'Regulatory and competency tests synced directly to staff evaluations',
      },
      executive_warning: {
        labelTh: 'วิเคราะห์ความเสี่ยงขาด-ลาปฏิบัติงานผู้บริหาร (EWS)',
        labelEn: 'Personnel Risk Monitor (EWS)',
        descTh: 'ติดตามเจ้าหน้าที่ที่มีสถิติขาด-ลาผิดปกติ หรือภาระงานค้างส่ง',
        descEn: 'Monitor unusual absence patterns, leave trends, and overdue duties',
      },
      subject_labs: {
        labelTh: 'ห้องปฏิบัติการทักษะจำลอง',
        labelEn: 'Interactive Skill Labs',
        descTh: 'แบบจำลองฝึกทักษะดิจิทัล เทคโนโลยี และงานบริการประชาชน',
        descEn: 'Interactive skill simulations for digital tools and public service',
      },
      games_3d: {
        labelTh: 'กิจกรรมจำลองพัฒนาทักษะ (3D)',
        labelEn: '3D Skill Simulation Hub',
        descTh: 'กิจกรรมฝึกทักษะแบบโต้ตอบเพื่อเพิ่มการมีส่วนร่วมในการพัฒนาบุคลากร',
        descEn: 'Interactive 3D challenges boosting engagement during staff training',
      },
      boss_raid: {
        labelTh: 'ภารกิจท้าทายทีมกอง/ฝ่าย (Co-op)',
        labelEn: 'Division Co-op Challenge',
        descTh: 'กิจกรรมตอบปัญหาความรู้ระเบียบงานร่วมกันเป็นทีมระหว่างกอง/ฝ่าย',
        descEn: 'Collaborative team quiz challenges across agency divisions',
      },
      study_streak: {
        labelTh: 'วินัยการอบรม & สะสมชั่วโมงพัฒนา',
        labelEn: 'Training Streak & Credit Pass',
        descTh: 'ติดตามการเรียนรู้อย่างต่อเนื่องและสะสมชั่วโมงพัฒนาบุคลากร',
        descEn: 'Track continuous learning streaks and development credit hours',
      },
      school_farm: {
        labelTh: 'จำลองระบบนิเวศชุมชน & องค์กร',
        labelEn: 'Community & Agency Eco Sim',
        descTh: 'แบบจำลองบริหารทรัพยากรชุมชนและการทำงานร่วมกันของหน่วยงาน',
        descEn: 'Interactive community resource and public service simulation',
      },
      hall_of_fame: {
        labelTh: 'หอเกียรติยศบุคลากรดีเด่น (3D)',
        labelEn: 'Personnel Hall of Fame (3D)',
        descTh: 'จัดแสดงรางวัลคนดีศรีหน่วยงาน เกียรติบัตร และผลงานเด่นแบบ 3 มิติ',
        descEn: '3D showcase of exemplary officials, awards, and public achievements',
      },
      ai_diagnostic: {
        labelTh: 'AI วิเคราะห์จุดแข็ง-จุดพัฒนาบุคลากร',
        labelEn: 'AI Competency Diagnostics',
        descTh: 'วิเคราะห์สมรรถนะรายบุคคลและแนะนำหลักสูตรพัฒนาบุคลากรที่เหมาะสม',
        descEn: 'Analyze individual skill profiles and suggest targeted training courses',
      },
      socratic_tutor: {
        labelTh: 'AI ที่ปรึกษาการเรียนรู้บุคลากร',
        labelEn: 'AI Personnel Learning Mentor',
        descTh: 'ผู้ช่วย AI ตอบคำถามและชวนคิดเชิงวิเคราะห์สำหรับหลักสูตรพัฒนาบุคลากร',
        descEn: 'AI mentor guiding critical thinking during civil service training',
      },
      realworld_quests: {
        labelTh: 'AI ภารกิจลงพื้นที่จากภาพถ่าย',
        labelEn: 'Field Inspection Quests AI',
        descTh: 'ถ่ายภาพหน้างานภาคสนามเพื่อวิเคราะห์และบันทึกเป็นภารกิจปฏิบัติงาน',
        descEn: 'Turn field inspection photos into structured operational tasks',
      },
      career_quest: {
        labelTh: 'เข็มทิศสายอาชีพ & ความก้าวหน้าบุคลากร',
        labelEn: 'Public Career Path AI',
        descTh: 'วางแผนความก้าวหน้าในสายงานราชการและประเมินความพร้อมตามสมรรถนะ',
        descEn: 'Map career progression milestones and competency readiness',
      },
    },
    training_center: {
      students: {
        labelTh: 'ทะเบียนผู้เข้าอบรม / ผู้เรียน',
        labelEn: 'Trainee Directory',
        descTh: 'จัดเก็บประวัติผู้เข้าอบรม รุ่น/คอร์ส สถานะการเรียน และข้อมูลติดต่อ',
        descEn: 'Manage trainee profiles, cohort memberships, status, and contact info',
      },
      teachers: {
        labelTh: 'วิทยากร / ติวเตอร์ & โครงสร้างสอน',
        labelEn: 'Instructors & Academic Team',
        descTh: 'ทะเบียนวิทยากร ติวเตอร์ ตารางภาระสอน และข้อมูลประสานงาน',
        descEn: 'Manage instructors, tutors, teaching schedules, and assignments',
      },
      courses: {
        labelTh: 'หลักสูตรอบรม & รอบคอร์ส',
        labelEn: 'Training Courses & Batches',
        descTh: 'จัดการหลักสูตรอบรม เนื้อหาคอร์ส และการลงทะเบียนรุ่นผู้เรียน',
        descEn: 'Manage training curricula, syllabus units, and batch enrollment',
      },
      timetable: {
        labelTh: 'ตารางอบรม ตารางสอน & ปฏิทิน',
        labelEn: 'Session Schedule & Calendar',
        descTh: 'จัดตารางรอบอบรม ห้องสอน วันหยุด และซิงค์ปฏิทิน .ics',
        descEn: 'Schedule training sessions, rooms, holidays, and .ics calendar sync',
      },
      gradebook: {
        labelTh: 'บันทึกผลทดสอบ & ออกเกียรติบัตร',
        labelEn: 'Assessments & Certificates',
        descTh: 'กรอกคะแนนสอบก่อน-หลังอบรม ประเมินผล และสมุดพัฒนาทักษะผู้เรียน',
        descEn: 'Record pre/post-test scores, grades, and trainee skill records',
      },
      homework: {
        labelTh: 'แบบฝึกหัด & งานมอบหมายคอร์ส',
        labelEn: 'Practice & Assignments',
        descTh: 'สั่งแบบฝึกหัดทบทวน ตรวจงานออนไลน์ และติดตามงานค้างส่ง',
        descEn: 'Assign course exercises, grade submissions, and track completion',
      },
      announcements: {
        labelTh: 'ประกาศสถาบัน & แบบฟอร์มตอบรับ',
        labelEn: 'Institute Notices & Consent',
        descTh: 'ประกาศตารางสอบ ตารางอบรม และแบบฟอร์มยินยอมผู้เข้าอบรม',
        descEn: 'Broadcast course notices, exam schedules, and enrollment consent forms',
      },
      student_id_cards: {
        labelTh: 'บัตรผู้เข้าอบรมดิจิทัล & QR',
        labelEn: 'Digital Trainee Card & QR',
        descTh: 'บัตรประจำตัวผู้เข้าอบรมพร้อม QR Code สำหรับเช็คชื่อเข้าห้องอบรม',
        descEn: 'Digital trainee ID badge with QR code for session check-in',
      },
      school_operations: {
        labelTh: 'คลังสื่อ พัสดุ & รับสมัครผู้เข้าอบรม',
        labelEn: 'Media, Assets & Enrollment',
        descTh: 'ยืม-คืนสื่อการสอน ครุภัณฑ์สถาบัน และรับสมัครผู้เข้าอบรมใหม่',
        descEn: 'Manage learning kits, institute equipment, and new trainee admissions',
      },
      attendance: {
        labelTh: 'สแกนเช็คชื่อเข้าสถาบัน (QR/RFID)',
        labelEn: 'Center Gate QR Check-in',
        descTh: 'สแกนเข้า-ออกรอบอบรม รายงานมาสาย และจุดสแกนประจำห้อง',
        descEn: 'Scan session entry/exit, track tardiness, and kiosk check-in',
      },
      mobile_checkin: {
        labelTh: 'เช็คชื่อมือถือ GPS & ยื่นใบลาอบรม',
        labelEn: 'Mobile GPS Check-in & Leave',
        descTh: 'เช็คชื่อเข้าเรียนรายรอบด้วย GPS/QR และแจ้งลา/ขอชดเชยชั่วโมง',
        descEn: 'Check in to sessions via mobile GPS/QR and submit absence requests',
      },
      behavior_sdq: {
        labelTh: 'ติดตามความก้าวหน้า & พฤติกรรมการเรียน',
        labelEn: 'Learner Engagement & Conduct',
        descTh: 'บันทึกพฤติกรรมการเข้าอบรม จุดเด่นจุดพัฒนา และคำแนะนำจากวิทยากร',
        descEn: 'Track learner engagement, strengths, and instructor feedback notes',
      },
      infirmary: {
        labelTh: 'ห้องปฐมพยาบาล & สวัสดิการผู้เข้าอบรม',
        labelEn: 'First Aid & Trainee Welfare',
        descTh: 'บันทึกการปฐมพยาบาลเบื้องต้น จ่ายยา และประวัติแพ้ยาของผู้เข้าอบรม',
        descEn: 'Log first aid visits, medication, and trainee allergy alerts',
      },
      portfolio: {
        labelTh: 'แฟ้มผลงาน & เกียรติบัตรอบรม',
        labelEn: 'Trainee Portfolio & Certificates',
        descTh: 'สะสมเกียรติบัตรผ่านหลักสูตร โครงงาน และผลงานระหว่างการอบรม',
        descEn: 'Collect training certificates, capstones, and course portfolios',
      },
      parent_portal: {
        labelTh: 'พอร์ทัลผู้ประสานงาน / ผู้ปกครองผู้เรียน',
        labelEn: 'Coordinator / Parent Portal',
        descTh: 'หน้าติดตามเวลาเข้าอบรม ผลคะแนนทดสอบ และค่าอบรมสำหรับผู้ติดต่อ',
        descEn: 'Portal for sponsors or parents tracking attendance, scores, and fees',
      },
      lms_classroom: {
        labelTh: 'ห้องอบรมออนไลน์เสมือนจริง (LMS)',
        labelEn: 'Online Training Room (LMS)',
        descTh: 'วิดีโอบทเรียน คลังเอกสารประกอบ และแบบทดสอบทบทวนประจำคอร์ส',
        descEn: 'Course video lessons, resource handouts, and module quizzes',
      },
      central_exam_hub: {
        labelTh: 'คลังข้อสอบ & แบบทดสอบมาตรฐานกลาง',
        labelEn: 'Central Assessment Hub',
        descTh: 'คลังข้อสอบ Pre-test / Post-test และฝึกทำข้อสอบจับเวลาพร้อมเฉลย',
        descEn: 'Pre/post-test question banks and timed mock exams with solutions',
      },
      executive_warning: {
        labelTh: 'วิเคราะห์ผู้เข้าอบรมกลุ่มเสี่ยง (EWS)',
        labelEn: 'Trainee Risk Analytics (EWS)',
        descTh: 'ติดตามผู้เข้าอบรมที่ขาดรอบสอนบ่อย หรือคะแนนต่ำกว่าเกณฑ์ผ่านหลักสูตร',
        descEn: 'Alert on trainees missing sessions or scoring below passing threshold',
      },
      subject_labs: {
        labelTh: 'ห้องแล็บจำลองฝึกทักษะ (Skill Labs)',
        labelEn: 'Interactive Skill Labs',
        descTh: 'ห้องฝึกปฏิบัติจำลองวิทยาศาสตร์ โค้ด และทักษะภาษาแบบโต้ตอบ',
        descEn: 'Hands-on simulation labs for STEM, coding, and language practice',
      },
      games_3d: {
        labelTh: 'เกมแข่งขันทบทวนความรู้ 3D & Arcade',
        labelEn: '3D Review & Arcade Games',
        descTh: 'เกมตอบคำถามทบทวนบทเรียน 3 มิติ และมินิเกมแข่งขันระหว่างรอบ',
        descEn: '3D interactive review challenges and live quiz competitions',
      },
      boss_raid: {
        labelTh: 'ภารกิจท้าทายคอร์สแบบทีม (Co-op Raid)',
        labelEn: 'Cohort Co-op Challenge',
        descTh: 'ภารกิจรวมพลังทั้งคลาสตอบคำถามพิชิตโจทย์ใหญ่ประจำสัปดาห์',
        descEn: 'Collaborative class challenge to conquer weekly review bosses',
      },
      study_streak: {
        labelTh: 'Study Streak & วินัยการฝึกฝน',
        labelEn: 'Study Streak & Practice Pass',
        descTh: 'สะสมสถิติการทบทวนต่อเนื่อง EXP และรางวัลแรงจูงใจผู้เข้าอบรม',
        descEn: 'Reward consistent daily practice streaks and learning milestones',
      },
      school_farm: {
        labelTh: 'เมืองจำลองอาชีพ & บริหารกิจการ',
        labelEn: 'Career Valley & Simulation',
        descTh: 'กิจกรรมจำลองการวางแผนอาชีพและธุรกิจจากแต้มความสำเร็จในการอบรม',
        descEn: 'Business and career simulation powered by training progress',
      },
      hall_of_fame: {
        labelTh: 'หอเกียรติยศผู้เข้าอบรมดีเด่น (3D)',
        labelEn: 'Trainee Hall of Fame (3D)',
        descTh: 'จัดแสดงผู้ทำคะแนนสูงสุดและเกียรติบัตรจบหลักสูตรแบบ 3 มิติ',
        descEn: '3D gallery celebrating top trainees and course graduates',
      },
      ai_diagnostic: {
        labelTh: 'AI วิเคราะห์จุดอ่อน & แนะนำติวเสริม',
        labelEn: 'AI Skill Gap Diagnostics',
        descTh: 'วิเคราะห์หัวข้อที่ผู้เข้าอบรมยังไม่แม่นและจัดชุดฝึกซ่อมเสริมให้ตรงจุด',
        descEn: 'Pinpoint weak concepts and generate targeted remedial drills',
      },
      socratic_tutor: {
        labelTh: 'AI ติวเตอร์ถาม-ตอบ (Socratic Tutor)',
        labelEn: 'AI Socratic Tutor',
        descTh: 'ติวเตอร์ AI ช่วยอธิบายและตั้งคำถามนำคิดทีละขั้นระหว่างฝึกทบทวน',
        descEn: 'Step-by-step AI tutor guiding learners without spoiling answers',
      },
      realworld_quests: {
        labelTh: 'AI ถอดโจทย์ฝึกจากภาพถ่าย',
        labelEn: 'Snap & Solve Practice AI',
        descTh: 'ถ่ายภาพโจทย์หรือแบบฝึกหัดเพื่อสร้างคำแนะนำและเควสต์ทบทวนทันที',
        descEn: 'Snap practice sheets or real-world prompts into guided exercises',
      },
      career_quest: {
        labelTh: 'Career Quest AI (แนะแนวสายอาชีพ & ทักษะ)',
        labelEn: 'Career Quest AI',
        descTh: 'ประเมินทักษะเทียบสายอาชีพในตลาดและวางแผนคอร์สเรียนต่อยอด',
        descEn: 'Match learner strengths to career paths and recommended courses',
      },
    },
  };

  const specific = overrides[orgType]?.[desc.key];
  if (specific) {
    return {
      label: isTh ? specific.labelTh : specific.labelEn,
      labelTh: specific.labelTh,
      labelEn: specific.labelEn,
      descTh: specific.descTh,
      descEn: specific.descEn,
      desc: isTh ? specific.descTh : specific.descEn,
    };
  }

  return {
    label: isTh ? desc.labelTh : desc.labelEn,
    labelTh: desc.labelTh,
    labelEn: desc.labelEn,
    descTh: desc.descTh.replace(/นักเรียน/g, terms.member),
    descEn: desc.descTh,
    desc: desc.descTh.replace(/นักเรียน/g, terms.member),
  };
}

export function getOrgAwarePackageLevelMeta(
  pkg: PackageLevelConfig,
  organizationType?: OrganizationType | string | null,
  lang: 'th' | 'en' = 'th'
): { name: string; audience: string; description: string; quotaUnit: string } {
  const orgType = normalizeOrganizationType(organizationType);
  const isTh = lang === 'th';
  const terms = getOrgTerms(orgType, lang);

  if (orgType === 'school') {
    return {
      name: isTh ? pkg.nameTh : pkg.nameEn,
      audience: isTh ? pkg.audienceTh : pkg.audienceEn,
      description: pkg.descriptionTh,
      quotaUnit: isTh ? 'คน' : 'students',
    };
  }

  const levelCopy: Record<
    Exclude<OrganizationType, 'school'>,
    Record<PackageLevelId, { nameTh: string; nameEn: string; audienceTh: string; audienceEn: string; descriptionTh: string }>
  > = {
    company: {
      level_1: {
        nameTh: 'Level 1 · Starter Org (ฟรี)',
        nameEn: 'Level 1 · Starter Org',
        audienceTh: `สำหรับบริษัท / SME เริ่มต้นใช้งานฟรี (จำกัด ${pkg.maxStudents.toLocaleString()} ${terms.member})`,
        audienceEn: `Free starter plan for companies & SMEs (up to ${pkg.maxStudents.toLocaleString()} employees)`,
        descriptionTh: 'ครบชุดทะเบียนพนักงาน แผนก/สาขา หลักสูตรอบรม กะงาน ประเมิน KPI งานมอบหมาย บัตรพนักงาน และประกาศบริษัท',
      },
      level_2: {
        nameTh: 'Level 2 · Workforce & GPS',
        nameEn: 'Level 2 · Workforce & GPS',
        audienceTh: 'สำหรับองค์กรที่ต้องการลงเวลา GPS/QR ใบลาออนไลน์ สวัสดิการ และแฟ้มผลงาน',
        audienceEn: 'For teams needing GPS/QR clock-in, e-leave, wellness, and skill portfolios',
        descriptionTh: 'เพิ่มลงเวลาทำงานมือถือ GPS/Kiosk ยื่น-อนุมัติใบลา ห้องพยาบาล สวัสดิการ แฟ้มผลงาน และพอร์ทัลผู้ติดต่อ',
      },
      level_3: {
        nameTh: 'Level 3 · Pro HR & Training LMS',
        nameEn: 'Level 3 · Pro HR & Training LMS',
        audienceTh: 'สำหรับบริษัทขนาดกลาง-ใหญ่ที่เน้นพัฒนาบุคลากร LMS และวิเคราะห์ความเสี่ยง',
        audienceEn: 'For organizations focused on employee LMS training, assessments, and workforce analytics',
        descriptionTh: 'เพิ่มศูนย์อบรม LMS คลังแบบทดสอบพนักงาน ระบบเฝ้าระวังการขาด-ลา EWS และกิจกรรมฝึกทักษะทีม',
      },
      level_4: {
        nameTh: 'Level 4 · Enterprise AI Organization',
        nameEn: 'Level 4 · Enterprise AI Organization',
        audienceTh: 'สำหรับองค์กรครบวงจรพร้อมระบบ AI วิเคราะห์สมรรถนะและภารกิจหน้างาน',
        audienceEn: 'Complete enterprise HR & training suite powered by AI diagnostics and field quests',
        descriptionTh: 'เปิดใช้ทุกโมดูลของบริษัท พร้อม AI วิเคราะห์ทักษะพนักงาน AI Mentor และภารกิจตรวจสอบหน้างานจากภาพถ่าย',
      },
    },
    government: {
      level_1: {
        nameTh: 'Level 1 · Starter Agency (ฟรี)',
        nameEn: 'Level 1 · Starter Agency',
        audienceTh: `สำหรับหน่วยงาน / อปท. เริ่มต้นใช้งานฟรี (จำกัด ${pkg.maxStudents.toLocaleString()} ${terms.member})`,
        audienceEn: `Free starter plan for public agencies (up to ${pkg.maxStudents.toLocaleString()} staff)`,
        descriptionTh: 'ครบชุดทะเบียนเจ้าหน้าที่ สำนัก/กอง โครงการ ตารางปฏิบัติราชการ ประเมินผลปฏิบัติงาน บัตรเจ้าหน้าที่ และหนังสือเวียน',
      },
      level_2: {
        nameTh: 'Level 2 · Digital Agency & Time',
        nameEn: 'Level 2 · Digital Agency & Time',
        audienceTh: 'สำหรับหน่วยงานที่ต้องการลงเวลา GPS ใบลาออนไลน์ วินัยบุคลากร และครุภัณฑ์',
        audienceEn: 'For agencies needing GPS timekeeping, e-leave, conduct logs, and welfare tracking',
        descriptionTh: 'เพิ่มระบบลงเวลาปฏิบัติราชการ GPS/QR ยื่น-อนุมัติใบลา ห้องพยาบาล วินัยบุคลากร และแฟ้มประวัติผลงาน',
      },
      level_3: {
        nameTh: 'Level 3 · Smart Agency & LMS',
        nameEn: 'Level 3 · Smart Agency & LMS',
        audienceTh: 'สำหรับหน่วยงานที่มีศูนย์พัฒนาบุคลากร คลังข้อสอบระเบียบ และติดตามกลุ่มเสี่ยง',
        audienceEn: 'For agencies with staff development LMS, policy exams, and risk analytics',
        descriptionTh: 'เพิ่มศูนย์พัฒนาบุคลากร LMS คลังข้อสอบวัดความรู้ ระบบเฝ้าระวัง EWS และหอเกียรติยศบุคลากร 3D',
      },
      level_4: {
        nameTh: 'Level 4 · Gov AI Complete',
        nameEn: 'Level 4 · Gov AI Complete',
        audienceTh: 'สำหรับหน่วยงานราชการยุคดิจิทัล ครบทุกโมดูลพร้อม AI พัฒนาบุคลากร',
        audienceEn: 'Full digital public-sector suite with AI competency diagnostics and field tools',
        descriptionTh: 'เปิดใช้ทุกโมดูลของหน่วยงานราชการ พร้อม AI วิเคราะห์สมรรถนะและภารกิจภาคสนามอัจฉริยะ',
      },
    },
    training_center: {
      level_1: {
        nameTh: 'Level 1 · Starter Institute (ฟรี)',
        nameEn: 'Level 1 · Starter Institute',
        audienceTh: `สำหรับสถาบันฝึกอบรมเริ่มต้นฟรี (จำกัด ${pkg.maxStudents.toLocaleString()} ${terms.member})`,
        audienceEn: `Free starter plan for institutes (up to ${pkg.maxStudents.toLocaleString()} trainees)`,
        descriptionTh: 'ครบชุดทะเบียนผู้เข้าอบรม วิทยากร หลักสูตร ตารางรอบสอน ผลทดสอบ แบบฝึกหัด บัตรผู้เข้าอบรม และประกาศสถาบัน',
      },
      level_2: {
        nameTh: 'Level 2 · Standard Institute',
        nameEn: 'Level 2 · Standard Institute',
        audienceTh: 'สำหรับสถาบันที่ต้องการเช็คชื่อ QR/GPS ใบลา แฟ้มผลงาน และติดตามผู้เข้าอบรม',
        audienceEn: 'For centers adding QR/GPS check-in, leave requests, and trainee portfolios',
        descriptionTh: 'เพิ่มระบบเช็คชื่อเข้าอบรม QR/GPS มือถือ ติดตามพฤติกรรมการเรียนรู้ แฟ้มผลงาน และพอร์ทัลผู้ติดต่อ',
      },
      level_3: {
        nameTh: 'Level 3 · Pro LMS & Exam Hub',
        nameEn: 'Level 3 · Pro LMS & Exam Hub',
        audienceTh: 'สำหรับสถาบันสอนสด-ออนไลน์ เน้น LMS คลังข้อสอบกลาง และเกมฝึกทักษะ',
        audienceEn: 'For hybrid/online training institutes with LMS, exam hub, and interactive labs',
        descriptionTh: 'เพิ่มห้องอบรมออนไลน์ LMS คลังข้อสอบกลาง พยากรณ์ผู้เรียนกลุ่มเสี่ยง แล็บทักษะ และกิจกรรมแข่งขัน 3D',
      },
      level_4: {
        nameTh: 'Level 4 · Enterprise AI Academy',
        nameEn: 'Level 4 · Enterprise AI Academy',
        audienceTh: 'สำหรับสถาบันชั้นนำครบทุกโมดูล + ชุด AI ช่วยติวและแนะแนวอาชีพ',
        audienceEn: 'All-in-one academy suite with AI Socratic Tutor, diagnostics, and Career Quest AI',
        descriptionTh: 'เปิดใช้ทุกโมดูลเต็มรูปแบบ พร้อม AI Socratic Tutor, AI วิเคราะห์จุดอ่อน และ Career Quest AI',
      },
    },
  };

  const mapped = levelCopy[orgType][pkg.id];
  return {
    name: isTh ? mapped.nameTh : mapped.nameEn,
    audience: isTh ? mapped.audienceTh : mapped.audienceEn,
    description: isTh ? mapped.descriptionTh : mapped.audienceEn,
    quotaUnit: isTh ? terms.member : 'members',
  };
}

export function getOrgAwareGameControlLabel(
  desc: GameControlDescriptor,
  organizationType?: OrganizationType | string | null,
  lang: 'th' | 'en' = 'th'
): { label: string; desc: string } {
  const orgType = normalizeOrganizationType(organizationType);
  const terms = getOrgTerms(orgType, lang);
  const isTh = lang === 'th';

  if (orgType === 'school') {
    return {
      label: isTh ? desc.labelTh : desc.labelEn,
      desc: isTh ? desc.descTh : desc.descEn,
    };
  }

  let label = isTh ? desc.labelTh : desc.labelEn;
  let description = isTh ? desc.descTh : desc.descEn;

  if (desc.id === 'live_room') {
    label = isTh ? 'ห้องแข่งขันความรู้สด 6-Digit PIN (Live Arena)' : 'Live Knowledge Arena (6-Digit PIN)';
    description = isTh
      ? `เปิดห้องสร้างรหัส PIN 6 หลักให้${terms.memberPlural}แข่งขันตอบคำถามพร้อมกัน`
      : `Real-time 6-digit PIN quiz race for ${terms.memberPlural.toLowerCase()}`;
  } else if (desc.id === 'boss_raid') {
    label = isTh ? 'ภารกิจท้าทายทีม (Co-op Challenge)' : 'Team Co-op Challenge';
    description = isTh
      ? `ภารกิจร่วมมือกันภายใน${terms.groupSub}เพื่อพิชิตโจทย์ท้าทาย`
      : `Collaborative team quiz challenge within each ${terms.groupSub.toLowerCase()}`;
  } else if (desc.id === 'hall_of_fame') {
    label = isTh ? `หอเกียรติยศ 3D (${terms.orgUnit})` : `3D Hall of Fame (${terms.orgUnit})`;
    description = isTh
      ? `จัดแสดงผลงานดีเด่นและเกียรติบัตรของ${terms.memberPlural}แบบ 3 มิติ`
      : `3D showcase of ${terms.memberPlural.toLowerCase()} awards and certificates`;
  } else if (desc.id === 'study_streak') {
    label = isTh ? 'วินัยการอบรม & สะสมแต้มพัฒนา' : 'Learning Streak & Points';
    description = isTh
      ? `สะสมความต่อเนื่องในการพัฒนาทักษะและแต้มรางวัลของ${terms.memberPlural}`
      : `Continuous skill practice streak and engagement points`;
  }

  return { label, desc: description };
}

