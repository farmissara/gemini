import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Plus,
  Printer,
  QrCode,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { BaseModal } from '../components/common/BaseModal';
import { PageHeader } from '../components/common/PageShell';
import { StatusBadge } from '../components/common/StatusBadge';
import { QrCodeMatrix } from '../components/QrCodeMatrix';
import { useToast } from '../components/common/ToastProvider';
import { buildPromptPayPayload, validatePromptPayPayload } from '../lib/promptpayQr';
import {
  adminManualSettleInvoice,
  createBatchTuitionInvoices,
  loadTuitionData,
  saveTuitionFeeStructure,
  verifyPromptPayPayment,
} from '../lib/tuitionStore';
import { useOrgTerminology } from '../hooks/useOrgTerminology';
import type {
  AppLanguage,
  PromptPayTargetType,
  Student,
  SystemConfig,
  TuitionFeeLineItem,
  TuitionFeeStructure,
  TuitionInvoice,
  TuitionPaymentChannel,
  TuitionReceipt,
} from '../types';

interface TuitionBillingViewProps {
  schoolId: string;
  students: Student[];
  systemConfig: SystemConfig;
  lang?: AppLanguage;
  mode?: 'admin' | 'parent';
  scopedStudentId?: string;
  currentUserName?: string;
}

