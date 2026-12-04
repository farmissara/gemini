import React from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  KeyRound,
  Link2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Send,
  Users,
} from 'lucide-react';
import type { School, Student } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { loadStaffInviteRpcSql } from '../../lib/sqlMigrations';
import {
  sendStaffInvitationSystemEmail,
  type ParentCredentialResult,
  type TeacherParentInviteResult,
} from '../../lib/authDb';
import { emitAppToast } from '../../components/common/ToastProvider';

interface InviteStudentParentModalProps {
  inviteDialog: { role: 'student' | 'parent'; student: Student } | null;
  onClose: () => void;
  activeSchool?: School;
  schoolId: string;
  parentProvisionMode: 'instant' | 'email';
  onChangeParentProvisionMode: (mode: 'instant' | 'email') => void;
  inviteEmailInput: string;
  onChangeInviteEmailInput: (val: string) => void;
  invitePhoneInput: string;
  onChangeInvitePhoneInput: (val: string) => void;
  inviteFullNameInput: string;
  onChangeInviteFullNameInput: (val: string) => void;
  inviteModalError: string | null;
  onChangeInviteModalError: (err: string | null) => void;
  inviteLinkResult: TeacherParentInviteResult | null;
  onUpdateInviteLinkResult: React.Dispatch<React.SetStateAction<TeacherParentInviteResult | null>>;
  parentCredentialResult: ParentCredentialResult | null;
  inviteBackendMissing: { message: string; detail?: string } | null;
  invitingStudentId: string | null;
  resendingSystemEmail: boolean;
  onChangeResendingSystemEmail: (val: boolean) => void;
  copiedInviteField: 'link' | 'message' | 'sql' | 'password' | null;
  onCopyInviteField: (value: string, field: 'link' | 'message' | 'sql' | 'password') => Promise<void>;
  onSubmitForm: (e: React.FormEvent) => Promise<void>;
  onRetryInvite: () => Promise<void>;
  onEmailResentSuccess: (message: string) => void;
}

