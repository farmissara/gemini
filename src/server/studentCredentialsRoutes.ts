import { createHash } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

type EnvReader = (name: string) => string;

const BULK_CREATE_CONCURRENCY = 5;

export type StudentCredentialOperation =
  | 'create'
  | 'reset'
  | 'create_all_missing'
  | 'delete_account'
  | 'create_parent'
  | 'reset_parent'
  | 'create_all_missing_parents'
  | 'delete_parent_account';

interface StudentRecord {
  id: string;
  student_id_number: string;
  date_of_birth?: string | null;
  first_name_th: string | null;
  last_name_th: string | null;
  first_name_en: string | null;
  last_name_en: string | null;
  avatar_url: string | null;
  guardian_name?: string | null;
  guardian_phone?: string | null;
}

export interface SchoolInitialPasswordOptions {
  defaultPasswordType?: string | null;
  shortIdPasswordPrefix?: string | null;
  dateOfBirth?: string | null;
}

export interface StudentCredential {
  studentIdNumber: string;
  temporaryPassword: string;
  expiresAt: string | null;
}

export interface ParentCredential {
  userId: string;
  studentIdNumber: string;
  guardianName: string;
  guardianPhone?: string;
  loginIdentifiers: string[];
  temporaryPassword: string;
  linkedToExistingParent?: boolean;
  expiresAt: string | null;
}

function formatThaiBirthdatePassword(dateOfBirth?: string | null): string {
  const match = (dateOfBirth || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';
  const yearNum = Number(match[1]);
  if (!Number.isFinite(yearNum) || yearNum < 1900) return '';
  const beYear = yearNum < 2400 ? yearNum + 543 : yearNum;
  return `${match[3]}${match[2]}${beYear}`;
}

export function normalizeGuardianPhoneDigits(phone?: string | null): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  return digits.length >= 8 ? digits : '';
}

export function getStudentInitialPassword(
  studentIdNumber: string,
  options?: SchoolInitialPasswordOptions
): string {
  const rawId = (studentIdNumber || '').trim();
  if (!rawId) return '';
  if (options?.defaultPasswordType === 'birthdate') {
    const dobPassword = formatThaiBirthdatePassword(options.dateOfBirth);
    if (dobPassword.length >= 6) return dobPassword;
  }
  const prefix = (options?.shortIdPasswordPrefix || '').trim();
  if (rawId.length < 6 && prefix) {
    const prefixed = `${prefix}${rawId}`;
    return prefixed.length >= 6 ? prefixed : prefixed.padStart(6, '0');
  }
  return rawId.length >= 6 ? rawId : rawId.padStart(6, '0');
}

export function getParentInitialPassword(
  studentIdNumber: string,
  options?: SchoolInitialPasswordOptions & { guardianPhone?: string | null }
): string {
  const phoneDigits = normalizeGuardianPhoneDigits(options?.guardianPhone);
  if (phoneDigits) return phoneDigits;

  const basePassword = getStudentInitialPassword(studentIdNumber, options);
  if (!basePassword) return '';
  if (basePassword.length < 6) {
    return basePassword.padStart(6, '0');
  }
  return basePassword;
}

export function formatStudentPasswordPolicyError(
  initialPassword: string,
  rawMessage: string,
  studentIdNumber?: string
): string {
  if (/at least \d+ characters|weak_password|password.*short|minimum length/i.test(rawMessage)) {
    const displayId = (studentIdNumber || initialPassword).trim();
    return `รหัสนักเรียน "${displayId}" (${displayId.length} ตัวอักษร) ใช้เป็นชื่อผู้ใช้ได้ตามปกติ แต่ระบบยืนยันตัวตน (Supabase Auth) กำหนดความยาวรหัสผ่านขั้นต่ำไว้ที่ 6 ตัวอักษร รหัสผ่านเริ่มต้น "${initialPassword}" จึงไม่ผ่านเกณฑ์ — กรุณาตั้ง "คำนำหน้ารหัสผ่านเริ่มต้น" ในแท็บตั้งค่าล็อกอินนักเรียน (เช่น 00 จะได้รหัส 00${displayId}) หรือใช้วันเดือนปีเกิดเป็นรหัสเริ่มต้น หรือปรับ Minimum password length ใน Supabase Auth`;
  }
  return rawMessage;
}

export function getSyntheticStudentEmail(schoolId: string, studentId: string): string {
  const hash = createHash('sha256').update(`${schoolId}:${studentId}`, 'utf8').digest('hex');
  return `student-${hash}@accounts.eduverse.invalid`;
}

export function getSyntheticParentEmail(schoolId: string, studentId: string): string {
  const hash = createHash('sha256').update(`${schoolId}:parent:${studentId}`, 'utf8').digest('hex');
  return `parent-${hash}@accounts.eduverse.invalid`;
}

export interface StudentCredentialPasswordConfigInput {
  defaultPasswordType?: 'student_id' | 'birthdate' | 'custom' | 'pin';
  shortIdPasswordPrefix?: string;
}

export function validateStudentCredentialPayload(body: unknown):
  | {
      ok: true;
      operation: StudentCredentialOperation;
      schoolId: string;
      studentId: string;
      userId?: string;
      studentIds?: string[];
      guardianName?: string;
      guardianPhone?: string;
      passwordConfig?: StudentCredentialPasswordConfigInput;
    }
  | { ok: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be valid JSON.' };
  }
  const record = body as Record<string, unknown>;
  const operation =
    record.operation === 'create' ||
    record.operation === 'reset' ||
    record.operation === 'create_all_missing' ||
    record.operation === 'delete_account' ||
    record.operation === 'create_parent' ||
    record.operation === 'reset_parent' ||
    record.operation === 'create_all_missing_parents' ||
    record.operation === 'delete_parent_account'
      ? record.operation
      : null;
  const schoolId = typeof record.schoolId === 'string' ? record.schoolId.trim() : '';
  const studentId = typeof record.studentId === 'string' ? record.studentId.trim() : '';
  const userId = typeof record.userId === 'string' ? record.userId.trim() : '';
  const guardianName = typeof record.guardianName === 'string' ? record.guardianName.trim().slice(0, 160) : '';
  const guardianPhone = typeof record.guardianPhone === 'string' ? record.guardianPhone.trim().slice(0, 40) : '';

  if (!operation || !schoolId || schoolId.length > 128) {
    return { ok: false, error: 'An operation and valid schoolId are required.' };
  }
  if ((operation === 'delete_account' || operation === 'delete_parent_account') && (!userId || userId.length > 128)) {
    return { ok: false, error: 'A valid userId is required for delete operations.' };
  }
  if (
    (operation === 'create' || operation === 'reset' || operation === 'create_parent') &&
    (!studentId || studentId.length > 128)
  ) {
    return { ok: false, error: 'A valid studentId is required for single-student operations.' };
  }
  if (operation === 'reset_parent' && !userId && !studentId) {
    return { ok: false, error: 'A valid userId or studentId is required for reset_parent operations.' };
  }
  if (userId.length > 128 || studentId.length > 128) {
    return { ok: false, error: 'Identifier exceeds maximum allowed length.' };
  }

  let parsedStudentIds: string[] | undefined;
  if (Array.isArray(record.studentIds)) {
    const cleaned = Array.from(
      new Set(
        record.studentIds
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim())
          .filter((item) => item.length > 0 && item.length <= 128)
      )
    );
    if (cleaned.length > 0) {
      parsedStudentIds = cleaned;
    }
  }

  let parsedPasswordConfig: StudentCredentialPasswordConfigInput | undefined;
  if (record.passwordConfig && typeof record.passwordConfig === 'object') {
    const rawCfg = record.passwordConfig as Record<string, unknown>;
    const cfg: StudentCredentialPasswordConfigInput = {};
    if (
      rawCfg.defaultPasswordType === 'student_id' ||
      rawCfg.defaultPasswordType === 'birthdate' ||
      rawCfg.defaultPasswordType === 'custom' ||
      rawCfg.defaultPasswordType === 'pin'
    ) {
      cfg.defaultPasswordType = rawCfg.defaultPasswordType;
    }
    if (typeof rawCfg.shortIdPasswordPrefix === 'string') {
      cfg.shortIdPasswordPrefix = rawCfg.shortIdPasswordPrefix.replace(/\s+/g, '').slice(0, 12);
    }
    if (Object.keys(cfg).length > 0) {
      parsedPasswordConfig = cfg;
    }
  }

  return {
    ok: true,
    operation,
    schoolId,
    studentId,
    ...(userId ? { userId } : {}),
    ...(parsedStudentIds ? { studentIds: parsedStudentIds } : {}),
    ...(guardianName ? { guardianName } : {}),
    ...(guardianPhone ? { guardianPhone } : {}),
    ...(parsedPasswordConfig ? { passwordConfig: parsedPasswordConfig } : {}),
  };
}

