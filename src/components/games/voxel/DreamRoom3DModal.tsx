import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Armchair,
  Check,
  Coins,
  Home,
  MousePointerClick,
  Package,
  Palette,
  RotateCw,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  calculateDreamRoomComfort,
  DREAM_ROOM_GRID_SIZE,
  getRoomFurnitureStorageCounts,
  ROOM_FLOOR_THEMES,
  ROOM_FURNITURE_CATALOG,
  ROOM_WALL_THEMES,
  type AvatarWardrobeConfig,
  type DreamTownState,
  type RoomFloorTheme,
  type RoomFurnitureType,
  type RoomPlacedFurniture,
  type RoomWallTheme,
} from '../../../lib/dreamTownEngine';
import {
  buildPlayerAvatarRig,
  IslandAssetTracker,
  type PlayerRigHandles,
} from '../geminisland/islandProceduralAssets';

export interface DreamRoomGuestProfile {
  id: string;
  nameTh: string;
  wardrobe: AvatarWardrobeConfig;
}

export interface DreamRoom3DModalProps {
  dreamState: DreamTownState;
  coins: number;
  readOnly?: boolean;
  inviteableGuests?: DreamRoomGuestProfile[];
  invitedGuestId?: string | null;
  onInviteGuest?: (guestId: string | null) => void;
  onHangoutSession?: (guestNameTh: string) => void;
  onPlaceFurniture: (type: RoomFurnitureType, gx: number, gz: number) => void;
  onBuyFurnitureToBag?: (type: RoomFurnitureType) => void;
  onRotateFurniture: (id: string) => void;
  onRemoveFurniture: (id: string) => void;
  onUpdateThemes: (patch: { wallTheme?: RoomWallTheme; floorTheme?: RoomFloorTheme }) => void;
  onUnlockOrSelectTheme?: (kind: 'wall' | 'floor', themeId: RoomWallTheme | RoomFloorTheme) => void;
  onClose: () => void;
}

const TILE_SIZE = 1.25;
const ROOM_SPAN = DREAM_ROOM_GRID_SIZE * TILE_SIZE; // 7.5
const HALF_SPAN = ROOM_SPAN / 2; // 3.75

const ROOM_CAMERA_QUADRANTS: Array<{ x: number; y: number; z: number }> = [
  { x: 10.5, y: 8.8, z: 10.5 },
  { x: -10.5, y: 8.8, z: 10.5 },
  { x: -10.5, y: 8.8, z: -10.5 },
  { x: 10.5, y: 8.8, z: -10.5 },
];

const _roomCamGoal = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl =
      (probe.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probe.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /swiftshader|llvmpipe|softpipe|software|warp|basic render/i.test(renderer);
  } catch {
    return true;
  }
}

function gridToRoomWorld(gx: number, gz: number): { x: number; z: number } {
  return {
    x: -HALF_SPAN + (gx + 0.5) * TILE_SIZE,
    z: -HALF_SPAN + (gz + 0.5) * TILE_SIZE,
  };
}

