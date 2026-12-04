import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  QrCode,
  Award,
  BellRing,
  Swords,
  Smartphone,
  FolderGit2,
  Calendar,
  HeartHandshake,
  CreditCard,
  HeartPulse,
  FileCheck2,
  SlidersHorizontal,
  ShieldCheck,
  GraduationCap,
  FlaskConical,
  BrainCircuit,
  Trophy,
  Flame,
  Camera,
  Sparkles,
  Search,
  Mail,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Compass,
  BarChart3,
  BookMarked,
  ClipboardCheck,
  ChevronsUpDown,
  Monitor,
  ShieldAlert,
  MapPin,
  KeyRound,
  Sliders,
  Layers,
  Activity,
  Building2,
  DatabaseBackup,
  MailCheck,
  Package,
  Tag,
  X,
  Sprout,
  Receipt,
  MessageCircle,
  Wallet,
  LucideIcon,
} from 'lucide-react';
import { UserRole, AppLanguage, SchoolFeatureFlags, OrganizationType } from '../../types';
import { isTabEnabledByFeatureFlags } from '../../lib/schoolFeatureFlags';
import { getModuleTone, getCategoryTone, getCategoryGroupMeta } from '../../lib/moduleTheme';
import { getCategoryLabelOverride, getNavLabelOverride, getOrgTerms, normalizeOrganizationType } from '../../lib/orgTerminology';
import { SchoolPolicyId } from '../../lib/schoolPermissions';
import { FutureNavIcon } from '../common/FutureIcon';
import type { SuperAdminSubTab } from '../../features/navigation/useTabNavigation';

export type NavTab =
  | 'super_admin_console'
  | 'super_admin_approvals'
  | 'super_admin_schools'
  | 'super_admin_packages'
  | 'super_admin_promotions'
  | 'super_admin_permissions'
  | 'super_admin_central_exams'
  | 'super_admin_exam_payment'
  | 'super_admin_audit'
  | 'super_admin_backup'
  | 'school_permissions'
  | 'system_settings'
  | 'school_gps'
  | 'admin_student_accounts'
  | 'admin_saas_audit'
  | 'executive_warning'
  | 'realtime_daily'
  | 'executive_monitor'
  | 'obec_executive_dashboard'
  | 'pp6_executive_dashboard'
  | 'admin_superadmin_desk'
  | 'school_operations'
  | 'dashboard'
  | 'students'
  | 'teachers'
  | 'courses'
  | 'timetable'
  | 'homework'
  | 'study_streak'
  | 'career_quest'
  | 'socratic_tutor'
  | 'realworld_quests'
  | 'ai_diagnostic'
  | 'attendance'
  | 'mobile_checkin'
  | 'behavior_sdq'
  | 'student_id_cards'
  | 'infirmary'
  | 'subject_labs'
  | 'games'
  | 'school_farm'
  | 'boss_raid'
  | 'hall_of_fame'
  | 'portfolio'
  | 'gradebook'
  | 'student_development_book'
  | 'qualitative_summary'
  | 'central_exam_hub'
  | 'report_insights'
  | 'announcements'
  | 'tuition_billing'
  | 'hr_payroll'
  | 'parent_chat';

export type NavCategoryId =
  | 'super_admin'
  | 'dev_platform'
  | 'dev_saas'
  | 'dev_infra'
  | 'daily_work'
  | 'academic_setup'
  | 'report_monitor'
  | 'student_care'
  | 'innovation'
  | 'administration';

interface SidebarProps {
  currentTab: NavTab;
  setCurrentTab: (tab: NavTab) => void;
  currentRole: UserRole;
  isSuperAdminSchoolView: boolean;
  canSwitchAdminTeacherMode?: boolean;
  onSwitchOperationalRole?: (nextRole: 'admin' | 'teacher') => void;
  activeSettingsSubTab?: string;
  activeDashboardSubTab?: string;
  activeSuperAdminSubTab?: SuperAdminSubTab;
  studentsCount: number;
  coursesCount: number;
  teachersCount?: number;
  coordinationUnreadCount?: number;
  unclaimedCentralPacksCount?: number;
  featureFlags?: SchoolFeatureFlags;
  schoolPermissions?: Record<SchoolPolicyId, boolean>;
  lang: AppLanguage;
  desktopCollapsed?: boolean;
  onToggleDesktopCollapse?: () => void;
  adminSimplifiedView?: boolean;
  onToggleAdminSimplifiedView?: () => void;
  showAllModulesByDefault?: boolean;
  organizationType?: OrganizationType;
}

export interface NavItemDef {
  id: NavTab;
  labelTh: string;
  labelEn: string;
  shortLabelTh?: string;
  shortLabelEn?: string;
  icon: LucideIcon;
  badge?: string | null;
  roles: UserRole[];
}

export interface NavCategoryDef {
  id: NavCategoryId;
  labelTh: string;
  labelEn: string;
  helperTh?: string;
  helperEn?: string;
  shortLabelTh: string;
  shortLabelEn: string;
  icon: LucideIcon;
  badge?: string;
  items: NavItemDef[];
}

// Focused daily teaching tools for Teachers (keeps student arcade & executive reports tucked away)
const FOCUS_TEACHER_TABS = new Set<NavTab>([
  'dashboard',
  'realtime_daily',
  'gradebook',
  'timetable',
  'courses',
  'students',
  'attendance',
  'mobile_checkin',
  'homework',
  'central_exam_hub',
  'behavior_sdq',
  'announcements',
  'parent_chat',
  'hr_payroll',
  'school_operations',
]);

// Focused school administration tools for Admins (removes duplicate sub-tab links & student arcade)
const ADMIN_FOCUS_TABS = new Set<NavTab>([
  'dashboard',
  'realtime_daily',
  'gradebook',
  'students',
  'teachers',
  'courses',
  'timetable',
  'homework',
  'central_exam_hub',
  'executive_monitor',
  'executive_warning',
  'attendance',
  'mobile_checkin',
  'behavior_sdq',
  'infirmary',
  'announcements',
  'parent_chat',
  'tuition_billing',
  'hr_payroll',
  'school_operations',
  'system_settings',
  'admin_superadmin_desk',
]);

// Simplified View tabs for Admin dashboard (hides technical settings & executive tools, keeping core operations)
const ADMIN_SIMPLIFIED_TABS = new Set<NavTab>([
  'dashboard',
  'gradebook',
  'students',
  'teachers',
  'courses',
  'timetable',
  'attendance',
  'mobile_checkin',
  'homework',
  'announcements',
  'parent_chat',
  'tuition_billing',
  'hr_payroll',
]);

