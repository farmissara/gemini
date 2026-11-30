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
      className="pointer-events-auto game-panel fixed z-30 inset-x-2.5 bottom-2.5 sm:inset-x-auto sm:right-3 sm:top-13 sm:bottom-auto sm:w-[348px] md:w-[368px] max-h-[66dvh] sm:max-h-[calc(100dvh-4.25rem)] flex flex-col rounded-3xl overflow-hidden text-[#2C2218]"
    >
      {/* Top Playful Multi-Stop Gradient Accent Strip */}
      <div
        className="h-1.5 sm:h-2 w-full shrink-0"
        style={{
          background: `linear-gradient(90deg, ${spec.accentHex}, #FBBF24 55%, #38BDF8)`,
        }}
      />

      {/* Compact Illustrated Building Header */}
      <header className="relative shrink-0 h-16 sm:h-20 md:h-24 border-b-2 border-[#E1CCA3] bg-gradient-to-br from-[#FFF0B8] via-[#DFF5FF] to-[#D8FBE8] overflow-hidden flex items-end justify-between gap-2.5 px-3.5 py-2 sm:px-4 sm:py-2.5">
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
          className="absolute inset-0 bg-gradient-to-t from-[#24190E]/82 via-[#24190E]/38 to-transparent"
        />

        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl border-2 border-white/85 border-b-[3px] flex items-center justify-center shrink-0 shadow-lg"
            style={{
              background: `linear-gradient(180deg, ${spec.accentHex}, ${spec.accentHex}dd)`,
              color: '#ffffff',
            }}
          >
            {spec.id === 'arcade' ? (
              <Gamepad2 className="w-5 h-5" />
            ) : (
              <DistrictIcon district={spec.id} className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-black text-white leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.55)]">
              {spec.nameTh}
            </h3>
            <p className="text-[11px] text-amber-100 font-semibold leading-snug truncate">
              {spec.subtitleTh}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="relative z-10 game-btn-cream w-8 h-8 rounded-xl flex items-center justify-center shrink-0 cursor-pointer self-start"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Recessed Game-Slot Metrics Row */}
      <div className="shrink-0 px-3.5 py-2.5 border-b-2 border-[#E6D7B7] bg-gradient-to-r from-[#FFF7DF] via-[#F9FAFB] to-[#ECFEFF] grid grid-cols-3 gap-2">
        {spec.summaryMetrics.map((m) => (
          <div key={m.labelTh} className="game-slot rounded-xl px-2.5 py-1.5 min-w-0">
            <p className="text-[10px] font-bold text-[#7A664E] truncate">{m.labelTh}</p>
            <p className="text-xs font-black text-[#2C2218] font-mono tabular-nums truncate mt-0.5">
              {m.valueTh}
            </p>
          </div>
        ))}
      </div>

      {/* Tactile Segmented View Toggle */}
      <div className="shrink-0 px-3.5 py-2 border-b border-[#EDE3CC] flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="รูปแบบการแสดงข้อมูลอาคาร"
          className="game-tab-tray inline-flex items-center p-1 rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'actions'}
            onClick={() => setViewMode('actions')}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${
              viewMode === 'actions' ? 'game-btn-sky' : 'text-[#5B4935] hover:text-[#2C2218]'
            }`}
          >
            คำสั่งด่วน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'details'}
            onClick={() => setViewMode('details')}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${
              viewMode === 'details' ? 'game-btn-amber' : 'text-[#5B4935] hover:text-[#2C2218]'
            }`}
          >
            เงื่อนไข & คู่มือ
          </button>
        </div>

        <span className="game-slot px-2.5 py-0.5 rounded-lg text-[10.5px] text-[#5B4935] font-mono font-black tabular-nums whitespace-nowrap">
          {spec.capabilities.length} กิจกรรม
        </span>
      </div>

      {/* Scrollable Tactile Action Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
        {spec.capabilities.map((cap) => {
          const showFullCap = viewMode === 'details' || Boolean(expandedCapIds[cap.id]);
          const hasActions = Boolean(cap.quickActions && cap.quickActions.length > 0);

          return (
            <div key={cap.id} className="game-card rounded-2xl p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-black text-[#2C2218] leading-snug">
                    {cap.titleTh}
                  </p>
                  {!cap.met && !showFullCap && (
                    <p className="text-[10.5px] font-bold text-amber-700 mt-0.5 truncate">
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
                    className="game-btn-cream h-7 px-2 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-0.5 shrink-0 cursor-pointer"
                  >
                    <Info className="w-3 h-3 text-sky-600" />
                    {showFullCap ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>

              {showFullCap && (
                <div className="game-slot rounded-xl p-2 space-y-1 text-[11px] leading-relaxed">
                  <p className="text-[#4E4030] font-medium">{cap.effectTh}</p>
                  <p
                    className={`font-mono tabular-nums text-[10.5px] font-bold ${
                      cap.met ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {cap.conditionTh}
                  </p>
                </div>
              )}

              {hasActions && (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {cap.quickActions!.map((act) => {
                    const toneClass = act.disabled
                      ? 'bg-[#EFE6D2] text-[#8B7A64] border-2 border-[#D9C8A6] border-b-[3px] border-b-[#C4B18C]'
                      : act.tone === 'primary'
                        ? 'game-btn-sky'
                        : act.tone === 'amber'
                          ? 'game-btn-amber'
                          : act.tone === 'danger'
                            ? 'game-btn-rose'
                            : 'game-btn-cream';

                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.disabled}
                        onClick={act.onTrigger}
                        className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-black whitespace-nowrap cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed font-mono tabular-nums ${toneClass}`}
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

      {/* Cheerful Game Footer */}
      <footer className="game-header-bar shrink-0 px-3.5 py-2.5 border-t-2 border-b-0 border-[#E1CCA3] flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeepView}
          className="game-btn-emerald flex-1 min-h-[38px] px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
        >
          <span className="truncate">{spec.deepActionLabelTh}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>

        {spec.secondaryDeepAction && (
          <button
            type="button"
            onClick={spec.secondaryDeepAction.onTrigger}
            className="game-btn-cream min-h-[38px] px-3 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer"
          >
            {spec.secondaryDeepAction.labelTh}
          </button>
        )}
      </footer>
    </aside>
  );
};
