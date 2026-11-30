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
      className="pointer-events-auto fixed z-30 inset-x-2.5 bottom-3 sm:inset-x-auto sm:right-4 sm:top-16 sm:bottom-auto sm:w-[360px] max-h-[62dvh] sm:max-h-[calc(100dvh-6rem)] flex flex-col rounded-2xl bg-[#FFFDF5] border-2 border-[#E2D4B7] shadow-[0_14px_36px_rgba(44,34,24,0.24)] overflow-hidden text-[#2C2218]"
    >
      {/* Top Playful Accent Strip */}
      <div
        className="h-1.5 w-full shrink-0"
        style={{ backgroundColor: spec.accentHex }}
      />

      {/* Compact Illustrated Building Header */}
      <header className="relative shrink-0 h-24 border-b-2 border-[#E2D4B7] bg-[#F5EDD9] overflow-hidden flex items-end justify-between gap-2.5 px-4 py-2.5">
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
          className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/88 via-[#2B2014]/45 to-transparent"
        />

        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div
            className="w-9 h-9 rounded-xl border-2 border-white/75 flex items-center justify-center shrink-0 shadow-md"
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
            <h3 className="text-sm font-black text-white leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.5)]">
              {spec.nameTh}
            </h3>
            <p className="text-[11px] text-amber-100 leading-snug truncate">
              {spec.subtitleTh}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="relative z-10 w-7 h-7 rounded-lg bg-[#FFFDF5]/95 hover:bg-white border border-[#D9C8A6] text-[#45270f] flex items-center justify-center shrink-0 cursor-pointer transition-colors self-start shadow"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Clean Unboxed Key Metrics Row */}
      <div className="shrink-0 px-4 py-2.5 border-b border-[#E7DCC4] bg-[#FAF3E1] grid grid-cols-3 gap-2">
        {spec.summaryMetrics.map((m) => (
          <div key={m.labelTh} className="min-w-0">
            <p className="text-[10px] font-semibold text-[#7A664E] truncate">{m.labelTh}</p>
            <p className="text-xs font-black text-[#2C2218] font-mono tabular-nums truncate mt-0.5">
              {m.valueTh}
            </p>
          </div>
        ))}
      </div>

      {/* Minimal Segmented View Toggle (Quick Actions vs Full Rules) */}
      <div className="shrink-0 px-4 py-2 border-b border-[#EDE3CC] bg-[#FFFDF5] flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="รูปแบบการแสดงข้อมูลอาคาร"
          className="inline-flex items-center p-0.5 rounded-xl bg-[#EFE6D2] border border-[#DECFA9]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'actions'}
            onClick={() => setViewMode('actions')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'actions'
                ? 'bg-white text-[#2C2218] shadow-xs'
                : 'text-[#6E5C46] hover:text-[#2C2218]'
            }`}
          >
            คำสั่งด่วน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'details'}
            onClick={() => setViewMode('details')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
              viewMode === 'details'
                ? 'bg-white text-[#2C2218] shadow-xs'
                : 'text-[#6E5C46] hover:text-[#2C2218]'
            }`}
          >
            เงื่อนไข & คู่มือ
          </button>
        </div>

        <span className="text-[10.5px] text-[#7A664E] font-mono font-bold tabular-nums whitespace-nowrap">
          {spec.capabilities.length} กิจกรรม
        </span>
      </div>

      {/* Scrollable Clean Action Rows */}
      <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#EFE6D2]">
        {spec.capabilities.map((cap) => {
          const showFullCap = viewMode === 'details' || Boolean(expandedCapIds[cap.id]);
          const hasActions = Boolean(cap.quickActions && cap.quickActions.length > 0);

          return (
            <div key={cap.id} className="px-4 py-2.5 space-y-2 hover:bg-[#FAF6EC]/60 transition-colors">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-bold text-[#2C2218] leading-snug">
                    {cap.titleTh}
                  </p>
                  {!cap.met && !showFullCap && (
                    <p className="text-[10.5px] font-semibold text-amber-700 mt-0.5 truncate">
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
                    className="h-6 px-1.5 rounded-md text-[10.5px] text-[#7A664E] hover:text-[#2C2218] hover:bg-[#EFE6D2] inline-flex items-center gap-0.5 shrink-0 cursor-pointer transition-colors"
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
                  <p className="text-[#4E4030]">{cap.effectTh}</p>
                  <p
                    className={`font-mono tabular-nums text-[10.5px] font-semibold ${
                      cap.met ? 'text-[#7A664E]' : 'text-amber-700'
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
                      ? 'bg-[#EFE6D2] text-[#9A8972] border-[#DFD2B7]'
                      : act.tone === 'primary'
                        ? 'bg-sky-500 hover:bg-sky-400 text-white border-sky-600 border-b-2 border-b-sky-700'
                        : act.tone === 'amber'
                          ? 'bg-amber-400 hover:bg-amber-300 text-[#3B2608] border-amber-500 border-b-2 border-b-amber-600'
                          : act.tone === 'danger'
                            ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-600 border-b-2 border-b-rose-700'
                            : 'bg-white hover:bg-[#FAF3E1] text-[#2C2218] border-[#D9C8A6] border-b-2 border-b-[#C5B189]';

                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.disabled}
                        onClick={act.onTrigger}
                        className={`min-h-[32px] px-3 py-1 rounded-xl border text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed font-mono tabular-nums ${toneClass}`}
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
      <footer className="shrink-0 px-4 py-2.5 border-t border-[#E7DCC4] bg-[#FAF3E1] flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeepView}
          className="flex-1 min-h-[36px] px-3 rounded-xl bg-white hover:bg-[#FFFDF5] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-[#2C2218] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
        >
          <span className="truncate">{spec.deepActionLabelTh}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-sky-600" />
        </button>

        {spec.secondaryDeepAction && (
          <button
            type="button"
            onClick={spec.secondaryDeepAction.onTrigger}
            className="min-h-[36px] px-3 rounded-xl bg-white/80 hover:bg-white border border-[#D9C8A6] text-[#5B4935] hover:text-[#2C2218] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors"
          >
            {spec.secondaryDeepAction.labelTh}
          </button>
        )}
      </footer>
    </aside>
  );
};
