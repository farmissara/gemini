import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';
import { createCity3DTextureBundle, type City3DTextureBundle } from './city3dTextures';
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
import {
  isTownWorldStyle,
  RESIDENTIAL_LOT_SLOTS,
  type AvatarWardrobeConfig,
  type ExteriorDecorId,
  type SchoolHonorBadgeTier,
  type TownResidentHouse,
  type TownSeasonTheme,
  type TownWorldStyle,
  type WardrobeFaceStyle,
  type WardrobeGender,
  type WardrobeHairStyle,
  type WardrobeOutfitStyle,
} from '../../../lib/dreamTownEngine';

export type IslandZoneId = 'home' | 'business' | 'civic' | 'arcade';

export type IslandLandmarkId =
  | Exclude<CityDistrictId, 'overview' | 'city_hall'>
  | 'arcade';

interface TownStylePalette {
  wall: string;
  timber: string;
  roof: string;
  accent: string;
  path: string;
  clothColors: string[];
  hair: string;
  residentialVariants: { wall: string; roof: string }[];
}

const TOWN_STYLE_PALETTES: Record<TownWorldStyle, TownStylePalette> = {
  japanese_village: {
    wall: '#f0e5cf',
    timber: '#62402d',
    roof: '#303b3c',
    accent: '#9f3550',
    path: '#a69a82',
    clothColors: ['#9f3550', '#315b67', '#b26b35', '#56416b', '#587246'],
    hair: '#2b211d',
    residentialVariants: [
      { wall: '#f0e5cf', roof: '#303b3c' },
      { wall: '#dbe4d1', roof: '#486257' },
      { wall: '#e8d2ba', roof: '#793f45' },
      { wall: '#e5e0d4', roof: '#485374' },
      { wall: '#e7d6bb', roof: '#8a4b36' },
      { wall: '#d2dee4', roof: '#3d5d78' },
      { wall: '#e6d9cd', roof: '#67504a' },
      { wall: '#d7e0cc', roof: '#536d4d' },
    ],
  },
  thai_village: {
    wall: '#d8bd8b',
    timber: '#67452d',
    roof: '#843f2d',
    accent: '#d9a441',
    path: '#ad9873',
    clothColors: ['#a64232', '#c18a32', '#316f65', '#854c76', '#426b9a'],
    hair: '#2a211d',
    residentialVariants: [
      { wall: '#d8bd8b', roof: '#843f2d' },
      { wall: '#d7dfc2', roof: '#3e6559' },
      { wall: '#ead1b8', roof: '#55416f' },
      { wall: '#c7d9d2', roof: '#a97435' },
      { wall: '#e2c7a2', roof: '#354e68' },
      { wall: '#d8d1b4', roof: '#684c34' },
      { wall: '#ead0bd', roof: '#6d3546' },
      { wall: '#d3e2d4', roof: '#465d45' },
    ],
  },
  cowboy_town: {
    wall: '#b98352',
    timber: '#68452f',
    roof: '#493b32',
    accent: '#c28a37',
    path: '#ad8759',
    clothColors: ['#9b4635', '#536c7c', '#765131', '#667b4c', '#8a6a9c'],
    hair: '#36261b',
    residentialVariants: [
      { wall: '#c7a77e', roof: '#493b32' },
      { wall: '#e4d6ba', roof: '#9a4938' },
      { wall: '#c3cdb3', roof: '#50616a' },
      { wall: '#c4d2d7', roof: '#68784f' },
      { wall: '#d9c4aa', roof: '#6a443e' },
      { wall: '#b8c2bb', roof: '#544360' },
      { wall: '#dfd0b1', roof: '#788054' },
      { wall: '#c7d8d8', roof: '#3f6371' },
    ],
  },
  chinese_village: {
    wall: '#e8d7b2',
    timber: '#8b302b',
    roof: '#29363c',
    accent: '#e0ad35',
    path: '#a79a83',
    clothColors: ['#a82d2a', '#263e75', '#27715d', '#75437d', '#c17a27'],
    hair: '#241c19',
    residentialVariants: [
      { wall: '#e8d7b2', roof: '#29363c' },
      { wall: '#f0d7cc', roof: '#9d332c' },
      { wall: '#d6e0d1', roof: '#315c75' },
      { wall: '#efe2c3', roof: '#4a6548' },
      { wall: '#d9e3eb', roof: '#43567d' },
      { wall: '#ead7bd', roof: '#a46b2d' },
      { wall: '#dfd3e5', roof: '#68416d' },
      { wall: '#d4e4d9', roof: '#34705d' },
    ],
  },
  medieval_town: {
    wall: '#b3ad98',
    timber: '#594537',
    roof: '#465265',
    accent: '#8c3434',
    path: '#858078',
    clothColors: ['#8c3434', '#405a78', '#647243', '#73558c', '#a76b35'],
    hair: '#30251f',
    residentialVariants: [
      { wall: '#b3ad98', roof: '#465265' },
      { wall: '#d8c8b3', roof: '#7e393c' },
      { wall: '#c8d0b5', roof: '#53664b' },
      { wall: '#b9c9d1', roof: '#7b663e' },
      { wall: '#d6c6b7', roof: '#3c4855' },
      { wall: '#c8d2dc', roof: '#394f70' },
      { wall: '#d8c6df', roof: '#60456b' },
      { wall: '#d5dcc8', roof: '#405b45' },
    ],
  },
  fantasy_realm: {
    wall: '#d8c8ed',
    timber: '#563777',
    roof: '#34274b',
    accent: '#42c5b5',
    path: '#9a91b5',
    clothColors: ['#7746a1', '#326c8d', '#9d4c76', '#53865c', '#ad7837'],
    hair: '#342648',
    residentialVariants: [
      { wall: '#d8c8ed', roof: '#34274b' },
      { wall: '#c6dced', roof: '#35677e' },
      { wall: '#d0e5d7', roof: '#3d796f' },
      { wall: '#f0d1df', roof: '#764278' },
      { wall: '#efe0b7', roof: '#8b6636' },
      { wall: '#d4e5c4', roof: '#527044' },
      { wall: '#d5d1ef', roof: '#48457c' },
      { wall: '#f0d0cb', roof: '#8b3f58' },
    ],
  },
  futuristic_city: {
    wall: '#9cb7c9',
    timber: '#334d62',
    roof: '#1c2c3d',
    accent: '#29d6e8',
    path: '#607c92',
    clothColors: ['#1f8798', '#3853a0', '#8f397b', '#487a58', '#b66c36'],
    hair: '#202e3a',
    residentialVariants: [
      { wall: '#9cb7c9', roof: '#1c2c3d' },
      { wall: '#b5e0e5', roof: '#176d7a' },
      { wall: '#d7c9e8', roof: '#713d83' },
      { wall: '#c6d6e3', roof: '#374d83' },
      { wall: '#c5e1d3', roof: '#286952' },
      { wall: '#e4d2e7', roof: '#873d7f' },
      { wall: '#c5d5ef', roof: '#425bb1' },
      { wall: '#d5e0e3', roof: '#38505d' },
    ],
  },
  pirate_village: {
    wall: '#b58b5e',
    timber: '#4a3124',
    roof: '#34312c',
    accent: '#bd522d',
    path: '#b29a72',
    clothColors: ['#9c382f', '#334b63', '#896337', '#516345', '#59426e'],
    hair: '#2d211b',
    residentialVariants: [
      { wall: '#b58b5e', roof: '#34312c' },
      { wall: '#d4c4a5', roof: '#9a4632' },
      { wall: '#b8c8c2', roof: '#315c5c' },
      { wall: '#d7d0bd', roof: '#54465c' },
      { wall: '#c6d6df', roof: '#3a506b' },
      { wall: '#e1cba8', roof: '#98672e' },
      { wall: '#c7d8c5', roof: '#496b45' },
      { wall: '#e0cbd5', roof: '#773b4d' },
    ],
  },
};

function getTownStylePalette(theme: TownSeasonTheme): TownStylePalette | null {
  return isTownWorldStyle(theme) ? TOWN_STYLE_PALETTES[theme] : null;
}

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
    nameTh: 'สวน & ฟาร์มชุมชน 3D',
    shortNameTh: 'สวน & ฟาร์ม',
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
    nameTh: 'บ้านของเรา',
    shortNameTh: 'บ้านของเรา',
    subtitleTh: 'เข้าห้องแต่งบ้าน 3D สวนหลังบ้าน รถ EV & สัตว์เลี้ยง',
    accentHex: '#f59e0b',
    x: -25,
    z: 9,
    enterX: -19,
    enterZ: 6,
    triggerRadius: 7.5,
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
    subtitleTh: 'สมัครงานอาชีพ 16 สายงาน & รับรายได้ประจำวัน',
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
    id: 'school',
    zone: 'civic',
    nameTh: 'โรงเรียน & อาคารเรียน 3D',
    shortNameTh: 'โรงเรียน',
    subtitleTh: 'เข้าเรียนพัฒนาทักษะ ติวสอบ เปิดคลังข้อสอบ & ภารกิจอาชีพ',
    accentHex: '#0ea5e9',
    x: 12,
    z: -23,
    enterX: 8,
    enterZ: -17,
    triggerRadius: 7.4,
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
    62.0 +
    2.2 * Math.cos(theta * 3 + 0.4) +
    1.4 * Math.sin(theta * 5 - 0.8)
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

  // Winding Town Canal River across south bank (extended across wider island)
  const cz = canalCenterZAtX(x);
  const canalDist = Math.abs(z - cz);
  if (canalDist < 3.4 && Math.abs(x) < 96) {
    const t = THREE.MathUtils.clamp((3.4 - canalDist) / 2.2, 0, 1);
    return THREE.MathUtils.lerp(0.12, -1.25, t * t * (3 - 2 * t));
  }

  const r = Math.hypot(x, z);
  const onNSRoad = Math.abs(x) < 3.1 && z > -52 && z < 48;
  const onEWRoad = Math.abs(z) < 3.1 && Math.abs(x) < 54;
  const onRingRoad = Math.abs(r - 17.5) < 2.6 && z < 20.5;
  const onOuterRingRoad = Math.abs(r - 39.5) < 2.3 && canalDist > 3.6;
  const inPlaza = r < 8.5;

  if (onNSRoad || onEWRoad || onRingRoad || onOuterRingRoad || inPlaza) {
    return 0.1;
  }

  for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
    const lm = ISLAND_LANDMARKS[i];
    if (Math.hypot(x - lm.x, z - lm.z) < 6.4) {
      return 0.14;
    }
  }

  // Smooth rolling scenic valley hillside rising gracefully around the expanded town perimeter
  const valleyRim = THREE.MathUtils.clamp((r - 58) / 34, 0, 1);
  const smoothRim = valleyRim * valleyRim * (3 - 2 * valleyRim);
  const ridgeWave = 1.0 + 0.28 * Math.sin(Math.atan2(z, x) * 5 + r * 0.08);
  const meadow =
    0.18 +
    0.18 * Math.sin(x * 0.11) * Math.cos(z * 0.11) +
    smoothRim * 9.2 * ridgeWave;

  return Math.max(0.1, meadow);
}

