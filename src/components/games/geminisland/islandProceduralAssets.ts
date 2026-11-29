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
  // Southern Arcade pier corridor extends cleanly over water
  if (Math.abs(x) < 4.4 && z >= 25 && z <= 40) {
    return 0.14;
  }

  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const coastR = islandRadiusAtAngle(theta);

  if (r > coastR + 2.5) {
    return -1.65;
  }

  // Smooth beach falloff into turquoise sea
  if (r > coastR - 4.2) {
    const t = THREE.MathUtils.clamp((r - (coastR - 4.2)) / 6.7, 0, 1);
    return THREE.MathUtils.lerp(0.18, -1.65, t * t * (3 - 2 * t));
  }

  // Keep roads, central plaza, and building pads flat so nothing clips or hovers
  const onNSRoad = Math.abs(x) < 3.1 && z > -30 && z < 32;
  const onEWRoad = Math.abs(z) < 3.1 && Math.abs(x) < 30;
  const onRingRoad = Math.abs(r - 17.5) < 2.6;
  const inPlaza = r < 8.5;

  if (onNSRoad || onEWRoad || onRingRoad || inPlaza) {
    return 0.08;
  }

  // Flatten pads under every landmark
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

  // Fade hills near road edges smoothly
  const edgeFade = THREE.MathUtils.clamp((coastR - 5.5 - r) / 5.0, 0, 1);
  return Math.max(0.12, hill * edgeFade + 0.12);
}

export function clampToIsland(x: number, z: number): { x: number; z: number } {
  // Allow walking onto the southern arcade pier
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
}

export interface BuiltIslandWorld {
  worldGroup: THREE.Group;
  landmarkGroups: Record<IslandLandmarkId, THREE.Group>;
  landmarkHitboxes: THREE.Mesh[];
  oceanMesh: THREE.Mesh;
  arcadeHoloRing: THREE.Mesh;
  arcadeBeaconCone: THREE.Mesh;
  fountainHandles: FountainHandles;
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
      roughness: 0.72,
      metalness: 0.08,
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
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 8, 256);
    ctx.fillRect(120, 0, 8, 256);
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

