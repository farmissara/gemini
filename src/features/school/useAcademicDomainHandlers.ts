import { useCallback, useRef, useState } from 'react';
import type React from 'react';
import type {
  Assignment,
  AuthUser,
  Course,
  GradeRecord,
  GradingSystem,
  HomeworkSubmission,
  Lesson,
  PeriodAttendanceRecord,
  School,
  SchoolPeriodTime,
  Student,
  SystemConfig,
  Teacher,
  TimetableSlot,
  UserRole,
} from '../../types';
import type { SchoolPermissionsState } from '../../lib/schoolPermissions';
import { belongsToSchool } from '../../lib/schoolDataScope';
import { calculateStudentAcademicSummary, isSpecialMoeGrade } from '../../lib/moeGrading';
import { calculateGrade } from '../../lib/schoolSettings';
import { getGradeDuplicateReasons } from '../../lib/duplicateRecords';
import { dispatchGradeAlert } from '../../lib/gradeNotifications';
import { sendEduVerseNotification } from '../../lib/pushNotifications';
import { appendAuditLog } from '../../lib/auditLog';
import { getLocalDateString } from '../../lib/date';
import { resolveLinkedStudentsForUser } from '../../lib/attendanceScope';
import { filterCoursesForPersonalRole } from '../../lib/studentDataScope';
import { teacherMatchesCourse } from '../../lib/courseTeacherFilter';
import { saveSchoolLessonCompletionToDb, saveSchoolLessonToDb } from '../../lib/lmsPersistence';
import { computeRecordVersion, detectOptimisticConflict } from '../../lib/optimisticSync';
import {
  deleteCoursesFromDb,
  deleteGradesForEnrollmentFromDb,
  deleteStaleGradesFromDb,
  deleteTimetableSlotFromDb,
  getSupabaseClient,
  saveHomeworkGradeToDb,
  saveHomeworkSubmissionToDb,
  saveSchoolAssignmentToDb,
  saveSchoolPeriodTimes,
  saveTimetableSlotsToDb,
  syncGradesWithConflictCheck,
  updateCourseEnrollmentInDb,
} from '../../lib/supabase';
import {
  STORAGE_KEYS,
  appendDeletedIdsCache,
  safeWriteJson,
} from '../../services/storage/localStorageService';
import type { ConfirmModalConfig } from './useSchoolDataManager';

export interface GradeConflictItem {
  gradeId: string;
  studentId: string;
  courseId: string;
  localGrade: GradeRecord;
  remoteGrade: GradeRecord;
  detectedAt: string;
}

export interface UseAcademicDomainHandlersParams {
  activeSchool: School;
  currentUser: AuthUser | null;
  currentRole: UserRole;
  systemConfig: SystemConfig;
  schoolPermissions: SchoolPermissionsState;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  grades: GradeRecord[];
  setGrades: React.Dispatch<React.SetStateAction<GradeRecord[]>>;
  lessons: Lesson[];
  setLessons: React.Dispatch<React.SetStateAction<Lesson[]>>;
  assignments: Assignment[];
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
  homeworkSubmissions: HomeworkSubmission[];
  setHomeworkSubmissions: React.Dispatch<React.SetStateAction<HomeworkSubmission[]>>;
  periodAttendance: PeriodAttendanceRecord[];
  setPeriodAttendance: React.Dispatch<React.SetStateAction<PeriodAttendanceRecord[]>>;
  timetableSlots: TimetableSlot[];
  setTimetableSlots: React.Dispatch<React.SetStateAction<TimetableSlot[]>>;
  schoolPeriods: SchoolPeriodTime[];
  setSchoolPeriods: React.Dispatch<React.SetStateAction<SchoolPeriodTime[]>>;
  activeSchoolCourses: Course[];
  activeSchoolStudents: Student[];
  activeSchoolTeachers: Teacher[];
  activeSchoolAssignments: Assignment[];
  activeSchoolLessons: Lesson[];
  activeSchoolGrades: GradeRecord[];
  activeSchoolHomeworkSubmissions: HomeworkSubmission[];
  timetableAcademicYear: string;
  timetableSemester: string;
  setDataSyncError: React.Dispatch<React.SetStateAction<string | null>>;
  onConfirmModalRequested: (config: ConfirmModalConfig | null) => void;
}

