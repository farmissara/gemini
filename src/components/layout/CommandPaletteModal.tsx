import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  GraduationCap,
  Search,
  Users,
} from 'lucide-react';
import { BaseModal } from '../common/BaseModal';
import type { NavTab } from './Sidebar';
import type {
  AppLanguage,
  AuthUser,
  Course,
  OrganizationType,
  SchoolFeatureFlags,
  Student,
  Teacher,
  UserRole,
} from '../../types';
import { getQuickNavCategoryId, getQuickNavEntries } from '../../lib/quickNavCatalog';
import { resolveLinkedStudentsForUser } from '../../lib/attendanceScope';
import {
  getCategoryLabelOverride,
  getNavLabelOverride,
  getOrgTerms,
  normalizeOrganizationType,
} from '../../lib/orgTerminology';

export const OPEN_GLOBAL_SEARCH_EVENT = 'eduverse:open-global-search';

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: AppLanguage;
  currentRole: UserRole;
  organizationType?: OrganizationType;
  isSuperAdminSchoolView?: boolean;
  featureFlags?: SchoolFeatureFlags;
  currentUser?: AuthUser | null;
  schoolId?: string;
  students: Student[];
  teachers: Teacher[];
  courses: Course[];
  onNavigateTab: (tab: NavTab) => void;
  onOpenStudentProfile?: (student: Student) => void;
  onSelectCourse?: (course: Course) => void;
  onSelectTeacher?: (teacher: Teacher) => void;
}

