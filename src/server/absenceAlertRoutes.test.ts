import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import express from 'express';
import { createAbsenceAlertRouter } from './absenceAlertRoutes.ts';

async function withServer(getEnv: (key: string) => string, fn: (baseUrl: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  app.use('/api/attendance/absence-alerts', createAbsenceAlertRouter(getEnv));

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    await fn(`http://127.0.0.1:${address.port}/api/attendance/absence-alerts`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('absenceAlertRoutes security & configuration guards', () => {
  const protectedRoutes = [
    '/run',
    '/notify-recorded',
    '/parent-excuse',
    '/safe-checkout/run',
    '/self-checkout-notify',
    '/exam-eligibility/notify',
  ];

  it('enforces Bearer auth on all absence, safe-checkout, and exam-eligibility routes', async () => {
    await withServer(() => '', async (baseUrl) => {
      for (const path of protectedRoutes) {
        const res = await fetch(`${baseUrl}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ schoolId: 'school-1' }),
        });
        assert.equal(res.status, 401, `${path} should reject unauthenticated requests`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'AUTH_REQUIRED');
      }
    });
  });

  it('returns 503 SERVICE_ROLE_UNAVAILABLE when server Supabase credentials are not configured', async () => {
    await withServer(() => '', async (baseUrl) => {
      for (const path of protectedRoutes) {
        const res = await fetch(`${baseUrl}${path}`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer dummy-token',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ schoolId: 'school-1' }),
        });
        assert.equal(res.status, 503, `${path} should fail closed without service role`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'SERVICE_ROLE_UNAVAILABLE');
      }
    });
  });
});