export const TuitionBillingView: React.FC<TuitionBillingViewProps> = ({
  schoolId,
  students,
  systemConfig,
  lang = 'th',
  mode = 'admin',
  scopedStudentId,
  currentUserName = 'ผู้ใช้งาน',
}) => {
  const { terms: orgTerms, isSchool: isSchoolOrg } = useOrgTerminology(lang);
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [feeStructures, setFeeStructures] = useState<TuitionFeeStructure[]>([]);
  const [invoices, setInvoices] = useState<TuitionInvoice[]>([]);
  const [receipts, setReceipts] = useState<TuitionReceipt[]>([]);

  const [subTab, setSubTab] = useState<'invoices' | 'receipts' | 'fee_structures'>('invoices');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'paid' | 'overdue'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create Fee Structure Modal
  const [showStructureModal, setShowStructureModal] = useState(false);
  const [structTitle, setStructTitle] = useState(
    isSchoolOrg
      ? `ค่าบำรุงการศึกษา ภาคเรียนที่ ${systemConfig.currentSemester}/${systemConfig.academicYear}`
      : `ค่าธรรมเนียม/ค่าบริการ ${orgTerms.termSemesterLabel} ${systemConfig.currentSemester}/${systemConfig.academicYear}`
  );
  const [structGrade, setStructGrade] = useState('all');
  const [structDueDate, setStructDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [structTargetType, setStructTargetType] = useState<PromptPayTargetType>('tax_id');
  const [structTarget, setStructTarget] = useState('0994000123456');
  const [structAccountName, setStructAccountName] = useState(systemConfig.schoolNameTh || orgTerms.orgUnit);
  const [structItems, setStructItems] = useState<TuitionFeeLineItem[]>([
    {
      id: 'li_1',
      labelTh: isSchoolOrg ? 'ค่าเล่าเรียน / ค่าบำรุงการศึกษา' : 'ค่าธรรมเนียมหลัก / ค่าบริการ',
      amount: 3500,
    },
    {
      id: 'li_2',
      labelTh: isSchoolOrg ? 'ค่ากิจกรรมพัฒนาผู้เรียน & ประกันอุบัติเหตุ' : 'ค่ากิจกรรม / สวัสดิการเพิ่มเติม',
      amount: 650,
    },
  ]);

  // Batch Invoice Modal
  const [batchStructure, setBatchStructure] = useState<TuitionFeeStructure | null>(null);
  const [batchGradeFilter, setBatchGradeFilter] = useState('all');
  const [batchDiscount, setBatchDiscount] = useState('0');
  const [creatingBatch, setCreatingBatch] = useState(false);

  // Payment / PromptPay Auto-Verify Modal
  const [payingInvoice, setPayingInvoice] = useState<TuitionInvoice | null>(null);
  const [verifyTransRef, setVerifyTransRef] = useState('');
  const [verifyAmount, setVerifyAmount] = useState('');
  const [verifyPayerName, setVerifyPayerName] = useState(currentUserName);
  const [verifySlipText, setVerifySlipText] = useState('');
  const [verifyingPayment, setVerifyingPayment] = useState(false);

  // Admin Manual Settle Modal
  const [manualInvoice, setManualInvoice] = useState<TuitionInvoice | null>(null);
  const [manualChannel, setManualChannel] = useState<TuitionPaymentChannel>('bank_transfer');
  const [manualRef, setManualRef] = useState('');
  const [settlingManual, setSettlingManual] = useState(false);

  // Official e-Receipt Print Modal
  const [activeReceipt, setActiveReceipt] = useState<TuitionReceipt | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void loadTuitionData(schoolId, mode === 'parent' ? scopedStudentId : undefined)
      .then((res) => {
        if (!active) return;
        setFeeStructures(res.feeStructures);
        setInvoices(res.invoices);
        setReceipts(res.receipts);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [schoolId, mode, scopedStudentId]);

  const gradeOptions = useMemo(() => {
    const set = new Set<string>();
    students.forEach((s) => {
      if (s.gradeLevel) set.add(s.gradeLevel);
    });
    return Array.from(set).sort();
  }, [students]);

  const filteredInvoices = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return invoices
      .filter((inv) => {
        if (mode === 'parent' && scopedStudentId && inv.studentId !== scopedStudentId) return false;
        const effectiveStatus = inv.status === 'pending' && inv.dueDate < todayStr ? 'overdue' : inv.status;
        if (statusFilter !== 'all' && effectiveStatus !== statusFilter) return false;
        if (!searchQuery.trim()) return true;
        const q = searchQuery.trim().toLowerCase();
        return (
          inv.invoiceNo.toLowerCase().includes(q) ||
          inv.studentName.toLowerCase().includes(q) ||
          (inv.studentIdNumber || '').toLowerCase().includes(q) ||
          inv.titleTh.toLowerCase().includes(q)
        );
      })
      .slice(0, 200);
  }, [invoices, mode, scopedStudentId, statusFilter, searchQuery]);

  const filteredReceipts = useMemo(() => {
    return receipts.filter((r) => {
      if (mode === 'parent' && scopedStudentId && r.studentId !== scopedStudentId) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.trim().toLowerCase();
      return (
        r.receiptNo.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.transRef.toLowerCase().includes(q)
      );
    });
  }, [receipts, mode, scopedStudentId, searchQuery]);

  const stats = useMemo(() => {
    const baseInvoices =
      mode === 'parent' && scopedStudentId
        ? invoices.filter((i) => i.studentId === scopedStudentId)
        : invoices;
    const totalBilled = baseInvoices.reduce((acc, inv) => acc + inv.totalAmount, 0);
    const totalCollected = baseInvoices
      .filter((inv) => inv.status === 'paid')
      .reduce((acc, inv) => acc + inv.paidAmount, 0);
    const pendingCount = baseInvoices.filter((inv) => inv.status !== 'paid' && inv.status !== 'cancelled').length;
    const outstandingAmount = Math.max(0, totalBilled - totalCollected);
    return { totalBilled, totalCollected, pendingCount, outstandingAmount };
  }, [invoices, mode, scopedStudentId]);

  const handleSaveStructure = async () => {
    const validItems = structItems.filter((item) => item.labelTh.trim() && Number(item.amount) > 0);
    if (!structTitle.trim() || validItems.length === 0) {
      toast.error('กรุณากรอกชื่อรายการและยอดค่าธรรมเนียมอย่างน้อย 1 รายการ');
      return;
    }
    const sampleQr = buildPromptPayPayload({
      target: structTarget,
      targetType: structTargetType,
      amount: 100,
    });
    if (!sampleQr || !validatePromptPayPayload(sampleQr)) {
      toast.error('หมายเลข PromptPay ไม่ถูกต้อง (กรุณาตรวจสอบเบอร์ 10 หลัก หรือ Tax ID 13 หลัก)');
      return;
    }

    const totalAmount = validItems.reduce((sum, item) => sum + Number(item.amount), 0);
    const now = new Date().toISOString();
    const record: TuitionFeeStructure = {
      id: `fee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      titleTh: structTitle.trim(),
      academicYear: systemConfig.academicYear,
      semester: systemConfig.currentSemester,
      gradeLevel: structGrade,
      lineItems: validItems,
      totalAmount,
      promptpayTarget: structTarget.replace(/[^0-9]/g, ''),
      promptpayTargetType: structTargetType,
      promptpayAccountName: structAccountName.trim() || systemConfig.schoolNameTh,
      dueDate: structDueDate,
      active: true,
      createdAt: now,
      updatedAt: now,
    };

    await saveTuitionFeeStructure(record);
    setFeeStructures((prev) => [record, ...prev]);
    setShowStructureModal(false);
    toast.success(
      isSchoolOrg
        ? 'บันทึกโครงสร้างค่าเทอม & บัญชี PromptPay เรียบร้อยแล้ว'
        : 'บันทึกรูปแบบใบแจ้งหนี้ & บัญชี PromptPay เรียบร้อยแล้ว'
    );
  };

  const handleCreateBatchInvoices = async () => {
    if (!batchStructure) return;
    const targetGrade = batchGradeFilter === 'all' ? batchStructure.gradeLevel : batchGradeFilter;
    const targetStudents = students.filter((s) =>
      targetGrade === 'all' ? true : s.gradeLevel === targetGrade
    );
    if (targetStudents.length === 0) {
      toast.error(`ไม่พบ${orgTerms.member}ใน${orgTerms.group}ที่เลือก`);
      return;
    }
    setCreatingBatch(true);
    try {
      const created = await createBatchTuitionInvoices({
        schoolId,
        structure: batchStructure,
        students: targetStudents,
        existingInvoices: invoices,
        discountPerStudent: Number(batchDiscount) || 0,
      });
      if (created.length === 0) {
        toast.info(`${orgTerms.member}กลุ่มนี้ออกใบแจ้งหนี้สำหรับโครงสร้างนี้ครบแล้ว`);
      } else {
        setInvoices((prev) => [...created, ...prev]);
        toast.success(`ออกใบแจ้งหนี้สำเร็จ ${created.length} ฉบับ`);
      }
      setBatchStructure(null);
      setSubTab('invoices');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ออกใบแจ้งหนี้ไม่สำเร็จ');
    } finally {
      setCreatingBatch(false);
    }
  };

  const openPaymentModal = (inv: TuitionInvoice) => {
    setPayingInvoice(inv);
    setVerifyAmount(String(inv.totalAmount));
    setVerifyTransRef('');
    setVerifySlipText('');
    setVerifyPayerName(currentUserName);
  };

  const handleVerifyPromptPay = async () => {
    if (!payingInvoice) return;
    setVerifyingPayment(true);
    try {
      const result = await verifyPromptPayPayment({
        schoolId,
        invoice: payingInvoice,
        transRef: verifyTransRef,
        paidAmount: Number(verifyAmount),
        payerName: verifyPayerName,
        slipPayload: verifySlipText || undefined,
        existingReceipts: receipts,
      });
      setInvoices((prev) => [result.invoice, ...prev.filter((i) => i.id !== result.invoice.id)]);
      setReceipts((prev) => [result.receipt, ...prev.filter((r) => r.id !== result.receipt.id)]);
      setPayingInvoice(null);
      setActiveReceipt(result.receipt);
      toast.success(`ตรวจรับชำระเงินสำเร็จ ออกใบเสร็จ ${result.receipt.receiptNo}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'ตรวจสอบการชำระเงินไม่สำเร็จ');
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handleManualSettle = async () => {
    if (!manualInvoice) return;
    setSettlingManual(true);
    try {
      const result = await adminManualSettleInvoice({
        schoolId,
        invoice: manualInvoice,
        channel: manualChannel,
        paymentRef: manualRef,
        payerName: `${orgTerms.guardian} (ชำระหน้าเคาน์เตอร์ / โอนธนาคาร)`,
        issuedByName: currentUserName,
        existingReceipts: receipts,
      });
      setInvoices((prev) => [result.invoice, ...prev.filter((i) => i.id !== result.invoice.id)]);
      setReceipts((prev) => [result.receipt, ...prev.filter((r) => r.id !== result.receipt.id)]);
      setManualInvoice(null);
      setActiveReceipt(result.receipt);
      toast.success(`บันทึกชำระเงินและออกใบเสร็จ ${result.receipt.receiptNo} สำเร็จ`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'บันทึกรับชำระไม่สำเร็จ');
    } finally {
      setSettlingManual(false);
    }
  };

  return (
    <div className="space-y-4">
      {mode === 'admin' && (
        <PageHeader
          title={
            isSchoolOrg
              ? 'ระบบจัดเก็บค่าเทอม & ใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt)'
              : `${orgTerms.billingTitle} · ระบบเรียกเก็บเงิน`
          }
          description="ออกใบแจ้งหนี้ PromptPay QR แบบระบุยอดอัตโนมัติ ตรวจสลิปและออกใบเสร็จรับเงินเลขที่ REC-YYYYMM-XXXX"
          actions={
            <button
              type="button"
              onClick={() => setShowStructureModal(true)}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>{isSchoolOrg ? 'สร้างอัตราค่าเทอม & PromptPay' : 'สร้างรายการเรียกเก็บ & PromptPay'}</span>
            </button>
          }
        />
      )}

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]">
          <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">ยอดเรียกเก็บทั้งหมด</div>
          <div className="text-xl font-bold text-[var(--color-text-title)] mt-1 tabular-nums">
            ฿{stats.totalBilled.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]">
          <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">ชำระแล้ว</div>
          <div className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            ฿{stats.totalCollected.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]">
          <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">ยอดค้างชำระ</div>
          <div className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            ฿{stats.outstandingAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)]">
          <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">ใบแจ้งหนี้รอชำระ</div>
          <div className="text-xl font-bold text-[var(--color-text-title)] mt-1 tabular-nums">
            {stats.pendingCount} รายการ
          </div>
        </div>
      </div>

      {/* Navigation & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="seg-tab-group overflow-x-auto">
          <button
            type="button"
            onClick={() => setSubTab('invoices')}
            data-active={subTab === 'invoices'}
            className="seg-tab-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{isSchoolOrg ? 'ใบแจ้งหนี้ค่าเทอม' : 'ใบแจ้งหนี้'} ({filteredInvoices.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('receipts')}
            data-active={subTab === 'receipts'}
            className="seg-tab-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>ใบเสร็จรับเงิน e-Receipt ({filteredReceipts.length})</span>
          </button>
          {mode === 'admin' && (
            <button
              type="button"
              onClick={() => setSubTab('fee_structures')}
              data-active={subTab === 'fee_structures'}
              className="seg-tab-btn px-3.5 py-1.5 text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isSchoolOrg ? 'โครงสร้างค่าเทอม' : 'รูปแบบรายการเรียกเก็บ'} ({feeStructures.length})</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'invoices' && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-2 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-xs font-medium text-[var(--color-text-title)]"
            >
              <option value="all">ทุกสถานะ</option>
              <option value="pending">รอชำระ</option>
              <option value="paid">ชำระแล้ว</option>
              <option value="overdue">เลยกำหนด</option>
            </select>
          )}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`ค้นหาเลขที่เอกสาร / ชื่อ${orgTerms.member}...`}
              className="pl-8 pr-3 py-2 rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] text-xs text-[var(--color-text-title)] w-56"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)]">
          กำลังโหลดข้อมูลใบแจ้งหนี้และใบเสร็จ...
        </div>
      ) : null}

      {/* TAB 1: Invoices */}
      {!loading && subTab === 'invoices' && (
        <div className="space-y-2.5">
          {filteredInvoices.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center space-y-2">
              <FileText className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
              <div className="text-sm font-bold text-[var(--color-text-title)]">
                {isSchoolOrg ? 'ยังไม่มีใบแจ้งหนี้ค่าเทอม' : 'ยังไม่มีใบแจ้งหนี้'}
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {mode === 'admin'
                  ? `กด "${isSchoolOrg ? 'สร้างอัตราค่าเทอม & PromptPay' : 'สร้างรายการเรียกเก็บ & PromptPay'}" เพื่อกำหนดรายการและออกบิลให้${orgTerms.member}เป็นชุด`
                  : `ไม่พบใบแจ้งหนี้ค้างชำระสำหรับ${isSchoolOrg ? 'บุตรหลานของคุณ' : orgTerms.member}`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredInvoices.map((inv) => {
                const receiptForInv = receipts.find((r) => r.invoiceId === inv.id || r.receiptNo === inv.receiptNo);
                const isOverdue = inv.status === 'pending' && inv.dueDate < new Date().toISOString().slice(0, 10);
                return (
                  <div
                    key={inv.id}
                    className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono font-bold text-[var(--color-primary)]">
                          {inv.invoiceNo}
                        </span>
                        <StatusBadge
                          status={inv.status === 'paid' ? 'success' : isOverdue ? 'danger' : 'warning'}
                          label={inv.status === 'paid' ? 'ชำระแล้ว' : isOverdue ? 'เกินกำหนดชำระ' : 'รอชำระเงิน'}
                        />
                        <span className="text-[11px] text-[var(--color-text-muted)]">
                          กำหนดชำระ {inv.dueDate}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[var(--color-text-title)]">
                        {inv.studentName}{' '}
                        <span className="text-xs font-normal text-[var(--color-text-muted)]">
                          ({inv.gradeRoom || '-'}) • {inv.titleTh}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-[11px] text-[var(--color-text-muted)]">
                        {inv.lineItems.map((item) => (
                          <span key={item.id} className="px-2 py-0.5 rounded-lg bg-[var(--color-muted-bg)]">
                            {item.labelTh}: ฿{Number(item.amount).toLocaleString('th-TH')}
                          </span>
                        ))}
                        {inv.discountAmount > 0 && (
                          <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                            ส่วนลด: -฿{inv.discountAmount.toLocaleString('th-TH')}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div className="text-[11px] text-[var(--color-text-muted)]">ยอดสุทธิ</div>
                        <div className="text-lg font-bold text-[var(--color-text-title)] tabular-nums">
                          ฿{inv.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                        </div>
                      </div>

                      {inv.status !== 'paid' ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openPaymentModal(inv)}
                            className="px-3.5 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>ชำระ PromptPay QR</span>
                          </button>
                          {mode === 'admin' && (
                            <button
                              type="button"
                              onClick={() => {
                                setManualInvoice(inv);
                                setManualRef('');
                              }}
                              className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-muted-bg)] text-xs font-semibold text-[var(--color-text-title)] cursor-pointer"
                            >
                              รับชำระเคาน์เตอร์
                            </button>
                          )}
                        </div>
                      ) : receiptForInv ? (
                        <button
                          type="button"
                          onClick={() => setActiveReceipt(receiptForInv)}
                          className="px-3.5 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          <span>ดูใบเสร็จ {receiptForInv.receiptNo}</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Official e-Receipts */}
      {!loading && subTab === 'receipts' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredReceipts.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)]">
              ยังไม่มีใบเสร็จรับเงินอิเล็กทรอนิกส์ในระบบ
            </div>
          ) : (
            filteredReceipts.map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] flex items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {rec.receiptNo}
                    </span>
                    <StatusBadge
                      status="success"
                      label={
                        rec.verificationMethod === 'promptpay_auto'
                          ? 'PromptPay Auto-Verify'
                          : rec.verificationMethod === 'gateway_webhook'
                            ? 'Gateway Webhook'
                            : 'Admin Verified'
                      }
                    />
                  </div>
                  <div className="text-sm font-bold text-[var(--color-text-title)]">
                    {rec.studentName} ({rec.gradeRoom || '-'})
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">
                    อ้างอิงสลิป: {rec.transRef} • วันที่ {rec.issuedAt.slice(0, 10)}
                  </div>
                </div>
                <div className="text-right space-y-1.5">
                  <div className="text-base font-bold text-[var(--color-text-title)] tabular-nums">
                    ฿{rec.amountPaid.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveReceipt(rec)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-white text-[11px] font-bold flex items-center gap-1 ml-auto cursor-pointer"
                  >
                    <Printer className="w-3 h-3" />
                    <span>พิมพ์ e-Receipt</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: Fee Structures (Admin only) */}
      {!loading && mode === 'admin' && subTab === 'fee_structures' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {feeStructures.length === 0 ? (
            <div className="md:col-span-2 p-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] text-center text-xs text-[var(--color-text-muted)]">
              ยังไม่มี{isSchoolOrg ? 'โครงสร้างค่าเทอม' : 'รูปแบบรายการเรียกเก็บ'} กดปุ่ม &ldquo;{isSchoolOrg ? 'สร้างอัตราค่าเทอม & PromptPay' : 'สร้างรายการเรียกเก็บ & PromptPay'}&rdquo; ด้านบนเพื่อเริ่มต้น
            </div>
          ) : (
            feeStructures.map((st) => (
              <div
                key={st.id}
                className="p-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-[var(--color-text-title)]">{st.titleTh}</div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">
                      {orgTerms.termYearLabel} {st.academicYear} {orgTerms.termSemesterLabel} {st.semester} • {orgTerms.group}:{' '}
                      {st.gradeLevel === 'all' ? `ทุก${orgTerms.group}` : st.gradeLevel}
                    </div>
                  </div>
                  <div className="text-base font-bold text-[var(--color-primary)] tabular-nums">
                    ฿{st.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                  </div>
                </div>
                <div className="space-y-1 text-xs text-[var(--color-text-body)]">
                  {st.lineItems.map((li) => (
                    <div key={li.id} className="flex justify-between">
                      <span>{li.labelTh}</span>
                      <span className="tabular-nums">฿{li.amount.toLocaleString('th-TH')}</span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-[var(--color-border)] flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-[var(--color-text-muted)]">
                    PromptPay: {st.promptpayTarget} ({st.promptpayAccountName})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setBatchStructure(st);
                      setBatchGradeFilter(st.gradeLevel);
                      setBatchDiscount('0');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
                  >
                    ออกใบแจ้งหนี้{orgTerms.member}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* MODAL 1: Create Fee Structure */}
      <BaseModal
        isOpen={showStructureModal}
        onClose={() => setShowStructureModal(false)}
        maxWidthClass="max-w-lg"
        title={isSchoolOrg ? 'สร้างโครงสร้างค่าเทอม & บัญชี PromptPay' : 'สร้างรายการเรียกเก็บ & บัญชี PromptPay'}
        subtitle="กำหนดรายการค่าธรรมเนียมและบัญชีพร้อมเพย์สำหรับสร้าง QR Code อัตโนมัติ"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowStructureModal(false)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => void handleSaveStructure()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer"
            >
              บันทึกโครงสร้างค่าเทอม
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">ชื่อรายการค่าธรรมเนียม</label>
            <input
              type="text"
              value={structTitle}
              onChange={(e) => setStructTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">{orgTerms.group}เป้าหมาย</label>
              <select
                value={structGrade}
                onChange={(e) => setStructGrade(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <option value="all">ทุก{orgTerms.group}</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">วันครบกำหนดชำระ</label>
              <input
                type="date"
                value={structDueDate}
                onChange={(e) => setStructDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">ประเภทบัญชี PromptPay</label>
              <select
                value={structTargetType}
                onChange={(e) => setStructTargetType(e.target.value as PromptPayTargetType)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <option value="tax_id">เลขประจำตัวผู้เสียภาษี (13 หลัก)</option>
                <option value="phone">เบอร์โทรศัพท์ (10 หลัก)</option>
                <option value="national_id">เลขบัตรประชาชน (13 หลัก)</option>
                <option value="e_wallet">e-Wallet ID (15 หลัก)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">หมายเลข PromptPay {orgTerms.orgUnit}</label>
              <input
                type="text"
                value={structTarget}
                onChange={(e) => setStructTarget(e.target.value)}
                placeholder="0994000123456 หรือ 0812345678"
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">ชื่อบัญชีรับเงินที่แสดงบน QR</label>
            <input
              type="text"
              value={structAccountName}
              onChange={(e) => setStructAccountName(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold">รายการค่าใช้จ่าย</span>
              <button
                type="button"
                onClick={() =>
                  setStructItems((prev) => [
                    ...prev,
                    { id: `li_${Date.now()}`, labelTh: 'ค่าธรรมเนียมเพิ่มเติม', amount: 500 },
                  ])
                }
                className="text-[var(--color-primary)] font-bold cursor-pointer"
              >
                + เพิ่มรายการ
              </button>
            </div>
            {structItems.map((item, idx) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={item.labelTh}
                  onChange={(e) =>
                    setStructItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, labelTh: e.target.value } : row))
                    )
                  }
                  className="col-span-8 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]"
                />
                <input
                  type="number"
                  value={item.amount}
                  onChange={(e) =>
                    setStructItems((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, amount: Number(e.target.value) || 0 } : row))
                    )
                  }
                  className="col-span-4 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-right tabular-nums"
                />
              </div>
            ))}
          </div>
        </div>
      </BaseModal>

      {/* MODAL 2: Batch Issue Invoices */}
      <BaseModal
        isOpen={Boolean(batchStructure)}
        onClose={() => setBatchStructure(null)}
        maxWidthClass="max-w-md"
        title={`ออกใบแจ้งหนี้ให้${orgTerms.member}เป็นชุด`}
        subtitle={batchStructure?.titleTh}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBatchStructure(null)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={creatingBatch}
              onClick={() => void handleCreateBatchInvoices()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {creatingBatch ? 'กำลังออกใบแจ้งหนี้...' : 'ยืนยันออกใบแจ้งหนี้'}
            </button>
          </div>
        }
      >
        {batchStructure && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">เลือกกลุ่ม{orgTerms.member}</label>
              <select
                value={batchGradeFilter}
                onChange={(e) => setBatchGradeFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <option value="all">{orgTerms.memberPlural}ทั้งหมด ({students.length} คน)</option>
                {gradeOptions.map((g) => (
                  <option key={g} value={g}>
                    {orgTerms.group} {g} ({students.filter((s) => s.gradeLevel === g).length} คน)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">ส่วนลด / สนับสนุนต่อคน (บาท)</label>
              <input
                type="number"
                value={batchDiscount}
                onChange={(e) => setBatchDiscount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
            <div className="p-3 rounded-xl bg-[var(--color-muted-bg)] flex justify-between font-bold">
              <span>ยอดเรียกเก็บสุทธิต่อคน</span>
              <span>
                ฿{Math.max(0, batchStructure.totalAmount - (Number(batchDiscount) || 0)).toLocaleString('th-TH', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        )}
      </BaseModal>

      {/* MODAL 3: PromptPay QR & Auto-Verify Slip */}
      <BaseModal
        isOpen={Boolean(payingInvoice)}
        onClose={() => setPayingInvoice(null)}
        maxWidthClass="max-w-lg"
        title="ชำระด้วย PromptPay QR & ตรวจสลิปอัตโนมัติ"
        subtitle={payingInvoice ? `${payingInvoice.invoiceNo} • ${payingInvoice.studentName}` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPayingInvoice(null)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ปิด
            </button>
            <button
              type="button"
              disabled={verifyingPayment}
              onClick={() => void handleVerifyPromptPay()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{verifyingPayment ? 'กำลังตรวจสอบสลิป...' : 'ยืนยัน & ออก e-Receipt ทันที'}</span>
            </button>
          </div>
        }
      >
        {payingInvoice && (
          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-[var(--color-muted-bg)] border border-[var(--color-border)] flex flex-col sm:flex-row items-center gap-4">
              <QrCodeMatrix
                value={
                  payingInvoice.promptpayPayload ||
                  buildPromptPayPayload({
                    target: payingInvoice.promptpayTarget || '0994000123456',
                    targetType: payingInvoice.promptpayTargetType,
                    amount: payingInvoice.totalAmount,
                    reference: payingInvoice.invoiceNo,
                  })
                }
                size={156}
                label={`PromptPay QR ${payingInvoice.invoiceNo}`}
              />
              <div className="space-y-1.5 text-center sm:text-left">
                <div className="text-[11px] font-semibold text-[var(--color-primary)]">
                  Thai QR Payment (EMVCo Standard)
                </div>
                <div className="text-lg font-bold text-[var(--color-text-title)] tabular-nums">
                  ยอดชำระ ฿{payingInvoice.totalAmount.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)]">
                  บัญชีปลายทาง: {payingInvoice.promptpayAccountName || systemConfig.schoolNameTh}
                </div>
                <div className="text-[11px] font-mono text-[var(--color-text-muted)]">
                  PromptPay ID: {payingInvoice.promptpayTarget || '0994000123456'}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold mb-1">
                  เลขอ้างอิงรายการจากสลิปธนาคาร (Transaction Ref) *
                </label>
                <input
                  type="text"
                  value={verifyTransRef}
                  onChange={(e) => setVerifyTransRef(e.target.value)}
                  placeholder="เช่น 202612040091827345"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">จำนวนเงินที่โอน (บาท)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={verifyAmount}
                    onChange={(e) => setVerifyAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">ชื่อผู้โอน / {orgTerms.guardian}</label>
                  <input
                    type="text"
                    value={verifyPayerName}
                    onChange={(e) => setVerifyPayerName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">
                  รหัส Mini-QR บนสลิป (ถ้ามี — สำหรับตรวจสอบอัตโนมัติกับ Slip API)
                </label>
                <input
                  type="text"
                  value={verifySlipText}
                  onChange={(e) => setVerifySlipText(e.target.value)}
                  placeholder="วางข้อความ QR สลิปธนาคาร (ไม่บังคับ)"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] font-mono"
                />
              </div>
            </div>
          </div>
        )}
      </BaseModal>

      {/* MODAL 4: Admin Manual Settle */}
      <BaseModal
        isOpen={Boolean(manualInvoice)}
        onClose={() => setManualInvoice(null)}
        maxWidthClass="max-w-md"
        title="บันทึกรับชำระเงินหน้าเคาน์เตอร์ / โอนธนาคาร"
        subtitle={manualInvoice ? `${manualInvoice.invoiceNo} • ${manualInvoice.studentName}` : undefined}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setManualInvoice(null)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={settlingManual}
              onClick={() => void handleManualSettle()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {settlingManual ? 'กำลังบันทึก...' : 'ออกใบเสร็จรับเงิน'}
            </button>
          </div>
        }
      >
        {manualInvoice && (
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">ช่องทางรับชำระ</label>
              <select
                value={manualChannel}
                onChange={(e) => setManualChannel(e.target.value as TuitionPaymentChannel)}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              >
                <option value="bank_transfer">โอนเข้าบัญชีธนาคาร{orgTerms.orgUnit}</option>
                <option value="cash">เงินสดหน้าห้องการเงิน</option>
                <option value="promptpay_qr">PromptPay QR</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">เลขที่อ้างอิง / เลขที่หลักฐาน</label>
              <input
                type="text"
                value={manualRef}
                onChange={(e) => setManualRef(e.target.value)}
                placeholder="เช่น BANK-88412 หรือเว้นว่างเพื่อสร้างอัตโนมัติ"
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]"
              />
            </div>
          </div>
        )}
      </BaseModal>

      {/* MODAL 5: Official e-Receipt Print Preview */}
      <BaseModal
        isOpen={Boolean(activeReceipt)}
        onClose={() => setActiveReceipt(null)}
        maxWidthClass="max-w-lg"
        title="ใบเสร็จรับเงินอิเล็กทรอนิกส์ (Official e-Receipt)"
        subtitle={activeReceipt?.receiptNo}
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setActiveReceipt(null)}
              className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
            >
              ปิด
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-xl bg-[var(--color-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>พิมพ์ / บันทึกเป็น PDF</span>
            </button>
          </div>
        }
      >
        {activeReceipt && (
          <div className="p-5 rounded-2xl border border-[var(--color-border)] bg-white text-slate-900 space-y-4 text-xs">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="text-base font-bold text-slate-900">{systemConfig.schoolNameTh}</div>
                <div className="text-[11px] text-slate-500">
                  {isSchoolOrg ? 'ใบเสร็จรับเงินค่าบำรุงการศึกษา (e-Receipt)' : 'ใบเสร็จรับเงินอิเล็กทรอนิกส์ (e-Receipt)'}
                </div>
              </div>
              <div className="text-right">
                <div className="text-sm font-mono font-bold text-emerald-700">{activeReceipt.receiptNo}</div>
                <div className="text-[11px] text-slate-500">
                  วันที่ออก: {new Date(activeReceipt.issuedAt).toLocaleString('th-TH')}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500">ได้รับเงินจาก: </span>
                <span className="font-semibold">{activeReceipt.payerName}</span>
              </div>
              <div>
                <span className="text-slate-500">{orgTerms.member}: </span>
                <span className="font-semibold">
                  {activeReceipt.studentName} ({activeReceipt.gradeRoom || '-'})
                </span>
              </div>
              <div>
                <span className="text-slate-500">ช่องทางชำระ: </span>
                <span className="font-semibold">{activeReceipt.paymentChannel}</span>
              </div>
              <div>
                <span className="text-slate-500">อ้างอิงธุรกรรม: </span>
                <span className="font-mono font-semibold">{activeReceipt.transRef}</span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-800 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>ยอดรับชำระทั้งสิ้น</span>
              </div>
              <div className="text-lg font-bold text-emerald-900 tabular-nums">
                ฿{activeReceipt.amountPaid.toLocaleString('th-TH', { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200">
              <div className="space-y-1">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>ลายเซ็นดิจิทัลยืนยันความถูกต้อง (SHA-256 Digest)</span>
                </div>
                <div className="text-[10px] font-mono text-slate-500 break-all">
                  {activeReceipt.verificationDigest}
                </div>
                <div className="text-[11px] text-slate-500">ผู้ออกใบเสร็จ: {activeReceipt.issuedByName}</div>
              </div>
              <QrCodeMatrix
                value={`${typeof window !== 'undefined' ? window.location.origin : ''}/api/tuition/receipts/${encodeURIComponent(activeReceipt.receiptNo)}/verify`}
                size={84}
                label={`Verify ${activeReceipt.receiptNo}`}
              />
            </div>
          </div>
        )}
      </BaseModal>
    </div>
  );
};
