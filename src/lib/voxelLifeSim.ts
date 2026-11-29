import type { AttendanceRecord, Student } from '../types';
import { loadDreamPlotFromStore, saveDreamPlotToStore } from './campusDataStore';
import { getLocalDateString } from './date';
import { getTodayBangkokDate } from './schoolFarmEngine';

export const SCHOOL_LAND_GRID_SIZE = 16;
export const SCHOOL_LAND_MAX_HEIGHT = 7;

export type VoxelBlockType =
  | 'grass'
  | 'wood'
  | 'brick'
  | 'roof_terra'
  | 'glass'
  | 'stone'
  | 'leaves'
  | 'gold_accent'
  | 'lantern';

export interface VoxelBlockDef {
  type: VoxelBlockType;
  nameTh: string;
  colorHex: string;
  trimHex: string;
  roughness: number;
  metalness: number;
  emissiveHex?: string;
  emissiveIntensity?: number;
  transparent?: boolean;
  opacity?: number;
}

export const VOXEL_BLOCK_CATALOG: VoxelBlockDef[] = [
  {
    type: 'stone',
    nameTh: 'หินลานโรงเรียน',
    colorHex: '#cbd5e1',
    trimHex: '#94a3b8',
    roughness: 0.85,
    metalness: 0.05,
  },
  {
    type: 'wood',
    nameTh: 'ไม้เสาอาคาร',
    colorHex: '#a1622e',
    trimHex: '#713f12',
    roughness: 0.78,
    metalness: 0.04,
  },
  {
    type: 'brick',
    nameTh: 'อิฐผนังเรียน',
    colorHex: '#fef3c7',
    trimHex: '#d97706',
    roughness: 0.72,
    metalness: 0.04,
  },
  {
    type: 'roof_terra',
    nameTh: 'หลังคากระเบื้อง',
    colorHex: '#ea580c',
    trimHex: '#9a3412',
    roughness: 0.62,
    metalness: 0.08,
  },
  {
    type: 'glass',
    nameTh: 'กระจกหน้าต่าง',
    colorHex: '#7dd3fc',
    trimHex: '#0284c7',
    roughness: 0.14,
    metalness: 0.15,
    emissiveHex: '#38bdf8',
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.78,
  },
  {
    type: 'grass',
    nameTh: 'สนามหญ้าสีเขียว',
    colorHex: '#65a30d',
    trimHex: '#4d7c0f',
    roughness: 0.88,
    metalness: 0.02,
  },
  {
    type: 'leaves',
    nameTh: 'พุ่มไม้โรงเรียน',
    colorHex: '#22c55e',
    trimHex: '#15803d',
    roughness: 0.76,
    metalness: 0.02,
  },
  {
    type: 'lantern',
    nameTh: 'โคมไฟสว่าง',
    colorHex: '#fef08a',
    trimHex: '#f59e0b',
    roughness: 0.3,
    metalness: 0.1,
    emissiveHex: '#f59e0b',
    emissiveIntensity: 0.65,
  },
  {
    type: 'gold_accent',
    nameTh: 'ยอดธง/ตราโรงเรียน',
    colorHex: '#facc15',
    trimHex: '#ca8a04',
    roughness: 0.25,
    metalness: 0.78,
  },
];

export const VOXEL_BLOCK_MAP: Record<VoxelBlockType, VoxelBlockDef> = VOXEL_BLOCK_CATALOG.reduce(
  (acc, item) => {
    acc[item.type] = item;
    return acc;
  },
  {} as Record<VoxelBlockType, VoxelBlockDef>
);

export interface SchoolLandBlock {
  id: string;
  gx: number;
  gy: number;
  gz: number;
  type: VoxelBlockType;
  placedBy?: string;
  placedByRole?: string;
}

export type SchoolLandStructureId =
  | 'classroom_pavilion'
  | 'mini_library'
  | 'garden_bed'
  | 'school_lamp_tree';

