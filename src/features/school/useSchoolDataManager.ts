import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  Announcement,
  Assignment,
  AttendanceRecord,
  AuthUser,
  BehaviorRecord,
  CampusGateGeofence,
  CentralExamPack,
  Course,
  ExamRemediationLog,
  GradeRecord,
  HomeworkSubmission,
  InfirmaryVisit,
  LeaveRequest,
  Lesson,
  ParentPickupPass,
  PeriodAttendanceRecord,
  PlayerScore,
  PortfolioItem,
  PromotionCampaign,
  QuizQuestion,
  RewardItem,
  RewardRedemptionRequest,
  RolePermissionConfig,
  School,
  SchoolExamEntitlement,
  SchoolFeatureFlags,
  SchoolPeriodTime,
  SchoolSubscriptionPlan,
  SdqAssessment,
  Student,
  SystemConfig,
  Teacher,
  TimetableSlot,
  UserRole,
} from '../../types';
import {
  DEFAULT_ARCADE_REWARDS,
  loadSchoolArcadeProfiles,
  loadSchoolRewardRedemptions,
  loadSchoolRewardsCatalog,
} from '../../lib/arcadeStore';
import { INITIAL_ROLE_PERMISSIONS, INITIAL_SYSTEM_CONFIG } from '../../data/defaultSchoolConfig';
import {
  fetchMyOperationalRole,
  fetchMyRolePermissionConfig,
  fetchSuperAdminSettings,
  setMyOperationalRole,
} from '../../lib/superAdminSettings';
import { getAvailableOperationalRoles } from '../../lib/operationalRoles';
import { clearSavedNavState, readSavedNavState } from '../navigation/navPersistence';
import { enrichAttendanceRecordsFromRosters } from '../../lib/schoolAttendanceMonitor';
import { belongsToSchool } from '../../lib/schoolDataScope';
import {
  isPasswordRecoveryRedirect,
  restoreSupabaseSession,
  signOutFromSupabase,
  updateSchoolSettingsInSupabase,
  updateSchoolStatusInSupabase,
} from '../../lib/authDb';
import type { AuthContext } from '../../lib/authDb';
import {
  loadAttendanceRangeFromSupabase,
  loadSchoolData,
  loadSchoolFullTermData,
  saveTimetableSlotsToDb,
  syncDataToSupabase,
  type SchoolSummaryMetrics,
} from '../../lib/supabase';
import { hydrateCampusDataFromSupabase } from '../../lib/campusDataStore';
import { computeStudentPresentStreak } from '../../lib/schoolFarmEngine';
export { computeStudentPresentStreak };
import { hydrateMoeQualitativeFromSupabase } from '../../lib/moeQualitativeStore';
import { clearSchoolSnapshotsForUser } from '../../lib/offlineSchoolCache';
import { hydrateSchoolRegistryFromSupabase } from '../../lib/studentRegistryStore';
import {
  loadSchoolStudentRecords,
  saveSchoolStudentRecord,
} from '../../lib/studentRecordsPersistence';
import { DEFAULT_SCHOOL_PERIODS } from '../../lib/schoolPeriods';
import {
  buildPrimaryGateFromSchool,
  isValidCoordinatePair,
  sanitizeSchoolCampusGates,
} from '../../lib/schoolGps';
import {
  calculateGrade,
  DEFAULT_SEMESTER_OPTIONS,
  DEFAULT_STAFF_POSITION_OPTIONS,
} from '../../lib/schoolSettings';
import { calculateStudentAcademicSummary, isSpecialMoeGrade } from '../../lib/moeGrading';
import { emitAppToast } from '../../components/common/ToastProvider';
import {
  CENTRAL_EXAMS_UPDATED_EVENT,
  countMissingBuiltInPacks,
  fetchCentralExamPacks,
  fetchSchoolExamEntitlements,
  fetchSchoolPersistedQuestions,
  hasBuiltInSeedCompleted,
  syncMissingDefaultCentralExamPacksToSupabase,
} from '../../lib/centralExamBank';
import { getLocalDateString } from '../../lib/date';
import { syncPublicHolidaysFromApi } from '../../lib/thaiHolidays';
import { appendAuditLog, clearAuditLogs } from '../../lib/auditLog';
import { clearQueryCache } from '../../lib/queryCache';
import { subscribeSchoolRealtimeSync } from '../../lib/schoolRealtimeSync';
import {
  loadPackageCatalog,
  loadSchoolFeatureFlagsFromDb,
  saveSchoolFeatureFlagsToDb,
} from '../../lib/schoolPackageStore';
import {
  fetchSchoolPickupPasses,
  fetchSchoolRemediations,
  getCachedPickupPasses,
  getCachedRemediations,
} from '../../services/supabase/schoolCareClient';
import { getSchoolFeatureFlags } from '../../lib/schoolFeatureFlags';
import { normalizeCutoffTime } from '../../lib/attendanceAlertsLogic';
import { normalizeSelfieRetentionMinutes } from '../../lib/selfieCleanupLogic';
import { useSchoolPermissions } from '../../lib/schoolPermissions';
import { resolveOwnStudent, resolveOwnTeacher } from '../../lib/attendanceScope';
import { canonicalSchoolRoom, normalizeTimetableRoomKey } from '../../lib/timetableRoomMatch';
import {
  getBiometricSoftLock,
  getPasskeyForUser,
  setBiometricSoftLock,
  verifyBiometricPasskey,
} from '../../lib/webAuthn';
import {
  STORAGE_KEYS,
  readCampusGatesCache,
  readDeletedIdsCache,
  readPendingAvatarCache,
  readPeriodAttendanceCache,
  readPortfolioItemsCache,
  safeReadJson,
  safeWriteJson,
  writeCampusGatesCache,
} from '../../services/storage/localStorageService';
import { normalizeTimetableAcademicYear } from './useSchoolScope';
import { useAcademicDomainHandlers } from './useAcademicDomainHandlers';
import { useAttendanceAndCareHandlers } from './useAttendanceAndCareHandlers';
import { usePeopleAndGamificationHandlers } from './usePeopleAndGamificationHandlers';


type CoreSyncRows = {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
};

export interface ConfirmModalConfig {
  title: string;
  description: string;
  detailNote?: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'warning' | 'primary';
  onConfirm: () => void | Promise<void>;
}

const EMPTY_SCHOOL: School = {
  id: '',
  code: '',
  nameTh: '',
  nameEn: '',
  slug: '',
  type: 'public',
  province: '',
  address: '',
  phone: '',
  email: '',
  primaryColor: '#1d4ed8',
  studentsCount: 0,
  teachersCount: 0,
  academicYear: '',
  currentSemester: '',
  createdAt: '',
  status: 'pending',
};

function findChangedRowIds<T extends { id: string }>(current: T[], previous: T[] | undefined): string[] {
  if (!previous) return current.map((row) => row.id);
  const previousById = new Map(previous.map((row) => [row.id, JSON.stringify(row)]));
  return current
    .filter((row) => previousById.get(row.id) !== JSON.stringify(row))
    .map((row) => row.id);
}

function hasChangedRowIds(changedIds: Record<keyof CoreSyncRows, string[]>): boolean {
  return Object.values(changedIds).some((ids) => ids.length > 0);
}

export function getAcademicYearStartDate(label: string): string {
  const westernYear = label.match(/\b(20\d{2})\b/)?.[1];
  const thaiYear = label.match(/\b(25\d{2})\b/)?.[1];
  const year = westernYear ? Number(westernYear) : thaiYear ? Number(thaiYear) - 543 : new Date().getFullYear();
  return `${year}-05-01`;
}

export interface NavCallbacks {
  onLoginNavigate: (
    role: UserRole,
    hasDeepLink: boolean,
    userId: string,
    isSessionRestore?: boolean
  ) => void;
  onRoleSwitchNavigate: (nextRole: 'admin' | 'teacher') => void;
  onViewSchoolNavigate: () => void;
}

export interface UseSchoolDataManagerOptions {
  onConfirmModalRequested: (config: ConfirmModalConfig | null) => void;
  hasDeepLink: boolean;
  navCallbacksRef: React.MutableRefObject<NavCallbacks>;
}

