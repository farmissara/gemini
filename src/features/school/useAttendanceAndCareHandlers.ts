import { useCallback } from 'react';
import type React from 'react';
import type {
  AttendanceCheckType,
  AttendanceRecord,
  AttendanceStatus,
  AttendanceUserType,
  AuthUser,
  BehaviorRecord,
  CampusGateGeofence,
  Course,
  ExamRemediationLog,
  ExamRemediationType,
  GradeRecord,
  HomeworkSubmission,
  InfirmaryVisit,
  LeaveRequest,
  LeaveStatus,
  ParentPickupPass,
  PeriodAttendanceRecord,
  PickupPassType,
  PlayerScore,
  School,
  SchoolFeatureFlags,
  SdqAssessment,
  Student,
  SystemConfig,
  Teacher,
  TimetableSlot,
} from '../../types';
import { getLocalDateString } from '../../lib/date';
import { appendAuditLog } from '../../lib/auditLog';
import { enqueueOfflineAction, isOnlineNow, type OfflineQueueItem } from '../../lib/offlineSync';
import { sendEduVerseNotification } from '../../lib/pushNotifications';
import { sendPrivateParentNotification } from '../../lib/parentNotifications';
import { emitAppToast } from '../../components/common/ToastProvider';
import {
  applyAttendanceStreakGoldenBonus,
  computeStudentPresentStreak,
  normalizeFarmState,
  type SchoolFarmState,
} from '../../lib/schoolFarmEngine';
import { loadSchoolFarmState, saveSchoolFarmState } from '../../lib/campusDataStore';
import { isValidCoordinatePair, sanitizeSchoolCampusGates } from '../../lib/schoolGps';
import { getSchoolFeatureFlags } from '../../lib/schoolFeatureFlags';
import { normalizeSelfieRetentionMinutes } from '../../lib/selfieCleanupLogic';
import {
  detectConsecutiveAbsentStudents,
  hasApprovedLeaveForDate,
  normalizeAttendanceAlertPolicy,
  selectNotifiableAbsentStudents,
} from '../../lib/attendanceAlertsLogic';
import { cleanupDueAttendanceSelfiesOnServer } from '../../services/supabase/selfieCleanupClient';
import {
  dispatchExamEligibilityAlertsOnServer,
  dispatchRecordedAbsenceAlertsOnServer,
  notifyStudentSelfCheckoutOnServer,
  runAbsenceAlertSweepOnServer,
  runSafeCheckoutSweepOnServer,
  type AbsenceAlertSweepClientResult,
  type SafeCheckoutSweepClientResult,
} from '../../services/supabase/absenceAlertClient';
import {
  cancelPickupPassOnServer,
  createPickupPassOnServer,
  createRemediationLogOnServer,
  dispatchAcademicRiskAlertsOnServer,
  runHomeroomDigestOnServer,
  verifyPickupPassOnServer,
  type HomeroomDigestClientResult,
} from '../../services/supabase/schoolCareClient';
import { evaluateSchoolExamEligibilityWarnings } from '../../lib/examEligibility';
import { evaluateSchoolAcademicRiskWarnings } from '../../lib/academicRiskWarning';
import { saveSchoolStudentRecord } from '../../lib/studentRecordsPersistence';
import {
  formatAttendanceSyncErrorMessage,
  getSupabaseClient,
  isNetworkAttendanceSyncError,
  isNonRetryableAttendanceSyncError,
  removeAttendanceSelfiePhoto,
  saveLeaveRequestToDb,
  savePeriodAttendanceBatchToDb,
  saveQueuedAttendanceToDb,
  saveSchoolCampusGates,
  saveSchoolGpsCoordinates,
  updateLeaveRequestStatusInDb,
  uploadSchoolAttachment,
} from '../../lib/supabase';
import {
  writeCampusGatesCache,
  writePeriodAttendanceCache,
} from '../../services/storage/localStorageService';
import { attendanceRecordSchema, validateWithSchema } from '../../lib/formValidation';

export interface CoreSyncSnapshotLike {
  attendance: AttendanceRecord[];
}

export interface UseAttendanceAndCareHandlersParams {
  activeSchool: School;
  setActiveSchool: React.Dispatch<React.SetStateAction<School>>;
  setSchools: React.Dispatch<React.SetStateAction<School[]>>;
  setSystemConfig: React.Dispatch<React.SetStateAction<SystemConfig>>;
  currentUser: AuthUser | null;
  featureFlagsBySchool: Record<string, SchoolFeatureFlags>;
  attendance: AttendanceRecord[];
  setAttendance: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  periodAttendance?: PeriodAttendanceRecord[];
  setPeriodAttendance: React.Dispatch<React.SetStateAction<PeriodAttendanceRecord[]>>;
  timetableSlots?: TimetableSlot[];
  leaveRequests: LeaveRequest[];
  setLeaveRequests: React.Dispatch<React.SetStateAction<LeaveRequest[]>>;
  setCampusGates: React.Dispatch<React.SetStateAction<CampusGateGeofence[]>>;
  setBehaviorRecords: React.Dispatch<React.SetStateAction<BehaviorRecord[]>>;
  setSdqAssessments: React.Dispatch<React.SetStateAction<SdqAssessment[]>>;
  infirmaryVisits?: InfirmaryVisit[];
  setInfirmaryVisits: React.Dispatch<React.SetStateAction<InfirmaryVisit[]>>;
  pickupPasses?: ParentPickupPass[];
  setPickupPasses?: React.Dispatch<React.SetStateAction<ParentPickupPass[]>>;
  remediationLogs?: ExamRemediationLog[];
  setRemediationLogs?: React.Dispatch<React.SetStateAction<ExamRemediationLog[]>>;
  assignments?: import('../../types').Assignment[];
  homeworkSubmissions?: HomeworkSubmission[];
  grades?: GradeRecord[];
  playerScores: PlayerScore[];
  setPlayerScores: React.Dispatch<React.SetStateAction<PlayerScore[]>>;
  students: Student[];
  courses: Course[];
  activeSchoolStudents: Student[];
  activeSchoolTeachers: Teacher[];
  skipNextOfflineRowSyncRef: React.MutableRefObject<boolean>;
  lastSyncedRowsBySchoolRef: React.MutableRefObject<Map<string, any>>;
  setDataSyncError: React.Dispatch<React.SetStateAction<string | null>>;
  setDataSyncWarnings: React.Dispatch<React.SetStateAction<string[]>>;
}