export interface SchoolLandStructureDef {
  id: SchoolLandStructureId;
  nameTh: string;
  descTh: string;
  blocks: Array<{ dx: number; dy: number; dz: number; type: VoxelBlockType }>;
}

export const SCHOOL_LAND_STRUCTURES: SchoolLandStructureDef[] = [
  {
    id: 'classroom_pavilion',
    nameTh: 'ศาลาเรียน Cozy',
    descTh: 'ศาลาไม้พร้อมหลังคาและโคมไฟ ให้นักเรียนมานั่งทบทวนบทเรียน',
    blocks: [
      { dx: 0, dy: 0, dz: 0, type: 'stone' },
      { dx: 1, dy: 0, dz: 0, type: 'stone' },
      { dx: 2, dy: 0, dz: 0, type: 'stone' },
      { dx: 0, dy: 0, dz: 1, type: 'stone' },
      { dx: 1, dy: 0, dz: 1, type: 'stone' },
      { dx: 2, dy: 0, dz: 1, type: 'stone' },
      { dx: 0, dy: 0, dz: 2, type: 'stone' },
      { dx: 1, dy: 0, dz: 2, type: 'stone' },
      { dx: 2, dy: 0, dz: 2, type: 'stone' },
      { dx: 0, dy: 1, dz: 0, type: 'wood' },
      { dx: 2, dy: 1, dz: 0, type: 'wood' },
      { dx: 0, dy: 1, dz: 2, type: 'wood' },
      { dx: 2, dy: 1, dz: 2, type: 'wood' },
      { dx: 1, dy: 1, dz: 0, type: 'brick' },
      { dx: 0, dy: 2, dz: 0, type: 'wood' },
      { dx: 2, dy: 2, dz: 0, type: 'wood' },
      { dx: 0, dy: 2, dz: 2, type: 'wood' },
      { dx: 2, dy: 2, dz: 2, type: 'wood' },
      { dx: 1, dy: 2, dz: 1, type: 'lantern' },
      { dx: 0, dy: 3, dz: 0, type: 'roof_terra' },
      { dx: 1, dy: 3, dz: 0, type: 'roof_terra' },
      { dx: 2, dy: 3, dz: 0, type: 'roof_terra' },
      { dx: 0, dy: 3, dz: 1, type: 'roof_terra' },
      { dx: 1, dy: 3, dz: 1, type: 'roof_terra' },
      { dx: 2, dy: 3, dz: 1, type: 'roof_terra' },
      { dx: 0, dy: 3, dz: 2, type: 'roof_terra' },
      { dx: 1, dy: 3, dz: 2, type: 'roof_terra' },
      { dx: 2, dy: 3, dz: 2, type: 'roof_terra' },
      { dx: 1, dy: 4, dz: 1, type: 'gold_accent' },
    ],
  },
  {
    id: 'mini_library',
    nameTh: 'หอสมุดจิ๋ว',
    descTh: 'อาคารอิฐกระจกใสสำหรับนักเรียนเช็คอินมาอ่านหนังสือ',
    blocks: [
      { dx: 0, dy: 0, dz: 0, type: 'brick' },
      { dx: 1, dy: 0, dz: 0, type: 'brick' },
      { dx: 2, dy: 0, dz: 0, type: 'brick' },
      { dx: 0, dy: 0, dz: 1, type: 'brick' },
      { dx: 2, dy: 0, dz: 1, type: 'brick' },
      { dx: 1, dy: 0, dz: 1, type: 'stone' },
      { dx: 0, dy: 1, dz: 0, type: 'brick' },
      { dx: 1, dy: 1, dz: 0, type: 'glass' },
      { dx: 2, dy: 1, dz: 0, type: 'brick' },
      { dx: 0, dy: 1, dz: 1, type: 'glass' },
      { dx: 2, dy: 1, dz: 1, type: 'glass' },
      { dx: 0, dy: 2, dz: 0, type: 'roof_terra' },
      { dx: 1, dy: 2, dz: 0, type: 'roof_terra' },
      { dx: 2, dy: 2, dz: 0, type: 'roof_terra' },
      { dx: 0, dy: 2, dz: 1, type: 'roof_terra' },
      { dx: 1, dy: 2, dz: 1, type: 'lantern' },
      { dx: 2, dy: 2, dz: 1, type: 'roof_terra' },
    ],
  },
  {
    id: 'garden_bed',
    nameTh: 'แปลงเกษตรสีเขียว',
    descTh: 'มุมธรรมชาติให้นักเรียนมารดน้ำและดูแลต้นไม้',
    blocks: [
      { dx: 0, dy: 0, dz: 0, type: 'wood' },
      { dx: 1, dy: 0, dz: 0, type: 'grass' },
      { dx: 2, dy: 0, dz: 0, type: 'wood' },
      { dx: 0, dy: 0, dz: 1, type: 'grass' },
      { dx: 1, dy: 0, dz: 1, type: 'leaves' },
      { dx: 2, dy: 0, dz: 1, type: 'grass' },
      { dx: 1, dy: 1, dz: 1, type: 'leaves' },
    ],
  },
  {
    id: 'school_lamp_tree',
    nameTh: 'ต้นไม้ & เสาไฟโรงเรียน',
    descTh: 'มุมร่มรื่นพร้อมไฟส่องทางเดินบนที่ดินโรงเรียน',
    blocks: [
      { dx: 0, dy: 0, dz: 0, type: 'stone' },
      { dx: 0, dy: 1, dz: 0, type: 'wood' },
      { dx: 0, dy: 2, dz: 0, type: 'lantern' },
      { dx: 1, dy: 0, dz: 0, type: 'wood' },
      { dx: 1, dy: 1, dz: 0, type: 'leaves' },
      { dx: 1, dy: 2, dz: 0, type: 'leaves' },
    ],
  },
];