export function clampToIsland(x: number, z: number): { x: number; z: number } {
  return {
    x: THREE.MathUtils.clamp(x, -56, 56),
    z: THREE.MathUtils.clamp(z, -54, 56),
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
  vehicleWheels: THREE.Object3D[];
  isRiding: boolean;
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
  roadNetworkGroup: THREE.Group;
  streetLampGroup: THREE.Group;
  landmarkGroups: Record<IslandLandmarkId, THREE.Group>;
  landmarkHitboxes: THREE.Mesh[];
  oceanMesh: THREE.Mesh;
  waterObj: Water | null;
  shoreFoamMesh: THREE.Mesh;
  skyDomeMat: THREE.ShaderMaterial;
  waterNormalTex: THREE.CanvasTexture;
  arcadeHoloRing: THREE.Mesh;
  arcadeBeaconCone: THREE.Mesh;
  schoolFlagGroup: THREE.Group;
  fountainHandles: FountainHandles;
  sailboats: SailboatHandle[];
  steamPuffs: THREE.Mesh[];
  evBus: THREE.Group;
  lampMaterials: THREE.MeshStandardMaterial[];
  windowMaterials: THREE.MeshStandardMaterial[];
  rainPoints: THREE.Points;
  starPoints: THREE.Points;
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
 * Generates an organic multi-lobed rock / foliage boulder geometry with deterministic perturbation.
 */
function createOrganicCrownGeometry(radius = 1, detail = 1, seed = 42): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n =
      1 +
      0.11 * Math.sin(vx * 3.1 + seed) * Math.cos(vz * 2.9 - seed) +
      0.07 * Math.cos(vy * 3.7 + seed * 0.5);
    pos.setXYZ(i, vx * n, vy * (0.88 + (n - 1) * 0.6), vz * n);
  }
  geo.computeVertexNormals();
  return geo;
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
  options?: { isSoftwareGl?: boolean; maxAniso?: number }
): BuiltIslandWorld {
  const isSoftwareGl = Boolean(options?.isSoftwareGl);
  const maxAniso = options?.maxAniso ?? (isSoftwareGl ? 1 : 8);
  const tracker = new IslandAssetTracker();
  const texBundle: City3DTextureBundle = createCity3DTextureBundle(maxAniso);
  const worldGroup = new THREE.Group();
  const landmarkGroups = {} as Record<IslandLandmarkId, THREE.Group>;
  const landmarkHitboxes: THREE.Mesh[] = [];
  const lampMaterials: THREE.MeshStandardMaterial[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const sailboats: SailboatHandle[] = [];
  const steamPuffs: THREE.Mesh[] = [];

  // 1. LUSH TEXTURED HILLSIDE VALLEY TERRAIN & WINDING CANAL RIVERBED
  const terrainSegs = isSoftwareGl ? 104 : 168;
  const terrainGeo = tracker.trackGeo(new THREE.PlaneGeometry(256, 256, terrainSegs, terrainSegs));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color('#74b72e');
  const cLush = new THREE.Color('#4f8b22');
  const cHill = new THREE.Color('#3b6d1f');
  const cBank = new THREE.Color('#cbb692');
  const cPlaza = new THREE.Color('#dce3ec');
  const cRiverbed = new THREE.Color('#0c5c75');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const r = Math.hypot(x, z);
    const canalDist = Math.abs(z - canalCenterZAtX(x));

    if (y < -0.14) {
      tmpColor.copy(cRiverbed);
    } else if (canalDist < 4.5 && Math.abs(x) < 102) {
      tmpColor.copy(cBank);
    } else if (r < 8.8) {
      tmpColor.copy(cPlaza);
    } else if (r > 58) {
      const hillLerp = THREE.MathUtils.clamp((r - 58) / 36, 0, 1);
      tmpColor.copy(cLush).lerp(cHill, hillLerp);
    } else {
      const n = 0.5 + 0.5 * Math.sin(x * 0.2 + z * 0.08) * Math.cos(z * 0.2 - x * 0.06);
      tmpColor.copy(cGrass).lerp(cLush, n * 0.68);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    tracker.mat({
      map: texBundle.meadowGrass,
      bumpMap: texBundle.meadowBump,
      bumpScale: 0.09,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // Distant atmospheric mountain silhouettes around the expanded valley horizon
  const mountainMat = tracker.mat({
    color: '#3f6236',
    roughness: 0.95,
    metalness: 0.01,
  });
  const mountainCount = 28;
  const mountainInst = new THREE.InstancedMesh(
    tracker.trackGeo(createOrganicCrownGeometry(1, 1, 91)),
    mountainMat,
    mountainCount
  );
  const mDummy = new THREE.Object3D();
  const mCol = new THREE.Color();
  for (let i = 0; i < mountainCount; i++) {
    const ang = (i / mountainCount) * Math.PI * 2;
    const dist = 108 + (i % 3) * 14;
    const mh = 14 + (i % 4) * 5.8;
    const mw = 22 + (i % 5) * 5.0;
    mDummy.position.set(Math.cos(ang) * dist, mh * 0.35 + 2.8, Math.sin(ang) * dist);
    mDummy.rotation.set(0, ang + i * 0.4, 0);
    mDummy.scale.set(mw, mh, mw * 0.85);
    mDummy.updateMatrix();
    mountainInst.setMatrixAt(i, mDummy.matrix);
    mCol.set('#3f6b3a').lerp(new THREE.Color('#52796f'), (i % 3) * 0.25);
    mountainInst.setColorAt(i, mCol);
  }
  if (mountainInst.instanceColor) mountainInst.instanceColor.needsUpdate = true;
  mountainInst.receiveShadow = true;
  mountainInst.computeBoundingSphere();
  worldGroup.add(mountainInst);

  // 1B. RESPONSIVE ATMOSPHERIC SKY DOME SHADER (Fallback & Horizon Haze)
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
  const skyDome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(240, 24, 16)), skyDomeMat);
  worldGroup.add(skyDome);

  // Nighttime Twinkling Starfield (visible during Evening/Night)
  const starCount = 300;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const sr = 195 + Math.random() * 18;
    starPos[i * 3] = sr * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = sr * Math.cos(phi) + 12;
    starPos[i * 3 + 2] = sr * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = tracker.trackGeo(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starPoints = new THREE.Points(
    starGeo,
    tracker.trackMat(
      new THREE.PointsMaterial({
        color: '#f8fafc',
        size: 0.85,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        fog: false,
      })
    )
  );
  worldGroup.add(starPoints);

  // 2. REALISTIC REFLECTIVE TOWN CANAL WATER & SCULPTED STONE EMBANKMENT
  const waterNormalTex = texBundle.waterNormal;
  const oceanGeo = tracker.trackGeo(new THREE.PlaneGeometry(224, 14, 48, 8));
  oceanGeo.rotateX(-Math.PI / 2);

  let waterObj: Water | null = null;
  const oceanMat = tracker.mat({
    color: '#0ea5e9',
    normalMap: waterNormalTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughness: 0.12,
    metalness: 0.28,
    transparent: true,
    opacity: 0.9,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -0.34, 24.5);
  oceanMesh.receiveShadow = true;

  if (!isSoftwareGl) {
    try {
      waterObj = new Water(oceanGeo, {
        textureWidth: 512,
        textureHeight: 512,
        waterNormals: waterNormalTex,
        sunDirection: new THREE.Vector3(0.5, 0.72, 0.45).normalize(),
        sunColor: 0xfff7ed,
        waterColor: 0x0369a1,
        distortionScale: 1.65,
        fog: true,
      });
      waterObj.rotation.x = -Math.PI / 2;
      // Note: oceanGeo is already rotated -PI/2 around X, so Water mesh uses identity rotation!
      waterObj.rotation.x = 0;
      waterObj.position.set(0, -0.3, 24.5);
      worldGroup.add(waterObj);
    } catch {
      waterObj = null;
      worldGroup.add(oceanMesh);
    }
  } else {
    worldGroup.add(oceanMesh);
  }

  const shoreFoamMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(212, 7.2, 32, 2)),
    tracker.mat({
      color: '#e0f2fe',
      roughness: 0.55,
      transparent: true,
      opacity: waterObj ? 0.14 : 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  shoreFoamMesh.rotation.x = -Math.PI / 2;
  shoreFoamMesh.position.set(0, -0.24, 24.5);
  worldGroup.add(shoreFoamMesh);

  // Sculpted river rocks, reeds & lily pads along extended canal bank
  const rockMat = tracker.mat({
    color: '#78716c',
    bumpMap: texBundle.cobbleBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });
  const rockCount = 52;
  const rockInst = new THREE.InstancedMesh(
    tracker.trackGeo(createOrganicCrownGeometry(0.62, 1, 77)),
    rockMat,
    rockCount
  );
  const rockDummy = new THREE.Object3D();
  const rockColor = new THREE.Color();
  for (let i = 0; i < rockCount; i++) {
    const rx = -55 + i * 2.15;
    if (Math.abs(rx) < 5.0) continue;
    const side = i % 2 === 0 ? -3.6 : 3.6;
    const rz = canalCenterZAtX(rx) + side;
    rockDummy.position.set(rx, groundHeightAt(rx, rz) + 0.08, rz);
    rockDummy.rotation.set((i % 3) * 0.2, i * 0.65, 0);
    rockDummy.scale.set(0.9 + (i % 3) * 0.35, 0.52 + (i % 2) * 0.28, 0.9 + (i % 4) * 0.25);
    rockDummy.updateMatrix();
    rockInst.setMatrixAt(i, rockDummy.matrix);
    rockColor.set('#78716c').offsetHSL(0, 0, ((i % 5) - 2) * 0.04);
    rockInst.setColorAt(i, rockColor);
  }
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockInst.computeBoundingSphere();
  worldGroup.add(rockInst);

  // Floating water lilies along canal banks
  const lilyCount = 28;
  const lilyInst = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 12)),
    tracker.mat({ color: '#15803d', roughness: 0.65 }),
    lilyCount
  );
  for (let i = 0; i < lilyCount; i++) {
    const lx = -50 + i * 3.7;
    if (Math.abs(lx) < 5.5) continue;
    const lz = canalCenterZAtX(lx) + (i % 2 === 0 ? -2.35 : 2.35);
    rockDummy.position.set(lx, -0.25, lz);
    rockDummy.rotation.set(0, i * 1.1, 0);
    rockDummy.scale.setScalar(0.8 + (i % 3) * 0.28);
    rockDummy.updateMatrix();
    lilyInst.setMatrixAt(i, rockDummy.matrix);
  }
  lilyInst.computeBoundingSphere();
  worldGroup.add(lilyInst);

  // 3. TEXTURED BOULEVARDS, COBBLESTONE PLAZA, CROSSWALKS & ARCHED STONE BRIDGE
  const roadMat = tracker.mat({
    map: texBundle.asphaltRoad,
    roughness: 0.82,
    metalness: 0.04,
  });
  const cobblePlankMat = tracker.mat({
    map: texBundle.cobblePlaza,
    bumpMap: texBundle.cobbleBump,
    bumpScale: 0.04,
    roughness: 0.82,
    metalness: 0.05,
  });
  const plazaCobbleMat = tracker.mat({
    map: texBundle.cobblePlaza,
    bumpMap: texBundle.cobbleBump,
    bumpScale: 0.045,
    color: '#f1f5f9',
    roughness: 0.78,
    metalness: 0.04,
  });
  const curbStoneMat = tracker.mat({
    color: '#94a3b8',
    bumpMap: texBundle.stuccoBump,
    bumpScale: 0.025,
    roughness: 0.84,
  });

  const roadNetworkGroup = new THREE.Group();
  roadNetworkGroup.name = 'town-road-network';
  worldGroup.add(roadNetworkGroup);

  // Central cobblestone plaza floor
  const centralPlazaDisc = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(9.2, 9.5, 0.16, 48)),
    plazaCobbleMat
  );
  centralPlazaDisc.position.set(0, 0.08, 0);
  centralPlazaDisc.receiveShadow = true;
  roadNetworkGroup.add(centralPlazaDisc);

  const nsRoadNorth = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.5, 0.08, 70)), roadMat);
  nsRoadNorth.position.set(0, 0.11, -15.5);
  nsRoadNorth.receiveShadow = true;
  roadNetworkGroup.add(nsRoadNorth);

  const nsRoadSouth = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.5, 0.08, 22)), roadMat);
  nsRoadSouth.position.set(0, 0.11, 38.5);
  nsRoadSouth.receiveShadow = true;
  roadNetworkGroup.add(nsRoadSouth);

  const ewRoad = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.5, 0.08, 108)), roadMat);
  ewRoad.position.set(0, 0.105, 0);
  ewRoad.rotation.y = Math.PI / 2;
  ewRoad.receiveShadow = true;
  roadNetworkGroup.add(ewRoad);

  // Textured circular boulevard loop + stone curbs
  const loopRoad = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(15.3, 19.7, 64)),
    tracker.mat({
      map: texBundle.cobblePlaza,
      bumpMap: texBundle.cobbleBump,
      bumpScale: 0.03,
      color: '#cbd5e1',
      roughness: 0.82,
      side: THREE.DoubleSide,
    })
  );
  loopRoad.rotation.x = -Math.PI / 2;
  loopRoad.position.y = 0.125;
  loopRoad.receiveShadow = true;
  roadNetworkGroup.add(loopRoad);

  for (const curbR of [15.25, 19.75]) {
    const curb = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(curbR, 0.12, 8, 64)),
      curbStoneMat
    );
    curb.rotation.x = Math.PI / 2;
    curb.position.y = 0.14;
    curb.receiveShadow = true;
    roadNetworkGroup.add(curb);
  }

  // Outer Scenic Cobblestone Promenade Ring (r = 39.5, skipping canal crossings cleanly)
  const outerPaverSegs = 84;
  const outerPaverInst = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.BoxGeometry(3.2, 0.1, 3.6)),
    plazaCobbleMat,
    outerPaverSegs
  );
  const paverDummy = new THREE.Object3D();
  for (let i = 0; i < outerPaverSegs; i++) {
    const ang = (i / outerPaverSegs) * Math.PI * 2;
    const px = Math.cos(ang) * 39.5;
    const pz = Math.sin(ang) * 39.5;
    if (Math.abs(pz - canalCenterZAtX(px)) < 4.5) {
      paverDummy.scale.setScalar(0.001);
    } else {
      paverDummy.position.set(px, groundHeightAt(px, pz) + 0.05, pz);
      paverDummy.rotation.set(0, -ang, 0);
      paverDummy.scale.set(1, 1, 1);
    }
    paverDummy.updateMatrix();
    outerPaverInst.setMatrixAt(i, paverDummy.matrix);
  }
  outerPaverInst.receiveShadow = true;
  outerPaverInst.computeBoundingSphere();
  roadNetworkGroup.add(outerPaverInst);

  // Pedestrian crosswalk stripes around Central Plaza & Canal Bridge
  const crosswalkMat = tracker.mat({ color: '#f8fafc', roughness: 0.72 });
  for (const cwZ of [-10.2, 10.2, 18.6]) {
    for (let sx = -1.35; sx <= 1.35; sx += 0.54) {
      addBox(tracker, roadNetworkGroup, 0.28, 0.02, 1.35, sx, 0.155, cwZ, crosswalkMat, false, true);
    }
  }
  for (const cwX of [-10.2, 10.2]) {
    for (let sz = -1.35; sz <= 1.35; sz += 0.54) {
      addBox(tracker, roadNetworkGroup, 1.35, 0.02, 0.28, cwX, 0.155, sz, crosswalkMat, false, true);
    }
  }

  // Sculpted Arched Stone Canal Bridge with Balustrades & Timber Waterfront Pier
  const woodMat = tracker.mat({
    map: texBundle.woodPlank,
    bumpMap: texBundle.woodBump,
    bumpScale: 0.03,
    roughness: 0.76,
  });
  const terracottaMat = tracker.mat({
    map: texBundle.terracottaRoof,
    bumpMap: texBundle.terracottaBump,
    bumpScale: 0.055,
    roughness: 0.62,
  });
  const brickMat = tracker.mat({
    map: texBundle.brickWall,
    bumpMap: texBundle.brickBump,
    bumpScale: 0.045,
    roughness: 0.74,
  });

  const bridgeArch = addRoundedBox(
    tracker,
    worldGroup,
    6.4,
    0.5,
    12.8,
    0.35,
    0,
    0.42,
    24.5,
    cobblePlankMat,
    0.04,
    false,
    true
  );
  bridgeArch.castShadow = true;
  // Side stone parapet balustrades on bridge
  for (const bx of [-2.95, 2.95]) {
    addRoundedBox(tracker, worldGroup, 0.34, 0.62, 12.2, 0.06, bx, 0.92, 24.5, curbStoneMat, 0.03);
  }
  addRoundedBox(tracker, worldGroup, 6.4, 0.26, 9.6, 0.25, 0, 0.16, 33.4, woodMat, 0.04, false, true);

  const pierPostMat = tracker.mat({ color: '#475569', roughness: 0.52, metalness: 0.35 });
  const pierLampMat = tracker.mat({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.5,
    roughness: 0.24,
  });
  lampMaterials.push(pierLampMat);
  for (let pz = 20.4; pz <= 37.2; pz += 4.2) {
    for (const sx of [-2.85, 2.85]) {
      const py = groundHeightAt(sx, pz);
      addCyl(tracker, worldGroup, 0.09, 0.14, 1.45, 10, sx, py + 0.72, pz, pierPostMat);
      const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)), pierLampMat);
      orb.position.set(sx, py + 1.62, pz);
      worldGroup.add(orb);
      addCone(tracker, worldGroup, 0.3, 0.2, 10, sx, py + 1.84, pz, pierPostMat);
    }
  }

  // Shared Architectural PBR Materials
  const whiteStucco = tracker.mat({
    color: '#f8fafc',
    map: texBundle.stuccoAlbedo,
    bumpMap: texBundle.stuccoBump,
    bumpScale: 0.028,
    roughness: 0.66,
  });
  const creamWall = tracker.mat({
    color: '#fef3c7',
    map: texBundle.stuccoAlbedo,
    bumpMap: texBundle.stuccoBump,
    bumpScale: 0.025,
    roughness: 0.7,
  });
  const warmWood = tracker.mat({
    color: '#a36234',
    map: texBundle.woodPlank,
    bumpMap: texBundle.woodBump,
    bumpScale: 0.03,
    roughness: 0.72,
  });
  const darkRoof = tracker.mat({ color: '#1e293b', roughness: 0.48, metalness: 0.2 });
  const goldMat = tracker.mat({ color: '#f59e0b', roughness: 0.2, metalness: 0.82 });
  const marbleMat = tracker.mat({
    color: '#e2e8f0',
    bumpMap: texBundle.stuccoBump,
    bumpScale: 0.015,
    roughness: 0.34,
    metalness: 0.08,
  });
  const copperMat = tracker.mat({ color: '#0d9488', roughness: 0.3, metalness: 0.54 });

  const glassMat: THREE.Material = isSoftwareGl
    ? tracker.mat({ color: '#38bdf8', roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.78 })
    : tracker.phys({
        color: '#bae6fd',
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.72,
      });

  const stonePadMat = tracker.mat({
    color: '#cbd5e1',
    map: texBundle.cobblePlaza,
    bumpMap: texBundle.cobbleBump,
    bumpScale: 0.035,
    roughness: 0.8,
  });
  const skyScraperGlass = tracker.mat({
    map: texBundle.windowFacade,
    emissiveMap: texBundle.windowEmissive,
    emissive: new THREE.Color('#fde68a'),
    emissiveIntensity: 0.25,
    roughness: 0.14,
    metalness: 0.62,
  });
  windowMaterials.push(skyScraperGlass);

  // Helper to attach landmark root + invisible raycast hitbox + cobblestone terrace plinth + soft contact shadow
  const registerLandmark = (id: IslandLandmarkId, accentHex: string, padRadius = 5.4): THREE.Group => {
    const lm = LANDMARK_MAP[id];
    const g = new THREE.Group();
    g.position.set(lm.x, groundHeightAt(lm.x, lm.z), lm.z);
    g.userData.landmarkId = id;

    // Grounded radial contact shadow beneath building terrace
    const contactPlane = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(padRadius * 2.55, padRadius * 2.55)),
      tracker.mat({
        map: texBundle.contactShadow,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    contactPlane.rotation.x = -Math.PI / 2;
    contactPlane.position.y = 0.025;
    g.add(contactPlane);

    // Smooth chamfered cobblestone terrace plinth
    addLathe(
      tracker,
      g,
      [
        [padRadius + 0.4, 0],
        [padRadius + 0.3, 0.15],
        [padRadius, 0.24],
        [0, 0.24],
      ],
      36,
      0,
      0,
      0,
      stonePadMat,
      false
    );

    const trim = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(padRadius - 0.14, padRadius + 0.05, 44)),
      tracker.mat({ color: accentHex, roughness: 0.36, side: THREE.DoubleSide })
    );
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = 0.25;
    g.add(trim);

    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(padRadius, padRadius, 9.8, 16)),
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
    const g = registerLandmark('community', '#10b981', 7.3);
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
      36,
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
      32,
      0,
      0.62,
      0,
      tracker.mat({
        color: '#38bdf8',
        normalMap: waterNormalTex,
        normalScale: new THREE.Vector2(0.35, 0.35),
        roughness: 0.08,
        metalness: 0.3,
      })
    );

    const globe = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.58, 22, 18)), goldMat);
    globe.position.set(0, 3.55, 0);
    globe.castShadow = true;
    g.add(globe);
    const armRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.88, 0.06, 12, 32)), goldMat);
    armRing.position.set(0, 3.55, 0);
    armRing.rotation.set(0.55, 0.3, 0);
    g.add(armRing);

    const droplets: THREE.Mesh[] = [];
    const dropMat = tracker.mat({
      color: '#bae6fd',
      roughness: 0.08,
      emissive: '#38bdf8',
      emissiveIntensity: 0.4,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const drop = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.16, 10, 10)), dropMat);
      drop.position.set(Math.cos(a) * 1.45, 2.25, Math.sin(a) * 1.45);
      g.add(drop);
      droplets.push(drop);
    }
    fountainHandles = { waterRing: poolWater, droplets, globe };

    // Park benches & planters around plaza perimeter
    for (const angle of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25]) {
      const bx = Math.cos(angle) * 5.25;
      const bz = Math.sin(angle) * 5.25;
      const bench = addRoundedBox(tracker, g, 1.85, 0.34, 0.65, 0.12, bx, 0.4, bz, warmWood, 0.04);
      bench.rotation.y = -angle + Math.PI / 2;
    }
    // P2P Community Gazebo with tiled canopy roof
    addCyl(tracker, g, 1.6, 1.7, 0.36, 18, -4.6, 0.4, -3.5, stonePadMat);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      addCyl(tracker, g, 0.1, 0.13, 1.95, 10, -4.6 + Math.cos(a) * 1.15, 1.4, -3.5 + Math.sin(a) * 1.15, warmWood);
    }
    addLathe(
      tracker,
      g,
      [
        [1.92, 2.3],
        [1.25, 2.9],
        [0.18, 3.6],
        [0, 3.72],
      ],
      18,
      -4.6,
      0,
      -3.5,
      terracottaMat
    );
  }

  // --- LANDMARK 2: GARDENS & 3D FARM GREENHOUSE + SILO ---
  {
    const g = registerLandmark('gardens', '#16a34a', 5.8);
    const redBarn = tracker.mat({
      color: '#dc2626',
      map: texBundle.woodPlank,
      bumpMap: texBundle.woodBump,
      bumpScale: 0.03,
      roughness: 0.68,
    });
    const barnRoofMat = terracottaMat;
    const leafMat = tracker.mat({
      color: '#22c55e',
      map: texBundle.foliageLeaf,
      bumpMap: texBundle.foliageBump,
      bumpScale: 0.03,
      roughness: 0.72,
    });
    const sunflowerMat = tracker.mat({ color: '#facc15', roughness: 0.5 });

    addRoundedBox(tracker, g, 3.65, 2.35, 3.35, 0.2, -1.6, 1.38, -1.2, redBarn, 0.06);
    addGablePrism(tracker, g, 4.25, 1.5, 3.75, -1.6, 2.48, -1.2, barnRoofMat, 0.06);
    addRoundedBox(tracker, g, 1.15, 1.6, 0.18, 0.15, -1.6, 1.02, 0.5, creamWall, 0.03);
    addRoundedBox(tracker, g, 0.95, 0.14, 0.22, 0.04, -1.6, 1.85, 0.5, warmWood, 0.02);

    // Grain silo with copper dome
    addCyl(tracker, g, 0.7, 0.74, 2.85, 20, -3.65, 1.62, -2.0, brickMat);
    addLathe(
      tracker,
      g,
      [
        [0.78, 3.0],
        [0.68, 3.48],
        [0.36, 3.74],
        [0, 3.85],
      ],
      20,
      -3.65,
      0,
      -2.0,
      copperMat
    );

    // Glass Greenhouse with structural dark-iron rib arches
    addRoundedBox(tracker, g, 3.25, 0.55, 2.95, 0.16, 2.25, 0.48, -1.1, brickMat, 0.04);
    const vaultGeo = new THREE.CylinderGeometry(1.38, 1.38, 2.75, 20, 1, false, 0, Math.PI);
    vaultGeo.rotateZ(Math.PI / 2);
    vaultGeo.rotateY(Math.PI / 2);
    const greenhouseDome = new THREE.Mesh(tracker.trackGeo(vaultGeo), glassMat);
    greenhouseDome.position.set(2.25, 0.75, -1.1);
    greenhouseDome.castShadow = true;
    g.add(greenhouseDome);
    for (const rz of [-2.2, -1.1, 0.0]) {
      const rib = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(1.4, 0.055, 8, 20, Math.PI)),
        darkRoof
      );
      rib.position.set(2.25, 0.75, rz);
      g.add(rib);
    }

    // Sculpted raised timber beds with lush foliage & blooms
    const soilMat = tracker.mat({ color: '#5c3a21', bumpMap: texBundle.stuccoBump, bumpScale: 0.04, roughness: 0.94 });
    for (let i = 0; i < 3; i++) {
      const bx = -2.3 + i * 2.25;
      addRoundedBox(tracker, g, 1.75, 0.34, 1.55, 0.18, bx, 0.36, 2.4, warmWood, 0.04);
      addRoundedBox(tracker, g, 1.48, 0.12, 1.28, 0.1, bx, 0.54, 2.4, soilMat, 0.02);
      for (const ox of [-0.36, 0.36]) {
        const bush = new THREE.Mesh(tracker.trackGeo(createOrganicCrownGeometry(0.34, 1, i * 7 + 1)), leafMat);
        bush.position.set(bx + ox, 0.78, 2.4);
        bush.scale.set(1, 0.8, 1);
        bush.castShadow = true;
        g.add(bush);
        if (i === 1) {
          const bloom = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), sunflowerMat);
          bloom.position.set(bx + ox, 1.08, 2.4);
          g.add(bloom);
        }
      }
    }
  }

  // --- LANDMARK 3: CENTRAL MARKET PAVILION ---
  {
    const g = registerLandmark('market', '#eab308', 5.4);
    const awningRed = tracker.mat({ color: '#ef4444', roughness: 0.58 });
    const awningAmber = tracker.mat({
      color: '#f59e0b',
      map: texBundle.terracottaRoof,
      bumpMap: texBundle.terracottaBump,
      bumpScale: 0.045,
      roughness: 0.56,
    });
    const awningGreen = tracker.mat({ color: '#10b981', roughness: 0.58 });

    for (const px of [-2.25, 2.25]) {
      for (const pz of [-1.55, 1.55]) {
        addCyl(tracker, g, 0.14, 0.18, 2.75, 12, px, 1.55, pz, warmWood);
      }
    }
    addRoundedBox(tracker, g, 5.4, 0.24, 3.9, 0.22, 0, 2.95, 0, creamWall, 0.05);
    addGablePrism(tracker, g, 5.45, 1.4, 3.95, 0, 3.05, 0, awningAmber, 0.08);

    const stallSpecs = [
      { sx: -1.55, mat: awningRed },
      { sx: 1.55, mat: awningGreen },
    ];
    stallSpecs.forEach(({ sx, mat }) => {
      addRoundedBox(tracker, g, 1.85, 0.88, 1.15, 0.18, sx, 0.65, 0.55, warmWood, 0.04);
      const canopy = addRoundedBox(tracker, g, 2.0, 0.22, 1.35, 0.15, sx, 2.05, 0.65, mat, 0.04);
      canopy.rotation.x = 0.24;
      // Display fruit baskets on counter
      addCyl(tracker, g, 0.22, 0.16, 0.22, 10, sx - 0.35, 1.2, 0.65, terracottaMat);
      addCyl(tracker, g, 0.22, 0.16, 0.22, 10, sx + 0.35, 1.2, 0.65, awningGreen);
    });

    const lanternMat = tracker.mat({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.55,
      roughness: 0.26,
    });
    lampMaterials.push(lanternMat);
    const lantern = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.45, 14, 12)), lanternMat);
    lantern.position.set(0, 4.8, 0);
    g.add(lantern);
  }

  // --- LANDMARK 4: SHOPS & ARTISAN CAFE ---
  {
    const g = registerLandmark('shops', '#f97316', 5.2);
    const terracotta = terracottaMat;
    const coffeeMat = tracker.mat({ color: '#78350f', roughness: 0.3 });

    addRoundedBox(tracker, g, 4.5, 3.05, 3.7, 0.38, 0, 1.72, -0.45, creamWall, 0.08);
    addRoundedBox(tracker, g, 4.95, 0.42, 4.15, 0.42, 0, 3.35, -0.45, terracotta, 0.06);
    addRoundedBox(tracker, g, 2.85, 1.48, 0.22, 0.15, 0, 1.25, 1.38, skyScraperGlass, 0.03);

    const awning = addRoundedBox(tracker, g, 4.3, 0.22, 1.65, 0.15, 0, 2.25, 2.0, terracotta, 0.05);
    awning.rotation.x = 0.25;

    // Bistro table, chairs & umbrella
    addCyl(tracker, g, 0.68, 0.68, 0.08, 18, 1.85, 0.92, 2.5, marbleMat);
    addCyl(tracker, g, 0.06, 0.08, 0.72, 10, 1.85, 0.56, 2.5, darkRoof);
    addCyl(tracker, g, 0.04, 0.04, 1.9, 10, 1.85, 1.5, 2.5, darkRoof);
    addCone(tracker, g, 1.18, 0.55, 14, 1.85, 2.45, 2.5, terracotta);
    for (const cx of [1.05, 2.65]) {
      addCyl(tracker, g, 0.22, 0.2, 0.45, 10, cx, 0.48, 2.5, warmWood);
    }

    // Rooftop coffee cup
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
      22,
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
    const villaWall = whiteStucco;
    const violetAccent = tracker.mat({ color: '#7c3aed', roughness: 0.4 });

    const hTotal = 2.4 * hScale;
    addRoundedBox(tracker, g, 4.1, hTotal, 3.5, 0.4, -0.9, hTotal / 2 + 0.2, -0.6, villaWall, 0.08);
    addRoundedBox(tracker, g, 4.65, 0.32, 4.05, 0.45, -0.9, hTotal + 0.35, -0.6, violetAccent, 0.06);
    addRoundedBox(tracker, g, 2.7, 1.35, 0.22, 0.16, -0.9, 1.3, 1.15, skyScraperGlass, 0.03);
    addRoundedBox(tracker, g, 1.8, 0.18, 1.2, 0.08, -0.9, hTotal + 0.55, -0.6, warmWood, 0.02);
    if (hScale > 1.2) {
      addRoundedBox(tracker, g, 4.5, 0.24, 3.9, 0.4, -0.9, hTotal * 0.55 + 0.2, -0.6, glassMat, 0.04);
    }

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

    const evPaint = isSoftwareGl
      ? tracker.mat({ color: '#38bdf8', roughness: 0.18, metalness: 0.65 })
      : tracker.phys({ color: '#38bdf8', roughness: 0.14, metalness: 0.68, clearcoat: 1.0, clearcoatRoughness: 0.08 });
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
      emissiveIntensity: 0.6,
      roughness: 0.22,
    });
    lampMaterials.push(crownMat);

    addRoundedBox(tracker, g, 4.9, 0.95, 4.9, 0.45, 0, 0.68, 0, darkRoof, 0.06);
    addRoundedBox(tracker, g, 2.2, 0.85, 0.55, 0.12, 0, 0.72, 2.5, glassMat, 0.03);
    addRoundedBox(tracker, g, 3.95, baseH, 3.95, 0.45, 0, 1.15 + baseH / 2, 0, skyScraperGlass, 0.06);
    const topH = Math.max(1.4, baseH * 0.42);
    addRoundedBox(tracker, g, 2.85, topH, 2.85, 0.35, 0, 1.15 + baseH + topH / 2, 0, skyScraperGlass, 0.05);
    addRoundedBox(tracker, g, 3.1, 0.28, 3.1, 0.38, 0, 1.25 + baseH + topH, 0, crownMat, 0.04);
    addCyl(tracker, g, 0.06, 0.18, 2.4, 12, -0.45, 2.4 + baseH + topH, 0, whiteStucco);
    addCyl(tracker, g, 0.04, 0.12, 1.6, 12, 0.45, 2.0 + baseH + topH, 0, whiteStucco);
  }

  // --- LANDMARK 7: CENTRAL BANK (NEOCLASSICAL COLONNADE + PEDIMENT + GOLDEN DOME) ---
  {
    const g = registerLandmark('bank', '#0d9488', 5.4);
    const tealMat = tracker.mat({ color: '#0f766e', roughness: 0.38 });
    addRoundedBox(tracker, g, 5.5, 0.35, 4.6, 0.32, 0, 0.36, 0, marbleMat, 0.05);
    addRoundedBox(tracker, g, 5.0, 0.26, 4.1, 0.26, 0, 0.62, 0, stonePadMat, 0.04);
    addRoundedBox(tracker, g, 4.4, 2.95, 3.3, 0.28, 0, 2.15, -0.3, whiteStucco, 0.06);
    addRoundedBox(tracker, g, 1.25, 1.9, 0.25, 0.22, 0, 1.65, 1.38, goldMat, 0.04);
    for (const cx of [-1.85, -1.1, -0.38, 0.38, 1.1, 1.85]) {
      addCyl(tracker, g, 0.22, 0.24, 0.16, 14, cx, 0.8, 1.72, marbleMat);
      addCyl(tracker, g, 0.17, 0.2, 2.75, 14, cx, 2.15, 1.72, creamWall);
      addCyl(tracker, g, 0.24, 0.18, 0.14, 14, cx, 3.55, 1.72, marbleMat);
    }
    addRoundedBox(tracker, g, 5.15, 0.38, 4.15, 0.24, 0, 3.72, 0, tealMat, 0.05);
    addGablePrism(tracker, g, 4.65, 1.15, 0.85, 0, 3.88, 1.65, whiteStucco, 0.06);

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
      32,
      0,
      0,
      -0.3,
      goldMat
    );
  }

  // --- LANDMARK 8: JOB BOARD & CIVIC CLOCKTOWER HALL ---
  {
    const g = registerLandmark('job_board', '#4f46e5', 5.2);
    const indigoMat = tracker.mat({
      color: '#4f46e5',
      map: texBundle.terracottaRoof,
      bumpMap: texBundle.terracottaBump,
      bumpScale: 0.04,
      roughness: 0.48,
    });
    addRoundedBox(tracker, g, 4.7, 2.65, 3.5, 0.32, 0, 1.52, -0.4, brickMat, 0.06);
    addGablePrism(tracker, g, 5.15, 1.38, 3.95, 0, 2.82, -0.4, indigoMat, 0.06);

    addRoundedBox(tracker, g, 1.48, 2.45, 1.48, 0.22, 0, 4.2, -0.4, creamWall, 0.05);
    const clockFace = tracker.mat({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.45 });
    lampMaterials.push(clockFace);
    addCyl(tracker, g, 0.48, 0.48, 0.18, 20, 0, 4.5, 0.35, clockFace).rotation.x = Math.PI / 2;
    addLathe(
      tracker,
      g,
      [
        [0.84, 5.35],
        [0.74, 5.85],
        [0.25, 6.28],
        [0, 6.42],
      ],
      20,
      0,
      0,
      -0.4,
      copperMat
    );

    addRoundedBox(tracker, g, 2.45, 1.45, 0.28, 0.2, 0, 1.3, 2.15, darkRoof, 0.04);
    addRoundedBox(tracker, g, 2.08, 1.08, 0.32, 0.14, 0, 1.32, 2.17, clockFace, 0.02);
  }

  // --- LANDMARK 9: LIBRARY ROTUNDA & GLASS OBSERVATORY DOME ---
  {
    const g = registerLandmark('library', '#0284c7', 5.4);
    const skyBlueMat = tracker.mat({ color: '#0284c7', roughness: 0.42 });
    addCyl(tracker, g, 3.45, 3.72, 2.45, 32, 0, 1.42, 0, creamWall);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      addCyl(tracker, g, 0.15, 0.18, 2.42, 12, Math.cos(a) * 3.55, 1.42, Math.sin(a) * 3.55, whiteStucco);
    }
    addCyl(tracker, g, 3.8, 3.8, 0.34, 32, 0, 2.75, 0, skyBlueMat);
    const libDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(2.65, 28, 18, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassMat
    );
    libDome.position.set(0, 2.88, 0);
    g.add(libDome);
    const leftPage = addRoundedBox(tracker, g, 1.15, 0.14, 1.5, 0.1, -0.52, 5.75, 0, whiteStucco, 0.03);
    leftPage.rotation.z = 0.28;
    const rightPage = addRoundedBox(tracker, g, 1.15, 0.14, 1.5, 0.1, 0.52, 5.75, 0, whiteStucco, 0.03);
    rightPage.rotation.z = -0.28;
  }

  // --- LANDMARK 10: THAI COMMUNITY TEMPLE (UBOSOT + GOLDEN LATHE CHEDI) ---
  {
    const g = registerLandmark('temple', '#d97706', 6.0);
    const roofOrange = tracker.mat({
      color: '#c2410c',
      map: texBundle.terracottaRoof,
      bumpMap: texBundle.terracottaBump,
      bumpScale: 0.05,
      roughness: 0.45,
    });
    const roofTeal = tracker.mat({
      color: '#0f766e',
      map: texBundle.terracottaRoof,
      bumpMap: texBundle.terracottaBump,
      bumpScale: 0.045,
      roughness: 0.44,
    });

    addRoundedBox(tracker, g, 6.2, 0.52, 5.6, 0.35, 0, 0.44, 0, whiteStucco, 0.06);
    addRoundedBox(tracker, g, 3.6, 2.25, 4.2, 0.24, -0.75, 1.8, 0, whiteStucco, 0.05);
    addRoundedBox(tracker, g, 1.05, 1.6, 0.22, 0.2, -0.75, 1.48, 2.1, goldMat, 0.04);
    // Boundary sema stone markers
    for (const sx of [-3.4, 2.0]) {
      for (const sz of [-2.4, 2.4]) {
        addCyl(tracker, g, 0.12, 0.16, 0.65, 8, sx, 0.92, sz, marbleMat);
      }
    }

    addGablePrism(tracker, g, 4.45, 1.65, 4.9, -0.75, 2.88, 0, roofOrange, 0.06);
    addGablePrism(tracker, g, 3.25, 1.38, 3.9, -0.75, 3.85, 0, roofTeal, 0.06);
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
      32,
      2.15,
      0,
      -0.65,
      goldMat
    );
  }

  // --- LANDMARK 11: POLICE STATION & PATROL CRUISER ---
  {
    const g = registerLandmark('police', '#1e40af', 5.2);
    const policeBlue = tracker.mat({ color: '#1e3a8a', roughness: 0.42 });
    addRoundedBox(tracker, g, 4.7, 2.85, 3.5, 0.34, 0, 1.62, -0.3, whiteStucco, 0.06);
    addRoundedBox(tracker, g, 5.05, 0.42, 3.85, 0.36, 0, 3.18, -0.3, policeBlue, 0.05);
    addRoundedBox(tracker, g, 4.85, 0.34, 3.65, 0.32, 0, 2.35, -0.3, policeBlue, 0.04);
    addRoundedBox(tracker, g, 2.4, 1.25, 0.2, 0.15, 0, 1.18, 1.45, skyScraperGlass, 0.03);

    const beaconBlue = tracker.mat({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.95 });
    const beaconRed = tracker.mat({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.95 });
    lampMaterials.push(beaconBlue, beaconRed);
    addRoundedBox(tracker, g, 0.62, 0.32, 0.42, 0.1, -0.42, 3.55, 0.9, beaconBlue, 0.03);
    addRoundedBox(tracker, g, 0.62, 0.32, 0.42, 0.1, 0.42, 3.55, 0.9, beaconRed, 0.03);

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
    const medRed = tracker.mat({ color: '#e11d48', emissive: '#be123c', emissiveIntensity: 0.52, roughness: 0.3 });
    const medTeal = tracker.mat({ color: '#0f766e', roughness: 0.46 });
    lampMaterials.push(medRed);

    addRoundedBox(tracker, g, 5.1, 3.55, 3.7, 0.42, 0, 1.98, -0.4, whiteStucco, 0.07);
    addRoundedBox(tracker, g, 2.55, 2.05, 1.75, 0.28, 0, 1.22, 1.85, creamWall, 0.05);
    addRoundedBox(tracker, g, 5.35, 0.34, 3.95, 0.44, 0, 3.88, -0.4, medTeal, 0.05);
    addRoundedBox(tracker, g, 3.4, 1.35, 0.2, 0.15, 0, 2.75, 1.45, skyScraperGlass, 0.03);

    addRoundedBox(tracker, g, 1.42, 0.4, 0.34, 0.1, 0, 4.82, 1.25, medRed, 0.03);
    addRoundedBox(tracker, g, 0.4, 1.42, 0.34, 0.1, 0, 4.82, 1.25, medRed, 0.03);

    const heliRing = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(0.95, 1.18, 28)),
      tracker.mat({ color: '#fde047', side: THREE.DoubleSide })
    );
    heliRing.rotation.x = -Math.PI / 2;
    heliRing.position.set(-1.1, 4.08, -0.5);
    g.add(heliRing);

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
    const arcadeDark = tracker.mat({ color: '#0f172a', roughness: 0.28, metalness: 0.68 });
    const neonPink = tracker.mat({ color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.9, roughness: 0.22 });
    const neonCyan = tracker.mat({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.9, roughness: 0.22 });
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
      36,
      0,
      0,
      0,
      arcadeDark
    );

    const dome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(3.8, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2)),
      tracker.mat({ color: '#312e81', roughness: 0.16, metalness: 0.5, emissive: '#4f46e5', emissiveIntensity: 0.36 })
    );
    dome.position.set(0, 1.02, 0);
    dome.castShadow = true;
    g.add(dome);

    const ribWire = new THREE.Mesh(
      tracker.trackGeo(new THREE.IcosahedronGeometry(3.92, 1)),
      tracker.mat({ color: '#22d3ee', wireframe: true, transparent: true, opacity: 0.34 })
    );
    ribWire.position.set(0, 1.02, 0);
    g.add(ribWire);

    arcadeHoloRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.65, 0.15, 14, 44)), neonCyan);
    arcadeHoloRing.rotation.x = Math.PI / 2;
    arcadeHoloRing.position.set(0, 5.4, 0);
    g.add(arcadeHoloRing);

    const archFrame = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.15, 0.2, 14, 32, Math.PI)), neonPink);
    archFrame.position.set(0, 1.02, 3.85);
    g.add(archFrame);

    arcadeBeaconCone = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(1.1, 3.2, 20)),
      tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: '#22d3ee',
          transparent: true,
          opacity: 0.2,
          depthWrite: false,
        })
      )
    );
    arcadeBeaconCone.position.set(0, 6.2, 0);
    arcadeBeaconCone.rotation.x = Math.PI;
    g.add(arcadeBeaconCone);
  }

  // --- LANDMARK 14: THAI SCHOOL CAMPUS (2-STORY CLASSROOM BUILDING & NATIONAL FLAGPOLE) ---
  let schoolFlagGroup = new THREE.Group();
  {
    const g = registerLandmark('school', '#0ea5e9', 5.8);
    const schoolRoofMat = tracker.mat({
      color: '#dc2626',
      map: texBundle.terracottaRoof,
      bumpMap: texBundle.terracottaBump,
      bumpScale: 0.055,
      roughness: 0.48,
    });
    const schoolTrimBlue = tracker.mat({ color: '#0284c7', roughness: 0.42 });
    const flagRedMat = tracker.mat({ color: '#dc2626', roughness: 0.65, side: THREE.DoubleSide });
    const flagWhiteMat = tracker.mat({ color: '#f8fafc', roughness: 0.65, side: THREE.DoubleSide });
    const flagNavyMat = tracker.mat({ color: '#1e3a8a', roughness: 0.65, side: THREE.DoubleSide });
    const poleSilverMat = tracker.mat({ color: '#e2e8f0', roughness: 0.25, metalness: 0.8 });

    // Raised concrete courtyard step & front entrance stairs
    addRoundedBox(tracker, g, 6.4, 0.36, 4.4, 0.25, 0, 0.36, -0.45, whiteStucco, 0.05);
    addRoundedBox(tracker, g, 2.2, 0.22, 0.9, 0.08, 0, 0.32, 1.95, marbleMat, 0.03);

    // 2-Story Main Classroom Building
    addRoundedBox(tracker, g, 5.7, 3.25, 3.15, 0.22, 0, 2.08, -0.55, creamWall, 0.06);

    // Front Open Verandah Columns & 2nd-floor Balcony Rail
    for (const cx of [-2.4, -1.2, 1.2, 2.4]) {
      addCyl(tracker, g, 0.11, 0.13, 3.2, 10, cx, 2.08, 1.22, whiteStucco);
    }
    addRoundedBox(tracker, g, 5.4, 0.14, 0.85, 0.06, 0, 2.05, 1.15, schoolTrimBlue, 0.02);
    addRoundedBox(tracker, g, 5.3, 0.42, 0.1, 0.03, 0, 2.34, 1.5, warmWood, 0.01);

    // Classroom Windows (Front 1st & 2nd floor + Side windows — glowing at night via skyScraperGlass)
    for (const wx of [-1.75, -0.6, 0.6, 1.75]) {
      addRoundedBox(tracker, g, 0.72, 0.76, 0.14, 0.04, wx, 2.95, 1.02, skyScraperGlass, 0.015);
      if (Math.abs(wx) > 1.0) {
        addRoundedBox(tracker, g, 0.72, 0.78, 0.14, 0.04, wx, 1.32, 1.02, skyScraperGlass, 0.015);
      }
    }
    // Main Entrance Door + Blue & Gold School Signboard
    addRoundedBox(tracker, g, 1.08, 1.32, 0.16, 0.04, 0, 1.15, 1.02, warmWood, 0.02);
    addRoundedBox(tracker, g, 2.1, 0.46, 0.16, 0.06, 0, 2.22, 1.56, schoolTrimBlue, 0.02);
    addRoundedBox(tracker, g, 1.88, 0.28, 0.18, 0.04, 0, 2.22, 1.57, goldMat, 0.01);

    // Pitched Thai Terracotta Gable Roof + Front Pediment Clock Medallion
    addGablePrism(tracker, g, 6.25, 1.75, 4.15, 0, 3.68, -0.35, schoolRoofMat, 0.06);
    addGablePrism(tracker, g, 2.4, 1.05, 1.1, 0, 3.68, 1.45, schoolRoofMat, 0.04);
    const schoolClock = addCyl(tracker, g, 0.36, 0.36, 0.12, 16, 0, 4.12, 2.02, whiteStucco);
    schoolClock.rotation.x = Math.PI / 2;
    const schoolClockRim = addCyl(tracker, g, 0.4, 0.4, 0.08, 16, 0, 4.12, 1.98, goldMat);
    schoolClockRim.rotation.x = Math.PI / 2;

    // Courtyard Flagpole + Thai Tricolor Flag (animated in RAF)
    const poleX = -2.7;
    const poleZ = 2.65;
    addCyl(tracker, g, 0.48, 0.56, 0.28, 12, poleX, 0.36, poleZ, marbleMat);
    addCyl(tracker, g, 0.055, 0.085, 4.65, 10, poleX, 2.68, poleZ, poleSilverMat);
    const finial = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.11, 10, 8)), goldMat);
    finial.position.set(poleX, 5.05, poleZ);
    g.add(finial);

    schoolFlagGroup = new THREE.Group();
    schoolFlagGroup.position.set(poleX, 4.55, poleZ);
    const flagStripes: Array<{ h: number; y: number; mat: THREE.Material }> = [
      { h: 0.14, y: 0.28, mat: flagRedMat },
      { h: 0.14, y: 0.14, mat: flagWhiteMat },
      { h: 0.26, y: -0.06, mat: flagNavyMat },
      { h: 0.14, y: -0.26, mat: flagWhiteMat },
      { h: 0.14, y: -0.4, mat: flagRedMat },
    ];
    flagStripes.forEach((st) => {
      const strip = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(1.18, st.h, 0.035)), st.mat);
      strip.position.set(0.62, st.y, 0);
      strip.castShadow = true;
      schoolFlagGroup.add(strip);
    });
    g.add(schoolFlagGroup);

    // Courtyard Wooden Benches & Shrubs
    for (const bx of [2.1, 3.4]) {
      addRoundedBox(tracker, g, 0.95, 0.14, 0.42, 0.03, bx, 0.52, 2.45, warmWood, 0.01);
      addRoundedBox(tracker, g, 0.95, 0.18, 0.1, 0.02, bx, 0.72, 2.65, warmWood, 0.01);
    }
  }

  // 4. COZY RIVERBOATS GLIDING ON THE TOWN CANAL
  const hullMat = tracker.mat({ color: '#fef3c7', roughness: 0.52 });
  const sailMat = tracker.mat({ color: '#fb7185', roughness: 0.58, side: THREE.DoubleSide });
  const boatConfigs = [
    { x: -14, z: canalCenterZAtX(-14), yaw: 0.15, phase: 0 },
    { x: 16, z: canalCenterZAtX(16), yaw: -0.2, phase: 2.1 },
  ];
  boatConfigs.forEach((bc) => {
    const boat = new THREE.Group();
    boat.position.set(bc.x, -0.28, bc.z);
    boat.rotation.y = bc.yaw;
    addRoundedBox(tracker, boat, 3.2, 0.45, 1.25, 0.22, 0, 0.15, 0, warmWood, 0.04);
    addRoundedBox(tracker, boat, 1.8, 0.65, 1.0, 0.14, 0, 0.6, 0, hullMat, 0.03);
    addRoundedBox(tracker, boat, 2.05, 0.14, 1.18, 0.08, 0, 0.96, 0, sailMat, 0.02);
    worldGroup.add(boat);
    sailboats.push({ group: boat, baseX: bc.x, baseZ: bc.z, phase: bc.phase });
  });

  // 5. SCULPTED ORGANIC OAK, CYPRESS & SAKURA TREES + OUTER PARKLAND GROVES
  const treePositions: { x: number; z: number; kind: 'oak' | 'cypress' | 'sakura'; scale: number }[] = [];
  for (let i = 0; i < 156; i++) {
    const a = (i / 156) * Math.PI * 2 + (i % 5) * 0.06;
    const band = i % 3;
    const r =
      band === 0
        ? 44 + (i % 7) * 2.4
        : band === 1
          ? 28 + (i % 6) * 1.4
          : 21 + ((i * 7) % 12);
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 4.6 || Math.abs(tz) < 4.6) continue;
    if (Math.abs(r - 39.5) < 3.4) continue;
    if (Math.abs(tz - canalCenterZAtX(tx)) < 4.9) continue;
    let tooClose = false;
    for (let j = 0; j < ISLAND_LANDMARKS.length; j++) {
      if (Math.hypot(tx - ISLAND_LANDMARKS[j].x, tz - ISLAND_LANDMARKS[j].z) < 7.2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      for (let j = 0; j < RESIDENTIAL_LOT_SLOTS.length; j++) {
        if (Math.hypot(tx - RESIDENTIAL_LOT_SLOTS[j].x, tz - RESIDENTIAL_LOT_SLOTS[j].z) < 4.8) {
          tooClose = true;
          break;
        }
      }
    }
    if (!tooClose) {
      const kind = i % 5 === 0 ? 'sakura' : i % 3 === 0 ? 'cypress' : 'oak';
      treePositions.push({ x: tx, z: tz, kind, scale: 0.9 + (i % 4) * 0.17 });
    }
  }

  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  if (treePositions.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.28, 2.05, 8)),
      warmWood,
      treePositions.length
    );
    const canopyMat = tracker.mat({
      color: '#ffffff',
      map: texBundle.foliageLeaf,
      bumpMap: texBundle.foliageBump,
      bumpScale: 0.07,
      roughness: 0.8,
    });
    const leafLobeInst = new THREE.InstancedMesh(
      tracker.trackGeo(createOrganicCrownGeometry(0.95, 1, 29)),
      canopyMat,
      treePositions.length * 4
    );
    const treeShadowInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.PlaneGeometry(3.2, 3.2)),
      tracker.mat({
        map: texBundle.contactShadow,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      }),
      treePositions.length
    );

    treePositions.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      dummy.position.set(p.x, py + 0.04, p.z);
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      treeShadowInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, py + 0.95 * p.scale, p.z);
      dummy.rotation.set(((idx % 3) - 1) * 0.04, (idx % 6) * 0.6, ((idx % 5) - 2) * 0.03);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const baseShade =
        p.kind === 'sakura'
          ? '#f472b6'
          : p.kind === 'cypress'
            ? '#166534'
            : idx % 2 === 0
              ? '#65a30d'
              : '#16a34a';
      const offsets: [number, number, number, number, number][] =
        p.kind === 'cypress'
          ? [
              [0, 2.05, 0, 0.92, 1.35],
              [0, 2.85, 0, 0.74, 1.2],
              [0, 3.55, 0, 0.52, 1.05],
              [0, 4.15, 0, 0.34, 0.85],
            ]
          : [
              [0, 2.35, 0, 1.25, 0.95],
              [-0.48, 2.05, 0.34, 0.88, 0.8],
              [0.44, 2.1, -0.32, 0.86, 0.78],
              [0.12, 2.85, 0.14, 0.76, 0.72],
            ];
      offsets.forEach(([ox, oy, oz, sxz, sy], k) => {
        dummy.position.set(p.x + ox * p.scale, py + oy * p.scale, p.z + oz * p.scale);
        dummy.rotation.set(0, ((idx + k) % 5) * 0.55, 0);
        dummy.scale.set(p.scale * sxz, p.scale * sy, p.scale * sxz);
        dummy.updateMatrix();
        leafLobeInst.setMatrixAt(idx * 4 + k, dummy.matrix);
        tintColor.set(baseShade).offsetHSL(0, 0, k * 0.032 - 0.02);
        leafLobeInst.setColorAt(idx * 4 + k, tintColor);
      });
    });
    if (leafLobeInst.instanceColor) leafLobeInst.instanceColor.needsUpdate = true;
    trunkInst.castShadow = true;
    leafLobeInst.castShadow = true;
    leafLobeInst.receiveShadow = true;
    trunkInst.computeBoundingSphere();
    leafLobeInst.computeBoundingSphere();
    treeShadowInst.computeBoundingSphere();
    worldGroup.add(treeShadowInst, trunkInst, leafLobeInst);
  }

  // Flowering Roadside Shrubs along central loop & plaza approaches
  const shrubCount = 48;
  const shrubInst = new THREE.InstancedMesh(
    tracker.trackGeo(createOrganicCrownGeometry(0.42, 1, 51)),
    tracker.mat({
      color: '#ffffff',
      map: texBundle.foliageLeaf,
      roughness: 0.78,
    }),
    shrubCount
  );
  for (let i = 0; i < shrubCount; i++) {
    const a = (i / shrubCount) * Math.PI * 2 + 0.12;
    const sr = i % 2 === 0 ? 14.5 : 20.5;
    const sx = Math.cos(a) * sr;
    const sz = Math.sin(a) * sr;
    if (Math.abs(sx) < 3.4 || Math.abs(sz) < 3.4 || Math.abs(sz - canalCenterZAtX(sx)) < 4.2) {
      dummy.scale.setScalar(0.001);
    } else {
      dummy.position.set(sx, groundHeightAt(sx, sz) + 0.25, sz);
      dummy.rotation.set(0, i * 0.8, 0);
      dummy.scale.set(1.1 + (i % 3) * 0.2, 0.78, 1.0);
    }
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    tintColor.set(i % 6 === 0 ? '#f472b6' : i % 4 === 0 ? '#facc15' : '#22c55e');
    shrubInst.setColorAt(i, tintColor);
  }
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.castShadow = true;
  shrubInst.computeBoundingSphere();
  worldGroup.add(shrubInst);

  // Vintage Sculpted Cast-Iron Streetlamps along loop boulevard
  const lampBulbMat = tracker.mat({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.45,
    roughness: 0.22,
  });
  lampMaterials.push(lampBulbMat);
  const lampCount = 14;
  const lampPoles = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.06, 0.13, 2.85, 10)),
    darkRoof,
    lampCount
  );
  const lampBulbs = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
    lampBulbMat,
    lampCount
  );
  const lampCaps = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.ConeGeometry(0.32, 0.22, 10)),
    darkRoof,
    lampCount
  );
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2 + 0.22;
    const lx = Math.cos(a) * 14.9;
    const lz = Math.sin(a) * 14.9;
    const ly = groundHeightAt(lx, lz);
    dummy.position.set(lx, ly + 1.42, lz);
    dummy.rotation.set(0, a, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    lampPoles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, ly + 2.95, lz);
    dummy.updateMatrix();
    lampBulbs.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, ly + 3.22, lz);
    dummy.updateMatrix();
    lampCaps.setMatrixAt(i, dummy.matrix);
  }
  lampPoles.computeBoundingSphere();
  lampBulbs.computeBoundingSphere();
  lampCaps.computeBoundingSphere();
  const streetLampGroup = new THREE.Group();
  streetLampGroup.name = 'town-street-lamps';
  streetLampGroup.add(lampPoles, lampBulbs, lampCaps);
  worldGroup.add(streetLampGroup);

  // Soft Billowing Organic Clouds
  const cloudsGroup = new THREE.InstancedMesh(
    tracker.trackGeo(createOrganicCrownGeometry(2.2, 1, 13)),
    tracker.mat({ color: '#ffffff', roughness: 0.96, transparent: true, opacity: 0.82 }),
    30
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cx = Math.cos(a) * 44;
    const cy = 26 + (i % 3) * 3.8;
    const cz = Math.sin(a) * 44;

    dummy.position.set(cx, cy, cz);
    dummy.scale.set(1.35 + (i % 2) * 0.35, 0.72, 1.05);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 3, dummy.matrix);

    dummy.position.set(cx + 2.1, cy + 0.45, cz + 0.4);
    dummy.scale.set(0.85, 0.62, 0.8);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 3 + 1, dummy.matrix);

    dummy.position.set(cx - 1.9, cy + 0.2, cz - 0.5);
    dummy.scale.set(0.75, 0.56, 0.72);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 3 + 2, dummy.matrix);
  }
  cloudsGroup.computeBoundingSphere();
  worldGroup.add(cloudsGroup);

  // 6. VINTAGE TOWN-TO-CITY TRAM SHUTTLE
  const evBus = new THREE.Group();
  const busShadow = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(3.1, 4.3)),
    tracker.mat({ map: texBundle.contactShadow, transparent: true, opacity: 0.45, depthWrite: false })
  );
  busShadow.rotation.x = -Math.PI / 2;
  busShadow.position.y = 0.04;
  evBus.add(busShadow);

  const tramRedMat = isSoftwareGl
    ? tracker.mat({ color: '#dc2626', roughness: 0.32, metalness: 0.22 })
    : tracker.phys({ color: '#dc2626', roughness: 0.2, metalness: 0.25, clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const tramCreamMat = tracker.mat({ color: '#fef3c7', roughness: 0.48 });
  const chromeRimMat = tracker.mat({ color: '#e2e8f0', roughness: 0.2, metalness: 0.82 });
  const headlightMat = tracker.mat({ color: '#fef08a', emissive: '#fef08a', emissiveIntensity: 0.95 });
  lampMaterials.push(headlightMat);

  addRoundedBox(tracker, evBus, 1.54, 0.65, 3.1, 0.14, 0, 0.65, 0, tramRedMat, 0.03);
  addRoundedBox(tracker, evBus, 1.48, 0.56, 2.95, 0.12, 0, 1.24, 0, tramCreamMat, 0.02);
  addRoundedBox(tracker, evBus, 1.38, 0.34, 2.55, 0.08, 0, 1.25, 0, glassMat, 0.01);
  addRoundedBox(tracker, evBus, 1.62, 0.16, 3.2, 0.08, 0, 1.56, 0, darkRoof, 0.02);
  addRoundedBox(tracker, evBus, 0.9, 0.18, 1.8, 0.06, 0, 1.72, 0, tramCreamMat, 0.02);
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

  // 7. RAIN PARTICLES (Expanded valley coverage)
  const rainCount = 560;
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 130;
    rainPos[i * 3 + 1] = Math.random() * 24 + 1;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 130;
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
    roadNetworkGroup,
    streetLampGroup,
    landmarkGroups,
    landmarkHitboxes,
    oceanMesh,
    waterObj,
    shoreFoamMesh,
    skyDomeMat,
    waterNormalTex,
    arcadeHoloRing,
    arcadeBeaconCone,
    schoolFlagGroup,
    fountainHandles,
    sailboats,
    steamPuffs,
    evBus,
    lampMaterials,
    windowMaterials,
    rainPoints,
    starPoints,
    cloudsGroup,
    dispose: () => {
      texBundle.dispose();
      tracker.dispose();
    },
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
  style: WardrobeHairStyle = 'short',
  options?: {
    faceStyle?: WardrobeFaceStyle;
    gender?: WardrobeGender;
  }
) {
  const faceStyle = options?.faceStyle || 'smile';
  const gender = options?.gender || 'neutral';
  const scleraMat = tracker.mat({ color: '#f8fafc', roughness: 0.3 });
  const irisMat = tracker.mat({ color: '#0f172a', roughness: 0.24 });
  const glintMat = tracker.mat({ color: '#ffffff', roughness: 0.25 });
  const smileMat = tracker.mat({ color: '#7c3f32', roughness: 0.8 });
  const blushMat = tracker.mat({
    color: faceStyle === 'cheerful' ? '#fb7185' : '#fda4af',
    roughness: 0.82,
    transparent: true,
    opacity: faceStyle === 'cheerful' ? 0.3 : 0.16,
  });
  const noseMat = tracker.mat({ color: '#d9a58f', roughness: 0.78 });

  // Neck
  addCyl(
    tracker,
    parent,
    radius * (gender === 'female' ? 0.31 : 0.35),
    radius * (gender === 'female' ? 0.36 : 0.42),
    radius * 0.9,
    14,
    0,
    headY - radius * 1.25,
    0,
    skinMat
  );

  // Main head
  const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius, 32, 24)), skinMat);
  head.scale.set(gender === 'female' ? 0.92 : 0.95, 1.12, 0.94);
  head.position.set(0, headY, 0);
  head.castShadow = true;
  parent.add(head);

  // Ears
  for (const dir of [-1, 1]) {
    const ear = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.18, 12, 10)), skinMat);
    ear.scale.set(0.68, 0.9, 0.62);
    ear.position.set(dir * radius * 0.96, headY - radius * 0.03, -radius * 0.05);
    parent.add(ear);
  }

  // Facial features facing +Z
  const faceZ = radius * 0.92;
  for (const dir of [-1, 1]) {
    const ex = dir * radius * 0.32;
    const sclera = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.12, 14, 12)), scleraMat);
    sclera.scale.set(0.92, 1.02, 0.52);
    sclera.position.set(ex, headY + radius * 0.05, faceZ);
    parent.add(sclera);

    const iris = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.07, 12, 10)), irisMat);
    iris.scale.set(0.92, 1.02, 0.58);
    iris.position.set(ex, headY + radius * 0.045, faceZ + radius * 0.04);
    parent.add(iris);

    const glint = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.022, 8, 6)), glintMat);
    glint.position.set(ex - radius * 0.02, headY + radius * 0.075, faceZ + radius * 0.065);
    parent.add(glint);

    // Eyelash wing accent for female preset/style
    if (gender === 'female') {
      const lash = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(radius * 0.1, radius * 0.025, radius * 0.025)),
        irisMat
      );
      lash.position.set(ex + dir * radius * 0.12, headY + radius * 0.14, faceZ + radius * 0.04);
      lash.rotation.z = dir * 0.28;
      parent.add(lash);
    }

    const brow = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(radius * 0.2, radius * 0.026, radius * 0.03)), hairMat);
    brow.position.set(ex, headY + radius * 0.22, faceZ + radius * 0.01);
    brow.rotation.z = faceStyle === 'cool' ? dir * 0.16 : dir * -0.1;
    parent.add(brow);

    const blush = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.085, 10, 8)), blushMat);
    blush.scale.set(1.3, 0.55, 0.25);
    blush.position.set(ex * 1.35, headY - radius * 0.16, faceZ - radius * 0.04);
    parent.add(blush);
  }

  // Optional 3D Stylish Glasses
  if (faceStyle === 'glasses') {
    const frameMat = tracker.mat({ color: '#1e293b', metalness: 0.55, roughness: 0.25 });
    const lensMat = tracker.mat({
      color: '#e0f2fe',
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.35,
    });
    for (const dir of [-1, 1]) {
      const rim = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(radius * 0.22, radius * 0.028, 8, 16)),
        frameMat
      );
      rim.position.set(dir * radius * 0.35, headY + radius * 0.05, faceZ + radius * 0.1);
      parent.add(rim);
      const lens = new THREE.Mesh(
        tracker.trackGeo(new THREE.CircleGeometry(radius * 0.2, 14)),
        lensMat
      );
      lens.position.set(dir * radius * 0.35, headY + radius * 0.05, faceZ + radius * 0.095);
      parent.add(lens);
    }
    const bridge = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(radius * 0.26, radius * 0.035, radius * 0.04)),
      frameMat
    );
    bridge.position.set(0, headY + radius * 0.07, faceZ + radius * 0.11);
    parent.add(bridge);
  }

  const nose = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.075, 12, 10)), noseMat);
  nose.scale.set(0.9, 1.2, 0.8);
  nose.position.set(0, headY - radius * 0.08, faceZ + radius * 0.045);
  parent.add(nose);

  const mouthWidth = radius * (faceStyle === 'cheerful' ? 0.3 : faceStyle === 'cool' ? 0.2 : 0.24);
  const smileCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-mouthWidth, headY - radius * 0.25, faceZ + radius * 0.045),
    new THREE.Vector3(0, headY - radius * (faceStyle === 'cheerful' ? 0.36 : 0.32), faceZ + radius * 0.065),
    new THREE.Vector3(mouthWidth, headY - radius * 0.25, faceZ + radius * 0.045)
  );
  const smile = new THREE.Mesh(
    tracker.trackGeo(new THREE.TubeGeometry(smileCurve, 12, radius * 0.018, 6, false)),
    smileMat
  );
  smile.position.x = faceStyle === 'cool' ? radius * 0.04 : 0;
  parent.add(smile);

  // Layered hair crown & bangs
  const hairCrown = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(radius * 1.07, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairMat
  );
  hairCrown.position.set(0, headY + radius * 0.12, -radius * 0.06);
  hairCrown.rotation.x = -0.18;
  parent.add(hairCrown);

  if (style === 'side_part') {
    const sweepLeft = addRoundedBox(
      tracker,
      parent,
      radius * 0.92,
      radius * 0.34,
      radius * 0.48,
      0.06,
      -radius * 0.26,
      headY + radius * 0.64,
      radius * 0.62,
      hairMat,
      0.02,
      false
    );
    sweepLeft.rotation.set(0.24, 0, 0.22);
    const sweepRight = addRoundedBox(
      tracker,
      parent,
      radius * 0.58,
      radius * 0.26,
      radius * 0.42,
      0.05,
      radius * 0.44,
      headY + radius * 0.58,
      radius * 0.56,
      hairMat,
      0.02,
      false
    );
    sweepRight.rotation.set(0.22, 0, -0.32);
  } else {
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
  }

  if (style === 'spiky') {
    const spikeCoords: Array<[number, number, number, number, number]> = [
      [0, 0.98, 0.22, 0.25, 0],
      [-0.42, 0.92, 0.15, 0.2, 0.42],
      [0.42, 0.92, 0.15, 0.2, -0.42],
      [-0.25, 1.0, -0.25, -0.2, 0.25],
      [0.25, 1.0, -0.25, -0.2, -0.25],
    ];
    spikeCoords.forEach(([sx, sy, sz, rx, rz]) => {
      const spike = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(radius * 0.24, radius * 0.68, 7)),
        hairMat
      );
      spike.position.set(sx * radius, headY + sy * radius, sz * radius);
      spike.rotation.set(rx, 0, rz);
      parent.add(spike);
    });
  } else if (style === 'curly') {
    const puffOffsets: Array<[number, number, number, number]> = [
      [0, 0.96, 0.12, 0.42],
      [-0.65, 0.72, 0.1, 0.38],
      [0.65, 0.72, 0.1, 0.38],
      [-0.78, 0.2, -0.15, 0.36],
      [0.78, 0.2, -0.15, 0.36],
      [-0.45, 0.76, -0.58, 0.42],
      [0.45, 0.76, -0.58, 0.42],
      [0, 0.46, -0.82, 0.44],
    ];
    puffOffsets.forEach(([px, py, pz, pr]) => {
      const puff = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(radius * pr, 9, 7)),
        hairMat
      );
      puff.position.set(px * radius, headY + py * radius, pz * radius);
      parent.add(puff);
    });
  } else if (style === 'ponytail') {
    const tieMat = tracker.mat({ color: '#f43f5e', roughness: 0.4 });
    const band = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(radius * 0.2, 0.025, 6, 12)), tieMat);
    band.position.set(0, headY + radius * 0.26, -radius * 0.98);
    band.rotation.x = 0.4;
    parent.add(band);
    const tail = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.42, 10, 8)), hairMat);
    tail.scale.set(0.82, 1.55, 0.85);
    tail.position.set(0, headY - radius * 0.04, -radius * 1.18);
    tail.rotation.x = 0.22;
    parent.add(tail);
  } else if (style === 'twin_tails') {
    const ribbonMat = tracker.mat({ color: '#ec4899', roughness: 0.45 });
    for (const dir of [-1, 1]) {
      const bow = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.15, 8, 6)), ribbonMat);
      bow.position.set(dir * radius * 0.92, headY + radius * 0.42, -radius * 0.24);
      parent.add(bow);
      const tail = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.34, 10, 8)), hairMat);
      tail.scale.set(0.75, 1.85, 0.75);
      tail.position.set(dir * radius * 1.12, headY - radius * 0.18, -radius * 0.28);
      tail.rotation.z = dir * -0.18;
      parent.add(tail);
    }
  } else if (style === 'long_wave') {
    for (const dir of [-1, 1]) {
      const lock = addRoundedBox(
        tracker,
        parent,
        radius * 0.42,
        radius * 1.48,
        radius * 0.72,
        0.1,
        dir * radius * 0.86,
        headY - radius * 0.42,
        -radius * 0.22,
        hairMat,
        0.02,
        false
      );
      lock.rotation.z = dir * -0.09;
    }
    const backCurtain = addRoundedBox(
      tracker,
      parent,
      radius * 1.55,
      radius * 1.52,
      radius * 0.56,
      0.12,
      0,
      headY - radius * 0.46,
      -radius * 0.72,
      hairMat,
      0.02,
      false
    );
    backCurtain.rotation.x = 0.08;
  } else if (style === 'bun_double') {
    const pinMat = tracker.mat({ color: '#fbbf24', metalness: 0.45, roughness: 0.35 });
    for (const dir of [-1, 1]) {
      const bun = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius * 0.42, 10, 8)), hairMat);
      bun.position.set(dir * radius * 0.85, headY + radius * 0.85, -radius * 0.18);
      parent.add(bun);
      const band = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(radius * 0.28, 0.03, 6, 12)), pinMat);
      band.position.set(dir * radius * 0.76, headY + radius * 0.72, -radius * 0.16);
      band.rotation.set(Math.PI / 2.2, dir * 0.4, 0);
      parent.add(band);
    }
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
  wardrobe?: AvatarWardrobeConfig,
  isRiding = true,
  townTheme: TownSeasonTheme = 'normal'
): PlayerRigHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const stylePalette = getTownStylePalette(townTheme);
  const japaneseVillage = townTheme === 'japanese_village';
  const gender: WardrobeGender = wardrobe?.gender || 'neutral';
  const outfitStyle: WardrobeOutfitStyle = wardrobe?.outfitStyle || 'casual_tee';
  const faceStyle: WardrobeFaceStyle = wardrobe?.faceStyle || 'smile';
  const primaryShirtHex = stylePalette?.clothColors[0] || (
    outfitStyle === 'school_uniform'
      ? '#f8fafc'
      : wardrobe?.outfitColor || shirtHex || '#4f46e5'
  );

  const shadowTex = createIslandContactShadowTexture(tracker);
  const shadowPlane = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(1.5, 1.5)),
    tracker.mat({ map: shadowTex, transparent: true, opacity: 0.46, depthWrite: false })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const skinMat = tracker.mat({ color: wardrobe?.skinTone || '#fbd3b6', roughness: 0.82 });
  const shirtMat = tracker.mat({ color: primaryShirtHex, roughness: 0.9 });
  const accentOutfitMat = tracker.mat({
    color: wardrobe?.outfitColor || shirtHex || '#e11d48',
    roughness: 0.84,
  });
  const jacketTrimMat = tracker.mat({ color: '#ffffff', roughness: 0.84 });
  const hasSkirt =
    japaneseVillage ||
    townTheme === 'thai_village' ||
    outfitStyle === 'pleated_skirt' ||
    (outfitStyle === 'school_uniform' && gender === 'female');
  const pantsColor = stylePalette
    ? townTheme === 'cowboy_town' || townTheme === 'pirate_village'
      ? '#3d3129'
      : townTheme === 'futuristic_city'
        ? '#273444'
        : '#334155'
    : outfitStyle === 'sport_jersey'
      ? '#0f172a'
      : outfitStyle === 'thai_chut'
        ? wardrobe?.outfitColor || '#7e22ce'
        : hasSkirt
          ? '#e2e8f0'
          : '#1e293b';
  const pantsMat = tracker.mat({ color: pantsColor, roughness: 0.9 });
  const shoeMat = tracker.mat({
    color: stylePalette?.timber || '#0f172a',
    roughness: 0.9,
  });
  const soleMat = tracker.mat({ color: '#f8fafc', roughness: 0.88 });
  const hairMat = tracker.mat({
    color: stylePalette?.hair || wardrobe?.hairColor || '#1e293b',
    roughness: 0.9,
  });
  const packMat = tracker.mat({ color: wardrobe?.backpackColor || '#f59e0b', roughness: 0.84 });

  // Hip-pivoted articulated legs + two-tone sneakers (skirts swap upper trouser leg for skin + knee socks)
  const buildLegPivot = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 0.66, 0);
    if (hasSkirt) {
      addCapsule(pivot, 0.09, 0.1, 0, -0.14, 0, skinMat);
      addCapsule(pivot, 0.082, 0.076, 0, -0.4, 0, pantsMat);
    } else {
      addCapsule(pivot, 0.1, 0.32, 0, -0.26, 0, pantsMat);
    }
    if (japaneseVillage) {
      addRoundedBox(tracker, pivot, 0.2, 0.06, 0.28, 0.03, 0, -0.55, 0.05, shoeMat, 0.02);
      addRoundedBox(tracker, pivot, 0.055, 0.12, 0.06, 0.02, 0, -0.49, 0.12, shoeMat, 0.01);
    } else if (townTheme === 'thai_village') {
      addRoundedBox(tracker, pivot, 0.19, 0.07, 0.25, 0.03, 0, -0.55, 0.05, shoeMat, 0.02);
    } else {
      addRoundedBox(tracker, pivot, 0.21, 0.11, 0.3, 0.06, 0, -0.55, 0.04, shoeMat, 0.02);
      addRoundedBox(tracker, pivot, 0.22, 0.05, 0.32, 0.06, 0, -0.62, 0.04, soleMat, 0.01);
    }
    bodyGroup.add(pivot);
    return pivot;
  };
  const legSpread = gender === 'female' ? 0.125 : 0.145;
  const addCapsule = (
    parent: THREE.Object3D,
    radius: number,
    length: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material
  ) => {
    const mesh = new THREE.Mesh(
      tracker.trackGeo(new THREE.CapsuleGeometry(radius, length, 4, 12)),
      material
    );
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const leftLeg = buildLegPivot(-legSpread);
  const rightLeg = buildLegPivot(legSpread);

  // Tailored tapered torso adjusted gently by gender silhouette
  const topWidth = gender === 'female' ? 0.24 : gender === 'male' ? 0.29 : 0.27;
  const waistWidth = gender === 'female' ? 0.2 : 0.235;
  addCyl(tracker, bodyGroup, topWidth, waistWidth, 0.72, 22, 0, 1.02, 0, shirtMat);

  if (hasSkirt) {
    const skirtMat =
      outfitStyle === 'school_uniform'
        ? tracker.mat({ color: '#1e3a8a', roughness: 0.62 })
        : accentOutfitMat;
    addCyl(tracker, bodyGroup, 0.22, 0.36, 0.34, 20, 0, 0.58, 0, skirtMat);
  }

  // Outfit-specific 3D details
  if (japaneseVillage) {
    const robeMat = shirtMat;
    const obiMat = tracker.mat({
      color: gender === 'female' ? '#d9a441' : '#28364b',
      roughness: 0.88,
    });
    const collarMat = tracker.mat({ color: '#f5ead2', roughness: 0.9 });
    addRoundedBox(tracker, bodyGroup, 0.58, 0.72, 0.13, 0.08, 0, 1.02, 0.17, robeMat, 0.04);
    for (const side of [-1, 1]) {
      const sleeve = addRoundedBox(
        tracker,
        bodyGroup,
        0.28,
        0.24,
        0.24,
        0.06,
        side * 0.38,
        1.12,
        0.02,
        robeMat,
        0.035
      );
      sleeve.rotation.z = side * -0.08;
    }
    const leftCollar = addRoundedBox(
      tracker,
      bodyGroup,
      0.12,
      0.5,
      0.07,
      0.03,
      -0.075,
      1.08,
      0.245,
      collarMat,
      0.015
    );
    leftCollar.rotation.z = -0.32;
    const rightCollar = addRoundedBox(
      tracker,
      bodyGroup,
      0.12,
      0.5,
      0.07,
      0.03,
      0.075,
      1.08,
      0.25,
      robeMat,
      0.015
    );
    rightCollar.rotation.z = 0.32;
    addRoundedBox(tracker, bodyGroup, 0.5, 0.16, 0.3, 0.05, 0, 0.72, 0, obiMat, 0.025);
  } else if (stylePalette) {
    const trimMat = tracker.mat({ color: stylePalette.accent, roughness: 0.84 });
    const darkMat = tracker.mat({ color: stylePalette.timber, roughness: 0.9 });
    switch (townTheme) {
      case 'thai_village': {
        const sabai = addRoundedBox(tracker, bodyGroup, 0.16, 0.68, 0.1, 0.03, -0.04, 1.03, 0.19, trimMat, 0.01);
        sabai.rotation.z = gender === 'female' ? 0.45 : 0.25;
        addRoundedBox(tracker, bodyGroup, 0.5, 0.13, 0.29, 0.04, 0, 0.72, 0, darkMat, 0.02);
        addCyl(tracker, bodyGroup, 0.23, 0.27, 0.36, 18, 0, 0.48, 0, trimMat);
        break;
      }
      case 'cowboy_town': {
        addRoundedBox(tracker, bodyGroup, 0.58, 0.64, 0.12, 0.06, 0, 1.02, 0.16, darkMat, 0.025);
        addRoundedBox(tracker, bodyGroup, 0.5, 0.13, 0.29, 0.04, 0, 0.72, 0, trimMat, 0.02);
        const kerchief = addRoundedBox(tracker, bodyGroup, 0.23, 0.18, 0.06, 0.02, 0, 1.27, 0.22, trimMat, 0.01);
        kerchief.rotation.x = -0.12;
        break;
      }
      case 'chinese_village': {
        const collar = addRoundedBox(tracker, bodyGroup, 0.45, 0.12, 0.08, 0.02, 0, 1.3, 0.17, trimMat, 0.01);
        collar.rotation.x = -0.14;
        addRoundedBox(tracker, bodyGroup, 0.47, 0.14, 0.28, 0.04, 0, 0.72, 0, darkMat, 0.02);
        for (const x of [-0.12, 0.12]) {
          const button = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.035, 8, 6)), trimMat);
          button.position.set(x, 1.13, 0.19);
          bodyGroup.add(button);
        }
        break;
      }
      case 'medieval_town': {
        addRoundedBox(tracker, bodyGroup, 0.58, 0.58, 0.14, 0.05, 0, 1.03, -0.02, darkMat, 0.025);
        addRoundedBox(tracker, bodyGroup, 0.56, 0.14, 0.31, 0.04, 0, 0.72, 0, trimMat, 0.025);
        for (const side of [-1, 1]) {
          addRoundedBox(tracker, bodyGroup, 0.16, 0.25, 0.15, 0.03, side * 0.25, 1.28, 0.03, trimMat, 0.02);
        }
        break;
      }
      case 'fantasy_realm': {
        const cape = addRoundedBox(tracker, bodyGroup, 0.54, 0.75, 0.08, 0.04, 0, 0.98, -0.18, darkMat, 0.03);
        cape.rotation.x = -0.08;
        addRoundedBox(tracker, bodyGroup, 0.5, 0.13, 0.28, 0.04, 0, 0.72, 0, trimMat, 0.025);
        const gem = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.09, 0)), trimMat);
        gem.position.set(0, 1.12, 0.2);
        bodyGroup.add(gem);
        break;
      }
      case 'futuristic_city': {
        const panel = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.42, roughness: 0.4 });
        addRoundedBox(tracker, bodyGroup, 0.58, 0.65, 0.12, 0.04, 0, 1.02, 0.17, darkMat, 0.025);
        addRoundedBox(tracker, bodyGroup, 0.42, 0.06, 0.06, 0.02, 0, 1.12, 0.24, panel, 0.01);
        addRoundedBox(tracker, bodyGroup, 0.49, 0.12, 0.29, 0.04, 0, 0.72, 0, trimMat, 0.02);
        break;
      }
      case 'pirate_village': {
        addRoundedBox(tracker, bodyGroup, 0.6, 0.66, 0.14, 0.04, 0, 1.02, 0.16, darkMat, 0.025);
        addRoundedBox(tracker, bodyGroup, 0.52, 0.14, 0.3, 0.04, 0, 0.72, 0, trimMat, 0.02);
        const sash = addRoundedBox(tracker, bodyGroup, 0.12, 0.55, 0.07, 0.02, 0.12, 1.03, 0.24, trimMat, 0.01);
        sash.rotation.z = -0.22;
        break;
      }
      default:
        break;
    }
  } else if (outfitStyle === 'school_uniform') {
    const tieColor = gender === 'female' ? '#e11d48' : '#1d4ed8';
    const tieMat = tracker.mat({ color: tieColor, roughness: 0.5 });
    if (gender === 'female') {
      const bow = addRoundedBox(tracker, bodyGroup, 0.18, 0.08, 0.05, 0.02, 0, 1.29, 0.22, tieMat, 0.01);
      bow.rotation.x = -0.15;
    } else {
      addRoundedBox(tracker, bodyGroup, 0.075, 0.3, 0.04, 0.01, 0, 1.16, 0.23, tieMat, 0.01);
    }
  } else if (outfitStyle === 'hoodie_street') {
    const hood = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.18, 0.065, 8, 14)),
      shirtMat
    );
    hood.rotation.x = Math.PI * 0.44;
    hood.position.set(0, 1.38, -0.05);
    bodyGroup.add(hood);
    addRoundedBox(tracker, bodyGroup, 0.28, 0.18, 0.07, 0.02, 0, 0.85, 0.22, jacketTrimMat, 0.01);
  } else if (outfitStyle === 'sport_jersey') {
    const stripeMat = tracker.mat({ color: '#facc15', roughness: 0.4 });
    addRoundedBox(tracker, bodyGroup, 0.44, 0.09, 0.06, 0.02, 0, 1.12, 0.22, stripeMat, 0.01);
    addRoundedBox(tracker, bodyGroup, 0.16, 0.14, 0.06, 0.02, 0, 1.08, -0.23, jacketTrimMat, 0.01);
  } else if (outfitStyle === 'thai_chut') {
    const goldSashMat = tracker.mat({ color: '#f59e0b', metalness: 0.45, roughness: 0.32 });
    const sabai = addRoundedBox(
      tracker,
      bodyGroup,
      0.16,
      0.68,
      0.12,
      0.03,
      -0.05,
      1.04,
      0.18,
      goldSashMat,
      0.01
    );
    sabai.rotation.z = gender === 'female' ? 0.45 : 0;
  }

  addCyl(tracker, bodyGroup, waistWidth + 0.01, waistWidth + 0.01, 0.07, 18, 0, 0.69, 0, shoeMat);
  addRoundedBox(
    tracker,
    bodyGroup,
    0.12,
    0.09,
    0.06,
    0.02,
    0,
    0.69,
    waistWidth,
    tracker.mat({ color: '#facc15', metalness: 0.6, roughness: 0.3 }),
    0.01
  );
  addCyl(tracker, bodyGroup, 0.14, 0.18, 0.09, 18, 0, 1.38, 0, jacketTrimMat);
  // Adventure backpack
  addRoundedBox(tracker, bodyGroup, 0.38, 0.46, 0.2, 0.08, 0, 1.04, -0.27, packMat, 0.03);

  // Shoulder-pivoted articulated arms with sleeves + rounded hands
  const buildArmPivot = (sideX: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(sideX, 1.31, 0);
    const shoulderCap = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.1, 14, 12)), shirtMat);
    pivot.add(shoulderCap);
    addCapsule(pivot, 0.08, 0.06, 0, -0.11, 0, shirtMat);
    addCapsule(pivot, 0.062, 0.176, 0, -0.35, 0, skinMat);

    const palm = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.055, 14, 12)), skinMat);
    palm.scale.set(0.82, 1.12, 0.64);
    palm.position.set(0, -0.525, 0.01);
    pivot.add(palm);

    for (const fingerX of [-0.025, -0.008, 0.008, 0.025]) {
      const finger = new THREE.Mesh(
        tracker.trackGeo(new THREE.CapsuleGeometry(0.012, 0.034, 3, 8)),
        skinMat
      );
      finger.position.set(fingerX, -0.582, 0.018);
      pivot.add(finger);
    }

    const thumb = new THREE.Mesh(
      tracker.trackGeo(new THREE.CapsuleGeometry(0.014, 0.04, 3, 8)),
      skinMat
    );
    thumb.position.set(Math.sign(sideX) * 0.045, -0.548, 0.024);
    thumb.rotation.z = Math.sign(sideX) * 0.72;
    pivot.add(thumb);

    bodyGroup.add(pivot);
    return pivot;
  };
  const armOffset = gender === 'female' ? 0.31 : gender === 'male' ? 0.36 : 0.34;
  const leftArm = buildArmPivot(-armOffset);
  const rightArm = buildArmPivot(armOffset);

  const hairStyle: WardrobeHairStyle = stylePalette
    ? gender === 'female'
      ? 'ponytail'
      : 'short'
    : wardrobe?.hatId === 'sun_cap'
      ? 'cap'
      : wardrobe?.hairStyle || 'short';
  const avatarHeadY = 1.73;
  const avatarHeadRadius = 0.17;
  buildSculptedCharacterHead(tracker, bodyGroup, avatarHeadY, avatarHeadRadius, skinMat, hairMat, hairStyle, {
    faceStyle,
    gender,
  });

  // Dream Town Custom Headwear / Hats
  const hatId = stylePalette ? 'none' : wardrobe?.hatId || 'none';
  if (japaneseVillage) {
    const kasaMat = tracker.mat({ color: '#b98a4a', roughness: 0.96 });
    const kasa = new THREE.Mesh(tracker.trackGeo(new THREE.CylinderGeometry(0.27, 0.12, 0.08, 12)), kasaMat);
    kasa.position.set(0, avatarHeadY + avatarHeadRadius * 1.05, -0.01);
    bodyGroup.add(kasa);
  } else if (stylePalette) {
    const headwearMat = tracker.mat({ color: stylePalette.timber, roughness: 0.88 });
    const headwearAccentMat = tracker.mat({ color: stylePalette.accent, roughness: 0.78 });
    const headwearY = avatarHeadY + avatarHeadRadius * 1.08;
    if (townTheme === 'thai_village') {
      addCyl(tracker, bodyGroup, 0.25, 0.25, 0.045, 16, 0, headwearY, 0, headwearMat);
      addCone(tracker, bodyGroup, 0.23, 0.24, 12, 0, headwearY + 0.13, 0, headwearMat);
    } else if (townTheme === 'cowboy_town') {
      addCyl(tracker, bodyGroup, 0.3, 0.3, 0.05, 16, 0, headwearY, 0, headwearMat);
      addCyl(tracker, bodyGroup, 0.16, 0.22, 0.22, 12, 0, headwearY + 0.13, 0, headwearMat);
    } else if (townTheme === 'chinese_village') {
      addCyl(tracker, bodyGroup, 0.2, 0.22, 0.12, 14, 0, headwearY, 0, headwearMat);
      addCyl(tracker, bodyGroup, 0.08, 0.08, 0.08, 10, 0, headwearY + 0.11, 0, headwearAccentMat);
    } else if (townTheme === 'medieval_town') {
      const hood = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.21, 12, 10)), headwearMat);
      hood.scale.set(1.05, 0.5, 1.05);
      hood.position.set(0, headwearY + 0.06, -0.04);
      bodyGroup.add(hood);
    } else if (townTheme === 'fantasy_realm') {
      const circlet = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.2, 0.025, 6, 18)), headwearAccentMat);
      circlet.rotation.x = Math.PI / 2;
      circlet.position.set(0, headwearY, 0);
      bodyGroup.add(circlet);
      const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.09, 0)), headwearAccentMat);
      crystal.position.set(0, headwearY + 0.12, 0.16);
      bodyGroup.add(crystal);
    } else if (townTheme === 'futuristic_city') {
      const visorMat = tracker.mat({
        color: stylePalette.accent,
        emissive: stylePalette.accent,
        emissiveIntensity: 0.35,
        roughness: 0.38,
      });
      addRoundedBox(tracker, bodyGroup, 0.38, 0.08, 0.08, 0.02, 0, avatarHeadY + 0.02, 0.16, visorMat, 0.02);
    } else if (townTheme === 'pirate_village') {
      addRoundedBox(tracker, bodyGroup, 0.46, 0.06, 0.28, 0.02, 0, headwearY, 0, headwearMat, 0.025);
      for (const side of [-1, 1]) {
        const brim = addRoundedBox(tracker, bodyGroup, 0.1, 0.12, 0.25, 0.03, side * 0.2, headwearY + 0.05, 0, headwearMat, 0.02);
        brim.rotation.z = side * -0.3;
      }
    }
  } else if (hatId === 'beret') {
    const beretMat = tracker.mat({ color: '#e11d48', roughness: 0.62 });
    const beret = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(avatarHeadRadius * 1.1, 18, 14)), beretMat);
    beret.scale.set(1.1, 0.45, 1.1);
    beret.position.set(-0.04, avatarHeadY + avatarHeadRadius * 1.23, -0.02);
    beret.rotation.z = 0.16;
    bodyGroup.add(beret);
    addCyl(
      tracker,
      bodyGroup,
      0.025,
      0.025,
      0.08,
      8,
      -0.05,
      avatarHeadY + avatarHeadRadius * 1.78,
      -0.02,
      beretMat
    );
  } else if (hatId === 'crown_star') {
    const goldMat = tracker.mat({ color: '#facc15', metalness: 0.82, roughness: 0.22 });
    const band = addCyl(
      tracker,
      bodyGroup,
      avatarHeadRadius * 0.76,
      avatarHeadRadius * 0.7,
      0.08,
      16,
      0,
      avatarHeadY + avatarHeadRadius * 1.2,
      0,
      goldMat
    );
    band.castShadow = true;
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const spike = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.04, 0.11, 8)), goldMat);
      spike.position.set(
        Math.cos(ang) * avatarHeadRadius * 0.65,
        avatarHeadY + avatarHeadRadius * 1.55,
        Math.sin(ang) * avatarHeadRadius * 0.65
      );
      bodyGroup.add(spike);
    }
  } else if (hatId === 'cat_ears') {
    const earMat = tracker.mat({ color: '#0f172a', roughness: 0.55 });
    const innerEarMat = tracker.mat({ color: '#fb7185', roughness: 0.5 });
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.075, 0.15, 10)), earMat);
      ear.position.set(side * avatarHeadRadius * 0.85, avatarHeadY + avatarHeadRadius * 1.0, 0.04);
      ear.rotation.z = -side * 0.28;
      bodyGroup.add(ear);
      const inner = new THREE.Mesh(tracker.trackGeo(new THREE.ConeGeometry(0.04, 0.09, 10)), innerEarMat);
      inner.position.set(side * avatarHeadRadius * 0.85, avatarHeadY + avatarHeadRadius * 0.96, 0.075);
      inner.rotation.z = -side * 0.28;
      bodyGroup.add(inner);
    }
  }

  // Detailed Vehicles with metallic clearcoat paint, chrome wheel rims, rotating wheel pivots & riding poses
  const vehicleGroup = new THREE.Group();
  root.add(vehicleGroup);
  const vehicleWheels: THREE.Object3D[] = [];
  const actuallyRiding = Boolean(isRiding && vehicleId !== 'walk');
  const darkTire = tracker.mat({ color: '#0f172a', roughness: 0.85 });
  const rimSilver = tracker.mat({ color: '#e2e8f0', roughness: 0.22, metalness: 0.78 });
  const headLamp = tracker.mat({ color: '#fef08a', emissive: '#fef08a', emissiveIntensity: 0.9 });

  const addWheelPivot = (wx: number, wy: number, wz: number, radius: number, width: number) => {
    const wp = new THREE.Group();
    wp.position.set(wx, wy, wz);
    const tire = addCyl(tracker, wp, radius, radius, width, 16, 0, 0, 0, darkTire);
    tire.rotation.z = Math.PI / 2;
    const rim = addCyl(tracker, wp, radius * 0.58, radius * 0.58, width + 0.02, 12, 0, 0, 0, rimSilver);
    rim.rotation.z = Math.PI / 2;
    // Spoke cross-bar so wheel spin is clearly visible when rolling
    addRoundedBox(tracker, wp, width + 0.03, radius * 1.12, 0.055, 0.01, 0, 0, 0, rimSilver, 0.005);
    vehicleGroup.add(wp);
    vehicleWheels.push(wp);
  };

  if (actuallyRiding && stylePalette) {
    const woodMat = tracker.mat({ color: stylePalette.timber, roughness: 0.93 });
    const accentMat = tracker.mat({ color: stylePalette.accent, roughness: 0.84 });
    const darkMat = tracker.mat({ color: stylePalette.roof, roughness: 0.88 });
    const hasWheels = townTheme !== 'futuristic_city' && townTheme !== 'fantasy_realm';

    if (hasWheels) {
      for (const side of [-1, 1]) {
        const wheel = new THREE.Group();
        wheel.position.set(side * 0.7, 0.45, -0.22);
        const rim = addCyl(tracker, wheel, 0.38, 0.38, 0.1, 16, 0, 0, 0, woodMat);
        rim.rotation.z = Math.PI / 2;
        const hub = addCyl(tracker, wheel, 0.1, 0.1, 0.14, 12, 0, 0, 0, accentMat);
        hub.rotation.z = Math.PI / 2;
        for (let spoke = 0; spoke < 8; spoke++) {
          const spokeMesh = addRoundedBox(
            tracker,
            wheel,
            0.045,
            0.65,
            0.04,
            0.01,
            0,
            0,
            0,
            woodMat,
            0.005
          );
          spokeMesh.rotation.x = (spoke * Math.PI) / 4;
        }
        vehicleGroup.add(wheel);
        vehicleWheels.push(wheel);
      }
    }

    if (townTheme === 'japanese_village' || townTheme === 'chinese_village') {
      const bodyMat = townTheme === 'japanese_village' ? accentMat : tracker.mat({ color: '#9e2729', roughness: 0.86 });
      addRoundedBox(tracker, vehicleGroup, 1.0, 0.16, 1.2, 0.08, 0, 0.66, -0.28, woodMat, 0.025);
      addRoundedBox(tracker, vehicleGroup, 0.9, 0.72, 0.16, 0.06, 0, 1.04, -0.74, bodyMat, 0.025);
      addRoundedBox(tracker, vehicleGroup, 0.9, 0.14, 0.66, 0.05, 0, 0.92, -0.58, bodyMat, 0.025);
      for (const side of [-1, 1]) {
        const shaft = addRoundedBox(tracker, vehicleGroup, 0.09, 0.1, 1.65, 0.04, side * 0.5, 0.52, 0.76, woodMat, 0.02);
        shaft.rotation.x = -0.08;
      }
      if (townTheme === 'chinese_village') {
        addBox(tracker, vehicleGroup, 1.05, 0.12, 1.1, 0, 1.82, -0.28, darkMat);
        for (const side of [-1, 1]) {
          addCyl(tracker, vehicleGroup, 0.035, 0.035, 0.72, 8, side * 0.43, 1.44, -0.28, accentMat);
        }
      }
    } else if (townTheme === 'thai_village' || townTheme === 'cowboy_town' || townTheme === 'medieval_town') {
      addRoundedBox(tracker, vehicleGroup, 1.18, 0.58, 1.48, 0.1, 0, 0.78, -0.25, woodMat, 0.035);
      addRoundedBox(tracker, vehicleGroup, 1.12, 0.12, 1.52, 0.06, 0, 1.13, -0.25, accentMat, 0.025);
      if (townTheme === 'cowboy_town') {
        addBox(tracker, vehicleGroup, 1.32, 0.08, 1.7, 0, 1.84, -0.25, darkMat);
        for (const x of [-0.62, 0.62]) {
          addCyl(tracker, vehicleGroup, 0.045, 0.045, 0.85, 8, x, 1.43, -0.25, woodMat);
        }
      } else if (townTheme === 'medieval_town') {
        for (const x of [-0.42, 0.42]) {
          const window = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.13, 8, 8)), accentMat);
          window.position.set(x, 1.12, 0.52);
          vehicleGroup.add(window);
        }
      }
    } else if (townTheme === 'fantasy_realm') {
      const glowMat = tracker.mat({
        color: stylePalette.accent,
        emissive: stylePalette.accent,
        emissiveIntensity: 0.8,
        roughness: 0.3,
      });
      addRoundedBox(tracker, vehicleGroup, 1.0, 0.4, 1.25, 0.08, 0, 0.78, -0.24, woodMat, 0.04);
      const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.36, 1)), glowMat);
      crystal.position.set(0, 1.3, -0.24);
      vehicleGroup.add(crystal);
    } else if (townTheme === 'futuristic_city') {
      const glowMat = tracker.mat({
        color: stylePalette.accent,
        emissive: stylePalette.accent,
        emissiveIntensity: 0.9,
        roughness: 0.24,
      });
      addRoundedBox(tracker, vehicleGroup, 1.0, 0.52, 1.3, 0.16, 0, 0.72, -0.22, darkMat, 0.12);
      for (const side of [-1, 1]) {
        addRoundedBox(tracker, vehicleGroup, 0.12, 0.08, 0.72, 0.03, side * 0.48, 0.42, -0.22, glowMat, 0.02);
      }
      const canopy = addRoundedBox(tracker, vehicleGroup, 0.72, 0.22, 0.72, 0.1, 0, 1.06, -0.12, glowMat, 0.06);
      canopy.material = tracker.mat({ color: stylePalette.accent, transparent: true, opacity: 0.42, roughness: 0.2 });
    } else if (townTheme === 'pirate_village') {
      addRoundedBox(tracker, vehicleGroup, 1.18, 0.55, 1.42, 0.08, 0, 0.76, -0.25, woodMat, 0.035);
      addCyl(tracker, vehicleGroup, 0.07, 0.09, 1.8, 10, 0, 1.65, -0.25, woodMat);
      addBox(tracker, vehicleGroup, 0.72, 0.46, 0.06, 0.35, 1.68, -0.25, accentMat);
    }

    if (townTheme === 'thai_village' || townTheme === 'cowboy_town' || townTheme === 'medieval_town') {
      const animalMat = tracker.mat({
        color: townTheme === 'thai_village' ? '#47372c' : '#8b5a35',
        roughness: 0.9,
      });
      const animal = new THREE.Group();
      animal.position.set(0, 0, 1.45);
      const torso = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.34, 12, 10)), animalMat);
      torso.scale.set(0.8, 0.82, 1.45);
      torso.position.set(0, 0.72, 0);
      animal.add(torso);
      const neck = addCyl(tracker, animal, 0.17, 0.22, 0.58, 10, 0, 1.0, 0.42, animalMat);
      neck.rotation.x = -0.35;
      const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.2, 10, 8)), animalMat);
      head.scale.set(0.8, 0.9, 1.1);
      head.position.set(0, 1.25, 0.72);
      animal.add(head);
      for (const x of [-0.2, 0.2]) {
        addCyl(tracker, animal, 0.07, 0.05, 0.55, 8, x, 0.3, -0.28, animalMat);
        addCyl(tracker, animal, 0.07, 0.05, 0.55, 8, x, 0.3, 0.34, animalMat);
        if (townTheme === 'thai_village') {
          const horn = addCone(tracker, animal, 0.055, 0.36, 6, x * 1.5, 1.45, 0.65, tracker.mat({ color: '#e5d7b8', roughness: 0.88 }));
          horn.rotation.z = x > 0 ? -0.85 : 0.85;
        }
      }
      if (townTheme !== 'thai_village') {
        const maneMat = tracker.mat({ color: '#30231d', roughness: 0.95 });
        addCyl(tracker, animal, 0.1, 0.08, 0.46, 8, 0, 1.27, 0.42, maneMat);
      }
      vehicleGroup.add(animal);
    }

    if (townTheme === 'futuristic_city' || townTheme === 'fantasy_realm') {
      vehicleGroup.position.y = 0.22;
    }
    bodyGroup.position.set(0, 0.24, -0.38);
  } else if (actuallyRiding && vehicleId === 'ebike') {
    const frameMat = tracker.mat({ color: '#10b981', roughness: 0.26, metalness: 0.48 });
    addWheelPivot(0, 0.28, 0.65, 0.28, 0.14);
    addWheelPivot(0, 0.28, -0.65, 0.28, 0.14);
    addRoundedBox(tracker, vehicleGroup, 0.2, 0.16, 1.18, 0.07, 0, 0.48, 0, frameMat, 0.02);
    // Saddle & handlebar + front basket
    addRoundedBox(tracker, vehicleGroup, 0.26, 0.08, 0.32, 0.04, 0, 0.74, -0.22, darkTire, 0.01);
    addCyl(tracker, vehicleGroup, 0.045, 0.055, 0.72, 8, 0, 0.76, 0.52, frameMat);
    addRoundedBox(tracker, vehicleGroup, 0.62, 0.08, 0.12, 0.04, 0, 1.09, 0.54, darkTire, 0.01);
    addRoundedBox(tracker, vehicleGroup, 0.34, 0.2, 0.26, 0.04, 0, 0.9, 0.66, packMat, 0.015);
    const hl = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.08, 8, 6)), headLamp);
    hl.position.set(0, 0.78, 0.72);
    vehicleGroup.add(hl);
    bodyGroup.position.set(0, 0.36, -0.08);
    leftLeg.rotation.x = -0.42;
    rightLeg.rotation.x = -0.42;
    leftArm.rotation.x = -0.68;
    rightArm.rotation.x = -0.68;
  } else if (actuallyRiding && vehicleId === 'ev_scooter') {
    const frameMat = tracker.mat({ color: '#06b6d4', roughness: 0.24, metalness: 0.52 });
    addWheelPivot(0, 0.22, 0.62, 0.22, 0.14);
    addWheelPivot(0, 0.22, -0.6, 0.22, 0.14);
    addRoundedBox(tracker, vehicleGroup, 0.36, 0.11, 1.15, 0.06, 0, 0.28, 0, frameMat, 0.02);
    addCyl(tracker, vehicleGroup, 0.048, 0.06, 0.94, 8, 0, 0.78, 0.52, frameMat);
    addRoundedBox(tracker, vehicleGroup, 0.62, 0.08, 0.12, 0.04, 0, 1.24, 0.52, darkTire, 0.01);
    const hl = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.085, 8, 6)), headLamp);
    hl.position.set(0, 1.04, 0.6);
    vehicleGroup.add(hl);
    bodyGroup.position.set(0, 0.22, -0.05);
    leftArm.rotation.x = -0.62;
    rightArm.rotation.x = -0.62;
  } else if (actuallyRiding && vehicleId === 'ev_sports') {
    const carBodyMat = tracker.mat({ color: '#8b5cf6', roughness: 0.18, metalness: 0.65 });
    const cabinGlass = tracker.mat({ color: '#7dd3fc', roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.78 });
    addExtrudedVehicleHull(
      tracker,
      vehicleGroup,
      [
        [-1.32, 0.16],
        [1.34, 0.16],
        [1.36, 0.44],
        [0.82, 0.62],
        [0.34, 0.68],
        [-0.55, 0.68],
        [-1.18, 0.58],
      ],
      1.42,
      0,
      0.16,
      0,
      carBodyMat,
      0.05
    );
    // Windshield & steering wheel for open-top EV roadster
    const windshield = addRoundedBox(tracker, vehicleGroup, 1.22, 0.32, 0.08, 0.03, 0, 0.84, 0.58, cabinGlass, 0.01);
    windshield.rotation.x = -0.45;
    addRoundedBox(tracker, vehicleGroup, 0.82, 0.14, 0.68, 0.04, 0, 0.48, -0.25, darkTire, 0.01);
    const wheelRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.16, 0.03, 8, 16)), darkTire);
    wheelRing.position.set(0, 0.88, 0.36);
    wheelRing.rotation.x = 0.55;
    vehicleGroup.add(wheelRing);
    for (const hx of [-0.48, 0.48]) {
      addRoundedBox(tracker, vehicleGroup, 0.22, 0.1, 0.08, 0.03, hx, 0.42, 1.36, headLamp, 0.01);
    }
    for (const wz of [-0.84, 0.84]) {
      for (const wx of [-0.74, 0.74]) {
        addWheelPivot(wx, 0.25, wz, 0.25, 0.17);
      }
    }
    bodyGroup.position.set(0, 0.06, -0.14);
    leftLeg.rotation.x = -0.95;
    rightLeg.rotation.x = -0.95;
    leftArm.rotation.x = -0.78;
    rightArm.rotation.x = -0.78;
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
    vehicleWheels,
    isRiding: actuallyRiding,
    petGroup,
  };
}

