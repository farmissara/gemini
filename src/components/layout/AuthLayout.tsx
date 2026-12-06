import React, { useEffect, useRef, useState } from 'react';
import { AppLanguage, OrganizationType, School, ThemePalette } from '../../types';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Eye,
  EyeOff,
  Fingerprint,
  Film,
  Globe,
  GraduationCap,
  Info,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  Moon,
  MoreHorizontal,
  Play,
  School as SchoolIcon,
  Send,
  ShieldCheck,
  Sun,
  Users,
  X,
} from 'lucide-react';
import {
  acceptStaffParentInvitation,
  authenticateWithSupabase,
  completeFirstStudentPasswordChange,
  fetchSchoolLoginPortalInfo,
  fetchStaffParentInvitationPublic,
  getAuthSiteOriginSync,
  isLocalAuthOrigin,
  registerSchoolWithSupabase,
  requestPasswordReset,
  resendSignupConfirmation,
  resolveAuthSiteOrigin,
  restoreSupabaseSession,
  signOutFromSupabase,
  updatePassword,
  type AuthContext,
  type SchoolLoginPortalInfo,
  type StaffParentInvitationPublicInfo,
} from '../../lib/authDb';
import {
  getPrimaryDevicePasskey,
  getWebAuthnSupportInfo,
  verifyBiometricPasskey,
  type EnrolledBiometricPasskey,
  type WebAuthnSupportInfo,
} from '../../lib/webAuthn';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { PWAInstallButton } from '../PWAInstallButton';
import { BaanPakKruLogo } from '../common/BaanPakKruLogo';
import { FutureIconBadge, FutureNavIcon } from '../common/FutureIcon';
import { BaseModal } from '../common/BaseModal';
import { THAI_PROVINCES } from '../../data/thaiProvinces';
import {
  type BrandKey,
  getOrgTerms,
  getRoleDetailMeta,
  ORGANIZATION_TYPE_META,
  resolveBrandIdentity,
  VALID_ORGANIZATION_TYPES,
} from '../../lib/orgTerminology';
import heroClassroomImage from '../../assets/images/hero_classroom_teacher_students_1793958712620.jpg';
import heroCorporateImage from '../../assets/images/hero_corporate_office_1796382281541.jpg';
import heroGovernmentImage from '../../assets/images/hero_government_civic_1796382286219.jpg';
import heroTrainingImage from '../../assets/images/hero_training_workshop_1796382282301.jpg';
import {
  getModuleVideoCatalog,
  type ModuleShowcaseCategory,
} from '../../data/moduleVideoCatalog';
import { ModuleVideoShowcase } from './ModuleVideoShowcase';

const SHOWCASE_TOPIC_LABELS: Record<
  OrganizationType,
  Record<ModuleShowcaseCategory, { th: string; en: string }>
> = {
  school: {
    payroll_eval: { th: 'สมุดคะแนน ปพ.5', en: 'Gradebook' },
    attendance: { th: 'เช็คชื่อ & Kiosk', en: 'Attendance' },
    learning_lms: { th: 'LMS & คลังข้อสอบ', en: 'LMS & Exams' },
    operations_finance: { th: 'ค่าเทอม & HR ครู', en: 'Finance & HR' },
  },
  company: {
    attendance: { th: 'ลงเวลา & OT', en: 'Time & OT' },
    payroll_eval: { th: 'HR & เงินเดือน', en: 'HR Payroll' },
    learning_lms: { th: 'อบรม & พัฒนางาน', en: 'Training' },
    operations_finance: { th: 'สวัสดิการ & เบิกจ่าย', en: 'Benefits' },
  },
  government: {
    attendance: { th: 'ลงเวลา & เวร', en: 'Duty & Leave' },
    payroll_eval: { th: 'กบข. & กำลังคน', en: 'Civil HR' },
    learning_lms: { th: 'พัฒนาบุคลากร', en: 'Training' },
    operations_finance: { th: 'สารบรรณ & พัสดุ', en: 'Registry' },
  },
  training_center: {
    attendance: { th: 'หลักสูตร & เช็คชื่อ', en: 'Cohorts' },
    learning_lms: { th: 'LMS & เกียรติบัตร', en: 'LMS & Certs' },
    operations_finance: { th: 'ค่าอบรม & ใบเสร็จ', en: 'Billing' },
    payroll_eval: { th: 'ค่าสอนวิทยากร', en: 'Instructors' },
  },
};

const ORG_SHOWCASE_MEDIA: Record<
  OrganizationType,
  {
    image: string;
    eyebrowTh: string;
    eyebrowEn: string;
    headlineTh: string;
    headlineEn: string;
    bodyTh: string;
    bodyEn: string;
    captionTh: string;
    captionEn: string;
    badgeTh: string;
    badgeEn: string;
  }
> = {
  school: {
    image: heroClassroomImage,
    eyebrowTh: 'บ้านพักครู · สถานศึกษา',
    eyebrowEn: 'BaanPakKru · Schools',
    headlineTh: 'จัดการโรงเรียนครบในที่เดียว',
    headlineEn: 'School work in one calm workspace',
    bodyTh: 'งานวิชาการ ปพ.5 เช็คชื่อ QR·GPS และดูแลผู้เรียน',
    bodyEn: 'Gradebook, QR·GPS attendance, and student care.',
    captionTh: 'แยกข้อมูลรายโรงเรียน (PDPA)',
    captionEn: 'School-isolated privacy (PDPA)',
    badgeTh: 'วิชาการ · ปพ.5',
    badgeEn: 'Academics',
  },
  company: {
    image: heroCorporateImage,
    eyebrowTh: 'OrgVerse · องค์กรเอกชน',
    eyebrowEn: 'OrgVerse · Enterprises',
    headlineTh: 'HR เงินเดือน กะงาน และ OT ครบวงจร',
    headlineEn: 'Shifts, OT, payroll, and KPI bonuses unified',
    bodyTh: 'ลงเวลา อนุมัติใบลา เงินเดือน กองทุน และประเมิน KPI',
    bodyEn: 'Timekeeping, payroll, statutory funds, and KPI cycles.',
    captionTh: 'แยกข้อมูลรายองค์กร (PDPA)',
    captionEn: 'Tenant-isolated privacy (PDPA)',
    badgeTh: 'HR · OT · Payroll',
    badgeEn: 'HR · Payroll',
  },
  government: {
    image: heroGovernmentImage,
    eyebrowTh: 'OrgVerse · หน่วยงานรัฐ & อปท.',
    eyebrowEn: 'OrgVerse · Public Sector',
    headlineTh: 'บริหารกำลังคนและงานราชการโปร่งใส',
    headlineEn: 'Workforce, duty rosters, and agency records',
    bodyTh: 'ลงเวลาปฏิบัติราชการ เวร ใบลา กบข. และสารบรรณ',
    bodyEn: 'Timekeeping, duty leave, pension funds, and archives.',
    captionTh: 'แยกข้อมูลรายหน่วยงาน (PDPA)',
    captionEn: 'Agency-isolated privacy (PDPA)',
    badgeTh: 'ราชการ · กบข.',
    badgeEn: 'Public HR',
  },
  training_center: {
    image: heroTrainingImage,
    eyebrowTh: 'OrgVerse · สถาบันอบรม',
    eyebrowEn: 'OrgVerse · Training Centers',
    headlineTh: 'บริหารหลักสูตร วิทยากร และวุฒิบัตร',
    headlineEn: 'Cohorts, instructors, and verified certificates',
    bodyTh: 'ตารางสอน เช็คชื่อ LMS ข้อสอบ และบิล PromptPay',
    bodyEn: 'Scheduling, check-in, LMS exams, and billing.',
    captionTh: 'แยกข้อมูลรายสถาบัน (PDPA)',
    captionEn: 'Institute-isolated privacy (PDPA)',
    badgeTh: 'หลักสูตร · LMS',
    badgeEn: 'Cohorts & LMS',
  },
};

interface AuthLayoutProps {
  onLogin: (context: AuthContext) => void;
  initialError?: string | null;
  isPasswordRecovery: boolean;
  onPasswordResetComplete: () => void;
  activeSchools?: School[];
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  themePalette?: ThemePalette;
  setThemePalette?: (palette: ThemePalette) => void;
}

