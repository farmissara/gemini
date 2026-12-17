import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Compass,
  CreditCard,
  FileText,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  History,
  Megaphone,
} from 'lucide-react';
import type { PlayerScore, TimetableDayOverride, TimetableSlot } from '../../types';
import { getLocalDateString } from '../../lib/date';
import { DEFAULT_SCHOOL_PERIODS } from '../../lib/schoolPeriods';
import { resolveMatchedTeacherForUser, slotMatchesLoggedInTeacher } from '../../lib/courseTeacherFilter';
import { isGameEnabledByFeatureFlags, isTabEnabledByFeatureFlags } from '../../lib/schoolFeatureFlags';
import { getModuleTone } from '../../lib/moduleTheme';
import { getNavLabelOverride, getOrgTerms } from '../../lib/orgTerminology';
import { CALENDAR_NOTES_UPDATED_EVENT } from '../../lib/calendarNotes';
import {
  TEACHER_PERIOD_CHECKIN_EVENT,
  findTeacherPeriodCheckin,
  recordTeacherPeriodCheck,
} from '../../lib/teacherPeriodCheckinStore';
import { playNotificationChime } from '../../lib/pushNotifications';
import {
  readSavedNavState,
  syncUrlNavParams,
  writeSavedNavState,
  type HistoryNavSnapshot,
} from '../../features/navigation/navPersistence';
import {
  filterAttendanceForUser,
  filterLeaveRequestsForUser,
  isRestrictedAttendanceViewer,
  resolveLinkedStudentsForUser,
  resolveOwnStudent,
} from '../../lib/attendanceScope';
import {
  filterAnnouncementsForRole,
  filterAssignmentsForPersonalRole,
  filterCoursesForPersonalRole,
  filterTimetableSlotsForPersonalRole,
} from '../../lib/studentDataScope';
import { addCalendarDays, getBangkokClockSnapshot, getCalendarWeekStart } from '../../lib/timetableCalendar';
import { getTimetableSlotsForDate } from '../../lib/timetableDayOverride';
import {
  getHolidayForDate,
  getPublicHolidaySyncStatus,
  getUpcomingHolidays,
  syncPublicHolidaysFromApi,
  type HolidaySyncStatus,
} from '../../lib/thaiHolidays';
import { getSupabaseClient, loadTimetableDayOverridesFromDb } from '../../services/supabase';
import { exitLandscapeGameMode } from '../../lib/screenOrientation';
import { lazyNamedWithRetry } from '../../lib/lazyWithRetry';
import { PageSkeleton } from '../common/PageSkeleton';
import type { CorrectionPrefillSeed } from '../attendance/AttendanceCorrectionHub';
import type { EduGameSubTab } from '../../views/EduBattleGameView';
import type { CityDistrictId } from '../../lib/lifeCityEngine';
import { StudentMobileHome } from '../student/StudentMobileHome';
import { ViewErrorBoundary } from '../common/ViewErrorBoundary';
import { MobileAdminQuickHub, MobileSuperAdminHub } from './MobileRoleWorkspace';
import type { NavTab } from './Sidebar';
import type { QuickWarpTarget } from './QuickWarpHud';
import {
  MobileBottomNav,
  MobileHeader,
  type MobileQuickMenuItem,
} from '../../features/mobile-shell/MobileHeaderAndNav';
import { MobileTeacherParentHome } from '../../features/mobile-shell/MobileTeacherParentHome';
import { EmergencySOSButton } from '../../features/emergency/EmergencySOSButton';
import { EmergencyIncidentAlertModal } from '../../features/emergency/EmergencyIncidentAlertModal';
import {
  MOBILE_TONE_TARGET,
  type ActiveGameView,
  type ExecMetrics,
  type MobileAppShellProps,
  type MobileTab,
} from '../../features/mobile-shell/types';

const GoogleCalendarSyncModal = lazyNamedWithRetry(
  () => import('../GoogleCalendarSyncModal'),
  'GoogleCalendarSyncModal'
);
const TimetablePeriodAttendanceModal = lazyNamedWithRetry(
  () => import('../modals/TimetablePeriodAttendanceModal'),
  'TimetablePeriodAttendanceModal'
);
const MobileAttendanceView = lazyNamedWithRetry(
  () => import('../../views/MobileAttendanceView'),
  'MobileAttendanceView'
);
const AdminDailyDashboardView = lazyNamedWithRetry(
  () => import('../../views/AdminDailyDashboardView'),
  'AdminDailyDashboardView'
);
const MobileExecutiveTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileExecutiveTab'),
  'MobileExecutiveTab'
);
const MobileTeacherGradebookTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileGradebookTabs'),
  'MobileTeacherGradebookTab'
);
const MobileStudentGradesTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileGradebookTabs'),
  'MobileStudentGradesTab'
);
const MobileTimetableTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileTimetableTab'),
  'MobileTimetableTab'
);
const MobileGamesHubTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileGamesHubAndTakeover'),
  'MobileGamesHubTab'
);
const MobileFullscreenGameOverlay = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileGamesHubAndTakeover'),
  'MobileFullscreenGameOverlay'
);
const MobileProfileTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileContentTabs'),
  'MobileProfileTab'
);
const MobileAnnouncementsTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileContentTabs'),
  'MobileAnnouncementsTab'
);
const MobilePortfolioTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileContentTabs'),
  'MobilePortfolioTab'
);
const MobileCareerQuestTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileContentTabs'),
  'MobileCareerQuestTab'
);
const MobileHomeworkTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileHomeworkTab'),
  'MobileHomeworkTab'
);
const MobileAttendanceHistoryTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileCareAndLmsTabs'),
  'MobileAttendanceHistoryTab'
);
const MobileBehaviorSdqTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileCareAndLmsTabs'),
  'MobileBehaviorSdqTab'
);
const MobileInfirmaryTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileCareAndLmsTabs'),
  'MobileInfirmaryTab'
);
const MobileLmsTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileCareAndLmsTabs'),
  'MobileLmsTab'
);
const MobileSchoolMonitorTab = lazyNamedWithRetry(
  () => import('../../features/mobile-shell/MobileSchoolMonitorTab'),
  'MobileSchoolMonitorTab'
);

export type { MobileTab, MobileAppShellProps };

