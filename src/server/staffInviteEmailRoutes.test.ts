import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import express from 'express';
import {
  createStaffInviteEmailRouter,
  isAuthorizedInviteActor,
  resolveInviteSiteOrigin,
  resolvePublicSiteOrigin,
} from './staffInviteEmailRoutes.ts';

function fakeReq(headers: Record<string, string>, protocol: 'http' | 'https' = 'https') {
  const normalized = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return {
    protocol,
    get(name: string) {
      return normalized[name.toLowerCase()];
    },
  };
}

describe('staff invite email route helpers', () => {
  it('authorizes active admin, super_admin, and dual-role teacher with is_school_admin while rejecting regular teachers and inactive accounts', () => {
    assert.equal(
      isAuthorizedInviteActor({
        actor: { role: 'admin', school_id: 's1', status: 'active' },
      }),
      true,
    );
    assert.equal(
      isAuthorizedInviteActor({
        actor: { role: 'super_admin', school_id: null, status: 'active' },
      }),
      true,
    );
    assert.equal(
      isAuthorizedInviteActor({
        actor: { role: 'teacher', school_id: 's1', status: 'active' },
        actorEmail: 'Kru.Admin@school.ac.th',
        adminTeachers: [{ email: ' kru.admin@school.ac.th ', is_school_admin: true }],
      }),
      true,
    );
    assert.equal(
      isAuthorizedInviteActor({
        actor: { role: 'teacher', school_id: 's1', status: 'active' },
        actorEmail: 'teacher@school.ac.th',
        adminTeachers: [{ email: 'other@school.ac.th', is_school_admin: true }],
      }),
      false,
    );
    assert.equal(
      isAuthorizedInviteActor({
        actor: { role: 'admin', school_id: 's1', status: 'pending' },
      }),
      false,
    );
  });

  it('resolves site origin from APP_SITE_URL first', () => {
    const origin = resolveInviteSiteOrigin(
      fakeReq({ host: 'internal.service.local', 'x-forwarded-host': 'school.example.com' }),
      'https://evil.example.net/steal',
      (name) => (name === 'APP_SITE_URL' ? 'https://portal.baanpakkru.app/login' : ''),
    );
    assert.equal(origin, 'https://portal.baanpakkru.app');
  });

  it('accepts matching host or localhost redirectTo and prefers public proxy origin over loopback host', () => {
    const localOrigin = resolveInviteSiteOrigin(
      fakeReq({ host: 'localhost:3000' }, 'http'),
      'http://localhost:3000/dashboard',
      () => '',
    );
    assert.equal(localOrigin, 'http://localhost:3000');

    const matchingHostOrigin = resolveInviteSiteOrigin(
      fakeReq({ 'x-forwarded-host': 'baanpakkru.run.app', 'x-forwarded-proto': 'https' }),
      'https://baanpakkru.run.app/?tab=teachers',
      () => '',
    );
    assert.equal(matchingHostOrigin, 'https://baanpakkru.run.app');

    const proxyOriginWhenHostIsLoopback = resolveInviteSiteOrigin(
      fakeReq({ host: '127.0.0.1:3000', origin: 'https://ais-dev-demo.run.app' }, 'http'),
      'https://ais-dev-demo.run.app/',
      () => '',
    );
    assert.equal(proxyOriginWhenHostIsLoopback, 'https://ais-dev-demo.run.app');

    const publicFromHeaders = resolvePublicSiteOrigin(
      fakeReq({ host: 'localhost:3000', origin: 'https://ais-dev-demo.run.app' }, 'http'),
      () => '',
    );
    assert.equal(publicFromHeaders.siteOrigin, 'https://ais-dev-demo.run.app');
    assert.equal(publicFromHeaders.source, 'origin');

    const fallbackHostOrigin = resolveInviteSiteOrigin(
      fakeReq({ 'x-forwarded-host': 'baanpakkru.run.app, proxy.local', 'x-forwarded-proto': 'https' }),
      'https://phishing.attacker.test/invite',
      () => '',
    );
    assert.equal(fallbackHostOrigin, 'https://baanpakkru.run.app');
  });

  it('enforces Bearer auth and returns 503 when server Supabase service role is unconfigured', async () => {
    const app = express();
    app.use(express.json());
    app.use('/api/staff-invitations', createStaffInviteEmailRouter(() => ''));

    const server = app.listen(0, '127.0.0.1');
    await new Promise<void>((resolve) => server.once('listening', resolve));
    try {
      const address = server.address();
      assert.ok(address && typeof address === 'object');
      const baseUrl = `http://127.0.0.1:${address.port}/api/staff-invitations/send`;

      const unauthRes = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ invitationId: '00000000-0000-0000-0000-000000000001' }),
      });
      assert.equal(unauthRes.status, 401);

      const unconfiguredRes = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer dummy-token',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ invitationId: '00000000-0000-0000-0000-000000000001' }),
      });
      assert.equal(unconfiguredRes.status, 503);
      const body = (await unconfiguredRes.json()) as { error?: string };
      assert.equal(body.error, 'INVITE_EMAIL_NOT_CONFIGURED');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
