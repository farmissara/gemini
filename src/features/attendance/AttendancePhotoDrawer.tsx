import React from 'react';
import { X } from 'lucide-react';
import type { AttendanceRecord } from '../../types';
import AttendancePhoto from '../../components/AttendancePhoto';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface AttendancePhotoDrawerProps {
  record: AttendanceRecord | null;
  onClose: () => void;
}

export const AttendancePhotoDrawer: React.FC<AttendancePhotoDrawerProps> = ({ record, onClose }) => {
  const { isSchool, terms } = useOrgTerminology('th');
  if (!record) return null;

  return (
    <div className="saas-drawer-backdrop animate-in fade-in duration-150" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="รูปถ่ายเช็คชื่อตอนผ่านประตู"
        onClick={(e) => e.stopPropagation()}
        className="saas-drawer-panel animate-in slide-in-from-right duration-200 text-[var(--color-text-body)]"
      >
        <div className="p-4 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h4 className="type-section-title truncate">{record.userName || 'รูปถ่ายเช็คชื่อตอนผ่านประตู'}</h4>
            <p className="type-meta tabular-nums">
              {record.date} · {record.time} น.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon-tool"
            aria-label="ปิดหน้าต่างรูปถ่าย"
            title="ปิด"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="relative rounded-xl overflow-hidden aspect-4/3 max-h-72 border border-[var(--color-border)] bg-slate-950 flex items-center justify-center">
            <AttendancePhoto src={record.photoUrl} alt="Selfie Zoom" className="w-full h-full object-contain" />
            <div className="absolute bottom-2 left-2 right-2 p-2 rounded-lg bg-black/75 backdrop-blur-md text-white type-meta flex items-center justify-between gap-2">
              <span className="truncate">{record.location?.geofenceZoneName || (isSchool ? 'ประตูโรงเรียน' : `จุดสแกน${terms.orgUnit}`)}</span>
              {typeof record.location?.distanceMeters === 'number' && (
                <span className="font-mono shrink-0">ระยะห่าง {record.location.distanceMeters} ม.</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] divide-y divide-[var(--color-border)]">
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="type-meta">รหัส / {isSchool ? 'ห้อง' : terms.groupSub}</span>
              <span className="type-card-title font-mono">
                {record.studentId} · {record.userDepartmentOrRoom || '-'}
              </span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="type-meta">หมายเหตุ</span>
              <span className="type-meta text-right">{record.remarks || (isSchool ? 'สแกนประตู' : 'สแกนจุดลงเวลา')}</span>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-card-subtle)] flex justify-end">
          <button type="button" onClick={onClose} className="btn-action-primary px-4 py-2">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