export const voxelCoordKey = (gx: number, gy: number, gz: number) => `${gx},${gy},${gz}`;

export function createStarterSchoolLandBlocks(): SchoolLandBlock[] {
  const blocks: SchoolLandBlock[] = [];
  const push = (gx: number, gy: number, gz: number, type: VoxelBlockType) => {
    blocks.push({
      id: `starter-${gx}-${gy}-${gz}`,
      gx,
      gy,
      gz,
      type,
      placedBy: 'ระบบโรงเรียน',
      placedByRole: 'admin',
    });
  };

  // Starter Classroom Pavilion at (2..4, 2..4)
  const pavilion = SCHOOL_LAND_STRUCTURES.find((s) => s.id === 'classroom_pavilion')!;
  pavilion.blocks.forEach((b) => push(2 + b.dx, b.dy, 2 + b.dz, b.type));

  // Mini Library at (10..12, 3..4)
  const library = SCHOOL_LAND_STRUCTURES.find((s) => s.id === 'mini_library')!;
  library.blocks.forEach((b) => push(10 + b.dx, b.dy, 3 + b.dz, b.type));

  // School Flagpole & Courtyard Path at center (7..8, 7..12)
  for (let z = 6; z <= 13; z++) {
    push(7, 0, z, 'stone');
    push(8, 0, z, 'stone');
  }
  push(7, 1, 7, 'stone');
  push(7, 2, 7, 'wood');
  push(7, 3, 7, 'wood');
  push(7, 4, 7, 'gold_accent');

  // Corner Garden Bed at (3..5, 11..12)
  const garden = SCHOOL_LAND_STRUCTURES.find((s) => s.id === 'garden_bed')!;
  garden.blocks.forEach((b) => push(3 + b.dx, b.dy, 11 + b.dz, b.type));

  return blocks;
}

