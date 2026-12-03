export type EnvReader = (name: string) => string;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  backend: 'redis' | 'memory';
}

interface MemoryWindow {
  startedAt: number;
  count: number;
}

const memoryBuckets = new Map<string, MemoryWindow>();
const MAX_MEMORY_BUCKETS = 10_000;

export function consumeMemoryRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now(),
): RateLimitResult {
  const safeLimit = Math.max(1, limit);
  const safeWindow = Math.max(1000, windowMs);
  const current = memoryBuckets.get(key);

  if (!current || now - current.startedAt >= safeWindow) {
    memoryBuckets.set(key, { startedAt: now, count: 1 });
    if (memoryBuckets.size > MAX_MEMORY_BUCKETS) {
      for (const [k, win] of memoryBuckets) {
        if (now - win.startedAt >= safeWindow) memoryBuckets.delete(k);
      }
      if (memoryBuckets.size > MAX_MEMORY_BUCKETS) {
        const firstKey = memoryBuckets.keys().next().value;
        if (firstKey) memoryBuckets.delete(firstKey);
      }
    }
    return {
      allowed: true,
      remaining: Math.max(0, safeLimit - 1),
      retryAfterSeconds: 0,
      backend: 'memory',
    };
  }

  if (current.count >= safeLimit) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((safeWindow - (now - current.startedAt)) / 1000)),
      backend: 'memory',
    };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, safeLimit - current.count),
    retryAfterSeconds: 0,
    backend: 'memory',
  };
}

export async function consumeDistributedRateLimit(
  getEnv: EnvReader,
  namespace: string,
  subject: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const safeKey = `baanpakkru:rl:${namespace}:${subject}`;
  const redisUrl = getEnv('REDIS_REST_URL');
  const redisToken = getEnv('REDIS_REST_TOKEN');

  if (!redisUrl || !redisToken) {
    return consumeMemoryRateLimit(safeKey, limit, windowMs);
  }

  const script = [
    "local count = redis.call('INCR', KEYS[1])",
    "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
    "local ttl = redis.call('PTTL', KEYS[1])",
    "if ttl < 0 then redis.call('PEXPIRE', KEYS[1], ARGV[1]); ttl = redis.call('PTTL', KEYS[1]) end",
    'return {count, ttl}',
  ].join('\n');

  try {
    const response = await fetch(`${redisUrl.replace(/\/+$/, '')}/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['EVAL', script, '1', safeKey, String(Math.max(1000, windowMs))]),
      signal: AbortSignal.timeout(3500),
    });
    const payload = (await response.json().catch(() => null)) as { result?: unknown; error?: string } | null;
    if (!response.ok || !payload || payload.error || !Array.isArray(payload.result)) {
      return consumeMemoryRateLimit(safeKey, limit, windowMs);
    }

    const count = Number(payload.result[0]);
    const ttlMs = Number(payload.result[1]);
    if (!Number.isSafeInteger(count) || count < 1 || !Number.isFinite(ttlMs) || ttlMs < 0) {
      return consumeMemoryRateLimit(safeKey, limit, windowMs);
    }

    return {
      allowed: count <= limit,
      remaining: Math.max(0, limit - count),
      retryAfterSeconds: count <= limit ? 0 : Math.max(1, Math.ceil(ttlMs / 1000)),
      backend: 'redis',
    };
  } catch {
    return consumeMemoryRateLimit(safeKey, limit, windowMs);
  }
}

export function getRateLimiterMode(getEnv: EnvReader): 'redis' | 'memory' {
  return getEnv('REDIS_REST_URL') && getEnv('REDIS_REST_TOKEN') ? 'redis' : 'memory';
}
