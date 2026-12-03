export async function loadSupabaseSchemaSql(): Promise<string> {
  const mod = await import('../../supabase/schema.sql?raw');
  return mod.default;
}

export async function loadSupabasePatchMigrationSql(): Promise<string> {
  const [
    patchMigrationSql,
    courseClassificationMigrationSql,
    homeworkWorkflowMigrationSql,
    studentRecordsMigrationSql,
    schoolLmsLessonsMigrationSql,
    schoolLmsTeacherCourseRlsMigrationSql,
    teacherWorkspaceScopeMigrationSql,
    rbacPermissionHardeningMigrationSql,
    schoolWideTimetableActivityReadMigrationSql,
    dualRoleTeacherSchoolAdminMigrationSql,
    sessionOperationalRoleMigrationSql,
    teacherSchoolTimetableReadMigrationSql,
    staffSelfAttendanceRlsMigrationSql,
    teacherSchoolAttendanceMonitorReadMigrationSql,
    lifeCityEconomyRpcMigrationSql,
    curriculumMissionsMigrationSql,
    multiplayerGuildTournamentMigrationSql,
    lifeTownLearningEventsStaffScopeMigrationSql,
    hardenGameSubmissionsMigrationSql,
    campusMoePersistenceMigrationSql,
    campusFarmCitySyncMigrationSql,
    schoolHrOpsPdpaBackupMigrationSql,
    allRolesWebPushMigrationSql,
    parentPortalLoginWithoutEmailMigrationSql,
  ] = await Promise.all([
    import('../../supabase/migrations/20261111000002_patch_all_latest_migrations.sql?raw'),
    import('../../supabase/migrations/20261125_course_classification.sql?raw'),
    import('../../supabase/migrations/20261120000004_teacher_homework_workflow.sql?raw'),
    import('../../supabase/migrations/20261120000002_school_student_records.sql?raw'),
    import('../../supabase/migrations/20261120_school_lms_lessons.sql?raw'),
    import('../../supabase/migrations/20261120000001_school_lms_teacher_course_rls.sql?raw'),
    import('../../supabase/migrations/20261123000006_teacher_workspace_scope_admin_writes.sql?raw'),
    import('../../supabase/migrations/20261123000007_rbac_permission_hardening.sql?raw'),
    import('../../supabase/migrations/20261124000001_school_wide_timetable_activity_read.sql?raw'),
    import('../../supabase/migrations/20261124000002_dual_role_teacher_school_admin.sql?raw'),
    import('../../supabase/migrations/20261124000003_session_operational_role.sql?raw'),
    import('../../supabase/migrations/20261126000002_teacher_school_timetable_read.sql?raw'),
    import('../../supabase/migrations/20261130000001_staff_self_attendance_rls_and_fk.sql?raw'),
    import('../../supabase/migrations/20261130000002_teacher_school_attendance_monitor_read.sql?raw'),
    import('../../supabase/migrations/20261201000001_life_city_economy_rpc.sql?raw'),
    import('../../supabase/migrations/20261201000002_curriculum_missions.sql?raw'),
    import('../../supabase/migrations/20261201000003_multiplayer_guild_tournament.sql?raw'),
    import('../../supabase/migrations/20261201000004_lifetown_learning_events_staff_scope.sql?raw'),
    import('../../supabase/migrations/20261201000005_harden_game_submissions.sql?raw'),
    import('../../supabase/migrations/20261129000001_campus_moe_persistence.sql?raw'),
    import('../../supabase/migrations/20261129000002_campus_farm_city_sync.sql?raw'),
    import('../../supabase/migrations/20261202000001_school_hr_ops_pdpa_backup.sql?raw'),
    import('../../supabase/migrations/20261202000002_all_roles_web_push.sql?raw'),
    import('../../supabase/migrations/20261204000001_parent_portal_login_without_email.sql?raw'),
  ]);

  return [
    patchMigrationSql.default,
    courseClassificationMigrationSql.default,
    homeworkWorkflowMigrationSql.default,
    studentRecordsMigrationSql.default,
    schoolLmsLessonsMigrationSql.default,
    schoolLmsTeacherCourseRlsMigrationSql.default,
    teacherWorkspaceScopeMigrationSql.default,
    rbacPermissionHardeningMigrationSql.default,
    schoolWideTimetableActivityReadMigrationSql.default,
    dualRoleTeacherSchoolAdminMigrationSql.default,
    sessionOperationalRoleMigrationSql.default,
    teacherSchoolTimetableReadMigrationSql.default,
    staffSelfAttendanceRlsMigrationSql.default,
    teacherSchoolAttendanceMonitorReadMigrationSql.default,
    lifeCityEconomyRpcMigrationSql.default,
    curriculumMissionsMigrationSql.default,
    multiplayerGuildTournamentMigrationSql.default,
    lifeTownLearningEventsStaffScopeMigrationSql.default,
    hardenGameSubmissionsMigrationSql.default,
    campusMoePersistenceMigrationSql.default,
    campusFarmCitySyncMigrationSql.default,
    schoolHrOpsPdpaBackupMigrationSql.default,
    allRolesWebPushMigrationSql.default,
    parentPortalLoginWithoutEmailMigrationSql.default,
  ].join('\n\n');
}

export async function loadHrOpsPdpaBackupMigrationSql(): Promise<string> {
  const mod = await import('../../supabase/migrations/20261202000001_school_hr_ops_pdpa_backup.sql?raw');
  return mod.default;
}

export async function loadAllRolesWebPushMigrationSql(): Promise<string> {
  const mod = await import('../../supabase/migrations/20261202000002_all_roles_web_push.sql?raw');
  return mod.default;
}

export async function loadStaffInviteRpcSql(): Promise<string> {
  const mod = await import('../../supabase/migrations/20261124_staff_invite_link_rpc.sql?raw');
  return mod.default;
}