export function placeSchoolLandBlock(
  blocks: SchoolLandBlock[],
  gx: number,
  gy: number,
  gz: number,
  type: VoxelBlockType,
  actor?: { name?: string; role?: string }
): { ok: boolean; blocks: SchoolLandBlock[]; errorTh?: string } {
  if (
    gx < 0 ||
    gx >= SCHOOL_LAND_GRID_SIZE ||
    gz < 0 ||
    gz >= SCHOOL_LAND_GRID_SIZE ||
    gy < 0 ||
    gy > SCHOOL_LAND_MAX_HEIGHT
  ) {
    return { ok: false, blocks, errorTh: 'ตำแหน่งอยู่นอกขอบเขตที่ดินโรงเรียน (16×16)' };
  }
  const exists = blocks.some((b) => b.gx === gx && b.gy === gy && b.gz === gz);
  if (exists) {
    return { ok: false, blocks, errorTh: 'มีบล็อกอยู่ในตำแหน่งนี้แล้ว' };
  }
  const next: SchoolLandBlock[] = [
    ...blocks,
    {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      gx,
      gy,
      gz,
      type,
      placedBy: actor?.name || 'ครู/นักเรียน',
      placedByRole: actor?.role || 'student',
    },
  ];
  return { ok: true, blocks: next };
}

export function removeSchoolLandBlock(
  blocks: SchoolLandBlock[],
  gx: number,
  gy: number,
  gz: number
): { ok: boolean; blocks: SchoolLandBlock[] } {
  const next = blocks.filter((b) => !(b.gx === gx && b.gy === gy && b.gz === gz));
  return { ok: next.length !== blocks.length, blocks: next };
}

export function stampSchoolLandStructure(
  blocks: SchoolLandBlock[],
  originGx: number,
  originGz: number,
  structureId: SchoolLandStructureId,
  actor?: { name?: string; role?: string }
): { ok: boolean; blocks: SchoolLandBlock[]; addedCount: number; errorTh?: string } {
  const def = SCHOOL_LAND_STRUCTURES.find((s) => s.id === structureId);
  if (!def) {
    return { ok: false, blocks, addedCount: 0, errorTh: 'ไม่พบแบบสิ่งปลูกสร้าง' };
  }
  const occupied = new Set(blocks.map((b) => voxelCoordKey(b.gx, b.gy, b.gz)));
  const candidates: SchoolLandBlock[] = [];

  for (const part of def.blocks) {
    const gx = originGx + part.dx;
    const gy = part.dy;
    const gz = originGz + part.dz;
    if (
      gx < 0 ||
      gx >= SCHOOL_LAND_GRID_SIZE ||
      gz < 0 ||
      gz >= SCHOOL_LAND_GRID_SIZE ||
      gy < 0 ||
      gy > SCHOOL_LAND_MAX_HEIGHT
    ) {
      return {
        ok: false,
        blocks,
        addedCount: 0,
        errorTh: `พื้นที่วาง "${def.nameTh}" ล้นขอบเขตที่ดินโรงเรียน`,
      };
    }
    const k = voxelCoordKey(gx, gy, gz);
    if (!occupied.has(k)) {
      occupied.add(k);
      candidates.push({
        id: `str-${Date.now()}-${gx}-${gy}-${gz}-${Math.random().toString(36).slice(2, 5)}`,
        gx,
        gy,
        gz,
        type: part.type,
        placedBy: actor?.name || 'ครู/นักเรียน',
        placedByRole: actor?.role || 'student',
      });
    }
  }

  if (candidates.length === 0) {
    return {
      ok: false,
      blocks,
      addedCount: 0,
      errorTh: 'พื้นที่นี้มีบล็อกครบอยู่แล้ว',
    };
  }
  return { ok: true, blocks: [...blocks, ...candidates], addedCount: candidates.length };
}

const SCHOOL_LAND_STORAGE_PREFIX = 'baanpakkru_school_land_v1_';