type PaletteItem =
  | {
      kind: 'page';
      id: string;
      title: string;
      subtitle: string;
      tab: NavTab;
    }
  | {
      kind: 'student';
      id: string;
      title: string;
      subtitle: string;
      student: Student;
    }
  | {
      kind: 'teacher';
      id: string;
      title: string;
      subtitle: string;
      teacher: Teacher;
    }
  | {
      kind: 'course';
      id: string;
      title: string;
      subtitle: string;
      course: Course;
    };

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  lang,
  currentRole,
  organizationType,
  isSuperAdminSchoolView = false,
  featureFlags,
  currentUser,
  schoolId,
  students,
  teachers,
  courses,
  onNavigateTab,
  onOpenStudentProfile,
  onSelectCourse,
  onSelectTeacher,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const resolvedOrgType = normalizeOrganizationType(organizationType);
  const orgTerms = useMemo(() => getOrgTerms(resolvedOrgType, lang), [resolvedOrgType, lang]);
  const isStaff = currentRole === 'super_admin' || currentRole === 'admin' || currentRole === 'teacher';

  const visibleStudents = useMemo(() => {
    if (isStaff) return students;
    return resolveLinkedStudentsForUser(
      currentUser || {
        id: 'scoped-user',
        fullNameTh: '',
        fullNameEn: '',
        email: '',
        avatarUrl: '',
        role: currentRole,
        schoolId: schoolId || '',
      },
      students,
    );
  }, [isStaff, currentUser, currentRole, schoolId, students]);

  const quickNavEntries = useMemo(
    () => getQuickNavEntries(currentRole, featureFlags, isSuperAdminSchoolView, resolvedOrgType),
    [currentRole, featureFlags, isSuperAdminSchoolView, resolvedOrgType],
  );

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const customLabels = featureFlags?.customMenuLabels;

    const matchedPages = quickNavEntries
      .map((entry) => {
        const titleTh = getNavLabelOverride(entry.tab, resolvedOrgType, 'th', entry.labelTh, currentRole, customLabels);
        const titleEn = getNavLabelOverride(entry.tab, resolvedOrgType, 'en', entry.labelEn, currentRole, customLabels);
        const categoryId = getQuickNavCategoryId(entry);
        const categoryTh = categoryId
          ? getCategoryLabelOverride(categoryId, resolvedOrgType, 'th', entry.categoryTh, customLabels)
          : entry.categoryTh;
        const categoryEn = categoryId
          ? getCategoryLabelOverride(categoryId, resolvedOrgType, 'en', entry.categoryEn, customLabels)
          : entry.categoryEn;
        return {
          entry,
          titleTh,
          titleEn,
          categoryTh,
          categoryEn,
        };
      })
      .filter(({ entry, titleTh, titleEn, categoryTh, categoryEn }) => {
        if (!q) return true;
        return [
          entry.labelTh,
          entry.labelEn,
          titleTh,
          titleEn,
          entry.categoryTh,
          entry.categoryEn,
          categoryTh,
          categoryEn,
          ...entry.keywords,
        ].some((k) => k.toLowerCase().includes(q));
      })
      .slice(0, q ? 12 : 8)
      .map<PaletteItem>(({ entry, titleTh, titleEn, categoryTh, categoryEn }) => ({
        kind: 'page',
        id: `page:${entry.tab}`,
        title: lang === 'th' ? titleTh : titleEn,
        subtitle: lang === 'th' ? categoryTh : categoryEn,
        tab: entry.tab,
      }));

    const matchedStudents = visibleStudents
      .filter((s) => {
        if (!q) return false;
        return [
          s.studentIdNumber,
          s.nationalId,
          `${s.firstNameTh} ${s.lastNameTh}`,
          `${s.firstNameEn} ${s.lastNameEn}`,
          s.room,
          s.gradeLevel,
        ].some((v) => (v || '').toLowerCase().includes(q));
      })
      .slice(0, 8)
      .map<PaletteItem>((student) => ({
        kind: 'student',
        id: `student:${student.id}`,
        title: `${student.firstNameTh} ${student.lastNameTh}`.trim(),
        subtitle: `${student.studentIdNumber} · ${student.gradeLevel} (${student.room})`,
        student,
      }));

    const matchedTeachers = isStaff && q
      ? teachers
          .filter((t) =>
            [t.teacherIdNumber, t.fullNameTh, t.fullNameEn, t.department, t.major]
              .some((v) => (v || '').toLowerCase().includes(q)),
          )
          .slice(0, 5)
          .map<PaletteItem>((teacher) => ({
            kind: 'teacher',
            id: `teacher:${teacher.id}`,
            title: teacher.fullNameTh,
            subtitle: `${teacher.teacherIdNumber} · ${teacher.department.replace('กลุ่มสาระการเรียนรู้', '')}`,
            teacher,
          }))
      : [];

    const matchedCourses = q
      ? courses
          .filter((c) =>
            [c.code, c.titleTh, c.titleEn, c.teacherName, c.room]
              .some((v) => (v || '').toLowerCase().includes(q)),
          )
          .slice(0, 5)
          .map<PaletteItem>((course) => ({
            kind: 'course',
            id: `course:${course.id}`,
            title: `${course.code} · ${course.titleTh}`,
            subtitle: `${course.teacherName || ''} · ${course.room || ''}`.trim(),
            course,
          }))
      : [];

    return [...matchedPages, ...matchedStudents, ...matchedTeachers, ...matchedCourses];
  }, [query, quickNavEntries, visibleStudents, isStaff, teachers, courses, lang, resolvedOrgType, currentRole, featureFlags?.customMenuLabels]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      setActiveIndex(0);
      return;
    }
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex((prev) => (items.length === 0 ? 0 : Math.min(prev, items.length - 1)));
  }, [items.length]);

  const handleSelectItem = (item: PaletteItem) => {
    onClose();
    if (item.kind === 'page') {
      onNavigateTab(item.tab);
      return;
    }
    if (item.kind === 'student') {
      if (onOpenStudentProfile) {
        onOpenStudentProfile(item.student);
      } else {
        onNavigateTab('students');
      }
      return;
    }
    if (item.kind === 'teacher') {
      if (onSelectTeacher) {
        onSelectTeacher(item.teacher);
      } else {
        onNavigateTab('teachers');
      }
      return;
    }
    if (item.kind === 'course') {
      if (onSelectCourse) {
        onSelectCourse(item.course);
      } else {
        onNavigateTab('courses');
      }
    }
  };

  const handleInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (items.length === 0) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (event.key === 'Enter') {
      const target = items[activeIndex];
      if (target) {
        event.preventDefault();
        handleSelectItem(target);
      }
    }
  };

  const renderIcon = (item: PaletteItem) => {
    switch (item.kind) {
      case 'page':
        return <Compass className="w-4 h-4 text-[var(--color-primary-text)]" />;
      case 'student':
        return <GraduationCap className="w-4 h-4 text-sky-700 dark:text-sky-300" />;
      case 'teacher':
        return <Users className="w-4 h-4 text-emerald-700 dark:text-emerald-300" />;
      case 'course':
        return <BookOpen className="w-4 h-4 text-indigo-700 dark:text-indigo-300" />;
    }
  };

  const kindLabel = (kind: PaletteItem['kind']) => {
    if (lang !== 'th') {
      switch (kind) {
        case 'page':
          return 'PAGE';
        case 'student':
          return orgTerms.member.toUpperCase();
        case 'teacher':
          return orgTerms.leader.split('/')[0].trim().toUpperCase();
        case 'course':
          return resolvedOrgType === 'school' ? 'COURSE' : 'PROGRAM';
      }
    }
    switch (kind) {
      case 'page':
        return 'เมนู';
      case 'student':
        return orgTerms.member;
      case 'teacher':
        return orgTerms.leader.split('/')[0].trim();
      case 'course':
        return resolvedOrgType === 'school' ? 'รายวิชา' : orgTerms.course.split('&')[0].trim();
    }
  };

  return (
    <BaseModal
      isOpen={isOpen}
      onClose={onClose}
      title={lang === 'th' ? 'ค้นหาด่วนและกระโดดข้ามเมนู (Ctrl+K)' : 'Quick Command Palette (Ctrl+K)'}
      subtitle={
        lang === 'th'
          ? `พิมพ์ชื่อเมนู 40+ รายการ ชื่อ${orgTerms.member} รหัสประจำตัว ${orgTerms.leader.split('/')[0].trim()} หรือ${orgTerms.course.split('&')[0].trim()}`
          : `Search 40+ pages, ${orgTerms.memberPlural.toLowerCase()}, ${orgTerms.leader.split('/')[0].trim().toLowerCase()}, or programs`
      }
      icon={<Search className="w-4 h-4 text-[var(--color-primary-text)]" />}
      maxWidthClass="max-w-2xl"
      bodyClassName="flex-1 min-h-0 flex flex-col overflow-hidden p-0"
      footer={
        <div className="w-full flex items-center justify-between text-[11px] text-[var(--color-text-muted)]">
          <span>↑↓ เลือกรายการ · Enter เปิดทันที · ESC ปิด</span>
          <span>{items.length} รายการ</span>
        </div>
      }
    >
      <div className="p-3 border-b border-[var(--color-border)] bg-[var(--color-card-subtle)] shrink-0">
        <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 focus-within:ring-2 focus-within:ring-[var(--color-primary)]">
          <Search className="w-4 h-4 text-[var(--color-text-muted)] shrink-0" />
          <input
            ref={inputRef}
            data-autofocus="true"
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            aria-label={lang === 'th' ? 'คำค้นหาด่วน' : 'Quick command search'}
            placeholder={
              lang === 'th'
                ? resolvedOrgType === 'school'
                  ? 'เช่น ปพ.5, เช็คชื่อ, สมุดพก, ด.ช...., ท21101...'
                  : `เช่น ลงเวลา, KPI, ทะเบียน${orgTerms.member}, ${orgTerms.course.split('&')[0].trim()}...`
                : `Type page name, ${orgTerms.member.toLowerCase()}, ${orgTerms.leader.split('/')[0].trim().toLowerCase()}, or code...`
            }
            className="w-full bg-transparent text-sm text-[var(--color-text-title)] placeholder:text-[var(--color-text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="text-xs font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer"
            >
              ล้าง
            </button>
          )}
        </div>
      </div>

      <div
        role="listbox"
        aria-label={lang === 'th' ? 'ผลลัพธ์คำสั่งและข้อมูล' : 'Command results'}
        className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1 max-h-[56dvh]"
      >
        {items.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--color-text-muted)]">
            {lang === 'th'
              ? `ไม่พบเมนูหรือข้อมูลที่ตรงกับ "${query}"`
              : `No matches found for "${query}"`}
          </div>
        ) : (
          items.map((item, idx) => {
            const isSelected = idx === activeIndex;
            return (
              <button
                key={item.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelectItem(item)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--color-primary-light)] border-[var(--color-primary)]/40 text-[var(--color-text-title)]'
                    : 'bg-transparent border-transparent hover:bg-[var(--color-card-subtle)] text-[var(--color-text-body)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] flex items-center justify-center shrink-0">
                    {renderIcon(item)}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--color-text-title)] truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-[var(--color-text-muted)] truncate">
                      {item.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="px-2 py-0.5 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] text-[10px] font-bold text-[var(--color-text-muted)]">
                    {kindLabel(item.kind)}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[var(--color-primary-text)]" />
                </div>
              </button>
            );
          })
        )}
      </div>
    </BaseModal>
  );
};
