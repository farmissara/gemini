import type {
  AttendanceRecord,
  EmployeeCompensationProfile,
  EvaluationWeights,
  GradeMeritBand,
  HrPersonType,
  LeaveRequest,
  MeritBonusPolicyConfig,
  OrganizationType,
  OtRateType,
  OvertimeRequest,
  PayrollLineItem,
  PayrollRunRecord,
  PerformanceEvaluationRecord,
  PerformanceGrade,
  PositionPayBand,
  WelfareCategory,
  WelfareClaim,
  WorkShiftTemplate,
} from '../types';

export const DEFAULT_EVALUATION_WEIGHTS: EvaluationWeights = {
  kpi: 50,
  discipline: 20,
  competency: 20,
  teamwork: 10,
};

export const DEFAULT_GRADE_MERIT_MATRIX: GradeMeritBand[] = [
  {
    grade: 'S',
    minScore: 90,
    labelTh: 'ดีเยี่ยม (Outstanding)',
    labelEn: 'Outstanding',
    raisePercentMin: 6,
    raisePercentDefault: 8,
    raisePercentMax: 12,
    bonusMonthsDefault: 3.0,
  },
  {
    grade: 'A',
    minScore: 80,
    labelTh: 'ดีมาก (Exceeds Expectations)',
    labelEn: 'Exceeds Expectations',
    raisePercentMin: 4,
    raisePercentDefault: 5.5,
    raisePercentMax: 7.5,
    bonusMonthsDefault: 2.0,
  },
  {
    grade: 'B',
    minScore: 70,
    labelTh: 'ตามเกณฑ์มาตรฐาน (Meets)',
    labelEn: 'Meets Expectations',
    raisePercentMin: 2,
    raisePercentDefault: 3.5,
    raisePercentMax: 5,
    bonusMonthsDefault: 1.5,
  },
  {
    grade: 'C',
    minScore: 60,
    labelTh: 'ควรพัฒนา (Developing)',
    labelEn: 'Needs Improvement',
    raisePercentMin: 0,
    raisePercentDefault: 1.5,
    raisePercentMax: 2.5,
    bonusMonthsDefault: 0.5,
  },
  {
    grade: 'D',
    minScore: 0,
    labelTh: 'ต่ำกว่าเกณฑ์ (Unsatisfactory)',
    labelEn: 'Unsatisfactory',
    raisePercentMin: 0,
    raisePercentDefault: 0,
    raisePercentMax: 0,
    bonusMonthsDefault: 0,
  },
];

export const OT_RATE_META: Record<
  OtRateType,
  { multiplier: number; labelTh: string; labelEn: string }
> = {
  workday_1_5x: {
    multiplier: 1.5,
    labelTh: 'OT วันทำงานปกติ (1.5x)',
    labelEn: 'Workday Overtime (1.5x)',
  },
  holiday_work_1x: {
    multiplier: 1.0,
    labelTh: 'ทำงานวันหยุด - พนักงานรายเดือน (1.0x)',
    labelEn: 'Holiday Work - Monthly (1.0x)',
  },
  holiday_daily_2x: {
    multiplier: 2.0,
    labelTh: 'ทำงานวันหยุด - ค่าจ้าง 2 เท่า (2.0x)',
    labelEn: 'Holiday Work (2.0x)',
  },
  holiday_ot_3x: {
    multiplier: 3.0,
    labelTh: 'OT นอกเวลาในวันหยุด (3.0x)',
    labelEn: 'Holiday Overtime (3.0x)',
  },
};

export const WELFARE_CATEGORY_META: Record<
  WelfareCategory,
  { labelTh: string; labelEn: string }
> = {
  medical: { labelTh: 'ค่ารักษาพยาบาล (OPD/IPD)', labelEn: 'Medical Expense' },
  dental: { labelTh: 'ค่าทำฟัน / ทันตกรรม', labelEn: 'Dental Care' },
  glasses: { labelTh: 'ค่าตัดแว่นสายตา', labelEn: 'Optical / Glasses' },
  travel: { labelTh: 'ค่าเดินทางปฏิบัติงาน / น้ำมัน', labelEn: 'Business Travel / Fuel' },
  training: { labelTh: 'ค่าอบรม / สัมมนา / สอบใบรับรอง', labelEn: 'Training & Certification' },
  child_edu: { labelTh: 'สวัสดิการการศึกษาบุตร', labelEn: 'Child Education Support' },
  wfh_equipment: { labelTh: 'อุปกรณ์ทำงาน / WFH', labelEn: 'Work / WFH Equipment' },
  other: { labelTh: 'สวัสดิการอื่นๆ', labelEn: 'Other Benefits' },
};

export function round2(value: number): number {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function getOtMultiplier(otRateType: OtRateType): number {
  return OT_RATE_META[otRateType]?.multiplier ?? 1.5;
}

export function computeHoursBetween(startTime: string, endTime: string): number {
  const parse = (hhmm: string): number | null => {
    const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || '').trim());
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (h < 0 || h > 23 || min < 0 || min > 59) return null;
    return h * 60 + min;
  };
  const s = parse(startTime);
  const e = parse(endTime);
  if (s === null || e === null) return 0;
  let diff = e - s;
  if (diff < 0) diff += 24 * 60;
  return round2(diff / 60);
}

