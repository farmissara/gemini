import * as THREE from 'three';
import type {
  CityCitizen,
  CityDistrictId,
  CityHomeId,
  CityPetId,
  CityVehicleId,
  LifeCityState,
} from '../../../lib/lifeCityEngine';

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
    nameTh: 'จัตุรัสกลางเกาะ & P2P',
    shortNameTh: 'จัตุรัสชุมชน',
    subtitleTh: 'น้ำพุกลางเกาะ ตลาด P2P และอันดับเมือง',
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
    subtitleTh: 'ซื้อขายผลผลิต หุ้นโภคภัณฑ์ & สลากชุมชน',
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
    nameTh: 'สถานีตำรวจชุมชน',
    shortNameTh: 'สถานีตำรวจ',
    subtitleTh: 'ออกสายตรวจ ตรวจสอบประวัติ & ประกันตัว',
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
    nameTh: 'GeminArcade ท่าเรือเกมส์',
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

export function islandRadiusAtAngle(theta: number): number {
  return (
    38.0 +
    2.2 * Math.cos(theta * 3 + 0.4) +
    1.4 * Math.sin(theta * 5 - 0.8) +
    0.8 * Math.cos(theta * 2)
  );
}

export function groundHeightAt(x: number, z: number): number {
  if (Math.abs(x) < 4.4 && z >= 25 && z <= 40) {
    return 0.14;
  }

  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const coastR = islandRadiusAtAngle(theta);

  if (r > coastR + 2.5) {
    return -1.65;
  }

  if (r > coastR - 4.2) {
    const t = THREE.MathUtils.clamp((r - (coastR - 4.2)) / 6.7, 0, 1);
    return THREE.MathUtils.lerp(0.18, -1.65, t * t * (3 - 2 * t));
  }

  const onNSRoad = Math.abs(x) < 3.1 && z > -30 && z < 32;
  const onEWRoad = Math.abs(z) < 3.1 && Math.abs(x) < 30;
  const onRingRoad = Math.abs(r - 17.5) < 2.6;
  const inPlaza = r < 8.5;

  if (onNSRoad || onEWRoad || onRingRoad || inPlaza) {
    return 0.08;
  }

  for (let i = 0; i < ISLAND_LANDMARKS.length; i++) {
    const lm = ISLAND_LANDMARKS[i];
    if (Math.hypot(x - lm.x, z - lm.z) < 6.4) {
      return 0.12;
    }
  }

  const hill =
    0.55 +
    0.42 * Math.sin(x * 0.14) * Math.cos(z * 0.14) +
    0.25 * Math.cos((x + z) * 0.09);

  const edgeFade = THREE.MathUtils.clamp((coastR - 5.5 - r) / 5.0, 0, 1);
  return Math.max(0.12, hill * edgeFade + 0.12);
}

export function clampToIsland(x: number, z: number): { x: number; z: number } {
  if (Math.abs(x) < 3.6 && z >= 25 && z <= 38) {
    return {
      x: THREE.MathUtils.clamp(x, -3.2, 3.2),
      z: THREE.MathUtils.clamp(z, 25, 37.2),
    };
  }
  const theta = Math.atan2(z, x);
  const maxR = islandRadiusAtAngle(theta) - 3.6;
  const r = Math.hypot(x, z);
  if (r <= maxR) return { x, z };
  const s = maxR / Math.max(0.001, r);
  return { x: x * s, z: z * s };
}

export interface PlayerRigHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  vehicleGroup: THREE.Group;
  petGroup: THREE.Group;
}

