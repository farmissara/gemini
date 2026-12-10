import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { createHash } from 'node:crypto';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { acquireSchedulerLock } from './schedulerLock.ts';

type EnvReader = (name: string) => string;
type Access = {
  user: User;
  client: SupabaseClient;
  admin: SupabaseClient;
  role: string;
  schoolId: string | null;
};

const DIRECT_SCHOOL_TABLES = [
  'admin_coordination_messages', 'announcements', 'arcade_custom_rewards',
  'arcade_player_profiles', 'arcade_reward_events', 'arcade_reward_purchases',
  'arcade_reward_redemptions', 'attendance', 'audit_logs',
  'courses', 'grades', 'homework_submissions', 'learning_indicator_sets',
  'learning_indicators', 'leave_requests', 'parent_notifications', 'parent_student_links',
  'period_attendance', 'school_admissions', 'school_assets', 'school_assignments', 'school_campus_gates', 'school_campus_records', 'school_exam_entitlements',
  'school_hr_duty_shifts', 'school_lesson_completions', 'school_library_books', 'school_library_loans', 'school_lms_lessons', 'school_moe_qualitative', 'school_package_orders',
  'school_pdpa_consents', 'school_period_times', 'school_questions', 'school_student_records', 'school_ai_requests',
  'staff_parent_invitations', 'student_account_invitations', 'student_career_quests',
  'student_learning_indicator_scores', 'students', 'teachers', 'timetable_slots', 'timetable_day_overrides',
] as const;
const REFERENCE_TABLES = ['central_exam_packs', 'moe_standard_catalog', 'package_catalog'] as const;
const SYSTEM_ONLY_TABLES = ['super_admin_settings'] as const;
const ALLOWED_TABLES = new Set<string>([
  'schools', 'user_profiles', 'parent_notification_preferences',
  ...DIRECT_SCHOOL_TABLES, ...REFERENCE_TABLES, ...SYSTEM_ONLY_TABLES,
]);
const RESTORE_ORDER = [
  'schools', 'students', 'user_profiles', 'teachers', 'courses', 'central_exam_packs',
  'school_ai_requests',
  'moe_standard_catalog', 'package_catalog', 'school_period_times', 'learning_indicator_sets',
  'learning_indicators', 'school_questions', 'school_lms_lessons',
  'school_campus_gates', 'school_campus_records', 'school_exam_entitlements', 'school_package_orders',
  'school_moe_qualitative', 'school_student_records', 'school_hr_duty_shifts',
  'school_library_books', 'school_library_loans', 'school_assets', 'school_admissions', 'school_pdpa_consents',
  'student_account_invitations', 'staff_parent_invitations',
  'parent_student_links', 'parent_notification_preferences', 'announcements', 'timetable_slots', 'timetable_day_overrides',
  'school_assignments', 'attendance', 'period_attendance', 'grades', 'homework_submissions',
  'leave_requests', 'student_career_quests', 'student_learning_indicator_scores',
  'arcade_player_profiles', 'arcade_reward_events', 'arcade_reward_purchases',
  'arcade_custom_rewards', 'arcade_reward_redemptions',
  'admin_coordination_messages', 'parent_notifications', 'audit_logs', 'super_admin_settings',
];
const OMITTED_TABLES: Record<string, string> = {
  app_push_subscriptions: 'มี endpoint และกุญแจ push ที่เป็นข้อมูลรับรองเฉพาะอุปกรณ์ จึงไม่ส่งออก/นำเข้าข้ามระบบ',
  parent_push_subscriptions: 'มี endpoint และกุญแจ push ที่เป็นข้อมูลรับรองเฉพาะอุปกรณ์ จึงไม่ส่งออก/นำเข้าข้ามระบบ',
  school_ai_secrets: 'Gemini API keys เป็นข้อมูลลับและไม่รวมในไฟล์สำรอง โรงเรียนต้องตั้งค่าคีย์ใหม่หลังย้ายหรือกู้คืนระบบ',
  school_backup_snapshots: 'ประวัติ Cloud Snapshot แยกเก็บเป็นคลังสำรองต่างหาก เพื่อไม่ให้ซ้อนทับซ้ำในไฟล์สำรอง',
};
const STORAGE_BUCKETS = ['school-logos', 'school-attachments', 'attendance-selfies'] as const;
const MAX_BACKUP_BYTES = 50 * 1024 * 1024;
const PAGE_SIZE = 500;
const BACKUP_TABLE_MIGRATIONS: Record<string, string> = {
  school_campus_records: '20261129000001_campus_moe_persistence.sql',
  school_moe_qualitative: '20261129000001_campus_moe_persistence.sql',
  school_hr_duty_shifts: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_library_books: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_library_loans: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_assets: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_admissions: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_pdpa_consents: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_backup_policies: '20261202000001_school_hr_ops_pdpa_backup.sql',
  school_backup_snapshots: '20261202000001_school_hr_ops_pdpa_backup.sql',
};

export interface ValidatedBackupSchedule {
  enabled: boolean;
  frequency: 'daily' | 'weekly';
  dayOfWeek: number;
  runHourUtc: number;
  retentionCount: number;
  includeStorage: boolean;
}

