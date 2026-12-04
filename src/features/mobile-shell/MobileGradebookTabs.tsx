import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  MoreVertical,
  Search,
  Sliders,
} from 'lucide-react';
import type {
  AppLanguage,
  Course,
  GradeRecord,
  GradingSystem,
  School,
  Student,
  SystemConfig,
  UserRole,
} from '../../types';
import { calculateGrade } from '../../lib/schoolSettings';
import { calculateStudentAcademicSummary } from '../../lib/moeGrading';
import { loadQualitativeAssessments, summarizeStudentQualitative } from '../../lib/moeQualitativeStore';
import { LearningIndicatorAssessmentPanel } from '../../components/LearningIndicatorAssessmentPanel';
import { PagedList } from '../../components/PagedList';
import { MobileBottomSheet } from '../../components/layout/MobileRoleWorkspace';
import { MobileSubPageHeader } from './MobileHeaderAndNav';
import { useOrgTerminology } from '../../hooks/useOrgTerminology';

interface CourseScoreWeights {
  midterm: number;
  final: number;
  assignment: number;
  quiz: number;
}

const DEFAULT_SCORE_WEIGHTS: CourseScoreWeights = {
  midterm: 30,
  final: 40,
  assignment: 20,
  quiz: 10,
};

const OBEC_WEIGHT_PRESETS: Array<{ id: string; label: string; weights: CourseScoreWeights }> = [
  { id: '60_40', label: 'มาตรฐาน 60:40', weights: { midterm: 30, final: 40, assignment: 20, quiz: 10 } },
  { id: '70_30', label: 'สพฐ. 70:30', weights: { midterm: 25, final: 30, assignment: 30, quiz: 15 } },
  { id: '80_20', label: 'เน้นปฏิบัติ 80:20', weights: { midterm: 20, final: 20, assignment: 45, quiz: 15 } },
  { id: '50_50', label: 'เน้นสอบ 50:50', weights: { midterm: 25, final: 50, assignment: 15, quiz: 10 } },
];

interface MobileTeacherGradebookTabProps {
  activeSchool: School;
  lang: AppLanguage;
  currentRole?: UserRole;
  currentUserName?: string;
  systemConfig?: SystemConfig;
  courses: Course[];
  students: Student[];
  grades: GradeRecord[];
  gradingSystem: GradingSystem;
  canEditGradesMobile: boolean;
  onUpdateGrade?: (gradeId: string, updates: Partial<GradeRecord>) => void;
  onAddGrade?: (grade: GradeRecord, options?: { notify?: boolean }) => void;
  onBackHome: () => void;
}

