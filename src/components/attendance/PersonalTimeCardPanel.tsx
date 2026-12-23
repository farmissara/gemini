import React, { useState } from 'react';
import {
  Camera,
  Clock,
  Eye,
  FileEdit,
  FileText,
  MoreVertical,
} from 'lucide-react';
import type { AppLanguage, AttendanceCheckType, AttendanceRecord } from '../../types';
import AttendancePhoto from '../AttendancePhoto';
import { BaseModal } from '../common/BaseModal';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';
import {
  formatShortAttendanceTime,
  getCompletenessLabel,
  getStatusLabel,
  resolveRecordPhotoSource,
  type PersonalDailyAttendanceRow,
} from '../../lib/personalAttendanceHistory';

interface PersonalTimeCardPanelProps {
  lang: AppLanguage;
  personName?: string;
  todayCheckInRecord?: AttendanceRecord;
  todayCheckOutRecord?: AttendanceRecord;
  rows: PersonalDailyAttendanceRow[];
  activeCheckType?: AttendanceCheckType;
  onSelectCheckType?: (type: AttendanceCheckType) => void;
  onOpenCorrectionFromHistory?: (row: PersonalDailyAttendanceRow) => void;
  onOpenLeaveFromHistory?: (row: PersonalDailyAttendanceRow) => void;
  showPairedTimeCards?: boolean;
  showHistoryTable?: boolean;
  historyMaxHeightClass?: string;
}

