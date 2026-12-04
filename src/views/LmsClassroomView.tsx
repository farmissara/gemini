import React, { useMemo, useState } from 'react';
import { AuthUser, Course, Student, Lesson, Assignment, AppLanguage, Teacher } from '../types';
import { PagedList } from '../components/PagedList';
import { ModuleTourTrigger } from '../components/guide/GuideTourContext';
import { 
  Play, 
  CheckCircle2, 
  FileText, 
  Clock, 
  Upload, 
  BookOpen, 
  Video, 
  Download,
  Plus,
  Pencil,
} from 'lucide-react';
import { getModuleTone } from '../lib/moduleTheme';
import { buildCourseTeacherOptions, courseMatchesTeacherFilter, teacherMatchesCourse } from '../lib/courseTeacherFilter';
import { resolveLinkedStudentsForUser } from '../lib/attendanceScope';
import { isSchoolPolicyEnabled, SchoolPolicyId } from '../lib/schoolPermissions';
import { FutureNavIcon } from '../components/common/FutureIcon';
import { PageHeader } from '../components/common/PageShell';
import { useOrgTerminology } from '../hooks/useOrgTerminology';

interface LmsClassroomViewProps {
  schoolId: string;
  courses: Course[];
  students: Student[];
  teachers?: Teacher[];
  lessons: Lesson[];
  assignments: Assignment[];
  initialCourseId?: string;
  initialLessonId?: string;
  lang: AppLanguage;
  currentUser?: AuthUser | null;
  schoolPermissions?: Record<SchoolPolicyId, boolean>;
  onCompleteLesson: (lessonId: string) => void | Promise<void>;
  onSaveLesson: (lesson: Lesson) => Promise<void>;
  onSubmitAssignment: (assignmentId: string) => void | Promise<void>;
}

