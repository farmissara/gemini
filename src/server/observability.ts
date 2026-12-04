import { randomUUID } from 'node:crypto';
import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { consumeDistributedRateLimit, type EnvReader } from './rateLimiter.ts';

export type LogLevel = 'info' | 'warn' | 'error';

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  service: string;
  event: string;
  requestId?: string;
  method?: string;
  path?: string;
  statusCode?: number;
  durationMs?: number;
  message?: string;
  meta?: Record<string, unknown>;
}

const MAX_RECENT_ERRORS = 100;
const recentErrors: StructuredLogEntry[] = [];
const REQUEST_ID_HEADER = 'x-request-id';

const SENSITIVE_KEY_PATTERN = /(password|secret|token|authorization|api[-_]?key|private[-_]?key|cookie|credential)/i;

export function redactSensitiveText(input: string): string {
  return input
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer [REDACTED]')
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_GOOGLE_KEY]')
    .replace(/sk-[0-9A-Za-z\-_]{16,}/g, '[REDACTED_API_KEY]')
    .replace(/\b\d{13}\b/g, '[REDACTED_NID]');
}

export function sanitizeLogMeta(value: unknown, depth = 0): unknown {
  if (depth > 4) return '[TRUNCATED]';
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') return redactSensitiveText(value).slice(0, 600);
  if (typeof value === 'number' || typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => sanitizeLogMeta(item, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 30)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = sanitizeLogMeta(v, depth + 1);
      }
    }
    return out;
  }
  return String(value).slice(0, 200);
}

export function isAllowedTelemetryWebhookUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function logStructured(
  level: LogLevel,
  event: string,
  details?: Omit<StructuredLogEntry, 'timestamp' | 'level' | 'service' | 'event'>,
): StructuredLogEntry {
  const entry: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    service: 'baanpakkru-web',
    event,
    ...(details?.requestId ? { requestId: details.requestId } : {}),
    ...(details?.method ? { method: details.method } : {}),
    ...(details?.path ? { path: details.path } : {}),
    ...(typeof details?.statusCode === 'number' ? { statusCode: details.statusCode } : {}),
    ...(typeof details?.durationMs === 'number' ? { durationMs: details.durationMs } : {}),
    ...(details?.message ? { message: redactSensitiveText(details.message).slice(0, 800) } : {}),
    ...(details?.meta ? { meta: sanitizeLogMeta(details.meta) as Record<string, unknown> } : {}),
  };

  if (level === 'error') {
    recentErrors.unshift(entry);
    if (recentErrors.length > MAX_RECENT_ERRORS) {
      recentErrors.length = MAX_RECENT_ERRORS;
    }
  }

  const serialized = JSON.stringify(entry);
  if (level === 'error') {
    console.error(serialized);
  } else if (level === 'warn') {
    console.warn(serialized);
  } else {
    console.log(serialized);
  }
  return entry;
}

export function getRecentErrorSummary(): {
  recentErrorCount: number;
  lastErrorAt: string | null;
} {
  return {
    recentErrorCount: recentErrors.length,
    lastErrorAt: recentErrors[0]?.timestamp ?? null,
  };
}

export function getRequestId(req: Request): string {
  const existing = (req as Request & { requestId?: string }).requestId;
  if (existing) return existing;
  const incoming = req.get(REQUEST_ID_HEADER);
  const clean =
    typeof incoming === 'string' && /^[a-zA-Z0-9._-]{8,64}$/.test(incoming.trim())
      ? incoming.trim()
      : randomUUID();
  (req as Request & { requestId?: string }).requestId = clean;
  return clean;
}

export function requestTracingMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = getRequestId(req);
  res.setHeader(REQUEST_ID_HEADER, requestId);

  if (!req.path.startsWith('/api')) {
    next();
    return;
  }

  const startedAt = performance.now();
  res.on('finish', () => {
    const durationMs = Math.round((performance.now() - startedAt) * 10) / 10;
    const statusCode = res.statusCode;
    const isExpectedReadiness503 = req.path === '/api/ready' && statusCode === 503;
    const level: LogLevel =
      isExpectedReadiness503 ? 'warn' : statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info';
    if (req.path === '/api/health' && statusCode < 400) return;
    logStructured(level, 'api_request', {
      requestId,
      method: req.method,
      path: req.path,
      statusCode,
      durationMs,
    });
  });

  next();
}

