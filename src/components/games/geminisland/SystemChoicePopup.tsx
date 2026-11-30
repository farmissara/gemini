import React, { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { CityLifeEvent } from '../../../lib/lifeCityEngine';
import { farmAudio } from '../../../lib/farmAudioEngine';

interface SystemChoicePopupProps {
  event: CityLifeEvent;
  day: number;
  currentCoins: number;
  onSelectOption: (optionId: string) => void;
  onDismiss?: () => void;
}

const CHOICE_LETTERS = ['A', 'B', 'C', 'D'] as const;

function buildOutcomeSummary(opt: CityLifeEvent['options'][number]): string[] {
  const parts: string[] = [];
  if (opt.coinDelta !== 0) {
    parts.push(`${opt.coinDelta > 0 ? '+' : ''}${opt.coinDelta.toLocaleString()} เหรียญ`);
  }
  if (opt.energyDelta) {
    parts.push(`${opt.energyDelta > 0 ? '+' : ''}${opt.energyDelta} พลังงาน`);
  }
  if (opt.healthDelta) {
    parts.push(`${opt.healthDelta > 0 ? '+' : ''}${opt.healthDelta} สุขภาพ`);
  }
  if (opt.happinessDelta) {
    parts.push(`${opt.happinessDelta > 0 ? '+' : ''}${opt.happinessDelta} ความสุข`);
  }
  if (opt.stressDelta) {
    parts.push(`${opt.stressDelta > 0 ? '+' : ''}${opt.stressDelta} เครียด`);
  }
  if (opt.creditDelta) {
    parts.push(`${opt.creditDelta > 0 ? '+' : ''}${opt.creditDelta} เครดิต`);
  }
  if (opt.karmaDelta) {
    parts.push(`${opt.karmaDelta > 0 ? '+' : ''}${opt.karmaDelta} แต้มบุญ`);
  }
  return parts;
}

export const SystemChoicePopup: React.FC<SystemChoicePopupProps> = ({
  event,
  day,
  currentCoins,
  onSelectOption,
  onDismiss,
}) => {
  useEffect(() => {
    farmAudio.playSfx('systemDing');
  }, [event.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="system-choice-title"
      className="fixed inset-0 z-50 bg-slate-950/28 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
    >
      <div className="relative max-w-md w-full max-h-[92%] flex flex-col rounded-3xl bg-slate-950/52 backdrop-blur-md border border-cyan-300/40 shadow-[0_14px_44px_rgba(8,145,178,0.22)] text-white overflow-hidden">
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
          className="h-0.5 w-full shrink-0 bg-gradient-to-r from-cyan-300/80 via-sky-200/90 to-amber-300/80"
        />

        {/* System Header */}
        <header className="shrink-0 px-4 pt-3 pb-2.5 sm:px-5 sm:pt-4 sm:pb-3 border-b border-white/15 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-cyan-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                หน้าต่างระบบ · {event.categoryTh} · วันที่ {day}
              </span>
            </div>
            <h3
              id="system-choice-title"
              className="text-sm sm:text-lg font-black text-white leading-snug mt-0.5 text-balance [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
            >
              {event.titleTh}
            </h3>
          </div>

          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="พับหน้าต่างระบบ"
              title="พับหน้าต่างระบบ"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white/85 flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </header>

        {/* Scrollable Story Prompt + A/B/C Choices */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 sm:px-5 sm:py-4 space-y-2.5 sm:space-y-3.5">
          <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{event.descTh}</p>

          <div className="space-y-2.5">
            {event.options.map((opt, idx) => {
              const letter = CHOICE_LETTERS[idx] ?? String(idx + 1);
              const needsCoins = opt.coinDelta < 0 ? Math.abs(opt.coinDelta) : 0;
              const cannotAfford = needsCoins > 0 && currentCoins < needsCoins;
              const outcomes = buildOutcomeSummary(opt);

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={cannotAfford}
                  onClick={() => onSelectOption(opt.id)}
                  className={`group w-full p-3 rounded-2xl border text-left transition flex items-start gap-3 ${
                    cannotAfford
                      ? 'bg-white/5 border-white/10 opacity-50 cursor-not-allowed'
                      : 'bg-white/10 hover:bg-cyan-400/18 border-white/20 hover:border-cyan-300/60 cursor-pointer active:scale-[0.99]'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-xl border font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition ${
                      cannotAfford
                        ? 'bg-white/10 border-white/15 text-white/50'
                        : 'bg-cyan-400/20 group-hover:bg-cyan-300 group-hover:text-slate-950 border-cyan-300/45 text-cyan-200'
                    }`}
                  >
                    {letter}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs sm:text-sm font-black text-white leading-snug">
                      {opt.labelTh}
                    </p>
                    <p className="text-[11px] text-slate-200/85 leading-snug">{opt.hintTh}</p>

                    {outcomes.length > 0 && (
                      <p className="text-[10.5px] font-mono font-bold text-amber-200/95 tabular-nums pt-0.5">
                        ผลลัพธ์: {outcomes.join(' · ')}
                      </p>
                    )}

                    {cannotAfford && (
                      <p className="text-[10.5px] font-bold text-rose-300 font-mono tabular-nums">
                        เงินสดไม่พอ (ต้องมี {needsCoins.toLocaleString()} เหรียญ)
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