export function validateBackupScheduleInput(raw: unknown): ValidatedBackupSchedule {
  const input = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const enabled = Boolean(input.enabled);
  const frequency = input.frequency === 'weekly' ? 'weekly' : 'daily';
  const dayOfWeek = Math.trunc(Number(input.dayOfWeek ?? 0));
  const runHourUtc = Math.trunc(Number(input.runHourUtc ?? 19));
  const retentionCount = Math.trunc(Number(input.retentionCount ?? 14));
  const includeStorage = input.includeStorage === undefined ? true : Boolean(input.includeStorage);

  if (!Number.isFinite(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) {
    throw new Error('วันในสัปดาห์สำหรับสำรองข้อมูลต้องอยู่ระหว่าง 0 ถึง 6');
  }
  if (!Number.isFinite(runHourUtc) || runHourUtc < 0 || runHourUtc > 23) {
    throw new Error('ชั่วโมงสำรองอัตโนมัติ (UTC) ต้องอยู่ระหว่าง 0 ถึง 23');
  }
  if (!Number.isFinite(retentionCount) || retentionCount < 1 || retentionCount > 60) {
    throw new Error('จำนวนรอบการเก็บ Snapshot ย้อนหลังต้องอยู่ระหว่าง 1 ถึง 60 ฉบับ');
  }
  return { enabled, frequency, dayOfWeek, runHourUtc, retentionCount, includeStorage };
}

export function isScheduledBackupDue(
  policy: {
    enabled: boolean;
    frequency: 'daily' | 'weekly';
    dayOfWeek: number;
    runHourUtc: number;
    lastRunAt?: string | null;
  },
  now: Date = new Date(),
): boolean {
  if (!policy.enabled) return false;
  if (policy.frequency === 'weekly' && now.getUTCDay() !== policy.dayOfWeek) {
    return false;
  }
  if (now.getUTCHours() < policy.runHourUtc) {
    return false;
  }
  if (policy.lastRunAt) {
    const last = new Date(policy.lastRunAt);
    if (!Number.isNaN(last.getTime())) {
      const sameUtcDay =
        last.getUTCFullYear() === now.getUTCFullYear() &&
        last.getUTCMonth() === now.getUTCMonth() &&
        last.getUTCDate() === now.getUTCDate();
      if (sameUtcDay && last.getUTCHours() >= policy.runHourUtc) {
        return false;
      }
      if (policy.frequency === 'weekly' && now.getTime() - last.getTime() < 5 * 24 * 60 * 60 * 1000) {
        return false;
      }
    }
  }
  return true;
}

export function getSupabaseProjectRef(url: string): string {
  return new URL(url).hostname.split('.')[0];
}

export function getBackupDrillTargetError(
  environment: string,
  sourceProject: unknown,
  targetProject: string,
): string | null {
  if (environment !== 'staging') {
    return 'โหมดซ้อมกู้คืนเปิดได้เฉพาะเซิร์ฟเวอร์ที่กำหนด BACKUP_RESTORE_ENVIRONMENT=staging';
  }
  if (typeof sourceProject !== 'string' || !sourceProject.trim()) {
    return 'ไฟล์สำรองไม่มีรหัสโปรเจกต์ต้นทาง จึงยืนยันการซ้อมกู้คืนบน Staging ไม่ได้';
  }
  if (!targetProject.trim()) return 'ไม่พบรหัสโปรเจกต์ Supabase ปลายทาง';
  if (sourceProject.trim().toLowerCase() === targetProject.trim().toLowerCase()) {
    return 'โปรเจกต์ต้นทางและปลายทางเป็นโปรเจกต์เดียวกัน ยกเลิกการซ้อมเพื่อป้องกันการเขียนทับข้อมูลต้นทาง';
  }
  return null;
}


export function formatBackupSchemaError(table: string, error: { code?: string; message: string }): string {
  const missingTable = error.code === 'PGRST205' ||
    error.message.includes(`Could not find the table 'public.${table}' in the schema cache`);
  if (!missingTable) return `${table}: ${error.message}`;
  const migration = BACKUP_TABLE_MIGRATIONS[table];
  if (migration) {
    return `ฐานข้อมูลยังไม่มีตาราง ${table} กรุณาเปิดไฟล์ supabase/migrations/${migration} แล้วคัดลอก SQL ทั้งหมดไปวางใน Supabase Dashboard > SQL Editor ของโปรเจกต์ที่แอปเชื่อมต่อ จากนั้นกด Run (ไฟล์มีคำสั่ง reload schema อยู่แล้ว)`;
  }
  return `ฐานข้อมูลยังไม่มีตาราง ${table} กรุณาเปิดไฟล์ migration ที่สร้างตารางนี้ แล้วคัดลอก SQL ทั้งหมดไปวางใน Supabase Dashboard > SQL Editor ของโปรเจกต์ที่แอปเชื่อมต่อ จากนั้นกด Run`;
}

function getClients(env: EnvReader, token: string) {
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
  const anonKey = env('SUPABASE_ANON_KEY') || env('SUPABASE_PUBLISHABLE_KEY') ||
    env('VITE_SUPABASE_ANON_KEY') || env('VITE_SUPABASE_PUBLISHABLE_KEY');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return null;
  const client = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { url, client, admin };
}

async function resolveAccess(req: Request, res: Response, env: EnvReader): Promise<Access | null> {
  const match = (req.get('authorization') || '').match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'AUTH_REQUIRED', message: 'กรุณาเข้าสู่ระบบก่อนสำรองข้อมูล' });
    return null;
  }
  const clients = getClients(env, match[1]);
  if (!clients) {
    res.status(503).json({ error: 'BACKUP_NOT_CONFIGURED', message: 'ยังไม่ได้ตั้งค่า service role key ฝั่งเซิร์ฟเวอร์สำหรับศูนย์สำรองข้อมูล' });
    return null;
  }
  const { data: authData, error: authError } = await clients.client.auth.getUser(match[1]);
  if (authError || !authData.user) {
    res.status(401).json({ error: 'INVALID_SESSION', message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    return null;
  }
  const { data: profile, error: profileError } = await clients.client
    .from('user_profiles')
    .select('id, school_id, role, status, full_name_th, full_name_en')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (profileError) {
    res.status(403).json({ error: 'PROFILE_UNAVAILABLE', message: 'ตรวจสอบสิทธิ์ผู้ใช้สำหรับสำรองข้อมูลไม่สำเร็จ' });
    return null;
  }
  if (!profile || profile.status !== 'active') {
    res.status(403).json({ error: 'BACKUP_FORBIDDEN', message: 'บัญชีนี้ไม่มีสิทธิ์สำรองข้อมูล หรือยังไม่เปิดใช้งาน' });
    return null;
  }
  let role = String(profile.role || '');
  let schoolId = typeof profile.school_id === 'string' ? profile.school_id : null;
  if (role === 'teacher' && schoolId && authData.user.email) {
    const { data: teacher } = await clients.admin
      .from('teachers')
      .select('is_school_admin, school_id')
      .eq('school_id', schoolId)
      .ilike('email', authData.user.email)
      .maybeSingle();
    if (teacher?.is_school_admin) role = 'admin';
  }
  if (!['admin', 'super_admin'].includes(role)) {
    res.status(403).json({ error: 'BACKUP_FORBIDDEN', message: 'ศูนย์สำรองข้อมูลใช้ได้เฉพาะผู้ดูแลโรงเรียนและ Super Admin' });
    return null;
  }
  if (role === 'admin' && !schoolId) {
    res.status(403).json({ error: 'SCHOOL_REQUIRED', message: 'บัญชีผู้ดูแลนี้ยังไม่ได้ผูกกับโรงเรียน' });
    return null;
  }
  return { user: authData.user, client: clients.client, admin: clients.admin, role, schoolId };
}

function determineScope(access: Access, requested: URLSearchParams, res: Response) {
  const requestedType = requested.get('scope') || 'school';
  const requestedSchoolId = requested.get('schoolId');
  if (access.role !== 'super_admin') {
    if (requestedType !== 'school' || (requestedSchoolId && requestedSchoolId !== access.schoolId)) {
      res.status(403).json({ error: 'SCOPE_FORBIDDEN', message: 'Admin โรงเรียนสำรอง/กู้คืนได้เฉพาะข้อมูลโรงเรียนของตนเอง' });
      return null;
    }
    return { type: 'school' as const, schoolId: access.schoolId as string };
  }
  if (requestedType === 'all') return { type: 'system' as const, schoolId: null };
  if (requestedType === 'school' && requestedSchoolId) return { type: 'school' as const, schoolId: requestedSchoolId };
  res.status(400).json({ error: 'SCOPE_REQUIRED', message: 'กรุณาเลือกสำรองทั้งระบบหรือเลือกโรงเรียน' });
  return null;
}

async function selectAll(client: SupabaseClient, table: string, configure: (query: any) => any) {
  const all: any[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    let query: any = client.from(table).select('*').range(offset, offset + PAGE_SIZE - 1);
    query = configure(query);
    const { data, error } = await query;
    if (error) throw new Error(formatBackupSchemaError(table, error));
    const rows = (data || []) as any[];
    all.push(...rows);
    if (rows.length < PAGE_SIZE) return all;
  }
}

async function getSchoolProfileIds(client: SupabaseClient, schoolId: string) {
  const ids: string[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client.from('user_profiles').select('id')
      .eq('school_id', schoolId).range(offset, offset + PAGE_SIZE - 1);
    if (error) throw new Error(formatBackupSchemaError('user_profiles', error));
    const rows = data || [];
    ids.push(...rows.map((row) => String(row.id)));
    if (rows.length < PAGE_SIZE) return ids;
  }
}

async function listAuthUsers(admin: SupabaseClient) {
  const users: User[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`ไม่สามารถอ่านรายชื่อบัญชีล็อกอิน: ${error.message}`);
    users.push(...data.users);
    if (data.users.length < 1000) return users;
  }
}

