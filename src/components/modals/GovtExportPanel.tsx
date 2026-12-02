import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GraduationCap,
  ShieldAlert,
  Users,
} from 'lucide-react';
import type {
  AuthUser,
  Course,
  GradeRecord,
  GradingSystem,
  School,
  Student,
  Teacher,
  UserRole,
} from '../../types';
import {
  buildDmcStudentExportRows,
  buildSchoolMisCourseGradeRows,
  buildSchoolMisTeacherRows,
  buildSgsNietsGpaxRows,
  downloadGovtExportFile,
  type GovtExportFormatId,
  validateDmcReadiness,
} from '../../lib/thaiGovtExport';
import { logSensitiveDataAccess } from '../../lib/pdpaCompliance';

interface GovtExportPanelProps {
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  grades: GradeRecord[];
  school?: Pick<School, 'id' | 'code' | 'nameTh' | 'nameEn'>;
  academicYear: string;
  semester: string;
  gradingSystem?: GradingSystem;
  currentUser?: AuthUser | null;
  currentRole?: UserRole;
  onToast: (message: string) => void;
}

const FORMAT_OPTIONS: Array<{
  id: GovtExportFormatId;
  titleTh: string;
  badgeTh: string;
  descTh: string;
}> = [
  {
    id: 'dmc_students',
    titleTh: 'DMC (Data Management Center สพฐ.)',
    badgeTh: 'ข้อมูลพื้นฐานนักเรียนรายบุคคล',
    descTh: 'ส่งออกข้อมูลนักเรียนพร้อมรหัสสถานศึกษา เลขประจำตัวประชาชน 13 หลัก วันเกิด พ.ศ. สถานะ และผู้ปกครอง',
  },
  {
    id: 'schoolmis_grades',
    titleTh: 'SchoolMIS (ผลการเรียน & รายวิชา)',
    badgeTh: 'ปพ.5 / คะแนนเก็บ-กลาง-ปลายภาค',
    descTh: 'ส่งออกผลการเรียนตามภาคเรียน กลุ่มสาระ ประเภทวิชา หน่วยกิต และค่าระดับเกรดตรงรูปแบบ SchoolMIS',
  },
  {
    id: 'schoolmis_teachers',
    titleTh: 'SchoolMIS / HRMS (ทะเบียนบุคลากร)',
    badgeTh: 'วุฒิ วิทยฐานะ & ใบประกอบฯ',
    descTh: 'ส่งออกทะเบียนครู วิทยฐานะ ประเภทการจ้าง เลขที่ใบประกอบวิชาชีพ และวันหมดอายุ',
  },
  {
    id: 'sgs_niets_gpax',
    titleTh: 'SGS / สทศ. / TCAS (GPAX & 8 กลุ่มสาระ)',
    badgeTh: 'ส่งต่อ สทศ. / ทปอ.',
    descTh: 'สรุปหน่วยกิตสะสม GPAX รวม และเกรดเฉลี่ยแยก 8 กลุ่มสาระการเรียนรู้ พร้อมสถานะ ร/มส',
  },
];