function createRoomFloorTexture(
  tracker: IslandAssetTracker,
  theme: RoomFloorTheme
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const step = size / DREAM_ROOM_GRID_SIZE;
    for (let gz = 0; gz < DREAM_ROOM_GRID_SIZE; gz++) {
      for (let gx = 0; gx < DREAM_ROOM_GRID_SIZE; gx++) {
        const even = (gx + gz) % 2 === 0;
        if (theme === 'oak_warm') {
          ctx.fillStyle = even ? '#c27d43' : '#b26f37';
        } else if (theme === 'birch_light') {
          ctx.fillStyle = even ? '#ebd5b8' : '#dfc6a4';
        } else if (theme === 'herringbone_walnut') {
          ctx.fillStyle = even ? '#78350f' : '#5c280b';
        } else if (theme === 'marble_cream') {
          ctx.fillStyle = even ? '#f8fafc' : '#e2e8f0';
        } else {
          ctx.fillStyle = even ? '#e2e8f0' : '#cbd5e1';
        }
        ctx.fillRect(gx * step, gz * step, step, step);
        // Subtle plank, herringbone or marble vein detail
        if (theme === 'herringbone_walnut') {
          ctx.fillStyle = 'rgba(255,215,170,0.12)';
          ctx.fillRect(gx * step + step * 0.25, gz * step, 3, step);
        } else if (theme === 'marble_cream') {
          ctx.strokeStyle = 'rgba(148,163,184,0.35)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(gx * step + 6, gz * step + 10);
          ctx.lineTo((gx + 1) * step - 8, (gz + 1) * step - 8);
          ctx.stroke();
        } else {
          ctx.fillStyle = 'rgba(0,0,0,0.06)';
          ctx.fillRect(gx * step, gz * step + step * 0.48, step, 2);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1;
        ctx.strokeRect(gx * step + 0.5, gz * step + 0.5, step - 1, step - 1);
      }
    }
  }
  const tex = tracker.trackTex(new THREE.CanvasTexture(canvas));
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function addBoxMesh(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildFurnitureMesh(
  tracker: IslandAssetTracker,
  item: RoomPlacedFurniture
): THREE.Group {
  const g = new THREE.Group();
  const oakMat = tracker.mat({ color: '#a16207', roughness: 0.65 });
  const darkWoodMat = tracker.mat({ color: '#5c3a21', roughness: 0.7 });
  const whiteMat = tracker.mat({ color: '#f8fafc', roughness: 0.65 });
  const creamMat = tracker.mat({ color: '#fef3c7', roughness: 0.72 });

  switch (item.type) {
    case 'bed_cozy': {
      const blanketMat = tracker.mat({ color: '#fb7185', roughness: 0.72 });
      const pillowMat = tracker.mat({ color: '#ffffff', roughness: 0.7 });
      // Frame & headboard
      addBoxMesh(tracker, g, 1.05, 0.22, 1.12, 0, 0.16, 0, oakMat);
      addBoxMesh(tracker, g, 1.05, 0.68, 0.1, 0, 0.38, -0.5, oakMat);
      // Legs
      for (const lx of [-0.46, 0.46]) {
        for (const lz of [-0.48, 0.48]) {
          addBoxMesh(tracker, g, 0.08, 0.1, 0.08, lx, 0.05, lz, darkWoodMat);
        }
      }
      // Mattress + folded cozy blanket + 2 pillows
      addBoxMesh(tracker, g, 0.96, 0.16, 1.0, 0, 0.34, 0.02, creamMat);
      addBoxMesh(tracker, g, 0.98, 0.18, 0.64, 0, 0.35, 0.21, blanketMat);
      addBoxMesh(tracker, g, 0.38, 0.12, 0.22, -0.22, 0.46, -0.31, pillowMat);
      addBoxMesh(tracker, g, 0.38, 0.12, 0.22, 0.22, 0.46, -0.31, pillowMat);
      break;
    }
    case 'study_desk': {
      const screenGlow = tracker.mat({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.65,
        roughness: 0.2,
      });
      const metalMat = tracker.mat({ color: '#475569', roughness: 0.4, metalness: 0.55 });
      // Desktop & 4 legs
      addBoxMesh(tracker, g, 1.08, 0.08, 0.68, 0, 0.62, -0.1, oakMat);
      for (const lx of [-0.48, 0.48]) {
        for (const lz of [-0.38, 0.18]) {
          addBoxMesh(tracker, g, 0.07, 0.6, 0.07, lx, 0.3, lz, darkWoodMat);
        }
      }
      // Laptop
      addBoxMesh(tracker, g, 0.38, 0.03, 0.26, -0.05, 0.68, -0.05, metalMat);
      const lid = addBoxMesh(tracker, g, 0.38, 0.24, 0.03, -0.05, 0.8, -0.18, metalMat);
      lid.rotation.x = -0.18;
      const lcd = addBoxMesh(tracker, g, 0.33, 0.19, 0.015, -0.05, 0.8, -0.165, screenGlow, false);
      lcd.rotation.x = -0.18;
      // Desk lamp
      const lampMat = tracker.mat({ color: '#f59e0b', emissive: '#fbbf24', emissiveIntensity: 0.5 });
      addBoxMesh(tracker, g, 0.14, 0.04, 0.14, 0.35, 0.68, -0.24, metalMat);
      addBoxMesh(tracker, g, 0.04, 0.28, 0.04, 0.35, 0.82, -0.24, metalMat);
      addBoxMesh(tracker, g, 0.16, 0.12, 0.16, 0.31, 0.96, -0.18, lampMat);
      // Small stool
      addBoxMesh(tracker, g, 0.4, 0.07, 0.4, 0, 0.38, 0.36, creamMat);
      addBoxMesh(tracker, g, 0.1, 0.36, 0.1, 0, 0.18, 0.36, metalMat);
      break;
    }
    case 'bookshelf': {
      addBoxMesh(tracker, g, 1.02, 1.35, 0.38, 0, 0.68, -0.25, oakMat);
      // Shelving recesses + colorful book spines
      const shelfColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#a855f7', '#06b6d4'];
      for (let row = 0; row < 3; row++) {
        const sy = 0.26 + row * 0.38;
        addBoxMesh(tracker, g, 0.92, 0.05, 0.34, 0, sy, -0.21, darkWoodMat);
        for (let b = 0; b < 5; b++) {
          const bMat = tracker.mat({ color: shelfColors[(row * 5 + b) % shelfColors.length], roughness: 0.6 });
          const bh = 0.22 + ((row + b) % 3) * 0.03;
          addBoxMesh(tracker, g, 0.11, bh, 0.24, -0.32 + b * 0.16, sy + 0.03 + bh / 2, -0.17, bMat);
        }
      }
      break;
    }
    case 'sofa_lounge': {
      const cushionMat = tracker.mat({ color: '#10b981', roughness: 0.78 });
      const accentPillow = tracker.mat({ color: '#fef08a', roughness: 0.7 });
      // Base, seat cushions, backrest, armrests
      addBoxMesh(tracker, g, 1.08, 0.18, 0.72, 0, 0.14, 0, darkWoodMat);
      addBoxMesh(tracker, g, 0.94, 0.16, 0.6, 0, 0.3, 0.04, cushionMat);
      addBoxMesh(tracker, g, 1.08, 0.46, 0.18, 0, 0.48, -0.27, cushionMat);
      addBoxMesh(tracker, g, 0.14, 0.32, 0.72, -0.47, 0.36, 0, cushionMat);
      addBoxMesh(tracker, g, 0.14, 0.32, 0.72, 0.47, 0.36, 0, cushionMat);
      const pil = addBoxMesh(tracker, g, 0.22, 0.2, 0.12, -0.28, 0.46, -0.1, accentPillow);
      pil.rotation.x = -0.2;
      break;
    }
    case 'espresso_bar': {
      const counterMat = tracker.mat({ color: '#78350f', roughness: 0.6 });
      const chromeMat = tracker.mat({ color: '#e2e8f0', metalness: 0.75, roughness: 0.22 });
      const cupMat = tracker.mat({ color: '#ffffff', roughness: 0.3 });
      addBoxMesh(tracker, g, 1.06, 0.64, 0.58, 0, 0.32, 0, counterMat);
      addBoxMesh(tracker, g, 1.12, 0.07, 0.64, 0, 0.67, 0, creamMat);
      // Espresso machine
      addBoxMesh(tracker, g, 0.38, 0.34, 0.32, -0.2, 0.87, -0.06, chromeMat);
      addBoxMesh(tracker, g, 0.26, 0.08, 0.18, -0.2, 0.75, 0.08, darkWoodMat);
      // Two coffee mugs
      for (const mx of [0.24, 0.4]) {
        const mug = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.05, 0.045, 0.1, 10)), cupMat);
        mug.position.set(mx, 0.75, 0.1);
        mug.castShadow = true;
        g.add(mug);
      }
      break;
    }
    case 'hydroponic_shelf': {
      const frameMat = tracker.mat({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 });
      const leafMat = tracker.mat({ color: '#22c55e', roughness: 0.55 });
      const growLed = tracker.mat({ color: '#e879f9', emissive: '#d946ef', emissiveIntensity: 0.85 });
      for (const px of [-0.46, 0.46]) {
        for (const pz of [-0.26, 0.26]) {
          addBoxMesh(tracker, g, 0.06, 1.25, 0.06, px, 0.625, pz, frameMat);
        }
      }
      for (const ty of [0.35, 0.82]) {
        addBoxMesh(tracker, g, 0.92, 0.08, 0.52, 0, ty, 0, whiteMat);
        addBoxMesh(tracker, g, 0.84, 0.03, 0.1, 0, ty + 0.34, 0, growLed, false);
        for (let p = -1; p <= 1; p++) {
          const sprout = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), leafMat);
          sprout.scale.set(1.15, 0.9, 1.15);
          sprout.position.set(p * 0.27, ty + 0.12, 0);
          sprout.castShadow = true;
          g.add(sprout);
        }
      }
      break;
    }
    case 'gaming_rig': {
      const deskMat = tracker.mat({ color: '#1e293b', roughness: 0.5 });
      const monGlow = tracker.mat({ color: '#6366f1', emissive: '#4f46e5', emissiveIntensity: 0.75 });
      const rgbMat = tracker.mat({ color: '#ec4899', emissive: '#ec4899', emissiveIntensity: 0.8 });
      addBoxMesh(tracker, g, 1.1, 0.08, 0.66, 0, 0.62, -0.08, deskMat);
      for (const lx of [-0.48, 0.48]) {
        addBoxMesh(tracker, g, 0.07, 0.6, 0.56, lx, 0.3, -0.08, deskMat);
      }
      // Dual monitors
      for (const mx of [-0.24, 0.2]) {
        const mon = addBoxMesh(tracker, g, 0.38, 0.28, 0.04, mx, 0.88, -0.25, deskMat);
        mon.rotation.y = mx < 0 ? 0.16 : -0.16;
        const scr = addBoxMesh(tracker, g, 0.34, 0.24, 0.02, mx, 0.88, -0.23, monGlow, false);
        scr.rotation.y = mon.rotation.y;
      }
      // PC Tower with RGB strip
      addBoxMesh(tracker, g, 0.18, 0.36, 0.34, 0.43, 0.84, -0.14, deskMat);
      addBoxMesh(tracker, g, 0.03, 0.3, 0.03, 0.36, 0.84, 0.03, rgbMat, false);
      // Gaming chair
      addBoxMesh(tracker, g, 0.44, 0.08, 0.42, 0, 0.36, 0.36, deskMat);
      addBoxMesh(tracker, g, 0.4, 0.52, 0.09, 0, 0.64, 0.53, rgbMat);
      break;
    }
    case 'dining_table': {
      const clothMat = tracker.mat({ color: '#fef3c7', roughness: 0.72 });
      const plateMat = tracker.mat({ color: '#ffffff', roughness: 0.35 });
      const foodMat = tracker.mat({ color: '#f97316', roughness: 0.55 });
      addBoxMesh(tracker, g, 0.98, 0.08, 0.78, 0, 0.56, 0, oakMat);
      addBoxMesh(tracker, g, 0.46, 0.02, 0.78, 0, 0.61, 0, clothMat, false);
      for (const lx of [-0.4, 0.4]) {
        for (const lz of [-0.3, 0.3]) {
          addBoxMesh(tracker, g, 0.07, 0.54, 0.07, lx, 0.27, lz, darkWoodMat);
        }
      }
      // 2 stools + centerpiece dish
      for (const sz of [-0.48, 0.48]) {
        addBoxMesh(tracker, g, 0.34, 0.06, 0.28, 0, 0.34, sz, creamMat);
        addBoxMesh(tracker, g, 0.14, 0.32, 0.14, 0, 0.16, sz, darkWoodMat);
      }
      const dish = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.12, 0.04, 12)), plateMat);
      dish.position.set(0, 0.63, 0);
      g.add(dish);
      const cake = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.09, 0.08, 10)), foodMat);
      cake.position.set(0, 0.68, 0);
      g.add(cake);
      break;
    }
    case 'tv_console': {
      const darkSlate = tracker.mat({ color: '#0f172a', roughness: 0.35 });
      const screenGlow = tracker.mat({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.55,
        roughness: 0.2,
      });
      // Console cabinet
      addBoxMesh(tracker, g, 1.06, 0.36, 0.42, 0, 0.22, -0.1, oakMat);
      addBoxMesh(tracker, g, 0.44, 0.26, 0.05, -0.25, 0.22, 0.11, creamMat);
      addBoxMesh(tracker, g, 0.44, 0.26, 0.05, 0.25, 0.22, 0.11, creamMat);
      // Stand & Flat Screen TV
      addBoxMesh(tracker, g, 0.18, 0.14, 0.12, 0, 0.47, -0.1, darkSlate);
      addBoxMesh(tracker, g, 0.96, 0.56, 0.05, 0, 0.78, -0.12, darkSlate);
      addBoxMesh(tracker, g, 0.88, 0.48, 0.02, 0, 0.78, -0.09, screenGlow, false);
      break;
    }
    case 'wardrobe_cabinet': {
      const teakMat = tracker.mat({ color: '#92400e', roughness: 0.62 });
      const goldKnob = tracker.mat({ color: '#fbbf24', metalness: 0.65, roughness: 0.25 });
      addBoxMesh(tracker, g, 0.98, 1.48, 0.52, 0, 0.76, -0.12, teakMat);
      addBoxMesh(tracker, g, 1.04, 0.08, 0.56, 0, 1.52, -0.12, darkWoodMat);
      // Double doors & handles
      addBoxMesh(tracker, g, 0.44, 1.32, 0.04, -0.24, 0.76, 0.15, creamMat);
      addBoxMesh(tracker, g, 0.44, 1.32, 0.04, 0.24, 0.76, 0.15, creamMat);
      addBoxMesh(tracker, g, 0.04, 0.18, 0.04, -0.06, 0.76, 0.19, goldKnob);
      addBoxMesh(tracker, g, 0.04, 0.18, 0.04, 0.06, 0.76, 0.19, goldKnob);
      break;
    }
    case 'piano_corner': {
      const bodyMat = tracker.mat({ color: '#1e1b4b', roughness: 0.4 });
      const keysWhite = tracker.mat({ color: '#ffffff', roughness: 0.35 });
      const keysBlack = tracker.mat({ color: '#0f172a', roughness: 0.4 });
      addBoxMesh(tracker, g, 1.08, 0.16, 0.48, 0, 0.62, -0.1, bodyMat);
      addBoxMesh(tracker, g, 1.04, 0.34, 0.12, 0, 0.86, -0.28, bodyMat);
      addBoxMesh(tracker, g, 0.08, 0.58, 0.42, -0.48, 0.3, -0.1, bodyMat);
      addBoxMesh(tracker, g, 0.08, 0.58, 0.42, 0.48, 0.3, -0.1, bodyMat);
      // Keybed
      addBoxMesh(tracker, g, 0.96, 0.06, 0.24, 0, 0.72, 0.05, keysWhite);
      for (let k = -4; k <= 4; k++) {
        if (k === 0 || k === 3) continue;
        addBoxMesh(tracker, g, 0.05, 0.04, 0.14, k * 0.095, 0.76, 0.01, keysBlack);
      }
      // Piano bench
      addBoxMesh(tracker, g, 0.56, 0.08, 0.3, 0, 0.38, 0.38, darkWoodMat);
      addBoxMesh(tracker, g, 0.06, 0.34, 0.24, -0.22, 0.18, 0.38, bodyMat);
      addBoxMesh(tracker, g, 0.06, 0.34, 0.24, 0.22, 0.18, 0.38, bodyMat);
      break;
    }
    case 'potted_monstera':
    default: {
      const potMat = tracker.mat({ color: '#ea580c', roughness: 0.72 });
      const soilMat = tracker.mat({ color: '#451a03', roughness: 0.9 });
      const leafMat = tracker.mat({ color: '#16a34a', roughness: 0.52 });
      const pot = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.17, 0.32, 12)),
        potMat
      );
      pot.position.y = 0.16;
      pot.castShadow = true;
      g.add(pot);
      const soil = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12)),
        soilMat
      );
      soil.position.y = 0.31;
      g.add(soil);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), leafMat);
        leaf.scale.set(1.15, 0.22, 1.55);
        leaf.position.set(Math.cos(ang) * 0.22, 0.55 + (i % 2) * 0.14, Math.sin(ang) * 0.22);
        leaf.rotation.y = -ang;
        leaf.rotation.x = 0.35;
        leaf.castShadow = true;
        g.add(leaf);
      }
      break;
    }
  }
  return g;
}

