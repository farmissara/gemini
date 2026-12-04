import React from 'react';
import { Download, ShieldCheck, X } from 'lucide-react';
import type { AppLanguage, AttendanceRecord, OrganizationType, School } from '../../types';
import type { NavTab } from '../../components/layout/Sidebar';
import AttendancePhoto, { resolveAttendancePhotoUrl } from '../../components/AttendancePhoto';
import { getOrgTerms, normalizeOrganizationType } from '../../lib/orgTerminology';

interface DashboardPhotoDrawerProps {
  record: AttendanceRecord | null;
  lang: AppLanguage;
  organizationType?: OrganizationType;
  fallbackAvatarSvg: (name?: string) => string;
  onClose: () => void;
}

export const DashboardPhotoDrawer: React.FC<DashboardPhotoDrawerProps> = ({
  record,
  lang,
  organizationType,
  fallbackAvatarSvg,
  onClose,
}) => {
  const orgType = normalizeOrganizationType(organizationType);
  const orgTerms = getOrgTerms(orgType, lang);
  const isSchoolOrg = orgType === 'school';
  if (!record) return null;

  return (
    <div className="saas-drawer-backdrop animate-in fade-in duration-150" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={lang === 'th' ? 'หลักฐานเช็คชื่อและพิกัด GPS' : 'Check-in Proof & GPS'}
        onClick={(e) => e.stopPropagation()}
        className="saas-drawer-panel animate-in slide-in-from-right duration-200"
      >
        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between gap-2 bg-[var(--color-card-subtle)]">
          <div className="min-w-0">
            <h3 className="type-section-title truncate">
              {record.userName || (lang === 'th' ? 'หลักฐานการเช็คชื่อ' : 'Check-in Proof')}
            </h3>
            <p className="type-meta tabular-nums truncate">
              {record.date} · {record.time} {lang === 'th' ? 'น.' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon-tool"
            aria-label={lang === 'th' ? 'ปิดหน้าต่าง' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="relative rounded-xl overflow-hidden bg-slate-950 aspect-4/3 max-h-64 border border-[var(--color-border)] flex items-center justify-center">
            <AttendancePhoto
              src={record.photoUrl || record.userAvatar || fallbackAvatarSvg(record.userName)}
              alt={record.userName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
            />
            <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-lg bg-black/75 backdrop-blur-sm text-white text-[11px] flex items-center justify-between gap-2">
              <span className="font-semibold flex items-center gap-1 truncate">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">
                  {record.location?.geofenceZoneName ||
                    (isSchoolOrg ? (lang === 'th' ? 'ประตูโรงเรียน' : 'Main Gate') : (lang === 'th' ? `จุดลงเวลา${orgTerms.orgUnit}` : 'Check-in Zone'))}
                </span>
              </span>
              <span className="font-mono shrink-0">{record.location?.distanceMeters ?? 18} ม.</span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] divide-y divide-[var(--color-border)]">
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="type-meta">{lang === 'th' ? `บทบาท / ${orgTerms.groupSub}` : `Role / ${orgTerms.groupSub}`}</span>
              <span className="type-card-title text-right">{record.userDepartmentOrRoom || record.userRole}</span>
            </div>
            <div className="p-3 flex items-center justify-between gap-2">
              <span className="type-meta">{lang === 'th' ? 'ประเภท / สถานะ' : 'Type / Status'}</span>
              <span className="type-label text-right">
                {record.recordType === 'check_out' ? (lang === 'th' ? 'ออก' : 'Out') : lang === 'th' ? 'เข้า' : 'In'} ·{' '}
                <span
                  className={
                    record.status === 'present'
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : 'text-amber-700 dark:text-amber-300'
                  }
                >
                  {record.status === 'present'
                    ? lang === 'th'
                      ? 'ตรงเวลา'
                      : 'On-time'
                    : lang === 'th'
                    ? 'มาสาย'
                    : 'Late'}
                </span>
              </span>
            </div>
            <div className="p-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="type-meta">{lang === 'th' ? 'พิกัด GPS' : 'GPS Coordinates'}</span>
                <span className="type-meta font-mono tabular-nums">
                  {record.location?.lat || 13.7367}, {record.location?.lng || 100.5231}
                </span>
              </div>
              <p className="type-meta">
                {record.remarks ||
                  (lang === 'th'
                    ? 'ลงชื่อผ่านมือถือพร้อมภาพถ่ายและพิกัด Geofence'
                    : 'Verified with selfie and geofence')}
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-between gap-2">
          <span className="type-meta font-mono truncate">ID: {record.id}</span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const photoUrl = record.photoUrl
                  ? await resolveAttendancePhotoUrl(record.photoUrl)
                  : record.userAvatar;
                if (!photoUrl) return;
                const link = document.createElement('a');
                link.href = photoUrl;
                link.download = `selfie_${record.userName}_${record.date}.jpg`;
                link.click();
              }}
              className="btn-tool-neutral px-3 py-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{lang === 'th' ? 'บันทึกรูป' : 'Save'}</span>
            </button>
            <button type="button" onClick={onClose} className="btn-action-primary px-4 py-1.5">
              {lang === 'th' ? 'ปิด' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DashboardOnboardingDrawerProps {
  isOpen: boolean;
  lang: AppLanguage;
  completedOnboardingCount: number;
  step1Done: boolean;
  step2Done: boolean;
  step3Done: boolean;
  studentsCount: number;
  coursesCount: number;
  school?: School;
  timetableSlotsCount: number;
  isModuleEnabled: (tab: NavTab) => boolean;
  onNavigate: (tab: NavTab) => void;
  onClose: () => void;
}

export const DashboardOnboardingDrawer: React.FC<DashboardOnboardingDrawerProps> = ({
  isOpen,
  lang,
  completedOnboardingCount,
  step1Done,
  step2Done,
  step3Done,
  studentsCount,
  coursesCount,
  school,
  timetableSlotsCount,
  isModuleEnabled,
  onNavigate,
  onClose,
}) => {
  const orgType = normalizeOrganizationType(school?.organizationType);
  const orgTerms = getOrgTerms(orgType, lang);
  const isSchoolOrg = orgType === 'school';
  if (!isOpen) return null;

  return (
    <div className="saas-drawer-backdrop animate-in fade-in duration-150" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="saas-drawer-panel animate-in slide-in-from-right duration-200"
      >
        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between gap-2 bg-[var(--color-card-subtle)]">
          <div className="min-w-0">
            <h3 className="type-section-title truncate">
              {isSchoolOrg
                ? (lang === 'th' ? `ตั้งค่าโรงเรียน (${completedOnboardingCount}/3)` : `School Setup (${completedOnboardingCount}/3)`)
                : (lang === 'th' ? `ตั้งค่า${orgTerms.orgUnit} (${completedOnboardingCount}/3)` : `${orgTerms.orgUnit} Setup (${completedOnboardingCount}/3)`)}
            </h3>
            <p className="type-meta truncate">
              {isSchoolOrg
                ? (lang === 'th' ? 'เตรียมความพร้อมก่อนเปิดภาคเรียน' : 'Essential system configuration')
                : (lang === 'th' ? `เตรียมความพร้อมก่อนเริ่มใช้งาน${orgTerms.orgUnit}` : 'Essential organization configuration')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-icon-tool"
            aria-label={lang === 'th' ? 'ปิด' : 'Close'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div className="divide-y divide-[var(--color-border)] border border-[var(--color-border)] rounded-xl overflow-hidden">
            {isModuleEnabled('students') && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('students');
                }}
                className="w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-[var(--color-card-subtle)] cursor-pointer transition"
              >
                <div className="min-w-0">
                  <div className="type-card-title">
                    1. {isSchoolOrg ? (lang === 'th' ? 'นำเข้าข้อมูลนักเรียน & รายวิชา' : 'Import Students & Courses') : (lang === 'th' ? `นำเข้าข้อมูล${orgTerms.memberPlural} & ${orgTerms.course}` : `Import ${orgTerms.memberPlural} & Programs`)}
                  </div>
                  <div className="type-meta mt-0.5">
                    {studentsCount} {orgTerms.memberPlural} · {coursesCount}{' '}
                    {isSchoolOrg ? (lang === 'th' ? 'วิชา' : 'courses') : (lang === 'th' ? 'รายการ' : 'programs')}
                  </div>
                </div>
                <span
                  className={`type-meta font-bold shrink-0 ${
                    step1Done ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {step1Done ? (lang === 'th' ? 'พร้อมแล้ว' : 'Done') : lang === 'th' ? 'ดำเนินการ' : 'Setup'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onClose();
                onNavigate('system_settings');
              }}
              className="w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-[var(--color-card-subtle)] cursor-pointer transition"
            >
              <div className="min-w-0">
                <div className="type-card-title">
                  2. {isSchoolOrg ? (lang === 'th' ? 'ตั้งค่าคาบเรียน & พิกัด GPS' : 'Periods & GPS Geofence') : (lang === 'th' ? `ตั้งค่า${orgTerms.periodUnit} & พิกัด GPS` : `${orgTerms.periodUnit} & GPS Geofence`)}
                </div>
                <div className="type-meta mt-0.5">
                  {school?.latitude
                    ? `GPS ${school.geofenceRadiusMeters || 200} ม.`
                    : lang === 'th'
                    ? 'ยังไม่ได้ปักหมุด'
                    : 'Not pinned'}
                </div>
              </div>
              <span
                className={`type-meta font-bold shrink-0 ${
                  step2Done ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                }`}
              >
                {step2Done ? (lang === 'th' ? 'พร้อมแล้ว' : 'Done') : lang === 'th' ? 'ตั้งค่า' : 'Setup'}
              </span>
            </button>
            {isModuleEnabled('timetable') && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onNavigate('timetable');
                }}
                className="w-full p-3.5 text-left flex items-center justify-between gap-2 hover:bg-[var(--color-card-subtle)] cursor-pointer transition"
              >
                <div className="min-w-0">
                  <div className="type-card-title">
                    3. {isSchoolOrg ? (lang === 'th' ? 'จัดตารางเรียน & ภาคเรียน' : 'Timetable & Semester') : (lang === 'th' ? `จัดตารางเวลา & ${orgTerms.termSemesterLabel}` : `Schedule & ${orgTerms.termSemesterLabel}`)}
                  </div>
                  <div className="type-meta mt-0.5">
                    {timetableSlotsCount} {isSchoolOrg ? (lang === 'th' ? 'คาบในระบบ' : 'slots') : (lang === 'th' ? 'รายการในระบบ' : 'slots')}
                  </div>
                </div>
                <span
                  className={`type-meta font-bold shrink-0 ${
                    step3Done ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {step3Done ? (lang === 'th' ? 'พร้อมแล้ว' : 'Done') : lang === 'th' ? 'จัดตาราง' : 'Setup'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
