import type {
  EmployeeCompensationProfile,
  HrPersonType,
  HrWorkspaceState,
  MeritBonusPolicyConfig,
  OrganizationType,
  OvertimeRequest,
  PayrollRunRecord,
  PerformanceEvaluationRecord,
  PositionPayBand,
  SalaryAdjustmentLog,
  ShiftAssignment,
  Student,
  Teacher,
  WelfareClaim,
  WorkShiftTemplate,
} from '../types';
import {
  buildDefaultMeritPolicy,
  buildDefaultPositionBands,
  buildDefaultShiftTemplates,
} from './hrPayrollEngine';
import { getDefaultStaffPositionsForOrgType } from './schoolSettings';
import { DEFAULT_TEACHER_LEAVE_QUOTAS } from './schoolHrAndOpsStore';

const HR_WORKSPACE_PREFIX = 'baanpakkru_hr_payroll_v1_';

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export interface OrgPersonRef {
  personId: string;
  personType: HrPersonType;
  personCode: string;
  fullName: string;
  department: string;
  positionTitle: string;
  employmentType: EmployeeCompensationProfile['employmentType'];
  startWorkingDate?: string;
  annualLeaveQuotas?: Teacher['annualLeaveQuotas'];
}

/**
 * Collects real personnel from the organization roster:
 * - Always includes all Teachers (staff/managers/instructors/officers)
 * - In non-school organizations (`company`, `government`), also includes active Students
 *   because in OrgVerse those records represent Employees / Civil Servants.
 */
export function collectOrganizationPersonnel(params: {
  orgType: OrganizationType;
  teachers: Teacher[];
  students: Student[];
}): OrgPersonRef[] {
  const list: OrgPersonRef[] = params.teachers.map((t) => ({
    personId: t.id,
    personType: 'teacher',
    personCode: t.teacherIdNumber || t.id,
    fullName: t.fullNameTh || t.fullNameEn || t.email,
    department: t.department || 'ทั่วไป',
    positionTitle:
      t.positionTitle ||
      t.academicStanding ||
      (params.orgType === 'company' ? 'หัวหน้างาน / HR' : 'เจ้าหน้าที่ / ครู'),
    employmentType: t.employmentType || (params.orgType === 'company' ? 'school_employee' : 'civil_servant'),
    startWorkingDate: t.startWorkingDate,
    annualLeaveQuotas: t.annualLeaveQuotas,
  }));

  if (params.orgType === 'company' || params.orgType === 'government') {
    for (const s of params.students) {
      if (s.status !== 'active' && s.status !== 'transferred_in') continue;
      list.push({
        personId: s.id,
        personType: 'student',
        personCode: s.studentIdNumber || s.id,
        fullName: `${s.firstNameTh} ${s.lastNameTh}`.trim() || `${s.firstNameEn} ${s.lastNameEn}`.trim(),
        department: [s.gradeLevel, s.room].filter(Boolean).join(' · ') || 'ปฏิบัติการ',
        positionTitle:
          s.academicTrack ||
          (params.orgType === 'company' ? 'พนักงานประจำ' : 'เจ้าหน้าที่ปฏิบัติการ'),
        employmentType: params.orgType === 'company' ? 'school_employee' : 'government_employee',
        startWorkingDate: s.enrolledDate,
      });
    }
  }

  return list;
}

