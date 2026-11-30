import * as THREE from 'three';
import type {
  CityCitizen,
  CityDistrictId,
  CityHomeId,
  CityPetId,
  CityVehicleId,
  LifeCityState,
  TownBuildingBlueprintId,
  TownPlacedItem,
} from '../../../lib/lifeCityEngine';
import type {
  CheckedInStudentProfile,
  StudentLifeAnimation,
} from '../../../lib/voxelLifeSim';
import type { AvatarWardrobeConfig } from '../../../lib/dreamTownEngine';

export type IslandZoneId = 'home' | 'business' | 'civic' | 'arcade';

export type IslandLandmarkId =
  | Exclude<CityDistrictId, 'overview' | 'city_hall'>
  | 'arcade';

export interface IslandLandmarkDef {
  id: IslandLandmarkId;
  zone: IslandZoneId;
  nameTh: string;
  shortNameTh: string;
  subtitleTh: string;
  accentHex: string;
  x: number;
  z: number;
  enterX: number;
  enterZ: number;
  triggerRadius: number;
}

export const ISLAND_ZONES: {
  id: IslandZoneId;
  labelTh: string;
  accentHex: string;
  overviewX: number;
  overviewZ: number;
}[] = [
  {
    id: 'home',
    labelTh: 'บ้าน & สวน',
    accentHex: '#10b981',
    overviewX: -16,
    overviewZ: 2,
  },
  {
    id: 'business',
    labelTh: 'ย่านธุรกิจ',
    accentHex: '#3b82f6',
    overviewX: 18,
    overviewZ: -6,
  },
  {
    id: 'civic',
    labelTh: 'ย่านชุมชน',
    accentHex: '#f59e0b',
    overviewX: 4,
    overviewZ: -4,
  },
  {
    id: 'arcade',
    labelTh: 'อารีน่าเกมส์',
    accentHex: '#ec4899',
    overviewX: 0,
    overviewZ: 29,
  },
];

export const ISLAND_LANDMARKS: IslandLandmarkDef[] = [
  {
    id: 'community',
    zone: 'civic',
    nameTh: 'จัตุรัสกลางเมือง & ตลาด P2P',
    shortNameTh: 'จัตุรัสกลางเมือง',
    subtitleTh: 'น้ำพุใจกลางเมือง ตลาด P2P และอันดับเมือง',
    accentHex: '#10b981',
    x: 0,
    z: 0,
    enterX: 0,
    enterZ: 7,
    triggerRadius: 7.5,
  },
  {
    id: 'gardens',
    zone: 'home',
    nameTh: 'สวนชุมชน & แปลงผัก 3D',
    shortNameTh: 'สวน & แปลงผัก',
    subtitleTh: 'รดน้ำสวนเพื่อนบ้าน & เข้าแปลงปลูกผัก 3D',
    accentHex: '#16a34a',
    x: -24,
    z: -16,
    enterX: -17,
    enterZ: -11,
    triggerRadius: 7.2,
  },
  {
    id: 'market',
    zone: 'home',
    nameTh: 'ตลาดกลางเมือง',
    shortNameTh: 'ตลาดกลาง',
    subtitleTh: 'ซื้อขายผลผลิต หุ้นโภคภัณฑ์ & ตลาดกลางคืน',
    accentHex: '#eab308',
    x: -14,
    z: -5,
    enterX: -10,
    enterZ: -2,
    triggerRadius: 6.8,
  },
  {
    id: 'shops',
    zone: 'home',
    nameTh: 'ร้านค้า & คาเฟ่',
    shortNameTh: 'ร้านค้า & คาเฟ่',
    subtitleTh: 'ซื้ออาหาร กาแฟ ยาสามัญ และของขวัญ',
    accentHex: '#f97316',
    x: -14,
    z: 14,
    enterX: -9,
    enterZ: 10,
    triggerRadius: 6.8,
  },
  {
    id: 'lifestyle',
    zone: 'home',
    nameTh: 'บ้านพัก รถ EV & สัตว์เลี้ยง',
    shortNameTh: 'บ้าน & รถ EV',
    subtitleTh: 'อัปเกรดบ้าน รถ EV อสังหาฯ & สัตว์เลี้ยงคู่ใจ',
    accentHex: '#8b5cf6',
    x: -25,
    z: 9,
    enterX: -19,
    enterZ: 6,
    triggerRadius: 7.2,
  },
  {
    id: 'company',
    zone: 'business',
    nameTh: 'ย่านบริษัท & อาคารสำนักงาน',
    shortNameTh: 'บริษัทของฉัน',
    subtitleTh: 'ทำงานประจำ ก่อตั้งบริษัท & จ้างพนักงาน',
    accentHex: '#2563eb',
    x: 24,
    z: -17,
    enterX: 17,
    enterZ: -12,
    triggerRadius: 7.4,
  },
  {
    id: 'bank',
    zone: 'business',
    nameTh: 'ธนาคารกลางเมือง',
    shortNameTh: 'ธนาคาร',
    subtitleTh: 'ฝากออมทรัพย์ กู้ยืม ผ่อนชำระ & แลก Gems',
    accentHex: '#0d9488',
    x: 26,
    z: -2,
    enterX: 19,
    enterZ: -1,
    triggerRadius: 7.0,
  },
  {
    id: 'job_board',
    zone: 'business',
    nameTh: 'ศูนย์จัดหางาน & ศาลากลาง',
    shortNameTh: 'กระดานงาน',
    subtitleTh: 'สมัครงานอาชีพ 10 สายงาน & รับรายได้ประจำวัน',
    accentHex: '#4f46e5',
    x: 13,
    z: -10,
    enterX: 9,
    enterZ: -6,
    triggerRadius: 6.8,
  },
  {
    id: 'library',
    zone: 'civic',
    nameTh: 'หอสมุดกลาง & ศูนย์วิจัย',
    shortNameTh: 'หอสมุดกลาง',
    subtitleTh: 'อ่านหนังสือ วิจัยทักษะเพิ่ม Career XP',
    accentHex: '#0284c7',
    x: -12,
    z: -23,
    enterX: -8,
    enterZ: -17,
    triggerRadius: 7.0,
  },
  {
    id: 'temple',
    zone: 'civic',
    nameTh: 'วัดประจำชุมชน',
    shortNameTh: 'วัดชุมชน',
    subtitleTh: 'ทำบุญ สมาธิบำบัดเครียด & แต้มบุญ',
    accentHex: '#d97706',
    x: 0,
    z: -27,
    enterX: 0,
    enterZ: -19,
    triggerRadius: 7.5,
  },
  {
    id: 'police',
    zone: 'civic',
    nameTh: 'ศูนย์ดูแลความปลอดภัยชุมชน',
    shortNameTh: 'ศูนย์ความปลอดภัย',
    subtitleTh: 'สายตรวจอาสา วินัยจราจร & ความปลอดภัยชุมชน',
    accentHex: '#1e40af',
    x: 13,
    z: 11,
    enterX: 9,
    enterZ: 7,
    triggerRadius: 6.8,
  },
  {
    id: 'hospital',
    zone: 'civic',
    nameTh: 'โรงพยาบาลชุมชน',
    shortNameTh: 'โรงพยาบาล',
    subtitleTh: 'ตรวจสุขภาพ รักษาอาการป่วย & ประกันสุขภาพ',
    accentHex: '#e11d48',
    x: 24,
    z: 15,
    enterX: 17,
    enterZ: 11,
    triggerRadius: 7.4,
  },
  {
    id: 'arcade',
    zone: 'arcade',
    nameTh: 'ศูนย์กิจกรรม & เกมส์ริมคลอง',
    shortNameTh: 'อารีน่าเกมส์',
    subtitleTh: 'ห้องแข่งสด PIN, บอสเรด, 3D Royale, แล็บ & มินิเกมส์',
    accentHex: '#ec4899',
    x: 0,
    z: 34,
    enterX: 0,
    enterZ: 27,
    triggerRadius: 7.5,
  },
];

export const LANDMARK_MAP: Record<IslandLandmarkId, IslandLandmarkDef> = Object.fromEntries(
  ISLAND_LANDMARKS.map((l) => [l.id, l])
) as Record<IslandLandmarkId, IslandLandmarkDef>;

export function districtToLandmarkId(district: CityDistrictId): IslandLandmarkId {
  if (district === 'overview') return 'community';
  if (district === 'city_hall') return 'job_board';
  return district;
}

export function canalCenterZAtX(x: number): number {
  return 24.5 + Math.sin(x * 0.085) * 2.1;
}

export function islandRadiusAtAngle(theta: number): number {
  return (
    40.0 +
    1.8 * Math.cos(theta * 3 + 0.4) +
    1.2 * Math.sin(theta * 5 - 0.8)
  );
}

export function groundHeightAt(x: number, z: number): number {
  // Arched center stone bridge & arcade riverside plaza
  if (Math.abs(x) < 4.2 && z >= 19.5 && z <= 38.5) {
    const cz = canalCenterZAtX(x);
    const bridgeDist = Math.abs(z - cz);
    if (bridgeDist < 4.5) {
      const arch = Math.cos((bridgeDist / 4.5) * (Math.PI / 2)) * 0.62;
      return 0.16 + arch;
    }
    return 0.14;
  }

  // Winding Town Canal River across south bank
  const cz = canalCenterZAtX(x);
  const canalDist = Math.abs(z - cz);
  if (canalDist < 3.4 && Math.abs(x) < 62) {
    const t = THREE.MathUtils.clamp((3.4 - canalDist) / 2.2, 0, 1);
    return THREE.MathUtils.lerp(0.12, -1.25, t * t * (3 - 2 * t));
  }

  const r = Math.hypot(x, z);
  const onNSRoad = Math.abs(x) < 3.1 && z > -30 && z < 21;
  const onEWRoad = Math.abs(z) < 3.1 && Math.abs(x) < 30;
  const onRingRoad = Math.abs(r - 17.5) < 2.6 && z < 20.5;
  const inPlaza = r < 8.5;

  if (onNSRoad || onEWRoad || onRingRoad || inPlaza) {
    return 0.1;
  }

  for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
    const lm = ISLAND_LANDMARKS[i];
    if (Math.hypot(x - lm.x, z - lm.z) < 6.4) {
      return 0.14;
    }
  }

  // Rolling cozy terraced hillside rising gracefully around the outer valley perimeter
  const valleyRim = THREE.MathUtils.clamp((r - 36) / 24, 0, 1);
  const terraceRim = Math.round(valleyRim * 6) / 6; // gentle stepped voxel contour around hills
  const meadow =
    0.22 +
    0.16 * Math.sin(x * 0.12) * Math.cos(z * 0.12) +
    terraceRim * 6.5;

  return Math.max(0.12, meadow);
}

export function clampToIsland(x: number, z: number): { x: number; z: number } {
  return {
    x: THREE.MathUtils.clamp(x, -36, 36),
    z: THREE.MathUtils.clamp(z, -33, 37.5),
  };
}

export interface PlayerRigHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  vehicleGroup: THREE.Group;
  petGroup: THREE.Group;
}

export interface CitizenRigHandle {
  citizenId: string;
  root: THREE.Group;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  anchorX: number;
  anchorZ: number;
  phase: number;
  location: IslandLandmarkId;
}

export interface FountainHandles {
  waterRing: THREE.Mesh;
  droplets: THREE.Mesh[];
  globe: THREE.Mesh;
}

export interface SailboatHandle {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  phase: number;
}

export interface BuiltIslandWorld {
  worldGroup: THREE.Group;
  landmarkGroups: Record<IslandLandmarkId, THREE.Group>;
  landmarkHitboxes: THREE.Mesh[];
  oceanMesh: THREE.Mesh;
  shoreFoamMesh: THREE.Mesh;
  skyDomeMat: THREE.ShaderMaterial;
  waterNormalTex: THREE.CanvasTexture;
  arcadeHoloRing: THREE.Mesh;
  arcadeBeaconCone: THREE.Mesh;
  fountainHandles: FountainHandles;
  sailboats: SailboatHandle[];
  steamPuffs: THREE.Mesh[];
  evBus: THREE.Group;
  lampMaterials: THREE.MeshStandardMaterial[];
  windowMaterials: THREE.MeshStandardMaterial[];
  rainPoints: THREE.Points;
  cloudsGroup: THREE.InstancedMesh;
  dispose: () => void;
}

export class IslandAssetTracker {
  private geometries = new Set<THREE.BufferGeometry>();
  private materials = new Set<THREE.Material>();
  private textures = new Set<THREE.Texture>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.add(geo);
    return geo;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.add(mat);
    return mat;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    this.textures.add(tex);
    return tex;
  }

  mat(params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
    const m = new THREE.MeshStandardMaterial({
      roughness: 0.7,
      metalness: 0.08,
      ...params,
    });
    return this.trackMat(m);
  }

  phys(params: THREE.MeshPhysicalMaterialParameters): THREE.MeshPhysicalMaterial {
    const m = new THREE.MeshPhysicalMaterial({
      roughness: 0.12,
      metalness: 0.1,
      ...params,
    });
    return this.trackMat(m);
  }

  dispose() {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
  }
}

function makeIslandRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

function createWindowFacadeTexture(tracker: IslandAssetTracker, cols = 4, rows = 6): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    const padX = 14;
    const padY = 12;
    const cellW = (256 - padX * 2) / cols;
    const cellH = (256 - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = padX + c * cellW + 4;
        const y = padY + r * cellH + 4;
        const w = cellW - 8;
        const h = cellH - 8;
        const lit = (r * 3 + c * 5) % 4 !== 0;
        const warm = (r + c * 2) % 3 === 0;
        const g = ctx.createLinearGradient(x, y, x, y + h);
        if (lit) {
          g.addColorStop(0, warm ? '#fde68a' : '#bae6fd');
          g.addColorStop(1, warm ? '#f59e0b' : '#38bdf8');
        } else {
          g.addColorStop(0, '#1e293b');
          g.addColorStop(1, '#0f172a');
        }
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
        // Glass sheen diagonal highlight
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(x + 2, y + 2, w * 0.35, h - 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tracker.trackTex(tex);
}

function createRoadAsphaltTexture(tracker: IslandAssetTracker): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeIslandRng(411);
    ctx.fillStyle = '#2e3a4b';
    ctx.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 650; i++) {
      const v = 38 + Math.floor(rng() * 34);
      ctx.fillStyle = `rgb(${v},${v + 6},${v + 16})`;
      ctx.fillRect(rng() * 128, rng() * 256, 2, 2);
    }
    // Stone sidewalk curbs
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 10, 256);
    ctx.fillRect(118, 0, 10, 256);
    ctx.fillStyle = '#64748b';
    for (let y = 0; y < 256; y += 32) {
      ctx.fillRect(0, y, 10, 2);
      ctx.fillRect(118, y, 10, 2);
    }
    // Crisp lane dashes
    ctx.fillStyle = '#fde047';
    for (let y = 12; y < 256; y += 44) {
      ctx.fillRect(61, y, 6, 24);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 10);
  return tracker.trackTex(tex);
}