function getAuthErrorMessage(
  message: string,
  lang: AppLanguage,
  orgTerms: ReturnType<typeof getOrgTerms>
): string {
  if (/school registration is waiting for approval from a super admin/i.test(message)) {
    return lang === 'th'
      ? `คำขอลงทะเบียน${orgTerms.orgUnit}อยู่ระหว่างรอผู้ดูแลระบบส่วนกลางอนุมัติ`
      : `Your ${orgTerms.orgUnit.toLowerCase()} registration is waiting for Super Admin approval.`;
  }
  if (/account is waiting for approval from your school administrator/i.test(message)) {
    return lang === 'th'
      ? `บัญชีนี้ผ่านการเข้าสู่ระบบแล้ว และกำลังรอ${orgTerms.adminLabel}อนุมัติ`
      : `Your credentials are valid. Your administrator still needs to approve this account.`;
  }
  if (/account is suspended/i.test(message)) {
    return lang === 'th'
      ? `บัญชีนี้ถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแล${orgTerms.orgUnit}`
      : `This account is suspended. Contact your administrator.`;
  }
  if (/error sending confirmation email|could not resend confirmation email|confirmation email|rate limit/i.test(message)) {
    return lang === 'th'
      ? 'คำขอถูกส่งเข้าสู่ระบบแล้ว ผู้ดูแลระบบส่วนกลาง (Super Admin) จะตรวจสอบและเปิดใช้งานให้จากในระบบโดยตรง'
      : 'Your request has been received. A Super Admin will review and activate your account directly in the system.';
  }
  return message;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({
  onLogin,
  initialError,
  isPasswordRecovery,
  onPasswordResetComplete,
  activeSchools,
  lang,
  setLang,
  themePalette = 'light_warm',
  setThemePalette,
}) => {
  // Primary Auth State
  const { isInstalled: isStandaloneApp } = usePWAInstall();
  const [showMobileShowcase, setShowMobileShowcase] = useState(false);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [registerStep, setRegisterStep] = useState<1 | 2>(1);
  const [loginMethod, setLoginMethod] = useState<'email' | 'portal'>('email');
  const [portalCodeInput, setPortalCodeInput] = useState('');
  const [isLookingUpSchool, setIsLookingUpSchool] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fullNameTh, setFullNameTh] = useState('');
  const [fullNameEn, setFullNameEn] = useState('');
  const [schoolNameTh, setSchoolNameTh] = useState('');
  const [schoolNameEn, setSchoolNameEn] = useState('');
  const [preferredBrand, setPreferredBrand] = useState<BrandKey>(
    () => resolveBrandIdentity().brandKey
  );
  const [organizationType, setOrganizationType] = useState<OrganizationType>(() =>
    resolveBrandIdentity().brandKey === 'orgverse' ? 'company' : 'school'
  );
  const [schoolType, setSchoolType] = useState<School['type']>(() =>
    resolveBrandIdentity().brandKey === 'orgverse' ? 'private' : 'public'
  );
  const [province, setProvince] = useState('');
  const [isCustomProvince, setIsCustomProvince] = useState(false);
  const [phone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Forgot Password Modal
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetStatus, setResetStatus] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordResetError, setPasswordResetError] = useState<string | null>(null);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordResetComplete, setPasswordResetComplete] = useState(false);
  const [mustChangePasswordContext, setMustChangePasswordContext] = useState<AuthContext | null>(null);
  const [temporaryPasswordUsed, setTemporaryPasswordUsed] = useState('');
  const [forcedChangeIdentifier, setForcedChangeIdentifier] = useState('');
  const [firstPasswordError, setFirstPasswordError] = useState<string | null>(null);
  const [isSettingFirstPassword, setIsSettingFirstPassword] = useState(false);

  // WebAuthn / FaceID / TouchID Quick Auth
  const [primaryPasskey, setPrimaryPasskey] = useState<EnrolledBiometricPasskey | null>(() =>
    getPrimaryDevicePasskey()
  );
  const [webAuthnSupport, setWebAuthnSupport] = useState<WebAuthnSupportInfo | null>(null);
  const [isBiometricLoading, setIsBiometricLoading] = useState(false);

  // Dedicated School Login Portal (from URL query OR explicit school code lookup)
  const [portalSchool, setPortalSchool] = useState<SchoolLoginPortalInfo | null>(null);
  const [isStudentPortalMode, setIsStudentPortalMode] = useState(false);
  const [portalRole, setPortalRole] = useState<'student' | 'parent'>(() => {
    if (typeof window === 'undefined') return 'student';
    return new URLSearchParams(window.location.search).get('loginMode') === 'parent' ? 'parent' : 'student';
  });

  // Staff / Parent Invite Acceptance State (?inviteId=...)
  const [inviteIdParam, setInviteIdParam] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('inviteId')?.trim() || null;
  });
  const [inviteInfo, setInviteInfo] = useState<StaffParentInvitationPublicInfo | null>(null);
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteLoadError, setInviteLoadError] = useState<string | null>(null);
  const [invitePassword, setInvitePassword] = useState('');
  const [inviteConfirmPassword, setInviteConfirmPassword] = useState('');
  const [showInvitePassword, setShowInvitePassword] = useState(false);
  const [inviteAcceptSubmitting, setInviteAcceptSubmitting] = useState(false);
  const [inviteAcceptError, setInviteAcceptError] = useState<string | null>(null);
  const [invitePendingActivationMsg, setInvitePendingActivationMsg] = useState<string | null>(null);
  const [resolvedSiteOrigin, setResolvedSiteOrigin] = useState<string>(() => getAuthSiteOriginSync());
  const [copiedRedirectPattern, setCopiedRedirectPattern] = useState(false);

  useEffect(() => {
    setPrimaryPasskey(getPrimaryDevicePasskey());
    getWebAuthnSupportInfo().then(setWebAuthnSupport).catch(() => {});
    resolveAuthSiteOrigin().then((origin) => {
      if (origin) setResolvedSiteOrigin(origin);
    }).catch(() => {});
  }, []);

  const redirectAllowlistPattern = resolvedSiteOrigin ? `${resolvedSiteOrigin}/**` : '';
  const handleCopyRedirectPattern = () => {
    if (!redirectAllowlistPattern || typeof navigator === 'undefined' || !navigator.clipboard) return;
    navigator.clipboard.writeText(redirectAllowlistPattern).then(() => {
      setCopiedRedirectPattern(true);
      setTimeout(() => setCopiedRedirectPattern(false), 2000);
    }).catch(() => {});
  };

  useEffect(() => {
    if (!inviteIdParam) {
      setInviteInfo(null);
      setInviteLoadError(null);
      return;
    }
    let active = true;
    setInviteLoading(true);
    setInviteLoadError(null);
    fetchStaffParentInvitationPublic(inviteIdParam)
      .then((info) => {
        if (!active) return;
        if (!info) {
          setInviteLoadError(
            lang === 'th'
              ? 'ไม่พบคำเชิญนี้ หรือคำเชิญถูกลบออกจากระบบแล้ว'
              : 'This invitation could not be found or is no longer available.'
          );
          setInviteInfo(null);
        } else {
          setInviteInfo(info);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setInviteLoadError(err instanceof Error ? err.message : 'โหลดข้อมูลคำเชิญไม่สำเร็จ');
      })
      .finally(() => {
        if (active) setInviteLoading(false);
      });
    return () => {
      active = false;
    };
  }, [inviteIdParam, lang]);

  useEffect(() => {
    if (initialError) setError(initialError);
  }, [initialError]);

  const applyResolvedPortalSchool = (info: SchoolLoginPortalInfo, studentMode: boolean) => {
    try {
      const rawLocal = localStorage.getItem(`eduverse_school_login_config_${info.id}`);
      if (rawLocal) {
        const localCfg = JSON.parse(rawLocal) as Partial<School>;
        setPortalSchool({
          ...info,
          studentLoginIdentifierType: localCfg.studentLoginIdentifierType || info.studentLoginIdentifierType,
          studentDefaultPasswordType: localCfg.studentDefaultPasswordType || info.studentDefaultPasswordType,
          studentDefaultPasswordNote: localCfg.studentDefaultPasswordNote || info.studentDefaultPasswordNote,
          studentIdMinLength: localCfg.studentIdMinLength ?? info.studentIdMinLength,
          studentIdMaxLength: localCfg.studentIdMaxLength ?? info.studentIdMaxLength,
          studentIdDigitsOnly: localCfg.studentIdDigitsOnly ?? info.studentIdDigitsOnly,
          studentIdExample: localCfg.studentIdExample || info.studentIdExample,
          studentShortIdPasswordPrefix: localCfg.studentShortIdPasswordPrefix ?? info.studentShortIdPasswordPrefix,
        });
      } else {
        setPortalSchool(info);
      }
    } catch {
      setPortalSchool(info);
    }
    setIsStudentPortalMode(studentMode);
    setLoginMethod('portal');
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const schoolIdParam = params.get('schoolId');
    const schoolCodeParam = params.get('schoolCode');
    const slugParam = params.get('school');
    const loginModeParam = params.get('loginMode');
    const studentMode = loginModeParam === 'student' || loginModeParam === 'parent';
    if (loginModeParam === 'parent') {
      setPortalRole('parent');
    } else if (loginModeParam === 'student') {
      setPortalRole('student');
    }

    if (!schoolIdParam && !schoolCodeParam && !slugParam) {
      setPortalSchool(null);
      return;
    }

    let active = true;
    fetchSchoolLoginPortalInfo({
      schoolId: schoolIdParam,
      schoolCode: schoolCodeParam,
      slug: slugParam,
    })
      .then((info) => {
        if (!active) return;
        if (info) {
          applyResolvedPortalSchool(info, studentMode);
          return;
        }
        if (activeSchools && activeSchools.length > 0) {
          const match = activeSchools.find(
            (s) =>
              (schoolIdParam && s.id === schoolIdParam) ||
              (schoolCodeParam && s.code.toLowerCase() === schoolCodeParam.toLowerCase()) ||
              (slugParam &&
                (s.slug.toLowerCase() === slugParam.toLowerCase() ||
                  s.customLoginSlug?.toLowerCase() === slugParam.toLowerCase()))
          );
          if (match) {
            applyResolvedPortalSchool(
              {
                id: match.id,
                code: match.code,
                nameTh: match.nameTh,
                nameEn: match.nameEn,
                slug: match.slug,
                organizationType: match.organizationType,
                logoUrl: match.logoUrl,
                primaryColor: match.primaryColor,
                studentLoginIdentifierType: match.studentLoginIdentifierType || 'both',
                customLoginSlug: match.customLoginSlug,
                studentDefaultPasswordType: match.studentDefaultPasswordType || 'student_id',
                studentDefaultPasswordNote: match.studentDefaultPasswordNote,
                studentIdMinLength: match.studentIdMinLength,
                studentIdMaxLength: match.studentIdMaxLength,
                studentIdDigitsOnly: match.studentIdDigitsOnly,
                studentIdExample: match.studentIdExample,
                studentShortIdPasswordPrefix: match.studentShortIdPasswordPrefix,
              },
              studentMode
            );
          }
        }
      })
      .catch(() => {
        // Silent fallback if URL portal lookup fails
      });

    return () => {
      active = false;
    };
  }, [activeSchools]);

  const identifierMode = portalSchool?.studentLoginIdentifierType || 'both';
  const isParentPortal = mode === 'login' && Boolean(portalSchool) && loginMethod === 'portal' && portalRole === 'parent';
  const allowStudentIdInput =
    mode === 'login' &&
    Boolean(portalSchool) &&
    (isParentPortal || loginMethod === 'portal' || isStudentPortalMode || identifierMode !== 'email_only');

  const handleClearPortalSchool = () => {
    setPortalSchool(null);
    setIsStudentPortalMode(false);
    setPortalCodeInput('');
    setLoginMethod('email');
    if (typeof window !== 'undefined') {
      const currentParams = new URLSearchParams(window.location.search);
      const preserved = new URLSearchParams();
      for (const key of ['source', 'app', 'standalone'] as const) {
        const val = currentParams.get(key);
        if (val) preserved.set(key, val);
      }
      const nextQuery = preserved.toString();
      const cleanUrl = `${window.location.pathname}${nextQuery ? `?${nextQuery}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  };

  const handleLookupSchoolCode = async () => {
    const code = portalCodeInput.trim();
    if (!code) {
      setError(
        lang === 'th'
          ? `กรุณากรอก${orgTerms.orgCodeLabel} (เช่น BP-001)`
          : `Please enter your ${orgTerms.orgCodeLabel.toLowerCase()} (e.g. BP-001).`
      );
      return;
    }
    setError(null);
    setNotice(null);
    setIsLookingUpSchool(true);
    try {
      let info = await fetchSchoolLoginPortalInfo({ schoolCode: code, slug: code });
      if (!info && activeSchools && activeSchools.length > 0) {
        const match = activeSchools.find(
          (s) =>
            s.code.toLowerCase() === code.toLowerCase() ||
            s.slug.toLowerCase() === code.toLowerCase() ||
            s.customLoginSlug?.toLowerCase() === code.toLowerCase()
        );
        if (match) {
          info = {
            id: match.id,
            code: match.code,
            nameTh: match.nameTh,
            nameEn: match.nameEn,
            slug: match.slug,
            organizationType: match.organizationType,
            logoUrl: match.logoUrl,
            primaryColor: match.primaryColor,
            studentLoginIdentifierType: match.studentLoginIdentifierType || 'both',
            customLoginSlug: match.customLoginSlug,
            studentDefaultPasswordType: match.studentDefaultPasswordType || 'student_id',
            studentDefaultPasswordNote: match.studentDefaultPasswordNote,
            studentIdMinLength: match.studentIdMinLength,
            studentIdMaxLength: match.studentIdMaxLength,
            studentIdDigitsOnly: match.studentIdDigitsOnly,
            studentIdExample: match.studentIdExample,
            studentShortIdPasswordPrefix: match.studentShortIdPasswordPrefix,
          };
        }
      }
      if (!info) {
        setError(
          lang === 'th'
            ? `ไม่พบ${orgTerms.orgUnit}ที่ใช้รหัส "${code}" โปรดตรวจสอบรหัสกับผู้ดูแลระบบ`
            : `No active organization matched code "${code}". Check the code with your administrator.`
        );
        return;
      }
      applyResolvedPortalSchool(info, true);
      const portalTerms = getOrgTerms(info.organizationType || activeContextOrgType, lang);
      setNotice(
        lang === 'th'
          ? `เชื่อมต่อพอร์ทัล ${info.nameTh} แล้ว — เลือกเข้าสู่ระบบสำหรับ "${portalTerms.member}" หรือ "${portalTerms.guardian}" ได้เลย`
          : `Connected to ${info.nameEn || info.nameTh} — choose ${portalTerms.member} or ${portalTerms.guardian} below to sign in.`
      );
      window.setTimeout(() => emailInputRef.current?.focus(), 80);
    } catch (lookupError: unknown) {
      setError(lookupError instanceof Error ? lookupError.message : String(lookupError));
    } finally {
      setIsLookingUpSchool(false);
    }
  };

  const handleSelectOrganizationType = (nextType: OrganizationType) => {
    setOrganizationType(nextType);
    setSchoolType(ORGANIZATION_TYPE_META[nextType].defaultSchoolType);
    setPreferredBrand(nextType === 'school' ? 'baanpakkru' : 'orgverse');
  };

  const handleSelectMarketBrand = (brand: BrandKey) => {
    setPreferredBrand(brand);
    if (brand === 'baanpakkru') {
      setOrganizationType('school');
      setSchoolType('public');
    } else if (organizationType === 'school') {
      setOrganizationType('company');
      setSchoolType('private');
    }
  };

  const activeContextOrgType: OrganizationType = portalSchool?.organizationType
    ? portalSchool.organizationType
    : mode === 'register'
      ? organizationType
      : preferredBrand === 'orgverse'
        ? (organizationType === 'school' ? 'company' : organizationType)
        : 'school';

  const effectiveBrand = resolveBrandIdentity({
    organizationType: portalSchool?.organizationType || (mode === 'register' ? organizationType : undefined),
    preferredBrand,
  });

  const orgTerms = getOrgTerms(activeContextOrgType, lang);
  const inviteOrgType = inviteInfo
    ? activeSchools?.find((s) => s.id === inviteInfo.schoolId)?.organizationType
    : undefined;
  const inviteTerms = getOrgTerms(inviteOrgType || activeContextOrgType, lang);
  const firstPasswordTerms = getOrgTerms(
    mustChangePasswordContext?.school?.organizationType || activeContextOrgType,
    lang
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title =
      lang === 'th'
        ? `${effectiveBrand.brandNameTh} — ${effectiveBrand.subtitleTh}`
        : `${effectiveBrand.brandNameEn} — ${effectiveBrand.subtitleEn}`;
  }, [effectiveBrand, lang]);

  const handleNextRegisterStep = () => {
    setError(null);
    if (!schoolNameTh.trim() || !province.trim()) {
      setError(
        lang === 'th'
          ? isCustomProvince
            ? `กรุณากรอก${orgTerms.orgNameLabel} และระบุประเทศหรือเมืองที่ตั้งก่อนดำเนินการต่อ`
            : `กรุณากรอก${orgTerms.orgNameLabel} และเลือกจังหวัดที่ตั้งก่อนดำเนินการต่อ`
          : isCustomProvince
            ? `Please enter the ${orgTerms.orgUnit} Thai name and specify the country or city before continuing.`
            : `Please enter the ${orgTerms.orgUnit} Thai name and select a province before continuing.`
      );
      return;
    }
    setRegisterStep(2);
  };

  const continueWithAuthenticatedContext = (context: AuthContext) => {
    if (context.user.mustChangePassword) {
      setMustChangePasswordContext(context);
      setTemporaryPasswordUsed(password);
      setForcedChangeIdentifier(email.trim());
      setPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setFirstPasswordError(null);
      return;
    }
    onLogin(context);
  };

  const handleSetFirstStudentPassword = async (event: React.FormEvent) => {
    event.preventDefault();
    setFirstPasswordError(null);
    const trimmedNewPassword = newPassword.trim();
    if (trimmedNewPassword.length < 8) {
      setFirstPasswordError(lang === 'th' ? 'รหัสผ่านใหม่ต้องมีอย่างน้อย 8 ตัวอักษร' : 'Use at least 8 characters.');
      return;
    }
    if (
      (temporaryPasswordUsed && trimmedNewPassword === temporaryPasswordUsed.trim()) ||
      (forcedChangeIdentifier && trimmedNewPassword.toLowerCase() === forcedChangeIdentifier.toLowerCase())
    ) {
      setFirstPasswordError(
        lang === 'th'
          ? `กรุณาตั้งรหัสผ่านใหม่ที่ไม่ซ้ำกับ${firstPasswordTerms.memberIdLabel}หรือรหัสผ่านเริ่มต้น`
          : `Choose a personal password different from your ${firstPasswordTerms.memberIdLabel} and initial password.`
      );
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setFirstPasswordError(lang === 'th' ? 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' : 'The passwords do not match.');
      return;
    }

    setIsSettingFirstPassword(true);
    try {
      const context = await completeFirstStudentPasswordChange(newPassword);
      setMustChangePasswordContext(null);
      setTemporaryPasswordUsed('');
      setForcedChangeIdentifier('');
      setNewPassword('');
      setConfirmNewPassword('');
      onLogin(context);
    } catch (requestError) {
      setFirstPasswordError(requestError instanceof Error ? requestError.message : String(requestError));
    } finally {
      setIsSettingFirstPassword(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (mode === 'register' && registerStep === 1) {
      handleNextRegisterStep();
      return;
    }

    setError(null);
    setNotice(null);
    setIsLoading(true);

    try {
      if (mode === 'login') {
        if (!email.trim()) {
          throw new Error(
            isParentPortal
              ? lang === 'th'
                ? `กรุณากรอกเบอร์โทร${orgTerms.guardian} ${orgTerms.memberIdLabel} หรืออีเมล`
                : `Please enter your contact phone, ${orgTerms.memberIdLabel}, or email`
              : allowStudentIdInput
                ? lang === 'th'
                  ? `กรุณากรอก${orgTerms.memberIdLabel}หรืออีเมล`
                  : `Please enter your ${orgTerms.memberIdLabel} or email`
                : lang === 'th'
                  ? 'กรุณากรอกอีเมล'
                  : 'Please enter your email'
          );
        }
        continueWithAuthenticatedContext(
          await authenticateWithSupabase(
            email,
            password,
            portalSchool?.id,
            loginMethod === 'portal' ? portalRole : 'student'
          )
        );
        return;
      }

      await registerSchoolWithSupabase({
        email,
        password,
        fullNameTh,
        fullNameEn,
        phone,
        schoolNameTh,
        schoolNameEn,
        schoolType,
        organizationType,
        province,
      });
      setNotice(
        lang === 'th'
          ? `ส่งคำขอลงทะเบียน${orgTerms.orgUnit}แล้ว โปรดตรวจสอบอีเมลและรอการอนุมัติจากผู้ดูแลระบบ`
          : `${orgTerms.orgUnit} registration submitted. Check your email and wait for administrator approval.`
      );
      setMode('login');
      setRegisterStep(1);
    } catch (submitError: unknown) {
      const message = submitError instanceof Error ? submitError.message : String(submitError);
      if (/confirmation email|rate limit/i.test(message)) {
        setNotice(
          lang === 'th'
            ? 'ลงทะเบียนเรียบร้อยแล้ว! ข้อมูลส่งเข้าสู่ระบบแล้ว ผู้ดูแลระบบส่วนกลาง (Super Admin) จะตรวจสอบและอนุมัติเปิดใช้งานจากในระบบโดยตรง'
            : 'Registration received! A Super Admin will approve and activate your account directly in the system.'
        );
        setError(null);
        setMode('login');
        setRegisterStep(1);
        return;
      }
      setError(
        mode === 'login' && message.toLowerCase().includes('invalid login credentials')
          ? lang === 'th'
            ? isParentPortal
              ? `เข้าสู่ระบบ${orgTerms.guardian}ไม่สำเร็จ กรุณาตรวจสอบเบอร์โทรศัพท์/${orgTerms.memberIdLabel} และรหัสผ่าน หรือแจ้งผู้ดูแลสร้างบัญชีให้ในระบบ`
              : `เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมล/${orgTerms.memberIdLabel}และรหัสผ่าน หรือยืนยันว่าบัญชีถูกสร้างในระบบนี้แล้ว`
            : isParentPortal
              ? `${orgTerms.guardian} sign-in failed. Check your phone number/${orgTerms.memberIdLabel} and password, or contact your administrator.`
              : `Sign-in failed. Check your email/${orgTerms.memberIdLabel} and password, or confirm that this account was created in this system.`
          : getAuthErrorMessage(message, lang, orgTerms)
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleBiometricSignIn = async () => {
    if (!primaryPasskey) return;
    setError(null);
    setNotice(null);
    setIsBiometricLoading(true);
    try {
      const { passkey } = await verifyBiometricPasskey({ credentialId: primaryPasskey.credentialId });
      setPrimaryPasskey(passkey);
      const restored = await restoreSupabaseSession().catch(() => null);
      if (restored) {
        continueWithAuthenticatedContext(restored);
        return;
      }
      setEmail('');
      setNotice(
        lang === 'th'
          ? `ยืนยัน ${passkey.deviceLabel} สำเร็จ — กรอกอีเมลบัญชีและรหัสผ่านเพื่อออกเซสชันใหม่`
          : `Verified ${passkey.deviceLabel}. Enter your account email and password to issue a fresh session.`
      );
      window.setTimeout(() => passwordInputRef.current?.focus(), 100);
    } catch (bioErr) {
      setError(bioErr instanceof Error ? bioErr.message : String(bioErr));
    } finally {
      setIsBiometricLoading(false);
    }
  };

  const handleResendConfirmation = async () => {
    if (!email.trim() || !email.includes('@')) {
      setError(
        lang === 'th'
          ? 'กรุณากรอกอีเมลบัญชีก่อนส่งคำขออนุมัติเปิดใช้งาน'
          : 'Please enter a valid account email first.'
      );
      return;
    }
    setError(null);
    setIsLoading(true);
    try {
      await resendSignupConfirmation(email);
      setNotice(
        lang === 'th'
          ? 'ส่งคำขออนุมัติเปิดใช้งานไปยังผู้ดูแลระบบส่วนกลางเรียบร้อยแล้ว'
          : 'Activation request submitted to the system administrator.'
      );
    } catch (requestError: unknown) {
      setError(getAuthErrorMessage(requestError instanceof Error ? requestError.message : String(requestError), lang, orgTerms));
    } finally {
      setIsLoading(false);
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = (resetEmail || email).trim().toLowerCase();
    if (!target) {
      setError(lang === 'th' ? 'กรุณากรอกอีเมลสำหรับขอรีเซ็ตรหัสผ่าน' : 'Please enter your email.');
      return;
    }
    setError(null);
    setIsResetting(true);
    try {
      await requestPasswordReset(target);
      setResetStatus(
        lang === 'th'
          ? `ระบบรับคำขอแล้ว หากมีบัญชีที่ใช้อีเมล ${target} ระบบจะส่งลิงก์รีเซ็ตรหัสผ่านไปยังอีเมลนั้น โปรดตรวจสอบกล่อง Spam/Junk ด้วย`
          : `Request received. If an account uses ${target}, a password reset link will be sent to that address. Check Spam/Junk as well.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
    } finally {
      setIsResetting(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordResetError(null);
    if (newPassword !== confirmNewPassword) {
      setPasswordResetError(lang === 'th' ? 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' : 'The passwords do not match.');
      return;
    }

    setIsUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setPasswordResetComplete(true);
      try {
        await signOutFromSupabase();
      } catch (signOutError: unknown) {
        const detail = signOutError instanceof Error ? ` (${signOutError.message})` : '';
        setPasswordResetError(
          lang === 'th'
            ? `เปลี่ยนรหัสผ่านแล้ว แต่ระบบออกจาก session รีเซ็ตไม่สำเร็จ กรุณากลับเข้าสู่ระบบด้วยรหัสผ่านใหม่${detail}`
            : `Your password was changed, but the recovery session could not be cleared. Please sign in with your new password.${detail}`
        );
      }
    } catch (requestError: unknown) {
      setPasswordResetError(
        requestError instanceof Error ? requestError.message : String(requestError)
      );
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleClearInviteMode = () => {
    setInviteIdParam(null);
    setInviteInfo(null);
    setInviteLoadError(null);
    setInviteAcceptError(null);
    setInvitePendingActivationMsg(null);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      params.delete('inviteId');
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
    }
  };

  const handleAcceptInvitationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteInfo) return;
    setInviteAcceptError(null);
    if (invitePassword.length < 8) {
      setInviteAcceptError(
        lang === 'th' ? 'กรุณาตั้งรหัสผ่านอย่างน้อย 8 ตัวอักษร' : 'Password must be at least 8 characters.'
      );
      return;
    }
    if (invitePassword !== inviteConfirmPassword) {
      setInviteAcceptError(
        lang === 'th' ? 'รหัสผ่านทั้งสองช่องไม่ตรงกัน' : 'The passwords do not match.'
      );
      return;
    }

    setInviteAcceptSubmitting(true);
    try {
      const result = await acceptStaffParentInvitation({
        invitationId: inviteInfo.invitationId,
        email: inviteInfo.invitedEmail,
        password: invitePassword,
        inviteRole: inviteInfo.inviteRole,
      });

      if (result.sessionCreated && result.authContext) {
        handleClearInviteMode();
        onLogin(result.authContext);
        return;
      }

      setInvitePendingActivationMsg(
        lang === 'th'
          ? `สร้างบัญชีสำหรับ ${inviteInfo.invitedEmail} เรียบร้อยแล้ว หากยังเข้าสู่ระบบไม่ได้ทันที กรุณายืนยันอีเมลในกล่องจดหมาย หรือแจ้งผู้ดูแลระบบกดปุ่ม "อนุมัติใช้งาน" ในหน้าทะเบียน${inviteTerms.leaderPlural}`
          : `Account created for ${inviteInfo.invitedEmail}. Check your inbox for verification or ask your administrator to approve activation.`
      );
      setEmail(inviteInfo.invitedEmail);
    } catch (err: unknown) {
      setInviteAcceptError(err instanceof Error ? err.message : String(err));
    } finally {
      setInviteAcceptSubmitting(false);
    }
  };

  const [failedHeroImages, setFailedHeroImages] = useState<Partial<Record<OrganizationType, boolean>>>({});
  const [activeShowcaseTab, setActiveShowcaseTab] = useState<'overview' | ModuleShowcaseCategory>('overview');
  const [isTopicMenuOpen, setIsTopicMenuOpen] = useState(false);
  const [openRoleDetailKey, setOpenRoleDetailKey] = useState<'admin' | 'teacher' | 'student' | 'parent' | null>(null);
  const topicMenuRef = useRef<HTMLDivElement | null>(null);
  const roleStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isTopicMenuOpen && !openRoleDetailKey) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (isTopicMenuOpen && topicMenuRef.current && !topicMenuRef.current.contains(target)) {
        setIsTopicMenuOpen(false);
      }
      if (openRoleDetailKey && roleStripRef.current && !roleStripRef.current.contains(target)) {
        setOpenRoleDetailKey(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsTopicMenuOpen(false);
        setOpenRoleDetailKey(null);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isTopicMenuOpen, openRoleDetailKey]);

  const isLight = !themePalette.includes('dark') && themePalette !== 'sapphire';
  const activeHeroMedia = ORG_SHOWCASE_MEDIA[activeContextOrgType];
  const activeModuleCatalog = getModuleVideoCatalog(activeContextOrgType);
  const heroImageFailed = Boolean(failedHeroImages[activeContextOrgType]);
  const roleCards = (['admin', 'teacher', 'student', 'parent'] as const).map((roleKey) => ({
    roleKey,
    ...getRoleDetailMeta(roleKey, activeContextOrgType, lang),
    signInHint:
      roleKey === 'admin' || roleKey === 'teacher'
        ? lang === 'th'
          ? 'อีเมล'
          : 'Email'
        : orgTerms.orgCodeLabel,
  }));

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-canvas)] text-[var(--color-text-body)] transition-colors duration-200">
      {/* Clean Minimal Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)]/70 bg-[var(--color-card)]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-13 max-w-[78rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a
            href="#portal-auth"
            className="flex items-center gap-2 text-base sm:text-lg font-extrabold tracking-tight text-[var(--color-text-title)] whitespace-nowrap shrink-0"
          >
            <BaanPakKruLogo size={28} brandVariant={effectiveBrand.brandKey} />
            <span className="truncate">{effectiveBrand.brandName}</span>
          </a>

          <div className="flex items-center gap-2 shrink-0">
            {!isStandaloneApp && <PWAInstallButton lang={lang} variant="nav" compactOnMobile />}

            <div className="inline-flex h-8.5 items-center rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] divide-x divide-[var(--color-border)] overflow-hidden">
              <button
                type="button"
                onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
                className="inline-flex h-full items-center gap-1.5 px-2.5 text-xs font-semibold text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer whitespace-nowrap"
                title={lang === 'th' ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย'}
              >
                <Globe className="h-3.5 w-3.5 text-[var(--color-text-muted)] shrink-0" />
                <span>{lang === 'th' ? 'ไทย' : 'EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => setThemePalette?.(isLight ? 'sapphire' : 'light_warm')}
                className="inline-flex h-full w-8.5 items-center justify-center text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer"
                title={lang === 'th' ? 'สลับโหมดสีถนอมสายตา' : 'Toggle Theme'}
                aria-label={lang === 'th' ? 'สลับโหมดสีถนอมสายตา' : 'Toggle theme'}
              >
                {isLight ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      <BaseModal
        isOpen={Boolean(mustChangePasswordContext)}
        onClose={() => {}}
        closeDisabled
        hideHeader
        maxWidthClass="max-w-md"
        heightClass="max-h-[90vh]"
        zIndexClass="z-[70]"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-6 sm:p-8"
      >
        <form onSubmit={handleSetFirstStudentPassword} className="space-y-5">
          <div className="flex items-center gap-3">
            <FutureIconBadge tone="tone-3" size="md" variant="solid">
              <Lock className="h-5 w-5" />
            </FutureIconBadge>
            <div>
              <h2 id="student-first-password-title" className="font-bold text-[var(--color-text-title)]">
                {lang === 'th' ? 'ตั้งรหัสผ่านส่วนตัวก่อนเข้าใช้งานครั้งแรก' : 'Set a personal password for first sign-in'}
              </h2>
              <p className="text-xs text-[var(--color-text-muted)]">
                {mustChangePasswordContext?.user.role === 'parent'
                  ? lang === 'th'
                    ? `ระบบบังคับเปลี่ยนรหัสผ่านเริ่มต้นของ${firstPasswordTerms.guardian} เป็นรหัสผ่านส่วนตัวก่อนใช้งาน`
                    : `You must replace your initial ${firstPasswordTerms.guardian} password before continuing.`
                  : lang === 'th'
                    ? `ระบบบังคับเปลี่ยนรหัสผ่านเริ่มต้น (${firstPasswordTerms.memberIdLabel}) เป็นรหัสผ่านส่วนตัวก่อนใช้งาน`
                    : `You must replace your initial ${firstPasswordTerms.memberIdLabel} password before continuing.`}
              </p>
            </div>
          </div>

          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[13px] leading-relaxed text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
            {mustChangePasswordContext?.user.role === 'parent'
              ? lang === 'th'
                ? `กรุณาตั้งรหัสผ่านใหม่ส่วนตัวอย่างน้อย 8 ตัวอักษร และห้ามใช้เบอร์โทรศัพท์หรือ${firstPasswordTerms.memberIdLabel}ซ้ำเป็นรหัสผ่าน หลังจากบันทึกแล้วให้ใช้รหัสผ่านใหม่นี้ในครั้งถัดไป`
                : `Set a personal password of at least 8 characters. Do not reuse your phone number or ${firstPasswordTerms.memberIdLabel}. Use this new password on future sign-ins.`
              : lang === 'th'
                ? `กรุณาตั้งรหัสผ่านใหม่ส่วนตัวอย่างน้อย 8 ตัวอักษร และห้ามใช้${firstPasswordTerms.memberIdLabel}ซ้ำเป็นรหัสผ่าน หลังจากบันทึกแล้วให้ใช้รหัสผ่านใหม่นี้ในครั้งถัดไป`
                : `Set a personal password of at least 8 characters. Do not reuse your ${firstPasswordTerms.memberIdLabel}. Use this new password on future sign-ins.`}
          </p>

          {firstPasswordError && (
            <p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-[13px] leading-relaxed text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
              {firstPasswordError}
            </p>
          )}

          <label className="block space-y-1.5 text-[13px] font-medium text-[var(--color-text-body)]">
            <span>{lang === 'th' ? 'รหัสผ่านใหม่' : 'New password'}</span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
            />
          </label>

          <label className="block space-y-1.5 text-[13px] font-medium text-[var(--color-text-body)]">
            <span>{lang === 'th' ? 'ยืนยันรหัสผ่านใหม่' : 'Confirm new password'}</span>
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={confirmNewPassword}
              onChange={(event) => setConfirmNewPassword(event.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
            />
          </label>

          <button
            type="submit"
            disabled={isSettingFirstPassword}
            className="w-full btn-action-primary rounded-xl px-4 py-3 text-sm font-bold min-h-12 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSettingFirstPassword
              ? (lang === 'th' ? 'กำลังบันทึก...' : 'Saving...')
              : (lang === 'th' ? 'บันทึกรหัสผ่านและเข้าสู่ระบบ' : 'Save password and continue')}
          </button>
        </form>
      </BaseModal>

      {/* Calm Single-Screen Split Hero & Sign-In Workspace */}
      <main
        id="portal-auth"
        className="editorial-grid-surface relative isolate flex-1 flex items-center"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_50%_at_15%_15%,color-mix(in_srgb,var(--color-primary)_10%,transparent),transparent_70%),radial-gradient(ellipse_50%_45%_at_85%_85%,color-mix(in_srgb,var(--tone-2)_8%,transparent),transparent_70%)]"
        />

        <div
          className={`mx-auto w-full px-4 sm:px-6 ${
            isStandaloneApp
              ? 'max-w-[30rem] py-5 sm:py-8'
              : 'max-w-[78rem] py-4 lg:px-8 lg:py-5'
          }`}
        >
          <div
            className={
              isStandaloneApp
                ? 'w-full'
                : 'grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.25fr)_380px] xl:grid-cols-[minmax(0,1.32fr)_400px] xl:gap-12'
            }
          >
            {/* LEFT COLUMN: Clean, Calm 3-Part Editorial Showcase (Zero Box Clutter) */}
            {!isStandaloneApp && (
              <div
                className={`order-2 lg:order-1 space-y-3.5 min-w-0 ${
                  showMobileShowcase ? 'block' : 'hidden md:block'
                }`}
              >
                {/* 1. Organization Context Selector + Headline */}
                <div className="space-y-2">
                  {!portalSchool && (
                    <div
                      role="group"
                      aria-label={lang === 'th' ? 'เลือกประเภทองค์กรเพื่อพรีวิวระบบ' : 'Select organization context'}
                      className="seg-tab-group inline-flex flex-wrap sm:flex-nowrap"
                    >
                      {VALID_ORGANIZATION_TYPES.map((typeKey) => {
                        const meta = ORGANIZATION_TYPE_META[typeKey];
                        const isActive = activeContextOrgType === typeKey;
                        return (
                          <button
                            key={typeKey}
                            type="button"
                            data-active={isActive ? 'true' : 'false'}
                            onClick={() => handleSelectOrganizationType(typeKey)}
                            className="seg-tab-btn text-xs px-3 py-1.5 whitespace-nowrap shrink-0"
                          >
                            {typeKey === 'school' ? (
                              <SchoolIcon className="h-3.5 w-3.5 shrink-0" />
                            ) : typeKey === 'company' ? (
                              <Building2 className="h-3.5 w-3.5 shrink-0" />
                            ) : typeKey === 'government' ? (
                              <Landmark className="h-3.5 w-3.5 shrink-0" />
                            ) : (
                              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                            )}
                            <span>{lang === 'th' ? meta.shortTh : meta.shortEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="space-y-1">
                    <h1 className="text-xl sm:text-2xl xl:text-[1.7rem] font-extrabold leading-[1.18] tracking-[-0.025em] text-[var(--color-text-title)] text-balance">
                      {lang === 'th' ? activeHeroMedia.headlineTh : activeHeroMedia.headlineEn}
                    </h1>
                    <p className="text-[13px] leading-snug text-[var(--color-text-muted)] line-clamp-1">
                      {lang === 'th' ? activeHeroMedia.bodyTh : activeHeroMedia.bodyEn}
                    </p>
                  </div>
                </div>

                {/* 2. Single Dominant Visual / Interactive Video Stage with Quiet Three-Dots Topic Menu */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 min-h-7">
                    {activeShowcaseTab === 'overview' ? (
                      <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                        {lang === 'th' ? 'ภาพรวมระบบ' : 'System Overview'}
                      </span>
                    ) : (
                      <div className="flex items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveShowcaseTab('overview');
                            setIsTopicMenuOpen(false);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 -ml-2 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card)]/80 transition cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <ArrowLeft className="h-3 w-3" />
                          <span>{lang === 'th' ? 'ภาพรวม' : 'Overview'}</span>
                        </button>
                        <span className="text-xs font-bold text-[var(--color-primary-text)] truncate">
                          {lang === 'th'
                            ? SHOWCASE_TOPIC_LABELS[activeContextOrgType][activeShowcaseTab].th
                            : SHOWCASE_TOPIC_LABELS[activeContextOrgType][activeShowcaseTab].en}
                        </span>
                      </div>
                    )}

                    <div ref={topicMenuRef} className="relative shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsTopicMenuOpen((prev) => !prev);
                          setOpenRoleDetailKey(null);
                        }}
                        aria-haspopup="menu"
                        aria-expanded={isTopicMenuOpen}
                        aria-label={lang === 'th' ? 'หัวข้อและคลิปตัวอย่างโมดูล' : 'Topics and module demo videos'}
                        title={lang === 'th' ? 'เลือกดูภาพรวมหรือคลิปตัวอย่างแต่ละโมดูล' : 'Browse overview and module clips'}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                          isTopicMenuOpen || activeShowcaseTab !== 'overview'
                            ? 'border-[var(--color-primary)]/40 bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-2xs'
                            : 'border-[var(--color-border)] bg-[var(--color-card)]/85 text-[var(--color-text-body)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card)]'
                        }`}
                      >
                        <MoreHorizontal className="h-4 w-4 shrink-0" />
                        <span>{lang === 'th' ? 'หัวข้อโมดูล' : 'Modules'}</span>
                      </button>

                      {isTopicMenuOpen && (
                        <div
                          role="menu"
                          aria-label={lang === 'th' ? 'เลือกหัวข้อคลิปแนะนำระบบ' : 'Select system showcase topic'}
                          className="absolute right-0 top-full mt-1.5 z-40 w-72 sm:w-80 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-1.5 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.24)]"
                        >
                          <button
                            type="button"
                            role="menuitemradio"
                            aria-checked={activeShowcaseTab === 'overview'}
                            onClick={() => {
                              setActiveShowcaseTab('overview');
                              setIsTopicMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition cursor-pointer ${
                              activeShowcaseTab === 'overview'
                                ? 'bg-[var(--color-primary-light)]/70 text-[var(--color-primary-text)] font-bold'
                                : 'text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] font-semibold'
                            }`}
                          >
                            <span>{lang === 'th' ? 'ภาพรวมระบบ' : 'System Overview'}</span>
                            {activeShowcaseTab === 'overview' && <Check className="h-3.5 w-3.5 shrink-0" />}
                          </button>

                          <div className="my-1 border-t border-[var(--color-border)]/70" />

                          <div className="space-y-0.5">
                            {activeModuleCatalog.map((clip) => {
                              const isSelected = activeShowcaseTab === clip.id;
                              const shortLabel = SHOWCASE_TOPIC_LABELS[activeContextOrgType][clip.id];
                              return (
                                <button
                                  key={`${activeContextOrgType}-menu-${clip.id}`}
                                  type="button"
                                  role="menuitemradio"
                                  aria-checked={isSelected}
                                  onClick={() => {
                                    setActiveShowcaseTab(clip.id);
                                    setIsTopicMenuOpen(false);
                                  }}
                                  className={`w-full flex items-start justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition cursor-pointer ${
                                    isSelected
                                      ? 'bg-[var(--color-primary-light)]/70 text-[var(--color-primary-text)]'
                                      : 'hover:bg-[var(--color-card-subtle)] text-[var(--color-text-title)]'
                                  }`}
                                >
                                  <div className="flex items-start gap-2 min-w-0">
                                    <Film className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />
                                    <div className="min-w-0">
                                      <p className="text-xs font-bold leading-snug truncate">
                                        {lang === 'th' ? shortLabel.th : shortLabel.en}
                                      </p>
                                      <p className="text-[11px] text-[var(--color-text-muted)] line-clamp-1 font-normal">
                                        {lang === 'th' ? clip.taglineTh : clip.taglineEn}
                                      </p>
                                    </div>
                                  </div>
                                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div role="region" aria-label={lang === 'th' ? 'ตัวอย่างการใช้งานระบบ' : 'Product preview'} className="min-w-0">
                    {activeShowcaseTab === 'overview' ? (
                      <div className="relative h-[250px] sm:h-[275px] xl:h-[296px] w-full overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_18px_48px_-30px_rgba(15,23,42,0.28)]">
                        {!heroImageFailed ? (
                          <img
                            key={activeContextOrgType}
                            src={activeHeroMedia.image}
                            alt={lang === 'th' ? activeHeroMedia.captionTh : activeHeroMedia.captionEn}
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedHeroImages((prev) => ({ ...prev, [activeContextOrgType]: true }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--color-card-subtle)] text-[var(--color-text-muted)]">
                            <Building2 className="h-10 w-10 text-[var(--color-primary)]" />
                            <span className="text-xs font-semibold">{effectiveBrand.brandName}</span>
                          </div>
                        )}

                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent"
                        />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 px-4 pb-3 text-white">
                          <span className="flex items-center gap-1.5 text-xs font-medium text-white/95 min-w-0">
                            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                            <span className="truncate">
                              {portalSchool
                                ? lang === 'th'
                                  ? `พอร์ทัล: ${portalSchool.nameTh}`
                                  : `Portal: ${portalSchool.nameEn || portalSchool.nameTh}`
                                : lang === 'th'
                                  ? activeHeroMedia.captionTh
                                  : activeHeroMedia.captionEn}
                            </span>
                          </span>

                          {activeModuleCatalog[0] && (
                            <button
                              type="button"
                              onClick={() => setActiveShowcaseTab(activeModuleCatalog[0].id)}
                              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white transition cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span>{lang === 'th' ? 'ชมคลิปแนะนำ' : 'Watch Demo'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <ModuleVideoShowcase
                        embedded
                        organizationType={activeContextOrgType}
                        brandName={effectiveBrand.brandName}
                        lang={lang}
                        selectedModuleId={activeShowcaseTab}
                        onSelectModuleId={(id) => setActiveShowcaseTab(id)}
                      />
                    )}
                  </div>
                </div>

                {/* 3. Quiet Minimal 4-Role Strip with Three-Dots Popover Details */}
                <div
                  ref={roleStripRef}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2.5 border-t border-[var(--color-border)]/70"
                >
                  {roleCards.map((item, idx) => {
                    const isRoleOpen = openRoleDetailKey === item.roleKey;
                    const popoverAlignClass =
                      idx === 0
                        ? 'left-0'
                        : idx === 1
                          ? 'right-0 sm:left-0 sm:right-auto'
                          : idx === 2
                            ? 'left-0 sm:left-auto sm:right-0'
                            : 'right-0';
                    const isPortalRole = item.roleKey === 'student' || item.roleKey === 'parent';

                    return (
                      <div key={`${activeContextOrgType}-${item.roleKey}`} className="relative min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenRoleDetailKey((prev) => (prev === item.roleKey ? null : item.roleKey));
                            setIsTopicMenuOpen(false);
                          }}
                          aria-expanded={isRoleOpen}
                          aria-label={lang === 'th' ? `รายละเอียดบทบาท ${item.label}` : `${item.label} role details`}
                          className={`group w-full text-left rounded-lg px-2 py-1 -mx-2 -my-1 transition cursor-pointer ${
                            isRoleOpen
                              ? 'bg-[var(--color-card)] ring-1 ring-[var(--color-border)]'
                              : 'hover:bg-[var(--color-card)]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1.5 min-w-0">
                            <span className="text-xs font-bold text-[var(--color-text-title)] truncate">
                              {item.label}
                            </span>
                            <MoreHorizontal
                              className={`h-3.5 w-3.5 shrink-0 transition ${
                                isRoleOpen
                                  ? 'text-[var(--color-primary-text)]'
                                  : 'text-[var(--color-text-muted)] group-hover:text-[var(--color-text-title)]'
                              }`}
                            />
                          </div>
                          <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                            {item.signInHint}
                          </p>
                        </button>

                        {isRoleOpen && (
                          <div
                            role="dialog"
                            aria-label={item.label}
                            className={`absolute bottom-full mb-2 z-40 w-64 sm:w-72 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-3.5 shadow-[0_20px_48px_-16px_rgba(15,23,42,0.24)] space-y-2.5 ${popoverAlignClass}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-[var(--color-text-title)] truncate">
                                  {item.label}
                                </p>
                                <p className="text-[11px] font-semibold text-[var(--color-primary-text)]">
                                  {item.signInHint}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setOpenRoleDetailKey(null)}
                                aria-label={lang === 'th' ? 'ปิดรายละเอียด' : 'Close details'}
                                className="rounded-lg p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer shrink-0"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <p className="text-xs leading-relaxed text-[var(--color-text-body)]">
                              {item.description}
                            </p>

                            <button
                              type="button"
                              onClick={() => {
                                setMode('login');
                                setError(null);
                                if (isPortalRole) {
                                  setLoginMethod('portal');
                                  setPortalRole(item.role === 'parent' ? 'parent' : 'student');
                                  window.setTimeout(() => {
                                    if (!portalSchool) {
                                      document.getElementById('school-code-lookup-input')?.focus();
                                    } else {
                                      emailInputRef.current?.focus();
                                    }
                                  }, 50);
                                } else {
                                  setLoginMethod('email');
                                  window.setTimeout(() => emailInputRef.current?.focus(), 50);
                                }
                                setOpenRoleDetailKey(null);
                              }}
                              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[var(--color-primary-text)] hover:underline cursor-pointer"
                            >
                              <span>
                                {isPortalRole
                                  ? lang === 'th'
                                    ? `เข้าสู่ระบบด้วย${orgTerms.orgCodeLabel}`
                                    : `Sign in with ${orgTerms.orgCodeLabel}`
                                  : lang === 'th'
                                    ? 'เข้าสู่ระบบด้วยอีเมลบัญชี'
                                    : 'Sign in with Account Email'}
                              </span>
                              <ArrowRight className="h-3 w-3 shrink-0" />
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* RIGHT COLUMN: Calm Minimal Auth Card */}
            <div
              className={
                isStandaloneApp
                  ? 'w-full max-w-[29rem] mx-auto'
                  : 'order-1 lg:order-2 w-full max-w-[26rem] mx-auto lg:max-w-none'
              }
            >
              <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-[0_18px_48px_-26px_rgba(15,23,42,0.16)]">
                  {inviteIdParam ? (
                    <>
                      <div className="p-6 sm:p-7 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-3 min-w-0">
                            <FutureIconBadge tone="tone-1" size="md" variant="solid">
                              <FutureNavIcon tab="teachers" size={20} active />
                            </FutureIconBadge>
                            <div className="min-w-0">
                              <h2 className="text-lg font-bold text-[var(--color-text-title)] leading-tight truncate">
                                {lang === 'th' ? 'ตอบรับคำเชิญเข้าสู่ระบบ' : 'Accept Invitation'}
                              </h2>
                              <p className="text-xs text-[var(--color-text-muted)] mt-0.5 truncate">
                                {lang === 'th'
                                  ? `ตั้งรหัสผ่านสำหรับบัญชีผู้ใช้งาน${inviteTerms.orgUnit}`
                                  : `Set a password for your ${inviteTerms.orgUnit.toLowerCase()} account`}
                              </p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 sm:p-7 space-y-5">
                        {inviteLoading && (
                          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4 text-xs text-[var(--color-text-muted)] text-center">
                            {lang === 'th' ? 'กำลังตรวจสอบข้อมูลคำเชิญ...' : 'Verifying invitation...'}
                          </div>
                        )}

                        {inviteLoadError && (
                          <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 p-3.5 text-[13px] leading-relaxed text-rose-900 dark:text-rose-200 space-y-2">
                            <p className="font-bold flex items-center gap-1.5">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>{inviteLoadError}</span>
                            </p>
                          </div>
                        )}

                        {inviteInfo && inviteInfo.isAccepted && !invitePendingActivationMsg && (
                          <div className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-3.5 text-[13px] leading-relaxed text-emerald-900 dark:text-emerald-200 space-y-1.5">
                            <p className="font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>{lang === 'th' ? 'คำเชิญนี้ถูกตอบรับแล้ว' : 'This invitation has already been accepted'}</span>
                            </p>
                            <p className="text-[11px] leading-relaxed">
                              {lang === 'th'
                                ? `คุณสามารถกลับไปหน้าเข้าสู่ระบบปกติและล็อกอินด้วยอีเมล ${inviteInfo.invitedEmail} ได้เลย`
                                : `You can sign in with ${inviteInfo.invitedEmail} from the standard login screen.`}
                            </p>
                          </div>
                        )}

                        {inviteInfo && inviteInfo.isExpired && !inviteInfo.isAccepted && (
                          <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 p-3.5 text-[13px] leading-relaxed text-amber-900 dark:text-amber-200 space-y-1.5">
                            <p className="font-bold flex items-center gap-1.5">
                              <AlertCircle className="w-4 h-4 shrink-0" />
                              <span>{lang === 'th' ? 'ลิงก์คำเชิญนี้หมดอายุแล้ว' : 'This invitation link has expired'}</span>
                            </p>
                            <p className="text-[11px] leading-relaxed">
                              {lang === 'th'
                                ? `กรุณาแจ้งผู้ดูแลระบบ${inviteTerms.orgUnit}ส่งลิงก์เชิญใหม่ให้คุณอีกครั้ง`
                                : 'Please ask your administrator to generate a new invitation link.'}
                            </p>
                          </div>
                        )}

                        {invitePendingActivationMsg && (
                          <div className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-3.5 text-[13px] leading-relaxed text-emerald-900 dark:text-emerald-200 space-y-2">
                            <p className="font-bold flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>{lang === 'th' ? 'ลงทะเบียนบัญชีเรียบร้อยแล้ว' : 'Account Registered'}</span>
                            </p>
                            <p className="text-[11px] leading-relaxed">{invitePendingActivationMsg}</p>
                            <button
                              type="button"
                              onClick={handleClearInviteMode}
                              className="w-full mt-1 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] py-3 text-sm font-bold text-white cursor-pointer transition min-h-12 shadow-sm hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
                            >
                              {lang === 'th' ? 'ไปหน้าเข้าสู่ระบบ' : 'Go to Sign In'}
                            </button>
                          </div>
                        )}

                        {inviteInfo && !inviteInfo.isAccepted && !inviteInfo.isExpired && !invitePendingActivationMsg && (
                          <form onSubmit={handleAcceptInvitationSubmit} className="space-y-3.5">
                            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 text-xs space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-[var(--color-text-title)] truncate">
                                  {lang === 'th' ? inviteInfo.schoolNameTh : inviteInfo.schoolNameEn || inviteInfo.schoolNameTh}
                                </span>
                                <span className="shrink-0 text-[11px] font-bold text-[var(--color-primary-text)]">
                                  {inviteInfo.inviteRole === 'teacher'
                                    ? inviteTerms.leader
                                    : inviteTerms.guardian}
                                </span>
                              </div>
                              <p className="font-semibold text-[var(--color-text-body)]">
                                {inviteInfo.fullNameTh || inviteInfo.fullNameEn || inviteInfo.invitedEmail}
                              </p>
                              <p className="text-[11px] font-mono text-[var(--color-text-muted)] truncate">
                                {inviteInfo.invitedEmail}
                              </p>
                            </div>

                            {inviteAcceptError && (
                              <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 p-3 text-[13px] leading-relaxed text-rose-900 dark:text-rose-200 flex items-start gap-2">
                                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                                <span>{inviteAcceptError}</span>
                              </div>
                            )}

                            <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                              <span className="flex items-center gap-1.5 mb-1">
                                <Lock className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                                {lang === 'th' ? 'ตั้งรหัสผ่านเข้าสู่ระบบ (อย่างน้อย 8 ตัวอักษร)' : 'New Password (min 8 chars)'}
                              </span>
                              <div className="relative">
                                <input
                                  type={showInvitePassword ? 'text' : 'password'}
                                  required
                                  minLength={8}
                                  autoComplete="new-password"
                                  value={invitePassword}
                                  onChange={(e) => setInvitePassword(e.target.value)}
                                  placeholder="••••••••"
                                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs pl-3.5 pr-10 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                />
                                <button
                                  type="button"
                                  onClick={() => setShowInvitePassword((prev) => !prev)}
                                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
                                >
                                  {showInvitePassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              </div>
                            </label>

                            <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                              <span className="flex items-center gap-1.5 mb-1">
                                <Lock className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                                {lang === 'th' ? 'ยืนยันรหัสผ่านอีกครั้ง' : 'Confirm Password'}
                              </span>
                              <input
                                type={showInvitePassword ? 'text' : 'password'}
                                required
                                minLength={8}
                                autoComplete="new-password"
                                value={inviteConfirmPassword}
                                onChange={(e) => setInviteConfirmPassword(e.target.value)}
                                placeholder="••••••••"
                                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                              />
                            </label>

                            <button
                              type="submit"
                              disabled={inviteAcceptSubmitting}
                              className="w-full btn-action-primary flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold disabled:opacity-50 min-h-12 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
                            >
                              <span>
                                {inviteAcceptSubmitting
                                  ? (lang === 'th' ? 'กำลังสร้างบัญชี...' : 'Activating account...')
                                  : (lang === 'th' ? 'ยืนยันตั้งรหัสผ่านและเข้าสู่ระบบ' : 'Set Password & Join School')}
                              </span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </form>
                        )}

                        <div className="pt-2 border-t border-[var(--color-border)] flex justify-center">
                          <button
                            type="button"
                            onClick={handleClearInviteMode}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>{lang === 'th' ? 'กลับหน้าเข้าสู่ระบบปกติ' : 'Back to standard sign in'}</span>
                          </button>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="px-5 py-3.5 sm:px-5 sm:py-4 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] space-y-3">
                        {/* Connected School Portal Banner */}
                        {portalSchool && mode === 'login' && (
                          <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/90 dark:bg-blue-950/60 p-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              {portalSchool.logoUrl ? (
                                <img
                                  src={portalSchool.logoUrl}
                                  alt={portalSchool.nameTh}
                                  referrerPolicy="no-referrer"
                                  className="h-8 w-8 rounded-lg object-cover border border-blue-200 dark:border-blue-700 shrink-0 bg-white"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--color-primary)] text-white shrink-0">
                                  <SchoolIcon className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="text-xs font-extrabold text-blue-950 dark:text-blue-100 truncate">
                                  {lang === 'th' ? portalSchool.nameTh : portalSchool.nameEn || portalSchool.nameTh}
                                </p>
                                <p className="text-[10.5px] text-blue-800 dark:text-blue-300 font-mono truncate">
                                  {orgTerms.orgCodeLabel}: {portalSchool.customLoginSlug || portalSchool.code}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleClearPortalSchool}
                              className="rounded-lg p-1 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 cursor-pointer shrink-0"
                              title={lang === 'th' ? `ออกจากพอร์ทัล${orgTerms.orgUnit}นี้` : `Disconnect ${orgTerms.orgUnit.toLowerCase()} portal`}
                              aria-label={lang === 'th' ? `เปลี่ยน${orgTerms.orgUnit}` : `Switch ${orgTerms.orgUnit.toLowerCase()}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}

                        <div className="flex items-center gap-2.5">
                          {mode === 'login' ? (
                            <BaanPakKruLogo size={36} brandVariant={effectiveBrand.brandKey} />
                          ) : (
                            <FutureIconBadge tone="tone-2" size="md" variant="solid">
                              <Building2 className="h-4.5 w-4.5" />
                            </FutureIconBadge>
                          )}
                          <div className="min-w-0">
                            <h2 className="text-base sm:text-[17px] font-bold text-[var(--color-text-title)] leading-tight truncate">
                              {mode === 'login'
                                ? portalSchool && loginMethod === 'portal'
                                  ? portalRole === 'parent'
                                    ? lang === 'th'
                                      ? `เข้าสู่ระบบ${orgTerms.guardian}`
                                      : `${orgTerms.guardian} Sign In`
                                    : lang === 'th'
                                      ? `เข้าสู่ระบบ${orgTerms.member}`
                                      : `${orgTerms.member} Sign In`
                                  : lang === 'th'
                                    ? `เข้าสู่ระบบ ${effectiveBrand.brandNameTh}`
                                    : `Sign in to ${effectiveBrand.brandName}`
                                : orgTerms.registerHeading}
                            </h2>
                            {(mode === 'register' || portalSchool) && (
                              <p className="text-[11.5px] text-[var(--color-text-muted)] mt-0.5 truncate">
                                {mode === 'login'
                                  ? isParentPortal
                                    ? lang === 'th'
                                      ? `เบอร์โทร${orgTerms.guardian} หรือ${orgTerms.memberIdLabel}`
                                      : `Registered phone or ${orgTerms.memberIdLabel}`
                                    : allowStudentIdInput
                                      ? lang === 'th'
                                        ? `${orgTerms.memberIdLabel} หรืออีเมล`
                                        : `${orgTerms.memberIdLabel} or email`
                                      : `${orgTerms.orgCodeLabel}`
                                  : lang === 'th'
                                    ? `ขั้นตอนที่ ${registerStep}/2`
                                    : `Step ${registerStep}/2`}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Top Mode Switcher */}
                        <div className="flex gap-1 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-1">
                          <button
                            type="button"
                            onClick={() => {
                              setMode('login');
                              setError(null);
                              setNotice(null);
                            }}
                            className={`flex-1 rounded-lg py-2 text-[13px] font-bold transition cursor-pointer ${
                              mode === 'login'
                                ? 'bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-2nd)] text-white shadow-sm'
                                : 'text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]'
                            }`}
                          >
                            {lang === 'th' ? 'เข้าสู่ระบบ' : 'Sign In'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMode('register');
                              setRegisterStep(1);
                              setError(null);
                              setNotice(null);
                            }}
                            className={`flex-1 rounded-lg py-2 text-[13px] font-bold transition cursor-pointer ${
                              mode === 'register'
                                ? 'bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-primary-2nd)] text-white shadow-sm'
                                : 'text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)]'
                            }`}
                          >
                            {orgTerms.registerAction}
                          </button>
                        </div>
                      </div>

                      {/* Form Body */}
                      <div className="px-5 py-3.5 space-y-2.5">
                        {error && (
                          <div role="alert" className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950/60 p-3 text-[13px] leading-relaxed font-medium text-rose-900 dark:text-rose-200 flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">{error}</span>
                          </div>
                        )}

                        {notice && (
                          <div role="status" className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-3 text-[13px] leading-relaxed font-medium text-emerald-900 dark:text-emerald-200 space-y-2">
                            <div className="flex items-start gap-2">
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                              <span className="leading-relaxed">{notice}</span>
                            </div>
                            {redirectAllowlistPattern && !isLocalAuthOrigin(resolvedSiteOrigin) && (
                              <div className="pl-6 pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/70 text-[11px] font-normal text-emerald-800/90 dark:text-emerald-300/90 flex flex-wrap items-center gap-1.5">
                                <span>
                                  {lang === 'th'
                                    ? 'หากลิงก์ในอีเมลเด้งไป localhost:3000 ให้เพิ่ม URL นี้ใน Supabase → Authentication → URL Configuration (Site URL / Redirect URLs):'
                                    : 'If email links redirect to localhost:3000, add this pattern in Supabase → Authentication → URL Configuration:'}
                                </span>
                                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-emerald-900/70 border border-emerald-300/80 dark:border-emerald-700 font-mono text-[10.5px] break-all">
                                  {redirectAllowlistPattern}
                                </code>
                                <button
                                  type="button"
                                  onClick={handleCopyRedirectPattern}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold transition cursor-pointer"
                                >
                                  {copiedRedirectPattern ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                  <span>{copiedRedirectPattern ? (lang === 'th' ? 'คัดลอกแล้ว' : 'Copied') : (lang === 'th' ? 'คัดลอก URL' : 'Copy URL')}</span>
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {/* Login Sign-In Method Toggle: Email vs School/Org Code */}
                        {mode === 'login' && (
                          <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setLoginMethod('email');
                                setError(null);
                              }}
                              className={`flex-1 rounded-lg px-2.5 py-2 font-bold transition cursor-pointer whitespace-nowrap truncate ${
                                loginMethod === 'email'
                                  ? 'bg-[var(--color-card)] text-[var(--color-text-title)] shadow-xs border border-[var(--color-border)]'
                                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                              }`}
                            >
                              {lang === 'th' ? 'อีเมลบัญชี' : 'Account Email'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setLoginMethod('portal');
                                setError(null);
                              }}
                              className={`flex-1 rounded-lg px-2.5 py-2 font-bold transition cursor-pointer whitespace-nowrap truncate ${
                                loginMethod === 'portal'
                                  ? 'bg-[var(--color-card)] text-[var(--color-text-title)] shadow-xs border border-[var(--color-border)]'
                                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                              }`}
                            >
                              {orgTerms.orgCodeLabel}
                            </button>
                          </div>
                        )}

                        {/* School/Org Code Lookup Bar (Privacy-safe: fetches only exact code on demand) */}
                        {mode === 'login' && loginMethod === 'portal' && !portalSchool && (
                          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 space-y-2">
                            <label htmlFor="school-code-lookup-input" className="block text-xs font-semibold text-[var(--color-text-title)]">
                              {lang === 'th'
                                ? `${orgTerms.orgCodeLabel} (${orgTerms.member} / ${orgTerms.guardian})`
                                : `${orgTerms.orgCodeLabel} (${orgTerms.member} / ${orgTerms.guardian})`}
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                id="school-code-lookup-input"
                                type="text"
                                value={portalCodeInput}
                                onChange={(e) => setPortalCodeInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    void handleLookupSchoolCode();
                                  }
                                }}
                                placeholder={lang === 'th' ? 'เช่น BP-001' : 'e.g. BP-001'}
                                className="flex-1 min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                              />
                              <button
                                type="button"
                                disabled={isLookingUpSchool}
                                onClick={handleLookupSchoolCode}
                                className="shrink-0 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] px-3.5 py-2.5 text-xs font-bold text-white transition cursor-pointer disabled:opacity-50"
                              >
                                {isLookingUpSchool
                                  ? (lang === 'th' ? 'ค้นหา...' : 'Checking...')
                                  : (lang === 'th' ? 'เชื่อมต่อ' : 'Connect')}
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Unified Member / Guardian Switcher once Portal is Connected */}
                        {mode === 'login' && loginMethod === 'portal' && portalSchool && (
                          <div className="flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/40 p-1 text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setPortalRole('student');
                                setError(null);
                              }}
                              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-bold transition cursor-pointer ${
                                portalRole === 'student'
                                  ? 'bg-[var(--color-primary)] text-white shadow-xs'
                                  : 'text-[var(--color-text-body)] hover:bg-white/70 dark:hover:bg-slate-900/50'
                              }`}
                            >
                              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                              <span>{orgTerms.member}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPortalRole('parent');
                                setError(null);
                              }}
                              className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 font-bold transition cursor-pointer ${
                                portalRole === 'parent'
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'text-[var(--color-text-body)] hover:bg-white/70 dark:hover:bg-slate-900/50'
                              }`}
                            >
                              <Users className="h-3.5 w-3.5 shrink-0" />
                              <span>{orgTerms.guardian}</span>
                            </button>
                          </div>
                        )}

                        {/* WebAuthn Passkey Quick Sign-In */}
                        {mode === 'login' && primaryPasskey && (
                          <div className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-primary-light)]/75 space-y-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FutureIconBadge tone="tone-1" size="sm" variant="solid">
                                <Fingerprint className="w-4.5 h-4.5" />
                              </FutureIconBadge>
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-[var(--color-text-title)] truncate">
                                  {primaryPasskey.fullNameTh || primaryPasskey.email}
                                </p>
                                <p className="text-[11px] text-[var(--color-text-muted)] truncate">
                                  {primaryPasskey.deviceLabel} · {primaryPasskey.role}
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={isBiometricLoading || webAuthnSupport?.supported === false}
                              onClick={handleBiometricSignIn}
                              className="w-full btn-action-primary min-h-[42px] rounded-xl text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                              <Fingerprint className="w-4 h-4" />
                              <span>
                                {isBiometricLoading
                                  ? (lang === 'th' ? 'กำลังสแกน FaceID / TouchID...' : 'Verifying Biometrics...')
                                  : (lang === 'th' ? 'ยืนยันตัวตนด้วย FaceID / TouchID' : 'Continue with FaceID / TouchID')}
                              </span>
                            </button>
                          </div>
                        )}

                        <form onSubmit={handleSubmit} className="space-y-2.5">
                          {mode === 'register' && registerStep === 1 && (
                            <>
                              <div className="space-y-1.5">
                                <span className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                  {lang === 'th' ? 'ประเภทองค์กร (Preset โมดูล & คำศัพท์อัตโนมัติ)' : 'Organization Type (Auto Preset)'}
                                </span>
                                <div className="grid grid-cols-2 gap-2">
                                  {VALID_ORGANIZATION_TYPES.map((typeKey) => {
                                    const meta = ORGANIZATION_TYPE_META[typeKey];
                                    const isSelected = organizationType === typeKey;
                                    return (
                                      <button
                                        key={typeKey}
                                        type="button"
                                        onClick={() => handleSelectOrganizationType(typeKey)}
                                        className={`text-left rounded-xl border p-2.5 transition cursor-pointer ${
                                          isSelected
                                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)]/75 ring-2 ring-[var(--color-primary)]/20'
                                            : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)]'
                                        }`}
                                      >
                                        <div className="text-xs font-bold text-[var(--color-text-title)] leading-snug">
                                          {lang === 'th' ? meta.labelTh : meta.labelEn}
                                        </div>
                                        <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5 line-clamp-1">
                                          {meta.examplesTh}
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                                <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[11px] text-[var(--color-text-body)] leading-relaxed">
                                  <span className="font-bold text-[var(--color-primary-text)]">
                                    {lang === 'th' ? 'Preset ที่จะตั้งค่าให้:' : 'Auto-preset:'}{' '}
                                  </span>
                                  {lang === 'th'
                                    ? ORGANIZATION_TYPE_META[organizationType].descTh
                                    : ORGANIZATION_TYPE_META[organizationType].descEn}
                                </div>
                              </div>

                              <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                {orgTerms.orgNameLabel}
                                <input
                                  required
                                  maxLength={150}
                                  value={schoolNameTh}
                                  onChange={(e) => setSchoolNameTh(e.target.value)}
                                  placeholder={orgTerms.orgNamePlaceholder}
                                  className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                />
                              </label>

                              <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                {lang === 'th' ? `ชื่อ${orgTerms.orgUnit} (ภาษาอังกฤษ)` : 'Organization Name (English)'}
                                <input
                                  maxLength={150}
                                  value={schoolNameEn}
                                  onChange={(e) => setSchoolNameEn(e.target.value)}
                                  placeholder={
                                    organizationType === 'school'
                                      ? 'e.g. Satit Wittayakhom School'
                                      : 'e.g. SiamTech Enterprise Co., Ltd.'
                                  }
                                  className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                />
                              </label>

                              <div className={`grid gap-3 ${organizationType === 'school' ? 'grid-cols-2' : 'grid-cols-1'}`}>
                                {organizationType === 'school' && (
                                  <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                    {lang === 'th' ? 'สังกัดสถานศึกษา' : 'School Sector'}
                                    <select
                                      value={schoolType}
                                      onChange={(e) => setSchoolType(e.target.value as School['type'])}
                                      className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                    >
                                      <option value="public">{lang === 'th' ? 'รัฐบาล' : 'Public'}</option>
                                      <option value="private">{lang === 'th' ? 'เอกชน' : 'Private'}</option>
                                      <option value="international">{lang === 'th' ? 'นานาชาติ' : 'International'}</option>
                                      <option value="demonstration">{lang === 'th' ? 'สาธิต' : 'Demonstration'}</option>
                                    </select>
                                  </label>
                                )}

                                <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                  {lang === 'th' ? 'จังหวัด / พื้นที่ตั้ง' : 'Province / Location'}
                                  <select
                                    required
                                    value={isCustomProvince ? '__OTHER__' : province}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      if (val === '__OTHER__') {
                                        setIsCustomProvince(true);
                                        setProvince('');
                                      } else {
                                        setIsCustomProvince(false);
                                        setProvince(val);
                                      }
                                    }}
                                    className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                  >
                                    <option value="">{lang === 'th' ? '-- เลือกจังหวัด --' : '-- Select Location --'}</option>
                                    {(lang === 'en'
                                      ? [...THAI_PROVINCES].sort((a, b) => a.en.localeCompare(b.en))
                                      : THAI_PROVINCES
                                    ).map((prov) => (
                                      <option key={prov.th} value={prov.th}>
                                        {lang === 'th' ? prov.th : prov.en}
                                      </option>
                                    ))}
                                    <option value="__OTHER__">
                                      {lang === 'th' ? 'ต่างประเทศ / อื่นๆ (ระบุเอง)' : 'International / Other (Specify)'}
                                    </option>
                                  </select>
                                </label>
                              </div>

                              {isCustomProvince && (
                                <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                  {lang === 'th' ? `ระบุประเทศ / เมือง / รัฐที่ตั้ง${orgTerms.orgUnit}` : 'Country / City / State'}
                                  <input
                                    required
                                    maxLength={100}
                                    value={province}
                                    onChange={(e) => setProvince(e.target.value)}
                                    placeholder={lang === 'th' ? 'เช่น สิงคโปร์, โตเกียว (ญี่ปุ่น), London (UK)' : 'e.g. Singapore, Tokyo (Japan), London (UK)'}
                                    className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                  />
                                </label>
                              )}

                              <button
                                type="button"
                                onClick={handleNextRegisterStep}
                                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] py-3 text-sm font-bold text-white shadow-sm transition cursor-pointer mt-1 min-h-12 hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
                              >
                                <span>{lang === 'th' ? 'ถัดไป: ตั้งค่าบัญชีผู้ดูแล' : 'Next: Administrator Account'}</span>
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </>
                          )}

                          {mode === 'register' && registerStep === 2 && (
                            <>
                              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                                <div className="min-w-0">
                                  <span className="font-semibold text-[var(--color-text-title)] truncate block">{schoolNameTh}</span>
                                  <span className="text-[10px] text-[var(--color-text-muted)]">
                                    {lang === 'th' ? ORGANIZATION_TYPE_META[organizationType].labelTh : ORGANIZATION_TYPE_META[organizationType].labelEn}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setRegisterStep(1)}
                                  className="inline-flex items-center gap-1 font-bold text-[var(--color-primary-text)] hover:underline shrink-0 cursor-pointer"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                  <span>{lang === 'th' ? 'แก้ไข' : 'Edit'}</span>
                                </button>
                              </div>

                              <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                {orgTerms.adminLabel}
                                <input
                                  required
                                  value={fullNameTh}
                                  onChange={(e) => {
                                    setFullNameTh(e.target.value);
                                    if (!fullNameEn) setFullNameEn('');
                                  }}
                                  placeholder={lang === 'th' ? 'ชื่อ-นามสกุล ผู้ดูแลระบบ' : 'Full name'}
                                  className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                />
                              </label>
                            </>
                          )}

                          {(mode === 'login' || registerStep === 2) && (
                            <>
                              <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                <span className="flex items-center gap-1.5 mb-1">
                                  {isParentPortal ? (
                                    <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                  ) : allowStudentIdInput ? (
                                    <GraduationCap className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                                  ) : (
                                    <Mail className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                                  )}
                                  {isParentPortal
                                    ? lang === 'th'
                                      ? `เบอร์โทร${orgTerms.guardian} / ${orgTerms.memberIdLabel} / อีเมล`
                                      : `${orgTerms.guardian} Phone / ${orgTerms.memberIdLabel} / Email`
                                    : allowStudentIdInput
                                      ? identifierMode === 'student_id_only'
                                        ? orgTerms.memberIdLabel
                                        : lang === 'th'
                                          ? `${orgTerms.memberIdLabel} หรือ อีเมล`
                                          : `${orgTerms.memberIdLabel} or Email`
                                      : lang === 'th'
                                        ? 'อีเมล'
                                        : 'Email'}
                                </span>
                                <input
                                  ref={emailInputRef}
                                  type={allowStudentIdInput ? 'text' : 'email'}
                                  autoComplete="off"
                                  required
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                  placeholder={
                                    isParentPortal
                                      ? lang === 'th'
                                        ? `เบอร์โทร เช่น 0812345678 หรือ ${orgTerms.memberIdLabel} เช่น ${portalSchool?.studentIdExample || '1001'}`
                                        : `e.g. 0812345678 or ${orgTerms.memberIdLabel} ${portalSchool?.studentIdExample || '1001'}`
                                      : allowStudentIdInput
                                        ? identifierMode === 'student_id_only'
                                          ? lang === 'th'
                                            ? `เช่น ${portalSchool?.studentIdExample || '1001'}`
                                            : `e.g. ${portalSchool?.studentIdExample || '1001'}`
                                          : lang === 'th'
                                            ? `${orgTerms.memberIdLabel} (เช่น ${portalSchool?.studentIdExample || '1001'}) หรือ อีเมล`
                                            : `${orgTerms.memberIdLabel} (e.g. ${portalSchool?.studentIdExample || '1001'}) or email`
                                        : orgTerms.orgType === 'school'
                                          ? 'yourname@school.ac.th'
                                          : 'name@organization.com'
                                  }
                                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-2.5 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)] font-medium"
                                />
                                {isParentPortal ? (
                                  <span className="mt-1 block text-[11px] font-normal text-[var(--color-text-muted)]">
                                    {lang === 'th'
                                      ? `ไม่ต้องใช้อีเมล — กรอกเบอร์โทร${orgTerms.guardian}ที่ลงทะเบียนไว้กับ${orgTerms.orgUnit} หรือ${orgTerms.memberIdLabel}`
                                      : `No email needed — enter the ${orgTerms.guardian.toLowerCase()} phone registered with your ${orgTerms.orgUnit.toLowerCase()} or ${orgTerms.memberIdLabel}.`}
                                  </span>
                                ) : (
                                  allowStudentIdInput &&
                                  portalSchool && (
                                    <span className="mt-1 block text-[11px] font-normal text-[var(--color-text-muted)]">
                                      {lang === 'th'
                                        ? `รูปแบบ${orgTerms.memberIdLabel}ของ${orgTerms.orgUnit}: ความยาว ${
                                            (portalSchool.studentIdMinLength ?? 4) === (portalSchool.studentIdMaxLength ?? 12)
                                              ? `${portalSchool.studentIdMinLength ?? 4} ตัว`
                                              : `${portalSchool.studentIdMinLength ?? 4}–${portalSchool.studentIdMaxLength ?? 12} ตัว`
                                          }${portalSchool.studentIdDigitsOnly ? ' (ตัวเลข 0–9 เท่านั้น)' : ''}`
                                        : `${orgTerms.memberIdLabel} rule: ${
                                            (portalSchool.studentIdMinLength ?? 4) === (portalSchool.studentIdMaxLength ?? 12)
                                              ? `${portalSchool.studentIdMinLength ?? 4} chars`
                                              : `${portalSchool.studentIdMinLength ?? 4}–${portalSchool.studentIdMaxLength ?? 12} chars`
                                          }${portalSchool.studentIdDigitsOnly ? ' (digits 0–9 only)' : ''}`}
                                    </span>
                                  )
                                )}
                              </label>

                              <label className="block text-[13px] font-semibold text-[var(--color-text-title)]">
                                <span className="flex items-center gap-1.5 mb-1">
                                  <Lock className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                                  {lang === 'th' ? 'รหัสผ่าน' : 'Password'}
                                </span>
                                <div className="relative">
                                  <input
                                    ref={passwordInputRef}
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                                    minLength={mode === 'register' ? 8 : undefined}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs pl-3.5 pr-10 py-2.5 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setShowPassword((prev) => !prev)}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
                                    aria-label={showPassword ? (lang === 'th' ? 'ซ่อนรหัสผ่าน' : 'Hide password') : (lang === 'th' ? 'แสดงรหัสผ่าน' : 'Show password')}
                                  >
                                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                  </button>
                                </div>
                              </label>

                              {mode === 'login' && isParentPortal ? (
                                <div className="flex items-start gap-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2 text-[11px] text-emerald-900 dark:text-emerald-200 leading-snug">
                                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                                  <span>
                                    {lang === 'th'
                                      ? `รหัสผ่านเริ่มต้นสำหรับเข้าครั้งแรก: เบอร์โทรศัพท์${orgTerms.guardian} (หากไม่ได้ระบุเบอร์โทร ให้ใช้${orgTerms.memberIdLabel}) เมื่อเข้าครั้งแรก ระบบจะให้ตั้งรหัสผ่านใหม่อย่างน้อย 8 ตัวอักษร`
                                      : `Initial password: registered ${orgTerms.guardian.toLowerCase()} phone (or ${orgTerms.memberIdLabel} if phone was not recorded). You will set a personal 8+ character password on first sign-in.`}
                                  </span>
                                </div>
                              ) : (
                                mode === 'login' &&
                                portalSchool?.studentDefaultPasswordNote && (
                                  <div className="flex items-start gap-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/40 px-3 py-2 text-[11px] text-amber-900 dark:text-amber-200 leading-snug">
                                    <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                                    <span>{portalSchool.studentDefaultPasswordNote}</span>
                                  </div>
                                )
                              )}

                              {mode === 'login' && (
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-0.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setResetEmail(email.includes('@') ? email : '');
                                      setResetStatus(null);
                                      setShowForgotPasswordModal(true);
                                    }}
                                    className="text-[var(--color-primary-text)] hover:underline font-semibold transition cursor-pointer"
                                  >
                                    {lang === 'th' ? 'ลืมรหัสผ่าน?' : 'Forgot Password?'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleResendConfirmation}
                                    disabled={isLoading || !email.trim()}
                                    className="text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:underline font-medium transition cursor-pointer disabled:opacity-50"
                                  >
                                    {lang === 'th' ? 'เปิดใช้งานบัญชี' : 'Activate account'}
                                  </button>
                                </div>
                              )}

                              <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full btn-action-primary flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold disabled:opacity-50 mt-0.5 min-h-11 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
                              >
                                {isLoading
                                  ? lang === 'th'
                                    ? 'กำลังดำเนินการ...'
                                    : 'Processing...'
                                  : mode === 'login'
                                    ? lang === 'th'
                                      ? 'เข้าสู่ระบบ'
                                      : 'Sign In'
                                    : lang === 'th'
                                      ? `ยืนยัน${orgTerms.registerAction}`
                                      : orgTerms.registerAction}
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </form>
                      </div>
                    </>
                  )}
                </div>

                {/* Standalone App: Quiet Mode Switcher when not scoped to a single org portal */}
                {isStandaloneApp && !portalSchool && (
                  <div className="mt-4 flex items-center justify-center">
                    <div
                      role="group"
                      aria-label={lang === 'th' ? 'เลือกโหมดแอป' : 'Select app workspace mode'}
                      className="inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-0.5 text-[11px] shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => handleSelectMarketBrand('baanpakkru')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap ${
                          effectiveBrand.brandKey === 'baanpakkru'
                            ? 'bg-[var(--color-primary)] text-white shadow-2xs'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                        }`}
                      >
                        {lang === 'th' ? 'สถานศึกษา · บ้านพักครู' : 'Schools · BaanPakKru'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectMarketBrand('orgverse')}
                        className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer whitespace-nowrap ${
                          effectiveBrand.brandKey === 'orgverse'
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                        }`}
                      >
                        {lang === 'th' ? 'บริษัท / องค์กร · OrgVerse' : 'Org / SME · OrgVerse'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Mobile Web Browser (< md): Single Quiet Expandable Showcase Trigger Below Auth Card */}
                {!isStandaloneApp && (
                  <div className="mt-4 md:hidden flex justify-center">
                    <button
                      type="button"
                      onClick={() => setShowMobileShowcase((prev) => !prev)}
                      aria-expanded={showMobileShowcase}
                      className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5 text-xs font-semibold text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer shadow-2xs"
                    >
                      <Film className="w-3.5 h-3.5 text-[var(--color-primary-text)] shrink-0" />
                      <span>
                        {showMobileShowcase
                          ? lang === 'th'
                            ? 'ซ่อนภาพรวมระบบและวิดีโอโมดูล'
                            : 'Hide product preview & videos'
                          : lang === 'th'
                            ? 'ดูภาพรวมระบบและวิดีโอแนะนำโมดูล'
                            : 'Explore features & module videos'}
                      </span>
                      {showMobileShowcase ? (
                        <ChevronUp className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0" />
                      )}
                    </button>
                  </div>
                )}
              </div>
          </div>
        </div>
      </main>

      {/* Quiet 1-Line Footer (hidden in installed standalone app mode) */}
      {!isStandaloneApp && (
        <footer className="border-t border-[var(--color-border)]/70 bg-[var(--color-card)]/60 py-2">
          <div className="mx-auto flex max-w-[78rem] flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8 text-[11px] text-[var(--color-text-muted)]">
            <span className="font-semibold text-[var(--color-text-title)]">
              {effectiveBrand.brandName}
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                {lang === 'th' ? `แยกข้อมูลอิสระราย${orgTerms.orgUnit} (PDPA)` : `Tenant-Scoped Privacy (PDPA)`}
              </span>
            </span>
          </div>
        </footer>
      )}

      {/* Modal: Forgot / Reset Password (Privacy-Safe, No Personal Admin Email Leak) */}
      <BaseModal
        isOpen={showForgotPasswordModal}
        onClose={() => {
          setShowForgotPasswordModal(false);
          setResetStatus(null);
        }}
        title={lang === 'th' ? 'ขอเปลี่ยนรหัสผ่าน / ลืมรหัสผ่าน' : 'Reset Password Request'}
        subtitle={lang === 'th' ? 'รับลิงก์รีเซ็ตรหัสผ่านทางอีเมลบัญชี' : 'Receive a reset link at your account email'}
        icon={<KeyRound className="w-4 h-4 text-[var(--color-primary-text)]" />}
        maxWidthClass="max-w-md"
        heightClass="max-h-[90vh]"
        zIndexClass="z-50"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 sm:p-6"
      >
        <div className="p-3 mb-4 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-[13px] leading-relaxed text-blue-900 dark:text-blue-200 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-blue-950 dark:text-blue-100">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <span>{lang === 'th' ? 'วิธีรีเซ็ตรหัสผ่าน' : 'How password reset works'}</span>
          </div>
          <p className="text-[11px] text-blue-800/90 dark:text-blue-300/90 pl-5 leading-relaxed">
            {lang === 'th'
              ? `ระบบจะส่งลิงก์ตั้งรหัสผ่านใหม่ไปยังอีเมลบัญชีของคุณโดยตรง หากเป็นบัญชี${orgTerms.member}หรือ${orgTerms.guardian}ที่ไม่ได้ผูกอีเมล กรุณาติดต่อผู้ดูแลระบบหรือ${orgTerms.homeroomLeader}เพื่อรีเซ็ตรหัสผ่านเริ่มต้นให้ใหม่`
              : `A password reset link will be emailed directly to your registered account. For ${orgTerms.member} or ${orgTerms.guardian} accounts without email, please contact your administrator or ${orgTerms.homeroomLeader.toLowerCase()} to reset your initial password.`}
          </p>
        </div>

        {resetStatus && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[13px] leading-relaxed text-emerald-800 dark:text-emerald-200 space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">{resetStatus}</div>
            </div>
            {redirectAllowlistPattern && !isLocalAuthOrigin(resolvedSiteOrigin) && (
              <div className="pl-6 pt-1.5 border-t border-emerald-200/70 dark:border-emerald-800/70 text-[10.5px] text-emerald-800/90 dark:text-emerald-300/90 flex flex-wrap items-center gap-1.5">
                <span>
                  {lang === 'th'
                    ? 'ลิงก์ตั้งรหัสผ่านใหม่จะกลับมาที่หน้านี้ (ต้องอนุญาตใน Supabase Redirect URLs):'
                    : 'Reset link redirects here (allow in Supabase Redirect URLs):'}
                </span>
                <code className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-emerald-900/70 border border-emerald-300/80 dark:border-emerald-700 font-mono text-[10px] break-all">
                  {redirectAllowlistPattern}
                </code>
                <button
                  type="button"
                  onClick={handleCopyRedirectPattern}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold transition cursor-pointer"
                >
                  {copiedRedirectPattern ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedRedirectPattern ? (lang === 'th' ? 'คัดลอกแล้ว' : 'Copied') : (lang === 'th' ? 'คัดลอก' : 'Copy')}</span>
                </button>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[13px] leading-relaxed text-rose-800 dark:text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="text-[11px] leading-relaxed">{error}</div>
          </div>
        )}

        <form onSubmit={handleRequestPasswordReset} className="space-y-3">
          <label className="block text-[13px] font-medium text-[var(--color-text-body)]">
            {lang === 'th' ? 'กรอกอีเมลบัญชีผู้ใช้ของคุณ' : 'Enter your registered email address'}
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder={orgTerms.orgType === 'school' ? 'user@school.ac.th' : 'name@organization.com'}
              className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
            />
          </label>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowForgotPasswordModal(false);
                setResetStatus(null);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer"
            >
              {lang === 'th' ? 'ปิด' : 'Cancel'}
            </button>

            <button
              type="submit"
              disabled={isResetting || !resetEmail.trim()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-xs font-bold text-white shadow-xs transition disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
            >
              {isResetting ? (
                <span>{lang === 'th' ? 'กำลังส่งคำขอ...' : 'Sending...'}</span>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{lang === 'th' ? 'ส่งลิงก์รีเซ็ต' : 'Send Reset Link'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </BaseModal>

      <BaseModal
        isOpen={isPasswordRecovery}
        onClose={() => {}}
        closeDisabled
        hideHeader
        maxWidthClass="max-w-md"
        heightClass="max-h-[90vh]"
        zIndexClass="z-[60]"
        surfaceClassName="rounded-3xl"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-6 sm:p-8"
      >
        <div className="mb-5 flex items-center gap-3">
          <FutureIconBadge tone="tone-1" size="md" variant="solid">
            <KeyRound className="h-5 w-5" />
          </FutureIconBadge>
          <div>
            <h2 className="font-bold text-[var(--color-text-title)]">
              {lang === 'th' ? 'ตั้งรหัสผ่านใหม่' : 'Set a new password'}
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              {lang === 'th' ? 'กรอกรหัสผ่านใหม่สำหรับบัญชีของคุณ' : 'Choose a new password for your account.'}
            </p>
          </div>
        </div>

        {passwordResetComplete ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200">
              {lang === 'th' ? 'เปลี่ยนรหัสผ่านเรียบร้อยแล้ว' : 'Your password has been changed.'}
            </div>
            {passwordResetError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] leading-relaxed text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                {passwordResetError}
              </div>
            )}
            <button
              type="button"
              onClick={onPasswordResetComplete}
              className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] transition cursor-pointer min-h-12 shadow-sm hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
            >
              {lang === 'th' ? 'กลับเข้าสู่ระบบ' : 'Return to sign in'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="space-y-3">
            {passwordResetError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-[13px] leading-relaxed text-rose-800 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200">
                {passwordResetError}
              </div>
            )}
            <label className="block text-[13px] font-medium text-[var(--color-text-body)]">
              {lang === 'th' ? 'รหัสผ่านใหม่' : 'New password'}
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
              />
            </label>
            <label className="block text-[13px] font-medium text-[var(--color-text-body)]">
              {lang === 'th' ? 'ยืนยันรหัสผ่านใหม่' : 'Confirm new password'}
              <input
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={confirmNewPassword}
                onChange={(event) => setConfirmNewPassword(event.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-xs px-3.5 py-3 text-base sm:text-sm text-[var(--color-text-title)] outline-none transition placeholder:text-[var(--color-text-muted)] focus:ring-4 focus:ring-[var(--color-primary)]/15 focus:border-[var(--color-primary)]"
              />
            </label>
            <button
              type="submit"
              disabled={isUpdatingPassword}
              className="w-full rounded-xl bg-[var(--color-primary)] px-4 py-3 text-sm font-bold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-50 transition cursor-pointer min-h-12 shadow-sm hover:shadow-md active:scale-[0.99] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--color-primary)]/25 disabled:cursor-not-allowed"
            >
              {isUpdatingPassword
                ? (lang === 'th' ? 'กำลังบันทึก...' : 'Saving...')
                : (lang === 'th' ? 'บันทึกรหัสผ่านใหม่' : 'Save new password')}
            </button>
          </form>
        )}
      </BaseModal>
    </div>
  );
};
