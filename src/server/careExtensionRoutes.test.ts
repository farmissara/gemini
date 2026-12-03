import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import express from 'express';
import {
  createCareExtensionRouter,
  generatePickupPassCode,
  parsePickupPassScanInput,
} from './careExtensionRoutes.ts';

async function withServer(getEnv: (key: string) => string, fn: (baseUrl: string) => Promise<void>) {
  const app = express();
  app.use(express.json());
  app.use('/api/school-care', createCareExtensionRouter(getEnv));

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve) => server.once('listening', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    await fn(`http://127.0.0.1:${address.port}/api/school-care`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('careExtensionRoutes helpers & security guards', () => {
  it('generates unambiguous 6-char pickup pass codes and parses both QR payloads and raw OTP codes', () => {
    const code = generatePickupPassCode();
    assert.equal(code.length, 6);
    assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);

    const qrParsed = parsePickupPassScanInput('EDUVERSE:PICKUP:pass-123:abC234');
    assert.equal(qrParsed.passId, 'pass-123');
    assert.equal(qrParsed.passCode, 'ABC234');

    const otpParsed = parsePickupPassScanInput('  xy79k2 ');
    assert.equal(otpParsed.passId, undefined);
    assert.equal(otpParsed.passCode, 'XY79K2');
  });

  const getEndpoints = ['/pickup-passes?schoolId=school-1', '/remediations?schoolId=school-1'];
  const postEndpoints = [
    '/pickup-passes',
    '/pickup-passes/verify',
    '/pickup-passes/cancel',
    '/remediations',
    '/academic-risk/notify',
    '/homeroom-digest/run',
  ];

  it('rejects unauthenticated requests with 401 AUTH_REQUIRED across all endpoints', async () => {
    await withServer(() => '', async (baseUrl) => {
      for (const path of getEndpoints) {
        const res = await fetch(`${baseUrl}${path}`);
        assert.equal(res.status, 401, `GET ${path} should require Bearer auth`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'AUTH_REQUIRED');
      }
      for (const path of postEndpoints) {
        const res = await fetch(`${baseUrl}${path}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ schoolId: 'school-1' }),
        });
        assert.equal(res.status, 401, `POST ${path} should require Bearer auth`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'AUTH_REQUIRED');
      }
    });
  });

  it('fails closed with 503 SERVICE_ROLE_UNAVAILABLE when Supabase service credentials are not configured', async () => {
    await withServer(() => '', async (baseUrl) => {
      for (const path of getEndpoints) {
        const res = await fetch(`${baseUrl}${path}`, {
          headers: { Authorization: 'Bearer dummy-token' },
        });
        assert.equal(res.status, 503, `GET ${path} should fail closed without service role`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'SERVICE_ROLE_UNAVAILABLE');
      }
      for (const path of postEndpoints) {
        const res = await fetch(`${baseUrl}${path}`, {
          method: 'POST',
          headers: {
            Authorization: 'Bearer dummy-token',
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ schoolId: 'school-1' }),
        });
        assert.equal(res.status, 503, `POST ${path} should fail closed without service role`);
        const body = (await res.json()) as { error?: string };
        assert.equal(body.error, 'SERVICE_ROLE_UNAVAILABLE');
      }
    });
  });
});