async function listStorageFiles(
  admin: SupabaseClient,
  scope: { type: 'system' | 'school'; schoolId: string | null },
) {
  const files: Array<{ bucket: string; path: string; contentType: string; size: number; sha256: string; contentBase64: string }> = [];
  let totalBytes = 0;
  for (const bucket of STORAGE_BUCKETS) {
    const walk = async (prefix: string, depth: number): Promise<void> => {
      if (depth > 8 || files.length >= 10000) throw new Error('รายการไฟล์ Storage เกินขอบเขตที่สำรองได้');
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 100, offset, sortBy: { column: 'name', order: 'asc' } });
        if (error) throw new Error(`Storage ${bucket}/${prefix}: ${error.message}`);
        const entries = data || [];
        for (const entry of entries) {
          const path = prefix ? `${prefix}/${entry.name}` : entry.name;
          if (entry.id) {
            if (scope.schoolId && path.split('/')[0] !== scope.schoolId) continue;
            const { data: blob, error: downloadError } = await admin.storage.from(bucket).download(path);
            if (downloadError || !blob) throw new Error(`ดาวน์โหลดไฟล์ ${bucket}/${path} เพื่อสำรองไม่สำเร็จ`);
            const bytes = Buffer.from(await blob.arrayBuffer());
            totalBytes += bytes.byteLength;
            if (totalBytes > MAX_BACKUP_BYTES * 0.62) throw new Error('ไฟล์ Storage รวมมีขนาดเกินขีดจำกัดของไฟล์ Backup 50 MB');
            files.push({ bucket, path, contentType: blob.type || 'application/octet-stream', size: bytes.byteLength,
              sha256: createHash('sha256').update(bytes).digest('hex'), contentBase64: bytes.toString('base64') });
          } else {
            if (scope.schoolId && depth === 0 && entry.name !== scope.schoolId) continue;
            await walk(path, depth + 1);
          }
        }
        if (entries.length < 100) break;
      }
    };
    await walk('', 0);
  }
  return files;
}

function safeAccount(user: User, role?: string) {
  return {
    id: user.id,
    email: user.email || null,
    phone: user.phone || null,
    loginName: typeof user.user_metadata?.login_name === 'string' ? user.user_metadata.login_name :
      typeof user.user_metadata?.username === 'string' ? user.user_metadata.username :
      typeof user.user_metadata?.user_name === 'string' ? user.user_metadata.user_name : null,
    emailConfirmed: Boolean(user.email_confirmed_at),
    createdAt: user.created_at,
    lastSignInAt: user.last_sign_in_at || null,
    role: role || null,
    passwordIncluded: false,
  };
}

async function buildBackupWithAdmin(
  admin: SupabaseClient,
  scope: { type: 'system' | 'school'; schoolId: string | null },
  url: string,
  options: { includeStorage?: boolean } = {},
) {
  const includeStorage = options.includeStorage !== false;
  const tables: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  const profileIds = scope.type === 'school' && scope.schoolId
    ? await getSchoolProfileIds(admin, scope.schoolId)
    : [];
  for (const table of RESTORE_ORDER) {
    if (table === 'super_admin_settings' && scope.type !== 'system') continue;
    if (REFERENCE_TABLES.includes(table as (typeof REFERENCE_TABLES)[number]) && scope.type !== 'system') continue;
    let rows: unknown[];
    if (table === 'schools') {
      rows = await selectAll(admin, table, (query) => scope.schoolId ? query.eq('id', scope.schoolId) : query);
    } else if (table === 'user_profiles') {
      rows = await selectAll(admin, table, (query) => scope.schoolId ? query.eq('school_id', scope.schoolId) : query);
    } else if (table === 'parent_notification_preferences') {
      rows = profileIds.length
        ? await selectAll(admin, table, (query) => query.in('profile_id', profileIds))
        : scope.type === 'system' ? await selectAll(admin, table, (query) => query) : [];
    } else if ((DIRECT_SCHOOL_TABLES as readonly string[]).includes(table)) {
      rows = await selectAll(admin, table, (query) => scope.schoolId ? query.eq('school_id', scope.schoolId) : query);
    } else if ((REFERENCE_TABLES as readonly string[]).includes(table)) {
      rows = await selectAll(admin, table, (query) => query);
    } else if ((SYSTEM_ONLY_TABLES as readonly string[]).includes(table)) {
      rows = await selectAll(admin, table, (query) => query);
    } else continue;
    tables[table] = rows;
    counts[table] = rows.length;
  }
  const ids = new Set((tables.user_profiles || []).map((row: any) => String(row.id)));
  const authUsers = await listAuthUsers(admin);
  const accounts = authUsers.filter((user) => scope.type === 'system' || ids.has(user.id)).map((user) => {
    const profile = (tables.user_profiles || []).find((row: any) => row.id === user.id) as any;
    return safeAccount(user, profile?.role);
  });
  const projectRef = getSupabaseProjectRef(url);
  const storageFiles = includeStorage ? await listStorageFiles(admin, scope) : [];
  const tableChecksums = Object.fromEntries(Object.entries(tables).map(([table, rows]) => [
    table, createHash('sha256').update(JSON.stringify(rows)).digest('hex'),
  ]));
  const backupDigest = createHash('sha256').update(JSON.stringify({ scope, tables, storageFiles })).digest('hex');
  return {
    format: 'baanpakkru-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    sourceProject: projectRef,
    scope,
    tables,
    storageFiles,
    accounts,
    counts: { ...counts, storage_files: storageFiles.length, login_accounts: accounts.length },
    exclusions: OMITTED_TABLES,
    security: { passwordsIncluded: false, restoreMode: 'merge-only' },
    manifest: { algorithm: 'sha256', tableChecksums, backupDigest },
  };
}

