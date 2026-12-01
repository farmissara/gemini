import React, { useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronUp, Gamepad2, Info, X } from 'lucide-react';
import { DistrictIcon } from '../LifeCityDistrictPanel';
import type { LandmarkInspectorSpec } from './islandLandmarkSpecs';
import { useModalFocusTrap } from '../../../hooks/useModalFocusTrap';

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
  const cardRef = useRef<HTMLElement | null>(null);
  useModalFocusTrap(cardRef, true, onClose);

  const toggleCapDetail = (capId: string) => {
    setExpandedCapIds((prev) => ({ ...prev, [capId]: !prev[capId] }));
  };

  return (
    <aside
      ref={cardRef}
      tabIndex={-1}
      aria-label={spec.nameTh}
      className="pointer-events-auto fixed z-30 inset-x-2.5 bottom-[78px] sm:inset-x-auto sm:right-3 sm:top-14 sm:bottom-3 sm:w-[348px] md:w-[368px] max-h-[42vh] sm:max-h-[calc(100%-5.25rem)] flex flex-col rounded-2xl overflow-hidden bg-slate-950/30 backdrop-blur-lg border border-white/25 shadow-[0_10px_28px_rgba(8,145,178,0.16)] text-white"
    >
      {/* Top Translucent Holographic Hairline */}
      <div
        className="h-0.5 w-full shrink-0 opacity-90"
        style={{
          background: `linear-gradient(90deg, #67E8F9, ${spec.accentHex}, #FCD34D)`,
        }}
      />

      {/* Compact Translucent Building Header */}
      <header className="relative shrink-0 h-14 sm:h-16 border-b border-white/15 bg-slate-900/20 overflow-hidden flex items-end justify-between gap-2.5 px-3 py-2">
        {spec.bannerImageUrl ? (
          <img
            src={spec.bannerImageUrl}
            alt={spec.nameTh}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
          />
        ) : null}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/65 via-slate-950/25 to-transparent"
        />

        <div className="relative z-10 flex items-center gap-2.5 min-w-0">
          <div
            className="w-10 h-10 rounded-2xl border border-white/40 flex items-center justify-center shrink-0 shadow-md"
            style={{
              background: `${spec.accentHex}cc`,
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
            <h3 className="text-sm font-black text-white leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]">
              {spec.nameTh}
            </h3>
            <p className="text-[11px] text-amber-100/95 font-semibold leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.6)]">
              {spec.subtitleTh}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="relative z-10 w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer self-start transition"
        >
          <X className="w-4 h-4" />
        </button>
      </header>

      {/* Translucent Metrics Row */}
      <div className="shrink-0 px-3.5 py-2 border-b border-white/15 bg-white/5 grid grid-cols-3 gap-2">
        {spec.summaryMetrics.map((m) => (
          <div
            key={m.labelTh}
            className="rounded-xl px-2.5 py-1.5 min-w-0 bg-white/10 border border-white/15"
          >
            <p className="text-[10px] font-bold text-slate-200/85 truncate">{m.labelTh}</p>
            <p className="text-xs font-black text-white font-mono tabular-nums truncate mt-0.5">
              {m.valueTh}
            </p>
          </div>
        ))}
      </div>

      {/* Translucent Segmented View Toggle */}
      <div className="shrink-0 px-3.5 py-2 border-b border-white/15 flex items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="รูปแบบการแสดงข้อมูลอาคาร"
          className="bg-white/10 border border-white/15 inline-flex items-center p-1 rounded-xl gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'actions'}
            onClick={() => setViewMode('actions')}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap transition ${
              viewMode === 'actions'
                ? 'bg-sky-400/80 text-slate-950'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            คำสั่งด่วน
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'details'}
            onClick={() => setViewMode('details')}
            className={`px-3 py-1 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap transition ${
              viewMode === 'details'
                ? 'bg-amber-300/85 text-slate-950'
                : 'text-white/80 hover:text-white hover:bg-white/10'
            }`}
          >
            เงื่อนไข & คู่มือ
          </button>
        </div>

        <span className="bg-white/10 border border-white/15 px-2.5 py-0.5 rounded-lg text-[10.5px] text-white/90 font-mono font-black tabular-nums whitespace-nowrap">
          {spec.capabilities.length} กิจกรรม
        </span>
      </div>

      {/* Scrollable Translucent System Choice Cards */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
        {spec.capabilities.map((cap, capIdx) => {
          const showFullCap = viewMode === 'details' || Boolean(expandedCapIds[cap.id]);
          const hasActions = Boolean(cap.quickActions && cap.quickActions.length > 0);
          const choiceCode = String.fromCharCode(65 + (capIdx % 26));

          return (
            <div
              key={cap.id}
              className="rounded-2xl p-3 space-y-2 bg-white/10 hover:bg-cyan-400/12 border border-white/15 hover:border-cyan-300/40 transition"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1 flex items-start gap-2">
                  <span className="w-5 h-5 rounded-lg bg-cyan-400/20 border border-cyan-300/45 text-cyan-200 font-mono font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {choiceCode}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-black text-white leading-snug">
                      {cap.titleTh}
                    </p>
                    {!cap.met && !showFullCap && (
                      <p className="text-[10.5px] font-bold text-amber-200 mt-0.5 truncate">
                        {cap.conditionTh.replace(/^เงื่อนไข:\s*/, '')}
                      </p>
                    )}
                  </div>
                </div>

                {viewMode === 'actions' && (
                  <button
                    type="button"
                    onClick={() => toggleCapDetail(cap.id)}
                    aria-expanded={showFullCap}
                    aria-label={showFullCap ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียดและเงื่อนไข'}
                    title={showFullCap ? 'ซ่อนรายละเอียด' : 'ดูรายละเอียดและเงื่อนไข'}
                    className="h-7 px-2 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[10.5px] font-bold inline-flex items-center gap-0.5 shrink-0 cursor-pointer transition"
                  >
                    <Info className="w-3 h-3 text-sky-200" />
                    {showFullCap ? (
                      <ChevronUp className="w-3 h-3" />
                    ) : (
                      <ChevronDown className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>

              {showFullCap && (
                <div className="rounded-xl p-2 space-y-1 text-[11px] leading-relaxed bg-slate-950/30 border border-white/10">
                  <p className="text-white/90 font-medium">{cap.effectTh}</p>
                  <p
                    className={`font-mono tabular-nums text-[10.5px] font-bold ${
                      cap.met ? 'text-emerald-300' : 'text-amber-200'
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
                      ? 'bg-white/10 text-white/45 border border-white/10'
                      : act.tone === 'primary'
                        ? 'bg-sky-400/80 hover:bg-sky-300/90 text-slate-950 border border-sky-200/50'
                        : act.tone === 'amber'
                          ? 'bg-amber-300/85 hover:bg-amber-200/95 text-slate-950 border border-amber-100/50'
                          : act.tone === 'danger'
                            ? 'bg-rose-400/85 hover:bg-rose-300/95 text-slate-950 border border-rose-200/50'
                            : 'bg-white/20 hover:bg-white/30 text-white border border-white/25';

                    return (
                      <button
                        key={act.id}
                        type="button"
                        disabled={act.disabled}
                        onClick={act.onTrigger}
                        className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-black whitespace-nowrap cursor-pointer disabled:cursor-not-allowed font-mono tabular-nums transition ${toneClass}`}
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

      {/* Translucent Footer */}
      <footer className="shrink-0 px-3.5 py-2.5 border-t border-white/15 bg-white/5 flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenDeepView}
          className="flex-1 min-h-[38px] px-3 rounded-xl bg-emerald-400/85 hover:bg-emerald-300/95 text-slate-950 border border-emerald-100/60 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition"
        >
          <span className="truncate">{spec.deepActionLabelTh}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </button>

        {spec.secondaryDeepAction && (
          <button
            type="button"
            onClick={spec.secondaryDeepAction.onTrigger}
            className="min-h-[38px] px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black whitespace-nowrap cursor-pointer transition"
          >
            {spec.secondaryDeepAction.labelTh}
          </button>
        )}
      </footer>
    </aside>
  );
};