function createWoodPlankTexture(tracker: IslandAssetTracker): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeIslandRng(512);
    ctx.fillStyle = '#92542b';
    ctx.fillRect(0, 0, 128, 256);
    for (let y = 0; y < 256; y += 24) {
      ctx.fillStyle = (y / 24) % 2 === 0 ? '#a86538' : '#8a4c25';
      ctx.fillRect(0, y, 128, 21);
      ctx.fillStyle = '#5c2d11';
      ctx.fillRect(0, y + 21, 128, 3);
    }
    for (let i = 0; i < 120; i++) {
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,235,205,0.12)' : 'rgba(40,18,6,0.18)';
      ctx.beginPath();
      const yy = rng() * 256;
      ctx.moveTo(0, yy);
      ctx.lineTo(128, yy + (rng() - 0.5) * 4);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tracker.trackTex(tex);
}

function createIslandStuccoTextures(tracker: IslandAssetTracker) {
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = 128;
  albedoCanvas.height = 128;
  const actx = albedoCanvas.getContext('2d');
  if (actx) {
    const rng = makeIslandRng(613);
    actx.fillStyle = '#f8fafc';
    actx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
      actx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(148,163,184,0.14)';
      actx.beginPath();
      actx.arc(rng() * 128, rng() * 128, 1.5 + rng() * 3.5, 0, Math.PI * 2);
      actx.fill();
    }
  }
  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2, 2);

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bctx = bumpCanvas.getContext('2d');
  if (bctx) {
    const rng = makeIslandRng(614);
    bctx.fillStyle = '#808080';
    bctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 500; i++) {
      const v = Math.floor(100 + rng() * 60);
      bctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
      bctx.beginPath();
      bctx.arc(rng() * 128, rng() * 128, 1 + rng() * 3, 0, Math.PI * 2);
      bctx.fill();
    }
  }
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.colorSpace = THREE.NoColorSpace;
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);

  return { albedo: tracker.trackTex(albedo), bump: tracker.trackTex(bump) };
}

function createIslandWaterNormal(tracker: IslandAssetTracker, size = 128): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    const h = (u: number, v: number) => {
      const a = Math.PI * 2;
      return (
        Math.sin(u * a * 3 + v * a * 2) * 0.35 +
        Math.cos(u * a * 5 - v * a * 4) * 0.25 +
        Math.sin(u * a * 7 + v * a * 6) * 0.16
      );
    };
    const eps = 1 / size;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const nx = -(h(u + eps, v) - h(u - eps, v)) * 2.2;
        const ny = -(h(u, v + eps) - h(u, v - eps)) * 2.2;
        const nz = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        const idx = (y * size + x) * 4;
        data[idx] = Math.round(((nx * inv) * 0.5 + 0.5) * 255);
        data[idx + 1] = Math.round(((ny * inv) * 0.5 + 0.5) * 255);
        data[idx + 2] = Math.round(((nz * inv) * 0.5 + 0.5) * 255);
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tracker.trackTex(tex);
}

function createIslandFoliageTexture(tracker: IslandAssetTracker): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const rng = makeIslandRng(715);
    ctx.fillStyle = '#dcefd8';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 240; i++) {
      ctx.fillStyle = rng() > 0.45 ? 'rgba(255,255,255,0.45)' : 'rgba(20,83,45,0.28)';
      ctx.beginPath();
      ctx.arc(rng() * 128, rng() * 128, 3 + rng() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tracker.trackTex(tex);
}

function createIslandContactShadowTexture(tracker: IslandAssetTracker): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, 'rgba(15, 23, 42, 0.52)');
    g.addColorStop(0.55, 'rgba(15, 23, 42, 0.22)');
    g.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tracker.trackTex(tex);
}

/**
 * Builds a single merged BufferGeometry of 7 organically arched palm frond blades
 * so all island palm crowns render in ONE fast InstancedMesh!
 */