export function loadSchoolLandBlocks(schoolId: string): SchoolLandBlock[] {
  if (typeof window === 'undefined') return createStarterSchoolLandBlocks();
  try {
    const raw = window.localStorage.getItem(`${SCHOOL_LAND_STORAGE_PREFIX}${schoolId}`);
    if (!raw) return createStarterSchoolLandBlocks();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createStarterSchoolLandBlocks();
    }
    return parsed.filter(
      (b): b is SchoolLandBlock =>
        b &&
        typeof b.gx === 'number' &&
        typeof b.gy === 'number' &&
        typeof b.gz === 'number' &&
        typeof b.type === 'string' &&
        b.type in VOXEL_BLOCK_MAP
    );
  } catch {
    return createStarterSchoolLandBlocks();
  }
}

export function saveSchoolLandBlocks(schoolId: string, blocks: SchoolLandBlock[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${SCHOOL_LAND_STORAGE_PREFIX}${schoolId}`, JSON.stringify(blocks));
  } catch {
    // Ignore storage quota errors
  }
}

export function createStarterDreamPlotBlocks(ownerName = 'ฉัน'): SchoolLandBlock[] {
  const blocks: SchoolLandBlock[] = [];
  const push = (gx: number, gy: number, gz: number, type: VoxelBlockType) => {
    blocks.push({
      id: `dream-starter-${gx}-${gy}-${gz}`,
      gx,
      gy,
      gz,
      type,
      placedBy: ownerName,
      placedByRole: 'owner',
    });
  };

  // Cozy Dream Cottage at center-north (6..9, 4..7)
  for (let gx = 6; gx <= 9; gx++) {
    for (let gz = 4; gz <= 7; gz++) {
      push(gx, 0, gz, 'stone');
      const isEdge = gx === 6 || gx === 9 || gz === 4 || gz === 7;
      if (isEdge) {
        const isDoor = gz === 7 && (gx === 7 || gx === 8);
        const isWindow = (gz === 4 && gx === 7) || (gx === 6 && gz === 5);
        if (!isDoor) {
          push(gx, 1, gz, isWindow ? 'glass' : 'brick');
        }
        push(gx, 2, gz, isWindow ? 'glass' : 'brick');
      }
      push(gx, 3, gz, 'roof_terra');
    }
  }
  // Roof crest & lantern porch
  push(7, 4, 5, 'roof_terra');
  push(8, 4, 5, 'roof_terra');
  push(7, 4, 6, 'gold_accent');
  push(6, 1, 8, 'lantern');
  push(9, 1, 8, 'lantern');

  // Front garden walkway & flower bed
  for (let z = 8; z <= 12; z++) {
    push(7, 0, z, 'stone');
    push(8, 0, z, 'stone');
  }
  const garden = SCHOOL_LAND_STRUCTURES.find((s) => s.id === 'garden_bed')!;
  garden.blocks.forEach((b) => push(10 + b.dx, b.dy, 9 + b.dz, b.type));

  const lampTree = SCHOOL_LAND_STRUCTURES.find((s) => s.id === 'school_lamp_tree')!;
  lampTree.blocks.forEach((b) => push(3 + b.dx, b.dy, 9 + b.dz, b.type));

  return blocks;
}

export function loadDreamPlotBlocks(
  schoolId: string,
  ownerUserId: string,
  ownerName = 'ฉัน'
): SchoolLandBlock[] {
  const stored = loadDreamPlotFromStore<SchoolLandBlock[]>(schoolId, ownerUserId);
  if (!Array.isArray(stored) || stored.length === 0) {
    return createStarterDreamPlotBlocks(ownerName);
  }
  return stored.filter(
    (b): b is SchoolLandBlock =>
      Boolean(b) &&
      typeof b.gx === 'number' &&
      typeof b.gy === 'number' &&
      typeof b.gz === 'number' &&
      typeof b.type === 'string' &&
      b.type in VOXEL_BLOCK_MAP
  );
}

export function saveDreamPlotBlocks(
  schoolId: string,
  ownerUserId: string,
  blocks: SchoolLandBlock[],
  studentId?: string
): void {
  saveDreamPlotToStore(schoolId, ownerUserId, blocks, studentId);
}

export type StudentLifeAnimation =
  | 'walk'
  | 'study'
  | 'read'
  | 'garden'
  | 'cheer'
  | 'exercise';

export interface BuildingWaypoint {
  id: string;
  nameTh: string;
  x: number;
  z: number;
  preferredAnimation: Exclude<StudentLifeAnimation, 'walk'>;
}

export function gridCellToWorld(gx: number, gz: number, gridSize = SCHOOL_LAND_GRID_SIZE): { x: number; z: number } {
  const half = (gridSize - 1) * 0.5;
  return {
    x: gx - half,
    z: gz - half,
  };
}

export function extractVoxelStructureWaypoints(
  blocks: SchoolLandBlock[],
  gridSize = SCHOOL_LAND_GRID_SIZE
): BuildingWaypoint[] {
  // Cluster elevated or non-stone structures into walkable destinations around the School Land plot
  const structureBlocks = blocks.filter((b) => b.gy >= 1 || b.type !== 'stone');
  if (structureBlocks.length === 0) {
    return [
      { id: 'yard-center', nameTh: 'ลานกิจกรรมโรงเรียน', x: 0, z: 0, preferredAnimation: 'cheer' },
      { id: 'yard-east', nameTh: 'มุมเรียนรู้ฝั่งตะวันออก', x: 3.5, z: -2.5, preferredAnimation: 'study' },
    ];
  }

  const visited = new Set<string>();
  const coordToBlock = new Map<string, SchoolLandBlock>();
  structureBlocks.forEach((b) => coordToBlock.set(`${b.gx},${b.gz}`, b));

  const clusters: Array<{ cells: SchoolLandBlock[]; hasLeaves: boolean; hasGlassOrBrick: boolean; hasGoldOrLantern: boolean }> = [];

  for (const block of structureBlocks) {
    const startKey = `${block.gx},${block.gz}`;
    if (visited.has(startKey)) continue;
    const queue: SchoolLandBlock[] = [block];
    visited.add(startKey);
    const cells: SchoolLandBlock[] = [];
    let hasLeaves = false;
    let hasGlassOrBrick = false;
    let hasGoldOrLantern = false;

    while (queue.length > 0) {
      const cur = queue.shift()!;
      const matchingCol = structureBlocks.filter((b) => b.gx === cur.gx && b.gz === cur.gz);
      matchingCol.forEach((m) => {
        if (m.type === 'leaves' || m.type === 'grass') hasLeaves = true;
        if (m.type === 'glass' || m.type === 'brick') hasGlassOrBrick = true;
        if (m.type === 'gold_accent' || m.type === 'lantern') hasGoldOrLantern = true;
      });
      cells.push(cur);

      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nk = `${cur.gx + dx},${cur.gz + dz}`;
        if (!visited.has(nk) && coordToBlock.has(nk)) {
          visited.add(nk);
          queue.push(coordToBlock.get(nk)!);
        }
      }
    }

    clusters.push({ cells, hasLeaves, hasGlassOrBrick, hasGoldOrLantern });
  }

  return clusters.slice(0, 12).map((c, idx) => {
    const avgGx = c.cells.reduce((s, b) => s + b.gx, 0) / c.cells.length;
    const avgGz = c.cells.reduce((s, b) => s + b.gz, 0) / c.cells.length;
    const world = gridCellToWorld(avgGx, avgGz, gridSize);
    // Offset slightly outside structure footprint so student stands neatly beside it
    const standOffsetZ = Math.min(gridSize * 0.5 - 1.2, world.z + 1.45);
    const preferredAnimation: Exclude<StudentLifeAnimation, 'walk'> = c.hasGlassOrBrick
      ? 'read'
      : c.hasLeaves
        ? 'garden'
        : c.hasGoldOrLantern
          ? 'cheer'
          : 'study';
    const nameTh = c.hasGlassOrBrick
      ? `อาคารเรียน #${idx + 1}`
      : c.hasLeaves
        ? `สวนโรงเรียน #${idx + 1}`
        : c.hasGoldOrLantern
          ? `จุดกิจกรรม #${idx + 1}`
          : `โครงสร้าง #${idx + 1}`;
    return {
      id: `vox-cluster-${idx}`,
      nameTh,
      x: Number(world.x.toFixed(2)),
      z: Number(standOffsetZ.toFixed(2)),
      preferredAnimation,
    };
  });
}

