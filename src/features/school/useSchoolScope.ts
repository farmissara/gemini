import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  Announcement,
  AppLanguage,
  Assignment,
  AttendanceRecord,
  AuthUser,
  BehaviorRecord,
  CentralExamPack,
  Course,
  GradeRecord,
  HomeworkSubmission,
  InfirmaryVisit,
  LeaveRequest,
  Lesson,
  PeriodAttendanceRecord,
  PlayerScore,
  PortfolioItem,
  QuizQuestion,
  School,
  SchoolExamEntitlement,
  SchoolFeatureFlags,
  SdqAssessment,
  Student,
  SystemConfig,
  Teacher,
  TimetableSlot,
  UserRole,
} from '../../types';
import type { NavTab } from '../../components/layout/Sidebar';
import { belongsToSchool } from '../../lib/schoolDataScope';
import {
  buildTeacherPeriodAttendanceScope,
  filterPeriodAttendanceForTeacherScope,
} from '../../lib/attendanceScope';
import { getUnclaimedPublishedPacks } from '../../lib/centralExamBank';
import { useSchoolPermissions } from '../../lib/schoolPermissions';
import { getSchoolFeatureFlags } from '../../lib/schoolFeatureFlags';
import { getDuplicateIdReports, getDuplicateRecordReports } from '../../lib/duplicateRecords';
import type { DuplicateRecordReport, DuplicateRecordTarget } from '../../lib/duplicateRecords';
import { getAvailableOperationalRoles } from '../../lib/operationalRoles';
import {
  resolveMatchedTeacherForUser,
  isSchoolWideTimetableActivity,
  slotMatchesLoggedInTeacher,
  userMatchesCourse,
} from '../../lib/courseTeacherFilter';
import {
  collectStaffAttendanceIds,
  filterAttendanceForTeacherScope,
  filterAttendanceForUser,
  filterLeaveRequestsForUser,
  filterPeriodAttendanceForUser,
  resolveLinkedStudentsForUser,
} from '../../lib/attendanceScope';
import {
  filterAnnouncementsForRole,
  filterAssignmentsForPersonalRole,
  filterCoursesForPersonalRole,
  filterTimetableSlotsForPersonalRole,
} from '../../lib/studentDataScope';
import { getScopedNotificationsForUser, getScopedUnreadCountForUser } from '../../lib/pushNotifications';
import { getParentUnreadNotificationCount } from '../../lib/parentNotifications';
import { fetchCoordinationMessages } from '../../lib/coordinationDesk';
import { canonicalSchoolRoom, normalizeTimetableRoomKey } from '../../lib/timetableRoomMatch';

export function normalizeTimetableAcademicYear(value?: string): string {
  const raw = (value || '').trim();
  const gregorianYear = raw.match(/\d{4}/)?.[0];
  if (!gregorianYear) return raw;
  const yearNumber = Number(gregorianYear);
  return String(yearNumber < 2400 ? yearNumber + 543 : yearNumber);
}

const normalizeRoomScope = (value: string) =>
  normalizeTimetableRoomKey(value.replace(/\s*\([^)]*\)\s*$/, '').trim());

export interface UseSchoolScopeParams {
  activeSchool: School;
  systemConfig: SystemConfig;
  currentUser: AuthUser | null;
  currentRole: UserRole;
  authenticatedRole: UserRole | null;
  currentTab: NavTab;
  lang: AppLanguage;
  featureFlagsBySchool: Record<string, SchoolFeatureFlags>;
  centralExamPacks: CentralExamPack[];
  schoolExamEntitlements: SchoolExamEntitlement[];
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  grades: GradeRecord[];
  attendance: AttendanceRecord[];
  announcements: Announcement[];
  lessons: Lesson[];
  assignments: Assignment[];
  questions: QuizQuestion[];
  periodAttendance: PeriodAttendanceRecord[];
  portfolioItems: PortfolioItem[];
  timetableSlots: TimetableSlot[];
  behaviorRecords: BehaviorRecord[];
  sdqAssessments: SdqAssessment[];
  infirmaryVisits: InfirmaryVisit[];
  homeworkSubmissions: HomeworkSubmission[];
  leaveRequests: LeaveRequest[];
  playerScores: PlayerScore[];
  onCoordinationError?: (message: string) => void;
}