export const MobileTeacherGradebookTab: React.FC<MobileTeacherGradebookTabProps> = ({
  activeSchool,
  lang,
  currentRole = 'teacher',
  currentUserName,
  systemConfig,
  courses,
  students,
  grades,
  gradingSystem,
  canEditGradesMobile,
  onUpdateGrade,
  onAddGrade,
  onBackHome,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang, activeSchool.organizationType);
  const [mobileGradeCourseId, setMobileGradeCourseId] = useState<string>(courses[0]?.id || '');
  const [mobileGradeSearch, setMobileGradeSearch] = useState('');
  const [mobileGradeRoom, setMobileGradeRoom] = useState('all');
  const [mobileGradeToast, setMobileGradeToast] = useState<string | null>(null);
  const [gradebookSection, setGradebookSection] = useState<'scores' | 'indicators' | 'weights'>('scores');
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);

  const weightStorageKey = `eduverse_obec_weights_v1_${activeSchool.id || 'default'}`;
  const [courseWeightsMap, setCourseWeightsMap] = useState<Record<string, CourseScoreWeights>>(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(weightStorageKey) : null;
      return raw ? (JSON.parse(raw) as Record<string, CourseScoreWeights>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(weightStorageKey) : null;
      setCourseWeightsMap(raw ? (JSON.parse(raw) as Record<string, CourseScoreWeights>) : {});
    } catch {
      setCourseWeightsMap({});
    }
  }, [weightStorageKey]);

  useEffect(() => {
    if (!mobileGradeCourseId && courses.length > 0) {
      setMobileGradeCourseId(courses[0].id);
    }
  }, [courses, mobileGradeCourseId]);

  const selectedCourse = courses.find((c) => c.id === mobileGradeCourseId) || courses[0];
  const courseWeights: CourseScoreWeights =
    (selectedCourse && courseWeightsMap[selectedCourse.id]) || DEFAULT_SCORE_WEIGHTS;
  const weightSum =
    courseWeights.midterm + courseWeights.final + courseWeights.assignment + courseWeights.quiz;

  const saveCourseWeights = (courseId: string, nextWeights: CourseScoreWeights) => {
    const nextMap = {
      ...courseWeightsMap,
      [courseId]: nextWeights,
    };
    setCourseWeightsMap(nextMap);
    try {
      window.localStorage.setItem(weightStorageKey, JSON.stringify(nextMap));
    } catch {
      // ignore storage failure
    }
  };

  const resolvedSystemConfig = useMemo<SystemConfig>(
    () =>
      systemConfig || {
        schoolNameTh: activeSchool.nameTh,
        schoolNameEn: activeSchool.nameEn,
        academicYear: activeSchool.academicYear || '2569',
        currentSemester: activeSchool.currentSemester || '1',
        semesterOptions: ['1', '2', '3'],
        gradingSystem,
        staffPositionOptions: [],
        resendApiKeyConfigured: false,
        resendFromEmail: '',
        supabaseConnected: false,
        thaiPdfFontEnabled: true,
      },
    [systemConfig, activeSchool, gradingSystem]
  );

  const updateStudentCourseScore = (
    course: Course,
    student: Student,
    existingGrade: GradeRecord | undefined,
    field: 'midtermScore' | 'finalScore' | 'assignmentScore' | 'quizScore',
    rawValue: number
  ) => {
    if (!canEditGradesMobile) return;
    const maxMap = {
      midtermScore: courseWeights.midterm,
      finalScore: courseWeights.final,
      assignmentScore: courseWeights.assignment,
      quizScore: courseWeights.quiz,
    } as const;
    const clamped = Math.max(0, Math.min(maxMap[field], Number.isFinite(rawValue) ? Math.round(rawValue) : 0));
    const nextMidterm = field === 'midtermScore' ? clamped : existingGrade?.midtermScore ?? 0;
    const nextFinal = field === 'finalScore' ? clamped : existingGrade?.finalScore ?? 0;
    const nextAssignment = field === 'assignmentScore' ? clamped : existingGrade?.assignmentScore ?? 0;
    const nextQuiz = field === 'quizScore' ? clamped : existingGrade?.quizScore ?? 0;
    const totalScore = Math.min(100, nextMidterm + nextFinal + nextAssignment + nextQuiz);
    const graded = calculateGrade(totalScore, gradingSystem);

    if (existingGrade && onUpdateGrade) {
      onUpdateGrade(existingGrade.id, {
        [field]: clamped,
        totalScore,
        letterGrade: graded.letter,
        gradePoint: graded.point,
      });
    } else if (onAddGrade) {
      onAddGrade({
        id: `grd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        schoolId: activeSchool.id,
        studentId: student.id,
        courseId: course.id,
        academicYear: activeSchool.academicYear || '2569',
        semester: activeSchool.currentSemester || '1',
        midtermScore: nextMidterm,
        finalScore: nextFinal,
        assignmentScore: nextAssignment,
        quizScore: nextQuiz,
        totalScore,
        letterGrade: graded.letter,
        gradePoint: graded.point,
      });
    }
    setMobileGradeToast(
      lang === 'th'
        ? `บันทึก ${student.firstNameTh} · รวม ${totalScore} (${graded.letter})`
        : `Saved ${student.firstNameEn} · ${totalScore} (${graded.letter})`
    );
    window.setTimeout(() => setMobileGradeToast(null), 2200);
  };

  const enrolledSet = useMemo(
    () => new Set(selectedCourse?.enrolledStudentIds || []),
    [selectedCourse]
  );
  const baseStudents = useMemo(
    () => (enrolledSet.size > 0 ? students.filter((s) => enrolledSet.has(s.id)) : students),
    [enrolledSet, students]
  );
  const filteredStudents = useMemo(
    () =>
      baseStudents.filter((s) => {
        const roomLabel = `${s.gradeLevel} ${s.room}`.trim();
        if (mobileGradeRoom !== 'all' && roomLabel !== mobileGradeRoom) return false;
        if (mobileGradeSearch.trim()) {
          const q = mobileGradeSearch.toLowerCase();
          const hay = `${s.firstNameTh} ${s.lastNameTh} ${s.studentIdNumber} ${s.room}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      }),
    [baseStudents, mobileGradeRoom, mobileGradeSearch]
  );

  const editingStudent = useMemo(
    () => (editingStudentId ? filteredStudents.find((s) => s.id === editingStudentId) || baseStudents.find((s) => s.id === editingStudentId) || null : null),
    [editingStudentId, filteredStudents, baseStudents]
  );

  const editingGrade = useMemo(
    () =>
      editingStudent && selectedCourse
        ? grades.find((g) => g.courseId === selectedCourse.id && g.studentId === editingStudent.id)
        : undefined,
    [editingStudent, selectedCourse, grades]
  );

  return (
    <div className="space-y-2.5 pb-3 animate-in fade-in duration-150">
      <MobileSubPageHeader
        title={lang === 'th' ? (isSchool ? 'สมุดคะแนน ปพ.5' : `สมุด${terms.evaluationDoc}`) : isSchool ? 'Gradebook (PP.5)' : terms.evaluationDoc}
        iconTab="gradebook"
        backLabel={lang === 'th' ? 'กลับหน้าหลัก' : 'Back'}
        onBack={onBackHome}
      />

      {/* 3-Tab Switcher */}
      <div
        role="tablist"
        aria-label={lang === 'th' ? `หมวด${isSchool ? 'สมุดคะแนน' : terms.evaluation}` : 'Gradebook tabs'}
        className="grid grid-cols-3 gap-1 p-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)]"
      >
        {(
          [
            { id: 'scores', labelTh: 'กรอกคะแนน', labelEn: 'Scores' },
            { id: 'indicators', labelTh: isSchool ? 'ตัวชี้วัด ปพ.5' : `ตัวชี้วัด${terms.course}`, labelEn: 'Indicators' },
            { id: 'weights', labelTh: 'สัดส่วนคะแนน', labelEn: 'Weights' },
          ] as const
        ).map((tab) => {
          const active = gradebookSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setGradebookSection(tab.id)}
              className={`min-h-[36px] px-2 rounded-lg text-xs font-semibold whitespace-nowrap truncate transition cursor-pointer ${
                active
                  ? 'bg-[var(--color-card)] text-[var(--color-primary-text)] shadow-xs border border-[var(--color-border)]'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] border border-transparent'
              }`}
            >
              {lang === 'th' ? tab.labelTh : tab.labelEn}
            </button>
          );
        })}
      </div>

      {!canEditGradesMobile && (
        <div className="p-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
          {lang === 'th'
            ? 'สิทธิ์การแก้ไขคะแนนถูกจำกัดโดยผู้บริหาร (แสดงผลอย่างเดียว)'
            : 'Grade editing is restricted (read-only mode).'}
        </div>
      )}

      {mobileGradeToast && (
        <div
          role="status"
          className="p-2.5 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="truncate">{mobileGradeToast}</span>
        </div>
      )}

      {/* Compact Course & Filter Strip */}
      <div className="p-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-2">
        <select
          aria-label={lang === 'th' ? `เลือก${isSchool ? 'รายวิชา' : terms.course}` : 'Select Course'}
          value={mobileGradeCourseId}
          onChange={(e) => setMobileGradeCourseId(e.target.value)}
          className="w-full h-9 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs font-semibold text-[var(--color-text-title)] focus:outline-hidden focus:ring-1 focus:ring-[var(--color-primary)]"
        >
          {courses.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code} · {lang === 'th' ? c.titleTh : c.titleEn}
            </option>
          ))}
        </select>

        {gradebookSection !== 'weights' && (
          <div className="grid grid-cols-2 gap-1.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--color-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={mobileGradeSearch}
                onChange={(e) => setMobileGradeSearch(e.target.value)}
                placeholder={lang === 'th' ? 'ค้นหาชื่อ / รหัส' : 'Search...'}
                className="w-full h-9 pl-8 pr-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] placeholder-[var(--color-text-muted)] focus:outline-hidden"
              />
            </div>
            <select
              aria-label={lang === 'th' ? `เลือก${terms.groupSub}` : `Select ${terms.groupSub}`}
              value={mobileGradeRoom}
              onChange={(e) => setMobileGradeRoom(e.target.value)}
              className="w-full h-9 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-xs text-[var(--color-text-title)] focus:outline-hidden"
            >
              <option value="all">{lang === 'th' ? (isSchool ? 'ทุกห้องเรียน' : `ทุก${terms.groupSub}`) : `All ${terms.groupSub}`}</option>
              {[...new Set(students.map((s) => `${s.gradeLevel} ${s.room}`.trim()).filter(Boolean))].map(
                (roomLabel) => (
                  <option key={roomLabel} value={roomLabel}>
                    {roomLabel}
                  </option>
                )
              )}
            </select>
          </div>
        )}
      </div>

      {!selectedCourse ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
          {lang === 'th' ? `ยังไม่มี${isSchool ? 'รายวิชา' : terms.course}ใน${terms.orgUnit}` : 'No courses available'}
        </div>
      ) : gradebookSection === 'weights' ? (
        <div className="p-3.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[var(--color-text-title)] flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-[var(--color-primary-text)] shrink-0" />
              <span>{lang === 'th' ? 'กำหนดสัดส่วนคะแนนเต็ม' : 'Score Weights'}</span>
            </span>
            <span
              className={`text-xs font-bold tabular-nums ${
                weightSum === 100
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-amber-700 dark:text-amber-400'
              }`}
            >
              {weightSum}/100
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {OBEC_WEIGHT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                disabled={!canEditGradesMobile}
                onClick={() => saveCourseWeights(selectedCourse.id, preset.weights)}
                className="h-9 px-2.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:border-[var(--color-primary)] text-[11px] font-semibold text-[var(--color-text-title)] text-left truncate disabled:opacity-60 cursor-pointer transition"
              >
                {!isSchool && preset.id === '70_30' ? 'มาตรฐาน 70:30' : preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { key: 'midterm', label: isSchool ? 'กลางภาค' : 'ระหว่างรอบ' },
                { key: 'final', label: isSchool ? 'ปลายภาค' : 'สรุปผล' },
                { key: 'assignment', label: isSchool ? 'ชิ้นงาน' : 'ภาระงาน' },
                { key: 'quiz', label: 'ทดสอบ' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="p-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] text-center block"
              >
                <span className="block text-[10px] text-[var(--color-text-muted)]">{item.label}</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  disabled={!canEditGradesMobile}
                  value={courseWeights[item.key]}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                    saveCourseWeights(selectedCourse.id, {
                      ...courseWeights,
                      [item.key]: v,
                    });
                  }}
                  className="w-full min-h-[32px] text-center text-sm font-mono font-bold tabular-nums text-[var(--color-text-title)] bg-transparent focus:outline-hidden"
                />
              </label>
            ))}
          </div>

          {weightSum !== 100 && (
            <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
              {lang === 'th' ? 'แนะนำให้ปรับผลรวมคะแนนเต็มเท่ากับ 100' : 'Recommended total weight is 100'}
            </p>
          )}
        </div>
      ) : gradebookSection === 'indicators' ? (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-3 overflow-x-auto">
          <LearningIndicatorAssessmentPanel
            course={selectedCourse}
            students={filteredStudents.length > 0 ? filteredStudents : baseStudents}
            school={activeSchool}
            systemConfig={resolvedSystemConfig}
            currentRole={currentRole}
            currentUserName={currentUserName}
            grades={grades}
            gradingSystem={gradingSystem}
            onUpdateGrade={onUpdateGrade}
            onAddGrade={onAddGrade}
          />
        </div>
      ) : (
        <PagedList
          items={filteredStudents}
          pageSize={8}
          previousLabel={lang === 'th' ? 'ก่อนหน้า' : 'Previous'}
          nextLabel={lang === 'th' ? 'ถัดไป' : 'Next'}
          paginationLabel={lang === 'th' ? `หน้าคะแนน${terms.member}` : 'Gradebook pages'}
          emptyState={
            <div className="p-8 text-center rounded-xl border border-dashed border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
              {lang === 'th' ? `ไม่พบ${terms.member}ที่ตรงกับตัวกรอง` : `No matching ${terms.memberPlural}`}
            </div>
          }
          renderItem={(stu) => {
            const grade = grades.find((g) => g.courseId === selectedCourse.id && g.studentId === stu.id);
            const total = grade?.totalScore ?? 0;
            const letter = grade?.letterGrade ?? '-';
            return (
              <div
                key={stu.id}
                className="px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[var(--color-text-title)] truncate">
                    {stu.firstNameTh} {stu.lastNameTh}
                  </p>
                  <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums truncate">
                    {stu.studentIdNumber} · {stu.gradeLevel} {stu.room}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="text-right tabular-nums">
                    <span className="text-sm font-extrabold font-mono text-[var(--color-primary-text)]">
                      {total}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--color-text-muted)] ml-1">
                      ({letter})
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEditingStudentId(stu.id)}
                    className="h-9 w-9 rounded-lg border border-[var(--color-border)] bg-[var(--color-card-subtle)] hover:bg-[var(--color-primary-light)] text-[var(--color-text-title)] flex items-center justify-center cursor-pointer transition active:scale-95 shrink-0"
                    aria-label={lang === 'th' ? `กรอกคะแนน ${stu.firstNameTh}` : `Edit score for ${stu.firstNameEn}`}
                    title={lang === 'th' ? 'กรอกคะแนน' : 'Edit Score'}
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          }}
        />
      )}

      {/* Score Entry Bottom Sheet triggered from 3-dot button */}
      <MobileBottomSheet
        isOpen={Boolean(editingStudent && selectedCourse)}
        onClose={() => setEditingStudentId(null)}
        title={
          editingStudent
            ? `${editingStudent.firstNameTh} ${editingStudent.lastNameTh}`
            : ''
        }
        subtitle={
          editingStudent && selectedCourse
            ? `${editingStudent.studentIdNumber} · ${editingStudent.gradeLevel} ${editingStudent.room} · ${selectedCourse.code}`
            : undefined
        }
      >
        {editingStudent && selectedCourse && (
          <div className="space-y-4">
            <div className="p-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">
                {lang === 'th' ? 'คะแนนรวม / เกรด' : 'Total / Grade'}
              </span>
              <div className="tabular-nums">
                <span className="text-lg font-extrabold font-mono text-[var(--color-primary-text)]">
                  {editingGrade?.totalScore ?? 0}
                </span>
                <span className="text-sm font-bold text-[var(--color-text-title)] ml-1.5">
                  ({editingGrade?.letterGrade ?? '-'})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  {
                    field: 'midtermScore',
                    label: lang === 'th' ? (isSchool ? 'กลางภาค' : 'ระหว่างรอบ') : 'Midterm',
                    max: courseWeights.midterm,
                    value: editingGrade?.midtermScore ?? 0,
                  },
                  {
                    field: 'finalScore',
                    label: lang === 'th' ? (isSchool ? 'ปลายภาค' : 'สรุปผล') : 'Final',
                    max: courseWeights.final,
                    value: editingGrade?.finalScore ?? 0,
                  },
                  {
                    field: 'assignmentScore',
                    label: lang === 'th' ? (isSchool ? 'ชิ้นงาน' : 'ภาระงาน') : 'Assignments',
                    max: courseWeights.assignment,
                    value: editingGrade?.assignmentScore ?? 0,
                  },
                  {
                    field: 'quizScore',
                    label: lang === 'th' ? 'ทดสอบย่อย' : 'Quiz',
                    max: courseWeights.quiz,
                    value: editingGrade?.quizScore ?? 0,
                  },
                ] as const
              ).map((cell) => (
                <label
                  key={cell.field}
                  className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)] block"
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-semibold text-[var(--color-text-title)]">{cell.label}</span>
                    <span className="text-[var(--color-text-muted)] tabular-nums">/{cell.max}</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={cell.max}
                    disabled={!canEditGradesMobile}
                    value={cell.value}
                    onChange={(e) =>
                      updateStudentCourseScore(
                        selectedCourse,
                        editingStudent,
                        editingGrade,
                        cell.field,
                        Number(e.target.value)
                      )
                    }
                    className="w-full h-10 px-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] text-center text-base font-mono font-bold tabular-nums text-[var(--color-text-title)] disabled:opacity-60 focus:outline-hidden focus:ring-2 focus:ring-[var(--color-primary)]"
                  />
                </label>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setEditingStudentId(null)}
              className="w-full h-10 rounded-xl bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white text-xs font-bold cursor-pointer transition"
            >
              {lang === 'th' ? 'เสร็จสิ้น' : 'Done'}
            </button>
          </div>
        )}
      </MobileBottomSheet>
    </div>
  );
};

