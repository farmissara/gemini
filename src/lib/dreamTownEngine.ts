import type { Student } from '../types';
import {
  listDreamTownSnapshotsFromStore,
  listLifeCitySnapshotsFromStore,
  loadDreamTownFromStore,
  saveDreamTownToStore,
} from './campusDataStore';
import { getTodayBangkokDate } from './schoolFarmEngine';
import { HOME_TIERS, type LifeCityState } from './lifeCityEngine';

export const DREAM_ROOM_GRID_SIZE = 6;

export type WardrobeHairStyle = 'short' | 'bob' | 'ponytail' | 'cap';
export type WardrobeHatId = 'none' | 'sun_cap' | 'beret' | 'crown_star' | 'cat_ears';

export interface AvatarWardrobeConfig {
  hairStyle: WardrobeHairStyle;
  hairColor: string;
  outfitColor: string;
  hatId: WardrobeHatId;
  backpackColor: string;
}

export const WARDROBE_HAIR_STYLES: Array<{ id: WardrobeHairStyle; nameTh: string }> = [
  { id: 'short', nameTh: 'ผมสั้นคลาสสิก' },
  { id: 'bob', nameTh: 'ผมบ๊อบน่ารัก' },
  { id: 'ponytail', nameTh: 'ผมหางม้า' },
  { id: 'cap', nameTh: 'ทรงเปิดหน้า' },
];

export const WARDROBE_HATS: Array<{ id: WardrobeHatId; nameTh: string }> = [
  { id: 'none', nameTh: 'ไม่สวมหมวก' },
  { id: 'sun_cap', nameTh: 'หมวกแก๊ป Cozy' },
  { id: 'beret', nameTh: 'หมวกเบเร่ต์ศิลปิน' },
  { id: 'crown_star', nameTh: 'มงกุฎดาว Dream' },
  { id: 'cat_ears', nameTh: 'ที่คาดหูแมว' },
];

export const WARDROBE_OUTFIT_COLORS = [
  { hex: '#4f46e5', nameTh: 'ครามโรงเรียน' },
  { hex: '#0ea5e9', nameTh: 'ฟ้าสดใส' },
  { hex: '#10b981', nameTh: 'เขียวมินต์' },
  { hex: '#f43f5e', nameTh: 'ชมพูเบอร์รี' },
  { hex: '#f59e0b', nameTh: 'เหลืองมัสตาร์ด' },
  { hex: '#8b5cf6', nameTh: 'ม่วงลาเวนเดอร์' },
  { hex: '#1e293b', nameTh: 'ดำมินิมอล' },
];

export const WARDROBE_HAIR_COLORS = [
  { hex: '#1e293b', nameTh: 'ดำธรรมชาติ' },
  { hex: '#78350f', nameTh: 'น้ำตาลเข้ม' },
  { hex: '#b45309', nameTh: 'คาราเมล' },
  { hex: '#312e81', nameTh: 'น้ำเงินมิดไนท์' },
  { hex: '#be185d', nameTh: 'ชมพูพาสเทล' },
  { hex: '#cbd5e1', nameTh: 'เทาเงิน' },
];

export type RoomWallTheme = 'cream_warm' | 'sky_pastel' | 'mint_sage' | 'evening_slate';
export type RoomFloorTheme = 'oak_warm' | 'birch_light' | 'check_terrazzo';
export type RoomFurnitureType =
  | 'bed_cozy'
  | 'study_desk'
  | 'bookshelf'
  | 'sofa_lounge'
  | 'espresso_bar'
  | 'hydroponic_shelf'
  | 'gaming_rig'
  | 'potted_monstera';

export interface RoomFurnitureDef {
  type: RoomFurnitureType;
  nameTh: string;
  descTh: string;
  costCoins: number;
  comfortPoints: number;
  accentHex: string;
}