export function buildCitizenNpcMeshes(
  tracker: IslandAssetTracker,
  citizens: CityCitizen[],
  townTheme: TownSeasonTheme = 'normal'
): CitizenRigHandle[] {
  const stylePalette = getTownStylePalette(townTheme);
  const japaneseVillage = townTheme === 'japanese_village';
  const handles: CitizenRigHandle[] = [];
  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.82 });
  const shoeMat = tracker.mat({ color: stylePalette?.timber || '#0f172a', roughness: 0.9 });
  const shadowTex = createIslandContactShadowTexture(tracker);
  const shadowMat = tracker.mat({ map: shadowTex, transparent: true, opacity: 0.42, depthWrite: false });
  const styles: Array<'short' | 'bob' | 'ponytail' | 'cap'> = stylePalette
    ? ['bob', 'short', 'ponytail', 'short']
    : ['bob', 'short', 'ponytail', 'cap'];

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

    const outfitMat = tracker.mat({
      color: stylePalette
        ? stylePalette.clothColors[idx % stylePalette.clothColors.length]
        : citizen.avatarColor || '#0ea5e9',
      roughness: 0.9,
    });
    const collarMat = tracker.mat({ color: stylePalette?.accent || '#ffffff', roughness: 0.9 });
    const legMat = tracker.mat({ color: stylePalette?.timber || '#334155', roughness: 0.9 });
    const hairMat = tracker.mat({
      color: stylePalette?.hair || citizen.hairColor || '#1e293b',
      roughness: 0.9,
    });

    const makeLeg = (lx: number) => {
      const p = new THREE.Group();
      p.position.set(lx, 0.54, 0);
      addCyl(tracker, p, 0.09, 0.078, 0.42, 12, 0, -0.21, 0, legMat);
      addRoundedBox(tracker, p, 0.16, 0.09, 0.24, 0.04, 0, -0.46, 0.03, shoeMat, 0.01);
      root.add(p);
      return p;
    };
    const leftLeg = makeLeg(-0.11);
    const rightLeg = makeLeg(0.11);

    addCyl(tracker, root, 0.22, 0.19, 0.6, 12, 0, 0.85, 0, outfitMat);
    if (stylePalette) {
      const sash = tracker.mat({ color: idx % 2 === 0 ? stylePalette.accent : stylePalette.roof, roughness: 0.9 });
      if (japaneseVillage || townTheme === 'thai_village' || townTheme === 'chinese_village') {
        addRoundedBox(tracker, root, 0.43, 0.16, 0.27, 0.05, 0, 0.72, 0, sash, 0.02);
        for (const side of [-1, 1]) {
          const sleeve = addRoundedBox(tracker, root, 0.27, 0.22, 0.22, 0.05, side * 0.3, 1.06, 0, outfitMat, 0.025);
          sleeve.rotation.z = side * -0.08;
        }
        const collar = addRoundedBox(tracker, root, 0.08, 0.44, 0.06, 0.02, 0.015, 0.93, 0.2, collarMat, 0.01);
        collar.rotation.z = 0.18;
      } else {
        addRoundedBox(tracker, root, 0.46, 0.56, 0.13, 0.04, 0, 0.88, 0.12, outfitMat, 0.025);
        addRoundedBox(tracker, root, 0.46, 0.13, 0.26, 0.03, 0, 0.72, 0, sash, 0.02);
        if (townTheme === 'futuristic_city') {
          const glow = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.4 });
          addRoundedBox(tracker, root, 0.38, 0.045, 0.06, 0.01, 0, 0.92, 0.2, glow, 0.01);
        }
      }
    }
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

    buildSculptedCharacterHead(tracker, root, 1.44, 0.15, skinMat, hairMat, styles[idx % styles.length]);
    if (stylePalette) {
      const hatY = 1.62;
      const hatMat = tracker.mat({ color: stylePalette.timber, roughness: 0.9 });
      if (townTheme === 'japanese_village' || townTheme === 'thai_village') {
        addCyl(tracker, root, 0.23, 0.23, 0.045, 12, 0, hatY, 0, hatMat);
        if (townTheme === 'thai_village') addCone(tracker, root, 0.2, 0.2, 10, 0, hatY + 0.11, 0, hatMat);
      } else if (townTheme === 'cowboy_town' || townTheme === 'pirate_village') {
        addCyl(tracker, root, 0.27, 0.27, 0.05, 12, 0, hatY, 0, hatMat);
        addCyl(tracker, root, 0.15, 0.19, 0.18, 10, 0, hatY + 0.11, 0, hatMat);
      } else if (townTheme === 'chinese_village' || townTheme === 'medieval_town') {
        addCyl(tracker, root, 0.19, 0.2, 0.1, 12, 0, hatY, 0, hatMat);
      } else if (townTheme === 'fantasy_realm') {
        const gem = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.08, 0)), tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.4 }));
        gem.position.set(0, hatY + 0.1, 0.14);
        root.add(gem);
      } else if (townTheme === 'futuristic_city') {
        const visor = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.3 });
        addRoundedBox(tracker, root, 0.34, 0.07, 0.08, 0.02, 0, 1.47, 0.15, visor, 0.02);
      }
    }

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
    color: preview ? '#38bdf8' : '#cbd5e1',
    roughness: 0.84,
    metalness: 0.04,
    transparent: preview,
    opacity: preview ? 0.65 : 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const curbMat = tracker.mat({
    color: preview ? '#0284c7' : '#78716c',
    roughness: 0.88,
    transparent: preview,
    opacity: preview ? 0.72 : 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  if (points.length === 1) {
    const p = points[0];
    const py = groundHeightAt(p.x, p.z);
    addCyl(tracker, g, 1.35, 1.45, 0.14, 14, p.x, py + 0.07, p.z, roadMat, !preview);
    return g;
  }

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const py = groundHeightAt(p.x, p.z);
    addCyl(tracker, g, 1.28, 1.32, 0.12, 12, p.x, py + 0.07, p.z, roadMat, false);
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

    addRoundedBox(tracker, segGroup, 2.55, 0.12, len + 0.9, 0.2, 0, 0, 0, roadMat, 0.02, false, !preview);
    addBox(tracker, segGroup, 0.22, 0.15, len + 0.8, -1.28, 0.02, 0, curbMat, !preview, !preview);
    addBox(tracker, segGroup, 0.22, 0.15, len + 0.8, 1.28, 0.02, 0, curbMat, !preview, !preview);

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
      roughness: opts?.roughness ?? 0.68,
      emissive: tintColor || opts?.emissive,
      emissiveIntensity: preview ? 0.25 : opts?.emissiveIntensity ?? 0,
      transparent: preview,
      opacity: preview ? 0.62 : 1,
    });

  if (!preview) {
    const shadowTex = createIslandContactShadowTexture(tracker);
    const contact = new THREE.Mesh(
      tracker.trackGeo(new THREE.PlaneGeometry(4.4, 4.4)),
      tracker.mat({ map: shadowTex, transparent: true, opacity: 0.36, depthWrite: false })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.025;
    g.add(contact);
  }

  const baseStone = makeMat('#cbd5e1', { roughness: 0.82 });
  const warmTimber = makeMat('#9a5b2d', { roughness: 0.74 });
  const darkTimber = makeMat('#5c3419', { roughness: 0.8 });
  const creamWall = makeMat('#fef3c7', { roughness: 0.65 });
  const whiteWall = makeMat('#f8fafc', { roughness: 0.62 });
  const glassPane = makeMat('#fde68a', { roughness: 0.2, emissive: '#f59e0b', emissiveIntensity: 0.28 });
  const coolGlassPane = makeMat('#7dd3fc', { roughness: 0.16, emissive: '#38bdf8', emissiveIntensity: 0.2 });
  const roofTerra = makeMat('#dc2626', { roughness: 0.56 });
  const roofSlate = makeMat('#334155', { roughness: 0.52 });
  const leafGreen = makeMat('#22c55e', { roughness: 0.72 });
  const leafDeep = makeMat('#15803d', { roughness: 0.76 });
  const lanternGlow = makeMat('#fef08a', { roughness: 0.24, emissive: '#f59e0b', emissiveIntensity: 0.58 });
  if (!preview && lampCollector) {
    lampCollector.push(glassPane, coolGlassPane, lanternGlow);
  }

  const bp: TownBuildingBlueprintId = item.blueprintId;

  if (bp === 'cozy_cottage') {
    addRoundedBox(tracker, g, 3.4, 0.22, 3.2, 0.2, 0, 0.11, 0, baseStone, 0.03, !preview);
    addRoundedBox(tracker, g, 1.15, 0.14, 0.55, 0.08, 0, 0.07, 1.65, baseStone, 0.02, !preview);
    const storyH = lv === 1 ? 1.55 : lv === 2 ? 2.4 : 3.2;
    addRoundedBox(tracker, g, 2.75, storyH, 2.45, 0.16, 0, 0.22 + storyH * 0.5, 0, creamWall, 0.04, !preview);
    for (const cx of [-1.34, 1.34]) {
      for (const cz of [-1.18, 1.18]) {
        addCyl(tracker, g, 0.11, 0.12, storyH + 0.08, 8, cx, 0.22 + storyH * 0.5, cz, warmTimber, !preview);
      }
    }
    const roofY = 0.22 + storyH;
    addGablePrism(tracker, g, 3.3, 1.25, 2.95, 0, roofY - 0.05, 0, roofTerra, 0.05);
    addRoundedBox(tracker, g, 0.44, 1.2, 0.44, 0.06, 0.85, roofY + 0.72, -0.55, roofSlate, 0.02, !preview);
    if (!preview) {
      const smokeMat = makeMat('#f1f5f9', { roughness: 0.95 });
      const s1 = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 6)), smokeMat);
      s1.position.set(0.85, roofY + 1.52, -0.55);
      g.add(s1);
    }
    addRoundedBox(tracker, g, 0.65, 1.05, 0.16, 0.08, 0, 0.76, 1.24, darkTimber, 0.02, !preview);
    const lanternOrb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.13, 8, 8)), lanternGlow);
    lanternOrb.position.set(0.45, 1.12, 1.32);
    g.add(lanternOrb);
    addRoundedBox(tracker, g, 0.55, 0.55, 0.14, 0.06, -0.78, 1.1, 1.24, glassPane, 0.02, false);
    addRoundedBox(tracker, g, 0.55, 0.55, 0.14, 0.06, 0.78, 1.1, 1.24, glassPane, 0.02, false);
    addRoundedBox(tracker, g, 0.66, 0.2, 0.24, 0.06, -0.78, 0.72, 1.32, leafGreen, 0.02, !preview);
    addRoundedBox(tracker, g, 0.66, 0.2, 0.24, 0.06, 0.78, 0.72, 1.32, leafGreen, 0.02, !preview);
    if (lv >= 2) {
      addRoundedBox(tracker, g, 0.55, 0.5, 0.14, 0.06, -0.65, 2.15, 1.24, glassPane, 0.02, false);
      addRoundedBox(tracker, g, 0.55, 0.5, 0.14, 0.06, 0.65, 2.15, 1.24, glassPane, 0.02, false);
    }
  } else if (bp === 'bakery_cafe') {
    const awningPink = makeMat('#f43f5e', { roughness: 0.55 });
    const awningCream = makeMat('#fde68a', { roughness: 0.58 });
    addRoundedBox(tracker, g, 3.6, 0.22, 3.4, 0.22, 0, 0.11, 0, baseStone, 0.03, !preview);
    const bodyH = 1.6 + (lv - 1) * 0.85;
    addRoundedBox(tracker, g, 3.05, bodyH, 2.65, 0.24, 0, 0.22 + bodyH * 0.5, -0.1, makeMat('#fed7aa'), 0.05, !preview);
    addRoundedBox(tracker, g, 2.1, 0.78, 0.14, 0.08, 0, 0.9, 1.24, glassPane, 0.02, false);
    for (let s = -2; s <= 2; s++) {
      const strip = addRoundedBox(
        tracker,
        g,
        0.58,
        0.2,
        0.92,
        0.06,
        s * 0.58,
        1.48,
        1.5,
        Math.abs(s) % 2 === 0 ? awningPink : awningCream,
        0.02,
        !preview
      );
      strip.rotation.x = 0.22;
    }
    addRoundedBox(tracker, g, 3.3, 0.32, 2.9, 0.24, 0, 0.22 + bodyH + 0.16, -0.1, roofTerra, 0.04, !preview);
    addCyl(tracker, g, 0.38, 0.32, 0.62, 14, 0, 0.22 + bodyH + 0.62, 0.2, whiteWall, !preview);
    addCyl(tracker, g, 0.28, 0.28, 0.06, 12, 0, 0.22 + bodyH + 0.94, 0.2, darkTimber, !preview);
    if (lv >= 2) {
      addCyl(tracker, g, 0.36, 0.36, 0.08, 12, -1.05, 0.65, 1.55, whiteWall, !preview);
      addCyl(tracker, g, 0.36, 0.36, 0.08, 12, 1.05, 0.65, 1.55, whiteWall, !preview);
    }
  } else if (bp === 'market_stall') {
    const canopyMint = makeMat('#10b981', { roughness: 0.56 });
    const canopyGold = makeMat('#f59e0b', { roughness: 0.56 });
    addRoundedBox(tracker, g, 2.75, 0.18, 2.45, 0.18, 0, 0.09, 0, baseStone, 0.02, !preview);
    addRoundedBox(tracker, g, 2.2, 0.78, 1.25, 0.12, 0, 0.57, -0.1, warmTimber, 0.03, !preview);
    for (const px of [-0.98, 0.98]) {
      for (const pz of [-0.65, 0.55]) {
        addCyl(tracker, g, 0.08, 0.1, 1.95, 8, px, 1.15, pz, darkTimber, !preview);
      }
    }
    const roofH = 1.95 + (lv - 1) * 0.45;
    addGablePrism(tracker, g, 2.65, 0.68, 1.95, 0, roofH, -0.05, canopyMint, 0.04);
    const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), lanternGlow);
    orb.position.set(0, roofH - 0.18, 0.42);
    g.add(orb);
    addCyl(tracker, g, 0.22, 0.18, 0.26, 10, -0.55, 1.1, 0, makeMat('#f97316'), !preview);
    addCyl(tracker, g, 0.22, 0.18, 0.26, 10, 0.05, 1.1, 0, canopyGold, !preview);
    addCyl(tracker, g, 0.22, 0.18, 0.26, 10, 0.62, 1.1, 0, makeMat('#ef4444'), !preview);
  } else if (bp === 'townhouse_apt') {
    const brickTone = makeMat('#e11d48', { roughness: 0.68 });
    const trimMat = makeMat('#f1f5f9', { roughness: 0.58 });
    const floors = lv + 1;
    const totalH = floors * 1.15;
    addRoundedBox(tracker, g, 3.9, 0.24, 3.6, 0.25, 0, 0.12, 0, baseStone, 0.03, !preview);
    addRoundedBox(tracker, g, 3.3, totalH, 2.85, 0.24, 0, 0.24 + totalH * 0.5, 0, brickTone, 0.05, !preview);
    for (let fl = 0; fl < floors; fl++) {
      const fy = 0.24 + fl * 1.15 + 0.62;
      for (const wx of [-1.0, 0, 1.0]) {
        addRoundedBox(tracker, g, 0.52, 0.56, 0.14, 0.06, wx, fy, 1.44, glassPane, 0.02, false);
      }
      addRoundedBox(tracker, g, 3.44, 0.12, 3.0, 0.18, 0, 0.24 + (fl + 1) * 1.15, 0, trimMat, 0.02, !preview);
    }
    addGablePrism(tracker, g, 3.45, 0.95, 2.95, 0, 0.24 + totalH, 0, roofSlate, 0.04);
  } else if (bp === 'tech_studio') {
    const cyanNeon = makeMat('#06b6d4', { roughness: 0.28, emissive: '#06b6d4', emissiveIntensity: 0.45 });
    if (!preview && lampCollector) {
      lampCollector.push(cyanNeon);
    }
    const studioH = 1.9 + (lv - 1) * 1.05;
    addRoundedBox(tracker, g, 3.8, 0.24, 3.6, 0.3, 0, 0.12, 0, baseStone, 0.03, !preview);
    addRoundedBox(tracker, g, 3.2, studioH, 2.9, 0.34, 0, 0.24 + studioH * 0.5, 0, whiteWall, 0.05, !preview);
    addRoundedBox(tracker, g, 2.6, studioH * 0.72, 0.16, 0.14, 0, 0.24 + studioH * 0.52, 1.46, coolGlassPane, 0.02, false);
    addRoundedBox(tracker, g, 3.35, 0.18, 3.05, 0.3, 0, 0.24 + studioH + 0.08, 0, cyanNeon, 0.02, false);
    addCyl(tracker, g, 0.07, 0.11, 1.2 + lv * 0.35, 8, 0.9, 0.24 + studioH + 0.7, -0.5, roofSlate, !preview);
    addRoundedBox(tracker, g, 1.3, 0.12, 0.95, 0.06, -0.55, 0.24 + studioH + 0.35, -0.25, makeMat('#1d4ed8'), 0.02, !preview);
  } else if (bp === 'flower_plaza') {
    const petalPink = makeMat('#ec4899', { roughness: 0.62 });
    const petalYellow = makeMat('#facc15', { roughness: 0.62 });
    const fountainWater = makeMat('#38bdf8', { roughness: 0.12, emissive: '#0ea5e9', emissiveIntensity: 0.28 });
    addCyl(tracker, g, 1.75, 1.85, 0.22, 24, 0, 0.11, 0, baseStone, !preview);
    addCyl(tracker, g, 0.95, 1.02, 0.48, 20, 0, 0.46, 0, whiteWall, !preview);
    addCyl(tracker, g, 0.8, 0.8, 0.14, 18, 0, 0.72, 0, fountainWater, false);
    addCyl(tracker, g, 0.24, 0.32, 0.7 + lv * 0.32, 14, 0, 0.9 + lv * 0.15, 0, whiteWall, !preview);
    if (lv >= 2) {
      const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 10, 8)), lanternGlow);
      orb.position.set(0, 1.35 + lv * 0.32, 0);
      g.add(orb);
    }
    for (const fx of [-1.15, 1.15]) {
      for (const fz of [-1.15, 1.15]) {
        const bush = new THREE.Mesh(tracker.trackGeo(createOrganicCrownGeometry(0.36, 1, 19)), leafDeep);
        bush.position.set(fx, 0.42, fz);
        g.add(bush);
        const flower = new THREE.Mesh(
          tracker.trackGeo(new THREE.SphereGeometry(0.16, 8, 6)),
          fx * fz > 0 ? petalPink : petalYellow
        );
        flower.position.set(fx, 0.7, fz);
        g.add(flower);
      }
    }
  } else if (bp === 'voxel_tree') {
    const trunkH = 1.3 + (lv - 1) * 0.35;
    addCyl(tracker, g, 0.18, 0.28, trunkH, 10, 0, trunkH * 0.5, 0, darkTimber, !preview);
    const canopyMat = lv === 3 ? makeMat('#f472b6', { roughness: 0.74 }) : leafGreen;
    const crown1 = new THREE.Mesh(tracker.trackGeo(createOrganicCrownGeometry(0.92 + lv * 0.12, 1, 61)), canopyMat);
    crown1.position.set(0, trunkH + 0.45, 0);
    crown1.castShadow = !preview;
    g.add(crown1);
    const crown2 = new THREE.Mesh(
      tracker.trackGeo(createOrganicCrownGeometry(0.68 + lv * 0.1, 1, 67)),
      lv === 3 ? makeMat('#fbcfe8') : leafDeep
    );
    crown2.position.set(0.28, trunkH + 0.95, -0.2);
    crown2.castShadow = !preview;
    g.add(crown2);
  } else if (bp === 'vintage_lamp') {
    const ironMat = makeMat('#1e293b', { roughness: 0.42 });
    addCyl(tracker, g, 0.24, 0.32, 0.32, 12, 0, 0.16, 0, baseStone, !preview);
    addCyl(tracker, g, 0.08, 0.12, 2.15 + lv * 0.35, 10, 0, 1.25 + lv * 0.15, 0, ironMat, !preview);
    const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.26, 12, 10)), lanternGlow);
    orb.position.set(0, 2.4 + lv * 0.35, 0);
    g.add(orb);
    addCone(tracker, g, 0.34, 0.24, 12, 0, 2.68 + lv * 0.35, 0, ironMat);
  } else {
    // park_bench
    addRoundedBox(tracker, g, 1.85, 0.14, 0.95, 0.1, 0, 0.07, 0, baseStone, 0.02, !preview);
    addRoundedBox(tracker, g, 1.55, 0.16, 0.56, 0.06, 0, 0.46, 0.05, warmTimber, 0.02, !preview);
    addRoundedBox(tracker, g, 1.55, 0.44, 0.14, 0.05, 0, 0.76, -0.2, warmTimber, 0.02, !preview);
    addCyl(tracker, g, 0.08, 0.1, 0.4, 8, -0.68, 0.28, 0.05, roofSlate, !preview);
    addCyl(tracker, g, 0.08, 0.1, 0.4, 8, 0.68, 0.28, 0.05, roofSlate, !preview);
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
  scale = 1,
  townTheme: TownSeasonTheme = 'normal'
): CheckedInStudentRigHandle {
  const stylePalette = getTownStylePalette(townTheme);
  const japaneseVillage = townTheme === 'japanese_village';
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

  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.82 });
  const shirtMat = tracker.mat({ color: stylePalette?.accent || '#ffffff', roughness: 0.9 });
  const vestMat = tracker.mat({
    color: stylePalette
      ? stylePalette.clothColors[0]
      : profile.outfitColor || '#2563eb',
    roughness: 0.9,
  });
  const pantsMat = tracker.mat({ color: stylePalette?.timber || '#1e293b', roughness: 0.9 });
  const shoeMat = tracker.mat({ color: stylePalette?.timber || '#0f172a', roughness: 0.9 });
  const hairMat = tracker.mat({
    color: stylePalette?.hair || profile.hairColor || '#1e293b',
    roughness: 0.9,
  });
  const packMat = tracker.mat({
    color: stylePalette?.roof || (profile.status === 'late' ? '#d97706' : '#0ea5e9'),
    roughness: 0.9,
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

  // Theme-adapted student outfit, backpack, and check-in badge
  addRoundedBox(tracker, bodyGroup, 0.38, 0.54, 0.25, 0.06, 0, 0.78, 0, vestMat, 0.02);
  addCyl(tracker, bodyGroup, 0.12, 0.15, 0.09, 10, 0, 1.08, 0, shirtMat);
  addRoundedBox(tracker, bodyGroup, japaneseVillage ? 0.32 : 0.28, 0.36, 0.14, 0.04, 0, 0.8, -0.17, packMat, 0.02);
  if (stylePalette) {
    const trimMat = tracker.mat({ color: stylePalette.accent, roughness: 0.9 });
    const collar = addRoundedBox(tracker, bodyGroup, 0.44, 0.1, 0.28, 0.03, 0, 1.02, 0.04, trimMat, 0.015);
    collar.rotation.x = -0.2;
    if (japaneseVillage || townTheme === 'thai_village' || townTheme === 'chinese_village') {
      addRoundedBox(tracker, bodyGroup, 0.42, 0.12, 0.26, 0.03, 0, 0.68, 0, trimMat, 0.02);
    }
    if (townTheme === 'futuristic_city') {
      const glowMat = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.45 });
      addRoundedBox(tracker, bodyGroup, 0.34, 0.05, 0.04, 0.01, 0, 0.88, 0.14, glowMat, 0.01);
    }
    for (const x of [-0.1, 0.1]) {
      const button = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.025, 6, 6)), badgeMat);
      button.position.set(x, 0.86, 0.14);
      bodyGroup.add(button);
    }
  }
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
    0.16,
    skinMat,
    hairMat,
    hairStyles[hash % hairStyles.length]
  );
  if (stylePalette && townTheme !== 'normal') {
    const headwearMat = tracker.mat({ color: stylePalette.timber, roughness: 0.9 });
    const hatY = 0.48;
    if (townTheme === 'thai_village' || japaneseVillage) {
      addCyl(tracker, headGroup, 0.24, 0.24, 0.04, 12, 0, hatY, 0, headwearMat);
      if (townTheme === 'thai_village') addCone(tracker, headGroup, 0.18, 0.18, 10, 0, hatY + 0.1, 0, headwearMat);
    } else if (townTheme === 'cowboy_town' || townTheme === 'pirate_village') {
      addCyl(tracker, headGroup, 0.28, 0.28, 0.04, 12, 0, hatY, 0, headwearMat);
      addCyl(tracker, headGroup, 0.16, 0.19, 0.17, 10, 0, hatY + 0.1, 0, headwearMat);
    } else if (townTheme === 'chinese_village' || townTheme === 'medieval_town') {
      addCyl(tracker, headGroup, 0.2, 0.2, 0.09, 10, 0, hatY, 0, headwearMat);
    } else if (townTheme === 'fantasy_realm') {
      const gemMat = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.45 });
      const gem = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.08)), gemMat);
      gem.position.set(0, hatY + 0.1, 0.14);
      headGroup.add(gem);
    } else if (townTheme === 'futuristic_city') {
      const visorMat = tracker.mat({ color: stylePalette.accent, emissive: stylePalette.accent, emissiveIntensity: 0.3 });
      addRoundedBox(tracker, headGroup, 0.34, 0.07, 0.08, 0.02, 0, 0.16, 0.15, visorMat, 0.02);
    }
  }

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

