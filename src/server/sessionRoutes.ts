import express, { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { consumeDistributedRateLimit, type EnvReader } from './rateLimiter.ts';
import { getRequestId, logStructured } from './observability.ts';
import { resolvePublicSiteOrigin } from './staffInviteEmailRoutes.ts';

function getClients(getEnv: EnvReader, token: string) {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return null;

  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { userClient, admin, url, anonKey };
}

function getAnonAndAdminClients(getEnv: EnvReader) {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return null;

  const anonClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { anonClient, admin };
}

function normalizeDigits(value: string | null | undefined): string {
  return String(value || '').replace(/[^0-9]/g, '');
}

async function resolvePortalUserId(
  admin: SupabaseClient,
  schoolId: string,
  identifier: string,
  role: 'student' | 'parent'
): Promise<string | null> {
  const cleanIdent = identifier.trim().toLowerCase();
  const digitsIdent = normalizeDigits(cleanIdent);
  if (!cleanIdent) return null;

  const { data: school } = await admin
    .from('schools')
    .select('id, status, student_login_identifier_type')
    .eq('id', schoolId)
    .eq('status', 'active')
    .maybeSingle();
  if (!school) return null;

  if (role === 'student') {
    if (school.student_login_identifier_type === 'email_only') return null;
    const { data: students } = await admin
      .from('students')
      .select('id, student_id_number')
      .eq('school_id', schoolId);
    const matchedStudent = (students || []).find(
      (s) => String(s.student_id_number || '').trim().toLowerCase() === cleanIdent
    );
    if (!matchedStudent) return null;
    const { data: profile } = await admin
      .from('user_profiles')
      .select('id')
      .eq('school_id', schoolId)
      .eq('role', 'student')
      .eq('status', 'active')
      .eq('student_id', matchedStudent.id)
      .maybeSingle();
    return profile?.id || null;
  }

  // role === 'parent'
  const { data: parentProfiles } = await admin
    .from('user_profiles')
    .select('id, phone, student_id, created_at')
    .eq('school_id', schoolId)
    .eq('role', 'parent')
    .eq('status', 'active')
    .order('created_at', { ascending: true });

  const parents = parentProfiles || [];
  if (parents.length === 0) return null;

  // Priority 1: Match parent phone number directly
  if (digitsIdent.length >= 8) {
    const phoneMatch = parents.find((p) => normalizeDigits(p.phone) === digitsIdent);
    if (phoneMatch) return phoneMatch.id;
  }
  const exactPhoneMatch = parents.find(
    (p) => String(p.phone || '').trim().toLowerCase() === cleanIdent && cleanIdent !== ''
  );
  if (exactPhoneMatch) return exactPhoneMatch.id;

  // Priority 2: Match linked student by student_id_number or guardian_phone
  const { data: students } = await admin
    .from('students')
    .select('id, student_id_number, guardian_phone')
    .eq('school_id', schoolId);

  const matchingStudentIds = new Set(
    (students || [])
      .filter((s) => {
        if (String(s.student_id_number || '').trim().toLowerCase() === cleanIdent) return true;
        if (digitsIdent.length >= 8 && normalizeDigits(s.guardian_phone) === digitsIdent) return true;
        return false;
      })
      .map((s) => s.id)
  );
  if (matchingStudentIds.size === 0) return null;

  const { data: links } = await admin
    .from('parent_student_links')
    .select('profile_id, student_id')
    .eq('school_id', schoolId);

  const activeParentIdSet = new Set(parents.map((p) => p.id));
  const linkMatch = (links || []).find(
    (l) => activeParentIdSet.has(l.profile_id) && matchingStudentIds.has(l.student_id)
  );
  if (linkMatch) return linkMatch.profile_id;

  const directMatch = parents.find((p) => p.student_id && matchingStudentIds.has(p.student_id));
  return directMatch?.id || null;
}

export function createSessionRouter(getEnv: EnvReader) {
  const router = Router();
  router.use(express.json({ limit: '16kb' }));

  router.get('/site-config', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(resolvePublicSiteOrigin(req, getEnv));
  });

  router.post('/portal-sign-in', async (req: Request, res: Response) => {
    const clients = getAnonAndAdminClients(getEnv);
    if (!clients) {
      return res.status(503).json({
        error: 'PORTAL_SIGNIN_NOT_CONFIGURED',
        message: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY',
      });
    }

    const rateKey = req.ip || req.socket.remoteAddress || 'unknown';
    const rl = await consumeDistributedRateLimit(getEnv, 'portal-sign-in', rateKey, 25, 5 * 60 * 1000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSeconds));
      return res.status(429).json({
        error: 'RATE_LIMITED',
        message: 'พยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
      });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
    const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role: 'student' | 'parent' = body.role === 'parent' ? 'parent' : 'student';

    if (!schoolId || !identifier || !password) {
      return res.status(400).json({ error: 'INVALID_REQUEST', message: 'Invalid login credentials' });
    }

    try {
      const profileId = await resolvePortalUserId(clients.admin, schoolId, identifier, role);
      if (!profileId) {
        return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid login credentials' });
      }

      const { data: userData, error: userErr } = await clients.admin.auth.admin.getUserById(profileId);
      const email = userData?.user?.email;
      if (userErr || !email) {
        return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid login credentials' });
      }

      const { data: signInData, error: signInErr } = await clients.anonClient.auth.signInWithPassword({
        email,
        password,
      });
      if (signInErr || !signInData.session) {
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: signInErr?.message || 'Invalid login credentials',
        });
      }

      return res.json({
        access_token: signInData.session.access_token,
        refresh_token: signInData.session.refresh_token,
      });
    } catch (err) {
      console.error('[Portal Sign-In] Unexpected error:', err instanceof Error ? err.message : String(err));
      return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'เข้าสู่ระบบไม่สำเร็จ' });
    }
  });

  router.post('/complete-first-password', async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getClients(getEnv, token);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    const { data: profile, error: profileErr } = await clients.admin
      .from('user_profiles')
      .select('id, role, status, must_change_password, temporary_password_issued_at')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (profileErr || !profile) {
      return res.status(404).json({ error: 'PROFILE_NOT_FOUND', message: 'ไม่พบบัญชีผู้ใช้' });
    }

    if (
      (profile.role !== 'student' && profile.role !== 'parent') ||
      profile.status !== 'active' ||
      !profile.must_change_password ||
      !profile.temporary_password_issued_at
    ) {
      return res.status(409).json({ error: 'INVALID_STATE', message: 'บัญชีไม่อยู่ในสถานะรอตั้งรหัสผ่านใหม่' });
    }

    const issuedAtMs = new Date(profile.temporary_password_issued_at).getTime();
    const updatedAtMs = authData.user.updated_at ? new Date(authData.user.updated_at).getTime() : 0;
    if (!Number.isFinite(issuedAtMs) || updatedAtMs <= issuedAtMs) {
      return res.status(400).json({
        error: 'PASSWORD_NOT_UPDATED',
        message: 'A new password must be set before this account can be activated.',
      });
    }

    const { error: updateErr } = await clients.admin
      .from('user_profiles')
      .update({
        must_change_password: false,
        temporary_password_issued_at: null,
        temporary_password_expires_at: null,
      })
      .eq('id', authData.user.id);

    if (updateErr) {
      return res.status(500).json({ error: 'UPDATE_FAILED', message: updateErr.message });
    }

    return res.json({ ok: true });
  });

  router.get('/sessions', async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getClients(getEnv, token);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    const { data: devices } = await clients.admin
      .from('app_push_subscriptions')
      .select('id, device_label, updated_at, enabled')
      .eq('profile_id', authData.user.id)
      .eq('enabled', true)
      .order('updated_at', { ascending: false });

    return res.json({
      ok: true,
      userId: authData.user.id,
      email: authData.user.email || null,
      lastSignInAt: authData.user.last_sign_in_at || null,
      registeredDevices: (devices || []).map((d) => ({
        id: d.id,
        deviceLabel: d.device_label || 'อุปกรณ์ที่ลงทะเบียน',
        updatedAt: d.updated_at,
      })),
    });
  });

  router.post('/revoke-all', async (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getClients(getEnv, token);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    try {
      const { error: signOutErr } = await clients.admin.auth.admin.signOut(token, 'global');
      if (signOutErr) {
        logStructured('warn', 'global_session_revoke_partial', {
          requestId,
          message: signOutErr.message,
        });
      }

      await Promise.all([
        clients.admin
          .from('app_push_subscriptions')
          .update({ enabled: false, updated_at: new Date().toISOString() })
          .eq('profile_id', authData.user.id),
        clients.admin
          .from('parent_push_subscriptions')
          .delete()
          .eq('profile_id', authData.user.id),
      ]);

      logStructured('info', 'global_sessions_revoked', {
        requestId,
        meta: { userId: authData.user.id },
      });
      return res.json({ ok: true, revokedAt: new Date().toISOString() });
    } catch (err) {
      logStructured('error', 'global_session_revoke_error', {
        requestId,
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({ error: 'REVOKE_SESSIONS_FAILED' });
    }
  });

  return router;
}