function createMergedPalmCrownGeometry(): THREE.BufferGeometry {
  const bladeCount = 7;
  const segsPerBlade = 5;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let b = 0; b < bladeCount; b++) {
    const angle = (b / bladeCount) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const perpX = -sinA;
    const perpZ = cosA;
    const baseVert = positions.length / 3;

    for (let s = 0; s <= segsPerBlade; s++) {
      const t = s / segsPerBlade;
      const len = t * 2.15;
      const archY = Math.sin(t * Math.PI * 0.78) * 0.55 - t * t * 0.92;
      const halfWidth = Math.sin(t * Math.PI * 0.92) * 0.34 + (1 - t) * 0.08;
      const centerDroop = -0.06 * t;

      const cx = cosA * len;
      const cz = sinA * len;

      // Left edge, center spine, right edge
      positions.push(cx + perpX * halfWidth, archY + centerDroop, cz + perpZ * halfWidth);
      uvs.push(0, t);
      positions.push(cx, archY + 0.04, cz);
      uvs.push(0.5, t);
      positions.push(cx - perpX * halfWidth, archY + centerDroop, cz - perpZ * halfWidth);
      uvs.push(1, t);

      if (s < segsPerBlade) {
        const row0 = baseVert + s * 3;
        const row1 = row0 + 3;
        indices.push(row0, row1, row0 + 1, row0 + 1, row1, row1 + 1);
        indices.push(row0 + 1, row1 + 1, row0 + 2, row0 + 2, row1 + 1, row1 + 2);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addBox(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Beveled rounded-rectangle prism using ExtrudeGeometry — eliminates harsh 90-degree blocky edges.
 */
function addRoundedBox(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  radius: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  bevelSize = 0.06,
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const r = Math.min(radius, w * 0.45, d * 0.45);
  const hw = w / 2 - bevelSize;
  const hd = d / 2 - bevelSize;
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const depth = Math.max(0.05, h - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(tracker.trackGeo(geo), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Smooth rotational LatheGeometry for domes, Thai Chedis, fountains, coffee mugs, and silos.
 */
function addLathe(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  profile: [number, number][],
  seg: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const pts = profile.map(([rx, ry]) => new THREE.Vector2(rx, ry));
  const geo = new THREE.LatheGeometry(pts, seg);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(tracker.trackGeo(geo), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Pitched gable or triangular pediment prism using beveled ExtrudeGeometry.
 */
function addGablePrism(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  spanW: number,
  peakH: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  bevel = 0.06
): THREE.Mesh {
  const hw = spanW / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(0, peakH);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.08, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -(depth - bevel * 2) / 2);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(tracker.trackGeo(geo), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/**
 * Curved 2D side silhouette extruded along X for streamlined cars, patrol SUVs, and buses.
 */
function addExtrudedVehicleHull(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  profileZX: [number, number][],
  widthX: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  bevel = 0.06
): THREE.Mesh {
  const shape = new THREE.Shape();
  profileZX.forEach(([pz, py], idx) => {
    if (idx === 0) shape.moveTo(pz, py);
    else shape.lineTo(pz, py);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.1, widthX - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -(widthX - bevel * 2) / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(tracker.trackGeo(geo), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCurvedTube(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  pts: [number, number, number][],
  radius: number,
  tubSeg: number,
  radSeg: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const geo = new THREE.TubeGeometry(curve, tubSeg, radius, radSeg, false);
  const mesh = new THREE.Mesh(tracker.trackGeo(geo), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCone(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  r: number,
  h: number,
  seg: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(r, h, seg)), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildGeminIslandWorld(
  cityState: LifeCityState,
  options?: { isSoftwareGl?: boolean }
): BuiltIslandWorld {
  const isSoftwareGl = Boolean(options?.isSoftwareGl);
  const tracker = new IslandAssetTracker();
  const worldGroup = new THREE.Group();
  const landmarkGroups = {} as Record<IslandLandmarkId, THREE.Group>;
  const landmarkHitboxes: THREE.Mesh[] = [];
  const lampMaterials: THREE.MeshStandardMaterial[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const sailboats: SailboatHandle[] = [];
  const steamPuffs: THREE.Mesh[] = [];

  // 1. COZY VOXEL HILLSIDE VALLEY TERRAIN & WINDING CANAL RIVERBED
  const terrainGeo = tracker.trackGeo(new THREE.PlaneGeometry(168, 168, 128, 128));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color('#65a30d');
  const cLush = new THREE.Color('#4d7c0f');
  const cHill = new THREE.Color('#3f6212');
  const cBank = new THREE.Color('#d6c29f');
  const cPlaza = new THREE.Color('#e2e8f0');
  const cRiverbed = new THREE.Color('#0e7490');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const r = Math.hypot(x, z);
    const canalDist = Math.abs(z - canalCenterZAtX(x));

    if (y < -0.15) {
      tmpColor.copy(cRiverbed);
    } else if (canalDist < 4.5 && Math.abs(x) < 62) {
      tmpColor.copy(cBank);
    } else if (r < 8.5) {
      tmpColor.copy(cPlaza);
    } else if (r > 38) {
      const hillLerp = THREE.MathUtils.clamp((r - 38) / 28, 0, 1);
      tmpColor.copy(cLush).lerp(cHill, hillLerp);
    } else {
      const n = 0.5 + 0.5 * Math.sin(x * 0.22) * Math.cos(z * 0.22);
      tmpColor.copy(cGrass).lerp(cLush, n * 0.72);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    tracker.mat({ vertexColors: true, roughness: 0.92, metalness: 0.02 })
  );
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 1B. RESPONSIVE ATMOSPHERIC SKY DOME SHADER
  const skyDomeMat = tracker.trackMat(
    new THREE.ShaderMaterial({
      uniforms: {
        uTopColor: { value: new THREE.Color('#1d4ed8') },
        uHorizonColor: { value: new THREE.Color('#dbeafe') },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp((vWorldPos.y + 8.0) / 88.0, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.65));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  const skyDome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(175, 24, 16)), skyDomeMat);
  worldGroup.add(skyDome);

  // 2. SUNLIT TOWN CANAL WATER WITH NORMAL-MAPPED RIPPLES & STONE EMBANKMENT
  const waterNormalTex = createIslandWaterNormal(tracker);
  const oceanGeo = tracker.trackGeo(new THREE.PlaneGeometry(148, 14, 36, 8));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = tracker.mat({
    color: '#0ea5e9',
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.14,
    metalness: 0.24,
    transparent: true,
    opacity: 0.88,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -0.34, 24.5);
  oceanMesh.receiveShadow = true;
  worldGroup.add(oceanMesh);

  const shoreFoamMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(142, 7.2, 24, 2)),
    tracker.mat({
      color: '#e0f2fe',
      roughness: 0.55,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    })
  );
  shoreFoamMesh.rotation.x = -Math.PI / 2;
  shoreFoamMesh.position.set(0, -0.26, 24.5);
  worldGroup.add(shoreFoamMesh);

  // Stone voxel boulders & canal bank rocks
  const rockMat = tracker.mat({ color: '#78716c', roughness: 0.9, metalness: 0.04 });
  const rockCount = 28;
  const rockInst = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.72, 1.05)),
    rockMat,
    rockCount
  );
  const rockDummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i++) {
    const rx = -34 + i * 2.55;
    if (Math.abs(rx) < 5.2) continue;
    const side = i % 2 === 0 ? -3.7 : 3.7;
    const rz = canalCenterZAtX(rx) + side;
    rockDummy.position.set(rx, groundHeightAt(rx, rz) + 0.1, rz);
    rockDummy.rotation.set(0, i * 0.45, 0);
    rockDummy.scale.set(0.9 + (i % 3) * 0.28, 0.65 + (i % 2) * 0.3, 0.9 + (i % 4) * 0.22);
    rockDummy.updateMatrix();
    rockInst.setMatrixAt(i, rockDummy.matrix);
  }
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockInst.computeBoundingSphere();
  worldGroup.add(rockInst);

  // 3. COBBLESTONE BOULEVARDS, TOWN LOOP & ARCHED STONE CANAL BRIDGE
  const roadTex = createRoadAsphaltTexture(tracker);
  const roadMat = tracker.mat({ map: roadTex, roughness: 0.82, metalness: 0.04 });
  const cobblePlankMat = tracker.mat({ color: '#cbd5e1', roughness: 0.85, metalness: 0.05 });

  const nsRoad = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.4, 0.08, 49)), roadMat);
  nsRoad.position.set(0, 0.11, -4.5);
  nsRoad.receiveShadow = true;
  worldGroup.add(nsRoad);

  const ewRoad = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(4.4, 0.08, 58)),
    roadMat
  );
  ewRoad.position.set(0, 0.105, 0);
  ewRoad.rotation.y = Math.PI / 2;
  ewRoad.receiveShadow = true;
  worldGroup.add(ewRoad);

  const loopRoad = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(15.4, 19.6, 48)),
    tracker.mat({ color: '#475569', roughness: 0.86, side: THREE.DoubleSide })
  );
  loopRoad.rotation.x = -Math.PI / 2;
  loopRoad.position.y = 0.12;
  loopRoad.receiveShadow = true;
  worldGroup.add(loopRoad);

  // Stone Arched Canal Bridge leading south to Arcade & Activity Plaza
  const woodTex = createWoodPlankTexture(tracker);
  const pierMat = tracker.mat({ map: woodTex, roughness: 0.78 });
  const bridgeArch = addRoundedBox(tracker, worldGroup, 6.2, 0.48, 12.5, 0.35, 0, 0.42, 24.5, cobblePlankMat, 0.04, false, true);
  bridgeArch.castShadow = true;
  addRoundedBox(tracker, worldGroup, 6.0, 0.24, 9.2, 0.25, 0, 0.16, 33.2, pierMat, 0.04, false, true);
  const pierPostMat = tracker.mat({ color: '#78350f', roughness: 0.82 });
  const pierLampMat = tracker.mat({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  lampMaterials.push(pierLampMat);
  for (let pz = 20.5; pz <= 37; pz += 4.1) {
    for (const sx of [-2.75, 2.75]) {
      const py = groundHeightAt(sx, pz);
      addRoundedBox(tracker, worldGroup, 0.34, 1.35, 0.34, 0.04, sx, py + 0.68, pz, pierPostMat);
      const cap = addRoundedBox(tracker, worldGroup, 0.42, 0.36, 0.42, 0.04, sx, py + 1.48, pz, pierLampMat);
      cap.castShadow = false;
    }
  }

  // Shared Architectural PBR Materials with Procedural Stucco & Bump Maps
  const stucco = createIslandStuccoTextures(tracker);
  const foliageTex = createIslandFoliageTexture(tracker);
  const contactShadowTex = createIslandContactShadowTexture(tracker);
  const whiteStucco = tracker.mat({
    color: '#f8fafc',
    map: stucco.albedo,
    bumpMap: stucco.bump,
    bumpScale: 0.025,
    roughness: 0.68,
  });
  const creamWall = tracker.mat({
    color: '#fef3c7',
    map: stucco.albedo,
    bumpMap: stucco.bump,
    bumpScale: 0.022,
    roughness: 0.72,
  });
  const warmWood = tracker.mat({ color: '#9a5b2d', map: woodTex, roughness: 0.72 });
  const darkRoof = tracker.mat({ color: '#1e293b', roughness: 0.52, metalness: 0.18 });
  const goldMat = tracker.mat({ color: '#f59e0b', roughness: 0.22, metalness: 0.76 });
  const marbleMat = tracker.mat({ color: '#e2e8f0', bumpMap: stucco.bump, bumpScale: 0.015, roughness: 0.38, metalness: 0.06 });
  const copperMat = tracker.mat({ color: '#0d9488', roughness: 0.32, metalness: 0.48 });

  const glassMat: THREE.Material = isSoftwareGl
    ? tracker.mat({ color: '#38bdf8', roughness: 0.12, metalness: 0.38, transparent: true, opacity: 0.78 })
    : tracker.phys({
        color: '#7dd3fc',
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.72,
      });

  const stonePadMat = tracker.mat({ color: '#94a3b8', bumpMap: stucco.bump, bumpScale: 0.025, roughness: 0.82 });
  const facadeTex = createWindowFacadeTexture(tracker);
  const skyScraperGlass = tracker.mat({
    map: facadeTex,
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.52,
  });
  windowMaterials.push(skyScraperGlass);

  // Helper to attach landmark root + invisible raycast hitbox + sculpted octagonal/circular terrace pad
  const registerLandmark = (id: IslandLandmarkId, accentHex: string, padRadius = 5.4): THREE.Group => {
    const lm = LANDMARK_MAP[id];
    const g = new THREE.Group();
    g.position.set(lm.x, groundHeightAt(lm.x, lm.z), lm.z);
    g.userData.landmarkId = id;

    // Smooth chamfered circular terrace plinth
    addLathe(
      tracker,
      g,
      [
        [padRadius + 0.35, 0],
        [padRadius + 0.28, 0.14],
        [padRadius, 0.22],
        [0, 0.22],
      ],
      32,
      0,
      0,
      0,
      stonePadMat,
      false
    );

    const trim = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(padRadius - 0.16, padRadius + 0.06, 40)),
      tracker.mat({ color: accentHex, roughness: 0.38, side: THREE.DoubleSide })
    );
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = 0.23;
    g.add(trim);

    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(padRadius, padRadius, 9.5, 16)),
      tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.y = 4.6;
    hitbox.userData.landmarkId = id;
    g.add(hitbox);
    landmarkHitboxes.push(hitbox);

    worldGroup.add(g);
    landmarkGroups[id] = g;
    return g;
  };

  // --- LANDMARK 1: COMMUNITY PLAZA & SCULPTED MARBLE FOUNTAIN ---
  let fountainHandles: FountainHandles = {
    waterRing: new THREE.Mesh(),
    droplets: [],
    globe: new THREE.Mesh(),
  };
  {
    const g = registerLandmark('community', '#10b981', 7.2);
    // Sculpted Lathe marble fountain basin + central pedestal + flared upper bowl
    addLathe(
      tracker,
      g,
      [
        [3.9, 0.2],
        [3.85, 0.65],
        [3.65, 0.78],
        [3.35, 0.78],
        [3.25, 0.42],
        [0.85, 0.42],
        [0.65, 1.3],
        [0.48, 2.1],
        [1.75, 2.38],
        [1.82, 2.52],
        [1.55, 2.56],
        [0.45, 2.35],
        [0.35, 3.0],
        [0, 3.05],
      ],
      32,
      0,
      0,
      0,
      marbleMat
    );
    const poolWater = addCyl(
      tracker,
      g,
      3.25,
      3.25,
      0.16,
      28,
      0,
      0.62,
      0,
      tracker.mat({ color: '#38bdf8', roughness: 0.12, metalness: 0.25 })
    );

    // Armillary golden globe monument + orbital torus rings
    const globe = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.58, 20, 16)), goldMat);
    globe.position.set(0, 3.55, 0);
    globe.castShadow = true;
    g.add(globe);
    const armRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.88, 0.06, 10, 28)), goldMat);
    armRing.position.set(0, 3.55, 0);
    armRing.rotation.set(0.55, 0.3, 0);
    g.add(armRing);

    const droplets: THREE.Mesh[] = [];
    const dropMat = tracker.mat({
      color: '#bae6fd',
      roughness: 0.1,
      emissive: '#38bdf8',
      emissiveIntensity: 0.35,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drop = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), dropMat);
      drop.position.set(Math.cos(a) * 1.45, 2.25, Math.sin(a) * 1.45);
      g.add(drop);
      droplets.push(drop);
    }
    fountainHandles = { waterRing: poolWater, droplets, globe };

    // Curved park benches + rounded P2P gazebo kiosk
    for (const angle of [Math.PI * 0.25, Math.PI * 1.25]) {
      const bx = Math.cos(angle) * 5.2;
      const bz = Math.sin(angle) * 5.2;
      const bench = addRoundedBox(tracker, g, 1.8, 0.35, 0.65, 0.12, bx, 0.4, bz, warmWood, 0.04);
      bench.rotation.y = -angle + Math.PI / 2;
    }
    // P2P Community Gazebo
    addCyl(tracker, g, 1.55, 1.65, 0.35, 16, -4.6, 0.4, -3.5, stonePadMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addCyl(tracker, g, 0.1, 0.12, 1.9, 8, -4.6 + Math.cos(a) * 1.15, 1.4, -3.5 + Math.sin(a) * 1.15, warmWood);
    }
    addLathe(
      tracker,
      g,
      [
        [1.85, 2.3],
        [1.2, 2.9],
        [0.15, 3.55],
        [0, 3.65],
      ],
      16,
      -4.6,
      0,
      -3.5,
      tracker.mat({ color: '#10b981', roughness: 0.55 })
    );
  }

  // --- LANDMARK 2: GARDENS & 3D FARM GREENHOUSE + SILO ---
  {
    const g = registerLandmark('gardens', '#16a34a', 5.8);
    const redBarn = tracker.mat({ color: '#dc2626', roughness: 0.65 });
    const barnRoofMat = tracker.mat({ color: '#334155', roughness: 0.55 });
    const leafMat = tracker.mat({ color: '#22c55e', roughness: 0.65 });
    const sunflowerMat = tracker.mat({ color: '#facc15', roughness: 0.55 });

    // Beveled red farmhouse barn + pitched gable roof + arched hayloft door
    addRoundedBox(tracker, g, 3.6, 2.3, 3.3, 0.2, -1.6, 1.35, -1.2, redBarn, 0.06);
    addGablePrism(tracker, g, 4.1, 1.45, 3.65, -1.6, 2.45, -1.2, barnRoofMat, 0.06);
    addRoundedBox(tracker, g, 1.05, 1.55, 0.18, 0.15, -1.6, 1.0, 0.48, creamWall, 0.03);

    // Farm grain silo beside barn with smooth Lathe dome
    addCyl(tracker, g, 0.68, 0.72, 2.8, 16, -3.6, 1.6, -2.0, whiteStucco);
    addLathe(
      tracker,
      g,
      [
        [0.74, 3.0],
        [0.65, 3.45],
        [0.35, 3.72],
        [0, 3.8],
      ],
      16,
      -3.6,
      0,
      -2.0,
      copperMat
    );

    // Arched Glass Greenhouse (half-cylinder glass vault over stone dwarf wall)
    addRoundedBox(tracker, g, 3.2, 0.55, 2.9, 0.16, 2.25, 0.48, -1.1, whiteStucco, 0.04);
    const vaultGeo = new THREE.CylinderGeometry(1.38, 1.38, 2.75, 16, 1, false, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const greenhouseDome = new THREE.Mesh(tracker.trackGeo(vaultGeo), glassMat);
    greenhouseDome.position.set(2.25, 0.75, -1.1);
    greenhouseDome.castShadow = true;
    g.add(greenhouseDome);

    // 3 sculpted raised timber beds with multi-petal foliage & blooms
    const soilMat = tracker.mat({ color: '#5c3a21', roughness: 0.94 });
    for (let i = 0; i < 3; i++) {
      const bx = -2.3 + i * 2.25;
      addRoundedBox(tracker, g, 1.75, 0.34, 1.55, 0.18, bx, 0.36, 2.4, warmWood, 0.04);
      addRoundedBox(tracker, g, 1.48, 0.12, 1.28, 0.1, bx, 0.54, 2.4, soilMat, 0.02);
      for (const ox of [-0.36, 0.36]) {
        const bush = new THREE.Mesh(tracker.trackGeo(new THREE.DodecahedronGeometry(0.32, 1)), leafMat);
        bush.position.set(bx + ox, 0.78, 2.4);
        bush.scale.set(1, 0.78, 1);
        bush.castShadow = true;
        g.add(bush);
        if (i === 1) {
          const bloom = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.14, 10, 8)), sunflowerMat);
          bloom.position.set(bx + ox, 1.05, 2.4);
          g.add(bloom);
        }
      }
    }
  }

  // --- LANDMARK 3: CENTRAL MARKET PAVILION ---
  {
    const g = registerLandmark('market', '#eab308', 5.4);
    const awningRed = tracker.mat({ color: '#ef4444', roughness: 0.58 });
    const awningAmber = tracker.mat({ color: '#f59e0b', roughness: 0.58 });
    const awningGreen = tracker.mat({ color: '#10b981', roughness: 0.58 });

    // Arched market roof truss (Curved gable pavilion + beveled eaves)
    for (const px of [-2.25, 2.25]) {
      for (const pz of [-1.55, 1.55]) {
        addCyl(tracker, g, 0.14, 0.17, 2.75, 10, px, 1.55, pz, warmWood);
      }
    }
    addRoundedBox(tracker, g, 5.4, 0.24, 3.9, 0.22, 0, 2.95, 0, creamWall, 0.05);
    addGablePrism(tracker, g, 5.3, 1.35, 3.8, 0, 3.05, 0, awningAmber, 0.08);

    // 2 rounded merchant stalls with angled striped canopies
    const stallSpecs = [
      { sx: -1.55, mat: awningRed },
      { sx: 1.55, mat: awningGreen },
    ];
    stallSpecs.forEach(({ sx, mat }) => {
      addRoundedBox(tracker, g, 1.85, 0.88, 1.15, 0.18, sx, 0.65, 0.55, warmWood, 0.04);
      const canopy = addRoundedBox(tracker, g, 2.0, 0.22, 1.3, 0.15, sx, 2.05, 0.65, mat, 0.04);
      canopy.rotation.x = 0.24;
    });

    // Glowing lantern centerpiece hanging beneath gable ridge
    const lanternMat = tracker.mat({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.5,
      roughness: 0.28,
    });
    lampMaterials.push(lanternMat);
    const lantern = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.45, 14, 12)), lanternMat);
    lantern.position.set(0, 4.75, 0);
    g.add(lantern);
  }

  // --- LANDMARK 4: SHOPS & ARTISAN CAFE (GIANT SCULPTED MUG + UMBRELLA PATIO) ---
  {
    const g = registerLandmark('shops', '#f97316', 5.2);
    const terracotta = tracker.mat({ color: '#ea580c', roughness: 0.58 });
    const coffeeMat = tracker.mat({ color: '#78350f', roughness: 0.35 });

    // Rounded cafe building + warm cornice + glass shopfront
    addRoundedBox(tracker, g, 4.5, 3.05, 3.7, 0.38, 0, 1.72, -0.45, creamWall, 0.08);
    addRoundedBox(tracker, g, 4.9, 0.42, 4.1, 0.42, 0, 3.35, -0.45, terracotta, 0.06);
    addRoundedBox(tracker, g, 2.8, 1.45, 0.2, 0.15, 0, 1.25, 1.38, glassMat, 0.03);

    // Ribbed curved cafe awning over terrace
    const awning = addRoundedBox(tracker, g, 4.3, 0.22, 1.65, 0.15, 0, 2.25, 2.0, terracotta, 0.05);
    awning.rotation.x = 0.25;

    // Outdoor patio table + bistro umbrella
    addCyl(tracker, g, 0.65, 0.65, 0.08, 16, 1.85, 0.92, 2.5, marbleMat);
    addCyl(tracker, g, 0.06, 0.08, 0.72, 8, 1.85, 0.56, 2.5, darkRoof);
    addCyl(tracker, g, 0.04, 0.04, 1.9, 8, 1.85, 1.5, 2.5, darkRoof);
    addCone(tracker, g, 1.15, 0.55, 12, 1.85, 2.45, 2.5, terracotta);

    // Sculpted Lathe Coffee Cup + Torus Handle on rooftop + animated steam puffs
    addLathe(
      tracker,
      g,
      [
        [0.52, 3.55],
        [0.64, 3.72],
        [0.74, 4.65],
        [0.68, 4.72],
        [0.62, 4.65],
        [0.62, 4.45],
        [0, 4.45],
      ],
      20,
      0,
      0,
      -0.45,
      whiteStucco
    );
    addCyl(tracker, g, 0.62, 0.62, 0.08, 18, 0, 4.5, -0.45, coffeeMat);
    const mugHandle = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.32, 0.08, 10, 18, Math.PI)),
      whiteStucco
    );
    mugHandle.position.set(0.7, 4.18, -0.45);
    mugHandle.rotation.z = -Math.PI / 2;
    g.add(mugHandle);

    const steamMat = tracker.mat({ color: '#ffffff', roughness: 0.9, transparent: true, opacity: 0.55 });
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18 + s * 0.05, 10, 8)), steamMat);
      puff.position.set((s - 1) * 0.22, 4.95 + s * 0.45, -0.45);
      g.add(puff);
      steamPuffs.push(puff);
    }
  }

  // --- LANDMARK 5: LIFESTYLE HOMES & AERODYNAMIC EV SHOWROOM ---
  {
    const g = registerLandmark('lifestyle', '#8b5cf6', 5.6);
    const tierScale: Record<CityHomeId, number> = {
      dorm: 1,
      condo: 1.32,
      garden_villa: 1.62,
      penthouse: 1.95,
    };
    const hScale = tierScale[cityState.homeId || 'dorm'];
    const villaWall = tracker.mat({ color: '#f1f5f9', roughness: 0.5 });
    const violetAccent = tracker.mat({ color: '#7c3aed', roughness: 0.42 });

    // Rounded modern residential tower with cantilevered glass terrace overhang
    const hTotal = 2.4 * hScale;
    addRoundedBox(tracker, g, 4.1, hTotal, 3.5, 0.4, -0.9, hTotal / 2 + 0.2, -0.6, villaWall, 0.08);
    addRoundedBox(tracker, g, 4.65, 0.32, 4.05, 0.45, -0.9, hTotal + 0.35, -0.6, violetAccent, 0.06);
    addRoundedBox(tracker, g, 2.7, 1.35, 0.22, 0.16, -0.9, 1.3, 1.15, glassMat, 0.03);
    if (hScale > 1.2) {
      addRoundedBox(tracker, g, 4.5, 0.24, 3.9, 0.4, -0.9, hTotal * 0.55 + 0.2, -0.6, glassMat, 0.04);
    }

    // Curved EV charging arch canopy
    addCurvedTube(
      tracker,
      g,
      [
        [3.65, 0.25, -1.3],
        [3.65, 2.15, -0.7],
        [2.65, 2.45, 0.5],
        [1.7, 2.25, 1.1],
      ],
      0.14,
      18,
      10,
      0,
      0,
      0,
      violetAccent
    );
    addRoundedBox(tracker, g, 2.7, 0.18, 3.1, 0.4, 2.6, 2.38, 0.5, darkRoof, 0.04);

    // Sleek sculpted aerodynamic EV car hull (ExtrudeGeometry silhouette)
    const evPaint = tracker.mat({ color: '#38bdf8', roughness: 0.18, metalness: 0.65 });
    addExtrudedVehicleHull(
      tracker,
      g,
      [
        [-1.3, 0.18],
        [1.3, 0.18],
        [1.32, 0.45],
        [0.85, 0.62],
        [0.25, 0.95],
        [-0.65, 0.92],
        [-1.18, 0.58],
      ],
      1.32,
      2.6,
      0.22,
      0.7,
      evPaint,
      0.06
    );
    for (const wz of [-0.1, 1.45]) {
      for (const wx of [1.96, 3.24]) {
        const tire = addCyl(tracker, g, 0.24, 0.24, 0.16, 14, wx, 0.42, wz, darkRoof);
        tire.rotation.z = Math.PI / 2;
      }
    }
  }

  // --- LANDMARK 6: BUSINESS COMPANY STEPPED GLASS SKYSCRAPER ---
  {
    const g = registerLandmark('company', '#2563eb', 5.6);
    const floors = Math.max(2, (cityState.company?.level || 1) + 1);
    const baseH = floors * 1.45;
    const crownMat = tracker.mat({
      color: '#3b82f6',
      emissive: '#2563eb',
      emissiveIntensity: 0.55,
      roughness: 0.24,
    });
    lampMaterials.push(crownMat);

    // Chamfered architectural podium
    addRoundedBox(tracker, g, 4.8, 0.95, 4.8, 0.45, 0, 0.68, 0, darkRoof, 0.06);
    // Main glass curtain-wall shaft (rounded corners!)
    addRoundedBox(tracker, g, 3.9, baseH, 3.9, 0.45, 0, 1.15 + baseH / 2, 0, skyScraperGlass, 0.06);
    // Tapered upper executive setback
    const topH = Math.max(1.4, baseH * 0.42);
    addRoundedBox(tracker, g, 2.8, topH, 2.8, 0.35, 0, 1.15 + baseH + topH / 2, 0, skyScraperGlass, 0.05);
    // Glowing sky-collar + twin spires
    addRoundedBox(tracker, g, 3.05, 0.28, 3.05, 0.38, 0, 1.25 + baseH + topH, 0, crownMat, 0.04);
    addCyl(tracker, g, 0.06, 0.18, 2.4, 10, -0.45, 2.4 + baseH + topH, 0, whiteStucco);
    addCyl(tracker, g, 0.04, 0.12, 1.6, 10, 0.45, 2.0 + baseH + topH, 0, whiteStucco);
  }

  // --- LANDMARK 7: CENTRAL BANK (NEOCLASSICAL COLONNADE + PEDIMENT + FLUTED GOLDEN DOME) ---
  {
    const g = registerLandmark('bank', '#0d9488', 5.4);
    const tealMat = tracker.mat({ color: '#0f766e', roughness: 0.4 });
    // Stepped marble podium
    addRoundedBox(tracker, g, 5.5, 0.35, 4.6, 0.32, 0, 0.36, 0, marbleMat, 0.05);
    addRoundedBox(tracker, g, 5.0, 0.26, 4.1, 0.26, 0, 0.62, 0, stonePadMat, 0.04);
    // Main bank rotunda-winged hall
    addRoundedBox(tracker, g, 4.4, 2.95, 3.3, 0.28, 0, 2.15, -0.3, whiteStucco, 0.06);
    // Golden recessed vault entrance door frame
    addRoundedBox(tracker, g, 1.25, 1.9, 0.25, 0.22, 0, 1.65, 1.38, goldMat, 0.04);
    // 6 fluted Corinthian pillars along porch
    for (const cx of [-1.85, -1.1, -0.38, 0.38, 1.1, 1.85]) {
      addCyl(tracker, g, 0.17, 0.21, 2.85, 14, cx, 2.12, 1.72, creamWall);
    }
    // Architrave cornice + triangular beveled neoclassical pediment
    addRoundedBox(tracker, g, 5.15, 0.38, 4.15, 0.24, 0, 3.72, 0, tealMat, 0.05);
    addGablePrism(tracker, g, 4.65, 1.15, 0.85, 0, 3.88, 1.65, whiteStucco, 0.06);

    // Sculpted Lathe golden vault dome + lantern finial
    addLathe(
      tracker,
      g,
      [
        [1.7, 3.88],
        [1.62, 4.2],
        [1.42, 4.85],
        [0.92, 5.38],
        [0.32, 5.68],
        [0.24, 5.95],
        [0.06, 6.45],
        [0, 6.5],
      ],
      28,
      0,
      0,
      -0.3,
      goldMat
    );
  }

  // --- LANDMARK 8: JOB BOARD & CIVIC CLOCKTOWER HALL ---
  {
    const g = registerLandmark('job_board', '#4f46e5', 5.2);
    const indigoMat = tracker.mat({ color: '#4f46e5', roughness: 0.44 });
    addRoundedBox(tracker, g, 4.7, 2.65, 3.5, 0.32, 0, 1.52, -0.4, whiteStucco, 0.06);
    addGablePrism(tracker, g, 5.05, 1.35, 3.85, 0, 2.82, -0.4, indigoMat, 0.06);

    // Stepped clocktower + illuminated clockface + copper cupola dome
    addRoundedBox(tracker, g, 1.45, 2.4, 1.45, 0.22, 0, 4.2, -0.4, creamWall, 0.05);
    const clockFace = tracker.mat({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.45 });
    lampMaterials.push(clockFace);
    addCyl(tracker, g, 0.48, 0.48, 0.18, 18, 0, 4.5, 0.35, clockFace).rotation.x = Math.PI / 2;
    addLathe(
      tracker,
      g,
      [
        [0.82, 5.35],
        [0.72, 5.85],
        [0.25, 6.25],
        [0, 6.4],
      ],
      18,
      0,
      0,
      -0.4,
      indigoMat
    );

    // Outdoor rounded job marquee board
    addRoundedBox(tracker, g, 2.45, 1.45, 0.28, 0.2, 0, 1.3, 2.15, darkRoof, 0.04);
    addRoundedBox(tracker, g, 2.08, 1.08, 0.32, 0.14, 0, 1.32, 2.17, clockFace, 0.02);
  }

  // --- LANDMARK 9: LIBRARY ROTUNDA & GLASS OBSERVATORY DOME ---
  {
    const g = registerLandmark('library', '#0284c7', 5.4);
    const skyBlueMat = tracker.mat({ color: '#0284c7', roughness: 0.42 });
    addCyl(tracker, g, 3.45, 3.72, 2.45, 28, 0, 1.42, 0, creamWall);
    // Decorative exterior colonnade pilasters around rotunda
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addCyl(tracker, g, 0.15, 0.18, 2.4, 10, Math.cos(a) * 3.55, 1.42, Math.sin(a) * 3.55, whiteStucco);
    }
    addCyl(tracker, g, 3.75, 3.75, 0.34, 28, 0, 2.75, 0, skyBlueMat);
    const libDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(2.65, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassMat
    );
    libDome.position.set(0, 2.88, 0);
    g.add(libDome);
    // Sculpted open book crest on apex
    const leftPage = addRoundedBox(tracker, g, 1.15, 0.14, 1.5, 0.1, -0.52, 5.75, 0, whiteStucco, 0.03);
    leftPage.rotation.z = 0.28;
    const rightPage = addRoundedBox(tracker, g, 1.15, 0.14, 1.5, 0.1, 0.52, 5.75, 0, whiteStucco, 0.03);
    rightPage.rotation.z = -0.28;
  }

  // --- LANDMARK 10: THAI COMMUNITY TEMPLE (UBOSOT + GOLDEN LATHE CHEDI) ---
  {
    const g = registerLandmark('temple', '#d97706', 6.0);
    const roofOrange = tracker.mat({ color: '#b45309', roughness: 0.5 });
    const roofTeal = tracker.mat({ color: '#0f766e', roughness: 0.48 });

    // Raised white sanctuary terrace + boundary posts
    addRoundedBox(tracker, g, 6.2, 0.52, 5.6, 0.35, 0, 0.44, 0, whiteStucco, 0.06);
    // Ubosot hall + golden arched doorway
    addRoundedBox(tracker, g, 3.6, 2.25, 4.2, 0.24, -0.75, 1.8, 0, whiteStucco, 0.05);
    addRoundedBox(tracker, g, 1.0, 1.55, 0.22, 0.2, -0.75, 1.45, 2.1, goldMat, 0.04);

    // Authentic 2-tier Thai pitched gable roof + Chofah curved golden finials
    addGablePrism(tracker, g, 4.35, 1.65, 4.85, -0.75, 2.88, 0, roofOrange, 0.06);
    addGablePrism(tracker, g, 3.15, 1.35, 3.85, -0.75, 3.85, 0, roofTeal, 0.06);
    addCurvedTube(
      tracker,
      g,
      [
        [-0.75, 5.05, 1.82],
        [-0.75, 5.65, 2.02],
        [-0.75, 6.18, 1.88],
      ],
      0.09,
      10,
      8,
      0,
      0,
      0,
      goldMat
    );
    addCurvedTube(
      tracker,
      g,
      [
        [-0.75, 5.05, -1.82],
        [-0.75, 5.65, -2.02],
        [-0.75, 6.18, -1.88],
      ],
      0.09,
      10,
      8,
      0,
      0,
      0,
      goldMat
    );

    // Graceful bell-shaped LatheGeometry Golden Chedi stupa!
    addLathe(
      tracker,
      g,
      [
        [1.55, 0.68],
        [1.45, 1.15],
        [1.22, 1.45],
        [1.28, 1.85],
        [1.05, 2.38],
        [0.52, 2.95],
        [0.34, 3.65],
        [0.16, 4.7],
        [0.04, 5.65],
        [0, 5.75],
      ],
      28,
      2.15,
      0,
      -0.65,
      goldMat
    );
  }

  // --- LANDMARK 11: POLICE STATION & SCULPTED PATROL CRUISER ---
  {
    const g = registerLandmark('police', '#1e40af', 5.2);
    const policeBlue = tracker.mat({ color: '#1e3a8a', roughness: 0.45 });
    addRoundedBox(tracker, g, 4.7, 2.85, 3.5, 0.34, 0, 1.62, -0.3, whiteStucco, 0.06);
    addRoundedBox(tracker, g, 5.05, 0.42, 3.85, 0.36, 0, 3.18, -0.3, policeBlue, 0.05);
    addRoundedBox(tracker, g, 4.85, 0.34, 3.65, 0.32, 0, 2.35, -0.3, policeBlue, 0.04);
    addRoundedBox(tracker, g, 2.4, 1.25, 0.2, 0.15, 0, 1.18, 1.45, glassMat, 0.03);

    const beaconBlue = tracker.mat({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.9 });
    const beaconRed = tracker.mat({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.9 });
    lampMaterials.push(beaconBlue, beaconRed);
    addRoundedBox(tracker, g, 0.62, 0.32, 0.42, 0.1, -0.42, 3.55, 0.9, beaconBlue, 0.03);
    addRoundedBox(tracker, g, 0.62, 0.32, 0.42, 0.1, 0.42, 3.55, 0.9, beaconRed, 0.03);

    // Sculpted beveled patrol cruiser outside
    addExtrudedVehicleHull(
      tracker,
      g,
      [
        [-1.1, 0.16],
        [1.1, 0.16],
        [1.12, 0.42],
        [0.65, 0.58],
        [0.25, 0.92],
        [-0.65, 0.9],
        [-1.05, 0.55],
      ],
      1.2,
      -1.85,
      0.22,
      2.25,
      policeBlue,
      0.05
    );
    for (const wz of [1.55, 2.95]) {
      for (const wx of [-2.42, -1.28]) {
        const w = addCyl(tracker, g, 0.22, 0.22, 0.14, 12, wx, 0.4, wz, darkRoof);
        w.rotation.z = Math.PI / 2;
      }
    }
  }

  // --- LANDMARK 12: COMMUNITY HOSPITAL & HELIPAD ---
  {
    const g = registerLandmark('hospital', '#e11d48', 5.6);
    const medRed = tracker.mat({ color: '#e11d48', emissive: '#be123c', emissiveIntensity: 0.48, roughness: 0.32 });
    const medTeal = tracker.mat({ color: '#0f766e', roughness: 0.48 });
    lampMaterials.push(medRed);

    addRoundedBox(tracker, g, 5.1, 3.55, 3.7, 0.42, 0, 1.98, -0.4, whiteStucco, 0.07);
    addRoundedBox(tracker, g, 2.55, 2.05, 1.75, 0.28, 0, 1.22, 1.85, creamWall, 0.05);
    addRoundedBox(tracker, g, 5.35, 0.34, 3.95, 0.44, 0, 3.88, -0.4, medTeal, 0.05);
    addRoundedBox(tracker, g, 3.4, 1.35, 0.2, 0.15, 0, 2.75, 1.45, glassMat, 0.03);

    // Rooftop Red Cross Beacon
    addRoundedBox(tracker, g, 1.42, 0.4, 0.34, 0.1, 0, 4.82, 1.25, medRed, 0.03);
    addRoundedBox(tracker, g, 0.4, 1.42, 0.34, 0.1, 0, 4.82, 1.25, medRed, 0.03);

    // Helipad ring on roof
    const heliRing = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(0.95, 1.18, 24)),
      tracker.mat({ color: '#fde047', side: THREE.DoubleSide })
    );
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(-1.1, 4.08, -0.5);
    g.add(heliRing);

    // Sculpted rounded ambulance outside
    addExtrudedVehicleHull(
      tracker,
      g,
      [
        [-1.15, 0.18],
        [1.15, 0.18],
        [1.15, 0.55],
        [0.8, 0.92],
        [-1.1, 0.92],
      ],
      1.2,
      2.15,
      0.22,
      2.15,
      whiteStucco,
      0.05
    );
    for (const wz of [1.45, 2.85]) {
      for (const wx of [1.58, 2.72]) {
        const w = addCyl(tracker, g, 0.22, 0.22, 0.14, 12, wx, 0.4, wz, darkRoof);
        w.rotation.z = Math.PI / 2;
      }
    }
  }

  // --- LANDMARK 13: GEMINARCADE PIER ARENA GEODESIC DOME ---
  let arcadeHoloRing: THREE.Mesh;
  let arcadeBeaconCone: THREE.Mesh;
  {
    const g = registerLandmark('arcade', '#ec4899', 6.4);
    const arcadeDark = tracker.mat({ color: '#0f172a', roughness: 0.32, metalness: 0.62 });
    const neonPink = tracker.mat({ color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.85, roughness: 0.25 });
    const neonCyan = tracker.mat({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.85, roughness: 0.25 });
    lampMaterials.push(neonPink, neonCyan);

    addLathe(
      tracker,
      g,
      [
        [5.55, 0.2],
        [5.35, 0.88],
        [4.85, 1.05],
        [0, 1.05],
      ],
      32,
      0,
      0,
      0,
      arcadeDark
    );

    const dome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(3.8, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2)),
      tracker.mat({ color: '#312e81', roughness: 0.18, metalness: 0.45, emissive: '#4f46e5', emissiveIntensity: 0.36 })
    );
    dome.position.set(0, 1.02, 0);
    dome.castShadow = true;
    g.add(dome);

    // Geodesic outer structural rib cage
    const ribWire = new THREE.Mesh(
      tracker.trackGeo(new THREE.IcosahedronGeometry(3.92, 1)),
      tracker.mat({ color: '#22d3ee', wireframe: true, transparent: true, opacity: 0.32 })
    );
    ribWire.position.set(0, 1.02, 0);
    g.add(ribWire);

    arcadeHoloRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.65, 0.15, 12, 40)), neonCyan);
    arcadeHoloRing.rotation.x = Math.PI / 2;
    arcadeHoloRing.position.set(0, 5.4, 0);
    g.add(arcadeHoloRing);

    const archFrame = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.15, 0.2, 12, 28, Math.PI)), neonPink);
    archFrame.position.set(0, 1.02, 3.85);
    g.add(archFrame);

    arcadeBeaconCone = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(1.1, 3.2, 18)),
      tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#22d3ee',
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        })
      )
    );
    arcadeBeaconCone.position.set(0, 6.2, 0);
    arcadeBeaconCone.rotation.x = Math.PI;
    g.add(arcadeBeaconCone);
  }

  // 4. COZY RIVERBOATS GLIDING ON THE TOWN CANAL
  const hullMat = tracker.mat({ color: '#fef3c7', roughness: 0.55 });
  const sailMat = tracker.mat({ color: '#fb7185', roughness: 0.6, side: THREE.DoubleSide });
  const boatConfigs = [
    { x: -14, z: canalCenterZAtX(-14), yaw: 0.15, phase: 0 },
    { x: 16, z: canalCenterZAtX(16), yaw: -0.2, phase: 2.1 },
  ];
  boatConfigs.forEach((bc) => {
    const boat = new THREE.Group();
    boat.position.set(bc.x, -0.28, bc.z);
    boat.rotation.y = bc.yaw;
    addRoundedBox(tracker, boat, 3.2, 0.45, 1.25, 0.15, 0, 0.15, 0, warmWood, 0.04);
    addRoundedBox(tracker, boat, 1.8, 0.65, 1.0, 0.1, 0, 0.6, 0, hullMat, 0.03);
    addRoundedBox(tracker, boat, 2.0, 0.14, 1.15, 0.06, 0, 0.96, 0, sailMat, 0.02);
    worldGroup.add(boat);
    sailboats.push({ group: boat, baseX: bc.x, baseZ: bc.z, phase: bc.phase });
  });

  // 5. COZY VOXEL OAK, CYPRESS & SAKURA TREES AROUND THE VALLEY
  const treePositions: { x: number; z: number; kind: 'oak' | 'cypress' | 'sakura'; scale: number }[] = [];
  for (let i = 0; i < 82; i++) {
    const a = (i / 82) * Math.PI * 2 + (i % 3) * 0.09;
    const isOuterHill = i % 2 === 0;
    const r = isOuterHill ? 34 + (i % 6) * 3.8 : 21 + ((i * 7) % 11);
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 4.5 || Math.abs(tz) < 4.5) continue;
    if (Math.abs(tz - canalCenterZAtX(tx)) < 4.8) continue;
    let tooClose = false;
    for (let j = 0; j < ISLAND_LANDMARKS.length; j++) {
      if (Math.hypot(tx - ISLAND_LANDMARKS[j].x, tz - ISLAND_LANDMARKS[j].z) < 7.2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      const kind = i % 5 === 0 ? 'sakura' : i % 3 === 0 ? 'cypress' : 'oak';
      treePositions.push({ x: tx, z: tz, kind, scale: 0.88 + (i % 4) * 0.16 });
    }
  }

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  if (treePositions.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.42, 1.9, 0.42)),
      warmWood,
      treePositions.length
    );
    const voxelLeafInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.45, 1.15, 1.45)),
      tracker.mat({ color: '#ffffff', map: foliageTex, roughness: 0.78 }),
      treePositions.length * 3
    );

    treePositions.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      dummy.position.set(p.x, py + 0.95 * p.scale, p.z);
      dummy.rotation.set(0, (idx % 4) * (Math.PI / 4), 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const baseShade =
        p.kind === 'sakura'
          ? '#f472b6'
          : p.kind === 'cypress'
            ? '#15803d'
            : idx % 2 === 0
              ? '#65a30d'
              : '#16a34a';
      const offsets: [number, number, number, number, number][] =
        p.kind === 'cypress'
          ? [
              [0, 2.0, 0, 0.92, 1.35],
              [0, 2.95, 0, 0.68, 1.25],
              [0, 3.7, 0, 0.44, 0.95],
            ]
          : [
              [0, 2.25, 0, 1.2, 0.92],
              [-0.42, 1.98, 0.35, 0.85, 0.78],
              [0.36, 2.68, -0.25, 0.75, 0.75],
            ];
      offsets.forEach(([ox, oy, oz, sxz, sy], k) => {
        dummy.position.set(p.x + ox * p.scale, py + oy * p.scale, p.z + oz * p.scale);
        dummy.rotation.set(0, ((idx + k) % 4) * 0.35, 0);
        dummy.scale.set(p.scale * sxz, p.scale * sy, p.scale * sxz);
        dummy.updateMatrix();
        voxelLeafInst.setMatrixAt(idx * 3 + k, dummy.matrix);
        tintColor.set(baseShade).offsetHSL(0, 0, k * 0.035);
        voxelLeafInst.setColorAt(idx * 3 + k, tintColor);
      });
    });
    if (voxelLeafInst.instanceColor) voxelLeafInst.instanceColor.needsUpdate = true;
    trunkInst.castShadow = true;
    voxelLeafInst.castShadow = true;
    trunkInst.computeBoundingSphere();
    voxelLeafInst.computeBoundingSphere();
    worldGroup.add(trunkInst, voxelLeafInst);
  }

  // Vintage Cast-Iron Streetlamps along loop boulevard
  const lampBulbMat = tracker.mat({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.4,
    roughness: 0.25,
  });
  lampMaterials.push(lampBulbMat);
  const lampCount = 12;
  const lampPoles = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.18, 2.8, 0.18)),
    darkRoof,
    lampCount
  );
  const lampBulbs = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.BoxGeometry(0.42, 0.44, 0.42)),
    lampBulbMat,
    lampCount
  );
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2 + 0.26;
    const lx = Math.cos(a) * 14.8;
    const lz = Math.sin(a) * 14.8;
    const ly = groundHeightAt(lx, lz);
    dummy.position.set(lx, ly + 1.4, lz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, ly + 2.95, lz);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(i, dummy.matrix);
  }
  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  worldGroup.add(lampPoles, lampBulbs);

  // Cozy Blocky Voxel Clouds
  const cloudsGroup = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.BoxGeometry(4.6, 1.35, 2.8)),
    tracker.mat({ color: '#ffffff', roughness: 0.95, transparent: true, opacity: 0.88 }),
    20
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cx = Math.cos(a) * 38;
    const cy = 24 + (i % 3) * 3.5;
    const cz = Math.sin(a) * 38;

    dummy.position.set(cx, cy, cz);
    dummy.scale.set(1.25 + (i % 2) * 0.35, 0.85, 1.0);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(cx + 1.8, cy + 0.72, cz + 0.4);
    dummy.scale.set(0.72, 0.75, 0.78);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  cloudsGroup.computeBoundingSphere();
  worldGroup.add(cloudsGroup);

  // 6. VINTAGE COZY VOXEL TOWN-TO-CITY TRAM SHUTTLE
  const evBus = new THREE.Group();
  const busShadow = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(3.1, 4.3)),
    tracker.mat({ map: contactShadowTex, transparent: true, opacity: 0.45, depthWrite: false })
  );
  busShadow.rotation.x = -Math.PI / 2;
  busShadow.position.y = 0.04;
  evBus.add(busShadow);

  const tramRedMat = isSoftwareGl
    ? tracker.mat({ color: '#dc2626', roughness: 0.32, metalness: 0.22 })
    : tracker.phys({ color: '#dc2626', roughness: 0.24, metalness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.14 });
  const tramCreamMat = tracker.mat({ color: '#fef3c7', roughness: 0.48 });
  const chromeRimMat = tracker.mat({ color: '#e2e8f0', roughness: 0.22, metalness: 0.78 });
  const headlightMat = tracker.mat({ color: '#fef08a', emissive: '#fef08a', emissiveIntensity: 0.95 });
  lampMaterials.push(headlightMat);

  // Cozy two-tone voxel tram lower & upper cabin + clerestory roof
  addRoundedBox(tracker, evBus, 1.54, 0.65, 3.1, 0.08, 0, 0.65, 0, tramRedMat, 0.03);
  addRoundedBox(tracker, evBus, 1.48, 0.56, 2.95, 0.06, 0, 1.24, 0, tramCreamMat, 0.02);
  addRoundedBox(tracker, evBus, 1.38, 0.34, 2.55, 0.04, 0, 1.25, 0, glassMat, 0.01);
  addRoundedBox(tracker, evBus, 1.62, 0.16, 3.2, 0.05, 0, 1.56, 0, darkRoof, 0.02);
  addRoundedBox(tracker, evBus, 0.9, 0.18, 1.8, 0.04, 0, 1.72, 0, tramCreamMat, 0.02);
  for (const hx of [-0.46, 0.46]) {
    addRoundedBox(tracker, evBus, 0.22, 0.16, 0.1, 0.03, hx, 0.65, 1.58, headlightMat, 0.01);
  }
  for (const wz of [-0.96, 0.96]) {
    for (const wx of [-0.76, 0.76]) {
      const wheel = addCyl(tracker, evBus, 0.27, 0.27, 0.18, 14, wx, 0.27, wz, darkRoof);
      wheel.rotation.z = Math.PI / 2;
      const hub = addCyl(tracker, evBus, 0.15, 0.15, 0.2, 12, wx, 0.27, wz, chromeRimMat);
      hub.rotation.z = Math.PI / 2;
    }
  }
  worldGroup.add(evBus);

  // 7. RAIN PARTICLES
  const rainCount = 450;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 90;
    rainPos[i * 3 + 1] = Math.random() * 24 + 1;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  const rainGeo = tracker.trackGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(
    rainGeo,
    tracker.trackMat(
      new THREE.PointsMaterial({
        color: '#bae6fd',
        size: 0.22,
        transparent: true,
        opacity: 0.65,
      })
    )
  );
  rainPoints.visible = cityState.weather === 'rain';
  worldGroup.add(rainPoints);

  return {
    worldGroup,
    landmarkGroups,
    landmarkHitboxes,
    oceanMesh,
    shoreFoamMesh,
    skyDomeMat,
    waterNormalTex,
    arcadeHoloRing,
    arcadeBeaconCone,
    fountainHandles,
    sailboats,
    steamPuffs,
    evBus,
    lampMaterials,
    windowMaterials,
    rainPoints,
    cloudsGroup,
    dispose: () => tracker.dispose(),
  };
}

