import type {
  Assignment,
  AttendanceRecord,
  AuthUser,
  BehaviorRecord,
  HomeworkSubmission,
  PeriodAttendanceRecord,
  Student,
} from '../types';

export type CropId =
  | 'corn'
  | 'carrot'
  | 'tomato'
  | 'butterfly_pea'
  | 'pandan'
  | 'morning_glory'
  | 'chili'
  | 'holy_basil'
  | 'strawberry'
  | 'sunflower'
  | 'jasmine_rice'
  | 'coconut'
  | 'mango'
  | 'banana'
  | 'watermelon'
  | 'pineapple'
  | 'pumpkin'
  | 'golden_melon';

export type ProductId =
  | 'egg'
  | 'milk'
  | 'wool'
  | 'tilapia_fish'
  | 'giant_prawn'
  | 'coconut_milk'
  | 'herbal_tea_base'
  | 'bread'
  | 'berry_smoothie'
  | 'watermelon_smoothie'
  | 'butterfly_pea_latte'
  | 'pandan_coconut_latte'
  | 'pandan_cake'
  | 'mango_sticky_rice'
  | 'banana_coconut_sweet'
  | 'basil_stir_fry'
  | 'grilled_fish'
  | 'tom_yum_kung'
  | 'woven_scarf'
  | 'herbal_balm'
  | 'gift_hamper'
  | 'berry_cake'
  | 'pumpkin_pie';

export type BuildingId =
  | 'chicken_coop'
  | 'town_fountain'
  | 'farm_cottage'
  | 'dairy_barn'
  | 'sheep_pen'
  | 'school_greenhouse'
  | 'windmill_bakery'
  | 'juice_stand'
  | 'garden_cafe'
  | 'thai_kitchen'
  | 'herbal_pavilion'
  | 'lotus_fish_pond'
  | 'fishery_pier'
  | 'craft_studio'
  | 'digital_hub'
  | 'wooden_fence'
  | 'cobble_path';

export type CareerPathId =
  | 'agri_farmer'
  | 'fishery_master'
  | 'chef_barista'
  | 'artisan_maker'
  | 'digital_merchant'
  | 'herbal_wellness';

export type FarmTool =
  | 'inspect'
  | 'till'
  | 'plant'
  | 'water'
  | 'daily_fertilize'
  | 'fertilize'
  | 'harvest'
  | 'clear_weed'
  | 'build'
  | 'unlock';

export interface CropDefinition {
  id: CropId;
  nameTh: string;
  nameEn: string;
  watersNeeded: number;
  seedCost: number;
  sellPrice: number;
  xpReward: number;
  unlockTownLevel: number;
  minHomeworkCount?: number;
  accentColor: string;
  descTh: string;
  descEn: string;
}

export interface ProductDefinition {
  id: ProductId;
  nameTh: string;
  nameEn: string;
  sourceBuildingId: BuildingId;
  ingredients: Array<{ kind: 'crop' | 'product'; id: CropId | ProductId; qty: number }>;
  craftTimeSec: number;
  sellPrice: number;
  xpReward: number;
  accentColor: string;
  descTh: string;
}

export interface ProductionQueueJob {
  id: string;
  buildingId: BuildingId;
  productId: ProductId;
  startedAtMs: number;
  readyAtMs: number;
}

export interface BuildingDefinition {
  id: BuildingId;
  nameTh: string;
  nameEn: string;
  category: 'production' | 'landmark' | 'decor';
  coinCost: number;
  starCost: number;
  unlockTownLevel: number;
  dailyCoins: number;
  dailyFertilizer?: number;
  cropSellBonusPct?: number;
  prosperityPoints: number;
  maxLevel: number;
  descTh: string;
  descEn: string;
}

export interface FarmTile {
  index: number;
  row: number;
  col: number;
  unlocked: boolean;
  tilled?: boolean;
  kind: 'empty' | 'crop' | 'building' | 'weed';
  cropId?: CropId;
  growthProgress?: number; // 0..watersNeeded
  wateredToday?: boolean;
  fertilized?: boolean;
  growthSpeedMultiplier?: number;
  buildingId?: BuildingId;
  buildingLevel?: number;
  lastCollectedDate?: string;
  weedSourceId?: string;
  weedVariant?: 'weed' | 'pest';
  weedReasonTh?: string;
}

export interface MarketOrder {
  id: string;
  titleTh: string;
  titleEn: string;
  cropId: CropId;
  quantity: number;
  productId?: ProductId;
  productQty?: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
}

export interface VisitorRequest {
  id: string;
  npcId: 'uncle_somchai' | 'aunt_malee' | 'namsai' | 'teacher_dao';
  nameTh: string;
  roleTh: string;
  dialogueTh: string;
  itemKind: 'crop' | 'product';
  itemId: CropId | ProductId;
  quantity: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems?: number;
  dailyQuotaLimit?: number;
}

export interface RoadsideListing {
  id: string;
  itemKind: 'crop' | 'product';
  itemId: CropId | ProductId;
  quantity: number;
  priceCoins: number;
  sold: boolean;
  buyerName?: string;
}

export interface GoldenFertilizerStatus {
  speedMultiplier: number;
  unlockedByStreakDays: number;
  grantedAt: string;
  reasonTh: string;
}

export type FarmCharacterStyleId =
  | 'boy_farmer'
  | 'girl_farmer'
  | 'gardener_girl'
  | 'scholar_farmer';

export interface FarmOwnerCharacter {
  styleId: FarmCharacterStyleId;
  hatColor: string;
  outfitColor: string;
  hairColor: string;
}

export interface FarmCharacterPreset {
  id: FarmCharacterStyleId;
  nameTh: string;
  nameEn: string;
  descTh: string;
  defaultCharacter: FarmOwnerCharacter;
}

export const FARM_CHARACTER_PRESETS: FarmCharacterPreset[] = [
  {
    id: 'boy_farmer',
    nameTh: 'หนุ่มชาวนาเอี๊ยมยีนส์',
    nameEn: 'Denim Farm Boy',
    descTh: 'หมวกฟางสานขอบแดงกับเอี๊ยมยีนส์คู่ใจสไตล์ Hay Day',
    defaultCharacter: {
      styleId: 'boy_farmer',
      hatColor: '#facc15',
      outfitColor: '#2563eb',
      hairColor: '#78350f',
    },
  },
  {
    id: 'girl_farmer',
    nameTh: 'สาวน้อยบ้านไร่',
    nameEn: 'Country Farm Girl',
    descTh: 'หมวกฟางโบว์ชมพูและชุดเอี๊ยมกระโปรงแสนสดใส',
    defaultCharacter: {
      styleId: 'girl_farmer',
      hatColor: '#fde047',
      outfitColor: '#e11d48',
      hairColor: '#451a03',
    },
  },
  {
    id: 'gardener_girl',
    nameTh: 'นักพฤกษศาสตร์ฟาร์ม',
    nameEn: 'Botanical Gardener',
    descTh: 'หมวกกันแดดติดดอกไม้และชุดนักจัดสวนรักษ์โลก',
    defaultCharacter: {
      styleId: 'gardener_girl',
      hatColor: '#86efac',
      outfitColor: '#059669',
      hairColor: '#92400e',
    },
  },
  {
    id: 'scholar_farmer',
    nameTh: 'ยุวเกษตรดีเด่น',
    nameEn: 'Honor Student Farmer',
    descTh: 'หมวกแก๊ปฟาร์มและชุดยุวเกษตรประจำโรงเรียน',
    defaultCharacter: {
      styleId: 'scholar_farmer',
      hatColor: '#38bdf8',
      outfitColor: '#1d4ed8',
      hairColor: '#1e293b',
    },
  },
];

export const DEFAULT_FARM_OWNER_CHARACTER: FarmOwnerCharacter =
  FARM_CHARACTER_PRESETS[0].defaultCharacter;

export interface SchoolFarmState {
  version: 1;
  gridSize: 6 | 8;
  userId: string;
  schoolId: string;
  studentId?: string;
  ownerName: string;
  ownerRoom?: string;
  ownerCharacter: FarmOwnerCharacter;
  farmName: string;
  coins: number;
  water: number;
  dailyFertilizer: number;
  fertilizer: number;
  goldenFertilizerStatus?: GoldenFertilizerStatus;
  goldenStreakBonusDates: string[];
  townStars: number;
  farmXp: number;
  seeds: Record<CropId, number>;
  barn: Record<CropId, number>;
  goods: Record<ProductId, number>;
  productionQueue: ProductionQueueJob[];
  tiles: FarmTile[];
  marketOrders: MarketOrder[];
  visitorQueue: VisitorRequest[];
  visitorDailyQuotas: {
    date: string;
    servedByNpc: Record<string, number>;
  };
  roadsideShop: RoadsideListing[];
  claimedMarketplaceRewards: Array<{
    rewardId: string;
    titleTh: string;
    costCoins: number;
    redeemedAt: string;
  }>;
  unlockedBlueprints: BuildingId[];
  claimedAttendanceDates: string[];
  claimedHomeworkIds: string[];
  claimedHomeworkMasteryCount: number;
  claimedMeritIds: string[];
  resolvedDemeritIds: string[];
  lastQuizBoostDate: string;
  quizBoostCountToday: number;
  helpedNeighborDates: Record<string, string>; // neighborUserId -> YYYY-MM-DD
  helpReceivedDates: string[];
  totalHarvested: number;
  totalOrdersCompleted: number;
  soundMuted: boolean;
  musicMuted: boolean;
  lastSpinWheelDate?: string;
  claimedAchievements?: string[];
  claimedBeginnerPack?: boolean;
  activeCareerId?: CareerPathId;
  capitalTokens?: number;
  claimedCareerGrants?: CareerPathId[];
  claimedAiCareerFarmBonusDate?: string;
  lifeSubjectMastery?: Partial<Record<string, { solved: number; streak: number; lastDate: string }>>;
  updatedAt: string;
}

export interface DisciplineChestSummary {
  todayDate: string;
  matchedStudentId?: string;
  attendanceStatusToday: 'present' | 'late' | 'absent' | 'none';
  attendanceStreakDays: number;
  goldenStreakUnlocked: boolean;
  submittedHomeworkCount: number;
  pendingHomeworkCount: number;
  pendingHomeworkTitles: string[];
  homeworkBonusLocked: boolean;
  totalMeritPoints: number;
  unresolvedDemeritIds: string[];
  unresolvedDemerits: Array<{ id: string; reasonTh: string }>;
  claimableWater: number;
  claimableDailyFertilizer: number;
  claimableFertilizer: number;
  claimableSeeds: Partial<Record<CropId, number>>;
  claimableBlueprints: BuildingId[];
  claimableStars: number;
  claimableCoins: number;
  newAttendanceDateToClaim: string | null;
  newHomeworkIdsToClaim: string[];
  newMeritIdsToClaim: string[];
  canClaimHomeworkMasteryPack: boolean;
  hasAnythingToClaim: boolean;
}

export const FARM_GRID_SIZE = 6;
export const EXPANDED_FARM_GRID_SIZE = 8;

export const CROP_CATALOG: CropDefinition[] = [
  {
    id: 'corn',
    nameTh: 'ข้าวโพดหวาน',
    nameEn: 'Sweet Corn',
    watersNeeded: 2,
    seedCost: 10,
    sellPrice: 28,
    xpReward: 12,
    unlockTownLevel: 1,
    accentColor: '#eab308',
    descTh: 'โตไว ใช้เลี้ยงไก่และส่งตลาด (2 ครั้งรดน้ำ)',
    descEn: 'Fast-growing staple crop (2 waters)',
  },
  {
    id: 'carrot',
    nameTh: 'แครอทกรอบ',
    nameEn: 'Crisp Carrot',
    watersNeeded: 2,
    seedCost: 13,
    sellPrice: 36,
    xpReward: 14,
    unlockTownLevel: 1,
    accentColor: '#fb923c',
    descTh: 'ปลูกง่าย ใช้เลี้ยงวัวนมและแปรรูป (2 ครั้งรดน้ำ)',
    descEn: 'Crunchy starter root crop (2 waters)',
  },
  {
    id: 'tomato',
    nameTh: 'มะเขือเทศเชอร์รี',
    nameEn: 'Cherry Tomato',
    watersNeeded: 2,
    seedCost: 16,
    sellPrice: 44,
    xpReward: 16,
    unlockTownLevel: 1,
    accentColor: '#ef4444',
    descTh: 'ผลดก สีสด ขายดีในตลาดสวน',
    descEn: 'Juicy red crop favored by school orders',
  },
  {
    id: 'butterfly_pea',
    nameTh: 'ดอกอัญชัน',
    nameEn: 'Butterfly Pea',
    watersNeeded: 2,
    seedCost: 18,
    sellPrice: 48,
    xpReward: 18,
    unlockTownLevel: 1,
    accentColor: '#6366f1',
    descTh: 'สมุนไพรสีครามธรรมชาติ ชงเครื่องดื่มคาเฟ่ในสวน',
    descEn: 'Vibrant herbal flower for garden cafe teas',
  },
  {
    id: 'pandan',
    nameTh: 'ใบเตยหอม',
    nameEn: 'Fragrant Pandan',
    watersNeeded: 2,
    seedCost: 20,
    sellPrice: 54,
    xpReward: 20,
    unlockTownLevel: 1,
    accentColor: '#16a34a',
    descTh: 'ใบเขียวกลิ่นหอมไทยแท้ ทำชาและเค้กใบเตย',
    descEn: 'Aromatic Thai pandan leaf for cafe drinks & cakes',
  },
  {
    id: 'morning_glory',
    nameTh: 'ผักบุ้งจีน',
    nameEn: 'Water Spinach',
    watersNeeded: 2,
    seedCost: 8,
    sellPrice: 24,
    xpReward: 12,
    unlockTownLevel: 1,
    accentColor: '#22c55e',
    descTh: 'ผักสวนครัวโตไว เก็บง่ายและใช้เลี้ยงปลาในบ่อประมง',
    descEn: 'Fast-growing greens for kitchen & pond fish feed',
  },
  {
    id: 'chili',
    nameTh: 'พริกขี้หนูสวน',
    nameEn: 'Thai Bird Chili',
    watersNeeded: 2,
    seedCost: 14,
    sellPrice: 40,
    xpReward: 16,
    unlockTownLevel: 1,
    accentColor: '#dc2626',
    descTh: 'เครื่องเทศครัวไทย ปรุงผัดกะเพรา ปลาย่าง และต้มยำกุ้ง',
    descEn: 'Spicy herb essential for Thai dishes & seafood',
  },
  {
    id: 'holy_basil',
    nameTh: 'ใบกะเพราหอม',
    nameEn: 'Holy Basil',
    watersNeeded: 2,
    seedCost: 15,
    sellPrice: 42,
    xpReward: 17,
    unlockTownLevel: 1,
    accentColor: '#15803d',
    descTh: 'สมุนไพรกลิ่นฉุนหอม ทำผัดกะเพราไข่ดาวและปลาย่างสมุนไพร',
    descEn: 'Fragrant Thai holy basil for signature stir-fries',
  },
  {
    id: 'strawberry',
    nameTh: 'สตรอว์เบอร์รีสวนเรียน',
    nameEn: 'Campus Strawberry',
    watersNeeded: 3,
    seedCost: 26,
    sellPrice: 74,
    xpReward: 24,
    unlockTownLevel: 1,
    minHomeworkCount: 1,
    accentColor: '#f43f5e',
    descTh: 'ปลดล็อกเมื่อส่งการบ้านอย่างน้อย 1 งาน',
    descEn: 'Unlocked by submitting at least 1 homework',
  },
  {
    id: 'sunflower',
    nameTh: 'ดอกทานตะวัน',
    nameEn: 'Bright Sunflower',
    watersNeeded: 3,
    seedCost: 30,
    sellPrice: 86,
    xpReward: 28,
    unlockTownLevel: 2,
    accentColor: '#facc15',
    descTh: 'บานสะพรั่งดึงดูดผึ้ง เพิ่มความสดใสให้สวน',
    descEn: 'Radiant bloom unlocked at Town Lv.2',
  },
  {
    id: 'jasmine_rice',
    nameTh: 'ข้าวหอมมะลิ',
    nameEn: 'Jasmine Rice',
    watersNeeded: 3,
    seedCost: 32,
    sellPrice: 92,
    xpReward: 30,
    unlockTownLevel: 1,
    accentColor: '#84cc16',
    descTh: 'ข้าวไทยหอมนุ่ม ทำข้าวเหนียวมะม่วงและขนมอบ',
    descEn: 'Golden grain for mango sticky rice & bread',
  },
  {
    id: 'coconut',
    nameTh: 'มะพร้าวน้ำหอม',
    nameEn: 'Aromatic Coconut',
    watersNeeded: 3,
    seedCost: 34,
    sellPrice: 98,
    xpReward: 32,
    unlockTownLevel: 1,
    accentColor: '#65a30d',
    descTh: 'คั้นกะทิสดและชงลาเต้มะพร้าวใบเตย',
    descEn: 'Sweet young coconut for coconut milk & cafe lattes',
  },
  {
    id: 'mango',
    nameTh: 'มะม่วงน้ำดอกไม้',
    nameEn: 'Honey Mango',
    watersNeeded: 3,
    seedCost: 38,
    sellPrice: 112,
    xpReward: 36,
    unlockTownLevel: 1,
    accentColor: '#f59e0b',
    descTh: 'ผลสุกหอมหวาน จับคู่ข้าวหอมมะลิเป็นข้าวเหนียวมะม่วง',
    descEn: 'Ripe golden mango for classic Thai mango sticky rice',
  },
  {
    id: 'banana',
    nameTh: 'กล้วยหอมทอง',
    nameEn: 'Golden Banana',
    watersNeeded: 3,
    seedCost: 28,
    sellPrice: 84,
    xpReward: 28,
    unlockTownLevel: 1,
    accentColor: '#fde047',
    descTh: 'ผลไม้พลังงานสูง ทำกล้วยบวชชีกะทิสดแสนอร่อย',
    descEn: 'Sweet energy fruit for Thai coconut banana dessert',
  },
  {
    id: 'watermelon',
    nameTh: 'แตงโมหวานฉ่ำ',
    nameEn: 'Juicy Watermelon',
    watersNeeded: 3,
    seedCost: 36,
    sellPrice: 108,
    xpReward: 34,
    unlockTownLevel: 2,
    accentColor: '#16a34a',
    descTh: 'ผลไม้หน้าร้อนเนื้อแดงฉ่ำ ทำแตงโมปั่นเย็นสดชื่น',
    descEn: 'Refreshing summer melon for juice stands (Lv.2)',
  },
  {
    id: 'pineapple',
    nameTh: 'สับปะรดสีทอง',
    nameEn: 'Golden Pineapple',
    watersNeeded: 3,
    seedCost: 42,
    sellPrice: 126,
    xpReward: 38,
    unlockTownLevel: 2,
    accentColor: '#eab308',
    descTh: 'รสเปรี้ยวอมหวาน วิตามินซีสูง คั้นน้ำผลไม้ขายดีมาก',
    descEn: 'Tangy golden fruit unlocked at Lv.2',
  },
  {
    id: 'pumpkin',
    nameTh: 'ฟักทองยักษ์',
    nameEn: 'Giant Pumpkin',
    watersNeeded: 4,
    seedCost: 48,
    sellPrice: 138,
    xpReward: 42,
    unlockTownLevel: 3,
    accentColor: '#f97316',
    descTh: 'ผลใหญ่ราคาสูง ใช้ทำพายฟักทอง',
    descEn: 'High-value harvest unlocked at Town Lv.3',
  },
  {
    id: 'golden_melon',
    nameTh: 'เมล่อนทองคำ',
    nameEn: 'Golden Melon',
    watersNeeded: 4,
    seedCost: 75,
    sellPrice: 215,
    xpReward: 65,
    unlockTownLevel: 4,
    minHomeworkCount: 3,
    accentColor: '#f59e0b',
    descTh: 'ผลไม้ระดับพรีเมียมสำหรับนักเรียนวินัยเยี่ยม',
    descEn: 'Premium fruit unlocked at Town Lv.4 & 3 homework',
  },
];

