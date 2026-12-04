import React from 'react';
import { Check, FileText, X } from 'lucide-react';
import type { AppLanguage, LeaveRequest, LeaveStatus } from '../../types';
import { EmptyState } from '../../components/common/EmptyState';
import { PagedList } from '../../components/PagedList';
import { StatusBadge } from '../../components/common/StatusBadge';
import { TableActionMenu } from '../../components/common/TableActionMenu';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface AttendanceLeaveApprovalPanelProps {
  scopedLeaveRequests: LeaveRequest[];
  filteredLeaveRequests: LeaveRequest[];
  leaveFilter: 'all' | 'pending' | 'approved' | 'rejected';
  onChangeLeaveFilter: (filter: 'all' | 'pending' | 'approved' | 'rejected') => void;
  approvalNote: Record<string, string>;
  onChangeApprovalNote: (noteMap: Record<string, string>) => void;
  isRestrictedViewer: boolean;
  onUpdateLeaveStatus?: (leaveId: string, status: LeaveStatus, note?: string) => void;
  onBulkApproveNotice: (message: string) => void;
  lang: AppLanguage;
}

export const AttendanceLeaveApprovalPanel: React.FC<AttendanceLeaveApprovalPanelProps> = ({
  scopedLeaveRequests,
  filteredLeaveRequests,
  leaveFilter,
  onChangeLeaveFilter,
  approvalNote,
  onChangeApprovalNote,
  isRestrictedViewer,
  onUpdateLeaveStatus,
  onBulkApproveNotice,
  lang,
}) => {
  const { orgType, isSchool, terms } = useOrgTerminology(lang);
  const officialLeaveLabel = isSchool || orgType === 'government' ? 'ไปราชการ' : 'ลานอกสถานที่';
  const pendingRequests = scopedLeaveRequests.filter((r) => r.status === 'pending');

  return (
    <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
      <div className="saas-card text-[var(--color-text-body)]">
        <div className="saas-card-header">
          <div>
            <h2 className="type-section-title flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>พิจารณาและอนุมัติใบลาออนไลน์</span>
            </h2>
            <p className="type-meta mt-0.5">
              เมื่ออนุมัติ ระบบจะอัปเดตสถานะเช็คชื่อประจำวันให้อัตโนมัติ
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-semibold">
            {!isRestrictedViewer && onUpdateLeaveStatus && pendingRequests.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  pendingRequests.forEach((req) => {
                    onUpdateLeaveStatus(
                      req.id,
                      'approved',
                      approvalNote[req.id] ||
                        (isSchool
                          ? 'อนุมัติแบบรวมรายการโดยครู/ผู้ดูแล'
                          : `อนุมัติแบบรวมรายการโดย${terms.leader}/${terms.adminLabel}`)
                    );
                  });
                  onBulkApproveNotice(
                    lang === 'th'
                      ? `อนุมัติใบลาทั้งหมด ${pendingRequests.length} รายการ และอัปเดตสถานะเช็คชื่อเรียบร้อยแล้ว`
                      : `Approved ${pendingRequests.length} leave requests.`
                  );
                }}
                className="btn-action-success px-3 py-1.5"
                title="อนุมัติคำขอลาที่รอดำเนินการทั้งหมดพร้อมกัน"
              >
                <Check className="w-3.5 h-3.5" />
                <span>อนุมัติทั้งหมด ({pendingRequests.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onChangeLeaveFilter('all')}
              className={`py-1 border-b-2 transition cursor-pointer ${
                leaveFilter === 'all'
                  ? 'border-[var(--color-primary)] text-[var(--color-text-title)] font-bold'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
              }`}
            >
              ทั้งหมด ({scopedLeaveRequests.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeLeaveFilter('pending')}
              className={`py-1 border-b-2 transition cursor-pointer ${
                leaveFilter === 'pending'
                  ? 'border-amber-600 dark:border-amber-400 text-amber-800 dark:text-amber-300 font-bold'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-amber-800 dark:hover:text-amber-300'
              }`}
            >
              รออนุมัติ ({pendingRequests.length})
            </button>
            <button
              type="button"
              onClick={() => onChangeLeaveFilter('approved')}
              className={`py-1 border-b-2 transition cursor-pointer ${
                leaveFilter === 'approved'
                  ? 'border-emerald-600 dark:border-emerald-400 text-emerald-800 dark:text-emerald-300 font-bold'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-emerald-800 dark:hover:text-emerald-300'
              }`}
            >
              อนุมัติแล้ว ({scopedLeaveRequests.filter((r) => r.status === 'approved').length})
            </button>
          </div>
        </div>

        <div className="saas-card-body">
          {filteredLeaveRequests.length === 0 ? (
            <EmptyState
              compact
              icon={FileText}
              title="ไม่มีรายการใบลาในหมวดนี้"
              action={
                leaveFilter !== 'all'
                  ? { label: 'ดูใบลาทั้งหมด', onClick: () => onChangeLeaveFilter('all'), variant: 'neutral' }
                  : undefined
              }
            />
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              <PagedList
                items={filteredLeaveRequests}
                pageSize={4}
                renderItem={(req) => (
                  <div key={req.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <h4 className="type-card-title">{req.userName}</h4>
                        <span className="type-meta">
                          · {req.leaveType === 'sick' ? 'ลาป่วย' : req.leaveType === 'personal' ? 'ลากิจ' : officialLeaveLabel} ·{' '}
                          {req.gradeLevelOrDepartment}
                        </span>
                      </div>

                      <StatusBadge
                        size="xs"
                        status={req.status === 'approved' ? 'complete' : req.status === 'pending' ? 'pending' : 'delayed'}
                        label={req.status === 'approved' ? 'อนุมัติเรียบร้อย' : req.status === 'pending' ? 'รออนุมัติ' : 'ไม่อนุมัติ'}
                        className="self-start sm:self-auto"
                      />
                    </div>

                    <div className="space-y-1">
                      <p className="type-meta">
                        {req.startDate} – {req.endDate} · ยื่นเมื่อ {req.createdAt}
                      </p>
                      <p className="type-body">"{req.reason}"</p>
                      {req.attachmentUrl && (
                        <div className="pt-1.5">
                          <span className="type-meta block mb-1">เอกสารแนบ</span>
                          <img
                            src={req.attachmentUrl}
                            alt="Certificate"
                            className="w-32 h-20 rounded-lg object-cover border border-[var(--color-border)]"
                          />
                        </div>
                      )}
                    </div>

                    {req.status === 'pending' && onUpdateLeaveStatus && !isRestrictedViewer && (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
                        <input
                          type="text"
                          placeholder="หมายเหตุการอนุมัติ (ถ้ามี)..."
                          value={approvalNote[req.id] || ''}
                          onChange={(e) => onChangeApprovalNote({ ...approvalNote, [req.id]: e.target.value })}
                          className="px-3 py-1.5 rounded-lg border border-[var(--color-border)] text-xs text-[var(--color-text-title)] flex-1 bg-[var(--color-card-subtle)]"
                        />
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => onUpdateLeaveStatus(req.id, 'approved', approvalNote[req.id])}
                            className="btn-action-success px-3 py-1.5"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>อนุมัติ</span>
                          </button>
                          <TableActionMenu
                            ariaLabel={`ตัวเลือกคำขอลาของ ${req.userName}`}
                            menuWidth={170}
                            items={[
                              {
                                id: 'reject_leave',
                                label: 'ปฏิเสธคำขอลา',
                                icon: <X className="w-3.5 h-3.5" />,
                                variant: 'danger',
                                onClick: () => onUpdateLeaveStatus(req.id, 'rejected', approvalNote[req.id]),
                              },
                            ]}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
