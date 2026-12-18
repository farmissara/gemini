import React, { useState, useMemo, useRef } from 'react';
import { 
  ShieldAlert, 
  AlertTriangle, 
  CheckCircle2, 
  UserCheck, 
  BookOpen, 
  Calendar, 
  MessageSquare, 
  Filter, 
  Search, 
  TrendingDown, 
  Clock, 
  ChevronRight,
  Sparkles,
  PhoneCall,
  FileCheck2,
  Download,
  SlidersHorizontal,
  Printer,
  Users,
  X,
  Activity,
  Award,
  AlertCircle,
  FileText,
  User,
  ExternalLink,
  Info,
  Send,
  GraduationCap,
  RefreshCw
} from 'lucide-react';
import { 
  AppLanguage, 
  Assignment,
  UserRole,
  Student, 
  Teacher,
  AttendanceRecord, 
  PeriodAttendanceRecord,
  TimetableSlot,
  LeaveRequest,
  GradeRecord, 
  SdqAssessment, 
  BehaviorRecord,
  Course,
  ExamRemediationLog,
  ExamRemediationType,
  GradingSystem,
  InfirmaryVisit,
  HomeworkSubmission,
  RiskInterventionRecord,
  SchoolFeatureFlags,
  OrganizationType,
} from '../types';
import { getOrgTerms, normalizeOrganizationType } from '../lib/orgTerminology';
import { PagedList } from '../components/PagedList';
import { BaseModal } from '../components/common/BaseModal';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { getModuleTone } from '../lib/moduleTheme';
import { calculateGrade } from '../lib/schoolSettings';
import { calculateStudentAcademicSummary } from '../lib/moeGrading';
import {
  addSchoolIntervention,
  CAMPUS_DATA_UPDATED_EVENT,
  getSchoolInterventions,
  updateSchoolInterventionStatus,
} from '../lib/campusDataStore';
import { evaluateSchoolExamEligibilityWarnings } from '../lib/examEligibility';
import { evaluateSchoolAcademicRiskWarnings } from '../lib/academicRiskWarning';
import { normalizeAttendanceAlertPolicy } from '../lib/attendanceAlertsLogic';
import { dispatchExamEligibilityAlertsOnServer } from '../services/supabase/absenceAlertClient';
import { sendEduVerseNotification } from '../lib/pushNotifications';
import { getLocalDateString } from '../lib/date';

export interface EnrichedStudentRiskProfile {
  studentId: string;
  studentName: string;
  studentRoom: string;
  studentNumber?: string;
  avatarUrl: string | null;
  gpa: number;
  
  // Risk metrics
  attendanceRate: number | null; // 0-100%
  absenceCount: number | null;
  lateCount: number | null;
  midtermAverageScore: number | null;
  failingCoursesCount: number | null;
  homeworkCompletionRate: number | null;
  demeritPoints: number;
  demeritCount: number;
  infirmaryVisitsCount: number;
  sdqRiskStatus: 'normal' | 'risk' | 'problem' | null;
  sdqTotalScore: number | null;
  riskScore: number; // 0-100 unified 4D risk score
  
  // Evaluation
  riskLevel: 'high' | 'moderate' | 'low' | 'unknown';
  riskFactors: ('attendance' | 'academic' | 'behavior' | 'sdq' | 'infirmary')[];
  predictedOutcome: string;
  primaryAlertReasonTh: string;
  primaryAlertReasonEn: string;
  
  // Associated history
  recentAbsenceDates: string[];
  recentDemeritNotes: string[];
  failingCourseNames: string[];
  
  // Interventions
  earlyInterventionActions: {
    id: string;
    actionType: 'line_parent_alert' | 'counselor_meeting' | 'remedial_course' | 'official_notice_letter';
    titleTh: string;
    titleEn: string;
    status: 'pending' | 'completed';
    sentAt?: string;
    note?: string;
  }[];
}

interface ExecutiveEarlyWarningViewProps {
  schoolId?: string;
  organizationType?: OrganizationType;
  students?: Student[];
  teachers?: Teacher[];
  attendance?: AttendanceRecord[];
  periodAttendance?: PeriodAttendanceRecord[];
  timetableSlots?: TimetableSlot[];
  leaveRequests?: LeaveRequest[];
  grades?: GradeRecord[];
  courses?: Course[];
  sdqAssessments?: SdqAssessment[];
  behaviorRecords?: BehaviorRecord[];
  infirmaryVisits?: InfirmaryVisit[];
  homeworkSubmissions?: HomeworkSubmission[];
  assignments?: Assignment[];
  remediationLogs?: ExamRemediationLog[];
  featureFlags?: SchoolFeatureFlags;
  lang?: AppLanguage;
  currentRole?: UserRole;
  currentUserName?: string;
  gradingSystem?: GradingSystem;
  onNavigateToTab?: (tab: string) => void;
  onLogIntervention?: (studentName: string, actionTitle: string) => void;
  onCreateRemediationLog?: (payload: {
    studentId: string;
    courseId: string;
    courseCode?: string;
    courseTitleTh?: string;
    remediationType: ExamRemediationType;
    creditedHours: number;
    activityTitle: string;
    notes?: string;
    completedDate?: string;
  }) => Promise<ExamRemediationLog>;
  onDispatchAcademicRiskAlerts?: () => Promise<{
    storedCount: number;
    pushDelivered: number;
    emailSent: number;
    staffNotified: boolean;
    warningsCount: number;
  }>;
}

const EMPTY_STUDENTS: Student[] = [];
const EMPTY_TEACHERS: Teacher[] = [];
const EMPTY_ATTENDANCE: AttendanceRecord[] = [];
const EMPTY_PERIOD_ATTENDANCE: PeriodAttendanceRecord[] = [];
const EMPTY_TIMETABLE_SLOTS: TimetableSlot[] = [];
const EMPTY_LEAVE_REQUESTS: LeaveRequest[] = [];
const EMPTY_GRADES: GradeRecord[] = [];
const EMPTY_COURSES: Course[] = [];
const EMPTY_SDQ_ASSESSMENTS: SdqAssessment[] = [];
const EMPTY_BEHAVIOR_RECORDS: BehaviorRecord[] = [];
const EMPTY_INFIRMARY_VISITS: InfirmaryVisit[] = [];
const EMPTY_HOMEWORK_SUBMISSIONS: HomeworkSubmission[] = [];
const EMPTY_ASSIGNMENTS: Assignment[] = [];
const EMPTY_REMEDIATION_LOGS: ExamRemediationLog[] = [];