const ARCADE_TABS = new Set<NavTab>(['games', 'school_farm', 'boss_raid', 'study_streak', 'hall_of_fame']);
// Settings & executive report sub-routes remain searchable via sidebar search and global Cmd+K, without cluttering the default tree
const SETTINGS_DEEP_LINK_TABS = new Set<NavTab>([
  'school_permissions',
  'school_gps',
  'admin_student_accounts',
  'admin_saas_audit',
]);
const REPORT_DEEP_LINK_TABS = new Set<NavTab>([
  'obec_executive_dashboard',
  'pp6_executive_dashboard',
  'report_insights',
]);
// Sub-experiences unified inside GeminIsland 3D remain searchable via search/Cmd+K without cluttering the sidebar
const UNIFIED_ISLAND_SUB_TABS = new Set<NavTab>([
  'school_farm',
  'boss_raid',
  'study_streak',
  'subject_labs',
  'hall_of_fame',
]);
const SIDEBAR_FOCUS_STORAGE_KEY = 'baanpakkru_sidebar_focus_mode';

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  currentRole,
  isSuperAdminSchoolView,
  activeSettingsSubTab,
  activeDashboardSubTab,
  activeSuperAdminSubTab = 'approvals',
  studentsCount,
  coursesCount,
  teachersCount = 0,
  coordinationUnreadCount = 0,
  unclaimedCentralPacksCount = 0,
  featureFlags,
  schoolPermissions,
  lang,
  desktopCollapsed = false,
  onToggleDesktopCollapse,
  adminSimplifiedView = false,
  onToggleAdminSimplifiedView,
  showAllModulesByDefault = false,
  organizationType = 'school',
}) => {
  const [searchFilter, setSearchFilter] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const isDeveloperPlatformMode = currentRole === 'super_admin' && !isSuperAdminSchoolView;
  const isSimplifiedAdmin = currentRole === 'admin' && adminSimplifiedView;
  const supportsFocusMode = (currentRole === 'teacher' || currentRole === 'admin') && !isSimplifiedAdmin;
  const focusStorageKey = currentRole === 'teacher'
    ? SIDEBAR_FOCUS_STORAGE_KEY
    : `${SIDEBAR_FOCUS_STORAGE_KEY}_${currentRole}`;
  const focusTabs = isSimplifiedAdmin
    ? ADMIN_SIMPLIFIED_TABS
    : currentRole === 'admin'
      ? ADMIN_FOCUS_TABS
      : FOCUS_TEACHER_TABS;

  const [focusMode, setFocusMode] = useState<boolean>(() => {
    if (!supportsFocusMode) return false;
    if (showAllModulesByDefault) return false;
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(focusStorageKey);
      if (saved === '1') return true;
      if (saved === '0') return false;
    }
    return true;
  });

  useEffect(() => {
    if (!supportsFocusMode) {
      setFocusMode(false);
      return;
    }
    if (showAllModulesByDefault) {
      setFocusMode(false);
      return;
    }
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(focusStorageKey);
      if (saved === '1') setFocusMode(true);
      else if (saved === '0') setFocusMode(false);
      else setFocusMode(true);
    }
  }, [focusStorageKey, supportsFocusMode, showAllModulesByDefault]);

  const setFocusModeState = (next: boolean) => {
    setFocusMode(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(focusStorageKey, next ? '1' : '0');
      } catch {
        // ignore storage failure
      }
    }
  };

  const toggleFocusMode = () => {
    setFocusModeState(!focusMode);
  };

  const isAllowedBySchoolPolicy = (tabId: NavTab): boolean => {
    if (!schoolPermissions) return true;
    if (currentRole === 'student') {
      if ((tabId === 'attendance' || tabId === 'mobile_checkin') && schoolPermissions.student_self_checkin === false) return false;
      if (ARCADE_TABS.has(tabId) && schoolPermissions.student_treasure_game === false) return false;
      if (tabId === 'homework' && schoolPermissions.student_submit_homework === false) return false;
      if (tabId === 'portfolio' && schoolPermissions.student_upload_portfolio === false) return false;
      if (tabId === 'gradebook' && schoolPermissions.student_view_grades === false) return false;
    }
    if (currentRole === 'teacher') {
      if (tabId === 'behavior_sdq' && schoolPermissions.teacher_sdq_screening === false) return false;
      if (tabId === 'infirmary' && schoolPermissions.teacher_infirmary_access === false) return false;
      if ((tabId === 'attendance' || tabId === 'mobile_checkin') && schoolPermissions.teacher_attendance === false) return false;
      if (tabId === 'homework' && schoolPermissions.teacher_homework === false) return false;
    }
    return true;
  };

  // Master Categories Definition
  const categories: NavCategoryDef[] = useMemo(() => {
    const list: NavCategoryDef[] = [];

    const resolvedOrgType = normalizeOrganizationType(organizationType);
    const orgTerms = getOrgTerms(resolvedOrgType, lang);
    const isSchoolOrg = resolvedOrgType === 'school';

    if (isDeveloperPlatformMode) {
      list.push({
        id: 'dev_platform',
        labelTh: 'แพลตฟอร์ม & กำกับดูแลระบบ',
        labelEn: 'Platform & Governance',
        helperTh: 'อนุมัติองค์กร/สถานศึกษา ตรวจสอบผู้เช่า สิทธิ์มาตรฐาน และ Audit Log',
        helperEn: 'Approvals, tenants, RBAC policies & system audit',
        shortLabelTh: 'แพลตฟอร์ม',
        shortLabelEn: 'Platform',
        icon: ShieldCheck,
        items: [
          {
            id: 'super_admin_approvals',
            labelTh: 'อนุมัติเปิดใช้องค์กรใหม่',
            labelEn: 'Tenant Approvals',
            shortLabelTh: 'อนุมัติ',
            shortLabelEn: 'Approvals',
            icon: MailCheck,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_schools',
            labelTh: 'องค์กร / สถานศึกษาในระบบ',
            labelEn: 'Tenants & Inspection',
            shortLabelTh: 'องค์กร',
            shortLabelEn: 'Orgs',
            icon: Building2,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_permissions',
            labelTh: 'สิทธิ์มาตรฐาน & บัญชีผู้ใช้',
            labelEn: 'RBAC & Accounts',
            shortLabelTh: 'สิทธิ์/บัญชี',
            shortLabelEn: 'RBAC',
            icon: KeyRound,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_audit',
            labelTh: 'Audit Log ส่วนกลางทั้งระบบ',
            labelEn: 'Global Audit Log',
            shortLabelTh: 'Audit',
            shortLabelEn: 'Audit',
            icon: ShieldAlert,
            roles: ['super_admin'],
          },
        ],
      });

      list.push({
        id: 'dev_saas',
        labelTh: 'SaaS แพ็กเกจ คลังข้อสอบ & รายได้',
        labelEn: 'SaaS, Exam Bank & Billing',
        helperTh: 'จัดการแพ็กเกจระดับ 1–4 โปรโมชัน คลังข้อสอบกลาง และ PromptPay',
        helperEn: 'Tiers, promotions, central exam packs & PromptPay',
        shortLabelTh: 'SaaS',
        shortLabelEn: 'SaaS',
        icon: Package,
        items: [
          {
            id: 'super_admin_packages',
            labelTh: 'แพ็กเกจ SaaS & Feature Flags',
            labelEn: 'SaaS Packages & Flags',
            shortLabelTh: 'แพ็กเกจ',
            shortLabelEn: 'Packages',
            icon: Package,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_promotions',
            labelTh: 'โปรโมชัน & สัญญาสมาชิก',
            labelEn: 'Promotions & Plans',
            shortLabelTh: 'โปรโมชัน',
            shortLabelEn: 'Promos',
            icon: Tag,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_central_exams',
            labelTh: 'คลังข้อสอบกลาง (ผู้พัฒนา)',
            labelEn: 'Central Exam Bank',
            shortLabelTh: 'ข้อสอบกลาง',
            shortLabelEn: 'Exams',
            icon: BookOpen,
            roles: ['super_admin'],
          },
          {
            id: 'super_admin_exam_payment',
            labelTh: 'ตั้งค่ารับเงิน PromptPay',
            labelEn: 'PromptPay Settings',
            shortLabelTh: 'PromptPay',
            shortLabelEn: 'Payment',
            icon: CreditCard,
            roles: ['super_admin'],
          },
        ],
      });

      list.push({
        id: 'dev_infra',
        labelTh: 'โครงสร้างพื้นฐาน & ประสานงาน',
        labelEn: 'Infrastructure & Support',
        helperTh: 'สำรอง/กู้คืนข้อมูลในเครื่องและตอบกลับองค์กร/สถานศึกษา',
        helperEn: 'Local data backups & tenant support desk',
        shortLabelTh: 'ระบบ/ดูแล',
        shortLabelEn: 'Infra',
        icon: DatabaseBackup,
        items: [
          {
            id: 'super_admin_backup',
            labelTh: 'สำรองและกู้คืนไฟล์ในเครื่อง',
            labelEn: 'Local Backup & Restore',
            shortLabelTh: 'Backup',
            shortLabelEn: 'Backup',
            icon: DatabaseBackup,
            roles: ['super_admin'],
          },
          {
            id: 'admin_superadmin_desk',
            labelTh: 'กล่องประสานงานองค์กรทุกแห่ง',
            labelEn: 'Tenant Coordination Desk',
            shortLabelTh: 'ประสานงาน',
            shortLabelEn: 'Desk',
            icon: Mail,
            badge: coordinationUnreadCount > 0 ? `${coordinationUnreadCount} ใหม่` : null,
            roles: ['super_admin'],
          },
        ],
      });

      return list;
    }

    if (currentRole === 'super_admin') {
      list.push({
        id: 'super_admin',
        labelTh: 'โหมดผู้พัฒนาระบบ (แม่ข่าย)',
        labelEn: 'Developer Console',
        shortLabelTh: 'แม่ข่าย',
        shortLabelEn: 'Master',
        icon: ShieldCheck,
        items: [
          {
            id: 'super_admin_console',
            labelTh: isSuperAdminSchoolView
              ? `ออกจากโหมด${orgTerms.orgUnit} (กลับหน้าผู้พัฒนา)`
              : 'ศูนย์ควบคุมระบบแม่ข่าย',
            labelEn: isSuperAdminSchoolView
              ? `Exit ${orgTerms.orgUnit} View (Developer)`
              : 'System Control Center',
            icon: ShieldCheck,
            roles: ['super_admin'],
          },
          {
            id: 'admin_superadmin_desk',
            labelTh: `แชต/จดหมายประสานงาน${orgTerms.orgUnit}`,
            labelEn: `${orgTerms.orgUnit} Urgent Desk`,
            icon: Mail,
            badge: coordinationUnreadCount > 0 ? `${coordinationUnreadCount} ใหม่` : null,
            roles: ['super_admin'],
          },
        ],
      });
    }

    // Setup and registry work is usually done at the start of a term or when records change.
    list.push({
      id: 'academic_setup',
      labelTh: 'ทะเบียนและเตรียมภาคเรียน',
      labelEn: 'Registry & Term Setup',
      helperTh: isSchoolOrg
        ? 'ทำตอนเปิดเทอม หรือเมื่อข้อมูลเปลี่ยน'
        : `จัดการทะเบียน${orgTerms.memberPlural} ${orgTerms.leaderPlural} และ${orgTerms.course}`,
      helperEn: isSchoolOrg
        ? 'Start of term or when records change'
        : `Manage ${orgTerms.memberPlural.toLowerCase()}, ${orgTerms.leaderPlural.toLowerCase()} & programs`,
      shortLabelTh: 'ทะเบียน',
      shortLabelEn: 'Registry',
      icon: Users,
      items: [
        {
          id: 'students',
          labelTh: 'ทะเบียนนักเรียน',
          labelEn: 'Student Registry',
          shortLabelTh: 'นักเรียน',
          shortLabelEn: 'Students',
          icon: Users,
          badge: studentsCount > 0 ? `${studentsCount}` : null,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'teachers',
          labelTh: 'บุคลากรและครู',
          labelEn: 'Faculty & Staff',
          shortLabelTh: 'บุคลากร',
          shortLabelEn: 'Faculty',
          icon: GraduationCap,
          badge: teachersCount > 0 ? `${teachersCount}` : null,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'courses',
          labelTh: 'รายวิชา & หลักสูตร',
          labelEn: 'Courses & Curriculum',
          shortLabelTh: 'รายวิชา',
          shortLabelEn: 'Courses',
          icon: BookOpen,
          badge: coursesCount > 0 ? `${coursesCount}` : null,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'central_exam_hub',
          labelTh: 'คลังข้อสอบกลาง (ตามรอบ)',
          labelEn: 'Central Exam Hub',
          icon: BookOpen,
          badge: unclaimedCentralPacksCount > 0 ? `${unclaimedCentralPacksCount} ใหม่` : null,
          roles: ['super_admin', 'admin', 'teacher'],
        },
      ],
    });

    // Daily workflow, ordered from preparing the day through attendance and follow-up.
    list.push({
      id: 'daily_work',
      labelTh: 'งานประจำวัน',
      labelEn: 'Daily Work',
      helperTh: isSchoolOrg ? 'ดูตาราง → เช็คชื่อ → บันทึก/ติดตามงาน' : `ดูตาราง → ${orgTerms.attendanceTitle} → ${orgTerms.evaluation}`,
      helperEn: isSchoolOrg ? 'Schedule → attendance → grades and follow-up' : `Schedule → check-in → ${orgTerms.evaluation.toLowerCase()}`,
      shortLabelTh: 'งานประจำ',
      shortLabelEn: 'Daily',
      icon: Calendar,
      items: [
        {
          id: 'timetable',
          labelTh: 'ตารางเรียน & ตารางสอนวันนี้',
          labelEn: 'Today’s Timetable',
          shortLabelTh: 'ตาราง',
          shortLabelEn: 'Schedule',
          icon: Calendar,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
        {
          id: 'attendance',
          labelTh: 'เช็คชื่อเข้า/ออกโรงเรียน',
          labelEn: 'School Check-in / Out',
          shortLabelTh: 'เช็กชื่อ',
          shortLabelEn: 'Check-in',
          icon: QrCode,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'gradebook',
          labelTh: 'บันทึกคะแนน & ตัวชี้วัด',
          labelEn: 'Grades & Learning Indicators',
          shortLabelTh: 'คะแนน',
          shortLabelEn: 'Grades',
          icon: Award,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
        {
          id: 'homework',
          labelTh: 'การบ้าน & ภาระงาน',
          labelEn: 'Homework & Tasks',
          shortLabelTh: 'การบ้าน',
          shortLabelEn: 'Tasks',
          icon: FileCheck2,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
        {
          id: 'announcements',
          labelTh: 'ข่าวสาร & ประกาศโรงเรียน',
          labelEn: 'Announcements & News',
          shortLabelTh: 'ประกาศ',
          shortLabelEn: 'News',
          icon: BellRing,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
        {
          id: 'parent_chat',
          labelTh: 'แชทครู–ผู้ปกครอง & นัดหมาย',
          labelEn: 'Parent Chat & Appointments',
          shortLabelTh: 'แชทผู้ปกครอง',
          shortLabelEn: 'Parent Chat',
          icon: MessageCircle,
          roles: ['super_admin', 'admin', 'teacher', 'parent'],
        },
      ],
    });

    // Student care tools are for cases, reviews, and periodic screening.
    list.push({
      id: 'student_care',
      labelTh: 'ดูแลช่วยเหลือนักเรียน',
      labelEn: 'Student Support',
      helperTh: isSchoolOrg ? 'ใช้เมื่อมีเคส หรือถึงรอบคัดกรอง' : `ข้อมูลประจำตัว สวัสดิการ & ดูแล${orgTerms.memberPlural}`,
      helperEn: isSchoolOrg ? 'As cases arise or during screening periods' : `${orgTerms.member} ID, wellness & conduct`,
      shortLabelTh: 'ดูแล',
      shortLabelEn: 'Care',
      icon: HeartPulse,
      items: [
        {
          id: 'behavior_sdq',
          labelTh: 'ดูแลช่วยเหลือนักเรียน & SDQ',
          labelEn: 'Student Care & SDQ',
          icon: HeartHandshake,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'infirmary',
          labelTh: 'ห้องพยาบาล & เวชระเบียน',
          labelEn: 'Infirmary Clinic',
          icon: HeartPulse,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'student_id_cards',
          labelTh: 'บัตรนักเรียนดิจิทัล',
          labelEn: 'Digital Student ID',
          shortLabelTh: 'บัตร',
          shortLabelEn: 'ID Card',
          icon: CreditCard,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
      ],
    });

    // System administration is intentionally kept below everyday workflows.
    list.push({
      id: 'administration',
      labelTh: 'ตั้งค่าและควบคุมระบบ',
      labelEn: 'System Administration',
      helperTh: 'ตั้งครั้งแรก หรือเมื่อมีการเปลี่ยนแปลง',
      helperEn: 'Initial setup or when configuration changes',
      shortLabelTh: 'ตั้งค่า',
      shortLabelEn: 'Admin',
      icon: SlidersHorizontal,
      items: [
        {
          id: 'hr_payroll',
          labelTh: 'HR เงินเดือน OT · สวัสดิการ & โบนัส',
          labelEn: 'HR, Payroll, OT & Bonus',
          shortLabelTh: 'เงินเดือน/HR',
          shortLabelEn: 'HR Payroll',
          icon: Wallet,
          roles:
            resolvedOrgType === 'company' || resolvedOrgType === 'government'
              ? ['super_admin', 'admin', 'teacher', 'student']
              : ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'tuition_billing',
          labelTh: 'ค่าเทอม & ใบเสร็จ e-Receipt',
          labelEn: 'Tuition Billing & e-Receipt',
          shortLabelTh: 'ค่าเทอม',
          shortLabelEn: 'Tuition',
          icon: Receipt,
          roles: ['super_admin', 'admin', 'parent'],
        },
        {
          id: 'school_operations',
          labelTh: 'ห้องสมุด · พัสดุ · รับสมัครนักเรียน',
          labelEn: 'Library, Assets & Admissions',
          shortLabelTh: 'สนับสนุนฯ',
          shortLabelEn: 'Ops',
          icon: Package,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'system_settings',
          labelTh: focusMode && supportsFocusMode ? 'ตั้งค่าระบบ (GPS · สิทธิ์ · เวลา)' : 'ศูนย์ควบคุมระบบโรงเรียน',
          labelEn: focusMode && supportsFocusMode ? 'School Settings & Control' : 'System Control Center',
          shortLabelTh: 'คุมระบบ',
          shortLabelEn: 'Control',
          icon: SlidersHorizontal,
          roles: ['super_admin', 'admin'],
        },
        {
          id: 'admin_superadmin_desk',
          labelTh: 'จดหมายประสานงานส่วนกลาง',
          labelEn: 'Super Admin Desk',
          icon: Mail,
          badge: coordinationUnreadCount > 0 ? `${coordinationUnreadCount} ใหม่` : null,
          roles: ['admin'],
        },
        // Secondary deep-link shortcuts (visible only when All Menus is expanded or via Search)
        {
          id: 'school_permissions',
          labelTh: 'สิทธิ์บทบาท & การเข้าถึง',
          labelEn: 'Roles & Permissions',
          icon: ShieldCheck,
          roles: ['super_admin', 'admin'],
        },
        {
          id: 'school_gps',
          labelTh: 'พิกัด GPS & จุดสแกนประตู',
          labelEn: 'School GPS & Gates',
          icon: MapPin,
          roles: ['super_admin', 'admin'],
        },
        {
          id: 'admin_student_accounts',
          labelTh: 'บัญชีนักเรียน & ลิงก์ล็อกอิน',
          labelEn: 'Student Accounts & Login',
          icon: KeyRound,
          roles: ['super_admin', 'admin'],
        },
        {
          id: 'admin_saas_audit',
          labelTh: 'แพ็กเกจ สิทธิ์ AI & Audit Log',
          labelEn: 'Packages, AI & Audit Log',
          icon: Sliders,
          roles: ['super_admin', 'admin'],
        },
      ],
    });

    // Periodic reports and quality monitoring.
    list.push({
      id: 'report_monitor',
      labelTh: 'รายงานและติดตามคุณภาพ',
      labelEn: 'Reports & Quality Monitoring',
      helperTh: isSchoolOrg ? 'ทบทวนรายเดือน / รายภาคเรียน' : `สรุปรายวัน รายเดือน และ${orgTerms.termSemesterLabel}`,
      helperEn: isSchoolOrg ? 'Review monthly or each term' : 'Review daily, monthly, or each cycle',
      shortLabelTh: 'รายงาน',
      shortLabelEn: 'Reports',
      icon: BarChart3,
      items: [
        {
          id: 'realtime_daily',
          labelTh: 'ภาพรวมเรียลไทม์ประจำวัน (Live)',
          labelEn: 'Real-Time Daily Operations',
          shortLabelTh: 'เรียลไทม์วันนี้',
          shortLabelEn: 'Live Daily',
          icon: Activity,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'executive_monitor',
          labelTh: focusMode && supportsFocusMode ? 'รายงานผู้บริหาร & สพฐ.' : 'รายงานผู้บริหารและ สพฐ.',
          labelEn: 'Executive & OBEC Reports',
          icon: Monitor,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'executive_warning',
          labelTh: 'ติดตามนักเรียนกลุ่มเสี่ยง (EWS)',
          labelEn: 'At-Risk Student Monitor (EWS)',
          icon: ShieldAlert,
          roles: ['super_admin', 'admin'],
        },
        {
          id: 'obec_executive_dashboard',
          labelTh: 'ประเมินผล 8 กลุ่มสาระฯ (สพฐ.)',
          labelEn: 'OBEC 8-Area Analytics',
          icon: BarChart3,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'pp6_executive_dashboard',
          labelTh: 'ภาพรวมคุณภาพ ปพ.6 (ผู้บริหาร)',
          labelEn: 'OBEC Pp.6 Executive',
          icon: GraduationCap,
          roles: ['super_admin', 'admin', 'teacher'],
        },
        {
          id: 'report_insights',
          labelTh: 'รายงานสถิติ & กราฟสรุปผล',
          labelEn: 'Analytics & Charts Report',
          icon: BarChart3,
          roles: ['super_admin', 'admin', 'teacher'],
        },
      ],
    });

    // Optional enrichment and AI modules.
    list.push({
      id: 'innovation',
      labelTh: 'กิจกรรมเสริมและ AI',
      labelEn: 'Enrichment & AI',
      helperTh: isSchoolOrg ? 'ใช้เสริมตามแผนการเรียนรู้' : 'เครื่องมือ AI อบรม และกิจกรรมเสริมทักษะ',
      helperEn: isSchoolOrg ? 'Use as learning extensions' : 'AI mentor, training & skill enrichment',
      shortLabelTh: 'กิจกรรม',
      shortLabelEn: 'Arcade',
      icon: Sparkles,
      items: [
        {
          id: 'career_quest',
          labelTh: 'เส้นทางอาชีพ (Career Quest AI)',
          labelEn: 'Career Quest AI',
          shortLabelTh: 'อาชีพ AI',
          shortLabelEn: 'Career',
          icon: Compass,
          badge: 'AI',
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'socratic_tutor',
          labelTh: 'ติวเตอร์ปัญญาประดิษฐ์',
          labelEn: 'AI Socratic Tutor',
          icon: Sparkles,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'ai_diagnostic',
          labelTh: 'วิเคราะห์ทักษะ & เสริมจุดแข็ง',
          labelEn: 'Skill Diagnostics',
          icon: BrainCircuit,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'portfolio',
          labelTh: 'แฟ้มผลงานดิจิทัล',
          labelEn: 'Digital Portfolio',
          icon: FolderGit2,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        },
        {
          id: 'games',
          labelTh: 'LifeTown 3D',
          labelEn: 'LifeTown 3D',
          shortLabelTh: 'LifeTown',
          shortLabelEn: 'LifeTown',
          icon: Swords,
          badge: '3D',
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'subject_labs',
          labelTh: 'ห้องปฏิบัติการเสมือนจริง',
          labelEn: 'Virtual Subject Labs',
          icon: FlaskConical,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'realworld_quests',
          labelTh: 'เควสต์การเรียนรู้จากภาพถ่าย',
          labelEn: 'Real-World Visual Quests',
          icon: Camera,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'study_streak',
          labelTh: 'สตรีคประจำวัน & ภารกิจการเรียน',
          labelEn: 'Daily Study Streak',
          icon: Flame,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'boss_raid',
          labelTh: 'ภารกิจแก้โจทย์ท้าทายกลุ่ม',
          labelEn: 'Co-op Challenge Quest',
          icon: Swords,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'school_farm',
          labelTh: 'สวนหลังบ้าน LifeTown 3D',
          labelEn: 'LifeTown 3D Backyard',
          shortLabelTh: 'บ้าน & สวน',
          shortLabelEn: 'My Yard',
          icon: Sprout,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
        {
          id: 'hall_of_fame',
          labelTh: 'หอเกียรติยศ & เกียรติบัตร',
          labelEn: 'Hall of Fame & Certs',
          icon: Trophy,
          roles: ['super_admin', 'admin', 'teacher', 'student'],
        },
      ],
    });

    const categoryOrder: NavCategoryId[] = [
      'super_admin',
      'daily_work',
      'academic_setup',
      'student_care',
      'report_monitor',
      'administration',
      'innovation',
    ];
    return list.sort((a, b) => categoryOrder.indexOf(a.id) - categoryOrder.indexOf(b.id));
  }, [
    isDeveloperPlatformMode,
    currentRole,
    isSuperAdminSchoolView,
    studentsCount,
    teachersCount,
    coursesCount,
    coordinationUnreadCount,
    unclaimedCentralPacksCount,
    focusMode,
    supportsFocusMode,
    organizationType,
    lang,
  ]);

  // Resolve visual active tab in Sidebar
  const resolvedSidebarActiveTab: NavTab = useMemo(() => {
    if (isDeveloperPlatformMode && currentTab === 'super_admin_console') {
      const subTabMap: Record<SuperAdminSubTab, NavTab> = {
        approvals: 'super_admin_approvals',
        schools: 'super_admin_schools',
        packages: 'super_admin_packages',
        promotions: 'super_admin_promotions',
        permissions: 'super_admin_permissions',
        central_exams: 'super_admin_central_exams',
        exam_payment: 'super_admin_exam_payment',
        audit_logs: 'super_admin_audit',
      };
      return subTabMap[activeSuperAdminSubTab] || 'super_admin_approvals';
    }
    if (currentTab === 'dashboard') {
      if (activeDashboardSubTab === 'realtime_daily') return 'realtime_daily';
      if (activeDashboardSubTab === 'executive_monitor') return 'executive_monitor';
      if (activeDashboardSubTab === 'obec_learning_areas') {
        return focusMode && supportsFocusMode ? 'executive_monitor' : 'obec_executive_dashboard';
      }
      if (activeDashboardSubTab === 'pp6_quality_overview') {
        return focusMode && supportsFocusMode ? 'executive_monitor' : 'pp6_executive_dashboard';
      }
      if (activeDashboardSubTab === 'early_warning') return 'executive_warning';
      if (activeDashboardSubTab === 'insights') {
        return focusMode && supportsFocusMode ? 'executive_monitor' : 'report_insights';
      }
      return 'dashboard';
    }
    if (currentTab === 'mobile_checkin') return 'attendance';
    if (currentTab !== 'system_settings') return currentTab;
    // In Focus mode, highlight the single consolidated System Settings item cleanly
    if (focusMode && supportsFocusMode) return 'system_settings';
    if (activeSettingsSubTab === 'school_gps') return 'school_gps';
    if (activeSettingsSubTab === 'school_permissions') return 'school_permissions';
    if (activeSettingsSubTab === 'student_accounts' || activeSettingsSubTab === 'student_login_config') {
      return 'admin_student_accounts';
    }
    if (activeSettingsSubTab === 'saas_audit') return 'admin_saas_audit';
    return 'system_settings';
  }, [isDeveloperPlatformMode, activeSuperAdminSubTab, currentTab, activeSettingsSubTab, activeDashboardSubTab, focusMode, supportsFocusMode]);

  // Dashboard / Developer Home standalone entry
  const dashboardItem: NavItemDef = useMemo(() => (
    isDeveloperPlatformMode
      ? {
          id: 'super_admin_console',
          labelTh: 'ศูนย์ควบคุมผู้พัฒนาระบบ',
          labelEn: 'Developer Console',
          icon: ShieldCheck,
          roles: ['super_admin'],
        }
      : {
          id: 'dashboard',
          labelTh: currentRole === 'teacher'
            ? 'โต๊ะทำงานครู'
            : currentRole === 'admin' || currentRole === 'super_admin'
              ? 'ภาพรวมโรงเรียน'
              : currentRole === 'student'
                ? 'หน้าหลักนักเรียน'
                : 'ภาพรวมผู้ปกครอง',
          labelEn: currentRole === 'teacher'
            ? "Teacher's Desk"
            : currentRole === 'admin' || currentRole === 'super_admin'
              ? 'School Overview'
              : currentRole === 'student'
                ? 'Student Home'
                : 'Parent Overview',
          icon: LayoutDashboard,
          roles: ['super_admin', 'admin', 'teacher', 'student', 'parent'],
        }
  ), [currentRole, isDeveloperPlatformMode]);

  // Visible items per category (redundant settings/report/unified-island deep-links are excluded unless active; still searchable)
  const hasUnifiedIslandHub =
    isTabEnabledByFeatureFlags('games', featureFlags, currentRole) && isAllowedBySchoolPolicy('games');

  const visibleCategories = useMemo(() => {
    return categories
      .map((cat) => {
        const items = cat.items.filter(
          (i) =>
            i.roles.includes(currentRole) &&
            isTabEnabledByFeatureFlags(
              i.id === 'attendance' && currentRole === 'student' ? 'mobile_checkin' : i.id,
              featureFlags,
              currentRole
            ) &&
            isAllowedBySchoolPolicy(i.id) &&
            (!SETTINGS_DEEP_LINK_TABS.has(i.id) || i.id === resolvedSidebarActiveTab) &&
            (!REPORT_DEEP_LINK_TABS.has(i.id) || i.id === resolvedSidebarActiveTab) &&
            (!hasUnifiedIslandHub || !UNIFIED_ISLAND_SUB_TABS.has(i.id) || i.id === resolvedSidebarActiveTab) &&
            (isSimplifiedAdmin
              ? ADMIN_SIMPLIFIED_TABS.has(i.id)
              : !focusMode || !supportsFocusMode || focusTabs.has(i.id) || i.id === resolvedSidebarActiveTab)
        );
        return { ...cat, items };
      })
      .filter((cat) => cat.items.length > 0);
  }, [categories, currentRole, featureFlags, schoolPermissions, hasUnifiedIslandHub, isSimplifiedAdmin, focusMode, supportsFocusMode, focusTabs, resolvedSidebarActiveTab]);

  // Search filters across ALL role-allowed modules (including hidden extra ones)
  const searchResults = useMemo(() => {
    if (!searchFilter.trim()) return [];
    const query = searchFilter.toLowerCase().trim();
    const results: NavItemDef[] = [];
    const pool = [dashboardItem, ...categories.flatMap((c) => c.items)];
    const seen = new Set<NavTab>();
    pool.forEach((item) => {
      if (seen.has(item.id)) return;
      if (!item.roles.includes(currentRole)) return;
      if (!isTabEnabledByFeatureFlags(item.id, featureFlags, currentRole)) return;
      if (!isAllowedBySchoolPolicy(item.id)) return;
      const thLabel = getNavLabelOverride(item.id, organizationType, 'th', item.labelTh, currentRole, featureFlags?.customMenuLabels);
      const enLabel = getNavLabelOverride(item.id, organizationType, 'en', item.labelEn, currentRole, featureFlags?.customMenuLabels);
      if (
        item.labelTh.toLowerCase().includes(query) ||
        item.labelEn.toLowerCase().includes(query) ||
        thLabel.toLowerCase().includes(query) ||
        enLabel.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query)
      ) {
        seen.add(item.id);
        results.push(item);
      }
    });
    return results;
  }, [searchFilter, dashboardItem, categories, currentRole, featureFlags, schoolPermissions, organizationType]);

  const activeCatId = visibleCategories.find((c) => c.items.some((i) => i.id === resolvedSidebarActiveTab))?.id;
  useEffect(() => {
    if (activeCatId) {
      setCollapsed((prev) => {
        if (prev[activeCatId] === false) return prev;
        return { ...prev, [activeCatId]: false };
      });
    }
  }, [activeCatId]);

  const isCategoryCollapsed = (catId: NavCategoryId): boolean => {
    if (Object.prototype.hasOwnProperty.call(collapsed, catId)) {
      return Boolean(collapsed[catId]);
    }
    // Keep Developer Platform groups and Admin/Teacher Focus/Simplified groups open for immediate scanability
    if (isDeveloperPlatformMode || isSimplifiedAdmin || (focusMode && supportsFocusMode)) {
      return false;
    }
    return catId !== activeCatId;
  };

  const anyCategoryExpanded = visibleCategories.some((cat) => !isCategoryCollapsed(cat.id));

  const handleToggleExpandAll = () => {
    const nextState = anyCategoryExpanded;
    const updated: Record<string, boolean> = {};
    visibleCategories.forEach((cat) => {
      updated[cat.id] = nextState;
    });
    setCollapsed(updated);
  };

  const hiddenByFocusCount = useMemo(() => {
    if (!supportsFocusMode || !focusMode) return 0;
    const seen = new Set<NavTab>();
    let hidden = 0;
    categories.forEach((cat) => {
      cat.items.forEach((item) => {
        if (seen.has(item.id)) return;
        if (!item.roles.includes(currentRole) || !isTabEnabledByFeatureFlags(item.id, featureFlags, currentRole) || !isAllowedBySchoolPolicy(item.id)) return;
        seen.add(item.id);
        if (!focusTabs.has(item.id) && item.id !== resolvedSidebarActiveTab) {
          hidden += 1;
        }
      });
    });
    return hidden;
  }, [categories, currentRole, featureFlags, schoolPermissions, focusMode, supportsFocusMode, focusTabs, resolvedSidebarActiveTab]);

  const renderItem = (item: NavItemDef, onClick?: () => void) => {
    const tone = getModuleTone(item.id);
    const Icon = item.icon;
    const isActive = resolvedSidebarActiveTab === item.id;
    const isNumericBadge = Boolean(item.badge && /^\d+$/.test(String(item.badge)));
    const isAiBadge = item.badge === 'AI';
    return (
      <button
        key={item.id}
        type="button"
        data-nav-tab={item.id}
        onClick={() => {
          setCurrentTab(item.id);
          onClick?.();
        }}
        className={`${tone} group relative w-full flex min-h-9 items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tone)]/40 ${
          isActive
            ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-semibold border-[color-mix(in_srgb,var(--tone)_26%,transparent)]'
            : 'border-transparent text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150 ${
              isActive
                ? 'tone-chip-solid scale-[1.03]'
                : 'tone-chip group-hover:scale-[1.04]'
            }`}
          >
            <FutureNavIcon tab={item.id} fallback={Icon} size={14} active={isActive} />
          </span>
          <span className="truncate">
            {getNavLabelOverride(
              item.id,
              organizationType,
              lang,
              lang === 'th' ? item.labelTh : item.labelEn,
              currentRole,
              featureFlags?.customMenuLabels
            )}
          </span>
        </span>
        {item.badge && (
          <span
            className={`shrink-0 text-[11px] font-semibold tabular-nums ${
              isAiBadge
                ? 'px-1.5 py-0.5 rounded bg-[var(--tone-soft)] text-[var(--tone)] text-[10px] font-bold'
                : isNumericBadge
                  ? 'text-[var(--color-text-muted)]'
                  : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  if (desktopCollapsed) {
    return (
      <aside className="app-sidebar w-16 border-r border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] flex flex-col shrink-0 select-none h-full overflow-hidden transition-[width] duration-200">
        {onToggleDesktopCollapse && (
          <div className="shrink-0 p-2.5 border-b border-[var(--color-border)] flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={onToggleDesktopCollapse}
              title={lang === 'th' ? 'ขยายเมนูด้านข้าง' : 'Expand sidebar'}
              aria-label={lang === 'th' ? 'ขยายเมนูด้านข้าง' : 'Expand sidebar'}
              className="w-10 h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs hover:bg-[var(--color-primary-light)] hover:border-[var(--color-primary)]/40 text-[var(--color-text-title)] flex items-center justify-center cursor-pointer transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
            >
              <PanelLeftOpen className="w-[18px] h-[18px]" />
            </button>
            {supportsFocusMode && (
              <button
                type="button"
                onClick={toggleFocusMode}
                aria-pressed={!focusMode}
                title={
                  focusMode
                    ? (lang === 'th' ? 'แสดงเมนูเสริมทั้งหมด' : 'Show all modules')
                    : (lang === 'th' ? 'ซ่อนเมนูเสริม (โหมดงานหลัก)' : 'Show core modules only')
                }
                className={`w-10 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition ${
                  !focusMode
                    ? 'border-[var(--color-primary)]/40 bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                    : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <Layers className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        <nav className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-1.5 flex flex-col items-center">
          <button
            type="button"
            data-nav-tab={dashboardItem.id}
            onClick={() => setCurrentTab(dashboardItem.id)}
            title={
              isDeveloperPlatformMode
                ? (lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn)
                : getNavLabelOverride(dashboardItem.id, organizationType, lang, lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn, currentRole, featureFlags?.customMenuLabels)
            }
            aria-label={
              isDeveloperPlatformMode
                ? (lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn)
                : getNavLabelOverride(dashboardItem.id, organizationType, lang, lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn, currentRole, featureFlags?.customMenuLabels)
            }
            className={`${getModuleTone(dashboardItem.id)} relative w-11 h-11 rounded-xl flex items-center justify-center transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tone)]/40 ${
              resolvedSidebarActiveTab === dashboardItem.id || (isDeveloperPlatformMode && currentTab === 'super_admin_console')
                ? 'tone-chip-solid scale-[1.04]'
                : 'tone-chip opacity-90 hover:opacity-100 hover:scale-[1.04]'
            }`}
          >
            <FutureNavIcon
              tab={dashboardItem.id}
              fallback={isDeveloperPlatformMode ? ShieldCheck : LayoutDashboard}
              size={19}
              active={resolvedSidebarActiveTab === dashboardItem.id || (isDeveloperPlatformMode && currentTab === 'super_admin_console')}
            />
          </button>

          {visibleCategories.map((cat) => (
            <React.Fragment key={cat.id}>
              <div className="w-7 h-px bg-[var(--color-border)] my-1.5 shrink-0" aria-hidden="true" />
              {cat.items.map((item) => {
                const Icon = item.icon;
                const isActive = resolvedSidebarActiveTab === item.id;
                const catDisplayLabel = getCategoryLabelOverride(cat.id, organizationType, lang, lang === 'th' ? cat.shortLabelTh : cat.shortLabelEn, featureFlags?.customMenuLabels);
                const itemDisplayLabel = getNavLabelOverride(item.id, organizationType, lang, lang === 'th' ? item.labelTh : item.labelEn, currentRole, featureFlags?.customMenuLabels);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-nav-tab={item.id}
                    onClick={() => setCurrentTab(item.id)}
                    title={`${catDisplayLabel} · ${itemDisplayLabel}`}
                    aria-label={itemDisplayLabel}
                    className={`${getModuleTone(item.id)} relative w-11 h-11 rounded-xl flex items-center justify-center transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tone)]/40 ${
                      isActive
                        ? 'tone-chip-solid scale-[1.04]'
                        : 'tone-chip opacity-90 hover:opacity-100 hover:scale-[1.04]'
                    }`}
                  >
                    <FutureNavIcon tab={item.id} fallback={Icon} size={18} active={isActive} />
                    {item.badge && !/^\d+$/.test(String(item.badge)) && item.badge !== 'AI' && (
                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[var(--color-card)]" />
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </nav>
      </aside>
    );
  }

  return (
    <aside className="app-sidebar w-64 max-w-[85vw] border-r border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] flex flex-col shrink-0 select-none h-full overflow-hidden transition-[width] duration-200">
      {/* Compact Search + Collapse Header */}
      <div className="shrink-0 p-3 border-b border-[var(--color-border)]/70 bg-[var(--color-card)] flex items-center gap-2" data-guide-id="sidebar-search">
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder={lang === 'th' ? 'ค้นหาเมนู...' : 'Search menu...'}
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full h-9 pl-9 pr-8 text-[13px] rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] transition focus:outline-hidden focus:bg-[var(--color-card)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/20"
          />
          {searchFilter && (
            <button
              type="button"
              onClick={() => setSearchFilter('')}
              aria-label={lang === 'th' ? 'ล้างคำค้นหา' : 'Clear search'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-md flex items-center justify-center text-[var(--color-text-muted)] hover:bg-[var(--color-border)]/60 hover:text-[var(--color-text-title)] cursor-pointer transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        {onToggleDesktopCollapse && (
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            title={lang === 'th' ? 'ย่อแถบเมนู' : 'Collapse sidebar'}
            aria-label={lang === 'th' ? 'ย่อแถบเมนู' : 'Collapse sidebar'}
            className="shrink-0 w-9 h-9 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] flex items-center justify-center cursor-pointer transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            <PanelLeftClose className="w-[18px] h-[18px]" />
          </button>
        )}
      </div>

      <nav className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2.5 space-y-2">
        {searchFilter.trim() ? (
          <div className="space-y-1">
            <div className="px-3 pb-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
              {lang === 'th' ? `ผลการค้นหา (${searchResults.length})` : `Results (${searchResults.length})`}
            </div>
            {searchResults.length === 0 ? (
              <div className="px-4 py-10 text-center text-[13px] text-[var(--color-text-muted)]">
                {lang === 'th' ? 'ไม่พบเมนู' : 'No menus found'}
              </div>
            ) : (
              searchResults.map((item) => renderItem(item, () => setSearchFilter('')))
            )}
          </div>
        ) : (
          <>
            {/* Primary Home Entry */}
            <div>
              <button
                type="button"
                data-nav-tab={dashboardItem.id}
                onClick={() => setCurrentTab(dashboardItem.id)}
                className={`${getModuleTone(dashboardItem.id)} w-full flex min-h-9 items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tone)]/40 ${
                  resolvedSidebarActiveTab === dashboardItem.id || (isDeveloperPlatformMode && currentTab === 'super_admin_console' && activeSuperAdminSubTab === 'approvals')
                    ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-semibold border-[color-mix(in_srgb,var(--tone)_26%,transparent)]'
                    : 'border-transparent text-[var(--color-text-title)] font-semibold hover:bg-[var(--color-card-subtle)]'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-all duration-150 ${
                    resolvedSidebarActiveTab === dashboardItem.id || (isDeveloperPlatformMode && currentTab === 'super_admin_console' && activeSuperAdminSubTab === 'approvals')
                      ? 'tone-chip-solid scale-[1.03]'
                      : 'tone-chip'
                  }`}
                >
                  <FutureNavIcon
                    tab={dashboardItem.id}
                    fallback={isDeveloperPlatformMode ? ShieldCheck : LayoutDashboard}
                    size={14}
                    active={resolvedSidebarActiveTab === dashboardItem.id || (isDeveloperPlatformMode && currentTab === 'super_admin_console' && activeSuperAdminSubTab === 'approvals')}
                  />
                </span>
                <span className="truncate">
                  {isDeveloperPlatformMode
                    ? (lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn)
                    : getNavLabelOverride(dashboardItem.id, organizationType, lang, lang === 'th' ? dashboardItem.labelTh : dashboardItem.labelEn, currentRole, featureFlags?.customMenuLabels)}
                </span>
              </button>
            </div>

            {/* Expand/Collapse All shown only when viewing All Menus */}
            {!isSimplifiedAdmin && (!focusMode || !supportsFocusMode) && visibleCategories.length > 2 && (
              <div className="pt-2.5 mt-1 border-t border-[var(--color-border)] flex items-center justify-between px-2">
                <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {isDeveloperPlatformMode
                    ? (lang === 'th' ? 'ระบบผู้พัฒนาระบบ' : 'Developer Platform')
                    : (lang === 'th' ? 'กลุ่มงานระบบ' : 'Workspaces')}
                </span>
                <button
                  type="button"
                  onClick={handleToggleExpandAll}
                  className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] cursor-pointer transition"
                >
                  <ChevronsUpDown className="w-3 h-3" />
                  <span>
                    {anyCategoryExpanded
                      ? (lang === 'th' ? 'ย่อ' : 'Collapse')
                      : (lang === 'th' ? 'ขยาย' : 'Expand')}
                  </span>
                </button>
              </div>
            )}

            {/* Work Groups */}
            <div className="space-y-2.5">
              {visibleCategories.map((cat) => {
                const isCollapsed = isCategoryCollapsed(cat.id);
                const catTone = getCategoryTone(cat.id);
                const catMeta = getCategoryGroupMeta(cat.id, organizationType);
                const hasActiveChild = cat.items.some((i) => i.id === resolvedSidebarActiveTab);
                const CategoryIcon = cat.icon;
                const alertBadge = cat.items.find(
                  (i) => i.badge && !/^\d+$/.test(String(i.badge)) && i.badge !== 'AI'
                )?.badge;

                return (
                  <div key={cat.id} className={`${catTone} space-y-1`}>
                    <button
                      type="button"
                      aria-expanded={!isCollapsed}
                      aria-controls={`sidebar-category-${cat.id}`}
                      title={lang === 'th' ? cat.helperTh : cat.helperEn}
                      onClick={() => {
                        setCollapsed((previous) => ({
                          ...previous,
                          [cat.id]: !isCategoryCollapsed(cat.id),
                        }));
                      }}
                      data-expanded={!isCollapsed}
                      className={`sidebar-category-trigger w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tone)]/35 ${
                        hasActiveChild || !isCollapsed
                          ? 'bg-[var(--color-card-subtle)]/70 hover:bg-[var(--color-card-subtle)]'
                          : 'hover:bg-[var(--color-card-subtle)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0 tone-chip"
                          aria-hidden="true"
                        >
                          <CategoryIcon className="h-3 w-3 shrink-0" strokeWidth={2.1} />
                        </span>
                        <span
                          className={`truncate text-[11.5px] leading-5 font-bold ${
                            hasActiveChild
                              ? 'text-[var(--tone)]'
                              : 'text-[var(--color-text-title)]'
                          }`}
                        >
                          {getCategoryLabelOverride(
                            cat.id,
                            organizationType,
                            lang,
                            lang === 'th' ? cat.labelTh : cat.labelEn,
                            featureFlags?.customMenuLabels
                          )}
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0 text-[var(--color-text-muted)]">
                        {isCollapsed && alertBadge && (
                          <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 shrink-0">
                            {alertBadge}
                          </span>
                        )}
                        <span
                          className="text-[10px] font-bold tabular-nums text-[var(--tone)] opacity-85"
                          title={lang === 'th' ? catMeta.meaningTh : catMeta.meaningEn}
                        >
                          {cat.items.length}
                        </span>
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 opacity-70" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                        )}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div
                        id={`sidebar-category-${cat.id}`}
                        className="sidebar-category-items ml-2.5 pl-1.5 border-l border-[color-mix(in_srgb,var(--tone)_24%,var(--color-border))] space-y-0.5"
                      >
                        {cat.items.map((item) => renderItem(item, undefined))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Core vs All Tools Menu Toggle */}
            {(isSimplifiedAdmin && onToggleAdminSimplifiedView) || supportsFocusMode ? (
              <div className="pt-3 mt-2 border-t border-[var(--color-border)] space-y-1">
                {isSimplifiedAdmin && onToggleAdminSimplifiedView ? (
                  <button
                    type="button"
                    onClick={onToggleAdminSimplifiedView}
                    aria-pressed={true}
                    className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold text-[var(--color-primary-text)] bg-[var(--color-primary-light)]/70 hover:bg-[var(--color-primary-light)] transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {lang === 'th' ? 'แสดงเมนู & ตั้งค่าทั้งหมด' : 'Exit Simplified View'}
                      </span>
                    </span>
                  </button>
                ) : supportsFocusMode && (
                  <button
                    type="button"
                    onClick={toggleFocusMode}
                    aria-pressed={!focusMode}
                    className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[12px] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Layers className="w-4 h-4 shrink-0" />
                      <span className="truncate">
                        {focusMode
                          ? (lang === 'th' ? 'แสดงเมนูเสริมทั้งหมด' : 'Show All Extra Tools')
                          : (lang === 'th' ? 'แสดงเฉพาะเมนูงานหลัก' : 'Core Menus Only')}
                      </span>
                    </span>
                    {focusMode && hiddenByFocusCount > 0 && (
                      <span className="shrink-0 tabular-nums text-[11px] font-semibold text-[var(--color-text-muted)]">
                        +{hiddenByFocusCount}
                      </span>
                    )}
                  </button>
                )}
              </div>
            ) : null}
          </>
        )}
      </nav>
    </aside>
  );
};