export function buildGeminIslandWorld(cityState: LifeCityState): BuiltIslandWorld {
  const tracker = new IslandAssetTracker();
  const worldGroup = new THREE.Group();
  const landmarkGroups = {} as Record<IslandLandmarkId, THREE.Group>;
  const landmarkHitboxes: THREE.Mesh[] = [];
  const lampMaterials: THREE.MeshStandardMaterial[] = [];
  const windowMaterials: THREE.MeshStandardMaterial[] = [];

  // 1. PROCEDURAL TERRAIN MESH WITH VERTEX COLORS (GRASS / SAND / ROCK / ROAD PLAZA)
  const terrainGeo = tracker.trackGeo(new THREE.PlaneGeometry(110, 110, 96, 96));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const cGrass = new THREE.Color('#3ca35a');
  const cLush = new THREE.Color('#2d8b4e');
  const cSand = new THREE.Color('#f1d494');
  const cPlaza = new THREE.Color('#cbd5e1');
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
      const n = 0.5 + 0.5 * Math.sin(x * 0.23 + z * 0.17);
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

  // 2. TURQUOISE OCEAN WATER PLANE
  const oceanGeo = tracker.trackGeo(new THREE.PlaneGeometry(340, 340, 48, 48));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = tracker.mat({
    color: '#0ea5e9',
    roughness: 0.16,
    metalness: 0.15,
    transparent: true,
    opacity: 0.88,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -0.58;
  oceanMesh.receiveShadow = true;
  worldGroup.add(oceanMesh);

  // Shallow coral / turquoise halo ring around island
  const reefMesh = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(36, 46, 56)),
    tracker.mat({
      color: '#38bdf8',
      roughness: 0.4,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    })
  );
  reefMesh.rotation.x = -Math.PI / 2;
  reefMesh.position.y = -0.46;
  worldGroup.add(reefMesh);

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
    tracker.trackGeo(new THREE.RingGeometry(15.3, 19.7, 56)),
    tracker.mat({ color: '#334155', roughness: 0.86, side: THREE.DoubleSide })
  );
  loopRoad.rotation.x = -Math.PI / 2;
  loopRoad.position.y = 0.11;
  loopRoad.receiveShadow = true;
  worldGroup.add(loopRoad);

  // Southern Pier Boardwalk leading to Arcade Dome
  const woodTex = createWoodPlankTexture(tracker);
  const pierMat = tracker.mat({ map: woodTex, roughness: 0.78 });
  const pierDeck = addBox(tracker, worldGroup, 6.2, 0.28, 16, 0, 0.14, 33, pierMat);
  pierDeck.receiveShadow = true;
  const pierPostMat = tracker.mat({ color: '#5c3317', roughness: 0.85 });
  for (let pz = 27; pz <= 39; pz += 4) {
    addCyl(tracker, worldGroup, 0.22, 0.25, 1.5, 8, -2.7, -0.3, pz, pierPostMat);
    addCyl(tracker, worldGroup, 0.22, 0.25, 1.5, 8, 2.7, -0.3, pz, pierPostMat);
  }

  // Shared Architectural Materials
  const whiteStucco = tracker.mat({ color: '#f8fafc', roughness: 0.65 });
  const creamWall = tracker.mat({ color: '#fef3c7', roughness: 0.7 });
  const warmWood = tracker.mat({ color: '#9a5b2d', roughness: 0.72 });
  const darkRoof = tracker.mat({ color: '#1e293b', roughness: 0.55, metalness: 0.15 });
  const goldMat = tracker.mat({ color: '#f59e0b', roughness: 0.28, metalness: 0.65 });
  const glassMat = tracker.mat({ color: '#38bdf8', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.82 });
  const stonePadMat = tracker.mat({ color: '#94a3b8', roughness: 0.85 });
  const facadeTex = createWindowFacadeTexture(tracker);
  const skyScraperGlass = tracker.mat({
    map: facadeTex,
    emissive: new THREE.Color('#0284c7'),
    emissiveIntensity: 0.18,
    roughness: 0.25,
    metalness: 0.45,
  });
  windowMaterials.push(skyScraperGlass);

  // Helper to attach landmark root + invisible raycast hitbox + colored plaza border
  const registerLandmark = (id: IslandLandmarkId, accentHex: string, padRadius = 5.4): THREE.Group => {
    const lm = LANDMARK_MAP[id];
    const g = new THREE.Group();
    g.position.set(lm.x, groundHeightAt(lm.x, lm.z), lm.z);
    g.userData.landmarkId = id;

    // Stone base pad
    const pad = addCyl(tracker, g, padRadius, padRadius + 0.35, 0.22, 24, 0, 0.09, 0, stonePadMat, false);
    pad.receiveShadow = true;

    // Subtle colored ground trim ring
    const trim = new THREE.Mesh(
      tracker.trackGeo(new THREE.RingGeometry(padRadius - 0.18, padRadius + 0.08, 32)),
      tracker.mat({ color: accentHex, roughness: 0.4, side: THREE.DoubleSide })
    );
    trim.rotation.x = -Math.PI / 2;
    trim.position.y = 0.22;
    g.add(trim);

    // Raycast hitbox for generous clicking/tapping
    const hitbox = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(padRadius, padRadius, 9, 12)),
      tracker.trackMat(
        new THREE.MeshBasicMaterial({ visible: false })
      )
    );
    hitbox.position.y = 4.5;
    hitbox.userData.landmarkId = id;
    g.add(hitbox);
    landmarkHitboxes.push(hitbox);

    worldGroup.add(g);
    landmarkGroups[id] = g;
    return g;
  };

  // --- LANDMARK 1: COMMUNITY PLAZA & FOUNTAIN ---
  let fountainHandles: FountainHandles = {
    waterRing: new THREE.Mesh(),
    droplets: [],
  };
  {
    const g = registerLandmark('community', '#10b981', 7.2);
    // Fountain tiered basin
    addCyl(tracker, g, 3.6, 3.9, 0.55, 24, 0, 0.45, 0, whiteStucco);
    const poolWater = addCyl(
      tracker,
      g,
      3.15,
      3.15,
      0.16,
      24,
      0,
      0.68,
      0,
      tracker.mat({ color: '#38bdf8', roughness: 0.15, metalness: 0.25 })
    );
    addCyl(tracker, g, 0.55, 0.78, 2.2, 16, 0, 1.5, 0, whiteStucco);
    addCyl(tracker, g, 1.65, 1.1, 0.35, 20, 0, 2.35, 0, whiteStucco);
    const globe = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.62, 18, 14)), goldMat);
    globe.position.set(0, 3.2, 0);
    globe.castShadow = true;
    g.add(globe);

    const droplets: THREE.Mesh[] = [];
    const dropMat = tracker.mat({ color: '#bae6fd', roughness: 0.1, emissive: '#38bdf8', emissiveIntensity: 0.25 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const drop = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), dropMat);
      drop.position.set(Math.cos(a) * 1.4, 2.2, Math.sin(a) * 1.4);
      g.add(drop);
      droplets.push(drop);
    }
    fountainHandles = { waterRing: poolWater, droplets };
    // Community kiosk booth
    addBox(tracker, g, 2.2, 1.8, 1.6, -4.6, 1.1, -3.5, warmWood);
    addCone(tracker, g, 1.9, 1.2, 4, -4.6, 2.6, -3.5, tracker.mat({ color: '#10b981', roughness: 0.6 }));
  }

  // --- LANDMARK 2: GARDENS & 3D FARM GREENHOUSE ---
  {
    const g = registerLandmark('gardens', '#16a34a', 5.8);
    // Timber farmhouse barn + greenhouse + raised crop plots
    const redBarn = tracker.mat({ color: '#dc2626', roughness: 0.68 });
    addBox(tracker, g, 3.8, 2.6, 3.4, -1.6, 1.5, -1.2, redBarn);
    addCone(tracker, g, 3.0, 2.0, 4, -1.6, 3.8, -1.2, darkRoof).rotation.y = Math.PI / 4;
    addBox(tracker, g, 0.95, 1.6, 0.2, -1.6, 1.0, 0.52, creamWall);
    // Glass greenhouse next door
    addBox(tracker, g, 3.2, 0.5, 2.8, 2.4, 0.45, -1.2, whiteStucco);
    addBox(tracker, g, 3.0, 1.7, 2.6, 2.4, 1.55, -1.2, glassMat);
    // 3 raised soil beds with vibrant leafy crops
    const soilMat = tracker.mat({ color: '#5c3a21', roughness: 0.95 });
    const leafMat = tracker.mat({ color: '#22c55e', roughness: 0.65 });
    for (let i = 0; i < 3; i++) {
      const bx = -2.4 + i * 2.3;
      addBox(tracker, g, 1.7, 0.3, 1.6, bx, 0.35, 2.5, soilMat);
      addCone(tracker, g, 0.42, 0.75, 7, bx - 0.35, 0.85, 2.5, leafMat);
      addCone(tracker, g, 0.42, 0.75, 7, bx + 0.35, 0.85, 2.5, leafMat);
    }
  }

  // --- LANDMARK 3: CENTRAL MARKET ---
  {
    const g = registerLandmark('market', '#eab308', 5.4);
    const awningA = tracker.mat({ color: '#ef4444', roughness: 0.6 });
    const awningB = tracker.mat({ color: '#f59e0b', roughness: 0.6 });
    const awningC = tracker.mat({ color: '#10b981', roughness: 0.6 });
    // Main market pavilion roof
    addBox(tracker, g, 5.4, 0.35, 4.0, 0, 3.2, 0, awningB);
    addBox(tracker, g, 5.6, 0.25, 4.2, 0, 3.45, 0, creamWall);
    // 4 corner pillars
    for (const px of [-2.3, 2.3]) {
      for (const pz of [-1.6, 1.6]) {
        addCyl(tracker, g, 0.14, 0.16, 3.0, 8, px, 1.65, pz, warmWood);
      }
    }
    // Colorful stall counters
    addBox(tracker, g, 1.8, 0.9, 1.1, -1.6, 0.65, 0.6, warmWood);
    addBox(tracker, g, 1.9, 0.25, 1.2, -1.6, 2.1, 0.6, awningA);
    addBox(tracker, g, 1.8, 0.9, 1.1, 1.6, 0.65, 0.6, warmWood);
    addBox(tracker, g, 1.9, 0.25, 1.2, 1.6, 2.1, 0.6, awningC);
    // Glowing market lantern
    const lanternMat = tracker.mat({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    lampMaterials.push(lanternMat);
    const lantern = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(0.45, 12, 12)), lanternMat);
    lantern.position.set(0, 4.15, 0);
    g.add(lantern);
  }

  // --- LANDMARK 4: SHOPS & ARTISAN CAFE ---
  {
    const g = registerLandmark('shops', '#f97316', 5.2);
    const terracotta = tracker.mat({ color: '#ea580c', roughness: 0.62 });
    addBox(tracker, g, 4.6, 3.2, 3.8, 0, 1.8, -0.4, creamWall);
    addBox(tracker, g, 5.0, 0.45, 4.2, 0, 3.6, -0.4, terracotta);
    // Cafe striped terrace awning
    const awning = addBox(tracker, g, 4.4, 0.22, 1.8, 0, 2.3, 2.1, terracotta);
    awning.rotation.x = 0.22;
    addBox(tracker, g, 2.6, 1.4, 0.18, 0, 1.2, 1.55, glassMat);
    // Giant rooftop coffee mug sign
    addCyl(tracker, g, 0.72, 0.6, 1.1, 16, 0, 4.4, -0.4, whiteStucco);
    addCyl(tracker, g, 0.64, 0.64, 0.12, 16, 0, 4.92, -0.4, tracker.mat({ color: '#78350f', roughness: 0.4 }));
  }

  // --- LANDMARK 5: LIFESTYLE HOMES & EV SHOWROOM (scales with cityState.homeId) ---
  {
    const g = registerLandmark('lifestyle', '#8b5cf6', 5.6);
    const tierScale: Record<CityHomeId, number> = {
      dorm: 1,
      condo: 1.35,
      garden_villa: 1.65,
      penthouse: 2.0,
    };
    const hScale = tierScale[cityState.homeId || 'dorm'];
    const villaWall = tracker.mat({ color: '#f1f5f9', roughness: 0.55 });
    const violetAccent = tracker.mat({ color: '#7c3aed', roughness: 0.45 });
    // Modern home tower / villa
    addBox(tracker, g, 4.2, 2.5 * hScale, 3.6, -0.9, 1.25 * hScale + 0.15, -0.6, villaWall);
    addBox(tracker, g, 4.6, 0.35, 4.0, -0.9, 2.5 * hScale + 0.35, -0.6, violetAccent);
    addBox(tracker, g, 2.6, 1.4, 0.2, -0.9, 1.3, 1.25, glassMat);
    // EV charging canopy & display pad
    addBox(tracker, g, 2.8, 0.2, 3.2, 2.6, 2.4, 0.6, darkRoof);
    addCyl(tracker, g, 0.14, 0.14, 2.2, 8, 3.7, 1.25, -0.6, violetAccent);
    // Sleek parked showroom EV
    addBox(tracker, g, 1.4, 0.55, 2.4, 2.6, 0.6, 0.8, tracker.mat({ color: '#38bdf8', roughness: 0.25, metalness: 0.55 }));
    addBox(tracker, g, 1.15, 0.42, 1.2, 2.6, 1.05, 0.7, darkRoof);
  }

  // --- LANDMARK 6: BUSINESS COMPANY TOWER (scales with company.level 1..5) ---
  {
    const g = registerLandmark('company', '#2563eb', 5.6);
    const floors = Math.max(2, (cityState.company?.level || 1) + 1);
    const towerH = floors * 1.9;
    addBox(tracker, g, 4.4, 0.9, 4.4, 0, 0.65, 0, darkRoof);
    addBox(tracker, g, 3.8, towerH, 3.8, 0, 1.1 + towerH / 2, 0, skyScraperGlass);
    // Glowing blue crown & spire
    const crownMat = tracker.mat({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.6, roughness: 0.25 });
    lampMaterials.push(crownMat);
    addBox(tracker, g, 4.1, 0.4, 4.1, 0, 1.3 + towerH, 0, crownMat);
    addCyl(tracker, g, 0.08, 0.22, 2.4, 8, 0, 2.6 + towerH, 0, whiteStucco);
  }

  // --- LANDMARK 7: CENTRAL BANK ---
  {
    const g = registerLandmark('bank', '#0d9488', 5.4);
    const tealMat = tracker.mat({ color: '#0f766e', roughness: 0.45 });
    // Stepped neoclassical podium
    addBox(tracker, g, 5.4, 0.5, 4.4, 0, 0.45, 0, stonePadMat);
    addBox(tracker, g, 4.6, 3.1, 3.4, 0, 2.25, -0.3, whiteStucco);
    // 4 neoclassical columns
    for (const cx of [-1.7, -0.6, 0.6, 1.7]) {
      addCyl(tracker, g, 0.22, 0.26, 3.0, 12, cx, 2.2, 1.75, creamWall);
    }
    addBox(tracker, g, 5.1, 0.45, 4.1, 0, 3.95, 0, tealMat);
    // Golden bank vault dome
    const dome = new THREE.Mesh(tracker.trackGeo(new THREE.SphereGeometry(1.45, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2)), goldMat);
    dome.position.set(0, 4.18, -0.2);
    dome.castShadow = true;
    g.add(dome);
  }

  // --- LANDMARK 8: JOB BOARD & CIVIC HALL ---
  {
    const g = registerLandmark('job_board', '#4f46e5', 5.2);
    const indigoMat = tracker.mat({ color: '#4f46e5', roughness: 0.45 });
    addBox(tracker, g, 4.8, 2.8, 3.6, 0, 1.6, -0.4, whiteStucco);
    addCone(tracker, g, 3.4, 1.6, 4, 0, 3.8, -0.4, indigoMat).rotation.y = Math.PI / 4;
    // Clock tower centerpiece
    addBox(tracker, g, 1.5, 2.4, 1.5, 0, 4.2, -0.4, creamWall);
    const clockFace = tracker.mat({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.45 });
    lampMaterials.push(clockFace);
    addCyl(tracker, g, 0.52, 0.52, 0.2, 16, 0, 4.5, 0.4, clockFace).rotation.x = Math.PI / 2;
    // Outdoor illuminated job board kiosk
    addBox(tracker, g, 2.4, 1.5, 0.28, 0, 1.35, 2.2, darkRoof);
    addBox(tracker, g, 2.1, 1.15, 0.32, 0, 1.4, 2.22, clockFace);
  }

  // --- LANDMARK 9: LIBRARY ROTUNDA ---
  {
    const g = registerLandmark('library', '#0284c7', 5.4);
    const skyBlueMat = tracker.mat({ color: '#0284c7', roughness: 0.45 });
    addCyl(tracker, g, 3.4, 3.7, 2.5, 24, 0, 1.45, 0, creamWall);
    addCyl(tracker, g, 3.65, 3.65, 0.35, 24, 0, 2.8, 0, skyBlueMat);
    const libDome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(2.6, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2)),
      glassMat
    );
    libDome.position.set(0, 2.9, 0);
    g.add(libDome);
    // Rooftop open-book sculpture
    const leftPage = addBox(tracker, g, 1.1, 0.14, 1.5, -0.55, 5.75, 0, whiteStucco);
    leftPage.rotation.z = 0.28;
    const rightPage = addBox(tracker, g, 1.1, 0.14, 1.5, 0.55, 5.75, 0, whiteStucco);
    rightPage.rotation.z = -0.28;
  }

  // --- LANDMARK 10: THAI COMMUNITY TEMPLE ---
  {
    const g = registerLandmark('temple', '#d97706', 6.0);
    const roofOrange = tracker.mat({ color: '#b45309', roughness: 0.55 });
    const roofTeal = tracker.mat({ color: '#0f766e', roughness: 0.55 });
    // Raised white sanctuary terrace
    addBox(tracker, g, 6.2, 0.55, 5.6, 0, 0.45, 0, whiteStucco);
    // Ubosot hall
    addBox(tracker, g, 3.8, 2.4, 4.4, -0.7, 1.9, 0, whiteStucco);
    // Two-tier Thai gable roof + gold chofah spires
    addCone(tracker, g, 3.1, 1.8, 4, -0.7, 3.9, 0, roofOrange).rotation.y = Math.PI / 4;
    addCone(tracker, g, 2.2, 1.5, 4, -0.7, 4.85, 0, roofTeal).rotation.y = Math.PI / 4;
    addCone(tracker, g, 0.18, 1.2, 8, -0.7, 5.9, 1.4, goldMat);
    addCone(tracker, g, 0.18, 1.2, 8, -0.7, 5.9, -1.4, goldMat);
    // Golden Chedi pagoda beside hall
    addCyl(tracker, g, 1.35, 1.55, 1.3, 16, 2.2, 1.35, -0.6, goldMat);
    addCone(tracker, g, 1.15, 3.6, 16, 2.2, 3.7, -0.6, goldMat);
  }

  // --- LANDMARK 11: POLICE STATION ---
  {
    const g = registerLandmark('police', '#1e40af', 5.2);
    const policeBlue = tracker.mat({ color: '#1e3a8a', roughness: 0.5 });
    addBox(tracker, g, 4.8, 2.9, 3.6, 0, 1.65, -0.3, whiteStucco);
    addBox(tracker, g, 5.1, 0.45, 3.9, 0, 3.25, -0.3, policeBlue);
    addBox(tracker, g, 5.0, 0.42, 3.7, 0, 2.5, -0.3, policeBlue);
    // Dual blue/red siren beacons
    const beaconBlue = tracker.mat({ color: '#3b82f6', emissive: '#2563eb', emissiveIntensity: 0.9 });
    const beaconRed = tracker.mat({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.9 });
    lampMaterials.push(beaconBlue, beaconRed);
    addBox(tracker, g, 0.65, 0.35, 0.45, -0.45, 3.68, 0.9, beaconBlue);
    addBox(tracker, g, 0.65, 0.35, 0.45, 0.45, 3.68, 0.9, beaconRed);
    // Parked patrol cruiser
    addBox(tracker, g, 1.25, 0.52, 2.2, -1.9, 0.55, 2.3, policeBlue);
    addBox(tracker, g, 1.05, 0.38, 1.1, -1.9, 0.98, 2.25, whiteStucco);
  }

  // --- LANDMARK 12: COMMUNITY HOSPITAL ---
  {
    const g = registerLandmark('hospital', '#e11d48', 5.6);
    const medRed = tracker.mat({ color: '#e11d48', emissive: '#be123c', emissiveIntensity: 0.45, roughness: 0.35 });
    lampMaterials.push(medRed);
    addBox(tracker, g, 5.2, 3.6, 3.8, 0, 2.0, -0.4, whiteStucco);
    addBox(tracker, g, 2.4, 2.1, 1.6, 0, 1.25, 1.9, creamWall);
    addBox(tracker, g, 5.4, 0.35, 4.0, 0, 3.95, -0.4, tracker.mat({ color: '#0f766e', roughness: 0.5 }));
    // Glowing red cross sign on rooftop & front
    addBox(tracker, g, 1.4, 0.42, 0.35, 0, 4.95, 1.3, medRed);
    addBox(tracker, g, 0.42, 1.4, 0.35, 0, 4.95, 1.3, medRed);
    // Ambulance parked outside
    addBox(tracker, g, 1.25, 0.85, 2.3, 2.2, 0.68, 2.2, whiteStucco);
    addBox(tracker, g, 1.28, 0.22, 2.32, 2.2, 0.72, 2.2, medRed);
  }

  // --- LANDMARK 13: GEMINARCADE PIER ARENA DOME ---
  let arcadeHoloRing: THREE.Mesh;
  let arcadeBeaconCone: THREE.Mesh;
  {
    const g = registerLandmark('arcade', '#ec4899', 6.4);
    const arcadeDark = tracker.mat({ color: '#0f172a', roughness: 0.35, metalness: 0.6 });
    const neonPink = tracker.mat({ color: '#ec4899', emissive: '#db2777', emissiveIntensity: 0.85, roughness: 0.25 });
    const neonCyan = tracker.mat({ color: '#22d3ee', emissive: '#06b6d4', emissiveIntensity: 0.85, roughness: 0.25 });
    lampMaterials.push(neonPink, neonCyan);

    addCyl(tracker, g, 5.2, 5.5, 0.9, 24, 0, 0.6, 0, arcadeDark);
    const dome = new THREE.Mesh(
      tracker.trackGeo(new THREE.SphereGeometry(3.8, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2)),
      tracker.mat({ color: '#312e81', roughness: 0.2, metalness: 0.45, emissive: '#4f46e5', emissiveIntensity: 0.32 })
    );
    dome.position.set(0, 1.0, 0);
    dome.castShadow = true;
    g.add(dome);

    arcadeHoloRing = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.65, 0.16, 12, 36)), neonCyan);
    arcadeHoloRing.rotation.x = Math.PI / 2;
    arcadeHoloRing.position.set(0, 5.4, 0);
    g.add(arcadeHoloRing);

    const archFrame = new THREE.Mesh(tracker.trackGeo(new THREE.TorusGeometry(2.1, 0.22, 10, 24, Math.PI)), neonPink);
    archFrame.position.set(0, 1.0, 3.85);
    g.add(archFrame);

    arcadeBeaconCone = new THREE.Mesh(
      tracker.trackGeo(new THREE.ConeGeometry(1.1, 3.2, 16)),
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

  // 4. INSTANCED NATURE & STREETLAMPS & CLOUDS
  const treePositions: { x: number; z: number; palm: boolean; scale: number }[] = [];
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + (i % 3) * 0.11;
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

  if (palmTrees.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.28, 3.2, 7)),
      tracker.mat({ color: '#92542b', roughness: 0.9 }),
      palmTrees.length
    );
    const frondInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.ConeGeometry(1.6, 1.35, 6)),
      tracker.mat({ color: '#16a34a', roughness: 0.72 }),
      palmTrees.length
    );
    palmTrees.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      dummy.position.set(p.x, py + 1.5 * p.scale, p.z);
      dummy.rotation.set(0.08 * Math.sin(idx), idx * 0.8, 0.08 * Math.cos(idx));
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, py + 3.1 * p.scale, p.z);
      dummy.rotation.set(0, idx * 0.6, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      frondInst.setMatrixAt(idx, dummy.matrix);
    });
    trunkInst.castShadow = true;
    frondInst.castShadow = true;
    trunkInst.computeBoundingSphere();
    frondInst.computeBoundingSphere();
    worldGroup.add(trunkInst, frondInst);
  }

  if (parkTrees.length > 0) {
    const trunkInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 1.9, 7)),
      warmWood,
      parkTrees.length
    );
    const canopyInst = new THREE.InstancedMesh(
      tracker.trackGeo(new THREE.IcosahedronGeometry(1.35, 1)),
      tracker.mat({ color: '#15803d', roughness: 0.76 }),
      parkTrees.length
    );
    parkTrees.forEach((p, idx) => {
      const py = groundHeightAt(p.x, p.z);
      dummy.position.set(p.x, py + 0.95 * p.scale, p.z);
      dummy.rotation.set(0, idx, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      dummy.position.set(p.x, py + 2.35 * p.scale, p.z);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      canopyInst.setMatrixAt(idx, dummy.matrix);
    });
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
    tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.11, 2.9, 6)),
    darkRoof,
    lampCount
  );
  const lampBulbs = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.24, 10, 10)),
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

  // Soft stylized clouds high above island
  const cloudsGroup = new THREE.InstancedMesh(
    tracker.trackGeo(new THREE.SphereGeometry(2.6, 12, 10)),
    tracker.mat({ color: '#ffffff', roughness: 0.95, transparent: true, opacity: 0.85 }),
    10
  );
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 34, 24 + (i % 3) * 3.5, Math.sin(a) * 34);
    dummy.scale.set(1.8 + (i % 2) * 0.6, 0.55, 1.1);
    dummy.rotation.set(0, a, 0);
    dummy.updateMatrix();
    cloudsGroup.setMatrixAt(i, dummy.matrix);
  }
  cloudsGroup.computeBoundingSphere();
  worldGroup.add(cloudsGroup);

  // 5. EV CITY SHUTTLE BUS (cruises ring road)
  const evBus = new THREE.Group();
  const busBody = addBox(
    tracker,
    evBus,
    1.55,
    1.15,
    3.1,
    0,
    0.78,
    0,
    tracker.mat({ color: '#10b981', roughness: 0.35, metalness: 0.2 })
  );
  busBody.castShadow = true;
  addBox(tracker, evBus, 1.6, 0.42, 2.75, 0, 1.0, 0, glassMat);
  for (const wz of [-0.95, 0.95]) {
    for (const wx of [-0.78, 0.78]) {
      const wheel = addCyl(tracker, evBus, 0.28, 0.28, 0.2, 12, wx, 0.28, wz, darkRoof);
      wheel.rotation.z = Math.PI / 2;
    }
  }
  worldGroup.add(evBus);

  // 6. OPTIONAL RAIN PARTICLES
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

  const leftLeg = addBox(tracker, bodyGroup, 0.24, 0.62, 0.24, -0.15, 0.31, 0, pantsMat);
  const rightLeg = addBox(tracker, bodyGroup, 0.24, 0.62, 0.24, 0.15, 0.31, 0, pantsMat);
  addBox(tracker, bodyGroup, 0.62, 0.76, 0.34, 0, 0.98, 0, shirtMat);
  const leftArm = addBox(tracker, bodyGroup, 0.2, 0.58, 0.2, -0.44, 0.98, 0, skinMat);
  const rightArm = addBox(tracker, bodyGroup, 0.2, 0.58, 0.2, 0.44, 0.98, 0, skinMat);
  // Head & hair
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

  // Vehicle group attached beneath avatar when ebike/scooter/sports EV is owned
  const vehicleGroup = new THREE.Group();
  root.add(vehicleGroup);
  const darkTire = tracker.mat({ color: '#0f172a', roughness: 0.85 });

  if (vehicleId === 'ebike' || vehicleId === 'ev_scooter') {
    const frameHex = vehicleId === 'ev_scooter' ? '#06b6d4' : '#10b981';
    const frameMat = tracker.mat({ color: frameHex, roughness: 0.35, metalness: 0.4 });
    const wFront = addCyl(tracker, vehicleGroup, 0.28, 0.28, 0.14, 12, 0, 0.28, 0.62, darkTire);
    wFront.rotation.z = Math.PI / 2;
    const wBack = addCyl(tracker, vehicleGroup, 0.28, 0.28, 0.14, 12, 0, 0.28, -0.62, darkTire);
    wBack.rotation.z = Math.PI / 2;
    addBox(tracker, vehicleGroup, 0.22, 0.18, 1.25, 0, 0.42, 0, frameMat);
    addBox(tracker, vehicleGroup, 0.52, 0.08, 0.12, 0, 1.05, 0.52, darkTire);
    bodyGroup.position.y = 0.35;
  } else if (vehicleId === 'ev_sports') {
    const carBodyMat = tracker.mat({ color: '#8b5cf6', roughness: 0.22, metalness: 0.65 });
    const windshieldMat = tracker.mat({ color: '#38bdf8', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.78 });
    addBox(tracker, vehicleGroup, 1.45, 0.48, 2.65, 0, 0.46, 0, carBodyMat);
    addBox(tracker, vehicleGroup, 1.15, 0.35, 1.25, 0, 0.84, -0.1, windshieldMat);
    for (const wz of [-0.82, 0.82]) {
      for (const wx of [-0.74, 0.74]) {
        const w = addCyl(tracker, vehicleGroup, 0.26, 0.26, 0.18, 12, wx, 0.26, wz, darkTire);
        w.rotation.z = Math.PI / 2;
      }
    }
    bodyGroup.position.y = 0.22;
  }

  // Companion Pet floating/following at right rear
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
    const petMat = tracker.mat({ color: petColor, roughness: 0.5 });
    addBox(tracker, petGroup, 0.4, 0.35, 0.52, 0, 0.28, 0, petMat);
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

    addBox(tracker, root, 0.2, 0.52, 0.2, -0.12, 0.26, 0, legMat);
    addBox(tracker, root, 0.2, 0.52, 0.2, 0.12, 0.26, 0, legMat);
    addBox(tracker, root, 0.5, 0.66, 0.3, 0, 0.84, 0, outfitMat);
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
