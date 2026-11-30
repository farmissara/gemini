import {
  COMPREHENSIVE_QUESTION_BANK,
  LEARNING_STRANDS,
  type LearningStrandMeta,
} from '../../../data/examQuestionBanks';
import type { LearningStrandId, QuizQuestion } from '../../../types';
import { canalCenterZAtX } from './islandProceduralAssets';

export interface IslandTreasureChestDef {
  id: string;
  strand: LearningStrandId;
  titleTh: string;
  locationHintTh: string;
  x: number;
  z: number;
  accentHex: string;
  rewardCoins: number;
  rewardXp: number;
}

export type LitterKind = 'plastic_bottle' | 'soda_can' | 'paper_cup' | 'snack_bag';

export interface IslandLitterSpotDef {
  id: string;
  kind: LitterKind;
  labelTh: string;
  x: number;
  z: number;
  volunteerPoints: number;
  rewardCoins: number;
  rewardXp: number;
}

export const STRAND_META_MAP: Record<LearningStrandId, LearningStrandMeta> = LEARNING_STRANDS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<LearningStrandId, LearningStrandMeta>
);

export const STRAND_ACCENT_HEX: Record<LearningStrandId, string> = {
  thai: '#f43f5e',
  math: '#3b82f6',
  science_tech: '#06b6d4',
  social: '#f59e0b',
  health_pe: '#10b981',
  arts: '#ec4899',
  career_tech: '#84cc16',
  foreign_lang: '#8b5cf6',
};

/**
 * 8 Treasure Chests across the expanded city — 1 for each of the 8 Thai curriculum learning strands.
 * Positioned in scenic parks, promenades, and outer districts (radius ~26..48) to reward exploration.
 */
export const ISLAND_TREASURE_CHESTS: IslandTreasureChestDef[] = [
  {
    id: 'chest-thai',
    strand: 'thai',
    titleTh: 'กรุสมบัติวรรณศิลป์',
    locationHintTh: 'สวนอักษรทิศเหนือ (ข้างถนนใหญ่เหนือ)',
    x: -9.5,
    z: -41.5,
    accentHex: STRAND_ACCENT_HEX.thai,
    rewardCoins: 65,
    rewardXp: 35,
  },
  {
    id: 'chest-math',
    strand: 'math',
    titleTh: 'กรุสมบัติเรขาคณิต',
    locationHintTh: 'ลานวงเวียนรอบนอกตะวันออกเฉียงเหนือ',
    x: 29.5,
    z: -29.5,
    accentHex: STRAND_ACCENT_HEX.math,
    rewardCoins: 65,
    rewardXp: 35,
  },
  {
    id: 'chest-science',
    strand: 'science_tech',
    titleTh: 'กรุสมบัตินวัตกรรม AI',
    locationHintTh: 'สวนเทคโนโลยีฝั่งตะวันออก',
    x: 44.5,
    z: -8.0,
    accentHex: STRAND_ACCENT_HEX.science_tech,
    rewardCoins: 70,
    rewardXp: 40,
  },
  {
    id: 'chest-social',
    strand: 'social',
    titleTh: 'กรุสมบัติภูมิปัญญาไทย',
    locationHintTh: 'สวนธรรมริมคลองตะวันออก',
    x: 36.5,
    z: 14.5,
    accentHex: STRAND_ACCENT_HEX.social,
    rewardCoins: 65,
    rewardXp: 35,
  },
  {
    id: 'chest-health',
    strand: 'health_pe',
    titleTh: 'กรุสมบัติพลังกายใจ',
    locationHintTh: 'ลานออกกำลังกายริมคลองใต้',
    x: 22.0,
    z: 40.5,
    accentHex: STRAND_ACCENT_HEX.health_pe,
    rewardCoins: 65,
    rewardXp: 35,
  },
  {
    id: 'chest-arts',
    strand: 'arts',
    titleTh: 'กรุสมบัติศิลปะสีสัน',
    locationHintTh: 'ทางเดินชมวิวฝั่งใต้ตะวันตก',
    x: -24.0,
    z: 42.5,
    accentHex: STRAND_ACCENT_HEX.arts,
    rewardCoins: 65,
    rewardXp: 35,
  },
  {
    id: 'chest-career',
    strand: 'career_tech',
    titleTh: 'กรุสมบัติเกษตรและอาชีพ',
    locationHintTh: 'ทุ่งเกษตรรอบนอกฝั่งตะวันตก',
    x: -44.0,
    z: 7.5,
    accentHex: STRAND_ACCENT_HEX.career_tech,
    rewardCoins: 70,
    rewardXp: 40,
  },
  {
    id: 'chest-foreign',
    strand: 'foreign_lang',
    titleTh: 'กรุสมบัตินานาชาติ',
    locationHintTh: 'สวนซากุระตะวันตกเฉียงเหนือ',
    x: -31.5,
    z: -31.0,
    accentHex: STRAND_ACCENT_HEX.foreign_lang,
    rewardCoins: 65,
    rewardXp: 35,
  },
];

