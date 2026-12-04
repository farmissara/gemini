import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHmac } from 'node:crypto';
import express from 'express';
import {
  buildReceiptDigest,
  createTuitionPaymentRouter,
  tuitionWebhookRawParser,
  verifyTuitionWebhookSignature,
} from './tuitionPaymentRoutes.ts';
import { createParentChatRouter, evaluateServerOfficeHours } from './parentChatRoutes.ts';
import {
  createKioskBridgeRouter,
  hashKioskDeviceKey,
  verifySharedBridgeSecret,
} from './kioskBridgeRoutes.ts';

describe('phase3 server security & routes', () => {
  let server: http.Server;
  let baseUrl = '';

  const envMap: Record<string, string> = {
    PAYMENT_WEBHOOK_SECRET: 'test-tuition-secret-32chars-minimum!',
    GATE_KIOSK_BRIDGE_SECRET: 'kiosk-secret-xyz',
  };
  const getEnv = (key: string) => envMap[key] || '';

  before(async () => {
    const app = express();
    app.use('/api/tuition', tuitionWebhookRawParser(), createTuitionPaymentRouter(getEnv));
    app.use(express.json({ limit: '64kb' }));
    app.use('/api/parent-chat', createParentChatRouter(getEnv));
    app.use('/api/kiosk', createKioskBridgeRouter(getEnv));

    server = http.createServer(app);
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', () => {
        const addr = server.address() as { port: number };
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('verifies HMAC-SHA256 webhook signature and rejects forged headers', async () => {
    const body = JSON.stringify({
      eventId: 'evt-1',
      invoiceId: 'inv-1',
      schoolId: 'sch-1',
      amountThb: 3500,
    });
    const sig = createHmac('sha256', envMap.PAYMENT_WEBHOOK_SECRET).update(body).digest('hex');

    assert.equal(
      verifyTuitionWebhookSignature({
        rawBody: body,
        signatureHeader: `sha256=${sig}`,
        secret: envMap.PAYMENT_WEBHOOK_SECRET,
      }),
      true
    );
    assert.equal(
      verifyTuitionWebhookSignature({
        rawBody: body,
        signatureHeader: '0'.repeat(64),
        secret: envMap.PAYMENT_WEBHOOK_SECRET,
      }),
      false
    );

    const forgedRes = await fetch(`${baseUrl}/api/tuition/webhook`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-payment-signature': `sha256=${'f'.repeat(64)}`,
      },
      body,
    });
    assert.equal(forgedRes.status, 401);
  });

  it('builds deterministic SHA-256 receipt verification digests', () => {
    const d1 = buildReceiptDigest({
      schoolId: 'sch-1',
      receiptNo: 'REC-202612-0001',
      invoiceNo: 'INV-691-0001',
      studentId: 'stu-1',
      amountPaid: 4150,
      transRef: 'TXN123456',
    });
    const d2 = buildReceiptDigest({
      schoolId: 'sch-1',
      receiptNo: 'REC-202612-0001',
      invoiceNo: 'INV-691-0001',
      studentId: 'stu-1',
      amountPaid: 4150,
      transRef: 'TXN123456',
    });
    assert.equal(d1, d2);
    assert.equal(d1.length, 64);
  });

  it('requires authentication for promptpay auto-verify, parent chat, and kiosk device endpoints', async () => {
    const verifyRes = await fetch(`${baseUrl}/api/tuition/verify-promptpay`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schoolId: 'sch-1', invoiceId: 'inv-1', transRef: '123456', amountThb: 100 }),
    });
    assert.equal(verifyRes.status, 401);

    const chatRes = await fetch(`${baseUrl}/api/parent-chat/workspace?schoolId=sch-1`);
    assert.equal(chatRes.status, 401);

    const kioskDevRes = await fetch(`${baseUrl}/api/kiosk/devices?schoolId=sch-1`);
    assert.equal(kioskDevRes.status, 401);
  });

  it('hashes kiosk API keys with SHA-256 and enforces constant-time bridge secret checks', () => {
    const h1 = hashKioskDeviceKey('gk_test_key_123');
    const h2 = hashKioskDeviceKey('gk_test_key_123');
    assert.equal(h1, h2);
    assert.equal(h1.length, 64);
    assert.equal(verifySharedBridgeSecret('kiosk-secret-xyz', 'kiosk-secret-xyz'), true);
    assert.equal(verifySharedBridgeSecret('wrong-secret', 'kiosk-secret-xyz'), false);
  });

  it('evaluates server-side Bangkok office hours consistently', () => {
    const res = evaluateServerOfficeHours(
      {
        allowedDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
        startTime: '08:00',
        endTime: '16:30',
        allowQueueOutsideHours: true,
        vacationMode: false,
      },
      new Date('2026-12-07T04:00:00.000Z') // Mon 11:00 Asia/Bangkok
    );
    assert.equal(res.isOpenNow, true);
    assert.equal(res.shouldQueue, false);
  });
});
