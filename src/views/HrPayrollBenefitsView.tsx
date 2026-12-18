import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  FileText,
  HeartHandshake,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  AppLanguage,
  AttendanceRecord,
  AuthUser,
  EmployeeCompensationProfile,
  HrPersonType,
  HrWorkspaceState,
  LeaveRequest,
  MeritBonusPolicyConfig,
  OtRateType,
  OvertimeRequest,
  PayrollLineItem,
  PayrollRunRecord,
  PerformanceEvaluationRecord,
  PerformanceGrade,
  PositionPayBand,
  School,
  Student,
  Teacher,
  UserRole,
  WeekdayCode,
  WelfareCategory,
  WelfareClaim,
  WorkShiftTemplate,
} from '../types';
import {
  buildBankPayrollTransferCsv,
  buildPayrollRunSummaryCsv,
  buildPnd1TaxFilingCsv,
  buildSsoContributionCsv,
  calculateAttendanceDisciplineMetrics,
  calculateComprehensiveLeaveBalance,
  calculateOvertimeAmount,
  calculateProvidentFund,
  calculateThaiSso,
  computeHoursBetween,
  computePayrollLineForEmployee,
  computeProrationMonths,
  evaluatePerformanceAndBonus,
  getOtMultiplier,
  OT_RATE_META,
  summarizePayrollLines,
  WELFARE_CATEGORY_META,
} from '../lib/hrPayrollEngine';
import {
  applySalaryAdjustmentFromEvaluation,
  deletePositionBand,
  loadOrInitHrWorkspace,
  saveHrWorkspace,
  saveMeritPolicy,
  upsertCompensationProfile,
  upsertOvertimeRequest,
  upsertPayrollRun,
  upsertPerformanceEvaluation,
  upsertPositionBand,
  upsertShiftAssignment,
  upsertShiftTemplate,
  upsertWelfareClaim,
} from '../lib/hrPayrollStore';
import { PageHeader } from '../components/common/PageShell';
import { BaseModal } from '../components/common/BaseModal';
import { StatusBadge } from '../components/common/StatusBadge';
import { emitAppToast } from '../components/common/ToastProvider';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { getModuleTone } from '../lib/moduleTheme';
import { useOrgTerminology } from '../hooks/useOrgTerminology';
import { HrDocumentKind, HrDocumentPreviewModal } from '../components/hr/HrDocumentPreviewModal';

export type HrSubTab =
  | 'payroll'
  | 'positions_comp'
  | 'shifts_ot'
  | 'benefits_funds_leave'
  | 'merit_bonus'
  | 'documents';