/**
 * Helper to sculpt an expressive, friendly character head (ears, neck, hair layers, eyes with iris+catchlight, nose, smile).
 */
function buildSculptedCharacterHead(
  tracker: IslandAssetTracker,
  parent: THREE.Object3D,
  headY: number,
  radius: number,
  skinMat: THREE.Material,
  hairMat: THREE.Material,
  style: 'short' | 'bob' | 'ponytail' | 'cap' = 'short'
) {
  const scleraMat = tracker.mat({ color: '#ffffff', roughness: 0.2 });
  const irisMat = tracker.mat({ color: '#0f172a', roughness: 0.15 });
  const glintMat = tracker.mat({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.55 });
  const smileMat = tracker.mat({ color: '#9a3412', roughness: 0.55 });
  const blushMat = tracker.mat({ color: '#fda4af', roughness: 0.7, transparent: true, opacity: 0.55 });
  const noseMat = tracker.mat({ color: '#f4b592', roughness: 0.65 });

  // Neck
  addCyl(tracker, parent, radius * 0.34, radius * 0.4, radius * 0.42, 10, 0, headY - radius * 0.95, 0, skinMat);

  // Main head
  const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius, 18, 16)), skinMat);
  head.scale.set(1, 1.04, 0.96);
  head.position.set(0, headY, 0);
  head.castShadow = true;
  parent.add(head);

  // Ears
  for (const dir of [-1, 1]) {
    const ear = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.21, 8, 8)), skinMat);
    ear.scale.set(0.6, 0.95, 0.75);
    ear.position.set(dir * radius * 0.96, headY - radius * 0.03, -radius * 0.05);
    parent.add(ear);
  }

  // Facial features facing +Z
  const faceZ = radius * 0.92;
  for (const dir of [-1, 1]) {
    const ex = dir * radius * 0.35;
    const sclera = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.15, 8, 6)), scleraMat);
    sclera.scale.set(0.95, 1.1, 0.5);
    sclera.position.set(ex, headY + radius * 0.05, faceZ);
    parent.add(sclera);

    const iris = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.095, 8, 6)), irisMat);
    iris.scale.set(0.9, 1.05, 0.55);
    iris.position.set(ex, headY + radius * 0.04, faceZ + radius * 0.05);
    parent.add(iris);

    const glint = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.035, 6, 4)), glintMat);
    glint.position.set(ex - radius * 0.03, headY + radius * 0.08, faceZ + radius * 0.08);
    parent.add(glint);

    const brow = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(radius * 0.22, radius * 0.05, radius * 0.05)), hairMat);
    brow.position.set(ex, headY + radius * 0.24, faceZ + radius * 0.02);
    brow.rotation.z = dir * -0.1;
    parent.add(brow);

    const blush = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.12, 8, 6)), blushMat);
    blush.scale.set(1.25, 0.7, 0.35);
    blush.position.set(ex * 1.32, headY - radius * 0.16, faceZ - radius * 0.04);
    parent.add(blush);
  }

  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.1, 8, 6)), noseMat);
  nose.position.set(0, headY - radius * 0.08, faceZ + radius * 0.06);
  parent.add(nose);

  const smile = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(radius * 0.26, radius * 0.05, radius * 0.05)), smileMat);
  smile.position.set(0, headY - radius * 0.28, faceZ + radius * 0.02);
  parent.add(smile);

  // Layered hair crown & bangs
  const hairCrown = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(radius * 1.06, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat
  );
  hairCrown.position.set(0, headY + radius * 0.12, -radius * 0.06);
  hairCrown.rotation.x = -0.18;
  parent.add(hairCrown);

  const bangs = addRoundedBox(
    tracker,
    parent,
    radius * 1.25,
    radius * 0.28,
    radius * 0.42,
    0.06,
    0,
    headY + radius * 0.62,
    radius * 0.65,
    hairMat,
    0.02,
    false
  );
  bangs.rotation.x = 0.28;

  if (style === 'ponytail') {
    const tail = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.42, 10, 8)), hairMat);
    tail.scale.set(0.8, 1.5, 0.85);
    tail.position.set(0, headY + radius * 0.08, -radius * 1.15);
    parent.add(tail);
  } else if (style === 'bob') {
    for (const dir of [-1, 1]) {
      const side = addRoundedBox(
        tracker,
        parent,
        radius * 0.34,
        radius * 0.95,
        radius * 0.65,
        0.08,
        dir * radius * 0.9,
        headY - radius * 0.08,
        -radius * 0.15,
        hairMat,
        0.02,
        false
      );
      side.rotation.z = dir * -0.1;
    }
  } else if (style === 'cap') {
    const capMat = tracker.mat({ color: '#0284c7', roughness: 0.55 });
    const capDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(radius * 1.08, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      capMat
    );
    capDome.position.set(0, headY + radius * 0.2, 0);
    parent.add(capDome);
    const visor = addRoundedBox(
      tracker,
      parent,
      radius * 1.2,
      radius * 0.12,
      radius * 0.85,
      0.12,
      0,
      headY + radius * 0.46,
      radius * 0.85,
      capMat,
      0.01,
      false
    );
    visor.rotation.x = 0.18;
  }
}