export const ROOM_FURNITURE_CATALOG: RoomFurnitureDef[] = [
  {
    type: 'bed_cozy',
    nameTh: 'เตียงนอนผ้าลินิน',
    descTh: 'เตียงไม้โอ๊คพร้อมหมอนอุ่นใจ',
    costCoins: 75,
    comfortPoints: 18,
    accentHex: '#f43f5e',
  },
  {
    type: 'study_desk',
    nameTh: 'โต๊ะอ่านหนังสือ & โน้ตบุ๊ก',
    descTh: 'มุมทำการบ้านและวิจัยทักษะ',
    costCoins: 85,
    comfortPoints: 16,
    accentHex: '#0ea5e9',
  },
  {
    type: 'bookshelf',
    nameTh: 'ชั้นหนังสือไม้สน',
    descTh: 'เก็บหนังสือเล่มโปรดหลากสี',
    costCoins: 65,
    comfortPoints: 14,
    accentHex: '#d97706',
  },
  {
    type: 'sofa_lounge',
    nameTh: 'โซฟาพักผ่อนสีครีม',
    descTh: 'รับแขกเวลาเพื่อนมาเยี่ยมบ้าน',
    costCoins: 105,
    comfortPoints: 20,
    accentHex: '#10b981',
  },
  {
    type: 'espresso_bar',
    nameTh: 'เคาน์เตอร์กาแฟจิ๋ว',
    descTh: 'ชงโกโก้ & กาแฟต้อนรับเพื่อนบ้าน',
    costCoins: 125,
    comfortPoints: 22,
    accentHex: '#92400e',
  },
  {
    type: 'hydroponic_shelf',
    nameTh: 'ชั้นปลูกผักมินิในห้อง',
    descTh: 'เพิ่มความสดชื่นและออกซิเจน',
    costCoins: 95,
    comfortPoints: 17,
    accentHex: '#22c55e',
  },
  {
    type: 'gaming_rig',
    nameTh: 'มุมคอมพิวเตอร์ 2 จอ',
    descTh: 'สายครีเอเตอร์และเกมเมอร์',
    costCoins: 155,
    comfortPoints: 25,
    accentHex: '#8b5cf6',
  },
  {
    type: 'potted_monstera',
    nameTh: 'ต้นมอนสเตอร่าในกระถาง',
    descTh: 'ต้นไม้แต่งมุมห้อง Cozy',
    costCoins: 45,
    comfortPoints: 10,
    accentHex: '#16a34a',
  },
];

export const ROOM_WALL_THEMES: Array<{ id: RoomWallTheme; nameTh: string; colorHex: string }> = [
  { id: 'cream_warm', nameTh: 'วอลเปเปอร์ครีมอุ่น', colorHex: '#fef3c7' },
  { id: 'sky_pastel', nameTh: 'ฟ้าพาสเทล', colorHex: '#dbeafe' },
  { id: 'mint_sage', nameTh: 'เขียวมินต์สบายตา', colorHex: '#d1fae5' },
  { id: 'evening_slate', nameTh: 'โทนเข้มอบอุ่น', colorHex: '#334155' },
];

export const ROOM_FLOOR_THEMES: Array<{ id: RoomFloorTheme; nameTh: string; colorHex: string }> = [
  { id: 'oak_warm', nameTh: 'ไม้โอ๊คอบอุ่น', colorHex: '#b45309' },
  { id: 'birch_light', nameTh: 'ไม้เบิร์ชสว่าง', colorHex: '#e7cba9' },
  { id: 'check_terrazzo', nameTh: 'กระเบื้องเทอร์ราซโซ', colorHex: '#cbd5e1' },
];

export interface RoomPlacedFurniture {
  id: string;
  type: RoomFurnitureType;
  gx: number;
  gz: number;
  rotY: number;
}

export interface DreamRoomDecorState {
  wallTheme: RoomWallTheme;
  floorTheme: RoomFloorTheme;
  placedFurniture: RoomPlacedFurniture[];
}

export interface DreamShopListing {
  id: string;
  sellerUserId: string;
  sellerNameTh: string;
  titleTh: string;
  categoryTh: 'ของตกแต่ง' | 'อาหาร & เครื่องดื่ม' | 'ผลผลิตฟาร์ม' | 'งานคราฟต์';
  priceCoins: number;
  createdAt: string;
}

export interface DreamTownState {
  version: 1;
  schoolId: string;
  userId: string;
  ownerNameTh: string;
  townNameTh: string;
  townMottoTh: string;
  wardrobe: AvatarWardrobeConfig;
  roomDecor: DreamRoomDecorState;
  likedNeighborIds: string[];
  helpedTodayIds: string[];
  helpedTodayDate: string;
  myShopItems: DreamShopListing[];
  updatedAt: string;
}

export interface DreamNeighborCard {
  id: string;
  nameTh: string;
  townNameTh: string;
  homeNameTh: string;
  careerNameTh: string;
  heartsCount: number;
  comfortScore: number;
  likedByMe: boolean;
  helpedToday: boolean;
  isRealClassmate: boolean;
  shopItems: DreamShopListing[];
  wardrobe: AvatarWardrobeConfig;
}

export const createDefaultWardrobe = (shirtHex = '#4f46e5'): AvatarWardrobeConfig => ({
  hairStyle: 'short',
  hairColor: '#1e293b',
  outfitColor: shirtHex,
  hatId: 'none',
  backpackColor: '#f59e0b',
});

