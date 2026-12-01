import React from 'react';
import { X } from 'lucide-react';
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
  const quickActions = spec.capabilities.flatMap((cap) =>
    (cap.quickActions || []).map((action) => ({ ...action, capabilityTitle: cap.titleTh }))
  );
  if (spec.secondaryDeepAction) {
    quickActions.push({
      id: 'secondary-deep',
      labelTh: spec.secondaryDeepAction.labelTh,
      capabilityTitle: spec.nameTh,
      onTrigger: spec.secondaryDeepAction.onTrigger,
    });
  }

  return (
    <aside
      tabIndex={-1}
      aria-label={spec.nameTh}
      className="pointer-events-auto fixed z-30 left-2.5 top-14 sm:left-4 sm:top-16 w-[min(230px,calc(100vw-1.25rem))] rounded-xl border border-white/20 bg-gradient-to-r from-slate-950/65 via-slate-950/40 to-transparent px-1.5 py-1 text-white backdrop-blur-[2px]"
    >
      <div className="flex items-center gap-2 min-w-0 px-1">
        <h3 className="min-w-0 flex-1 truncate text-[13px] font-black tracking-wide text-white [text-shadow:0_1px_2px_rgba(2,6,23,1),0_0_8px_rgba(2,6,23,0.65)]">
          {spec.nameTh}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดรายละเอียดสถานที่"
          className="w-7 h-7 rounded-full text-white/90 hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white flex items-center justify-center shrink-0 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      {quickActions.length > 0 && (
        <div className="mt-0.5 grid grid-cols-2 gap-x-1 gap-y-0 px-1">
          {quickActions.map((action) => (
            <button
              key={action.id}
              type="button"
              disabled={action.disabled}
              onClick={action.onTrigger}
              title={action.capabilityTitle}
              className="min-h-6 min-w-0 px-1 py-0 rounded-md bg-transparent hover:bg-white/10 disabled:opacity-45 text-left text-white text-[10px] font-bold leading-tight [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] cursor-pointer disabled:cursor-not-allowed"
            >
              {action.labelTh}
            </button>
          ))}
          <button
            type="button"
            onClick={onOpenDeepView}
            className="col-span-2 min-h-6 px-1 py-0 rounded-md bg-transparent hover:bg-white/10 text-left text-emerald-200 text-[10px] font-bold leading-tight [text-shadow:0_1px_3px_rgba(15,23,42,0.95)] cursor-pointer"
          >
            {spec.deepActionLabelTh}
          </button>
        </div>
      )}
    </aside>
  );
};
