import { useCallback } from 'react';
import type React from 'react';
import type {
  Announcement,
  Assignment,
  AttendanceRecord,
  AttendanceStatus,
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
  RewardItem,
  RewardRedemptionRequest,
  School,
  SchoolExamEntitlement,
  SdqAssessment,
  Student,
  Teacher,
  UserRole,
} from '../../types';
import {
  awardArcadeRewardEvent,
  computeRankTitle,
  computeUpdatedDailyStreak,
  createRewardRedemptionRequest,
  loadAuthoritativeArcadeProfile,
  redeemArcadeReward,
  saveSchoolCustomReward,
  triggerHaptic,
  updateRewardRedemptionStatus,
  upsertArcadePlayerProfile,
} from '../../lib/arcadeStore';
import {
  claimCentralExamPack,
  getUnclaimedPublishedPacks,
  saveSchoolQuestionsBatch,
} from '../../lib/centralExamBank';
import { cleanupStudentCampusData } from '../../lib/campusDataStore';
import { belongsToSchool } from '../../lib/schoolDataScope';
import { resolveOwnStudent, resolveOwnTeacher } from '../../lib/attendanceScope';
import { appendAuditLog } from '../../lib/auditLog';
import { sendEduVerseNotification } from '../../lib/pushNotifications';
import { deleteSchoolStudentRecord, saveSchoolStudentRecord } from '../../lib/studentRecordsPersistence';
import { updateUserProfileInSupabase } from '../../lib/authDb';
import {
  deleteStaleGradesFromDb,
  deleteStudentFromDb,
  deleteTeacherFromDb,
  persistAvatarChangeToSupabase,
  saveTeachersToDb,
} from '../../lib/supabase';
import {
  STORAGE_KEYS,
  appendDeletedIdsCache,
  safeWriteJson,
  writePendingAvatarCache,
  writePortfolioItemsCache,
} from '../../services/storage/localStorageService';
import { emitAppToast } from '../../components/common/ToastProvider';
import { getSupabaseClient } from '../../services/supabase/client';
import { normalizeTimetableRoomKey } from '../../lib/timetableRoomMatch';
import { normalizeThaiGradeLevel } from '../../lib/timetableRoomMatch';
import {
  checkStudentAdditionQuota,
  getSchoolFeatureFlags,
  getSchoolStudentQuotaLimit,
  getStoredPackageCatalog,
} from '../../lib/schoolFeatureFlags';
import type { ConfirmModalConfig } from './useSchoolDataManager';

export interface UsePeopleAndGamificationHandlersParams {
  activeSchool: School;
  currentUser: AuthUser | null;
  setCurrentUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
  currentRole: UserRole;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  teachers: Teacher[];
  setTeachers: React.Dispatch<React.SetStateAction<Teacher[]>>;
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  setGrades: React.Dispatch<React.SetStateAction<GradeRecord[]>>;
  setAttendance: React.Dispatch<React.SetStateAction<AttendanceRecord[]>>;
  setPeriodAttendance: React.Dispatch<React.SetStateAction<PeriodAttendanceRecord[]>>;
  setLessons: React.Dispatch<React.SetStateAction<Lesson[]>>;
  setAssignments: React.Dispatch<React.SetStateAction<Assignment[]>>;
  setHomeworkSubmissions: React.Dispatch<React.SetStateAction<HomeworkSubmission[]>>;
  setLeaveRequests: React.Dispatch<React.SetStateAction<LeaveRequest[]>>;
  setBehaviorRecords: React.Dispatch<React.SetStateAction<BehaviorRecord[]>>;
  setSdqAssessments: React.Dispatch<React.SetStateAction<SdqAssessment[]>>;
  setInfirmaryVisits: React.Dispatch<React.SetStateAction<InfirmaryVisit[]>>;
  setPortfolioItems: React.Dispatch<React.SetStateAction<PortfolioItem[]>>;
  setAnnouncements: React.Dispatch<React.SetStateAction<Announcement[]>>;
  setQuestions: React.Dispatch<React.SetStateAction<QuizQuestion[]>>;
  centralExamPacks: CentralExamPack[];
  schoolExamEntitlements: SchoolExamEntitlement[];
  setSchoolExamEntitlements: React.Dispatch<React.SetStateAction<SchoolExamEntitlement[]>>;
  playerScores: PlayerScore[];
  setPlayerScores: React.Dispatch<React.SetStateAction<PlayerScore[]>>;
  rewardItems: RewardItem[];
  setRewardItems: React.Dispatch<React.SetStateAction<RewardItem[]>>;
  rewardRedemptions: RewardRedemptionRequest[];
  setRewardRedemptions: React.Dispatch<React.SetStateAction<RewardRedemptionRequest[]>>;
  orphanedGrades: GradeRecord[];
  setOrphanedGrades: React.Dispatch<React.SetStateAction<GradeRecord[]>>;
  setIsCleaningOrphanedGrades: React.Dispatch<React.SetStateAction<boolean>>;
  activeSchoolStudents: Student[];
  featureFlagsBySchool?: Record<string, import('../../types').SchoolFeatureFlags>;
  setDataSyncError: React.Dispatch<React.SetStateAction<string | null>>;
  onConfirmModalRequested: (config: ConfirmModalConfig | null) => void;
  onRecordAttendance: (
    studentId: string,
    status: AttendanceStatus,
    remarks: string,
  ) => Promise<boolean>;
}