export const DreamRoom3DModal: React.FC<DreamRoom3DModalProps> = ({
  dreamState,
  coins,
  readOnly = false,
  inviteableGuests = [],
  invitedGuestId = null,
  onInviteGuest,
  onHangoutSession,
  onPlaceFurniture,
  onBuyFurnitureToBag,
  onRotateFurniture,
  onRemoveFurniture,
  onUpdateThemes,
  onUnlockOrSelectTheme,
  onClose,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [catalogPopupOpen, setCatalogPopupOpen] = useState(false);
  const [catalogTab, setCatalogTab] = useState<'furniture' | 'themes'>('furniture');
  const [roomToolMode, setRoomToolMode] = useState<'select' | 'place'>('select');
  const [selectedFurnitureType, setSelectedFurnitureType] = useState<RoomFurnitureType>('sofa_lounge');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [cameraQuadrant, setCameraQuadrant] = useState(0);
  const [guestMenuOpen, setGuestMenuOpen] = useState(false);
  const [hangoutDone, setHangoutDone] = useState(false);

  const invitedGuest = useMemo(
    () => inviteableGuests.find((g) => g.id === invitedGuestId) || null,
    [inviteableGuests, invitedGuestId]
  );

  const comfortScore = useMemo(
    () =>
      calculateDreamRoomComfort(
        dreamState.roomDecor,
        dreamState.equippedExteriorDecorIds || []
      ),
    [dreamState.roomDecor, dreamState.equippedExteriorDecorIds]
  );

  const selectedPlacedItem = useMemo(
    () => dreamState.roomDecor.placedFurniture.find((f) => f.id === selectedItemId) || null,
    [dreamState.roomDecor.placedFurniture, selectedItemId]
  );

  const selectedFurnitureDef = useMemo(
    () => ROOM_FURNITURE_CATALOG.find((f) => f.type === selectedFurnitureType) || ROOM_FURNITURE_CATALOG[0],
    [selectedFurnitureType]
  );

  // Sync refs for Three.js pointer handler without re-mounting WebGLRenderer
  const latestPropsRef = useRef({
    roomDecor: dreamState.roomDecor,
    wardrobe: dreamState.wardrobe,
    invitedGuestWardrobe: invitedGuest?.wardrobe || null,
    readOnly,
    roomToolMode,
    selectedFurnitureType,
    onPlaceFurniture,
  });
  latestPropsRef.current = {
    roomDecor: dreamState.roomDecor,
    wardrobe: dreamState.wardrobe,
    invitedGuestWardrobe: invitedGuest?.wardrobe || null,
    readOnly,
    roomToolMode,
    selectedFurnitureType,
    onPlaceFurniture,
  };

  const sceneSyncRef = useRef<(() => void) | null>(null);
  const camSnapRef = useRef<{ quadrant: number } | null>(null);

  useEffect(() => {
    sceneSyncRef.current?.();
  }, [dreamState.roomDecor, dreamState.wardrobe, invitedGuest?.id]);

  const handleRotateCam = useCallback(() => {
    setCameraQuadrant((q) => {
      const next = (q + 1) % ROOM_CAMERA_QUADRANTS.length;
      camSnapRef.current = { quadrant: next };
      return next;
    });
  }, []);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || 900;
    const height = container.clientHeight || 620;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#dff2ff');

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const frustumSize = 11.2;
    const aspect = width / Math.max(1, height);
    const camera = new THREE.OrthographicCamera(
      (-frustumSize * aspect) / 2,
      (frustumSize * aspect) / 2,
      frustumSize / 2,
      -frustumSize / 2,
      0.1,
      90
    );
    camera.position.set(
      ROOM_CAMERA_QUADRANTS[0].x,
      ROOM_CAMERA_QUADRANTS[0].y,
      ROOM_CAMERA_QUADRANTS[0].z
    );
    camera.lookAt(0, 0.9, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.9, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minZoom = 0.7;
    controls.maxZoom = 2.0;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.44;
    controls.update();

    let isSnappingCam = false;
    const onControlStart = () => {
      isSnappingCam = false;
    };
    controls.addEventListener('start', onControlStart);

    // Warm indoor + sunlight lighting
    scene.add(new THREE.HemisphereLight('#fffbeb', '#334155', 0.85));
    const sun = new THREE.DirectionalLight('#fff5db', 1.45);
    sun.position.set(8, 12, 7);
    if (!isSoftwareGl) {
      sun.castShadow = true;
      sun.shadow.mapSize.set(1024, 1024);
      sun.shadow.camera.left = -7;
      sun.shadow.camera.right = 7;
      sun.shadow.camera.top = 7;
      sun.shadow.camera.bottom = -7;
      sun.shadow.bias = -0.0008;
    }
    scene.add(sun);

    const staticTracker = new IslandAssetTracker();
    let dynamicTracker = new IslandAssetTracker();
    const roomShellGroup = new THREE.Group();
    const dynamicGroup = new THREE.Group();
    scene.add(roomShellGroup);
    scene.add(dynamicGroup);

    // Sub-floor plinth base
    const plinthMesh = new THREE.Mesh(
      staticTracker.trackGeo(new THREE.BoxGeometry(ROOM_SPAN + 0.4, 0.42, ROOM_SPAN + 0.4)),
      staticTracker.mat({ color: '#1e293b', roughness: 0.78 })
    );
    plinthMesh.position.y = -0.22;
    plinthMesh.receiveShadow = true;
    staticTracker.trackGeo(plinthMesh.geometry);
    scene.add(plinthMesh);

    // Floor picking plane
    const floorHitbox = new THREE.Mesh(
      staticTracker.trackGeo(new THREE.PlaneGeometry(ROOM_SPAN, ROOM_SPAN)),
      staticTracker.mat({ visible: false })
    );
    floorHitbox.rotation.x = -Math.PI / 2;
    floorHitbox.position.y = 0.01;
    scene.add(floorHitbox);

    // Hover placement guide box
    const hoverMatOk = staticTracker.mat({
      color: '#34d399',
      transparent: true,
      opacity: 0.45,
      roughness: 0.3,
    });
    const hoverMatErr = staticTracker.mat({
      color: '#fb7185',
      transparent: true,
      opacity: 0.48,
      roughness: 0.3,
    });
    const hoverBox = new THREE.Mesh(
      staticTracker.trackGeo(new THREE.BoxGeometry(TILE_SIZE * 0.9, 0.14, TILE_SIZE * 0.9)),
      hoverMatOk
    );
    hoverBox.visible = false;
    scene.add(hoverBox);

    let furnitureHitboxes: THREE.Mesh[] = [];
    let playerRig: PlayerRigHandles | null = null;
    let guestRig: PlayerRigHandles | null = null;

    const rebuildRoomScene = () => {
      while (roomShellGroup.children.length > 0) {
        roomShellGroup.remove(roomShellGroup.children[0]);
      }
      while (dynamicGroup.children.length > 0) {
        dynamicGroup.remove(dynamicGroup.children[0]);
      }
      dynamicTracker.dispose();
      dynamicTracker = new IslandAssetTracker();
      furnitureHitboxes = [];
      guestRig = null;

      const { roomDecor, wardrobe, invitedGuestWardrobe } = latestPropsRef.current;

      // 1. Floor surface
      const floorTex = createRoomFloorTexture(dynamicTracker, roomDecor.floorTheme);
      const floorMesh = new THREE.Mesh(
        dynamicTracker.trackGeo(new THREE.PlaneGeometry(ROOM_SPAN, ROOM_SPAN)),
        dynamicTracker.mat({ map: floorTex, roughness: 0.72 })
      );
      floorMesh.rotation.x = -Math.PI / 2;
      floorMesh.receiveShadow = true;
      roomShellGroup.add(floorMesh);

      // Cozy center woven rug
      const rugMesh = addBoxMesh(
        dynamicTracker,
        roomShellGroup,
        TILE_SIZE * 2.6,
        0.025,
        TILE_SIZE * 2.2,
        0.1,
        0.015,
        0.35,
        dynamicTracker.mat({ color: '#fde68a', roughness: 0.92 }),
        false
      );
      rugMesh.receiveShadow = true;
      addBoxMesh(
        dynamicTracker,
        roomShellGroup,
        TILE_SIZE * 2.2,
        0.028,
        TILE_SIZE * 1.8,
        0.1,
        0.017,
        0.35,
        dynamicTracker.mat({ color: '#fca5a5', roughness: 0.92 }),
        false
      );

      // 2. Cutaway dollhouse back walls (-Z and -X)
      const wallMeta = ROOM_WALL_THEMES.find((w) => w.id === roomDecor.wallTheme) || ROOM_WALL_THEMES[0];
      const wallMat = dynamicTracker.mat({ color: wallMeta.colorHex, roughness: 0.85 });
      const trimMat = dynamicTracker.mat({ color: '#ffffff', roughness: 0.55 });
      const wallH = 3.2;

      // Back wall (-Z)
      addBoxMesh(dynamicTracker, roomShellGroup, ROOM_SPAN + 0.2, wallH, 0.2, 0, wallH / 2, -HALF_SPAN - 0.1, wallMat);
      addBoxMesh(dynamicTracker, roomShellGroup, ROOM_SPAN + 0.2, 0.14, 0.24, 0, 0.07, -HALF_SPAN - 0.09, trimMat);

      // Left wall (-X)
      addBoxMesh(dynamicTracker, roomShellGroup, 0.2, wallH, ROOM_SPAN + 0.2, -HALF_SPAN - 0.1, wallH / 2, 0, wallMat);
      addBoxMesh(dynamicTracker, roomShellGroup, 0.24, 0.14, ROOM_SPAN + 0.2, -HALF_SPAN - 0.09, 0.07, 0, trimMat);

      // Cozy sunny window on Back Wall
      const skyPaneMat = dynamicTracker.mat({
        color: '#bae6fd',
        emissive: '#38bdf8',
        emissiveIntensity: 0.38,
        roughness: 0.15,
      });
      addBoxMesh(dynamicTracker, roomShellGroup, 1.9, 1.35, 0.08, -0.6, 1.85, -HALF_SPAN + 0.02, trimMat);
      addBoxMesh(dynamicTracker, roomShellGroup, 1.66, 1.12, 0.09, -0.6, 1.85, -HALF_SPAN + 0.03, skyPaneMat, false);
      addBoxMesh(dynamicTracker, roomShellGroup, 0.08, 1.18, 0.11, -0.6, 1.85, -HALF_SPAN + 0.04, trimMat);
      addBoxMesh(dynamicTracker, roomShellGroup, 2.05, 0.08, 0.22, -0.6, 1.15, -HALF_SPAN + 0.06, trimMat);

      // Picture frame on Left Wall
      addBoxMesh(dynamicTracker, roomShellGroup, 0.08, 0.95, 1.25, -HALF_SPAN + 0.02, 1.95, 0.4, trimMat);
      addBoxMesh(
        dynamicTracker,
        roomShellGroup,
        0.09,
        0.78,
        1.08,
        -HALF_SPAN + 0.03,
        1.95,
        0.4,
        dynamicTracker.mat({ color: '#818cf8', roughness: 0.6 }),
        false
      );

      // 3. Furniture pieces
      roomDecor.placedFurniture.forEach((item) => {
        const { x, z } = gridToRoomWorld(item.gx, item.gz);
        const fMesh = buildFurnitureMesh(dynamicTracker, item);
        fMesh.position.set(x, 0, z);
        fMesh.rotation.y = item.rotY;
        dynamicGroup.add(fMesh);

        const hb = new THREE.Mesh(
          dynamicTracker.trackGeo(new THREE.BoxGeometry(TILE_SIZE * 0.92, 1.25, TILE_SIZE * 0.92)),
          dynamicTracker.mat({ visible: false })
        );
        hb.position.set(x, 0.62, z);
        hb.userData.furnitureId = item.id;
        dynamicGroup.add(hb);
        furnitureHitboxes.push(hb);
      });

      // 4. Player Avatar standing comfortably in an open spot (fallback center)
      const occupiedSet = new Set(roomDecor.placedFurniture.map((f) => `${f.gx},${f.gz}`));
      const candidateSpots: Array<[number, number]> = [
        [3, 3],
        [2, 3],
        [3, 4],
        [4, 3],
        [2, 2],
        [5, 5],
        [4, 4],
        [2, 4],
      ];
      const spot =
        candidateSpots.find(([gx, gz]) => !occupiedSet.has(`${gx},${gz}`)) || [3, 3];
      const avatarPos = gridToRoomWorld(spot[0], spot[1]);
      playerRig = buildPlayerAvatarRig(
        dynamicTracker,
        wardrobe.outfitColor,
        'walk',
        'none',
        wardrobe
      );
      playerRig.root.scale.setScalar(0.72);
      playerRig.root.position.set(avatarPos.x, 0, avatarPos.z);
      playerRig.root.rotation.y = Math.PI * 0.25;
      dynamicGroup.add(playerRig.root);

      // 5. Optional Invited Neighbor Co-op Hangout Avatar
      if (invitedGuestWardrobe) {
        const guestSpot =
          candidateSpots.find(
            ([gx, gz]) =>
              !(gx === spot[0] && gz === spot[1]) && !occupiedSet.has(`${gx},${gz}`)
          ) || [4, 4];
        const guestPos = gridToRoomWorld(guestSpot[0], guestSpot[1]);
        guestRig = buildPlayerAvatarRig(
          dynamicTracker,
          invitedGuestWardrobe.outfitColor,
          'walk',
          'none',
          invitedGuestWardrobe
        );
        guestRig.root.scale.setScalar(0.72);
        guestRig.root.position.set(guestPos.x, 0, guestPos.z);
        guestRig.root.rotation.y = Math.atan2(
          avatarPos.x - guestPos.x,
          avatarPos.z - guestPos.z
        );
        playerRig.root.rotation.y = Math.atan2(
          guestPos.x - avatarPos.x,
          guestPos.z - avatarPos.z
        );
        dynamicGroup.add(guestRig.root);
      }
    };

    rebuildRoomScene();
    sceneSyncRef.current = rebuildRoomScene;

    // Pointer interaction
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      const state = latestPropsRef.current;
      if (state.readOnly || state.roomToolMode !== 'place') {
        hoverBox.visible = false;
        return;
      }
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObject(floorHitbox, false);
      if (hits.length === 0) {
        hoverBox.visible = false;
        return;
      }
      const pt = hits[0].point;
      const gx = Math.floor((pt.x + HALF_SPAN) / TILE_SIZE);
      const gz = Math.floor((pt.z + HALF_SPAN) / TILE_SIZE);
      if (gx < 0 || gx >= DREAM_ROOM_GRID_SIZE || gz < 0 || gz >= DREAM_ROOM_GRID_SIZE) {
        hoverBox.visible = false;
        return;
      }
      const { x, z } = gridToRoomWorld(gx, gz);
      const occupied = state.roomDecor.placedFurniture.some((f) => f.gx === gx && f.gz === gz);
      hoverBox.material = occupied ? hoverMatErr : hoverMatOk;
      hoverBox.position.set(x, 0.08, z);
      hoverBox.visible = true;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // dragged camera

      const state = latestPropsRef.current;
      updateNdc(e);
      raycaster.setFromCamera(pointerNdc, camera);

      if (state.roomToolMode === 'select') {
        const furnHits = raycaster.intersectObjects(furnitureHitboxes, false);
        if (furnHits.length > 0) {
          const fid = furnHits[0].object.userData.furnitureId as string | undefined;
          if (fid) {
            setSelectedItemId(fid);
            return;
          }
        }
        setSelectedItemId(null);
        return;
      }

      if (state.readOnly) return;
      const floorHits = raycaster.intersectObject(floorHitbox, false);
      if (floorHits.length === 0) return;
      const pt = floorHits[0].point;
      const gx = Math.floor((pt.x + HALF_SPAN) / TILE_SIZE);
      const gz = Math.floor((pt.z + HALF_SPAN) / TILE_SIZE);
      if (gx >= 0 && gx < DREAM_ROOM_GRID_SIZE && gz >= 0 && gz < DREAM_ROOM_GRID_SIZE) {
        state.onPlaceFurniture(state.selectedFurnitureType, gx, gz);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(300, entry.contentRect.width);
      const h = Math.max(240, entry.contentRect.height);
      const asp = w / h;
      camera.left = (-frustumSize * asp) / 2;
      camera.right = (frustumSize * asp) / 2;
      camera.top = frustumSize / 2;
      camera.bottom = -frustumSize / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let disposed = false;
    let prevTime = performance.now();
    const rawGl = renderer.getContext();
    const isWebGL2 =
      typeof WebGL2RenderingContext !== 'undefined' && rawGl instanceof WebGL2RenderingContext;

    const afterDraw = (nextTick: () => void) => {
      if (disposed) return;
      if (!isSoftwareGl || !isWebGL2) {
        rafId = requestAnimationFrame(nextTick);
        return;
      }
      const gl2 = rawGl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        rafId = requestAnimationFrame(nextTick);
        return;
      }
      gl2.flush();
      const poll = () => {
        if (disposed) {
          gl2.deleteSync(sync);
          return;
        }
        const st = gl2.clientWaitSync(sync, 0, 0);
        if (
          st === gl2.ALREADY_SIGNALED ||
          st === gl2.CONDITION_SATISFIED ||
          st === gl2.WAIT_FAILED
        ) {
          gl2.deleteSync(sync);
          rafId = requestAnimationFrame(nextTick);
        } else {
          setTimeout(poll, 4);
        }
      };
      setTimeout(poll, 0);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (camSnapRef.current) {
        isSnappingCam = true;
        const q =
          ROOM_CAMERA_QUADRANTS[camSnapRef.current.quadrant] || ROOM_CAMERA_QUADRANTS[0];
        _roomCamGoal.set(q.x, q.y, q.z);
        camSnapRef.current = null;
      }
      if (isSnappingCam) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _roomCamGoal.x, 7, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _roomCamGoal.y, 7, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _roomCamGoal.z, 7, dt);
        if (camera.position.distanceTo(_roomCamGoal) < 0.15) {
          isSnappingCam = false;
        }
      }
      controls.update();

      if (playerRig) {
        const phase = now * 0.0022;
        playerRig.bodyGroup.position.y = Math.sin(phase) * 0.03;
        playerRig.leftArm.rotation.x = Math.sin(phase) * 0.08;
        playerRig.rightArm.rotation.x = -Math.sin(phase) * 0.08;
      }
      if (guestRig) {
        const gPhase = now * 0.0026 + 1.4;
        guestRig.bodyGroup.position.y = Math.sin(gPhase) * 0.035;
        guestRig.rightArm.rotation.x = -0.35 + Math.sin(gPhase * 1.4) * 0.16;
        guestRig.leftArm.rotation.x = Math.sin(gPhase) * 0.08;
      }

      renderer.render(scene, camera);
      afterDraw(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      sceneSyncRef.current = null;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.dispose();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      envTarget.dispose();
      dynamicTracker.dispose();
      staticTracker.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#FEF3C7] via-[#E0F2FE] to-[#DCFCE7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl game-panel p-6 text-center space-y-3 text-[#2C2218]">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-b-4 border-amber-700 text-[#3B2608] flex items-center justify-center mx-auto shadow-md">
            <Home className="w-6 h-6" />
          </div>
          <h3 className="text-base font-black text-[#2C2218]">ห้องในฝัน 3D ของ {dreamState.ownerNameTh}</h3>
          <p className="text-xs text-[#5B4935]">
            อุปกรณ์นี้ไม่รองรับ WebGL 3D ในขณะนี้ แต่เฟอร์นิเจอร์ในห้อง ({dreamState.roomDecor.placedFurniture.length} ชิ้น) บันทึกปลอดภัยแล้ว
          </p>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-sky h-10 px-5 rounded-xl text-xs font-black cursor-pointer inline-flex items-center justify-center"
          >
            กลับหน้าเมืองจำลอง
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#FEF3C7] via-[#E0F2FE] to-[#DCFCE7] select-none overflow-hidden">
      {/* Unobstructed 3D Dollhouse Viewport */}
      <div ref={hostRef} className="w-full h-full touch-none" />

      {/* Minimal Top Bar */}
      <div className="pointer-events-none absolute top-3 left-3 right-3 z-20 flex items-center justify-between gap-2">
        <div className="pointer-events-auto game-hud-bar rounded-2xl px-3 py-1.5 flex items-center gap-2.5 text-[#2C2218]">
          <div className="w-7 h-7 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 border-b-2 border-amber-700 text-[#3B2608] flex items-center justify-center shrink-0">
            <Home className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-black text-[#2C2218] leading-tight whitespace-nowrap">
              {readOnly ? `เยี่ยมชมห้องในฝัน · บ้านของ ${dreamState.ownerNameTh}` : `ห้องในฝัน 3D · บ้านของ ${dreamState.ownerNameTh}`}
            </h2>
            <p className="text-[10px] text-[#5B4935] font-mono font-bold tabular-nums">
              ความอบอุ่น <span className="text-emerald-700 font-black">{comfortScore}</span>/350 · เฟอร์นิเจอร์{' '}
              {dreamState.roomDecor.placedFurniture.length} ชิ้น
            </p>
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <div className="hidden sm:flex items-center gap-1 px-3 h-9 rounded-xl game-hud-bar text-xs font-mono font-black text-amber-700 tabular-nums">
            <Coins className="w-3.5 h-3.5 text-amber-500" />
            <span>{coins.toLocaleString()}</span>
          </div>
          {!readOnly && inviteableGuests.length > 0 && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setGuestMenuOpen((o) => !o)}
                className="game-btn-sky h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                <span>{invitedGuest ? `อยู่กับ ${invitedGuest.nameTh.split(' ')[0]}` : 'เชิญเพื่อน'}</span>
              </button>
              {guestMenuOpen && (
                <div className="absolute right-0 top-11 w-56 rounded-2xl game-panel p-2 shadow-xl z-40 space-y-1">
                  <p className="text-[10px] font-black text-[#6E5C46] px-2 py-0.5">
                    เชิญเพื่อนมานั่งติว/พักผ่อนในห้อง 3D
                  </p>
                  {inviteableGuests.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => {
                        onInviteGuest?.(invitedGuest?.id === g.id ? null : g.id);
                        setGuestMenuOpen(false);
                        setHangoutDone(false);
                      }}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer ${
                        invitedGuest?.id === g.id
                          ? 'bg-emerald-500/20 text-emerald-900'
                          : 'hover:bg-amber-100/70 text-[#2C2218]'
                      }`}
                    >
                      <span className="truncate">{g.nameTh}</span>
                      <span className="text-[10px] font-black text-sky-700">
                        {invitedGuest?.id === g.id ? 'เชิญแล้ว' : 'เชิญ'}
                      </span>
                    </button>
                  ))}
                  {invitedGuest && (
                    <button
                      type="button"
                      onClick={() => {
                        onInviteGuest?.(null);
                        setGuestMenuOpen(false);
                      }}
                      className="w-full text-center px-2 py-1.5 rounded-xl text-[11px] font-bold text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      ส่งเพื่อนกลับบ้าน
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={handleRotateCam}
            title={`หมุนมุมกล้อง 90° (${cameraQuadrant + 1}/4)`}
            className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5 text-sky-600" />
            <span className="hidden sm:inline">90°</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="game-btn-rose h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <X className="w-4 h-4" />
            <span className="hidden sm:inline">กลับเมือง</span>
          </button>
        </div>
      </div>

      {/* Selected Placed Furniture Quick Action Strip */}
      {!readOnly && selectedPlacedItem && roomToolMode === 'select' && (
        <div className="pointer-events-auto game-hud-bar absolute bottom-16 left-1/2 -translate-x-1/2 z-20 rounded-2xl px-3 py-2 flex items-center gap-2">
          <span className="text-xs font-black text-[#2C2218] whitespace-nowrap px-1">
            {ROOM_FURNITURE_CATALOG.find((c) => c.type === selectedPlacedItem.type)?.nameTh || 'เฟอร์นิเจอร์'}
          </span>
          <button
            type="button"
            onClick={() => onRotateFurniture(selectedPlacedItem.id)}
            className="game-btn-sky h-8 px-2.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>หมุน 90°</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onRemoveFurniture(selectedPlacedItem.id);
              setSelectedItemId(null);
            }}
            className="game-btn-rose h-8 px-2.5 rounded-xl text-xs font-black flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>เก็บเข้าคลัง</span>
          </button>
        </div>
      )}

      {/* Minimal Bottom Center Launcher */}
      {!readOnly && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-center gap-2">
          {invitedGuest && onHangoutSession && (
            <button
              type="button"
              disabled={hangoutDone}
              onClick={() => {
                onHangoutSession(invitedGuest.nameTh);
                setHangoutDone(true);
              }}
              className="pointer-events-auto game-btn-emerald h-10 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {hangoutDone
                  ? `พักผ่อนกับ ${invitedGuest.nameTh.split(' ')[0]} แล้ว ✓`
                  : `ติว & พักผ่อนกับ ${invitedGuest.nameTh.split(' ')[0]} (+12 XP)`}
              </span>
            </button>
          )}
          {roomToolMode === 'place' && (
            <button
              type="button"
              onClick={() => setRoomToolMode('select')}
              className="pointer-events-auto game-btn-sky h-10 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
            >
              <MousePointerClick className="w-4 h-4" />
              <span>สลับเป็นโหมดเลือก/หมุน</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setCatalogPopupOpen(true)}
            className="pointer-events-auto game-btn-amber h-10 px-4 rounded-xl text-xs font-black flex items-center gap-2 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>
              {roomToolMode === 'place'
                ? (() => {
                    const bagCount = getRoomFurnitureStorageCounts(
                      dreamState.roomDecor,
                      selectedFurnitureType
                    ).availableInBag;
                    return bagCount > 0
                      ? `วางจากคลัง (${bagCount}): ${selectedFurnitureDef.nameTh}`
                      : `ซื้อวาง: ${selectedFurnitureDef.nameTh} (${selectedFurnitureDef.costCoins}🪙)`;
                  })()
                : 'ร้านแต่งห้อง 3D · เฟอร์นิเจอร์ & สีผนัง'}
            </span>
          </button>
        </div>
      )}

      {/* Pop-up Room Decorator Dialog */}
      {catalogPopupOpen && !readOnly && (
        <div
          className="fixed inset-0 z-30 bg-[#1E293B]/45 flex items-center justify-center p-4"
          onClick={() => setCatalogPopupOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-2xl w-full max-h-[85vh] overflow-hidden rounded-3xl game-panel flex flex-col text-[#2C2218]"
          >
            <div className="game-header-bar px-5 py-3.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 border-b-2 border-amber-700 text-[#3B2608] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-[#2C2218]">ตกแต่งห้องในฝัน 3D (6×6)</h3>
                  <p className="text-[11px] text-[#5B4935]">
                    เลือกเฟอร์นิเจอร์แล้วแตะช่องบนพื้นห้องเพื่อวาง หรือแตะของเดิมเพื่อหมุน 90°
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCatalogPopupOpen(false)}
                className="game-btn-cream w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCatalogTab('furniture')}
                    className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      catalogTab === 'furniture' ? 'game-btn-amber' : 'game-btn-cream'
                    }`}
                  >
                    <Armchair className="w-3.5 h-3.5" />
                    <span>เฟอร์นิเจอร์ ({ROOM_FURNITURE_CATALOG.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCatalogTab('themes')}
                    className={`h-9 px-3 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      catalogTab === 'themes' ? 'game-btn-violet' : 'game-btn-cream'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>สีผนัง & ลายพื้น</span>
                  </button>
                </div>
                <div className="ml-auto game-slot px-3 py-1.5 rounded-xl text-xs font-mono font-black text-amber-800 tabular-nums">
                  {coins.toLocaleString()} เหรียญ
                </div>
              </div>

              {catalogTab === 'furniture' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ROOM_FURNITURE_CATALOG.map((item) => {
                    const counts = getRoomFurnitureStorageCounts(dreamState.roomDecor, item.type);
                    const hasBag = counts.availableInBag > 0;
                    const canAfford = hasBag || coins >= item.costCoins;
                    const active = roomToolMode === 'place' && selectedFurnitureType === item.type;
                    return (
                      <div
                        key={item.type}
                        className={`p-3 rounded-2xl transition flex flex-col justify-between gap-2 ${
                          active ? 'game-btn-amber' : 'game-card text-[#2C2218]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-5 h-5 rounded-md shrink-0 border-2 border-white shadow-sm"
                              style={{ backgroundColor: item.accentHex }}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-black truncate">{item.nameTh}</p>
                              <p className={`text-[11px] truncate ${active ? 'text-[#5B4935]' : 'text-[#6E5C46]'}`}>
                                {item.descTh}
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 font-mono tabular-nums">
                            <p className={`text-xs font-black ${hasBag ? 'text-emerald-700' : canAfford ? 'text-amber-800' : 'text-rose-600'}`}>
                              {hasBag ? `คลัง ${counts.availableInBag} (ฟรี)` : `${item.costCoins} 🪙`}
                            </p>
                            <p className="text-[10px] font-bold text-emerald-700">+{item.comfortPoints} อบอุ่น</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-black/10">
                          <span className="text-[10px] font-bold text-[#6E5C46] inline-flex items-center gap-1 tabular-nums">
                            <Package className="w-3 h-3 text-amber-600" />
                            <span>มี {counts.owned} · วาง {counts.placed}</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            {onBuyFurnitureToBag && (
                              <button
                                type="button"
                                disabled={coins < item.costCoins}
                                onClick={() => onBuyFurnitureToBag(item.type)}
                                className="game-btn-cream h-7 px-2 rounded-lg text-[10px] font-black disabled:opacity-45 cursor-pointer inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <ShoppingBag className="w-3 h-3 text-amber-600" />
                                <span>ซื้อเข้าคลัง</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFurnitureType(item.type);
                                setRoomToolMode('place');
                                setSelectedItemId(null);
                                setCatalogPopupOpen(false);
                              }}
                              className="game-btn-sky h-7 px-2.5 rounded-lg text-[10px] font-black cursor-pointer whitespace-nowrap"
                            >
                              {hasBag ? 'วางจากคลัง' : 'ซื้อ & วาง'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-black text-[#2C2218] mb-2">วอลเปเปอร์ผนังห้อง</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {ROOM_WALL_THEMES.map((w) => {
                        const active = dreamState.roomDecor.wallTheme === w.id;
                        const unlocked =
                          w.costCoins === 0 ||
                          (dreamState.roomDecor.unlockedWallThemes || []).includes(w.id);
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => {
                              if (onUnlockOrSelectTheme) {
                                onUnlockOrSelectTheme('wall', w.id);
                              } else {
                                onUpdateThemes({ wallTheme: w.id });
                              }
                            }}
                            className={`p-2.5 rounded-2xl text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                              active ? 'game-btn-violet' : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-5 h-5 rounded-md border-2 border-white shadow-sm shrink-0"
                                style={{ backgroundColor: w.colorHex }}
                              />
                              <span className="text-xs font-bold truncate">{w.nameTh}</span>
                            </span>
                            <span className="text-[10px] font-mono font-black shrink-0 tabular-nums">
                              {active ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : unlocked ? (
                                'ใช้ฟรี'
                              ) : (
                                `${w.costCoins}🪙`
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-black text-[#2C2218] mb-2">พื้นไม้และกระเบื้อง</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {ROOM_FLOOR_THEMES.map((f) => {
                        const active = dreamState.roomDecor.floorTheme === f.id;
                        const unlocked =
                          f.costCoins === 0 ||
                          (dreamState.roomDecor.unlockedFloorThemes || []).includes(f.id);
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              if (onUnlockOrSelectTheme) {
                                onUnlockOrSelectTheme('floor', f.id);
                              } else {
                                onUpdateThemes({ floorTheme: f.id });
                              }
                            }}
                            className={`p-2.5 rounded-2xl text-left flex items-center justify-between gap-2 cursor-pointer transition ${
                              active ? 'game-btn-amber' : 'game-card hover:-translate-y-0.5 text-[#2C2218]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span
                                className="w-5 h-5 rounded-md border-2 border-white shadow-sm shrink-0"
                                style={{ backgroundColor: f.colorHex }}
                              />
                              <span className="text-xs font-bold truncate">{f.nameTh}</span>
                            </span>
                            <span className="text-[10px] font-mono font-black shrink-0 tabular-nums">
                              {active ? (
                                <Check className="w-3.5 h-3.5" />
                              ) : unlocked ? (
                                'ใช้ฟรี'
                              ) : (
                                `${f.costCoins}🪙`
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
