import React from 'react';
import type { Course, ExamRemediationType, Student } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';

interface GradebookRemediationModalProps {
  target: { student: Student; course: Course } | null;
  remediationType: ExamRemediationType;
  onChangeRemediationType: (type: ExamRemediationType) => void;
  remediationHours: number;
  onChangeRemediationHours: (hours: number) => void;
  remediationTitle: string;
  onChangeRemediationTitle: (title: string) => void;
  remediationNotes: string;
  onChangeRemediationNotes: (notes: string) => void;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: () => Promise<void>;
}

export const GradebookRemediationModal: React.FC<GradebookRemediationModalProps> = ({
  target,
  remediationType,
  onChangeRemediationType,
  remediationHours,
  onChangeRemediationHours,
  remediationTitle,
  onChangeRemediationTitle,
  remediationNotes,
  onChangeRemediationNotes,
  isSaving,
  onClose,
  onSubmit,
}) => {
  if (!target) return null;

  return (
    <BaseModal
      isOpen={true}
      onClose={() => !isSaving && onClose()}
      zIndexClass="z-50"
      maxWidthClass="max-w-md"
      title="บันทึกซ่อมเสริมเวลาเรียนแก้ มส."
      subtitle={`${target.student.firstNameTh} ${target.student.lastNameTh} • ${target.course.code} ${target.course.titleTh}`}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (isSaving || !remediationTitle.trim()) return;
          await onSubmit();
        }}
        className="space-y-3 text-xs"
      >
        <label className="block space-y-1">
          <span className="font-semibold text-[var(--color-text-title)]">รูปแบบการซ่อมเสริม</span>
          <select
            value={remediationType}
            onChange={(e) => onChangeRemediationType(e.target.value as ExamRemediationType)}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
          >
            <option value="makeup_class">เข้าเรียนชดเชย / สอนเสริมเพิ่มเติม</option>
            <option value="assignment_credit">ส่งชิ้นงาน/โครงงานเทียบเวลาเรียน</option>
            <option value="medical_waiver">ใบรับรองแพทย์/ยกเว้นเวลาเรียนตามระเบียบ</option>
          </select>
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-[var(--color-text-title)]">จำนวนชั่วโมงชดเชยที่อนุมัติ</span>
          <input
            type="number"
            min={0.5}
            max={60}
            step={0.5}
            required
            value={remediationHours}
            onChange={(e) => onChangeRemediationHours(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 font-mono text-[var(--color-text-title)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-[var(--color-text-title)]">ชื่อกิจกรรม/หัวข้อซ่อมเสริม</span>
          <input
            type="text"
            required
            value={remediationTitle}
            onChange={(e) => onChangeRemediationTitle(e.target.value)}
            placeholder="เช่น เรียนชดเชยหลังเลิกเรียน / แบบฝึกหัดชุดที่ 1-3"
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-[var(--color-text-title)]">หมายเหตุ (ถ้ามี)</span>
          <textarea
            rows={2}
            value={remediationNotes}
            onChange={(e) => onChangeRemediationNotes(e.target.value)}
            placeholder="รายละเอียดเพิ่มเติมสำหรับแจ้งผู้ปกครองและบันทึก ปพ.5"
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
          />
        </label>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl border border-[var(--color-border)] text-[var(--color-text-body)] font-semibold cursor-pointer"
          >
            ยกเลิก
          </button>
          <button
            type="submit"
            disabled={isSaving || !remediationTitle.trim()}
            className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer"
          >
            {isSaving ? 'กำลังบันทึก...' : 'บันทึกชดเชยเวลาเรียน'}
          </button>
        </div>
      </form>
    </BaseModal>
  );
};
