import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAttendanceDisciplineMetrics,
  calculateComprehensiveLeaveBalance,
  calculateHourlyRate,
  calculateOvertimeAmount,
  calculateProvidentFund,
  calculateThaiPitBreakdown,
  calculateThaiSso,
  computeHoursBetween,
  computePayrollLineForEmployee,
  computeProrationMonths,
  evaluatePerformanceAndBonus,
  summarizePayrollLines,
} from './hrPayrollEngine';
import type {
  AttendanceRecord,
  EmployeeCompensationProfile,
  LeaveRequest,
  OvertimeRequest,
  PerformanceEvaluationRecord,
  WelfareClaim,
  WorkShiftTemplate,
} from '../types';

const makeProfile = (
  overrides: Partial<EmployeeCompensationProfile> = {}
): EmployeeCompensationProfile => ({
  id: 'comp-1',
  schoolId: 'org-1',
  personId: 'emp-1',
  personType: 'teacher',
  personCode: 'EMP001',
  fullName: 'สมชาย ใจดี',
  positionTitle: 'วิศวกรซอฟต์แวร์',
  department: 'วิศวกรรม',
  employmentType: 'contract',
  wageType: 'monthly',
  baseSalary: 30000,
  positionAllowance: 2000,
  livingAllowance: 1500,
  transportAllowance: 1000,
  attendanceBonusEligible: true,
  attendanceBonusAmount: 1000,
  bankName: 'กสิกรไทย',
  bankAccountNo: '001-2-34567-8',
  ssoEnabled: true,
  ssoRatePercent: 5,
  employerSsoRatePercent: 5,
  ssoWageCap: 15000,
  pvdEnabled: true,
  pvdEmployeePercent: 5,
  pvdEmployerPercent: 5,
  groupInsuranceEmployeeCost: 200,
  groupInsuranceEmployerCost: 500,
  cooperativeOrLoanDeduction: 0,
  otherFixedDeductionAmount: 0,
  annualWelfareLimit: 15000,
  annualLeaveQuotas: {
    sickDays: 30,
    personalDays: 6,
    vacationDays: 10,
    otherDays: 15,
  },
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

test('computeHoursBetween handles regular and overnight shifts accurately', () => {
  assert.equal(computeHoursBetween('18:00', '20:30'), 2.5);
  assert.equal(computeHoursBetween('22:00', '07:00'), 9);
  assert.equal(computeHoursBetween('invalid', '17:00'), 0);
});

test('calculateHourlyRate and calculateOvertimeAmount apply Thai labor law multipliers correctly', () => {
  const monthlyProfile = makeProfile({ wageType: 'monthly', baseSalary: 24000 });
  // 24,000 / 30 / 8 = 100 THB/hr
  assert.equal(calculateHourlyRate(monthlyProfile), 100);
  assert.equal(calculateOvertimeAmount(monthlyProfile, 4, 'holiday_work_1x'), 400);
  assert.equal(calculateOvertimeAmount(monthlyProfile, 4, 'workday_1_5x'), 600);
  assert.equal(calculateOvertimeAmount(monthlyProfile, 4, 'holiday_daily_2x'), 800);
  assert.equal(calculateOvertimeAmount(monthlyProfile, 4, 'holiday_ot_3x'), 1200);

  const dailyProfile = makeProfile({ wageType: 'daily', dailyRate: 800, baseSalary: 24000 });
  assert.equal(calculateHourlyRate(dailyProfile), 100);
});

test('calculateThaiSso enforces wage ceiling (15,000 and 17,500) and disabled mode', () => {
  const sso15k = calculateThaiSso({
    contributableWage: 30000,
    ssoEnabled: true,
    employeeRatePercent: 5,
    employerRatePercent: 5,
    wageCap: 15000,
  });
  assert.equal(sso15k.ssoBasis, 15000);
  assert.equal(sso15k.employeeSso, 750);
  assert.equal(sso15k.employerSso, 750);

  const sso17500 = calculateThaiSso({
    contributableWage: 30000,
    ssoEnabled: true,
    employeeRatePercent: 5,
    employerRatePercent: 5,
    wageCap: 17500,
  });
  assert.equal(sso17500.ssoBasis, 17500);
  assert.equal(sso17500.employeeSso, 875);
  assert.equal(sso17500.employerSso, 875);

  const govExempt = calculateThaiSso({
    contributableWage: 30000,
    ssoEnabled: false,
  });
  assert.equal(govExempt.employeeSso, 0);
  assert.equal(govExempt.employerSso, 0);
});

test('calculateProvidentFund computes employee deduction and employer match', () => {
  const pvd = calculateProvidentFund({
    baseSalary: 40000,
    enabled: true,
    employeePercent: 5,
    employerPercent: 7,
  });
  assert.equal(pvd.employeePvd, 2000);
  assert.equal(pvd.employerPvd, 2800);
});

test('calculateThaiPitBreakdown handles tax-exempt threshold and progressive tax bands', () => {
  // 25,000/mo -> 300k/yr - 100k expense - 60k personal = 140k net taxable (<150k exempt)
  const exempt = calculateThaiPitBreakdown({
    monthlyTaxableIncome: 25000,
    monthlySso: 750,
    monthlyPvd: 0,
  });
  assert.equal(exempt.annualTax, 0);
  assert.equal(exempt.monthlyWithholdingTax, 0);

  // 80,000/mo -> 960k/yr - 100k - 60k - 9k (sso) - 48k (pvd 4k*12) = 743k net taxable
  // Tax: 0-150k (0) + 150k-300k (7,500) + 300k-500k (20,000) + 500k-743k (243k * 15% = 36,450) = 63,950
  const taxable = calculateThaiPitBreakdown({
    monthlyTaxableIncome: 80000,
    monthlySso: 750,
    monthlyPvd: 4000,
  });
  assert.equal(taxable.netTaxableIncome, 743000);
  assert.equal(taxable.annualTax, 63950);
  assert.equal(taxable.monthlyWithholdingTax, Math.round(63950 / 12));
});

test('calculateComprehensiveLeaveBalance tracks sick, personal, vacation, other and LWP excess', () => {
  const leaves: LeaveRequest[] = [
    {
      id: 'l1',
      schoolId: 'org-1',
      userId: 'emp-1',
      userName: 'สมชาย ใจดี',
      userRole: 'teacher',
      leaveType: 'vacation',
      reason: 'พักผ่อนประจำปี',
      startDate: '2026-04-10',
      endDate: '2026-04-12',
      status: 'approved',
      createdAt: '2026-04-01T00:00:00Z',
    },
    {
      id: 'l2',
      schoolId: 'org-1',
      userId: 'emp-1',
      userName: 'สมชาย ใจดี',
      userRole: 'teacher',
      leaveType: 'personal',
      reason: 'ติดธุระ',
      startDate: '2026-05-01',
      endDate: '2026-05-08',
      status: 'approved',
      createdAt: '2026-04-20T00:00:00Z',
    },
    {
      id: 'l3',
      schoolId: 'org-1',
      userId: 'emp-1',
      userName: 'สมชาย ใจดี',
      userRole: 'teacher',
      leaveType: 'sick',
      reason: 'ยังไม่ยืนยัน',
      startDate: '2026-06-01',
      endDate: '2026-06-02',
      status: 'pending',
      createdAt: '2026-06-01T00:00:00Z',
    },
  ];

  const balance = calculateComprehensiveLeaveBalance({
    personId: 'emp-1',
    personType: 'teacher',
    fullName: 'สมชาย ใจดี',
    quotas: { sickDays: 30, personalDays: 6, vacationDays: 10, otherDays: 15 },
    leaveRequests: leaves,
    yearPrefix: '2026',
  });

  assert.equal(balance.vacation.used, 3);
  assert.equal(balance.vacation.remaining, 7);
  assert.equal(balance.personal.used, 8);
  assert.equal(balance.personal.remaining, 0);
  assert.equal(balance.sick.used, 0);
  assert.equal(balance.unpaidExcessDays, 2);
});

test('calculateAttendanceDisciplineMetrics disqualifies attendance bonus on late/absent', () => {
  const attendance: AttendanceRecord[] = [
    { id: 'a1', studentId: 'emp-1', teacherId: 'emp-1', userType: 'teacher', date: '2026-05-04', time: '08:15:00', status: 'present', checkinMethod: 'qr_scanner' },
    { id: 'a2', studentId: 'emp-1', teacherId: 'emp-1', userType: 'teacher', date: '2026-05-05', time: '08:55:00', status: 'late', checkinMethod: 'qr_scanner' },
    { id: 'a3', studentId: 'emp-1', teacherId: 'emp-1', userType: 'teacher', date: '2026-05-06', time: '09:00:00', status: 'absent', checkinMethod: 'manual' },
  ];

  const metrics = calculateAttendanceDisciplineMetrics({
    personId: 'emp-1',
    personType: 'teacher',
    fullName: 'สมชาย ใจดี',
    quotas: { sickDays: 30, personalDays: 6, vacationDays: 10, otherDays: 15 },
    attendance,
    leaveRequests: [],
    monthKey: '2026-05',
  });

  assert.equal(metrics.workDaysCount, 2);
  assert.equal(metrics.presentCount, 1);
  assert.equal(metrics.lateCount, 1);
  assert.equal(metrics.absentDaysCount, 1);
  assert.equal(metrics.disciplineScore, 89); // 100 - 3 - 8
  assert.equal(metrics.attendanceBonusQualified, false);
});

test('evaluatePerformanceAndBonus calculates weighted score, grade, proration, raise, and bonus', () => {
  assert.equal(computeProrationMonths('2025-05-01', new Date('2026-12-01')), 12);
  assert.equal(computeProrationMonths('2026-07-01', new Date('2026-12-01')), 6);

  const result = evaluatePerformanceAndBonus({
    kpiScore: 95,
    disciplineScore: 90,
    competencyScore: 92,
    teamworkScore: 90,
    currentBaseSalary: 40000,
    prorationMonths: 12,
  });

  // 95*0.5 + 90*0.2 + 92*0.2 + 90*0.1 = 47.5 + 18 + 18.4 + 9 = 92.9 -> Grade S
  assert.equal(result.totalScore, 92.9);
  assert.equal(result.grade, 'S');
  assert.equal(result.recommendedRaisePercent, 8);
  assert.equal(result.raiseAmount, 3200);
  assert.equal(result.calculatedNewSalary, 43200);
  assert.equal(result.recommendedBonusMonths, 3);
  assert.equal(result.calculatedBonusAmount, 120000);

  const prorated = evaluatePerformanceAndBonus({
    kpiScore: 95,
    disciplineScore: 90,
    competencyScore: 92,
    teamworkScore: 90,
    currentBaseSalary: 40000,
    prorationMonths: 6,
  });
  assert.equal(prorated.recommendedRaisePercent, 4);
  assert.equal(prorated.recommendedBonusMonths, 1.5);
  assert.equal(prorated.calculatedBonusAmount, 60000);
});

test('computePayrollLineForEmployee and summarizePayrollLines aggregate pay, OT, welfare, funds, and net pay', () => {
  const profile = makeProfile();
  const shift: WorkShiftTemplate = {
    id: 'shift-pm',
    schoolId: 'org-1',
    code: 'SHIFT-PM',
    nameTh: 'กะบ่าย',
    nameEn: 'Afternoon Shift',
    startTime: '14:00',
    endTime: '23:00',
    breakMinutes: 60,
    lateGraceMinutes: 10,
    shiftAllowancePerDay: 100,
    isNightShift: false,
    workDays: ['mon', 'tue', 'wed', 'thu', 'fri'],
    colorTone: 'amber',
  };
  const overtimeRequests: OvertimeRequest[] = [
    {
      id: 'ot-1',
      schoolId: 'org-1',
      personId: 'emp-1',
      personType: 'teacher',
      personName: 'สมชาย ใจดี',
      department: 'วิศวกรรม',
      date: '2026-05-10',
      startTime: '18:00',
      endTime: '22:00',
      hours: 4,
      otRateType: 'workday_1_5x',
      multiplier: 1.5,
      computedAmount: 750,
      reason: 'เร่งปิดระบบ',
      status: 'approved',
      createdAt: '2026-05-10T10:00:00Z',
    },
  ];
  const welfareClaims: WelfareClaim[] = [
    {
      id: 'w-1',
      schoolId: 'org-1',
      personId: 'emp-1',
      personType: 'teacher',
      personName: 'สมชาย ใจดี',
      department: 'วิศวกรรม',
      category: 'dental',
      title: 'ขูดหินปูน',
      amount: 900,
      claimDate: '2026-05-11',
      includeInNextPayroll: true,
      payrollMonthKey: '2026-05',
      status: 'approved',
      createdAt: '2026-05-11T00:00:00Z',
    },
  ];
  const evaluations: PerformanceEvaluationRecord[] = [
    {
      id: 'ev-1',
      schoolId: 'org-1',
      personId: 'emp-1',
      personType: 'teacher',
      personName: 'สมชาย ใจดี',
      positionTitle: 'วิศวกรซอฟต์แวร์',
      department: 'วิศวกรรม',
      cycleLabel: '2569',
      kpiScore: 90,
      disciplineScore: 100,
      competencyScore: 90,
      teamworkScore: 90,
      totalScore: 92,
      grade: 'S',
      prorationMonths: 12,
      recommendedRaisePercent: 8,
      approvedRaisePercent: 8,
      recommendedBonusMonths: 2,
      approvedBonusMonths: 2,
      currentBaseSalary: 30000,
      calculatedNewSalary: 32400,
      calculatedBonusAmount: 60000,
      salaryApplied: false,
      includeBonusInMonthKey: '2026-05',
      evaluatorName: 'HR Director',
      updatedAt: '2026-05-01T00:00:00Z',
    },
  ];

  const line = computePayrollLineForEmployee({
    profile,
    monthKey: '2026-05',
    shift,
    overtimeRequests,
    welfareClaims,
    evaluations,
    attendance: [],
    leaveRequests: [],
    defaultWorkDaysWhenNoLog: 22,
  });

  // Base 30000 + Pos 2000 + Living/Transport 2500 + Shift (100*22=2200) + OT 750 + AttBonus 1000 + Welfare 900 + Bonus 60000
  assert.equal(line.baseSalaryPay, 30000);
  assert.equal(line.shiftAllowancePay, 2200);
  assert.equal(line.overtimePay, 750);
  assert.equal(line.attendanceBonusPay, 1000);
  assert.equal(line.welfareReimbursementPay, 900);
  assert.equal(line.bonusPay, 60000);
  assert.equal(line.grossPay, 99350);
  assert.equal(line.ssoEmployee, 750);
  assert.equal(line.pvdEmployee, 1500);
  assert.equal(line.groupInsuranceEmployee, 200);
  assert.equal(line.netPay, line.grossPay - line.totalDeductions);
  assert.equal(
    line.totalEmployerCost,
    line.grossPay + line.ssoEmployer + line.pvdEmployer + line.groupInsuranceEmployer
  );

  const summary = summarizePayrollLines([line]);
  assert.equal(summary.headcount, 1);
  assert.equal(summary.totalGrossPay, line.grossPay);
  assert.equal(summary.totalNetPay, line.netPay);
  assert.equal(summary.totalEmployerCost, line.totalEmployerCost);
});
