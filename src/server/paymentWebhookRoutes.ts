import { createHmac, timingSafeEqual } from 'node:crypto';
import express, { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { consumeDistributedRateLimit, type EnvReader } from './rateLimiter.ts';
import { getRequestId, logStructured } from './observability.ts';

export interface VerifiedPaymentWebhookPayload {
  eventId: string;
  orderId: string;
  schoolId: string;
  packageLevelId?: string;
  amountThb?: number;
  provider: string;
  paidAt: string;
}

export function verifyPaymentWebhookSignature(params: {
  rawBody: Buffer | string;
  signatureHeader: string;
  secret: string;
}): boolean {
  const secret = params.secret.trim();
  const sig = params.signatureHeader.trim().replace(/^sha256=/i, '');
  if (!secret || !sig || !/^[a-f0-9]{64}$/i.test(sig)) return false;

  const expected = createHmac('sha256', secret).update(params.rawBody).digest('hex');
  const a = Buffer.from(sig.toLowerCase(), 'utf8');
  const b = Buffer.from(expected.toLowerCase(), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parsePaymentWebhookPayload(raw: unknown): VerifiedPaymentWebhookPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const eventId = typeof input.eventId === 'string' ? input.eventId.trim().slice(0, 120) : '';
  const orderId = typeof input.orderId === 'string' ? input.orderId.trim().slice(0, 120) : '';
  const schoolId = typeof input.schoolId === 'string' ? input.schoolId.trim().slice(0, 120) : '';
  const provider = typeof input.provider === 'string' && input.provider.trim()
    ? input.provider.trim().slice(0, 40)
    : 'promptpay_gateway';
  const paidAt = typeof input.paidAt === 'string' && !Number.isNaN(Date.parse(input.paidAt))
    ? input.paidAt
    : new Date().toISOString();
  const amountThb = typeof input.amountThb === 'number' && Number.isFinite(input.amountThb)
    ? input.amountThb
    : undefined;
  const packageLevelId = typeof input.packageLevelId === 'string' ? input.packageLevelId.trim().slice(0, 60) : undefined;

  if (!eventId || !orderId || !schoolId) return null;
  return { eventId, orderId, schoolId, packageLevelId, amountThb, provider, paidAt };
}

function getSupabaseClients(getEnv: EnvReader, token?: string): {
  admin: SupabaseClient;
  userClient: SupabaseClient | null;
} | null {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  if (!url || !serviceKey) return null;

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userClient =
    token && anonKey
      ? createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
      : null;
  return { admin, userClient };
}

export function paymentWebhookRawParser() {
  return express.raw({ type: 'application/json', limit: '64kb' });
}

export function createPaymentWebhookRouter(getEnv: EnvReader) {
  const router = Router();

  router.post('/webhook', async (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const rl = await consumeDistributedRateLimit(getEnv, 'payment-webhook', clientIp, 60, 60 * 1000);
    if (!rl.allowed) {
      return res.status(429).json({ error: 'RATE_LIMITED' });
    }

    const secret = getEnv('PAYMENT_WEBHOOK_SECRET');
    if (!secret) {
      return res.status(503).json({
        error: 'PAYMENT_WEBHOOK_NOT_CONFIGURED',
        message: 'PAYMENT_WEBHOOK_SECRET is not configured on the server.',
      });
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}), 'utf8');
    const signatureHeader = req.get('x-payment-signature') || req.get('x-signature') || '';
    if (!verifyPaymentWebhookSignature({ rawBody, signatureHeader, secret })) {
      logStructured('warn', 'payment_webhook_invalid_signature', { requestId, path: req.path });
      return res.status(401).json({ error: 'INVALID_SIGNATURE' });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'INVALID_JSON' });
    }

    const payload = parsePaymentWebhookPayload(parsedJson);
    if (!payload) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'eventId, orderId, and schoolId are required.' });
    }

    const clients = getSupabaseClients(getEnv);
    if (!clients) {
      return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });
    }

    try {
      const { data: existingEvent } = await clients.admin
        .from('payment_webhook_events')
        .select('id, status')
        .eq('event_id', payload.eventId)
        .maybeSingle();

      if (existingEvent) {
        return res.json({ ok: true, idempotent: true, status: existingEvent.status || 'processed' });
      }

      const { data: orderRow, error: orderErr } = await clients.admin
        .from('school_package_orders')
        .select('id, school_id, package_level_id, amount_thb, status')
        .eq('id', payload.orderId)
        .eq('school_id', payload.schoolId)
        .maybeSingle();

      if (orderErr) {
        return res.status(500).json({ error: 'ORDER_LOOKUP_FAILED', message: orderErr.message });
      }
      if (!orderRow) {
        return res.status(404).json({ error: 'ORDER_NOT_FOUND' });
      }

      if (
        typeof payload.amountThb === 'number' &&
        typeof orderRow.amount_thb === 'number' &&
        Math.abs(payload.amountThb - Number(orderRow.amount_thb)) > 0.01
      ) {
        logStructured('warn', 'payment_webhook_amount_mismatch', {
          requestId,
          meta: { orderId: payload.orderId, expected: orderRow.amount_thb, received: payload.amountThb },
        });
        return res.status(422).json({ error: 'AMOUNT_MISMATCH' });
      }

      await clients.admin.from('payment_webhook_events').insert({
        event_id: payload.eventId,
        order_id: payload.orderId,
        school_id: payload.schoolId,
        provider: payload.provider,
        amount_thb: payload.amountThb ?? orderRow.amount_thb ?? null,
        status: 'processed',
      });

      if (orderRow.status !== 'approved' && orderRow.status !== 'paid') {
        await clients.admin
          .from('school_package_orders')
          .update({
            status: 'approved',
            reviewed_at: payload.paidAt,
            notes: `Auto-verified via ${payload.provider} (${payload.eventId})`,
          })
          .eq('id', payload.orderId)
          .eq('school_id', payload.schoolId);
      }

      logStructured('info', 'payment_webhook_processed', {
        requestId,
        meta: { orderId: payload.orderId, schoolId: payload.schoolId, provider: payload.provider },
      });
      return res.json({ ok: true, idempotent: false, status: 'approved', orderId: payload.orderId });
    } catch (err) {
      logStructured('error', 'payment_webhook_error', {
        requestId,
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({ error: 'WEBHOOK_PROCESSING_FAILED' });
    }
  });

  router.get('/status/:orderId', express.json({ limit: '8kb' }), async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getSupabaseClients(getEnv, token);
    if (!clients || !clients.userClient) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    const { data: profile } = await clients.admin
      .from('user_profiles')
      .select('role, school_id, status')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (!profile || profile.status !== 'active' || !['admin', 'super_admin'].includes(String(profile.role))) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const orderId = String(req.params.orderId || '').trim();
    if (!orderId) return res.status(400).json({ error: 'INVALID_ORDER_ID' });

    let query = clients.admin
      .from('school_package_orders')
      .select('id, school_id, package_level_id, amount_thb, status, payment_method, created_at, reviewed_at')
      .eq('id', orderId);
    if (profile.role !== 'super_admin' && profile.school_id) {
      query = query.eq('school_id', profile.school_id);
    }
    const { data: order, error } = await query.maybeSingle();
    if (error) return res.status(500).json({ error: 'LOOKUP_FAILED' });
    if (!order) return res.status(404).json({ error: 'ORDER_NOT_FOUND' });

    return res.json({ ok: true, order });
  });

  return router;
}
