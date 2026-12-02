import {
  getMaxEnergyForState,
  type CityActionResult,
  type LifeCityState,
} from './lifeCityEngine';
import type { SchoolFarmState } from './schoolFarmEngine';

export interface DailyGiftTier {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  titleTh: string;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
  energyRestore: number;
  bonusSpinTickets: number;
  isMega?: boolean;
}

export interface LuckyWheelSlice {
  id: string;
  labelTh: string;
  shortLabelTh: string;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
  energyRestore: number;
  colorHex: string;
  weight: number;
}

export interface KidStickerDef {
  id: string;
  titleTh: string;
  descTh: string;
  categoryTh: string;
  accentHex: string;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
  evaluateProgress: (cityState: LifeCityState, farmState: SchoolFarmState) => number;
}

export interface CoinRushSpawnDef {
  id: string;
  labelTh: string;
  kind: 'coin' | 'star';
  x: number;
  z: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface KidFunLoopState {
  version: 1;
  schoolId: string;
  userId: string;
  streakCount: number; // 0..7
  lastClaimDateKey: string | null;
  claimedStreakDays: number[];
  wheelSpinsAvailable: number;
  totalWheelSpins: number;
  lastWheelSliceId: string | null;
  feverPoints: number; // 0..4
  feverChestsClaimed: number;
  claimedStickerIds: string[];
  coinRushDateKey: string | null;
  collectedRushIds: string[];
  updatedAt: string;
}

export const FUN_FEVER_MAX_POINTS = 4;

export const ISLAND_COIN_RUSH_SPAWNS: CoinRushSpawnDef[] = [
  { id: 'rush_plaza_center', labelTh: 'เหรียญลานกลางเมือง', kind: 'coin', x: 0, z: 3.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_east_road', labelTh: 'เหรียญถนนตะวันออก', kind: 'coin', x: 7.5, z: 5.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_west_road', labelTh: 'เหรียญถนนตะวันตก', kind: 'coin', x: -7.5, z: 5.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_market_gate', labelTh: 'เหรียญหน้าตลาดกลาง', kind: 'coin', x: -13.5, z: 1.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_arcade_star', labelTh: 'ดาวนำโชคอารีน่า', kind: 'star', x: 14.0, z: 10.5, rewardCoins: 35, rewardXp: 10 },
  { id: 'rush_north_park', labelTh: 'เหรียญสวนทิศเหนือ', kind: 'coin', x: 3.0, z: -10.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_cafe_corner', labelTh: 'เหรียญมุมคาเฟ่', kind: 'coin', x: 11.5, z: -3.0, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_home_lane', labelTh: 'เหรียญทางเข้าหมู่บ้าน', kind: 'coin', x: -16.0, z: 15.0, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_bridge_south', labelTh: 'เหรียญสะพานริมคลอง', kind: 'coin', x: -2.0, z: 17.5, rewardCoins: 15, rewardXp: 3 },
  { id: 'rush_temple_star', labelTh: 'ดาวมงคลสวนสงบ', kind: 'star', x: 18.5, z: -13.5, rewardCoins: 35, rewardXp: 10 },
];

export const DAILY_GIFT_CALENDAR: DailyGiftTier[] = [
  {
    day: 1,
    titleTh: 'ถุงต้อนรับนักผจญภัย',
    rewardCoins: 120,
    rewardXp: 20,
    rewardGems: 0,
    energyRestore: 20,
    bonusSpinTickets: 1,
  },
  {
    day: 2,
    titleTh: 'ขนมเติมพลังสัตว์เลี้ยง',
    rewardCoins: 140,
    rewardXp: 25,
    rewardGems: 1,
    energyRestore: 25,
    bonusSpinTickets: 0,
  },
  {
    day: 3,
    titleTh: 'หีบเหรียญทองกลางเมือง',
    rewardCoins: 170,
    rewardXp: 30,
    rewardGems: 1,
    energyRestore: 25,
    bonusSpinTickets: 1,
  },
  {
    day: 4,
    titleTh: 'บูสเตอร์ XP เร่งด่วน',
    rewardCoins: 190,
    rewardXp: 45,
    rewardGems: 1,
    energyRestore: 30,
    bonusSpinTickets: 0,
  },
  {
    day: 5,
    titleTh: 'เพชรประกายแห่งเกาะ',
    rewardCoins: 230,
    rewardXp: 45,
    rewardGems: 2,
    energyRestore: 30,
    bonusSpinTickets: 1,
  },
  {
    day: 6,
    titleTh: 'ชุดก่อสร้างเมืองสุดเท่',
    rewardCoins: 290,
    rewardXp: 60,
    rewardGems: 2,
    energyRestore: 35,
    bonusSpinTickets: 1,
  },
  {
    day: 7,
    titleTh: 'หีบสมบัติยักษ์ 7 วัน!',
    rewardCoins: 500,
    rewardXp: 100,
    rewardGems: 3,
    energyRestore: 60,
    bonusSpinTickets: 2,
    isMega: true,
  },
];

export const LUCKY_WHEEL_SLICES: LuckyWheelSlice[] = [
  {
    id: 'jackpot_treasure',
    labelTh: 'แจ็คพอตมหาสมบัติ!',
    shortLabelTh: '260🪙 + 2💎',
    rewardCoins: 260,
    rewardXp: 45,
    rewardGems: 2,
    energyRestore: 25,
    colorHex: '#f59e0b',
    weight: 8,
  },
  {
    id: 'coin_shower',
    labelTh: 'ฝนเหรียญนำโชค',
    shortLabelTh: '+150🪙',
    rewardCoins: 150,
    rewardXp: 20,
    rewardGems: 0,
    energyRestore: 10,
    colorHex: '#10b981',
    weight: 18,
  },
  {
    id: 'gem_sparkle',
    labelTh: 'เพชรแสนสวย',
    shortLabelTh: '+2💎 +80🪙',
    rewardCoins: 80,
    rewardXp: 20,
    rewardGems: 2,
    energyRestore: 10,
    colorHex: '#06b6d4',
    weight: 12,
  },
  {
    id: 'xp_rocket',
    labelTh: 'จรวดเร่งเลเวล',
    shortLabelTh: '+55 XP +90🪙',
    rewardCoins: 90,
    rewardXp: 55,
    rewardGems: 0,
    energyRestore: 15,
    colorHex: '#6366f1',
    weight: 16,
  },
  {
    id: 'energy_snack',
    labelTh: 'ปิกนิกพลังเต็มร้อย',
    shortLabelTh: '+40⚡ +100🪙',
    rewardCoins: 100,
    rewardXp: 20,
    rewardGems: 0,
    energyRestore: 40,
    colorHex: '#ec4899',
    weight: 16,
  },
  {
    id: 'lucky_pouch',
    labelTh: 'ถุงทองของนายกเมือง',
    shortLabelTh: '+180🪙',
    rewardCoins: 180,
    rewardXp: 30,
    rewardGems: 1,
    energyRestore: 0,
    colorHex: '#eab308',
    weight: 12,
  },
  {
    id: 'mini_gift',
    labelTh: 'ของขวัญเพื่อนบ้าน',
    shortLabelTh: '+110🪙 +15 XP',
    rewardCoins: 110,
    rewardXp: 15,
    rewardGems: 0,
    energyRestore: 15,
    colorHex: '#3b82f6',
    weight: 10,
  },
  {
    id: 'diamond_chest',
    labelTh: 'กล่องคริสตัลหายาก',
    shortLabelTh: '+3💎',
    rewardCoins: 60,
    rewardXp: 30,
    rewardGems: 3,
    energyRestore: 20,
    colorHex: '#8b5cf6',
    weight: 8,
  },
];

export const KID_STICKER_ALBUM: KidStickerDef[] = [
  {
    id: 'treasure_hunter',
    titleTh: 'นักล่ากรุสมบัติ',
    descTh: 'เปิดกรุสมบัติตอบคำถามบนเกาะ 1 ครั้งขึ้นไป',
    categoryTh: 'ผจญภัย',
    accentHex: '#f59e0b',
    target: 1,
    rewardCoins: 100,
    rewardXp: 30,
    rewardGems: 1,
    evaluateProgress: (c) =>
      Math.max(c.treasureQuizzesWon || 0, (c.openedChestIds || []).length),
  },
  {
    id: 'eco_guardian',
    titleTh: 'ฮีโร่จิตอาสารักษ์เกาะ',
    descTh: 'ช่วยเก็บขยะรอบเกาะครบ 2 จุด',
    categoryTh: 'รักษ์โลก',
    accentHex: '#10b981',
    target: 2,
    rewardCoins: 95,
    rewardXp: 25,
    rewardGems: 1,
    evaluateProgress: (c) =>
      Math.max(c.volunteerCleanupCount || 0, (c.collectedLitterIds || []).length),
  },
  {
    id: 'pet_bestie',
    titleTh: 'เพื่อนซี้สัตว์เลี้ยง',
    descTh: 'รับเลี้ยงสัตว์เลี้ยงคู่ใจ 1 ตัว',
    categoryTh: 'คู่หู',
    accentHex: '#ec4899',
    target: 1,
    rewardCoins: 140,
    rewardXp: 35,
    rewardGems: 1,
    evaluateProgress: (c) => (c.petId !== 'none' ? 1 : 0),
  },
  {
    id: 'city_hero',
    titleTh: 'ผู้พิทักษ์ความสงบเมือง',
    descTh: 'จับโจร รู้ทันกลโกง หรือช่วยผีหลงทางรวม 1 ครั้ง',
    categoryTh: 'ฮีโร่',
    accentHex: '#ef4444',
    target: 1,
    rewardCoins: 130,
    rewardXp: 35,
    rewardGems: 1,
    evaluateProgress: (c) =>
      (c.thievesFendedCount || 0) +
      (c.scamCasesWonCount || 0) +
      (c.scamsAvoidedCount || 0) +
      (c.dailyStats.ghostsCalmedToday || 0),
  },
  {
    id: 'architect_kid',
    titleTh: 'สถาปนิกน้อยสร้างเมือง',
    descTh: 'วางอาคารหรือสร้างถนนในเมืองครบ 2 ชิ้น',
    categoryTh: 'สร้างสรรค์',
    accentHex: '#06b6d4',
    target: 2,
    rewardCoins: 120,
    rewardXp: 30,
    rewardGems: 1,
    evaluateProgress: (c) =>
      (c.townLayout?.placedItems?.length || 0) +
      (c.townLayout?.roadStrokes?.length || 0),
  },
  {
    id: 'career_starter',
    titleTh: 'มือโปรเข้ากะงานแรก',
    descTh: 'ทำงานอาชีพในเมืองอย่างน้อย 1 กะ',
    categoryTh: 'อาชีพ',
    accentHex: '#3b82f6',
    target: 1,
    rewardCoins: 90,
    rewardXp: 25,
    rewardGems: 0,
    evaluateProgress: (c) =>
      c.dailyStats.workedToday > 0 || c.careerXp > 0 ? 1 : 0,
  },
  {
    id: 'arcade_challenger',
    titleTh: 'แชมป์มินิเกมส์อารีน่า',
    descTh: 'ชนะหรือทำคะแนนจากมินิเกมส์อย่างน้อย 1 ครั้ง',
    categoryTh: 'เกมส์',
    accentHex: '#8b5cf6',
    target: 1,
    rewardCoins: 110,
    rewardXp: 30,
    rewardGems: 1,
    evaluateProgress: (c) => Math.max(c.miniGamesWonToday || 0, c.cyberCasesSolved || 0),
  },
  {
    id: 'smart_saver',
    titleTh: 'นักออมตัวจิ๋ว',
    descTh: 'มีเงินฝากธนาคารหรือเก็บผักฟาร์มสะสม (ฝาก >= 300🪙 หรือเก็บ >= 3 ต้น)',
    categoryTh: 'การเงิน',
    accentHex: '#eab308',
    target: 1,
    rewardCoins: 150,
    rewardXp: 40,
    rewardGems: 2,
    evaluateProgress: (c, f) =>
      c.bankSavings >= 300 || (f.totalHarvested || 0) >= 3 ? 1 : 0,
  },
];

const storageKey = (schoolId: string, userId: string): string =>
  `lifetown_kid_fun_v1:${schoolId || 'default'}:${userId || 'anon'}`;

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultKidFunLoopState(
  schoolId: string,
  userId: string
): KidFunLoopState {
  return {
    version: 1,
    schoolId,
    userId,
    streakCount: 0,
    lastClaimDateKey: null,
    claimedStreakDays: [],
    wheelSpinsAvailable: 1, // Welcome free spin for every kid on arrival
    totalWheelSpins: 0,
    lastWheelSliceId: null,
    feverPoints: 0,
    feverChestsClaimed: 0,
    claimedStickerIds: [],
    coinRushDateKey: null,
    collectedRushIds: [],
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeCoinRushForDate(
  funState: KidFunLoopState,
  todayKey: string = getLocalDateKey()
): KidFunLoopState {
  if (funState.coinRushDateKey === todayKey) return funState;
  return {
    ...funState,
    coinRushDateKey: todayKey,
    collectedRushIds: [],
  };
}

export function loadKidFunLoopState(schoolId: string, userId: string): KidFunLoopState {
  const base = createDefaultKidFunLoopState(schoolId, userId);
  if (typeof window === 'undefined') return base;
  try {
    const raw = window.localStorage.getItem(storageKey(schoolId, userId));
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<KidFunLoopState>;
    const hydrated: KidFunLoopState = {
      ...base,
      ...parsed,
      claimedStreakDays: Array.isArray(parsed.claimedStreakDays)
        ? parsed.claimedStreakDays
        : [],
      claimedStickerIds: Array.isArray(parsed.claimedStickerIds)
        ? parsed.claimedStickerIds
        : [],
      collectedRushIds: Array.isArray(parsed.collectedRushIds)
        ? parsed.collectedRushIds
        : [],
      wheelSpinsAvailable: Math.max(0, Number(parsed.wheelSpinsAvailable ?? base.wheelSpinsAvailable)),
      feverPoints: Math.max(0, Math.min(FUN_FEVER_MAX_POINTS, Number(parsed.feverPoints || 0))),
      streakCount: Math.max(0, Math.min(7, Number(parsed.streakCount || 0))),
    };
    return normalizeCoinRushForDate(hydrated);
  } catch {
    return base;
  }
}

export function saveKidFunLoopState(state: KidFunLoopState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      storageKey(state.schoolId, state.userId),
      JSON.stringify(state)
    );
  } catch {
    // Ignore localStorage quota failures
  }
}

const KID_MODE_STORAGE_KEY = 'lifetown_kid_mode_v1';

export function loadKidModeEnabled(defaultOn = true): boolean {
  if (typeof window === 'undefined') return defaultOn;
  try {
    const saved = window.localStorage.getItem(KID_MODE_STORAGE_KEY);
    if (saved === '1') return true;
    if (saved === '0') return false;
    return defaultOn;
  } catch {
    return defaultOn;
  }
}

export function saveKidModeEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KID_MODE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

export function computeCoinRushComboBonus(comboStreak: number): number {
  if (comboStreak <= 1) return 0;
  if (comboStreak === 2) return 5;
  if (comboStreak === 3) return 10;
  if (comboStreak === 4) return 15;
  return 25;
}

export function getNextNearestCoinRush(
  collectedIds: string[],
  playerX = 0,
  playerZ = 8
): CoinRushSpawnDef | null {
  const collectedSet = new Set(collectedIds);
  let best: CoinRushSpawnDef | null = null;
  let bestDist = Infinity;
  for (let i = 0; i < ISLAND_COIN_RUSH_SPAWNS.length; i++) {
    const s = ISLAND_COIN_RUSH_SPAWNS[i];
    if (collectedSet.has(s.id)) continue;
    const d = Math.hypot(s.x - playerX, s.z - playerZ);
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}

export function collectCoinRushItem(
  funState: KidFunLoopState,
  cityState: LifeCityState,
  spawnId: string,
  todayKey: string = getLocalDateKey(),
  comboStreak = 1
): {
  ok: boolean;
  errorTh?: string;
  funState: KidFunLoopState;
  cityResult?: CityActionResult;
  completedAll?: boolean;
  comboBonus?: number;
} {
  const dated = normalizeCoinRushForDate(funState, todayKey);
  const spawn = ISLAND_COIN_RUSH_SPAWNS.find((s) => s.id === spawnId);
  if (!spawn) {
    return { ok: false, errorTh: 'ไม่พบเหรียญหรือดาวที่เก็บ', funState: dated };
  }
  if (dated.collectedRushIds.includes(spawnId)) {
    return { ok: false, errorTh: 'เก็บเหรียญนี้ไปแล้ววันนี้', funState: dated };
  }

  const nextCollected = [...dated.collectedRushIds, spawnId];
  const completedAll = nextCollected.length >= ISLAND_COIN_RUSH_SPAWNS.length;
  const comboBonus = computeCoinRushComboBonus(comboStreak);
  const bonusCoins = completedAll ? 80 : 0;
  const bonusXp = completedAll ? 20 : 0;
  const bonusGems = completedAll ? 1 : 0;
  const totalCoins = spawn.rewardCoins + comboBonus + bonusCoins;
  const totalXp = spawn.rewardXp + bonusXp;

  const nextFun: KidFunLoopState = {
    ...dated,
    coinRushDateKey: todayKey,
    collectedRushIds: nextCollected,
    wheelSpinsAvailable: dated.wheelSpinsAvailable + (completedAll ? 1 : 0),
    updatedAt: new Date().toISOString(),
  };

  const nextCity: LifeCityState = {
    ...cityState,
    happiness: Math.min(100, cityState.happiness + (spawn.kind === 'star' ? 3 : 1)),
    updatedAt: new Date().toISOString(),
  };

  const comboTag = comboStreak >= 2 ? ` · COMBO x${comboStreak}` : '';
  const cityResult: CityActionResult = {
    ok: true,
    state: nextCity,
    coinDelta: totalCoins,
    xpGain: totalXp,
    gemGain: bonusGems,
    messageTh: completedAll
      ? `เก็บครบ ${ISLAND_COIN_RUSH_SPAWNS.length}/${ISLAND_COIN_RUSH_SPAWNS.length} รอบเกาะ! โบนัส +${totalCoins}🪙 · +1💎 · +1 ตั๋ววงล้อ`
      : `เก็บ${spawn.labelTh}${comboTag}! (+${totalCoins}🪙 · ${nextCollected.length}/${ISLAND_COIN_RUSH_SPAWNS.length})`,
  };

  return {
    ok: true,
    funState: nextFun,
    cityResult,
    completedAll,
    comboBonus,
  };
}

export function canClaimDailyGiftToday(
  funState: KidFunLoopState,
  todayKey: string = getLocalDateKey()
): boolean {
  return funState.lastClaimDateKey !== todayKey;
}

export function getNextDailyGiftTier(funState: KidFunLoopState): DailyGiftTier {
  const nextDayNum = (((funState.streakCount || 0) % 7) + 1) as DailyGiftTier['day'];
  return DAILY_GIFT_CALENDAR.find((t) => t.day === nextDayNum) || DAILY_GIFT_CALENDAR[0];
}

export function claimDailyLoginGift(
  funState: KidFunLoopState,
  cityState: LifeCityState,
  todayKey: string = getLocalDateKey()
): {
  ok: boolean;
  errorTh?: string;
  funState: KidFunLoopState;
  cityResult?: CityActionResult;
  tier?: DailyGiftTier;
} {
  if (!canClaimDailyGiftToday(funState, todayKey)) {
    return {
      ok: false,
      errorTh: 'รับของขวัญประจำวันนี้ไปแล้ว กลับมาใหม่วันพรุ่งนี้นะ!',
      funState,
    };
  }

  const nextDayNum = (((funState.streakCount || 0) % 7) + 1) as DailyGiftTier['day'];
  const tier = DAILY_GIFT_CALENDAR.find((t) => t.day === nextDayNum) || DAILY_GIFT_CALENDAR[0];
  const resetCycle = nextDayNum === 1 && funState.claimedStreakDays.length >= 7;
  const nextClaimed = resetCycle
    ? [1]
    : Array.from(new Set([...funState.claimedStreakDays, nextDayNum]));

  const nextFun: KidFunLoopState = {
    ...funState,
    streakCount: nextDayNum,
    lastClaimDateKey: todayKey,
    claimedStreakDays: nextClaimed,
    wheelSpinsAvailable: funState.wheelSpinsAvailable + tier.bonusSpinTickets,
    updatedAt: new Date().toISOString(),
  };

  const maxEnergy = getMaxEnergyForState(cityState);
  const nextCity: LifeCityState = {
    ...cityState,
    energy: Math.min(maxEnergy, cityState.energy + tier.energyRestore),
    happiness: Math.min(100, cityState.happiness + 10),
    updatedAt: new Date().toISOString(),
  };

  const cityResult: CityActionResult = {
    ok: true,
    state: nextCity,
    coinDelta: tier.rewardCoins,
    xpGain: tier.rewardXp,
    gemGain: tier.rewardGems,
    messageTh: `เปิดของขวัญวันที่ ${tier.day}: ${tier.titleTh}! (+${tier.rewardCoins}🪙 · +${tier.rewardXp} XP${tier.rewardGems > 0 ? ` · +${tier.rewardGems}💎` : ''})`,
  };

  return {
    ok: true,
    funState: nextFun,
    cityResult,
    tier,
  };
}

export function pickWeightedWheelSlice(randomVal: number = Math.random()): {
  slice: LuckyWheelSlice;
  index: number;
} {
  const totalWeight = LUCKY_WHEEL_SLICES.reduce((sum, s) => sum + s.weight, 0);
  let cursor = Math.max(0, Math.min(0.999999, randomVal)) * totalWeight;
  for (let i = 0; i < LUCKY_WHEEL_SLICES.length; i++) {
    cursor -= LUCKY_WHEEL_SLICES[i].weight;
    if (cursor <= 0) {
      return { slice: LUCKY_WHEEL_SLICES[i], index: i };
    }
  }
  return { slice: LUCKY_WHEEL_SLICES[0], index: 0 };
}

export function spinLuckyMysteryWheel(
  funState: KidFunLoopState,
  cityState: LifeCityState,
  randomVal: number = Math.random()
): {
  ok: boolean;
  errorTh?: string;
  funState: KidFunLoopState;
  cityResult?: CityActionResult;
  slice?: LuckyWheelSlice;
  sliceIndex?: number;
} {
  if (funState.wheelSpinsAvailable <= 0) {
    return {
      ok: false,
      errorTh: 'ตั๋วหมุนวงล้อหมดแล้ว! ทำกิจกรรมสนุกในเมืองให้ครบ 4 อย่างเพื่อรับตั๋วฟรี',
      funState,
    };
  }

  const { slice, index } = pickWeightedWheelSlice(randomVal);
  const nextFun: KidFunLoopState = {
    ...funState,
    wheelSpinsAvailable: Math.max(0, funState.wheelSpinsAvailable - 1),
    totalWheelSpins: funState.totalWheelSpins + 1,
    lastWheelSliceId: slice.id,
    updatedAt: new Date().toISOString(),
  };

  const maxEnergy = getMaxEnergyForState(cityState);
  const nextCity: LifeCityState = {
    ...cityState,
    energy: Math.min(maxEnergy, cityState.energy + slice.energyRestore),
    happiness: Math.min(100, cityState.happiness + 8),
    updatedAt: new Date().toISOString(),
  };

  const cityResult: CityActionResult = {
    ok: true,
    state: nextCity,
    coinDelta: slice.rewardCoins,
    xpGain: slice.rewardXp,
    gemGain: slice.rewardGems,
    messageTh: `วงล้อนำโชคออก "${slice.labelTh}"! (${slice.shortLabelTh})`,
  };

  return {
    ok: true,
    funState: nextFun,
    cityResult,
    slice,
    sliceIndex: index,
  };
}

export function incrementFunFeverPoint(funState: KidFunLoopState): {
  funState: KidFunLoopState;
  justFilled: boolean;
} {
  if (funState.feverPoints >= FUN_FEVER_MAX_POINTS) {
    return { funState, justFilled: false };
  }
  const nextPts = Math.min(FUN_FEVER_MAX_POINTS, funState.feverPoints + 1);
  return {
    funState: {
      ...funState,
      feverPoints: nextPts,
      updatedAt: new Date().toISOString(),
    },
    justFilled: nextPts === FUN_FEVER_MAX_POINTS,
  };
}

export function claimFunFeverChest(
  funState: KidFunLoopState,
  cityState: LifeCityState
): {
  ok: boolean;
  errorTh?: string;
  funState: KidFunLoopState;
  cityResult?: CityActionResult;
} {
  if (funState.feverPoints < FUN_FEVER_MAX_POINTS) {
    return {
      ok: false,
      errorTh: `สะสมพลังสนุกอีก ${FUN_FEVER_MAX_POINTS - funState.feverPoints} กิจกรรมเพื่อเปิดหีบโบนัส!`,
      funState,
    };
  }

  const nextFun: KidFunLoopState = {
    ...funState,
    feverPoints: 0,
    feverChestsClaimed: funState.feverChestsClaimed + 1,
    wheelSpinsAvailable: funState.wheelSpinsAvailable + 1,
    updatedAt: new Date().toISOString(),
  };

  const maxEnergy = getMaxEnergyForState(cityState);
  const nextCity: LifeCityState = {
    ...cityState,
    energy: Math.min(maxEnergy, cityState.energy + 18),
    happiness: Math.min(100, cityState.happiness + 10),
    updatedAt: new Date().toISOString(),
  };

  const cityResult: CityActionResult = {
    ok: true,
    state: nextCity,
    coinDelta: 90,
    xpGain: 25,
    gemGain: 1,
    messageTh: 'เปิดหีบ Fun Fever สำเร็จ! (+90🪙 · +25 XP · +1💎 · +1 ตั๋ววงล้อฟรี)',
  };

  return {
    ok: true,
    funState: nextFun,
    cityResult,
  };
}

export function claimKidStickerReward(
  funState: KidFunLoopState,
  cityState: LifeCityState,
  farmState: SchoolFarmState,
  stickerId: string
): {
  ok: boolean;
  errorTh?: string;
  funState: KidFunLoopState;
  cityResult?: CityActionResult;
  sticker?: KidStickerDef;
} {
  const sticker = KID_STICKER_ALBUM.find((s) => s.id === stickerId);
  if (!sticker) {
    return { ok: false, errorTh: 'ไม่พบสติกเกอร์ที่เลือก', funState };
  }
  if (funState.claimedStickerIds.includes(stickerId)) {
    return { ok: false, errorTh: 'สะสมสติกเกอร์นี้และรับรางวัลไปแล้ว!', funState };
  }
  const progress = sticker.evaluateProgress(cityState, farmState);
  if (progress < sticker.target) {
    return { ok: false, errorTh: `ยังไม่ครบเงื่อนไข: ${sticker.descTh}`, funState };
  }

  const nextFun: KidFunLoopState = {
    ...funState,
    claimedStickerIds: [...funState.claimedStickerIds, stickerId],
    wheelSpinsAvailable: funState.wheelSpinsAvailable + 1,
    updatedAt: new Date().toISOString(),
  };

  const cityResult: CityActionResult = {
    ok: true,
    state: {
      ...cityState,
      happiness: Math.min(100, cityState.happiness + 8),
      updatedAt: new Date().toISOString(),
    },
    coinDelta: sticker.rewardCoins,
    xpGain: sticker.rewardXp,
    gemGain: sticker.rewardGems,
    messageTh: `ปลดล็อกสติกเกอร์ "${sticker.titleTh}"! (+${sticker.rewardCoins}🪙 · +1 ตั๋วหมุนวงล้อ)`,
  };

  return {
    ok: true,
    funState: nextFun,
    cityResult,
    sticker,
  };
}

export function countReadyKidFunRewards(
  funState: KidFunLoopState,
  cityState: LifeCityState,
  farmState: SchoolFarmState,
  todayKey: string = getLocalDateKey()
): {
  total: number;
  dailyGiftReady: boolean;
  wheelReady: boolean;
  feverReady: boolean;
  readyStickerCount: number;
} {
  const dailyGiftReady = canClaimDailyGiftToday(funState, todayKey);
  const wheelReady = funState.wheelSpinsAvailable > 0;
  const feverReady = funState.feverPoints >= FUN_FEVER_MAX_POINTS;
  const readyStickerCount = KID_STICKER_ALBUM.filter((st) => {
    if (funState.claimedStickerIds.includes(st.id)) return false;
    return st.evaluateProgress(cityState, farmState) >= st.target;
  }).length;

  return {
    total:
      (dailyGiftReady ? 1 : 0) +
      funState.wheelSpinsAvailable +
      (feverReady ? 1 : 0) +
      readyStickerCount,
    dailyGiftReady,
    wheelReady,
    feverReady,
    readyStickerCount,
  };
}
