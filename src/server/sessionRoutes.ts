import express, { Router, type Request, type Response } from 'express';
import { createClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { getRequestId, logStructured } from './observability.ts';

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
  return { userClient, admin };
}

export function createSessionRouter(getEnv: EnvReader) {
  const router = Router();
  router.use(express.json({ limit: '16kb' }));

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