export const PRODUCT_CATALOG: ProductDefinition[] = [
  {
    id: 'egg',
    nameTh: 'ไข่ไก่สดอารมณ์ดี',
    nameEn: 'Fresh Farm Egg',
    sourceBuildingId: 'chicken_coop',
    ingredients: [{ kind: 'crop', id: 'corn', qty: 1 }],
    craftTimeSec: 8,
    sellPrice: 52,
    xpReward: 18,
    accentColor: '#fef3c7',
    descTh: 'ป้อนข้าวโพด 1 ฝักให้แม่ไก่ เพื่อเก็บไข่สด',
  },
  {
    id: 'milk',
    nameTh: 'นมสดบ้านสวน',
    nameEn: 'Fresh Dairy Milk',
    sourceBuildingId: 'dairy_barn',
    ingredients: [{ kind: 'crop', id: 'carrot', qty: 1 }],
    craftTimeSec: 10,
    sellPrice: 74,
    xpReward: 24,
    accentColor: '#e0f2fe',
    descTh: 'ป้อนแครอท 1 หัวให้วัวนม เพื่อรีดนมสด',
  },
  {
    id: 'wool',
    nameTh: 'ขนแกะนุ่ม',
    nameEn: 'Fluffy Wool',
    sourceBuildingId: 'sheep_pen',
    ingredients: [{ kind: 'crop', id: 'corn', qty: 1 }],
    craftTimeSec: 12,
    sellPrice: 80,
    xpReward: 26,
    accentColor: '#f1f5f9',
    descTh: 'เลี้ยงแกะด้วยข้าวโพด 1 ฝัก เพื่อตัดขนแกะ',
  },
  {
    id: 'tilapia_fish',
    nameTh: 'ปลานิลสดจากบ่อ',
    nameEn: 'Fresh Pond Tilapia',
    sourceBuildingId: 'lotus_fish_pond',
    ingredients: [
      { kind: 'crop', id: 'morning_glory', qty: 1 },
      { kind: 'crop', id: 'corn', qty: 1 },
    ],
    craftTimeSec: 9,
    sellPrice: 118,
    xpReward: 34,
    accentColor: '#38bdf8',
    descTh: 'เลี้ยงปลานิลด้วยผักบุ้ง + ข้าวโพด จับปลาสดเข้าครัวหรือขายประมง',
  },
  {
    id: 'giant_prawn',
    nameTh: 'กุ้งแม่น้ำก้ามกราม',
    nameEn: 'Giant River Prawn',
    sourceBuildingId: 'fishery_pier',
    ingredients: [
      { kind: 'crop', id: 'jasmine_rice', qty: 1 },
      { kind: 'crop', id: 'corn', qty: 1 },
    ],
    craftTimeSec: 11,
    sellPrice: 178,
    xpReward: 48,
    accentColor: '#f97316',
    descTh: 'เพาะเลี้ยงกุ้งก้ามกรามเนื้อแน่นที่ท่าเรือประมง',
  },
  {
    id: 'herbal_tea_base',
    nameTh: 'หัวเชื้อชาอัญชันใบเตย',
    nameEn: 'Butterfly Pea & Pandan Brew',
    sourceBuildingId: 'herbal_pavilion',
    ingredients: [
      { kind: 'crop', id: 'butterfly_pea', qty: 1 },
      { kind: 'crop', id: 'pandan', qty: 1 },
    ],
    craftTimeSec: 12,
    sellPrice: 145,
    xpReward: 40,
    accentColor: '#6366f1',
    descTh: 'ต้มสกัดดอกอัญชัน + ใบเตยหอม เป็นเบสเครื่องดื่มคาเฟ่',
  },
  {
    id: 'herbal_balm',
    nameTh: 'บาล์มสมุนไพรสปาไทย',
    nameEn: 'Thai Herbal Wellness Balm',
    sourceBuildingId: 'herbal_pavilion',
    ingredients: [
      { kind: 'crop', id: 'butterfly_pea', qty: 1 },
      { kind: 'crop', id: 'pandan', qty: 1 },
      { kind: 'crop', id: 'coconut', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 265,
    xpReward: 70,
    accentColor: '#14b8a6',
    descTh: 'สกัดน้ำมันมะพร้าวผสมอัญชัน-ใบเตย เป็นผลิตภัณฑ์สปาธรรมชาติ',
  },
  {
    id: 'coconut_milk',
    nameTh: 'กะทิสดคั้นมือ',
    nameEn: 'Fresh Coconut Cream',
    sourceBuildingId: 'thai_kitchen',
    ingredients: [{ kind: 'crop', id: 'coconut', qty: 1 }],
    craftTimeSec: 10,
    sellPrice: 132,
    xpReward: 34,
    accentColor: '#f8fafc',
    descTh: 'คั้นมะพร้าวน้ำหอมสด 1 ลูก ได้กะทิหอมมันสำหรับขนมและกาแฟ',
  },
  {
    id: 'bread',
    nameTh: 'ขนมปังโฮมเมด',
    nameEn: 'Artisan Bread',
    sourceBuildingId: 'windmill_bakery',
    ingredients: [
      { kind: 'crop', id: 'corn', qty: 1 },
      { kind: 'product', id: 'egg', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 125,
    xpReward: 38,
    accentColor: '#f59e0b',
    descTh: 'อบจากข้าวโพด + ไข่ไก่สด ขายได้ราคาดีมาก',
  },
  {
    id: 'berry_smoothie',
    nameTh: 'สมูทตี้สตรอว์เบอร์รี',
    nameEn: 'Berry Smoothie',
    sourceBuildingId: 'juice_stand',
    ingredients: [
      { kind: 'crop', id: 'strawberry', qty: 1 },
      { kind: 'crop', id: 'tomato', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 165,
    xpReward: 46,
    accentColor: '#fb7185',
    descTh: 'ปั่นสตรอว์เบอร์รี + มะเขือเทศ สดชื่นสุดๆ',
  },
  {
    id: 'watermelon_smoothie',
    nameTh: 'แตงโมสับปะรดปั่น',
    nameEn: 'Watermelon Pineapple Cooler',
    sourceBuildingId: 'juice_stand',
    ingredients: [
      { kind: 'crop', id: 'watermelon', qty: 1 },
      { kind: 'crop', id: 'pineapple', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 295,
    xpReward: 78,
    accentColor: '#f43f5e',
    descTh: 'น้ำผลไม้คลายร้อนผสมแตงโมหวานฉ่ำและสับปะรดสีทอง',
  },
  {
    id: 'butterfly_pea_latte',
    nameTh: 'อัญชันลาเต้คาเฟ่ในสวน',
    nameEn: 'Butterfly Pea Garden Latte',
    sourceBuildingId: 'garden_cafe',
    ingredients: [
      { kind: 'product', id: 'herbal_tea_base', qty: 1 },
      { kind: 'product', id: 'milk', qty: 1 },
    ],
    craftTimeSec: 16,
    sellPrice: 255,
    xpReward: 68,
    accentColor: '#818cf8',
    descTh: 'ซิกเนเจอร์คาเฟ่ในสวน! ชาอัญชันใบเตยราดนมสดเย็นชื่นใจ',
  },
  {
    id: 'pandan_coconut_latte',
    nameTh: 'มะพร้าวใบเตยเย็นซิกเนเจอร์',
    nameEn: 'Pandan Coconut Cooler',
    sourceBuildingId: 'garden_cafe',
    ingredients: [
      { kind: 'crop', id: 'pandan', qty: 1 },
      { kind: 'crop', id: 'coconut', qty: 1 },
      { kind: 'product', id: 'milk', qty: 1 },
    ],
    craftTimeSec: 18,
    sellPrice: 275,
    xpReward: 74,
    accentColor: '#10b981',
    descTh: 'ใบเตยหอม + มะพร้าวน้ำหอม + นมสด เมนูยอดฮิตประจำร้าน',
  },
  {
    id: 'pandan_cake',
    nameTh: 'เค้กใบเตยมะพร้าวอ่อน',
    nameEn: 'Pandan Coconut Cake',
    sourceBuildingId: 'garden_cafe',
    ingredients: [
      { kind: 'crop', id: 'pandan', qty: 1 },
      { kind: 'product', id: 'coconut_milk', qty: 1 },
      { kind: 'product', id: 'egg', qty: 1 },
    ],
    craftTimeSec: 18,
    sellPrice: 315,
    xpReward: 85,
    accentColor: '#4ade80',
    descTh: 'เนื้อเค้กนุ่มหอมใบเตย ราดครีมกะทิสดละมุนลิ้น',
  },
  {
    id: 'banana_coconut_sweet',
    nameTh: 'กล้วยบวชชีกะทิสด',
    nameEn: 'Banana in Coconut Cream',
    sourceBuildingId: 'thai_kitchen',
    ingredients: [
      { kind: 'crop', id: 'banana', qty: 1 },
      { kind: 'product', id: 'coconut_milk', qty: 1 },
    ],
    craftTimeSec: 12,
    sellPrice: 245,
    xpReward: 64,
    accentColor: '#facc15',
    descTh: 'ขนมไทยทำง่ายขายดี กล้วยหอมต้มกะทิสดหอมหวาน',
  },
  {
    id: 'basil_stir_fry',
    nameTh: 'ผัดกะเพราไข่ดาวทรงเครื่อง',
    nameEn: 'Thai Holy Basil & Fried Egg',
    sourceBuildingId: 'thai_kitchen',
    ingredients: [
      { kind: 'crop', id: 'holy_basil', qty: 1 },
      { kind: 'crop', id: 'chili', qty: 1 },
      { kind: 'product', id: 'egg', qty: 1 },
    ],
    craftTimeSec: 12,
    sellPrice: 215,
    xpReward: 58,
    accentColor: '#ef4444',
    descTh: 'เมนูอาชีพเชฟสุดฮิต ใบกะเพรา + พริกขี้หนู + ไข่ไก่สด',
  },
  {
    id: 'grilled_fish',
    nameTh: 'ปลาย่างสมุนไพรประมง',
    nameEn: 'Herb-Grilled Tilapia',
    sourceBuildingId: 'fishery_pier',
    ingredients: [
      { kind: 'product', id: 'tilapia_fish', qty: 1 },
      { kind: 'crop', id: 'holy_basil', qty: 1 },
      { kind: 'crop', id: 'chili', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 295,
    xpReward: 76,
    accentColor: '#0284c7',
    descTh: 'ปลานิลสดจากบ่อหมักใบกะเพราและพริกขี้หนู ย่างหอมกรุ่น',
  },
  {
    id: 'tom_yum_kung',
    nameTh: 'ต้มยำกุ้งน้ำข้น',
    nameEn: 'Royal Tom Yum Kung',
    sourceBuildingId: 'thai_kitchen',
    ingredients: [
      { kind: 'product', id: 'giant_prawn', qty: 1 },
      { kind: 'crop', id: 'chili', qty: 1 },
      { kind: 'product', id: 'coconut_milk', qty: 1 },
    ],
    craftTimeSec: 18,
    sellPrice: 430,
    xpReward: 112,
    accentColor: '#ea580c',
    descTh: 'เมนูประมงระดับซิกเนเจอร์ กุ้งแม่น้ำ + พริก + กะทิสด',
  },
  {
    id: 'mango_sticky_rice',
    nameTh: 'ข้าวเหนียวมะม่วงน้ำดอกไม้',
    nameEn: 'Mango Sticky Rice',
    sourceBuildingId: 'thai_kitchen',
    ingredients: [
      { kind: 'crop', id: 'jasmine_rice', qty: 1 },
      { kind: 'crop', id: 'mango', qty: 1 },
      { kind: 'product', id: 'coconut_milk', qty: 1 },
    ],
    craftTimeSec: 20,
    sellPrice: 355,
    xpReward: 95,
    accentColor: '#fbbf24',
    descTh: 'เมนูขนมไทยระดับพรีเมียม ข้าวหอมมูนกะทิสดคู่เนื้อมะม่วงสุก',
  },
  {
    id: 'woven_scarf',
    nameTh: 'ผ้าพันคอขนแกะทอมือ',
    nameEn: 'Handwoven Indigo Scarf',
    sourceBuildingId: 'craft_studio',
    ingredients: [
      { kind: 'product', id: 'wool', qty: 1 },
      { kind: 'crop', id: 'butterfly_pea', qty: 1 },
    ],
    craftTimeSec: 14,
    sellPrice: 235,
    xpReward: 62,
    accentColor: '#6366f1',
    descTh: 'งานฝีมือย้อมสีครามอัญชันจากขนแกะนุ่ม ขายได้ราคาสูง',
  },
  {
    id: 'gift_hamper',
    nameTh: 'กระเช้าของขวัญภูมิปัญญา',
    nameEn: 'Artisan Gift Hamper',
    sourceBuildingId: 'digital_hub',
    ingredients: [
      { kind: 'crop', id: 'jasmine_rice', qty: 1 },
      { kind: 'crop', id: 'mango', qty: 1 },
      { kind: 'product', id: 'herbal_tea_base', qty: 1 },
    ],
    craftTimeSec: 18,
    sellPrice: 445,
    xpReward: 115,
    accentColor: '#8b5cf6',
    descTh: 'จัดชุดกระเช้าของฝากพรีเมียมส่งขายออนไลน์ทั่วประเทศ',
  },
  {
    id: 'berry_cake',
    nameTh: 'เค้กสตรอว์เบอร์รี',
    nameEn: 'Strawberry Shortcake',
    sourceBuildingId: 'windmill_bakery',
    ingredients: [
      { kind: 'crop', id: 'strawberry', qty: 1 },
      { kind: 'product', id: 'milk', qty: 1 },
      { kind: 'product', id: 'egg', qty: 1 },
    ],
    craftTimeSec: 18,
    sellPrice: 260,
    xpReward: 75,
    accentColor: '#f43f5e',
    descTh: 'ขนมยอดฮิตงานโรงเรียน ราคาสูงสุดในเบเกอรี่',
  },
  {
    id: 'pumpkin_pie',
    nameTh: 'พายฟักทองอบเชย',
    nameEn: 'Golden Pumpkin Pie',
    sourceBuildingId: 'windmill_bakery',
    ingredients: [
      { kind: 'crop', id: 'pumpkin', qty: 1 },
      { kind: 'product', id: 'egg', qty: 1 },
    ],
    craftTimeSec: 20,
    sellPrice: 280,
    xpReward: 82,
    accentColor: '#ea580c',
    descTh: 'พายสูตรพิเศษจากฟักทองยักษ์ + ไข่สด',
  },
];

export const BUILDING_CATALOG: BuildingDefinition[] = [
  {
    id: 'farm_cottage',
    nameTh: 'เรือนไทยบ้านสวน',
    nameEn: 'Thai Garden Cottage',
    category: 'landmark',
    coinCost: 85,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 22,
    prosperityPoints: 35,
    maxLevel: 3,
    descTh: 'เรือนไม้สักกลางสวน รับ +22🪙/วัน',
    descEn: 'Cozy Thai garden home centerpiece (+22 coins daily)',
  },
  {
    id: 'garden_cafe',
    nameTh: 'คาเฟ่ในสวนธรรมชาติ',
    nameEn: 'Natural Garden Cafe',
    category: 'production',
    coinCost: 135,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 52,
    prosperityPoints: 75,
    maxLevel: 3,
    descTh: 'ศาลาไม้ไผ่ชงชาอัญชัน ลาเต้มะพร้าว และเค้กใบเตย (+52🪙/วัน)',
    descEn: 'Bamboo garden pavilion brewing botanical lattes & cakes (+52 coins daily)',
  },
  {
    id: 'herbal_pavilion',
    nameTh: 'ศาลาชาสมุนไพร',
    nameEn: 'Herbal Tea Pavilion',
    category: 'production',
    coinCost: 105,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 38,
    prosperityPoints: 58,
    maxLevel: 3,
    descTh: 'ต้มหัวเชื้อชาอัญชัน-ใบเตยป้อนเข้าคาเฟ่ (+38🪙/วัน)',
    descEn: 'Brews butterfly pea & pandan tea bases (+38 coins daily)',
  },
  {
    id: 'thai_kitchen',
    nameTh: 'ครัวขนมไทยบ้านสวน',
    nameEn: 'Thai Garden Kitchen',
    category: 'production',
    coinCost: 150,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 58,
    prosperityPoints: 78,
    maxLevel: 3,
    descTh: 'คั้นกะทิสด & ทำข้าวเหนียวมะม่วงน้ำดอกไม้ (+58🪙/วัน)',
    descEn: 'Presses fresh coconut cream & crafts mango sticky rice (+58 coins daily)',
  },
  {
    id: 'lotus_fish_pond',
    nameTh: 'บ่อปลาประมง & บัวหลวง',
    nameEn: 'Fishery & Lotus Pond',
    category: 'production',
    coinCost: 95,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 34,
    dailyFertilizer: 1,
    prosperityPoints: 48,
    maxLevel: 3,
    descTh: 'เกษตรผสมผสาน & ประมง เลี้ยงปลานิลคู่บัว +1 ปุ๋ยทองคำ และ +34🪙/วัน',
    descEn: 'Integrated lotus fish pond raising tilapia (+34 coins & +1 fertilizer daily)',
  },
  {
    id: 'fishery_pier',
    nameTh: 'ท่าเรือประมง & ฟาร์มกุ้ง',
    nameEn: 'Fishery & Prawn Pier',
    category: 'production',
    coinCost: 115,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 44,
    prosperityPoints: 62,
    maxLevel: 3,
    descTh: 'อาชีพประมง! เพาะเลี้ยงกุ้งแม่น้ำก้ามกราม & ย่างปลาสมุนไพร (+44🪙/วัน)',
    descEn: 'Fishery hub raising giant river prawns & grilled herb fish (+44 coins daily)',
  },
  {
    id: 'craft_studio',
    nameTh: 'สตูดิโอหัตถกรรม & ผ้าทอ',
    nameEn: 'Artisan Craft Studio',
    category: 'production',
    coinCost: 125,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 46,
    prosperityPoints: 66,
    maxLevel: 3,
    descTh: 'อาชีพช่างฝีมือ! ทอผ้าพันคอขนแกะย้อมสีอัญชันธรรมชาติ (+46🪙/วัน)',
    descEn: 'Craft workshop weaving natural indigo scarves (+46 coins daily)',
  },
  {
    id: 'digital_hub',
    nameTh: 'ศูนย์ไลฟ์ค้าขายออนไลน์',
    nameEn: 'E-Commerce & Gift Studio',
    category: 'production',
    coinCost: 155,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 60,
    cropSellBonusPct: 12,
    prosperityPoints: 82,
    maxLevel: 3,
    descTh: 'อาชีพค้าขายออนไลน์! แพ็กกระเช้าของขวัญ & เพิ่มราคาขายพืช +12% (+60🪙/วัน)',
    descEn: 'Digital commerce studio packing gift hampers & +12% crop value (+60 coins daily)',
  },
  {
    id: 'chicken_coop',
    nameTh: 'เล้าไก่อารมณ์ดี',
    nameEn: 'Cozy Chicken Coop',
    category: 'production',
    coinCost: 65,
    starCost: 2,
    unlockTownLevel: 1,
    dailyCoins: 28,
    prosperityPoints: 25,
    maxLevel: 3,
    descTh: 'เลี้ยงแม่ไก่ผลิตไข่สด & รับ +28🪙/วัน',
    descEn: 'Produces fresh eggs & +28 coins daily',
  },
  {
    id: 'dairy_barn',
    nameTh: 'คอกวัวนมทุ่งหญ้า',
    nameEn: 'Sunny Dairy Barn',
    category: 'production',
    coinCost: 110,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 48,
    prosperityPoints: 50,
    maxLevel: 3,
    descTh: 'เลี้ยงวัวนมผลิตนมสดป้อนคาเฟ่ & +48🪙/วัน',
    descEn: 'Produces fresh milk for the cafe & +48 coins daily',
  },
  {
    id: 'sheep_pen',
    nameTh: 'คอกแกะขนปุย',
    nameEn: 'Fluffy Sheep Pasture',
    category: 'production',
    coinCost: 120,
    starCost: 3,
    unlockTownLevel: 2,
    dailyCoins: 42,
    prosperityPoints: 52,
    maxLevel: 3,
    descTh: 'เลี้ยงแกะน่ารักผลิตขนแกะ & +42🪙/วัน',
    descEn: 'Produces soft wool & +42 coins daily',
  },
  {
    id: 'juice_stand',
    nameTh: 'ซุ้มน้ำผลไม้สด',
    nameEn: 'Fresh Juice Press',
    category: 'production',
    coinCost: 130,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 36,
    prosperityPoints: 55,
    maxLevel: 3,
    descTh: 'ปั่นสมูทตี้ผลไม้ขายในตลาด & +36🪙/วัน',
    descEn: 'Crafts fresh fruit smoothies & +36 coins daily',
  },
  {
    id: 'windmill_bakery',
    nameTh: 'โรงสี & เตาอบบ้านสวน',
    nameEn: 'Windmill Bakery',
    category: 'production',
    coinCost: 165,
    starCost: 4,
    unlockTownLevel: 2,
    dailyCoins: 64,
    cropSellBonusPct: 20,
    prosperityPoints: 80,
    maxLevel: 3,
    descTh: 'อบขนมปัง/เค้ก + เพิ่มราคาพืช +20% +64🪙/วัน',
    descEn: 'Bakes bread/cakes, +20% crop value & +64 coins daily',
  },
  {
    id: 'school_greenhouse',
    nameTh: 'เรือนกระจกพฤกษศาสตร์',
    nameEn: 'Botanical Greenhouse',
    category: 'production',
    coinCost: 145,
    starCost: 4,
    unlockTownLevel: 2,
    dailyCoins: 30,
    dailyFertilizer: 1,
    prosperityPoints: 60,
    maxLevel: 3,
    descTh: 'ผลิต +30🪙 และปุ๋ยทองคำ +1 ถุงทุกวัน',
    descEn: 'Yields +30 coins & +1 golden fertilizer daily',
  },
  {
    id: 'town_fountain',
    nameTh: 'ลานน้ำพุกลางสวน',
    nameEn: 'Garden Plaza Fountain',
    category: 'landmark',
    coinCost: 90,
    starCost: 3,
    unlockTownLevel: 1,
    dailyCoins: 24,
    prosperityPoints: 40,
    maxLevel: 3,
    descTh: 'เพิ่มความร่มรื่นและรายได้ +24🪙/วัน',
    descEn: 'Boosts garden charm & +24 coins daily',
  },
  {
    id: 'wooden_fence',
    nameTh: 'รั้วไม้ไผ่สาน',
    nameEn: 'Bamboo Garden Fence',
    category: 'decor',
    coinCost: 25,
    starCost: 0,
    unlockTownLevel: 1,
    dailyCoins: 0,
    prosperityPoints: 12,
    maxLevel: 1,
    descTh: 'ตกแต่งขอบแปลงสไตล์สวนไทย (+12 ความเจริญ)',
    descEn: 'Rustic bamboo garden fence (+12 prosperity)',
  },
  {
    id: 'cobble_path',
    nameTh: 'ทางเดินศิลาแลงสวนสวย',
    nameEn: 'Garden Stepping Stones',
    category: 'decor',
    coinCost: 20,
    starCost: 0,
    unlockTownLevel: 1,
    dailyCoins: 0,
    prosperityPoints: 10,
    maxLevel: 1,
    descTh: 'ปูทางเดินเชื่อมศาลาและคาเฟ่ในสวน (+10 ความเจริญ)',
    descEn: 'Stepping stones connecting garden pavilions (+10 prosperity)',
  },
];

export const CROP_MAP: Record<CropId, CropDefinition> = Object.fromEntries(
  CROP_CATALOG.map((c) => [c.id, c])
) as Record<CropId, CropDefinition>;

export const PRODUCT_MAP: Record<ProductId, ProductDefinition> = Object.fromEntries(
  PRODUCT_CATALOG.map((p) => [p.id, p])
) as Record<ProductId, ProductDefinition>;

export const BUILDING_MAP: Record<BuildingId, BuildingDefinition> = Object.fromEntries(
  BUILDING_CATALOG.map((b) => [b.id, b])
) as Record<BuildingId, BuildingDefinition>;

export const getTodayBangkokDate = (now: Date = new Date()): string => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
};

export const getFarmGridSize = (tilesOrState: FarmTile[] | SchoolFarmState): 6 | 8 => {
  const count = Array.isArray(tilesOrState) ? tilesOrState.length : tilesOrState.tiles.length;
  return count >= EXPANDED_FARM_GRID_SIZE * EXPANDED_FARM_GRID_SIZE ? 8 : 6;
};

export const getTownLevelFromXp = (farmXp: number): { level: number; currentIntoLevel: number; nextLevelNeed: number } => {
  const safeXp = Math.max(0, Math.floor(farmXp));
  let level = 1;
  let remaining = safeXp;
  while (level < 20) {
    const threshold = 90 + (level - 1) * 45;
    if (remaining < threshold) {
      return { level, currentIntoLevel: remaining, nextLevelNeed: threshold };
    }
    remaining -= threshold;
    level += 1;
  }
  return { level: 20, currentIntoLevel: remaining, nextLevelNeed: 999 };
};

export const calculateTownProsperity = (state: SchoolFarmState): number => {
  const unlockedCount = state.tiles.filter((t) => t.unlocked).length;
  const buildingScore = state.tiles.reduce((sum, tile) => {
    if (tile.kind !== 'building' || !tile.buildingId) return sum;
    const def = BUILDING_MAP[tile.buildingId];
    return sum + (def ? def.prosperityPoints * (tile.buildingLevel || 1) : 0);
  }, 0);
  const { level } = getTownLevelFromXp(state.farmXp);
  const gridBonus = getFarmGridSize(state) === 8 ? 60 : 0;
  return level * 50 + unlockedCount * 6 + buildingScore + state.totalOrdersCompleted * 15 + gridBonus;
};

export const getPlotUnlockStarCost = (unlockedCount: number): number => {
  if (unlockedCount < 20) return 1;
  if (unlockedCount < 32) return 2;
  return 3;
};

export const getBuildingUpgradeCost = (buildingId: BuildingId, currentLevel: number): { coinCost: number; starCost: number } => {
  const def = BUILDING_MAP[buildingId];
  const nextLv = currentLevel + 1;
  return {
    coinCost: Math.round(def.coinCost * 0.75 * nextLv),
    starCost: Math.max(1, Math.ceil(def.starCost * 0.65 * nextLv)),
  };
};

export const createVisitorRequests = (townLevel: number, seedOffset = 0): VisitorRequest[] => {
  const templates: Array<Omit<VisitorRequest, 'id'>> = [
    {
      npcId: 'aunt_malee',
      nameTh: 'ป้ามาลี (แม่ครัวโรงอาหาร)',
      roleTh: 'แขกประจำสวน',
      dialogueTh: 'สวัสดีจ้า! วันนี้ป้าอยากได้ข้าวโพดหวานจากสวนไปทำขนมหน่อยจ้ะ',
      itemKind: 'crop',
      itemId: 'corn',
      quantity: 2,
      rewardCoins: 76,
      rewardXp: 24,
      rewardGems: 2,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'uncle_somchai',
      nameTh: 'ลุงสมชาย (นักชิมกาแฟสวน)',
      roleTh: 'ลูกค้าคาเฟ่',
      dialogueTh: 'บรรยากาศสวนร่มรื่นน่านั่งมาก ขอรับไข่ไก่สดไปทำชุดอาหารเช้านะหนู',
      itemKind: 'product',
      itemId: 'egg',
      quantity: 1,
      rewardCoins: 72,
      rewardXp: 22,
      rewardGems: 2,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'namsai',
      nameTh: 'น้องน้ำใส (ชมรมรักษ์สวน)',
      roleTh: 'ลูกค้าคาเฟ่',
      dialogueTh: 'วันนี้แดดอุ่นๆ อยากได้ดอกอัญชันสดไปชงเครื่องดื่มสมุนไพรสัก 2 ช่อจ้า!',
      itemKind: 'crop',
      itemId: 'butterfly_pea',
      quantity: 2,
      rewardCoins: 112,
      rewardXp: 32,
      rewardGems: 2,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'teacher_dao',
      nameTh: 'ครูดาว (คาเฟ่ริมสระบัว)',
      roleTh: 'คุณครูที่ปรึกษา',
      dialogueTh:
        townLevel >= 2
          ? 'ขอสั่งอัญชันลาเต้คาเฟ่ในสวนแก้วนึงจ้า นั่งจิบริมบ่อบัวฟินมาก!'
          : 'กลิ่นใบเตยหอมโชยมาจากแปลงเลย! ครูขออุดหนุนใบเตยหอมสัก 2 กำนะ',
      itemKind: townLevel >= 2 ? 'product' : 'crop',
      itemId: townLevel >= 2 ? 'butterfly_pea_latte' : 'pandan',
      quantity: townLevel >= 2 ? 1 : 2,
      rewardCoins: townLevel >= 2 ? 310 : 124,
      rewardXp: townLevel >= 2 ? 80 : 34,
      rewardGems: townLevel >= 2 ? 4 : 2,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'uncle_somchai',
      nameTh: 'ลุงสมชาย (ตลาดประมงชุมชน)',
      roleTh: 'ลูกค้าประมง & ครัวไทย',
      dialogueTh: 'วันนี้ชาวบ้านอยากทานปลานิลสดจากบ่อประมงสักตัว เอาไปย่างสมุนไพรหอมๆ จ้ะ!',
      itemKind: 'product',
      itemId: 'tilapia_fish',
      quantity: 1,
      rewardCoins: 175,
      rewardXp: 46,
      rewardGems: 3,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'aunt_malee',
      nameTh: 'ป้ามาลี (ร้านอาหารไทย)',
      roleTh: 'แขกประจำสวน',
      dialogueTh: 'ขอซื้อผักบุ้งจีนสดๆ จากสวน 2 กำ ไปผัดไฟแดงมื้อเที่ยงให้เด็กๆ หน่อยนะ',
      itemKind: 'crop',
      itemId: 'morning_glory',
      quantity: 2,
      rewardCoins: 68,
      rewardXp: 24,
      rewardGems: 2,
      dailyQuotaLimit: 3,
    },
    {
      npcId: 'namsai',
      nameTh: 'น้องน้ำใส (ชมรมอาชีพ)',
      roleTh: 'ลูกค้ากิจการชุมชน',
      dialogueTh: 'ขนมกล้วยบวชชีกะทิสดหอมมาก! ขอรับกล้วยหอมทอง 2 หวีไปทำขนมขายนะ',
      itemKind: 'crop',
      itemId: 'banana',
      quantity: 2,
      rewardCoins: 205,
      rewardXp: 52,
      rewardGems: 3,
      dailyQuotaLimit: 3,
    },
  ];

  const picked: VisitorRequest[] = [];
  for (let i = 0; i < 2; i += 1) {
    const item = templates[(seedOffset + i) % templates.length];
    picked.push({
      ...item,
      id: `vis-${Date.now()}-${seedOffset}-${i}`,
    });
  }
  return picked;
};

export const createMarketOrders = (townLevel: number, seedOffset = 0): MarketOrder[] => {
  const pool: Omit<MarketOrder, 'id'>[] = [
    {
      titleTh: 'ส่งข้าวโพดหวานให้โรงครัวสวน',
      titleEn: 'Delivery: Sweet Corn',
      cropId: 'corn',
      quantity: 2,
      rewardCoins: 82,
      rewardXp: 30,
      rewardGems: 2,
    },
    {
      titleTh: 'ส่งดอกอัญชันเข้าศาลาสมุนไพร',
      titleEn: 'Delivery: Butterfly Pea',
      cropId: 'butterfly_pea',
      quantity: 2,
      rewardCoins: 118,
      rewardXp: 36,
      rewardGems: 3,
    },
    {
      titleTh: 'เซตอาหารเช้าสวนธรรมชาติ (มะเขือเทศ + ไข่)',
      titleEn: 'Garden Breakfast Tomato & Egg Crate',
      cropId: 'tomato',
      quantity: 2,
      productId: 'egg',
      productQty: 1,
      rewardCoins: 175,
      rewardXp: 52,
      rewardGems: 4,
    },
    {
      titleTh: 'ส่งใบเตยหอมให้มุมเบเกอรี่คาเฟ่',
      titleEn: 'Garden Cafe Fragrant Pandan Order',
      cropId: 'pandan',
      quantity: 2,
      rewardCoins: 130,
      rewardXp: 40,
      rewardGems: 3,
    },
    {
      titleTh: 'ชุดประมงสด: ผักบุ้งจีน + ปลานิลบ่อบัว',
      titleEn: 'Fishery Set: Water Spinach & Tilapia',
      cropId: 'morning_glory',
      quantity: 2,
      productId: 'tilapia_fish',
      productQty: 1,
      rewardCoins: 235,
      rewardXp: 68,
      rewardGems: 4,
    },
    {
      titleTh: 'ออเดอร์ครัวไทย: ใบกะเพรา + พริก + กุ้งแม่น้ำ',
      titleEn: 'Thai Seafood Order: Holy Basil & Prawn',
      cropId: 'holy_basil',
      quantity: 2,
      productId: 'giant_prawn',
      productQty: 1,
      rewardCoins: 340,
      rewardXp: 88,
      rewardGems: 5,
    },
    ...(townLevel >= 2
      ? [
          {
            titleTh: 'ชุดชาอัญชันลาเต้ + มะพร้าวน้ำหอม',
            titleEn: 'Cafe Set: Coconut & Butterfly Pea Latte',
            cropId: 'coconut' as CropId,
            quantity: 2,
            productId: 'herbal_tea_base' as ProductId,
            productQty: 1,
            rewardCoins: 380,
            rewardXp: 98,
            rewardGems: 6,
          },
          {
            titleTh: 'จัดเซตข้าวเหนียวมะม่วงงานโรงเรียน',
            titleEn: 'Mango Sticky Rice VIP Order',
            cropId: 'jasmine_rice' as CropId,
            quantity: 2,
            productId: 'mango_sticky_rice' as ProductId,
            productQty: 1,
            rewardCoins: 540,
            rewardXp: 130,
            rewardGems: 8,
          },
          {
            titleTh: 'เทศกาลผลไม้หน้าร้อน: แตงโมหวานฉ่ำ + ต้มยำกุ้ง',
            titleEn: 'Summer Feast: Watermelon & Tom Yum Kung',
            cropId: 'watermelon' as CropId,
            quantity: 1,
            productId: 'tom_yum_kung' as ProductId,
            productQty: 1,
            rewardCoins: 620,
            rewardXp: 145,
            rewardGems: 9,
          },
        ]
      : []),
    ...(townLevel >= 3
      ? [
          {
            titleTh: 'เทศกาลฟักทองประจำภาคเรียน',
            titleEn: 'Semester Giant Pumpkin Basket',
            cropId: 'pumpkin' as CropId,
            quantity: 2,
            rewardCoins: 330,
            rewardXp: 95,
            rewardGems: 7,
          },
        ]
      : []),
    ...(townLevel >= 4
      ? [
          {
            titleTh: 'ของขวัญผู้ปกครองเมล่อนทองคำ',
            titleEn: 'Golden Melon Gift Box',
            cropId: 'golden_melon' as CropId,
            quantity: 1,
            rewardCoins: 280,
            rewardXp: 90,
            rewardGems: 8,
          },
        ]
      : []),
  ];

  const picked: MarketOrder[] = [];
  for (let i = 0; i < 3; i += 1) {
    const item = pool[(seedOffset + i) % pool.length];
    picked.push({
      ...item,
      id: `ord-${Date.now()}-${seedOffset}-${i}`,
    });
  }
  return picked;
};

const emptyRecord = (): Record<CropId, number> => ({
  corn: 0,
  carrot: 0,
  tomato: 0,
  butterfly_pea: 0,
  pandan: 0,
  morning_glory: 0,
  chili: 0,
  holy_basil: 0,
  strawberry: 0,
  sunflower: 0,
  jasmine_rice: 0,
  coconut: 0,
  mango: 0,
  banana: 0,
  watermelon: 0,
  pineapple: 0,
  pumpkin: 0,
  golden_melon: 0,
});

const emptyProductsRecord = (): Record<ProductId, number> => ({
  egg: 0,
  milk: 0,
  wool: 0,
  tilapia_fish: 0,
  giant_prawn: 0,
  coconut_milk: 0,
  herbal_tea_base: 0,
  bread: 0,
  berry_smoothie: 0,
  watermelon_smoothie: 0,
  butterfly_pea_latte: 0,
  pandan_coconut_latte: 0,
  pandan_cake: 0,
  mango_sticky_rice: 0,
  banana_coconut_sweet: 0,
  basil_stir_fry: 0,
  grilled_fish: 0,
  tom_yum_kung: 0,
  woven_scarf: 0,
  herbal_balm: 0,
  gift_hamper: 0,
  berry_cake: 0,
  pumpkin_pie: 0,
});

export const createInitialFarmState = (params: {
  schoolId: string;
  userId: string;
  studentId?: string;
  ownerName: string;
  ownerRoom?: string;
  farmName?: string;
}): SchoolFarmState => {
  const tiles: FarmTile[] = [];
  for (let row = 0; row < FARM_GRID_SIZE; row += 1) {
    for (let col = 0; col < FARM_GRID_SIZE; col += 1) {
      const index = row * FARM_GRID_SIZE + col;
      // Inner 4x4 (rows 1..4, cols 1..4) start unlocked
      const unlocked = row >= 1 && row <= 4 && col >= 1 && col <= 4;
      tiles.push({
        index,
        row,
        col,
        unlocked,
        tilled: unlocked,
        kind: 'empty',
      });
    }
  }

  // Thai Integrated Farm & Garden Cafe Starter Homestead
  // Keep index 7 (row 1, col 1) empty & index 0 (row 0, col 0) locked for deterministic unit tests.
  const cottagePlot = tiles.find((t) => t.row === 1 && t.col === 2);
  if (cottagePlot) {
    cottagePlot.kind = 'building';
    cottagePlot.buildingId = 'farm_cottage';
    cottagePlot.buildingLevel = 1;
    cottagePlot.lastCollectedDate = '';
  }
  const coopPlot = tiles.find((t) => t.row === 1 && t.col === 3);
  if (coopPlot) {
    coopPlot.kind = 'building';
    coopPlot.buildingId = 'chicken_coop';
    coopPlot.buildingLevel = 1;
    coopPlot.lastCollectedDate = '';
  }
  const herbPlot = tiles.find((t) => t.row === 1 && t.col === 4);
  if (herbPlot) {
    herbPlot.kind = 'building';
    herbPlot.buildingId = 'herbal_pavilion';
    herbPlot.buildingLevel = 1;
    herbPlot.lastCollectedDate = '';
  }
  const cafePlot = tiles.find((t) => t.row === 3 && t.col === 4);
  if (cafePlot) {
    cafePlot.kind = 'building';
    cafePlot.buildingId = 'garden_cafe';
    cafePlot.buildingLevel = 1;
    cafePlot.lastCollectedDate = '';
  }
  const fencePlot = tiles.find((t) => t.row === 3 && t.col === 1);
  if (fencePlot) {
    fencePlot.kind = 'building';
    fencePlot.buildingId = 'wooden_fence';
    fencePlot.buildingLevel = 1;
    fencePlot.lastCollectedDate = 'decor';
  }
  const starterCarrot = tiles.find((t) => t.row === 2 && t.col === 1);
  if (starterCarrot) {
    starterCarrot.kind = 'crop';
    starterCarrot.tilled = true;
    starterCarrot.cropId = 'carrot';
    starterCarrot.growthProgress = 2; // ready!
    starterCarrot.wateredToday = true;
  }
  // Starter corn at (2,2) -> index 14 (ready to harvest right away!)
  const starterPlot1 = tiles.find((t) => t.row === 2 && t.col === 2);
  if (starterPlot1) {
    starterPlot1.kind = 'crop';
    starterPlot1.tilled = true;
    starterPlot1.cropId = 'corn';
    starterPlot1.growthProgress = 2;
    starterPlot1.wateredToday = true;
  }
  // Starter tomato at (2,3) -> index 15 (growing 1/2)
  const starterPlot2 = tiles.find((t) => t.row === 2 && t.col === 3);
  if (starterPlot2) {
    starterPlot2.kind = 'crop';
    starterPlot2.tilled = true;
    starterPlot2.cropId = 'tomato';
    starterPlot2.growthProgress = 1;
    starterPlot2.wateredToday = false;
  }
  // Starter butterfly pea at (3,2) -> ready to brew in garden cafe!
  const starterPea = tiles.find((t) => t.row === 3 && t.col === 2);
  if (starterPea) {
    starterPea.kind = 'crop';
    starterPea.tilled = true;
    starterPea.cropId = 'butterfly_pea';
    starterPea.growthProgress = 2;
    starterPea.wateredToday = true;
  }
  // Starter pandan at (3,3) -> growing 1/2
  const starterPandan = tiles.find((t) => t.row === 3 && t.col === 3);
  if (starterPandan) {
    starterPandan.kind = 'crop';
    starterPandan.tilled = true;
    starterPandan.cropId = 'pandan';
    starterPandan.growthProgress = 1;
    starterPandan.wateredToday = false;
  }
  // Starter jasmine rice (ready) at (4,1) & (growing, ready to water) at (4,2)
  const starterRiceReady = tiles.find((t) => t.row === 4 && t.col === 1);
  if (starterRiceReady) {
    starterRiceReady.kind = 'crop';
    starterRiceReady.tilled = true;
    starterRiceReady.cropId = 'jasmine_rice';
    starterRiceReady.growthProgress = 3;
    starterRiceReady.wateredToday = true;
  }
  const starterRiceGrow = tiles.find((t) => t.row === 4 && t.col === 2);
  if (starterRiceGrow) {
    starterRiceGrow.kind = 'crop';
    starterRiceGrow.tilled = true;
    starterRiceGrow.cropId = 'jasmine_rice';
    starterRiceGrow.growthProgress = 1;
    starterRiceGrow.wateredToday = false;
  }
  // Starter Thai kitchen at (4,4) so beginners can craft coconut milk & mango sticky rice right away
  const starterKitchen = tiles.find((t) => t.row === 4 && t.col === 4);
  if (starterKitchen) {
    starterKitchen.kind = 'building';
    starterKitchen.buildingId = 'thai_kitchen';
    starterKitchen.buildingLevel = 1;
    starterKitchen.lastCollectedDate = '';
  }

  return {
    version: 1,
    gridSize: FARM_GRID_SIZE,
    userId: params.userId,
    schoolId: params.schoolId,
    studentId: params.studentId,
    ownerName: params.ownerName,
    ownerRoom: params.ownerRoom,
    ownerCharacter: { ...DEFAULT_FARM_OWNER_CHARACTER },
    farmName: params.farmName || `เมืองอาชีพของ${params.ownerName.split(' ')[0] || 'ฉัน'}`,
    coins: 1200,
    water: 28,
    dailyFertilizer: 10,
    fertilizer: 3,
    goldenStreakBonusDates: [],
    townStars: 12,
    farmXp: 40,
    seeds: {
      corn: 8,
      carrot: 6,
      tomato: 4,
      butterfly_pea: 6,
      pandan: 6,
      morning_glory: 6,
      chili: 4,
      holy_basil: 4,
      strawberry: 0,
      sunflower: 0,
      jasmine_rice: 5,
      coconut: 3,
      mango: 3,
      banana: 3,
      watermelon: 0,
      pineapple: 0,
      pumpkin: 0,
      golden_melon: 0,
    },
    barn: {
      ...emptyRecord(),
      carrot: 3,
      tomato: 2,
      butterfly_pea: 4,
      pandan: 4,
      morning_glory: 4,
      chili: 3,
      holy_basil: 3,
      jasmine_rice: 3,
      coconut: 2,
      mango: 2,
      banana: 2,
    },
    goods: {
      ...emptyProductsRecord(),
      egg: 2,
      tilapia_fish: 1,
      giant_prawn: 1,
      coconut_milk: 2,
      pandan_coconut_latte: 1,
      mango_sticky_rice: 1,
      bread: 1,
    },
    productionQueue: [],
    tiles,
    marketOrders: createMarketOrders(1, 0),
    visitorQueue: createVisitorRequests(1, 0),
    visitorDailyQuotas: {
      date: getTodayBangkokDate(),
      servedByNpc: {},
    },
    roadsideShop: [],
    claimedMarketplaceRewards: [],
    unlockedBlueprints: [
      'farm_cottage',
      'garden_cafe',
      'herbal_pavilion',
      'thai_kitchen',
      'lotus_fish_pond',
      'fishery_pier',
      'craft_studio',
      'digital_hub',
      'chicken_coop',
      'dairy_barn',
      'sheep_pen',
      'juice_stand',
      'windmill_bakery',
      'town_fountain',
      'wooden_fence',
      'cobble_path',
    ],
    claimedAttendanceDates: [],
    claimedHomeworkIds: [],
    claimedHomeworkMasteryCount: 0,
    claimedMeritIds: [],
    resolvedDemeritIds: [],
    lastQuizBoostDate: '',
    quizBoostCountToday: 0,
    helpedNeighborDates: {},
    helpReceivedDates: [],
    totalHarvested: 0,
    totalOrdersCompleted: 0,
    soundMuted: false,
    musicMuted: false,
    lastSpinWheelDate: '',
    claimedAchievements: [],
    activeCareerId: 'agri_farmer',
    capitalTokens: 3,
    claimedCareerGrants: [],
    updatedAt: new Date().toISOString(),
  };
};

export const normalizeFarmState = (
  raw: Partial<SchoolFarmState> | null | undefined,
  fallbackParams: { schoolId: string; userId: string; studentId?: string; ownerName: string; ownerRoom?: string }
): SchoolFarmState => {
  const base = createInitialFarmState(fallbackParams);
  if (!raw || typeof raw !== 'object') return base;
  const rawLen = Array.isArray(raw.tiles) ? raw.tiles.length : 0;
  const gridSize: 6 | 8 = rawLen === 64 ? 8 : 6;
  const expectedLen = gridSize * gridSize;

  const normalizedTiles: FarmTile[] = Array.isArray(raw.tiles) && raw.tiles.length === expectedLen
    ? raw.tiles.map((tile, idx) => ({
        index: idx,
        row: Math.floor(idx / gridSize),
        col: idx % gridSize,
        unlocked: Boolean(tile?.unlocked),
        tilled: tile?.tilled !== undefined ? Boolean(tile.tilled) : Boolean(tile?.unlocked),
        kind: tile?.kind === 'crop' || tile?.kind === 'building' || tile?.kind === 'weed' ? tile.kind : 'empty',
        cropId: tile?.cropId,
        growthProgress: typeof tile?.growthProgress === 'number' ? tile.growthProgress : undefined,
        wateredToday: Boolean(tile?.wateredToday),
        fertilized: Boolean(tile?.fertilized),
        growthSpeedMultiplier: typeof tile?.growthSpeedMultiplier === 'number' ? tile.growthSpeedMultiplier : undefined,
        buildingId: tile?.buildingId,
        buildingLevel: typeof tile?.buildingLevel === 'number' ? tile.buildingLevel : undefined,
        lastCollectedDate: tile?.lastCollectedDate,
        weedSourceId: tile?.weedSourceId,
        weedVariant: tile?.weedVariant === 'pest' ? 'pest' : tile?.kind === 'weed' ? 'weed' : undefined,
        weedReasonTh: typeof tile?.weedReasonTh === 'string' ? tile.weedReasonTh : undefined,
      }))
    : base.tiles;

  const today = getTodayBangkokDate();
  const rawQuotaDate = raw.visitorDailyQuotas?.date;

  return {
    ...base,
    ...raw,
    version: 1,
    gridSize,
    schoolId: fallbackParams.schoolId,
    userId: fallbackParams.userId,
    studentId: raw.studentId || fallbackParams.studentId,
    ownerName: raw.ownerName || fallbackParams.ownerName,
    ownerRoom: raw.ownerRoom || fallbackParams.ownerRoom,
    ownerCharacter:
      raw.ownerCharacter && raw.ownerCharacter.styleId
        ? {
            styleId: raw.ownerCharacter.styleId,
            hatColor: raw.ownerCharacter.hatColor || DEFAULT_FARM_OWNER_CHARACTER.hatColor,
            outfitColor: raw.ownerCharacter.outfitColor || DEFAULT_FARM_OWNER_CHARACTER.outfitColor,
            hairColor: raw.ownerCharacter.hairColor || DEFAULT_FARM_OWNER_CHARACTER.hairColor,
          }
        : { ...DEFAULT_FARM_OWNER_CHARACTER },
    dailyFertilizer: typeof raw.dailyFertilizer === 'number' ? raw.dailyFertilizer : base.dailyFertilizer,
    goldenStreakBonusDates: Array.isArray(raw.goldenStreakBonusDates) ? raw.goldenStreakBonusDates : [],
    seeds: { ...emptyRecord(), ...(raw.seeds || {}) },
    barn: { ...emptyRecord(), ...(raw.barn || {}) },
    goods: { ...emptyProductsRecord(), ...(raw.goods || {}) },
    productionQueue: Array.isArray(raw.productionQueue) ? raw.productionQueue : [],
    tiles: normalizedTiles,
    marketOrders: Array.isArray(raw.marketOrders) && raw.marketOrders.length > 0 ? raw.marketOrders : base.marketOrders,
    visitorQueue: Array.isArray(raw.visitorQueue) && raw.visitorQueue.length > 0 ? raw.visitorQueue : base.visitorQueue,
    visitorDailyQuotas:
      rawQuotaDate === today && raw.visitorDailyQuotas?.servedByNpc
        ? { date: today, servedByNpc: { ...raw.visitorDailyQuotas.servedByNpc } }
        : { date: today, servedByNpc: {} },
    roadsideShop: Array.isArray(raw.roadsideShop) ? raw.roadsideShop : [],
    claimedMarketplaceRewards: Array.isArray(raw.claimedMarketplaceRewards) ? raw.claimedMarketplaceRewards : [],
    unlockedBlueprints: Array.isArray(raw.unlockedBlueprints) && raw.unlockedBlueprints.length > 0
      ? raw.unlockedBlueprints
      : base.unlockedBlueprints,
    claimedAttendanceDates: Array.isArray(raw.claimedAttendanceDates) ? raw.claimedAttendanceDates : [],
    claimedHomeworkIds: Array.isArray(raw.claimedHomeworkIds) ? raw.claimedHomeworkIds : [],
    claimedHomeworkMasteryCount: typeof raw.claimedHomeworkMasteryCount === 'number' ? raw.claimedHomeworkMasteryCount : 0,
    claimedMeritIds: Array.isArray(raw.claimedMeritIds) ? raw.claimedMeritIds : [],
    resolvedDemeritIds: Array.isArray(raw.resolvedDemeritIds) ? raw.resolvedDemeritIds : [],
    helpedNeighborDates: raw.helpedNeighborDates && typeof raw.helpedNeighborDates === 'object' ? raw.helpedNeighborDates : {},
    helpReceivedDates: Array.isArray(raw.helpReceivedDates) ? raw.helpReceivedDates : [],
    musicMuted: Boolean(raw.musicMuted),
    lastSpinWheelDate: typeof raw.lastSpinWheelDate === 'string' ? raw.lastSpinWheelDate : '',
    claimedAchievements: Array.isArray(raw.claimedAchievements) ? raw.claimedAchievements : [],
    claimedBeginnerPack: Boolean(raw.claimedBeginnerPack),
    activeCareerId: raw.activeCareerId || base.activeCareerId,
    capitalTokens: typeof raw.capitalTokens === 'number' ? raw.capitalTokens : base.capitalTokens,
    claimedCareerGrants: Array.isArray(raw.claimedCareerGrants) ? raw.claimedCareerGrants : [],
    lifeSubjectMastery:
      raw.lifeSubjectMastery && typeof raw.lifeSubjectMastery === 'object'
        ? { ...raw.lifeSubjectMastery }
        : {},
  };
};

export const resetDailyWaterFlagsIfNeeded = (state: SchoolFarmState, todayDate: string): SchoolFarmState => {
  const updatedDate = (state.updatedAt || '').slice(0, 10);
  if (updatedDate === todayDate) return state;
  return {
    ...state,
    tiles: state.tiles.map((t) => ({ ...t, wateredToday: false })),
    lastQuizBoostDate: state.lastQuizBoostDate === todayDate ? state.lastQuizBoostDate : todayDate,
    quizBoostCountToday: state.lastQuizBoostDate === todayDate ? state.quizBoostCountToday : 0,
    updatedAt: `${todayDate}T08:00:00.000Z`,
  };
};

const computeConsecutiveAttendanceDays = (dates: string[]): number => {
  if (dates.length === 0) return 0;
  const unique = Array.from(new Set(dates)).sort().reverse();
  let streak = 1;
  for (let i = 0; i < unique.length - 1; i += 1) {
    const cur = new Date(`${unique[i]}T00:00:00Z`).getTime();
    const next = new Date(`${unique[i + 1]}T00:00:00Z`).getTime();
    const diffDays = Math.round((cur - next) / 86400000);
    if (diffDays <= 3 && diffDays >= 1) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
};

export const computeStudentPresentStreak = (
  records: AttendanceRecord[],
  candidateIds: Set<string>,
  extraPresentDates: string[] = []
): number => {
  const presentDates: string[] = extraPresentDates.filter(Boolean);
  for (const rec of records) {
    if (rec.recordType === 'check_out') continue;
    if (rec.status !== 'present') continue;
    if (
      candidateIds.has(rec.studentId) ||
      (rec.teacherId && candidateIds.has(rec.teacherId))
    ) {
      if (rec.date) presentDates.push(rec.date);
    }
  }
  return computeConsecutiveAttendanceDays(presentDates);
};

export const resolveStudentForUser = (
  currentUser: AuthUser | null,
  students: Student[]
): Student | undefined => {
  if (!currentUser || students.length === 0) return undefined;
  if (currentUser.studentRecordId) {
    const direct = students.find((s) => s.id === currentUser.studentRecordId);
    if (direct) return direct;
  }
  const emailLower = (currentUser.email || '').trim().toLowerCase();
  if (emailLower) {
    const byEmail = students.find((s) => (s.guardianEmail || '').trim().toLowerCase() === emailLower);
    if (byEmail) return byEmail;
  }
  const fullTh = (currentUser.fullNameTh || '').trim();
  if (fullTh) {
    const byName = students.find((s) => `${s.firstNameTh} ${s.lastNameTh}`.trim() === fullTh);
    if (byName) return byName;
  }
  return undefined;
};

export const computeDisciplineChestSummary = (params: {
  farmState: SchoolFarmState;
  currentUser: AuthUser | null;
  students: Student[];
  attendance: AttendanceRecord[];
  periodAttendance: PeriodAttendanceRecord[];
  homeworkSubmissions: HomeworkSubmission[];
  assignments: Assignment[];
  behaviorRecords: BehaviorRecord[];
  todayDate?: string;
}): DisciplineChestSummary => {
  const todayDate = params.todayDate || getTodayBangkokDate();
  const matchedStudent = resolveStudentForUser(params.currentUser, params.students);
  const candidateIds = new Set<string>(
    [
      matchedStudent?.id,
      matchedStudent?.studentIdNumber,
      params.currentUser?.studentRecordId,
      params.currentUser?.id,
    ].filter((v): v is string => Boolean(v))
  );

  // 1. Attendance check
  const personalAttendance = params.attendance.filter(
    (rec) =>
      candidateIds.has(rec.studentId) ||
      (rec.teacherId && candidateIds.has(rec.teacherId))
  );
  const personalPeriodAttendance = params.periodAttendance.filter((rec) =>
    candidateIds.has(rec.studentId)
  );
  const todayAttRecords = personalAttendance.filter((r) => r.date === todayDate);
  const todayPeriodRecords = personalPeriodAttendance.filter((r) => r.date === todayDate);

  let attendanceStatusToday: DisciplineChestSummary['attendanceStatusToday'] = 'none';
  if (
    todayAttRecords.some((r) => r.status === 'present') ||
    todayPeriodRecords.some((r) => r.status === 'present')
  ) {
    attendanceStatusToday = 'present';
  } else if (
    todayAttRecords.some((r) => r.status === 'late') ||
    todayPeriodRecords.some((r) => r.status === 'late')
  ) {
    attendanceStatusToday = 'late';
  } else if (todayAttRecords.some((r) => r.status === 'absent')) {
    attendanceStatusToday = 'absent';
  }

  const presentOrLateDates = [
    ...personalAttendance
      .filter((r) => r.status === 'present' || r.status === 'late')
      .map((r) => r.date),
    ...personalPeriodAttendance
      .filter((r) => r.status === 'present' || r.status === 'late')
      .map((r) => r.date),
  ];
  const attendanceStreakDays = computeConsecutiveAttendanceDays(presentOrLateDates);
  const goldenStreakUnlocked = attendanceStreakDays > 5;

  let newAttendanceDateToClaim: string | null = null;
  let claimableWater = 0;
  let claimableDailyFertilizer = 0;
  let claimableFertilizer = 0;
  let claimableCoins = 0;
  if (
    attendanceStatusToday === 'present' &&
    !params.farmState.claimedAttendanceDates.includes(todayDate)
  ) {
    newAttendanceDateToClaim = todayDate;
    const streakBonus = Math.min(3, Math.floor(attendanceStreakDays / 3));
    claimableWater += 4 + streakBonus;
    claimableDailyFertilizer += 2;
    claimableFertilizer += attendanceStreakDays > 5 ? 3 : attendanceStreakDays >= 3 ? 2 : 1;
    claimableCoins += attendanceStreakDays > 5 ? 35 : 20;
  }

  // 2. Homework check
  const personalSubmissions = params.homeworkSubmissions.filter(
    (sub) =>
      candidateIds.has(sub.studentId) &&
      (sub.status === 'submitted' || sub.status === 'graded' || sub.status === 'late')
  );
  const submittedAssignmentIds = new Set(personalSubmissions.map((s) => s.assignmentId));

  const directSubmittedAssignments = params.assignments.filter(
    (a) =>
      a.submittedStudentIds?.some((sid) => candidateIds.has(sid)) &&
      !submittedAssignmentIds.has(a.id)
  );

  const allCompletedHwTokens = [
    ...personalSubmissions.map((s) => ({
      tokenId: `sub:${s.id}`,
      isOnTime: s.status !== 'late',
    })),
    ...directSubmittedAssignments.map((a) => ({
      tokenId: `asg:${a.id}`,
      isOnTime: true,
    })),
  ];

  const submittedHomeworkCount = allCompletedHwTokens.length;

  const pendingAssignments = params.assignments.filter((a) => {
    if (a.status === 'closed') return false;
    if (submittedAssignmentIds.has(a.id)) return false;
    if (a.submittedStudentIds?.some((sid) => candidateIds.has(sid))) return false;
    return true;
  });

  const homeworkBonusLocked = pendingAssignments.length > 0;
  const canClaimHomeworkMasteryPack =
    !homeworkBonusLocked &&
    submittedHomeworkCount > (params.farmState.claimedHomeworkMasteryCount || 0);

  const newHomeworkIdsToClaim = allCompletedHwTokens
    .filter((t) => !params.farmState.claimedHomeworkIds.includes(t.tokenId))
    .map((t) => t.tokenId);

  const claimableSeeds: Partial<Record<CropId, number>> = {};
  if (newHomeworkIdsToClaim.length > 0) {
    const count = newHomeworkIdsToClaim.length;
    claimableSeeds.corn = (claimableSeeds.corn || 0) + count;
    claimableSeeds.carrot = (claimableSeeds.carrot || 0) + count;
    claimableSeeds.tomato = (claimableSeeds.tomato || 0) + count;
    if (submittedHomeworkCount >= 1) {
      claimableSeeds.strawberry = (claimableSeeds.strawberry || 0) + Math.min(3, count);
    }
    if (submittedHomeworkCount >= 3) {
      claimableSeeds.golden_melon = (claimableSeeds.golden_melon || 0) + 1;
    }
    claimableCoins += count * 15;
  }

  const claimableBlueprints: BuildingId[] = [];
  if (canClaimHomeworkMasteryPack) {
    claimableSeeds.sunflower = (claimableSeeds.sunflower || 0) + 1;
    claimableSeeds.golden_melon = (claimableSeeds.golden_melon || 0) + 1;
    const lockedPool: BuildingId[] = ['sheep_pen', 'school_greenhouse', 'windmill_bakery'];
    const nextBp = lockedPool.find((id) => !(params.farmState.unlockedBlueprints || []).includes(id));
    if (nextBp) claimableBlueprints.push(nextBp);
    claimableCoins += 25;
  }

  // 3. Behavior check (Merits -> Town Stars, Demerits -> Weeds/Pests)
  const personalBehaviors = params.behaviorRecords.filter((b) => candidateIds.has(b.studentId));
  const meritRecords = personalBehaviors.filter((b) => b.type === 'merit');
  const demeritRecords = personalBehaviors.filter((b) => b.type === 'demerit');

  const totalMeritPoints = meritRecords.reduce((sum, b) => sum + Math.max(0, b.points), 0);
  const newMeritRecords = meritRecords.filter((b) => !params.farmState.claimedMeritIds.includes(b.id));
  const newMeritIdsToClaim = newMeritRecords.map((b) => b.id);
  const claimableStars = newMeritRecords.reduce(
    (sum, b) => sum + Math.max(1, Math.round(b.points / 5)),
    0
  );

  const unresolvedDemeritRecords = demeritRecords.filter(
    (b) => !params.farmState.resolvedDemeritIds.includes(b.id)
  );
  const unresolvedDemeritIds = unresolvedDemeritRecords.map((b) => b.id);
  const unresolvedDemerits = unresolvedDemeritRecords.map((b) => ({
    id: b.id,
    reasonTh: b.notes ? `${b.category}: ${b.notes}` : b.category,
  }));

  const hasAnythingToClaim =
    Boolean(newAttendanceDateToClaim) ||
    newHomeworkIdsToClaim.length > 0 ||
    canClaimHomeworkMasteryPack ||
    newMeritIdsToClaim.length > 0;

  return {
    todayDate,
    matchedStudentId: matchedStudent?.id,
    attendanceStatusToday,
    attendanceStreakDays,
    goldenStreakUnlocked,
    submittedHomeworkCount,
    pendingHomeworkCount: pendingAssignments.length,
    pendingHomeworkTitles: pendingAssignments.slice(0, 3).map((a) => a.titleTh || a.titleEn),
    homeworkBonusLocked,
    totalMeritPoints,
    unresolvedDemeritIds,
    unresolvedDemerits,
    claimableWater,
    claimableDailyFertilizer,
    claimableFertilizer,
    claimableSeeds,
    claimableBlueprints,
    claimableStars,
    claimableCoins,
    newAttendanceDateToClaim,
    newHomeworkIdsToClaim,
    newMeritIdsToClaim,
    canClaimHomeworkMasteryPack,
    hasAnythingToClaim,
  };
};

export const syncBehaviorWeedsOntoFarm = (
  state: SchoolFarmState,
  unresolvedDemeritsInput: Array<string | { id: string; reasonTh?: string }>
): SchoolFarmState => {
  if (unresolvedDemeritsInput.length === 0) return state;
  const normalizedInput = unresolvedDemeritsInput.map((item, idx) =>
    typeof item === 'string'
      ? { id: item, reasonTh: undefined, variant: (idx % 2 === 1 ? 'pest' : 'weed') as 'weed' | 'pest' }
      : { id: item.id, reasonTh: item.reasonTh, variant: (idx % 2 === 1 ? 'pest' : 'weed') as 'weed' | 'pest' }
  );

  const existingWeedSources = new Set(
    state.tiles
      .filter((t) => t.kind === 'weed' && t.weedSourceId)
      .map((t) => t.weedSourceId as string)
  );
  const pendingToSpawn = normalizedInput
    .filter((entry) => !existingWeedSources.has(entry.id) && !state.resolvedDemeritIds.includes(entry.id))
    .slice(0, 3);
  if (pendingToSpawn.length === 0) return state;

  const nextTiles = state.tiles.map((t) => ({ ...t }));
  for (const demerit of pendingToSpawn) {
    const emptySlot = nextTiles.find((t) => t.unlocked && t.kind === 'empty');
    if (!emptySlot) break;
    emptySlot.kind = 'weed';
    emptySlot.weedSourceId = demerit.id;
    emptySlot.weedVariant = demerit.variant;
    emptySlot.weedReasonTh = demerit.reasonTh;
  }
  return {
    ...state,
    tiles: nextTiles,
  };
};

export const claimDisciplineSupplies = (
  state: SchoolFarmState,
  summary: DisciplineChestSummary
): SchoolFarmState => {
  if (!summary.hasAnythingToClaim) return state;
  const nextSeeds = { ...state.seeds };
  (Object.entries(summary.claimableSeeds) as [CropId, number | undefined][]).forEach(([cropId, qty]) => {
    if (qty && qty > 0) {
      nextSeeds[cropId] = (nextSeeds[cropId] || 0) + qty;
    }
  });

  const nextAttDates = summary.newAttendanceDateToClaim
    ? Array.from(new Set([...state.claimedAttendanceDates, summary.newAttendanceDateToClaim]))
    : state.claimedAttendanceDates;

  const nextBlueprints = Array.from(
    new Set([...(state.unlockedBlueprints || []), ...(summary.claimableBlueprints || [])])
  );

  const nextGoldenStatus =
    summary.attendanceStreakDays > 5
      ? {
          speedMultiplier: 2,
          unlockedByStreakDays: summary.attendanceStreakDays,
          grantedAt: new Date().toISOString(),
          reasonTh: `เช็คชื่อเข้าเรียนต่อเนื่อง ${summary.attendanceStreakDays} วัน (>5 วัน) พืชโตไว 2 เท่า!`,
        }
      : state.goldenFertilizerStatus;

  return {
    ...state,
    coins: state.coins + summary.claimableCoins,
    water: state.water + summary.claimableWater,
    dailyFertilizer: (state.dailyFertilizer || 0) + summary.claimableDailyFertilizer,
    fertilizer: state.fertilizer + summary.claimableFertilizer,
    goldenFertilizerStatus: nextGoldenStatus,
    townStars: state.townStars + summary.claimableStars,
    farmXp:
      state.farmXp +
      (summary.newAttendanceDateToClaim ? 12 : 0) +
      summary.newHomeworkIdsToClaim.length * 10 +
      (summary.canClaimHomeworkMasteryPack ? 20 : 0),
    seeds: nextSeeds,
    unlockedBlueprints: nextBlueprints,
    claimedAttendanceDates: nextAttDates,
    claimedHomeworkIds: Array.from(new Set([...state.claimedHomeworkIds, ...summary.newHomeworkIdsToClaim])),
    claimedHomeworkMasteryCount: summary.canClaimHomeworkMasteryPack
      ? summary.submittedHomeworkCount
      : state.claimedHomeworkMasteryCount || 0,
    claimedMeritIds: Array.from(new Set([...state.claimedMeritIds, ...summary.newMeritIdsToClaim])),
    updatedAt: new Date().toISOString(),
  };
};

/**
 * Grants the >5-day attendance streak Golden Fertilizer bonus directly to the farm database.
 * Grants +2 Golden Fertilizer & activates 2x crop growth speed status (`goldenFertilizerStatus`).
 */
export const applyAttendanceStreakGoldenBonus = (
  state: SchoolFarmState,
  streakDays: number,
  dateStr: string = getTodayBangkokDate()
): { state: SchoolFarmState; granted: boolean } => {
  if (streakDays <= 5) {
    return { state, granted: false };
  }
  const existingDates = state.goldenStreakBonusDates || [];
  if (existingDates.includes(dateStr)) {
    const needsSpeedUpgrade = (state.goldenFertilizerStatus?.speedMultiplier || 1) < 2;
    if (!needsSpeedUpgrade) return { state, granted: false };
    return {
      granted: false,
      state: {
        ...state,
        goldenFertilizerStatus: {
          speedMultiplier: 2,
          unlockedByStreakDays: streakDays,
          grantedAt: new Date().toISOString(),
          reasonTh: `โบนัสเข้าเรียนต่อเนื่อง ${streakDays} วัน (โตไว ×2)`,
        },
        updatedAt: new Date().toISOString(),
      },
    };
  }

  return {
    granted: true,
    state: {
      ...state,
      fertilizer: state.fertilizer + 2,
      goldenStreakBonusDates: [...existingDates, dateStr],
      goldenFertilizerStatus: {
        speedMultiplier: 2,
        unlockedByStreakDays: streakDays,
        grantedAt: new Date().toISOString(),
        reasonTh: `โบนัสเข้าเรียนต่อเนื่อง ${streakDays} วัน (โตไว ×2)`,
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const isCropUnlocked = (
  cropId: CropId,
  state: SchoolFarmState,
  submittedHomeworkCount: number
): boolean => {
  const def = CROP_MAP[cropId];
  const { level } = getTownLevelFromXp(state.farmXp);
  if (level < def.unlockTownLevel) return false;
  if (def.minHomeworkCount && submittedHomeworkCount < def.minHomeworkCount && (state.seeds[cropId] || 0) === 0) {
    return false;
  }
  return true;
};

export const isBuildingUnlocked = (buildingId: BuildingId, state: SchoolFarmState): boolean => {
  const def = BUILDING_MAP[buildingId];
  const { level } = getTownLevelFromXp(state.farmXp);
  if (level >= def.unlockTownLevel) return true;
  return (state.unlockedBlueprints || []).includes(buildingId);
};

export const tillPlotTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile) return { state, ok: false, errorTh: 'ไม่พบแปลงที่เลือก' };
  if (!tile.unlocked) return { state, ok: false, errorTh: 'แปลงนี้ยังไม่ปลดล็อก' };
  if (tile.kind !== 'empty') return { state, ok: false, errorTh: 'ขุดได้เฉพาะพื้นที่ดินว่างเท่านั้น' };
  if (tile.tilled) return { state, ok: false, errorTh: 'แปลงนี้ขุดเตรียมดินไว้พร้อมปลูกแล้ว' };

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex ? { ...t, tilled: true } : t
  );
  return {
    ok: true,
    state: {
      ...state,
      farmXp: state.farmXp + 2,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const plantCropOnTile = (
  state: SchoolFarmState,
  tileIndex: number,
  cropId: CropId
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile) return { state, ok: false, errorTh: 'ไม่พบแปลงที่เลือก' };
  if (!tile.unlocked) return { state, ok: false, errorTh: 'แปลงนี้ยังไม่ปลดล็อก ต้องใช้ดาวเมืองปลดล็อกก่อน' };
  if (tile.kind === 'weed') return { state, ok: false, errorTh: 'มีวัชพืช/แมลงขึ้นอยู่ กรุณาปราบก่อนปลูก' };
  if (tile.kind !== 'empty') return { state, ok: false, errorTh: 'แปลงนี้ไม่ว่าง' };
  if ((state.seeds[cropId] || 0) <= 0) {
    return { state, ok: false, errorTh: 'เมล็ดพันธุ์หมด ซื้อเพิ่มที่ตลาดหรือส่งการบ้านเพื่อรับเมล็ดฟรี' };
  }

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          ...t,
          tilled: true,
          kind: 'crop' as const,
          cropId,
          growthProgress: 0,
          wateredToday: false,
          fertilized: false,
        }
      : t
  );
  return {
    ok: true,
    state: {
      ...state,
      seeds: { ...state.seeds, [cropId]: state.seeds[cropId] - 1 },
      tiles: nextTiles,
      farmXp: state.farmXp + 4,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const waterTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; matured?: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'crop' || !tile.cropId) {
    return { state, ok: false, errorTh: 'เลือกแปลงที่มีพืชปลูกอยู่เพื่อรดน้ำ' };
  }
  const def = CROP_MAP[tile.cropId];
  const progress = tile.growthProgress || 0;
  if (progress >= def.watersNeeded) {
    return { state, ok: false, errorTh: 'พืชนี้โตเต็มที่แล้ว พร้อมเก็บเกี่ยว!' };
  }
  if (state.water <= 0) {
    return { state, ok: false, errorTh: 'น้ำรดต้นไม้หมดแล้ว เช็กชื่อเข้าเรียนหรือตอบคำถามทบทวนเพื่อรับน้ำเพิ่ม' };
  }

  const isGoldenBoost = Boolean(
    tile.fertilized ||
      (tile.growthSpeedMultiplier || 1) >= 2 ||
      (state.goldenFertilizerStatus?.speedMultiplier || 1) >= 2
  );
  const growthStep = isGoldenBoost ? 2 : 1;
  const nextProgress = Math.min(def.watersNeeded, progress + growthStep);
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          ...t,
          growthProgress: nextProgress,
          wateredToday: true,
          growthSpeedMultiplier: isGoldenBoost ? 2 : t.growthSpeedMultiplier,
        }
      : t
  );
  return {
    ok: true,
    matured: nextProgress >= def.watersNeeded,
    state: {
      ...state,
      water: state.water - 1,
      tiles: nextTiles,
      farmXp: state.farmXp + (isGoldenBoost ? 8 : 5),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const applyDailyFertilizerTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; matured?: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'crop' || !tile.cropId) {
    return { state, ok: false, errorTh: 'เลือกแปลงที่กำลังปลูกพืชเพื่อใส่ปุ๋ยประจำวัน' };
  }
  const def = CROP_MAP[tile.cropId];
  const progress = tile.growthProgress || 0;
  if (progress >= def.watersNeeded) {
    return { state, ok: false, errorTh: 'พืชโตเต็มที่แล้ว เก็บเกี่ยวได้เลย!' };
  }
  if ((state.dailyFertilizer || 0) <= 0) {
    return { state, ok: false, errorTh: 'ปุ๋ยประจำวันหมด เช็กชื่อตรงเวลาเพื่อรับปุ๋ยเพิ่ม' };
  }

  const nextProgress = Math.min(def.watersNeeded, progress + 1);
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          ...t,
          growthProgress: nextProgress,
          wateredToday: true,
        }
      : t
  );
  return {
    ok: true,
    matured: nextProgress >= def.watersNeeded,
    state: {
      ...state,
      dailyFertilizer: (state.dailyFertilizer || 0) - 1,
      tiles: nextTiles,
      farmXp: state.farmXp + 7,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const fertilizeTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'crop' || !tile.cropId) {
    return { state, ok: false, errorTh: 'เลือกแปลงที่กำลังปลูกพืชเพื่อใส่ปุ๋ยทองคำ' };
  }
  const def = CROP_MAP[tile.cropId];
  if ((tile.growthProgress || 0) >= def.watersNeeded) {
    return { state, ok: false, errorTh: 'พืชโตเต็มที่แล้ว เก็บเกี่ยวได้เลย!' };
  }
  if (state.fertilizer <= 0) {
    return { state, ok: false, errorTh: 'ปุ๋ยทองคำหมด เช็กชื่อตรงเวลาต่อเนื่องหรือสร้างเรือนกระจกเพื่อรับปุ๋ยเพิ่ม' };
  }

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          ...t,
          growthProgress: def.watersNeeded,
          fertilized: true,
          growthSpeedMultiplier: 2,
          wateredToday: true,
        }
      : t
  );
  return {
    ok: true,
    state: {
      ...state,
      fertilizer: state.fertilizer - 1,
      goldenFertilizerStatus: state.goldenFertilizerStatus || {
        speedMultiplier: 2,
        unlockedByStreakDays: 0,
        grantedAt: new Date().toISOString(),
        reasonTh: 'เปิดใช้งานปุ๋ยทองคำเร่งโต 2 เท่า',
      },
      tiles: nextTiles,
      farmXp: state.farmXp + 10,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const harvestTile = (
  state: SchoolFarmState,
  tileIndex: number
): {
  state: SchoolFarmState;
  ok: boolean;
  cropId?: CropId;
  harvestedQty?: number;
  xpEarned?: number;
  errorTh?: string;
} => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'crop' || !tile.cropId) {
    return { state, ok: false, errorTh: 'ไม่มีพืชพร้อมเก็บเกี่ยวในแปลงนี้' };
  }
  const def = CROP_MAP[tile.cropId];
  if ((tile.growthProgress || 0) < def.watersNeeded) {
    return {
      state,
      ok: false,
      errorTh: `${def.nameTh} ยังโตไม่เต็มที่ (ต้องการรดน้ำอีก ${def.watersNeeded - (tile.growthProgress || 0)} ครั้ง)`,
    };
  }

  const harvestedQty = tile.fertilized ? 2 : 1;
  const cropId = tile.cropId;
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          index: t.index,
          row: t.row,
          col: t.col,
          unlocked: t.unlocked,
          tilled: true,
          kind: 'empty' as const,
        }
      : t
  );

  return {
    ok: true,
    cropId,
    harvestedQty,
    xpEarned: def.xpReward,
    state: {
      ...state,
      barn: {
        ...state.barn,
        [cropId]: (state.barn[cropId] || 0) + harvestedQty,
      },
      tiles: nextTiles,
      farmXp: state.farmXp + def.xpReward,
      totalHarvested: state.totalHarvested + harvestedQty,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const clearWeedOnTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'weed') {
    return { state, ok: false, errorTh: 'แปลงนี้ไม่มีวัชพืชหรือแมลง' };
  }
  if (state.water <= 0) {
    return { state, ok: false, errorTh: 'ต้องใช้น้ำ 1 ถังในการล้างวัชพืชและฟื้นฟูดิน' };
  }
  const nextResolved = tile.weedSourceId
    ? Array.from(new Set([...state.resolvedDemeritIds, tile.weedSourceId]))
    : state.resolvedDemeritIds;

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          index: t.index,
          row: t.row,
          col: t.col,
          unlocked: t.unlocked,
          tilled: true,
          kind: 'empty' as const,
        }
      : t
  );

  return {
    ok: true,
    state: {
      ...state,
      water: state.water - 1,
      farmXp: state.farmXp + 8,
      resolvedDemeritIds: nextResolved,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const unlockPlotTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; costStars?: number; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile) return { state, ok: false, errorTh: 'ไม่พบแปลงนี้' };
  if (tile.unlocked) return { state, ok: false, errorTh: 'แปลงนี้ปลดล็อกแล้ว' };

  const unlockedCount = state.tiles.filter((t) => t.unlocked).length;
  const costStars = getPlotUnlockStarCost(unlockedCount);
  if (state.townStars < costStars) {
    return {
      state,
      ok: false,
      errorTh: `ต้องใช้ดาวเมือง ${costStars} ดวง (ทำคะแนนความประพฤติหรือส่งออเดอร์ตลาดเพิ่ม)`,
    };
  }

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex ? { ...t, unlocked: true, tilled: false } : t
  );

  return {
    ok: true,
    costStars,
    state: {
      ...state,
      townStars: state.townStars - costStars,
      farmXp: state.farmXp + 18,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const expandFarmGridTo8x8 = (
  state: SchoolFarmState
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (getFarmGridSize(state) >= 8) {
    return { state, ok: false, errorTh: 'ฟาร์มของคุณขยายเป็นขนาดใหญ่ 8×8 แล้ว' };
  }
  const { level } = getTownLevelFromXp(state.farmXp);
  if (level < 2) {
    return { state, ok: false, errorTh: 'ต้องพัฒนาเมืองถึง Lv.2 ขึ้นไปก่อนจึงจะขยายแผนที่เป็น 8×8 ได้' };
  }
  if (state.townStars < 4) {
    return { state, ok: false, errorTh: 'ต้องใช้ดาวพัฒนาเมือง 4 ดวง (⭐) ในการขยายเขตเมือง 8×8' };
  }

  const oldMap = new Map<string, FarmTile>();
  for (const tile of state.tiles) {
    oldMap.set(`${tile.row}:${tile.col}`, tile);
  }

  const nextTiles: FarmTile[] = [];
  for (let row = 0; row < EXPANDED_FARM_GRID_SIZE; row += 1) {
    for (let col = 0; col < EXPANDED_FARM_GRID_SIZE; col += 1) {
      const index = row * EXPANDED_FARM_GRID_SIZE + col;
      const existing = oldMap.get(`${row - 1}:${col - 1}`);
      if (existing) {
        nextTiles.push({
          ...existing,
          index,
          row,
          col,
        });
      } else {
        nextTiles.push({
          index,
          row,
          col,
          unlocked: false,
          tilled: false,
          kind: 'empty',
        });
      }
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      gridSize: 8,
      townStars: state.townStars - 4,
      farmXp: state.farmXp + 50,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const constructBuildingOnTile = (
  state: SchoolFarmState,
  tileIndex: number,
  buildingId: BuildingId
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile) return { state, ok: false, errorTh: 'ไม่พบแปลงที่เลือก' };
  if (!tile.unlocked) return { state, ok: false, errorTh: 'กรุณาปลดล็อกพื้นที่ก่อนก่อสร้าง' };
  if (tile.kind !== 'empty') return { state, ok: false, errorTh: 'กรุณาเลือกพื้นที่ว่างในการก่อสร้าง' };

  const def = BUILDING_MAP[buildingId];
  if (!isBuildingUnlocked(buildingId, state)) {
    return { state, ok: false, errorTh: `ต้องมีระดับเมือง Lv.${def.unlockTownLevel} หรือปลดล็อกพิมพ์เขียวจากการส่งการบ้าน` };
  }
  if (state.coins < def.coinCost) {
    return { state, ok: false, errorTh: `ต้องใช้ ${def.coinCost} เหรียญฟาร์ม` };
  }
  if (state.townStars < def.starCost) {
    return { state, ok: false, errorTh: `ต้องใช้ดาวเมือง ${def.starCost} ดวง` };
  }

  const today = getTodayBangkokDate();
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          ...t,
          kind: 'building' as const,
          buildingId,
          buildingLevel: 1,
          lastCollectedDate: def.dailyCoins > 0 || def.dailyFertilizer ? '' : today,
        }
      : t
  );

  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - def.coinCost,
      townStars: state.townStars - def.starCost,
      farmXp: state.farmXp + (def.category === 'decor' ? 12 : 45),
      tiles: nextTiles,
      updatedAt: `${today}T${new Date().toISOString().slice(11)}`,
    },
  };
};

export const upgradeBuildingOnTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; newLevel?: number; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'building' || !tile.buildingId) {
    return { state, ok: false, errorTh: 'ไม่พบสิ่งปลูกสร้างในช่องนี้' };
  }
  const def = BUILDING_MAP[tile.buildingId];
  const currentLevel = tile.buildingLevel || 1;
  if (currentLevel >= def.maxLevel) {
    return { state, ok: false, errorTh: `${def.nameTh} อัปเกรดถึงระดับสูงสุด (Lv.${def.maxLevel}) แล้ว` };
  }

  const { coinCost, starCost } = getBuildingUpgradeCost(tile.buildingId, currentLevel);
  if (state.coins < coinCost) {
    return { state, ok: false, errorTh: `ต้องการ ${coinCost} เหรียญฟาร์มเพื่ออัปเกรด` };
  }
  if (state.townStars < starCost) {
    return { state, ok: false, errorTh: `ต้องการดาวเมือง ${starCost} ดวง (⭐) เพื่ออัปเกรด` };
  }

  const newLevel = currentLevel + 1;
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex ? { ...t, buildingLevel: newLevel } : t
  );

  return {
    ok: true,
    newLevel,
    state: {
      ...state,
      coins: state.coins - coinCost,
      townStars: state.townStars - starCost,
      farmXp: state.farmXp + 35 * newLevel,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const removeBuildingOnTile = (
  state: SchoolFarmState,
  tileIndex: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'building' || !tile.buildingId) {
    return { state, ok: false, errorTh: 'ไม่พบสิ่งปลูกสร้างในช่องนี้' };
  }
  const def = BUILDING_MAP[tile.buildingId];
  const refundCoins = Math.round(def.coinCost * 0.4);
  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex
      ? {
          index: t.index,
          row: t.row,
          col: t.col,
          unlocked: t.unlocked,
          tilled: false,
          kind: 'empty' as const,
        }
      : t
  );
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins + refundCoins,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const collectBuildingYield = (
  state: SchoolFarmState,
  tileIndex: number,
  todayDate: string = getTodayBangkokDate()
): { state: SchoolFarmState; ok: boolean; coinsEarned: number; fertilizerEarned: number; errorTh?: string } => {
  const tile = state.tiles[tileIndex];
  if (!tile || tile.kind !== 'building' || !tile.buildingId) {
    return { state, ok: false, coinsEarned: 0, fertilizerEarned: 0, errorTh: 'ไม่พบสิ่งปลูกสร้างในช่องนี้' };
  }
  const def = BUILDING_MAP[tile.buildingId];
  if (def.dailyCoins <= 0 && !def.dailyFertilizer) {
    return { state, ok: false, coinsEarned: 0, fertilizerEarned: 0, errorTh: `${def.nameTh} เป็นสิ่งปลูกสร้างตกแต่งเมือง` };
  }
  if (tile.lastCollectedDate === todayDate) {
    return { state, ok: false, coinsEarned: 0, fertilizerEarned: 0, errorTh: 'เก็บผลผลิตของวันนี้ไปแล้ว รอรับใหม่พรุ่งนี้นะ' };
  }

  const lvlMult = tile.buildingLevel || 1;
  const coinsEarned = def.dailyCoins * lvlMult;
  const fertilizerEarned = (def.dailyFertilizer || 0) * lvlMult;

  const nextTiles = state.tiles.map((t, idx) =>
    idx === tileIndex ? { ...t, lastCollectedDate: todayDate } : t
  );

  return {
    ok: true,
    coinsEarned,
    fertilizerEarned,
    state: {
      ...state,
      coins: state.coins + coinsEarned,
      fertilizer: state.fertilizer + fertilizerEarned,
      farmXp: state.farmXp + 15,
      tiles: nextTiles,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const craftProductOnFarm = (
  state: SchoolFarmState,
  productId: ProductId
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const prod = PRODUCT_MAP[productId];
  const hasBuilding = state.tiles.some(
    (t) => t.kind === 'building' && t.buildingId === prod.sourceBuildingId
  );
  if (!hasBuilding) {
    return {
      state,
      ok: false,
      errorTh: `ต้องสร้าง ${BUILDING_MAP[prod.sourceBuildingId].nameTh} บนฟาร์มก่อนจึงจะผลิตได้`,
    };
  }

  const nextBarn = { ...state.barn };
  const nextGoods = { ...(state.goods || emptyProductsRecord()) };

  for (const ing of prod.ingredients) {
    if (ing.kind === 'crop') {
      const cropId = ing.id as CropId;
      if ((nextBarn[cropId] || 0) < ing.qty) {
        return {
          state,
          ok: false,
          errorTh: `ต้องใช้ ${CROP_MAP[cropId].nameTh} ${ing.qty} ชิ้น (มี ${nextBarn[cropId] || 0})`,
        };
      }
      nextBarn[cropId] -= ing.qty;
    } else {
      const pid = ing.id as ProductId;
      if ((nextGoods[pid] || 0) < ing.qty) {
        return {
          state,
          ok: false,
          errorTh: `ต้องใช้ ${PRODUCT_MAP[pid].nameTh} ${ing.qty} ชิ้น (มี ${nextGoods[pid] || 0})`,
        };
      }
      nextGoods[pid] -= ing.qty;
    }
  }

  nextGoods[productId] = (nextGoods[productId] || 0) + 1;

  return {
    ok: true,
    state: {
      ...state,
      barn: nextBarn,
      goods: nextGoods,
      farmXp: state.farmXp + prod.xpReward,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const getBuildingMaxQueueSlots = (state: SchoolFarmState, buildingId: BuildingId): number => {
  const bestLevel = state.tiles.reduce((maxLv, t) => {
    if (t.kind === 'building' && t.buildingId === buildingId) {
      return Math.max(maxLv, t.buildingLevel || 1);
    }
    return maxLv;
  }, 0);
  if (bestLevel <= 0) return 0;
  return 2 + bestLevel; // Lv.1 = 3 slots, Lv.2 = 4 slots, Lv.3 = 5 slots
};

export const enqueueProductionJob = (
  state: SchoolFarmState,
  productId: ProductId,
  nowMs: number = Date.now()
): { state: SchoolFarmState; ok: boolean; job?: ProductionQueueJob; errorTh?: string } => {
  const prod = PRODUCT_MAP[productId];
  const buildingTiles = state.tiles.filter(
    (t) => t.kind === 'building' && t.buildingId === prod.sourceBuildingId
  );
  if (buildingTiles.length === 0) {
    return {
      state,
      ok: false,
      errorTh: `ต้องสร้าง ${BUILDING_MAP[prod.sourceBuildingId].nameTh} บนฟาร์มก่อนจึงจะผลิตได้`,
    };
  }

  const queue = state.productionQueue || [];
  const buildingJobs = queue.filter((j) => j.buildingId === prod.sourceBuildingId);
  const maxSlots = getBuildingMaxQueueSlots(state, prod.sourceBuildingId);
  if (buildingJobs.length >= maxSlots) {
    return {
      state,
      ok: false,
      errorTh: `คิวผลิตของ${BUILDING_MAP[prod.sourceBuildingId].nameTh} เต็มแล้ว (${maxSlots}/${maxSlots} ช่อง)`,
    };
  }

  const nextBarn = { ...state.barn };
  const nextGoods = { ...(state.goods || emptyProductsRecord()) };

  for (const ing of prod.ingredients) {
    if (ing.kind === 'crop') {
      const cropId = ing.id as CropId;
      if ((nextBarn[cropId] || 0) < ing.qty) {
        return {
          state,
          ok: false,
          errorTh: `ต้องใช้ ${CROP_MAP[cropId].nameTh} ${ing.qty} ชิ้น (มี ${nextBarn[cropId] || 0})`,
        };
      }
      nextBarn[cropId] -= ing.qty;
    } else {
      const pid = ing.id as ProductId;
      if ((nextGoods[pid] || 0) < ing.qty) {
        return {
          state,
          ok: false,
          errorTh: `ต้องใช้ ${PRODUCT_MAP[pid].nameTh} ${ing.qty} ชิ้น (มี ${nextGoods[pid] || 0})`,
        };
      }
      nextGoods[pid] -= ing.qty;
    }
  }

  const bestLevel = buildingTiles.reduce((mx, t) => Math.max(mx, t.buildingLevel || 1), 1);
  const speedDivisor = 1 + (bestLevel - 1) * 0.25;
  const durationMs = Math.max(3000, Math.round((prod.craftTimeSec * 1000) / speedDivisor));
  const lastBuildingReady = buildingJobs.reduce((mx, j) => Math.max(mx, j.readyAtMs), nowMs);
  const startedAtMs = Math.max(nowMs, lastBuildingReady);
  const job: ProductionQueueJob = {
    id: `job-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    buildingId: prod.sourceBuildingId,
    productId,
    startedAtMs,
    readyAtMs: startedAtMs + durationMs,
  };

  return {
    ok: true,
    job,
    state: {
      ...state,
      barn: nextBarn,
      goods: nextGoods,
      productionQueue: [...queue, job],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const collectReadyProductionJob = (
  state: SchoolFarmState,
  jobId: string,
  nowMs: number = Date.now()
): { state: SchoolFarmState; ok: boolean; productId?: ProductId; errorTh?: string } => {
  const queue = state.productionQueue || [];
  const job = queue.find((j) => j.id === jobId);
  if (!job) return { state, ok: false, errorTh: 'ไม่พบรายการผลิตนี้' };
  if (nowMs < job.readyAtMs) {
    const remainSec = Math.ceil((job.readyAtMs - nowMs) / 1000);
    return { state, ok: false, errorTh: `กำลังผลิต เหลืออีก ${remainSec} วินาที` };
  }
  const prod = PRODUCT_MAP[job.productId];
  const nextGoods = {
    ...(state.goods || emptyProductsRecord()),
    [job.productId]: (state.goods?.[job.productId] || 0) + 1,
  };
  return {
    ok: true,
    productId: job.productId,
    state: {
      ...state,
      goods: nextGoods,
      farmXp: state.farmXp + prod.xpReward,
      productionQueue: queue.filter((j) => j.id !== jobId),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const collectAllReadyForBuilding = (
  state: SchoolFarmState,
  buildingId: BuildingId,
  nowMs: number = Date.now()
): { state: SchoolFarmState; collectedCount: number; xpEarned: number } => {
  const queue = state.productionQueue || [];
  const readyJobs = queue.filter((j) => j.buildingId === buildingId && nowMs >= j.readyAtMs);
  if (readyJobs.length === 0) return { state, collectedCount: 0, xpEarned: 0 };

  const readyIds = new Set(readyJobs.map((j) => j.id));
  const nextGoods = { ...(state.goods || emptyProductsRecord()) };
  let xpEarned = 0;
  for (const job of readyJobs) {
    nextGoods[job.productId] = (nextGoods[job.productId] || 0) + 1;
    xpEarned += PRODUCT_MAP[job.productId]?.xpReward || 15;
  }

  return {
    collectedCount: readyJobs.length,
    xpEarned,
    state: {
      ...state,
      goods: nextGoods,
      farmXp: state.farmXp + xpEarned,
      productionQueue: queue.filter((j) => !readyIds.has(j.id)),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const speedUpProductionJob = (
  state: SchoolFarmState,
  jobId: string,
  coinCost = 10
): { state: SchoolFarmState; ok: boolean; productId?: ProductId; errorTh?: string } => {
  const queue = state.productionQueue || [];
  const job = queue.find((j) => j.id === jobId);
  if (!job) return { state, ok: false, errorTh: 'ไม่พบรายการผลิตนี้' };
  if (state.coins < coinCost) {
    return { state, ok: false, errorTh: `เหรียญไม่พอเร่งผลิต (ต้องการ ${coinCost}🪙)` };
  }
  const prod = PRODUCT_MAP[job.productId];
  const nextGoods = {
    ...(state.goods || emptyProductsRecord()),
    [job.productId]: (state.goods?.[job.productId] || 0) + 1,
  };
  return {
    ok: true,
    productId: job.productId,
    state: {
      ...state,
      coins: state.coins - coinCost,
      goods: nextGoods,
      farmXp: state.farmXp + prod.xpReward,
      productionQueue: queue.filter((j) => j.id !== jobId),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const getNpcDailyQuotaStatus = (
  state: SchoolFarmState,
  npcId: VisitorRequest['npcId'],
  todayDate: string = getTodayBangkokDate(),
  limit = 3
): { limit: number; servedToday: number; remaining: number } => {
  const quotaState =
    state.visitorDailyQuotas?.date === todayDate
      ? state.visitorDailyQuotas.servedByNpc || {}
      : {};
  const servedToday = quotaState[npcId] || 0;
  return {
    limit,
    servedToday,
    remaining: Math.max(0, limit - servedToday),
  };
};

export interface FarmCareerAlignmentOptions {
  alignedFarmCareerIds?: CareerPathId[];
  careerTitleTh?: string;
}

export const fulfillVisitorRequest = (
  state: SchoolFarmState,
  visitorId: string,
  todayDate: string = getTodayBangkokDate(),
  alignment?: FarmCareerAlignmentOptions
): {
  state: SchoolFarmState;
  ok: boolean;
  visitor?: VisitorRequest;
  bonusCoins?: number;
  bonusXp?: number;
  errorTh?: string;
} => {
  const visitor = (state.visitorQueue || []).find((v) => v.id === visitorId);
  if (!visitor) return { state, ok: false, errorTh: 'ไม่พบผู้มาเยือนนี้' };

  const quotaLimit = visitor.dailyQuotaLimit || 3;
  const quotaStatus = getNpcDailyQuotaStatus(state, visitor.npcId, todayDate, quotaLimit);
  if (quotaStatus.remaining <= 0) {
    return {
      state,
      ok: false,
      errorTh: `${visitor.nameTh.split(' ')[0]} รับซื้อครบโควตาวันนี้แล้ว (${quotaLimit}/${quotaLimit}) กด "คนถัดไป" หรือรอพรุ่งนี้`,
    };
  }

  const nextBarn = { ...state.barn };
  const nextGoods = { ...(state.goods || emptyProductsRecord()) };

  if (visitor.itemKind === 'crop') {
    const cid = visitor.itemId as CropId;
    if ((nextBarn[cid] || 0) < visitor.quantity) {
      return {
        state,
        ok: false,
        errorTh: `ต้องการ ${CROP_MAP[cid].nameTh} ${visitor.quantity} ชิ้น (มี ${nextBarn[cid] || 0})`,
      };
    }
    nextBarn[cid] -= visitor.quantity;
  } else {
    const pid = visitor.itemId as ProductId;
    if ((nextGoods[pid] || 0) < visitor.quantity) {
      return {
        state,
        ok: false,
        errorTh: `ต้องการ ${PRODUCT_MAP[pid].nameTh} ${visitor.quantity} ชิ้น (มี ${nextGoods[pid] || 0})`,
      };
    }
    nextGoods[pid] -= visitor.quantity;
  }

  const isCareerAligned = Boolean(
    state.activeCareerId && alignment?.alignedFarmCareerIds?.includes(state.activeCareerId)
  );
  const bonusCoins = isCareerAligned ? Math.max(5, Math.round(visitor.rewardCoins * 0.15)) : 0;
  const bonusXp = isCareerAligned ? Math.max(2, Math.round(visitor.rewardXp * 0.2)) : 0;
  const totalCoins = visitor.rewardCoins + bonusCoins;
  const totalXp = visitor.rewardXp + bonusXp;

  const nextServedMap = {
    ...(state.visitorDailyQuotas?.date === todayDate ? state.visitorDailyQuotas.servedByNpc : {}),
    [visitor.npcId]: quotaStatus.servedToday + 1,
  };

  const { level } = getTownLevelFromXp(state.farmXp + totalXp);
  const replacement = createVisitorRequests(level, state.totalOrdersCompleted + state.visitorQueue.length + 1)[0];

  return {
    ok: true,
    visitor,
    bonusCoins,
    bonusXp,
    state: {
      ...state,
      coins: state.coins + totalCoins,
      farmXp: state.farmXp + totalXp,
      barn: nextBarn,
      goods: nextGoods,
      totalOrdersCompleted: state.totalOrdersCompleted + 1,
      visitorDailyQuotas: {
        date: todayDate,
        servedByNpc: nextServedMap,
      },
      visitorQueue: state.visitorQueue.map((v) => (v.id === visitorId ? replacement : v)),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const dismissVisitorRequest = (
  state: SchoolFarmState,
  visitorId: string
): SchoolFarmState => {
  const { level } = getTownLevelFromXp(state.farmXp);
  const replacement = createVisitorRequests(level, Math.floor(Math.random() * 10) + state.totalOrdersCompleted + 1)[0];
  return {
    ...state,
    visitorQueue: (state.visitorQueue || []).map((v) => (v.id === visitorId ? replacement : v)),
    updatedAt: new Date().toISOString(),
  };
};

export const convertFarmCoinsToGems = (
  state: SchoolFarmState,
  coinCost: number,
  gemGain: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (coinCost <= 0 || gemGain <= 0) {
    return { state, ok: false, errorTh: 'จำนวนแลกเปลี่ยนไม่ถูกต้อง' };
  }
  if (state.coins < coinCost) {
    return { state, ok: false, errorTh: `เหรียญฟาร์มไม่พอ (ต้องการ ${coinCost}🪙)` };
  }
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - coinCost,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const listItemInRoadsideShop = (
  state: SchoolFarmState,
  itemKind: 'crop' | 'product',
  itemId: CropId | ProductId,
  quantity: number,
  priceCoins: number
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (quantity <= 0 || priceCoins <= 0) {
    return { state, ok: false, errorTh: 'จำนวนและราคาต้องมากกว่า 0' };
  }
  const activeListings = (state.roadsideShop || []).filter((l) => !l.sold);
  if (activeListings.length >= 6) {
    return { state, ok: false, errorTh: 'แผงร้านค้าริมทางเต็มแล้ว (วางขายได้สูงสุด 6 ช่อง)' };
  }

  const nextBarn = { ...state.barn };
  const nextGoods = { ...(state.goods || emptyProductsRecord()) };
  if (itemKind === 'crop') {
    const cid = itemId as CropId;
    if ((nextBarn[cid] || 0) < quantity) {
      return { state, ok: false, errorTh: 'ผลผลิตในโรงนาไม่พอ' };
    }
    nextBarn[cid] -= quantity;
  } else {
    const pid = itemId as ProductId;
    if ((nextGoods[pid] || 0) < quantity) {
      return { state, ok: false, errorTh: 'สินค้าแปรรูปในคลังไม่พอ' };
    }
    nextGoods[pid] -= quantity;
  }

  const listing: RoadsideListing = {
    id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    itemKind,
    itemId,
    quantity,
    priceCoins,
    sold: false,
  };

  return {
    ok: true,
    state: {
      ...state,
      barn: nextBarn,
      goods: nextGoods,
      roadsideShop: [listing, ...(state.roadsideShop || []).slice(0, 9)],
      updatedAt: new Date().toISOString(),
    },
  };
};

export const buyFromNeighborRoadsideShop = (
  buyerState: SchoolFarmState,
  sellerState: SchoolFarmState,
  listingId: string
): {
  buyerState: SchoolFarmState;
  sellerState: SchoolFarmState;
  ok: boolean;
  errorTh?: string;
} => {
  if (buyerState.userId === sellerState.userId) {
    return { buyerState, sellerState, ok: false, errorTh: 'ไม่สามารถซื้อสินค้าจากร้านของตัวเองได้' };
  }
  const listing = (sellerState.roadsideShop || []).find((l) => l.id === listingId && !l.sold);
  if (!listing) {
    return { buyerState, sellerState, ok: false, errorTh: 'สินค้ารายการนี้ถูกซื้อไปแล้ว' };
  }
  if (buyerState.coins < listing.priceCoins) {
    return { buyerState, sellerState, ok: false, errorTh: `เหรียญฟาร์มไม่พอ (ต้องการ ${listing.priceCoins}🪙)` };
  }

  const nextBuyerBarn = { ...buyerState.barn };
  const nextBuyerGoods = { ...(buyerState.goods || emptyProductsRecord()) };
  if (listing.itemKind === 'crop') {
    const cid = listing.itemId as CropId;
    nextBuyerBarn[cid] = (nextBuyerBarn[cid] || 0) + listing.quantity;
  } else {
    const pid = listing.itemId as ProductId;
    nextBuyerGoods[pid] = (nextBuyerGoods[pid] || 0) + listing.quantity;
  }

  return {
    ok: true,
    buyerState: {
      ...buyerState,
      coins: buyerState.coins - listing.priceCoins,
      barn: nextBuyerBarn,
      goods: nextBuyerGoods,
      farmXp: buyerState.farmXp + 8,
      updatedAt: new Date().toISOString(),
    },
    sellerState: {
      ...sellerState,
      coins: sellerState.coins + listing.priceCoins,
      roadsideShop: sellerState.roadsideShop.map((l) =>
        l.id === listingId ? { ...l, sold: true, buyerName: buyerState.ownerName } : l
      ),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const getCropSellMultiplier = (
  state: SchoolFarmState,
  alignment?: FarmCareerAlignmentOptions
): number => {
  const buildingBonus = state.tiles.reduce((sum, t) => {
    if (t.kind === 'building' && t.buildingId === 'windmill_bakery') {
      return sum + 0.2 * (t.buildingLevel || 1);
    }
    if (t.kind === 'building' && t.buildingId === 'digital_hub') {
      return sum + 0.12 * (t.buildingLevel || 1);
    }
    return sum;
  }, 0);
  const careerBonus =
    state.activeCareerId === 'agri_farmer' || state.activeCareerId === 'digital_merchant' ? 0.1 : 0;
  const aiAlignBonus =
    state.activeCareerId && alignment?.alignedFarmCareerIds?.includes(state.activeCareerId)
      ? 0.15
      : 0;
  return 1 + buildingBonus + careerBonus + aiAlignBonus;
};

export const buySeedPack = (
  state: SchoolFarmState,
  cropId: CropId,
  quantity = 1
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const def = CROP_MAP[cropId];
  const totalCost = def.seedCost * quantity;
  if (state.coins < totalCost) {
    return { state, ok: false, errorTh: `เหรียญฟาร์มไม่พอ (ต้องการ ${totalCost} เหรียญ)` };
  }
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - totalCost,
      seeds: {
        ...state.seeds,
        [cropId]: (state.seeds[cropId] || 0) + quantity,
      },
      updatedAt: new Date().toISOString(),
    },
  };
};

export const sellCropFromBarn = (
  state: SchoolFarmState,
  cropId: CropId,
  quantity = 1,
  alignment?: FarmCareerAlignmentOptions
): { state: SchoolFarmState; ok: boolean; coinsEarned: number; errorTh?: string } => {
  const owned = state.barn[cropId] || 0;
  if (owned < quantity) {
    return { state, ok: false, coinsEarned: 0, errorTh: 'ผลผลิตในยุ้งฉางไม่พอ' };
  }
  const def = CROP_MAP[cropId];
  const mult = getCropSellMultiplier(state, alignment);
  const coinsEarned = Math.round(def.sellPrice * quantity * mult);
  return {
    ok: true,
    coinsEarned,
    state: {
      ...state,
      coins: state.coins + coinsEarned,
      barn: {
        ...state.barn,
        [cropId]: owned - quantity,
      },
      farmXp: state.farmXp + 6 * quantity,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const fulfillMarketOrder = (
  state: SchoolFarmState,
  orderId: string,
  alignment?: FarmCareerAlignmentOptions
): {
  state: SchoolFarmState;
  ok: boolean;
  order?: MarketOrder;
  bonusCoins?: number;
  bonusXp?: number;
  errorTh?: string;
} => {
  const order = state.marketOrders.find((o) => o.id === orderId);
  if (!order) return { state, ok: false, errorTh: 'ไม่พบออเดอร์นี้' };
  const ownedCrop = state.barn[order.cropId] || 0;
  if (ownedCrop < order.quantity) {
    return {
      state,
      ok: false,
      errorTh: `ต้องการ${CROP_MAP[order.cropId].nameTh} ${order.quantity} ชิ้น (มีอยู่ ${ownedCrop} ชิ้น)`,
    };
  }

  const nextGoods = { ...(state.goods || emptyProductsRecord()) };
  if (order.productId && order.productQty) {
    const ownedProd = nextGoods[order.productId] || 0;
    if (ownedProd < order.productQty) {
      return {
        state,
        ok: false,
        errorTh: `ต้องการ ${PRODUCT_MAP[order.productId].nameTh} ${order.productQty} ชิ้น (มีอยู่ ${ownedProd} ชิ้น)`,
      };
    }
    nextGoods[order.productId] = ownedProd - order.productQty;
  }

  const isCareerAligned = Boolean(
    state.activeCareerId && alignment?.alignedFarmCareerIds?.includes(state.activeCareerId)
  );
  const bonusCoins = isCareerAligned ? Math.max(8, Math.round(order.rewardCoins * 0.15)) : 0;
  const bonusXp = isCareerAligned ? Math.max(3, Math.round(order.rewardXp * 0.2)) : 0;
  const totalCoins = order.rewardCoins + bonusCoins;
  const totalXp = order.rewardXp + bonusXp;

  const { level } = getTownLevelFromXp(state.farmXp + totalXp);
  const freshReplacements = createMarketOrders(level, state.totalOrdersCompleted + 1);
  const nextOrders = state.marketOrders.map((o) => (o.id === orderId ? freshReplacements[0] : o));

  return {
    ok: true,
    order,
    bonusCoins,
    bonusXp,
    state: {
      ...state,
      coins: state.coins + totalCoins,
      farmXp: state.farmXp + totalXp,
      townStars: state.townStars + 1,
      totalOrdersCompleted: state.totalOrdersCompleted + 1,
      barn: {
        ...state.barn,
        [order.cropId]: ownedCrop - order.quantity,
      },
      goods: nextGoods,
      marketOrders: nextOrders,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const applyQuizBoostReward = (
  state: SchoolFarmState,
  todayDate: string = getTodayBangkokDate()
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  const countToday = state.lastQuizBoostDate === todayDate ? state.quizBoostCountToday : 0;
  if (countToday >= 3) {
    return { state, ok: false, errorTh: 'วันนี้รับโบนัสทบทวนความรู้ครบ 3 ครั้งแล้ว กลับมาใหม่พรุ่งนี้นะ!' };
  }
  return {
    ok: true,
    state: {
      ...state,
      water: state.water + 2,
      fertilizer: state.fertilizer + 1,
      coins: state.coins + 18,
      farmXp: state.farmXp + 15,
      lastQuizBoostDate: todayDate,
      quizBoostCountToday: countToday + 1,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const helpNeighborFarm = (
  helperState: SchoolFarmState,
  neighborState: SchoolFarmState,
  todayDate: string = getTodayBangkokDate(),
  targetTileIndex?: number
): {
  helperState: SchoolFarmState;
  neighborState: SchoolFarmState;
  ok: boolean;
  wateredCropTile?: boolean;
  errorTh?: string;
} => {
  if (helperState.userId === neighborState.userId) {
    return { helperState, neighborState, ok: false, errorTh: 'ไม่สามารถช่วยรดน้ำฟาร์มตัวเองซ้ำได้' };
  }
  if (helperState.helpedNeighborDates[neighborState.userId] === todayDate) {
    return { helperState, neighborState, ok: false, errorTh: 'วันนี้คุณช่วยรดน้ำฟาร์มของเพื่อนคนนี้แล้ว' };
  }

  let wateredCropTile = false;
  const nextNeighborTiles = neighborState.tiles.map((t, idx) => {
    if (
      targetTileIndex !== undefined &&
      idx === targetTileIndex &&
      t.kind === 'crop' &&
      t.cropId &&
      (t.growthProgress || 0) < CROP_MAP[t.cropId].watersNeeded
    ) {
      wateredCropTile = true;
      return {
        ...t,
        growthProgress: Math.min(CROP_MAP[t.cropId].watersNeeded, (t.growthProgress || 0) + 1),
        wateredToday: true,
      };
    }
    return t;
  });

  return {
    ok: true,
    wateredCropTile,
    helperState: {
      ...helperState,
      coins: helperState.coins + 15,
      farmXp: helperState.farmXp + 12,
      helpedNeighborDates: {
        ...helperState.helpedNeighborDates,
        [neighborState.userId]: todayDate,
      },
      updatedAt: new Date().toISOString(),
    },
    neighborState: {
      ...neighborState,
      water: neighborState.water + 2,
      coins: neighborState.coins + 10,
      tiles: nextNeighborTiles,
      helpReceivedDates: Array.from(new Set([...neighborState.helpReceivedDates, todayDate])),
      updatedAt: new Date().toISOString(),
    },
  };
};

export const grantTeacherBonusToFarm = (
  targetState: SchoolFarmState,
  bonus: { water?: number; fertilizer?: number; stars?: number; coins?: number }
): SchoolFarmState => {
  return {
    ...targetState,
    water: targetState.water + (bonus.water || 0),
    fertilizer: targetState.fertilizer + (bonus.fertilizer || 0),
    townStars: targetState.townStars + (bonus.stars || 0),
    coins: targetState.coins + (bonus.coins || 0),
    updatedAt: new Date().toISOString(),
  };
};

export const updateFarmOwnerCharacter = (
  state: SchoolFarmState,
  patch: Partial<FarmOwnerCharacter>
): SchoolFarmState => {
  return {
    ...state,
    ownerCharacter: {
      ...(state.ownerCharacter || DEFAULT_FARM_OWNER_CHARACTER),
      ...patch,
    },
    updatedAt: new Date().toISOString(),
  };
};

export interface LuckyWheelSlot {
  id: string;
  labelTh: string;
  color: string;
  rewardKind: 'coins' | 'water' | 'fertilizer' | 'seed' | 'stars' | 'xp';
  cropId?: CropId;
  amount: number;
}

export const LUCKY_WHEEL_REWARDS: LuckyWheelSlot[] = [
  { id: 'w-coins-80', labelTh: '+80 เหรียญ', color: '#facc15', rewardKind: 'coins', amount: 80 },
  { id: 'w-water-3', labelTh: '+3 บัวรดน้ำ', color: '#38bdf8', rewardKind: 'water', amount: 3 },
  { id: 'w-fert-2', labelTh: '+2 ปุ๋ยทอง', color: '#f59e0b', rewardKind: 'fertilizer', amount: 2 },
  { id: 'w-corn-4', labelTh: '+4 เมล็ดข้าวโพด', color: '#84cc16', rewardKind: 'seed', cropId: 'corn', amount: 4 },
  { id: 'w-stars-2', labelTh: '+2 ดาวเมือง', color: '#a855f7', rewardKind: 'stars', amount: 2 },
  { id: 'w-coins-150', labelTh: 'แจ็กพอต +150🪙', color: '#ef4444', rewardKind: 'coins', amount: 150 },
  { id: 'w-straw-2', labelTh: '+2 สตรอว์เบอร์รี', color: '#fb7185', rewardKind: 'seed', cropId: 'strawberry', amount: 2 },
  { id: 'w-xp-40', labelTh: '+40 XP ฟาร์ม', color: '#10b981', rewardKind: 'xp', amount: 40 },
];

export const spinDailyLuckyWheel = (
  state: SchoolFarmState,
  todayDate: string = getTodayBangkokDate(),
  forcedSlotIndex?: number
): { state: SchoolFarmState; ok: boolean; slotIndex: number; slot?: LuckyWheelSlot; errorTh?: string } => {
  if (state.lastSpinWheelDate === todayDate) {
    return {
      state,
      ok: false,
      slotIndex: 0,
      errorTh: 'วันนี้คุณหมุนวงล้อนำโชคไปแล้ว กลับมาหมุนใหม่พรุ่งนี้นะ!',
    };
  }
  const slotIndex =
    forcedSlotIndex !== undefined
      ? ((forcedSlotIndex % LUCKY_WHEEL_REWARDS.length) + LUCKY_WHEEL_REWARDS.length) % LUCKY_WHEEL_REWARDS.length
      : Math.floor(Math.random() * LUCKY_WHEEL_REWARDS.length);
  const slot = LUCKY_WHEEL_REWARDS[slotIndex];

  const nextState: SchoolFarmState = {
    ...state,
    lastSpinWheelDate: todayDate,
    coins: state.coins + (slot.rewardKind === 'coins' ? slot.amount : 0),
    water: state.water + (slot.rewardKind === 'water' ? slot.amount : 0),
    fertilizer: state.fertilizer + (slot.rewardKind === 'fertilizer' ? slot.amount : 0),
    townStars: state.townStars + (slot.rewardKind === 'stars' ? slot.amount : 0),
    farmXp: state.farmXp + (slot.rewardKind === 'xp' ? slot.amount : 15),
    seeds:
      slot.rewardKind === 'seed' && slot.cropId
        ? { ...state.seeds, [slot.cropId]: (state.seeds[slot.cropId] || 0) + slot.amount }
        : state.seeds,
    updatedAt: new Date().toISOString(),
  };

  return { ok: true, state: nextState, slotIndex, slot };
};

export const EXTRA_LUCKY_WHEEL_COST = 60;

export const spinExtraLuckyWheel = (
  state: SchoolFarmState,
  forcedSlotIndex?: number
): { state: SchoolFarmState; ok: boolean; slotIndex: number; slot?: LuckyWheelSlot; errorTh?: string } => {
  if (state.coins < EXTRA_LUCKY_WHEEL_COST) {
    return {
      state,
      ok: false,
      slotIndex: 0,
      errorTh: `ต้องใช้ ${EXTRA_LUCKY_WHEEL_COST} เหรียญเพื่อหมุนวงล้อเพิ่ม`,
    };
  }
  const slotIndex =
    forcedSlotIndex !== undefined
      ? ((forcedSlotIndex % LUCKY_WHEEL_REWARDS.length) + LUCKY_WHEEL_REWARDS.length) % LUCKY_WHEEL_REWARDS.length
      : Math.floor(Math.random() * LUCKY_WHEEL_REWARDS.length);
  const slot = LUCKY_WHEEL_REWARDS[slotIndex];

  const nextState: SchoolFarmState = {
    ...state,
    coins: state.coins - EXTRA_LUCKY_WHEEL_COST + (slot.rewardKind === 'coins' ? slot.amount : 0),
    water: state.water + (slot.rewardKind === 'water' ? slot.amount : 0),
    fertilizer: state.fertilizer + (slot.rewardKind === 'fertilizer' ? slot.amount : 0),
    townStars: state.townStars + (slot.rewardKind === 'stars' ? slot.amount : 0),
    farmXp: state.farmXp + (slot.rewardKind === 'xp' ? slot.amount : 15),
    seeds:
      slot.rewardKind === 'seed' && slot.cropId
        ? { ...state.seeds, [slot.cropId]: (state.seeds[slot.cropId] || 0) + slot.amount }
        : state.seeds,
    updatedAt: new Date().toISOString(),
  };

  return { ok: true, state: nextState, slotIndex, slot };
};

export interface FarmAchievementDef {
  id: string;
  titleTh: string;
  descTh: string;
  target: number;
  rewardCoins: number;
  rewardStars: number;
  rewardXp: number;
  metric: 'harvested' | 'orders' | 'buildings' | 'helped' | 'unlocked' | 'level';
}

export const FARM_ACHIEVEMENTS: FarmAchievementDef[] = [
  {
    id: 'ach-harvest-5',
    titleTh: 'ชาวนาขยันเก็บเกี่ยว',
    descTh: 'เก็บเกี่ยวพืชผลเข้ายุ้งฉางครบ 5 ครั้ง',
    target: 5,
    rewardCoins: 90,
    rewardStars: 1,
    rewardXp: 30,
    metric: 'harvested',
  },
  {
    id: 'ach-orders-3',
    titleTh: 'สิงห์รถบรรทุกส่งไว',
    descTh: 'ส่งออเดอร์ตลาดด้วยรถบรรทุกครบ 3 เที่ยว',
    target: 3,
    rewardCoins: 140,
    rewardStars: 2,
    rewardXp: 45,
    metric: 'orders',
  },
  {
    id: 'ach-buildings-4',
    titleTh: 'สถาปนิกเมืองเกษตร',
    descTh: 'ก่อสร้างอาคารหรือคอกสัตว์ในฟาร์มครบ 4 แห่ง',
    target: 4,
    rewardCoins: 160,
    rewardStars: 2,
    rewardXp: 50,
    metric: 'buildings',
  },
  {
    id: 'ach-help-2',
    titleTh: 'เพื่อนบ้านน้ำใจงาม',
    descTh: 'แวะช่วยรดน้ำฟาร์มเพื่อนร่วมโรงเรียนครบ 2 คน',
    target: 2,
    rewardCoins: 110,
    rewardStars: 2,
    rewardXp: 35,
    metric: 'helped',
  },
  {
    id: 'ach-land-20',
    titleTh: 'เจ้าสัวที่ดินอุดมสมบูรณ์',
    descTh: 'ปลดล็อกพื้นที่ทำกินในฟาร์มครบ 20 ช่อง',
    target: 20,
    rewardCoins: 180,
    rewardStars: 2,
    rewardXp: 60,
    metric: 'unlocked',
  },
  {
    id: 'ach-level-3',
    titleTh: 'ฟาร์มตัวอย่างระดับโรงเรียน',
    descTh: 'พัฒนาฟาร์มจนถึงเลเวล 3',
    target: 3,
    rewardCoins: 240,
    rewardStars: 3,
    rewardXp: 80,
    metric: 'level',
  },
];

export const getFarmAchievementProgress = (
  state: SchoolFarmState
): Array<FarmAchievementDef & { current: number; completed: boolean; claimed: boolean }> => {
  const claimedSet = new Set(state.claimedAchievements || []);
  const buildingsCount = state.tiles.filter((t) => t.kind === 'building').length;
  const unlockedCount = state.tiles.filter((t) => t.unlocked).length;
  const helpedCount = Object.keys(state.helpedNeighborDates || {}).length;
  const townLevel = getTownLevelFromXp(state.farmXp).level;

  return FARM_ACHIEVEMENTS.map((ach) => {
    const current =
      ach.metric === 'harvested'
        ? state.totalHarvested
        : ach.metric === 'orders'
          ? state.totalOrdersCompleted
          : ach.metric === 'buildings'
            ? buildingsCount
            : ach.metric === 'helped'
              ? helpedCount
              : ach.metric === 'unlocked'
                ? unlockedCount
                : townLevel;
    return {
      ...ach,
      current,
      completed: current >= ach.target,
      claimed: claimedSet.has(ach.id),
    };
  });
};

export const claimFarmAchievement = (
  state: SchoolFarmState,
  achievementId: string
): { state: SchoolFarmState; ok: boolean; achievement?: FarmAchievementDef; errorTh?: string } => {
  const list = getFarmAchievementProgress(state);
  const found = list.find((a) => a.id === achievementId);
  if (!found) return { state, ok: false, errorTh: 'ไม่พบภารกิจความสำเร็จนี้' };
  if (found.claimed) return { state, ok: false, errorTh: 'รับรางวัลความสำเร็จนี้ไปแล้ว' };
  if (!found.completed) return { state, ok: false, errorTh: 'ยังไม่ผ่านเงื่อนไขภารกิจนี้' };

  return {
    ok: true,
    achievement: found,
    state: {
      ...state,
      coins: state.coins + found.rewardCoins,
      townStars: state.townStars + found.rewardStars,
      farmXp: state.farmXp + found.rewardXp,
      claimedAchievements: [...(state.claimedAchievements || []), achievementId],
      updatedAt: new Date().toISOString(),
    },
  };
};

export interface DailyDirtAd {
  id: string;
  sellerUserId: string;
  sellerName: string;
  farmName: string;
  itemKind: 'crop' | 'product';
  itemId: CropId | ProductId;
  quantity: number;
  priceCoins: number;
  isNeighborListing: boolean;
  listingId?: string;
}

export const generateDailyDirtListings = (
  myUserId: string,
  neighbors: SchoolFarmState[],
  todayDate: string = getTodayBangkokDate()
): DailyDirtAd[] => {
  const ads: DailyDirtAd[] = [];

  for (const n of neighbors) {
    if (n.userId === myUserId) continue;
    for (const listing of n.roadsideShop || []) {
      if (listing.sold) continue;
      ads.push({
        id: `dirt-n-${n.userId}-${listing.id}`,
        sellerUserId: n.userId,
        sellerName: n.ownerName,
        farmName: n.farmName,
        itemKind: listing.itemKind,
        itemId: listing.itemId,
        quantity: listing.quantity,
        priceCoins: listing.priceCoins,
        isNeighborListing: true,
        listingId: listing.id,
      });
    }
  }

  // Country NPC farm bargain ads so the Daily Dirt Newspaper is always lively like Hay Day
  const countryStalls: Array<Omit<DailyDirtAd, 'id' | 'isNeighborListing'>> = [
    {
      sellerUserId: 'npc-greg',
      sellerName: 'ลุงเกร็กเพื่อนบ้าน',
      farmName: 'ไร่ข้าวโพดลุงเกร็ก',
      itemKind: 'crop',
      itemId: 'corn',
      quantity: 3,
      priceCoins: 35,
    },
    {
      sellerUserId: 'npc-suda',
      sellerName: 'ฟาร์มน้องสุดา',
      farmName: 'สวนแครอทแสนสุข',
      itemKind: 'crop',
      itemId: 'carrot',
      quantity: 3,
      priceCoins: 45,
    },
    {
      sellerUserId: 'npc-dairy',
      sellerName: 'สหกรณ์โคนมโรงเรียน',
      farmName: 'ฟาร์มนมสดอารมณ์ดี',
      itemKind: 'product',
      itemId: 'egg',
      quantity: 2,
      priceCoins: 78,
    },
    {
      sellerUserId: 'npc-berry',
      sellerName: 'สวนเบอร์รีครูดาว',
      farmName: 'ไร่สตรอว์เบอร์รี',
      itemKind: 'crop',
      itemId: 'strawberry',
      quantity: 2,
      priceCoins: 95,
    },
    {
      sellerUserId: 'npc-herb',
      sellerName: 'เรือนสมุนไพรป้าจันทร์',
      farmName: 'สวนอัญชันใบเตย',
      itemKind: 'crop',
      itemId: 'butterfly_pea',
      quantity: 3,
      priceCoins: 38,
    },
    {
      sellerUserId: 'npc-coconut',
      sellerName: 'สวนลุงชมริมคลอง',
      farmName: 'สวนมะพร้าวน้ำหอม',
      itemKind: 'crop',
      itemId: 'coconut',
      quantity: 2,
      priceCoins: 62,
    },
  ];

  for (const stall of countryStalls) {
    if (ads.length >= 6) break;
    ads.push({
      ...stall,
      id: `dirt-npc-${todayDate}-${stall.sellerUserId}`,
      isNeighborListing: false,
    });
  }

  return ads.slice(0, 6);
};

export const buyDailyDirtBargain = (
  buyerState: SchoolFarmState,
  ad: DailyDirtAd
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (buyerState.coins < ad.priceCoins) {
    return { state: buyerState, ok: false, errorTh: 'เหรียญไม่พอซื้อสินค้าจากหนังสือพิมพ์' };
  }
  const nextBarn = { ...buyerState.barn };
  const nextGoods = { ...buyerState.goods };
  if (ad.itemKind === 'crop') {
    const cid = ad.itemId as CropId;
    nextBarn[cid] = (nextBarn[cid] || 0) + ad.quantity;
  } else {
    const pid = ad.itemId as ProductId;
    nextGoods[pid] = (nextGoods[pid] || 0) + ad.quantity;
  }

  return {
    ok: true,
    state: {
      ...buyerState,
      coins: buyerState.coins - ad.priceCoins,
      farmXp: buyerState.farmXp + 6,
      barn: nextBarn,
      goods: nextGoods,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const claimBeginnerPracticePack = (
  state: SchoolFarmState
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (state.claimedBeginnerPack) {
    return { state, ok: false, errorTh: 'คุณได้รับชุดเสบียงฝึกหัดมือใหม่ไปแล้ว' };
  }
  const extraBlueprints: BuildingId[] = ['thai_kitchen', 'dairy_barn', 'windmill_bakery', 'sheep_pen'];
  const mergedBlueprints = Array.from(new Set([...(state.unlockedBlueprints || []), ...extraBlueprints]));

  return {
    ok: true,
    state: {
      ...state,
      claimedBeginnerPack: true,
      coins: state.coins + 200,
      water: state.water + 12,
      dailyFertilizer: state.dailyFertilizer + 4,
      townStars: state.townStars + 3,
      capitalTokens: (state.capitalTokens ?? 0) + 2,
      seeds: {
        ...state.seeds,
        corn: (state.seeds.corn || 0) + 3,
        butterfly_pea: (state.seeds.butterfly_pea || 0) + 3,
        pandan: (state.seeds.pandan || 0) + 3,
        morning_glory: (state.seeds.morning_glory || 0) + 3,
        chili: (state.seeds.chili || 0) + 2,
        holy_basil: (state.seeds.holy_basil || 0) + 2,
        jasmine_rice: (state.seeds.jasmine_rice || 0) + 3,
        coconut: (state.seeds.coconut || 0) + 2,
        mango: (state.seeds.mango || 0) + 2,
        banana: (state.seeds.banana || 0) + 2,
      },
      barn: {
        ...state.barn,
        carrot: (state.barn.carrot || 0) + 2,
        coconut: (state.barn.coconut || 0) + 2,
        morning_glory: (state.barn.morning_glory || 0) + 2,
      },
      unlockedBlueprints: mergedBlueprints,
      updatedAt: new Date().toISOString(),
    },
  };
};

// =========================================================================
// CAREER PATHS & STARTUP BUSINESS CAPITAL SYSTEM ("สายอาชีพ & ทุนสร้างกิจการ")
// =========================================================================

export interface CareerDefinition {
  id: CareerPathId;
  nameTh: string;
  nameEn: string;
  roleTagTh: string;
  perkTh: string;
  descTh: string;
  accentColor: string;
  grantCoins: number;
  grantStars: number;
  grantWater: number;
  grantFertilizer: number;
  unlockBlueprints: BuildingId[];
  grantSeeds: Partial<Record<CropId, number>>;
  grantBarn: Partial<Record<CropId, number>>;
  grantGoods: Partial<Record<ProductId, number>>;
}

export const CAPITAL_TOKEN_BUY_COST = 120;

export const CAREER_CATALOG: CareerDefinition[] = [
  {
    id: 'agri_farmer',
    nameTh: 'เกษตรกรยุคใหม่',
    nameEn: 'Modern Farmer',
    roleTagTh: 'ปลูกผักผลไม้ & เกษตรผสมผสาน',
    perkTh: 'รับทุนปลูกผักผลไม้ครบชุด + โบนัสราคาขายพืชผล',
    descTh: 'เชี่ยวชาญการปลูกพืชเศรษฐกิจ ผักสวนครัว และผลไม้ไทยส่งตลาด',
    accentColor: '#16a34a',
    grantCoins: 200,
    grantStars: 2,
    grantWater: 12,
    grantFertilizer: 2,
    unlockBlueprints: ['school_greenhouse'],
    grantSeeds: { morning_glory: 4, chili: 3, holy_basil: 3, banana: 3, watermelon: 2 },
    grantBarn: { corn: 3, morning_glory: 3 },
    grantGoods: {},
  },
  {
    id: 'fishery_master',
    nameTh: 'นักประมง & เพาะเลี้ยงสัตว์น้ำ',
    nameEn: 'Fishery & Aquaculture',
    roleTagTh: 'บ่อปลานิล · ท่าเรือกุ้งแม่น้ำ · ปลาย่าง',
    perkTh: 'รับทุนสร้างบ่อปลา ท่าเรือประมง และวัตถุดิบสัตว์น้ำทันที',
    descTh: 'สร้างกิจการประมง เลี้ยงปลานิลในบ่อบัวและกุ้งแม่น้ำก้ามกรามขายตลาด',
    accentColor: '#0284c7',
    grantCoins: 240,
    grantStars: 3,
    grantWater: 10,
    grantFertilizer: 1,
    unlockBlueprints: ['lotus_fish_pond', 'fishery_pier'],
    grantSeeds: { morning_glory: 4, corn: 4, jasmine_rice: 3 },
    grantBarn: { morning_glory: 3, holy_basil: 2, chili: 2 },
    grantGoods: { tilapia_fish: 2, giant_prawn: 1 },
  },
  {
    id: 'chef_barista',
    nameTh: 'เชฟอาหารไทย & บาริสต้า',
    nameEn: 'Thai Chef & Barista',
    roleTagTh: 'ครัวไทย · คาเฟ่ในสวน · น้ำผลไม้ปั่น',
    perkTh: 'รับทุนวัตถุดิบปรุงต้มยำกุ้ง ผัดกะเพรา และเครื่องดื่มซิกเนเจอร์',
    descTh: 'เปิดกิจการร้านอาหารและคาเฟ่ในสวน แปรรูปอาหารไทยขายกำไรสูง',
    accentColor: '#d97706',
    grantCoins: 220,
    grantStars: 2,
    grantWater: 6,
    grantFertilizer: 1,
    unlockBlueprints: ['thai_kitchen', 'garden_cafe', 'juice_stand'],
    grantSeeds: { chili: 3, holy_basil: 3, mango: 2, pineapple: 2 },
    grantBarn: { mango: 2, banana: 2, chili: 2, holy_basil: 2 },
    grantGoods: { coconut_milk: 2, milk: 2, egg: 2 },
  },
  {
    id: 'artisan_maker',
    nameTh: 'ช่างฝีมือ & ดีไซเนอร์ชุมชน',
    nameEn: 'Artisan Craft Designer',
    roleTagTh: 'ทอผ้าพันคอ · งานจักสาน · ตกแต่งเมือง',
    perkTh: 'รับทุนสร้างสตูดิโอหัตถกรรมและคอกแกะพร้อมขนแกะตั้งต้น',
    descTh: 'สร้างแบรนด์สินค้าหัตถกรรม ย้อมสีธรรมชาติจากดอกอัญชัน',
    accentColor: '#4f46e5',
    grantCoins: 250,
    grantStars: 3,
    grantWater: 6,
    grantFertilizer: 1,
    unlockBlueprints: ['craft_studio', 'sheep_pen'],
    grantSeeds: { butterfly_pea: 4, pandan: 3 },
    grantBarn: { butterfly_pea: 4 },
    grantGoods: { wool: 3, woven_scarf: 1 },
  },
  {
    id: 'digital_merchant',
    nameTh: 'พ่อค้าออนไลน์ & นักการตลาด',
    nameEn: 'E-Commerce Entrepreneur',
    roleTagTh: 'ไลฟ์ขายของ · กระเช้าพรีเมียม · ซุ้มตลาด',
    perkTh: 'รับทุนเปิดศูนย์ไลฟ์ค้าขายออนไลน์และสินค้านำร่องจัดกระเช้า',
    descTh: 'รวบรวมสินค้าชุมชนจัดกระเช้าของขวัญขายออนไลน์และส่งตลาด',
    accentColor: '#9333ea',
    grantCoins: 280,
    grantStars: 3,
    grantWater: 5,
    grantFertilizer: 1,
    unlockBlueprints: ['digital_hub', 'windmill_bakery'],
    grantSeeds: { jasmine_rice: 3, mango: 3 },
    grantBarn: { jasmine_rice: 3, mango: 2 },
    grantGoods: { herbal_tea_base: 2, bread: 2, gift_hamper: 1 },
  },
  {
    id: 'herbal_wellness',
    nameTh: 'นักสมุนไพร & สปาธรรมชาติ',
    nameEn: 'Herbal & Wellness Maker',
    roleTagTh: 'ศาลาสมุนไพร · บาล์มสปา · ชาอัญชัน',
    perkTh: 'รับทุนชุดสมุนไพรออร์แกนิกและพิมพ์เขียวเรือนกระจก',
    descTh: 'แปรรูปสมุนไพรไทยเป็นเครื่องดื่มสุขภาพและบาล์มสปาอโรมา',
    accentColor: '#0d9488',
    grantCoins: 220,
    grantStars: 2,
    grantWater: 10,
    grantFertilizer: 2,
    unlockBlueprints: ['herbal_pavilion', 'school_greenhouse'],
    grantSeeds: { butterfly_pea: 5, pandan: 5, coconut: 3 },
    grantBarn: { butterfly_pea: 3, pandan: 3, coconut: 2 },
    grantGoods: { herbal_tea_base: 2, herbal_balm: 1 },
  },
];

export const CAREER_MAP: Record<CareerPathId, CareerDefinition> = Object.fromEntries(
  CAREER_CATALOG.map((c) => [c.id, c])
) as Record<CareerPathId, CareerDefinition>;

export const switchCareerPath = (
  state: SchoolFarmState,
  careerId: CareerPathId
): SchoolFarmState => ({
  ...state,
  activeCareerId: careerId,
  updatedAt: new Date().toISOString(),
});

export const buyCapitalToken = (
  state: SchoolFarmState
): { state: SchoolFarmState; ok: boolean; errorTh?: string } => {
  if (state.coins < CAPITAL_TOKEN_BUY_COST) {
    return {
      state,
      ok: false,
      errorTh: `ต้องใช้ ${CAPITAL_TOKEN_BUY_COST} เหรียญเพื่อแลกบัตรทุนสร้างกิจการ`,
    };
  }
  return {
    ok: true,
    state: {
      ...state,
      coins: state.coins - CAPITAL_TOKEN_BUY_COST,
      capitalTokens: (state.capitalTokens ?? 0) + 1,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const claimCareerStartupGrant = (
  state: SchoolFarmState,
  careerId: CareerPathId
): { state: SchoolFarmState; ok: boolean; career?: CareerDefinition; errorTh?: string } => {
  const career = CAREER_MAP[careerId];
  if (!career) return { state, ok: false, errorTh: 'ไม่พบสายอาชีพที่เลือก' };
  const claimed = state.claimedCareerGrants || [];
  if (claimed.includes(careerId)) {
    return { state, ok: false, errorTh: `รับทุนตั้งต้นอาชีพ "${career.nameTh}" ไปแล้ว` };
  }
  const tokens = state.capitalTokens ?? 0;
  if (tokens < 1) {
    return {
      state,
      ok: false,
      errorTh: 'บัตรทุนสร้างกิจการหมดแล้ว (แลกเพิ่มได้ 120 เหรียญ หรือรับจากภารกิจ/ควิซ)',
    };
  }

  const nextSeeds = { ...state.seeds };
  (Object.entries(career.grantSeeds) as Array<[CropId, number]>).forEach(([cid, qty]) => {
    nextSeeds[cid] = (nextSeeds[cid] || 0) + qty;
  });

  const nextBarn = { ...state.barn };
  (Object.entries(career.grantBarn) as Array<[CropId, number]>).forEach(([cid, qty]) => {
    nextBarn[cid] = (nextBarn[cid] || 0) + qty;
  });

  const nextGoods = { ...(state.goods || emptyProductsRecord()) };
  (Object.entries(career.grantGoods) as Array<[ProductId, number]>).forEach(([pid, qty]) => {
    nextGoods[pid] = (nextGoods[pid] || 0) + qty;
  });

  const mergedBlueprints = Array.from(
    new Set([...(state.unlockedBlueprints || []), ...career.unlockBlueprints])
  );

  return {
    ok: true,
    career,
    state: {
      ...state,
      activeCareerId: careerId,
      capitalTokens: tokens - 1,
      claimedCareerGrants: [...claimed, careerId],
      coins: state.coins + career.grantCoins,
      townStars: state.townStars + career.grantStars,
      water: state.water + career.grantWater,
      fertilizer: state.fertilizer + career.grantFertilizer,
      farmXp: state.farmXp + 35,
      seeds: nextSeeds,
      barn: nextBarn,
      goods: nextGoods,
      unlockedBlueprints: mergedBlueprints,
      updatedAt: new Date().toISOString(),
    },
  };
};

export const claimAiCareerFarmSynergyBonus = (
  state: SchoolFarmState,
  careerTitleTh: string,
  alignedFarmCareerIds: CareerPathId[],
  todayDate: string = getTodayBangkokDate()
): {
  state: SchoolFarmState;
  ok: boolean;
  coinsEarned?: number;
  xpEarned?: number;
  errorTh?: string;
} => {
  if (!state.activeCareerId || !alignedFarmCareerIds.includes(state.activeCareerId)) {
    return {
      state,
      ok: false,
      errorTh: `กรุณาเลือกหรือสลับเป็นอาชีพฟาร์มที่ตรงสาย "${careerTitleTh}" ก่อนรับโบนัส`,
    };
  }
  if (state.claimedAiCareerFarmBonusDate === todayDate) {
    return {
      state,
      ok: false,
      errorTh: 'วันนี้คุณรับโบนัสตรงสาย Career Quest AI ในฟาร์มไปแล้ว กลับมาใหม่พรุ่งนี้นะ!',
    };
  }

  return {
    ok: true,
    coinsEarned: 80,
    xpEarned: 25,
    state: {
      ...state,
      coins: state.coins + 80,
      farmXp: state.farmXp + 25,
      fertilizer: state.fertilizer + 1,
      capitalTokens: (state.capitalTokens ?? 0) + 1,
      claimedAiCareerFarmBonusDate: todayDate,
      updatedAt: new Date().toISOString(),
    },
  };
};




