import React from 'react';
import { Search, X } from 'lucide-react';
import type { Course } from '../../types';
import { courseMatchesTeacherFilter, type CourseTeacherOption } from '../../lib/courseTeacherFilter';

interface GradebookFilterDrawerProps {
  courseSearchTerm: string;
  onChangeCourseSearchTerm: (term: string) => void;
  courses: Course[];
  selectedCourseId: string;
  onSelectCourseId: (courseId: string) => void;
  courseTeacherOptions: CourseTeacherOption[];
  courseTeacherFilter: string;
  onChangeCourseTeacherFilter: (teacherKey: string) => void;
  showGradebookStudentFilters: boolean;
  gradeLevelFilter: string;
  gradeLevelOptions: string[];
  onChangeGradeLevelFilter: (level: string) => void;
  gradeRoomFilter: string;
  gradeRoomOptions: string[];
  onChangeGradeRoomFilter: (room: string) => void;
  gradeStatusFilter: 'all' | 'excellent' | 'pass' | 'at_risk';
  onChangeGradeStatusFilter: (status: 'all' | 'excellent' | 'pass' | 'at_risk') => void;
  gradeEligibilityFilter: 'all' | 'eligible' | 'near_risk' | 'at_risk';
  onChangeGradeEligibilityFilter: (eligibility: 'all' | 'eligible' | 'near_risk' | 'at_risk') => void;
  examWarningThresholdPercent: number;
  onResetPages: () => void;
  onResetRoomAndGradeFilters: () => void;
}

export const GradebookFilterDrawer: React.FC<GradebookFilterDrawerProps> = ({
  courseSearchTerm,
  onChangeCourseSearchTerm,
  courses,
  selectedCourseId,
  onSelectCourseId,
  courseTeacherOptions,
  courseTeacherFilter,
  onChangeCourseTeacherFilter,
  showGradebookStudentFilters,
  gradeLevelFilter,
  gradeLevelOptions,
  onChangeGradeLevelFilter,
  gradeRoomFilter,
  gradeRoomOptions,
  onChangeGradeRoomFilter,
  gradeStatusFilter,
  onChangeGradeStatusFilter,
  gradeEligibilityFilter,
  onChangeGradeEligibilityFilter,
  examWarningThresholdPercent,
  onResetPages,
  onResetRoomAndGradeFilters,
}) => {
  return (
    <div className="pt-1.5 border-t border-[var(--color-border)] flex flex-wrap items-center gap-1.5">
      <div className="relative w-full sm:w-40 shrink-0">
        <Search className="pointer-events-none absolute left-2 top-1/2 h-3 w-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
        <input
          type="text"
          value={courseSearchTerm}
          onChange={(event) => onChangeCourseSearchTerm(event.target.value)}
          placeholder={`กรองชื่อวิชา (${courses.length})...`}
          className="w-full h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] pl-6 pr-5 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--tone)]"
        />
        {courseSearchTerm && (
          <button
            type="button"
            onClick={() => onChangeCourseSearchTerm('')}
            aria-label="ล้างคำค้นหารายวิชา"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        )}
      </div>

      {courseTeacherOptions.length > 0 && (
        <select
          aria-label="กรองวิชาตามรายชื่อครู"
          value={courseTeacherFilter}
          onChange={(event) => {
            const nextTeacher = event.target.value;
            onChangeCourseTeacherFilter(nextTeacher);
            const matchingCourses = courses.filter((course) => {
              if (!courseMatchesTeacherFilter(course, nextTeacher, courseTeacherOptions)) return false;
              const search = courseSearchTerm.trim().toLocaleLowerCase();
              return (
                !search ||
                [course.code, course.titleTh, course.titleEn, course.teacherName, course.department, course.room].some(
                  (value) => value?.toLocaleLowerCase().includes(search)
                )
              );
            });
            if (matchingCourses.length > 0 && !matchingCourses.some((c) => c.id === selectedCourseId)) {
              onSelectCourseId(matchingCourses[0].id);
            }
            onResetPages();
            onResetRoomAndGradeFilters();
          }}
          className="h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs text-[var(--color-text-title)] outline-none focus:border-[var(--tone)]"
        >
          <option value="all">ครูผู้สอนทุกคน ({courseTeacherOptions.length})</option>
          {courseTeacherOptions.map((opt) => (
            <option key={opt.key} value={opt.key}>
              {opt.label} ({opt.count})
            </option>
          ))}
        </select>
      )}

      {showGradebookStudentFilters && (
        <>
          <select
            aria-label="กรองระดับชั้น"
            value={gradeLevelFilter}
            onChange={(event) => {
              onChangeGradeLevelFilter(event.target.value);
              onResetPages();
            }}
            className="h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs text-[var(--color-text-title)]"
          >
            <option value="all">ทุกชั้น</option>
            {gradeLevelOptions.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองห้องเรียน"
            value={gradeRoomFilter}
            onChange={(event) => {
              onChangeGradeRoomFilter(event.target.value);
              onResetPages();
            }}
            className="h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs text-[var(--color-text-title)]"
          >
            <option value="all">ทุกห้อง</option>
            {gradeRoomOptions.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </select>

          <select
            aria-label="กรองกลุ่มผลการเรียน"
            value={gradeStatusFilter}
            onChange={(event) => {
              const v = event.target.value;
              if (v === 'all' || v === 'excellent' || v === 'pass' || v === 'at_risk') {
                onChangeGradeStatusFilter(v);
              }
              onResetPages();
            }}
            className="h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs text-[var(--color-text-title)]"
          >
            <option value="all">ทุกเกรด</option>
            <option value="excellent">ดีเยี่ยม (3.5–4)</option>
            <option value="pass">ผ่านเกณฑ์</option>
            <option value="at_risk">กลุ่มเสี่ยง (0, ร, มส.)</option>
          </select>

          <select
            aria-label="กรองสิทธิ์สอบเวลาเรียน"
            value={gradeEligibilityFilter}
            onChange={(event) => {
              const value = event.target.value;
              if (value === 'all' || value === 'eligible' || value === 'near_risk' || value === 'at_risk') {
                onChangeGradeEligibilityFilter(value);
              }
              onResetPages();
            }}
            className="h-7 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2 text-xs text-[var(--color-text-title)]"
          >
            <option value="all">เวลาเรียนทั้งหมด</option>
            <option value="eligible">มีสิทธิ์สอบ (≥80%)</option>
            <option value="near_risk">เตือนล่วงหน้า (ใกล้เกณฑ์ &lt;{examWarningThresholdPercent}%)</option>
            <option value="at_risk">เสี่ยง มส. (&lt;80%)</option>
          </select>
        </>
      )}
    </div>
  );
};
