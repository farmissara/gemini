import { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import { dispatchResendFallbackEmails } from './notificationDeliveryQueue.ts';

type EnvReader = (name: string) => string;

function clientsForRequest(env: EnvReader, token: string) {
  const url = env('SUPABASE_URL') || env('VITE_SUPABASE_URL');
  const anonKey =
    env('SUPABASE_ANON_KEY') ||
    env('SUPABASE_PUBLISHABLE_KEY') ||
    env('VITE_SUPABASE_ANON_KEY') ||
    env('VITE_SUPABASE_PUBLISHABLE_KEY');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !anonKey || !serviceKey) return null;
  const userClient = createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const serviceClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { url, userClient, serviceClient };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseHttpOrigin(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // Invalid URL
  }
  return '';
}

function firstForwardedValue(headerValue: string | string[] | undefined): string {
  const first = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  return (first || '').split(',')[0]?.trim() || '';
}

function isLocalHostnameOrHost(host: string): boolean {
  return /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(host.trim());
}

export interface InviteOriginRequest {
  protocol?: string;
  get(name: string): string | string[] | undefined;
}

export function resolvePublicSiteOrigin(
  req: InviteOriginRequest,
  getEnv: EnvReader,
): { siteOrigin: string; source: 'env' | 'forwarded_host' | 'host' | 'origin' | 'none' } {
  const configuredOrigin = parseHttpOrigin(getEnv('APP_SITE_URL'));
  if (configuredOrigin) return { siteOrigin: configuredOrigin, source: 'env' };

  const forwardedHost = firstForwardedValue(req.get('x-forwarded-host')).toLowerCase();
  const rawHost = req.get('host');
  const hostHeader = (Array.isArray(rawHost) ? rawHost[0] || '' : rawHost || '').split(',')[0]?.trim().toLowerCase() || '';
  const originHeader = parseHttpOrigin(firstForwardedValue(req.get('origin')));
  const rawProto = firstForwardedValue(req.get('x-forwarded-proto')).toLowerCase();
  const proto = rawProto === 'http' || rawProto === 'https'
    ? rawProto
    : (req.protocol === 'https' ? 'https' : 'http');

  if (forwardedHost && /^(\[[0-9a-f:]+\]|[a-z0-9.-]+)(:\d+)?$/i.test(forwardedHost)) {
    return { siteOrigin: `${proto}://${forwardedHost}`, source: 'forwarded_host' };
  }

  if (hostHeader && !isLocalHostnameOrHost(hostHeader) && /^(\[[0-9a-f:]+\]|[a-z0-9.-]+)(:\d+)?$/i.test(hostHeader)) {
    return { siteOrigin: `${proto}://${hostHeader}`, source: 'host' };
  }

  if (originHeader) {
    const originHost = new URL(originHeader).host.toLowerCase();
    if (!isLocalHostnameOrHost(originHost)) {
      return { siteOrigin: originHeader, source: 'origin' };
    }
  }

  if (hostHeader && /^(\[[0-9a-f:]+\]|[a-z0-9.-]+)(:\d+)?$/i.test(hostHeader)) {
    return { siteOrigin: `${proto}://${hostHeader}`, source: 'host' };
  }

  return {
    siteOrigin: originHeader || '',
    source: originHeader ? 'origin' : 'none',
  };
}

export function resolveInviteSiteOrigin(
  req: InviteOriginRequest,
  requestedRedirectTo: unknown,
  getEnv: EnvReader,
): string {
  const configuredOrigin = parseHttpOrigin(getEnv('APP_SITE_URL'));
  if (configuredOrigin) return configuredOrigin;

  const forwardedHost = firstForwardedValue(req.get('x-forwarded-host')).toLowerCase();
  const rawHost = req.get('host');
  const hostHeader = (Array.isArray(rawHost) ? rawHost[0] || '' : rawHost || '').split(',')[0]?.trim().toLowerCase() || '';
  const requestHost = (forwardedHost || hostHeader).trim().toLowerCase();
  const originHeader = parseHttpOrigin(firstForwardedValue(req.get('origin')));
  const originHost = originHeader ? new URL(originHeader).host.toLowerCase() : '';

  if (typeof requestedRedirectTo === 'string') {
    const requestedOrigin = parseHttpOrigin(requestedRedirectTo);
    if (requestedOrigin) {
      const requestedHost = new URL(requestedOrigin).host.toLowerCase();
      const isLocalOrigin = isLocalHostnameOrHost(requestedHost);
      const isLoopbackRequestHost = !requestHost || isLocalHostnameOrHost(requestHost);
      if (
        (requestHost && requestedHost === requestHost) ||
        (isLocalOrigin && isLoopbackRequestHost) ||
        (!isLocalOrigin && isLoopbackRequestHost && originHost === requestedHost && requestedOrigin.startsWith('https://'))
      ) {
        return requestedOrigin;
      }
    }
  }

  return resolvePublicSiteOrigin(req, getEnv).siteOrigin;
}