interface HrPayrollBenefitsViewProps {
  school: School;
  currentUser: AuthUser;
  currentRole: UserRole;
  teachers: Teacher[];
  students: Student[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  staffPositionOptions?: string[];
  lang: AppLanguage;
  onUpdateTeacher?: (teacher: Teacher) => void;
}

const formatThb = (value: number) => `฿${Math.round(Number(value) || 0).toLocaleString('th-TH')}`;

const getCurrentMonthKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

const WEEKDAY_LABELS: Array<{ id: WeekdayCode; label: string }> = [
  { id: 'mon', label: 'จ.' },
  { id: 'tue', label: 'อ.' },
  { id: 'wed', label: 'พ.' },
  { id: 'thu', label: 'พฤ.' },
  { id: 'fri', label: 'ศ.' },
  { id: 'sat', label: 'ส.' },
  { id: 'sun', label: 'อา.' },
];

const EMPTY_STAFF_POSITION_OPTIONS: string[] = [];

export const HrPayrollBenefitsView: React.FC<HrPayrollBenefitsViewProps> = ({
  school,
  currentUser,
  currentRole,
  teachers,
  students,
  attendance,
  leaveRequests,
  staffPositionOptions = EMPTY_STAFF_POSITION_OPTIONS,
  lang,
  onUpdateTeacher,
}) => {
  const { orgType, terms: orgTerms, isSchool } = useOrgTerminology(lang);
  const canAdminManage = currentRole === 'super_admin' || currentRole === 'admin';
  const canSupervisorReview = canAdminManage || currentRole === 'teacher';
  const isEssOnly = currentRole === 'student';

  const [activeTab, setActiveTab] = useState<HrSubTab>('payroll');
  const [monthKey, setMonthKey] = useState<string>(getCurrentMonthKey);
  const [searchTerm, setSearchTerm] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const hrInitSignature = useMemo(
    () =>
      [
        school.id,
        orgType,
        teachers.map((t) => `${t.id}:${t.fullNameTh}:${t.positionTitle || ''}`).join(','),
        students.length,
        staffPositionOptions.join('|'),
      ].join('::'),
    [school.id, orgType, teachers, students.length, staffPositionOptions]
  );

  const [workspace, setWorkspace] = useState<HrWorkspaceState>(() =>
    loadOrInitHrWorkspace({
      schoolId: school.id,
      orgType,
      teachers,
      students,
      staffPositionOptions,
    })
  );
  const lastHrInitSignatureRef = useRef<string>(hrInitSignature);

  useEffect(() => {
    if (lastHrInitSignatureRef.current === hrInitSignature) return;
    lastHrInitSignatureRef.current = hrInitSignature;
    setWorkspace(
      loadOrInitHrWorkspace({
        schoolId: school.id,
        orgType,
        teachers,
        students,
        staffPositionOptions,
      })
    );
  }, [hrInitSignature, school.id, orgType, teachers, students, staffPositionOptions]);

  // Identify current logged-in person for ESS isolation & self-actions
  const myProfile = useMemo(() => {
    const targetIds = new Set(
      [currentUser.teacherRecordId, currentUser.studentRecordId, currentUser.id].filter(Boolean) as string[]
    );
    const byId = workspace.compensationProfiles.find((p) => targetIds.has(p.personId));
    if (byId) return byId;
    const myName = (currentUser.fullNameTh || currentUser.fullNameEn || '').trim();
    if (myName) {
      const byName = workspace.compensationProfiles.find((p) => p.fullName.trim() === myName);
      if (byName) return byName;
    }
    return null;
  }, [workspace.compensationProfiles, currentUser]);

  const visibleProfiles = useMemo(() => {
    let base = workspace.compensationProfiles;
    if (isEssOnly) {
      base = myProfile ? [myProfile] : [];
    }
    if (departmentFilter !== 'all') {
      base = base.filter((p) => p.department === departmentFilter);
    }
    const q = searchTerm.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.personCode.toLowerCase().includes(q) ||
          p.positionTitle.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q)
      );
    }
    return base;
  }, [workspace.compensationProfiles, isEssOnly, myProfile, departmentFilter, searchTerm]);

  const departments = useMemo(() => {
    const set = new Set(workspace.compensationProfiles.map((p) => p.department).filter(Boolean));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'th'));
  }, [workspace.compensationProfiles]);

  const shiftById = useMemo(
    () => new Map(workspace.shiftTemplates.map((s) => [s.id, s])),
    [workspace.shiftTemplates]
  );

  const assignedShiftForPerson = (personId: string, personType: HrPersonType): WorkShiftTemplate | undefined => {
    const assign = workspace.shiftAssignments.find(
      (a) => a.personId === personId && a.personType === personType
    );
    if (assign) return shiftById.get(assign.shiftId);
    return workspace.shiftTemplates[0];
  };

  // Live computed payroll run for selected month
  const existingSavedRun = useMemo(
    () => workspace.payrollRuns.find((r) => r.monthKey === monthKey) || null,
    [workspace.payrollRuns, monthKey]
  );

  const computedPayrollLines = useMemo<PayrollLineItem[]>(() => {
    return workspace.compensationProfiles.map((profile) => {
      const shift = assignedShiftForPerson(profile.personId, profile.personType);
      return computePayrollLineForEmployee({
        profile,
        monthKey,
        shift,
        overtimeRequests: workspace.overtimeRequests,
        welfareClaims: workspace.welfareClaims,
        evaluations: workspace.evaluations,
        attendance,
        leaveRequests,
      });
    });
  }, [
    workspace.compensationProfiles,
    workspace.shiftAssignments,
    workspace.shiftTemplates,
    workspace.overtimeRequests,
    workspace.welfareClaims,
    workspace.evaluations,
    monthKey,
    attendance,
    leaveRequests,
  ]);

  const activePayrollLines = useMemo(() => {
    const source =
      existingSavedRun && existingSavedRun.status !== 'draft'
        ? existingSavedRun.lines
        : computedPayrollLines;
    const visibleKeys = new Set(visibleProfiles.map((p) => `${p.personType}:${p.personId}`));
    return source.filter((l) => visibleKeys.has(`${l.personType}:${l.personId}`));
  }, [existingSavedRun, computedPayrollLines, visibleProfiles]);

  const payrollTotals = useMemo(
    () => summarizePayrollLines(activePayrollLines),
    [activePayrollLines]
  );

  // Document Preview Modal State
  const [docPreviewTarget, setDocPreviewTarget] = useState<{
    kind: HrDocumentKind;
    profile: EmployeeCompensationProfile;
  } | null>(null);
  const [docSelectPersonKey, setDocSelectPersonKey] = useState<string>('');
  const [docSelectKind, setDocSelectKind] = useState<HrDocumentKind>('payslip');

  // Edit Employee Compensation Modal State
  const [editingProfile, setEditingProfile] = useState<EmployeeCompensationProfile | null>(null);

  // Add/Edit Position Pay Band Modal
  const [editingBand, setEditingBand] = useState<PositionPayBand | null>(null);

  // Add/Edit Shift Template Modal
  const [editingShift, setEditingShift] = useState<WorkShiftTemplate | null>(null);

  // New OT Request Modal
  const [showOtModal, setShowOtModal] = useState(false);
  const [otPersonKey, setOtPersonKey] = useState('');
  const [otDate, setOtDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [otStart, setOtStart] = useState('17:30');
  const [otEnd, setOtEnd] = useState('20:30');
  const [otType, setOtType] = useState<OtRateType>('workday_1_5x');
  const [otReason, setOtReason] = useState('');

  // New Welfare Claim Modal
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimPersonKey, setClaimPersonKey] = useState('');
  const [claimCategory, setClaimCategory] = useState<WelfareCategory>('medical');
  const [claimTitle, setClaimTitle] = useState('');
  const [claimDate, setClaimDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [claimAmount, setClaimAmount] = useState<number>(1500);
  const [claimReceipt, setClaimReceipt] = useState('');
  const [claimNotes, setClaimNotes] = useState('');
  const [claimIncludePayroll, setClaimIncludePayroll] = useState(true);

  // KPI / Merit Evaluation Modal
  const [evalTargetProfile, setEvalTargetProfile] = useState<EmployeeCompensationProfile | null>(null);
  const [evalKpi, setEvalKpi] = useState(85);
  const [evalDiscipline, setEvalDiscipline] = useState(95);
  const [evalCompetency, setEvalCompetency] = useState(82);
  const [evalTeamwork, setEvalTeamwork] = useState(88);
  const [evalProration, setEvalProration] = useState(12);
  const [evalOverrideRaise, setEvalOverrideRaise] = useState<string>('');
  const [evalOverrideBonus, setEvalOverrideBonus] = useState<string>('');
  const [evalBonusMonth, setEvalBonusMonth] = useState<string>('');
  const [evalRemarks, setEvalRemarks] = useState('');

  // Merit Policy Modal
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [draftPolicy, setDraftPolicy] = useState<MeritBonusPolicyConfig>(workspace.meritPolicy);

  // --- Handlers ---
  const handleSavePayrollRunStatus = (status: PayrollRunRecord['status']) => {
    if (!canAdminManage) return;
    const run: PayrollRunRecord = {
      id: existingSavedRun?.id || `payroll-${school.id}-${monthKey}`,
      schoolId: school.id,
      monthKey,
      status,
      payDate: `${monthKey}-28`,
      lines: computedPayrollLines,
      finalizedBy: currentUser.fullNameTh || currentUser.email,
      finalizedAt: status === 'draft' ? undefined : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const next = upsertPayrollRun(workspace, run);
    setWorkspace(next);
    emitAppToast({
      tone: 'success',
      message:
        status === 'paid'
          ? `บันทึกการจ่ายเงินเดือนงวด ${monthKey} เรียบร้อยแล้ว`
          : status === 'finalized'
            ? `ยืนยันปิดยอดเงินเดือนงวด ${monthKey} แล้ว`
            : `เปิดแก้ไขงวดเงินเดือน ${monthKey} เป็นแบบร่าง`,
    });
  };

  const buildCurrentPayrollRun = (): PayrollRunRecord => ({
    id: existingSavedRun?.id || `payroll-${school.id}-${monthKey}`,
    schoolId: school.id,
    monthKey,
    status: existingSavedRun?.status || 'draft',
    payDate: `${monthKey}-28`,
    lines: activePayrollLines,
    updatedAt: new Date().toISOString(),
  });

  const triggerPayrollCsvDownload = (csv: string, filename: string, toastMessage: string) => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    emitAppToast({ tone: 'success', message: toastMessage });
  };

  const handleExportPayrollCsv = () => {
    const run = buildCurrentPayrollRun();
    triggerPayrollCsvDownload(
      buildPayrollRunSummaryCsv(run),
      `payroll-${school.code || school.id}-${monthKey}.csv`,
      `ส่งออกไฟล์ Payroll งวด ${monthKey} (.csv) แล้ว`
    );
  };

  const handleExportBankTransferCsv = () => {
    const run = buildCurrentPayrollRun();
    triggerPayrollCsvDownload(
      buildBankPayrollTransferCsv(run, school.code || school.id),
      `bank-transfer-${school.code || school.id}-${monthKey}.csv`,
      `ส่งออกไฟล์โอนเงินเดือนธนาคารงวด ${monthKey} (.csv) แล้ว`
    );
  };

  const handleExportPnd1Csv = () => {
    const run = buildCurrentPayrollRun();
    triggerPayrollCsvDownload(
      buildPnd1TaxFilingCsv(run),
      `pnd1-tax-${school.code || school.id}-${monthKey}.csv`,
      `ส่งออกไฟล์ภาษีหัก ณ ที่จ่าย ภ.ง.ด.1 งวด ${monthKey} (.csv) แล้ว`
    );
  };

  const handleExportSsoCsv = () => {
    const run = buildCurrentPayrollRun();
    triggerPayrollCsvDownload(
      buildSsoContributionCsv(run),
      `sso-1-10-${school.code || school.id}-${monthKey}.csv`,
      `ส่งออกไฟล์ประกันสังคม สปส.1-10 งวด ${monthKey} (.csv) แล้ว`
    );
  };

  const handleSaveCompensationProfile = () => {
    if (!editingProfile || !canAdminManage) return;
    const updated: EmployeeCompensationProfile = {
      ...editingProfile,
      updatedAt: new Date().toISOString(),
    };
    const next = upsertCompensationProfile(workspace, updated);
    setWorkspace(next);

    // Sync leave quotas & startWorkingDate back to Teacher record when applicable
    if (updated.personType === 'teacher' && onUpdateTeacher) {
      const matchedTeacher = teachers.find((t) => t.id === updated.personId);
      if (matchedTeacher) {
        onUpdateTeacher({
          ...matchedTeacher,
          positionTitle: updated.positionTitle,
          department: updated.department,
          employmentType: updated.employmentType,
          startWorkingDate: updated.startWorkingDate,
          annualLeaveQuotas: {
            sickDays: updated.annualLeaveQuotas.sickDays,
            personalDays: updated.annualLeaveQuotas.personalDays,
            vacationDays: updated.annualLeaveQuotas.vacationDays,
            otherDays: updated.annualLeaveQuotas.otherDays,
          },
        });
      }
    }

    setEditingProfile(null);
    emitAppToast({
      tone: 'success',
      message: `บันทึกโครงสร้างค่าตอบแทนและสวัสดิการของ ${updated.fullName} แล้ว`,
    });
  };

  const handleApplyPositionBandDefaults = () => {
    if (!canAdminManage) return;
    const now = new Date().toISOString();
    const bandMap = new Map(
      workspace.positionBands.map((b) => [b.positionTitle.trim().toLowerCase(), b])
    );
    let updatedCount = 0;
    const nextProfiles = workspace.compensationProfiles.map((p) => {
      const band = bandMap.get(p.positionTitle.trim().toLowerCase());
      if (!band) return p;
      updatedCount += 1;
      return {
        ...p,
        jobLevelCode: band.jobLevelCode,
        baseSalary: band.defaultBaseSalary,
        positionAllowance: band.positionAllowance,
        updatedAt: now,
      };
    });
    const next = { ...workspace, compensationProfiles: nextProfiles };
    saveHrWorkspace(next);
    setWorkspace(next);
    emitAppToast({
      tone: 'success',
      message: `ซิงก์ฐานเงินเดือนและค่าตำแหน่งมาตรฐานให้บุคลากรที่ตรงตำแหน่ง ${updatedCount} คนแล้ว`,
    });
  };

  const handleSavePositionBand = () => {
    if (!editingBand || !canAdminManage) return;
    const next = upsertPositionBand(workspace, {
      ...editingBand,
      updatedAt: new Date().toISOString(),
    });
    setWorkspace(next);
    setEditingBand(null);
    emitAppToast({ tone: 'success', message: `บันทึกโครงสร้างตำแหน่ง ${editingBand.positionTitle} แล้ว` });
  };

  const handleSaveShiftTemplate = () => {
    if (!editingShift || !canAdminManage) return;
    const next = upsertShiftTemplate(workspace, editingShift);
    setWorkspace(next);
    setEditingShift(null);
    emitAppToast({ tone: 'success', message: `บันทึกกะปฏิบัติงาน ${editingShift.nameTh} แล้ว` });
  };

  const handleAssignShift = (profile: EmployeeCompensationProfile, shiftId: string) => {
    if (!canSupervisorReview) return;
    const next = upsertShiftAssignment(workspace, {
      id: `assign-${profile.personType}-${profile.personId}`,
      schoolId: school.id,
      personId: profile.personId,
      personType: profile.personType,
      personName: profile.fullName,
      shiftId,
      effectiveDate: new Date().toISOString().slice(0, 10),
      updatedAt: new Date().toISOString(),
    });
    setWorkspace(next);
    emitAppToast({ tone: 'success', message: `กำหนดกะงานให้ ${profile.fullName} แล้ว` });
  };

  const handleOpenNewOtModal = () => {
    const defaultPerson = isEssOnly && myProfile ? myProfile : visibleProfiles[0] || workspace.compensationProfiles[0];
    setOtPersonKey(defaultPerson ? `${defaultPerson.personType}:${defaultPerson.personId}` : '');
    setOtDate(new Date().toISOString().slice(0, 10));
    setOtStart('17:30');
    setOtEnd('20:30');
    setOtType('workday_1_5x');
    setOtReason('');
    setShowOtModal(true);
  };

  const handleSubmitOtRequest = () => {
    const [pType, pId] = otPersonKey.split(':') as [HrPersonType, string];
    const profile = workspace.compensationProfiles.find(
      (p) => p.personId === pId && p.personType === pType
    );
    if (!profile) {
      emitAppToast({ tone: 'error', message: 'กรุณาเลือกบุคลากรผู้ขอทำ OT' });
      return;
    }
    const hours = computeHoursBetween(otStart, otEnd);
    if (hours <= 0) {
      emitAppToast({ tone: 'error', message: 'เวลาสิ้นสุด OT ต้องมากกว่าเวลาเริ่มต้น' });
      return;
    }
    const mult = getOtMultiplier(otType);
    const amount = calculateOvertimeAmount(profile, hours, otType);
    const req: OvertimeRequest = {
      id: `ot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId: school.id,
      personId: profile.personId,
      personType: profile.personType,
      personName: profile.fullName,
      department: profile.department,
      date: otDate,
      startTime: otStart,
      endTime: otEnd,
      hours,
      otRateType: otType,
      multiplier: mult,
      reason: otReason.trim() || 'ปฏิบัติงานล่วงเวลาตามภารกิจเร่งด่วน',
      status: canAdminManage ? 'approved' : 'pending',
      computedAmount: amount,
      approvedBy: canAdminManage ? currentUser.fullNameTh || currentUser.email : undefined,
      approvedAt: canAdminManage ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    const next = upsertOvertimeRequest(workspace, req);
    setWorkspace(next);
    setShowOtModal(false);
    emitAppToast({
      tone: 'success',
      message: `บันทึกคำขอ OT ${hours} ชม. (${formatThb(amount)}) เรียบร้อยแล้ว`,
    });
  };

  const handleUpdateOtStatus = (ot: OvertimeRequest, status: 'approved' | 'rejected') => {
    if (!canSupervisorReview) return;
    const next = upsertOvertimeRequest(workspace, {
      ...ot,
      status,
      approvedBy: currentUser.fullNameTh || currentUser.email,
      approvedAt: new Date().toISOString(),
    });
    setWorkspace(next);
    emitAppToast({
      tone: status === 'approved' ? 'success' : 'info',
      message: `${status === 'approved' ? 'อนุมัติ' : 'ไม่อนุมัติ'} OT ของ ${ot.personName} แล้ว`,
    });
  };

  const handleOpenNewClaimModal = () => {
    const defaultPerson = isEssOnly && myProfile ? myProfile : visibleProfiles[0] || workspace.compensationProfiles[0];
    setClaimPersonKey(defaultPerson ? `${defaultPerson.personType}:${defaultPerson.personId}` : '');
    setClaimCategory('medical');
    setClaimTitle('');
    setClaimDate(new Date().toISOString().slice(0, 10));
    setClaimAmount(1500);
    setClaimReceipt('');
    setClaimNotes('');
    setClaimIncludePayroll(true);
    setShowClaimModal(true);
  };

  const handleSubmitWelfareClaim = () => {
    const [pType, pId] = claimPersonKey.split(':') as [HrPersonType, string];
    const profile = workspace.compensationProfiles.find(
      (p) => p.personId === pId && p.personType === pType
    );
    if (!profile) {
      emitAppToast({ tone: 'error', message: 'กรุณาเลือกผู้ขอเบิกสวัสดิการ' });
      return;
    }
    const amt = Math.max(0, Number(claimAmount) || 0);
    if (amt <= 0) {
      emitAppToast({ tone: 'error', message: 'กรุณาระบุจำนวนเงินเบิกสวัสดิการ' });
      return;
    }
    const claim: WelfareClaim = {
      id: `claim-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      schoolId: school.id,
      personId: profile.personId,
      personType: profile.personType,
      personName: profile.fullName,
      department: profile.department,
      category: claimCategory,
      title: claimTitle.trim() || WELFARE_CATEGORY_META[claimCategory].labelTh,
      claimDate,
      amount: amt,
      receiptRef: claimReceipt.trim() || undefined,
      notes: claimNotes.trim() || undefined,
      includeInNextPayroll: claimIncludePayroll,
      payrollMonthKey: claimDate.slice(0, 7),
      status: canAdminManage ? 'approved' : 'pending',
      approvedBy: canAdminManage ? currentUser.fullNameTh || currentUser.email : undefined,
      approvedAt: canAdminManage ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    const next = upsertWelfareClaim(workspace, claim);
    setWorkspace(next);
    setShowClaimModal(false);
    emitAppToast({
      tone: 'success',
      message: `บันทึกคำขอเบิกสวัสดิการ ${formatThb(amt)} เรียบร้อยแล้ว`,
    });
  };

  const handleUpdateClaimStatus = (claim: WelfareClaim, status: WelfareClaim['status']) => {
    if (!canSupervisorReview) return;
    const next = upsertWelfareClaim(workspace, {
      ...claim,
      status,
      approvedBy: currentUser.fullNameTh || currentUser.email,
      approvedAt: new Date().toISOString(),
    });
    setWorkspace(next);
    emitAppToast({
      tone: status === 'approved' ? 'success' : 'info',
      message: `อัปเดตสถานะเบิกสวัสดิการของ ${claim.personName} แล้ว`,
    });
  };

  const openEvaluationModal = (profile: EmployeeCompensationProfile) => {
    const existing = workspace.evaluations.find(
      (e) =>
        e.personId === profile.personId &&
        e.personType === profile.personType &&
        e.cycleLabel === workspace.meritPolicy.cycleLabel
    );
    const metrics = calculateAttendanceDisciplineMetrics({
      personId: profile.personId,
      personType: profile.personType,
      fullName: profile.fullName,
      quotas: profile.annualLeaveQuotas,
      attendance,
      leaveRequests,
    });
    setEvalTargetProfile(profile);
    setEvalKpi(existing?.kpiScore ?? 85);
    setEvalDiscipline(existing?.disciplineScore ?? metrics.disciplineScore);
    setEvalCompetency(existing?.competencyScore ?? 82);
    setEvalTeamwork(existing?.teamworkScore ?? 86);
    setEvalProration(existing?.prorationMonths ?? computeProrationMonths(profile.startWorkingDate));
    setEvalOverrideRaise(existing ? String(existing.approvedRaisePercent) : '');
    setEvalOverrideBonus(existing ? String(existing.approvedBonusMonths) : '');
    setEvalBonusMonth(existing?.includeBonusInMonthKey ?? monthKey);
    setEvalRemarks(existing?.remarks ?? '');
  };

  const previewEvaluationResult = useMemo(() => {
    if (!evalTargetProfile) return null;
    const raiseOv = evalOverrideRaise.trim() !== '' ? Number(evalOverrideRaise) : undefined;
    const bonusOv = evalOverrideBonus.trim() !== '' ? Number(evalOverrideBonus) : undefined;
    return evaluatePerformanceAndBonus({
      kpiScore: evalKpi,
      disciplineScore: evalDiscipline,
      competencyScore: evalCompetency,
      teamworkScore: evalTeamwork,
      weights: workspace.meritPolicy.weights,
      gradeMatrix: workspace.meritPolicy.gradeMatrix,
      currentBaseSalary: evalTargetProfile.baseSalary,
      prorationMonths: evalProration,
      overrideRaisePercent: Number.isFinite(raiseOv as number) ? raiseOv : undefined,
      overrideBonusMonths: Number.isFinite(bonusOv as number) ? bonusOv : undefined,
    });
  }, [
    evalTargetProfile,
    evalKpi,
    evalDiscipline,
    evalCompetency,
    evalTeamwork,
    evalProration,
    evalOverrideRaise,
    evalOverrideBonus,
    workspace.meritPolicy,
  ]);

  const handleSaveEvaluation = (alsoApplySalary: boolean) => {
    if (!evalTargetProfile || !previewEvaluationResult || !canSupervisorReview) return;
    const existing = workspace.evaluations.find(
      (e) =>
        e.personId === evalTargetProfile.personId &&
        e.personType === evalTargetProfile.personType &&
        e.cycleLabel === workspace.meritPolicy.cycleLabel
    );
    const record: PerformanceEvaluationRecord = {
      id: existing?.id || `eval-${evalTargetProfile.personType}-${evalTargetProfile.personId}-${workspace.meritPolicy.cycleLabel}`,
      schoolId: school.id,
      cycleLabel: workspace.meritPolicy.cycleLabel,
      personId: evalTargetProfile.personId,
      personType: evalTargetProfile.personType,
      personName: evalTargetProfile.fullName,
      positionTitle: evalTargetProfile.positionTitle,
      department: evalTargetProfile.department,
      currentBaseSalary: evalTargetProfile.baseSalary,
      kpiScore: evalKpi,
      disciplineScore: evalDiscipline,
      competencyScore: evalCompetency,
      teamworkScore: evalTeamwork,
      totalScore: previewEvaluationResult.totalScore,
      grade: previewEvaluationResult.grade,
      recommendedRaisePercent: previewEvaluationResult.recommendedRaisePercent,
      approvedRaisePercent: previewEvaluationResult.approvedRaisePercent,
      recommendedBonusMonths: previewEvaluationResult.recommendedBonusMonths,
      approvedBonusMonths: previewEvaluationResult.approvedBonusMonths,
      prorationMonths: evalProration,
      calculatedNewSalary: previewEvaluationResult.calculatedNewSalary,
      calculatedBonusAmount: previewEvaluationResult.calculatedBonusAmount,
      salaryApplied: existing?.salaryApplied ?? false,
      salaryAppliedAt: existing?.salaryAppliedAt,
      includeBonusInMonthKey: evalBonusMonth || undefined,
      evaluatorName: currentUser.fullNameTh || currentUser.email,
      remarks: evalRemarks.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };

    let next = upsertPerformanceEvaluation(workspace, record);
    if (alsoApplySalary && canAdminManage) {
      next = applySalaryAdjustmentFromEvaluation(
        next,
        record,
        currentUser.fullNameTh || currentUser.email
      );
      emitAppToast({
        tone: 'success',
        message: `ปรับฐานเงินเดือนของ ${evalTargetProfile.fullName} เป็น ${formatThb(record.calculatedNewSalary)} และบันทึกโบนัสแล้ว`,
      });
    } else {
      emitAppToast({
        tone: 'success',
        message: `บันทึกผลประเมินเกรด ${record.grade} (${record.totalScore} คะแนน) ของ ${evalTargetProfile.fullName} แล้ว`,
      });
    }
    setWorkspace(next);
    setEvalTargetProfile(null);
  };

  const getWelfareUsedYtd = (personId: string, personType: HrPersonType) => {
    const yearPrefix = monthKey.slice(0, 4);
    return workspace.welfareClaims
      .filter(
        (c) =>
          c.personId === personId &&
          c.personType === personType &&
          c.claimDate.startsWith(yearPrefix) &&
          (c.status === 'approved' || c.status === 'paid')
      )
      .reduce((sum, c) => sum + c.amount, 0);
  };

  const visibleOts = useMemo(() => {
    const keys = new Set(visibleProfiles.map((p) => `${p.personType}:${p.personId}`));
    return workspace.overtimeRequests.filter((o) => keys.has(`${o.personType}:${o.personId}`));
  }, [workspace.overtimeRequests, visibleProfiles]);

  const visibleClaims = useMemo(() => {
    const keys = new Set(visibleProfiles.map((p) => `${p.personType}:${p.personId}`));
    return workspace.welfareClaims.filter((c) => keys.has(`${c.personType}:${c.personId}`));
  }, [workspace.welfareClaims, visibleProfiles]);

  const meritBudgetSummary = useMemo(() => {
    const evals = workspace.evaluations.filter(
      (e) => e.cycleLabel === workspace.meritPolicy.cycleLabel
    );
    const totalAnnualRaiseImpact = evals.reduce(
      (sum, e) => sum + Math.max(0, e.calculatedNewSalary - e.currentBaseSalary) * 12,
      0
    );
    const totalBonusImpact = evals.reduce((sum, e) => sum + e.calculatedBonusAmount, 0);
    return {
      evaluatedCount: evals.length,
      totalAnnualRaiseImpact,
      totalBonusImpact,
    };
  }, [workspace.evaluations, workspace.meritPolicy.cycleLabel]);

  const selectedDocProfile = useMemo(() => {
    if (isEssOnly) return myProfile;
    if (docSelectPersonKey) {
      const [t, id] = docSelectPersonKey.split(':') as [HrPersonType, string];
      const found = workspace.compensationProfiles.find(
        (p) => p.personType === t && p.personId === id
      );
      if (found) return found;
    }
    return visibleProfiles[0] || workspace.compensationProfiles[0] || null;
  }, [isEssOnly, myProfile, docSelectPersonKey, workspace.compensationProfiles, visibleProfiles]);

  const openDocumentForProfile = (kind: HrDocumentKind, profile: EmployeeCompensationProfile) => {
    setDocPreviewTarget({ kind, profile });
  };

  return (
    <div className={`${getModuleTone('hr_payroll')} h-full flex flex-col min-h-0 overflow-hidden space-y-4`}>
      <PageHeader
        compact
        icon={<FutureNavIcon tab="hr_payroll" size={20} active />}
        kicker={`HR & PAYROLL · ${isEssOnly ? 'EMPLOYEE SELF-SERVICE' : orgTerms.orgUnit.toUpperCase()}`}
        title={
          isEssOnly
            ? lang === 'th'
              ? 'เงินเดือน สลิป OT สวัสดิการ & วันลาของฉัน'
              : 'My Compensation, OT, Benefits & Leave'
            : lang === 'th'
              ? 'ศูนย์ HR เงินเดือน OT กะงาน สวัสดิการ โบนัส & เอกสาร'
              : 'HR, Payroll, Shifts, OT, Benefits & Merit Bonus'
        }
        description={
          isEssOnly
            ? `ตรวจสอบสลิปเงินเดือน ประกันสังคม กองทุน วันลาพักร้อน คะแนนประเมินโบนัส และยื่นขอ OT/สวัสดิการ`
            : `คำนวณเงินเดือน ภาษี ภ.ง.ด.1 ประกันสังคม กองทุน PVD/กบข. กะงาน OT สวัสดิการ ประเมินปรับฐานเงินเดือน-โบนัส และออกเอกสาร HR ครบวงจร (${workspace.compensationProfiles.length} บุคลากร)`
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text-body)] bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl px-2.5 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
              <span>งวด:</span>
              <input
                type="month"
                value={monthKey}
                onChange={(e) => setMonthKey(e.target.value)}
                className="bg-transparent text-xs font-bold text-[var(--color-text-title)] focus:outline-none"
              />
            </label>
            {!isEssOnly && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportPayrollCsv}
                  className="btn-tool-neutral h-9 px-3 text-xs whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Payroll CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportBankTransferCsv}
                  className="btn-tool-neutral h-9 px-3 text-xs whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>โอนธนาคาร CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportPnd1Csv}
                  className="btn-tool-neutral h-9 px-3 text-xs whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>ภ.ง.ด.1 CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSsoCsv}
                  className="btn-tool-neutral h-9 px-3 text-xs whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>สปส. 1-10 CSV</span>
                </button>
              </div>
            )}
          </div>
        }
        subHeader={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="tablist" aria-label="หมวดหมู่งาน HR และเงินเดือน" className="seg-tab-group overflow-x-auto max-w-full">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'payroll'}
                data-active={activeTab === 'payroll'}
                onClick={() => setActiveTab('payroll')}
                className="seg-tab-btn"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>{isEssOnly ? 'สลิปเงินเดือนของฉัน' : 'คำนวณเงินเดือน & สลิป'}</span>
              </button>
              {!isEssOnly && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'positions_comp'}
                  data-active={activeTab === 'positions_comp'}
                  onClick={() => setActiveTab('positions_comp')}
                  className="seg-tab-btn"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>ตำแหน่ง &amp; โครงสร้างค่าตอบแทน</span>
                </button>
              )}
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'shifts_ot'}
                data-active={activeTab === 'shifts_ot'}
                onClick={() => setActiveTab('shifts_ot')}
                className="seg-tab-btn"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>กะงาน &amp; OT</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'benefits_funds_leave'}
                data-active={activeTab === 'benefits_funds_leave'}
                onClick={() => setActiveTab('benefits_funds_leave')}
                className="seg-tab-btn"
              >
                <HeartHandshake className="w-3.5 h-3.5" />
                <span>สวัสดิการ ประกัน กองทุน &amp; วันลา</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'merit_bonus'}
                data-active={activeTab === 'merit_bonus'}
                onClick={() => setActiveTab('merit_bonus')}
                className="seg-tab-btn"
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>ประเมินปรับเงินเดือน &amp; โบนัส</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'documents'}
                data-active={activeTab === 'documents'}
                onClick={() => setActiveTab('documents')}
                className="seg-tab-btn"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>เอกสาร HR &amp; 50 ทวิ</span>
              </button>
            </div>

            {!isEssOnly && (
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="ค้นหาชื่อ รหัส ตำแหน่ง..."
                    className="pl-8 pr-3 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)] w-44 sm:w-52"
                  />
                </div>
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-xs text-[var(--color-text-title)]"
                >
                  <option value="all">ทุกแผนก / ฝ่าย</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4 pb-6">
        {/* ============================================================
            TAB 1: PAYROLL & PAYSLIPS
        ============================================================ */}
        {activeTab === 'payroll' && (
          <div className="space-y-4">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="saas-card p-3.5">
                <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {isEssOnly ? 'รายได้รวมงวดนี้ (Gross)' : `รายรับรวมทั้งองค์กร (${payrollTotals.headcount} คน)`}
                </div>
                <div className="text-xl font-extrabold text-[var(--color-text-title)] mt-1 font-mono tabular-nums">
                  {formatThb(payrollTotals.totalGrossPay)}
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                  OT {formatThb(payrollTotals.totalOvertimePay)} · โบนัส {formatThb(payrollTotals.totalBonusPay)}
                </div>
              </div>

              <div className="saas-card p-3.5">
                <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  หักประกันสังคม · กองทุน · ภาษี
                </div>
                <div className="text-xl font-extrabold text-rose-600 dark:text-rose-400 mt-1 font-mono tabular-nums">
                  -{formatThb(payrollTotals.totalDeductions)}
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                  SSO {formatThb(payrollTotals.totalSsoEmployee)} · PVD {formatThb(payrollTotals.totalPvdEmployee)} · ภาษี {formatThb(payrollTotals.totalTaxWithheld)}
                </div>
              </div>

              <div className="saas-card p-3.5 border-emerald-200 dark:border-emerald-800/70">
                <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  ยอดโอนสุทธิ (Net Pay)
                </div>
                <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 font-mono tabular-nums">
                  {formatThb(payrollTotals.totalNetPay)}
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                  สวัสดิการ/เบี้ยเลี้ยง {formatThb(payrollTotals.totalAllowancesAndBenefits)}
                </div>
              </div>

              <div className="saas-card p-3.5">
                <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  ส่วนสมทบนายจ้าง (SSO + กองทุนฯ)
                </div>
                <div className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 font-mono tabular-nums">
                  {formatThb(payrollTotals.totalSsoEmployer + payrollTotals.totalPvdEmployer)}
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                  SSO สมทบ {formatThb(payrollTotals.totalSsoEmployer)} · กองทุนสมทบ {formatThb(payrollTotals.totalPvdEmployer)}
                </div>
              </div>

              <div className="saas-card p-3.5">
                <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                  สถานะงวดจ่าย ({monthKey})
                </div>
                <div className="mt-1.5">
                  <StatusBadge
                    tone={
                      existingSavedRun?.status === 'paid'
                        ? 'success'
                        : existingSavedRun?.status === 'finalized'
                          ? 'info'
                          : 'warning'
                    }
                    label={
                      existingSavedRun?.status === 'paid'
                        ? 'จ่ายเงินเดือนแล้ว'
                        : existingSavedRun?.status === 'finalized'
                          ? 'ปิดยอดรอบัญชีโอน'
                          : 'คำนวณสด (แบบร่าง)'
                    }
                  />
                </div>
                <div className="text-[11px] text-[var(--color-text-muted)] mt-1">
                  ต้นทุนองค์กร {formatThb(payrollTotals.totalEmployerCost)}
                </div>
              </div>
            </div>

            {/* Admin Payroll Workflow Bar */}
            {canAdminManage && (
              <div className="app-filter-bar justify-between">
                <div className="text-xs text-[var(--color-text-body)] flex items-center gap-2">
                  <Calculator className="w-4 h-4 text-[var(--color-primary-text)]" />
                  <span>
                    คำนวณอัตโนมัติจากฐานเงินเดือน + ค่าตำแหน่ง + ค่ากะ + OT ที่อนุมัติ + เบิกสวัสดิการ + โบนัส หัก SSO/PVD/ภาษี/ขาด-สาย
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {existingSavedRun?.status !== 'draft' && existingSavedRun && (
                    <button
                      type="button"
                      onClick={() => handleSavePayrollRunStatus('draft')}
                      className="btn-tool-neutral px-3 py-1.5 text-xs"
                    >
                      เปิดแก้ไขแบบร่างใหม่
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleSavePayrollRunStatus('finalized')}
                    className="btn-tool-neutral px-3 py-1.5 text-xs border-blue-300 text-blue-700 dark:text-blue-300"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ยืนยันปิดยอดงวด {monthKey}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSavePayrollRunStatus('paid')}
                    className="btn-action-primary px-3 py-1.5 text-xs"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>บันทึกจ่ายเงินเดือนแล้ว</span>
                  </button>
                </div>
              </div>
            )}

            {/* Payroll Table */}
            <div className="saas-card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">รหัส / ชื่อ-สกุล</th>
                      <th className="px-3 py-3 text-right">เงินเดือนฐาน</th>
                      <th className="px-3 py-3 text-right">ค่าตำแหน่ง/กะ/สวัสดิการ</th>
                      <th className="px-3 py-3 text-right">OT &amp; โบนัส</th>
                      <th className="px-3 py-3 text-right">ประกันสังคม · กองทุน</th>
                      <th className="px-3 py-3 text-right">ภาษี · ประกัน · หักอื่น</th>
                      <th className="px-3 py-3 text-right">สุทธิ (Net Pay)</th>
                      <th className="px-3 py-3 text-right">สลิป / เอกสาร</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {activePayrollLines.map((line) => {
                      const prof = workspace.compensationProfiles.find(
                        (p) => p.personId === line.personId && p.personType === line.personType
                      );
                      const allowancesSum =
                        line.positionAllowance +
                        line.livingAndTransportAllowance +
                        line.shiftAllowancePay +
                        line.attendanceBonusPay +
                        line.welfareReimbursementPay;
                      const otherDedSum =
                        line.withholdingTax +
                        line.groupInsuranceEmployee +
                        line.lateAndAbsenceDeduction +
                        line.loanAndOtherDeductions;

                      return (
                        <tr key={`${line.personType}:${line.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[var(--color-text-title)]">{line.fullName}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">
                              {line.personCode} · {line.positionTitle} ({line.department})
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-semibold text-[var(--color-text-title)]">
                            {formatThb(line.baseSalaryPay)}
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              มา {line.workDaysCount} วัน · สาย {line.lateCount}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-[var(--color-text-body)]">
                            +{formatThb(allowancesSum)}
                            {(line.shiftAllowancePay > 0 || line.welfareReimbursementPay > 0) && (
                              <div className="text-[10px] text-[var(--color-text-muted)]">
                                กะ {formatThb(line.shiftAllowancePay)} · เบิก {formatThb(line.welfareReimbursementPay)}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-indigo-600 dark:text-indigo-400 font-semibold">
                            +{formatThb(line.overtimePay + line.bonusPay)}
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              OT {line.otHours} ชม. ({formatThb(line.overtimePay)})
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-rose-600 dark:text-rose-400">
                            -{formatThb(line.ssoEmployee + line.pvdEmployee)}
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              SSO {formatThb(line.ssoEmployee)} · PVD {formatThb(line.pvdEmployee)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono text-rose-600 dark:text-rose-400">
                            -{formatThb(otherDedSum)}
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              ภาษี {formatThb(line.withholdingTax)} · หักสาย/กู้ {formatThb(line.lateAndAbsenceDeduction + line.loanAndOtherDeductions)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-extrabold text-emerald-600 dark:text-emerald-400">
                            {formatThb(line.netPay)}
                            <div className="text-[10px] font-normal text-[var(--color-text-muted)]">
                              นายจ้างสมทบ {formatThb(line.ssoEmployer + line.pvdEmployer + line.groupInsuranceEmployer)}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            {prof && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openDocumentForProfile('payslip', prof)}
                                  className="px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <Printer className="w-3 h-3" />
                                  <span>สลิป</span>
                                </button>
                                {canAdminManage && (
                                  <button
                                    type="button"
                                    onClick={() => setEditingProfile({ ...prof })}
                                    className="px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)] text-[11px] font-semibold cursor-pointer"
                                    title="ตั้งค่าฐานเงินเดือน/สวัสดิการ"
                                  >
                                    <Edit3 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                    {activePayrollLines.length === 0 && (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-[var(--color-text-muted)]">
                          ไม่พบบุคลากรในบัญชีเงินเดือนที่ตรงกับเงื่อนไข
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 2: POSITIONS, PAY BANDS & EMPLOYEE COMPENSATION PROFILES
        ============================================================ */}
        {activeTab === 'positions_comp' && !isEssOnly && (
          <div className="space-y-5">
            {/* Position Salary Bands */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[var(--color-primary-text)]" />
                    <span>โครงสร้างตำแหน่ง ระดับงาน (Job Bands) &amp; กระบอกเงินเดือน</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    กำหนดช่วงเงินเดือนต่ำสุด-สูงสุด เงินประจำตำแหน่ง และเป้าหมายโบนัสตามตำแหน่งในองค์กร
                  </p>
                </div>
                {canAdminManage && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleApplyPositionBandDefaults}
                      className="btn-tool-neutral px-3 py-1.5 text-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>ซิงก์อัตราตามตำแหน่งเข้าทุกคน</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingBand({
                          id: `band-${Date.now()}`,
                          schoolId: school.id,
                          positionTitle: '',
                          jobLevelCode: 'P-2',
                          minSalary: 18000,
                          maxSalary: 32000,
                          defaultBaseSalary: 24000,
                          positionAllowance: 1500,
                          defaultBonusMonths: 1.5,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="btn-action-primary px-3 py-1.5 text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>เพิ่มโครงสร้างตำแหน่ง</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">ระดับ (Band)</th>
                      <th className="px-3 py-2.5">ชื่อตำแหน่ง</th>
                      <th className="px-3 py-2.5 text-right">กระบอกเงินเดือน (Min - Max)</th>
                      <th className="px-3 py-2.5 text-right">เงินเดือนเริ่มต้น</th>
                      <th className="px-3 py-2.5 text-right">ค่าประจำตำแหน่ง</th>
                      <th className="px-3 py-2.5 text-right">เป้าโบนัส (เดือน)</th>
                      {canAdminManage && <th className="px-3 py-2.5 text-right">จัดการ</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {workspace.positionBands.map((band) => (
                      <tr key={band.id} className="hover:bg-[var(--color-card-subtle)]">
                        <td className="px-4 py-2.5 font-mono font-bold text-[var(--color-primary-text)]">
                          {band.jobLevelCode}
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-[var(--color-text-title)]">
                          {band.positionTitle}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-[var(--color-text-muted)]">
                          {formatThb(band.minSalary)} – {formatThb(band.maxSalary)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-[var(--color-text-title)]">
                          {formatThb(band.defaultBaseSalary)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          +{formatThb(band.positionAllowance)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono">
                          {band.defaultBonusMonths}x
                        </td>
                        {canAdminManage && (
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setEditingBand({ ...band })}
                              className="p-1.5 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-primary-light)] mr-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const next = deletePositionBand(workspace, band.id);
                                setWorkspace(next);
                              }}
                              className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Individual Employee Compensation Profiles */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[var(--color-primary-text)]" />
                  <span>ฐานเงินเดือน ค่าตำแหน่ง เงินสมทบ และโควตารายบุคคล ({visibleProfiles.length} คน)</span>
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">รหัส / ชื่อ-สกุล</th>
                      <th className="px-3 py-3">ตำแหน่ง &amp; แผนก</th>
                      <th className="px-3 py-3 text-right">เงินเดือนฐาน</th>
                      <th className="px-3 py-3 text-right">เบี้ยเลี้ยง/ค่าตำแหน่ง</th>
                      <th className="px-3 py-3 text-right">SSO &amp; PVD (ลูกจ้าง/นายจ้าง)</th>
                      <th className="px-3 py-3 text-right">บัญชีรับเงิน</th>
                      {canAdminManage && <th className="px-3 py-3 text-right">แก้ไขโปรไฟล์</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleProfiles.map((p) => (
                      <tr key={`${p.personType}:${p.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                        <td className="px-4 py-3">
                          <div className="font-bold text-[var(--color-text-title)]">{p.fullName}</div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">
                            {p.personCode} · {p.wageType === 'daily' ? `รายวัน (${formatThb(p.dailyRate || 0)}/วัน)` : 'รายเดือน'}
                          </div>
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[var(--color-text-body)]">
                            {p.jobLevelCode ? `[${p.jobLevelCode}] ` : ''}{p.positionTitle}
                          </div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">{p.department}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-[var(--color-text-title)]">
                          {formatThb(p.baseSalary)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-emerald-600 dark:text-emerald-400">
                          +{formatThb(p.positionAllowance + p.livingAllowance + p.transportAllowance)}
                          {p.attendanceBonusEligible && (
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              เบี้ยขยัน {formatThb(p.attendanceBonusAmount)}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right text-[11px]">
                          <div>SSO: {p.ssoEnabled ? `${p.ssoRatePercent}%/${p.employerSsoRatePercent}%` : 'ยกเว้น'}</div>
                          <div className="text-[var(--color-text-muted)]">
                            PVD: {p.pvdEnabled ? `${p.pvdEmployeePercent}%/${p.pvdEmployerPercent}%` : 'ไม่เข้าร่วม'}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right text-[11px]">
                          <div>{p.bankName}</div>
                          <div className="font-mono text-[var(--color-text-muted)]">{p.bankAccountNo || 'ยังไม่ระบุ'}</div>
                        </td>
                        {canAdminManage && (
                          <td className="px-3 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingProfile({ ...p })}
                              className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>ตั้งค่าค่าตอบแทน</span>
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 3: WORK SHIFTS & OVERTIME (OT)
        ============================================================ */}
        {activeTab === 'shifts_ot' && (
          <div className="space-y-5">
            {/* Shift Templates */}
            <section className="saas-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[var(--color-primary-text)]" />
                    <span>กะปฏิบัติงาน &amp; ค่ากะ (Shift Schedules &amp; Shift Allowance)</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    กำหนดเวลาเข้า-ออกงาน เวลายืดหยุ่น (Grace Period) และค่ากะรายวันสำหรับกะเช้า/บ่าย/ดึก
                  </p>
                </div>
                {canAdminManage && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditingShift({
                        id: `shift-${Date.now()}`,
                        schoolId: school.id,
                        code: `SHIFT-${workspace.shiftTemplates.length + 1}`,
                        nameTh: 'กะพิเศษ / ปฏิบัติการ',
                        nameEn: 'Custom Shift',
                        startTime: '09:00',
                        endTime: '18:00',
                        breakMinutes: 60,
                        lateGraceMinutes: 15,
                        shiftAllowancePerDay: 80,
                        isNightShift: false,
                        workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
                      })
                    }
                    className="btn-tool-neutral px-3 py-1.5 text-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มรูปแบบกะงาน</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {workspace.shiftTemplates.map((shift) => (
                  <div
                    key={shift.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono font-bold text-[var(--color-primary-text)]">
                          {shift.code}
                        </span>
                        <h3 className="text-xs font-bold text-[var(--color-text-title)] mt-0.5">
                          {shift.nameTh}
                        </h3>
                      </div>
                      {canAdminManage && (
                        <button
                          type="button"
                          onClick={() => setEditingShift({ ...shift })}
                          className="p-1 rounded-md hover:bg-[var(--color-card)] text-[var(--color-text-muted)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <div className="text-sm font-mono font-extrabold text-[var(--color-text-title)]">
                      {shift.startTime} – {shift.endTime}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
                      <span>สายได้ {shift.lateGraceMinutes} นาที</span>
                      <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                        ค่ากะ +{formatThb(shift.shiftAllowancePerDay)}/วัน
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Shift Assignments */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                  การมอบหมายกะงานรายบุคคล &amp; สรุปวินัยเวลาทำงานเดือน {monthKey}
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">ชื่อ-สกุล</th>
                      <th className="px-3 py-2.5">แผนก / ตำแหน่ง</th>
                      <th className="px-3 py-2.5">กะปฏิบัติงานประจำ</th>
                      <th className="px-3 py-2.5 text-right">มาทำงาน (บันทึก GPS/QR)</th>
                      <th className="px-3 py-2.5 text-right">มาสาย / ขาด</th>
                      <th className="px-3 py-2.5 text-right">ค่ากะประมาณการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleProfiles.map((p) => {
                      const shift = assignedShiftForPerson(p.personId, p.personType);
                      const metrics = calculateAttendanceDisciplineMetrics({
                        personId: p.personId,
                        personType: p.personType,
                        fullName: p.fullName,
                        quotas: p.annualLeaveQuotas,
                        attendance,
                        leaveRequests,
                        monthKey,
                      });
                      const estDays = metrics.workDaysCount > 0 ? metrics.workDaysCount : 22;
                      return (
                        <tr key={`${p.personType}:${p.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-2.5 font-bold text-[var(--color-text-title)]">
                            {p.fullName}
                          </td>
                          <td className="px-3 py-2.5 text-[var(--color-text-muted)]">
                            {p.positionTitle} · {p.department}
                          </td>
                          <td className="px-3 py-2.5">
                            {canSupervisorReview ? (
                              <select
                                value={shift?.id || ''}
                                onChange={(e) => handleAssignShift(p, e.target.value)}
                                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text-title)]"
                              >
                                {workspace.shiftTemplates.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    {s.nameTh} ({s.startTime}-{s.endTime})
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="font-semibold">
                                {shift?.nameTh} ({shift?.startTime}–{shift?.endTime})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {metrics.workDaysCount > 0 ? `${metrics.workDaysCount} วัน` : 'ยังไม่มีสแกน (ค่าตั้งต้น 22 วัน)'}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            <span className={metrics.lateCount > 0 ? 'text-amber-600 font-bold' : ''}>
                              สาย {metrics.lateCount}
                            </span>{' '}
                            / ขาด {metrics.absentDaysCount}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            +{formatThb((shift?.shiftAllowancePerDay || 0) * estDays)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Overtime (OT) Requests & Approval */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                    คำขอทำงานล่วงเวลา (OT) ตามอัตราแรงงาน 1.0x / 1.5x / 2.0x / 3.0x
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    รายการที่อนุมัติในเดือน {monthKey} จะถูกนำเข้าคำนวณในสลิปเงินเดือนอัตโนมัติ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenNewOtModal}
                  className="btn-action-primary px-3 py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ยื่นคำขอทำ OT</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">วันที่ / เวลา</th>
                      <th className="px-3 py-2.5">ผู้ปฏิบัติงาน</th>
                      <th className="px-3 py-2.5">ประเภทอัตราคูณ</th>
                      <th className="px-3 py-2.5 text-right">ชั่วโมง</th>
                      <th className="px-3 py-2.5 text-right">ค่า OT โดยประมาณ</th>
                      <th className="px-3 py-2.5">สถานะ</th>
                      {canSupervisorReview && <th className="px-3 py-2.5 text-right">อนุมัติ</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleOts.map((ot) => (
                      <tr key={ot.id} className="hover:bg-[var(--color-card-subtle)]">
                        <td className="px-4 py-2.5">
                          <div className="font-mono font-bold text-[var(--color-text-title)]">{ot.date}</div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">
                            {ot.startTime} – {ot.endTime}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold text-[var(--color-text-title)]">{ot.personName}</div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">{ot.reason}</div>
                        </td>
                        <td className="px-3 py-2.5">{OT_RATE_META[ot.otRateType].labelTh}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold">{ot.hours} ชม.</td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                          {formatThb(ot.computedAmount)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge
                            tone={
                              ot.status === 'approved'
                                ? 'success'
                                : ot.status === 'rejected'
                                  ? 'danger'
                                  : 'warning'
                            }
                            label={
                              ot.status === 'approved'
                                ? 'อนุมัติแล้ว'
                                : ot.status === 'rejected'
                                  ? 'ไม่อนุมัติ'
                                  : 'รออนุมัติ'
                            }
                          />
                        </td>
                        {canSupervisorReview && (
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            {ot.status === 'pending' && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOtStatus(ot, 'approved')}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>อนุมัติ</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateOtStatus(ot, 'rejected')}
                                  className="px-2 py-1 rounded-lg border border-rose-300 text-rose-600 hover:bg-rose-50 text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <XCircle className="w-3 h-3" />
                                  <span>ปฏิเสธ</span>
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                    {visibleOts.length === 0 && (
                      <tr>
                        <td
                          colSpan={canSupervisorReview ? 7 : 6}
                          className="px-4 py-8 text-center text-[var(--color-text-muted)]"
                        >
                          ยังไม่มีคำขอ OT — กด &ldquo;ยื่นคำขอทำ OT&rdquo; เพื่อคำนวณชั่วโมงและอัตราคูณอัตโนมัติ
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 4: BENEFITS, DEDUCTIONS, FUNDS, INSURANCE & COMPREHENSIVE LEAVE
        ============================================================ */}
        {activeTab === 'benefits_funds_leave' && (
          <div className="space-y-5">
            {/* Statutory & Voluntary Contributions Overview */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[var(--color-primary-text)]" />
                    <span>ประกันสังคม (SSO) กองทุนสำรองเลี้ยงชีพ / กบข. ประกันกลุ่ม &amp; การหักเงินสมทบ</span>
                  </h2>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    แสดงทั้งยอดหักส่วนพนักงาน และยอดสมทบส่วนองค์กร/นายจ้าง พร้อมวงเงินสวัสดิการรายปี
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">ชื่อ-สกุล</th>
                      <th className="px-3 py-2.5 text-right">ประกันสังคม (พนักงาน / นายจ้าง)</th>
                      <th className="px-3 py-2.5 text-right">PVD / กบข. (พนักงาน / สมทบ)</th>
                      <th className="px-3 py-2.5">ประกันกลุ่ม &amp; สวัสดิการ</th>
                      <th className="px-3 py-2.5 text-right">สหกรณ์ / กยศ. / หักประจำ</th>
                      <th className="px-3 py-2.5 text-right">วงเงินเบิกสวัสดิการปีนี้</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleProfiles.map((p) => {
                      const sso = calculateThaiSso({
                        contributableWage: p.baseSalary,
                        ssoEnabled: p.ssoEnabled,
                        employeeRatePercent: p.ssoRatePercent,
                        employerRatePercent: p.employerSsoRatePercent,
                        wageCap: p.ssoWageCap,
                      });
                      const pvd = calculateProvidentFund({
                        baseSalary: p.baseSalary,
                        enabled: p.pvdEnabled,
                        employeePercent: p.pvdEmployeePercent,
                        employerPercent: p.pvdEmployerPercent,
                      });
                      const usedYtd = getWelfareUsedYtd(p.personId, p.personType);
                      const pct = Math.min(
                        100,
                        Math.round((usedYtd / Math.max(1, p.annualWelfareLimit)) * 100)
                      );
                      return (
                        <tr key={`${p.personType}:${p.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-2.5">
                            <div className="font-bold text-[var(--color-text-title)]">{p.fullName}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">{p.positionTitle}</div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {p.ssoEnabled ? (
                              <>
                                <span>{formatThb(sso.employeeSso)}</span> /{' '}
                                <span className="text-indigo-600 dark:text-indigo-400">
                                  {formatThb(sso.employerSso)}
                                </span>
                              </>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">ยกเว้น (ข้าราชการ)</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {p.pvdEnabled ? (
                              <>
                                <span>{formatThb(pvd.employeePvd)} ({p.pvdEmployeePercent}%)</span> /{' '}
                                <span className="text-indigo-600 dark:text-indigo-400">
                                  {formatThb(pvd.employerPvd)} ({p.pvdEmployerPercent}%)
                                </span>
                              </>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">ไม่เข้าร่วม</span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-[var(--color-text-body)]">
                              {p.groupInsurancePlan || 'ประกันกลุ่มมาตรฐาน'}
                            </div>
                            <div className="text-[10px] text-[var(--color-text-muted)]">
                              หัก {formatThb(p.groupInsuranceEmployeeCost)} · องค์กรจ่าย {formatThb(p.groupInsuranceEmployerCost)}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {formatThb(p.cooperativeOrLoanDeduction + p.otherFixedDeductionAmount)}
                            {p.otherFixedDeductionLabel && (
                              <div className="text-[10px] text-[var(--color-text-muted)]">
                                {p.otherFixedDeductionLabel}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <div className="font-mono font-semibold text-[var(--color-text-title)]">
                              {formatThb(usedYtd)} / {formatThb(p.annualWelfareLimit)}
                            </div>
                            <div className="w-28 ml-auto h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden mt-1">
                              <div
                                className="h-full bg-emerald-500 rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Welfare Benefit Claims */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                    คำขอเบิกสวัสดิการ (ค่ารักษาพยาบาล ทันตกรรม แว่นตา อบรม WFH ค่าเดินทาง)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleOpenNewClaimModal}
                  className="btn-action-primary px-3 py-1.5 text-xs"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ยื่นเบิกสวัสดิการ</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">วันที่เบิก</th>
                      <th className="px-3 py-2.5">ผู้เบิก / หมวดสวัสดิการ</th>
                      <th className="px-3 py-2.5">รายการ / เลขใบเสร็จ</th>
                      <th className="px-3 py-2.5 text-right">จำนวนเงิน</th>
                      <th className="px-3 py-2.5">รวมในเงินเดือน</th>
                      <th className="px-3 py-2.5">สถานะ</th>
                      {canSupervisorReview && <th className="px-3 py-2.5 text-right">ดำเนินการ</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleClaims.map((claim) => (
                      <tr key={claim.id} className="hover:bg-[var(--color-card-subtle)]">
                        <td className="px-4 py-2.5 font-mono">{claim.claimDate}</td>
                        <td className="px-3 py-2.5">
                          <div className="font-bold text-[var(--color-text-title)]">{claim.personName}</div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">
                            {WELFARE_CATEGORY_META[claim.category].labelTh}
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-semibold">{claim.title}</div>
                          {claim.receiptRef && (
                            <div className="text-[10px] font-mono text-[var(--color-text-muted)]">
                              ใบเสร็จ: {claim.receiptRef}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {formatThb(claim.amount)}
                        </td>
                        <td className="px-3 py-2.5">
                          {claim.includeInNextPayroll ? `จ่ายพร้อมงวด ${claim.payrollMonthKey || monthKey}` : 'จ่ายแยก/เงินสดย่อย'}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge
                            tone={
                              claim.status === 'approved' || claim.status === 'paid'
                                ? 'success'
                                : claim.status === 'rejected'
                                  ? 'danger'
                                  : 'warning'
                            }
                            label={
                              claim.status === 'paid'
                                ? 'จ่ายแล้ว'
                                : claim.status === 'approved'
                                  ? 'อนุมัติจ่าย'
                                  : claim.status === 'rejected'
                                    ? 'ไม่อนุมัติ'
                                    : 'รอตรวจเอกสาร'
                            }
                          />
                        </td>
                        {canSupervisorReview && (
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            {claim.status === 'pending' && (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleUpdateClaimStatus(claim, 'approved')}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  อนุมัติ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateClaimStatus(claim, 'rejected')}
                                  className="px-2 py-1 rounded-lg border border-rose-300 text-rose-600 text-[11px] font-semibold cursor-pointer"
                                >
                                  ปฏิเสธ
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                    {visibleClaims.length === 0 && (
                      <tr>
                        <td
                          colSpan={canSupervisorReview ? 7 : 6}
                          className="px-4 py-8 text-center text-[var(--color-text-muted)]"
                        >
                          ยังไม่มีรายการเบิกสวัสดิการในระบบ
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Comprehensive Annual Leave Balances (including Vacation & LWP) */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                  สิทธิวันลาสะสมรายปีครบวงจร (ลาป่วย · ลากิจ · ลาพักร้อน · ลาอบรม/ราชการ &amp; วันลาเกินสิทธิ์ LWP)
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-2.5">ชื่อ-สกุล</th>
                      <th className="px-3 py-2.5 text-right">ลาป่วย (ใช้/โควตา)</th>
                      <th className="px-3 py-2.5 text-right">ลากิจ (ใช้/โควตา)</th>
                      <th className="px-3 py-2.5 text-right">ลาพักร้อน (ใช้/โควตา)</th>
                      <th className="px-3 py-2.5 text-right">ลาอื่นๆ/ราชการ</th>
                      <th className="px-3 py-2.5 text-right">คงเหลือรวม</th>
                      <th className="px-3 py-2.5 text-right">ลาเกินสิทธิ์ (LWP)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleProfiles.map((p) => {
                      const bal = calculateComprehensiveLeaveBalance({
                        personId: p.personId,
                        personType: p.personType,
                        fullName: p.fullName,
                        quotas: p.annualLeaveQuotas,
                        leaveRequests,
                        yearPrefix: monthKey.slice(0, 4),
                      });
                      return (
                        <tr key={`${p.personType}:${p.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-2.5 font-bold text-[var(--color-text-title)]">
                            {p.fullName}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {bal.sick.used} / {bal.sick.quota} (เหลือ {bal.sick.remaining})
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {bal.personal.used} / {bal.personal.quota} (เหลือ {bal.personal.remaining})
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                            {bal.vacation.used} / {bal.vacation.quota} (เหลือ {bal.vacation.remaining})
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {bal.other.used} / {bal.other.quota}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-bold">
                            {bal.totalRemainingDays} วัน
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono">
                            {bal.unpaidExcessDays > 0 ? (
                              <span className="text-rose-600 font-bold">{bal.unpaidExcessDays} วัน</span>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">0 วัน</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ============================================================
            TAB 5: KPI EVALUATION, MERIT SALARY ADJUSTMENT & BONUS
        ============================================================ */}
        {activeTab === 'merit_bonus' && (
          <div className="space-y-5">
            {/* Merit & Bonus Policy Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="saas-card p-4 space-y-2 lg:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
                      <Award className="w-4 h-4 text-[var(--color-primary-text)]" />
                      <span>เกณฑ์ประเมินคะแนน รอบ {workspace.meritPolicy.cycleLabel} &amp; ตารางปรับเงินเดือน/โบนัส</span>
                    </h2>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      สัดส่วนคะแนน: KPI {workspace.meritPolicy.weights.kpi}% · วินัย/เวลาทำงาน {workspace.meritPolicy.weights.discipline}% · สมรรถนะ {workspace.meritPolicy.weights.competency}% · ทีม {workspace.meritPolicy.weights.teamwork}%
                    </p>
                  </div>
                  {canAdminManage && (
                    <button
                      type="button"
                      onClick={() => {
                        setDraftPolicy(JSON.parse(JSON.stringify(workspace.meritPolicy)));
                        setShowPolicyModal(true);
                      }}
                      className="btn-tool-neutral px-3 py-1.5 text-xs"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ตั้งค่าเกณฑ์เกรด &amp; งบประมาณ</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1">
                  {workspace.meritPolicy.gradeMatrix.map((band) => (
                    <div
                      key={band.grade}
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-extrabold text-sm text-[var(--color-primary-text)]">
                          เกรด {band.grade}
                        </span>
                        <span className="text-[10px] font-mono text-[var(--color-text-muted)]">
                          &ge; {band.minScore}
                        </span>
                      </div>
                      <div className="text-[11px] font-semibold text-[var(--color-text-title)] mt-1">
                        ปรับ +{band.raisePercentDefault}%
                      </div>
                      <div className="text-[11px] text-amber-600 dark:text-amber-400 font-semibold">
                        โบนัส {band.bonusMonthsDefault} เดือน
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="saas-card p-4 flex flex-col justify-between space-y-2">
                <div>
                  <div className="text-xs font-bold text-[var(--color-text-title)]">
                    การใช้งบประมาณปรับเงินเดือน &amp; โบนัส
                  </div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">
                    ประเมินแล้ว {meritBudgetSummary.evaluatedCount} / {workspace.compensationProfiles.length} คน
                  </div>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between">
                      <span>งบปรับฐานเงินเดือน (ต่อปี)</span>
                      <span className="font-mono font-bold">
                        {formatThb(meritBudgetSummary.totalAnnualRaiseImpact)} / {formatThb(workspace.meritPolicy.totalRaiseBudget)}
                      </span>
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span>งบโบนัสประจำปีรวม</span>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {formatThb(meritBudgetSummary.totalBonusImpact)} / {formatThb(workspace.meritPolicy.totalBonusBudget)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Evaluation Table */}
            <section className="saas-card overflow-hidden">
              <div className="px-4 py-3 border-b border-[var(--color-border)]">
                <h2 className="text-sm font-bold text-[var(--color-text-title)]">
                  ผลการประเมินคะแนน การปรับฐานเงินเดือน และการคำนวณโบนัส
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-comfortable w-full text-xs text-left">
                  <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                    <tr>
                      <th className="px-4 py-3">ชื่อ-สกุล / ตำแหน่ง</th>
                      <th className="px-3 py-3 text-right">เงินเดือนปัจจุบัน</th>
                      <th className="px-3 py-3 text-right">คะแนน (KPI/วินัย/สมรรถนะ/ทีม)</th>
                      <th className="px-3 py-3 text-center">เกรด</th>
                      <th className="px-3 py-3 text-right">ปรับขึ้น (%) &amp; ฐานใหม่</th>
                      <th className="px-3 py-3 text-right">โบนัสคำนวณ (เดือน / บาท)</th>
                      <th className="px-3 py-3 text-right">จัดการ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {visibleProfiles.map((p) => {
                      const ev = workspace.evaluations.find(
                        (item) =>
                          item.personId === p.personId &&
                          item.personType === p.personType &&
                          item.cycleLabel === workspace.meritPolicy.cycleLabel
                      );
                      return (
                        <tr key={`${p.personType}:${p.personId}`} className="hover:bg-[var(--color-card-subtle)]">
                          <td className="px-4 py-3">
                            <div className="font-bold text-[var(--color-text-title)]">{p.fullName}</div>
                            <div className="text-[11px] text-[var(--color-text-muted)]">
                              {p.positionTitle} · {p.department}
                            </div>
                          </td>
                          <td className="px-3 py-3 text-right font-mono font-semibold">
                            {formatThb(p.baseSalary)}
                          </td>
                          <td className="px-3 py-3 text-right font-mono">
                            {ev ? (
                              <>
                                <span className="font-bold text-[var(--color-text-title)]">
                                  {ev.totalScore} / 100
                                </span>
                                <div className="text-[10px] text-[var(--color-text-muted)]">
                                  {ev.kpiScore}/{ev.disciplineScore}/{ev.competencyScore}/{ev.teamworkScore}
                                </div>
                              </>
                            ) : (
                              <span className="text-[var(--color-text-muted)]">ยังไม่ประเมิน</span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-center">
                            {ev ? (
                              <StatusBadge
                                tone={
                                  ev.grade === 'S' || ev.grade === 'A'
                                    ? 'success'
                                    : ev.grade === 'B'
                                      ? 'info'
                                      : ev.grade === 'C'
                                        ? 'warning'
                                        : 'danger'
                                }
                                label={`เกรด ${ev.grade}`}
                              />
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono">
                            {ev ? (
                              <>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  +{ev.approvedRaisePercent}% &rarr; {formatThb(ev.calculatedNewSalary)}
                                </span>
                                <div className="text-[10px] text-[var(--color-text-muted)]">
                                  {ev.salaryApplied ? 'ปรับเข้าฐานแล้ว' : 'รอปรับเข้าฐาน'}
                                </div>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-3 text-right font-mono">
                            {ev ? (
                              <>
                                <span className="font-bold text-amber-600 dark:text-amber-400">
                                  {formatThb(ev.calculatedBonusAmount)}
                                </span>
                                <div className="text-[10px] text-[var(--color-text-muted)]">
                                  {ev.approvedBonusMonths} เดือน (งวด {ev.includeBonusInMonthKey || '—'})
                                </div>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-3 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              {canSupervisorReview && (
                                <button
                                  type="button"
                                  onClick={() => openEvaluationModal(p)}
                                  className="px-2.5 py-1.5 rounded-lg bg-[var(--color-primary)] text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {ev ? 'แก้ไขผลประเมิน' : 'ประเมินคะแนน'}
                                </button>
                              )}
                              {ev && (
                                <button
                                  type="button"
                                  onClick={() => openDocumentForProfile('merit_bonus_letter', p)}
                                  className="px-2 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-[11px] font-semibold cursor-pointer"
                                  title="หนังสือแจ้งปรับเงินเดือน/โบนัส"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Salary Adjustment Audit History */}
            {workspace.salaryAdjustmentLogs.length > 0 && !isEssOnly && (
              <section className="saas-card overflow-hidden">
                <div className="px-4 py-3 border-b border-[var(--color-border)]">
                  <h3 className="text-xs font-bold text-[var(--color-text-title)]">
                    ประวัติการปรับฐานเงินเดือนและอนุมัติโบนัส ({workspace.salaryAdjustmentLogs.length} รายการ)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="table-comfortable w-full text-xs text-left">
                    <thead className="bg-[var(--color-card-subtle)] text-[11px] font-bold text-[var(--color-text-muted)]">
                      <tr>
                        <th className="px-4 py-2">วันที่มีผล</th>
                        <th className="px-3 py-2">ชื่อ-สกุล</th>
                        <th className="px-3 py-2">เกรด / รอบ</th>
                        <th className="px-3 py-2 text-right">เงินเดือนเดิม</th>
                        <th className="px-3 py-2 text-right">เงินเดือนใหม่</th>
                        <th className="px-3 py-2 text-right">โบนัส</th>
                        <th className="px-3 py-2">ผู้อนุมัติ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--color-border)]">
                      {workspace.salaryAdjustmentLogs.map((log) => (
                        <tr key={log.id}>
                          <td className="px-4 py-2 font-mono">{log.effectiveDate}</td>
                          <td className="px-3 py-2 font-semibold">{log.personName}</td>
                          <td className="px-3 py-2">
                            เกรด {log.grade} ({log.cycleLabel})
                          </td>
                          <td className="px-3 py-2 text-right font-mono">{formatThb(log.previousSalary)}</td>
                          <td className="px-3 py-2 text-right font-mono font-bold text-emerald-600">
                            {formatThb(log.newSalary)} (+{log.raisePercent}%)
                          </td>
                          <td className="px-3 py-2 text-right font-mono">{formatThb(log.bonusAmount)}</td>
                          <td className="px-3 py-2 text-[var(--color-text-muted)]">{log.approvedBy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 6: HR DOCUMENTS CENTER
        ============================================================ */}
        {activeTab === 'documents' && (
          <div className="space-y-4">
            <div className="saas-card p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[var(--color-text-title)]">
                  ศูนย์ออกเอกสาร HR และหนังสือรับรองอิเล็กทรอนิกส์
                </h2>
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  สร้างและพิมพ์เอกสารมาตรฐานจากข้อมูลจริงของบุคลากรและงวดเงินเดือน {monthKey} ได้ทันที
                </p>
              </div>

              {!isEssOnly && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[var(--color-card-subtle)] p-3.5 rounded-xl border border-[var(--color-border)]">
                  <label className="block text-xs font-semibold text-[var(--color-text-body)]">
                    เลือกบุคลากร
                    <select
                      value={
                        selectedDocProfile
                          ? `${selectedDocProfile.personType}:${selectedDocProfile.personId}`
                          : ''
                      }
                      onChange={(e) => setDocSelectPersonKey(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs font-semibold text-[var(--color-text-title)]"
                    >
                      {visibleProfiles.map((p) => (
                        <option
                          key={`${p.personType}:${p.personId}`}
                          value={`${p.personType}:${p.personId}`}
                        >
                          {p.personCode} · {p.fullName} ({p.positionTitle})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-[var(--color-text-body)]">
                    ประเภทเอกสารที่ต้องการออก
                    <select
                      value={docSelectKind}
                      onChange={(e) => setDocSelectKind(e.target.value as HrDocumentKind)}
                      className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs font-semibold text-[var(--color-text-title)]"
                    >
                      <option value="payslip">สลิปเงินเดือนประจำงวด (Payslip)</option>
                      <option value="employment_cert">หนังสือรับรองเงินเดือนและการทำงาน (TH/EN)</option>
                      <option value="withholding_tax_50">สรุปหนังสือรับรองหักภาษี ณ ที่จ่าย (50 ทวิ)</option>
                      <option value="merit_bonus_letter">หนังสือแจ้งผลประเมินปรับเงินเดือนและโบนัส</option>
                      <option value="welfare_leave_summary">สรุปสวัสดิการ กองทุน ประกัน และวันลา</option>
                    </select>
                  </label>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {(
                  [
                    {
                      kind: 'payslip' as HrDocumentKind,
                      title: 'สลิปเงินเดือน (Payslip)',
                      desc: 'แจกแจงรายรับ OT โบนัส หักประกันสังคม กองทุน PVD ภาษี ภ.ง.ด.1 และยอดสุทธิ',
                    },
                    {
                      kind: 'employment_cert' as HrDocumentKind,
                      title: 'หนังสือรับรองเงินเดือน & อายุงาน',
                      desc: 'ออกได้ทั้งภาษาไทยและภาษาอังกฤษ สำหรับยื่นธุรกรรมทางการเงินหรือวีซ่า',
                    },
                    {
                      kind: 'withholding_tax_50' as HrDocumentKind,
                      title: 'สรุปหักภาษี ณ ที่จ่าย (50 ทวิ)',
                      desc: 'สรุปรายได้พึงประเมิน ค่าลดหย่อน ประกันสังคม กองทุน และภาษีนำส่งทั้งปี',
                    },
                    {
                      kind: 'merit_bonus_letter' as HrDocumentKind,
                      title: 'หนังสือแจ้งปรับเงินเดือน & โบนัส',
                      desc: 'แสดงคะแนนประเมิน เกรด ร้อยละที่ปรับขึ้น ฐานเงินเดือนใหม่ และโบนัส',
                    },
                    {
                      kind: 'welfare_leave_summary' as HrDocumentKind,
                      title: 'สรุปสวัสดิการ กองทุน & วันลา',
                      desc: 'สรุปยอดใช้สวัสดิการ ประกันกลุ่ม กองทุนสำรองเลี้ยงชีพ และวันลาพักร้อน/ป่วย/กิจ',
                    },
                  ] as const
                ).map((item) => (
                  <div
                    key={item.kind}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="font-bold text-sm text-[var(--color-text-title)] flex items-center gap-2">
                        <FileText className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
                        <span>{item.title}</span>
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)] mt-1.5">{item.desc}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!selectedDocProfile}
                      onClick={() =>
                        selectedDocProfile && openDocumentForProfile(item.kind, selectedDocProfile)
                      }
                      className="btn-action-primary w-full py-2 text-xs disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>แสดงตัวอย่าง &amp; พิมพ์เอกสาร</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================
          MODALS
      ============================================================ */}

      {/* 1. Edit Employee Compensation & Benefits Modal */}
      <BaseModal
        isOpen={Boolean(editingProfile)}
        onClose={() => setEditingProfile(null)}
        title={`โครงสร้างเงินเดือน สวัสดิการ & วันลา: ${editingProfile?.fullName || ''}`}
        subtitle={`${editingProfile?.personCode || ''} · ${editingProfile?.positionTitle || ''}`}
        maxWidthClass="max-w-3xl"
        footer={
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(null)}
              className="btn-tool-neutral px-4 py-2 text-xs"
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={handleSaveCompensationProfile}
              className="btn-action-primary px-4 py-2 text-xs"
            >
              บันทึกโครงสร้างค่าตอบแทน
            </button>
          </div>
        }
      >
        {editingProfile && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="font-semibold text-[var(--color-text-body)]">
                ตำแหน่งงาน
                <input
                  type="text"
                  value={editingProfile.positionTitle}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, positionTitle: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                ระดับงาน (Band)
                <input
                  type="text"
                  value={editingProfile.jobLevelCode || ''}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, jobLevelCode: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                วันเริ่มงาน (คำนวณอายุงาน/Prorate)
                <input
                  type="date"
                  value={editingProfile.startWorkingDate || ''}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, startWorkingDate: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs text-[var(--color-text-title)]"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-[var(--color-border)] pt-3">
              <label className="font-semibold text-[var(--color-text-body)]">
                ประเภทค่าจ้าง
                <select
                  value={editingProfile.wageType}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      wageType: e.target.value as 'monthly' | 'daily',
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs"
                >
                  <option value="monthly">รายเดือน (Monthly)</option>
                  <option value="daily">รายวัน (Daily)</option>
                </select>
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                {editingProfile.wageType === 'daily' ? 'ฐานรายเดือนอ้างอิง' : 'เงินเดือนพื้นฐาน (บาท)'}
                <input
                  type="number"
                  min={0}
                  value={editingProfile.baseSalary}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, baseSalary: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono font-bold"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                ค่าประจำตำแหน่ง (บาท)
                <input
                  type="number"
                  min={0}
                  value={editingProfile.positionAllowance}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      positionAllowance: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                ค่าครองชีพ + เดินทาง (บาท)
                <input
                  type="number"
                  min={0}
                  value={editingProfile.livingAllowance + editingProfile.transportAllowance}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      livingAllowance: Number(e.target.value),
                      transportAllowance: 0,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="font-semibold text-[var(--color-text-body)]">
                เบี้ยขยันรายเดือน (เมื่อไม่สาย/ขาด)
                <input
                  type="number"
                  min={0}
                  value={editingProfile.attendanceBonusAmount}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      attendanceBonusEligible: Number(e.target.value) > 0,
                      attendanceBonusAmount: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                วงเงินเบิกสวัสดิการ/ปี (บาท)
                <input
                  type="number"
                  min={0}
                  value={editingProfile.annualWelfareLimit}
                  onChange={(e) =>
                    setEditingProfile({
                      ...editingProfile,
                      annualWelfareLimit: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                ธนาคารรับเงินเดือน
                <input
                  type="text"
                  value={editingProfile.bankName}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, bankName: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs"
                />
              </label>
              <label className="font-semibold text-[var(--color-text-body)]">
                เลขบัญชี / เลขผู้เสียภาษี
                <input
                  type="text"
                  value={editingProfile.bankAccountNo}
                  onChange={(e) =>
                    setEditingProfile({ ...editingProfile, bankAccountNo: e.target.value })
                  }
                  placeholder="xxx-x-xxxxx-x"
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 text-xs font-mono"
                />
              </label>
            </div>

            {/* SSO, PVD, Insurance & Fixed Deductions */}
            <div className="border-t border-[var(--color-border)] pt-3 space-y-3">
              <div className="font-bold text-[var(--color-text-title)]">
                ประกันสังคม (SSO) · กองทุนสำรองเลี้ยงชีพ / กบข. · ประกันกลุ่ม &amp; รายหักประจำ
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingProfile.ssoEnabled}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, ssoEnabled: e.target.checked })
                    }
                  />
                  <span>หักประกันสังคม (SSO)</span>
                </label>
                <label className="font-semibold">
                  เพดานฐานค่าจ้าง SSO
                  <input
                    type="number"
                    min={1650}
                    value={editingProfile.ssoWageCap}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, ssoWageCap: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  อัตรา SSO ลูกจ้าง (%)
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={editingProfile.ssoRatePercent}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        ssoRatePercent: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  อัตรา SSO นายจ้าง (%)
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step={0.5}
                    value={editingProfile.employerSsoRatePercent}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        employerSsoRatePercent: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={editingProfile.pvdEnabled}
                    onChange={(e) =>
                      setEditingProfile({ ...editingProfile, pvdEnabled: e.target.checked })
                    }
                  />
                  <span>กองทุน PVD / กบข.</span>
                </label>
                <label className="font-semibold">
                  สะสมลูกจ้าง (%)
                  <input
                    type="number"
                    min={0}
                    max={15}
                    step={0.5}
                    value={editingProfile.pvdEmployeePercent}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        pvdEmployeePercent: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  สมทบนายจ้าง (%)
                  <input
                    type="number"
                    min={0}
                    max={15}
                    step={0.5}
                    value={editingProfile.pvdEmployerPercent}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        pvdEmployerPercent: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  หักสหกรณ์ / กยศ. (บาท/ด.)
                  <input
                    type="number"
                    min={0}
                    value={editingProfile.cooperativeOrLoanDeduction}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        cooperativeOrLoanDeduction: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>
            </div>

            {/* Leave Quotas */}
            <div className="border-t border-[var(--color-border)] pt-3 space-y-2">
              <div className="font-bold text-[var(--color-text-title)]">โควตาวันลาประจำปี (วัน/ปี)</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="font-semibold">
                  ลาป่วย
                  <input
                    type="number"
                    min={0}
                    value={editingProfile.annualLeaveQuotas.sickDays}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        annualLeaveQuotas: {
                          ...editingProfile.annualLeaveQuotas,
                          sickDays: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  ลากิจ
                  <input
                    type="number"
                    min={0}
                    value={editingProfile.annualLeaveQuotas.personalDays}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        annualLeaveQuotas: {
                          ...editingProfile.annualLeaveQuotas,
                          personalDays: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  ลาพักร้อน
                  <input
                    type="number"
                    min={0}
                    value={editingProfile.annualLeaveQuotas.vacationDays}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        annualLeaveQuotas: {
                          ...editingProfile.annualLeaveQuotas,
                          vacationDays: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
                <label className="font-semibold">
                  ลาอบรม/ราชการ/อื่นๆ
                  <input
                    type="number"
                    min={0}
                    value={editingProfile.annualLeaveQuotas.otherDays}
                    onChange={(e) =>
                      setEditingProfile({
                        ...editingProfile,
                        annualLeaveQuotas: {
                          ...editingProfile.annualLeaveQuotas,
                          otherDays: Number(e.target.value),
                        },
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </BaseModal>

      {/* 2. Position Pay Band Modal */}
      <BaseModal
        isOpen={Boolean(editingBand)}
        onClose={() => setEditingBand(null)}
        title="ตั้งค่าโครงสร้างตำแหน่ง & กระบอกเงินเดือน"
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingBand(null)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="button" onClick={handleSavePositionBand} className="btn-action-primary px-4 py-2 text-xs">
              บันทึกตำแหน่ง
            </button>
          </div>
        }
      >
        {editingBand && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <label className="font-semibold">
                รหัสระดับ (Band)
                <input
                  type="text"
                  value={editingBand.jobLevelCode}
                  onChange={(e) => setEditingBand({ ...editingBand, jobLevelCode: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold col-span-2">
                ชื่อตำแหน่ง
                <input
                  type="text"
                  value={editingBand.positionTitle}
                  onChange={(e) => setEditingBand({ ...editingBand, positionTitle: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="font-semibold">
                กระบอกต่ำสุด (Min)
                <input
                  type="number"
                  value={editingBand.minSalary}
                  onChange={(e) => setEditingBand({ ...editingBand, minSalary: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                กระบอกสูงสุด (Max)
                <input
                  type="number"
                  value={editingBand.maxSalary}
                  onChange={(e) => setEditingBand({ ...editingBand, maxSalary: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="font-semibold">
                ฐานเริ่มต้น
                <input
                  type="number"
                  value={editingBand.defaultBaseSalary}
                  onChange={(e) => setEditingBand({ ...editingBand, defaultBaseSalary: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                ค่าประจำตำแหน่ง
                <input
                  type="number"
                  value={editingBand.positionAllowance}
                  onChange={(e) => setEditingBand({ ...editingBand, positionAllowance: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                เป้าโบนัส (เดือน)
                <input
                  type="number"
                  step={0.5}
                  value={editingBand.defaultBonusMonths}
                  onChange={(e) => setEditingBand({ ...editingBand, defaultBonusMonths: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
            </div>
          </div>
        )}
      </BaseModal>

      {/* 3. Shift Template Modal */}
      <BaseModal
        isOpen={Boolean(editingShift)}
        onClose={() => setEditingShift(null)}
        title="ตั้งค่ากะปฏิบัติงาน (Shift Template)"
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditingShift(null)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="button" onClick={handleSaveShiftTemplate} className="btn-action-primary px-4 py-2 text-xs">
              บันทึกกะงาน
            </button>
          </div>
        }
      >
        {editingShift && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3 gap-3">
              <label className="font-semibold">
                รหัสกะ
                <input
                  type="text"
                  value={editingShift.code}
                  onChange={(e) => setEditingShift({ ...editingShift, code: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold col-span-2">
                ชื่อกะปฏิบัติงาน
                <input
                  type="text"
                  value={editingShift.nameTh}
                  onChange={(e) => setEditingShift({ ...editingShift, nameTh: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="font-semibold">
                เข้างาน
                <input
                  type="time"
                  value={editingShift.startTime}
                  onChange={(e) => setEditingShift({ ...editingShift, startTime: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5"
                />
              </label>
              <label className="font-semibold">
                เลิกงาน
                <input
                  type="time"
                  value={editingShift.endTime}
                  onChange={(e) => setEditingShift({ ...editingShift, endTime: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5"
                />
              </label>
              <label className="font-semibold">
                สายได้ (นาที)
                <input
                  type="number"
                  min={0}
                  value={editingShift.lateGraceMinutes}
                  onChange={(e) => setEditingShift({ ...editingShift, lateGraceMinutes: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                />
              </label>
              <label className="font-semibold">
                ค่ากะ (บาท/วัน)
                <input
                  type="number"
                  min={0}
                  value={editingShift.shiftAllowancePerDay}
                  onChange={(e) => setEditingShift({ ...editingShift, shiftAllowancePerDay: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-1.5 font-mono"
                />
              </label>
            </div>
            <div>
              <div className="font-semibold mb-1.5">วันทำงานประจำกะ</div>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_LABELS.map((d) => {
                  const active = editingShift.workDays.includes(d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() =>
                        setEditingShift({
                          ...editingShift,
                          workDays: active
                            ? editingShift.workDays.filter((w) => w !== d.id)
                            : [...editingShift.workDays, d.id],
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg border text-xs font-bold cursor-pointer ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] text-[var(--color-primary-text)]'
                          : 'border-[var(--color-border)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </BaseModal>

      {/* 4. New OT Request Modal */}
      <BaseModal
        isOpen={showOtModal}
        onClose={() => setShowOtModal(false)}
        title="ยื่นคำขอทำงานล่วงเวลา (OT)"
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowOtModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="button" onClick={handleSubmitOtRequest} className="btn-action-primary px-4 py-2 text-xs">
              บันทึกคำขอ OT
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          {!isEssOnly && (
            <label className="block font-semibold">
              บุคลากร
              <select
                value={otPersonKey}
                onChange={(e) => setOtPersonKey(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              >
                {visibleProfiles.map((p) => (
                  <option key={`${p.personType}:${p.personId}`} value={`${p.personType}:${p.personId}`}>
                    {p.fullName} ({p.positionTitle})
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="grid grid-cols-3 gap-3">
            <label className="font-semibold">
              วันที่ทำ OT
              <input
                type="date"
                value={otDate}
                onChange={(e) => setOtDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-2"
              />
            </label>
            <label className="font-semibold">
              เวลาเริ่ม
              <input
                type="time"
                value={otStart}
                onChange={(e) => setOtStart(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-2"
              />
            </label>
            <label className="font-semibold">
              เวลาสิ้นสุด
              <input
                type="time"
                value={otEnd}
                onChange={(e) => setOtEnd(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-2.5 py-2"
              />
            </label>
          </div>
          <label className="block font-semibold">
            ประเภทอัตราคูณ OT
            <select
              value={otType}
              onChange={(e) => setOtType(e.target.value as OtRateType)}
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
            >
              {(Object.keys(OT_RATE_META) as OtRateType[]).map((key) => (
                <option key={key} value={key}>
                  {OT_RATE_META[key].labelTh}
                </option>
              ))}
            </select>
          </label>
          <label className="block font-semibold">
            รายละเอียดงาน / เหตุผล
            <input
              type="text"
              value={otReason}
              onChange={(e) => setOtReason(e.target.value)}
              placeholder="เช่น ปิดงบประจำเดือน / จัดงานนิทรรศการ / แก้ไขระบบเร่งด่วน"
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
            />
          </label>
        </div>
      </BaseModal>

      {/* 5. New Welfare Claim Modal */}
      <BaseModal
        isOpen={showClaimModal}
        onClose={() => setShowClaimModal(false)}
        title="ยื่นขอเบิกสวัสดิการองค์กร"
        maxWidthClass="max-w-lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowClaimModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="button" onClick={handleSubmitWelfareClaim} className="btn-action-primary px-4 py-2 text-xs">
              ส่งคำขอเบิกสวัสดิการ
            </button>
          </div>
        }
      >
        <div className="space-y-3 text-xs">
          {!isEssOnly && (
            <label className="block font-semibold">
              ผู้ขอเบิกสวัสดิการ
              <select
                value={claimPersonKey}
                onChange={(e) => setClaimPersonKey(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              >
                {visibleProfiles.map((p) => (
                  <option key={`${p.personType}:${p.personId}`} value={`${p.personType}:${p.personId}`}>
                    {p.fullName} ({p.positionTitle})
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold">
              หมวดหมู่สวัสดิการ
              <select
                value={claimCategory}
                onChange={(e) => setClaimCategory(e.target.value as WelfareCategory)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              >
                {(Object.keys(WELFARE_CATEGORY_META) as WelfareCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {WELFARE_CATEGORY_META[cat].labelTh}
                  </option>
                ))}
              </select>
            </label>
            <label className="font-semibold">
              วันที่ใบเสร็จ
              <input
                type="date"
                value={claimDate}
                onChange={(e) => setClaimDate(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="font-semibold">
              จำนวนเงินที่เบิก (บาท)
              <input
                type="number"
                min={0}
                value={claimAmount}
                onChange={(e) => setClaimAmount(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono font-bold"
              />
            </label>
            <label className="font-semibold">
              เลขที่ใบเสร็จ / เอกสารอ้างอิง
              <input
                type="text"
                value={claimReceipt}
                onChange={(e) => setClaimReceipt(e.target.value)}
                placeholder="เช่น INV-2569-019"
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              />
            </label>
          </div>
          <label className="block font-semibold">
            รายละเอียดเพิ่มเติม
            <input
              type="text"
              value={claimTitle}
              onChange={(e) => setClaimTitle(e.target.value)}
              placeholder="เช่น ค่ารักษา OPD โรงพยาบาล / ค่าอบรมหลักสูตร..."
              className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
            />
          </label>
          <label className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={claimIncludePayroll}
              onChange={(e) => setClaimIncludePayroll(e.target.checked)}
            />
            <span>จ่ายคืนพร้อมสลิปเงินเดือนงวด {claimDate.slice(0, 7)}</span>
          </label>
        </div>
      </BaseModal>

      {/* 6. KPI Evaluation & Merit/Bonus Modal */}
      <BaseModal
        isOpen={Boolean(evalTargetProfile)}
        onClose={() => setEvalTargetProfile(null)}
        title={`ประเมินผลงาน ปรับเงินเดือน & คำนวณโบนัส: ${evalTargetProfile?.fullName || ''}`}
        subtitle={`ฐานเงินเดือนปัจจุบัน ${formatThb(evalTargetProfile?.baseSalary || 0)} · รอบ ${workspace.meritPolicy.cycleLabel}`}
        maxWidthClass="max-w-2xl"
        footer={
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={() => setEvalTargetProfile(null)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button type="button" onClick={() => handleSaveEvaluation(false)} className="btn-tool-neutral px-4 py-2 text-xs border-indigo-300 text-indigo-700 dark:text-indigo-300">
              บันทึกผลประเมินและโบนัส
            </button>
            {canAdminManage && (
              <button type="button" onClick={() => handleSaveEvaluation(true)} className="btn-action-primary px-4 py-2 text-xs">
                บันทึกและปรับฐานเงินเดือนจริงทันที
              </button>
            )}
          </div>
        }
      >
        {evalTargetProfile && previewEvaluationResult && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  const metrics = calculateAttendanceDisciplineMetrics({
                    personId: evalTargetProfile.personId,
                    personType: evalTargetProfile.personType,
                    fullName: evalTargetProfile.fullName,
                    quotas: evalTargetProfile.annualLeaveQuotas,
                    attendance,
                    leaveRequests,
                  });
                  setEvalDiscipline(metrics.disciplineScore);
                  emitAppToast({
                    tone: 'info',
                    message: `คำนวณคะแนนวินัยจากประวัติลงเวลาได้ ${metrics.disciplineScore}/100 (สาย ${metrics.lateCount} ครั้ง, ขาด ${metrics.absentDaysCount} วัน)`,
                  });
                }}
                className="btn-tool-neutral px-3 py-1.5 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                <span>ดึงคะแนนวินัย/ตรงเวลาจากระบบลงเวลา</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="font-semibold">
                KPI ผลงาน ({workspace.meritPolicy.weights.kpi}%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={evalKpi}
                  onChange={(e) => setEvalKpi(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono font-bold"
                />
              </label>
              <label className="font-semibold">
                วินัย &amp; เวลา ({workspace.meritPolicy.weights.discipline}%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={evalDiscipline}
                  onChange={(e) => setEvalDiscipline(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono font-bold"
                />
              </label>
              <label className="font-semibold">
                สมรรถนะงาน ({workspace.meritPolicy.weights.competency}%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={evalCompetency}
                  onChange={(e) => setEvalCompetency(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono font-bold"
                />
              </label>
              <label className="font-semibold">
                ร่วมมือ/ทีม ({workspace.meritPolicy.weights.teamwork}%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={evalTeamwork}
                  onChange={(e) => setEvalTeamwork(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono font-bold"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="font-semibold">
                อายุงานในปีนี้ (เดือน Prorate)
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={evalProration}
                  onChange={(e) => setEvalProration(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                ปรับเงินเดือน % (ว่าง=ตามเกรด)
                <input
                  type="number"
                  step={0.5}
                  min={0}
                  placeholder={String(previewEvaluationResult.recommendedRaisePercent)}
                  value={evalOverrideRaise}
                  onChange={(e) => setEvalOverrideRaise(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                โบนัส (เดือน) (ว่าง=ตามเกรด)
                <input
                  type="number"
                  step={0.25}
                  min={0}
                  placeholder={String(previewEvaluationResult.recommendedBonusMonths)}
                  value={evalOverrideBonus}
                  onChange={(e) => setEvalOverrideBonus(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
                />
              </label>
              <label className="font-semibold">
                จ่ายโบนัสเข้าสลิปงวด
                <input
                  type="month"
                  value={evalBonusMonth}
                  onChange={(e) => setEvalBonusMonth(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
                />
              </label>
            </div>

            <div className="rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <div className="text-[11px] text-[var(--color-text-muted)]">คะแนนสุทธิ</div>
                <div className="text-lg font-extrabold text-[var(--color-text-title)]">
                  {previewEvaluationResult.totalScore} · เกรด {previewEvaluationResult.grade}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--color-text-muted)]">เงินเดือนใหม่ (+{previewEvaluationResult.approvedRaisePercent}%)</div>
                <div className="text-lg font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                  {formatThb(previewEvaluationResult.calculatedNewSalary)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--color-text-muted)]">ยอดเงินเพิ่ม/เดือน</div>
                <div className="text-lg font-extrabold font-mono text-[var(--color-text-title)]">
                  +{formatThb(previewEvaluationResult.raiseAmount)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--color-text-muted)]">เงินโบนัส ({previewEvaluationResult.approvedBonusMonths} เดือน)</div>
                <div className="text-lg font-extrabold font-mono text-amber-600 dark:text-amber-400">
                  {formatThb(previewEvaluationResult.calculatedBonusAmount)}
                </div>
              </div>
            </div>

            <label className="block font-semibold">
              ความเห็นหัวหน้างาน / HR
              <input
                type="text"
                value={evalRemarks}
                onChange={(e) => setEvalRemarks(e.target.value)}
                placeholder="สรุปจุดเด่น ผลงานสำคัญ หรือเป้าหมายรอบถัดไป"
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              />
            </label>
          </div>
        )}
      </BaseModal>

      {/* 7. Merit Policy Matrix Modal */}
      <BaseModal
        isOpen={showPolicyModal}
        onClose={() => setShowPolicyModal(false)}
        title="ตั้งค่าเกณฑ์คะแนนปรับเงินเดือน & โบนัสประจำปี"
        maxWidthClass="max-w-2xl"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowPolicyModal(false)} className="btn-tool-neutral px-4 py-2 text-xs">
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => {
                const next = saveMeritPolicy(workspace, {
                  ...draftPolicy,
                  updatedAt: new Date().toISOString(),
                });
                setWorkspace(next);
                setShowPolicyModal(false);
                emitAppToast({ tone: 'success', message: 'บันทึกนโยบายปรับเงินเดือนและโบนัสแล้ว' });
              }}
              className="btn-action-primary px-4 py-2 text-xs"
            >
              บันทึกนโยบาย
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-3 gap-3">
            <label className="font-semibold">
              รอบประเมิน
              <input
                type="text"
                value={draftPolicy.cycleLabel}
                onChange={(e) => setDraftPolicy({ ...draftPolicy, cycleLabel: e.target.value })}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2"
              />
            </label>
            <label className="font-semibold">
              งบปรับเงินเดือนรวม/ปี (บาท)
              <input
                type="number"
                value={draftPolicy.totalRaiseBudget}
                onChange={(e) => setDraftPolicy({ ...draftPolicy, totalRaiseBudget: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
              />
            </label>
            <label className="font-semibold">
              งบโบนัสรวม (บาท)
              <input
                type="number"
                value={draftPolicy.totalBonusBudget}
                onChange={(e) => setDraftPolicy({ ...draftPolicy, totalBonusBudget: Number(e.target.value) })}
                className="mt-1 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-2 font-mono"
              />
            </label>
          </div>

          <div className="space-y-2">
            <div className="font-bold">ตารางเกรดปรับเงินเดือน (%) &amp; โบนัส (เดือน)</div>
            {draftPolicy.gradeMatrix.map((band, idx) => (
              <div key={band.grade} className="grid grid-cols-4 gap-2 items-center bg-[var(--color-card-subtle)] p-2 rounded-lg">
                <div className="font-bold">เกรด {band.grade}</div>
                <label className="flex items-center gap-1">
                  <span>ขั้นต่ำ</span>
                  <input
                    type="number"
                    value={band.minScore}
                    onChange={(e) => {
                      const nextM = [...draftPolicy.gradeMatrix];
                      nextM[idx] = { ...band, minScore: Number(e.target.value) };
                      setDraftPolicy({ ...draftPolicy, gradeMatrix: nextM });
                    }}
                    className="w-16 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1 font-mono"
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>ขึ้น %</span>
                  <input
                    type="number"
                    step={0.5}
                    value={band.raisePercentDefault}
                    onChange={(e) => {
                      const nextM = [...draftPolicy.gradeMatrix];
                      nextM[idx] = { ...band, raisePercentDefault: Number(e.target.value) };
                      setDraftPolicy({ ...draftPolicy, gradeMatrix: nextM });
                    }}
                    className="w-16 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1 font-mono"
                  />
                </label>
                <label className="flex items-center gap-1">
                  <span>โบนัส(ด.)</span>
                  <input
                    type="number"
                    step={0.25}
                    value={band.bonusMonthsDefault}
                    onChange={(e) => {
                      const nextM = [...draftPolicy.gradeMatrix];
                      nextM[idx] = { ...band, bonusMonthsDefault: Number(e.target.value) };
                      setDraftPolicy({ ...draftPolicy, gradeMatrix: nextM });
                    }}
                    className="w-16 rounded border border-[var(--color-border)] bg-[var(--color-card)] px-2 py-1 font-mono"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>
      </BaseModal>

      {/* 8. Printable HR Document Preview Modal */}
      {docPreviewTarget && (
        <HrDocumentPreviewModal
          isOpen={Boolean(docPreviewTarget)}
          onClose={() => setDocPreviewTarget(null)}
          docKind={docPreviewTarget.kind}
          school={school}
          profile={docPreviewTarget.profile}
          payrollLine={activePayrollLines.find(
            (l) =>
              l.personId === docPreviewTarget.profile.personId &&
              l.personType === docPreviewTarget.profile.personType
          )}
          monthKey={monthKey}
          evaluation={workspace.evaluations.find(
            (e) =>
              e.personId === docPreviewTarget.profile.personId &&
              e.personType === docPreviewTarget.profile.personType &&
              e.cycleLabel === workspace.meritPolicy.cycleLabel
          )}
          leaveBalance={calculateComprehensiveLeaveBalance({
            personId: docPreviewTarget.profile.personId,
            personType: docPreviewTarget.profile.personType,
            fullName: docPreviewTarget.profile.fullName,
            quotas: docPreviewTarget.profile.annualLeaveQuotas,
            leaveRequests,
            yearPrefix: monthKey.slice(0, 4),
          })}
          welfareUsedYtd={getWelfareUsedYtd(
            docPreviewTarget.profile.personId,
            docPreviewTarget.profile.personType
          )}
          lang={lang}
        />
      )}
    </div>
  );
};