function createHouseSignpostMesh(
  tracker: IslandAssetTracker,
  labelText: string,
  accentHex: string
): THREE.Group {
  const signGroup = new THREE.Group();
  const postMat = tracker.mat({ color: '#78350f', roughness: 0.78 });
  const frameMat = tracker.mat({ color: accentHex || '#f59e0b', roughness: 0.45 });

  // Double wooden posts + angled nameplate plaque
  addCyl(tracker, signGroup, 0.06, 0.075, 1.15, 8, -0.68, 0.58, 0, postMat);
  addCyl(tracker, signGroup, 0.06, 0.075, 1.15, 8, 0.68, 0.58, 0, postMat);
  addRoundedBox(tracker, signGroup, 1.62, 0.62, 0.12, 0.05, 0, 1.05, 0, frameMat, 0.02);

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#fffbeb';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = accentHex || '#d97706';
      ctx.lineWidth = 12;
      ctx.strokeRect(10, 10, 492, 172);
      ctx.fillStyle = '#2c2218';
      ctx.font = 'bold 48px "Noto Sans Thai", "Prompt", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(labelText.slice(0, 22), 256, 98);
    }
    const tex = tracker.trackTex(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    const plaqueMat = tracker.mat({ map: tex, roughness: 0.42 });
    addBox(tracker, signGroup, 1.48, 0.5, 0.04, 0, 1.05, 0.075, plaqueMat, false, false);
    addBox(tracker, signGroup, 1.48, 0.5, 0.04, 0, 1.05, -0.075, plaqueMat, false, false);
  }

  return signGroup;
}

