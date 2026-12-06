import assert from 'node:assert/strict';
import test from 'node:test';
import type { PayrollRunRecord } from '../types';
import {
  buildBankPayrollTransferCsv,
  buildPayrollRunSummaryCsv,
  buildPnd1TaxFilingCsv,
  buildSsoContributionCsv,
} from './hrPayrollEngine';

const sampleRun: PayrollRunRecord = {
  id: 'run-test-1',
  schoolId: 'school-1',
  monthKey: '2026-12',
  status: 'finalized',
  payDate: '2026-12-28',
  updatedAt: '2026-12-05T00:00:00.000Z',
  lines: [
    {
      personId: 'emp-1',
      personType: 'teacher',
      personCode: 'EMP001',
      fullName: '=HYPERLINK("bad") สมชาย',
      positionTitle: 'วิศวกรซอฟต์แวร์',
      department: 'เทคโนโลยี',
      employmentType: 'school_employee',
      workDaysCount: 22,
      lateCount: 0,
      absentDaysCount: 0,
      unpaidLeaveDays: 0,
      shiftDaysCount: 0,
      otHours: 4,
      baseSalaryPay: 35000,
      positionAllowance: 5000,
      livingAndTransportAllowance: 2000,
      shiftAllowancePay: 0,
      overtimePay: 1200,
      attendanceBonusPay: 1000,
      welfareReimbursementPay: 0,
      bonusPay: 0,
      otherEarnings: 0,
      grossPay: 44200,
      ssoEmployee: 750,
      pvdEmployee: 2210,
      withholdingTax: 1450,
      groupInsuranceEmployee: 300,
      lateAndAbsenceDeduction: 0,
      loanAndOtherDeductions: 0,
      totalDeductions: 4710,
      netPay: 39490,
      ssoEmployer: 750,
      pvdEmployer: 2210,
      groupInsuranceEmployer: 300,
      totalEmployerCost: 47160,
      bankName: 'ธนาคารกสิกรไทย',
      bankAccountNo: '012-3-45678-9',
    },
    {
      personId: 'emp-2',
      personType: 'student',
      personCode: 'EMP002',
      fullName: 'สุดารัตน์ มีสุข',
      positionTitle: 'ที่ปรึกษาภายนอก',
      department: 'ที่ปรึกษา',
      employmentType: 'contract',
      workDaysCount: 10,
      lateCount: 0,
      absentDaysCount: 0,
      unpaidLeaveDays: 0,
      shiftDaysCount: 0,
      otHours: 0,
      baseSalaryPay: 12000,
      positionAllowance: 0,
      livingAndTransportAllowance: 0,
      shiftAllowancePay: 0,
      overtimePay: 0,
      attendanceBonusPay: 0,
      welfareReimbursementPay: 0,
      bonusPay: 0,
      otherEarnings: 0,
      grossPay: 12000,
      ssoEmployee: 0,
      pvdEmployee: 0,
      withholdingTax: 360,
      groupInsuranceEmployee: 0,
      lateAndAbsenceDeduction: 0,
      loanAndOtherDeductions: 0,
      totalDeductions: 360,
      netPay: 11640,
      ssoEmployer: 0,
      pvdEmployer: 0,
      groupInsuranceEmployer: 0,
      totalEmployerCost: 12000,
      bankName: 'ธนาคารไทยพาณิชย์',
      bankAccountNo: '987-6-54321-0',
    },
  ],
};

test('statutory HR payroll exporters generate bank transfer, PND.1, and SSO 1-10 CSVs cleanly', () => {
  const summaryCsv = buildPayrollRunSummaryCsv(sampleRun);
  assert.ok(summaryCsv.startsWith('\uFEFF'));
  assert.ok(summaryCsv.includes("'=HYPERLINK"), 'Formula-like names must be neutralized');

  const bankCsv = buildBankPayrollTransferCsv(sampleRun, 'ORG01');
  assert.ok(bankCsv.includes('39490.00'));
  assert.ok(bankCsv.includes('ORG01-202612-001'));
  assert.ok(bankCsv.includes('ธนาคารไทยพาณิชย์'));

  const pnd1Csv = buildPnd1TaxFilingCsv(sampleRun);
  assert.ok(pnd1Csv.includes('1450.00'));
  assert.ok(pnd1Csv.includes('360.00'));

  const ssoCsv = buildSsoContributionCsv(sampleRun);
  assert.ok(ssoCsv.includes('15000.00'));
  assert.ok(ssoCsv.includes('1500.00'));
  assert.ok(!ssoCsv.includes('EMP002'), 'Exempt consultant with zero SSO should not appear in SSO 1-10 CSV');
});
