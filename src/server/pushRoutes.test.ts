import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import {
  createPushRouter,
  isAllowedPushEndpoint,
  resolvePushTargetScope,
  sanitizePushMessagePayload,
  sanitizePushUrl,
} from './pushRoutes.ts';

test('isAllowedPushEndpoint allows trusted push providers and rejects SSRF targets', () => {
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com/fcm/send/abc123'), true);
  assert.equal(isAllowedPushEndpoint('https://updates.push.services.mozilla.com/wpush/v2/xyz'), true);
  assert.equal(isAllowedPushEndpoint('https://push.services.mozilla.com/wpush/v1/xyz'), true);
  assert.equal(isAllowedPushEndpoint('https://web.push.apple.com/QAbCd'), true);
  assert.equal(isAllowedPushEndpoint('https://sg2p.notify.windows.com/w/?token=abc'), true);

  assert.equal(isAllowedPushEndpoint('http://fcm.googleapis.com/fcm/send/abc'), false);
  assert.equal(isAllowedPushEndpoint('https://user:pass@fcm.googleapis.com/fcm/send/abc'), false);
  assert.equal(isAllowedPushEndpoint('https://fcm.googleapis.com:8443/fcm/send/abc'), false);
  assert.equal(isAllowedPushEndpoint('https://127.0.0.1/push'), false);
  assert.equal(isAllowedPushEndpoint('https://evil.example.com/push'), false);
  assert.equal(isAllowedPushEndpoint('not-a-url'), false);
});

test('sanitizePushMessagePayload masks 13-digit national IDs and enforces safe URLs', () => {
  assert.equal(sanitizePushUrl('/attendance'), '/attendance');
  assert.equal(sanitizePushUrl('//evil.com/phish'), '/');
  assert.equal(sanitizePushUrl('https://evil.com'), '/');
  assert.equal(sanitizePushUrl('javascript:alert(1)'), '/');

  const sanitized = sanitizePushMessagePayload({
    title: 'เช็คชื่อเข้าเรียน\nสำเร็จ',
    body: 'นักเรียน 1100200300405 เข้าเรียนเวลา 07:45 น.',
    url: '//evil.example',
    category: 'attendance',
    priority: 'urgent',
  });
  assert.ok(sanitized);
  assert.equal(sanitized.title, 'เช็คชื่อเข้าเรียน สำเร็จ');
  assert.equal(sanitized.body.includes('1100200300405'), false);
  assert.equal(sanitized.body.includes('เลขประจำตัว ***'), true);
  assert.equal(sanitized.url, '/');
  assert.equal(sanitized.urgent, true);
  assert.ok(sanitized.vibrate.length >= 3);
});

test('resolvePushTargetScope enforces role and school tenant isolation', () => {
  const parentScope = resolvePushTargetScope(
    { id: 'u-parent', role: 'parent', schoolId: 'sch-1' },
    'sch-1'
  );
  assert.equal(parentScope.allowed, false);
  assert.equal(parentScope.statusCode, 403);

  const studentScope = resolvePushTargetScope(
    { id: 'u-student', role: 'student', schoolId: 'sch-1' },
    'sch-1'
  );
  assert.equal(studentScope.allowed, false);

  const crossSchoolTeacher = resolvePushTargetScope(
    { id: 'u-teacher', role: 'teacher', schoolId: 'sch-1' },
    'sch-2'
  );
  assert.equal(crossSchoolTeacher.allowed, false);
  assert.equal(crossSchoolTeacher.statusCode, 403);

  const sameSchoolTeacher = resolvePushTargetScope(
    { id: 'u-teacher', role: 'teacher', schoolId: 'sch-1' },
    'sch-1'
  );
  assert.equal(sameSchoolTeacher.allowed, true);
  assert.equal(sameSchoolTeacher.schoolId, 'sch-1');

  const superAdminScope = resolvePushTargetScope(
    { id: 'u-super', role: 'super_admin', schoolId: 'sch-1' },
    'sch-2'
  );
  assert.equal(superAdminScope.allowed, true);
  assert.equal(superAdminScope.schoolId, 'sch-2');
});

test('GET /api/push/config exposes only public VAPID key and never private key', async () => {
  const app = express();
  const envMap: Record<string, string> = {
    VAPID_PUBLIC_KEY: 'BPublicTestKey123',
    VAPID_PRIVATE_KEY: 'SuperSecretPrivateKey456',
    VAPID_SUBJECT: 'mailto:admin@school.test',
  };
  app.use('/api/push', createPushRouter((name) => envMap[name] || ''));

  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    const resp = await fetch(`http://127.0.0.1:${port}/api/push/config`);
    assert.equal(resp.status, 200);
    const body = await resp.text();
    assert.equal(body.includes('SuperSecretPrivateKey456'), false);
    const parsed = JSON.parse(body) as { configured: boolean; publicKey: string | null };
    assert.equal(parsed.configured, true);
    assert.equal(parsed.publicKey, 'BPublicTestKey123');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
