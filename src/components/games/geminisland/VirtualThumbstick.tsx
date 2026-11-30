import React, { useRef } from 'react';

interface VirtualThumbstickProps {
  inputDirRef: React.MutableRefObject<{ x: number; y: number }>;
  compact?: boolean;
}

export const VirtualThumbstick: React.FC<VirtualThumbstickProps> = ({
  inputDirRef,
  compact = false,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const radius = compact ? 36 : 44;

  const updateStick = (clientX: number, clientY: number) => {
    const baseEl = baseRef.current;
    if (!baseEl) return;
    const rect = baseEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const maxR = Math.max(24, rect.width * 0.36);
    const clamped = Math.min(dist, maxR);
    const nx = dist > 2 ? (dx / dist) * (clamped / maxR) : 0;
    const ny = dist > 2 ? (dy / dist) * (clamped / maxR) : 0;

    inputDirRef.current = { x: nx, y: ny };
    if (knobRef.current) {
      const tx = dist > 0.5 ? (dx / dist) * clamped : 0;
      const ty = dist > 0.5 ? (dy / dist) * clamped : 0;
      knobRef.current.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
    }
  };

  const resetStick = () => {
    activePointerIdRef.current = null;
    inputDirRef.current = { x: 0, y: 0 };
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    updateStick(e.clientX, e.clientY);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateStick(e.clientX, e.clientY);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    resetStick();
  };

  const outerSize = radius * 2;
  const knobSize = compact ? 34 : 40;

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Virtual joystick สำหรับเดิน 360 องศา"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ width: outerSize, height: outerSize }}
      className="pointer-events-auto relative rounded-full bg-[#FFFDF7]/55 border-2 border-[#C7B48E] shadow-lg flex items-center justify-center touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <div
        className="absolute inset-2 rounded-full border border-dashed border-[#9E8B67]/55 pointer-events-none"
      />
      <div
        ref={knobRef}
        style={{ width: knobSize, height: knobSize, willChange: 'transform' }}
        className="rounded-full bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-white shadow-md pointer-events-none flex items-center justify-center"
      >
        <span className="w-2.5 h-2.5 rounded-full bg-white/80" />
      </div>
    </div>
  );
};