export interface InviteActorProfile {
  role: string;
  school_id: string | null;
  status: string;
}

export interface InviteAdminTeacherRow {
  email?: string | null;
  is_school_admin?: boolean | null;
}

export function isAuthorizedInviteActor(params: {
  actor: InviteActorProfile | null;
  actorEmail?: string | null;
  adminTeachers?: InviteAdminTeacherRow[];
}): boolean {
  const { actor, actorEmail, adminTeachers = [] } = params;
  if (!actor || actor.status !== 'active') return false;
  if (actor.role === 'super_admin' || actor.role === 'admin') return true;
  if (actor.role === 'teacher' && actor.school_id && actorEmail) {
    const normalizedEmail = actorEmail.trim().toLowerCase();
    return adminTeachers.some(
      (row) => Boolean(row.is_school_admin) && (row.email || '').trim().toLowerCase() === normalizedEmail,
    );
  }
  return false;
}

export function createStaffInviteEmailRouter(getEnv: EnvReader) {
  const router = Router();
  router.post('/send', async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return res.status(401).json({ error: 'AUTH_REQUIRED', message: 'กรุณาเข้าสู่ระบบใหม่' });
    }
    const clients = clientsForRequest(getEnv, token);
    if (!clients) {
      return res.status(503).json({
        error: 'INVITE_EMAIL_NOT_CONFIGURED',
        message: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า service role key สำหรับส่งอีเมลคำเชิญ',
      });
    }

    const { data: authData, error: authError } = await clients.userClient.auth.getUser(token);
    if (authError || !authData.user) {
      return res.status(401).json({ error: 'INVALID_SESSION', message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    }
    const { data: actor, error: actorError } = await clients.serviceClient
      .from('user_profiles')
      .select('role, school_id, status')
      .eq('id', authData.user.id)
      .maybeSingle();
    if (actorError) {
      console.error('[Staff invite email] Could not verify actor profile:', actorError.message);
      return res.status(500).json({
        error: 'ACTOR_CHECK_FAILED',
        message: 'ไม่สามารถตรวจสอบสิทธิ์ผู้ดูแลโรงเรียนได้',
      });
    }

    let adminTeachers: InviteAdminTeacherRow[] = [];
    if (actor?.status === 'active' && actor.role === 'teacher' && actor.school_id && authData.user.email) {
      const { data: teacherRows } = await clients.serviceClient
        .from('teachers')
        .select('email, is_school_admin')
        .eq('school_id', actor.school_id)
        .eq('is_school_admin', true);
      adminTeachers = (teacherRows || []) as InviteAdminTeacherRow[];
    }

    if (!isAuthorizedInviteActor({ actor, actorEmail: authData.user.email, adminTeachers })) {
      return res.status(403).json({
        error: 'INVITE_FORBIDDEN',
        message: 'ต้องใช้บัญชีผู้ดูแลโรงเรียนที่เปิดใช้งานเพื่อส่งคำเชิญ',
      });
    }

    const invitationId = typeof req.body?.invitationId === 'string' ? req.body.invitationId.trim() : '';
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(invitationId)) {
      return res.status(400).json({ error: 'INVALID_INVITATION', message: 'รหัสคำเชิญไม่ถูกต้อง' });
    }
    const { data: invitation, error: invitationError } = await clients.serviceClient
      .from('staff_parent_invitations')
      .select('id, school_id, invite_role, invited_email, full_name_th, full_name_en, expires_at, accepted_at')
      .eq('id', invitationId)
      .maybeSingle();
    if (invitationError || !invitation) {
      return res.status(404).json({
        error: 'INVITATION_NOT_FOUND',
        message: 'ไม่พบคำเชิญนี้ กรุณาสร้างคำเชิญใหม่',
      });
    }
    if (actor!.role !== 'super_admin' && actor!.school_id !== invitation.school_id) {
      return res.status(403).json({
        error: 'SCHOOL_SCOPE_FORBIDDEN',
        message: 'ส่งคำเชิญได้เฉพาะโรงเรียนของตนเอง',
      });
    }
    if (invitation.accepted_at || new Date(invitation.expires_at).getTime() <= Date.now()) {
      return res.status(409).json({
        error: 'INVITATION_INACTIVE',
        message: 'คำเชิญนี้หมดอายุหรือถูกใช้ไปแล้ว กรุณาสร้างคำเชิญใหม่',
      });
    }

    const siteOrigin = resolveInviteSiteOrigin(req, req.body?.redirectTo, getEnv);
    const inviteUrl = siteOrigin ? `${siteOrigin}/?inviteId=${encodeURIComponent(invitation.id)}` : '';

    const { data: schoolRow } = await clients.serviceClient
      .from('schools')
      .select('name_th, name_en')
      .eq('id', invitation.school_id)
      .maybeSingle();

    const schoolName = (schoolRow?.name_th || schoolRow?.name_en || 'โรงเรียนบ้านพักครู (BaanPakKru)').trim();
    const recipientName = (invitation.full_name_th || invitation.full_name_en || invitation.invited_email).trim();
    const roleLabelTh = invitation.invite_role === 'teacher' ? 'ครู / บุคลากร' : 'ผู้ปกครอง';
    const resendConfigured = Boolean(getEnv('RESEND_API_KEY') && getEnv('RESEND_FROM_EMAIL'));

    if (resendConfigured && inviteUrl) {
      const subject = `คำเชิญเข้าสู่ระบบโรงเรียน ${schoolName} (${roleLabelTh})`;
      const bodyText = [
        `เรียน ${recipientName}`,
        '',
        `${schoolName} ได้เชิญคุณเข้าร่วมใช้งานระบบ BaanPakKru ในฐานะ${roleLabelTh}`,
        `อีเมลบัญชี: ${invitation.invited_email}`,
        '',
        'กรุณาเปิดลิงก์ด้านล่างเพื่อตั้งรหัสผ่านและเข้าสู่ระบบ (ลิงก์มีอายุ 7 วัน):',
        inviteUrl,
      ].join('\n');

      const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
          <div style="background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:24px;">
            <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#4f46e5;">${escapeHtml(schoolName)}</p>
            <h1 style="margin:0 0 12px;font-size:18px;font-weight:700;color:#0f172a;">คำเชิญเข้าสู่ระบบในฐานะ${escapeHtml(roleLabelTh)}</h1>
            <p style="margin:0 0 12px;font-size:14px;line-height:1.6;">เรียนคุณ ${escapeHtml(recipientName)}</p>
            <p style="margin:0 0 16px;font-size:14px;line-height:1.6;">
              ทางโรงเรียนได้สร้างคำเชิญสำหรับอีเมล <strong>${escapeHtml(invitation.invited_email)}</strong> เพื่อเข้าใช้งานระบบเรียบร้อยแล้ว กรุณากดปุ่มด้านล่างเพื่อตั้งรหัสผ่านและเริ่มใช้งาน (ลิงก์มีอายุ 7 วัน)
            </p>
            <p style="margin:20px 0;">
              <a href="${escapeHtml(inviteUrl)}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 20px;border-radius:10px;">
                ตั้งรหัสผ่านและเข้าสู่ระบบ
              </a>
            </p>
            <p style="margin:0;font-size:12px;color:#64748b;word-break:break-all;">
              หากกดปุ่มไม่ได้ สามารถคัดลอกลิงก์นี้ไปเปิดในเบราว์เซอร์:<br/>
              ${escapeHtml(inviteUrl)}
            </p>
          </div>
        </div>
      `.trim();

      const resendResult = await dispatchResendFallbackEmails({
        getEnv,
        recipients: [{ email: invitation.invited_email, name: recipientName }],
        subject,
        bodyText,
        html,
      });

      if (resendResult.sent > 0) {
        return res.json({
          sent: true,
          provider: 'resend',
          email: invitation.invited_email,
          invitationId: invitation.id,
        });
      }
      console.warn('[Staff invite email] Resend dispatch failed; falling back to Supabase Auth invite.');
    }

    const { error: sendError } = await clients.serviceClient.auth.admin.inviteUserByEmail(invitation.invited_email, {
      ...(inviteUrl ? { redirectTo: inviteUrl } : {}),
      data: {
        signup_type: invitation.invite_role === 'teacher' ? 'teacher_invite' : 'parent_invite',
        invitation_id: invitation.id,
        full_name_th: invitation.full_name_th,
        full_name_en: invitation.full_name_en,
      },
    });
    if (sendError) {
      console.error('[Staff invite email] Supabase Auth invite failed:', sendError.message);
      return res.status(502).json({
        error: 'INVITE_EMAIL_FAILED',
        message: resendConfigured
          ? 'ส่งอีเมลคำเชิญจากระบบไม่สำเร็จ กรุณาตรวจสอบการตั้งค่า Resend / Supabase Auth หรือคัดลอกลิงก์ส่งทาง LINE ได้ทันที'
          : 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่าส่งอีเมล Resend (RESEND_API_KEY / RESEND_FROM_EMAIL) และ Supabase Auth ส่งไม่สำเร็จ — สามารถคัดลอกลิงก์ส่งทาง LINE ได้ทันที',
      });
    }
    return res.json({
      sent: true,
      provider: 'supabase_auth',
      email: invitation.invited_email,
      invitationId: invitation.id,
    });
  });
  return router;
}
