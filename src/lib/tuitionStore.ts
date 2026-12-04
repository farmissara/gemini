import { getSupabaseClient } from '../services/supabase/client';
import { buildPromptPayPayload } from './promptpayQr';
import type {
  PromptPayTargetType,
  Student,
  TuitionFeeLineItem,
  TuitionFeeStructure,
  TuitionInvoice,
  TuitionPaymentChannel,
  TuitionReceipt,
} from '../types';

const FEE_STRUCTURES_KEY = 'eduverse_tuition_structures_v1_';
const INVOICES_KEY = 'eduverse_tuition_invoices_v1_';
const RECEIPTS_KEY = 'eduverse_tuition_receipts_v1_';

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export async function getSupabaseAccessToken(): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;
  const { data } = await client.auth.getSession();
  return data.session?.access_token || null;
}

export function generateOfficialReceiptNo(existingReceipts: TuitionReceipt[], date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const prefix = `REC-${yyyy}${mm}-`;
  let maxSeq = 0;
  for (const r of existingReceipts) {
    if (r.receiptNo?.startsWith(prefix)) {
      const num = Number(r.receiptNo.slice(prefix.length));
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export function generateInvoiceNo(existingInvoices: TuitionInvoice[], academicYear: string, semester: string): string {
  const yr = academicYear.replace(/[^0-9]/g, '').slice(-2) || String(new Date().getFullYear() + 543).slice(-2);
  const prefix = `INV-${yr}${semester}-`;
  let maxSeq = 0;
  for (const inv of existingInvoices) {
    if (inv.invoiceNo?.startsWith(prefix)) {
      const num = Number(inv.invoiceNo.slice(prefix.length));
      if (Number.isFinite(num) && num > maxSeq) maxSeq = num;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`;
}

export async function computeReceiptDigest(parts: {
  schoolId: string;
  receiptNo: string;
  invoiceNo: string;
  studentId: string;
  amountPaid: number;
  transRef: string;
}): Promise<string> {
  const canonical = [
    parts.schoolId,
    parts.receiptNo,
    parts.invoiceNo,
    parts.studentId,
    parts.amountPaid.toFixed(2),
    parts.transRef,
  ].join('|');

  if (typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined') {
    const encoded = new TextEncoder().encode(canonical);
    const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }

  // Deterministic FNV-1a fallback when WebCrypto is unavailable in constrained contexts
  let h1 = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i += 1) {
    h1 ^= canonical.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193);
  }
  return `fnv_${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

function mapFeeStructureFromDb(row: Record<string, unknown>): TuitionFeeStructure {
  return {
    id: String(row.id),
    schoolId: String(row.school_id),
    titleTh: String(row.title_th || ''),
    academicYear: String(row.academic_year || ''),
    semester: String(row.semester || '1'),
    gradeLevel: String(row.grade_level || 'all'),
    lineItems: Array.isArray(row.line_items) ? (row.line_items as TuitionFeeLineItem[]) : [],
    totalAmount: Number(row.total_amount || 0),
    promptpayTarget: String(row.promptpay_target || ''),
    promptpayTargetType: (row.promptpay_target_type as PromptPayTargetType) || 'tax_id',
    promptpayAccountName: String(row.promptpay_account_name || ''),
    dueDate: String(row.due_date || ''),
    active: Boolean(row.active ?? true),
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapInvoiceFromDb(row: Record<string, unknown>): TuitionInvoice {
  return {
    id: String(row.id),
    schoolId: String(row.school_id),
    feeStructureId: row.fee_structure_id ? String(row.fee_structure_id) : undefined,
    invoiceNo: String(row.invoice_no || ''),
    studentId: String(row.student_id || ''),
    studentIdNumber: row.student_id_number ? String(row.student_id_number) : undefined,
    studentName: String(row.student_name || ''),
    gradeRoom: String(row.grade_room || ''),
    academicYear: String(row.academic_year || ''),
    semester: String(row.semester || '1'),
    titleTh: String(row.title_th || ''),
    lineItems: Array.isArray(row.line_items) ? (row.line_items as TuitionFeeLineItem[]) : [],
    discountAmount: Number(row.discount_amount || 0),
    totalAmount: Number(row.total_amount || 0),
    paidAmount: Number(row.paid_amount || 0),
    dueDate: String(row.due_date || ''),
    status: (row.status as TuitionInvoice['status']) || 'pending',
    promptpayTarget: String(row.promptpay_target || ''),
    promptpayTargetType: (row.promptpay_target_type as PromptPayTargetType) || 'tax_id',
    promptpayAccountName: String(row.promptpay_account_name || ''),
    promptpayPayload: String(row.promptpay_payload || ''),
    paymentRef: row.payment_ref ? String(row.payment_ref) : undefined,
    paymentChannel: row.payment_channel ? (row.payment_channel as TuitionPaymentChannel) : undefined,
    paidAt: row.paid_at ? String(row.paid_at) : undefined,
    receiptNo: row.receipt_no ? String(row.receipt_no) : undefined,
    notes: row.notes ? String(row.notes) : undefined,
    createdAt: String(row.created_at || new Date().toISOString()),
    updatedAt: String(row.updated_at || new Date().toISOString()),
  };
}

function mapReceiptFromDb(row: Record<string, unknown>): TuitionReceipt {
  return {
    id: String(row.id),
    schoolId: String(row.school_id),
    invoiceId: String(row.invoice_id),
    receiptNo: String(row.receipt_no),
    studentId: String(row.student_id),
    studentName: String(row.student_name || ''),
    gradeRoom: String(row.grade_room || ''),
    payerName: String(row.payer_name || ''),
    amountPaid: Number(row.amount_paid || 0),
    paymentChannel: (row.payment_channel as TuitionPaymentChannel) || 'promptpay_qr',
    transRef: String(row.trans_ref || ''),
    verificationMethod: (row.verification_method as TuitionReceipt['verificationMethod']) || 'promptpay_auto',
    verificationDigest: String(row.verification_digest || ''),
    issuedByName: String(row.issued_by_name || ''),
    issuedAt: String(row.issued_at || new Date().toISOString()),
  };
}

export async function loadTuitionData(
  schoolId: string,
  studentIdFilter?: string
): Promise<{
  feeStructures: TuitionFeeStructure[];
  invoices: TuitionInvoice[];
  receipts: TuitionReceipt[];
}> {
  const cachedStructures = readLocal<TuitionFeeStructure[]>(`${FEE_STRUCTURES_KEY}${schoolId}`, []);
  const cachedInvoices = readLocal<TuitionInvoice[]>(`${INVOICES_KEY}${schoolId}`, []);
  const cachedReceipts = readLocal<TuitionReceipt[]>(`${RECEIPTS_KEY}${schoolId}`, []);

  const client = getSupabaseClient();
  if (!client) {
    return {
      feeStructures: cachedStructures,
      invoices: studentIdFilter ? cachedInvoices.filter((i) => i.studentId === studentIdFilter) : cachedInvoices,
      receipts: studentIdFilter ? cachedReceipts.filter((r) => r.studentId === studentIdFilter) : cachedReceipts,
    };
  }

  try {
    const [structRes, invRes, recRes] = await Promise.all([
      client.from('tuition_fee_structures').select('*').eq('school_id', schoolId).order('created_at', { ascending: false }),
      studentIdFilter
        ? client
            .from('tuition_invoices')
            .select('*')
            .eq('school_id', schoolId)
            .eq('student_id', studentIdFilter)
            .order('due_date', { ascending: false })
        : client
            .from('tuition_invoices')
            .select('*')
            .eq('school_id', schoolId)
            .order('created_at', { ascending: false }),
      studentIdFilter
        ? client
            .from('tuition_receipts')
            .select('*')
            .eq('school_id', schoolId)
            .eq('student_id', studentIdFilter)
            .order('issued_at', { ascending: false })
        : client
            .from('tuition_receipts')
            .select('*')
            .eq('school_id', schoolId)
            .order('issued_at', { ascending: false }),
    ]);

    if (structRes.error && invRes.error) {
      return {
        feeStructures: cachedStructures,
        invoices: studentIdFilter ? cachedInvoices.filter((i) => i.studentId === studentIdFilter) : cachedInvoices,
        receipts: studentIdFilter ? cachedReceipts.filter((r) => r.studentId === studentIdFilter) : cachedReceipts,
      };
    }

    const feeStructures = (structRes.data || []).map((r) => mapFeeStructureFromDb(r as Record<string, unknown>));
    const invoices = (invRes.data || []).map((r) => mapInvoiceFromDb(r as Record<string, unknown>));
    const receipts = (recRes.data || []).map((r) => mapReceiptFromDb(r as Record<string, unknown>));

    if (!studentIdFilter) {
      writeLocal(`${FEE_STRUCTURES_KEY}${schoolId}`, feeStructures);
      writeLocal(`${INVOICES_KEY}${schoolId}`, invoices);
      writeLocal(`${RECEIPTS_KEY}${schoolId}`, receipts);
    }

    return { feeStructures, invoices, receipts };
  } catch {
    return {
      feeStructures: cachedStructures,
      invoices: studentIdFilter ? cachedInvoices.filter((i) => i.studentId === studentIdFilter) : cachedInvoices,
      receipts: studentIdFilter ? cachedReceipts.filter((r) => r.studentId === studentIdFilter) : cachedReceipts,
    };
  }
}

export async function saveTuitionFeeStructure(structure: TuitionFeeStructure): Promise<TuitionFeeStructure> {
  const existing = readLocal<TuitionFeeStructure[]>(`${FEE_STRUCTURES_KEY}${structure.schoolId}`, []);
  const next = [structure, ...existing.filter((item) => item.id !== structure.id)];
  writeLocal(`${FEE_STRUCTURES_KEY}${structure.schoolId}`, next);

  const client = getSupabaseClient();
  if (client) {
    const { data: userRes } = await client.auth.getUser();
    await client.from('tuition_fee_structures').upsert({
      id: structure.id,
      school_id: structure.schoolId,
      title_th: structure.titleTh,
      academic_year: structure.academicYear,
      semester: structure.semester,
      grade_level: structure.gradeLevel,
      line_items: structure.lineItems,
      total_amount: structure.totalAmount,
      promptpay_target: structure.promptpayTarget,
      promptpay_target_type: structure.promptpayTargetType,
      promptpay_account_name: structure.promptpayAccountName,
      due_date: structure.dueDate,
      active: structure.active,
      created_by_user_id: userRes.user?.id || null,
      updated_at: structure.updatedAt,
    });
  }
  return structure;
}

export async function createBatchTuitionInvoices(params: {
  schoolId: string;
  structure: TuitionFeeStructure;
  students: Student[];
  existingInvoices: TuitionInvoice[];
  discountPerStudent?: number;
}): Promise<TuitionInvoice[]> {
  const { schoolId, structure, students, existingInvoices } = params;
  const discount = Math.max(0, Number(params.discountPerStudent || 0));
  const netAmount = Math.max(0, Number((structure.totalAmount - discount).toFixed(2)));
  const now = new Date().toISOString();

  const created: TuitionInvoice[] = [];
  const workingList = [...existingInvoices];

  for (const stu of students) {
    const alreadyExists = workingList.some(
      (inv) =>
        inv.schoolId === schoolId &&
        inv.studentId === stu.id &&
        inv.feeStructureId === structure.id &&
        inv.status !== 'cancelled'
    );
    if (alreadyExists) continue;

    const invoiceNo = generateInvoiceNo(workingList, structure.academicYear, structure.semester);
    const payload = buildPromptPayPayload({
      target: structure.promptpayTarget,
      targetType: structure.promptpayTargetType,
      amount: netAmount,
      reference: invoiceNo,
    });

    const invoice: TuitionInvoice = {
      id: `inv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      schoolId,
      feeStructureId: structure.id,
      invoiceNo,
      studentId: stu.id,
      studentIdNumber: stu.studentIdNumber,
      studentName: `${stu.firstNameTh} ${stu.lastNameTh}`.trim(),
      gradeRoom: `${stu.gradeLevel || ''}${stu.room ? `/${stu.room}` : ''}`,
      academicYear: structure.academicYear,
      semester: structure.semester,
      titleTh: structure.titleTh,
      lineItems: structure.lineItems,
      discountAmount: discount,
      totalAmount: netAmount,
      paidAmount: 0,
      dueDate: structure.dueDate,
      status: 'pending',
      promptpayTarget: structure.promptpayTarget,
      promptpayTargetType: structure.promptpayTargetType,
      promptpayAccountName: structure.promptpayAccountName,
      promptpayPayload: payload,
      createdAt: now,
      updatedAt: now,
    };

    created.push(invoice);
    workingList.unshift(invoice);
  }

  if (created.length === 0) return [];

  writeLocal(`${INVOICES_KEY}${schoolId}`, workingList);

  const client = getSupabaseClient();
  if (client) {
    await client.from('tuition_invoices').insert(
      created.map((inv) => ({
        id: inv.id,
        school_id: inv.schoolId,
        fee_structure_id: inv.feeStructureId || null,
        invoice_no: inv.invoiceNo,
        student_id: inv.studentId,
        student_id_number: inv.studentIdNumber || '',
        student_name: inv.studentName,
        grade_room: inv.gradeRoom,
        academic_year: inv.academicYear,
        semester: inv.semester,
        title_th: inv.titleTh,
        line_items: inv.lineItems,
        discount_amount: inv.discountAmount,
        total_amount: inv.totalAmount,
        paid_amount: inv.paidAmount,
        due_date: inv.dueDate,
        status: inv.status,
        promptpay_target: inv.promptpayTarget,
        promptpay_target_type: inv.promptpayTargetType,
        promptpay_account_name: inv.promptpayAccountName,
        promptpay_payload: inv.promptpayPayload,
        created_at: inv.createdAt,
        updated_at: inv.updatedAt,
      }))
    );
  }

  return created;
}

export async function verifyPromptPayPayment(params: {
  schoolId: string;
  invoice: TuitionInvoice;
  transRef: string;
  paidAmount: number;
  payerName: string;
  slipPayload?: string;
  existingReceipts: TuitionReceipt[];
}): Promise<{ invoice: TuitionInvoice; receipt: TuitionReceipt; verificationSource: 'server' | 'local' }> {
  const token = await getSupabaseAccessToken();
  const cleanRef = params.transRef.trim();
  if (!cleanRef) {
    throw new Error('กรุณากรอกเลขอ้างอิงสลิป (Transaction Reference)');
  }

  if (token) {
    const response = await fetch('/api/tuition/verify-promptpay', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        schoolId: params.schoolId,
        invoiceId: params.invoice.id,
        transRef: cleanRef,
        amountThb: params.paidAmount,
        payerName: params.payerName,
        slipPayload: params.slipPayload,
      }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; message?: string; invoice?: Record<string, unknown>; receipt?: Record<string, unknown> }
      | null;
    if (!response.ok || !payload?.ok) {
      throw new Error(payload?.message || payload?.error || 'ตรวจสอบสลิป PromptPay ไม่สำเร็จ');
    }
    const updatedInvoice = payload.invoice ? mapInvoiceFromDb(payload.invoice) : { ...params.invoice, status: 'paid' as const };
    const createdReceipt = payload.receipt
      ? mapReceiptFromDb(payload.receipt)
      : {
          id: `rec_${Date.now()}`,
          schoolId: params.schoolId,
          invoiceId: params.invoice.id,
          receiptNo: generateOfficialReceiptNo(params.existingReceipts),
          studentId: params.invoice.studentId,
          studentName: params.invoice.studentName,
          gradeRoom: params.invoice.gradeRoom,
          payerName: params.payerName,
          amountPaid: params.paidAmount,
          paymentChannel: 'promptpay_qr' as const,
          transRef: cleanRef,
          verificationMethod: 'promptpay_auto' as const,
          verificationDigest: await computeReceiptDigest({
            schoolId: params.schoolId,
            receiptNo: generateOfficialReceiptNo(params.existingReceipts),
            invoiceNo: params.invoice.invoiceNo,
            studentId: params.invoice.studentId,
            amountPaid: params.paidAmount,
            transRef: cleanRef,
          }),
          issuedByName: 'ระบบตรวจสอบ PromptPay อัตโนมัติ',
          issuedAt: new Date().toISOString(),
        };

    const invoices = readLocal<TuitionInvoice[]>(`${INVOICES_KEY}${params.schoolId}`, []);
    writeLocal(
      `${INVOICES_KEY}${params.schoolId}`,
      [updatedInvoice, ...invoices.filter((i) => i.id !== updatedInvoice.id)]
    );
    const receipts = readLocal<TuitionReceipt[]>(`${RECEIPTS_KEY}${params.schoolId}`, []);
    writeLocal(
      `${RECEIPTS_KEY}${params.schoolId}`,
      [createdReceipt, ...receipts.filter((r) => r.id !== createdReceipt.id)]
    );

    return { invoice: updatedInvoice, receipt: createdReceipt, verificationSource: 'server' };
  }

  // Offline/demo local mode fallback when not authenticated against Supabase
  if (Math.abs(params.paidAmount - params.invoice.totalAmount) > 0.01) {
    throw new Error(`ยอดชำระ (${params.paidAmount.toFixed(2)} บ.) ไม่ตรงกับยอดในใบแจ้งหนี้ (${params.invoice.totalAmount.toFixed(2)} บ.)`);
  }
  const duplicateRef = params.existingReceipts.some(
    (r) => r.transRef.toLowerCase() === cleanRef.toLowerCase()
  );
  if (duplicateRef) {
    throw new Error('เลขอ้างอิงสลิปนี้ถูกใช้งานแล้ว');
  }

  const now = new Date().toISOString();
  const receiptNo = generateOfficialReceiptNo(params.existingReceipts);
  const digest = await computeReceiptDigest({
    schoolId: params.schoolId,
    receiptNo,
    invoiceNo: params.invoice.invoiceNo,
    studentId: params.invoice.studentId,
    amountPaid: params.paidAmount,
    transRef: cleanRef,
  });

  const updatedInvoice: TuitionInvoice = {
    ...params.invoice,
    status: 'paid',
    paidAmount: params.paidAmount,
    paymentRef: cleanRef,
    paymentChannel: 'promptpay_qr',
    paidAt: now,
    receiptNo,
    updatedAt: now,
  };

  const receipt: TuitionReceipt = {
    id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    schoolId: params.schoolId,
    invoiceId: params.invoice.id,
    receiptNo,
    studentId: params.invoice.studentId,
    studentName: params.invoice.studentName,
    gradeRoom: params.invoice.gradeRoom,
    payerName: params.payerName || 'ผู้ปกครอง',
    amountPaid: params.paidAmount,
    paymentChannel: 'promptpay_qr',
    transRef: cleanRef,
    verificationMethod: 'promptpay_auto',
    verificationDigest: digest,
    issuedByName: 'ระบบตรวจสอบ PromptPay อัตโนมัติ',
    issuedAt: now,
  };

  const invoices = readLocal<TuitionInvoice[]>(`${INVOICES_KEY}${params.schoolId}`, []);
  writeLocal(`${INVOICES_KEY}${params.schoolId}`, [updatedInvoice, ...invoices.filter((i) => i.id !== updatedInvoice.id)]);
  const receipts = readLocal<TuitionReceipt[]>(`${RECEIPTS_KEY}${params.schoolId}`, []);
  writeLocal(`${RECEIPTS_KEY}${params.schoolId}`, [receipt, ...receipts.filter((r) => r.id !== receipt.id)]);

  return { invoice: updatedInvoice, receipt, verificationSource: 'local' };
}

export async function adminManualSettleInvoice(params: {
  schoolId: string;
  invoice: TuitionInvoice;
  channel: TuitionPaymentChannel;
  paymentRef: string;
  payerName: string;
  issuedByName: string;
  existingReceipts: TuitionReceipt[];
}): Promise<{ invoice: TuitionInvoice; receipt: TuitionReceipt }> {
  const token = await getSupabaseAccessToken();
  if (token) {
    const response = await fetch('/api/tuition/manual-settle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        schoolId: params.schoolId,
        invoiceId: params.invoice.id,
        channel: params.channel,
        transRef: params.paymentRef || `MANUAL-${Date.now()}`,
        payerName: params.payerName,
        issuedByName: params.issuedByName,
      }),
    });
    const payload = (await response.json().catch(() => null)) as
      | { ok?: boolean; error?: string; message?: string; invoice?: Record<string, unknown>; receipt?: Record<string, unknown> }
      | null;
    if (!response.ok || !payload?.ok) {
      throw new Error(payload?.message || payload?.error || 'บันทึกรับชำระไม่สำเร็จ');
    }
    const updatedInvoice = payload.invoice ? mapInvoiceFromDb(payload.invoice) : { ...params.invoice, status: 'paid' as const };
    const receipt = payload.receipt ? mapReceiptFromDb(payload.receipt) : ({} as TuitionReceipt);
    const invoices = readLocal<TuitionInvoice[]>(`${INVOICES_KEY}${params.schoolId}`, []);
    writeLocal(`${INVOICES_KEY}${params.schoolId}`, [updatedInvoice, ...invoices.filter((i) => i.id !== updatedInvoice.id)]);
    const receipts = readLocal<TuitionReceipt[]>(`${RECEIPTS_KEY}${params.schoolId}`, []);
    writeLocal(`${RECEIPTS_KEY}${params.schoolId}`, [receipt, ...receipts.filter((r) => r.id !== receipt.id)]);
    return { invoice: updatedInvoice, receipt };
  }

  const now = new Date().toISOString();
  const receiptNo = generateOfficialReceiptNo(params.existingReceipts);
  const cleanRef = params.paymentRef.trim() || `CASH-${Date.now().toString().slice(-6)}`;
  const digest = await computeReceiptDigest({
    schoolId: params.schoolId,
    receiptNo,
    invoiceNo: params.invoice.invoiceNo,
    studentId: params.invoice.studentId,
    amountPaid: params.invoice.totalAmount,
    transRef: cleanRef,
  });

  const updatedInvoice: TuitionInvoice = {
    ...params.invoice,
    status: 'paid',
    paidAmount: params.invoice.totalAmount,
    paymentRef: cleanRef,
    paymentChannel: params.channel,
    paidAt: now,
    receiptNo,
    updatedAt: now,
  };

  const receipt: TuitionReceipt = {
    id: `rec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    schoolId: params.schoolId,
    invoiceId: params.invoice.id,
    receiptNo,
    studentId: params.invoice.studentId,
    studentName: params.invoice.studentName,
    gradeRoom: params.invoice.gradeRoom,
    payerName: params.payerName || 'ผู้ปกครอง',
    amountPaid: params.invoice.totalAmount,
    paymentChannel: params.channel,
    transRef: cleanRef,
    verificationMethod: 'admin_manual',
    verificationDigest: digest,
    issuedByName: params.issuedByName,
    issuedAt: now,
  };

  const invoices = readLocal<TuitionInvoice[]>(`${INVOICES_KEY}${params.schoolId}`, []);
  writeLocal(`${INVOICES_KEY}${params.schoolId}`, [updatedInvoice, ...invoices.filter((i) => i.id !== updatedInvoice.id)]);
  const receipts = readLocal<TuitionReceipt[]>(`${RECEIPTS_KEY}${params.schoolId}`, []);
  writeLocal(`${RECEIPTS_KEY}${params.schoolId}`, [receipt, ...receipts.filter((r) => r.id !== receipt.id)]);
  return { invoice: updatedInvoice, receipt };
}
