import React from 'react';
import { Calculator, CheckCircle2, RotateCcw } from 'lucide-react';

export interface CourseScoreWeights {
  midterm: number;
  final: number;
  assignment: number;
  quiz: number;
}

export const DEFAULT_SCORE_WEIGHTS: CourseScoreWeights = {
  midterm: 30,
  final: 40,
  assignment: 20,
  quiz: 10,
};

export const OBEC_WEIGHT_PRESETS: Array<{ id: string; label: string; weights: CourseScoreWeights }> = [
  { id: '60_40', label: 'มาตรฐานระบบ 60:40', weights: { midterm: 30, final: 40, assignment: 20, quiz: 10 } },
  { id: '70_30', label: 'เกณฑ์ สพฐ. 70:30', weights: { midterm: 25, final: 30, assignment: 30, quiz: 15 } },
  { id: '80_20', label: 'เน้นชิ้นงาน/ปฏิบัติ 80:20', weights: { midterm: 20, final: 20, assignment: 45, quiz: 15 } },
  { id: '50_50', label: 'เน้นสอบวัดผล 50:50', weights: { midterm: 25, final: 50, assignment: 15, quiz: 10 } },
];

interface GradebookWeightConfigPanelProps {
  activeCourseWeights: CourseScoreWeights;
  normalizedWeightPercents: {
    duringTerm: number;
    final: number;
    midterm: number;
    assignment: number;
    quiz: number;
  };
  weightSum: number;
  isDefaultCourseWeights: boolean;
  weightSimulationSummary: {
    liveAvgGpa: number;
    gpaDelta: number;
    passRate: number;
    changedCount: number;
    totalRows: number;
  };
  onUpdateWeights: (weights: CourseScoreWeights) => void;
  onNormalizeWeightsTo100: () => void;
  onApplyWeightsToCourseGrades: () => void;
}

export const GradebookWeightConfigPanel: React.FC<GradebookWeightConfigPanelProps> = ({
  activeCourseWeights,
  normalizedWeightPercents,
  weightSum,
  isDefaultCourseWeights,
  weightSimulationSummary,
  onUpdateWeights,
  onNormalizeWeightsTo100,
  onApplyWeightsToCourseGrades,
}) => {
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card-subtle)] p-3 space-y-2.5 text-xs print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Calculator className="w-4 h-4 text-[var(--color-primary-text)] shrink-0" />
          <h3 className="font-bold text-[var(--color-text-title)]">
            คำนวณเกรดอัตโนมัติตามเกณฑ์ สพฐ. (ปรับค่าน้ำหนักแบบ Real-time)
          </h3>
          <span className="text-[11px] font-mono font-semibold text-[var(--color-primary-text)] tabular-nums">
            สัดส่วน ระหว่างภาค {normalizedWeightPercents.duringTerm}% : ปลายภาค {normalizedWeightPercents.final}%
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {OBEC_WEIGHT_PRESETS.map((preset) => {
            const isPresetActive =
              activeCourseWeights.midterm === preset.weights.midterm &&
              activeCourseWeights.final === preset.weights.final &&
              activeCourseWeights.assignment === preset.weights.assignment &&
              activeCourseWeights.quiz === preset.weights.quiz;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onUpdateWeights(preset.weights)}
                className={`px-2 py-1 rounded-md border text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                  isPresetActive
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-text-body)] hover:bg-[var(--color-primary-light)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
          {!isDefaultCourseWeights && (
            <button
              type="button"
              onClick={() => onUpdateWeights(DEFAULT_SCORE_WEIGHTS)}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] text-[11px] font-semibold text-[var(--color-text-muted)] hover:text-[var(--color-text-title)] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" />
              <span>ค่าเริ่มต้น</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {[
          { key: 'midterm' as const, label: 'สอบกลางภาค (Midterm)', maxRaw: 30 },
          { key: 'final' as const, label: 'สอบปลายภาค (Final)', maxRaw: 40 },
          { key: 'assignment' as const, label: 'งาน/ชิ้นงาน (Assignment)', maxRaw: 20 },
          { key: 'quiz' as const, label: 'ทดสอบย่อย (Quiz)', maxRaw: 10 },
        ].map((item) => {
          const rawW = activeCourseWeights[item.key];
          const normPct = normalizedWeightPercents[item.key];
          return (
            <div
              key={item.key}
              className="rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-2.5 py-2 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-[var(--color-text-title)] truncate">{item.label}</span>
                <span className="font-mono text-[11px] font-bold text-[var(--color-primary-text)] tabular-nums shrink-0">
                  {normPct}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={5}
                  aria-label={`น้ำหนักคะแนน${item.label}`}
                  value={rawW}
                  onChange={(e) =>
                    onUpdateWeights({
                      ...activeCourseWeights,
                      [item.key]: Number(e.target.value),
                    })
                  }
                  className="w-full accent-[var(--color-primary)] cursor-pointer"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  aria-label={`กรอกน้ำหนักคะแนน${item.label}`}
                  value={rawW}
                  onChange={(e) =>
                    onUpdateWeights({
                      ...activeCourseWeights,
                      [item.key]: Number(e.target.value),
                    })
                  }
                  className="w-12 px-1 py-0.5 text-center rounded border border-[var(--color-border)] bg-[var(--color-card-subtle)] font-mono text-xs font-bold text-[var(--color-text-title)] tabular-nums"
                />
              </div>
              <div className="text-[10px] text-[var(--color-text-muted)]">
                คะแนนดิบเต็ม {item.maxRaw} · คิดเป็น {normPct}% ของเกรดรวม
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--color-border)]">
        <div className="flex flex-wrap items-center gap-3 text-[11px] tabular-nums">
          {weightSum !== 100 && (
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 font-semibold">
              ผลรวมน้ำหนัก = {weightSum} (ระบบปรับสัดส่วนเป็น 100% อัตโนมัติ)
              <button type="button" onClick={onNormalizeWeightsTo100} className="underline font-bold cursor-pointer">
                ปรับรวมเป็น 100
              </button>
            </span>
          )}
          <span className="text-[var(--color-text-muted)]">
            GPA เฉลี่ย Real-time:{' '}
            <strong className="font-mono text-[var(--color-text-title)]">
              {weightSimulationSummary.liveAvgGpa.toFixed(2)}
            </strong>
            {weightSimulationSummary.gpaDelta !== 0 && (
              <span
                className={`ml-1 font-mono font-bold ${
                  weightSimulationSummary.gpaDelta > 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                ({weightSimulationSummary.gpaDelta > 0 ? '+' : ''}
                {weightSimulationSummary.gpaDelta.toFixed(2)})
              </span>
            )}
          </span>
          <span className="text-[var(--color-text-muted)]">
            อัตราผ่านเกณฑ์:{' '}
            <strong className="font-mono text-emerald-700 dark:text-emerald-300">
              {weightSimulationSummary.passRate}%
            </strong>
          </span>
          <span className="text-[var(--color-text-muted)]">
            เปลี่ยนแปลง:{' '}
            <strong className="font-mono text-[var(--color-primary-text)]">
              {weightSimulationSummary.changedCount}/{weightSimulationSummary.totalRows} คน
            </strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={weightSimulationSummary.changedCount === 0}
            onClick={onApplyWeightsToCourseGrades}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-45 text-white text-[11px] font-bold cursor-pointer transition whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>
              {weightSimulationSummary.changedCount > 0
                ? `บันทึกผลตัดเกรด Real-time (${weightSimulationSummary.changedCount} คน)`
                : 'ผลเกรดตรงตามน้ำหนักแล้ว'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