export function calculateHourlyRate(
  profile: Pick<EmployeeCompensationProfile, 'wageType' | 'baseSalary' | 'dailyRate'>
): number {
  if (profile.wageType === 'daily') {
    const daily = profile.dailyRate && profile.dailyRate > 0 ? profile.dailyRate : profile.baseSalary / 30;
    return round2(Math.max(0, daily) / 8);
  }
  return round2(Math.max(0, profile.baseSalary) / 30 / 8);
}

export function calculateOvertimeAmount(
  profile: Pick<EmployeeCompensationProfile, 'wageType' | 'baseSalary' | 'dailyRate'>,
  hours: number,
  otRateType: OtRateType
): number {
  const safeHours = Math.max(0, Number(hours) || 0);
  const hourly = calculateHourlyRate(profile);
  const mult = getOtMultiplier(otRateType);
  return Math.round(hourly * safeHours * mult);
}

export function calculateThaiSso(params: {
  contributableWage: number;
  ssoEnabled: boolean;
  employeeRatePercent?: number;
  employerRatePercent?: number;
  wageCap?: number;
}): { employeeSso: number; employerSso: number; ssoBasis: number } {
  if (!params.ssoEnabled || params.contributableWage <= 0) {
    return { employeeSso: 0, employerSso: 0, ssoBasis: 0 };
  }
  const cap = Math.max(1650, Number(params.wageCap) || 15000);
  const basis = Math.min(cap, Math.max(1650, params.contributableWage));
  const empRate = Math.max(0, params.employeeRatePercent ?? 5);
  const erRate = Math.max(0, params.employerRatePercent ?? 5);
  return {
    ssoBasis: Math.round(basis),
    employeeSso: Math.round((basis * empRate) / 100),
    employerSso: Math.round((basis * erRate) / 100),
  };
}

export function calculateProvidentFund(params: {
  baseSalary: number;
  enabled: boolean;
  employeePercent?: number;
  employerPercent?: number;
}): { employeePvd: number; employerPvd: number } {
  if (!params.enabled || params.baseSalary <= 0) {
    return { employeePvd: 0, employerPvd: 0 };
  }
  const empPct = Math.min(15, Math.max(0, Number(params.employeePercent) || 0));
  const erPct = Math.min(15, Math.max(0, Number(params.employerPercent) || 0));
  return {
    employeePvd: Math.round((params.baseSalary * empPct) / 100),
    employerPvd: Math.round((params.baseSalary * erPct) / 100),
  };
}

export interface ThaiTaxBreakdown {
  annualGrossIncome: number;
  expenseDeduction: number;
  personalAllowance: number;
  ssoDeduction: number;
  pvdDeduction: number;
  insuranceDeduction: number;
  netTaxableIncome: number;
  annualTax: number;
  monthlyWithholdingTax: number;
}

export function calculateThaiPitBreakdown(params: {
  monthlyTaxableIncome: number;
  monthlySso: number;
  monthlyPvd: number;
  monthlyInsurancePremium?: number;
}): ThaiTaxBreakdown {
  const annualGrossIncome = Math.max(0, params.monthlyTaxableIncome * 12);
  const expenseDeduction = Math.min(100000, annualGrossIncome * 0.5);
  const personalAllowance = 60000;
  const ssoDeduction = Math.min(10500, Math.max(0, params.monthlySso * 12));
  const pvdDeduction = Math.min(500000, Math.max(0, params.monthlyPvd * 12));
  const insuranceDeduction = Math.min(
    25000,
    Math.max(0, (params.monthlyInsurancePremium || 0) * 12)
  );

  const netTaxableIncome = Math.max(
    0,
    annualGrossIncome -
      expenseDeduction -
      personalAllowance -
      ssoDeduction -
      pvdDeduction -
      insuranceDeduction
  );

  const brackets: Array<{ limit: number; rate: number }> = [
    { limit: 150000, rate: 0 },
    { limit: 300000, rate: 0.05 },
    { limit: 500000, rate: 0.1 },
    { limit: 750000, rate: 0.15 },
    { limit: 1000000, rate: 0.2 },
    { limit: 2000000, rate: 0.25 },
    { limit: 5000000, rate: 0.3 },
    { limit: Number.POSITIVE_INFINITY, rate: 0.35 },
  ];

  let annualTax = 0;
  let prev = 0;
  for (const b of brackets) {
    if (netTaxableIncome <= prev) break;
    const taxableInBand = Math.min(netTaxableIncome, b.limit) - prev;
    if (taxableInBand > 0) {
      annualTax += taxableInBand * b.rate;
    }
    prev = b.limit;
  }

  return {
    annualGrossIncome: Math.round(annualGrossIncome),
    expenseDeduction: Math.round(expenseDeduction),
    personalAllowance,
    ssoDeduction: Math.round(ssoDeduction),
    pvdDeduction: Math.round(pvdDeduction),
    insuranceDeduction: Math.round(insuranceDeduction),
    netTaxableIncome: Math.round(netTaxableIncome),
    annualTax: Math.round(annualTax),
    monthlyWithholdingTax: Math.round(annualTax / 12),
  };
}