export const createStarterRoomDecor = (): DreamRoomDecorState => ({
  wallTheme: 'cream_warm',
  floorTheme: 'oak_warm',
  placedFurniture: [
    { id: 'starter-bed', type: 'bed_cozy', gx: 1, gz: 1, rotY: 0 },
    { id: 'starter-desk', type: 'study_desk', gx: 4, gz: 1, rotY: 0 },
    { id: 'starter-plant', type: 'potted_monstera', gx: 1, gz: 4, rotY: 0 },
  ],
});

export const createDefaultDreamTownState = (
  schoolId: string,
  userId: string,
  ownerNameTh = 'นักเรียน'
): DreamTownState => ({
  version: 1,
  schoolId,
  userId,
  ownerNameTh,
  townNameTh: `Dream Town ของ${ownerNameTh.split(' ')[0] || ownerNameTh}`,
  townMottoTh: 'สร้างเมืองในฝัน เรียนรู้และเติบโตไปด้วยกัน',
  wardrobe: createDefaultWardrobe(),
  roomDecor: createStarterRoomDecor(),
  likedNeighborIds: [],
  helpedTodayIds: [],
  helpedTodayDate: getTodayBangkokDate(),
  myShopItems: [],
  updatedAt: new Date().toISOString(),
});

export const normalizeDreamTownState = (
  raw: Partial<DreamTownState> | null | undefined,
  schoolId: string,
  userId: string,
  ownerNameTh: string
): DreamTownState => {
  const base = createDefaultDreamTownState(schoolId, userId, ownerNameTh);
  if (!raw || typeof raw !== 'object') return base;
  const today = getTodayBangkokDate();
  const sameDay = raw.helpedTodayDate === today;

  return {
    ...base,
    ...raw,
    schoolId,
    userId,
    ownerNameTh: raw.ownerNameTh || ownerNameTh,
    townNameTh: raw.townNameTh || base.townNameTh,
    townMottoTh: raw.townMottoTh || base.townMottoTh,
    wardrobe: {
      ...base.wardrobe,
      ...(raw.wardrobe || {}),
    },
    roomDecor: {
      wallTheme: raw.roomDecor?.wallTheme || base.roomDecor.wallTheme,
      floorTheme: raw.roomDecor?.floorTheme || base.roomDecor.floorTheme,
      placedFurniture: Array.isArray(raw.roomDecor?.placedFurniture)
        ? raw.roomDecor.placedFurniture
        : base.roomDecor.placedFurniture,
    },
    likedNeighborIds: Array.isArray(raw.likedNeighborIds) ? raw.likedNeighborIds : [],
    helpedTodayIds: sameDay && Array.isArray(raw.helpedTodayIds) ? raw.helpedTodayIds : [],
    helpedTodayDate: today,
    myShopItems: Array.isArray(raw.myShopItems) ? raw.myShopItems : [],
    updatedAt: raw.updatedAt || base.updatedAt,
  };
};

export const loadDreamTownState = (
  schoolId: string,
  userId: string,
  ownerNameTh = 'นักเรียน'
): DreamTownState => {
  const raw = loadDreamTownFromStore<Partial<DreamTownState>>(schoolId, userId);
  return normalizeDreamTownState(raw, schoolId, userId, ownerNameTh);
};

export const saveDreamTownState = (
  schoolId: string,
  userId: string,
  state: DreamTownState,
  studentId?: string
): void => {
  saveDreamTownToStore(schoolId, userId, state, studentId);
};

export const calculateDreamRoomComfort = (decor: DreamRoomDecorState): number => {
  const uniqueTypes = new Set<RoomFurnitureType>();
  let total = 15; // base cozy wall/floor bonus
  for (const item of decor.placedFurniture) {
    const def = ROOM_FURNITURE_CATALOG.find((f) => f.type === item.type);
    if (!def) continue;
    total += uniqueTypes.has(item.type) ? Math.round(def.comfortPoints * 0.4) : def.comfortPoints;
    uniqueTypes.add(item.type);
  }
  return Math.min(200, total);
};

