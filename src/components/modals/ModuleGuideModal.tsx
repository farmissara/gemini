import React, { useState } from 'react';
import { PagedList } from '../PagedList';
import { 
  X, 
  BookOpen, 
  Sparkles, 
  CheckCircle2, 
  HelpCircle, 
  LayoutDashboard, 
  Users, 
  GraduationCap, 
  QrCode, 
  Smartphone, 
  FolderGit2, 
  Award,
  BellRing, 
  Cpu, 
  Laptop, 
  Gamepad2, 
  Search, 
  ShieldCheck, 
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Lightbulb,
  Key,
  MousePointerClick,
  Power,
  UserCheck,
  Compass,
  Clock,
  Play,
  MapPin
} from 'lucide-react';
import { AppLanguage, OrganizationType, UserRole } from '../../types';
import { ROLE_WORKFLOW_STEPS } from '../../data/interactiveGuideTopics';
import { GUIDED_PLAYBOOKS, MODULE_GUIDED_TOURS } from '../../data/moduleGuidedTours';
import { useGuideTour } from '../guide/GuideTourContext';
import { BaseModal } from '../common/BaseModal';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

export type GuideModuleId = 
  | 'dashboard'
  | 'students'
  | 'courses'
  | 'attendance'
  | 'mobile_checkin'
  | 'portfolio'
  | 'gradebook'
  | 'announcements'
  | 'integrations'
  | 'lms'
  | 'parent_portal'
  | 'games';

export type ModuleGuideRoleView = 'playbooks' | 'all' | 'student' | 'teacher';

interface ModuleGuideModalProps {
  initialModule?: GuideModuleId;
  initialRoleView?: ModuleGuideRoleView;
  lang: AppLanguage;
  currentRole: UserRole;
  organizationType?: OrganizationType | string | null;
  onClose: () => void;
  onNavigateToModule?: (moduleId: string) => void;
}

interface GuideItem {
  id: GuideModuleId;
  titleTh: string;
  titleEn: string;
  category: 'sis' | 'academic' | 'communication' | 'lms' | 'game';
  icon: React.ComponentType<{ className?: string }>;
  roles: string[];
  summaryTh: string;
  summaryEn: string;
  features: {
    titleTh: string;
    titleEn: string;
    descTh: string;
    descEn: string;
  }[];
  steps: {
    titleTh: string;
    titleEn: string;
    descTh: string;
    descEn: string;
  }[];
  tipsTh: string[];
  tipsEn: string[];
}

