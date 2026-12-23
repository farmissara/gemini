import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileEdit,
  FileText,
  Fingerprint,
  Lock,
  MapPin,
  ScanLine,
  Smartphone,
  User,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getLocalDateString } from '../lib/date';
import { findMatchingStudents, resolveSingleMatchedStudent } from '../lib/studentLookup';
import { getBangkokClockSnapshot } from '../lib/timetableCalendar';
import { DEFAULT_LATE_CUTOFF_TIME, normalizeCutoffTime } from '../lib/attendanceAlertsLogic';
import { getSchoolFeatureFlags } from '../lib/schoolFeatureFlags';
import { loadSavedPeriodQrSessions, validatePeriodQrTokenState } from '../lib/periodQrTokens';
import {
  filterLeaveRequestsForUser,
  filterPeriodAttendanceForUser,
  getAllowedStudentScope,
  getCourseRosterStudentIds,
  getTeacherHomeroomStudents,
  isRestrictedAttendanceViewer,
  resolveCurrentUserAttendanceProfile,
  resolveOwnStudent,
  resolveOwnTeacher,
  studentMatchesClassLabel,
} from '../lib/attendanceScope';
import type {
  AttendanceCheckType,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUserType,
  CampusGateGeofence,
  ClassroomGpsConfig,
  Course,
  DayOfWeek,
  LeaveRequest,
  LeaveType,
  PeriodAttendanceRecord,
  Student,
  Teacher,
  TimetableSlot,
  UserRole,
} from '../types';
import { saveStudentSelfAttendance, uploadAttendanceSelfiePhoto } from '../lib/supabase';
import {
  buildPersonalDailyAttendanceRows,
  type PersonalDailyAttendanceRow,
} from '../lib/personalAttendanceHistory';
import { parseTimeToMinutes } from '../lib/attendanceCorrections';
import { sendEduVerseNotification } from '../lib/pushNotifications';
import { getModuleTone } from '../lib/moduleTheme';
import { ModuleTourTrigger } from '../components/guide/GuideTourContext';
import {
  buildCourseTeacherOptions,
  courseMatchesTeacherFilter,
  slotMatchesLoggedInTeacher,
  userMatchesCourse,
} from '../lib/courseTeacherFilter';
import { getHolidayForDate } from '../lib/thaiHolidays';
import {
  buildDailyPeriodReportSessions,
  buildGateAttendanceReportRows,
} from '../lib/attendanceDailyReport';
import type { DailyPeriodReportSession } from '../lib/attendanceDailyReport';
import {
  buildPrimaryGateFromSchool,
  calculateHaversineDistanceMeters,
  isValidCoordinatePair,
  sanitizeSchoolCampusGates,
} from '../lib/schoolGps';
import {
  TEACHER_PERIOD_CHECKIN_EVENT,
  findTeacherPeriodCheckin,
  recordTeacherPeriodCheck,
} from '../lib/teacherPeriodCheckinStore';
import { resolveSlotStudents } from '../lib/timetableAttendanceStatus';
import {
  checkDistanceToClassroomGps,
  findClassroomGpsConfig,
  saveClassroomGpsConfig,
} from '../lib/classroomGps';
import { resolveStudentLeaveApprovers } from '../lib/leaveApprovalRouting';
import {
  formatCameraErrorTh,
  openCameraStream,
  stopCameraStream,
  type CameraFacingMode,
} from '../lib/cameraStream';
import {
  composeLiveVideoSnapshot,
  type PlacedSticker,
  type SelfieCameraEffectId,
  type SelfieFilterId,
  type SelfieFrameId,
} from '../lib/selfieStickerStudio';
import {
  ATTENDANCE_CORRECTIONS_UPDATED_EVENT,
  evaluatePeriodTimingStatus,
  loadAttendanceCorrections,
  loadPeriodFlexConfig,
  savePeriodFlexConfig,
  type PeriodFlexConfig,
} from '../lib/attendanceCorrections';
import {
  AttendanceCorrectionHub,
  type CorrectionPrefillSeed,
} from '../components/attendance/AttendanceCorrectionHub';
import { AttendanceAudienceSwitch } from '../components/attendance/AttendanceAudienceSwitch';
import { PersonalTimeCardPanel } from '../components/attendance/PersonalTimeCardPanel';
import {
  AttendanceModalsAndSheets,
  DailyAttendanceReportTab,
  LeaveRequestTab,
  PeriodCheckinTab,
  SelfieAttendanceTab,
  TeacherProxyTab,
  useBiometricQuickGuard,
  type AttendanceSubTab,
  type CheckinSuccessFeedback,
  type MobileAttendanceViewProps,
  type PeriodRosterFilter,
} from '../features/attendance';
import { useOrgTerminology } from '../hooks/useOrgTerminology';

export type { MobileAttendanceViewProps };

const EMPTY_TEACHERS: MobileAttendanceViewProps['teachers'] = [];
const EMPTY_CAMPUS_GATES: MobileAttendanceViewProps['campusGates'] = [];
const EMPTY_LEAVE_REQUESTS: MobileAttendanceViewProps['leaveRequests'] = [];
const EMPTY_SCHOOL_PERIODS: MobileAttendanceViewProps['schoolPeriods'] = [];
const EMPTY_TIMETABLE_SLOTS: MobileAttendanceViewProps['timetableSlots'] = [];