export const PersonalTimeCardPanel: React.FC<PersonalTimeCardPanelProps> = ({
  lang,
  personName,
  todayCheckInRecord,
  todayCheckOutRecord,
  rows,
  activeCheckType,
  onSelectCheckType,
  onOpenCorrectionFromHistory,
  onOpenLeaveFromHistory,
  showPairedTimeCards = true,
  showHistoryTable = true,
  historyMaxHeightClass = 'max-h-[340px]',
}) => {
  const { orgType, isSchool, terms } = useOrgTerminology(lang);
  const checkInThLabel = isSchool ? 'เข้าโรงเรียน' : `เข้า${terms.orgUnit}`;
  const checkOutThLabel = isSchool ? 'ออกโรงเรียน' : `ออก${terms.orgUnit}`;
  const [historyFilter, setHistoryFilter] = useState<
    'all' | 'present' | 'late' | 'incomplete' | 'absent_leave'
  >('all');
  const [actionRowMenu, setActionRowMenu] = useState<PersonalDailyAttendanceRow | null>(null);
  const [photoPreviewTarget, setPhotoPreviewTarget] = useState<{
    title: string;
    dateLabel: string;
    checkInRecord?: AttendanceRecord;
    checkOutRecord?: AttendanceRecord;
  } | null>(null);

  const todayCheckInPhotoSrc = resolveRecordPhotoSource(todayCheckInRecord);
  const todayCheckOutPhotoSrc = resolveRecordPhotoSource(todayCheckOutRecord);
  const todayCheckInDisplayTime = formatShortAttendanceTime(todayCheckInRecord?.time);
  const todayCheckOutDisplayTime = formatShortAttendanceTime(
    todayCheckOutRecord?.time || todayCheckInRecord?.checkOutTime
  );

  const incompleteCount = rows.filter((row) => row.isIncomplete).length;
  const filteredRows = rows.filter((row) => {
    if (historyFilter === 'all') return true;
    if (historyFilter === 'present') return row.statusKey === 'present';
    if (historyFilter === 'late') return row.statusKey === 'late';
    if (historyFilter === 'incomplete') return row.isIncomplete;
    return row.statusKey === 'absent' || row.statusKey === 'leave';
  });

  const todayDateLabel = new Date().toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const handleSlotClick = (slotType: AttendanceCheckType, photoSrc?: string) => {
    if (onSelectCheckType) {
      onSelectCheckType(slotType);
      return;
    }
    if (photoSrc || todayCheckInRecord || todayCheckOutRecord) {
      setPhotoPreviewTarget({
        title:
          personName ||
          (lang === 'th' ? 'ภาพถ่ายและเวลาลงเวลาวันนี้' : "Today's Attendance Photos"),
        dateLabel: todayDateLabel,
        checkInRecord: todayCheckInRecord,
        checkOutRecord: todayCheckOutRecord,
      });
    }
  };

  return (
    <div className="space-y-3">
      {/* 1. Paired Check-In / Check-Out Photo & Time Slots */}
      {showPairedTimeCards && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] grid grid-cols-2 divide-x divide-[var(--color-border)] overflow-hidden">
          <button
            type="button"
            onClick={() => handleSlotClick('check_in', todayCheckInPhotoSrc)}
            className={`p-3 flex flex-col items-center gap-2 text-center cursor-pointer transition border-b-2 ${
              activeCheckType === 'check_in'
                ? 'bg-emerald-50/75 dark:bg-emerald-950/25 border-b-emerald-600'
                : 'border-b-transparent hover:bg-[var(--color-card-subtle)]'
            }`}
          >
            <div
              onClick={(e) => {
                if (todayCheckInPhotoSrc) {
                  e.stopPropagation();
                  setPhotoPreviewTarget({
                    title: lang === 'th' ? 'ภาพลงเวลาวันนี้' : "Today's Check-in Photo",
                    dateLabel: todayDateLabel,
                    checkInRecord: todayCheckInRecord,
                    checkOutRecord: todayCheckOutRecord,
                  });
                }
              }}
              className="relative w-full max-w-[96px] aspect-[3/4] rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-center"
            >
              {todayCheckInPhotoSrc ? (
                <>
                  <AttendancePhoto
                    src={todayCheckInPhotoSrc}
                    alt={lang === 'th' ? `ภาพลงเวลา${checkInThLabel}` : 'Check-in photo'}
                    className="w-full h-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-slate-950/65 text-white flex items-center justify-center"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </span>
                </>
              ) : (
                <Camera className="w-6 h-6 text-[var(--color-text-muted)]/45" />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[var(--color-text-title)] tabular-nums">
                {todayCheckInDisplayTime ? `${todayCheckInDisplayTime} น.` : '-'}
              </p>
              <p
                className={`text-xs font-semibold ${
                  activeCheckType === 'check_in' || todayCheckInRecord
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {lang === 'th' ? checkInThLabel : 'Check In'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {todayCheckInRecord
                  ? (() => {
                      const todayRow = rows.find((r) => r.date === todayCheckInRecord.date);
                      const statusKey = todayRow?.statusKey ?? todayCheckInRecord.status;
                      if (statusKey === 'late') {
                        return lang === 'th' ? 'มาสาย' : 'Late';
                      }
                      if (todayRow?.completenessKey === 'in_progress') {
                        return lang === 'th' ? 'กำลังปฏิบัติงาน' : 'In progress';
                      }
                      return lang === 'th' ? 'ตรงเวลา' : 'On time';
                    })()
                  : onSelectCheckType
                    ? lang === 'th'
                      ? activeCheckType === 'check_in'
                        ? 'กำลังเลือก'
                        : 'แตะเพื่อเลือก'
                      : activeCheckType === 'check_in'
                        ? 'Selected'
                        : 'Tap to select'
                    : null}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => handleSlotClick('check_out', todayCheckOutPhotoSrc)}
            className={`p-3 flex flex-col items-center gap-2 text-center cursor-pointer transition border-b-2 ${
              activeCheckType === 'check_out'
                ? 'bg-indigo-50/75 dark:bg-indigo-950/25 border-b-indigo-600'
                : 'border-b-transparent hover:bg-[var(--color-card-subtle)]'
            }`}
          >
            <div
              onClick={(e) => {
                if (todayCheckOutPhotoSrc) {
                  e.stopPropagation();
                  setPhotoPreviewTarget({
                    title: lang === 'th' ? 'ภาพลงเวลาวันนี้' : "Today's Check-out Photo",
                    dateLabel: todayDateLabel,
                    checkInRecord: todayCheckInRecord,
                    checkOutRecord: todayCheckOutRecord,
                  });
                }
              }}
              className="relative w-full max-w-[96px] aspect-[3/4] rounded-xl overflow-hidden border border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-center"
            >
              {todayCheckOutPhotoSrc ? (
                <>
                  <AttendancePhoto
                    src={todayCheckOutPhotoSrc}
                    alt={lang === 'th' ? `ภาพลงเวลา${checkOutThLabel}` : 'Check-out photo'}
                    className="w-full h-full object-cover"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute bottom-1 right-1 w-6 h-6 rounded-lg bg-slate-950/65 text-white flex items-center justify-center"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </span>
                </>
              ) : (
                <Camera className="w-6 h-6 text-[var(--color-text-muted)]/45" />
              )}
            </div>
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[var(--color-text-title)] tabular-nums">
                {todayCheckOutDisplayTime ? `${todayCheckOutDisplayTime} น.` : '-'}
              </p>
              <p
                className={`text-xs font-semibold ${
                  activeCheckType === 'check_out' || todayCheckOutDisplayTime
                    ? 'text-indigo-700 dark:text-indigo-400'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {lang === 'th' ? checkOutThLabel : 'Check Out'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {todayCheckOutDisplayTime
                  ? lang === 'th'
                    ? 'บันทึกแล้ว'
                    : 'Recorded'
                  : onSelectCheckType
                    ? lang === 'th'
                      ? activeCheckType === 'check_out'
                        ? 'กำลังเลือก'
                        : 'แตะเพื่อเลือก'
                      : activeCheckType === 'check_out'
                        ? 'Selected'
                        : 'Tap to select'
                    : null}
              </p>
            </div>
          </button>
        </div>
      )}

      {/* 2. Scrollable Personal Attendance History Table + 3-Dots Row Actions */}
      {showHistoryTable && (
      <section
        aria-label={lang === 'th' ? 'ประวัติการลงเวลา' : 'Attendance History'}
        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden"
      >
        <div className="px-3.5 py-2.5 bg-[var(--color-card)] border-b border-[var(--color-border)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
            <h3 className="text-sm font-bold text-[var(--color-text-title)] truncate">
              {lang === 'th' ? 'ประวัติการลงเวลา' : 'Attendance History'}
              {personName ? ` · ${personName}` : ''}
            </h3>
          </div>
          <span className="text-xs font-semibold text-[var(--color-text-muted)] tabular-nums shrink-0">
            {filteredRows.length} {lang === 'th' ? 'วัน' : 'days'}
          </span>
        </div>

        <div className="px-2.5 py-2 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] grid grid-cols-5 gap-1">
          {(
            [
              { id: 'all', label: lang === 'th' ? 'ทั้งหมด' : 'All' },
              { id: 'present', label: lang === 'th' ? 'ปกติ' : 'On time' },
              { id: 'late', label: lang === 'th' ? 'สาย' : 'Late' },
              {
                id: 'incomplete',
                label:
                  lang === 'th'
                    ? incompleteCount > 0
                      ? `ไม่ครบ (${incompleteCount})`
                      : 'ไม่ครบ'
                    : incompleteCount > 0
                      ? `Inc. (${incompleteCount})`
                      : 'Incomplete',
              },
              { id: 'absent_leave', label: lang === 'th' ? 'ลา/ขาด' : 'Leave/Abs' },
            ] as const
          ).map((tab) => {
            const active = historyFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHistoryFilter(tab.id)}
                className={`min-h-[34px] px-1 rounded-lg text-[10px] sm:text-[11px] font-semibold cursor-pointer transition whitespace-nowrap truncate ${
                  active
                    ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] border border-[var(--color-border)] shadow-2xs'
                    : tab.id === 'incomplete' && incompleteCount > 0
                      ? 'text-amber-700 dark:text-amber-400 hover:bg-amber-50/70 dark:hover:bg-amber-950/30'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {incompleteCount > 0 && (
          <div className="px-3 py-2 border-b border-amber-200/80 dark:border-amber-900/50 bg-amber-50/75 dark:bg-amber-950/25 flex items-center justify-between gap-2 text-[11px] text-amber-800 dark:text-amber-200">
            <span className="min-w-0">
              {lang === 'th'
                ? `พบ ${incompleteCount} วันข้อมูลไม่ครบ (ลืมลงเวลาออก / ออกก่อนเวลา / ไม่เต็มวัน) · กด ⋮ เพื่อยื่นแก้เวลาหรือใบลาให้รายงานสมบูรณ์`
                : `${incompleteCount} incomplete day(s) found · Open ⋮ to submit a correction or leave request`}
            </span>
            {historyFilter !== 'incomplete' && (
              <button
                type="button"
                onClick={() => setHistoryFilter('incomplete')}
                className="shrink-0 font-bold underline underline-offset-2 cursor-pointer"
              >
                {lang === 'th' ? 'ดูรายการ' : 'Filter'}
              </button>
            )}
          </div>
        )}

        <div className={`${historyMaxHeightClass} overflow-y-auto`}>
          <div className="sticky top-0 z-10 grid grid-cols-[minmax(76px,1.2fr)_42px_42px_38px_minmax(76px,1.05fr)_36px] sm:grid-cols-[minmax(96px,1.25fr)_52px_52px_48px_minmax(96px,1.1fr)_42px] items-center gap-1 px-2.5 sm:px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-card)] text-[11px] font-bold text-[var(--color-text-muted)]">
            <span>{lang === 'th' ? 'วันที่' : 'Date'}</span>
            <span className="text-center">{lang === 'th' ? 'เข้า' : 'In'}</span>
            <span className="text-center">{lang === 'th' ? 'ออก' : 'Out'}</span>
            <span className="text-center">{lang === 'th' ? 'ชม.' : 'Hrs'}</span>
            <span className="text-center">{lang === 'th' ? 'สถานะ' : 'Status'}</span>
            <span className="sr-only">{lang === 'th' ? 'ตัวเลือก' : 'Actions'}</span>
          </div>

          {filteredRows.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-[var(--color-text-muted)]">
              {lang === 'th'
                ? 'ไม่พบรายการลงเวลาในตัวกรองที่เลือก'
                : 'No attendance records in this filter'}
            </p>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {filteredRows.map((row) => {
                const hasPhoto = Boolean(
                  resolveRecordPhotoSource(row.checkInRecord) ||
                    resolveRecordPhotoSource(row.checkOutRecord)
                );
                const dotClass =
                  row.statusKey === 'present'
                    ? 'bg-emerald-500'
                    : row.statusKey === 'late'
                      ? 'bg-amber-500'
                      : row.statusKey === 'leave'
                        ? 'bg-sky-500'
                        : row.statusKey === 'pending_today'
                          ? 'bg-slate-400'
                          : 'bg-rose-500';
                const statusTextClass =
                  row.statusKey === 'present'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : row.statusKey === 'late'
                      ? 'text-amber-700 dark:text-amber-400'
                      : row.statusKey === 'leave'
                        ? 'text-sky-700 dark:text-sky-400'
                        : row.statusKey === 'pending_today'
                          ? 'text-[var(--color-text-muted)]'
                          : 'text-rose-700 dark:text-rose-400';
                const completenessLabel = getCompletenessLabel(row, lang);
                const completenessTextClass =
                  row.completenessKey === 'missing_checkout'
                    ? 'text-rose-600 dark:text-rose-400'
                    : row.completenessKey === 'in_progress'
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-amber-700 dark:text-amber-400';
                return (
                  <div
                    key={row.date}
                    className="grid grid-cols-[minmax(76px,1.2fr)_42px_42px_38px_minmax(76px,1.05fr)_36px] sm:grid-cols-[minmax(96px,1.25fr)_52px_52px_48px_minmax(96px,1.1fr)_42px] items-center gap-1 pl-2.5 sm:pl-3 pr-1 py-1.5 text-xs hover:bg-[var(--color-card-subtle)] transition"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <p className="font-semibold text-[var(--color-text-title)] tabular-nums truncate">
                          {lang === 'th' ? row.dateLabelTh : row.dateLabelEn}
                        </p>
                        {hasPhoto && (
                          <button
                            type="button"
                            onClick={() =>
                              setPhotoPreviewTarget({
                                title:
                                  personName ||
                                  (lang === 'th' ? 'ภาพถ่ายและเวลาลงเวลา' : 'Attendance Photos & Times'),
                                dateLabel: lang === 'th' ? row.dateLabelTh : row.dateLabelEn,
                                checkInRecord: row.checkInRecord,
                                checkOutRecord: row.checkOutRecord,
                              })
                            }
                            aria-label={lang === 'th' ? 'ดูรูปถ่ายลงเวลา' : 'View photo'}
                            className="p-0.5 rounded text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 shrink-0 cursor-pointer"
                            title={lang === 'th' ? 'ดูรูปถ่ายลงเวลา' : 'View photo'}
                          >
                            <Camera className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      {row.correctionRequest && (
                        <p className="text-[10px] font-medium text-amber-700 dark:text-amber-300 truncate">
                          {row.correctionRequest.stage === 'approved'
                            ? lang === 'th'
                              ? 'แก้เวลาแล้ว'
                              : 'Adjusted'
                            : row.correctionRequest.stage === 'rejected'
                              ? lang === 'th'
                                ? 'คำขอไม่ผ่าน'
                                : 'Declined'
                              : lang === 'th'
                                ? 'รอแก้เวลา'
                                : 'Pending fix'}
                        </p>
                      )}
                    </div>

                    <span className="text-center font-medium text-[var(--color-text-title)] tabular-nums">
                      {row.checkInTime || '-'}
                    </span>

                    <span className="text-center font-medium text-[var(--color-text-title)] tabular-nums">
                      {row.checkOutTime || '-'}
                    </span>

                    <span className="text-center font-medium text-[var(--color-text-muted)] tabular-nums">
                      {row.durationLabel || '-'}
                    </span>

                    <div className="flex flex-col items-center justify-center min-w-0 leading-tight">
                      <div className="flex items-center justify-center gap-1 min-w-0 max-w-full">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
                        <span className={`text-[11px] font-semibold truncate ${statusTextClass}`}>
                          {getStatusLabel(row, lang)}
                        </span>
                      </div>
                      {completenessLabel && (
                        <span className={`text-[10px] font-medium truncate max-w-full ${completenessTextClass}`}>
                          {completenessLabel}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setActionRowMenu(row)}
                      aria-label={
                        lang === 'th'
                          ? `จัดการรายการวันที่ ${row.dateLabelTh}`
                          : `Manage record for ${row.dateLabelEn}`
                      }
                      className="min-h-[44px] min-w-[36px] sm:min-w-[40px] rounded-xl hover:bg-[var(--color-card-subtle)] active:bg-[var(--color-border)]/40 text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] flex items-center justify-center cursor-pointer transition"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
      )}

      {/* 3-Dots Action Sheet Modal for Selected Day */}
      <BaseModal
        isOpen={Boolean(actionRowMenu)}
        onClose={() => setActionRowMenu(null)}
        title={
          actionRowMenu
            ? `${lang === 'th' ? actionRowMenu.dateLabelTh : actionRowMenu.dateLabelEn} · ${getStatusLabel(actionRowMenu, lang)}`
            : ''
        }
        subtitle={
          actionRowMenu
            ? `${lang === 'th' ? 'เข้า' : 'In'}: ${actionRowMenu.checkInTime || '-'} · ${lang === 'th' ? 'ออก' : 'Out'}: ${actionRowMenu.checkOutTime || '-'}${actionRowMenu.durationLabel ? ` · ${actionRowMenu.durationLabel} ชม.` : ''}`
            : undefined
        }
        showMobileHandle
        zIndexClass="z-[70]"
        maxWidthClass="max-w-md"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 space-y-1.5 safe-area-bottom"
      >
        {actionRowMenu && (
          <>
            {actionRowMenu.isIncomplete && (
              <div className="mb-1 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-2 text-[11px] text-amber-800 dark:text-amber-200">
                {lang === 'th'
                  ? actionRowMenu.completenessKey === 'missing_checkout'
                    ? 'ยังไม่มีเวลาลงออกงาน — แนะนำให้กด "ขอแก้เวลาออก" เพื่อให้รายงานในฐานข้อมูลสมบูรณ์'
                    : actionRowMenu.completenessKey === 'early_checkout'
                      ? 'ลงเวลาออกก่อนเวลาที่โรงเรียนกำหนด — แนะนำให้ยื่นแก้เวลาหรือยื่นใบลา/ไปราชการชี้แจง'
                      : 'ชั่วโมงทำงานไม่ครบเกณฑ์เต็มวัน — แนะนำให้ตรวจสอบเวลาเข้า-ออก หรือยื่นใบลาบางส่วนเพื่อยืนยัน'
                  : 'Incomplete attendance record — please submit a time correction or leave request to complete the report.'}
              </div>
            )}
            {onOpenCorrectionFromHistory && (
              <button
                type="button"
                onClick={() => {
                  const row = actionRowMenu;
                  setActionRowMenu(null);
                  onOpenCorrectionFromHistory(row);
                }}
                className={`w-full min-h-[48px] px-3.5 rounded-xl border flex items-center gap-3 text-left cursor-pointer transition ${
                  actionRowMenu.completenessKey === 'missing_checkout' ||
                  actionRowMenu.completenessKey === 'early_checkout' ||
                  actionRowMenu.completenessKey === 'incomplete_hours'
                    ? 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/25 hover:bg-amber-50 dark:hover:bg-amber-950/40'
                    : 'border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-card)]'
                }`}
              >
                <FileEdit className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--color-text-title)]">
                    {lang === 'th'
                      ? actionRowMenu.completenessKey === 'missing_checkout'
                        ? 'ขอแก้เวลาออก (แนะนำ)'
                        : actionRowMenu.isIncomplete
                          ? 'ขอแก้เวลา / ยืนยันเวลา (แนะนำ)'
                          : 'ขอแก้เวลา / ยืนยันเวลา'
                      : 'Request Time Correction'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? actionRowMenu.completenessKey === 'missing_checkout'
                        ? 'ระบุเวลาออกงานจริงเพื่อส่งผู้บริหารอนุมัติ'
                        : 'กรณีลืมสแกนเข้า-ออก มาสาย หรือเวลาคลาดเคลื่อน'
                      : 'Forgot scan, late arrival, or mismatch'}
                  </p>
                </div>
              </button>
            )}

            {onOpenLeaveFromHistory && (
              <button
                type="button"
                onClick={() => {
                  const row = actionRowMenu;
                  setActionRowMenu(null);
                  onOpenLeaveFromHistory(row);
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-card)] flex items-center gap-3 text-left cursor-pointer transition"
              >
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--color-text-title)]">
                    {lang === 'th'
                      ? isSchool || orgType === 'government'
                        ? 'ยื่นใบลา (ป่วย / กิจ / ราชการ)'
                        : 'ยื่นใบลา (ป่วย / กิจ / พักร้อน)'
                      : 'Submit Leave Request'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th'
                      ? `ระบุวันที่ ${actionRowMenu.dateLabelTh} อัตโนมัติ`
                      : `Pre-filled for ${actionRowMenu.dateLabelEn}`}
                  </p>
                </div>
              </button>
            )}

            {(resolveRecordPhotoSource(actionRowMenu.checkInRecord) ||
              resolveRecordPhotoSource(actionRowMenu.checkOutRecord)) && (
              <button
                type="button"
                onClick={() => {
                  const row = actionRowMenu;
                  setActionRowMenu(null);
                  setPhotoPreviewTarget({
                    title:
                      personName ||
                      (lang === 'th' ? 'ภาพถ่ายและเวลาลงเวลา' : 'Attendance Photos & Times'),
                    dateLabel: lang === 'th' ? row.dateLabelTh : row.dateLabelEn,
                    checkInRecord: row.checkInRecord,
                    checkOutRecord: row.checkOutRecord,
                  });
                }}
                className="w-full min-h-[48px] px-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-card)] flex items-center gap-3 text-left cursor-pointer transition"
              >
                <Camera className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--color-text-title)]">
                    {lang === 'th' ? 'ดูรูปถ่ายลงเวลา' : 'View Check-in / Out Photos'}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)]">
                    {lang === 'th' ? 'ตรวจสอบภาพเซลฟี่และเวลาที่บันทึกจริง' : 'Inspect recorded photos & timestamps'}
                  </p>
                </div>
              </button>
            )}
          </>
        )}
      </BaseModal>

      {/* Photo & Timestamp Preview Modal */}
      <BaseModal
        isOpen={Boolean(photoPreviewTarget)}
        onClose={() => setPhotoPreviewTarget(null)}
        title={photoPreviewTarget?.title || ''}
        subtitle={photoPreviewTarget?.dateLabel}
        icon={<Camera className="w-4 h-4 text-[var(--color-primary-text)]" />}
        zIndexClass="z-[75]"
        maxWidthClass="max-w-md"
        bodyClassName="flex-1 min-h-0 overflow-y-auto p-4 space-y-3"
      >
        {photoPreviewTarget && (

            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: lang === 'th' ? checkInThLabel : 'Check In',
                  rec: photoPreviewTarget.checkInRecord,
                  fallbackTime: undefined,
                },
                {
                  label: lang === 'th' ? checkOutThLabel : 'Check Out',
                  rec: photoPreviewTarget.checkOutRecord,
                  fallbackTime: photoPreviewTarget.checkInRecord?.checkOutTime,
                },
              ].map((slot) => {
                const photoSrc = resolveRecordPhotoSource(slot.rec);
                const displayTime = formatShortAttendanceTime(slot.rec?.time || slot.fallbackTime);
                return (
                  <div
                    key={slot.label}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-2.5 flex flex-col items-center gap-2 text-center"
                  >
                    <div className="w-full aspect-[3/4] rounded-lg overflow-hidden border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center">
                      {photoSrc ? (
                        <AttendancePhoto
                          src={photoSrc}
                          alt={slot.label}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Camera className="w-6 h-6 text-[var(--color-text-muted)]/45" />
                      )}
                    </div>
                    <div className="space-y-0.5 w-full">
                      <p className="text-xs font-bold text-[var(--color-text-title)]">{slot.label}</p>
                      <p className="text-sm font-bold text-[var(--color-primary-text)] tabular-nums">
                        {displayTime ? `${displayTime} น.` : '-'}
                      </p>
                      {slot.rec?.location?.geofenceZoneName && (
                        <p className="text-[10px] text-[var(--color-text-muted)] truncate">
                          {slot.rec.location.geofenceZoneName}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
        )}
      </BaseModal>
    </div>
  );
};