function getPolicyKeyForScope(scope: { type: 'system' | 'school'; schoolId: string | null }): string {
  return scope.type === 'system' ? '__system__' : String(scope.schoolId || '');
}

async function executeAndStoreSnapshot(
  admin: SupabaseClient,
  url: string,
  params: {
    scope: { type: 'system' | 'school'; schoolId: string | null };
    triggerType: 'manual' | 'scheduled';
    createdBy: string;
    includeStorage: boolean;
    retentionCount: number;
  },
) {
  const policySchoolId = getPolicyKeyForScope(params.scope);
  const backup = await buildBackupWithAdmin(admin, params.scope, url, {
    includeStorage: params.includeStorage,
  });
  const serialized = JSON.stringify(backup);
  const sizeBytes = Buffer.byteLength(serialized, 'utf8');
  if (sizeBytes > MAX_BACKUP_BYTES) {
    throw new Error('ขนาด Snapshot เกินขีดจำกัด 50 MB (แนะนำปิดการแนบ Storage หรือแยกสำรองรายโรงเรียน)');
  }
  const sha256 = createHash('sha256').update(serialized, 'utf8').digest('hex');
  const snapshotId = `snap-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const nowIso = new Date().toISOString();

  const { error: insertErr } = await admin.from('school_backup_snapshots').insert({
    id: snapshotId,
    school_id: policySchoolId,
    scope_type: params.scope.type,
    trigger_type: params.triggerType,
    created_at: nowIso,
    created_by: params.createdBy,
    size_bytes: sizeBytes,
    sha256,
    table_counts: backup.counts,
    storage_files_count: backup.storageFiles.length,
    status: 'ready',
    payload_json: backup,
  });
  if (insertErr) {
    throw new Error(formatBackupSchemaError('school_backup_snapshots', insertErr));
  }

  // Enforce retention count per scope
  const { data: allSnapshots } = await admin
    .from('school_backup_snapshots')
    .select('id, created_at')
    .eq('school_id', policySchoolId)
    .eq('scope_type', params.scope.type)
    .order('created_at', { ascending: false });

  const retentionLimit = Math.max(1, Math.min(60, params.retentionCount || 14));
  const toPrune = (allSnapshots || []).slice(retentionLimit).map((r) => String(r.id));
  if (toPrune.length > 0) {
    await admin.from('school_backup_snapshots').delete().in('id', toPrune);
  }

  await admin
    .from('school_backup_policies')
    .upsert(
      {
        school_id: policySchoolId,
        last_run_at: nowIso,
        last_run_status: 'success',
        last_run_message: `สำรองข้อมูลสำเร็จ (${(sizeBytes / 1024).toFixed(1)} KB)`,
        updated_at: nowIso,
      },
      { onConflict: 'school_id' },
    );

  return {
    id: snapshotId,
    schoolId: policySchoolId,
    scopeType: params.scope.type,
    triggerType: params.triggerType,
    createdAt: nowIso,
    createdBy: params.createdBy,
    sizeBytes,
    sha256,
    tableCounts: backup.counts,
    storageFilesCount: backup.storageFiles.length,
    status: 'ready' as const,
  };
}

function parseBackup(req: Request, res: Response) {
  if (!Buffer.isBuffer(req.body)) {
    res.status(400).json({ error: 'BACKUP_FILE_REQUIRED', message: 'กรุณาเลือกไฟล์สำรองข้อมูล JSON' });
    return null;
  }
  if (req.body.byteLength > MAX_BACKUP_BYTES) {
    res.status(413).json({ error: 'BACKUP_TOO_LARGE', message: 'ไฟล์สำรองมีขนาดเกิน 50 MB' });
    return null;
  }
  try {
    const backup = JSON.parse(req.body.toString('utf8'));
    if (backup?.format !== 'baanpakkru-backup' || backup?.version !== 1 || !backup?.scope || !backup?.tables || typeof backup.tables !== 'object') {
      throw new Error('รูปแบบหรือเวอร์ชันไฟล์ไม่รองรับ');
    }
    for (const [table, rows] of Object.entries(backup.tables)) {
      if (!ALLOWED_TABLES.has(table) || !Array.isArray(rows)) throw new Error(`ตารางในไฟล์ไม่ถูกต้อง: ${table}`);
      if ((rows as unknown[]).some((row) => !row || typeof row !== 'object' || Array.isArray(row))) throw new Error(`ข้อมูลในตาราง ${table} ไม่ถูกต้อง`);
    }
    if (backup.storageFiles !== undefined && !Array.isArray(backup.storageFiles)) throw new Error('รายการไฟล์ Storage ในไฟล์สำรองไม่ถูกต้อง');
    for (const file of backup.storageFiles || []) {
      if (!file || !STORAGE_BUCKETS.includes(file.bucket) || typeof file.path !== 'string' ||
          typeof file.contentBase64 !== 'string' || typeof file.sha256 !== 'string' ||
          !/^[a-f0-9]{64}$/i.test(file.sha256) || file.path.startsWith('/') ||
          file.path.split('/').some((part: string) => !part || part === '.' || part === '..')) {
        throw new Error('ข้อมูลไฟล์ Storage ในไฟล์สำรองไม่ถูกต้อง');
      }
      const bytes = Buffer.from(file.contentBase64, 'base64');
      if (bytes.byteLength !== Number(file.size) ||
          createHash('sha256').update(bytes).digest('hex') !== file.sha256.toLowerCase()) {
        throw new Error(`ไฟล์ Storage ${file.bucket}/${file.path} ไม่ผ่านการตรวจสอบ checksum`);
      }
    }
    if (backup.manifest) {
      if (backup.manifest.algorithm !== 'sha256' || typeof backup.manifest.backupDigest !== 'string' ||
          !/^[a-f0-9]{64}$/i.test(backup.manifest.backupDigest)) throw new Error('Manifest ของไฟล์สำรองไม่ถูกต้อง');
      const digest = createHash('sha256').update(JSON.stringify({
        scope: backup.scope, tables: backup.tables, storageFiles: backup.storageFiles || [],
      })).digest('hex');
      if (digest !== backup.manifest.backupDigest.toLowerCase()) throw new Error('ไฟล์สำรองไม่ผ่านการตรวจสอบ checksum');
      for (const [table, rows] of Object.entries(backup.tables)) {
        const expected = backup.manifest.tableChecksums?.[table];
        const actual = createHash('sha256').update(JSON.stringify(rows)).digest('hex');
        if (expected !== actual) throw new Error(`ตาราง ${table} ไม่ผ่านการตรวจสอบ checksum`);
      }
    }
    return backup;
  } catch (error) {
    res.status(400).json({ error: 'INVALID_BACKUP', message: error instanceof Error ? error.message : 'อ่านไฟล์สำรองไม่สำเร็จ' });
    return null;
  }
}

async function validateRestore(backup: any, access: Access, res: Response) {
  const scope = backup.scope;
  if (scope.type === 'system' && access.role !== 'super_admin') {
    res.status(403).json({ error: 'SCOPE_FORBIDDEN', message: 'เฉพาะ Super Admin เท่านั้นที่กู้คืนข้อมูลทั้งระบบได้' });
    return null;
  }
  if (scope.type === 'school' && (!scope.schoolId || (access.role !== 'super_admin' && scope.schoolId !== access.schoolId))) {
    res.status(403).json({ error: 'SCOPE_FORBIDDEN', message: 'Admin โรงเรียนกู้คืนได้เฉพาะข้อมูลโรงเรียนของตนเอง' });
    return null;
  }
  if (!['school', 'system'].includes(scope.type)) {
    res.status(400).json({ error: 'INVALID_SCOPE', message: 'ขอบเขตในไฟล์สำรองไม่ถูกต้อง' });
    return null;
  }
  const allowedSchoolId = scope.type === 'school' ? scope.schoolId : null;
  if (allowedSchoolId && (backup.storageFiles || []).some((file: any) => !String(file.path || '').startsWith(`${allowedSchoolId}/`))) {
    res.status(403).json({ error: 'STORAGE_SCOPE_MISMATCH', message: 'ไฟล์ Storage มีข้อมูลข้ามโรงเรียน' });
    return null;
  }
  for (const [table, rows] of Object.entries(backup.tables) as Array<[string, any[]]>) {
    if (allowedSchoolId && (REFERENCE_TABLES as readonly string[]).includes(table)) {
      res.status(403).json({ error: 'GLOBAL_TABLE_FORBIDDEN', message: 'ไฟล์สำรองโรงเรียนไม่สามารถแก้ไขข้อมูลอ้างอิงส่วนกลางได้' });
      return null;
    }
    if (allowedSchoolId && (DIRECT_SCHOOL_TABLES as readonly string[]).includes(table) && rows.some((row) => String(row.school_id || '') !== allowedSchoolId)) {
      res.status(403).json({ error: 'SCHOOL_MISMATCH', message: `ตาราง ${table} ต้องระบุ school_id ของโรงเรียนที่เลือกทุกรายการ` });
      return null;
    }
    if (table === 'super_admin_settings' && access.role !== 'super_admin') {
      res.status(403).json({ error: 'SYSTEM_SETTING_FORBIDDEN', message: 'เฉพาะ Super Admin เท่านั้นที่กู้คืนค่าระบบได้' });
      return null;
    }
    if (table === 'schools' && allowedSchoolId && rows.some((row) => String(row.id) !== allowedSchoolId)) {
      res.status(403).json({ error: 'SCHOOL_MISMATCH', message: 'ไฟล์มีข้อมูลโรงเรียนอื่นปะปนอยู่' });
      return null;
    }
    if (allowedSchoolId && rows.some((row) => row.school_id && String(row.school_id) !== allowedSchoolId)) {
      res.status(403).json({ error: 'SCHOOL_MISMATCH', message: `ตาราง ${table} มีข้อมูลข้ามโรงเรียน` });
      return null;
    }
    if (allowedSchoolId && table === 'user_profiles' && rows.some((row) => row.role === 'super_admin')) {
      res.status(403).json({ error: 'ROLE_ESCALATION', message: 'ไฟล์โรงเรียนไม่สามารถกำหนดบัญชี Super Admin ได้' });
      return null;
    }
    if (allowedSchoolId && table === 'user_profiles') {
      const { data: currentProfiles, error } = await access.client.from('user_profiles').select('id, role, school_id').eq('school_id', allowedSchoolId);
      if (error) {
        res.status(403).json({ error: 'PROFILE_VALIDATION_FAILED', message: 'ตรวจสอบบัญชีในโรงเรียนเพื่อกู้คืนไม่สำเร็จ' });
        return null;
      }
      const currentById = new Map((currentProfiles || []).map((profile) => [String(profile.id), profile]));
      if (rows.some((row) => {
        const current = currentById.get(String(row.id));
        return String(row.school_id || '') !== allowedSchoolId || !current || row.role !== current.role;
      })) {
        res.status(403).json({ error: 'PROFILE_CHANGE_FORBIDDEN', message: 'กู้คืนได้เฉพาะโปรไฟล์ที่มีอยู่และห้ามเปลี่ยนบทบาทผู้ใช้ผ่านไฟล์สำรอง' });
        return null;
      }
    }
    if (allowedSchoolId && table === 'parent_notification_preferences') {
      const { data: schoolProfiles, error } = await access.client.from('user_profiles').select('id').eq('school_id', allowedSchoolId);
      if (error) {
        res.status(403).json({ error: 'PROFILE_VALIDATION_FAILED', message: 'ตรวจสอบบัญชีโรงเรียนเพื่อกู้คืนไม่สำเร็จ' });
        return null;
      }
      const profileIds = new Set((schoolProfiles || []).map((profile) => String(profile.id)));
      if (rows.some((row) => !profileIds.has(String(row.profile_id)))) {
        res.status(403).json({ error: 'SCHOOL_MISMATCH', message: 'ข้อมูลการแจ้งเตือนมีบัญชีนอกโรงเรียนปะปนอยู่' });
        return null;
      }
    }
  }
  const tablesToCheck = (Object.entries(backup.tables) as Array<[string, any[]]>)
    .filter(([, rows]) => rows.length > 0);
  for (let index = 0; index < tablesToCheck.length; index += 8) {
    const checks = await Promise.all(tablesToCheck.slice(index, index + 8).map(async ([table]) => {
      const { error } = await access.admin.from(table).select('*').limit(0);
      return error ? { table, error } : null;
    }));
    const failedCheck = checks.find((check) => check !== null);
    if (failedCheck) {
      res.status(409).json({
        error: 'RESTORE_SCHEMA_MISMATCH',
        message: formatBackupSchemaError(failedCheck.table, failedCheck.error),
      });
      return null;
    }
  }
  const bucketsToCheck = Array.from(new Set<string>(
    (backup.storageFiles || []).map((file: { bucket: string }) => file.bucket)
  ));
  for (const bucket of bucketsToCheck) {
    const { error } = await access.admin.storage.getBucket(bucket);
    if (error) {
      res.status(409).json({
        error: 'RESTORE_STORAGE_MISMATCH',
        message: `Storage bucket ${bucket} ไม่พร้อมใช้งาน กรุณาติดตั้ง migration ที่สร้าง bucket นี้ก่อนกู้คืน (${error.message})`,
      });
      return null;
    }
  }
  return { type: scope.type as 'school' | 'system', schoolId: allowedSchoolId };
}

export function createBackupRouter(getEnv: EnvReader) {
  const router = Router();
  const getProjectRef = () => {
    const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
    return url ? getSupabaseProjectRef(url) : '';
  };
  const requireDrillTarget = (
    access: Access,
    backup: { sourceProject?: unknown },
    res: Response,
  ) => {
    if (access.role !== 'super_admin') {
      res.status(403).json({ error: 'DRILL_FORBIDDEN', message: 'โหมดซ้อมกู้คืน Staging ใช้ได้เฉพาะ Super Admin' });
      return null;
    }
    const targetProject = getProjectRef();
    const message = getBackupDrillTargetError(
      getEnv('BACKUP_RESTORE_ENVIRONMENT'),
      backup.sourceProject,
      targetProject,
    );
    if (message) {
      res.status(409).json({ error: 'DRILL_TARGET_UNSAFE', message });
      return null;
    }
    return targetProject;
  };

  router.get('/drill-status', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    if (access.role !== 'super_admin') {
      res.status(403).json({ error: 'DRILL_FORBIDDEN', message: 'ตรวจสอบโหมดซ้อมกู้คืนได้เฉพาะ Super Admin' });
      return;
    }
    const targetProject = getProjectRef();
    const environment = getEnv('BACKUP_RESTORE_ENVIRONMENT');
    res.json({
      enabled: environment === 'staging' && Boolean(targetProject),
      environment: environment || 'unspecified',
      targetProject: targetProject || null,
    });
  });

  router.get('/', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
    try {
      const backup = await buildBackupWithAdmin(access.admin, scope, url);
      const serialized = JSON.stringify(backup);
      if (Buffer.byteLength(serialized, 'utf8') > MAX_BACKUP_BYTES) {
        res.status(413).json({ error: 'BACKUP_TOO_LARGE', message: 'ไฟล์สำรองรวมข้อมูล Storage เกิน 50 MB กรุณาสำรองโรงเรียนแยกเป็นรายโรงเรียน' });
        return;
      }
      const filenameScope = scope.type === 'system' ? 'system' : String(scope.schoolId).replace(/[^a-zA-Z0-9_-]/g, '_');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="baanpakkru-backup-${filenameScope}-${new Date().toISOString().slice(0, 10)}.json"`);
      res.setHeader('Cache-Control', 'no-store');
      res.send(serialized);
    } catch (error) {
      res.status(502).json({ error: 'BACKUP_FAILED', message: error instanceof Error ? error.message : 'สำรองข้อมูลไม่สำเร็จ' });
    }
  });
  router.post('/validate', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const backup = parseBackup(req, res);
    if (!backup) return;
    const scope = await validateRestore(backup, access, res);
    if (!scope) return;
    const counts = Object.fromEntries(Object.entries(backup.tables).map(([table, rows]) => [table, (rows as unknown[]).length]));
    const storageFilesByBucket = Object.fromEntries(
      STORAGE_BUCKETS.map((bucket) => [
        bucket,
        (backup.storageFiles || []).filter((file: { bucket: string }) => file.bucket === bucket).length,
      ]),
    );
    const targetProject = getProjectRef();
    res.json({
      valid: true,
      scope,
      exportedAt: backup.exportedAt,
      sourceProject: backup.sourceProject,
      targetProject: targetProject || null,
      sameProject: Boolean(
        backup.sourceProject &&
          String(backup.sourceProject).toLowerCase() === targetProject.toLowerCase(),
      ),
      counts,
      storageFilesByBucket,
      exclusions: OMITTED_TABLES,
      loginAccounts: Array.isArray(backup.accounts) ? backup.accounts.length : 0,
      passwordsIncluded: false,
      mergeOnly: true,
    });
  });

  router.post('/drill/validate', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const backup = parseBackup(req, res);
    if (!backup) return;
    const targetProject = requireDrillTarget(access, backup, res);
    if (!targetProject) return;
    const scope = await validateRestore(backup, access, res);
    if (!scope) return;
    const counts = Object.fromEntries(Object.entries(backup.tables).map(([table, rows]) => [table, (rows as unknown[]).length]));
    const storageFilesByBucket = Object.fromEntries(
      STORAGE_BUCKETS.map((bucket) => [
        bucket,
        (backup.storageFiles || []).filter((file: { bucket: string }) => file.bucket === bucket).length,
      ]),
    );
    res.json({
      valid: true,
      drill: true,
      environment: 'staging',
      scope,
      exportedAt: backup.exportedAt,
      sourceProject: backup.sourceProject,
      targetProject,
      counts,
      storageFilesByBucket,
      exclusions: OMITTED_TABLES,
      loginAccounts: Array.isArray(backup.accounts) ? backup.accounts.length : 0,
      passwordsIncluded: false,
      mergeOnly: true,
    });
  });

  router.post('/restore', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const backup = parseBackup(req, res);
    if (!backup) return;
    const scope = await validateRestore(backup, access, res);
    if (!scope) return;
    await restoreBackup(backup, access, res);
  });

  router.get('/schedule', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const policyKey = getPolicyKeyForScope(scope);
    const defaultPolicy = {
      schoolId: policyKey,
      enabled: false,
      frequency: 'daily' as const,
      dayOfWeek: 0,
      runHourUtc: 19,
      retentionCount: 14,
      includeStorage: true,
      lastRunAt: undefined as string | undefined,
      lastRunStatus: 'never' as const,
      lastRunMessage: undefined as string | undefined,
      updatedBy: '',
      updatedAt: new Date().toISOString(),
    };

    const { data, error } = await access.admin
      .from('school_backup_policies')
      .select('*')
      .eq('school_id', policyKey)
      .maybeSingle();

    if (error) {
      const missingTable = error.code === 'PGRST205' || error.message.includes('school_backup_policies');
      if (missingTable) {
        res.json({
          schemaReady: false,
          migrationMessage: formatBackupSchemaError('school_backup_policies', error),
          policy: defaultPolicy,
        });
        return;
      }
      res.status(502).json({ error: 'SCHEDULE_LOAD_FAILED', message: error.message });
      return;
    }

    res.json({
      schemaReady: true,
      policy: data
        ? {
            schoolId: String(data.school_id),
            enabled: Boolean(data.enabled),
            frequency: data.frequency === 'weekly' ? 'weekly' : 'daily',
            dayOfWeek: Number(data.day_of_week ?? 0),
            runHourUtc: Number(data.run_hour_utc ?? 19),
            retentionCount: Number(data.retention_count ?? 14),
            includeStorage: Boolean(data.include_storage ?? true),
            lastRunAt: data.last_run_at || undefined,
            lastRunStatus: data.last_run_status || 'never',
            lastRunMessage: data.last_run_message || undefined,
            updatedBy: String(data.updated_by || ''),
            updatedAt: String(data.updated_at || new Date().toISOString()),
          }
        : defaultPolicy,
    });
  });

  router.put('/schedule', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const policyKey = getPolicyKeyForScope(scope);

    let validated: ValidatedBackupSchedule;
    try {
      validated = validateBackupScheduleInput(req.body);
    } catch (err) {
      res.status(400).json({ error: 'INVALID_SCHEDULE', message: err instanceof Error ? err.message : 'ค่ากำหนดเวลาไม่ถูกต้อง' });
      return;
    }

    const actorName = String(access.user.email || access.user.id);
    const nowIso = new Date().toISOString();
    const { data, error } = await access.admin
      .from('school_backup_policies')
      .upsert(
        {
          school_id: policyKey,
          enabled: validated.enabled,
          frequency: validated.frequency,
          day_of_week: validated.dayOfWeek,
          run_hour_utc: validated.runHourUtc,
          retention_count: validated.retentionCount,
          include_storage: validated.includeStorage,
          updated_by: actorName,
          updated_at: nowIso,
        },
        { onConflict: 'school_id' },
      )
      .select('*')
      .single();

    if (error) {
      const missingTable = error.code === 'PGRST205' || error.message.includes('school_backup_policies');
      res.status(missingTable ? 409 : 502).json({
        error: missingTable ? 'MIGRATION_REQUIRED' : 'SCHEDULE_SAVE_FAILED',
        message: formatBackupSchemaError('school_backup_policies', error),
      });
      return;
    }

    res.json({
      ok: true,
      policy: {
        schoolId: String(data.school_id),
        enabled: Boolean(data.enabled),
        frequency: data.frequency === 'weekly' ? 'weekly' : 'daily',
        dayOfWeek: Number(data.day_of_week ?? 0),
        runHourUtc: Number(data.run_hour_utc ?? 19),
        retentionCount: Number(data.retention_count ?? 14),
        includeStorage: Boolean(data.include_storage ?? true),
        lastRunAt: data.last_run_at || undefined,
        lastRunStatus: data.last_run_status || 'never',
        lastRunMessage: data.last_run_message || undefined,
        updatedBy: String(data.updated_by || ''),
        updatedAt: String(data.updated_at || nowIso),
      },
    });
  });

  router.get('/snapshots', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const policyKey = getPolicyKeyForScope(scope);

    const { data, error } = await access.admin
      .from('school_backup_snapshots')
      .select('id, school_id, scope_type, trigger_type, created_at, created_by, size_bytes, sha256, table_counts, storage_files_count, status, notes')
      .eq('school_id', policyKey)
      .eq('scope_type', scope.type)
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      const missingTable = error.code === 'PGRST205' || error.message.includes('school_backup_snapshots');
      if (missingTable) {
        res.json({
          schemaReady: false,
          migrationMessage: formatBackupSchemaError('school_backup_snapshots', error),
          snapshots: [],
        });
        return;
      }
      res.status(502).json({ error: 'SNAPSHOTS_LOAD_FAILED', message: error.message });
      return;
    }

    res.json({
      schemaReady: true,
      snapshots: (data || []).map((row) => ({
        id: String(row.id),
        schoolId: String(row.school_id),
        scopeType: row.scope_type === 'system' ? 'system' : 'school',
        triggerType: row.trigger_type === 'scheduled' ? 'scheduled' : 'manual',
        createdAt: String(row.created_at),
        createdBy: String(row.created_by || ''),
        sizeBytes: Number(row.size_bytes || 0),
        sha256: String(row.sha256 || ''),
        tableCounts: (row.table_counts || {}) as Record<string, number>,
        storageFilesCount: Number(row.storage_files_count || 0),
        status: row.status === 'failed' ? 'failed' : 'ready',
        notes: row.notes || undefined,
      })),
    });
  });

  router.post('/snapshots/run', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
    const policyKey = getPolicyKeyForScope(scope);

    try {
      const { data: policyRow } = await access.admin
        .from('school_backup_policies')
        .select('include_storage, retention_count')
        .eq('school_id', policyKey)
        .maybeSingle();

      const bodyIncludeStorage = (req.body as Record<string, unknown> | undefined)?.includeStorage;
      const includeStorage =
        typeof bodyIncludeStorage === 'boolean'
          ? bodyIncludeStorage
          : Boolean(policyRow?.include_storage ?? true);
      const retentionCount = Number(policyRow?.retention_count ?? 14);

      const snapshot = await executeAndStoreSnapshot(access.admin, url, {
        scope,
        triggerType: 'manual',
        createdBy: String(access.user.email || access.user.id),
        includeStorage,
        retentionCount,
      });

      res.status(201).json({ ok: true, snapshot });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'สร้าง Cloud Snapshot ไม่สำเร็จ';
      const isSchema = msg.includes('school_backup_snapshots') || msg.includes('migration');
      res.status(isSchema ? 409 : 502).json({
        error: isSchema ? 'MIGRATION_REQUIRED' : 'SNAPSHOT_RUN_FAILED',
        message: msg,
      });
    }
  });

  router.get('/snapshots/:id/download', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const scope = determineScope(access, new URLSearchParams(req.query as Record<string, string>), res);
    if (!scope) return;
    const policyKey = getPolicyKeyForScope(scope);
    const snapshotId = String(req.params.id || '').trim();
    if (!snapshotId) {
      res.status(400).json({ error: 'SNAPSHOT_ID_REQUIRED', message: 'ระบุรหัส Snapshot' });
      return;
    }

    const { data, error } = await access.admin
      .from('school_backup_snapshots')
      .select('id, school_id, scope_type, created_at, payload_json')
      .eq('id', snapshotId)
      .eq('school_id', policyKey)
      .maybeSingle();

    if (error) {
      res.status(502).json({ error: 'SNAPSHOT_DOWNLOAD_FAILED', message: error.message });
      return;
    }
    if (!data || !data.payload_json) {
      res.status(404).json({ error: 'SNAPSHOT_NOT_FOUND', message: 'ไม่พบไฟล์ Snapshot ในขอบเขตโรงเรียนนี้' });
      return;
    }

    const serialized = JSON.stringify(data.payload_json);
    const filenameScope = scope.type === 'system' ? 'system' : policyKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="baanpakkru-snapshot-${filenameScope}-${String(data.created_at).slice(0, 10)}.json"`,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.send(serialized);
  });

  router.post('/drill/restore', async (req: Request, res: Response) => {
    const access = await resolveAccess(req, res, getEnv);
    if (!access) return;
    const backup = parseBackup(req, res);
    if (!backup) return;
    const targetProject = requireDrillTarget(access, backup, res);
    if (!targetProject) return;
    const scope = await validateRestore(backup, access, res);
    if (!scope) return;
    await restoreBackup(backup, access, res, { environment: 'staging', targetProject });
  });

  return router;
}

export function startScheduledBackupScheduler(getEnv: EnvReader): () => void {
  const CHECK_INTERVAL_MS = 15 * 60 * 1000;
  let running = false;

  const tick = async () => {
    if (running) return;
    running = true;
    let lease: Awaited<ReturnType<typeof acquireSchedulerLock>> | null = null;
    try {
      lease = await acquireSchedulerLock(getEnv, 'scheduled-backup-sweep', 10 * 60 * 1000);
      if (!lease.acquired) return;

      const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
      const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
      if (!url || !serviceKey) return;

      const admin = createClient(url, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: policies, error } = await admin
        .from('school_backup_policies')
        .select('*')
        .eq('enabled', true);

      if (error || !policies?.length) return;

      const now = new Date();
      for (const row of policies) {
        const due = isScheduledBackupDue(
          {
            enabled: Boolean(row.enabled),
            frequency: row.frequency === 'weekly' ? 'weekly' : 'daily',
            dayOfWeek: Number(row.day_of_week ?? 0),
            runHourUtc: Number(row.run_hour_utc ?? 19),
            lastRunAt: row.last_run_at || null,
          },
          now,
        );
        if (!due) continue;

        const schoolKey = String(row.school_id || '');
        const scope =
          schoolKey === '__system__'
            ? { type: 'system' as const, schoolId: null }
            : { type: 'school' as const, schoolId: schoolKey };

        try {
          await executeAndStoreSnapshot(admin, url, {
            scope,
            triggerType: 'scheduled',
            createdBy: 'auto-scheduler',
            includeStorage: Boolean(row.include_storage ?? true),
            retentionCount: Number(row.retention_count ?? 14),
          });
        } catch (err) {
          await admin
            .from('school_backup_policies')
            .update({
              last_run_at: new Date().toISOString(),
              last_run_status: 'failed',
              last_run_message: err instanceof Error ? err.message : 'Automated backup failed',
              updated_at: new Date().toISOString(),
            })
            .eq('school_id', schoolKey);
        }
      }
    } catch {
      // ignore background tick errors when schema isn't migrated yet
    } finally {
      if (lease?.acquired) {
        await lease.release().catch(() => undefined);
      }
      running = false;
    }
  };

  const timer = setInterval(() => {
    void tick();
  }, CHECK_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();

  return () => clearInterval(timer);
}

async function restoreBackup(
  backup: any,
  access: Access,
  res: Response,
  target: { environment?: string; targetProject?: string } = {},
) {
  const imported: Record<string, number> = {};
  const skipped: Record<string, number> = {};
  let cachedAuthUsers: User[] | null = null;
  const getCachedAuthUsers = async () => {
    if (!cachedAuthUsers) cachedAuthUsers = await listAuthUsers(access.admin);
    return cachedAuthUsers;
  };
  try {
    for (const table of RESTORE_ORDER) {
      const sourceRows = backup.tables[table] as any[] | undefined;
      if (!sourceRows?.length) continue;
      let rows = sourceRows;
      if (table === 'user_profiles') {
        const authUsers = await getCachedAuthUsers();
        const existingIds = new Set(authUsers.map((user) => user.id));
        rows = sourceRows.filter((row) => existingIds.has(String(row.id)));
        if (rows.length !== sourceRows.length) skipped[table] = sourceRows.length - rows.length;
      }
      let tableImported = 0;
      for (let i = 0; i < rows.length; i += 100) {
        const chunk = rows.slice(i, i + 100);
        const { error } = await access.admin.from(table).upsert(chunk);
        if (error) throw new Error(`${table} (${tableImported}/${rows.length}): ${error.message}`);
        tableImported += chunk.length;
      }
      imported[table] = tableImported;
    }
    const restoredFiles: string[] = [];
    for (const file of backup.storageFiles || []) {
      const bytes = Buffer.from(String(file.contentBase64), 'base64');
      const digest = createHash('sha256').update(bytes).digest('hex');
      if (digest !== String(file.sha256).toLowerCase() || bytes.byteLength !== Number(file.size)) {
        throw new Error(`ไฟล์ Storage ${file.bucket}/${file.path} ไม่ผ่านการตรวจสอบ checksum`);
      }
      const { error } = await access.admin.storage.from(file.bucket).upload(file.path, bytes, {
        contentType: file.contentType || 'application/octet-stream', upsert: true,
      });
      if (error) throw new Error(`Storage ${file.bucket}/${file.path}: ${error.message}`);
      restoredFiles.push(`${file.bucket}/${file.path}`);
    }
    const sourceAccounts = Array.isArray(backup.accounts) ? backup.accounts : [];
    const existingAuth = await getCachedAuthUsers();
    const existingEmails = new Set(existingAuth.map((user) => (user.email || '').toLowerCase()).filter(Boolean));
    const missingAccounts = sourceAccounts
      .filter((account: any) => account.email && !existingEmails.has(String(account.email).toLowerCase()))
      .map((account: any) => ({ email: account.email, role: account.role || null }));
    res.json({
      ok: true,
      imported,
      skipped,
      restoredStorageFiles: restoredFiles.length,
      missingAccounts,
      passwordsIncluded: false,
      ...target,
      message: 'นำเข้าด้วยการเพิ่ม/ปรับปรุงข้อมูล ไม่ลบแถวเดิม หากมีบัญชีล็อกอินหายไปต้องเชิญหรือสร้างบัญชีใหม่และตั้งรหัสผ่านใหม่',
    });
  } catch (error) {
    res.status(207).json({
      ok: false,
      partial: true,
      imported,
      skipped,
      ...target,
      error: error instanceof Error ? error.message : 'นำเข้าข้อมูลได้บางส่วน กรุณาตรวจรายงานและนำเข้าไฟล์เดิมซ้ำได้',
    });
  }
}

export function backupRawParser() {
  return express.raw({ type: 'application/octet-stream', limit: MAX_BACKUP_BYTES });
}