export const LmsClassroomView: React.FC<LmsClassroomViewProps> = ({
  courses,
  schoolId,
  students,
  teachers = [],
  lessons,
  assignments,
  initialCourseId,
  initialLessonId,
  lang,
  currentUser,
  schoolPermissions,
  onCompleteLesson,
  onSaveLesson,
  onSubmitAssignment,
}) => {
  const { isSchool, terms } = useOrgTerminology(lang);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(initialCourseId || courses[0]?.id || '');
  const [teacherFilter, setTeacherFilter] = useState<string>('all');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(initialLessonId || lessons[0]?.id || '');
  const [activeTab, setActiveTab] = useState<'lessons' | 'assignments' | 'discussion'>('lessons');
  const [submittedAlert, setSubmittedAlert] = useState<string | null>(null);
  const [submissionError, setSubmissionError] = useState<string | null>(null);
  const [isSubmittingAssignment, setIsSubmittingAssignment] = useState(false);
  const [lessonForm, setLessonForm] = useState<Lesson | null>(null);
  const [isSavingLesson, setIsSavingLesson] = useState(false);

  const currentStudentId = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return '';
    const linked = resolveLinkedStudentsForUser(currentUser, students);
    return linked[0]?.id || currentUser.studentRecordId || currentUser.id;
  }, [currentUser, students]);
  const isStudentUser = currentUser?.role === 'student';
  const canSubmitHomework =
    isStudentUser && Boolean(currentStudentId) && isSchoolPolicyEnabled(schoolPermissions, 'student_submit_homework');
  const canManageLessons = currentUser?.role === 'admin' || currentUser?.role === 'super_admin' || currentUser?.role === 'teacher';
  const isTeacherUser = currentUser?.role === 'teacher';
  const currentTeacher = isTeacherUser
    ? teachers.find((teacher) =>
        (currentUser?.teacherRecordId && teacher.id === currentUser.teacherRecordId) ||
        teacher.email.trim().toLowerCase() === currentUser?.email.trim().toLowerCase()
      )
    : undefined;
  const teacherIdentity = currentTeacher || (isTeacherUser && currentUser ? {
    fullNameTh: currentUser.fullNameTh,
    fullNameEn: currentUser.fullNameEn,
    email: currentUser.email,
  } : undefined);
  // Teachers can only browse and author lessons for courses assigned to their own account.
  // Admins retain the school-wide course selector.
  const accessibleCourses = isTeacherUser
    ? teacherIdentity
      ? courses.filter((course) => teacherMatchesCourse(teacherIdentity, course))
      : []
    : courses;

  const teacherFilterOptions = buildCourseTeacherOptions(accessibleCourses, teachers);
  const filteredCourses = isTeacherUser
    ? accessibleCourses
    : accessibleCourses.filter((c) => courseMatchesTeacherFilter(c, teacherFilter, teacherFilterOptions));
  const activeCourse =
    filteredCourses.find((c) => c.id === selectedCourseId) ||
    filteredCourses[0];
  const activeCourseIdResolved = activeCourse?.id || selectedCourseId;
  const courseLessons = lessons.filter((l) => l.courseId === activeCourseIdResolved);
  const courseAssignments = assignments.filter((a) => a.courseId === activeCourseIdResolved && a.status === 'active');
  const activeLesson = courseLessons.find((l) => l.id === selectedLessonId) || courseLessons[0];

  const handleLessonComplete = async (id: string) => {
    setSubmissionError(null);
    try {
      await onCompleteLesson(id);
      setSubmittedAlert(lang === 'th' ? 'บันทึกความคืบหน้าการเรียนบทนี้เรียบร้อยแล้ว!' : 'Lesson marked as completed!');
      setTimeout(() => setSubmittedAlert(null), 3000);
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : String(error));
    }
  };

  const handleSaveLesson = async () => {
    if (!lessonForm || isSavingLesson) return;
    if (!lessonForm.titleTh.trim()) {
      setSubmissionError(lang === 'th' ? 'กรุณาระบุชื่อบทเรียนภาษาไทย' : 'Enter a Thai lesson title.');
      return;
    }
    setIsSavingLesson(true);
    setSubmissionError(null);
    try {
      await onSaveLesson({ ...lessonForm, schoolId });
      setSelectedCourseId(lessonForm.courseId);
      setSelectedLessonId(lessonForm.id);
      setLessonForm(null);
      setSubmittedAlert(lang === 'th' ? 'บันทึกบทเรียนแล้ว' : 'Lesson saved.');
      setTimeout(() => setSubmittedAlert(null), 3000);
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSavingLesson(false);
    }
  };

  const startNewLesson = () => {
    if (!activeCourse) return;
    setLessonForm({
    id: `lesson-${crypto.randomUUID()}`,
    schoolId,
    courseId: activeCourseIdResolved,
    chapterNumber: Math.max(0, ...courseLessons.map((lesson) => lesson.chapterNumber)) + 1,
    titleTh: '', titleEn: '', durationMinutes: 10, videoUrl: '', content: '', materials: [], completedByStudentIds: [],
    });
  };

  const handleAssignmentSubmit = async (id: string) => {
    if (isSubmittingAssignment) return;
    setIsSubmittingAssignment(true);
    setSubmissionError(null);
    setSubmittedAlert(null);
    try {
      await onSubmitAssignment(id);
      setSubmittedAlert(
        lang === 'th'
          ? isSchool
            ? 'ส่งการบ้านเรียบร้อยแล้ว'
            : `ส่ง${terms.task}เรียบร้อยแล้ว`
          : 'Assignment submitted successfully.'
      );
      setTimeout(() => setSubmittedAlert(null), 3000);
    } catch (error) {
      setSubmissionError(error instanceof Error ? error.message : String(error));
    } finally {
      setIsSubmittingAssignment(false);
    }
  };

  const completedCount = courseLessons.filter((l) =>
    currentStudentId ? l.completedByStudentIds.includes(currentStudentId) : l.completedByStudentIds.length > 0
  ).length;
  const progressPercent = courseLessons.length > 0 ? Math.round((completedCount / courseLessons.length) * 100) : 0;

  return (
    <div className={`space-y-3 ${getModuleTone('courses')}`}>
      {/* Compact Classroom Header */}
      <PageHeader
        compact
        icon={<FutureNavIcon tab="courses" size={20} active />}
        kicker={activeCourse ? `${activeCourse.code} · ${activeCourse.teacherName}` : undefined}
        title={lang === 'th' ? (activeCourse?.titleTh || terms.lmsTitle) : (activeCourse?.titleEn || terms.lmsTitle)}
        actions={
          <>
            <ModuleTourTrigger moduleId="lms_classroom" lang={lang} />
            {canManageLessons && (
              <button type="button" disabled={!activeCourse} onClick={startNewLesson} className="px-2.5 py-1.5 rounded-lg bg-[var(--tone-solid)] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed">
                <Plus className="w-3.5 h-3.5" />{lang === 'th' ? 'เพิ่มบทเรียน' : 'Add lesson'}
              </button>
            )}
            {submittedAlert && (
              <div className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 border border-emerald-300 dark:border-emerald-700 text-emerald-900 dark:text-emerald-100 text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>{submittedAlert}</span>
              </div>
            )}
            {submissionError && (
              <div role="alert" className="px-2.5 py-1 rounded-lg bg-rose-100 dark:bg-rose-950 border border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-100 text-xs">
                {submissionError}
              </div>
            )}
            <div className="ui-status" data-state={progressPercent === 100 ? 'success' : 'info'}>
              <span className="text-[var(--color-text-muted)]">{lang === 'th' ? 'ความคืบหน้า:' : 'Progress:'}</span>
              <span className="font-bold font-mono tabular-nums">{progressPercent}%</span>
            </div>
          </>
        }
      />

      {lessonForm && (
        <section className="rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-4 space-y-3" aria-label={lang === 'th' ? 'แบบฟอร์มบทเรียน' : 'Lesson editor'}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-[var(--color-text-title)]">{lang === 'th' ? 'จัดการบทเรียน' : 'Lesson editor'}</h2>
            <button type="button" onClick={() => setLessonForm(null)} className="text-sm text-[var(--color-text-muted)]">{lang === 'th' ? 'ปิด' : 'Cancel'}</button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs space-y-1">{isSchool ? (lang === 'th' ? 'รายวิชา' : 'Course') : terms.course}
              <select value={lessonForm.courseId} onChange={(e) => setLessonForm({ ...lessonForm, courseId: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm">
                {filteredCourses.map((course) => <option key={course.id} value={course.id}>{course.code} · {course.titleTh}</option>)}
              </select>
            </label>
            <label className="text-xs space-y-1">{lang === 'th' ? 'บทที่' : 'Chapter'}
              <input type="number" min="1" value={lessonForm.chapterNumber} onChange={(e) => setLessonForm({ ...lessonForm, chapterNumber: Math.max(1, Number(e.target.value)) })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
            <label className="text-xs space-y-1">{lang === 'th' ? 'ชื่อบทเรียน (ไทย)' : 'Title (Thai)'}
              <input value={lessonForm.titleTh} onChange={(e) => setLessonForm({ ...lessonForm, titleTh: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
            <label className="text-xs space-y-1">{lang === 'th' ? 'ชื่อบทเรียน (อังกฤษ)' : 'Title (English)'}
              <input value={lessonForm.titleEn} onChange={(e) => setLessonForm({ ...lessonForm, titleEn: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
            <label className="text-xs space-y-1">{lang === 'th' ? 'ระยะเวลา (นาที)' : 'Duration (minutes)'}
              <input type="number" min="1" value={lessonForm.durationMinutes} onChange={(e) => setLessonForm({ ...lessonForm, durationMinutes: Math.max(1, Number(e.target.value)) })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
            <label className="text-xs space-y-1">Video URL
              <input type="url" value={lessonForm.videoUrl || ''} onChange={(e) => setLessonForm({ ...lessonForm, videoUrl: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
            <label className="text-xs space-y-1 sm:col-span-2">{lang === 'th' ? 'เนื้อหา' : 'Content'}
              <textarea rows={4} value={lessonForm.content} onChange={(e) => setLessonForm({ ...lessonForm, content: e.target.value })} className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-2 text-sm" />
            </label>
          </div>
          <button type="button" disabled={isSavingLesson || filteredCourses.length === 0} onClick={() => void handleSaveLesson()} className="px-4 py-2 rounded-lg bg-[var(--tone-solid)] text-white text-sm font-semibold disabled:opacity-50">
            {isSavingLesson ? (lang === 'th' ? 'กำลังบันทึก…' : 'Saving…') : (lang === 'th' ? 'บันทึกบทเรียน' : 'Save lesson')}
          </button>
        </section>
      )}

      {isTeacherUser && filteredCourses.length === 0 && (
        <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {lang === 'th'
            ? isSchool
              ? 'บัญชีครูนี้ยังไม่พบรายวิชาที่ผูกกับชื่อหรืออีเมลของคุณ โปรดให้ผู้ดูแลตรวจสอบข้อมูลครูและผู้สอนในรายวิชา'
              : `บัญชี${terms.leader}นี้ยังไม่พบ${terms.course}ที่ผูกกับชื่อหรืออีเมลของคุณ โปรดให้ผู้ดูแลตรวจสอบข้อมูล${terms.leader}และผู้รับผิดชอบ`
            : `No courses are assigned to this ${terms.leader.toLowerCase()} account. Ask an administrator to verify your profile and assignments.`}
        </div>
      )}

      {/* Course Switcher Tabs with Teacher Filter */}
      <div className="lms-course-toolbar shrink-0">
        {!isTeacherUser && teacherFilterOptions.length > 0 && (
          <select
            aria-label={isSchool ? 'กรองวิชาตามรายชื่อครู' : `กรอง${terms.course}ตามรายชื่อ${terms.leader}`}
            value={teacherFilter}
            onChange={(e) => {
              const nextTeacher = e.target.value;
              setTeacherFilter(nextTeacher);
              const nextCourses = courses.filter((c) =>
                courseMatchesTeacherFilter(c, nextTeacher, teacherFilterOptions)
              );
              if (nextCourses.length > 0 && !nextCourses.some((c) => c.id === activeCourseIdResolved)) {
                setSelectedCourseId(nextCourses[0].id);
                const firstL = lessons.find((l) => l.courseId === nextCourses[0].id);
                if (firstL) setSelectedLessonId(firstL.id);
              }
            }}
            className="lms-teacher-filter rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-title)] outline-none focus:border-[var(--tone)]"
          >
            <option value="all">
              {lang === 'th'
                ? isSchool
                  ? `ครูผู้สอนทุกคน (${teacherFilterOptions.length})`
                  : `${terms.leader}ทุกคน (${teacherFilterOptions.length})`
                : `All ${terms.leaderPlural} (${teacherFilterOptions.length})`}
            </option>
            {teacherFilterOptions.map((opt) => (
              <option key={opt.key} value={opt.key}>
                {opt.label} ({opt.count})
              </option>
            ))}
          </select>
        )}
        <label className="lms-course-picker-label">
          <span>{isSchool ? (lang === 'th' ? 'รายวิชา' : 'Course') : terms.course}</span>
          <select
            aria-label={isSchool ? (lang === 'th' ? 'เลือกรายวิชา' : 'Choose a course') : (lang === 'th' ? `เลือก${terms.course}` : `Choose ${terms.course}`)}
            disabled={filteredCourses.length === 0}
            value={activeCourseIdResolved}
            onChange={(e) => {
              const nextCourseId = e.target.value;
              setSelectedCourseId(nextCourseId);
              const firstL = lessons.find((l) => l.courseId === nextCourseId);
              if (firstL) setSelectedLessonId(firstL.id);
            }}
            className="lms-course-picker rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-title)] outline-none focus:border-[var(--tone)]"
          >
            {filteredCourses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code} · {lang === 'th' ? course.titleTh : course.titleEn}
              </option>
            ))}
            {filteredCourses.length === 0 && (
              <option value="">{isSchool ? (lang === 'th' ? 'ไม่พบรายวิชาที่สอน' : 'No assigned courses') : (lang === 'th' ? `ไม่พบ${terms.course}` : `No assigned ${terms.course.toLowerCase()}`)}</option>
            )}
          </select>
        </label>
      </div>

      {/* Navigation Sub-tabs */}
      <div className="shrink-0 seg-tab-group w-fit max-w-full overflow-x-auto no-scrollbar lms-section-tabs">
        <button
          data-guide-id="lms-lessons-tab"
          data-active={activeTab === 'lessons'}
          onClick={() => setActiveTab('lessons')}
          className="seg-tab-btn"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          {isSchool
            ? (lang === 'th' ? 'บทเรียนวิดีโอ & สื่อการสอน' : 'Video Lessons & Notes')
            : (lang === 'th' ? 'บทเรียนวิดีโอ & คู่มืออบรม' : 'Video Lessons & Materials')}
        </button>
        <button
          data-guide-id="lms-homework-tab"
          data-active={activeTab === 'assignments'}
          onClick={() => setActiveTab('assignments')}
          className="seg-tab-btn"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          {isSchool
            ? (lang === 'th' ? 'การบ้าน & ใบงานออนไลน์' : 'Assignments & Tasks')
            : `${terms.task}${lang === 'th' ? 'ออนไลน์' : ''}`}
        </button>
      </div>

      {/* Main Tab Body */}
      <div className="space-y-4">
      {/* Main LMS Split View */}
      {activeTab === 'lessons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-3">
          {/* Main Video & Content Player */}
          <div className="lg:col-span-8 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-6 space-y-5 shadow-xs">
            {activeLesson ? (
              <>
                <div className="aspect-video rounded-xl bg-slate-950 border border-slate-700 overflow-hidden relative group flex items-center justify-center">
                  {activeLesson.videoUrl ? (
                    <iframe
                      src={activeLesson.videoUrl}
                      title={activeLesson.titleEn}
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    ></iframe>
                  ) : (
                    <div className="text-center p-6 space-y-2">
                      <Video className="w-8 h-8 text-indigo-300 mx-auto" />
                      <p className="text-sm font-semibold text-white">Live Stream &amp; Interactive Session</p>
                      <p className="text-xs text-slate-200">{lang === 'th' ? `สตรีมและห้องอบรมออนไลน์ (${terms.orgUnit})` : `Online session stream (${terms.orgUnit})`}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-mono font-bold text-[var(--color-primary-text)]">
                        {lang === 'th' ? `บทที่ ${activeLesson.chapterNumber}` : `Chapter ${activeLesson.chapterNumber}`} • {activeLesson.durationMinutes} mins
                      </span>
                      <h2 className="text-lg font-bold text-[var(--color-text-title)] mt-0.5">
                        {lang === 'th' ? activeLesson.titleTh : activeLesson.titleEn}
                      </h2>
                    </div>

                    {isStudentUser && (
                    <button
                      disabled={Boolean(currentStudentId && activeLesson.completedByStudentIds.includes(currentStudentId))}
                      onClick={() => void handleLessonComplete(activeLesson.id)}
                      className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all self-start sm:self-auto cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{currentStudentId && activeLesson.completedByStudentIds.includes(currentStudentId) ? (lang === 'th' ? 'เรียนจบแล้ว' : 'Completed') : (lang === 'th' ? 'ทำเครื่องหมายว่าเรียนจบแล้ว' : 'Mark Lesson Complete')}</span>
                    </button>
                    )}
                    {canManageLessons && (
                      <button type="button" onClick={() => setLessonForm({ ...activeLesson })} className="px-3 py-2 rounded-xl border border-[var(--color-border)] text-xs font-semibold flex items-center gap-1.5">
                        <Pencil className="w-3.5 h-3.5" />{lang === 'th' ? 'แก้ไขบทเรียน' : 'Edit lesson'}
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-[var(--color-text-body)] leading-relaxed bg-[var(--color-card-subtle)] p-4 rounded-xl border border-[var(--color-border)]">
                    {activeLesson.content}
                  </p>

                  {/* Lesson Materials */}
                  <div className="space-y-2 pt-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)]">
                      {lang === 'th' ? 'เอกสารประกอบการเรียนดาวน์โหลด' : 'Downloadable Lesson Files'}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <PagedList items={activeLesson.materials} pageSize={4} renderItem={(mat, i) => (
                        <div
                          key={i}
                          className="p-3 rounded-lg bg-[var(--color-card-subtle)] border border-[var(--color-border)] flex items-center justify-between text-xs hover:border-[var(--color-primary)] transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[var(--color-primary-text)]" />
                            <span className="text-[var(--color-text-title)] font-medium truncate">{mat.name}</span>
                          </div>
                          <button className="text-[var(--color-primary-text)] hover:underline flex items-center gap-1 text-[11px] cursor-pointer">
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )} />
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <p className="text-xs text-[var(--color-text-muted)] text-center py-12">
                {lang === 'th'
                  ? isSchool
                    ? 'ไม่มีบทเรียนในรายวิชานี้'
                    : `ไม่มีบทเรียนใน${terms.course}นี้`
                  : 'No lessons available for this item.'}
              </p>
            )}
          </div>

          {/* Right: Chapter Playlist */}
          <div className="lg:col-span-4 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] p-5 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-[var(--color-text-title)] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--color-primary-text)]" />
              {lang === 'th' ? (isSchool ? 'สารบัญบทเรียนทั้งหมด' : 'สารบัญเนื้อหาทั้งหมด') : 'Program Curriculum'}
            </h3>

            <div className="space-y-2.5">
              <PagedList items={courseLessons} pageSize={3} renderItem={(les) => {
                const isSelected = activeLesson?.id === les.id;
                const isDone = currentStudentId
                  ? les.completedByStudentIds.includes(currentStudentId)
                  : les.completedByStudentIds.length > 0;
                return (
                  <div
                    key={les.id}
                    onClick={() => setSelectedLessonId(les.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)] shadow-xs'
                        : 'bg-[var(--color-card-subtle)] border-[var(--color-border)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono text-[var(--color-primary-text)] font-bold block">
                          {lang === 'th' ? `บทที่ ${les.chapterNumber}` : `Chapter ${les.chapterNumber}`}
                        </span>
                        <h4 className="text-xs font-semibold text-[var(--color-text-title)] mt-0.5 line-clamp-2">
                          {lang === 'th' ? les.titleTh : les.titleEn}
                        </h4>
                      </div>

                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0 mt-1" />
                      ) : (
                        <Play className="w-4 h-4 text-[var(--color-text-muted)] shrink-0 mt-1" />
                      )}
                    </div>

                    <div className="flex items-center gap-2 mt-2 text-[10px] text-[var(--color-text-muted)]">
                      <Clock className="w-3 h-3 text-[var(--color-text-muted)]" />
                      <span>{les.durationMinutes} นาที</span>
                      <span>•</span>
                      <span>{les.materials.length} ไฟล์แนบ</span>
                    </div>
                  </div>
                );
              }} />
            </div>
          </div>
        </div>
      )}

      {/* Assignments View */}
      {activeTab === 'assignments' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <PagedList items={courseAssignments} pageSize={2} renderItem={(asg) => {
              const isSubmitted = currentStudentId
                ? (asg.submittedStudentIds || []).includes(currentStudentId)
                : false;
              return (
                <div
                  key={asg.id}
                  className="p-5 rounded-2xl bg-[var(--color-card)] border border-[var(--color-border)] space-y-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[var(--color-primary-light)] text-[var(--color-primary-text)] border border-[var(--color-border)]">
                        {asg.maxScore ?? asg.points} {lang === 'th' ? 'คะแนนเต็ม' : 'Points'}
                      </span>
                      <h3 className="text-sm font-bold text-[var(--color-text-title)] mt-2">
                        {lang === 'th' ? asg.titleTh : asg.titleEn}
                      </h3>
                    </div>

                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase border ${
                        isSubmitted
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-700'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-200 border-amber-300 dark:border-amber-700'
                      }`}
                    >
                      {isSubmitted
                        ? (lang === 'th' ? 'ส่งแล้ว' : 'Submitted')
                        : (lang === 'th' ? 'ยังไม่ได้ส่ง' : 'Pending')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[var(--color-text-muted)]">
                    <Clock className="w-3.5 h-3.5 text-rose-700 dark:text-rose-300" />
                    <span>
                      {lang === 'th' ? 'กำหนดส่ง:' : 'Due:'} <strong className="text-[var(--color-text-title)]">{asg.dueDate}</strong>
                    </span>
                  </div>

                  <div className="pt-3 border-t border-[var(--color-border)] flex items-center justify-between">
                    <span className="text-xs text-[var(--color-text-muted)]">
                      {(asg.submittedStudentIds || []).length}{' '}
                      {lang === 'th'
                        ? isSchool
                          ? 'คนส่งแล้วในชั้นเรียน'
                          : `คนส่งแล้วใน${terms.groupSub}`
                        : 'submissions'}
                    </span>

                    {isStudentUser && !isSubmitted && (
                      canSubmitHomework ? (
                        <button
                          type="button"
                          disabled={isSubmittingAssignment}
                          onClick={() => void handleAssignmentSubmit(asg.id)}
                          className="px-3.5 py-1.5 rounded-lg bg-[var(--tone-solid)] hover:opacity-90 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>{isSubmittingAssignment
                            ? (lang === 'th' ? 'กำลังส่ง...' : 'Submitting...')
                            : (lang === 'th'
                                ? isSchool
                                  ? 'ส่งงานให้อาจารย์'
                                  : `ส่งงานให้${terms.leader}`
                                : `Submit ${terms.task}`)}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                          {lang === 'th' ? `${terms.orgUnit}ปิดการส่งงานออนไลน์ชั่วคราว` : 'Online submission paused'}
                        </span>
                      )
                    )}
                    {isStudentUser && isSubmitted && (
                      <span className="text-xs text-emerald-800 dark:text-emerald-300 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {lang === 'th' ? 'ส่งงานเรียบร้อย' : 'Turned In'}
                      </span>
                    )}
                  </div>
                </div>
              );
            }} />
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