export const MobileAppShell: React.FC<MobileAppShellProps> = ({
  currentUser,
  activeSchool,
  currentRole,
  isSuperAdminSchoolView: _isSuperAdminSchoolView = false,
  lang,
  setLang,
  themePalette,
  setThemePalette,
  onLogout,
  onSwitchToDesktopMode,
  onOpenProfileModal,
  onOpenOnboardingTutor,
  unreadCount = 0,
  onOpenNotifications,
  students,
  teachers = [],
  courses,
  lessons = [],
  grades = [],
  infirmaryVisits = [],
  behaviorRecords = [],
  sdqAssessments = [],
  attendance,
  periodAttendance,
  leaveRequests,
  assignments,
  homeworkSubmissions,
  announcements,
  questions,
  playerScores,
  rewardItems,
  campusGates,
  onRecordAttendance,
  onRecordPeriodAttendance,
  onAddLeaveRequest,
  onUpdateLeaveStatus,
  onEarnRewards,
  onRedeemReward,
  onAddQuestion,
  onImportQuestions,
  onUpdateStudent,
  onUpdateTeacher,
  onUpdateOwnAvatar,
  timetableSlots = [],
  allSchoolTimetableSlots,
  allSchoolCourses,
  allSchoolTeachers,
  allSchoolStudents,
  allSchoolAttendance,
  allSchoolLeaveRequests,
  schoolPeriods = DEFAULT_SCHOOL_PERIODS,
  gradingSystem = activeSchool.gradingSystem || 'thai',
  systemConfig,
  schoolPermissions,
  featureFlags,
  onUpdateGrade,
  onAddGrade,
  schools = [],
  coordinationUnreadCount = 0,
  unclaimedCentralPacksCount: _unclaimedCentralPacksCount = 0,
  onOpenSchoolSwitcher,
  onUpdateSchool,
  onAddAnnouncement,
  onAddHomeworkAssignment,
  onAddHomeworkSubmission,
  onGradeHomeworkSubmission,
  onAddBehaviorRecord,
  onAddSdqAssessment,
  onAddInfirmaryVisit,
  onCompleteLesson,
  onSaveLesson,
  onSubmitAssignment,
  onViewSchool,
  onToggleSchoolStatus,
  onUpdateSchoolFeatureFlags,
  onJumpToDesktopTab,
  initialMobileTab = 'home',
  initialAttendanceSubTab = 'selfie_mobile',
  initialPeriodCourseId,
  initialPeriodNumber,
  initialPeriodDate,
  initialPeriodCode,
  initialPeriodCheckType,
  onBiometricLock,
  portfolioItems = [],
  onAddPortfolioItem,
  onDeletePortfolioItem,
  onUpdateCampusGates,
  onSaveCampusGates,
  onUpdateSchoolCoordinates,
  rewardRedemptions = [],
  onEquipCosmetic,
  onReviewRedemption,
  onCreateCustomReward,
  canSwitchAdminTeacherMode = false,
  onSwitchOperationalRole,
  onToggleGameView,
}) => {
  const [activeTab, setActiveTab] = useState<MobileTab>(() => {
    if (initialPeriodCourseId || initialPeriodNumber || initialMobileTab !== 'home') {
      return initialMobileTab;
    }
    return readSavedNavState(currentUser?.id)?.mobileTab || initialMobileTab;
  });
  const [activeGameView, setActiveGameView] = useState<ActiveGameView>('hub');
  const [arcadeInitialSubTab, setArcadeInitialSubTab] = useState<EduGameSubTab>('hub');
  const [isMobileSubGamePlaying, setIsMobileSubGamePlaying] = useState(false);
  const [farmLaunchTarget, setFarmLaunchTarget] = useState<{
    mode: 'farm' | 'city';
    district?: CityDistrictId;
    nonce: number;
  } | null>(null);
  const [profilePage, setProfilePage] = useState(0);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<typeof announcements[number] | null>(null);
  const [mobilePeriodRosterTarget, setMobilePeriodRosterTarget] = useState<{
    slot: TimetableSlot;
    date: string;
  } | null>(null);

  const openArcadeSubTab = (tab: EduGameSubTab) => {
    setIsMobileSubGamePlaying(tab !== 'hub');
    setArcadeInitialSubTab(tab);
    setActiveGameView('arcade_studio');
  };

  const openLifeCityDistrict = (district?: CityDistrictId) => {
    setFarmLaunchTarget({ mode: 'city', district, nonce: Date.now() });
    setActiveGameView('school_farm');
  };

  useEffect(() => {
    if (activeGameView !== 'arcade_studio') {
      setIsMobileSubGamePlaying(false);
    }
    if (activeGameView === 'hub') {
      void exitLandscapeGameMode();
    }
  }, [activeGameView]);

  // Mobile Timetable & Calendar shared state
  const [bangkokClock, setBangkokClock] = useState(() => getBangkokClockSnapshot());
  const todayBangkokStr = bangkokClock.dateStr;
  const currentBangkokYear = Number(todayBangkokStr.slice(0, 4));
  const todayDayKey = bangkokClock.dayKey;
  const [timetableDayOverrides, setTimetableDayOverrides] = useState<TimetableDayOverride[]>([]);
  const [activeEmergencyIncidentId, setActiveEmergencyIncidentId] = useState<string | null>(null);
  const emergencySeenRef = useRef<Set<string>>(new Set());

  const shouldShowEmergencyIncidentForCurrentRole = (
    row: { target_user_ids?: string[] | null; target_student_ids?: string[] | null }
  ) => {
    if (!currentUser) return false;
    if (['admin', 'super_admin'].includes(currentRole)) return true;
    if (currentRole !== 'teacher') return false;
    const targetUserIds = Array.isArray(row.target_user_ids) ? row.target_user_ids : [];
    return targetUserIds.length === 0 || targetUserIds.includes(currentUser.id);
  };

  const showEmergencyIncidentOnce = (row: {
    id?: string;
    status?: string;
    target_user_ids?: string[] | null;
    target_student_ids?: string[] | null;
  }) => {
    if (!row?.id || row.status !== 'open') return;
    if (!shouldShowEmergencyIncidentForCurrentRole(row)) return;
    if (emergencySeenRef.current.has(row.id)) return;
    emergencySeenRef.current.add(row.id);
    setActiveEmergencyIncidentId(row.id);
  };

  useEffect(() => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) return;
    const handleEmergencyNotification = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      const metadata =
        detail?.metadata && typeof detail.metadata === 'object'
          ? detail.metadata as Record<string, unknown>
          : {};
      const incidentId =
        typeof detail?.incidentId === 'string'
          ? detail.incidentId
          : typeof metadata.incidentId === 'string'
            ? metadata.incidentId
            : null;
      if (incidentId) {
        emergencySeenRef.current.add(incidentId);
        setActiveEmergencyIncidentId(incidentId);
      }
    };
    window.addEventListener('eduverse:notification', handleEmergencyNotification);
    return () => window.removeEventListener('eduverse:notification', handleEmergencyNotification);
  }, [currentRole]);

  useEffect(() => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) return;
    const handleOpenEmergency = (event: Event) => {
      const detail = (event as CustomEvent<Record<string, unknown>>).detail;
      if (typeof detail?.incidentId === 'string') {
        setActiveEmergencyIncidentId(detail.incidentId);
      }
    };
    window.addEventListener('eduverse:open-emergency', handleOpenEmergency);
    return () => window.removeEventListener('eduverse:open-emergency', handleOpenEmergency);
  }, [currentRole]);

  useEffect(() => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) return;
    const client = getSupabaseClient();
    if (!client) return;
    const channel = client
      .channel(`mobile-emergency-incidents:${activeSchool.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'emergency_incidents',
          filter: `school_id=eq.${activeSchool.id}`,
        },
        (payload) => {
          const row = payload.new as {
            id?: string;
            status?: string;
            target_user_ids?: string[] | null;
            target_student_ids?: string[] | null;
          } | undefined;
          if (row) showEmergencyIncidentOnce(row);
        }
      )
      .subscribe();
    return () => {
      void client.removeChannel(channel);
    };
  }, [activeSchool.id, currentRole]);

  useEffect(() => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) return;
    const client = getSupabaseClient();
    if (!client) return;
    let active = true;

    const pollOpenIncidents = async () => {
      const { data, error } = await client
        .from('emergency_incidents')
        .select('id,status,target_user_ids,target_student_ids')
        .eq('school_id', activeSchool.id)
        .eq('status', 'open')
        .order('created_at', { ascending: false })
        .limit(10);
      if (!active) return;
      if (error) {
        console.warn('Could not poll emergency incidents:', error.message);
        return;
      }
      const rows = (data || []) as Array<{
        id: string;
        status: 'open';
        target_user_ids?: string[] | null;
        target_student_ids?: string[] | null;
      }>;
      rows.forEach(showEmergencyIncidentOnce);
    };

    void pollOpenIncidents();
    const intervalId = window.setInterval(() => void pollOpenIncidents(), 3000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [activeSchool.id, currentRole, currentUser?.id]);

  useEffect(() => {
    let active = true;
    setTimetableDayOverrides([]);
    const reload = () => {
      void loadTimetableDayOverridesFromDb(activeSchool.id)
        .then((rows) => {
          if (active) setTimetableDayOverrides(rows);
        })
        .catch((error) => {
          console.warn('Could not load mobile timetable day overrides:', error);
        });
    };
    reload();

    const client = getSupabaseClient();
    const channel = client?.channel(`mobile-timetable-day-overrides:${activeSchool.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'timetable_day_overrides',
          filter: `school_id=eq.${activeSchool.id}`,
        },
        reload,
      )
      .subscribe();

    return () => {
      active = false;
      if (channel) void client?.removeChannel(channel);
    };
  }, [activeSchool.id]);

  const todayDayOverride = timetableDayOverrides.find((override) => override.date === todayBangkokStr) || null;
  const isOpenMakeupDay = Boolean(
    todayDayOverride && !todayDayOverride.isClosed && todayDayOverride.substituteForWeekday,
  );
  const [timetableOnlyMine, setTimetableOnlyMine] = useState<boolean>(currentRole === 'teacher');
  const [mobileTimetableMode, setMobileTimetableMode] = useState<'day' | 'week' | 'grid' | 'calendar'>(
    () => readSavedNavState(currentUser?.id)?.mobileTimetableMode || 'day'
  );

  const [mobileCalendarMonthCursor, setMobileCalendarMonthCursor] = useState<{ year: number; month: number }>(() => ({
    year: Number(todayBangkokStr.slice(0, 4)),
    month: Number(todayBangkokStr.slice(5, 7)) - 1,
  }));
  const [showMobileCalendarSync, setShowMobileCalendarSync] = useState(false);

  const hasMountedMobileNavRef = useRef(false);
  const isPoppingMobileNavRef = useRef(false);

  useEffect(() => {
    if (!currentUser?.id) return;
    writeSavedNavState({
      userId: currentUser.id,
      mobileTab: activeTab,
      mobileTimetableMode,
    });
    const shouldPush = hasMountedMobileNavRef.current && !isPoppingMobileNavRef.current;
    hasMountedMobileNavRef.current = true;
    isPoppingMobileNavRef.current = false;
    syncUrlNavParams({
      mobileTab: activeTab,
      isMobileView: true,
      pushHistory: shouldPush,
    });
  }, [currentUser?.id, activeTab, mobileTimetableMode]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = (event: PopStateEvent) => {
      if (selectedAnnouncement) {
        setSelectedAnnouncement(null);
        syncUrlNavParams({ mobileTab: activeTab, isMobileView: true, pushHistory: true });
        return;
      }
      if (mobilePeriodRosterTarget) {
        setMobilePeriodRosterTarget(null);
        syncUrlNavParams({ mobileTab: activeTab, isMobileView: true, pushHistory: true });
        return;
      }
      if (showMobileCalendarSync) {
        setShowMobileCalendarSync(false);
        syncUrlNavParams({ mobileTab: activeTab, isMobileView: true, pushHistory: true });
        return;
      }
      if (activeGameView !== 'hub') {
        setActiveGameView('hub');
        syncUrlNavParams({ mobileTab: activeTab, isMobileView: true, pushHistory: true });
        return;
      }
      const state = event.state as HistoryNavSnapshot | null;
      const targetMobileTab = state?.mobileTab || (activeTab !== 'home' ? 'home' : undefined);
      if (targetMobileTab && targetMobileTab !== activeTab) {
        isPoppingMobileNavRef.current = true;
        setActiveTab(targetMobileTab);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [
    activeTab,
    activeGameView,
    selectedAnnouncement,
    mobilePeriodRosterTarget,
    showMobileCalendarSync,
  ]);
  const [holidaySyncTick, setHolidaySyncTick] = useState(0);
  const [holidaySyncStatus, setHolidaySyncStatus] = useState<HolidaySyncStatus | null>(() =>
    getPublicHolidaySyncStatus(currentBangkokYear)
  );
  const [isSyncingHolidays, setIsSyncingHolidays] = useState(false);

  // Dynamic Check-in deep-link state
  const [mobileAttendanceInitialSubTab, setMobileAttendanceInitialSubTab] = useState<
    'selfie_mobile' | 'history' | 'leave_request' | 'teacher_proxy' | 'period_checkin' | 'corrections'
  >(initialAttendanceSubTab);
  const [mobileCorrectionPrefill, setMobileCorrectionPrefill] =
    useState<CorrectionPrefillSeed | null>(null);
  const [mobileLeavePrefillDate, setMobileLeavePrefillDate] = useState<string | undefined>(
    undefined
  );
  const [mobilePeriodCourseId, setMobilePeriodCourseId] = useState<string | undefined>(initialPeriodCourseId);
  const [mobilePeriodNumber, setMobilePeriodNumber] = useState<number | undefined>(initialPeriodNumber);
  const [mobilePeriodDate, setMobilePeriodDate] = useState<string | undefined>(initialPeriodDate);
  const [mobilePeriodCheckType, setMobilePeriodCheckType] = useState<'check_in' | 'check_out' | undefined>(
    initialPeriodCheckType
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setBangkokClock(getBangkokClockSnapshot());
    }, 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setMobileAttendanceInitialSubTab(initialAttendanceSubTab);
    setMobilePeriodCourseId(initialPeriodCourseId);
    setMobilePeriodNumber(initialPeriodNumber);
    setMobilePeriodDate(initialPeriodDate);
    setMobilePeriodCheckType(initialPeriodCheckType);
  }, [initialAttendanceSubTab, initialPeriodCourseId, initialPeriodNumber, initialPeriodDate, initialPeriodCheckType]);

  useEffect(() => {
    let cancelled = false;
    const yearsToSync = Array.from(
      new Set([
        mobileCalendarMonthCursor.year,
        currentBangkokYear,
        ...(Number(todayBangkokStr.slice(5, 7)) >= 10 ? [currentBangkokYear + 1] : []),
      ])
    );
    void Promise.all(yearsToSync.map((yr) => syncPublicHolidaysFromApi(yr))).then((results) => {
      if (cancelled) return;
      const primary =
        results.find((r) => r.year === mobileCalendarMonthCursor.year) ||
        results.find((r) => r.year === currentBangkokYear) ||
        results[0];
      if (primary) setHolidaySyncStatus(primary);
      setHolidaySyncTick((v) => v + 1);
    });
    return () => {
      cancelled = true;
    };
  }, [mobileCalendarMonthCursor.year, currentBangkokYear, todayBangkokStr]);

  useEffect(() => {
    const onHolidaysUpdated = () => {
      setHolidaySyncStatus(
        getPublicHolidaySyncStatus(mobileCalendarMonthCursor.year) || getPublicHolidaySyncStatus(currentBangkokYear)
      );
      setHolidaySyncTick((v) => v + 1);
    };
    window.addEventListener('eduverse:holidays-updated', onHolidaysUpdated);
    const noopNotesListener = () => {};
    window.addEventListener(CALENDAR_NOTES_UPDATED_EVENT, noopNotesListener);
    return () => {
      window.removeEventListener('eduverse:holidays-updated', onHolidaysUpdated);
      window.removeEventListener(CALENDAR_NOTES_UPDATED_EVENT, noopNotesListener);
    };
  }, [mobileCalendarMonthCursor.year, currentBangkokYear]);

  const handleManualMobileHolidaySync = async (targetYear = currentBangkokYear) => {
    setIsSyncingHolidays(true);
    try {
      const result = await syncPublicHolidaysFromApi(targetYear, { force: true });
      if (targetYear !== currentBangkokYear + 1 && Number(todayBangkokStr.slice(5, 7)) >= 10) {
        await syncPublicHolidaysFromApi(currentBangkokYear + 1, { force: true });
      }
      setHolidaySyncStatus(result);
      setHolidaySyncTick((v) => v + 1);
    } finally {
      setIsSyncingHolidays(false);
    }
  };

  const isLight = !themePalette?.includes('dark') && themePalette !== 'sapphire';
  const todayStr = getLocalDateString();

  const isRestrictedViewer = isRestrictedAttendanceViewer(currentUser);
  const linkedStudents = useMemo(
    () => (isRestrictedViewer ? resolveLinkedStudentsForUser(currentUser, students) : students),
    [currentUser, isRestrictedViewer, students]
  );
  const ownStudent = resolveOwnStudent(currentUser, students);
  const currentPersonId = ownStudent?.id || currentUser?.id;
  const scopedAttendance = filterAttendanceForUser(attendance, currentUser, students);
  const todayCheckin =
    scopedAttendance.find((a) => a.date === todayStr && a.recordType !== 'check_out') ||
    scopedAttendance.find((a) => a.date === todayStr);
  const todayCheckout = scopedAttendance.find((a) => a.date === todayStr && a.recordType === 'check_out');

  const isModuleEnabled = (tab: NavTab) => isTabEnabledByFeatureFlags(tab, featureFlags, currentRole);

  // Enforce school-level role policies + package feature flags at runtime on mobile
  const canSelfCheckin =
    currentRole !== 'parent' &&
    isModuleEnabled('mobile_checkin') &&
    (currentRole === 'student'
      ? schoolPermissions?.student_self_checkin !== false
      : currentRole === 'teacher'
        ? schoolPermissions?.teacher_attendance !== false
        : true);
  const canPlayGames =
    currentRole !== 'parent' &&
    (currentRole === 'student' ? schoolPermissions?.student_treasure_game !== false : true) &&
    (isModuleEnabled('games') || isModuleEnabled('subject_labs') || isModuleEnabled('boss_raid') || isModuleEnabled('school_farm'));
  const canEditGradesMobile =
    currentRole === 'admin' ||
    currentRole === 'super_admin' ||
    (currentRole === 'teacher' && schoolPermissions?.teacher_grade_entry !== false);
  const canAccessHomework =
    isModuleEnabled('homework') &&
    (currentRole === 'student'
      ? schoolPermissions?.student_submit_homework !== false
      : currentRole === 'teacher'
        ? schoolPermissions?.teacher_homework !== false
        : true);
  const canViewTimetable = isModuleEnabled('timetable');
  const canOpenPortfolio =
    isModuleEnabled('portfolio') &&
    (currentRole !== 'student' || schoolPermissions?.student_upload_portfolio !== false);
  const canOpenCareerQuest = currentRole !== 'parent' && isModuleEnabled('career_quest');
  const canOpenAnnouncements = isModuleEnabled('announcements');
  const canOpenLeave = isModuleEnabled('mobile_checkin') || isModuleEnabled('attendance');
  const canViewDigitalId = isModuleEnabled('student_id_cards');
  const canOpenLms = currentRole !== 'parent' && isModuleEnabled('courses');
  const canOpenBehaviorSdq =
    isModuleEnabled('behavior_sdq') &&
    (currentRole === 'admin' ||
      currentRole === 'super_admin' ||
      (currentRole === 'teacher' && schoolPermissions?.teacher_sdq_screening !== false));
  const canOpenInfirmary =
    isModuleEnabled('infirmary') &&
    (currentRole === 'admin' ||
      currentRole === 'super_admin' ||
      (currentRole === 'teacher' && schoolPermissions?.teacher_infirmary_access !== false));

  const myLeaves = isRestrictedViewer
    ? filterLeaveRequestsForUser(leaveRequests, currentUser, students)
    : leaveRequests;
  const pendingLeavesCount = myLeaves.filter((l) => l.status === 'pending').length;

  const scopedCourses = useMemo(
    () => (isRestrictedViewer ? filterCoursesForPersonalRole(courses, currentUser, students) : courses),
    [courses, currentUser, isRestrictedViewer, students]
  );
  const scopedLessons = useMemo(() => {
    if (!isRestrictedViewer) return lessons;
    const courseIds = new Set(scopedCourses.map((c) => c.id));
    return lessons.filter((l) => courseIds.has(l.courseId));
  }, [isRestrictedViewer, lessons, scopedCourses]);
  const linkedStudentIds = useMemo(() => new Set(linkedStudents.map((s) => s.id)), [linkedStudents]);
  const scopedPeriodAttendance = useMemo(
    () =>
      isRestrictedViewer
        ? periodAttendance.filter(
            (rec) => linkedStudentIds.has(rec.studentId) || (currentUser?.id && rec.studentId === currentUser.id)
          )
        : periodAttendance,
    [isRestrictedViewer, periodAttendance, linkedStudentIds, currentUser?.id]
  );
  const scopedTimetableSlots = useMemo(
    () =>
      isRestrictedViewer
        ? filterTimetableSlotsForPersonalRole(timetableSlots, currentUser, students, scopedCourses)
        : timetableSlots,
    [timetableSlots, currentUser, isRestrictedViewer, students, scopedCourses]
  );
  const scopedAssignments = useMemo(
    () =>
      isRestrictedViewer
        ? filterAssignmentsForPersonalRole(assignments, scopedCourses, currentUser)
        : assignments,
    [assignments, scopedCourses, currentUser, isRestrictedViewer]
  );
  const scopedAnnouncements = useMemo(
    () => filterAnnouncementsForRole(announcements, currentUser),
    [announcements, currentUser]
  );

  const timetableScopeCourses = isRestrictedViewer ? scopedCourses : (allSchoolCourses ?? courses);
  const timetableScopeTeachers = isRestrictedViewer ? teachers : (allSchoolTeachers ?? teachers);
  const timetableScopeStudents = isRestrictedViewer ? students : (allSchoolStudents ?? students);
  const timetableScopeSlots = isRestrictedViewer
    ? scopedTimetableSlots
    : (allSchoolTimetableSlots ?? timetableSlots);

  const matchedTeacher = useMemo(
    () =>
      currentRole === 'teacher' || currentRole === 'admin' || currentRole === 'super_admin'
        ? resolveMatchedTeacherForUser(currentUser, timetableScopeTeachers)
        : undefined,
    [currentRole, currentUser, timetableScopeTeachers]
  );
  const teacherFullName = currentUser?.fullNameTh || currentUser?.fullNameEn || '';
  const todayMySlots = useMemo(() => {
    return getTimetableSlotsForDate(timetableScopeSlots, todayBangkokStr, todayDayOverride)
      .filter((s) => {
        if (currentRole === 'teacher') {
          return slotMatchesLoggedInTeacher(s, currentUser, matchedTeacher, timetableScopeCourses);
        }
        return true;
      })
      .slice()
      .sort((a, b) => a.periodNumber - b.periodNumber);
  }, [
    timetableScopeSlots,
    todayBangkokStr,
    todayDayOverride,
    currentRole,
    currentUser,
    matchedTeacher,
    timetableScopeCourses,
  ]);

  const todayHoliday = useMemo(
    () => (holidaySyncTick >= 0 ? getHolidayForDate(todayBangkokStr, activeSchool.id) : null),
    [holidaySyncTick, todayBangkokStr, activeSchool.id]
  );
  const upcomingHoliday = useMemo(
    () =>
      holidaySyncTick >= 0
        ? getUpcomingHolidays(todayBangkokStr, 10, activeSchool.id).find((h) => h.date !== todayBangkokStr) || null
        : null,
    [holidaySyncTick, todayBangkokStr, activeSchool.id]
  );

  const [teacherPeriodTick, setTeacherPeriodTick] = useState(0);
  useEffect(() => {
    const onUpdated = () => setTeacherPeriodTick((t) => t + 1);
    window.addEventListener(TEACHER_PERIOD_CHECKIN_EVENT, onUpdated);
    return () => window.removeEventListener(TEACHER_PERIOD_CHECKIN_EVENT, onUpdated);
  }, []);

  const openPeriodCheckinFromSlot = (
    slot: TimetableSlot,
    dateValue: string,
    checkType: 'check_in' | 'check_out'
  ) => {
    const matchedCourse = timetableScopeCourses.find(
      (c) =>
        (slot.courseId && c.id === slot.courseId) ||
        (Boolean(slot.courseCode && c.code) &&
          c.code.trim().toLowerCase() === slot.courseCode.trim().toLowerCase())
    );
    const resolvedCourseId = slot.courseId || matchedCourse?.id || slot.courseCode;
    if (currentRole === 'teacher') {
      const teacherKey = matchedTeacher?.id || currentUser?.id || 'usr-teacher';
      const teacherDisplay =
        currentUser?.fullNameTh || currentUser?.fullNameEn || matchedTeacher?.fullNameTh || getOrgTerms(activeSchool?.organizationType, lang).leader;
      recordTeacherPeriodCheck({
        schoolId: activeSchool.id,
        teacherId: teacherKey,
        teacherName: teacherDisplay,
        courseId: resolvedCourseId,
        courseCode: slot.courseCode,
        periodNumber: slot.periodNumber,
        date: dateValue,
        checkType,
      });
      playNotificationChime();
    }
    setMobileAttendanceInitialSubTab('period_checkin');
    setMobilePeriodCourseId(resolvedCourseId);
    setMobilePeriodNumber(slot.periodNumber);
    setMobilePeriodDate(dateValue);
    setMobilePeriodCheckType(checkType);
    setActiveTab('checkin');
  };

  const openStudentAttendance = () => {
    setMobileAttendanceInitialSubTab('teacher_proxy');
    setMobilePeriodCourseId(undefined);
    setMobilePeriodNumber(undefined);
    setMobilePeriodDate(undefined);
    setMobilePeriodCheckType(undefined);
    setActiveTab('student_attendance');
  };

  const getSlotTodayCheckStatus = (slot: TimetableSlot, dateValue: string) => {
    void teacherPeriodTick;
    const resolvedCourseId =
      slot.courseId || scopedCourses.find((c) => c.code === slot.courseCode)?.id || slot.courseCode;
    const matches = periodAttendance.filter(
      (rec) =>
        rec.date === dateValue &&
        rec.periodNumber === slot.periodNumber &&
        (rec.courseId === resolvedCourseId || rec.courseCode === slot.courseCode)
    );
    const teacherRec =
      currentRole === 'teacher'
        ? findTeacherPeriodCheckin({
            schoolId: activeSchool.id,
            teacherId: matchedTeacher?.id || currentUser?.id || 'usr-teacher',
            courseId: resolvedCourseId,
            courseCode: slot.courseCode,
            periodNumber: slot.periodNumber,
            date: dateValue,
          })
        : undefined;
    return {
      hasCheckIn:
        Boolean(teacherRec?.checkInTime) ||
        matches.some((m) => (m.recordType || 'check_in') === 'check_in'),
      hasCheckOut:
        Boolean(teacherRec?.checkOutTime) ||
        matches.some((m) => m.recordType === 'check_out'),
    };
  };

  const myCompletedSubmissions = new Set(
    homeworkSubmissions.filter((h) => currentPersonId && h.studentId === currentPersonId).map((h) => h.assignmentId)
  );
  const pendingHomeworkCount = scopedAssignments.filter(
    (a) =>
      a.status !== 'closed' &&
      !myCompletedSubmissions.has(a.id) &&
      !(currentPersonId && a.submittedStudentIds?.includes(currentPersonId))
  ).length;

  const currentScore: PlayerScore = playerScores.find((p) => p.userId === currentUser?.id) || {
    userId: currentUser?.id || 'guest',
    schoolId: activeSchool?.id,
    name:
      (lang === 'th' ? currentUser?.fullNameTh : currentUser?.fullNameEn) ||
      currentUser?.fullNameTh ||
      currentUser?.email ||
      (lang === 'th' ? 'ผู้เล่น' : 'Player'),
    role: currentRole === 'student' ? 'student' : 'teacher',
    avatarUrl: currentUser?.avatarUrl || '',
    exp: 0,
    gems: 0,
    rankTitle: lang === 'th' ? 'ผู้เริ่มต้น' : 'Beginner',
    battleWins: 0,
    streak: 0,
    dailyStreak: 0,
    equippedFrameId: 'frame-default',
    unlockedItemIds: [],
  };

  const myOwnPortfolioCount = useMemo(() => {
    if (!currentUser) return 0;
    return portfolioItems.filter(
      (item) => item.ownerId === currentUser.id || (ownStudent && item.ownerId === ownStudent.id)
    ).length;
  }, [portfolioItems, currentUser, ownStudent]);

  const canViewGradesStudent =
    isModuleEnabled('gradebook') &&
    (currentRole === 'student' ? schoolPermissions?.student_view_grades !== false : true);

  useEffect(() => {
    const blockedTab =
      (activeTab === 'checkin' && !canSelfCheckin) ||
      (activeTab === 'student_attendance' && (currentRole !== 'teacher' || !canSelfCheckin)) ||
      (activeTab === 'leave' && !canOpenLeave) ||
      (activeTab === 'attendance_history' && !canOpenLeave && !canSelfCheckin && currentRole !== 'parent') ||
      (activeTab === 'gradebook' && (!isModuleEnabled('gradebook') || currentRole === 'student' || currentRole === 'parent')) ||
      (activeTab === 'student_grades' && !canViewGradesStudent) ||
      (activeTab === 'portfolio' && !canOpenPortfolio) ||
      (activeTab === 'career_quest' && !canOpenCareerQuest) ||
      (activeTab === 'timetable' && !canViewTimetable) ||
      (activeTab === 'games' && !canPlayGames) ||
      (activeTab === 'homework' && !canAccessHomework) ||
      (activeTab === 'announcements' && !canOpenAnnouncements) ||
      (activeTab === 'behavior_sdq' && !canOpenBehaviorSdq) ||
      (activeTab === 'infirmary' && !canOpenInfirmary) ||
      (activeTab === 'lms' && !canOpenLms) ||
      (activeTab === 'executive' && !['admin', 'super_admin', 'teacher'].includes(currentRole)) ||
      (activeTab === 'admin_quick' && currentRole !== 'admin') ||
      (activeTab === 'school_monitor' && currentRole !== 'teacher' && currentRole !== 'admin');
    if (blockedTab) {
      setActiveTab('home');
    }
  }, [
    activeTab,
    canSelfCheckin,
    currentRole,
    canOpenLeave,
    canViewGradesStudent,
    canOpenPortfolio,
    canOpenCareerQuest,
    canViewTimetable,
    canPlayGames,
    canAccessHomework,
    canOpenAnnouncements,
    canOpenBehaviorSdq,
    canOpenInfirmary,
    canOpenLms,
    featureFlags,
  ]);

  useEffect(() => {
    if (activeGameView === 'hub') return;
    const blockedGame =
      currentRole === 'parent' ||
      (activeGameView === 'arcade_studio' && !isModuleEnabled('games')) ||
      (activeGameView === 'battle_royale_3d' &&
        (!isModuleEnabled('games') || !isGameEnabledByFeatureFlags('battle_royale_3d', featureFlags, currentRole))) ||
      (activeGameView === '1v1_arena' &&
        (!isModuleEnabled('games') || !isGameEnabledByFeatureFlags('arena_1v1', featureFlags, currentRole))) ||
      (activeGameView === 'school_farm' && !isModuleEnabled('school_farm')) ||
      (activeGameView === 'boss_raid' && !isModuleEnabled('boss_raid')) ||
      (activeGameView === 'subject_labs' && !isModuleEnabled('subject_labs')) ||
      (activeGameView === 'hall_of_fame' && !isModuleEnabled('hall_of_fame'));
    if (blockedGame) {
      setActiveGameView('hub');
    }
  }, [activeGameView, featureFlags, currentRole]);

  const execMetrics = useMemo<ExecMetrics>(() => {
    const today = getLocalDateString();
    const todayRecords = attendance.filter((a) => a.date === today);
    const totalStudents = students.length || 1;
    const presentCount = todayRecords.filter((a) => a.status === 'present').length;
    const lateCount = todayRecords.filter((a) => a.status === 'late').length;
    const absentCount = todayRecords.filter((a) => a.status === 'absent').length;
    const leaveCount = todayRecords.filter((a) => a.status === 'leave').length;
    const attendanceRate = Math.min(100, Math.round(((presentCount + lateCount) / totalStudents) * 100));

    const validGpas = students.map((s) => s.gpa).filter((g) => g > 0);
    const avgGpa =
      validGpas.length > 0 ? (validGpas.reduce((a, b) => a + b, 0) / validGpas.length).toFixed(2) : '3.45';
    const honorCount = students.filter((s) => s.gpa >= 3.5).length;

    const todayInfirmary = infirmaryVisits.filter((v) => v.visitDate === today || !v.visitDate).length;

    const riskCount = sdqAssessments.filter(
      (s) => s.overallStatus === 'risk' || s.overallStatus === 'problem' || (s.totalDifficultiesScore ?? 0) >= 16
    ).length;

    return {
      attendanceRate,
      presentCount,
      lateCount,
      absentCount,
      leaveCount,
      avgGpa,
      honorCount,
      todayInfirmary,
      riskCount,
      totalStudents: students.length,
      totalTeachers: teachers.length,
      totalCourses: courses.length,
    };
  }, [attendance, students, teachers, courses, infirmaryVisits, sdqAssessments]);

  const orgTerms = getOrgTerms(activeSchool?.organizationType, lang);
  const mobileOtherMenuItems = useMemo<MobileQuickMenuItem[]>(() => {
    const items: MobileQuickMenuItem[] = [];
    const customMenuLabels = featureFlags?.customMenuLabels;
    const isSchoolOrg = orgTerms.orgType === 'school';
    const slot3IsTimetable =
      currentRole !== 'admin' && currentRole !== 'super_admin' && canViewTimetable;
    const slot3IsHomework =
      currentRole === 'student' && !canViewTimetable && canAccessHomework;
    const slot3IsStudentGrades =
      currentRole === 'student' && !canViewTimetable && !canAccessHomework && canViewGradesStudent;
    const slot3IsGames =
      currentRole === 'student' && !canViewTimetable && !canAccessHomework && !canViewGradesStudent && canPlayGames;
    const slot3IsPortfolio =
      currentRole === 'student' && !canViewTimetable && !canAccessHomework && !canViewGradesStudent && !canPlayGames;
    const slot3IsExecutive =
      currentRole !== 'admin' && currentRole !== 'super_admin' && currentRole !== 'student' && !canViewTimetable;

    if (currentRole === 'teacher') {
      if (canAccessHomework) {
        items.push({
          id: 'homework',
          label: getNavLabelOverride('homework', activeSchool?.organizationType, lang, lang === 'th' ? 'การบ้าน / ตรวจงาน' : 'Homework', currentRole, customMenuLabels),
          meta: scopedAssignments.length > 0 ? `${scopedAssignments.length}` : undefined,
          icon: <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
          active: activeTab === 'homework',
          onClick: () => setActiveTab('homework'),
        });
      }
      if (canOpenLms) {
        items.push({
          id: 'lms',
          label: getNavLabelOverride('lms_classroom', activeSchool?.organizationType, lang, lang === 'th' ? 'ห้องเรียน LMS' : 'LMS Classroom', currentRole, customMenuLabels),
          meta: scopedLessons.length > 0 ? `${scopedLessons.length}` : undefined,
          icon: <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
          active: activeTab === 'lms',
          onClick: () => setActiveTab('lms'),
        });
      }
      if (isModuleEnabled('gradebook')) {
        items.push({
          id: 'gradebook',
          label: getNavLabelOverride('gradebook', activeSchool?.organizationType, lang, lang === 'th' ? 'คะแนน & ปพ.' : 'Gradebook', currentRole, customMenuLabels),
          icon: <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
          active: activeTab === 'gradebook',
          onClick: () => setActiveTab('gradebook'),
        });
      }
      if (canOpenLeave) {
        items.push({
          id: 'leave',
          label: lang === 'th' ? 'ยื่นใบลา / อนุมัติลา' : 'Leave Requests',
          meta: pendingLeavesCount > 0 ? `${pendingLeavesCount}` : undefined,
          icon: <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
          active: activeTab === 'leave',
          onClick: () => setActiveTab('leave'),
        });
      }
      if (canOpenBehaviorSdq) {
        items.push({
          id: 'behavior_sdq',
          label: getNavLabelOverride('behavior_sdq', activeSchool?.organizationType, lang, lang === 'th' ? 'พฤติกรรม SDQ' : 'Behavior & SDQ', currentRole, customMenuLabels),
          meta: execMetrics.riskCount > 0 ? `${execMetrics.riskCount}` : undefined,
          icon: <HeartHandshake className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
          active: activeTab === 'behavior_sdq',
          onClick: () => setActiveTab('behavior_sdq'),
        });
      }
      if (canOpenInfirmary) {
        items.push({
          id: 'infirmary',
          label: getNavLabelOverride('infirmary', activeSchool?.organizationType, lang, lang === 'th' ? 'ห้องพยาบาล' : 'Infirmary', currentRole, customMenuLabels),
          meta: execMetrics.todayInfirmary > 0 ? `${execMetrics.todayInfirmary}` : undefined,
          icon: <HeartPulse className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
          active: activeTab === 'infirmary',
          onClick: () => setActiveTab('infirmary'),
        });
      }
      if (!slot3IsExecutive) {
        items.push({
          id: 'executive',
          label: getNavLabelOverride('dashboard', activeSchool?.organizationType, lang, lang === 'th' ? 'ภาพรวมโรงเรียน' : 'School Overview', 'admin', customMenuLabels),
          meta: `${execMetrics.attendanceRate}%`,
          icon: <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
          active: activeTab === 'executive',
          onClick: () => setActiveTab('executive'),
        });
      }
      if (canOpenCareerQuest) {
        items.push({
          id: 'career_quest',
          label: 'Career Quest AI',
          icon: <Compass className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
          active: activeTab === 'career_quest',
          onClick: () => setActiveTab('career_quest'),
        });
      }
    } else if (currentRole === 'student') {
      if (canAccessHomework && !slot3IsHomework) {
        items.push({
          id: 'homework',
          label: getNavLabelOverride('homework', activeSchool?.organizationType, lang, lang === 'th' ? 'การบ้าน' : 'Homework', currentRole, customMenuLabels),
          meta: pendingHomeworkCount > 0 ? `${pendingHomeworkCount}` : undefined,
          icon: <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
          active: activeTab === 'homework',
          onClick: () => setActiveTab('homework'),
        });
      }
      if (canOpenLms) {
        items.push({
          id: 'lms',
          label: getNavLabelOverride('lms_classroom', activeSchool?.organizationType, lang, lang === 'th' ? 'ห้องเรียน LMS' : 'LMS Classroom', currentRole, customMenuLabels),
          meta: scopedLessons.length > 0 ? `${scopedLessons.length}` : undefined,
          icon: <BookOpen className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
          active: activeTab === 'lms',
          onClick: () => setActiveTab('lms'),
        });
      }
      if (canViewGradesStudent && !slot3IsStudentGrades) {
        items.push({
          id: 'student_grades',
          label: isSchoolOrg ? (lang === 'th' ? 'ผลการเรียน' : 'Grades') : orgTerms.evaluation,
          icon: <GraduationCap className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
          active: activeTab === 'student_grades',
          onClick: () => setActiveTab('student_grades'),
        });
      }
      if (canOpenPortfolio && !slot3IsPortfolio) {
        items.push({
          id: 'portfolio',
          label: isSchoolOrg ? (lang === 'th' ? 'ผลงานของฉัน' : 'Portfolio') : orgTerms.portfolioTitle,
          meta: myOwnPortfolioCount > 0 ? `${myOwnPortfolioCount}` : undefined,
          icon: <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
          active: activeTab === 'portfolio',
          onClick: () => setActiveTab('portfolio'),
        });
      }
      if (canOpenLeave) {
        items.push({
          id: 'leave',
          label: lang === 'th' ? 'ยื่นใบลา' : 'Leave Request',
          meta: pendingLeavesCount > 0 ? `${pendingLeavesCount}` : undefined,
          icon: <FileText className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
          active: activeTab === 'leave',
          onClick: () => setActiveTab('leave'),
        });
      }
      items.push({
        id: 'attendance_history',
        label: isSchoolOrg ? (lang === 'th' ? 'ประวัติมาเรียน' : 'Attendance History') : (lang === 'th' ? 'ประวัติลงเวลา' : 'Attendance History'),
        icon: <History className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
        active: activeTab === 'attendance_history',
        onClick: () => setActiveTab('attendance_history'),
      });
      if (canOpenCareerQuest) {
        items.push({
          id: 'career_quest',
          label: 'Career Quest AI',
          icon: <Compass className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
          active: activeTab === 'career_quest',
          onClick: () => setActiveTab('career_quest'),
        });
      }
      if (canViewDigitalId) {
        items.push({
          id: 'digital_id',
          label: getNavLabelOverride('student_id_cards', activeSchool?.organizationType, lang, lang === 'th' ? 'บัตรนักเรียนดิจิทัล' : 'Digital ID', currentRole, customMenuLabels),
          icon: <CreditCard className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
          active: activeTab === 'profile' && profilePage === 0,
          onClick: () => {
            setProfilePage(0);
            setActiveTab('profile');
          },
        });
      }
    } else if (currentRole === 'parent') {
      if (canOpenLeave) {
        items.push({
          id: 'leave',
          label: isSchoolOrg ? (lang === 'th' ? 'ยื่นใบลาให้บุตรหลาน' : 'Submit Leave Request') : (lang === 'th' ? `ยื่นใบลา (${orgTerms.member})` : 'Submit Leave Request'),
          meta: pendingLeavesCount > 0 ? `${pendingLeavesCount}` : undefined,
          icon: <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
          active: activeTab === 'leave',
          onClick: () => setActiveTab('leave'),
        });
      }
      if (canViewGradesStudent) {
        items.push({
          id: 'student_grades',
          label: isSchoolOrg ? (lang === 'th' ? 'ผลการเรียนบุตรหลาน' : "Child's Grades") : orgTerms.evaluation,
          icon: <GraduationCap className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />,
          active: activeTab === 'student_grades',
          onClick: () => setActiveTab('student_grades'),
        });
      }
      if (canAccessHomework) {
        items.push({
          id: 'homework',
          label: isSchoolOrg ? (lang === 'th' ? 'การบ้านบุตรหลาน' : "Child's Homework") : orgTerms.task,
          meta: pendingHomeworkCount > 0 ? `${pendingHomeworkCount}` : undefined,
          icon: <BookOpen className="w-4 h-4 text-violet-600 dark:text-violet-400" />,
          active: activeTab === 'homework',
          onClick: () => setActiveTab('homework'),
        });
      }
      if (canOpenPortfolio) {
        items.push({
          id: 'portfolio',
          label: isSchoolOrg ? (lang === 'th' ? 'ผลงานบุตรหลาน' : "Child's Portfolio") : orgTerms.portfolioTitle,
          icon: <Award className="w-4 h-4 text-amber-600 dark:text-amber-400" />,
          active: activeTab === 'portfolio',
          onClick: () => setActiveTab('portfolio'),
        });
      }
      if (canViewDigitalId) {
        items.push({
          id: 'digital_id',
          label: getNavLabelOverride('student_id_cards', activeSchool?.organizationType, lang, lang === 'th' ? 'บัตรนักเรียนดิจิทัล' : 'Digital ID', currentRole, customMenuLabels),
          icon: <CreditCard className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
          active: activeTab === 'profile' && profilePage === 0,
          onClick: () => {
            setProfilePage(0);
            setActiveTab('profile');
          },
        });
      }
    } else if (currentRole === 'admin') {
      items.push({
        id: 'executive',
        label: getNavLabelOverride('dashboard', activeSchool?.organizationType, lang, lang === 'th' ? 'ภาพรวมโรงเรียน' : 'School Overview', 'admin', customMenuLabels),
        meta: `${execMetrics.attendanceRate}%`,
        icon: <BarChart3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />,
        active: activeTab === 'executive',
        onClick: () => setActiveTab('executive'),
      });
      if (canViewTimetable && !slot3IsTimetable) {
        items.push({
          id: 'timetable',
          label: getNavLabelOverride('timetable', activeSchool?.organizationType, lang, lang === 'th' ? 'ตารางสอน' : 'Timetable', currentRole, customMenuLabels),
          icon: <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
          active: activeTab === 'timetable',
          onClick: () => setActiveTab('timetable'),
        });
      }
      if (canOpenBehaviorSdq) {
        items.push({
          id: 'behavior_sdq',
          label: getNavLabelOverride('behavior_sdq', activeSchool?.organizationType, lang, lang === 'th' ? 'พฤติกรรม SDQ' : 'Behavior & SDQ', currentRole, customMenuLabels),
          icon: <HeartHandshake className="w-4 h-4 text-rose-600 dark:text-rose-400" />,
          active: activeTab === 'behavior_sdq',
          onClick: () => setActiveTab('behavior_sdq'),
        });
      }
      if (canOpenInfirmary) {
        items.push({
          id: 'infirmary',
          label: getNavLabelOverride('infirmary', activeSchool?.organizationType, lang, lang === 'th' ? 'ห้องพยาบาล' : 'Infirmary', currentRole, customMenuLabels),
          icon: <HeartPulse className="w-4 h-4 text-teal-600 dark:text-teal-400" />,
          active: activeTab === 'infirmary',
          onClick: () => setActiveTab('infirmary'),
        });
      }
    }

    if (canOpenAnnouncements) {
      items.push({
        id: 'announcements',
        label: getNavLabelOverride('announcements', activeSchool?.organizationType, lang, lang === 'th' ? 'ประกาศและข่าวสาร' : 'Announcements', currentRole, customMenuLabels),
        meta: scopedAnnouncements.length > 0 ? `${scopedAnnouncements.length}` : undefined,
        icon: <Megaphone className="w-4 h-4 text-sky-600 dark:text-sky-400" />,
        active: activeTab === 'announcements',
        onClick: () => setActiveTab('announcements'),
      });
    }

    return items;
  }, [
    activeSchool?.organizationType,
    activeTab,
    canAccessHomework,
    canOpenAnnouncements,
    canOpenBehaviorSdq,
    canOpenCareerQuest,
    canOpenInfirmary,
    canOpenLeave,
    canOpenLms,
    canOpenPortfolio,
    canPlayGames,
    canViewDigitalId,
    canViewGradesStudent,
    canViewTimetable,
    currentRole,
    execMetrics.attendanceRate,
    execMetrics.riskCount,
    execMetrics.todayInfirmary,
    featureFlags,
    lang,
    myOwnPortfolioCount,
    orgTerms.evaluation,
    orgTerms.guardian,
    orgTerms.member,
    orgTerms.portfolioTitle,
    orgTerms.task,
    pendingHomeworkCount,
    pendingLeavesCount,
    profilePage,
    scopedAnnouncements.length,
    scopedAssignments.length,
    scopedLessons.length,
  ]);

  const canWarpMobileClassroom =
    currentRole !== 'parent' && (canOpenLms || canViewTimetable);
  const canWarpMobileIsland =
    currentRole !== 'parent' && canPlayGames && isModuleEnabled('games');

  const mobileQuickWarpTarget: QuickWarpTarget | null =
    activeGameView === 'school_farm'
      ? 'school_farm'
      : activeGameView === 'arcade_studio'
      ? 'island'
      : activeTab === 'lms' || (activeTab === 'timetable' && !canOpenLms)
        ? 'classroom'
        : activeTab === 'home'
          ? 'dashboard'
          : null;

  const handleMobileQuickWarp = (target: QuickWarpTarget) => {
    if (target === 'dashboard') {
      setFarmLaunchTarget(null);
      setActiveGameView('hub');
      setActiveTab('home');
      return;
    }
    if (target === 'classroom') {
      setFarmLaunchTarget(null);
      setActiveGameView('hub');
      setActiveTab(canOpenLms ? 'lms' : 'timetable');
      return;
    }
    if (target === 'school_farm') {
      if (isModuleEnabled('school_farm')) openLifeCityDistrict();
      return;
    }
    if (canWarpMobileIsland) {
      openArcadeSubTab('hub');
    }
  };

  const renderSharedMobileHeader = (isIslandMode: boolean) => (
    <MobileHeader
      activeSchool={activeSchool}
      currentUser={currentUser}
      currentRole={currentRole}
      students={students}
      playerScores={playerScores}
      lang={lang}
      setLang={setLang}
      isLight={isLight}
      setThemePalette={setThemePalette}
      unreadCount={unreadCount}
      coordinationUnreadCount={coordinationUnreadCount}
      onOpenNotifications={onOpenNotifications}
      onOpenProfile={() => {
        setActiveGameView('hub');
        setProfilePage(canViewDigitalId ? 0 : 1);
        setActiveTab('profile');
      }}
      onOpenProfileModal={onOpenProfileModal}
      onOpenSchoolSwitcher={onOpenSchoolSwitcher}
      onSwitchToDesktopMode={onSwitchToDesktopMode}
      onOpenOnboardingTutor={onOpenOnboardingTutor}
      onLogout={onLogout}
      canSwitchAdminTeacherMode={canSwitchAdminTeacherMode}
      onSwitchOperationalRole={
        onSwitchOperationalRole
          ? (nextRole) => {
              onSwitchOperationalRole(nextRole);
              if (nextRole !== currentRole) {
                setActiveGameView('hub');
                setActiveTab('home');
              }
            }
          : undefined
      }
      onToggleGameView={onToggleGameView}
      otherMenuItems={mobileOtherMenuItems}
      isIslandActive={isIslandMode}
      quickWarpTarget={mobileQuickWarpTarget}
      canWarpClassroom={canWarpMobileClassroom}
      canWarpIsland={canWarpMobileIsland}
      onQuickWarp={handleMobileQuickWarp}
    />
  );

  return (
    <div
      className={`${getModuleTone(MOBILE_TONE_TARGET[activeTab])} mobile-app-workspace h-full min-h-0 flex flex-col overflow-hidden app-workspace text-[var(--color-text-body)] pb-[52px] sm:pb-14 select-none`}
    >
      {/* 1. CLEAN PERSISTENT CENTRALIZED MOBILE HEADER */}
      {renderSharedMobileHeader(false)}

      {/* 2. MAIN ACTIVE VIEW CONTAINER (Compact mobile padding) */}
      <main
        className={`flex-1 min-h-0 w-full max-w-lg md:max-w-3xl lg:max-w-4xl mx-auto ${
          activeTab === 'checkin' || activeTab === 'leave' || activeTab === 'student_attendance'
            ? 'px-2.5 py-1.5 sm:p-4 overflow-hidden flex flex-col'
            : 'px-3 py-1.5 sm:p-4 overflow-y-auto'
        }`}
      >
        <ViewErrorBoundary
          resetKey={`${activeTab}:${activeGameView}:${profilePage}`}
          lang={lang}
          viewName={`mobile:${activeTab}`}
          onBackHome={() => {
            setActiveGameView('hub');
            setActiveTab('home');
          }}
        >
          <Suspense fallback={<PageSkeleton />}>
          {/* TAB A: ROLE-FIRST HOME */}
          {activeTab === 'home' && (
            <div className="flex flex-col gap-3 animate-in fade-in duration-150">
              {currentRole === 'super_admin' ? (
                <MobileSuperAdminHub
                  schools={schools}
                  activeSchool={activeSchool}
                  lang={lang}
                  initialTab="overview"
                  coordinationUnreadCount={coordinationUnreadCount}
                  onViewSchool={onViewSchool}
                  onToggleSchoolStatus={onToggleSchoolStatus}
                  onUpdateSchoolFeatureFlags={onUpdateSchoolFeatureFlags}
                  onJumpToDesktopTab={onJumpToDesktopTab}
                />
              ) : currentRole === 'admin' ? (
                <AdminDailyDashboardView
                  activeSchool={activeSchool}
                  currentUser={currentUser}
                  lang={lang}
                  students={students}
                  attendance={attendance}
                  leaveRequests={leaveRequests}
                  coordinationUnreadCount={coordinationUnreadCount}
                  onRecordAttendance={onRecordAttendance}
                  onUpdateLeaveStatus={onUpdateLeaveStatus}
                  onOpenQuickHub={() => setActiveTab('admin_quick')}
                  onOpenCheckin={() => setActiveTab('checkin')}
                  onOpenExecutive={() => setActiveTab('executive')}
                  onJumpToDesktopTab={onJumpToDesktopTab}
                  canSwitchAdminTeacherMode={canSwitchAdminTeacherMode}
                  onSwitchOperationalRole={onSwitchOperationalRole}
                />
              ) : currentRole === 'student' ? (
                <StudentMobileHome
                  currentUser={currentUser}
                  activeSchool={activeSchool}
                  ownStudent={ownStudent}
                  playerProfile={currentScore}
                  lang={lang}
                  todayCheckin={todayCheckin}
                  todayCheckout={todayCheckout}
                  scopedAttendance={scopedAttendance}
                  scopedCourses={scopedCourses}
                  grades={grades}
                  gradingSystem={gradingSystem}
                  todayMySlots={todayMySlots}
                  schoolPeriods={schoolPeriods}
                  bangkokClock={bangkokClock}
                  todayBangkokStr={todayBangkokStr}
                  todayDayOverride={todayDayOverride}
                  todayHoliday={todayHoliday}
                  upcomingHoliday={upcomingHoliday}
                  pendingHomeworkCount={pendingHomeworkCount}
                  totalHomeworkCount={scopedAssignments.length}
                  pendingLeavesCount={pendingLeavesCount}
                  myPortfolioCount={myOwnPortfolioCount}
                  scopedAnnouncements={scopedAnnouncements}
                  canSelfCheckin={canSelfCheckin}
                  canAccessHomework={canAccessHomework}
                  canPlayGames={canPlayGames}
                  canViewGrades={canViewGradesStudent}
                  canViewTimetable={canViewTimetable}
                  canOpenPortfolio={canOpenPortfolio}
                  canOpenLeave={canOpenLeave}
                  canOpenAnnouncements={canOpenAnnouncements}
                  canViewDigitalId={canViewDigitalId}
                  canOpenLms={canOpenLms}
                  lessonsCount={scopedLessons.length}
                  getSlotTodayCheckStatus={(s, d) => getSlotTodayCheckStatus(s, d)}
                  onOpenCheckin={() => {
                    setMobileAttendanceInitialSubTab('selfie_mobile');
                    setActiveTab('checkin');
                  }}
                  onTriggerPeriodCheckin={openPeriodCheckinFromSlot}
                  onOpenTimetable={(mode) => {
                    setMobileTimetableMode(mode);
                    setActiveTab('timetable');
                  }}
                  onOpenHomework={() => setActiveTab('homework')}
                  onOpenGrades={() => setActiveTab('student_grades')}
                  onOpenPortfolio={() => setActiveTab('portfolio')}
                  onOpenLeave={() => setActiveTab('leave')}
                  onOpenAnnouncements={(ann) => {
                    if (ann) setSelectedAnnouncement(ann);
                    setActiveTab('announcements');
                  }}
                  onOpenGames={() => {
                    setActiveTab('games');
                    setActiveGameView('hub');
                  }}
                  onOpenCareerQuest={canOpenCareerQuest ? () => setActiveTab('career_quest') : undefined}
                  onOpenAttendanceHistory={() => setActiveTab('attendance_history')}
                  onOpenDigitalId={
                    canViewDigitalId
                      ? () => {
                          setProfilePage(0);
                          setActiveTab('profile');
                        }
                      : undefined
                  }
                  onOpenLms={canOpenLms ? () => setActiveTab('lms') : undefined}
                />
              ) : (
                <MobileTeacherParentHome
                  currentUser={currentUser}
                  activeSchool={activeSchool}
                  currentRole={currentRole}
                  lang={lang}
                  linkedStudents={linkedStudents}
                  canSwitchAdminTeacherMode={canSwitchAdminTeacherMode}
                  onSwitchOperationalRole={onSwitchOperationalRole}
                  todayHoliday={todayHoliday}
                  upcomingHoliday={upcomingHoliday}
                  canSelfCheckin={canSelfCheckin}
                  canViewTimetable={canViewTimetable}
                  canOpenLeave={canOpenLeave}
                  canOpenCareerQuest={canOpenCareerQuest}
                  canPlayGames={canPlayGames}
                  canOpenAnnouncements={canOpenAnnouncements}
                  canViewDigitalId={canViewDigitalId}
                  canAccessHomework={canAccessHomework}
                  canOpenLms={canOpenLms}
                  canOpenBehaviorSdq={canOpenBehaviorSdq}
                  canOpenInfirmary={canOpenInfirmary}
                  isModuleEnabled={isModuleEnabled}
                  todayCheckin={todayCheckin}
                  todayCheckout={todayCheckout}
                  todayBangkokStr={todayBangkokStr}
                  bangkokClock={bangkokClock}
                  todayMySlots={todayMySlots}
                  schoolPeriods={schoolPeriods}
                  periodAttendance={periodAttendance}
                  scopedAnnouncementsCount={scopedAnnouncements.length}
                  pendingLeavesCount={pendingLeavesCount}
                  scopedAssignmentsCount={scopedAssignments.length}
                  lessonsCount={scopedLessons.length}
                  execMetrics={execMetrics}
                  getSlotTodayCheckStatus={getSlotTodayCheckStatus}
                  onOpenStudentAttendance={openStudentAttendance}
                  openPeriodCheckinFromSlot={openPeriodCheckinFromSlot}
                  setMobileAttendanceInitialSubTab={setMobileAttendanceInitialSubTab}
                  setMobileTimetableMode={setMobileTimetableMode}
                  setActiveTab={setActiveTab}
                  setActiveGameView={setActiveGameView}
                />
              )}
            </div>
          )}

          {/* TAB: ADMIN QUICK WORKSPACE */}
          {activeTab === 'admin_quick' && (
            <MobileAdminQuickHub
              activeSchool={activeSchool}
              students={students}
              teachers={teachers}
              courses={courses}
              leaveRequests={leaveRequests}
              announcements={scopedAnnouncements}
              lang={lang}
              currentUser={currentUser}
              onUpdateStudent={onUpdateStudent}
              onUpdateSchool={onUpdateSchool}
              onAddAnnouncement={onAddAnnouncement}
              onUpdateLeaveStatus={onUpdateLeaveStatus}
              onJumpToDesktopTab={onJumpToDesktopTab}
              onOpenCheckin={() => setActiveTab('checkin')}
            />
          )}

          {/* TAB: SUPER ADMIN SCHOOLS & APPROVALS */}
          {activeTab === 'super_schools' && (
            <MobileSuperAdminHub
              schools={schools}
              activeSchool={activeSchool}
              lang={lang}
              initialTab="schools"
              coordinationUnreadCount={coordinationUnreadCount}
              onViewSchool={onViewSchool}
              onToggleSchoolStatus={onToggleSchoolStatus}
              onUpdateSchoolFeatureFlags={onUpdateSchoolFeatureFlags}
              onJumpToDesktopTab={onJumpToDesktopTab}
            />
          )}

          {/* TAB EXECUTIVE */}
          {activeTab === 'executive' && (
            <MobileExecutiveTab
              activeSchool={activeSchool}
              lang={lang}
              execMetrics={execMetrics}
              pendingLeavesCount={pendingLeavesCount}
              onSwitchToDesktopMode={onSwitchToDesktopMode}
              onSelectTab={setActiveTab}
            />
          )}

          {/* TAB B: CHECK-IN */}
          {(activeTab === 'checkin' || activeTab === 'student_attendance') && (
            <div className="h-full min-h-0 flex-1 flex flex-col overflow-hidden animate-in fade-in duration-200">
              <MobileAttendanceView
                embeddedMobile
                initialSubTab={activeTab === 'student_attendance' ? 'teacher_proxy' : mobileAttendanceInitialSubTab}
                initialCorrectionPrefill={mobileCorrectionPrefill}
                showAttendanceAudienceSwitch={['teacher', 'admin', 'super_admin'].includes(currentRole)}
                filterTabsByAudience
                onAttendanceAudienceChange={(audience) => {
                  setActiveTab(audience === 'students' ? 'student_attendance' : 'checkin');
                }}
                initialPeriodCourseId={mobilePeriodCourseId}
                initialPeriodNumber={mobilePeriodNumber}
                initialPeriodDate={mobilePeriodDate}
                initialPeriodCode={initialPeriodCode}
                initialPeriodCheckType={mobilePeriodCheckType}
                students={isRestrictedViewer ? students : timetableScopeStudents}
                teachers={isRestrictedViewer ? [] : timetableScopeTeachers}
                courses={isRestrictedViewer ? scopedCourses : timetableScopeCourses}
                attendance={attendance}
                periodAttendance={periodAttendance}
                currentUser={currentUser}
                currentRole={currentRole}
                school={activeSchool}
                campusGates={campusGates}
                schoolPeriods={schoolPeriods}
                timetableSlots={timetableScopeSlots}
                leaveRequests={leaveRequests}
                lang={lang}
                onRecordAttendance={onRecordAttendance}
                onRecordPeriodAttendance={onRecordPeriodAttendance}
                onAddLeaveRequest={onAddLeaveRequest}
                onUpdateLeaveStatus={onUpdateLeaveStatus}
                onUpdateCampusGates={
                  currentRole === 'admin' || currentRole === 'super_admin' ? onUpdateCampusGates : undefined
                }
                onSaveCampusGates={
                  currentRole === 'admin' || currentRole === 'super_admin' ? onSaveCampusGates : undefined
                }
                onUpdateSchoolCoordinates={
                  currentRole === 'admin' || currentRole === 'super_admin'
                    ? onUpdateSchoolCoordinates
                    : undefined
                }
              />
            </div>
          )}

          {/* TAB C: LEAVE REQUESTS */}
          {activeTab === 'leave' && (
            <div className="h-full min-h-0 flex-1 flex flex-col overflow-hidden animate-in fade-in duration-200">
              <MobileAttendanceView
                embeddedMobile
                initialSubTab="leave_request"
                initialLeaveDate={mobileLeavePrefillDate}
                students={isRestrictedViewer ? linkedStudents : students}
                teachers={isRestrictedViewer ? [] : teachers}
                courses={scopedCourses}
                attendance={attendance}
                periodAttendance={periodAttendance}
                currentUser={currentUser}
                currentRole={currentRole}
                school={activeSchool}
                campusGates={campusGates}
                schoolPeriods={schoolPeriods}
                leaveRequests={leaveRequests}
                lang={lang}
                onRecordAttendance={onRecordAttendance}
                onRecordPeriodAttendance={onRecordPeriodAttendance}
                onAddLeaveRequest={onAddLeaveRequest}
                onUpdateLeaveStatus={onUpdateLeaveStatus}
              />
            </div>
          )}

          {/* TAB: TEACHER QUICK GRADEBOOK */}
          {activeTab === 'gradebook' && (
            <MobileTeacherGradebookTab
              activeSchool={activeSchool}
              lang={lang}
              currentRole={currentRole}
              currentUserName={currentUser?.fullNameTh || currentUser?.fullNameEn}
              systemConfig={systemConfig}
              courses={courses}
              students={students}
              grades={grades}
              gradingSystem={gradingSystem}
              canEditGradesMobile={canEditGradesMobile}
              onUpdateGrade={onUpdateGrade}
              onAddGrade={onAddGrade}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB: MOBILE TIMETABLE + CALENDAR + PUBLIC HOLIDAYS */}
          {activeTab === 'timetable' && (
            <MobileTimetableTab
              activeSchool={activeSchool}
              currentUser={currentUser}
              currentRole={currentRole}
              lang={lang}
              isRestrictedViewer={isRestrictedViewer}
              canSelfCheckin={canSelfCheckin}
              courses={timetableScopeCourses}
              scopedCourses={isRestrictedViewer ? scopedCourses : timetableScopeCourses}
              scopedTimetableSlots={timetableScopeSlots}
              assignments={scopedAssignments}
              students={timetableScopeStudents}
              teachers={timetableScopeTeachers}
              attendance={attendance}
              periodAttendance={periodAttendance}
              leaveRequests={leaveRequests}
              schoolPeriods={schoolPeriods}
              matchedTeacher={matchedTeacher}
              bangkokClock={bangkokClock}
              todayBangkokStr={todayBangkokStr}
              currentBangkokYear={currentBangkokYear}
              todayDayKey={todayDayKey}
              todayHoliday={todayHoliday}
              timetableDayOverrides={timetableDayOverrides}
              todayMySlots={todayMySlots}
              mobileTimetableMode={mobileTimetableMode}
              setMobileTimetableMode={setMobileTimetableMode}
              timetableOnlyMine={timetableOnlyMine}
              setTimetableOnlyMine={setTimetableOnlyMine}
              mobileCalendarMonthCursor={mobileCalendarMonthCursor}
              setMobileCalendarMonthCursor={setMobileCalendarMonthCursor}
              holidaySyncStatus={holidaySyncStatus}
              isSyncingHolidays={isSyncingHolidays}
              onManualHolidaySync={handleManualMobileHolidaySync}
              onHolidayMutated={() => setHolidaySyncTick((v) => v + 1)}
              onOpenCalendarSync={() => setShowMobileCalendarSync(true)}
              onOpenPeriodCheckinTab={() => {
                setMobileAttendanceInitialSubTab('period_checkin');
                setActiveTab('checkin');
              }}
              getSlotTodayCheckStatus={getSlotTodayCheckStatus}
              openPeriodCheckinFromSlot={openPeriodCheckinFromSlot}
              onOpenPeriodRoster={setMobilePeriodRosterTarget}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB: STUDENT PORTFOLIO */}
          {activeTab === 'portfolio' && (
            <MobilePortfolioTab
              lang={lang}
              portfolioItems={portfolioItems}
              linkedStudents={linkedStudents}
              teachers={teachers}
              scopedCourses={scopedCourses}
              grades={grades}
              playerScores={playerScores}
              activeSchool={activeSchool}
              gradingSystem={gradingSystem}
              currentUser={currentUser}
              onAddPortfolioItem={currentRole === 'parent' ? undefined : onAddPortfolioItem}
              onDeletePortfolioItem={currentRole === 'parent' ? undefined : onDeletePortfolioItem}
              onOpenProfileModal={onOpenProfileModal}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB: CAREER QUEST AI */}
          {activeTab === 'career_quest' && currentRole !== 'parent' && (
            <MobileCareerQuestTab
              currentUser={currentUser}
              currentRole={currentRole}
              activeSchool={activeSchool}
              students={students}
              scopedCourses={scopedCourses}
              grades={grades}
              attendance={attendance}
              portfolioItems={portfolioItems}
              playerScores={playerScores}
              gradingSystem={gradingSystem}
              lang={lang}
              onEarnRewards={onEarnRewards}
              onEquipCosmetic={onEquipCosmetic}
              onAddPortfolioItem={onAddPortfolioItem}
              onJumpToDesktopTab={onJumpToDesktopTab}
              setActiveTab={setActiveTab}
              setActiveGameView={setActiveGameView}
            />
          )}

          {/* TAB: STUDENT GRADES SUMMARY */}
          {activeTab === 'student_grades' && (
            <MobileStudentGradesTab
              activeSchool={activeSchool}
              ownStudent={ownStudent}
              scopedCourses={scopedCourses}
              grades={grades}
              gradingSystem={gradingSystem}
              lang={lang}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB D: GAMES HUB */}
          {activeTab === 'games' && currentRole !== 'parent' && (
            <MobileGamesHubTab
              schoolId={activeSchool.id}
              currentUser={currentUser}
              students={students}
              currentRole={currentRole}
              lang={lang}
              currentScore={currentScore}
              playerScoresCount={playerScores.length}
              canOpenCareerQuest={canOpenCareerQuest}
              featureFlags={featureFlags}
              isModuleEnabled={isModuleEnabled}
              openArcadeSubTab={openArcadeSubTab}
              onEarnRewards={onEarnRewards}
              onOpenLifeCityDistrict={openLifeCityDistrict}
              setActiveGameView={setActiveGameView}
              setActiveTab={setActiveTab}
            />
          )}

          {/* TAB E: PROFILE & DIGITAL VIRTUAL ID CARD */}
          {activeTab === 'profile' && (
            <MobileProfileTab
              currentUser={currentUser}
              activeSchool={activeSchool}
              currentRole={currentRole}
              lang={lang}
              setLang={setLang}
              isLight={isLight}
              setThemePalette={setThemePalette}
              profilePage={profilePage}
              setProfilePage={setProfilePage}
              canViewDigitalId={canViewDigitalId}
              canOpenPortfolio={canOpenPortfolio}
              myOwnPortfolioCount={myOwnPortfolioCount}
              isRestrictedViewer={isRestrictedViewer}
              ownStudent={ownStudent}
              linkedStudents={linkedStudents}
              students={students}
              teachers={teachers}
              courses={courses}
              timetableSlots={timetableSlots}
              schoolPeriods={schoolPeriods}
              onUpdateStudent={onUpdateStudent}
              onUpdateTeacher={onUpdateTeacher}
              onUpdateOwnAvatar={onUpdateOwnAvatar}
              onOpenProfileModal={onOpenProfileModal}
              onOpenOnboardingTutor={onOpenOnboardingTutor}
              onBiometricLock={onBiometricLock}
              onSwitchToDesktopMode={onSwitchToDesktopMode}
              onLogout={onLogout}
              onOpenPortfolio={() => setActiveTab('portfolio')}
              canSwitchAdminTeacherMode={canSwitchAdminTeacherMode}
              onSwitchOperationalRole={
                onSwitchOperationalRole
                  ? (nextRole) => {
                      onSwitchOperationalRole(nextRole);
                      if (nextRole !== currentRole) {
                        setActiveTab('home');
                      }
                    }
                  : undefined
              }
            />
          )}

          {/* TAB F: HOMEWORK */}
          {activeTab === 'homework' && (
            <MobileHomeworkTab
              activeSchool={activeSchool}
              currentRole={currentRole}
              lang={lang}
              scopedAssignments={scopedAssignments}
              scopedCourses={scopedCourses}
              homeworkSubmissions={homeworkSubmissions}
              ownStudent={ownStudent}
              myCompletedSubmissions={myCompletedSubmissions}
              currentPersonId={currentPersonId}
              canManageHomework={['teacher', 'admin', 'super_admin'].includes(currentRole) && canAccessHomework}
              canStudentSubmit={currentRole === 'student' && canAccessHomework}
              onAddHomeworkAssignment={onAddHomeworkAssignment}
              onAddHomeworkSubmission={onAddHomeworkSubmission}
              onGradeHomeworkSubmission={onGradeHomeworkSubmission}
              onSubmitAssignment={onSubmitAssignment}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB G: ANNOUNCEMENTS */}
          {activeTab === 'announcements' && (
            <MobileAnnouncementsTab
              lang={lang}
              organizationType={activeSchool?.organizationType}
              currentRole={currentRole}
              currentUser={currentUser}
              scopedAnnouncements={scopedAnnouncements}
              selectedAnnouncement={selectedAnnouncement}
              setSelectedAnnouncement={setSelectedAnnouncement}
              onAddAnnouncement={onAddAnnouncement}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB H: STUDENT / PARENT / STAFF ATTENDANCE HISTORY */}
          {activeTab === 'attendance_history' && (
            <MobileAttendanceHistoryTab
              lang={lang}
              schoolId={activeSchool.id}
              personName={
                ownStudent
                  ? `${ownStudent.firstNameTh} ${ownStudent.lastNameTh}`
                  : matchedTeacher?.fullNameTh || currentUser?.fullNameTh || currentUser?.fullNameEn
              }
              personalTargetIds={
                [
                  ownStudent?.id,
                  matchedTeacher?.id,
                  currentUser?.id,
                  currentUser?.studentRecordId,
                ].filter(Boolean) as string[]
              }
              leaveRequests={leaveRequests}
              scopedAttendance={scopedAttendance}
              scopedPeriodAttendance={scopedPeriodAttendance}
              courses={scopedCourses}
              onBackHome={() => setActiveTab('home')}
              onOpenCorrectionFromHistory={
                canSelfCheckin
                  ? (prefill) => {
                      setMobileCorrectionPrefill({
                        ...prefill,
                        requesterId: ownStudent?.id || matchedTeacher?.id || currentUser?.id,
                      });
                      setMobileAttendanceInitialSubTab('corrections');
                      setActiveTab('checkin');
                    }
                  : undefined
              }
              onOpenLeaveFromHistory={
                canOpenLeave
                  ? (date) => {
                      setMobileLeavePrefillDate(date);
                      setActiveTab('leave');
                    }
                  : undefined
              }
            />
          )}

          {/* TAB I: BEHAVIOR & SDQ */}
          {activeTab === 'behavior_sdq' && canOpenBehaviorSdq && (
            <MobileBehaviorSdqTab
              activeSchool={activeSchool}
              currentUser={currentUser}
              lang={lang}
              students={students}
              behaviorRecords={behaviorRecords}
              sdqAssessments={sdqAssessments}
              onAddBehaviorRecord={onAddBehaviorRecord}
              onAddSdqAssessment={onAddSdqAssessment}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB J: INFIRMARY */}
          {activeTab === 'infirmary' && canOpenInfirmary && (
            <MobileInfirmaryTab
              activeSchool={activeSchool}
              currentUser={currentUser}
              lang={lang}
              students={students}
              visits={infirmaryVisits}
              onAddInfirmaryVisit={onAddInfirmaryVisit}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB K: LMS CLASSROOM */}
          {activeTab === 'lms' && canOpenLms && (
            <MobileLmsTab
              activeSchool={activeSchool}
              currentRole={currentRole}
              lang={lang}
              scopedCourses={scopedCourses}
              lessons={scopedLessons}
              ownStudent={ownStudent}
              currentPersonId={currentPersonId}
              onCompleteLesson={onCompleteLesson}
              onSaveLesson={onSaveLesson}
              onBackHome={() => setActiveTab('home')}
            />
          )}

          {/* TAB L: SCHOOL-WIDE ATTENDANCE MONITOR (TEACHER & ADMIN) */}
          {activeTab === 'school_monitor' && (currentRole === 'teacher' || currentRole === 'admin') && (
            <MobileSchoolMonitorTab
              activeSchool={activeSchool}
              systemConfig={systemConfig}
              lang={lang}
              students={allSchoolStudents ?? students}
              teachers={allSchoolTeachers ?? teachers}
              attendance={allSchoolAttendance ?? attendance}
              leaveRequests={allSchoolLeaveRequests ?? leaveRequests}
              onBackHome={() => setActiveTab('home')}
              onSelectTab={setActiveTab}
              onJumpToDesktopTab={onJumpToDesktopTab}
            />
          )}
          </Suspense>
        </ViewErrorBoundary>
      </main>

      {currentUser && (
        <EmergencySOSButton
          lang={lang}
          currentUser={currentUser}
          activeSchool={activeSchool}
          students={students}
          teachers={teachers}
        />
      )}

      {currentUser && ['teacher', 'admin', 'super_admin'].includes(currentRole) && (
        <EmergencyIncidentAlertModal
          incidentId={activeEmergencyIncidentId}
          onClose={() => setActiveEmergencyIncidentId(null)}
          lang={lang}
          currentUser={currentUser}
          activeSchool={activeSchool}
        />
      )}

      {/* 3. CLEAN APPLE/LINEAR 4-TAB BOTTOM NAVIGATION */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        setActiveGameView={setActiveGameView}
        currentRole={currentRole}
        lang={lang}
        organizationType={activeSchool?.organizationType}
        customMenuLabels={featureFlags?.customMenuLabels}
        canSelfCheckin={canSelfCheckin}
        canViewTimetable={canViewTimetable}
        canPlayGames={canPlayGames}
        canAccessHomework={canAccessHomework}
        canViewGradesStudent={canViewGradesStudent}
        canOpenPortfolio={canOpenPortfolio}
        pendingLeavesCount={pendingLeavesCount}
        onResetCheckinToSelfie={() => {
          setMobileAttendanceInitialSubTab('selfie_mobile');
          setMobileCorrectionPrefill(null);
          setMobilePeriodCourseId(undefined);
          setMobilePeriodNumber(undefined);
          setMobilePeriodDate(undefined);
          setMobilePeriodCheckType(undefined);
        }}
      />

      {/* IMMERSIVE FULLSCREEN GAME TAKEOVER */}
      {activeGameView !== 'hub' && currentRole !== 'parent' && (
        <Suspense fallback={<PageSkeleton />}>
          <MobileFullscreenGameOverlay
            activeGameView={activeGameView}
            arcadeInitialSubTab={arcadeInitialSubTab}
            farmLaunchTarget={farmLaunchTarget}
            lang={lang}
            currentRole={currentRole}
            currentUser={currentUser}
            activeSchool={activeSchool}
            featureFlags={featureFlags}
            linkedStudents={linkedStudents}
            students={students}
            attendance={attendance}
            periodAttendance={periodAttendance}
            homeworkSubmissions={homeworkSubmissions}
            assignments={assignments}
            behaviorRecords={behaviorRecords}
            portfolioItems={portfolioItems}
            questions={questions}
            playerScores={playerScores}
            rewardItems={rewardItems}
            rewardRedemptions={rewardRedemptions}
            onAddQuestion={onAddQuestion}
            onImportQuestions={onImportQuestions}
            onEarnRewards={onEarnRewards}
            onRedeemReward={onRedeemReward}
            onEquipCosmetic={onEquipCosmetic}
            onReviewRedemption={onReviewRedemption}
            onCreateCustomReward={onCreateCustomReward}
            onOpenLifeCityDistrict={openLifeCityDistrict}
            onOpenArcadeOverlay={(view) => {
              setFarmLaunchTarget(view === 'school_farm' ? { mode: 'farm', nonce: Date.now() } : null);
              setActiveGameView(view);
            }}
            onExitGame={() => {
              void exitLandscapeGameMode();
              setFarmLaunchTarget(null);
              setActiveGameView('hub');
            }}
            onOpenPortfolio={() => {
              setActiveGameView('hub');
              setActiveTab('portfolio');
            }}
            isSubGamePlaying={isMobileSubGamePlaying}
            onSubGamePlayingChange={setIsMobileSubGamePlaying}
            islandHudHeader={renderSharedMobileHeader(true)}
          />
        </Suspense>
      )}

      {showMobileCalendarSync && (
        <Suspense fallback={null}>
          <GoogleCalendarSyncModal
            slots={scopedTimetableSlots}
            assignments={scopedAssignments}
            courses={scopedCourses}
            schoolId={activeSchool.id}
            schoolName={activeSchool.nameTh || activeSchool.nameEn}
            academicYear={activeSchool.academicYear || '2569'}
            semester={activeSchool.currentSemester || '1'}
            filterLabel={
              currentRole === 'student' && ownStudent
                ? `${ownStudent.gradeLevel} ${ownStudent.room}`
                : currentRole === 'teacher'
                  ? teacherFullName || `${orgTerms.periodUnit}ของฉัน`
                  : `${orgTerms.orgUnit}`
            }
            defaultStartDate={todayBangkokStr}
            defaultEndDate={addCalendarDays(todayBangkokStr, 120)}
            calendarWeekStart={getCalendarWeekStart(todayBangkokStr)}
            onClose={() => setShowMobileCalendarSync(false)}
          />
        </Suspense>
      )}

      {mobilePeriodRosterTarget && (
        <Suspense fallback={null}>
          <TimetablePeriodAttendanceModal
            isOpen={Boolean(mobilePeriodRosterTarget)}
            onClose={() => setMobilePeriodRosterTarget(null)}
            slot={mobilePeriodRosterTarget?.slot || null}
            initialDate={mobilePeriodRosterTarget?.date || todayBangkokStr}
            schoolId={activeSchool.id}
            courses={scopedCourses}
            students={students}
            teachers={teachers}
            schoolPeriods={schoolPeriods}
            attendance={attendance}
            periodAttendance={periodAttendance}
            leaveRequests={leaveRequests}
            currentUser={currentUser}
            lang={lang}
            onRecordPeriodAttendance={onRecordPeriodAttendance}
          />
        </Suspense>
      )}
    </div>
  );
};
