import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import express, { Router, type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { consumeDistributedRateLimit, type EnvReader } from './rateLimiter.ts';
import { getRequestId, logStructured } from './observability.ts';

export interface VerifiedTuitionWebhookPayload {
  eventId: string;
  invoiceId: string;
  schoolId: string;
  transRef: string;
  amountThb: number;
  provider: string;
  payerName: string;
  paidAt: string;
}

export function verifyTuitionWebhookSignature(params: {
  rawBody: Buffer | string;
  signatureHeader: string;
  secret: string;
}): boolean {
  const secret = params.secret.trim();
  const sig = params.signatureHeader.trim().replace(/^sha256=/i, '');
  if (!secret || !sig || !/^[a-f0-9]{64}$/i.test(sig)) return false;

  const expected = createHmac('sha256', secret).update(params.rawBody).digest('hex');
  const a = Buffer.from(sig.toLowerCase(), 'utf8');
  const b = Buffer.from(expected.toLowerCase(), 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function parseTuitionWebhookPayload(raw: unknown): VerifiedTuitionWebhookPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const eventId = typeof input.eventId === 'string' ? input.eventId.trim().slice(0, 120) : '';
  const invoiceId = typeof input.invoiceId === 'string' ? input.invoiceId.trim().slice(0, 120) : '';
  const schoolId = typeof input.schoolId === 'string' ? input.schoolId.trim().slice(0, 120) : '';
  const transRef = typeof input.transRef === 'string' ? input.transRef.trim().slice(0, 120) : eventId;
  const provider =
    typeof input.provider === 'string' && input.provider.trim()
      ? input.provider.trim().slice(0, 40)
      : 'promptpay_gateway';
  const payerName =
    typeof input.payerName === 'string' && input.payerName.trim()
      ? input.payerName.trim().slice(0, 120)
      : 'ผู้ปกครอง (PromptPay Gateway)';
  const paidAt =
    typeof input.paidAt === 'string' && !Number.isNaN(Date.parse(input.paidAt))
      ? input.paidAt
      : new Date().toISOString();
  const amountThb = typeof input.amountThb === 'number' && Number.isFinite(input.amountThb) ? input.amountThb : NaN;

  if (!eventId || !invoiceId || !schoolId || !Number.isFinite(amountThb) || amountThb < 0) return null;
  return { eventId, invoiceId, schoolId, transRef, amountThb, provider, payerName, paidAt };
}

function getSupabaseClients(getEnv: EnvReader, token?: string): {
  admin: SupabaseClient;
  userClient: SupabaseClient | null;
} | null {
  const url = getEnv('SUPABASE_URL') || getEnv('VITE_SUPABASE_URL');
  const serviceKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  const anonKey =
    getEnv('SUPABASE_ANON_KEY') ||
    getEnv('SUPABASE_PUBLISHABLE_KEY') ||
    getEnv('VITE_SUPABASE_ANON_KEY') ||
    getEnv('VITE_SUPABASE_PUBLISHABLE_KEY');
  if (!url || !serviceKey) return null;

  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const userClient =
    token && anonKey
      ? createClient(url, anonKey, {
          auth: { persistSession: false, autoRefreshToken: false },
          global: { headers: { Authorization: `Bearer ${token}` } },
        })
      : null;
  return { admin, userClient };
}

export function buildReceiptDigest(params: {
  schoolId: string;
  receiptNo: string;
  invoiceNo: string;
  studentId: string;
  amountPaid: number;
  transRef: string;
}): string {
  const canonical = [
    params.schoolId,
    params.receiptNo,
    params.invoiceNo,
    params.studentId,
    params.amountPaid.toFixed(2),
    params.transRef,
  ].join('|');
  return createHash('sha256').update(canonical).digest('hex');
}

async function nextReceiptNoForMonth(admin: SupabaseClient, schoolId: string, now = new Date()): Promise<string> {
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const prefix = `REC-${yyyy}${mm}-`;
  const { data } = await admin
    .from('tuition_receipts')
    .select('receipt_no')
    .eq('school_id', schoolId)
    .ilike('receipt_no', `${prefix}%`)
    .order('receipt_no', { ascending: false })
    .limit(1);

  const latest = Array.isArray(data) && data[0] ? String(data[0].receipt_no || '') : '';
  const seq = latest.startsWith(prefix) ? Number(latest.slice(prefix.length)) : 0;
  const nextSeq = Number.isFinite(seq) ? seq + 1 : 1;
  return `${prefix}${String(nextSeq).padStart(4, '0')}`;
}

async function verifyExternalSlipIfConfigured(
  getEnv: EnvReader,
  params: { transRef: string; slipPayload?: string; expectedAmount: number; promptpayTarget: string }
): Promise<{ verified: boolean; reason?: string; externalRef?: string }> {
  const apiUrl = (getEnv('SLIP_VERIFY_API_URL') || '').trim();
  const apiKey = (getEnv('SLIP_VERIFY_API_KEY') || '').trim();
  if (!apiUrl || !apiKey) {
    // Structural validation when no external bank gateway URL is configured
    if (params.transRef.trim().length < 6) {
      return { verified: false, reason: 'เลขอ้างอิงสลิปต้องมีอย่างน้อย 6 ตัวอักษร' };
    }
    return { verified: true, externalRef: params.transRef.trim() };
  }

  try {
    const resp = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-authorization': apiKey,
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        data: params.slipPayload || params.transRef,
        transRef: params.transRef,
        amount: params.expectedAmount,
        receiverId: params.promptpayTarget,
      }),
    });
    const body = (await resp.json().catch(() => null)) as Record<string, unknown> | null;
    if (!resp.ok || !body) {
      return { verified: false, reason: 'ระบบตรวจสอบสลิปธนาคารตอบกลับไม่สำเร็จ' };
    }
    const remoteAmount = Number(
      (body.data as Record<string, unknown> | undefined)?.amount ?? body.amount ?? params.expectedAmount
    );
    if (Number.isFinite(remoteAmount) && Math.abs(remoteAmount - params.expectedAmount) > 0.01) {
      return { verified: false, reason: 'จำนวนเงินในสลิปไม่ตรงกับใบแจ้งหนี้' };
    }
    return { verified: true, externalRef: params.transRef.trim() };
  } catch {
    return { verified: false, reason: 'ไม่สามารถเชื่อมต่อผู้ให้บริการตรวจสอบสลิปได้' };
  }
}