export const MODULE_GUIDES: GuideItem[] = [
  {
    id: 'dashboard',
    titleTh: 'แดชบอร์ดภาพรวม (Dashboard Overview)',
    titleEn: 'Dashboard Overview & School Analytics',
    category: 'sis',
    icon: LayoutDashboard,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์', 'นักเรียน', 'ผู้ปกครอง'],
    summaryTh: 'ศูนย์รวมข้อมูลสถิติของโรงเรียนแบบเรียลไทม์ KPI ผู้เรียน การเข้าแถว ผลการเรียน และทางลัดสู่ทุกฟังก์ชัน',
    summaryEn: 'Centralized real-time analytics hub displaying key KPIs, attendance stats, academic overview, and quick actions.',
    features: [
      {
        titleTh: 'ตัวชี้วัดสำคัญ (Key KPIs)',
        titleEn: 'Real-time Metrics',
        descTh: 'แสดงจำนวนนักเรียนทั้งหมด, อัตราการมาเรียนวันนี้, รายการคำขอลา, และผลสัมฤทธิ์ทางการเรียน',
        descEn: 'Displays total students, today attendance rate, pending leave requests, and academic achievement stats.'
      },
      {
        titleTh: 'การสลับบทบาท (Role Switcher)',
        titleEn: 'Role Switcher',
        descTh: 'สามารถสลับมุมมองเป็น ผอ./แอดมิน, ครู, นักเรียน, หรือผู้ปกครอง ได้ทันทีบนแถบเมนูด้านบน เพื่อทดสอบประสบการณ์ผู้ใช้',
        descEn: 'Instantly toggle view between Admin, Teacher, Student, and Parent in the top navbar to verify UX.'
      },
      {
        titleTh: 'การตั้งค่าฐานข้อมูล Supabase ด่วน',
        titleEn: 'Quick Supabase Setup',
        descTh: 'ตั้งค่า VITE_SUPABASE_URL และ VITE_SUPABASE_PUBLISHABLE_KEY ใน .env.local แล้วรีสตาร์ตแอปเพื่อเชื่อมฐานข้อมูลจริง',
        descEn: 'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart the app to connect PostgreSQL.'
      }
    ],
    steps: [
      {
        titleTh: '1. ตรวจสอบสถิติประจำวัน',
        titleEn: '1. Review Daily Stats',
        descTh: 'ดูอัตราการมาเรียนในเช้าวันนี้ หากมีนักเรียนขาดหรือมาสาย ระบบจะสรุปแยกจำนวนให้ทันที',
        descEn: 'Check morning attendance percentages. The system breaks down present, late, sick, and absent counts.'
      },
      {
        titleTh: '2. ตรวจสอบนักเรียนที่มีผลการเรียนดีเด่น',
        titleEn: '2. Check Top Honor Students',
        descTh: 'แถบด้านล่างจะแสดงรายชื่อนักเรียนที่มี GPA สูงสุดของโรงเรียนพร้อมลิงก์ตรงไปยังประวัติ',
        descEn: 'Bottom section shows top GPA students with direct shortcuts to their academic profiles.'
      },
      {
        titleTh: '3. สลับโรงเรียน / สาขา',
        titleEn: '3. Multi-School Switcher',
        descTh: 'กดปุ่มชื่อโรงเรียนบนแถบเมนูเพื่อสลับไปดูข้อมูลของสาขาอื่น (กรุงเทพฯ, เชียงใหม่, ภูเก็ต) ได้อิสระ',
        descEn: 'Click the school name pill in the top navbar to switch between campuses (Bangkok, Chiang Mai, Phuket).'
      }
    ],
    tipsTh: [
      'สามารถเปลี่ยนโทนสีของระบบได้ 4 สี (Sapphire, Emerald, Amethyst, Clean Light) ผ่านปุ่ม Palette บน Navbar',
      'ปุ่ม Backup บน Navbar ใช้สำหรับดาวน์โหลดไฟล์สำรองข้อมูลแบบเข้ารหัส AES-256 ได้ทุกเมื่อ'
    ],
    tipsEn: [
      'Switch between 4 visual palettes (Sapphire, Emerald, Amethyst, Light) from the top navbar palette switcher.',
      'Use Backup & Restore to download an encrypted backup to this device. Keep its passphrase safe; it is not stored by the app.'
    ]
  },
  {
    id: 'students',
    titleTh: 'ทะเบียนประวัตินักเรียน & ออก ปพ.1 (Student Directory)',
    titleEn: 'Student Directory & Official Transcripts',
    category: 'sis',
    icon: Users,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์'],
    summaryTh: 'จัดการฐานข้อมูลนักเรียน คัดกรองตามชั้นเรียน พิมพ์บัตร QR ประจำตัว และพิมพ์ใบ ปพ.1 สองภาษา',
    summaryEn: 'Comprehensive student profile management, class filtering, QR pass printing, and bilingual transcript generation.',
    features: [
      {
        titleTh: 'ค้นหา & คัดกรองหลายมิติ',
        titleEn: 'Multi-criteria Search & Filters',
        descTh: 'ค้นหาด้วยชื่อภาษาไทย, ภาษาอังกฤษ, เลขประจำตัวนักเรียน หรือรหัสบัตรประชาชน พร้อมตัวกรอง ม.1 - ม.6',
        descEn: 'Search by Thai/English name, Student ID, or National ID with grade level (Grade 7 - 12) filters.'
      },
      {
        titleTh: 'ข้อมูลติดต่อผู้ปกครอง & บัตร QR',
        titleEn: 'Guardian Contact & QR Pass',
        descTh: 'บันทึกข้อมูลติดต่อผู้ปกครองพร้อมพิมพ์บัตร QR ประจำตัวนักเรียนสำหรับสแกนเข้าโรงเรียนและแจ้งเตือนในแอป',
        descEn: 'Manage guardian contact records and print student QR passes for school check-in alerts.'
      },
      {
        titleTh: 'ออกใบรายงานผลการเรียน ปพ.1 สองภาษา',
        titleEn: 'Bilingual Transcript Generation',
        descTh: 'กดปุ่มรูปใบประกาศเพื่อเปิดเอกสาร ปพ.1 ทางการ แสดงเกรดเฉลี่ย GPAX, หน่วยกิตสะสม, ตราโรงเรียน และลายเซ็น พร้อมสั่งพิมพ์ A4',
        descEn: 'Click transcript icon to open official bilingual report card with GPAX, school seal, digital signatures, and print.'
      }
    ],
    steps: [
      {
        titleTh: '1. เพิ่มนักเรียนใหม่',
        titleEn: '1. Add New Student',
        descTh: 'คลิกปุ่ม "+ เพิ่มนักเรียนใหม่" กรอกข้อมูลชื่อ-สกุล สองภาษา ระดับชั้น ข้อมูลผู้ปกครอง และเบอร์โทรศัพท์',
        descEn: 'Click "+ Add Student", fill bilingual name, grade, room, and guardian contact details.'
      },
      {
        titleTh: '2. ดูโปรไฟล์เชิงลึก',
        titleEn: '2. View Detailed Profile',
        descTh: 'คลิกที่การ์ดของนักเรียนเพื่อเปิดหน้าต่างดูประวัติการเข้าเรียน เกรดเฉลี่ยสะสม และรายวิชาที่ลงทะเบียน',
        descEn: 'Click student card to open detailed modal showing attendance history, GPAX, and enrolled courses.'
      },
      {
        titleTh: '3. สั่งพิมพ์เอกสาร ปพ.1',
        titleEn: '3. Print Report Card',
        descTh: 'ในหน้าโปรไฟล์หรือรายการนักเรียน กดปุ่ม "ออกใบ ปพ.1" เพื่อพิมพ์หรือบันทึกเป็น PDF ได้ทันที',
        descEn: 'Click "Report Card" button to generate an official print-ready document or export to PDF.'
      }
    ],
    tipsTh: [
      'สามารถพิมพ์บัตร QR นักเรียนทั้งห้องพร้อมกันได้จากเมนูเครื่องมือเพิ่มเติม',
      'เอกสาร ปพ.1 มีการคำนวณเกรดเฉลี่ยถ่วงน้ำหนักตามหน่วยกิต (Weighted GPA) ตามมาตรฐานกระทรวงศึกษาธิการ'
    ],
    tipsEn: [
      'Batch-print QR attendance passes for an entire homeroom from the bulk tools menu.',
      'The transcript complies with Ministry of Education standards with credit-weighted GPA calculation.'
    ]
  },
  {
    id: 'courses',
    titleTh: 'หลักสูตร & แผนการเรียน (Courses & Curriculum)',
    titleEn: 'Curriculum & Course Management',
    category: 'academic',
    icon: GraduationCap,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์'],
    summaryTh: 'บริหารจัดการรายวิชาพื้นฐาน เพิ่มเติม STEM ตารางสอน อาจารย์ผู้สอน และการลงทะเบียนเรียน',
    summaryEn: 'Manage core, elective, and STEM courses, schedules, teacher assignments, and student enrollments.',
    features: [
      {
        titleTh: 'หมวดหมู่วิชาที่หลากหลาย',
        titleEn: 'Course Categorization',
        descTh: 'แบ่งกลุ่มวิชาเป็น วิชาพื้นฐาน (Core), วิชาเพิ่มเติม (Elective), STEM, ภาษาต่างประเทศ, และศิลปะ',
        descEn: 'Filter and organize by Core, Elective, STEM, Language, and Arts categories.'
      },
      {
        titleTh: 'ตารางสอน & ห้องเรียน',
        titleEn: 'Class Schedule & Rooms',
        descTh: 'ระบุวัน เวลา และห้องเรียน เช่น "Mon, Wed 09:00 - 10:30 (Room 402)" พร้อมจำนวนหน่วยกิต',
        descEn: 'Define days, times, rooms, and credit units for every course offering.'
      },
      {
        titleTh: 'การลงทะเบียนเรียน (Enrollment)',
        titleEn: 'Student Enrollment',
        descTh: 'สามารถเพิ่มนักเรียนเข้าสู่รายวิชาได้โดยตรง พร้อมนับจำนวนผู้เรียนแบบเรียลไทม์',
        descEn: 'Enroll students into courses with real-time enrolled counter and capacity tracker.'
      }
    ],
    steps: [
      {
        titleTh: '1. สร้างรายวิชาใหม่',
        titleEn: '1. Create New Course',
        descTh: 'กดปุ่ม "+ เพิ่มรายวิชาใหม่" กำหนดรหัสวิชา เช่น CS301, ชื่อไทย-อังกฤษ, อาจารย์ผู้สอน, หน่วยกิต และตารางสอน',
        descEn: 'Click "+ Add Course", define course code (e.g. CS301), bilingual titles, instructor, credits, and schedule.'
      },
      {
        titleTh: '2. ลงทะเบียนนักเรียน',
        titleEn: '2. Enroll Students',
        descTh: 'คลิกปุ่ม "ลงทะเบียนเรียน" ที่การ์ดรายวิชา เพื่อเลือกนักเรียนเข้าสู่ชั้นเรียน',
        descEn: 'Click "Enroll" on any course card to add students to the class roster.'
      }
    ],
    tipsTh: [
      'เมื่อเพิ่มรายวิชาใหม่ รายวิชาจะเชื่อมต่อไปยังระบบบันทึกคะแนน (Gradebook) และระบบห้องเรียนออนไลน์ (LMS) อัตโนมัติ'
    ],
    tipsEn: [
      'New courses automatically link to the Gradebook and Virtual LMS Classroom modules.'
    ]
  },
  {
    id: 'attendance',
    titleTh: 'เช็คชื่อหน้าแถว & สแกนเนอร์ (Attendance Check-in)',
    titleEn: 'Morning Assembly Attendance & QR Check-in',
    category: 'sis',
    icon: QrCode,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์'],
    summaryTh: 'บันทึกการเข้าแถวตอนเช้าด้วยระบบ QR Code หรือบันทึกด้วยมือ พร้อมแจ้งเตือนผู้ปกครองผ่านแอป',
    summaryEn: 'Morning assembly check-in with QR scanner or manual entry with automated parent app alerts.',
    features: [
      {
        titleTh: 'สถานะการเข้าเรียนครบถ้วน',
        titleEn: 'Attendance Statuses',
        descTh: 'รองรับ 5 สถานะ: มาเรียน (Present), มาสาย (Late), ขาดเรียน (Absent), ลาป่วย (Sick), ลากิจ (Leave)',
        descEn: 'Full support for Present, Late, Absent, Sick, and Leave statuses.'
      },
      {
        titleTh: 'สแกนเนอร์ QR ความเร็วสูง',
        titleEn: 'High-Speed QR Scanner',
        descTh: 'รองรับเครื่องสแกนและกล้องหน้าประตูโรงเรียน สแกนปุ๊บบันทึกเวลาและแจ้งเตือนผู้ปกครองทันที',
        descEn: 'Built-in gate scanner that logs timestamps and triggers guardian app alerts.'
      },
      {
        titleTh: 'ระบบแจ้งเตือนเข้าแอปผู้ปกครองอัตโนมัติ',
        titleEn: 'Automated In-App Notification',
        descTh: 'เมื่อบันทึกการเช็คชื่อ ระบบจะแจ้งเตือนผู้ปกครองผ่านแอปและศูนย์แจ้งเตือนว่านักเรียนถึงโรงเรียนแล้วในเวลาใด',
        descEn: 'Sends instantaneous notification to parent portal indicating arrival timestamp.'
      }
    ],
    steps: [
      {
        titleTh: '1. ค้นหานักเรียนหรือใช้สแกนเนอร์',
        titleEn: '1. Find Student or Scan',
        descTh: 'พิมพ์รหัสนักเรียน หรือคลิกปุ่ม "สแกน QR / RFID" เพื่อเช็คชื่ออัตโนมัติ',
        descEn: 'Type student name/ID or click QR / RFID scanner button for rapid check-in.'
      },
      {
        titleTh: '2. เลือกระบุสถานะและหมายเหตุ',
        titleEn: '2. Select Status & Remarks',
        descTh: 'เลือกสถานะ เช่น "มาเรียน" หรือ "มาสาย" และใส่หมายเหตุ เช่น "ติดธุระ" ได้',
        descEn: 'Choose attendance status and add optional notes or reason for late arrival.'
      }
    ],
    tipsTh: [
      'สามารถดูประวัติการเช็คชื่อย้อนหลังแยกรายวัน และดูสัดส่วนเปอร์เซ็นต์การมาเรียนของโรงเรียนได้ทันที'
    ],
    tipsEn: [
      'Filter attendance records by date and view aggregate daily attendance percentage graphs.'
    ]
  },
  {
    id: 'mobile_checkin',
    titleTh: 'เช็คชื่อรายคาบ & มือถือ (Mobile Period Attendance)',
    titleEn: 'Period Attendance & Mobile Class Check-in',
    category: 'academic',
    icon: Smartphone,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์'],
    summaryTh: 'ออกแบบเฉพาะสำหรับสมาร์ทโฟนและแท็บเล็ต ให้คุณครูประจำวิชาเช็คชื่อนักเรียนในห้องเรียนแยกตามคาบเรียน 1-8',
    summaryEn: 'Mobile-optimized period-by-period attendance tracking for subject teachers across Periods 1 to 8.',
    features: [
      {
        titleTh: 'เลือกคาบเรียนที่ 1 - 8',
        titleEn: 'Periods 1 to 8 Selection',
        descTh: 'สลับเลือกวิชาและคาบเรียนได้อย่างรวดเร็ว พร้อมระบุวันที่และห้องเรียน',
        descEn: 'Quick switch between subjects and periods (1 to 8) with date and classroom tags.'
      },
      {
        titleTh: 'ปุ่มเช็คชื่อสัมผัสขนาดใหญ่',
        titleEn: 'Touch-friendly Quick Buttons',
        descTh: 'ปุ่มกด ป้ายสีชัดเจน กดครั้งเดียวเปลี่ยนสถานะ มา/สาย/ขาด/ลา ได้สะดวกรวดเร็วบนมือถือ',
        descEn: 'Large high-contrast touch buttons for effortless mobile tapping while teaching.'
      },
      {
        titleTh: 'ปุ่ม "มาครบทุกคน" (Mark All Present)',
        titleEn: 'Mark All Present Shortcut',
        descTh: 'กดปุ่มเดียวเช็คชื่อทั้งห้องเป็น "มาเรียน" แล้วค่อยแก้ไขเฉพาะนักเรียนที่ขาดเรียน ช่วยประหยัดเวลาครู',
        descEn: 'One-click shortcut to set entire classroom to Present, then toggle only absent students.'
      }
    ],
    steps: [
      {
        titleTh: '1. เลือกวิชาและคาบเรียน',
        titleEn: '1. Select Course & Period',
        descTh: 'เลือกรายวิชาที่คุณกำลังสอน และเลือกคาบที่ (เช่น คาบ 2: 09:20 - 10:10)',
        descEn: 'Pick the course you are currently teaching and select the active period.'
      },
      {
        titleTh: '2. สัมผัสปุ่มเช็คชื่อ',
        titleEn: '2. Tap Status for Students',
        descTh: 'แตะที่ชื่อนักเรียนแต่ละคนเพื่อระบุสถานะ หรือกด "มาครบทุกคน" แล้วบันทึก',
        descEn: 'Tap student status badges or hit "Mark All Present" to quickly save the period roster.'
      }
    ],
    tipsTh: [
      'ระบบนี้บันทึกลงฐานข้อมูลแยกจากเวลาเข้าแถวตอนเช้า ทำให้ทราบว่านักเรียนโดดเรียนในคาบใดได้แม่นยำ'
    ],
    tipsEn: [
      'Stored separately from morning check-in to accurately flag students who skip individual periods.'
    ]
  },
  {
    id: 'portfolio',
    titleTh: 'แฟ้มผลงานดิจิทัล TCAS & PA (Digital Portfolio)',
    titleEn: 'Digital Portfolio (TCAS & PA System)',
    category: 'academic',
    icon: FolderGit2,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์', 'นักเรียน'],
    summaryTh: 'จัดเก็บผลงาน กิจกรรม เกียรติบัตร และโครงงานของนักเรียนสำหรับยื่น TCAS รอบ 1 และแฟ้มประเมิน PA ของคุณครู',
    summaryEn: 'Digital archive of student awards, STEM projects, and extracurriculars for university TCAS and teacher PA evaluations.',
    features: [
      {
        titleTh: 'แยกแฟ้มของนักเรียน และครู (PA)',
        titleEn: 'Student & Teacher PA Portfolios',
        descTh: 'สลับระหว่าง แฟ้มผลงานนักเรียน (TCAS Portfolio) และ แฟ้มประเมินวิทยฐานะของครู (Teacher PA)',
        descEn: 'Switch seamlessly between student admissions portfolio and teacher Performance Agreement archive.'
      },
      {
        titleTh: 'หมวดหมู่ผลงานมาตรฐาน',
        titleEn: 'Standard Categories',
        descTh: 'จัดหมวดหมู่: การแข่งขัน (Competition), จิตอาสา (Volunteer), ความเป็นผู้นำ (Leadership), และนวัตกรรม (Innovation)',
        descEn: 'Categorize into Competitions, Community Service, Leadership, and Innovation/STEM.'
      },
      {
        titleTh: 'แท็กทักษะ (Skill Tags) & รูปภาพ',
        titleEn: 'Skill Tags & Evidence Media',
        descTh: 'ระบุทักษะที่ได้รับ เช่น Python, Robotics, English Speech พร้อมแนบรูปภาพผลงานความละเอียดสูง',
        descEn: 'Attach skill tags (e.g. AI, Public Speaking) and photo proof for each portfolio entry.'
      }
    ],
    steps: [
      {
        titleTh: '1. เพิ่มผลงานใหม่',
        titleEn: '1. Add Portfolio Item',
        descTh: 'คลิกปุ่ม "+ เพิ่มผลงานใหม่" กรอกชื่อผลงาน, หมวดหมู่, ปีการศึกษา, รายละเอียด, ทักษะที่ได้ และ URL รูปภาพ',
        descEn: 'Click "+ Add Portfolio Item", input title, category, academic year, description, and proof URL.'
      },
      {
        titleTh: '2. สั่งพิมพ์ / ส่งออก TCAS',
        titleEn: '2. Export / Print for TCAS',
        descTh: 'กดปุ่มพิมพ์เพื่อจัดหน้าสรุปผลงานสวยงามพร้อมแนบในการสมัครเข้ามหาวิทยาลัย',
        descEn: 'Click the print button to format a clean PDF dossier ready for university submissions.'
      }
    ],
    tipsTh: [
      'นักเรียนสามารถสะสมผลงานได้ตั้งแต่ ม.1 ถึง ม.6 เพื่อเตรียมเอกสารยื่นเข้าศึกษาต่อในระดับอุดมศึกษา'
    ],
    tipsEn: [
      'Students can compile accomplishments from Grade 7-12 for university admission portfolios.'
    ]
  },
  {
    id: 'gradebook',
    titleTh: 'บันทึกคะแนน & ตัดเกรด (Gradebook & Transcripts)',
    titleEn: 'Gradebook, GPAX & Transcript Engine',
    category: 'academic',
    icon: Award,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์'],
    summaryTh: 'บันทึกคะแนนเก็บระหว่างภาค กลางภาค ปลายภาค รวม 100 คะแนน คำนวณเกรด 8 ระดับ และ GPAX อัตโนมัติ',
    summaryEn: 'Input assignment, quiz, midterm, and final scores (total 100). Computes letter grades and GPAX automatically.',
    features: [
      {
        titleTh: 'การตัดเกรด 8 ระดับมาตรฐาน',
        titleEn: '8-tier Grading Standards',
        descTh: 'คำนวณเกรด A (80-100), B+ (75-79), B (70-74), C+ (65-69), C (60-64), D+ (55-59), D (50-54), F (<50)',
        descEn: 'Full support for standard Thai grading scale: A, B+, B, C+, C, D+, D, and F.'
      },
      {
        titleTh: 'บันทึกคะแนนแบบ Inline',
        titleEn: 'Inline Score Editing',
        descTh: 'คุณครูสามารถคลิกแก้ไขคะแนนเก็บ กลางภาค หรือปลายภาค ในตารางได้ทันที ระบบจะรวมคะแนนและปรับเกรดให้อัตโนมัติ',
        descEn: 'Click and edit any student score directly in the table. Totals and letter grades update dynamically.'
      },
      {
        titleTh: 'เชื่อมต่อใบ ปพ.1 ในคลิกเดียว',
        titleEn: 'Direct Report Card Modal Link',
        descTh: 'มีปุ่มคลิกดูใบรายงานผลการเรียนอย่างเป็นทางการได้จากตารางเกรดของนักเรียนแต่ละคนทันที',
        descEn: 'Convenient shortcut button next to each student row to view their official bilingual report card.'
      }
    ],
    steps: [
      {
        titleTh: '1. คัดกรองรายวิชาและระดับชั้น',
        titleEn: '1. Select Course & Grade',
        descTh: 'เลือกรายวิชาที่ต้องการบันทึกคะแนนจากดรอปดาวน์ด้านบน',
        descEn: 'Select the target subject from the top course filter.'
      },
      {
        titleTh: '2. แก้ไขคะแนน',
        titleEn: '2. Update Scores',
        descTh: 'กรอกคะแนน Assignment (20), Quiz (10), Midterm (30), Final (40) แล้วระบบจะบันทึกทันที',
        descEn: 'Enter scores for Assignments (20), Quizzes (10), Midterm (30), and Final (40).'
      }
    ],
    tipsTh: [
      'เมื่อมีการแก้ไขคะแนน เกรดเฉลี่ยสะสม (GPAX) ของนักเรียนจะถูกคำนวณใหม่แบบถ่วงน้ำหนักทันที'
    ],
    tipsEn: [
      'Updating raw marks recalculates term GPA and cumulative GPAX instantly.'
    ]
  },
  {
    id: 'announcements',
    titleTh: 'ข่าวสาร & ประกาศโรงเรียน (Announcements)',
    titleEn: 'School Announcements & Broadcasts',
    category: 'communication',
    icon: BellRing,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์', 'นักเรียน', 'ผู้ปกครอง'],
    summaryTh: 'สื่อสารข่าวสารกิจกรรม ประกาศด่วน การปิดเรียนกรณีพิเศษ พร้อมระบบส่งแจ้งเตือนในแอปและอีเมล Resend',
    summaryEn: 'Broadcast school news, urgent closures, and events to student and parent accounts and emails.',
    features: [
      {
        titleTh: 'แจ้งเตือนในแอปแบบเจาะกลุ่ม',
        titleEn: 'Targeted In-App Alerts',
        descTh: 'ส่งประกาศเข้าหน้าแรกและศูนย์แจ้งเตือนของผู้ปกครอง นักเรียน และครูตามกลุ่มเป้าหมายที่เลือก',
        descEn: 'Deliver notifications directly to selected roles inside the app and notification center.'
      },
      {
        titleTh: 'Resend Transactional Email',
        titleEn: 'Resend Email Service',
        descTh: 'ส่งสำเนาประกาศทางการและจดหมายข่าวเข้าอีเมลของผู้ปกครองอัตโนมัติ',
        descEn: 'Automatically send email newsletters and urgent notifications via Resend API.'
      },
      {
        titleTh: 'ปักหมุดประกาศสำคัญ (Pin Announcement)',
        titleEn: 'Pinned Announcements',
        descTh: 'ปักหมุดข่าวสำคัญให้อยู่บนสุดเสมอ เช่น กำหนดการสอบ หรือมาตรการความปลอดภัย',
        descEn: 'Pin crucial notices (e.g. exam schedules, emergency closures) to remain atop the feed.'
      }
    ],
    steps: [
      {
        titleTh: '1. สร้างประกาศใหม่',
        titleEn: '1. Draft Announcement',
        descTh: 'กดปุ่ม "+ สร้างประกาศใหม่" กรอกหัวข้อ, เนื้อหา, หมวดหมู่ (ทั่วไป, วิชาการ, ด่วน, กิจกรรม), และกลุ่มเป้าหมาย',
        descEn: 'Click "+ New Announcement", enter headline, description, category, and target audience.'
      },
      {
        titleTh: '2. ส่งประกาศและแจ้งเตือน',
        titleEn: '2. Publish Announcement',
        descTh: 'เลือกว่าจะส่งอีเมลแจ้งเตือนเพิ่มเติมหรือไม่ แล้วกดเผยแพร่ประกาศให้กลุ่มเป้าหมายเห็นทันที',
        descEn: 'Choose optional email delivery and publish immediately to targeted members.'
      }
    ],
    tipsTh: [
      'สามารถเลือกกลุ่มเป้าหมายได้ทั้ง "ทุกคน", "เฉพาะนักเรียน", "เฉพาะผู้ปกครอง" หรือ "เฉพาะครูอาจารย์"'
    ],
    tipsEn: [
      'Target specific segments: Everyone, Students only, Parents only, or Faculty members.'
    ]
  },
  {
    id: 'lms',
    titleTh: 'ห้องเรียนเสมือนจริง (LMS Virtual Classroom)',
    titleEn: 'LMS Virtual Classroom & Assignments',
    category: 'lms',
    icon: Laptop,
    roles: ['ผู้บริหาร/แอดมิน', 'ครูอาจารย์', 'นักเรียน'],
    summaryTh: 'ระบบการเรียนการสอนออนไลน์ บทเรียนวิดีโอ เอกสารประกอบการเรียน และการส่งการบ้านตรวจให้คะแนน',
    summaryEn: 'Online e-learning platform with video lectures, digital courseware, assignment submissions, and grading.',
    features: [
      {
        titleTh: 'บทเรียนแยกตามบท (Chapters & Lessons)',
        titleEn: 'Structured Lessons',
        descTh: 'จัดระเบียบบทเรียนเป็นบทๆ พร้อมคลิปวิดีโอการสอน และเอกสารดาวน์โหลด PDF',
        descEn: 'Organized chapters with integrated lecture videos, slide decks, and downloadable worksheets.'
      },
      {
        titleTh: 'ระบบส่งการบ้านออนไลน์ (Assignments)',
        titleEn: 'Online Assignment Submissions',
        descTh: 'นักเรียนสามารถส่งงานผ่านระบบ และคุณครูสามารถตรวจให้คะแนนได้แบบเรียลไทม์',
        descEn: 'Students submit homework online; teachers review, grade, and provide constructive feedback.'
      },
      {
        titleTh: 'ติดตามความก้าวหน้า (Progress Tracking)',
        titleEn: 'Student Completion Tracking',
        descTh: 'แสดงเปอร์เซ็นต์บทเรียนที่นักเรียนเรียนจบแล้วในแต่ละวิชา',
        descEn: 'Visual progress bar tracking lesson completion percentage for every student.'
      }
    ],
    steps: [
      {
        titleTh: '1. สลับไปที่โหมดห้องเรียนออนไลน์',
        titleEn: '1. Switch to Virtual LMS Mode',
        descTh: 'คลิกปุ่ม "ห้องเรียนออนไลน์ (LMS)" ตรงกลางของแถบเมนูด้านบน',
        descEn: 'Click the "Virtual LMS" button located in the center of the top navigation bar.'
      },
      {
        titleTh: '2. เลือกบทเรียนและเรียนรู้',
        titleEn: '2. Select Lesson & Study',
        descTh: 'เลือกวิชาที่ต้องการเรียน กดดูวิดีโอ อ่านเนื้อหา และกด "ทำเครื่องหมายว่าเรียนจบแล้ว"',
        descEn: 'Choose a course, watch video lectures, review notes, and click "Mark as Completed".'
      }
    ],
    tipsTh: [
      'คุณครูสามารถแนบลิงก์คลิปจาก YouTube หรือ Google Drive สื่อการสอนเข้ามาในระบบได้ทันที'
    ],
    tipsEn: [
      'Teachers can embed YouTube lessons, external docs, and slide presentations into chapters.'
    ]
  },
  {
    id: 'parent_portal',
    titleTh: 'พอร์ทัลผู้ปกครอง (Parent & Student Portal)',
    titleEn: 'Parent & Student Mobile Portal',
    category: 'sis',
    icon: Smartphone,
    roles: ['ผู้ปกครอง', 'นักเรียน'],
    summaryTh: 'มุมมองเฉพาะสำหรับผู้ปกครองและนักเรียน ติดตามเวลาเข้าแถว ดูผลการเรียน ยื่นใบลา และดาวน์โหลด ปพ.1',
    summaryEn: 'Dedicated self-service portal for parents to monitor attendance, view grades, submit leaves, and download report cards.',
    features: [
      {
        titleTh: 'บันทึกเวลาเข้าโรงเรียนย้อนหลัง',
        titleEn: 'Attendance History',
        descTh: 'ตรวจสอบเวลาที่บุตรหลานแตะบัตรหรือสแกนเข้าโรงเรียนในแต่ละวันอย่างโปร่งใส',
        descEn: 'Transparent log of exact check-in times and status for their enrolled children.'
      },
      {
        titleTh: 'รายงานผลการเรียนรายวิชา',
        titleEn: 'Academic Grades Overview',
        descTh: 'ดูเกรดเฉลี่ยสะสม GPAX และผลการเรียนแต่ละวิชาพร้อมกดเปิดใบ ปพ.1 ทางการ',
        descEn: 'Check GPAX, individual course marks, and generate official bilingual transcripts.'
      },
      {
        titleTh: 'ยื่นใบลา & หนังสือขออนุญาต',
        titleEn: 'Leave & Consent Forms',
        descTh: 'แจ้งลาป่วย/ลากิจส่งตรงถึงครูประจำชั้น และลงชื่อตอบรับหนังสือขออนุญาตกิจกรรมออนไลน์',
        descEn: 'Submit leave requests to homeroom teachers and sign school activity consent forms online.'
      }
    ],
    steps: [
      {
        titleTh: '1. สลับไปที่โหมดพอร์ทัลผู้ปกครอง',
        titleEn: '1. Switch to Parent Portal',
        descTh: 'คลิกปุ่ม "พอร์ทัลผู้ปกครอง" ตรงกลางของแถบเมนูด้านบน',
        descEn: 'Click "Parent Portal" in the center selector of the top navigation bar.'
      },
      {
        titleTh: '2. เลือกดูข้อมูลของบุตรหลาน',
        titleEn: '2. Review Child Data',
        descTh: 'สลับดูแท็บ ผลการเรียน, ประวัติการมาเรียน, ยื่นใบลา และหนังสือขออนุญาต',
        descEn: 'Toggle between Academic Marks, Attendance Records, Leave Requests, and Consent Forms.'
      }
    ],
    tipsTh: [
      'ผู้ปกครองสามารถสลับดูข้อมูลบุตรหลานแต่ละคนได้ทันทีจากตัวเลือกด้านบน'
    ],
    tipsEn: [
      'Switch between linked children anytime using the child selector at the top of the portal.'
    ]
  },
  {
    id: 'games',
    titleTh: 'สมรภูมิความรู้ 3D & 1v1 Battle (EduBattle 3D)',
    titleEn: 'EduBattle 3D Royale & 1v1 Academic Arena',
    category: 'game',
    icon: Gamepad2,
    roles: ['นักเรียน', 'ครูอาจารย์', 'ผู้บริหาร/แอดมิน'],
    summaryTh: 'เกมตอบคำถามวิชาการ 3D แบบ Battle Royale วงบีบสุดตื่นเต้น และสมรภูมิ 1v1 สะสมเหรียญ แลกไอเทมในร้านค้า',
    summaryEn: 'Full 3D Battle Royale educational arena with shrinking storm zone, bot AI, procedural audio, and reward shop.',
    features: [
      {
        titleTh: 'เวิร์กช็อปจำลองรายวิชา 6 มิติ (Multi-Subject Interactive Workshops)',
        titleEn: 'Multi-Subject Interactive Simulation Workshops',
        descTh: 'ระบบจำลองการเรียนรู้เชิงลึก 6 กลุ่มสาระ: แล็บเคมี, ฐานยิงจรวดฟิสิกส์, ครัวไวยากรณ์อังกฤษ, สตูดิโอหุ่นยนต์โค้ดดิ้ง, ศาลากวีไทย และหอนักสำรวจแผนที่โลก มีเครื่องมือเฉพาะวิชาและแอนิเมชันตอบสนองสุดฮา',
        descEn: 'Bespoke interactive workshops across 6 disciplines: Chemistry Lab, Physics Rocketry, English Gourmet Kitchen, Robotics Coding, Thai Wisdom Chamber, and World Cartography Expedition.'
      },
      {
        titleTh: 'ระบบ 3D Battle Royale (Three.js Engine)',
        titleEn: 'Full 3D Battle Royale Engine',
        descTh: 'จำลองสนามรบ 3D ด้วย Three.js มีวงบีบ Safe Zone (Storm Ring), กล่องไอเทมดรอป, และบอทคู่แข่ง AI',
        descEn: 'Interactive 3D battle arena powered by Three.js with shrinking storm ring, loot chests, and bot AI.'
      },
      {
        titleTh: 'สังเวียนประลองความรู้ 1v1 (Arena)',
        titleEn: '1v1 Quiz Duels',
        descTh: 'ดวลตอบโจทย์ฝึกหัดตัวอย่าง วิทย์ คณิต และอังกฤษ เลือดลดเมื่อตอบผิด ชนะรับ EXP และ Coins',
        descEn: '1v1 academic quiz duels. Wrong answers deal HP damage; victories award coins and experience.'
      },
      {
        titleTh: 'คลังข้อสอบ & การนำเข้าข้อสอบ (Question Bank)',
        titleEn: 'Question Bank & JSON Import',
        descTh: 'คุณครูสามารถเพิ่มข้อสอบใหม่ หรือนำเข้าไฟล์ JSON ข้อสอบเข้ามาในระบบได้ไม่จำกัด',
        descEn: 'Teachers can manage, filter by subject, and import/export questions via JSON.'
      },
      {
        titleTh: 'ร้านค้าไอเทม & สกินตัวละคร (Reward Shop)',
        titleEn: 'School Reward Shop',
        descTh: 'นำเหรียญที่ได้จากการตอบคำถามถูกไปแลกรางวัลจริง เช่น ปากกา, สมุด, หรือสกินตัวละครในเกม',
        descEn: 'Redeem earned coins and gems for school supplies, stationery, or custom avatars.'
      }
    ],
    steps: [
      {
        titleTh: '1. เข้าสู่หน้าเกม',
        titleEn: '1. Enter the Game',
        descTh: 'คลิกปุ่ม "สมรภูมิความรู้ (เกม 3D)" บนเมนูด้านซ้าย หรือปุ่มสีทองบนมือถือ',
        descEn: 'Click the Game tab in the sidebar or golden button on mobile.'
      },
      {
        titleTh: '2. เล่นในโหมดเต็มจอเฉพาะหน้าเกม',
        titleEn: '2. Dedicated Fullscreen Game View',
        descTh: 'หน้าจอจะสลับเข้าสู่หน้าเกมโดยเฉพาะ ปราศจากสิ่งรบกวน เมื่อเล่นเสร็จกดปุ่ม "ออกจากเกม" เพื่อกลับสู่โรงเรียน',
        descEn: 'The view shifts into an exclusive, distraction-free game arena with a quick exit button to return.'
      }
    ],
    tipsTh: [
      'หน้าเกมถูกออกแบบให้แสดงเฉพาะตอนเล่นเท่านั้น ไม่ปะปนกับหน้าอื่นๆ ของโรงเรียน เพื่อความรวดเร็วและสมาธิในการเล่น'
    ],
    tipsEn: [
      'The 3D game runs exclusively on its own dedicated view, keeping all other school modules ultra-fast.'
    ]
  },
  {
    id: 'integrations',
    titleTh: 'การเชื่อมต่อระบบ & สถาปัตยกรรม (System Integrations)',
    titleEn: 'System Architecture & Cloud Integrations',
    category: 'sis',
    icon: Cpu,
    roles: ['ผู้บริหาร/แอดมิน'],
    summaryTh: 'ตรวจสอบสถานะเชื่อมต่อ Supabase PostgreSQL, นำขึ้นโฮสต์ Render.com, Resend, และระบบจัดเก็บข้อมูลโรงเรียน',
    summaryEn: 'Diagnostics and setup for Supabase PostgreSQL, Render.com hosting, Resend email, and campus storage.',
    features: [
      {
        titleTh: 'Supabase PostgreSQL & Auto-Sync',
        titleEn: 'Supabase Database & Sync',
        descTh: 'เชื่อมโยงฐานข้อมูลจริง, คัดลอก SQL Schema ไปรันใน Supabase, และกดปุ่ม Sync โคลนข้อมูลนักเรียนเข้าตารางจริง',
        descEn: 'Live PostgreSQL connection, one-click schema copy, and full database synchronization.'
      },
      {
        titleTh: 'Render.com Deployment Ready',
        titleEn: 'Render.com Blueprint',
        descTh: 'มีไฟล์ render.yaml และ public/_redirects พร้อมขึ้นเว็บจริงบน Render ได้ฟรี มี SSL และไม่มีปัญหา 404',
        descEn: 'Configured with render.yaml and public/_redirects for instant, error-free Render.com deployments.'
      },
      {
        titleTh: 'Resend Email Diagnostics',
        titleEn: 'Email Service Diagnostics',
        descTh: 'ตรวจสอบสถานะการส่งอีเมลแจ้งเตือนประกาศโรงเรียนและจดหมายข่าวผ่าน Resend API',
        descEn: 'Verify transactional email connectivity for announcements and school newsletters via Resend.'
      }
    ],
    steps: [
      {
        titleTh: '1. ตรวจสอบการเชื่อมต่อ',
        titleEn: '1. Run Diagnostics',
        descTh: 'กดปุ่ม "Run Full Health Check" เพื่อทดสอบความพร้อมของทุกระบบภายนอก',
        descEn: 'Click "Run Full Health Check" to ping all external APIs and database endpoints.'
      },
      {
        titleTh: '2. จัดการฐานข้อมูล Supabase',
        titleEn: '2. Manage Supabase Credentials',
        descTh: 'คลิกปุ่ม "จัดการ Supabase & Render" เพื่อกรอก API Key และกด Sync ข้อมูลทั้งหมด',
        descEn: 'Click "Supabase & Render Hub" to manage credentials and seed all school records.'
      }
    ],
    tipsTh: [
      'หากเจอรหัสข้อผิดพลาด PGRST205 แสดงว่าเชื่อมต่อได้แล้วแต่ยังไม่ได้รัน SQL Schema ให้กดปุ่มคัดลอก SQL ไปวางใน Supabase'
    ],
    tipsEn: [
      'PGRST205 error indicates successful connection but missing tables; simply paste the provided SQL schema in Supabase.'
    ]
  }
];

