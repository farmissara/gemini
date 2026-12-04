import React, { useState } from 'react';
import { Award, Building2, FileText, Printer, ShieldCheck } from 'lucide-react';
import type {
  AppLanguage,
  EmployeeCompensationProfile,
  PayrollLineItem,
  PerformanceEvaluationRecord,
  School,
} from '../../types';
import type { ComprehensiveLeaveBalance } from '../../lib/hrPayrollEngine';
import { calculateThaiPitBreakdown } from '../../lib/hrPayrollEngine';
import { BaseModal } from '../common/BaseModal';

export type HrDocumentKind =
  | 'payslip'
  | 'employment_cert'
  | 'withholding_tax_50'
  | 'merit_bonus_letter'
  | 'welfare_leave_summary';

interface HrDocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  docKind: HrDocumentKind;
  school: School;
  profile: EmployeeCompensationProfile | null;
  payrollLine?: PayrollLineItem;
  monthKey: string;
  evaluation?: PerformanceEvaluationRecord;
  leaveBalance?: ComprehensiveLeaveBalance;
  welfareUsedYtd?: number;
  lang: AppLanguage;
}

const formatThb = (val: number) =>
  `฿${Math.round(Number(val) || 0).toLocaleString('th-TH')}`;

const formatMonthLabel = (monthKey: string, lang: AppLanguage) => {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!y || !m) return monthKey;
  const date = new Date(y, m - 1, 1);
  return date.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });
};

