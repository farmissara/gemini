import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { DEFAULT_CENTRAL_EXAM_PACKS, LEARNING_STRANDS } from '../data/examQuestionBanks';
import {
  buildCentralExamCsvTemplate,
  deleteCentralExamPack,
  fetchAllAuditEntitlements,
  fetchCentralExamPacks,
  getStrandMeta,
  parseExamQuestionsCsvOrJson,
  revokeExamEntitlement,
  sortCentralExamPacks,
  syncMissingDefaultCentralExamPacksToSupabase,
  upsertCentralExamPack,
  verifyExamEntitlement,
} from '../lib/centralExamBank';
import type {
  CentralExamPack,
  LearningStrandId,
  QuizQuestion,
  SchoolExamEntitlement,
} from '../types';
import { BaseModal } from '../components/common/BaseModal';
import { StatusBadge } from '../components/common/StatusBadge';

export const SuperAdminCentralExamManager: React.FC = () => {
  const [subTab, setSubTab] = useState<'packs' | 'audit'>('packs');
  const [packs, setPacks] = useState<CentralExamPack[]>(() => sortCentralExamPacks(DEFAULT_CENTRAL_EXAM_PACKS));
  const [entitlements, setEntitlements] = useState<SchoolExamEntitlement[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [strandFilter, setStrandFilter] = useState<LearningStrandId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [auditFilter, setAuditFilter] = useState<'all' | 'pending_audit' | 'verified' | 'revoked'>('all');

  const [editingPack, setEditingPack] = useState<CentralExamPack | null>(null);
  const [importText, setImportText] = useState('');
  const [revokeTarget, setRevokeTarget] = useState<SchoolExamEntitlement | null>(null);
  const [revokeReason, setRevokeReason] = useState('สลิปไม่ถูกต้องหรือไม่พบยอดโอน');

  const loadData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [loadedPacks, loadedEntitlements] = await Promise.all([
        fetchCentralExamPacks(),
        fetchAllAuditEntitlements().catch(() => [] as SchoolExamEntitlement[]),
      ]);
      setPacks(loadedPacks.length > 0 ? loadedPacks : sortCentralExamPacks(DEFAULT_CENTRAL_EXAM_PACKS));
      setEntitlements(loadedEntitlements);
    } catch (err) {
      setPacks(sortCentralExamPacks(DEFAULT_CENTRAL_EXAM_PACKS));
      setErrorMsg(err instanceof Error ? err.message : 'ไม่สามารถโหลดคลังข้อสอบกลางจากฐานข้อมูลได้ (กำลังแสดงชุดข้อมูลเริ่มต้น)');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredPacks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return packs.filter((pack) => {
      if (strandFilter !== 'all' && pack.strand !== strandFilter) return false;
      if (statusFilter !== 'all' && pack.status !== statusFilter) return false;
      if (!q) return true;
      return (
        pack.titleTh.toLowerCase().includes(q) ||
        pack.titleEn.toLowerCase().includes(q) ||
        pack.gradeLevel.toLowerCase().includes(q) ||
        pack.descriptionTh.toLowerCase().includes(q)
      );
    });
  }, [packs, searchQuery, strandFilter, statusFilter]);

  const filteredEntitlements = useMemo(() => {
    return entitlements.filter((item) => {
      if (auditFilter === 'all') return true;
      return (item.auditStatus || 'pending_audit') === auditFilter;
    });
  }, [entitlements, auditFilter]);

  const handleSyncBuiltIn = async () => {
    setSyncing(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await syncMissingDefaultCentralExamPacksToSupabase(packs);
      setPacks(res.packs);
      setNoticeMsg(
        res.insertedCount > 0
          ? `ซิงค์ชุดข้อสอบมาตรฐานเพิ่ม ${res.insertedCount} ชุดสำเร็จ`
          : 'ชุดข้อสอบมาตรฐานทั้งหมดซิงค์ครบถ้วนแล้ว'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ซิงค์ชุดข้อสอบไม่สำเร็จ');
    } finally {
      setSyncing(false);
    }
  };

  const openNewPackModal = () => {
    const now = new Date().toISOString();
    setEditingPack({
      id: `central-pack-${Date.now()}`,
      titleTh: '',
      titleEn: '',
      strand: 'math',
      gradeLevel: 'ม.1 - ม.3',
      descriptionTh: '',
      pricingType: 'free',
      priceThb: 0,
      status: 'draft',
      questions: [],
      createdBy: 'Super Admin',
      createdAt: now,
      updatedAt: now,
    });
    setImportText('');
  };

  const handleImportQuestions = () => {
    if (!editingPack || !importText.trim()) return;
    try {
      const parsed = parseExamQuestionsCsvOrJson(importText, editingPack.strand, editingPack.gradeLevel);
      if (parsed.length === 0) {
        setErrorMsg('ไม่พบข้อสอบที่นำเข้าได้ กรุณาตรวจสอบรูปแบบ CSV หรือ JSON');
        return;
      }
      setEditingPack((prev) =>
        prev ? { ...prev, questions: [...prev.questions, ...parsed] } : prev
      );
      setImportText('');
      setNoticeMsg(`เพิ่มข้อสอบ ${parsed.length} ข้อเข้าสู่แบบร่างแล้ว`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'นำเข้าข้อสอบไม่สำเร็จ');
    }
  };

  const handleDownloadCsvTemplate = () => {
    const csv = buildCentralExamCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'central_exam_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSavePack = async () => {
    if (!editingPack) return;
    if (!editingPack.titleTh.trim()) {
      setErrorMsg('กรุณาระบุชื่อชุดข้อสอบภาษาไทย');
      return;
    }
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const result = await upsertCentralExamPack({
        ...editingPack,
        titleTh: editingPack.titleTh.trim(),
        titleEn: editingPack.titleEn.trim() || editingPack.titleTh.trim(),
        questionCount: editingPack.questions.length,
      });
      setPacks(sortCentralExamPacks(result.packs));
      setEditingPack(null);
      setNoticeMsg('บันทึกชุดข้อสอบกลางเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'บันทึกชุดข้อสอบไม่สำเร็จ');
    }
  };

  const handleDeletePack = async (packId: string) => {
    setErrorMsg(null);
    try {
      const result = await deleteCentralExamPack(packId);
      setPacks(sortCentralExamPacks(result.packs));
      setNoticeMsg('ลบชุดข้อสอบเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ลบชุดข้อสอบไม่สำเร็จ');
    }
  };

  const handleVerifyEntitlement = async (item: SchoolExamEntitlement) => {
    setErrorMsg(null);
    try {
      const updated = await verifyExamEntitlement(item.schoolId, item.packId, 'Super Admin');
      if (updated) {
        setEntitlements((prev) =>
          prev.map((row) => (row.id === item.id ? updated : row))
        );
      }
      setNoticeMsg('ยืนยันสลิปและการรับสิทธิ์เรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'ยืนยันสิทธิ์ไม่สำเร็จ');
    }
  };

  const handleConfirmRevoke = async () => {
    if (!revokeTarget) return;
    setErrorMsg(null);
    try {
      const updated = await revokeExamEntitlement(
        revokeTarget.schoolId,
        revokeTarget.packId,
        'Super Admin',
        revokeReason.trim() || 'ยกเลิกสิทธิ์โดยผู้ดูแลระบบส่วนกลาง'
      );
      if (updated) {
        setEntitlements((prev) =>
          prev.map((row) => (row.id === revokeTarget.id ? updated : row))
        );
      }
      setRevokeTarget(null);
      setNoticeMsg('เพิกถอนสิทธิ์ชุดข้อสอบเรียบร้อยแล้ว');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'เพิกถอนสิทธิ์ไม่สำเร็จ');
    }
  };

  const addEmptyQuestion = () => {
    if (!editingPack) return;
    const strandMeta = getStrandMeta(editingPack.strand);
    const nextQ: QuizQuestion = {
      id: `q-${Date.now()}-${editingPack.questions.length + 1}`,
      strand: editingPack.strand,
      subject: strandMeta.nameTh,
      gradeLevel: editingPack.gradeLevel,
      category: 'standard_exam',
      questionTh: '',
      questionEn: '',
      options: ['ตัวเลือก ก', 'ตัวเลือก ข', 'ตัวเลือก ค', 'ตัวเลือก ง'],
      correctIndex: 0,
      explanationTh: '',
      points: 100,
    };
    setEditingPack({
      ...editingPack,
      questions: [...editingPack.questions, nextQ],
    });
  };

  return (
    <div className="rounded-xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-[var(--color-text-title)] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            จัดการคลังข้อสอบกลาง 8 กลุ่มสาระ (Central Exam Bank)
          </h3>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
            เผยแพร่ชุดข้อสอบมาตรฐานฟรี/จำหน่าย นำเข้าข้อสอบจาก CSV/JSON และตรวจสลิปการรับสิทธิ์ของโรงเรียน
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('packs')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              subTab === 'packs'
                ? 'bg-indigo-600 text-white'
                : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border border-[var(--color-border)]'
            }`}
          >
            ชุดข้อสอบ ({packs.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              subTab === 'audit'
                ? 'bg-indigo-600 text-white'
                : 'bg-[var(--color-card-subtle)] text-[var(--color-text-body)] border border-[var(--color-border)]'
            }`}
          >
            ตรวจสลิป / สิทธิ์ ({entitlements.length})
          </button>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            รีเฟรช
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
          {errorMsg}
        </div>
      )}
      {noticeMsg && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 dark:border-emerald-800 px-3 py-2 text-xs text-emerald-800 dark:text-emerald-300">
          {noticeMsg}
        </div>
      )}

      {subTab === 'packs' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ค้นหาชื่อชุดข้อสอบ หรือระดับชั้น..."
                  className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
                />
              </div>
              <select
                value={strandFilter}
                onChange={(e) => setStrandFilter(e.target.value as LearningStrandId | 'all')}
                className="px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
              >
                <option value="all">ทุกกลุ่มสาระ (8 สาระ)</option>
                {LEARNING_STRANDS.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.code}] {s.nameTh}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
                className="px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
              >
                <option value="all">ทุกสถานะ</option>
                <option value="published">เผยแพร่แล้ว</option>
                <option value="draft">แบบร่าง</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleSyncBuiltIn}
                disabled={syncing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] disabled:opacity-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {syncing ? 'กำลังซิงค์...' : 'ซิงค์ชุดมาตรฐานเข้า DB'}
              </button>
              <button
                type="button"
                onClick={openNewPackModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                สร้างชุดข้อสอบใหม่
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[var(--color-border)] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--color-card-subtle)] text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
                  <th className="py-2.5 px-3 font-semibold">ชุดข้อสอบ</th>
                  <th className="py-2.5 px-3 font-semibold">กลุ่มสาระ</th>
                  <th className="py-2.5 px-3 font-semibold">ระดับชั้น</th>
                  <th className="py-2.5 px-3 font-semibold">จำนวนข้อ</th>
                  <th className="py-2.5 px-3 font-semibold">ราคา</th>
                  <th className="py-2.5 px-3 font-semibold">สถานะ</th>
                  <th className="py-2.5 px-3 font-semibold text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredPacks.slice(0, 40).map((pack) => {
                  const strandMeta = getStrandMeta(pack.strand);
                  const count = pack.questionCount ?? pack.questions.length;
                  return (
                    <tr key={pack.id} className="hover:bg-[var(--color-card-subtle)]/60">
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-[var(--color-text-title)]">{pack.titleTh}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)] line-clamp-1">{pack.descriptionTh}</div>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{strandMeta.nameTh}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">{pack.gradeLevel}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap font-semibold">{count} ข้อ</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {pack.pricingType === 'free' ? (
                          <StatusBadge tone="success" label="ฟรี" />
                        ) : (
                          <span className="font-semibold text-amber-600 dark:text-amber-400">
                            ฿{pack.priceThb.toLocaleString()}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <StatusBadge
                          tone={pack.status === 'published' ? 'info' : 'neutral'}
                          label={pack.status === 'published' ? 'เผยแพร่' : 'แบบร่าง'}
                        />
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPack({ ...pack, questions: [...(pack.questions || [])] });
                              setImportText('');
                            }}
                            className="p-1.5 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] cursor-pointer"
                            title="แก้ไข"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeletePack(pack.id)}
                            className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-900 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-rose-600 cursor-pointer"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredPacks.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-[var(--color-text-muted)]">
                      ไม่พบชุดข้อสอบที่ตรงกับเงื่อนไข
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {filteredPacks.length > 40 && (
            <p className="text-[11px] text-[var(--color-text-muted)]">
              แสดง 40 ชุดแรกจากทั้งหมด {filteredPacks.length} ชุด (ใช้ช่องค้นหาหรือตัวกรองเพื่อดูเฉพาะรายการ)
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={auditFilter}
              onChange={(e) => setAuditFilter(e.target.value as 'all' | 'pending_audit' | 'verified' | 'revoked')}
              className="px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
            >
              <option value="all">ทุกสถานะการตรวจสลิป</option>
              <option value="pending_audit">รอตรวจสอบ</option>
              <option value="verified">ยืนยันแล้ว</option>
              <option value="revoked">เพิกถอนสิทธิ์</option>
            </select>
          </div>

          <div className="overflow-x-auto border border-[var(--color-border)] rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[var(--color-card-subtle)] text-[var(--color-text-muted)] border-b border-[var(--color-border)]">
                  <th className="py-2.5 px-3 font-semibold">โรงเรียน</th>
                  <th className="py-2.5 px-3 font-semibold">ชุดข้อสอบ</th>
                  <th className="py-2.5 px-3 font-semibold">วิธีชำระ</th>
                  <th className="py-2.5 px-3 font-semibold">ยอดเงิน</th>
                  <th className="py-2.5 px-3 font-semibold">สถานะ</th>
                  <th className="py-2.5 px-3 font-semibold text-right">ตรวจสอบ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredEntitlements.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 px-3 font-mono text-[11px]">{item.schoolId}</td>
                    <td className="py-2.5 px-3">{item.packId}</td>
                    <td className="py-2.5 px-3">{item.paymentMethod}</td>
                    <td className="py-2.5 px-3">฿{item.amountPaidThb.toLocaleString()}</td>
                    <td className="py-2.5 px-3">
                      <StatusBadge
                        tone={
                          item.auditStatus === 'verified'
                            ? 'success'
                            : item.auditStatus === 'revoked'
                            ? 'danger'
                            : 'warning'
                        }
                        label={
                          item.auditStatus === 'verified'
                            ? 'ยืนยันแล้ว'
                            : item.auditStatus === 'revoked'
                            ? 'เพิกถอนแล้ว'
                            : 'รอตรวจสลิป'
                        }
                      />
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {item.auditStatus !== 'verified' && (
                          <button
                            type="button"
                            onClick={() => void handleVerifyEntitlement(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            ยืนยัน
                          </button>
                        )}
                        {item.auditStatus !== 'revoked' && (
                          <button
                            type="button"
                            onClick={() => setRevokeTarget(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            เพิกถอน
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredEntitlements.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[var(--color-text-muted)]">
                      ยังไม่มีรายการรับสิทธิ์หรือสั่งซื้อชุดข้อสอบ
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editingPack && (
        <BaseModal
          isOpen={Boolean(editingPack)}
          onClose={() => setEditingPack(null)}
          title={editingPack.titleTh ? `แก้ไขชุดข้อสอบ: ${editingPack.titleTh}` : 'สร้างชุดข้อสอบกลางใหม่'}
          maxWidthClass="max-w-3xl"
        >
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">ชื่อชุดข้อสอบ (ภาษาไทย) *</label>
                <input
                  type="text"
                  value={editingPack.titleTh}
                  onChange={(e) => setEditingPack({ ...editingPack, titleTh: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">ชื่อชุดข้อสอบ (ภาษาอังกฤษ)</label>
                <input
                  type="text"
                  value={editingPack.titleEn}
                  onChange={(e) => setEditingPack({ ...editingPack, titleEn: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">กลุ่มสาระการเรียนรู้</label>
                <select
                  value={editingPack.strand}
                  onChange={(e) => setEditingPack({ ...editingPack, strand: e.target.value as LearningStrandId })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                >
                  {LEARNING_STRANDS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nameTh}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">ระดับชั้น</label>
                <input
                  type="text"
                  value={editingPack.gradeLevel}
                  onChange={(e) => setEditingPack({ ...editingPack, gradeLevel: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">รูปแบบสิทธิ์</label>
                <select
                  value={editingPack.pricingType}
                  onChange={(e) =>
                    setEditingPack({
                      ...editingPack,
                      pricingType: e.target.value as 'free' | 'paid',
                      priceThb: e.target.value === 'free' ? 0 : editingPack.priceThb || 190,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
                >
                  <option value="free">ฟรี (Free)</option>
                  <option value="paid">จำหน่าย (Paid)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">ราคา (บาท)</label>
                <input
                  type="number"
                  min={0}
                  disabled={editingPack.pricingType === 'free'}
                  value={editingPack.priceThb}
                  onChange={(e) => setEditingPack({ ...editingPack, priceThb: Number(e.target.value) || 0 })}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] disabled:opacity-50"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">คำอธิบายชุดข้อสอบ</label>
              <textarea
                rows={2}
                value={editingPack.descriptionTh}
                onChange={(e) => setEditingPack({ ...editingPack, descriptionTh: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
              />
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold flex items-center gap-1.5">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  นำเข้าข้อสอบแบบกลุ่ม (CSV / JSON) · ปัจจุบัน {editingPack.questions.length} ข้อ
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    โหลดไฟล์ตัวอย่าง CSV
                  </button>
                  <button
                    type="button"
                    onClick={addEmptyQuestion}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มข้อสอบ 1 ข้อ
                  </button>
                </div>
              </div>
              <textarea
                rows={3}
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder="วางข้อมูล CSV หรือ JSON เพื่อนำเข้าข้อสอบ..."
                className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] font-mono text-[11px]"
              />
              {importText.trim() && (
                <button
                  type="button"
                  onClick={handleImportQuestions}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                >
                  นำเข้าข้อสอบจากข้อความด้านบน
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--color-border)]">
              <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={editingPack.status === 'published'}
                  onChange={(e) =>
                    setEditingPack({
                      ...editingPack,
                      status: e.target.checked ? 'published' : 'draft',
                    })
                  }
                />
                เผยแพร่ชุดข้อสอบทันที
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingPack(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--color-border)] font-semibold cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => void handleSavePack()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  บันทึกชุดข้อสอบ
                </button>
              </div>
            </div>
          </div>
        </BaseModal>
      )}

      {revokeTarget && (
        <BaseModal
          isOpen={Boolean(revokeTarget)}
          onClose={() => setRevokeTarget(null)}
          title="เพิกถอนสิทธิ์ชุดข้อสอบ"
          maxWidthClass="max-w-md"
        >
          <div className="space-y-3 text-xs">
            <p className="text-[var(--color-text-body)]">
              ระบุเหตุผลในการเพิกถอนสิทธิ์ของโรงเรียน <span className="font-mono font-semibold">{revokeTarget.schoolId}</span>
            </p>
            <input
              type="text"
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRevokeTarget(null)}
                className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmRevoke()}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold cursor-pointer"
              >
                ยืนยันเพิกถอน
              </button>
            </div>
          </div>
        </BaseModal>
      )}
    </div>
  );
};
