import React from 'react';
import type { Course, ExamRemediationType, Student } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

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
  const { isSchool, terms } = useOrgTerminology('th');
  if (!target) return null;

  return (
    <BaseModal
      isOpen={true}
      onClose={() => !isSaving && onClose()}
      zIndexClass="z-50"
      maxWidthClass="max-w-md"
      title={isSchool ? 'บันทึกซ่อมเสริมเวลาเรียนแก้ มส.' : `บันทึกชดเชยเวลา${terms.course}`}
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
          <span className="font-semibold text-[var(--color-text-title)]">
            {isSchool ? 'รูปแบบการซ่อมเสริม' : 'รูปแบบการชดเชยเวลา'}
          </span>
          <select
            value={remediationType}
            onChange={(e) => onChangeRemediationType(e.target.value as ExamRemediationType)}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
          >
            <option value="makeup_class">
              {isSchool ? 'เข้าเรียนชดเชย / สอนเสริมเพิ่มเติม' : 'เข้าร่วมกิจกรรม/อบรมชดเชย'}
            </option>
            <option value="assignment_credit">
              {isSchool ? 'ส่งชิ้นงาน/โครงงานเทียบเวลาเรียน' : 'ส่งมอบงานเทียบเวลา'}
            </option>
            <option value="medical_waiver">
              {isSchool ? 'ใบรับรองแพทย์/ยกเว้นเวลาเรียนตามระเบียบ' : 'ใบรับรองแพทย์/ยกเว้นตามระเบียบ'}
            </option>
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
          <span className="font-semibold text-[var(--color-text-title)]">
            {isSchool ? 'ชื่อกิจกรรม/หัวข้อซ่อมเสริม' : 'ชื่อกิจกรรม/หัวข้อชดเชย'}
          </span>
          <input
            type="text"
            required
            value={remediationTitle}
            onChange={(e) => onChangeRemediationTitle(e.target.value)}
            placeholder={
              isSchool
                ? 'เช่น เรียนชดเชยหลังเลิกเรียน / แบบฝึกหัดชุดที่ 1-3'
                : 'เช่น เข้าอบรมชดเชยรอบเพิ่มเติม / ส่งมอบงานชดเชย'
            }
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-[var(--color-text-title)]"
          />
        </label>
        <label className="block space-y-1">
          <span className="font-semibold text-[var(--color-text-title)]">หมายเหตุ (ถ้ามี)</span>
          <textarea
            rows={2}
            value={remediationNotes}
            onChange={(e) => onChangeRemediationNotes(e.target.value)}
            placeholder={
              isSchool
                ? 'รายละเอียดเพิ่มเติมสำหรับแจ้งผู้ปกครองและบันทึก ปพ.5'
                : `รายละเอียดเพิ่มเติมสำหรับแจ้ง${terms.guardian}และบันทึก${terms.evaluationDoc}`
            }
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
            {isSaving ? 'กำลังบันทึก...' : isSchool ? 'บันทึกชดเชยเวลาเรียน' : 'บันทึกชดเชยเวลา'}
          </button>
        </div>
      </form>
    </BaseModal>
  );
};