export function useSchoolDataManager({
  onConfirmModalRequested,
  hasDeepLink,
  navCallbacksRef,
}: UseSchoolDataManagerOptions) {
  // Multi-School & Auth State
  const [schools, setSchools] = useState<School[]>([]);
  const [activeSchool, setActiveSchool] = useState<School>(EMPTY_SCHOOL);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(() => isPasswordRecoveryRedirect());
  const [isSuperAdminSchoolView, setIsSuperAdminSchoolView] = useState(false);
  const skipNextSuperAdminSyncRef = useRef(false);
  const [isDataReady, setIsDataReady] = useState(false);
  const [loadedSchoolId, setLoadedSchoolId] = useState<string | null>(null);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  const [isUsingCachedSchoolData, setIsUsingCachedSchoolData] = useState(false);
  const [dataSyncError, setDataSyncError] = useState<string | null>(null);
  const [dataSyncWarnings, setDataSyncWarnings] = useState<string[]>([]);
  const [dataSyncSummary, setDataSyncSummary] = useState<string | null>(null);
  const [orphanedGrades, setOrphanedGrades] = useState<GradeRecord[]>([]);
  const [isCleaningOrphanedGrades, setIsCleaningOrphanedGrades] = useState(false);
  const [isBiometricLocked, setIsBiometricLocked] = useState(false);
  const [isUnlockingBiometrics, setIsUnlockingBiometrics] = useState(false);
  const [biometricLockError, setBiometricLockError] = useState<string | null>(null);

  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const skipNextOfflineRowSyncRef = useRef(false);
  const lastSyncedRowsBySchoolRef = useRef(new Map<string, CoreSyncRows>());
  const attendanceLoadedRangesRef = useRef(
    new Map<string, Array<{ start: string | null; end: string | null; studentId?: string }>>()
  );
  const attendanceRangeRequestsRef = useRef(new Map<string, Promise<void>>());

  // Super Admin Management State (RBAC, Promotions, Subscription Plans)
  const [rolePermissions, setRolePermissions] = useState<RolePermissionConfig[]>(INITIAL_ROLE_PERMISSIONS);
  const [promotions, setPromotions] = useState<PromotionCampaign[]>([]);
  const [subscriptionPlans, setSubscriptionPlans] = useState<SchoolSubscriptionPlan[]>([]);
  const [superAdminConfigError, setSuperAdminConfigError] = useState<string | null>(null);

  const [currentRole, setCurrentRole] = useState<UserRole>('admin');
  const [authenticatedRole, setAuthenticatedRole] = useState<UserRole | null>(null);
  const [operationalRoleReady, setOperationalRoleReady] = useState(false);
  const operationalRoleSwitchRef = useRef(false);

  // Domain State
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(INITIAL_SYSTEM_CONFIG);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [playerScores, setPlayerScores] = useState<PlayerScore[]>([]);
  const [rewardItems, setRewardItems] = useState<RewardItem[]>(DEFAULT_ARCADE_REWARDS);
  const [rewardRedemptions, setRewardRedemptions] = useState<RewardRedemptionRequest[]>([]);
  const [periodAttendance, setPeriodAttendance] = useState<PeriodAttendanceRecord[]>([]);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioItem[]>([]);
  const [timetableSlots, setTimetableSlots] = useState<TimetableSlot[]>([]);
  const [schoolPeriods, setSchoolPeriods] = useState<SchoolPeriodTime[]>(DEFAULT_SCHOOL_PERIODS);
  const [behaviorRecords, setBehaviorRecords] = useState<BehaviorRecord[]>([]);
  const [sdqAssessments, setSdqAssessments] = useState<SdqAssessment[]>([]);
  const [infirmaryVisits, setInfirmaryVisits] = useState<InfirmaryVisit[]>([]);
  const [pickupPasses, setPickupPasses] = useState<ParentPickupPass[]>([]);
  const [remediationLogs, setRemediationLogs] = useState<ExamRemediationLog[]>([]);
  const [homeworkSubmissions, setHomeworkSubmissions] = useState<HomeworkSubmission[]>([]);
  const [campusGates, setCampusGates] = useState<CampusGateGeofence[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [centralExamPacks, setCentralExamPacks] = useState<CentralExamPack[]>([]);
  const [schoolExamEntitlements, setSchoolExamEntitlements] = useState<SchoolExamEntitlement[]>([]);
  const [featureFlagsBySchool, setFeatureFlagsBySchool] = useState<Record<string, SchoolFeatureFlags>>({});
  const [schoolSummaryMetrics, setSchoolSummaryMetrics] = useState<SchoolSummaryMetrics | null>(null);
  const [partialDataFlags, setPartialDataFlags] = useState<{ students: boolean; grades: boolean; attendance: boolean }>({
    students: false,
    grades: false,
    attendance: false,
  });

  const schoolPermissions = useSchoolPermissions(activeSchool.id);

  // Toast notifications on sync feedback
  useEffect(() => {
    if (dataSyncSummary) {
      emitAppToast({ tone: 'success', message: dataSyncSummary });
    }
  }, [dataSyncSummary]);

  useEffect(() => {
    if (dataSyncError) {
      emitAppToast({ tone: 'error', title: 'ซิงก์ข้อมูลไม่สำเร็จ', message: dataSyncError });
    }
  }, [dataSyncError]);

  useEffect(() => {
    void syncPublicHolidaysFromApi(new Date().getFullYear());
  }, []);

  // Role Permission Config Loading
  useEffect(() => {
    if (!currentUser || currentRole === 'super_admin' || !operationalRoleReady) return;
    let active = true;
    setRolePermissions([]);
    fetchMyRolePermissionConfig(currentRole)
      .then((config) => {
        if (!active) return;
        const roleConfig = config && typeof config === 'object' && !Array.isArray(config)
          ? config as RolePermissionConfig
          : null;
        setRolePermissions(roleConfig?.role === currentRole ? [roleConfig] : []);
      })
      .catch(() => {
        if (active) setRolePermissions([]);
      });
    return () => { active = false; };
  }, [currentUser?.id, currentRole, operationalRoleReady]);

  // Operational Role Restore
  useEffect(() => {
    if (
      !currentUser ||
      (authenticatedRole !== 'admin' && authenticatedRole !== 'teacher')
    ) {
      setOperationalRoleReady(true);
      return;
    }

    let active = true;
    let roleRestored = false;
    setOperationalRoleReady(false);
    void fetchMyOperationalRole()
      .then((role) => {
        if (!active) return;
        const availableRoles = getAvailableOperationalRoles({
          accountRole: authenticatedRole,
          isSchoolAdminTeacher: Boolean(currentUser.isSchoolAdmin),
          hasTeacherProfile: Boolean(currentUser.teacherRecordId),
        });
        if (!availableRoles.includes(role)) {
          throw new Error('The saved role is no longer assigned to this account.');
        }
        setCurrentRole(role);
        setCurrentUser((user) =>
          user?.id === currentUser.id ? { ...user, role } : user
        );
        roleRestored = true;
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : String(error);
        setDataLoadError(
          `ไม่สามารถยืนยันโหมดสิทธิ์กับฐานข้อมูลได้ กรุณาตรวจสอบและใช้ SQL migration ล่าสุด แล้วลองใหม่ (${message})`
        );
      })
      .finally(() => {
        if (active && roleRestored) setOperationalRoleReady(true);
      });

    return () => { active = false; };
  }, [currentUser?.id, authenticatedRole]);

  // Super Admin Settings
  useEffect(() => {
    if (currentUser?.role !== 'super_admin') return;
    let active = true;
    setSuperAdminConfigError(null);
    fetchSuperAdminSettings()
      .then((settings) => {
        if (!active) return;
        if (Array.isArray(settings.role_permissions)) {
          setRolePermissions(settings.role_permissions as RolePermissionConfig[]);
        }
        if (Array.isArray(settings.promotions)) {
          setPromotions(settings.promotions as PromotionCampaign[]);
        }
        if (Array.isArray(settings.subscription_plans)) {
          setSubscriptionPlans(settings.subscription_plans as SchoolSubscriptionPlan[]);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSuperAdminConfigError(
            error instanceof Error ? error.message : 'โหลดการตั้งค่า Super Admin ไม่สำเร็จ'
          );
        }
      });
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.role]);

  // Central Exam State
  useEffect(() => {
    if (!currentUser) return;
    let active = true;

    const loadCentralExamState = async () => {
      try {
        let [packs, entitlements, persistedSchoolQs] = await Promise.all([
          fetchCentralExamPacks(),
          fetchSchoolExamEntitlements(activeSchool.id),
          fetchSchoolPersistedQuestions(activeSchool.id),
        ]);
        if (!active) return;

        if (
          currentRole === 'super_admin' &&
          countMissingBuiltInPacks(packs) > 0 &&
          (packs.length === 0 || !hasBuiltInSeedCompleted())
        ) {
          try {
            const synced = await syncMissingDefaultCentralExamPacksToSupabase(packs, {
              silent: true,
            });
            if (!active) return;
            packs = synced.packs;
          } catch (seedError) {
            console.warn('Auto-seed central exam packs skipped:', seedError);
          }
        }

        setCentralExamPacks(packs);
        setSchoolExamEntitlements(entitlements);

        if (persistedSchoolQs.length > 0) {
          setQuestions((prev) => {
            const byId = new Map<string, QuizQuestion>();
            for (const q of [...persistedSchoolQs, ...prev]) {
              byId.set(q.id, q);
            }
            return Array.from(byId.values());
          });
        }
      } catch (error) {
        if (active) {
          setDataSyncError(
            error instanceof Error ? `Central exam data error: ${error.message}` : 'Could not load central exam data.'
          );
        }
      }
    };

    void loadCentralExamState();
    const handleUpdated = () => {
      void loadCentralExamState();
    };
    window.addEventListener(CENTRAL_EXAMS_UPDATED_EVENT, handleUpdated);
    return () => {
      active = false;
      window.removeEventListener(CENTRAL_EXAMS_UPDATED_EVENT, handleUpdated);
    };
  }, [currentUser?.id, currentRole, activeSchool.id]);

  const getCurrentSchoolSyncRows = (): CoreSyncRows => ({
    students: students.filter((item) => item.schoolId === activeSchool.id),
    teachers: teachers.filter((item) => belongsToSchool(item, activeSchool.id)),
    courses: courses.filter((item) => item.schoolId === activeSchool.id),
    grades: grades.filter((item) => item.schoolId === activeSchool.id),
    attendance: attendance.filter((item) => item.schoolId === activeSchool.id),
    announcements: announcements.filter((item) => item.schoolId === activeSchool.id),
  });

  const loadAttendanceHistory = useCallback(async (
    startDate?: string | null,
    endDate?: string | null,
    studentId?: string,
  ) => {
    const schoolId = activeSchool.id;
    if (!schoolId) return;
    const ownerId = currentUser?.id || 'anonymous';
    const rangeScopeKey = `${ownerId}:${schoolId}`;
    const requestKey = `${rangeScopeKey}:${studentId || '*'}:${startDate || '*'}:${endDate || '*'}`;
    const currentRanges = attendanceLoadedRangesRef.current.get(rangeScopeKey) || [];
    const requestStart = startDate || '0000-01-01';
    const requestEnd = endDate || '9999-12-31';
    const alreadyCovered = currentRanges.some((range) => {
      const coversStudent = !range.studentId || range.studentId === studentId;
      const rangeStart = range.start || '0000-01-01';
      const rangeEnd = range.end || '9999-12-31';
      return coversStudent && rangeStart <= requestStart && rangeEnd >= requestEnd;
    });
    if (alreadyCovered) return;
    const inFlight = attendanceRangeRequestsRef.current.get(requestKey);
    if (inFlight) return inFlight;

    const request = loadAttendanceRangeFromSupabase(schoolId, startDate, endDate, studentId)
      .then((loadedRows) => {
        if (activeSchool.id !== schoolId || (currentUser?.id || 'anonymous') !== ownerId) return;
        const ranges = attendanceLoadedRangesRef.current.get(rangeScopeKey) || [];
        ranges.push({ start: startDate || null, end: endDate || null, ...(studentId ? { studentId } : {}) });
        attendanceLoadedRangesRef.current.set(rangeScopeKey, ranges);
        const schoolStudentsForEnrich = students.filter((s) => belongsToSchool(s, schoolId));
        const schoolTeachersForEnrich = teachers.filter((t) => belongsToSchool(t, schoolId));
        const enrichedLoadedRows = enrichAttendanceRecordsFromRosters(
          loadedRows,
          schoolStudentsForEnrich,
          schoolTeachersForEnrich,
        );
        const syncBaseline = lastSyncedRowsBySchoolRef.current.get(schoolId);
        if (syncBaseline) {
          const baselineById = new Map(syncBaseline.attendance.map((record) => [record.id, record]));
          enrichedLoadedRows.forEach((record) => {
            if (!baselineById.has(record.id)) baselineById.set(record.id, record);
          });
          lastSyncedRowsBySchoolRef.current.set(schoolId, {
            ...syncBaseline,
            attendance: [...baselineById.values()],
          });
        }
        setAttendance((previous) => {
          const recordsById = new Map(previous.map((record) => [record.id, record]));
          enrichedLoadedRows.forEach((record) => {
            if (!recordsById.has(record.id)) recordsById.set(record.id, record);
          });
          return [...recordsById.values()].sort((a, b) => (`${b.date} ${b.time}`).localeCompare(`${a.date} ${a.time}`));
        });
      })
      .catch((error: unknown) => {
        console.warn('Could not load selected attendance history:', error);
      })
      .finally(() => attendanceRangeRequestsRef.current.delete(requestKey));
    attendanceRangeRequestsRef.current.set(requestKey, request);
    return request;
  }, [activeSchool.id, currentUser?.id]);

  // Load and synchronize real school GPS campus gates per active school
  useEffect(() => {
    try {
      const parsed = readCampusGatesCache(activeSchool.id);
      if (parsed.length > 0) {
        const cleaned = sanitizeSchoolCampusGates(parsed, activeSchool.id);
        if (cleaned.length > 0) {
          if (cleaned.length !== parsed.length) {
            writeCampusGatesCache(activeSchool.id, cleaned);
          }
          setCampusGates(cleaned);
          return;
        }
        writeCampusGatesCache(activeSchool.id, []);
      }

      const primaryFromSchool = buildPrimaryGateFromSchool(activeSchool);
      setCampusGates(primaryFromSchool ? [primaryFromSchool] : []);
    } catch {
      setCampusGates([]);
    }
  }, [activeSchool.id, activeSchool.nameTh, activeSchool.nameEn, activeSchool.latitude, activeSchool.longitude, activeSchool.geofenceRadiusMeters]);

  const handleLogin = (
    context: AuthContext,
    options?: { isSessionRestore?: boolean }
  ) => {
    const isSessionRestore = Boolean(options?.isSessionRestore);
    const savedNav = isSessionRestore ? readSavedNavState(context.user.id) : null;
    const restoredSchool =
      isSessionRestore &&
      context.user.role === 'super_admin' &&
      savedNav?.isSuperAdminSchoolView &&
      savedNav.schoolId
        ? context.schools.find((s) => s.id === savedNav.schoolId) || context.school
        : context.school;
    const shouldRestoreSuperAdminSchoolView = Boolean(
      isSessionRestore &&
        context.user.role === 'super_admin' &&
        savedNav?.isSuperAdminSchoolView &&
        restoredSchool
    );

    const school = restoredSchool;
    setBiometricSoftLock(null);
    setIsBiometricLocked(false);
    setBiometricLockError(null);
    setIsSuperAdminSchoolView(shouldRestoreSuperAdminSchoolView);
    setOperationalRoleReady(false);
    setIsDataReady(false);
    setSchools(context.schools);
    setCurrentUser(context.user);
    setCurrentRole(context.user.role);
    setAuthenticatedRole(context.user.role);
    setDataLoadError(null);
    if (school) {
      setActiveSchool(school);
      setLoadedSchoolId(null);
      setSystemConfig((prev) => ({
        ...prev,
        schoolNameEn: school.nameEn,
        schoolNameTh: school.nameTh,
        academicYear: school.academicYear,
        currentSemester: school.currentSemester,
        semesterOptions: school.semesterOptions || DEFAULT_SEMESTER_OPTIONS,
        gradingSystem: school.gradingSystem || 'thai',
        staffPositionOptions: school.staffPositionOptions || DEFAULT_STAFF_POSITION_OPTIONS,
      }));
    }
    setStudents([]);
    setTeachers([]);
    setCourses([]);
    setGrades([]);
    setAttendance([]);
    setAnnouncements([]);
    setLessons([]);
    setAssignments([]);
    setQuestions([]);
    setPlayerScores([]);
    setRewardItems([]);
    setPeriodAttendance([]);
    setPortfolioItems([]);
    setTimetableSlots([]);
    setSchoolPeriods(DEFAULT_SCHOOL_PERIODS);
    setBehaviorRecords([]);
    setSdqAssessments([]);
    setInfirmaryVisits([]);
    setHomeworkSubmissions([]);
    setLeaveRequests([]);
    navCallbacksRef.current.onLoginNavigate(
      context.user.role,
      hasDeepLink,
      context.user.id,
      isSessionRestore
    );
  };

  // Restore Supabase session on mount
  useEffect(() => {
    if (isPasswordRecovery) return;

    let active = true;
    restoreSupabaseSession()
      .then((context) => {
        if (active && context) {
          const softLock = getBiometricSoftLock();
          const shouldStayLocked =
            Boolean(softLock && softLock.userId === context.user.id && getPasskeyForUser(context.user.id));
          handleLogin(context, { isSessionRestore: true });
          if (shouldStayLocked) {
            setIsBiometricLocked(true);
            setBiometricSoftLock(softLock);
          }
        }
      })
      .catch((error: unknown) => {
        if (active) setDataLoadError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, []);

  // Load main school data
  useEffect(() => {
    if (!currentUser || !operationalRoleReady) return;
    if (currentUser.role === 'super_admin' && !isSuperAdminSchoolView) {
      setDataLoadError(null);
      setIsDataReady(true);
      setLoadedSchoolId(activeSchool.id);
      return;
    }

    let active = true;
    setIsDataReady(false);
    setLoadedSchoolId(null);
    setDataLoadError(null);
    setIsUsingCachedSchoolData(false);
    setOrphanedGrades([]);
    loadSchoolData(activeSchool.id, currentUser.id, {
      academicYear: activeSchool.academicYear || systemConfig.academicYear,
      semester: activeSchool.currentSemester || systemConfig.currentSemester,
      role: currentUser.role,
      loadMode: 'summary_first',
    })
      .then((data) => {
        if (!active) return;
        setSchoolSummaryMetrics(data.summaryMetrics || null);
        setPartialDataFlags(
          data.partialData || { students: false, grades: false, attendance: false },
        );
        skipNextOfflineRowSyncRef.current = ['super_admin', 'admin', 'teacher'].includes(currentUser.role);
        if (data.attendanceLoadedRange) {
          const rangeScopeKey = `${currentUser.id}:${activeSchool.id}`;
          const loadedRanges = attendanceLoadedRangesRef.current.get(rangeScopeKey) || [];
          loadedRanges.push(data.attendanceLoadedRange);
          attendanceLoadedRangesRef.current.set(rangeScopeKey, loadedRanges);
        }
        setIsUsingCachedSchoolData(Boolean(data.loadedFromCache));
        if (currentUser.role === 'super_admin') {
          skipNextSuperAdminSyncRef.current = true;
        }
        let resolvedStudents = data.students;
        let resolvedTeachers = data.teachers;
        let resolvedCourses = data.courses;
        let resolvedGrades = data.grades;
        let deletedStudentGrades: GradeRecord[] = [];
        let resolvedAttendance = data.attendance;
        let resolvedTimetableSlots = (data.timetableSlots || []).map((slot) => ({
          ...slot,
          academicYear: slot.academicYear || activeSchool.academicYear || systemConfig.academicYear,
          semester: slot.semester || activeSchool.currentSemester || systemConfig.currentSemester,
        }));

        const deletedStudentIds = readDeletedIdsCache('student', activeSchool.id);
        const deletedTeacherIds = readDeletedIdsCache('teacher', activeSchool.id);
        const deletedCourseIds = readDeletedIdsCache('course', activeSchool.id);
        const deletedStudentSet = new Set(deletedStudentIds);
        const deletedCourseSet = new Set(deletedCourseIds);
        if (deletedStudentSet.size > 0) {
          resolvedStudents = resolvedStudents.filter((s) => !deletedStudentSet.has(s.id));
          deletedStudentGrades = resolvedGrades.filter((g) => deletedStudentSet.has(g.studentId));
          resolvedGrades = resolvedGrades.filter((g) => !deletedStudentSet.has(g.studentId));
          resolvedAttendance = resolvedAttendance.filter((a) => !deletedStudentSet.has(a.studentId));
          resolvedCourses = resolvedCourses.map((c) => ({
            ...c,
            enrolledStudentIds: (c.enrolledStudentIds || []).filter((id) => !deletedStudentSet.has(id)),
          }));
        }
        if (deletedTeacherIds.length > 0) {
          resolvedTeachers = resolvedTeachers.filter((t) => !deletedTeacherIds.includes(t.id));
        }
        if (deletedCourseSet.size > 0) {
          resolvedCourses = resolvedCourses.filter((c) => !deletedCourseSet.has(c.id));
          resolvedGrades = resolvedGrades.filter((g) => !deletedCourseSet.has(g.courseId));
          resolvedTimetableSlots = resolvedTimetableSlots.map((slot) =>
            slot.courseId && deletedCourseSet.has(slot.courseId) ? { ...slot, courseId: undefined } : slot
          );
        }

        const studentRefs = new Set(resolvedStudents.map((student) => student.id.trim().toLowerCase()));
        const studentNumberCounts = new Map<string, number>();
        resolvedStudents.forEach((student) => {
          const number = student.studentIdNumber.trim().toLowerCase();
          if (number) studentNumberCounts.set(number, (studentNumberCounts.get(number) || 0) + 1);
        });
        resolvedStudents.forEach((student) => {
          const number = student.studentIdNumber.trim().toLowerCase();
          if (number && studentNumberCounts.get(number) === 1) studentRefs.add(number);
        });
        const invalidGradeRows = [...new Map(
          [...deletedStudentGrades, ...resolvedGrades.filter(
            (grade) => !studentRefs.has(grade.studentId.trim().toLowerCase())
          )].map((grade) => [grade.id, grade])
        ).values()];
        resolvedGrades = resolvedGrades.filter(
          (grade) => studentRefs.has(grade.studentId.trim().toLowerCase())
        );
        setOrphanedGrades(invalidGradeRows);

        const normalizedGrades = resolvedGrades.map((grade) => {
          if (isSpecialMoeGrade(grade.letterGrade)) {
            return { ...grade, gradePoint: 0 };
          }
          const currentGrade = calculateGrade(grade.totalScore, systemConfig.gradingSystem);
          return {
            ...grade,
            letterGrade: currentGrade.letter,
            gradePoint: currentGrade.point,
          };
        });
        const syncedStudents = resolvedStudents.map((stu) => {
          const summary = calculateStudentAcademicSummary({
            student: stu,
            courses: resolvedCourses,
            grades: normalizedGrades,
            gradingSystem: systemConfig.gradingSystem,
            currentAcademicYear: activeSchool.academicYear || systemConfig.academicYear,
            currentSemester: activeSchool.currentSemester || systemConfig.currentSemester,
          });
          if (summary.hideGpaCalculations) return stu;
          if (!summary.hasRecordedGrades || summary.gpax === null) {
            return { ...stu, gpa: 0 };
          }
          return { ...stu, gpa: summary.gpax };
        });

        const pendingAvatars = readPendingAvatarCache(activeSchool.id, currentUser.id);
        let reconciledUserAvatar = pendingAvatars.self || currentUser.avatarUrl || '';
        let reconciledStudents = syncedStudents.map((stu) => {
          const pendingStuAvatar = pendingAvatars.students?.[stu.id];
          return pendingStuAvatar ? { ...stu, avatarUrl: pendingStuAvatar } : stu;
        });
        let reconciledTeachers = resolvedTeachers.map((tch) => {
          const pendingTchAvatar = pendingAvatars.teachers?.[tch.id];
          return pendingTchAvatar ? { ...tch, avatarUrl: pendingTchAvatar } : tch;
        });

        if (currentUser.role === 'student') {
          const ownStu = resolveOwnStudent(currentUser, reconciledStudents);
          if (ownStu) {
            if (reconciledUserAvatar) {
              if (ownStu.avatarUrl !== reconciledUserAvatar) {
                reconciledStudents = reconciledStudents.map((stu) =>
                  stu.id === ownStu.id ? { ...stu, avatarUrl: reconciledUserAvatar } : stu
                );
              }
            } else if (ownStu.avatarUrl) {
              reconciledUserAvatar = ownStu.avatarUrl;
            }
          }
        } else if (['teacher', 'admin', 'super_admin'].includes(currentUser.role)) {
          const ownTch = resolveOwnTeacher(currentUser, reconciledTeachers);
          if (ownTch) {
            if (reconciledUserAvatar) {
              if (ownTch.avatarUrl !== reconciledUserAvatar) {
                reconciledTeachers = reconciledTeachers.map((tch) =>
                  tch.id === ownTch.id ? { ...tch, avatarUrl: reconciledUserAvatar } : tch
                );
              }
            } else if (ownTch.avatarUrl) {
              reconciledUserAvatar = ownTch.avatarUrl;
            }
          }
        }

        if (reconciledUserAvatar && reconciledUserAvatar !== (currentUser.avatarUrl || '')) {
          setCurrentUser((prev) =>
            prev && prev.id === currentUser.id ? { ...prev, avatarUrl: reconciledUserAvatar } : prev
          );
        }

        setStudents(reconciledStudents);
        setTeachers(reconciledTeachers);
        setCourses(resolvedCourses);
        setGrades(normalizedGrades);
        academicHandlers.captureBaselineGradeVersions(normalizedGrades);
        setAttendance(resolvedAttendance);
        setAnnouncements(data.announcements);
        setSchoolPeriods(data.schoolPeriods);
        setTimetableSlots(resolvedTimetableSlots);

        const realDbGates = sanitizeSchoolCampusGates(data.campusGates, activeSchool.id);
        if (realDbGates.length > 0) {
          setCampusGates(realDbGates);
          const primaryDbGate = realDbGates.find((g) => g.isPrimary) || realDbGates[0];
          if (primaryDbGate && isValidCoordinatePair(primaryDbGate.lat, primaryDbGate.lng)) {
            setActiveSchool((prev) =>
              prev.id === activeSchool.id
                ? {
                    ...prev,
                    latitude: primaryDbGate.lat,
                    longitude: primaryDbGate.lng,
                    geofenceRadiusMeters: primaryDbGate.radiusMeters,
                  }
                : prev
            );
            setSystemConfig((prev) => ({
              ...prev,
              latitude: primaryDbGate.lat,
              longitude: primaryDbGate.lng,
              geofenceRadiusMeters: primaryDbGate.radiusMeters,
            }));
          }
          writeCampusGatesCache(activeSchool.id, realDbGates);
        } else {
          const fallbackSchoolGate = buildPrimaryGateFromSchool(activeSchool);
          const resolvedGates = fallbackSchoolGate ? [fallbackSchoolGate] : [];
          setCampusGates(resolvedGates);
          writeCampusGatesCache(activeSchool.id, resolvedGates);
        }

        setLessons((prev) => prev.length > 0 ? prev.filter((l) => l.schoolId === activeSchool.id) : []);
        setAssignments(data.assignments || []);
        setQuestions((prev) => prev.length > 0 ? prev.filter((q) => q.schoolId === activeSchool.id) : []);
        setPlayerScores((prev) => prev);
        setRewardItems((prev) => (prev.length > 0 ? prev : DEFAULT_ARCADE_REWARDS));
        const remotePeriodAttendance = data.periodAttendance || [];
        const cachedPeriodAttendance = readPeriodAttendanceCache(activeSchool.id);
        const mergedPeriodAttendance = [...remotePeriodAttendance];
        for (const cachedRecord of cachedPeriodAttendance) {
          const existingIndex = mergedPeriodAttendance.findIndex(
            (record) =>
              record.id === cachedRecord.id ||
              (
                record.studentId === cachedRecord.studentId &&
                record.courseId === cachedRecord.courseId &&
                record.date === cachedRecord.date &&
                record.periodNumber === cachedRecord.periodNumber &&
                (record.recordType || 'check_in') === (cachedRecord.recordType || 'check_in')
              ),
          );
          if (existingIndex >= 0) {
            continue;
          } else {
            mergedPeriodAttendance.push(cachedRecord);
          }
        }
        setPeriodAttendance(mergedPeriodAttendance);
        setPortfolioItems((prev) => {
          const cachedPortfolio = readPortfolioItemsCache(activeSchool.id);
          if (cachedPortfolio) return cachedPortfolio;
          return prev.length > 0 ? prev.filter((p) => p.schoolId === activeSchool.id) : [];
        });
        setBehaviorRecords((prev) => prev.length > 0 ? prev.filter((b) => b.schoolId === activeSchool.id) : []);
        setSdqAssessments((prev) => prev.length > 0 ? prev.filter((s) => s.schoolId === activeSchool.id) : []);
        setInfirmaryVisits((prev) => prev.length > 0 ? prev.filter((i) => i.schoolId === activeSchool.id) : []);
        setHomeworkSubmissions(data.homeworkSubmissions || []);
        setLeaveRequests(data.leaveRequests || []);
        setPickupPasses(getCachedPickupPasses(activeSchool.id));
        setRemediationLogs(getCachedRemediations(activeSchool.id));
        void fetchSchoolPickupPasses(activeSchool.id)
          .then((res) => {
            if (active && !res.disabledByAdmin) setPickupPasses(res.passes);
          })
          .catch(() => {});
        void fetchSchoolRemediations(activeSchool.id)
          .then((res) => {
            if (active && !res.disabledByAdmin) setRemediationLogs(res.remediations);
          })
          .catch(() => {});
        setIsDataReady(true);
        setLoadedSchoolId(activeSchool.id);
      })
      .catch((error: unknown) => {
        if (!active) return;
        setDataLoadError(error instanceof Error ? error.message : String(error));
      });
    return () => {
      active = false;
    };
  }, [currentUser?.id, currentUser?.role, activeSchool.id, isSuperAdminSchoolView, operationalRoleReady]);

  // Load Student Records (portfolio, behavior, sdq, infirmary)
  useEffect(() => {
    if (!activeSchool.id || !currentUser || !isDataReady) return;
    let active = true;
    const schoolStudents = students.filter((s) => belongsToSchool(s, activeSchool.id));

    const loadStudentRecords = async () => {
      const [portfolioResult, behaviorResult, sdqResult, infirmaryResult] = await Promise.allSettled([
        loadSchoolStudentRecords<PortfolioItem>(activeSchool.id, 'portfolio'),
        loadSchoolStudentRecords<BehaviorRecord>(activeSchool.id, 'behavior'),
        loadSchoolStudentRecords<SdqAssessment>(activeSchool.id, 'sdq'),
        loadSchoolStudentRecords<InfirmaryVisit>(activeSchool.id, 'infirmary'),
      ]);
      if (!active) return;

      const failures = [portfolioResult, behaviorResult, sdqResult, infirmaryResult]
        .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
        .map((result) => result.reason instanceof Error ? result.reason.message : String(result.reason));
      if (failures.length > 0) {
        setDataSyncError(failures[0]);
        setDataSyncWarnings((prev) => [...new Set([...prev, ...failures])]);
      }

      if (portfolioResult.status === 'fulfilled') {
        const cachedRaw = readPortfolioItemsCache(activeSchool.id) || [];
        const cachedItems = cachedRaw.filter((item) => belongsToSchool(item, activeSchool.id));
        const byId = new Map<string, PortfolioItem>();
        cachedItems.forEach((item) => byId.set(item.id, { ...item, schoolId: activeSchool.id }));
        portfolioResult.value.forEach((item) => byId.set(item.id, { ...item, schoolId: activeSchool.id }));
        setPortfolioItems([...byId.values()]);

        const remoteIds = new Set(portfolioResult.value.map((item) => item.id));
        const localItemsToMigrate = cachedItems.filter((item) => !remoteIds.has(item.id));
        if (localItemsToMigrate.length > 0) {
          const migrationResults = await Promise.allSettled(localItemsToMigrate.map((item) => {
            const student = item.ownerRole === 'student'
              ? schoolStudents.find((candidate) => candidate.id === item.ownerId)
                || (item.ownerId === currentUser.id && currentUser.studentRecordId
                  ? schoolStudents.find((candidate) => candidate.id === currentUser.studentRecordId)
                  : undefined)
              : undefined;
            return saveSchoolStudentRecord({
              schoolId: activeSchool.id,
              recordKind: 'portfolio',
              recordId: item.id,
              studentId: student?.id,
              ownerUserId: item.ownerId === currentUser.id ? currentUser.id : undefined,
              record: { ...item, schoolId: activeSchool.id },
            });
          }));
          const migrationFailures = migrationResults
            .filter((result): result is PromiseRejectedResult => result.status === 'rejected')
            .map((result) => result.reason instanceof Error ? result.reason.message : String(result.reason));
          if (active && migrationFailures.length > 0) {
            setDataSyncError(migrationFailures[0]);
            setDataSyncWarnings((prev) => [...new Set([...prev, ...migrationFailures])]);
          }
        }
      }
      if (behaviorResult.status === 'fulfilled') setBehaviorRecords(behaviorResult.value);
      if (sdqResult.status === 'fulfilled') setSdqAssessments(sdqResult.value);
      if (infirmaryResult.status === 'fulfilled') setInfirmaryVisits(infirmaryResult.value);
    };

    void loadStudentRecords().catch((error: unknown) => {
      if (active) {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
        setDataSyncWarnings((prev) => [...new Set([...prev, message])]);
      }
    });
    return () => {
      active = false;
    };
  }, [activeSchool.id, currentUser?.id, loadedSchoolId, isDataReady]);

  // Arcade Profiles, Rewards Catalog & Redemptions
  useEffect(() => {
    if (!activeSchool.id || !operationalRoleReady) return;
    let active = true;
    Promise.all([
      loadSchoolArcadeProfiles(activeSchool.id),
      loadSchoolRewardsCatalog(activeSchool.id),
      loadSchoolRewardRedemptions(activeSchool.id),
    ])
      .then(([profiles, catalog, redemptions]) => {
        if (!active) return;
        setPlayerScores(profiles);
        setRewardItems(catalog);
        setRewardRedemptions(redemptions);
      })
      .catch((error) => {
        console.warn('[Arcade] Could not load school arcade state:', error);
      });
    return () => {
      active = false;
    };
  }, [activeSchool.id, operationalRoleReady]);

  // Package Catalog & School Feature Flags
  useEffect(() => {
    let active = true;
    void loadPackageCatalog();
    if (!activeSchool.id) {
      return () => {
        active = false;
      };
    }
    const cachedFlags = getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1');
    setFeatureFlagsBySchool((prev) => (prev[activeSchool.id] ? prev : { ...prev, [activeSchool.id]: cachedFlags }));
    setSystemConfig((prev) => applyAttendanceTimesToConfig(prev, cachedFlags));
    loadSchoolFeatureFlagsFromDb(activeSchool.id, activeSchool.schoolTier || 'level_1')
      .then((flags) => {
        if (!active) return;
        setFeatureFlagsBySchool((prev) => ({ ...prev, [activeSchool.id]: flags }));
        setSystemConfig((prev) => applyAttendanceTimesToConfig(prev, flags));
      })
      .catch((error) => {
        console.warn('[FeatureFlags] Could not load school feature flags:', error);
      });
    return () => {
      active = false;
    };
  }, [activeSchool.id, activeSchool.schoolTier]);

  // Hydrate unified student OBEC/MOE registration, campus records & qualitative evaluations
  useEffect(() => {
    if (!isDataReady || !activeSchool.id || loadedSchoolId !== activeSchool.id) {
      return;
    }
    const year = systemConfig.academicYear || '2569';
    const sem = systemConfig.currentSemester || '1';
    void hydrateSchoolRegistryFromSupabase(activeSchool.id, year, sem);
    void hydrateCampusDataFromSupabase(activeSchool.id);
    void hydrateMoeQualitativeFromSupabase(activeSchool.id, year, sem);
  }, [
    isDataReady,
    activeSchool.id,
    loadedSchoolId,
    systemConfig.academicYear,
    systemConfig.currentSemester,
  ]);

  // Multi-user school-scoped Realtime synchronization (attendance, leave_requests, grades)
  useEffect(() => {
    if (!isDataReady || !activeSchool.id || loadedSchoolId !== activeSchool.id || !currentUser) {
      return;
    }
    const targetSchoolId = activeSchool.id;
    let lastRealtimeRefreshAt = 0;

    return subscribeSchoolRealtimeSync(targetSchoolId, (batch) => {
      const now = Date.now();
      if (now - lastRealtimeRefreshAt < 2500) return;
      lastRealtimeRefreshAt = now;

      if (batch.tables.includes('attendance')) {
        const today = getLocalDateString();
        void loadAttendanceRangeFromSupabase(targetSchoolId, today, today)
          .then((freshRows) => {
            if (!freshRows.length) return;
            skipNextOfflineRowSyncRef.current = true;
            setAttendance((prev) => {
              const merged = new Map(prev.map((r) => [r.id, r]));
              for (const row of freshRows) {
                merged.set(row.id, row);
              }
              return Array.from(merged.values());
            });
          })
          .catch(() => undefined);
      }

      if (batch.tables.includes('leave_requests') || batch.tables.includes('grades')) {
        emitAppToast({
          tone: 'info',
          message: 'ตรวจพบการอัปเดตข้อมูลล่าสุดจากผู้ใช้งานอื่นในโรงเรียน',
        });
      }
    });
  }, [isDataReady, activeSchool.id, loadedSchoolId, currentUser?.id]);

  // Incremental Supabase sync queue
  useEffect(() => {
    if (
      !currentUser ||
      (currentUser.role === 'super_admin' && !isSuperAdminSchoolView) ||
      !['super_admin', 'admin', 'teacher'].includes(currentUser.role) ||
      !isDataReady ||
      loadedSchoolId !== activeSchool.id
    ) return;
    if (skipNextOfflineRowSyncRef.current) {
      skipNextOfflineRowSyncRef.current = false;
      lastSyncedRowsBySchoolRef.current.set(activeSchool.id, getCurrentSchoolSyncRows());
      return;
    }
    if (currentUser.role === 'super_admin' && skipNextSuperAdminSyncRef.current) {
      skipNextSuperAdminSyncRef.current = false;
      lastSyncedRowsBySchoolRef.current.set(activeSchool.id, getCurrentSchoolSyncRows());
      return;
    }
    const timeoutId = window.setTimeout(() => {
      syncQueueRef.current = syncQueueRef.current.then(async () => {
        const rows = getCurrentSchoolSyncRows();
        const previousRows = lastSyncedRowsBySchoolRef.current.get(activeSchool.id);
        const changedIds = {
          students: findChangedRowIds(rows.students, previousRows?.students),
          teachers: findChangedRowIds(rows.teachers, previousRows?.teachers),
          courses: findChangedRowIds(rows.courses, previousRows?.courses),
          grades: findChangedRowIds(rows.grades, previousRows?.grades),
          attendance: findChangedRowIds(rows.attendance, previousRows?.attendance),
          announcements: findChangedRowIds(rows.announcements, previousRows?.announcements),
        };
        if (!hasChangedRowIds(changedIds)) return;
        const result = await syncDataToSupabase({
          school: activeSchool,
          role: currentUser.role,
          ...rows,
          changedIds,
        });
        if (result.success) lastSyncedRowsBySchoolRef.current.set(activeSchool.id, rows);
        setDataSyncError(result.success ? null : result.message);
        setDataSyncWarnings(result.warnings || []);
        setDataSyncSummary(result.warnings && result.warnings.length > 0 ? result.message : null);
      }).catch((error: unknown) => {
        const errMsg = error instanceof Error ? error.message : String(error);
        setDataSyncError(errMsg);
      });
    }, 500);
    return () => window.clearTimeout(timeoutId);
  }, [
    currentUser?.id,
    currentUser?.role,
    isSuperAdminSchoolView,
    isDataReady,
    loadedSchoolId,
    activeSchool,
    students,
    teachers,
    courses,
    grades,
    attendance,
    announcements,
  ]);

  // Helper slices for handlers
  const activeSchoolCourses = courses.filter((c) => belongsToSchool(c, activeSchool.id));
  const activeSchoolStudents = students.filter((s) => belongsToSchool(s, activeSchool.id));
  const activeSchoolTeachers = teachers.filter((t) => belongsToSchool(t, activeSchool.id));
  const activeSchoolAssignments = assignments.filter((a) => belongsToSchool(a, activeSchool.id));
  const activeSchoolLessons = lessons.filter((l) => belongsToSchool(l, activeSchool.id));
  const activeSchoolGrades = grades.filter((g) => belongsToSchool(g, activeSchool.id));
  const activeSchoolHomeworkSubmissions = homeworkSubmissions.filter((h) => belongsToSchool(h, activeSchool.id));
  const timetableAcademicYear = normalizeTimetableAcademicYear(activeSchool.academicYear || systemConfig.academicYear);
  const timetableSemester = activeSchool.currentSemester || systemConfig.currentSemester;

  const academicHandlers = useAcademicDomainHandlers({
    activeSchool,
    currentUser,
    currentRole,
    systemConfig,
    schoolPermissions,
    students,
    setStudents,
    courses,
    setCourses,
    grades,
    setGrades,
    lessons,
    setLessons,
    assignments,
    setAssignments,
    homeworkSubmissions,
    setHomeworkSubmissions,
    periodAttendance,
    setPeriodAttendance,
    timetableSlots,
    setTimetableSlots,
    schoolPeriods,
    setSchoolPeriods,
    activeSchoolCourses,
    activeSchoolStudents,
    activeSchoolTeachers,
    activeSchoolAssignments,
    activeSchoolLessons,
    activeSchoolGrades,
    activeSchoolHomeworkSubmissions,
    timetableAcademicYear,
    timetableSemester,
    setDataSyncError,
    onConfirmModalRequested,
  });

  const attendanceAndCareHandlers = useAttendanceAndCareHandlers({
    activeSchool,
    setActiveSchool,
    setSchools,
    setSystemConfig,
    currentUser,
    featureFlagsBySchool,
    attendance,
    setAttendance,
    periodAttendance,
    setPeriodAttendance,
    timetableSlots,
    leaveRequests,
    setLeaveRequests,
    setCampusGates,
    setBehaviorRecords,
    setSdqAssessments,
    infirmaryVisits,
    setInfirmaryVisits,
    pickupPasses,
    setPickupPasses,
    remediationLogs,
    setRemediationLogs,
    assignments,
    homeworkSubmissions,
    grades,
    playerScores,
    setPlayerScores,
    students,
    courses,
    activeSchoolStudents,
    activeSchoolTeachers,
    skipNextOfflineRowSyncRef,
    lastSyncedRowsBySchoolRef,
    setDataSyncError,
    setDataSyncWarnings,
  });

  const peopleAndGamificationHandlers = usePeopleAndGamificationHandlers({
    activeSchool,
    currentUser,
    setCurrentUser,
    currentRole,
    students,
    setStudents,
    teachers,
    setTeachers,
    setCourses,
    setGrades,
    setAttendance,
    setPeriodAttendance,
    setLessons,
    setAssignments,
    setHomeworkSubmissions,
    setLeaveRequests,
    setBehaviorRecords,
    setSdqAssessments,
    setInfirmaryVisits,
    setPortfolioItems,
    setAnnouncements,
    setQuestions,
    centralExamPacks,
    schoolExamEntitlements,
    setSchoolExamEntitlements,
    playerScores,
    setPlayerScores,
    rewardItems,
    setRewardItems,
    rewardRedemptions,
    setRewardRedemptions,
    orphanedGrades,
    setOrphanedGrades,
    setIsCleaningOrphanedGrades,
    activeSchoolStudents,
    featureFlagsBySchool,
    setDataSyncError,
    onConfirmModalRequested,
    onRecordAttendance: attendanceAndCareHandlers.handleRecordAttendance,
  });

  const applyAttendanceTimesToConfig = (
    prev: SystemConfig,
    flags: Partial<SchoolFeatureFlags> | null | undefined,
  ): SystemConfig => {
    if (!flags) return prev;
    const nextStart = normalizeCutoffTime(flags.schoolStartTime, prev.schoolStartTime || '07:50');
    const nextLate = normalizeCutoffTime(flags.lateCutoffTime, prev.lateCutoffTime || '08:00');
    const nextAbsence = normalizeCutoffTime(flags.absenceCutoffTime, prev.absenceCutoffTime || '09:00');
    const nextCheckout = normalizeCutoffTime(flags.checkoutStartTime, prev.checkoutStartTime || '15:30');
    if (
      prev.schoolStartTime === nextStart &&
      prev.lateCutoffTime === nextLate &&
      prev.absenceCutoffTime === nextAbsence &&
      prev.checkoutStartTime === nextCheckout
    ) {
      return prev;
    }
    return {
      ...prev,
      schoolStartTime: nextStart,
      lateCutoffTime: nextLate,
      absenceCutoffTime: nextAbsence,
      checkoutStartTime: nextCheckout,
    };
  };

  // School & Auth Actions
  const handleSelectActiveSchool = (school: School) => {
    setActiveSchool(school);
    const schoolFlags =
      featureFlagsBySchool[school.id] ||
      getSchoolFeatureFlags(school.id, school.schoolTier || 'level_1');
    setSystemConfig((prev) =>
      applyAttendanceTimesToConfig(
        {
          ...prev,
          schoolNameEn: school.nameEn,
          schoolNameTh: school.nameTh,
          academicYear: school.academicYear,
          currentSemester: school.currentSemester,
          semesterOptions: school.semesterOptions || DEFAULT_SEMESTER_OPTIONS,
          gradingSystem: school.gradingSystem || 'thai',
          staffPositionOptions: school.staffPositionOptions || DEFAULT_STAFF_POSITION_OPTIONS,
        },
        schoolFlags,
      ),
    );
  };

  const handleViewSchool = (school: School) => {
    if (currentRole !== 'super_admin') return;
    handleSelectActiveSchool(school);
    setIsSuperAdminSchoolView(true);
    navCallbacksRef.current.onViewSchoolNavigate();
  };

  const handleToggleSchoolStatus = async (schoolId: string, nextStatus: School['status']) => {
    const school = schools.find((item) => item.id === schoolId);
    if (!school) throw new Error('School not found.');
    if (school.status === 'pending') {
      throw new Error('Pending registrations must be approved from the registration queue.');
    }
    await updateSchoolStatusInSupabase(schoolId, nextStatus);
    setSchools((current) => current.map((s) => (
      s.id === schoolId ? { ...s, status: nextStatus } : s
    )));
    setActiveSchool((current) => (
      current.id === schoolId ? { ...current, status: nextStatus } : current
    ));
  };

  const handleUpdateSchool = async (updates: Partial<School>) => {
    try {
      if (!currentUser || !['admin', 'super_admin'].includes(currentUser.role)) {
        throw new Error('เฉพาะผู้ดูแลโรงเรียนเท่านั้นที่แก้ไขการตั้งค่าโรงเรียนได้');
      }
      if (updates.roomOptions) {
        const previousRoomOptions = activeSchool.roomOptions || [];
        const nextRoomOptions = updates.roomOptions;
        const roomRenames = new Map<string, string>();
        const previousKeys = previousRoomOptions.map(normalizeTimetableRoomKey);
        const nextKeys = nextRoomOptions.map(normalizeTimetableRoomKey);
        const previousSet = new Set(previousKeys);
        const nextSet = new Set(nextKeys);
        const removedKeys = previousKeys.filter((key) => !nextSet.has(key));
        const addedKeys = nextKeys.filter((key) => !previousSet.has(key));
        const unambiguousRename =
          previousKeys.length === nextKeys.length &&
          removedKeys.length === addedKeys.length &&
          removedKeys.every((removedKey) => {
            const index = previousKeys.indexOf(removedKey);
            return addedKeys[removedKeys.indexOf(removedKey)] === nextKeys[index];
          });
        if (unambiguousRename) {
          previousKeys.forEach((previousKey, index) => {
            const nextKey = nextKeys[index];
            if (previousKey && nextKey && previousKey !== nextKey) {
              roomRenames.set(previousKey, nextKey);
            }
          });
        }

        if (roomRenames.size > 0) {
          setStudents((current) => current.map((student) => {
            if (!belongsToSchool(student, activeSchool.id)) return student;
            const currentRoom = normalizeTimetableRoomKey(
              canonicalSchoolRoom(student.gradeLevel, student.room)
            );
            const nextRoom = roomRenames.get(currentRoom);
            return nextRoom ? { ...student, room: nextRoom } : student;
          }));
          setTeachers((current) => current.map((teacher) => {
            if (!belongsToSchool(teacher, activeSchool.id)) return teacher;
            const homeroomClasses = (teacher.homeroomClasses || []).map((room) => {
              const key = normalizeTimetableRoomKey(room);
              return roomRenames.get(key) || room;
            });
            return { ...teacher, homeroomClasses };
          }));
          setCourses((current) => current.map((course) => {
            if (!belongsToSchool(course, activeSchool.id)) return course;
            const key = normalizeTimetableRoomKey(course.room);
            return roomRenames.get(key) ? { ...course, room: roomRenames.get(key)! } : course;
          }));
          setTimetableSlots((current) => current.map((slot) => {
            if (!belongsToSchool(slot, activeSchool.id)) return slot;
            const roomKey = normalizeTimetableRoomKey(slot.room);
            const classRoomKey = normalizeTimetableRoomKey(slot.classRoom);
            return {
              ...slot,
              ...(roomRenames.get(roomKey) ? { room: roomRenames.get(roomKey)! } : {}),
              ...(roomRenames.get(classRoomKey) ? { classRoom: roomRenames.get(classRoomKey)! } : {}),
            };
          }));
          const renamedTimetableSlots = timetableSlots
            .filter((slot) => belongsToSchool(slot, activeSchool.id))
            .map((slot) => {
              const roomKey = normalizeTimetableRoomKey(slot.room);
              const classRoomKey = normalizeTimetableRoomKey(slot.classRoom);
              return {
                ...slot,
                ...(roomRenames.get(roomKey) ? { room: roomRenames.get(roomKey)! } : {}),
                ...(roomRenames.get(classRoomKey) ? { classRoom: roomRenames.get(classRoomKey)! } : {}),
              };
            });
          if (renamedTimetableSlots.length > 0) {
            await saveTimetableSlotsToDb(activeSchool.id, renamedTimetableSlots);
          }
          setAttendance((current) => current.map((record) => {
            if (!belongsToSchool(record, activeSchool.id) || !record.userDepartmentOrRoom) return record;
            const roomKey = normalizeTimetableRoomKey(record.userDepartmentOrRoom);
            return roomRenames.get(roomKey)
              ? { ...record, userDepartmentOrRoom: roomRenames.get(roomKey)! }
              : record;
          }));
        }
      }
      await updateSchoolSettingsInSupabase(activeSchool.id, updates);
      if (updates.gradingSystem && updates.gradingSystem !== systemConfig.gradingSystem) {
        const targetMode = updates.gradingSystem;
        const recalculatedGrades = grades.map((grade) => {
          if (!belongsToSchool(grade, activeSchool.id)) return grade;
          if (isSpecialMoeGrade(grade.letterGrade)) {
            return { ...grade, gradePoint: 0 };
          }
          const nextGrade = calculateGrade(grade.totalScore, targetMode);
          return {
            ...grade,
            letterGrade: nextGrade.letter,
            gradePoint: nextGrade.point,
          };
        });
        setGrades(recalculatedGrades);
        academicHandlers.syncStudentGpaFromGrades(recalculatedGrades, undefined, activeSchoolCourses, targetMode);
      }
      setActiveSchool((prev) => {
        const next = { ...prev, ...updates };
        const settingsKey = `${STORAGE_KEYS.schoolCustomSettingsPrefix}${next.id}`;
        const existing = safeReadJson<Record<string, unknown>>(settingsKey, {});
        safeWriteJson(settingsKey, { ...existing, ...updates });
        return next;
      });
      setSchools((prev) =>
        prev.map((school) => (school.id === activeSchool.id ? { ...school, ...updates } : school))
      );
      setSystemConfig((prev) => ({
        ...prev,
        ...(updates.academicYear !== undefined ? { academicYear: updates.academicYear } : {}),
        ...(updates.currentSemester !== undefined ? { currentSemester: updates.currentSemester } : {}),
        ...(updates.semesterOptions !== undefined ? { semesterOptions: updates.semesterOptions } : {}),
        ...(updates.gradingSystem !== undefined ? { gradingSystem: updates.gradingSystem } : {}),
        ...(updates.staffPositionOptions !== undefined ? { staffPositionOptions: updates.staffPositionOptions } : {}),
      }));
      if (updates.academicYear !== undefined || updates.currentSemester !== undefined) {
        appendAuditLog(activeSchool.id, {
          actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
          actorRole: currentUser.role,
          actionType: 'academic_period_update',
          targetLabel: activeSchool.nameTh || activeSchool.id,
          details: `ปีการศึกษา ${updates.academicYear ?? activeSchool.academicYear} ภาคเรียนที่ ${updates.currentSemester ?? activeSchool.currentSemester}`,
        });
      }
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  const handleUpdateAcademicPeriod = async (
    academicYear: string,
    currentSemester: string,
    semesterOptions?: string[]
  ) => {
    await handleUpdateSchool({
      academicYear,
      currentSemester,
      ...(semesterOptions ? { semesterOptions } : {}),
    });
  };

  const handleCopyCoursesToSchool = (newCourses: Course[]) => {
    if (newCourses.length === 0) return;
    setCourses((prev) => [...newCourses.map((c) => ({ ...c, schoolId: activeSchool.id })), ...prev]);
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'academic_period_update',
        targetLabel: activeSchool.nameTh || activeSchool.id,
        details: `คัดลอกรายวิชาจากคลังย้อนหลังมาใช้งาน ${newCourses.length} วิชา`,
      });
    }
  };

  const handleApplyAcademicRollover = async (payload: {
    academicYear: string;
    currentSemester: string;
    newCourses: Course[];
    newTimetableSlots: TimetableSlot[];
    promotedStudents?: Student[];
  }) => {
    await handleUpdateSchool({
      academicYear: payload.academicYear,
      currentSemester: payload.currentSemester,
    });
    if (payload.newCourses.length > 0) {
      setCourses((prev) => [...payload.newCourses, ...prev]);
    }
    if (payload.newTimetableSlots.length > 0) {
      setTimetableSlots((prev) => [...payload.newTimetableSlots, ...prev]);
      await saveTimetableSlotsToDb(activeSchool.id, payload.newTimetableSlots).catch((err) => {
        console.warn('[Rollover] Failed to persist rolled-over timetable slots:', err);
        setDataSyncError('บันทึกตารางสอนภาคเรียนใหม่ไม่สำเร็จ กรุณาลองบันทึกอีกครั้ง');
      });
    }
    if (payload.promotedStudents && payload.promotedStudents.length > 0) {
      const promotedMap = new Map(payload.promotedStudents.map((s) => [s.id, s]));
      setStudents((prev) => prev.map((s) => promotedMap.get(s.id) || s));
    }
  };

  const handleUpdateSchoolFeatureFlags = (
    schoolId: string,
    flags: SchoolFeatureFlags,
    options?: { skipDbSync?: boolean },
  ) => {
    setFeatureFlagsBySchool((prev) => ({ ...prev, [schoolId]: flags }));
    setSchools((prev) =>
      prev.map((school) =>
        school.id === schoolId
          ? { ...school, schoolTier: flags.tier, aiStudentEnabled: flags.allowStudentsAi }
          : school
      )
    );
    setActiveSchool((prev) =>
      prev.id === schoolId
        ? { ...prev, schoolTier: flags.tier, aiStudentEnabled: flags.allowStudentsAi }
        : prev
    );
    if (schoolId === activeSchool.id) {
      setSystemConfig((prev) => applyAttendanceTimesToConfig(prev, flags));
    }
    if (!options?.skipDbSync) {
      void saveSchoolFeatureFlagsToDb(schoolId, flags);
    }
    if (currentUser) {
      appendAuditLog(schoolId, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'feature_flags_update',
        targetLabel: flags.tier,
        details: `อัปเดตแพ็กเกจโมดูล (${flags.tier}) · สิทธิ์ AI นักเรียน: ${flags.allowStudentsAi ? 'เปิด' : 'ปิด'} · ลบรูปเซลฟี่อัตโนมัติ: ${flags.autoDeleteSelfiesAfterCheckout === false ? 'ปิด' : `เปิด (${normalizeSelfieRetentionMinutes(flags.selfieRetentionAfterCheckoutMinutes)} นาทีหลังเช็คเอาท์)`}`,
      });
    }
  };

  useEffect(() => {
    if (
      !isDataReady ||
      !activeSchool.id ||
      loadedSchoolId !== activeSchool.id ||
      !currentUser ||
      !['admin', 'super_admin'].includes(currentUser.role)
    ) {
      return;
    }

    const schoolFlags = featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1');
    if (schoolFlags.autoDeleteSelfiesAfterCheckout === false) {
      return;
    }

    const throttleKey = `eduverse_selfie_cleanup_last_${activeSchool.id}`;
    const now = Date.now();
    try {
      const lastRun = Number(window.sessionStorage.getItem(throttleKey) || '0');
      if (Number.isFinite(lastRun) && now - lastRun < 10 * 60 * 1000) {
        return;
      }
      window.sessionStorage.setItem(throttleKey, String(now));
    } catch {
      // ignore sessionStorage errors
    }

    const timerId = window.setTimeout(() => {
      void attendanceAndCareHandlers.handleCleanupDueSelfies({ silent: true }).catch(() => {});
    }, 3000);

    return () => window.clearTimeout(timerId);
  }, [
    activeSchool.id,
    activeSchool.schoolTier,
    currentUser,
    featureFlagsBySchool,
    attendanceAndCareHandlers.handleCleanupDueSelfies,
    isDataReady,
    loadedSchoolId,
  ]);

  const handleLogout = async () => {
    try {
      if (currentUser?.id) {
        try {
          await clearSchoolSnapshotsForUser(currentUser.id);
        } catch (cacheError) {
          console.warn("Could not clear this account's offline data cache:", cacheError);
        }
      }
      clearAuditLogs();
      clearQueryCache();
      await signOutFromSupabase();
      clearSavedNavState();
      setBiometricSoftLock(null);
      setIsBiometricLocked(false);
      setBiometricLockError(null);
      setCurrentUser(null);
      setAuthenticatedRole(null);
      setOperationalRoleReady(false);
      setIsSuperAdminSchoolView(false);
      setIsDataReady(false);
      setLoadedSchoolId(null);
      setDataLoadError(null);
      setDataSyncError(null);
    } catch (error) {
      setDataLoadError(error instanceof Error ? error.message : String(error));
    }
  };

  const handleLockWithBiometrics = () => {
    if (!currentUser) return;
    setBiometricSoftLock({
      userId: currentUser.id,
      email: currentUser.email,
      fullNameTh: currentUser.fullNameTh,
      fullNameEn: currentUser.fullNameEn,
      role: currentUser.role,
      schoolId: activeSchool.id,
      lockedAt: new Date().toISOString(),
    });
    setBiometricLockError(null);
    setIsBiometricLocked(true);
  };

  const handleUnlockBiometricScreen = async () => {
    if (!currentUser) return;
    setIsUnlockingBiometrics(true);
    setBiometricLockError(null);
    try {
      await verifyBiometricPasskey({ userId: currentUser.id });
      setBiometricSoftLock(null);
      setIsBiometricLocked(false);
    } catch (err) {
      setBiometricLockError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsUnlockingBiometrics(false);
    }
  };

  const handleSwitchOperationalRole = async (
    nextRole: 'admin' | 'teacher',
    canUseAdminMode: boolean,
    canUseTeacherMode: boolean
  ) => {
    if (nextRole === currentRole) return;
    if (nextRole === 'admin' && !canUseAdminMode) return;
    if (nextRole === 'teacher' && !canUseTeacherMode) return;
    if (operationalRoleSwitchRef.current) return;
    operationalRoleSwitchRef.current = true;
    try {
      await setMyOperationalRole(nextRole);
    } catch (error) {
      emitAppToast({
        tone: 'error',
        title: 'เปลี่ยนโหมดไม่สำเร็จ',
        message: error instanceof Error ? error.message : String(error),
      });
      operationalRoleSwitchRef.current = false;
      return;
    }
    operationalRoleSwitchRef.current = false;
    setCurrentUser((user) => (user ? { ...user, role: nextRole } : user));
    setCurrentRole(nextRole);
    navCallbacksRef.current.onRoleSwitchNavigate(nextRole);
  };

  return {
    schools,
    setSchools,
    activeSchool,
    setActiveSchool,
    currentUser,
    setCurrentUser,
    isPasswordRecovery,
    setIsPasswordRecovery,
    isSuperAdminSchoolView,
    setIsSuperAdminSchoolView,
    isDataReady,
    loadedSchoolId,
    dataLoadError,
    isUsingCachedSchoolData,
    dataSyncError,
    setDataSyncError,
    dataSyncWarnings,
    setDataSyncWarnings,
    dataSyncSummary,
    orphanedGrades,
    isCleaningOrphanedGrades,
    isBiometricLocked,
    isUnlockingBiometrics,
    biometricLockError,
    rolePermissions,
    setRolePermissions,
    promotions,
    setPromotions,
    subscriptionPlans,
    setSubscriptionPlans,
    superAdminConfigError,
    setSuperAdminConfigError,
    currentRole,
    authenticatedRole,
    operationalRoleReady,
    students,
    setStudents,
    teachers,
    courses,
    grades,
    attendance,
    announcements,
    systemConfig,
    setSystemConfig,
    lessons,
    setLessons,
    assignments,
    questions,
    playerScores,
    rewardItems,
    rewardRedemptions,
    periodAttendance,
    portfolioItems,
    timetableSlots,
    schoolPeriods,
    behaviorRecords,
    sdqAssessments,
    infirmaryVisits,
    pickupPasses,
    remediationLogs,
    homeworkSubmissions,
    campusGates,
    leaveRequests,
    centralExamPacks,
    schoolExamEntitlements,
    featureFlagsBySchool,
    schoolPermissions,
    schoolSummaryMetrics,
    partialDataFlags,
    loadFullSchoolData: async () => {
      if (!currentUser || !activeSchool.id) return null;
      const fullData = await loadSchoolFullTermData(activeSchool.id, currentUser.id, {
        academicYear: activeSchool.academicYear || systemConfig.academicYear,
        semester: activeSchool.currentSemester || systemConfig.currentSemester,
        role: currentUser.role,
      });
      setStudents(fullData.students);
      setTeachers(fullData.teachers);
      setCourses(fullData.courses);
      setGrades(fullData.grades);
      setAttendance(fullData.attendance);
      setTimetableSlots(fullData.timetableSlots || []);
      setSchoolSummaryMetrics(fullData.summaryMetrics || null);
      setPartialDataFlags({ students: false, grades: false, attendance: false });
      return fullData;
    },
    loadAttendanceHistory,
    handleLogin,
    handleLogout,
    handleLockWithBiometrics,
    handleUnlockBiometricScreen,
    handleSelectActiveSchool,
    handleViewSchool,
    handleToggleSchoolStatus,
    handleUpdateSchool,
    handleUpdateAcademicPeriod,
    handleCopyCoursesToSchool,
    handleApplyAcademicRollover,
    handleUpdateSchoolFeatureFlags,
    handleSwitchOperationalRole,
    ...academicHandlers,
    ...attendanceAndCareHandlers,
    ...peopleAndGamificationHandlers,
  };
}
