import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Sparkles, Wand2 } from 'lucide-react';
import { BaseModal } from '../../components/common/BaseModal';
import {
  deriveRequirementsFromCourses,
  solveWeeklyTimetable,
  type TimetableSolverResult,
} from '../../lib/timetableAutoSolver';
import type { Course, SchoolPeriodTime, TimetableSlot } from '../../types';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface TimetableAutoSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  schoolId: string;
  academicYear: string;
  semester: string;
  courses: Course[];
  uniqueClassRooms: string[];
  lessonPeriods: SchoolPeriodTime[];
  existingSlots: TimetableSlot[];
  onApplySlots: (newSlots: TimetableSlot[]) => Promise<void> | void;
}

export const TimetableAutoSolverModal: React.FC<TimetableAutoSolverModalProps> = ({
  isOpen,
  onClose,
  schoolId,
  academicYear,
  semester,
  courses,
  uniqueClassRooms,
  lessonPeriods,
  existingSlots,
  onApplySlots,
}) => {
  const { isSchool, terms } = useOrgTerminology('th');
  const [selectedRooms, setSelectedRooms] = useState<string[]>(() => uniqueClassRooms.slice(0, 3));
  const [preserveExisting, setPreserveExisting] = useState(true);
  const [maxConsecutive, setMaxConsecutive] = useState(3);
  const [previewResult, setPreviewResult] = useState<TimetableSolverResult | null>(null);
  const [applying, setApplying] = useState(false);

  const derivedRequirements = useMemo(
    () =>
      deriveRequirementsFromCourses({
        courses,
        targetClassRooms: selectedRooms,
      }),
    [courses, selectedRooms]
  );

  const toggleRoom = (room: string) => {
    setPreviewResult(null);
    setSelectedRooms((prev) =>
      prev.includes(room) ? prev.filter((r) => r !== room) : [...prev, room]
    );
  };

  const handleRunSolver = () => {
    const result = solveWeeklyTimetable({
      schoolId,
      academicYear,
      semester,
      lessonPeriods,
      requirements: derivedRequirements,
      existingSlots,
      preserveExistingSlots: preserveExisting,
      maxConsecutiveTeacherPeriods: maxConsecutive,
    });
    setPreviewResult(result);
  };

  const handleApply = async () => {
    if (!previewResult || previewResult.placedSlots.length === 0) return;
    setApplying(true);
    try {
      await onApplySlots(previewResult.placedSlots);
      onClose();
    } finally {
      setApplying(false);
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      maxWidthClass="max-w-2xl"
      title={isSchool ? 'จัดตารางสอนอัตโนมัติอัจฉริยะ (Auto-Timetable Constraint Solver)' : `จัด${terms.operationsTitle}อัตโนมัติอัจฉริยะ (Auto-Schedule Solver)`}
      subtitle={
        isSchool
          ? 'ตรวจสอบการชนของห้องเรียน ครูผู้สอน ห้องปฏิบัติการพิเศษ และจำกัดคาบสอนต่อเนื่องให้อัตโนมัติ'
          : `ตรวจสอบการชนของ${terms.groupSub} ${terms.leader} สถานที่ปฏิบัติงาน และจำกัด${terms.periodUnit}ต่อเนื่องให้อัตโนมัติ`
      }
      footer={
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold cursor-pointer"
          >
            ปิด
          </button>
          <button
            type="button"
            disabled={selectedRooms.length === 0 || derivedRequirements.length === 0}
            onClick={handleRunSolver}
            className="px-4 py-2 rounded-xl border border-[var(--color-primary)] text-[var(--color-primary)] text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span>จำลองการจัดตาราง (Dry Run)</span>
          </button>
          {previewResult && previewResult.placedSlots.length > 0 && (
            <button
              type="button"
              disabled={applying}
              onClick={() => void handleApply()}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {applying
                  ? 'กำลังบันทึก...'
                  : `นำเข้า${terms.operationsTitle} (${previewResult.placedSlots.length} ${terms.periodUnit})`}
              </span>
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <div>
          <label className="block font-bold mb-1.5">
            เลือก{terms.groupSub}เป้าหมาย ({selectedRooms.length} {isSchool ? 'ห้อง' : terms.groupSub} • {terms.course}ที่จับคู่ {derivedRequirements.length} รายการ)
          </label>
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
            {uniqueClassRooms.map((room) => {
              const active = selectedRooms.includes(room);
              return (
                <button
                  key={room}
                  type="button"
                  onClick={() => toggleRoom(room)}
                  className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                    active
                      ? 'bg-[var(--color-primary)] text-white border-[var(--color-primary)]'
                      : 'border-[var(--color-border)] bg-[var(--color-card)]'
                  }`}
                >
                  {room}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex items-center gap-2 p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] cursor-pointer">
            <input
              type="checkbox"
              checked={preserveExisting}
              onChange={(e) => {
                setPreserveExisting(e.target.checked);
                setPreviewResult(null);
              }}
            />
            <span>คง{terms.periodUnit}ที่จัดไว้แล้วเป็นค่าล็อก (ไม่จัดทับของเดิม)</span>
          </label>
          <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] flex items-center justify-between gap-2">
            <span className="font-semibold">จำกัด{terms.leader}{isSchool ? 'สอนต่อเนื่อง' : 'ปฏิบัติงานต่อเนื่อง'}สูงสุด/วัน:</span>
            <select
              value={maxConsecutive}
              onChange={(e) => {
                setMaxConsecutive(Number(e.target.value));
                setPreviewResult(null);
              }}
              className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)]"
            >
              <option value={2}>2 {terms.periodUnit}</option>
              <option value={3}>3 {terms.periodUnit}</option>
              <option value={4}>4 {terms.periodUnit}</option>
              <option value={5}>5 {terms.periodUnit}</option>
            </select>
          </div>
        </div>

        {previewResult && (
          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  จัดลงตารางสำเร็จ {previewResult.totalPlacedPeriods} / {previewResult.totalRequestedPeriods} {terms.periodUnit} (ชนกัน = 0)
                </span>
              </div>
            </div>

            {previewResult.unplacedRequirements.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1">
                <div className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{terms.course}ที่ยังลงไม่ครบ ({previewResult.unplacedRequirements.length} รายการ)</span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 text-[11px] text-amber-900 dark:text-amber-200">
                  {previewResult.unplacedRequirements.map((u) => (
                    <div key={u.requirement.id}>
                      • {u.requirement.classRoom} — {u.requirement.courseCode} {u.requirement.titleTh} ({u.placedPeriods}/{u.requestedPeriods} {terms.periodUnit})
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </BaseModal>
  );
};
