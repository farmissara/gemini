import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type { AppLanguage, LeaveRequest, Teacher, TeacherDutyShift } from '../../types';
import {
  analyzeTeacherLicenseExpiry,
  calculateTeacherLeaveQuotaSummary,
  DEFAULT_TEACHER_LEAVE_QUOTAS,
  deleteTeacherDutyShift,
  loadTeacherDutyShifts,
  mergeTeachersWithHrCache,
  saveTeacherDutyShift,
  saveTeacherHrMetaCache,
} from '../../lib/schoolHrAndOpsStore';
import { BaseModal } from '../common/BaseModal';
import { StatusBadge } from '../common/StatusBadge';
import { emitAppToast } from '../common/ToastProvider';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface TeacherHrAndDutyPanelProps {
  mode: 'hr_compliance' | 'duty_roster';
  schoolId: string;
  teachers: Teacher[];
  leaveRequests: LeaveRequest[];
  canManage: boolean;
  lang: AppLanguage;
  onUpdateTeacher?: (teacher: Teacher) => void;
  onOpenFullHrPayroll?: () => void;
}

export const TeacherHrAndDutyPanel: React.FC<TeacherHrAndDutyPanelProps> = ({
  mode,
  schoolId,
  teachers,
  leaveRequests,
  canManage,
  lang,
  onUpdateTeacher,
  onOpenFullHrPayroll,
}) => {
  const { terms: orgTerms, orgType, isSchool: isSchoolOrg } = useOrgTerminology(lang);
  const employmentLabelTh: Record<NonNullable<Teacher['employmentType']>, string> = useMemo(
    () =>
      isSchoolOrg
        ? {
            civil_servant: 'ข้าราชการครู',
            government_employee: 'พนักงานราชการ',
            school_employee: 'ลูกจ้างโรงเรียน',
            contract: 'ครูอัตราจ้าง',
          }
        : orgType === 'company'
          ? {
              civil_servant: 'พนักงานประจำ / ผู้บริหาร',
              government_employee: 'พนักงานสัญญาจ้างรายปี',
              school_employee: 'พนักงานปฏิบัติการ',
              contract: 'ที่ปรึกษา / ฟรีแลนซ์',
            }
          : orgType === 'government'
            ? {
                civil_servant: 'ข้าราชการพลเรือน / เจ้าหน้าที่',
                government_employee: 'พนักงานราชการ',
                school_employee: 'ลูกจ้างประจำ / พนักงาน',
                contract: 'ลูกจ้างชั่วคราว / จ้างเหมา',
              }
            : {
                civil_servant: 'วิทยากรประจำ',
                government_employee: 'ผู้ประสานงานหลักสูตร',
                school_employee: 'เจ้าหน้าที่ศูนย์อบรม',
                contract: 'วิทยากรพิเศษ / พาร์ทไทม์',
              },
    [isSchoolOrg, orgType]
  );

  const shiftPresets = useMemo(
    () =>
      isSchoolOrg
        ? [
            { name: 'เวรประตูหน้า (เช้า)', location: 'ประตูทางเข้าหลัก', role: 'gate' as const, time: '06:45 - 08:15' },
            { name: 'เวรประตูหน้า (เย็น)', location: 'ประตูทางเข้าหลัก', role: 'gate' as const, time: '15:30 - 16:45' },
            { name: 'เวรโรงอาหารและสวัสดิการ', location: 'โรงอาหารกลาง', role: 'canteen' as const, time: '11:15 - 12:45' },
            { name: 'เวรรักษาการณ์ / วันหยุด', location: 'อาคารอำนวยการ', role: 'guard' as const, time: '08:00 - 16:00' },
          ]
        : [
            { name: 'เวรเปิดจุดต้อนรับ / ประตูหลัก (เช้า)', location: 'ทางเข้าหลัก / เคาน์เตอร์', role: 'gate' as const, time: '07:30 - 09:00' },
            { name: 'เวรปิดจุดปฏิบัติงาน (เย็น)', location: 'ทางเข้าหลัก / เคาน์เตอร์', role: 'gate' as const, time: '16:30 - 18:00' },
            { name: 'เวรดูแลพื้นที่ส่วนกลาง', location: 'พื้นที่ส่วนกลาง / สวัสดิการ', role: 'canteen' as const, time: '11:30 - 13:00' },
            { name: 'เวรปฏิบัติการ / วันหยุด', location: 'สำนักงานหลัก', role: 'guard' as const, time: '08:00 - 16:00' },
          ],
    [isSchoolOrg]
  );

  const licenseTitle = isSchoolOrg ? 'ใบประกอบวิชาชีพ' : 'ใบรับรอง / ใบอนุญาตปฏิบัติงาน';
  const licenseShortTitle = isSchoolOrg ? 'ใบประกอบฯ' : 'ใบรับรองฯ';
  const standingTitle = isSchoolOrg ? 'วิทยฐานะ' : 'ระดับตำแหน่ง / คุณวุฒิ';

  const mergedTeachers = useMemo(
    () => mergeTeachersWithHrCache(schoolId, teachers),
    [schoolId, teachers]
  );

  // HR edit modal state
  const [editingHrTeacher, setEditingHrTeacher] = useState<Teacher | null>(null);
  const [hrLicenseNo, setHrLicenseNo] = useState('');
  const [hrLicenseExpiry, setHrLicenseExpiry] = useState('');
  const [hrEmploymentType, setHrEmploymentType] = useState<NonNullable<Teacher['employmentType']>>('civil_servant');
  const [hrStartDate, setHrStartDate] = useState('');
  const [hrSickQuota, setHrSickQuota] = useState(60);
  const [hrPersonalQuota, setHrPersonalQuota] = useState(15);
  const [hrVacationQuota, setHrVacationQuota] = useState(10);
  const [hrOtherQuota, setHrOtherQuota] = useState(30);
  const [hrFilter, setHrFilter] = useState<'all' | 'expiring'>('all');

  // Duty roster state
  const [dutyShifts, setDutyShifts] = useState<TeacherDutyShift[]>([]);
  const [loadingDuties, setLoadingDuties] = useState(false);
  const [dutyDateFilter, setDutyDateFilter] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [showAllDutyDates, setShowAllDutyDates] = useState(true);
  const [showAddDutyModal, setShowAddDutyModal] = useState(false);
  const [dutyTeacherId, setDutyTeacherId] = useState('');
  const [dutyDate, setDutyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [dutyName, setDutyName] = useState(shiftPresets[0].name);
  const [dutyLocation, setDutyLocation] = useState(shiftPresets[0].location);
  const [dutyRole, setDutyRole] = useState<TeacherDutyShift['roleInShift']>('gate');
  const [dutyTime, setDutyTime] = useState(shiftPresets[0].time);
  const [dutyNotes, setDutyNotes] = useState('');

  useEffect(() => {
    if (mode !== 'duty_roster') return;
    let active = true;
    setLoadingDuties(true);
    loadTeacherDutyShifts(schoolId)
      .then((rows) => {
        if (active) setDutyShifts(rows);
      })
      .finally(() => {
        if (active) setLoadingDuties(false);
      });
    return () => {
      active = false;
    };
  }, [mode, schoolId]);

  const licenseSummary = useMemo(() => {
    let valid = 0;
    let expiring = 0;
    let expired = 0;
    let unspecified = 0;
    for (const t of mergedTeachers) {
      const analysis = analyzeTeacherLicenseExpiry(t.teacherLicenseExpiry);
      if (analysis.status === 'valid') valid += 1;
      else if (analysis.status === 'expiring_soon') expiring += 1;
      else if (analysis.status === 'expired') expired += 1;
      else unspecified += 1;
    }
    return { valid, expiring, expired, unspecified };
  }, [mergedTeachers]);

  const filteredHrTeachers = useMemo(() => {
    if (hrFilter === 'all') return mergedTeachers;
    return mergedTeachers.filter((t) => {
      const s = analyzeTeacherLicenseExpiry(t.teacherLicenseExpiry).status;
      return s === 'expiring_soon' || s === 'expired' || s === 'unspecified';
    });
  }, [mergedTeachers, hrFilter]);

  const openHrEditModal = (t: Teacher) => {
    setEditingHrTeacher(t);
    setHrLicenseNo(t.teacherLicenseNo || '');
    setHrLicenseExpiry(t.teacherLicenseExpiry || '');
    setHrEmploymentType(t.employmentType || 'civil_servant');
    setHrStartDate(t.startWorkingDate || '');
    setHrSickQuota(t.annualLeaveQuotas?.sickDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.sickDays);
    setHrPersonalQuota(t.annualLeaveQuotas?.personalDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.personalDays);
    setHrVacationQuota(t.annualLeaveQuotas?.vacationDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.vacationDays);
    setHrOtherQuota(t.annualLeaveQuotas?.otherDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.otherDays);
  };

  const handleSaveHrMeta = () => {
    if (!editingHrTeacher) return;
    const updated: Teacher = {
      ...editingHrTeacher,
      teacherLicenseNo: hrLicenseNo.trim(),
      teacherLicenseExpiry: hrLicenseExpiry || undefined,
      employmentType: hrEmploymentType,
      startWorkingDate: hrStartDate || undefined,
      annualLeaveQuotas: {
        sickDays: Math.max(0, Number(hrSickQuota) || 0),
        personalDays: Math.max(0, Number(hrPersonalQuota) || 0),
        vacationDays: Math.max(0, Number(hrVacationQuota) || 0),
        otherDays: Math.max(0, Number(hrOtherQuota) || 0),
      },
    };
    saveTeacherHrMetaCache(schoolId, updated);
    onUpdateTeacher?.(updated);
    setEditingHrTeacher(null);
    emitAppToast({ tone: 'success', message: `อัปเดตข้อมูล HR และโควตาวันลาของ ${updated.fullNameTh} แล้ว` });
  };

  const filteredDuties = useMemo(() => {
    if (showAllDutyDates) return dutyShifts;
    return dutyShifts.filter((s) => s.date === dutyDateFilter);
  }, [dutyShifts, showAllDutyDates, dutyDateFilter]);

  const handleAddDutyShift = async () => {
    const teacher = mergedTeachers.find((t) => t.id === dutyTeacherId) || mergedTeachers[0];
    if (!teacher) {
      emitAppToast({ tone: 'error', message: `กรุณาเลือก${orgTerms.leader}ประจำเวร` });
      return;
    }
    const shift: TeacherDutyShift = {
      id: `duty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId,
      date: dutyDate,
      shiftNameTh: dutyName.trim() || 'เวรประจำวัน',
      locationTh: dutyLocation.trim() || orgTerms.orgUnit,
      roleInShift: dutyRole,
      teacherId: teacher.id,
      teacherName: teacher.fullNameTh || teacher.fullNameEn,
      timeRange: dutyTime.trim() || '07:00 - 08:30',
      status: 'scheduled',
      notes: dutyNotes.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    const next = await saveTeacherDutyShift(shift);
    setDutyShifts(next);
    setShowAddDutyModal(false);
    setDutyNotes('');
    emitAppToast({ tone: 'success', message: `จัดตารางเวรให้ ${teacher.fullNameTh} เรียบร้อยแล้ว` });
  };

  const handleToggleDutyStatus = async (shift: TeacherDutyShift) => {
    const nextStatus: TeacherDutyShift['status'] =
      shift.status === 'scheduled' ? 'checked_in' : shift.status === 'checked_in' ? 'swapped' : 'scheduled';
    const next = await saveTeacherDutyShift({
      ...shift,
      status: nextStatus,
      updatedAt: new Date().toISOString(),
    });
    setDutyShifts(next);
  };

  const handleDeleteDuty = async (shiftId: string) => {
    const next = await deleteTeacherDutyShift(schoolId, shiftId);
    setDutyShifts(next);
    emitAppToast({ tone: 'info', message: 'ลบรายการเวรประจำวันแล้ว' });
  };

  if (mode === 'hr_compliance') {
    return (
      <div className="space-y-4">
        {/* HR Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="saas-card p-3.5">
            <div className="text-xs text-[var(--color-text-muted)]">{licenseTitle}ปกติ</div>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
              {licenseSummary.valid}
            </div>
          </div>
          <div className="saas-card p-3.5">
            <div className="text-xs text-[var(--color-text-muted)]">ใกล้หมดอายุ (&le; 180 วัน)</div>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-1">
              {licenseSummary.expiring}
            </div>
          </div>
          <div className="saas-card p-3.5">
            <div className="text-xs text-[var(--color-text-muted)]">หมดอายุแล้ว</div>
            <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1">
              {licenseSummary.expired}
            </div>
          </div>
          <div className="saas-card p-3.5">
            <div className="text-xs text-[var(--color-text-muted)]">ยังไม่กรอกวันหมดอายุ</div>
            <div className="text-2xl font-extrabold text-[var(--color-text-title)] mt-1">
              {licenseSummary.unspecified}
            </div>
          </div>
        </div>

        <div className="app-filter-bar justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text-title)]">
            <ShieldCheck className="w-4 h-4 text-[var(--color-primary-text)]" />
            <span>ทะเบียน{licenseTitle} {standingTitle} และโควตาวันลาสะสมรายปี</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onOpenFullHrPayroll && (
              <button
                type="button"
                onClick={onOpenFullHrPayroll}
                className="btn-action-primary px-3 py-1.5 text-xs"
              >
                <span>เปิดศูนย์ HR เงินเดือน OT สวัสดิการ &amp; โบนัส</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setHrFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                hrFilter === 'all'
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)]'
              }`}
            >
              บุคลากรทั้งหมด ({mergedTeachers.length})
            </button>
            <button
              type="button"
              onClick={() => setHrFilter('expiring')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition ${
                hrFilter === 'expiring'
                  ? 'border-amber-500 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-muted)]'
              }`}
            >
              ต้องติดตาม{licenseShortTitle} ({licenseSummary.expiring + licenseSummary.expired + licenseSummary.unspecified})
            </button>
          </div>
        </div>

        <div className="saas-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-comfortable w-full text-xs text-left">
              <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                <tr>
                  <th className="px-4 py-3">รหัส / ชื่อ-สกุล</th>
                  <th className="px-3 py-3">ประเภทการจ้าง &amp; {standingTitle}</th>
                  <th className="px-3 py-3">{licenseTitle} &amp; วันหมดอายุ</th>
                  <th className="px-3 py-3">ลาป่วย (ใช้/โควตา)</th>
                  <th className="px-3 py-3">ลากิจ (ใช้/โควตา)</th>
                  <th className="px-3 py-3">ลาพักร้อน</th>
                  <th className="px-3 py-3">ลาอื่นๆ</th>
                  {canManage && <th className="px-3 py-3 text-right">จัดการ HR</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredHrTeachers.map((t) => {
                  const lic = analyzeTeacherLicenseExpiry(t.teacherLicenseExpiry);
                  const leave = calculateTeacherLeaveQuotaSummary(t, leaveRequests);
                  return (
                    <tr key={t.id} className="hover:bg-[var(--color-card-subtle)]">
                      <td className="px-4 py-3">
                        <div className="font-bold text-[var(--color-text-title)]">{t.fullNameTh}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          {t.teacherIdNumber} • {t.academicDegree || 'ไม่ระบุวุฒิ'}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[var(--color-text-body)]">
                          {t.employmentType ? employmentLabelTh[t.employmentType] : employmentLabelTh.civil_servant}
                        </div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">
                          {t.academicStanding || '-'}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-mono text-[11px] text-[var(--color-text-title)]">
                          {t.teacherLicenseNo || '-'}
                        </div>
                        <div className="mt-1">
                          <StatusBadge
                            tone={
                              lic.status === 'valid'
                                ? 'success'
                                : lic.status === 'expiring_soon'
                                  ? 'warning'
                                  : lic.status === 'expired'
                                    ? 'danger'
                                    : 'neutral'
                            }
                            label={lic.labelTh}
                          />
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        <span className="text-[var(--color-text-title)]">{leave.sickUsed}</span>
                        <span className="text-[var(--color-text-muted)]"> / {leave.sickQuota} วัน</span>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                          คงเหลือ {leave.sickRemaining} วัน
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        <span className="text-[var(--color-text-title)]">{leave.personalUsed}</span>
                        <span className="text-[var(--color-text-muted)]"> / {leave.personalQuota} วัน</span>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                          คงเหลือ {leave.personalRemaining} วัน
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        <span className="text-[var(--color-text-title)]">{leave.vacationUsed}</span>
                        <span className="text-[var(--color-text-muted)]"> / {leave.vacationQuota} วัน</span>
                        <div className="text-[10px] text-emerald-600 dark:text-emerald-400">
                          คงเหลือ {leave.vacationRemaining} วัน
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold">
                        <span className="text-[var(--color-text-title)]">{leave.otherUsed}</span>
                        <span className="text-[var(--color-text-muted)]"> / {leave.otherQuota} วัน</span>
                      </td>
                      {canManage && (
                        <td className="px-3 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openHrEditModal(t)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-text-title)] hover:bg-[var(--color-primary-light)] cursor-pointer transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>แก้ไข HR</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Edit HR Modal */}
        <BaseModal
          isOpen={Boolean(editingHrTeacher)}
          onClose={() => setEditingHrTeacher(null)}
          title={`แก้ไขข้อมูล HR: ${editingHrTeacher?.fullNameTh || ''}`}
          subtitle={`อัปเดต${licenseTitle} วันหมดอายุ ประเภทการจ้าง และโควตาวันลารายปี`}
          maxWidthClass="max-w-lg"
          footer={
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingHrTeacher(null)}
                className="btn-tool-neutral px-4 py-2 text-xs"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleSaveHrMeta}
                className="btn-action-primary px-4 py-2 text-xs"
              >
                บันทึกข้อมูล HR
              </button>
            </div>
          }
        >
          <div className="p-5 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block font-semibold text-[var(--color-text-body)]">
                เลขที่{licenseTitle}
                <input
                  type="text"
                  value={hrLicenseNo}
                  onChange={(e) => setHrLicenseNo(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
              <label className="block font-semibold text-[var(--color-text-body)]">
                วันหมดอายุ{licenseShortTitle}
                <input
                  type="date"
                  value={hrLicenseExpiry}
                  onChange={(e) => setHrLicenseExpiry(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block font-semibold text-[var(--color-text-body)]">
                ประเภทการจ้าง
                <select
                  value={hrEmploymentType}
                  onChange={(e) => setHrEmploymentType(e.target.value as NonNullable<Teacher['employmentType']>)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                >
                  <option value="civil_servant">{employmentLabelTh.civil_servant}</option>
                  <option value="government_employee">{employmentLabelTh.government_employee}</option>
                  <option value="school_employee">{employmentLabelTh.school_employee}</option>
                  <option value="contract">{employmentLabelTh.contract}</option>
                </select>
              </label>
              <label className="block font-semibold text-[var(--color-text-body)]">
                วันที่บรรจุ / เริ่มปฏิบัติงาน
                <input
                  type="date"
                  value={hrStartDate}
                  onChange={(e) => setHrStartDate(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <label className="block font-semibold text-[var(--color-text-body)]">
                โควตาลาป่วย (วัน/ปี)
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={hrSickQuota}
                  onChange={(e) => setHrSickQuota(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
              <label className="block font-semibold text-[var(--color-text-body)]">
                โควตาลากิจ (วัน/ปี)
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={hrPersonalQuota}
                  onChange={(e) => setHrPersonalQuota(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
              <label className="block font-semibold text-[var(--color-text-body)]">
                ลาพักร้อน (วัน/ปี)
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={hrVacationQuota}
                  onChange={(e) => setHrVacationQuota(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
              <label className="block font-semibold text-[var(--color-text-body)]">
                ลาอื่นๆ / ราชการ
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={hrOtherQuota}
                  onChange={(e) => setHrOtherQuota(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
                />
              </label>
            </div>
          </div>
        </BaseModal>
      </div>
    );
  }

  // DUTY ROSTER MODE
  return (
    <div className="space-y-4">
      <div className="app-filter-bar justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Calendar className="w-4 h-4 text-[var(--color-primary-text)]" />
          <span className="text-xs font-bold text-[var(--color-text-title)]">
            {isSchoolOrg ? 'ตารางเวรประจำวัน / เวรรักษาการณ์ครู' : `ตารางเวรประจำวัน / กะปฏิบัติงาน${orgTerms.leaderPlural}`}
          </span>
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)] ml-2">
            <input
              type="checkbox"
              checked={showAllDutyDates}
              onChange={(e) => setShowAllDutyDates(e.target.checked)}
            />
            <span>แสดงทุกวัน ({dutyShifts.length})</span>
          </label>
          {!showAllDutyDates && (
            <input
              type="date"
              value={dutyDateFilter}
              onChange={(e) => setDutyDateFilter(e.target.value)}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1 text-xs text-[var(--color-text-title)]"
            />
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-tool-neutral px-3 py-1.5 text-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>พิมพ์ตารางเวร</span>
          </button>
          {canManage && (
            <button
              type="button"
              onClick={() => {
                setDutyTeacherId(mergedTeachers[0]?.id || '');
                setShowAddDutyModal(true);
              }}
              className="btn-action-primary px-3 py-1.5 text-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>จัดเวร{orgTerms.leader}เพิ่ม</span>
            </button>
          )}
        </div>
      </div>

      <div className="saas-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-comfortable w-full text-xs text-left">
            <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
              <tr>
                <th className="px-4 py-3">วันที่</th>
                <th className="px-3 py-3">เวร / จุดปฏิบัติงาน</th>
                <th className="px-3 py-3">ช่วงเวลา</th>
                <th className="px-3 py-3">{orgTerms.leader}ผู้ปฏิบัติหน้าที่</th>
                <th className="px-3 py-3">สถานะการลงชื่อเวร</th>
                {canManage && <th className="px-3 py-3 text-right">จัดการ</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredDuties.map((shift) => (
                <tr key={shift.id} className="hover:bg-[var(--color-card-subtle)]">
                  <td className="px-4 py-3 font-mono font-semibold text-[var(--color-text-title)]">
                    {shift.date}
                  </td>
                  <td className="px-3 py-3">
                    <div className="font-bold text-[var(--color-text-title)]">{shift.shiftNameTh}</div>
                    <div className="text-[11px] text-[var(--color-text-muted)]">{shift.locationTh}</div>
                  </td>
                  <td className="px-3 py-3 text-[var(--color-text-body)]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[var(--color-text-muted)]" />
                      {shift.timeRange}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-semibold text-[var(--color-text-title)]">
                    {shift.teacherName}
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => void handleToggleDutyStatus(shift)}
                      className="cursor-pointer"
                      title="คลิกเพื่อสลับสถานะเวร"
                    >
                      <StatusBadge
                        tone={
                          shift.status === 'checked_in'
                            ? 'success'
                            : shift.status === 'swapped'
                              ? 'warning'
                              : 'info'
                        }
                        label={
                          shift.status === 'checked_in'
                            ? 'ลงชื่อเข้าเวรแล้ว'
                            : shift.status === 'swapped'
                              ? 'แลกเวร / แทนเวร'
                              : 'ตามตาราง'
                        }
                      />
                    </button>
                  </td>
                  {canManage && (
                    <td className="px-3 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteDuty(shift.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>ลบ</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
              {!loadingDuties && filteredDuties.length === 0 && (
                <tr>
                  <td colSpan={canManage ? 6 : 5} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                    ยังไม่มีรายการเวรประจำวันในวันที่เลือก — กดปุ่ม &ldquo;จัดเวร{orgTerms.leader}เพิ่ม&rdquo; เพื่อเริ่มต้นจัดตารางเวร
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Duty Shift Modal */}
      <BaseModal
        isOpen={showAddDutyModal}
        onClose={() => setShowAddDutyModal(false)}
        title="จัดตารางเวรประจำวัน / กะปฏิบัติงาน"
        subtitle={`กำหนดจุดปฏิบัติหน้าที่และมอบหมาย${orgTerms.leader}ผู้รับผิดชอบ`}
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddDutyModal(false)}
              className="btn-tool-neutral px-4 py-2 text-xs"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => void handleAddDutyShift()}
              className="btn-action-primary px-4 py-2 text-xs"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>บันทึกเวรประจำวัน</span>
            </button>
          </div>
        }
      >
        <div className="p-5 space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {shiftPresets.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => {
                  setDutyName(preset.name);
                  setDutyLocation(preset.location);
                  setDutyRole(preset.role);
                  setDutyTime(preset.time);
                }}
                className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold cursor-pointer"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              วันที่ปฏิบัติหน้าที่
              <input
                type="date"
                value={dutyDate}
                onChange={(e) => setDutyDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              {orgTerms.leader}ผู้รับผิดชอบเวร
              <select
                value={dutyTeacherId}
                onChange={(e) => setDutyTeacherId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              >
                {mergedTeachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullNameTh} ({t.department || orgTerms.leader})
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block font-semibold text-[var(--color-text-body)]">
              ชื่อเวร
              <input
                type="text"
                value={dutyName}
                onChange={(e) => setDutyName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
            <label className="block font-semibold text-[var(--color-text-body)]">
              จุดปฏิบัติงาน
              <input
                type="text"
                value={dutyLocation}
                onChange={(e) => setDutyLocation(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
              />
            </label>
          </div>

          <label className="block font-semibold text-[var(--color-text-body)]">
            ช่วงเวลา
            <input
              type="text"
              value={dutyTime}
              onChange={(e) => setDutyTime(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-sm text-[var(--color-text-title)]"
            />
          </label>
        </div>
      </BaseModal>
    </div>
  );
};
