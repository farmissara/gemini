import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Gamepad2,
  HeartPulse,
  Maximize2,
  Minus,
  Plus,
  Sprout,
} from 'lucide-react';
import type { LifeCityState } from '../../../lib/lifeCityEngine';
import { CROP_MAP, type SchoolFarmState } from '../../../lib/schoolFarmEngine';
import { DistrictIcon } from '../LifeCityDistrictPanel';
import { ILLUSTRATED_TOWN_MAP_URL } from './districtVisualAssets';
import {
  ISLAND_LANDMARKS,
  ISLAND_ZONES,
  type IslandLandmarkId,
  type IslandZoneId,
} from './islandProceduralAssets';

interface MapPinCoord {
  xPct: number;
  yPct: number;
}

/** Coordinates (%) aligned directly to the illustrated isometric city map buildings */
const ILLUSTRATED_MAP_COORDS: Record<IslandLandmarkId, MapPinCoord> = {
  gardens: { xPct: 16, yPct: 21 },
  library: { xPct: 35, yPct: 34 },
  shops: { xPct: 24, yPct: 48 },
  market: { xPct: 40, yPct: 55 },
  lifestyle: { xPct: 14, yPct: 73 },
  temple: { xPct: 61, yPct: 21 },
  company: { xPct: 84, yPct: 24 },
  bank: { xPct: 92, yPct: 36 },
  job_board: { xPct: 73, yPct: 41 },
  police: { xPct: 83, yPct: 57 },
  hospital: { xPct: 90, yPct: 74 },
  community: { xPct: 66, yPct: 69 },
  arcade: { xPct: 49, yPct: 76 },
};

const ZONE_FOCUS_CENTERS: Record<IslandZoneId | 'all', { xPct: number; yPct: number; zoomMul: number }> = {
  all: { xPct: 50, yPct: 50, zoomMul: 1 },
  home: { xPct: 24, yPct: 48, zoomMul: 1.3 },
  business: { xPct: 82, yPct: 42, zoomMul: 1.3 },
  civic: { xPct: 64, yPct: 45, zoomMul: 1.2 },
  arcade: { xPct: 52, yPct: 68, zoomMul: 1.3 },
};

export interface IllustratedCityMapProps {
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  selectedLandmarkId: IslandLandmarkId | null;
  zenHud?: boolean;
  onSelectLandmark: (id: IslandLandmarkId) => void;
}