function buildHouseExteriorDecorMeshes(
  tracker: IslandAssetTracker,
  decorIds: ExteriorDecorId[],
  options?: {
    lampCollector?: THREE.MeshStandardMaterial[];
    roofY?: number;
    houseCenterOffsetX?: number;
    houseCenterOffsetZ?: number;
    yardScale?: number;
  }
): THREE.Group {
  const g = new THREE.Group();
  const s = options?.yardScale ?? 1;
  const cx = options?.houseCenterOffsetX ?? 0;
  const cz = options?.houseCenterOffsetZ ?? 0;
  const roofY = options?.roofY ?? 2.85;
  const set = new Set<ExteriorDecorId>(decorIds);

  const whiteFenceMat = tracker.mat({ color: '#f8fafc', roughness: 0.62 });
  const warmWoodMat = tracker.mat({ color: '#a16207', roughness: 0.76 });
  const terraMat = tracker.mat({ color: '#c2410c', roughness: 0.74 });
  const leafMat = tracker.mat({ color: '#16a34a', roughness: 0.72 });
  const flowerPink = tracker.mat({ color: '#ec4899', roughness: 0.55 });
  const flowerGold = tracker.mat({ color: '#facc15', roughness: 0.55 });
  const ironMat = tracker.mat({ color: '#1e293b', roughness: 0.45, metalness: 0.4 });
  const lanternGlow = tracker.mat({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.68,
    roughness: 0.25,
  });
  options?.lampCollector?.push(lanternGlow);

  if (set.has('wooden_fence')) {
    const fw = 3.2 * s;
    const fz = 2.85 * s;
    for (let x = -fw; x <= fw + 0.05; x += 0.95 * s) {
      if (Math.abs(x) < 0.85 * s) continue; // front gate opening
      addRoundedBox(tracker, g, 0.14, 0.68, 0.12, 0.03, x, 0.36, fz, whiteFenceMat, 0.02);
    }
    addBox(tracker, g, fw - 0.85 * s, 0.1, 0.08, -fw * 0.5 - 0.42 * s, 0.48, fz, whiteFenceMat);
    addBox(tracker, g, fw - 0.85 * s, 0.1, 0.08, fw * 0.5 + 0.42 * s, 0.48, fz, whiteFenceMat);
    for (const sx of [-fw, fw]) {
      for (let z = -fz + 0.6; z <= fz - 0.4; z += 1.05 * s) {
        addRoundedBox(tracker, g, 0.12, 0.68, 0.14, 0.03, sx, 0.36, z, whiteFenceMat, 0.02);
      }
      addBox(tracker, g, 0.08, 0.1, fz * 1.9, sx, 0.48, 0, whiteFenceMat);
    }
  }

  if (set.has('flower_garden')) {
    for (const fx of [-1.55 * s, 1.55 * s]) {
      const fz = 2.15 * s;
      addRoundedBox(tracker, g, 1.18, 0.28, 0.52, 0.06, fx, 0.16, fz, terraMat, 0.02);
      for (let b = -1; b <= 1; b++) {
        const bush = new THREE.Mesh(
          tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 6)),
          leafMat
        );
        bush.position.set(fx + b * 0.32, 0.36, fz);
        g.add(bush);
        const petal = new THREE.Mesh(
          tracker.trackGeo(new THREE.SphereGeometry(0.11, 7, 6)),
          b % 2 === 0 ? flowerPink : flowerGold
        );
        petal.position.set(fx + b * 0.32, 0.5, fz);
        g.add(petal);
      }
    }
  }

  if (set.has('garden_lantern')) {
    for (const lx of [-2.45 * s, 2.45 * s]) {
      const lz = 2.35 * s;
      addCyl(tracker, g, 0.08, 0.12, 1.55, 10, lx, 0.78, lz, ironMat);
      const orb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), lanternGlow);
      orb.position.set(lx, 1.68, lz);
      g.add(orb);
      addCone(tracker, g, 0.28, 0.2, 10, lx, 1.88, lz, ironMat);
    }
  }

  if (set.has('pet_kennel')) {
    const kx = -2.25 * s;
    const kz = 0.85 * s;
    const roofCoral = tracker.mat({ color: '#ea580c', roughness: 0.55 });
    const darkDoor = tracker.mat({ color: '#1e293b', roughness: 0.85 });
    addRoundedBox(tracker, g, 0.92, 0.72, 1.0, 0.08, kx, 0.38, kz, warmWoodMat, 0.02);
    addGablePrism(tracker, g, 1.08, 0.45, 1.12, kx, 0.72, kz, roofCoral, 0.03);
    addRoundedBox(tracker, g, 0.36, 0.42, 0.08, 0.06, kx, 0.28, kz + 0.49, darkDoor, 0.01);
  }

  if (set.has('swing_bench')) {
    const sx = 2.4 * s;
    const sz = 0.35 * s;
    addCyl(tracker, g, 0.07, 0.08, 1.72, 8, sx - 0.68, 0.86, sz, warmWoodMat);
    addCyl(tracker, g, 0.07, 0.08, 1.72, 8, sx + 0.68, 0.86, sz, warmWoodMat);
    addBox(tracker, g, 1.58, 0.12, 0.14, sx, 1.7, sz, warmWoodMat);
    addRoundedBox(tracker, g, 1.08, 0.12, 0.48, 0.04, sx, 0.58, sz, flowerGold, 0.02);
    addRoundedBox(tracker, g, 1.08, 0.38, 0.1, 0.04, sx, 0.82, sz - 0.2, flowerGold, 0.02);
  }

  if (set.has('arch_gate')) {
    const gz = 3.05 * s;
    addCyl(tracker, g, 0.1, 0.12, 2.05, 8, -1.05 * s, 1.02, gz, warmWoodMat);
    addCyl(tracker, g, 0.1, 0.12, 2.05, 8, 1.05 * s, 1.02, gz, warmWoodMat);
    const arch = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(1.05 * s, 0.14, 10, 22, Math.PI)),
      leafMat
    );
    arch.position.set(0, 2.02, gz);
    g.add(arch);
    for (const bx of [-0.7 * s, 0, 0.7 * s]) {
      const bloom = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.14, 8, 6)), flowerPink);
      bloom.position.set(bx, 2.02 + Math.sqrt(Math.max(0, 1.05 * s * (1.05 * s) - bx * bx)), gz);
      g.add(bloom);
    }
  }

  if (set.has('front_fountain')) {
    const fx = 0.0;
    const fz = 3.45 * s;
    const marbleMat = tracker.mat({ color: '#f1f5f9', roughness: 0.34, metalness: 0.08 });
    const waterMat = tracker.mat({
      color: '#38bdf8',
      roughness: 0.12,
      emissive: '#0ea5e9',
      emissiveIntensity: 0.3,
    });
    addCyl(tracker, g, 0.92, 1.0, 0.28, 20, fx, 0.16, fz, marbleMat);
    addCyl(tracker, g, 0.78, 0.78, 0.08, 18, fx, 0.3, fz, waterMat, false);
    addCyl(tracker, g, 0.18, 0.24, 0.65, 12, fx, 0.52, fz, marbleMat);
    const sprayOrb = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.15, 10, 8)), waterMat);
    sprayOrb.position.set(fx, 0.94, fz);
    g.add(sprayOrb);
  }

  if (set.has('solar_roof')) {
    const solarGlass = tracker.mat({
      color: '#1e3a8a',
      metalness: 0.72,
      roughness: 0.16,
      emissive: '#1d4ed8',
      emissiveIntensity: 0.22,
    });
    const frameMat = tracker.mat({ color: '#cbd5e1', metalness: 0.6, roughness: 0.32 });
    for (const px of [-0.75, 0.75]) {
      const panel = addRoundedBox(tracker, g, 1.15, 0.08, 1.35, 0.03, cx + px, roofY + 0.16, cz, solarGlass, 0.02);
      panel.rotation.x = 0.24;
      const trim = addRoundedBox(tracker, g, 1.22, 0.05, 1.42, 0.02, cx + px, roofY + 0.13, cz, frameMat, 0.01);
      trim.rotation.x = 0.24;
    }
  }

  return g;
}

function createHonorTrophyStandMesh(
  tracker: IslandAssetTracker,
  tier: SchoolHonorBadgeTier | undefined,
  contestWinnerRank?: number | null,
  lampCollector?: THREE.MeshStandardMaterial[]
): THREE.Group | null {
  const effectiveTier = tier && tier !== 'none' ? tier : null;
  if (!effectiveTier && !contestWinnerRank) return null;

  const g = new THREE.Group();
  const marbleMat = tracker.mat({ color: '#f8fafc', roughness: 0.32, metalness: 0.1 });
  const darkBaseMat = tracker.mat({ color: '#1e293b', roughness: 0.55 });

  // Tiered marble plinth + column
  addRoundedBox(tracker, g, 0.88, 0.18, 0.88, 0.06, 0, 0.09, 0, darkBaseMat, 0.02);
  addCyl(tracker, g, 0.34, 0.4, 0.32, 14, 0, 0.34, 0, marbleMat);

  if (effectiveTier) {
    const colorHex =
      effectiveTier === 'merit_gold'
        ? '#facc15'
        : effectiveTier === 'homework_champion'
          ? '#6366f1'
          : '#10b981';
    const emissiveHex =
      effectiveTier === 'merit_gold'
        ? '#f59e0b'
        : effectiveTier === 'homework_champion'
          ? '#4f46e5'
          : '#059669';
    const crestMat = tracker.mat({
      color: colorHex,
      emissive: emissiveHex,
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.45,
    });
    lampCollector?.push(crestMat);

    addCyl(tracker, g, 0.12, 0.18, 0.62, 10, 0, 0.78, 0, marbleMat);
    const orb = new THREE.Mesh(
      tracker.trackGeo(new THREE.OctahedronGeometry(0.28, 0)),
      crestMat
    );
    orb.position.set(0, 1.32, 0);
    orb.castShadow = true;
    g.add(orb);

    const halo = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(0.38, 0.04, 8, 20)),
      crestMat
    );
    halo.position.set(0, 1.32, 0);
    halo.rotation.x = Math.PI * 0.25;
    g.add(halo);
  }

  if (contestWinnerRank) {
    const crownHex =
      contestWinnerRank === 1
        ? '#fbbf24'
        : contestWinnerRank === 2
          ? '#cbd5e1'
          : '#d97706';
    const crownMat = tracker.mat({
      color: crownHex,
      emissive: crownHex,
      emissiveIntensity: 0.45,
      metalness: 0.6,
      roughness: 0.24,
    });
    lampCollector?.push(crownMat);
    const offsetY = effectiveTier ? 1.84 : 0.74;
    addCyl(tracker, g, 0.28, 0.22, 0.18, 8, 0, offsetY, 0, crownMat);
    const gem = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.11, 8, 6)),
      tracker.mat({ color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.7, roughness: 0.2 })
    );
    gem.position.set(0, offsetY + 0.16, 0);
    g.add(gem);
  }

  return g;
}

