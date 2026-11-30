import React, { useEffect, useRef, useState } from 'react';
import { Compass, Minimize2 } from 'lucide-react';
import {
  canalCenterZAtX,
  ISLAND_LANDMARKS,
  type IslandLandmarkId,
} from './islandProceduralAssets';

export interface PlayerRadarTelemetry {
  x: number;
  z: number;
  yaw: number;
  riding: boolean;
}

export interface TownMinimapRadarProps {
  playerRadarRef: React.MutableRefObject<PlayerRadarTelemetry>;
  selectedLandmarkId: IslandLandmarkId | null;
  nearbyLandmarkId: IslandLandmarkId | null;
  deliveryTarget?: { x: number; z: number; labelTh: string } | null;
  treasureChests?: Array<{ id: string; x: number; z: number; accentHex: string }>;
  volunteerLitter?: Array<{ id: string; x: number; z: number }>;
  hasThreatAlert?: boolean;
  compact?: boolean;
  onWarpLandmark: (id: IslandLandmarkId) => void;
}

const WORLD_BOUND = 64;

const worldToMapPx = (wx: number, wz: number, size: number) => ({
  px: ((wx + WORLD_BOUND) / (WORLD_BOUND * 2)) * size,
  py: ((wz + WORLD_BOUND) / (WORLD_BOUND * 2)) * size,
});