export function buildPlayerAvatarRig(
  tracker: IslandAssetTracker,
  shirtHex: string,
  vehicleId: CityVehicleId,
  petId: CityPetId,
  wardrobe?: AvatarWardrobeConfig
): PlayerRigHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const shadowTex = createIslandContactShadowTexture(tracker);
  const shadowPlane = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(1.5, 1.5)),
    tracker.mat({ map: shadowTex, transparent: true, opacity: 0.46, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.64 });
  const shirtMat = tracker.mat({ color: wardrobe?.outfitColor || shirtHex || '#4f46e5', roughness: 0.54 });
  const jacketTrimMat = tracker.mat({ color: '#ffffff', roughness: 0.58 });
  const pantsMat = tracker.mat({ color: '#1e293b', roughness: 0.72 });
  const shoeMat = tracker.mat({ color: '#0f172a', roughness: 0.68 });
  const soleMat = tracker.mat({ color: '#f8fafc', roughness: 0.75 });
  const hairMat = tracker.mat({ color: wardrobe?.hairColor || '#1e293b', roughness: 0.78 });
  const packMat = tracker.mat({ color: wardrobe?.backpackColor || '#f59e0b', roughness: 0.58 });

  // Hip-pivoted articulated legs + two-tone sneakers
  const buildLegPivot = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 0.66, 0);
    addCyl(tracker, pivot, 0.115, 0.095, 0.52, 10, 0, -0.26, 0, pantsMat);
    addRoundedBox(tracker, pivot, 0.21, 0.11, 0.3, 0.06, 0, -0.55, 0.04, shoeMat, 0.02);
    addRoundedBox(tracker, pivot, 0.22, 0.05, 0.32, 0.06, 0, -0.62, 0.04, soleMat, 0.01);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLeg = buildLegPivot(-0.14);
  const rightLeg = buildLegPivot(0.14);

  // Tailored tapered torso + collar + belt + backpack
  addCyl(tracker, bodyGroup, 0.27, 0.23, 0.72, 14, 0, 1.02, 0, shirtMat);
  addCyl(tracker, bodyGroup, 0.24, 0.24, 0.07, 14, 0, 0.69, 0, shoeMat);
  addRoundedBox(tracker, bodyGroup, 0.12, 0.09, 0.06, 0.02, 0, 0.69, 0.23, tracker.mat({ color: '#facc15', metalness: 0.6, roughness: 0.3 }), 0.01);
  addCyl(tracker, bodyGroup, 0.14, 0.18, 0.09, 12, 0, 1.38, 0, jacketTrimMat);
  // Adventure backpack
  addRoundedBox(tracker, bodyGroup, 0.38, 0.46, 0.2, 0.08, 0, 1.04, -0.27, packMat, 0.03);

  // Shoulder-pivoted articulated arms with sleeves + rounded hands
  const buildArmPivot = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 1.31, 0);
    const shoulderCap = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.1, 10, 8)), shirtMat);
    pivot.add(shoulderCap);
    addCyl(tracker, pivot, 0.092, 0.08, 0.22, 10, 0, -0.11, 0, shirtMat);
    addCyl(tracker, pivot, 0.072, 0.062, 0.3, 10, 0, -0.35, 0, skinMat);
    const hand = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.074, 8, 8)), skinMat);
    hand.position.y = -0.52;
    pivot.add(hand);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArm = buildArmPivot(-0.34);
  const rightArm = buildArmPivot(0.34);

  const hairStyle = wardrobe?.hatId === 'sun_cap' ? 'cap' : wardrobe?.hairStyle || 'short';
  buildSculptedCharacterHead(tracker, bodyGroup, 1.73, 0.31, skinMat, hairMat, hairStyle);

  // Dream Town Custom Headwear / Hats
  const hatId = wardrobe?.hatId || 'none';
  if (hatId === 'beret') {
    const beretMat = tracker.mat({ color: '#e11d48', roughness: 0.62 });
    const beret = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.34, 14, 10)), beretMat);
    beret.scale.set(1.1, 0.45, 1.1);
    beret.position.set(-0.04, 2.02, -0.02);
    beret.rotation.z = 0.16;
    bodyGroup.add(beret);
    addCyl(tracker, bodyGroup, 0.025, 0.025, 0.08, 8, -0.05, 2.18, -0.02, beretMat);
  } else if (hatId === 'crown_star') {
    const goldMat = tracker.mat({ color: '#facc15', metalness: 0.82, roughness: 0.22 });
    const band = addCyl(tracker, bodyGroup, 0.22, 0.2, 0.1, 12, 0, 2.07, 0, goldMat);
    band.castShadow = true;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.05, 0.14, 6)), goldMat);
      spike.position.set(Math.cos(ang) * 0.17, 2.16, Math.sin(ang) * 0.17);
      bodyGroup.add(spike);
    }
  } else if (hatId === 'cat_ears') {
    const earMat = tracker.mat({ color: '#0f172a', roughness: 0.55 });
    const innerEarMat = tracker.mat({ color: '#fb7185', roughness: 0.5 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.09, 0.18, 8)), earMat);
      ear.position.set(side * 0.2, 2.08, 0.04);
      ear.rotation.z = -side * 0.28;
      bodyGroup.add(ear);
      const inner = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.048, 0.11, 8)), innerEarMat);
      inner.position.set(side * 0.2, 2.06, 0.075);
      inner.rotation.z = -side * 0.28;
      bodyGroup.add(inner);
    }
  }

  // Detailed Vehicles with metallic clearcoat paint, chrome wheel rims, headlights & taillights
  const vehicleGroup = new THREE.Group();
  root.add(vehicleGroup);
  const darkTire = tracker.mat({ color: '#0f172a', roughness: 0.85 });
  const rimSilver = tracker.mat({ color: '#e2e8f0', roughness: 0.22, metalness: 0.78 });
  const headLamp = tracker.mat({ color: '#fef08a', emissive: '#fef08a', emissiveIntensity: 0.9 });

  if (vehicleId === 'ebike' || vehicleId === 'ev_scooter') {
    const frameHex = vehicleId === 'ev_scooter' ? '#06b6d4' : '#10b981';
    const frameMat = tracker.mat({ color: frameHex, roughness: 0.26, metalness: 0.48 });
    for (const wz of [0.62, -0.62]) {
      const w = addCyl(tracker, vehicleGroup, 0.28, 0.28, 0.14, 16, 0, 0.28, wz, darkTire);
      w.rotation.z = Math.PI / 2;
      const rim = addCyl(tracker, vehicleGroup, 0.16, 0.16, 0.16, 12, 0, 0.28, wz, rimSilver);
      rim.rotation.z = Math.PI / 2;
    }
    addRoundedBox(tracker, vehicleGroup, 0.24, 0.18, 1.25, 0.08, 0, 0.42, 0, frameMat, 0.02);
    addCyl(tracker, vehicleGroup, 0.045, 0.055, 0.72, 8, 0, 0.75, 0.5, frameMat);
    addRoundedBox(tracker, vehicleGroup, 0.56, 0.08, 0.12, 0.04, 0, 1.08, 0.52, darkTire, 0.01);
    const hl = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.08, 8, 6)), headLamp);
    hl.position.set(0, 0.88, 0.59);
    vehicleGroup.add(hl);
    bodyGroup.position.y = 0.35;
  } else if (vehicleId === 'ev_sports') {
    const carBodyMat = tracker.mat({ color: '#8b5cf6', roughness: 0.18, metalness: 0.65 });
    const cabinGlass = tracker.mat({ color: '#7dd3fc', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.8 });
    addExtrudedVehicleHull(
      tracker,
      vehicleGroup,
      [
        [-1.3, 0.16],
        [1.3, 0.16],
        [1.32, 0.42],
        [0.8, 0.58],
        [0.2, 0.92],
        [-0.7, 0.88],
        [-1.18, 0.54],
      ],
      1.38,
      0,
      0.16,
      0,
      carBodyMat,
      0.05
    );
    addRoundedBox(tracker, vehicleGroup, 1.18, 0.3, 1.05, 0.14, 0, 0.84, -0.08, cabinGlass, 0.02);
    for (const hx of [-0.46, 0.46]) {
      addRoundedBox(tracker, vehicleGroup, 0.2, 0.09, 0.08, 0.03, hx, 0.42, 1.32, headLamp, 0.01);
    }
    for (const wz of [-0.82, 0.82]) {
      for (const wx of [-0.72, 0.72]) {
        const w = addCyl(tracker, vehicleGroup, 0.24, 0.24, 0.16, 14, wx, 0.24, wz, darkTire);
        w.rotation.z = Math.PI / 2;
        const r = addCyl(tracker, vehicleGroup, 0.14, 0.14, 0.18, 12, wx, 0.24, wz, rimSilver);
        r.rotation.z = Math.PI / 2;
      }
    }
    bodyGroup.position.y = 0.24;
  }

  // Lifelike Multi-Part Companion Pets
  const petGroup = new THREE.Group();
  petGroup.position.set(1.08, 0, -0.78);
  if (petId !== 'none') {
    const petShadow = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(0.85, 0.85)),
      tracker.mat({ map: shadowTex, transparent: true, opacity: 0.4, depthWrite: false })
    );
    petShadow.rotation.x = -Math.PI / 2;
    petShadow.position.y = 0.025;
    petGroup.add(petShadow);

    const eyeDark = tracker.mat({ color: '#0f172a', roughness: 0.18 });
    const collarGold = tracker.mat({ color: '#facc15', roughness: 0.28, metalness: 0.65 });

    if (petId === 'thai_cat') {
      // Siamese / วิเชียรมาศ cat: cream coat + dark chocolate points + blue eyes + gold bell
      const creamMat = tracker.mat({ color: '#f5efe6', roughness: 0.62 });
      const chocoMat = tracker.mat({ color: '#4a3228', roughness: 0.68 });
      const blueEyeMat = tracker.mat({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.3 });

      const torso = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), creamMat);
      torso.scale.set(0.88, 0.85, 1.35);
      torso.position.set(0, 0.3, 0);
      torso.castShadow = true;
      petGroup.add(torso);

      for (const [lx, lz] of [
        [-0.1, 0.15],
        [0.1, 0.15],
        [-0.1, -0.15],
        [0.1, -0.15],
      ]) {
        addCyl(tracker, petGroup, 0.042, 0.036, 0.2, 8, lx, 0.12, lz, chocoMat);
      }

      const cHead = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 12, 10)), creamMat);
      cHead.position.set(0, 0.52, 0.24);
      cHead.castShadow = true;
      petGroup.add(cHead);
      const mask = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), chocoMat);
      mask.scale.set(1.05, 0.88, 0.6);
      mask.position.set(0, 0.5, 0.36);
      petGroup.add(mask);
      for (const ex of [-0.08, 0.08]) {
        const ear = addCone(tracker, petGroup, 0.06, 0.14, 4, ex, 0.68, 0.22, chocoMat);
        ear.rotation.z = ex > 0 ? -0.25 : 0.25;
        const eye = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), blueEyeMat);
        eye.position.set(ex * 0.72, 0.53, 0.39);
        petGroup.add(eye);
      }
      addCurvedTube(
        tracker,
        petGroup,
        [
          [0, 0.3, -0.25],
          [0, 0.45, -0.38],
          [0.06, 0.62, -0.34],
        ],
        0.035,
        8,
        6,
        0,
        0,
        0,
        chocoMat
      );
      const bell = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.04, 8, 6)), collarGold);
      bell.position.set(0, 0.39, 0.22);
      petGroup.add(bell);
    } else if (petId === 'shiba_pup') {
      const tanMat = tracker.mat({ color: '#f59e0b', roughness: 0.62 });
      const bellyMat = tracker.mat({ color: '#fef3c7', roughness: 0.68 });
      const redCollar = tracker.mat({ color: '#ef4444', roughness: 0.48 });

      const torso = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), tanMat);
      torso.scale.set(0.9, 0.88, 1.38);
      torso.position.set(0, 0.31, 0);
      torso.castShadow = true;
      petGroup.add(torso);
      const chest = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), bellyMat);
      chest.position.set(0, 0.3, 0.16);
      petGroup.add(chest);
      for (const [lx, lz] of [
        [-0.11, 0.16],
        [0.11, 0.16],
        [-0.11, -0.16],
        [0.11, -0.16],
      ]) {
        addCyl(tracker, petGroup, 0.048, 0.042, 0.2, 8, lx, 0.12, lz, bellyMat);
      }
      const pHead = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.2, 12, 10)), tanMat);
      pHead.position.set(0, 0.54, 0.24);
      pHead.castShadow = true;
      petGroup.add(pHead);
      const muzzle = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.09, 8, 6)), bellyMat);
      muzzle.scale.set(1, 0.8, 1.15);
      muzzle.position.set(0, 0.49, 0.39);
      petGroup.add(muzzle);
      const nose = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.03, 6, 6)), eyeDark);
      nose.position.set(0, 0.51, 0.48);
      petGroup.add(nose);
      for (const ex of [-0.09, 0.09]) {
        addCone(tracker, petGroup, 0.065, 0.13, 4, ex, 0.72, 0.22, tanMat);
        const eye = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), eyeDark);
        eye.position.set(ex * 0.72, 0.56, 0.41);
        petGroup.add(eye);
      }
      const tail = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.11, 0.045, 8, 12, Math.PI * 1.4)), tanMat);
      tail.position.set(0, 0.44, -0.28);
      tail.rotation.y = Math.PI / 2;
      petGroup.add(tail);
      const col = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.14, 0.03, 6, 14)), redCollar);
      col.position.set(0, 0.42, 0.18);
      col.rotation.x = Math.PI / 2;
      petGroup.add(col);
    } else if (petId === 'koi_spirit') {
      const koiOrange = tracker.mat({ color: '#f97316', roughness: 0.3 });
      const koiWhite = tracker.mat({ color: '#fffbeb', roughness: 0.28, transparent: true, opacity: 0.9 });
      const body = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), koiOrange);
      body.scale.set(0.85, 0.85, 1.65);
      body.position.set(0, 0.46, 0);
      petGroup.add(body);
      const stripe = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.19, 10, 8)), koiWhite);
      stripe.position.set(0, 0.46, -0.04);
      petGroup.add(stripe);
      const tailFin = addCone(tracker, petGroup, 0.18, 0.28, 4, 0, 0.46, -0.38, koiWhite);
      tailFin.rotation.x = -Math.PI / 2;
      for (const fx of [-0.18, 0.18]) {
        const fin = addRoundedBox(tracker, petGroup, 0.18, 0.03, 0.14, 0.02, fx, 0.42, 0.08, koiWhite, 0.005);
        fin.rotation.z = fx > 0 ? -0.45 : 0.45;
      }
      for (const ex of [-0.09, 0.09]) {
        const eye = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.026, 6, 6)), eyeDark);
        eye.position.set(ex, 0.5, 0.28);
        petGroup.add(eye);
      }
    } else {
      // Cyber/Sky Dragonet with glowing wings & crest
      const dragonMat = tracker.mat({ color: '#0284c7', roughness: 0.34, metalness: 0.25 });
      const wingMat = tracker.mat({
        color: '#38bdf8',
        emissive: '#0ea5e9',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.82,
      });
      const body = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), dragonMat);
      body.scale.set(0.9, 0.88, 1.45);
      body.position.set(0, 0.44, 0);
      petGroup.add(body);
      const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.17, 10, 8)), dragonMat);
      head.position.set(0, 0.64, 0.24);
      petGroup.add(head);
      for (const wx of [-1, 1]) {
        const wing = addRoundedBox(tracker, petGroup, 0.36, 0.03, 0.24, 0.04, wx * 0.28, 0.54, -0.04, wingMat, 0.005);
        wing.rotation.z = wx * 0.35;
        addCone(tracker, petGroup, 0.04, 0.14, 5, wx * 0.08, 0.82, 0.2, collarGold);
        const eye = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.024, 6, 6)), collarGold);
        eye.position.set(wx * 0.08, 0.66, 0.38);
        petGroup.add(eye);
      }
    }
  }
  root.add(petGroup);

  return {
    root,
    bodyGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    vehicleGroup,
    petGroup,
  };
}

