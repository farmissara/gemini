import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  ChevronDown,
  Globe,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  LogOut,
  MonitorPlay,
  Moon,
  MoreVertical,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import type { AppLanguage, AuthUser, CustomMenuLabelsMap, OrganizationType, PlayerScore, School, Student, ThemePalette, UserRole } from '../../types';
import { BaanPakKruLogo } from '../../components/common/BaanPakKruLogo';
import { getNavLabelOverride, getOrgTerms, resolveBrandIdentity } from '../../lib/orgTerminology';
import { FutureNavIcon } from '../../components/common/FutureIcon';
import { PWAInstallButton } from '../../components/PWAInstallButton';
import {
  CentralHudTelemetry,
  useLiveIslandTelemetry,
  type QuickWarpTarget,
} from '../../components/layout/QuickWarpHud';
import type { ActiveGameView, MobileTab } from './types';

export interface MobileQuickMenuItem {
  id: string;
  label: string;
  meta?: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

interface MobileSubPageHeaderProps {
  title: string;
  subtitle?: string;
  iconTab?: string;
  onBack?: () => void;
  backLabel?: string;
  actions?: React.ReactNode;
}

export const MobileSubPageHeader: React.FC<MobileSubPageHeaderProps> = ({
  title,
  subtitle,
  iconTab,
  onBack,
  backLabel,
  actions,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 min-h-[34px]">
    <div className="flex items-center gap-1.5 min-w-[140px] flex-1">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={backLabel || 'Back'}
          title={backLabel}
          className="w-8 h-8 -ml-1 rounded-lg inline-flex items-center justify-center text-[var(--color-primary-text)] hover:bg-[var(--color-card-subtle)] transition cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
        </button>
      )}
      {iconTab && (
        <span className="tone-chip w-6 h-6 rounded-lg flex items-center justify-center shrink-0" aria-hidden="true">
          <FutureNavIcon tab={iconTab} size={14} active />
        </span>
      )}
      <div className="min-w-0 flex-1 flex items-baseline gap-1.5">
        <h2 className="text-sm font-bold text-[var(--color-text-title)] truncate whitespace-nowrap leading-tight">
          {title}
        </h2>
        {subtitle && (
          <span className="text-[11px] text-[var(--color-text-muted)] truncate leading-tight tabular-nums">
            {subtitle}
          </span>
        )}
      </div>
    </div>
    {actions && <div className="flex flex-wrap items-center gap-1.5 shrink-0 max-w-full">{actions}</div>}
  </div>
);