interface MobileStudentGradesTabProps {
  activeSchool: School;
  ownStudent: Student | undefined;
  scopedCourses: Course[];
  grades: GradeRecord[];
  gradingSystem: GradingSystem;
  lang: AppLanguage;
  onBackHome: () => void;
}

export const MobileStudentGradesTab: React.FC<MobileStudentGradesTabProps> = ({
  activeSchool,
  ownStudent,
  scopedCourses,
  grades,
  gradingSystem,
  lang,
  onBackHome,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang, activeSchool.organizationType);
  const [expandedGradeId, setExpandedGradeId] = useState<string | null>(null);
  const myGrades = ownStudent ? grades.filter((g) => g.studentId === ownStudent.id) : [];
  const summary = ownStudent
    ? calculateStudentAcademicSummary({
        student: ownStudent,
        courses: scopedCourses,
        grades: myGrades,
        gradingSystem,
      })
    : null;
  const gpaxVal: number =
    summary?.gpax != null && summary.gpax > 0 ? summary.gpax : ownStudent?.gpa ?? 0;

  const qualSummary = useMemo(() => {
    if (!ownStudent) return null;
    const records = loadQualitativeAssessments(
      activeSchool.id,
      activeSchool.academicYear || '2569',
      activeSchool.currentSemester || '1'
    );
    const rec = records[ownStudent.id];
    if (!rec) return null;
    return {
      record: rec,
      summary: summarizeStudentQualitative(rec),
    };
  }, [ownStudent, activeSchool.id, activeSchool.academicYear, activeSchool.currentSemester]);

  return (
    <div className="space-y-2.5 pb-3 animate-in fade-in duration-200">
      <MobileSubPageHeader
        title={lang === 'th' ? (isSchool ? 'ผลการเรียนของฉัน' : `${terms.evaluation}ของฉัน`) : isSchool ? 'My Grades' : terms.evaluation}
        subtitle={
          lang === 'th'
            ? `${terms.termYearLabel} ${activeSchool.academicYear || '2569'} · ${terms.termSemesterLabel} ${activeSchool.currentSemester || '1'}`
            : `${terms.termYearLabel} ${activeSchool.academicYear || '2569'} · ${terms.termSemesterLabel} ${activeSchool.currentSemester || '1'}`
        }
        iconTab="gradebook"
        backLabel={lang === 'th' ? 'กลับหน้าหลัก' : 'Back'}
        onBack={onBackHome}
      />

      {/* Real GPAX Summary Card */}
      <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-5 shadow-md flex items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium text-sky-200">
            {lang === 'th' ? (isSchool ? 'ผลการเรียนเฉลี่ยสะสม (GPAX)' : `สรุป${terms.evaluation}สะสม`) : 'Cumulative Summary'}
          </p>
          <div className="text-3xl font-extrabold tracking-tight tabular-nums">
            {gpaxVal > 0 ? gpaxVal.toFixed(2) : '—'}
          </div>
          <p className="text-xs text-slate-300 truncate tabular-nums">
            {ownStudent
              ? `${ownStudent.gradeLevel} ${ownStudent.room} · ${myGrades.length} ${isSchool ? 'รายวิชาที่มีผลคะแนน' : `${terms.course}ที่มีผลคะแนน`}`
              : `${myGrades.length} ${isSchool ? 'รายวิชา' : terms.course}`}
          </p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center shrink-0">
          <GraduationCap className="w-7 h-7 text-amber-300" />
        </div>
      </div>

      {/* Course-by-course grades (expandable component scores) */}
      {myGrades.length === 0 ? (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center space-y-2">
          <GraduationCap className="w-8 h-8 text-[var(--color-text-muted)] mx-auto opacity-50" />
          <p className="text-sm font-bold text-[var(--color-text-title)]">
            {lang === 'th' ? `ยังไม่มีข้อมูล${isSchool ? 'ผลการเรียนในภาคเรียนนี้' : `${terms.evaluation}ในรอบนี้`}` : 'No evaluation records yet'}
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {lang === 'th'
              ? `เมื่อ${terms.leader}บันทึกคะแนน${isSchool ? 'รายวิชา' : terms.course}แล้ว ระบบจะแสดง${isSchool ? 'ผลการเรียน' : terms.evaluation}ที่นี่อัตโนมัติ`
              : 'Results will appear here automatically once recorded.'}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] divide-y divide-[var(--color-border)] overflow-hidden">
          {myGrades.map((g) => {
            const course = scopedCourses.find((c) => c.id === g.courseId);
            const gradeDisplay = g.letterGrade || calculateGrade(g.totalScore, gradingSystem).letter;
            const isExpanded = expandedGradeId === g.id;
            return (
              <div key={g.id}>
                <button
                  type="button"
                  onClick={() => setExpandedGradeId(isExpanded ? null : g.id)}
                  className="w-full min-h-[60px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--color-card-subtle)] cursor-pointer transition"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-bold text-[var(--color-text-title)] truncate">
                      {course?.titleTh || course?.titleEn || g.courseId}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)] tabular-nums truncate">
                      {course?.code || (isSchool ? 'รายวิชา' : terms.course)}
                      {isSchool && course?.credits ? ` · ${course.credits} หน่วยกิต` : ''} · คะแนนรวม {g.totalScore}/100
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-lg font-extrabold text-[var(--color-primary-text)] tabular-nums">
                      {gradeDisplay}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--color-text-muted)]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--color-text-muted)]" />
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <div className="px-4 pb-3.5 pt-1 bg-[var(--color-card-subtle)] space-y-2 border-t border-[var(--color-border)]">
                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                        <p className="text-[10px] text-[var(--color-text-muted)]">{isSchool ? 'กลางภาค' : 'ระหว่างรอบ'}</p>
                        <p className="text-xs font-bold tabular-nums text-[var(--color-text-title)]">
                          {g.midtermScore ?? 0}
                        </p>
                      </div>
                      <div className="p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                        <p className="text-[10px] text-[var(--color-text-muted)]">{isSchool ? 'ปลายภาค' : 'สรุปผล'}</p>
                        <p className="text-xs font-bold tabular-nums text-[var(--color-text-title)]">
                          {g.finalScore ?? 0}
                        </p>
                      </div>
                      <div className="p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                        <p className="text-[10px] text-[var(--color-text-muted)]">{isSchool ? 'ชิ้นงาน' : 'ภาระงาน'}</p>
                        <p className="text-xs font-bold tabular-nums text-[var(--color-text-title)]">
                          {g.assignmentScore ?? 0}
                        </p>
                      </div>
                      <div className="p-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)]">
                        <p className="text-[10px] text-[var(--color-text-muted)]">ทดสอบย่อย</p>
                        <p className="text-xs font-bold tabular-nums text-[var(--color-text-title)]">
                          {g.quizScore ?? 0}
                        </p>
                      </div>
                    </div>
                    <p className="text-[11px] text-[var(--color-text-muted)] tabular-nums flex items-center justify-between">
                      <span>{lang === 'th' ? 'ระดับคะแนน (Grade Point)' : 'Grade Point'}</span>
                      <span className="font-bold text-[var(--color-text-title)]">
                        {typeof g.gradePoint === 'number' ? g.gradePoint.toFixed(2) : '—'}
                      </span>
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Qualitative Assessment Summary (คุณลักษณะ / อ่านคิดวิเคราะห์ / สมรรถนะ / กิจกรรม) — OBEC school-only */}
      {isSchool && (
        qualSummary ? (
          <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 space-y-2.5">
            <h3 className="text-xs font-bold text-[var(--color-text-title)]">
              {lang === 'th' ? 'ผลประเมินคุณลักษณะและกิจกรรม ปพ.5/6' : 'Qualitative Assessment'}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <p className="text-[10px] text-[var(--color-text-muted)]">คุณลักษณะอันพึงประสงค์</p>
                <p className="text-xs font-bold text-[var(--color-text-title)] mt-0.5">
                  {qualSummary.summary.attrLabel}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <p className="text-[10px] text-[var(--color-text-muted)]">อ่าน คิดวิเคราะห์ เขียน</p>
                <p className="text-xs font-bold text-[var(--color-text-title)] mt-0.5">
                  {qualSummary.summary.readingLabel}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <p className="text-[10px] text-[var(--color-text-muted)]">สมรรถนะสำคัญผู้เรียน</p>
                <p className="text-xs font-bold text-[var(--color-text-title)] mt-0.5">
                  {qualSummary.summary.compLabel}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--color-card-subtle)] border border-[var(--color-border)]">
                <p className="text-[10px] text-[var(--color-text-muted)]">กิจกรรมพัฒนาผู้เรียน</p>
                <p className="text-xs font-bold text-[var(--color-text-title)] mt-0.5">
                  {qualSummary.summary.activityResult}
                </p>
              </div>
            </div>
            {qualSummary.record.homeroomComment && (
              <p className="text-xs text-[var(--color-text-body)] pt-1 border-t border-[var(--color-border)]">
                ความเห็นครูที่ปรึกษา: {qualSummary.record.homeroomComment}
              </p>
            )}
          </section>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--color-border)] px-4 py-3 text-xs text-[var(--color-text-muted)]">
            {lang === 'th'
              ? 'ผลประเมินคุณลักษณะอันพึงประสงค์ อ่านคิดวิเคราะห์ และกิจกรรม ยังไม่ได้ประกาศในภาคเรียนนี้'
              : 'Qualitative assessment results have not been published yet.'}
          </div>
        )
      )}
    </div>
  );
};