export function buildCitizenNpcMeshes(
  tracker: IslandAssetTracker,
  citizens: CityCitizen[]
): CitizenRigHandle[] {
  const handles: CitizenRigHandle[] = [];
  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.66 });
  const shoeMat = tracker.mat({ color: '#0f172a', roughness: 0.72 });
  const shadowTex = createIslandContactShadowTexture(tracker);
  const shadowMat = tracker.mat({ map: shadowTex, transparent: true, opacity: 0.42, depthWrite: false });
  const styles: Array<'short' | 'bob' | 'ponytail' | 'cap'> = ['bob', 'short', 'ponytail', 'cap'];

  citizens.forEach((citizen, idx) => {
    const lmId = districtToLandmarkId(citizen.location);
    const lm = LANDMARK_MAP[lmId] || LANDMARK_MAP.community;
    const root = new THREE.Group();
    const offsetAngle = idx * 1.45;
    const anchorX = lm.enterX + Math.cos(offsetAngle) * 1.6;
    const anchorZ = lm.enterZ + Math.sin(offsetAngle) * 1.6;
    root.position.set(anchorX, groundHeightAt(anchorX, anchorZ), anchorZ);

    const shadowPlane = new THREE.Mesh(tracker.trackGeo(new THREE.PlaneGeometry(1.2, 1.2)), shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.03;
    root.add(shadowPlane);

    const outfitMat = tracker.mat({ color: citizen.avatarColor || '#0ea5e9', roughness: 0.58 });
    const collarMat = tracker.mat({ color: '#ffffff', roughness: 0.62 });
    const legMat = tracker.mat({ color: '#334155', roughness: 0.74 });
    const hairMat = tracker.mat({ color: citizen.hairColor || '#1e293b', roughness: 0.78 });

    const makeLeg = (lx: number) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.54, 0);
      addCyl(tracker, p, 0.09, 0.078, 0.42, 8, 0, -0.21, 0, legMat);
      addRoundedBox(tracker, p, 0.16, 0.09, 0.24, 0.04, 0, -0.46, 0.03, shoeMat, 0.01);
      root.add(p);
      return p;
    };
    const leftLeg = makeLeg(-0.11);
    const rightLeg = makeLeg(0.11);

    addCyl(tracker, root, 0.22, 0.19, 0.6, 12, 0, 0.85, 0, outfitMat);
    addCyl(tracker, root, 0.12, 0.15, 0.07, 10, 0, 1.15, 0, collarMat);

    const makeArm = (ax: number) => {
      const p = new THREE.Group();
      p.position.set(ax, 1.1, 0);
      addCyl(tracker, p, 0.075, 0.065, 0.18, 8, 0, -0.09, 0, outfitMat);
      addCyl(tracker, p, 0.058, 0.05, 0.24, 8, 0, -0.28, 0, skinMat);
      const hand = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.06, 7, 6)), skinMat);
      hand.position.y = -0.41;
      p.add(hand);
      root.add(p);
      return p;
    };
    const leftArm = makeArm(-0.28);
    const rightArm = makeArm(0.28);

    buildSculptedCharacterHead(tracker, root, 1.44, 0.26, skinMat, hairMat, styles[idx % styles.length]);

    handles.push({
      citizenId: citizen.id,
      root,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      anchorX,
      anchorZ,
      phase: idx * 1.37,
      location: lmId,
    });
  });

  return handles;
}