export const IllustratedCityMap: React.FC<IllustratedCityMapProps> = ({
  cityState,
  farmState,
  selectedLandmarkId,
  zenHud = false,
  onSelectLandmark,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 960, height: 640 });
  const [activeZone, setActiveZone] = useState<IslandZoneId | 'all'>('all');
  const [zoom, setZoom] = useState<number>(1.15);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    originPanX: number;
    originPanY: number;
    movedDistance: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originPanX: 0,
    originPanY: 0,
    movedDistance: 0,
  });

  // Base 16:9 board sized to cover viewport nicely
  const boardMetrics = useMemo(() => {
    const { width, height } = viewportSize;
    const aspect = 16 / 9;
    const baseW = Math.max(width, height * aspect, 960);
    const baseH = baseW / aspect;
    return { baseW, baseH };
  }, [viewportSize]);

  const clampPan = useCallback(
    (nextX: number, nextY: number, targetZoom: number) => {
      const scaledW = boardMetrics.baseW * targetZoom;
      const scaledH = boardMetrics.baseH * targetZoom;
      const maxX = Math.max(0, (scaledW - viewportSize.width) / 2 + 40);
      const maxY = Math.max(0, (scaledH - viewportSize.height) / 2 + 40);
      return {
        x: Math.max(-maxX, Math.min(maxX, nextX)),
        y: Math.max(-maxY, Math.min(maxY, nextY)),
      };
    },
    [boardMetrics.baseH, boardMetrics.baseW, viewportSize.height, viewportSize.width]
  );

  // Track container resize cleanly
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Re-clamp pan whenever zoom or viewport changes
  useEffect(() => {
    setPan((prev) => clampPan(prev.x, prev.y, zoom));
  }, [zoom, clampPan]);

  // Smoothly focus when a landmark is selected externally
  useEffect(() => {
    if (!selectedLandmarkId) return;
    const coord = ILLUSTRATED_MAP_COORDS[selectedLandmarkId];
    if (!coord) return;
    const offsetX = ((50 - coord.xPct) / 100) * boardMetrics.baseW * zoom;
    const offsetY = ((50 - coord.yPct) / 100) * boardMetrics.baseH * zoom;
    setPan(clampPan(offsetX, offsetY, zoom));
  }, [selectedLandmarkId, boardMetrics.baseW, boardMetrics.baseH, zoom, clampPan]);

  const handleSelectZone = (zone: IslandZoneId | 'all') => {
    setActiveZone(zone);
    const focus = ZONE_FOCUS_CENTERS[zone];
    const targetZoom = zone === 'all' ? (viewportSize.width < 640 ? 1.05 : 1) : focus.zoomMul;
    setZoom(targetZoom);
    const offsetX = ((50 - focus.xPct) / 100) * boardMetrics.baseW * targetZoom;
    const offsetY = ((50 - focus.yPct) / 100) * boardMetrics.baseH * targetZoom;
    setPan(clampPan(offsetX, offsetY, targetZoom));
  };

  const handleZoomStep = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(0.85, Math.min(2.1, Number((prev + delta).toFixed(2))));
      return next;
    });
  };

  const handleResetView = () => {
    setActiveZone('all');
    setZoom(viewportSize.width < 640 ? 1.05 : 1);
    setPan({ x: 0, y: 0 });
  };

  const readyCropsCount = useMemo(
    () =>
      farmState.tiles.filter(
        (t) => t.kind === 'crop' && t.cropId && (t.growthProgress || 0) >= CROP_MAP[t.cropId].watersNeeded
      ).length,
    [farmState.tiles]
  );

  const timeTintClass = useMemo(() => {
    switch (cityState.timeOfDay) {
      case 'afternoon':
        return 'bg-amber-400/8';
      case 'evening':
        return 'bg-orange-900/22';
      case 'night':
        return 'bg-indigo-950/42';
      case 'morning':
      default:
        return 'bg-transparent';
    }
  }, [cityState.timeOfDay]);

  return (
    <div
      ref={viewportRef}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        dragRef.current = {
          active: true,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          originPanX: pan.x,
          originPanY: pan.y,
          movedDistance: 0,
        };
        setIsDragging(true);
      }}
      onPointerMove={(e) => {
        if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        dragRef.current.movedDistance = Math.hypot(dx, dy);
        setPan(clampPan(dragRef.current.originPanX + dx, dragRef.current.originPanY + dy, zoom));
      }}
      onPointerUp={(e) => {
        if (dragRef.current.pointerId === e.pointerId) {
          dragRef.current.active = false;
          dragRef.current.pointerId = null;
          setIsDragging(false);
        }
      }}
      onPointerCancel={() => {
        dragRef.current.active = false;
        dragRef.current.pointerId = null;
        setIsDragging(false);
      }}
      onWheel={(e) => {
        const delta = e.deltaY < 0 ? 0.12 : -0.12;
        handleZoomStep(delta);
      }}
      className={`relative w-full h-full overflow-hidden bg-[#1e3a2f] touch-none select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Centered Pan + Zoom Map Canvas */}
      <div
        className={`absolute left-1/2 top-1/2 origin-center will-change-transform ${
          isDragging ? '' : 'transition-transform duration-200 ease-out'
        }`}
        style={{
          width: `${boardMetrics.baseW}px`,
          height: `${boardMetrics.baseH}px`,
          transform: `translate3d(calc(-50% + ${pan.x}px), calc(-50% + ${pan.y}px), 0) scale(${zoom})`,
        }}
      >
        <img
          src={ILLUSTRATED_TOWN_MAP_URL}
          alt="แผนที่เมืองจำลอง Dream Town"
          draggable={false}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover rounded-xl pointer-events-none select-none"
        />

        {/* Time-of-day Atmosphere Scrim */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none transition-colors duration-500 ${timeTintClass}`}
        />

        {/* Subtle Edge Vignette for HUD Readability */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-slate-950/35 via-transparent to-slate-950/35"
        />

        {/* Clickable Isometric Landmark Pins */}
        {ISLAND_LANDMARKS.map((lm) => {
          const coord = ILLUSTRATED_MAP_COORDS[lm.id];
          const isSelected = selectedLandmarkId === lm.id;
          const isDimmed = activeZone !== 'all' && lm.zone !== activeZone && !isSelected;
          const hasSickAlert = lm.id === 'hospital' && cityState.illness !== 'none';
          const hasFarmAlert = lm.id === 'gardens' && readyCropsCount > 0;

          return (
            <button
              key={lm.id}
              type="button"
              onClick={() => {
                if (dragRef.current.movedDistance > 8) return;
                onSelectLandmark(lm.id);
              }}
              style={{
                left: `${coord.xPct}%`,
                top: `${coord.yPct}%`,
              }}
              aria-label={`เปิดสถานที่ ${lm.nameTh}`}
              className={`absolute -translate-x-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex flex-col items-center justify-center group cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white rounded-xl ${
                isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-105'
              } ${isDimmed ? 'opacity-45' : 'opacity-100'}`}
            >
              {/* Building Icon Crest */}
              <div
                className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-xl border-2 flex items-center justify-center shadow-lg transition-transform ${
                  isSelected
                    ? 'border-white ring-4 ring-white/30'
                    : 'border-white/85 group-hover:border-white'
                }`}
                style={{
                  backgroundColor: lm.accentHex,
                  color: '#ffffff',
                }}
              >
                {lm.id === 'arcade' ? (
                  <Gamepad2 className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                ) : (
                  <DistrictIcon district={lm.id} className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                )}

                {hasFarmAlert && (
                  <span
                    className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-500 border border-white text-[10px] font-black text-white flex items-center justify-center shadow font-mono tabular-nums"
                    title="มีผลผลิตพร้อมเก็บ"
                  >
                    {readyCropsCount}
                  </span>
                )}
                {hasSickAlert && (
                  <span
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 border border-white text-white flex items-center justify-center shadow"
                    title="ต้องตรวจรักษา"
                  >
                    <HeartPulse className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>

              {/* Clean Single-Line Label Tag */}
              <span
                className={`mt-1 px-2 py-0.5 rounded-md text-[10.5px] sm:text-[11px] font-bold whitespace-nowrap shadow-md border transition-colors ${
                  isSelected
                    ? 'bg-white text-slate-950 border-white'
                    : 'bg-[#0B1222]/90 text-white border-white/20 group-hover:bg-[#0B1222]'
                }`}
              >
                {lm.id === 'gardens' && readyCropsCount > 0 ? (
                  <span className="inline-flex items-center gap-1">
                    <Sprout className="w-3 h-3 text-emerald-400" />
                    <span>{lm.shortNameTh}</span>
                  </span>
                ) : (
                  lm.shortNameTh
                )}
              </span>
            </button>
          );
        })}
      </div>

      {/* Zone Quick-Jump Controls (Single-line horizontal bar below Top HUD) */}
      {!zenHud && (
        <div className="pointer-events-none absolute top-14 left-2 right-2 z-20 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-1 p-1 rounded-xl bg-[#0B1222]/85 backdrop-blur-sm border border-white/15 shadow-lg overflow-x-auto no-scrollbar max-w-full">
            <button
              type="button"
              onClick={() => handleSelectZone('all')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                activeZone === 'all'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              ทั้งเมือง
            </button>
            {ISLAND_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => handleSelectZone(z.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                  activeZone === z.id
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-white/10'
                }`}
              >
                {z.labelTh}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Map Pan/Zoom Utility Controls (Bottom-Right) */}
      {!zenHud && (
        <div className="pointer-events-auto absolute bottom-16 right-3 z-20 flex flex-col gap-1 rounded-xl bg-[#0B1222]/90 border border-white/15 p-1 shadow-xl">
          <button
            type="button"
            onClick={() => handleZoomStep(0.2)}
            aria-label="ซูมเข้า"
            title="ซูมเข้า"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(-0.2)}
            aria-label="ซูมออก"
            title="ซูมออก"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleResetView}
            aria-label="รีเซ็ตมุมมองเมือง"
            title="รีเซ็ตมุมมอง"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-cyan-300 flex items-center justify-center cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