export function tuitionWebhookRawParser() {
  return express.raw({ type: 'application/json', limit: '64kb' });
}

export function createTuitionPaymentRouter(getEnv: EnvReader) {
  const router = Router();

  // 1) Server-to-Server PromptPay Gateway Webhook (Raw HMAC-SHA256 verified)
  router.post('/webhook', async (req: Request, res: Response) => {
    const requestId = getRequestId(req);
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const rl = await consumeDistributedRateLimit(getEnv, 'tuition-webhook', clientIp, 60, 60 * 1000);
    if (!rl.allowed) return res.status(429).json({ error: 'RATE_LIMITED' });

    const secret = getEnv('PAYMENT_WEBHOOK_SECRET');
    if (!secret) {
      return res.status(503).json({
        error: 'PAYMENT_WEBHOOK_NOT_CONFIGURED',
        message: 'PAYMENT_WEBHOOK_SECRET is not configured on the server.',
      });
    }

    const rawBody = Buffer.isBuffer(req.body)
      ? req.body
      : Buffer.from(typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {}), 'utf8');
    const signatureHeader = req.get('x-payment-signature') || req.get('x-signature') || '';
    if (!verifyTuitionWebhookSignature({ rawBody, signatureHeader, secret })) {
      logStructured('warn', 'tuition_webhook_invalid_signature', { requestId, path: req.path });
      return res.status(401).json({ error: 'INVALID_SIGNATURE' });
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody.toString('utf8'));
    } catch {
      return res.status(400).json({ error: 'INVALID_JSON' });
    }

    const payload = parseTuitionWebhookPayload(parsedJson);
    if (!payload) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD' });
    }

    const clients = getSupabaseClients(getEnv);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    try {
      const { data: existingEvent } = await clients.admin
        .from('tuition_payment_events')
        .select('id, status')
        .eq('event_id', payload.eventId)
        .maybeSingle();
      if (existingEvent) {
        return res.json({ ok: true, idempotent: true, status: existingEvent.status || 'processed' });
      }

      const { data: invoice, error: invErr } = await clients.admin
        .from('tuition_invoices')
        .select('*')
        .eq('id', payload.invoiceId)
        .eq('school_id', payload.schoolId)
        .maybeSingle();
      if (invErr) return res.status(500).json({ error: 'INVOICE_LOOKUP_FAILED' });
      if (!invoice) return res.status(404).json({ error: 'INVOICE_NOT_FOUND' });

      if (Math.abs(payload.amountThb - Number(invoice.total_amount)) > 0.01) {
        return res.status(422).json({ error: 'AMOUNT_MISMATCH' });
      }

      const receiptNo = invoice.receipt_no || (await nextReceiptNoForMonth(clients.admin, payload.schoolId));
      const digest = buildReceiptDigest({
        schoolId: payload.schoolId,
        receiptNo,
        invoiceNo: String(invoice.invoice_no),
        studentId: String(invoice.student_id),
        amountPaid: payload.amountThb,
        transRef: payload.transRef,
      });

      await clients.admin.from('tuition_payment_events').insert({
        event_id: payload.eventId,
        invoice_id: payload.invoiceId,
        school_id: payload.schoolId,
        provider: payload.provider,
        trans_ref: payload.transRef,
        amount_thb: payload.amountThb,
        status: 'processed',
      });

      const { data: updatedInvoice } = await clients.admin
        .from('tuition_invoices')
        .update({
          status: 'paid',
          paid_amount: payload.amountThb,
          payment_ref: payload.transRef,
          payment_channel: 'promptpay_gateway',
          paid_at: payload.paidAt,
          receipt_no: receiptNo,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.invoiceId)
        .eq('school_id', payload.schoolId)
        .select('*')
        .single();

      const { data: createdReceipt } = await clients.admin
        .from('tuition_receipts')
        .upsert(
          {
            id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            school_id: payload.schoolId,
            invoice_id: payload.invoiceId,
            receipt_no: receiptNo,
            student_id: String(invoice.student_id),
            student_name: String(invoice.student_name),
            grade_room: String(invoice.grade_room || ''),
            payer_name: payload.payerName,
            amount_paid: payload.amountThb,
            payment_channel: 'promptpay_gateway',
            trans_ref: payload.transRef,
            verification_method: 'gateway_webhook',
            verification_digest: digest,
            issued_by_name: `Webhook (${payload.provider})`,
            issued_at: payload.paidAt,
          },
          { onConflict: 'receipt_no' }
        )
        .select('*')
        .single();

      return res.json({ ok: true, idempotent: false, invoice: updatedInvoice, receipt: createdReceipt });
    } catch (err) {
      logStructured('error', 'tuition_webhook_error', {
        requestId,
        message: err instanceof Error ? err.message : String(err),
      });
      return res.status(500).json({ error: 'WEBHOOK_PROCESSING_FAILED' });
    }
  });

  // 2) Authenticated PromptPay Slip / Reference Auto-Verify (Parent of child OR School Admin)
  router.post('/verify-promptpay', express.json({ limit: '64kb' }), async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getSupabaseClients(getEnv, token);
    if (!clients?.userClient) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    const { data: profile } = await clients.admin
      .from('user_profiles')
      .select('role, school_id, status, display_name, full_name, linked_student_id')
      .eq('id', authData.user.id)
      .maybeSingle();

    if (!profile || profile.status !== 'active') {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
    const invoiceId = typeof body.invoiceId === 'string' ? body.invoiceId.trim() : '';
    const transRef = typeof body.transRef === 'string' ? body.transRef.trim().slice(0, 120) : '';
    const slipPayload = typeof body.slipPayload === 'string' ? body.slipPayload.trim().slice(0, 512) : undefined;
    const payerNameInput = typeof body.payerName === 'string' ? body.payerName.trim().slice(0, 120) : '';
    const amountThb = typeof body.amountThb === 'number' && Number.isFinite(body.amountThb) ? body.amountThb : NaN;

    if (!schoolId || !invoiceId || !transRef || !Number.isFinite(amountThb)) {
      return res.status(400).json({ error: 'INVALID_PAYLOAD', message: 'ข้อมูลตรวจสอบสลิปไม่ครบถ้วน' });
    }

    const role = String(profile.role);
    const isAdmin = role === 'super_admin' || (role === 'admin' && profile.school_id === schoolId);
    const isParent = role === 'parent' && profile.school_id === schoolId;
    if (!isAdmin && !isParent) {
      return res.status(403).json({ error: 'FORBIDDEN', message: 'ไม่มีสิทธิ์ตรวจสอบใบแจ้งหนี้นี้' });
    }

    const { data: invoice, error: invErr } = await clients.admin
      .from('tuition_invoices')
      .select('*')
      .eq('id', invoiceId)
      .eq('school_id', schoolId)
      .maybeSingle();

    if (invErr) return res.status(500).json({ error: 'INVOICE_LOOKUP_FAILED' });
    if (!invoice) return res.status(404).json({ error: 'INVOICE_NOT_FOUND' });

    if (isParent) {
      const { data: linkRow } = await clients.admin
        .from('parent_student_links')
        .select('student_id')
        .eq('parent_user_id', authData.user.id)
        .eq('student_id', invoice.student_id)
        .maybeSingle();
      const directMatch = profile.linked_student_id && profile.linked_student_id === invoice.student_id;
      if (!linkRow && !directMatch) {
        return res.status(403).json({ error: 'STUDENT_LINK_REQUIRED', message: 'ผู้ปกครองไม่มีสิทธิ์ชำระเงินให้นักเรียนรายนี้' });
      }
    }

    if (invoice.status === 'paid') {
      return res.status(409).json({ error: 'ALREADY_PAID', message: 'ใบแจ้งหนี้นี้ชำระเงินเรียบร้อยแล้ว' });
    }

    if (Math.abs(amountThb - Number(invoice.total_amount)) > 0.01) {
      return res.status(422).json({
        error: 'AMOUNT_MISMATCH',
        message: `ยอดชำระ (${amountThb.toFixed(2)} บ.) ไม่ตรงกับยอดในใบแจ้งหนี้ (${Number(invoice.total_amount).toFixed(2)} บ.)`,
      });
    }

    const { data: dupRef } = await clients.admin
      .from('tuition_receipts')
      .select('id, receipt_no')
      .eq('school_id', schoolId)
      .eq('trans_ref', transRef)
      .maybeSingle();
    if (dupRef) {
      return res.status(409).json({
        error: 'DUPLICATE_TRANS_REF',
        message: `เลขอ้างอิงสลิปนี้ถูกใช้งานออกใบเสร็จแล้ว (${dupRef.receipt_no})`,
      });
    }

    const verification = await verifyExternalSlipIfConfigured(getEnv, {
      transRef,
      slipPayload,
      expectedAmount: Number(invoice.total_amount),
      promptpayTarget: String(invoice.promptpay_target || ''),
    });
    if (!verification.verified) {
      return res.status(422).json({ error: 'SLIP_VERIFICATION_FAILED', message: verification.reason });
    }

    const now = new Date().toISOString();
    const receiptNo = await nextReceiptNoForMonth(clients.admin, schoolId);
    const digest = buildReceiptDigest({
      schoolId,
      receiptNo,
      invoiceNo: String(invoice.invoice_no),
      studentId: String(invoice.student_id),
      amountPaid: Number(invoice.total_amount),
      transRef,
    });
    const payerName = payerNameInput || String(profile.full_name || profile.display_name || 'ผู้ปกครอง');

    const { data: updatedInvoice, error: updErr } = await clients.admin
      .from('tuition_invoices')
      .update({
        status: 'paid',
        paid_amount: Number(invoice.total_amount),
        payment_ref: transRef,
        payment_channel: 'promptpay_qr',
        paid_at: now,
        receipt_no: receiptNo,
        updated_at: now,
      })
      .eq('id', invoiceId)
      .eq('school_id', schoolId)
      .select('*')
      .single();

    if (updErr) return res.status(500).json({ error: 'INVOICE_UPDATE_FAILED' });

    const { data: createdReceipt, error: recErr } = await clients.admin
      .from('tuition_receipts')
      .insert({
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        school_id: schoolId,
        invoice_id: invoiceId,
        receipt_no: receiptNo,
        student_id: String(invoice.student_id),
        student_name: String(invoice.student_name),
        grade_room: String(invoice.grade_room || ''),
        payer_name: payerName,
        amount_paid: Number(invoice.total_amount),
        payment_channel: 'promptpay_qr',
        trans_ref: transRef,
        verification_method: 'promptpay_auto',
        verification_digest: digest,
        issued_by_name: 'ระบบตรวจสอบ PromptPay อัตโนมัติ',
        issued_at: now,
      })
      .select('*')
      .single();

    if (recErr) return res.status(500).json({ error: 'RECEIPT_CREATE_FAILED' });

    return res.json({ ok: true, invoice: updatedInvoice, receipt: createdReceipt });
  });

  // 3) Admin manual settlement (Cash / Bank Transfer)
  router.post('/manual-settle', express.json({ limit: '32kb' }), async (req: Request, res: Response) => {
    const token = (req.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();
    if (!token) return res.status(401).json({ error: 'AUTH_REQUIRED' });

    const clients = getSupabaseClients(getEnv, token);
    if (!clients?.userClient) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: authData, error: authErr } = await clients.userClient.auth.getUser(token);
    if (authErr || !authData.user) return res.status(401).json({ error: 'INVALID_SESSION' });

    const { data: profile } = await clients.admin
      .from('user_profiles')
      .select('role, school_id, status, full_name, display_name')
      .eq('id', authData.user.id)
      .maybeSingle();

    const body = (req.body || {}) as Record<string, unknown>;
    const schoolId = typeof body.schoolId === 'string' ? body.schoolId.trim() : '';
    const invoiceId = typeof body.invoiceId === 'string' ? body.invoiceId.trim() : '';
    const channel = typeof body.channel === 'string' ? body.channel : 'cash';
    const transRef = typeof body.transRef === 'string' ? body.transRef.trim().slice(0, 120) : `CASH-${Date.now()}`;
    const payerName = typeof body.payerName === 'string' ? body.payerName.trim().slice(0, 120) : 'ผู้ปกครอง';
    const issuedByName =
      typeof body.issuedByName === 'string' && body.issuedByName.trim()
        ? body.issuedByName.trim().slice(0, 120)
        : String(profile?.full_name || profile?.display_name || 'เจ้าหน้าที่การเงิน');

    if (
      !profile ||
      profile.status !== 'active' ||
      (profile.role !== 'super_admin' && !(profile.role === 'admin' && profile.school_id === schoolId))
    ) {
      return res.status(403).json({ error: 'FORBIDDEN' });
    }

    const { data: invoice } = await clients.admin
      .from('tuition_invoices')
      .select('*')
      .eq('id', invoiceId)
      .eq('school_id', schoolId)
      .maybeSingle();
    if (!invoice) return res.status(404).json({ error: 'INVOICE_NOT_FOUND' });

    const now = new Date().toISOString();
    const receiptNo = invoice.receipt_no || (await nextReceiptNoForMonth(clients.admin, schoolId));
    const digest = buildReceiptDigest({
      schoolId,
      receiptNo,
      invoiceNo: String(invoice.invoice_no),
      studentId: String(invoice.student_id),
      amountPaid: Number(invoice.total_amount),
      transRef,
    });

    const { data: updatedInvoice } = await clients.admin
      .from('tuition_invoices')
      .update({
        status: 'paid',
        paid_amount: Number(invoice.total_amount),
        payment_ref: transRef,
        payment_channel: channel,
        paid_at: now,
        receipt_no: receiptNo,
        updated_at: now,
      })
      .eq('id', invoiceId)
      .eq('school_id', schoolId)
      .select('*')
      .single();

    const { data: receipt } = await clients.admin
      .from('tuition_receipts')
      .insert({
        id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        school_id: schoolId,
        invoice_id: invoiceId,
        receipt_no: receiptNo,
        student_id: String(invoice.student_id),
        student_name: String(invoice.student_name),
        grade_room: String(invoice.grade_room || ''),
        payer_name: payerName,
        amount_paid: Number(invoice.total_amount),
        payment_channel: channel,
        trans_ref: transRef,
        verification_method: 'admin_manual',
        verification_digest: digest,
        issued_by_name: issuedByName,
        issued_at: now,
      })
      .select('*')
      .single();

    return res.json({ ok: true, invoice: updatedInvoice, receipt });
  });

  // 4) Receipt Verification Lookup (non-PII authenticity verification by QR)
  router.get('/receipts/:receiptNo/verify', async (req: Request, res: Response) => {
    const receiptNo = String(req.params.receiptNo || '').trim().slice(0, 64);
    if (!receiptNo) return res.status(400).json({ error: 'INVALID_RECEIPT_NO' });

    const clients = getSupabaseClients(getEnv);
    if (!clients) return res.status(503).json({ error: 'SUPABASE_NOT_CONFIGURED' });

    const { data: receipt, error } = await clients.admin
      .from('tuition_receipts')
      .select('receipt_no, school_id, amount_paid, payment_channel, verification_method, verification_digest, issued_at')
      .eq('receipt_no', receiptNo)
      .maybeSingle();

    if (error) return res.status(500).json({ error: 'LOOKUP_FAILED' });
    if (!receipt) return res.status(404).json({ ok: false, valid: false, error: 'RECEIPT_NOT_FOUND' });

    return res.json({
      ok: true,
      valid: true,
      receipt: {
        receiptNo: receipt.receipt_no,
        schoolId: receipt.school_id,
        amountPaid: Number(receipt.amount_paid),
        paymentChannel: receipt.payment_channel,
        verificationMethod: receipt.verification_method,
        verificationDigest: receipt.verification_digest,
        issuedAt: receipt.issued_at,
      },
    });
  });

  return router;
}