export function buildPlayerLifestyleExteriorLayer(
  tracker: IslandAssetTracker,
  params: {
    ownerNameTh: string;
    houseColorHex: string;
    homeId: CityHomeId;
    exteriorDecorIds: ExteriorDecorId[];
    honorBadgeTier?: SchoolHonorBadgeTier;
    contestWinnerRank?: number | null;
    lampCollector?: THREE.MeshStandardMaterial[];
  }
): THREE.Group {
  const lm = LANDMARK_MAP.lifestyle;
  const g = new THREE.Group();
  g.position.set(lm.x, groundHeightAt(lm.x, lm.z), lm.z);

  const tierScale: Record<CityHomeId, number> = {
    dorm: 1,
    condo: 1.32,
    garden_villa: 1.62,
    penthouse: 1.95,
  };
  const hScale = tierScale[params.homeId || 'dorm'];
  const hTotal = 2.4 * hScale;

  // Color banner trim wrapping around player's villa roof matching their chosen paint
  const accentMat = tracker.mat({ color: params.houseColorHex || '#7c3aed', roughness: 0.36 });
  addRoundedBox(tracker, g, 4.72, 0.22, 4.12, 0.45, -0.9, hTotal + 0.42, -0.6, accentMat, 0.05);

  // Explicit 3D wooden nameplate signpost reading "บ้านของ [ชื่อ]"
  const shortOwner = params.ownerNameTh.split(' ')[0] || params.ownerNameTh || 'ฉัน';
  const sign = createHouseSignpostMesh(tracker, `บ้านของ ${shortOwner}`, params.houseColorHex);
  sign.position.set(-3.0, 0.18, 3.35);
  sign.rotation.y = 0.22;
  g.add(sign);

  // School Honor Stand / Top-3 Contest Crown in front yard
  const honorStand = createHonorTrophyStandMesh(
    tracker,
    params.honorBadgeTier,
    params.contestWinnerRank,
    params.lampCollector
  );
  if (honorStand) {
    honorStand.position.set(2.35, 0.18, 3.35);
    g.add(honorStand);
  }

  // Purchased 3D exterior house decorations
  const decorGroup = buildHouseExteriorDecorMeshes(tracker, params.exteriorDecorIds, {
    lampCollector: params.lampCollector,
    roofY: hTotal + 0.56,
    houseCenterOffsetX: -0.9,
    houseCenterOffsetZ: -0.6,
    yardScale: 1.12,
  });
  g.add(decorGroup);

  return g;
}

function addJapaneseVillageHouse(
  tracker: IslandAssetTracker,
  parent: THREE.Group,
  accentHex: string,
  floors = 1,
  variant = 0,
  wallHex = '#eee4cf',
  roofHex = '#303b3c'
): void {
  const stoneMat = tracker.mat({ color: '#77766e', roughness: 0.96 });
  const plasterMat = tracker.mat({ color: wallHex, roughness: 0.94 });
  const woodMat = tracker.mat({ color: '#69452f', roughness: 0.93 });
  const roofMat = tracker.mat({ color: roofHex, roughness: 0.9 });
  const shojiMat = tracker.mat({ color: '#f6edda', roughness: 0.94 });
  const norenMat = tracker.mat({ color: accentHex || '#9f3550', roughness: 0.92 });
  const bodyHeight = floors > 1 ? 2.45 : 1.65;
  const roofHeight = [1.08, 1.48, 1.22, 1.72, 1.12, 1.56, 1.28, 1.84][variant % 8];

  addRoundedBox(tracker, parent, 4.1, 0.22, 3.8, 0.2, 0, 0.11, 0, stoneMat, 0.02);
  addRoundedBox(tracker, parent, 3.5, bodyHeight, 2.8, 0.08, 0, 0.22 + bodyHeight / 2, -0.1, plasterMat, 0.015);
  for (const x of [-1.62, 1.62]) {
    addRoundedBox(tracker, parent, 0.14, bodyHeight + 0.18, 3.02, 0.03, x, 0.22 + bodyHeight / 2, -0.1, woodMat, 0.01);
  }
  addRoundedBox(tracker, parent, 3.82, 0.16, 3.12, 0.03, 0, 0.28 + bodyHeight, -0.1, woodMat, 0.01);
  addGablePrism(tracker, parent, 4.25, roofHeight, 3.55, 0, 0.18 + bodyHeight, -0.1, roofMat, 0.035);
  addRoundedBox(tracker, parent, 0.24, 0.17, 3.78, 0.02, 0, 0.18 + bodyHeight + roofHeight * 0.68, -0.1, woodMat, 0.015);

  addRoundedBox(tracker, parent, 0.82, 1.14, 0.08, 0.02, 0, 0.8, 1.33, woodMat, 0.01);
  addRoundedBox(tracker, parent, 0.64, 0.95, 0.035, 0.01, 0, 0.82, 1.38, norenMat, 0.01);
  for (const x of [-1.04, 1.04]) {
    addRoundedBox(tracker, parent, 0.72, 0.96, 0.06, 0.02, x, 1.04, 1.34, shojiMat, 0.01);
    for (const railX of [-0.22, 0, 0.22]) {
      addRoundedBox(tracker, parent, 0.035, 0.96, 0.075, 0.01, x + railX, 1.04, 1.37, woodMat, 0.003);
    }
    addRoundedBox(tracker, parent, 0.72, 0.04, 0.08, 0.01, x, 1.04, 1.38, woodMat, 0.003);
  }
  if (floors > 1) {
    for (const x of [-1.04, 1.04]) {
      addRoundedBox(tracker, parent, 0.72, 0.74, 0.06, 0.02, x, 2.43, 1.34, shojiMat, 0.01);
      addRoundedBox(tracker, parent, 0.04, 0.74, 0.08, 0.01, x, 2.43, 1.37, woodMat, 0.003);
    }
  }
  if (variant === 1) {
    addGablePrism(tracker, parent, 2.45, 0.72, 1.9, 0, 0.18 + bodyHeight + 0.82, -0.1, roofMat, 0.03);
  } else if (variant === 2) {
    addRoundedBox(tracker, parent, 3.9, 0.12, 0.62, 0.03, 0, 1.62, 1.76, woodMat, 0.015);
    for (const x of [-1.52, -0.5, 0.5, 1.52]) {
      addCyl(tracker, parent, 0.045, 0.04, 0.92, 8, x, 1.12, 1.91, woodMat);
    }
  } else if (variant === 3) {
    addRoundedBox(tracker, parent, 1.05, bodyHeight + 0.8, 1.05, 0.08, 1.45, 0.22 + (bodyHeight + 0.8) / 2, -0.48, plasterMat, 0.03);
    addCone(tracker, parent, 0.78, 1.2, 4, 1.45, bodyHeight + 1.34, -0.48, roofMat);
  } else if (variant === 4) {
    addRoundedBox(tracker, parent, 2.45, bodyHeight * 0.82, 2.25, 0.06, -2.72, 0.22 + bodyHeight * 0.41, -0.28, plasterMat, 0.02);
    addGablePrism(tracker, parent, 2.72, 1.05, 2.5, -2.72, 0.22 + bodyHeight * 0.82, -0.28, roofMat, 0.03);
  } else if (variant === 5) {
    for (const x of [-0.9, 0.9]) {
      addRoundedBox(tracker, parent, 1.15, 0.95, 1.05, 0.04, x, 0.22 + bodyHeight + 0.44, -0.42, plasterMat, 0.02);
      addGablePrism(tracker, parent, 1.38, 0.78, 1.28, x, 0.22 + bodyHeight + 0.88, -0.42, roofMat, 0.025);
    }
  } else if (variant === 6) {
    addRoundedBox(tracker, parent, 4.1, 0.14, 0.8, 0.03, 0, 1.55, 1.82, woodMat, 0.015);
    for (const x of [-1.7, -0.58, 0.58, 1.7]) {
      addCyl(tracker, parent, 0.055, 0.05, 1.25, 8, x, 0.91, 1.78, woodMat);
    }
  } else if (variant === 7) {
    for (const x of [-1.38, 1.38]) {
      addRoundedBox(tracker, parent, 0.92, bodyHeight + 0.65, 0.92, 0.06, x, 0.22 + (bodyHeight + 0.65) / 2, -0.5, plasterMat, 0.025);
      addCone(tracker, parent, 0.72, 1.12, 4, x, bodyHeight + 1.48, -0.5, roofMat);
    }
  }
}

function addThemedResidentialRoof(
  tracker: IslandAssetTracker,
  parent: THREE.Group,
  townTheme: TownSeasonTheme,
  variant: number,
  width: number,
  depth: number,
  baseY: number,
  centerX: number,
  centerZ: number,
  roofMat: THREE.Material,
  trimMat: THREE.Material
): void {
  const shape = variant % 4;
  const eastAsian = townTheme === 'thai_village' || townTheme === 'chinese_village';

  if (townTheme === 'fantasy_realm') {
    if (shape === 0 || shape === 2) {
      const dome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1, 12, 10)), roofMat);
      dome.scale.set(width * 0.52, shape === 0 ? 0.72 : 0.52, depth * 0.58);
      dome.position.set(centerX, baseY + 0.2, centerZ);
      parent.add(dome);
      if (shape === 2) {
        const secondDome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1, 10, 8)), trimMat);
        secondDome.scale.set(width * 0.25, 0.72, depth * 0.28);
        secondDome.position.set(centerX + width * 0.3, baseY + 0.42, centerZ - depth * 0.18);
        parent.add(secondDome);
      }
    } else {
      addCone(tracker, parent, width * (shape === 1 ? 0.46 : 0.3), 1.65, 8, centerX, baseY + 0.82, centerZ, roofMat);
      if (shape === 3) {
        const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.42, 1)), trimMat);
        crystal.position.set(centerX, baseY + 1.95, centerZ);
        parent.add(crystal);
      }
    }
    return;
  }

  if (townTheme === 'futuristic_city') {
    addRoundedBox(tracker, parent, width + (shape === 2 ? 1.2 : 0.4), 0.22, depth + 0.35, 0.12, centerX, baseY, centerZ, roofMat, 0.08);
    if (shape === 1 || shape === 3) {
      const towerWidth = shape === 1 ? width * 0.5 : width * 0.32;
      addRoundedBox(tracker, parent, towerWidth, shape === 1 ? 1.25 : 1.8, depth * 0.54, 0.12, centerX - width * 0.2, baseY + 0.65, centerZ, roofMat, 0.08);
      if (shape === 3) addCyl(tracker, parent, 0.055, 0.045, 1.0, 8, centerX - width * 0.2, baseY + 2.0, centerZ, trimMat);
    } else if (shape === 2) {
      addRoundedBox(tracker, parent, width * 0.46, 0.62, depth * 0.42, 0.1, centerX + width * 0.18, baseY + 0.35, centerZ - depth * 0.08, trimMat, 0.06);
    }
    return;
  }

  if (eastAsian && (shape === 1 || shape === 3)) {
    addGablePrism(tracker, parent, width, 0.72, depth, centerX, baseY, centerZ, roofMat, 0.04);
    const upperScale = shape === 1 ? 0.62 : 0.46;
    addGablePrism(tracker, parent, width * upperScale, 0.72, depth * upperScale, centerX, baseY + 0.58, centerZ, shape === 3 ? trimMat : roofMat, 0.03);
    if (shape === 3) addCone(tracker, parent, 0.26, 0.58, 8, centerX, baseY + 1.28, centerZ, roofMat);
  } else if (shape === 1) {
    addCone(tracker, parent, width * 0.62, 1.28, 4, centerX, baseY + 0.64, centerZ, roofMat);
  } else if (shape === 2) {
    addRoundedBox(tracker, parent, width + 0.56, 0.22, depth + 0.52, 0.08, centerX, baseY, centerZ, roofMat, 0.05);
    for (const x of [-width * 0.44, width * 0.44]) {
      addRoundedBox(tracker, parent, 0.14, 0.62, 0.14, 0.04, centerX + x, baseY - 0.38, centerZ - depth * 0.38, trimMat, 0.025);
    }
  } else if (shape === 3) {
    addGablePrism(tracker, parent, width + 0.28, 1.08, depth + 0.22, centerX, baseY, centerZ, roofMat, 0.04);
    addRoundedBox(tracker, parent, width * 0.28, 0.86, depth * 0.3, 0.05, centerX + width * 0.28, baseY + 0.58, centerZ - depth * 0.08, trimMat, 0.03);
    addCone(tracker, parent, width * 0.18, 0.72, 4, centerX + width * 0.28, baseY + 1.35, centerZ - depth * 0.08, roofMat);
  } else {
    addGablePrism(tracker, parent, width, 1.12, depth, centerX, baseY, centerZ, roofMat, 0.04);
  }
}

export function buildResidentialHouseMesh(
  tracker: IslandAssetTracker,
  house: TownResidentHouse,
  options?: {
    lampCollector?: THREE.MeshStandardMaterial[];
    selected?: boolean;
    japaneseVillage?: boolean;
    townTheme?: TownSeasonTheme;
  }
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(house.plotX, groundHeightAt(house.plotX, house.plotZ), house.plotZ);
  g.rotation.y = house.plotRotY || 0;

  const shadowTex = createIslandContactShadowTexture(tracker);
  const contact = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(5.2, 5.2)),
    tracker.mat({ map: shadowTex, transparent: true, opacity: 0.38, depthWrite: false })
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.025;
  g.add(contact);

  const tierLevels: Record<CityHomeId, number> = {
    dorm: 1,
    condo: 1.35,
    garden_villa: 1.65,
    penthouse: 2.0,
  };
  const tierMult = tierLevels[house.homeId || 'dorm'];
  const bodyH = 1.65 * tierMult;
  const roofBaseY = 0.22 + bodyH;
  const houseVariant = (house.lotNumber - 1) % 8;
  const housePaletteIndex = (house.lotNumber - 1) % 8;
  const townTheme = options?.townTheme || (options?.japaneseVillage ? 'japanese_village' : 'normal');
  const stylePalette = getTownStylePalette(townTheme);

  if (townTheme === 'japanese_village') {
    const colors = stylePalette?.residentialVariants[housePaletteIndex];
    addJapaneseVillageHouse(
      tracker,
      g,
      house.houseColorHex,
      tierMult > 1.25 ? 2 : 1,
      houseVariant,
      colors?.wall,
      colors?.roof
    );
  } else if (stylePalette) {
    const residentialColors = stylePalette.residentialVariants[housePaletteIndex];
    const stoneMat = tracker.mat({ color: stylePalette.timber, roughness: 0.92 });
    const wallMat = tracker.mat({ color: residentialColors.wall, roughness: 0.88 });
    const roofMat = tracker.mat({ color: residentialColors.roof, roughness: 0.86 });
    const trimMat = tracker.mat({ color: stylePalette.accent, roughness: 0.84 });
    const glowMat = tracker.mat({
      color: stylePalette.accent,
      emissive: stylePalette.accent,
      emissiveIntensity: townTheme === 'futuristic_city' ? 0.72 : 0.28,
      roughness: 0.35,
    });
    options?.lampCollector?.push(glowMat);

    addRoundedBox(tracker, g, 4.1, 0.22, 3.8, 0.25, 0, 0.11, 0, stoneMat, 0.03);
    addRoundedBox(tracker, g, 3.15, bodyH, 2.7, 0.18, 0, 0.22 + bodyH * 0.5, -0.1, wallMat, 0.035);
    addRoundedBox(tracker, g, 0.68, 1.02, 0.12, 0.05, 0, 0.72, 1.27, stoneMat, 0.02);
    for (const x of [-0.88, 0.88]) {
      addRoundedBox(tracker, g, 0.45, 0.48, 0.1, 0.04, x, 1.0, 1.26, glowMat, 0.02);
    }

    if (townTheme === 'thai_village') {
      for (const x of [-1.22, 1.22]) {
        addCyl(tracker, g, 0.09, 0.07, 0.8, 8, x, 0.48, 0.3, stoneMat);
      }
      addRoundedBox(tracker, g, 3.85, 0.16, 3.2, 0.06, 0, 1.58, -0.1, trimMat, 0.02);
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.75, 3.3, roofBaseY - 0.05, 0, -0.1, roofMat, trimMat);
    } else if (townTheme === 'chinese_village') {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.85, 3.3, roofBaseY - 0.02, 0, -0.1, roofMat, trimMat);
      for (const x of [-1.72, 1.72]) {
        const eave = addRoundedBox(tracker, g, 0.62, 0.1, 0.44, 0.03, x, roofBaseY - 0.22, -0.1, trimMat, 0.025);
        eave.rotation.z = x < 0 ? 0.18 : -0.18;
        addCyl(tracker, g, 0.06, 0.06, 0.86, 8, x * 0.72, 0.62, 0.3, stoneMat);
      }
    } else if (townTheme === 'cowboy_town' || townTheme === 'pirate_village') {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.8, 3.2, roofBaseY - 0.04, 0, -0.1, roofMat, trimMat);
      addRoundedBox(tracker, g, 3.7, 0.12, 0.56, 0.04, 0, 1.95, 1.52, stoneMat, 0.02);
      for (const x of [-1.35, -0.45, 0.45, 1.35]) {
        addCyl(tracker, g, 0.055, 0.055, 1.28, 8, x, 1.2, 1.38, trimMat);
      }
      if (townTheme === 'pirate_village') {
        addCyl(tracker, g, 0.05, 0.06, 1.35, 8, 1.1, roofBaseY + 0.52, -0.1, stoneMat);
        addBox(tracker, g, 0.64, 0.4, 0.04, 1.42, roofBaseY + 0.72, -0.1, trimMat);
      }
    } else if (townTheme === 'medieval_town') {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.8, 3.3, roofBaseY - 0.02, 0, -0.1, roofMat, trimMat);
      addCyl(tracker, g, 0.52, 0.44, bodyH + 0.72, 8, -1.08, 0.22 + (bodyH + 0.72) / 2, -0.48, stoneMat);
      addCone(tracker, g, 0.6, 0.62, 8, -1.08, roofBaseY + 0.72, -0.48, roofMat);
    } else if (townTheme === 'fantasy_realm') {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.75, 3.3, roofBaseY + 0.32, 0, -0.1, roofMat, trimMat);
      const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.42, 1)), glowMat);
      crystal.position.set(0, roofBaseY + 1.1, -0.1);
      g.add(crystal);
    } else if (townTheme === 'futuristic_city') {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.55, 3.1, roofBaseY + 0.05, 0, -0.1, roofMat, trimMat);
      for (const x of [-1.08, 0, 1.08]) {
        addRoundedBox(tracker, g, 0.48, Math.max(0.65, bodyH * 0.5), 0.1, 0.06, x, 0.3 + bodyH * 0.58, 1.28, glowMat, 0.04);
      }
    } else {
      addThemedResidentialRoof(tracker, g, townTheme, houseVariant, 3.8, 3.2, roofBaseY - 0.04, 0, -0.1, roofMat, trimMat);
    }
    if (houseVariant === 0) {
      addRoundedBox(tracker, g, 2.25, 0.12, 0.72, 0.04, 0, 1.82, 1.72, roofMat, 0.03);
      for (const x of [-0.88, 0.88]) {
        addCyl(tracker, g, 0.045, 0.04, 0.95, 8, x, 1.27, 1.94, trimMat);
      }
    } else if (houseVariant === 1) {
      addRoundedBox(tracker, g, 2.55, 1.05, 2.3, 0.1, 0, roofBaseY + 0.48, -0.1, wallMat, 0.04);
      addRoundedBox(tracker, g, 2.88, 0.16, 2.62, 0.08, 0, roofBaseY + 1.08, -0.1, roofMat, 0.04);
      for (const x of [-0.72, 0.72]) {
        addRoundedBox(tracker, g, 0.46, 0.42, 0.1, 0.03, x, roofBaseY + 0.48, 1.08, glowMat, 0.03);
      }
    } else if (houseVariant === 2) {
      addRoundedBox(tracker, g, 2.65, bodyH * 0.96, 3.0, 0.12, -2.05, 0.22 + bodyH * 0.48, -0.42, wallMat, 0.03);
      addGablePrism(tracker, g, 2.95, 1.28, 3.25, -2.05, roofBaseY - 0.02, -0.42, roofMat, 0.03);
    } else if (houseVariant === 3) {
      const towerMat = townTheme === 'fantasy_realm' ? glowMat : wallMat;
      addRoundedBox(tracker, g, 1.5, bodyH + 1.65, 1.5, 0.08, 1.55, 0.22 + (bodyH + 1.65) / 2, -0.46, towerMat, 0.04);
      if (townTheme === 'futuristic_city') {
        addRoundedBox(tracker, g, 1.7, 0.22, 1.7, 0.1, 1.55, roofBaseY + 1.75, -0.46, glowMat, 0.06);
      } else {
        addCone(tracker, g, 1.05, 1.45, 4, 1.55, roofBaseY + 2.25, -0.46, roofMat);
      }
    } else if (houseVariant === 4) {
      addRoundedBox(tracker, g, 4.25, 0.14, 0.82, 0.05, 0, 1.58, 1.76, roofMat, 0.03);
      for (const x of [-1.62, -0.55, 0.55, 1.62]) {
        addCyl(tracker, g, 0.07, 0.06, 1.36, 8, x, 0.88, 1.68, trimMat);
      }
    } else if (houseVariant === 5) {
      for (const x of [-0.88, 0.88]) {
        addRoundedBox(tracker, g, 1.12, 0.92, 1.08, 0.05, x, roofBaseY + 0.42, -0.42, wallMat, 0.03);
        addGablePrism(tracker, g, 1.35, 0.78, 1.28, x, roofBaseY + 0.88, -0.42, roofMat, 0.025);
      }
    } else if (houseVariant === 6) {
      addRoundedBox(tracker, g, 2.7, bodyH * 0.92, 2.8, 0.1, 2.05, 0.22 + bodyH * 0.46, -0.38, wallMat, 0.03);
      addGablePrism(tracker, g, 3.0, 1.2, 3.05, 2.05, roofBaseY - 0.02, -0.38, roofMat, 0.03);
    } else {
      for (const x of [-1.35, 1.35]) {
        addRoundedBox(tracker, g, 1.0, bodyH + 1.2, 1.0, 0.06, x, 0.22 + (bodyH + 1.2) / 2, -0.48, wallMat, 0.035);
        addCone(tracker, g, 0.78, 1.28, 4, x, roofBaseY + 1.72, -0.48, roofMat);
      }
    }
  } else {
    const stoneMat = tracker.mat({ color: '#cbd5e1', roughness: 0.82 });
    const wallColors = ['#fffbeb', '#e7e5d5', '#f3dfc5', '#dce7e2', '#ead8c7', '#d5e0d0', '#e4d7ed', '#d4e4eb'];
    const wallMat = tracker.mat({ color: wallColors[housePaletteIndex], roughness: 0.64 });
    const trimMat = tracker.mat({ color: '#f8fafc', roughness: 0.56 });
    const baseRoofColor = new THREE.Color(house.houseColorHex || '#0ea5e9');
    const roofHsl = baseRoofColor.getHSL({ h: 0, s: 0, l: 0 });
    const roofHueOffsets = [0, 0.12, 0.48, 0.86, 0.07, 0.31, 0.58, 0.72];
    const roofLightnessOffsets = [0, 0.03, 0.06, -0.02, 0.08, 0.02, -0.05, -0.08];
    const roofColor = housePaletteIndex === 0
      ? baseRoofColor
      : new THREE.Color().setHSL(
          (roofHsl.h + roofHueOffsets[housePaletteIndex]) % 1,
          Math.max(roofHsl.s, 0.46),
          Math.max(0.3, Math.min(0.62, roofHsl.l + roofLightnessOffsets[housePaletteIndex]))
        );
    const roofMat = tracker.mat({ color: roofColor, roughness: 0.45 });
    const doorMat = tracker.mat({ color: '#78350f', roughness: 0.72 });
    const windowGlow = tracker.mat({
      color: '#fde68a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.28,
      roughness: 0.2,
    });
    options?.lampCollector?.push(windowGlow);

    // Cobblestone foundation terrace + front steps
    addRoundedBox(tracker, g, 4.1, 0.22, 3.8, 0.25, 0, 0.11, 0, stoneMat, 0.03);
    addRoundedBox(tracker, g, 1.35, 0.14, 0.65, 0.08, 0, 0.07, 1.95, stoneMat, 0.02);

    if (tierMult > 1.25) {
      addRoundedBox(tracker, g, 3.32, 0.14, 2.92, 0.18, 0, 0.22 + bodyH * 0.52, -0.1, trimMat, 0.02);
      for (const wx of [-0.82, 0.82]) {
        addRoundedBox(tracker, g, 0.56, 0.52, 0.12, 0.06, wx, 0.22 + bodyH * 0.76, 1.26, windowGlow, 0.02, false);
      }
    }

    // Main residential villa body
    addRoundedBox(tracker, g, 3.1, bodyH, 2.7, 0.22, 0, 0.22 + bodyH * 0.5, -0.1, wallMat, 0.04);

    // Front doorway & warm ground-floor windows
    addRoundedBox(tracker, g, 0.7, 1.12, 0.14, 0.06, 0, 0.78, 1.26, doorMat, 0.02);
    addRoundedBox(tracker, g, 0.56, 0.56, 0.12, 0.06, -0.88, 1.02, 1.26, windowGlow, 0.02, false);
    addRoundedBox(tracker, g, 0.56, 0.56, 0.12, 0.06, 0.88, 1.02, 1.26, windowGlow, 0.02, false);

    if (houseVariant === 0) {
      addGablePrism(tracker, g, 3.65, 1.22, 3.2, 0, roofBaseY - 0.04, -0.1, roofMat, 0.05);
      addRoundedBox(tracker, g, 0.42, 0.95, 0.42, 0.05, 0.92, roofBaseY + 0.65, -0.62, stoneMat, 0.02);
    } else if (houseVariant === 1) {
      addRoundedBox(tracker, g, 3.45, 0.2, 3.0, 0.1, 0, roofBaseY + 0.08, -0.1, roofMat, 0.04);
      addRoundedBox(tracker, g, 2.55, 1.05, 2.3, 0.1, 0, roofBaseY + 0.62, -0.1, wallMat, 0.04);
      addRoundedBox(tracker, g, 2.9, 0.18, 2.62, 0.08, 0, roofBaseY + 1.25, -0.1, roofMat, 0.04);
      addRoundedBox(tracker, g, 3.6, 0.12, 0.62, 0.04, 0, 1.72, 1.62, trimMat, 0.03);
      for (const x of [-1.15, -0.4, 0.4, 1.15]) {
        addCyl(tracker, g, 0.045, 0.04, 0.96, 8, x, 1.18, 1.84, doorMat);
      }
    } else if (houseVariant === 2) {
      addCone(tracker, g, 2.35, 1.55, 4, 0, roofBaseY + 0.7, -0.1, roofMat);
      addRoundedBox(tracker, g, 2.65, bodyH * 0.96, 3.0, 0.12, -2.05, 0.22 + bodyH * 0.48, -0.42, wallMat, 0.03);
      addGablePrism(tracker, g, 2.95, 1.28, 3.25, -2.05, roofBaseY - 0.02, -0.42, roofMat, 0.03);
    } else if (houseVariant === 3) {
      addGablePrism(tracker, g, 3.65, 1.22, 3.2, 0, roofBaseY - 0.04, -0.1, roofMat, 0.05);
      addRoundedBox(tracker, g, 1.55, bodyH + 1.65, 1.55, 0.08, 1.48, 0.22 + (bodyH + 1.65) / 2, -0.42, wallMat, 0.04);
      addCone(tracker, g, 1.08, 1.48, 4, 1.48, roofBaseY + 2.25, -0.42, roofMat);
    } else if (houseVariant === 4) {
      addGablePrism(tracker, g, 4.45, 1.32, 3.85, 0, roofBaseY - 0.04, -0.1, roofMat, 0.05);
      addRoundedBox(tracker, g, 4.25, 0.14, 0.82, 0.05, 0, 1.52, 1.78, trimMat, 0.03);
      for (const x of [-1.62, -0.55, 0.55, 1.62]) {
        addCyl(tracker, g, 0.07, 0.06, 1.28, 8, x, 0.84, 1.68, doorMat);
      }
    } else if (houseVariant === 5) {
      addCone(tracker, g, 2.15, 1.45, 4, 0, roofBaseY + 0.7, -0.1, roofMat);
      for (const x of [-0.92, 0.92]) {
        addRoundedBox(tracker, g, 1.18, 0.9, 1.1, 0.05, x, roofBaseY + 0.42, -0.42, wallMat, 0.03);
        addGablePrism(tracker, g, 1.42, 0.82, 1.3, x, roofBaseY + 0.88, -0.42, roofMat, 0.025);
      }
    } else if (houseVariant === 6) {
      addRoundedBox(tracker, g, 3.55, 0.18, 3.0, 0.1, 0, roofBaseY + 0.05, -0.1, roofMat, 0.06);
      addRoundedBox(tracker, g, 2.7, bodyH * 0.92, 2.8, 0.1, 2.05, 0.22 + bodyH * 0.46, -0.38, wallMat, 0.03);
      addGablePrism(tracker, g, 3.0, 1.2, 3.05, 2.05, roofBaseY - 0.02, -0.38, roofMat, 0.03);
    } else {
      addGablePrism(tracker, g, 3.65, 1.22, 3.2, 0, roofBaseY - 0.04, -0.1, roofMat, 0.05);
      for (const x of [-1.35, 1.35]) {
        addRoundedBox(tracker, g, 1.0, bodyH + 1.2, 1.0, 0.06, x, 0.22 + (bodyH + 1.2) / 2, -0.48, wallMat, 0.035);
        addCone(tracker, g, 0.78, 1.28, 4, x, roofBaseY + 1.72, -0.48, roofMat);
      }
    }
  }

  if (options?.selected) {
    const selRing = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(2.6, 2.95, 32)),
      tracker.mat({ color: '#facc15', side: THREE.DoubleSide })
    );
    selRing.rotation.x = -Math.PI / 2;
    selRing.position.y = 0.23;
    g.add(selRing);
  }

  // Explicit 3D wooden nameplate signboard in front yard: "บ้านของ [ชื่อ]"
  const sign = createHouseSignpostMesh(
    tracker,
    `บ้านของ ${house.shortNameTh}`,
    house.houseColorHex
  );
  sign.position.set(1.48, 0.18, 2.05);
  sign.rotation.y = -0.18;
  g.add(sign);

  // School Honor Stand + Top-3 Contest Crown on left side of front yard
  const honorStand = createHonorTrophyStandMesh(
    tracker,
    house.honorBadgeTier,
    house.contestWinnerRank,
    options?.lampCollector
  );
  if (honorStand) {
    honorStand.position.set(-1.65, 0.18, 2.15);
    g.add(honorStand);
  }

  // Exterior yard decorations owned & equipped by this resident
  if (house.equippedExteriorDecorIds.length > 0) {
    const ext = buildHouseExteriorDecorMeshes(tracker, house.equippedExteriorDecorIds, {
      lampCollector: options?.lampCollector,
      roofY: roofBaseY + 0.62,
      houseCenterOffsetX: 0,
      houseCenterOffsetZ: -0.1,
      yardScale: 0.88,
    });
    g.add(ext);
  }

  // Clickable raycast hitbox for resident house
  const hitbox = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(2.6, 2.6, 5.2, 12)),
    tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
  );
  hitbox.position.y = 2.5;
  hitbox.userData.residentHouseId = house.userId;
  g.add(hitbox);

  return g;
}

export interface TownTrafficGhostHandle {
  id: 'shuttle_ghost' | 'patrol_ghost';
  group: THREE.Group;
}

