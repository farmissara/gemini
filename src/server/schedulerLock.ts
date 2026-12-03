import { randomUUID } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import type { EnvReader } from './rateLimiter.ts';
import { logStructured } from './observability.ts';

const INSTANCE_OWNER_ID = `node-${process.pid}-${randomUUID().slice(0, 8)}`;
const localFallbackLocks = new Map<string, { owner: string; expiresAt: number }>();

export interface SchedulerLockLease {
  acquired: boolean;
  backend: 'redis' | 'supabase' | 'local';
  release: () => Promise<void>;
}

export async function acquireSchedulerLock(
  getEnv: EnvReader,
  lockName: string,
  ttlMs: number = 120_000,
): Promise<SchedulerLockLease> {
  const safeName = lockName.replace(/[^a-zA-Z0-9_.:-]/g, '_').slice(0, 80);
  const safeTtlMs = Math.max(5_000, Math.min(3_600_000, ttlMs));
  const redisUrl = getEnv('REDIS_REST_URL');
  const redisToken = getEnv('REDIS_REST_TOKEN');

  if (redisUrl && redisToken) {
    const redisKey = `baanpakkru:lock:${safeName}`;
    try {
      const response = await fetch(`${redisUrl.replace(/\/+$/, '')}/`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(['SET', redisKey, INSTANCE_OWNER_ID, 'PX', String(safeTtlMs), 'NX']),
        signal: AbortSignal.timeout(3500),
      });
      const payload = (await response.json().catch(() => null)) as { result?: unknown } | null;
      const acquired = response.ok && payload?.result === 'OK';
      return {
        acquired,
        backend: 'redis',
        release: async () => {
          if (!acquired) return;
          const releaseScript =
            "if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end";
          await fetch(`${redisUrl.replace(/\/+$/, '')}/`, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${redisToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(['EVAL', releaseScript, '1', redisKey, INSTANCE_OWNER_ID]),
            signal: AbortSignal.timeout(3000),
          }).catch(() => undefined);
        },
      };
    } catch (err) {
      logStructured('warn', 'scheduler_lock_redis_fallback', {
        message: err instanceof Error ? err.message : String(err),
        meta: { lockName: safeName },
      });
    }
  }

  const supabaseUrl = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  if (supabaseUrl && serviceKey) {
    try {
      const admin = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await admin.rpc('claim_scheduler_lock', {
        p_lock_name: safeName,
        p_owner_id: INSTANCE_OWNER_ID,
        p_ttl_seconds: Math.ceil(safeTtlMs / 1000),
      });
      if (!error && typeof data === 'boolean') {
        return {
          acquired: data,
          backend: 'supabase',
          release: async () => {
            if (!data) return;
            await admin
              .rpc('release_scheduler_lock', {
                p_lock_name: safeName,
                p_owner_id: INSTANCE_OWNER_ID,
              })
              .then(() => undefined, () => undefined);
          },
        };
      }
    } catch {
      // Fall through to local lock if migration 20261203000001 has not been applied yet
    }
  }

  const now = Date.now();
  const current = localFallbackLocks.get(safeName);
  if (current && current.expiresAt > now && current.owner !== INSTANCE_OWNER_ID) {
    return {
      acquired: false,
      backend: 'local',
      release: async () => undefined,
    };
  }
  localFallbackLocks.set(safeName, { owner: INSTANCE_OWNER_ID, expiresAt: now + safeTtlMs });
  return {
    acquired: true,
    backend: 'local',
    release: async () => {
      const active = localFallbackLocks.get(safeName);
      if (active?.owner === INSTANCE_OWNER_ID) {
        localFallbackLocks.delete(safeName);
      }
    },
  };
}

export function getSchedulerInstanceId(): string {
  return INSTANCE_OWNER_ID;
}