function getIsoWeekBucket(dateStr: string): string {
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return dateStr.slice(0, 7);
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function useAttendanceAndCareHandlers(params: UseAttendanceAndCareHandlersParams) {
  const {
    activeSchool,
    setActiveSchool,
    setSchools,
    setSystemConfig,
    currentUser,
    featureFlagsBySchool,
    attendance,
    setAttendance,
    periodAttendance = [],
    setPeriodAttendance,
    timetableSlots = [],
    leaveRequests,
    setLeaveRequests,
    setCampusGates,
    setBehaviorRecords,
    setSdqAssessments,
    setInfirmaryVisits,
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
  } = params;

  const handleCleanupDueSelfies = useCallback(async (options?: {
    silent?: boolean;
    retentionMinutes?: number;
  }) => {
    const targetSchoolId = activeSchool.id;
    if (!targetSchoolId) {
      return {
        deletedPhotosCount: 0,
        clearedRecordsCount: 0,
        matchedByCheckoutCount: 0,
        matchedPreviousDaysCount: 0,
      };
    }

    const schoolFlags = featureFlagsBySchool[targetSchoolId] || getSchoolFeatureFlags(targetSchoolId, activeSchool.schoolTier || 'level_1');
    const retentionMinutes =
      options?.retentionMinutes !== undefined
        ? normalizeSelfieRetentionMinutes(options.retentionMinutes)
        : normalizeSelfieRetentionMinutes(schoolFlags.selfieRetentionAfterCheckoutMinutes);

    const serverResult = await cleanupDueAttendanceSelfiesOnServer({
      schoolId: targetSchoolId,
      retentionMinutes,
      includePreviousDays: true,
    });
    const clearedIds = serverResult.deletedRecordIds;

    if (clearedIds.length > 0) {
      const clearedIdSet = new Set(clearedIds);
      setAttendance((prev) =>
        prev.map((record) =>
          clearedIdSet.has(record.id)
            ? { ...record, photoUrl: undefined, photoStoragePath: undefined }
            : record,
        ),
      );

      const previousSnapshot = lastSyncedRowsBySchoolRef.current.get(targetSchoolId);
      if (previousSnapshot) {
        lastSyncedRowsBySchoolRef.current.set(targetSchoolId, {
          ...previousSnapshot,
          attendance: previousSnapshot.attendance.map((record: AttendanceRecord) =>
            clearedIdSet.has(record.id)
              ? { ...record, photoUrl: undefined, photoStoragePath: undefined }
              : record,
          ),
        });
      }
    }

    if (!options?.silent && currentUser && serverResult.clearedRecordsCount > 0) {
      appendAuditLog(targetSchoolId, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'selfie_photo_cleanup',
        targetLabel: `${serverResult.clearedRecordsCount} รายการ`,
        details: `ลบรูปเซลฟี่ที่ครบกำหนดแล้ว ${serverResult.deletedPhotosCount} ไฟล์ (${serverResult.clearedRecordsCount} รายการ · หลังเช็คเอาท์ ${retentionMinutes} นาที) โดยคงประวัติเวลาเช็คชื่อไว้ครบถ้วน`,
      });
    }

    return {
      deletedPhotosCount: serverResult.deletedPhotosCount,
      clearedRecordsCount: serverResult.clearedRecordsCount,
      matchedByCheckoutCount: serverResult.matchedByCheckoutCount,
      matchedPreviousDaysCount: serverResult.matchedPreviousDaysCount,
    };
  }, [activeSchool.id, activeSchool.schoolTier, currentUser, featureFlagsBySchool, lastSyncedRowsBySchoolRef, setAttendance]);

  const handleRunAbsenceAlertSweep = useCallback(async (options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    targetStudentIds?: string[];
  }): Promise<AbsenceAlertSweepClientResult> => {
    if (!activeSchool.id) {
      throw new Error('กรุณาเลือกโรงเรียนก่อนตรวจสอบการเช็คชื่อ');
    }
    const res = await runAbsenceAlertSweepOnServer({
      schoolId: activeSchool.id,
      dryRun: options?.dryRun,
      notifyParents: options?.notifyParents,
      notifyStaff: options?.notifyStaff,
      targetStudentIds: options?.targetStudentIds,
    });
    if (!res.dryRun && currentUser && (res.parentNotificationsStored > 0 || res.staffNotified)) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'absence_alert_sweep',
        targetLabel: res.dateStr,
        details: `ตรวจสอบนักเรียนยังไม่สแกนเข้าเรียน ${res.missingStudentsCount} คน • ส่งแจ้งผู้ปกครอง ${res.parentNotificationsStored} รายการ`,
      });
    }
    return res;
  }, [activeSchool.id, currentUser]);

  const handleRunSafeCheckoutSweep = useCallback(async (options?: {
    dryRun?: boolean;
    notifyParents?: boolean;
    notifyStaff?: boolean;
    targetStudentIds?: string[];
  }): Promise<SafeCheckoutSweepClientResult> => {
    if (!activeSchool.id) {
      throw new Error('กรุณาเลือกโรงเรียนก่อนตรวจสอบการเช็คเอาท์ช่วงเลิกเรียน');
    }
    const res = await runSafeCheckoutSweepOnServer({
      schoolId: activeSchool.id,
      dryRun: options?.dryRun,
      notifyParents: options?.notifyParents,
      notifyStaff: options?.notifyStaff,
      targetStudentIds: options?.targetStudentIds,
    });
    if (!res.dryRun && currentUser && (res.parentNotificationsStored > 0 || res.staffNotified)) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'safe_checkout_sweep',
        targetLabel: res.dateStr,
        details: `ตรวจสอบ Safe Checkout ช่วงเลิกเรียน พบยังไม่เช็คเอาท์ ${res.missingCheckoutCount} คน (อยู่ห้องพยาบาล ${res.infirmaryRestingCount} คน) • แจ้งผู้ปกครอง ${res.parentNotificationsStored} รายการ`,
      });
    }
    return res;
  }, [activeSchool.id, currentUser]);

  const dispatchExamEligibilityEarlyWarnings = useCallback((options: {
    targetStudentIds: string[];
    targetCourseId?: string;
    nextPeriodAttendance: PeriodAttendanceRecord[];
    nextLeaveRequests: LeaveRequest[];
    warningThresholdPercent: number;
    dateStr?: string;
  }) => {
    if (!activeSchool.id || options.targetStudentIds.length === 0) return;
    const poolStudents = activeSchoolStudents.length > 0 ? activeSchoolStudents : students;
    const targetIdSet = new Set(options.targetStudentIds);
    const affectedStudents = poolStudents.filter(
      (s) => targetIdSet.has(s.id) || (s.studentIdNumber ? targetIdSet.has(s.studentIdNumber) : false),
    );
    if (affectedStudents.length === 0) return;

    const targetCourses = options.targetCourseId
      ? courses.filter((c) => c.id === options.targetCourseId || c.code === options.targetCourseId)
      : courses;
    if (targetCourses.length === 0) return;

    const warnings = evaluateSchoolExamEligibilityWarnings({
      students: affectedStudents,
      courses: targetCourses,
      timetableSlots,
      attendance,
      periodAttendance: options.nextPeriodAttendance,
      leaveRequests: options.nextLeaveRequests,
      remediationLogs: params.remediationLogs || [],
      teachers: activeSchoolTeachers,
      warningThresholdPercent: options.warningThresholdPercent,
    });
    if (warnings.length === 0) return;

    const dateRef = options.dateStr || getLocalDateString();
    const weekBucket = getIsoWeekBucket(dateRef);

    const parentItems: Array<{
      studentId: string;
      eventId: string;
      date?: string;
      title: string;
      body: string;
    }> = [];

    for (const item of warnings) {
      const fullName = `${item.student.firstNameTh} ${item.student.lastNameTh}`.trim() || item.student.studentIdNumber;
      const isCritical = item.eligibility.riskTier === 'critical';
      const title = isCritical
        ? `🚨 เตือนด่วนสิทธิ์สอบ (เสี่ยง มส.): ${fullName}`
        : `⚠️ เตือนล่วงหน้าเวลาเรียนใกล้เกณฑ์: ${fullName}`;
      const body =
        `${fullName} (${item.student.gradeLevel}/${item.student.room}) วิชา ${item.course.code} ${item.course.titleTh} ` +
        `เวลาเรียนปัจจุบัน ${item.eligibility.attendancePercent}% (${item.eligibility.attendedHours}/${item.eligibility.totalScheduledHours} ชม.) ` +
        `• ขาด ${item.eligibility.absentPeriodsCount} คาบ / ลา ${item.eligibility.approvedLeavePeriodsCount} คาบ ` +
        `• เหลือสิทธิ์ขาด/ลาอีก ${item.eligibility.maxAbsentHoursRemaining} ชม. ก่อนต่ำกว่า 80%` +
        (item.homeroomTeacherNames.length > 0 ? ` • ครูประจำชั้น: ${item.homeroomTeacherNames.join(', ')}` : '');

      const teacherRecipients = Array.from(new Set([...item.subjectTeacherIds, ...item.homeroomTeacherIds])).filter(Boolean);

      void sendEduVerseNotification({
        title,
        body,
        category: 'attendance',
        priority: 'urgent',
        tag: `exam-risk:${item.course.id}:${item.student.id}:${item.eligibility.riskTier}:${weekBucket}`,
        dedupeByTag: true,
        schoolId: activeSchool.id,
        targetUserIds: teacherRecipients.length > 0 ? teacherRecipients : undefined,
        targetStudentIds: [item.student.id],
        targetRoles: ['teacher', 'admin', 'super_admin'],
        dispatchRemotePush: true,
        excludeSelf: false,
      }).catch(() => {});

      parentItems.push({
        studentId: item.student.id,
        eventId: `exam-risk:${item.course.id}:${item.eligibility.riskTier}:${weekBucket}`,
        date: dateRef,
        title,
        body,
      });
    }

    if (parentItems.length > 0) {
      const criticalCount = warnings.filter((w) => w.eligibility.riskTier === 'critical').length;
      const warningCount = warnings.filter((w) => w.eligibility.riskTier === 'warning').length;
      void dispatchExamEligibilityAlertsOnServer({
        schoolId: activeSchool.id,
        parentItems,
        staffSummary: {
          categoryKey: `exam_eligibility:${dateRef}:${weekBucket}`,
          dedupeDaily: true,
          title: criticalCount > 0
            ? `🚨 แจ้งเตือนเสี่ยง มส. (${criticalCount} รายการ) / เฝ้าระวัง (${warningCount} รายการ)`
            : `⚠️ แจ้งเตือนเวลาเรียนใกล้ถึงเกณฑ์สิทธิ์สอบ (${warningCount} รายการ)`,
          body: warnings
            .slice(0, 4)
            .map((w) => `${w.student.firstNameTh} ${w.student.lastNameTh} (${w.course.code}: ${w.eligibility.attendancePercent}%)`)
            .join(', '),
        },
      }).catch(() => {});
    }
  }, [activeSchool.id, activeSchoolStudents, activeSchoolTeachers, attendance, courses, params.remediationLogs, students, timetableSlots]);

  const handleCreatePickupPass = useCallback(async (payload: {
    studentId: string;
    pickupType: PickupPassType;
    delegateName: string;
    delegateRelation: string;
    delegatePhone: string;
    reason?: string;
    pickupDate?: string;
  }): Promise<ParentPickupPass> => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const created = await createPickupPassOnServer({ schoolId: activeSchool.id, ...payload });
    params.setPickupPasses?.((prev) => [created, ...prev.filter((p) => p.id !== created.id)]);
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'pickup_pass_created',
        targetLabel: created.studentName,
        details: `ออกบัตรรับตัว (${created.passCode}) ผู้มารับ: ${created.delegateName}`,
      });
    }
    return created;
  }, [activeSchool.id, currentUser, params]);

  const handleVerifyPickupPass = useCallback(async (payload: {
    passId?: string;
    scanCode?: string;
    location?: 'gate' | 'infirmary' | 'homeroom';
    recordCheckout?: boolean;
    note?: string;
  }) => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const result = await verifyPickupPassOnServer({ schoolId: activeSchool.id, ...payload });
    params.setPickupPasses?.((prev) =>
      prev.map((p) => (p.id === result.pass.id ? result.pass : p)),
    );
    if (result.pass.verifiedLocation === 'infirmary' || result.pass.pickupType === 'infirmary_pickup') {
      const todayStr = getLocalDateString();
      setInfirmaryVisits((prev) =>
        prev.map((v) =>
          v.studentId === result.pass.studentId &&
          v.visitDate === todayStr &&
          (v.status === 'resting' || v.status === 'hospital')
            ? { ...v, status: 'sent_home' }
            : v,
        ),
      );
    }
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'pickup_pass_verified',
        targetLabel: result.pass.studentName,
        details: `ยืนยันส่งมอบตัว (${result.pass.passCode}) ให้ ${result.pass.delegateName}`,
      });
    }
    return result;
  }, [activeSchool.id, currentUser, params, setInfirmaryVisits]);

  const handleCancelPickupPass = useCallback(async (passId: string): Promise<ParentPickupPass> => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const updated = await cancelPickupPassOnServer({ schoolId: activeSchool.id, passId });
    params.setPickupPasses?.((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    return updated;
  }, [activeSchool.id, params]);

  const handleCreateRemediationLog = useCallback(async (payload: {
    studentId: string;
    courseId: string;
    courseCode?: string;
    courseTitleTh?: string;
    remediationType: ExamRemediationType;
    creditedHours: number;
    activityTitle: string;
    notes?: string;
    completedDate?: string;
  }): Promise<ExamRemediationLog> => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const created = await createRemediationLogOnServer({ schoolId: activeSchool.id, ...payload });
    params.setRemediationLogs?.((prev) => [created, ...prev.filter((r) => r.id !== created.id)]);
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'ms_remediation_logged',
        targetLabel: `${created.courseCode || created.courseId} (${created.studentId})`,
        details: `บันทึกชดเชยเวลาเรียนแก้ มส. +${created.creditedHours} ชม.: ${created.activityTitle}`,
      });
    }
    return created;
  }, [activeSchool.id, currentUser, params]);

  const handleDispatchAcademicRiskAlerts = useCallback(async () => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const flags = featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1');
    const policy = normalizeAttendanceAlertPolicy(flags);
    if (!policy.academicRiskWarningEnabled) {
      throw new Error('ผู้ดูแลระบบโรงเรียนปิดการใช้งานระบบเฝ้าระวังเสี่ยงติด ร อยู่');
    }
    const todayStr = getLocalDateString();
    const poolStudents = activeSchoolStudents.length > 0 ? activeSchoolStudents : students;
    const warnings = evaluateSchoolAcademicRiskWarnings({
      students: poolStudents,
      courses,
      assignments: params.assignments || [],
      homeworkSubmissions: params.homeworkSubmissions || [],
      grades: params.grades || [],
      teachers: activeSchoolTeachers,
      timetableSlots,
      todayDateStr: todayStr,
      missingAssignmentsThreshold: policy.academicRiskMissingAssignmentsThreshold,
      minScorePercent: policy.academicRiskMinScorePercent,
    });

    if (warnings.length === 0) {
      return { storedCount: 0, pushDelivered: 0, emailSent: 0, staffNotified: false, warningsCount: 0 };
    }

    const weekBucket = getIsoWeekBucket(todayStr);
    const parentItems = warnings.slice(0, 80).map((item) => {
      const fullName = `${item.student.firstNameTh} ${item.student.lastNameTh}`.trim() || item.student.studentIdNumber;
      const title = item.risk.riskTier === 'critical'
        ? `🚨 เตือนเสี่ยงติด ร / งานค้างวิกฤต: ${fullName}`
        : `⚠️ เฝ้าระวังงานค้างและคะแนนเก็บ: ${fullName}`;
      const body = `วิชา ${item.course.code} ${item.course.titleTh} • ${item.risk.reasonsTh.join(' • ')}`;
      return {
        studentId: item.student.id,
        eventId: `acad-risk:${item.course.id}:${item.risk.riskTier}:${weekBucket}`,
        date: todayStr,
        title,
        body,
      };
    });

    for (const item of warnings.slice(0, 40)) {
      const fullName = `${item.student.firstNameTh} ${item.student.lastNameTh}`.trim() || item.student.studentIdNumber;
      const recipients = Array.from(new Set([...item.subjectTeacherIds, ...item.homeroomTeacherIds])).filter(Boolean);
      void sendEduVerseNotification({
        title: item.risk.riskTier === 'critical' ? `🚨 เตือนเสี่ยงติด ร: ${fullName}` : `⚠️ เฝ้าระวังงานค้าง: ${fullName}`,
        body: `วิชา ${item.course.code} ${item.course.titleTh} • ${item.risk.reasonsTh.join(' • ')}`,
        category: 'homework',
        priority: 'urgent',
        tag: `acad-risk:${item.course.id}:${item.student.id}:${weekBucket}`,
        dedupeByTag: true,
        schoolId: activeSchool.id,
        targetUserIds: recipients.length > 0 ? recipients : undefined,
        targetStudentIds: [item.student.id],
        targetRoles: ['teacher', 'admin', 'super_admin'],
        dispatchRemotePush: true,
        excludeSelf: false,
      }).catch(() => {});
    }

    const res = await dispatchAcademicRiskAlertsOnServer({
      schoolId: activeSchool.id,
      parentItems,
      staffSummary: {
        categoryKey: `academic_risk:${todayStr}`,
        dedupeDaily: false,
        title: `📚 แจ้งเตือนเสี่ยงติด ร / งานค้างส่ง (${warnings.length} รายการ)`,
        body: warnings
          .slice(0, 4)
          .map((w) => `${w.student.firstNameTh} ${w.student.lastNameTh} (${w.course.code})`)
          .join(', '),
      },
    });
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'academic_risk_alert',
        targetLabel: todayStr,
        details: `แจ้งเตือนเสี่ยงติด ร / งานค้าง ${warnings.length} รายการ • ผู้ปกครอง ${res.storedCount} รายการ`,
      });
    }
    return { ...res, warningsCount: warnings.length };
  }, [activeSchool.id, activeSchool.schoolTier, activeSchoolStudents, activeSchoolTeachers, courses, currentUser, featureFlagsBySchool, params.assignments, params.grades, params.homeworkSubmissions, students, timetableSlots]);

  const handleRunHomeroomDigest = useCallback(async (options?: {
    dryRun?: boolean;
    dedupeDaily?: boolean;
    targetRoomKey?: string;
  }): Promise<HomeroomDigestClientResult> => {
    if (!activeSchool.id) throw new Error('ไม่พบรหัสโรงเรียน');
    const res = await runHomeroomDigestOnServer({ schoolId: activeSchool.id, ...options });
    if (!res.dryRun && currentUser && res.digestsSent > 0) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'homeroom_digest_sent',
        targetLabel: res.dateStr,
        details: `ส่งสรุปประจำวันครูประจำชั้น ${res.digestsSent} ห้องเรียน (Push ${res.pushDelivered})`,
      });
    }
    return res;
  }, [activeSchool.id, currentUser]);

  const handleRegisterSubmittedLeaveRequest = useCallback((req: LeaveRequest) => {
    setLeaveRequests((prev) => [req, ...prev.filter((item) => item.id !== req.id)]);
  }, [setLeaveRequests]);

  const handleRecordAttendance = async (
    studentId: string,
    status: AttendanceStatus,
    remarks: string,
    method?: AttendanceRecord['checkinMethod'],
    extra?: {
      recordType?: AttendanceCheckType;
      photoUrl?: string;
      location?: AttendanceRecord['location'];
      userType?: AttendanceUserType;
      teacherId?: string;
      userName?: string;
      userRole?: string;
      userAvatar?: string;
      userDepartmentOrRoom?: string;
      date?: string;
      time?: string;
      recordId?: string;
      photoStoragePath?: string;
      recordedBy?: string;
      recordedByRole?: string;
      confirmedByHomeroom?: boolean;
      confirmedByTeacherName?: string;
      correctionRequestId?: string;
      skipRemoteSync?: boolean;
    },
  ): Promise<boolean> => {
    const attendanceValidation = validateWithSchema(attendanceRecordSchema, {
      studentId,
      status,
      remarks: remarks || '',
    });
    if (!attendanceValidation.success) {
      emitAppToast({
        tone: 'error',
        message: attendanceValidation.firstError || 'ข้อมูลการเช็คชื่อไม่ถูกต้อง',
      });
      return false;
    }
    const safeRemarks = attendanceValidation.data?.remarks ?? remarks;
    const todayStr = extra?.date || getLocalDateString();
    const nowTime = extra?.time
      ? (extra.time.length === 5 ? `${extra.time}:00` : extra.time)
      : new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const attendanceRecordId = extra?.recordId || `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    skipNextOfflineRowSyncRef.current = ['super_admin', 'admin', 'teacher'].includes(currentUser?.role || '');

    let rolledBackCheckInSnapshot: { id: string; checkOutTime?: string } | null = null;
    setAttendance((prev) => {
      const isCheckOut = extra?.recordType === 'check_out';
      const isCurrentUser = currentUser && (currentUser.id === studentId || currentUser.studentRecordId === studentId);
      const st = activeSchoolStudents.find((s) => s.id === studentId);
      const tc = activeSchoolTeachers.find((t) => t.id === studentId || t.id === extra?.teacherId);

      const resolvedUserType: AttendanceUserType = extra?.userType || (tc || (isCurrentUser && currentUser?.role !== 'student') ? 'teacher' : 'student');
      const resolvedName = extra?.userName || (isCurrentUser ? currentUser.fullNameTh : (st ? `${st.firstNameTh} ${st.lastNameTh}` : (tc ? tc.fullNameTh : 'ผู้ใช้งาน')));
      const resolvedRole = extra?.userRole || (isCurrentUser
        ? (currentUser.role === 'super_admin' ? 'ผู้ดูแลระบบสูงสุด (Super Admin)' : currentUser.role === 'admin' ? 'ผู้บริหาร/ผู้ดูแลระบบ (Admin)' : currentUser.role === 'teacher' ? (currentUser.academicStanding || 'ครูผู้สอน') : `นักเรียน (${currentUser.gradeLevel || 'ม.4'})`)
        : (st ? `นักเรียน (${st.gradeLevel})` : (tc ? tc.academicStanding : 'ครู/บุคลากร')));
      const resolvedAvatar = extra?.userAvatar || (isCurrentUser ? currentUser.avatarUrl : (st ? st.avatarUrl : (tc ? tc.avatarUrl : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200')));
      const resolvedDeptOrRoom = extra?.userDepartmentOrRoom || (isCurrentUser ? (currentUser.department || currentUser.room || '') : (st ? st.room : (tc ? tc.department : '')));

      const newRecord: AttendanceRecord = {
        id: attendanceRecordId,
        schoolId: activeSchool.id,
        studentId,
        teacherId: extra?.teacherId || (resolvedUserType === 'teacher' ? studentId : undefined),
        userType: resolvedUserType,
        userName: resolvedName,
        userRole: resolvedRole,
        userAvatar: resolvedAvatar,
        userDepartmentOrRoom: resolvedDeptOrRoom,
        recordType: extra?.recordType || 'check_in',
        date: todayStr,
        time: nowTime,
        status,
        remarks: safeRemarks,
        checkinMethod: method || (extra?.photoUrl ? 'selfie_geofence' : 'qr_scanner'),
        photoUrl: extra?.photoUrl,
        photoStoragePath: extra?.photoStoragePath,
        location: extra?.location,
        recordedBy: extra?.recordedBy,
        recordedByRole: extra?.recordedByRole,
        confirmedByHomeroom: extra?.confirmedByHomeroom,
        confirmedByTeacherName: extra?.confirmedByTeacherName,
        correctionRequestId: extra?.correctionRequestId,
      };

      if (isCheckOut) {
        const checkInIdx = prev.findIndex((a) => a.studentId === studentId && a.date === todayStr && a.recordType !== 'check_out');
        if (checkInIdx >= 0) {
          rolledBackCheckInSnapshot = {
            id: prev[checkInIdx].id,
            checkOutTime: prev[checkInIdx].checkOutTime,
          };
          const updated = [...prev];
          updated[checkInIdx] = { ...updated[checkInIdx], checkOutTime: nowTime };
          return [newRecord, ...updated];
        }
      }

      return [newRecord, ...prev];
    });

    const isCheckOut = extra?.recordType === 'check_out';
    const st = activeSchoolStudents.find((s) => s.id === studentId);
    const tc = activeSchoolTeachers.find((t) => t.id === studentId || t.id === extra?.teacherId);
    const personName = extra?.userName || (st ? `${st.firstNameTh} ${st.lastNameTh}` : (tc ? tc.fullNameTh : 'นักเรียน/บุคลากร'));
    const queuedRecord = {
      id: attendanceRecordId,
      schoolId: activeSchool.id,
      studentId,
      date: todayStr,
      time: nowTime,
      status,
      checkinMethod: method || (extra?.photoUrl ? 'selfie_geofence' : 'qr_scanner'),
      remarks: safeRemarks,
      recordType: extra?.recordType || 'check_in',
      userName: personName,
      photoUrl: extra?.photoStoragePath || undefined,
    };

    const supabaseClient = getSupabaseClient();
    if (supabaseClient && !extra?.skipRemoteSync) {
      if (!isOnlineNow()) {
        enqueueOfflineAction({
          actionType: 'attendance',
          userId: currentUser?.id || '',
          schoolId: activeSchool.id,
          description: `เช็คชื่อรอซิงค์: ${personName}`,
          payload: {
            studentId,
            status,
            remarks: safeRemarks,
            method: queuedRecord.checkinMethod,
            extra: { ...extra, date: todayStr, recordId: attendanceRecordId, userName: personName },
          },
        });
      } else {
        try {
          await saveQueuedAttendanceToDb(queuedRecord);
        } catch (error: unknown) {
          const online = isOnlineNow();
          if (isNetworkAttendanceSyncError(error, online)) {
            enqueueOfflineAction({
              actionType: 'attendance',
              userId: currentUser?.id || '',
              schoolId: activeSchool.id,
              description: `เช็คชื่อรอซิงค์: ${personName}`,
              payload: {
                studentId,
                status,
                remarks,
                method: queuedRecord.checkinMethod,
                extra: { ...extra, date: todayStr, recordId: attendanceRecordId, userName: personName },
              },
            });
            setDataSyncError(error instanceof Error ? error.message : String(error));
          } else {
            setAttendance((prev) =>
              prev
                .filter((record) => record.id !== attendanceRecordId)
                .map((record) =>
                  rolledBackCheckInSnapshot && record.id === rolledBackCheckInSnapshot.id
                    ? { ...record, checkOutTime: rolledBackCheckInSnapshot.checkOutTime }
                    : record,
                ),
            );
            void removeAttendanceSelfiePhoto(extra?.photoStoragePath);
            setDataSyncError(formatAttendanceSyncErrorMessage(error));
            return false;
          }
        }
      }
    }

    const statusLabel =
      status === 'present'
        ? 'มาเรียน (ตรงเวลา)'
        : status === 'late'
          ? 'มาสาย'
          : status === 'sick'
            ? 'ลาป่วย'
            : status === 'leave'
              ? 'ลากิจ / ลา'
              : 'ขาดเรียน';
    const isCurrentActor = currentUser && (currentUser.id === studentId || currentUser.studentRecordId === studentId);
    sendEduVerseNotification({
      title: isCheckOut
        ? '🔔 บันทึกสแกนเลิกเรียนสำเร็จ'
        : status === 'absent'
          ? '⚠️ บันทึกสถานะขาดเรียน'
          : '🔔 บันทึกการเข้าเรียนสำเร็จ',
      body: `${personName} • สถานะ: ${statusLabel} เวลา ${nowTime}`,
      category: 'attendance',
      priority: status === 'absent' || status === 'late' ? 'urgent' : 'normal',
      tag: `att-${studentId}-${todayStr}`,
      schoolId: activeSchool.id,
      targetStudentIds: st ? [st.id, st.studentIdNumber || ''].filter(Boolean) : undefined,
      targetUserIds: tc
        ? [tc.id, ...(isCurrentActor && currentUser ? [currentUser.id] : [])]
        : (isCurrentActor && currentUser ? [currentUser.id] : undefined),
      targetRoles: st ? ['student', 'parent', 'teacher', 'admin', 'super_admin'] : ['teacher', 'admin', 'super_admin'],
      dispatchRemotePush: Boolean(st || tc),
      excludeSelf: true,
      data: { studentId, status, date: todayStr },
    });

    if (st && activeSchool.id) {
      const schoolFlags = featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1');
      const alertPolicy = normalizeAttendanceAlertPolicy(schoolFlags);
      const isStaffActor = Boolean(currentUser && ['admin', 'super_admin', 'teacher'].includes(currentUser.role));

      if (isCheckOut) {
        if (alertPolicy.autoNotifyParentOnCheckout) {
          if (currentUser?.role === 'student') {
            void notifyStudentSelfCheckoutOnServer({
              schoolId: activeSchool.id,
              studentId: st.id,
              recordId: attendanceRecordId,
              date: todayStr,
              time: nowTime,
              gateName: extra?.location?.geofenceZoneName,
            }).catch(() => {});
          } else if (isStaffActor) {
            const checkoutTitle = `🟢 แจ้งเตือนปลอดภัยช่วงเลิกเรียน: ${st.firstNameTh} ${st.lastNameTh}`;
            const checkoutBody = `${st.firstNameTh} ${st.lastNameTh} (${st.gradeLevel} ห้อง ${st.room}) เช็คเอาท์ออกจากโรงเรียนเวลา ${nowTime} น.${extra?.location?.geofenceZoneName ? ` • ${extra.location.geofenceZoneName}` : ''}`;
            void dispatchRecordedAbsenceAlertsOnServer({
              schoolId: activeSchool.id,
              items: [
                {
                  studentId: st.id,
                  eventId: `checkout:${todayStr}:${attendanceRecordId}`,
                  date: todayStr,
                  title: checkoutTitle,
                  body: checkoutBody,
                },
              ],
            }).catch(() => {
              void sendPrivateParentNotification({
                schoolId: activeSchool.id,
                studentId: st.id,
                eventId: attendanceRecordId,
                category: 'attendance',
                title: checkoutTitle,
                body: checkoutBody,
              }).catch(() => {});
            });
          }
        }
      } else if (isStaffActor) {
        if (status === 'absent') {
          const excusedByLeave = hasApprovedLeaveForDate(st, leaveRequests, todayStr);
          if (!excusedByLeave && alertPolicy.autoNotifyParentOnAbsent) {
            void dispatchRecordedAbsenceAlertsOnServer({
              schoolId: activeSchool.id,
              items: [
                {
                  studentId: st.id,
                  eventId: `absent:${todayStr}`,
                  date: todayStr,
                  title: `⚠️ แจ้งเตือนบุตรหลานขาดเรียน: ${st.firstNameTh} ${st.lastNameTh}`,
                  body: `บันทึกสถานะขาดเรียนของ ${st.firstNameTh} ${st.lastNameTh} (${st.gradeLevel} ห้อง ${st.room}) วันที่ ${todayStr} เวลา ${nowTime} หากลาป่วย/ลากิจสามารถแจ้งเหตุผลได้ทันที`,
                },
              ],
            }).catch(() => {
              void sendPrivateParentNotification({
                schoolId: activeSchool.id,
                studentId: st.id,
                eventId: `absent:${todayStr}`,
                category: 'attendance',
                title: `⚠️ แจ้งเตือนบุตรหลานขาดเรียน: ${st.firstNameTh} ${st.lastNameTh}`,
                body: `${st.firstNameTh} ${st.lastNameTh} • ขาดเรียน วันที่ ${todayStr} เวลา ${nowTime}`,
              }).catch(() => {});
            });
          }
        } else {
          void sendPrivateParentNotification({
            schoolId: activeSchool.id,
            studentId: st.id,
            eventId: attendanceRecordId,
            category: 'attendance',
            title: 'บันทึกการเข้าโรงเรียนแล้ว',
            body: `${st.firstNameTh} ${st.lastNameTh} • ${statusLabel} เวลา ${nowTime}`,
          }).catch((error: unknown) => {
            console.error('Could not send private attendance notification to linked parents:', error);
          });
        }
      }
    }

    if (!isCheckOut && (status === 'present' || status === 'late')) {
      const candidateIds = new Set<string>(
        [
          studentId,
          st?.id,
          st?.studentIdNumber,
          isCurrentActor ? currentUser?.id : undefined,
          isCurrentActor ? currentUser?.studentRecordId : undefined,
        ].filter((v): v is string => Boolean(v)),
      );
      const recordStreak = status === 'present'
        ? computeStudentPresentStreak(attendance, candidateIds, [todayStr])
        : 0;

      const matchedScore = playerScores.find(
        (p) =>
          p.studentId === studentId ||
          p.userId === studentId ||
          (st && (p.studentId === st.id || p.userId === st.id)),
      );
      const resolvedStreak =
        status === 'present'
          ? Math.max(recordStreak, (matchedScore?.attendanceStreak ?? matchedScore?.streak ?? 0) + 1)
          : (matchedScore?.attendanceStreak ?? matchedScore?.streak ?? 0);

      setPlayerScores((prev) =>
        prev.map((p) => {
          const isMatch =
            p.studentId === studentId ||
            p.userId === studentId ||
            (st && (p.studentId === st.id || p.userId === st.id));
          if (!isMatch) return p;
          const isPresent = status === 'present';
          return {
            ...p,
            attendanceDays: (p.attendanceDays ?? 0) + 1,
            attendanceStreak: isPresent
              ? Math.max(recordStreak, (p.attendanceStreak ?? p.streak) + 1)
              : p.attendanceStreak ?? p.streak,
            exp: p.exp + (isPresent ? 35 : 15),
            gems: p.gems + (isPresent ? 5 : 2),
          };
        }),
      );

      if (status === 'present' && resolvedStreak > 5 && activeSchool.id) {
        const farmTargetIds = Array.from(
          new Set(
            [
              matchedScore?.userId,
              isCurrentActor && currentUser?.id ? currentUser.id : undefined,
              !matchedScore?.userId && !(isCurrentActor && currentUser?.id) ? st?.id || studentId : undefined,
            ].filter((v): v is string => Boolean(v)),
          ),
        );
        let grantedAny = false;
        for (const farmUserId of farmTargetIds) {
          const rawFarm = loadSchoolFarmState<Partial<SchoolFarmState>>(activeSchool.id, farmUserId);
          const normalized = normalizeFarmState(rawFarm, {
            schoolId: activeSchool.id,
            userId: farmUserId,
            studentId: st?.id || studentId,
            ownerName: personName,
            ownerRoom: st ? `${st.gradeLevel} ${st.room}` : (extra?.userDepartmentOrRoom || tc?.department),
          });
          const bonusRes = applyAttendanceStreakGoldenBonus(normalized, resolvedStreak, todayStr);
          saveSchoolFarmState(activeSchool.id, farmUserId, bonusRes.state, st?.id || studentId);
          if (bonusRes.granted) grantedAny = true;
        }
        if (grantedAny) {
          emitAppToast({
            title: '✨ ปลดล็อกโบนัสปุ๋ยทองคำฟาร์ม (โตไว ×2)!',
            message: `${personName} เช็คชื่อตรงเวลาต่อเนื่อง ${resolvedStreak} วัน รับปุ๋ยทองคำ +2 ถุงเข้าฐานข้อมูลฟาร์มแล้ว`,
            tone: 'success',
          });
        }
      }
    }
    return true;
  };

  const handleBulkImportAttendance = (records: AttendanceRecord[]) => {
    if (records.length === 0) return;
    const taggedRecords: AttendanceRecord[] = records.map((rec) => ({
      ...rec,
      schoolId: rec.schoolId || activeSchool.id,
    }));

    const combinedAttendance = [...attendance];
    for (const rec of taggedRecords) {
      const recordType = rec.recordType || 'check_in';
      const existingIndex = combinedAttendance.findIndex(
        (item) =>
          item.id === rec.id ||
          (
            item.studentId === rec.studentId &&
            item.date === rec.date &&
            (item.recordType || 'check_in') === recordType
          ),
      );
      if (existingIndex >= 0) {
        combinedAttendance[existingIndex] = rec;
      } else {
        combinedAttendance.unshift(rec);
      }
    }
    setAttendance(combinedAttendance);

    const supabaseClient = getSupabaseClient();
    if (supabaseClient && activeSchool.id) {
      void (async () => {
        for (const rec of taggedRecords) {
          const queuedRecord = {
            id: rec.id,
            schoolId: rec.schoolId || activeSchool.id,
            studentId: rec.studentId,
            date: rec.date,
            time: rec.time,
            status: rec.status,
            checkinMethod: rec.checkinMethod,
            remarks: rec.remarks,
            recordType: rec.recordType || 'check_in',
            userName: rec.userName,
            photoUrl: rec.photoStoragePath || rec.photoUrl,
          };

          if (!isOnlineNow()) {
            enqueueOfflineAction({
              actionType: 'attendance',
              userId: currentUser?.id || '',
              schoolId: activeSchool.id,
              description: `เช็คชื่อรอซิงค์: ${rec.userName || rec.studentId}`,
              payload: {
                studentId: rec.studentId,
                status: rec.status,
                remarks: rec.remarks,
                method: rec.checkinMethod,
                extra: {
                  date: rec.date,
                  time: rec.time,
                  recordId: rec.id,
                  recordType: rec.recordType || 'check_in',
                  userName: rec.userName,
                  userRole: rec.userRole,
                  userAvatar: rec.userAvatar,
                  userDepartmentOrRoom: rec.userDepartmentOrRoom,
                  recordedBy: rec.recordedBy,
                  recordedByRole: rec.recordedByRole,
                },
              },
            });
            continue;
          }

          try {
            await saveQueuedAttendanceToDb(queuedRecord);
          } catch (error: unknown) {
            if (isNetworkAttendanceSyncError(error, isOnlineNow())) {
              enqueueOfflineAction({
                actionType: 'attendance',
                userId: currentUser?.id || '',
                schoolId: activeSchool.id,
                description: `เช็คชื่อรอซิงค์: ${rec.userName || rec.studentId}`,
                payload: {
                  studentId: rec.studentId,
                  status: rec.status,
                  remarks: rec.remarks,
                  method: rec.checkinMethod,
                  extra: {
                    date: rec.date,
                    time: rec.time,
                    recordId: rec.id,
                    recordType: rec.recordType || 'check_in',
                    userName: rec.userName,
                    userRole: rec.userRole,
                  },
                },
              });
              setDataSyncError(error instanceof Error ? error.message : String(error));
            } else {
              setDataSyncError(formatAttendanceSyncErrorMessage(error));
              setAttendance((prev) => {
                const previousRecord = attendance.find(
                  (item) =>
                    item.studentId === rec.studentId &&
                    item.date === rec.date &&
                    (item.recordType || 'check_in') === (rec.recordType || 'check_in'),
                );
                const index = prev.findIndex(
                  (item) =>
                    item.id === rec.id ||
                    (
                      item.studentId === rec.studentId &&
                      item.date === rec.date &&
                      (item.recordType || 'check_in') === (rec.recordType || 'check_in')
                    ),
                );
                if (index < 0) return prev;
                if (previousRecord) {
                  const restored = [...prev];
                  restored[index] = previousRecord;
                  return restored;
                }
                return prev.filter((_, itemIndex) => itemIndex !== index);
              });
            }
          }
        }
      })();
    }

    const bonusByStudent = new Map<string, { present: number; late: number; latestPresentDate: string }>();
    for (const rec of taggedRecords) {
      if (rec.recordType === 'check_out') continue;
      if (rec.status !== 'present' && rec.status !== 'late') continue;
      const entry = bonusByStudent.get(rec.studentId) || {
        present: 0,
        late: 0,
        latestPresentDate: '',
      };
      if (rec.status === 'present') {
        entry.present += 1;
        if (!entry.latestPresentDate || rec.date > entry.latestPresentDate) {
          entry.latestPresentDate = rec.date;
        }
      } else {
        entry.late += 1;
      }
      bonusByStudent.set(rec.studentId, entry);
    }

    if (bonusByStudent.size > 0) {
      const updatedStreaks = new Map<string, number>();
      for (const [sid, bonus] of bonusByStudent.entries()) {
        if (bonus.present <= 0) continue;
        const st = activeSchoolStudents.find((s) => s.id === sid || s.studentIdNumber === sid);
        const candidateIds = new Set<string>(
          [sid, st?.id, st?.studentIdNumber].filter((v): v is string => Boolean(v)),
        );
        const recordStreak = computeStudentPresentStreak(combinedAttendance, candidateIds);
        const matchedScore = playerScores.find(
          (p) =>
            p.studentId === sid ||
            p.userId === sid ||
            (st && (p.studentId === st.id || p.userId === st.id)),
        );
        const resolvedStreak = Math.max(
          recordStreak,
          (matchedScore?.attendanceStreak ?? matchedScore?.streak ?? 0) + bonus.present,
        );
        updatedStreaks.set(sid, resolvedStreak);

        if (resolvedStreak > 5 && activeSchool.id) {
          const farmUserId = matchedScore?.userId || st?.id || sid;
          const rawFarm = loadSchoolFarmState<Partial<SchoolFarmState>>(activeSchool.id, farmUserId);
          const ownerName = st ? `${st.firstNameTh} ${st.lastNameTh}` : 'นักเรียน';
          const normalized = normalizeFarmState(rawFarm, {
            schoolId: activeSchool.id,
            userId: farmUserId,
            studentId: st?.id || sid,
            ownerName,
            ownerRoom: st ? `${st.gradeLevel} ${st.room}` : undefined,
          });
          const bonusRes = applyAttendanceStreakGoldenBonus(
            normalized,
            resolvedStreak,
            bonus.latestPresentDate || getLocalDateString(),
          );
          saveSchoolFarmState(activeSchool.id, farmUserId, bonusRes.state, st?.id || sid);
        }
      }

      setPlayerScores((prev) =>
        prev.map((p) => {
          const matchedEntry =
            bonusByStudent.get(p.studentId || '') ||
            bonusByStudent.get(p.userId);
          if (!matchedEntry) return p;
          const streakKey = p.studentId && updatedStreaks.has(p.studentId) ? p.studentId : p.userId;
          const resolved = updatedStreaks.get(streakKey);
          return {
            ...p,
            attendanceDays: (p.attendanceDays ?? 0) + matchedEntry.present + matchedEntry.late,
            attendanceStreak:
              resolved !== undefined
                ? resolved
                : (p.attendanceStreak ?? p.streak) + matchedEntry.present,
            exp: p.exp + matchedEntry.present * 35 + matchedEntry.late * 15,
            gems: p.gems + matchedEntry.present * 5 + matchedEntry.late * 2,
          };
        }),
      );
    }

    const schoolFlags = activeSchool.id
      ? (featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1'))
      : undefined;
    const alertPolicy = normalizeAttendanceAlertPolicy(schoolFlags);

    const notifiableAbsents = selectNotifiableAbsentStudents({
      students: activeSchoolStudents,
      records: taggedRecords,
      gateAttendance: attendance,
      leaveRequests,
      excludePresentGateAttendance: true,
    });

    if (activeSchool.id && alertPolicy.autoNotifyParentOnAbsent && notifiableAbsents.length > 0) {
      const alertItems = notifiableAbsents.map(({ student, record }) => {
        const fullName = `${student.firstNameTh} ${student.lastNameTh}`.trim() || student.studentIdNumber;
        return {
          studentId: student.id,
          eventId: `absent:${record.date}`,
          date: record.date,
          title: `⚠️ แจ้งเตือนบุตรหลานขาดเรียน: ${fullName}`,
          body: `ครูประจำชั้นบันทึกสถานะขาดเรียนของ ${fullName} (${student.gradeLevel} ห้อง ${student.room}) วันที่ ${record.date} หากลาป่วย/ลากิจสามารถส่งเหตุผลถึงครูได้ทันที`,
        };
      });
      void dispatchRecordedAbsenceAlertsOnServer({
        schoolId: activeSchool.id,
        items: alertItems,
      }).catch(() => {});
    }

    const todayStr = taggedRecords[0]?.date || getLocalDateString();
    const consecutiveMatches = detectConsecutiveAbsentStudents({
      students: activeSchoolStudents,
      attendance: combinedAttendance,
      leaveRequests,
      upToDateStr: todayStr,
      thresholdDays: alertPolicy.consecutiveAbsenceAlertDays,
      schoolId: activeSchool.id,
    });
    if (consecutiveMatches.length > 0 && activeSchool.id) {
      const summaryNames = consecutiveMatches
        .slice(0, 3)
        .map((m) => `${m.student.firstNameTh} ${m.student.lastNameTh} (${m.streakDays} วันติด)`)
        .join(', ');
      void sendEduVerseNotification({
        title: `🚨 เตือนขาดเรียนต่อเนื่อง ${consecutiveMatches.length} คน`,
        body: `พบนักเรียนขาดเรียนติดต่อกันตั้งแต่ ${alertPolicy.consecutiveAbsenceAlertDays} วันเรียนขึ้นไป: ${summaryNames}`,
        category: 'attendance',
        priority: 'urgent',
        tag: `consec-absent-${activeSchool.id}-${todayStr}`,
        dedupeByTag: true,
        schoolId: activeSchool.id,
        targetRoles: ['teacher', 'admin', 'super_admin'],
        dispatchRemotePush: true,
        excludeSelf: true,
      });
    }

    sendEduVerseNotification({
      title: '📥 บันทึก/นำเข้าข้อมูลการเข้าเรียนสำเร็จ',
      body: `บันทึกข้อมูลเช็คชื่อจำนวน ${taggedRecords.length} รายการ${notifiableAbsents.length > 0 ? ` (ขาดเรียน ${notifiableAbsents.length} คน)` : ''} เรียบร้อยแล้ว`,
      category: 'attendance',
      tag: `att-import-${Date.now()}`,
      schoolId: activeSchool.id,
      targetRoles: ['teacher', 'admin', 'super_admin'],
    });
  };

  const handleRecordPeriodAttendance = (records: PeriodAttendanceRecord[]) => {
    const taggedRecords = records.map((r) => ({ ...r, schoolId: activeSchool.id }));
    setPeriodAttendance((prev) => {
      const updated = [...prev];
      for (const rec of taggedRecords) {
        const idx = updated.findIndex(
          (p) =>
            p.id === rec.id ||
            (p.studentId === rec.studentId &&
              p.courseId === rec.courseId &&
              p.date === rec.date &&
              p.periodNumber === rec.periodNumber &&
              (p.recordType || 'check_in') === (rec.recordType || 'check_in')),
        );
        if (idx >= 0) updated[idx] = rec;
        else updated.push(rec);
      }
      writePeriodAttendanceCache(activeSchool.id, updated);
      return updated;
    });

    if (activeSchool.id && taggedRecords.length > 0) {
      const firstRec = taggedRecords[0];
      const queuePeriodAttendance = () => {
        if (!currentUser?.id) return;
        enqueueOfflineAction({
          actionType: 'period_attendance',
          userId: currentUser.id,
          schoolId: activeSchool.id,
          description: `เช็คชื่อรายคาบรอซิงค์: ${firstRec.courseCode || firstRec.courseId} คาบ ${firstRec.periodNumber} (${taggedRecords.length} คน)`,
          payload: { records: taggedRecords },
        });
      };

      if (!isOnlineNow()) {
        queuePeriodAttendance();
      } else {
        void (async () => {
          try {
            const saved = await savePeriodAttendanceBatchToDb(activeSchool.id, taggedRecords);
            if (!saved) {
              queuePeriodAttendance();
              setDataSyncError('ไม่สามารถบันทึกการเช็กชื่อรายคาบลง Supabase ได้ กรุณาตรวจสอบตารางหรือสิทธิ์การเข้าถึง');
            }
          } catch (error: unknown) {
            queuePeriodAttendance();
            setDataSyncError(error instanceof Error ? error.message : String(error));
          }
        })();
      }
    }

    if (taggedRecords.length > 0) {
      const firstRec = taggedRecords[0];
      const isCheckout = firstRec.recordType === 'check_out';
      const course = courses.find((c) => c.id === firstRec.courseId);
      const student = students.find((s) => s.id === firstRec.studentId);
      const studentName = student ? `${student.firstNameTh} ${student.lastNameTh}` : 'นักเรียน';

      const schoolFlags = activeSchool.id
        ? (featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1'))
        : undefined;
      const alertPolicy = normalizeAttendanceAlertPolicy(schoolFlags);
      const notifiablePeriodAbsents = !isCheckout
        ? selectNotifiableAbsentStudents({
            students: activeSchoolStudents.length > 0 ? activeSchoolStudents : students,
            records: taggedRecords,
            leaveRequests,
            excludePresentGateAttendance: false,
          })
        : [];

      if (activeSchool.id && alertPolicy.autoNotifyParentOnAbsent && notifiablePeriodAbsents.length > 0) {
        const courseLabel = firstRec.courseCode || course?.code || course?.titleTh || 'รายวิชา';
        void dispatchRecordedAbsenceAlertsOnServer({
          schoolId: activeSchool.id,
          items: notifiablePeriodAbsents.map(({ student: absentStu, record }) => {
            const fullName = `${absentStu.firstNameTh} ${absentStu.lastNameTh}`.trim() || absentStu.studentIdNumber;
            return {
              studentId: absentStu.id,
              eventId: `period-absent:${record.date}:${record.courseId || courseLabel}:p${record.periodNumber ?? firstRec.periodNumber}`,
              date: record.date,
              title: `⚠️ แจ้งเตือนขาดเรียนรายคาบ: ${fullName}`,
              body: `${fullName} ไม่เข้าเรียนวิชา ${courseLabel} คาบที่ ${record.periodNumber ?? firstRec.periodNumber} (${firstRec.timeSlot}) วันที่ ${record.date}`,
            };
          }),
        }).catch(() => {});
      }

      if (!isCheckout && activeSchool.id && alertPolicy.autoNotifyExamEligibilityRisk) {
        const mergedPeriodAttendance = [...periodAttendance];
        for (const rec of taggedRecords) {
          const idx = mergedPeriodAttendance.findIndex(
            (p) =>
              p.id === rec.id ||
              (p.studentId === rec.studentId &&
                p.courseId === rec.courseId &&
                p.date === rec.date &&
                p.periodNumber === rec.periodNumber &&
                (p.recordType || 'check_in') === (rec.recordType || 'check_in')),
          );
          if (idx >= 0) mergedPeriodAttendance[idx] = rec;
          else mergedPeriodAttendance.push(rec);
        }
        dispatchExamEligibilityEarlyWarnings({
          targetStudentIds: Array.from(new Set(taggedRecords.map((r) => r.studentId))),
          targetCourseId: firstRec.courseId || firstRec.courseCode,
          nextPeriodAttendance: mergedPeriodAttendance,
          nextLeaveRequests: leaveRequests,
          warningThresholdPercent: alertPolicy.examEligibilityWarningThresholdPercent,
          dateStr: firstRec.date,
        });
      }

      if (taggedRecords.length === 1) {
        const singleTitle = isCheckout
          ? '🔴 เช็คชื่อออกคาบเรียนสำเร็จ (Check-out)'
          : firstRec.status === 'absent'
            ? '⚠️ บันทึกขาดเรียนรายคาบ'
            : firstRec.status === 'excused'
              ? '📝 บันทึกลารายคาบ'
              : firstRec.status === 'late'
                ? '🟡 บันทึกมาสายรายคาบ'
                : '🟢 เช็คชื่อเข้าคาบเรียนสำเร็จ (มาเรียน)';
        sendEduVerseNotification({
          title: singleTitle,
          body: `${studentName} • วิชา ${firstRec.courseCode || course?.code} คาบที่ ${firstRec.periodNumber} (${firstRec.timeSlot})`,
          category: 'attendance',
          priority: firstRec.status === 'absent' ? 'urgent' : 'normal',
          schoolId: activeSchool.id,
          targetStudentIds: student ? [student.id, student.studentIdNumber || ''].filter(Boolean) : [firstRec.studentId],
          targetRoles: ['student', 'parent', 'teacher', 'admin', 'super_admin'],
          dispatchRemotePush: true,
          excludeSelf: true,
        }).catch(() => {});
      } else {
        sendEduVerseNotification({
          title: '📋 บันทึกเช็คชื่อทั้งคาบเรียนสำเร็จ',
          body: `วิชา ${firstRec.courseCode || course?.code} คาบที่ ${firstRec.periodNumber} บันทึกรายชื่อแล้ว ${taggedRecords.length} คน${notifiablePeriodAbsents.length > 0 ? ` (ขาดเรียน ${notifiablePeriodAbsents.length} คน)` : ''}`,
          category: 'attendance',
          priority: notifiablePeriodAbsents.length > 0 ? 'urgent' : 'normal',
          schoolId: activeSchool.id,
          targetStudentIds: Array.from(new Set(taggedRecords.map((r) => r.studentId))),
          targetRoles: ['student', 'parent', 'teacher', 'admin', 'super_admin'],
          dispatchRemotePush: true,
          excludeSelf: true,
        }).catch(() => {});
      }
    }
  };

  const handleAddLeaveRequest = (req: LeaveRequest) => {
    const taggedReq: LeaveRequest = { ...req, schoolId: activeSchool.id };
    setLeaveRequests((prev) => [taggedReq, ...prev]);

    if (activeSchool.id) {
      void (async () => {
        try {
          let finalAttachmentUrl = taggedReq.attachmentUrl;
          if (finalAttachmentUrl && finalAttachmentUrl.startsWith('data:')) {
            const uploadedUrl = await uploadSchoolAttachment(activeSchool.id, 'leave-attachments', finalAttachmentUrl);
            if (uploadedUrl) {
              finalAttachmentUrl = uploadedUrl;
              setLeaveRequests((prev) =>
                prev.map((item) => (item.id === taggedReq.id ? { ...item, attachmentUrl: uploadedUrl } : item)),
              );
            }
          }
          await saveLeaveRequestToDb(activeSchool.id, {
            ...taggedReq,
            attachmentUrl: finalAttachmentUrl,
          });
        } catch (error) {
          setDataSyncError(error instanceof Error ? error.message : String(error));
        }
      })();
    }
  };

  const handleUpdateLeaveStatus = (reqId: string, status: LeaveStatus, remarks?: string) => {
    const approverName = currentUser?.fullNameTh || currentUser?.fullNameEn || 'ฝ่ายบริหารวิชาการ';
    setLeaveRequests((prev) => prev.map((req) => {
      if (req.id !== reqId) return req;
      return {
        ...req,
        status,
        approvalRemarks: remarks || req.approvalRemarks,
        approvedBy: approverName,
      };
    }));

    if (activeSchool.id) {
      void updateLeaveRequestStatusInDb(activeSchool.id, reqId, status, approverName, remarks).catch((error: unknown) => {
        setDataSyncError(error instanceof Error ? error.message : String(error));
      });
    }

    const targetReq = leaveRequests.find((r) => r.id === reqId);
    if (targetReq) {
      const approved = status === 'approved';
      void sendEduVerseNotification({
        title: approved ? '✅ อนุมัติคำขอลาเรียบร้อยแล้ว' : '❌ ไม่อนุมัติคำขอลา',
        body: `${targetReq.userName} (${targetReq.startDate} – ${targetReq.endDate})${remarks ? ` • ${remarks}` : ''} โดย ${approverName}`,
        category: 'attendance',
        priority: 'urgent',
        tag: `leave-status-${reqId}`,
        schoolId: activeSchool.id,
        targetUserIds: [targetReq.userId],
        targetStudentIds: targetReq.userRole === 'student' ? [targetReq.userId] : undefined,
        targetRoles: targetReq.userRole === 'student' ? ['student', 'parent'] : ['teacher', 'admin', 'super_admin'],
        dispatchRemotePush: true,
        excludeSelf: true,
      });

      if (approved) {
        const todayStr = getLocalDateString();
        if (targetReq.startDate <= todayStr && targetReq.endDate >= todayStr) {
          const attStatus: AttendanceStatus = targetReq.leaveType === 'sick' ? 'sick' : 'leave';
          void handleRecordAttendance(
            targetReq.userId,
            attStatus,
            `อนุมัติใบลาออนไลน์: ${targetReq.reason} (${targetReq.leaveType === 'sick' ? 'ลาป่วย' : 'ลากิจ'})`,
            'manual',
            {
              recordType: 'check_in',
              userName: targetReq.userName,
              userRole: targetReq.userRole === 'student' ? 'นักเรียน' : 'ครู',
              userDepartmentOrRoom: targetReq.gradeLevelOrDepartment,
              userType: targetReq.userRole,
            },
          );
        }

        if (targetReq.userRole === 'student' && activeSchool.id) {
          const schoolFlags = featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1');
          const alertPolicy = normalizeAttendanceAlertPolicy(schoolFlags);
          if (alertPolicy.autoNotifyExamEligibilityRisk) {
            const nextLeaves = leaveRequests.map((req) =>
              req.id === reqId
                ? {
                    ...req,
                    status: 'approved' as LeaveStatus,
                    approvalRemarks: remarks || req.approvalRemarks,
                    approvedBy: approverName,
                  }
                : req,
            );
            dispatchExamEligibilityEarlyWarnings({
              targetStudentIds: [targetReq.userId],
              targetCourseId: targetReq.leaveScope === 'period_hourly' ? (targetReq.courseId || targetReq.courseCode) : undefined,
              nextPeriodAttendance: periodAttendance,
              nextLeaveRequests: nextLeaves,
              warningThresholdPercent: alertPolicy.examEligibilityWarningThresholdPercent,
              dateStr: targetReq.startDate || todayStr,
            });
          }
        }
      }
    }
  };

  const handleUpdateCampusGates = (gates: CampusGateGeofence[]) => {
    const cleaned = sanitizeSchoolCampusGates(gates, activeSchool.id);
    setCampusGates(cleaned);
    writeCampusGatesCache(activeSchool.id, cleaned);

    const primaryGate = cleaned.find((g) => g.isPrimary || g.isActive) || cleaned[0];
    if (primaryGate && isValidCoordinatePair(primaryGate.lat, primaryGate.lng)) {
      const gateLat = primaryGate.lat;
      const gateLng = primaryGate.lng;
      setActiveSchool((prev) => ({
        ...prev,
        latitude: gateLat,
        longitude: gateLng,
        geofenceRadiusMeters: primaryGate.radiusMeters,
      }));
      setSchools((prev) =>
        prev.map((s) =>
          s.id === activeSchool.id
            ? { ...s, latitude: gateLat, longitude: gateLng, geofenceRadiusMeters: primaryGate.radiusMeters }
            : s,
        ),
      );
      setSystemConfig((prev) => ({
        ...prev,
        latitude: gateLat,
        longitude: gateLng,
        geofenceRadiusMeters: primaryGate.radiusMeters,
      }));
    }
  };

  const handleSaveCampusGates = async (gates: CampusGateGeofence[]) => {
    if (!currentUser || !['admin', 'super_admin'].includes(currentUser.role)) {
      throw new Error('เฉพาะผู้ดูแลระบบโรงเรียนเท่านั้นที่มีสิทธิ์แก้ไขพิกัดและจุดเช็คชื่อ');
    }
    const cleaned = sanitizeSchoolCampusGates(gates, activeSchool.id);
    const savedToDatabase = await saveSchoolCampusGates(activeSchool.id, cleaned);
    handleUpdateCampusGates(cleaned);
    return savedToDatabase;
  };

  const handleUpdateSchoolCoordinates = (lat: number, lng: number, radiusMeters: number) => {
    if (!isValidCoordinatePair(lat, lng)) return;
    const safeRadius = Number.isFinite(radiusMeters) && radiusMeters > 0 ? Math.round(radiusMeters) : 150;
    setActiveSchool((prev) => ({ ...prev, latitude: lat, longitude: lng, geofenceRadiusMeters: safeRadius }));
    setSchools((prev) =>
      prev.map((s) =>
        s.id === activeSchool.id
          ? { ...s, latitude: lat, longitude: lng, geofenceRadiusMeters: safeRadius }
          : s,
      ),
    );
    setSystemConfig((prev) => ({ ...prev, latitude: lat, longitude: lng, geofenceRadiusMeters: safeRadius }));

    if (activeSchool.id) {
      saveSchoolGpsCoordinates(activeSchool.id, lat, lng, safeRadius).catch((err) => {
        console.warn('Could not sync school coordinates to Supabase:', err);
      });
    }
    setCampusGates((prevGates) => {
      const cleanedPrev = sanitizeSchoolCampusGates(prevGates, activeSchool.id);
      let nextGates: CampusGateGeofence[];
      if (cleanedPrev.length === 0) {
        nextGates = [
          {
            id: `gate_${activeSchool.id}_1`,
            schoolId: activeSchool.id,
            nameTh: `ประตูหลัก ${activeSchool.nameTh}`,
            nameEn: `Main Gate ${activeSchool.nameEn}`,
            lat,
            lng,
            latitude: lat,
            longitude: lng,
            radiusMeters: safeRadius,
            isPrimary: true,
            isActive: true,
            type: 'main_gate',
          },
        ];
      } else {
        nextGates = cleanedPrev.map((g, idx) =>
          g.isPrimary || idx === 0
            ? { ...g, lat, lng, latitude: lat, longitude: lng, radiusMeters: safeRadius }
            : g,
        );
      }
      writeCampusGatesCache(activeSchool.id, nextGates);
      if (activeSchool.id) {
        saveSchoolCampusGates(activeSchool.id, nextGates).catch((err) => {
          console.warn('Could not sync updated primary gate to Supabase:', err);
        });
      }
      return nextGates;
    });
  };

  const handleQuickCheckIn = (studentId: string) => {
    void handleRecordAttendance(studentId, 'present', 'สแกนบัตรผ่านประตูอัตโนมัติ (Gate Turnstile)');
  };

  // Behavior, SDQ & Infirmary
  const handleAddBehaviorRecord = (record: BehaviorRecord) => {
    const taggedRecord = { ...record, schoolId: activeSchool.id };
    setBehaviorRecords((prev) => [taggedRecord, ...prev]);
    if (activeSchool.id) {
      void saveSchoolStudentRecord({
        schoolId: activeSchool.id,
        recordKind: 'behavior',
        recordId: record.id,
        studentId: record.studentId,
        record: taggedRecord,
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
        setDataSyncWarnings((prev) => [...new Set([...prev, message])]);
      });
    }
  };

  const handleAddSdqAssessment = (sdq: SdqAssessment) => {
    const taggedAssessment = { ...sdq, schoolId: activeSchool.id };
    setSdqAssessments((prev) => [taggedAssessment, ...prev]);
    if (activeSchool.id) {
      void saveSchoolStudentRecord({
        schoolId: activeSchool.id,
        recordKind: 'sdq',
        recordId: sdq.id,
        studentId: sdq.studentId,
        ownerUserId: currentUser?.id,
        record: taggedAssessment,
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
        setDataSyncWarnings((prev) => [...new Set([...prev, message])]);
      });
    }
  };

  const handleAddInfirmaryVisit = (visit: InfirmaryVisit) => {
    const taggedVisit = { ...visit, schoolId: activeSchool.id };
    setInfirmaryVisits((prev) => [taggedVisit, ...prev]);
    if (activeSchool.id) {
      void saveSchoolStudentRecord({
        schoolId: activeSchool.id,
        recordKind: 'infirmary',
        recordId: visit.id,
        studentId: visit.studentId,
        record: taggedVisit,
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
        setDataSyncWarnings((prev) => [...new Set([...prev, message])]);
        enqueueOfflineAction({
          actionType: 'health_visit',
          userId: currentUser?.id || '',
          schoolId: activeSchool.id,
          description: `ห้องพยาบาลรอซิงค์: ${taggedVisit.studentName}`,
          payload: taggedVisit,
        });
      });

      if (taggedVisit.parentNotified) {
        const statusText =
          taggedVisit.status === 'hospital'
            ? 'นำส่งโรงพยาบาล'
            : taggedVisit.status === 'sent_home'
              ? 'ผู้ปกครองรับกลับบ้าน'
              : taggedVisit.status === 'discharged'
                ? 'อาการดีขึ้น กลับเข้าเรียนแล้ว'
                : 'กำลังนอนพักเตียงในห้องพยาบาล';
        const infirmaryTitle = `🏥 แจ้งเตือนห้องพยาบาล: ${taggedVisit.studentName}`;
        const infirmaryBody = `${taggedVisit.studentName} (${taggedVisit.gradeRoom}) เข้าห้องพยาบาลเวลา ${taggedVisit.visitTime} น. • อาการ: ${taggedVisit.symptoms} (อุณหภูมิ ${taggedVisit.temperature}°C)${taggedVisit.bedNumber ? ` • ${taggedVisit.bedNumber}` : ''} • สถานะ: ${statusText}`;
        void dispatchRecordedAbsenceAlertsOnServer({
          schoolId: activeSchool.id,
          items: [
            {
              studentId: taggedVisit.studentId,
              eventId: `infirmary:${taggedVisit.visitDate}:${taggedVisit.id}`,
              date: taggedVisit.visitDate,
              title: infirmaryTitle,
              body: infirmaryBody,
            },
          ],
        }).catch(() => {
          void sendPrivateParentNotification({
            schoolId: activeSchool.id,
            studentId: taggedVisit.studentId,
            eventId: `infirmary:${taggedVisit.id}`,
            category: 'attendance',
            title: infirmaryTitle,
            body: infirmaryBody,
          }).catch(() => {});
        });
      }

      if (taggedVisit.status === 'resting' || taggedVisit.status === 'hospital') {
        void sendEduVerseNotification({
          title: taggedVisit.status === 'hospital' ? `🚑 นำส่ง รพ.: ${taggedVisit.studentName}` : `🏥 นักเรียนพักห้องพยาบาล: ${taggedVisit.studentName}`,
          body: `${taggedVisit.gradeRoom} • อาการ: ${taggedVisit.symptoms} (${taggedVisit.temperature}°C)${taggedVisit.bedNumber ? ` • ${taggedVisit.bedNumber}` : ''} เวลา ${taggedVisit.visitTime} น.`,
          category: 'system',
          priority: 'urgent',
          tag: `infirmary-active-${taggedVisit.id}`,
          dedupeByTag: true,
          schoolId: activeSchool.id,
          targetRoles: ['teacher', 'admin', 'super_admin'],
          targetStudentIds: [taggedVisit.studentId],
          dispatchRemotePush: true,
          excludeSelf: true,
        }).catch(() => {});
      }
    }
  };

  const handleSyncOfflineItem = async (item: OfflineQueueItem): Promise<boolean> => {
    try {
      const payload = item.payload as Record<string, any> | null;
      if (!payload) {
        setDataSyncError('ไม่พบข้อมูลของรายการที่ค้างอยู่ในคิวออฟไลน์');
        return false;
      }
      if (item.actionType === 'attendance' && payload.studentId) {
        const extra = (payload.extra || {}) as Parameters<typeof handleRecordAttendance>[4];
        const createdAt = new Date(item.createdAt);
        const date = extra?.date || createdAt.toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
        const time = createdAt.toLocaleTimeString('th-TH', {
          timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        });
        const status = (payload.status as AttendanceStatus) || 'present';
        const checkinMethod = (payload.method as AttendanceRecord['checkinMethod']) || 'qr_scanner';
        const remarks = String(payload.remarks || 'ซิงก์จากโหมดออฟไลน์');
        const recordType = extra?.recordType || 'check_in';
        const userName = extra?.userName || extra?.recordedBy || currentUser?.fullNameTh || '';
        await saveQueuedAttendanceToDb({
          id: item.id,
          schoolId: item.schoolId,
          studentId: String(payload.studentId),
          date,
          time,
          status,
          checkinMethod,
          remarks,
          recordType,
          userName,
          photoUrl: extra?.photoStoragePath,
        });
        skipNextOfflineRowSyncRef.current = ['super_admin', 'admin', 'teacher'].includes(currentUser?.role || '');
        setAttendance((previous) => [
          {
            id: item.id,
            schoolId: item.schoolId,
            studentId: String(payload.studentId),
            date,
            time,
            status,
            checkinMethod,
            remarks,
            recordType,
            userName,
          },
          ...previous.filter((record) => record.id !== item.id),
        ]);
        return true;
      }
      if (item.actionType === 'period_attendance' && Array.isArray(payload.records)) {
        const queuedRecords = (payload.records as PeriodAttendanceRecord[]).map((rec) => ({
          ...rec,
          schoolId: rec.schoolId || item.schoolId,
        }));
        if (queuedRecords.length > 0) {
          const saved = await savePeriodAttendanceBatchToDb(item.schoolId, queuedRecords);
          if (!saved) {
            throw new Error('ไม่สามารถบันทึกการเช็กชื่อรายคาบลง Supabase ได้ กรุณาตรวจสอบตารางหรือสิทธิ์การเข้าถึง');
          }
          setPeriodAttendance((previous) => {
            const updated = [...previous];
            for (const rec of queuedRecords) {
              const idx = updated.findIndex(
                (p) =>
                  p.id === rec.id ||
                  (p.studentId === rec.studentId &&
                    p.courseId === rec.courseId &&
                    p.date === rec.date &&
                    p.periodNumber === rec.periodNumber &&
                    (p.recordType || 'check_in') === (rec.recordType || 'check_in')),
              );
              if (idx >= 0) updated[idx] = rec;
              else updated.push(rec);
            }
            return updated;
          });
        }
        return true;
      }
      if (item.actionType === 'health_visit') {
        const visit = payload as unknown as InfirmaryVisit;
        await saveSchoolStudentRecord({
          schoolId: item.schoolId,
          recordKind: 'infirmary',
          recordId: visit.id,
          studentId: visit.studentId,
          ownerUserId: currentUser?.id,
          record: { ...visit, schoolId: item.schoolId },
        });
        setInfirmaryVisits((previous) => [
          { ...visit, schoolId: item.schoolId },
          ...previous.filter((record) => record.id !== visit.id),
        ]);
        void sendEduVerseNotification({
          title: 'ซิงค์ข้อมูลห้องพยาบาลแล้ว',
          body: 'นำเข้ารายการห้องพยาบาลจากโหมดออฟไลน์สำเร็จ',
          category: 'system',
          tag: `offline-health-${Date.now()}`,
          schoolId: activeSchool.id,
          targetRoles: ['teacher', 'admin', 'super_admin'],
        });
        return true;
      }
      setDataSyncError('ชนิดข้อมูลออฟไลน์นี้ยังไม่สามารถซิงค์อัตโนมัติได้');
      return false;
    } catch (error: unknown) {
      if (isNonRetryableAttendanceSyncError(error)) {
        setDataSyncError(formatAttendanceSyncErrorMessage(error));
      } else {
        setDataSyncError('เกิดข้อผิดพลาดระหว่างส่งข้อมูลคิวออฟไลน์ขึ้นระบบ');
      }
      return false;
    }
  };

  return {
    handleCleanupDueSelfies,
    handleRunAbsenceAlertSweep,
    handleRunSafeCheckoutSweep,
    handleCreatePickupPass,
    handleVerifyPickupPass,
    handleCancelPickupPass,
    handleCreateRemediationLog,
    handleDispatchAcademicRiskAlerts,
    handleRunHomeroomDigest,
    handleRegisterSubmittedLeaveRequest,
    handleRecordAttendance,
    handleBulkImportAttendance,
    handleRecordPeriodAttendance,
    handleAddLeaveRequest,
    handleUpdateLeaveStatus,
    handleUpdateCampusGates,
    handleSaveCampusGates,
    handleUpdateSchoolCoordinates,
    handleQuickCheckIn,
    handleAddBehaviorRecord,
    handleAddSdqAssessment,
    handleAddInfirmaryVisit,
    handleSyncOfflineItem,
  };
}