export function useAcademicDomainHandlers(params: UseAcademicDomainHandlersParams) {
  const {
    activeSchool,
    currentUser,
    currentRole,
    systemConfig,
    schoolPermissions,
    setStudents,
    courses,
    setCourses,
    grades,
    setGrades,
    setLessons,
    assignments,
    setAssignments,
    setHomeworkSubmissions,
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
  } = params;

  const [gradeConflicts, setGradeConflicts] = useState<GradeConflictItem[]>([]);
  const baselineGradeVersionsRef = useRef<Record<string, string>>({});

  const captureBaselineGradeVersions = useCallback((rows: GradeRecord[]) => {
    const next: Record<string, string> = {};
    for (const row of rows) {
      next[row.id] = computeRecordVersion({
        id: row.id,
        midtermScore: Number(row.midtermScore) || 0,
        finalScore: Number(row.finalScore) || 0,
        assignmentScore: Number(row.assignmentScore) || 0,
        quizScore: Number(row.quizScore) || 0,
        totalScore: Number(row.totalScore) || 0,
        letterGrade: String(row.letterGrade || ''),
        gradePoint: Number(row.gradePoint) || 0,
      });
    }
    baselineGradeVersionsRef.current = next;
  }, []);

  const syncStudentGpaFromGrades = useCallback((
    nextGrades: GradeRecord[],
    targetStudentIds?: Set<string>,
    coursesOverride?: Course[],
    gradingSystemOverride?: GradingSystem,
  ) => {
    setStudents((prevStudents) =>
      prevStudents.map((stu) => {
        if (!belongsToSchool(stu, activeSchool.id)) return stu;
        if (targetStudentIds && !targetStudentIds.has(stu.id)) return stu;
        const summary = calculateStudentAcademicSummary({
          student: stu,
          courses: coursesOverride ?? activeSchoolCourses,
          grades: nextGrades,
          gradingSystem: gradingSystemOverride ?? systemConfig.gradingSystem,
          currentAcademicYear: systemConfig.academicYear,
          currentSemester: systemConfig.currentSemester,
        });
        if (summary.hideGpaCalculations) return stu;
        if (!summary.hasRecordedGrades || summary.gpax === null) {
          return { ...stu, gpa: 0 };
        }
        return { ...stu, gpa: summary.gpax };
      }),
    );
  }, [activeSchool.id, activeSchoolCourses, setStudents, systemConfig.academicYear, systemConfig.currentSemester, systemConfig.gradingSystem]);

  const checkRemoteGradeConflict = useCallback(async (localGrade: GradeRecord) => {
    const client = getSupabaseClient();
    if (!client || !activeSchool.id || !localGrade.id) return;
    const expectedHash = baselineGradeVersionsRef.current[localGrade.id];
    if (!expectedHash) return;

    try {
      const { data, error } = await client
        .from('grades')
        .select('id, school_id, student_id, course_id, academic_year, semester, midterm_score, final_score, assignment_score, quiz_score, total_score, letter_grade, grade_point')
        .eq('school_id', activeSchool.id)
        .eq('id', localGrade.id)
        .maybeSingle();

      if (error || !data) return;
      const remoteGrade: GradeRecord = {
        id: String(data.id),
        schoolId: String(data.school_id),
        studentId: String(data.student_id),
        courseId: String(data.course_id),
        academicYear: String(data.academic_year || ''),
        semester: String(data.semester || ''),
        midtermScore: Number(data.midterm_score) || 0,
        finalScore: Number(data.final_score) || 0,
        assignmentScore: Number(data.assignment_score) || 0,
        quizScore: Number(data.quiz_score) || 0,
        totalScore: Number(data.total_score) || 0,
        letterGrade: String(data.letter_grade || ''),
        gradePoint: Number(data.grade_point) || 0,
      };
      const remoteHash = computeRecordVersion({
        id: remoteGrade.id,
        midtermScore: remoteGrade.midtermScore,
        finalScore: remoteGrade.finalScore,
        assignmentScore: remoteGrade.assignmentScore,
        quizScore: remoteGrade.quizScore,
        totalScore: remoteGrade.totalScore,
        letterGrade: remoteGrade.letterGrade,
        gradePoint: remoteGrade.gradePoint,
      });

      const conflictCheck = detectOptimisticConflict({ expectedHash, remoteHash });
      if (conflictCheck.conflict) {
        setGradeConflicts((prev) => [
          {
            gradeId: localGrade.id,
            studentId: localGrade.studentId,
            courseId: localGrade.courseId,
            localGrade,
            remoteGrade,
            detectedAt: new Date().toISOString(),
          },
          ...prev.filter((item) => item.gradeId !== localGrade.id),
        ]);
      }
    } catch {
      // Non-fatal conflict inspection failure
    }
  }, [activeSchool.id]);

  const dismissGradeConflict = useCallback((gradeId: string) => {
    setGradeConflicts((prev) => prev.filter((item) => item.gradeId !== gradeId));
  }, []);

  const resolveGradeConflict = useCallback(async (
    gradeId: string,
    strategy: 'use_remote' | 'keep_local',
  ) => {
    const target = gradeConflicts.find((item) => item.gradeId === gradeId);
    if (!target) return;

    if (strategy === 'use_remote') {
      setGrades((prev) => {
        const next = prev.map((g) => (g.id === gradeId ? target.remoteGrade : g));
        syncStudentGpaFromGrades(next, new Set([target.studentId]));
        return next;
      });
      baselineGradeVersionsRef.current[gradeId] = computeRecordVersion({
        id: target.remoteGrade.id,
        midtermScore: target.remoteGrade.midtermScore,
        finalScore: target.remoteGrade.finalScore,
        assignmentScore: target.remoteGrade.assignmentScore,
        quizScore: target.remoteGrade.quizScore,
        totalScore: target.remoteGrade.totalScore,
        letterGrade: target.remoteGrade.letterGrade,
        gradePoint: target.remoteGrade.gradePoint,
      });
      dismissGradeConflict(gradeId);
      return;
    }

    // Force-keep local edit on server
    try {
      await syncGradesWithConflictCheck({
        schoolId: activeSchool.id,
        grades: [target.localGrade],
        expectedVersions: {},
      });
      baselineGradeVersionsRef.current[gradeId] = computeRecordVersion({
        id: target.localGrade.id,
        midtermScore: target.localGrade.midtermScore,
        finalScore: target.localGrade.finalScore,
        assignmentScore: target.localGrade.assignmentScore,
        quizScore: target.localGrade.quizScore,
        totalScore: target.localGrade.totalScore,
        letterGrade: target.localGrade.letterGrade,
        gradePoint: target.localGrade.gradePoint,
      });
      dismissGradeConflict(gradeId);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
    }
  }, [activeSchool.id, dismissGradeConflict, gradeConflicts, setDataSyncError, setGrades, syncStudentGpaFromGrades]);

  // Courses & Enrollment
  const handleAddCourse = (newCourse: Course) => {
    setCourses((prev) => [{ ...newCourse, schoolId: activeSchool.id }, ...prev]);
  };

  const handleUpdateCourse = (updatedCourse: Course) => {
    setCourses((prev) =>
      prev.map((c) => (c.id === updatedCourse.id ? updatedCourse : c)),
    );
  };

  const cleanupDeletedCoursesStateAndCache = (courseIds: string[]) => {
    const ids = new Set(courseIds);
    setCourses((prev) => {
      const next = prev.filter((course) => !ids.has(course.id));
      safeWriteJson(`${STORAGE_KEYS.coursesCachePrefix}${activeSchool.id}`, next);
      appendDeletedIdsCache('course', activeSchool.id, courseIds);
      return next;
    });
    const remainingCourses = courses.filter((course) => !ids.has(course.id));
    setGrades((prev) => {
      const next = prev.filter((grade) => !ids.has(grade.courseId));
      safeWriteJson(`${STORAGE_KEYS.gradesCachePrefix}${activeSchool.id}`, next);
      syncStudentGpaFromGrades(next, undefined, remainingCourses);
      return next;
    });
    setTimetableSlots((prev) => {
      const next = prev.map((slot) => (
        slot.courseId && ids.has(slot.courseId) ? { ...slot, courseId: undefined } : slot
      ));
      safeWriteJson(`${STORAGE_KEYS.timetableSlotsCachePrefix}${activeSchool.id}`, next);
      return next;
    });
    const removedAssignmentIds = new Set(
      assignments.filter((assignment) => ids.has(assignment.courseId)).map((assignment) => assignment.id),
    );
    setLessons((prev) => prev.filter((lesson) => !ids.has(lesson.courseId)));
    setAssignments((prev) => prev.filter((assignment) => !ids.has(assignment.courseId)));
    setHomeworkSubmissions((prev) => prev.filter((sub) => !removedAssignmentIds.has(sub.assignmentId)));
    setPeriodAttendance((prev) => prev.filter((rec) => !ids.has(rec.courseId)));
  };

  const handleDeleteCourse = async (courseId: string) => {
    try {
      await deleteCoursesFromDb(activeSchool.id, [courseId]);
      cleanupDeletedCoursesStateAndCache([courseId]);
      if (currentUser) {
        appendAuditLog(activeSchool.id, {
          actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
          actorRole: currentUser.role,
          actionType: 'course_delete',
          targetLabel: courseId,
          details: 'ลบรายวิชาและล้างข้อมูลผลการเรียน/ตารางสอน/แคชที่เกี่ยวข้อง',
        });
      }
      setDataSyncError(null);
      return true;
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  const handleDeleteCourses = async (courseIds: string[]) => {
    if (courseIds.length === 0) return false;
    try {
      await deleteCoursesFromDb(activeSchool.id, courseIds);
      cleanupDeletedCoursesStateAndCache(courseIds);
      if (currentUser) {
        appendAuditLog(activeSchool.id, {
          actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
          actorRole: currentUser.role,
          actionType: 'course_delete_batch',
          targetLabel: `${courseIds.length} รายวิชา`,
          details: 'ลบรายวิชาที่เลือกเป็นชุดและล้างข้อมูลแคช/ฐานข้อมูลที่เกี่ยวข้อง',
        });
      }
      setDataSyncError(null);
      return true;
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  const handleEnrollStudent = (courseId: string, studentId: string) => {
    setCourses((prev) => {
      const next = prev.map((c) => {
        if (c.id === courseId && !c.enrolledStudentIds.includes(studentId)) {
          return { ...c, enrolledStudentIds: [...c.enrolledStudentIds, studentId] };
        }
        return c;
      });
      safeWriteJson(`${STORAGE_KEYS.coursesCachePrefix}${activeSchool.id}`, next);
      return next;
    });
  };

  const handleEnrollStudentsBatch = (courseId: string, studentIds: string[]) => {
    if (studentIds.length === 0) return;
    setCourses((prev) => {
      const next = prev.map((c) => {
        if (c.id !== courseId) return c;
        const merged = Array.from(new Set([...(c.enrolledStudentIds || []), ...studentIds]));
        return { ...c, enrolledStudentIds: merged };
      });
      safeWriteJson(`${STORAGE_KEYS.coursesCachePrefix}${activeSchool.id}`, next);
      return next;
    });
  };

  const cleanupEnrollmentCancellation = async (courseId: string, studentIds: string[]) => {
    if (studentIds.length === 0) return;
    const removeSet = new Set(studentIds);
    const targetCourse = courses.find((c) => c.id === courseId);
    const nextEnrolledIds = (targetCourse?.enrolledStudentIds || []).filter((id) => !removeSet.has(id));

    try {
      await updateCourseEnrollmentInDb(activeSchool.id, courseId, nextEnrolledIds);
      await deleteGradesForEnrollmentFromDb(activeSchool.id, courseId, studentIds);

      setCourses((prev) => {
        const next = prev.map((c) => (
          c.id === courseId
            ? { ...c, enrolledStudentIds: (c.enrolledStudentIds || []).filter((id) => !removeSet.has(id)) }
            : c
        ));
        safeWriteJson(`${STORAGE_KEYS.coursesCachePrefix}${activeSchool.id}`, next);
        return next;
      });

      setGrades((prev) => {
        const next = prev.filter((g) => !(g.courseId === courseId && removeSet.has(g.studentId)));
        safeWriteJson(`${STORAGE_KEYS.gradesCachePrefix}${activeSchool.id}`, next);
        syncStudentGpaFromGrades(next, removeSet);
        return next;
      });

      setLessons((prev) => prev.map((lesson) => (
        lesson.courseId === courseId
          ? { ...lesson, completedByStudentIds: (lesson.completedByStudentIds || []).filter((id) => !removeSet.has(id)) }
          : lesson
      )));
      setAssignments((prev) => prev.map((assignment) => (
        assignment.courseId === courseId
          ? { ...assignment, submittedStudentIds: (assignment.submittedStudentIds || []).filter((id) => !removeSet.has(id)) }
          : assignment
      )));
      const courseAssignmentIds = new Set(
        assignments.filter((assignment) => assignment.courseId === courseId).map((assignment) => assignment.id),
      );
      setHomeworkSubmissions((prev) => prev.filter((sub) => !(courseAssignmentIds.has(sub.assignmentId) && removeSet.has(sub.studentId))));
      setPeriodAttendance((prev) => prev.filter((rec) => !(rec.courseId === courseId && removeSet.has(rec.studentId))));

      if (currentUser) {
        appendAuditLog(activeSchool.id, {
          actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
          actorRole: currentUser.role,
          actionType: 'enrollment_cancel',
          targetLabel: `${targetCourse?.code || courseId} (${studentIds.length} คน)`,
          details: 'ยกเลิกการลงทะเบียนเรียนและล้างคะแนน/ความก้าวหน้า/แคชที่เกี่ยวข้อง',
        });
      }
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  const handleUnenrollStudent = async (courseId: string, studentId: string) => {
    await cleanupEnrollmentCancellation(courseId, [studentId]);
  };

  const handleUnenrollStudentsBatch = async (courseId: string, studentIds: string[]) => {
    await cleanupEnrollmentCancellation(courseId, studentIds);
  };

  const handleImportCourses = (newCourses: Course[]) => {
    setCourses((prev) => [...newCourses.map((course) => ({ ...course, schoolId: activeSchool.id })), ...prev]);
  };

  const handleImportEnrollment = (courseCode: string, studentIds: string[]) => {
    setCourses((prev) =>
      prev.map((c) => {
        if (c.code.toLowerCase() === courseCode.toLowerCase() || c.id === courseCode) {
          const merged = Array.from(new Set([...(c.enrolledStudentIds || []), ...studentIds]));
          return { ...c, enrolledStudentIds: merged };
        }
        return c;
      }),
    );
  };

  // Grades
  const applyImportedGrades = (newGrades: GradeRecord[]) => {
    const dispatchedItems: { grade: GradeRecord; isNewRecord: boolean }[] = [];
    setGrades((prev) => {
      const updated = [...prev];
      const affectedIds = new Set<string>();
      newGrades.forEach((ng) => {
        affectedIds.add(ng.studentId);
        const idx = updated.findIndex((g) => (g.studentId === ng.studentId || g.id === ng.id) && g.courseId === ng.courseId);
        if (idx >= 0) {
          const merged = { ...updated[idx], ...ng, schoolId: activeSchool.id };
          updated[idx] = merged;
          dispatchedItems.push({ grade: merged, isNewRecord: false });
        } else {
          const created: GradeRecord = {
            ...ng,
            id: ng.id || `grd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            schoolId: activeSchool.id,
          };
          updated.push(created);
          dispatchedItems.push({ grade: created, isNewRecord: true });
        }
      });
      syncStudentGpaFromGrades(updated, affectedIds);
      return updated;
    });

    if (dispatchedItems.length > 0) {
      if (dispatchedItems.length <= 10) {
        dispatchedItems.forEach(({ grade, isNewRecord }) => {
          const student = activeSchoolStudents.find((s) => s.id === grade.studentId);
          const course = activeSchoolCourses.find((c) => c.id === grade.courseId);
          if (student) {
            void dispatchGradeAlert({
              student,
              course,
              grade,
              systemConfig,
              schoolId: activeSchool.id,
              isNewRecord,
            });
          }
        });
      } else {
        void sendEduVerseNotification({
          title: `📊 นำเข้าและอัปเดตผลการเรียน ${dispatchedItems.length} รายการ`,
          body: 'ระบบได้บันทึกผลการเรียนและส่งแจ้งเตือนไปยังนักเรียนและผู้ปกครองที่เกี่ยวข้องเรียบร้อยแล้ว',
          category: 'homework',
          priority: 'normal',
          tag: `grade-import-${Date.now()}`,
          schoolId: activeSchool.id,
          targetStudentIds: Array.from(new Set(dispatchedItems.map((d) => d.grade.studentId))),
          targetRoles: ['student', 'parent', 'teacher', 'admin', 'super_admin'],
          dispatchRemotePush: true,
          excludeSelf: true,
          metadata: {
            alertType: 'grade_update',
            count: dispatchedItems.length,
            targetAudience: ['student', 'parent'],
          },
        });
      }
    }
  };

  const handleImportGrades = (newGrades: GradeRecord[]) => {
    const duplicateReasons = getGradeDuplicateReasons(newGrades, activeSchoolGrades);
    if (duplicateReasons.length > 0) {
      onConfirmModalRequested({
        title: 'พบข้อมูลผลการเรียนซ้ำซ้อน',
        description: `${duplicateReasons.join(' และ ')} ในรายการนำเข้าหรือทะเบียนเดิม ต้องการเขียนทับและนำเข้าต่อหรือไม่?`,
        confirmLabel: 'นำเข้าต่อและเขียนทับ',
        tone: 'primary',
        onConfirm: () => applyImportedGrades(newGrades),
      });
      return;
    }

    applyImportedGrades(newGrades);
  };

  // LMS & Homework
  const handleCompleteLesson = async (lessonId: string) => {
    if (currentUser?.role !== 'student') throw new Error('Only students can complete lessons.');
    const lesson = activeSchoolLessons.find((item) => item.id === lessonId && item.schoolId === activeSchool.id);
    if (!lesson) throw new Error('The selected lesson is no longer available.');
    const enrolledCourseIds = new Set(
      filterCoursesForPersonalRole(activeSchoolCourses, currentUser, activeSchoolStudents).map((course) => course.id),
    );
    if (!enrolledCourseIds.has(lesson.courseId)) throw new Error('This lesson is not available for your enrolled courses.');
    const actorStudentId = resolveLinkedStudentsForUser(currentUser, activeSchoolStudents)[0]?.id || currentUser.studentRecordId;
    if (!actorStudentId) throw new Error('Your student record could not be found.');
    await saveSchoolLessonCompletionToDb(activeSchool.id, lesson.id, actorStudentId);
    setLessons((prev) =>
      prev.map((l) => {
        if (l.id !== lessonId) return l;
        const completedByStudentIds = actorStudentId
          ? Array.from(new Set([...(l.completedByStudentIds || []), actorStudentId]))
          : l.completedByStudentIds;
        return { ...l, completed: true, completedByStudentIds };
      }),
    );
  };

  const handleSaveSchoolLesson = async (lesson: Lesson) => {
    if (!currentUser || !['admin', 'super_admin', 'teacher'].includes(currentUser.role)) {
      throw new Error('Only school staff can manage lessons.');
    }
    const course = activeSchoolCourses.find((item) => item.id === lesson.courseId);
    if (!course) throw new Error('Select a valid course in this school.');
    if (currentUser.role === 'teacher') {
      const teacher = activeSchoolTeachers.find((item) =>
        item.id === currentUser.teacherRecordId || item.email?.toLowerCase() === currentUser.email.toLowerCase(),
      );
      if (!teacher || !teacherMatchesCourse(teacher, course)) {
        throw new Error('You can only manage lessons for courses assigned to you.');
      }
    }
    const schoolLesson = { ...lesson, schoolId: activeSchool.id };
    await saveSchoolLessonToDb(activeSchool.id, schoolLesson, currentUser.id);
    setLessons((prev) => [...prev.filter((item) => item.id !== schoolLesson.id), schoolLesson]
      .sort((a, b) => a.courseId.localeCompare(b.courseId) || a.chapterNumber - b.chapterNumber));
    setDataSyncError(null);
  };

  const handleSubmitAssignment = async (assignmentId: string) => {
    if (currentUser?.role !== 'student') throw new Error('Only students can submit an assignment.');
    if (schoolPermissions.student_submit_homework === false) {
      throw new Error('Online homework submission is disabled by the school.');
    }
    const assignment = activeSchoolAssignments.find((item) => item.id === assignmentId);
    if (!assignment || assignment.status !== 'active') throw new Error('The selected assignment is no longer available.');
    const enrolledCourseIds = new Set(
      filterCoursesForPersonalRole(activeSchoolCourses, currentUser, activeSchoolStudents).map((course) => course.id),
    );
    if (!enrolledCourseIds.has(assignment.courseId)) {
      throw new Error('This assignment is not available for your enrolled courses.');
    }
    const linkedStudent = resolveLinkedStudentsForUser(currentUser, activeSchoolStudents)[0];
    const student = activeSchoolStudents.find((item) => item.id === (linkedStudent?.id || currentUser.studentRecordId));
    if (!student) throw new Error('Your student record could not be found.');
    const alreadySubmitted = activeSchoolHomeworkSubmissions.some(
      (submission) =>
        submission.assignmentId === assignment.id &&
        submission.studentId === student.id &&
        submission.status !== 'pending',
    );
    if (alreadySubmitted) throw new Error('You have already submitted this assignment.');

    const course = activeSchoolCourses.find((item) => item.id === assignment.courseId);
    const submittedAt = new Date().toISOString();
    const submission: HomeworkSubmission = {
      id: `submission-${crypto.randomUUID()}`,
      schoolId: activeSchool.id,
      assignmentId: assignment.id,
      assignmentTitle: assignment.titleTh,
      courseCode: assignment.courseCode || course?.code || '',
      courseTitleTh: course?.titleTh || '',
      studentId: student.id,
      studentName: `${student.firstNameTh} ${student.lastNameTh}`.trim(),
      studentRoom: student.room,
      dueDate: assignment.dueDate,
      submittedAt,
      status: getLocalDateString() <= assignment.dueDate ? 'submitted' : 'late',
      maxScore: assignment.maxScore ?? assignment.points,
    };
    await saveHomeworkSubmissionToDb(activeSchool.id, submission);
    setHomeworkSubmissions((prev) => [submission, ...prev]);
    setAssignments((prev) => prev.map((item) => (
      item.id === assignment.id
        ? { ...item, submittedStudentIds: Array.from(new Set([...(item.submittedStudentIds || []), student.id])) }
        : item
    )));
  };

  // Timetable & Periods
  const handleAddTimetableSlot = async (slot: TimetableSlot) => {
    const fullSlot: TimetableSlot = {
      ...slot,
      schoolId: activeSchool.id,
      academicYear: slot.academicYear || activeSchool.academicYear || systemConfig.academicYear,
      semester: slot.semester || activeSchool.currentSemester || systemConfig.currentSemester,
    };
    const next = [fullSlot, ...timetableSlots];
    await saveTimetableSlotsToDb(activeSchool.id, next);
    setTimetableSlots(next);
  };

  const handleUpdateTimetableSlot = async (slot: TimetableSlot) => {
    const updatedSlot: TimetableSlot = {
      ...slot,
      schoolId: activeSchool.id,
      academicYear: slot.academicYear || activeSchool.academicYear || systemConfig.academicYear,
      semester: slot.semester || activeSchool.currentSemester || systemConfig.currentSemester,
    };
    let updated = false;
    const next = timetableSlots.map((currentSlot) => {
      if (currentSlot.id !== slot.id || !belongsToSchool(currentSlot, activeSchool.id)) {
        return currentSlot;
      }
      updated = true;
      return updatedSlot;
    });
    if (!updated) throw new Error('ไม่พบคาบเรียนที่ต้องการแก้ไข กรุณารีเฟรชหน้าแล้วลองอีกครั้ง');
    await saveTimetableSlotsToDb(activeSchool.id, next);
    setTimetableSlots(next);
  };

  const handleDeleteTimetableSlot = async (slotId: string) => {
    const next = timetableSlots.filter((slot) => slot.id !== slotId);
    await deleteTimetableSlotFromDb(activeSchool.id, slotId);
    await saveTimetableSlotsToDb(activeSchool.id, next);
    setTimetableSlots(next);
  };

  const handleImportTimetableSlots = async (importedSlots: TimetableSlot[]) => {
    if (importedSlots.length === 0) return;
    const normalized = importedSlots.map((slot) => ({
      ...slot,
      schoolId: activeSchool.id,
      academicYear: slot.academicYear || timetableAcademicYear,
      semester: slot.semester || timetableSemester,
    }));
    const next = [...normalized, ...timetableSlots];
    await saveTimetableSlotsToDb(activeSchool.id, next);
    setTimetableSlots(next);
    setDataSyncError(null);
  };

  const handleSaveSchoolPeriods = async (periods: SchoolPeriodTime[]) => {
    if (!currentUser) throw new Error('กรุณาเข้าสู่ระบบก่อนบันทึกเวลาเรียน');
    const retainedPeriodNumbers = new Set(periods.map((period) => period.periodNumber));
    const removedPeriodNumbers = new Set(
      schoolPeriods
        .filter((period) => !retainedPeriodNumbers.has(period.periodNumber))
        .map((period) => period.periodNumber),
    );
    const activeTermSlots = timetableSlots.filter((slot) => (
      belongsToSchool(slot, activeSchool.id) &&
      (slot.academicYear || timetableAcademicYear) === timetableAcademicYear &&
      (slot.semester || timetableSemester) === timetableSemester
    ));
    const scheduledSlotsInRemovedPeriods = activeTermSlots.filter((slot) => removedPeriodNumbers.has(slot.periodNumber));
    if (scheduledSlotsInRemovedPeriods.length > 0) {
      const periodNumbers = [...new Set(scheduledSlotsInRemovedPeriods.map((slot) => slot.periodNumber))].join(', ');
      throw new Error(`ลบคาบที่ ${periodNumbers} ไม่ได้ เพราะยังมีตารางสอนใช้อยู่ ${scheduledSlotsInRemovedPeriods.length} รายการ`);
    }
    const updatedActiveTermSlots = activeTermSlots.map((slot) => {
      const period = periods.find((item) => item.periodNumber === slot.periodNumber);
      return period
        ? {
            ...slot,
            schoolId: activeSchool.id,
            academicYear: slot.academicYear || timetableAcademicYear,
            semester: slot.semester || timetableSemester,
            startTime: period.startTime,
            endTime: period.endTime,
          }
        : slot;
    });
    await saveSchoolPeriodTimes(activeSchool.id, periods);
    if (updatedActiveTermSlots.length > 0) {
      await saveTimetableSlotsToDb(activeSchool.id, updatedActiveTermSlots);
    }
    setSchoolPeriods(periods);
    const updatedSlotsById = new Map(updatedActiveTermSlots.map((slot) => [slot.id, slot]));
    setTimetableSlots((prev) => prev.map((slot) => updatedSlotsById.get(slot.id) || slot));
    setDataSyncError(null);
  };

  // Homework
  const handleAddHomeworkAssignment = async (assignment: Assignment) => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) {
      throw new Error('You do not have permission to create assignments.');
    }
    if (currentRole === 'teacher' && schoolPermissions.teacher_homework === false) {
      throw new Error('Homework management is disabled for teachers by the school.');
    }
    const course = activeSchoolCourses.find((item) => item.id === assignment.courseId);
    if (!course) throw new Error('Select a course from this school before creating an assignment.');
    const taggedAssignment: Assignment = {
      ...assignment,
      schoolId: activeSchool.id,
      courseCode: course.code,
    };
    await saveSchoolAssignmentToDb(activeSchool.id, taggedAssignment, currentUser?.id);
    setAssignments((prev) => [taggedAssignment, ...prev.filter((item) => item.id !== taggedAssignment.id)]);
  };

  const handleAddHomeworkSubmission = async (sub: HomeworkSubmission) => {
    if (currentUser?.role !== 'student') throw new Error('Only students can submit an assignment.');
    if (schoolPermissions.student_submit_homework === false) {
      throw new Error('Online homework submission is disabled by the school.');
    }
    const linkedStudentIds = resolveLinkedStudentsForUser(currentUser, activeSchoolStudents).map((student) => student.id);
    if (!linkedStudentIds.includes(sub.studentId) && currentUser.studentRecordId !== sub.studentId) {
      throw new Error('You can only submit work for your own student account.');
    }
    const assignment = activeSchoolAssignments.find((item) => item.id === sub.assignmentId);
    const student = activeSchoolStudents.find((item) => item.id === sub.studentId);
    if (!assignment || assignment.status !== 'active') throw new Error('The selected assignment is no longer available.');
    const enrolledCourseIds = new Set(
      filterCoursesForPersonalRole(activeSchoolCourses, currentUser, activeSchoolStudents).map((course) => course.id),
    );
    if (!enrolledCourseIds.has(assignment.courseId)) {
      throw new Error('This assignment is not available for your enrolled courses.');
    }
    if (!student) throw new Error('The selected student is not in this school roster.');
    const taggedSubmission: HomeworkSubmission = {
      ...sub,
      schoolId: activeSchool.id,
      assignmentTitle: assignment.titleTh,
      courseCode: assignment.courseCode || '',
      dueDate: assignment.dueDate,
      maxScore: assignment.maxScore ?? assignment.points,
    };
    await saveHomeworkSubmissionToDb(activeSchool.id, taggedSubmission);
    setHomeworkSubmissions((prev) => [taggedSubmission, ...prev]);
    setAssignments((prev) => prev.map((item) => (
      item.id === assignment.id
        ? { ...item, submittedStudentIds: Array.from(new Set([...(item.submittedStudentIds || []), student.id])) }
        : item
    )));
  };

  const handleGradeHomeworkSubmission = async (id: string, score: number, feedback: string) => {
    if (!['teacher', 'admin', 'super_admin'].includes(currentRole)) {
      throw new Error('You do not have permission to grade assignments.');
    }
    if (currentRole === 'teacher' && schoolPermissions.teacher_homework === false) {
      throw new Error('Homework grading is disabled for teachers by the school.');
    }
    const submission = activeSchoolHomeworkSubmissions.find((item) => item.id === id);
    if (!submission) throw new Error('Homework submission not found.');
    if (!Number.isFinite(score) || score < 0 || score > submission.maxScore) {
      throw new Error(`Score must be between 0 and ${submission.maxScore}.`);
    }
    const gradedBy = currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || 'ครูผู้สอน';
    await saveHomeworkGradeToDb(activeSchool.id, id, score, feedback, gradedBy);
    setHomeworkSubmissions((prev) =>
      prev.map((item) => item.id === id
        ? { ...item, score, teacherFeedback: feedback, gradedAt: new Date().toISOString(), gradedBy, status: 'graded' }
        : item),
    );
  };

  const handleNotifyGradeChange = async (grade: GradeRecord, isNewRecord = false) => {
    const student = activeSchoolStudents.find((s) => s.id === grade.studentId);
    if (!student) return;
    const course = activeSchoolCourses.find((c) => c.id === grade.courseId);
    return dispatchGradeAlert({
      student,
      course,
      grade,
      systemConfig,
      schoolId: activeSchool.id,
      isNewRecord,
      actorName: currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email,
    });
  };

  const handleAddGrade = (newGrade: GradeRecord, options?: { notify?: boolean }) => {
    const created: GradeRecord = {
      ...newGrade,
      id: newGrade.id || `grd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      schoolId: activeSchool.id,
    };
    setGrades((prev) => {
      const existingIdx = prev.findIndex(
        (g) => belongsToSchool(g, activeSchool.id) && g.studentId === created.studentId && g.courseId === created.courseId,
      );
      const next = existingIdx >= 0
        ? prev.map((g, idx) => (idx === existingIdx ? { ...g, ...created, id: g.id } : g))
        : [...prev, created];
      syncStudentGpaFromGrades(next, new Set([created.studentId]));
      return next;
    });
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'grade_update',
        targetLabel: created.studentId,
        details: `บันทึกคะแนนรายวิชาใหม่ (คะแนนรวม ${created.totalScore})`,
      });
    }
    if (options?.notify !== false) {
      void handleNotifyGradeChange(created, true);
    }
  };

  const handleUpdateGrade = (gradeId: string, updates: Partial<GradeRecord>) => {
    let nextGradeForConflictCheck: GradeRecord | null = null;
    setGrades((prev) => {
      let affectedStudentId: string | undefined;
      const next = prev.map((g) => {
        if (g.id !== gradeId) return g;
        affectedStudentId = g.studentId;
        const merged = { ...g, ...updates };
        nextGradeForConflictCheck = merged;
        return merged;
      });
      if (affectedStudentId) {
        syncStudentGpaFromGrades(next, new Set([affectedStudentId]));
      }
      return next;
    });
    if (nextGradeForConflictCheck) {
      void checkRemoteGradeConflict(nextGradeForConflictCheck);
    }
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'grade_update',
        targetLabel: gradeId,
        details: `แก้ไขคะแนน (คะแนนรวม ${updates.totalScore ?? '-'})`,
      });
    }
  };

  const handleDeleteGrade = async (gradeId: string) => {
    const target = grades.find((g) => g.id === gradeId);
    await deleteStaleGradesFromDb(activeSchool.id, [gradeId]);
    setGrades((prev) => {
      const next = prev.filter((g) => g.id !== gradeId);
      safeWriteJson(`${STORAGE_KEYS.gradesCachePrefix}${activeSchool.id}`, next);
      if (target?.studentId) {
        syncStudentGpaFromGrades(next, new Set([target.studentId]));
      }
      return next;
    });
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'grade_update',
        targetLabel: target?.studentId || gradeId,
        details: `ลบรายการคะแนนรายวิชา (${target?.courseId || gradeId})`,
      });
    }
  };

  const handleSyncQuizScoresToGradebook = (
    courseId: string,
    packTitle: string,
    entries: { studentId: string; quizScore: number }[],
  ) => {
    if (entries.length === 0) return;
    const syncedRecords: { grade: GradeRecord; isNewRecord: boolean }[] = [];
    setGrades((prev) => {
      const next = [...prev];
      const affectedIds = new Set<string>();
      for (const entry of entries) {
        affectedIds.add(entry.studentId);
        const idx = next.findIndex(
          (g) => belongsToSchool(g, activeSchool.id) && g.courseId === courseId && g.studentId === entry.studentId,
        );
        if (idx >= 0) {
          const existing = next[idx];
          const totalScore = Math.min(
            100,
            (existing.midtermScore || 0) +
              (existing.finalScore || 0) +
              (existing.assignmentScore || 0) +
              entry.quizScore,
          );
          const preserveSpecial = isSpecialMoeGrade(existing.letterGrade);
          const graded = calculateGrade(totalScore, systemConfig.gradingSystem);
          const updatedRecord: GradeRecord = {
            ...existing,
            quizScore: entry.quizScore,
            totalScore,
            letterGrade: preserveSpecial ? existing.letterGrade : graded.letter,
            gradePoint: preserveSpecial ? 0 : graded.point,
          };
          next[idx] = updatedRecord;
          syncedRecords.push({ grade: updatedRecord, isNewRecord: false });
        } else {
          const totalScore = Math.min(100, entry.quizScore);
          const graded = calculateGrade(totalScore, systemConfig.gradingSystem);
          const createdRecord: GradeRecord = {
            id: `grd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            schoolId: activeSchool.id,
            studentId: entry.studentId,
            courseId,
            academicYear: systemConfig.academicYear || activeSchool.academicYear || '2568',
            semester: systemConfig.currentSemester || activeSchool.currentSemester || '1',
            midtermScore: 0,
            finalScore: 0,
            assignmentScore: 0,
            quizScore: entry.quizScore,
            totalScore,
            letterGrade: graded.letter,
            gradePoint: graded.point,
          };
          next.push(createdRecord);
          syncedRecords.push({ grade: createdRecord, isNewRecord: true });
        }
      }
      syncStudentGpaFromGrades(next, affectedIds);
      return next;
    });
    if (currentUser) {
      appendAuditLog(activeSchool.id, {
        actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
        actorRole: currentUser.role,
        actionType: 'quiz_grade_sync',
        targetLabel: courseId,
        details: `นำเข้าคะแนน Quiz จาก "${packTitle}" เข้าสมุดคะแนน ${entries.length} คน`,
      });
    }
    if (syncedRecords.length > 0) {
      if (syncedRecords.length <= 10) {
        syncedRecords.forEach(({ grade, isNewRecord }) => {
          void handleNotifyGradeChange(grade, isNewRecord);
        });
      } else {
        const course = activeSchoolCourses.find((c) => c.id === courseId);
        void sendEduVerseNotification({
          title: `📊 ซิงค์คะแนน Quiz "${packTitle}" (${syncedRecords.length} คน)`,
          body: `อัปเดตคะแนนรายวิชา ${course?.code || courseId} ${course?.titleTh || ''} และแจ้งเตือนนักเรียนและผู้ปกครองแล้ว`,
          category: 'homework',
          priority: 'normal',
          tag: `quiz-sync-${courseId}-${Date.now()}`,
          schoolId: activeSchool.id,
          targetStudentIds: Array.from(new Set(syncedRecords.map((r) => r.grade.studentId))),
          targetRoles: ['student', 'parent', 'teacher', 'admin', 'super_admin'],
          dispatchRemotePush: true,
          excludeSelf: true,
          metadata: {
            alertType: 'grade_update',
            courseId,
            count: syncedRecords.length,
            targetAudience: ['student', 'parent'],
          },
        });
      }
    }
  };

  return {
    syncStudentGpaFromGrades,
    captureBaselineGradeVersions,
    gradeConflicts,
    resolveGradeConflict,
    dismissGradeConflict,
    handleAddCourse,
    handleUpdateCourse,
    cleanupDeletedCoursesStateAndCache,
    handleDeleteCourse,
    handleDeleteCourses,
    handleEnrollStudent,
    handleEnrollStudentsBatch,
    handleUnenrollStudent,
    handleUnenrollStudentsBatch,
    handleImportCourses,
    handleImportEnrollment,
    handleImportGrades,
    handleCompleteLesson,
    handleSaveSchoolLesson,
    handleSubmitAssignment,
    handleAddTimetableSlot,
    handleUpdateTimetableSlot,
    handleDeleteTimetableSlot,
    handleImportTimetableSlots,
    handleSaveSchoolPeriods,
    handleAddHomeworkAssignment,
    handleAddHomeworkSubmission,
    handleGradeHomeworkSubmission,
    handleNotifyGradeChange,
    handleAddGrade,
    handleUpdateGrade,
    handleDeleteGrade,
    handleSyncQuizScoresToGradebook,
  };
}