export function createSecurityHeadersMiddleware(options?: { isProd?: boolean }) {
  const isProd = Boolean(options?.isProd);
  const scriptSrc = isProd
    ? "script-src 'self' 'unsafe-inline' https://apis.google.com https://accounts.google.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://apis.google.com https://accounts.google.com";
  const connectSrc = isProd
    ? "connect-src 'self' https: wss:"
    : "connect-src 'self' https: wss: ws:";
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    scriptSrc,
    connectSrc,
    "media-src 'self' data: blob:",
    "worker-src 'self' blob:",
  ].join('; ');

  return (req: Request, res: Response, next: NextFunction): void => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self), payment=()');
    res.setHeader('Content-Security-Policy', csp);
    if (isProd && (req.secure || req.get('x-forwarded-proto') === 'https')) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  };
}

async function forwardErrorToExternalSink(getEnv: EnvReader, entry: StructuredLogEntry): Promise<void> {
  const webhookUrl = getEnv('OBSERVABILITY_WEBHOOK_URL');
  if (webhookUrl && isAllowedTelemetryWebhookUrl(webhookUrl)) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
        signal: AbortSignal.timeout(3000),
      });
    } catch {
      // Never cascade telemetry sink failures back to app handlers
    }
  }

  const sentryDsn = getEnv('SENTRY_DSN');
  if (sentryDsn) {
    try {
      const parsed = new URL(sentryDsn);
      if (parsed.protocol === 'https:' && parsed.username && parsed.pathname.length > 1) {
        const projectId = parsed.pathname.replace(/^\/+/, '');
        const storeUrl = `https://${parsed.host}/api/${encodeURIComponent(projectId)}/store/`;
        if (isAllowedTelemetryWebhookUrl(storeUrl)) {
          await fetch(storeUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Sentry-Auth': `Sentry sentry_version=7, sentry_key=${parsed.username}, sentry_client=baanpakkru/1.0`,
            },
            body: JSON.stringify({
              event_id: randomUUID().replace(/-/g, ''),
              timestamp: entry.timestamp,
              platform: 'javascript',
              level: entry.level,
              message: entry.message || entry.event,
              extra: entry.meta || {},
              tags: {
                service: entry.service,
                event: entry.event,
                request_id: entry.requestId || 'unknown',
              },
            }),
            signal: AbortSignal.timeout(3000),
          });
        }
      }
    } catch {
      // Ignore malformed Sentry DSN or upstream timeout
    }
  }
}

export function createTelemetryRouter(getEnv: EnvReader) {
  const router = Router();
  router.use(express.json({ limit: '16kb' }));

  router.post('/client-error', async (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const rl = await consumeDistributedRateLimit(getEnv, 'client-telemetry', clientIp, 30, 5 * 60 * 1000);
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSeconds));
      return res.status(429).json({ error: 'RATE_LIMITED' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    if (!message) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'Error message is required.' });
    }

    const entry = logStructured('error', 'client_runtime_error', {
      requestId,
      message,
      meta: {
        kind: typeof body.kind === 'string' ? body.kind.slice(0, 40) : 'error',
        viewName: typeof body.viewName === 'string' ? body.viewName.slice(0, 80) : undefined,
        route: typeof body.route === 'string' ? body.route.slice(0, 160) : undefined,
        stack: typeof body.stack === 'string' ? body.stack.slice(0, 800) : undefined,
        userAgent: (req.get('user-agent') || '').slice(0, 160),
      },
    });

    void forwardErrorToExternalSink(getEnv, entry);
    return res.status(202).json({ ok: true, requestId });
  });

  return router;
}
