import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const BULK_CREATE_CONCURRENCY = 5;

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

interface StudentCredential {
  studentIdNumber: string;
  temporaryPassword: string;
  expiresAt: string | null;
}

interface ParentCredential {
  userId: string;
  studentIdNumber: string;
  guardianName: string;
  guardianPhone?: string;
  loginIdentifiers: string[];
  temporaryPassword: string;
  linkedToExistingParent?: boolean;
  expiresAt: string | null;
}

function respond(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function formatThaiBirthdatePassword(dateOfBirth?: string | null): string {
  const match = (dateOfBirth || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';
  const yearNum = Number(match[1]);
  if (!Number.isFinite(yearNum) || yearNum < 1900) return '';
  const beYear = yearNum < 2400 ? yearNum + 543 : yearNum;
  return `${match[3]}${match[2]}${beYear}`;
}

function normalizeGuardianPhoneDigits(phone?: string | null): string {
  const digits = (phone || '').replace(/[^0-9]/g, '');
  return digits.length >= 8 ? digits : '';
}

function getStudentInitialPassword(
  studentIdNumber: string,
  options?: { defaultPasswordType?: string | null; shortIdPasswordPrefix?: string | null; dateOfBirth?: string | null }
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

function getParentInitialPassword(
  studentIdNumber: string,
  options?: {
    defaultPasswordType?: string | null;
    shortIdPasswordPrefix?: string | null;
    dateOfBirth?: string | null;
    guardianPhone?: string | null;
  }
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

function formatStudentPasswordPolicyError(initialPassword: string, rawMessage: string, studentIdNumber?: string): string {
  if (/at least \d+ characters|weak_password|password.*short|minimum length/i.test(rawMessage)) {
    const displayId = (studentIdNumber || initialPassword).trim();
    return `รหัสนักเรียน "${displayId}" (${displayId.length} ตัวอักษร) ใช้เป็นชื่อผู้ใช้ได้ตามปกติ แต่ระบบยืนยันตัวตน (Supabase Auth) กำหนดความยาวรหัสผ่านขั้นต่ำไว้ที่ 6 ตัวอักษร รหัสผ่านเริ่มต้น "${initialPassword}" จึงไม่ผ่านเกณฑ์ — กรุณาตั้ง "คำนำหน้ารหัสผ่านเริ่มต้น" ในแท็บตั้งค่าล็อกอินนักเรียน (เช่น 00 จะได้รหัส 00${displayId}) หรือใช้วันเดือนปีเกิดเป็นรหัสเริ่มต้น หรือปรับ Minimum password length ใน Supabase Auth`;
  }
  return rawMessage;
}

async function getSyntheticStudentEmail(schoolId: string, studentId: string): Promise<string> {
  const input = new TextEncoder().encode(`${schoolId}:${studentId}`);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `student-${hash}@accounts.eduverse.invalid`;
}

async function getSyntheticParentEmail(schoolId: string, studentId: string): Promise<string> {
  const input = new TextEncoder().encode(`${schoolId}:parent:${studentId}`);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', input));
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `parent-${hash}@accounts.eduverse.invalid`;
}

function createAuthEmailLookup(serviceClient: ReturnType<typeof createClient>): () => Promise<Map<string, string>> {
  let cachedPromise: Promise<Map<string, string>> | null = null;
  return () => {
    if (cachedPromise) return cachedPromise;
    cachedPromise = (async () => {
      const map = new Map<string, string>();
      for (let page = 1; page <= 50; page += 1) {
        const { data, error } = await serviceClient.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) {
          console.error('Could not list auth users for recovery:', error.message);
          break;
        }
        const users = data?.users || [];
        for (const user of users) {
          if (user.email) map.set(user.email.toLowerCase(), user.id);
        }
        if (users.length < 1000) break;
      }
      return map;
    })();
    return cachedPromise;
  };
}

async function createStudentAccount(
  serviceClient: ReturnType<typeof createClient>,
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
    return { reason: 'ไม่มีรหัสนักเรียนในทะเบียน' };
  }
  const issuedAt = new Date().toISOString();
  const expiresAt: string | null = null;
  const email = await getSyntheticStudentEmail(schoolId, student.id);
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

        if (existingProfileErr) return { reason: existingProfileErr.message };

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
              return { reason: formatStudentPasswordPolicyError(temporaryPassword, pwdErr.message, cleanStudentId) };
            }
            const { error: relinkErr } = await serviceClient
              .from('user_profiles')
              .update(profileRowPayload)
              .eq('id', existingAuthUserId);
            if (relinkErr) return { reason: relinkErr.message };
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

        const { error: repairPwdErr } = await serviceClient.auth.admin.updateUserById(existingAuthUserId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (repairPwdErr) {
          return { reason: formatStudentPasswordPolicyError(temporaryPassword, repairPwdErr.message, cleanStudentId) };
        }
        const { error: repairProfileErr } = await serviceClient.from('user_profiles').insert({
          id: existingAuthUserId,
          ...profileRowPayload,
        });
        if (repairProfileErr) return { reason: repairProfileErr.message };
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
    console.error(`Could not create student auth user ${student.id}:`, detail);
    return { reason: detail };
  }

  const accountId = createdAuthUser.user.id;
  const { error: profileError } = await serviceClient.from('user_profiles').insert({
    id: accountId,
    ...profileRowPayload,
  });
  if (profileError) {
    const { error: cleanupError } = await serviceClient.auth.admin.deleteUser(accountId);
    if (cleanupError) console.error(`Could not remove orphan student auth user ${student.id}:`, cleanupError.message);
    console.error(`Could not create student profile ${student.id}:`, profileError.message);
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
  serviceClient: ReturnType<typeof createClient>,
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

  const { data: existingLinks, error: linkLookupError } = await serviceClient
    .from('parent_student_links')
    .select('profile_id')
    .eq('school_id', schoolId)
    .eq('student_id', student.id);
  if (linkLookupError) return { reason: linkLookupError.message };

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

  if (effectivePhone) {
    let matchedParent: ExistingParentByPhoneEntry | undefined = options?.existingParentByPhone?.get(effectivePhone);
    if (!matchedParent) {
      const { data: parentRows, error: parentSearchError } = await serviceClient
        .from('user_profiles')
        .select('id, full_name_th, phone, status')
        .eq('school_id', schoolId)
        .eq('role', 'parent');
      if (parentSearchError) return { reason: parentSearchError.message };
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
          { profile_id: matchedParent.id, school_id: schoolId, student_id: student.id },
          { onConflict: 'profile_id,student_id' }
        );
      if (siblingLinkError) return { reason: siblingLinkError.message };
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
  const email = await getSyntheticParentEmail(schoolId, student.id);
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
        const { error: repairPwdErr } = await serviceClient.auth.admin.updateUserById(existingAuthUserId, {
          password: temporaryPassword,
          email_confirm: true,
        });
        if (repairPwdErr) {
          return { reason: formatStudentPasswordPolicyError(temporaryPassword, repairPwdErr.message, cleanStudentId) };
        }
        const { error: repairProfileErr } = await serviceClient.from('user_profiles').insert({
          id: existingAuthUserId,
          ...profileRowPayload,
        });
        if (repairProfileErr) return { reason: repairProfileErr.message };
        accountId = existingAuthUserId;
      }
    }
    if (!accountId) {
      const detail = formatStudentPasswordPolicyError(temporaryPassword, rawMsg, cleanStudentId);
      console.error(`Could not create parent auth user for ${student.id}:`, detail);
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
      return { reason: profileError.message };
    }
  }

  const { error: linkInsertError } = await serviceClient
    .from('parent_student_links')
    .upsert(
      { profile_id: accountId, school_id: schoolId, student_id: student.id },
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

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond(405, { error: 'Method not allowed.' });

  const authorization = request.headers.get('Authorization');
  const token = authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return respond(401, { error: 'Sign in before managing student credentials.' });

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    Deno.env.get('SUPABASE_ANON_KEY') ||
    Deno.env.get('SUPABASE_PUBLISHABLE_KEY') ||
    serviceRoleKey;
  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    console.error('Missing Supabase environment configuration for manage-student-credentials.');
    return respond(500, { error: 'Student credential management is not configured.' });
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return respond(401, { error: 'Your session is invalid or expired.' });

  let payload: {
    operation?: unknown;
    schoolId?: unknown;
    studentId?: unknown;
    userId?: unknown;
    studentIds?: unknown;
    guardianName?: unknown;
    guardianPhone?: unknown;
    passwordConfig?: { defaultPasswordType?: unknown; shortIdPasswordPrefix?: unknown };
  };
  try {
    payload = await request.json();
  } catch {
    return respond(400, { error: 'Request body must be valid JSON.' });
  }

  const operation =
    payload.operation === 'create' ||
    payload.operation === 'reset' ||
    payload.operation === 'create_all_missing' ||
    payload.operation === 'delete_account' ||
    payload.operation === 'create_parent' ||
    payload.operation === 'reset_parent' ||
    payload.operation === 'create_all_missing_parents' ||
    payload.operation === 'delete_parent_account'
      ? payload.operation
      : null;
  const schoolId = typeof payload.schoolId === 'string' ? payload.schoolId.trim() : '';
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const userId = typeof payload.userId === 'string' ? payload.userId.trim() : '';
  const guardianName = typeof payload.guardianName === 'string' ? payload.guardianName.trim().slice(0, 160) : '';
  const guardianPhone = typeof payload.guardianPhone === 'string' ? payload.guardianPhone.trim().slice(0, 40) : '';
  const studentIds = Array.isArray(payload.studentIds)
    ? Array.from(
        new Set(
          payload.studentIds
            .filter((item): item is string => typeof item === 'string')
            .map((item) => item.trim())
            .filter((item) => item.length > 0 && item.length <= 128)
        )
      )
    : [];
  const requestedPasswordType =
    payload.passwordConfig &&
    (payload.passwordConfig.defaultPasswordType === 'student_id' ||
      payload.passwordConfig.defaultPasswordType === 'birthdate' ||
      payload.passwordConfig.defaultPasswordType === 'custom' ||
      payload.passwordConfig.defaultPasswordType === 'pin')
      ? payload.passwordConfig.defaultPasswordType
      : undefined;
  const requestedShortPrefix =
    payload.passwordConfig && typeof payload.passwordConfig.shortIdPasswordPrefix === 'string'
      ? payload.passwordConfig.shortIdPasswordPrefix.replace(/\s+/g, '').slice(0, 12)
      : undefined;

  if (
    !operation ||
    !schoolId ||
    ((operation === 'delete_account' || operation === 'delete_parent_account') && !userId) ||
    ((operation === 'create' || operation === 'reset' || operation === 'create_parent') && !studentId) ||
    (operation === 'reset_parent' && !userId && !studentId)
  ) {
    return respond(400, { error: 'An operation and school are required; single-account operations also require a student or userId.' });
  }

  const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: actor, error: actorError } = await serviceClient
    .from('user_profiles')
    .select('role, school_id, status')
    .eq('id', authData.user.id)
    .maybeSingle();
  if (actorError) {
    console.error('Could not load student credential manager profile:', actorError.message);
    return respond(500, { error: 'Could not verify your school role.' });
  }
  let isSchoolAdminTeacher = false;
  if (actor?.status === 'active' && actor.role === 'teacher' && actor.school_id === schoolId && authData.user.email) {
    const { data: teacher } = await serviceClient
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
    return respond(403, { error: 'Only an active school administrator can manage student credentials.' });
  }

  let school: {
    id: string;
    student_login_identifier_type?: string | null;
    student_default_password_type?: string | null;
    student_short_id_password_prefix?: string | null;
  } | null = null;

  const schoolPrimary = await serviceClient
    .from('schools')
    .select('id, student_login_identifier_type, student_default_password_type, student_short_id_password_prefix')
    .eq('id', schoolId)
    .eq('status', 'active')
    .maybeSingle();

  if (schoolPrimary.error && /student_short_id_password_prefix|student_default_password_type|schema cache|42703/i.test(schoolPrimary.error.message)) {
    const schoolFallback = await serviceClient
      .from('schools')
      .select('id, student_login_identifier_type')
      .eq('id', schoolId)
      .eq('status', 'active')
      .maybeSingle();
    if (schoolFallback.error) {
      console.error('Could not verify student credential school:', schoolFallback.error.message);
      return respond(500, { error: 'Could not verify the school.' });
    }
    school = schoolFallback.data;
  } else if (schoolPrimary.error) {
    console.error('Could not verify student credential school:', schoolPrimary.error.message);
    return respond(500, { error: 'Could not verify the school.' });
  } else {
    school = schoolPrimary.data;
  }

  if (!school) return respond(404, { error: 'The school is not active.' });
  const isStudentIdOperation =
    operation === 'create' || operation === 'reset' || operation === 'create_all_missing';
  if (isStudentIdOperation && school.student_login_identifier_type === 'email_only') {
    return respond(409, { error: 'This school is configured for email-only student sign-in. Change the login setting before creating student-ID accounts.' });
  }

  const schoolPasswordConfig = {
    defaultPasswordType: requestedPasswordType || school.student_default_password_type || 'student_id',
    shortIdPasswordPrefix:
      requestedShortPrefix !== undefined ? requestedShortPrefix : school.student_short_id_password_prefix || '',
  };

  const getAuthEmailIndex = createAuthEmailLookup(serviceClient);

  if (operation === 'delete_account') {
    const { data: targetProfile, error: lookupError } = await serviceClient
      .from('user_profiles')
      .select('id, school_id, role')
      .eq('id', userId)
      .eq('school_id', schoolId)
      .eq('role', 'student')
      .maybeSingle();
    if (lookupError) {
      return respond(500, { error: 'Could not look up the student account.' });
    }
    if (!targetProfile) {
      return respond(404, { error: 'The student account was not found in this school.' });
    }

    const { error: deleteProfileError } = await serviceClient
      .from('user_profiles')
      .delete()
      .eq('id', userId)
      .eq('school_id', schoolId)
      .eq('role', 'student');
    if (deleteProfileError) {
      return respond(500, { error: deleteProfileError.message });
    }

    const { error: deleteAuthError } = await serviceClient.auth.admin.deleteUser(userId);
    if (deleteAuthError && !/not found|user_not_found/i.test(deleteAuthError.message)) {
      return respond(500, { error: deleteAuthError.message });
    }

    return respond(200, { deleted: true, userId });
  }

  if (operation === 'delete_parent_account') {
    const { data: targetProfile, error: lookupError } = await serviceClient
      .from('user_profiles')
      .select('id, school_id, role')
      .eq('id', userId)
      .eq('school_id', schoolId)
      .eq('role', 'parent')
      .maybeSingle();
    if (lookupError) {
      return respond(500, { error: 'Could not look up the parent account.' });
    }
    if (!targetProfile) {
      return respond(404, { error: 'The parent account was not found in this school.' });
    }

    await serviceClient.from('parent_student_links').delete().eq('profile_id', userId).eq('school_id', schoolId);
    const { error: deleteProfileError } = await serviceClient
      .from('user_profiles')
      .delete()
      .eq('id', userId)
      .eq('school_id', schoolId)
      .eq('role', 'parent');
    if (deleteProfileError) {
      return respond(500, { error: deleteProfileError.message });
    }

    const { error: deleteAuthError } = await serviceClient.auth.admin.deleteUser(userId);
    if (deleteAuthError && !/not found|user_not_found/i.test(deleteAuthError.message)) {
      return respond(500, { error: deleteAuthError.message });
    }

    return respond(200, { deleted: true, userId });
  }

  if (operation === 'reset_parent') {
    let targetUserId = userId;
    if (!targetUserId && studentId) {
      const { data: links } = await serviceClient
        .from('parent_student_links')
        .select('profile_id')
        .eq('school_id', schoolId)
        .eq('student_id', studentId);
      const candidateIds = (links || []).map((r) => r.profile_id).filter(Boolean);
      if (candidateIds.length > 0) {
        const { data: firstParent } = await serviceClient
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
      return respond(404, { error: 'ไม่พบบัญชีผู้ปกครองที่ผูกไว้กับนักเรียนนี้' });
    }

    const { data: parentProfile, error: profileError } = await serviceClient
      .from('user_profiles')
      .select('id, full_name_th, phone, status, must_change_password, temporary_password_issued_at, temporary_password_expires_at')
      .eq('id', targetUserId)
      .eq('school_id', schoolId)
      .eq('role', 'parent')
      .maybeSingle();
    if (profileError) return respond(500, { error: 'Could not find the parent account.' });
    if (!parentProfile) return respond(404, { error: 'Parent account not found.' });
    if (parentProfile.status !== 'active') return respond(409, { error: 'Approve the parent account before resetting its password.' });

    const { data: linkedRows } = await serviceClient
      .from('parent_student_links')
      .select('student_id')
      .eq('school_id', schoolId)
      .eq('profile_id', parentProfile.id);
    const linkedStudentIds = (linkedRows || []).map((r) => r.student_id).filter(Boolean);
    let primaryStudent: StudentRecord | null = null;
    if (linkedStudentIds.length > 0) {
      const { data: stuRows } = await serviceClient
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
      return respond(400, { error: 'ไม่พบเบอร์โทรศัพท์ผู้ปกครองหรือรหัสนักเรียนที่ผูกไว้' });
    }

    const issuedAt = new Date().toISOString();
    const { error: profileUpdateError } = await serviceClient
      .from('user_profiles')
      .update({
        must_change_password: true,
        temporary_password_issued_at: issuedAt,
        temporary_password_expires_at: null,
      })
      .eq('id', parentProfile.id)
      .eq('school_id', schoolId);
    if (profileUpdateError) return respond(500, { error: 'Could not prepare the parent account for password reset.' });

    const { error: passwordUpdateError } = await serviceClient.auth.admin.updateUserById(parentProfile.id, {
      password: temporaryPassword,
    });
    if (passwordUpdateError) {
      await serviceClient
        .from('user_profiles')
        .update({
          must_change_password: parentProfile.must_change_password,
          temporary_password_issued_at: parentProfile.temporary_password_issued_at,
          temporary_password_expires_at: parentProfile.temporary_password_expires_at,
        })
        .eq('id', parentProfile.id)
        .eq('school_id', schoolId);
      return respond(500, {
        error: formatStudentPasswordPolicyError(temporaryPassword, passwordUpdateError.message, cleanStudentId || effectivePhone),
      });
    }

    return respond(200, {
      userId: parentProfile.id,
      studentIdNumber: cleanStudentId || effectivePhone,
      guardianName: parentProfile.full_name_th || primaryStudent?.guardian_name || 'ผู้ปกครอง',
      guardianPhone: effectivePhone || undefined,
      loginIdentifiers: Array.from(new Set([effectivePhone, cleanStudentId].filter(Boolean))),
      temporaryPassword,
      expiresAt: null,
    });
  }

  if (operation === 'create_all_missing_parents') {
    const studentColumns = 'id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url, guardian_name, guardian_phone';
    const students: StudentRecord[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('students')
        .select(studentColumns)
        .eq('school_id', schoolId)
        .in('status', ['active', 'transferred_in'])
        .order('id')
        .range(offset, offset + 499);
      if (error) return respond(500, { error: 'Could not load the active student roster.' });
      const page = (data || []) as StudentRecord[];
      students.push(...page);
      if (page.length < 500) break;
    }

    const existingParentByPhone = new Map<string, ExistingParentByPhoneEntry>();
    const activeParentProfileIds = new Set<string>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('user_profiles')
        .select('id, full_name_th, phone, status')
        .eq('school_id', schoolId)
        .eq('role', 'parent')
        .range(offset, offset + 499);
      if (error) return respond(500, { error: 'Could not check existing parent accounts.' });
      const page = data || [];
      for (const row of page) {
        activeParentProfileIds.add(row.id);
        const digits = normalizeGuardianPhoneDigits(row.phone);
        if (digits && row.status !== 'suspended' && !existingParentByPhone.has(digits)) {
          existingParentByPhone.set(digits, { id: row.id, fullNameTh: row.full_name_th || 'ผู้ปกครอง', phone: digits });
        }
      }
      if (page.length < 500) break;
    }

    const existingLinkedStudentIds = new Set<string>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('parent_student_links')
        .select('profile_id, student_id')
        .eq('school_id', schoolId)
        .range(offset, offset + 499);
      if (error) return respond(500, { error: 'Could not check parent links.' });
      const page = data || [];
      for (const link of page) {
        if (typeof link.student_id === 'string' && activeParentProfileIds.has(link.profile_id)) {
          existingLinkedStudentIds.add(link.student_id);
        }
      }
      if (page.length < 500) break;
    }

    const requestedStudentIdSet = studentIds.length > 0 ? new Set(studentIds) : null;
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
        const result = await createParentAccount(serviceClient, schoolId, student, {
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

    return respond(200, { created, skipped, failed, appliedStudentIdsFilter: Boolean(requestedStudentIdSet) });
  }

  if (operation === 'create_all_missing') {
    const studentColumns = 'id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url';
    const students: StudentRecord[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('students')
        .select(studentColumns)
        .eq('school_id', schoolId)
        .in('status', ['active', 'transferred_in'])
        .order('id')
        .range(offset, offset + 499);
      if (error) {
        console.error('Could not load active students for bulk account creation:', error.message);
        return respond(500, { error: 'Could not load the active student roster.' });
      }
      const page = (data || []) as StudentRecord[];
      students.push(...page);
      if (page.length < 500) break;
    }

    const existingStudentIds = new Set<string>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('user_profiles')
        .select('student_id')
        .eq('school_id', schoolId)
        .eq('role', 'student')
        .not('student_id', 'is', null)
        .range(offset, offset + 499);
      if (error) {
        console.error('Could not load existing student accounts for bulk creation:', error.message);
        return respond(500, { error: 'Could not check existing student accounts.' });
      }
      const page = data || [];
      for (const profile of page) {
        if (typeof profile.student_id === 'string') existingStudentIds.add(profile.student_id);
      }
      if (page.length < 500) break;
    }

    const pendingInvitationStudentIds = new Set<string>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await serviceClient
        .from('student_account_invitations')
        .select('student_id')
        .eq('school_id', schoolId)
        .is('accepted_at', null)
        .gt('expires_at', new Date().toISOString())
        .not('student_id', 'is', null)
        .range(offset, offset + 499);
      if (error) {
        console.error('Could not load pending student invitations for bulk creation:', error.message);
        return respond(500, { error: 'Could not check pending student invitations.' });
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
      const normalizedNumber = student.student_id_number.trim().toLowerCase();
      if (normalizedNumber) {
        studentNumberCounts.set(normalizedNumber, (studentNumberCounts.get(normalizedNumber) || 0) + 1);
      }
    }

    const requestedStudentIdSet = studentIds.length > 0 ? new Set(studentIds) : null;
    const targetStudents = requestedStudentIdSet
      ? students.filter((student) => requestedStudentIdSet.has(student.id))
      : students;

    for (const student of targetStudents) {
      const normalizedNumber = student.student_id_number.trim().toLowerCase();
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
      const results = await Promise.all(batch.map(async (student) => {
        try {
          const result = await createStudentAccount(serviceClient, schoolId, student, schoolPasswordConfig, getAuthEmailIndex);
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
        } catch (error) {
          console.error(`Unexpected error creating student account ${student.id}:`, error);
          return { failure: { studentIdNumber: student.student_id_number, reason: 'เกิดข้อผิดพลาดระหว่างสร้างบัญชี กรุณาลองใหม่' } };
        }
      }));
      for (const result of results) {
        if (result.credential) created.push(result.credential);
        else if (result.skipped) skipped.push(result.skipped);
        else if (result.failure) failed.push(result.failure);
      }
    }

    return respond(200, {
      created,
      skipped,
      failed,
      appliedStudentIdsFilter: Boolean(requestedStudentIdSet),
    });
  }

  const { data: student, error: studentError } = await serviceClient
    .from('students')
    .select('id, school_id, student_id_number, date_of_birth, first_name_th, last_name_th, first_name_en, last_name_en, avatar_url, guardian_name, guardian_phone')
    .eq('id', studentId)
    .eq('school_id', schoolId)
    .maybeSingle();
  if (studentError) {
    console.error('Could not verify target student:', studentError.message);
    return respond(500, { error: 'Could not verify the student record.' });
  }
  if (!student) return respond(404, { error: 'The student record does not belong to this school.' });

  if (operation === 'create_parent') {
    const result = await createParentAccount(serviceClient, schoolId, student as StudentRecord, {
      guardianName,
      guardianPhone,
      passwordConfig: schoolPasswordConfig,
      getAuthEmailIndex,
    });
    if (result.alreadyExists) {
      return respond(409, { error: result.reason || 'นักเรียนคนนี้มีบัญชีผู้ปกครองผูกอยู่แล้ว' });
    }
    if (!result.credential) {
      return respond(400, { error: result.reason || 'ไม่สามารถสร้างบัญชีผู้ปกครองได้' });
    }
    return respond(200, { ...result.credential });
  }

  if (operation === 'create') {
    const { data: existingProfile, error: existingProfileError } = await serviceClient
      .from('user_profiles')
      .select('id')
      .eq('school_id', schoolId)
      .eq('role', 'student')
      .eq('student_id', studentId)
      .maybeSingle();
    if (existingProfileError) {
      console.error('Could not check existing student profile:', existingProfileError.message);
      return respond(500, { error: 'Could not check for an existing student account.' });
    }
    if (existingProfile) return respond(409, { error: 'This student already has an account.' });

    const { data: pendingInvitations, error: invitationError } = await serviceClient
      .from('student_account_invitations')
      .select('id')
      .eq('school_id', schoolId)
      .eq('student_id', studentId)
      .is('accepted_at', null)
      .gt('expires_at', new Date().toISOString())
      .limit(1);
    if (invitationError) {
      console.error('Could not check pending student invitations:', invitationError.message);
      return respond(500, { error: 'Could not check for a pending student invitation.' });
    }
    if (pendingInvitations?.length) {
      return respond(409, { error: 'A student invitation is already pending. Cancel or wait for it to expire before creating a student-ID account.' });
    }

    if (!getStudentInitialPassword(student.student_id_number)) {
      return respond(400, { error: 'นักเรียนคนนี้ยังไม่มีรหัสนักเรียนในทะเบียน จึงไม่สามารถสร้างบัญชีได้' });
    }
    const result = await createStudentAccount(serviceClient, schoolId, student as StudentRecord, schoolPasswordConfig, getAuthEmailIndex);
    if (result.alreadyExists) return respond(409, { error: 'This student already has an account.' });
    if (!result.credential) return respond(500, { error: result.reason || 'Could not finish creating the student account.' });
    return respond(200, result.credential);
  }

  const { data: profile, error: profileError } = await serviceClient
    .from('user_profiles')
    .select('id, status, must_change_password, temporary_password_issued_at, temporary_password_expires_at')
    .eq('school_id', schoolId)
    .eq('role', 'student')
    .eq('student_id', studentId)
    .maybeSingle();
  if (profileError) {
    console.error('Could not locate student account for reset:', profileError.message);
    return respond(500, { error: 'Could not find the student account.' });
  }
  if (!profile) return respond(404, { error: 'The student does not have a linked login account.' });
  if (profile.status !== 'active') return respond(409, { error: 'Approve the student account before resetting its password.' });

  const cleanStudentId = (student.student_id_number || '').trim();
  const temporaryPassword = getStudentInitialPassword(cleanStudentId, {
    ...schoolPasswordConfig,
    dateOfBirth: (student as StudentRecord).date_of_birth,
  });
  if (!temporaryPassword) {
    return respond(400, { error: 'นักเรียนคนนี้ยังไม่มีรหัสนักเรียนในทะเบียน จึงไม่สามารถรีเซ็ตรหัสผ่านได้' });
  }
  const issuedAt = new Date().toISOString();
  const expiresAt: string | null = null;
  const { error: profileUpdateError } = await serviceClient
    .from('user_profiles')
    .update({
      must_change_password: true,
      temporary_password_issued_at: issuedAt,
      temporary_password_expires_at: expiresAt,
    })
    .eq('id', profile.id)
    .eq('school_id', schoolId);
  if (profileUpdateError) {
    console.error('Could not lock student profile for password reset:', profileUpdateError.message);
    return respond(500, { error: 'Could not prepare the student account for password reset.' });
  }

  const { error: passwordUpdateError } = await serviceClient.auth.admin.updateUserById(profile.id, {
    password: temporaryPassword,
  });
  if (passwordUpdateError) {
    const { error: rollbackError } = await serviceClient
      .from('user_profiles')
      .update({
        must_change_password: profile.must_change_password,
        temporary_password_issued_at: profile.temporary_password_issued_at,
        temporary_password_expires_at: profile.temporary_password_expires_at,
      })
      .eq('id', profile.id)
      .eq('school_id', schoolId);
    if (rollbackError) console.error('Could not restore student profile after failed password reset:', rollbackError.message);
    const detail = formatStudentPasswordPolicyError(temporaryPassword, passwordUpdateError.message, cleanStudentId);
    console.error('Could not reset student password:', detail);
    return respond(500, { error: detail });
  }

  return respond(200, {
    studentIdNumber: cleanStudentId,
    temporaryPassword,
    expiresAt,
  });
});
