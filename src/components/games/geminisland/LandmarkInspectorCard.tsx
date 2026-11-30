import React from 'react';
import { ArrowUpRight, CheckCircle2, Gamepad2, Info, X } from 'lucide-react';
import { DistrictIcon } from '../LifeCityDistrictPanel';
import type { LandmarkInspectorSpec } from './islandLandmarkSpecs';

interface LandmarkInspectorCardProps {
  spec: LandmarkInspectorSpec;
  onClose: () => void;
  onOpenDeepView: () => void;
}

export const LandmarkInspectorCard: React.FC<LandmarkInspectorCardProps> = ({
  spec,
  onClose,
  onOpenDeepView,
}) => {
  return (
    <aside
      aria-label={spec.nameTh}
      className="pointer-events-auto fixed z-30 inset-x-2.5 bottom-3 sm:inset-x-auto sm:right-4 sm:top-16 sm:bottom-20 sm:w-[396px] max-h-[60dvh] sm:max-h-none flex flex-col rounded-2xl bg-[#0B1222]/94 border border-white/15 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Subtle 2px top accent hairline */}
      <div
        className="h-[2px] w-full shrink-0"
        style={{ backgroundColor: spec.accentHex }}
      />

      {/* Illustrated Building Banner + Card Header */}
      <header className="relative shrink-0 h-24 sm:h-28 border-b border-white/10 bg-[#0F172A] overflow-hidden flex items-end justify-between gap-2.5 px-4 py-3">
        {spec.bannerImageUrl ? (
          <img
            src={spec.bannerImageUrl}
            alt={spec.nameTh}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B1222] via-[#0B1222]/70 to-[#0B1222]/30"
        />

        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl border border-white/25 flex items-center justify-center shrink-0 shadow-md"
            style={{
              backgroundColor: spec.accentHex,
              color: '#ffffff',
            }}
          >
            {spec.id === 'arcade' ? (
              <Gamepad2 className="w-4 h-4" />
            ) : (
              <DistrictIcon district={spec.id} className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white leading-snug truncate">
              {spec.nameTh}
            </h3>
            <p className="text-[11px] text-slate-200 leading-snug line-clamp-1 mt-0.5">
              {spec.subtitleTh}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="relative z-10 w-8 h-8 rounded-lg bg-[#0B1222]/75 hover:bg-[#0B1222] border border-white/20 text-slate-200 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors self-start"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Clean Unboxed Key Metrics Row (Tabular Numerals, No Pills) */}
      <div className="shrink-0 px-4 py-2.5 border-b border-white/10 bg-slate-950/60 grid grid-cols-3 gap-2">
        {spec.summaryMetrics.map((m) => (
          <div key={m.labelTh} className="min-w-0">
            <p className="text-[10px] text-slate-400 truncate">{m.labelTh}</p>
            <p className="text-xs font-bold text-white font-mono tabular-nums truncate mt-0.5">
              {m.valueTh}
            </p>
          </div>
        ))}
      </div>

      {/* Scrollable Capabilities + Conditions + 1-Tap Quick Actions */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.08] pb-2">
        {spec.capabilities.map((cap) => (
          <div key={cap.id} className="px-4 py-3 space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-bold text-white leading-snug">
                {cap.titleTh}
              </p>
              <span
                className={`text-[10px] font-semibold shrink-0 inline-flex items-center gap-1 ${
                  cap.met ? 'text-emerald-400' : 'text-amber-300'
                }`}
              >
                {cap.met ? (
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                ) : (
                  <Info className="w-3 h-3 shrink-0" />
                )}
                <span>{cap.met ? 'พร้อมใช้' : 'ดูเงื่อนไข'}</span>
              </span>
            </div>

            <p className="text-[11px] text-slate-300 leading-relaxed">
              {cap.effectTh}
            </p>

            <p
              className={`text-[11px] leading-snug font-mono tabular-nums ${
                cap.met ? 'text-slate-400' : 'text-amber-200/90'
              }`}
            >
              {cap.conditionTh}
            </p>

            {cap.quickActions && cap.quickActions.length > 0 && (
              <div className="pt-1.5 flex flex-wrap items-center gap-1.5">
                {cap.quickActions.map((act) => {
                  const toneClass =
                    act.tone === 'primary'
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400/40'
                      : act.tone === 'amber'
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300/50'
                        : act.tone === 'danger'
                          ? 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400/40'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-white/15';

                  return (
                    <button
                      key={act.id}
                      type="button"
                      disabled={act.disabled}
                      onClick={act.onTrigger}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed font-mono tabular-nums ${toneClass}`}
                    >
                      {act.labelTh}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Footer: Optional Full Management Expansion */}
      <footer className="shrink-0 px-4 py-2.5 border-t border-white/10 bg-[#0F172A] flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeepView}
          className="flex-1 min-h-[36px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition"
        >
          <span className="truncate">{spec.deepActionLabelTh}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
        </button>

        {spec.secondaryDeepAction && (
          <button
            type="button"
            onClick={spec.secondaryDeepAction.onTrigger}
            className="min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/12 text-slate-300 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition"
          >
            {spec.secondaryDeepAction.labelTh}
          </button>
        )}
      </footer>
    </aside>
  );
};