export const buildLifeTownWorld = buildGeminIslandWorld;

export function buildTownRoadStrokeMesh(
  tracker: IslandAssetTracker,
  points: Array<{ x: number; z: number }>,
  preview = false
): THREE.Group {
  const g = new THREE.Group();
  if (!points || points.length === 0) return g;

  const roadMat = tracker.mat({
    color: preview ? '#38bdf8' : '#d6d3d1',
    roughness: 0.86,
    metalness: 0.04,
    transparent: preview,
    opacity: preview ? 0.65 : 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const curbMat = tracker.mat({
    color: preview ? '#0284c7' : '#78716c',
    roughness: 0.9,
    transparent: preview,
    opacity: preview ? 0.72 : 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const cobbleDotMat = tracker.mat({
    color: '#a8a29e',
    roughness: 0.88,
    transparent: preview,
    opacity: preview ? 0.5 : 1,
  });

  if (points.length === 1) {
    const p = points[0];
    const py = groundHeightAt(p.x, p.z);
    addCyl(tracker, g, 1.35, 1.45, 0.14, 10, p.x, py + 0.07, p.z, roadMat, !preview);
    return g;
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const mx = (a.x + b.x) * 0.5;
    const mz = (a.z + b.z) * 0.5;
    const my = Math.max(groundHeightAt(a.x, a.z), groundHeightAt(b.x, b.z), groundHeightAt(mx, mz));
    const yaw = Math.atan2(dx, dz);

    const segGroup = new THREE.Group();
    segGroup.position.set(mx, my + 0.075, mz);
    segGroup.rotation.y = yaw;

    addBox(tracker, segGroup, 2.55, 0.12, len + 1.2, 0, 0, 0, roadMat, false, !preview);
    addBox(tracker, segGroup, 0.24, 0.16, len + 1.1, -1.28, 0.02, 0, curbMat, !preview, !preview);
    addBox(tracker, segGroup, 0.24, 0.16, len + 1.1, 1.28, 0.02, 0, curbMat, !preview, !preview);

    // Subtle cobblestone accents along center strip
    if (!preview && len >= 0.8) {
      addBox(tracker, segGroup, 0.45, 0.14, 0.38, -0.35, 0.015, -len * 0.18, cobbleDotMat, false, true);
      addBox(tracker, segGroup, 0.45, 0.14, 0.38, 0.38, 0.015, len * 0.18, cobbleDotMat, false, true);
    }

    g.add(segGroup);
  }

  return g;
}

export function buildPlacedTownItemMesh(
  tracker: IslandAssetTracker,
  item: TownPlacedItem,
  options?: {
    preview?: boolean;
    valid?: boolean;
    lampCollector?: THREE.MeshStandardMaterial[];
  }
): THREE.Group {
  const preview = Boolean(options?.preview);
  const valid = options?.valid !== false;
  const lampCollector = options?.lampCollector;
  const g = new THREE.Group();
  g.position.set(item.x, groundHeightAt(item.x, item.z), item.z);
  g.rotation.y = item.rotY || 0;

  const lv = Math.max(1, Math.min(3, item.level || 1));
  const tintColor = preview ? (valid ? '#34d399' : '#fb7185') : null;

  const makeMat = (hex: string, opts?: { roughness?: number; emissive?: string; emissiveIntensity?: number }) =>
    tracker.mat({
      color: tintColor || hex,
      roughness: opts?.roughness ?? 0.72,
      emissive: tintColor || opts?.emissive,
      emissiveIntensity: preview ? 0.25 : opts?.emissiveIntensity ?? 0,
      transparent: preview,
      opacity: preview ? 0.62 : 1,
    });

  const baseStone = makeMat('#cbd5e1', { roughness: 0.85 });
  const warmTimber = makeMat('#9a5b2d', { roughness: 0.78 });
  const darkTimber = makeMat('#5c3419', { roughness: 0.82 });
  const creamWall = makeMat('#fef3c7', { roughness: 0.68 });
  const whiteWall = makeMat('#f8fafc', { roughness: 0.65 });
  const glassPane = makeMat('#fde68a', { roughness: 0.24, emissive: '#f59e0b', emissiveIntensity: 0.24 });
  const coolGlassPane = makeMat('#7dd3fc', { roughness: 0.2, emissive: '#38bdf8', emissiveIntensity: 0.18 });
  const roofTerra = makeMat('#ea580c', { roughness: 0.62 });
  const roofSlate = makeMat('#334155', { roughness: 0.56 });
  const leafGreen = makeMat('#22c55e', { roughness: 0.7 });
  const leafDeep = makeMat('#15803d', { roughness: 0.74 });
  const lanternGlow = makeMat('#fef08a', { roughness: 0.3, emissive: '#f59e0b', emissiveIntensity: 0.55 });
  if (!preview && lampCollector) {
    lampCollector.push(glassPane, coolGlassPane, lanternGlow);
  }

  const bp: TownBuildingBlueprintId = item.blueprintId;

  if (bp === 'cozy_cottage') {
    addBox(tracker, g, 3.35, 0.22, 3.15, 0, 0.11, 0, baseStone, !preview);
    // Cozy front stoop step
    addBox(tracker, g, 1.1, 0.14, 0.55, 0, 0.07, 1.65, baseStone, !preview);
    const storyH = lv === 1 ? 1.55 : lv === 2 ? 2.4 : 3.2;
    addBox(tracker, g, 2.75, storyH, 2.45, 0, 0.22 + storyH * 0.5, 0, creamWall, !preview);
    // Corner voxel beams
    for (const cx of [-1.36, 1.36]) {
      for (const cz of [-1.2, 1.2]) {
        addBox(tracker, g, 0.22, storyH + 0.08, 0.22, cx, 0.22 + storyH * 0.5, cz, warmTimber, !preview);
      }
    }
    // Pitched Cozy Voxel stepped roof
    const roofY = 0.22 + storyH;
    addBox(tracker, g, 3.25, 0.36, 2.95, 0, roofY + 0.18, 0, roofTerra, !preview);
    addBox(tracker, g, 2.45, 0.38, 2.35, 0, roofY + 0.55, 0, roofTerra, !preview);
    addBox(tracker, g, 1.55, 0.38, 1.75, 0, roofY + 0.92, 0, roofTerra, !preview);
    // Brick chimney + cozy voxel smoke puffs
    addBox(tracker, g, 0.45, 1.15, 0.45, 0.85, roofY + 0.78, -0.55, roofSlate, !preview);
    if (!preview) {
      const smokeMat = makeMat('#f1f5f9', { roughness: 0.95 });
      addBox(tracker, g, 0.28, 0.24, 0.28, 0.85, roofY + 1.52, -0.55, smokeMat, false);
      if (lv >= 2) {
        addBox(tracker, g, 0.22, 0.2, 0.22, 0.95, roofY + 1.84, -0.62, smokeMat, false);
      }
    }
    // Front door, porch lantern & glowing windows + flower boxes
    addBox(tracker, g, 0.65, 1.05, 0.16, 0, 0.76, 1.24, darkTimber, !preview);
    addBox(tracker, g, 0.2, 0.24, 0.16, 0.44, 1.12, 1.28, lanternGlow, false);
    addBox(tracker, g, 0.55, 0.55, 0.14, -0.78, 1.1, 1.24, glassPane, false);
    addBox(tracker, g, 0.55, 0.55, 0.14, 0.78, 1.1, 1.24, glassPane, false);
    addBox(tracker, g, 0.64, 0.22, 0.24, -0.78, 0.7, 1.32, leafGreen, !preview);
    addBox(tracker, g, 0.64, 0.22, 0.24, 0.78, 0.7, 1.32, leafGreen, !preview);
    if (lv >= 2) {
      addBox(tracker, g, 0.55, 0.5, 0.14, -0.65, 2.15, 1.24, glassPane, false);
      addBox(tracker, g, 0.55, 0.5, 0.14, 0.65, 2.15, 1.24, glassPane, false);
      addBox(tracker, g, 1.85, 0.14, 0.6, 0, 1.78, 1.38, warmTimber, !preview);
    }
    if (lv === 3) {
      // Attic dormer + garden porch canopy
      addBox(tracker, g, 1.35, 0.18, 0.9, 0, 1.35, 1.62, roofTerra, !preview);
      addBox(tracker, g, 0.35, 0.35, 0.35, -1.25, 0.42, 1.4, leafGreen, !preview);
      addBox(tracker, g, 0.35, 0.35, 0.35, 1.25, 0.42, 1.4, makeMat('#f43f5e'), !preview);
    }
  } else if (bp === 'bakery_cafe') {
    const awningPink = makeMat('#f43f5e', { roughness: 0.55 });
    const awningCream = makeMat('#fde68a', { roughness: 0.58 });
    addBox(tracker, g, 3.6, 0.22, 3.4, 0, 0.11, 0, baseStone, !preview);
    const bodyH = 1.6 + (lv - 1) * 0.85;
    addBox(tracker, g, 3.05, bodyH, 2.65, 0, 0.22 + bodyH * 0.5, -0.1, makeMat('#fed7aa'), !preview);
    addBox(tracker, g, 2.1, 0.78, 0.14, 0, 0.9, 1.24, glassPane, false);
    // Striped cafe awning
    for (let s = -2; s <= 2; s++) {
      addBox(
        tracker,
        g,
        0.58,
        0.22,
        0.88,
        s * 0.58,
        1.48,
        1.5,
        Math.abs(s) % 2 === 0 ? awningPink : awningCream,
        !preview
      );
    }
    addBox(tracker, g, 3.25, 0.34, 2.85, 0, 0.22 + bodyH + 0.17, -0.1, roofTerra, !preview);
    // Giant croissant/coffee rooftop sign voxel
    addBox(tracker, g, 0.72, 0.65, 0.72, 0, 0.22 + bodyH + 0.66, 0.2, whiteWall, !preview);
    addBox(tracker, g, 0.5, 0.18, 0.5, 0, 0.22 + bodyH + 1.02, 0.2, darkTimber, !preview);
    addBox(tracker, g, 0.26, 0.26, 0.26, -1.15, 0.22 + bodyH + 0.35, 1.15, lanternGlow, false);
    // Outdoor cafe tables
    if (lv >= 2) {
      addBox(tracker, g, 0.65, 0.48, 0.65, -1.05, 0.46, 1.55, whiteWall, !preview);
      addBox(tracker, g, 0.65, 0.48, 0.65, 1.05, 0.46, 1.55, whiteWall, !preview);
    }
    if (lv === 3) {
      addBox(tracker, g, 1.9, 0.65, 1.6, 0, 0.22 + bodyH + 0.65, -0.5, roofSlate, !preview);
    }
  } else if (bp === 'market_stall') {
    const canopyMint = makeMat('#10b981', { roughness: 0.58 });
    const canopyGold = makeMat('#f59e0b', { roughness: 0.58 });
    addBox(tracker, g, 2.7, 0.18, 2.4, 0, 0.09, 0, baseStone, !preview);
    addBox(tracker, g, 2.2, 0.78, 1.25, 0, 0.57, -0.1, warmTimber, !preview);
    for (const px of [-0.98, 0.98]) {
      for (const pz of [-0.65, 0.55]) {
        addBox(tracker, g, 0.16, 1.95, 0.16, px, 1.15, pz, darkTimber, !preview);
      }
    }
    const roofH = 1.95 + (lv - 1) * 0.45;
    addBox(tracker, g, 2.55, 0.24, 1.75, 0, roofH, -0.05, canopyMint, !preview);
    addBox(tracker, g, 1.95, 0.22, 1.45, 0, roofH + 0.22, -0.05, canopyGold, !preview);
    addBox(tracker, g, 0.3, 0.24, 0.3, 0, roofH - 0.24, 0.42, lanternGlow, false);
    // Crate & fruit voxels on counter
    addBox(tracker, g, 0.42, 0.3, 0.42, -0.55, 1.1, 0, makeMat('#f97316'), !preview);
    addBox(tracker, g, 0.42, 0.3, 0.42, 0.05, 1.1, 0, makeMat('#eab308'), !preview);
    addBox(tracker, g, 0.42, 0.3, 0.42, 0.62, 1.1, 0, makeMat('#ef4444'), !preview);
    if (lv >= 2) {
      addBox(tracker, g, 0.9, 0.55, 0.55, 0, 0.45, 0.88, warmTimber, !preview);
    }
  } else if (bp === 'townhouse_apt') {
    const brickMat = makeMat('#e11d48', { roughness: 0.7 });
    const trimMat = makeMat('#f1f5f9', { roughness: 0.6 });
    const floors = lv + 1;
    const totalH = floors * 1.15;
    addBox(tracker, g, 3.9, 0.24, 3.6, 0, 0.12, 0, baseStone, !preview);
    addBox(tracker, g, 3.3, totalH, 2.85, 0, 0.24 + totalH * 0.5, 0, brickMat, !preview);
    for (let fl = 0; fl < floors; fl++) {
      const fy = 0.24 + fl * 1.15 + 0.62;
      for (const wx of [-1.0, 0, 1.0]) {
        addBox(tracker, g, 0.52, 0.56, 0.14, wx, fy, 1.44, glassPane, false);
      }
      addBox(tracker, g, 3.44, 0.12, 3.0, 0, 0.24 + (fl + 1) * 1.15, 0, trimMat, !preview);
    }
    addBox(tracker, g, 3.15, 0.45, 2.7, 0, 0.24 + totalH + 0.26, 0, roofSlate, !preview);
    if (lv === 3) {
      addBox(tracker, g, 1.35, 0.72, 1.2, 0, 0.24 + totalH + 0.82, 0, glassPane, !preview);
    }
  } else if (bp === 'tech_studio') {
    const cyanNeon = makeMat('#06b6d4', { roughness: 0.3, emissive: '#06b6d4', emissiveIntensity: 0.45 });
    if (!preview && lampCollector) {
      lampCollector.push(cyanNeon);
    }
    const studioH = 1.9 + (lv - 1) * 1.05;
    addBox(tracker, g, 3.8, 0.24, 3.6, 0, 0.12, 0, baseStone, !preview);
    addBox(tracker, g, 3.2, studioH, 2.9, 0, 0.24 + studioH * 0.5, 0, whiteWall, !preview);
    addBox(tracker, g, 2.6, studioH * 0.72, 0.16, 0, 0.24 + studioH * 0.52, 1.46, coolGlassPane, false);
    addBox(tracker, g, 3.35, 0.18, 3.05, 0, 0.24 + studioH + 0.08, 0, cyanNeon, false);
    // Rooftop antenna & solar panel voxels
    addBox(tracker, g, 0.18, 1.2 + lv * 0.35, 0.18, 0.9, 0.24 + studioH + 0.7, -0.5, roofSlate, !preview);
    addBox(tracker, g, 1.3, 0.12, 0.95, -0.55, 0.24 + studioH + 0.35, -0.25, makeMat('#1d4ed8'), !preview);
  } else if (bp === 'flower_plaza') {
    const petalPink = makeMat('#ec4899', { roughness: 0.62 });
    const petalYellow = makeMat('#facc15', { roughness: 0.62 });
    const fountainWater = makeMat('#38bdf8', { roughness: 0.15, emissive: '#0ea5e9', emissiveIntensity: 0.25 });
    addBox(tracker, g, 3.4, 0.22, 3.4, 0, 0.11, 0, baseStone, !preview);
    addBox(tracker, g, 1.65, 0.48, 1.65, 0, 0.46, 0, whiteWall, !preview);
    addBox(tracker, g, 1.3, 0.16, 1.3, 0, 0.72, 0, fountainWater, false);
    addBox(tracker, g, 0.44, 0.7 + lv * 0.32, 0.44, 0, 0.9 + lv * 0.15, 0, whiteWall, !preview);
    if (lv >= 2) {
      addBox(tracker, g, 0.26, 0.26, 0.26, 0, 1.35 + lv * 0.32, 0, lanternGlow, false);
    }
    // Corner voxel flowerbeds
    for (const fx of [-1.2, 1.2]) {
      for (const fz of [-1.2, 1.2]) {
        addBox(tracker, g, 0.68, 0.34, 0.68, fx, 0.38, fz, leafDeep, !preview);
        addBox(tracker, g, 0.36, 0.22, 0.36, fx, 0.62, fz, fx * fz > 0 ? petalPink : petalYellow, !preview);
      }
    }
  } else if (bp === 'voxel_tree') {
    const trunkH = 1.2 + (lv - 1) * 0.35;
    addBox(tracker, g, 0.46, trunkH, 0.46, 0, trunkH * 0.5, 0, darkTimber, !preview);
    const canopyMat = lv === 3 ? makeMat('#f472b6', { roughness: 0.74 }) : leafGreen;
    addBox(tracker, g, 1.65 + lv * 0.18, 0.95, 1.65 + lv * 0.18, 0, trunkH + 0.35, 0, canopyMat, !preview);
    addBox(tracker, g, 1.15 + lv * 0.12, 0.75, 1.15 + lv * 0.12, 0, trunkH + 1.05, 0, lv === 3 ? makeMat('#fbcfe8') : leafDeep, !preview);
  } else if (bp === 'vintage_lamp') {
    const ironMat = makeMat('#1e293b', { roughness: 0.45 });
    addBox(tracker, g, 0.48, 0.32, 0.48, 0, 0.16, 0, baseStone, !preview);
    addBox(tracker, g, 0.18, 2.15 + lv * 0.35, 0.18, 0, 1.25 + lv * 0.15, 0, ironMat, !preview);
    addBox(tracker, g, 0.46, 0.46, 0.46, 0, 2.4 + lv * 0.35, 0, lanternGlow, false);
    addBox(tracker, g, 0.58, 0.16, 0.58, 0, 2.7 + lv * 0.35, 0, ironMat, !preview);
  } else {
    // park_bench
    addBox(tracker, g, 1.85, 0.14, 0.95, 0, 0.07, 0, baseStone, !preview);
    addBox(tracker, g, 1.55, 0.16, 0.56, 0, 0.46, 0.05, warmTimber, !preview);
    addBox(tracker, g, 1.55, 0.44, 0.14, 0, 0.76, -0.2, warmTimber, !preview);
    addBox(tracker, g, 0.16, 0.4, 0.5, -0.68, 0.28, 0.05, roofSlate, !preview);
    addBox(tracker, g, 0.16, 0.4, 0.5, 0.68, 0.28, 0.05, roofSlate, !preview);
  }

  if (!preview) {
    const hitR = bp === 'voxel_tree' || bp === 'vintage_lamp' || bp === 'park_bench' ? 1.3 : 2.3;
    const hitH = bp === 'townhouse_apt' ? 5.6 : 4.2;
    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(hitR, hitR, hitH, 10)),
      tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.y = hitH * 0.5;
    hitbox.userData.placedItemId = item.id;
    g.add(hitbox);
  }

  return g;
}

export interface CheckedInStudentRigHandle {
  studentId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  propBook: THREE.Mesh;
}

export function buildCheckedInStudentRig(
  tracker: IslandAssetTracker,
  profile: CheckedInStudentProfile,
  scale = 1
): CheckedInStudentRigHandle {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const shadowTex = createIslandContactShadowTexture(tracker);
  const shadowPlane = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(1.18, 1.18)),
    tracker.mat({ map: shadowTex, transparent: true, opacity: 0.44, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.025;
  root.add(shadowPlane);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.65 });
  const shirtMat = tracker.mat({ color: '#ffffff', roughness: 0.56 });
  const vestMat = tracker.mat({ color: profile.outfitColor || '#2563eb', roughness: 0.58 });
  const pantsMat = tracker.mat({ color: '#1e293b', roughness: 0.74 });
  const shoeMat = tracker.mat({ color: '#0f172a', roughness: 0.7 });
  const hairMat = tracker.mat({ color: profile.hairColor || '#1e293b', roughness: 0.78 });
  const packMat = tracker.mat({
    color: profile.status === 'late' ? '#d97706' : '#0ea5e9',
    roughness: 0.55,
  });
  const badgeMat = tracker.mat({
    color: profile.status === 'late' ? '#fbbf24' : '#34d399',
    emissive: profile.status === 'late' ? '#f59e0b' : '#10b981',
    emissiveIntensity: 0.5,
    roughness: 0.3,
  });

  const makeLeg = (lx: number) => {
    const leg = new THREE.Group();
    leg.position.set(lx, 0.5, 0);
    addCyl(tracker, leg, 0.085, 0.072, 0.38, 8, 0, -0.19, 0, pantsMat);
    addRoundedBox(tracker, leg, 0.15, 0.09, 0.22, 0.03, 0, -0.43, 0.03, shoeMat, 0.01);
    bodyGroup.add(leg);
    return leg;
  };
  const leftLeg = makeLeg(-0.105);
  const rightLeg = makeLeg(0.105);

  // School uniform vest + white shirt collar + backpack + check-in badge
  addRoundedBox(tracker, bodyGroup, 0.38, 0.54, 0.25, 0.06, 0, 0.78, 0, vestMat, 0.02);
  addCyl(tracker, bodyGroup, 0.12, 0.15, 0.09, 10, 0, 1.08, 0, shirtMat);
  addRoundedBox(tracker, bodyGroup, 0.28, 0.36, 0.14, 0.04, 0, 0.8, -0.17, packMat, 0.02);
  addBox(tracker, bodyGroup, 0.09, 0.09, 0.06, 0.11, 0.94, 0.13, badgeMat, false, false);

  const makeArm = (ax: number) => {
    const arm = new THREE.Group();
    arm.position.set(ax, 1.02, 0);
    addCyl(tracker, arm, 0.068, 0.058, 0.17, 8, 0, -0.08, 0, shirtMat);
    addCyl(tracker, arm, 0.052, 0.046, 0.22, 8, 0, -0.25, 0, skinMat);
    const hand = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.056, 7, 6)), skinMat);
    hand.position.y = -0.37;
    arm.add(hand);
    bodyGroup.add(arm);
    return arm;
  };
  const leftArm = makeArm(-0.26);
  const rightArm = makeArm(0.26);

  // Small handheld book shown during 'read' / 'study' animations
  const bookMat = tracker.mat({ color: '#fef08a', roughness: 0.55 });
  const propBook = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(0.24, 0.05, 0.18)), bookMat);
  propBook.position.set(0, -0.34, 0.12);
  propBook.rotation.x = 0.35;
  propBook.visible = false;
  rightArm.add(propBook);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.14, 0);
  bodyGroup.add(headGroup);

  const hash = profile.studentId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0);
  const hairStyles: Array<'short' | 'bob' | 'ponytail' | 'cap'> = ['short', 'bob', 'ponytail', 'cap'];
  buildSculptedCharacterHead(
    tracker,
    headGroup,
    0.24,
    0.245,
    skinMat,
    hairMat,
    hairStyles[hash % hairStyles.length]
  );

  return {
    studentId: profile.studentId,
    root,
    bodyGroup,
    headGroup,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    propBook,
  };
}

