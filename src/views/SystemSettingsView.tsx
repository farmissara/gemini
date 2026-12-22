import React, { useEffect, useMemo, useRef, useState } from 'react';
import { 
  BellRing, 
  MessageSquare, 
  CheckCircle2, 
  QrCode, 
  Clock, 
  HeartPulse, 
  FileCheck2, 
  Award, 
  Receipt, 
  ShieldAlert, 
  Copy, 
  ExternalLink, 
  Save, 
  Smartphone, 
  Send, 
  RefreshCw, 
  HelpCircle,
  Building2,
  Calendar,
  Sparkles,
  Users,
  Check,
  ToggleLeft,
  ToggleRight,
  Database,
  Radio,
  Sliders,
  MapPin,
  Mail,
  KeyRound,
  GraduationCap,
  Upload,
  Trash2,
  Shield,
  LayoutGrid,
  ShieldCheck,
  ArrowRight,
  Lock,
  Activity,
  Search,
  Filter,
  CheckSquare,
  Square,
  X,
  Gamepad2,
  Phone,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Tag,
} from 'lucide-react';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { PageHeader } from '../components/common/PageShell';
import { AttendanceRecord, Course, CustomMenuLabelsMap, GradeRecord, SystemConfig, Student, Teacher, TimetableSlot, AppLanguage, School, CampusGateGeofence, UserRole, SchoolFeatureFlags, AuthUser, PromotionCampaign, OrganizationType } from '../types';
import { getModuleTone } from '../lib/moduleTheme';
import {
  ORGANIZATION_TYPE_META,
  VALID_ORGANIZATION_TYPES,
  getCategoryLabelOverride,
  getNavLabelOverride,
  getOrgTerms,
  normalizeOrganizationType,
} from '../lib/orgTerminology';
import type { NavTab } from '../components/layout/Sidebar';
import {
  approveStudentAccountInSupabase,
  createMissingParentLoginAccounts,
  createMissingStudentLoginAccounts,
  createParentLoginAccount,
  createStudentLoginAccount,
  deleteParentLoginAccount,
  deleteStudentAccountRegistrationInSupabase,
  linkStudentAccountToStudent,
  listSchoolStaffParentAccounts,
  listStudentAccountLinks,
  resetParentLoginPassword,
  resetStudentLoginPassword,
  StudentAccountLink,
  StaffParentAccountLink,
  BulkStudentCredentialResult,
  BulkParentCredentialResult,
  ParentCredentialResult,
  TemporaryStudentCredential,
  updateStudentAccountStatusInSupabase,
} from '../lib/authDb';
import { ConfirmActionModal } from '../components/modals/ConfirmActionModal';
import { SchoolGpsSettingsCard } from '../components/SchoolGpsSettingsCard';
import { SchoolStudentLoginSettingsCard } from '../components/SchoolStudentLoginSettingsCard';
import { SchoolPermissionSettingsView } from './SchoolPermissionSettingsView';
import { SchoolPackagesAndAiPanel } from '../components/admin/SchoolPackagesAndAiPanel';
import { GameControlsPanel } from '../components/admin/GameControlsPanel';
import { AcademicTermRolloverPanel } from '../components/admin/AcademicTermRolloverPanel';
import {
  buildInitialStudentPassword,
  formatStudentIdPolicySummary,
  normalizeSchoolStudentIdPolicy,
  validateStudentIdAgainstPolicy,
} from '../lib/studentIdPolicy';
import { uploadSchoolLogo } from '../lib/supabase';
import { DEFAULT_SEMESTER_OPTIONS, DEFAULT_STAFF_POSITION_OPTIONS } from '../lib/schoolSettings';
import { appendAuditLog, getAuditLogs } from '../lib/auditLog';
import {
  GAME_CONTROL_CATALOG,
  applyOrganizationPresetToFlags,
  countEnabledGames,
  getSchoolFeatureFlags,
  normalizeCustomMenuLabels,
  saveSchoolFeatureFlags,
} from '../lib/schoolFeatureFlags';
import { normalizeSelfieRetentionMinutes } from '../lib/selfieCleanupLogic';
import { normalizeTimetableRoomKey } from '../lib/timetableRoomMatch';
import {
  DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING,
} from '../lib/gradeLevelCrosswalk';
import {
  normalizeAbsenceGraceMinutes,
  normalizeAcademicRiskMinScorePercent,
  normalizeAcademicRiskMissingThreshold,
  normalizeAttendanceAlertPolicy,
  normalizeCheckoutGraceMinutes,
  normalizeConsecutiveAbsenceDays,
  normalizeCutoffTime,
  normalizeExamWarningThresholdPercent,
} from '../lib/attendanceAlertsLogic';
import { saveSchoolAttendancePolicyToDb } from '../lib/schoolPackageStore';
import {
  runAbsenceAlertSweepOnServer,
  runSafeCheckoutSweepOnServer,
  type AbsenceAlertSweepClientResult,
  type SafeCheckoutSweepClientResult,
} from '../services/supabase/absenceAlertClient';
import {
  runHomeroomDigestOnServer,
  type HomeroomDigestClientResult,
} from '../services/supabase/schoolCareClient';
import { getSchoolRolePolicies, saveSchoolRolePolicies, type SchoolPolicyId } from '../lib/schoolPermissions';
import { useSchoolCustomPresets } from '../lib/schoolCustomPresets';
import { TableActionMenu, TableActionItem } from '../components/common/TableActionMenu';
import { StatusBadge } from '../components/common/StatusBadge';
import { PaginatedTableRows } from '../components/common/PaginatedTableRows';
import { ModuleTourTrigger } from '../components/guide/GuideTourContext';
import { PdpaCompliancePanel } from '../components/admin/PdpaCompliancePanel';

export type SystemSettingsTab =
  | 'control_overview'
  | 'attendance_cutoff'
  | 'school_general'
  | 'school_gps'
  | 'school_permissions'
  | 'game_controls'
  | 'student_accounts'
  | 'student_login_config'
  | 'pdpa_compliance'
  | 'saas_audit';

interface SystemSettingsViewProps {
  systemConfig: SystemConfig;
  activeSchool: School;
  students: Student[];
  teachers?: Teacher[];
  courses?: Course[];
  grades?: GradeRecord[];
  attendance?: AttendanceRecord[];
  timetableSlots?: TimetableSlot[];
  currentRole: UserRole;
  currentUser?: AuthUser | null;
  promotions?: PromotionCampaign[];
  lang: AppLanguage;
  campusGates?: CampusGateGeofence[];
  onUpdateCampusGates?: (gates: CampusGateGeofence[]) => void;
  onSaveCampusGates?: (gates: CampusGateGeofence[]) => Promise<boolean>;
  onUpdateSchoolCoordinates?: (lat: number, lng: number, radiusMeters: number) => void;
  onUpdateSchool?: (updates: Partial<School>) => Promise<void>;
  onApplyAcademicRollover?: (payload: {
    academicYear: string;
    currentSemester: string;
    newCourses: Course[];
    newTimetableSlots: TimetableSlot[];
    promotedStudents?: Student[];
  }) => Promise<void>;
  onCopyCoursesToSchool?: (newCourses: Course[]) => void;
  onUpdateConfig: (updated: SystemConfig) => void;
  featureFlags?: SchoolFeatureFlags;
  onUpdateFeatureFlags?: (flags: SchoolFeatureFlags, options?: { skipDbSync?: boolean }) => void;
  onCleanupDueSelfies?: (options?: { silent?: boolean; retentionMinutes?: number }) => Promise<{
    deletedPhotosCount: number;
    clearedRecordsCount: number;
    matchedByCheckoutCount: number;
    matchedPreviousDaysCount: number;
  }>;
  onRunAbsenceAlertSweep?: (options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    targetStudentIds?: string[];
  }) => Promise<AbsenceAlertSweepClientResult>;
  onRunSafeCheckoutSweep?: (options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    targetStudentIds?: string[];
  }) => Promise<SafeCheckoutSweepClientResult>;
  onRunHomeroomDigest?: (options?: {
    dryRun?: boolean;
    dedupeDaily?: boolean;
    targetRoomKey?: string;
  }) => Promise<HomeroomDigestClientResult>;
  initialTab?: SystemSettingsTab;
  onTabChange?: (tab: SystemSettingsTab) => void;
  onNavigateModule?: (tab: NavTab) => void;
  onOpenBackupCenter?: () => void;
  canSwitchAdminTeacherMode?: boolean;
  onSwitchOperationalRole?: (nextRole: 'admin' | 'teacher') => void;
}

