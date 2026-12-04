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