export interface CheckedInStudentProfile {
  studentId: string;
  nameTh: string;
  shortNameTh: string;
  room: string;
  status: 'present' | 'late';
  checkinTime: string;
  outfitColor: string;
  hairColor: string;
}

const UNIFORM_OUTFIT_PALETTE = [
  '#2563eb',
  '#0d9488',
  '#7c3aed',
  '#db2777',
  '#0284c7',
  '#d97706',
  '#059669',
  '#4f46e5',
];

const HAIR_PALETTE = ['#1e293b', '#451a03', '#312e81', '#0f172a', '#78350f'];

export function deriveCheckedInStudentProfiles(
  students: Student[],
  attendance: AttendanceRecord[],
  options?: {
    todayDates?: string[];
    maxAgents?: number;
  }
): CheckedInStudentProfile[] {
  const validDates = new Set(
    options?.todayDates && options.todayDates.length > 0
      ? options.todayDates
      : [getTodayBangkokDate(), getLocalDateString()]
  );
  const maxAgents = options?.maxAgents ?? 14;

  // Pick latest record per student for today's dates
  const latestByStudent = new Map<string, AttendanceRecord>();
  for (let i = 0; i < attendance.length; i++) {
    const rec = attendance[i];
    if (!rec.studentId || rec.userType === 'teacher') continue;
    if (!validDates.has(rec.date)) continue;
    const prev = latestByStudent.get(rec.studentId);
    if (!prev || (rec.time || '') >= (prev.time || '')) {
      latestByStudent.set(rec.studentId, rec);
    }
  }

  const studentMap = new Map<string, Student>();
  students.forEach((s) => studentMap.set(s.id, s));

  const checkedIn: CheckedInStudentProfile[] = [];
  let idx = 0;

  latestByStudent.forEach((rec, studentId) => {
    if (rec.recordType === 'check_out') return;
    if (rec.status !== 'present' && rec.status !== 'late') return;

    const student = studentMap.get(studentId);
    const fullName =
      student
        ? `${student.firstNameTh} ${student.lastNameTh}`.trim()
        : rec.userName || `นักเรียน ${studentId.slice(-4)}`;
    const shortName =
      student?.firstNameTh?.trim() ||
      fullName.split(' ')[0] ||
      fullName;
    const room =
      student
        ? `${student.gradeLevel || ''} ${student.room || ''}`.trim()
        : rec.userDepartmentOrRoom || '';

    checkedIn.push({
      studentId,
      nameTh: fullName,
      shortNameTh: shortName,
      room,
      status: rec.status === 'late' ? 'late' : 'present',
      checkinTime: rec.time || '07:45:00',
      outfitColor: UNIFORM_OUTFIT_PALETTE[idx % UNIFORM_OUTFIT_PALETTE.length],
      hairColor: HAIR_PALETTE[idx % HAIR_PALETTE.length],
    });
    idx++;
  });

  return checkedIn.slice(0, maxAgents);
}