export function useSchoolScope(params: UseSchoolScopeParams) {
  const {
    activeSchool,
    systemConfig,
    currentUser,
    currentRole,
    authenticatedRole,
    currentTab,
    lang,
    featureFlagsBySchool,
    centralExamPacks,
    schoolExamEntitlements,
    students,
    teachers,
    courses,
    grades,
    attendance,
    announcements,
    lessons,
    assignments,
    questions,
    periodAttendance,
    portfolioItems,
    timetableSlots,
    behaviorRecords,
    sdqAssessments,
    infirmaryVisits,
    homeworkSubmissions,
    leaveRequests,
    playerScores,
    onCoordinationError,
  } = params;

  const [unreadNotifCount, setUnreadNotifCount] = useState<number>(0);
  const [coordinationUnreadCount, setCoordinationUnreadCount] = useState<number>(0);
  const onCoordinationErrorRef = useRef(onCoordinationError);
  onCoordinationErrorRef.current = onCoordinationError;

  useEffect(() => {
    if (!currentUser || !['admin', 'super_admin'].includes(currentRole)) {
      setCoordinationUnreadCount((prev) => (prev === 0 ? prev : 0));
      return;
    }
    let active = true;
    const scopeId = currentRole === 'super_admin' ? undefined : activeSchool.id;
    fetchCoordinationMessages(scopeId)
      .then((msgs) => {
        if (!active) return;
        const count = currentRole === 'super_admin'
          ? msgs.filter((m) => m.senderRole === 'admin' && !m.readBySuperAdmin).length
          : msgs.filter((m) => m.schoolId === activeSchool.id && m.senderRole === 'super_admin' && !m.readByAdmin).length;
        setCoordinationUnreadCount((prev) => (prev === count ? prev : count));
      })
      .catch((error: unknown) => {
        if (!active) return;
        setCoordinationUnreadCount((prev) => (prev === 0 ? prev : 0));
        onCoordinationErrorRef.current?.(
          error instanceof Error
            ? `Coordination inbox error: ${error.message}`
            : 'Could not load coordination inbox.'
        );
      });
    return () => {
      active = false;
    };
  }, [currentUser, currentRole, activeSchool.id, currentTab]);

  const unclaimedCentralPacks = useMemo(
    () => getUnclaimedPublishedPacks(centralExamPacks, schoolExamEntitlements),
    [centralExamPacks, schoolExamEntitlements]
  );

  // Filter items by active school (memoized to preserve reference stability for downstream hooks)
  const schoolStudents = useMemo(
    () => students.filter((s) => belongsToSchool(s, activeSchool.id)),
    [students, activeSchool.id]
  );
  const schoolTeachers = useMemo(
    () => teachers.filter((t) => belongsToSchool(t, activeSchool.id)),
    [teachers, activeSchool.id]
  );
  const schoolCourses = useMemo(
    () => courses.filter((c) => belongsToSchool(c, activeSchool.id)),
    [courses, activeSchool.id]
  );
  const schoolGrades = useMemo(
    () => grades.filter((g) => belongsToSchool(g, activeSchool.id)),
    [grades, activeSchool.id]
  );
  const schoolAttendance = useMemo(
    () => attendance.filter((a) => belongsToSchool(a, activeSchool.id)),
    [attendance, activeSchool.id]
  );
  const schoolAnnouncements = useMemo(
    () => announcements.filter((a) => belongsToSchool(a, activeSchool.id)),
    [announcements, activeSchool.id]
  );
  const schoolLessons = useMemo(
    () => lessons.filter((l) => belongsToSchool(l, activeSchool.id)),
    [lessons, activeSchool.id]
  );
  const schoolAssignments = useMemo(
    () => assignments.filter((a) => belongsToSchool(a, activeSchool.id)),
    [assignments, activeSchool.id]
  );
  const schoolQuestions = useMemo(
    () => questions.filter((q) => belongsToSchool(q, activeSchool.id)),
    [questions, activeSchool.id]
  );
  const schoolPeriodAttendance = useMemo(
    () => periodAttendance.filter((p) => belongsToSchool(p, activeSchool.id)),
    [periodAttendance, activeSchool.id]
  );
  const schoolPortfolioItems = useMemo(
    () => portfolioItems.filter((p) => belongsToSchool(p, activeSchool.id)),
    [portfolioItems, activeSchool.id]
  );

  const timetableAcademicYear = normalizeTimetableAcademicYear(activeSchool.academicYear || systemConfig.academicYear);
  const timetableSemester = activeSchool.currentSemester || systemConfig.currentSemester;
  const schoolTimetableSlotsAllTerms = useMemo(
    () =>
      timetableSlots
        .filter((slot) => belongsToSchool(slot, activeSchool.id))
        .map((slot) => ({
          ...slot,
          academicYear: normalizeTimetableAcademicYear(slot.academicYear || timetableAcademicYear),
          semester: slot.semester || timetableSemester,
        })),
    [timetableSlots, activeSchool.id, timetableAcademicYear, timetableSemester]
  );
  const schoolTimetableSlots = useMemo(
    () =>
      schoolTimetableSlotsAllTerms.filter(
        (slot) => slot.academicYear === timetableAcademicYear && slot.semester === timetableSemester
      ),
    [schoolTimetableSlotsAllTerms, timetableAcademicYear, timetableSemester]
  );
  const schoolBehaviorRecords = useMemo(
    () => behaviorRecords.filter((b) => belongsToSchool(b, activeSchool.id)),
    [behaviorRecords, activeSchool.id]
  );
  const schoolSdqAssessments = useMemo(
    () => sdqAssessments.filter((s) => belongsToSchool(s, activeSchool.id)),
    [sdqAssessments, activeSchool.id]
  );
  const schoolInfirmaryVisits = useMemo(
    () => infirmaryVisits.filter((i) => belongsToSchool(i, activeSchool.id)),
    [infirmaryVisits, activeSchool.id]
  );
  const schoolHomeworkSubmissions = useMemo(
    () => homeworkSubmissions.filter((h) => belongsToSchool(h, activeSchool.id)),
    [homeworkSubmissions, activeSchool.id]
  );
  const schoolLeaveRequests = useMemo(
    () => leaveRequests.filter((request) => belongsToSchool(request, activeSchool.id)),
    [leaveRequests, activeSchool.id]
  );

  const schoolPermissions = useSchoolPermissions(activeSchool.id);

  const matchedTeacherForScope = useMemo(
    () =>
      currentRole === 'teacher'
        ? resolveMatchedTeacherForUser(currentUser, schoolTeachers)
        : undefined,
    [currentRole, currentUser, schoolTeachers]
  );
  const teacherScopedCourses = useMemo(
    () =>
      currentRole === 'teacher'
        ? schoolCourses.filter((course) => userMatchesCourse(currentUser, matchedTeacherForScope, course))
        : schoolCourses,
    [currentRole, schoolCourses, currentUser, matchedTeacherForScope]
  );
  const teacherCourseIds = useMemo(
    () => new Set(teacherScopedCourses.map((course) => course.id)),
    [teacherScopedCourses]
  );
  const teacherStudentKeys = useMemo(() => {
    const keys = new Set<string>();
    teacherScopedCourses.forEach((course) => {
      (course.enrolledStudentIds || []).forEach((id) => keys.add(id));
    });
    return keys;
  }, [teacherScopedCourses]);
  const teacherScopedTimetableSlots = useMemo(
    () =>
      currentRole === 'teacher'
        ? schoolTimetableSlotsAllTerms.filter((slot) =>
            slotMatchesLoggedInTeacher(slot, currentUser, matchedTeacherForScope, schoolCourses)
          )
        : schoolTimetableSlotsAllTerms,
    [currentRole, schoolTimetableSlotsAllTerms, currentUser, matchedTeacherForScope, schoolCourses]
  );

  const teacherRoomKeys = useMemo(
    () =>
      new Set<string>(
        [
          ...(matchedTeacherForScope?.homeroomClasses || []),
          ...teacherScopedTimetableSlots
            .filter((slot) => !isSchoolWideTimetableActivity(slot))
            .map((slot) => slot.classRoom)
            .filter(Boolean),
        ]
          .map(normalizeRoomScope)
          .filter(Boolean)
      ),
    [matchedTeacherForScope, teacherScopedTimetableSlots]
  );
  const teacherScopedStudents = useMemo(
    () =>
      currentRole === 'teacher'
        ? schoolStudents.filter((student) => {
            if (teacherStudentKeys.has(student.id) || teacherStudentKeys.has(student.studentIdNumber)) return true;
            const rooms = [student.room, ...(student.enrolledRooms || [])].filter(Boolean);
            const candidates = rooms.flatMap((room) => [
              room,
              canonicalSchoolRoom(student.gradeLevel, room),
            ]);
            return candidates.some((room) => teacherRoomKeys.has(normalizeRoomScope(room)));
          })
        : schoolStudents,
    [currentRole, schoolStudents, teacherStudentKeys, teacherRoomKeys]
  );
  const teacherStudentIds = useMemo(() => {
    const ids = new Set<string>();
    teacherScopedStudents.forEach((student) => {
      ids.add(student.id);
      ids.add(student.studentIdNumber);
    });
    return ids;
  }, [teacherScopedStudents]);
  const teacherPeriodAttendanceScope = useMemo(
    () =>
      currentRole === 'teacher'
        ? buildTeacherPeriodAttendanceScope(
            teacherScopedTimetableSlots,
            schoolCourses,
            schoolStudents,
            teacherStudentIds,
          )
        : { studentIds: teacherStudentIds, courseKeys: [] },
    [currentRole, teacherScopedTimetableSlots, schoolCourses, schoolStudents, teacherStudentIds]
  );

  const isRestrictedViewer = currentRole === 'student' || currentRole === 'parent';
  const linkedStudentsForUser = useMemo(
    () => (isRestrictedViewer ? resolveLinkedStudentsForUser(currentUser, schoolStudents) : schoolStudents),
    [currentUser, isRestrictedViewer, schoolStudents]
  );
  const ownStudentIds = useMemo(() => {
    const ids = new Set<string>();
    linkedStudentsForUser.forEach((stu) => {
      ids.add(stu.id);
      if (stu.studentIdNumber) ids.add(stu.studentIdNumber);
    });
    if (currentRole === 'student' && currentUser) {
      ids.add(currentUser.id);
      if (currentUser.studentRecordId) ids.add(currentUser.studentRecordId);
      if (currentUser.studentIdNumber) ids.add(currentUser.studentIdNumber);
    }
    return Array.from(ids);
  }, [currentRole, currentUser, linkedStudentsForUser]);

  const viewAnnouncements = useMemo(
    () => filterAnnouncementsForRole(schoolAnnouncements, currentUser),
    [schoolAnnouncements, currentUser]
  );

  useEffect(() => {
    if (!currentUser) {
      setUnreadNotifCount((prev) => (prev === 0 ? prev : 0));
      return;
    }
    const resolvedSchoolId = activeSchool.id || currentUser.schoolId;
    if (currentUser.role === 'parent') {
      let active = true;
      let refreshing = false;
      const updateUnread = async () => {
        if (!active || document.visibilityState === 'hidden' || refreshing) return;
        refreshing = true;
        try {
          const count = await getParentUnreadNotificationCount();
          const extraUnread = getScopedNotificationsForUser({
            currentUser,
            schoolId: resolvedSchoolId,
            ownStudentIds,
            announcements: viewAnnouncements,
            lang,
          }).filter((n) => (n.sourceKind === 'announcement' || n.sourceKind === 'holiday') && !n.read).length;
          const total = count + extraUnread;
          if (active) setUnreadNotifCount((prev) => (prev === total ? prev : total));
        } catch (error) {
          console.error('Could not refresh private child notification count:', error);
        } finally {
          refreshing = false;
        }
      };
      const onVisibilityChange = () => {
        if (document.visibilityState === 'visible') void updateUnread();
      };
      void updateUnread();
      window.addEventListener('eduverse:notification', updateUnread);
      window.addEventListener('eduverse:holidays-updated', updateUnread);
      document.addEventListener('visibilitychange', onVisibilityChange);
      window.addEventListener('focus', onVisibilityChange);
      const interval = window.setInterval(updateUnread, 180_000);
      return () => {
        active = false;
        window.clearInterval(interval);
        window.removeEventListener('eduverse:notification', updateUnread);
        window.removeEventListener('eduverse:holidays-updated', updateUnread);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('focus', onVisibilityChange);
      };
    }

    const updateUnread = () => {
      const nextCount = getScopedUnreadCountForUser({
        currentUser,
        schoolId: resolvedSchoolId,
        ownStudentIds,
        announcements: viewAnnouncements,
        lang,
      });
      setUnreadNotifCount((prev) => (prev === nextCount ? prev : nextCount));
    };
    updateUnread();
    window.addEventListener('eduverse:notification', updateUnread);
    window.addEventListener('eduverse:holidays-updated', updateUnread);
    return () => {
      window.removeEventListener('eduverse:notification', updateUnread);
      window.removeEventListener('eduverse:holidays-updated', updateUnread);
    };
  }, [currentUser, activeSchool.id, ownStudentIds, viewAnnouncements, lang]);

  const activeFeatureFlags = useMemo(
    () =>
      activeSchool.id
        ? (featureFlagsBySchool[activeSchool.id] || getSchoolFeatureFlags(activeSchool.id, activeSchool.schoolTier || 'level_1'))
        : undefined,
    [activeSchool.id, activeSchool.schoolTier, featureFlagsBySchool]
  );

  const { duplicateReports, duplicateRecordGroupCount } = useMemo(() => {
    const duplicateReportMap = new Map<DuplicateRecordTarget, DuplicateRecordReport>();
    [
      ...getDuplicateIdReports({
        students: schoolStudents,
        teachers: schoolTeachers,
        courses: schoolCourses,
        grades: schoolGrades,
        attendance: schoolAttendance,
        announcements: schoolAnnouncements,
        lessons: schoolLessons,
        assignments: schoolAssignments,
        questions: schoolQuestions,
        periodAttendance: schoolPeriodAttendance,
        portfolioItems: schoolPortfolioItems,
        timetableSlots: schoolTimetableSlots,
        behaviorRecords: schoolBehaviorRecords,
        sdqAssessments: schoolSdqAssessments,
        infirmaryVisits: schoolInfirmaryVisits,
        homeworkSubmissions: schoolHomeworkSubmissions,
      }),
      ...getDuplicateRecordReports({
        students: schoolStudents,
        teachers: schoolTeachers,
        courses: schoolCourses,
        grades: schoolGrades,
        timetableSlots: schoolTimetableSlots,
        attendance: schoolAttendance,
        periodAttendance: schoolPeriodAttendance,
        announcements: schoolAnnouncements,
        behaviorRecords: schoolBehaviorRecords,
        sdqAssessments: schoolSdqAssessments,
        infirmaryVisits: schoolInfirmaryVisits,
        homeworkSubmissions: schoolHomeworkSubmissions,
        leaveRequests: schoolLeaveRequests,
      }),
    ].forEach((report) => {
      const existing = duplicateReportMap.get(report.target);
      if (existing) existing.checks.push(...report.checks);
      else duplicateReportMap.set(report.target, { ...report, checks: [...report.checks] });
    });
    const reports = [...duplicateReportMap.values()];
    const groupCount = reports.reduce(
      (total, report) => total + report.checks.reduce((count, check) => count + check.groups.length, 0),
      0
    );
    return { duplicateReports: reports, duplicateRecordGroupCount: groupCount };
  }, [
    schoolStudents,
    schoolTeachers,
    schoolCourses,
    schoolGrades,
    schoolAttendance,
    schoolAnnouncements,
    schoolLessons,
    schoolAssignments,
    schoolQuestions,
    schoolPeriodAttendance,
    schoolPortfolioItems,
    schoolTimetableSlots,
    schoolBehaviorRecords,
    schoolSdqAssessments,
    schoolInfirmaryVisits,
    schoolHomeworkSubmissions,
    schoolLeaveRequests,
  ]);

  // Strict Student & Parent Personal Scoping Boundary
  const scopedStudentIdSet = useMemo(() => new Set<string>(ownStudentIds), [ownStudentIds]);
  const viewStudents = useMemo(
    () =>
      isRestrictedViewer
        ? linkedStudentsForUser
        : currentRole === 'teacher' ? teacherScopedStudents : schoolStudents,
    [isRestrictedViewer, linkedStudentsForUser, currentRole, teacherScopedStudents, schoolStudents]
  );
  const viewTeachers = useMemo(
    () =>
      isRestrictedViewer
        ? []
        : currentRole === 'teacher' ? (matchedTeacherForScope ? [matchedTeacherForScope] : []) : schoolTeachers,
    [isRestrictedViewer, currentRole, matchedTeacherForScope, schoolTeachers]
  );
  const viewCourses = useMemo(
    () =>
      currentRole === 'teacher'
        ? teacherScopedCourses
        : filterCoursesForPersonalRole(schoolCourses, currentUser, schoolStudents),
    [currentRole, teacherScopedCourses, schoolCourses, currentUser, schoolStudents]
  );
  const viewAssignments = useMemo(
    () =>
      currentRole === 'teacher'
        ? schoolAssignments.filter((assignment) => teacherCourseIds.has(assignment.courseId))
        : filterAssignmentsForPersonalRole(schoolAssignments, viewCourses, currentUser),
    [currentRole, schoolAssignments, teacherCourseIds, viewCourses, currentUser]
  );
  const viewLessons = useMemo(
    () =>
      isRestrictedViewer
        ? schoolLessons.filter((lesson) => viewCourses.some((course) => course.id === lesson.courseId))
        : currentRole === 'teacher'
          ? schoolLessons.filter((lesson) => teacherCourseIds.has(lesson.courseId))
          : schoolLessons,
    [isRestrictedViewer, schoolLessons, viewCourses, currentRole, teacherCourseIds]
  );
  const viewTimetableSlots = useMemo(
    () =>
      currentRole === 'teacher'
        ? teacherScopedTimetableSlots.filter((slot) => slot.academicYear === timetableAcademicYear && slot.semester === timetableSemester)
        : filterTimetableSlotsForPersonalRole(schoolTimetableSlots, currentUser, schoolStudents, schoolCourses),
    [currentRole, teacherScopedTimetableSlots, timetableAcademicYear, timetableSemester, schoolTimetableSlots, currentUser, schoolStudents, schoolCourses]
  );
  const viewTimetableSlotsAllTerms = useMemo(
    () =>
      currentRole === 'teacher'
        ? teacherScopedTimetableSlots
        : filterTimetableSlotsForPersonalRole(schoolTimetableSlotsAllTerms, currentUser, schoolStudents, schoolCourses),
    [currentRole, teacherScopedTimetableSlots, schoolTimetableSlotsAllTerms, currentUser, schoolStudents, schoolCourses]
  );

  const hasLinkedTeacherProfile = Boolean(
    currentUser?.teacherRecordId &&
    schoolTeachers.some((teacher) => teacher.id === currentUser.teacherRecordId)
  );
  const availableOperationalRoles = getAvailableOperationalRoles({
    accountRole: authenticatedRole,
    isSchoolAdminTeacher: Boolean(currentUser?.isSchoolAdmin),
    hasTeacherProfile: hasLinkedTeacherProfile,
  });
  const canUseAdminMode = availableOperationalRoles.includes('admin');
  const canUseTeacherMode = availableOperationalRoles.includes('teacher');
  const canSwitchAdminTeacherMode =
    (currentRole === 'admin' && canUseTeacherMode) ||
    (currentRole === 'teacher' && canUseAdminMode);

  const ownStaffAttendanceIds = useMemo(
    () => collectStaffAttendanceIds(currentUser, schoolTeachers),
    [currentUser, schoolTeachers]
  );
  const viewAttendance = useMemo(
    () =>
      isRestrictedViewer
        ? filterAttendanceForUser(schoolAttendance, currentUser, schoolStudents)
        : currentRole === 'teacher'
          ? filterAttendanceForTeacherScope(
              schoolAttendance,
              currentUser,
              schoolTeachers,
              teacherStudentIds
            )
          : schoolAttendance,
    [isRestrictedViewer, schoolAttendance, currentUser, schoolStudents, currentRole, schoolTeachers, teacherStudentIds]
  );
  const viewPeriodAttendance = useMemo(
    () =>
      isRestrictedViewer
        ? filterPeriodAttendanceForUser(schoolPeriodAttendance, currentUser, schoolStudents)
        : currentRole === 'teacher'
          ? filterPeriodAttendanceForTeacherScope(
              schoolPeriodAttendance,
              teacherScopedCourses,
              teacherPeriodAttendanceScope.studentIds,
              teacherPeriodAttendanceScope.courseKeys,
            )
          : schoolPeriodAttendance,
    [isRestrictedViewer, schoolPeriodAttendance, currentUser, schoolStudents, currentRole, teacherScopedCourses, teacherPeriodAttendanceScope]
  );
  const viewLeaveRequests = useMemo(
    () =>
      isRestrictedViewer
        ? filterLeaveRequestsForUser(schoolLeaveRequests, currentUser, schoolStudents)
        : currentRole === 'teacher'
          ? schoolLeaveRequests.filter(
              (request) =>
                request.userRole === 'teacher' &&
                (request.userId === currentUser?.id || ownStaffAttendanceIds.has(request.userId))
            )
          : schoolLeaveRequests,
    [isRestrictedViewer, schoolLeaveRequests, currentUser, schoolStudents, currentRole, ownStaffAttendanceIds]
  );
  const viewGrades = useMemo(
    () =>
      isRestrictedViewer
        ? schoolGrades.filter((g) => scopedStudentIdSet.has(g.studentId))
        : currentRole === 'teacher'
          ? schoolGrades.filter((grade) => teacherStudentIds.has(grade.studentId) && teacherCourseIds.has(grade.courseId))
          : schoolGrades,
    [isRestrictedViewer, schoolGrades, scopedStudentIdSet, currentRole, teacherStudentIds, teacherCourseIds]
  );
  const viewHomeworkSubmissions = useMemo(
    () =>
      isRestrictedViewer
        ? schoolHomeworkSubmissions.filter((sub) => scopedStudentIdSet.has(sub.studentId))
        : currentRole === 'teacher'
          ? schoolHomeworkSubmissions.filter((sub) =>
              teacherStudentIds.has(sub.studentId) &&
              viewAssignments.some((assignment) => assignment.id === sub.assignmentId)
            )
          : schoolHomeworkSubmissions,
    [isRestrictedViewer, schoolHomeworkSubmissions, scopedStudentIdSet, currentRole, teacherStudentIds, viewAssignments]
  );
  const viewInfirmaryVisits = useMemo(
    () =>
      isRestrictedViewer
        ? schoolInfirmaryVisits.filter((v) => scopedStudentIdSet.has(v.studentId))
        : currentRole === 'teacher'
          ? schoolInfirmaryVisits.filter((visit) => teacherStudentIds.has(visit.studentId))
          : schoolInfirmaryVisits,
    [isRestrictedViewer, schoolInfirmaryVisits, scopedStudentIdSet, currentRole, teacherStudentIds]
  );
  const viewBehaviorRecords = useMemo(
    () =>
      isRestrictedViewer
        ? schoolBehaviorRecords.filter((b) => scopedStudentIdSet.has(b.studentId))
        : currentRole === 'teacher'
          ? schoolBehaviorRecords.filter((record) => teacherStudentIds.has(record.studentId))
          : schoolBehaviorRecords,
    [isRestrictedViewer, schoolBehaviorRecords, scopedStudentIdSet, currentRole, teacherStudentIds]
  );
  const viewSdqAssessments = useMemo(
    () =>
      isRestrictedViewer
        ? schoolSdqAssessments.filter((s) => scopedStudentIdSet.has(s.studentId))
        : currentRole === 'teacher'
          ? schoolSdqAssessments.filter((assessment) => teacherStudentIds.has(assessment.studentId))
          : schoolSdqAssessments,
    [isRestrictedViewer, schoolSdqAssessments, scopedStudentIdSet, currentRole, teacherStudentIds]
  );
  const viewPortfolioItems = useMemo(
    () =>
      isRestrictedViewer
        ? schoolPortfolioItems.filter((p) => p.ownerId === currentUser?.id || scopedStudentIdSet.has(p.ownerId))
        : currentRole === 'teacher'
          ? schoolPortfolioItems.filter((item) =>
              item.ownerId === currentUser?.id ||
              item.ownerId === currentUser?.teacherRecordId ||
              teacherStudentIds.has(item.ownerId)
            )
          : schoolPortfolioItems,
    [isRestrictedViewer, schoolPortfolioItems, currentUser?.id, currentUser?.teacherRecordId, scopedStudentIdSet, currentRole, teacherStudentIds]
  );
  const viewPlayerScores = useMemo(
    () =>
      isRestrictedViewer
        ? playerScores.filter((score) =>
            score.userId === currentUser?.id ||
            ownStudentIds.includes(score.userId) ||
            Boolean(score.studentId && ownStudentIds.includes(score.studentId))
          )
        : currentRole === 'teacher'
          ? playerScores.filter((score) =>
              score.userId === currentUser?.id ||
              teacherStudentIds.has(score.userId) ||
              Boolean(score.studentId && teacherStudentIds.has(score.studentId))
            )
          : playerScores,
    [isRestrictedViewer, playerScores, currentUser?.id, ownStudentIds, currentRole, teacherStudentIds]
  );
  const ownPortfolioItems = useMemo(
    () =>
      viewPortfolioItems.filter(
        (item) => item.ownerId === currentUser?.id || item.ownerId === currentUser?.teacherRecordId
      ),
    [viewPortfolioItems, currentUser?.id, currentUser?.teacherRecordId]
  );
  const canEditGradesInSchool =
    ['super_admin', 'admin'].includes(currentRole) ||
    (currentRole === 'teacher' && schoolPermissions.teacher_grade_entry !== false);

  return {
    unreadNotifCount,
    setUnreadNotifCount,
    coordinationUnreadCount,
    setCoordinationUnreadCount,
    unclaimedCentralPacks,
    schoolStudents,
    schoolTeachers,
    schoolCourses,
    schoolGrades,
    schoolAttendance,
    schoolAnnouncements,
    schoolLessons,
    schoolAssignments,
    schoolQuestions,
    schoolPeriodAttendance,
    schoolPortfolioItems,
    timetableAcademicYear,
    timetableSemester,
    schoolTimetableSlotsAllTerms,
    schoolTimetableSlots,
    schoolBehaviorRecords,
    schoolSdqAssessments,
    schoolInfirmaryVisits,
    schoolHomeworkSubmissions,
    schoolLeaveRequests,
    schoolPermissions,
    activeFeatureFlags,
    duplicateReports,
    duplicateRecordGroupCount,
    ownStudentIds,
    viewAnnouncements,
    viewStudents,
    viewTeachers,
    viewCourses,
    viewAssignments,
    viewLessons,
    viewTimetableSlots,
    viewTimetableSlotsAllTerms,
    canUseAdminMode,
    canUseTeacherMode,
    canSwitchAdminTeacherMode,
    viewAttendance,
    viewPeriodAttendance,
    viewLeaveRequests,
    viewGrades,
    viewHomeworkSubmissions,
    viewInfirmaryVisits,
    viewBehaviorRecords,
    viewSdqAssessments,
    viewPortfolioItems,
    viewPlayerScores,
    ownPortfolioItems,
    canEditGradesInSchool,
  };
}