export interface CitizenRigHandle {
  citizenId: string;
  root: THREE.Group;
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

function createWindowFacadeTexture(tracker: IslandAssetTracker, cols = 4, rows = 6): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 256);
    const padX = 16;
    const padY = 14;
    const cellW = (256 - padX * 2) / cols;
    const cellH = (256 - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = (r * 3 + c * 5) % 4 !== 0;
        ctx.fillStyle = lit ? '#7dd3fc' : '#0f172a';
        ctx.fillRect(padX + c * cellW + 5, padY + r * cellH + 5, cellW - 10, cellH - 10);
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
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(0, 0, 9, 256);
    ctx.fillRect(119, 0, 9, 256);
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
    ctx.fillStyle = '#92542b';
    ctx.fillRect(0, 0, 128, 256);
    ctx.fillStyle = '#783f1c';
    for (let y = 0; y < 256; y += 24) {
      ctx.fillRect(0, y, 128, 3);
    }
    ctx.fillStyle = '#a86538';
    for (let y = 6; y < 256; y += 24) {
      ctx.fillRect(4, y, 120, 10);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 4);
  return tracker.trackTex(tex);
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

  // 1. SCULPTED TERRAIN MESH WITH VERTEX COLORS (GRASS / SAND / CORAL / PLAZA)
  const terrainGeo = tracker.trackGeo(new THREE.PlaneGeometry(114, 114, 112, 112));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color('#42ab61');
  const cLush = new THREE.Color('#278048');
  const cSand = new THREE.Color('#f4d898');
  const cPlaza = new THREE.Color('#d8e0ea');
  const cSeabed = new THREE.Color('#0c4a6e');
  const tmpColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const r = Math.hypot(x, z);
    const theta = Math.atan2(z, x);
    const coastR = islandRadiusAtAngle(theta);

    if (y < -0.25) {
      tmpColor.copy(cSeabed);
    } else if (r > coastR - 4.3 && !(Math.abs(x) < 4.5 && z >= 25)) {
      tmpColor.copy(cSand);
    } else if (r < 8.5) {
      tmpColor.copy(cPlaza);
    } else {
      const n = 0.5 + 0.5 * Math.sin(x * 0.21 + z * 0.17);
      tmpColor.copy(cGrass).lerp(cLush, n);
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(
    terrainGeo,
    tracker.mat({ vertexColors: true, roughness: 0.9, metalness: 0.02 })
  );
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 2. TURQUOISE OCEAN WATER & COASTAL REEF
  const oceanGeo = tracker.trackGeo(new THREE.PlaneGeometry(340, 340, 48, 48));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = tracker.mat({
    color: '#0ea5e9',
    roughness: 0.14,
    metalness: 0.2,
    transparent: true,
    opacity: 0.88,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -0.58;
  oceanMesh.receiveShadow = true;
  worldGroup.add(oceanMesh);

  const reefMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(35.5, 47, 64)),
    tracker.mat({
      color: '#38bdf8',
      roughness: 0.4,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
    })
  );
  reefMesh.rotation.x = -Math.PI / 2;
  reefMesh.position.y = -0.45;
  worldGroup.add(reefMesh);

  // Coastal sculpted granite boulders around shoreline
  const rockMat = tracker.mat({ color: '#64748b', roughness: 0.88, metalness: 0.04 });
  const rockCount = 26;
  const rockInst = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.DodecahedronGeometry(0.95, 1)),
    rockMat,
    rockCount
  );
  const rockDummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + 0.18;
    if (Math.abs(Math.sin(a) - 1) < 0.12 && Math.cos(a) < 0.25) continue; // keep pier clear
    const r = islandRadiusAtAngle(a) - 1.1;
    const rx = Math.cos(a) * r;
    const rz = Math.sin(a) * r;
    rockDummy.position.set(rx, groundHeightAt(rx, rz) + 0.15, rz);
    rockDummy.rotation.set(i * 0.4, i * 1.1, i * 0.3);
    rockDummy.scale.set(1.1 + (i % 3) * 0.35, 0.65 + (i % 2) * 0.25, 0.95 + (i % 4) * 0.2);
    rockDummy.updateMatrix();
    rockInst.setMatrixAt(i, rockDummy.matrix);
  }
  rockInst.castShadow = true;
  rockInst.receiveShadow = true;
  rockInst.computeBoundingSphere();
  worldGroup.add(rockInst);

  // 3. PAVED ROADS & ARCADE BOARDWALK PIER
  const roadTex = createRoadAsphaltTexture(tracker);
  const roadMat = tracker.mat({ map: roadTex, roughness: 0.85, metalness: 0.04 });

  const nsRoad = new THREE.Mesh(tracker.trackGeo(new THREE.BoxGeometry(4.4, 0.06, 58)), roadMat);
  nsRoad.position.set(0, 0.1, 0);
  nsRoad.receiveShadow = true;
  worldGroup.add(nsRoad);

  const ewRoad = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(58, 0.06, 4.4)),
    tracker.mat({ color: '#334155', roughness: 0.86 })
  );
  ewRoad.position.set(0, 0.095, 0);
  ewRoad.receiveShadow = true;
  worldGroup.add(ewRoad);

  const loopRoad = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(15.3, 19.7, 64)),
    tracker.mat({ color: '#334155', roughness: 0.86, side: THREE.DoubleSide })
  );
  loopRoad.rotation.x = -Math.PI / 2;
  loopRoad.position.y = 0.11;
  loopRoad.receiveShadow = true;
  worldGroup.add(loopRoad);

  // Southern Pier Boardwalk leading to Arcade Dome with wooden rope-posts & curved lanterns
  const woodTex = createWoodPlankTexture(tracker);
  const pierMat = tracker.mat({ map: woodTex, roughness: 0.78 });
  addRoundedBox(tracker, worldGroup, 6.4, 0.3, 16, 0.45, 0, 0.14, 33, pierMat, 0.04, false, true);
  const pierPostMat = tracker.mat({ color: '#5c3317', roughness: 0.85 });
  const pierLampMat = tracker.mat({
    color: '#fef08a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.45,
    roughness: 0.3,
  });
  lampMaterials.push(pierLampMat);
  for (let pz = 26; pz <= 39; pz += 4.3) {
    for (const sx of [-2.8, 2.8]) {
      addCyl(tracker, worldGroup, 0.2, 0.24, 1.8, 10, sx, 0.25, pz, pierPostMat);
      const cap = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 10, 8)), pierLampMat);
      cap.position.set(sx, 1.25, pz);
      worldGroup.add(cap);
    }
  }

  // Shared Architectural PBR Materials
  const whiteStucco = tracker.mat({ color: '#f8fafc', roughness: 0.62 });
  const creamWall = tracker.mat({ color: '#fef3c7', roughness: 0.68 });
  const warmWood = tracker.mat({ color: '#9a5b2d', roughness: 0.72 });
  const darkRoof = tracker.mat({ color: '#1e293b', roughness: 0.52, metalness: 0.18 });
  const goldMat = tracker.mat({ color: '#f59e0b', roughness: 0.24, metalness: 0.72 });
  const marbleMat = tracker.mat({ color: '#e2e8f0', roughness: 0.42, metalness: 0.05 });
  const copperMat = tracker.mat({ color: '#0d9488', roughness: 0.35, metalness: 0.42 });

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

  const stonePadMat = tracker.mat({ color: '#94a3b8', roughness: 0.82 });
  const facadeTex = createWindowFacadeTexture(tracker);
  const skyScraperGlass = tracker.mat({
    map: facadeTex,
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 0.22,
    roughness: 0.22,
    metalness: 0.48,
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

  // 4. DOCKED HARBOR SAILBOATS (bobbing gracefully beside pier & coast)
  const hullMat = tracker.mat({ color: '#f8fafc', roughness: 0.45 });
  const sailMat = tracker.mat({ color: '#fef3c7', roughness: 0.6, side: THREE.DoubleSide });
  const boatConfigs = [
    { x: -12, z: 36, yaw: 0.45, phase: 0 },
    { x: 14, z: 34, yaw: -0.6, phase: 2.1 },
  ];
  boatConfigs.forEach((bc) => {
    const boat = new THREE.Group();
    boat.position.set(bc.x, -0.45, bc.z);
    boat.rotation.y = bc.yaw;
    addExtrudedVehicleHull(
      tracker,
      boat,
      [
        [-2.0, 0.35],
        [2.0, 0.35],
        [1.35, -0.25],
        [-1.35, -0.25],
      ],
      1.35,
      0,
      0,
      0,
      hullMat,
      0.08
    );
    addCyl(tracker, boat, 0.05, 0.08, 3.6, 8, 0, 1.85, 0, warmWood);
    addGablePrism(tracker, boat, 2.2, 2.8, 0.06, 0, 0.65, 0.1, sailMat, 0);
    worldGroup.add(boat);
    sailboats.push({ group: boat, baseX: bc.x, baseZ: bc.z, phase: bc.phase });
  });

  // 5. ORGANIC PALM TREES (CURVED TRUNKS + DROOPING FROND CLUSTER) & MULTI-CROWN PARK TREES
  const treePositions: { x: number; z: number; palm: boolean; scale: number }[] = [];
  for (let i = 0; i < 68; i++) {
    const a = (i / 68) * Math.PI * 2 + (i % 3) * 0.11;
    const isCoastal = i % 2 === 0;
    const r = isCoastal ? islandRadiusAtAngle(a) - 4.4 : 21 + ((i * 7) % 10);
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    if (Math.abs(tx) < 4.5 || Math.abs(tz) < 4.5) continue;
    let tooClose = false;
    for (let j = 0; j < ISLAND_LANDMARKS.length; j++) {
      if (Math.hypot(tx - ISLAND_LANDMARKS[j].x, tz - ISLAND_LANDMARKS[j].z) < 7.0) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      treePositions.push({ x: tx, z: tz, palm: isCoastal, scale: 0.85 + (i % 5) * 0.14 });
    }
  }

  const palmTrees = treePositions.filter((t) => t.palm);
  const parkTrees = treePositions.filter((t) => !t.palm);
  const dummy = new THREE.Object3D();
  const tintColor = new THREE.Color();

  if (palmTrees.length > 0) {
    // Curved palm trunk via TubeGeometry
    const palmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.22, 1.15, 0.08),
      new THREE.Vector3(0.45, 2.35, 0.15),
      new THREE.Vector3(0.55, 3.25, 0.18),
    ]);
    const curvedTrunkGeo = tracker.trackGeo(new THREE.TubeGeometry(palmCurve, 10, 0.16, 7, false));
    const trunkInst = new THREE.InstancedMesh(
      curvedTrunkGeo,
      tracker.mat({ color: '#92542b', roughness: 0.88 }),
      palmTrees.length
    );

    // Multi-blade frond canopy (flattened drooping cone + 2 crossed ellipses)
    const frondGeo = tracker.trackGeo(new THREE.ConeGeometry(1.75, 0.85, 7));
    const frondInst = new THREE.InstancedMesh(
      frondGeo,
      tracker.mat({ color: '#ffffff', roughness: 0.7 }),
      palmTrees.length * 2
    );

    palmTrees.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      const yaw = idx * 1.15;
      dummy.position.set(p.x, py, p.z);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      // Crown top follows curve end (rotated by yaw)
      const tipX = p.x + Math.cos(-yaw) * 0.55 * p.scale - Math.sin(-yaw) * 0.18 * p.scale;
      const tipZ = p.z + Math.sin(-yaw) * 0.55 * p.scale + Math.cos(-yaw) * 0.18 * p.scale;
      const tipY = py + 3.25 * p.scale;

      dummy.position.set(tipX, tipY, tipZ);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(p.scale, p.scale * 0.85, p.scale);
      dummy.updateMatrix();
      frondInst.setMatrixAt(idx * 2, dummy.matrix);

      dummy.position.set(tipX, tipY + 0.32 * p.scale, tipZ);
      dummy.rotation.set(0, yaw + 0.45, 0);
      dummy.scale.set(p.scale * 0.72, p.scale * 0.7, p.scale * 0.72);
      dummy.updateMatrix();
      frondInst.setMatrixAt(idx * 2 + 1, dummy.matrix);

      tintColor.set(idx % 2 === 0 ? '#16a34a' : '#22c55e');
      frondInst.setColorAt(idx * 2, tintColor);
      frondInst.setColorAt(idx * 2 + 1, tintColor.clone().offsetHSL(0.02, 0, 0.06));
    });
    if (frondInst.instanceColor) frondInst.instanceColor.needsUpdate = true;
    trunkInst.castShadow = true;
    frondInst.castShadow = true;
    trunkInst.computeBoundingSphere();
    frondInst.computeBoundingSphere();
    worldGroup.add(trunkInst, frondInst);
  }

  if (parkTrees.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 2.0, 8)),
      warmWood,
      parkTrees.length
    );
    const canopyInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.IcosahedronGeometry(1.1, 1)),
      tracker.mat({ color: '#ffffff', roughness: 0.74 }),
      parkTrees.length * 3
    );

    parkTrees.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      dummy.position.set(p.x, py + 1.0 * p.scale, p.z);
      dummy.rotation.set(0, idx, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const baseShade = idx % 3 === 0 ? '#15803d' : idx % 3 === 1 ? '#16a34a' : '#059669';
      const offsets: [number, number, number, number][] = [
        [0, 2.3, 0, 1.05],
        [-0.55, 2.05, 0.35, 0.78],
        [0.52, 2.15, -0.32, 0.82],
      ];
      offsets.forEach(([ox, oy, oz, s], k) => {
        dummy.position.set(p.x + ox * p.scale, py + oy * p.scale, p.z + oz * p.scale);
        dummy.rotation.set(0, idx + k, 0);
        dummy.scale.setScalar(p.scale * s);
        dummy.updateMatrix();
        canopyInst.setMatrixAt(idx * 3 + k, dummy.matrix);
        tintColor.set(baseShade).offsetHSL(0, 0, k * 0.03);
        canopyInst.setColorAt(idx * 3 + k, tintColor);
      });
    });
    if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
    trunkInst.castShadow = true;
    canopyInst.castShadow = true;
    trunkInst.computeBoundingSphere();
    canopyInst.computeBoundingSphere();
    worldGroup.add(trunkInst, canopyInst);
  }

  // Streetlamps along ring road
  const lampBulbMat = tracker.mat({
    color: '#fef08a',
    emissive: '#fbbf24',
    emissiveIntensity: 0.35,
    roughness: 0.25,
  });
  lampMaterials.push(lampBulbMat);
  const lampCount = 12;
  const lampPoles = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 2.95, 8)),
    darkRoof,
    lampCount
  );
  const lampBulbs = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.24, 12, 10)),
    lampBulbMat,
    lampCount
  );
  for (let i = 0; i < lampCount; i++) {
    const a = (i / lampCount) * Math.PI * 2 + 0.26;
    const lx = Math.cos(a) * 14.9;
    const lz = Math.sin(a) * 14.9;
    const ly = groundHeightAt(lx, lz);
    dummy.position.set(lx, ly + 1.45, lz);
    dummy.rotation.set(0, 0, 0);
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

  // Soft Multi-Puff Clouds
  const cloudsGroup = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(2.3, 12, 10)),
    tracker.mat({ color: '#ffffff', roughness: 0.95, transparent: true, opacity: 0.85 }),
    20
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cx = Math.cos(a) * 34;
    const cy = 24 + (i % 3) * 3.5;
    const cz = Math.sin(a) * 34;

    dummy.position.set(cx, cy, cz);
    dummy.scale.set(1.75 + (i % 2) * 0.45, 0.58, 1.05);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(cx + 1.8, cy + 0.45, cz + 0.6);
    dummy.scale.set(1.15, 0.48, 0.85);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  cloudsGroup.computeBoundingSphere();
  worldGroup.add(cloudsGroup);

  // 6. STREAMLINED EV CITY SHUTTLE BUS
  const evBus = new THREE.Group();
  const busBodyMat = tracker.mat({ color: '#10b981', roughness: 0.28, metalness: 0.25 });
  addExtrudedVehicleHull(
    tracker,
    evBus,
    [
      [-1.55, 0.16],
      [1.55, 0.16],
      [1.58, 0.85],
      [1.22, 1.25],
      [-1.42, 1.25],
      [-1.55, 0.9],
    ],
    1.52,
    0,
    0.16,
    0,
    busBodyMat,
    0.07
  );
  addRoundedBox(tracker, evBus, 1.56, 0.36, 2.5, 0.14, 0, 1.02, 0.05, glassMat, 0.02);
  for (const wz of [-0.92, 0.92]) {
    for (const wx of [-0.76, 0.76]) {
      const wheel = addCyl(tracker, evBus, 0.27, 0.27, 0.18, 14, wx, 0.27, wz, darkRoof);
      wheel.rotation.z = Math.PI / 2;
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

export function buildPlayerAvatarRig(
  tracker: IslandAssetTracker,
  shirtHex: string,
  vehicleId: CityVehicleId,
  petId: CityPetId
): PlayerRigHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.7 });
  const shirtMat = tracker.mat({ color: shirtHex || '#4f46e5', roughness: 0.55 });
  const pantsMat = tracker.mat({ color: '#1e293b', roughness: 0.75 });
  const hairMat = tracker.mat({ color: '#1f2937', roughness: 0.8 });

  const leftLeg = addRoundedBox(tracker, bodyGroup, 0.22, 0.6, 0.22, 0.08, -0.15, 0.31, 0, pantsMat, 0.03);
  const rightLeg = addRoundedBox(tracker, bodyGroup, 0.22, 0.6, 0.22, 0.08, 0.15, 0.31, 0, pantsMat, 0.03);
  addRoundedBox(tracker, bodyGroup, 0.6, 0.74, 0.34, 0.12, 0, 0.98, 0, shirtMat, 0.04);
  const leftArm = addRoundedBox(tracker, bodyGroup, 0.18, 0.56, 0.18, 0.06, -0.42, 0.98, 0, skinMat, 0.03);
  const rightArm = addRoundedBox(tracker, bodyGroup, 0.18, 0.56, 0.18, 0.06, 0.42, 0.98, 0, skinMat, 0.03);

  const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.32, 16, 14)), skinMat);
  head.position.set(0, 1.65, 0);
  head.castShadow = true;
  bodyGroup.add(head);
  const hair = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat
  );
  hair.position.set(0, 1.7, -0.02);
  bodyGroup.add(hair);

  const vehicleGroup = new THREE.Group();
  root.add(vehicleGroup);
  const darkTire = tracker.mat({ color: '#0f172a', roughness: 0.85 });

  if (vehicleId === 'ebike' || vehicleId === 'ev_scooter') {
    const frameHex = vehicleId === 'ev_scooter' ? '#06b6d4' : '#10b981';
    const frameMat = tracker.mat({ color: frameHex, roughness: 0.32, metalness: 0.42 });
    const wFront = addCyl(tracker, vehicleGroup, 0.28, 0.28, 0.14, 14, 0, 0.28, 0.62, darkTire);
    wFront.rotation.z = Math.PI / 2;
    const wBack = addCyl(tracker, vehicleGroup, 0.28, 0.28, 0.14, 14, 0, 0.28, -0.62, darkTire);
    wBack.rotation.z = Math.PI / 2;
    addRoundedBox(tracker, vehicleGroup, 0.22, 0.18, 1.25, 0.08, 0, 0.42, 0, frameMat, 0.02);
    addRoundedBox(tracker, vehicleGroup, 0.52, 0.08, 0.12, 0.04, 0, 1.05, 0.52, darkTire, 0.01);
    bodyGroup.position.y = 0.35;
  } else if (vehicleId === 'ev_sports') {
    const carBodyMat = tracker.mat({ color: '#8b5cf6', roughness: 0.2, metalness: 0.65 });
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
    for (const wz of [-0.82, 0.82]) {
      for (const wx of [-0.72, 0.72]) {
        const w = addCyl(tracker, vehicleGroup, 0.24, 0.24, 0.16, 12, wx, 0.24, wz, darkTire);
        w.rotation.z = Math.PI / 2;
      }
    }
    bodyGroup.position.y = 0.24;
  }

  const petGroup = new THREE.Group();
  petGroup.position.set(1.05, 0, -0.75);
  if (petId !== 'none') {
    const petColor =
      petId === 'thai_cat'
        ? '#94a3b8'
        : petId === 'shiba_pup'
          ? '#f59e0b'
          : petId === 'koi_spirit'
            ? '#f97316'
            : '#38bdf8';
    const petMat = tracker.mat({ color: petColor, roughness: 0.48 });
    addRoundedBox(tracker, petGroup, 0.38, 0.32, 0.5, 0.12, 0, 0.26, 0, petMat, 0.04);
    const petHead = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.22, 12, 10)), petMat);
    petHead.position.set(0, 0.52, 0.22);
    petGroup.add(petHead);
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
  const skinMat = tracker.mat({ color: '#fbd3b6', roughness: 0.72 });

  citizens.forEach((citizen, idx) => {
    const lmId = districtToLandmarkId(citizen.location);
    const lm = LANDMARK_MAP[lmId] || LANDMARK_MAP.community;
    const root = new THREE.Group();
    const offsetAngle = idx * 1.45;
    const anchorX = lm.enterX + Math.cos(offsetAngle) * 1.6;
    const anchorZ = lm.enterZ + Math.sin(offsetAngle) * 1.6;
    root.position.set(anchorX, groundHeightAt(anchorX, anchorZ), anchorZ);

    const outfitMat = tracker.mat({ color: citizen.avatarColor || '#0ea5e9', roughness: 0.6 });
    const legMat = tracker.mat({ color: '#334155', roughness: 0.75 });
    const hairMat = tracker.mat({ color: citizen.hairColor || '#1e293b', roughness: 0.8 });

    addRoundedBox(tracker, root, 0.18, 0.5, 0.18, 0.06, -0.12, 0.25, 0, legMat, 0.02);
    addRoundedBox(tracker, root, 0.18, 0.5, 0.18, 0.06, 0.12, 0.25, 0, legMat, 0.02);
    addRoundedBox(tracker, root, 0.48, 0.64, 0.3, 0.1, 0, 0.82, 0, outfitMat, 0.04);
    const head = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.27, 12, 10)), skinMat);
    head.position.set(0, 1.42, 0);
    head.castShadow = true;
    root.add(head);
    const hair = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(0.285, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)),
      hairMat
    );
    hair.position.set(0, 1.46, -0.02);
    root.add(hair);

    handles.push({
      citizenId: citizen.id,
      root,
      anchorX,
      anchorZ,
      phase: idx * 1.37,
      location: lmId,
    });
  });

  return handles;
}
