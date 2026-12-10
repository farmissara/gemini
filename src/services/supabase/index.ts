export {
  getSupabaseCredentials,
  getSupabaseClient,
  isMissingTableError,
  saveCustomSupabaseCredentials,
  clearCustomSupabaseCredentials,
  testSupabaseConnection,
} from './client';
export {
  loadSupabaseSchemaSql,
  loadSupabasePatchMigrationSql,
  loadHrOpsPdpaBackupMigrationSql,
  loadStaffInviteRpcSql,
} from '../../lib/sqlMigrations';
export {
  type LoadSchoolDataOptions,
  type SchoolData,
  loadAttendanceRangeFromSupabase,
  loadSchoolData,
  loadSchoolFullTermData,
  fetchSchoolCounts,
} from './schoolDataLoader';
export {
  type PaginatedResult,
  type SchoolSummaryMetrics,
  type StudentQueryParams,
  escapePostgrestLike,
  fetchSchoolSummaryMetrics,
  paginateLocalRows,
  queryStudentsPaginated,
  queryAttendancePaginated,
  queryGradesPaginated,
  invalidateSchoolQueryCaches,
} from './paginatedQueries';
export { syncDataToSupabase, syncGradesWithConflictCheck } from './syncRepo';
export {
  saveStudentSelfAttendance,
  uploadAttendanceSelfiePhoto,
  removeAttendanceSelfiePhoto,
  saveQueuedAttendanceToDb,
  formatAttendanceSyncErrorMessage,
  isNetworkAttendanceSyncError,
  isNonRetryableAttendanceSyncError,
  saveLeaveRequestToDb,
  updateLeaveRequestStatusInDb,
  savePeriodAttendanceBatchToDb,
} from './attendanceRepo';
export {
  saveSchoolAssignmentToDb,
  saveHomeworkSubmissionToDb,
  saveHomeworkGradeToDb,
  deleteCoursesFromDb,
  deleteStaleGradesFromDb,
  updateCourseEnrollmentInDb,
  deleteGradesForEnrollmentFromDb,
  saveTimetableSlotsToDb,
  deleteTimetableSlotFromDb,
  loadTimetableDayOverridesFromDb,
  saveTimetableDayOverrideToDb,
  deleteTimetableDayOverrideFromDb,
} from './academicsRepo';
export {
  saveSchoolPeriodTimes,
  saveSchoolCampusGates,
  saveTeachersToDb,
  saveSchoolGpsCoordinates,
  deleteStudentFromDb,
  deleteTeacherFromDb,
  uploadSchoolLogo,
  uploadSchoolAttachment,
  persistAvatarChangeToSupabase,
} from './peopleAndSchoolRepo';
