import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Play,
  Sparkles,
  Target,
  Users,
} from 'lucide-react';
import type {
  CurriculumMission,
  CurriculumMissionProgress,
} from '../../types';
import {
  completeCurriculumMission,
  loadCurriculumMissions,
  loadMissionProgress,
} from '../../lib/curriculumMissionStore';

interface CurriculumMissionCenterProps {
  schoolId: string;
  userId: string;
  studentName: string;
  isStaff: boolean;
  onOpenMission?: (targetAppTab?: string) => void;
  onReward?: (exp: number, gems: number) => void;
}

export const CurriculumMissionCenter: React.FC<CurriculumMissionCenterProps> = ({
  schoolId,
  userId,
  studentName,
  isStaff,
  onOpenMission,
  onReward,
}) => {
  const [missions, setMissions] = useState<CurriculumMission[]>([]);
  const [progress, setProgress] = useState<CurriculumMissionProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      loadCurriculumMissions(schoolId),
      loadMissionProgress(schoolId, userId),
    ]).then(([nextMissions, nextProgress]) => {
      if (!active) return;
      setMissions(nextMissions);
      setProgress(nextProgress);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [schoolId, userId]);

  const progressByMission = useMemo(
    () => new Map(progress.map((item) => [item.missionId, item])),
    [progress]
  );

  const classSummary = useMemo(() => {
    const completed = progress.filter((item) => item.status === 'completed').length;
    const averageScore = progress.length
      ? Math.round(progress.reduce((sum, item) => sum + item.score, 0) / progress.length)
      : 0;
    return { completed, averageScore, active: progress.length };
  }, [progress]);

  const handleStart = (mission: CurriculumMission) => {
    onOpenMission?.(mission.targetAppTab);
  };

  const handleReportScore = async (mission: CurriculumMission) => {
    setWorkingId(mission.id);
    setNotice('');
    try {
      const result = await completeCurriculumMission({
        schoolId,
        missionId: mission.id,
        score: mission.targetScore,
        evidenceUrls: [],
      });
      setProgress((prev) => [
        ...prev.filter((item) => item.missionId !== mission.id),
        {
          missionId: mission.id,
          userId,
          status: result.completed ? 'completed' : 'in_progress',
          score: result.score,
          attempts: 1,
          evidenceUrls: [],
          completedAt: result.completed ? new Date().toISOString() : undefined,
        },
      ]);
      if (result.completed) {
        onReward?.(result.expReward, result.gemsReward);
      }
      setNotice(
        result.completed
          ? `ภารกิจสำเร็จ รับ +${result.expReward} EXP และ +${result.gemsReward} เพชร`
          : 'บันทึกผลลัพธ์แล้ว ยังต้องทำคะแนนเพิ่ม'
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'ไม่สามารถบันทึกภารกิจได้');
    } finally {
      setWorkingId(null);
    }
  };

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 text-sm">
        กำลังโหลดภารกิจหลักสูตร...
      </div>
    );
  }

  return (
    <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 sm:p-5 space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black text-[var(--color-text-title)]">
              ภารกิจหลักสูตร & ความก้าวหน้า
            </h2>
            <p className="text-xs text-[var(--color-text-muted)] truncate">
              {isStaff ? 'รายงานภาพรวมสำหรับครูและผู้ดูแล' : `เส้นทางการเรียนของ ${studentName}`}
            </p>
          </div>
        </div>
        {isStaff && (
          <div className="flex items-center gap-2 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] px-2.5 py-1.5">
              <Users className="w-3.5 h-3.5" /> กำลังทำ {classSummary.active}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-emerald-300/50 px-2.5 py-1.5 text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" /> สำเร็จ {classSummary.completed}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-amber-300/50 px-2.5 py-1.5 text-amber-700">
              <Target className="w-3.5 h-3.5" /> เฉลี่ย {classSummary.averageScore}%
            </span>
          </div>
        )}
      </header>

      {notice && (
        <p className="rounded-xl border border-sky-300/40 bg-sky-500/8 px-3 py-2 text-xs text-sky-700">
          {notice}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {missions.map((mission) => {
          const item = progressByMission.get(mission.id);
          const completed = item?.status === 'completed';
          const inProgress = item?.status === 'in_progress';
          return (
            <article
              key={mission.id}
              className={`rounded-2xl border p-3.5 space-y-3 ${
                completed
                  ? 'border-emerald-300/50 bg-emerald-500/8'
                  : 'border-[var(--color-border)] bg-[var(--color-card-subtle)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-sky-600">
                    <BookOpen className="w-3.5 h-3.5" />
                    {mission.gradeLevel} · {mission.subject}
                  </div>
                  <h3 className="mt-1 text-sm font-black text-[var(--color-text-title)] leading-snug">
                    {mission.titleTh}
                  </h3>
                </div>
                {completed ? (
                  <span className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </span>
                ) : (
                  <span className="w-8 h-8 rounded-xl border border-amber-300/60 bg-amber-400/10 text-amber-700 flex items-center justify-center shrink-0">
                    {inProgress ? <Clock3 className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                  </span>
                )}
              </div>

              <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
                {mission.descriptionTh}
              </p>

              <div className="flex flex-wrap items-center gap-1.5">
                {mission.skillTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-1 rounded-lg border border-[var(--color-border)] text-[10px] font-bold"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                <span className="inline-flex items-center gap-1 text-amber-700">
                  <Award className="w-3.5 h-3.5" />
                  +{mission.expReward} EXP · +{mission.gemsReward} เพชร
                </span>
                <span className="text-[var(--color-text-muted)]">
                  เป้า {mission.targetScore}% · ผลล่าสุด {item?.score ?? 0}%
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStart(mission)}
                  className="h-9 flex-1 rounded-xl bg-sky-500 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  เปิดภารกิจ
                </button>
                {!isStaff && (
                  <button
                    type="button"
                    disabled={workingId === mission.id || completed}
                    onClick={() => void handleReportScore(mission)}
                    className="h-9 px-3 rounded-xl border border-emerald-300/60 text-emerald-700 text-xs font-black disabled:opacity-50 cursor-pointer"
                  >
                    {completed ? 'สำเร็จ' : 'รายงานผล'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