function getSupabaseServerClients(env: EnvReader, token: string): {
  userClient: SupabaseClient;
  serviceClient: SupabaseClient;
} | null {
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    env('SUPABASE_ANON_KEY') ||
    env('SUPABASE_PUBLISHABLE_KEY') ||
    env('VITE_SUPABASE_ANON_KEY') ||
    env('VITE_SUPABASE_PUBLISHABLE_KEY') ||
    serviceKey;
  if (!url || !anonKey || !serviceKey) return null;

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const serviceClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { userClient, serviceClient };
}

function createAuthEmailLookup(serviceClient: SupabaseClient): () => Promise<Map<string, string>> {
  let cachedPromise: Promise<Map<string, string>> | null = null;
  return () => {
    if (cachedPromise) return cachedPromise;
    cachedPromise = (async () => {
      const map = new Map<string, string>();
      for (let page = 1; page <= 50; page += 1) {
        const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) {
          console.error('[Student Credentials] Could not list auth users for recovery:', error.message);
          break;
        }
        const users = data?.users || [];
        for (const user of users) {
          if (user.email) {
            map.set(user.email.toLowerCase(), user.id);
          }
        }
        if (users.length < 1000) break;
      }
      return map;
    })();
    return cachedPromise;
  };
}

async function createStudentAccount(
  serviceClient: SupabaseClient,
  schoolId: string,
  student: StudentRecord,
  passwordConfig?: { defaultPasswordType?: string | null; shortIdPasswordPrefix?: string | null },
  getAuthEmailIndex?: () => Promise<Map<string, string>>
): Promise<{ credential?: StudentCredential; alreadyExists?: boolean; reason?: string }> {
  const cleanStudentId = (student.student_id_number || '').trim();
  const temporaryPassword = getStudentInitialPassword(cleanStudentId, {
    defaultPasswordType: passwordConfig?.defaultPasswordType,
    shortIdPasswordPrefix: passwordConfig?.shortIdPasswordPrefix,
    dateOfBirth: student.date_of_birth,
  });
  if (!temporaryPassword) {
    return { reason: 'ไม่พบรหัสนักเรียนในทะเบียน จึงไม่สามารถกำหนดรหัสผ่านเริ่มต้นได้' };
  }
  const issuedAt = new Date().toISOString();
  const expiresAt: string | null = null;
  const email = getSyntheticStudentEmail(schoolId, student.id);

  const profileRowPayload = {
    school_id: schoolId,
    role: 'student',
    student_id: student.id,
    full_name_th: [student.first_name_th, student.last_name_th].filter(Boolean).join(' '),
    full_name_en: [student.first_name_en, student.last_name_en].filter(Boolean).join(' '),
    avatar_url: student.avatar_url || '',
    status: 'active',
    must_change_password: true,
    temporary_password_issued_at: issuedAt,
    temporary_password_expires_at: expiresAt,
  };

  const { data: createdAuthUser, error: createUserError } = await serviceClient.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
  });

  if (createUserError || !createdAuthUser.user) {
    const rawMsg = createUserError?.message || 'Missing user response.';
    const isAlreadyRegistered = /already been registered|already exists|email_exists/i.test(rawMsg);

    if (isAlreadyRegistered && getAuthEmailIndex) {
      const emailIndex = await getAuthEmailIndex();
      const existingAuthUserId = emailIndex.get(email.toLowerCase());
      if (existingAuthUserId) {
        const { data: existingProfile, error: existingProfileErr } = await serviceClient
          .from('user_profiles')
          .select('id, school_id, role, student_id')
          .eq('id', existingAuthUserId)
          .maybeSingle();

        if (existingProfileErr) {
          return { reason: existingProfileErr.message };
        }

        if (existingProfile) {
          if (existingProfile.school_id === schoolId && existingProfile.student_id === student.id) {
            return { alreadyExists: true, reason: 'บัญชีมีอยู่แล้ว' };
          }
          if (existingProfile.school_id === schoolId && existingProfile.role === 'student' && !existingProfile.student_id) {
            const { error: pwdErr } = await serviceClient.auth.admin.updateUserById(existingAuthUserId, {
              password: temporaryPassword,
              email_confirm: true,
            });
            if (pwdErr) {
              return {
                reason: formatStudentPasswordPolicyError(temporaryPassword, pwdErr.message, cleanStudentId),
              };
            }
            const { error: relinkErr } = await serviceClient
              .from('user_profiles')
              .update(profileRowPayload)
              .eq('id', existingAuthUserId);
            if (relinkErr) {
              return { reason: relinkErr.message };
            }
            return {
              credential: {
                studentIdNumber: cleanStudentId,
                temporaryPassword,
                expiresAt,
              },
            };
          }
          return { reason: 'พบบัญชี Auth ที่ใช้อีเมลอ้างอิงเดียวกัน แต่ผูกกับบัญชีอื่นในระบบแล้ว' };
        }

        // Orphan auth user (auth.users exists without user_profiles row): repair & provision profile
        const { error: repairPwdError } = await serviceClient.auth.admin.updateUserById(existingAuthUserId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (repairPwdError) {
          return {
            reason: formatStudentPasswordPolicyError(temporaryPassword, repairPwdError.message, cleanStudentId),
          };
        }
        const { error: repairProfileError } = await serviceClient.from('user_profiles').insert({
          id: existingAuthUserId,
          ...profileRowPayload,
        });
        if (repairProfileError) {
          return { reason: repairProfileError.message };
        }
        return {
          credential: {
            studentIdNumber: cleanStudentId,
            temporaryPassword,
            expiresAt,
          },
        };
      }
    }

    const detail = formatStudentPasswordPolicyError(
      temporaryPassword,
      rawMsg,
      cleanStudentId
    );
    console.error(`[Student Credentials] Could not create auth user ${student.id}:`, detail);
    return { reason: detail };
  }

  const accountId = createdAuthUser.user.id;
  const { error: profileError } = await serviceClient.from('user_profiles').insert({
    id: accountId,
    ...profileRowPayload,
  });

  if (profileError) {
    const { error: cleanupError } = await serviceClient.auth.admin.deleteUser(accountId);
    if (cleanupError) {
      console.error(`[Student Credentials] Could not remove orphan auth user ${student.id}:`, cleanupError.message);
    }
    console.error(`[Student Credentials] Could not create student profile ${student.id}:`, profileError.message);
    return { reason: profileError.message };
  }

  return {
    credential: {
      studentIdNumber: cleanStudentId,
      temporaryPassword,
      expiresAt,
    },
  };
}

