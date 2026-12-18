import { createRequire } from 'node:module';
import { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type * as WebPushModule from 'web-push';
import { consumeDistributedRateLimit } from './rateLimiter.ts';
import { serverJobQueue } from './jobQueue.ts';
import { dispatchResendFallbackEmails, recordNotificationDeliveryLog } from './notificationDeliveryQueue.ts';
import { isRealEmailAddress } from '../lib/attendanceAlertsLogic.ts';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushModule;

type EnvReader = (name: string) => string;

export type PushCategory = 'attendance' | 'homework' | 'announcement' | 'system';
export type PushPriority = 'normal' | 'urgent';

export interface SanitizedPushMessage {
  title: string;
  body: string;
  url: string;
  category: PushCategory;
  priority: PushPriority;
  tag: string;
  vibrate: number[];
  urgent: boolean;
}

export interface PushActor {
  id: string;
  role: string;
  schoolId: string | null;
}

export interface PushDispatchScopeResult {
  allowed: boolean;
  statusCode?: number;
  error?: string;
  schoolId: string | null;
  requiresEmergencyVerification?: boolean;
  emergencyIncidentId?: string;
}

const VALID_ROLES = new Set(['super_admin', 'admin', 'teacher', 'student', 'parent']);
const STAFF_DISPATCH_ROLES = new Set(['super_admin', 'admin', 'teacher']);
const EMERGENCY_RECIPIENT_ROLES = new Set(['super_admin', 'admin', 'teacher', 'parent']);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DISPATCH_WINDOW_MS = 5 * 60 * 1000;
const DISPATCH_RATE_LIMIT = 60;

export function isUuidValue(value: unknown): value is string {
  return typeof value === 'string' && UUID_RE.test(value.trim());
}

export function isAllowedPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 2048) return false;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) {
      return false;
    }
    const host = url.hostname.toLowerCase();
    return (
      host === 'fcm.googleapis.com' ||
      host === 'updates.push.services.mozilla.com' ||
      host === 'push.services.mozilla.com' ||
      host === 'web.push.apple.com' ||
      host.endsWith('.push.apple.com') ||
      host.endsWith('.notify.windows.com')
    );
  } catch {
    return false;
  }
}

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
}

export function sanitizePushUrl(value: unknown): string {
  if (typeof value !== 'string') return '/';
  const trimmed = value.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return '/';
  return trimmed.slice(0, 240);
}

export function sanitizePushMessagePayload(raw: unknown): SanitizedPushMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const rawTitle = typeof input.title === 'string' ? stripControlChars(input.title) : '';
  const rawBody = typeof input.body === 'string' ? stripControlChars(input.body) : '';
  if (!rawTitle || !rawBody) return null;

  // Defense-in-depth: mask 13-digit national IDs so sensitive PII is never surfaced on lock-screen banners.
  const safeTitle = rawTitle.replace(/\b\d{13}\b/g, '***').slice(0, 120);
  const safeBody = rawBody.replace(/\b\d{13}\b/g, 'เลขประจำตัว ***').slice(0, 280);
  const category: PushCategory =
    input.category === 'attendance' ||
    input.category === 'homework' ||
    input.category === 'announcement'
      ? input.category
      : 'system';
  const priority: PushPriority = input.priority === 'urgent' ? 'urgent' : 'normal';
  const rawTag = typeof input.tag === 'string' ? input.tag.replace(/[^a-zA-Z0-9_.:-]/g, '').slice(0, 80) : '';
  const tag = rawTag || `baanpakkru-${category}-${Date.now()}`;
  const urgent = priority === 'urgent' || category === 'attendance';

  return {
    title: safeTitle,
    body: safeBody,
    url: sanitizePushUrl(input.url),
    category,
    priority,
    tag,
    urgent,
    vibrate: urgent ? [260, 100, 260, 100, 300] : [200, 100, 200],
  };
}

export function resolvePushTargetScope(
  actor: PushActor,
  requestedSchoolId?: unknown,
  options?: { emergencyIncidentId?: unknown }
): PushDispatchScopeResult {
  const reqSchool = typeof requestedSchoolId === 'string' ? requestedSchoolId.trim() : '';
  const emergencyIncidentId =
    typeof options?.emergencyIncidentId === 'string' ? options.emergencyIncidentId.trim() : '';

  if (!STAFF_DISPATCH_ROLES.has(actor.role)) {
    if (!emergencyIncidentId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'เฉพาะผู้ดูแลระบบหรือครูเท่านั้นที่สามารถส่งแจ้งเตือนไปยังผู้ใช้อื่นได้',
        schoolId: actor.schoolId,
      };
    }
    if (!actor.schoolId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'บัญชีของคุณยังไม่ได้ผูกกับโรงเรียน',
        schoolId: null,
      };
    }
    if (reqSchool && reqSchool !== actor.schoolId) {
      return {
        allowed: false,
        statusCode: 403,
        error: 'ไม่สามารถส่งแจ้งเตือนข้ามโรงเรียนได้',
        schoolId: actor.schoolId,
      };
    }
    return {
      allowed: true,
      schoolId: actor.schoolId,
      requiresEmergencyVerification: true,
      emergencyIncidentId,
    };
  }
  if (actor.role === 'super_admin') {
    const resolved = reqSchool || actor.schoolId || null;
    if (!resolved) {
      return {
        allowed: false,
        statusCode: 400,
        error: 'กรุณาระบุรหัสโรงเรียนเป้าหมาย',
        schoolId: null,
      };
    }
    return { allowed: true, schoolId: resolved };
  }

  if (!actor.schoolId) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'บัญชีของคุณยังไม่ได้ผูกกับโรงเรียน',
      schoolId: null,
    };
  }
  if (reqSchool && reqSchool !== actor.schoolId) {
    return {
      allowed: false,
      statusCode: 403,
      error: 'ไม่สามารถส่งแจ้งเตือนข้ามโรงเรียนได้',
      schoolId: actor.schoolId,
    };
  }
  return { allowed: true, schoolId: actor.schoolId };
}