export const TownMinimapRadar: React.FC<TownMinimapRadarProps> = ({
  playerRadarRef,
  selectedLandmarkId,
  nearbyLandmarkId,
  deliveryTarget = null,
  treasureChests = [],
  volunteerLitter = [],
  hasThreatAlert = false,
  compact = false,
  onWarpLandmark,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const size = compact ? 98 : 124;

  const activeLm =
    (nearbyLandmarkId && ISLAND_LANDMARKS.find((l) => l.id === nearbyLandmarkId)) ||
    (selectedLandmarkId && ISLAND_LANDMARKS.find((l) => l.id === selectedLandmarkId)) ||
    null;

  useEffect(() => {
    if (collapsed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawFrame = () => {
      const t = performance.now() * 0.001;
      const pulse = 0.5 + 0.5 * Math.sin(t * 5);

      // 1. Ocean backdrop
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(0, 0, size, size);

      // 2. Expanded Island landmass
      const center = size / 2;
      const islandR = (60 / (WORLD_BOUND * 2)) * size;
      ctx.beginPath();
      ctx.arc(center, center, islandR, 0, Math.PI * 2);
      ctx.fillStyle = '#365314';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
      ctx.stroke();

      // Inner meadow ring
      ctx.beginPath();
      ctx.arc(center, center, islandR * 0.9, 0, Math.PI * 2);
      ctx.fillStyle = '#4d7c0f';
      ctx.fill();

      // 3. Canal curve & central bridge
      ctx.beginPath();
      for (let wx = -60; wx <= 60; wx += 4) {
        const pt = worldToMapPx(wx, canalCenterZAtX(wx), size);
        if (wx === -60) ctx.moveTo(pt.px, pt.py);
        else ctx.lineTo(pt.px, pt.py);
      }
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = compact ? 3.5 : 4.5;
      ctx.stroke();

      // Bridge over canal
      const br = worldToMapPx(0, canalCenterZAtX(0), size);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(br.px - 2.2, br.py - 3.5, 4.4, 7);

      // 4. Boulevard cross, inner ring & outer scenic ring promenade
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)';
      ctx.lineWidth = 1.6;
      const nPt = worldToMapPx(0, -50, size);
      const sPt = worldToMapPx(0, 48, size);
      const wPt = worldToMapPx(-52, 0, size);
      const ePt = worldToMapPx(52, 0, size);
      ctx.beginPath();
      ctx.moveTo(nPt.px, nPt.py);
      ctx.lineTo(sPt.px, sPt.py);
      ctx.moveTo(wPt.px, wPt.py);
      ctx.lineTo(ePt.px, ePt.py);
      ctx.stroke();

      const ringR = (17.5 / (WORLD_BOUND * 2)) * size;
      ctx.beginPath();
      ctx.arc(center, center, ringR, 0, Math.PI * 2);
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.stroke();

      const outerRingR = (39.5 / (WORLD_BOUND * 2)) * size;
      ctx.beginPath();
      ctx.arc(center, center, outerRingR, 0, Math.PI * 2);
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2.5, 2.5]);
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
      ctx.stroke();
      ctx.setLineDash([]);

      // 4B. Volunteer Litter spots (tiny eco-green dots)
      for (let i = 0; i < volunteerLitter.length; i++) {
        const lt = volunteerLitter[i];
        const pt = worldToMapPx(lt.x, lt.z, size);
        ctx.beginPath();
        ctx.arc(pt.px, pt.py, compact ? 1.3 : 1.6, 0, Math.PI * 2);
        ctx.fillStyle = '#86efac';
        ctx.fill();
      }

      // 4C. Unopened 8-Strand Treasure Chests (pulsing gold diamonds)
      for (let i = 0; i < treasureChests.length; i++) {
        const ch = treasureChests[i];
        const pt = worldToMapPx(ch.x, ch.z, size);
        const r = compact ? 2.1 : 2.6;
        ctx.save();
        ctx.translate(pt.px, pt.py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = '#ffffff';
        ctx.strokeRect(-r, -r, r * 2, r * 2);
        ctx.restore();
      }

      // 5. Landmarks (14 spots including School)
      for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
        const lm = ISLAND_LANDMARKS[i];
        const pt = worldToMapPx(lm.x, lm.z, size);
        const isSel = selectedLandmarkId === lm.id;
        const isNear = nearbyLandmarkId === lm.id;
        const isSchool = lm.id === 'school';

        if (isSel || isNear) {
          ctx.beginPath();
          ctx.arc(pt.px, pt.py, (compact ? 4.4 : 5.2) + pulse * 1.3, 0, Math.PI * 2);
          ctx.strokeStyle = isNear ? '#34d399' : '#facc15';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        if (hasThreatAlert && (lm.id === 'police' || lm.id === 'market')) {
          ctx.beginPath();
          ctx.arc(pt.px, pt.py, 4.8 + pulse * 2.0, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(244, 63, 94, 0.85)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(pt.px, pt.py, isSchool ? (compact ? 2.8 : 3.3) : compact ? 2.2 : 2.6, 0, Math.PI * 2);
        ctx.fillStyle = lm.accentHex;
        ctx.fill();
        ctx.lineWidth = isSchool ? 1.2 : 0.8;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }

      // 6. Active Delivery Mission Target Beacon
      if (deliveryTarget) {
        const dtPt = worldToMapPx(deliveryTarget.x, deliveryTarget.z, size);
        ctx.beginPath();
        ctx.arc(dtPt.px, dtPt.py, 4.5 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }

      // 7. Live Player Marker + Heading Chevron
      const tel = playerRadarRef.current;
      const pPt = worldToMapPx(tel.x, tel.z, size);

      if (tel.riding) {
        ctx.beginPath();
        ctx.arc(pPt.px, pPt.py, 5.5 + pulse * 1.4, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.28)';
        ctx.fill();
      }

      ctx.save();
      ctx.translate(pPt.px, pPt.py);
      // Player yaw = 0 faces +Z (down on minimap), yaw = PI/2 faces +X (right on minimap)
      ctx.rotate(-tel.yaw);
      ctx.beginPath();
      ctx.moveTo(0, 5.2);
      ctx.lineTo(-3.4, -3.4);
      ctx.lineTo(0, -1.4);
      ctx.lineTo(3.4, -3.4);
      ctx.closePath();
      ctx.fillStyle = tel.riding ? '#22d3ee' : '#fef08a';
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();
      ctx.restore();
    };

    drawFrame();
    const timer = window.setInterval(drawFrame, 90);
    return () => window.clearInterval(timer);
  }, [
    collapsed,
    size,
    compact,
    playerRadarRef,
    selectedLandmarkId,
    nearbyLandmarkId,
    deliveryTarget,
    treasureChests,
    volunteerLitter,
    hasThreatAlert,
  ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const wx = (cx / rect.width) * (WORLD_BOUND * 2) - WORLD_BOUND;
    const wz = (cy / rect.height) * (WORLD_BOUND * 2) - WORLD_BOUND;

    let nearest: IslandLandmarkId | null = null;
    let bestD = Infinity;
    for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
      const lm = ISLAND_LANDMARKS[i];
      const d = Math.hypot(wx - lm.x, wz - lm.z);
      if (d < 9.5 && d < bestD) {
        bestD = d;
        nearest = lm.id;
      }
    }
    if (nearest) {
      onWarpLandmark(nearest);
    }
  };

  if (collapsed) {
    return (
      <button
        type="button"
        onClick={() => setCollapsed(false)}
        title="แสดงมินิแมปแผนที่เมือง"
        aria-label="แสดงมินิแมป"
        className="pointer-events-auto h-9 px-2.5 rounded-full bg-slate-950/55 hover:bg-slate-950/75 backdrop-blur-md border border-cyan-300/35 text-white inline-flex items-center gap-1.5 text-[11px] font-black cursor-pointer shadow-lg transition"
      >
        <Compass className="w-4 h-4 text-sky-300 shrink-0" />
        <span>แผนที่</span>
      </button>
    );
  }

  return (
    <div className="pointer-events-auto rounded-2xl bg-slate-950/55 backdrop-blur-md border border-cyan-300/35 p-1.5 shadow-xl text-white select-none">
      <div className="flex items-center justify-between gap-1 pb-1 px-0.5">
        <span className="text-[10px] font-black text-sky-200 truncate max-w-[78px]">
          {activeLm ? activeLm.shortNameTh : 'เรดาร์เมือง'}
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="ย่อมินิแมป"
          aria-label="ย่อมินิแมป"
          className="w-5 h-5 rounded-md bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Minimize2 className="w-3 h-3" />
        </button>
      </div>
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        style={{ width: size, height: size }}
        title="แตะจุดสถานที่บนเรดาร์เพื่อวาร์ปไปทันที"
        className="rounded-xl block cursor-pointer border border-white/20"
      />
      <p className="text-[9px] text-slate-300 text-center font-semibold pt-0.5 truncate max-w-[122px]">
        แตะจุดสีเพื่อวาร์ป
      </p>
    </div>
  );
};
