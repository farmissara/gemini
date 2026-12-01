import React, { useEffect, useState } from 'react';
import { CheckCircle2, Gem, Sparkles, X, XCircle } from 'lucide-react';
import type { QuizQuestion } from '../../../types';
import { farmAudio } from '../../../lib/farmAudioEngine';
import { STRAND_META_MAP, type IslandTreasureChestDef } from './islandActivitiesData';

interface TreasureQuizPopupProps {
  chest: IslandTreasureChestDef;
  question: QuizQuestion;
  day: number;
  alreadyOpened: boolean;
  landscapeLayout: boolean;
  onSubmitAnswer: (isCorrect: boolean) => void;
  onClose: () => void;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const TreasureQuizPopup: React.FC<TreasureQuizPopupProps> = ({
  chest,
  question,
  day,
  alreadyOpened,
  landscapeLayout,
  onSubmitAnswer,
  onClose,
}) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedIdx(null);
    farmAudio.playSfx('systemDing');
  }, [chest.id, question.id]);

  const strandMeta = STRAND_META_MAP[chest.strand];
  const hasAnswered = selectedIdx !== null;
  const isCorrect = hasAnswered && selectedIdx === question.correctIndex;

  const handleChoose = (idx: number) => {
    if (hasAnswered || alreadyOpened) return;
    setSelectedIdx(idx);
    const correct = idx === question.correctIndex;
    farmAudio.playSfx(correct ? 'levelUp' : 'weed');
    onSubmitAnswer(correct);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="treasure-quiz-title"
      className={`lifetown-treasure-quiz fixed inset-0 z-50 bg-slate-950/28 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4 ${
        landscapeLayout ? 'lifetown-treasure-quiz-landscape' : ''
      }`}
    >
      <div className="lifetown-treasure-quiz-dialog relative max-w-md w-full max-h-[92%] flex flex-col rounded-3xl bg-slate-950/52 backdrop-blur-md border border-cyan-300/40 shadow-[0_14px_44px_rgba(8,145,178,0.24)] text-white overflow-hidden">
        {/* Holographic Corner Brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-cyan-300/80 rounded-tl-md"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-cyan-300/80 rounded-tr-md"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-300/75 rounded-bl-md"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-300/75 rounded-br-md"
        />

        {/* Hairline Top Glow */}
        <div
          aria-hidden="true"
          className="h-0.5 w-full shrink-0 bg-gradient-to-r from-amber-300/85 via-cyan-300/90 to-emerald-300/80"
        />

        {/* System Header */}
        <header className="lifetown-treasure-quiz-header shrink-0 px-4 pt-3 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 border-b border-white/15 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                หน้าต่างระบบ · เปิดกรุสมบัติ · สาระ{strandMeta?.nameTh || question.subject} (
                {strandMeta?.code || '8 สาระ'}) · วันที่ {day}
              </span>
            </div>
            <h3
              id="treasure-quiz-title"
              className="text-sm sm:text-lg font-black text-white leading-snug mt-0.5 text-balance [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
            >
              {chest.titleTh}
            </h3>
            <p className="text-[11px] text-slate-200/85 truncate mt-0.5">
              {question.subject} · {question.gradeLevel} · {chest.locationHintTh}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างกรุสมบัติ"
            title="ปิดหน้าต่างกรุสมบัติ"
            className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white/85 flex items-center justify-center shrink-0 cursor-pointer transition"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Scrollable Question + Choices + Explanation */}
        <div className="lifetown-treasure-quiz-body flex-1 min-h-0 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4 flex flex-col gap-2.5 sm:gap-3.5">
          {/* Reward Preview Strip */}
          <div className="lifetown-treasure-quiz-reward rounded-2xl bg-white/10 border border-white/15 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono font-bold tabular-nums">
            <span className="text-cyan-200 font-sans font-bold">รางวัลเมื่อตอบถูก:</span>
            <span className="inline-flex items-center gap-2 text-amber-200">
              <span>+{chest.rewardCoins}🪙</span>
              <span>·</span>
              <span className="text-emerald-200">+{chest.rewardXp} XP</span>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 text-sky-200">
                +1 <Gem className="w-3 h-3 inline" />
              </span>
            </span>
          </div>

          {alreadyOpened && !hasAnswered && (
            <div className="rounded-2xl bg-amber-400/15 border border-amber-300/40 px-3 py-2 text-xs text-amber-100 font-bold">
              คุณเปิดกรุสมบัตินี้ไปแล้วในวันนี้ รอขึ้นวันใหม่เพื่อรับคำถามและรางวัลรอบถัดไป
            </div>
          )}

          {/* Question Stem */}
          <p className="lifetown-treasure-quiz-question text-xs sm:text-sm font-bold text-white leading-relaxed">
            {question.questionTh}
          </p>

          {/* A / B / C / D Options */}
          <div className="lifetown-treasure-quiz-options flex flex-col gap-2">
            {question.options.map((optText, idx) => {
              const letter = CHOICE_LETTERS[idx] ?? String(idx + 1);
              const isChosen = selectedIdx === idx;
              const isAnswer = idx === question.correctIndex;

              let rowClass =
                'bg-white/10 hover:bg-cyan-400/18 border-white/20 hover:border-cyan-300/60 cursor-pointer active:scale-[0.99]';
              let badgeClass =
                'bg-cyan-400/20 group-hover:bg-cyan-300 group-hover:text-slate-950 border-cyan-300/45 text-cyan-200';

              if (hasAnswered) {
                if (isAnswer) {
                  rowClass = 'bg-emerald-400/25 border-emerald-300/70 cursor-default';
                  badgeClass = 'bg-emerald-400 text-slate-950 border-emerald-200';
                } else if (isChosen) {
                  rowClass = 'bg-rose-500/25 border-rose-300/70 cursor-default';
                  badgeClass = 'bg-rose-400 text-slate-950 border-rose-200';
                } else {
                  rowClass = 'bg-white/5 border-white/10 opacity-55 cursor-default';
                  badgeClass = 'bg-white/10 border-white/15 text-white/50';
                }
              } else if (alreadyOpened) {
                rowClass = 'bg-white/5 border-white/10 opacity-55 cursor-not-allowed';
                badgeClass = 'bg-white/10 border-white/15 text-white/50';
              }

              return (
                <button
                  key={`${question.id}-opt-${idx}`}
                  type="button"
                  disabled={hasAnswered || alreadyOpened}
                  onClick={() => handleChoose(idx)}
                  className={`lifetown-treasure-quiz-option group w-full p-3 rounded-2xl border text-left transition flex items-start gap-3 ${rowClass}`}
                >
                  <span
                    className={`lifetown-treasure-quiz-option-letter w-7 h-7 rounded-xl border font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition ${badgeClass}`}
                  >
                    {letter}
                  </span>
                  <span className="lifetown-treasure-quiz-option-copy min-w-0 flex-1 text-xs sm:text-sm font-bold text-white leading-snug pt-0.5">
                    {optText}
                  </span>
                  {hasAnswered && isAnswer && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0 mt-1" />
                  )}
                  {hasAnswered && isChosen && !isAnswer && (
                    <XCircle className="w-4 h-4 text-rose-300 shrink-0 mt-1" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Post-Answer Feedback & Explanation */}
          {hasAnswered && (
            <div
              className={`rounded-2xl border p-3.5 space-y-2 ${
                isCorrect
                  ? 'bg-emerald-500/20 border-emerald-300/55'
                  : 'bg-amber-500/18 border-amber-300/55'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span>ถูกต้อง! ปลดล็อกกรุสมบัติสำเร็จ</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                      <span>เกือบถูกแล้ว! ได้รับโบนัสทบทวนความรู้ +8 XP</span>
                    </>
                  )}
                </span>
              </div>
              {question.explanationTh && (
                <p className="text-xs text-slate-100/90 leading-relaxed">
                  เฉลย: {question.explanationTh}
                </p>
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-9 rounded-xl bg-cyan-400/85 hover:bg-cyan-300 text-slate-950 text-xs font-black flex items-center justify-center cursor-pointer transition"
              >
                รับทราบ / ปิดหน้าต่าง
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