export const TREASURE_CHEST_MAP: Record<string, IslandTreasureChestDef> = ISLAND_TREASURE_CHESTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, IslandTreasureChestDef>
);

const rawLitterCandidates: Array<Omit<IslandLitterSpotDef, 'volunteerPoints' | 'rewardCoins' | 'rewardXp'>> = [
  { id: 'litter-01', kind: 'plastic_bottle', labelTh: 'ขวดน้ำพลาสติก', x: -11.5, z: -14.5 },
  { id: 'litter-02', kind: 'soda_can', labelTh: 'กระป๋องน้ำอัดลม', x: 12.2, z: -13.0 },
  { id: 'litter-03', kind: 'paper_cup', labelTh: 'แก้วกาแฟกระดาษ', x: 8.5, z: 12.5 },
  { id: 'litter-04', kind: 'snack_bag', labelTh: 'ซองขนมรีไซเคิล', x: -14.0, z: 14.0 },
  { id: 'litter-05', kind: 'plastic_bottle', labelTh: 'ขวดน้ำริมคลอง', x: -21.0, z: 18.2 },
  { id: 'litter-06', kind: 'soda_can', labelTh: 'กระป๋องอลูมิเนียม', x: 18.5, z: 17.5 },
  { id: 'litter-07', kind: 'paper_cup', labelTh: 'แก้วเครื่องดื่มริมทาง', x: 4.8, z: -36.5 },
  { id: 'litter-08', kind: 'snack_bag', labelTh: 'ถุงพลาสติกปลิวลม', x: -24.5, z: -26.0 },
  { id: 'litter-09', kind: 'plastic_bottle', labelTh: 'ขวดพลาสติกสวนตะวันออก', x: 37.5, z: -18.5 },
  { id: 'litter-10', kind: 'soda_can', labelTh: 'กระป๋องสวนสาธารณะ', x: 41.0, z: 6.5 },
  { id: 'litter-11', kind: 'paper_cup', labelTh: 'แก้วน้ำริมคลองฝั่งใต้', x: 14.0, z: 36.5 },
  { id: 'litter-12', kind: 'snack_bag', labelTh: 'ห่อกระดาษฝั่งใต้', x: -12.5, z: 38.0 },
  { id: 'litter-13', kind: 'plastic_bottle', labelTh: 'ขวดน้ำสวนตะวันตก', x: -39.5, z: -7.5 },
  { id: 'litter-14', kind: 'soda_can', labelTh: 'กระป๋องริมถนนรอบนอก', x: 26.5, z: -34.0 },
];

export const ISLAND_LITTER_SPOTS: IslandLitterSpotDef[] = rawLitterCandidates.map((item) => {
  // Ensure spot is safely away from canal water
  const cz = canalCenterZAtX(item.x);
  const safeZ = Math.abs(item.z - cz) < 4.2 ? (item.z >= cz ? cz + 4.6 : cz - 4.6) : item.z;
  return {
    ...item,
    z: Number(safeZ.toFixed(2)),
    volunteerPoints: 10,
    rewardCoins: 15,
    rewardXp: 15,
  };
});

export const LITTER_SPOT_MAP: Record<string, IslandLitterSpotDef> = ISLAND_LITTER_SPOTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<string, IslandLitterSpotDef>
);

export function pickTreasureChestQuestion(
  strand: LearningStrandId,
  day: number,
  seedOffset = 0
): QuizQuestion {
  const pool = COMPREHENSIVE_QUESTION_BANK.filter((q) => q.strand === strand);
  const fallback = pool.length > 0 ? pool : COMPREHENSIVE_QUESTION_BANK;
  const idx = Math.abs((day - 1) * 3 + seedOffset) % fallback.length;
  return fallback[idx];
}