export interface StudentLifeSimAgent {
  profile: CheckedInStudentProfile;
  x: number;
  z: number;
  yaw: number;
  state: 'walking' | 'performing';
  animation: StudentLifeAnimation;
  targetIndex: number;
  targetX: number;
  targetZ: number;
  stayTimer: number;
  animPhase: number;
  speed: number;
}

export const STUDENT_ACTIVITY_LABELS_TH: Record<StudentLifeAnimation, string> = {
  walk: 'กำลังเดินไปอาคาร',
  study: 'ทบทวนบทเรียน',
  read: 'อ่านหนังสือ',
  garden: 'ดูแลสวนโรงเรียน',
  cheer: 'ทำกิจกรรมร่วมกัน',
  exercise: 'ยืดเส้นออกกำลัง',
};

export function createStudentLifeSimAgents(
  profiles: CheckedInStudentProfile[],
  waypoints: BuildingWaypoint[]
): StudentLifeSimAgent[] {
  if (profiles.length === 0 || waypoints.length === 0) return [];

  return profiles.map((profile, idx) => {
    const startWpIdx = idx % waypoints.length;
    const nextWpIdx = waypoints.length > 1 ? (startWpIdx + 1) % waypoints.length : startWpIdx;
    const startWp = waypoints[startWpIdx];
    const nextWp = waypoints[nextWpIdx];
    const jitterAngle = idx * 1.618;
    const startX = startWp.x + Math.cos(jitterAngle) * 0.65;
    const startZ = startWp.z + Math.sin(jitterAngle) * 0.65;

    return {
      profile,
      x: startX,
      z: startZ,
      yaw: Math.atan2(nextWp.x - startX, nextWp.z - startZ),
      state: idx % 2 === 0 ? 'walking' : 'performing',
      animation: idx % 2 === 0 ? 'walk' : startWp.preferredAnimation,
      targetIndex: idx % 2 === 0 ? nextWpIdx : startWpIdx,
      targetX: idx % 2 === 0 ? nextWp.x : startX,
      targetZ: idx % 2 === 0 ? nextWp.z : startZ,
      stayTimer: 2.2 + (idx % 4) * 1.1,
      animPhase: idx * 1.15,
      speed: 2.1 + (idx % 3) * 0.25,
    };
  });
}