export function usePeopleAndGamificationHandlers(params: UsePeopleAndGamificationHandlersParams) {
  const {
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
    onRecordAttendance,
  } = params;

  const ensureStudentQuotaForAdd = (addingCount: number): boolean => {
    if (addingCount <= 0) return true;
    const schoolFlags =
      (activeSchool.id ? featureFlagsBySchool?.[activeSchool.id] : undefined) ||
      getSchoolFeatureFlags(activeSchool.id || 'default', activeSchool.schoolTier || 'level_1');
    const { maxStudents, levelLabelTh } = getSchoolStudentQuotaLimit(
      schoolFlags,
      getStoredPackageCatalog(),
      activeSchool.schoolTier || 'level_1',
    );
    const currentCount = activeSchoolStudents.length;
    const check = checkStudentAdditionQuota({
      currentStudentCount: currentCount,
      addingCount,
      maxStudents,
      userRole: currentRole,
    });
    if (!check.allowed) {
      const msg =
        addingCount === 1
          ? `ไม่สามารถเพิ่มนักเรียนได้ เนื่องจากครบโควตาของแพ็กเกจ ${levelLabelTh} แล้ว (${currentCount.toLocaleString()} / ${maxStudents.toLocaleString()} คน) กรุณาอัปเกรดแพ็กเกจในเมนู ตั้งค่าระบบ → แพ็กเกจและ AI`
          : `ไม่สามารถเพิ่มนักเรียน ${addingCount.toLocaleString()} คนได้ เนื่องจากเกินโควตาของแพ็กเกจ ${levelLabelTh} (ปัจจุบัน ${currentCount.toLocaleString()} / สูงสุด ${maxStudents.toLocaleString()} คน · เหลือรับได้อีก ${check.remaining.toLocaleString()} คน) กรุณาอัปเกรดแพ็กเกจก่อนนำเข้าข้อมูล`;
      setDataSyncError(msg);
      emitAppToast({ tone: 'error', message: msg });
      return false;
    }
    return true;
  };

  const handleAddStudent = (newStudent: Student): boolean => {
    if (!ensureStudentQuotaForAdd(1)) return false;
    setStudents((prev) => [{ ...newStudent, schoolId: activeSchool.id }, ...prev]);
    return true;
  };

  const handleAddStudents = (newStudents: Student[]): boolean => {
    if (!ensureStudentQuotaForAdd(newStudents.length)) return false;
    setStudents((prev) => [
      ...newStudents.map((student) => ({ ...student, schoolId: activeSchool.id })),
      ...prev,
    ]);
    return true;
  };

  const syncOwnAvatarInDirectory = useCallback((avatarUrl: string) => {
    if (!currentUser) return;
    if (currentUser.role === 'student') {
      setStudents((prev) => {
        const own = resolveOwnStudent(currentUser, prev);
        if (!own || own.avatarUrl === avatarUrl) return prev;
        const next = prev.map((s) => (s.id === own.id ? { ...s, avatarUrl } : s));
        if (activeSchool.id) {
          safeWriteJson(`${STORAGE_KEYS.studentsCachePrefix}${activeSchool.id}`, next);
        }
        return next;
      });
    } else if (['teacher', 'admin', 'super_admin'].includes(currentUser.role)) {
      setTeachers((prev) => {
        const own = resolveOwnTeacher(currentUser, prev);
        if (!own || own.avatarUrl === avatarUrl) return prev;
        const next = prev.map((t) => (t.id === own.id ? { ...t, avatarUrl } : t));
        if (activeSchool.id) {
          safeWriteJson(`${STORAGE_KEYS.teachersCachePrefix}${activeSchool.id}`, next);
        }
        return next;
      });
    }
  }, [currentUser, activeSchool.id, setStudents, setTeachers]);

  const handleUpdateStudent = async (updatedStudent: Student): Promise<void> => {
    const previousStudent = students.find((s) => s.id === updatedStudent.id);
    const avatarChanged = Boolean(
      updatedStudent.avatarUrl && updatedStudent.avatarUrl !== (previousStudent?.avatarUrl || ''),
    );
    const isOwnStudent = Boolean(
      currentUser &&
        currentUser.role === 'student' &&
        resolveOwnStudent(currentUser, [updatedStudent]),
    );

    const client = getSupabaseClient();
    if (client) {
      const { error } = await client
        .from('students')
        .upsert({
          id: updatedStudent.id,
          school_id: activeSchool.id,
          student_id_number: updatedStudent.studentIdNumber,
          national_id: updatedStudent.nationalId || null,
          first_name_en: updatedStudent.firstNameEn,
          last_name_en: updatedStudent.lastNameEn,
          first_name_th: updatedStudent.firstNameTh,
          last_name_th: updatedStudent.lastNameTh,
          gender: updatedStudent.gender,
          date_of_birth: updatedStudent.dateOfBirth || null,
          grade_level: normalizeThaiGradeLevel(updatedStudent.gradeLevel) || updatedStudent.gradeLevel,
          room: normalizeTimetableRoomKey(updatedStudent.room) || updatedStudent.room,
          status: updatedStudent.status || 'active',
          avatar_url: updatedStudent.avatarUrl || null,
          gpa: Number(updatedStudent.gpa) || 0,
          guardian_name: updatedStudent.guardianName || null,
          guardian_relation: updatedStudent.guardianRelation || null,
          guardian_phone: updatedStudent.guardianPhone || null,
          guardian_email: updatedStudent.guardianEmail || null,
        }, { onConflict: 'id,school_id' });
      if (error) throw new Error(`บันทึกข้อมูลนักเรียนลง Supabase ไม่สำเร็จ: ${error.message}`);
    }

    setStudents((prev) => {
      const next = prev.map((s) => (s.id === updatedStudent.id ? updatedStudent : s));
      if (activeSchool.id) {
        safeWriteJson(`${STORAGE_KEYS.studentsCachePrefix}${activeSchool.id}`, next);
      }
      return next;
    });

    if (isOwnStudent && avatarChanged) {
      setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: updatedStudent.avatarUrl } : prev));
    }

    if (avatarChanged && currentUser && activeSchool.id) {
      void persistAvatarChangeToSupabase({
        schoolId: activeSchool.id,
        userId: currentUser.id,
        userRole: currentUser.role,
        targetType: 'student',
        targetId: updatedStudent.id,
        avatarUrl: updatedStudent.avatarUrl,
        isSelf: isOwnStudent,
      })
        .then(({ resolvedUrl, persistedToDb }) => {
          if (resolvedUrl && resolvedUrl !== updatedStudent.avatarUrl) {
            setStudents((prev) =>
              prev.map((s) => (s.id === updatedStudent.id ? { ...s, avatarUrl: resolvedUrl } : s)),
            );
            if (isOwnStudent) {
              setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: resolvedUrl } : prev));
            }
          }
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => {
            const nextStudents = { ...(prev.students || {}) };
            if (persistedToDb) {
              delete nextStudents[updatedStudent.id];
            } else if (resolvedUrl) {
              nextStudents[updatedStudent.id] = resolvedUrl;
            }
            return {
              ...prev,
              self: isOwnStudent ? (persistedToDb ? undefined : resolvedUrl) : prev.self,
              students: nextStudents,
            };
          });
        })
        .catch((error: unknown) => {
          console.warn('Could not persist student avatar:', error);
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
            ...prev,
            self: isOwnStudent ? updatedStudent.avatarUrl : prev.self,
            students: { ...(prev.students || {}), [updatedStudent.id]: updatedStudent.avatarUrl },
          }));
        });
    }
  };

  const handleCleanupOrphanGrades = () => {
    if (!['admin', 'super_admin'].includes(currentRole)) {
      setDataSyncError('ต้องใช้สิทธิ์ผู้ดูแลโรงเรียนเพื่อลบผลการเรียนที่ไม่มีนักเรียนอ้างอิง');
      return;
    }
    const gradeIds = orphanedGrades.map((grade) => grade.id);
    if (gradeIds.length === 0) return;

    onConfirmModalRequested({
      title: `ยืนยันลบผลการเรียนตกค้าง (${gradeIds.length} รายการ)`,
      description: `ต้องการลบผลการเรียนจำนวน ${gradeIds.length} รายการที่ไม่พบนักเรียนในทะเบียนของโรงเรียนนี้หรือไม่?`,
      detailNote: 'การดำเนินการนี้จะลบเฉพาะแถวคะแนนที่ไม่มีข้อมูลนักเรียนอ้างอิงในระบบแล้วเท่านั้น',
      confirmLabel: `ลบ ${gradeIds.length} รายการ`,
      tone: 'danger',
      onConfirm: async () => {
        setIsCleaningOrphanedGrades(true);
        try {
          await deleteStaleGradesFromDb(activeSchool.id, gradeIds);
          setOrphanedGrades([]);
          setDataSyncError(null);
        } catch (error) {
          setDataSyncError(error instanceof Error ? error.message : String(error));
        } finally {
          setIsCleaningOrphanedGrades(false);
        }
      },
    });
  };

  const handleDeleteStudent = async (studentId: string) => {
    try {
      await deleteStudentFromDb(activeSchool.id, studentId);

      setStudents((prev) => {
        const next = prev.filter((student) => student.id !== studentId);
        safeWriteJson(`${STORAGE_KEYS.studentsCachePrefix}${activeSchool.id}`, next);
        appendDeletedIdsCache('student', activeSchool.id, [studentId]);
        return next;
      });

      setCourses((prev) => {
        const next = prev.map((course) => ({
          ...course,
          enrolledStudentIds: (course.enrolledStudentIds || []).filter((id) => id !== studentId),
        }));
        safeWriteJson(`${STORAGE_KEYS.coursesCachePrefix}${activeSchool.id}`, next);
        return next;
      });

      setGrades((prev) => {
        const next = prev.filter((grade) => grade.studentId !== studentId);
        safeWriteJson(`${STORAGE_KEYS.gradesCachePrefix}${activeSchool.id}`, next);
        return next;
      });

      setAttendance((prev) => prev.filter((rec) => rec.studentId !== studentId));
      setPeriodAttendance((prev) => prev.filter((rec) => rec.studentId !== studentId));
      setLessons((prev) => prev.map((lesson) => ({
        ...lesson,
        completedByStudentIds: (lesson.completedByStudentIds || []).filter((id) => id !== studentId),
      })));
      setAssignments((prev) => prev.map((assignment) => ({
        ...assignment,
        submittedStudentIds: (assignment.submittedStudentIds || []).filter((id) => id !== studentId),
      })));
      setHomeworkSubmissions((prev) => prev.filter((sub) => sub.studentId !== studentId));
      setLeaveRequests((prev) => prev.filter((req) => !(req.userRole === 'student' && req.userId === studentId)));
      setBehaviorRecords((prev) => prev.filter((rec) => rec.studentId !== studentId));
      setSdqAssessments((prev) => prev.filter((rec) => rec.studentId !== studentId));
      setInfirmaryVisits((prev) => prev.filter((visit) => visit.studentId !== studentId));
      setPortfolioItems((prev) => prev.filter((item) => !(item.ownerRole === 'student' && item.ownerId === studentId)));

      if (typeof window !== 'undefined') {
        try {
          cleanupStudentCampusData(activeSchool.id, studentId);
        } catch (error) {
          console.warn('Could not clean student local cache:', error);
        }
      }

      if (currentUser) {
        appendAuditLog(activeSchool.id, {
          actorName: currentUser.fullNameTh || currentUser.fullNameEn || currentUser.email,
          actorRole: currentUser.role,
          actionType: 'student_delete',
          targetLabel: studentId,
          details: 'ลบข้อมูลทะเบียนนักเรียนและล้างข้อมูลที่เกี่ยวข้อง (รายวิชา เกรด เวลาเรียน แคช)',
        });
      }
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  const handlePurgeSampleStudents = async () => {
    const sampleIds = students
      .filter((student) => /^(std-0|std-demo|std-mock)/.test(student.id))
      .map((student) => student.id);
    const errors: string[] = [];
    for (const studentId of sampleIds) {
      try {
        await handleDeleteStudent(studentId);
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
    setDataSyncError(errors.length ? `Could not delete ${errors.length} sample student record(s): ${errors.join('; ')}` : null);
  };

  // Teacher Handlers
  const handleAddTeacher = async (newTeacher: Teacher): Promise<void> => {
    const fullTeacher = {
      ...newTeacher,
      schoolId: activeSchool.id,
      homeroomClasses: (newTeacher.homeroomClasses || [])
        .map((room) => normalizeTimetableRoomKey(room))
        .filter(Boolean),
    };
    setTeachers((prev) => [fullTeacher, ...prev]);
    try {
      await saveTeachersToDb(activeSchool.id, [fullTeacher]);
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : 'บันทึกข้อมูลครูลงฐานข้อมูลไม่สำเร็จ');
      throw error;
    }
  };

  const handleUpdateTeacher = async (updatedTeacher: Teacher): Promise<void> => {
    updatedTeacher = {
      ...updatedTeacher,
      homeroomClasses: (updatedTeacher.homeroomClasses || [])
        .map((room) => normalizeTimetableRoomKey(room))
        .filter(Boolean),
    };
    const previousTeacher = teachers.find((t) => t.id === updatedTeacher.id);
    const avatarChanged = Boolean(
      updatedTeacher.avatarUrl && updatedTeacher.avatarUrl !== (previousTeacher?.avatarUrl || ''),
    );
    const isOwnTeacher = Boolean(
      currentUser &&
        ['teacher', 'admin', 'super_admin'].includes(currentUser.role) &&
        resolveOwnTeacher(currentUser, [updatedTeacher]),
    );

    setTeachers((prev) => {
      const next = prev.map((t) => (t.id === updatedTeacher.id ? updatedTeacher : t));
      if (activeSchool.id) {
        safeWriteJson(`${STORAGE_KEYS.teachersCachePrefix}${activeSchool.id}`, next);
      }
      return next;
    });

    try {
      await saveTeachersToDb(activeSchool.id, [updatedTeacher]);
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : 'บันทึกข้อมูลครูลงฐานข้อมูลไม่สำเร็จ');
      throw error;
    }

    if (isOwnTeacher && avatarChanged) {
      setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: updatedTeacher.avatarUrl } : prev));
    }

    if (avatarChanged && currentUser && activeSchool.id) {
      void persistAvatarChangeToSupabase({
        schoolId: activeSchool.id,
        userId: currentUser.id,
        userRole: currentUser.role,
        targetType: 'teacher',
        targetId: updatedTeacher.id,
        avatarUrl: updatedTeacher.avatarUrl,
        isSelf: isOwnTeacher,
      })
        .then(({ resolvedUrl, persistedToDb }) => {
          if (resolvedUrl && resolvedUrl !== updatedTeacher.avatarUrl) {
            setTeachers((prev) =>
              prev.map((t) => (t.id === updatedTeacher.id ? { ...t, avatarUrl: resolvedUrl } : t)),
            );
            if (isOwnTeacher) {
              setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: resolvedUrl } : prev));
            }
          }
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => {
            const nextTeachers = { ...(prev.teachers || {}) };
            if (persistedToDb) {
              delete nextTeachers[updatedTeacher.id];
            } else if (resolvedUrl) {
              nextTeachers[updatedTeacher.id] = resolvedUrl;
            }
            return {
              ...prev,
              self: isOwnTeacher ? (persistedToDb ? undefined : resolvedUrl) : prev.self,
              teachers: nextTeachers,
            };
          });
        })
        .catch((error: unknown) => {
          console.warn('Could not persist teacher avatar:', error);
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
            ...prev,
            self: isOwnTeacher ? updatedTeacher.avatarUrl : prev.self,
            teachers: { ...(prev.teachers || {}), [updatedTeacher.id]: updatedTeacher.avatarUrl },
          }));
        });
    }
  };

  const handleDeleteTeacher = (teacherId: string) => {
    void (async () => {
      try {
        await deleteTeacherFromDb(activeSchool.id, teacherId);
        setTeachers((prev) => {
          const next = prev
            .filter((teacher) => teacher.id !== teacherId)
            .map((teacher) => teacher.reportsToTeacherId === teacherId
              ? { ...teacher, reportsToTeacherId: undefined }
              : teacher);
          safeWriteJson(`${STORAGE_KEYS.teachersCachePrefix}${activeSchool.id}`, next);
          appendDeletedIdsCache('teacher', activeSchool.id, [teacherId]);
          return next;
        });
        setDataSyncError(null);
      } catch (error) {
        setDataSyncError(error instanceof Error ? error.message : String(error));
      }
    })();
  };

  const handlePurgeSampleTeachers = () => {
    onConfirmModalRequested({
      title: 'ยืนยันล้างข้อมูลครูตัวอย่างทั้งหมด',
      description: 'ต้องการล้างข้อมูลครูตัวอย่าง (Sample Teachers) ออกจากโรงเรียนนี้หรือไม่?',
      detailNote: 'ข้อมูลครูจริงที่สร้างหรือนำเข้าใหม่จะไม่ได้รับผลกระทบ',
      confirmLabel: 'ยืนยันล้างข้อมูลตัวอย่าง',
      tone: 'danger',
      onConfirm: async () => {
        const sampleIds = teachers
          .filter((teacher) => /^(tch-0|tch-demo|tch-mock)/.test(teacher.id))
          .map((teacher) => teacher.id);
        const deletedIds: string[] = [];
        const errors: string[] = [];
        for (const teacherId of sampleIds) {
          try {
            await deleteTeacherFromDb(activeSchool.id, teacherId);
            deletedIds.push(teacherId);
          } catch (error) {
            errors.push(error instanceof Error ? error.message : String(error));
          }
        }
        if (deletedIds.length > 0) {
          setTeachers((prev) => {
            const next = prev
              .filter((teacher) => !deletedIds.includes(teacher.id))
              .map((teacher) => deletedIds.includes(teacher.reportsToTeacherId || '')
                ? { ...teacher, reportsToTeacherId: undefined }
                : teacher);
            safeWriteJson(`${STORAGE_KEYS.teachersCachePrefix}${activeSchool.id}`, next);
            appendDeletedIdsCache('teacher', activeSchool.id, deletedIds);
            return next;
          });
        }
        setDataSyncError(errors.length ? `Could not delete ${errors.length} sample teacher record(s): ${errors.join('; ')}` : null);
      },
    });
  };

  const handleImportStudents = (newStudents: Student[]): boolean => {
    if (!ensureStudentQuotaForAdd(newStudents.length)) return false;
    setStudents((prev) => [
      ...newStudents.map((s) => ({ ...s, schoolId: activeSchool.id })),
      ...prev,
    ]);
    return true;
  };

  const handleImportTeachers = async (newTeachers: Teacher[]) => {
    const importedTeachers = newTeachers.map((teacher) => ({ ...teacher, schoolId: activeSchool.id }));
    try {
      if (!currentUser || !['admin', 'super_admin'].includes(currentUser.role)) {
        throw new Error('เฉพาะผู้ดูแลโรงเรียนเท่านั้นที่นำเข้ารายชื่อครูได้');
      }
      await saveTeachersToDb(activeSchool.id, importedTeachers);
      setTeachers((prev) => [...importedTeachers, ...prev]);
      setDataSyncError(null);
    } catch (error) {
      setDataSyncError(error instanceof Error ? error.message : String(error));
      throw error;
    }
  };

  // Announcements
  const handleAddAnnouncement = (newAnn: Announcement) => {
    const scopedAnn: Announcement = { ...newAnn, schoolId: activeSchool.id };
    setAnnouncements((prev) => [scopedAnn, ...prev]);
    const audienceRoles: UserRole[] =
      scopedAnn.targetAudience === 'students'
        ? ['student', 'teacher', 'admin', 'super_admin']
        : scopedAnn.targetAudience === 'parents'
          ? ['parent', 'teacher', 'admin', 'super_admin']
          : scopedAnn.targetAudience === 'teachers'
            ? ['teacher', 'admin', 'super_admin']
            : ['student', 'parent', 'teacher', 'admin', 'super_admin'];
    void sendEduVerseNotification({
      title: `📢 ประกาศโรงเรียน: ${scopedAnn.title}`,
      body: scopedAnn.content,
      category: 'announcement',
      priority: scopedAnn.category === 'urgent' ? 'urgent' : 'normal',
      tag: `ann-${scopedAnn.id}`,
      schoolId: activeSchool.id,
      isBroadcast: true,
      targetRoles: audienceRoles,
      dispatchRemotePush: true,
      excludeSelf: true,
      sourceKind: 'announcement',
    });
  };

  // Questions & Central Exam Packs
  const handleAddQuestion = (question: QuizQuestion) => {
    const tagged = { ...question, schoolId: activeSchool.id };
    setQuestions((prev) => [tagged, ...prev.filter((q) => q.id !== tagged.id)]);
    void saveSchoolQuestionsBatch(activeSchool.id, [tagged]);
  };

  const handleImportQuestions = (newQuestions: QuizQuestion[]) => {
    const tagged = newQuestions.map((q) => ({ ...q, schoolId: activeSchool.id }));
    setQuestions((prev) => {
      const byId = new Map<string, QuizQuestion>();
      for (const q of [...tagged, ...prev]) {
        byId.set(q.id, q);
      }
      return Array.from(byId.values());
    });
    void saveSchoolQuestionsBatch(activeSchool.id, tagged);
  };

  const handleClaimFreeCentralPack = async (pack: CentralExamPack) => {
    const res = await claimCentralExamPack({
      schoolId: activeSchool.id,
      pack,
      paymentMethod: 'free',
      claimedBy: currentUser?.fullNameTh || currentUser?.email || 'School Admin',
    });
    setSchoolExamEntitlements(res.allEntitlements);
    handleImportQuestions(res.addedQuestions);
    sendEduVerseNotification({
      title: `รับข้อสอบกลางเข้าโรงเรียนสำเร็จ: ${pack.titleTh}`,
      body: `เพิ่มข้อสอบใหม่ ${res.addedQuestions.length} ข้อเข้าคลังข้อสอบของ ${activeSchool.nameTh} แล้ว`,
      category: 'system',
      schoolId: activeSchool.id,
      targetRoles: ['admin', 'super_admin', 'teacher'],
    });
  };

  const handleClaimAllFreeCentralPacks = async () => {
    const unclaimed = getUnclaimedPublishedPacks(centralExamPacks, schoolExamEntitlements);
    const freePacks = unclaimed.filter((p) => p.pricingType === 'free');
    for (const pack of freePacks) {
      await handleClaimFreeCentralPack(pack);
    }
  };

  const handlePurchaseCentralPack = async (
    pack: CentralExamPack,
    method: 'promptpay' | 'invoice',
    slipUrl?: string,
  ) => {
    const res = await claimCentralExamPack({
      schoolId: activeSchool.id,
      pack,
      paymentMethod: method,
      claimedBy: currentUser?.fullNameTh || currentUser?.email || 'School Admin',
      slipUrl,
    });
    setSchoolExamEntitlements(res.allEntitlements);
    handleImportQuestions(res.addedQuestions);
    sendEduVerseNotification({
      title: `⚡ ปลดล็อกข้อสอบกลางทันที: ${pack.titleTh}`,
      body: `ปลดล็อก ${res.addedQuestions.length} ข้อเข้าคลังโรงเรียนแล้ว (แนบสลิป 100% รอตรวจสอบย้อนหลัง)`,
      category: 'system',
      schoolId: activeSchool.id,
      targetRoles: ['admin', 'super_admin'],
    });
  };

  // Arcade & Gamification
  const handleEquipCosmetic = (payload: { frameId?: string; title?: string }) => {
    if (!currentUser || !activeSchool.id) return;
    triggerHaptic('light');
    setPlayerScores((prev) => {
      const existing = prev.find((p) => p.userId === currentUser.id);
      if (!existing) return prev;
      const updated: PlayerScore = {
        ...existing,
        equippedFrameId: payload.frameId !== undefined ? payload.frameId : existing.equippedFrameId,
        equippedTitle: payload.title !== undefined ? payload.title : existing.equippedTitle,
      };
      upsertArcadePlayerProfile(activeSchool.id, updated).catch((err) => {
        console.warn('[Arcade] Failed to persist equipped cosmetic:', err);
      });
      return prev.map((p) => (p.userId === currentUser.id ? updated : p));
    });
  };

  const handleEarnRewards = (userId: string, exp: number, gems: number, isWin: boolean) => {
    const resolvedUserId = userId === 'temp' && currentUser?.id ? currentUser.id : userId;
    if (!resolvedUserId || !currentUser || resolvedUserId !== currentUser.id) return;
    const eventId = globalThis.crypto?.randomUUID?.() || `arc-${Date.now()}-${Math.random().toString(36).slice(2)}`;

    triggerHaptic(isWin ? 'success' : 'light');

    setPlayerScores((prev) => {
      const existing = prev.find((p) => p.userId === resolvedUserId);
      const streakUpdate = computeUpdatedDailyStreak(existing?.dailyStreak, existing?.lastPlayedDate);
      const nextExp = (existing?.exp || 0) + Math.max(0, exp);
      const nextGems = (existing?.gems || 0) + Math.max(0, gems);
      const nextWins = (existing?.battleWins || 0) + (isWin ? 1 : 0);
      const nextWinStreak = isWin ? (existing?.streak || 0) + 1 : 0;

      const updatedProfile: PlayerScore = existing
        ? {
            ...existing,
            schoolId: activeSchool.id,
            name: existing.userId === currentUser?.id
              ? currentUser.fullNameTh || currentUser.fullNameEn || existing.name
              : existing.name,
            avatarUrl: existing.userId === currentUser?.id && currentUser.avatarUrl
              ? currentUser.avatarUrl
              : existing.avatarUrl,
            exp: nextExp,
            gems: nextGems,
            rankTitle: computeRankTitle(nextExp),
            battleWins: nextWins,
            streak: nextWinStreak,
            dailyStreak: streakUpdate.dailyStreak,
            lastPlayedDate: streakUpdate.lastPlayedDate,
          }
        : {
            userId: resolvedUserId,
            schoolId: activeSchool.id,
            studentId: currentUser?.studentRecordId,
            name: currentUser?.fullNameTh || currentUser?.fullNameEn || 'ผู้เล่น',
            role: currentUser?.role === 'teacher' ? 'teacher' : 'student',
            avatarUrl: currentUser?.avatarUrl || '',
            exp: nextExp,
            gems: nextGems,
            rankTitle: computeRankTitle(nextExp),
            battleWins: nextWins,
            streak: nextWinStreak,
            dailyStreak: streakUpdate.dailyStreak,
            lastPlayedDate: streakUpdate.lastPlayedDate,
            equippedFrameId: 'frame-default',
            unlockedItemIds: [],
          };

      const nextList = existing
        ? prev.map((p) => (p.userId === resolvedUserId ? updatedProfile : p))
        : [updatedProfile, ...prev];
      return [...nextList].sort((a, b) => b.exp - a.exp);
    });

    if (activeSchool.id) {
      awardArcadeRewardEvent(activeSchool.id, eventId, Math.max(0, exp), Math.max(0, gems), isWin)
        .then((authoritativeProfile) => {
          if (!authoritativeProfile) return;
          setPlayerScores((prev) => [
            authoritativeProfile,
            ...prev.filter((profile) => profile.userId !== authoritativeProfile.userId),
          ].sort((a, b) => b.exp - a.exp));
        })
        .catch((error) => {
          console.warn('Arcade reward was not accepted by the server:', error);
          loadAuthoritativeArcadeProfile(activeSchool.id, resolvedUserId)
            .then((authoritativeProfile) => setPlayerScores((prev) => authoritativeProfile
              ? [authoritativeProfile, ...prev.filter((profile) => profile.userId !== resolvedUserId)]
              : prev.filter((profile) => profile.userId !== resolvedUserId)))
            .catch((reloadErr) => {
              console.warn('[Arcade] Failed to reload authoritative profile:', reloadErr);
            });
        });
    }
  };

  const handleRecordMilestoneActivity = (
    userId: string,
    kind: 'library_visit' | 'attendance',
    studentId?: string,
  ) => {
    if (kind === 'attendance' && studentId) {
      void onRecordAttendance(
        studentId,
        'present',
        'บันทึกเข้าเรียนและอัปเดตเหรียญ Milestone Achievement',
      );
      return;
    }

    setPlayerScores((prev) =>
      prev.map((p) => {
        if (p.userId !== userId && (!studentId || p.studentId !== studentId)) {
          return p;
        }
        if (kind === 'library_visit') {
          return {
            ...p,
            libraryVisits: (p.libraryVisits ?? 0) + 1,
            exp: p.exp + 50,
            gems: p.gems + 5,
          };
        }
        return {
          ...p,
          attendanceDays: (p.attendanceDays ?? 0) + 1,
          attendanceStreak: (p.attendanceStreak ?? p.streak) + 1,
          exp: p.exp + 35,
          gems: p.gems + 5,
        };
      }),
    );
  };

  const handleRedeemReward = async (rewardId: string, costGems: number) => {
    if (!currentUser || !activeSchool.id) return;
    const item = rewardItems.find((r) => r.id === rewardId);
    const currentProfile = playerScores.find((p) => p.userId === currentUser.id);
    if (!item || !currentProfile || currentProfile.gems < costGems) {
      triggerHaptic('error');
      return;
    }

    const isCosmetic = item.category === 'frame' || item.category === 'title';
    const alreadyOwned = (currentProfile.unlockedItemIds || []).includes(item.id);
    if (isCosmetic && alreadyOwned) {
      handleEquipCosmetic({ frameId: item.frameId, title: item.titleLabel });
      return;
    }

    const requestId = globalThis.crypto?.randomUUID?.() || `redeem-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    try {
      const secureResult = await redeemArcadeReward(activeSchool.id, requestId, item.id);
      if (secureResult) {
        triggerHaptic('success');
        setPlayerScores((prev) => [
          secureResult.profile,
          ...prev.filter((profile) => profile.userId !== secureResult.profile.userId),
        ].sort((a, b) => b.exp - a.exp));
        if (secureResult.redemption) {
          setRewardRedemptions((prev) => [
            secureResult.redemption!,
            ...prev.filter((request) => request.id !== secureResult.redemption!.id),
          ]);
          setRewardItems((prev) => prev.map((reward) =>
            reward.id === item.id && reward.stock > 0 ? { ...reward, stock: reward.stock - 1 } : reward,
          ));
        }
        return;
      }
    } catch (error) {
      console.warn('Arcade redemption was not accepted by the server:', error);
      triggerHaptic('error');
      return;
    }

    triggerHaptic('success');
    const nextUnlocked = isCosmetic
      ? Array.from(new Set([...(currentProfile.unlockedItemIds || []), item.id]))
      : currentProfile.unlockedItemIds || [];

    const updatedProfile: PlayerScore = {
      ...currentProfile,
      gems: Math.max(0, currentProfile.gems - costGems),
      unlockedItemIds: nextUnlocked,
      equippedFrameId: item.frameId || currentProfile.equippedFrameId || 'frame-default',
      equippedTitle: item.titleLabel || currentProfile.equippedTitle,
    };

    setPlayerScores((prev) =>
      prev.map((p) => (p.userId === currentUser.id ? updatedProfile : p)),
    );
    upsertArcadePlayerProfile(activeSchool.id, updatedProfile).catch((err) => {
      console.warn('[Arcade] Failed to sync profile after redeem:', err);
    });

    if (!isCosmetic) {
      setRewardItems((prev) =>
        prev.map((r) => (r.id === item.id && r.stock > 0 ? { ...r, stock: r.stock - 1 } : r)),
      );
      const matchedStudent = students.find(
        (s) => s.id === currentUser.studentRecordId || s.studentIdNumber === currentUser.studentIdNumber,
      );
      const request: RewardRedemptionRequest = {
        id: requestId,
        schoolId: activeSchool.id,
        userId: currentUser.id,
        studentName: currentUser.fullNameTh || currentUser.fullNameEn || 'นักเรียน',
        gradeRoom: matchedStudent
          ? `${matchedStudent.gradeLevel} ${matchedStudent.room}`.trim()
          : currentUser.gradeLevel
            ? `${currentUser.gradeLevel} ${currentUser.room || ''}`.trim()
            : undefined,
        itemId: item.id,
        itemTitleTh: item.titleTh,
        costGems,
        category: item.category,
        status: item.requiresApproval === false ? 'approved' : 'pending',
        requestedAt: new Date().toISOString(),
      };
      setRewardRedemptions((prev) => [request, ...prev]);
      createRewardRedemptionRequest(activeSchool.id, request).catch((err) => {
        console.warn('[Arcade] Failed to persist reward redemption request:', err);
      });
    }
  };

  const handleReviewRedemption = (
    requestId: string,
    status: 'approved' | 'rejected',
    teacherNote?: string,
  ) => {
    if (!currentUser || !activeSchool.id) return;
    const target = rewardRedemptions.find((r) => r.id === requestId);
    if (!target || target.status !== 'pending') return;

    const reviewerName = currentUser.fullNameTh || currentUser.fullNameEn || 'ครูผู้ดูแล';
    triggerHaptic(status === 'approved' ? 'success' : 'light');

    updateRewardRedemptionStatus(
      activeSchool.id,
      requestId,
      status,
      reviewerName,
      teacherNote,
    ).then((updatedProfile) => {
      setRewardRedemptions((prev) => prev.map((request) => request.id === requestId
        ? { ...request, status, reviewedBy: reviewerName, reviewedAt: new Date().toISOString(), teacherNote }
        : request));
      if (updatedProfile) {
        setPlayerScores((prev) => [updatedProfile, ...prev.filter((profile) => profile.userId !== updatedProfile.userId)]);
      }
    }).catch((error) => {
      console.warn('Arcade reward review was not accepted by the server:', error);
    });
  };

  const handleCreateCustomReward = (item: RewardItem) => {
    if (!activeSchool.id) return;
    const scopedItem: RewardItem = { ...item, schoolId: activeSchool.id };
    setRewardItems((prev) => [scopedItem, ...prev]);
    saveSchoolCustomReward(activeSchool.id, scopedItem).catch((err) => {
      console.warn('[Arcade] Failed to save custom reward:', err);
    });
    triggerHaptic('success');
  };

  // Portfolio & Profile
  const handleAddPortfolioItem = (item: PortfolioItem) => {
    const taggedItem = { ...item, schoolId: activeSchool.id };
    setPortfolioItems((prev) => {
      const next = [taggedItem, ...prev];
      if (activeSchool.id) {
        writePortfolioItemsCache(
          activeSchool.id,
          next.filter((p) => belongsToSchool(p, activeSchool.id)),
        );
      }
      return next;
    });
    if (activeSchool.id) {
      const student = item.ownerRole === 'student'
        ? activeSchoolStudents.find((candidate) => candidate.id === item.ownerId)
          || (currentUser && item.ownerId === currentUser.id && currentUser.studentRecordId
            ? activeSchoolStudents.find((candidate) => candidate.id === currentUser.studentRecordId)
            : undefined)
        : undefined;
      void saveSchoolStudentRecord({
        schoolId: activeSchool.id,
        recordKind: 'portfolio',
        recordId: item.id,
        studentId: student?.id,
        ownerUserId: currentUser && item.ownerId === currentUser.id ? currentUser.id : undefined,
        record: taggedItem,
      }).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
      });
    }
  };

  const handleDeletePortfolioItem = (itemId: string) => {
    setPortfolioItems((prev) => {
      const next = prev.filter((p) => p.id !== itemId);
      if (activeSchool.id) {
        writePortfolioItemsCache(
          activeSchool.id,
          next.filter((p) => belongsToSchool(p, activeSchool.id)),
        );
      }
      return next;
    });
    if (activeSchool.id) {
      void deleteSchoolStudentRecord(activeSchool.id, 'portfolio', itemId).catch((error: unknown) => {
        const message = error instanceof Error ? error.message : String(error);
        setDataSyncError(message);
      });
    }
  };

  const handleUpdateOwnAvatar = (avatarUrl: string) => {
    if (!currentUser) return;
    const cleanUrl = (avatarUrl || '').trim();
    if (!cleanUrl) return;

    setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: cleanUrl } : prev));
    syncOwnAvatarInDirectory(cleanUrl);

    if (activeSchool.id) {
      const ownStu = currentUser.role === 'student' ? resolveOwnStudent(currentUser, students) : undefined;
      const ownTch = ['teacher', 'admin', 'super_admin'].includes(currentUser.role)
        ? resolveOwnTeacher(currentUser, teachers)
        : undefined;
      const targetType = ownStu ? 'student' : ownTch ? 'teacher' : 'self';
      const targetId = ownStu?.id || ownTch?.id || currentUser.id;

      void persistAvatarChangeToSupabase({
        schoolId: activeSchool.id,
        userId: currentUser.id,
        userRole: currentUser.role,
        targetType,
        targetId,
        avatarUrl: cleanUrl,
        isSelf: true,
      })
        .then(({ resolvedUrl, persistedToDb }) => {
          const finalUrl = resolvedUrl || cleanUrl;
          if (finalUrl !== cleanUrl) {
            setCurrentUser((prev) => (prev ? { ...prev, avatarUrl: finalUrl } : prev));
            syncOwnAvatarInDirectory(finalUrl);
          }
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
            ...prev,
            self: persistedToDb ? undefined : finalUrl,
          }));
        })
        .catch((error: unknown) => {
          console.warn('Could not persist own avatar:', error);
          writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
            ...prev,
            self: cleanUrl,
          }));
        });
    }
  };

  const handleUpdateUserProfile = async (updatedUser: AuthUser) => {
    if (!currentUser) return;
    let resolvedAvatarUrl = updatedUser.avatarUrl;
    const avatarChanged = Boolean(updatedUser.avatarUrl && updatedUser.avatarUrl !== currentUser.avatarUrl);

    const buildUser = (avatarUrl: string): AuthUser => ({
      ...currentUser,
      fullNameTh: updatedUser.fullNameTh,
      fullNameEn: updatedUser.fullNameEn,
      avatarUrl,
      phone: updatedUser.phone,
      role: currentUser?.role || 'student',
      schoolId: activeSchool.id,
    });

    try {
      if (avatarChanged && activeSchool.id) {
        const ownStu = currentUser.role === 'student' ? resolveOwnStudent(currentUser, students) : undefined;
        const ownTch = ['teacher', 'admin', 'super_admin'].includes(currentUser.role)
          ? resolveOwnTeacher(currentUser, teachers)
          : undefined;
        const avatarRes = await persistAvatarChangeToSupabase({
          schoolId: activeSchool.id,
          userId: currentUser.id,
          userRole: currentUser.role,
          targetType: ownStu ? 'student' : ownTch ? 'teacher' : 'self',
          targetId: ownStu?.id || ownTch?.id || currentUser.id,
          avatarUrl: updatedUser.avatarUrl,
          isSelf: true,
        });
        if (avatarRes.resolvedUrl) {
          resolvedAvatarUrl = avatarRes.resolvedUrl;
        }
        writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
          ...prev,
          self: avatarRes.persistedToDb ? undefined : resolvedAvatarUrl,
        }));
      }

      const user = buildUser(resolvedAvatarUrl);
      await updateUserProfileInSupabase(user);
      setCurrentUser(user);
      syncOwnAvatarInDirectory(user.avatarUrl);
      setDataSyncError(null);
    } catch (error) {
      if (avatarChanged && activeSchool.id && resolvedAvatarUrl) {
        writePendingAvatarCache(activeSchool.id, currentUser.id, (prev) => ({
          ...prev,
          self: resolvedAvatarUrl,
        }));
      }
      setDataSyncError(error instanceof Error ? error.message : String(error));
      return;
    }
  };

  return {
    handleAddStudent,
    handleAddStudents,
    handleUpdateStudent,
    handleCleanupOrphanGrades,
    handleDeleteStudent,
    handlePurgeSampleStudents,
    handleAddTeacher,
    handleUpdateTeacher,
    handleDeleteTeacher,
    handlePurgeSampleTeachers,
    handleImportStudents,
    handleImportTeachers,
    handleAddAnnouncement,
    handleAddQuestion,
    handleImportQuestions,
    handleClaimFreeCentralPack,
    handleClaimAllFreeCentralPacks,
    handlePurchaseCentralPack,
    handleEquipCosmetic,
    handleEarnRewards,
    handleRecordMilestoneActivity,
    handleRedeemReward,
    handleReviewRedemption,
    handleCreateCustomReward,
    handleAddPortfolioItem,
    handleDeletePortfolioItem,
    handleUpdateOwnAvatar,
    handleUpdateUserProfile,
  };
}