function buildDefaultProfileForPerson(
  schoolId: string,
  person: OrgPersonRef,
  orgType: OrganizationType,
  positionBands: PositionPayBand[]
): EmployeeCompensationProfile {
  const matchedBand = positionBands.find(
    (b) => b.positionTitle.trim().toLowerCase() === person.positionTitle.trim().toLowerCase()
  );
  const isGov = orgType === 'government' || orgType === 'school';
  const defaultBase =
    matchedBand?.defaultBaseSalary ?? (person.personType === 'teacher' ? 24000 : 18500);
  const posAllowance = matchedBand?.positionAllowance ?? (person.personType === 'teacher' ? 1500 : 0);
  const isCivilServant = person.employmentType === 'civil_servant' && isGov;

  return {
    id: `comp-${person.personType}-${person.personId}`,
    schoolId,
    personId: person.personId,
    personType: person.personType,
    personCode: person.personCode,
    fullName: person.fullName,
    department: person.department,
    positionTitle: person.positionTitle,
    jobLevelCode: matchedBand?.jobLevelCode || (person.personType === 'teacher' ? 'M-1' : 'P-1'),
    employmentType: person.employmentType,
    startWorkingDate: person.startWorkingDate,
    wageType: 'monthly',
    baseSalary: defaultBase,
    positionAllowance: posAllowance,
    livingAllowance: orgType === 'company' ? 1000 : 0,
    transportAllowance: orgType === 'company' ? 1000 : 0,
    attendanceBonusEligible: orgType === 'company',
    attendanceBonusAmount: orgType === 'company' ? 1000 : 0,
    bankName: 'ธนาคารกรุงไทย (KTB)',
    bankAccountNo: '',
    ssoEnabled: !isCivilServant,
    ssoRatePercent: 5,
    ssoWageCap: 15000,
    employerSsoRatePercent: 5,
    pvdEnabled: true,
    pvdEmployeePercent: isCivilServant ? 3 : 5,
    pvdEmployerPercent: isCivilServant ? 3 : 5,
    groupInsurancePlan: orgType === 'company' ? 'แผนประกันกลุ่มสุขภาพ & อุบัติเหตุ (IPD/OPD)' : 'สิทธิสวัสดิการองค์กร',
    groupInsuranceEmployeeCost: 0,
    groupInsuranceEmployerCost: orgType === 'company' ? 450 : 0,
    cooperativeOrLoanDeduction: 0,
    otherFixedDeductionAmount: 0,
    annualWelfareLimit: orgType === 'company' ? 12000 : 8000,
    annualLeaveQuotas: {
      sickDays: person.annualLeaveQuotas?.sickDays ?? (orgType === 'company' ? 30 : DEFAULT_TEACHER_LEAVE_QUOTAS.sickDays),
      personalDays: person.annualLeaveQuotas?.personalDays ?? (orgType === 'company' ? 6 : DEFAULT_TEACHER_LEAVE_QUOTAS.personalDays),
      vacationDays: person.annualLeaveQuotas?.vacationDays ?? (orgType === 'company' ? 10 : 10),
      otherDays: person.annualLeaveQuotas?.otherDays ?? DEFAULT_TEACHER_LEAVE_QUOTAS.otherDays,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function loadOrInitHrWorkspace(params: {
  schoolId: string;
  orgType: OrganizationType;
  teachers: Teacher[];
  students: Student[];
  staffPositionOptions?: string[];
}): HrWorkspaceState {
  const key = `${HR_WORKSPACE_PREFIX}${params.schoolId}`;
  const stored = readStorage<Partial<HrWorkspaceState> | null>(key, null);

  const effectivePositions =
    params.staffPositionOptions && params.staffPositionOptions.length > 0
      ? params.staffPositionOptions
      : getDefaultStaffPositionsForOrgType(params.orgType);

  const positionBands: PositionPayBand[] =
    stored?.positionBands && stored.positionBands.length > 0
      ? stored.positionBands
      : buildDefaultPositionBands(params.schoolId, params.orgType, effectivePositions);

  const shiftTemplates: WorkShiftTemplate[] =
    stored?.shiftTemplates && stored.shiftTemplates.length > 0
      ? stored.shiftTemplates
      : buildDefaultShiftTemplates(params.schoolId, params.orgType);

  const meritPolicy: MeritBonusPolicyConfig =
    stored?.meritPolicy || buildDefaultMeritPolicy(params.schoolId);

  const personnel = collectOrganizationPersonnel({
    orgType: params.orgType,
    teachers: params.teachers,
    students: params.students,
  });

  const existingProfiles = stored?.compensationProfiles || [];
  const profileMap = new Map(
    existingProfiles.map((p) => [`${p.personType}:${p.personId}`, p])
  );

  // Sync roster additions smoothly without overwriting existing customized payroll numbers
  const syncedProfiles: EmployeeCompensationProfile[] = personnel.map((person) => {
    const existing = profileMap.get(`${person.personType}:${person.personId}`);
    if (existing) {
      return {
        ...existing,
        personCode: person.personCode || existing.personCode,
        fullName: person.fullName || existing.fullName,
        department: person.department || existing.department,
        positionTitle: person.positionTitle || existing.positionTitle,
        annualLeaveQuotas: {
          sickDays: person.annualLeaveQuotas?.sickDays ?? existing.annualLeaveQuotas.sickDays,
          personalDays: person.annualLeaveQuotas?.personalDays ?? existing.annualLeaveQuotas.personalDays,
          vacationDays:
            person.annualLeaveQuotas?.vacationDays ??
            existing.annualLeaveQuotas.vacationDays ??
            10,
          otherDays: person.annualLeaveQuotas?.otherDays ?? existing.annualLeaveQuotas.otherDays,
        },
      };
    }
    return buildDefaultProfileForPerson(params.schoolId, person, params.orgType, positionBands);
  });

  // Preserve any custom orphan profiles if staff list temporarily filtered
  for (const old of existingProfiles) {
    if (!syncedProfiles.some((p) => p.personId === old.personId && p.personType === old.personType)) {
      syncedProfiles.push(old);
    }
  }

  const nextState: HrWorkspaceState = {
    schoolId: params.schoolId,
    positionBands,
    shiftTemplates,
    shiftAssignments: stored?.shiftAssignments || [],
    compensationProfiles: syncedProfiles,
    overtimeRequests: stored?.overtimeRequests || [],
    welfareClaims: stored?.welfareClaims || [],
    meritPolicy,
    evaluations: stored?.evaluations || [],
    salaryAdjustmentLogs: stored?.salaryAdjustmentLogs || [],
    payrollRuns: stored?.payrollRuns || [],
  };

  if (!stored) {
    writeStorage(key, nextState);
  }
  return nextState;
}

export function saveHrWorkspace(state: HrWorkspaceState): void {
  writeStorage(`${HR_WORKSPACE_PREFIX}${state.schoolId}`, state);
}

export function upsertCompensationProfile(
  state: HrWorkspaceState,
  profile: EmployeeCompensationProfile
): HrWorkspaceState {
  const nextProfiles = [
    profile,
    ...state.compensationProfiles.filter(
      (p) => !(p.personId === profile.personId && p.personType === profile.personType)
    ),
  ];
  const next = { ...state, compensationProfiles: nextProfiles };
  saveHrWorkspace(next);
  return next;
}

export function upsertPositionBand(
  state: HrWorkspaceState,
  band: PositionPayBand
): HrWorkspaceState {
  const exists = state.positionBands.some((b) => b.id === band.id);
  const nextBands = exists
    ? state.positionBands.map((b) => (b.id === band.id ? band : b))
    : [...state.positionBands, band];
  const next = { ...state, positionBands: nextBands };
  saveHrWorkspace(next);
  return next;
}

export function deletePositionBand(state: HrWorkspaceState, bandId: string): HrWorkspaceState {
  const next = {
    ...state,
    positionBands: state.positionBands.filter((b) => b.id !== bandId),
  };
  saveHrWorkspace(next);
  return next;
}

export function upsertShiftTemplate(
  state: HrWorkspaceState,
  shift: WorkShiftTemplate
): HrWorkspaceState {
  const exists = state.shiftTemplates.some((s) => s.id === shift.id);
  const nextShifts = exists
    ? state.shiftTemplates.map((s) => (s.id === shift.id ? shift : s))
    : [...state.shiftTemplates, shift];
  const next = { ...state, shiftTemplates: nextShifts };
  saveHrWorkspace(next);
  return next;
}

export function upsertShiftAssignment(
  state: HrWorkspaceState,
  assignment: ShiftAssignment
): HrWorkspaceState {
  const nextAssignments = [
    assignment,
    ...state.shiftAssignments.filter(
      (a) => !(a.personId === assignment.personId && a.personType === assignment.personType)
    ),
  ];
  const next = { ...state, shiftAssignments: nextAssignments };
  saveHrWorkspace(next);
  return next;
}

export function upsertOvertimeRequest(
  state: HrWorkspaceState,
  ot: OvertimeRequest
): HrWorkspaceState {
  const exists = state.overtimeRequests.some((item) => item.id === ot.id);
  const nextList = exists
    ? state.overtimeRequests.map((item) => (item.id === ot.id ? ot : item))
    : [ot, ...state.overtimeRequests];
  const next = { ...state, overtimeRequests: nextList };
  saveHrWorkspace(next);
  return next;
}

export function upsertWelfareClaim(
  state: HrWorkspaceState,
  claim: WelfareClaim
): HrWorkspaceState {
  const exists = state.welfareClaims.some((item) => item.id === claim.id);
  const nextList = exists
    ? state.welfareClaims.map((item) => (item.id === claim.id ? claim : item))
    : [claim, ...state.welfareClaims];
  const next = { ...state, welfareClaims: nextList };
  saveHrWorkspace(next);
  return next;
}

export function saveMeritPolicy(
  state: HrWorkspaceState,
  meritPolicy: MeritBonusPolicyConfig
): HrWorkspaceState {
  const next = { ...state, meritPolicy };
  saveHrWorkspace(next);
  return next;
}

export function upsertPerformanceEvaluation(
  state: HrWorkspaceState,
  evaluation: PerformanceEvaluationRecord
): HrWorkspaceState {
  const exists = state.evaluations.some(
    (e) =>
      e.id === evaluation.id ||
      (e.personId === evaluation.personId &&
        e.personType === evaluation.personType &&
        e.cycleLabel === evaluation.cycleLabel)
  );
  const nextList = exists
    ? state.evaluations.map((e) =>
        e.id === evaluation.id ||
        (e.personId === evaluation.personId &&
          e.personType === evaluation.personType &&
          e.cycleLabel === evaluation.cycleLabel)
          ? evaluation
          : e
      )
    : [evaluation, ...state.evaluations];
  const next = { ...state, evaluations: nextList };
  saveHrWorkspace(next);
  return next;
}

export function applySalaryAdjustmentFromEvaluation(
  state: HrWorkspaceState,
  evaluation: PerformanceEvaluationRecord,
  approvedBy: string
): HrWorkspaceState {
  const now = new Date().toISOString();
  const today = now.slice(0, 10);

  const nextProfiles = state.compensationProfiles.map((p) => {
    if (p.personId === evaluation.personId && p.personType === evaluation.personType) {
      return {
        ...p,
        baseSalary: evaluation.calculatedNewSalary,
        updatedAt: now,
      };
    }
    return p;
  });

  const nextEvals = state.evaluations.map((e) =>
    e.id === evaluation.id
      ? {
          ...e,
          salaryApplied: true,
          salaryAppliedAt: now,
          updatedAt: now,
        }
      : e
  );

  const log: SalaryAdjustmentLog = {
    id: `sal-log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: state.schoolId,
    personId: evaluation.personId,
    personType: evaluation.personType,
    personName: evaluation.personName,
    cycleLabel: evaluation.cycleLabel,
    effectiveDate: today,
    previousSalary: evaluation.currentBaseSalary,
    newSalary: evaluation.calculatedNewSalary,
    raisePercent: evaluation.approvedRaisePercent,
    bonusAmount: evaluation.calculatedBonusAmount,
    grade: evaluation.grade,
    approvedBy,
    createdAt: now,
  };

  const next: HrWorkspaceState = {
    ...state,
    compensationProfiles: nextProfiles,
    evaluations: nextEvals,
    salaryAdjustmentLogs: [log, ...state.salaryAdjustmentLogs],
  };
  saveHrWorkspace(next);
  return next;
}

export function upsertPayrollRun(
  state: HrWorkspaceState,
  run: PayrollRunRecord
): HrWorkspaceState {
  const exists = state.payrollRuns.some((r) => r.monthKey === run.monthKey);
  const nextRuns = exists
    ? state.payrollRuns.map((r) => (r.monthKey === run.monthKey ? run : r))
    : [run, ...state.payrollRuns].sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  const next = { ...state, payrollRuns: nextRuns };
  saveHrWorkspace(next);
  return next;
}