export function stepStudentLifeSimAgents(
  agents: StudentLifeSimAgent[],
  waypoints: BuildingWaypoint[],
  dt: number
): void {
  if (agents.length === 0 || waypoints.length === 0) return;

  for (let i = 0; i < agents.length; i++) {
    const ag = agents[i];
    ag.animPhase += dt * (ag.state === 'walking' ? 7.2 : 3.4);

    if (ag.state === 'walking') {
      const dx = ag.targetX - ag.x;
      const dz = ag.targetZ - ag.z;
      const dist = Math.hypot(dx, dz);

      if (dist <= 0.35) {
        const wp = waypoints[ag.targetIndex % waypoints.length];
        ag.state = 'performing';
        ag.animation = wp.preferredAnimation;
        ag.stayTimer = 3.8 + ((i * 7) % 4) * 0.9;
      } else {
        const step = Math.min(dist, ag.speed * dt);
        ag.x += (dx / dist) * step;
        ag.z += (dz / dist) * step;
        ag.yaw = Math.atan2(dx, dz);
      }
    } else {
      ag.stayTimer -= dt;
      if (ag.stayTimer <= 0) {
        const nextIdx =
          waypoints.length > 1
            ? (ag.targetIndex + 1 + (i % Math.max(1, waypoints.length - 1))) % waypoints.length
            : 0;
        const nextWp = waypoints[nextIdx];
        const spreadAngle = i * 1.37 + ag.animPhase;
        ag.targetIndex = nextIdx;
        ag.targetX = nextWp.x + Math.cos(spreadAngle) * 0.85;
        ag.targetZ = nextWp.z + Math.sin(spreadAngle) * 0.85;
        ag.state = 'walking';
        ag.animation = 'walk';
      }
    }
  }
}
