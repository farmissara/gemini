import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  FileCheck2,
  Lock,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  AppLanguage,
  AuditLogEntry,
  AuthUser,
  PdpaConsentStatus,
  PdpaPurposeKey,
  Student,
  StudentPdpaConsentRecord,
  UserRole,
} from '../../types';
import {
  computePdpaSummary,
  DEFAULT_PDPA_PURPOSES,
  loadPdpaConsents,
  maskNationalId,
  PDPA_PURPOSES,
  savePdpaConsent,
} from '../../lib/pdpaCompliance';
import { fetchAuditLogsFromSupabase, getAuditLogs } from '../../lib/auditLog';
import { BaseModal } from '../common/BaseModal';
import { StatusBadge } from '../common/StatusBadge';
import { emitAppToast } from '../common/ToastProvider';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface PdpaCompliancePanelProps {
  schoolId: string;
  students: Student[];
  currentUser?: AuthUser | null;
  currentRole: UserRole;
  lang: AppLanguage;
}

const SENSITIVE_AUDIT_ACTIONS = new Set<AuditLogEntry['actionType']>([
  'sensitive_data_view',
  'sensitive_data_export',
  'pdpa_consent_updated',
  'auto_backup_run',
  'auto_backup_policy_update',
]);

export const PdpaCompliancePanel: React.FC<PdpaCompliancePanelProps> = ({
  schoolId,
  students,
  currentUser,
  currentRole,
  lang,
}) => {
  const { terms: orgTerms, isSchool: isSchoolOrg } = useOrgTerminology(lang);
  const CONSENT_STATUS_LABEL: Record<PdpaConsentStatus, { label: string; status: 'success' | 'warning' | 'danger' }> = {
    granted: { label: 'ยินยอม', status: 'success' },
    pending: { label: isSchoolOrg ? 'รอผู้ปกครอง' : 'รอยืนยัน', status: 'warning' },
    withdrawn: { label: 'ถอนความยินยอม', status: 'danger' },
  };

  const [consents, setConsents] = useState<StudentPdpaConsentRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'recorded' | 'pending' | 'withdrawn'>('all');
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState(orgTerms.guardian);
  const [purposeDraft, setPurposeDraft] = useState<Record<PdpaPurposeKey, PdpaConsentStatus>>({
    ...DEFAULT_PDPA_PURPOSES,
  });
  const [noteDraft, setNoteDraft] = useState('');
  const [savingConsent, setSavingConsent] = useState(false);

  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>(() =>
    getAuditLogs(schoolId).filter((e) => SENSITIVE_AUDIT_ACTIONS.has(e.actionType)),
  );
  const [loadingAudit, setLoadingAudit] = useState(false);

  useEffect(() => {
    let active = true;
    void loadPdpaConsents(schoolId).then((rows) => {
      if (active) setConsents(rows);
    });
    setAuditEntries(getAuditLogs(schoolId).filter((e) => SENSITIVE_AUDIT_ACTIONS.has(e.actionType)));
    return () => {
      active = false;
    };
  }, [schoolId]);

  const consentMap = useMemo(
    () => new Map(consents.map((c) => [c.studentId, c])),
    [consents],
  );

  const summary = useMemo(
    () => computePdpaSummary(students, consents),
    [students, consents],
  );

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      const rec = consentMap.get(s.id);
      const purposes = rec?.purposes || DEFAULT_PDPA_PURPOSES;
      if (filterMode === 'recorded' && !rec) return false;
      if (filterMode === 'pending' && rec && Object.values(purposes).every((v) => v !== 'pending')) return false;
      if (filterMode === 'withdrawn' && !Object.values(purposes).some((v) => v === 'withdrawn')) return false;
      if (!q) return true;
      const fullName = `${s.firstNameTh} ${s.lastNameTh} ${s.firstNameEn} ${s.lastNameEn}`.toLowerCase();
      return (
        fullName.includes(q) ||
        s.studentIdNumber.toLowerCase().includes(q) ||
        `${s.gradeLevel}/${s.room}`.toLowerCase().includes(q)
      );
    });
  }, [students, consentMap, searchTerm, filterMode]);

  const openEditModal = (student: Student) => {
    const existing = consentMap.get(student.id);
    setEditingStudent(student);
    setGuardianName(existing?.guardianName || student.guardianName || '');
    setGuardianRelation(existing?.guardianRelation || student.guardianRelation || orgTerms.guardian);
    setPurposeDraft({ ...DEFAULT_PDPA_PURPOSES, ...(existing?.purposes || {}) });
    setNoteDraft(existing?.note || '');
  };

  const handleSaveConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;
    setSavingConsent(true);
    try {
      const existing = consentMap.get(editingStudent.id);
      const actorName = currentUser?.fullNameTh || currentUser?.fullNameEn || currentUser?.email || orgTerms.adminLabel;
      const record: StudentPdpaConsentRecord = {
        id: existing?.id || `pdpa-${editingStudent.id}`,
        schoolId,
        studentId: editingStudent.id,
        guardianName: guardianName.trim() || editingStudent.guardianName || orgTerms.guardian,
        guardianRelation: guardianRelation.trim() || orgTerms.guardian,
        purposes: purposeDraft,
        consentDate: new Date().toISOString().slice(0, 10),
        note: noteDraft.trim() || undefined,
        updatedBy: actorName,
        updatedAt: new Date().toISOString(),
      };
      const { records: next, persistence } = await savePdpaConsent(record, {
        name: actorName,
        role: currentRole,
      });
      setConsents(next);
      setAuditEntries(getAuditLogs(schoolId).filter((l) => SENSITIVE_AUDIT_ACTIONS.has(l.actionType)));
      setEditingStudent(null);
      emitAppToast({
        tone: persistence === 'synced' ? 'success' : 'warning',
        message:
          persistence === 'synced'
            ? `บันทึกความยินยอม PDPA ของ ${editingStudent.firstNameTh} แล้ว`
            : `บันทึกในอุปกรณ์นี้เท่านั้น ยังไม่ได้ซิงก์ไปฐานข้อมูลของโรงเรียน`,
      });
    } catch (error) {
      emitAppToast({
        tone: 'error',
        message: error instanceof Error ? error.message : 'บันทึกความยินยอม PDPA ไม่สำเร็จ',
      });
    } finally {
      setSavingConsent(false);
    }
  };

  const handleRefreshAudit = async () => {
    setLoadingAudit(true);
    try {
      const remote = await fetchAuditLogsFromSupabase(schoolId);
      const local = getAuditLogs(schoolId);
      const merged = new Map<string, AuditLogEntry>();
      for (const item of [...remote, ...local]) {
        if (!SENSITIVE_AUDIT_ACTIONS.has(item.actionType)) continue;
        const key = `${item.timestamp}-${item.actionType}-${item.targetLabel}`;
        if (!merged.has(key)) merged.set(key, item);
      }
      setAuditEntries(
        Array.from(merged.values()).sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
      );
    } catch {
      setAuditEntries(getAuditLogs(schoolId).filter((e) => SENSITIVE_AUDIT_ACTIONS.has(e.actionType)));
    } finally {
      setLoadingAudit(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="saas-card p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[var(--color-text-title)]">
              ศูนย์กำกับดูแล PDPA ความยินยอม{isSchoolOrg ? 'ผู้ปกครอง' : ` (${orgTerms.member} / ${orgTerms.guardian})`} &amp; ประวัติเข้าถึงข้อมูลอ่อนไหว
            </h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              จัดการความยินยอมแยกตามวัตถุประสงค์ (ม.26 ข้อมูลสุขภาพ/{isSchoolOrg ? 'SDQ' : orgTerms.careTitle}, ภาพลงเวลา, เลขบัตร 13 หลัก/{isSchoolOrg ? 'ปพ.' : orgTerms.evaluationDoc}, AI) พร้อมบันทึก Audit Log อัตโนมัติ
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            status={summary.coveragePercent >= 80 ? 'success' : 'warning'}
            label={`บันทึกแล้ว ${summary.recordedCount}/${summary.totalStudents} คน (${summary.coveragePercent}%)`}
            size="sm"
          />
        </div>
      </div>

      {/* Purpose Breakdown Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {PDPA_PURPOSES.map((purpose) => {
          const counts = summary.byPurpose[purpose.key];
          return (
            <div key={purpose.key} className="saas-card p-3.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[var(--color-text-title)] line-clamp-1">
                  {purpose.labelTh}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                    purpose.sensitivity === 'high'
                      ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                      : 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                  }`}
                >
                  {purpose.sensitivity === 'high' ? 'ข้อมูลอ่อนไหว' : 'ข้อมูลทั่วไป'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs font-semibold pt-1">
                <span className="text-emerald-600 dark:text-emerald-400">ยินยอม {counts.granted}</span>
                <span className="text-amber-600 dark:text-amber-400">รอ {counts.pending}</span>
                <span className="text-rose-600 dark:text-rose-400">ถอน {counts.withdrawn}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Filter Toolbar */}
      <div className="app-filter-bar justify-between">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`ค้นหาชื่อ${orgTerms.member} ${orgTerms.memberIdLabel} หรือ${orgTerms.groupSub}...`}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'recorded', 'pending', 'withdrawn'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                filterMode === mode
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)]'
              }`}
            >
              {mode === 'all'
                ? `ทั้งหมด (${students.length})`
                : mode === 'recorded'
                  ? 'บันทึกแล้ว'
                  : mode === 'pending'
                    ? 'ยังรอยินยอม'
                    : 'มีรายการถอนสิทธิ์'}
            </button>
          ))}
        </div>
      </div>

      {/* Member Consents Table */}
      <div className="saas-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-comfortable w-full text-xs text-left">
            <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
              <tr>
                <th className="px-4 py-3">{orgTerms.member} &amp; เลขบัตร (Masked)</th>
                <th className="px-3 py-3">{isSchoolOrg ? 'สุขภาพ / SDQ' : orgTerms.careTitle}</th>
                <th className="px-3 py-3">{isSchoolOrg ? 'ภาพเช็กชื่อ' : 'ภาพลงเวลา'}</th>
                <th className="px-3 py-3">{isSchoolOrg ? 'ปพ. / DMC' : orgTerms.evaluationDoc}</th>
                <th className="px-3 py-3">AI วิเคราะห์</th>
                <th className="px-3 py-3">{orgTerms.guardian} / วันที่</th>
                <th className="px-3 py-3 text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredStudents.slice(0, 60).map((stu) => {
                const rec = consentMap.get(stu.id);
                const purposes = rec?.purposes || DEFAULT_PDPA_PURPOSES;
                return (
                  <tr key={stu.id} className="hover:bg-[var(--color-card-subtle)]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[var(--color-text-title)]">
                        {stu.firstNameTh} {stu.lastNameTh}
                      </div>
                      <div className="text-[11px] text-[var(--color-text-muted)] font-mono">
                        {stu.studentIdNumber} • {stu.gradeLevel}/{stu.room} • {maskNationalId(stu.nationalId)}
                      </div>
                    </td>
                    {(['health_sdq', 'photo_attendance', 'official_id_moe', 'external_ai'] as PdpaPurposeKey[]).map(
                      (pKey) => {
                        const meta = CONSENT_STATUS_LABEL[purposes[pKey] || 'pending'];
                        return (
                          <td key={pKey} className="px-3 py-3">
                            <StatusBadge status={meta.status} label={meta.label} />
                          </td>
                        );
                      },
                    )}
                    <td className="px-3 py-3">
                      <div className="font-semibold text-[var(--color-text-body)]">
                        {rec?.guardianName || stu.guardianName || '-'}
                      </div>
                      <div className="text-[10px] text-[var(--color-text-muted)]">
                        {rec ? `อัปเดต ${rec.consentDate}` : 'ค่าเริ่มต้น (ยังไม่ลงนาม)'}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openEditModal(stu)}
                        className="btn-tool-neutral px-2.5 py-1 text-[11px]"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>บันทึก PDPA</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredStudents.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                    ไม่พบรายชื่อ{orgTerms.member}ในเงื่อนไขที่เลือก
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Sensitive Data Access & Export Audit Log */}
      <div className="saas-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-rose-500" />
            <div>
              <h4 className="text-xs font-bold text-[var(--color-text-title)]">
                บันทึกการเข้าถึงและส่งออกข้อมูลอ่อนไหว (Sensitive Data Audit Log · {auditEntries.length})
              </h4>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {isSchoolOrg
                  ? 'ติดตามการเปิดดูเลขบัตรประชาชน 13 หลัก การเข้าดูเวชระเบียนห้องพยาบาล/SDQ การส่งออกไฟล์ สพฐ. และการแก้ไขความยินยอม PDPA'
                  : `ติดตามการเปิดดูเลขบัตรประชาชน 13 หลัก ข้อมูล${orgTerms.infirmaryTitle}/${orgTerms.careTitle} การส่งออก${orgTerms.evaluationDoc} และการแก้ไขความยินยอม PDPA`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void handleRefreshAudit()}
            disabled={loadingAudit}
            className="btn-tool-neutral px-3 py-1.5 text-xs"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAudit ? 'animate-spin' : ''}`} />
            <span>รีเฟรชประวัติ</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="table-comfortable w-full text-xs text-left">
            <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
              <tr>
                <th className="px-3 py-2">วัน-เวลา</th>
                <th className="px-3 py-2">ผู้เข้าถึง</th>
                <th className="px-3 py-2">กิจกรรม</th>
                <th className="px-3 py-2">เป้าหมาย</th>
                <th className="px-3 py-2">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {auditEntries.slice(0, 30).map((entry) => (
                <tr key={entry.id} className="hover:bg-[var(--color-card-subtle)]">
                  <td className="px-3 py-2 font-mono text-[11px] text-[var(--color-text-muted)] whitespace-nowrap">
                    {new Date(entry.timestamp).toLocaleString('th-TH')}
                  </td>
                  <td className="px-3 py-2 font-semibold text-[var(--color-text-title)]">
                    {entry.actorName}{' '}
                    <span className="text-[10px] text-[var(--color-text-muted)]">({entry.actorRole})</span>
                  </td>
                  <td className="px-3 py-2">
                    <span className="px-2 py-0.5 rounded bg-[var(--color-card-subtle)] border border-[var(--color-border)] font-mono text-[10px]">
                      {entry.actionType}
                    </span>
                  </td>
                  <td className="px-3 py-2 font-medium text-[var(--color-text-title)]">{entry.targetLabel}</td>
                  <td className="px-3 py-2 text-[var(--color-text-body)]">{entry.details}</td>
                </tr>
              ))}
              {auditEntries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-8 text-center text-[var(--color-text-muted)]">
                    ยังไม่มีบันทึกการเปิดดู/ส่งออกข้อมูลอ่อนไหวในเซสชันนี้
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Student PDPA Modal */}
      <BaseModal
        isOpen={Boolean(editingStudent)}
        onClose={() => setEditingStudent(null)}
        title={`บันทึกความยินยอม PDPA: ${editingStudent ? `${editingStudent.firstNameTh} ${editingStudent.lastNameTh}` : ''}`}
        subtitle={`กำหนดสถานะความยินยอมของ${orgTerms.guardian}แยกตามวัตถุประสงค์`}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={(e) => void handleSaveConsent(e)} className="p-5 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ชื่อ{orgTerms.guardian} / ผู้ให้ความยินยอม
              <input
                type="text"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              ความสัมพันธ์ / ตำแหน่ง
              <input
                type="text"
                value={guardianRelation}
                onChange={(e) => setGuardianRelation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>

          <div className="space-y-2 pt-1">
            {PDPA_PURPOSES.map((p) => (
              <div
                key={p.key}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
                    {p.sensitivity === 'high' ? (
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    ) : (
                      <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
                    )}
                    {p.labelTh}
                  </span>
                  <select
                    value={purposeDraft[p.key]}
                    onChange={(e) =>
                      setPurposeDraft((prev) => ({
                        ...prev,
                        [p.key]: e.target.value as PdpaConsentStatus,
                      }))
                    }
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1 text-xs font-semibold text-[var(--color-text-title)]"
                  >
                    <option value="granted">ยินยอม (Granted)</option>
                    <option value="pending">{isSchoolOrg ? 'รอผู้ปกครอง (Pending)' : 'รอยืนยัน (Pending)'}</option>
                    <option value="withdrawn">ถอนความยินยอม (Withdrawn)</option>
                  </select>
                </div>
                <p className="text-[11px] text-[var(--color-text-muted)]">{p.descTh}</p>
              </div>
            ))}
          </div>

          <label className="block font-semibold text-[var(--color-text-body)]">
            หมายเหตุ / เอกสารอ้างอิง
            <input
              type="text"
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={`เช่น ลงนามเอกสาร / ${orgTerms.guardian}ยืนยันผ่านพอร์ทัล`}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingStudent(null)}
              className="btn-tool-neutral px-4 py-2 text-xs"
            >
              ยกเลิก
            </button>
            <button type="submit" disabled={savingConsent} className="btn-action-primary px-4 py-2 text-xs">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{savingConsent ? 'กำลังบันทึก...' : 'บันทึกความยินยอม PDPA'}</span>
            </button>
          </div>
        </form>
      </BaseModal>
    </div>
  );
};
