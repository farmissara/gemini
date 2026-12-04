import React from 'react';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import type { AppLanguage, AttendanceRecord, CampusGateGeofence, Student } from '../../types';
import { AttendanceCheckinHeatmap } from '../../components/AttendanceCheckinHeatmap';
import { AttendanceMonthlyTrendLineChart } from '../../components/AttendanceMonthlyTrendLineChart';
import { PaginatedTableRows } from '../../components/common/PaginatedTableRows';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

export interface MonthlySummaryItem {
  student: Student;
  totalDays: number;
  presentDays: number;
  lateDays: number;
  sickDays: number;
  absentDays: number;
  rate: number;
  isQualified: boolean;
}

interface AttendanceExportReportsPanelProps {
  scopedAttendance: AttendanceRecord[];
  scopedStudents: Student[];
  campusGates: CampusGateGeofence[];
  classFilter: string;
  monthlySummary: MonthlySummaryItem[];
  isRestrictedViewer: boolean;
  onOpenImportModal: () => void;
  onExportDailyCsv: () => void;
  onExportMonthlySummaryCsv: () => void;
  lang: AppLanguage;
}

export const AttendanceExportReportsPanel: React.FC<AttendanceExportReportsPanelProps> = ({
  scopedAttendance,
  scopedStudents,
  campusGates,
  classFilter,
  monthlySummary,
  isRestrictedViewer,
  onOpenImportModal,
  onExportDailyCsv,
  onExportMonthlySummaryCsv,
  lang,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-4">
      <div className="saas-card text-[var(--color-text-body)]">
        <div className="saas-card-header">
          <div>
            <h2 className="type-section-title flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
              <span>{isSchool ? 'ส่งออกรายงานสถิติการเข้าเรียน' : 'ส่งออกรายงานสถิติการลงเวลา'}</span>
            </h2>
            <p className="type-meta mt-0.5">
              {isSchool
                ? 'ไฟล์ CSV (UTF-8) รองรับภาษาไทย พร้อมสรุปสิทธิ์สอบ (เกณฑ์ 80%)'
                : `ไฟล์ CSV (UTF-8) รองรับภาษาไทย พร้อมสรุปเกณฑ์เวลา${terms.orgUnit} (80%)`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="saas-control-group">
              {!isRestrictedViewer && (
                <button
                  type="button"
                  onClick={onOpenImportModal}
                  className="btn-icon-tool"
                  title={isSchool ? 'นำเข้าบันทึกการเข้าเรียนจากไฟล์ Excel / CSV' : 'นำเข้าบันทึกการลงเวลาจากไฟล์ Excel / CSV'}
                  aria-label={isSchool ? 'นำเข้าบันทึกการเข้าเรียนจากไฟล์ Excel หรือ CSV' : 'นำเข้าบันทึกการลงเวลาจากไฟล์ Excel หรือ CSV'}
                >
                  <Upload className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                </button>
              )}
              <button
                type="button"
                onClick={onExportDailyCsv}
                className="btn-icon-tool"
                title="ดาวน์โหลดรายการเข้า-ออกรายวัน (CSV)"
                aria-label="ดาวน์โหลดรายการเข้า-ออกรายวัน CSV"
              >
                <Download className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
              </button>
            </div>
            <button
              type="button"
              onClick={onExportMonthlySummaryCsv}
              className="btn-action-success px-3 py-1.5"
              title={isSchool ? 'ส่งออกสรุปสิทธิ์สอบ (มส.) รายเดือนเป็นไฟล์ CSV' : 'ส่งออกสรุปสถิติเวลาปฏิบัติงานรายเดือนเป็นไฟล์ CSV'}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>ส่งออก Excel รายเดือน</span>
            </button>
          </div>
        </div>

        <div className="saas-card-body space-y-5">
          <AttendanceCheckinHeatmap
            attendance={scopedAttendance}
            campusGates={campusGates}
            lang={lang}
          />

          <AttendanceMonthlyTrendLineChart
            attendance={scopedAttendance}
            students={scopedStudents}
            lang={lang}
            selectedRoom={classFilter}
          />

          <div className="space-y-2.5">
            <h3 className="type-card-title">
              {isSchool ? 'ตารางสรุปการเข้าเรียนและสิทธิ์สอบประจำเดือน' : 'ตารางสรุปการลงเวลาและเกณฑ์เวลาประจำเดือน'}
            </h3>

            <div className="border border-[var(--color-border)] rounded-xl overflow-x-auto">
              <table className="table-comfortable w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-[var(--color-card-subtle)] text-[var(--color-text-title)] border-b border-[var(--color-border)]">
                  <tr>
                    <th className="p-3">{terms.memberIdLabel}</th>
                    <th className="p-3">ชื่อ-นามสกุล</th>
                    <th className="p-3">{isSchool ? 'ชั้น / ห้อง' : `${terms.group} / ${terms.groupSub}`}</th>
                    <th className="p-3 text-center">{isSchool ? 'มาเรียน' : 'เข้าตรงเวลา'}</th>
                    <th className="p-3 text-center">มาสาย</th>
                    <th className="p-3 text-center">ลา</th>
                    <th className="p-3 text-center">ขาด</th>
                    <th className="p-3 text-center">อัตรา</th>
                    <th className="p-3 text-center">{isSchool ? 'สิทธิ์สอบ' : 'เกณฑ์เวลา'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  <PaginatedTableRows
                    items={monthlySummary}
                    colSpan={9}
                    renderRow={(m) => (
                      <tr key={m.student.id} className="hover:bg-[var(--color-card-subtle)] transition">
                        <td className="p-3 font-mono type-meta">{m.student.studentIdNumber}</td>
                        <td className="p-3 type-card-title">
                          {m.student.firstNameTh} {m.student.lastNameTh}
                        </td>
                        <td className="p-3 type-body">
                          {m.student.gradeLevel} {m.student.room}
                        </td>
                        <td className="p-3 text-center text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
                          {m.presentDays}
                        </td>
                        <td className="p-3 text-center text-amber-800 dark:text-amber-300 font-bold tabular-nums">
                          {m.lateDays}
                        </td>
                        <td className="p-3 text-center text-[var(--color-primary-text)] font-bold tabular-nums">
                          {m.sickDays}
                        </td>
                        <td className="p-3 text-center text-rose-700 dark:text-rose-300 font-bold tabular-nums">
                          {m.absentDays}
                        </td>
                        <td className="p-3 text-center font-mono font-bold text-[var(--color-text-title)] tabular-nums">
                          {m.rate}%
                        </td>
                        <td className="p-3 text-center">
                          <StatusBadge
                            size="xs"
                            status={m.isQualified ? 'complete' : 'delayed'}
                            label={m.isQualified ? 'ผ่านเกณฑ์' : isSchool ? 'เสี่ยง มส.' : 'ต่ำกว่าเกณฑ์'}
                            title={
                              m.isQualified
                                ? `อัตราลงเวลา ${m.rate}% (ผ่านเกณฑ์ 80%)`
                                : isSchool
                                  ? `อัตราเข้าเรียน ${m.rate}% (ต่ำกว่า 80% เสี่ยง มส.)`
                                  : `อัตราลงเวลา ${m.rate}% (ต่ำกว่าเกณฑ์ 80%)`
                            }
                          />
                        </td>
                      </tr>
                    )}
                  />
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