export const ModuleGuideModal: React.FC<ModuleGuideModalProps> = ({
  initialModule = 'dashboard',
  initialRoleView,
  lang,
  currentRole,
  organizationType,
  onClose,
  onNavigateToModule
}) => {
  const { isSchool, terms, brand } = useOrgTerminology(lang, organizationType);
  const guideTour = useGuideTour();
  const [roleView, setRoleView] = useState<ModuleGuideRoleView>(() => {
    if (initialRoleView) return initialRoleView;
    return 'playbooks';
  });
  const [selectedPlaybookId, setSelectedPlaybookId] = useState<string>(() => {
    const matched = GUIDED_PLAYBOOKS.find((pb) => pb.audienceRoles.includes(currentRole));
    return matched?.id || GUIDED_PLAYBOOKS[0]?.id || 'admin_onboarding';
  });
  const [selectedModuleId, setSelectedModuleId] = useState<GuideModuleId>(initialModule);
  const [searchQuery, setSearchQuery] = useState('');
  const [guideSection, setGuideSection] = useState<'features' | 'steps' | 'tips'>('features');

  const resolveTourModuleId = (modId: string) => (modId === 'lms' ? 'lms_classroom' : modId);

  const adaptOrgCopy = (text: string): string => {
    if (isSchool || !text) return text;
    return text
      .replace(/นักเรียน\/นักศึกษา|นักเรียน/g, terms.member)
      .replace(/ผู้ปกครอง/g, terms.guardian)
      .replace(/ครูอาจารย์|คุณครู|อาจารย์ผู้สอน|ครูผู้สอน/g, terms.leader)
      .replace(/ครูประจำชั้น/g, terms.homeroomLeader)
      .replace(/ครู/g, terms.leader)
      .replace(/ห้องเรียนออนไลน์/g, terms.lmsTitle)
      .replace(/ห้องเรียน/g, terms.groupSub)
      .replace(/ชั้นเรียน/g, terms.group)
      .replace(/ระดับชั้น/g, terms.group)
      .replace(/รายวิชา/g, terms.course)
      .replace(/การบ้าน/g, terms.task)
      .replace(/ผลการเรียน/g, terms.evaluation)
      .replace(/โรงเรียน|สถานศึกษา/g, terms.orgUnit)
      .replace(/BaanPakKru/g, brand.brandName);
  };

  const localizedGuides: GuideItem[] = isSchool
    ? MODULE_GUIDES
    : MODULE_GUIDES.map((g) => ({
        ...g,
        titleTh:
          g.id === 'students'
            ? `ทะเบียนประวัติ${terms.member} & ${terms.evaluationDoc}`
            : g.id === 'courses'
              ? `${terms.course} & แผนพัฒนา (${terms.course})`
              : g.id === 'mobile_checkin'
                ? `เช็คอินราย${terms.periodUnit} & มือถือ`
                : g.id === 'portfolio'
                  ? `${terms.portfolioTitle} (Digital Portfolio)`
                  : g.id === 'gradebook'
                    ? `บันทึกคะแนน & ${terms.evaluation} (${terms.evaluationDoc})`
                    : g.id === 'lms'
                      ? `${terms.lmsTitle} (LMS)`
                      : g.id === 'parent_portal'
                        ? terms.portalTitle
                        : adaptOrgCopy(g.titleTh),
        summaryTh: adaptOrgCopy(g.summaryTh),
        roles: g.roles.map((r) => adaptOrgCopy(r)),
        features: g.features.map((f) => ({ ...f, titleTh: adaptOrgCopy(f.titleTh), descTh: adaptOrgCopy(f.descTh) })),
        steps: g.steps.map((s) => ({ ...s, titleTh: adaptOrgCopy(s.titleTh), descTh: adaptOrgCopy(s.descTh) })),
        tipsTh: g.tipsTh.map((t) => adaptOrgCopy(t)),
      }));

  const filteredGuides = localizedGuides.filter(g => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      g.titleTh.toLowerCase().includes(q) ||
      g.titleEn.toLowerCase().includes(q) ||
      g.summaryTh.toLowerCase().includes(q) ||
      g.summaryEn.toLowerCase().includes(q)
    );
  });

  const activeGuide = localizedGuides.find(g => g.id === selectedModuleId) || localizedGuides[0];
  const ActiveIcon = activeGuide.icon;
  const activePlaybook =
    GUIDED_PLAYBOOKS.find((pb) => pb.id === selectedPlaybookId) || GUIDED_PLAYBOOKS[0];
  const activeRoleSteps = ROLE_WORKFLOW_STEPS.filter(
    (s) => s.role === (roleView === 'student' ? 'student' : 'teacher')
  );

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title={
        lang === 'th'
          ? isSchool
            ? 'คู่มือใช้งานในระบบ · คุณครูและนักเรียน'
            : `คู่มือใช้งานในระบบ · ${terms.leader}และ${terms.member}`
          : `In-Module Interactive ${terms.leader} & ${terms.member} Guide`
      }
      subtitle={
        lang === 'th'
          ? isSchool
            ? 'คู่มือภาพประกอบแยกสำหรับคุณครูและนักเรียน พร้อมขั้นตอนการทำงานแต่ละโมดูล'
            : `คู่มือภาพประกอบแยกสำหรับ${terms.leader}และ${terms.member} พร้อมขั้นตอนการทำงานแต่ละโมดูล`
          : `Illustrated ${terms.leader} & ${terms.member} guides and step-by-step workflows for every module.`
      }
      icon={<BookOpen className="w-6 h-6 text-[var(--color-primary-text)]" />}
      headerActions={
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] tabular-nums">
          {localizedGuides.length} {lang === 'th' ? 'โมดูล' : 'Modules'}
        </span>
      }
      maxWidthClass="max-w-5xl"
      heightClass="max-h-[92dvh]"
      showMobileHandle
      bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden p-0 text-[var(--color-text-body)]"
      footerClassName="!justify-between text-xs text-[var(--color-text-muted)]"
      footer={
        <>
          <div className="flex items-center gap-2">
            <span>
              {isSchool
                ? 'BaanPakKru · บ้านพักครู (Teacher Relief & School System)'
                : `${brand.brandNameTh} · ${brand.subtitleTh}`}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold transition-colors cursor-pointer"
          >
            {lang === 'th' ? 'ปิดคู่มือ' : 'Close Guide'}
          </button>
        </>
      }
    >

        {/* Dedicated In-Module View Switcher: Hand-Holding Playbooks / Student / Teacher / All Modules */}
        <div className="px-5 py-2.5 border-b border-[var(--color-border)] bg-[var(--color-card)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setRoleView('playbooks')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                roleView === 'playbooks'
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-xs'
                  : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] text-[var(--color-text-body)] hover:border-[var(--color-primary)]'
              }`}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'th' ? 'นำทางจับมือทำทีละขั้น' : 'Hand-Holding Playbooks'}</span>
            </button>

            <button
              type="button"
              onClick={() => setRoleView('student')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                roleView === 'student'
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-xs'
                  : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] text-[var(--color-text-body)] hover:border-[var(--color-primary)]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'th' ? `คู่มือ${terms.member} (ภาพประกอบ)` : `${terms.member} Guide`}</span>
            </button>

            <button
              type="button"
              onClick={() => setRoleView('teacher')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                roleView === 'teacher'
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-xs'
                  : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] text-[var(--color-text-body)] hover:border-[var(--color-primary)]'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'th' ? (isSchool ? 'คู่มือคุณครู (ภาพประกอบ)' : `คู่มือ${terms.leader} (ภาพประกอบ)`) : `${terms.leader} Guide`}</span>
            </button>

            <button
              type="button"
              onClick={() => setRoleView('all')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                roleView === 'all'
                  ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white shadow-xs'
                  : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] text-[var(--color-text-body)] hover:border-[var(--color-primary)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'th' ? 'เจาะลึกทุกโมดูล' : 'All Modules Reference'}</span>
            </button>
          </div>

          <span className="text-[11px] text-[var(--color-text-muted)] hidden sm:inline">
            {lang === 'th'
              ? 'กดเริ่มนำทางเพื่อให้ระบบเปิดหน้าจอจริงและชี้จุดทีละขั้น'
              : 'Launch any playbook or module tour for live on-screen spotlighting.'}
          </span>
        </div>

        {/* Content Body: Hand-Holding Playbooks / Illustrated Role Guide / Module Directory */}
        {roleView === 'playbooks' && activePlaybook ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* Playbook Role Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {GUIDED_PLAYBOOKS.map((pb) => {
                const isSelected = pb.id === activePlaybook.id;
                const isRecommended = pb.audienceRoles.includes(currentRole);
                return (
                  <button
                    key={pb.id}
                    type="button"
                    onClick={() => setSelectedPlaybookId(pb.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isSelected
                        ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)] shadow-xs'
                        : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-primary-text)] truncate">
                        {lang === 'th' ? adaptOrgCopy(pb.roleTagTh) : pb.roleTagEn}
                      </span>
                      {isRecommended && (
                        <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          {lang === 'th' ? 'แนะนำ' : 'For you'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-[var(--color-text-title)] leading-snug">
                      {lang === 'th' ? adaptOrgCopy(pb.titleTh) : pb.titleEn}
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--color-text-muted)] tabular-nums">
                      <span>{pb.steps.length} {lang === 'th' ? 'ขั้นตอน' : 'stages'}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        ~{pb.estimatedMinutes} {lang === 'th' ? 'นาที' : 'min'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Playbook Hero & Launch Button */}
            <div className="rounded-2xl border border-[var(--color-primary)]/40 bg-[var(--color-primary-light)]/50 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-[var(--color-primary)] text-white">
                    <Compass className="w-3 h-3" />
                    <span>{lang === 'th' ? adaptOrgCopy(activePlaybook.roleTagTh) : activePlaybook.roleTagEn}</span>
                  </span>
                  <span className="text-xs text-[var(--color-text-muted)] font-semibold tabular-nums">
                    {activePlaybook.steps.length} {lang === 'th' ? 'ด่านต่อเนื่อง' : 'sequential stages'}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--color-text-title)]">
                  {lang === 'th' ? adaptOrgCopy(activePlaybook.titleTh) : activePlaybook.titleEn}
                </h3>
                <p className="text-xs text-[var(--color-text-body)] leading-relaxed">
                  {lang === 'th' ? adaptOrgCopy(activePlaybook.subtitleTh) : activePlaybook.subtitleEn}
                </p>
              </div>

              {guideTour && (
                <button
                  type="button"
                  onClick={() => {
                    guideTour.startPlaybook(activePlaybook.id, 0);
                    onClose();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold shadow-md transition cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Play className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'th'
                      ? 'เริ่มนำทางจับมือทำตั้งแต่ขั้นที่ 1'
                      : 'Start Guided Walkthrough'}
                  </span>
                </button>
              )}
            </div>

            {/* Numbered Stage Breakdown */}
            <div className="space-y-3">
              {activePlaybook.steps.map((stage, idx) => {
                const items = lang === 'th' ? stage.checklistTh : stage.checklistEn;
                return (
                  <div
                    key={stage.id}
                    className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-[var(--color-primary)] text-white font-extrabold text-sm flex items-center justify-center shrink-0 tabular-nums">
                        {idx + 1}
                      </div>
                      <div className="space-y-2 min-w-0">
                        <div>
                          <h4 className="text-sm font-bold text-[var(--color-text-title)]">
                            {lang === 'th' ? adaptOrgCopy(stage.titleTh) : stage.titleEn}
                          </h4>
                          <p className="text-xs text-[var(--color-text-body)] mt-0.5 leading-relaxed">
                            {lang === 'th' ? adaptOrgCopy(stage.summaryTh) : stage.summaryEn}
                          </p>
                        </div>
                        <ul className="space-y-1">
                          {items.map((line, lineIdx) => (
                            <li
                              key={lineIdx}
                              className="flex items-start gap-2 text-xs text-[var(--color-text-body)]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span>{lang === 'th' ? adaptOrgCopy(line) : line}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                      {guideTour ? (
                        <button
                          type="button"
                          onClick={() => {
                            guideTour.startPlaybook(activePlaybook.id, idx);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)] hover:text-white text-[var(--color-primary-text)] text-xs font-bold transition cursor-pointer whitespace-nowrap"
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'th' ? 'เปิดหน้านี้พร้อมชี้จุด' : 'Open & Spotlight'}
                          </span>
                        </button>
                      ) : onNavigateToModule ? (
                        <button
                          type="button"
                          onClick={() => {
                            onNavigateToModule(stage.moduleId);
                            onClose();
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
                        >
                          <span>{lang === 'th' ? 'ไปที่หน้านี้' : 'Open'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : roleView !== 'all' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] flex items-center justify-center shrink-0">
                  <Lightbulb className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold text-[var(--color-text-title)]">
                    {roleView === 'student'
                      ? lang === 'th'
                        ? `คู่มือการใช้งานสำหรับ${terms.member} (พร้อมภาพประกอบในโมดูล)`
                        : `${terms.member} In-Module Illustrated Guide`
                      : lang === 'th'
                      ? isSchool
                        ? 'คู่มือการใช้งานสำหรับคุณครู (พร้อมภาพประกอบในโมดูล)'
                        : `คู่มือการใช้งานสำหรับ${terms.leader} (พร้อมภาพประกอบในโมดูล)`
                      : `${terms.leader} In-Module Illustrated Guide`}
                  </h3>
                  <p className="text-xs text-[var(--color-text-body)] mt-0.5">
                    {roleView === 'student'
                      ? lang === 'th'
                        ? isSchool
                          ? 'ครบทุกขั้นตอนตั้งแต่เปิดบัญชี เช็คชื่อ QR รายคาบ ดูตารางเรียน ส่งการบ้าน และเล่นเกมความรู้'
                          : `ครบทุกขั้นตอนตั้งแต่เปิดบัญชี เช็คอิน QR ราย${terms.periodUnit} ดูตารางกิจกรรม ส่ง${terms.task} และร่วมกิจกรรมพัฒนาทักษะ`
                        : `Everything from account activation, QR check-in, and ${terms.lmsTitle} to interactive challenges.`
                      : lang === 'th'
                      ? isSchool
                        ? 'ครบทุกขั้นตอนสำหรับครูผู้สอน: โต๊ะงานครู นำเข้ารายชื่อ Excel พิมพ์บัตร QR สแกนเช็คชื่อ และรายงานเกรด PDF'
                        : `ครบทุกขั้นตอนสำหรับ${terms.leader}: โต๊ะงานประจำวัน นำเข้ารายชื่อ Excel พิมพ์บัตร QR สแกนเช็คอิน และรายงาน${terms.evaluation} PDF`
                      : `Complete ${terms.leader.toLowerCase()} guide: Today’s Desk, CSV import, printable QR passes, scanner, and PDF reports.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoleView('playbooks')}
                className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:border-[var(--color-primary)] text-xs font-bold text-[var(--color-primary-text)] shrink-0 cursor-pointer whitespace-nowrap"
              >
                {lang === 'th' ? 'โหมดนำทางจับมือทำ' : 'Step-by-Step Playbooks'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {activeRoleSteps.map((step) => {
                const tourModuleId = step.targetTab ? resolveTourModuleId(step.targetTab) : '';
                const hasLiveTour = Boolean(tourModuleId && MODULE_GUIDED_TOURS[tourModuleId] && guideTour);
                return (
                <article
                  key={step.id}
                  className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden flex flex-col justify-between shadow-xs"
                >
                  <div>
                    <div className="relative h-44 bg-slate-900 overflow-hidden border-b border-[var(--color-border)]">
                      <img
                        src={step.imageSrc}
                        alt={lang === 'th' ? step.captionTh : step.captionEn}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent p-3">
                        <span className="text-[10px] font-mono font-bold text-blue-300 uppercase">
                          STEP {step.stepNumber}
                        </span>
                        <h4 className="text-sm font-bold text-white leading-snug">
                          {lang === 'th' ? adaptOrgCopy(step.titleTh) : step.titleEn}
                        </h4>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <p className="text-xs text-[var(--color-text-body)] leading-relaxed">
                        {lang === 'th' ? adaptOrgCopy(step.summaryTh) : step.summaryEn}
                      </p>
                      <ul className="space-y-1.5">
                        {(lang === 'th' ? step.detailsTh : step.detailsEn).map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[var(--color-text-body)]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                            <span>{lang === 'th' ? adaptOrgCopy(item) : item}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 flex items-start gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
                        <span>{lang === 'th' ? adaptOrgCopy(step.tipTh) : step.tipEn}</span>
                      </div>
                    </div>
                  </div>

                  {step.targetTab && (onNavigateToModule || hasLiveTour) && (
                    <div className="px-4 py-3 border-t border-[var(--color-border)] bg-[var(--color-card-subtle)] flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--color-text-muted)] truncate">
                        {lang === 'th' ? adaptOrgCopy(step.captionTh) : step.captionEn}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {hasLiveTour && (
                          <button
                            type="button"
                            onClick={() => {
                              guideTour!.startModuleTourAtTarget(tourModuleId);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-primary)] bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)] hover:text-white text-[var(--color-primary-text)] text-xs font-bold transition cursor-pointer whitespace-nowrap"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>{lang === 'th' ? 'นำทางชี้จุด' : 'Spotlight Tour'}</span>
                          </button>
                        )}
                        {onNavigateToModule && (
                          <button
                            type="button"
                            onClick={() => {
                              onNavigateToModule(step.targetTab!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold transition cursor-pointer whitespace-nowrap"
                          >
                            <span>{lang === 'th' ? 'เปิดเมนูนี้' : 'Open Module'}</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </article>
                );
              })}
            </div>
          </div>
        ) : (
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          
          {/* Left Column: Module Selector List */}
          <div className="w-full md:w-72 lg:w-80 border-b md:border-b-0 md:border-r border-[var(--color-border)] bg-[var(--color-card-subtle)] flex flex-col shrink-0">
            {/* Search filter */}
            <div className="p-3 border-b border-[var(--color-border)]">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder={lang === 'th' ? 'ค้นหาคู่มือโมดูล...' : 'Search module guide...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </div>

            {/* List */}
            <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
              <PagedList items={filteredGuides} pageSize={6} renderItem={(guide) => {
                const IconComponent = guide.icon;
                const isSelected = guide.id === selectedModuleId;
                return (
                  <button
                    key={guide.id}
                    onClick={() => setSelectedModuleId(guide.id)}
                    className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[var(--color-primary)] text-white font-bold border-[var(--color-primary)] shadow-sm'
                        : 'text-[var(--color-text-body)] border-transparent hover:text-[var(--color-text-title)] hover:bg-[var(--color-card)]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isSelected ? 'bg-slate-900/35 text-white' : 'bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-primary-text)]'
                      }`}>
                        <IconComponent className="w-3.5 h-3.5" />
                      </div>
                      <span className="truncate">
                        {lang === 'th' ? guide.titleTh.split('(')[0].trim() : guide.titleEn.split('&')[0].trim()}
                      </span>
                    </div>
                    {isSelected && <ChevronRight className="w-3.5 h-3.5 text-white shrink-0 ml-1" />}
                  </button>
                );
              }} />
            </div>
          </div>

          {/* Right Column: Detailed Guide Info */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-3">
            
            {/* Module Title Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[var(--color-primary-light)] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-primary-text)] shrink-0">
                  <ActiveIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? activeGuide.titleTh : activeGuide.titleEn}
                  </h3>
                  <p className="text-xs text-[var(--color-text-body)] mt-0.5">
                    {lang === 'th' ? activeGuide.summaryTh : activeGuide.summaryEn}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
                {guideTour && MODULE_GUIDED_TOURS[resolveTourModuleId(activeGuide.id)] && (
                  <button
                    type="button"
                    onClick={() => {
                      guideTour.startModuleTourAtTarget(resolveTourModuleId(activeGuide.id));
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl border border-[var(--color-primary)] bg-[var(--color-primary-light)] hover:bg-[var(--color-primary)] hover:text-white text-[var(--color-primary-text)] text-xs font-bold flex items-center gap-1.5 shrink-0 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>{lang === 'th' ? 'เริ่มทัวร์ชี้จุดหน้านี้' : 'Spotlight Tour'}</span>
                  </button>
                )}

                {onNavigateToModule && (
                  <button
                    onClick={() => {
                      onNavigateToModule(activeGuide.id);
                      onClose();
                    }}
                    className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 shadow-md transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>{lang === 'th' ? 'ไปที่โมดูลนี้' : 'Open Module'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Applicable Roles */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-[var(--color-text-body)] font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                <span>{lang === 'th' ? 'ผู้มีสิทธิ์ใช้งาน:' : 'Applicable Roles:'}</span>
              </span>
              {activeGuide.roles.map((role) => (
                <span
                  key={role}
                  className="px-2.5 py-0.5 rounded-full bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] text-[11px] font-medium"
                >
                  {role}
                </span>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-2">
              {([
                ['features', lang === 'th' ? 'ฟังก์ชันเด่น' : 'Capabilities'],
                ['steps', lang === 'th' ? 'ขั้นตอน' : 'Steps'],
                ['tips', lang === 'th' ? 'เคล็ดลับ' : 'Tips']
              ] as const).map(([section, label]) => (
                <button key={section} type="button" onClick={() => setGuideSection(section)} className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${guideSection === section ? 'bg-[var(--color-primary)] border-[var(--color-primary)] text-white' : 'bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] border-[var(--color-border)] text-[var(--color-text-body)]'}`}>
                  {label}
                </button>
              ))}
            </div>

            {guideSection === 'features' && (
            <>
            {/* Key Capabilities / Features */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-title)] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-600 dark:text-amber-300" />
                <span>{lang === 'th' ? 'ฟังก์ชันเด่น & ขีดความสามารถหลัก' : 'Key Capabilities'}</span>
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <PagedList items={activeGuide.features} pageSize={3} renderItem={(feat, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-1.5"
                  >
                    <div className="text-xs font-bold text-[var(--color-primary-text)] flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--color-primary)] shrink-0" />
                      <span>{lang === 'th' ? feat.titleTh : feat.titleEn}</span>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-body)] leading-relaxed">
                      {lang === 'th' ? feat.descTh : feat.descEn}
                    </p>
                  </div>
                )} />
              </div>
            </div>
            </>
            )}

            {/* Step-by-Step Instructions */}
            {guideSection === 'steps' && (
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-title)] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-300" />
                <span>{lang === 'th' ? 'ขั้นตอนการใช้งานทีละสเต็ป (Step-by-Step)' : 'How to Use'}</span>
              </h4>

              <div className="space-y-2">
                <PagedList items={activeGuide.steps} pageSize={3} renderItem={(step, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] flex items-start gap-3"
                  >
                    <div className="w-6 h-6 rounded-lg bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[var(--color-text-title)]">
                        {lang === 'th' ? step.titleTh : step.titleEn}
                      </div>
                      <p className="text-xs text-[var(--color-text-body)] leading-relaxed">
                        {lang === 'th' ? step.descTh : step.descEn}
                      </p>
                    </div>
                  </div>
                )} />
              </div>
            </div>
            )}

            {/* Pro Tips & Best Practices */}
            {guideSection === 'tips' && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950 border border-amber-300 dark:border-amber-700 space-y-2">
              <div className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-700 dark:text-amber-300" />
                <span>{lang === 'th' ? 'เคล็ดลับ & คำแนะนำพิเศษ (Pro Tips)' : 'Pro Tips & Recommendations'}</span>
              </div>
              <div className="space-y-1.5 text-xs text-[var(--color-text-body)]">
                <PagedList items={lang === 'th' ? activeGuide.tipsTh : activeGuide.tipsEn} pageSize={3} renderItem={(tip, idx) => (
                  <p key={idx} className="leading-relaxed">
                    {tip}
                  </p>
                )} />
              </div>
            </div>
            )}

          </div>
        </div>
        )}

    </BaseModal>
  );
};