export const placeRoomFurniture = (
  state: DreamTownState,
  type: RoomFurnitureType,
  gx: number,
  gz: number,
  rotY = 0
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  if (gx < 0 || gx >= DREAM_ROOM_GRID_SIZE || gz < 0 || gz >= DREAM_ROOM_GRID_SIZE) {
    return { ok: false, state, errorTh: 'ตำแหน่งอยู่นอกขอบเขตห้อง (6×6)' };
  }
  const occupied = state.roomDecor.placedFurniture.some((f) => f.gx === gx && f.gz === gz);
  if (occupied) {
    return { ok: false, state, errorTh: 'ช่องนี้มีเฟอร์นิเจอร์วางอยู่แล้ว' };
  }
  const nextItem: RoomPlacedFurniture = {
    id: `furn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    type,
    gx,
    gz,
    rotY,
  };
  return {
    ok: true,
    state: {
      ...state,
      roomDecor: {
        ...state.roomDecor,
        placedFurniture: [...state.roomDecor.placedFurniture, nextItem].slice(-24),
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const rotateRoomFurniture = (state: DreamTownState, id: string): DreamTownState => ({
  ...state,
  roomDecor: {
    ...state.roomDecor,
    placedFurniture: state.roomDecor.placedFurniture.map((f) =>
      f.id === id ? { ...f, rotY: Number(((f.rotY + Math.PI / 2) % (Math.PI * 2)).toFixed(2)) } : f
    ),
  },
  updatedAt: new Date().toISOString(),
});

export const removeRoomFurniture = (state: DreamTownState, id: string): DreamTownState => ({
  ...state,
  roomDecor: {
    ...state.roomDecor,
    placedFurniture: state.roomDecor.placedFurniture.filter((f) => f.id !== id),
  },
  updatedAt: new Date().toISOString(),
});

export const updateRoomThemes = (
  state: DreamTownState,
  patch: Partial<Pick<DreamRoomDecorState, 'wallTheme' | 'floorTheme'>>
): DreamTownState => ({
  ...state,
  roomDecor: {
    ...state.roomDecor,
    ...patch,
  },
  updatedAt: new Date().toISOString(),
});

export const updateDreamWardrobe = (
  state: DreamTownState,
  patch: Partial<AvatarWardrobeConfig>
): DreamTownState => ({
  ...state,
  wardrobe: {
    ...state.wardrobe,
    ...patch,
  },
  updatedAt: new Date().toISOString(),
});

export const toggleLikeDreamNeighbor = (
  state: DreamTownState,
  neighborId: string
): { state: DreamTownState; liked: boolean } => {
  const exists = state.likedNeighborIds.includes(neighborId);
  const nextLikes = exists
    ? state.likedNeighborIds.filter((id) => id !== neighborId)
    : [...state.likedNeighborIds, neighborId];
  return {
    liked: !exists,
    state: {
      ...state,
      likedNeighborIds: nextLikes,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const markHelpedDreamNeighbor = (
  state: DreamTownState,
  neighborId: string
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  const today = getTodayBangkokDate();
  const baseIds = state.helpedTodayDate === today ? state.helpedTodayIds : [];
  if (baseIds.includes(neighborId)) {
    return { ok: false, state, errorTh: 'วันนี้คุณช่วยดูแลบ้านเพื่อนคนนี้แล้ว' };
  }
  return {
    ok: true,
    state: {
      ...state,
      helpedTodayDate: today,
      helpedTodayIds: [...baseIds, neighborId],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const addDreamShopListing = (
  state: DreamTownState,
  input: {
    titleTh: string;
    categoryTh: DreamShopListing['categoryTh'];
    priceCoins: number;
  }
): { ok: boolean; state: DreamTownState; errorTh?: string } => {
  const cleanTitle = input.titleTh.trim();
  if (!cleanTitle) {
    return { ok: false, state, errorTh: 'กรุณากรอกชื่อสินค้าที่ต้องการวางขาย' };
  }
  const price = Math.max(10, Math.min(2000, Math.round(input.priceCoins || 50)));
  const item: DreamShopListing = {
    id: `dshop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    sellerUserId: state.userId,
    sellerNameTh: state.ownerNameTh,
    titleTh: cleanTitle.slice(0, 48),
    categoryTh: input.categoryTh,
    priceCoins: price,
    createdAt: new Date().toISOString(),
  };
  return {
    ok: true,
    state: {
      ...state,
      myShopItems: [item, ...state.myShopItems].slice(0, 12),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const removeDreamShopListing = (state: DreamTownState, listingId: string): DreamTownState => ({
  ...state,
  myShopItems: state.myShopItems.filter((item) => item.id !== listingId),
  updatedAt: new Date().toISOString(),
});

export const listDreamNeighborCards = (params: {
  schoolId: string;
  currentUserId: string;
  currentState: DreamTownState;
  cityState: LifeCityState;
  students: Student[];
}): DreamNeighborCard[] => {
  const allDreamSnapshots = listDreamTownSnapshotsFromStore<Partial<DreamTownState>>(params.schoolId);
  const allCitySnapshots = listLifeCitySnapshotsFromStore<LifeCityState>(params.schoolId);
  const today = getTodayBangkokDate();
  const helpedTodaySet = new Set(
    params.currentState.helpedTodayDate === today ? params.currentState.helpedTodayIds : []
  );

  // Tally real likes across hydrated DreamTown snapshots
  const heartTally = new Map<string, number>();
  allDreamSnapshots.forEach((snap) => {
    (snap.likedNeighborIds || []).forEach((targetId) => {
      heartTally.set(targetId, (heartTally.get(targetId) || 0) + 1);
    });
  });

  const dreamByUser = new Map<string, DreamTownState>();
  allDreamSnapshots.forEach((snap) => {
    if (!snap.userId || snap.userId === params.currentUserId) return;
    dreamByUser.set(
      snap.userId,
      normalizeDreamTownState(snap, params.schoolId, snap.userId, snap.ownerNameTh || 'เพื่อนร่วมโรงเรียน')
    );
  });

  const cityByUser = new Map<string, LifeCityState>();
  allCitySnapshots.forEach((c) => {
    if (c.userId && c.userId !== params.currentUserId) {
      cityByUser.set(c.userId, c);
    }
  });

  const cards: DreamNeighborCard[] = [];
  const seenIds = new Set<string>();

  // 1. Real classmates who have Dream Town or LifeCity snapshots
  const classmateIds = new Set<string>([
    ...Array.from(dreamByUser.keys()),
    ...Array.from(cityByUser.keys()),
  ]);

  classmateIds.forEach((uid) => {
    seenIds.add(uid);
    const dSnap = dreamByUser.get(uid);
    const cSnap = cityByUser.get(uid);
    const stu = params.students.find((s) => s.id === uid || (cSnap?.studentId && s.id === cSnap.studentId));
    const nameTh =
      dSnap?.ownerNameTh ||
      cSnap?.ownerNameTh ||
      (stu ? `${stu.firstNameTh} ${stu.lastNameTh}` : `เพื่อนร่วมเรียน ${uid.slice(-4)}`);
    const homeDef = HOME_TIERS.find((h) => h.id === (cSnap?.homeId || 'dorm')) || HOME_TIERS[0];

    cards.push({
      id: uid,
      nameTh,
      townNameTh: dSnap?.townNameTh || `Dream Town ของ${nameTh.split(' ')[0]}`,
      homeNameTh: homeDef.nameTh,
      careerNameTh: cSnap?.careerId ? cSnap.careerId.replace('_', ' ') : 'นักเรียนโรงเรียน',
      heartsCount: (heartTally.get(uid) || 0) + 3,
      comfortScore: dSnap ? calculateDreamRoomComfort(dSnap.roomDecor) : 45,
      likedByMe: params.currentState.likedNeighborIds.includes(uid),
      helpedToday: helpedTodaySet.has(uid),
      isRealClassmate: true,
      shopItems: dSnap?.myShopItems || [],
      wardrobe: dSnap?.wardrobe || createDefaultWardrobe('#0ea5e9'),
    });
  });

  // 2. Cozy Town Citizens (NPC neighbors always available to visit & help)
  (params.cityState.citizens || []).forEach((c, idx) => {
    if (seenIds.has(c.id)) return;
    const npcHome = HOME_TIERS[(idx + 1) % HOME_TIERS.length];
    const sampleShop: DreamShopListing[] = [
      {
        id: `npc-shop-${c.id}`,
        sellerUserId: c.id,
        sellerNameTh: c.nameTh,
        titleTh: `${c.specialtyCrop} คัดพิเศษ`,
        categoryTh: 'ผลผลิตฟาร์ม',
        priceCoins: 35 + idx * 10,
        createdAt: today,
      },
    ];
    cards.push({
      id: c.id,
      nameTh: c.nameTh,
      townNameTh: `บ้านสวนของ${c.nameTh}`,
      homeNameTh: npcHome.nameTh,
      careerNameTh: c.roleTh,
      heartsCount: (heartTally.get(c.id) || 0) + 6 + idx * 2,
      comfortScore: 55 + c.gardenLevel * 12,
      likedByMe: params.currentState.likedNeighborIds.includes(c.id),
      helpedToday: helpedTodaySet.has(c.id),
      isRealClassmate: false,
      shopItems: sampleShop,
      wardrobe: {
        hairStyle: idx % 2 === 0 ? 'bob' : 'ponytail',
        hairColor: c.hairColor || '#1e293b',
        outfitColor: c.avatarColor || '#10b981',
        hatId: idx % 3 === 0 ? 'beret' : 'none',
        backpackColor: '#0ea5e9',
      },
    });
  });

  return cards;
};