export function applyStudentLifeAnimation(
  rig: CheckedInStudentRigHandle,
  animation: StudentLifeAnimation,
  animPhase: number,
  dt: number
): void {
  const blend = Math.min(1, dt * 10);
  let targetBodyY = 0;
  let targetBodyPitch = 0;
  let targetHeadPitch = 0;
  let targetHeadYaw = 0;
  let targetLLeg = 0;
  let targetRLeg = 0;
  let targetLArmX = 0;
  let targetRArmX = 0;
  let targetLArmZ = 0;
  let targetRArmZ = 0;
  let showBook = false;

  if (animation === 'walk') {
    const s = Math.sin(animPhase);
    targetBodyY = Math.abs(Math.cos(animPhase)) * 0.04;
    targetLLeg = s * 0.58;
    targetRLeg = -s * 0.58;
    targetLArmX = -s * 0.48;
    targetRArmX = s * 0.48;
    targetHeadYaw = Math.sin(animPhase * 0.5) * 0.08;
  } else if (animation === 'read' || animation === 'study') {
    showBook = true;
    targetBodyY = Math.sin(animPhase * 0.8) * 0.015;
    targetHeadPitch = 0.24 + Math.sin(animPhase * 0.9) * 0.07;
    targetHeadYaw = Math.sin(animPhase * 0.45) * 0.14;
    targetLArmX = -0.78;
    targetRArmX = -0.88 + Math.sin(animPhase) * 0.08;
    targetLArmZ = -0.18;
    targetRArmZ = 0.18;
  } else if (animation === 'garden') {
    targetBodyY = -0.06 + Math.sin(animPhase * 1.4) * 0.04;
    targetBodyPitch = 0.22;
    targetHeadPitch = 0.18;
    targetLArmX = -0.65 + Math.sin(animPhase * 1.6) * 0.22;
    targetRArmX = -0.72 - Math.sin(animPhase * 1.6) * 0.22;
  } else if (animation === 'cheer') {
    targetBodyY = Math.abs(Math.sin(animPhase * 1.6)) * 0.14;
    targetHeadPitch = -0.12;
    targetLArmX = -2.35 + Math.sin(animPhase * 2.2) * 0.25;
    targetRArmX = -2.35 - Math.sin(animPhase * 2.2) * 0.25;
    targetLArmZ = 0.35;
    targetRArmZ = -0.35;
  } else {
    // exercise
    const jump = Math.abs(Math.sin(animPhase * 1.8));
    targetBodyY = jump * 0.12;
    targetLLeg = Math.sin(animPhase * 1.8) * 0.22;
    targetRLeg = -Math.sin(animPhase * 1.8) * 0.22;
    targetLArmX = -1.35;
    targetRArmX = -1.35;
    targetLArmZ = 0.65 * jump;
    targetRArmZ = -0.65 * jump;
  }

  rig.propBook.visible = showBook;
  rig.bodyGroup.position.y = THREE.MathUtils.lerp(rig.bodyGroup.position.y, targetBodyY, blend);
  rig.bodyGroup.rotation.x = THREE.MathUtils.lerp(rig.bodyGroup.rotation.x, targetBodyPitch, blend);
  rig.headGroup.rotation.x = THREE.MathUtils.lerp(rig.headGroup.rotation.x, targetHeadPitch, blend);
  rig.headGroup.rotation.y = THREE.MathUtils.lerp(rig.headGroup.rotation.y, targetHeadYaw, blend);
  rig.leftLeg.rotation.x = THREE.MathUtils.lerp(rig.leftLeg.rotation.x, targetLLeg, blend);
  rig.rightLeg.rotation.x = THREE.MathUtils.lerp(rig.rightLeg.rotation.x, targetRLeg, blend);
  rig.leftArm.rotation.x = THREE.MathUtils.lerp(rig.leftArm.rotation.x, targetLArmX, blend);
  rig.rightArm.rotation.x = THREE.MathUtils.lerp(rig.rightArm.rotation.x, targetRArmX, blend);
  rig.leftArm.rotation.z = THREE.MathUtils.lerp(rig.leftArm.rotation.z, targetLArmZ, blend);
  rig.rightArm.rotation.z = THREE.MathUtils.lerp(rig.rightArm.rotation.z, targetRArmZ, blend);
}