export const ExecutiveEarlyWarningView: React.FC<ExecutiveEarlyWarningViewProps> = ({
  schoolId = 'default-school',
  organizationType,
  students = EMPTY_STUDENTS,
  teachers = EMPTY_TEACHERS,
  attendance = EMPTY_ATTENDANCE,
  periodAttendance = EMPTY_PERIOD_ATTENDANCE,
  timetableSlots = EMPTY_TIMETABLE_SLOTS,
  leaveRequests = EMPTY_LEAVE_REQUESTS,
  grades = EMPTY_GRADES,
  courses = EMPTY_COURSES,
  sdqAssessments = EMPTY_SDQ_ASSESSMENTS,
  behaviorRecords = EMPTY_BEHAVIOR_RECORDS,
  infirmaryVisits = EMPTY_INFIRMARY_VISITS,
  homeworkSubmissions = EMPTY_HOMEWORK_SUBMISSIONS,
  assignments = EMPTY_ASSIGNMENTS,
  remediationLogs = EMPTY_REMEDIATION_LOGS,
  featureFlags,
  lang = 'th',
  currentRole = 'super_admin',
  currentUserName,
  gradingSystem = 'thai',
  onNavigateToTab,
  onLogIntervention,
  onCreateRemediationLog,
  onDispatchAcademicRiskAlerts,
}) => {
  const orgType = normalizeOrganizationType(organizationType);
  const orgTerms = useMemo(() => getOrgTerms(orgType, lang), [orgType, lang]);
  const isSchoolOrg = orgType === 'school';
  const resolvedActorName = currentUserName?.trim() || (isSchoolOrg ? 'ผู้อำนวยการสถานศึกษา' : orgTerms.adminLabel);
  // Threshold Configurations
  const [absenceThresholdPct, setAbsenceThresholdPct] = useState<number>(20); // 20% absence => <80% attendance (OBEC standard)
  const [gpaThreshold, setGpaThreshold] = useState<number>(2.0);
  const [demeritThreshold, setDemeritThreshold] = useState<number>(10);
  
  // View persona toggle: Executive Summary vs Teacher Intervention Radar
  const [viewPersona, setViewPersona] = useState<'executive' | 'teacher'>('executive');
  
  // Filters
  const [selectedRiskFilter, setSelectedRiskFilter] = useState<'all' | 'high' | 'moderate' | 'low' | 'unknown'>('all');
  const [selectedFactorFilter, setSelectedFactorFilter] = useState<'all' | 'attendance' | 'academic' | 'behavior' | 'compound'>('all');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modals & Popups
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [activeDetailStudent, setActiveDetailStudent] = useState<EnrichedStudentRiskProfile | null>(null);
  const [officialNoticeStudent, setOfficialNoticeStudent] = useState<EnrichedStudentRiskProfile | null>(null);
  const [interventionNoteInput, setInterventionNoteInput] = useState('');
  const [interventionTypeInput, setInterventionTypeInput] = useState<RiskInterventionRecord['interventionType']>('follow_up_14d');
  const [savedInterventions, setSavedInterventions] = useState<RiskInterventionRecord[]>(() =>
    getSchoolInterventions(schoolId)
  );
  const [isDispatchingExamAlerts, setIsDispatchingExamAlerts] = useState(false);
  const [isDispatchingAcademicRisk, setIsDispatchingAcademicRisk] = useState(false);
  const [remediationTarget, setRemediationTarget] = useState<{ student: Student; course: Course } | null>(null);
  const [remediationType, setRemediationType] = useState<ExamRemediationType>('makeup_class');
  const [remediationHours, setRemediationHours] = useState<number>(2);
  const [remediationTitle, setRemediationTitle] = useState<string>(
    isSchoolOrg ? 'เรียนชดเชยเวลาเรียนแก้ มส.' : `ชดเชยเวลา${orgTerms.periodUnit}`,
  );
  const [remediationNotes, setRemediationNotes] = useState<string>('');
  const [isSavingRemediation, setIsSavingRemediation] = useState(false);

  const alertPolicy = normalizeAttendanceAlertPolicy(featureFlags);
  const examWarningThresholdPercent = alertPolicy.examEligibilityWarningThresholdPercent;
  const msRemediationEnabled = alertPolicy.msRemediationEnabled;
  const academicRiskWarningEnabled = alertPolicy.academicRiskWarningEnabled;
  const todayDateStr = getLocalDateString();

  const examEligibilityWarnings = useMemo(
    () =>
      evaluateSchoolExamEligibilityWarnings({
        students,
        courses,
        timetableSlots,
        attendance,
        periodAttendance,
        leaveRequests,
        remediationLogs: msRemediationEnabled ? remediationLogs : [],
        teachers,
        warningThresholdPercent: examWarningThresholdPercent,
      }),
    [students, courses, timetableSlots, attendance, periodAttendance, leaveRequests, remediationLogs, msRemediationEnabled, teachers, examWarningThresholdPercent],
  );

  const academicRiskWarnings = useMemo(
    () =>
      academicRiskWarningEnabled
        ? evaluateSchoolAcademicRiskWarnings({
            students,
            courses,
            assignments,
            homeworkSubmissions,
            grades,
            teachers,
            timetableSlots,
            todayDateStr,
            missingAssignmentsThreshold: alertPolicy.academicRiskMissingAssignmentsThreshold,
            minScorePercent: alertPolicy.academicRiskMinScorePercent,
          })
        : [],
    [
      academicRiskWarningEnabled,
      students,
      courses,
      assignments,
      homeworkSubmissions,
      grades,
      teachers,
      timetableSlots,
      todayDateStr,
      alertPolicy.academicRiskMissingAssignmentsThreshold,
      alertPolicy.academicRiskMinScorePercent,
    ],
  );

  const handleDispatchAcademicRisk = async () => {
    if (!onDispatchAcademicRiskAlerts || isDispatchingAcademicRisk || academicRiskWarnings.length === 0) return;
    setIsDispatchingAcademicRisk(true);
    try {
      const res = await onDispatchAcademicRiskAlerts();
      setNotificationToast(
        isSchoolOrg
          ? `ส่งแจ้งเตือนเสี่ยงติด ร / งานค้าง ${res.warningsCount} รายการแล้ว (ผู้ปกครอง ${res.storedCount} · Push ${res.pushDelivered} · Email ${res.emailSent})`
          : `ส่งแจ้งเตือนงานค้างและผลประเมิน ${res.warningsCount} รายการแล้ว (${orgTerms.guardian} ${res.storedCount} · Push ${res.pushDelivered} · Email ${res.emailSent})`,
      );
      setTimeout(() => setNotificationToast(null), 5000);
    } catch (error) {
      setNotificationToast(error instanceof Error ? error.message : 'ไม่สามารถส่งแจ้งเตือนความเสี่ยงได้');
      setTimeout(() => setNotificationToast(null), 5000);
    } finally {
      setIsDispatchingAcademicRisk(false);
    }
  };

  const handleDispatchExamEligibilityAlerts = async () => {
    if (isDispatchingExamAlerts || examEligibilityWarnings.length === 0) return;
    setIsDispatchingExamAlerts(true);
    try {
      const todayStr = getLocalDateString();
      const parentItems = examEligibilityWarnings.slice(0, 60).map((item) => {
        const fullName = `${item.student.firstNameTh} ${item.student.lastNameTh}`.trim() || item.student.studentIdNumber;
        const isCritical = item.eligibility.riskTier === 'critical';
        return {
          studentId: item.student.id,
          eventId: `exam-manual:${item.course.id}:${item.eligibility.riskTier}:${todayStr}`,
          date: todayStr,
          title: isCritical
            ? (isSchoolOrg ? `🚨 เตือนด่วนสิทธิ์สอบ (เสี่ยง มส.): ${fullName}` : `🚨 เตือนด่วนเวลาเข้าร่วมต่ำกว่าเกณฑ์: ${fullName}`)
            : `⚠️ เตือนล่วงหน้าเวลาใกล้เกณฑ์: ${fullName}`,
          body:
            `${fullName} (${item.student.gradeLevel}/${item.student.room}) ${orgTerms.course} ${item.course.code} ${item.course.titleTh} ` +
            `เวลา ${item.eligibility.attendancePercent}% (${item.eligibility.attendedHours}/${item.eligibility.totalScheduledHours} ชม.) ` +
            `• เหลือสิทธิ์ขาด/ลาอีก ${item.eligibility.maxAbsentHoursRemaining} ชม. ก่อนต่ำกว่า 80%`,
        };
      });

      for (const item of examEligibilityWarnings.slice(0, 30)) {
        const fullName = `${item.student.firstNameTh} ${item.student.lastNameTh}`.trim() || item.student.studentIdNumber;
        const recipientIds = Array.from(new Set([...item.subjectTeacherIds, ...item.homeroomTeacherIds])).filter(Boolean);
        void sendEduVerseNotification({
          title:
            item.eligibility.riskTier === 'critical'
              ? (isSchoolOrg ? `🚨 เตือนเสี่ยง มส. รายวิชา: ${fullName}` : `🚨 เวลาเข้าร่วมต่ำกว่าเกณฑ์: ${fullName}`)
              : `⚠️ เฝ้าระวังเวลาเข้าร่วม: ${fullName}`,
          body: `${item.course.code} ${item.course.titleTh} • เวลา ${item.eligibility.attendancePercent}% (เหลือ ${item.eligibility.maxAbsentHoursRemaining} ชม.)`,
          category: 'attendance',
          priority: 'urgent',
          tag: `exam-manual:${item.course.id}:${item.student.id}:${todayStr}`,
          dedupeByTag: true,
          schoolId,
          targetUserIds: recipientIds.length > 0 ? recipientIds : undefined,
          targetStudentIds: [item.student.id],
          targetRoles: ['teacher', 'admin', 'super_admin'],
          dispatchRemotePush: true,
          excludeSelf: false,
        }).catch(() => {});
      }

      const criticalCount = examEligibilityWarnings.filter((w) => w.eligibility.riskTier === 'critical').length;
      const warningCount = examEligibilityWarnings.filter((w) => w.eligibility.riskTier === 'warning').length;
      const res = await dispatchExamEligibilityAlertsOnServer({
        schoolId,
        parentItems,
        staffSummary: {
          categoryKey: `exam_eligibility_manual:${todayStr}`,
          dedupeDaily: false,
          title: isSchoolOrg
            ? `🎓 แจ้งเตือนเฝ้าระวังสิทธิ์สอบ (${criticalCount} เสี่ยง มส. / ${warningCount} ใกล้เกณฑ์)`
            : `📋 แจ้งเตือนเฝ้าระวังเวลาเข้าร่วม (${criticalCount} ต่ำกว่าเกณฑ์ / ${warningCount} ใกล้เกณฑ์)`,
          body: examEligibilityWarnings
            .slice(0, 4)
            .map((w) => `${w.student.firstNameTh} ${w.student.lastNameTh} (${w.course.code}: ${w.eligibility.attendancePercent}%)`)
            .join(', '),
        },
      });
      setNotificationToast(
        isSchoolOrg
          ? `ส่งแจ้งเตือนสิทธิ์สอบถึงครูผู้สอน/ครูประจำชั้น และผู้ปกครองแล้ว ${res.storedCount} รายการ (Push ${res.pushDelivered} · Email ${res.emailSent})`
          : `ส่งแจ้งเตือนถึง${orgTerms.leader}/${orgTerms.homeroomLeader} และ${orgTerms.guardian}แล้ว ${res.storedCount} รายการ (Push ${res.pushDelivered} · Email ${res.emailSent})`,
      );
      setTimeout(() => setNotificationToast(null), 5000);
    } catch (error) {
      setNotificationToast(error instanceof Error ? error.message : 'ไม่สามารถส่งแจ้งเตือนสิทธิ์สอบได้');
      setTimeout(() => setNotificationToast(null), 5000);
    } finally {
      setIsDispatchingExamAlerts(false);
    }
  };

  React.useEffect(() => {
    setSavedInterventions(getSchoolInterventions(schoolId));
    const onUpdated = (evt: Event) => {
      const detail = (evt as CustomEvent<{ schoolId?: string }>).detail;
      if (!detail?.schoolId || detail.schoolId === schoolId) {
        setSavedInterventions(getSchoolInterventions(schoolId));
      }
    };
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, onUpdated);
  }, [schoolId]);

  // Course map for quick name resolution
  const courseMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of courses) {
      map.set(c.id, lang === 'th' ? c.titleTh : c.titleEn);
    }
    return map;
  }, [courses, lang]);

  // Compute Enriched Risk Profiles based on real data & dynamic thresholds
  const computedProfiles = useMemo<EnrichedStudentRiskProfile[]>(() => {
    if (students.length === 0) return [];

    const attendanceMinRate = 100 - absenceThresholdPct;

    return students.map((stu): EnrichedStudentRiskProfile => {
      // 1. Attendance Analysis
      const attendanceByDate = new Map<string, AttendanceRecord>();
      attendance
        .filter(a => a.studentId === stu.id && a.recordType !== 'check_out')
        .forEach((record) => {
          if (!attendanceByDate.has(record.date)) attendanceByDate.set(record.date, record);
        });
      const countedAttendance = [...attendanceByDate.values()]
        .filter(record => record.status === 'present' || record.status === 'late' || record.status === 'absent');
      const hasAttendanceData = countedAttendance.length > 0;
      const absenceCount = hasAttendanceData
        ? countedAttendance.filter(a => a.status === 'absent').length
        : null;
      const lateCount = hasAttendanceData
        ? countedAttendance.filter(a => a.status === 'late').length
        : null;
      const presentCount = countedAttendance.filter(a => a.status === 'present').length;
      const attendanceRate = hasAttendanceData
        ? Math.min(100, Math.max(0, Math.round(((presentCount + ((lateCount || 0) * 0.5)) / countedAttendance.length) * 100)))
        : null;
      const recentAbsenceDates: string[] = [];
      countedAttendance
        .filter(a => a.status === 'absent' || a.status === 'late')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5)
        .forEach(a => recentAbsenceDates.push(`${a.date} (${a.status === 'absent' ? 'ขาด' : 'สาย'})`));

      // 2. Academic Scores Analysis
      const stuGrades = grades.filter(g => g.studentId === stu.id);
      let avgScore: number | null = null;
      let failingCoursesCount: number | null = null;
      const failingCourseNames: string[] = [];

      if (stuGrades.length > 0) {
        const totalPoints = stuGrades.reduce((acc, g) => acc + g.totalScore, 0);
        avgScore = Math.round(totalPoints / stuGrades.length);
        failingCoursesCount = 0;

        stuGrades.forEach(g => {
          const score = g.totalScore;
          if (calculateGrade(score, gradingSystem).point === 0) {
            failingCoursesCount = (failingCoursesCount ?? 0) + 1;
            const cName = courseMap.get(g.courseId) || `วิชา ${g.courseId}`;
            failingCourseNames.push(cName);
          }
        });
      }

      const stuHomework = homeworkSubmissions.filter(h => h.studentId === stu.id);
      const homeworkRate: number | null = stuHomework.length > 0
        ? Math.round((stuHomework.filter(h => h.status === 'submitted' || h.status === 'graded').length / stuHomework.length) * 100)
        : null;

      // 3. Behavior Infractions & Demerits Analysis
      const stuBehaviors = behaviorRecords.filter(b => b.studentId === stu.id);
      let demeritPoints = 0;
      let demeritCount = 0;
      const recentDemeritNotes: string[] = [];

      stuBehaviors.forEach(b => {
        if (b.type === 'demerit') {
          demeritCount++;
          demeritPoints += Math.abs(b.points);
          recentDemeritNotes.push(`${b.category}: ${b.notes || 'หักคะแนนพฤติกรรม'} (-${Math.abs(b.points)})`);
        }
      });

      // 4. SDQ Psychological Screening + Infirmary Visit Frequency
      const stuSdq = sdqAssessments.find(s => s.studentId === stu.id);
      let sdqRiskStatus: 'normal' | 'risk' | 'problem' | null = null;
      let sdqTotalScore: number | null = null;

      if (stuSdq) {
        sdqRiskStatus = stuSdq.overallStatus;
        sdqTotalScore = stuSdq.totalDifficultiesScore;
      }

      const stuInfirmaryVisits = infirmaryVisits.filter(v => v.studentId === stu.id).length;

      const academicSummary = calculateStudentAcademicSummary({
        student: stu,
        courses,
        grades,
        gradingSystem,
      });
      const realGpa = academicSummary.hasRecordedGrades && academicSummary.gpax !== null ? academicSummary.gpax : null;
      const effectiveGpa = realGpa ?? 0;

      // 5. Evaluate 4D Multi-Factor Risks + Unified 0-100 Score
      const riskFactors: ('attendance' | 'academic' | 'behavior' | 'sdq' | 'infirmary')[] = [];
      let riskScore = 0;
      if (attendanceRate !== null && attendanceRate < attendanceMinRate) {
        riskFactors.push('attendance');
        riskScore += Math.min(35, Math.max(15, (attendanceMinRate - attendanceRate) * 2 + 15));
      }
      if ((realGpa !== null && realGpa < gpaThreshold) || (avgScore !== null && avgScore < 50) || (failingCoursesCount !== null && failingCoursesCount > 0)) {
        riskFactors.push('academic');
        riskScore += Math.min(30, 12 + (failingCoursesCount || 1) * 8);
      }
      if (demeritPoints >= demeritThreshold) {
        riskFactors.push('behavior');
        riskScore += Math.min(20, 8 + demeritPoints);
      }
      if (sdqRiskStatus !== null && sdqRiskStatus !== 'normal') {
        riskFactors.push('sdq');
        riskScore += sdqRiskStatus === 'problem' ? 20 : 12;
      }
      if (stuInfirmaryVisits >= 3) {
        riskFactors.push('infirmary');
        riskScore += Math.min(15, stuInfirmaryVisits * 4);
      }
      riskScore = Math.min(100, Math.round(riskScore));

      // Risk Level Determination
      let riskLevel: 'high' | 'moderate' | 'low' | 'unknown' = 'low';
      let outcome = 'ปลอดภัยตามเกณฑ์ปกติ';
      let primaryReasonTh = 'ผลการเรียนและสถิติเวลาเรียนผ่านเกณฑ์มาตรฐาน';
      let primaryReasonEn = 'On track with attendance and academic standards';

      if (attendanceRate !== null && attendanceRate < attendanceMinRate && riskFactors.length >= 2) {
        riskLevel = 'high';
        outcome = isSchoolOrg
          ? 'วิกฤตพหุมิติ (เสี่ยง มส. + ผลการเรียนตกต่ำ)'
          : 'ความเสี่ยงพหุมิติ (เวลาปฏิบัติงาน + ผลประเมินต่ำ)';
        primaryReasonTh = failingCoursesCount === null
          ? `อัตราการมา${isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}จากรายการที่บันทึก ${attendanceRate}% ต่ำกว่าเกณฑ์ ${attendanceMinRate}% และพบปัจจัยเสี่ยงอื่น`
          : `อัตราการมา${isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}จากรายการที่บันทึก ${attendanceRate}% ต่ำกว่าเกณฑ์ ${attendanceMinRate}% และไม่ผ่านเกณฑ์ ${failingCoursesCount} รายการ`;
        primaryReasonEn = failingCoursesCount === null
          ? `Recorded attendance ${attendanceRate}% is below ${attendanceMinRate}% with other risk factors`
          : `Recorded attendance ${attendanceRate}% is below ${attendanceMinRate}% and ${failingCoursesCount} items are below threshold`;
      } else if (attendanceRate !== null && attendanceRate < attendanceMinRate) {
        riskLevel = 'high';
        outcome = isSchoolOrg
          ? 'เสี่ยงหมดสิทธิ์สอบ (มส. เวลาเรียนไม่พอ)'
          : 'เวลาเข้าร่วม/ปฏิบัติงานต่ำกว่าเกณฑ์';
        primaryReasonTh = `อัตราการมา${isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}จากรายการที่บันทึก ${attendanceRate}% ต่ำกว่าเกณฑ์ขั้นต่ำ ${attendanceMinRate}%`;
        primaryReasonEn = `Recorded attendance rate ${attendanceRate}% is below the configured ${attendanceMinRate}% threshold`;
      } else if ((realGpa !== null && realGpa < 1.8) || (failingCoursesCount !== null && failingCoursesCount >= 2)) {
        riskLevel = 'high';
        outcome = isSchoolOrg ? 'ผลการเรียนต่ำกว่าเกณฑ์' : `${orgTerms.evaluation}ต่ำกว่าเกณฑ์`;
        primaryReasonTh = isSchoolOrg
          ? `เกรดเฉลี่ย ${effectiveGpa.toFixed(2)} หรือผลคะแนนรายวิชาต่ำกว่าเกณฑ์`
          : `คะแนนประเมินเฉลี่ย ${effectiveGpa.toFixed(2)} ต่ำกว่าเกณฑ์`;
        primaryReasonEn = `Score ${effectiveGpa.toFixed(2)} is below the configured threshold`;
      } else if (riskFactors.length > 0) {
        riskLevel = 'moderate';
        outcome = 'กลุ่มเฝ้าระวัง (ต้องการการดูแลเชิงรุก)';
        primaryReasonTh = demeritPoints >= demeritThreshold 
          ? `ถูกตัดคะแนนวินัย/พฤติกรรมสะสม ${demeritPoints} คะแนน`
          : sdqRiskStatus !== null && sdqRiskStatus !== 'normal'
          ? (isSchoolOrg ? 'ผลคัดกรองสุขภาพจิต SDQ บ่งชี้ความเครียด/ความยากลำบาก' : 'ผลประเมินสวัสดิภาพบ่งชี้ว่าควรติดตามดูแลใกล้ชิด')
          : `ผลประเมินเฉลี่ย ${effectiveGpa.toFixed(2)} มีแนวโน้มลดลง`;
        primaryReasonEn = 'Moderate risk requiring supervisor follow-up';
      } else if (attendanceRate === null || failingCoursesCount === null) {
        riskLevel = 'unknown';
        outcome = 'ข้อมูลไม่เพียงพอสำหรับสรุประดับความเสี่ยง';
        primaryReasonTh = `ยังไม่มีข้อมูลเวลาปฏิบัติงานหรือผลประเมินครบถ้วน จึงไม่จัด${orgTerms.member}เป็นกลุ่มปกติ`;
        primaryReasonEn = 'Attendance or evaluation data is missing; risk status cannot be determined.';
      }

      return {
        studentId: stu.id,
        studentName: `${stu.firstNameTh} ${stu.lastNameTh}`,
        studentRoom: stu.room,
        studentNumber: stu.studentIdNumber || stu.id.replace('stu-', ''),
        avatarUrl: stu.avatarUrl || null,
        gpa: effectiveGpa,
        attendanceRate,
        absenceCount,
        lateCount,
        midtermAverageScore: avgScore,
        failingCoursesCount,
        homeworkCompletionRate: homeworkRate,
        demeritPoints,
        demeritCount,
        infirmaryVisitsCount: stuInfirmaryVisits,
        sdqRiskStatus,
        sdqTotalScore,
        riskScore,
        riskLevel,
        riskFactors,
        predictedOutcome: outcome,
        primaryAlertReasonTh: primaryReasonTh,
        primaryAlertReasonEn: primaryReasonEn,
        recentAbsenceDates,
        recentDemeritNotes,
        failingCourseNames,
        earlyInterventionActions: [
          {
            id: `act-${stu.id}-1`,
            actionType: 'line_parent_alert',
            titleTh: isSchoolOrg ? 'นัดพบผู้ปกครอง / ติดต่อครอบครัว' : `ติดต่อประสาน${orgTerms.guardian}`,
            titleEn: isSchoolOrg ? 'Parent Meeting / Contact' : `Contact ${orgTerms.guardian}`,
            status: 'pending'
          },
          {
            id: `act-${stu.id}-2`,
            actionType: 'counselor_meeting',
            titleTh: isSchoolOrg ? 'แผนเยี่ยมบ้าน & แนะแนว' : 'นัดพูดคุย & วางแผนพัฒนา',
            titleEn: isSchoolOrg ? 'Home Visit & Counselor Plan' : 'Coaching & Counseling Plan',
            status: 'pending'
          },
          {
            id: `act-${stu.id}-3`,
            actionType: 'remedial_course',
            titleTh: isSchoolOrg ? 'ติวซ่อมเสริม & ติดตาม 14 วัน' : 'แผนพัฒนา & ติดตาม 14 วัน',
            titleEn: isSchoolOrg ? 'Remedial & 14-Day Follow-up' : '14-Day Follow-up Plan',
            status: 'pending'
          },
          {
            id: `act-${stu.id}-4`,
            actionType: 'official_notice_letter',
            titleTh: isSchoolOrg ? 'ร่างหนังสือติดตามเวลาเรียน (มส.)' : 'ร่างหนังสือติดตามเวลาปฏิบัติงาน',
            titleEn: isSchoolOrg ? 'Print Official Notice Letter (มส.)' : 'Print Attendance Notice Draft',
            status: 'pending'
          }
        ]
      };
    }).sort((a, b) => b.riskScore - a.riskScore);
  }, [students, attendance, grades, courses, sdqAssessments, behaviorRecords, infirmaryVisits, homeworkSubmissions, absenceThresholdPct, gpaThreshold, demeritThreshold, courseMap, lang, gradingSystem, isSchoolOrg, orgTerms]);

  // Profiles State
  const [profiles, setProfiles] = useState<EnrichedStudentRiskProfile[]>(computedProfiles);
  const lastSyncedComputedProfilesRef = useRef<EnrichedStudentRiskProfile[]>(computedProfiles);

  React.useEffect(() => {
    if (lastSyncedComputedProfilesRef.current === computedProfiles) return;
    lastSyncedComputedProfilesRef.current = computedProfiles;
    setProfiles(computedProfiles);
  }, [computedProfiles]);

  // Dynamic Room List
  const availableRooms = useMemo(() => {
    return Array.from(new Set(profiles.map(p => p.studentRoom).filter(Boolean))).sort();
  }, [profiles]);

  // Aggregate Key Performance Indicators (KPIs)
  const totalStudents = profiles.length;
  const highRiskCount = profiles.filter(p => p.riskLevel === 'high').length;
  const moderateRiskCount = profiles.filter(p => p.riskLevel === 'moderate').length;
  const lowRiskCount = profiles.filter(p => p.riskLevel === 'low').length;
  const unknownRiskCount = profiles.filter(p => p.riskLevel === 'unknown').length;
  
  const attendanceDangerCount = profiles.filter(p => p.riskFactors.includes('attendance')).length;
  const academicDangerCount = profiles.filter(p => p.riskFactors.includes('academic')).length;
  const behaviorDangerCount = profiles.filter(p => p.riskFactors.includes('behavior')).length;
  const sdqDangerCount = profiles.filter(p => p.riskFactors.includes('sdq')).length;
  const compoundRiskCount = profiles.filter(p => p.riskFactors.length >= 2).length;

  const totalInterventionsTaken = profiles.reduce(
    (acc, p) => acc + p.earlyInterventionActions.filter(a => a.status === 'completed').length, 
    0
  );

  // Room by Room Risk Breakdown for Chart
  const roomRiskBreakdown = useMemo(() => {
    const map = new Map<string, { total: number; high: number; moderate: number }>();
    profiles.forEach(p => {
      const room = p.studentRoom || 'ทั่วไป';
      if (!map.has(room)) {
        map.set(room, { total: 0, high: 0, moderate: 0 });
      }
      const entry = map.get(room)!;
      entry.total++;
      if (p.riskLevel === 'high') entry.high++;
      else if (p.riskLevel === 'moderate') entry.moderate++;
    });
    return Array.from(map.entries()).map(([room, counts]) => ({
      room,
      ...counts,
      riskRate: Math.round(((counts.high + counts.moderate) / (counts.total || 1)) * 100)
    })).sort((a, b) => b.riskRate - a.riskRate);
  }, [profiles]);

  // Filtered List
  const filteredProfiles = useMemo(() => {
    return profiles.filter(p => {
      // Risk level filter
      if (selectedRiskFilter !== 'all' && p.riskLevel !== selectedRiskFilter) return false;
      
      // Factor filter
      if (selectedFactorFilter === 'attendance' && !p.riskFactors.includes('attendance')) return false;
      if (selectedFactorFilter === 'academic' && !p.riskFactors.includes('academic')) return false;
      if (selectedFactorFilter === 'behavior' && (!p.riskFactors.includes('behavior') && !p.riskFactors.includes('sdq'))) return false;
      if (selectedFactorFilter === 'compound' && p.riskFactors.length < 2) return false;

      // Room filter
      if (selectedRoomFilter !== 'all' && p.studentRoom !== selectedRoomFilter) return false;

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          p.studentName.toLowerCase().includes(q) ||
          p.studentRoom.toLowerCase().includes(q) ||
          (p.studentNumber && p.studentNumber.toLowerCase().includes(q)) ||
          p.predictedOutcome.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [profiles, selectedRiskFilter, selectedFactorFilter, selectedRoomFilter, searchQuery]);

  // Action Handler: Execute 1-Click Intervention
  const handleTriggerAction = (
    studentId: string, 
    actionId: string, 
    actionType: EnrichedStudentRiskProfile['earlyInterventionActions'][0]['actionType'], 
    studentName: string,
    customNote?: string
  ) => {
    const student = profiles.find(p => p.studentId === studentId);
    const action = student?.earlyInterventionActions.find(a => a.id === actionId);
    if (!student || !action || action.status === 'completed') return;

    if (actionType === 'official_notice_letter') {
      if (student.attendanceRate === null || student.absenceCount === null) {
        setNotificationToast('ยังไม่มีข้อมูลเวลาเรียนเพียงพอสำหรับสร้างหนังสือแจ้งเตือน');
        setTimeout(() => setNotificationToast(null), 3500);
        return;
      }
      if (student.attendanceRate >= 100 - absenceThresholdPct) {
        setNotificationToast('ข้อมูลเวลาเรียนยังไม่เข้าเกณฑ์สำหรับหนังสือแจ้งเตือน');
        setTimeout(() => setNotificationToast(null), 3500);
        return;
      }
      setOfficialNoticeStudent(student);
      return;
    }

    const mappedType: RiskInterventionRecord['interventionType'] =
      actionType === 'line_parent_alert'
        ? 'parent_meeting'
        : actionType === 'counselor_meeting'
          ? 'home_visit'
          : 'follow_up_14d';

    const newLog = addSchoolIntervention(schoolId, {
      studentId,
      studentName,
      interventionType: mappedType,
      titleTh: action.titleTh,
      notes: customNote?.trim() || `เปิดบันทึกติดตามเคส (${action.titleTh})`,
      ownerName: resolvedActorName,
      followUpDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      status: 'in_progress',
    });
    setSavedInterventions((prev) => [newLog, ...prev]);
    onLogIntervention?.(studentName, action.titleTh);

    const nowTime = new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

    const updateAction = (profile: EnrichedStudentRiskProfile): EnrichedStudentRiskProfile => ({
      ...profile,
      earlyInterventionActions: profile.earlyInterventionActions.map((item) => item.id === actionId
        ? {
            ...item,
            status: 'completed',
            sentAt: `บันทึกเมื่อ ${nowTime}`,
            note: customNote || item.note,
          }
        : item),
    });

    setProfiles(prev => prev.map(profile => profile.studentId === studentId ? updateAction(profile) : profile));

    if (activeDetailStudent && activeDetailStudent.studentId === studentId) {
      setActiveDetailStudent(prev => prev ? updateAction(prev) : null);
    }

    setNotificationToast(`บันทึกเคสช่วยเหลือของ ${studentName} (${action.titleTh}) ลงแฟ้ม${orgTerms.orgUnit}เรียบร้อย`);
    setTimeout(() => setNotificationToast(null), 3500);
  };

  // Show high-risk students for individual, verified follow-up.
  const handleShowHighRisk = () => {
    setSelectedRiskFilter('high');
    setSelectedFactorFilter('all');
    setSelectedRoomFilter('all');
    setSearchQuery('');
  };

  // Export Executive Early Warning Report to CSV with UTF-8 BOM
  const handleExportCsv = () => {
    const headers = [
      'เลขประจำตัว',
      'ชื่อ-นามสกุล',
      'ห้อง/ชั้น',
      'ระดับความเสี่ยง',
      'อัตราการมาเรียนจากรายการที่บันทึก (%)',
      'จำนวนวันขาดเรียน',
      'เกรดเฉลี่ย (GPA)',
      'คะแนนรวมเฉลี่ยรายวิชา',
      'จำนวนวิชาไม่ผ่าน',
      'คะแนนตัดพฤติกรรม',
      'ผลคัดกรอง SDQ',
      'ปัจจัยความเสี่ยง',
      'การพยากรณ์ผลการเรียน',
      'สถานะมาตรการช่วยเหลือ'
    ];

    const rows = filteredProfiles.map(p => [
      `"${p.studentNumber || p.studentId}"`,
      `"${p.studentName}"`,
      p.studentRoom,
      p.riskLevel === 'high' ? 'วิกฤต (High)' : p.riskLevel === 'moderate' ? 'ปานกลาง (Moderate)' : p.riskLevel === 'low' ? 'ปกติ (Low)' : 'ข้อมูลไม่ครบ (Unknown)',
      p.attendanceRate === null ? 'ไม่มีข้อมูล' : `${p.attendanceRate}%`,
      p.absenceCount ?? 'ไม่มีข้อมูล',
      p.gpa.toFixed(2),
      p.midtermAverageScore ?? 'ไม่มีข้อมูล',
      p.failingCoursesCount ?? 'ไม่มีข้อมูล',
      p.demeritPoints,
      p.sdqRiskStatus === 'problem' ? 'มีปัญหา' : p.sdqRiskStatus === 'risk' ? 'เสี่ยง' : p.sdqRiskStatus === 'normal' ? 'ปกติ' : 'ไม่มีข้อมูล',
      `"${p.riskFactors.join(', ')}"`,
      `"${p.predictedOutcome}"`,
      `"${p.earlyInterventionActions.map(a => `${a.titleTh}: ${a.status}`).join('; ')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `obec_early_warning_at_risk_report_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`${getModuleTone('executive_warning')} h-full flex flex-col min-h-0 overflow-hidden space-y-2.5`}>
      {/* Toast Notification */}
      {notificationToast && (
        <div className="fixed top-16 right-6 z-50 p-3.5 rounded-2xl bg-slate-900 text-white shadow-2xl border border-slate-700 flex items-center gap-2.5 animate-in slide-in-from-top-2 max-w-md">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <p className="text-xs font-semibold leading-relaxed">{notificationToast}</p>
        </div>
      )}

      {/* 1. COMPACT UNBOXED TITLE + THRESHOLD BAR */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div className="min-w-0 flex items-center gap-2.5">
          <span className="tone-chip w-8 h-8 rounded-xl shrink-0">
            <FutureNavIcon tab="executive_warning" size={18} active />
          </span>
          <h2 className="text-sm sm:text-base font-bold tracking-tight text-[var(--color-text-title)] truncate">
            {isSchoolOrg
              ? (lang === 'th' ? 'ศูนย์เฝ้าระวังกลุ่มเสี่ยง (มส./ร./0)' : 'Executive Early Warning Radar')
              : orgTerms.earlyWarningTitle}
          </h2>
        </div>

        {/* Persona Switcher & Absence Threshold Inline */}
        <div className="flex flex-wrap items-center gap-1.5 ml-auto">
          <div className="seg-tab-group">
            <button
              type="button"
              data-active={viewPersona === 'executive'}
              onClick={() => setViewPersona('executive')}
              className="seg-tab-btn flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5" />
              <span>{lang === 'th' ? 'ภาพรวมผู้บริหาร' : 'Executive Overview'}</span>
            </button>
            <button
              type="button"
              data-active={viewPersona === 'teacher'}
              onClick={() => setViewPersona('teacher')}
              className="seg-tab-btn flex items-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isSchoolOrg ? (lang === 'th' ? 'มาตรการครูประจำชั้น' : 'Advisor Intervention') : (lang === 'th' ? `มาตรการ${orgTerms.homeroomLeader}` : 'Supervisor Intervention')}</span>
            </button>
          </div>

          <div className="bg-[var(--color-card)] border border-[var(--color-border)] px-2 py-0.5 rounded-lg flex items-center gap-1.5 text-xs">
            <SlidersHorizontal className="w-3.5 h-3.5 tone-text shrink-0" />
            <span className="text-[var(--color-text-muted)] font-medium hidden sm:inline">{lang === 'th' ? 'เกณฑ์ขาด:' : 'Absence:'}</span>
            <div className="seg-tab-group">
              {[15, 20, 25].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  data-active={absenceThresholdPct === pct}
                  onClick={() => setAbsenceThresholdPct(pct)}
                  className="seg-tab-btn px-2 py-0.5 text-[11px] font-bold"
                  title={pct === 20 ? (isSchoolOrg ? 'เกณฑ์ สพฐ. มาตรฐาน (เวลาเรียนต่ำกว่า 80%)' : 'เกณฑ์มาตรฐานองค์กร (เวลาเข้าร่วมต่ำกว่า 80%)') : undefined}
                >
                  &gt;{pct}%{pct === 20 && isSchoolOrg ? ' (มส.)' : ''}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. 4-CARD EXECUTIVE KPI RADAR STRIP (Hairline Grid) */}
      <div className="saas-kpi-strip shrink-0 overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-border)]">
          {/* 1. Critical High Risk */}
          <div className="saas-kpi-cell flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-rose-700 dark:text-rose-400 truncate">
                {lang === 'th' ? 'เสี่ยงวิกฤต (High Risk)' : 'Critical Risk'}
              </span>
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold tabular-nums text-rose-700 dark:text-rose-300">
                {highRiskCount}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">/ {totalStudents}</span>
              </h3>
              <p className="text-[10px] text-[var(--color-text-muted)] font-medium truncate tabular-nums">
                {lang === 'th'
                  ? `${isSchoolOrg ? 'เสี่ยงหมดสิทธิ์สอบ' : 'ความเสี่ยงสูง'} · ติดตามแล้ว ${totalInterventionsTaken} ครั้ง`
                  : `High risk · ${totalInterventionsTaken} follow-ups`}
              </p>
            </div>
          </div>

          {/* 2. Attendance Hazard */}
          <div className="saas-kpi-cell flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-700 dark:text-amber-400 truncate">
                {lang === 'th' ? `ขาด${isSchoolOrg ? 'เรียน' : ''} > ${absenceThresholdPct}%` : `Absence > ${absenceThresholdPct}%`}
              </span>
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold tabular-nums text-[var(--color-text-title)]">
                {attendanceDangerCount}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">{lang === 'th' ? 'คน' : 'members'}</span>
              </h3>
              <p className="text-[10px] text-[var(--color-text-muted)] font-medium truncate tabular-nums">
                {lang === 'th' ? `เวลา${isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}ต่ำกว่าเกณฑ์ ${100 - absenceThresholdPct}%` : `Below ${100 - absenceThresholdPct}% attendance`}
              </p>
            </div>
          </div>

          {/* 3. Academic Hazard */}
          <div className="saas-kpi-cell flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 truncate">
                {isSchoolOrg ? (lang === 'th' ? 'ผลสัมฤทธิ์ตกต่ำ' : 'Academic Hazard') : (lang === 'th' ? `${orgTerms.evaluation}ต่ำกว่าเกณฑ์` : 'Performance Hazard')}
              </span>
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold tabular-nums text-[var(--color-text-title)]">
                {academicDangerCount}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">{lang === 'th' ? 'คน' : 'members'}</span>
              </h3>
              <p className="text-[10px] text-[var(--color-text-muted)] font-medium truncate">
                {isSchoolOrg ? (lang === 'th' ? 'GPA < 2.00 หรือสอบตก' : 'GPA < 2.00 or failing marks') : (lang === 'th' ? 'คะแนนประเมินต่ำกว่าเกณฑ์' : 'Below KPI threshold')}
              </p>
            </div>
          </div>

          {/* 4. Behavior / SDQ Hazard */}
          <div className="saas-kpi-cell flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-purple-700 dark:text-purple-400 truncate">
                {isSchoolOrg ? (lang === 'th' ? 'พฤติกรรม & SDQ' : 'Behavior & SDQ') : orgTerms.careTitle}
              </span>
              <Activity className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            </div>
            <div>
              <h3 className="text-2xl font-extrabold tabular-nums text-[var(--color-text-title)]">
                {behaviorDangerCount + sdqDangerCount}{' '}
                <span className="text-xs font-normal text-[var(--color-text-muted)]">{lang === 'th' ? 'คน' : 'members'}</span>
              </h3>
              <p className="text-[10px] text-[var(--color-text-muted)] font-medium truncate">
                {isSchoolOrg ? (lang === 'th' ? 'ตัดคะแนน ≥ 10 หรือ SDQ เสี่ยง' : 'Demerits >= 10 or SDQ stress') : (lang === 'th' ? 'ตัดคะแนนวินัย ≥ 10 หรือเฝ้าระวัง' : 'Conduct >= 10 or wellness watch')}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2.5 EXAM ELIGIBILITY EARLY-WARNING (<80% / NEAR RISK)    */}
      {/* ======================================================== */}
      {examEligibilityWarnings.length > 0 && (() => {
        const criticalItems = examEligibilityWarnings.filter((w) => w.eligibility.riskTier === 'critical');
        const warningItems = examEligibilityWarnings.filter((w) => w.eligibility.riskTier === 'warning');
        return (
          <div className="shrink-0 p-3.5 rounded-2xl bg-[var(--color-card)] border border-amber-300/70 dark:border-amber-800 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                    {isSchoolOrg
                      ? (lang === 'th'
                          ? 'ระบบเฝ้าระวังสิทธิ์สอบรายวิชาอัตโนมัติ (คำนวณจากเช็คชื่อรายคาบ + ใบลาอนุมัติ)'
                          : 'Course Exam Eligibility Early Warning (Period Logs + Approved Leaves)')
                      : (lang === 'th'
                          ? `ระบบเฝ้าระวังเวลาเข้าร่วมอัตโนมัติ (คำนวณจากเช็คชื่อราย${orgTerms.periodUnit} + ใบลาอนุมัติ)`
                          : 'Automatic Attendance Eligibility Monitor')}
                  </h3>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {isSchoolOrg ? 'เสี่ยง มส. (<80%):' : 'ต่ำกว่าเกณฑ์ (<80%):'}{' '}
                    <strong className="text-rose-700 dark:text-rose-300">{criticalItems.length}</strong> รายการ ·
                    เตือนล่วงหน้า (&lt;{examWarningThresholdPercent}%): <strong className="text-amber-700 dark:text-amber-300">{warningItems.length}</strong> รายการ
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDispatchingExamAlerts}
                onClick={() => void handleDispatchExamEligibilityAlerts()}
                className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {isDispatchingExamAlerts ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                <span>{isSchoolOrg ? (lang === 'th' ? 'แจ้งเตือนครูผู้สอน ครูประจำชั้น & ผู้ปกครอง' : 'Notify Teachers & Parents') : `แจ้งเตือน${orgTerms.leader} & ${orgTerms.guardian}`}</span>
              </button>
            </div>

            <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
              {examEligibilityWarnings.slice(0, 20).map((item) => (
                <div key={`${item.course.id}-${item.student.id}`} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-[var(--color-text-title)]">
                      {item.student.firstNameTh} {item.student.lastNameTh}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--color-text-muted)]">
                      ({item.student.gradeLevel}/{item.student.room}) · {orgTerms.course} {item.course.code} {item.course.titleTh}
                    </span>
                    <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                      {orgTerms.leader}: {item.subjectTeacherNames.join(', ') || '-'} · {orgTerms.homeroomLeader}: {item.homeroomTeacherNames.join(', ') || '-'}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="text-[11px] font-mono text-[var(--color-text-body)]">
                      ขาด {item.eligibility.absentPeriodsCount} / ลา {item.eligibility.approvedLeavePeriodsCount} · เหลือ {item.eligibility.maxAbsentHoursRemaining} ชม.
                    </span>
                    {msRemediationEnabled && item.eligibility.remediatedHours > 0 && (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
                        ชดเชยแล้ว +{item.eligibility.remediatedHours} ชม.
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        item.eligibility.riskTier === 'critical'
                          ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                          : 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      {item.eligibility.riskTier === 'critical'
                        ? `${isSchoolOrg ? 'มส.' : 'ต่ำกว่าเกณฑ์'} (${item.eligibility.attendancePercent}%)`
                        : `เตือนล่วงหน้า (${item.eligibility.attendancePercent}%)`}
                    </span>
                    {msRemediationEnabled && onCreateRemediationLog && (
                      <button
                        type="button"
                        onClick={() => {
                          setRemediationType('makeup_class');
                          setRemediationHours(Math.max(1, item.eligibility.absentPeriodsCount || 2));
                          setRemediationTitle(isSchoolOrg ? 'เรียนชดเชยเวลาเรียนแก้ มส.' : `ชดเชยเวลา${orgTerms.periodUnit}`);
                          setRemediationNotes('');
                          setRemediationTarget({ student: item.student, course: item.course });
                        }}
                        className="px-2 py-0.5 rounded-md border border-emerald-400/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
                      >
                        {isSchoolOrg ? '+ ซ่อมเสริม มส.' : '+ บันทึกชดเชย'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* 2.6 ACADEMIC RISK EARLY-WARNING (เสี่ยง ร / งานค้างส่ง)   */}
      {/* ======================================================== */}
      {academicRiskWarningEnabled && academicRiskWarnings.length > 0 && (() => {
        const criticalAcademic = academicRiskWarnings.filter((w) => w.risk.riskTier === 'critical');
        const warningAcademic = academicRiskWarnings.filter((w) => w.risk.riskTier === 'warning');
        return (
          <div className="shrink-0 p-3.5 rounded-2xl bg-[var(--color-card)] border border-rose-300/70 dark:border-rose-800 shadow-xs space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
                <div>
                  <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                    {isSchoolOrg
                      ? (lang === 'th' ? 'เฝ้าระวังเสี่ยงติด ร / งานค้างส่ง & คะแนนเก็บไม่ครบ' : 'Coursework & Grade "ร" Early Warning')
                      : (lang === 'th' ? `เฝ้าระวัง${orgTerms.task}ค้างส่ง & คะแนนประเมินไม่ครบ` : 'Pending Tasks & Score Risk Warning')}
                  </h3>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {isSchoolOrg ? 'เสี่ยงติด ร วิกฤต:' : 'ความเสี่ยงสูง:'}{' '}
                    <strong className="text-rose-700 dark:text-rose-300">{criticalAcademic.length}</strong> รายการ ·
                    เฝ้าระวังงานค้าง/คะแนน (&lt;{alertPolicy.academicRiskMinScorePercent}%): <strong className="text-amber-700 dark:text-amber-300">{warningAcademic.length}</strong> รายการ
                  </p>
                </div>
              </div>
              {onDispatchAcademicRiskAlerts && (
                <button
                  type="button"
                  disabled={isDispatchingAcademicRisk}
                  onClick={() => void handleDispatchAcademicRisk()}
                  className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {isDispatchingAcademicRisk ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>{isSchoolOrg ? (lang === 'th' ? 'ส่งแจ้งเตือนครูและผู้ปกครอง' : 'Notify Teachers & Parents') : `ส่งแจ้งเตือน${orgTerms.leader}และ${orgTerms.guardian}`}</span>
                </button>
              )}
            </div>

            <div className="max-h-44 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]">
              {academicRiskWarnings.slice(0, 20).map((item) => (
                <div key={`acad-${item.course.id}-${item.student.id}`} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <span className="font-bold text-[var(--color-text-title)]">
                      {item.student.firstNameTh} {item.student.lastNameTh}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[var(--color-text-muted)]">
                      ({item.student.gradeLevel}/{item.student.room}) · {orgTerms.course} {item.course.code} {item.course.titleTh}
                    </span>
                    <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                      {item.risk.reasonsTh.join(' • ')}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.risk.formativeScorePercent !== null && (
                      <span className="text-[11px] font-mono text-[var(--color-text-body)]">
                        คะแนนเก็บ {item.risk.formativeScorePercent}%
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                        item.risk.riskTier === 'critical'
                          ? 'bg-rose-100 dark:bg-rose-950/60 border-rose-300 dark:border-rose-700 text-rose-800 dark:text-rose-200'
                          : 'bg-amber-100 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      {item.risk.riskTier === 'critical'
                        ? `${isSchoolOrg ? 'เสี่ยง ร' : 'เสี่ยงสูง'} (ค้าง ${item.risk.missingAssignmentsCount})`
                        : `เฝ้าระวัง (ค้าง ${item.risk.missingAssignmentsCount})`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* 3. EXECUTIVE VISUAL COMPARISON (ROOM BREAKDOWN)          */}
      {/* ======================================================== */}
      {viewPersona === 'executive' && roomRiskBreakdown.length > 0 && (
        <div className="shrink-0 p-3 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text-title)]">
              <TrendingDown className="w-4 h-4 text-rose-600" />
              <span>{lang === 'th' ? `สัดส่วน${orgTerms.member}กลุ่มเสี่ยงแยกตาม${orgTerms.groupSub}` : `At-Risk Distribution by ${orgTerms.groupSub}`}</span>
            </div>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              {lang === 'th' ? `จัดเรียงตาม${orgTerms.groupSub}ที่มีอัตราความเสี่ยงสูงสุด` : 'Sorted by highest risk rate'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
            {roomRiskBreakdown.slice(0, 6).map((item) => (
              <button
                key={item.room}
                type="button"
                onClick={() => setSelectedRoomFilter(item.room === selectedRoomFilter ? 'all' : item.room)}
                className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                  selectedRoomFilter === item.room
                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/40 ring-1 ring-rose-500'
                    : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-[var(--color-text-title)]">{isSchoolOrg ? 'ห้อง' : orgTerms.groupSub} {item.room}</span>
                  <span className={`text-[11px] ${item.high > 0 ? 'text-rose-700 dark:text-rose-400 font-black' : 'text-slate-500'}`}>
                    {item.high + item.moderate} คน
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden flex">
                  <div 
                    className="bg-rose-500 h-full transition-all" 
                    style={{ width: `${Math.min(100, (item.high / item.total) * 100)}%` }} 
                    title={`เสี่ยงวิกฤต: ${item.high} คน`}
                  />
                  <div 
                    className="bg-amber-400 h-full transition-all" 
                    style={{ width: `${Math.min(100, (item.moderate / item.total) * 100)}%` }} 
                    title={`เฝ้าระวัง: ${item.moderate} คน`}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--color-text-muted)] mt-1">
                  <span>ทั้งหมด {item.total} คน</span>
                  <span>{item.riskRate}%</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. MAIN ACTIONABLE AT-RISK MATRIX & CONTROLS             */}
      {/* ======================================================== */}
      <div className="flex-1 min-h-0 saas-card p-3.5 flex flex-col overflow-hidden">
        {/* Controls Bar */}
        <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>{lang === 'th' ? `ตารางรายชื่อ${orgTerms.member}ในข่ายเฝ้าระวัง` : 'Watchlist Roster'}</span>
            </h2>
            <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums">
              ({filteredProfiles.length} {lang === 'th' ? 'คน' : 'members'})
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Risk Level Segmented Switcher */}
            <div className="seg-tab-group inline-flex flex-wrap">
              {(['all', 'high', 'moderate', 'low', 'unknown'] as const).map(lvl => (
                <button
                  key={lvl}
                  type="button"
                  data-active={selectedRiskFilter === lvl}
                  onClick={() => setSelectedRiskFilter(lvl)}
                  className="seg-tab-btn whitespace-nowrap shrink-0"
                >
                  {lvl === 'all' ? 'ทั้งหมด' : lvl === 'high' ? 'วิกฤต' : lvl === 'moderate' ? 'เฝ้าระวัง' : lvl === 'low' ? 'ปกติ' : 'ข้อมูลไม่ครบ'}
                </button>
              ))}
            </div>

            {/* Factor Selector */}
            <select
              value={selectedFactorFilter}
              onChange={(e) => setSelectedFactorFilter(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-title)] cursor-pointer"
            >
              <option value="all">ทุกมิติความเสี่ยง</option>
              <option value="attendance">{isSchoolOrg ? 'เวลาเรียน (เสี่ยง มส.)' : 'เวลาปฏิบัติงาน/เข้าร่วม'}</option>
              <option value="academic">{isSchoolOrg ? 'ผลการเรียน' : orgTerms.evaluation}</option>
              <option value="behavior">{isSchoolOrg ? 'พฤติกรรมและ SDQ' : orgTerms.careTitle}</option>
              <option value="compound">ความเสี่ยงพหุมิติ (2+ ด้าน)</option>
            </select>

            {/* Room Selector */}
            <select
              value={selectedRoomFilter}
              onChange={(e) => setSelectedRoomFilter(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-title)] cursor-pointer"
            >
              <option value="all">ทุก{orgTerms.groupSub}</option>
              {availableRooms.map(r => (
                <option key={r} value={r}>{isSchoolOrg ? 'ห้อง' : orgTerms.groupSub} {r}</option>
              ))}
            </select>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={lang === 'th' ? `ค้นหาชื่อ, ${orgTerms.memberIdLabel}, หรือ${orgTerms.groupSub}...` : 'Search name or ID...'}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] w-40 sm:w-48"
              />
            </div>

            {/* Bulk Action: Alert All High Risk */}
            <button
              type="button"
              onClick={handleShowHighRisk}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
              title="กรองรายชื่อกลุ่มเสี่ยงสูงเพื่อให้ตรวจสอบและติดตามเป็นรายบุคคล"
            >
              <Filter className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ดูกลุ่มวิกฤต</span>
            </button>

            {/* Export CSV Button */}
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] font-bold text-xs shadow-xs transition cursor-pointer"
              title={`ดาวน์โหลดรายงานสรุป${orgTerms.member}กลุ่มเสี่ยงเป็น Excel/CSV (UTF-8 BOM)`}
            >
              <Download className="w-3.5 h-3.5 text-emerald-600" />
              <span className="hidden sm:inline">CSV</span>
            </button>
          </div>
        </div>

        {/* List of at-risk students with PagedList */}
        <div className="flex-1 min-h-0 overflow-y-auto py-2">
          {filteredProfiles.length === 0 ? (
            <div className="text-center py-16 text-[var(--color-text-muted)] text-xs space-y-1.5">
              {students.length === 0 ? (
                <>
                  <Info className="w-10 h-10 mx-auto text-amber-500" />
                  <p className="font-bold text-sm text-[var(--color-text-title)]">ยังไม่มีข้อมูล{orgTerms.member}จริงสำหรับประเมิน</p>
                  <p>ระบบจะไม่แสดงข้อมูลตัวอย่างแทนข้อมูลของ{orgTerms.orgUnit}</p>
                </>
              ) : (
                <>
                  <Info className="w-10 h-10 mx-auto text-slate-400" />
                  <p className="font-bold text-sm text-[var(--color-text-title)]">ไม่มีรายการตรงกับตัวกรองที่เลือก</p>
                  <p>{unknownRiskCount > 0 ? `ยังมี${orgTerms.member} ${unknownRiskCount} คนที่ข้อมูลเวลาหรือผลประเมินไม่ครบ` : 'ลองเปลี่ยนตัวกรองหรือคำค้นหา'}</p>
                </>
              )}
            </div>
          ) : (
            <PagedList
              items={filteredProfiles}
              pageSize={5}
              previousLabel="ก่อนหน้า"
              nextLabel="ถัดไป"
              paginationLabel="เปลี่ยนหน้ารายชื่อกลุ่มเสี่ยง"
              renderItem={(stu) => (
                <div
                  key={stu.studentId}
                  className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] space-y-3 text-xs mb-2.5 hover:border-[var(--color-primary)] transition"
                >
                  {/* Top Row: Avatar, Student Info, Risk Level, Indicators */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center shrink-0 overflow-hidden">
                        {stu.avatarUrl ? (
                          <img src={stu.avatarUrl} alt={stu.studentName} className="w-full h-full object-cover" />
                        ) : (
                          <User className="w-5 h-5 text-[var(--color-text-muted)]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-black text-sm text-[var(--color-text-title)] truncate">
                            {stu.studentName}
                          </h4>
                          <span className="text-[11px] text-[var(--color-text-muted)] font-mono">
                            {orgTerms.memberIdLabel}: {stu.studentNumber} · {isSchoolOrg ? 'ห้อง' : orgTerms.groupSub} {stu.studentRoom}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400 mt-0.5">
                          {stu.predictedOutcome}
                        </p>
                      </div>
                    </div>

                    {/* 4D Risk Quadrant + Infirmary */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
                      {/* Unified Risk Score */}
                      <div className="px-2.5 py-1 rounded-xl font-bold flex flex-col justify-center bg-[var(--color-card)] text-[var(--color-text-title)] border border-[var(--color-border)] tabular-nums">
                        <span className="text-[9px] font-normal text-[var(--color-text-muted)]">Risk Score 4 มิติ</span>
                        <span className={stu.riskScore >= 50 ? 'text-rose-600 dark:text-rose-400' : stu.riskScore >= 25 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-300'}>
                          {stu.riskScore} / 100
                        </span>
                      </div>

                      {/* Attendance % */}
                      <div className={`px-2.5 py-1 rounded-xl font-bold flex flex-col justify-center tabular-nums ${
                        stu.attendanceRate !== null && stu.attendanceRate < 100 - absenceThresholdPct
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800' 
                          : 'bg-[var(--color-card)] text-[var(--color-text-body)] border border-[var(--color-border)]'
                      }`}>
                        <span className="text-[9px] font-normal text-[var(--color-text-muted)]">{isSchoolOrg ? 'เวลาเรียน' : 'เวลาปฏิบัติงาน'}</span>
                        <span>{stu.attendanceRate === null ? 'ไม่มีข้อมูล' : `${stu.attendanceRate}%`}</span>
                      </div>

                      {/* Academic GPA */}
                      <div className={`px-2.5 py-1 rounded-xl font-bold flex flex-col justify-center tabular-nums ${
                        stu.gpa < 2.0 
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800' 
                          : 'bg-[var(--color-card)] text-[var(--color-text-body)] border border-[var(--color-border)]'
                      }`}>
                        <span className="text-[9px] font-normal text-[var(--color-text-muted)]">{isSchoolOrg ? 'เกรดเฉลี่ย' : orgTerms.evaluation}</span>
                        <span>{isSchoolOrg ? 'GPA' : 'คะแนน'} {stu.gpa.toFixed(2)}</span>
                      </div>

                      {/* Behavior Demerits */}
                      <div className={`px-2.5 py-1 rounded-xl font-bold flex flex-col justify-center tabular-nums ${
                        stu.demeritPoints >= 10
                          ? 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 border border-purple-300 dark:border-purple-800'
                          : 'bg-[var(--color-card)] text-[var(--color-text-body)] border border-[var(--color-border)]'
                      }`}>
                        <span className="text-[9px] font-normal text-[var(--color-text-muted)]">{isSchoolOrg ? 'ความประพฤติ' : 'วินัย'}</span>
                        <span>{stu.demeritCount > 0 ? `-${stu.demeritPoints} แต้ม` : 'ปกติ'}</span>
                      </div>

                      {/* SDQ & Infirmary */}
                      <div className={`px-2.5 py-1 rounded-xl font-bold flex flex-col justify-center tabular-nums ${
                        stu.sdqRiskStatus === 'problem' || stu.infirmaryVisitsCount >= 3
                          ? 'bg-rose-100 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                          : stu.sdqRiskStatus === 'risk'
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                          : 'bg-[var(--color-card)] text-[var(--color-text-body)] border border-[var(--color-border)]'
                      }`}>
                        <span className="text-[9px] font-normal text-[var(--color-text-muted)]">{isSchoolOrg ? 'SDQ / ห้องพยาบาล' : `เฝ้าระวัง / ${orgTerms.infirmaryTitle}`}</span>
                        <span>
                          {stu.sdqRiskStatus === 'problem' ? 'เฝ้าระวังสูง' : stu.sdqRiskStatus === 'risk' ? 'กลุ่มเสี่ยง' : 'ปกติ'} • พยาบาล {stu.infirmaryVisitsCount} ครั้ง
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Context Note / Why At-Risk */}
                  <div className="bg-[var(--color-card)] p-2.5 rounded-xl border border-[var(--color-border)] text-[11px] text-[var(--color-text-body)] flex items-start gap-2">
                    <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-[var(--color-text-title)]">{stu.primaryAlertReasonTh}</p>
                      {stu.failingCourseNames.length > 0 && (
                        <p className="text-[10px] text-rose-600 dark:text-rose-400 mt-0.5">
                          {orgTerms.course}ที่ต้องติดตาม: {stu.failingCourseNames.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Bottom Row: 1-Click Actionable Insights & Deep Dive Trigger */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-wider mr-1">
                        มาตรการช่วยเหลือ:
                      </span>
                      {stu.earlyInterventionActions.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => handleTriggerAction(stu.studentId, act.id, act.actionType, stu.studentName)}
                          disabled={act.status === 'completed'}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold transition cursor-pointer disabled:opacity-70 disabled:cursor-default ${
                            act.status === 'completed'
                              ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                              : 'bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)] shadow-2xs'
                          }`}
                        >
                          {act.status === 'completed' ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>{act.titleTh} ({act.sentAt || 'บันทึกแล้วในหน้าจอนี้'})</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3 h-3" />
                              <span>{act.titleTh}</span>
                            </>
                          )}
                        </button>
                      ))}
                    </div>

                    {/* Deep Dive Profile Button */}
                    <button
                      type="button"
                      onClick={() => setActiveDetailStudent(stu)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[var(--color-primary)] text-white hover:opacity-90 font-bold text-[11px] shadow-xs transition cursor-pointer ml-auto"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span>{lang === 'th' ? 'แฟ้มวิเคราะห์เชิงลึก' : 'Deep Dive Profile'}</span>
                    </button>
                  </div>
                </div>
              )}
            />
          )}

          {/* Cohort & Room Comparison + Persistent Intervention Log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2">
            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-[var(--color-text-title)]">เปรียบเทียบความเสี่ยง &amp; {isSchoolOrg ? 'GPA' : orgTerms.evaluation} ราย{orgTerms.groupSub}</h3>
              <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
                {roomRiskBreakdown.map((item) => {
                  const roomProfiles = profiles.filter((p) => (p.studentRoom || 'ทั่วไป') === item.room);
                  const avgGpa = roomProfiles.length > 0 ? (roomProfiles.reduce((s, p) => s + p.gpa, 0) / roomProfiles.length).toFixed(2) : '0.00';
                  return (
                    <div key={item.room} className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] tabular-nums">
                      <span className="font-semibold text-[var(--color-text-title)]">{item.room} ({item.total} คน)</span>
                      <div className="flex items-center gap-3 text-[11px]">
                        <span>{isSchoolOrg ? 'GPA' : 'คะแนน'} {avgGpa}</span>
                        <span className={item.riskRate >= 30 ? 'text-rose-600 dark:text-rose-400 font-bold' : 'text-[var(--color-text-muted)]'}>
                          เสี่ยง {item.high + item.moderate} ({item.riskRate}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-2">
              <h3 className="text-xs font-bold text-[var(--color-text-title)]">ประวัติเคสช่วยเหลือและติดตามผล ({savedInterventions.length})</h3>
              {savedInterventions.length === 0 ? (
                <p className="text-xs text-[var(--color-text-muted)] py-4 text-center">ยังไม่มีบันทึกการติดตามเคส กดปุ่มมาตรการช่วยเหลือหรือดูแฟ้มวิเคราะห์เพื่อเริ่มต้นติดตามผล 14 วัน</p>
              ) : (
                <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
                  {savedInterventions.slice(0, 8).map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)]">
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--color-text-title)] truncate">{item.studentName} — {item.titleTh}</div>
                        <div className="text-[10px] text-[var(--color-text-muted)] truncate">{item.notes} • นัดติดตาม {item.followUpDate}</div>
                      </div>
                      <select
                        value={item.status}
                        onChange={(e) => {
                          const next = updateSchoolInterventionStatus(schoolId, item.id, e.target.value as RiskInterventionRecord['status']);
                          setSavedInterventions(next);
                        }}
                        className="text-[10px] font-semibold px-2 py-1 rounded border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] shrink-0"
                      >
                        <option value="planned">วางแผน</option>
                        <option value="in_progress">ติดตามผล</option>
                        <option value="completed">ปิดเคส</option>
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 5. STUDENT RISK DEEP-DIVE & INTERVENTION MODAL           */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={Boolean(activeDetailStudent)}
        onClose={() => setActiveDetailStudent(null)}
        zIndexClass="z-50"
        maxWidthClass="max-w-2xl"
        heightClass="max-h-[90vh]"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 space-y-4"
        title={activeDetailStudent?.studentName || ''}
        subtitle={
          activeDetailStudent
            ? `${orgTerms.memberIdLabel}: ${activeDetailStudent.studentNumber} · ${orgTerms.groupSub} ${activeDetailStudent.studentRoom}`
            : undefined
        }
        icon={
          activeDetailStudent?.avatarUrl ? (
            <img
              src={activeDetailStudent.avatarUrl}
              alt={activeDetailStudent.studentName}
              className="w-full h-full object-cover rounded-xl"
            />
          ) : (
            <User className="w-5 h-5 text-[var(--color-text-muted)]" aria-hidden="true" />
          )
        }
        footerClassName="justify-between"
        footer={
          activeDetailStudent ? (
            <>
              <button
                type="button"
                onClick={() => setOfficialNoticeStudent(activeDetailStudent)}
                disabled={
                  activeDetailStudent.attendanceRate === null ||
                  activeDetailStudent.absenceCount === null ||
                  activeDetailStudent.attendanceRate >= 100 - absenceThresholdPct
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>เปิดร่างหนังสือติดตาม (ต้องตรวจสอบ)</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveDetailStudent(null)}
                className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] font-bold text-xs transition cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </>
          ) : undefined
        }
      >
        {activeDetailStudent && (
          <>
              {/* Alert Status Banner */}
              <div className={`p-3 rounded-2xl border ${
                activeDetailStudent.riskLevel === 'high'
                  ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800 text-rose-900 dark:text-rose-200'
                  : 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200'
              }`}>
                <div className="flex items-center gap-2 font-bold text-xs">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{activeDetailStudent.predictedOutcome}</span>
                </div>
                <p className="text-[11px] mt-1 opacity-90 leading-relaxed">
                  {activeDetailStudent.primaryAlertReasonTh}
                </p>
              </div>

              {/* 4 Quadrants Detailed Analysis */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* 1. เวลาเรียน / เวลาปฏิบัติงาน */}
                <div className="p-3 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                  <div className="flex items-center justify-between font-bold text-[var(--color-text-title)]">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-4 h-4 text-amber-500" />
                      เวลา{isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}จากรายการที่บันทึก
                    </span>
                    <span className={activeDetailStudent.attendanceRate !== null && activeDetailStudent.attendanceRate < 100 - absenceThresholdPct ? 'text-rose-600 font-black' : ''}>
                      {activeDetailStudent.attendanceRate === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.attendanceRate}%`}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[var(--color-text-muted)]">
                    <p>• จำนวนวันขาดสะสม: <strong className="text-[var(--color-text-title)]">{activeDetailStudent.absenceCount === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.absenceCount} วัน`}</strong></p>
                    <p>• มาสายสะสม: <strong className="text-[var(--color-text-title)]">{activeDetailStudent.lateCount === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.lateCount} ครั้ง`}</strong></p>
                    {activeDetailStudent.recentAbsenceDates.length > 0 && (
                      <p>• วันที่ขาด/สายล่าสุด: {activeDetailStudent.recentAbsenceDates.join(', ')}</p>
                    )}
                  </div>
                </div>

                {/* 2. ผลสัมฤทธิ์ทางการเรียน / ผลประเมิน */}
                <div className="p-3 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                  <div className="flex items-center justify-between font-bold text-[var(--color-text-title)]">
                    <span className="flex items-center gap-1.5">
                      <BookOpen className="w-4 h-4 text-indigo-500" />
                      {orgTerms.evaluation} &amp; {orgTerms.task}
                    </span>
                    <span>{isSchoolOrg ? 'GPA' : 'คะแนน'} {activeDetailStudent.gpa.toFixed(2)}</span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[var(--color-text-muted)]">
                    <p>• คะแนนรวมเฉลี่ย: <strong className="text-[var(--color-text-title)]">{activeDetailStudent.midtermAverageScore === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.midtermAverageScore} / 100`}</strong></p>
                    <p>• อัตราการส่ง{orgTerms.task}: <strong className="text-[var(--color-text-title)]">{activeDetailStudent.homeworkCompletionRate === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.homeworkCompletionRate}%`}</strong></p>
                    {activeDetailStudent.failingCourseNames.length > 0 && (
                      <p className="text-rose-600 dark:text-rose-400 font-semibold">• รายการที่ต้องติดตาม: {activeDetailStudent.failingCourseNames.join(', ')}</p>
                    )}
                  </div>
                </div>

                {/* 3. พฤติกรรมและความประพฤติ */}
                <div className="p-3 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                  <div className="flex items-center justify-between font-bold text-[var(--color-text-title)]">
                    <span className="flex items-center gap-1.5">
                      <Activity className="w-4 h-4 text-purple-500" />
                      {isSchoolOrg ? 'คะแนนความประพฤติ' : 'บันทึกวินัยองค์กร'}
                    </span>
                    <span className={activeDetailStudent.demeritPoints >= 10 ? 'text-rose-600 font-black' : ''}>
                      -{activeDetailStudent.demeritPoints} คะแนน
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[var(--color-text-muted)]">
                    <p>• บันทึกการตัดคะแนน: {activeDetailStudent.demeritCount} ครั้ง</p>
                    {activeDetailStudent.recentDemeritNotes.length > 0 ? (
                      activeDetailStudent.recentDemeritNotes.map((note, i) => (
                        <p key={i}>• {note}</p>
                      ))
                    ) : (
                      <p className="text-[var(--color-text-muted)]">• ไม่พบรายการตัดคะแนนในข้อมูลที่มี</p>
                    )}
                  </div>
                </div>

                {/* 4. สุขภาพจิตและการดูแล SDQ */}
                <div className="p-3 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2">
                  <div className="flex items-center justify-between font-bold text-[var(--color-text-title)]">
                    <span className="flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-rose-500" />
                      {isSchoolOrg ? 'คัดกรองสุขภาพจิต SDQ' : 'การคัดกรอง & เฝ้าระวัง'}
                    </span>
                    <span className={activeDetailStudent.sdqRiskStatus && activeDetailStudent.sdqRiskStatus !== 'normal' ? 'text-amber-600 font-black' : 'text-[var(--color-text-muted)]'}>
                      {activeDetailStudent.sdqRiskStatus === 'problem' ? 'มีปัญหา' : activeDetailStudent.sdqRiskStatus === 'risk' ? 'เสี่ยง' : activeDetailStudent.sdqRiskStatus === 'normal' ? 'ปกติ' : 'ไม่มีข้อมูล'}
                    </span>
                  </div>
                  <div className="space-y-1 text-[11px] text-[var(--color-text-muted)]">
                    <p>• คะแนนรวมความยากลำบาก: {activeDetailStudent.sdqTotalScore === null ? 'ไม่มีข้อมูล' : `${activeDetailStudent.sdqTotalScore} / 40`}</p>
                    <p>• การประสานงานกับผู้รับผิดชอบและ{orgTerms.guardian}ต้องดำเนินการโดยเจ้าหน้าที่ ระบบไม่ส่งต่ออัตโนมัติ</p>
                  </div>
                </div>
              </div>

              {/* Action Plan Execution inside Modal */}
              <div className="p-3.5 rounded-2xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] space-y-2.5">
                <h4 className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  แผนปฏิบัติการช่วยเหลือรายบุคคล &amp; การติดตามผล
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={interventionTypeInput}
                    onChange={(e) => setInterventionTypeInput(e.target.value as RiskInterventionRecord['interventionType'])}
                    className="px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)]"
                  >
                    <option value="follow_up_14d">ติดตามผล 14 วัน</option>
                    <option value="home_visit">{isSchoolOrg ? 'บันทึกเยี่ยมบ้าน' : 'บันทึกพูดคุย/ให้คำปรึกษา'}</option>
                    <option value="parent_meeting">{isSchoolOrg ? 'นัดพบผู้ปกครอง' : `นัดประสาน${orgTerms.guardian}`}</option>
                    <option value="remedial_plan">{isSchoolOrg ? 'แผนซ่อมเสริมรายวิชา' : 'แผนพัฒนาทักษะ/ปรับปรุงงาน'}</option>
                  </select>
                  <input
                    type="text"
                    value={interventionNoteInput}
                    onChange={(e) => setInterventionNoteInput(e.target.value)}
                    placeholder="ระบุรายละเอียดการช่วยเหลือ/นัดหมาย..."
                    className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const labels: Record<RiskInterventionRecord['interventionType'], string> = {
                      follow_up_14d: 'ติดตามผลต่อเนื่อง 14 วัน',
                      home_visit: isSchoolOrg ? `แผนเยี่ยมบ้าน${orgTerms.member}` : `บันทึกพูดคุยดูแล${orgTerms.member}`,
                      parent_meeting: isSchoolOrg ? `นัดพบผู้ปกครองที่${orgTerms.orgUnit}` : `นัดประสาน${orgTerms.guardian}`,
                      remedial_plan: isSchoolOrg ? 'แผนติวซ่อมเสริมรายวิชา' : `แผนพัฒนาทักษะราย${orgTerms.course}`,
                    };
                    const created = addSchoolIntervention(schoolId, {
                      studentId: activeDetailStudent.studentId,
                      studentName: activeDetailStudent.studentName,
                      interventionType: interventionTypeInput,
                      titleTh: labels[interventionTypeInput],
                      notes: interventionNoteInput.trim() || `เปิดเคสติดตามโดย${orgTerms.homeroomLeader}`,
                      ownerName: resolvedActorName,
                      followUpDate: new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
                      status: 'in_progress',
                    });
                    setSavedInterventions((prev) => [created, ...prev]);
                    onLogIntervention?.(activeDetailStudent.studentName, labels[interventionTypeInput]);
                    setInterventionNoteInput('');
                    setNotificationToast(`บันทึก ${labels[interventionTypeInput]} ของ ${activeDetailStudent.studentName} แล้ว`);
                    setTimeout(() => setNotificationToast(null), 3000);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
                >
                  บันทึกเคสติดตามลงแฟ้ม{orgTerms.member}
                </button>
                
                <div className="space-y-2">
                  {activeDetailStudent.earlyInterventionActions.map((act) => (
                    <div 
                      key={act.id} 
                      className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-xs"
                    >
                      <div>
                        <p className="font-bold text-[var(--color-text-title)]">{act.titleTh}</p>
                        <p className="text-[10px] text-[var(--color-text-muted)]">
                          สถานะ: {act.status === 'completed' ? `✓ ${act.sentAt || 'บันทึกแล้ว'}` : '⏳ รอดำเนินการ'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleTriggerAction(activeDetailStudent.studentId, act.id, act.actionType, activeDetailStudent.studentName, interventionNoteInput)}
                        disabled={act.status === 'completed'}
                        className={`px-3 py-1.5 rounded-xl font-bold text-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                          act.status === 'completed'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300'
                            : 'bg-[var(--color-primary)] text-white hover:opacity-90'
                        }`}
                      >
                        {act.status === 'completed' ? 'บันทึกแล้ว' : act.actionType === 'official_notice_letter' ? 'ดูตัวอย่างหนังสือ' : 'บันทึกการติดตาม'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
          </>
        )}
      </BaseModal>

      {/* ======================================================== */}
      {/* 6. OFFICIAL NOTICE LETTER PRINT MODAL (แบบฟอร์ม มส.)       */}
      {/* ======================================================== */}
      <BaseModal
        isOpen={Boolean(officialNoticeStudent)}
        onClose={() => setOfficialNoticeStudent(null)}
        hideHeader
        zIndexClass="z-50"
        maxWidthClass="max-w-xl"
        heightClass="max-h-[90vh]"
        surfaceClassName="!bg-white !text-slate-900 !border-slate-300 rounded-3xl"
        bodyClassName="flex-1 min-h-0 flex flex-col p-0"
        title="ร่างหนังสือติดตามเวลาเรียน"
      >
        {officialNoticeStudent && (
          <>
            {/* Toolbar for Print */}
            <div className="no-print p-3 bg-slate-900 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-xs font-bold">
                <FileText className="w-4 h-4 text-rose-400" />
                <span>ร่างหนังสือติดตามเวลาเรียน — ต้องตรวจสอบก่อนใช้</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>สั่งพิมพ์ / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOfficialNoticeStudent(null)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-white transition cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Official Letter Document Canvas */}
            <div className="p-6 sm:p-8 space-y-4 text-xs font-serif leading-relaxed overflow-y-auto flex-1">
              {/* Draft header */}
              <div className="text-center space-y-1 border-b pb-4">
                <p className="font-bold text-sm tracking-wide">ร่างหนังสือขอให้ตรวจสอบและติดตามเวลา{isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}</p>
                <p className="text-[11px] text-slate-600">{isSchoolOrg ? 'กลุ่มบริหารวิชาการและงานวัดผลประเมินผล สถานศึกษา' : `ฝ่ายบริหารและติดตามผล ${orgTerms.orgUnit}`}</p>
                <p className="text-[10px] text-rose-700 font-bold">เอกสารร่าง — ยังไม่ใช่หนังสือทางการและไม่มีการส่งถึง{orgTerms.guardian}</p>
              </div>

              <div className="space-y-2 pt-2">
                <p className="text-right">วันที่ {new Date().toLocaleDateString('th-TH', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p><strong>เรื่อง:</strong> ขอให้ตรวจสอบและติดตามข้อมูลเวลา{isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'}</p>
                <p><strong>เรียน:</strong> {orgTerms.guardian}ของ <strong>{officialNoticeStudent.studentName}</strong> ({isSchoolOrg ? `ชั้น ม.${officialNoticeStudent.studentRoom}` : `${orgTerms.groupSub} ${officialNoticeStudent.studentRoom}`} {orgTerms.memberIdLabel} {officialNoticeStudent.studentNumber})</p>
                
                <p className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-amber-900">
                  ข้อมูลร้อยละด้านล่างคำนวณจากรายการเวลาที่พบในระบบเท่านั้น โปรดตรวจสอบทะเบียนเวลาและเกณฑ์ของ{orgTerms.orgUnit}ก่อนนำร่างนี้ไปใช้
                </p>
                <p className="indent-6 leading-relaxed pt-2">
                  จากรายการที่บันทึกในระบบ พบอัตราการมา{isSchoolOrg ? 'เรียน' : 'ปฏิบัติงาน'} {officialNoticeStudent.attendanceRate ?? 'ไม่มีข้อมูล'}% และรายการขาด {officialNoticeStudent.absenceCount ?? 'ไม่มีข้อมูล'} วัน
                  จึงขอความร่วมมือตรวจสอบข้อมูลเวลาที่ถูกต้อง และประสาน{orgTerms.orgUnit}เพื่อวางแผนติดตามตามความเหมาะสม
                </p>

                {officialNoticeStudent.failingCourseNames.length > 0 && (
                  <div className="p-2.5 bg-slate-50 border rounded-lg space-y-1">
                    <p className="font-bold">รายการ{orgTerms.course}ที่คะแนนรวมต่ำกว่าเกณฑ์จากข้อมูลที่มี:</p>
                    <ul className="list-disc list-inside text-slate-700 pl-2">
                      {officialNoticeStudent.failingCourseNames.map((name, i) => (
                        <li key={i}>{name}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="indent-6 leading-relaxed">
                  จึงเรียนมาเพื่อโปรดติดต่อประสานกับ{orgTerms.homeroomLeader}หรือ{orgTerms.leader} เพื่อร่วมกันวางแผนติดตามและแก้ไขปัญหา 
                  ภายในระยะเวลา ๗ วันทำการนับตั้งแต่วันที่ได้รับหนังสือฉบับนี้
                </p>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 pt-8 text-center text-xs">
                <div className="space-y-12">
                  <p>ลงชื่อ......................................................</p>
                  <p>(..........................................................)<br/>{isSchoolOrg ? 'ครูที่ปรึกษาประจำชั้น' : orgTerms.homeroomLeader}</p>
                </div>
                <div className="space-y-12">
                  <p>ลงชื่อ......................................................</p>
                  <p>( {resolvedActorName} )<br/>{isSchoolOrg ? 'ผู้อำนวยการสถานศึกษา' : orgTerms.adminLabel}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </BaseModal>

      {/* MS Remediation Quick Log Modal */}
      {remediationTarget && onCreateRemediationLog && (
        <BaseModal
          isOpen={true}
          onClose={() => !isSavingRemediation && setRemediationTarget(null)}
          zIndexClass="z-50"
          maxWidthClass="max-w-md"
          title={isSchoolOrg ? 'บันทึกซ่อมเสริมเวลาเรียนแก้ มส.' : `บันทึกชดเชยเวลา${orgTerms.periodUnit}`}
          subtitle={`${remediationTarget.student.firstNameTh} ${remediationTarget.student.lastNameTh} • ${remediationTarget.course.code} ${remediationTarget.course.titleTh}`}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (isSavingRemediation || !remediationTitle.trim()) return;
              setIsSavingRemediation(true);
              try {
                await onCreateRemediationLog({
                  studentId: remediationTarget.student.id,
                  courseId: remediationTarget.course.id,
                  courseCode: remediationTarget.course.code,
                  courseTitleTh: remediationTarget.course.titleTh,
                  remediationType,
                  creditedHours: Math.max(0.5, Number(remediationHours) || 1),
                  activityTitle: remediationTitle.trim(),
                  notes: remediationNotes.trim() || undefined,
                  completedDate: todayDateStr,
                });
                setNotificationToast(
                  `บันทึกชั่วโมงซ่อมเสริม +${remediationHours} ชม. ให้ ${remediationTarget.student.firstNameTh} สำเร็จ`,
                );
                setTimeout(() => setNotificationToast(null), 4000);
                setRemediationTarget(null);
              } catch (err) {
                setNotificationToast(err instanceof Error ? err.message : 'บันทึกซ่อมเสริมไม่สำเร็จ');
                setTimeout(() => setNotificationToast(null), 4000);
              } finally {
                setIsSavingRemediation(false);
              }
            }}
            className="space-y-3 text-xs"
          >
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--color-text-title)]">รูปแบบการซ่อมเสริม</span>
              <select
                value={remediationType}
                onChange={(e) => setRemediationType(e.target.value as ExamRemediationType)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
              >
                <option value="makeup_class">เข้าเรียนชดเชย / สอนเสริมเพิ่มเติม</option>
                <option value="assignment_credit">ส่งชิ้นงาน/โครงงานเทียบเวลาเรียน</option>
                <option value="medical_waiver">ใบรับรองแพทย์/ยกเว้นเวลาเรียนตามระเบียบ</option>
              </select>
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--color-text-title)]">จำนวนชั่วโมงชดเชย</span>
              <input
                type="number"
                min={0.5}
                max={60}
                step={0.5}
                required
                value={remediationHours}
                onChange={(e) => setRemediationHours(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 font-mono text-[var(--color-text-title)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--color-text-title)]">หัวข้อกิจกรรมซ่อมเสริม</span>
              <input
                type="text"
                required
                value={remediationTitle}
                onChange={(e) => setRemediationTitle(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="font-semibold text-[var(--color-text-title)]">หมายเหตุ (ถ้ามี)</span>
              <textarea
                rows={2}
                value={remediationNotes}
                onChange={(e) => setRemediationNotes(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
              />
            </label>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isSavingRemediation}
                onClick={() => setRemediationTarget(null)}
                className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] text-[var(--color-text-body)] font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={isSavingRemediation || !remediationTitle.trim()}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                {isSavingRemediation ? 'กำลังบันทึก...' : 'บันทึกชดเชยเวลาเรียน'}
              </button>
            </div>
          </form>
        </BaseModal>
      )}
    </div>
  );
};
