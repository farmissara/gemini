import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import type http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import express from 'express';
import {
  consumeDistributedRateLimit,
  consumeMemoryRateLimit,
  getRateLimiterMode,
} from './rateLimiter.ts';
import {
  createSecurityHeadersMiddleware,
  createTelemetryRouter,
  isAllowedTelemetryWebhookUrl,
  redactSensitiveText,
  requestTracingMiddleware,
  sanitizeLogMeta,
} from './observability.ts';
import { acquireSchedulerLock, getSchedulerInstanceId } from './schedulerLock.ts';
import { ServerJobQueue } from './jobQueue.ts';
import {
  createPaymentWebhookRouter,
  parsePaymentWebhookPayload,
  paymentWebhookRawParser,
  verifyPaymentWebhookSignature,
} from './paymentWebhookRoutes.ts';
import { createSessionRouter } from './sessionRoutes.ts';

async function withServer(
  setup: (app: express.Express) => void,
  fn: (baseUrl: string) => Promise<void>,
) {
  const app = express();
  app.use(requestTracingMiddleware);
  setup(app);
  const server = await new Promise<http.Server>((resolve) => {
    const srv = app.listen(0, '127.0.0.1', () => resolve(srv));
  });
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

test('rateLimiter enforces per-key window limits and reports backend mode', async () => {
  const uniqueKey = `test-limit-${Date.now()}`;
  const r1 = consumeMemoryRateLimit(uniqueKey, 2, 10_000, 1000);
  const r2 = consumeMemoryRateLimit(uniqueKey, 2, 10_000, 2000);
  const r3 = consumeMemoryRateLimit(uniqueKey, 2, 10_000, 3000);
  const r4 = consumeMemoryRateLimit(uniqueKey, 2, 10_000, 12_000);

  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);
  assert.equal(r3.allowed, false);
  assert.ok(r3.retryAfterSeconds >= 1);
  assert.equal(r4.allowed, true);

  const emptyEnv = () => '';
  assert.equal(getRateLimiterMode(emptyEnv), 'memory');
  const distRes = await consumeDistributedRateLimit(emptyEnv, 'suite', uniqueKey, 2, 10_000);
  assert.equal(distRes.backend, 'memory');
  assert.equal(distRes.allowed, true);
});