function countOverlapDaysInMonth(startDate: string, endDate: string, monthKey?: string): number {
  const s = new Date(`${startDate.slice(0, 10)}T00:00:00`);
  const e = new Date(`${endDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;

  if (!monthKey || !/^\d{4}-\d{2}$/.test(monthKey)) {
    return Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  }

  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr) - 1;
  const monthStart = new Date(y, m, 1);
  const monthEnd = new Date(y, m + 1, 0);
  const clampedStart = s > monthStart ? s : monthStart;
  const clampedEnd = e < monthEnd ? e : monthEnd;
  if (clampedEnd < clampedStart) return 0;
  return Math.round((clampedEnd.getTime() - clampedStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}

export interface ComprehensiveLeaveBalance {
  sick: { quota: number; used: number; remaining: number };
  personal: { quota: number; used: number; remaining: number };
  vacation: { quota: number; used: number; remaining: number };
  other: { quota: number; used: number; remaining: number };
  totalQuotaDays: number;
  totalUsedDays: number;
  totalRemainingDays: number;
  unpaidExcessDays: number;
}

export function calculateComprehensiveLeaveBalance(params: {
  personId: string;
  personType: HrPersonType;
  fullName: string;
  quotas: { sickDays: number; personalDays: number; vacationDays: number; otherDays: number };
  leaveRequests: LeaveRequest[];
  yearPrefix?: string;
}): ComprehensiveLeaveBalance {
  let sickUsed = 0;
  let personalUsed = 0;
  let vacationUsed = 0;
  let otherUsed = 0;

  for (const req of params.leaveRequests) {
    if (req.status !== 'approved') continue;
    if (params.yearPrefix && !req.startDate.startsWith(params.yearPrefix)) continue;
    const roleMatch = req.userRole === params.personType;
    const idMatch =
      req.userId === params.personId ||
      (Boolean(params.fullName) && req.userName === params.fullName);
    if (!roleMatch || !idMatch) continue;

    const days = countOverlapDaysInMonth(req.startDate, req.endDate);
    if (req.leaveType === 'sick') sickUsed += days;
    else if (req.leaveType === 'personal') personalUsed += days;
    else if (req.leaveType === 'vacation') vacationUsed += days;
    else otherUsed += days;
  }

  const sickQ = Math.max(0, params.quotas.sickDays);
  const personalQ = Math.max(0, params.quotas.personalDays);
  const vacationQ = Math.max(0, params.quotas.vacationDays);
  const otherQ = Math.max(0, params.quotas.otherDays);

  const unpaidExcessDays =
    Math.max(0, sickUsed - sickQ) +
    Math.max(0, personalUsed - personalQ) +
    Math.max(0, vacationUsed - vacationQ) +
    Math.max(0, otherUsed - otherQ);

  return {
    sick: { quota: sickQ, used: sickUsed, remaining: Math.max(0, sickQ - sickUsed) },
    personal: {
      quota: personalQ,
      used: personalUsed,
      remaining: Math.max(0, personalQ - personalUsed),
    },
    vacation: {
      quota: vacationQ,
      used: vacationUsed,
      remaining: Math.max(0, vacationQ - vacationUsed),
    },
    other: { quota: otherQ, used: otherUsed, remaining: Math.max(0, otherQ - otherUsed) },
    totalQuotaDays: sickQ + personalQ + vacationQ + otherQ,
    totalUsedDays: sickUsed + personalUsed + vacationUsed + otherUsed,
    totalRemainingDays:
      Math.max(0, sickQ - sickUsed) +
      Math.max(0, personalQ - personalUsed) +
      Math.max(0, vacationQ - vacationUsed) +
      Math.max(0, otherQ - otherUsed),
    unpaidExcessDays,
  };
}

export interface AttendanceDisciplineMetrics {
  workDaysCount: number;
  presentCount: number;
  lateCount: number;
  absentDaysCount: number;
  unpaidLeaveDays: number;
  disciplineScore: number;
  attendanceBonusQualified: boolean;
}

export function calculateAttendanceDisciplineMetrics(params: {
  personId: string;
  personType: HrPersonType;
  fullName: string;
  quotas: { sickDays: number; personalDays: number; vacationDays: number; otherDays: number };
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  monthKey?: string;
}): AttendanceDisciplineMetrics {
  const monthFilter = params.monthKey;
  const matching = params.attendance.filter((r) => {
    if (monthFilter && !r.date.startsWith(monthFilter)) return false;
    const isPerson =
      r.studentId === params.personId ||
      r.teacherId === params.personId ||
      (Boolean(params.fullName) && r.userName === params.fullName);
    if (!isPerson) return false;
    if (r.userType && r.userType !== params.personType) return false;
    return r.recordType !== 'check_out';
  });

  const presentDates = new Set<string>();
  let lateCount = 0;
  let absentDaysCount = 0;

  for (const rec of matching) {
    if (rec.status === 'present') {
      presentDates.add(rec.date);
    } else if (rec.status === 'late') {
      presentDates.add(rec.date);
      lateCount += 1;
    } else if (rec.status === 'absent') {
      absentDaysCount += 1;
    }
  }

  const leaveSummary = calculateComprehensiveLeaveBalance({
    personId: params.personId,
    personType: params.personType,
    fullName: params.fullName,
    quotas: params.quotas,
    leaveRequests: params.leaveRequests,
    yearPrefix: monthFilter ? monthFilter.slice(0, 4) : undefined,
  });

  const disciplineScore = Math.max(
    0,
    Math.min(100, 100 - lateCount * 3 - absentDaysCount * 8 - leaveSummary.unpaidExcessDays * 5)
  );

  return {
    workDaysCount: presentDates.size,
    presentCount: Math.max(0, presentDates.size - lateCount),
    lateCount,
    absentDaysCount,
    unpaidLeaveDays: leaveSummary.unpaidExcessDays,
    disciplineScore,
    attendanceBonusQualified:
      lateCount === 0 && absentDaysCount === 0 && leaveSummary.unpaidExcessDays === 0,
  };
}

export function computeProrationMonths(
  startWorkingDate?: string,
  referenceDate: Date = new Date()
): number {
  if (!startWorkingDate || !/^\d{4}-\d{2}-\d{2}/.test(startWorkingDate)) return 12;
  const start = new Date(`${startWorkingDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 12;
  const refYear = referenceDate.getFullYear();
  if (start.getFullYear() < refYear) return 12;
  if (start.getFullYear() > refYear) return 0;
  const months = 12 - start.getMonth();
  return Math.max(1, Math.min(12, months));
}

export function evaluatePerformanceAndBonus(params: {
  kpiScore: number;
  disciplineScore: number;
  competencyScore: number;
  teamworkScore: number;
  weights?: EvaluationWeights;
  gradeMatrix?: GradeMeritBand[];
  currentBaseSalary: number;
  prorationMonths?: number;
  overrideRaisePercent?: number;
  overrideBonusMonths?: number;
}): {
  totalScore: number;
  grade: PerformanceGrade;
  recommendedRaisePercent: number;
  approvedRaisePercent: number;
  recommendedBonusMonths: number;
  approvedBonusMonths: number;
  calculatedNewSalary: number;
  raiseAmount: number;
  calculatedBonusAmount: number;
} {
  const weights = params.weights || DEFAULT_EVALUATION_WEIGHTS;
  const totalWeight = Math.max(
    1,
    weights.kpi + weights.discipline + weights.competency + weights.teamwork
  );
  const clampScore = (v: number) => Math.max(0, Math.min(100, Number(v) || 0));

  const weighted =
    (clampScore(params.kpiScore) * weights.kpi +
      clampScore(params.disciplineScore) * weights.discipline +
      clampScore(params.competencyScore) * weights.competency +
      clampScore(params.teamworkScore) * weights.teamwork) /
    totalWeight;

  const totalScore = round2(weighted);
  const matrix = [...(params.gradeMatrix || DEFAULT_GRADE_MERIT_MATRIX)].sort(
    (a, b) => b.minScore - a.minScore
  );
  const matchedBand =
    matrix.find((band) => totalScore >= band.minScore) ||
    matrix[matrix.length - 1] ||
    DEFAULT_GRADE_MERIT_MATRIX[4];

  const prorationFactor = Math.max(0, Math.min(12, params.prorationMonths ?? 12)) / 12;
  const recommendedRaisePercent = round2(matchedBand.raisePercentDefault * prorationFactor);
  const approvedRaisePercent =
    params.overrideRaisePercent !== undefined
      ? round2(Math.max(0, params.overrideRaisePercent))
      : recommendedRaisePercent;

  const recommendedBonusMonths = round2(matchedBand.bonusMonthsDefault * prorationFactor);
  const approvedBonusMonths =
    params.overrideBonusMonths !== undefined
      ? round2(Math.max(0, params.overrideBonusMonths))
      : recommendedBonusMonths;

  const base = Math.max(0, Number(params.currentBaseSalary) || 0);
  const raiseAmount = Math.round((base * approvedRaisePercent) / 100);
  const calculatedNewSalary = base + raiseAmount;
  const calculatedBonusAmount = Math.round(base * approvedBonusMonths);

  return {
    totalScore,
    grade: matchedBand.grade,
    recommendedRaisePercent,
    approvedRaisePercent,
    recommendedBonusMonths,
    approvedBonusMonths,
    calculatedNewSalary,
    raiseAmount,
    calculatedBonusAmount,
  };
}

export function computePayrollLineForEmployee(params: {
  profile: EmployeeCompensationProfile;
  monthKey: string;
  shift?: WorkShiftTemplate;
  overtimeRequests: OvertimeRequest[];
  welfareClaims: WelfareClaim[];
  evaluations: PerformanceEvaluationRecord[];
  attendance: AttendanceRecord[];
  leaveRequests: LeaveRequest[];
  defaultWorkDaysWhenNoLog?: number;
}): PayrollLineItem {
  const { profile, monthKey, shift } = params;
  const metrics = calculateAttendanceDisciplineMetrics({
    personId: profile.personId,
    personType: profile.personType,
    fullName: profile.fullName,
    quotas: profile.annualLeaveQuotas,
    attendance: params.attendance,
    leaveRequests: params.leaveRequests,
    monthKey,
  });

  const effectiveWorkDays =
    metrics.workDaysCount > 0 ? metrics.workDaysCount : params.defaultWorkDaysWhenNoLog ?? 22;

  const baseSalaryPay =
    profile.wageType === 'daily'
      ? Math.round((profile.dailyRate || Math.round(profile.baseSalary / 30)) * effectiveWorkDays)
      : Math.round(profile.baseSalary);

  const shiftAllowancePay =
    shift && shift.shiftAllowancePerDay > 0
      ? Math.round(shift.shiftAllowancePerDay * effectiveWorkDays)
      : 0;

  const approvedOts = params.overtimeRequests.filter(
    (ot) =>
      ot.personId === profile.personId &&
      ot.personType === profile.personType &&
      ot.status === 'approved' &&
      ot.date.startsWith(monthKey)
  );
  const otHours = round2(approvedOts.reduce((sum, item) => sum + (Number(item.hours) || 0), 0));
  const overtimePay = Math.round(
    approvedOts.reduce(
      (sum, item) =>
        sum +
        (item.computedAmount > 0
          ? item.computedAmount
          : calculateOvertimeAmount(profile, item.hours, item.otRateType)),
      0
    )
  );

  const attendanceBonusPay =
    profile.attendanceBonusEligible && metrics.attendanceBonusQualified
      ? Math.round(profile.attendanceBonusAmount || 0)
      : 0;

  const welfareReimbursementPay = Math.round(
    params.welfareClaims
      .filter(
        (c) =>
          c.personId === profile.personId &&
          c.personType === profile.personType &&
          c.status === 'approved' &&
          c.includeInNextPayroll &&
          (!c.payrollMonthKey || c.payrollMonthKey === monthKey)
      )
      .reduce((sum, c) => sum + (Number(c.amount) || 0), 0)
  );

  const bonusPay = Math.round(
    params.evaluations
      .filter(
        (ev) =>
          ev.personId === profile.personId &&
          ev.personType === profile.personType &&
          ev.includeBonusInMonthKey === monthKey
      )
      .reduce((sum, ev) => sum + (Number(ev.calculatedBonusAmount) || 0), 0)
  );

  const positionAllowance = Math.round(profile.positionAllowance || 0);
  const livingAndTransportAllowance = Math.round(
    (profile.livingAllowance || 0) + (profile.transportAllowance || 0)
  );

  const dailyEquivalent =
    profile.wageType === 'daily'
      ? profile.dailyRate || Math.round(profile.baseSalary / 30)
      : profile.baseSalary / 30;
  const lateAndAbsenceDeduction = Math.round(
    metrics.absentDaysCount * dailyEquivalent +
      metrics.unpaidLeaveDays * dailyEquivalent +
      metrics.lateCount * (dailyEquivalent / 8)
  );

  const grossPay =
    baseSalaryPay +
    positionAllowance +
    livingAndTransportAllowance +
    shiftAllowancePay +
    overtimePay +
    attendanceBonusPay +
    welfareReimbursementPay +
    bonusPay;

  // SSO uses regular salary/monthly base wage before tax-exempt reimbursements
  const sso = calculateThaiSso({
    contributableWage: baseSalaryPay,
    ssoEnabled: profile.ssoEnabled,
    employeeRatePercent: profile.ssoRatePercent,
    employerRatePercent: profile.employerSsoRatePercent,
    wageCap: profile.ssoWageCap,
  });

  const pvd = calculateProvidentFund({
    baseSalary: baseSalaryPay,
    enabled: profile.pvdEnabled,
    employeePercent: profile.pvdEmployeePercent,
    employerPercent: profile.pvdEmployerPercent,
  });

  // Tax excludes non-taxable medical/travel welfare reimbursements
  const taxableMonthlyIncome = Math.max(0, grossPay - welfareReimbursementPay - lateAndAbsenceDeduction);
  const tax = calculateThaiPitBreakdown({
    monthlyTaxableIncome: taxableMonthlyIncome,
    monthlySso: sso.employeeSso,
    monthlyPvd: pvd.employeePvd,
    monthlyInsurancePremium: profile.groupInsuranceEmployeeCost,
  });

  const groupInsuranceEmployee = Math.round(profile.groupInsuranceEmployeeCost || 0);
  const groupInsuranceEmployer = Math.round(profile.groupInsuranceEmployerCost || 0);
  const loanAndOtherDeductions = Math.round(
    (profile.cooperativeOrLoanDeduction || 0) + (profile.otherFixedDeductionAmount || 0)
  );

  const totalDeductions =
    sso.employeeSso +
    pvd.employeePvd +
    tax.monthlyWithholdingTax +
    groupInsuranceEmployee +
    lateAndAbsenceDeduction +
    loanAndOtherDeductions;

  const netPay = Math.max(0, grossPay - totalDeductions);
  const totalEmployerCost = grossPay + sso.employerSso + pvd.employerPvd + groupInsuranceEmployer;

  return {
    personId: profile.personId,
    personType: profile.personType,
    personCode: profile.personCode,
    fullName: profile.fullName,
    positionTitle: profile.positionTitle,
    department: profile.department,
    employmentType: profile.employmentType,
    bankName: profile.bankName,
    bankAccountNo: profile.bankAccountNo,
    workDaysCount: effectiveWorkDays,
    lateCount: metrics.lateCount,
    absentDaysCount: metrics.absentDaysCount,
    unpaidLeaveDays: metrics.unpaidLeaveDays,
    otHours,
    shiftDaysCount: shift ? effectiveWorkDays : 0,
    baseSalaryPay,
    positionAllowance,
    livingAndTransportAllowance,
    shiftAllowancePay,
    overtimePay,
    attendanceBonusPay,
    welfareReimbursementPay,
    bonusPay,
    otherEarnings: 0,
    grossPay,
    ssoEmployee: sso.employeeSso,
    pvdEmployee: pvd.employeePvd,
    withholdingTax: tax.monthlyWithholdingTax,
    groupInsuranceEmployee,
    lateAndAbsenceDeduction,
    loanAndOtherDeductions,
    totalDeductions,
    netPay,
    ssoEmployer: sso.employerSso,
    pvdEmployer: pvd.employerPvd,
    groupInsuranceEmployer,
    totalEmployerCost,
  };
}

export interface PayrollRunTotals {
  headcount: number;
  totalBaseSalary: number;
  totalAllowancesAndBenefits: number;
  totalOvertimePay: number;
  totalBonusPay: number;
  totalGrossPay: number;
  totalSsoEmployee: number;
  totalSsoEmployer: number;
  totalPvdEmployee: number;
  totalPvdEmployer: number;
  totalTaxWithheld: number;
  totalInsuranceDeduction: number;
  totalOtherDeductions: number;
  totalDeductions: number;
  totalNetPay: number;
  totalEmployerCost: number;
}

export function summarizePayrollLines(lines: PayrollLineItem[]): PayrollRunTotals {
  return lines.reduce<PayrollRunTotals>(
    (acc, line) => ({
      headcount: acc.headcount + 1,
      totalBaseSalary: acc.totalBaseSalary + line.baseSalaryPay,
      totalAllowancesAndBenefits:
        acc.totalAllowancesAndBenefits +
        line.positionAllowance +
        line.livingAndTransportAllowance +
        line.shiftAllowancePay +
        line.attendanceBonusPay +
        line.welfareReimbursementPay +
        line.otherEarnings,
      totalOvertimePay: acc.totalOvertimePay + line.overtimePay,
      totalBonusPay: acc.totalBonusPay + line.bonusPay,
      totalGrossPay: acc.totalGrossPay + line.grossPay,
      totalSsoEmployee: acc.totalSsoEmployee + line.ssoEmployee,
      totalSsoEmployer: acc.totalSsoEmployer + line.ssoEmployer,
      totalPvdEmployee: acc.totalPvdEmployee + line.pvdEmployee,
      totalPvdEmployer: acc.totalPvdEmployer + line.pvdEmployer,
      totalTaxWithheld: acc.totalTaxWithheld + line.withholdingTax,
      totalInsuranceDeduction: acc.totalInsuranceDeduction + line.groupInsuranceEmployee,
      totalOtherDeductions:
        acc.totalOtherDeductions + line.lateAndAbsenceDeduction + line.loanAndOtherDeductions,
      totalDeductions: acc.totalDeductions + line.totalDeductions,
      totalNetPay: acc.totalNetPay + line.netPay,
      totalEmployerCost: acc.totalEmployerCost + line.totalEmployerCost,
    }),
    {
      headcount: 0,
      totalBaseSalary: 0,
      totalAllowancesAndBenefits: 0,
      totalOvertimePay: 0,
      totalBonusPay: 0,
      totalGrossPay: 0,
      totalSsoEmployee: 0,
      totalSsoEmployer: 0,
      totalPvdEmployee: 0,
      totalPvdEmployer: 0,
      totalTaxWithheld: 0,
      totalInsuranceDeduction: 0,
      totalOtherDeductions: 0,
      totalDeductions: 0,
      totalNetPay: 0,
      totalEmployerCost: 0,
    }
  );
}

export function buildDefaultMeritPolicy(
  schoolId: string,
  cycleLabel = `${new Date().getFullYear() + 543}`
): MeritBonusPolicyConfig {
  return {
    schoolId,
    cycleLabel,
    weights: { ...DEFAULT_EVALUATION_WEIGHTS },
    gradeMatrix: DEFAULT_GRADE_MERIT_MATRIX.map((b) => ({ ...b })),
    totalRaiseBudget: 250000,
    totalBonusBudget: 1200000,
    updatedAt: new Date().toISOString(),
  };
}

export function buildDefaultPositionBands(
  schoolId: string,
  orgType: OrganizationType,
  positionTitles: string[]
): PositionPayBand[] {
  const now = new Date().toISOString();
  const isGov = orgType === 'government' || orgType === 'school';
  return positionTitles.map((title, idx) => {
    let jobLevelCode = `L${Math.min(6, Math.max(1, Math.ceil((idx + 1) / 2)))}`;
    let defaultBaseSalary = 18000;
    let positionAllowance = 0;
    let defaultBonusMonths = isGov ? 1.0 : 1.5;

    if (/ผู้อำนวยการ|ประธาน|CEO|MD|ปลัด/i.test(title) && !/รอง/.test(title)) {
      jobLevelCode = 'EX-1';
      defaultBaseSalary = 58000;
      positionAllowance = 10000;
      defaultBonusMonths = isGov ? 1.5 : 3.0;
    } else if (/รองผู้อำนวยการ|รองประธาน|รองปลัด|Director|VP/i.test(title)) {
      jobLevelCode = 'EX-2';
      defaultBaseSalary = 45000;
      positionAllowance = 6500;
      defaultBonusMonths = isGov ? 1.5 : 2.5;
    } else if (/ผู้จัดการ|หัวหน้า|Manager|Supervisor|Lead/i.test(title)) {
      jobLevelCode = 'M-1';
      defaultBaseSalary = 34000;
      positionAllowance = 3500;
      defaultBonusMonths = isGov ? 1.2 : 2.0;
    } else if (/ครู|วิทยากร|วิศวกร|นักวิชาการ|นักทรัพยากร|บัญชี|การเงิน|IT|Specialist/i.test(title)) {
      jobLevelCode = 'P-2';
      defaultBaseSalary = 24000;
      positionAllowance = 1500;
      defaultBonusMonths = isGov ? 1.0 : 1.5;
    } else if (/ธุรการ|เจ้าหน้าที่|พนักงานประจำ|ผู้ช่วย/i.test(title)) {
      jobLevelCode = 'P-1';
      defaultBaseSalary = 18500;
      positionAllowance = 500;
      defaultBonusMonths = isGov ? 1.0 : 1.2;
    } else {
      jobLevelCode = 'OP-1';
      defaultBaseSalary = 15500;
      positionAllowance = 0;
      defaultBonusMonths = isGov ? 0.5 : 1.0;
    }

    return {
      id: `band-${idx + 1}-${title.slice(0, 12)}`,
      schoolId,
      positionTitle: title,
      jobLevelCode,
      minSalary: Math.round(defaultBaseSalary * 0.8),
      maxSalary: Math.round(defaultBaseSalary * 1.45),
      defaultBaseSalary,
      positionAllowance,
      defaultBonusMonths,
      updatedAt: now,
    };
  });
}

export function buildDefaultShiftTemplates(
  schoolId: string,
  orgType: OrganizationType
): WorkShiftTemplate[] {
  const isCompany = orgType === 'company';
  return [
    {
      id: `${schoolId}-shift-day`,
      schoolId,
      code: 'SHIFT-DAY',
      nameTh: isCompany ? 'กะปกติ (Office Day)' : 'เวลาปฏิบัติงานปกติ',
      nameEn: 'Regular Day Shift',
      startTime: '08:30',
      endTime: '17:30',
      breakMinutes: 60,
      lateGraceMinutes: 15,
      shiftAllowancePerDay: 0,
      isNightShift: false,
      workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
      colorTone: 'blue',
    },
    {
      id: `${schoolId}-shift-morning`,
      schoolId,
      code: 'SHIFT-AM',
      nameTh: 'กะเช้า (Early Shift)',
      nameEn: 'Morning Shift',
      startTime: '06:30',
      endTime: '15:30',
      breakMinutes: 60,
      lateGraceMinutes: 10,
      shiftAllowancePerDay: 60,
      isNightShift: false,
      workDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      colorTone: 'emerald',
    },
    {
      id: `${schoolId}-shift-afternoon`,
      schoolId,
      code: 'SHIFT-PM',
      nameTh: 'กะบ่าย (Afternoon Shift)',
      nameEn: 'Afternoon Shift',
      startTime: '14:00',
      endTime: '23:00',
      breakMinutes: 60,
      lateGraceMinutes: 10,
      shiftAllowancePerDay: 120,
      isNightShift: false,
      workDays: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat'],
      colorTone: 'amber',
    },
    {
      id: `${schoolId}-shift-night`,
      schoolId,
      code: 'SHIFT-NIGHT',
      nameTh: 'กะดึก (Night Shift)',
      nameEn: 'Night Shift',
      startTime: '22:00',
      endTime: '07:00',
      breakMinutes: 60,
      lateGraceMinutes: 10,
      shiftAllowancePerDay: 220,
      isNightShift: true,
      workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
      colorTone: 'violet',
    },
  ];
}

function escapePayrollCsvCell(v: string | number): string {
  const raw = String(v ?? '');
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return formulaSafe.includes(',') || formulaSafe.includes('"') || formulaSafe.includes('\n')
    ? `"${formulaSafe.replace(/"/g, '""')}"`
    : formulaSafe;
}

export function buildPayrollRunSummaryCsv(run: PayrollRunRecord): string {
  const headers = [
    'รหัสพนักงาน',
    'ชื่อ-สกุล',
    'ตำแหน่ง',
    'แผนก/ฝ่าย',
    'วันทำงาน',
    'สาย(ครั้ง)',
    'ขาด(วัน)',
    'ชั่วโมง OT',
    'เงินเดือนฐาน',
    'ค่าตำแหน่ง',
    'ค่าครองชีพ/เดินทาง',
    'ค่ากะ',
    'ค่า OT',
    'เบี้ยขยัน',
    'เบิกสวัสดิการ',
    'โบนัส',
    'รายรับรวม (Gross)',
    'ประกันสังคม(พนักงาน)',
    'กองทุนสำรองเลี้ยงชีพ/กบข.(พนักงาน)',
    'ภาษีหัก ณ ที่จ่าย',
    'ประกันกลุ่ม(พนักงาน)',
    'หักสาย/ขาด/LWP',
    'หักสหกรณ์/กยศ./อื่นๆ',
    'รายหักรวม',
    'เงินได้สุทธิ (Net Pay)',
    'ประกันสังคม(นายจ้าง)',
    'กองทุนฯ(นายจ้างสมทบ)',
    'ต้นทุนนายจ้างรวม',
    'ธนาคาร',
    'เลขบัญชี',
  ];

  const rows = run.lines.map((l) => [
    l.personCode,
    l.fullName,
    l.positionTitle,
    l.department,
    l.workDaysCount,
    l.lateCount,
    l.absentDaysCount,
    l.otHours,
    l.baseSalaryPay,
    l.positionAllowance,
    l.livingAndTransportAllowance,
    l.shiftAllowancePay,
    l.overtimePay,
    l.attendanceBonusPay,
    l.welfareReimbursementPay,
    l.bonusPay,
    l.grossPay,
    l.ssoEmployee,
    l.pvdEmployee,
    l.withholdingTax,
    l.groupInsuranceEmployee,
    l.lateAndAbsenceDeduction,
    l.loanAndOtherDeductions,
    l.totalDeductions,
    l.netPay,
    l.ssoEmployer,
    l.pvdEmployer,
    l.totalEmployerCost,
    l.bankName,
    l.bankAccountNo,
  ]);

  return '\uFEFF' + [headers, ...rows].map((row) => row.map(escapePayrollCsvCell).join(',')).join('\n');
}

export function buildBankPayrollTransferCsv(run: PayrollRunRecord, orgCode?: string): string {
  const headers = [
    'รหัสพนักงาน',
    'ชื่อบัญชีผู้รับเงิน',
    'ธนาคาร',
    'เลขที่บัญชี',
    'ยอดโอนสุทธิ (THB)',
    'วันที่จ่ายเงิน',
    'หมายเลขอ้างอิงงวด',
  ];

  const refPrefix = (orgCode || run.schoolId || 'ORG').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12);
  const rows = run.lines
    .filter((line) => line.netPay > 0)
    .map((line, index) => [
      line.personCode,
      line.fullName,
      line.bankName || 'ยังไม่ระบุธนาคาร',
      line.bankAccountNo || '-',
      line.netPay.toFixed(2),
      run.payDate || `${run.monthKey}-28`,
      `${refPrefix}-${run.monthKey.replace('-', '')}-${String(index + 1).padStart(3, '0')}`,
    ]);

  return '\uFEFF' + [headers, ...rows].map((row) => row.map(escapePayrollCsvCell).join(',')).join('\n');
}

export function buildPnd1TaxFilingCsv(run: PayrollRunRecord): string {
  const headers = [
    'รหัสพนักงาน',
    'ชื่อ-สกุล',
    'ตำแหน่ง',
    'แผนก/ฝ่าย',
    'งวดเดือนภาษี',
    'เงินได้พึงประเมิน 40(1)',
    'หักกองทุนสำรองฯ/กบข.',
    'หักประกันสังคม',
    'ภาษีหัก ณ ที่จ่าย (ภ.ง.ด.1)',
    'ยอดสุทธิหลังหักภาษี',
  ];

  const rows = run.lines.map((line) => [
    line.personCode,
    line.fullName,
    line.positionTitle,
    line.department,
    run.monthKey,
    line.grossPay.toFixed(2),
    line.pvdEmployee.toFixed(2),
    line.ssoEmployee.toFixed(2),
    line.withholdingTax.toFixed(2),
    line.netPay.toFixed(2),
  ]);

  return '\uFEFF' + [headers, ...rows].map((row) => row.map(escapePayrollCsvCell).join(',')).join('\n');
}

export function buildSsoContributionCsv(run: PayrollRunRecord): string {
  const headers = [
    'รหัสพนักงาน',
    'ชื่อ-สกุล',
    'แผนก/ฝ่าย',
    'งวดเดือนสมทบ',
    'ค่าจ้างรวม (Gross)',
    'ฐานค่าจ้างคำนวณ สปส. (สูงสุด 15,000)',
    'เงินสมทบผู้ประกันตน',
    'เงินสมทบนายจ้าง',
    'รวมนำส่ง สปส.1-10',
  ];

  const rows = run.lines
    .filter((line) => line.ssoEmployee > 0 || line.ssoEmployer > 0)
    .map((line) => {
      const cappedWage = Math.min(15000, Math.max(1650, line.grossPay));
      const totalSso = line.ssoEmployee + line.ssoEmployer;
      return [
        line.personCode,
        line.fullName,
        line.department,
        run.monthKey,
        line.grossPay.toFixed(2),
        cappedWage.toFixed(2),
        line.ssoEmployee.toFixed(2),
        line.ssoEmployer.toFixed(2),
        totalSso.toFixed(2),
      ];
    });

  return '\uFEFF' + [headers, ...rows].map((row) => row.map(escapePayrollCsvCell).join(',')).join('\n');
}