export const SystemSettingsView: React.FC<SystemSettingsViewProps> = ({
  systemConfig,
  activeSchool,
  students,
  teachers = [],
  courses = [],
  grades = [],
  attendance = [],
  timetableSlots = [],
  currentRole,
  currentUser,
  promotions = [],
  lang,
  campusGates = [],
  onUpdateCampusGates,
  onSaveCampusGates,
  onUpdateSchoolCoordinates,
  onUpdateSchool,
  onApplyAcademicRollover,
  onCopyCoursesToSchool,
  onUpdateConfig,
  featureFlags: externalFeatureFlags,
  onUpdateFeatureFlags,
  onCleanupDueSelfies,
  onRunAbsenceAlertSweep,
  onRunSafeCheckoutSweep,
  onRunHomeroomDigest,
  initialTab,
  onTabChange,
  onNavigateModule,
  onOpenBackupCenter,
  canSwitchAdminTeacherMode = false,
  onSwitchOperationalRole,
}) => {
  const activeOrgType = normalizeOrganizationType(activeSchool.organizationType);
  const isSchoolOrg = activeOrgType === 'school';
  const orgTerms = getOrgTerms(activeOrgType, lang);
  const { presets: customPresets, updatePresets: updateCustomPresets, resetPresets: resetCustomPresets } = useSchoolCustomPresets(activeSchool.id);
  const [activeTab, setActiveTab] = useState<SystemSettingsTab>(initialTab || 'control_overview');
  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  useEffect(() => {
    onTabChange?.(activeTab);
  }, [activeTab, onTabChange]);
  const [policyTick, setPolicyTick] = useState(0);
  const [quickSwitchMessage, setQuickSwitchMessage] = useState<string | null>(null);
  const [localFlags, setLocalFlags] = useState<SchoolFeatureFlags>(
    () => externalFeatureFlags || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1')
  );
  const [auditFilter, setAuditFilter] = useState<string>('all');
  const [showCustomMenuEditor, setShowCustomMenuEditor] = useState(false);
  const [menuLabelSearch, setMenuLabelSearch] = useState('');
  useEffect(() => {
    setLocalFlags(externalFeatureFlags || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1'));
  }, [activeSchool.id, externalFeatureFlags]);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState<string | null>(null);
  const [isCleaningSelfies, setIsCleaningSelfies] = useState(false);
  const [selfieCleanupFeedback, setSelfieCleanupFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [absenceSweepPreview, setAbsenceSweepPreview] = useState<AbsenceAlertSweepClientResult | null>(null);
  const [isRunningAbsenceSweep, setIsRunningAbsenceSweep] = useState(false);
  const [absenceSweepFeedback, setAbsenceSweepFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [safeCheckoutPreview, setSafeCheckoutPreview] = useState<SafeCheckoutSweepClientResult | null>(null);
  const [isRunningSafeCheckout, setIsRunningSafeCheckout] = useState(false);
  const [safeCheckoutFeedback, setSafeCheckoutFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [homeroomDigestPreview, setHomeroomDigestPreview] = useState<HomeroomDigestClientResult | null>(null);
  const [isRunningHomeroomDigest, setIsRunningHomeroomDigest] = useState(false);
  const [homeroomDigestFeedback, setHomeroomDigestFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [accountRoleTab, setAccountRoleTab] = useState<'student' | 'parent'>('student');
  const [studentAccounts, setStudentAccounts] = useState<StudentAccountLink[]>([]);
  const [parentAccounts, setParentAccounts] = useState<StaffParentAccountLink[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [studentAccountsLoading, setStudentAccountsLoading] = useState(false);
  const [studentAccountSaving, setStudentAccountSaving] = useState(false);
  const [studentAccountError, setStudentAccountError] = useState<string | null>(null);
  const [studentAccountSuccess, setStudentAccountSuccess] = useState<string | null>(null);
  const [pendingStudentAccountConfirm, setPendingStudentAccountConfirm] = useState<StudentAccountLink | null>(null);
  const [pendingPasswordReset, setPendingPasswordReset] = useState<StudentAccountLink | null>(null);
  const [credentialStudentId, setCredentialStudentId] = useState('');
  const [temporaryCredential, setTemporaryCredential] = useState<TemporaryStudentCredential | null>(null);
  const [bulkCredentialResult, setBulkCredentialResult] = useState<BulkStudentCredentialResult | null>(null);
  const [singleParentCredential, setSingleParentCredential] = useState<ParentCredentialResult | null>(null);
  const [bulkParentCredentialResult, setBulkParentCredentialResult] = useState<BulkParentCredentialResult | null>(null);
  const [showBulkCreateConfirm, setShowBulkCreateConfirm] = useState(false);
  const [bulkTargetStudentIds, setBulkTargetStudentIds] = useState<string[] | null>(null);
  const [showBulkCreateParentsConfirm, setShowBulkCreateParentsConfirm] = useState(false);
  const [bulkTargetParentStudentIds, setBulkTargetParentStudentIds] = useState<string[] | null>(null);
  const [pendingParentPasswordReset, setPendingParentPasswordReset] = useState<StaffParentAccountLink | null>(null);
  const [pendingParentAccountDelete, setPendingParentAccountDelete] = useState<StaffParentAccountLink | null>(null);
  const [missingGradeFilter, setMissingGradeFilter] = useState<string>('all');
  const [missingRoomFilter, setMissingRoomFilter] = useState<string>('all');
  const [missingSearchQuery, setMissingSearchQuery] = useState<string>('');
  const [selectedMissingStudentIds, setSelectedMissingStudentIds] = useState<Set<string>>(() => new Set());
  const [parentMissingGradeFilter, setParentMissingGradeFilter] = useState<string>('all');
  const [parentMissingRoomFilter, setParentMissingRoomFilter] = useState<string>('all');
  const [parentMissingSearchQuery, setParentMissingSearchQuery] = useState<string>('');
  const [selectedMissingParentStudentIds, setSelectedMissingParentStudentIds] = useState<Set<string>>(() => new Set());
  const [existingParentSearch, setExistingParentSearch] = useState<string>('');
  const [inlinePasswordType, setInlinePasswordType] = useState<'student_id' | 'birthdate' | 'custom' | 'pin'>(
    () => activeSchool.studentDefaultPasswordType || 'student_id'
  );
  const [inlineShortIdPrefix, setInlineShortIdPrefix] = useState<string>(
    () => activeSchool.studentShortIdPasswordPrefix || ''
  );
  const [savingInlinePasswordConfig, setSavingInlinePasswordConfig] = useState(false);
  const [existingAccountRoomFilter, setExistingAccountRoomFilter] = useState<string>('all');
  const [existingAccountStatusFilter, setExistingAccountStatusFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');
  const [existingAccountSearch, setExistingAccountSearch] = useState<string>('');
  const [schoolLogoUploading, setSchoolLogoUploading] = useState(false);
  const [schoolLogoError, setSchoolLogoError] = useState<string | null>(null);
  const [schoolLogoSuccess, setSchoolLogoSuccess] = useState<string | null>(null);
  const [roomOptionsSaving, setRoomOptionsSaving] = useState(false);
  const [roomOptionsSaveError, setRoomOptionsSaveError] = useState<string | null>(null);
  const [gradeMappings, setGradeMappings] = useState<Record<string, string>>(
    () => ({
      ...DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING,
      ...(activeSchool.gradeLevelInternationalMappings || {}),
    }),
  );
  const [gradeMappingsSaving, setGradeMappingsSaving] = useState(false);
  const [gradeMappingsError, setGradeMappingsError] = useState<string | null>(null);
  const [savingPrimaryCourseCreditSetting, setSavingPrimaryCourseCreditSetting] = useState(false);
  const [primaryCourseCreditSettingError, setPrimaryCourseCreditSettingError] = useState<string | null>(null);
  const schoolLogoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInlinePasswordType(activeSchool.studentDefaultPasswordType || 'student_id');
    setInlineShortIdPrefix(activeSchool.studentShortIdPasswordPrefix || '');
  }, [activeSchool.id, activeSchool.studentDefaultPasswordType, activeSchool.studentShortIdPasswordPrefix]);

  useEffect(() => {
    if (activeSchool.roomOptions?.length) {
      updateCustomPresets({ roomOptions: activeSchool.roomOptions });
    }
  }, [activeSchool.id, activeSchool.roomOptions, updateCustomPresets]);

  useEffect(() => {
    setGradeMappings({
      ...DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING,
      ...(activeSchool.gradeLevelInternationalMappings || {}),
    });
  }, [activeSchool.id, activeSchool.gradeLevelInternationalMappings]);

  useEffect(() => {
    if (
      activeTab !== 'student_accounts' ||
      !['admin', 'super_admin'].includes(currentRole)
    ) return;

    let active = true;
    setStudentAccountsLoading(true);
    setStudentAccountError(null);
    Promise.all([
      listStudentAccountLinks(activeSchool.id),
      listSchoolStaffParentAccounts(activeSchool.id).catch(() => []),
    ])
      .then(([accounts, staffParents]) => {
        if (!active) return;
        setStudentAccounts(accounts);
        setParentAccounts(staffParents.filter((item) => item.role === 'parent'));
        const defaultAccount = accounts.find((account) => account.status === 'pending' || !account.student_id) || accounts[0];
        setSelectedAccountId(defaultAccount?.id || '');
        setSelectedStudentId(defaultAccount?.student_id || '');
      })
      .catch((error: unknown) => {
        if (active) setStudentAccountError(error instanceof Error ? error.message : 'โหลดข้อมูลบัญชีไม่สำเร็จ');
      })
      .finally(() => {
        if (active) setStudentAccountsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeTab, activeSchool.id, currentRole]);

  useEffect(() => {
    setTemporaryCredential(null);
    setBulkCredentialResult(null);
    setSingleParentCredential(null);
    setBulkParentCredentialResult(null);
    setCredentialStudentId('');
  }, [activeSchool.id]);

  const reloadStudentAccounts = async () => {
    const [accounts, staffParents] = await Promise.all([
      listStudentAccountLinks(activeSchool.id),
      listSchoolStaffParentAccounts(activeSchool.id).catch(() => []),
    ]);
    setStudentAccounts(accounts);
    setParentAccounts(staffParents.filter((item) => item.role === 'parent'));
  };

  const handleLinkStudentAccount = async () => {
    if (!selectedAccountId || !selectedStudentId) {
      setStudentAccountError(`กรุณาเลือกบัญชีและรายชื่อ${orgTerms.member}`);
      return;
    }

    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    try {
      await approveStudentAccountInSupabase(activeSchool.id, selectedAccountId, selectedStudentId);
      await linkStudentAccountToStudent(activeSchool.id, selectedAccountId, selectedStudentId);
      setStudentAccountSuccess(`อนุมัติและผูกบัญชีกับทะเบียน${orgTerms.member}เรียบร้อยแล้ว`);
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `ผูกบัญชี${orgTerms.member}ไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
    }
  };

  const handleApproveOrToggleStatus = async (account: StudentAccountLink, nextStatus: 'active' | 'suspended') => {
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    try {
      if (nextStatus === 'active') {
        await approveStudentAccountInSupabase(activeSchool.id, account.id, account.student_id || null);
      } else {
        await updateStudentAccountStatusInSupabase(activeSchool.id, account.id, nextStatus);
      }
      setStudentAccountSuccess(
        nextStatus === 'active'
          ? `อนุมัติบัญชี "${account.full_name_th || account.full_name_en}" เปิดใช้งานเรียบร้อยแล้ว`
          : `ระงับสิทธิ์บัญชี "${account.full_name_th || account.full_name_en}" เรียบร้อยแล้ว`
      );
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : 'อัปเดตสถานะไม่สำเร็จ');
    } finally {
      setStudentAccountSaving(false);
    }
  };

  const handleConfirmDeleteStudentAccount = async () => {
    if (!pendingStudentAccountConfirm) return;
    const account = pendingStudentAccountConfirm;
    const displayName = account.full_name_th || account.full_name_en || account.email || 'ไม่ระบุชื่อ';
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    try {
      await deleteStudentAccountRegistrationInSupabase(activeSchool.id, account.id);
      setStudentAccounts((prev) => prev.filter((item) => item.id !== account.id));
      if (selectedAccountId === account.id) {
        setSelectedAccountId('');
        setSelectedStudentId('');
      }
      setStudentAccountSuccess(`ยกเลิกและลบบัญชีลงทะเบียน "${displayName}" เรียบร้อยแล้ว`);
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : 'ไม่สามารถยกเลิก/ลบคำขอลงทะเบียนได้');
    } finally {
      setStudentAccountSaving(false);
      setPendingStudentAccountConfirm(null);
    }
  };

  const getEffectivePasswordConfig = () => ({
    defaultPasswordType: inlinePasswordType,
    shortIdPasswordPrefix: inlineShortIdPrefix.replace(/\s+/g, '').slice(0, 12),
  });

  const handleSaveInlinePasswordPolicy = async (
    nextType: 'student_id' | 'birthdate' | 'custom' | 'pin',
    nextPrefix: string
  ) => {
    const cleanPrefix = nextPrefix.replace(/\s+/g, '').slice(0, 12);
    setInlinePasswordType(nextType);
    setInlineShortIdPrefix(cleanPrefix);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);

    if (!onUpdateSchool) {
      setStudentAccountSuccess(
        nextType === 'birthdate'
          ? 'เลือกใช้วันเดือนปีเกิด 8 หลักเป็นรหัสผ่านเริ่มต้นสำหรับรอบนี้แล้ว'
          : cleanPrefix
            ? `กำหนดคำนำหน้ารหัสผ่านเริ่มต้น "${cleanPrefix}" สำหรับการสร้างบัญชีรอบนี้แล้ว`
            : `ใช้${orgTerms.memberIdLabel}ตรงๆ เป็นรหัสผ่านเริ่มต้น`
      );
      return;
    }

    setSavingInlinePasswordConfig(true);
    try {
      await onUpdateSchool({
        studentDefaultPasswordType: nextType,
        studentShortIdPasswordPrefix: cleanPrefix,
      });
      setStudentAccountSuccess(
        nextType === 'birthdate'
          ? `บันทึกการใช้วันเดือนปีเกิด พ.ศ. 8 หลัก เป็นรหัสผ่านเริ่มต้นของ${orgTerms.orgUnit}เรียบร้อยแล้ว`
          : cleanPrefix
            ? `บันทึกคำนำหน้ารหัสผ่านเริ่มต้น "${cleanPrefix}" สำหรับรหัสสั้นกว่า 6 ตัวเรียบร้อยแล้ว`
            : `บันทึกการใช้${orgTerms.memberIdLabel}เป็นรหัสผ่านเริ่มต้นเรียบร้อยแล้ว`
      );
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : 'ไม่สามารถบันทึกตั้งค่ารหัสผ่านเริ่มต้นได้');
    } finally {
      setSavingInlinePasswordConfig(false);
    }
  };

  const handleCreateStudentLoginAccount = async (targetId?: string) => {
    const targetStudentId = targetId || credentialStudentId;
    if (!targetStudentId) {
      setStudentAccountError(`กรุณาเลือกรายชื่อ${orgTerms.member}`);
      return;
    }
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setTemporaryCredential(null);
    setBulkCredentialResult(null);
    try {
      const credential = await createStudentLoginAccount(
        activeSchool.id,
        targetStudentId,
        getEffectivePasswordConfig()
      );
      setTemporaryCredential(credential);
      setStudentAccountSuccess(`สร้างบัญชีให้${orgTerms.member} ${credential.studentIdNumber} เรียบร้อยแล้ว`);
      if (!targetId) setCredentialStudentId('');
      setSelectedMissingStudentIds((prev) => {
        if (!prev.has(targetStudentId)) return prev;
        const next = new Set(prev);
        next.delete(targetStudentId);
        return next;
      });
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `สร้างบัญชี${orgTerms.member}ไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
    }
  };

  const activeStudentsWithoutAccounts = useMemo(
    () =>
      students.filter(
        (student) =>
          (student.status === 'active' || student.status === 'transferred_in') &&
          !studentAccounts.some((account) => account.student_id === student.id)
      ),
    [students, studentAccounts]
  );

  const missingGradeOptions = useMemo(
    () =>
      Array.from(
        new Set(activeStudentsWithoutAccounts.map((s) => (s.gradeLevel || '').trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'th', { numeric: true })),
    [activeStudentsWithoutAccounts]
  );

  const missingRoomOptions = useMemo(() => {
    const base =
      missingGradeFilter === 'all'
        ? activeStudentsWithoutAccounts
        : activeStudentsWithoutAccounts.filter((s) => (s.gradeLevel || '').trim() === missingGradeFilter);
    return Array.from(new Set(base.map((s) => (s.room || '').trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'th', { numeric: true })
    );
  }, [activeStudentsWithoutAccounts, missingGradeFilter]);

  const filteredMissingStudents = useMemo(() => {
    const q = missingSearchQuery.trim().toLowerCase();
    return activeStudentsWithoutAccounts.filter((student) => {
      if (missingGradeFilter !== 'all' && (student.gradeLevel || '').trim() !== missingGradeFilter) return false;
      if (missingRoomFilter !== 'all' && (student.room || '').trim() !== missingRoomFilter) return false;
      if (q) {
        const hay = `${student.firstNameTh || ''} ${student.lastNameTh || ''} ${student.firstNameEn || ''} ${student.lastNameEn || ''} ${student.studentIdNumber || ''} ${student.room || ''} ${student.gradeLevel || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeStudentsWithoutAccounts, missingGradeFilter, missingRoomFilter, missingSearchQuery]);

  useEffect(() => {
    const validIds = new Set(activeStudentsWithoutAccounts.map((s) => s.id));
    setSelectedMissingStudentIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed || next.size !== prev.size ? next : prev;
    });
  }, [activeStudentsWithoutAccounts]);

  const handleCreateMissingStudentLoginAccounts = async () => {
    const targetIds = bulkTargetStudentIds && bulkTargetStudentIds.length > 0 ? bulkTargetStudentIds : undefined;
    const studentIdNumbersById: Record<string, string> = {};
    activeStudentsWithoutAccounts.forEach((s) => {
      studentIdNumbersById[s.id] = s.studentIdNumber || s.id;
    });

    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setTemporaryCredential(null);
    setBulkCredentialResult(null);
    try {
      const result = await createMissingStudentLoginAccounts(activeSchool.id, {
        studentIds: targetIds,
        studentIdNumbersById,
        passwordConfig: getEffectivePasswordConfig(),
      });
      setBulkCredentialResult(result);
      setStudentAccountSuccess(
        `สร้างบัญชีสำเร็จ ${result.created.length} คน · ข้าม ${result.skipped.length} คน · ล้มเหลว ${result.failed.length} คน`
      );
      if (targetIds) {
        setSelectedMissingStudentIds((prev) => {
          const next = new Set(prev);
          targetIds.forEach((id) => next.delete(id));
          return next;
        });
      } else {
        setSelectedMissingStudentIds(new Set());
      }
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `สร้างบัญชี${orgTerms.member}เป็นชุดไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
      setShowBulkCreateConfirm(false);
      setBulkTargetStudentIds(null);
    }
  };

  const handleCopyBulkCredentials = async () => {
    if (!bulkCredentialResult?.created.length) return;
    const text = [
      `${orgTerms.memberIdLabel}\tรหัสผ่านเริ่มต้น (${orgTerms.memberIdLabel})\tเงื่อนไขการเข้าใช้`,
      ...bulkCredentialResult.created.map((credential) =>
        `${credential.studentIdNumber}\t${credential.temporaryPassword}\t${
          credential.expiresAt
            ? new Date(credential.expiresAt).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US')
            : 'บังคับเปลี่ยนรหัสผ่านเมื่อเข้าครั้งแรก'
        }`
      ),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField('bulkStudentCredentials');
      setTimeout(() => setCopiedField(null), 2500);
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : 'คัดลอกข้อมูลรหัสผ่านไม่สำเร็จ');
    }
  };

  const handleConfirmPasswordReset = async () => {
    const studentId = pendingPasswordReset?.student_id;
    if (!pendingPasswordReset || !studentId) return;
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setTemporaryCredential(null);
    setBulkCredentialResult(null);
    try {
      const credential = await resetStudentLoginPassword(activeSchool.id, studentId, getEffectivePasswordConfig());
      setTemporaryCredential(credential);
      setStudentAccountSuccess(`รีเซ็ตรหัสผ่านเริ่มต้นให้${orgTerms.member} ${credential.studentIdNumber} เป็นรหัสผ่านเริ่มต้นเรียบร้อยแล้ว`);
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `รีเซ็ตรหัสผ่าน${orgTerms.member}ไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
      setPendingPasswordReset(null);
    }
  };

  const activeStudentsWithoutParentAccounts = useMemo(
    () =>
      students.filter(
        (student) =>
          (student.status === 'active' || student.status === 'transferred_in') &&
          !parentAccounts.some((parent) => parent.linked_student_ids?.includes(student.id))
      ),
    [students, parentAccounts]
  );

  const parentMissingGradeOptions = useMemo(
    () =>
      Array.from(
        new Set(activeStudentsWithoutParentAccounts.map((s) => (s.gradeLevel || '').trim()).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b, 'th', { numeric: true })),
    [activeStudentsWithoutParentAccounts]
  );

  const parentMissingRoomOptions = useMemo(() => {
    const base =
      parentMissingGradeFilter === 'all'
        ? activeStudentsWithoutParentAccounts
        : activeStudentsWithoutParentAccounts.filter((s) => (s.gradeLevel || '').trim() === parentMissingGradeFilter);
    return Array.from(new Set(base.map((s) => (s.room || '').trim()).filter(Boolean))).sort((a, b) =>
      a.localeCompare(b, 'th', { numeric: true })
    );
  }, [activeStudentsWithoutParentAccounts, parentMissingGradeFilter]);

  const filteredMissingParentStudents = useMemo(() => {
    const q = parentMissingSearchQuery.trim().toLowerCase();
    return activeStudentsWithoutParentAccounts.filter((student) => {
      if (parentMissingGradeFilter !== 'all' && (student.gradeLevel || '').trim() !== parentMissingGradeFilter) return false;
      if (parentMissingRoomFilter !== 'all' && (student.room || '').trim() !== parentMissingRoomFilter) return false;
      if (q) {
        const hay = `${student.firstNameTh || ''} ${student.lastNameTh || ''} ${student.studentIdNumber || ''} ${student.guardianName || ''} ${student.guardianPhone || ''} ${student.room || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeStudentsWithoutParentAccounts, parentMissingGradeFilter, parentMissingRoomFilter, parentMissingSearchQuery]);

  useEffect(() => {
    const validIds = new Set(activeStudentsWithoutParentAccounts.map((s) => s.id));
    setSelectedMissingParentStudentIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (validIds.has(id)) next.add(id);
        else changed = true;
      });
      return changed || next.size !== prev.size ? next : prev;
    });
  }, [activeStudentsWithoutParentAccounts]);

  const getParentInitialPasswordPreview = (student: Student) => {
    const digits = (student.guardianPhone || '').replace(/[^0-9]/g, '');
    if (digits.length >= 8) return digits;
    const base = buildInitialStudentPassword({
      studentIdNumber: student.studentIdNumber || '',
      defaultPasswordType: inlinePasswordType,
      shortIdPasswordPrefix: inlineShortIdPrefix.replace(/\s+/g, '').slice(0, 12),
      dateOfBirth: student.dateOfBirth,
    });
    if (!base) return '';
    return base.length < 6 ? base.padStart(6, '0') : base;
  };

  const handleCreateParentLoginAccount = async (student: Student) => {
    const phoneDigits = (student.guardianPhone || '').replace(/[^0-9]/g, '');
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setSingleParentCredential(null);
    setBulkParentCredentialResult(null);
    try {
      const result = await createParentLoginAccount({
        schoolId: activeSchool.id,
        studentId: student.id,
        guardianName: student.guardianName?.trim() || undefined,
        guardianPhone: phoneDigits.length >= 8 ? student.guardianPhone?.trim() : undefined,
        passwordConfig: getEffectivePasswordConfig(),
      });
      setSingleParentCredential(result);
      setStudentAccountSuccess(
        result.linkedToExistingParent
          ? `เชื่อม${orgTerms.member} ${student.studentIdNumber} เข้ากับบัญชี${orgTerms.guardian}เบอร์ ${result.guardianPhone || ''} แล้ว`
          : `สร้างบัญชี${orgTerms.guardian}ของ ${student.studentIdNumber} เรียบร้อยแล้ว (ไม่ต้องใช้อีเมล)`
      );
      setSelectedMissingParentStudentIds((prev) => {
        if (!prev.has(student.id)) return prev;
        const next = new Set(prev);
        next.delete(student.id);
        return next;
      });
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `สร้างบัญชี${orgTerms.guardian}ไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
    }
  };

  const handleCreateMissingParentLoginAccounts = async () => {
    const targetIds = bulkTargetParentStudentIds && bulkTargetParentStudentIds.length > 0 ? bulkTargetParentStudentIds : undefined;
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setSingleParentCredential(null);
    setBulkParentCredentialResult(null);
    try {
      const result = await createMissingParentLoginAccounts(activeSchool.id, {
        studentIds: targetIds,
        passwordConfig: getEffectivePasswordConfig(),
      });
      setBulkParentCredentialResult(result);
      setStudentAccountSuccess(
        `สร้างบัญชี${orgTerms.guardian}สำเร็จ ${result.created.length} ราย · ข้าม ${result.skipped.length} ราย · ล้มเหลว ${result.failed.length} ราย`
      );
      if (targetIds) {
        setSelectedMissingParentStudentIds((prev) => {
          const next = new Set(prev);
          targetIds.forEach((id) => next.delete(id));
          return next;
        });
      } else {
        setSelectedMissingParentStudentIds(new Set());
      }
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `สร้างบัญชี${orgTerms.guardian}เป็นชุดไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
      setShowBulkCreateParentsConfirm(false);
      setBulkTargetParentStudentIds(null);
    }
  };

  const handleCopyBulkParentCredentials = async () => {
    if (!bulkParentCredentialResult?.created.length) return;
    const schoolShortCode = activeSchool.customLoginSlug?.trim() || activeSchool.code || activeSchool.id;
    const text = [
      `${orgTerms.orgCodeLabel}: ${schoolShortCode.toUpperCase()} (เลือกเข้าสู่ระบบ > ${orgTerms.orgCodeLabel} > ${orgTerms.roleLabels.parent})`,
      `ชื่อ${orgTerms.guardian}\tชื่อผู้ใช้ (เบอร์โทร หรือ ${orgTerms.memberIdLabel})\tรหัสผ่านเริ่มต้น\tสถานะ`,
      ...bulkParentCredentialResult.created.map((item) =>
        `${item.guardianName}\t${item.loginIdentifiers.join(' หรือ ')}\t${
          item.linkedToExistingParent ? '(ใช้รหัสผ่านเดิมที่เชื่อมอยู่)' : item.temporaryPassword
        }\t${item.linkedToExistingParent ? 'เชื่อมเข้าบัญชีเดิม' : 'เปลี่ยนรหัสผ่านเมื่อเข้าครั้งแรก'}`
      ),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField('bulkParentCredentials');
      setTimeout(() => setCopiedField(null), 2500);
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `คัดลอกข้อมูลบัญชี${orgTerms.guardian}ไม่สำเร็จ`);
    }
  };

  const handleConfirmParentPasswordReset = async () => {
    if (!pendingParentPasswordReset) return;
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    setSingleParentCredential(null);
    setBulkParentCredentialResult(null);
    try {
      const result = await resetParentLoginPassword({
        schoolId: activeSchool.id,
        userId: pendingParentPasswordReset.id,
        studentId: pendingParentPasswordReset.linked_student_ids?.[0],
        guardianPhone: pendingParentPasswordReset.phone || undefined,
        passwordConfig: getEffectivePasswordConfig(),
      });
      setSingleParentCredential(result);
      setStudentAccountSuccess(`รีเซ็ตรหัสผ่านเริ่มต้นให้${orgTerms.guardian} "${result.guardianName}" เรียบร้อยแล้ว`);
      await reloadStudentAccounts();
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `รีเซ็ตรหัสผ่าน${orgTerms.guardian}ไม่สำเร็จ`);
    } finally {
      setStudentAccountSaving(false);
      setPendingParentPasswordReset(null);
    }
  };

  const handleConfirmDeleteParentAccount = async () => {
    if (!pendingParentAccountDelete) return;
    const target = pendingParentAccountDelete;
    const displayName = target.full_name_th || target.full_name_en || target.phone || orgTerms.guardian;
    setStudentAccountSaving(true);
    setStudentAccountError(null);
    setStudentAccountSuccess(null);
    try {
      await deleteParentLoginAccount(activeSchool.id, target.id);
      setParentAccounts((prev) => prev.filter((item) => item.id !== target.id));
      if (singleParentCredential?.userId === target.id) setSingleParentCredential(null);
      setStudentAccountSuccess(`ลบบัญชี${orgTerms.guardian} "${displayName}" เรียบร้อยแล้ว`);
    } catch (error) {
      setStudentAccountError(error instanceof Error ? error.message : `ไม่สามารถลบบัญชี${orgTerms.guardian}ได้`);
    } finally {
      setStudentAccountSaving(false);
      setPendingParentAccountDelete(null);
    }
  };

  const persistedSchoolStartTime = normalizeCutoffTime(
    externalFeatureFlags?.schoolStartTime ?? localFlags.schoolStartTime ?? systemConfig.schoolStartTime,
    systemConfig.schoolStartTime || '07:50',
  );
  const persistedLateCutoffTime = normalizeCutoffTime(
    externalFeatureFlags?.lateCutoffTime ?? localFlags.lateCutoffTime ?? systemConfig.lateCutoffTime,
    systemConfig.lateCutoffTime || '08:00',
  );
  const persistedAbsenceCutoffTime = normalizeCutoffTime(
    externalFeatureFlags?.absenceCutoffTime ?? localFlags.absenceCutoffTime ?? systemConfig.absenceCutoffTime,
    systemConfig.absenceCutoffTime || '09:00',
  );
  const persistedCheckoutStartTime = normalizeCutoffTime(
    externalFeatureFlags?.checkoutStartTime ?? localFlags.checkoutStartTime ?? systemConfig.checkoutStartTime,
    systemConfig.checkoutStartTime || '15:30',
  );

  // Form State
  const [generalConfig, setGeneralConfig] = useState({
    academicYear: systemConfig.academicYear,
    currentSemester: systemConfig.currentSemester,
    semesterOptions: systemConfig.semesterOptions || DEFAULT_SEMESTER_OPTIONS,
    gradingSystem: systemConfig.gradingSystem || 'thai',
    staffPositionOptions: systemConfig.staffPositionOptions || DEFAULT_STAFF_POSITION_OPTIONS,
    schoolStartTime: persistedSchoolStartTime,
    lateCutoffTime: persistedLateCutoffTime,
    absenceCutoffTime: persistedAbsenceCutoffTime,
    checkoutStartTime: persistedCheckoutStartTime,
    resendFromEmail: systemConfig.resendFromEmail,
    resendApiKeyConfigured: systemConfig.resendApiKeyConfigured,
    masterEmail: systemConfig.masterEmail || 'baanpakkru@gmail.com',
    replyToEmail: systemConfig.replyToEmail || 'baanpakkru@gmail.com',
  });

  useEffect(() => {
    setGeneralConfig((current) => {
      const nextAcademicYear = systemConfig.academicYear;
      const nextSemester = systemConfig.currentSemester;
      const nextSemesterOptions = systemConfig.semesterOptions || DEFAULT_SEMESTER_OPTIONS;
      const nextGradingSystem = systemConfig.gradingSystem || 'thai';
      const nextStaffPositionOptions = systemConfig.staffPositionOptions || DEFAULT_STAFF_POSITION_OPTIONS;
      const nextStartTime = persistedSchoolStartTime;
      const nextLateCutoff = persistedLateCutoffTime;
      const nextAbsenceCutoff = persistedAbsenceCutoffTime;
      const nextCheckoutStart = persistedCheckoutStartTime;

      if (
        current.academicYear === nextAcademicYear &&
        current.currentSemester === nextSemester &&
        current.semesterOptions === nextSemesterOptions &&
        current.gradingSystem === nextGradingSystem &&
        current.staffPositionOptions === nextStaffPositionOptions &&
        current.schoolStartTime === nextStartTime &&
        current.lateCutoffTime === nextLateCutoff &&
        current.absenceCutoffTime === nextAbsenceCutoff &&
        current.checkoutStartTime === nextCheckoutStart
      ) {
        return current;
      }

      return {
        ...current,
        academicYear: nextAcademicYear,
        currentSemester: nextSemester,
        semesterOptions: nextSemesterOptions,
        gradingSystem: nextGradingSystem,
        staffPositionOptions: nextStaffPositionOptions,
        schoolStartTime: nextStartTime,
        lateCutoffTime: nextLateCutoff,
        absenceCutoffTime: nextAbsenceCutoff,
        checkoutStartTime: nextCheckoutStart,
      };
    });
  }, [
    activeSchool.id,
    systemConfig.academicYear,
    systemConfig.currentSemester,
    systemConfig.semesterOptions,
    systemConfig.gradingSystem,
    systemConfig.staffPositionOptions,
    persistedSchoolStartTime,
    persistedLateCutoffTime,
    persistedAbsenceCutoffTime,
    persistedCheckoutStartTime,
  ]);

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2500);
  };

  const handleSchoolLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSchoolLogoError(null);
    setSchoolLogoSuccess(null);
    setSchoolLogoUploading(true);
    try {
      const logoUrl = await uploadSchoolLogo(activeSchool.id, file);
      await onUpdateSchool?.({ logoUrl });
      setSchoolLogoSuccess(`บันทึกโลโก้${orgTerms.orgUnit}เรียบร้อยแล้ว`);
    } catch (error) {
      setSchoolLogoError(error instanceof Error ? error.message : `ไม่สามารถบันทึกโลโก้${orgTerms.orgUnit}ได้`);
    } finally {
      setSchoolLogoUploading(false);
      event.target.value = '';
    }
  };

  const handleSaveRoomOptions = async () => {
    if (!['admin', 'super_admin'].includes(currentRole)) {
      setRoomOptionsSaveError(`เฉพาะ${orgTerms.roleLabels.admin}เท่านั้นที่แก้ไขรายการ${orgTerms.groupSub}ได้`);
      return;
    }
    const roomOptions = [...new Set(
      customPresets.roomOptions
        .map((room) => normalizeTimetableRoomKey(room))
        .filter(Boolean)
    )];
    if (roomOptions.length === 0) {
      setRoomOptionsSaveError(`ต้องมี${orgTerms.groupSub}อย่างน้อย 1 รายการ`);
      return;
    }
    const previousRoomOptions = (activeSchool.roomOptions || []).map(normalizeTimetableRoomKey).filter(Boolean);
    const previousSet = new Set(previousRoomOptions);
    const nextSet = new Set(roomOptions);
    const removedRooms = previousRoomOptions.filter((room) => !nextSet.has(room));
    const addedRooms = roomOptions.filter((room) => !previousSet.has(room));
    if (previousRoomOptions.length === roomOptions.length) {
      const unambiguousRename =
        removedRooms.length === addedRooms.length &&
        removedRooms.every((removedRoom) => {
          const index = previousRoomOptions.indexOf(removedRoom);
          return addedRooms[removedRooms.indexOf(removedRoom)] === roomOptions[index];
        });
      if (previousRoomOptions.join('\n') !== roomOptions.join('\n') && !unambiguousRename) {
        setRoomOptionsSaveError('กรุณาแก้ชื่อห้องทีละรายการในตำแหน่งเดิม; ห้ามสลับลำดับหรือเปลี่ยนหลายรายการพร้อมกัน');
        return;
      }
    }
    if (!onUpdateSchool) {
      setRoomOptionsSaveError(`ไม่พบช่องทางบันทึกการตั้งค่า${orgTerms.orgUnit}`);
      return;
    }
    setRoomOptionsSaving(true);
    setRoomOptionsSaveError(null);
    try {
      await onUpdateSchool({ roomOptions });
      updateCustomPresets({ roomOptions });
    } catch (error) {
      setRoomOptionsSaveError(error instanceof Error ? error.message : `บันทึกรายการ${orgTerms.groupSub}ไม่สำเร็จ`);
    } finally {
      setRoomOptionsSaving(false);
    }
  };

  const handleSaveGradeMappings = async () => {
    if (!onUpdateSchool) {
      setGradeMappingsError('ไม่พบช่องทางบันทึกการตั้งค่าโรงเรียน');
      return;
    }
    setGradeMappingsSaving(true);
    setGradeMappingsError(null);
    try {
      await onUpdateSchool({ gradeLevelInternationalMappings: gradeMappings });
    } catch (error) {
      setGradeMappingsError(error instanceof Error ? error.message : 'บันทึกการเทียบระดับชั้นไม่สำเร็จ');
    } finally {
      setGradeMappingsSaving(false);
    }
  };

  const handlePrimaryCourseCreditSettingChange = async (showPrimaryCourseCredits: boolean) => {
    if (!onUpdateSchool) {
      setPrimaryCourseCreditSettingError(`ไม่พบช่องทางบันทึกการตั้งค่า${orgTerms.orgUnit}`);
      return;
    }
    setSavingPrimaryCourseCreditSetting(true);
    setPrimaryCourseCreditSettingError(null);
    try {
      await onUpdateSchool({ showPrimaryCourseCredits });
    } catch (error) {
      setPrimaryCourseCreditSettingError(error instanceof Error ? error.message : 'บันทึกการตั้งค่าไม่สำเร็จ');
    } finally {
      setSavingPrimaryCourseCreditSetting(false);
    }
  };

  const isAutoDeleteSelfiesEnabled = localFlags.autoDeleteSelfiesAfterCheckout !== false;
  const selfieRetentionMinutes = normalizeSelfieRetentionMinutes(localFlags.selfieRetentionAfterCheckoutMinutes);
  const storedSelfieCount = useMemo(
    () => attendance.filter((record) => Boolean(record.photoUrl || record.photoStoragePath)).length,
    [attendance]
  );

  const handleToggleAutoDeleteSelfies = (nextEnabled?: boolean) => {
    const resolvedNext = typeof nextEnabled === 'boolean' ? nextEnabled : !isAutoDeleteSelfiesEnabled;
    const nextFlags: SchoolFeatureFlags = {
      ...localFlags,
      autoDeleteSelfiesAfterCheckout: resolvedNext,
      selfieRetentionAfterCheckoutMinutes: selfieRetentionMinutes,
    };
    setLocalFlags(nextFlags);
    saveSchoolFeatureFlags(activeSchool.id, nextFlags);
    onUpdateFeatureFlags?.(nextFlags);
    setQuickSwitchMessage(
      resolvedNext
        ? `เปิดระบบลบรูปเซลฟี่อัตโนมัติหลังเช็คเอาท์ ${selfieRetentionMinutes} นาทีแล้ว`
        : 'ปิดระบบลบรูปเซลฟี่อัตโนมัติชั่วคราวแล้ว'
    );
    window.setTimeout(() => setQuickSwitchMessage(null), 3000);
  };

  const handleChangeSelfieRetentionMinutes = (minutes: number) => {
    const normalized = normalizeSelfieRetentionMinutes(minutes);
    const nextFlags: SchoolFeatureFlags = {
      ...localFlags,
      autoDeleteSelfiesAfterCheckout: isAutoDeleteSelfiesEnabled,
      selfieRetentionAfterCheckoutMinutes: normalized,
    };
    setLocalFlags(nextFlags);
    saveSchoolFeatureFlags(activeSchool.id, nextFlags);
    onUpdateFeatureFlags?.(nextFlags);
    setSelfieCleanupFeedback({
      type: 'success',
      text: `ตั้งเวลาเก็บภาพเซลฟี่หลังเช็คเอาท์เป็น ${normalized} นาทีแล้ว (ประวัติการมาเรียนอยู่ครบ)`,
    });
  };

  const handleRunSelfieCleanupNow = async () => {
    if (!onCleanupDueSelfies || isCleaningSelfies) return;
    setIsCleaningSelfies(true);
    setSelfieCleanupFeedback(null);
    try {
      const result = await onCleanupDueSelfies({
        silent: false,
        retentionMinutes: selfieRetentionMinutes,
      });
      if (result.clearedRecordsCount > 0 || result.deletedPhotosCount > 0) {
        setSelfieCleanupFeedback({
          type: 'success',
          text: `ลบรูปที่ครบกำหนดแล้ว ${result.deletedPhotosCount} ไฟล์ (${result.clearedRecordsCount} รายการ: หลังเช็คเอาท์ ${result.matchedByCheckoutCount} · ค้างจากวันก่อน ${result.matchedPreviousDaysCount}) โดยบันทึกเวลาเช็คชื่ออยู่ครบถ้วน`,
        });
      } else {
        setSelfieCleanupFeedback({
          type: 'success',
          text: `ยังไม่มีรูปที่ครบกำหนดลบในขณะนี้ (เก็บภาพไว้ ${selfieRetentionMinutes} นาทีหลังเช็คเอาท์ และลบของวันก่อนหน้าอัตโนมัติ)`,
        });
      }
    } catch (error) {
      setSelfieCleanupFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'ไม่สามารถลบรูปเซลฟี่ที่ครบกำหนดได้',
      });
    } finally {
      setIsCleaningSelfies(false);
    }
  };

  const attendanceAlertPolicy = useMemo(
    () => normalizeAttendanceAlertPolicy(localFlags),
    [localFlags],
  );

  const isAttendanceTimesDirty =
    generalConfig.schoolStartTime !== persistedSchoolStartTime ||
    generalConfig.lateCutoffTime !== persistedLateCutoffTime ||
    generalConfig.absenceCutoffTime !== persistedAbsenceCutoffTime ||
    generalConfig.checkoutStartTime !== persistedCheckoutStartTime;

  const updateAttendancePolicyFlags = (partial: Partial<SchoolFeatureFlags>, feedbackMsg?: string) => {
    const normalizedTimes = {
      schoolStartTime: normalizeCutoffTime(generalConfig.schoolStartTime, persistedSchoolStartTime),
      lateCutoffTime: normalizeCutoffTime(generalConfig.lateCutoffTime, persistedLateCutoffTime),
      absenceCutoffTime: normalizeCutoffTime(generalConfig.absenceCutoffTime, persistedAbsenceCutoffTime),
      checkoutStartTime: normalizeCutoffTime(generalConfig.checkoutStartTime, persistedCheckoutStartTime),
    };
    const policyPatch: Partial<SchoolFeatureFlags> = {
      ...normalizedTimes,
      ...partial,
    };
    const nextFlags: SchoolFeatureFlags = {
      ...localFlags,
      ...policyPatch,
    };
    setLocalFlags(nextFlags);
    saveSchoolFeatureFlags(activeSchool.id, nextFlags);
    onUpdateFeatureFlags?.(nextFlags, { skipDbSync: true });
    onUpdateConfig({
      ...systemConfig,
      schoolStartTime: nextFlags.schoolStartTime || normalizedTimes.schoolStartTime,
      lateCutoffTime: nextFlags.lateCutoffTime || normalizedTimes.lateCutoffTime,
      absenceCutoffTime: nextFlags.absenceCutoffTime || normalizedTimes.absenceCutoffTime,
      checkoutStartTime: nextFlags.checkoutStartTime || normalizedTimes.checkoutStartTime,
    });
    setSaveError(null);
    void saveSchoolAttendancePolicyToDb(activeSchool.id, localFlags, policyPatch).then((result) => {
      if (result.warning) {
        setSaveError(`บันทึกในเครื่องแล้ว แต่ไม่สามารถซิงค์กับฐานข้อมูลได้: ${result.warning}`);
      }
    });
    if (feedbackMsg) {
      setQuickSwitchMessage(feedbackMsg);
      window.setTimeout(() => setQuickSwitchMessage(null), 3000);
    }
  };

  const handleRunAbsenceSweepNow = async (dryRun: boolean) => {
    if (isRunningAbsenceSweep) return;
    setIsRunningAbsenceSweep(true);
    setAbsenceSweepFeedback(null);
    try {
      const result = onRunAbsenceAlertSweep
        ? await onRunAbsenceAlertSweep({
            dryRun,
            notifyParents: !dryRun,
            notifyStaff: !dryRun,
          })
        : await runAbsenceAlertSweepOnServer({
            schoolId: activeSchool.id,
            dryRun,
            notifyParents: !dryRun,
            notifyStaff: !dryRun,
          });
      setAbsenceSweepPreview(result);
      if (!result.isInstructionalDay) {
        setAbsenceSweepFeedback({
          type: 'success',
          text: `วันนี้ (${result.dateStr}) เป็น${result.holidayNameTh || (isSchoolOrg ? 'วันหยุดเรียน' : 'วันหยุดทำการ')} ระบบงดส่งแจ้งเตือนขาดอัตโนมัติ`,
        });
      } else if (dryRun) {
        setAbsenceSweepFeedback({
          type: 'success',
          text: `ตรวจพบ${orgTerms.member}ที่ยังไม่สแกนเข้าและไม่ได้ยื่นใบลา ${result.missingStudentsCount} คน${
            result.consecutiveAbsentCount > 0 ? ` · ขาดต่อเนื่อง ${result.consecutiveAbsentCount} คน` : ''
          }`,
        });
      } else {
        setAbsenceSweepFeedback({
          type: 'success',
          text: `ส่งแจ้งเตือนแล้ว: ${orgTerms.guardian} ${result.parentNotificationsStored} รายการ (Push ${result.parentPushDelivered} · Email ${result.parentEmailSent})${
            result.staffNotified ? ` · แจ้ง${orgTerms.leader}/แอดมิน (Push ${result.staffPushDelivered} · Email ${result.staffEmailSent})` : ''
          }`,
        });
      }
    } catch (error) {
      setAbsenceSweepFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : `ไม่สามารถตรวจสอบรายชื่อ${orgTerms.member}ยังไม่สแกนเข้าได้`,
      });
    } finally {
      setIsRunningAbsenceSweep(false);
    }
  };

  const handleRunSafeCheckoutNow = async (dryRun: boolean) => {
    if (isRunningSafeCheckout) return;
    setIsRunningSafeCheckout(true);
    setSafeCheckoutFeedback(null);
    try {
      const result = onRunSafeCheckoutSweep
        ? await onRunSafeCheckoutSweep({
            dryRun,
            notifyParents: !dryRun,
            notifyStaff: !dryRun,
          })
        : await runSafeCheckoutSweepOnServer({
            schoolId: activeSchool.id,
            dryRun,
            notifyParents: !dryRun,
            notifyStaff: !dryRun,
          });
      setSafeCheckoutPreview(result);
      if (!result.isInstructionalDay) {
        setSafeCheckoutFeedback({
          type: 'success',
          text: `วันนี้ (${result.dateStr}) เป็น${result.holidayNameTh || (isSchoolOrg ? 'วันหยุดเรียน' : 'วันหยุดทำการ')} ระบบงดส่งแจ้งเตือน Safe Checkout อัตโนมัติ`,
        });
      } else if (dryRun) {
        setSafeCheckoutFeedback({
          type: 'success',
          text: `ตรวจพบ${orgTerms.member}ที่ยังไม่พบการสแกนออก ${result.missingCheckoutCount} คน (กำลังพักอยู่ที่${orgTerms.infirmaryTitle} ${result.infirmaryRestingCount} คน)`,
        });
      } else {
        setSafeCheckoutFeedback({
          type: 'success',
          text: `ส่งแจ้งเตือน Safe Checkout แล้ว: ${orgTerms.guardian} ${result.parentNotificationsStored} รายการ (Push ${result.parentPushDelivered} · Email ${result.parentEmailSent})${
            result.staffNotified ? ` · แจ้ง${orgTerms.leader}/แอดมิน (Push ${result.staffPushDelivered} · Email ${result.staffEmailSent})` : ''
          }`,
        });
      }
    } catch (error) {
      setSafeCheckoutFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : `ไม่สามารถตรวจสอบรายชื่อ${orgTerms.member}ช่วงเลิกงาน/เลิกเรียนได้`,
      });
    } finally {
      setIsRunningSafeCheckout(false);
    }
  };

  const toggleCareFeatureWithAudit = (
    key: keyof SchoolFeatureFlags,
    currentVal: boolean,
    labelTh: string,
  ) => {
    const nextVal = !currentVal;
    updateAttendancePolicyFlags(
      { [key]: nextVal } as Partial<SchoolFeatureFlags>,
      `${nextVal ? 'เปิด' : 'ปิด'} "${labelTh}" แล้ว`,
    );
    appendAuditLog(activeSchool.id, {
      actorName: currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || 'Admin',
      actorRole: currentRole,
      actionType: 'feature_flags_update',
      targetLabel: labelTh,
      details: nextVal ? 'เปิดใช้งานจากศูนย์ตั้งค่า Admin' : 'ปิดใช้งานจากศูนย์ตั้งค่า Admin',
    });
  };

  const handleRunHomeroomDigestNow = async (dryRun: boolean) => {
    if (isRunningHomeroomDigest) return;
    setIsRunningHomeroomDigest(true);
    setHomeroomDigestFeedback(null);
    try {
      const result = onRunHomeroomDigest
        ? await onRunHomeroomDigest({ dryRun, dedupeDaily: false })
        : await runHomeroomDigestOnServer({ schoolId: activeSchool.id, dryRun, dedupeDaily: false });
      setHomeroomDigestPreview(result);
      setHomeroomDigestFeedback({
        type: 'success',
        text: dryRun
          ? `สรุปข้อมูลประจำวันแล้ว: พบ ${result.roomsWithAlerts} ${orgTerms.groupSub}ที่มีรายการเฝ้าระวัง จาก ${result.roomsEvaluated} ${orgTerms.groupSub}`
          : `ส่งสรุปประจำวันให้${orgTerms.homeroomLeader}แล้ว ${result.digestsSent} ${orgTerms.groupSub} (Push ${result.pushDelivered})`,
      });
    } catch (error) {
      setHomeroomDigestFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : `ไม่สามารถประมวลผลสรุป${orgTerms.homeroomLeader}ได้`,
      });
    } finally {
      setIsRunningHomeroomDigest(false);
    }
  };

  const handleSaveAttendanceCutoff = async () => {
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    const rawTimes = {
      schoolStartTime: generalConfig.schoolStartTime.trim(),
      lateCutoffTime: generalConfig.lateCutoffTime.trim(),
      absenceCutoffTime: generalConfig.absenceCutoffTime.trim(),
      checkoutStartTime: generalConfig.checkoutStartTime.trim(),
    };
    if (
      !timeRegex.test(rawTimes.schoolStartTime) ||
      !timeRegex.test(rawTimes.lateCutoffTime) ||
      !timeRegex.test(rawTimes.absenceCutoffTime) ||
      !timeRegex.test(rawTimes.checkoutStartTime)
    ) {
      setSaveError(
        lang === 'th'
          ? 'กรุณาระบุเวลาในรูปแบบ ชม.:นาที (00:00–23:59) ให้ครบทั้ง 4 ช่อง'
          : 'Please enter valid times (HH:MM) for all 4 fields.',
      );
      return;
    }

    setIsSavingSettings(true);
    setSaveError(null);
    setSaveSuccess(false);
    setSaveSuccessMessage(null);
    try {
      const policyPatch: Partial<SchoolFeatureFlags> = {
        ...rawTimes,
        absenceAlertGraceMinutes: attendanceAlertPolicy.absenceAlertGraceMinutes,
        autoNotifyParentOnAbsent: attendanceAlertPolicy.autoNotifyParentOnAbsent,
        autoNotifyMissingCheckinAfterCutoff: attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff,
        autoNotifyParentsMissingCheckin: attendanceAlertPolicy.autoNotifyParentsMissingCheckin,
        consecutiveAbsenceAlertDays: attendanceAlertPolicy.consecutiveAbsenceAlertDays,
        safeCheckoutAlertEnabled: attendanceAlertPolicy.safeCheckoutAlertEnabled,
        autoNotifyParentOnCheckout: attendanceAlertPolicy.autoNotifyParentOnCheckout,
        checkoutAlertGraceMinutes: attendanceAlertPolicy.checkoutAlertGraceMinutes,
      };
      const result = await saveSchoolAttendancePolicyToDb(activeSchool.id, localFlags, policyPatch);
      const syncedFlags = result.flags;
      setLocalFlags(syncedFlags);
      setGeneralConfig((prev) => ({
        ...prev,
        ...rawTimes,
      }));
      onUpdateFeatureFlags?.(syncedFlags, { skipDbSync: true });
      onUpdateConfig({
        ...systemConfig,
        ...rawTimes,
      });
      if (result.warning) {
        setSaveError(`บันทึกเวลาเรียนในเครื่องนี้แล้ว แต่ไม่สามารถซิงค์กับฐานข้อมูลได้: ${result.warning}`);
      } else {
        const msg =
          lang === 'th'
            ? `บันทึกเวลาเรียน & การมาเรียนแล้ว (เริ่ม ${rawTimes.schoolStartTime} น. · ตัดสาย ${rawTimes.lateCutoffTime} น. · ตัดขาด ${rawTimes.absenceCutoffTime} น. · เช็คเอาท์ ${rawTimes.checkoutStartTime} น.)${result.savedToSupabase ? '' : ' · บันทึกไว้ในเครื่องนี้'}`
            : `Saved attendance schedule (${rawTimes.schoolStartTime} / ${rawTimes.lateCutoffTime} / ${rawTimes.absenceCutoffTime} / ${rawTimes.checkoutStartTime})`;
        setSaveSuccessMessage(msg);
        setSaveSuccess(true);
        setQuickSwitchMessage(msg);
        window.setTimeout(() => setQuickSwitchMessage(null), 3500);
        window.setTimeout(() => setSaveSuccess(false), 3500);
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : lang === 'th'
            ? 'บันทึกเวลาเรียน & การมาเรียนไม่สำเร็จ'
            : 'Failed to save attendance times',
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleSave = async () => {
    if (activeTab === 'attendance_cutoff') {
      await handleSaveAttendanceCutoff();
      return;
    }

    setSaveError(null);
    setSaveSuccess(false);
    setSaveSuccessMessage(null);
    const semesterOptions = [...new Set(generalConfig.semesterOptions.map((term) => term.trim()).filter(Boolean))];
    const staffPositionOptions = [...new Set(generalConfig.staffPositionOptions.map((position) => position.trim()).filter(Boolean))];
    if (semesterOptions.length === 0 || staffPositionOptions.length === 0) {
      setSaveError(`กรุณาระบุ${orgTerms.termSemesterLabel}และตำแหน่งบุคลากรอย่างน้อยประเภทละ 1 รายการ`);
      return;
    }

    const normalizedTimes = {
      schoolStartTime: normalizeCutoffTime(generalConfig.schoolStartTime, persistedSchoolStartTime),
      lateCutoffTime: normalizeCutoffTime(generalConfig.lateCutoffTime, persistedLateCutoffTime),
      absenceCutoffTime: normalizeCutoffTime(generalConfig.absenceCutoffTime, persistedAbsenceCutoffTime),
      checkoutStartTime: normalizeCutoffTime(generalConfig.checkoutStartTime, persistedCheckoutStartTime),
    };

    const updated: SystemConfig = {
      ...systemConfig,
      academicYear: generalConfig.academicYear,
      currentSemester: generalConfig.currentSemester,
      semesterOptions,
      gradingSystem: generalConfig.gradingSystem,
      staffPositionOptions,
      ...normalizedTimes,
      resendFromEmail: generalConfig.resendFromEmail,
      resendApiKeyConfigured: generalConfig.resendApiKeyConfigured,
      masterEmail: generalConfig.masterEmail,
      replyToEmail: generalConfig.replyToEmail,
    };

    const schoolGeneralChanged =
      generalConfig.academicYear !== activeSchool.academicYear ||
      generalConfig.currentSemester !== activeSchool.currentSemester ||
      generalConfig.gradingSystem !== (activeSchool.gradingSystem || 'thai') ||
      JSON.stringify(semesterOptions) !== JSON.stringify(activeSchool.semesterOptions || DEFAULT_SEMESTER_OPTIONS) ||
      JSON.stringify(staffPositionOptions) !== JSON.stringify(activeSchool.staffPositionOptions || DEFAULT_STAFF_POSITION_OPTIONS);

    setIsSavingSettings(true);
    try {
      let schoolSaveWarning: string | null = null;
      if (['admin', 'super_admin'].includes(currentRole) && (activeTab === 'school_general' || schoolGeneralChanged)) {
        try {
          await onUpdateSchool?.({
            academicYear: generalConfig.academicYear,
            currentSemester: generalConfig.currentSemester,
            semesterOptions,
            gradingSystem: generalConfig.gradingSystem,
            staffPositionOptions,
          });
        } catch (schoolErr) {
          schoolSaveWarning = schoolErr instanceof Error ? schoolErr.message : `บันทึกการตั้งค่า${orgTerms.orgUnit}ไม่สำเร็จ`;
          if (activeTab === 'school_general') {
            throw schoolErr;
          }
        }
      }

      const policyPatch: Partial<SchoolFeatureFlags> = {
        ...normalizedTimes,
        absenceAlertGraceMinutes: attendanceAlertPolicy.absenceAlertGraceMinutes,
        autoNotifyParentOnAbsent: attendanceAlertPolicy.autoNotifyParentOnAbsent,
        autoNotifyMissingCheckinAfterCutoff: attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff,
        autoNotifyParentsMissingCheckin: attendanceAlertPolicy.autoNotifyParentsMissingCheckin,
        consecutiveAbsenceAlertDays: attendanceAlertPolicy.consecutiveAbsenceAlertDays,
        customMenuLabels: normalizeCustomMenuLabels(localFlags.customMenuLabels),
      };
      const result = await saveSchoolAttendancePolicyToDb(activeSchool.id, localFlags, policyPatch);
      const syncedFlags: SchoolFeatureFlags = {
        ...result.flags,
        customMenuLabels: normalizeCustomMenuLabels(localFlags.customMenuLabels),
      };
      saveSchoolFeatureFlags(activeSchool.id, syncedFlags);
      setLocalFlags(syncedFlags);
      onUpdateFeatureFlags?.(syncedFlags, { skipDbSync: true });
      onUpdateConfig(updated);

      if (result.warning || schoolSaveWarning) {
        setSaveError(
          [schoolSaveWarning, result.warning ? `บันทึกเวลาเรียนในเครื่องแล้ว แต่ไม่สามารถซิงค์กับฐานข้อมูลได้: ${result.warning}` : null]
            .filter(Boolean)
            .join(' · '),
        );
      } else {
        setSaveSuccessMessage(
          lang === 'th'
            ? 'บันทึกการตั้งค่าระบบและเงื่อนไขการแจ้งเตือนเรียบร้อยแล้ว'
            : 'System settings saved successfully.',
        );
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      }
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : `บันทึกการตั้งค่า${orgTerms.orgUnit}ไม่สำเร็จ`);
    } finally {
      setIsSavingSettings(false);
    }
  };

  const rawSettingsNavSections: Array<{
    groupLabel: string;
    tone: string;
    groupIcon: React.ComponentType<{ className?: string }>;
    items: Array<{
      id: SystemSettingsTab;
      label: string;
      icon: React.ComponentType<{ className?: string }>;
      adminOnly?: boolean;
    }>;
  }> = [
    {
      groupLabel: lang === 'th' ? 'ศูนย์ควบคุม' : 'Control',
      tone: 'tone-3',
      groupIcon: Shield,
      items: [
        { id: 'control_overview', label: lang === 'th' ? 'ภาพรวมระบบ' : 'Overview', icon: LayoutGrid },
        { id: 'school_permissions', label: lang === 'th' ? 'สิทธิ์บทบาท' : 'Permissions', icon: Shield, adminOnly: true },
        { id: 'game_controls', label: lang === 'th' ? 'เปิด-ปิดเกมส์' : 'Game Controls', icon: Gamepad2, adminOnly: true },
        { id: 'pdpa_compliance', label: lang === 'th' ? 'PDPA ความยินยอม & Audit' : 'PDPA & Privacy', icon: Lock, adminOnly: true },
        { id: 'saas_audit', label: lang === 'th' ? 'แพ็กเกจ AI & Audit Log' : 'Packages & Audit', icon: Sliders, adminOnly: true },
      ],
    },
    {
      groupLabel: lang === 'th' ? `${orgTerms.orgUnit} & GPS` : `${orgTerms.orgUnit} & GPS`,
      tone: 'tone-1',
      groupIcon: Building2,
      items: [
        {
          id: 'school_general',
          label: lang === 'th' ? `ข้อมูล${orgTerms.orgUnit} & สำรองข้อมูล` : 'General & Backup',
          icon: Building2,
        },
        { id: 'school_gps', label: lang === 'th' ? 'พิกัด GPS & จุดลงเวลา' : 'GPS & Check-in Points', icon: MapPin },
        { id: 'attendance_cutoff', label: lang === 'th' ? 'เวลาเข้า-ออก & ตัดสาย' : 'Attendance Cutoff', icon: Clock },
      ],
    },
    {
      groupLabel:
        lang === 'th'
          ? isSchoolOrg
            ? 'บัญชีนักเรียน & ผู้ปกครอง'
            : `บัญชี${orgTerms.memberPlural} & ลิงก์เข้าใช้`
          : 'Member & Portal Accounts',
      tone: 'tone-7',
      groupIcon: KeyRound,
      items: [
        { id: 'student_accounts', label: lang === 'th' ? 'อนุมัติ & ออกรหัสบัญชี' : 'Accounts & Passwords', icon: KeyRound, adminOnly: true },
        { id: 'student_login_config', label: lang === 'th' ? `ลิงก์${orgTerms.orgUnit} & QR` : 'Portal Link & QR', icon: GraduationCap, adminOnly: true },
      ],
    },
  ];

  const settingsNavSections = rawSettingsNavSections
    .map((section) => ({
      ...section,
      items: section.items.filter((item) => !item.adminOnly || ['admin', 'super_admin'].includes(currentRole)),
    }))
    .filter((section) => section.items.length > 0);

  const allVisibleNavItems = settingsNavSections.flatMap((s) => s.items);

  return (
    <div className={`flex flex-col space-y-3 ${getModuleTone('system_settings')}`}>
      {/* Slim Single-Row Header */}
      <PageHeader
        compact
        icon={<FutureNavIcon tab="system_settings" size={20} active />}
        kicker={`07 · ${lang === 'th' ? 'ตั้งค่าระบบ & ประสานงาน' : 'Settings & Governance'}`}
        title={lang === 'th' ? `ตั้งค่าระบบ${orgTerms.orgUnit}` : `${orgTerms.orgUnit} System Settings`}
        description={
          <span className="tabular-nums">
            {lang === 'th'
              ? `${isSchoolOrg ? 'เข้าเรียน' : 'เริ่มงาน/อบรม'} ${generalConfig.schoolStartTime} น. · ตัดสาย ${generalConfig.lateCutoffTime} น. · ${isSchoolOrg ? 'ตัดขาด' : 'ตัดขาดงาน/อบรม'} ${generalConfig.absenceCutoffTime} น.`
              : `Start ${generalConfig.schoolStartTime} · Late ${generalConfig.lateCutoffTime} · Absent ${generalConfig.absenceCutoffTime}`}
          </span>
        }
        actions={
          <>
            <ModuleTourTrigger moduleId="system_settings" lang={lang} />
            <button
              type="button"
              onClick={handleSave}
              disabled={isSavingSettings}
              className="btn-action-primary px-4 py-2 whitespace-nowrap shrink-0 disabled:opacity-60"
            >
              {isSavingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              <span>{lang === 'th' ? (isSavingSettings ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า') : (isSavingSettings ? 'Saving...' : 'Save Settings')}</span>
            </button>
          </>
        }
      />

      {/* Save Success Banner */}
      {saveSuccess && (
        <div className="px-4 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-200 text-xs font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
            <span>{saveSuccessMessage || 'บันทึกการตั้งค่าระบบและเงื่อนไขการแจ้งเตือนเรียบร้อยแล้ว'}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveSuccess(false)}
            aria-label="ปิดการแจ้งเตือน"
            className="text-emerald-800 dark:text-emerald-200 hover:text-emerald-950 dark:hover:text-white p-1 rounded cursor-pointer inline-flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Save Error Banner (visible across all settings tabs) */}
      {saveError && (
        <div role="alert" className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 text-xs font-medium flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-rose-700 dark:text-rose-300 shrink-0" />
            <span>{saveError}</span>
          </div>
          <button
            type="button"
            onClick={() => setSaveError(null)}
            aria-label="ปิดข้อความผิดพลาด"
            className="text-rose-800 dark:text-rose-200 hover:text-rose-950 dark:hover:text-white p-1 rounded cursor-pointer inline-flex items-center justify-center"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 2-Column Settings Architecture: Clean Left Navigation Rail + Content Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-[232px_minmax(0,1fr)] gap-4 items-start">
        {/* Mobile Section Switcher */}
        <div className="lg:hidden saas-card p-2">
          <label htmlFor="mobile-settings-nav" className="sr-only">
            {lang === 'th' ? 'เลือกหมวดตั้งค่าระบบ' : 'Select settings section'}
          </label>
          <select
            id="mobile-settings-nav"
            value={activeTab}
            onChange={(e) => setActiveTab(e.target.value as SystemSettingsTab)}
            className="w-full h-10 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 text-xs font-semibold text-[var(--color-text-title)]"
          >
            {allVisibleNavItems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {/* Desktop Left Navigation Rail */}
        <aside
          data-guide-id="settings-tabs"
          aria-label={lang === 'th' ? 'หมวดตั้งค่าระบบ' : 'Settings navigation'}
          className="hidden lg:block saas-card p-2.5 space-y-3 sticky top-3"
        >
          {settingsNavSections.map((section, idx) => {
            const GroupIcon = section.groupIcon;
            return (
              <div
                key={section.groupLabel}
                className={`${section.tone} ${idx > 0 ? 'pt-2.5 border-t border-[var(--color-border)] space-y-1' : 'space-y-1'}`}
              >
                <div className="px-2 py-1 flex items-center gap-1.5 text-[11px] font-bold text-[var(--tone)]">
                  <span className="w-4 h-4 rounded flex items-center justify-center bg-[var(--tone-soft)] text-[var(--tone)] shrink-0">
                    <GroupIcon className="w-2.5 h-2.5" />
                  </span>
                  <span className="truncate">{section.groupLabel}</span>
                </div>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-active={isActive}
                      onClick={() => setActiveTab(item.id)}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs text-left border transition cursor-pointer ${
                        isActive
                          ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-semibold border-[color-mix(in_srgb,var(--tone)_24%,transparent)]'
                          : 'border-transparent text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)]'
                      }`}
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[var(--tone)]' : 'text-[var(--tone)]/80'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </aside>

      {/* Tab Panels Container */}
      <div data-guide-id="settings-overview-panel" className="min-w-0 space-y-4">
      {/* TAB 0: UNIFIED SYSTEM CONTROL OPERATIONS OVERVIEW */}
      {activeTab === 'control_overview' && (() => {
        const policies = getSchoolRolePolicies(activeSchool.id, activeOrgType, lang);
        const enabledPolicyCount = policies.filter((p) => p.enabled).length;
        const policyById = new Map(policies.map((p) => [p.id, p]));
        const adminTeachers = teachers.filter((t) => Boolean(t.isSchoolAdmin));
        const recentLogs = getAuditLogs(activeSchool.id).slice(0, 5);
        const gpsConfigured = Boolean(
          (campusGates.length > 0) ||
          (Number.isFinite(activeSchool.latitude) && Number.isFinite(activeSchool.longitude))
        );

        const handleQuickPolicyToggle = (policyId: SchoolPolicyId, labelTh: string) => {
          const updated = policies.map((p) =>
            p.id === policyId ? { ...p, enabled: !p.enabled } : p
          );
          saveSchoolRolePolicies(activeSchool.id, updated);
          const nextState = updated.find((p) => p.id === policyId)?.enabled;
          appendAuditLog(activeSchool.id, {
            actorName: currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || 'Admin',
            actorRole: currentRole,
            actionType: 'feature_flags_update',
            targetLabel: labelTh,
            details: nextState ? 'เปิดใช้งานสิทธิ์จากศูนย์ควบคุมระบบ' : 'ปิดสิทธิ์จากศูนย์ควบคุมระบบ',
          });
          setPolicyTick((t) => t + 1);
          setQuickSwitchMessage(`${nextState ? 'เปิด' : 'ปิด'} "${labelTh}" แล้ว`);
          window.setTimeout(() => setQuickSwitchMessage(null), 2600);
        };

        const handleQuickStudentAiToggle = () => {
          const nextAllowAi = localFlags.allowStudentsAi === false;
          const nextFlags: SchoolFeatureFlags = {
            ...localFlags,
            allowStudentsAi: nextAllowAi,
          };
          setLocalFlags(nextFlags);
          saveSchoolFeatureFlags(activeSchool.id, nextFlags);
          onUpdateFeatureFlags?.(nextFlags);
          appendAuditLog(activeSchool.id, {
            actorName: currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || 'Admin',
            actorRole: currentRole,
            actionType: 'feature_flags_update',
            targetLabel: `สิทธิ์ใช้งาน AI สำหรับ${orgTerms.member}`,
            details: nextAllowAi ? `อนุญาตให้${orgTerms.member}ใช้งาน AI Tutor / Diagnostic` : `ระงับฟีเจอร์ AI สำหรับ${orgTerms.member}ชั่วคราว`,
          });
          setQuickSwitchMessage(`${nextAllowAi ? 'เปิด' : 'ปิด'}ฟีเจอร์ AI สำหรับ${orgTerms.member}แล้ว`);
          window.setTimeout(() => setQuickSwitchMessage(null), 2600);
        };

        const controlPillars: Array<{
          id: SystemSettingsTab;
          category: string;
          title: string;
          statusLabel: string;
          ready: boolean;
          detail: string;
          icon: React.ComponentType<{ className?: string }>;
          actionLabel: string;
        }> = [
          {
            id: 'school_gps',
            category: 'ตำแหน่ง & จุดสแกนลงเวลา',
            title: 'พิกัด GPS & รัศมี Geofence',
            statusLabel: gpsConfigured ? 'พร้อมใช้งาน' : 'ยังไม่ปักพิกัด',
            ready: gpsConfigured,
            detail: campusGates.length > 0
              ? `กำหนดจุดสแกนแล้ว ${campusGates.length} จุด · รัศมีหลัก ${activeSchool.geofenceRadiusMeters || 200} ม.`
              : Number.isFinite(activeSchool.latitude)
              ? `พิกัดหลัก ${Number(activeSchool.latitude).toFixed(4)}, ${Number(activeSchool.longitude).toFixed(4)} · รัศมี ${activeSchool.geofenceRadiusMeters || 200} ม.`
              : `กรุณาตั้งค่าพิกัด${orgTerms.orgUnit}เพื่อเปิดเช็คชื่อด้วยมือถือในรัศมี`,
            icon: MapPin,
            actionLabel: 'ตั้งค่า GPS & จุดสแกน',
          },
          {
            id: 'school_permissions',
            category: 'ความปลอดภัย & สิทธิ์',
            title: `สิทธิ์บทบาท ${orgTerms.roleLabels.teacher} / ${orgTerms.roleLabels.student} / ${orgTerms.roleLabels.parent}`,
            statusLabel: `${enabledPolicyCount}/${policies.length} สิทธิ์เปิดอยู่`,
            ready: enabledPolicyCount > 0,
            detail: `${orgTerms.leader}ที่มีสิทธิ์ผู้ดูแล (Admin Switch): ${adminTeachers.length} คน · กำหนดสิทธิ์แยกตามบทบาททันที`,
            icon: ShieldCheck,
            actionLabel: 'จัดการสิทธิ์ทั้งหมด',
          },
          {
            id: 'attendance_cutoff',
            category: isSchoolOrg ? 'เวลาเรียน & การมาเรียน' : 'เวลาเข้า-ออกงาน/อบรม',
            title: isSchoolOrg ? 'เวลาเข้าเรียน ตัดสาย และเวลาเลิกเรียน' : 'เวลาเริ่มงาน/อบรม ตัดสาย และเลิกงาน',
            statusLabel: `ตัดสาย ${generalConfig.lateCutoffTime} น.`,
            ready: Boolean(generalConfig.lateCutoffTime && generalConfig.absenceCutoffTime),
            detail: `เริ่ม ${generalConfig.schoolStartTime} น. · ตัดสาย ${generalConfig.lateCutoffTime} น. · ตัดขาด ${generalConfig.absenceCutoffTime} น. · เช็คเอาท์ ${generalConfig.checkoutStartTime} น.`,
            icon: Clock,
            actionLabel: isSchoolOrg ? 'ตั้งค่าเวลาเรียน' : 'ตั้งค่าเวลาเข้า-ออก',
          },
          {
            id: 'school_general',
            category: `โครงสร้าง${orgTerms.orgUnit}`,
            title: `${orgTerms.termYearLabel} ${orgTerms.termSemesterLabel} โลโก้ และประเภทองค์กร`,
            statusLabel: `${orgTerms.termYearLabel} ${activeSchool.academicYear}/${activeSchool.currentSemester}`,
            ready: Boolean(activeSchool.academicYear && activeSchool.currentSemester),
            detail: `ระบบประเมิน: ${activeSchool.gradingSystem === 'international' ? 'International (A-F)' : isSchoolOrg ? 'สพฐ. ไทย (4.00)' : 'มาตราฐานไทย (0–4)'} · สำรองข้อมูล JSON ได้ทันที`,
            icon: Building2,
            actionLabel: `แก้ข้อมูล${orgTerms.orgUnit}`,
          },
          {
            id: 'student_accounts',
            category: 'บัญชีผู้ใช้งาน',
            title: `อนุมัติบัญชี & ลิงก์ล็อกอิน${orgTerms.orgUnit}`,
            statusLabel: `รหัส/ล็อกอิน: ${activeSchool.studentLoginIdentifierType === 'student_id_only' ? orgTerms.memberIdLabel : activeSchool.studentLoginIdentifierType === 'email_only' ? 'อีเมล' : 'ทั้งคู่'}`,
            ready: true,
            detail: `${orgTerms.memberPlural}ในระบบ ${students.length} คน · สร้างบัญชีเป็นชุด ออกรหัสชั่วคราว และตั้งค่าลิงก์ล็อกอิน${orgTerms.orgUnit}`,
            icon: KeyRound,
            actionLabel: `จัดการบัญชี${orgTerms.memberPlural}`,
          },
          {
            id: 'pdpa_compliance',
            category: 'คุ้มครองข้อมูลส่วนบุคคล (PDPA)',
            title: `ความยินยอม${orgTerms.guardian} & บันทึกดูข้อมูลอ่อนไหว`,
            statusLabel: 'พร้อมกำกับดูแล',
            ready: true,
            detail: `ปิดบังเลขบัตร 13 หลักอัตโนมัติ เก็บความยินยอม 4 วัตถุประสงค์ และบันทึก Audit การเปิดดูข้อมูลสุขภาพ/${isSchoolOrg ? 'SDQ' : 'ประวัติส่วนบุคคล'}`,
            icon: Lock,
            actionLabel: 'จัดการ PDPA & Audit',
          },
          {
            id: 'saas_audit',
            category: 'AI & ตรวจสอบย้อนหลัง',
            title: 'แพ็กเกจระบบ สิทธิ์ AI & Audit Log',
            statusLabel: localFlags.allowStudentsAi === false ? `AI ${orgTerms.member}: ปิด` : `AI ${orgTerms.member}: เปิด`,
            ready: true,
            detail: `บันทึก Audit Log ที่จัดเก็บ ${getAuditLogs(activeSchool.id).length} รายการ · ตรวจสอบการแก้คะแนน สลิป และตั้งค่า`,
            icon: Sliders,
            actionLabel: 'เปิด AI & Audit Log',
          },
          {
            id: 'game_controls',
            category: 'เกม & เมืองจำลอง',
            title: 'เปิด-ปิดเกมส์การเรียนรู้รายเกม',
            statusLabel: `${countEnabledGames(localFlags, currentRole)}/${GAME_CONTROL_CATALOG.length} เกมเปิดอยู่`,
            ready: countEnabledGames(localFlags, currentRole) > 0,
            detail: 'ควบคุมเปิด/ปิดเมืองจำลองชีวิต เกม Arcade 3D บอสเรด และห้องแล็บแยกทีละเกมทันที',
            icon: Gamepad2,
            actionLabel: 'จัดการเปิด-ปิดเกมส์',
          },
        ];

        const quickLiveToggles: Array<{
          id: string;
          label: string;
          desc: string;
          enabled: boolean;
          onToggle: () => void;
        }> = [
          {
            id: 'student_self_checkin',
            label: `เช็คชื่อด้วยมือถือ & GPS สำหรับ${orgTerms.memberPlural}`,
            desc: `ให้${orgTerms.memberPlural}สแกน QR / เซลฟี่เช็คอินในรัศมี GPS ที่${orgTerms.orgUnit}กำหนด`,
            enabled: policyById.get('student_self_checkin')?.enabled !== false,
            onToggle: () => handleQuickPolicyToggle('student_self_checkin', `เช็คชื่อด้วยมือถือ & GPS สำหรับ${orgTerms.memberPlural}`),
          },
          {
            id: 'student_view_grades',
            label: isSchoolOrg ? 'ให้นักเรียนดูเกรดและ ปพ. ออนไลน์' : `ให้${orgTerms.memberPlural}ดู${orgTerms.evaluationDoc}ออนไลน์`,
            desc: isSchoolOrg
              ? 'เปิดสิทธิ์ดูผลคะแนน GPAX และรายงานผลการเรียนด้วยตนเอง'
              : `เปิดสิทธิ์ดูผลคะแนนและ${orgTerms.evaluationDoc}ด้วยตนเอง`,
            enabled: policyById.get('student_view_grades')?.enabled !== false,
            onToggle: () => handleQuickPolicyToggle('student_view_grades', isSchoolOrg ? 'ให้นักเรียนดูเกรดและ ปพ. ออนไลน์' : `ให้${orgTerms.memberPlural}ดู${orgTerms.evaluationDoc}ออนไลน์`),
          },
          {
            id: 'allowStudentsAi',
            label: `เปิดใช้งานผู้ช่วย AI สำหรับ${orgTerms.memberPlural}`,
            desc: 'ควบคุมการเข้าถึง AI Diagnostic, Socratic Tutor และ Career Quest AI',
            enabled: localFlags.allowStudentsAi !== false,
            onToggle: handleQuickStudentAiToggle,
          },
          {
            id: 'auto_delete_selfies',
            label: `ลบรูปเซลฟี่เช็คชื่ออัตโนมัติ (หลังเช็คเอาท์ ${selfieRetentionMinutes} นาที)`,
            desc: 'ลบรูปเซลฟี่ทั้งขาเข้าและขาออกเมื่อเลยเวลาเช็คเอาท์และเคลียร์รูปค้างวันก่อน เพื่อประหยัดพื้นที่ Storage โดยคงเวลาเข้า-ออกไว้ครบถ้วน',
            enabled: isAutoDeleteSelfiesEnabled,
            onToggle: () => handleToggleAutoDeleteSelfies(),
          },
          {
            id: 'safeCheckoutAlertEnabled',
            label: isSchoolOrg ? 'แจ้งเตือนปลอดภัยช่วงเลิกเรียน (Safe Checkout Alert)' : 'แจ้งเตือนปลอดภัยช่วงเลิกงาน/อบรม (Safe Checkout Alert)',
            desc: `แจ้งเตือน${orgTerms.guardian}เมื่อเช็คเอาท์ และเตือน${orgTerms.leader}/${orgTerms.guardian}หากพ้นเวลาแล้วยังไม่พบสแกนออกหรือยังอยู่${orgTerms.infirmaryTitle}`,
            enabled: attendanceAlertPolicy.safeCheckoutAlertEnabled,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'safeCheckoutAlertEnabled',
                attendanceAlertPolicy.safeCheckoutAlertEnabled,
                'แจ้งเตือนปลอดภัยช่วงเช็คเอาท์ (Safe Checkout)',
              ),
          },
          {
            id: 'parentPickupPassEnabled',
            label: `บัตรรับตัว${orgTerms.member} & ผู้ประสานงาน (Pickup Pass QR)`,
            desc: `ให้${orgTerms.guardian}ออก QR Code + รหัส OTP 6 หลักสำหรับยืนยันรับตัวหรือรับกลับก่อนเวลา พร้อมสแกนยืนยันที่จุดคัดกรอง/${orgTerms.infirmaryTitle}`,
            enabled: attendanceAlertPolicy.parentPickupPassEnabled,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'parentPickupPassEnabled',
                attendanceAlertPolicy.parentPickupPassEnabled,
                `บัตรรับตัว${orgTerms.member} (Pickup Pass)`,
              ),
          },
          {
            id: 'autoNotifyExamEligibilityRisk',
            label: isSchoolOrg ? 'ระบบเฝ้าระวังสิทธิ์สอบอัตโนมัติ (<80% / เสี่ยง มส.)' : 'ระบบเฝ้าระวังเวลาเข้าร่วมอัตโนมัติ (<80%)',
            desc: isSchoolOrg
              ? 'คำนวณเวลาเรียนรายวิชาจากเช็คชื่อรายคาบและใบลา แล้วแจ้งเตือนครูผู้สอน ครูประจำชั้น และผู้ปกครองล่วงหน้า'
              : `คำนวณเวลาเข้าร่วม${orgTerms.course}จากการเช็คชื่อและใบลา แล้วแจ้งเตือน${orgTerms.leader}และ${orgTerms.guardian}ล่วงหน้า`,
            enabled: attendanceAlertPolicy.autoNotifyExamEligibilityRisk,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'autoNotifyExamEligibilityRisk',
                attendanceAlertPolicy.autoNotifyExamEligibilityRisk,
                isSchoolOrg ? 'ระบบเฝ้าระวังสิทธิ์สอบอัตโนมัติ (<80% / เสี่ยง มส.)' : 'ระบบเฝ้าระวังเวลาเข้าร่วมอัตโนมัติ (<80%)',
              ),
          },
          {
            id: 'msRemediationEnabled',
            label: isSchoolOrg ? 'ระบบซ่อมเสริมและบันทึกชดเชยเวลาเรียนแก้ มส.' : 'ระบบบันทึกชั่วโมงชดเชยเวลาเข้าร่วม',
            desc: isSchoolOrg
              ? 'ให้ครูบันทึกชั่วโมงเรียนซ่อมเสริม/งานชดเชย เพื่อหักลดชั่วโมงขาดและคืนสิทธิ์สอบอัตโนมัติพร้อมแจ้งผู้ปกครอง'
              : `ให้${orgTerms.leader}บันทึกชั่วโมงชดเชย เพื่อปรับปรุงสถิติการเข้าร่วมและแจ้งเตือนอัตโนมัติ`,
            enabled: attendanceAlertPolicy.msRemediationEnabled,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'msRemediationEnabled',
                attendanceAlertPolicy.msRemediationEnabled,
                isSchoolOrg ? 'ระบบซ่อมเสริมและบันทึกชดเชยแก้ มส.' : 'ระบบบันทึกชั่วโมงชดเชย',
              ),
          },
          {
            id: 'academicRiskWarningEnabled',
            label: isSchoolOrg ? 'ระบบเฝ้าระวังเสี่ยงติด ร / งานค้างส่ง & คะแนนเก็บไม่ครบ' : `ระบบเฝ้าระวัง${orgTerms.task}ค้างส่ง & ผลประเมินต่ำกว่าเกณฑ์`,
            desc: `ตรวจจับ${orgTerms.member}ที่ค้างส่งงานเกินเกณฑ์หรือคะแนนสะสมต่ำกว่าเกณฑ์ แล้วแจ้งเตือน${orgTerms.leader}และ${orgTerms.guardian}ก่อนสรุปผล`,
            enabled: attendanceAlertPolicy.academicRiskWarningEnabled,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'academicRiskWarningEnabled',
                attendanceAlertPolicy.academicRiskWarningEnabled,
                isSchoolOrg ? 'ระบบเฝ้าระวังเสี่ยงติด ร (งานค้าง & คะแนนเก็บ)' : `ระบบเฝ้าระวัง${orgTerms.task}ค้างส่ง & คะแนนสะสม`,
              ),
          },
          {
            id: 'homeroomDigestEnabled',
            label: `สรุปแจ้งเตือนประจำวันสำหรับ${orgTerms.homeroomLeader} (Daily Digest)`,
            desc: `รวมรายการ${orgTerms.member}ยังไม่เช็คอิน อยู่${orgTerms.infirmaryTitle} ยังไม่เช็คเอาท์ และความเสี่ยงของ${orgTerms.groupSub} ส่งให้${orgTerms.homeroomLeader}วันละ 1 รอบ`,
            enabled: attendanceAlertPolicy.homeroomDigestEnabled,
            onToggle: () =>
              toggleCareFeatureWithAudit(
                'homeroomDigestEnabled',
                attendanceAlertPolicy.homeroomDigestEnabled,
                `สรุปประจำวัน${orgTerms.homeroomLeader} (Daily Digest)`,
              ),
          },
        ];

        return (
          <div key={`control-${policyTick}`} className="space-y-4 animate-in fade-in duration-150">
            {quickSwitchMessage && (
              <div
                role="status"
                className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{quickSwitchMessage}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setQuickSwitchMessage(null)}
                  aria-label="ปิดข้อความ"
                  className="p-1 rounded cursor-pointer inline-flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* 6-Pillar System Readiness Matrix */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                    สถานะการทำงานและควบคุมระบบ{orgTerms.orgUnit} (ด้านหลัก)
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    กดเลือกหัวข้อเพื่อเข้าปรับตั้งค่าเชิงลึกได้ทันที
                  </p>
                </div>
                <span className="text-xs font-semibold tabular-nums text-[var(--color-text-muted)]">
                  พร้อมใช้งาน {controlPillars.filter((c) => c.ready).length}/{controlPillars.length} ด้าน
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-[var(--color-border)]">
                {controlPillars.map((pillar) => {
                  const Icon = pillar.icon;
                  return (
                    <div
                      key={pillar.id}
                      className="bg-[var(--color-card)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[var(--color-text-muted)] flex items-center gap-1.5 min-w-0 truncate">
                            <Icon className="w-3.5 h-3.5 text-[var(--tone)] shrink-0" />
                            <span className="truncate">{pillar.category}</span>
                          </span>
                          <span
                            className={`font-bold tabular-nums shrink-0 ${
                              pillar.ready
                                ? 'text-emerald-700 dark:text-emerald-300'
                                : 'text-amber-700 dark:text-amber-300'
                            }`}
                          >
                            {pillar.statusLabel}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                          {pillar.title}
                        </h3>
                        <p className="text-xs text-[var(--color-text-body)] leading-relaxed">
                          {pillar.detail}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-[var(--color-border)] flex justify-end">
                        <button
                          type="button"
                          onClick={() => setActiveTab(pillar.id)}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                        >
                          <span>{pillar.actionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Operational Switches + Dual-Privilege Admin Teachers */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
              {/* Left 7 cols: Instant System Switches */}
              <div className="xl:col-span-7 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                      <Lock className="w-4 h-4 text-[var(--tone)] shrink-0" />
                      <span>สวิตช์ควบคุมระบบด่วน (มีผลบังคับใช้ทันที)</span>
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      เปิด/ปิดสิทธิ์สำคัญและบันทึกเข้า Audit Log อัตโนมัติ
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('school_permissions')}
                    className="text-xs font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer shrink-0"
                  >
                    สิทธิ์ทั้งหมด →
                  </button>
                </div>

                <div className="divide-y divide-[var(--color-border)] flex-1">
                  {quickLiveToggles.map((item) => (
                    <div
                      key={item.id}
                      className="px-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--color-text-title)]">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                          {item.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.enabled}
                        onClick={item.onToggle}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                          item.enabled ? 'bg-[var(--color-primary)]' : 'bg-slate-400 dark:bg-slate-600'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                            item.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right 5 cols: Admin-Authorized Teachers Roster */}
              <div className="xl:col-span-5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden flex flex-col">
                <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[var(--tone)] shrink-0" />
                      <span>{orgTerms.leader}ที่ได้รับสิทธิ์ Admin ({adminTeachers.length})</span>
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      สามารถสลับใช้งานทั้งโหมด{orgTerms.roleLabels.teacher}และโหมด {orgTerms.roleLabels.admin} ได้
                    </p>
                  </div>
                  {onNavigateModule && (
                    <button
                      type="button"
                      onClick={() => onNavigateModule('teachers')}
                      className="text-xs font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer shrink-0"
                    >
                      จัดการสิทธิ์{orgTerms.leader} →
                    </button>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  {adminTeachers.length === 0 ? (
                    <div className="py-6 text-center space-y-2">
                      <p className="text-xs text-[var(--color-text-muted)]">
                        ยังไม่มีรายชื่อ{orgTerms.leader}ที่เปิดสิทธิ์เป็นผู้ดูแล{orgTerms.orgUnit} (isSchoolAdmin)
                      </p>
                      {onNavigateModule && (
                        <button
                          type="button"
                          onClick={() => onNavigateModule('teachers')}
                          className="btn-tool-neutral px-3 py-1.5 mx-auto"
                        >
                          ไปที่{orgTerms.leaderPlural}
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--color-border)]">
                      {adminTeachers.slice(0, 5).map((t) => (
                        <div key={t.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-bold text-[var(--color-text-title)] truncate">
                              {t.fullNameTh || t.fullNameEn}
                            </div>
                            <div className="text-[11px] text-[var(--color-text-muted)] truncate">
                              {t.positionTitle || t.department || orgTerms.leader} · {t.email || t.teacherIdNumber}
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 shrink-0">
                            สลับโหมดได้
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Recent System Audit Trail */}
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[var(--tone)] shrink-0" />
                  <span>กิจกรรมควบคุมระบบล่าสุด (Audit Trail)</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('saas_audit')}
                  className="text-xs font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                >
                  ดูทั้งหมด →
                </button>
              </div>
              {recentLogs.length === 0 ? (
                <p className="p-6 text-center text-xs text-[var(--color-text-muted)]">
                  ยังไม่มีบันทึกการเปลี่ยนแปลงระบบในเครื่องนี้ (เมื่อปรับสิทธิ์ เปลี่ยนภาคเรียน หรืออนุมัติสลิป ระบบจะบันทึกที่นี่)
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="table-comfortable w-full text-left text-xs">
                    <thead className="bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] text-[var(--color-text-muted)]">
                      <tr>
                        <th className="py-2 px-4">เวลา</th>
                        <th className="py-2 px-4">ผู้ดำเนินการ</th>
                        <th className="py-2 px-4">รายการ</th>
                        <th className="py-2 px-4">รายละเอียด</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {recentLogs.map((log) => (
                        <tr key={log.id} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="py-2 px-4 font-mono text-[11px] text-[var(--color-text-muted)] whitespace-nowrap tabular-nums">
                            {new Date(log.timestamp).toLocaleString('th-TH')}
                          </td>
                          <td className="py-2 px-4 font-semibold text-[var(--color-text-title)] whitespace-nowrap">
                            {log.actorName} · {log.actorRole}
                          </td>
                          <td className="py-2 px-4 font-medium text-[var(--color-text-title)]">
                            {log.targetLabel}
                          </td>
                          <td className="py-2 px-4 text-[var(--color-text-body)]">
                            {log.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* TAB 1: Attendance Cutoff Timers */}
      {activeTab === 'attendance_cutoff' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {quickSwitchMessage && (
            <div role="status" className="px-4 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-xs font-semibold text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{quickSwitchMessage}</span>
              </span>
              <button
                type="button"
                onClick={() => setQuickSwitchMessage(null)}
                aria-label="ปิดข้อความ"
                className="p-1 rounded cursor-pointer inline-flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                <Clock className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />
                <h3 className="font-bold text-sm">
                  {lang === 'th' ? 'การตั้งค่าเวลาเข้า-ออกและเกณฑ์ตัดสายอัตโนมัติ (Cutoff Times)' : 'Attendance & Cutoff Time Settings'}
                </h3>
                {isAttendanceTimesDirty && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                    {lang === 'th' ? 'ยังไม่บันทึก' : 'Unsaved'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleSaveAttendanceCutoff()}
                disabled={isSavingSettings}
                className="btn-action-primary px-3.5 py-1.5 text-xs whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {isSavingSettings ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                <span>{lang === 'th' ? (isSavingSettings ? 'กำลังบันทึก...' : 'บันทึกเวลาเข้า-ออก') : (isSavingSettings ? 'Saving...' : 'Save Times')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? isSchoolOrg
                      ? 'เวลาเริ่มกิจกรรมหน้าเสาธง'
                      : 'เวลาเริ่มงาน / เริ่มอบรม'
                    : 'Start Time'}
                </label>
                <input
                  type="time"
                  value={generalConfig.schoolStartTime}
                  onChange={(e) => setGeneralConfig((prev) => ({ ...prev, schoolStartTime: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'เวลาตัดสาย (Late Cutoff)' : 'Late Cutoff Time'}
                </label>
                <input
                  type="time"
                  value={generalConfig.lateCutoffTime}
                  onChange={(e) => setGeneralConfig((prev) => ({ ...prev, lateCutoffTime: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono font-bold text-amber-800 dark:text-amber-300"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? isSchoolOrg
                      ? 'เวลาตัดขาดเรียน (Absence Cutoff)'
                      : 'เวลาตัดขาดงาน/อบรม (Absence Cutoff)'
                    : 'Absence Cutoff Time'}
                </label>
                <input
                  type="time"
                  value={generalConfig.absenceCutoffTime}
                  onChange={(e) => setGeneralConfig((prev) => ({ ...prev, absenceCutoffTime: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono font-bold text-rose-800 dark:text-rose-300"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? isSchoolOrg
                      ? 'เวลาเริ่มเช็คเอาท์กลับบ้าน'
                      : 'เวลาเริ่มเช็คเอาท์เลิกงาน/อบรม'
                    : 'Checkout Start Time'}
                </label>
                <input
                  type="time"
                  value={generalConfig.checkoutStartTime}
                  onChange={(e) => setGeneralConfig((prev) => ({ ...prev, checkoutStartTime: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono font-bold text-emerald-800 dark:text-emerald-300"
                />
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--color-border)] space-y-4">
              <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                <BellRing className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h4 className="font-bold text-xs sm:text-sm">
                  {lang === 'th'
                    ? 'ระบบแจ้งเตือนขาดอัตโนมัติ & ช่วงผ่อนผัน (เว้นวันหยุดและผู้ที่ยื่นใบลา)'
                    : 'Automated Absence Alerts & Grace Period (Workday Aware)'}
                </h4>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'ช่วงผ่อนผันหลังเวลาตัดขาด (Grace Period)' : 'Grace Period After Absence Cutoff'}
                  </label>
                  <select
                    value={attendanceAlertPolicy.absenceAlertGraceMinutes}
                    onChange={(e) =>
                      updateAttendancePolicyFlags(
                        { absenceAlertGraceMinutes: normalizeAbsenceGraceMinutes(Number(e.target.value)) },
                        `ตั้งช่วงผ่อนผันก่อนแจ้งเตือนอัตโนมัติเป็น ${normalizeAbsenceGraceMinutes(Number(e.target.value))} นาทีแล้ว`,
                      )
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                  >
                    {[0, 10, 15, 20, 30, 45, 60].map((min) => (
                      <option key={min} value={min}>
                        {min === 0 ? '0 นาที (ตรวจทันทีเมื่อพ้นเวลาตัดขาด)' : `${min} นาที`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'แจ้งเตือนเฝ้าระวังเมื่อขาดติดต่อกัน' : 'Consecutive Absence Early Warning'}
                  </label>
                  <select
                    value={attendanceAlertPolicy.consecutiveAbsenceAlertDays}
                    onChange={(e) =>
                      updateAttendancePolicyFlags(
                        { consecutiveAbsenceAlertDays: normalizeConsecutiveAbsenceDays(Number(e.target.value)) },
                        `ตั้งเกณฑ์แจ้งเตือนขาดต่อเนื่องเป็น ${normalizeConsecutiveAbsenceDays(Number(e.target.value))} วันแล้ว`,
                      )
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                  >
                    {[2, 3, 4, 5].map((days) => (
                      <option key={days} value={days}>
                        {days} {isSchoolOrg ? 'วันเรียนติดต่อกัน' : 'วันทำการติดต่อกัน'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                  <div>
                    <p className="text-xs font-bold text-[var(--color-text-title)]">
                      {lang === 'th' ? `แจ้งเตือน${orgTerms.guardian}ทันทีเมื่อ${orgTerms.leader}บันทึกขาด` : `Notify ${orgTerms.guardian} immediately when ${orgTerms.leader} marks absent`}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      {lang === 'th'
                        ? `ส่งเข้าศูนย์แจ้งเตือน${orgTerms.guardian} + Web Push (ใช้ได้แม้ไม่มีอีเมล) และ Email สำรองเมื่อมีการเช็คชื่อ`
                        : `Sends private notification + Web Push (works without email) on absence.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateAttendancePolicyFlags(
                        { autoNotifyParentOnAbsent: !attendanceAlertPolicy.autoNotifyParentOnAbsent },
                        !attendanceAlertPolicy.autoNotifyParentOnAbsent
                          ? `เปิดการแจ้งเตือน${orgTerms.guardian}ทันทีเมื่อบันทึกขาดแล้ว`
                          : `ปิดการแจ้งเตือน${orgTerms.guardian}ทันทีเมื่อบันทึกขาดแล้ว`,
                      )
                    }
                    aria-pressed={attendanceAlertPolicy.autoNotifyParentOnAbsent}
                    className="shrink-0 cursor-pointer text-emerald-600 dark:text-emerald-400"
                  >
                    {attendanceAlertPolicy.autoNotifyParentOnAbsent ? (
                      <ToggleRight className="w-8 h-8 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                  <div>
                    <p className="text-xs font-bold text-[var(--color-text-title)]">
                      {lang === 'th' ? `แจ้งเตือน${orgTerms.leader}และผู้บริหารอัตโนมัติหลังพ้นเวลาตัดขาด` : 'Auto-alert staff after cutoff + grace'}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      {lang === 'th'
                        ? `ระบบตรวจสอบอัตโนมัติในวันทำการปกติ (ข้ามวันเสาร์-อาทิตย์ วันหยุดราชการ และ${orgTerms.member}ที่ยื่นใบลาอนุมัติแล้ว)`
                        : 'Runs automatically on workdays after cutoff + grace, excluding weekends, holidays, and approved leaves.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateAttendancePolicyFlags(
                        { autoNotifyMissingCheckinAfterCutoff: !attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff },
                        !attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff
                          ? `เปิดระบบแจ้งเตือน${orgTerms.leader}และผู้บริหารหลังพ้นเวลาตัดขาดแล้ว`
                          : `ปิดระบบแจ้งเตือน${orgTerms.leader}และผู้บริหารหลังพ้นเวลาตัดขาดแล้ว`,
                      )
                    }
                    aria-pressed={attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff}
                    className="shrink-0 cursor-pointer"
                  >
                    {attendanceAlertPolicy.autoNotifyMissingCheckinAfterCutoff ? (
                      <ToggleRight className="w-8 h-8 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                  <div>
                    <p className="text-xs font-bold text-[var(--color-text-title)]">
                      {lang === 'th' ? `แจ้งเตือน${orgTerms.guardian}อัตโนมัติเมื่อ${orgTerms.member}ยังไม่สแกนเข้า` : `Auto-notify ${orgTerms.guardian} for missing check-in after cutoff`}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      {lang === 'th'
                        ? `ส่งข้อความเตือน${orgTerms.guardian}พร้อมปุ่ม "แจ้งเหตุผล / ยื่นใบลา" ออนไลน์ทันที (ส่งไม่ซ้ำในวันเดียวกัน)`
                        : `Sends deduplicated private alerts with an inline excuse/leave reply button.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateAttendancePolicyFlags(
                        { autoNotifyParentsMissingCheckin: !attendanceAlertPolicy.autoNotifyParentsMissingCheckin },
                        !attendanceAlertPolicy.autoNotifyParentsMissingCheckin
                          ? `เปิดการแจ้งเตือน${orgTerms.guardian}อัตโนมัติเมื่อยังไม่สแกนเข้าแล้ว`
                          : `ปิดการแจ้งเตือน${orgTerms.guardian}อัตโนมัติเมื่อยังไม่สแกนเข้าแล้ว`,
                      )
                    }
                    aria-pressed={attendanceAlertPolicy.autoNotifyParentsMissingCheckin}
                    className="shrink-0 cursor-pointer"
                  >
                    {attendanceAlertPolicy.autoNotifyParentsMissingCheckin ? (
                      <ToggleRight className="w-8 h-8 text-emerald-600" />
                    ) : (
                      <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h4 className="font-bold text-sm">
                    {lang === 'th' ? `ตรวจสอบ${orgTerms.member}ยังไม่สแกนเข้าวันนี้` : `Check Missing ${orgTerms.member} Check-Ins Today`}
                  </h4>
                </div>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? `เกณฑ์ปัจจุบัน: หลัง ${generalConfig.absenceCutoffTime} น. + ผ่อนผัน ${attendanceAlertPolicy.absenceAlertGraceMinutes} นาที (ข้ามวันหยุดและใบลาอนุมัติอัตโนมัติ)`
                    : `Rule: after ${generalConfig.absenceCutoffTime} + ${attendanceAlertPolicy.absenceAlertGraceMinutes}m grace (skips holidays & approved leaves)`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isRunningAbsenceSweep}
                  onClick={() => void handleRunAbsenceSweepNow(true)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-border)]/40 text-xs font-semibold text-[var(--color-text-title)] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningAbsenceSweep ? 'animate-spin' : ''}`} />
                  <span>{lang === 'th' ? 'ตรวจรายชื่อตอนนี้ (ดูตัวอย่าง)' : 'Preview Missing List'}</span>
                </button>
                <button
                  type="button"
                  disabled={isRunningAbsenceSweep}
                  onClick={() => void handleRunAbsenceSweepNow(false)}
                  className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'ส่งแจ้งเตือนทันที' : 'Send Alerts Now'}</span>
                </button>
              </div>
            </div>

            {absenceSweepFeedback && (
              <div
                role="status"
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                  absenceSweepFeedback.type === 'error'
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                    : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                {absenceSweepFeedback.text}
              </div>
            )}

            {absenceSweepPreview && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-semibold text-[var(--color-text-title)]">
                    <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                    {absenceSweepPreview.dateStr} ({absenceSweepPreview.nowTimeBangkok} น.)
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold border ${
                      absenceSweepPreview.isInstructionalDay
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                        : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                    }`}
                  >
                    {absenceSweepPreview.isInstructionalDay
                      ? (isSchoolOrg ? 'วันเปิดเรียนปกติ' : 'วันทำการปกติ')
                      : absenceSweepPreview.holidayNameTh || (isSchoolOrg ? 'วันหยุดเรียน' : 'วันหยุดทำการ')}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 font-semibold text-rose-800 dark:text-rose-200">
                    ยังไม่สแกนเข้า {absenceSweepPreview.missingStudentsCount} คน
                  </span>
                </div>

                {absenceSweepPreview.missingStudents.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
                    {absenceSweepPreview.missingStudents.slice(0, 30).map((student) => (
                      <div key={student.studentId} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[var(--color-text-title)]">{student.fullName}</span>
                        <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
                          {student.gradeLevel}/{student.room} · {student.studentIdNumber}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {absenceSweepPreview.consecutiveAbsentStudents.length > 0 && (
                  <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-1.5">
                    <p className="text-xs font-bold text-amber-900 dark:text-amber-200">
                      {orgTerms.member}ที่ขาดติดต่อกัน ≥ {absenceSweepPreview.consecutiveThresholdDays} วัน ({absenceSweepPreview.consecutiveAbsentCount} คน)
                    </p>
                    <div className="space-y-1">
                      {absenceSweepPreview.consecutiveAbsentStudents.slice(0, 10).map((item) => (
                        <div key={item.studentId} className="text-[11px] text-amber-900 dark:text-amber-100 flex items-center justify-between gap-2">
                          <span className="font-semibold">{item.fullName} ({item.gradeLevel}/{item.room})</span>
                          <span className="font-mono">ขาด {item.streakDays} วันติด</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                  <HeartPulse className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h4 className="font-bold text-sm">
                    {lang === 'th'
                      ? `แจ้งเตือนปลอดภัยช่วงเช็คเอาท์ (Safe Checkout Alert & ${orgTerms.infirmaryTitle})`
                      : 'Safe Checkout Alert & Infirmary Monitoring'}
                  </h4>
                </div>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? `เตือน${orgTerms.guardian}ทันทีเมื่อเช็คเอาท์ และแจ้งเตือนอัตโนมัติหลังเวลา ${generalConfig.checkoutStartTime} น. + ผ่อนผัน ${attendanceAlertPolicy.checkoutAlertGraceMinutes} นาที หากยังไม่สแกนออกหรือยังพักอยู่${orgTerms.infirmaryTitle}`
                    : `Instant check-out alerts + automated sweep ${attendanceAlertPolicy.checkoutAlertGraceMinutes}m after ${generalConfig.checkoutStartTime}, including infirmary resting cases.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isRunningSafeCheckout}
                  onClick={() => void handleRunSafeCheckoutNow(true)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-border)]/40 text-xs font-semibold text-[var(--color-text-title)] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningSafeCheckout ? 'animate-spin' : ''}`} />
                  <span>{lang === 'th' ? `ตรวจยังไม่เช็คเอาท์ / ${orgTerms.infirmaryTitle}` : 'Preview Missing Checkout'}</span>
                </button>
                <button
                  type="button"
                  disabled={isRunningSafeCheckout}
                  onClick={() => void handleRunSafeCheckoutNow(false)}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'ส่งแจ้งเตือน Safe Checkout ทันที' : 'Send Safe Checkout Alerts'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'ช่วงผ่อนผันหลังเวลาเช็คเอาท์ก่อนแจ้งเตือนอัตโนมัติ' : 'Grace Period After Checkout Cutoff'}
                </label>
                <select
                  value={attendanceAlertPolicy.checkoutAlertGraceMinutes}
                  onChange={(e) =>
                    updateAttendancePolicyFlags(
                      { checkoutAlertGraceMinutes: normalizeCheckoutGraceMinutes(Number(e.target.value)) },
                      `ตั้งช่วงผ่อนผันหลังเวลาเช็คเอาท์เป็น ${normalizeCheckoutGraceMinutes(Number(e.target.value))} นาทีแล้ว`,
                    )
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                >
                  {[0, 10, 15, 20, 30, 45, 60].map((min) => (
                    <option key={min} value={min}>
                      {min === 0 ? '0 นาที (ตรวจทันทีเมื่อถึงเวลาเช็คเอาท์)' : `${min} นาที`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `แจ้ง${orgTerms.guardian}ทันทีเมื่อ${orgTerms.member}เช็คเอาท์` : `Notify ${orgTerms.guardian} immediately on check-out`}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th' ? `รองรับทั้งการสแกนหน้าจุดตรวจและ${orgTerms.member}เช็คเอาท์ด้วยตนเอง` : 'Covers both gate scans and self-checkouts'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAttendancePolicyFlags(
                      { autoNotifyParentOnCheckout: !attendanceAlertPolicy.autoNotifyParentOnCheckout },
                      !attendanceAlertPolicy.autoNotifyParentOnCheckout
                        ? `เปิดการแจ้งเตือน${orgTerms.guardian}ทันทีเมื่อเช็คเอาท์แล้ว`
                        : `ปิดการแจ้งเตือน${orgTerms.guardian}ทันทีเมื่อเช็คเอาท์แล้ว`,
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.autoNotifyParentOnCheckout}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.autoNotifyParentOnCheckout ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
              <div>
                <p className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th'
                    ? `แจ้งเตือน${orgTerms.leader}และ${orgTerms.guardian}อัตโนมัติเมื่อพ้นเวลาแล้วยังไม่พบสแกนออก / อยู่${orgTerms.infirmaryTitle}`
                    : 'Auto-alert staff & coordinators for missing check-out / resting in infirmary'}
                </p>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? `ตรวจจับ${orgTerms.member}ที่สแกนเข้าแล้วแต่ยังไม่เช็คเอาท์ รวมถึงกรณีกำลังพักรักษาตัวอยู่ที่${orgTerms.infirmaryTitle}ในวันนั้น`
                    : 'Automatically sweeps checked-in members missing check-out and active infirmary cases after grace period.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAttendancePolicyFlags(
                    { safeCheckoutAlertEnabled: !attendanceAlertPolicy.safeCheckoutAlertEnabled },
                    !attendanceAlertPolicy.safeCheckoutAlertEnabled
                      ? 'เปิดระบบแจ้งเตือนปลอดภัยช่วงเช็คเอาท์อัตโนมัติแล้ว'
                      : 'ปิดระบบแจ้งเตือนปลอดภัยช่วงเช็คเอาท์อัตโนมัติแล้ว',
                  )
                }
                aria-pressed={attendanceAlertPolicy.safeCheckoutAlertEnabled}
                className="shrink-0 cursor-pointer"
              >
                {attendanceAlertPolicy.safeCheckoutAlertEnabled ? (
                  <ToggleRight className="w-8 h-8 text-emerald-600" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                )}
              </button>
            </div>

            {safeCheckoutFeedback && (
              <div
                role="status"
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                  safeCheckoutFeedback.type === 'error'
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                    : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                {safeCheckoutFeedback.text}
              </div>
            )}

            {safeCheckoutPreview && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-semibold text-[var(--color-text-title)]">
                    <Calendar className="w-3.5 h-3.5 text-teal-600" />
                    {safeCheckoutPreview.dateStr} ({safeCheckoutPreview.nowTimeBangkok} น.)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 font-semibold text-amber-800 dark:text-amber-200">
                    ยังไม่สแกนออก {safeCheckoutPreview.missingCheckoutCount} คน
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 font-semibold text-rose-800 dark:text-rose-200">
                    อยู่{orgTerms.infirmaryTitle} {safeCheckoutPreview.infirmaryRestingCount} คน
                  </span>
                </div>

                {safeCheckoutPreview.missingCheckoutStudents.length > 0 && (
                  <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
                    {safeCheckoutPreview.missingCheckoutStudents.slice(0, 30).map((student) => (
                      <div key={student.studentId} className="px-3 py-2 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <span className="font-semibold text-[var(--color-text-title)]">{student.fullName}</span>
                          {student.reason === 'resting_in_infirmary' ? (
                            <span className="ml-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200 text-[10px] font-bold">
                              🏥 {orgTerms.infirmaryTitle}{student.bedNumber ? ` (${student.bedNumber})` : ''}{student.symptoms ? ` · ${student.symptoms}` : ''}
                            </span>
                          ) : (
                            <span className="ml-2 text-[11px] text-[var(--color-text-muted)]">
                              สแกนเข้า {student.checkInTime || '-'} น. · ยังไม่เช็คเอาท์
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-[var(--color-text-muted)] font-mono shrink-0">
                          {student.gradeLevel}/{student.room}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex items-center gap-2 text-[var(--color-text-title)]">
              <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h4 className="font-bold text-sm">
                {lang === 'th'
                  ? isSchoolOrg
                    ? 'ระบบเฝ้าระวังสิทธิ์สอบอัตโนมัติ (เตือนล่วงหน้าก่อนเวลาเรียนต่ำกว่า 80% / เสี่ยง มส.)'
                    : 'ระบบเฝ้าระวังเวลาเข้าร่วมอัตโนมัติ (เตือนล่วงหน้าก่อนต่ำกว่าเกณฑ์ 80%)'
                  : 'Automated Attendance Eligibility Early Warning (<80% Threshold)'}
              </h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'เกณฑ์แจ้งเตือนล่วงหน้าก่อนถึง 80% (Warning Threshold)' : 'Early Warning Attendance Threshold'}
                </label>
                <select
                  value={attendanceAlertPolicy.examEligibilityWarningThresholdPercent}
                  onChange={(e) =>
                    updateAttendancePolicyFlags(
                      { examEligibilityWarningThresholdPercent: normalizeExamWarningThresholdPercent(Number(e.target.value)) },
                      `ตั้งเกณฑ์แจ้งเตือนล่วงหน้าก่อนต่ำกว่า 80% เป็น ${normalizeExamWarningThresholdPercent(Number(e.target.value))}% แล้ว`,
                    )
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
                >
                  {[82, 85, 88, 90].map((pct) => (
                    <option key={pct} value={pct}>
                      ต่ำกว่า {pct}% ({isSchoolOrg ? 'เตือนล่วงหน้าก่อนเกณฑ์ มส. 80%' : 'เตือนล่วงหน้าก่อนเกณฑ์ 80%'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `เตือน${orgTerms.leader} ${orgTerms.homeroomLeader} & ${orgTerms.guardian}อัตโนมัติ` : `Auto-notify ${orgTerms.leader} & ${orgTerms.guardian}`}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `คำนวณจากการเช็คชื่อและใบลาที่อนุมัติแล้ว ส่งเตือนทันทีเมื่อเข้าใกล้เกณฑ์ขั้นต่ำ`
                      : 'Evaluated from attendance and approved leaves whenever logs update.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    toggleCareFeatureWithAudit(
                      'autoNotifyExamEligibilityRisk',
                      attendanceAlertPolicy.autoNotifyExamEligibilityRisk,
                      isSchoolOrg ? 'ระบบเฝ้าระวังสิทธิ์สอบอัตโนมัติ (<80% / เสี่ยง มส.)' : 'ระบบเฝ้าระวังเวลาเข้าร่วมอัตโนมัติ (<80%)',
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.autoNotifyExamEligibilityRisk}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.autoNotifyExamEligibilityRisk ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--color-border)]">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th'
                      ? isSchoolOrg
                        ? 'เปิดระบบซ่อมเสริมและบันทึกชดเชยเวลาเรียนแก้ มส.'
                        : 'เปิดระบบบันทึกชั่วโมงชดเชยเวลาเข้าร่วม'
                      : 'Enable Make-up Hour Log'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `อนุญาตให้${orgTerms.leader}และผู้บริหารบันทึกชั่วโมงชดเชยให้${orgTerms.member}`
                      : `Allow ${orgTerms.leader} / admins to credit approved make-up hours.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    toggleCareFeatureWithAudit(
                      'msRemediationEnabled',
                      attendanceAlertPolicy.msRemediationEnabled,
                      isSchoolOrg ? 'ระบบซ่อมเสริมและบันทึกชดเชยแก้ มส.' : 'ระบบบันทึกชั่วโมงชดเชย',
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.msRemediationEnabled}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.msRemediationEnabled ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `แจ้ง${orgTerms.guardian}อัตโนมัติเมื่อบันทึกชั่วโมงชดเชย` : `Auto-notify ${orgTerms.guardian} when make-up hour is logged`}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `ส่งแจ้งเตือน${orgTerms.guardian}ทันทีเมื่อ${orgTerms.leader}บันทึกการชดเชยเวลา`
                      : 'Notifies immediately upon make-up hour entry.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAttendancePolicyFlags(
                      { autoNotifyParentOnRemediation: !attendanceAlertPolicy.autoNotifyParentOnRemediation },
                      !attendanceAlertPolicy.autoNotifyParentOnRemediation
                        ? `เปิดการแจ้ง${orgTerms.guardian}เมื่อบันทึกชดเชยเวลาแล้ว`
                        : `ปิดการแจ้ง${orgTerms.guardian}เมื่อบันทึกชดเชยเวลาแล้ว`,
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.autoNotifyParentOnRemediation}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.autoNotifyParentOnRemediation ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Card: Parent Pickup Pass */}
          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                <QrCode className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h4 className="font-bold text-sm">
                  {lang === 'th'
                    ? `บัตรรับตัว${orgTerms.member} & ผู้ประสานงาน (Pickup Pass QR / OTP)`
                    : 'Pickup Pass & Delegate Authorization'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() =>
                  toggleCareFeatureWithAudit(
                    'parentPickupPassEnabled',
                    attendanceAlertPolicy.parentPickupPassEnabled,
                    `บัตรรับตัว${orgTerms.member} (Pickup Pass)`,
                  )
                }
                aria-pressed={attendanceAlertPolicy.parentPickupPassEnabled}
                className="shrink-0 cursor-pointer"
              >
                {attendanceAlertPolicy.parentPickupPassEnabled ? (
                  <ToggleRight className="w-8 h-8 text-emerald-600" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                )}
              </button>
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {lang === 'th'
                ? `${orgTerms.guardian}สามารถสร้าง QR / รหัส OTP 6 หลักชั่วคราวใน${orgTerms.portalTitle} เพื่อยืนยันรับตัว ออกก่อนเวลา หรือรับจาก${orgTerms.infirmaryTitle}`
                : 'Allows issuing temporary QR + 6-char OTP passes verified at gate or infirmary.'}
            </p>
            <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
              <div>
                <p className="text-xs font-bold text-[var(--color-text-title)]">
                  {lang === 'th' ? 'บังคับแสดงบัตรรับตัวเมื่อออกก่อนเวลา' : 'Require Pickup Pass for early exit'}
                </p>
                <p className="text-[11px] text-[var(--color-text-muted)]">
                  {lang === 'th'
                    ? `แนะนำให้จุดคัดกรองและ${orgTerms.infirmaryTitle}ตรวจสอบบัตรรับตัวก่อนอนุญาตให้ออกนอก${orgTerms.orgUnit}ก่อนเวลา`
                    : 'Flags early exits at gate and infirmary to verify an active pass.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateAttendancePolicyFlags(
                    { requirePickupPassForEarlyExit: !attendanceAlertPolicy.requirePickupPassForEarlyExit },
                    !attendanceAlertPolicy.requirePickupPassForEarlyExit
                      ? 'เปิดข้อกำหนดตรวจสอบบัตรรับตัวสำหรับออกก่อนเวลาแล้ว'
                      : 'ปิดข้อกำหนดบังคับบัตรรับตัวก่อนเวลาแล้ว',
                  )
                }
                aria-pressed={attendanceAlertPolicy.requirePickupPassForEarlyExit}
                className="shrink-0 cursor-pointer"
              >
                {attendanceAlertPolicy.requirePickupPassForEarlyExit ? (
                  <ToggleRight className="w-8 h-8 text-emerald-600" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                )}
              </button>
            </div>
          </div>

          {/* Card: Academic Risk Warning */}
          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <h4 className="font-bold text-sm">
                  {lang === 'th'
                    ? isSchoolOrg
                      ? 'ระบบเฝ้าระวังเสี่ยงติด "ร" (งานค้างส่ง & คะแนนเก็บไม่ครบ)'
                      : `ระบบเฝ้าระวัง${orgTerms.task}ค้างส่ง & ผลประเมินต่ำกว่าเกณฑ์`
                    : 'Performance Risk Early Warning (Missing Tasks & Low Scores)'}
                </h4>
              </div>
              <button
                type="button"
                onClick={() =>
                  toggleCareFeatureWithAudit(
                    'academicRiskWarningEnabled',
                    attendanceAlertPolicy.academicRiskWarningEnabled,
                    isSchoolOrg ? 'ระบบเฝ้าระวังเสี่ยงติด ร (งานค้าง & คะแนนเก็บ)' : `ระบบเฝ้าระวัง${orgTerms.task}ค้างส่ง & คะแนนสะสม`,
                  )
                }
                aria-pressed={attendanceAlertPolicy.academicRiskWarningEnabled}
                className="shrink-0 cursor-pointer"
              >
                {attendanceAlertPolicy.academicRiskWarningEnabled ? (
                  <ToggleRight className="w-8 h-8 text-emerald-600" />
                ) : (
                  <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? `เกณฑ์${orgTerms.task}ค้างเลยกำหนด (ชิ้น)` : 'Missing Tasks Threshold'}
                </label>
                <select
                  value={attendanceAlertPolicy.academicRiskMissingAssignmentsThreshold}
                  onChange={(e) => {
                    const next = normalizeAcademicRiskMissingThreshold(Number(e.target.value));
                    updateAttendancePolicyFlags(
                      { academicRiskMissingAssignmentsThreshold: next },
                      `ตั้งเกณฑ์แจ้งเตือน${orgTerms.task}ค้างเลยกำหนดเป็น ${next} ชิ้นแล้ว`,
                    );
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                >
                  {[1, 2, 3, 4, 5].map((cnt) => (
                    <option key={cnt} value={cnt}>
                      ค้างส่ง ≥ {cnt} ชิ้น
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'เกณฑ์คะแนนสะสมขั้นต่ำ (%)' : 'Min Score Threshold (%)'}
                </label>
                <select
                  value={attendanceAlertPolicy.academicRiskMinScorePercent}
                  onChange={(e) => {
                    const next = normalizeAcademicRiskMinScorePercent(Number(e.target.value));
                    updateAttendancePolicyFlags(
                      { academicRiskMinScorePercent: next },
                      `ตั้งเกณฑ์คะแนนสะสมขั้นต่ำเป็น ${next}% แล้ว`,
                    );
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                >
                  {[40, 45, 50, 55, 60].map((pct) => (
                    <option key={pct} value={pct}>
                      ต่ำกว่า {pct}%
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `แจ้งเตือน${orgTerms.leader} & ${orgTerms.guardian}` : `Auto Alert ${orgTerms.leader} & ${orgTerms.guardian}`}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'เปิดส่งแจ้งเตือนอัตโนมัติ' : 'Enable alert dispatch'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAttendancePolicyFlags(
                      { autoNotifyAcademicRisk: !attendanceAlertPolicy.autoNotifyAcademicRisk },
                      !attendanceAlertPolicy.autoNotifyAcademicRisk
                        ? 'เปิดส่งแจ้งเตือนความเสี่ยงอัตโนมัติแล้ว'
                        : 'ปิดส่งแจ้งเตือนความเสี่ยงอัตโนมัติแล้ว',
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.autoNotifyAcademicRisk}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.autoNotifyAcademicRisk ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Card: Homeroom Daily Digest */}
          <div className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[var(--color-text-title)]">
                <BellRing className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h4 className="font-bold text-sm">
                    {lang === 'th'
                      ? `สรุปแจ้งเตือนประจำวันสำหรับ${orgTerms.homeroomLeader} (Daily Digest)`
                      : `${orgTerms.homeroomLeader} Daily Digest`}
                  </h4>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `รวมยอด${orgTerms.member}ยังไม่สแกนเข้า ${orgTerms.infirmaryTitle} บัตรรับตัว และความเสี่ยง ส่งให้${orgTerms.homeroomLeader}ราย${orgTerms.groupSub}วันละ 1 ครั้ง`
                      : `Aggregates attendance, infirmary, pickup passes & risks per ${orgTerms.groupSub}.`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isRunningHomeroomDigest || !attendanceAlertPolicy.homeroomDigestEnabled}
                  onClick={() => void handleRunHomeroomDigestNow(true)}
                  className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-title)] flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningHomeroomDigest ? 'animate-spin' : ''}`} />
                  <span>{lang === 'th' ? 'ดูตัวอย่างสรุปวันนี้' : 'Preview Digest'}</span>
                </button>
                <button
                  type="button"
                  disabled={isRunningHomeroomDigest || !attendanceAlertPolicy.homeroomDigestEnabled}
                  onClick={() => void handleRunHomeroomDigestNow(false)}
                  className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? `ส่งสรุปให้${orgTerms.homeroomLeader}ทันที` : 'Send Digest Now'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `เปิดใช้งานสรุป${orgTerms.homeroomLeader}` : `Enable ${orgTerms.homeroomLeader} Digest`}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th' ? `แสดงวิดเจ็ตและรองรับการส่งสรุปราย${orgTerms.groupSub}` : `Enables widget and ${orgTerms.groupSub} digest dispatch`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    toggleCareFeatureWithAudit(
                      'homeroomDigestEnabled',
                      attendanceAlertPolicy.homeroomDigestEnabled,
                      `สรุปประจำวัน${orgTerms.homeroomLeader} (Daily Digest)`,
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.homeroomDigestEnabled}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.homeroomDigestEnabled ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <div>
                  <p className="text-xs font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? 'ส่งอัตโนมัติตามเวลาที่กำหนด' : 'Auto-send daily on schedule'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'ส่งเฉพาะวันทำการในเวลาทำการ' : 'Sends once per workday'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    updateAttendancePolicyFlags(
                      { autoSendHomeroomDigest: !attendanceAlertPolicy.autoSendHomeroomDigest },
                      !attendanceAlertPolicy.autoSendHomeroomDigest
                        ? `เปิดส่งสรุป${orgTerms.homeroomLeader}อัตโนมัติตามเวลาที่กำหนดแล้ว`
                        : `ปิดการส่งสรุป${orgTerms.homeroomLeader}อัตโนมัติแล้ว`,
                    )
                  }
                  aria-pressed={attendanceAlertPolicy.autoSendHomeroomDigest}
                  className="shrink-0 cursor-pointer"
                >
                  {attendanceAlertPolicy.autoSendHomeroomDigest ? (
                    <ToggleRight className="w-8 h-8 text-emerald-600" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {lang === 'th' ? 'เวลาส่งสรุปอัตโนมัติ (เวลาไทย)' : 'Daily Dispatch Time (Bangkok)'}
                </label>
                <input
                  type="time"
                  value={attendanceAlertPolicy.homeroomDigestTime}
                  onChange={(e) =>
                    updateAttendancePolicyFlags(
                      { homeroomDigestTime: e.target.value || '09:15' },
                      `ตั้งเวลาส่งสรุป${orgTerms.homeroomLeader}เป็น ${e.target.value || '09:15'} น. แล้ว`,
                    )
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-semibold"
                />
              </div>
            </div>

            {homeroomDigestFeedback && (
              <div
                role="status"
                className={`px-3.5 py-2.5 rounded-xl border text-xs font-medium ${
                  homeroomDigestFeedback.type === 'error'
                    ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                    : 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                }`}
              >
                {homeroomDigestFeedback.text}
              </div>
            )}

            {homeroomDigestPreview && homeroomDigestPreview.digests.length > 0 && (
              <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
                {homeroomDigestPreview.digests.slice(0, 20).map((digest) => (
                  <div key={digest.roomKey} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-[var(--color-text-title)]">{digest.summaryTitleTh}</span>
                      <p className="text-[11px] text-[var(--color-text-muted)]">{digest.summaryBodyTh}</p>
                    </div>
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {orgTerms.homeroomLeader}: {digest.homeroomTeacherNames.join(', ') || 'ยังไม่ระบุ'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {saveError && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{saveError}</p>}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{lang === 'th' ? 'บันทึกการตั้งค่าเวลาเข้า-ออก' : 'Save Cutoff Settings'}</span>
            </button>
          </div>
        </div>
      )}







      {/* TAB 5: General School Config & Database Backup */}
      {activeTab === 'school_general' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {['admin', 'super_admin'].includes(currentRole) && (
            <section className="bg-[var(--color-card)] rounded-2xl p-5 border border-[var(--color-border)] shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="w-20 h-20 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] overflow-hidden flex items-center justify-center shrink-0">
                  {activeSchool.logoUrl ? (
                    <img src={activeSchool.logoUrl} alt={`โลโก้${activeSchool.nameTh}`} className="w-full h-full object-contain" />
                  ) : (
                    <Building2 className="w-8 h-8 text-[var(--color-text-muted)]" />
                  )}
                </div>
                <div className="flex-1 space-y-1">
                  <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? `โลโก้${orgTerms.orgUnit}` : `${orgTerms.orgUnit} Logo`}
                  </h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    ไฟล์ PNG, JPEG หรือ WebP ขนาดไม่เกิน 2 MB โลโก้จะแสดงบนแถบเมนูและเอกสารของ{orgTerms.orgUnit}
                  </p>
                  {schoolLogoError && <p role="alert" className="text-xs text-rose-600">{schoolLogoError}</p>}
                  {schoolLogoSuccess && <p role="status" className="text-xs text-emerald-700">{schoolLogoSuccess}</p>}
                </div>
                <input
                  ref={schoolLogoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={handleSchoolLogoUpload}
                />
                <button
                  type="button"
                  disabled={schoolLogoUploading}
                  onClick={() => schoolLogoInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer shrink-0"
                >
                  <Upload className="w-4 h-4" />
                  {schoolLogoUploading ? 'กำลังอัปโหลด...' : activeSchool.logoUrl ? 'เปลี่ยนโลโก้' : 'อัปโหลดโลโก้'}
                </button>
              </div>

              <div className="pt-4 border-t border-[var(--color-border)] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-[var(--color-primary-text)]" />
                      <span>ประเภทองค์กร &amp; Preset โมดูลอัตโนมัติ (Dynamic Mode)</span>
                    </h4>
                    <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                      เปลี่ยนชื่อแบรนด์ (BaanPakKru ↔ OrgVerse) คำศัพท์เมนูทั้งระบบ และปิดโมดูลที่ไม่เกี่ยวกับองค์กรให้อัตโนมัติ (ไม่เกินแพ็กเกจปัจจุบัน)
                    </p>
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-bold self-start ${ORGANIZATION_TYPE_META[activeOrgType].badgeClass}`}>
                    {ORGANIZATION_TYPE_META[activeOrgType].labelTh}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                  {VALID_ORGANIZATION_TYPES.map((orgTypeKey: OrganizationType) => {
                    const meta = ORGANIZATION_TYPE_META[orgTypeKey];
                    const oTerms = getOrgTerms(orgTypeKey, lang);
                    const selected = activeOrgType === orgTypeKey;
                    return (
                      <button
                        key={orgTypeKey}
                        type="button"
                        onClick={async () => {
                          if (!onUpdateSchool || selected) return;
                          try {
                            await onUpdateSchool({ organizationType: orgTypeKey });
                            const nextFlags = applyOrganizationPresetToFlags(orgTypeKey, localFlags);
                            setLocalFlags(nextFlags);
                            saveSchoolFeatureFlags(activeSchool.id, nextFlags);
                            onUpdateFeatureFlags?.(nextFlags);
                            setSaveSuccess(true);
                            setTimeout(() => setSaveSuccess(false), 3000);
                          } catch (error) {
                            setSaveError(error instanceof Error ? error.message : 'เปลี่ยนประเภทองค์กรไม่สำเร็จ');
                          }
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                          selected
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/55 shadow-xs'
                            : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-card)]'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--color-text-title)]">{meta.shortTh}</span>
                            {selected && <CheckCircle2 className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />}
                          </div>
                          <p className="text-[10px] text-[var(--color-text-muted)] leading-relaxed">{meta.examplesTh}</p>
                          <div className="pt-1 border-t border-[var(--color-border)]/70 space-y-0.5 text-[10px] text-[var(--color-text-body)]">
                            <div className="truncate"><span className="text-[var(--color-text-muted)]">ผู้ดูแล:</span> <span className="font-semibold">{oTerms.roleLabels.admin}</span></div>
                            <div className="truncate"><span className="text-[var(--color-text-muted)]">หัวหน้า/ผู้สอน:</span> <span className="font-semibold">{oTerms.roleLabels.teacher}</span></div>
                            <div className="truncate"><span className="text-[var(--color-text-muted)]">สมาชิก:</span> <span className="font-semibold">{oTerms.roleLabels.student}</span> · <span className="font-semibold">{oTerms.roleLabels.parent}</span></div>
                          </div>
                        </div>
                        <span className="text-[10px] font-semibold text-[var(--color-primary-text)]">
                          {orgTypeKey === 'school' ? 'แบรนด์ BaanPakKru' : 'แบรนด์ OrgVerse'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[var(--color-text-muted)]">
                    ต้องการรีเซ็ตเฉพาะเปิด-ปิดโมดูลตาม Preset ของ “{ORGANIZATION_TYPE_META[activeOrgType].shortTh}” โดยคงสิทธิ์แพ็กเกจเดิม?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextFlags = applyOrganizationPresetToFlags(activeOrgType, localFlags);
                      setLocalFlags(nextFlags);
                      saveSchoolFeatureFlags(activeSchool.id, nextFlags);
                      onUpdateFeatureFlags?.(nextFlags);
                      setSaveSuccess(true);
                      setTimeout(() => setSaveSuccess(false), 3000);
                    }}
                    className="btn-tool-neutral h-8 px-3 text-[11px]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>ใช้ Preset โมดูลอีกครั้ง</span>
                  </button>
                </div>
              </div>

              {/* Custom Menu & Category Labels Editor (Admin / Super Admin) */}
              {(() => {
                const CUSTOM_MENU_ITEMS: Array<{
                  key: string;
                  kind: 'category' | 'tab';
                  catOrTabId: string;
                  baseTh: string;
                  baseEn: string;
                }> = [
                  { key: 'cat:daily_work', kind: 'category', catOrTabId: 'daily_work', baseTh: 'งานประจำวัน & ครู/บุคลากร', baseEn: 'Daily Operations' },
                  { key: 'cat:academic_setup', kind: 'category', catOrTabId: 'academic_setup', baseTh: 'ทะเบียนและวิชาการ', baseEn: 'Directory & Setup' },
                  { key: 'cat:student_care', kind: 'category', catOrTabId: 'student_care', baseTh: 'ดูแลผู้เรียน & สวัสดิการ', baseEn: 'Member Care & ID' },
                  { key: 'cat:administration', kind: 'category', catOrTabId: 'administration', baseTh: 'บริหารจัดการองค์กร', baseEn: 'Administration' },
                  { key: 'cat:report_monitor', kind: 'category', catOrTabId: 'report_monitor', baseTh: 'รายงาน & ติดตามผล', baseEn: 'Reports & Monitoring' },
                  { key: 'cat:innovation', kind: 'category', catOrTabId: 'innovation', baseTh: 'นวัตกรรม & AI', baseEn: 'Smart Learning & AI' },
                  { key: 'dashboard', kind: 'tab', catOrTabId: 'dashboard', baseTh: 'หน้าหลัก', baseEn: 'Overview' },
                  { key: 'students', kind: 'tab', catOrTabId: 'students', baseTh: 'ทะเบียนนักเรียน', baseEn: 'Student Directory' },
                  { key: 'teachers', kind: 'tab', catOrTabId: 'teachers', baseTh: 'บุคลากรและครู', baseEn: 'Faculty & Staff' },
                  { key: 'courses', kind: 'tab', catOrTabId: 'courses', baseTh: 'รายวิชา & หลักสูตร', baseEn: 'Courses & Curriculum' },
                  { key: 'timetable', kind: 'tab', catOrTabId: 'timetable', baseTh: 'ตารางเรียน & ปฏิทิน', baseEn: 'Timetable & Calendar' },
                  { key: 'attendance', kind: 'tab', catOrTabId: 'attendance', baseTh: 'เช็คชื่อเข้า/ออก', baseEn: 'Attendance Check-in' },
                  { key: 'gradebook', kind: 'tab', catOrTabId: 'gradebook', baseTh: 'บันทึกคะแนน & ประเมินผล', baseEn: 'Gradebook & Assessment' },
                  { key: 'homework', kind: 'tab', catOrTabId: 'homework', baseTh: 'การบ้าน & งานมอบหมาย', baseEn: 'Homework & Tasks' },
                  { key: 'central_exam_hub', kind: 'tab', catOrTabId: 'central_exam_hub', baseTh: 'คลังข้อสอบกลาง', baseEn: 'Assessment Hub' },
                  { key: 'announcements', kind: 'tab', catOrTabId: 'announcements', baseTh: 'ข่าวสาร & ประกาศ', baseEn: 'Announcements' },
                  { key: 'parent_chat', kind: 'tab', catOrTabId: 'parent_chat', baseTh: 'แชทประสานงาน', baseEn: 'Coordinator Chat' },
                  { key: 'behavior_sdq', kind: 'tab', catOrTabId: 'behavior_sdq', baseTh: 'พฤติกรรม & ความประพฤติ', baseEn: 'Conduct & Behavior' },
                  { key: 'infirmary', kind: 'tab', catOrTabId: 'infirmary', baseTh: 'ห้องพยาบาล & สวัสดิการ', baseEn: 'First Aid & Wellness' },
                  { key: 'student_id_cards', kind: 'tab', catOrTabId: 'student_id_cards', baseTh: 'บัตรประจำตัวดิจิทัล', baseEn: 'Digital ID Card' },
                  { key: 'tuition_billing', kind: 'tab', catOrTabId: 'tuition_billing', baseTh: 'การเงิน & ใบเสร็จ e-Receipt', baseEn: 'Billing & e-Receipt' },
                  { key: 'hr_payroll', kind: 'tab', catOrTabId: 'hr_payroll', baseTh: 'HR เงินเดือน OT · สวัสดิการ & โบนัส', baseEn: 'HR, Payroll, OT & Bonus' },
                  { key: 'school_operations', kind: 'tab', catOrTabId: 'school_operations', baseTh: 'คลังสื่อ พัสดุ & รับสมัคร', baseEn: 'Docs, Assets & Recruitment' },
                  { key: 'realtime_daily', kind: 'tab', catOrTabId: 'realtime_daily', baseTh: 'ภาพรวมลงเวลา (Live)', baseEn: 'Real-Time Daily Ops' },
                  { key: 'executive_monitor', kind: 'tab', catOrTabId: 'executive_monitor', baseTh: 'แดชบอร์ดผู้บริหาร', baseEn: 'Executive Dashboard' },
                  { key: 'executive_warning', kind: 'tab', catOrTabId: 'executive_warning', baseTh: 'เฝ้าระวังกลุ่มเสี่ยง (EWS)', baseEn: 'Risk Monitor (EWS)' },
                  { key: 'portfolio', kind: 'tab', catOrTabId: 'portfolio', baseTh: 'แฟ้มผลงาน & เกียรติบัตร', baseEn: 'Portfolio & Certificates' },
                  { key: 'system_settings', kind: 'tab', catOrTabId: 'system_settings', baseTh: 'ตั้งค่า & ศูนย์ควบคุม', baseEn: 'System Settings' },
                ];
                const currentCustomLabels: CustomMenuLabelsMap = localFlags.customMenuLabels || {};
                const customizedCount = Object.keys(normalizeCustomMenuLabels(currentCustomLabels) || {}).length;
                const q = menuLabelSearch.trim().toLowerCase();
                const resolvedRows = CUSTOM_MENU_ITEMS.map((item) => {
                  const defaultTh =
                    item.kind === 'category'
                      ? getCategoryLabelOverride(item.catOrTabId, activeOrgType, 'th', item.baseTh, null)
                      : getNavLabelOverride(item.catOrTabId, activeOrgType, 'th', item.baseTh, currentRole, null);
                  const defaultEn =
                    item.kind === 'category'
                      ? getCategoryLabelOverride(item.catOrTabId, activeOrgType, 'en', item.baseEn, null)
                      : getNavLabelOverride(item.catOrTabId, activeOrgType, 'en', item.baseEn, currentRole, null);
                  const customVal = currentCustomLabels[item.key] || {};
                  return { ...item, defaultTh, defaultEn, customTh: customVal.th || '', customEn: customVal.en || '' };
                }).filter((row) => {
                  if (!q) return true;
                  return [row.key, row.defaultTh, row.defaultEn, row.customTh, row.customEn]
                    .some((v) => v.toLowerCase().includes(q));
                });

                const updateCustomMenuEntry = (key: string, field: 'th' | 'en', value: string) => {
                  setLocalFlags((prev) => {
                    const prevMap = { ...(prev.customMenuLabels || {}) };
                    const existing = { ...(prevMap[key] || {}) };
                    if (value) {
                      existing[field] = value;
                    } else {
                      delete existing[field];
                    }
                    if (!existing.th?.trim() && !existing.en?.trim()) {
                      delete prevMap[key];
                    } else {
                      prevMap[key] = existing;
                    }
                    return {
                      ...prev,
                      customMenuLabels: Object.keys(prevMap).length > 0 ? prevMap : undefined,
                    };
                  });
                };

                const persistCustomMenuLabels = (nextMap?: CustomMenuLabelsMap) => {
                  const nextFlags: SchoolFeatureFlags = {
                    ...localFlags,
                    customMenuLabels: normalizeCustomMenuLabels(nextMap),
                  };
                  setLocalFlags(nextFlags);
                  saveSchoolFeatureFlags(activeSchool.id, nextFlags);
                  onUpdateFeatureFlags?.(nextFlags);
                  setSaveSuccess(true);
                  setTimeout(() => setSaveSuccess(false), 3000);
                };

                return (
                  <div className="pt-4 border-t border-[var(--color-border)] space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowCustomMenuEditor((prev) => !prev)}
                      className="w-full flex items-center justify-between gap-3 text-left rounded-xl p-2.5 bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)]/40 border border-[var(--color-border)] transition cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Tag className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                          <span className="text-xs font-bold text-[var(--color-text-title)]">
                            {lang === 'th' ? 'ปรับแต่งชื่อเมนู & หมวดหมู่ด้วยตนเอง (Custom Menu Labels)' : 'Customize Menu & Category Names'}
                          </span>
                          {customizedCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-[var(--color-primary)] text-white text-[10px] font-bold">
                              {lang === 'th' ? `ปรับแต่งแล้ว ${customizedCount} รายการ` : `${customizedCount} customized`}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                          {lang === 'th'
                            ? 'Admin สามารถเปลี่ยนชื่อเมนูและหมวดหมู่ในแถบข้าง ค้นหาด่วน และแถบล่างมือถือได้เองทั้งภาษาไทยและอังกฤษ (เว้นว่างเพื่อใช้ชื่ออัตโนมัติตามประเภทองค์กร)'
                            : 'Customize sidebar, search palette, and mobile navigation labels in Thai and English. Leave blank to use automatic organization terminology.'}
                        </p>
                      </div>
                      {showCustomMenuEditor ? (
                        <ChevronUp className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
                      )}
                    </button>

                    {showCustomMenuEditor && (
                      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]/50 p-3.5 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              type="text"
                              value={menuLabelSearch}
                              onChange={(e) => setMenuLabelSearch(e.target.value)}
                              placeholder={lang === 'th' ? 'ค้นหาชื่อเมนูหรือหมวดหมู่ที่ต้องการแก้ไข...' : 'Filter menus or categories...'}
                              className="w-full h-8 pl-8 pr-3 text-xs rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/25"
                            />
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={customizedCount === 0}
                              onClick={() => persistCustomMenuLabels(undefined)}
                              className="btn-tool-neutral h-8 px-2.5 text-[11px] disabled:opacity-45"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>{lang === 'th' ? 'รีเซ็ตทั้งหมด' : 'Reset All'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => persistCustomMenuLabels(localFlags.customMenuLabels)}
                              className="btn-action-primary h-8 px-3 text-[11px]"
                            >
                              <Save className="w-3.5 h-3.5" />
                              <span>{lang === 'th' ? 'บันทึกชื่อเมนู' : 'Save Menu Labels'}</span>
                            </button>
                          </div>
                        </div>

                        <div className="max-h-[340px] overflow-y-auto pr-1 space-y-2">
                          {resolvedRows.map((row) => {
                            const hasCustom = Boolean(row.customTh.trim() || row.customEn.trim());
                            return (
                              <div
                                key={row.key}
                                className={`grid grid-cols-1 lg:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border text-xs ${
                                  hasCustom
                                    ? 'border-[var(--color-primary)]/45 bg-[var(--color-primary-light)]/25'
                                    : 'border-[var(--color-border)] bg-[var(--color-card)]'
                                }`}
                              >
                                <div className="lg:col-span-4 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[9px] font-bold uppercase text-[var(--color-text-muted)] shrink-0">
                                      {row.kind === 'category' ? (lang === 'th' ? 'หมวด' : 'GROUP') : (lang === 'th' ? 'เมนู' : 'MENU')}
                                    </span>
                                    <span className="font-semibold text-[var(--color-text-title)] truncate">
                                      {lang === 'th' ? row.defaultTh : row.defaultEn}
                                    </span>
                                  </div>
                                  <p className="text-[10px] text-[var(--color-text-muted)] font-mono truncate mt-0.5">
                                    {row.key} · {lang === 'th' ? row.defaultEn : row.defaultTh}
                                  </p>
                                </div>

                                <div className="lg:col-span-3">
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={row.customTh}
                                    onChange={(e) => updateCustomMenuEntry(row.key, 'th', e.target.value)}
                                    placeholder={`TH: ${row.defaultTh}`}
                                    aria-label={`ชื่อภาษาไทย ${row.key}`}
                                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:bg-[var(--color-card)] focus:ring-2 focus:ring-[var(--color-primary)]/25"
                                  />
                                </div>

                                <div className="lg:col-span-4">
                                  <input
                                    type="text"
                                    maxLength={60}
                                    value={row.customEn}
                                    onChange={(e) => updateCustomMenuEntry(row.key, 'en', e.target.value)}
                                    placeholder={`EN: ${row.defaultEn}`}
                                    aria-label={`English label ${row.key}`}
                                    className="w-full h-8 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:bg-[var(--color-card)] focus:ring-2 focus:ring-[var(--color-primary)]/25"
                                  />
                                </div>

                                <div className="lg:col-span-1 flex justify-end">
                                  <button
                                    type="button"
                                    disabled={!hasCustom}
                                    onClick={() => {
                                      setLocalFlags((prev) => {
                                        const prevMap = { ...(prev.customMenuLabels || {}) };
                                        delete prevMap[row.key];
                                        return {
                                          ...prev,
                                          customMenuLabels: Object.keys(prevMap).length > 0 ? prevMap : undefined,
                                        };
                                      });
                                    }}
                                    title={lang === 'th' ? 'คืนค่าเริ่มต้น' : 'Reset'}
                                    className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-25 cursor-pointer transition"
                                  >
                                    <RotateCcw className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </section>
          )}

          <AcademicTermRolloverPanel
            activeSchool={activeSchool}
            systemConfig={systemConfig}
            currentRole={currentRole}
            actorName={currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || 'ผู้ดูแลระบบ'}
            students={students}
            courses={courses}
            grades={grades}
            attendance={attendance}
            timetableSlots={timetableSlots}
            onApplyRollover={async (payload) => {
              if (onApplyAcademicRollover) {
                await onApplyAcademicRollover(payload);
              } else {
                await onUpdateSchool?.({
                  academicYear: payload.academicYear,
                  currentSemester: payload.currentSemester,
                });
              }
            }}
            onCopyCoursesFromArchive={onCopyCoursesToSchool}
          />

          <div className="bg-[var(--color-card)] rounded-2xl p-6 border border-[var(--color-border)] shadow-xs space-y-5">
            <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-3">
              <Building2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
              <div>
                <h3 className="font-bold text-sm text-[var(--color-text-title)]">ข้อมูล{orgTerms.termYearLabel} &amp; อีเมลแจ้งเตือนสำรอง</h3>
                <p className="text-[11px] text-[var(--color-text-muted)]">กำหนดค่าระบบภาพรวมของ{orgTerms.orgUnit}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">{orgTerms.termYearLabel}ปัจจุบัน</label>
                <input
                  type="text"
                  value={generalConfig.academicYear}
                  onChange={(e) => setGeneralConfig(prev => ({ ...prev, academicYear: e.target.value }))}
                  disabled={!['admin', 'super_admin'].includes(currentRole)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">{orgTerms.termSemesterLabel}ปัจจุบัน</label>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {generalConfig.semesterOptions.map((sem) => (
                    <button
                      key={sem}
                      type="button"
                      disabled={!['admin', 'super_admin'].includes(currentRole)}
                      onClick={() => setGeneralConfig(prev => ({ ...prev, currentSemester: sem }))}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer disabled:opacity-50 ${
                        generalConfig.currentSemester === sem
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                      }`}
                    >
                      {orgTerms.termSemesterLabel} {sem}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={generalConfig.currentSemester}
                  onChange={(e) => setGeneralConfig(prev => ({ ...prev, currentSemester: e.target.value }))}
                  disabled={!['admin', 'super_admin'].includes(currentRole)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">{isSchoolOrg ? 'รูปแบบเกรด' : 'รูปแบบการประเมินผล'}</label>
                <select
                  value={generalConfig.gradingSystem}
                  onChange={(e) => setGeneralConfig((prev) => ({
                    ...prev,
                    gradingSystem: e.target.value as SystemConfig['gradingSystem'],
                  }))}
                  disabled={!['admin', 'super_admin'].includes(currentRole)}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                >
                  <option value="thai">ไทย: 0–4 (8 ระดับ)</option>
                  <option value="international">สากล: A–F (4.0)</option>
                </select>
                <p className="text-[10px] text-[var(--color-text-muted)]">
                  ไทย: 4 ที่ 80%, 3.5 ที่ 75% ... 0 ต่ำกว่า 50% · สากล: A ที่ 90%, B ที่ 80%, C ที่ 70%, D ที่ 60%
                </p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">รายการ{orgTerms.termSemesterLabel}ที่ใช้ได้</label>
                <textarea
                  rows={4}
                  value={generalConfig.semesterOptions.join('\n')}
                  onChange={(e) => setGeneralConfig((prev) => ({
                    ...prev,
                    semesterOptions: e.target.value.split('\n'),
                  }))}
                  disabled={!['admin', 'super_admin'].includes(currentRole)}
                  placeholder={isSchoolOrg ? '1\n2\nSummer' : 'Q1\nQ2\nQ3\nQ4'}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
                <p className="text-[10px] text-[var(--color-text-muted)]">ใส่หนึ่งรายการต่อบรรทัด ชื่อที่กำหนดจะแสดงในฟอร์มและหัวตาราง</p>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">ตำแหน่งบุคลากรที่เลือกได้</label>
                <textarea
                  rows={5}
                  value={generalConfig.staffPositionOptions.join('\n')}
                  onChange={(e) => setGeneralConfig((prev) => ({
                    ...prev,
                    staffPositionOptions: e.target.value.split('\n'),
                  }))}
                  disabled={!['admin', 'super_admin'].includes(currentRole)}
                  placeholder={DEFAULT_STAFF_POSITION_OPTIONS.join('\n')}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)]"
                />
                <p className="text-[10px] text-[var(--color-text-muted)]">ใส่หนึ่งตำแหน่งต่อบรรทัด รวมตำแหน่งที่{orgTerms.orgUnit}เพิ่มเอง</p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--color-text-body)] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>อีเมล Master ระบบ (Master Authority Email)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setGeneralConfig(prev => ({ ...prev, masterEmail: 'baanpakkru@gmail.com' }))}
                    className="text-[10px] text-blue-600 dark:text-blue-400 hover:underline cursor-pointer font-medium"
                  >
                    ตั้งเป็น baanpakkru@gmail.com
                  </button>
                </div>
                <input
                  type="email"
                  value={generalConfig.masterEmail}
                  onChange={(e) => setGeneralConfig(prev => ({ ...prev, masterEmail: e.target.value }))}
                  placeholder="baanpakkru@gmail.com"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-mono focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <span className="text-[10px] text-[var(--color-text-muted)] block">
                  อีเมลหลักสำหรับรับคำขอรีเซ็ตรหัสผ่าน, ยืนยันการลงทะเบียน{orgTerms.orgUnit} และแจ้งเตือนความปลอดภัยระบบ
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-[var(--color-text-body)] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>อีเมลตอบกลับยืนยัน (Confirmation Reply-To)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setGeneralConfig(prev => ({ ...prev, replyToEmail: 'baanpakkru@gmail.com' }))}
                    className="text-[10px] text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer font-medium"
                  >
                    ตั้งเป็น baanpakkru@gmail.com
                  </button>
                </div>
                <input
                  type="email"
                  value={generalConfig.replyToEmail}
                  onChange={(e) => setGeneralConfig(prev => ({ ...prev, replyToEmail: e.target.value }))}
                  placeholder="baanpakkru@gmail.com"
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] font-mono focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
                <span className="text-[10px] text-[var(--color-text-muted)] block">
                  กำหนดหัวอีเมล Reply-To เมื่อระบบส่งอีเมลยืนยันหรือแจ้งเตือนอัตโนมัติ
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[var(--color-text-body)]">อีเมลแจ้งเตือนส่งออกจากระบบ (Resend Sender Email)</label>
                <input
                  type="email"
                  value={generalConfig.resendFromEmail}
                  onChange={(e) => setGeneralConfig(prev => ({ ...prev, resendFromEmail: e.target.value }))}
                  className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[var(--color-text-title)] focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {onOpenBackupCenter && (
                <button
                  type="button"
                  onClick={onOpenBackupCenter}
                  className="px-3 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shrink-0"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>สำรองและกู้คืนไฟล์ในเครื่อง</span>
                </button>
              )}
            </div>

            {/* Master Authority Banner */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/40 dark:to-indigo-950/40 border border-blue-200 dark:border-blue-800 flex items-start justify-between gap-3 flex-wrap">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-blue-600 text-white shrink-0 mt-0.5">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-xs text-blue-950 dark:text-blue-100 flex items-center gap-2">
                    <span>Master Authority Email:</span>
                    <span className="font-mono bg-blue-100 dark:bg-blue-900/60 px-2 py-0.5 rounded text-blue-800 dark:text-blue-200 font-bold">
                      {generalConfig.masterEmail || 'baanpakkru@gmail.com'}
                    </span>
                  </div>
                  <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80 mt-1 leading-relaxed max-w-2xl">
                    อีเมลนี้ได้รับสิทธิ์สูงสุดในการเป็นตัวแทนระบบสำหรับ: ตอบกลับยืนยันการลงทะเบียน{orgTerms.orgUnit}ใหม่, 
                    รับคำร้องขอเปลี่ยนรหัสผ่าน (Password Reset Authorization), แจ้งเตือนความปลอดภัยของระบบ Super Admin 
                    และการสื่อสารทางทะเบียน
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(generalConfig.masterEmail || 'baanpakkru@gmail.com', 'masterEmail')}
                className="text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 flex items-center gap-1.5 self-center bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-800 px-3 py-1.5 rounded-lg shadow-xs cursor-pointer"
              >
                {copiedField === 'masterEmail' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedField === 'masterEmail' ? 'คัดลอกอีเมล Master แล้ว' : 'คัดลอกอีเมล Master'}</span>
              </button>
            </div>

            {/* Backup Info */}
            <div className="p-4 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-emerald-700 dark:text-emerald-300" />
                <div>
                  <div className="font-bold text-xs text-[var(--color-text-title)]">ไฟล์สำรองลงเครื่องแบบเข้ารหัส</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">ระบบไม่เก็บรหัสผ่านเข้ารหัส กรุณาจดจำไว้เพื่อกู้คืนไฟล์</div>
                </div>
              </div>
              <span className="text-[10px] px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-bold">
                ✓ AES-256-GCM
              </span>
            </div>

            {/* Automatic Attendance Selfie Storage Cleanup */}
            {['admin', 'super_admin'].includes(currentRole) && (
              <div className="p-4 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-3">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-start gap-3">
                    <Trash2 className="w-5 h-5 text-sky-700 dark:text-sky-300 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-bold text-xs text-[var(--color-text-title)]">
                        ลบรูปเซลฟี่เช็คชื่ออัตโนมัติ (ประหยัดพื้นที่ Storage)
                      </div>
                      <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5 leading-relaxed">
                        ลบรูปถ่ายเซลฟี่ทั้งขาเข้าและขาออกอัตโนมัติหลังเช็คเอาท์ตามเวลาที่กำหนด และเคลียร์รูปค้างจากวันก่อน (กรณีลืมเช็คเอาท์) โดยไม่ลบข้อมูลเวลา สถานะ หรือรายงานเช็คชื่อ
                      </p>
                      <div className="text-[11px] font-semibold text-[var(--color-text-body)] mt-1 tabular-nums">
                        รูปเซลฟี่ที่ยังค้างอยู่ในช่วงข้อมูลที่โหลด: {storedSelfieCount.toLocaleString('th-TH')} รูป
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isAutoDeleteSelfiesEnabled}
                    onClick={() => handleToggleAutoDeleteSelfies()}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
                      isAutoDeleteSelfiesEnabled ? 'bg-[var(--color-primary)]' : 'bg-slate-400 dark:bg-slate-600'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
                        isAutoDeleteSelfiesEnabled ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="selfie-retention-select" className="text-[11px] font-semibold text-[var(--color-text-body)]">
                      หน่วงเวลาลบหลังเช็คเอาท์:
                    </label>
                    <select
                      id="selfie-retention-select"
                      value={selfieRetentionMinutes}
                      onChange={(e) => handleChangeSelfieRetentionMinutes(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)]"
                    >
                      <option value={30}>30 นาทีหลังเช็คเอาท์</option>
                      <option value={60}>1 ชั่วโมงหลังเช็คเอาท์ (แนะนำ)</option>
                      <option value={120}>2 ชั่วโมงหลังเช็คเอาท์</option>
                      <option value={240}>4 ชั่วโมงหลังเช็คเอาท์</option>
                    </select>
                  </div>

                  {onCleanupDueSelfies && (
                    <button
                      type="button"
                      disabled={isCleaningSelfies}
                      onClick={() => void handleRunSelfieCleanupNow()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-xs font-bold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isCleaningSelfies ? 'animate-spin' : ''}`} />
                      <span>{isCleaningSelfies ? 'กำลังตรวจสอบและลบรูป...' : 'ลบรูปที่ครบกำหนดตอนนี้'}</span>
                    </button>
                  )}
                </div>

                {selfieCleanupFeedback && (
                  <div
                    role={selfieCleanupFeedback.type === 'error' ? 'alert' : 'status'}
                    className={`px-3 py-2 rounded-lg text-[11px] font-semibold border ${
                      selfieCleanupFeedback.type === 'error'
                        ? 'border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200'
                        : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                    }`}
                  >
                    {selfieCleanupFeedback.text}
                  </div>
                )}
              </div>
            )}
          </div>

          {['admin', 'super_admin'].includes(currentRole) && (
            <div className="bg-[var(--color-card)] rounded-2xl p-6 border border-[var(--color-border)] shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] pb-3">
                <div className="flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-[var(--color-primary-text)]" />
                  <div>
                    <h3 className="font-bold text-sm text-[var(--color-text-title)]">
                      ตั้งค่ารายการตัวเลือกและพรีเซ็ตของ{orgTerms.orgUnit} (Custom Presets)
                    </h3>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      ปรับแต่ง{orgTerms.group} {orgTerms.groupSub} ฝ่ายงาน ระดับตำแหน่ง เตียงและรายการยา{orgTerms.infirmaryTitle}ได้อิสระ (แยกตาม{orgTerms.orgUnit})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => resetCustomPresets()}
                  className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold cursor-pointer"
                >
                  คืนค่ามาตรฐาน
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {isSchoolOrg && (
                  <div className="space-y-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3">
                    <label className="flex items-start gap-2 font-semibold text-[var(--color-text-body)]">
                      <input
                        type="checkbox"
                        checked={activeSchool.showPrimaryCourseCredits ?? false}
                        onChange={(event) => void handlePrimaryCourseCreditSettingChange(event.target.checked)}
                        disabled={savingPrimaryCourseCreditSetting || !['admin', 'super_admin'].includes(currentRole)}
                        className="mt-0.5 accent-[var(--color-primary)]"
                      />
                      <span>แสดงหน่วยกิตของวิชาที่รหัสขึ้นต้นด้วย 1</span>
                    </label>
                    <p className="text-[10px] text-[var(--color-text-muted)]">
                      ค่าเริ่มต้นซ่อนหน่วยกิตสำหรับวิชาประถม มีผลกับทุกหน้าที่แสดงรายวิชา
                    </p>
                    {savingPrimaryCourseCreditSetting && (
                      <p role="status" className="text-[10px] text-[var(--color-text-muted)]">กำลังบันทึกการตั้งค่า...</p>
                    )}
                    {primaryCourseCreditSettingError && (
                      <p role="alert" className="text-[10px] text-rose-700 dark:text-rose-300">{primaryCourseCreditSettingError}</p>
                    )}
                  </div>
                )}
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">{orgTerms.group} (1 รายการ/บรรทัด)</label>
                  <textarea
                    rows={4}
                    value={customPresets.gradeLevels.join('\n')}
                    onChange={(e) => updateCustomPresets({ gradeLevels: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <label className="font-semibold text-[var(--color-text-body)]">เทียบระดับชั้นไทยกับระบบสากล (ไทย=สากล)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {Object.keys(DEFAULT_THAI_INTERNATIONAL_GRADE_MAPPING).map((thaiGrade) => (
                      <label key={thaiGrade} className="flex items-center gap-2 rounded-lg border border-[var(--color-border)] px-2 py-1.5 text-xs">
                        <span className="w-24 shrink-0 font-semibold">{thaiGrade}</span>
                        <span>=</span>
                        <input
                          value={gradeMappings[thaiGrade] || ''}
                          onChange={(event) => setGradeMappings((current) => ({
                            ...current,
                            [thaiGrade]: event.target.value,
                          }))}
                          className="min-w-0 flex-1 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1"
                          disabled={!['admin', 'super_admin'].includes(currentRole)}
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSaveGradeMappings()}
                    disabled={gradeMappingsSaving || !['admin', 'super_admin'].includes(currentRole)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-bold disabled:opacity-50"
                  >
                    {gradeMappingsSaving ? 'กำลังบันทึก...' : 'บันทึกการเทียบระดับชั้น'}
                  </button>
                  {gradeMappingsError && <p role="alert" className="text-[11px] text-rose-700">{gradeMappingsError}</p>}
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">{orgTerms.groupSub} (1 รายการ/บรรทัด)</label>
                  <textarea
                    rows={4}
                    value={customPresets.roomOptions.join('\n')}
                    onChange={(e) => updateCustomPresets({ roomOptions: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    disabled={!['admin', 'super_admin'].includes(currentRole)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveRoomOptions()}
                    disabled={roomOptionsSaving || !['admin', 'super_admin'].includes(currentRole)}
                    className="px-3 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-bold disabled:opacity-50 cursor-pointer"
                  >
                    {roomOptionsSaving ? 'กำลังบันทึก...' : `บันทึกรายการ${orgTerms.groupSub}ลงฐานข้อมูล`}
                  </button>
                  {roomOptionsSaveError && (
                    <p role="alert" className="text-[11px] text-rose-700 dark:text-rose-300">{roomOptionsSaveError}</p>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">{isSchoolOrg ? 'กลุ่มสาระ / ฝ่ายงาน' : 'สายงาน / กอง / ฝ่าย'} (1 รายการ/บรรทัด)</label>
                  <textarea
                    rows={4}
                    value={customPresets.departments.join('\n')}
                    onChange={(e) => updateCustomPresets({ departments: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">{isSchoolOrg ? 'วิทยฐานะ / ระดับตำแหน่งบุคลากร' : 'ระดับตำแหน่ง / ระดับงานบุคลากร'}</label>
                  <textarea
                    rows={4}
                    value={customPresets.academicStandings.join('\n')}
                    onChange={(e) => updateCustomPresets({ academicStandings: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">เตียง{orgTerms.infirmaryTitle}</label>
                  <textarea
                    rows={4}
                    value={customPresets.infirmaryBeds.join('\n')}
                    onChange={(e) => updateCustomPresets({ infirmaryBeds: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-[var(--color-text-body)]">รายการยา{orgTerms.infirmaryTitle}</label>
                  <textarea
                    rows={4}
                    value={customPresets.infirmaryMedications.join('\n')}
                    onChange={(e) => updateCustomPresets({ infirmaryMedications: e.target.value.split('\n').map((s) => s.trim()).filter(Boolean) })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
                  />
                </div>
              </div>
            </div>
          )}

          {saveError && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{saveError}</p>}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={handleSave}
              className="px-6 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-2 shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>บันทึกการตั้งค่าทั่วไป</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: SCHOOL GPS & GEOFENCE */}
      {activeTab === 'school_gps' && (
        <div className="h-full">
          <SchoolGpsSettingsCard
            activeSchool={activeSchool}
            campusGates={campusGates}
            currentRole={currentRole}
            lang={lang}
            onUpdateCampusGates={onUpdateCampusGates || (() => {})}
            onSaveCampusGates={onSaveCampusGates}
            onUpdateSchoolCoordinates={onUpdateSchoolCoordinates}
          />
        </div>
      )}

      {activeTab === 'school_permissions' &&
        ['admin', 'super_admin'].includes(currentRole) && (
          <div className="animate-in fade-in duration-200">
            <SchoolPermissionSettingsView activeSchool={activeSchool} lang={lang} />
          </div>
        )}

      {activeTab === 'student_accounts' &&
        ['admin', 'super_admin'].includes(currentRole) && (() => {
          const studentIdPolicy = {
            ...normalizeSchoolStudentIdPolicy(activeSchool),
            defaultPasswordType: inlinePasswordType,
            shortIdPasswordPrefix: inlineShortIdPrefix.replace(/\s+/g, '').slice(0, 12),
          };
          const studentsViolatingSchoolRule = activeStudentsWithoutAccounts.filter(
            (student) => !validateStudentIdAgainstPolicy(student.studentIdNumber || '', studentIdPolicy).valid
          );
          const studentsWithShortIds = activeStudentsWithoutAccounts.filter((student) => {
            const idLen = (student.studentIdNumber || '').trim().length;
            return idLen > 0 && idLen < 6;
          });
          const studentsWithShortIdsWithoutPrefix =
            studentIdPolicy.defaultPasswordType === 'student_id' && !studentIdPolicy.shortIdPasswordPrefix
              ? studentsWithShortIds
              : [];

          const sampleShortStudent = studentsWithShortIds[0];
          const sampleShortId = (sampleShortStudent?.studentIdNumber || studentIdPolicy.example || '2804').trim();

          const initialPasswordDesc =
            studentIdPolicy.defaultPasswordType === 'birthdate'
              ? 'วันเดือนปีเกิด พ.ศ. 8 หลัก (ววดดปปปป)'
              : studentIdPolicy.shortIdPasswordPrefix
                ? `"${studentIdPolicy.shortIdPasswordPrefix}" + ${orgTerms.memberIdLabel} (เช่น ${studentIdPolicy.shortIdPasswordPrefix}${sampleShortId})`
                : `${orgTerms.memberIdLabel}ตามทะเบียน`;

          const isFilteredMissing =
            missingGradeFilter !== 'all' || missingRoomFilter !== 'all' || missingSearchQuery.trim() !== '';
          const selectedFilteredMissingCount = filteredMissingStudents.filter((s) =>
            selectedMissingStudentIds.has(s.id)
          ).length;
          const allFilteredMissingSelected =
            filteredMissingStudents.length > 0 && selectedFilteredMissingCount === filteredMissingStudents.length;

          const isFilteredParentMissing =
            parentMissingGradeFilter !== 'all' || parentMissingRoomFilter !== 'all' || parentMissingSearchQuery.trim() !== '';
          const selectedFilteredParentCount = filteredMissingParentStudents.filter((s) =>
            selectedMissingParentStudentIds.has(s.id)
          ).length;
          const allFilteredParentSelected =
            filteredMissingParentStudents.length > 0 && selectedFilteredParentCount === filteredMissingParentStudents.length;
          const schoolShortCode = activeSchool.customLoginSlug?.trim() || activeSchool.code || activeSchool.id;
          const pq = existingParentSearch.trim().toLowerCase();
          const filteredParentAccounts = parentAccounts.filter((parent) => {
            if (!pq) return true;
            const linkedStudents = (parent.linked_student_ids || [])
              .map((sid) => students.find((s) => s.id === sid))
              .filter((s): s is Student => Boolean(s));
            const hay = [
              parent.full_name_th || '',
              parent.full_name_en || '',
              parent.phone || '',
              parent.email || '',
              ...linkedStudents.map((s) => `${s.firstNameTh} ${s.lastNameTh} ${s.studentIdNumber} ${s.room || ''}`),
            ]
              .join(' ')
              .toLowerCase();
            return hay.includes(pq);
          });

          return (
          <div className="space-y-4 animate-in fade-in duration-200">
            {/* Sub-tab Role Switcher: Members vs Guardians/Coordinators */}
            <div className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setAccountRoleTab('student');
                  setStudentAccountError(null);
                }}
                className={`flex-1 min-w-[200px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  accountRoleTab === 'student'
                    ? 'bg-[var(--color-primary)] text-white shadow-xs'
                    : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span>บัญชี{orgTerms.memberPlural} ({studentAccounts.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccountRoleTab('parent');
                  setStudentAccountError(null);
                }}
                className={`flex-1 min-w-[200px] px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                  accountRoleTab === 'parent'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] hover:text-[var(--color-text-title)]'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>บัญชี{orgTerms.guardian} (ไม่ต้องใช้อีเมล · {parentAccounts.length})</span>
              </button>
            </div>

            {accountRoleTab === 'parent' ? (
              <div className="space-y-4">
                <div className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                        บัญชี{orgTerms.guardian}เข้าจุดเดียวกับ{orgTerms.member} (ไม่ต้องใช้อีเมล)
                      </h3>
                      <p className="mt-1 text-xs text-[var(--color-text-muted)] leading-relaxed">
                        {orgTerms.guardian}เข้าสู่ระบบที่หน้าเดียวกับ{orgTerms.member} โดยเลือก{orgTerms.orgCodeLabel}{' '}
                        <strong className="font-mono text-[var(--color-text-title)]">{schoolShortCode.toUpperCase()}</strong> แล้วสลับเป็นโหมด{' '}
                        <strong className="text-[var(--color-text-title)]">{orgTerms.roleLabels.parent}</strong> ใช้{' '}
                        <strong className="text-[var(--color-text-title)]">เบอร์โทรศัพท์{orgTerms.guardian} หรือ {orgTerms.memberIdLabel}</strong>{' '}
                        (หากใช้เบอร์เดียวกันระบบจะเชื่อมเข้าบัญชีเดียวกันให้อัตโนมัติ)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('student_login_config')}
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] transition cursor-pointer shrink-0"
                    >
                      ดูลิงก์ &amp; QR {orgTerms.orgUnit}
                    </button>
                  </div>

                  {studentAccountError && (
                    <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                      {studentAccountError}
                    </p>
                  )}
                  {studentAccountSuccess && (
                    <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                      {studentAccountSuccess}
                    </p>
                  )}

                  {/* Filters & Selection for Members Missing Guardian Accounts */}
                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text-title)]">
                        <Filter className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{orgTerms.memberPlural}ที่ยังไม่มีบัญชี{orgTerms.guardian} ({activeStudentsWithoutParentAccounts.length} คน)</span>
                      </div>
                      {isFilteredParentMissing && (
                        <button
                          type="button"
                          onClick={() => {
                            setParentMissingGradeFilter('all');
                            setParentMissingRoomFilter('all');
                            setParentMissingSearchQuery('');
                          }}
                          className="text-[11px] font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                        >
                          ล้างตัวกรอง
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                        <span>{orgTerms.group}</span>
                        <select
                          value={parentMissingGradeFilter}
                          onChange={(e) => {
                            setParentMissingGradeFilter(e.target.value);
                            setParentMissingRoomFilter('all');
                          }}
                          disabled={studentAccountsLoading || studentAccountSaving}
                          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                        >
                          <option value="all">ทุก{orgTerms.group} ({activeStudentsWithoutParentAccounts.length})</option>
                          {parentMissingGradeOptions.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                        <span>{orgTerms.groupSub}</span>
                        <select
                          value={parentMissingRoomFilter}
                          onChange={(e) => setParentMissingRoomFilter(e.target.value)}
                          disabled={studentAccountsLoading || studentAccountSaving}
                          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                        >
                          <option value="all">ทุก{orgTerms.groupSub}</option>
                          {parentMissingRoomOptions.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                        <span>ค้นหา (ชื่อ / รหัส / ชื่อ-เบอร์{orgTerms.guardian})</span>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={parentMissingSearchQuery}
                            onChange={(e) => setParentMissingSearchQuery(e.target.value)}
                            placeholder="พิมพ์ชื่อ รหัส หรือเบอร์โทร..."
                            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-8 pr-3 py-2 text-xs text-[var(--color-text-title)]"
                          />
                        </div>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)]">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <button
                          type="button"
                          disabled={filteredMissingParentStudents.length === 0 || studentAccountSaving}
                          onClick={() => {
                            setSelectedMissingParentStudentIds((prev) => {
                              const next = new Set(prev);
                              if (allFilteredParentSelected) {
                                filteredMissingParentStudents.forEach((s) => next.delete(s.id));
                              } else {
                                filteredMissingParentStudents.forEach((s) => next.add(s.id));
                              }
                              return next;
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] disabled:opacity-50 cursor-pointer"
                        >
                          {allFilteredParentSelected ? (
                            <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                          )}
                          <span>
                            {allFilteredParentSelected
                              ? `ยกเลิกเลือกที่กรอง (${filteredMissingParentStudents.length})`
                              : `เลือกทั้งหมดที่กรอง (${filteredMissingParentStudents.length})`}
                          </span>
                        </button>
                        <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                          พบ {filteredMissingParentStudents.length} คน · เลือกไว้ {selectedMissingParentStudentIds.size} คน
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBulkTargetParentStudentIds(Array.from(selectedMissingParentStudentIds));
                            setShowBulkCreateParentsConfirm(true);
                          }}
                          disabled={studentAccountsLoading || studentAccountSaving || selectedMissingParentStudentIds.size === 0}
                          className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                          {studentAccountSaving ? 'กำลังดำเนินการ...' : `สร้างบัญชี${orgTerms.guardian}ที่เลือก (${selectedMissingParentStudentIds.size})`}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setBulkTargetParentStudentIds(null);
                            setShowBulkCreateParentsConfirm(true);
                          }}
                          disabled={studentAccountsLoading || studentAccountSaving || activeStudentsWithoutParentAccounts.length === 0}
                          className="rounded-xl border border-emerald-700 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                        >
                          สร้างทั้งหมด ({activeStudentsWithoutParentAccounts.length})
                        </button>
                      </div>
                    </div>

                    {filteredMissingParentStudents.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] py-6 text-center text-xs text-[var(--color-text-muted)]">
                        {activeStudentsWithoutParentAccounts.length === 0
                          ? `${orgTerms.memberPlural}ทุกคนมีบัญชี${orgTerms.guardian}ครบแล้ว`
                          : 'ไม่พบรายชื่อตามตัวกรองที่เลือก'}
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                        <table className="table-comfortable w-full min-w-[660px] text-left text-xs">
                          <thead className="sticky top-0 z-10 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] text-[var(--color-text-title)] font-bold">
                            <tr>
                              <th className="py-2 px-3 w-10 text-center">เลือก</th>
                              <th className="py-2 px-3">{orgTerms.member} (รหัส · {orgTerms.groupSub})</th>
                              <th className="py-2 px-3">{orgTerms.guardian}</th>
                              <th className="py-2 px-3">เบอร์โทร / ล็อกอิน</th>
                              <th className="py-2 px-3">รหัสผ่านเริ่มต้น</th>
                              <th className="py-2 px-3 text-right">รายคน</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--color-border)]">
                            {filteredMissingParentStudents.map((student) => {
                              const checked = selectedMissingParentStudentIds.has(student.id);
                              const phoneDigits = (student.guardianPhone || '').replace(/[^0-9]/g, '');
                              const previewPwd = getParentInitialPasswordPreview(student);
                              return (
                                <tr
                                  key={student.id}
                                  onClick={() => {
                                    setSelectedMissingParentStudentIds((prev) => {
                                      const next = new Set(prev);
                                      if (next.has(student.id)) next.delete(student.id);
                                      else next.add(student.id);
                                      return next;
                                    });
                                  }}
                                  className={`cursor-pointer transition ${
                                    checked ? 'bg-emerald-50/70 dark:bg-emerald-950/30' : 'hover:bg-[var(--color-card-subtle)]'
                                  }`}
                                >
                                  <td className="py-2 px-3 text-center">
                                    {checked ? (
                                      <CheckSquare className="w-4 h-4 text-emerald-600 mx-auto" />
                                    ) : (
                                      <Square className="w-4 h-4 text-[var(--color-text-muted)] mx-auto" />
                                    )}
                                  </td>
                                  <td className="py-2 px-3">
                                    <p className="font-semibold text-[var(--color-text-title)]">
                                      {student.firstNameTh} {student.lastNameTh}
                                    </p>
                                    <p className="text-[10px] font-mono text-[var(--color-text-muted)]">
                                      {student.studentIdNumber || '-'} · {student.room || student.gradeLevel || '-'}
                                    </p>
                                  </td>
                                  <td className="py-2 px-3 text-[var(--color-text-body)]">
                                    {student.guardianName?.trim() || `${orgTerms.guardian}ของ ${student.firstNameTh}`}
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[11px]">
                                    {phoneDigits.length >= 8 ? (
                                      <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                                        {phoneDigits} / {student.studentIdNumber}
                                      </span>
                                    ) : (
                                      <span className="text-[var(--color-text-muted)]">
                                        ใช้{orgTerms.memberIdLabel}: {student.studentIdNumber || '-'}
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2 px-3 font-mono font-semibold text-emerald-700 dark:text-emerald-300">
                                    {previewPwd || '(ไม่มีรหัส)'}
                                  </td>
                                  <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                                    <button
                                      type="button"
                                      disabled={studentAccountsLoading || studentAccountSaving}
                                      onClick={() => void handleCreateParentLoginAccount(student)}
                                      className="rounded-lg border border-emerald-600 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-700 hover:text-white transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                    >
                                      สร้าง{orgTerms.guardian}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {bulkParentCredentialResult && (
                    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold">ผลลัพธ์การสร้างบัญชี{orgTerms.guardian} (ไม่ต้องใช้อีเมล)</p>
                          <p className="mt-1 text-xs">
                            สำเร็จ {bulkParentCredentialResult.created.length} · ข้าม {bulkParentCredentialResult.skipped.length} · ล้มเหลว {bulkParentCredentialResult.failed.length}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {bulkParentCredentialResult.created.length > 0 && (
                            <button
                              type="button"
                              onClick={() => void handleCopyBulkParentCredentials()}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900 cursor-pointer"
                            >
                              {copiedField === 'bulkParentCredentials' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                              <span>{copiedField === 'bulkParentCredentials' ? 'คัดลอกแล้ว' : 'คัดลอกข้อมูลทั้งหมด'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setBulkParentCredentialResult(null)}
                            className="rounded-lg border border-amber-400 px-2.5 py-1.5 text-[11px] font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900 cursor-pointer"
                          >
                            ปิดรายการ
                          </button>
                        </div>
                      </div>

                      {bulkParentCredentialResult.created.length > 0 && (
                        <div className="max-h-80 overflow-auto rounded-lg border border-amber-300 dark:border-amber-800">
                          <table className="table-comfortable w-full min-w-[620px] text-left text-xs">
                            <thead className="sticky top-0 bg-amber-100 text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                              <tr>
                                <th className="px-3 py-2">{orgTerms.guardian}</th>
                                <th className="px-3 py-2">ชื่อผู้ใช้ (เบอร์โทร หรือ {orgTerms.memberIdLabel})</th>
                                <th className="px-3 py-2">รหัสผ่านเริ่มต้น</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-amber-200 dark:divide-amber-800">
                              {bulkParentCredentialResult.created.map((item, idx) => (
                                <tr key={`${item.userId}-${item.studentIdNumber}-${idx}`}>
                                  <td className="px-3 py-2 font-semibold">{item.guardianName}</td>
                                  <td className="px-3 py-2 font-mono">{item.loginIdentifiers.join(' หรือ ')}</td>
                                  <td className="px-3 py-2 font-mono font-bold select-all">
                                    {item.linkedToExistingParent ? '(เชื่อมเข้าบัญชีเดิมแล้ว — ใช้รหัสเดิม)' : item.temporaryPassword}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {(bulkParentCredentialResult.skipped.length > 0 || bulkParentCredentialResult.failed.length > 0) && (
                        <details className="rounded-lg border border-amber-300 p-3 text-xs dark:border-amber-800">
                          <summary className="cursor-pointer font-bold">รายละเอียดรายการที่ข้ามหรือล้มเหลว</summary>
                          <ul className="mt-2 space-y-1 max-h-60 overflow-y-auto pr-1">
                            {bulkParentCredentialResult.skipped.map((item, idx) => (
                              <li key={`p-skip-${idx}`}>ข้าม {item.studentIdNumber}: {item.reason}</li>
                            ))}
                            {bulkParentCredentialResult.failed.map((item, idx) => (
                              <li key={`p-fail-${idx}`} className="font-semibold text-rose-700 dark:text-rose-300">
                                ล้มเหลว {item.studentIdNumber}: {item.reason}
                              </li>
                            ))}
                          </ul>
                        </details>
                      )}
                    </div>
                  )}

                  {singleParentCredential && (
                    <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold">
                            {singleParentCredential.linkedToExistingParent
                              ? `เชื่อม${orgTerms.member}เข้าบัญชี${orgTerms.guardian}เรียบร้อย (${singleParentCredential.guardianName})`
                              : `บัญชี${orgTerms.guardian}พร้อมใช้งาน (${singleParentCredential.guardianName})`}
                          </p>
                          <p className="mt-1 text-xs">
                            {orgTerms.orgCodeLabel}: <span className="font-mono font-bold">{schoolShortCode.toUpperCase()}</span> · ชื่อผู้ใช้:{' '}
                            <span className="font-mono font-bold">{singleParentCredential.loginIdentifiers.join(' หรือ ')}</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSingleParentCredential(null)}
                          className="rounded-lg border border-amber-400 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900 cursor-pointer"
                        >
                          ปิด
                        </button>
                      </div>
                      {!singleParentCredential.linkedToExistingParent && (
                        <div className="flex flex-wrap items-center gap-2">
                          <code className="min-w-0 flex-1 select-all break-all rounded-lg border border-amber-300 bg-white/70 px-3 py-2 font-mono text-sm dark:border-amber-800 dark:bg-black/20">
                            {singleParentCredential.temporaryPassword}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopy(singleParentCredential.temporaryPassword, 'parentTemporaryPassword')}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 px-3 py-2 text-xs font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900 cursor-pointer"
                          >
                            {copiedField === 'parentTemporaryPassword' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                            <span>{copiedField === 'parentTemporaryPassword' ? 'คัดลอกแล้ว' : 'คัดลอกรหัส'}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Existing Guardian Accounts List */}
                <div className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                        รายชื่อบัญชี{orgTerms.guardian}ทั้งหมดใน{orgTerms.orgUnit} ({parentAccounts.length})
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                        รีเซ็ตรหัสผ่านเริ่มต้นหรือจัดการบัญชี{orgTerms.guardian}ที่เชื่อมกับ{orgTerms.member}แล้ว
                      </p>
                    </div>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={existingParentSearch}
                        onChange={(e) => setExistingParentSearch(e.target.value)}
                        placeholder={`ค้นหาชื่อ${orgTerms.guardian} เบอร์โทร ${orgTerms.member}...`}
                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] pl-8 pr-3 py-2 text-xs text-[var(--color-text-title)]"
                      />
                    </div>
                  </div>

                  {studentAccountsLoading ? (
                    <p className="text-xs text-[var(--color-text-muted)]">กำลังโหลดบัญชี{orgTerms.guardian}...</p>
                  ) : filteredParentAccounts.length === 0 ? (
                    <p className="py-6 text-center text-xs text-[var(--color-text-muted)]">
                      {parentAccounts.length === 0 ? `ยังไม่มีบัญชี${orgTerms.guardian}ใน${orgTerms.orgUnit}นี้` : `ไม่พบบัญชี${orgTerms.guardian}ที่ตรงกับคำค้นหา`}
                    </p>
                  ) : (
                    <div className="overflow-x-auto border border-[var(--color-border)] rounded-xl">
                      <table className="table-comfortable w-full text-left text-xs">
                        <thead className="bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] text-[var(--color-text-title)] font-bold">
                          <tr>
                            <th className="py-2.5 px-3 whitespace-nowrap">{orgTerms.guardian} / ช่องทางล็อกอิน</th>
                            <th className="py-2.5 px-3 whitespace-nowrap">{orgTerms.member}ที่เชื่อมโยง</th>
                            <th className="py-2.5 px-3 text-center whitespace-nowrap">สถานะ</th>
                            <th className="py-2.5 px-3 text-right w-16">{lang === 'th' ? 'จัดการ' : 'Actions'}</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--color-border)]">
                          <PaginatedTableRows
                            items={filteredParentAccounts}
                            colSpan={4}
                            pageSize={15}
                            renderRow={(parent) => {
                              const linkedStudents = (parent.linked_student_ids || [])
                                .map((sid) => students.find((s) => s.id === sid))
                                .filter((s): s is Student => Boolean(s));
                              const actionItems: TableActionItem[] = [
                                {
                                  id: 'reset_parent_password',
                                  label: 'รีเซ็ตรหัสผ่านเป็นรหัสผ่านเริ่มต้น',
                                  icon: <KeyRound className="w-3.5 h-3.5" />,
                                  variant: 'warning',
                                  disabled: studentAccountSaving,
                                  onClick: () => {
                                    setStudentAccountError(null);
                                    setStudentAccountSuccess(null);
                                    setPendingParentPasswordReset(parent);
                                  },
                                },
                                {
                                  id: 'delete_parent_account',
                                  label: `ลบบัญชี${orgTerms.guardian}`,
                                  icon: <Trash2 className="w-3.5 h-3.5" />,
                                  variant: 'danger',
                                  dividerBefore: true,
                                  disabled: studentAccountSaving,
                                  onClick: () => setPendingParentAccountDelete(parent),
                                },
                              ];
                              return (
                                <tr key={parent.id} className="hover:bg-[var(--color-card-subtle)] transition">
                                  <td className="py-2.5 px-3 whitespace-nowrap">
                                    <p className="font-semibold text-[var(--color-text-title)]">
                                      {parent.full_name_th || parent.full_name_en || orgTerms.guardian}
                                    </p>
                                    <p className="font-mono text-[10px] text-[var(--color-text-muted)] flex items-center gap-1.5">
                                      {parent.phone && (
                                        <span className="inline-flex items-center gap-0.5 text-emerald-700 dark:text-emerald-300">
                                          <Phone className="w-2.5 h-2.5" />
                                          {parent.phone}
                                        </span>
                                      )}
                                      {parent.email && <span>{parent.email}</span>}
                                      {!parent.phone && !parent.email && <span>ใช้{orgTerms.memberIdLabel}</span>}
                                    </p>
                                  </td>
                                  <td className="py-2.5 px-3 text-[var(--color-text-body)]">
                                    {linkedStudents.length > 0 ? (
                                      <div className="flex flex-wrap gap-1">
                                        {linkedStudents.map((st) => (
                                          <span
                                            key={st.id}
                                            className="inline-flex items-center px-2 py-0.5 rounded-md bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-[11px]"
                                          >
                                            {st.firstNameTh} {st.lastNameTh} ({st.studentIdNumber})
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-amber-700 dark:text-amber-300">ยังไม่มี{orgTerms.member}ที่เชื่อม</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                    <StatusBadge
                                      size="xs"
                                      status={parent.status === 'active' ? 'complete' : 'pending'}
                                      label={parent.status === 'active' ? 'ใช้งานได้' : parent.status}
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 text-right">
                                    <TableActionMenu
                                      items={actionItems}
                                      ariaLabel={`จัดการบัญชี${orgTerms.guardian} ${parent.full_name_th || parent.phone || ''}`}
                                    />
                                  </td>
                                </tr>
                              );
                            }}
                          />
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            ) : (
            <>
            <div data-guide-id="settings-student-accounts" className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                    บัญชีเข้าสู่ระบบสำหรับ{orgTerms.memberPlural} (รหัสผ่านเริ่มต้น: {initialPasswordDesc})
                  </h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    สร้างบัญชีจากรายชื่อ{orgTerms.memberPlural}ที่นำเข้าแล้ว แยกกรองตาม{orgTerms.groupSub}หรือเลือกรายบุคคลได้ โดยระบบกำหนดรหัสผ่านเริ่มต้นเป็น{' '}
                    <strong className="text-[var(--color-text-title)]">{initialPasswordDesc}</strong>{' '}
                    และเมื่อเข้าสู่ระบบครั้งแรก ระบบจะให้ตั้งรหัสผ่านใหม่ส่วนตัวอย่างน้อย 8 ตัวอักษร
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium text-[var(--color-primary-text)]">
                    เงื่อนไข{orgTerms.memberIdLabel}ของ{orgTerms.orgUnit}นี้: {formatStudentIdPolicySummary(studentIdPolicy, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('student_login_config')}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] transition cursor-pointer shrink-0"
                >
                  ตั้งค่าเงื่อนไข{orgTerms.memberIdLabel}
                </button>
              </div>

              {studentsViolatingSchoolRule.length > 0 && (
                <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-900 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
                  พบ{orgTerms.member} {studentsViolatingSchoolRule.length} คน ที่{orgTerms.memberIdLabel}ยังไม่ตรงตามเงื่อนไข{orgTerms.orgUnit} ({formatStudentIdPolicySummary(studentIdPolicy, lang)}) เช่น "{studentsViolatingSchoolRule[0]?.studentIdNumber || '(ว่าง)'}" — สามารถแก้ไขในทะเบียน{orgTerms.memberPlural} หรือปรับเงื่อนไขในปุ่ม "ตั้งค่าเงื่อนไข{orgTerms.memberIdLabel}" ได้ทันที
                </p>
              )}

              {/* Inline Short-ID & Default Password Selector */}
              {(studentsWithShortIds.length > 0 || inlineShortIdPrefix || inlinePasswordType === 'birthdate') && (
                <div
                  className={`rounded-xl border p-3.5 text-xs space-y-2.5 ${
                    studentsWithShortIdsWithoutPrefix.length > 0
                      ? 'border-amber-300 bg-amber-50/90 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100'
                      : 'border-emerald-300 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-100'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <p className="font-bold">
                        {studentsWithShortIdsWithoutPrefix.length > 0
                          ? `พบ${orgTerms.memberIdLabel} ${studentsWithShortIdsWithoutPrefix.length} คน ที่สั้นกว่า 6 ตัว (เช่น "${sampleShortId}") — ตั้งค่ารหัสผ่านเริ่มต้นได้ทันทีที่นี่:`
                          : `ตั้งค่ารหัสผ่านเริ่มต้นพร้อมใช้งาน (ตัวอย่างรหัส "${sampleShortId}" → รหัสผ่านเริ่มต้น "${buildInitialStudentPassword({
                              studentIdNumber: sampleShortId,
                              defaultPasswordType: inlinePasswordType,
                              shortIdPasswordPrefix: inlineShortIdPrefix,
                              dateOfBirth: sampleShortStudent?.dateOfBirth,
                            }) || 'ววดดปปปป'}")`}
                      </p>
                      <p className="text-[11px] opacity-90">
                        {orgTerms.memberIdLabel}ใช้เป็น <strong>ชื่อผู้ใช้ล็อกอินได้ตามปกติ</strong> แต่ระบบ Auth กำหนดรหัสผ่านขั้นต่ำ 6 ตัวอักษร หากเติมคำนำหน้าเช่น <code className="px-1 rounded bg-white/70 dark:bg-black/30 font-mono">00</code> จะใช้รหัสผ่านเริ่มต้นเป็น <code className="px-1 rounded bg-white/70 dark:bg-black/30 font-mono">00{sampleShortId}</code> (หรือใช้วันเดือนปีเกิด 8 หลัก)
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      disabled={savingInlinePasswordConfig}
                      onClick={() => void handleSaveInlinePasswordPolicy('student_id', '00')}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        inlinePasswordType === 'student_id' && inlineShortIdPrefix === '00'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white dark:bg-slate-900 border-[var(--color-border)] text-[var(--color-text-title)] hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      ใช้คำนำหน้า "00" (เช่น 00{sampleShortId})
                    </button>

                    <button
                      type="button"
                      disabled={savingInlinePasswordConfig}
                      onClick={() => void handleSaveInlinePasswordPolicy('birthdate', inlineShortIdPrefix)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        inlinePasswordType === 'birthdate'
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white dark:bg-slate-900 border-[var(--color-border)] text-[var(--color-text-title)] hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                      }`}
                    >
                      ใช้วันเดือนปีเกิด พ.ศ. 8 หลัก
                    </button>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={12}
                        value={inlineShortIdPrefix}
                        onChange={(e) => {
                          setInlinePasswordType('student_id');
                          setInlineShortIdPrefix(e.target.value.replace(/\s+/g, ''));
                        }}
                        placeholder="คำนำหน้าเอง เช่น 00 / std"
                        aria-label="คำนำหน้ารหัสผ่านเริ่มต้น"
                        className="w-36 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-white dark:bg-slate-900 text-[11px] font-mono text-[var(--color-text-title)]"
                      />
                      <button
                        type="button"
                        disabled={savingInlinePasswordConfig}
                        onClick={() => void handleSaveInlinePasswordPolicy('student_id', inlineShortIdPrefix)}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-bold hover:opacity-90 cursor-pointer disabled:opacity-50"
                      >
                        {savingInlinePasswordConfig ? 'กำลังบันทึก...' : 'บันทึกค่านี้'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {studentAccountError && (
                <p role="alert" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  {studentAccountError}
                </p>
              )}
              {studentAccountSuccess && (
                <p role="status" className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {studentAccountSuccess}
                </p>
              )}

              {/* Filters & Selection for Members Without Accounts */}
              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text-title)]">
                    <Filter className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                    <span>ตัวกรองและเลือกรายชื่อ{orgTerms.member}ที่ยังไม่มีบัญชี ({activeStudentsWithoutAccounts.length} คน)</span>
                  </div>
                  {isFilteredMissing && (
                    <button
                      type="button"
                      onClick={() => {
                        setMissingGradeFilter('all');
                        setMissingRoomFilter('all');
                        setMissingSearchQuery('');
                      }}
                      className="text-[11px] font-semibold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                    >
                      ล้างตัวกรอง
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                    <span>{orgTerms.group}</span>
                    <select
                      value={missingGradeFilter}
                      onChange={(e) => {
                        setMissingGradeFilter(e.target.value);
                        setMissingRoomFilter('all');
                      }}
                      disabled={studentAccountsLoading || studentAccountSaving}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                    >
                      <option value="all">ทุก{orgTerms.group} ({activeStudentsWithoutAccounts.length})</option>
                      {missingGradeOptions.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                    <span>{orgTerms.groupSub}</span>
                    <select
                      value={missingRoomFilter}
                      onChange={(e) => setMissingRoomFilter(e.target.value)}
                      disabled={studentAccountsLoading || studentAccountSaving}
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                    >
                      <option value="all">ทุก{orgTerms.groupSub}</option>
                      {missingRoomOptions.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1 text-[11px] font-semibold text-[var(--color-text-body)]">
                    <span>ค้นหารายคน (ชื่อ / {orgTerms.memberIdLabel})</span>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={missingSearchQuery}
                        onChange={(e) => setMissingSearchQuery(e.target.value)}
                        placeholder="พิมพ์ชื่อ นามสกุล หรือรหัส..."
                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] pl-8 pr-3 py-2 text-xs text-[var(--color-text-title)]"
                      />
                    </div>
                  </label>
                </div>

                {/* Selection toolbar + action buttons */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)]">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      disabled={filteredMissingStudents.length === 0 || studentAccountSaving}
                      onClick={() => {
                        setSelectedMissingStudentIds((prev) => {
                          const next = new Set(prev);
                          if (allFilteredMissingSelected) {
                            filteredMissingStudents.forEach((s) => next.delete(s.id));
                          } else {
                            filteredMissingStudents.forEach((s) => next.add(s.id));
                          }
                          return next;
                        });
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] disabled:opacity-50 cursor-pointer"
                    >
                      {allFilteredMissingSelected ? (
                        <CheckSquare className="w-3.5 h-3.5 text-[var(--color-primary)]" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                      )}
                      <span>
                        {allFilteredMissingSelected
                          ? `ยกเลิกเลือกที่กรอง (${filteredMissingStudents.length})`
                          : `เลือกทั้งหมดที่กรอง (${filteredMissingStudents.length})`}
                      </span>
                    </button>

                    {selectedMissingStudentIds.size > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedMissingStudentIds(new Set())}
                        className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                      >
                        ล้างที่เลือก ({selectedMissingStudentIds.size})
                      </button>
                    )}

                    <span className="text-[11px] text-[var(--color-text-muted)] tabular-nums">
                      พบ {filteredMissingStudents.length} คน · เลือกไว้ {selectedMissingStudentIds.size} คน
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setBulkTargetStudentIds(Array.from(selectedMissingStudentIds));
                        setShowBulkCreateConfirm(true);
                      }}
                      disabled={studentAccountsLoading || studentAccountSaving || selectedMissingStudentIds.size === 0}
                      className="rounded-xl bg-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      {studentAccountSaving
                        ? 'กำลังดำเนินการ...'
                        : `สร้างบัญชีที่เลือก (${selectedMissingStudentIds.size})`}
                    </button>

                    {isFilteredMissing && filteredMissingStudents.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setBulkTargetStudentIds(filteredMissingStudents.map((s) => s.id));
                          setShowBulkCreateConfirm(true);
                        }}
                        disabled={studentAccountsLoading || studentAccountSaving}
                        className="rounded-xl border border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 px-3.5 py-2 text-xs font-bold text-emerald-800 dark:text-emerald-200 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                      >
                        สร้างตามตัวกรอง ({filteredMissingStudents.length})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setBulkTargetStudentIds(null);
                        setShowBulkCreateConfirm(true);
                      }}
                      disabled={studentAccountsLoading || studentAccountSaving || activeStudentsWithoutAccounts.length === 0}
                      className="rounded-xl border border-[var(--color-primary)] px-3.5 py-2 text-xs font-bold text-[var(--color-primary-text)] hover:bg-[var(--color-primary-light)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      สร้างบัญชีที่ยังไม่มีทั้งหมด ({activeStudentsWithoutAccounts.length})
                    </button>
                  </div>
                </div>

                {/* Scrollable Checklist Table */}
                {filteredMissingStudents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] py-6 text-center text-xs text-[var(--color-text-muted)]">
                    {activeStudentsWithoutAccounts.length === 0
                      ? `${orgTerms.memberPlural}ในสถานะปกติทุกคนมีบัญชีเข้าสู่ระบบครบแล้ว`
                      : `ไม่พบรายชื่อ${orgTerms.member}ตามตัวกรองที่เลือก`}
                  </div>
                ) : (
                  <div className="max-h-72 overflow-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                    <table className="table-comfortable w-full min-w-[600px] text-left text-xs">
                      <thead className="sticky top-0 z-10 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] text-[var(--color-text-title)] font-bold">
                        <tr>
                          <th className="py-2 px-3 w-10 text-center">เลือก</th>
                          <th className="py-2 px-3">ชื่อ-นามสกุล</th>
                          <th className="py-2 px-3">{orgTerms.memberIdLabel}</th>
                          <th className="py-2 px-3">{orgTerms.groupSub}</th>
                          <th className="py-2 px-3">รหัสผ่านเริ่มต้น</th>
                          <th className="py-2 px-3 text-right">รายคน</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border)]">
                        {filteredMissingStudents.map((student) => {
                          const checked = selectedMissingStudentIds.has(student.id);
                          const previewPwd = buildInitialStudentPassword({
                            studentIdNumber: student.studentIdNumber || '',
                            defaultPasswordType: studentIdPolicy.defaultPasswordType,
                            shortIdPasswordPrefix: studentIdPolicy.shortIdPasswordPrefix,
                            dateOfBirth: student.dateOfBirth,
                          });
                          const isTooShort = previewPwd.length > 0 && previewPwd.length < 6;
                          return (
                            <tr
                              key={student.id}
                              onClick={() => {
                                setSelectedMissingStudentIds((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(student.id)) next.delete(student.id);
                                  else next.add(student.id);
                                  return next;
                                });
                              }}
                              className={`cursor-pointer transition ${
                                checked
                                  ? 'bg-[var(--color-primary-light)]/50'
                                  : 'hover:bg-[var(--color-card-subtle)]'
                              }`}
                            >
                              <td className="py-2 px-3 text-center">
                                {checked ? (
                                  <CheckSquare className="w-4 h-4 text-[var(--color-primary)] mx-auto" />
                                ) : (
                                  <Square className="w-4 h-4 text-[var(--color-text-muted)] mx-auto" />
                                )}
                              </td>
                              <td className="py-2 px-3 font-semibold text-[var(--color-text-title)]">
                                {student.firstNameTh} {student.lastNameTh}
                              </td>
                              <td className="py-2 px-3 font-mono tabular-nums text-[var(--color-text-body)]">
                                {student.studentIdNumber || '-'}
                              </td>
                              <td className="py-2 px-3 text-[var(--color-text-muted)]">
                                {student.room || student.gradeLevel || '-'}
                              </td>
                              <td className="py-2 px-3 font-mono tabular-nums">
                                <span
                                  className={
                                    isTooShort
                                      ? 'text-amber-700 dark:text-amber-300 font-bold'
                                      : 'text-emerald-700 dark:text-emerald-300 font-semibold'
                                  }
                                >
                                  {previewPwd || '(ไม่มีรหัส)'}
                                </span>
                                {isTooShort && (
                                  <span className="ml-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                                    (&lt;6 ตัว)
                                  </span>
                                )}
                              </td>
                              <td
                                className="py-2 px-3 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  disabled={studentAccountsLoading || studentAccountSaving}
                                  onClick={() => void handleCreateStudentLoginAccount(student.id)}
                                  className="rounded-lg border border-[var(--color-primary)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-primary-text)] hover:bg-[var(--color-primary)] hover:text-white transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                >
                                  สร้างรายคน
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {bulkCredentialResult && (
                <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">บัญชีที่สร้างสำเร็จ (รหัสผ่านเริ่มต้น: {initialPasswordDesc})</p>
                      <p className="mt-1 text-xs">
                        สร้าง {bulkCredentialResult.created.length} · ข้าม {bulkCredentialResult.skipped.length} · ล้มเหลว {bulkCredentialResult.failed.length}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {bulkCredentialResult.created.length > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleCopyBulkCredentials()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 px-3 py-1.5 text-xs font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
                        >
                          {copiedField === 'bulkStudentCredentials' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copiedField === 'bulkStudentCredentials' ? 'คัดลอกแล้ว' : 'คัดลอกข้อมูลทั้งหมด'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setBulkCredentialResult(null)}
                        className="rounded-lg border border-amber-400 px-2.5 py-1.5 text-[11px] font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
                      >
                        ปิดรายการ
                      </button>
                    </div>
                  </div>

                  {bulkCredentialResult.created.length > 0 && (
                    <>
                      <p className="text-[11px] leading-relaxed">
                        {orgTerms.member}เข้าสู่ระบบด้วย <strong>{orgTerms.memberIdLabel} (ชื่อผู้ใช้)</strong> คู่กับ <strong>รหัสผ่านเริ่มต้น</strong> ด้านล่าง เมื่อเข้าสู่ระบบครั้งแรก ระบบจะบังคับให้ตั้งรหัสผ่านใหม่ส่วนตัวอย่างน้อย 8 ตัวอักษรทันที
                      </p>
                      <div className="max-h-80 overflow-auto rounded-lg border border-amber-300 dark:border-amber-800">
            <table className="table-comfortable w-full min-w-[620px] text-left text-xs">
                          <thead className="sticky top-0 bg-amber-100 text-amber-950 dark:bg-amber-900 dark:text-amber-100">
                            <tr>
                              <th className="px-3 py-2">{orgTerms.memberIdLabel} (ชื่อผู้ใช้)</th>
                              <th className="px-3 py-2">รหัสผ่านเริ่มต้น</th>
                              <th className="px-3 py-2">เงื่อนไขเมื่อเข้าครั้งแรก</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-amber-200 dark:divide-amber-800">
                            {bulkCredentialResult.created.map((credential, index) => (
                              <tr key={`${credential.studentIdNumber}-${index}`}>
                                <td className="px-3 py-2 font-mono">{credential.studentIdNumber}</td>
                                <td className="px-3 py-2 font-mono font-bold select-all">{credential.temporaryPassword}</td>
                                <td className="px-3 py-2">
                                  {credential.expiresAt
                                    ? `หมดอายุ ${new Date(credential.expiresAt).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US')}`
                                    : 'บังคับเปลี่ยนรหัสผ่านทันทีเมื่อเข้าครั้งแรก'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}

                  {(bulkCredentialResult.skipped.length > 0 || bulkCredentialResult.failed.length > 0) && (
                    <details
                      open={bulkCredentialResult.failed.length > 0 && bulkCredentialResult.created.length === 0}
                      className="rounded-lg border border-amber-300 p-3 text-xs dark:border-amber-800"
                    >
                      <summary className="cursor-pointer font-bold">รายละเอียดรายการที่ข้ามหรือล้มเหลว</summary>
                      <ul className="mt-2 space-y-1 max-h-60 overflow-y-auto pr-1">
                        {bulkCredentialResult.skipped.map((item, index) => (
                          <li key={`skipped-${item.studentIdNumber}-${index}`}>ข้าม {item.studentIdNumber}: {item.reason}</li>
                        ))}
                        {bulkCredentialResult.failed.map((item, index) => (
                          <li key={`failed-${item.studentIdNumber}-${index}`} className="font-semibold text-rose-700 dark:text-rose-300">
                            ล้มเหลว {item.studentIdNumber}: {item.reason}
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              )}

              {temporaryCredential && (
                <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold">รหัสผ่านเริ่มต้นพร้อมใช้งาน (ใช้{orgTerms.memberIdLabel})</p>
                      <p className="mt-1 text-xs">{orgTerms.memberIdLabel}: <span className="font-mono font-bold">{temporaryCredential.studentIdNumber}</span> · ใช้เข้าสู่ระบบครั้งแรกแล้วเปลี่ยนรหัสทันที</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTemporaryCredential(null)}
                      className="rounded-lg border border-amber-400 px-2.5 py-1 text-[11px] font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
                    >
                      ปิด
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <code className="min-w-0 flex-1 select-all break-all rounded-lg border border-amber-300 bg-white/70 px-3 py-2 font-mono text-sm dark:border-amber-800 dark:bg-black/20">
                      {temporaryCredential.temporaryPassword}
                    </code>
                    <button
                      type="button"
                      onClick={() => handleCopy(temporaryCredential.temporaryPassword, 'studentTemporaryPassword')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 px-3 py-2 text-xs font-bold hover:bg-amber-100 dark:border-amber-700 dark:hover:bg-amber-900"
                    >
                      {copiedField === 'studentTemporaryPassword' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {copiedField === 'studentTemporaryPassword' ? 'คัดลอกแล้ว' : 'คัดลอกรหัส'}
                    </button>
                  </div>
                  <p className="text-[11px]">
                    {temporaryCredential.expiresAt
                      ? `หมดอายุ: ${new Date(temporaryCredential.expiresAt).toLocaleString(lang === 'th' ? 'th-TH' : 'en-US')} · `
                      : ''}
                    แจ้งให้{orgTerms.member}เข้าสู่ระบบด้วย{orgTerms.memberIdLabel} จากนั้นระบบจะบังคับให้ตั้งรหัสผ่านใหม่ทันที
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-[var(--color-text-title)]">อนุมัติคำขอสมัคร &amp; ผูกบัญชีล็อกอินกับรายชื่อ{orgTerms.member}</h3>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  ตรวจสอบ{orgTerms.member}ที่สมัครสมาชิกเข้า{orgTerms.orgUnit} กดอนุมัติเปิดใช้งาน และจับคู่กับทะเบียน{isSchoolOrg ? 'นักเรียน DMC' : orgTerms.memberPlural} เพื่อระบุตัวตนและสิทธิ์เช็คอิน
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end">
                <label className="space-y-1 text-xs font-semibold text-[var(--color-text-body)]">
                  <span>บัญชีล็อกอิน</span>
                  <select
                    value={selectedAccountId}
                    onChange={(event) => {
                      const accountId = event.target.value;
                      setSelectedAccountId(accountId);
                      setSelectedStudentId(studentAccounts.find((account) => account.id === accountId)?.student_id || '');
                      setStudentAccountError(null);
                      setStudentAccountSuccess(null);
                    }}
                    disabled={studentAccountsLoading || studentAccounts.length === 0}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                  >
                    <option value="">เลือกบัญชี</option>
                    {studentAccounts.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.full_name_th || account.full_name_en || 'ไม่ระบุชื่อ'} ({account.status === 'pending' ? 'รออนุมัติ' : account.status})
                        {account.student_id ? ' · ผูกแล้ว' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-[var(--color-text-body)]">
                  <span>ทะเบียน{orgTerms.member}</span>
                  <select
                    value={selectedStudentId}
                    onChange={(event) => setSelectedStudentId(event.target.value)}
                    disabled={studentAccountsLoading || !selectedAccountId}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                  >
                    <option value="">เลือกรายชื่อ{orgTerms.member}</option>
                    {students.map((student) => {
                      const assignedElsewhere = studentAccounts.some(
                        (account) => account.id !== selectedAccountId && account.student_id === student.id
                      );
                      return (
                        <option key={student.id} value={student.id} disabled={assignedElsewhere}>
                          {student.firstNameTh} {student.lastNameTh} · {student.studentIdNumber}
                          {assignedElsewhere ? ' (ผูกกับบัญชีอื่นแล้ว)' : ''}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={handleLinkStudentAccount}
                  disabled={studentAccountsLoading || studentAccountSaving || !selectedAccountId || !selectedStudentId}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                >
                  {studentAccountSaving ? 'กำลังบันทึก...' : 'อนุมัติ & ผูกทะเบียน'}
                </button>
              </div>

              {studentAccountsLoading ? (
                <p className="text-xs text-[var(--color-text-muted)]">กำลังโหลดบัญชี{orgTerms.member}...</p>
              ) : studentAccounts.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)]">ไม่พบบัญชี{orgTerms.member}ของ{orgTerms.orgUnit}นี้</p>
              ) : (() => {
                const accountRoomOptions = Array.from(
                  new Set(
                    studentAccounts
                      .map((acc) => students.find((s) => s.id === acc.student_id)?.room?.trim() || '')
                      .filter(Boolean)
                  )
                ).sort((a, b) => a.localeCompare(b, 'th', { numeric: true }));

                const eq = existingAccountSearch.trim().toLowerCase();
                const filteredExistingAccounts = studentAccounts.filter((account) => {
                  const linkedStudent = students.find((s) => s.id === account.student_id);
                  if (existingAccountRoomFilter !== 'all') {
                    if ((linkedStudent?.room || '').trim() !== existingAccountRoomFilter) return false;
                  }
                  if (existingAccountStatusFilter !== 'all' && account.status !== existingAccountStatusFilter) {
                    return false;
                  }
                  if (eq) {
                    const hay = `${account.full_name_th || ''} ${account.full_name_en || ''} ${account.email || ''} ${linkedStudent?.firstNameTh || ''} ${linkedStudent?.lastNameTh || ''} ${linkedStudent?.studentIdNumber || ''} ${linkedStudent?.room || ''}`.toLowerCase();
                    if (!hay.includes(eq)) return false;
                  }
                  return true;
                });

                return (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={existingAccountRoomFilter}
                      onChange={(e) => setExistingAccountRoomFilter(e.target.value)}
                      aria-label={`กรองบัญชีตาม${orgTerms.groupSub}`}
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                    >
                      <option value="all">ทุก{orgTerms.groupSub} ({studentAccounts.length} บัญชี)</option>
                      {accountRoomOptions.map((room) => (
                        <option key={room} value={room}>
                          {orgTerms.groupSub} {room}
                        </option>
                      ))}
                    </select>
                    <select
                      value={existingAccountStatusFilter}
                      onChange={(e) =>
                        setExistingAccountStatusFilter(e.target.value as 'all' | 'active' | 'pending' | 'suspended')
                      }
                      aria-label="กรองบัญชีตามสถานะ"
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                    >
                      <option value="all">ทุกสถานะ</option>
                      <option value="active">ใช้งานได้</option>
                      <option value="pending">รออนุมัติ</option>
                      <option value="suspended">ระงับสิทธิ์</option>
                    </select>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={existingAccountSearch}
                        onChange={(e) => setExistingAccountSearch(e.target.value)}
                        placeholder="ค้นหาชื่อ รหัส หรืออีเมลบัญชี..."
                        className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] pl-8 pr-3 py-2 text-xs text-[var(--color-text-title)]"
                      />
                    </div>
                  </div>

                  {filteredExistingAccounts.length === 0 ? (
                    <p className="py-4 text-center text-xs text-[var(--color-text-muted)]">
                      ไม่พบบัญชี{orgTerms.member}ที่ตรงกับตัวกรอง
                    </p>
                  ) : (
                  <div className="overflow-x-auto border border-[var(--color-border)] rounded-xl">
                  <table className="table-comfortable w-full text-left text-xs">
                    <thead className="bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] text-[var(--color-text-title)] font-bold">
                      <tr>
                        <th className="py-2.5 px-3 sticky left-0 z-10 bg-[var(--color-card-subtle)] whitespace-nowrap">บัญชีผู้สมัคร / อีเมล</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">{isSchoolOrg ? 'ระเบียนนักเรียน DMC' : `ทะเบียน${orgTerms.member}`}</th>
                        <th className="py-2.5 px-3 text-center whitespace-nowrap">สถานะ</th>
                        <th className="py-2.5 px-3 text-right w-16">{lang === 'th' ? 'จัดการ' : 'Actions'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      <PaginatedTableRows
                        items={filteredExistingAccounts}
                        colSpan={4}
                        pageSize={15}
                        renderRow={(account) => {
                          const linkedStudent = students.find((student) => student.id === account.student_id);
                          const actionItems: TableActionItem[] = [
                            {
                              id: 'select_for_link',
                              label: `เลือกเพื่อจับคู่ทะเบียน${isSchoolOrg ? ' DMC' : ''}`,
                              icon: <Users className="w-3.5 h-3.5" />,
                              variant: 'primary',
                              disabled: studentAccountSaving,
                              onClick: () => {
                                setSelectedAccountId(account.id);
                                setSelectedStudentId(account.student_id || '');
                                setStudentAccountError(null);
                                setStudentAccountSuccess(null);
                              },
                            },
                            account.status !== 'active'
                              ? {
                                  id: 'activate',
                                  label: 'อนุมัติเปิดใช้งานบัญชี',
                                  icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                                  variant: 'success',
                                  disabled: studentAccountSaving,
                                  onClick: () => void handleApproveOrToggleStatus(account, 'active'),
                                }
                              : {
                                  id: 'suspend',
                                  label: 'ระงับสิทธิ์ชั่วคราว',
                                  icon: <ShieldAlert className="w-3.5 h-3.5" />,
                                  variant: 'warning',
                                  disabled: studentAccountSaving,
                                  onClick: () => void handleApproveOrToggleStatus(account, 'suspended'),
                                },
                            ...(account.status === 'active' && account.student_id
                              ? [{
                                  id: 'reset_student_password',
                                  label: 'รีเซ็ตรหัสผ่านเป็นรหัสผ่านเริ่มต้น',
                                  icon: <KeyRound className="w-3.5 h-3.5" />,
                                  variant: 'warning' as const,
                                  disabled: studentAccountSaving,
                                  onClick: () => {
                                    setStudentAccountError(null);
                                    setStudentAccountSuccess(null);
                                    setPendingPasswordReset(account);
                                  },
                                }]
                              : []),
                            {
                              id: 'delete_request',
                              label: 'ยกเลิก / ลบคำขอสมัคร',
                              icon: <Trash2 className="w-3.5 h-3.5" />,
                              variant: 'danger',
                              dividerBefore: true,
                              disabled: studentAccountSaving,
                              onClick: () => setPendingStudentAccountConfirm(account),
                            },
                          ];

                          return (
                            <tr key={account.id} className="group hover:bg-[var(--color-card-subtle)] transition">
                              <td className="py-2.5 px-3 sticky left-0 z-10 bg-[var(--color-card)] group-hover:bg-[var(--color-card-subtle)] whitespace-nowrap">
                                <p className="font-semibold text-[var(--color-text-title)]">
                                  {account.full_name_th || account.full_name_en || 'ไม่ระบุชื่อ'}
                                </p>
                                <p className="font-mono text-[10px] text-[var(--color-text-muted)]">
                                  {account.email || account.id.slice(0, 8)}
                                </p>
                              </td>
                              <td className="py-2.5 px-3 text-[var(--color-text-body)] whitespace-nowrap">
                                {linkedStudent ? (
                                  <span>
                                    {linkedStudent.firstNameTh} {linkedStudent.lastNameTh}{' '}
                                    <span className="font-mono text-[10px] text-[var(--color-primary-text)]">({linkedStudent.studentIdNumber})</span>
                                    {linkedStudent.room ? (
                                      <span className="ml-1.5 text-[10px] text-[var(--color-text-muted)]">· {linkedStudent.room}</span>
                                    ) : null}
                                  </span>
                                ) : (
                                  <span className="text-amber-700 dark:text-amber-300">ยังไม่ผูกกับรายชื่อ{orgTerms.member}</span>
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center whitespace-nowrap">
                                <StatusBadge
                                  size="xs"
                                  status={
                                    account.status === 'active'
                                      ? 'complete'
                                      : account.status === 'suspended'
                                        ? 'delayed'
                                        : 'pending'
                                  }
                                  label={
                                    account.status === 'active'
                                      ? 'ใช้งานได้'
                                      : account.status === 'suspended'
                                        ? 'ระงับสิทธิ์'
                                        : 'รออนุมัติ'
                                  }
                                />
                              </td>
                              <td className="py-2.5 px-3 text-right">
                                <TableActionMenu
                                  items={actionItems}
                                  ariaLabel={`จัดการบัญชี ${account.full_name_th || account.full_name_en || account.email || orgTerms.member}`}
                                />
                              </td>
                            </tr>
                          );
                        }}
                      />
                    </tbody>
                  </table>
                  </div>
                  )}
                </div>
                );
              })()}
            </div>
            </>
            )}
          </div>
          );
        })()}

      {/* TAB 8: Student Login Configuration & Dedicated School Login Link (Requirement 1) */}
      {activeTab === 'student_login_config' &&
        ['admin', 'super_admin'].includes(currentRole) && (
          <div data-guide-id="settings-student-login-card" className="space-y-4 animate-in fade-in duration-200">
            <SchoolStudentLoginSettingsCard
              activeSchool={activeSchool}
              lang={lang}
              onUpdateSchool={onUpdateSchool}
            />
          </div>
        )}

      {/* TAB 8.5: Per-Game Enable/Disable Controls */}
      {activeTab === 'game_controls' &&
        ['admin', 'super_admin'].includes(currentRole) && (
          <GameControlsPanel
            activeSchool={activeSchool}
            currentRole={currentRole}
            currentUser={currentUser}
            lang={lang}
            flags={localFlags}
            onUpdateFlags={(next) => {
              setLocalFlags(next);
              onUpdateFeatureFlags?.(next);
            }}
            onOpenPackagesTab={() => setActiveTab('saas_audit')}
          />
        )}

      {/* TAB 8B: PDPA Consent Management & Sensitive Audit */}
      {activeTab === 'pdpa_compliance' &&
        ['admin', 'super_admin'].includes(currentRole) && (
          <div className="animate-in fade-in duration-200">
            <PdpaCompliancePanel
              schoolId={activeSchool.id}
              students={students}
              currentUser={currentUser}
              currentRole={currentRole}
              lang={lang}
            />
          </div>
        )}

      {/* TAB 9: SaaS Leveled Packages, AI Access Control & Audit Log */}
      {activeTab === 'saas_audit' &&
        ['admin', 'super_admin'].includes(currentRole) && (() => {
          const allLogs = getAuditLogs(activeSchool.id);
          const filteredLogs = auditFilter === 'all' ? allLogs : allLogs.filter(l => l.actionType === auditFilter);
          return (
            <div className="space-y-4 animate-in fade-in duration-200">
              <SchoolPackagesAndAiPanel
                activeSchool={activeSchool}
                currentRole={currentRole}
                currentUser={currentUser}
                lang={lang}
                flags={localFlags}
                promotions={promotions}
                onUpdateFlags={(next) => {
                  setLocalFlags(next);
                  onUpdateFeatureFlags?.(next);
                }}
              />

              <div className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--color-text-title)]">
                      ประวัติการเปลี่ยนแปลงข้อมูลสำคัญ (Audit Log · {filteredLogs.length})
                    </h3>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      บันทึกอัตโนมัติเมื่อมีการแก้คะแนน อนุมัติสลิป เปลี่ยน{orgTerms.termSemesterLabel} หรือลบ{orgTerms.course}
                    </p>
                  </div>
                  <select
                    value={auditFilter}
                    onChange={(e) => setAuditFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
                  >
                    <option value="all">ทุกประเภทเหตุการณ์ ({allLogs.length})</option>
                    <option value="grade_update">แก้ไขคะแนน/ผลประเมิน</option>
                    <option value="academic_period_update">เปลี่ยน{orgTerms.termYearLabel}/{orgTerms.termSemesterLabel}</option>
                    <option value="invoice_slip_approved">อนุมัติสลิปการเงิน</option>
                    <option value="invoice_slip_rejected">ปฏิเสธสลิปการเงิน</option>
                    <option value="feature_flags_update">ตั้งค่าโมดูล{orgTerms.orgUnit}</option>
                    <option value="selfie_photo_cleanup">ลบรูปเซลฟี่เช็คชื่อ</option>
                    <option value="quiz_grade_sync">ส่ง Quiz เข้าสมุดคะแนน</option>
                    <option value="sensitive_data_view">เปิดดูข้อมูลอ่อนไหว (PDPA)</option>
                    <option value="sensitive_data_export">ส่งออกข้อมูลอ่อนไหว{isSchoolOrg ? ' / สพฐ.' : ''}</option>
                    <option value="pdpa_consent_updated">อัปเดตความยินยอม PDPA</option>
                    <option value="auto_backup_run">รัน Cloud Snapshot</option>
                    <option value="auto_backup_policy_update">ตั้งค่าสำรองอัตโนมัติ (Cloud)</option>
                  </select>
                </div>

                {filteredLogs.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[var(--color-text-muted)]">
                    ยังไม่มีรายการ Audit Log ในหมวดที่เลือก (เมื่อมีการแก้ไขข้อมูลสำคัญ ระบบจะบันทึกที่นี่ทันที)
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table-comfortable w-full text-left text-xs">
                      <thead className="bg-[var(--color-card-subtle)] border-y border-[var(--color-border)] text-[var(--color-text-body)]">
                        <tr>
                          <th className="py-2 px-3">เวลา</th>
                          <th className="py-2 px-3">ผู้ดำเนินการ</th>
                          <th className="py-2 px-3">ประเภท</th>
                          <th className="py-2 px-3">เป้าหมาย</th>
                          <th className="py-2 px-3">รายละเอียด</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--color-border)]">
                        {filteredLogs.slice(0, 30).map((log) => (
                          <tr key={log.id} className="hover:bg-[var(--color-card-subtle)]">
                            <td className="py-2 px-3 font-mono text-[11px] text-[var(--color-text-muted)] whitespace-nowrap">
                              {new Date(log.timestamp).toLocaleString('th-TH')}
                            </td>
                            <td className="py-2 px-3 font-semibold text-[var(--color-text-title)]">
                              {log.actorName} <span className="text-[10px] text-[var(--color-text-muted)]">({log.actorRole})</span>
                            </td>
                            <td className="py-2 px-3">
                              <span className="px-2 py-0.5 rounded bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-mono text-[10px]">
                                {log.actionType}
                              </span>
                            </td>
                            <td className="py-2 px-3 font-medium text-[var(--color-text-title)]">{log.targetLabel}</td>
                            <td className="py-2 px-3 text-[var(--color-text-body)]">{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
      </div>

      <ConfirmActionModal
        isOpen={showBulkCreateConfirm}
        title={
          bulkTargetStudentIds && bulkTargetStudentIds.length > 0
            ? `ยืนยันสร้างบัญชี${orgTerms.member}ตามรายการที่เลือก`
            : `ยืนยันสร้างบัญชี${orgTerms.member}ที่ยังไม่มีทั้งหมด`
        }
        description={`ระบบจะสร้างบัญชีให้กับ${orgTerms.member}ที่ยังไม่มีบัญชี จำนวน ${
          bulkTargetStudentIds && bulkTargetStudentIds.length > 0
            ? bulkTargetStudentIds.length
            : activeStudentsWithoutAccounts.length
        } คน โดยไม่สร้างซ้ำให้บัญชีที่มีอยู่แล้ว`}
        detailNote={
          inlinePasswordType === 'birthdate'
            ? `รหัสผ่านเริ่มต้นที่เลือกไว้: วันเดือนปีเกิด พ.ศ. 8 หลัก (ววดดปปปป) และบังคับให้${orgTerms.member}เปลี่ยนรหัสใหม่เมื่อเข้าสู่ระบบครั้งแรก`
            : inlineShortIdPrefix
              ? `รหัสผ่านเริ่มต้นที่เลือกไว้: คำนำหน้า "${inlineShortIdPrefix}" + ${orgTerms.memberIdLabel} (สำหรับรหัสสั้นกว่า 6 ตัว) และบังคับเปลี่ยนรหัสใหม่เมื่อเข้าครั้งแรก`
              : `ระบบจะตั้งรหัสผ่านเริ่มต้นเป็น${orgTerms.memberIdLabel}ของแต่ละคน และบังคับให้เปลี่ยนเป็นรหัสผ่านส่วนตัวทันทีเมื่อเข้าสู่ระบบครั้งแรก`
        }
        confirmLabel={
          bulkTargetStudentIds && bulkTargetStudentIds.length > 0
            ? `สร้างบัญชีที่เลือก (${bulkTargetStudentIds.length})`
            : `สร้างบัญชีทั้งหมด (${activeStudentsWithoutAccounts.length})`
        }
        cancelLabel="ยกเลิก"
        tone="primary"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) {
            setShowBulkCreateConfirm(false);
            setBulkTargetStudentIds(null);
          }
        }}
        onConfirm={handleCreateMissingStudentLoginAccounts}
      />
      <ConfirmActionModal
        isOpen={Boolean(pendingStudentAccountConfirm)}
        title={`ยืนยันยกเลิก/ลบคำขอลงทะเบียน${orgTerms.member}`}
        description={`ต้องการยกเลิกและลบบัญชีลงทะเบียนของ "${pendingStudentAccountConfirm?.full_name_th || pendingStudentAccountConfirm?.full_name_en || pendingStudentAccountConfirm?.email || ''}" ออกจาก${orgTerms.orgUnit}หรือไม่?`}
        detailNote={`ระบบจะลบโปรไฟล์บัญชี${orgTerms.member}ใน${orgTerms.orgUnit}นี้ออกจากฐานข้อมูล และล้างข้อมูลการผูกบัญชีที่เกี่ยวข้อง`}
        confirmLabel="ยืนยันยกเลิก/ลบคำขอ"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) setPendingStudentAccountConfirm(null);
        }}
        onConfirm={handleConfirmDeleteStudentAccount}
      />
      <ConfirmActionModal
        isOpen={Boolean(pendingPasswordReset)}
        title={`ยืนยันรีเซ็ตรหัสผ่านเป็น${orgTerms.memberIdLabel}`}
        description={`ต้องการรีเซ็ตรหัสผ่านของ "${pendingPasswordReset?.full_name_th || pendingPasswordReset?.full_name_en || pendingPasswordReset?.email || ''}" กลับเป็น${orgTerms.memberIdLabel}หรือไม่? รหัสผ่านเดิมจะใช้เข้าสู่ระบบไม่ได้อีก`}
        detailNote={`หลังรีเซ็ตแล้ว ${orgTerms.member}สามารถเข้าสู่ระบบด้วย${orgTerms.memberIdLabel} และระบบจะบังคับให้ตั้งรหัสผ่านใหม่ส่วนตัวอย่างน้อย 8 ตัวอักษรทันที`}
        confirmLabel="ยืนยันรีเซ็ตรหัสผ่าน"
        cancelLabel="ยกเลิก"
        tone="primary"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) setPendingPasswordReset(null);
        }}
        onConfirm={handleConfirmPasswordReset}
      />
      <ConfirmActionModal
        isOpen={showBulkCreateParentsConfirm}
        title={
          bulkTargetParentStudentIds && bulkTargetParentStudentIds.length > 0
            ? `ยืนยันสร้างบัญชี${orgTerms.guardian}ตามรายการที่เลือก`
            : `ยืนยันสร้างบัญชี${orgTerms.guardian}ทั้งหมด (ไม่ต้องใช้อีเมล)`
        }
        description={`ระบบจะสร้างบัญชี${orgTerms.guardian}ให้${orgTerms.member}ที่ยังไม่มีบัญชี${orgTerms.guardian} จำนวน ${
          bulkTargetParentStudentIds && bulkTargetParentStudentIds.length > 0
            ? bulkTargetParentStudentIds.length
            : activeStudentsWithoutParentAccounts.length
        } ราย (หากมีเบอร์โทรเดียวกันจะเชื่อมเข้าบัญชีเดียวกันอัตโนมัติ)`}
        detailNote={`${orgTerms.guardian}สามารถเข้าสู่ระบบที่จุดเดียวกับ${orgTerms.member} โดยเลือก${orgTerms.orgCodeLabel}แล้วสลับเป็นโหมด${orgTerms.roleLabels.parent} ใช้เบอร์โทรศัพท์หรือ${orgTerms.memberIdLabel} พร้อมเปลี่ยนรหัสผ่านเมื่อเข้าครั้งแรก`}
        confirmLabel={
          bulkTargetParentStudentIds && bulkTargetParentStudentIds.length > 0
            ? `สร้างบัญชี${orgTerms.guardian} (${bulkTargetParentStudentIds.length})`
            : `สร้างทั้งหมด (${activeStudentsWithoutParentAccounts.length})`
        }
        cancelLabel="ยกเลิก"
        tone="primary"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) {
            setShowBulkCreateParentsConfirm(false);
            setBulkTargetParentStudentIds(null);
          }
        }}
        onConfirm={handleCreateMissingParentLoginAccounts}
      />
      <ConfirmActionModal
        isOpen={Boolean(pendingParentAccountDelete)}
        title={`ยืนยันลบบัญชี${orgTerms.guardian}`}
        description={`ต้องการลบบัญชี${orgTerms.guardian} "${pendingParentAccountDelete?.full_name_th || pendingParentAccountDelete?.full_name_en || pendingParentAccountDelete?.phone || ''}" ออกจาก${orgTerms.orgUnit}หรือไม่?`}
        detailNote={`ระบบจะลบบัญชี${orgTerms.guardian}และสิทธิ์เชื่อมโยงออก ข้อมูลทะเบียน${orgTerms.member}ยังคงอยู่ตามเดิม`}
        confirmLabel="ยืนยันลบบัญชี"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) setPendingParentAccountDelete(null);
        }}
        onConfirm={handleConfirmDeleteParentAccount}
      />
      <ConfirmActionModal
        isOpen={Boolean(pendingParentPasswordReset)}
        title={`ยืนยันรีเซ็ตรหัสผ่านเริ่มต้น${orgTerms.guardian}`}
        description={`ต้องการรีเซ็ตรหัสผ่านของ "${pendingParentPasswordReset?.full_name_th || pendingParentPasswordReset?.full_name_en || pendingParentPasswordReset?.phone || ''}" กลับเป็นรหัสผ่านเริ่มต้นหรือไม่?`}
        detailNote={`หลังรีเซ็ต ${orgTerms.guardian}ใช้เบอร์โทรศัพท์ (หรือ${orgTerms.memberIdLabel}) เป็นรหัสผ่านเริ่มต้น และระบบจะให้ตั้งรหัสผ่านใหม่เมื่อเข้าครั้งแรก`}
        confirmLabel="ยืนยันรีเซ็ตรหัสผ่าน"
        cancelLabel="ยกเลิก"
        tone="primary"
        isBusy={studentAccountSaving}
        onCancel={() => {
          if (!studentAccountSaving) setPendingParentPasswordReset(null);
        }}
        onConfirm={handleConfirmParentPasswordReset}
      />
    </div>
  );
};