export const InviteStudentParentModal: React.FC<InviteStudentParentModalProps> = ({
  inviteDialog,
  onClose,
  activeSchool,
  schoolId,
  parentProvisionMode,
  onChangeParentProvisionMode,
  inviteEmailInput,
  onChangeInviteEmailInput,
  invitePhoneInput,
  onChangeInvitePhoneInput,
  inviteFullNameInput,
  onChangeInviteFullNameInput,
  inviteModalError,
  onChangeInviteModalError,
  inviteLinkResult,
  onUpdateInviteLinkResult,
  parentCredentialResult,
  inviteBackendMissing,
  invitingStudentId,
  resendingSystemEmail,
  onChangeResendingSystemEmail,
  copiedInviteField,
  onCopyInviteField,
  onSubmitForm,
  onRetryInvite,
  onEmailResentSuccess,
}) => {
  const schoolShortCode = activeSchool?.customLoginSlug?.trim() || activeSchool?.code || schoolId;
  const parentPortalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?schoolId=${encodeURIComponent(schoolId)}&schoolCode=${encodeURIComponent(schoolShortCode)}&school=${encodeURIComponent(schoolShortCode)}&loginMode=parent`
      : '';

  return (
    <BaseModal
      isOpen={Boolean(inviteDialog)}
      onClose={onClose}
      title={
        inviteDialog?.role === 'parent'
          ? 'สร้าง / เชิญบัญชีผู้ปกครองเข้าใช้งานแอป'
          : 'เชิญนักเรียนตั้งค่าบัญชีเข้าสู่ระบบ'
      }
      icon={
        inviteDialog?.role === 'parent' ? (
          <Users className="w-4 h-4 text-[var(--color-primary-text)]" />
        ) : (
          <Mail className="w-4 h-4 text-[var(--color-primary-text)]" />
        )
      }
      maxWidthClass="max-w-lg"
      heightClass="max-h-[90vh]"
      zIndexClass="z-50"
      bodyClassName="flex-1 min-h-0 overflow-y-auto p-5"
    >
      {inviteDialog && (
        <form onSubmit={(e) => void onSubmitForm(e)} className="space-y-4">
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 text-xs space-y-1">
            <p className="font-bold text-[var(--color-text-title)]">
              นักเรียน: {inviteDialog.student.firstNameTh} {inviteDialog.student.lastNameTh}
            </p>
            <p className="text-[11px] text-[var(--color-text-muted)]">
              รหัสนักเรียน: {inviteDialog.student.studentIdNumber} · {inviteDialog.student.gradeLevel} (
              {inviteDialog.student.room})
            </p>
          </div>

          {inviteModalError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 dark:border-rose-700 bg-rose-50 dark:bg-rose-950 px-3 py-2 text-xs text-rose-800 dark:text-rose-200"
            >
              {inviteModalError}
            </div>
          )}

          {parentCredentialResult ? (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 p-3.5 text-xs text-emerald-950 dark:text-emerald-100 space-y-1.5">
                <p className="font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>
                    {parentCredentialResult.linkedToExistingParent
                      ? 'เชื่อมบุตรหลานเข้ากับบัญชีผู้ปกครองที่มีเบอร์โทรเดียวกันเรียบร้อยแล้ว'
                      : 'สร้างบัญชีผู้ปกครองพร้อมใช้งานทันที (ไม่ต้องใช้อีเมล)'}
                  </span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  ผู้ปกครองเข้าใช้งานที่หน้าเดียวกับนักเรียน: เลือกรหัสโรงเรียน{' '}
                  <strong className="font-mono">{schoolShortCode.toUpperCase()}</strong> แล้วสลับเป็นโหมด{' '}
                  <strong>ผู้ปกครอง</strong>
                </p>
              </div>

              <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 space-y-2.5 text-xs">
                <div>
                  <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                    ชื่อผู้ใช้สำหรับเข้าสู่ระบบ:
                  </span>
                  <p className="mt-0.5 font-mono font-bold text-sm text-[var(--color-text-title)] select-all">
                    {parentCredentialResult.loginIdentifiers.join(' หรือ ')}
                  </p>
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[var(--color-text-muted)]">รหัสผ่านเริ่มต้น:</span>
                  {parentCredentialResult.linkedToExistingParent ? (
                    <p className="mt-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      ใช้รหัสผ่านเดิมของผู้ปกครองที่ตั้งไว้แล้ว (เห็นข้อมูลบุตรหลานหลายคนในบัญชีเดียว)
                    </p>
                  ) : (
                    <div className="mt-1 flex items-center gap-2">
                      <code className="flex-1 min-w-0 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3 py-1.5 font-mono text-sm font-bold text-amber-950 dark:text-amber-100 select-all">
                        {parentCredentialResult.temporaryPassword}
                      </code>
                      <button
                        type="button"
                        onClick={() => void onCopyInviteField(parentCredentialResult.temporaryPassword, 'password')}
                        className="shrink-0 px-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        {copiedInviteField === 'password' ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedInviteField === 'password' ? 'คัดลอกแล้ว' : 'คัดลอกรหัส'}</span>
                      </button>
                    </div>
                  )}
                  {!parentCredentialResult.linkedToExistingParent && (
                    <p className="mt-1 text-[11px] text-[var(--color-text-muted)]">
                      เมื่อเข้าสู่ระบบครั้งแรก ระบบจะให้ผู้ปกครองตั้งรหัสผ่านใหม่ส่วนตัว (8 ตัวอักษรขึ้นไป)
                    </p>
                  )}
                </div>
              </div>

              {parentPortalUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-[var(--color-text-title)] flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                    <span>ลิงก์เข้าสู่ระบบของโรงเรียน (เข้าจุดเดียวกับนักเรียน)</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={parentPortalUrl}
                      onFocus={(e) => e.currentTarget.select()}
                      className="flex-1 min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[11px] font-mono text-[var(--color-text-title)] outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void onCopyInviteField(parentPortalUrl, 'link')}
                      className="shrink-0 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedInviteField === 'link' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedInviteField === 'link' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={() => {
                    const msg = [
                      `เรียนผู้ปกครองของ ${inviteDialog.student.firstNameTh} ${inviteDialog.student.lastNameTh}`,
                      `เข้าใช้งานพอร์ทัลผู้ปกครอง ${activeSchool?.nameTh || ''}`,
                      `1. เปิดลิงก์: ${parentPortalUrl}`,
                      `   (หรือเข้าหน้าแรกแล้วเลือกรหัสโรงเรียน: ${schoolShortCode.toUpperCase()} แล้วเลือก "ผู้ปกครอง")`,
                      `2. ชื่อผู้ใช้: ${parentCredentialResult.loginIdentifiers.join(' หรือ ')}`,
                      parentCredentialResult.linkedToExistingParent
                        ? '3. ใช้รหัสผ่านเดิมของท่านเข้าสู่ระบบได้ทันที'
                        : `3. รหัสผ่านเริ่มต้น: ${parentCredentialResult.temporaryPassword} (เมื่อเข้าครั้งแรก ระบบจะให้ตั้งรหัสผ่านใหม่)`,
                    ].join('\n');
                    void onCopyInviteField(msg, 'message');
                  }}
                  className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedInviteField === 'message' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedInviteField === 'message' ? 'คัดลอกข้อความแล้ว' : 'คัดลอกข้อความส่ง LINE'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
                >
                  เสร็จสิ้น
                </button>
              </div>
            </div>
          ) : inviteLinkResult && inviteLinkResult.deliveryMethod === 'invite_link_rpc' ? (
            <div className="space-y-3">
              <div
                className={`rounded-xl border p-3 text-xs space-y-1 ${
                  inviteLinkResult.emailDeliveryError
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-950 dark:text-amber-100'
                    : 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                }`}
              >
                <p className="font-bold flex items-center gap-1.5">
                  {inviteLinkResult.emailDeliveryError ? (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {inviteLinkResult.emailDeliveryError
                      ? 'สร้างลิงก์คำเชิญแล้ว แต่อีเมลจากระบบยังส่งไม่สำเร็จ'
                      : 'สร้างลิงก์คำเชิญผู้ปกครองสำเร็จ'}
                  </span>
                </p>
                <p className="text-[11px] leading-relaxed">
                  {inviteLinkResult.emailDeliveryError
                    ? `${inviteLinkResult.emailDeliveryError} คุณสามารถกดส่งอีเมลจากระบบอีกครั้ง หรือคัดลอกลิงก์ส่งทาง LINE ได้ทันที`
                    : `ส่งลิงก์ด้านล่างให้ผู้ปกครอง (${inviteLinkResult.email}) ทาง LINE หรือกดส่งอีเมลจากระบบ เพื่อให้กดตั้งรหัสผ่านและผูกบัญชีกับ ${inviteDialog.student.firstNameTh} ${inviteDialog.student.lastNameTh}`}
                </p>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-[var(--color-text-title)] flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                  <span>ลิงก์คำเชิญสำหรับตั้งรหัสผ่าน (ใช้ได้ 7 วัน)</span>
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={inviteLinkResult.inviteUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-[11px] font-mono text-[var(--color-text-title)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void onCopyInviteField(inviteLinkResult.inviteUrl, 'link')}
                    className="shrink-0 px-3 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedInviteField === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedInviteField === 'link' ? 'คัดลอกแล้ว' : 'คัดลอกลิงก์'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const inviteMsg = `เรียนผู้ปกครองของ ${inviteDialog.student.firstNameTh} ${inviteDialog.student.lastNameTh}\nขอเชิญเข้าใช้งานระบบโรงเรียนบ้านพักครู (BaanPakKru)\nอีเมลบัญชี: ${inviteLinkResult.email}\nกรุณาเปิดลิงก์เพื่อตั้งรหัสผ่านและเข้าสู่ระบบ:\n${inviteLinkResult.inviteUrl}`;
                    void onCopyInviteField(inviteMsg, 'message');
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedInviteField === 'message' ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedInviteField === 'message' ? 'คัดลอกข้อความแล้ว' : 'คัดลอกข้อความส่ง LINE'}</span>
                </button>

                <button
                  type="button"
                  disabled={resendingSystemEmail}
                  onClick={() => {
                    void (async () => {
                      onChangeResendingSystemEmail(true);
                      onChangeInviteModalError(null);
                      try {
                        await sendStaffInvitationSystemEmail(inviteLinkResult.invitationId);
                        const okMsg = `ส่งอีเมลคำเชิญจากระบบไปที่ ${inviteLinkResult.email} เรียบร้อยแล้ว`;
                        onEmailResentSuccess(okMsg);
                        emitAppToast({ tone: 'success', message: okMsg });
                        onClose();
                      } catch (err) {
                        const errMsg = err instanceof Error ? err.message : 'ส่งอีเมลคำเชิญจากระบบไม่สำเร็จ';
                        onUpdateInviteLinkResult((prev) => (prev ? { ...prev, emailDeliveryError: errMsg } : prev));
                      } finally {
                        onChangeResendingSystemEmail(false);
                      }
                    })();
                  }}
                  className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] disabled:opacity-60 text-xs font-semibold text-[var(--color-text-title)] flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {resendingSystemEmail ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                  <span>{resendingSystemEmail ? 'กำลังส่งอีเมลจากระบบ...' : 'ส่งอีเมลจากระบบอีกครั้ง'}</span>
                </button>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer"
                >
                  เสร็จสิ้น
                </button>
              </div>
            </div>
          ) : (
            <>
              {inviteDialog.role === 'parent' && (
                <div className="grid grid-cols-2 p-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeParentProvisionMode('instant');
                      onChangeInviteModalError(null);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      parentProvisionMode === 'instant'
                        ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs border border-[var(--color-border)]'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                    }`}
                  >
                    สร้างบัญชีทันที (ไม่ต้องใช้อีเมล)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeParentProvisionMode('email');
                      onChangeInviteModalError(null);
                    }}
                    className={`px-3 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
                      parentProvisionMode === 'email'
                        ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs border border-[var(--color-border)]'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                    }`}
                  >
                    ส่งคำเชิญทางอีเมล
                  </button>
                </div>
              )}

              {inviteBackendMissing && (
                <div className="rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 p-3.5 space-y-2.5 text-xs text-amber-950 dark:text-amber-100">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-1 min-w-0">
                      <p className="font-bold">ต้องติดตั้งฟังก์ชันสร้างคำเชิญใน Supabase ก่อน (ทำครั้งเดียว)</p>
                      <p className="text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
                        {inviteBackendMissing.message} — กดคัดลอก SQL แล้วรันใน Supabase SQL Editor จากนั้นกดลองส่งคำเชิญอีกครั้ง
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void loadStaffInviteRpcSql().then((sql: string) => onCopyInviteField(sql, 'sql'))}
                      className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedInviteField === 'sql' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedInviteField === 'sql' ? 'คัดลอก SQL แล้ว' : '1. คัดลอก SQL ติดตั้งระบบคำเชิญ'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={invitingStudentId === inviteDialog.student.id}
                      onClick={() => void onRetryInvite()}
                      className="px-3 py-1.5 rounded-lg border border-amber-400 dark:border-amber-600 bg-white/80 dark:bg-slate-900/60 hover:bg-white text-[11px] font-bold text-amber-900 dark:text-amber-100 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${invitingStudentId === inviteDialog.student.id ? 'animate-spin' : ''}`} />
                      <span>ลองส่งคำเชิญอีกครั้ง</span>
                    </button>
                  </div>
                </div>
              )}

              {inviteDialog.role === 'parent' && (
                <label className="block text-xs font-bold text-[var(--color-text-title)] space-y-1">
                  <span>ชื่อ-สกุลผู้ปกครอง {parentProvisionMode === 'instant' ? '(ไม่บังคับ)' : ''}</span>
                  <input
                    type="text"
                    required={parentProvisionMode === 'email'}
                    value={inviteFullNameInput}
                    onChange={(e) => onChangeInviteFullNameInput(e.target.value)}
                    placeholder={`เช่น คุณสมหญิง ใจดี (ค่าเริ่มต้น: ผู้ปกครองของ ${inviteDialog.student.firstNameTh})`}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2.5 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                  />
                </label>
              )}

              {inviteDialog.role === 'parent' && parentProvisionMode === 'instant' ? (
                <label className="block text-xs font-bold text-[var(--color-text-title)] space-y-1">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                    <span>เบอร์โทรศัพท์ผู้ปกครอง (ใช้ล็อกอินและเป็นรหัสผ่านเริ่มต้น — เว้นว่างได้)</span>
                  </span>
                  <input
                    type="tel"
                    value={invitePhoneInput}
                    onChange={(e) => onChangeInvitePhoneInput(e.target.value)}
                    placeholder="เช่น 0812345678 (หากเว้นว่างจะใช้รหัสนักเรียนของบุตรหลานแทน)"
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2.5 text-xs font-mono text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                  />
                </label>
              ) : (
                <label className="block text-xs font-bold text-[var(--color-text-title)] space-y-1">
                  <span>
                    {inviteDialog.role === 'parent'
                      ? 'อีเมลของผู้ปกครองสำหรับรับลิงก์ตั้งรหัสผ่าน'
                      : 'อีเมลของนักเรียนสำหรับรับลิงก์ตั้งรหัสผ่าน'}
                  </span>
                  <input
                    type="email"
                    required
                    value={inviteEmailInput}
                    onChange={(e) => onChangeInviteEmailInput(e.target.value)}
                    placeholder={inviteDialog.role === 'parent' ? 'parent@example.com' : 'student@school.ac.th'}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2.5 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--color-primary)]"
                  />
                </label>
              )}

              <p className="text-[11px] text-[var(--color-text-muted)] leading-relaxed">
                {inviteDialog.role === 'parent'
                  ? parentProvisionMode === 'instant'
                    ? `ผู้ปกครองจะเข้าสู่ระบบได้ที่จุดเดียวกับนักเรียน (เลือกรหัสโรงเรียน ${schoolShortCode.toUpperCase()} แล้วเลือก "ผู้ปกครอง") โดยใช้เบอร์โทรศัพท์หรือรหัสนักเรียนของบุตรหลาน โดยไม่ต้องมีอีเมล`
                    : 'เมื่อผู้ปกครองกดลิงก์เชิญและตั้งรหัสผ่านแล้ว ระบบจะเชื่อมบัญชีผู้ปกครองกับข้อมูลนักเรียนคนนี้โดยอัตโนมัติ'
                  : 'เมื่อนักเรียนกดลิงก์ในอีเมลและตั้งรหัสผ่านแล้ว บัญชีจะเชื่อมกับรหัสนักเรียนและเปิดใช้งานทันที'}
              </p>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--color-border)]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-body)] hover:bg-[var(--color-card-subtle)] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  disabled={invitingStudentId === inviteDialog.student.id}
                  className="px-4 py-2 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {inviteDialog.role === 'parent' && parentProvisionMode === 'instant' ? (
                    <KeyRound className="w-3.5 h-3.5" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {invitingStudentId === inviteDialog.student.id
                      ? 'กำลังดำเนินการ...'
                      : inviteDialog.role === 'parent' && parentProvisionMode === 'instant'
                      ? 'สร้างบัญชีผู้ปกครองทันที'
                      : 'ส่งคำเชิญ'}
                  </span>
                </button>
              </div>
            </>
          )}
        </form>
      )}
    </BaseModal>
  );
};