export const HrDocumentPreviewModal: React.FC<HrDocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  docKind,
  school,
  profile,
  payrollLine,
  monthKey,
  evaluation,
  leaveBalance,
  welfareUsedYtd = 0,
  lang,
}) => {
  const [certLang, setCertLang] = useState<'th' | 'en'>(lang);

  if (!profile) return null;

  const basePay = payrollLine?.baseSalaryPay ?? profile.baseSalary;
  const posAllowance = payrollLine?.positionAllowance ?? profile.positionAllowance;
  const livingTransport =
    payrollLine?.livingAndTransportAllowance ??
    (profile.livingAllowance + profile.transportAllowance);
  const shiftPay = payrollLine?.shiftAllowancePay ?? 0;
  const otPay = payrollLine?.overtimePay ?? 0;
  const attendanceBonus = payrollLine?.attendanceBonusPay ?? 0;
  const welfarePay = payrollLine?.welfareReimbursementPay ?? 0;
  const bonusPay = payrollLine?.bonusPay ?? 0;
  const grossPay =
    payrollLine?.grossPay ??
    basePay + posAllowance + livingTransport + shiftPay + otPay + attendanceBonus + welfarePay + bonusPay;

  const ssoEmp = payrollLine?.ssoEmployee ?? 0;
  const pvdEmp = payrollLine?.pvdEmployee ?? 0;
  const taxEmp = payrollLine?.withholdingTax ?? 0;
  const insEmp = payrollLine?.groupInsuranceEmployee ?? profile.groupInsuranceEmployeeCost;
  const lateAbsDed = payrollLine?.lateAndAbsenceDeduction ?? 0;
  const loanOtherDed =
    payrollLine?.loanAndOtherDeductions ??
    (profile.cooperativeOrLoanDeduction + profile.otherFixedDeductionAmount);
  const totalDed =
    payrollLine?.totalDeductions ?? ssoEmp + pvdEmp + taxEmp + insEmp + lateAbsDed + loanOtherDed;
  const netPay = payrollLine?.netPay ?? Math.max(0, grossPay - totalDed);

  const taxBreakdown = calculateThaiPitBreakdown({
    monthlyTaxableIncome: Math.max(0, grossPay - welfarePay),
    monthlySso: ssoEmp,
    monthlyPvd: pvdEmp,
    monthlyInsurancePremium: insEmp,
  });

  const docTitles: Record<HrDocumentKind, string> = {
    payslip: 'สลิปเงินเดือนประจำงวด (Official Payslip)',
    employment_cert: 'หนังสือรับรองเงินเดือนและการปฏิบัติงาน (Employment Certificate)',
    withholding_tax_50: 'สรุปหนังสือรับรองการหักภาษี ณ ที่จ่าย (ภ.ง.ด.1ก / 50 ทวิ)',
    merit_bonus_letter: 'หนังสือแจ้งผลประเมิน ปรับเงินเดือน และโบนัสประจำปี',
    welfare_leave_summary: 'สรุปสวัสดิการ กองทุน ประกัน และสิทธิวันลาประจำปี',
  };

  const todayDisplay = new Date().toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={docTitles[docKind]}
      subtitle={`${profile.fullName} (${profile.personCode}) · ${school.nameTh}`}
      icon={<FileText className="w-4 h-4 text-[var(--color-primary-text)]" />}
      maxWidthClass="max-w-3xl"
      headerActions={
        docKind === 'employment_cert' ? (
          <div className="seg-tab-group">
            <button
              type="button"
              data-active={certLang === 'th'}
              onClick={() => setCertLang('th')}
              className="seg-tab-btn"
            >
              ภาษาไทย
            </button>
            <button
              type="button"
              data-active={certLang === 'en'}
              onClick={() => setCertLang('en')}
              className="seg-tab-btn"
            >
              English
            </button>
          </div>
        ) : undefined
      }
      footer={
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-tool-neutral px-4 py-2 text-xs">
            ปิดหน้าต่าง
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-action-primary px-4 py-2 text-xs"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>พิมพ์ / บันทึก PDF</span>
          </button>
        </div>
      }
    >
      <div className="bg-white text-slate-900 rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5 print:border-0 print:shadow-none print:p-0">
        {/* Letterhead */}
        <div className="flex items-start justify-between gap-4 border-b-2 border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-slate-900">{school.nameTh}</h3>
              {school.nameEn && <div className="text-xs text-slate-600">{school.nameEn}</div>}
              <div className="text-[11px] text-slate-500 mt-0.5">
                {school.address || school.province} {school.phone ? `· โทร. ${school.phone}` : ''}
              </div>
            </div>
          </div>
          <div className="text-right text-xs">
            <div className="font-bold text-slate-800 uppercase tracking-wide">
              {docKind === 'payslip'
                ? 'PAYSLIP'
                : docKind === 'employment_cert'
                  ? 'CERTIFICATE'
                  : docKind === 'withholding_tax_50'
                    ? 'TAX 50 TAWI SUMMARY'
                    : docKind === 'merit_bonus_letter'
                      ? 'MERIT & BONUS'
                      : 'WELFARE & LEAVE'}
            </div>
            <div className="text-slate-500 mt-0.5">งวด/วันที่: {formatMonthLabel(monthKey, 'th')}</div>
            <div className="text-[11px] text-slate-400">รหัสองค์กร: {school.code}</div>
          </div>
        </div>

        {/* PAYSLIP */}
        {docKind === 'payslip' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-xl p-3.5">
              <div>
                <span className="text-slate-500">รหัส / ชื่อ-สกุล</span>
                <div className="font-bold text-slate-900 mt-0.5">
                  {profile.personCode} · {profile.fullName}
                </div>
              </div>
              <div>
                <span className="text-slate-500">ตำแหน่ง / แผนก</span>
                <div className="font-semibold text-slate-800 mt-0.5">
                  {profile.positionTitle} ({profile.department})
                </div>
              </div>
              <div>
                <span className="text-slate-500">บัญชีรับเงิน</span>
                <div className="font-semibold text-slate-800 mt-0.5">
                  {profile.bankName} {profile.bankAccountNo || '—'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Earnings */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-emerald-50 border-b border-slate-200 px-3.5 py-2 font-bold text-emerald-900">
                  รายรับ (Earnings)
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="flex justify-between">
                    <span>เงินเดือน / ค่าจ้างพื้นฐาน</span>
                    <span className="font-mono font-semibold">{formatThb(basePay)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>เงินประจำตำแหน่ง</span>
                    <span className="font-mono">{formatThb(posAllowance)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ค่าครองชีพ &amp; ค่าเดินทาง</span>
                    <span className="font-mono">{formatThb(livingTransport)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ค่ากะปฏิบัติงาน</span>
                    <span className="font-mono">{formatThb(shiftPay)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ค่าล่วงเวลา (OT {payrollLine?.otHours ?? 0} ชม.)</span>
                    <span className="font-mono">{formatThb(otPay)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>เบี้ยขยัน &amp; เบิกสวัสดิการ</span>
                    <span className="font-mono">{formatThb(attendanceBonus + welfarePay)}</span>
                  </div>
                  {bonusPay > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>โบนัสประจำงวด</span>
                      <span className="font-mono">{formatThb(bonusPay)}</span>
                    </div>
                  )}
                  <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-slate-900">
                    <span>รวมรายรับทั้งหมด (Gross Pay)</span>
                    <span className="font-mono">{formatThb(grossPay)}</span>
                  </div>
                </div>
              </div>

              {/* Deductions */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="bg-rose-50 border-b border-slate-200 px-3.5 py-2 font-bold text-rose-900">
                  รายหัก (Deductions)
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="flex justify-between">
                    <span>ประกันสังคม (SSO {profile.ssoRatePercent}%)</span>
                    <span className="font-mono">{formatThb(ssoEmp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>กองทุนสำรองเลี้ยงชีพ / กบข. ({profile.pvdEmployeePercent}%)</span>
                    <span className="font-mono">{formatThb(pvdEmp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ภาษีเงินได้หัก ณ ที่จ่าย (ภ.ง.ด.1)</span>
                    <span className="font-mono">{formatThb(taxEmp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>ประกันกลุ่ม (ส่วนพนักงาน)</span>
                    <span className="font-mono">{formatThb(insEmp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>หักมาสาย / ขาดงาน / LWP</span>
                    <span className="font-mono">{formatThb(lateAbsDed)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>หักสหกรณ์ / กยศ. / อื่นๆ</span>
                    <span className="font-mono">{formatThb(loanOtherDed)}</span>
                  </div>
                  <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-rose-800">
                    <span>รวมรายหักทั้งหมด</span>
                    <span className="font-mono">{formatThb(totalDed)}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 text-white rounded-xl px-5 py-4">
              <div>
                <div className="text-[11px] text-slate-300">
                  เงินได้สุทธิโอนเข้าบัญชี (Net Pay)
                </div>
                <div className="text-2xl font-extrabold font-mono tracking-tight mt-0.5">
                  {formatThb(netPay)}
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-300 space-y-0.5">
                <div>นายจ้างสมทบประกันสังคม: {formatThb(payrollLine?.ssoEmployer ?? 0)}</div>
                <div>นายจ้างสมทบกองทุนฯ (PVD/กบข.): {formatThb(payrollLine?.pvdEmployer ?? 0)}</div>
                <div>ประกันกลุ่ม (ส่วนนายจ้าง): {formatThb(payrollLine?.groupInsuranceEmployer ?? profile.groupInsuranceEmployerCost)}</div>
              </div>
            </div>
          </div>
        )}

        {/* EMPLOYMENT & SALARY CERTIFICATE */}
        {docKind === 'employment_cert' && (
          <div className="space-y-5 text-sm leading-relaxed text-slate-800 py-2">
            <div className="text-center">
              <h4 className="text-lg font-extrabold text-slate-900">
                {certLang === 'th' ? 'หนังสือรับรองเงินเดือนและการทำงาน' : 'CERTIFICATE OF EMPLOYMENT & INCOME'}
              </h4>
              <div className="text-xs text-slate-500 mt-1">
                {certLang === 'th' ? `ออกให้ ณ วันที่ ${todayDisplay}` : `Issued on ${new Date().toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}`}
              </div>
            </div>

            {certLang === 'th' ? (
              <div className="space-y-4">
                <p>
                  หนังสือฉบับนี้ขอรับรองว่า <strong>{profile.fullName}</strong> (รหัสบุคลากร{' '}
                  <span className="font-mono">{profile.personCode}</span>) เป็นบุคลากรของ{' '}
                  <strong>{school.nameTh}</strong> ปฏิบัติงานในตำแหน่ง{' '}
                  <strong>{profile.positionTitle}</strong> สังกัดแผนก/ฝ่าย{' '}
                  <strong>{profile.department}</strong>{' '}
                  {profile.startWorkingDate ? `ตั้งแต่วันที่ ${profile.startWorkingDate} จนถึงปัจจุบัน` : 'ในสถานะปฏิบัติงานปัจจุบัน'}
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>เงินเดือนพื้นฐานรายเดือน</span>
                    <span className="font-mono font-bold">{formatThb(profile.baseSalary)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>เงินประจำตำแหน่งและค่าครองชีพ/เดินทาง</span>
                    <span className="font-mono font-bold">
                      {formatThb(profile.positionAllowance + profile.livingAllowance + profile.transportAllowance)}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-1.5 flex justify-between font-extrabold text-sm text-slate-900">
                    <span>รวมรายได้ประจำต่อเดือน</span>
                    <span className="font-mono">
                      {formatThb(
                        profile.baseSalary +
                          profile.positionAllowance +
                          profile.livingAllowance +
                          profile.transportAllowance
                      )}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate-600">
                  ขอรับรองว่าข้อมูลข้างต้นเป็นความจริงทุกประการ สามารถนำไปใช้ประกอบการทำธุรกรรมทางการเงิน การขอสินเชื่อ หรือการติดต่อหน่วยงานที่เกี่ยวข้องได้
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <p>
                  To Whom It May Concern: This is to certify that <strong>{profile.fullName}</strong>{' '}
                  (Employee ID: <span className="font-mono">{profile.personCode}</span>) is currently employed at{' '}
                  <strong>{school.nameEn || school.nameTh}</strong> as{' '}
                  <strong>{profile.positionTitle}</strong> in the <strong>{profile.department}</strong> department
                  {profile.startWorkingDate ? ` since ${profile.startWorkingDate}` : ''}.
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span>Monthly Base Salary</span>
                    <span className="font-mono font-bold">THB {profile.baseSalary.toLocaleString('en-US')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fixed Monthly Allowances</span>
                    <span className="font-mono font-bold">
                      THB {(profile.positionAllowance + profile.livingAllowance + profile.transportAllowance).toLocaleString('en-US')}
                    </span>
                  </div>
                  <div className="border-t border-slate-200 pt-1.5 flex justify-between font-extrabold text-sm text-slate-900">
                    <span>Total Monthly Compensation</span>
                    <span className="font-mono">
                      THB {(profile.baseSalary + profile.positionAllowance + profile.livingAllowance + profile.transportAllowance).toLocaleString('en-US')}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="pt-8 grid grid-cols-2 gap-6 text-center text-xs">
              <div />
              <div className="space-y-2">
                <div className="border-b border-slate-400 w-48 mx-auto pt-6" />
                <div className="font-bold">ผู้จัดการฝ่ายทรัพยากรบุคคล / ผู้มีอำนาจลงนาม</div>
                <div className="text-slate-500">{school.nameTh}</div>
              </div>
            </div>
          </div>
        )}

        {/* TAX 50 TAWI SUMMARY */}
        {docKind === 'withholding_tax_50' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between bg-slate-50 border border-slate-200 rounded-xl p-4">
              <div>
                <div className="font-bold text-sm text-slate-900">
                  สรุปข้อมูลหนังสือรับรองการหักภาษี ณ ที่จ่าย (มาตรา 50 ทวิ)
                </div>
                <div className="text-slate-600 mt-0.5">
                  ผู้มีเงินได้: {profile.fullName} · เลขประจำตัวผู้เสียภาษี: {profile.taxId || 'ยังไม่ได้ระบุ (0-0000-00000-00-0)'}
                </div>
              </div>
              <ShieldCheck className="w-7 h-7 text-emerald-600 shrink-0" />
            </div>

            <table className="w-full border border-slate-200 rounded-lg overflow-hidden text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold">
                <tr>
                  <th className="px-3 py-2 text-left">รายการเงินได้และค่าลดหย่อนประมาณการรายปี</th>
                  <th className="px-3 py-2 text-right">ต่อเดือน</th>
                  <th className="px-3 py-2 text-right">รวมทั้งปี (12 เดือน)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-3 py-2">1. เงินเดือน ค่าจ้าง เบี้ยเลี้ยง และโบนัส (มาตรา 40(1))</td>
                  <td className="px-3 py-2 text-right font-mono">{formatThb(Math.round(taxBreakdown.annualGrossIncome / 12))}</td>
                  <td className="px-3 py-2 text-right font-mono font-bold">{formatThb(taxBreakdown.annualGrossIncome)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2">2. หักค่าใช้จ่ายเหมา (50% ไม่เกิน 100,000 บาท) + ส่วนตัว (60,000 บาท)</td>
                  <td className="px-3 py-2 text-right font-mono text-slate-500">—</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-700">-{formatThb(taxBreakdown.expenseDeduction + taxBreakdown.personalAllowance)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2">3. เงินสะสมเข้ากองทุนประกันสังคม (SSO)</td>
                  <td className="px-3 py-2 text-right font-mono">{formatThb(ssoEmp)}</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-700">-{formatThb(taxBreakdown.ssoDeduction)}</td>
                </tr>
                <tr>
                  <td className="px-3 py-2">4. เงินสะสมกองทุนสำรองเลี้ยงชีพ (PVD/กบข.) + ประกันสุขภาพกลุ่ม</td>
                  <td className="px-3 py-2 text-right font-mono">{formatThb(pvdEmp + insEmp)}</td>
                  <td className="px-3 py-2 text-right font-mono text-emerald-700">-{formatThb(taxBreakdown.pvdDeduction + taxBreakdown.insuranceDeduction)}</td>
                </tr>
                <tr className="bg-slate-50 font-bold">
                  <td className="px-3 py-2">เงินได้สุทธิที่นำไปคำนวณภาษี (Net Taxable Income)</td>
                  <td className="px-3 py-2 text-right font-mono">—</td>
                  <td className="px-3 py-2 text-right font-mono">{formatThb(taxBreakdown.netTaxableIncome)}</td>
                </tr>
                <tr className="bg-amber-50 font-extrabold text-amber-950">
                  <td className="px-3 py-2.5">ภาษีเงินได้บุคคลธรรมดาที่หักและนำส่ง (ภ.ง.ด.1)</td>
                  <td className="px-3 py-2.5 text-right font-mono">{formatThb(taxBreakdown.monthlyWithholdingTax)}</td>
                  <td className="px-3 py-2.5 text-right font-mono">{formatThb(taxBreakdown.annualTax)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* MERIT & BONUS ADJUSTMENT LETTER */}
        {docKind === 'merit_bonus_letter' && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 rounded-xl p-4">
              <Award className="w-8 h-8 text-indigo-700 shrink-0" />
              <div>
                <h4 className="text-sm font-extrabold text-indigo-950">
                  หนังสือแจ้งผลการประเมินผลงาน การปรับฐานเงินเดือน และเงินรางวัลประจำปี
                </h4>
                <div className="text-indigo-800 mt-0.5">
                  สำหรับ: {profile.fullName} · ตำแหน่ง {profile.positionTitle} ({profile.department})
                </div>
              </div>
            </div>

            {evaluation ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">คะแนนประเมินรวม</div>
                  <div className="text-xl font-extrabold text-slate-900 mt-1">
                    {evaluation.totalScore} / 100
                  </div>
                  <div className="text-[11px] font-bold text-indigo-700">เกรด {evaluation.grade}</div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">ปรับเงินเดือน ({evaluation.approvedRaisePercent}%)</div>
                  <div className="text-xl font-extrabold text-emerald-700 mt-1 font-mono">
                    {formatThb(evaluation.calculatedNewSalary)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    เดิม {formatThb(evaluation.currentBaseSalary)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">โบนัส ({evaluation.approvedBonusMonths} เดือน)</div>
                  <div className="text-xl font-extrabold text-amber-700 mt-1 font-mono">
                    {formatThb(evaluation.calculatedBonusAmount)}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Prorate {evaluation.prorationMonths}/12 เดือน
                  </div>
                </div>
                <div className="border border-slate-200 rounded-xl p-3">
                  <div className="text-slate-500">รอบประเมิน / ผู้ประเมิน</div>
                  <div className="text-sm font-bold text-slate-900 mt-1">{evaluation.cycleLabel}</div>
                  <div className="text-[11px] text-slate-500 truncate">{evaluation.evaluatorName}</div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center bg-slate-50 border border-dashed border-slate-300 rounded-xl text-slate-500">
                ยังไม่มีผลการประเมิน KPI ของพนักงานท่านนี้ในรอบปัจจุบัน — กรุณาบันทึกคะแนนในแท็บ &ldquo;ประเมิน KPI ปรับเงินเดือน &amp; โบนัส&rdquo;
              </div>
            )}
          </div>
        )}

        {/* WELFARE, FUNDS & LEAVE SUMMARY */}
        {docKind === 'welfare_leave_summary' && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-bold text-slate-900 text-sm">สิทธิสวัสดิการ ประกัน และกองทุน</div>
                <div className="flex justify-between">
                  <span>แผนประกันกลุ่ม</span>
                  <span className="font-semibold">{profile.groupInsurancePlan || 'มาตรฐานองค์กร'}</span>
                </div>
                <div className="flex justify-between">
                  <span>วงเงินเบิกสวัสดิการประจำปี</span>
                  <span className="font-mono font-bold">
                    ใช้ไป {formatThb(welfareUsedYtd)} / {formatThb(profile.annualWelfareLimit)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>กองทุนสำรองเลี้ยงชีพ / กบข.</span>
                  <span className="font-mono">
                    พนักงาน {profile.pvdEmployeePercent}% + องค์กรสมทบ {profile.pvdEmployerPercent}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>ประกันสังคม (SSO)</span>
                  <span className="font-mono">
                    {profile.ssoEnabled ? `${profile.ssoRatePercent}% (เพดาน ${formatThb(profile.ssoWageCap)})` : 'ข้าราชการ / ยกเว้น'}
                  </span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl p-4 space-y-2">
                <div className="font-bold text-slate-900 text-sm">สรุปวันลาสะสมประจำปี</div>
                <div className="flex justify-between">
                  <span>ลาป่วย (ใช้ไป / สิทธิ)</span>
                  <span className="font-mono font-semibold">
                    {leaveBalance?.sick.used ?? 0} / {profile.annualLeaveQuotas.sickDays} วัน
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>ลากิจ (ใช้ไป / สิทธิ)</span>
                  <span className="font-mono font-semibold">
                    {leaveBalance?.personal.used ?? 0} / {profile.annualLeaveQuotas.personalDays} วัน
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>ลาพักร้อน (ใช้ไป / สิทธิ)</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {leaveBalance?.vacation.used ?? 0} / {profile.annualLeaveQuotas.vacationDays} วัน
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>ลาอื่นๆ / ราชการ / อบรม</span>
                  <span className="font-mono font-semibold">
                    {leaveBalance?.other.used ?? 0} / {profile.annualLeaveQuotas.otherDays} วัน
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </BaseModal>
  );
};
