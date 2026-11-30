import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Gamepad2, Info, X } from 'lucide-react';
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
  const [viewMode, setViewMode] = useState<'actions' | 'details'>('actions');
  const [expandedCapIds, setExpandedCapIds] = useState<Record<string, boolean>>({});

  const toggleCapDetail = (capId: string) => {
    setExpandedCapIds((prev) => ({ ...prev, [capId]: !prev[capId] }));
  };

  return (
    <aside
      aria-label={spec.nameTh}
      className="pointer-events-auto fixed z-30 inset-x-2.5 bottom-3 sm:inset-x-auto sm:right-4 sm:top-16 sm:bottom-auto sm:w-[356px] max-h-[62dvh] sm:max-h-[calc(100dvh-6rem)] flex flex-col rounded-2xl bg-[#0B1222]/95 border border-white/15 shadow-2xl overflow-hidden text-slate-100"
    >
      {/* Subtle 2px top accent hairline */}
      <div
        className="h-[2px] w-full shrink-0"
        style={{ backgroundColor: spec.accentHex }}
      />

      {/* Compact Illustrated Building Header */}
      <header className="relative shrink-0 h-20 border-b border-white/10 bg-[#0F172A] overflow-hidden flex items-end justify-between gap-2.5 px-4 py-2.5">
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
          className="absolute inset-0 bg-gradient-to-t from-[#0B1222] via-[#0B1222]/75 to-[#0B1222]/30"
        />

        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-lg border border-white/25 flex items-center justify-center shrink-0 shadow-md"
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
            <p className="text-[11px] text-slate-300 leading-snug truncate">
              {spec.subtitleTh}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="relative z-10 w-7 h-7 rounded-lg bg-[#0B1222]/80 hover:bg-[#0B1222] border border-white/20 text-slate-200 hover:text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors self-start"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Clean Unboxed Key Metrics Row */}
      <div className="shrink-0 px-4 py-2.5 border-b border-white/10 bg-[#0D1528] grid grid-cols-3 gap-2">
        {spec.summaryMetrics.map((m) => (
          <div key={m.labelTh} className="min-w-0">
            <p className="text-[10px] text-slate-400 truncate">{m.labelTh}</p>
            <p className="text-xs font-bold text-white font-mono tabular-nums truncate mt-0.5">
              {m.valueTh}
            </p>
          </div>
        ))}
      </div>

      {/* Minimal Segmented View Toggle (Quick Actions vs Full Rules) */}
      <div className="shrink-0 px-4 py-2 border-b border-white/[0.08] bg-[#0B1222] flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="รูปแบบการแสดงข้อมูลอาคาร"
          className="inline-flex items-center p-0.5 rounded-lg bg-slate-900/90 border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'actions'}
            onClick={() => setViewMode('actions')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'actions'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            คำสั่งด่วน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'details'}
            onClick={() => setViewMode('details')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'details'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            เงื่อนไข & คู่มือ
          </button>
        </div>

        <span className="text-[10.5px] text-slate-400 font-mono tabular-nums whitespace-nowrap">
          {spec.capabilities.length} รายการ
        </span>
      </div>

      {/* Scrollable Clean Action Rows */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-white/[0.07]">
        {spec.capabilities.map((cap) => {
          const showFullCap = viewMode === 'details' || Boolean(expandedCapIds[cap.id]);
          const hasActions = Boolean(cap.quickActions && cap.quickActions.length > 0);

          return (
            <div key={cap.id} className="px-4 py-2.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-white leading-snug">
                    {cap.titleTh}
                  </p>
                  {!cap.met && !showFullCap && (
                    <p className="text-[10.5px] text-amber-300/90 mt-0.5 truncate">
                      {cap.conditionTh.replace(/^เงื่อนไข:\s*/, '')}
                    </p>
                  )}
                </div>

                {viewMode === 'actions' && (
                  <button
                    type="button"
                    onClick={() => toggleCapDetail(cap.id)}
                    aria-expanded={showFullCap}
                    aria-label={showFullCap ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียดและเงื่อนไข'}
                    title={showFullCap ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียดและเงื่อนไข'}
                    className="h-6 px-1.5 rounded-md text-[10.5px] text-slate-400 hover:text-white hover:bg-white/[0.08] inline-flex items-center gap-0.5 shrink-0 cursor-pointer transition-colors"
                  >
                    <Info className="w-3 h-3" />
                    {showFullCap ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>

              {showFullCap && (
                <div className="space-y-1 text-[11px] leading-relaxed">
                  <p className="text-slate-300">{cap.effectTh}</p>
                  <p
                    className={`font-mono tabular-nums text-[10.5px] ${
                      cap.met ? 'text-slate-400' : 'text-amber-300/95'
                    }`}
                  >
                    {cap.conditionTh}
                  </p>
                </div>
              )}

              {hasActions && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {cap.quickActions!.map((act) => {
                    const toneClass = act.disabled
                      ? 'bg-slate-900/80 text-slate-400 border-white/10'
                      : act.tone === 'primary'
                        ? 'bg-indigo-500 hover:bg-indigo-400 text-white border-indigo-400/50'
                        : act.tone === 'amber'
                          ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-300/60'
                          : act.tone === 'danger'
                            ? 'bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border-rose-400/40'
                            : 'bg-white/[0.07] hover:bg-white/[0.14] text-slate-100 border-white/15';

                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.disabled}
                        onClick={act.onTrigger}
                        className={`min-h-[30px] px-3 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed font-mono tabular-nums ${toneClass}`}
                      >
                        {act.labelTh}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Clean Single-Row Footer */}
      <footer className="shrink-0 px-4 py-2.5 border-t border-white/10 bg-[#0D1528] flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeepView}
          className="flex-1 min-h-[36px] px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <span className="truncate">{spec.deepActionLabelTh}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-cyan-300" />
        </button>

        {spec.secondaryDeepAction && (
          <button
            type="button"
            onClick={spec.secondaryDeepAction.onTrigger}
            className="min-h-[36px] px-3 rounded-xl bg-transparent hover:bg-white/[0.08] border border-white/12 text-slate-300 hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
          >
            {spec.secondaryDeepAction.labelTh}
          </button>
        )}
      </footer>
    </aside>
  );
};
