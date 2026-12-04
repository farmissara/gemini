import React from 'react';
import { GraduationCap, X } from 'lucide-react';
import type { Student } from '../../types';
import { BaseModal } from '../../components/common/BaseModal';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface RoomPresetModalProps {
  isOpen: boolean;
  onClose: () => void;
  gradeLevels: string[];
  roomOptions: string[];
  students: Student[];
  newPresetGradeInput: string;
  onChangeNewPresetGradeInput: (val: string) => void;
  newPresetRoomInput: string;
  onChangeNewPresetRoomInput: (val: string) => void;
  editingRoomOption: string | null;
  onChangeEditingRoomOption: (room: string | null) => void;
  roomOptionDraft: string;
  onChangeRoomOptionDraft: (draft: string) => void;
  roomPresetError: string | null;
  onChangeRoomPresetError: (err: string | null) => void;
  isSavingRoomOptions: boolean;
  onUpdateGradePresets: (gradeLevels: string[]) => void;
  onSaveRoomOptions: (nextOptions: string[]) => Promise<boolean>;
  onBatchUpdateStudents?: (students: Student[]) => void;
  onRequestConfirm: (opts: {
    title: string;
    description: string;
    confirmLabel: string;
    action: () => Promise<void> | void;
  }) => void;
}

export const RoomPresetModal: React.FC<RoomPresetModalProps> = ({
  isOpen,
  onClose,
  gradeLevels,
  roomOptions,
  students,
  newPresetGradeInput,
  onChangeNewPresetGradeInput,
  newPresetRoomInput,
  onChangeNewPresetRoomInput,
  editingRoomOption,
  onChangeEditingRoomOption,
  roomOptionDraft,
  onChangeRoomOptionDraft,
  roomPresetError,
  onChangeRoomPresetError,
  isSavingRoomOptions,
  onUpdateGradePresets,
  onSaveRoomOptions,
  onBatchUpdateStudents,
  onRequestConfirm,
}) => {
  const { isSchool, terms } = useOrgTerminology('th');
  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={`ตั้งค่า${terms.group}และ${terms.groupSub}ของ${terms.orgUnit}`}
      icon={<GraduationCap className="w-4 h-4 text-[var(--color-primary-text)]" />}
      maxWidthClass="max-w-xl"
      heightClass="max-h-[90vh]"
      zIndexClass="z-50"
      bodyClassName="flex-1 min-h-0 overflow-y-auto p-5 space-y-4 text-xs"
    >
      <div className="space-y-2">
        <div className="font-bold text-[var(--color-text-title)]">{terms.group} ({gradeLevels.length})</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newPresetGradeInput}
            onChange={(e) => onChangeNewPresetGradeInput(e.target.value)}
            placeholder={
              isSchool
                ? 'เพิ่มระดับชั้น เช่น เตรียมอนุบาล หรือ ปวช.1'
                : `เพิ่ม${terms.group} เช่น กลุ่ม/สายงานใหม่`
            }
            className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
          />
          <button
            type="button"
            onClick={() => {
              const val = newPresetGradeInput.trim();
              if (!val) return;
              onUpdateGradePresets([...gradeLevels, val]);
              onChangeNewPresetGradeInput('');
            }}
            className="px-3 py-1.5 rounded-xl bg-[var(--color-primary)] text-white font-bold cursor-pointer"
          >
            + เพิ่ม
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {gradeLevels.map((lvl) => (
            <span
              key={lvl}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)]"
            >
              <span>{lvl}</span>
              {gradeLevels.length > 1 && (
                <button
                  type="button"
                  onClick={() => onUpdateGradePresets(gradeLevels.filter((x) => x !== lvl))}
                  className="text-rose-600 font-bold cursor-pointer inline-flex items-center"
                  aria-label={`ลบ${terms.group} ${lvl}`}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--color-border)] pt-3">
        <div className="font-bold text-[var(--color-text-title)]">{terms.groupSub} ({roomOptions.length})</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={newPresetRoomInput}
            onChange={(e) => onChangeNewPresetRoomInput(e.target.value)}
            placeholder={
              isSchool
                ? 'เพิ่มห้องเรียน เช่น ม.4/3 หรือ EP-1'
                : `เพิ่ม${terms.groupSub} เช่น ทีม A หรือ แผนกปฏิบัติการ`
            }
            className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-[var(--color-text-title)]"
          />
          <button
            type="button"
            onClick={() => {
              const val = newPresetRoomInput.trim();
              if (!val) return;
              if (roomOptions.some((room) => room.toLocaleLowerCase() === val.toLocaleLowerCase())) {
                onChangeRoomPresetError(`มีชื่อ${terms.groupSub}นี้อยู่แล้ว`);
                return;
              }
              void onSaveRoomOptions([...roomOptions, val]).then((saved) => {
                if (saved) onChangeNewPresetRoomInput('');
              });
            }}
            disabled={isSavingRoomOptions}
            className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
          >
            + เพิ่ม{isSchool ? 'ห้อง' : terms.groupSub}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {roomOptions.map((room) => (
            <span
              key={room}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)]"
            >
              {editingRoomOption === room ? (
                <>
                  <input
                    autoFocus
                    value={roomOptionDraft}
                    onChange={(event) => onChangeRoomOptionDraft(event.target.value)}
                    className="w-28 px-1 py-0.5 rounded border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-title)]"
                  />
                  <button
                    type="button"
                    disabled={isSavingRoomOptions}
                    onClick={() => {
                      const nextName = roomOptionDraft.trim();
                      if (!nextName) {
                        onChangeRoomPresetError(`ชื่อ${terms.groupSub}ต้องไม่ว่าง`);
                        return;
                      }
                      if (
                        roomOptions.some(
                          (item) => item !== room && item.toLocaleLowerCase() === nextName.toLocaleLowerCase()
                        )
                      ) {
                        onChangeRoomPresetError(`มีชื่อ${terms.groupSub}นี้อยู่แล้ว`);
                        return;
                      }
                      const assignedStudents = students.filter((student) => student.room === room);
                      const applyRenameRoom = () => {
                        void onSaveRoomOptions(roomOptions.map((item) => (item === room ? nextName : item))).then(
                          (saved) => {
                            if (!saved) return;
                            if (assignedStudents.length > 0) {
                              onBatchUpdateStudents?.(
                                assignedStudents.map((student) => ({ ...student, room: nextName }))
                              );
                            }
                            onChangeEditingRoomOption(null);
                            onChangeRoomOptionDraft('');
                          }
                        );
                      };
                      if (assignedStudents.length > 0) {
                        onRequestConfirm({
                          title: `ยืนยันเปลี่ยนชื่อ${terms.groupSub}`,
                          description: `เปลี่ยนชื่อ${terms.groupSub}และแก้ข้อมูล${terms.member} ${assignedStudents.length} คนจาก "${room}" เป็น "${nextName}" หรือไม่?`,
                          confirmLabel: `ยืนยันเปลี่ยนชื่อ${isSchool ? 'ห้อง' : terms.groupSub}`,
                          action: applyRenameRoom,
                        });
                        return;
                      }
                      applyRenameRoom();
                    }}
                    className="text-emerald-700 font-bold cursor-pointer disabled:opacity-50"
                  >
                    บันทึก
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeEditingRoomOption(null)}
                    className="text-[var(--color-text-muted)] font-bold cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </>
              ) : (
                <>
                  <span>{room}</span>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeEditingRoomOption(room);
                      onChangeRoomOptionDraft(room);
                      onChangeRoomPresetError(null);
                    }}
                    className="text-blue-700 font-bold cursor-pointer"
                    aria-label={`แก้ไข${isSchool ? 'ห้อง' : terms.groupSub} ${room}`}
                  >
                    แก้ไข
                  </button>
                  {roomOptions.length > 1 && (
                    <button
                      type="button"
                      disabled={isSavingRoomOptions}
                      onClick={() => {
                        const assigned = students.filter((student) => student.room === room).length;
                        const note =
                          assigned > 0
                            ? ` มี${terms.member} ${assigned} คนที่ยังใช้ชื่อนี้ในทะเบียน (จะไม่ลบข้อมูล${terms.member})`
                            : '';
                        onRequestConfirm({
                          title: `ยืนยันลบ${terms.groupSub}จากตัวเลือก`,
                          description: `ลบ "${room}" ออกจากรายการ${isSchool ? 'ห้อง' : terms.groupSub}ที่เลือกได้หรือไม่?${note}`,
                          confirmLabel: `ยืนยันลบ${isSchool ? 'ห้อง' : terms.groupSub}`,
                          action: async () => {
                            await onSaveRoomOptions(roomOptions.filter((item) => item !== room));
                          },
                        });
                      }}
                      className="text-rose-600 font-bold cursor-pointer disabled:opacity-50"
                      aria-label={`ลบ${isSchool ? 'ห้อง' : terms.groupSub} ${room}`}
                    >
                      ลบ
                    </button>
                  )}
                </>
              )}
            </span>
          ))}
        </div>
        {roomPresetError && (
          <p role="alert" className="text-xs font-semibold text-rose-700">
            {roomPresetError}
          </p>
        )}
        {isSavingRoomOptions && (
          <p role="status" className="text-xs text-[var(--color-text-muted)]">
            กำลังบันทึกรายการ{terms.groupSub}...
          </p>
        )}
      </div>
    </BaseModal>
  );
};
