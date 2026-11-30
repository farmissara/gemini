import React, { useRef } from 'react';
import { mapPointerToElementLocal } from '../../../lib/screenOrientation';

interface VirtualThumbstickProps {
  inputDirRef: React.MutableRefObject<{ x: number; y: number }>;
  compact?: boolean;
  rotated90?: boolean;
}

/**
 * Floating Touch-to-Appear Analog Joystick:
 * - Zero intrusive button visible on screen at rest.
 * - Spawns a faint translucent joystick ring right where the player's thumb touches.
 * - Smoothly glides/follows the thumb when dragged past the outer ring so players can
 *   reposition to their most comfortable spot while walking continuously in 360°.
 */
export const VirtualThumbstick: React.FC<VirtualThumbstickProps> = ({
  inputDirRef,
  compact = false,
  rotated90 = false,
}) => {
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const originRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const outerRadius = compact ? 42 : 48;
  const maxThrow = compact ? 34 : 40;
  const knobSize = compact ? 32 : 38;

  const hideStick = () => {
    activePointerIdRef.current = null;
    inputDirRef.current = { x: 0, y: 0 };
    if (ringRef.current) {
      ringRef.current.style.opacity = '0';
    }
    if (knobRef.current) {
      knobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  const applyTouch = (clientX: number, clientY: number, isInitial: boolean) => {
    const zoneEl = zoneRef.current;
    const ringEl = ringRef.current;
    const knobEl = knobRef.current;
    if (!zoneEl || !ringEl || !knobEl) return;

    const rect = zoneEl.getBoundingClientRect();
    const { localX, localY, width: zoneW, height: zoneH } = mapPointerToElementLocal(
      clientX,
      clientY,
      rect,
      rotated90
    );

    if (isInitial) {
      const clampedX = Math.max(outerRadius + 6, Math.min(zoneW - outerRadius - 6, localX));
      const clampedY = Math.max(outerRadius + 6, Math.min(zoneH - outerRadius - 6, localY));
      originRef.current = { x: clampedX, y: clampedY };
      ringEl.style.left = `${clampedX.toFixed(1)}px`;
      ringEl.style.top = `${clampedY.toFixed(1)}px`;
      ringEl.style.opacity = '1';
      knobEl.style.transform = 'translate3d(0px, 0px, 0)';
      inputDirRef.current = { x: 0, y: 0 };
      return;
    }

    let ox = originRef.current.x;
    let oy = originRef.current.y;
    let dx = localX - ox;
    let dy = localY - oy;
    let dist = Math.hypot(dx, dy);

    // Dynamic floating follow: smoothly reposition the anchor if the finger slides past maxThrow * 1.18
    const followLimit = maxThrow * 1.18;
    if (dist > followLimit) {
      const shift = dist - followLimit;
      ox += (dx / dist) * shift;
      oy += (dy / dist) * shift;
      ox = Math.max(outerRadius + 4, Math.min(zoneW - outerRadius - 4, ox));
      oy = Math.max(outerRadius + 4, Math.min(zoneH - outerRadius - 4, oy));
      originRef.current = { x: ox, y: oy };
      ringEl.style.left = `${ox.toFixed(1)}px`;
      ringEl.style.top = `${oy.toFixed(1)}px`;
      dx = localX - ox;
      dy = localY - oy;
      dist = Math.hypot(dx, dy);
    }

    const clamped = Math.min(dist, maxThrow);
    const deadzone = 4;
    const nx = dist > deadzone ? (dx / dist) * (clamped / maxThrow) : 0;
    const ny = dist > deadzone ? (dy / dist) * (clamped / maxThrow) : 0;

    inputDirRef.current = { x: nx, y: ny };
    const kx = dist > 0.5 ? (dx / dist) * clamped : 0;
    const ky = dist > 0.5 ? (dy / dist) * clamped : 0;
    knobEl.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0)`;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== null) return;
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    applyTouch(e.clientX, e.clientY, true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    applyTouch(e.clientX, e.clientY, false);
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    hideStick();
  };

  return (
    <div
      ref={zoneRef}
      role="application"
      aria-label="พื้นที่สัมผัสเดิน 360 องศา (แตะและลากเพื่อเดินและเลื่อนตำแหน่งได้)"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className="pointer-events-auto relative w-full h-full touch-none select-none"
    >
      <div
        ref={ringRef}
        style={{
          width: outerRadius * 2,
          height: outerRadius * 2,
          opacity: 0,
          transform: 'translate(-50%, -50%)',
          willChange: 'opacity, left, top',
        }}
        className="pointer-events-none absolute top-1/2 left-1/2 rounded-full bg-slate-900/18 border border-white/40 flex items-center justify-center transition-opacity duration-150"
      >
        <div className="absolute inset-2.5 rounded-full border border-dashed border-white/25 pointer-events-none" />
        <div
          ref={knobRef}
          style={{ width: knobSize, height: knobSize, willChange: 'transform' }}
          className="rounded-full bg-white/55 border border-white/80 shadow-md pointer-events-none flex items-center justify-center"
        >
          <span className="w-2 h-2 rounded-full bg-white/90" />
        </div>
      </div>
    </div>
  );
};