export function normalizeBase64UrlKey(raw: string): string {
  return raw
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/\s+/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function normalizeVapidSubject(raw: string): string {
  const cleaned = raw.trim().replace(/^['"]|['"]$/g, '').trim();
  if (!cleaned) return 'mailto:notifications@baanpakkru.app';

  let candidate = cleaned;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
    candidate = `mailto:${candidate}`;
  } else if (/^mailto:/i.test(candidate)) {
    candidate = `mailto:${candidate.slice('mailto:'.length).replace(/\s+/g, '')}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return candidate;
    }
  } catch {
    // Fall through to default valid mailto subject
  }
  return 'mailto:notifications@baanpakkru.app';
}

export interface ValidatedVapidConfig {
  configured: boolean;
  valid: boolean;
  publicKey: string;
  privateKey: string;
  subject: string;
  validationError?: string;
}

export function getVapidConfig(getEnv: EnvReader): ValidatedVapidConfig {
  const publicKey = normalizeBase64UrlKey(getEnv('VAPID_PUBLIC_KEY') || getEnv('VITE_VAPID_PUBLIC_KEY'));
  const privateKey = normalizeBase64UrlKey(getEnv('VAPID_PRIVATE_KEY'));
  const subject = normalizeVapidSubject(getEnv('VAPID_SUBJECT'));
  const configured = Boolean(publicKey && privateKey);

  if (!configured) {
    return { configured: false, valid: false, publicKey, privateKey, subject };
  }

  if (!/^[A-Za-z0-9\-_]+$/.test(publicKey) || Buffer.from(publicKey, 'base64url').length !== 65) {
    return {
      configured: true,
      valid: false,
      publicKey,
      privateKey,
      subject,
      validationError: 'ค่า VAPID_PUBLIC_KEY บนเซิร์ฟเวอร์ไม่ถูกต้อง (ต้องเป็น Base64URL ความยาว 65 bytes ไม่มีเครื่องหมาย = หรือช่องว่าง)',
    };
  }

  if (!/^[A-Za-z0-9\-_]+$/.test(privateKey) || Buffer.from(privateKey, 'base64url').length !== 32) {
    return {
      configured: true,
      valid: false,
      publicKey,
      privateKey,
      subject,
      validationError: 'ค่า VAPID_PRIVATE_KEY บนเซิร์ฟเวอร์ไม่ถูกต้อง (ต้องเป็น Base64URL ความยาว 32 bytes ไม่มีเครื่องหมาย = หรือช่องว่าง)',
    };
  }

  return { configured: true, valid: true, publicKey, privateKey, subject };
}

function createSupabaseClients(getEnv: EnvReader, token: string) {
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
  const serviceClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return { userClient, serviceClient };
}

async function authenticateActiveActor(
  req: Request,
  res: Response,
  getEnv: EnvReader
): Promise<{ actor: PushActor; serviceClient: SupabaseClient } | null> {
  const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    res.status(401).json({ error: 'AUTH_REQUIRED', message: 'กรุณาเข้าสู่ระบบก่อนตั้งค่าการแจ้งเตือน' });
    return null;
  }

  const clients = createSupabaseClients(getEnv, token);
  if (!clients) {
    res.status(503).json({
      error: 'SUPABASE_NOT_CONFIGURED',
      message: 'ระบบยังไม่ได้ตั้งค่า SUPABASE_SERVICE_ROLE_KEY สำหรับจัดส่ง Push Notification',
    });
    return null;
  }

  const { data: authData, error: authError } = await clients.userClient.auth.getUser(token);
  if (authError || !authData.user) {
    res.status(401).json({ error: 'INVALID_SESSION', message: 'เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่' });
    return null;
  }

  const { data: profile, error: profileError } = await clients.serviceClient
    .from('user_profiles')
    .select('id, role, school_id, status')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError) {
    res.status(503).json({ error: 'PROFILE_CHECK_FAILED', message: 'ไม่สามารถตรวจสอบสถานะบัญชีได้' });
    return null;
  }
  if (!profile || profile.status !== 'active' || !VALID_ROLES.has(String(profile.role))) {
    res.status(403).json({ error: 'ACCOUNT_INACTIVE', message: 'บัญชีนี้ยังไม่ได้เปิดใช้งาน' });
    return null;
  }

  return {
    actor: {
      id: profile.id,
      role: String(profile.role),
      schoolId: profile.school_id ? String(profile.school_id) : null,
    },
    serviceClient: clients.serviceClient,
  };
}

async function consumeDispatchRateLimit(
  getEnv: EnvReader,
  subject: string,
): Promise<{ allowed: boolean; retryAfterSeconds: number }> {
  const rl = await consumeDistributedRateLimit(getEnv, 'push-dispatch', subject, DISPATCH_RATE_LIMIT, DISPATCH_WINDOW_MS);
  return { allowed: rl.allowed, retryAfterSeconds: rl.retryAfterSeconds };
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    /relation .* does not exist/i.test(error.message || '') ||
    /could not find the table/i.test(error.message || '')
  );
}

export interface StoredPushSubscription {
  source: 'app' | 'parent';
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function deliverWebPushBatch(params: {
  serviceClient: SupabaseClient;
  subscriptions: StoredPushSubscription[];
  message: SanitizedPushMessage;
  vapid: { publicKey: string; privateKey: string; subject: string };
}): Promise<{
  delivered: number;
  failures: number;
  removedExpired: number;
  lastErrorStatus?: number;
  lastErrorSummary?: string;
}> {
  const { serviceClient, subscriptions, message, vapid } = params;
  if (subscriptions.length === 0) {
    return { delivered: 0, failures: 0, removedExpired: 0 };
  }

  const payload = JSON.stringify({
    title: message.title,
    body: message.body,
    url: message.url,
    category: message.category,
    priority: message.priority,
    tag: message.tag,
    urgent: message.urgent,
    vibrate: message.vibrate,
  });

  // Deduplicate by endpoint so a parent registered in both tables receives one crisp alert.
  const deduped = new Map<string, StoredPushSubscription>();
  for (const sub of subscriptions) {
    if (isAllowedPushEndpoint(sub.endpoint) && !deduped.has(sub.endpoint)) {
      deduped.set(sub.endpoint, sub);
    }
  }

  let delivered = 0;
  let failures = 0;
  let removedExpired = 0;
  let lastErrorStatus: number | undefined;
  let lastErrorSummary: string | undefined;

  await Promise.all(
    Array.from(deduped.values()).map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
          {
            TTL: 3600,
            urgency: 'high',
            vapidDetails: {
              subject: vapid.subject,
              publicKey: vapid.publicKey,
              privateKey: vapid.privateKey,
            },
          }
        );
        delivered += 1;
      } catch (err) {
        const statusCode =
          typeof err === 'object' && err && 'statusCode' in err
            ? Number((err as { statusCode: unknown }).statusCode)
            : 0;
        const errMsg = err instanceof Error ? err.message : String(err);
        const errBody =
          typeof err === 'object' && err && 'body' in err && typeof (err as { body?: unknown }).body === 'string'
            ? (err as { body: string }).body.slice(0, 120)
            : '';

        if (statusCode === 404 || statusCode === 410) {
          removedExpired += 1;
          await Promise.all([
            serviceClient.from('app_push_subscriptions').delete().eq('endpoint', sub.endpoint),
            serviceClient.from('parent_push_subscriptions').delete().eq('endpoint', sub.endpoint),
          ]);
        } else {
          failures += 1;
          if (statusCode > 0) lastErrorStatus = statusCode;
          lastErrorSummary = statusCode > 0 ? `HTTP ${statusCode}${errBody ? `: ${errBody}` : ''}` : errMsg.slice(0, 120);
          console.error('[WebPush] Delivery error:', {
            statusCode: statusCode || undefined,
            message: errMsg,
            body: errBody || undefined,
          });
        }
      }
    })
  );

  return { delivered, failures, removedExpired, lastErrorStatus, lastErrorSummary };
}

export function createPushRouter(getEnv: EnvReader) {
  const router = Router();

  router.get('/config', (_req: Request, res: Response) => {
    const vapid = getVapidConfig(getEnv);
    res.json({
      configured: vapid.configured && vapid.valid,
      publicKey: vapid.configured && vapid.valid ? vapid.publicKey : null,
    });
  });

  router.get('/status', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateActiveActor(req, res, getEnv);
      if (!auth) return;

      const vapid = getVapidConfig(getEnv);
      const { data, error } = await auth.serviceClient
        .from('app_push_subscriptions')
        .select('id, endpoint, device_label, enabled, updated_at')
        .eq('profile_id', auth.actor.id)
        .eq('enabled', true)
        .order('updated_at', { ascending: false });

      if (error && isMissingTableError(error)) {
        res.json({
          configured: vapid.configured && vapid.valid,
          migrationRequired: true,
          migrationFile: '20261202000002_all_roles_web_push.sql',
          deviceCount: 0,
          devices: [],
        });
        return;
      }
      if (error) {
        res.status(500).json({ error: 'PUSH_STATUS_FAILED', message: 'ไม่สามารถโหลดสถานะอุปกรณ์รับแจ้งเตือนได้' });
        return;
      }

      const devices = (data || []).map((row) => {
        let host = 'push-service';
        try {
          host = new URL(String(row.endpoint)).hostname;
        } catch {
          // ignore parse fallback
        }
        return {
          id: row.id,
          deviceLabel: row.device_label || 'อุปกรณ์ที่ลงทะเบียน',
          pushHost: host,
          updatedAt: row.updated_at,
        };
      });

      res.json({
        configured: vapid.configured && vapid.valid,
        migrationRequired: false,
        deviceCount: devices.length,
        devices,
      });
    } catch (err) {
      console.error('[WebPush] /status error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'PUSH_STATUS_ERROR', message: 'เกิดข้อผิดพลาดขณะตรวจสอบสถานะการแจ้งเตือน' });
      }
    }
  });

  router.post('/subscribe', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateActiveActor(req, res, getEnv);
      if (!auth) return;

      const sub = req.body?.subscription as Record<string, unknown> | undefined;
      const endpoint = sub?.endpoint;
      if (!isAllowedPushEndpoint(endpoint)) {
        res.status(400).json({ error: 'INVALID_ENDPOINT', message: 'Push endpoint จากเบราว์เซอร์นี้ไม่รองรับ' });
        return;
      }

      const keys = sub?.keys && typeof sub.keys === 'object' ? (sub.keys as Record<string, unknown>) : null;
      const p256dh = typeof keys?.p256dh === 'string' ? keys.p256dh.trim() : '';
      const authKey = typeof keys?.auth === 'string' ? keys.auth.trim() : '';
      if (!p256dh || !authKey || p256dh.length > 512 || authKey.length > 256) {
        res.status(400).json({ error: 'INVALID_KEYS', message: 'ข้อมูลกุญแจเข้ารหัส Push ของอุปกรณ์ไม่ครบถ้วน' });
        return;
      }

      const deviceLabel =
        typeof req.body?.deviceLabel === 'string'
          ? stripControlChars(req.body.deviceLabel).slice(0, 80)
          : '';

      const { data: existing, error: existingError } = await auth.serviceClient
        .from('app_push_subscriptions')
        .select('profile_id')
        .eq('endpoint', endpoint)
        .maybeSingle();

      if (existingError && isMissingTableError(existingError)) {
        res.status(503).json({
          error: 'MIGRATION_REQUIRED',
          migrationRequired: true,
          migrationFile: '20261202000002_all_roles_web_push.sql',
          message: 'กรุณารัน SQL Migration 20261202000002_all_roles_web_push.sql ใน Supabase ก่อน',
        });
        return;
      }
      if (existingError) {
        res.status(500).json({ error: 'PUSH_LOOKUP_FAILED', message: 'ไม่สามารถตรวจสอบสิทธิ์อุปกรณ์ได้' });
        return;
      }
      if (existing && existing.profile_id !== auth.actor.id) {
        res.status(409).json({
          error: 'ENDPOINT_OWNED_BY_OTHER',
          message: 'เบราว์เซอร์บนเครื่องนี้ถูกผูกกับบัญชีอื่นไว้ กรุณาปิดแจ้งเตือนในบัญชีเดิมก่อน',
        });
        return;
      }

      const nowIso = new Date().toISOString();
      const { error: upsertError } = await auth.serviceClient
        .from('app_push_subscriptions')
        .upsert(
          {
            profile_id: auth.actor.id,
            school_id: auth.actor.schoolId,
            role: auth.actor.role,
            endpoint,
            p256dh,
            auth: authKey,
            device_label: deviceLabel || null,
            enabled: true,
            updated_at: nowIso,
          },
          { onConflict: 'endpoint' }
        );

      if (upsertError) {
        res.status(500).json({ error: 'PUSH_SUBSCRIBE_FAILED', message: 'บันทึกการลงทะเบียนอุปกรณ์ไม่สำเร็จ' });
        return;
      }

      // Best-effort sync for parent accounts so private child push also reaches this device.
      if (auth.actor.role === 'parent') {
        const { data: existingParentSub } = await auth.serviceClient
          .from('parent_push_subscriptions')
          .select('profile_id')
          .eq('endpoint', endpoint)
          .maybeSingle();

        if (!existingParentSub || existingParentSub.profile_id === auth.actor.id) {
          await auth.serviceClient
            .from('parent_push_subscriptions')
            .upsert(
              {
                profile_id: auth.actor.id,
                endpoint,
                p256dh,
                auth: authKey,
                updated_at: nowIso,
              },
              { onConflict: 'endpoint' }
            );
        }
        await auth.serviceClient
          .from('parent_notification_preferences')
          .upsert(
            {
              profile_id: auth.actor.id,
              push_enabled: true,
              updated_at: nowIso,
            },
            { onConflict: 'profile_id' }
          );
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('[WebPush] /subscribe error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'PUSH_SUBSCRIBE_ERROR', message: 'เกิดข้อผิดพลาดระหว่างลงทะเบียนรับแจ้งเตือน' });
      }
    }
  });

  router.post('/unsubscribe', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateActiveActor(req, res, getEnv);
      if (!auth) return;

      const removeAll = req.body?.all === true;
      const endpoint = req.body?.endpoint;

      if (!removeAll && !isAllowedPushEndpoint(endpoint)) {
        res.status(400).json({ error: 'INVALID_ENDPOINT', message: 'ระบุ endpoint ไม่ถูกต้อง' });
        return;
      }

      let query = auth.serviceClient
        .from('app_push_subscriptions')
        .delete()
        .eq('profile_id', auth.actor.id);
      if (!removeAll && typeof endpoint === 'string') {
        query = query.eq('endpoint', endpoint);
      }
      const { error } = await query;
      if (error && !isMissingTableError(error)) {
        res.status(500).json({ error: 'PUSH_UNSUBSCRIBE_FAILED', message: 'ยกเลิกการรับแจ้งเตือนไม่สำเร็จ' });
        return;
      }

      if (auth.actor.role === 'parent') {
        let parentQuery = auth.serviceClient
          .from('parent_push_subscriptions')
          .delete()
          .eq('profile_id', auth.actor.id);
        if (!removeAll && typeof endpoint === 'string') {
          parentQuery = parentQuery.eq('endpoint', endpoint);
        }
        await parentQuery;
        if (removeAll) {
          await auth.serviceClient
            .from('parent_notification_preferences')
            .upsert(
              {
                profile_id: auth.actor.id,
                push_enabled: false,
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'profile_id' }
            );
        }
      }

      res.json({ ok: true });
    } catch (err) {
      console.error('[WebPush] /unsubscribe error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'PUSH_UNSUBSCRIBE_ERROR', message: 'เกิดข้อผิดพลาดระหว่างปิดรับแจ้งเตือน' });
      }
    }
  });

  router.post('/test', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateActiveActor(req, res, getEnv);
      if (!auth) return;

      const vapid = getVapidConfig(getEnv);
      if (!vapid.configured) {
        res.status(503).json({
          error: 'VAPID_NOT_CONFIGURED',
          message: 'เซิร์ฟเวอร์ยังไม่ได้ตั้งค่า VAPID_PUBLIC_KEY และ VAPID_PRIVATE_KEY',
        });
        return;
      }
      if (!vapid.valid) {
        res.status(503).json({
          error: 'INVALID_VAPID_CONFIG',
          message: vapid.validationError || 'ค่า VAPID key บนเซิร์ฟเวอร์ไม่ถูกต้อง',
        });
        return;
      }

      const rate = await consumeDispatchRateLimit(getEnv, `test:${auth.actor.id}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ error: 'RATE_LIMITED', message: 'ทดสอบส่งถี่เกินไป กรุณารอสักครู่' });
        return;
      }

      const delaySecondsRaw = Number(req.body?.delaySeconds ?? 0);
      const delaySeconds = Number.isFinite(delaySecondsRaw)
        ? Math.min(15, Math.max(0, Math.round(delaySecondsRaw)))
        : 0;

      const message = sanitizePushMessagePayload({
        title: req.body?.title || '🔔 ทดสอบแจ้งเตือน BaanPakKru (บ้านพักครู)',
        body:
          req.body?.body ||
          (delaySeconds > 0
            ? `ข้อความนี้ส่งมาขณะปิดแอป/ล็อกหน้าจอ (${delaySeconds} วินาที) พร้อมเสียงและสั่นเตือน`
            : 'ทดสอบ Pop-up + เสียง + สั่นบนอุปกรณ์ของคุณสำเร็จ'),
        url: '/',
        category: 'system',
        priority: 'urgent',
        tag: `test-${auth.actor.id.slice(0, 8)}-${Date.now()}`,
      })!;

      const [{ data: appSubs, error: appSubErr }, { data: parentSubs }] = await Promise.all([
        auth.serviceClient
          .from('app_push_subscriptions')
          .select('id, endpoint, p256dh, auth')
          .eq('profile_id', auth.actor.id)
          .eq('enabled', true),
        auth.actor.role === 'parent'
          ? auth.serviceClient
              .from('parent_push_subscriptions')
              .select('id, endpoint, p256dh, auth')
              .eq('profile_id', auth.actor.id)
          : Promise.resolve({ data: [] as Array<{ id: string; endpoint: string; p256dh: string; auth: string }> }),
      ]);

      if (appSubErr && isMissingTableError(appSubErr)) {
        res.status(503).json({
          error: 'MIGRATION_REQUIRED',
          migrationRequired: true,
          migrationFile: '20261202000002_all_roles_web_push.sql',
          message: 'กรุณารัน SQL Migration 20261202000002_all_roles_web_push.sql ใน Supabase ก่อน',
        });
        return;
      }

      const combined: StoredPushSubscription[] = [
        ...(appSubs || []).map((s) => ({ ...s, source: 'app' as const })),
        ...(parentSubs || []).map((s) => ({ ...s, source: 'parent' as const })),
      ];

      if (combined.length === 0) {
        res.status(404).json({
          error: 'NO_SUBSCRIPTIONS',
          message: 'ยังไม่พบอุปกรณ์ที่ลงทะเบียนรับแจ้งเตือนสำหรับบัญชีนี้ กรุณากดเปิดรับแจ้งเตือนก่อน',
        });
        return;
      }

      if (delaySeconds > 0) {
        const job = serverJobQueue.enqueue({
          name: 'web-push-test',
          delayMs: delaySeconds * 1000,
          maxAttempts: 2,
          baseBackoffMs: 1500,
          handler: async () => {
            const batchResult = await deliverWebPushBatch({
              serviceClient: auth.serviceClient,
              subscriptions: combined,
              message,
              vapid,
            });
            if (batchResult.delivered === 0 && batchResult.failures > 0) {
              throw new Error(batchResult.lastErrorSummary || 'Push test delivery failed');
            }
          },
        });

        res.status(202).json({
          ok: true,
          scheduled: true,
          jobId: job.id,
          delaySeconds,
          deviceCount: combined.length,
        });
        return;
      }

      const result = await deliverWebPushBatch({
        serviceClient: auth.serviceClient,
        subscriptions: combined,
        message,
        vapid,
      });

      if (result.delivered === 0) {
        if (result.removedExpired > 0 && result.failures === 0) {
          res.status(410).json({
            error: 'SUBSCRIPTION_EXPIRED',
            message: 'โทเค็นรับแจ้งเตือนของอุปกรณ์นี้หมดอายุแล้ว กรุณากดปิดแล้วเปิด "แจ้งเตือนพื้นหลังบนมือถือ" ใหม่อีกครั้ง',
          });
          return;
        }
        if (result.failures > 0) {
          const isAuthMismatch = result.lastErrorStatus === 401 || result.lastErrorStatus === 403;
          res.status(502).json({
            error: isAuthMismatch ? 'VAPID_KEY_MISMATCH' : 'PUSH_DELIVERY_FAILED',
            statusCode: result.lastErrorStatus,
            message: isAuthMismatch
              ? `Push Service ปฏิเสธคีย์ VAPID (HTTP ${result.lastErrorStatus}) กรุณากดปิดแล้วเปิดสวิตช์แจ้งเตือนบนอุปกรณ์นี้อีกครั้ง หรือตรวจว่า VAPID_PUBLIC_KEY และ VAPID_PRIVATE_KEY เป็นคู่เดียวกัน`
              : `ส่งแจ้งเตือนทดสอบไม่สำเร็จ (${result.lastErrorSummary || 'Push service error'})`,
          });
          return;
        }
      }

      res.json({ ok: true, scheduled: false, ...result });
    } catch (err) {
      console.error('[WebPush] /test error:', err);
      if (!res.headersSent) {
        const msg = err instanceof Error ? err.message : String(err);
        res.status(500).json({
          error: 'PUSH_TEST_ERROR',
          message: `ส่งแจ้งเตือนทดสอบจากเซิร์ฟเวอร์ไม่สำเร็จ (${msg.slice(0, 140)})`,
        });
      }
    }
  });

  router.post('/dispatch', async (req: Request, res: Response) => {
    try {
      const auth = await authenticateActiveActor(req, res, getEnv);
      if (!auth) return;

      const scope = resolvePushTargetScope(auth.actor, req.body?.schoolId, {
        emergencyIncidentId: req.body?.emergencyIncidentId,
      });
      if (!scope.allowed || !scope.schoolId) {
        res.status(scope.statusCode || 403).json({ error: 'DISPATCH_FORBIDDEN', message: scope.error });
        return;
      }

      const vapid = getVapidConfig(getEnv);
      if (!vapid.configured || !vapid.valid) {
        res.json({ ok: false, configured: false, delivered: 0, failures: 0, message: vapid.validationError });
        return;
      }

      const rate = await consumeDispatchRateLimit(getEnv, `dispatch:${auth.actor.id}`);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSeconds));
        res.status(429).json({ error: 'RATE_LIMITED', message: 'ส่งแจ้งเตือนถี่เกินกำหนด กรุณารอสักครู่' });
        return;
      }

      let targetRoles = Array.isArray(req.body?.targetRoles)
        ? (req.body.targetRoles as unknown[])
            .filter((r): r is string => typeof r === 'string' && VALID_ROLES.has(r))
        : [];
      const targetUserIds = Array.isArray(req.body?.targetUserIds)
        ? (req.body.targetUserIds as unknown[])
            .filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
            .map((id) => id.trim())
            .slice(0, 200)
        : [];
      let targetStudentIds = Array.isArray(req.body?.targetStudentIds)
        ? (req.body.targetStudentIds as unknown[])
            .filter((id): id is string => typeof id === 'string' && Boolean(id.trim()))
            .map((id) => id.trim())
            .slice(0, 200)
        : [];
      let isBroadcastRequested = req.body?.isBroadcast === true;
      const excludeSelf = req.body?.excludeSelf === true;

      if (scope.requiresEmergencyVerification) {
        const { data: incidentRow, error: incidentError } = await auth.serviceClient
          .from('emergency_incidents')
          .select('id, school_id, reporter_user_id, target_student_ids, status, created_at')
          .eq('id', scope.emergencyIncidentId || '')
          .eq('school_id', scope.schoolId)
          .eq('reporter_user_id', auth.actor.id)
          .maybeSingle();

        if (incidentError || !incidentRow) {
          res.status(403).json({
            error: 'EMERGENCY_INCIDENT_NOT_FOUND',
            message: 'ไม่พบเคสแจ้งเหตุฉุกเฉินของคุณสำหรับการส่งแจ้งเตือน',
          });
          return;
        }

        const createdMs = new Date(String(incidentRow.created_at || '')).getTime();
        if (Number.isFinite(createdMs) && Date.now() - createdMs > 24 * 60 * 60 * 1000) {
          res.status(403).json({
            error: 'EMERGENCY_INCIDENT_EXPIRED',
            message: 'เคสแจ้งเหตุฉุกเฉินนี้เกินระยะเวลาการส่งแจ้งเตือนอัตโนมัติแล้ว',
          });
          return;
        }

        isBroadcastRequested = false;
        targetRoles = targetRoles.filter((r) => EMERGENCY_RECIPIENT_ROLES.has(r));
        if (targetRoles.length === 0) {
          targetRoles = ['teacher', 'admin', 'super_admin'];
        }
        const incidentStudentIds = new Set<string>(
          Array.isArray(incidentRow.target_student_ids)
            ? incidentRow.target_student_ids.map(String)
            : []
        );
        targetStudentIds = targetStudentIds.filter((id) => incidentStudentIds.has(id));
      }

      const message = sanitizePushMessagePayload(req.body);
      if (!message) {
        res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'ต้องระบุ title และ body ของแจ้งเตือน' });
        return;
      }

      const recipientProfileIds = new Set<string>();

      const directUuidIds = targetUserIds.filter((id) => isUuidValue(id));
      if (directUuidIds.length > 0) {
        const { data: directProfiles } = await auth.serviceClient
          .from('user_profiles')
          .select('id, role')
          .eq('school_id', scope.schoolId)
          .eq('status', 'active')
          .in('id', directUuidIds);
        for (const dp of directProfiles || []) {
          if ((targetRoles.length === 0 || targetRoles.includes(String(dp.role))) && isUuidValue(dp.id)) {
            recipientProfileIds.add(String(dp.id));
          }
        }
      }

      if (targetUserIds.length > 0) {
        const directEmails = targetUserIds
          .filter((id) => id.includes('@'))
          .map((id) => id.toLowerCase());
        const nonEmailIds = targetUserIds.filter((id) => !id.includes('@'));

        const teacherLookupRows: Array<{ id?: string; email?: string | null }> = [];
        if (nonEmailIds.length > 0) {
          const [{ data: byIdRows }, { data: byNumberRows }] = await Promise.all([
            auth.serviceClient
              .from('teachers')
              .select('id,email')
              .eq('school_id', scope.schoolId)
              .in('id', nonEmailIds),
            auth.serviceClient
              .from('teachers')
              .select('id,email')
              .eq('school_id', scope.schoolId)
              .in('teacher_id_number', nonEmailIds),
          ]);
          if (byIdRows) teacherLookupRows.push(...byIdRows);
          if (byNumberRows) teacherLookupRows.push(...byNumberRows);
        }

        const teacherEmails = Array.from(new Set([
          ...directEmails,
          ...teacherLookupRows
            .map((row) => String(row.email || '').trim().toLowerCase())
            .filter(Boolean),
        ]));
        if (teacherEmails.length > 0) {
          const { data: teacherProfiles } = await auth.serviceClient
            .from('user_profiles')
            .select('id,email')
            .eq('school_id', scope.schoolId)
            .eq('status', 'active');
          for (const profile of teacherProfiles || []) {
            const profileEmail = String(profile.email || '').trim().toLowerCase();
            if (teacherEmails.includes(profileEmail) && isUuidValue(profile.id)) {
              recipientProfileIds.add(String(profile.id));
            }
          }
        }
      }

      // Resolve student profiles & linked parent profiles within the target school.
      if (targetStudentIds.length > 0) {
        const [{ data: studentProfiles }, { data: parentLinks }] = await Promise.all([
          auth.serviceClient
            .from('user_profiles')
            .select('id, role')
            .eq('school_id', scope.schoolId)
            .eq('status', 'active')
            .in('student_id', targetStudentIds),
          auth.serviceClient
            .from('parent_student_links')
            .select('profile_id')
            .eq('school_id', scope.schoolId)
            .in('student_id', targetStudentIds),
        ]);

        for (const sp of studentProfiles || []) {
          if ((targetRoles.length === 0 || targetRoles.includes(String(sp.role))) && isUuidValue(sp.id)) {
            recipientProfileIds.add(String(sp.id));
          }
        }
        for (const link of parentLinks || []) {
          if ((targetRoles.length === 0 || targetRoles.includes('parent')) && isUuidValue(link.profile_id)) {
            recipientProfileIds.add(String(link.profile_id));
          }
        }
      }

      const subscriptions: StoredPushSubscription[] = [];

      const isTargetedScope = targetUserIds.length > 0 || targetStudentIds.length > 0;
      const shouldIncludeParentSubs = targetRoles.length === 0 || targetRoles.includes('parent');

      if (recipientProfileIds.size > 0) {
        if (excludeSelf) recipientProfileIds.delete(auth.actor.id);
        const ids = Array.from(recipientProfileIds);
        if (ids.length > 0) {
          let query = auth.serviceClient
            .from('app_push_subscriptions')
            .select('id, profile_id, role, endpoint, p256dh, auth')
            .eq('school_id', scope.schoolId)
            .eq('enabled', true)
            .in('profile_id', ids);
          if (targetRoles.length > 0) {
            query = query.in('role', targetRoles);
          }
          const [{ data: appSubs, error: appErr }, { data: parentSubs }] = await Promise.all([
            query,
            shouldIncludeParentSubs
              ? auth.serviceClient
                  .from('parent_push_subscriptions')
                  .select('id, endpoint, p256dh, auth')
                  .in('profile_id', ids)
              : Promise.resolve({ data: [] as Array<{ id: string; endpoint: string; p256dh: string; auth: string }> }),
          ]);
          if (appErr && isMissingTableError(appErr)) {
            res.json({ ok: false, migrationRequired: true, delivered: 0, failures: 0 });
            return;
          }
          for (const s of appSubs || []) {
            subscriptions.push({
              source: 'app',
              id: s.id,
              endpoint: s.endpoint,
              p256dh: s.p256dh,
              auth: s.auth,
            });
          }
          for (const s of parentSubs || []) {
            subscriptions.push({
              source: 'parent',
              id: s.id,
              endpoint: s.endpoint,
              p256dh: s.p256dh,
              auth: s.auth,
            });
          }
        }
      } else if (
        (!isTargetedScope && targetRoles.length > 0) ||
        isBroadcastRequested ||
        (scope.requiresEmergencyVerification && targetUserIds.length > 0 && targetRoles.length > 0)
      ) {
        const rolesToNotify = targetRoles.length > 0 ? targetRoles : Array.from(VALID_ROLES);
        let query = auth.serviceClient
          .from('app_push_subscriptions')
          .select('id, profile_id, role, endpoint, p256dh, auth')
          .eq('school_id', scope.schoolId)
          .eq('enabled', true)
          .in('role', rolesToNotify);
        if (excludeSelf) {
          query = query.neq('profile_id', auth.actor.id);
        }
        const { data: appSubs, error: appErr } = await query;
        if (appErr && isMissingTableError(appErr)) {
          res.json({ ok: false, migrationRequired: true, delivered: 0, failures: 0 });
          return;
        }
        for (const s of appSubs || []) {
          subscriptions.push({
            source: 'app',
            id: s.id,
            endpoint: s.endpoint,
            p256dh: s.p256dh,
            auth: s.auth,
          });
        }
      }

      const result = await deliverWebPushBatch({
        serviceClient: auth.serviceClient,
        subscriptions,
        message,
        vapid,
      });

      void recordNotificationDeliveryLog({
        serviceClient: auth.serviceClient,
        schoolId: scope.schoolId,
        channel: 'web_push',
        category: message.category,
        attemptedCount: subscriptions.length,
        deliveredCount: result.delivered,
        failedCount: result.failures,
        errorSummary: result.lastErrorSummary,
      });

      let emailFallback: { sent: number; failed: number; skippedReason?: string } | undefined;
      const shouldAttemptEmailFallback =
        req.body?.fallbackEmail === true ||
        (message.priority === 'urgent' && result.delivered === 0 && recipientProfileIds.size > 0);
      if (shouldAttemptEmailFallback && recipientProfileIds.size > 0) {
        const emailTargets: Array<{ email: string; name?: string }> = [];
        const profileIds = Array.from(recipientProfileIds).slice(0, 30);
        const { data: emailProfiles } = await auth.serviceClient
          .from('user_profiles')
          .select('id, email, full_name_th')
          .eq('school_id', scope.schoolId)
          .in('id', profileIds);
        for (const row of emailProfiles || []) {
          const emailVal = typeof (row as { email?: unknown }).email === 'string' ? String((row as { email?: string }).email) : '';
          if (isRealEmailAddress(emailVal)) {
            emailTargets.push({
              email: emailVal,
              name: typeof row.full_name_th === 'string' ? row.full_name_th : undefined,
            });
          }
        }
        if (emailTargets.length > 0) {
          emailFallback = await dispatchResendFallbackEmails({
            getEnv,
            recipients: emailTargets,
            subject: message.title,
            bodyText: `${message.body}\n\nเปิดแอป BaanPakKru (บ้านพักครู) เพื่อดูรายละเอียดเพิ่มเติม`,
          });
          if (emailFallback.sent > 0 || emailFallback.failed > 0) {
            void recordNotificationDeliveryLog({
              serviceClient: auth.serviceClient,
              schoolId: scope.schoolId,
              channel: 'email_fallback',
              category: message.category,
              attemptedCount: emailTargets.length,
              deliveredCount: emailFallback.sent,
              failedCount: emailFallback.failed,
            });
          }
        }
      }

      res.json({
        ok: true,
        configured: true,
        targetSubscriptions: subscriptions.length,
        ...result,
        ...(emailFallback ? { emailFallback } : {}),
      });
    } catch (err) {
      console.error('[WebPush] /dispatch error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'PUSH_DISPATCH_ERROR', message: 'เกิดข้อผิดพลาดขณะจัดส่งแจ้งเตือนพื้นหลัง' });
      }
    }
  });

  return router;
}
