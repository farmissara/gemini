import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import express from 'express';
import type * as WebPushModule from 'web-push';
import {
  createPushRouter,
  getVapidConfig,
  isAllowedPushEndpoint,
  isUuidValue,
  normalizeBase64UrlKey,
  normalizeVapidSubject,
  resolvePushTargetScope,
  sanitizePushMessagePayload,
  sanitizePushUrl,
} from './pushRoutes.ts';

const require = createRequire(import.meta.url);
const webpush = require('web-push') as typeof WebPushModule;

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

  const studentEmergencyScope = resolvePushTargetScope(
    { id: 'u-student', role: 'student', schoolId: 'sch-1' },
    'sch-1',
    { emergencyIncidentId: 'sos-123' }
  );
  assert.equal(studentEmergencyScope.allowed, true);
  assert.equal(studentEmergencyScope.requiresEmergencyVerification, true);
  assert.equal(studentEmergencyScope.emergencyIncidentId, 'sos-123');

  const crossSchoolStudentEmergency = resolvePushTargetScope(
    { id: 'u-student', role: 'student', schoolId: 'sch-1' },
    'sch-2',
    { emergencyIncidentId: 'sos-123' }
  );
  assert.equal(crossSchoolStudentEmergency.allowed, false);
  assert.equal(crossSchoolStudentEmergency.statusCode, 403);

  assert.equal(isUuidValue('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isUuidValue('tch-record-101'), false);
  assert.equal(isUuidValue('aree@test.ac.th'), false);
});

test('normalizeVapidSubject and normalizeBase64UrlKey handle bare emails, quotes, and padding', () => {
  assert.equal(normalizeVapidSubject('chacol.ya02@gmail.com'), 'mailto:chacol.ya02@gmail.com');
  assert.equal(normalizeVapidSubject('"mailto: admin@school.ac.th"'), 'mailto:admin@school.ac.th');
  assert.equal(normalizeVapidSubject('https://baanpakkru.app'), 'https://baanpakkru.app');
  assert.equal(normalizeVapidSubject('not-valid-subject'), 'mailto:notifications@baanpakkru.app');

  assert.equal(normalizeBase64UrlKey(' "Abc+Def/Ghi=" \n'), 'Abc-Def_Ghi');
});

test('getVapidConfig validates real VAPID keys and works with web-push@4.0.0 generateRequestDetails', () => {
  const keys = webpush.generateVAPIDKeys();
  const deviceCurve = crypto.createECDH('prime256v1');
  deviceCurve.generateKeys();
  const p256dh = deviceCurve.getPublicKey().toString('base64url');
  const authSecret = crypto.randomBytes(16).toString('base64url');

  const envMap: Record<string, string> = {
    VAPID_PUBLIC_KEY: `"${keys.publicKey}="`,
    VAPID_PRIVATE_KEY: ` ${keys.privateKey} `,
    VAPID_SUBJECT: 'admin@school.test',
  };
  const vapid = getVapidConfig((name) => envMap[name] || '');
  assert.equal(vapid.configured, true);
  assert.equal(vapid.valid, true);
  assert.equal(vapid.subject, 'mailto:admin@school.test');
  assert.equal(vapid.publicKey, keys.publicKey);
  assert.equal(vapid.privateKey, keys.privateKey);

  const details = webpush.generateRequestDetails(
    {
      endpoint: 'https://fcm.googleapis.com/fcm/send/test-token',
      keys: { p256dh, auth: authSecret },
    },
    JSON.stringify({ title: 'Test', body: 'Hello' }),
    {
      TTL: 3600,
      urgency: 'high',
      vapidDetails: {
        subject: vapid.subject,
        publicKey: vapid.publicKey,
        privateKey: vapid.privateKey,
      },
    }
  );
  assert.equal(typeof details.headers.Authorization, 'string');
  assert.ok(String(details.headers.Authorization).includes(keys.publicKey));
});

test('GET /api/push/config exposes only valid public VAPID key and never private key', async () => {
  const keys = webpush.generateVAPIDKeys();
  const app = express();
  const envMap: Record<string, string> = {
    VAPID_PUBLIC_KEY: keys.publicKey,
    VAPID_PRIVATE_KEY: keys.privateKey,
    VAPID_SUBJECT: 'admin@school.test',
  };
  app.use('/api/push', createPushRouter((name) => envMap[name] || ''));

  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;
  try {
    const resp = await fetch(`http://127.0.0.1:${port}/api/push/config`);
    assert.equal(resp.status, 200);
    const body = await resp.text();
    assert.equal(body.includes(keys.privateKey), false);
    const parsed = JSON.parse(body) as { configured: boolean; publicKey: string | null };
    assert.equal(parsed.configured, true);
    assert.equal(parsed.publicKey, keys.publicKey);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