interface ExistingParentByPhoneEntry {
  id: string;
  fullNameTh: string;
  phone: string;
}

async function createParentAccount(
  serviceClient: SupabaseClient,
  schoolId: string,
  student: StudentRecord,
  options?: {
    guardianName?: string;
    guardianPhone?: string;
    passwordConfig?: { defaultPasswordType?: string | null; shortIdPasswordPrefix?: string | null };
    getAuthEmailIndex?: () => Promise<Map<string, string>>;
    existingParentByPhone?: Map<string, ExistingParentByPhoneEntry>;
  }
): Promise<{ credential?: ParentCredential; alreadyExists?: boolean; reason?: string }> {
  const cleanStudentId = (student.student_id_number || '').trim();
  const effectivePhone =
    normalizeGuardianPhoneDigits(options?.guardianPhone) ||
    normalizeGuardianPhoneDigits(student.guardian_phone);
  const effectiveName =
    (options?.guardianName || student.guardian_name || '').trim() ||
    `ผู้ปกครองของ ${[student.first_name_th, student.last_name_th].filter(Boolean).join(' ') || cleanStudentId || 'นักเรียน'}`;

  const loginIdentifiers = Array.from(
    new Set([effectivePhone, cleanStudentId].filter((value): value is string => Boolean(value)))
  );

  // Check if this student already has a linked parent account in this school
  const { data: existingLinks, error: linkLookupError } = await serviceClient
    .from('parent_student_links')
    .select('profile_id')
    .eq('school_id', schoolId)
    .eq('student_id', student.id);

  if (linkLookupError) {
    return { reason: linkLookupError.message };
  }

  if (existingLinks && existingLinks.length > 0) {
    const profileIds = existingLinks.map((row) => row.profile_id).filter(Boolean);
    if (profileIds.length > 0) {
      const { data: activeParents, error: activeParentErr } = await serviceClient
        .from('user_profiles')
        .select('id')
        .eq('school_id', schoolId)
        .eq('role', 'parent')
        .in('id', profileIds);
      if (activeParentErr) return { reason: activeParentErr.message };
      if (activeParents && activeParents.length > 0) {
        return { alreadyExists: true, reason: 'นักเรียนคนนี้มีบัญชีผู้ปกครองผูกอยู่แล้ว' };
      }
    }
  }

  // Reuse an existing parent account in the same school if they share a valid guardian phone number (>= 8 digits)
  if (effectivePhone) {
    let matchedParent: ExistingParentByPhoneEntry | undefined = options?.existingParentByPhone?.get(effectivePhone);
    if (!matchedParent) {
      const { data: parentRows, error: parentSearchError } = await serviceClient
        .from('user_profiles')
        .select('id, full_name_th, phone, status')
        .eq('school_id', schoolId)
        .eq('role', 'parent');
      if (parentSearchError) {
        return { reason: parentSearchError.message };
      }
      for (const row of parentRows || []) {
        const digits = normalizeGuardianPhoneDigits(row.phone);
        if (digits && digits === effectivePhone && row.status !== 'suspended') {
          matchedParent = {
            id: row.id,
            fullNameTh: row.full_name_th || effectiveName,
            phone: digits,
          };
          options?.existingParentByPhone?.set(digits, matchedParent);
          break;
        }
      }
    }

    if (matchedParent) {
      const { error: siblingLinkError } = await serviceClient
        .from('parent_student_links')
        .upsert(
          {
            profile_id: matchedParent.id,
            school_id: schoolId,
            student_id: student.id,
          },
          { onConflict: 'profile_id,student_id' }
        );
      if (siblingLinkError) {
        return { reason: siblingLinkError.message };
      }
      return {
        credential: {
          userId: matchedParent.id,
          studentIdNumber: cleanStudentId || effectivePhone,
          guardianName: matchedParent.fullNameTh || effectiveName,
          guardianPhone: effectivePhone,
          loginIdentifiers,
          temporaryPassword: '',
          linkedToExistingParent: true,
          expiresAt: null,
        },
      };
    }
  }

  const temporaryPassword = getParentInitialPassword(cleanStudentId, {
    defaultPasswordType: options?.passwordConfig?.defaultPasswordType,
    shortIdPasswordPrefix: options?.passwordConfig?.shortIdPasswordPrefix,
    dateOfBirth: student.date_of_birth,
    guardianPhone: effectivePhone,
  });

  if (!temporaryPassword) {
    return { reason: 'ไม่พบเบอร์โทรผู้ปกครองหรือรหัสนักเรียน จึงไม่สามารถตั้งรหัสผ่านเริ่มต้นได้' };
  }

  const issuedAt = new Date().toISOString();
  const expiresAt: string | null = null;
  const email = getSyntheticParentEmail(schoolId, student.id);

  const profileRowPayload = {
    school_id: schoolId,
    role: 'parent',
    student_id: null,
    full_name_th: effectiveName,
    full_name_en: effectiveName,
    avatar_url: '',
    phone: effectivePhone || null,
    status: 'active',
    must_change_password: true,
    temporary_password_issued_at: issuedAt,
    temporary_password_expires_at: expiresAt,
  };

  let accountId = '';
  const { data: createdAuthUser, error: createUserError } = await serviceClient.auth.admin.createUser({
    email,
    password: temporaryPassword,
    email_confirm: true,
  });

  if (createUserError || !createdAuthUser.user) {
    const rawMsg = createUserError?.message || 'Missing user response.';
    const isAlreadyRegistered = /already been registered|already exists|email_exists/i.test(rawMsg);

    if (isAlreadyRegistered && options?.getAuthEmailIndex) {
      const emailIndex = await options.getAuthEmailIndex();
      const existingAuthUserId = emailIndex.get(email.toLowerCase());
      if (existingAuthUserId) {
        const { data: existingProfile, error: existingProfileErr } = await serviceClient
          .from('user_profiles')
          .select('id, school_id, role')
          .eq('id', existingAuthUserId)
          .maybeSingle();

        if (existingProfileErr) return { reason: existingProfileErr.message };

        if (existingProfile) {
          if (existingProfile.school_id === schoolId && existingProfile.role === 'parent') {
            const { error: repairLinkErr } = await serviceClient
              .from('parent_student_links')
              .upsert(
                { profile_id: existingAuthUserId, school_id: schoolId, student_id: student.id },
                { onConflict: 'profile_id,student_id' }
              );
            if (repairLinkErr) return { reason: repairLinkErr.message };
            return { alreadyExists: true, reason: 'บัญชีผู้ปกครองมีอยู่แล้ว' };
          }
          return { reason: 'พบบัญชี Auth ที่ใช้อีเมลอ้างอิงเดียวกัน แต่ผูกกับบัญชีอื่นในระบบแล้ว' };
        }

        const { error: repairPwdError } = await serviceClient.auth.admin.updateUserById(existingAuthUserId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (repairPwdError) {
          return {
            reason: formatStudentPasswordPolicyError(temporaryPassword, repairPwdError.message, cleanStudentId),
          };
        }
        const { error: repairProfileError } = await serviceClient.from('user_profiles').insert({
          id: existingAuthUserId,
          ...profileRowPayload,
        });
        if (repairProfileError) {
          return { reason: repairProfileError.message };
        }
        accountId = existingAuthUserId;
      }
    }

    if (!accountId) {
      const detail = formatStudentPasswordPolicyError(temporaryPassword, rawMsg, cleanStudentId);
      console.error(`[Parent Credentials] Could not create auth user for student ${student.id}:`, detail);
      return { reason: detail };
    }
  } else {
    accountId = createdAuthUser.user.id;
    const { error: profileError } = await serviceClient.from('user_profiles').insert({
      id: accountId,
      ...profileRowPayload,
    });
    if (profileError) {
      await serviceClient.auth.admin.deleteUser(accountId).catch(() => {});
      console.error(`[Parent Credentials] Could not create parent profile for ${student.id}:`, profileError.message);
      return { reason: profileError.message };
    }
  }

  const { error: linkInsertError } = await serviceClient
    .from('parent_student_links')
    .upsert(
      {
        profile_id: accountId,
        school_id: schoolId,
        student_id: student.id,
      },
      { onConflict: 'profile_id,student_id' }
    );

  if (linkInsertError) {
    await serviceClient.from('user_profiles').delete().eq('id', accountId).eq('school_id', schoolId);
    await serviceClient.auth.admin.deleteUser(accountId).catch(() => {});
    return { reason: linkInsertError.message };
  }

  if (effectivePhone) {
    options?.existingParentByPhone?.set(effectivePhone, {
      id: accountId,
      fullNameTh: effectiveName,
      phone: effectivePhone,
    });
  }

  return {
    credential: {
      userId: accountId,
      studentIdNumber: cleanStudentId || effectivePhone,
      guardianName: effectiveName,
      guardianPhone: effectivePhone || undefined,
      loginIdentifiers,
      temporaryPassword,
      expiresAt,
    },
  };
}

export function createStudentCredentialsRouter(getEnv: EnvReader) {
  const router = Router();

  router.post('/', async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return res.status(401).json({
        error: 'AUTH_REQUIRED',
        message: 'กรุณาเข้าสู่ระบบก่อนจัดการรหัสผ่านนักเรียน',
      });
    }

    const clients = getSupabaseServerClients(getEnv, token);
    if (!clients) {
      return res.status(503).json({
        error: 'STUDENT_CREDENTIALS_SERVER_NOT_CONFIGURED',
        message: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY สำหรับจัดการบัญชีและรหัสผ่านนักเรียน',
      });
    }

    const parsed = validateStudentCredentialPayload(req.body);
    if (parsed.ok === false) {
      return res.status(400).json({ error: 'INVALID_REQUEST', message: parsed.error });
    }
    const { operation, schoolId, studentId, userId, studentIds, guardianName, guardianPhone, passwordConfig } = parsed;

    try {
      const { data: authData, error: authError } = await clients.userClient.auth.getUser(token);
      if (authError || !authData.user) {
        return res.status(401).json({
          error: 'INVALID_SESSION',
          message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่',
        });
      }

      const { data: actor, error: actorError } = await clients.serviceClient
        .from('user_profiles')
        .select('role, school_id, status')
        .eq('id', authData.user.id)
        .maybeSingle();
      if (actorError) {
        console.error('[Student Credentials] Could not load actor profile:', actorError.message);
        return res.status(500).json({ error: 'ACTOR_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบสิทธิ์ผู้ดูแลได้' });
      }

      let isSchoolAdminTeacher = false;
      if (actor?.status === 'active' && actor.role === 'teacher' && actor.school_id === schoolId && authData.user.email) {
        const { data: teacher } = await clients.serviceClient
          .from('teachers')
          .select('is_school_admin')
          .eq('school_id', schoolId)
          .ilike('email', authData.user.email)
          .maybeSingle();
        isSchoolAdminTeacher = Boolean(teacher?.is_school_admin);
      }

      const isAuthorized =
        actor?.status === 'active' &&
        (actor.role === 'super_admin' ||
          (actor.role === 'admin' && actor.school_id === schoolId) ||
          isSchoolAdminTeacher);

      if (!isAuthorized) {
        return res.status(403).json({
          error: 'FORBIDDEN',
          message: 'เฉพาะผู้ดูแลโรงเรียนหรือ Super Admin เท่านั้นที่จัดการบัญชีและรหัสผ่านนักเรียนได้',
        });
      }

      let school: {
        id: string;
        student_login_identifier_type?: string | null;
        student_default_password_type?: string | null;
        student_short_id_password_prefix?: string | null;
      } | null = null;

      const schoolPrimary = await clients.serviceClient
        .from('schools')
        .select('id, student_login_identifier_type, student_default_password_type, student_short_id_password_prefix')
        .eq('id', schoolId)
        .eq('status', 'active')
        .maybeSingle();

      if (schoolPrimary.error && /student_short_id_password_prefix|student_default_password_type|schema cache|42703/i.test(schoolPrimary.error.message)) {
        const schoolFallback = await clients.serviceClient
          .from('schools')
          .select('id, student_login_identifier_type')
          .eq('id', schoolId)
          .eq('status', 'active')
          .maybeSingle();
        if (schoolFallback.error) {
          console.error('[Student Credentials] Could not verify school:', schoolFallback.error.message);
          return res.status(500).json({ error: 'SCHOOL_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบข้อมูลโรงเรียนได้' });
        }
        school = schoolFallback.data;
      } else if (schoolPrimary.error) {
        console.error('[Student Credentials] Could not verify school:', schoolPrimary.error.message);
        return res.status(500).json({ error: 'SCHOOL_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบข้อมูลโรงเรียนได้' });
      } else {
        school = schoolPrimary.data;
      }

      if (!school) {
        return res.status(404).json({ error: 'SCHOOL_NOT_ACTIVE', message: 'ไม่พบโรงเรียนที่เปิดใช้งานอยู่' });
      }
      const isStudentIdOperation =
        operation === 'create' || operation === 'reset' || operation === 'create_all_missing';
      if (isStudentIdOperation && school.student_login_identifier_type === 'email_only') {
        return res.status(409).json({
          error: 'EMAIL_ONLY_MODE',
          message: 'โรงเรียนนี้ตั้งค่าการเข้าสู่ระบบของนักเรียนเป็นแบบอีเมลเท่านั้น กรุณาเปลี่ยนการตั้งค่าก่อนออกรหัสผ่านชั่วคราวด้วยรหัสนักเรียน',
        });
      }

      const schoolPasswordConfig = {
        defaultPasswordType: passwordConfig?.defaultPasswordType || school.student_default_password_type || 'student_id',
        shortIdPasswordPrefix:
          passwordConfig?.shortIdPasswordPrefix !== undefined
            ? passwordConfig.shortIdPasswordPrefix
            : school.student_short_id_password_prefix || '',
      };

      const getAuthEmailIndex = createAuthEmailLookup(clients.serviceClient);

      if (operation === 'delete_account') {
        const { data: targetProfile, error: lookupError } = await clients.serviceClient
          .from('user_profiles')
          .select('id, school_id, role')
          .eq('id', userId!)
          .eq('school_id', schoolId)
          .eq('role', 'student')
          .maybeSingle();
        if (lookupError) {
          console.error('[Student Credentials] Could not look up student profile for deletion:', lookupError.message);
          return res.status(500).json({ error: 'PROFILE_LOOKUP_FAILED', message: 'ไม่สามารถตรวจสอบบัญชีนักเรียนได้' });
        }
        if (!targetProfile) {
          return res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'ไม่พบบัญชีนักเรียนนี้ในโรงเรียน' });
        }

        const { error: deleteProfileError } = await clients.serviceClient
          .from('user_profiles')
          .delete()
          .eq('id', userId!)
          .eq('school_id', schoolId)
          .eq('role', 'student');
        if (deleteProfileError) {
          console.error('[Student Credentials] Could not delete student profile:', deleteProfileError.message);
          return res.status(500).json({
            error: 'DELETE_PROFILE_FAILED',
            message: `ไม่สามารถลบโปรไฟล์นักเรียนได้ (${deleteProfileError.message})`,
          });
        }

        const { error: deleteAuthError } = await clients.serviceClient.auth.admin.deleteUser(userId!);
        if (deleteAuthError && !/not found|user_not_found/i.test(deleteAuthError.message)) {
          console.error('[Student Credentials] Could not delete backing auth user:', deleteAuthError.message);
          return res.status(500).json({
            error: 'DELETE_AUTH_USER_FAILED',
            message: `ลบโปรไฟล์แล้ว แต่ไม่สามารถลบบัญชี Auth ได้ (${deleteAuthError.message})`,
          });
        }

        return res.json({ deleted: true, userId });
      }

      if (operation === 'delete_parent_account') {
        const { data: targetProfile, error: lookupError } = await clients.serviceClient
          .from('user_profiles')
          .select('id, school_id, role')
          .eq('id', userId!)
          .eq('school_id', schoolId)
          .eq('role', 'parent')
          .maybeSingle();
        if (lookupError) {
          console.error('[Parent Credentials] Could not look up parent profile for deletion:', lookupError.message);
          return res.status(500).json({ error: 'PROFILE_LOOKUP_FAILED', message: 'ไม่สามารถตรวจสอบบัญชีผู้ปกครองได้' });
        }
        if (!targetProfile) {
          return res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'ไม่พบบัญชีผู้ปกครองนี้ในโรงเรียน' });
        }

        await clients.serviceClient
          .from('parent_student_links')
          .delete()
          .eq('profile_id', userId!)
          .eq('school_id', schoolId);

        const { error: deleteProfileError } = await clients.serviceClient
          .from('user_profiles')
          .delete()
          .eq('id', userId!)
          .eq('school_id', schoolId)
          .eq('role', 'parent');
        if (deleteProfileError) {
          console.error('[Parent Credentials] Could not delete parent profile:', deleteProfileError.message);
          return res.status(500).json({
            error: 'DELETE_PROFILE_FAILED',
            message: `ไม่สามารถลบโปรไฟล์ผู้ปกครองได้ (${deleteProfileError.message})`,
          });
        }

        const { error: deleteAuthError } = await clients.serviceClient.auth.admin.deleteUser(userId!);
        if (deleteAuthError && !/not found|user_not_found/i.test(deleteAuthError.message)) {
          console.error('[Parent Credentials] Could not delete backing auth user:', deleteAuthError.message);
          return res.status(500).json({
            error: 'DELETE_AUTH_USER_FAILED',
            message: `ลบโปรไฟล์แล้ว แต่ไม่สามารถลบบัญชี Auth ได้ (${deleteAuthError.message})`,
          });
        }

        return res.json({ deleted: true, userId });
      }

      if (operation === 'reset_parent') {
        let targetUserId = userId || '';
        if (!targetUserId && studentId) {
          const { data: links } = await clients.serviceClient
            .from('parent_student_links')
            .select('profile_id')
            .eq('school_id', schoolId)
            .eq('student_id', studentId);
          const candidateIds = (links || []).map((row) => row.profile_id).filter(Boolean);
          if (candidateIds.length > 0) {
            const { data: firstParent } = await clients.serviceClient
              .from('user_profiles')
              .select('id')
              .eq('school_id', schoolId)
              .eq('role', 'parent')
              .in('id', candidateIds)
              .limit(1)
              .maybeSingle();
            targetUserId = firstParent?.id || '';
          }
        }

        if (!targetUserId) {
          return res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'ไม่พบบัญชีผู้ปกครองที่ผูกไว้กับนักเรียนนี้' });
        }

        const { data: parentProfile, error: profileError } = await clients.serviceClient
          .from('user_profiles')
          .select('id, full_name_th, phone, status, must_change_password, temporary_password_issued_at, temporary_password_expires_at')
          .eq('id', targetUserId)
          .eq('school_id', schoolId)
          .eq('role', 'parent')
          .maybeSingle();
        if (profileError) {
          return res.status(500).json({ error: 'PROFILE_LOOKUP_FAILED', message: `ไม่สามารถค้นหาบัญชีผู้ปกครองได้ (${profileError.message})` });
        }
        if (!parentProfile) {
          return res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'ไม่พบบัญชีผู้ปกครองนี้ในโรงเรียน' });
        }
        if (parentProfile.status !== 'active') {
          return res.status(409).json({ error: 'ACCOUNT_NOT_ACTIVE', message: 'กรุณาอนุมัติเปิดใช้งานบัญชีผู้ปกครองก่อนรีเซ็ตรหัสผ่าน' });
        }

        const { data: linkedRows } = await clients.serviceClient
          .from('parent_student_links')
          .select('student_id')
          .eq('school_id', schoolId)
          .eq('profile_id', parentProfile.id);

        const linkedStudentIds = (linkedRows || []).map((r) => r.student_id).filter(Boolean);
        let primaryStudent: StudentRecord | null = null;
        if (linkedStudentIds.length > 0) {
          const { data: stuRows } = await clients.serviceClient
            .from('students')
            .select('id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url, guardian_name, guardian_phone')
            .eq('school_id', schoolId)
            .in('id', linkedStudentIds);
          const list = (stuRows || []) as StudentRecord[];
          primaryStudent = (studentId ? list.find((s) => s.id === studentId) : undefined) || list[0] || null;
        }

        const effectivePhone =
          normalizeGuardianPhoneDigits(guardianPhone) ||
          normalizeGuardianPhoneDigits(parentProfile.phone) ||
          normalizeGuardianPhoneDigits(primaryStudent?.guardian_phone);
        const cleanStudentId = (primaryStudent?.student_id_number || '').trim();
        const temporaryPassword = getParentInitialPassword(cleanStudentId, {
          ...schoolPasswordConfig,
          dateOfBirth: primaryStudent?.date_of_birth,
          guardianPhone: effectivePhone,
        });

        if (!temporaryPassword) {
          return res.status(400).json({
            error: 'PARENT_IDENTIFIER_REQUIRED',
            message: 'ไม่พบเบอร์โทรศัพท์ผู้ปกครองหรือรหัสนักเรียนที่ผูกไว้ จึงไม่สามารถกำหนดรหัสผ่านเริ่มต้นได้',
          });
        }

        const issuedAt = new Date().toISOString();
        const { error: profileUpdateError } = await clients.serviceClient
          .from('user_profiles')
          .update({
            must_change_password: true,
            temporary_password_issued_at: issuedAt,
            temporary_password_expires_at: null,
          })
          .eq('id', parentProfile.id)
          .eq('school_id', schoolId);

        if (profileUpdateError) {
          return res.status(500).json({
            error: 'PROFILE_UPDATE_FAILED',
            message: `ไม่สามารถเตรียมบัญชีผู้ปกครองสำหรับการรีเซ็ตรหัสผ่านได้ (${profileUpdateError.message})`,
          });
        }

        const { error: passwordUpdateError } = await clients.serviceClient.auth.admin.updateUserById(parentProfile.id, {
          password: temporaryPassword,
        });

        if (passwordUpdateError) {
          await clients.serviceClient
            .from('user_profiles')
            .update({
              must_change_password: parentProfile.must_change_password,
              temporary_password_issued_at: parentProfile.temporary_password_issued_at,
              temporary_password_expires_at: parentProfile.temporary_password_expires_at,
            })
            .eq('id', parentProfile.id)
            .eq('school_id', schoolId);
          return res.status(500).json({
            error: 'PASSWORD_RESET_FAILED',
            message: formatStudentPasswordPolicyError(temporaryPassword, passwordUpdateError.message, cleanStudentId || effectivePhone),
          });
        }

        return res.json({
          userId: parentProfile.id,
          studentIdNumber: cleanStudentId || effectivePhone,
          guardianName: parentProfile.full_name_th || primaryStudent?.guardian_name || 'ผู้ปกครอง',
          guardianPhone: effectivePhone || undefined,
          loginIdentifiers: Array.from(new Set([effectivePhone, cleanStudentId].filter(Boolean))),
          temporaryPassword,
          expiresAt: null,
        } satisfies ParentCredential);
      }

      if (operation === 'create_all_missing_parents') {
        const studentColumns =
          'id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url, guardian_name, guardian_phone';
        const students: StudentRecord[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('students')
            .select(studentColumns)
            .eq('school_id', schoolId)
            .in('status', ['active', 'transferred_in'])
            .order('id')
            .range(offset, offset + 499);
          if (error) {
            return res.status(500).json({ error: 'ROSTER_LOAD_FAILED', message: 'ไม่สามารถโหลดรายชื่อนักเรียนได้' });
          }
          const page = (data || []) as StudentRecord[];
          students.push(...page);
          if (page.length < 500) break;
        }

        const existingParentByPhone = new Map<string, ExistingParentByPhoneEntry>();
        const activeParentProfileIds = new Set<string>();
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('user_profiles')
            .select('id, full_name_th, phone, status')
            .eq('school_id', schoolId)
            .eq('role', 'parent')
            .range(offset, offset + 499);
          if (error) {
            return res.status(500).json({ error: 'ACCOUNT_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบบัญชีผู้ปกครองที่มีอยู่ได้' });
          }
          const page = data || [];
          for (const row of page) {
            activeParentProfileIds.add(row.id);
            const digits = normalizeGuardianPhoneDigits(row.phone);
            if (digits && row.status !== 'suspended' && !existingParentByPhone.has(digits)) {
              existingParentByPhone.set(digits, {
                id: row.id,
                fullNameTh: row.full_name_th || 'ผู้ปกครอง',
                phone: digits,
              });
            }
          }
          if (page.length < 500) break;
        }

        const existingLinkedStudentIds = new Set<string>();
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('parent_student_links')
            .select('profile_id, student_id')
            .eq('school_id', schoolId)
            .range(offset, offset + 499);
          if (error) {
            return res.status(500).json({ error: 'LINK_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบการผูกบัญชีผู้ปกครองได้' });
          }
          const page = data || [];
          for (const link of page) {
            if (typeof link.student_id === 'string' && activeParentProfileIds.has(link.profile_id)) {
              existingLinkedStudentIds.add(link.student_id);
            }
          }
          if (page.length < 500) break;
        }

        const requestedStudentIdSet = studentIds?.length ? new Set(studentIds) : null;
        const targetStudents = requestedStudentIdSet
          ? students.filter((student) => requestedStudentIdSet.has(student.id))
          : students;

        const skipped: Array<{ studentIdNumber: string; reason: string }> = [];
        const created: ParentCredential[] = [];
        const failed: Array<{ studentIdNumber: string; reason: string }> = [];

        for (const student of targetStudents) {
          const label = (student.student_id_number || '').trim() || `${student.first_name_th || ''} ${student.last_name_th || ''}`.trim() || student.id;
          if (existingLinkedStudentIds.has(student.id)) {
            skipped.push({ studentIdNumber: label, reason: 'มีบัญชีผู้ปกครองผูกอยู่แล้ว' });
            continue;
          }
          const phoneDigits = normalizeGuardianPhoneDigits(student.guardian_phone);
          if (!phoneDigits && !getStudentInitialPassword(student.student_id_number || '')) {
            skipped.push({ studentIdNumber: label, reason: 'ไม่มีเบอร์ผู้ปกครองหรือรหัสนักเรียน' });
            continue;
          }
          try {
            const result = await createParentAccount(clients.serviceClient, schoolId, student, {
              passwordConfig: schoolPasswordConfig,
              getAuthEmailIndex,
              existingParentByPhone,
            });
            if (result.credential) {
              created.push(result.credential);
              existingLinkedStudentIds.add(student.id);
            } else if (result.alreadyExists) {
              skipped.push({ studentIdNumber: label, reason: result.reason || 'มีบัญชีผู้ปกครองผูกอยู่แล้ว' });
            } else {
              failed.push({ studentIdNumber: label, reason: result.reason || 'สร้างบัญชีผู้ปกครองไม่สำเร็จ' });
            }
          } catch (err) {
            failed.push({
              studentIdNumber: label,
              reason: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดระหว่างสร้างบัญชีผู้ปกครอง',
            });
          }
        }

        return res.json({ created, skipped, failed, appliedStudentIdsFilter: Boolean(requestedStudentIdSet) });
      }

      if (operation === 'create_all_missing') {
        const studentColumns =
          'id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url';
        const students: StudentRecord[] = [];
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('students')
            .select(studentColumns)
            .eq('school_id', schoolId)
            .in('status', ['active', 'transferred_in'])
            .order('id')
            .range(offset, offset + 499);
          if (error) {
            console.error('[Student Credentials] Could not load active students:', error.message);
            return res.status(500).json({ error: 'ROSTER_LOAD_FAILED', message: 'ไม่สามารถโหลดรายชื่อนักเรียนที่กำลังศึกษาได้' });
          }
          const page = (data || []) as StudentRecord[];
          students.push(...page);
          if (page.length < 500) break;
        }

        const existingStudentIds = new Set<string>();
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('user_profiles')
            .select('student_id')
            .eq('school_id', schoolId)
            .eq('role', 'student')
            .not('student_id', 'is', null)
            .range(offset, offset + 499);
          if (error) {
            console.error('[Student Credentials] Could not check existing accounts:', error.message);
            return res.status(500).json({ error: 'ACCOUNT_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบบัญชีนักเรียนที่มีอยู่ได้' });
          }
          const page = data || [];
          for (const profile of page) {
            if (typeof profile.student_id === 'string') existingStudentIds.add(profile.student_id);
          }
          if (page.length < 500) break;
        }

        const pendingInvitationStudentIds = new Set<string>();
        for (let offset = 0; ; offset += 500) {
          const { data, error } = await clients.serviceClient
            .from('student_account_invitations')
            .select('student_id')
            .eq('school_id', schoolId)
            .is('accepted_at', null)
            .gt('expires_at', new Date().toISOString())
            .not('student_id', 'is', null)
            .range(offset, offset + 499);
          if (error) {
            console.error('[Student Credentials] Could not check pending invitations:', error.message);
            return res.status(500).json({ error: 'INVITATION_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบคำเชิญนักเรียนที่ค้างอยู่ได้' });
          }
          const page = data || [];
          for (const invitation of page) {
            if (typeof invitation.student_id === 'string') pendingInvitationStudentIds.add(invitation.student_id);
          }
          if (page.length < 500) break;
        }

        const skipped: Array<{ studentIdNumber: string; reason: string }> = [];
        const eligibleStudents: StudentRecord[] = [];
        const studentNumberCounts = new Map<string, number>();
        for (const student of students) {
          const normalizedNumber = (student.student_id_number || '').trim().toLowerCase();
          if (normalizedNumber) {
            studentNumberCounts.set(normalizedNumber, (studentNumberCounts.get(normalizedNumber) || 0) + 1);
          }
        }

        const requestedStudentIdSet = studentIds?.length ? new Set(studentIds) : null;
        const targetStudents = requestedStudentIdSet
          ? students.filter((student) => requestedStudentIdSet.has(student.id))
          : students;

        for (const student of targetStudents) {
          const normalizedNumber = (student.student_id_number || '').trim().toLowerCase();
          if (!normalizedNumber) {
            skipped.push({ studentIdNumber: '(ไม่ระบุ)', reason: 'ไม่มีรหัสนักเรียนในทะเบียน' });
          } else if ((studentNumberCounts.get(normalizedNumber) || 0) > 1) {
            skipped.push({ studentIdNumber: student.student_id_number, reason: 'รหัสนักเรียนซ้ำในทะเบียน' });
          } else if (existingStudentIds.has(student.id)) {
            skipped.push({ studentIdNumber: student.student_id_number, reason: 'บัญชีมีอยู่แล้ว' });
          } else if (pendingInvitationStudentIds.has(student.id)) {
            skipped.push({ studentIdNumber: student.student_id_number, reason: 'มีคำเชิญทางอีเมลที่ยังไม่หมดอายุ' });
          } else {
            eligibleStudents.push(student);
          }
        }

        const created: StudentCredential[] = [];
        const failed: Array<{ studentIdNumber: string; reason: string }> = [];
        for (let offset = 0; offset < eligibleStudents.length; offset += BULK_CREATE_CONCURRENCY) {
          const batch = eligibleStudents.slice(offset, offset + BULK_CREATE_CONCURRENCY);
          const results = await Promise.all(
            batch.map(async (student) => {
              try {
                const result = await createStudentAccount(
                  clients.serviceClient,
                  schoolId,
                  student,
                  schoolPasswordConfig,
                  getAuthEmailIndex
                );
                if (result.credential) return { credential: result.credential };
                if (result.alreadyExists) {
                  return {
                    skipped: {
                      studentIdNumber: student.student_id_number,
                      reason: result.reason || 'บัญชีมีอยู่แล้ว',
                    },
                  };
                }
                return {
                  failure: {
                    studentIdNumber: student.student_id_number,
                    reason: result.reason || 'สร้างบัญชีไม่สำเร็จ กรุณาตรวจสอบและลองใหม่',
                  },
                };
              } catch (err) {
                console.error(`[Student Credentials] Unexpected bulk error for ${student.id}:`, err);
                return {
                  failure: {
                    studentIdNumber: student.student_id_number,
                    reason: 'เกิดข้อผิดพลาดระหว่างสร้างบัญชี กรุณาลองใหม่',
                  },
                };
              }
            })
          );
          for (const item of results) {
            if (item.credential) created.push(item.credential);
            else if (item.skipped) skipped.push(item.skipped);
            else if (item.failure) failed.push(item.failure);
          }
        }

        return res.json({ created, skipped, failed, appliedStudentIdsFilter: Boolean(requestedStudentIdSet) });
      }

      const { data: student, error: studentError } = await clients.serviceClient
        .from('students')
        .select('id, school_id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url, guardian_name, guardian_phone')
        .eq('id', studentId)
        .eq('school_id', schoolId)
        .maybeSingle();
      if (studentError) {
        console.error('[Student Credentials] Could not verify target student:', studentError.message);
        return res.status(500).json({ error: 'STUDENT_LOOKUP_FAILED', message: 'ไม่สามารถตรวจสอบข้อมูลนักเรียนได้' });
      }
      if (!student) {
        return res.status(404).json({ error: 'STUDENT_NOT_FOUND', message: 'ไม่พบระเบียนนักเรียนในโรงเรียนนี้' });
      }

      if (operation === 'create_parent') {
        const result = await createParentAccount(clients.serviceClient, schoolId, student as StudentRecord, {
          guardianName,
          guardianPhone,
          passwordConfig: schoolPasswordConfig,
          getAuthEmailIndex,
        });
        if (result.alreadyExists) {
          return res.status(409).json({
            error: 'PARENT_ACCOUNT_EXISTS',
            message: result.reason || 'นักเรียนคนนี้มีบัญชีผู้ปกครองผูกอยู่แล้ว (สามารถกดรีเซ็ตรหัสผ่านได้)',
          });
        }
        if (!result.credential) {
          return res.status(400).json({
            error: 'CREATE_PARENT_ACCOUNT_FAILED',
            message: result.reason || 'ไม่สามารถสร้างบัญชีผู้ปกครองได้',
          });
        }
        return res.json(result.credential);
      }

      if (operation === 'create') {
        if (!getStudentInitialPassword(student.student_id_number)) {
          return res.status(400).json({
            error: 'STUDENT_ID_NUMBER_REQUIRED',
            message: 'นักเรียนคนนี้ยังไม่มีรหัสนักเรียนในทะเบียน จึงไม่สามารถตั้งรหัสผ่านเริ่มต้นได้',
          });
        }
        const { data: existingProfile, error: existingProfileError } = await clients.serviceClient
          .from('user_profiles')
          .select('id')
          .eq('school_id', schoolId)
          .eq('role', 'student')
          .eq('student_id', studentId)
          .maybeSingle();
        if (existingProfileError) {
          console.error('[Student Credentials] Could not check existing student profile:', existingProfileError.message);
          return res.status(500).json({ error: 'PROFILE_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบบัญชีนักเรียนเดิมได้' });
        }
        if (existingProfile) {
          return res.status(409).json({ error: 'ACCOUNT_EXISTS', message: 'นักเรียนคนนี้มีบัญชีเข้าสู่ระบบอยู่แล้ว' });
        }

        const { data: pendingInvitations, error: invitationError } = await clients.serviceClient
          .from('student_account_invitations')
          .select('id')
          .eq('school_id', schoolId)
          .eq('student_id', studentId)
          .is('accepted_at', null)
          .gt('expires_at', new Date().toISOString())
          .limit(1);
        if (invitationError) {
          console.error('[Student Credentials] Could not check pending invitations:', invitationError.message);
          return res.status(500).json({ error: 'INVITATION_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบคำเชิญนักเรียนที่ค้างอยู่ได้' });
        }
        if (pendingInvitations?.length) {
          return res.status(409).json({
            error: 'INVITATION_PENDING',
            message: 'นักเรียนคนนี้มีคำเชิญทางอีเมลที่ยังไม่หมดอายุอยู่ กรุณารอหมดอายุก่อนออกรหัสผ่านเริ่มต้น',
          });
        }

        const result = await createStudentAccount(
          clients.serviceClient,
          schoolId,
          student as StudentRecord,
          schoolPasswordConfig,
          getAuthEmailIndex
        );
        if (result.alreadyExists) {
          return res.status(409).json({ error: 'ACCOUNT_EXISTS', message: 'นักเรียนคนนี้มีบัญชีเข้าสู่ระบบอยู่แล้ว' });
        }
        if (!result.credential) {
          return res.status(500).json({
            error: 'CREATE_ACCOUNT_FAILED',
            message: result.reason
              ? `สร้างบัญชีนักเรียนไม่สำเร็จ (${result.reason})`
              : 'ไม่สามารถสร้างบัญชีนักเรียนได้ กรุณาตรวจสอบ migration 20261120_student_temporary_credentials.sql',
          });
        }
        return res.json(result.credential);
      }

      // operation === 'reset'
      const { data: profile, error: profileError } = await clients.serviceClient
        .from('user_profiles')
        .select('id, status, must_change_password, temporary_password_issued_at, temporary_password_expires_at')
        .eq('school_id', schoolId)
        .eq('role', 'student')
        .eq('student_id', studentId)
        .maybeSingle();
      if (profileError) {
        console.error('[Student Credentials] Could not locate student profile for reset:', profileError.message);
        return res.status(500).json({
          error: 'PROFILE_LOOKUP_FAILED',
          message: `ไม่สามารถค้นหาบัญชีนักเรียนได้ (${profileError.message})`,
        });
      }
      if (!profile) {
        return res.status(404).json({ error: 'ACCOUNT_NOT_FOUND', message: 'นักเรียนคนนี้ยังไม่มีบัญชีล็อกอินที่ผูกไว้' });
      }
      if (profile.status !== 'active') {
        return res.status(409).json({
          error: 'ACCOUNT_NOT_ACTIVE',
          message: 'กรุณาอนุมัติเปิดใช้งานบัญชีนักเรียนก่อนรีเซ็ตรหัสผ่านเป็นรหัสนักเรียน',
        });
      }

      const cleanStudentId = (student.student_id_number || '').trim();
      const temporaryPassword = getStudentInitialPassword(cleanStudentId, {
        ...schoolPasswordConfig,
        dateOfBirth: (student as StudentRecord).date_of_birth,
      });
      if (!temporaryPassword) {
        return res.status(400).json({
          error: 'STUDENT_ID_NUMBER_REQUIRED',
          message: 'นักเรียนคนนี้ยังไม่มีรหัสนักเรียนในทะเบียน จึงไม่สามารถรีเซ็ตรหัสผ่านเริ่มต้นได้',
        });
      }
      const issuedAt = new Date().toISOString();
      const expiresAt: string | null = null;

      const { error: profileUpdateError } = await clients.serviceClient
        .from('user_profiles')
        .update({
          must_change_password: true,
          temporary_password_issued_at: issuedAt,
          temporary_password_expires_at: expiresAt,
        })
        .eq('id', profile.id)
        .eq('school_id', schoolId);

      if (profileUpdateError) {
        console.error('[Student Credentials] Could not update profile for password reset:', profileUpdateError.message);
        return res.status(500).json({
          error: 'PROFILE_UPDATE_FAILED',
          message: `ไม่สามารถเตรียมบัญชีสำหรับการรีเซ็ตรหัสผ่านได้ (${profileUpdateError.message})`,
        });
      }

      const { error: passwordUpdateError } = await clients.serviceClient.auth.admin.updateUserById(profile.id, {
        password: temporaryPassword,
      });

      if (passwordUpdateError) {
        const { error: rollbackError } = await clients.serviceClient
          .from('user_profiles')
          .update({
            must_change_password: profile.must_change_password,
            temporary_password_issued_at: profile.temporary_password_issued_at,
            temporary_password_expires_at: profile.temporary_password_expires_at,
          })
          .eq('id', profile.id)
          .eq('school_id', schoolId);
        if (rollbackError) {
          console.error('[Student Credentials] Could not rollback student profile after reset failure:', rollbackError.message);
        }
        const detail = formatStudentPasswordPolicyError(
          temporaryPassword,
          passwordUpdateError.message,
          cleanStudentId
        );
        console.error('[Student Credentials] Could not reset student password:', detail);
        return res.status(500).json({
          error: 'PASSWORD_RESET_FAILED',
          message: `ไม่สามารถรีเซ็ตรหัสผ่านในระบบ Auth ได้ (${detail})`,
        });
      }

      return res.json({
        studentIdNumber: cleanStudentId,
        temporaryPassword,
        expiresAt,
      });
    } catch (err) {
      console.error('[Student Credentials] Unexpected error:', err instanceof Error ? err.message : String(err));
      return res.status(500).json({
        error: 'INTERNAL_ERROR',
        message: 'เกิดข้อผิดพลาดระหว่างจัดการบัญชี/รหัสผ่านนักเรียน',
      });
    }
  });

  return router;
}
