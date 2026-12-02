import React from 'react';
import { Award, Coins, Gem, Sparkles, Zap } from 'lucide-react';

export interface RewardBurstItem {
  id: string;
  titleTh: string;
  coins?: number;
  xp?: number;
  gems?: number;
  energy?: number;
  comboStreak?: number;
  isLevelUp?: boolean;
}

export interface RewardBurstOverlayProps {
  items: RewardBurstItem[];
}

export const RewardBurstOverlay: React.FC<RewardBurstOverlayProps> = ({ items }) => {
  if (items.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 sm:top-20 z-[55] flex flex-col items-center gap-1.5 px-3"
    >
      {items.slice(-3).map((item) => (
        <div
          key={item.id}
          className={`kid-reward-float flex items-center gap-2 px-3.5 py-2 rounded-2xl border shadow-xl backdrop-blur-md text-xs font-black ${
            item.isLevelUp
              ? 'bg-gradient-to-r from-amber-500/95 via-yellow-400/95 to-orange-500/95 border-white/80 text-slate-950'
              : 'bg-slate-950/88 border-cyan-300/60 text-white'
          }`}
        >
          {item.isLevelUp ? (
            <Award className="w-4 h-4 text-slate-950 shrink-0" />
          ) : (
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
          )}

          {(item.comboStreak || 0) >= 2 && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-mono font-black shrink-0 tabular-nums">
              x{item.comboStreak}
            </span>
          )}

          <span className="truncate max-w-[180px] sm:max-w-[260px]">{item.titleTh}</span>

          <div className="flex items-center gap-1.5 shrink-0 font-mono tabular-nums">
            {(item.coins || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-amber-400/20 text-amber-200">
                <Coins className="w-3 h-3 text-amber-300" />
                +{item.coins}
              </span>
            )}
            {(item.xp || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-sky-400/20 text-sky-200">
                +{item.xp} XP
              </span>
            )}
            {(item.gems || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-cyan-400/20 text-cyan-200">
                <Gem className="w-3 h-3 text-cyan-300" />
                +{item.gems}
              </span>
            )}
            {(item.energy || 0) > 0 && (
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-lg bg-emerald-400/20 text-emerald-200">
                <Zap className="w-3 h-3 text-emerald-300" />
                +{item.energy}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