export function buildTownThemeTrafficGhost(
  tracker: IslandAssetTracker,
  townTheme: TownSeasonTheme,
  kind: 'shuttle' | 'patrol'
): TownTrafficGhostHandle {
  const paletteStyle: TownWorldStyle = isTownWorldStyle(townTheme)
    ? townTheme
    : townTheme === 'science_fair'
      ? 'futuristic_city'
      : townTheme === 'normal'
        ? 'fantasy_realm'
        : 'thai_village';
  const palette = TOWN_STYLE_PALETTES[paletteStyle];
  const ghostTint: Record<TownSeasonTheme, string> = {
    normal: '#c9fff1',
    loy_krathong: '#fff0b3',
    songkran: '#c4f1ff',
    science_fair: '#d8d1ff',
    japanese_village: '#fff2ed',
    thai_village: '#fff0c2',
    cowboy_town: '#f5ddbd',
    chinese_village: '#ffe2df',
    medieval_town: '#e6e8f4',
    fantasy_realm: '#e8d8ff',
    futuristic_city: '#c3ffff',
    pirate_village: '#d9f7e8',
  };
  const group = new THREE.Group();
  const id = kind === 'shuttle' ? 'shuttle_ghost' : 'patrol_ghost';
  group.userData.townTrafficGhostId = id;
  group.scale.setScalar(kind === 'patrol' ? 0.82 : 1);
  const bodyMat = tracker.mat({
    color: ghostTint[townTheme],
    emissive: palette.accent,
    emissiveIntensity: kind === 'patrol' ? 0.32 : 0.18,
    roughness: 0.62,
    transparent: true,
    opacity: 0.94,
  });
  const accentMat = tracker.mat({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: 0.42,
    roughness: 0.5,
  });
  const darkMat = tracker.mat({ color: '#253047', roughness: 0.76 });
  const whiteMat = tracker.mat({ color: '#ffffff', emissive: '#e0f2fe', emissiveIntensity: 0.12 });
  const trimMat = tracker.mat({ color: palette.timber, roughness: 0.78 });
  const addSphere = (
    radius: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    scale: [number, number, number] = [1, 1, 1]
  ) => {
    const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(radius, 12, 10)), mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(...scale);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const addTorus = (radius: number, tube: number, y: number, mat: THREE.Material) => {
    const mesh = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(radius, tube, 8, 18)), mat);
    mesh.rotation.x = Math.PI / 2;
    mesh.position.y = y;
    mesh.castShadow = true;
    group.add(mesh);
    return mesh;
  };

  addSphere(0.5, 0, 1.18, 0, bodyMat, [1, 1.16, 0.86]);
  const robe = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.38, 0.57, 0.82, 16, 2)),
    bodyMat
  );
  robe.position.y = 0.64;
  robe.castShadow = true;
  robe.receiveShadow = true;
  group.add(robe);

  const hemGeo = tracker.trackGeo(new THREE.SphereGeometry(0.15, 8, 6));
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const hem = new THREE.Mesh(hemGeo, bodyMat);
    hem.position.set(Math.cos(angle) * 0.46, 0.26, Math.sin(angle) * 0.39);
    hem.scale.set(1, 0.8, 1);
    hem.castShadow = true;
    group.add(hem);
  }

  for (const side of [-1, 1]) {
    const arm = addCyl(tracker, group, 0.08, 0.12, 0.48, 8, side * 0.5, 0.94, 0.02, bodyMat);
    arm.rotation.z = side * 0.78;
  }

  const eyeGeometry = tracker.trackGeo(new THREE.SphereGeometry(0.085, 10, 8));
  for (const x of [-0.17, 0.17]) {
    const eye = new THREE.Mesh(eyeGeometry, darkMat);
    eye.position.set(x, 1.25, 0.49);
    eye.scale.set(0.82, 1.12, 0.55);
    group.add(eye);
    addSphere(0.025, x - 0.025, 1.28, 0.535, whiteMat);
  }
  addSphere(0.075, 0, 0.99, 0.5, darkMat, [0.75, 1.2, 0.55]);

  if (kind === 'patrol') {
    const badge = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.16, 0)), accentMat);
    badge.position.set(0, 0.72, 0.52);
    group.add(badge);
  }

  switch (townTheme) {
    case 'normal': {
      addSphere(0.17, 0.42, 0.68, 0.22, tracker.mat({ color: '#f59e0b', emissive: '#f97316', emissiveIntensity: 0.25 }));
      addCyl(tracker, group, 0.035, 0.055, 0.14, 6, 0.42, 0.86, 0.22, tracker.mat({ color: '#65a30d' }));
      break;
    }
    case 'japanese_village': {
      const petalMat = tracker.mat({ color: '#f3a5bd', emissive: '#be185d', emissiveIntensity: 0.18 });
      for (let i = 0; i < 5; i++) {
        const angle = (i / 5) * Math.PI * 2;
        addSphere(0.1, Math.cos(angle) * 0.16, 1.82, Math.sin(angle) * 0.13, petalMat);
      }
      addSphere(0.07, 0, 1.86, 0, accentMat);
      break;
    }
    case 'thai_village': {
      addCyl(tracker, group, 0.26, 0.32, 0.08, 12, 0, 1.68, 0, accentMat);
      addCone(tracker, group, 0.18, 0.38, 8, 0, 1.88, 0, accentMat);
      break;
    }
    case 'cowboy_town': {
      addCyl(tracker, group, 0.43, 0.43, 0.08, 12, 0, 1.73, 0, trimMat);
      addCyl(tracker, group, 0.22, 0.28, 0.28, 10, 0, 1.89, 0, trimMat);
      break;
    }
    case 'chinese_village': {
      addRoundedBox(tracker, group, 0.2, 0.3, 0.08, 0.02, 0, 1.12, 0.49, tracker.mat({ color: '#b91c1c', roughness: 0.7 }), 0.02);
      addRoundedBox(tracker, group, 0.08, 0.08, 0.02, 0.01, 0, 1.12, 0.55, accentMat, 0.02);
      addCyl(tracker, group, 0.035, 0.035, 0.18, 8, 0, 1.76, 0, accentMat);
      break;
    }
    case 'medieval_town': {
      addCyl(tracker, group, 0.34, 0.34, 0.08, 12, 0, 1.67, 0, accentMat);
      for (const x of [-0.2, 0, 0.2]) addCone(tracker, group, 0.08, 0.22, 6, x, 1.81, 0, accentMat);
      break;
    }
    case 'fantasy_realm': {
      const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.24, 1)), accentMat);
      crystal.position.set(0, 1.88, 0);
      group.add(crystal);
      break;
    }
    case 'futuristic_city': {
      addTorus(0.42, 0.055, 1.64, accentMat);
      addCyl(tracker, group, 0.035, 0.035, 0.26, 8, 0, 1.78, 0, accentMat);
      addSphere(0.08, 0, 1.95, 0, accentMat);
      break;
    }
    case 'pirate_village': {
      addCyl(tracker, group, 0.38, 0.38, 0.08, 12, 0, 1.72, 0, trimMat);
      addRoundedBox(tracker, group, 0.28, 0.1, 0.08, 0.02, 0, 1.66, 0.3, tracker.mat({ color: '#9f1239' }), 0.03);
      addSphere(0.09, 0.18, 1.28, 0.43, darkMat, [1.4, 0.8, 0.3]);
      break;
    }
    case 'loy_krathong': {
      const petalMat = tracker.mat({ color: '#fbbf24', emissive: '#f97316', emissiveIntensity: 0.3 });
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        addCone(tracker, group, 0.1, 0.24, 6, Math.cos(angle) * 0.18, 1.75, Math.sin(angle) * 0.18, petalMat);
      }
      addCyl(tracker, group, 0.04, 0.05, 0.18, 8, 0, 1.82, 0, accentMat);
      break;
    }
    case 'songkran': {
      addTorus(0.45, 0.07, 0.75, tracker.mat({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 0.28 }));
      for (const [x, y, z] of [[-0.58, 1.32, 0.12], [0.56, 1.52, 0.06], [0.42, 0.92, -0.16]]) {
        addSphere(0.09, x, y, z, accentMat);
      }
      break;
    }
    case 'science_fair': {
      const goggleMat = tracker.mat({ color: '#475569', metalness: 0.5, roughness: 0.38 });
      for (const x of [-0.17, 0.17]) {
        const lens = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(0.105, 0.035, 8, 12)), goggleMat);
        lens.position.set(x, 1.28, 0.43);
        group.add(lens);
      }
      addCyl(tracker, group, 0.03, 0.03, 0.28, 8, 0, 1.78, 0, accentMat);
      addSphere(0.08, 0, 1.95, 0, accentMat);
      break;
    }
  }
  return { id, group };
}

function addTownLandmarkSilhouette(
  tracker: IslandAssetTracker,
  building: THREE.Group,
  id: IslandLandmarkId,
  width: number,
  depth: number,
  height: number,
  materials: { wall: THREE.Material; trim: THREE.Material; roof: THREE.Material; accent: THREE.Material }
): void {
  const frontZ = depth / 2 + 0.16;
  switch (id) {
    case 'community': {
      addRoundedBox(tracker, building, 1.65, 1.15, 1.1, 0.08, 0, height + 0.58, -depth * 0.18, materials.trim, 0.04);
      addGablePrism(tracker, building, 2.0, 0.82, 1.35, 0, height + 1.12, -depth * 0.18, materials.roof, 0.04);
      addCyl(tracker, building, 0.36, 0.36, 0.1, 16, 0, height + 0.75, -depth * 0.18 + 0.57, materials.accent);
      break;
    }
    case 'gardens': {
      addRoundedBox(tracker, building, width * 0.72, 0.08, depth * 0.38, 0.02, 0, 0.34, -depth * 0.72, materials.trim, 0.02);
      for (const x of [-width * 0.26, width * 0.26]) {
        addCyl(tracker, building, 0.035, 0.045, 0.78, 6, x, 0.78, -depth * 0.72, materials.accent);
      }
      addGablePrism(tracker, building, width * 0.56, 0.68, depth * 0.34, 0, 1.28, -depth * 0.72, materials.roof, 0.025);
      break;
    }
    case 'market': {
      addRoundedBox(tracker, building, width * 0.86, 0.18, 0.76, 0.05, 0, 1.72, frontZ + 0.18, materials.trim, 0.04);
      for (const x of [-width * 0.34, 0, width * 0.34]) {
        addCyl(tracker, building, 0.045, 0.045, 1.3, 8, x, 0.72, frontZ + 0.42, materials.roof);
      }
      break;
    }
    case 'shops': {
      addRoundedBox(tracker, building, width * 0.9, 0.28, 0.56, 0.1, 0, 1.8, frontZ + 0.2, materials.accent, 0.08);
      addRoundedBox(tracker, building, width * 0.82, 0.12, 0.34, 0.05, 0, 1.56, frontZ + 0.38, materials.trim, 0.04);
      break;
    }
    case 'lifestyle': {
      addRoundedBox(tracker, building, width * 0.72, 0.15, 1.0, 0.04, 0, 1.72, frontZ + 0.3, materials.roof, 0.03);
      for (const x of [-width * 0.3, width * 0.3]) {
        addCyl(tracker, building, 0.06, 0.055, 1.18, 8, x, 0.96, frontZ + 0.58, materials.trim);
      }
      break;
    }
    case 'company': {
      addRoundedBox(tracker, building, width * 0.42, 0.9, depth * 0.58, 0.04, width * 0.24, height + 0.42, 0, materials.trim, 0.03);
      addCyl(tracker, building, 0.06, 0.04, 1.05, 8, width * 0.24, height + 1.38, 0, materials.accent);
      break;
    }
    case 'bank': {
      for (const x of [-width * 0.32, -width * 0.11, width * 0.11, width * 0.32]) {
        addCyl(tracker, building, 0.09, 0.07, 1.55, 10, x, 0.98, frontZ + 0.08, materials.trim);
      }
      addGablePrism(tracker, building, width * 0.92, 0.72, 0.44, 0, height + 0.26, frontZ + 0.04, materials.roof, 0.03);
      break;
    }
    case 'job_board': {
      addRoundedBox(tracker, building, width * 0.28, height * 0.74, depth * 0.34, 0.06, -width * 0.28, 0.22 + height * 0.78, -depth * 0.22, materials.trim, 0.04);
      addCone(tracker, building, width * 0.2, 0.8, 8, -width * 0.28, height * 1.75, -depth * 0.22, materials.roof);
      addCyl(tracker, building, 0.21, 0.21, 0.08, 14, -width * 0.28, height * 1.12, frontZ + 0.02, materials.accent);
      break;
    }
    case 'library': {
      addRoundedBox(tracker, building, width * 0.24, height + 0.78, depth * 0.28, 0.06, width * 0.3, (height + 0.78) / 2, -depth * 0.28, materials.trim, 0.04);
      addGablePrism(tracker, building, width * 0.34, 0.62, depth * 0.4, width * 0.3, height + 0.58, -depth * 0.28, materials.roof, 0.03);
      for (let shelf = 0; shelf < 3; shelf++) {
        addRoundedBox(tracker, building, width * 0.16, 0.06, 0.05, 0.01, width * 0.3, 0.62 + shelf * 0.38, frontZ + 0.04, materials.accent, 0.01);
      }
      break;
    }
    case 'temple': {
      for (let tier = 0; tier < 3; tier++) {
        const tierWidth = width * (0.62 - tier * 0.13);
        const tierY = height + 0.22 + tier * 0.52;
        addGablePrism(tracker, building, tierWidth, 0.58, depth * (0.74 - tier * 0.12), 0, tierY, -depth * 0.08, materials.roof, 0.035);
        addRoundedBox(tracker, building, tierWidth * 0.58, 0.12, depth * 0.52, 0.03, 0, tierY + 0.34, -depth * 0.08, materials.trim, 0.02);
      }
      addCone(tracker, building, width * 0.08, 0.9, 8, 0, height + 2.12, -depth * 0.08, materials.accent);
      break;
    }
    case 'school': {
      addRoundedBox(tracker, building, width * 0.24, 1.25, depth * 0.34, 0.06, 0, height + 0.55, -depth * 0.22, materials.trim, 0.04);
      addGablePrism(tracker, building, width * 0.35, 0.6, depth * 0.42, 0, height + 1.1, -depth * 0.22, materials.roof, 0.03);
      addCyl(tracker, building, 0.045, 0.04, 1.15, 8, width * 0.2, height + 1.6, 0, materials.accent);
      break;
    }
    case 'police': {
      addRoundedBox(tracker, building, width * 0.28, height + 0.9, depth * 0.34, 0.04, -width * 0.3, (height + 0.9) / 2, -depth * 0.24, materials.trim, 0.03);
      addRoundedBox(tracker, building, width * 0.4, 0.14, depth * 0.46, 0.03, -width * 0.3, height + 0.92, -depth * 0.24, materials.roof, 0.025);
      for (const x of [-width * 0.42, -width * 0.18, width * 0.18, width * 0.42]) {
        addRoundedBox(tracker, building, 0.18, 0.3, 0.18, 0.03, x, height + 0.16, -depth * 0.24, materials.trim, 0.025);
      }
      break;
    }
    case 'hospital': {
      addRoundedBox(tracker, building, 0.22, 0.92, 0.12, 0.04, 0, height + 0.5, frontZ + 0.04, materials.accent, 0.03);
      addRoundedBox(tracker, building, 0.82, 0.22, 0.12, 0.04, 0, height + 0.5, frontZ + 0.04, materials.accent, 0.03);
      addRoundedBox(tracker, building, width * 0.3, 0.62, depth * 0.34, 0.05, -width * 0.28, height * 0.78, -depth * 0.2, materials.trim, 0.035);
      break;
    }
    case 'arcade': {
      for (const x of [-width * 0.34, width * 0.34]) {
        addRoundedBox(tracker, building, 0.18, height + 0.85, 0.2, 0.06, x, (height + 0.85) / 2, frontZ + 0.1, materials.accent, 0.05);
      }
      addRoundedBox(tracker, building, width * 0.82, 0.22, 0.24, 0.08, 0, height + 0.75, frontZ + 0.1, materials.trim, 0.08);
      break;
    }
  }
}

export function buildTownSeasonDecorLayer(
  tracker: IslandAssetTracker,
  season: TownSeasonTheme,
  lampCollector?: THREE.MeshStandardMaterial[]
): THREE.Group {
  const g = new THREE.Group();
  if (!season || season === 'normal') return g;

  const goldMat = tracker.mat({
    color: '#fbbf24',
    emissive: '#f59e0b',
    emissiveIntensity: 0.55,
    roughness: 0.25,
  });
  const flameGlow = tracker.mat({
    color: '#fde047',
    emissive: '#f97316',
    emissiveIntensity: 1.15,
    roughness: 0.2,
  });
  lampCollector?.push(goldMat, flameGlow);

  if (season === 'loy_krathong') {
    const leafMat = tracker.mat({ color: '#15803d', roughness: 0.65 });
    const lotusPink = tracker.mat({ color: '#f472b6', roughness: 0.5 });
    const lotusWhite = tracker.mat({ color: '#fef9c3', roughness: 0.55 });
    const bambooMat = tracker.mat({ color: '#a16207', roughness: 0.78 });

    // 10 composite floating lotus Krathongs spaced naturally along the central canal
    for (let i = 0; i < 10; i++) {
      const kx = -26 + i * 5.8 + ((i % 2) * 1.4 - 0.7);
      const kz = canalCenterZAtX(kx) + ((i % 3) - 1) * 0.72;
      const krathong = new THREE.Group();
      krathong.position.set(kx, -0.26, kz);
      krathong.userData.krathongPhase = i * 0.85;

      addCyl(tracker, krathong, 0.42, 0.36, 0.14, 12, 0, 0, 0, leafMat, false);
      addCone(tracker, krathong, 0.32, 0.22, 10, 0, 0.14, 0, i % 2 === 0 ? lotusPink : lotusWhite);
      addCyl(tracker, krathong, 0.05, 0.05, 0.26, 8, 0, 0.28, 0, lotusWhite, false);
      const flame = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.09, 8, 8)),
        flameGlow
      );
      flame.position.set(0, 0.45, 0);
      krathong.add(flame);
      g.add(krathong);
    }

    // 2 warm canal-bank lantern arches
    const archSpots: Array<[number, number, number]> = [
      [-8.5, canalCenterZAtX(-8.5) - 2.6, 0.1],
      [8.5, canalCenterZAtX(8.5) + 2.6, -0.1],
    ];
    archSpots.forEach(([ax, az, rotY]) => {
      const arch = new THREE.Group();
      arch.position.set(ax, groundHeightAt(ax, az), az);
      arch.rotation.y = rotY;
      addCyl(tracker, arch, 0.1, 0.12, 2.8, 8, -1.25, 1.4, 0, bambooMat);
      addCyl(tracker, arch, 0.1, 0.12, 2.8, 8, 1.25, 1.4, 0, bambooMat);
      addBox(tracker, arch, 2.9, 0.14, 0.14, 0, 2.82, 0, bambooMat);
      for (const lx of [-0.7, 0, 0.7]) {
        const orb = new THREE.Mesh(
          tracker.trackGeo(new THREE.SphereGeometry(0.22, 10, 8)),
          flameGlow
        );
        orb.position.set(lx, 2.48, 0);
        arch.add(orb);
      }
      g.add(arch);
    });
  } else if (season === 'songkran') {
    const woodMat = tracker.mat({ color: '#92400e', roughness: 0.72 });
    const petalYellow = tracker.mat({ color: '#facc15', roughness: 0.55 });
    const petalPink = tracker.mat({ color: '#ec4899', roughness: 0.55 });
    const waterMat = tracker.mat({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.35,
      roughness: 0.14,
    });
    const terraPot = tracker.mat({ color: '#b45309', roughness: 0.7 });

    // Grand Songkran floral arch spanning (0, 11.4) cleanly south of community entrance (0, 7)
    const arch = new THREE.Group();
    arch.position.set(0, groundHeightAt(0, 11.4), 11.4);
    addCyl(tracker, arch, 0.14, 0.18, 3.3, 10, -2.0, 1.65, 0, woodMat);
    addCyl(tracker, arch, 0.14, 0.18, 3.3, 10, 2.0, 1.65, 0, woodMat);
    const topArch = new THREE.Mesh(
      tracker.trackGeo(new THREE.TorusGeometry(2.0, 0.22, 10, 24, Math.PI)),
      petalYellow
    );
    topArch.position.set(0, 3.25, 0);
    arch.add(topArch);
    for (let i = -3; i <= 3; i++) {
      const fx = i * 0.55;
      const fy = 3.25 + Math.sqrt(Math.max(0, 4.0 - fx * fx));
      const bloom = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.2, 8, 6)),
        i % 2 === 0 ? petalPink : petalYellow
      );
      bloom.position.set(fx, fy, 0.12);
      arch.add(bloom);
    }
    g.add(arch);

    // Painted Thai clay water bowls on plaza edges
    for (const bx of [-4.8, 4.8]) {
      const bz = 5.4;
      const bowl = new THREE.Group();
      bowl.position.set(bx, groundHeightAt(bx, bz), bz);
      addCyl(tracker, bowl, 0.65, 0.42, 0.55, 16, 0, 0.28, 0, terraPot);
      addCyl(tracker, bowl, 0.56, 0.56, 0.08, 14, 0, 0.52, 0, waterMat, false);
      const splash = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 8)),
        waterMat
      );
      splash.position.set(0, 0.72, 0);
      bowl.add(splash);
      g.add(bowl);
    }
  } else if (season === 'science_fair') {
    const steelMat = tracker.mat({ color: '#e2e8f0', metalness: 0.55, roughness: 0.28 });
    const noseRed = tracker.mat({ color: '#ef4444', roughness: 0.42 });
    const cyanGlow = tracker.mat({
      color: '#22d3ee',
      emissive: '#06b6d4',
      emissiveIntensity: 0.75,
      roughness: 0.2,
    });
    const violetGlow = tracker.mat({
      color: '#a855f7',
      emissive: '#9333ea',
      emissiveIntensity: 0.65,
      roughness: 0.22,
    });
    lampCollector?.push(cyanGlow, violetGlow);

    // STEM Rocket Exhibit on west plaza lawn (-5.6, 5.2)
    const rocketX = -5.6;
    const rocketZ = 5.2;
    const rocket = new THREE.Group();
    rocket.position.set(rocketX, groundHeightAt(rocketX, rocketZ), rocketZ);
    addCyl(tracker, rocket, 1.1, 1.25, 0.28, 16, 0, 0.14, 0, steelMat);
    addCyl(tracker, rocket, 0.48, 0.58, 2.25, 16, 0, 1.4, 0, steelMat);
    addCone(tracker, rocket, 0.52, 0.95, 16, 0, 2.98, 0, noseRed);
    const porthole = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.2, 10, 8)),
      cyanGlow
    );
    porthole.position.set(0, 1.75, 0.44);
    rocket.add(porthole);
    for (let f = 0; f < 3; f++) {
      const ang = (f * Math.PI * 2) / 3;
      const fin = addBox(
        tracker,
        rocket,
        0.16,
        0.75,
        0.65,
        Math.sin(ang) * 0.62,
        0.65,
        Math.cos(ang) * 0.62,
        noseRed
      );
      fin.rotation.y = ang;
    }
    g.add(rocket);

    // Orbital Atom Sculpture on east plaza lawn (5.6, 5.2)
    const atomX = 5.6;
    const atomZ = 5.2;
    const atom = new THREE.Group();
    atom.position.set(atomX, groundHeightAt(atomX, atomZ), atomZ);
    addCyl(tracker, atom, 0.72, 0.85, 0.52, 14, 0, 0.26, 0, steelMat);
    const nucleus = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.38, 14, 12)),
      goldMat
    );
    nucleus.position.set(0, 1.75, 0);
    atom.add(nucleus);
    const ringGeo = tracker.trackGeo(new THREE.TorusGeometry(1.1, 0.06, 8, 28));
    const r1 = new THREE.Mesh(ringGeo, cyanGlow);
    r1.position.set(0, 1.75, 0);
    r1.rotation.set(0.75, 0.4, 0);
    const r2 = new THREE.Mesh(ringGeo, violetGlow);
    r2.position.set(0, 1.75, 0);
    r2.rotation.set(-0.75, 0.9, 0.4);
    atom.add(r1, r2);
    g.add(atom);
  } else if (season === 'japanese_village') {
    const toriiMat = tracker.mat({ color: '#b91c1c', roughness: 0.72 });
    const roofMat = tracker.mat({ color: '#263238', roughness: 0.88 });
    const woodMat = tracker.mat({ color: '#70452b', roughness: 0.9 });
    const plasterMat = tracker.mat({ color: '#f1e8d5', roughness: 0.94 });
    const shojiMat = tracker.mat({
      color: '#fff3d4',
      emissive: '#f4c76a',
      emissiveIntensity: 0.08,
      roughness: 0.78,
    });
    const trunkMat = tracker.mat({ color: '#65442f', roughness: 0.95 });
    const stoneMat = tracker.mat({ color: '#777c78', roughness: 0.96 });
    const blossomMats = [
      tracker.mat({ color: '#f9a8d4', roughness: 0.88 }),
      tracker.mat({ color: '#fbcfe8', roughness: 0.9 }),
      tracker.mat({ color: '#ec8fc1', roughness: 0.9 }),
    ];
    const bambooMat = tracker.mat({ color: '#527b3d', roughness: 0.9 });
    const bambooNodeMat = tracker.mat({ color: '#315b32', roughness: 0.92 });
    const paperGlow = tracker.mat({
      color: '#fff2c6',
      emissive: '#ffbd5b',
      emissiveIntensity: 0.75,
      roughness: 0.72,
    });
    lampCollector?.push(paperGlow);

    const buildTorii = (x: number, z: number, scale: number) => {
      const gate = new THREE.Group();
      gate.position.set(x, groundHeightAt(x, z), z);
      for (const side of [-1, 1]) {
        addBox(tracker, gate, 0.55 * scale, 0.22 * scale, 0.55 * scale, side * 2.15 * scale, 0.11 * scale, 0, stoneMat);
        addCyl(
          tracker,
          gate,
          0.13 * scale,
          0.18 * scale,
          3.35 * scale,
          16,
          side * 2.15 * scale,
          1.78 * scale,
          0,
          toriiMat
        );
      }
      addBox(tracker, gate, 5.7 * scale, 0.28 * scale, 0.5 * scale, 0, 3.52 * scale, 0, toriiMat);
      addBox(tracker, gate, 6.05 * scale, 0.18 * scale, 0.62 * scale, 0, 3.76 * scale, 0, roofMat);
      addBox(tracker, gate, 4.2 * scale, 0.17 * scale, 0.34 * scale, 0, 2.75 * scale, 0, toriiMat);
      g.add(gate);
    };

    const buildSakura = (x: number, z: number, scale: number, seed: number) => {
      const tree = new THREE.Group();
      tree.position.set(x, groundHeightAt(x, z), z);
      addCyl(tracker, tree, 0.16 * scale, 0.22 * scale, 2.55 * scale, 14, 0, 1.28 * scale, 0, trunkMat);
      for (const side of [-1, 1]) {
        const branch = addCyl(
          tracker,
          tree,
          0.055 * scale,
          0.09 * scale,
          1.35 * scale,
          10,
          side * 0.42 * scale,
          2.25 * scale,
          0,
          trunkMat
        );
        branch.rotation.z = side * -0.55;
      }
      const crownClusters: Array<[number, number, number, number]> = [
        [0, 3.05, 0, 0.78],
        [-0.62, 2.86, 0.05, 0.62],
        [0.62, 2.88, 0.02, 0.64],
        [-0.35, 3.45, -0.12, 0.58],
        [0.36, 3.42, -0.08, 0.6],
        [0, 2.72, 0.48, 0.56],
      ];
      crownClusters.forEach(([cx, cy, cz, radius], index) => {
        const bloom = new THREE.Mesh(
          tracker.trackGeo(new THREE.SphereGeometry(radius * scale, 14, 12)),
          blossomMats[(seed + index) % blossomMats.length]
        );
        bloom.scale.set(1.05, 0.86, 1);
        bloom.position.set(cx * scale, cy * scale, cz * scale);
        bloom.castShadow = true;
        tree.add(bloom);
      });
      g.add(tree);
    };

    const buildMachiya = (x: number, z: number, rotationY: number) => {
      const house = new THREE.Group();
      house.position.set(x, groundHeightAt(x, z), z);
      house.rotation.y = rotationY;
      addBox(tracker, house, 3.8, 2.25, 3.0, 0, 1.16, 0, plasterMat);
      addBox(tracker, house, 3.95, 0.28, 3.12, 0, 0.22, 0, woodMat);
      addBox(tracker, house, 3.95, 0.12, 3.12, 0, 2.28, 0, woodMat);
      addBox(tracker, house, 2.45, 0.18, 3.7, -0.86, 2.58, 0, roofMat).rotation.z = 0.34;
      addBox(tracker, house, 2.45, 0.18, 3.7, 0.86, 2.58, 0, roofMat).rotation.z = -0.34;
      addBox(tracker, house, 0.28, 0.2, 3.85, 0, 2.98, 0, roofMat);
      addBox(tracker, house, 0.88, 1.82, 0.08, 0, 1.1, 1.56, woodMat);
      for (const side of [-1, 1]) {
        addBox(tracker, house, 1.05, 1.22, 0.07, side * 1.15, 1.28, 1.56, shojiMat);
        for (const railX of [-0.48, 0.48]) {
          addBox(tracker, house, 0.045, 1.22, 0.09, side * 1.15 + railX, 1.28, 1.57, woodMat);
        }
        addBox(tracker, house, 1.05, 0.05, 0.09, side * 1.15, 1.28, 1.58, woodMat);
      }
      g.add(house);
    };

    const villageBuildingSpecs: Array<[IslandLandmarkId, number, number]> = [
      ['community', 6.8, 5.2],
      ['gardens', 5.8, 4.4],
      ['market', 5.4, 4.2],
      ['shops', 5.2, 4.0],
      ['lifestyle', 5.0, 4.0],
      ['company', 5.8, 4.2],
      ['bank', 5.2, 4.0],
      ['job_board', 5.2, 4.0],
      ['library', 5.6, 4.2],
      ['temple', 6.4, 4.8],
      ['school', 6.2, 4.4],
      ['police', 4.8, 3.8],
      ['hospital', 5.8, 4.2],
      ['arcade', 5.8, 4.0],
    ];

    villageBuildingSpecs.forEach(([id, width, depth], index) => {
      const lm = LANDMARK_MAP[id];
      const building = new THREE.Group();
      building.position.set(lm.x, groundHeightAt(lm.x, lm.z), lm.z);
      const wallMat = tracker.mat({
        color: id === 'temple' ? '#e5d7b8' : '#f0e5cf',
        roughness: 0.94,
      });
      const woodFrameMat = tracker.mat({ color: '#62402d', roughness: 0.94 });
      const roofStyleMat = tracker.mat({
        color: id === 'temple' ? '#3d4540' : '#303b3c',
        roughness: 0.92,
      });
      const shojiPaperMat = tracker.mat({ color: '#f8efd9', roughness: 0.92 });
      const signMat = tracker.mat({ color: ['#9f3550', '#315b67', '#a16e36'][index % 3], roughness: 0.92 });
      const bodyHeight = id === 'temple' || id === 'community' ? 2.55 : 2.2;

      addBox(tracker, building, width + 0.6, 0.22, depth + 0.55, 0, 0.12, 0, stoneMat);
      addBox(tracker, building, width, bodyHeight, depth, 0, 0.24 + bodyHeight / 2, 0, wallMat);
      for (const sideX of [-width / 2 + 0.18, width / 2 - 0.18]) {
        addBox(tracker, building, 0.16, bodyHeight + 0.16, depth + 0.16, sideX, 0.24 + bodyHeight / 2, 0, woodFrameMat);
      }
      addBox(tracker, building, width + 0.45, 0.18, depth + 0.56, 0, 0.26 + bodyHeight, 0, woodFrameMat);
      addGablePrism(tracker, building, width + 0.95, 1.35, depth + 1.0, 0, 0.2 + bodyHeight, 0, roofStyleMat, 0.04);
      addBox(tracker, building, 0.25, 0.16, depth + 1.08, 0, 0.2 + bodyHeight + 0.95, 0, woodFrameMat);

      const doorWidth = id === 'temple' || id === 'community' ? 1.05 : 0.82;
      addBox(tracker, building, doorWidth, 1.34, 0.1, 0, 0.92, depth / 2 + 0.08, woodFrameMat);
      addBox(tracker, building, doorWidth - 0.18, 1.08, 0.04, 0, 0.98, depth / 2 + 0.14, signMat);
      for (const windowX of [-width * 0.28, width * 0.28]) {
        addBox(tracker, building, 0.88, 0.92, 0.06, windowX, 1.2, depth / 2 + 0.08, shojiPaperMat);
        for (const railX of [-0.28, 0, 0.28]) {
          addBox(tracker, building, 0.04, 0.92, 0.08, windowX + railX, 1.2, depth / 2 + 0.12, woodFrameMat);
        }
        addBox(tracker, building, 0.88, 0.05, 0.08, windowX, 1.2, depth / 2 + 0.12, woodFrameMat);
      }

      if (id === 'temple') {
        addBox(tracker, building, 0.18, 2.25, 0.18, -1.85, 1.35, depth / 2 + 0.25, toriiMat);
        addBox(tracker, building, 0.18, 2.25, 0.18, 1.85, 1.35, depth / 2 + 0.25, toriiMat);
        addBox(tracker, building, 4.5, 0.24, 0.32, 0, 2.55, depth / 2 + 0.25, toriiMat);
        addBox(tracker, building, 4.9, 0.16, 0.4, 0, 2.78, depth / 2 + 0.25, roofStyleMat);
      }

      if (id === 'market' || id === 'shops' || id === 'arcade') {
        addBox(tracker, building, 1.45, 0.58, 0.12, 0, 1.75, depth / 2 + 0.16, signMat);
        for (const x of [-0.46, 0, 0.46]) {
          addBox(tracker, building, 0.36, 0.52, 0.1, x, 1.36, depth / 2 + 0.2, signMat);
        }
      }

      if (id === 'gardens') {
        const paddyMat = tracker.mat({ color: '#77a75b', roughness: 0.82 });
        const waterMat = tracker.mat({ color: '#7fc5bc', roughness: 0.2, metalness: 0.12 });
        for (const px of [-2.0, 0, 2.0]) {
          addBox(tracker, building, 1.72, 0.08, 1.4, px, 0.34, -depth / 2 - 0.72, paddyMat);
          addBox(tracker, building, 1.5, 0.025, 1.12, px, 0.4, -depth / 2 - 0.72, waterMat);
          for (let rice = -1; rice <= 1; rice++) {
            addCyl(tracker, building, 0.035, 0.045, 0.54, 6, px + rice * 0.36, 0.66, -depth / 2 - 0.72, bambooMat);
          }
        }
      }
      addTownLandmarkSilhouette(tracker, building, id, width, depth, bodyHeight, {
        wall: wallMat,
        trim: woodFrameMat,
        roof: roofStyleMat,
        accent: signMat,
      });
      g.add(building);
    });

    const pathMat = tracker.mat({ color: '#a69a82', roughness: 0.96 });
    const addVillagePath = (x1: number, z1: number, x2: number, z2: number, width: number) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const length = Math.hypot(dx, dz);
      const path = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(width, 0.1, length)), pathMat);
      path.position.set((x1 + x2) / 2, groundHeightAt((x1 + x2) / 2, (z1 + z2) / 2) + 0.1, (z1 + z2) / 2);
      path.rotation.y = Math.atan2(dx, dz);
      path.receiveShadow = true;
      g.add(path);
    };
    addVillagePath(0, -35, 0, 35, 2.8);
    addVillagePath(-26, 0, 26, 0, 2.8);
    addVillagePath(-24, -16, -14, -5, 2.5);
    addVillagePath(-14, -5, -14, 14, 2.5);
    addVillagePath(13, -23, 24, 15, 2.5);
    addVillagePath(0, 11, 0, 34, 2.5);

    const buildStoneLantern = (x: number, z: number) => {
      const lantern = new THREE.Group();
      lantern.position.set(x, groundHeightAt(x, z), z);
      addBox(tracker, lantern, 0.68, 0.16, 0.68, 0, 0.08, 0, stoneMat);
      addCyl(tracker, lantern, 0.12, 0.16, 0.72, 12, 0, 0.52, 0, stoneMat);
      addBox(tracker, lantern, 0.5, 0.48, 0.5, 0, 1.1, 0, paperGlow);
      addCone(tracker, lantern, 0.46, 0.28, 4, 0, 1.48, 0, roofMat);
      addBox(tracker, lantern, 0.16, 0.12, 0.16, 0, 1.68, 0, stoneMat);
      g.add(lantern);
    };

    buildTorii(0, -18.5, 1);
    buildTorii(0, 11.4, 0.86);

    [
      [-22, -32],
      [22, -32],
      [-38, -7],
      [38, -7],
      [-34, 24],
      [34, 24],
    ].forEach(([x, z], index) => buildSakura(x, z, index % 2 === 0 ? 1 : 0.86, index));

    [
      [-40, -22, 0.2],
      [40, -22, -0.2],
      [-40, 18, 0.1],
      [40, 18, -0.1],
    ].forEach(([x, z, rotationY]) => buildMachiya(x, z, rotationY));

    [
      [-3.5, -20.2],
      [3.5, -20.2],
      [-3.5, 10.1],
      [3.5, 10.1],
    ].forEach(([x, z]) => buildStoneLantern(x, z));

    const bambooClusters: Array<[number, number]> = [
      [-42, -31],
      [42, -31],
      [-43, 5],
      [43, 5],
    ];
    bambooClusters.forEach(([x, z], clusterIndex) => {
      const cluster = new THREE.Group();
      cluster.position.set(x, groundHeightAt(x, z), z);
      for (let stalkIndex = 0; stalkIndex < 5; stalkIndex++) {
        const angle = (stalkIndex / 5) * Math.PI * 2;
        const stalkX = Math.cos(angle) * 0.42;
        const stalkZ = Math.sin(angle) * 0.42;
        const height = 3.2 + ((stalkIndex + clusterIndex) % 3) * 0.48;
        const stalk = addCyl(
          tracker,
          cluster,
          0.055,
          0.075,
          height,
          10,
          stalkX,
          height / 2,
          stalkZ,
          bambooMat
        );
        stalk.rotation.z = Math.cos(angle) * 0.06;
        for (let node = 1; node <= 3; node++) {
          const ring = new THREE.Mesh(
            tracker.trackGeo(new THREE.TorusGeometry(0.058, 0.012, 5, 10)),
            bambooNodeMat
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(stalkX, node * height * 0.25, stalkZ);
          cluster.add(ring);
        }
      }
      g.add(cluster);
    });
  } else if (getTownStylePalette(season)) {
    const palette = getTownStylePalette(season)!;
    const pathMat = tracker.mat({ color: palette.path, roughness: 0.96 });
    const wallMat = tracker.mat({ color: palette.wall, roughness: 0.9 });
    const timberMat = tracker.mat({ color: palette.timber, roughness: 0.92 });
    const roofMat = tracker.mat({ color: palette.roof, roughness: 0.88 });
    const accentMat = tracker.mat({
      color: palette.accent,
      emissive: season === 'futuristic_city' || season === 'fantasy_realm' ? palette.accent : '#000000',
      emissiveIntensity: season === 'futuristic_city' || season === 'fantasy_realm' ? 0.48 : 0,
      roughness: 0.56,
    });
    lampCollector?.push(accentMat);

    const addPath = (x1: number, z1: number, x2: number, z2: number, width: number) => {
      const dx = x2 - x1;
      const dz = z2 - z1;
      const length = Math.hypot(dx, dz);
      const path = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(width, 0.1, length)), pathMat);
      path.position.set((x1 + x2) / 2, groundHeightAt((x1 + x2) / 2, (z1 + z2) / 2) + 0.1, (z1 + z2) / 2);
      path.rotation.y = Math.atan2(dx, dz);
      path.receiveShadow = true;
      g.add(path);
    };
    addPath(0, -37, 0, 37, 3.2);
    addPath(-38, 0, 38, 0, 3.2);
    addPath(-30, -20, -14, -5, 2.8);
    addPath(14, -24, 28, 12, 2.8);
    addPath(-16, 8, 16, 8, 2.8);

    const landmarkSizes: Partial<Record<IslandLandmarkId, [number, number, number]>> = {
      community: [7.6, 5.8, 2.7],
      gardens: [4.8, 4.0, 2.0],
      market: [5.2, 3.8, 2.0],
      shops: [4.7, 3.6, 2.1],
      lifestyle: [4.4, 3.8, 2.0],
      company: [5.2, 4.0, 3.4],
      bank: [4.7, 4.0, 2.8],
      job_board: [4.6, 3.8, 2.2],
      library: [4.8, 4.2, 2.6],
      temple: [5.8, 4.6, 2.4],
      school: [6.4, 4.4, 2.2],
      police: [4.4, 3.6, 2.2],
      hospital: [6.2, 4.4, 2.2],
      arcade: [5.4, 4.0, 2.4],
    };
    const landmarks = Object.values(LANDMARK_MAP);
    landmarks.forEach((landmark, index) => {
      const building = new THREE.Group();
      building.position.set(landmark.x, groundHeightAt(landmark.x, landmark.z), landmark.z);
      const [width, depth, height] = landmarkSizes[landmark.id] || [4.8, 3.8, 2.35];
      addRoundedBox(tracker, building, width + 0.45, 0.2, depth + 0.45, 0.12, 0, 0.1, 0, timberMat, 0.03);
      addRoundedBox(tracker, building, width, height, depth, 0.16, 0, 0.2 + height / 2, 0, wallMat, 0.04);
      addRoundedBox(tracker, building, 0.82, 1.42, 0.12, 0.04, 0, 0.92, depth / 2 + 0.08, timberMat, 0.02);
      for (const x of [-width * 0.28, width * 0.28]) {
        addRoundedBox(tracker, building, 0.72, 0.68, 0.08, 0.03, x, 1.35, depth / 2 + 0.07, accentMat, 0.02);
      }

      if (season === 'futuristic_city') {
        addRoundedBox(tracker, building, width + 0.2, 0.28, depth + 0.2, 0.12, 0, 0.28 + height, 0, roofMat, 0.08);
        for (const x of [-width * 0.32, 0, width * 0.32]) {
          addRoundedBox(tracker, building, 0.11, height * 0.8, 0.09, 0.04, x, 0.26 + height * 0.56, depth / 2 + 0.08, accentMat, 0.02);
        }
      } else if (season === 'fantasy_realm') {
        const dome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1, 12, 10)), roofMat);
        dome.scale.set(width * 0.48, 0.82, depth * 0.55);
        dome.position.set(0, 0.2 + height + 0.3, 0);
        building.add(dome);
        const crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.3, 1)), accentMat);
        crystal.position.set(0, height + 1.25, 0);
        building.add(crystal);
      } else if (season === 'medieval_town') {
        addGablePrism(tracker, building, width + 0.55, 1.32, depth + 0.5, 0, 0.2 + height, 0, roofMat, 0.04);
        addCyl(tracker, building, 0.46, 0.4, height + 0.8, 8, -width * 0.37, 0.2 + (height + 0.8) / 2, 0, timberMat);
        addCone(tracker, building, 0.52, 0.55, 8, -width * 0.37, height + 0.8, 0, accentMat);
      } else if (season === 'thai_village') {
        addRoundedBox(tracker, building, width + 0.2, 0.14, depth + 0.3, 0.05, 0, 0.2 + height * 0.64, 0, timberMat, 0.02);
        addGablePrism(tracker, building, width + 0.55, 1.28, depth + 0.55, 0, 0.2 + height, 0, roofMat, 0.04);
        for (const x of [-width * 0.36, width * 0.36]) {
          addCyl(tracker, building, 0.07, 0.06, 0.9, 8, x, 0.6, depth * 0.35, timberMat);
        }
      } else if (season === 'cowboy_town' || season === 'pirate_village') {
        addGablePrism(tracker, building, width + 0.6, 1.12, depth + 0.5, 0, 0.2 + height, 0, roofMat, 0.04);
        addRoundedBox(tracker, building, width + 0.4, 0.12, 0.5, 0.04, 0, 1.92, depth / 2 + 0.32, timberMat, 0.025);
        if (season === 'pirate_village') {
          addCyl(tracker, building, 0.05, 0.06, 1.55, 8, width * 0.28, height + 1.0, 0, timberMat);
          addBox(tracker, building, 0.62, 0.42, 0.04, width * 0.28 + 0.3, height + 0.86, 0, accentMat);
        }
      } else {
        addGablePrism(tracker, building, width + 0.55, 1.15, depth + 0.5, 0, 0.2 + height, 0, roofMat, 0.04);
        if (season === 'chinese_village') {
          for (const side of [-1, 1]) {
            const eave = addRoundedBox(tracker, building, 0.58, 0.1, 0.45, 0.03, side * (width / 2 + 0.12), height + 0.12, 0, accentMat, 0.025);
            eave.rotation.z = side * -0.18;
          }
        }
      }
      addTownLandmarkSilhouette(tracker, building, landmark.id, width, depth, height, {
        wall: wallMat,
        trim: timberMat,
        roof: roofMat,
        accent: accentMat,
      });
      building.userData.landmarkId = landmark.id;
      g.add(building);
    });

    const addStyledTree = (x: number, z: number, index: number) => {
      const tree = new THREE.Group();
      tree.position.set(x, groundHeightAt(x, z), z);
      const trunk = tracker.mat({ color: season === 'futuristic_city' ? '#334d62' : '#65442f', roughness: 0.94 });
      addCyl(tracker, tree, 0.14, 0.2, 2.2, 10, 0, 1.1, 0, trunk);
      const crownMat = tracker.mat({
        color: season === 'fantasy_realm' ? palette.accent : season === 'futuristic_city' ? '#36a3a8' : ['#4f7d45', '#668b4c', '#83934d'][index % 3],
        emissive: season === 'fantasy_realm' || season === 'futuristic_city' ? palette.accent : '#000000',
        emissiveIntensity: season === 'fantasy_realm' || season === 'futuristic_city' ? 0.2 : 0,
        roughness: 0.88,
      });
      const crown = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1.0, 12, 10)), crownMat);
      crown.scale.set(1.3, 1.15, 1.2);
      crown.position.y = 2.45;
      tree.add(crown);
      g.add(tree);
    };
    [
      [-39, -28],
      [39, -28],
      [-40, 4],
      [40, 4],
      [-33, 30],
      [33, 30],
    ].forEach(([x, z], index) => addStyledTree(x, z, index));
  }

  return g;
}