test('observability redacts secrets and blocks SSRF webhook targets', async () => {
  const scrubbed = redactSensitiveText('Authorization Bearer abc.def.ghi token and NID 1100200300405');
  assert.equal(scrubbed.includes('abc.def.ghi'), false);
  assert.equal(scrubbed.includes('1100200300405'), false);
  assert.equal(scrubbed.includes('[REDACTED]'), true);
  assert.equal(scrubbed.includes('[REDACTED_NID]'), true);

  const meta = sanitizeLogMeta({
    apiKey: 'secret-value',
    nested: { password: '123', okField: 'Bearer xyz123' },
  }) as Record<string, unknown>;
  assert.equal(meta.apiKey, '[REDACTED]');
  assert.equal((meta.nested as Record<string, unknown>).password, '[REDACTED]');

  assert.equal(isAllowedTelemetryWebhookUrl('https://hooks.example.com/events'), true);
  assert.equal(isAllowedTelemetryWebhookUrl('http://hooks.example.com/events'), false);
  assert.equal(isAllowedTelemetryWebhookUrl('https://127.0.0.1/events'), false);
  assert.equal(isAllowedTelemetryWebhookUrl('https://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedTelemetryWebhookUrl('https://10.0.0.1/internal'), false);

  await withServer(
    (app) => {
      app.use('/api/telemetry', createTelemetryRouter(() => ''));
    },
    async (baseUrl) => {
      const badResp = await fetch(`${baseUrl}/api/telemetry/client-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'runtime', message: '' }),
      });
      assert.equal(badResp.status, 400);
      assert.ok(badResp.headers.get('x-request-id'));

      const okResp = await fetch(`${baseUrl}/api/telemetry/client-error`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'boundary', viewName: 'StudentsView', message: 'Test crash' }),
      });
      assert.equal(okResp.status, 202);
      const data = (await okResp.json()) as { ok: boolean; requestId: string };
      assert.equal(data.ok, true);
      assert.ok(data.requestId);
    },
  );
});

test('schedulerLock acquires lease cleanly and returns instance id', async () => {
  assert.ok(getSchedulerInstanceId().startsWith('node-'));
  const lease = await acquireSchedulerLock(() => '', `test-lock-${Date.now()}`, 10_000);
  assert.equal(lease.acquired, true);
  assert.equal(lease.backend, 'local');
  await lease.release();
});

test('ServerJobQueue retries transient failures and moves exhausted jobs to dead letter', async () => {
  const queue = new ServerJobQueue();
  let flakyRuns = 0;

  queue.enqueue({
    name: 'transient-ok',
    delayMs: 10,
    maxAttempts: 3,
    baseBackoffMs: 250,
    handler: async () => {
      flakyRuns += 1;
      if (flakyRuns === 1) throw new Error('temporary network blip');
    },
  });

  queue.enqueue({
    name: 'always-fails',
    delayMs: 10,
    maxAttempts: 2,
    baseBackoffMs: 250,
    handler: async () => {
      throw new Error('permanent failure');
    },
  });

  await new Promise((resolve) => setTimeout(resolve, 450));
  const stats = queue.getStats();
  assert.equal(flakyRuns, 2);
  assert.equal(stats.pendingCount, 0);
  assert.equal(stats.deadLetterCount, 1);
  assert.equal(stats.recentDeadLetters[0]?.name, 'always-fails');
  assert.equal(stats.recentDeadLetters[0]?.status, 'dead_letter');
  queue.shutdown();

  const snapshotFile = path.join(os.tmpdir(), `job-queue-test-${Date.now()}.json`);
  try {
    const persistentQueue = new ServerJobQueue({ snapshotPath: snapshotFile });
    persistentQueue.enqueue({
      name: 'persisted-fail',
      delayMs: 5,
      maxAttempts: 1,
      handler: async () => {
        throw new Error('persisted error');
      },
    });
    await new Promise((resolve) => setTimeout(resolve, 60));
    persistentQueue.shutdown();

    const restoredQueue = new ServerJobQueue({ snapshotPath: snapshotFile });
    const restoredStats = restoredQueue.getStats();
    assert.equal(restoredStats.snapshotEnabled, true);
    assert.equal(restoredStats.deadLetterCount, 1);
    assert.equal(restoredStats.recentDeadLetters[0]?.name, 'persisted-fail');
    restoredQueue.shutdown();
  } finally {
    fs.rmSync(snapshotFile, { force: true });
  }
});

test('createSecurityHeadersMiddleware sets hardened headers and production HSTS without blocking iframes', async () => {
  await withServer(
    (app) => {
      app.disable('x-powered-by');
      app.use(createSecurityHeadersMiddleware({ isProd: true }));
      app.get('/api/ping', (_req, res) => res.json({ ok: true }));
    },
    async (baseUrl) => {
      const resp = await fetch(`${baseUrl}/api/ping`, {
        headers: { 'x-forwarded-proto': 'https' },
      });
      assert.equal(resp.status, 200);
      assert.equal(resp.headers.get('x-content-type-options'), 'nosniff');
      assert.equal(resp.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
      assert.ok(resp.headers.get('permissions-policy')?.includes('camera=(self)'));
      assert.ok(resp.headers.get('content-security-policy')?.includes("default-src 'self'"));
      assert.ok(resp.headers.get('strict-transport-security')?.includes('max-age=31536000'));
      assert.equal(resp.headers.get('x-frame-options'), null);
      assert.equal(resp.headers.get('x-powered-by'), null);
    },
  );
});

test('paymentWebhookRoutes validates HMAC-SHA256 signatures and rejects unauthorized calls', async () => {
  const secret = 'super-secret-webhook-signing-key';
  const rawBody = Buffer.from(
    JSON.stringify({
      eventId: 'evt-1',
      orderId: 'ord-1',
      schoolId: 'sch-1',
      amountThb: 4900,
    }),
    'utf8',
  );
  const validHex = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  assert.equal(
    verifyPaymentWebhookSignature({ rawBody, signatureHeader: validHex, secret }),
    true,
  );
  assert.equal(
    verifyPaymentWebhookSignature({ rawBody, signatureHeader: `sha256=${validHex}`, secret }),
    true,
  );
  assert.equal(
    verifyPaymentWebhookSignature({
      rawBody: Buffer.from('{"tampered":true}', 'utf8'),
      signatureHeader: validHex,
      secret,
    }),
    false,
  );

  const parsed = parsePaymentWebhookPayload(JSON.parse(rawBody.toString('utf8')));
  assert.equal(parsed?.orderId, 'ord-1');
  assert.equal(parsePaymentWebhookPayload({ eventId: 'only-one-field' }), null);

  await withServer(
    (app) => {
      app.use('/api/payments', paymentWebhookRawParser(), createPaymentWebhookRouter(() => ''));
    },
    async (baseUrl) => {
      const noSecretResp = await fetch(`${baseUrl}/api/payments/webhook`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: rawBody,
      });
      assert.equal(noSecretResp.status, 503);

      const statusResp = await fetch(`${baseUrl}/api/payments/status/ord-1`);
      assert.equal(statusResp.status, 401);
    },
  );

  await withServer(
    (app) => {
      app.use(
        '/api/payments',
        paymentWebhookRawParser(),
        createPaymentWebhookRouter((k) => (k === 'PAYMENT_WEBHOOK_SECRET' ? secret : '')),
      );
    },
    async (baseUrl) => {
      const badSigResp = await fetch(`${baseUrl}/api/payments/webhook`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-payment-signature': '0'.repeat(64),
        },
        body: rawBody,
      });
      assert.equal(badSigResp.status, 401);
    },
  );
});

test('sessionRoutes rejects unauthenticated requests for sessions and global revoke', async () => {
  await withServer(
    (app) => {
      app.use('/api/auth', createSessionRouter(() => ''));
    },
    async (baseUrl) => {
      const listResp = await fetch(`${baseUrl}/api/auth/sessions`);
      assert.equal(listResp.status, 401);

      const revokeResp = await fetch(`${baseUrl}/api/auth/revoke-all`, { method: 'POST' });
      assert.equal(revokeResp.status, 401);
    },
  );
});