interface MobileHeaderProps {
  activeSchool: School;
  currentUser?: AuthUser | null;
  currentRole: UserRole;
  students?: Student[];
  playerScores?: PlayerScore[];
  lang: AppLanguage;
  setLang?: (lang: AppLanguage) => void;
  isLight?: boolean;
  setThemePalette?: (palette: ThemePalette) => void;
  unreadCount: number;
  coordinationUnreadCount?: number;
  onOpenNotifications?: () => void;
  onOpenProfile: () => void;
  onOpenProfileModal?: () => void;
  onOpenSchoolSwitcher?: () => void;
  onSwitchToDesktopMode?: () => void;
  onOpenOnboardingTutor?: () => void;
  onLogout?: () => void;
  canSwitchAdminTeacherMode?: boolean;
  onSwitchOperationalRole?: (nextRole: 'admin' | 'teacher') => void;
  onToggleGameView?: () => void;
  otherMenuItems?: MobileQuickMenuItem[];
  isIslandActive?: boolean;
  quickWarpTarget?: QuickWarpTarget | null;
  canWarpClassroom?: boolean;
  canWarpIsland?: boolean;
  onQuickWarp?: (target: QuickWarpTarget) => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  activeSchool,
  currentUser,
  currentRole,
  students = [],
  playerScores = [],
  lang,
  setLang,
  isLight = true,
  setThemePalette,
  unreadCount,
  coordinationUnreadCount = 0,
  onOpenNotifications,
  onOpenProfile,
  onOpenProfileModal,
  onOpenSchoolSwitcher,
  onSwitchToDesktopMode,
  onOpenOnboardingTutor,
  onLogout,
  canSwitchAdminTeacherMode = false,
  onSwitchOperationalRole,
  otherMenuItems = [],
  isIslandActive = false,
  quickWarpTarget = null,
  canWarpClassroom = false,
  canWarpIsland = false,
  onQuickWarp,
}) => {
  const [isToolsMenuOpen, setIsToolsMenuOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const toolsMenuRef = useRef<HTMLDivElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const islandTelemetry = useLiveIslandTelemetry({
    schoolId: activeSchool?.id,
    currentUser: currentUser ?? null,
    students,
    playerScores,
  });

  useEffect(() => {
    if (!isToolsMenuOpen && !isAccountMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (isToolsMenuOpen && toolsMenuRef.current && !toolsMenuRef.current.contains(target)) {
        setIsToolsMenuOpen(false);
      }
      if (isAccountMenuOpen && accountMenuRef.current && !accountMenuRef.current.contains(target)) {
        setIsAccountMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsToolsMenuOpen(false);
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isToolsMenuOpen, isAccountMenuOpen]);

  const brandIdentity = resolveBrandIdentity({ organizationType: activeSchool?.organizationType });
  const orgTerms = getOrgTerms(activeSchool?.organizationType, lang);
  const classroomShortLabelTh =
    orgTerms.orgType === 'school'
      ? 'ห้องเรียน'
      : orgTerms.orgType === 'training_center'
        ? 'ห้องอบรม'
        : 'ศูนย์อบรม';
  const classroomShortLabelEn = orgTerms.orgType === 'school' ? 'Classroom' : 'Training';
  const roleLabelMap: Record<UserRole, { th: string; en: string }> = {
    super_admin: { th: getOrgTerms(activeSchool?.organizationType, 'th').roleLabels.super_admin, en: getOrgTerms(activeSchool?.organizationType, 'en').roleLabels.super_admin },
    admin: { th: getOrgTerms(activeSchool?.organizationType, 'th').roleLabels.admin, en: getOrgTerms(activeSchool?.organizationType, 'en').roleLabels.admin },
    teacher: { th: getOrgTerms(activeSchool?.organizationType, 'th').roleLabels.teacher, en: getOrgTerms(activeSchool?.organizationType, 'en').roleLabels.teacher },
    student: { th: getOrgTerms(activeSchool?.organizationType, 'th').roleLabels.student, en: getOrgTerms(activeSchool?.organizationType, 'en').roleLabels.student },
    parent: { th: getOrgTerms(activeSchool?.organizationType, 'th').roleLabels.parent, en: getOrgTerms(activeSchool?.organizationType, 'en').roleLabels.parent },
  };

  const profileDisplayName =
    (lang === 'th' ? currentUser?.fullNameTh : currentUser?.fullNameEn) ||
    currentUser?.fullNameTh ||
    currentUser?.fullNameEn ||
    currentUser?.email ||
    '';
  const profileInitials = profileDisplayName.trim().slice(0, 2).toUpperCase();
  const hasUnread = unreadCount > 0 || coordinationUnreadCount > 0;

  return (
    <header
      className={`sticky top-0 z-40 border-b transition-colors ${
        isIslandActive
          ? 'bg-[#0B1222] border-white/12 text-slate-100'
          : 'app-topbar border-[var(--color-border)]'
      }`}
    >
      <div className="px-2.5 sm:px-5 h-12 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <BaanPakKruLogo size={22} brandVariant={brandIdentity.brandKey} />
          {onOpenSchoolSwitcher && currentRole === 'super_admin' ? (
            <button
              type="button"
              onClick={onOpenSchoolSwitcher}
              className={`inline-flex items-center gap-1 text-xs sm:text-sm font-bold truncate hover:underline cursor-pointer min-w-0 ${
                isIslandActive ? 'text-white' : 'text-[var(--color-text-title)]'
              }`}
            >
              <span className="truncate">{lang === 'th' ? activeSchool.nameTh : activeSchool.nameEn}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
            </button>
          ) : (
            <span
              className={`text-xs sm:text-sm font-bold truncate ${
                isIslandActive ? 'text-white' : 'text-[var(--color-text-title)]'
              }`}
            >
              {lang === 'th' ? activeSchool.nameTh : activeSchool.nameEn}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          {isIslandActive && onQuickWarp && (
            <button
              type="button"
              onClick={() => onQuickWarp('dashboard')}
              className="h-8 px-2.5 rounded-full bg-rose-500/85 hover:bg-rose-500 border border-white/25 text-white text-[11px] font-black inline-flex items-center gap-1 transition cursor-pointer shrink-0 whitespace-nowrap"
              title={lang === 'th' ? 'ออกจากเกม' : 'Exit Game'}
            >
              <LogOut className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'th' ? 'ออกเกม' : 'Exit'}</span>
            </button>
          )}

          {canWarpClassroom && onQuickWarp && currentRole !== 'parent' && (
            <button
              type="button"
              onClick={() =>
                onQuickWarp(
                  !isIslandActive && quickWarpTarget === 'classroom' ? 'dashboard' : 'classroom'
                )
              }
              aria-label={
                !isIslandActive && quickWarpTarget === 'classroom'
                  ? lang === 'th'
                    ? 'กลับหน้าหลัก'
                    : 'Return home'
                  : lang === 'th'
                    ? `ไป${classroomShortLabelTh}`
                    : `Go to ${classroomShortLabelEn.toLowerCase()}`
              }
              aria-current={!isIslandActive && quickWarpTarget === 'classroom' ? 'page' : undefined}
              title={
                !isIslandActive && quickWarpTarget === 'classroom'
                  ? lang === 'th'
                    ? 'กลับหน้าหลัก'
                    : 'Home'
                  : lang === 'th'
                    ? `ไป${classroomShortLabelTh}`
                    : classroomShortLabelEn
              }
              className={`h-7 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 ${
                isIslandActive
                  ? 'bg-white/10 hover:bg-white/20 text-slate-100'
                  : quickWarpTarget === 'classroom'
                    ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-primary)]/30'
                    : 'bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] border border-[var(--color-border)]'
              }`}
            >
              {!isIslandActive && quickWarpTarget === 'classroom' ? (
                <>
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'th' ? 'หน้าหลัก' : 'Home'}</span>
                </>
              ) : (
                <>
                  <MonitorPlay className="w-3.5 h-3.5 shrink-0 text-[var(--color-primary-text)]" />
                  <span className={currentRole === 'student' ? 'hidden sm:inline' : ''}>
                    {lang === 'th' ? classroomShortLabelTh : classroomShortLabelEn}
                  </span>
                </>
              )}
            </button>
          )}

          {canWarpIsland && currentRole !== 'parent' && (
            <CentralHudTelemetry
              telemetry={islandTelemetry}
              lang={lang}
              variant={isIslandActive ? 'island' : 'compact'}
              onWarpToIsland={!isIslandActive && onQuickWarp ? () => onQuickWarp('island') : undefined}
              className={isIslandActive ? '' : 'hidden sm:inline-flex'}
            />
          )}

          {onOpenNotifications && (
            <button
              type="button"
              onClick={() => {
                setIsToolsMenuOpen(false);
                setIsAccountMenuOpen(false);
                onOpenNotifications();
              }}
              className={`relative w-8 h-8 rounded-xl flex items-center justify-center transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                isIslandActive
                  ? 'text-slate-300 hover:text-white hover:bg-white/10'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] hover:bg-[var(--color-card-subtle)]'
              }`}
              aria-label={lang === 'th' ? 'การแจ้งเตือน' : 'Notifications'}
              title={lang === 'th' ? 'การแจ้งเตือน' : 'Notifications'}
            >
              <Bell className="w-[16px] h-[16px]" />
              {hasUnread && (
                <span
                  className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-600 ring-2 ${
                    isIslandActive ? 'ring-[#0B1222]' : 'ring-[var(--color-card)]'
                  }`}
                />
              )}
            </button>
          )}

          {/* 3-Dot Menu: Secondary Functions & Display Preferences */}
          <div ref={toolsMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={isToolsMenuOpen}
              aria-haspopup="menu"
              aria-label={lang === 'th' ? 'ฟังก์ชันอื่นๆ และการตั้งค่า' : 'More functions & settings'}
              title={lang === 'th' ? 'ฟังก์ชันอื่นๆ และการตั้งค่า' : 'More functions & settings'}
              onClick={() => {
                setIsToolsMenuOpen((prev) => !prev);
                setIsAccountMenuOpen(false);
              }}
              className={`relative w-8 h-8 rounded-xl flex items-center justify-center border transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                isToolsMenuOpen
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                  : isIslandActive
                    ? 'border-transparent hover:bg-white/10 text-slate-300 hover:text-white'
                    : 'border-transparent hover:bg-[var(--color-card-subtle)] text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
              }`}
            >
              <MoreVertical className="w-[16px] h-[16px]" />
            </button>

            {isToolsMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 max-h-[80dvh] w-[min(18.5rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-2 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.22)] space-y-1 animate-in fade-in duration-100"
              >
                {otherMenuItems.length > 0 && (
                  <div className="space-y-0.5 pb-1.5">
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {lang === 'th' ? 'ฟังก์ชันอื่นๆ' : 'Other Functions'}
                    </div>
                    {otherMenuItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsToolsMenuOpen(false);
                          item.onClick();
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition cursor-pointer ${
                          item.active
                            ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-text)] font-semibold'
                            : 'text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)]'
                        }`}
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span className="w-4 h-4 flex items-center justify-center shrink-0">
                            {item.icon}
                          </span>
                          <span className="truncate">{item.label}</span>
                        </span>
                        {item.meta && (
                          <span className="text-[11px] font-semibold text-[var(--color-text-muted)] tabular-nums shrink-0">
                            {item.meta}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}

                {(onSwitchToDesktopMode || onOpenOnboardingTutor) && (
                  <div className={`${otherMenuItems.length > 0 ? 'pt-1.5 border-t border-[var(--color-border)]' : ''} space-y-0.5 pb-1`}>
                    <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {lang === 'th' ? 'มุมมองและคู่มือ' : 'View & Guide'}
                    </div>
                    {onSwitchToDesktopMode && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsToolsMenuOpen(false);
                          onSwitchToDesktopMode();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer"
                      >
                        <Laptop className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
                        <span>{lang === 'th' ? 'สลับมุมมองคอมพิวเตอร์' : 'Desktop View'}</span>
                      </button>
                    )}
                    {onOpenOnboardingTutor && currentRole !== 'student' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsToolsMenuOpen(false);
                          onOpenOnboardingTutor();
                        }}
                        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer"
                      >
                        <Sparkles className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
                        <span>{lang === 'th' ? 'ติวเตอร์แนะนำระบบ' : 'System Tutor'}</span>
                      </button>
                    )}
                  </div>
                )}

                {(setThemePalette || setLang) && (
                  <div className="px-3 py-2 border-t border-[var(--color-border)] space-y-2.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {lang === 'th' ? 'การแสดงผล' : 'Display'}
                    </div>
                    {setThemePalette && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[var(--color-text-body)]">
                          {lang === 'th' ? 'ธีมสี' : 'Theme'}
                        </span>
                        <div className="flex items-center p-0.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]">
                          <button
                            type="button"
                            onClick={() => setThemePalette('light_warm')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                              isLight
                                ? 'bg-[var(--color-card)] text-[var(--color-text-title)] shadow-xs'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                            }`}
                          >
                            <Sun className="w-3.5 h-3.5" />
                            <span>{lang === 'th' ? 'สว่าง' : 'Light'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setThemePalette('sapphire')}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition ${
                              !isLight
                                ? 'bg-[var(--color-primary)] text-white shadow-xs'
                                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                            }`}
                          >
                            <Moon className="w-3.5 h-3.5" />
                            <span>{lang === 'th' ? 'มืด' : 'Dark'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                    {setLang && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-medium text-[var(--color-text-body)]">
                          {lang === 'th' ? 'ภาษา' : 'Language'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setLang(lang === 'th' ? 'en' : 'th')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-card)] text-[var(--color-text-title)] text-xs font-semibold cursor-pointer transition"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>{lang === 'th' ? 'ไทย' : 'EN'}</span>
                        </button>
                      </div>
                    )}
                    <div className="pt-0.5">
                      <PWAInstallButton lang={lang} variant="nav" className="w-full justify-center py-2 text-xs" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Single Profile Avatar Trigger (Account Menu) */}
          <div ref={accountMenuRef} className="relative">
            <button
              type="button"
              aria-expanded={isAccountMenuOpen}
              aria-haspopup="menu"
              onClick={() => {
                setIsAccountMenuOpen((prev) => !prev);
                setIsToolsMenuOpen(false);
              }}
              className={`w-8 h-8 flex items-center justify-center rounded-full transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                isAccountMenuOpen ? 'bg-[var(--color-primary-light)]' : 'hover:bg-[var(--color-card-subtle)]'
              }`}
              aria-label={lang === 'th' ? 'บัญชีและโปรไฟล์' : 'Account & Profile'}
              title={profileDisplayName || (lang === 'th' ? 'บัญชีและโปรไฟล์' : 'Account & Profile')}
            >
              {currentUser?.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={profileDisplayName || 'Profile'}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover ring-2 ring-[var(--color-card)] border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                />
              ) : (
                <span className="w-7 h-7 rounded-full ring-2 ring-[var(--color-card)] border border-[var(--color-border)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)] text-[11px] font-bold flex items-center justify-center">
                  {profileInitials || <User className="w-3.5 h-3.5" />}
                </span>
              )}
            </button>

            {isAccountMenuOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 max-h-[80dvh] w-[min(17.5rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-2 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.22)] space-y-1 animate-in fade-in duration-100"
              >
                <div className="flex items-center gap-3 px-3 py-2.5 border-b border-[var(--color-border)] mb-1">
                  {currentUser?.avatarUrl ? (
                    <img
                      src={currentUser.avatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-[var(--color-border)] shrink-0"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full border border-[var(--color-border)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)] text-xs font-bold flex items-center justify-center shrink-0">
                      {profileInitials || <User className="w-4 h-4" />}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--color-text-title)] truncate">
                      {profileDisplayName || (lang === 'th' ? 'ผู้ใช้งาน' : 'User')}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] truncate">
                      {roleLabelMap[currentRole]?.[lang] || currentRole}
                    </p>
                  </div>
                </div>

                {canSwitchAdminTeacherMode && onSwitchOperationalRole && (
                  <div className="px-2 py-2 border-b border-[var(--color-border)] space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--color-text-muted)] px-1">
                      {lang === 'th' ? 'สลับโหมดปฏิบัติงาน' : 'Operational Role Mode'}
                    </p>
                    <div className="grid grid-cols-2 gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          onSwitchOperationalRole('admin');
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 font-bold cursor-pointer transition ${
                          currentRole === 'admin'
                            ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                            : 'text-[var(--color-text-body)] hover:bg-[var(--color-card)] hover:text-[var(--color-text-title)]'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4 shrink-0" />
                        <span>{lang === 'th' ? 'โหมด Admin' : 'Admin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAccountMenuOpen(false);
                          onSwitchOperationalRole('teacher');
                        }}
                        className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 font-bold cursor-pointer transition ${
                          currentRole === 'teacher'
                            ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                            : 'text-[var(--color-text-body)] hover:bg-[var(--color-card)] hover:text-[var(--color-text-title)]'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'th'
                            ? orgTerms.orgType === 'school'
                              ? 'โหมดครู'
                              : orgTerms.leader.split('/')[0].trim()
                            : orgTerms.roleLabels.teacher}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setIsAccountMenuOpen(false);
                    onOpenProfile();
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer"
                >
                  <User className="h-4 w-4 text-[var(--color-text-muted)]" />
                  <span>{lang === 'th' ? 'โปรไฟล์ & บัตรดิจิทัล' : 'Profile & Digital ID'}</span>
                </button>

                {onOpenProfileModal && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setIsAccountMenuOpen(false);
                      onOpenProfileModal();
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] hover:text-[var(--color-text-title)] transition cursor-pointer"
                  >
                    <User className="h-4 w-4 text-[var(--color-text-muted)]" />
                    <span>{lang === 'th' ? 'แก้ไขข้อมูลบัญชี' : 'Edit Account'}</span>
                  </button>
                )}

                {onLogout && (
                  <div className="pt-1.5 mt-1 border-t border-[var(--color-border)]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsAccountMenuOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>{lang === 'th' ? 'ออกจากระบบ' : 'Sign Out'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

interface MobileBottomNavProps {
  activeTab: MobileTab;
  setActiveTab: (tab: MobileTab) => void;
  setActiveGameView: (view: ActiveGameView) => void;
  currentRole: UserRole;
  lang: AppLanguage;
  organizationType?: OrganizationType;
  customMenuLabels?: CustomMenuLabelsMap;
  canSelfCheckin: boolean;
  canViewTimetable: boolean;
  canPlayGames: boolean;
  canAccessHomework: boolean;
  canViewGradesStudent: boolean;
  canOpenPortfolio: boolean;
  pendingLeavesCount: number;
  onResetCheckinToSelfie: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  setActiveTab,
  setActiveGameView,
  currentRole,
  lang,
  organizationType = 'school',
  customMenuLabels,
  canSelfCheckin,
  canViewTimetable,
  canPlayGames,
  canAccessHomework,
  canViewGradesStudent,
  canOpenPortfolio,
  pendingLeavesCount,
  onResetCheckinToSelfie,
}) => {
  const slot1Active = activeTab === 'home';
  const slot2Active =
    currentRole === 'parent'
      ? activeTab === 'attendance_history' || activeTab === 'leave'
      : canSelfCheckin
        ? activeTab === 'checkin' ||
          activeTab === 'student_attendance' ||
          activeTab === 'leave' ||
          activeTab === 'attendance_history'
        : currentRole === 'super_admin'
          ? activeTab === 'executive'
          : canViewTimetable
            ? activeTab === 'timetable'
            : activeTab === 'home';

  const slot3Active =
    currentRole === 'admin'
      ? activeTab === 'admin_quick'
      : currentRole === 'super_admin'
        ? activeTab === 'super_schools'
        : canViewTimetable
          ? activeTab === 'timetable'
          : currentRole === 'student' || currentRole === 'parent'
            ? canAccessHomework
              ? activeTab === 'homework'
              : canViewGradesStudent
                ? activeTab === 'student_grades'
                : canPlayGames
                  ? activeTab === 'games'
                  : activeTab === 'portfolio'
            : activeTab === 'executive';

  const showSchoolMonitorSlot = currentRole === 'teacher' || currentRole === 'admin';
  const showGamesSlot = canPlayGames && currentRole !== 'super_admin' && currentRole !== 'parent';
  const showTailSlot = currentRole !== 'admin' && currentRole !== 'teacher' && !(showSchoolMonitorSlot && showGamesSlot);
  const tailActive = activeTab === 'profile';
  const gamesActive = activeTab === 'games';
  const monitorActive = activeTab === 'school_monitor';
  const labelSizeClass = 'text-[10.5px] leading-none whitespace-nowrap';

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-[var(--color-border)] bg-[var(--color-card)]/94 backdrop-blur-xl shadow-[0_-8px_28px_-14px_rgba(37,99,235,0.18)] px-1 sm:px-2 py-0.5 safe-area-bottom">
      <div className="max-w-lg mx-auto grid grid-flow-col auto-cols-fr gap-0.5 overflow-hidden">
        {/* SLOT 1: HOME */}
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`tone-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer relative ${
            slot1Active
              ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
          }`}
        >
          {currentRole === 'admin' && pendingLeavesCount > 0 && (
            <span className="absolute top-1.5 right-4 w-2 h-2 rounded-full bg-rose-600" />
          )}
          <span
            className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
              slot1Active ? 'tone-chip-solid shadow-xs' : ''
            }`}
          >
            <FutureNavIcon
              tab={currentRole === 'super_admin' ? 'super_admin_console' : 'dashboard'}
              size={17}
              active={slot1Active}
            />
          </span>
          <span className={`${labelSizeClass} truncate max-w-full`}>
            {currentRole === 'super_admin'
              ? lang === 'th'
                ? 'แม่ข่าย'
                : 'Master'
              : getNavLabelOverride('dashboard', organizationType, lang, lang === 'th' ? 'หน้าหลัก' : 'Home', currentRole, customMenuLabels)}
          </span>
        </button>

        {/* SLOT 2: CHECK-IN / LOGS */}
        <button
          type="button"
          onClick={() => {
            if (currentRole === 'parent') {
              setActiveTab('attendance_history');
            } else if (canSelfCheckin) {
              onResetCheckinToSelfie();
              setActiveTab('checkin');
            } else if (currentRole === 'super_admin') {
              setActiveTab('executive');
            } else if (canViewTimetable) {
              setActiveTab('timetable');
            } else {
              setActiveTab('home');
            }
          }}
          className={`tone-2 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
            slot2Active
              ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
          }`}
        >
          <span
            className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
              slot2Active ? 'tone-chip-solid shadow-xs' : ''
            }`}
          >
            <FutureNavIcon
              tab={
                currentRole === 'parent' || canSelfCheckin
                  ? 'attendance'
                  : currentRole === 'super_admin'
                    ? 'executive_monitor'
                    : 'timetable'
              }
              size={17}
              active={slot2Active}
            />
          </span>
          <span className={`${labelSizeClass} truncate max-w-full`}>
            {currentRole === 'parent'
              ? lang === 'th'
                ? 'มาเรียน'
                : 'Logs'
              : !canSelfCheckin
                ? currentRole === 'super_admin'
                  ? lang === 'th'
                    ? 'ภาพรวม'
                    : 'Overview'
                  : canViewTimetable
                    ? getNavLabelOverride('timetable', organizationType, lang, lang === 'th' ? 'ตารางเรียน' : 'Schedule', currentRole, customMenuLabels)
                    : getNavLabelOverride('dashboard', organizationType, lang, lang === 'th' ? 'หน้าหลัก' : 'Home', currentRole, customMenuLabels)
                : lang === 'th'
                  ? 'ลงเวลา'
                  : 'Check-in'}
          </span>
        </button>

        {/* SCHOOL-WIDE ATTENDANCE MONITOR (TEACHER & ADMIN) */}
        {showSchoolMonitorSlot && (
          <button
            type="button"
            onClick={() => setActiveTab('school_monitor')}
            className={`tone-4 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
              monitorActive
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                monitorActive ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon tab="realtime_daily" size={17} active={monitorActive} />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>
              {lang === 'th' ? 'มอนิเตอร์' : 'Monitor'}
            </span>
          </button>
        )}

        {/* SLOT 3: TIMETABLE / ADMIN MANAGE */}
        {currentRole === 'admin' ? (
          <button
            type="button"
            onClick={() => setActiveTab('admin_quick')}
            className={`tone-8 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer relative ${
              slot3Active
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                slot3Active ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon tab="system_settings" size={17} active={slot3Active} />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>{lang === 'th' ? 'จัดการด่วน' : 'Manage'}</span>
          </button>
        ) : currentRole === 'super_admin' ? (
          <button
            type="button"
            onClick={() => setActiveTab('super_schools')}
            className={`tone-8 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
              slot3Active
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                slot3Active ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon tab="super_admin_schools" size={17} active={slot3Active} />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>{lang === 'th' ? 'องค์กร' : 'Organizations'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              if (canViewTimetable) {
                setActiveTab('timetable');
              } else if (currentRole === 'student' || currentRole === 'parent') {
                if (canAccessHomework) setActiveTab('homework');
                else if (canViewGradesStudent) setActiveTab('student_grades');
                else if (canOpenPortfolio) setActiveTab('portfolio');
                else if (canPlayGames && currentRole === 'student') {
                  setActiveTab('games');
                  setActiveGameView('hub');
                } else setActiveTab('profile');
              } else {
                setActiveTab('executive');
              }
            }}
            className={`tone-4 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
              slot3Active
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                slot3Active ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon
                tab={
                  canViewTimetable
                    ? 'timetable'
                    : currentRole === 'student' || currentRole === 'parent'
                      ? canAccessHomework
                        ? 'homework'
                        : 'gradebook'
                      : 'executive_monitor'
                }
                size={17}
                active={slot3Active}
              />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>
              {canViewTimetable
                ? getNavLabelOverride(
                    'timetable',
                    organizationType,
                    lang,
                    currentRole === 'teacher'
                      ? lang === 'th'
                        ? 'ตารางสอน'
                        : 'Schedule'
                      : lang === 'th'
                        ? 'ตารางเรียน'
                        : 'Schedule',
                    currentRole,
                    customMenuLabels
                  )
                : currentRole === 'student' || currentRole === 'parent'
                  ? canAccessHomework
                    ? getNavLabelOverride('homework', organizationType, lang, lang === 'th' ? 'การบ้าน' : 'Tasks', currentRole, customMenuLabels)
                    : canViewGradesStudent
                      ? getNavLabelOverride('gradebook', organizationType, lang, lang === 'th' ? 'เกรด' : 'Grades', currentRole, customMenuLabels)
                      : getNavLabelOverride('portfolio', organizationType, lang, lang === 'th' ? 'ผลงาน' : 'Portfolio', currentRole, customMenuLabels)
                  : getNavLabelOverride('executive_monitor', organizationType, lang, lang === 'th' ? 'ภาพรวม' : 'Overview', currentRole, customMenuLabels)}
            </span>
          </button>
        )}

        {/* SLOT 4: GAMES (Pinned directly on main bottom bar) */}
        {showGamesSlot && (
          <button
            type="button"
            onClick={() => {
              setActiveTab('games');
              setActiveGameView('hub');
            }}
            className={`tone-5 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
              gamesActive
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                gamesActive ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon tab="games" size={17} active={gamesActive} />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>{lang === 'th' ? 'เมือง 3D' : 'LifeTown'}</span>
          </button>
        )}

        {/* SLOT 5: ACCOUNT (Student / Parent / Super Admin; max 5 buttons total) */}
        {showTailSlot && (
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`tone-6 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition cursor-pointer ${
              tailActive
                ? 'bg-[var(--tone-soft)] text-[var(--tone)] font-bold'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center w-7 h-5 rounded-lg mb-0.5 transition ${
                tailActive ? 'tone-chip-solid shadow-xs' : ''
              }`}
            >
              <FutureNavIcon tab="profile" size={17} active={tailActive} />
            </span>
            <span className={`${labelSizeClass} truncate max-w-full`}>
              {lang === 'th' ? 'บัญชี' : 'Account'}
            </span>
          </button>
        )}
      </div>
    </nav>
  );
};
