import React from 'react';
import { ArrowUpRight, Award, BellRing } from 'lucide-react';
import type { Announcement, AppLanguage, Course, GradeRecord, GradingSystem, Student, UserRole } from '../../types';
import type { NavTab } from '../../components/layout/Sidebar';
import { PagedList } from '../../components/PagedList';
import { calculateStudentAcademicSummary, getRawScoreFeedback } from '../../lib/moeGrading';

interface DashboardAnnouncementsAndHonorPanelProps {
  lang: AppLanguage;
  currentRole: UserRole;
  scopedAnnouncements: Announcement[];
  topStudents: Student[];
  scopedCourses: Course[];
  scopedGrades: GradeRecord[];
  gradingSystem: GradingSystem;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardAnnouncementsAndHonorPanel: React.FC<DashboardAnnouncementsAndHonorPanelProps> = ({
  lang,
  currentRole,
  scopedAnnouncements,
  topStudents,
  scopedCourses,
  scopedGrades,
  gradingSystem,
  onNavigate,
}) => {
  return (
    <div className="space-y-4 animate-in fade-in duration-150">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 saas-card min-w-0 overflow-hidden">
          <div className="saas-card-header">
            <div className="flex items-center gap-2 min-w-0">
              <BellRing className="w-4 h-4 text-[var(--color-primary)] shrink-0" />
              <h2 className="type-section-title">
                {lang === 'th' ? 'ข่าวสารและประกาศโรงเรียน' : 'Official School Announcements'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="type-meta font-semibold text-[var(--color-primary-text)] hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
            >
              <span>{lang === 'th' ? 'ทั้งหมด' : 'All'}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="saas-card-body divide-y divide-[var(--color-border)]">
            <PagedList
              items={scopedAnnouncements}
              pageSize={3}
              renderItem={(item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="type-card-title">{item.title}</span>
                    <span className="type-meta">{item.publishedAt}</span>
                  </div>
                  <p className="type-body text-[var(--color-text-body)] line-clamp-2">{item.content}</p>
                  <div className="type-meta flex flex-wrap items-center gap-1.5">
                    <span>{item.author}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[var(--color-primary-text)]">{item.authorRole}</span>
                  </div>
                </div>
              )}
            />
          </div>
        </div>

        {currentRole !== 'student' && (
          <div className="saas-card min-w-0 overflow-hidden">
            <div className="saas-card-header">
              <div className="flex items-center gap-2 min-w-0">
                <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <h2 className="type-section-title">{lang === 'th' ? 'ผลการเรียนดีเด่น' : 'Honor Roll'}</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('gradebook')}
                className="type-meta font-semibold text-[var(--color-primary-text)] hover:underline inline-flex items-center gap-0.5 cursor-pointer shrink-0"
              >
                <span>{lang === 'th' ? 'สมุดคะแนน' : 'Gradebook'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="saas-card-body divide-y divide-[var(--color-border)]">
              <PagedList
                items={topStudents}
                pageSize={3}
                renderItem={(st, idx) => (
                  <div key={st.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-5 text-center type-meta font-bold shrink-0">#{idx + 1}</div>
                      <img
                        src={st.avatarUrl}
                        alt={st.firstNameEn}
                        className="w-8 h-8 rounded-full object-cover border border-[var(--color-border)] shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="type-card-title truncate">
                          {lang === 'th' ? `${st.firstNameTh} ${st.lastNameTh}` : `${st.firstNameEn} ${st.lastNameEn}`}
                        </div>
                        <div className="type-meta truncate">
                          {lang === 'th' ? `ชั้น ${st.gradeLevel} ${st.room}` : `Grade ${st.gradeLevel} / ${st.room}`}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      {(() => {
                        const summary = calculateStudentAcademicSummary({
                          student: st,
                          courses: scopedCourses,
                          grades: scopedGrades,
                          gradingSystem,
                        });
                        if (summary.hideGpaCalculations) {
                          const feedback = getRawScoreFeedback(summary.averageRawScore);
                          return (
                            <>
                              <div className="type-label font-bold text-emerald-700 dark:text-emerald-300 font-mono">
                                {summary.averageRawScore !== null ? `${summary.averageRawScore}%` : 'รายปี'}
                              </div>
                              <div className="type-meta">
                                {summary.averageRawScore !== null ? feedback.labelTh : 'ประเมินรายปี'}
                              </div>
                            </>
                          );
                        }
                        const hasRealGpa = summary.hasRecordedGrades && summary.gpax !== null;
                        const effectiveGpa = hasRealGpa && summary.gpax !== null ? summary.gpax : 0;
                        return (
                          <>
                            <div className="type-label font-bold text-[var(--color-primary-text)] font-mono tabular-nums">
                              {hasRealGpa ? effectiveGpa.toFixed(2) : '—'}
                            </div>
                            <div className="type-meta">{hasRealGpa ? 'GPAX ปพ.5' : 'ยังไม่ตัดเกรด'}</div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