export const MobileAttendanceView: React.FC<MobileAttendanceViewProps> = ({
  students,
  teachers = EMPTY_TEACHERS,
  courses,
  attendance,
  periodAttendance,
  currentUser,
  school: _school,
  campusGates = EMPTY_CAMPUS_GATES,
  leaveRequests = EMPTY_LEAVE_REQUESTS,
  lang,
  onRecordAttendance,
  onRecordPeriodAttendance,
  onAddLeaveRequest,
  onUpdateLeaveStatus,
  initialSubTab = 'selfie_mobile',
  initialCorrectionPrefill = null,
  initialLeaveDate,
  embeddedMobile = false,
  initialPeriodCourseId,
  initialPeriodNumber,
  initialPeriodDate,
  initialPeriodCode,
  initialPeriodCheckType,
  initialPeriodExpiresAt,
  initialPeriodToken,
  currentRole,
  showAttendanceAudienceSwitch = false,
  onAttendanceAudienceChange,
  filterTabsByAudience = false,
  hideStaffOverviewTabs = false,
  schoolPeriods = EMPTY_SCHOOL_PERIODS,
  timetableSlots = EMPTY_TIMETABLE_SLOTS,
  onUpdateCampusGates,
  onSaveCampusGates,
  onUpdateSchoolCoordinates,
  lateCutoffTime,
}) => {
  const effectiveLateCutoffTime = useMemo(() => {
    const storedFlags = _school?.id
      ? getSchoolFeatureFlags(_school.id, _school.schoolTier || 'level_1')
      : undefined;
    return normalizeCutoffTime(
      lateCutoffTime ?? storedFlags?.lateCutoffTime,
      DEFAULT_LATE_CUTOFF_TIME,
    );
  }, [_school?.id, _school?.schoolTier, lateCutoffTime]);
  const effectiveRole: UserRole = currentUser?.role || currentRole || 'student';
  const { isSchool, terms } = useOrgTerminology(lang, _school?.organizationType);
  const isSchoolAdmin = effectiveRole === 'admin' || effectiveRole === 'super_admin';
  const canViewDailyReport = ['teacher', 'admin', 'super_admin'].includes(effectiveRole);
  const isRestrictedViewer = isRestrictedAttendanceViewer(currentUser);
  const isStudentOnly = effectiveRole === 'student';
  const isStaffUser = !isRestrictedViewer;
  const studentScope = useMemo(
    () => getAllowedStudentScope(currentUser, students),
    [currentUser, students]
  );
  const ownStudent = useMemo(
    () => resolveOwnStudent(currentUser, students),
    [currentUser, students]
  );
  const ownTeacher = useMemo(
    () => resolveOwnTeacher(currentUser, teachers),
    [currentUser, teachers]
  );
  const scopedStudents = useMemo(
    () => (isRestrictedViewer ? studentScope.allowedStudents : students),
    [isRestrictedViewer, studentScope.allowedStudents, students]
  );
  const teacherHomeroomStudents = useMemo(
    () => getTeacherHomeroomStudents(currentUser, teachers, students),
    [currentUser, teachers, students]
  );
  const teacherHomeroomStudentIds = useMemo(
    () => new Set(teacherHomeroomStudents.map((student) => student.id)),
    [teacherHomeroomStudents]
  );
  const gateRosterStudents = scopedStudents;
  const attendanceStudentScope = scopedStudents;
  const scopedLeaveRequests = useMemo(
    () => filterLeaveRequestsForUser(leaveRequests, currentUser, students),
    [leaveRequests, currentUser, students]
  );
  const scopedPeriodAttendance = useMemo(
    () => filterPeriodAttendanceForUser(periodAttendance, currentUser, students),
    [periodAttendance, currentUser, students]
  );

  const safeInitialSubTab: AttendanceSubTab =
    (!isStaffUser && initialSubTab === 'teacher_proxy') ||
    (!canViewDailyReport && initialSubTab === 'daily_report') ||
    (hideStaffOverviewTabs && isStaffUser && initialSubTab === 'daily_report')
      ? 'selfie_mobile'
      : initialSubTab;

  const [subTab, setSubTab] = useState<AttendanceSubTab>(safeInitialSubTab);
  const isStudentAttendanceSubTab = (
    tab: AttendanceSubTab
  ): boolean => ['teacher_proxy', 'period_checkin', 'daily_report'].includes(tab);
  const activeAttendanceAudience = isStudentAttendanceSubTab(subTab) ? 'students' : 'staff';
  const isSimpleStaffCheckin =
    showAttendanceAudienceSwitch &&
    subTab === 'selfie_mobile' &&
    activeAttendanceAudience === 'staff';
  const handleAttendanceAudienceChange = (audience: 'students' | 'staff') => {
    setSubTab(audience === 'students' ? 'teacher_proxy' : 'selfie_mobile');
    onAttendanceAudienceChange?.(audience);
  };
  const [showIdentitySheet, setShowIdentitySheet] = useState(false);
  const [showGeofenceSheet, setShowGeofenceSheet] = useState(false);
  const [showRapidScanner, setShowRapidScanner] = useState(false);
  const [showQuickRosterSheet, setShowQuickRosterSheet] = useState(false);
  const [rosterSheetQuery, setRosterSheetQuery] = useState('');
  const [rosterSheetGradeFilter, setRosterSheetGradeFilter] = useState('all');
  const [fabMenuOpen, setFabMenuOpen] = useState(false);
  const [rosterToast, setRosterToast] = useState<string | null>(null);

  const activeSchoolId = _school?.id || currentUser?.schoolId || 'sch-1';

  // Biometric (WebAuthn / FaceID / TouchID) Quick-Action Guard
  const {
    userPasskey,
    biometricUnlockMinutes,
    biometricBusy,
    biometricError,
    biometricNotice,
    showBiometricUnlockModal,
    isQuickAttendanceLocked,
    runWithBiometricGuard,
    handleBiometricVerify,
    handleLockQuickAttendanceNow,
    handleCancelBiometricModal,
  } = useBiometricQuickGuard({
    currentUser,
    activeSchoolId,
    isStaffUser,
    lang,
  });

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(
        (!isStaffUser && initialSubTab === 'teacher_proxy') ||
        (!canViewDailyReport && initialSubTab === 'daily_report')
          ? 'selfie_mobile'
          : initialSubTab
      );
    }
  }, [initialSubTab, isStaffUser, canViewDailyReport]);

  // 1. Mobile Selfie Check-in/out & Multi-Gate State
  const loggedInProfile = resolveCurrentUserAttendanceProfile(currentUser, teachers, students);
  const [attendanceMode, setAttendanceMode] = useState<'self' | 'proxy'>('self');
  const [activeUserType, setActiveUserType] = useState<AttendanceUserType>(
    currentUser?.role === 'teacher' || currentUser?.role === 'admin' || currentUser?.role === 'super_admin'
      ? 'teacher'
      : 'student'
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>(
    ownStudent?.id || attendanceStudentScope[0]?.id || ''
  );
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(
    ownTeacher?.id || teachers[0]?.id || ''
  );
  const [checkType, setCheckType] = useState<AttendanceCheckType>('check_in');
  const [selfieActionError, setSelfieActionError] = useState<string | null>(null);
  const [isSavingAttendance, setIsSavingAttendance] = useState(false);

  useEffect(() => {
    if (isRestrictedViewer) {
      setAttendanceMode((prev) => (prev === 'self' ? prev : 'self'));
      setActiveUserType((prev) => (prev === 'student' ? prev : 'student'));
      if (ownStudent && !scopedStudents.some((s) => s.id === selectedStudentId)) {
        setSelectedStudentId((prev) => (prev === ownStudent.id ? prev : ownStudent.id));
      }
    } else if (currentUser?.role === 'teacher') {
      setActiveUserType((prev) => (prev === 'teacher' ? prev : 'teacher'));
      if (ownTeacher) {
        setSelectedTeacherId((prev) => (prev === ownTeacher.id ? prev : ownTeacher.id));
      }
      if (!attendanceStudentScope.some((student) => student.id === selectedStudentId)) {
        const fallbackId = attendanceStudentScope[0]?.id || '';
        setSelectedStudentId((prev) => (prev === fallbackId ? prev : fallbackId));
      }
    }
  }, [isRestrictedViewer, currentUser?.role, ownStudent, ownTeacher, attendanceStudentScope, scopedStudents, selectedStudentId]);

  const normalizedGates = useMemo<CampusGateGeofence[]>(() => {
    const cleaned = sanitizeSchoolCampusGates(campusGates, _school?.id);
    if (cleaned.length > 0) return cleaned;
    const primaryFromSchool = buildPrimaryGateFromSchool(_school);
    return primaryFromSchool ? [primaryFromSchool] : [];
  }, [campusGates, _school]);

  const [selectedGateId, setSelectedGateId] = useState<string>(() => {
    const primary = normalizedGates.find((g) => g.isPrimary) || normalizedGates[0];
    return primary?.id || '';
  });

  useEffect(() => {
    if (normalizedGates.length === 0) {
      if (selectedGateId !== '') setSelectedGateId('');
      return;
    }
    if (!normalizedGates.some((g) => g.id === selectedGateId)) {
      const primary = normalizedGates.find((g) => g.isPrimary) || normalizedGates[0];
      setSelectedGateId(primary.id);
    }
  }, [normalizedGates, selectedGateId]);

  const selectedGate: CampusGateGeofence | null =
    normalizedGates.find((g) => g.id === selectedGateId) || normalizedGates[0] || null;

  const [currentGpsDistance, setCurrentGpsDistance] = useState<number | null>(null);
  const [isGpsLoading, setIsGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [realGpsCoords, setRealGpsCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Camera Live Feed & Selfie Snapshot
  const videoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const cameraRequestRef = useRef(0);
  const facingModeRef = useRef<CameraFacingMode>('user');
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isCameraSwitching, setIsCameraSwitching] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraNotice, setCameraNotice] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<CameraFacingMode>('user');
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [activeCameraId, setActiveCameraId] = useState<string | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [isFlashActive, setIsFlashActive] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selfieFilterId, setSelfieFilterId] = useState<SelfieFilterId>('normal');
  const [selfieEffectId, setSelfieEffectId] = useState<SelfieCameraEffectId>('sparkles');
  const [selfieFrameId, setSelfieFrameId] = useState<SelfieFrameId>('mascot_duo');
  const [placedStickers, setPlacedStickers] = useState<PlacedSticker[]>([
    { uid: 'init-1', stickerId: 'sparkle_heart', xPct: 77, yPct: 26, rotation: 10 },
  ]);
  const [selfieTimerSeconds, setSelfieTimerSeconds] = useState<0 | 3>(0);
  const [selfieCountdown, setSelfieCountdown] = useState<number | null>(null);
  const countdownIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isSimpleStaffCheckin) return;
    setAttendanceMode('self');
    setSelfieTimerSeconds(0);
    setSelfieCountdown(null);
    if (countdownIntervalRef.current !== null) {
      window.clearInterval(countdownIntervalRef.current);
      countdownIntervalRef.current = null;
    }
  }, [isSimpleStaffCheckin]);

  const [checkinSuccessFeedback, setCheckinSuccessFeedback] = useState<CheckinSuccessFeedback | null>(null);

  // 2. Online Leave Request State
  const [leaveType, setLeaveType] = useState<LeaveType>('sick');
  const [leaveStartDate, setLeaveStartDate] = useState(getLocalDateString());
  const [leaveEndDate, setLeaveEndDate] = useState(getLocalDateString());
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveAttachmentUrl, setLeaveAttachmentUrl] = useState('');
  const [leaveSuccessNotice, setLeaveSuccessNotice] = useState<string | null>(null);
  const [leaveErrorNotice, setLeaveErrorNotice] = useState<string | null>(null);
  const [leaveFormStep, setLeaveFormStep] = useState<1 | 2>(1);

  // 3. Teacher Proxy & Period Check-in State
  const [proxyStudentIdInput, setProxyStudentIdInput] = useState<string>('');
  const [proxyDate, setProxyDate] = useState<string>(getLocalDateString());
  const [proxyTime, setProxyTime] = useState<string>(() =>
    new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })
  );
  const [proxyCheckType, setProxyCheckType] = useState<AttendanceCheckType>('check_in');
  const [proxySingleStatus, setProxySingleStatus] = useState<AttendanceStatus>('present');
  const [proxyRoomFilter, setProxyRoomFilter] = useState<string>('all');
  const [proxySavedNotification, setProxySavedNotification] = useState<string | null>(null);

  const fallbackCourse: Course = {
    id: 'crs-gen',
    schoolId: _school?.id || 'sch-1',
    code: 'GEN-101',
    titleTh: isSchool ? 'วิชาเรียนรวมพื้นฐาน (General Class)' : `${terms.course}พื้นฐาน (General)`,
    titleEn: isSchool ? 'General Classroom' : 'General Session',
    category: 'core',
    credits: 1.5,
    department: isSchool ? 'วิชาการ' : terms.group,
    semester: '1',
    academicYear: _school?.academicYear || '2569',
    room: isSchool ? 'ห้องเรียนรวม' : `${terms.groupSub}รวม`,
    schedule: 'จันทร์-ศุกร์ 08:30 - 15:30',
    teacherName: currentUser?.fullNameTh || terms.leader,
    teacherEmail: currentUser?.email || 'teacher@eduverse.school',
    description: isSchool ? 'วิชาเรียนรวมพื้นฐานระดับชั้น' : `${terms.course}พื้นฐานประจำ${terms.group}`,
    enrolledStudentIds: students.map((s) => s.id),
  };

  const courseTeacherOptions = useMemo(
    () => buildCourseTeacherOptions(courses, teachers),
    [courses, teachers]
  );
  const [periodTeacherFilter, setPeriodTeacherFilter] = useState<string>('all');
  const periodFilteredCourses = useMemo(() => {
    if (effectiveRole === 'teacher') {
      const byKey = new Map<string, Course>();
      const registerCourse = (course: Course) => {
        const key = (course.id || course.code || '').trim().toLowerCase();
        if (key && !byKey.has(key)) {
          byKey.set(key, course);
        }
      };

      const teacherSlots = timetableSlots.filter((slot) =>
        slotMatchesLoggedInTeacher(slot, currentUser, ownTeacher, courses)
      );

      for (const course of courses) {
        if (userMatchesCourse(currentUser, ownTeacher, course)) {
          registerCourse(course);
          continue;
        }
        const linkedBySlot = teacherSlots.some(
          (slot) =>
            (slot.courseId && slot.courseId === course.id) ||
            (Boolean(slot.courseCode && course.code) &&
              slot.courseCode.trim().toLowerCase() === course.code.trim().toLowerCase())
        );
        if (linkedBySlot) {
          registerCourse(course);
        }
      }

      for (const slot of teacherSlots) {
        const alreadyHas = Array.from(byKey.values()).some(
          (c) =>
            (slot.courseId && c.id === slot.courseId) ||
            (Boolean(slot.courseCode && c.code) &&
              c.code.trim().toLowerCase() === slot.courseCode.trim().toLowerCase())
        );
        if (!alreadyHas) {
          const existingCatalog = courses.find(
            (c) =>
              (slot.courseId && c.id === slot.courseId) ||
              (Boolean(slot.courseCode && c.code) &&
                c.code.trim().toLowerCase() === slot.courseCode.trim().toLowerCase())
          );
          if (existingCatalog) {
            registerCourse(existingCatalog);
          } else {
            registerCourse({
              id: slot.courseId || slot.courseCode || slot.id,
              schoolId: slot.schoolId || activeSchoolId,
              code: slot.courseCode || 'GEN-101',
              titleTh: slot.courseTitleTh || slot.courseTitleEn || slot.courseCode || 'รายวิชาตามตารางสอน',
              titleEn: slot.courseTitleEn || slot.courseTitleTh || slot.courseCode || 'Scheduled Course',
              category: 'core',
              credits: 1,
              department: 'วิชาการ',
              semester: slot.semester || _school?.currentSemester || '1',
              academicYear: slot.academicYear || _school?.academicYear || '2569',
              room: slot.classRoom || slot.room || '',
              schedule: `${slot.dayOfWeek} คาบ ${slot.periodNumber}`,
              teacherName: slot.teacherName || currentUser?.fullNameTh || ownTeacher?.fullNameTh || 'ครูผู้สอน',
              teacherEmail: currentUser?.email || ownTeacher?.email || '',
              description: `ตารางสอนห้อง ${slot.classRoom || slot.room || '-'}`,
              enrolledStudentIds: [],
            });
          }
        }
      }

      if (initialPeriodCourseId) {
        const targetNorm = initialPeriodCourseId.trim().toLowerCase();
        const alreadyMatched = Array.from(byKey.values()).some(
          (c) =>
            c.id.trim().toLowerCase() === targetNorm ||
            (c.code || '').trim().toLowerCase() === targetNorm
        );
        if (!alreadyMatched) {
          const fromCourses = courses.find(
            (c) =>
              c.id.trim().toLowerCase() === targetNorm ||
              (c.code || '').trim().toLowerCase() === targetNorm
          );
          if (fromCourses) {
            registerCourse(fromCourses);
          } else {
            const fromSlot = timetableSlots.find(
              (s) =>
                (s.courseId || '').trim().toLowerCase() === targetNorm ||
                (s.courseCode || '').trim().toLowerCase() === targetNorm
            );
            if (fromSlot) {
              registerCourse({
                id: fromSlot.courseId || fromSlot.courseCode || fromSlot.id,
                schoolId: fromSlot.schoolId || activeSchoolId,
                code: fromSlot.courseCode || 'GEN-101',
                titleTh: fromSlot.courseTitleTh || fromSlot.courseTitleEn || fromSlot.courseCode || 'รายวิชาตามตารางสอน',
                titleEn: fromSlot.courseTitleEn || fromSlot.courseTitleTh || fromSlot.courseCode || 'Scheduled Course',
                category: 'core',
                credits: 1,
                department: 'วิชาการ',
                semester: fromSlot.semester || _school?.currentSemester || '1',
                academicYear: fromSlot.academicYear || _school?.academicYear || '2569',
                room: fromSlot.classRoom || fromSlot.room || '',
                schedule: `${fromSlot.dayOfWeek} คาบ ${fromSlot.periodNumber}`,
                teacherName: fromSlot.teacherName || currentUser?.fullNameTh || 'ครูผู้สอน',
                teacherEmail: currentUser?.email || '',
                description: `ตารางสอนห้อง ${fromSlot.classRoom || fromSlot.room || '-'}`,
                enrolledStudentIds: [],
              });
            }
          }
        }
      }

      return Array.from(byKey.values());
    }
    const base = courses.length > 0 ? courses : [fallbackCourse];
    const filtered = base.filter((c) =>
      courseMatchesTeacherFilter(c, periodTeacherFilter, courseTeacherOptions)
    );
    return filtered.length > 0 ? filtered : base;
  }, [
    courses,
    timetableSlots,
    fallbackCourse,
    periodTeacherFilter,
    courseTeacherOptions,
    effectiveRole,
    currentUser,
    ownTeacher,
    activeSchoolId,
    _school?.currentSemester,
    _school?.academicYear,
    initialPeriodCourseId,
  ]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    initialPeriodCourseId || courses[0]?.id || fallbackCourse.id
  );
  const normSelectedCourseId = selectedCourseId.trim().toLowerCase();
  const selectedCourse: Course =
    periodFilteredCourses.find(
      (c) =>
        c.id.trim().toLowerCase() === normSelectedCourseId ||
        (c.code || '').trim().toLowerCase() === normSelectedCourseId
    ) ||
    (effectiveRole === 'teacher'
      ? undefined
      : courses.find(
          (c) =>
            c.id.trim().toLowerCase() === normSelectedCourseId ||
            (c.code || '').trim().toLowerCase() === normSelectedCourseId
        )) ||
    periodFilteredCourses[0] ||
    fallbackCourse;
  const visiblePeriodAttendance = useMemo(
    () =>
      effectiveRole === 'teacher'
        ? periodAttendance.filter((rec) =>
            periodFilteredCourses.some(
              (c) =>
                c.id === rec.courseId ||
                (Boolean(c.code && rec.courseCode) &&
                  c.code.trim().toLowerCase() === rec.courseCode.trim().toLowerCase())
            )
          )
        : scopedPeriodAttendance,
    [effectiveRole, periodAttendance, periodFilteredCourses, scopedPeriodAttendance]
  );
  const [selectedPeriod, setSelectedPeriod] = useState<number>(initialPeriodNumber || 1);
  const [periodDate, setPeriodDate] = useState<string>(initialPeriodDate || getLocalDateString());
  const [dailyReportDate, setDailyReportDate] = useState<string>(getLocalDateString());
  const [periodStatuses, setPeriodStatuses] = useState<Record<string, 'present' | 'late' | 'absent' | 'excused'>>({});
  const [periodSavedNotification, setPeriodSavedNotification] = useState<string | null>(null);
  const [periodQrCopied, setPeriodQrCopied] = useState<boolean>(false);
  const [showPeriodQrModal, setShowPeriodQrModal] = useState<boolean>(false);
  const [studentPeriodCodeInput, setStudentPeriodCodeInput] = useState<string>(initialPeriodCode || '');
  const [studentPeriodCheckinMsg, setStudentPeriodCheckinMsg] = useState<string | null>(null);
  const [studentPeriodCheckinError, setStudentPeriodCheckinError] = useState<string | null>(null);
  const [periodCheckType, setPeriodCheckType] = useState<'check_in' | 'check_out'>(
    initialPeriodCheckType || 'check_in'
  );

  // Classroom GPS config for Period Check-in
  const [classroomGps, setClassroomGps] = useState<ClassroomGpsConfig | null>(() =>
    findClassroomGpsConfig(activeSchoolId, {
      courseId: selectedCourse.id,
      room: selectedCourse.room,
    })
  );
  const [roomLatInput, setRoomLatInput] = useState<string>(() =>
    classroomGps ? classroomGps.lat.toFixed(6) : ''
  );
  const [roomLngInput, setRoomLngInput] = useState<string>(() =>
    classroomGps ? classroomGps.lng.toFixed(6) : ''
  );
  const [roomRadiusInput, setRoomRadiusInput] = useState<number>(() =>
    classroomGps?.radiusMeters ?? 40
  );
  const [isLocatingRoom, setIsLocatingRoom] = useState(false);
  const [roomGpsNotice, setRoomGpsNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [periodRosterFilter, setPeriodRosterFilter] = useState<PeriodRosterFilter>('all');
  const [periodRosterSearch, setPeriodRosterSearch] = useState('');
  const [periodRosterRoomFilter, setPeriodRosterRoomFilter] = useState('all');
  const [periodFlexConfig, setPeriodFlexConfig] = useState<PeriodFlexConfig>(() =>
    loadPeriodFlexConfig(activeSchoolId, selectedCourse.id)
  );
  const [periodCustomTimes, setPeriodCustomTimes] = useState<
    Record<string, { checkIn?: string; checkOut?: string; reason?: string }>
  >({});
  const [correctionPrefill, setCorrectionPrefill] = useState<CorrectionPrefillSeed | null>(
    initialCorrectionPrefill
  );
  const [correctionRevision, setCorrectionRevision] = useState(0);

  useEffect(() => {
    const bumpRevision = () => setCorrectionRevision((v) => v + 1);
    window.addEventListener(ATTENDANCE_CORRECTIONS_UPDATED_EVENT, bumpRevision);
    window.addEventListener('storage', bumpRevision);
    return () => {
      window.removeEventListener(ATTENDANCE_CORRECTIONS_UPDATED_EVENT, bumpRevision);
      window.removeEventListener('storage', bumpRevision);
    };
  }, []);

  useEffect(() => {
    if (initialCorrectionPrefill) {
      setCorrectionPrefill(initialCorrectionPrefill);
    }
  }, [initialCorrectionPrefill]);

  useEffect(() => {
    if (initialLeaveDate) {
      setLeaveStartDate(initialLeaveDate);
      setLeaveEndDate(initialLeaveDate);
    }
  }, [initialLeaveDate]);

  const pendingCorrectionCount = useMemo(() => {
    const all = loadAttendanceCorrections(activeSchoolId);
    if (isStaffUser) {
      return all.filter((r) => r.stage === 'pending_homeroom' || r.stage === 'pending_admin').length;
    }
    const myIds = new Set(
      [currentUser?.id, currentUser?.studentRecordId, ownStudent?.id].filter(Boolean) as string[]
    );
    return all.filter(
      (r) => myIds.has(r.requesterId) && (r.stage === 'pending_homeroom' || r.stage === 'pending_admin')
    ).length;
  }, [activeSchoolId, isStaffUser, currentUser?.id, currentUser?.studentRecordId, ownStudent?.id, subTab]);

  useEffect(() => {
    setPeriodFlexConfig(loadPeriodFlexConfig(activeSchoolId, selectedCourse.id));
    setPeriodCustomTimes({});
  }, [activeSchoolId, selectedCourse.id]);

  const handleUpdatePeriodFlexConfig = (next: PeriodFlexConfig) => {
    const saved = savePeriodFlexConfig(activeSchoolId, selectedCourse.id, {
      ...next,
      updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ครูผู้สอน',
    });
    setPeriodFlexConfig(saved);
  };

  const handleSetStudentPeriodCustomTime = (
    studentId: string,
    patch: { checkIn?: string; checkOut?: string; reason?: string }
  ) => {
    setPeriodCustomTimes((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], ...patch },
    }));
  };

  useEffect(() => {
    const found = findClassroomGpsConfig(activeSchoolId, {
      courseId: selectedCourse.id,
      room: selectedCourse.room,
    });
    setClassroomGps(found);
    setRoomLatInput(found ? found.lat.toFixed(6) : '');
    setRoomLngInput(found ? found.lng.toFixed(6) : '');
    setRoomRadiusInput(found?.radiusMeters ?? 40);
    setRoomGpsNotice(null);
  }, [activeSchoolId, selectedCourse.id, selectedCourse.room]);

  const handleDetectRoomGps = () => {
    if (!navigator.geolocation) {
      setRoomGpsNotice({ type: 'err', text: 'เบราว์เซอร์ไม่รองรับการอ่านพิกัด GPS' });
      return;
    }
    setIsLocatingRoom(true);
    setRoomGpsNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setRoomLatInput(lat.toFixed(6));
        setRoomLngInput(lng.toFixed(6));
        const roomLabel = selectedCourse.room || selectedCourse.code || 'ห้องเรียน';
        const savedList = saveClassroomGpsConfig(activeSchoolId, {
          courseId: selectedCourse.id,
          roomKey: roomLabel,
          roomLabel,
          lat,
          lng,
          radiusMeters: roomRadiusInput || 40,
          updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ครูผู้สอน',
        });
        const saved =
          findClassroomGpsConfig(activeSchoolId, {
            courseId: selectedCourse.id,
            room: selectedCourse.room,
          }) ||
          savedList[0] ||
          null;
        setClassroomGps(saved);
        setIsLocatingRoom(false);
        setRoomGpsNotice({
          type: 'ok',
          text: `บันทึกพิกัดห้อง ${saved?.roomLabel || roomLabel} สำเร็จ (${lat.toFixed(5)}, ${lng.toFixed(5)} · รัศมี ${saved?.radiusMeters ?? (roomRadiusInput || 40)} ม.)`,
        });
      },
      () => {
        setIsLocatingRoom(false);
        setRoomGpsNotice({
          type: 'err',
          text: 'อ่านพิกัด GPS ไม่สำเร็จ กรุณาอนุญาตตำแหน่ง (Location) หรือกรอก Lat/Lng ด้วยตนเอง',
        });
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSaveManualRoomGps = () => {
    const lat = Number(roomLatInput.trim());
    const lng = Number(roomLngInput.trim());
    if (!isValidCoordinatePair(lat, lng)) {
      setRoomGpsNotice({
        type: 'err',
        text: 'พิกัด Lat / Lng ไม่ถูกต้อง กรุณากรอกค่าละติจูด/ลองจิจูดให้ครบถ้วน',
      });
      return;
    }
    const roomLabel = selectedCourse.room || selectedCourse.code || 'ห้องเรียน';
    const nextRadius = Math.max(15, Math.min(300, Number(roomRadiusInput) || 40));
    const savedList = saveClassroomGpsConfig(activeSchoolId, {
      courseId: selectedCourse.id,
      roomKey: roomLabel,
      roomLabel,
      lat,
      lng,
      radiusMeters: nextRadius,
      updatedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ครูผู้สอน',
    });
    const saved =
      findClassroomGpsConfig(activeSchoolId, {
        courseId: selectedCourse.id,
        room: selectedCourse.room,
      }) ||
      savedList[0] ||
      null;
    setClassroomGps(saved);
    setRoomGpsNotice({
      type: 'ok',
      text: `บันทึกพิกัดห้อง ${saved?.roomLabel || roomLabel} แล้ว (รัศมี ${saved?.radiusMeters ?? nextRadius} ม.)`,
    });
  };

  // Teacher hourly/period leave state
  const [leaveScope, setLeaveScope] = useState<'full_day' | 'period_hourly'>('full_day');
  const [leavePeriodNum, setLeavePeriodNum] = useState<number>(1);
  const [leaveTeacherFilter, setLeaveTeacherFilter] = useState<string>('all');
  const leaveFilteredCourses = useMemo(() => {
    const base = courses.length > 0 ? courses : [fallbackCourse];
    const filtered = base.filter((c) =>
      courseMatchesTeacherFilter(c, leaveTeacherFilter, courseTeacherOptions)
    );
    return filtered.length > 0 ? filtered : base;
  }, [courses, fallbackCourse, leaveTeacherFilter, courseTeacherOptions]);
  const [leaveCourseId, setLeaveCourseId] = useState<string>(courses[0]?.id || '');
  const [leaveSubstituteTeacherId, setLeaveSubstituteTeacherId] = useState<string>('');
  const [leaveCcRoles, setLeaveCcRoles] = useState<string>(() =>
    isSchool
      ? 'หัวหน้ากลุ่มสาระฯ, รอง ผอ. ฝ่ายวิชาการ'
      : `${terms.leader}, ${terms.adminLabel}`
  );
  const [leaveMissionNumber, setLeaveMissionNumber] = useState<string>('');

  const [showGpsAdminModal, setShowGpsAdminModal] = useState<boolean>(false);

  useEffect(() => {
    if (initialSubTab) {
      const safe =
        (!isStaffUser && initialSubTab === 'teacher_proxy') ||
        (!canViewDailyReport && initialSubTab === 'daily_report')
          ? 'selfie_mobile'
          : initialSubTab;
      setSubTab(safe);
    }
    if (initialPeriodCourseId) setSelectedCourseId(initialPeriodCourseId);
    if (initialPeriodNumber) setSelectedPeriod(initialPeriodNumber);
    if (initialPeriodDate) setPeriodDate(initialPeriodDate);
    if (initialPeriodCode) setStudentPeriodCodeInput(initialPeriodCode);
    if (initialPeriodCheckType) setPeriodCheckType(initialPeriodCheckType);
  }, [
    isStaffUser,
    canViewDailyReport,
    initialSubTab,
    initialPeriodCourseId,
    initialPeriodNumber,
    initialPeriodDate,
    initialPeriodCode,
    initialPeriodCheckType,
  ]);

  const activePeriodMatchedSlot = useMemo(() => {
    const courseSlots = timetableSlots.filter(
      (slot) =>
        (slot.courseId && slot.courseId === selectedCourse.id) ||
        (Boolean(slot.courseCode && selectedCourse.code) &&
          slot.courseCode.trim().toLowerCase() === selectedCourse.code.trim().toLowerCase())
    );
    if (courseSlots.length === 0) return undefined;

    const parsedDate = new Date(`${periodDate}T12:00:00`);
    const weekdayMap: Record<number, DayOfWeek> = {
      1: 'mon',
      2: 'tue',
      3: 'wed',
      4: 'thu',
      5: 'fri',
    };
    const targetDayKey: DayOfWeek | null = Number.isNaN(parsedDate.getTime())
      ? null
      : weekdayMap[parsedDate.getDay()] || null;

    const isTeacherSlot = (slot: TimetableSlot) =>
      effectiveRole !== 'teacher' || slotMatchesLoggedInTeacher(slot, currentUser, ownTeacher, courses);

    return (
      (targetDayKey &&
        courseSlots.find(
          (s) => s.dayOfWeek === targetDayKey && s.periodNumber === selectedPeriod && isTeacherSlot(s)
        )) ||
      (targetDayKey &&
        courseSlots.find((s) => s.dayOfWeek === targetDayKey && s.periodNumber === selectedPeriod)) ||
      courseSlots.find((s) => s.periodNumber === selectedPeriod && isTeacherSlot(s)) ||
      courseSlots.find((s) => s.periodNumber === selectedPeriod) ||
      (targetDayKey && courseSlots.find((s) => s.dayOfWeek === targetDayKey && isTeacherSlot(s))) ||
      (targetDayKey && courseSlots.find((s) => s.dayOfWeek === targetDayKey)) ||
      courseSlots.find((s) => isTeacherSlot(s)) ||
      courseSlots[0]
    );
  }, [
    timetableSlots,
    selectedCourse.id,
    selectedCourse.code,
    periodDate,
    selectedPeriod,
    effectiveRole,
    currentUser,
    ownTeacher,
    courses,
  ]);

  const periodStudentIds: string[] = useMemo(() => {
    const schoolScopedIds = students
      .filter((s) => !activeSchoolId || !s.schoolId || s.schoolId === activeSchoolId)
      .map((s) => s.id);
    const schoolFallbackIds = schoolScopedIds.length > 0 ? schoolScopedIds : students.map((s) => s.id);

    if (activePeriodMatchedSlot) {
      const slotStudentIds = resolveSlotStudents(activePeriodMatchedSlot, courses, students).map((s) => s.id);
      if (slotStudentIds.length > 0) return slotStudentIds;
    }

    const courseRosterIds = getCourseRosterStudentIds(selectedCourse, students);
    if (courseRosterIds.length > 0) return courseRosterIds;

    if (selectedCourse.enrolledStudentIds && selectedCourse.enrolledStudentIds.length > 0) {
      const existingIds = new Set(students.map((s) => s.id));
      const directEnrolled = selectedCourse.enrolledStudentIds.filter((id) => existingIds.has(id));
      if (directEnrolled.length > 0) return directEnrolled;
    }

    if (selectedCourse.room) {
      const roomStudents = students.filter((s) => studentMatchesClassLabel(s, selectedCourse.room));
      if (roomStudents.length > 0) return roomStudents.map((s) => s.id);
    }

    if (effectiveRole === 'teacher') {
      const courseOwned = periodFilteredCourses.some((course) => course.id === selectedCourse.id);
      if (!courseOwned) return [];
    }

    return schoolFallbackIds;
  }, [
    activePeriodMatchedSlot,
    courses,
    students,
    activeSchoolId,
    selectedCourse,
    effectiveRole,
    periodFilteredCourses,
  ]);

  const [teacherPeriodTick, setTeacherPeriodTick] = useState(0);
  useEffect(() => {
    const onUpdated = () => setTeacherPeriodTick((t) => t + 1);
    window.addEventListener(TEACHER_PERIOD_CHECKIN_EVENT, onUpdated);
    return () => window.removeEventListener(TEACHER_PERIOD_CHECKIN_EVENT, onUpdated);
  }, []);

  const teacherPeriodCheckStatus = useMemo(() => {
    void teacherPeriodTick;
    if (!isStaffUser) {
      return { hasCheckIn: false, hasCheckOut: false };
    }
    const teacherKey = ownTeacher?.id || currentUser?.id || 'usr-teacher';
    const rec = findTeacherPeriodCheckin({
      schoolId: activeSchoolId,
      teacherId: teacherKey,
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code,
      periodNumber: selectedPeriod,
      date: periodDate,
    });
    const verifiedAnyCheckIn = periodAttendance.some(
      (p) =>
        p.courseId === selectedCourse.id &&
        p.periodNumber === selectedPeriod &&
        p.date === periodDate &&
        (p.recordType || 'check_in') === 'check_in' &&
        (p.verifiedByTeacherId === teacherKey || p.verifiedByTeacherId === currentUser?.id)
    );
    const verifiedAnyCheckOut = periodAttendance.some(
      (p) =>
        p.courseId === selectedCourse.id &&
        p.periodNumber === selectedPeriod &&
        p.date === periodDate &&
        p.recordType === 'check_out' &&
        (p.verifiedByTeacherId === teacherKey || p.verifiedByTeacherId === currentUser?.id)
    );
    return {
      hasCheckIn: Boolean(rec?.checkInTime) || verifiedAnyCheckIn,
      checkInTime: rec?.checkInTime,
      hasCheckOut: Boolean(rec?.checkOutTime) || verifiedAnyCheckOut,
      checkOutTime: rec?.checkOutTime,
    };
  }, [
    teacherPeriodTick,
    isStaffUser,
    ownTeacher?.id,
    currentUser?.id,
    activeSchoolId,
    selectedCourse.id,
    selectedCourse.code,
    selectedPeriod,
    periodDate,
    periodAttendance,
  ]);

  const gateDailyReportRows = useMemo(
    () => buildGateAttendanceReportRows(gateRosterStudents, attendance, dailyReportDate),
    [gateRosterStudents, attendance, dailyReportDate]
  );
  const dailyReportHoliday = useMemo(
    () => getHolidayForDate(dailyReportDate, activeSchoolId),
    [dailyReportDate, activeSchoolId]
  );
  const dailyPeriodReportSessions = useMemo<DailyPeriodReportSession[]>(() => {
    return buildDailyPeriodReportSessions({
      date: dailyReportDate,
      schoolId: activeSchoolId,
      timetableSlots,
      courses: periodFilteredCourses,
      students,
      records: visiblePeriodAttendance,
      schoolDayOff: dailyReportHoliday?.isSchoolDayOff,
      isSlotInScope: effectiveRole === 'teacher'
        ? (slot) => slotMatchesLoggedInTeacher(slot, currentUser, ownTeacher, periodFilteredCourses)
        : undefined,
    });
  }, [
    timetableSlots,
    dailyReportDate,
    dailyReportHoliday,
    activeSchoolId,
    effectiveRole,
    currentUser,
    ownTeacher,
    periodFilteredCourses,
    students,
    visiblePeriodAttendance,
  ]);

  const quickRosterStudents = effectiveRole === 'teacher' ? gateRosterStudents : scopedStudents;

  useEffect(() => {
    setPeriodRosterRoomFilter('all');
  }, [selectedCourseId, selectedPeriod, periodDate]);

  const isSelfCheckin = isRestrictedViewer || attendanceMode === 'self';

  const selectedStudent = isStudentOnly
    ? ownStudent || loggedInProfile.linkedStudent
    : attendanceStudentScope.find((s) => s.id === selectedStudentId) || attendanceStudentScope[0];
  const selectedTeacher =
    currentUser?.role === 'teacher'
      ? ownTeacher || loggedInProfile.linkedTeacher
      : teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  const effectiveUserType: AttendanceUserType = isSelfCheckin
    ? loggedInProfile.userType
    : activeUserType;

  const activePersonName = isSelfCheckin
    ? loggedInProfile.userName
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.fullNameTh || terms.leader
      : `${selectedStudent?.firstNameTh || terms.member} ${selectedStudent?.lastNameTh || ''}`.trim();

  const activePersonRole = isSelfCheckin
    ? loggedInProfile.userRoleLabel
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.academicStanding || terms.leader
      : isSchool
        ? `นักเรียน (${selectedStudent?.gradeLevel || 'ม.4'} ห้อง ${selectedStudent?.room || '401'})`
        : `${terms.member} (${selectedStudent?.gradeLevel || '-'} · ${selectedStudent?.room || '-'})`;

  const activePersonId = isSelfCheckin
    ? loggedInProfile.idNumber
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.teacherIdNumber || selectedTeacher?.id
      : selectedStudent?.studentIdNumber || selectedStudent?.id;

  const activePersonDefaultAvatar = isSelfCheckin
    ? loggedInProfile.avatarUrl
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.avatarUrl
      : selectedStudent?.avatarUrl;

  const activeDepartmentOrRoom = isSelfCheckin
    ? loggedInProfile.departmentOrRoom
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.department
      : selectedStudent?.room;

  const activeTargetId = isSelfCheckin
    ? loggedInProfile.targetId
    : effectiveUserType === 'teacher'
      ? selectedTeacher?.id
      : selectedStudent?.id;
  const activeTargetMatchIds = useMemo(() => {
    const ids = new Set<string>();
    if (activeTargetId) ids.add(activeTargetId);
    if (isSelfCheckin) {
      if (currentUser?.id) ids.add(currentUser.id);
      if (currentUser?.studentRecordId) ids.add(currentUser.studentRecordId);
      if (currentUser?.teacherRecordId) ids.add(currentUser.teacherRecordId);
      if (currentUser?.teacherIdNumber) ids.add(currentUser.teacherIdNumber);
      if (ownStudent?.id) ids.add(ownStudent.id);
      if (ownTeacher?.id) ids.add(ownTeacher.id);
      if (ownTeacher?.teacherIdNumber) ids.add(ownTeacher.teacherIdNumber);
    } else if (effectiveUserType === 'teacher' && selectedTeacher?.id) {
      ids.add(selectedTeacher.id);
      if (ownTeacher?.id && selectedTeacher.id === ownTeacher.id && currentUser?.id) {
        ids.add(currentUser.id);
      }
    } else if (effectiveUserType === 'student' && selectedStudent?.id) {
      ids.add(selectedStudent.id);
    }
    return ids;
  }, [
    activeTargetId,
    isSelfCheckin,
    currentUser?.id,
    currentUser?.studentRecordId,
    currentUser?.teacherRecordId,
    currentUser?.teacherIdNumber,
    ownStudent?.id,
    ownTeacher?.id,
    ownTeacher?.teacherIdNumber,
    effectiveUserType,
    selectedTeacher?.id,
    selectedStudent?.id,
  ]);
  const todayDateStr = getLocalDateString();
  const activeTodayCheckIn = useMemo(() => {
    if (activeTargetMatchIds.size === 0) return undefined;
    return attendance
      .filter(
        (a) =>
          a.date === todayDateStr &&
          (a.recordType || 'check_in') !== 'check_out' &&
          (activeTargetMatchIds.has(a.studentId) ||
            (a.teacherId ? activeTargetMatchIds.has(a.teacherId) : false))
      )
      .sort((a, b) => (parseTimeToMinutes(b.time) ?? -1) - (parseTimeToMinutes(a.time) ?? -1))[0];
  }, [attendance, activeTargetMatchIds, todayDateStr]);
  const activeTodayCheckOut = useMemo(() => {
    if (activeTargetMatchIds.size === 0) return undefined;
    return attendance
      .filter(
        (a) =>
          a.date === todayDateStr &&
          a.recordType === 'check_out' &&
          (activeTargetMatchIds.has(a.studentId) ||
            (a.teacherId ? activeTargetMatchIds.has(a.teacherId) : false))
      )
      .sort((a, b) => (parseTimeToMinutes(b.time) ?? -1) - (parseTimeToMinutes(a.time) ?? -1))[0];
  }, [attendance, activeTargetMatchIds, todayDateStr]);

  const personalAttendanceRows = useMemo<PersonalDailyAttendanceRow[]>(() => {
    const correctionList = loadAttendanceCorrections(activeSchoolId);
    return buildPersonalDailyAttendanceRows({
      targetIds: activeTargetMatchIds,
      attendance,
      leaveRequests,
      correctionRequests: correctionList,
      schoolId: activeSchoolId,
      todayDateStr,
      daysLookback: 30,
      lateCutoffTime: effectiveLateCutoffTime,
    });
  }, [activeTargetMatchIds, attendance, leaveRequests, activeSchoolId, todayDateStr, correctionRevision, subTab, effectiveLateCutoffTime]);

  useEffect(() => {
    if (activeTodayCheckIn && !activeTodayCheckOut && !activeTodayCheckIn.checkOutTime) {
      setCheckType('check_out');
    } else if (!activeTodayCheckIn) {
      setCheckType('check_in');
    }
  }, [activeTargetId, activeTodayCheckIn?.id, activeTodayCheckOut?.id, activeTodayCheckIn?.checkOutTime]);

  const hasSchoolGpsConfigured = Boolean(selectedGate);
  const isInGeofence = Boolean(
    selectedGate && currentGpsDistance !== null && currentGpsDistance <= selectedGate.radiusMeters
  );
  const gpsStatusShortLabel = !selectedGate
    ? lang === 'th'
      ? `ยังไม่ตั้งค่าพิกัด${terms.orgUnit}`
      : `${terms.orgUnit} GPS not set`
    : isGpsLoading
      ? lang === 'th'
        ? 'กำลังระบุพิกัด GPS...'
        : 'Locating GPS...'
      : gpsError || currentGpsDistance === null
        ? lang === 'th'
          ? 'รอสัญญาณ GPS'
          : 'Awaiting GPS'
        : isInGeofence
          ? lang === 'th'
            ? `ในเขต · ${currentGpsDistance.toLocaleString()} ม.`
            : `In range · ${currentGpsDistance.toLocaleString()}m`
          : lang === 'th'
            ? `นอกเขต · ${currentGpsDistance.toLocaleString()} ม.`
            : `Out of range · ${currentGpsDistance.toLocaleString()}m`;

  const playChime = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1318.51, now + 0.06);
      gain.gain.setValueAtTime(0.85, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      window.setTimeout(() => {
        void ctx.close().catch(() => {});
      }, 240);
    } catch {
      // Audio fallback
    }
  };

  const startCamera = async (
    targetFacingMode: CameraFacingMode = facingModeRef.current,
    preferredDeviceId?: string | null
  ) => {
    const requestId = ++cameraRequestRef.current;
    facingModeRef.current = targetFacingMode;
    setFacingMode(targetFacingMode);
    setCameraError(null);
    setCameraNotice(null);
    setIsCameraSwitching(true);

    try {
      const result = await openCameraStream({
        facingMode: targetFacingMode,
        currentStream: cameraStreamRef.current,
        videoEl: videoRef.current,
        preferredDeviceId,
        idealWidth: 1280,
        idealHeight: 720,
        allowAnyFallback: true,
        isCancelled: () => cameraRequestRef.current !== requestId,
      });

      if (cameraRequestRef.current !== requestId) {
        stopCameraStream(result.stream, null);
        return;
      }

      const video = videoRef.current;
      if (!video) {
        stopCameraStream(result.stream, null);
        setIsCameraActive(false);
        return;
      }

      cameraStreamRef.current = result.stream;
      video.srcObject = result.stream;
      try {
        await video.play();
      } catch {
        // Autoplay attribute keeps stream running
      }

      if (cameraRequestRef.current !== requestId) {
        stopCameraStream(result.stream, video);
        return;
      }

      facingModeRef.current = result.resolvedFacingMode;
      setFacingMode(result.resolvedFacingMode);
      setAvailableCameras(result.devices);
      setActiveCameraId(result.deviceId);
      setIsCameraActive(true);

      if (result.requestedUnavailable) {
        setCameraNotice(
          result.devices.length <= 1
            ? 'อุปกรณ์นี้มีกล้องเพียง 1 ตัว จึงแสดงภาพจากกล้องที่มีอยู่'
            : targetFacingMode === 'environment'
              ? 'ไม่สามารถเปิดกล้องหลังได้ จึงแสดงภาพจากกล้องที่พร้อมใช้งาน'
              : 'ไม่สามารถเปิดกล้องหน้าได้ จึงแสดงภาพจากกล้องที่พร้อมใช้งาน'
        );
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'CAMERA_CANCELLED') {
        return;
      }
      if (cameraRequestRef.current !== requestId) return;
      console.warn('Camera access denied or unavailable, fallback active:', err);
      setCameraError(formatCameraErrorTh(err, targetFacingMode));
      setIsCameraActive(false);
    } finally {
      if (cameraRequestRef.current === requestId) {
        setIsCameraSwitching(false);
      }
    }
  };

  const handleToggleFacingMode = () => {
    if (isCameraSwitching) return;
    const nextMode: CameraFacingMode = facingModeRef.current === 'user' ? 'environment' : 'user';
    void startCamera(nextMode);
  };

  const stopCamera = () => {
    cameraRequestRef.current++;
    stopCameraStream(cameraStreamRef.current, videoRef.current);
    cameraStreamRef.current = null;
    setIsCameraActive(false);
    setIsCameraSwitching(false);
  };

  useEffect(() => {
    if (subTab === 'selfie_mobile' && !embeddedMobile) {
      void startCamera(facingModeRef.current);
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [subTab, embeddedMobile]);

  useEffect(() => {
    return () => {
      if (countdownIntervalRef.current !== null) {
        window.clearInterval(countdownIntervalRef.current);
      }
    };
  }, []);

  const executeSnapshotCapture = () => {
    setIsCapturing(true);
    setIsFlashActive(true);
    setTimeout(() => setIsFlashActive(false), 200);

    const studioOptions = {
      frameId: isSimpleStaffCheckin ? 'clean' : selfieFrameId,
      filterId: isSimpleStaffCheckin ? 'normal' : selfieFilterId,
      effectId: isSimpleStaffCheckin ? 'none' : selfieEffectId,
      stickers: isSimpleStaffCheckin ? [] : placedStickers,
      personName: activePersonName || 'ผู้ใช้งาน',
      gateName: selectedGate?.nameTh || `จุดเช็คชื่อ${terms.orgUnit}`,
      checkTypeLabel: checkType === 'check_in' ? `เข้า${terms.orgUnit}` : `ออก${terms.orgUnit}`,
      timeText: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }),
    };

    if (videoRef.current && isCameraActive) {
      try {
        const composited = composeLiveVideoSnapshot(
          videoRef.current,
          facingMode === 'user',
          studioOptions
        );
        if (composited) {
          setCapturedPhotoUrl(composited);
          setIsCapturing(false);
          return;
        }
      } catch (e) {
        console.error('Canvas capture failed:', e);
      }
    }

    setCapturedPhotoUrl(null);
    setIsCapturing(false);
    setSelfieActionError('ไม่พบภาพถ่ายจากกล้องจริง กรุณาเปิดกล้องและอนุญาตสิทธิ์กล้องก่อนถ่ายภาพเช็คอิน');
  };

  const handleCaptureSnapshot = () => {
    if (selfieCountdown !== null) return;
    if (selfieTimerSeconds > 0 && !isSimpleStaffCheckin) {
      let remaining: number = selfieTimerSeconds;
      setSelfieCountdown(remaining);
      countdownIntervalRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          if (countdownIntervalRef.current !== null) {
            window.clearInterval(countdownIntervalRef.current);
            countdownIntervalRef.current = null;
          }
          setSelfieCountdown(null);
          executeSnapshotCapture();
        } else {
          setSelfieCountdown(remaining);
        }
      }, 1000);
      return;
    }
    executeSnapshotCapture();
  };

  const handleRefreshGps = () => {
    if (normalizedGates.length === 0) {
      setIsGpsLoading(false);
      setCurrentGpsDistance(null);
      setGpsError(
        lang === 'th'
          ? `${terms.orgUnit}ยังไม่ได้ตั้งค่าพิกัด GPS เช็คชื่อ กรุณาแจ้ง${terms.adminLabel}`
          : `${terms.orgUnit} GPS coordinates have not been configured yet.`
      );
      return;
    }

    if (!navigator.geolocation) {
      setIsGpsLoading(false);
      setCurrentGpsDistance(null);
      setRealGpsCoords(null);
      setGpsError(
        lang === 'th'
          ? 'อุปกรณ์หรือเบราว์เซอร์นี้ไม่รองรับการอ่านพิกัด GPS'
          : 'Geolocation is not supported on this device.'
      );
      return;
    }

    setIsGpsLoading(true);
    setGpsError(null);
    let fallbackAttempted = false;

    const applyPosition = (pos: GeolocationPosition) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setRealGpsCoords({ lat, lng });

      let nearestGate = selectedGate || normalizedGates[0];
      let minDist = calculateHaversineDistanceMeters(lat, lng, nearestGate.lat, nearestGate.lng);
      for (const gate of normalizedGates) {
        const dGate = calculateHaversineDistanceMeters(lat, lng, gate.lat, gate.lng);
        if (dGate < minDist) {
          minDist = dGate;
          nearestGate = gate;
        }
      }
      if (nearestGate && nearestGate.id !== selectedGate?.id) {
        setSelectedGateId(nearestGate.id);
      }

      setCurrentGpsDistance(minDist);
      setGpsError(null);
      setIsGpsLoading(false);
    };

    const requestPosition = (highAccuracy: boolean) => {
      navigator.geolocation.getCurrentPosition(
        applyPosition,
        (error) => {
          if (
            !highAccuracy ||
            fallbackAttempted ||
            error.code === error.PERMISSION_DENIED
          ) {
            setIsGpsLoading(false);
            setCurrentGpsDistance(null);
            setRealGpsCoords(null);
            if (error.code === error.PERMISSION_DENIED) {
              setGpsError(
                lang === 'th'
                  ? 'กรุณาอนุญาตสิทธิ์เข้าถึงตำแหน่ง GPS (Location) ในเบราว์เซอร์แล้วกดอัปเดตพิกัด'
                  : 'Please allow Location access in your browser and refresh GPS.'
              );
            } else if (error.code === error.TIMEOUT) {
              setGpsError(
                lang === 'th'
                  ? 'หมดเวลาการค้นหาสัญญาณ GPS กรุณาออกไปพื้นที่เปิดกว้างและกดอัปเดตพิกัดอีกครั้ง'
                  : 'GPS lookup timed out. Please move to an open area and try again.'
              );
            } else {
              setGpsError(
                lang === 'th'
                  ? 'ไม่สามารถอ่านตำแหน่ง GPS ปัจจุบันได้ กรุณาตรวจสอบสัญญาณตำแหน่งของเครื่อง'
                  : 'Unable to determine current GPS position.'
              );
            }
            return;
          }

          fallbackAttempted = true;
          requestPosition(false);
        },
        highAccuracy
          ? { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
          : { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 }
      );
    };

    requestPosition(true);
  };

  useEffect(() => {
    if (subTab === 'selfie_mobile' && normalizedGates.length > 0) {
      handleRefreshGps();
    } else if (subTab === 'period_checkin' && isRestrictedViewer && navigator.geolocation) {
      setIsGpsLoading(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setRealGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setGpsError(null);
          setIsGpsLoading(false);
        },
        () => {
          setIsGpsLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 10000 }
      );
    } else if (normalizedGates.length === 0) {
      setCurrentGpsDistance(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subTab, normalizedGates.length, _school?.id, isRestrictedViewer]);

  useEffect(() => {
    if (realGpsCoords && selectedGate) {
      setCurrentGpsDistance(
        calculateHaversineDistanceMeters(
          realGpsCoords.lat,
          realGpsCoords.lng,
          selectedGate.lat,
          selectedGate.lng
        )
      );
    }
  }, [realGpsCoords, selectedGate]);

  const showCheckinErrorPopup = (
    detail: string,
    overrides?: Partial<CheckinSuccessFeedback>,
  ) => {
    setSelfieActionError(detail);
    setCheckinSuccessFeedback({
      outcome: 'error',
      userName: overrides?.userName || activePersonName || currentUser?.fullNameTh || 'ผู้ใช้งาน',
      userRole: overrides?.userRole ?? activePersonRole ?? '',
      checkType: overrides?.checkType || checkType,
      time:
        overrides?.time ||
        new Date().toLocaleTimeString('th-TH', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      distance: overrides?.distance ?? currentGpsDistance ?? 0,
      photoUrl: overrides?.photoUrl,
      gateName:
        overrides?.gateName ||
        selectedGate?.nameTh ||
        (lang === 'th' ? `จุดเช็คชื่อ${terms.orgUnit}` : `${terms.orgUnit} Gate`),
      detail,
    });
  };

  const handleConfirmCheckin = async (): Promise<boolean> => {
    if (isSavingAttendance) return false;
    setSelfieActionError(null);
    if (!isSelfCheckin && effectiveUserType === 'student' && !selectedStudent) {
      showCheckinErrorPopup(`ไม่พบข้อมูล${terms.member}สำหรับบันทึกเช็คชื่อ กรุณาเลือก${terms.member}ก่อน`);
      return false;
    }
    if (
      isSelfCheckin &&
      currentUser?.role === 'student' &&
      !selectedStudent &&
      !loggedInProfile.isLinkedToStudentRecord
    ) {
      showCheckinErrorPopup(`บัญชีนี้ยังไม่ได้ผูกกับระเบียน${terms.member}ที่ยืนยันได้ กรุณาติดต่อผู้ดูแลระบบก่อนเช็คอิน`);
      return false;
    }
    if (!isSelfCheckin && effectiveUserType === 'teacher' && !selectedTeacher) {
      showCheckinErrorPopup(`ไม่พบข้อมูล${terms.leader}สำหรับบันทึกเช็คชื่อ กรุณาเลือก${terms.leader}ก่อน`);
      return false;
    }
    const attendancePerson = isSelfCheckin
      ? { id: loggedInProfile.targetId }
      : effectiveUserType === 'teacher'
        ? selectedTeacher
        : selectedStudent;
    if (!attendancePerson) {
      showCheckinErrorPopup('ไม่พบข้อมูลผู้ใช้งานสำหรับเช็คอิน กรุณาติดต่อผู้ดูแลระบบ');
      return false;
    }
    if (!capturedPhotoUrl?.startsWith('data:image/jpeg;base64,')) {
      showCheckinErrorPopup('ยังไม่มีภาพถ่ายจากกล้องจริง กรุณาเปิดกล้องและถ่ายภาพก่อนยืนยันเช็คอิน');
      return false;
    }
    if (!selectedGate) {
      showCheckinErrorPopup(
        isSchoolAdmin
          ? `ยังไม่ได้ตั้งค่าพิกัด GPS ของ${terms.orgUnit} กรุณากำหนดพิกัดและจุดเช็คชื่อก่อนใช้งาน`
          : `${terms.orgUnit}ยังไม่ได้ตั้งค่าพิกัด GPS เช็คชื่อ กรุณาแจ้ง${terms.adminLabel}`
      );
      return false;
    }
    if (currentGpsDistance === null || !realGpsCoords) {
      showCheckinErrorPopup(
        gpsError || 'ยังไม่ได้รับพิกัด GPS ปัจจุบัน กรุณาอนุญาตตำแหน่ง (Location) แล้วกดอัปเดตพิกัด GPS'
      );
      return false;
    }
    if (!isInGeofence) {
      showCheckinErrorPopup(
        `คุณอยู่นอกพื้นที่${terms.orgUnit} (ระยะห่าง ${currentGpsDistance.toLocaleString()} ม. เกินรัศมี ${selectedGate.radiusMeters} ม. ที่กำหนด) กรุณาเข้ามาในบริเวณ${terms.orgUnit}แล้วกดอัปเดตพิกัด GPS`
      );
      return false;
    }

    const photoToSave = capturedPhotoUrl;
    const nowDate = new Date();
    const nowTime = nowDate.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const targetId = attendancePerson.id;
    const remarks = isSelfCheckin
      ? `${activePersonRole} (${activePersonName}) ถ่ายรูปเซลฟี่${checkType === 'check_in' ? 'เช็คชื่อเข้า' : 'เช็คชื่อออก'}ผ่านมือถือ ที่${selectedGate.nameTh} (ระยะ GPS: ${currentGpsDistance} ม.)`
      : `เจ้าหน้าที่ ${currentUser?.fullNameTh || terms.leader} บันทึกเช็คชื่อแทน${effectiveUserType === 'teacher' ? terms.leader : terms.member} (${activePersonName}) ที่${selectedGate.nameTh} (ระยะ GPS: ${currentGpsDistance} ม.)`;

    const checkInMinutes = getBangkokClockSnapshot(nowDate).minutes;
    const lateCutoffMinutes = parseTimeToMinutes(effectiveLateCutoffTime) ?? (8 * 60 + 30);
    const isLate = checkType === 'check_in' && checkInMinutes > lateCutoffMinutes;
    const status: AttendanceStatus = isLate ? 'late' : 'present';

    const recordId = `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const attendanceRecord: AttendanceRecord = {
      id: recordId,
      schoolId: _school?.id,
      studentId: targetId,
      teacherId: effectiveUserType === 'teacher' ? targetId : undefined,
      userType: effectiveUserType,
      userName: activePersonName,
      userRole: activePersonRole,
      userAvatar: activePersonDefaultAvatar,
      userDepartmentOrRoom: activeDepartmentOrRoom,
      recordType: checkType,
      date: getLocalDateString(),
      time: nowTime,
      status,
      remarks,
      checkinMethod: 'selfie_geofence',
      photoUrl: photoToSave,
      location: {
        lat: realGpsCoords.lat,
        lng: realGpsCoords.lng,
        distanceMeters: currentGpsDistance,
        inGeofence: true,
        geofenceZoneName: selectedGate.nameTh,
      },
      recordedBy: isSelfCheckin ? undefined : currentUser?.fullNameTh || 'เจ้าหน้าที่',
      recordedByRole: isSelfCheckin ? undefined : currentUser?.role || 'staff',
    };

    const isStudentSelfAttendance = Boolean(currentUser?.role === 'student' && currentUser.studentRecordId);
    let photoStoragePath: string | undefined;
    setIsSavingAttendance(true);
    try {
      if (isStudentSelfAttendance && currentUser) {
        try {
          photoStoragePath = await saveStudentSelfAttendance(attendanceRecord, currentUser.id);
        } catch (error) {
          showCheckinErrorPopup(
            error instanceof Error ? error.message : 'บันทึกการเช็คอินไม่สำเร็จ',
            { photoUrl: photoToSave, time: nowTime },
          );
          return false;
        }
      } else {
        if (!currentUser?.id || !_school?.id) {
          throw new Error('ไม่พบข้อมูลบัญชีหรือโรงเรียนสำหรับบันทึกรูปถ่ายเช็คชื่อ');
        }
        photoStoragePath = await uploadAttendanceSelfiePhoto({
          schoolId: _school.id,
          userId: currentUser.id,
          recordId,
          photoDataUrl: photoToSave,
        });
      }
      if (!photoStoragePath) {
        throw new Error('อัปโหลดรูปถ่ายเช็คชื่อไม่สำเร็จ จึงยังไม่ได้บันทึกเวลาเข้า/ออก');
      }

      const saved = await onRecordAttendance(targetId, status, remarks, 'selfie_geofence', {
        recordType: checkType,
        photoUrl: photoToSave,
        userType: effectiveUserType,
        teacherId: effectiveUserType === 'teacher' ? targetId : undefined,
        userName: activePersonName,
        userRole: activePersonRole,
        userAvatar: activePersonDefaultAvatar,
        userDepartmentOrRoom: activeDepartmentOrRoom,
        recordId,
        photoStoragePath,
        recordedBy: isSelfCheckin ? undefined : currentUser?.fullNameTh || 'เจ้าหน้าที่',
        recordedByRole: isSelfCheckin ? undefined : currentUser?.role || 'staff',
        skipRemoteSync: isStudentSelfAttendance,
        location: {
          lat: realGpsCoords.lat,
          lng: realGpsCoords.lng,
          distanceMeters: currentGpsDistance,
          inGeofence: true,
          geofenceZoneName: selectedGate.nameTh,
        },
      });

      if (saved === false) {
        showCheckinErrorPopup(
          'ไม่สามารถบันทึกข้อมูลการเช็คชื่อลงฐานข้อมูลได้ กรุณาตรวจสอบสิทธิ์หรือติดต่อผู้ดูแลระบบให้รันอัปเดต SQL Migration Patch',
          { photoUrl: photoToSave, time: nowTime },
        );
        return false;
      }
    } catch (error) {
      showCheckinErrorPopup(
        error instanceof Error ? error.message : 'บันทึกรูปถ่ายเช็คชื่อไม่สำเร็จ จึงยังไม่ได้บันทึกเวลาเข้า/ออก',
        { photoUrl: photoToSave, time: nowTime },
      );
      return false;
    } finally {
      setIsSavingAttendance(false);
    }

    playChime();

    setCheckinSuccessFeedback({
      outcome: 'success',
      userName: activePersonName,
      userRole: activePersonRole,
      checkType,
      status,
      time: nowTime,
      distance: currentGpsDistance,
      photoUrl: photoToSave,
      gateName: selectedGate.nameTh,
    });

    setCapturedPhotoUrl(null);
    return true;
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    setLeaveErrorNotice(null);
    if (!leaveReason.trim()) {
      setLeaveErrorNotice('กรุณากรอกเหตุผลการลาก่อนส่งคำขอ');
      return;
    }

    const selectedCourseObj = courses.find((c) => c.id === leaveCourseId);
    const substituteTeacherObj = teachers.find((t) => t.id === leaveSubstituteTeacherId);

    const resolvedLeaveUserRole: 'student' | 'teacher' = isSelfCheckin
      ? loggedInProfile.userType === 'student'
        ? 'student'
        : 'teacher'
      : effectiveUserType;

    const targetLeaveUserId = isSelfCheckin
      ? resolvedLeaveUserRole === 'teacher' && currentUser?.id
        ? currentUser.id
        : loggedInProfile.targetId
      : effectiveUserType === 'teacher'
        ? ownTeacher?.id && selectedTeacher?.id === ownTeacher.id && currentUser?.id
          ? currentUser.id
          : selectedTeacher?.id || ''
        : selectedStudent?.id || '';

    if (!targetLeaveUserId) {
      setLeaveErrorNotice(
        effectiveUserType === 'teacher'
          ? `กรุณาเลือก${terms.leader}ก่อนส่งคำขอลา`
          : `กรุณาเลือก${terms.member}ก่อนส่งคำขอลา`
      );
      return;
    }
    const leaveTargetStudent =
      resolvedLeaveUserRole === 'student'
        ? students.find((s) => s.id === targetLeaveUserId) || selectedStudent || ownStudent
        : undefined;
    const dualApprovers =
      resolvedLeaveUserRole === 'student'
        ? resolveStudentLeaveApprovers({
            student: leaveTargetStudent,
            teachers,
            courses,
            courseId: leaveScope === 'period_hourly' ? leaveCourseId : undefined,
          })
        : null;

    const newLeave: LeaveRequest = {
      id: `leave-${Date.now()}`,
      userId: targetLeaveUserId,
      userName: isSelfCheckin ? loggedInProfile.userName : activePersonName,
      userRole: resolvedLeaveUserRole,
      gradeLevelOrDepartment: isSelfCheckin ? loggedInProfile.departmentOrRoom : activeDepartmentOrRoom,
      leaveType,
      leaveScope,
      periodNumber: leaveScope === 'period_hourly' ? leavePeriodNum : undefined,
      courseId: leaveScope === 'period_hourly' ? leaveCourseId : undefined,
      courseCode: leaveScope === 'period_hourly' ? selectedCourseObj?.code || 'GEN-101' : undefined,
      courseTitle:
        leaveScope === 'period_hourly'
          ? selectedCourseObj?.titleTh || selectedCourseObj?.titleEn
          : undefined,
      substituteTeacherId: leaveScope === 'period_hourly' ? leaveSubstituteTeacherId : undefined,
      substituteTeacherName:
        leaveScope === 'period_hourly'
          ? substituteTeacherObj?.fullNameTh || `ระบุ${terms.leader}ปฏิบัติหน้าที่แทนแล้ว`
          : undefined,
      ccEmailsOrRoles:
        resolvedLeaveUserRole === 'student' && dualApprovers
          ? `${terms.homeroomLeader}: ${dualApprovers.homeroomTeacherName} | ${terms.leader}: ${dualApprovers.subjectTeacherNames.join(', ')}`
          : leaveScope === 'period_hourly'
            ? leaveCcRoles || `${terms.leader}, ${terms.adminLabel}`
            : undefined,
      homeroomTeacherName: dualApprovers?.homeroomTeacherName,
      homeroomApprovalStatus: dualApprovers ? 'pending' : undefined,
      subjectTeacherNames: dualApprovers?.subjectTeacherNames,
      subjectApprovals: dualApprovers?.subjectApprovals,
      startDate: leaveStartDate,
      endDate: leaveScope === 'period_hourly' ? leaveStartDate : leaveEndDate,
      reason:
        leaveScope === 'period_hourly' && leaveMissionNumber
          ? `[เลขที่คำสั่ง/ภารกิจ: ${leaveMissionNumber}] ${leaveReason}`
          : leaveReason,
      attachmentUrl: leaveAttachmentUrl || undefined,
      status: 'pending',
      createdAt: `${getLocalDateString()} ${new Date().toLocaleTimeString('th-TH')}`,
    };

    if (onAddLeaveRequest) {
      onAddLeaveRequest(newLeave);
    }

    if (leaveScope === 'period_hourly') {
      sendEduVerseNotification({
        title: `📋 แจ้งเตือน${resolvedLeaveUserRole === 'student' ? `${terms.member}ลาราย${terms.periodUnit}` : `${terms.leader}ลาราย${terms.periodUnit}`}: ${newLeave.userName}`,
        body: `ลา${terms.periodUnit}ที่ ${leavePeriodNum} (${newLeave.courseCode || terms.course}) ${newLeave.substituteTeacherName ? `มอบหมายปฏิบัติหน้าที่แทน: ${newLeave.substituteTeacherName}` : ''} | CC: ${newLeave.ccEmailsOrRoles || terms.group}`,
        category: 'announcement',
        priority: 'urgent',
      }).catch((err) => {
        console.warn('[MobileAttendance] Failed to send hourly leave notification:', err);
      });
    } else if (resolvedLeaveUserRole === 'student' && dualApprovers) {
      sendEduVerseNotification({
        title: `📩 คำขอใบลา${terms.member}ใหม่: ${newLeave.userName}`,
        body: `ส่งอนุมัติ${terms.homeroomLeader} (${dualApprovers.homeroomTeacherName}) และ${terms.leader} (${dualApprovers.subjectTeacherNames.slice(0, 3).join(', ')})`,
        category: 'announcement',
        priority: 'urgent',
        schoolId: activeSchoolId,
        targetUserIds: dualApprovers.homeroomTeacherIds,
        targetRoles: ['teacher', 'admin', 'super_admin'],
        dispatchRemotePush: true,
        excludeSelf: false,
      }).catch((err) => {
        console.warn('[MobileAttendance] Failed to send student leave notification:', err);
      });
    }

    setLeaveSuccessNotice(
      resolvedLeaveUserRole === 'student' && dualApprovers
        ? `ส่งใบ${leaveType === 'sick' ? 'ลาป่วย' : leaveType === 'personal' ? 'ลากิจ' : isSchool ? 'ไปราชการ' : 'ลาปฏิบัติงานนอกสถานที่'}เรียบร้อยแล้ว — ส่งอนุมัติ${terms.homeroomLeader} (${dualApprovers.homeroomTeacherName}) และผู้กำกับดูแล (${dualApprovers.subjectTeacherNames.length} ท่าน) แล้ว`
        : leaveScope === 'period_hourly'
          ? `ส่งใบลาราย${terms.periodUnit}ที่ ${leavePeriodNum} (${newLeave.courseCode}) เรียบร้อยแล้ว ระบบได้แจ้งเตือนผู้ปฏิบัติหน้าที่แทน (${newLeave.substituteTeacherName || '-'}) และ CC ผู้เกี่ยวข้องแล้ว`
          : `ส่งใบ${leaveType === 'sick' ? 'ลาป่วย' : leaveType === 'personal' ? 'ลากิจ' : isSchool ? 'ไปราชการ' : 'ลาปฏิบัติงานนอกสถานที่'}เรียบร้อยแล้ว รอ${terms.homeroomLeader}และผู้มีอำนาจอนุมัติ`
    );
    setLeaveReason('');
    setLeaveAttachmentUrl('');
    setLeaveMissionNumber('');
    setLeaveFormStep(1);
    setTimeout(() => setLeaveSuccessNotice(null), 6000);
  };

  const periodsList = useMemo(() => {
    const lessonPeriods = (schoolPeriods || [])
      .filter((p) => !p.isBreak && p.periodNumber > 0)
      .sort((a, b) => a.periodNumber - b.periodNumber);
    if (lessonPeriods.length > 0) {
      return lessonPeriods.map((p) => ({
        period: p.periodNumber,
        time: `${p.startTime} - ${p.endTime}`,
        label: p.labelTh || `คาบที่ ${p.periodNumber}`,
      }));
    }
    return [
      { period: 1, time: '08:30 - 09:20', label: 'คาบที่ 1' },
      { period: 2, time: '09:25 - 10:15', label: 'คาบที่ 2' },
      { period: 3, time: '10:20 - 11:10', label: 'คาบที่ 3' },
      { period: 4, time: '11:15 - 12:05', label: 'คาบที่ 4' },
      { period: 5, time: '13:00 - 13:50', label: 'คาบที่ 5' },
      { period: 6, time: '13:55 - 14:45', label: 'คาบที่ 6' },
      { period: 7, time: '14:50 - 15:40', label: 'คาบที่ 7' },
    ];
  }, [schoolPeriods]);

  const currentBangkokNow = getBangkokClockSnapshot();
  const selectedPeriodMeta = periodsList.find((p) => p.period === selectedPeriod);
  const selectedPeriodTimeActivity = (() => {
    if (!selectedPeriodMeta || periodDate !== currentBangkokNow.dateStr) {
      return { isActive: false, remainingMinutes: null as number | null };
    }
    const [startStr, endStr] = selectedPeriodMeta.time.split('-').map((s) => s.trim());
    const toMins = (t?: string) => {
      if (!t) return null;
      const m = /^(\d{1,2}):(\d{2})$/.exec(t);
      return m ? Number(m[1]) * 60 + Number(m[2]) : null;
    };
    const startM = toMins(startStr);
    const endM = toMins(endStr);
    if (startM === null || endM === null) {
      return { isActive: false, remainingMinutes: null as number | null };
    }
    const isActive = currentBangkokNow.minutes >= startM && currentBangkokNow.minutes < endM;
    return {
      isActive,
      remainingMinutes: isActive ? Math.max(1, endM - currentBangkokNow.minutes) : null,
    };
  })();

  const trimmedProxyStudentId = proxyStudentIdInput.trim();
  const matchedProxyStudent = useMemo(
    () =>
      trimmedProxyStudentId
        ? resolveSingleMatchedStudent(trimmedProxyStudentId, gateRosterStudents)
        : undefined,
    [trimmedProxyStudentId, gateRosterStudents]
  );
  const matchingProxyCandidates = useMemo(
    () =>
      findMatchingStudents(trimmedProxyStudentId, gateRosterStudents, {
        roomFilter: proxyRoomFilter,
        prioritizedStudentIds: teacherHomeroomStudentIds,
        limit: trimmedProxyStudentId ? 25 : undefined,
      }),
    [trimmedProxyStudentId, gateRosterStudents, proxyRoomFilter, teacherHomeroomStudentIds]
  );

  const handleConfirmProxySingleCheckin = async () => {
    if (!matchedProxyStudent) return;
    if (!gateRosterStudents.some((student) => student.id === matchedProxyStudent.id)) return;
    const actionLabel = proxyCheckType === 'check_in' ? 'เช็คชื่อเข้า' : 'เช็คชื่อออก';
    const saved = await onRecordAttendance(
      matchedProxyStudent.id,
      proxySingleStatus,
      `${terms.leader}${actionLabel}แทนโดยระบุ${terms.memberIdLabel} ${matchedProxyStudent.studentIdNumber} (${currentUser?.fullNameTh || currentUser?.fullNameEn || terms.leader})`,
      'teacher_proxy',
      {
        recordType: proxyCheckType,
        date: proxyDate,
        time: proxyTime,
        userType: 'student',
        userName: `${matchedProxyStudent.firstNameTh} ${matchedProxyStudent.lastNameTh}`,
        userRole: `${terms.member} (${matchedProxyStudent.gradeLevel})`,
        userAvatar: matchedProxyStudent.avatarUrl,
        userDepartmentOrRoom: matchedProxyStudent.room,
      }
    );
    if (saved === false) {
      showCheckinErrorPopup(
        `ไม่สามารถบันทึก${actionLabel}ให้ ${matchedProxyStudent.firstNameTh} ${matchedProxyStudent.lastNameTh} ลงฐานข้อมูลได้`,
        {
          userName: `${matchedProxyStudent.firstNameTh} ${matchedProxyStudent.lastNameTh}`,
          userRole: `${terms.member} (${matchedProxyStudent.gradeLevel})`,
          checkType: proxyCheckType,
          time: proxyTime,
        },
      );
      return;
    }
    playChime();
    setCheckinSuccessFeedback({
      outcome: 'success',
      userName: `${matchedProxyStudent.firstNameTh} ${matchedProxyStudent.lastNameTh}`,
      userRole: `${terms.member} (${matchedProxyStudent.gradeLevel})`,
      checkType: proxyCheckType,
      status: proxySingleStatus,
      time: proxyTime,
      distance: 0,
      gateName: selectedGate?.nameTh || `เช็คชื่อแทนโดย${terms.leader}`,
    });
    setProxySavedNotification(
      `บันทึก${actionLabel}ให้${terms.member} ${matchedProxyStudent.firstNameTh} ${matchedProxyStudent.lastNameTh} (รหัส ${matchedProxyStudent.studentIdNumber}) สำเร็จ`
    );
    setProxyStudentIdInput('');
    setTimeout(() => setProxySavedNotification(null), 5000);
  };

  const handleOpenDailyGateEdit = (student: Student, checkType: AttendanceCheckType) => {
    if (!gateRosterStudents.some((allowedStudent) => allowedStudent.id === student.id)) return;
    const reportRow = gateDailyReportRows.find((row) => row.student.id === student.id);
    const existingTime = checkType === 'check_in' ? reportRow?.checkIn?.time : reportRow?.checkOut?.time;
    setProxyDate(dailyReportDate);
    setProxyTime(
      existingTime?.slice(0, 5) ||
      new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false })
    );
    setProxyStudentIdInput(student.studentIdNumber);
    setProxyCheckType(checkType);
    setSubTab('teacher_proxy');
  };

  const handleOpenDailyPeriodEdit = (student: Student, session: DailyPeriodReportSession) => {
    const course = periodFilteredCourses.find((candidate) => candidate.id === session.courseId);
    if (!course || !getCourseRosterStudentIds(course, students).includes(student.id)) return;

    setSelectedCourseId(session.courseId);
    setSelectedPeriod(session.periodNumber);
    setPeriodDate(dailyReportDate);
    setPeriodCheckType('check_in');
    setPeriodRosterFilter('all');
    setPeriodRosterRoomFilter('all');
    setPeriodRosterSearch(student.studentIdNumber);
    setPeriodStatuses({});
    setPeriodCustomTimes({});
    setSubTab('period_checkin');
  };

  const expectedPeriodCode = `${selectedCourse.code || 'GEN-101'}-P${selectedPeriod}-${periodDate.replace(/-/g, '')}`;
  const periodClassroomGpsParams = classroomGps
    ? `&clat=${classroomGps.lat.toFixed(6)}&clng=${classroomGps.lng.toFixed(6)}&crad=${classroomGps.radiusMeters}&croom=${encodeURIComponent(classroomGps.roomLabel)}`
    : '';
  const periodCheckinUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?tab=mobile_checkin&subTab=period_checkin&courseId=${encodeURIComponent(selectedCourse.id)}&period=${selectedPeriod}&date=${encodeURIComponent(periodDate)}&code=${encodeURIComponent(expectedPeriodCode)}${periodClassroomGpsParams}`
      : `https://eduverse.school/?tab=mobile_checkin&subTab=period_checkin&courseId=${encodeURIComponent(selectedCourse.id)}&period=${selectedPeriod}&date=${encodeURIComponent(periodDate)}&code=${encodeURIComponent(expectedPeriodCode)}${periodClassroomGpsParams}`;

  const handleCopyPeriodLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(periodCheckinUrl);
      }
      setPeriodQrCopied(true);
      setTimeout(() => setPeriodQrCopied(false), 3000);
    } catch {
      setPeriodQrCopied(true);
      setTimeout(() => setPeriodQrCopied(false), 3000);
    }
  };

  const handleTeacherProxyPeriodCheckin = (
    student: Student,
    status: 'present' | 'late' | 'absent' | 'excused' = 'present',
    isNoPhoneProxy = false
  ) => {
    if (!periodStudentIds.includes(student.id)) return;
    const currentPeriodInfo = periodsList.find((p) => p.period === selectedPeriod);
    const existing = periodAttendance.find(
      (p) =>
        p.studentId === student.id &&
        p.courseId === selectedCourse.id &&
        p.date === periodDate &&
        p.periodNumber === selectedPeriod &&
        (p.recordType || 'check_in') === periodCheckType
    );
    const customTime = periodCustomTimes[student.id];
    const nowHm = new Date().toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const actualCheckIn =
      customTime?.checkIn ||
      existing?.actualCheckInTime ||
      (periodCheckType === 'check_in' ? nowHm : undefined);
    const actualCheckOut =
      customTime?.checkOut ||
      existing?.actualCheckOutTime ||
      (periodCheckType === 'check_out' ? nowHm : undefined);
    const flexReason =
      customTime?.reason ||
      existing?.flexReason ||
      (customTime?.checkIn || customTime?.checkOut
        ? `${terms.leader}ปรับเวลาเข้า-ออก${terms.periodUnit} (${actualCheckIn || '-'} / ${actualCheckOut || '-'})`
        : undefined);
    const record: PeriodAttendanceRecord = {
      id: existing?.id || `patt-proxy-${Date.now()}-${student.id}`,
      schoolId: selectedCourse.schoolId || activeSchoolId,
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code || 'GEN-101',
      periodNumber: selectedPeriod,
      timeSlot: currentPeriodInfo?.time || '08:30 - 09:20',
      date: periodDate,
      studentId: student.id,
      status,
      recordType: periodCheckType,
      actualCheckInTime: actualCheckIn,
      actualCheckOutTime: actualCheckOut,
      graceMinutes: periodFlexConfig.graceMinutes,
      flexReason,
      verifiedByTeacherId: currentUser?.id || 'usr-teacher',
      verifiedByTeacherName:
        currentUser?.fullNameTh || currentUser?.fullNameEn || selectedCourse.teacherName || terms.leader,
      checkMethod: 'teacher_proxy',
      remarks: flexReason
        ? `${flexReason} · ${terms.periodUnit}ที่ ${selectedPeriod}`
        : isNoPhoneProxy
          ? `${terms.leader}กดรับเช็คชื่อแทน (${terms.member}ไม่มีมือถือ) ${terms.periodUnit}ที่ ${selectedPeriod}`
          : `${terms.leader}บันทึกเช็คชื่อ${terms.periodUnit}ที่ ${selectedPeriod} (${selectedCourse.code})`,
    };
    onRecordPeriodAttendance([record]);
    setPeriodStatuses((prev) => ({ ...prev, [student.id]: status }));
    playChime();
    setPeriodSavedNotification(
      isNoPhoneProxy
        ? `${terms.leader}กดรับเช็คชื่อแทน ${student.firstNameTh} ${student.lastNameTh} (ไม่มีมือถือ) ${terms.periodUnit}ที่ ${selectedPeriod} เรียบร้อยแล้ว`
        : `บันทึกสถานะและเวลา ${student.firstNameTh} ${student.lastNameTh} ${terms.periodUnit}ที่ ${selectedPeriod} แล้ว`
    );
    setTimeout(() => setPeriodSavedNotification(null), 4000);
  };

  const handleStudentSelfPeriodCheckin = (overrideCode?: string) => {
    setStudentPeriodCheckinError(null);
    setStudentPeriodCheckinMsg(null);
    const targetStudent = selectedStudent || ownStudent;
    if (!targetStudent) {
      setStudentPeriodCheckinError(`ไม่พบข้อมูลบัญชี${terms.member}ของคุณ`);
      return;
    }

    const rawInput = (overrideCode ?? studentPeriodCodeInput).trim();
    let resolvedCourseId = selectedCourse.id;
    let resolvedPeriodNum = selectedPeriod;
    let resolvedDate = periodDate;
    let resolvedCode = expectedPeriodCode;
    let resolvedExpiresAt: number | null = initialPeriodExpiresAt ?? null;
    let resolvedToken: string | null = initialPeriodToken ?? null;
    let resolvedCheckType: 'check_in' | 'check_out' = periodCheckType;
    let urlRoomLat: number | null = null;
    let urlRoomLng: number | null = null;
    let urlRoomRadius: number | null = null;
    let urlRoomName: string | null = null;

    if (typeof window !== 'undefined') {
      const currentParams = new URLSearchParams(window.location.search);
      const pLat = Number(currentParams.get('clat'));
      const pLng = Number(currentParams.get('clng'));
      const pRad = Number(currentParams.get('crad'));
      const pRoom = currentParams.get('croom');
      if (isValidCoordinatePair(pLat, pLng)) {
        urlRoomLat = pLat;
        urlRoomLng = pLng;
        urlRoomRadius = !Number.isNaN(pRad) && pRad > 0 ? pRad : 40;
        urlRoomName = pRoom || null;
      }
    }

    if (rawInput) {
      try {
        if (rawInput.includes('courseId=') || rawInput.startsWith('http') || rawInput.startsWith('/?')) {
          const parsed = new URL(
            rawInput.startsWith('http')
              ? rawInput
              : `https://eduverse.school${rawInput.startsWith('/') ? '' : '/'}${rawInput}`
          );
          const qCourse = parsed.searchParams.get('courseId');
          const qPeriod = parsed.searchParams.get('period');
          const qDate = parsed.searchParams.get('date');
          const qCode = parsed.searchParams.get('code');
          const qExp = parsed.searchParams.get('exp');
          const qToken = parsed.searchParams.get('token');
          const qType = parsed.searchParams.get('type');
          const qClat = Number(parsed.searchParams.get('clat'));
          const qClng = Number(parsed.searchParams.get('clng'));
          const qCrad = Number(parsed.searchParams.get('crad'));
          const qCroom = parsed.searchParams.get('croom');
          if (qCourse) resolvedCourseId = qCourse;
          if (qPeriod && !Number.isNaN(Number(qPeriod))) resolvedPeriodNum = Number(qPeriod);
          if (qDate) resolvedDate = qDate;
          if (qCode) resolvedCode = qCode;
          if (qExp && !Number.isNaN(Number(qExp))) resolvedExpiresAt = Number(qExp);
          if (qToken) resolvedToken = qToken;
          if (qType === 'check_in' || qType === 'check_out') resolvedCheckType = qType;
          if (isValidCoordinatePair(qClat, qClng)) {
            urlRoomLat = qClat;
            urlRoomLng = qClng;
            urlRoomRadius = !Number.isNaN(qCrad) && qCrad > 0 ? qCrad : 40;
            urlRoomName = qCroom || null;
          }
        } else {
          resolvedCode = rawInput;
          const savedSession = loadSavedPeriodQrSessions(activeSchoolId).find(
            (s) =>
              s.shortCode.toUpperCase() === rawInput.toUpperCase() ||
              s.token.toUpperCase() === rawInput.toUpperCase()
          );
          if (savedSession) {
            resolvedCourseId = savedSession.courseId;
            resolvedPeriodNum = savedSession.periodNumber;
            resolvedDate = savedSession.date;
            resolvedCode = savedSession.shortCode;
            resolvedToken = savedSession.token;
            resolvedExpiresAt = savedSession.revokedAt ? 1 : savedSession.expiresAt;
            resolvedCheckType = savedSession.checkType;
            if (
              typeof savedSession.classroomLat === 'number' &&
              typeof savedSession.classroomLng === 'number' &&
              isValidCoordinatePair(savedSession.classroomLat, savedSession.classroomLng)
            ) {
              urlRoomLat = savedSession.classroomLat;
              urlRoomLng = savedSession.classroomLng;
              urlRoomRadius = savedSession.classroomRadiusMeters || 40;
              urlRoomName = savedSession.roomLabel || null;
            }
          } else {
            const matchingCourse = courses.find((c) =>
              rawInput.toUpperCase().startsWith((c.code || '').toUpperCase())
            );
            if (matchingCourse) {
              resolvedCourseId = matchingCourse.id;
            }
            const periodMatch = rawInput.match(/-P(\d+)/i);
            if (periodMatch?.[1]) {
              resolvedPeriodNum = Number(periodMatch[1]);
            }
          }
        }
      } catch {
        setStudentPeriodCheckinError('รูปแบบลิงก์หรือรหัส QR ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง');
        return;
      }
    }

    const tokenValidation = validatePeriodQrTokenState({
      schoolId: activeSchoolId,
      token: resolvedToken,
      code: resolvedCode,
      expiresAt: resolvedExpiresAt,
    });
    if (!tokenValidation.valid) {
      setStudentPeriodCheckinError(
        lang === 'th'
          ? tokenValidation.reasonTh || 'QR Code หมดอายุหรือไม่ถูกต้อง'
          : tokenValidation.reasonEn || 'QR Code has expired or is invalid'
      );
      return;
    }

    const targetCourse = courses.find((c) => c.id === resolvedCourseId) || selectedCourse;

    const storedRoomGps = findClassroomGpsConfig(activeSchoolId, {
      courseId: targetCourse.id,
      room: targetCourse.room,
    });
    const effectiveRoomGps: ClassroomGpsConfig | null =
      urlRoomLat !== null && urlRoomLng !== null
        ? {
            roomKey: storedRoomGps?.roomKey || `url-room-${targetCourse.id}`,
            roomLabel: urlRoomName || targetCourse.room || targetCourse.code || 'ห้องเรียน',
            courseId: targetCourse.id,
            lat: urlRoomLat,
            lng: urlRoomLng,
            radiusMeters: urlRoomRadius || 40,
            updatedAt: new Date().toISOString(),
          }
        : storedRoomGps;

    if (!effectiveRoomGps) {
      setStudentPeriodCheckinError(
        `ยังไม่ได้ตั้งค่าพิกัด GPS ${terms.groupSub} (${targetCourse.room || targetCourse.code}) กรุณาแจ้ง${terms.leader}ตั้งค่าพิกัดก่อนเช็คชื่อราย${terms.periodUnit}`
      );
      return;
    }

    if (!realGpsCoords) {
      if (navigator.geolocation) {
        setIsGpsLoading(true);
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setRealGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
            setIsGpsLoading(false);
          },
          () => setIsGpsLoading(false),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      }
      setStudentPeriodCheckinError(
        `ยังไม่ได้รับสัญญาณ GPS ปัจจุบันเพื่อตรวจสอบพิกัด${terms.groupSub} กรุณาอนุญาตตำแหน่ง (Location) แล้วกดเช็คชื่ออีกครั้ง`
      );
      return;
    }

    const roomGpsCheck = checkDistanceToClassroomGps(realGpsCoords, effectiveRoomGps);
    if (!roomGpsCheck.inRange) {
      setStudentPeriodCheckinError(
        `อยู่นอกพิกัด${terms.groupSub} ${effectiveRoomGps.roomLabel} (ห่าง ${(roomGpsCheck.distanceMeters ?? 0).toLocaleString()} ม. เกินรัศมีที่กำหนด ${roomGpsCheck.radiusMeters} ม.) กรุณาเข้าพื้นที่แล้วลองใหม่ หรือแจ้ง${terms.leader}หากไม่มีสัญญาณ`
      );
      return;
    }

    let isStudentEnrolledInClass = false;
    if (targetCourse.enrolledStudentIds && targetCourse.enrolledStudentIds.length > 0) {
      isStudentEnrolledInClass = targetCourse.enrolledStudentIds.includes(targetStudent.id);
    } else if (targetCourse.room && targetStudent.room) {
      isStudentEnrolledInClass =
        targetCourse.room.trim().toLowerCase() === targetStudent.room.trim().toLowerCase();
    }

    if (!isStudentEnrolledInClass) {
      setStudentPeriodCheckinError(
        `⛔ ปฏิเสธการเช็คชื่อ: ${terms.member} ${targetStudent.firstNameTh} ${targetStudent.lastNameTh} (${targetStudent.gradeLevel} · ${targetStudent.room || '-'}) ไม่ได้อยู่ในรายชื่อของ${terms.course}นี้ (${targetCourse.code || ''} ${targetCourse.titleTh || ''}) สิทธิ์เช็คชื่ออนุญาตเฉพาะผู้มีรายชื่อเท่านั้น`
      );
      return;
    }

    const currentPeriodInfo = periodsList.find((p) => p.period === resolvedPeriodNum);
    const courseFlexConfig = loadPeriodFlexConfig(activeSchoolId, targetCourse.id);
    const bkkClock = getBangkokClockSnapshot();
    const actualHm = bkkClock.timeLabel;
    const timingEval = evaluatePeriodTimingStatus({
      timeSlot: currentPeriodInfo?.time || '08:30 - 09:20',
      checkType: resolvedCheckType,
      actualMinutes: bkkClock.minutes,
      graceMinutes: courseFlexConfig.graceMinutes,
      allowFlexibleCheckout: courseFlexConfig.allowFlexibleCheckout,
    });
    const actionLabel =
      resolvedCheckType === 'check_in' ? `เช็คชื่อเข้า (${terms.periodUnit})` : `เช็คชื่อออก (${terms.periodUnit})`;

    const record: PeriodAttendanceRecord = {
      id: `patt-qr-${Date.now()}-${targetStudent.id}`,
      schoolId: targetCourse.schoolId || _school?.id || 'sch-1',
      courseId: targetCourse.id,
      courseCode: targetCourse.code || 'GEN-101',
      periodNumber: resolvedPeriodNum,
      timeSlot: currentPeriodInfo?.time || '08:30 - 09:20',
      date: resolvedDate,
      studentId: targetStudent.id,
      status: timingEval.status,
      recordType: resolvedCheckType,
      actualCheckInTime: resolvedCheckType === 'check_in' ? actualHm : undefined,
      actualCheckOutTime: resolvedCheckType === 'check_out' ? actualHm : undefined,
      graceMinutes: courseFlexConfig.graceMinutes,
      flexReason: timingEval.timingTagTh,
      verifiedByTeacherId: 'qr-self-checkin',
      verifiedByTeacherName: targetCourse.teacherName || `ระบบ Barcode/QR ราย${terms.periodUnit}`,
      checkMethod: 'qr_code',
      remarks: `${terms.member}สแกน Barcode/QR ${actionLabel} (${actualHm} น. · ${timingEval.timingTagTh}) · พิกัด ${effectiveRoomGps.roomLabel} (ห่าง ${roomGpsCheck.distanceMeters ?? 0} ม.)`,
    };

    onRecordPeriodAttendance([record]);
    setSelectedCourseId(targetCourse.id);
    setSelectedPeriod(resolvedPeriodNum);
    setPeriodDate(resolvedDate);
    setPeriodCheckType(resolvedCheckType);
    playChime();
    setStudentPeriodCheckinMsg(
      `${resolvedCheckType === 'check_in' ? '🟢 เช็คชื่อเข้า' : '🔴 เช็คชื่อออก'} (${timingEval.timingTagTh}) ${targetCourse.code} ${terms.periodUnit}ที่ ${resolvedPeriodNum} เวลา ${actualHm} น. สำเร็จ!`
    );
    setTimeout(() => setStudentPeriodCheckinMsg(null), 5000);
  };

  const handleSavePeriodAttendance = () => {
    const currentPeriodInfo = periodsList.find((p) => p.period === selectedPeriod);
    const nowHm = getBangkokClockSnapshot().timeLabel;
    const actionText =
      periodCheckType === 'check_out'
        ? `เช็คชื่อออก${terms.periodUnit}`
        : isSchool
          ? 'เช็คชื่อเข้าเรียนรายคาบ'
          : `เช็คชื่อเข้าราย${terms.periodUnit}`;
    const newRecords: PeriodAttendanceRecord[] = periodStudentIds.map((stuId) => {
      const existing = periodAttendance.find(
        (p) =>
          p.studentId === stuId &&
          p.courseId === selectedCourse.id &&
          p.date === periodDate &&
          p.periodNumber === selectedPeriod &&
          (p.recordType || 'check_in') === periodCheckType
      );
      const customTime = periodCustomTimes[stuId];
      const status = periodStatuses[stuId] || existing?.status || 'present';
      return {
        id: existing?.id || `patt-${Date.now()}-${periodCheckType}-${stuId}`,
        schoolId: selectedCourse.schoolId || 'sch-1',
        courseId: selectedCourse.id,
        courseCode: selectedCourse.code || 'GEN-101',
        periodNumber: selectedPeriod,
        timeSlot: currentPeriodInfo?.time || '08:30 - 09:20',
        date: periodDate,
        studentId: stuId,
        status,
        recordType: periodCheckType,
        actualCheckInTime:
          customTime?.checkIn ||
          existing?.actualCheckInTime ||
          (periodCheckType === 'check_in' ? nowHm : undefined),
        actualCheckOutTime:
          customTime?.checkOut ||
          existing?.actualCheckOutTime ||
          (periodCheckType === 'check_out' ? nowHm : undefined),
        graceMinutes: periodFlexConfig.graceMinutes,
        flexReason: customTime?.reason || existing?.flexReason,
        verifiedByTeacherId: currentUser?.id || 'usr-teacher',
        verifiedByTeacherName:
          currentUser?.fullNameTh || currentUser?.fullNameEn || selectedCourse.teacherName || terms.leader,
        checkMethod: existing?.checkMethod || 'teacher_proxy',
        remarks:
          customTime?.reason ||
          existing?.remarks ||
          `${actionText} ${selectedCourse.code || 'GEN-101'} ${terms.periodUnit}ที่ ${selectedPeriod}`,
      };
    });

    onRecordPeriodAttendance(newRecords);
    playChime();
    setPeriodSavedNotification(
      `บันทึกการ${actionText} ${selectedCourse.code || 'GEN-101'} (${terms.periodUnit}ที่ ${selectedPeriod}) สำเร็จ (${newRecords.length} คน)`
    );
    setTimeout(() => setPeriodSavedNotification(null), 5000);
  };

  const handleTeacherPeriodCheck = (targetCheckType: 'check_in' | 'check_out') => {
    const teacherKey = ownTeacher?.id || currentUser?.id || 'usr-teacher';
    const teacherDisplay =
      currentUser?.fullNameTh || currentUser?.fullNameEn || ownTeacher?.fullNameTh || terms.leader;
    const rec = recordTeacherPeriodCheck({
      schoolId: activeSchoolId,
      teacherId: teacherKey,
      teacherName: teacherDisplay,
      courseId: selectedCourse.id,
      courseCode: selectedCourse.code || 'GEN-101',
      periodNumber: selectedPeriod,
      date: periodDate,
      checkType: targetCheckType,
    });
    setPeriodCheckType(targetCheckType);
    playChime();
    setPeriodSavedNotification(
      targetCheckType === 'check_in'
        ? `เช็คชื่อเข้า${terms.periodUnit} ${selectedCourse.code || 'GEN-101'} (${terms.periodUnit}ที่ ${selectedPeriod}) เวลา ${rec.checkInTime || ''} น. สำเร็จ — แสดงรายชื่อ${terms.member} ${periodStudentIds.length} คน`
        : `เช็คชื่อออก${terms.periodUnit} ${selectedCourse.code || 'GEN-101'} (${terms.periodUnit}ที่ ${selectedPeriod}) เวลา ${rec.checkOutTime || ''} น. สำเร็จ`
    );
    setTimeout(() => setPeriodSavedNotification(null), 5000);
  };

  const todayAttendanceByStudent = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of attendance) {
      if (rec.date !== todayDateStr || rec.userType === 'teacher') continue;
      const prev = map.get(rec.studentId);
      if (!prev || rec.recordType === 'check_in') {
        map.set(rec.studentId, rec);
      }
    }
    return map;
  }, [attendance, todayDateStr]);

  const rosterGradeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const s of quickRosterStudents) {
      if (s.gradeLevel) set.add(s.gradeLevel);
    }
    return Array.from(set);
  }, [quickRosterStudents]);

  const filteredRosterStudents = useMemo(() => {
    const gradeScoped =
      rosterSheetGradeFilter === 'all'
        ? quickRosterStudents
        : quickRosterStudents.filter((s) => s.gradeLevel === rosterSheetGradeFilter);
    return findMatchingStudents(rosterSheetQuery, gradeScoped, {
      prioritizedStudentIds: teacherHomeroomStudentIds,
    });
  }, [quickRosterStudents, rosterSheetGradeFilter, rosterSheetQuery, teacherHomeroomStudentIds]);

  const rosterTodayStats = useMemo(() => {
    let checkedIn = 0;
    let late = 0;
    for (const s of quickRosterStudents) {
      const rec = todayAttendanceByStudent.get(s.id);
      if (rec?.status === 'present') checkedIn += 1;
      else if (rec?.status === 'late') late += 1;
    }
    return {
      checkedIn,
      late,
      pending: Math.max(0, quickRosterStudents.length - checkedIn - late),
    };
  }, [quickRosterStudents, todayAttendanceByStudent]);

  const handleQuickRosterCheckin = (st: Student, status: AttendanceStatus = 'present') => {
    if (!quickRosterStudents.some((student) => student.id === st.id)) return;
    runWithBiometricGuard(async () => {
      const statusLabel = status === 'present' ? (isSchool ? 'มาเรียน' : 'เข้างาน/ปกติ') : status === 'late' ? 'มาสาย' : 'ลา';
      const saved = await onRecordAttendance(
        st.id,
        status,
        `เช็คชื่อด่วน (${statusLabel}) โดย ${currentUser?.fullNameTh || currentUser?.fullNameEn || terms.leader}`,
        'teacher_proxy',
        {
          recordType: 'check_in',
          userType: 'student',
          userName: `${st.firstNameTh} ${st.lastNameTh}`,
          userRole: `${terms.member} (${st.gradeLevel})`,
          userAvatar: st.avatarUrl,
          userDepartmentOrRoom: st.room,
          date: todayDateStr,
          recordedBy: currentUser?.fullNameTh || currentUser?.fullNameEn || 'เจ้าหน้าที่',
          recordedByRole: currentUser?.role || 'staff',
        }
      );
      if (saved === false) {
        showCheckinErrorPopup(
          `ไม่สามารถบันทึกการเช็คชื่อด่วนให้ ${st.firstNameTh} ${st.lastNameTh} ลงฐานข้อมูลได้`,
          {
            userName: `${st.firstNameTh} ${st.lastNameTh}`,
            userRole: `${terms.member} (${st.gradeLevel})`,
            checkType: 'check_in',
          },
        );
        return;
      }
      playChime();
      setRosterToast(
        lang === 'th'
          ? `เช็คชื่อ ${st.firstNameTh} (${statusLabel}) เรียบร้อย`
          : `Checked in ${st.firstNameEn} (${status})`
      );
      window.setTimeout(() => setRosterToast(null), 2600);
    });
  };

  const handleSelectRosterStudentForCurrentTab = (st: Student) => {
    if (!quickRosterStudents.some((student) => student.id === st.id)) return;
    if (subTab === 'teacher_proxy') {
      setProxyStudentIdInput(st.studentIdNumber);
      setShowQuickRosterSheet(false);
      return;
    }
    if (subTab === 'period_checkin' && isStaffUser) {
      const existing = periodAttendance.find(
        (p) =>
          p.studentId === st.id &&
          p.courseId === selectedCourse.id &&
          p.date === periodDate &&
          p.periodNumber === selectedPeriod
      );
      const current = periodStatuses[st.id] || existing?.status || 'present';
      const next: AttendanceStatus = current === 'present' ? 'late' : current === 'late' ? 'absent' : 'present';
      setPeriodStatuses((prev) => ({ ...prev, [st.id]: next }));
      setRosterToast(
        `${st.firstNameTh}: ${next === 'present' ? 'เข้าเรียน' : next === 'late' ? 'สาย' : 'ขาด'} (คาบ ${selectedPeriod})`
      );
      window.setTimeout(() => setRosterToast(null), 2200);
      return;
    }
    if (isStaffUser) {
      setAttendanceMode('proxy');
      setActiveUserType('student');
      setSelectedStudentId(st.id);
      setSubTab('selfie_mobile');
      setShowIdentitySheet(false);
      setShowQuickRosterSheet(false);
    } else {
      setSubTab('selfie_mobile');
      setShowIdentitySheet(false);
      setShowQuickRosterSheet(false);
    }
  };

  const handlePrimaryFabCheckin = () => {
    setFabMenuOpen(false);
    if (subTab === 'selfie_mobile') {
      setShowIdentitySheet(false);
      setShowGeofenceSheet(false);
      if (capturedPhotoUrl) {
        void handleConfirmCheckin();
      } else {
        handleCaptureSnapshot();
      }
      return;
    }
    if (subTab === 'teacher_proxy') {
      if (matchedProxyStudent) {
        runWithBiometricGuard(() => handleConfirmProxySingleCheckin());
      } else {
        runWithBiometricGuard(() => setShowRapidScanner(true));
      }
      return;
    }
    if (subTab === 'period_checkin') {
      if (isStaffUser) {
        runWithBiometricGuard(() => handleSavePeriodAttendance());
      } else {
        handleStudentSelfPeriodCheckin();
      }
      return;
    }
    setSubTab('selfie_mobile');
  };

  const primaryFabLabel = (() => {
    if (subTab === 'selfie_mobile') {
      if (capturedPhotoUrl) {
        return lang === 'th' ? 'ยืนยันเช็คชื่อ' : 'Confirm';
      }
      return lang === 'th' ? 'ถ่ายเช็คชื่อ' : 'Snap Check-in';
    }
    if (subTab === 'teacher_proxy') {
      if (matchedProxyStudent) {
        return lang === 'th' ? 'เช็คชื่อคนนี้' : 'Confirm';
      }
      return lang === 'th' ? 'สแกน QR รัว' : 'Rapid Scan';
    }
    if (subTab === 'period_checkin') {
      return isStaffUser
        ? lang === 'th'
          ? 'บันทึกเช็คชื่อคาบนี้'
          : 'Save Period'
        : lang === 'th'
          ? 'เช็คชื่อเข้า/ออกคาบ'
          : 'Check Period';
    }
    return lang === 'th' ? 'ไปเช็คชื่อ' : 'Check-in';
  })();

  const hideFloatingToolbar =
    subTab === 'selfie_mobile' ||
    (embeddedMobile &&
      (subTab === 'history' ||
        subTab === 'period_checkin' ||
        subTab === 'daily_report' ||
        subTab === 'leave_request' ||
        subTab === 'corrections')) ||
    showRapidScanner ||
    showPeriodQrModal ||
    showGpsAdminModal ||
    showQuickRosterSheet ||
    showIdentitySheet ||
    showGeofenceSheet ||
    showBiometricUnlockModal ||
    Boolean(checkinSuccessFeedback);

  return (
    <div
      className={`${getModuleTone('mobile_checkin')} ${embeddedMobile ? 'h-full min-h-0 flex flex-col gap-1.5 overflow-hidden w-full max-w-full pb-0' : 'space-y-4 max-w-5xl mx-auto overflow-x-hidden w-full pb-20'}`}
    >
      {/* Top Header (Desktop Only — Mobile merges tabs & actions into 1 compact top bar) */}
      {!embeddedMobile && (
        <div className="space-y-0 border-b border-[var(--color-border)]">
          <div className="pb-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[220px]">
              <div className="w-9 h-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-primary-text)] flex items-center justify-center shrink-0">
                <Smartphone className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap min-w-0">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--color-text-title)] leading-snug break-words">
                    {subTab === 'period_checkin'
                      ? lang === 'th'
                        ? `เช็คชื่อเข้า/ออก${terms.periodUnit}`
                        : `${terms.periodUnit} Check-in / Check-out`
                      : showAttendanceAudienceSwitch
                        ? lang === 'th'
                          ? `เช็คชื่อเข้า/ออก${terms.orgUnit} (${terms.leaderPlural})`
                          : `Staff ${terms.orgUnit} Check-in / Out`
                        : lang === 'th'
                          ? terms.attendanceTitle
                          : terms.attendanceTitle}
                  </h1>
                  <span className="text-xs text-[var(--color-text-muted)] tabular-nums whitespace-nowrap">
                    · {new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {showAttendanceAudienceSwitch && onAttendanceAudienceChange && (
                <AttendanceAudienceSwitch
                  active="staff"
                  lang={lang}
                  onChange={handleAttendanceAudienceChange}
                />
              )}
              <ModuleTourTrigger moduleId="mobile_checkin" lang={lang} />
              {isStaffUser && userPasskey?.protectQuickAttendance && (
                <button
                  type="button"
                  onClick={() => {
                    if (isQuickAttendanceLocked) {
                      void handleBiometricVerify();
                    } else {
                      handleLockQuickAttendanceNow();
                    }
                  }}
                  disabled={biometricBusy}
                  className={`h-9 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition shrink-0 ${
                    isQuickAttendanceLocked
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                      : 'bg-[var(--color-card)] border-[var(--color-border)] text-emerald-700 dark:text-emerald-400 hover:bg-[var(--color-card-subtle)]'
                  }`}
                  title={
                    isQuickAttendanceLocked
                      ? lang === 'th'
                        ? 'แตะเพื่อปลดล็อกด้วย FaceID / TouchID'
                        : 'Unlock with FaceID / TouchID'
                      : lang === 'th'
                        ? 'แตะเพื่อล็อกเช็คชื่อด่วน'
                        : 'Lock quick attendance'
                  }
                >
                  {isQuickAttendanceLocked ? (
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <Fingerprint className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="tabular-nums">
                    {isQuickAttendanceLocked
                      ? lang === 'th'
                        ? 'ล็อก'
                        : 'Locked'
                      : `${biometricUnlockMinutes}${lang === 'th' ? 'น.' : 'm'}`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className="h-9 w-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] flex items-center justify-center transition cursor-pointer"
                title={soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
                aria-label={soundEnabled ? 'ปิดเสียงแจ้งเตือน' : 'เปิดเสียงแจ้งเตือน'}
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[var(--color-primary-text)]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--color-text-muted)]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => runWithBiometricGuard(() => setShowRapidScanner(true))}
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 shadow-2xs"
                title="สแกน QR / บาร์โค้ดต่อเนื่อง (1 วินาที/คน)"
              >
                <ScanLine className="w-3.5 h-3.5" />
                <span>{lang === 'th' ? 'สแกน QR รัว' : 'Rapid Scan'}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 -mb-px">
            <nav
              data-guide-id="mobile-checkin-tabs"
              aria-label="Attendance sub-navigation"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0"
            >
            {[
              { id: 'selfie_mobile', icon: Camera, labelTh: isSchool ? 'เซลฟี่เข้า/ออก รร.' : `เซลฟี่ลงเวลา`, labelEn: 'Selfie Gate', staffOnly: false },
              { id: 'history', icon: Clock, labelTh: 'ประวัติลงเวลา', labelEn: 'History', staffOnly: false },
              {
                id: 'leave_request',
                icon: FileText,
                labelTh: 'ใบลา',
                labelEn: 'Leave',
                badge: scopedLeaveRequests.filter((r) => r.status === 'pending').length,
                staffOnly: false,
              },
              { id: 'teacher_proxy', icon: UserCheck, labelTh: isSchool ? 'เช็คเข้า/ออกโรงเรียนแทน' : `ลงเวลาแทน${terms.member}`, labelEn: isSchool ? 'School Proxy' : 'Proxy Check-in', staffOnly: true },
              { id: 'daily_report', icon: ClipboardCheck, labelTh: 'รายงานรายวัน', labelEn: 'Daily report', staffOnly: true },
              { id: 'period_checkin', icon: Users, labelTh: isSchool ? 'เช็คชื่อเข้า/ออกคาบเรียน' : `เช็คชื่อ${terms.periodUnit}`, labelEn: `${terms.periodUnit} Check-in/Out`, staffOnly: false },
              {
                id: 'corrections',
                icon: FileEdit,
                labelTh: 'แก้เวลา/ยืนยัน',
                labelEn: 'Adjust',
                badge: pendingCorrectionCount,
                staffOnly: false,
              },
            ]
              .filter((tab) => {
                if (hideStaffOverviewTabs && isStaffUser && tab.id === 'daily_report') {
                  return false;
                }
                return tab.id === 'daily_report'
                  ? canViewDailyReport
                  : isStaffUser || !tab.staffOnly;
              })
              .map((tab) => {
                const isActive = subTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-active={isActive}
                    onClick={() => {
                      setSubTab(tab.id as AttendanceSubTab);
                      if (tab.id === 'leave_request') setLeaveFormStep(1);
                    }}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs border-b-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'border-[var(--color-primary)] text-[var(--color-text-title)] font-semibold'
                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] font-medium'
                    }`}
                  >
                    <tab.icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-[var(--color-primary-text)]' : ''}`} />
                    <span>{lang === 'th' ? tab.labelTh : tab.labelEn}</span>
                    {tab.badge ? (
                      <span
                        className={`text-[11px] font-semibold tabular-nums ${
                          isActive ? 'text-[var(--color-primary-text)]' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        ({tab.badge})
                      </span>
                    ) : null}
                  </button>
                );
              })}
          </nav>
          </div>
        </div>
      )}

      {/* Mobile Sub-Navigation & Clean Audience Separation (Embedded Mobile Only) */}
      {embeddedMobile && (
        <div className="shrink-0 flex flex-col gap-1.5">
          {showAttendanceAudienceSwitch && onAttendanceAudienceChange && (
            <div className="flex items-center justify-between gap-2">
              <AttendanceAudienceSwitch
                active={activeAttendanceAudience}
                lang={lang}
                onChange={handleAttendanceAudienceChange}
              />

              {isStaffUser && userPasskey?.protectQuickAttendance && (
                <button
                  type="button"
                  onClick={() => {
                    if (isQuickAttendanceLocked) {
                      void handleBiometricVerify();
                    } else {
                      handleLockQuickAttendanceNow();
                    }
                  }}
                  disabled={biometricBusy}
                  className={`h-8 px-2 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition active:scale-95 shrink-0 shadow-2xs ${
                    isQuickAttendanceLocked
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                      : 'bg-[var(--color-card)] border-[var(--color-border)] text-emerald-700 dark:text-emerald-400'
                  }`}
                  title={
                    isQuickAttendanceLocked
                      ? lang === 'th'
                        ? 'แตะเพื่อปลดล็อกด้วย FaceID / TouchID'
                        : 'Unlock with FaceID / TouchID'
                      : lang === 'th'
                        ? 'แตะเพื่อล็อกเช็คชื่อด่วน'
                        : 'Lock quick attendance'
                  }
                >
                  {isQuickAttendanceLocked ? (
                    <Lock className="w-3 h-3 shrink-0" />
                  ) : (
                    <Fingerprint className="w-3 h-3 shrink-0" />
                  )}
                  <span className="tabular-nums">
                    {isQuickAttendanceLocked
                      ? lang === 'th'
                        ? 'ล็อก'
                        : 'Locked'
                      : `${biometricUnlockMinutes}${lang === 'th' ? 'น.' : 'm'}`}
                  </span>
                </button>
              )}
            </div>
          )}

          {initialSubTab !== 'leave_request' && (() => {
            const visibleMobileTabs = [
              { id: 'selfie_mobile', icon: Camera, labelTh: 'ลงเวลา', labelEn: 'Clock', staffOnly: false },
              { id: 'history', icon: Clock, labelTh: 'ประวัติ', labelEn: 'History', staffOnly: false },
              {
                id: 'leave_request',
                icon: FileText,
                labelTh: 'ใบลา',
                labelEn: 'Leave',
                badge: scopedLeaveRequests.filter((r) => r.status === 'pending').length,
                staffOnly: false,
              },
              { id: 'teacher_proxy', icon: UserCheck, labelTh: isSchool ? 'เข้า/ออก รร.' : 'ลงเวลาแทน', labelEn: isSchool ? 'School' : 'Proxy', staffOnly: true },
              { id: 'period_checkin', icon: Users, labelTh: isSchool ? 'เข้า/ออกคาบ' : terms.periodUnit, labelEn: isSchool ? 'Periods' : 'Sessions', staffOnly: false },
              { id: 'daily_report', icon: ClipboardCheck, labelTh: 'รายงาน', labelEn: 'Daily', staffOnly: true },
              {
                id: 'corrections',
                icon: FileEdit,
                labelTh: 'แก้เวลา',
                labelEn: 'Adjust',
                badge: pendingCorrectionCount,
                staffOnly: false,
              },
            ].filter((tab) => {
              if (
                filterTabsByAudience &&
                showAttendanceAudienceSwitch &&
                isStaffUser &&
                !(
                  activeAttendanceAudience === 'students'
                    ? ['teacher_proxy', 'period_checkin', 'daily_report', 'corrections'].includes(tab.id)
                    : ['selfie_mobile', 'history', 'leave_request', 'corrections'].includes(tab.id)
                )
              ) {
                return false;
              }
              if (hideStaffOverviewTabs && isStaffUser && tab.id === 'daily_report') {
                return false;
              }
              return tab.id === 'daily_report'
                ? canViewDailyReport
                : isStaffUser || !tab.staffOnly;
            });
            const compactEqualFit = visibleMobileTabs.length <= 5;
            return (
              <nav
                data-guide-id="mobile-checkin-tabs"
                aria-label="Attendance sub-navigation"
                className={`w-full min-w-0 p-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] ${
                  compactEqualFit
                    ? 'grid grid-flow-col auto-cols-fr gap-0.5 sm:flex sm:items-center sm:gap-1'
                    : 'flex items-center gap-1 overflow-x-auto no-scrollbar'
                }`}
              >
                {visibleMobileTabs.map((tab) => {
                  const isActive = subTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      data-active={isActive}
                      onClick={() => {
                        setSubTab(tab.id as AttendanceSubTab);
                        if (tab.id === 'leave_request') setLeaveFormStep(1);
                      }}
                      className={`inline-flex items-center justify-center rounded-lg cursor-pointer transition active:scale-[0.97] ${
                        compactEqualFit
                          ? 'min-w-0 flex-col sm:flex-row gap-0.5 sm:gap-1.5 min-h-[42px] sm:min-h-[34px] px-1 sm:px-2.5 py-1 sm:py-0 text-[10.5px] sm:text-xs sm:flex-1 overflow-hidden'
                          : 'flex-1 min-w-fit gap-1.5 min-h-[34px] px-2.5 text-xs whitespace-nowrap'
                      } ${
                        isActive
                          ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] font-bold border border-[var(--color-border)] shadow-2xs'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] font-medium border border-transparent'
                      }`}
                    >
                      <tab.icon className="w-3.5 h-3.5 shrink-0" />
                      <span className={`inline-flex items-center justify-center gap-0.5 min-w-0 max-w-full ${compactEqualFit ? 'leading-tight' : ''}`}>
                        <span className="truncate">{lang === 'th' ? tab.labelTh : tab.labelEn}</span>
                        {tab.badge ? (
                          <span
                            className={`text-[10px] sm:text-[11px] font-bold tabular-nums shrink-0 ${
                              isActive ? 'text-[var(--color-primary-text)]' : 'text-amber-600 dark:text-amber-300'
                            }`}
                          >
                            ({tab.badge})
                          </span>
                        ) : null}
                      </span>
                    </button>
                  );
                })}
              </nav>
            );
          })()}
        </div>
      )}

      {/* Slim Biometric Status / Lock Bar */}
      {isStaffUser &&
        (biometricNotice ||
          biometricError ||
          (isQuickAttendanceLocked &&
            (subTab === 'teacher_proxy' || subTab === 'period_checkin'))) && (
          <div className="shrink-0 space-y-1.5">
            {biometricNotice && (
              <div
                role="status"
                className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{biometricNotice}</span>
              </div>
            )}
            {biometricError && (
              <div
                role="alert"
                className="px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 text-xs font-medium flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{biometricError}</span>
              </div>
            )}

            {isQuickAttendanceLocked &&
              (subTab === 'teacher_proxy' || subTab === 'period_checkin') && (
                <div className="px-3.5 py-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 flex items-center justify-between gap-2.5 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Lock className="w-4 h-4 text-amber-700 dark:text-amber-300 shrink-0" />
                    <span className="font-semibold text-amber-950 dark:text-amber-100 truncate">
                      {lang === 'th' ? 'ล็อกเช็คชื่อด่วนด้วยไบโอเมตริกซ์' : 'Quick Attendance Locked'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={biometricBusy}
                    onClick={handleBiometricVerify}
                    className="min-h-[40px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Fingerprint className="w-4 h-4" />
                    <span>{biometricBusy ? '...' : lang === 'th' ? 'ปลดล็อก' : 'Unlock'}</span>
                  </button>
                </div>
              )}
          </div>
        )}

      {/* Compact Single-Line Context Bar for Staff Proxy Selfie */}
      {embeddedMobile && subTab === 'selfie_mobile' && !isSimpleStaffCheckin && isStaffUser && (
        <div className="shrink-0 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowIdentitySheet(true)}
            className="h-9 flex-1 min-w-0 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] flex items-center gap-1.5 text-left cursor-pointer transition active:scale-[0.98] shadow-2xs"
          >
            <User className="w-3.5 h-3.5 text-[var(--color-primary-text)] shrink-0" />
            <span className="text-[11px] font-semibold text-[var(--color-text-title)] truncate">
              {activePersonName}
            </span>
            <ChevronRight className="w-3 h-3 text-[var(--color-text-muted)] shrink-0 ml-auto" />
          </button>
        </div>
      )}

      {/* TAB 1: SELFIE CHECK-IN/OUT */}
      {subTab === 'selfie_mobile' && (
        <SelfieAttendanceTab
          embeddedMobile={embeddedMobile}
          simpleStaffCheckin={isSimpleStaffCheckin}
          lang={lang}
          checkType={checkType}
          setCheckType={setCheckType}
          normalizedGates={normalizedGates}
          selectedGate={selectedGate}
          setSelectedGateId={setSelectedGateId}
          videoRef={videoRef}
          facingMode={facingMode}
          facingModeRef={facingModeRef}
          capturedPhotoUrl={capturedPhotoUrl}
          setCapturedPhotoUrl={setCapturedPhotoUrl}
          handleRefreshGps={handleRefreshGps}
          isGpsLoading={isGpsLoading}
          isFlashActive={isFlashActive}
          hasSchoolGpsConfigured={hasSchoolGpsConfigured}
          currentGpsDistance={currentGpsDistance}
          isInGeofence={isInGeofence}
          gpsStatusShortLabel={gpsStatusShortLabel}
          cameraNotice={cameraNotice}
          cameraError={cameraError}
          startCamera={startCamera}
          stopCamera={stopCamera}
          handleCaptureSnapshot={handleCaptureSnapshot}
          isCameraActive={isCameraActive}
          isSavingAttendance={isSavingAttendance}
          handleConfirmCheckin={handleConfirmCheckin}
          todayCheckInRecord={activeTodayCheckIn}
          todayCheckOutRecord={activeTodayCheckOut}
          schoolName={_school?.nameTh || _school?.nameEn}
          gpsError={gpsError}
          selfieActionError={selfieActionError}
          isCameraSwitching={isCameraSwitching}
          isCapturing={isCapturing}
          handleToggleFacingMode={handleToggleFacingMode}
          availableCameras={availableCameras}
          activeCameraId={activeCameraId}
          isSelfCheckin={isSelfCheckin}
          activePersonName={activePersonName}
          activePersonRole={activePersonRole}
          activePersonId={activePersonId}
          activePersonDefaultAvatar={activePersonDefaultAvatar}
          activeDepartmentOrRoom={activeDepartmentOrRoom}
          isRestrictedViewer={isRestrictedViewer}
          currentUser={currentUser}
          loggedInUserName={loggedInProfile.userName}
          setAttendanceMode={setAttendanceMode}
          effectiveUserType={effectiveUserType}
          setActiveUserType={setActiveUserType}
          selectedStudentId={selectedStudentId}
          setSelectedStudentId={setSelectedStudentId}
          selectedTeacherId={selectedTeacherId}
          setSelectedTeacherId={setSelectedTeacherId}
          scopedStudents={scopedStudents}
          teachers={teachers}
          isSchoolAdmin={isSchoolAdmin}
          setShowGpsAdminModal={setShowGpsAdminModal}
          selfieFilterId={selfieFilterId}
          setSelfieFilterId={setSelfieFilterId}
          selfieEffectId={selfieEffectId}
          setSelfieEffectId={setSelfieEffectId}
          selfieFrameId={selfieFrameId}
          setSelfieFrameId={setSelfieFrameId}
          placedStickers={placedStickers}
          setPlacedStickers={setPlacedStickers}
          selfieTimerSeconds={selfieTimerSeconds}
          setSelfieTimerSeconds={setSelfieTimerSeconds}
          selfieCountdown={selfieCountdown}
          personalAttendanceRows={personalAttendanceRows}
          onOpenCorrectionFromHistory={(row) => {
            const targetScope =
              row.checkInTime && !row.checkOutTime ? 'gate_checkout' : 'gate_checkin';
            const issueType = !row.checkInTime
              ? 'forgot_checkin'
              : !row.checkOutTime
                ? 'forgot_checkout'
                : row.statusKey === 'late'
                  ? 'late_arrival'
                  : 'time_mismatch';
            setCorrectionPrefill({
              targetScope,
              issueType,
              date: row.date,
              originalTime:
                targetScope === 'gate_checkout'
                  ? row.checkOutTime || ''
                  : row.checkInTime || '',
              requesterId: activeTargetId,
            });
            setSubTab('corrections');
          }}
          onOpenLeaveFromHistory={(row) => {
            setLeaveStartDate(row.date);
            setLeaveEndDate(row.date);
            setLeaveFormStep(1);
            setSubTab('leave_request');
          }}
        />
      )}

      {subTab === 'daily_report' && canViewDailyReport && (
        <DailyAttendanceReportTab
          embeddedMobile={embeddedMobile}
          date={dailyReportDate}
          setDate={setDailyReportDate}
          gateRows={gateDailyReportRows}
          periodSessions={dailyPeriodReportSessions}
          lang={lang}
          holidayLabel={dailyReportHoliday?.isSchoolDayOff
            ? (lang === 'th' ? dailyReportHoliday.nameTh : dailyReportHoliday.nameEn)
            : null}
          onEditGateRecord={handleOpenDailyGateEdit}
          onEditPeriodRecord={handleOpenDailyPeriodEdit}
        />
      )}

      {/* TAB 2: ONLINE LEAVE REQUEST */}
      {subTab === 'leave_request' && (
        <LeaveRequestTab
          embeddedMobile={embeddedMobile}
          activeSchoolId={activeSchoolId}
          currentUser={currentUser}
          students={students}
          teachers={teachers}
          courses={courses}
          fallbackCourse={fallbackCourse}
          ownStudent={ownStudent}
          selectedStudent={selectedStudent}
          selectedTeacher={selectedTeacher}
          isSelfCheckin={isSelfCheckin}
          isRestrictedViewer={isRestrictedViewer}
          isSchoolAdmin={isSchoolAdmin}
          loggedInUserType={loggedInProfile.userType}
          effectiveUserType={effectiveUserType}
          setActiveUserType={setActiveUserType}
          activePersonName={activePersonName}
          activePersonRole={activePersonRole}
          leaveFormStep={leaveFormStep}
          setLeaveFormStep={setLeaveFormStep}
          leaveSuccessNotice={leaveSuccessNotice}
          leaveErrorNotice={leaveErrorNotice}
          handleSubmitLeave={handleSubmitLeave}
          leaveScope={leaveScope}
          setLeaveScope={setLeaveScope}
          leavePeriodNum={leavePeriodNum}
          setLeavePeriodNum={setLeavePeriodNum}
          periodsList={periodsList}
          courseTeacherOptions={courseTeacherOptions}
          leaveTeacherFilter={leaveTeacherFilter}
          setLeaveTeacherFilter={setLeaveTeacherFilter}
          leaveCourseId={leaveCourseId}
          setLeaveCourseId={setLeaveCourseId}
          leaveFilteredCourses={leaveFilteredCourses}
          leaveSubstituteTeacherId={leaveSubstituteTeacherId}
          setLeaveSubstituteTeacherId={setLeaveSubstituteTeacherId}
          leaveCcRoles={leaveCcRoles}
          setLeaveCcRoles={setLeaveCcRoles}
          leaveMissionNumber={leaveMissionNumber}
          setLeaveMissionNumber={setLeaveMissionNumber}
          leaveType={leaveType}
          setLeaveType={setLeaveType}
          leaveStartDate={leaveStartDate}
          setLeaveStartDate={setLeaveStartDate}
          leaveEndDate={leaveEndDate}
          setLeaveEndDate={setLeaveEndDate}
          leaveReason={leaveReason}
          setLeaveReason={setLeaveReason}
          leaveAttachmentUrl={leaveAttachmentUrl}
          setLeaveAttachmentUrl={setLeaveAttachmentUrl}
          scopedLeaveRequests={scopedLeaveRequests}
          onUpdateLeaveStatus={onUpdateLeaveStatus}
        />
      )}

      {/* TAB 1B: DEDICATED PERSONAL ATTENDANCE HISTORY */}
      {subTab === 'history' && (
        <div className={embeddedMobile ? 'flex-1 min-h-0 overflow-y-auto pb-4' : ''}>
          <PersonalTimeCardPanel
            lang={lang}
            personName={activePersonName}
            todayCheckInRecord={activeTodayCheckIn}
            todayCheckOutRecord={activeTodayCheckOut}
            rows={personalAttendanceRows}
            showPairedTimeCards={false}
            showHistoryTable={true}
            historyMaxHeightClass={embeddedMobile ? 'max-h-[calc(100dvh-270px)]' : 'max-h-[460px]'}
            onOpenCorrectionFromHistory={(row) => {
              const targetScope =
                row.checkInTime && !row.checkOutTime ? 'gate_checkout' : 'gate_checkin';
              const issueType = !row.checkInTime
                ? 'forgot_checkin'
                : !row.checkOutTime
                  ? 'forgot_checkout'
                  : row.statusKey === 'late'
                    ? 'late_arrival'
                    : 'time_mismatch';
              setCorrectionPrefill({
                targetScope,
                issueType,
                date: row.date,
                originalTime:
                  targetScope === 'gate_checkout'
                    ? row.checkOutTime || ''
                    : row.checkInTime || '',
                requesterId: activeTargetId,
              });
              setSubTab('corrections');
            }}
            onOpenLeaveFromHistory={(row) => {
              setLeaveStartDate(row.date);
              setLeaveEndDate(row.date);
              setLeaveFormStep(1);
              setSubTab('leave_request');
            }}
          />
        </div>
      )}

      {/* TAB 3: TEACHER PROXY CHECK-IN */}
      {subTab === 'teacher_proxy' && isStaffUser && (
        <TeacherProxyTab
          embeddedMobile={embeddedMobile}
          students={gateRosterStudents}
          proxySavedNotification={proxySavedNotification}
          proxyStudentIdInput={proxyStudentIdInput}
          setProxyStudentIdInput={setProxyStudentIdInput}
          proxyDate={proxyDate}
          setProxyDate={setProxyDate}
          proxyTime={proxyTime}
          setProxyTime={setProxyTime}
          trimmedProxyStudentId={trimmedProxyStudentId}
          matchedProxyStudent={matchedProxyStudent}
          matchingProxyCandidates={matchingProxyCandidates}
          proxyCheckType={proxyCheckType}
          setProxyCheckType={setProxyCheckType}
          proxySingleStatus={proxySingleStatus}
          setProxySingleStatus={setProxySingleStatus}
          runWithBiometricGuard={runWithBiometricGuard}
          handleConfirmProxySingleCheckin={handleConfirmProxySingleCheckin}
          proxyRoomFilter={proxyRoomFilter}
          setProxyRoomFilter={setProxyRoomFilter}
        />
      )}

      {/* TAB 4: PERIOD ATTENDANCE (รายคาบ) */}
      {subTab === 'period_checkin' && (
        <PeriodCheckinTab
          embeddedMobile={embeddedMobile}
          isRestrictedViewer={isRestrictedViewer}
          isStaffUser={isStaffUser}
          isTeacher={effectiveRole === 'teacher'}
          students={students}
          courses={courses}
          fallbackCourse={fallbackCourse}
          courseTeacherOptions={courseTeacherOptions}
          periodTeacherFilter={periodTeacherFilter}
          setPeriodTeacherFilter={setPeriodTeacherFilter}
          periodFilteredCourses={periodFilteredCourses}
          selectedCourse={selectedCourse}
          selectedCourseId={selectedCourseId}
          setSelectedCourseId={setSelectedCourseId}
          selectedPeriod={selectedPeriod}
          setSelectedPeriod={setSelectedPeriod}
          periodsList={periodsList}
          periodDate={periodDate}
          setPeriodDate={setPeriodDate}
          periodStudentIds={periodStudentIds}
          runWithBiometricGuard={runWithBiometricGuard}
          handleSavePeriodAttendance={handleSavePeriodAttendance}
          periodSavedNotification={periodSavedNotification}
          classroomGps={classroomGps}
          roomLatInput={roomLatInput}
          setRoomLatInput={setRoomLatInput}
          roomLngInput={roomLngInput}
          setRoomLngInput={setRoomLngInput}
          roomRadiusInput={roomRadiusInput}
          setRoomRadiusInput={setRoomRadiusInput}
          isLocatingRoom={isLocatingRoom}
          handleDetectRoomGps={handleDetectRoomGps}
          handleSaveManualRoomGps={handleSaveManualRoomGps}
          roomGpsNotice={roomGpsNotice}
          periodCheckinUrl={periodCheckinUrl}
          expectedPeriodCode={expectedPeriodCode}
          setShowPeriodQrModal={setShowPeriodQrModal}
          showPeriodQrModal={showPeriodQrModal}
          handleCopyPeriodLink={handleCopyPeriodLink}
          periodQrCopied={periodQrCopied}
          periodAttendance={periodAttendance}
          scopedPeriodAttendance={visiblePeriodAttendance}
          selectedStudent={selectedStudent}
          periodCheckType={periodCheckType}
          setPeriodCheckType={setPeriodCheckType}
          selectedPeriodTimeActivity={selectedPeriodTimeActivity}
          selectedPeriodMeta={selectedPeriodMeta}
          realGpsCoords={realGpsCoords}
          setRealGpsCoords={setRealGpsCoords}
          isGpsLoading={isGpsLoading}
          setIsGpsLoading={setIsGpsLoading}
          handleStudentSelfPeriodCheckin={handleStudentSelfPeriodCheckin}
          studentPeriodCodeInput={studentPeriodCodeInput}
          setStudentPeriodCodeInput={setStudentPeriodCodeInput}
          studentPeriodCheckinMsg={studentPeriodCheckinMsg}
          studentPeriodCheckinError={studentPeriodCheckinError}
          periodRosterFilter={periodRosterFilter}
          setPeriodRosterFilter={setPeriodRosterFilter}
          periodRosterSearch={periodRosterSearch}
          setPeriodRosterSearch={setPeriodRosterSearch}
          periodRosterRoomFilter={periodRosterRoomFilter}
          setPeriodRosterRoomFilter={setPeriodRosterRoomFilter}
          periodStatuses={periodStatuses}
          handleTeacherProxyPeriodCheckin={handleTeacherProxyPeriodCheckin}
          periodFlexConfig={periodFlexConfig}
          onUpdatePeriodFlexConfig={handleUpdatePeriodFlexConfig}
          periodCustomTimes={periodCustomTimes}
          onSetStudentPeriodCustomTime={handleSetStudentPeriodCustomTime}
          teacherPeriodCheckStatus={teacherPeriodCheckStatus}
          onTeacherPeriodCheck={handleTeacherPeriodCheck}
          onOpenPeriodCorrection={({ targetScope, issueType, originalTime }) => {
            setCorrectionPrefill({
              targetScope,
              issueType,
              courseId: selectedCourse.id,
              periodNumber: selectedPeriod,
              date: periodDate,
              originalTime,
              requesterId: selectedStudent?.id || ownStudent?.id,
            });
            setSubTab('corrections');
          }}
        />
      )}

      {/* TAB 5: HOMEROOM CONFIRMATION & HIERARCHICAL TIME CORRECTIONS */}
      {subTab === 'corrections' && (
        <div className={embeddedMobile ? 'flex-1 min-h-0 overflow-y-auto pr-0.5 pb-4' : ''}>
          <AttendanceCorrectionHub
            schoolId={activeSchoolId}
            currentUser={currentUser}
            currentRole={effectiveRole}
            students={students}
            teachers={teachers}
            courses={courses}
            attendance={attendance}
            periodAttendance={periodAttendance}
            onRecordAttendance={onRecordAttendance}
            onRecordPeriodAttendance={onRecordPeriodAttendance}
            prefillSeed={correctionPrefill}
            onClearPrefill={() => setCorrectionPrefill(null)}
            showHomeroomMissingConfirm={isStaffUser}
            embeddedMobile={embeddedMobile}
          />
        </div>
      )}

      {/* MODALS & SHEETS */}
      <AttendanceModalsAndSheets
        embeddedMobile={embeddedMobile}
        lang={lang}
        activeSchoolId={activeSchoolId}
        currentUser={currentUser}
        school={_school}
        campusGates={campusGates}
        effectiveRole={effectiveRole}
        isSchoolAdmin={isSchoolAdmin}
        isStaffUser={isStaffUser}
        isRestrictedViewer={isRestrictedViewer}
        students={effectiveRole === 'teacher' ? gateRosterStudents : students}
        teachers={teachers}
        scopedStudents={quickRosterStudents}
        subTab={subTab}
        setSubTab={setSubTab}
        setLeaveFormStep={setLeaveFormStep}
        onRecordAttendance={onRecordAttendance}
        checkinSuccessFeedback={checkinSuccessFeedback}
        setCheckinSuccessFeedback={setCheckinSuccessFeedback}
        showRapidScanner={showRapidScanner}
        setShowRapidScanner={setShowRapidScanner}
        showGpsAdminModal={showGpsAdminModal}
        setShowGpsAdminModal={setShowGpsAdminModal}
        onUpdateCampusGates={onUpdateCampusGates}
        onSaveCampusGates={onSaveCampusGates}
        onUpdateSchoolCoordinates={onUpdateSchoolCoordinates}
        setShowQuickRosterSheet={setShowQuickRosterSheet}
        showQuickRosterSheet={showQuickRosterSheet}
        rosterTodayStats={rosterTodayStats}
        rosterToast={rosterToast}
        rosterSheetQuery={rosterSheetQuery}
        setRosterSheetQuery={setRosterSheetQuery}
        rosterGradeOptions={rosterGradeOptions}
        rosterSheetGradeFilter={rosterSheetGradeFilter}
        setRosterSheetGradeFilter={setRosterSheetGradeFilter}
        filteredRosterStudents={filteredRosterStudents}
        todayAttendanceByStudent={todayAttendanceByStudent}
        handleQuickRosterCheckin={handleQuickRosterCheckin}
        handleSelectRosterStudentForCurrentTab={handleSelectRosterStudentForCurrentTab}
        showIdentitySheet={showIdentitySheet}
        setShowIdentitySheet={setShowIdentitySheet}
        activePersonName={activePersonName}
        activePersonRole={activePersonRole}
        activePersonId={activePersonId}
        activePersonDefaultAvatar={activePersonDefaultAvatar}
        isSelfCheckin={isSelfCheckin}
        setAttendanceMode={setAttendanceMode}
        effectiveUserType={effectiveUserType}
        setActiveUserType={setActiveUserType}
        selectedStudentId={selectedStudentId}
        setSelectedStudentId={setSelectedStudentId}
        selectedTeacherId={selectedTeacherId}
        setSelectedTeacherId={setSelectedTeacherId}
        showGeofenceSheet={showGeofenceSheet}
        setShowGeofenceSheet={setShowGeofenceSheet}
        normalizedGates={normalizedGates}
        selectedGate={selectedGate}
        setSelectedGateId={setSelectedGateId}
        gpsStatusShortLabel={gpsStatusShortLabel}
        handleRefreshGps={handleRefreshGps}
        isGpsLoading={isGpsLoading}
        gpsError={gpsError}
        showBiometricUnlockModal={showBiometricUnlockModal}
        userPasskey={userPasskey}
        biometricError={biometricError}
        biometricBusy={biometricBusy}
        handleBiometricVerify={handleBiometricVerify}
        handleCancelBiometricModal={handleCancelBiometricModal}
      />
    </div>
  );
};