export const GovtExportPanel: React.FC<GovtExportPanelProps> = ({
  students,
  teachers,
  courses,
  grades,
  school,
  academicYear,
  semester,
  gradingSystem = 'thai',
  currentUser,
  currentRole = 'admin',
  onToast,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<GovtExportFormatId>('dmc_students');
  const [gradeLevelFilter, setGradeLevelFilter] = useState<string>('all');

  const gradeLevels = useMemo(
    () => Array.from(new Set(students.map((s) => s.gradeLevel).filter(Boolean))).sort(),
    [students]
  );

  const filteredStudents = useMemo(
    () => (gradeLevelFilter === 'all' ? students : students.filter((s) => s.gradeLevel === gradeLevelFilter)),
    [students, gradeLevelFilter]
  );

  const dmcReadiness = useMemo(() => validateDmcReadiness(filteredStudents), [filteredStudents]);

  const exportRows = useMemo(() => {
    switch (selectedFormat) {
      case 'dmc_students':
        return buildDmcStudentExportRows(filteredStudents, school);
      case 'schoolmis_grades':
        return buildSchoolMisCourseGradeRows(
          filteredStudents,
          courses,
          grades,
          academicYear,
          semester,
          gradingSystem
        );
      case 'schoolmis_teachers':
        return buildSchoolMisTeacherRows(teachers, school);
      case 'sgs_niets_gpax':
        return buildSgsNietsGpaxRows(filteredStudents, courses, grades, gradingSystem, school);
    }
  }, [selectedFormat, filteredStudents, school, courses, grades, academicYear, semester, gradingSystem, teachers]);

  const previewHeaders = useMemo(
    () => (exportRows.length > 0 ? Object.keys(exportRows[0]).slice(0, 8) : []),
    [exportRows]
  );

  const handleExport = (fileFormat: 'xlsx' | 'csv') => {
    downloadGovtExportFile(selectedFormat, fileFormat, exportRows, school?.code || 'school');
    if (school?.id) {
      logSensitiveDataAccess({
        schoolId: school.id,
        actorName: currentUser?.fullNameTh || currentUser?.email || 'ผู้ดูแลระบบ',
        actorRole: currentUser?.role || currentRole,
        action: 'sensitive_data_export',
        targetLabel: `ส่งออกข้อมูลภาครัฐ (${selectedFormat})`,
        details: `ส่งออกไฟล์ ${fileFormat.toUpperCase()} จำนวน ${exportRows.length} รายการ (ระดับชั้น: ${gradeLevelFilter === 'all' ? 'ทั้งหมด' : gradeLevelFilter})`,
        throttleKey: `govt-export:${school.id}:${selectedFormat}:${fileFormat}:${Date.now()}`,
      });
    }
    onToast(`ส่งออกข้อมูล ${selectedFormat} (${exportRows.length} รายการ) เป็นไฟล์ .${fileFormat} เรียบร้อยแล้ว`);
  };

  return (
    <div className="space-y-5">
      {/* Format Selector */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {FORMAT_OPTIONS.map((opt) => {
          const active = selectedFormat === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedFormat(opt.id)}
              className={`text-left p-4 rounded-2xl border transition cursor-pointer ${
                active
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary-light)] shadow-sm'
                  : 'border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-card-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--color-text-title)]">{opt.titleTh}</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[var(--color-card)] border border-[var(--color-border)] text-[var(--color-primary-text)]">
                  {opt.badgeTh}
                </span>
              </div>
              <p className="text-xs text-[var(--color-text-muted)] mt-1.5 leading-relaxed">{opt.descTh}</p>
            </button>
          );
        })}
      </div>

      {/* Filters & DMC Readiness Box */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] flex flex-col justify-between gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="font-bold text-sm text-[var(--color-text-title)] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[var(--color-primary-text)]" />
                <span>ตรวจสอบความพร้อมข้อมูลก่อนส่งออก (Data Readiness)</span>
              </h4>
              <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                ตรวจเลขบัตรประชาชน 13 หลัก (Check Digit), วันเดือนปีเกิด และข้อมูลผู้ปกครอง
              </p>
            </div>
            {selectedFormat !== 'schoolmis_teachers' && (
              <select
                value={gradeLevelFilter}
                onChange={(e) => setGradeLevelFilter(e.target.value)}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text-title)]"
              >
                <option value="all">ทุกระดับชั้น ({students.length} คน)</option>
                {gradeLevels.map((gl) => (
                  <option key={gl} value={gl}>
                    {gl}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
              <div className="text-[11px] text-[var(--color-text-muted)] flex items-center gap-1">
                <Users className="w-3.5 h-3.5" />
                <span>ข้อมูลที่จะส่งออก</span>
              </div>
              <div className="text-lg font-extrabold text-[var(--color-text-title)] mt-0.5">
                {exportRows.length} รายการ
              </div>
            </div>
            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
              <div className="text-[11px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ผ่านเกณฑ์ DMC</span>
              </div>
              <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 mt-0.5">
                {dmcReadiness.readinessPercent}% ({dmcReadiness.readyCount}/{dmcReadiness.totalRecords})
              </div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
              <div className="text-[11px] text-amber-800 dark:text-amber-300 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>รอแก้ไขข้อมูล</span>
              </div>
              <div className="text-lg font-extrabold text-amber-800 dark:text-amber-300 mt-0.5">
                {dmcReadiness.issueCount} คน
              </div>
            </div>
          </div>
        </div>

        {/* Export Actions */}
        <div className="p-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] flex flex-col justify-between gap-3">
          <div>
            <div className="font-bold text-sm text-[var(--color-text-title)] flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>ดาวน์โหลดไฟล์ส่งภาครัฐ</span>
            </div>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              ระบบจะบันทึก Audit Log การส่งออกข้อมูลส่วนบุคคลตามมาตรฐาน PDPA อัตโนมัติ
            </p>
          </div>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              className="w-full py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition"
            >
              <Download className="w-4 h-4" />
              <span>ส่งออก Excel (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="w-full py-2 px-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>ส่งออก CSV (UTF-8 BOM)</span>
            </button>
          </div>
        </div>
      </div>

      {/* DMC Issues Warning List */}
      {dmcReadiness.issues.length > 0 && selectedFormat !== 'schoolmis_teachers' && (
        <details className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 p-4">
          <summary className="cursor-pointer font-bold text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>พบข้อมูลนักเรียนที่ยังไม่สมบูรณ์สำหรับส่ง DMC / สทศ. ({dmcReadiness.issues.length} คน) — คลิกเพื่อดูรายชื่อ</span>
          </summary>
          <div className="mt-3 max-h-44 overflow-y-auto space-y-1.5">
            {dmcReadiness.issues.slice(0, 30).map((item) => (
              <div
                key={item.studentId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--color-card)] border border-[var(--color-border)] px-3 py-1.5 text-xs"
              >
                <span className="font-semibold text-[var(--color-text-title)]">
                  {item.studentIdNumber} · {item.fullName} ({item.gradeRoom})
                </span>
                <span className="text-amber-700 dark:text-amber-300">{item.issues.join(' • ')}</span>
              </div>
            ))}
          </div>
        </details>
      )}

      {/* Preview Table */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] overflow-hidden">
        <div className="px-4 py-2.5 bg-[var(--color-card-subtle)] border-b border-[var(--color-border)] flex items-center justify-between text-xs font-bold text-[var(--color-text-title)]">
          <span className="flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-[var(--color-primary-text)]" />
            <span>ตัวอย่างข้อมูลส่งออก (แสดง 8 คอลัมน์แรก · สูงสุด 10 แถว)</span>
          </span>
          <span className="text-[11px] font-normal text-[var(--color-text-muted)]">
            รวม {exportRows.length} แถว
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="table-comfortable w-full text-xs text-left">
            <thead className="bg-[var(--color-card-subtle)] text-[10px] font-bold text-[var(--color-text-muted)]">
              <tr>
                {previewHeaders.map((h) => (
                  <th key={h} className="px-3 py-2 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {exportRows.slice(0, 10).map((row, idx) => (
                <tr key={idx} className="hover:bg-[var(--color-card-subtle)]">
                  {previewHeaders.map((h) => (
                    <td key={h} className="px-3 py-2 whitespace-nowrap text-[var(--color-text-body)]">
                      {String(row[h] ?? '-')}
                    </td>
                  ))}
                </tr>
              ))}
              {exportRows.length === 0 && (
                <tr>
                  <td colSpan={Math.max(1, previewHeaders.length)} className="px-4 py-8 text-center text-[var(--color-text-muted)]">
                    ยังไม่มีข้อมูลสำหรับรูปแบบที่เลือก
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