export interface TreasureChestHandle {
  chestId: string;
  group: THREE.Group;
  crystal: THREE.Mesh | null;
  halo: THREE.Mesh | null;
  opened: boolean;
}

export interface LitterMeshHandle {
  litterId: string;
  group: THREE.Group;
  sparkleRing: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface TreasureChestInput {
  id: string;
  x: number;
  z: number;
  accentHex: string;
}

export interface VolunteerLitterInput {
  id: string;
  kind: 'plastic_bottle' | 'soda_can' | 'paper_cup' | 'snack_bag';
  x: number;
  z: number;
}

export function buildTreasureChestLayer(
  tracker: IslandAssetTracker,
  chests: TreasureChestInput[],
  openedChestIds: string[]
): {
  group: THREE.Group;
  hitboxes: THREE.Mesh[];
  handles: TreasureChestHandle[];
} {
  const layer = new THREE.Group();
  const hitboxes: THREE.Mesh[] = [];
  const handles: TreasureChestHandle[] = [];
  const openedSet = new Set(openedChestIds);

  const woodChestMat = tracker.mat({ color: '#78350f', roughness: 0.72 });
  const goldTrimMat = tracker.mat({ color: '#f59e0b', roughness: 0.25, metalness: 0.8 });
  const dimTrimMat = tracker.mat({ color: '#94a3b8', roughness: 0.55, metalness: 0.35 });

  chests.forEach((chest, idx) => {
    const isOpened = openedSet.has(chest.id);
    const gy = groundHeightAt(chest.x, chest.z);
    const g = new THREE.Group();
    g.position.set(chest.x, gy, chest.z);
    g.rotation.y = (idx * Math.PI) / 4;

    // Stone pedestal base
    addCyl(tracker, g, 1.05, 1.18, 0.2, 16, 0, 0.1, 0, dimTrimMat, true);

    // Chest body
    addRoundedBox(tracker, g, 1.35, 0.72, 0.92, 0.08, 0, 0.54, 0, woodChestMat, 0.03);
    addBox(tracker, g, 1.4, 0.12, 0.96, 0, 0.86, 0, isOpened ? dimTrimMat : goldTrimMat);
    addBox(tracker, g, 0.18, 0.28, 0.12, 0, 0.68, 0.48, isOpened ? dimTrimMat : goldTrimMat);

    // Lid (tilted open if already solved today)
    const lid = new THREE.Group();
    lid.position.set(0, 0.9, -0.44);
    lid.rotation.x = isOpened ? -0.95 : 0;
    const lidBox = addRoundedBox(
      tracker,
      lid,
      1.36,
      0.34,
      0.92,
      0.1,
      0,
      0.14,
      0.44,
      woodChestMat,
      0.03
    );
    lidBox.castShadow = true;
    addBox(tracker, lid, 1.4, 0.1, 0.95, 0, 0.04, 0.44, isOpened ? dimTrimMat : goldTrimMat);
    g.add(lid);

    let crystal: THREE.Mesh | null = null;
    let halo: THREE.Mesh | null = null;

    if (!isOpened) {
      const crystalMat = tracker.mat({
        color: chest.accentHex,
        emissive: chest.accentHex,
        emissiveIntensity: 0.85,
        roughness: 0.18,
        metalness: 0.3,
      });
      crystal = new THREE.Mesh(tracker.trackGeo(new THREE.OctahedronGeometry(0.38, 0)), crystalMat);
      crystal.position.set(0, 2.05, 0);
      crystal.castShadow = true;
      g.add(crystal);

      const haloGeo = tracker.trackGeo(new THREE.RingGeometry(1.3, 1.65, 28));
      haloGeo.rotateX(-Math.PI / 2);
      const haloMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: chest.accentHex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        })
      );
      halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.y = 0.06;
      g.add(halo);
    }

    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.75, 1.75, 3.2, 12)),
      tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.y = 1.4;
    hitbox.userData.treasureChestId = chest.id;
    g.add(hitbox);
    hitboxes.push(hitbox);

    layer.add(g);
    handles.push({
      chestId: chest.id,
      group: g,
      crystal,
      halo,
      opened: isOpened,
    });
  });

  return { group: layer, hitboxes, handles };
}

export function buildVolunteerLitterLayer(
  tracker: IslandAssetTracker,
  spots: VolunteerLitterInput[],
  collectedLitterIds: string[]
): {
  group: THREE.Group;
  hitboxes: THREE.Mesh[];
  handles: LitterMeshHandle[];
} {
  const layer = new THREE.Group();
  const hitboxes: THREE.Mesh[] = [];
  const handles: LitterMeshHandle[] = [];
  const collectedSet = new Set(collectedLitterIds);

  const bottleMat = tracker.mat({ color: '#38bdf8', roughness: 0.22, transparent: true, opacity: 0.88 });
  const capMat = tracker.mat({ color: '#0284c7', roughness: 0.4 });
  const canMat = tracker.mat({ color: '#ef4444', roughness: 0.3, metalness: 0.65 });
  const cupMat = tracker.mat({ color: '#f8fafc', roughness: 0.65 });
  const lidMat = tracker.mat({ color: '#b45309', roughness: 0.5 });
  const bagMat = tracker.mat({ color: '#f59e0b', roughness: 0.55 });
  const ringMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#34d399',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    })
  );
  const ringGeo = tracker.trackGeo(new THREE.RingGeometry(0.58, 0.78, 22));
  ringGeo.rotateX(-Math.PI / 2);

  spots.forEach((spot, idx) => {
    if (collectedSet.has(spot.id)) return;
    const gy = groundHeightAt(spot.x, spot.z);
    const g = new THREE.Group();
    g.position.set(spot.x, gy, spot.z);

    if (spot.kind === 'plastic_bottle') {
      const body = addCyl(tracker, g, 0.16, 0.16, 0.52, 10, 0, 0.2, 0, bottleMat, true);
      body.rotation.z = Math.PI / 2.2;
      body.rotation.y = idx * 0.8;
      const cap = addCyl(tracker, g, 0.08, 0.08, 0.1, 8, 0.28, 0.23, 0, capMat, false);
      cap.rotation.z = Math.PI / 2.2;
    } else if (spot.kind === 'soda_can') {
      const can = addCyl(tracker, g, 0.14, 0.14, 0.38, 12, 0, 0.16, 0, canMat, true);
      can.rotation.z = Math.PI / 2.3;
      can.rotation.y = idx * 1.1;
    } else if (spot.kind === 'paper_cup') {
      addCyl(tracker, g, 0.2, 0.14, 0.42, 12, 0, 0.22, 0, cupMat, true);
      addCyl(tracker, g, 0.22, 0.22, 0.06, 12, 0, 0.44, 0, lidMat, false);
    } else {
      const bag = addRoundedBox(tracker, g, 0.46, 0.14, 0.34, 0.05, 0, 0.11, 0, bagMat, 0.02);
      bag.rotation.y = idx * 0.7;
    }

    const sparkleRing = new THREE.Mesh(ringGeo, ringMat);
    sparkleRing.position.y = 0.06;
    g.add(sparkleRing);

    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 10)),
      tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }))
    );
    hitbox.position.y = 0.8;
    hitbox.userData.litterId = spot.id;
    g.add(hitbox);
    hitboxes.push(hitbox);

    layer.add(g);
    handles.push({
      litterId: spot.id,
      group: g,
      sparkleRing,
      baseY: gy,
      phase: idx * 0.9,
    });
  });

  return { group: layer, hitboxes, handles };
}

export interface CoinRushMeshHandle {
  spawnId: string;
  x: number;
  z: number;
  group: THREE.Group;
  spinner: THREE.Mesh;
  ring: THREE.Mesh;
  baseSpinY: number;
  phase: number;
}

export interface CoinRushSpawnInput {
  id: string;
  kind: 'coin' | 'star';
  x: number;
  z: number;
}

export function buildCoinRushLayer(
  tracker: IslandAssetTracker,
  spawns: CoinRushSpawnInput[],
  collectedIds: string[]
): {
  group: THREE.Group;
  hitboxes: THREE.Mesh[];
  handles: CoinRushMeshHandle[];
} {
  const layer = new THREE.Group();
  const hitboxes: THREE.Mesh[] = [];
  const handles: CoinRushMeshHandle[] = [];
  const collectedSet = new Set(collectedIds);

  const coinGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 18));
  coinGeo.rotateX(Math.PI / 2);
  const coinMat = tracker.mat({
    color: '#facc15',
    emissive: '#f59e0b',
    emissiveIntensity: 0.65,
    metalness: 0.72,
    roughness: 0.22,
  });

  const starGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.46, 0));
  const starMat = tracker.mat({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.85,
    metalness: 0.38,
    roughness: 0.18,
  });

  const ringGeo = tracker.trackGeo(new THREE.RingGeometry(0.65, 0.88, 22));
  ringGeo.rotateX(-Math.PI / 2);
  const goldRingMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
    })
  );
  const starRingMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
    })
  );

  const hitboxGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 10));
  const hitboxMat = tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }));

  spawns.forEach((spawn, idx) => {
    if (collectedSet.has(spawn.id)) return;
    const gy = groundHeightAt(spawn.x, spawn.z);
    const g = new THREE.Group();
    g.position.set(spawn.x, gy, spawn.z);

    const isStar = spawn.kind === 'star';
    const spinner = new THREE.Mesh(isStar ? starGeo : coinGeo, isStar ? starMat : coinMat);
    const baseSpinY = isStar ? 1.25 : 1.05;
    spinner.position.y = baseSpinY;
    spinner.castShadow = true;
    g.add(spinner);

    const ring = new THREE.Mesh(ringGeo, isStar ? starRingMat : goldRingMat);
    ring.position.y = 0.08;
    g.add(ring);

    const hitbox = new THREE.Mesh(hitboxGeo, hitboxMat);
    hitbox.position.y = 1.0;
    hitbox.userData.rushCoinId = spawn.id;
    g.add(hitbox);
    hitboxes.push(hitbox);

    layer.add(g);
    handles.push({
      spawnId: spawn.id,
      x: spawn.x,
      z: spawn.z,
      group: g,
      spinner,
      ring,
      baseSpinY,
      phase: idx * 0.75,
    });
  });

  return { group: layer, hitboxes, handles };
}

export interface JumpPadDef {
  id: string;
  labelTh: string;
  x: number;
  z: number;
  accentHex: string;
}

export const ISLAND_JUMP_PADS: JumpPadDef[] = [
  { id: 'pad_plaza', labelTh: 'แท่นเด้งจัตุรัสกลาง', x: 5.2, z: 6.2, accentHex: '#22d3ee' },
  { id: 'pad_meadow', labelTh: 'แท่นเด้งทุ่งสวนเหนือ', x: -5.5, z: -8.5, accentHex: '#a3e635' },
  { id: 'pad_canal', labelTh: 'แท่นเด้งริมคลองอาเขต', x: 8.5, z: 13.5, accentHex: '#f472b6' },
];

export interface JumpPadMeshHandle {
  padId: string;
  x: number;
  z: number;
  baseY: number;
  group: THREE.Group;
  disc: THREE.Mesh;
  halo: THREE.Mesh;
  springCore: THREE.Mesh;
  bouncePhase: number;
  phaseOffset: number;
}

export function buildJumpPadLayer(tracker: IslandAssetTracker): {
  group: THREE.Group;
  handles: JumpPadMeshHandle[];
} {
  const layer = new THREE.Group();
  const handles: JumpPadMeshHandle[] = [];

  const rimMat = tracker.mat({ color: '#1e293b', roughness: 0.45, metalness: 0.35 });
  const steelMat = tracker.mat({ color: '#94a3b8', roughness: 0.3, metalness: 0.72 });

  const rimGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.38, 1.52, 0.24, 24));
  const springGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.62, 0.75, 0.22, 16));
  const discGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.12, 1.16, 0.14, 24));
  const haloGeo = tracker.trackGeo(new THREE.RingGeometry(1.48, 1.76, 28));
  haloGeo.rotateX(-Math.PI / 2);

  ISLAND_JUMP_PADS.forEach((pad, idx) => {
    const gy = groundHeightAt(pad.x, pad.z);
    const g = new THREE.Group();
    g.position.set(pad.x, gy, pad.z);

    // 1. Rubber/metal outer rim grounded flush on terrain
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.y = 0.12;
    rim.castShadow = true;
    rim.receiveShadow = true;
    g.add(rim);

    // 2. Inner spring cylinder core
    const springCore = new THREE.Mesh(springGeo, steelMat);
    springCore.position.y = 0.24;
    g.add(springCore);

    // 3. Glowing neon bounce pad top disc
    const discMat = tracker.mat({
      color: pad.accentHex,
      emissive: pad.accentHex,
      emissiveIntensity: 0.75,
      roughness: 0.22,
      metalness: 0.18,
    });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = 0.32;
    disc.castShadow = true;
    g.add(disc);

    // 4. Pulsing ground energy ring
    const haloMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: pad.accentHex,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
      })
    );
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 0.05;
    g.add(halo);

    layer.add(g);
    handles.push({
      padId: pad.id,
      x: pad.x,
      z: pad.z,
      baseY: gy,
      group: g,
      disc,
      halo,
      springCore,
      bouncePhase: 0,
      phaseOffset: idx * 1.1,
    });
  });

  return { group: layer, handles };
}

interface BurstSparkSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  active: boolean;
}

interface BurstRingSlot {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  life: number;
  maxScale: number;
  active: boolean;
}

export interface BurstParticlePool {
  group: THREE.Group;
  trigger: (x: number, y: number, z: number, colorHex?: string, count?: number, ringScale?: number) => void;
  update: (dt: number) => void;
}

export function createBurstParticlePool(tracker: IslandAssetTracker): BurstParticlePool {
  const group = new THREE.Group();
  const sparkGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const ringGeo = tracker.trackGeo(new THREE.RingGeometry(0.55, 0.85, 24));
  ringGeo.rotateX(-Math.PI / 2);

  const sparks: BurstSparkSlot[] = [];
  for (let i = 0; i < 30; i += 1) {
    const mat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#facc15',
        transparent: true,
        opacity: 0,
      })
    );
    const mesh = new THREE.Mesh(sparkGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    sparks.push({
      mesh,
      mat,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      life: 0.65,
      active: false,
    });
  }

  const rings: BurstRingSlot[] = [];
  for (let i = 0; i < 4; i += 1) {
    const mat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    rings.push({
      mesh,
      mat,
      age: 0,
      life: 0.55,
      maxScale: 3.2,
      active: false,
    });
  }

  let sparkCursor = 0;
  let ringCursor = 0;

  const trigger = (
    x: number,
    y: number,
    z: number,
    colorHex = '#facc15',
    count = 10,
    ringScale = 3.0
  ) => {
    const clampedCount = Math.min(sparks.length, Math.max(3, count));
    for (let i = 0; i < clampedCount; i += 1) {
      const slot = sparks[sparkCursor];
      sparkCursor = (sparkCursor + 1) % sparks.length;
      const angle = (i / clampedCount) * Math.PI * 2 + Math.random() * 0.45;
      const speed = 3.2 + Math.random() * 4.4;
      slot.vx = Math.cos(angle) * speed;
      slot.vy = 4.5 + Math.random() * 5.2;
      slot.vz = Math.sin(angle) * speed;
      slot.age = 0;
      slot.life = 0.55 + Math.random() * 0.35;
      slot.active = true;
      slot.mat.color.set(colorHex);
      slot.mat.opacity = 1;
      slot.mesh.position.set(x, y, z);
      slot.mesh.scale.setScalar(1.0);
      slot.mesh.visible = true;
    }

    const ring = rings[ringCursor];
    ringCursor = (ringCursor + 1) % rings.length;
    ring.age = 0;
    ring.life = 0.52;
    ring.maxScale = ringScale;
    ring.active = true;
    ring.mat.color.set(colorHex);
    ring.mat.opacity = 0.9;
    ring.mesh.position.set(x, Math.max(y, groundHeightAt(x, z) + 0.08), z);
    ring.mesh.scale.setScalar(0.45);
    ring.mesh.visible = true;
  };

  const update = (dt: number) => {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    for (let i = 0; i < sparks.length; i += 1) {
      const s = sparks[i];
      if (!s.active) continue;
      s.age += safeDt;
      if (s.age >= s.life) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.vy -= 14.5 * safeDt;
      s.mesh.position.x += s.vx * safeDt;
      s.mesh.position.y += s.vy * safeDt;
      s.mesh.position.z += s.vz * safeDt;
      s.mesh.rotation.x += 6.5 * safeDt;
      s.mesh.rotation.y += 7.2 * safeDt;
      const t = s.age / s.life;
      s.mat.opacity = Math.max(0, 1 - t);
      s.mesh.scale.setScalar(Math.max(0.15, 1.15 - t * 0.85));
    }

    for (let i = 0; i < rings.length; i += 1) {
      const r = rings[i];
      if (!r.active) continue;
      r.age += safeDt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = r.age / r.life;
      const sc = 0.45 + (r.maxScale - 0.45) * (1 - (1 - t) * (1 - t));
      r.mesh.scale.setScalar(sc);
      r.mat.opacity = Math.max(0, 0.85 * (1 - t));
    }
  };

  return { group, trigger, update };
}
