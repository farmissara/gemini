import type { Student } from '../types';
import type { CropId, ProductId } from './schoolFarmEngine';
import { getTodayBangkokDate } from './schoolFarmEngine';
import {
  listLifeCitySnapshotsFromStore,
  loadCityCoopGoalFromStore,
  loadCityGovernanceFromStore,
  loadCityP2PListingsFromStore,
  loadLifeCityStateFromStore,
  loadSchoolFarmState,
  saveCityCoopGoalToStore,
  saveCityGovernanceToStore,
  saveCityP2PListingsToStore,
  saveLifeCityStateToStore,
  syncCityP2PListingToSupabase,
} from './campusDataStore';

export type CityDistrictId =
  | 'overview'
  | 'gardens'
  | 'library'
  | 'shops'
  | 'company'
  | 'market'
  | 'bank'
  | 'hospital'
  | 'police'
  | 'temple'
  | 'job_board'
  | 'city_hall'
  | 'lifestyle'
  | 'community'
  | 'school';

export type LifeCityCareerId =
  | 'smart_farmer'
  | 'fishery_captain'
  | 'chef_cafe'
  | 'artisan_craft'
  | 'business_ceo'
  | 'doctor_medic'
  | 'police_officer'
  | 'banker_finance'
  | 'software_dev'
  | 'civic_creator'
  | 'teacher_mentor'
  | 'architect_builder'
  | 'digital_creator'
  | 'ev_mobility_tech'
  | 'ecommerce_merchant'
  | 'tourism_guide';

export type IllnessId = 'none' | 'common_cold' | 'food_poisoning' | 'exhaustion' | 'sprain';

export type CityHomeId = 'dorm' | 'condo' | 'garden_villa' | 'penthouse';
export type CityVehicleId = 'walk' | 'ebike' | 'ev_scooter' | 'ev_sports';
export type CityTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';
export type CityWeatherId = 'clear' | 'breeze' | 'rain' | 'golden_hour';
export type CitySeasonId = 'sunny_harvest' | 'rainy_bloom' | 'festival_fair' | 'tech_expo';
export type CityRealEstateId =
  | 'street_food_stall'
  | 'bakery_shophouse'
  | 'cozy_apartment'
  | 'ev_charging_hub';
export type CityPetId = 'none' | 'thai_cat' | 'shiba_pup' | 'koi_spirit' | 'robo_owl';
export type CityFurnitureId =
  | 'study_desk'
  | 'hydroponic_shelf'
  | 'espresso_bar'
  | 'gaming_rig';

export type CityInventoryItemId =
  | 'herbal_coffee'
  | 'bento_meal'
  | 'pain_relief_pack'
  | 'vitamins'
  | 'luxury_watch'
  | 'flower_bouquet';

export interface LifeCityCareerDef {
  id: LifeCityCareerId;
  nameTh: string;
  nameEn: string;
  categoryTh: string;
  jobSector: 'public_service' | 'business_tech' | 'craft_food';
  workplaceNameTh: string;
  baseSalary: number;
  signingBonusCoins: number;
  energyCost: number;
  stressGain: number;
  specialtyDistrict: CityDistrictId;
  requirementTh: string;
  minCreditScore?: number;
  requiresCleanRecord?: boolean;
  perkTh: string;
  perkEn: string;
  accentColor: string;
}

export interface CityDistrictMeta {
  id: Exclude<CityDistrictId, 'overview'>;
  nameTh: string;
  nameEn: string;
  subtitleTh: string;
  subtitleEn: string;
  accentHex: string;
  mapX: number; // percentage on illustrated town map
  mapY: number;
}

export interface CityHomeDef {
  id: CityHomeId;
  nameTh: string;
  priceCoins: number;
  maxEnergyBonus: number;
  dailyHappinessBonus: number;
  dailyStressReduce: number;
  descTh: string;
}

export interface CityVehicleDef {
  id: CityVehicleId;
  nameTh: string;
  priceCoins: number;
  workEnergySavePct: number;
  prestigeBonus: number;
  descTh: string;
}

export interface CityShopItemDef {
  id: CityInventoryItemId;
  nameTh: string;
  nameEn: string;
  priceCoins: number;
  category: 'food' | 'medicine' | 'gift';
  energyRestore: number;
  healthRestore: number;
  happinessRestore: number;
  stressReduce: number;
  curesIllness?: boolean;
  descTh: string;
}

export interface CityCommodityDef {
  id: string;
  nameTh: string;
  nameEn: string;
  unitTh: string;
  basePrice: number;
  categoryTh: string;
}

export interface CityLoanTier {
  id: 'micro' | 'business' | 'enterprise';
  titleTh: string;
  principal: number;
  interestRatePct: number;
  termDays: number;
  minCreditScore: number;
  descTh: string;
}

export interface CityLoan {
  id: string;
  tierId: CityLoanTier['id'];
  titleTh: string;
  principal: number;
  remainingDue: number;
  interestRatePct: number;
  daysLeft: number;
  overdueDays: number;
  createdDay: number;
}

export type CompanySectorId = 'tech_ai' | 'food_cafe' | 'retail_ecom' | 'real_estate';

export interface CompanySectorDef {
  id: CompanySectorId;
  nameTh: string;
  taglineTh: string;
  perkTh: string;
}

export interface CityPopulationMilestoneDef {
  id: string;
  targetPopulation: number;
  titleTh: string;
  descTh: string;
  rewardCoins: number;
  rewardGems: number;
  rewardCredit: number;
}

export interface CityCompany {
  founded: boolean;
  name: string;
  industryTh: string;
  sectorId?: CompanySectorId;
  level: number; // 1..5
  staffCount: number;
  dailyBaseProfit: number;
  reputation: number; // 0..100
}

export interface CityCitizen {
  id: string;
  nameTh: string;
  roleTh: string;
  careerId: LifeCityCareerId;
  location: Exclude<CityDistrictId, 'overview'>;
  moodTh: string;
  dialogueTh: string;
  friendship: number; // 0..100
  gardenLevel: number;
  specialtyCrop: string;
  helpedToday: boolean;
  avatarColor: string;
  hairColor?: string;
  gender?: 'male' | 'female' | 'other';
}

export interface CityLogEntry {
  id: string;
  day: number;
  district: CityDistrictId;
  tone: 'info' | 'success' | 'warning' | 'danger';
  textTh: string;
}

export interface CityEventOption {
  id: string;
  labelTh: string;
  hintTh: string;
  coinDelta: number;
  energyDelta?: number;
  happinessDelta?: number;
  stressDelta?: number;
  healthDelta?: number;
  karmaDelta?: number;
  creditDelta?: number;
}

export interface CityLifeEvent {
  id: string;
  titleTh: string;
  descTh: string;
  categoryTh: string;
  options: CityEventOption[];
}

export interface CityDailyQuestDef {
  id:
    | 'visit_library'
    | 'checkin_hospital'
    | 'job_board_work'
    | 'civic_bank_police'
    | 'market_gardens'
    | 'calm_ghosts';
  titleTh: string;
  titleEn: string;
  descTh: string;
  targetDistrict: Exclude<CityDistrictId, 'overview'>;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems: number;
}

export interface CitySeasonDef {
  id: CitySeasonId;
  nameTh: string;
  nameEn: string;
  effectTh: string;
  workBonusPct: number;
  marketCropBonusPct: number;
  accentHex: string;
}

export interface CityRealEstateDef {
  id: CityRealEstateId;
  nameTh: string;
  priceCoins: number;
  dailyRentIncome: number;
  descTh: string;
}

export interface CityPetDef {
  id: Exclude<CityPetId, 'none'>;
  nameTh: string;
  speciesTh: string;
  priceCoins: number;
  maxEnergyBonus: number;
  dailyWorkBonusCoins: number;
  descTh: string;
  accentHex: string;
}

export interface CityFurnitureDef {
  id: CityFurnitureId;
  nameTh: string;
  priceCoins: number;
  maxEnergyBonus: number;
  dailyStressReduce: number;
  descTh: string;
}

export interface CityAchievementDef {
  id: string;
  titleTh: string;
  descTh: string;
  target: number;
  rewardCoins: number;
  rewardGems: number;
}

export interface CityP2PListing {
  id: string;
  schoolId: string;
  sellerUserId: string;
  sellerNameTh: string;
  itemTitleTh: string;
  categoryTh: string;
  priceCoins: number;
  createdAt: string;
}

export interface CityLeaderboardEntry {
  id: string;
  nameTh: string;
  careerNameTh: string;
  rankTitleTh: string;
  netWorth: number;
  creditScore: number;
  isCurrentUser: boolean;
  isRealClassmate: boolean;
}

export interface CityTimeOfDayDef {
  id: CityTimeOfDay;
  nameTh: string;
  descTh: string;
  nightMarketOpen: boolean;
  accentHex: string;
}

export interface CityWeatherDef {
  id: CityWeatherId;
  nameTh: string;
  effectTh: string;
  workBonusPct: number;
  cropBonusPct: number;
  accentHex: string;
}

export interface CityFestivalDef {
  id: string;
  titleTh: string;
  descTh: string;
  entryCostCoins: number;
  rewardCoins: number;
  rewardGems: number;
  karmaGain: number;
  accentHex: string;
}

export interface CityNightMarketItem {
  id: string;
  titleTh: string;
  descTh: string;
  priceCoins: number;
  energyRestore: number;
  happinessRestore: number;
  stressReduce: number;
}

export interface CityCoopGoalState {
  schoolId: string;
  cycle: number;
  titleTh: string;
  targetActions: number;
  currentActions: number;
  rewardCoins: number;
  rewardGems: number;
  billDiscountPct: number;
  contributors: string[];
}

export interface CitySocialFeedItem {
  id: string;
  authorNameTh: string;
  careerNameTh: string;
  district: CityDistrictId;
  textTh: string;
  day: number;
  tone: CityLogEntry['tone'];
  isRealClassmate: boolean;
}

export interface CityHomeShowcase {
  id: string;
  nameTh: string;
  careerNameTh: string;
  rankTitleTh: string;
  homeNameTh: string;
  vehicleNameTh: string;
  petNameTh: string | null;
  furnitureNamesTh: string[];
  realEstateCount: number;
  netWorth: number;
  friendship: number;
  isRealClassmate: boolean;
  homeId?: CityHomeId;
  gender?: 'male' | 'female' | 'other';
}

export interface ForcedEngagementRecord {
  targetUserId: string;
  targetNameTh: string;
  amountCoins: number;
  day: number;
}

export interface LifeCityState {
  version: 1;
  revision?: number;
  schoolId: string;
  userId: string;
  day: number;
  lastRealDate?: string;
  realDateKey?: string;
  timeOfDay: CityTimeOfDay;
  weather: CityWeatherId;
  season: CitySeasonId;
  careerId: LifeCityCareerId;
  appliedCareers: LifeCityCareerId[];
  careerXp: number;
  careerLevel: number;
  health: number; // 0..100
  energy: number; // 0..maxEnergy
  happiness: number; // 0..100
  stress: number; // 0..100
  illness: IllnessId;
  hasHealthInsurance: boolean;
  homeId: CityHomeId;
  vehicleId: CityVehicleId;
  ownedProperties: CityRealEstateId[];
  ownedFurniture: CityFurnitureId[];
  petId: CityPetId;
  petInteractedToday: boolean;
  roommateId: string | null;
  roommateNameTh: string | null;
  festivalParticipatedDay: number;
  coopRewardClaimedCycle: number;
  bankSavings: number;
  creditScore: number; // 300..850
  loans: CityLoan[];
  wantedLevel: number; // 0..5
  criminalRecord: number;
  jailDaysRemaining: number;
  karmaPoints: number;
  company: CityCompany;
  marketMultipliers: Record<string, number>;
  marketPrevMultipliers: Record<string, number>;
  priceHistory: Record<string, number[]>;
  commodityHoldings: Record<string, number>;
  bag: Record<CityInventoryItemId, number>;
  citizens: CityCitizen[];
  dailyStats: {
    workedToday: number;
    tradedToday: number;
    socializedToday: number;
    goodDeedsToday: number;
    ghostsCalmedToday?: number;
  };
  calmedGhostIdsToday?: Array<'shuttle_ghost' | 'patrol_ghost'>;
  visitedLocationsToday: Partial<Record<Exclude<CityDistrictId, 'overview'>, boolean>>;
  claimedDailyQuests: string[];
  claimedAchievements: string[];
  claimedCityMilestones?: string[];
  miniGamesWonToday: number;
  avatarPos: { x: number; y: number };
  activeEvent: CityLifeEvent | null;
  activeScam?: ActiveScamEncounter | null;
  activeThief?: ActiveThiefEncounter | null;
  scamLossesTotal?: number;
  thievesFendedCount?: number;
  lotteryTickets?: LotteryTicket[];
  lastLotteryDraw?: LotteryDrawRecord | null;
  denHeat?: number;
  illegalGainsTotal?: number;
  totalFinesPaid?: number;
  underworldFaction?: UnderworldFactionId;
  factionXp?: number;
  mafiaProtectionUntilDay?: number;
  scannerUntilDay?: number;
  securityUpgrades?: CitySecurityUpgradeId[];
  fraudInsuranceUntilDay?: number;
  pawnedItems?: PawnedAssetRecord[];
  blackMarketBag?: Partial<Record<BlackMarketItemId, number>>;
  suspicionLevel?: number;
  activeMultiStepScam?: ActiveMultiStepScam | null;
  scamCasesWonCount?: number;
  creditRepairedDay?: number;
  cityLog: CityLogEntry[];
  townLayout?: TownLayoutState;
  unpaidBillDays?: number;
  consecutiveWorkShiftsToday?: number;
  scamsAvoidedCount?: number;
  studentId?: string;
  ownerNameTh?: string;
  lastKnownCoins?: number;
  alignedShiftCountToday?: number;
  claimedAiCareerDailyBonusDate?: string;
  mayorPolicy?: CityPolicyId;
  cyberLiteracyXp?: number;
  cyberCasesSolved?: number;
  cyberBadges?: string[];
  activeTrial?: CityTrialState | null;
  spyLogs?: SpyIntelLogEntry[];
  claimedSeasonMilestones?: string[];
  lastScholarshipDay?: number;
  attendedSchoolDay?: number;
  specialLicenseIds?: string[];
  wonAuctionIds?: string[];
  openedChestIds?: string[];
  collectedLitterIds?: string[];
  cityGuardianCompletedDay?: number;
  treasureQuizzesWon?: number;
  volunteerCleanupCount?: number;
  volunteerPoints?: number;
  ladylikeScore?: number;
  forcedEngagementCount?: number;
  forcedEngagementTotalCoins?: number;
  forcedEngagementHistory?: ForcedEngagementRecord[];
  updatedAt: string;
}

export type ScamPatternId =
  | 'call_center_police'
  | 'phishing_sms_parcel'
  | 'ponzi_crypto_300'
  | 'romance_emergency'
  | 'task_job_deposit'
  | 'fake_lottery_tax'
  | 'bank_app_lock'
  | 'electric_refund_scam'
  | 'fast_loan_fee';

export interface ScamSchemeDef {
  id: ScamPatternId;
  patternNameTh: string;
  senderTitleTh: string;
  channelTh: string;
  headlineTh: string;
  messageTh: string;
  redFlagTh: string;
  trapButtonTh?: string;
  demandAmount: number;
  reportRewardCoins: number;
  accentHex: string;
}

export interface ActiveScamEncounter {
  schemeId: ScamPatternId;
  day: number;
  triggeredFromTh?: string;
}

export type ThiefTypeId =
  | 'pickpocket_market'
  | 'burglar_house'
  | 'mugger_night'
  | 'cyber_hacker'
  | 'snatcher_bike'
  | 'vehicle_carjacker'
  | 'fake_delivery_thief'
  | 'safe_cracker';

export interface ThiefDef {
  id: ThiefTypeId;
  nameTh: string;
  titleTh: string;
  sceneTh: string;
  descTh: string;
  stealBaseCoins: number;
  rewardCoins: number;
  accentHex: string;
}

export interface ActiveThiefEncounter {
  thiefId: ThiefTypeId;
  day: number;
  targetAmount: number;
}

export interface LotteryTicket {
  id: string;
  numberStr: string;
  tier: 'standard' | 'vip';
  costCoins: number;
  boughtDay: number;
}

export interface LotteryDrawRecord {
  day: number;
  winning2Digit: string;
  ticketCount: number;
  totalPrize: number;
}

export type UndergroundGameId =
  | 'hilo_high_low'
  | 'hilo_triple'
  | 'pok_deng_21'
  | 'underground_wheel'
  | 'underground_lotto_2d';

export type UnderworldFactionId = 'none' | 'mafia_boss' | 'undercover_agent';

export type CitySecurityUpgradeId =
  | 'scam_shield_app'
  | 'smart_door_lock'
  | 'cctv_network'
  | 'cyber_fraud_insurance';

export interface CitySecurityUpgradeDef {
  id: CitySecurityUpgradeId;
  nameTh: string;
  priceCoins: number;
  durationDays?: number;
  perkTh: string;
  descTh: string;
}

export type BlackMarketItemId =
  | 'burner_phone'
  | 'insider_lotto_tip'
  | 'luxury_smuggled_watch'
  | 'fake_alibi_pass'
  | 'police_scanner';

export interface BlackMarketItemDef {
  id: BlackMarketItemId;
  nameTh: string;
  priceCoins: number;
  suspicionGain: number;
  effectTh: string;
  descTh: string;
}

export interface PawnedAssetRecord {
  id: string;
  sourceType: 'bag_item' | 'furniture' | 'commodity';
  itemId: string;
  labelTh: string;
  pawnLoanCoins: number;
  redeemCostCoins: number;
  dueDay: number;
}

export type MultiStepScamId =
  | 'romance_crypto_vip'
  | 'ponzi_guild_3day'
  | 'fake_officer_audit';

export interface MultiStepScamDef {
  id: MultiStepScamId;
  titleTh: string;
  personaTh: string;
  channelTh: string;
  accentHex: string;
  steps: [
    {
      headlineTh: string;
      messageTh: string;
      baitInvestCoins: number;
      baitReturnCoins: number;
      redFlagTh: string;
    },
    {
      headlineTh: string;
      messageTh: string;
      demandCoins: number;
      redFlagTh: string;
    },
    {
      headlineTh: string;
      messageTh: string;
      finalDemandCoins: number;
      reportBountyCoins: number;
      redFlagTh: string;
    },
  ];
}

export interface ActiveMultiStepScam {
  sagaId: MultiStepScamId;
  step: 1 | 2 | 3;
  investedTotal: number;
  baitReturnedTotal: number;
  startedDay: number;
  lastActionDay: number;
}

export type TownBuildingBlueprintId =
  | 'cozy_cottage'
  | 'bakery_cafe'
  | 'market_stall'
  | 'townhouse_apt'
  | 'tech_studio'
  | 'flower_plaza'
  | 'voxel_tree'
  | 'vintage_lamp'
  | 'park_bench';

export interface TownBuildingBlueprintDef {
  id: TownBuildingBlueprintId;
  category: 'building' | 'prop';
  nameTh: string;
  descTh: string;
  costCoins: number;
  populationGain: number;
  beautyGain: number;
  dailyTaxIncome: number;
  accentHex: string;
  footprintRadius: number;
}

export interface TownRoadStroke {
  id: string;
  points: Array<{ x: number; z: number }>;
  width: number;
}

export interface TownPlacedItem {
  id: string;
  blueprintId: TownBuildingBlueprintId;
  x: number;
  z: number;
  rotY: number;
  level: number;
}

export interface TownLayoutState {
  roadStrokes: TownRoadStroke[];
  placedItems: TownPlacedItem[];
}

export interface TownMetricsSummary {
  tierId: 'hamlet' | 'village' | 'town' | 'city';
  tierTitleTh: string;
  population: number;
  beautyScore: number;
  nextPopulationTarget: number;
  dailyCivicIncome: number;
  roadCount: number;
  placedCount: number;
}

export interface DailyBillBreakdown {
  homeRentBill: number;
  foodUtilityBill: number;
  commuteVehicleSave: number;
  roommateDiscount: number;
  totalBill: number;
}

export interface BurnoutStatus {
  score: number; // 0..100
  level: 'fresh' | 'tired' | 'warning' | 'burnout';
  labelTh: string;
  hintTh: string;
}

export interface CityActionResult {
  ok: boolean;
  messageTh: string;
  errorTh?: string;
  state: LifeCityState;
  coinDelta: number;
  economyAction?: {
    type: 'bank_deposit' | 'bank_withdraw' | 'buy_home' | 'buy_vehicle' | 'buy_shop_item' | 'take_loan' | 'repay_loan';
    payload: Record<string, unknown>;
  };
  xpGain?: number;
  gemGain?: number;
  caughtByPolice?: boolean;
  rollSummaryTh?: string;
  barnDelta?: Partial<Record<CropId, number>>;
  goodsDelta?: Partial<Record<ProductId, number>>;
}

export const LIFE_CITY_CAREERS: LifeCityCareerDef[] = [
  {
    id: 'police_officer',
    nameTh: 'สารวัตร & นักสืบชุมชน',
    nameEn: 'Police Detective',
    categoryTh: 'กฎหมาย & ความปลอดภัย',
    jobSector: 'public_service',
    workplaceNameTh: 'สถานีตำรวจเมือง',
    baseSalary: 195,
    signingBonusCoins: 90,
    energyCost: 26,
    stressGain: 15,
    specialtyDistrict: 'police',
    requirementTh: 'ประวัติสะอาด (ไม่มีหมายจับ)',
    requiresCleanRecord: true,
    perkTh: 'เข้าเวรสายตรวจสถานีตำรวจได้โบนัส +45% และช่วยลดค่าปรับทางกฎหมาย',
    perkEn: '+45% patrol shift income and reduced fines',
    accentColor: '#1e3a8a',
  },
  {
    id: 'doctor_medic',
    nameTh: 'แพทย์ & เภสัชกรชุมชน',
    nameEn: 'Doctor & Pharmacist',
    categoryTh: 'การแพทย์ & สาธารณสุข',
    jobSector: 'public_service',
    workplaceNameTh: 'โรงพยาบาลชุมชน',
    baseSalary: 245,
    signingBonusCoins: 110,
    energyCost: 30,
    stressGain: 18,
    specialtyDistrict: 'hospital',
    requirementTh: 'เปิดรับสมัครทุกสาย (พร้อมรับเวรแพทย์)',
    perkTh: 'ค่ารักษาตัวที่โรงพยาบาลลด 60% และรับเวรแพทย์สร้างรายได้พิเศษได้',
    perkEn: '60% hospital discount and special medical shift income',
    accentColor: '#e11d48',
  },
  {
    id: 'banker_finance',
    nameTh: 'นักวิเคราะห์การเงิน & นายธนาคาร',
    nameEn: 'Banker & Analyst',
    categoryTh: 'การเงิน & ธนาคาร',
    jobSector: 'public_service',
    workplaceNameTh: 'ธนาคารกลางเมือง',
    baseSalary: 215,
    signingBonusCoins: 100,
    energyCost: 25,
    stressGain: 13,
    specialtyDistrict: 'bank',
    requirementTh: 'เครดิตสกอร์ ≥ 550',
    minCreditScore: 550,
    perkTh: 'ดอกเบี้ยเงินฝากเพิ่มเป็น 3.5%/วัน และดอกเบี้ยเงินกู้ลดลง 25%',
    perkEn: '3.5% daily bank interest and 25% lower loan rates',
    accentColor: '#0f766e',
  },
  {
    id: 'software_dev',
    nameTh: 'วิศวกรซอฟต์แวร์ & AI',
    nameEn: 'Software & AI Engineer',
    categoryTh: 'เทคโนโลยี & นวัตกรรม',
    jobSector: 'business_tech',
    workplaceNameTh: 'ย่านบริษัท & ห้องสมุดเทคโนโลยี',
    baseSalary: 240,
    signingBonusCoins: 100,
    energyCost: 27,
    stressGain: 16,
    specialtyDistrict: 'library',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'รายได้งานประจำสูงและได้โบนัสวิจัยที่ห้องสมุดและบริษัทเทคโนโลยี',
    perkEn: 'High base salary and tech research bonus at Library & Company',
    accentColor: '#4f46e5',
  },
  {
    id: 'business_ceo',
    nameTh: 'ผู้บริหารบริษัท (CEO)',
    nameEn: 'Business Executive',
    categoryTh: 'ธุรกิจ & การลงทุน',
    jobSector: 'business_tech',
    workplaceNameTh: 'ย่านบริษัท & สำนักงาน',
    baseSalary: 230,
    signingBonusCoins: 120,
    energyCost: 28,
    stressGain: 16,
    specialtyDistrict: 'company',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'กำไรบริษัทประจำวัน +25% และค่าสร้าง/อัปเกรดบริษัทถูกลง 15%',
    perkEn: '+25% daily company profit and 15% lower company upgrade cost',
    accentColor: '#1d4ed8',
  },
  {
    id: 'smart_farmer',
    nameTh: 'เกษตรกรอัจฉริยะ',
    nameEn: 'Smart Farmer',
    categoryTh: 'เกษตร & สิ่งแวดล้อม',
    jobSector: 'craft_food',
    workplaceNameTh: 'สวนชุมชน & ตลาดกลาง',
    baseSalary: 140,
    signingBonusCoins: 60,
    energyCost: 22,
    stressGain: 8,
    specialtyDistrict: 'gardens',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ขายพืชผลในตลาดกลางเมืองได้ราคาเพิ่ม +15% และช่วยสวนเพื่อนได้โบนัส',
    perkEn: '+15% market crop prices and garden neighbor bonus',
    accentColor: '#16a34a',
  },
  {
    id: 'fishery_captain',
    nameTh: 'กัปตันประมง & โลจิสติกส์',
    nameEn: 'Fishery Captain',
    categoryTh: 'ประมง & การค้า',
    jobSector: 'craft_food',
    workplaceNameTh: 'ตลาดกลางเมือง',
    baseSalary: 165,
    signingBonusCoins: 75,
    energyCost: 25,
    stressGain: 10,
    specialtyDistrict: 'market',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ขายสินค้าประมงในตลาด +18% และลดค่าธรรมเนียมค้าขายตลาดกลาง',
    perkEn: '+18% fishery goods sell value',
    accentColor: '#0284c7',
  },
  {
    id: 'chef_cafe',
    nameTh: 'เชฟ & เจ้าของคาเฟ่',
    nameEn: 'Chef & Cafe Owner',
    categoryTh: 'อาหาร & บริการ',
    jobSector: 'craft_food',
    workplaceNameTh: 'ร้านค้า & คาเฟ่',
    baseSalary: 160,
    signingBonusCoins: 75,
    energyCost: 24,
    stressGain: 11,
    specialtyDistrict: 'shops',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ขายเมนูแปรรูปและอาหารในตลาด +15% และซื้อเสบียงในร้านลด 15%',
    perkEn: '+15% crafted food value and 15% shop discount',
    accentColor: '#ea580c',
  },
  {
    id: 'artisan_craft',
    nameTh: 'นักออกแบบงานคราฟต์',
    nameEn: 'Artisan Designer',
    categoryTh: 'ศิลปะ & หัตถกรรม',
    jobSector: 'craft_food',
    workplaceNameTh: 'ร้านค้า & คาเฟ่',
    baseSalary: 155,
    signingBonusCoins: 70,
    energyCost: 22,
    stressGain: 7,
    specialtyDistrict: 'shops',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ความเครียดขึ้นช้าลง และงานฝีมือ/สินค้าแปรรูปขายดีขึ้น +12%',
    perkEn: 'Lower work stress and +12% craft sales',
    accentColor: '#9333ea',
  },
  {
    id: 'civic_creator',
    nameTh: 'นักพัฒนาชุมชน & จิตอาสา',
    nameEn: 'Civic Community Creator',
    categoryTh: 'สังคม & จิตอาสา',
    jobSector: 'public_service',
    workplaceNameTh: 'วัดประจำชุมชน & ห้องสมุด',
    baseSalary: 150,
    signingBonusCoins: 70,
    energyCost: 20,
    stressGain: 6,
    specialtyDistrict: 'temple',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'เข้าวัดทำบุญหรือเยี่ยมเพื่อนได้แต้มบุญ +50% และความสุขฟื้นไว',
    perkEn: '+50% karma & friendship from civic and temple visits',
    accentColor: '#d97706',
  },
  {
    id: 'teacher_mentor',
    nameTh: 'ครู & นักพัฒนาการเรียนรู้',
    nameEn: 'Teacher & Learning Mentor',
    categoryTh: 'การศึกษา & อบรม',
    jobSector: 'public_service',
    workplaceNameTh: 'โรงเรียนชุมชน & ศูนย์เรียนรู้',
    baseSalary: 190,
    signingBonusCoins: 90,
    energyCost: 24,
    stressGain: 10,
    specialtyDistrict: 'school',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'เข้ากะงานได้ Career XP +35% และสอนพิเศษ/เข้าเรียนที่โรงเรียนได้ผลตอบแทนสูง',
    perkEn: '+35% career XP from shifts and boosted School & Library tutoring pay',
    accentColor: '#0ea5e9',
  },
  {
    id: 'architect_builder',
    nameTh: 'สถาปนิก & วิศวกรเมือง',
    nameEn: 'City Architect & Engineer',
    categoryTh: 'สถาปัตยกรรม & ก่อสร้าง',
    jobSector: 'business_tech',
    workplaceNameTh: 'ศูนย์ผังเมือง & ย่านธุรกิจ',
    baseSalary: 225,
    signingBonusCoins: 105,
    energyCost: 27,
    stressGain: 14,
    specialtyDistrict: 'community',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'วางอาคาร อัปเกรดอาคาร และปูถนนในเมือง 3D ลดต้นทุนทันที 15%',
    perkEn: '15% discount on placing/upgrading buildings and building roads',
    accentColor: '#f97316',
  },
  {
    id: 'digital_creator',
    nameTh: 'ครีเอเตอร์ & สื่อสร้างสรรค์',
    nameEn: 'Digital Creator & Media',
    categoryTh: 'สื่อดิจิทัล & ครีเอทีฟ',
    jobSector: 'business_tech',
    workplaceNameTh: 'ลานกิจกรรม & สตูดิโอเมือง',
    baseSalary: 185,
    signingBonusCoins: 85,
    energyCost: 22,
    stressGain: 9,
    specialtyDistrict: 'community',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ทำงานสนุกได้ความสุข +4 ทุกกะ และสร้างสมดุลชีวิตไม่เครียดง่าย',
    perkEn: '+4 happiness on every work shift with balanced stress gain',
    accentColor: '#ec4899',
  },
  {
    id: 'ev_mobility_tech',
    nameTh: 'ช่างเทคนิค EV & พลังงานสะอาด',
    nameEn: 'EV & Clean Energy Tech',
    categoryTh: 'วิศวกรรม & พลังงาน',
    jobSector: 'business_tech',
    workplaceNameTh: 'ศูนย์ไลฟ์สไตล์ & อู่รถไฟฟ้า',
    baseSalary: 200,
    signingBonusCoins: 95,
    energyCost: 23,
    stressGain: 11,
    specialtyDistrict: 'lifestyle',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ประหยัดพลังงานทำงาน -4 หน่วยทุกกะ และซื้อรถไฟฟ้า/พาหนะลดราคา 15%',
    perkEn: '-4 work energy cost per shift and 15% discount on vehicles',
    accentColor: '#14b8a6',
  },
  {
    id: 'ecommerce_merchant',
    nameTh: 'นักขายออนไลน์ & อีคอมเมิร์ซ',
    nameEn: 'E-Commerce Merchant',
    categoryTh: 'การค้าออนไลน์ & โลจิสติกส์',
    jobSector: 'craft_food',
    workplaceNameTh: 'ตลาดกลางเมือง & คลังสินค้า',
    baseSalary: 175,
    signingBonusCoins: 80,
    energyCost: 23,
    stressGain: 10,
    specialtyDistrict: 'market',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ขายทั้งพืชผักและสินค้าแปรรูปจากฟาร์มในตลาดเมืองได้ราคาเพิ่ม +15%',
    perkEn: '+15% sell price on both crops and crafted goods in City Market',
    accentColor: '#f59e0b',
  },
  {
    id: 'tourism_guide',
    nameTh: 'มัคคุเทศก์ & การท่องเที่ยว',
    nameEn: 'Tourism Guide & Culture',
    categoryTh: 'ท่องเที่ยว & วัฒนธรรม',
    jobSector: 'craft_food',
    workplaceNameTh: 'วัดประจำชุมชน & ย่านเทศกาล',
    baseSalary: 170,
    signingBonusCoins: 80,
    energyCost: 21,
    stressGain: 7,
    specialtyDistrict: 'temple',
    requirementTh: 'เปิดรับสมัครทั่วไป',
    perkTh: 'ร่วมงานเทศกาลประจำเมืองรับเงินรางวัล +50% และความเครียดสะสมต่ำ',
    perkEn: '+50% festival coin rewards and relaxing daily schedule',
    accentColor: '#8b5cf6',
  },
];

export const CAREER_DEF_MAP: Record<LifeCityCareerId, LifeCityCareerDef> = Object.fromEntries(
  LIFE_CITY_CAREERS.map((c) => [c.id, c])
) as Record<LifeCityCareerId, LifeCityCareerDef>;

// Coordinates tuned to the 16:9 isometric city map illustration
export const CITY_DISTRICTS_META: CityDistrictMeta[] = [
  {
    id: 'job_board',
    nameTh: 'กระดานสมัครงาน (Job Board)',
    nameEn: 'City Job Board',
    subtitleTh: 'สมัครงานเมือง (ตำรวจ หมอ ธนาคาร ฯลฯ) และรับรายได้เข้าบัญชี',
    subtitleEn: 'Apply for city roles & work shifts for virtual coins',
    accentHex: '#4f46e5',
    mapX: 46,
    mapY: 72,
  },
  {
    id: 'library',
    nameTh: 'ห้องสมุดกลาง (Library)',
    nameEn: 'City Library',
    subtitleTh: 'อ่านหนังสือ วิจัยทักษะ เพิ่ม XP อาชีพ & เก็บเควสประจำวัน',
    subtitleEn: 'Study, research & boost career skills',
    accentHex: '#0284c7',
    mapX: 31,
    mapY: 31,
  },
  {
    id: 'hospital',
    nameTh: 'โรงพยาบาลชุมชน (Hospital)',
    nameEn: 'Community Hospital',
    subtitleTh: 'เช็กอินตรวจสุขภาพ รักษาอาการเจ็บป่วย ซื้อประกันสุขภาพ',
    subtitleEn: 'Wellness check-in, treat illnesses & health insurance',
    accentHex: '#e11d48',
    mapX: 91,
    mapY: 75,
  },
  {
    id: 'police',
    nameTh: 'สถานีตำรวจ (Police)',
    nameEn: 'Police Station',
    subtitleTh: 'สายตรวจกฎหมาย ประกันตัว งานเสี่ยงผิดกฎหมาย',
    subtitleEn: 'Law patrol, bail, wanted level & black market risk',
    accentHex: '#1e40af',
    mapX: 81,
    mapY: 54,
  },
  {
    id: 'bank',
    nameTh: 'ธนาคารกลางเมือง (Bank)',
    nameEn: 'Central Bank',
    subtitleTh: 'ฝากออมทรัพย์ กู้ยืมเงิน ผ่อนชำระ แลกเพชร',
    subtitleEn: 'Savings interest, loans, credit score & gems',
    accentHex: '#0d9488',
    mapX: 91,
    mapY: 38,
  },
  {
    id: 'gardens',
    nameTh: 'สวนชุมชน & เพื่อนบ้าน',
    nameEn: 'Community Gardens',
    subtitleTh: 'เยี่ยมสวนเพื่อนบ้าน รดน้ำแลกของขวัญ',
    subtitleEn: 'Visit neighbor gardens & help crops grow',
    accentHex: '#16a34a',
    mapX: 16,
    mapY: 22,
  },
  {
    id: 'market',
    nameTh: 'ตลาดกลางเมือง',
    nameEn: 'Central Market',
    subtitleTh: 'ซื้อขายสินค้าเกษตร หุ้นโภคภัณฑ์ & สลากชุมชน',
    subtitleEn: 'Trade crops, fluctuating commodities & lottery',
    accentHex: '#ca8a04',
    mapX: 36,
    mapY: 53,
  },
  {
    id: 'company',
    nameTh: 'ย่านบริษัท & สำนักงาน',
    nameEn: 'Business District',
    subtitleTh: 'ทำงานประจำ ก่อตั้งบริษัท จ้างพนักงาน',
    subtitleEn: 'Work shifts, found a company & hire staff',
    accentHex: '#2563eb',
    mapX: 83,
    mapY: 23,
  },
  {
    id: 'shops',
    nameTh: 'ร้านค้า & คาเฟ่',
    nameEn: 'Shops & Cafe',
    subtitleTh: 'ซื้ออาหาร เครื่องดื่ม ยาสามัญ ของขวัญ',
    subtitleEn: 'Buy meals, coffee, medicine & gifts',
    accentHex: '#ea580c',
    mapX: 16,
    mapY: 74,
  },
  {
    id: 'temple',
    nameTh: 'วัดประจำชุมชน',
    nameEn: 'Community Temple',
    subtitleTh: 'ทำบุญ สมาธิบำบัดเครียด จิตอาสากลับตัว',
    subtitleEn: 'Make merit, meditate free & community service',
    accentHex: '#d97706',
    mapX: 60,
    mapY: 18,
  },
  {
    id: 'lifestyle',
    nameTh: 'บ้านพัก & อสังหาฯ EV',
    nameEn: 'Homes, Real Estate & Pets',
    subtitleTh: 'อัปเกรดบ้าน รถ EV ซื้ออสังหาฯ ปล่อยเช่า แต่งบ้าน & เลี้ยงสัตว์คู่ใจ',
    subtitleEn: 'Upgrade homes, EV vehicles, rental properties & pets',
    accentHex: '#7c3aed',
    mapX: 61,
    mapY: 85,
  },
  {
    id: 'community',
    nameTh: 'จัตุรัสชุมชน & อันดับเมือง',
    nameEn: 'Community Plaza & P2P',
    subtitleTh: 'อันดับเศรษฐีห้องเรียน ตลาด P2P ส่งของขวัญ & เหรียญตราความสำเร็จ',
    subtitleEn: 'City leaderboard, classmate P2P trading, gifts & achievements',
    accentHex: '#059669',
    mapX: 58,
    mapY: 45,
  },
  {
    id: 'school',
    nameTh: 'โรงเรียน & อาคารเรียน 3D',
    nameEn: 'City School Campus',
    subtitleTh: 'เข้าเรียนเสริมทักษะ ติวสอบ เปิดคลังข้อสอบกลาง & ภารกิจอาชีพ',
    subtitleEn: 'Attend classes, study for exams, claim scholarships & career quests',
    accentHex: '#0ea5e9',
    mapX: 69,
    mapY: 27,
  },
];

export const HOME_TIERS: CityHomeDef[] = [
  {
    id: 'dorm',
    nameTh: 'หอพักนักเรียนแสนอบอุ่น',
    priceCoins: 0,
    maxEnergyBonus: 0,
    dailyHappinessBonus: 2,
    dailyStressReduce: 0,
    descTh: 'ที่พักเริ่มต้นสะอาดปลอดภัย พลังงานเต็ม 100 ต่อวัน',
  },
  {
    id: 'condo',
    nameTh: 'สมาร์ทคอนโดใจกลางเมือง',
    priceCoins: 650,
    maxEnergyBonus: 15,
    dailyHappinessBonus: 6,
    dailyStressReduce: 5,
    descTh: 'พลังงานสูงสุด 115 · ฟื้นความสุข +6 และลดความเครียด -5 ทุกวัน',
  },
  {
    id: 'garden_villa',
    nameTh: 'บ้านสวนสมาร์ทโฮมพลังงานแสงอาทิตย์',
    priceCoins: 1800,
    maxEnergyBonus: 30,
    dailyHappinessBonus: 10,
    dailyStressReduce: 10,
    descTh: 'พลังงานสูงสุด 130 · บรรยากาศธรรมชาติลดความเครียด -10/วัน',
  },
  {
    id: 'penthouse',
    nameTh: 'เพนท์เฮาส์หรูริมแม่น้ำเมืองจำลอง',
    priceCoins: 4200,
    maxEnergyBonus: 50,
    dailyHappinessBonus: 15,
    dailyStressReduce: 15,
    descTh: 'ที่พักระดับท็อป พลังงานสูงสุด 150 และความสุขเต็มเปี่ยม',
  },
];

export const VEHICLE_TIERS: CityVehicleDef[] = [
  {
    id: 'walk',
    nameTh: 'เดินเท้า & รถสองแถวชุมชน',
    priceCoins: 0,
    workEnergySavePct: 0,
    prestigeBonus: 0,
    descTh: 'เดินชมวิวรับลมธรรมชาติ ประหยัดงบเริ่มต้น',
  },
  {
    id: 'ebike',
    nameTh: 'จักรยานไฟฟ้า Eco Bike',
    priceCoins: 320,
    workEnergySavePct: 15,
    prestigeBonus: 80,
    descTh: 'ประหยัดพลังงานเวลาทำงานลง 15% เดินทางคล่องตัว',
  },
  {
    id: 'ev_scooter',
    nameTh: 'สกู๊ตเตอร์ EV สมาร์ทซิตี้',
    priceCoins: 880,
    workEnergySavePct: 25,
    prestigeBonus: 220,
    descTh: 'ประหยัดพลังงานเวลาทำงานลง 25% ทันสมัยประหยัดไฟ',
  },
  {
    id: 'ev_sports',
    nameTh: 'รถยนต์ไฟฟ้าพลังงานสะอาด',
    priceCoins: 2400,
    workEnergySavePct: 35,
    prestigeBonus: 600,
    descTh: 'ลดการใช้พลังงานทำงานลง 35% พร้อมเสริมบารมีนักธุรกิจ',
  },
];

export const getVehicleSpeedMultiplier = (vehicleId: CityVehicleId): number => {
  switch (vehicleId) {
    case 'ev_sports':
      return 2.0;
    case 'ev_scooter':
      return 1.65;
    case 'ebike':
      return 1.38;
    default:
      return 1.0;
  }
};

export const CITY_DAILY_QUESTS: CityDailyQuestDef[] = [
  {
    id: 'visit_library',
    titleTh: 'เยี่ยมชมห้องสมุดกลาง',
    titleEn: 'Visit the Library',
    descTh: 'แวะห้องสมุดอ่านหนังสือทบทวนหรือช่วยงานวิจัยทักษะ',
    targetDistrict: 'library',
    target: 1,
    rewardCoins: 90,
    rewardXp: 25,
    rewardGems: 1,
  },
  {
    id: 'checkin_hospital',
    titleTh: 'เช็กอินตรวจสุขภาพที่โรงพยาบาล',
    titleEn: 'Check into the Hospital',
    descTh: 'แวะโรงพยาบาลชุมชนเพื่อตรวจสุขภาพ พักฟื้น หรือเข้าเวรอาสา',
    targetDistrict: 'hospital',
    target: 1,
    rewardCoins: 95,
    rewardXp: 25,
    rewardGems: 0,
  },
  {
    id: 'job_board_work',
    titleTh: 'สมัครงานหรือลงเวลาทำงานบนกระดานงาน',
    titleEn: 'Apply & Work a City Job',
    descTh: 'เปิดกระดานสมัครงานเมือง (ตำรวจ หมอ ธนาคาร ฯลฯ) และรับค่าตอบแทน',
    targetDistrict: 'job_board',
    target: 1,
    rewardCoins: 110,
    rewardXp: 30,
    rewardGems: 1,
  },
  {
    id: 'civic_bank_police',
    titleTh: 'แวะธนาคาร สถานีตำรวจ หรือวัดชุมชน',
    titleEn: 'Visit Bank, Police, or Temple',
    descTh: 'ฝากเงิน กู้ยืม ออกสายตรวจตำรวจ หรือทำบุญที่วัดประจำเมือง',
    targetDistrict: 'bank',
    target: 1,
    rewardCoins: 85,
    rewardXp: 20,
    rewardGems: 0,
  },
  {
    id: 'market_gardens',
    titleTh: 'แวะตลาดกลางหรือเยี่ยมสวนเพื่อนบ้าน',
    titleEn: 'Visit Market or Gardens',
    descTh: 'ซื้อขายสินค้าโภคภัณฑ์ในตลาดกลาง หรือช่วยรดน้ำสวนเพื่อน',
    targetDistrict: 'market',
    target: 1,
    rewardCoins: 80,
    rewardXp: 20,
    rewardGems: 0,
  },
  {
    id: 'calm_ghosts',
    titleTh: 'ช่วยผีหลงทางกลับบ้าน',
    titleEn: 'Guide the Lost Ghosts Home',
    descTh: 'เดินเข้าใกล้ผีประจำเมืองให้ครบ 2 ตน แล้วรับรางวัลได้วันละครั้ง',
    targetDistrict: 'community',
    target: 2,
    rewardCoins: 100,
    rewardXp: 30,
    rewardGems: 1,
  },
];

export const CITY_LIFE_EVENTS: CityLifeEvent[] = [
  {
    id: 'temple_fair',
    titleTh: 'เทศกาลงานวัดและตลาดนัดแสงสีประจำปี',
    descTh: 'ชาวเมืองทุกคนออกมาเดินเที่ยวงานวัดริมแม่น้ำ บรรยากาศคึกคักสุดๆ คุณจะทำอะไรดี?',
    categoryTh: 'กิจกรรมชุมชน',
    options: [
      { id: 'booth', labelTh: 'เปิดบูธขายของในงาน (+180 เหรียญ)', hintTh: 'เหนื่อยนิดหน่อยแต่รายได้ดี', coinDelta: 180, energyDelta: -15, happinessDelta: 8 },
      { id: 'merit', labelTh: 'ร่วมทำบุญปิดทอง (-80 เหรียญ · +20 บุญ)', hintTh: 'ใจสงบ ความสุขพุ่ง', coinDelta: -80, happinessDelta: 18, stressDelta: -16, karmaDelta: 20 },
      { id: 'stroll', labelTh: 'เดินเล่นชมงานฟรี', hintTh: 'คลายเครียดฟรีๆ', coinDelta: 0, happinessDelta: 12, stressDelta: -12 },
    ],
  },
  {
    id: 'tech_boom',
    titleTh: 'ข่าวด่วน: กองทุนสตาร์ทอัพเมืองเปิดรับหุ้นส่วน',
    descTh: 'กลุ่มนักพัฒนาซอฟต์แวร์ชวนคุณร่วมลงขันโปรเจกต์ Smart City App ระยะสั้น',
    categoryTh: 'โอกาสการเงิน',
    options: [
      { id: 'invest', labelTh: 'ร่วมลงทุน 200 เหรียญ (+กำไรสุทธิ +140)', hintTh: 'ได้ทั้งเงินและเครดิตสกอร์', coinDelta: 140, creditDelta: 15, happinessDelta: 6 },
      { id: 'advise', labelTh: 'ช่วยเป็นที่ปรึกษาฟรี (+เครดิต & มิตรภาพ)', hintTh: 'ไม่เสียเงิน ได้ชื่อเสียง', coinDelta: 45, creditDelta: 10, karmaDelta: 8 },
    ],
  },
  {
    id: 'monsoon_rain',
    titleTh: 'พายุฝนฤดูร้อนพัดผ่านเมืองจำลอง',
    descTh: 'ฝนตกหนักตั้งแต่เช้า อากาศเย็นลงและถนนลื่น ระวังป่วยไข้หวัด!',
    categoryTh: 'สภาพอากาศ',
    options: [
      { id: 'care', labelTh: 'ซื้อชาสมุนไพรอุ่นๆ (-45 เหรียญ)', hintTh: 'ป้องกันอาการป่วยและฟื้นพลัง', coinDelta: -45, healthDelta: 12, energyDelta: 15, stressDelta: -8 },
      { id: 'work_hard', labelTh: 'ลุยฝนออกไปรับจ๊อบเสริม (+120 เหรียญ)', hintTh: 'ได้เงินแต่อาจเสียพลังชีวิต', coinDelta: 120, healthDelta: -12, energyDelta: -15, stressDelta: 10 },
    ],
  },
  {
    id: 'health_campaign',
    titleTh: 'โรงพยาบาลจัดบูธตรวจสุขภาพ & วิ่งมาราธอนชุมชน',
    descTh: 'หมอณัฐเชิญชวนพลเมืองร่วมตรวจสุขภาพประจำเดือนฟรีที่ลานกลางเมือง',
    categoryTh: 'สุขภาพ',
    options: [
      { id: 'marathon', labelTh: 'ร่วมวิ่งเพื่อสุขภาพ (+HP +ความสุข)', hintTh: 'ฟรี! สุขภาพแข็งแรงขึ้น', coinDelta: 0, healthDelta: 15, happinessDelta: 14, stressDelta: -14, energyDelta: -10 },
      { id: 'donate_med', labelTh: 'บริจาคสมทบทุนเครื่องมือแพทย์ (-100 เหรียญ)', hintTh: 'ได้แต้มบุญสูงและชื่อเสียง', coinDelta: -100, karmaDelta: 22, creditDelta: 12, happinessDelta: 15 },
    ],
  },
  {
    id: 'ponzi_scam_check',
    titleTh: 'แจ้งเตือนภัย: คนแปลกหน้าชวนลงทุน "กำไร 300% ใน 1 วัน"',
    descTh: 'มีข้อความส่งตรงชวนโอนเงินเข้าแอปลงทุนลึกลับ อ้างว่าได้กำไร 3 เท่าในวันเดียวโดยไม่ต้องทำงาน',
    categoryTh: 'ภูมิคุ้มกันการเงิน',
    options: [
      { id: 'reject_scam', labelTh: 'ตรวจสอบข้อมูลและปฏิเสธทันที (ปลอดภัย!)', hintTh: 'ได้เครดิตสกอร์ +18 และภูมิคุ้มกันการเงิน', coinDelta: 35, creditDelta: 18, karmaDelta: 12, happinessDelta: 6 },
      { id: 'fall_for_scam', labelTh: 'ลองโอนเงิน 220 เหรียญเสี่ยงดวงดู', hintTh: 'เสี่ยงถูกมิจฉาชีพเชิดเงินหนีและเครดิตตก', coinDelta: -220, creditDelta: -25, stressDelta: 18, happinessDelta: -14 },
    ],
  },
  {
    id: 'emergency_repair_bill',
    titleTh: 'เหตุฉุกเฉิน: หลังคารั่วและอุปกรณ์ทำงานขัดข้อง',
    descTh: 'ระบบน้ำไฟในห้องพักและอุปกรณ์ทำงานเกิดขัดข้องกะทันหัน ต้องตัดสินใจจัดการทันทีก่อนบานปลาย',
    categoryTh: 'วิกฤตค่าใช้จ่าย',
    options: [
      { id: 'pro_repair', labelTh: 'เรียกช่างซ่อมมาตรฐาน (-110 เหรียญ)', hintTh: 'จบปัญหาทันที ไม่เสียพลังงาน', coinDelta: -110, creditDelta: 6, stressDelta: -4 },
      { id: 'diy_fix', labelTh: 'ลงมือซ่อมเองด้วยทักษะช่าง (-28 ⚡ · -30 เหรียญ)', hintTh: 'ประหยัดเงินแต่เหนื่อยมาก', coinDelta: -30, energyDelta: -28, stressDelta: 12, healthDelta: -4 },
    ],
  },
  {
    id: 'inflation_food_spike',
    titleTh: 'ภาวะค่าครองชีพพุ่ง: ราคาสินค้าอุปโภคบริโภคปรับตัวสูงขึ้น',
    descTh: 'สัปดาห์นี้วัตถุดิบและค่าเดินทางในเมืองแพงขึ้น คุณจะวางแผนปรับพฤติกรรมใช้ชีวิตอย่างไร?',
    categoryTh: 'เศรษฐกิจจริง',
    options: [
      { id: 'cook_budget', labelTh: 'ทำอาหารจากผลผลิตฟาร์มเอง (-25 เหรียญ)', hintTh: 'ประหยัดและสุขภาพดี', coinDelta: -25, healthDelta: 8, energyDelta: 12, happinessDelta: 4 },
      { id: 'ot_push', labelTh: 'รับงานล่วงเวลาชดเชยรายจ่าย (+150 เหรียญ)', hintTh: 'ได้เงินหมุนเพิ่มแต่ความเครียดพุ่ง', coinDelta: 150, energyDelta: -22, stressDelta: 18 },
    ],
  },
  {
    id: 'career_upskill_workshop',
    titleTh: 'เวิร์กช็อปทักษะแห่งอนาคต: AI & บริหารการเงินส่วนบุคคล',
    descTh: 'ศูนย์การเรียนรู้เปิดอบรมเข้มข้น 1 วัน ช่วยเพิ่มโอกาสก้าวหน้าในสายอาชีพและเครดิตความน่าเชื่อถือ',
    categoryTh: 'พัฒนาทักษะชีวิต',
    options: [
      { id: 'join_course', labelTh: 'ลงทะเบียนเรียน (-90 เหรียญ · +เครดิต +สุข)', hintTh: 'ลงทุนพัฒนาตัวเองระยะยาว', coinDelta: -90, creditDelta: 20, happinessDelta: 12, energyDelta: -12 },
      { id: 'skip_course', labelTh: 'เก็บเงินสดไว้สำรองฉุกเฉิน (ไม่เสียเงิน)', hintTh: 'ปลอดภัยต่อสภาพคล่องวันนี้', coinDelta: 0, stressDelta: -4 },
    ],
  },
];

export const COMPANY_SECTORS: CompanySectorDef[] = [
  {
    id: 'tech_ai',
    nameTh: 'เทคโนโลยี & AI',
    taglineTh: 'ซอฟต์แวร์ นวัตกรรม และดิจิทัล',
    perkTh: 'ปันผลบริษัท +12%/วัน และรับโบนัส +12 XP ทุกเช้าที่ขึ้นวันใหม่',
  },
  {
    id: 'food_cafe',
    nameTh: 'อาหาร & คาเฟ่ชุมชน',
    taglineTh: 'คาเฟ่ เบเกอรี่ และอาหารสุขภาพ',
    perkTh: 'ผ่อนคลายความเครียดเพิ่ม -6%/วัน และความสุขชาวเมือง +4% ทุกเช้า',
  },
  {
    id: 'retail_ecom',
    nameTh: 'ค้าปลีก & อีคอมเมิร์ซ',
    taglineTh: 'ร้านค้าออนไลน์และโลจิสติกส์',
    perkTh: 'ปันผลบริษัท +10%/วัน และเพิ่ม Credit Score +4 ทุกวัน',
  },
  {
    id: 'real_estate',
    nameTh: 'อสังหาฯ & บริหารเมือง',
    taglineTh: 'พัฒนาที่ดินและอาคารให้เช่า',
    perkTh: 'เพิ่มภาษีอาคาร 3D และรายได้อสังหาฯ รายวัน +20%',
  },
];

export const CITY_POPULATION_MILESTONES: CityPopulationMilestoneDef[] = [
  {
    id: 'pop_65',
    targetPopulation: 65,
    titleTh: 'หมู่บ้านคึกคัก (65 คน)',
    descTh: 'วางบ้านหรือร้านค้าเพิ่มจนประชากรเมืองแตะ 65 คน',
    rewardCoins: 160,
    rewardGems: 2,
    rewardCredit: 15,
  },
  {
    id: 'pop_100',
    targetPopulation: 100,
    titleTh: 'ย่านชุมชนน่าอยู่ (100 คน)',
    descTh: 'ขยายผังเมืองและอัปเกรดอาคารจนประชากรถึง 100 คน',
    rewardCoins: 280,
    rewardGems: 3,
    rewardCredit: 20,
  },
  {
    id: 'pop_160',
    targetPopulation: 160,
    titleTh: 'เมืองการค้าเติบโต (160 คน)',
    descTh: 'พัฒนาเมืองจำลอง 3D จนมีพลเมือง 160 คน',
    rewardCoins: 460,
    rewardGems: 5,
    rewardCredit: 25,
  },
  {
    id: 'pop_240',
    targetPopulation: 240,
    titleTh: 'มหานครชีวิต 3D (240 คน)',
    descTh: 'สร้างมหานครในฝันครบระดับสูงสุด 240 คน',
    rewardCoins: 800,
    rewardGems: 8,
    rewardCredit: 35,
  },
];

export const SCAM_SCHEMES: ScamSchemeDef[] = [
  {
    id: 'call_center_police',
    patternNameTh: 'แก๊งคอลเซ็นเตอร์แอบอ้างเจ้าหน้าที่',
    senderTitleTh: 'สายด่วนอ้าง "ร้อยเวรฯ สภ.เมือง"',
    channelTh: 'สายโทรเข้าด่วน (+697)',
    headlineTh: 'บัญชีของคุณพัวพันการฟอกเงิน! ต้องโอนมาตรวจสอบ',
    messageTh:
      'สวัสดีครับ ผมโทรจากศูนย์ปราบปรามฯ พบชื่อคุณเปิดบัญชีม้า หากไม่อยากถูกอายัดทรัพย์ทันที ให้แอดไลน์และโอนเงินค้ำประกัน 380 เหรียญ เพื่อแสดงความบริสุทธิ์ภายใน 10 นาที!',
    redFlagTh: 'จุดสังเกต: ตำรวจจริงไม่มีการสั่งให้โอนเงินผ่านไลน์เพื่อตรวจสอบบัญชีเด็ดขาด',
    trapButtonTh: 'รีบโอนค้ำประกัน 380🪙 แสดงความบริสุทธิ์',
    demandAmount: 380,
    reportRewardCoins: 95,
    accentHex: '#e11d48',
  },
  {
    id: 'phishing_sms_parcel',
    patternNameTh: 'SMS ปลอมลิงก์ดูดเงิน / พัสดุตกค้าง',
    senderTitleTh: 'แจ้งเตือนพัสดุเร่งด่วน (Flash-VIP-Link)',
    channelTh: 'ข้อความ SMS',
    headlineTh: 'พัสดุมีปัญหาค้างจ่าย 240 เหรียญ กดลิงก์ยืนยัน OTP',
    messageTh:
      'คุณมีพัสดุมูลค่าสูงรอจัดส่งแต่ที่อยู่ไม่ชัดเจน กรุณากดลิงก์ bit.ly/verify-city-pay และกรอกรหัส OTP พร้อมชำระค่าดำเนินการ 240 เหรียญ มิฉะนั้นจะถูกปรับ!',
    redFlagTh: 'จุดสังเกต: ลิงก์แปลกปลอมขอ OTP และเร่งให้จ่ายค่าปรับพัสดุที่ไม่ได้สั่ง',
    trapButtonTh: 'กดลิงก์กรอก OTP & จ่าย 240🪙',
    demandAmount: 240,
    reportRewardCoins: 70,
    accentHex: '#f97316',
  },
  {
    id: 'ponzi_crypto_300',
    patternNameTh: 'แชร์ลูกโซ่ & เหรียญคริปโตกำไรทิพย์',
    senderTitleTh: 'โค้ชบิ๊ก เทรดดิ้ง VIP',
    channelTh: 'แชทชวนลงทุน',
    headlineTh: 'ลงขันกองทุน AI เมือง 450 เหรียญ รับปันผล 300% พรุ่งนี้!',
    messageTh:
      'น้องครับ พี่มีโควต้า VIP เหลือ 1 ที่สุดท้าย! โอน 450 เหรียญเข้าแอปลงทุนของกลุ่มเรา การันตีผลตอบแทน 300% ใน 24 ชม. ถอนได้ทันทีไม่มีความเสี่ยง!',
    redFlagTh: 'จุดสังเกต: อ้างการันตีกำไรสูงเกินจริง 300% ในวันเดียวโดยไม่บอกความเสี่ยง',
    trapButtonTh: 'โอนลงทุนกองทุน VIP 450🪙 (หวัง 300%)',
    demandAmount: 450,
    reportRewardCoins: 110,
    accentHex: '#8b5cf6',
  },
  {
    id: 'romance_emergency',
    patternNameTh: 'Romance Scam ปลอมโปรไฟล์หลอกรัก',
    senderTitleTh: 'คุณหมออลิซ (ทักจากต่างประเทศ)',
    channelTh: 'แชทโซเชียล',
    headlineTh: 'ส่งของขวัญมาให้แต่ติดศุลกากร ขอยืม 300 เหรียญด่วน',
    messageTh:
      'เธอคนดี... เราส่งนาฬิกาหรูและทองคำมาเซอร์ไพรส์เธอแล้วนะ แต่ตอนนี้ติดด่านศุลกากรต้องจ่ายค่าเคลียร์ 300 เหรียญก่อน โอนให้หน่อยนะ เดี๋ยวถึงไทยคืนให้สองเท่าเลย',
    redFlagTh: 'จุดสังเกต: คนที่เพิ่งรู้จักออนไลน์อ้างส่งของมีค่าแล้วให้ช่วยจ่ายค่าภาษีศุลกากร',
    trapButtonTh: 'โอนช่วยค่าเคลียร์ศุลกากร 300🪙',
    demandAmount: 300,
    reportRewardCoins: 85,
    accentHex: '#ec4899',
  },
  {
    id: 'task_job_deposit',
    patternNameTh: 'มิจฉาชีพหลอกทำงานกดไลก์โอนมัดจำ',
    senderTitleTh: 'แอดมินรับสมัครงานเสริมรายได้สูง',
    channelTh: 'ป๊อปอัปโฆษณางาน',
    headlineTh: 'งานกดถูกใจคลิปวันละ 800 เหรียญ! แค่สำรองทุน 210 เหรียญ',
    messageTh:
      'รับสมัครคนช่วยกดไลก์สินค้า ทำงานที่บ้านได้เงินชัวร์ รอบแรกลองโอนเงินเปิดระบบ 210 เหรียญก่อน แล้วระบบจะโอนคืนพร้อมโบนัส +400 เหรียญทันที!',
    redFlagTh: 'จุดสังเกต: งานสุจริตจะไม่มีการบังคับให้ผู้สมัครโอนเงินมัดจำล่วงหน้า',
    trapButtonTh: 'โอนสำรองเปิดระบบงาน 210🪙',
    demandAmount: 210,
    reportRewardCoins: 75,
    accentHex: '#0ea5e9',
  },
  {
    id: 'fake_lottery_tax',
    patternNameTh: 'หลอกถูกรางวัลใหญ่ & สลากทิพย์',
    senderTitleTh: 'ฝ่ายกิจกรรมผู้โชคดีเมือง (ปลอม)',
    channelTh: 'อีเมล & แชท',
    headlineTh: 'ยินดีด้วย! คุณได้สมาร์ทโฟนและเงินรางวัล 5,000 เหรียญ',
    messageTh:
      'คุณคือผู้โชคดีอันดับ 1 ประจำสัปดาห์! หากต้องการรับรางวัลเงินสด 5,000 เหรียญ กรุณาโอนค่าธรรมเนียมภาษี 7% เป็นเงิน 350 เหรียญเข้าบัญชีเจ้าหน้าที่ก่อนจัดส่ง',
    redFlagTh: 'จุดสังเกต: ไม่เคยส่งชิงโชคแต่แจ้งถูกรางวัลใหญ่แล้วบังคับโอนภาษีล่วงหน้า',
    trapButtonTh: 'โอนค่าภาษี 350🪙 เพื่อรับ 5,000🪙',
    demandAmount: 350,
    reportRewardCoins: 90,
    accentHex: '#eab308',
  },
  {
    id: 'bank_app_lock',
    patternNameTh: 'SMS ธนาคารปลอมแจ้งบัญชีถูกล็อก',
    senderTitleTh: 'CityBank-Security (ปลอม)',
    channelTh: 'SMS & ลิงก์ปลอม',
    headlineTh: 'ตรวจพบความผิดปกติ! กดอัปเดตแอปธนาคารใน 5 นาที',
    messageTh:
      'บัญชีธนาคารเมืองของคุณกำลังจะถูกระงับเนื่องจากไม่ยืนยันตัวตน NDID กรุณากดลิงก์ citybank-th-verify.vip และยืนยันยอดเงิน 420 เหรียญเพื่อปลดล็อกด่วน!',
    redFlagTh: 'จุดสังเกต: ธนาคารจริงไม่ส่งลิงก์ผ่าน SMS ให้กรอกรหัสผ่านหรือโอนเงินปลดล็อก',
    trapButtonTh: 'กดลิงก์ยืนยัน & กรอกรหัสผ่าน (420🪙)',
    demandAmount: 420,
    reportRewardCoins: 105,
    accentHex: '#dc2626',
  },
  {
    id: 'electric_refund_scam',
    patternNameTh: 'การไฟฟ้าฯ ปลอมหลอกคืนเงินค่าไฟเกิน',
    senderTitleTh: 'เจ้าหน้าที่ กฟน./กฟภ. (แอบอ้าง)',
    channelTh: 'แอปแชท + ไฟล์ APK',
    headlineTh: 'คุณจ่ายค่าไฟบ้านเกิน 180 เหรียญ ติดตั้งแอปขอรับเงินคืน',
    messageTh:
      'ระบบคำนวณมิเตอร์ผิดพลาด คุณมีสิทธิ์รับค่าไฟคืนทันที! เพียงดาวน์โหลดไฟล์ "RefundMeter.apk" และกรอกรหัสยืนยัน 290 เหรียญเพื่อผูกบัญชีรับเงินคืน',
    redFlagTh: 'จุดสังเกต: ห้ามติดตั้งไฟล์ .apk นอกสโตร์และห้ามบอกรหัสผ่านแอปธนาคารเด็ดขาด',
    trapButtonTh: 'ดาวน์โหลดไฟล์ขอรับเงินคืน (-290🪙)',
    demandAmount: 290,
    reportRewardCoins: 85,
    accentHex: '#0284c7',
  },
  {
    id: 'fast_loan_fee',
    patternNameTh: 'เงินกู้ออนไลน์ดอกเบี้ย 0% หลอกโอนค่าปลดล็อก',
    senderTitleTh: 'สินเชื่อด่วนอนุมัติไว 3 นาที',
    channelTh: 'แชทปล่อยกู้เถื่อน',
    headlineTh: 'วงเงิน 10,000 เหรียญอนุมัติแล้ว! โอนค่ามัดจำสัญญา 320 เหรียญ',
    messageTh:
      'เอกสารของคุณผ่านอนุมัติ 10,000 เหรียญเรียบร้อย แต่กรอกเลขบัญชีผิดระบบเลยล็อก ต้องโอนค่าปลดล็อกระบบ 320 เหรียญมาก่อน ถึงจะถอนเงินกู้ทั้งหมดได้!',
    redFlagTh: 'จุดสังเกต: มุก "กรอกเลขบัญชีผิดต้องโอนค่าปลดล็อกก่อน" เป็นกลโกงเงินกู้ออนไลน์ 100%',
    trapButtonTh: 'โอนค่าปลดล็อกระบบ 320🪙',
    demandAmount: 320,
    reportRewardCoins: 95,
    accentHex: '#7c3aed',
  },
];

export const THIEF_TYPES: ThiefDef[] = [
  {
    id: 'pickpocket_market',
    nameTh: 'โจรล้วงกระเป๋าย่านตลาด',
    titleTh: 'ไอ้มือไวแฝงตัวในตลาดนัด',
    sceneTh: 'จังหวะเดินเบียดเสียดในย่านร้านค้าและตลาดกลาง',
    descTh: 'จ้องขโมยเงินสดในกระเป๋า! (เงินที่ฝากธนาคารไว้จะปลอดภัยจากโจรล้วงกระเป๋า 100%)',
    stealBaseCoins: 140,
    rewardCoins: 110,
    accentHex: '#f59e0b',
  },
  {
    id: 'burglar_house',
    nameTh: 'โจรย่องเบางัดที่พัก',
    titleTh: 'หัวขโมยซุ่มดูบ้านพักยามเผลอ',
    sceneTh: 'ลักลอบปีนรั้วเข้ามาสำรวจทรัพย์สินที่บ้านพัก',
    descTh: 'หากเลี้ยงสุนัขเฝ้าบ้าน (ชิบะ) หรือนกฮูกเอไอ หรืออัปเกรดบ้านระดับสูง จะช่วยสกัดจับได้ง่ายมาก!',
    stealBaseCoins: 220,
    rewardCoins: 165,
    accentHex: '#6366f1',
  },
  {
    id: 'mugger_night',
    nameTh: 'โจรดักปล้นซอยมืดยามวิกาล',
    titleTh: 'คนร้ายสวมฮู้ดดักซุ่มริมตรอกมืด',
    sceneTh: 'เข้ามาประชิดตัวในย่านเปลี่ยวตอนกลางคืนหรือใกล้บ่อนลับ',
    descTh: 'ข่มขู่ชิงเงินสดในตัว เลือกสู้หนี โทรแจ้งสายตรวจจับกุม หรือยอมส่งเงินเพื่อความปลอดภัย',
    stealBaseCoins: 280,
    rewardCoins: 210,
    accentHex: '#dc2626',
  },
  {
    id: 'cyber_hacker',
    nameTh: 'แฮกเกอร์เจาะรหัสกระเป๋าเงิน',
    titleTh: 'โจรไซเบอร์ลักลอบขโมยโทเคนเมือง',
    sceneTh: 'ตรวจพบการล็อกอินแปลกปลอมเข้ากระเป๋าเงินดิจิทัลของคุณ',
    descTh: 'รีบกดล็อกบัญชีและแจ้งตำรวจไซเบอร์ทันทีเพื่อยึดรางวัลจับกุมและป้องกันเงินหาย!',
    stealBaseCoins: 260,
    rewardCoins: 185,
    accentHex: '#0ea5e9',
  },
  {
    id: 'snatcher_bike',
    nameTh: 'แก๊งมอเตอร์ไซค์วิ่งราวกระเป๋า',
    titleTh: 'คนร้ายขี่รถปาดหน้าฉกทรัพย์ริมถนน',
    sceneTh: 'ขี่รถไม่ติดแผ่นป้ายทะเบียนพุ่งเข้ามาชิงทรัพย์ข้างทาง',
    descTh: 'อาศัยความเร็วโฉบฉวยเงินสด! รีบแจ้งวิทยุสกัดจับหรือหลบเข้าที่ปลอดภัยทันที',
    stealBaseCoins: 190,
    rewardCoins: 150,
    accentHex: '#ea580c',
  },
  {
    id: 'vehicle_carjacker',
    nameTh: 'แก๊งโจรกรรมรถ & งัดแบต EV',
    titleTh: 'ขบวนการลักรถหรูและอะไหล่ไฟฟ้า',
    sceneTh: 'พบคนร้ายกำลังแอบงัดแงะยานพาหนะของคุณในลานจอดรถ',
    descTh: 'จ้องขโมยเงินซ่อมและอะไหล่ EV! หากแจ้งตำรวจทันจะได้รางวัลนำจับก้อนโต',
    stealBaseCoins: 320,
    rewardCoins: 240,
    accentHex: '#4f46e5',
  },
  {
    id: 'fake_delivery_thief',
    nameTh: 'โจรปลอมเป็นพนักงานส่งพัสดุ',
    titleTh: 'มิจฉาชีพแฝงตัวดูลาดเลาหน้าบ้าน',
    sceneTh: 'กดกริ่งอ้างมาส่งของเก็บเงินปลายทางเพื่อสอดแนมเข้าบ้าน',
    descTh: 'หลอกให้เปิดประตูบ้านแล้วฉกของมีค่า! อย่าเปิดรับพัสดุที่ไม่ได้สั่งและแจ้ง รปภ./ตำรวจทันที',
    stealBaseCoins: 210,
    rewardCoins: 165,
    accentHex: '#d97706',
  },
  {
    id: 'safe_cracker',
    nameTh: 'มือเซฟย่องเบากลางดึก',
    titleTh: 'จอมโจรชุดดำผู้เชี่ยวชาญงัดตู้เซฟ',
    sceneTh: 'แอบย่องเข้าบ้านตอนดึกเพื่อเจาะเซฟเก็บเงินสดส่วนตัว',
    descTh: 'อันตรายสูงมากหากพกเงินสดไว้กับตัวเยอะ! สัตว์เลี้ยงเฝ้าบ้านช่วยเห่าเตือนภัยได้ทันท่วงที',
    stealBaseCoins: 350,
    rewardCoins: 260,
    accentHex: '#9f1239',
  },
];

export const UNDERGROUND_GAMES: Array<{
  id: UndergroundGameId;
  nameTh: string;
  descTh: string;
  payoutLabelTh: string;
}> = [
  {
    id: 'hilo_high_low',
    nameTh: 'ไฮโลใต้ดิน (สูง / ต่ำ)',
    descTh: 'ทอยลูกเต๋า 3 ลูก: 4-10 แต้มออกต่ำ, 11-17 แต้มออกสูง (ออกตองเจ้ามือกิน)',
    payoutLabelTh: 'ชนะได้ 2.0×',
  },
  {
    id: 'hilo_triple',
    nameTh: 'แทงตองไฮโลเสี่ยงสูง',
    descTh: 'ลุ้นลูกเต๋าทั้ง 3 ลูกออกเลขเดียวกันทั้งหมด อัตราจ่ายสูงลิ่ว!',
    payoutLabelTh: 'ชนะได้ 6.0×',
  },
  {
    id: 'pok_deng_21',
    nameTh: 'ไพ่ป๊อกเด้ง 21 ใต้ดิน',
    descTh: 'ดวลแต้มไพ่กับเจ้ามือบ่อนเถื่อน ยิ่งลงเงินหนักตำรวจยิ่งเพ่งเล็ง',
    payoutLabelTh: 'ชนะได้ 2.1×',
  },
  {
    id: 'underground_wheel',
    nameTh: 'วงล้อรูเล็ตเถื่อน',
    descTh: 'หมุนวงล้อลุ้นตัวคูณ 0× / 0.5× / 1.5× / 2.5× / 3.5× แบบไร้กฎหมายคุ้มครอง',
    payoutLabelTh: 'ลุ้นสูงสุด 3.5×',
  },
  {
    id: 'underground_lotto_2d',
    nameTh: 'หวยใต้ดิน 2 ตัว (เจ้ามือเถื่อน)',
    descTh: 'แทงเลขท้าย 2 หลัก 00–99 จ่ายหนักตรงเป๊ะ 55× · กลับเลข 4× (สายตรวจเพ่งเล็งหนัก +10% เสี่ยงจับ!)',
    payoutLabelTh: 'ตรงเป๊ะ 55×',
  },
];

export const CITY_SECURITY_UPGRADES: CitySecurityUpgradeDef[] = [
  {
    id: 'scam_shield_app',
    nameTh: 'แอป ScamShield AI กันสายหลอก',
    priceCoins: 220,
    perkTh: 'สแกนพิรุธอัตโนมัติ + ลดเสียหายโดนหลอก 65% + โบนัสแจ้งจับ +25%',
    descTh: 'ระบบตรวจสอบเบอร์มิจฉาชีพและลิงก์ปลอมบนมือถือแบบเรียลไทม์',
  },
  {
    id: 'smart_door_lock',
    nameTh: 'กลอนประตูดิจิทัล & สัญญาณกันขโมย',
    priceCoins: 340,
    perkTh: 'ลดเงินสดที่ถูกโจรฉก -55% และเพิ่มโอกาสสกัดโจร +15%',
    descTh: 'ปกป้องบ้านพักและกระเป๋าเงินจากโจรย่องเบาและแก๊งงัดตู้เซฟ',
  },
  {
    id: 'cctv_network',
    nameTh: 'กล้องวงจรปิด AI เชื่อมตรงสายตรวจ',
    priceCoins: 460,
    perkTh: 'โอกาสสายตรวจจับโจรพุ่ง ≥ 92% และลดความเสี่ยงในเมือง',
    descTh: 'บันทึกหลักฐานภาพชัดระดับ 4K ส่งตรงถึงสถานีตำรวจทันทีเมื่อมีโจรบุก',
  },
  {
    id: 'cyber_fraud_insurance',
    nameTh: 'ประกันภัยไซเบอร์ & ทรัพย์สินถูกโจรกรรม (7 วัน)',
    priceCoins: 320,
    durationDays: 7,
    perkTh: 'ชดเชยเงินคืนทันที 75% หากถูก Scammer หลอกหรือถูกโจรปล้น!',
    descTh: 'คุ้มครองเงินสดและบัญชีจากการหลอกลวงหรือโจรกรรมนาน 7 วันในเกม',
  },
];

export const BLACK_MARKET_ITEMS: BlackMarketItemDef[] = [
  {
    id: 'burner_phone',
    nameTh: 'ซิมม้า & มือถือเครื่องสำรอง',
    priceCoins: 140,
    suspicionGain: 22,
    effectTh: 'กดใช้เพื่อลดความร้อนบ่อน (Heat) -25 หน่วยทันที',
    descTh: 'ช่วยกลบร่องรอยการติดต่อในซอยมืด แต่เพิ่มความน่าสงสัยเมื่อถูกตรวจค้น',
  },
  {
    id: 'police_scanner',
    nameTh: 'วิทยุดักฟังคลื่นสายตรวจ (1 วัน)',
    priceCoins: 220,
    suspicionGain: 28,
    effectTh: 'ลดโอกาสตำรวจบุกบ่อนลง -10% ตลอดทั้งวัน',
    descTh: 'คอยฟังจังหวะตำรวจตั้งด่านเพื่อหลบการบุกจับในบ่อนเถื่อน',
  },
  {
    id: 'fake_alibi_pass',
    nameTh: 'บัตรผ่าน & ข้ออ้างพยานเท็จ',
    priceCoins: 260,
    suspicionGain: 32,
    effectTh: 'กดใช้เพื่อลบดาวหมายจับ 1 ★ หรือใช้ลดโทษ',
    descTh: 'ของเถื่อนจากนายหน้าใต้ดิน ใช้กลบเกลื่อนร่องรอยคดีเล็กน้อย',
  },
  {
    id: 'luxury_smuggled_watch',
    nameTh: 'นาฬิกาหรูหนีภาษี (ของร้อน)',
    priceCoins: 190,
    suspicionGain: 30,
    effectTh: 'กดใช้เพิ่มความสุข +24 และเอาไปจำนำหมุนเงินได้ราคาสูง',
    descTh: 'สินค้าหลุดจำนำราคาถูกผิดปกติ ระวังสายตรวจสุ่มตรวจเจอของโจร!',
  },
  {
    id: 'insider_lotto_tip',
    nameTh: 'โพยเลขวงในเจ้ามือเถื่อน',
    priceCoins: 180,
    suspicionGain: 18,
    effectTh: 'กดใช้เพื่อรับตั๋วลอตเตอรี่ VIP ลุ้นแจ็กพอตฟรี 1 ใบทันที',
    descTh: 'เบาะแสจากวงในโต๊ะพนันที่ลักลอบปล่อยเลขเด็ดเข้าระบบสลาก',
  },
];

export const MULTI_STEP_SCAMS: MultiStepScamDef[] = [
  {
    id: 'romance_crypto_vip',
    titleTh: 'สแกมเมอร์สายหวานชวนเทรดคริปโต (แก๊งหมูอ้วน)',
    personaTh: 'คุณอลิซ · เทรดเดอร์อิสระ VIP',
    channelTh: 'แชทส่วนตัว 3 วันติด',
    accentHex: '#db2777',
    steps: [
      {
        headlineTh: 'ขั้นที่ 1/3: ตีสนิท & ป้อนกำไรล่อใจให้ตายใจ',
        messageTh: 'ทักมาคุยหวานซึ้งชวนลองลงพอร์ตเริ่มต้นแค่ 150 เหรียญ บอกว่าจะช่วยสอนเทรดให้ได้กำไรชัวร์ๆ',
        baitInvestCoins: 150,
        baitReturnCoins: 225,
        redFlagTh: 'มิจฉาชีพมักยอมจ่ายกำไรเล็กๆ ในรอบแรกเพื่อให้เหยื่อเชื่อใจและทุ่มเงินก้อนใหญ่ในรอบถัดไป!',
      },
      {
        headlineTh: 'ขั้นที่ 2/3: เร่งให้โอนอัปเกรดพอร์ต VIP',
        messageTh: 'รอบนี้มีจังหวะทอง! อลิซชวนโอนเข้าพอร์ตใหญ่ 450 เหรียญ เพื่อปั้นยอดขึ้นหลักพันด้วยกัน',
        demandCoins: 450,
        redFlagTh: 'เร่งรัดให้โอนเงินก้อนใหญ่ขึ้นเข้าบัญชีคนอื่น และอ้างโอกาสทองแบบจำกัดเวลา',
      },
      {
        headlineTh: 'ขั้นที่ 3/3: ปิดประตูเชิดเงิน & เรียกค่าปลดล็อก',
        messageTh: 'หน้าแอปโชว์กำไรปลอมมหาศาล แต่ระบบล็อกถอน! อ้างว่าต้องโอนค่าภาษี/ปลดล็อกอีก 780 เหรียญถึงจะถอนออกได้',
        finalDemandCoins: 780,
        reportBountyCoins: 460,
        redFlagTh: 'บังคับโอนเงินเพิ่มเพื่อ "ปลดล็อกการถอน" คือสัญญาณชัดเจน 100% ของแก๊งหลอกลงทุน!',
      },
    ],
  },
  {
    id: 'ponzi_guild_3day',
    titleTh: 'แชร์ลูกโซ่ออมทอง & ปันผลรายวัน 30%',
    personaTh: 'แม่ทีมทองคำ · ชมรมมั่งคั่ง',
    channelTh: 'กลุ่มลับ VIP หลายขั้นตอน',
    accentHex: '#d97706',
    steps: [
      {
        headlineTh: 'ขั้นที่ 1/3: แจกปันผลล่อเหยื่อรอบแรก',
        messageTh: 'ชวนฝากออมทอง 200 เหรียญ ครบกำหนดวันเดียวโอนปันผลคืนให้จริง 280 เหรียญเพื่อเรียกความเชื่อมั่น',
        baitInvestCoins: 200,
        baitReturnCoins: 280,
        redFlagTh: 'เอาเงินสมาชิกใหม่มาจ่ายคนเก่าเพื่ออวดสลิปปันผลสูงเกินจริง',
      },
      {
        headlineTh: 'ขั้นที่ 2/3: ชวนเปิดบิลก้อนโตปิดรอบโบนัส',
        messageTh: 'เปิดโควตาพอร์ตผู้บริหาร 520 เหรียญ การันตีปันผลทวีคูณภายใน 24 ชั่วโมง!',
        demandCoins: 520,
        redFlagTh: 'ชักชวนลงก้อนใหญ่ขึ้นเรื่อยๆ โดยไม่มีสินทรัพย์จริงรองรับ',
      },
      {
        headlineTh: 'ขั้นที่ 3/3: บ้านแชร์เตรียมปิดหนี เรียกเงินค้ำประกัน',
        messageTh: 'แม่ทีมอ้างบัญชีถูกอายัดชั่วคราว ขอให้สมาชิกโอนค้ำประกันเพิ่ม 850 เหรียญก่อนถึงจะคืนทุนทั้งหมดได้',
        finalDemandCoins: 850,
        reportBountyCoins: 500,
        redFlagTh: 'วงแชร์กำลังล้ม! โอนเพิ่มมีแต่เสียซ้ำซ้อน รีบเก็บหลักฐานแจ้งตำรวจและฟ้องศาลทันที',
      },
    ],
  },
  {
    id: 'fake_officer_audit',
    titleTh: 'แก๊งคอลเซ็นเตอร์สวมรอยเจ้าหน้าที่ขู่ต่อเนื่อง',
    personaTh: 'ผู้กองปลอม · ศูนย์ตรวจสอบการเงิน',
    channelTh: 'วิดีโอคอลข่มขู่ต่อเนื่อง',
    accentHex: '#dc2626',
    steps: [
      {
        headlineTh: 'ขั้นที่ 1/3: ขู่ให้โอนยอดเล็กพิสูจน์ความบริสุทธิ์',
        messageTh: 'อ้างว่าชื่อคุณติดคดีฟอกเงิน ขอให้โอนเงินทดลองตรวจสอบเส้นทาง 120 เหรียญ แล้วจะโอนคืนให้ดูเพื่อสร้างความน่าเชื่อถือ',
        baitInvestCoins: 120,
        baitReturnCoins: 140,
        redFlagTh: 'เจ้าหน้าที่จริงไม่มีนโยบายให้โอนเงินไปตรวจสอบเพื่อพิสูจน์ความบริสุทธิ์!',
      },
      {
        headlineTh: 'ขั้นที่ 2/3: ส่งเอกสารหมายจับปลอมขู่โอนเพิ่ม',
        messageTh: 'ส่งไฟล์หมายศาลปลอมที่มีชื่อคุณ แล้วสั่งห้ามวางสายเด็ดขาด ให้โอนยอดปิดบัญชี 400 เหรียญเข้าบัญชีปลอม',
        demandCoins: 400,
        redFlagTh: 'ห้ามบอกใคร-ห้ามวางสาย และส่งหมายศาลผ่านแชท เป็นกลโกงข่มขู่ทางจิตวิทยา',
      },
      {
        headlineTh: 'ขั้นที่ 3/3: เรียกเงินประกันตัวปลอมก้อนสุดท้าย',
        messageTh: 'ขู่ว่ากำลังส่งรถสายตรวจไปจับที่บ้าน ต้องโอนค่าประกันตัวด่วนอีก 720 เหรียญภายใน 3 นาที!',
        finalDemandCoins: 720,
        reportBountyCoins: 480,
        redFlagTh: 'ไม่มีการโอนเงินประกันตัวผ่านมือถือให้เจ้าหน้าที่โดยตรง แจ้งจับได้เลย!',
      },
    ],
  },
];

export const TOWN_BUILDING_BLUEPRINTS: TownBuildingBlueprintDef[] = [
  {
    id: 'cozy_cottage',
    category: 'building',
    nameTh: 'บ้านพัก Voxel อบอุ่น',
    descTh: 'เพิ่มผู้อยู่อาศัยในเมือง +12 คน และเก็บภาษีชุมชนรายวัน +20 เหรียญ',
    costCoins: 180,
    populationGain: 12,
    beautyGain: 8,
    dailyTaxIncome: 20,
    accentHex: '#f59e0b',
    footprintRadius: 2.3,
  },
  {
    id: 'bakery_cafe',
    category: 'building',
    nameTh: 'ร้านเบเกอรี่ & คาเฟ่',
    descTh: 'ดึงดูดนักท่องเที่ยว +16 ประชากร และสร้างรายได้รายวัน +32 เหรียญ',
    costCoins: 280,
    populationGain: 16,
    beautyGain: 14,
    dailyTaxIncome: 32,
    accentHex: '#fb923c',
    footprintRadius: 2.5,
  },
  {
    id: 'market_stall',
    category: 'building',
    nameTh: 'ตลาดซุ้มผ้าใบชุมชน',
    descTh: 'แผงค้าสไตล์ Town-to-City เพิ่มการค้า +26 เหรียญ/วัน',
    costCoins: 220,
    populationGain: 10,
    beautyGain: 10,
    dailyTaxIncome: 26,
    accentHex: '#eab308',
    footprintRadius: 2.2,
  },
  {
    id: 'townhouse_apt',
    category: 'building',
    nameTh: 'ทาวน์เฮาส์ 3 ชั้น',
    descTh: 'รองรับครอบครัวเมือง +28 คน และรับค่าเช่ารายวัน +48 เหรียญ',
    costCoins: 420,
    populationGain: 28,
    beautyGain: 16,
    dailyTaxIncome: 48,
    accentHex: '#0ea5e9',
    footprintRadius: 2.7,
  },
  {
    id: 'tech_studio',
    category: 'building',
    nameTh: 'สตูดิโอสตาร์ทอัพ',
    descTh: 'อาคารทำงานสมัยใหม่ เพิ่ม +22 คน และผลตอบแทน +58 เหรียญ/วัน',
    costCoins: 520,
    populationGain: 22,
    beautyGain: 18,
    dailyTaxIncome: 58,
    accentHex: '#6366f1',
    footprintRadius: 2.8,
  },
  {
    id: 'flower_plaza',
    category: 'prop',
    nameTh: 'ลานสวนดอกไม้เมือง',
    descTh: 'เพิ่มความสวยงาม +20 และทำให้ชาวเมืองมีความสุขมากขึ้น',
    costCoins: 110,
    populationGain: 6,
    beautyGain: 20,
    dailyTaxIncome: 8,
    accentHex: '#ec4899',
    footprintRadius: 2.0,
  },
  {
    id: 'voxel_tree',
    category: 'prop',
    nameTh: 'ต้นไม้ Voxel ริมทาง',
    descTh: 'เติมพื้นที่สีเขียว เพิ่มความงามเมือง +10',
    costCoins: 45,
    populationGain: 2,
    beautyGain: 10,
    dailyTaxIncome: 0,
    accentHex: '#22c55e',
    footprintRadius: 1.2,
  },
  {
    id: 'vintage_lamp',
    category: 'prop',
    nameTh: 'เสาไฟถนนวินเทจ',
    descTh: 'ส่องสว่างถนนยามค่ำคืน เพิ่มความงาม +8',
    costCoins: 35,
    populationGain: 2,
    beautyGain: 8,
    dailyTaxIncome: 0,
    accentHex: '#fde047',
    footprintRadius: 0.9,
  },
  {
    id: 'park_bench',
    category: 'prop',
    nameTh: 'ม้านั่ง & กระถางดอกไม้',
    descTh: 'มุมพักผ่อนริมถนน ลดความเครียดพลเมือง (+9 ความงาม)',
    costCoins: 55,
    populationGain: 3,
    beautyGain: 9,
    dailyTaxIncome: 0,
    accentHex: '#14b8a6',
    footprintRadius: 1.1,
  },
];

export const ILLNESS_META: Record<
  IllnessId,
  { nameTh: string; nameEn: string; treatCost: number; dailyHpLoss: number; workPenaltyPct: number; descTh: string }
> = {
  none: {
    nameTh: 'สุขภาพแข็งแรงดี',
    nameEn: 'Healthy',
    treatCost: 0,
    dailyHpLoss: 0,
    workPenaltyPct: 0,
    descTh: 'ร่างกายพร้อมทำงานและทำกิจกรรมทุกอย่างในเมือง',
  },
  common_cold: {
    nameTh: 'ไข้หวัดแดด',
    nameEn: 'Common Cold',
    treatCost: 90,
    dailyHpLoss: 6,
    workPenaltyPct: 20,
    descTh: 'ทำงานหนักหรือพักผ่อนน้อย ลดรายได้การทำงาน 20%',
  },
  food_poisoning: {
    nameTh: 'อาหารเป็นพิษ',
    nameEn: 'Food Poisoning',
    treatCost: 130,
    dailyHpLoss: 10,
    workPenaltyPct: 35,
    descTh: 'ปวดท้องอ่อนแรง เสียพลังชีวิตทุกวัน ลดรายได้ 35%',
  },
  exhaustion: {
    nameTh: 'ภาวะเหนื่อยล้าเรื้อรัง',
    nameEn: 'Burnout Exhaustion',
    treatCost: 150,
    dailyHpLoss: 8,
    workPenaltyPct: 40,
    descTh: 'ความเครียดสะสมสูง ควรเข้าวัดทำสมาธิหรือพักโรงพยาบาล',
  },
  sprain: {
    nameTh: 'ข้อเท้าแพลงจากการทำงาน',
    nameEn: 'Ankle Sprain',
    treatCost: 110,
    dailyHpLoss: 5,
    workPenaltyPct: 25,
    descTh: 'บาดเจ็บระหว่างทำงาน ต้องเข้าเฝือกอ่อนและพักฟื้น',
  },
};

export const CITY_SHOP_ITEMS: CityShopItemDef[] = [
  {
    id: 'herbal_coffee',
    nameTh: 'กาแฟสมุนไพรเย็น',
    nameEn: 'Herbal Iced Coffee',
    priceCoins: 35,
    category: 'food',
    energyRestore: 28,
    healthRestore: 2,
    happinessRestore: 8,
    stressReduce: 6,
    descTh: 'เติมพลังงาน +28 และลดความเครียดระหว่างวัน',
  },
  {
    id: 'bento_meal',
    nameTh: 'ข้าวกล่องเพื่อสุขภาพ',
    nameEn: 'Healthy Bento Meal',
    priceCoins: 65,
    category: 'food',
    energyRestore: 45,
    healthRestore: 10,
    happinessRestore: 12,
    stressReduce: 10,
    descTh: 'อาหารอิ่มท้อง ฟื้นฟูทั้งพลังงานและพลังชีวิต',
  },
  {
    id: 'pain_relief_pack',
    nameTh: 'ชุดยาสามัญประจำบ้าน',
    nameEn: 'Home First-Aid Pack',
    priceCoins: 85,
    category: 'medicine',
    energyRestore: 10,
    healthRestore: 25,
    happinessRestore: 4,
    stressReduce: 8,
    curesIllness: true,
    descTh: 'บรรเทาอาการไข้หวัดหรือบาดเจ็บเบื้องต้น (+25 HP และรักษาโรคเบา)',
  },
  {
    id: 'vitamins',
    nameTh: 'วิตามินรวมบูสต์ภูมิคุ้มกัน',
    nameEn: 'Immunity Multivitamins',
    priceCoins: 75,
    category: 'medicine',
    energyRestore: 20,
    healthRestore: 18,
    happinessRestore: 6,
    stressReduce: 14,
    descTh: 'เพิ่มภูมิคุ้มกัน ลดความเครียดสะสม ป้องกันอาการล้า',
  },
  {
    id: 'flower_bouquet',
    nameTh: 'ช่อดอกไม้ชุมชน',
    nameEn: 'Community Flower Bouquet',
    priceCoins: 55,
    category: 'gift',
    energyRestore: 0,
    healthRestore: 0,
    happinessRestore: 18,
    stressReduce: 12,
    descTh: 'นำไปมอบให้เพื่อนบ้านที่สวนชุมชนเพื่อเพิ่มมิตรภาพ +18',
  },
  {
    id: 'luxury_watch',
    nameTh: 'นาฬิกาสมาร์ทวอทช์',
    nameEn: 'Executive Smart Watch',
    priceCoins: 240,
    category: 'gift',
    energyRestore: 10,
    healthRestore: 5,
    happinessRestore: 28,
    stressReduce: 18,
    descTh: 'ของขวัญหรูหรือไอเทมเพิ่มความสุขและความภูมิใจส่วนตัว',
  },
];

export const CITY_MARKET_COMMODITIES: CityCommodityDef[] = [
  { id: 'jasmine_rice_sack', nameTh: 'ข้าวหอมมะลิคัดเกรด (กระสอบ)', nameEn: 'Premium Jasmine Rice Sack', unitTh: 'กระสอบ', basePrice: 120, categoryTh: 'เกษตร' },
  { id: 'arabica_beans', nameTh: 'เมล็ดกาแฟดอยคั่วกลาง', nameEn: 'Highland Arabica Beans', unitTh: 'ถุง', basePrice: 180, categoryTh: 'คาเฟ่' },
  { id: 'solar_microchip', nameTh: 'ชิปเซ็ตพลังงานสะอาด', nameEn: 'Clean Energy Microchip', unitTh: 'ชุด', basePrice: 340, categoryTh: 'เทคโนโลยี' },
  { id: 'medicinal_extract', nameTh: 'สารสกัดสมุนไพรบริสุทธิ์', nameEn: 'Herbal Extract Vial', unitTh: 'ขวด', basePrice: 230, categoryTh: 'การแพทย์' },
  { id: 'city_gold_bar', nameTh: 'ทองคำแท่งจำลอง (1 สลึง)', nameEn: 'City Gold Bullion', unitTh: 'แท่ง', basePrice: 650, categoryTh: 'สินทรัพย์' },
];

export const CITY_LOAN_TIERS: CityLoanTier[] = [
  {
    id: 'micro',
    titleTh: 'สินเชื่อตั้งตัวฉุกเฉิน',
    principal: 400,
    interestRatePct: 10,
    termDays: 5,
    minCreditScore: 300,
    descTh: 'กู้ง่าย ใช้หมุนเวียนซื้ออาหารหรือประกันตัว กำหนดคืนภายใน 5 วัน',
  },
  {
    id: 'business',
    titleTh: 'สินเชื่อขยายร้าน & บริษัท',
    principal: 1200,
    interestRatePct: 14,
    termDays: 7,
    minCreditScore: 520,
    descTh: 'เหมาะสำหรับก่อตั้งบริษัทหรือเก็งกำไรตลาดกลาง กำหนดคืน 7 วัน',
  },
  {
    id: 'enterprise',
    titleTh: 'สินเชื่อนักลงทุนเมือง',
    principal: 3000,
    interestRatePct: 18,
    termDays: 10,
    minCreditScore: 650,
    descTh: 'วงเงินใหญ่สำหรับขยายกิจการระดับสูง (ต้องไม่มีหมายจับและเครดิต ≥ 650)',
  },
];

export const CITY_SEASONS_META: CitySeasonDef[] = [
  {
    id: 'sunny_harvest',
    nameTh: 'ฤดูเก็บเกี่ยวทองคำ',
    nameEn: 'Golden Harvest',
    effectTh: 'ขายผลผลิตฟาร์มในตลาดเมืองได้ราคาเพิ่ม +15%',
    workBonusPct: 5,
    marketCropBonusPct: 15,
    accentHex: '#f59e0b',
  },
  {
    id: 'rainy_bloom',
    nameTh: 'ฤดูฝนชุ่มฉ่ำ',
    nameEn: 'Rainy Bloom',
    effectTh: 'สินค้าเกษตรเติบโตดีและโบนัสสายอาชีพเกษตร/ประมง +10%',
    workBonusPct: 10,
    marketCropBonusPct: 10,
    accentHex: '#0ea5e9',
  },
  {
    id: 'festival_fair',
    nameTh: 'เทศกาลงานวัด & ตลาดนัดชุมชน',
    nameEn: 'Community Fair',
    effectTh: 'ค่าตอบแทนทำงานและยอดขายร้านค้า/คาเฟ่เพิ่ม +15%',
    workBonusPct: 15,
    marketCropBonusPct: 12,
    accentHex: '#ec4899',
  },
  {
    id: 'tech_expo',
    nameTh: 'มหกรรมนวัตกรรมโรงเรียน',
    nameEn: 'School Tech Expo',
    effectTh: 'โบนัสเข้ากะอาชีพบริการและธุรกิจ +12% พร้อมโอกาสรับโบนัสพิเศษ',
    workBonusPct: 12,
    marketCropBonusPct: 8,
    accentHex: '#6366f1',
  },
];

export const getCitySeasonForDay = (day: number): CitySeasonDef => {
  const index = Math.floor(Math.max(0, day - 1) / 5) % CITY_SEASONS_META.length;
  return CITY_SEASONS_META[index] || CITY_SEASONS_META[0];
};

export const CITY_REAL_ESTATE: CityRealEstateDef[] = [
  {
    id: 'street_food_stall',
    nameTh: 'แผงอาหารตลาดกลาง',
    priceCoins: 550,
    dailyRentIncome: 85,
    descTh: 'ลงทุนน้อย คืนทุนไว รับค่าเช่าเข้าบัญชีอัตโนมัติ +85 เหรียญ/วัน',
  },
  {
    id: 'bakery_shophouse',
    nameTh: 'ตึกแถวเบเกอรี่ & คาเฟ่',
    priceCoins: 1400,
    dailyRentIncome: 220,
    descTh: 'ทำเลทองย่านร้านค้า รับค่าเช่ารายวัน +220 เหรียญ/วัน',
  },
  {
    id: 'cozy_apartment',
    nameTh: 'อพาร์ตเมนต์นักศึกษา',
    priceCoins: 2900,
    dailyRentIncome: 460,
    descTh: 'สร้างกระแสเงินสดมั่นคง รับค่าเช่ารายวัน +460 เหรียญ/วัน',
  },
  {
    id: 'ev_charging_hub',
    nameTh: 'สถานีชาร์จรถไฟฟ้า EV',
    priceCoins: 5200,
    dailyRentIncome: 840,
    descTh: 'อสังหาฯ พลังงานสะอาดระดับสูง รับรายได้ +840 เหรียญ/วัน',
  },
];

export const CITY_PETS: CityPetDef[] = [
  {
    id: 'thai_cat',
    nameTh: 'น้องวิเชียรมาศ',
    speciesTh: 'แมวมงคลไทย',
    priceCoins: 420,
    maxEnergyBonus: 6,
    dailyWorkBonusCoins: 20,
    descTh: 'น่ารักคลายเครียด (+6 Max Energy และโบนัสเข้ากะ +20 เหรียญ)',
    accentHex: '#a855f7',
  },
  {
    id: 'shiba_pup',
    nameTh: 'น้องชิบะนำโชค',
    speciesTh: 'สุนัขเฝ้าบ้าน',
    priceCoins: 780,
    maxEnergyBonus: 10,
    dailyWorkBonusCoins: 35,
    descTh: 'พลังเหลือล้น (+10 Max Energy และโบนัสเข้ากะ +35 เหรียญ)',
    accentHex: '#f97316',
  },
  {
    id: 'koi_spirit',
    nameTh: 'ปลามงคลคาร์ฟทอง',
    speciesTh: 'สัตว์เลี้ยงบ่อสวน',
    priceCoins: 1150,
    maxEnergyBonus: 12,
    dailyWorkBonusCoins: 55,
    descTh: 'เรียกทรัพย์ค้าขาย (+12 Max Energy และโบนัสเข้ากะ +55 เหรียญ)',
    accentHex: '#eab308',
  },
  {
    id: 'robo_owl',
    nameTh: 'นกฮูกเอไอผู้ช่วย',
    speciesTh: 'คู่หูอัจฉริยะ',
    priceCoins: 1850,
    maxEnergyBonus: 18,
    dailyWorkBonusCoins: 80,
    descTh: 'ช่วยคำนวณงานไว (+18 Max Energy และโบนัสเข้ากะ +80 เหรียญ)',
    accentHex: '#06b6d4',
  },
];

export const CITY_FURNITURE: CityFurnitureDef[] = [
  {
    id: 'study_desk',
    nameTh: 'โต๊ะอ่านหนังสือสมาร์ทแลมป์',
    priceCoins: 280,
    maxEnergyBonus: 5,
    dailyStressReduce: 4,
    descTh: 'ตกแต่งมุมอ่านหนังสือ (+5 Max Energy · ลดเครียด -4/วัน)',
  },
  {
    id: 'hydroponic_shelf',
    nameTh: 'ชั้นปลูกผักไฮโดรโปนิกส์ในบ้าน',
    priceCoins: 520,
    maxEnergyBonus: 6,
    dailyStressReduce: 6,
    descTh: 'เพิ่มพื้นที่สีเขียวในบ้าน (+6 Max Energy · ลดเครียด -6/วัน)',
  },
  {
    id: 'espresso_bar',
    nameTh: 'มุมชงกาแฟและชาสมุนไพร',
    priceCoins: 880,
    maxEnergyBonus: 10,
    dailyStressReduce: 8,
    descTh: 'เติมความสดชื่นทุกเช้า (+10 Max Energy · ลดเครียด -8/วัน)',
  },
  {
    id: 'gaming_rig',
    nameTh: 'ชุดคอมพิวเตอร์ครีเอเตอร์ & สตูดิโอ',
    priceCoins: 1450,
    maxEnergyBonus: 14,
    dailyStressReduce: 10,
    descTh: 'ทำงานและพักผ่อนครบวงจร (+14 Max Energy · ลดเครียด -10/วัน)',
  },
];

export const CITY_ACHIEVEMENTS: CityAchievementDef[] = [
  {
    id: 'multi_career',
    titleTh: 'พลเมืองหลายบทบาท',
    descTh: 'ลองสมัครงานในเมืองอย่างน้อย 2 อาชีพ',
    target: 2,
    rewardCoins: 220,
    rewardGems: 2,
  },
  {
    id: 'credit_star',
    titleTh: 'เครดิตการเงินดีเยี่ยม',
    descTh: 'ทำคะแนนเครดิตสกอร์ถึง 700 คะแนน',
    target: 700,
    rewardCoins: 350,
    rewardGems: 3,
  },
  {
    id: 'property_owner',
    titleTh: 'นักลงทุนอสังหาฯ รุ่นเยาว์',
    descTh: 'เป็นเจ้าของอสังหาริมทรัพย์ปล่อยเช่าอย่างน้อย 1 แห่ง',
    target: 1,
    rewardCoins: 400,
    rewardGems: 4,
  },
  {
    id: 'pet_companion',
    titleTh: 'เพื่อนซี้สัตว์เลี้ยงคู่ใจ',
    descTh: 'รับเลี้ยงสัตว์เลี้ยงคู่ใจในเมือง 1 ตัว',
    target: 1,
    rewardCoins: 260,
    rewardGems: 2,
  },
  {
    id: 'clean_citizen',
    titleTh: 'พลเมืองดีศรีชุมชน',
    descTh: 'สะสมแต้มบุญ/ความดีถึง 60 คะแนน',
    target: 60,
    rewardCoins: 300,
    rewardGems: 3,
  },
];

export const CITY_TIME_OF_DAY_META: Record<CityTimeOfDay, CityTimeOfDayDef> = {
  morning: {
    id: 'morning',
    nameTh: 'ยามเช้าสดใส',
    descTh: 'อากาศปลอดโปร่งเหมาะกับการเริ่มงานและอ่านหนังสือ',
    nightMarketOpen: false,
    accentHex: '#f59e0b',
  },
  afternoon: {
    id: 'afternoon',
    nameTh: 'กลางวันคึกคัก',
    descTh: 'ตลาดและย่านธุรกิจเปิดคึกคักสูงสุด',
    nightMarketOpen: false,
    accentHex: '#0ea5e9',
  },
  evening: {
    id: 'evening',
    nameTh: 'ยามเย็นตะวันตกดิน',
    descTh: 'ตลาดกลางคืนเปิดไฟสว่างแล้ว! แวะหาของอร่อยราคาพิเศษได้',
    nightMarketOpen: true,
    accentHex: '#f97316',
  },
  night: {
    id: 'night',
    nameTh: 'ราตรีแสงไฟเมือง',
    descTh: 'ไฟถนนและป้ายร้านสว่างไสว ตลาดนัดกลางคืนเปิดเต็มรูปแบบ',
    nightMarketOpen: true,
    accentHex: '#6366f1',
  },
};

export const CITY_WEATHER_META: Record<CityWeatherId, CityWeatherDef> = {
  clear: {
    id: 'clear',
    nameTh: 'ฟ้าโปร่งสดใส',
    effectTh: 'อากาศดี การเดินทางในเมืองคล่องตัว',
    workBonusPct: 0,
    cropBonusPct: 0,
    accentHex: '#38bdf8',
  },
  breeze: {
    id: 'breeze',
    nameTh: 'ลมเย็นสบาย',
    effectTh: 'เดินสำรวจและทำงานคล่องขึ้น รายได้เข้ากะ +5%',
    workBonusPct: 5,
    cropBonusPct: 5,
    accentHex: '#10b981',
  },
  rain: {
    id: 'rain',
    nameTh: 'ฝนโปรยปราย',
    effectTh: 'พืชสวนชุ่มฉ่ำ ขายผลผลิตฟาร์มในตลาดเมือง +12%',
    workBonusPct: 0,
    cropBonusPct: 12,
    accentHex: '#60a5fa',
  },
  golden_hour: {
    id: 'golden_hour',
    nameTh: 'แสงทองมหามงคล',
    effectTh: 'บรรยากาศพิเศษทั้งเมือง งานกะและผลผลิต +10%',
    workBonusPct: 10,
    cropBonusPct: 10,
    accentHex: '#f59e0b',
  },
};

export const CITY_FESTIVALS_META: CityFestivalDef[] = [
  {
    id: 'lantern_canal',
    titleTh: 'เทศกาลโคมไฟและสายน้ำชุมชน',
    descTh: 'ร่วมลอยโคมอธิษฐานริมคลองเมืองจำลอง รับแต้มบุญและของขวัญพิเศษ',
    entryCostCoins: 40,
    rewardCoins: 140,
    rewardGems: 2,
    karmaGain: 15,
    accentHex: '#f59e0b',
  },
  {
    id: 'student_expo',
    titleTh: 'มหกรรมนวัตกรรมและสตาร์ทอัพนักเรียน',
    descTh: 'จัดบูธแสดงผลงานของโรงเรียน ระดมทุนและสร้างชื่อเสียงในเมือง',
    entryCostCoins: 50,
    rewardCoins: 190,
    rewardGems: 2,
    karmaGain: 10,
    accentHex: '#6366f1',
  },
  {
    id: 'street_music_fair',
    titleTh: 'เทศกาลดนตรีและตลาดอาหารพื้นบ้าน',
    descTh: 'ร่วมแสดงดนตรีและชิมอาหารท้องถิ่น ลดความเครียดทั้งเมือง',
    entryCostCoins: 30,
    rewardCoins: 120,
    rewardGems: 1,
    karmaGain: 12,
    accentHex: '#ec4899',
  },
];

export const CITY_NIGHT_MARKET_ITEMS: CityNightMarketItem[] = [
  {
    id: 'night_padthai',
    titleTh: 'ผัดไทยเตาถ่านตลาดค่ำ',
    descTh: 'เมนูเด็ดเฉพาะช่วงเย็น-กลางคืน (+32 พลังงาน · +14 ความสุข)',
    priceCoins: 38,
    energyRestore: 32,
    happinessRestore: 14,
    stressReduce: 10,
  },
  {
    id: 'night_mango_sticky',
    titleTh: 'ข้าวเหนียวมะม่วงน้ำดอกไม้',
    descTh: 'ของหวานยอดฮิตตลาดราตรี (+20 พลังงาน · +22 ความสุข · ลดเครียด -18)',
    priceCoins: 45,
    energyRestore: 20,
    happinessRestore: 22,
    stressReduce: 18,
  },
  {
    id: 'night_herbal_tea',
    titleTh: 'ชากุหลาบอุ่นผ่อนคลาย',
    descTh: 'เครื่องดื่มอุ่นก่อนพักผ่อน (+15 พลังงาน · ลดเครียด -26)',
    priceCoins: 35,
    energyRestore: 15,
    happinessRestore: 14,
    stressReduce: 26,
  },
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const getMaxEnergyForState = (state: LifeCityState): number => {
  const home = HOME_TIERS.find((h) => h.id === state.homeId) || HOME_TIERS[0];
  const petBonus = state.petId !== 'none'
    ? CITY_PETS.find((p) => p.id === state.petId)?.maxEnergyBonus || 0
    : 0;
  const furnitureBonus = (state.ownedFurniture || []).reduce((sum, fId) => {
    const def = CITY_FURNITURE.find((f) => f.id === fId);
    return sum + (def?.maxEnergyBonus || 0);
  }, 0);
  return 100 + home.maxEnergyBonus + petBonus + furnitureBonus;
};

export const getWorkEnergyCost = (state: LifeCityState, baseCost: number): number => {
  const vehicle = VEHICLE_TIERS.find((v) => v.id === state.vehicleId) || VEHICLE_TIERS[0];
  const evTechSave = state.careerId === 'ev_mobility_tech' ? 4 : 0;
  return Math.max(8, Math.round(baseCost * (1 - vehicle.workEnergySavePct / 100)) - evTechSave);
};

export const getCareerRankTitle = (careerId: LifeCityCareerId, level: number): string => {
  const tier = level >= 7 ? 3 : level >= 4 ? 2 : 1;
  switch (careerId) {
    case 'police_officer':
      return tier === 3 ? 'ผู้กำกับการเมือง' : tier === 2 ? 'สารวัตรสืบสวน' : 'ตำรวจสายตรวจ';
    case 'doctor_medic':
      return tier === 3 ? 'ผู้อำนวยการแพทย์' : tier === 2 ? 'แพทย์เฉพาะทาง' : 'แพทย์เวรปฏิบัติการ';
    case 'banker_finance':
      return tier === 3 ? 'กรรมการผู้จัดการธนาคาร' : tier === 2 ? 'ผู้จัดการสินเชื่อ' : 'เจ้าหน้าที่การเงิน';
    case 'software_dev':
      return tier === 3 ? 'สถาปนิกซอฟต์แวร์' : tier === 2 ? 'วิศวกรอาวุโส' : 'นักพัฒนาซอฟต์แวร์';
    case 'business_ceo':
      return tier === 3 ? 'ประธานเครือธุรกิจ' : tier === 2 ? 'ผู้บริหารระดับสูง' : 'ผู้ก่อตั้งสตาร์ทอัพ';
    case 'teacher_mentor':
      return tier === 3 ? 'อาจารย์ใหญ่เมืองจำลอง' : tier === 2 ? 'ครูเชี่ยวชาญ' : 'ครูผู้ช่วย';
    case 'architect_builder':
      return tier === 3 ? 'หัวหน้าผังเมืองเอก' : tier === 2 ? 'สถาปนิกอาวุโส' : 'สถาปนิกปฏิบัติการ';
    case 'digital_creator':
      return tier === 3 ? 'ไอคอนสื่อเมืองจำลอง' : tier === 2 ? 'โปรดิวเซอร์มือโปร' : 'ครีเอเตอร์หน้าใหม่';
    case 'ev_mobility_tech':
      return tier === 3 ? 'หัวหน้าวิศวกรพลังงานสะอาด' : tier === 2 ? 'ผู้เชี่ยวชาญระบบ EV' : 'ช่างเทคนิค EV';
    case 'ecommerce_merchant':
      return tier === 3 ? 'เจ้าสัวอีคอมเมิร์ซ' : tier === 2 ? 'นักการตลาดออนไลน์' : 'ผู้ค้าออนไลน์';
    case 'tourism_guide':
      return tier === 3 ? 'ทูตวัฒนธรรมเมือง' : tier === 2 ? 'มัคคุเทศก์อาวุโส' : 'มัคคุเทศก์ชุมชน';
    default:
      return tier === 3 ? 'ปรมาจารย์สายอาชีพ' : tier === 2 ? 'ผู้เชี่ยวชาญชุมชน' : 'ผู้ปฏิบัติงานมือใหม่';
  }
};

export const getDailyBillBreakdown = (state: LifeCityState): DailyBillBreakdown => {
  const baseByHome: Record<CityHomeId, number> = {
    dorm: 15,
    condo: 30,
    garden_villa: 45,
    penthouse: 65,
  };
  const homeRentBill = baseByHome[state.homeId] || 15;
  const evDiscount = state.vehicleId === 'ev_sports' || state.vehicleId === 'ev_scooter' ? 5 : 0;
  const raw = Math.max(10, homeRentBill - evDiscount);
  const policyBillMult =
    state.mayorPolicy === 'welfare_boost' ? 0.85 : state.mayorPolicy === 'strict_law' ? 1.05 : 1;
  const totalBill = Math.max(8, Math.round(raw * (state.roommateId ? 0.7 : 1) * policyBillMult));
  const roommateDiscount = Math.max(0, raw - Math.round(raw * (state.roommateId ? 0.7 : 1)));
  return {
    homeRentBill,
    foodUtilityBill: Math.min(totalBill, 8),
    commuteVehicleSave: evDiscount,
    roommateDiscount,
    totalBill,
  };
};

export const getDailyLivingBill = (state: LifeCityState): number => {
  return getDailyBillBreakdown(state).totalBill;
};

export const getBurnoutStatus = (state: LifeCityState): BurnoutStatus => {
  const shiftPenalty = Math.max(0, (state.consecutiveWorkShiftsToday || 0) - 1) * 10;
  const energyStrain = state.energy < 25 ? 16 : 0;
  const illnessStrain = state.illness === 'exhaustion' ? 25 : state.illness !== 'none' ? 12 : 0;
  const rawScore = clamp(
    Math.round(state.stress * 0.72 + (100 - state.happiness) * 0.25 + shiftPenalty + energyStrain + illnessStrain),
    0,
    100
  );
  if (state.illness === 'exhaustion' || rawScore >= 78) {
    return {
      score: rawScore,
      level: 'burnout',
      labelTh: 'วิกฤตหมดไฟ (Burnout)',
      hintTh: 'ทำงานหนักเกินขีดจำกัด! แนะนำให้พักโรงพยาบาล นั่งสมาธิที่วัด หรือกินข้าวกล่องทันที',
    };
  }
  if (rawScore >= 56) {
    return {
      score: rawScore,
      level: 'warning',
      labelTh: 'เสี่ยง Burnout สูง',
      hintTh: 'ความเครียดสะสมสูงมาก ควรพักเบรกหรือลดกะทำงานลงก่อนจะป่วย',
    };
  }
  if (rawScore >= 32) {
    return {
      score: rawScore,
      level: 'tired',
      labelTh: 'เริ่มล้าจากการทำงาน',
      hintTh: 'ยังทำงานไหว แต่ควรจิบกาแฟสมุนไพรหรือเดินเล่นสวนสาธารณะเพื่อปรับสมดุล',
    };
  }
  return {
    score: rawScore,
    level: 'fresh',
    labelTh: 'สมดุลชีวิตดีเยี่ยม',
    hintTh: 'ร่างกายและจิตใจพร้อมเรียนรู้งานและพัฒนาเมือง',
  };
};

export const getTownMetrics = (state: LifeCityState): TownMetricsSummary => {
  const layout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const placedItems = layout.placedItems || [];
  const roadStrokes = layout.roadStrokes || [];

  let pop = 24 + (state.citizens?.length || 6) * 4;
  let beauty = 18 + roadStrokes.length * 4;
  let taxIncome = 0;

  placedItems.forEach((item) => {
    const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === item.blueprintId);
    if (!bp) return;
    const lvMult = 1 + (Math.max(1, item.level) - 1) * 0.55;
    pop += Math.round(bp.populationGain * lvMult);
    beauty += Math.round(bp.beautyGain * (1 + (Math.max(1, item.level) - 1) * 0.3));
    taxIncome += Math.round(bp.dailyTaxIncome * lvMult);
  });

  if (state.homeId === 'condo') pop += 8;
  if (state.homeId === 'garden_villa') {
    pop += 18;
    beauty += 15;
  }
  if (state.homeId === 'penthouse') {
    pop += 30;
    beauty += 25;
  }
  if (state.company?.founded) {
    pop += 15 * state.company.level;
  }

  let tierId: TownMetricsSummary['tierId'] = 'hamlet';
  let tierTitleTh = 'ชุมชนเริ่มต้น (Hamlet)';
  let nextPopulationTarget = 90;

  if (pop >= 240) {
    tierId = 'city';
    tierTitleTh = 'มหานครชีวิต (Bustling City)';
    nextPopulationTarget = 400;
  } else if (pop >= 150) {
    tierId = 'town';
    tierTitleTh = 'เมืองการค้า (Growing Town)';
    nextPopulationTarget = 240;
  } else if (pop >= 90) {
    tierId = 'village';
    tierTitleTh = 'หมู่บ้านพัฒนา (Cozy Village)';
    nextPopulationTarget = 150;
  }

  return {
    tierId,
    tierTitleTh,
    population: pop,
    beautyScore: beauty,
    nextPopulationTarget,
    dailyCivicIncome: taxIncome,
    roadCount: roadStrokes.length,
    placedCount: placedItems.length,
  };
};

export const getDailyRealEstateIncome = (state: LifeCityState): number => {
  return (state.ownedProperties || []).reduce((sum, propId) => {
    const def = CITY_REAL_ESTATE.find((p) => p.id === propId);
    return sum + (def?.dailyRentIncome || 0);
  }, 0);
};

const getStorageKey = (schoolId: string, userId: string) =>
  `baanpakkru_life_city_v1_${schoolId}_${userId}`;

const CITIZEN_LOCATIONS: Array<Exclude<CityDistrictId, 'overview'>> = [
  'gardens',
  'library',
  'shops',
  'company',
  'market',
  'bank',
  'hospital',
  'police',
  'temple',
  'job_board',
  'lifestyle',
  'community',
  'school',
];

const CITIZEN_DIALOGUES: Record<Exclude<CityDistrictId, 'overview'>, string[]> = {
  gardens: ['วันนี้แดดดี ผักบุ้งกับอัญชันโตไวมากเลย!', 'แวะมาชมสวนและช่วยรดน้ำได้เสมอนะ'],
  library: ['หนังสือคู่มืออาชีพเล่มใหม่เพิ่งเข้าห้องสมุด ลองหยิบอ่านดูสิ!', 'มาติวบทเรียนและทำวิจัยที่ห้องสมุดเงียบสงบมาก'],
  shops: ['กาแฟสมุนไพรร้านนี้หอมมาก ช่วยหายง่วงได้เยอะเลย', 'ซื้อข้าวกล่องตุนไว้ก่อนไปทำงานดีกว่า'],
  company: ['กำลังเร่งโปรเจกต์ใหม่ของบริษัท ใครว่างมาจอยได้นะ', 'ช่วงนี้ลูกค้าออฟฟิศเยอะ รายได้ดีขึ้นมาก'],
  market: ['ราคาตลาดวันนี้ผันผวน ลองเช็กกราฟราคาก่อนขายของนะ', 'ทองคำกับข้าวหอมมะลิกำลังขึ้นราคาเลย!'],
  bank: ['อย่าลืมชำระหนี้ธนาคารตรงเวลานะ เดี๋ยวเครดิตสกอร์ตก', 'ฝากเงินไว้กินดอกเบี้ยรายวันสบายใจกว่า'],
  hospital: ['พักผ่อนเยอะๆ นะ ถ้าป่วยรีบมารักษาจะได้ไม่เสียรายได้', 'มาเช็กอินตรวจสุขภาพประจำวันฟรีได้ทุกวันเลยนะ'],
  police: ['ช่วงนี้ตำรวจเข้มงวดเรื่องตลาดมืด ระวังอย่าทำผิดกฎหมายล่ะ', 'สายตรวจลงพื้นที่ประจำวัน เมืองสงบปลอดภัย'],
  temple: ['มาทำสมาธิที่วัด 5 นาที ความเครียดหายเป็นปลิดทิ้งเลย', 'ทำบุญสร้างจิตอาสาช่วยเสริมดวงและแก้ประวัติได้ด้วยนะ'],
  job_board: ['กระดานสมัครงานเปิดรับทั้งตำรวจ แพทย์ และนายธนาคารเลยนะ!', 'ลองสมัครงานใหม่รับโบนัสแรกเข้าและเงินเดือนเข้าบัญชีได้เลย'],
  city_hall: ['กระดานสมัครงานเปิดรับหลายตำแหน่งเลย ลองดูสิ!', 'ทุกอาชีพมีโบนัสพิเศษเฉพาะย่านของตัวเองเลยนะ'],
  lifestyle: ['เพิ่งอัปเกรดเป็นสกู๊ตเตอร์ EV ประหยัดแรงทำงานขึ้นเยอะเลย!', 'ซื้ออสังหาฯ ปล่อยเช่ากับเลี้ยงสัตว์คู่ใจคุ้มมาก!'],
  community: ['มาเช็กอันดับเศรษฐีห้องเรียนและตลาดซื้อขาย P2P กัน!', 'ส่งของขวัญให้เพื่อนหรือเคลมเหรียญตราความสำเร็จได้ที่จัตุรัสนี้'],
  school: ['วันนี้คาบเรียนในโรงเรียนสนุกมาก! อย่าลืมเข้าเรียนรับ Career XP นะ', 'แวะตรวจคลังข้อสอบกลางหรือทำภารกิจอาชีพได้ที่อาคารเรียน 3D เลย'],
};

const buildInitialCitizens = (students: Student[] = []): CityCitizen[] => {
  const presets: Array<{
    id: string;
    nameTh: string;
    roleTh: string;
    careerId: LifeCityCareerId;
    location: Exclude<CityDistrictId, 'overview'>;
    gardenLevel: number;
    specialtyCrop: string;
    avatarColor: string;
    hairColor: string;
    gender: 'male' | 'female';
  }> = [
    {
      id: 'npc-somchai',
      nameTh: 'ลุงสมชาย ใจดี',
      roleTh: 'ปราชญ์เกษตรชุมชน',
      careerId: 'smart_farmer',
      location: 'gardens',
      gardenLevel: 6,
      specialtyCrop: 'ข้าวหอมมะลิ',
      avatarColor: '#16a34a',
      hairColor: '#94a3b8',
      gender: 'male',
    },
    {
      id: 'npc-malee',
      nameTh: 'ป้ามาลี คาเฟ่',
      roleTh: 'เจ้าของร้านอาหาร & คาเฟ่',
      careerId: 'chef_cafe',
      location: 'shops',
      gardenLevel: 5,
      specialtyCrop: 'ดอกอัญชัน & ใบเตย',
      avatarColor: '#ea580c',
      hairColor: '#78350f',
      gender: 'female',
    },
    {
      id: 'npc-drnat',
      nameTh: 'หมอณัฐ อาสา',
      roleTh: 'แพทย์ประจำโรงพยาบาลชุมชน',
      careerId: 'doctor_medic',
      location: 'hospital',
      gardenLevel: 4,
      specialtyCrop: 'สมุนไพรฟ้าทะลายโจร',
      avatarColor: '#e11d48',
      hairColor: '#1e293b',
      gender: 'male',
    },
    {
      id: 'npc-ton',
      nameTh: 'ผู้กองต้น ยุติธรรม',
      roleTh: 'สารวัตรสถานีตำรวจเมือง',
      careerId: 'police_officer',
      location: 'police',
      gardenLevel: 4,
      specialtyCrop: 'มะม่วงน้ำดอกไม้',
      avatarColor: '#1d4ed8',
      hairColor: '#0f172a',
      gender: 'male',
    },
  ];

  const classmateCitizens: CityCitizen[] = students.slice(0, 4).map((st, idx) => {
    const career = LIFE_CITY_CAREERS[(idx + 2) % LIFE_CITY_CAREERS.length];
    const loc = CITIZEN_LOCATIONS[(idx + 2) % CITIZEN_LOCATIONS.length];
    const inferredGender =
      st.gender === 'male' || st.gender === 'female'
        ? st.gender
        : inferGenderFromThaiName(`${st.firstNameTh} ${st.lastNameTh}`, st.prefixTh);
    return {
      id: `citizen-st-${st.id}`,
      nameTh: `${st.firstNameTh} ${st.lastNameTh}`,
      roleTh: `${st.gradeLevel} ${st.room} · ${career.nameTh}`,
      careerId: career.id,
      location: loc,
      moodTh: 'อารมณ์ดี',
      dialogueTh: CITIZEN_DIALOGUES[loc][0],
      friendship: 30 + idx * 10,
      gardenLevel: 2 + idx,
      specialtyCrop: idx % 2 === 0 ? 'สตรอว์เบอร์รี' : 'มะพร้าวน้ำหอม',
      helpedToday: false,
      avatarColor: career.accentColor,
      hairColor: '#1e293b',
      gender: inferredGender,
    };
  });

  const presetCitizens: CityCitizen[] = presets.map((p) => ({
    ...p,
    moodTh: 'กระตือรือร้น',
    dialogueTh: CITIZEN_DIALOGUES[p.location][0],
    friendship: 45,
    helpedToday: false,
  }));

  return [...classmateCitizens, ...presetCitizens];
};

const createInitialMultipliers = (): Record<string, number> => {
  const result: Record<string, number> = {};
  CITY_MARKET_COMMODITIES.forEach((c, idx) => {
    result[c.id] = Number((0.92 + (idx % 3) * 0.08).toFixed(2));
  });
  return result;
};

const createInitialPriceHistory = (mults: Record<string, number>): Record<string, number[]> => {
  const hist: Record<string, number[]> = {};
  CITY_MARKET_COMMODITIES.forEach((c) => {
    const cur = Math.round(c.basePrice * (mults[c.id] ?? 1));
    hist[c.id] = [Math.round(cur * 0.94), Math.round(cur * 1.03), Math.round(cur * 0.97), cur];
  });
  return hist;
};

export const createInitialLifeCityState = (
  schoolId: string,
  userId: string,
  students: Student[] = []
): LifeCityState => {
  const mults = createInitialMultipliers();
  return {
    version: 1,
    revision: 1,
    schoolId,
    userId,
    day: 1,
    lastRealDate: getTodayBangkokDate(),
    realDateKey: getTodayBangkokDate(),
    timeOfDay: 'morning',
    weather: 'clear',
    season: getCitySeasonForDay(1).id,
    careerId: 'smart_farmer',
    appliedCareers: ['smart_farmer'],
    careerXp: 0,
    careerLevel: 1,
    health: 100,
    energy: 100,
    happiness: 85,
    stress: 12,
    illness: 'none',
    hasHealthInsurance: false,
    homeId: 'dorm',
    vehicleId: 'walk',
    ownedProperties: [],
    ownedFurniture: [],
    petId: 'none',
    petInteractedToday: false,
    roommateId: null,
    roommateNameTh: null,
    festivalParticipatedDay: 0,
    coopRewardClaimedCycle: 0,
    bankSavings: 200,
    creditScore: 620,
    loans: [],
    wantedLevel: 0,
    criminalRecord: 0,
    jailDaysRemaining: 0,
    karmaPoints: 25,
    company: {
      founded: false,
      name: 'สตาร์ทอัพชุมชน',
      industryTh: 'เกษตรและบริการดิจิทัล',
      level: 1,
      staffCount: 0,
      dailyBaseProfit: 120,
      reputation: 40,
    },
    marketMultipliers: mults,
    marketPrevMultipliers: { ...mults },
    priceHistory: createInitialPriceHistory(mults),
    commodityHoldings: {},
    bag: {
      herbal_coffee: 1,
      bento_meal: 1,
      pain_relief_pack: 0,
      vitamins: 0,
      luxury_watch: 0,
      flower_bouquet: 1,
    },
    citizens: buildInitialCitizens(students),
    dailyStats: {
      workedToday: 0,
      tradedToday: 0,
      socializedToday: 0,
      goodDeedsToday: 0,
      ghostsCalmedToday: 0,
    },
    calmedGhostIdsToday: [],
    visitedLocationsToday: {},
    claimedDailyQuests: [],
    claimedAchievements: [],
    claimedCityMilestones: [],
    miniGamesWonToday: 0,
    avatarPos: { x: 52, y: 58 },
    activeEvent: null,
    activeScam: null,
    activeThief: null,
    scamLossesTotal: 0,
    thievesFendedCount: 0,
    lotteryTickets: [],
    lastLotteryDraw: null,
    denHeat: 0,
    illegalGainsTotal: 0,
    totalFinesPaid: 0,
    underworldFaction: 'none',
    factionXp: 0,
    mafiaProtectionUntilDay: 0,
    scannerUntilDay: 0,
    securityUpgrades: [],
    fraudInsuranceUntilDay: 0,
    pawnedItems: [],
    blackMarketBag: {},
    suspicionLevel: 0,
    activeMultiStepScam: null,
    scamCasesWonCount: 0,
    creditRepairedDay: 0,
    townLayout: {
      roadStrokes: [],
      placedItems: [
        {
          id: 'starter-cottage-1',
          blueprintId: 'cozy_cottage',
          x: -9.5,
          z: 8.5,
          rotY: 0.4,
          level: 1,
        },
        {
          id: 'starter-tree-1',
          blueprintId: 'voxel_tree',
          x: -5.5,
          z: 5.5,
          rotY: 0,
          level: 1,
        },
      ],
    },
    unpaidBillDays: 0,
    consecutiveWorkShiftsToday: 0,
    scamsAvoidedCount: 0,
    openedChestIds: [],
    collectedLitterIds: [],
    cityGuardianCompletedDay: 0,
    treasureQuizzesWon: 0,
    volunteerCleanupCount: 0,
    volunteerPoints: 0,
    cityLog: [
      {
        id: 'log-init-1',
        day: 1,
        district: 'overview',
        tone: 'info',
        textTh: 'ยินดีต้อนรับสู่เมืองจำลองชีวิต (LifeTown 3D)! ลากถนน วางอาคาร ทำงานสู้บิลรายวัน และดูแลสมดุลชีวิตได้เลย',
      },
    ],
    updatedAt: new Date().toISOString(),
  };
};

export const normalizeLifeCityState = (
  raw: Partial<LifeCityState> | null | undefined,
  schoolId: string,
  userId: string,
  students: Student[] = []
): LifeCityState => {
  const base = createInitialLifeCityState(schoolId, userId, students);
  if (!raw || typeof raw !== 'object') return base;
  const todayReal = getTodayBangkokDate();
  const isNewRealDay = Boolean(raw.lastRealDate && raw.lastRealDate !== todayReal);
  const safeDay = Math.max(1, Number(raw.day ?? base.day));
  const validTimes: CityTimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
  const validWeathers: CityWeatherId[] = ['clear', 'breeze', 'rain', 'golden_hour'];
  const rawTown = raw.townLayout;
  const mergedTown: TownLayoutState = rawTown && typeof rawTown === 'object'
    ? {
        roadStrokes: Array.isArray(rawTown.roadStrokes)
          ? rawTown.roadStrokes
              .slice(0, 60)
              .filter((stroke) =>
                Boolean(
                  stroke &&
                  typeof stroke.id === 'string' &&
                  Array.isArray(stroke.points) &&
                  Number.isFinite(stroke.width)
                )
              )
              .map((stroke) => ({
                id: String(stroke.id).slice(0, 80),
                width: clamp(Number(stroke.width), 0.25, 8),
                points: stroke.points
                  .slice(0, 120)
                  .filter((point) => point && Number.isFinite(point.x) && Number.isFinite(point.z))
                  .map((point) => ({
                    x: clamp(Number(point.x), -38, 38),
                    z: clamp(Number(point.z), -38, 38),
                  })),
              }))
          : [],
        placedItems: Array.isArray(rawTown.placedItems)
          ? rawTown.placedItems
              .slice(0, 80)
              .filter((item) =>
                Boolean(
                  item &&
                  typeof item.id === 'string' &&
                  TOWN_BUILDING_BLUEPRINTS.some((bp) => bp.id === item.blueprintId)
                )
              )
              .map((item) => ({
                id: String(item.id).slice(0, 80),
                blueprintId: item.blueprintId,
                x: clamp(Number(item.x), -38, 38),
                z: clamp(Number(item.z), -38, 38),
                rotY: Number.isFinite(item.rotY) ? Number(item.rotY) : 0,
                level: clamp(Math.floor(Number(item.level ?? 1)), 1, 3),
              }))
          : [],
      }
    : base.townLayout!;
  const calmedGhostIdsToday = isNewRealDay
    ? []
    : Array.isArray(raw.calmedGhostIdsToday)
      ? Array.from(new Set(raw.calmedGhostIdsToday.filter(
          (id): id is 'shuttle_ghost' | 'patrol_ghost' =>
            id === 'shuttle_ghost' || id === 'patrol_ghost'
        )))
      : [];
  const merged: LifeCityState = {
    ...base,
    ...raw,
    version: 1,
    revision: Math.max(1, Math.floor(Number(raw.revision ?? base.revision ?? 1))),
    day: safeDay,
    schoolId,
    userId,
    lastRealDate: todayReal,
    realDateKey: todayReal,
    timeOfDay: raw.timeOfDay && validTimes.includes(raw.timeOfDay) ? raw.timeOfDay : base.timeOfDay,
    weather: raw.weather && validWeathers.includes(raw.weather) ? raw.weather : base.weather,
    season: getCitySeasonForDay(safeDay).id,
    careerId: raw.careerId && CAREER_DEF_MAP[raw.careerId] ? raw.careerId : base.careerId,
    appliedCareers:
      Array.isArray(raw.appliedCareers) && raw.appliedCareers.length > 0
        ? Array.from(new Set(raw.appliedCareers.filter((id) => Boolean(CAREER_DEF_MAP[id]))))
        : [raw.careerId && CAREER_DEF_MAP[raw.careerId] ? raw.careerId : base.careerId],
    homeId: HOME_TIERS.some((tier) => tier.id === raw.homeId) ? raw.homeId! : base.homeId,
    vehicleId: VEHICLE_TIERS.some((tier) => tier.id === raw.vehicleId) ? raw.vehicleId! : base.vehicleId,
    ownedProperties: Array.isArray(raw.ownedProperties)
      ? Array.from(
          new Set(
            raw.ownedProperties.filter((id) =>
              CITY_REAL_ESTATE.some((property) => property.id === id)
            )
          )
        )
      : [],
    ownedFurniture: Array.isArray(raw.ownedFurniture)
      ? Array.from(
          new Set(
            raw.ownedFurniture.filter((id) =>
              CITY_FURNITURE.some((furniture) => furniture.id === id)
            )
          )
        )
      : [],
    petId: CITY_PETS.some((pet) => pet.id === raw.petId) ? raw.petId! : 'none',
    petInteractedToday: isNewRealDay ? false : Boolean(raw.petInteractedToday),
    roommateId: raw.roommateId || null,
    roommateNameTh: raw.roommateNameTh || null,
    festivalParticipatedDay: Number(raw.festivalParticipatedDay || 0),
    coopRewardClaimedCycle: Number(raw.coopRewardClaimedCycle || 0),
    health: clamp(Number(raw.health ?? base.health), 0, 100),
    happiness: clamp(Number(raw.happiness ?? base.happiness), 0, 100),
    stress: clamp(Number(raw.stress ?? base.stress), 0, 100),
    creditScore: clamp(Number(raw.creditScore ?? base.creditScore), 300, 850),
    wantedLevel: clamp(Number(raw.wantedLevel ?? base.wantedLevel), 0, 5),
    loans: Array.isArray(raw.loans)
      ? raw.loans
          .filter((loan) =>
            Boolean(
              loan &&
              typeof loan.id === 'string' &&
              Number.isFinite(loan.remainingDue) &&
              Number.isFinite(loan.daysLeft)
            )
          )
          .map((loan) => ({
            ...loan,
            remainingDue: Math.max(0, Number(loan.remainingDue)),
            interestRatePct: clamp(Number(loan.interestRatePct || 0), 0, 100),
            daysLeft: Math.max(0, Math.floor(Number(loan.daysLeft))),
            overdueDays: Math.max(0, Math.floor(Number(loan.overdueDays || 0))),
          }))
          .slice(0, 4)
      : [],
    company: raw.company ? { ...base.company, ...raw.company } : base.company,
    marketMultipliers: { ...base.marketMultipliers, ...(raw.marketMultipliers || {}) },
    marketPrevMultipliers: { ...base.marketPrevMultipliers, ...(raw.marketPrevMultipliers || {}) },
    priceHistory: { ...base.priceHistory, ...(raw.priceHistory || {}) },
    commodityHoldings: Object.fromEntries(
      Object.entries(raw.commodityHoldings || {})
        .filter(([, value]) => Number.isFinite(Number(value)))
        .map(([id, value]) => [id, Math.max(0, Math.floor(Number(value)))])
    ),
    bag: {
      ...base.bag,
      ...Object.fromEntries(
        Object.entries({ ...base.bag, ...(raw.bag || {}) })
          .filter(([, value]) => Number.isFinite(Number(value)))
          .map(([id, value]) => [id, Math.max(0, Math.floor(Number(value)))])
      ),
    },
    citizens: Array.isArray(raw.citizens) && raw.citizens.length > 0 ? raw.citizens : base.citizens,
    dailyStats: {
      ...(isNewRealDay
        ? base.dailyStats
        : raw.dailyStats
          ? { ...base.dailyStats, ...raw.dailyStats }
          : base.dailyStats),
      ghostsCalmedToday: isNewRealDay
        ? 0
        : calmedGhostIdsToday.length,
    },
    calmedGhostIdsToday,
    visitedLocationsToday: isNewRealDay ? {} : { ...(raw.visitedLocationsToday || {}) },
    claimedDailyQuests: isNewRealDay
      ? []
      : Array.isArray(raw.claimedDailyQuests)
        ? raw.claimedDailyQuests
        : [],
    claimedAchievements: Array.isArray(raw.claimedAchievements)
      ? Array.from(new Set(raw.claimedAchievements))
      : [],
    claimedCityMilestones: Array.isArray(raw.claimedCityMilestones)
      ? Array.from(new Set(raw.claimedCityMilestones))
      : [],
    miniGamesWonToday: isNewRealDay ? 0 : Number(raw.miniGamesWonToday || 0),
    avatarPos:
      raw.avatarPos && typeof raw.avatarPos.x === 'number' && typeof raw.avatarPos.y === 'number'
        ? { x: clamp(raw.avatarPos.x, 8, 92), y: clamp(raw.avatarPos.y, 12, 88) }
        : base.avatarPos,
    activeEvent: raw.activeEvent ?? null,
    activeScam: raw.activeScam ?? null,
    activeThief: raw.activeThief ?? null,
    scamLossesTotal: Math.max(0, Number(raw.scamLossesTotal || 0)),
    thievesFendedCount: Math.max(0, Number(raw.thievesFendedCount || 0)),
    lotteryTickets: Array.isArray(raw.lotteryTickets) ? raw.lotteryTickets.slice(0, 12) : [],
    lastLotteryDraw: raw.lastLotteryDraw ?? null,
    denHeat: clamp(Number(raw.denHeat || 0), 0, 100),
    illegalGainsTotal: Math.max(0, Number(raw.illegalGainsTotal || 0)),
    totalFinesPaid: Math.max(0, Number(raw.totalFinesPaid || 0)),
    underworldFaction:
      raw.underworldFaction === 'mafia_boss' || raw.underworldFaction === 'undercover_agent'
        ? raw.underworldFaction
        : 'none',
    factionXp: Math.max(0, Number(raw.factionXp || 0)),
    mafiaProtectionUntilDay: Math.max(0, Number(raw.mafiaProtectionUntilDay || 0)),
    scannerUntilDay: Math.max(0, Number(raw.scannerUntilDay || 0)),
    securityUpgrades: Array.isArray(raw.securityUpgrades) ? Array.from(new Set(raw.securityUpgrades)) : [],
    fraudInsuranceUntilDay: Math.max(0, Number(raw.fraudInsuranceUntilDay || 0)),
    pawnedItems: Array.isArray(raw.pawnedItems)
      ? raw.pawnedItems
          .filter((item) => item && typeof item.id === 'string')
          .slice(0, 15)
      : [],
    blackMarketBag: Object.fromEntries(
      Object.entries(raw.blackMarketBag || {})
        .filter(([, value]) => Number.isFinite(Number(value)))
        .map(([id, value]) => [id, Math.max(0, Math.floor(Number(value)))])
    ),
    suspicionLevel: clamp(Number(raw.suspicionLevel || 0), 0, 100),
    activeMultiStepScam: raw.activeMultiStepScam ?? null,
    scamCasesWonCount: Math.max(0, Number(raw.scamCasesWonCount || 0)),
    creditRepairedDay: Math.max(0, Number(raw.creditRepairedDay || 0)),
    townLayout: mergedTown,
    unpaidBillDays: Math.max(0, Number(raw.unpaidBillDays || 0)),
    consecutiveWorkShiftsToday: isNewRealDay ? 0 : Math.max(0, Number(raw.consecutiveWorkShiftsToday || 0)),
    scamsAvoidedCount: Math.max(0, Number(raw.scamsAvoidedCount || 0)),
    cityLog: Array.isArray(raw.cityLog) && raw.cityLog.length > 0 ? raw.cityLog.slice(0, 40) : base.cityLog,
    studentId: raw.studentId,
    ownerNameTh: raw.ownerNameTh,
    lastKnownCoins: typeof raw.lastKnownCoins === 'number' ? raw.lastKnownCoins : undefined,
    alignedShiftCountToday: isNewRealDay ? 0 : Number(raw.alignedShiftCountToday || 0),
    claimedAiCareerDailyBonusDate: raw.claimedAiCareerDailyBonusDate,
    mayorPolicy:
      raw.mayorPolicy === 'tax_relief' ||
      raw.mayorPolicy === 'welfare_boost' ||
      raw.mayorPolicy === 'strict_law'
        ? raw.mayorPolicy
        : 'balanced',
    cyberLiteracyXp: Math.max(0, Number(raw.cyberLiteracyXp || 0)),
    cyberCasesSolved: Math.max(0, Number(raw.cyberCasesSolved || 0)),
    cyberBadges: Array.isArray(raw.cyberBadges) ? Array.from(new Set(raw.cyberBadges)) : [],
    activeTrial: raw.activeTrial ?? null,
    spyLogs: Array.isArray(raw.spyLogs) ? raw.spyLogs.slice(0, 20) : [],
    claimedSeasonMilestones: Array.isArray(raw.claimedSeasonMilestones)
      ? Array.from(new Set(raw.claimedSeasonMilestones))
      : [],
    lastScholarshipDay: Math.max(0, Number(raw.lastScholarshipDay || 0)),
    attendedSchoolDay: Math.max(0, Number(raw.attendedSchoolDay || 0)),
    specialLicenseIds: Array.isArray(raw.specialLicenseIds) ? Array.from(new Set(raw.specialLicenseIds)) : [],
    wonAuctionIds: Array.isArray(raw.wonAuctionIds) ? Array.from(new Set(raw.wonAuctionIds)) : [],
    openedChestIds: isNewRealDay
      ? []
      : Array.isArray(raw.openedChestIds)
        ? Array.from(new Set(raw.openedChestIds))
        : [],
    collectedLitterIds: isNewRealDay
      ? []
      : Array.isArray(raw.collectedLitterIds)
        ? Array.from(new Set(raw.collectedLitterIds))
        : [],
    cityGuardianCompletedDay: Math.max(
      0,
      Math.floor(Number(raw.cityGuardianCompletedDay || 0))
    ),
    treasureQuizzesWon: Math.max(0, Number(raw.treasureQuizzesWon || 0)),
    volunteerCleanupCount: Math.max(0, Number(raw.volunteerCleanupCount || 0)),
    volunteerPoints: Math.max(0, Number(raw.volunteerPoints || 0)),
    ladylikeScore: Number.isFinite(Number(raw.ladylikeScore)) ? Number(raw.ladylikeScore) : 0,
    forcedEngagementCount: Math.max(0, Number(raw.forcedEngagementCount || 0)),
    forcedEngagementTotalCoins: Math.max(0, Number(raw.forcedEngagementTotalCoins || 0)),
    forcedEngagementHistory: Array.isArray(raw.forcedEngagementHistory)
      ? raw.forcedEngagementHistory.slice(0, 20)
      : [],
  };
  return {
    ...merged,
    energy: clamp(Number(raw.energy ?? base.energy), 0, getMaxEnergyForState(merged)),
  };
};

export const loadLifeCityState = (
  schoolId: string,
  userId: string,
  students: Student[] = []
): LifeCityState => {
  const saved = loadLifeCityStateFromStore<Partial<LifeCityState>>(schoolId, userId);
  if (!saved) return createInitialLifeCityState(schoolId, userId, students);
  return normalizeLifeCityState(saved, schoolId, userId, students);
};

export const saveLifeCityState = (schoolId: string, userId: string, state: LifeCityState): void => {
  saveLifeCityStateToStore(schoolId, userId, state, state.studentId);
};

export const listLifeCitySnapshots = (schoolId: string): LifeCityState[] => {
  const rawList = listLifeCitySnapshotsFromStore<Partial<LifeCityState>>(schoolId);
  return rawList
    .filter((parsed): parsed is Partial<LifeCityState> & { userId: string } => Boolean(parsed && parsed.userId))
    .map((parsed) => normalizeLifeCityState(parsed, schoolId, parsed.userId, []));
};

const appendLog = (
  state: LifeCityState,
  district: CityDistrictId,
  tone: CityLogEntry['tone'],
  textTh: string
): CityLogEntry[] => {
  const entry: CityLogEntry = {
    id: `city-${state.day}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    day: state.day,
    district,
    tone,
    textTh,
  };
  return [entry, ...state.cityLog].slice(0, 35);
};

export const CITY_GUARDIAN_MISSION_REWARD = { coins: 40, xp: 25 } as const;

export const isCityGuardianMissionAvailable = (state: LifeCityState): boolean =>
  state.cityGuardianCompletedDay !== state.day;

export const completeCityGuardianMission = (state: LifeCityState): CityActionResult => {
  if (!isCityGuardianMissionAvailable(state)) {
    return {
      ok: false,
      messageTh: 'วันนี้ทำภารกิจพิทักษ์เมืองสำเร็จแล้ว',
      errorTh: 'ลองรับภารกิจใหม่ในวันถัดไป',
      state,
      coinDelta: 0,
    };
  }

  return {
    ok: true,
    messageTh: 'ภารกิจพิทักษ์เมืองสำเร็จ! ขอบคุณที่ช่วยดูแลชุมชน',
    state: {
      ...state,
      cityGuardianCompletedDay: state.day,
      cityLog: appendLog(state, 'police', 'success', 'ร่วมภารกิจช่วยชุมชนและควบคุมเหตุในเมือง'),
    },
    coinDelta: CITY_GUARDIAN_MISSION_REWARD.coins,
    xpGain: CITY_GUARDIAN_MISSION_REWARD.xp,
  };
};

export const getCommodityCurrentPrice = (state: LifeCityState, commodityId: string): number => {
  const def = CITY_MARKET_COMMODITIES.find((c) => c.id === commodityId);
  if (!def) return 0;
  const mult = state.marketMultipliers[commodityId] ?? 1;
  return Math.max(20, Math.round(def.basePrice * mult));
};

export const getCityMarketDemandMultiplier = (state: LifeCityState, itemId: string): number => {
  let hash = state.day * 31;
  for (let i = 0; i < itemId.length; i += 1) {
    hash = (hash * 17 + itemId.charCodeAt(i)) % 1000;
  }
  return Number((0.85 + (hash % 51) / 100).toFixed(2));
};

export const calculateCityNetWorth = (state: LifeCityState, cashCoins: number): number => {
  const portfolioVal = CITY_MARKET_COMMODITIES.reduce(
    (sum, c) => sum + (state.commodityHoldings[c.id] || 0) * getCommodityCurrentPrice(state, c.id),
    0
  );
  const companyVal = state.company.founded ? 500 + (state.company.level - 1) * 450 + state.company.staffCount * 150 : 0;
  const homeVal = HOME_TIERS.find((h) => h.id === state.homeId)?.priceCoins || 0;
  const vehicleVal = VEHICLE_TIERS.find((v) => v.id === state.vehicleId)?.priceCoins || 0;
  const realEstateVal = (state.ownedProperties || []).reduce(
    (sum, id) => sum + (CITY_REAL_ESTATE.find((p) => p.id === id)?.priceCoins || 0),
    0
  );
  const furnitureVal = (state.ownedFurniture || []).reduce(
    (sum, id) => sum + (CITY_FURNITURE.find((f) => f.id === id)?.priceCoins || 0),
    0
  );
  const petVal =
    state.petId !== 'none' ? CITY_PETS.find((p) => p.id === state.petId)?.priceCoins || 0 : 0;
  const debt = state.loans.reduce((sum, l) => sum + l.remainingDue, 0);
  return Math.max(
    0,
    cashCoins + state.bankSavings + portfolioVal + companyVal + homeVal + vehicleVal + realEstateVal + furnitureVal + petVal - debt
  );
};

export const getCityPrestigeRank = (netWorth: number): { titleTh: string; nextTarget: number } => {
  if (netWorth >= 12000) return { titleTh: 'ตำนานเมืองจำลอง', nextTarget: 20000 };
  if (netWorth >= 6000) return { titleTh: 'เจ้าสัวชุมชน', nextTarget: 12000 };
  if (netWorth >= 2800) return { titleTh: 'นักธุรกิจชั้นนำ', nextTarget: 6000 };
  if (netWorth >= 1200) return { titleTh: 'ผู้ประกอบการรุ่นใหม่', nextTarget: 2800 };
  return { titleTh: 'พลเมืองมือใหม่', nextTarget: 1200 };
};

const markVisited = (
  state: LifeCityState,
  district: Exclude<CityDistrictId, 'overview'>,
  extra?: Partial<LifeCityState['visitedLocationsToday']>
): LifeCityState['visitedLocationsToday'] => ({
  ...state.visitedLocationsToday,
  [district]: true,
  ...(extra || {}),
});

export const applyForCityJob = (state: LifeCityState, careerId: LifeCityCareerId): CityActionResult => {
  const career = CAREER_DEF_MAP[careerId];
  if (!career) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบตำแหน่งงานที่เลือก', state, coinDelta: 0 };
  }
  if (state.jailDaysRemaining > 0) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ไม่สามารถสมัครงานระหว่างถูกคุมขัง (เหลือ ${state.jailDaysRemaining} วัน)`,
      state,
      coinDelta: 0,
    };
  }
  if (career.requiresCleanRecord && (state.wantedLevel > 0 || state.criminalRecord > 0)) {
    return {
      ok: false,
      messageTh: '',
      errorTh:
        state.criminalRecord > 0
          ? `ตำแหน่ง "${career.nameTh}" ต้องมีประวัติอาชญากรรมสะอาด (ไปศาลจำลองเพื่อล้างประวัติก่อนนะ)`
          : `ตำแหน่ง "${career.nameTh}" ต้องไม่มีหมายจับค้างอยู่ (ชำระค่าปรับที่สถานีตำรวจก่อน)`,
      state,
      coinDelta: 0,
    };
  }
  if (career.minCreditScore && state.creditScore < career.minCreditScore) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ตำแหน่ง "${career.nameTh}" ต้องการเครดิตสกอร์ ≥ ${career.minCreditScore} (ปัจจุบัน ${state.creditScore})`,
      state,
      coinDelta: 0,
    };
  }

  const isFirstTimeApply = !state.appliedCareers.includes(careerId);
  const bonus = isFirstTimeApply ? career.signingBonusCoins : 0;
  const nextApplied = isFirstTimeApply ? [...state.appliedCareers, careerId] : state.appliedCareers;
  const actionMsg =
    state.careerId === careerId
      ? `คุณประจำการในตำแหน่ง "${career.nameTh}" อยู่แล้ว พร้อมเข้ากะทำงานได้ทันที`
      : isFirstTimeApply
        ? `ผ่านการสมัครงาน "${career.nameTh}"! รับโบนัสแรกเข้า +${bonus} เหรียญเข้าบัญชี`
        : `ย้ายกลับมาประจำตำแหน่ง "${career.nameTh}" เรียบร้อยแล้ว`;

  const nextState: LifeCityState = {
    ...state,
    careerId,
    appliedCareers: nextApplied,
    happiness: clamp(state.happiness + (isFirstTimeApply ? 8 : 3), 0, 100),
    visitedLocationsToday: markVisited(state, 'job_board'),
    cityLog: appendLog(state, 'job_board', isFirstTimeApply ? 'success' : 'info', actionMsg),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: actionMsg,
    state: nextState,
    coinDelta: bonus,
    xpGain: isFirstTimeApply ? 15 : 0,
  };
};

export const selectCityCareer = (state: LifeCityState, careerId: LifeCityCareerId): CityActionResult =>
  applyForCityJob(state, careerId);

export interface CareerAlignmentOptions {
  alignedCityCareerIds?: LifeCityCareerId[];
  careerTitleTh?: string;
}

export const workCareerShift = (
  state: LifeCityState,
  _currentCoins: number,
  alignment?: CareerAlignmentOptions
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `คุณกำลังถูกคุมขังเหลือ ${state.jailDaysRemaining} วัน ไม่สามารถออกไปทำงานได้ (จ่ายค่าประกันตัวหรือกดขึ้นวันใหม่)`,
      state,
      coinDelta: 0,
    };
  }
  const career = CAREER_DEF_MAP[state.careerId];
  const energyNeeded = getWorkEnergyCost(state, career.energyCost);
  if (state.energy < energyNeeded) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `พลังงานไม่พอทำงาน (ต้องการ ${energyNeeded} พลังงาน — ไปร้านค้าซื้ออาหารหรือขึ้นวันใหม่)`,
      state,
      coinDelta: 0,
    };
  }
  const isCareerAligned = Boolean(alignment?.alignedCityCareerIds?.includes(state.careerId));
  const alignSalaryMult = isCareerAligned ? 1.2 : 1;
  const levelBonus = 1 + (state.careerLevel - 1) * 0.12;
  const illnessPenalty = 1 - ILLNESS_META[state.illness].workPenaltyPct / 100;
  const weatherBonus = 1 + (CITY_WEATHER_META[state.weather]?.workBonusPct || 0) / 100;
  const companyBonus = state.company.founded ? state.company.level * 18 : 0;
  const prevShiftsToday = state.consecutiveWorkShiftsToday || 0;
  const overworkFactor = prevShiftsToday >= 3 ? 0.85 : 1;
  const earned = Math.max(
    40,
    Math.round(career.baseSalary * levelBonus * illnessPenalty * weatherBonus * alignSalaryMult * overworkFactor + companyBonus)
  );

  const xpEarned = Math.round(
    (isCareerAligned ? 32 : 25) * (state.careerId === 'teacher_mentor' ? 1.35 : 1)
  );
  const nextXp = state.careerXp + xpEarned;
  const nextLevel = 1 + Math.floor(nextXp / 100);
  const extraBurnoutStress = prevShiftsToday >= 2 ? 10 : 0;
  const nextStress = clamp(state.stress + career.stressGain + extraBurnoutStress, 0, 100);
  const nextEnergy = clamp(state.energy - energyNeeded, 0, getMaxEnergyForState(state));
  const creatorHappyGain = state.careerId === 'digital_creator' ? 4 : 0;

  let nextIllness = state.illness;
  const triggeredBurnoutNow = nextIllness === 'none' && nextStress >= 88;
  if (triggeredBurnoutNow) {
    nextIllness = 'exhaustion';
  }

  const leveledUp = nextLevel > state.careerLevel;
  const alignSuffix = isCareerAligned
    ? ` (✨ ตรงสาย Career Quest AI +20%)`
    : '';
  const burnoutWarning = triggeredBurnoutNow
    ? ' · ⚠️ ระวัง! ความเครียดพุ่งสูงจนเกิดภาวะ Burnout ควรพักผ่อน'
    : prevShiftsToday >= 2
      ? ' · ทำงานหลายกะติดกัน ความเครียดขึ้นเร็วขึ้น'
      : '';
  const msg = leveledUp
    ? `ทำงาน ${career.nameTh} รับเงิน +${earned} เหรียญ${alignSuffix} และเลื่อนขั้นอาชีพเป็น Lv.${nextLevel}!${burnoutWarning}`
    : `ทำงานกะ ${career.nameTh} สำเร็จ! รับค่าตอบแทน +${earned} เหรียญ${alignSuffix}${burnoutWarning}`;

  const nextState: LifeCityState = {
    ...state,
    careerXp: nextXp,
    careerLevel: nextLevel,
    energy: nextEnergy,
    happiness: clamp(state.happiness + creatorHappyGain, 0, 100),
    stress: nextStress,
    illness: nextIllness,
    consecutiveWorkShiftsToday: prevShiftsToday + 1,
    alignedShiftCountToday: (state.alignedShiftCountToday || 0) + (isCareerAligned ? 1 : 0),
    dailyStats: { ...state.dailyStats, workedToday: state.dailyStats.workedToday + 1 },
    visitedLocationsToday: markVisited(state, 'job_board', { company: true }),
    cityLog: appendLog(
      state,
      'company',
      triggeredBurnoutNow ? 'warning' : leveledUp || isCareerAligned ? 'success' : 'info',
      msg
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: msg,
    state: nextState,
    coinDelta: earned,
    xpGain: isCareerAligned ? 20 : 15,
  };
};

export const claimAiCareerDailyBonus = (
  state: LifeCityState,
  careerTitleTh: string,
  alignedCareerIds: LifeCityCareerId[],
  todayDate: string = getTodayBangkokDate()
): CityActionResult => {
  if (!alignedCareerIds.includes(state.careerId)) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `กรุณาสมัครหรือเลือกอาชีพที่ตรงสาย "${careerTitleTh}" ก่อนรับโบนัสรายวัน`,
      state,
      coinDelta: 0,
    };
  }
  if ((state.alignedShiftCountToday || 0) < 1) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เข้ากะทำงานสายที่ตรงกับ "${careerTitleTh}" อย่างน้อย 1 รอบในวันนี้เพื่อปลดล็อกโบนัส`,
      state,
      coinDelta: 0,
    };
  }
  if (state.claimedAiCareerDailyBonusDate === todayDate) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'วันนี้คุณรับโบนัสตรงสาย Career Quest AI ไปแล้ว กลับมาใหม่พรุ่งนี้นะ!',
      state,
      coinDelta: 0,
    };
  }

  const nextXp = state.careerXp + 35;
  const nextLevel = 1 + Math.floor(nextXp / 100);
  const nextState: LifeCityState = {
    ...state,
    careerXp: nextXp,
    careerLevel: nextLevel,
    karmaPoints: state.karmaPoints + 10,
    happiness: clamp(state.happiness + 10, 0, 100),
    claimedAiCareerDailyBonusDate: todayDate,
    cityLog: appendLog(
      state,
      'job_board',
      'success',
      `พิชิตเควสตรงสาย AI "${careerTitleTh}"! รับโบนัส +120 เหรียญ · +1 เพชร · +35 Career XP`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `สำเร็จเควสตรงสาย "${careerTitleTh}"! รับ +120 เหรียญ · +1 💎 · +35 Career XP`,
    state: nextState,
    coinDelta: 120,
    xpGain: 28,
    gemGain: 1,
  };
};

export const foundOrUpgradeCompany = (
  state: LifeCityState,
  currentCoins: number,
  customName?: string
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่สามารถจดทะเบียนหรือขยายบริษัทระหว่างถูกคุมขัง', state, coinDelta: 0 };
  }
  const isCeo = state.careerId === 'business_ceo';
  const discount = isCeo ? 0.85 : 1;

  if (!state.company.founded) {
    const cost = Math.round(500 * discount);
    if (currentCoins < cost) {
      return {
        ok: false,
        messageTh: '',
        errorTh: `เงินสดไม่พอจดทะเบียนบริษัท (ต้องการ ${cost} เหรียญ)`,
        state,
        coinDelta: 0,
      };
    }
    const cleanName = (customName || '').trim() || state.company.name;
    const sectorId: CompanySectorId = state.company.sectorId || 'tech_ai';
    const sectorDef = COMPANY_SECTORS.find((s) => s.id === sectorId) || COMPANY_SECTORS[0];
    const nextState: LifeCityState = {
      ...state,
      company: {
        ...state.company,
        founded: true,
        name: cleanName,
        sectorId,
        industryTh: sectorDef.nameTh,
        level: 1,
        staffCount: 1,
        dailyBaseProfit: 130,
        reputation: 55,
      },
      cityLog: appendLog(state, 'company', 'success', `ก่อตั้งบริษัท "${cleanName}" (${sectorDef.nameTh}) สำเร็จ! รับกำไรปันผลทุกวัน`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ก่อตั้งบริษัท "${cleanName}" สำเร็จ (-${cost} เหรียญ)`,
      state: nextState,
      coinDelta: -cost,
      xpGain: 35,
    };
  }

  if (state.company.level >= 5) {
    return { ok: false, messageTh: '', errorTh: 'บริษัทอัปเกรดถึงระดับสูงสุด (Lv.5) แล้ว', state, coinDelta: 0 };
  }

  const upgradeCost = Math.round((450 + state.company.level * 350) * discount);
  if (currentCoins < upgradeCost) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เงินสดไม่พออัปเกรดบริษัท (ต้องการ ${upgradeCost} เหรียญ)`,
      state,
      coinDelta: 0,
    };
  }

  const nextLevel = state.company.level + 1;
  const nextState: LifeCityState = {
    ...state,
    company: {
      ...state.company,
      level: nextLevel,
      dailyBaseProfit: state.company.dailyBaseProfit + 110,
      reputation: clamp(state.company.reputation + 10, 0, 100),
    },
    cityLog: appendLog(state, 'company', 'success', `อัปเกรดบริษัท "${state.company.name}" เป็นระดับ Lv.${nextLevel}`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `อัปเกรดบริษัทเป็น Lv.${nextLevel} สำเร็จ!`,
    state: nextState,
    coinDelta: -upgradeCost,
    xpGain: 30,
  };
};

export const hireCompanyStaff = (state: LifeCityState, currentCoins: number): CityActionResult => {
  if (!state.company.founded) {
    return { ok: false, messageTh: '', errorTh: 'กรุณาก่อตั้งบริษัทก่อนจ้างพนักงาน', state, coinDelta: 0 };
  }
  const maxStaff = state.company.level * 3;
  if (state.company.staffCount >= maxStaff) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `จำนวนพนักงานเต็มโควต้า Lv.${state.company.level} (${maxStaff} คน) กรุณาอัปเกรดบริษัท`,
      state,
      coinDelta: 0,
    };
  }
  const hireCost = 220;
  if (currentCoins < hireCost) {
    return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอจ้างพนักงาน (ต้องการ ${hireCost} เหรียญ)`, state, coinDelta: 0 };
  }
  const nextStaff = state.company.staffCount + 1;
  const nextState: LifeCityState = {
    ...state,
    company: {
      ...state.company,
      staffCount: nextStaff,
      dailyBaseProfit: state.company.dailyBaseProfit + 45,
    },
    cityLog: appendLog(state, 'company', 'info', `จ้างพนักงานเพิ่มเป็น ${nextStaff} คน (+45 เหรียญ/วัน)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `จ้างพนักงานคนที่ ${nextStaff} สำเร็จ! กำไรรายวันเพิ่มขึ้น`,
    state: nextState,
    coinDelta: -hireCost,
  };
};

export const buyCityHome = (state: LifeCityState, homeId: CityHomeId, currentCoins: number): CityActionResult => {
  const def = HOME_TIERS.find((h) => h.id === homeId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบที่พักที่เลือก', state, coinDelta: 0 };
  if (state.homeId === homeId) {
    return { ok: false, messageTh: '', errorTh: 'คุณพักอาศัยอยู่ที่นี่แล้ว', state, coinDelta: 0 };
  }
  if (currentCoins < def.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอซื้อบ้าน (ต้องการ ${def.priceCoins} เหรียญ)`, state, coinDelta: 0 };
  }
  const nextStateBase: LifeCityState = {
    ...state,
    homeId,
    happiness: clamp(state.happiness + 15, 0, 100),
  };
  const nextState: LifeCityState = {
    ...nextStateBase,
    energy: getMaxEnergyForState(nextStateBase),
    cityLog: appendLog(state, 'lifestyle', 'success', `ย้ายเข้าสู่ "${def.nameTh}" เรียบร้อย! พลังงานสูงสุด ${getMaxEnergyForState(nextStateBase)}`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ย้ายเข้า ${def.nameTh} สำเร็จ!`,
    state: nextState,
    coinDelta: -def.priceCoins,
    xpGain: 30,
    economyAction: { type: 'buy_home', payload: { homeId } },
  };
};

export const buyCityVehicle = (
  state: LifeCityState,
  vehicleId: CityVehicleId,
  currentCoins: number
): CityActionResult => {
  const def = VEHICLE_TIERS.find((v) => v.id === vehicleId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบยานพาหนะที่เลือก', state, coinDelta: 0 };
  if (state.vehicleId === vehicleId) {
    return { ok: false, messageTh: '', errorTh: 'คุณใช้ยานพาหนะนี้อยู่แล้ว', state, coinDelta: 0 };
  }
  const effectivePrice = state.careerId === 'ev_mobility_tech' ? Math.round(def.priceCoins * 0.85) : def.priceCoins;
  if (currentCoins < effectivePrice) {
    return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอซื้อพาหนะ (ต้องการ ${effectivePrice} เหรียญ)`, state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    vehicleId,
    happiness: clamp(state.happiness + 10, 0, 100),
    cityLog: appendLog(state, 'lifestyle', 'success', `ซื้อ "${def.nameTh}" ลดแรงทำงานลง ${def.workEnergySavePct}%`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เป็นเจ้าของ ${def.nameTh} แล้ว! (-${effectivePrice} เหรียญ)`,
    state: nextState,
    coinDelta: -effectivePrice,
    xpGain: 25,
    economyAction: { type: 'buy_vehicle', payload: { vehicleId } },
  };
};

export const buyShopItem = (
  state: LifeCityState,
  itemId: CityInventoryItemId,
  qty: number,
  currentCoins: number
): CityActionResult => {
  const item = CITY_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || qty <= 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสินค้าที่ต้องการซื้อ', state, coinDelta: 0 };
  }
  const discount = state.careerId === 'chef_cafe' && item.category === 'food' ? 0.85 : 1;
  const totalCost = Math.round(item.priceCoins * discount) * qty;
  if (currentCoins < totalCost) {
    return { ok: false, messageTh: '', errorTh: `เหรียญไม่พอ (ต้องการ ${totalCost} เหรียญ)`, state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    bag: {
      ...state.bag,
      [itemId]: (state.bag[itemId] || 0) + qty,
    },
    cityLog: appendLog(state, 'shops', 'info', `ซื้อ ${item.nameTh} ×${qty} จากร้านค้าชุมชน (-${totalCost} เหรียญ)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ซื้อ ${item.nameTh} ×${qty} ใส่กระเป๋าแล้ว`,
    state: nextState,
    coinDelta: -totalCost,
    economyAction: { type: 'buy_shop_item', payload: { itemId, qty } },
  };
};

export const useInventoryItem = (state: LifeCityState, itemId: CityInventoryItemId): CityActionResult => {
  const owned = state.bag[itemId] || 0;
  const item = CITY_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item || owned <= 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีไอเทมนี้ในกระเป๋า', state, coinDelta: 0 };
  }
  let nextIllness = state.illness;
  if (item.curesIllness && (state.illness === 'common_cold' || state.illness === 'sprain')) {
    nextIllness = 'none';
  }
  const curedMsg = nextIllness !== state.illness ? ' และอาการป่วยเบาบางหายดีแล้ว!' : '';
  const nextState: LifeCityState = {
    ...state,
    bag: {
      ...state.bag,
      [itemId]: owned - 1,
    },
    energy: clamp(state.energy + item.energyRestore, 0, getMaxEnergyForState(state)),
    health: clamp(state.health + item.healthRestore, 0, 100),
    happiness: clamp(state.happiness + item.happinessRestore, 0, 100),
    stress: clamp(state.stress - item.stressReduce, 0, 100),
    illness: nextIllness,
    cityLog: appendLog(state, 'shops', 'success', `ใช้ ${item.nameTh}${curedMsg}`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ใช้ ${item.nameTh} ฟื้นฟูร่างกายแล้ว${curedMsg}`,
    state: nextState,
    coinDelta: 0,
  };
};

export const tradeMarketCommodity = (
  state: LifeCityState,
  side: 'buy' | 'sell',
  commodityId: string,
  qty: number,
  currentCoins: number
): CityActionResult => {
  const def = CITY_MARKET_COMMODITIES.find((c) => c.id === commodityId);
  if (!def || qty <= 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสินค้าตลาดที่เลือก', state, coinDelta: 0 };
  }
  const unitPrice = getCommodityCurrentPrice(state, commodityId);
  const owned = state.commodityHoldings[commodityId] || 0;

  if (side === 'buy') {
    const cost = unitPrice * qty;
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอซื้อ ${def.nameTh} (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
    }
    const nextState: LifeCityState = {
      ...state,
      commodityHoldings: {
        ...state.commodityHoldings,
        [commodityId]: owned + qty,
      },
      dailyStats: { ...state.dailyStats, tradedToday: state.dailyStats.tradedToday + 1 },
      visitedLocationsToday: markVisited(state, 'market'),
      cityLog: appendLog(state, 'market', 'info', `ซื้อ ${def.nameTh} ×${qty} ที่ราคา ${unitPrice} เหรียญ/${def.unitTh}`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ซื้อ ${def.nameTh} ×${qty} สำเร็จ`,
      state: nextState,
      coinDelta: -cost,
    };
  }

  if (owned < qty) {
    return { ok: false, messageTh: '', errorTh: `มี ${def.nameTh} ในพอร์ตไม่พอขาย`, state, coinDelta: 0 };
  }
  const feeDiscount = state.careerId === 'fishery_captain' ? 1 : 0.96;
  const proceeds = Math.round(unitPrice * qty * feeDiscount);
  const nextState: LifeCityState = {
    ...state,
    commodityHoldings: {
      ...state.commodityHoldings,
      [commodityId]: owned - qty,
    },
    dailyStats: { ...state.dailyStats, tradedToday: state.dailyStats.tradedToday + 1 },
    visitedLocationsToday: markVisited(state, 'market'),
    cityLog: appendLog(state, 'market', 'success', `ขาย ${def.nameTh} ×${qty} ได้เงิน +${proceeds} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ขาย ${def.nameTh} ×${qty} รับเงิน +${proceeds} เหรียญ!`,
    state: nextState,
    coinDelta: proceeds,
    xpGain: 10,
  };
};

export const sellFarmItemToCityMarket = (
  state: LifeCityState,
  kind: 'crop' | 'product',
  itemId: CropId | ProductId,
  itemNameTh: string,
  baseSellPrice: number,
  ownedQty: number,
  sellQty: number
): CityActionResult => {
  if (sellQty <= 0 || ownedQty < sellQty) {
    return { ok: false, messageTh: '', errorTh: `จำนวน ${itemNameTh} ในคลังไม่พอขาย`, state, coinDelta: 0 };
  }
  const marketMult = getCityMarketDemandMultiplier(state, itemId);
  let careerBoost = 1;
  if (state.careerId === 'ecommerce_merchant') careerBoost = 1.15;
  if (kind === 'crop' && state.careerId === 'smart_farmer') careerBoost = 1.15;
  if (kind === 'product' && state.careerId === 'chef_cafe') careerBoost = 1.15;
  if (kind === 'product' && state.careerId === 'artisan_craft') careerBoost = 1.12;
  if (kind === 'product' && (itemId === 'tilapia_fish' || itemId === 'giant_prawn') && state.careerId === 'fishery_captain') {
    careerBoost = 1.18;
  }

  const weatherCropMult = 1 + (CITY_WEATHER_META[state.weather]?.cropBonusPct || 0) / 100;
  const unitPrice = Math.max(10, Math.round(baseSellPrice * marketMult * careerBoost * weatherCropMult));
  const totalProceeds = unitPrice * sellQty;
  const nextState: LifeCityState = {
    ...state,
    dailyStats: { ...state.dailyStats, tradedToday: state.dailyStats.tradedToday + 1 },
    visitedLocationsToday: markVisited(state, 'market'),
    cityLog: appendLog(state, 'market', 'success', `ขาย ${itemNameTh} ×${sellQty} ให้ตลาดกลางเมือง รับ +${totalProceeds} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `ขาย ${itemNameTh} ×${sellQty} ในตลาดกลางได้ +${totalProceeds} เหรียญ`,
    state: nextState,
    coinDelta: totalProceeds,
    xpGain: 8 * sellQty,
    barnDelta: kind === 'crop' ? { [itemId as CropId]: -sellQty } : undefined,
    goodsDelta: kind === 'product' ? { [itemId as ProductId]: -sellQty } : undefined,
  };
};

export const playCommunityLottery = (
  state: LifeCityState,
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  const ticketCost = 50;
  if (currentCoins < ticketCost) {
    return { ok: false, messageTh: '', errorTh: `ต้องการ ${ticketCost} เหรียญ เพื่อซื้อสลากชุมชน`, state, coinDelta: 0 };
  }
  const roll = rng();
  const prize = roll < 0.06 ? 500 : roll < 0.25 ? 140 : roll < 0.5 ? 60 : 0;
  const netDelta = prize - ticketCost;
  const msg =
    prize >= 500
      ? `แจ็กพอตสลากชุมชน! ถูกรางวัลใหญ่ +${prize} เหรียญ!`
      : prize > 0
        ? `ถูกรางวัลสลากชุมชน +${prize} เหรียญ!`
        : 'ยังไม่ถูกรางวัลงวดนี้ รายได้ส่วนหนึ่งสมทบทุนพัฒนาเมือง';

  const nextState: LifeCityState = {
    ...state,
    karmaPoints: state.karmaPoints + (prize === 0 ? 2 : 0),
    visitedLocationsToday: markVisited(state, 'market'),
    cityLog: appendLog(state, 'market', prize >= 140 ? 'success' : 'info', msg),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: msg,
    state: nextState,
    coinDelta: netDelta,
  };
};

export const bankDeposit = (state: LifeCityState, amount: number, currentCoins: number): CityActionResult => {
  const clean = Math.floor(amount);
  if (clean <= 0 || currentCoins < clean) {
    return { ok: false, messageTh: '', errorTh: 'จำนวนเงินฝากไม่ถูกต้องหรือเงินสดไม่พอ', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    bankSavings: state.bankSavings + clean,
    visitedLocationsToday: markVisited(state, 'bank'),
    cityLog: appendLog(state, 'bank', 'info', `ฝากเงินเข้าธนาคาร +${clean} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ฝากเงินเข้าบัญชีออมทรัพย์ +${clean} เหรียญสำเร็จ`,
    state: nextState,
    coinDelta: -clean,
    economyAction: { type: 'bank_deposit', payload: { amount: clean } },
  };
};

export const bankWithdraw = (state: LifeCityState, amount: number): CityActionResult => {
  const clean = Math.floor(amount);
  if (clean <= 0 || state.bankSavings < clean) {
    return { ok: false, messageTh: '', errorTh: 'ยอดเงินออมในธนาคารไม่พอถอน', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    bankSavings: state.bankSavings - clean,
    visitedLocationsToday: markVisited(state, 'bank'),
    cityLog: appendLog(state, 'bank', 'info', `ถอนเงินจากธนาคาร ${clean} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ถอนเงินสด ${clean} เหรียญเรียบร้อย`,
    state: nextState,
    coinDelta: clean,
    economyAction: { type: 'bank_withdraw', payload: { amount: clean } },
  };
};

export const takeBankLoan = (
  state: LifeCityState,
  tierId: CityLoanTier['id'],
  academicDiscountPct = 0
): CityActionResult => {
  if (state.jailDaysRemaining > 0 || state.wantedLevel >= 3) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'ธนาคารระงับสินเชื่อชั่วคราวเนื่องจากมีหมายจับหรือถูกคุมขัง',
      state,
      coinDelta: 0,
    };
  }
  const tier = CITY_LOAN_TIERS.find((t) => t.id === tierId);
  if (!tier) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบแพ็กเกจสินเชื่อ', state, coinDelta: 0 };
  }
  if (tier.id === 'enterprise' && (state.criminalRecord > 0 || state.wantedLevel > 0)) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'เครดิตบูโรไม่อนุมัติสินเชื่อนักลงทุน เนื่องจากยังมีประวัติคดี/หมายจับค้างอยู่ (ไปศาลจำลองเพื่อล้างประวัติก่อน)',
      state,
      coinDelta: 0,
    };
  }
  if (state.creditScore < tier.minCreditScore) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เครดิตสกอร์ยังไม่ถึงเกณฑ์ (${state.creditScore}/${tier.minCreditScore})`,
      state,
      coinDelta: 0,
    };
  }
  if (state.loans.length >= 2) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'มีสัญญากู้ยืมค้างอยู่สูงสุด 2 สัญญาแล้ว กรุณาชำระคืนก่อนกู้เพิ่ม',
      state,
      coinDelta: 0,
    };
  }
  const baseRate = state.careerId === 'banker_finance' ? Math.round(tier.interestRatePct * 0.75) : tier.interestRatePct;
  const effectiveRate = Math.max(2, baseRate - Math.max(0, Math.min(6, Math.round(academicDiscountPct))));
  const totalDue = Math.round(tier.principal * (1 + effectiveRate / 100));
  const loan: CityLoan = {
    id: `loan-${state.day}-${Date.now()}`,
    tierId: tier.id,
    titleTh: tier.titleTh,
    principal: tier.principal,
    remainingDue: totalDue,
    interestRatePct: effectiveRate,
    daysLeft: tier.termDays,
    overdueDays: 0,
    createdDay: state.day,
  };
  const nextState: LifeCityState = {
    ...state,
    loans: [...state.loans, loan],
    visitedLocationsToday: markVisited(state, 'bank'),
    cityLog: appendLog(state, 'bank', 'warning', `กู้เงิน "${tier.titleTh}" +${tier.principal} เหรียญ (ต้องคืนรวมดอกเบี้ย ${totalDue} เหรียญ)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `อนุมัติเงินกู้ +${tier.principal} เหรียญ! ครบกำหนดคืนใน ${tier.termDays} วัน`,
    state: nextState,
    coinDelta: tier.principal,
    economyAction: { type: 'take_loan', payload: { tierId } },
  };
};

export const repayBankLoan = (
  state: LifeCityState,
  loanId: string,
  amount: number,
  currentCoins: number
): CityActionResult => {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสัญญากู้เงินนี้', state, coinDelta: 0 };
  }
  const payAmount = Math.min(loan.remainingDue, Math.max(0, Math.floor(amount)));
  if (payAmount <= 0 || currentCoins < payAmount) {
    return { ok: false, messageTh: '', errorTh: 'เงินสดไม่พอชำระหนี้', state, coinDelta: 0 };
  }
  const remaining = loan.remainingDue - payAmount;
  const closed = remaining <= 0;
  const nextLoans = closed
    ? state.loans.filter((l) => l.id !== loanId)
    : state.loans.map((l) => (l.id === loanId ? { ...l, remainingDue: remaining } : l));

  const nextCredit = clamp(state.creditScore + (closed ? 25 : 8), 300, 850);
  const nextState: LifeCityState = {
    ...state,
    loans: nextLoans,
    creditScore: nextCredit,
    visitedLocationsToday: markVisited(state, 'bank'),
    cityLog: appendLog(
      state,
      'bank',
      closed ? 'success' : 'info',
      closed
        ? `ปิดยอดหนี้ "${loan.titleTh}" ครบถ้วน! เครดิตสกอร์เพิ่มเป็น ${nextCredit}`
        : `ชำระหนี้ "${loan.titleTh}" จำนวน ${payAmount} เหรียญ (คงเหลือ ${remaining})`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: closed ? `ชำระหนี้ครบถ้วนแล้ว! เครดิต +25` : `ชำระหนี้แล้ว ${payAmount} เหรียญ`,
    state: nextState,
    coinDelta: -payAmount,
    xpGain: closed ? 20 : 5,
    economyAction: { type: 'repay_loan', payload: { loanId, amount: payAmount } },
  };
};

export const exchangeBankCoinsToGems = (state: LifeCityState, currentCoins: number): CityActionResult => {
  const cost = 350;
  if (currentCoins < cost) {
    return { ok: false, messageTh: '', errorTh: `ต้องการ ${cost} เหรียญ เพื่อแลก 1 เพชร`, state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    visitedLocationsToday: markVisited(state, 'bank'),
    cityLog: appendLog(state, 'bank', 'info', `แลกเงิน ${cost} เหรียญ เป็นเพชร +1 เม็ด ที่ธนาคาร`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: 'แลกเพชร +1 เม็ดสำเร็จ!',
    state: nextState,
    coinDelta: -cost,
    gemGain: 1,
  };
};

export const visitLibraryAction = (
  state: LifeCityState,
  action: 'read_focus' | 'research_task' | 'tutor_shift',
  _currentCoins: number
): CityActionResult => {
  if (action === 'read_focus') {
    const readXp = state.careerId === 'teacher_mentor' ? 28 : 20;
    const nextXp = state.careerXp + readXp;
    const nextLevel = 1 + Math.floor(nextXp / 100);
    const nextState: LifeCityState = {
      ...state,
      careerXp: nextXp,
      careerLevel: nextLevel,
      happiness: clamp(state.happiness + 8, 0, 100),
      stress: clamp(state.stress - 12, 0, 100),
      visitedLocationsToday: markVisited(state, 'library'),
      cityLog: appendLog(state, 'library', 'success', `อ่านหนังสือพัฒนาทักษะที่ห้องสมุดกลาง (+${readXp} Career XP, คลายเครียด)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `อ่านหนังสือที่ห้องสมุดสำเร็จ! ทักษะอาชีพ +${readXp} XP และจิตใจผ่อนคลาย`,
      state: nextState,
      coinDelta: 0,
      xpGain: 15,
    };
  }

  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่สามารถช่วยงานห้องสมุดระหว่างถูกคุมขัง', state, coinDelta: 0 };
  }
  const energyNeeded = getWorkEnergyCost(state, action === 'tutor_shift' ? 20 : 16);
  if (state.energy < energyNeeded) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `พลังงานไม่พอ (ต้องการ ${energyNeeded} พลังงาน)`,
      state,
      coinDelta: 0,
    };
  }

  if (action === 'research_task') {
    const bonus = state.careerId === 'software_dev' || state.careerId === 'civic_creator' || state.careerId === 'teacher_mentor' ? 160 : 110;
    const nextXp = state.careerXp + 30;
    const nextLevel = 1 + Math.floor(nextXp / 100);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - energyNeeded, 0, getMaxEnergyForState(state)),
      careerXp: nextXp,
      careerLevel: nextLevel,
      stress: clamp(state.stress + 6, 0, 100),
      visitedLocationsToday: markVisited(state, 'library'),
      cityLog: appendLog(state, 'library', 'success', `ช่วยงานวิจัยบรรณารักษ์ห้องสมุด รับทุนสนับสนุน +${bonus} เหรียญ`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ช่วยงานวิจัยห้องสมุดสำเร็จ! รับ +${bonus} เหรียญ และ +30 Career XP`,
      state: nextState,
      coinDelta: bonus,
      xpGain: 20,
    };
  }

  const tutorPay = state.careerId === 'teacher_mentor' ? 180 : 130;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - energyNeeded, 0, getMaxEnergyForState(state)),
    karmaPoints: state.karmaPoints + 10,
    happiness: clamp(state.happiness + 10, 0, 100),
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    visitedLocationsToday: markVisited(state, 'library'),
    cityLog: appendLog(state, 'library', 'success', `เป็นติวเตอร์อาสาที่ห้องสมุด รับ +${tutorPay} เหรียญ และแต้มบุญ +10`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ติวหนังสือช่วยเพื่อนที่ห้องสมุดสำเร็จ! รับ +${tutorPay} เหรียญ`,
    state: nextState,
    coinDelta: tutorPay,
    xpGain: 20,
  };
};

export const attendSchoolClassAction = (
  state: LifeCityState,
  action: 'attend_class' | 'exam_prep' | 'club_activity',
  _currentCoins: number,
  careerAlignment?: CareerAlignmentOptions
): CityActionResult => {
  const isTeacher = state.careerId === 'teacher_mentor';
  const isAligned = Boolean(careerAlignment?.alignedCityCareerIds?.includes(state.careerId));

  if (action === 'attend_class') {
    const firstToday = (state.attendedSchoolDay || 0) < state.day;
    const careerXpGain = isTeacher ? 35 : 25;
    const nextXp = state.careerXp + careerXpGain;
    const nextLevel = 1 + Math.floor(nextXp / 100);
    const stipend = firstToday ? (isTeacher ? 90 : 65) : 0;
    const nextState: LifeCityState = {
      ...state,
      careerXp: nextXp,
      careerLevel: nextLevel,
      happiness: clamp(state.happiness + 8, 0, 100),
      stress: clamp(state.stress - 6, 0, 100),
      karmaPoints: state.karmaPoints + (firstToday ? 6 : 2),
      attendedSchoolDay: state.day,
      visitedLocationsToday: markVisited(state, 'school'),
      cityLog: appendLog(
        state,
        'school',
        'success',
        firstToday
          ? `เช็คชื่อเข้าเรียนที่โรงเรียน (+${careerXpGain} Career XP, เบี้ยเลี้ยงขยันเรียน +${stipend}🪙)`
          : `ทบทวนบทเรียนในห้องเรียน (+${careerXpGain} Career XP, ความสุข +8)`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: firstToday
        ? `เข้าเรียนประจำวันสำเร็จ! +${careerXpGain} Career XP และเบี้ยเลี้ยงขยันเรียน +${stipend}🪙`
        : `เข้าเรียนเพิ่มเติมสำเร็จ! +${careerXpGain} Career XP`,
      state: nextState,
      coinDelta: stipend,
      xpGain: firstToday ? 25 : 15,
    };
  }

  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่สามารถเข้าร่วมกิจกรรมโรงเรียนระหว่างถูกคุมขัง', state, coinDelta: 0 };
  }

  const baseEnergy = action === 'exam_prep' ? 14 : 16;
  const energyNeeded = getWorkEnergyCost(state, baseEnergy);
  if (state.energy < energyNeeded) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `พลังงานไม่พอ (ต้องการ ${energyNeeded} พลังงาน)`,
      state,
      coinDelta: 0,
    };
  }

  if (action === 'exam_prep') {
    const rewardCoins = isAligned || isTeacher ? 155 : 115;
    const careerXpGain = isTeacher ? 55 : 42;
    const nextXp = state.careerXp + careerXpGain;
    const nextLevel = 1 + Math.floor(nextXp / 100);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - energyNeeded, 0, getMaxEnergyForState(state)),
      careerXp: nextXp,
      careerLevel: nextLevel,
      stress: clamp(state.stress + 4, 0, 100),
      visitedLocationsToday: markVisited(state, 'school'),
      cityLog: appendLog(
        state,
        'school',
        'success',
        `ติวเข้มเตรียมสอบที่โรงเรียน รับทุนขยันเรียน +${rewardCoins}🪙 และ +${careerXpGain} Career XP`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ติวสอบสำเร็จ! รับทุนขยัน +${rewardCoins}🪙 และ +${careerXpGain} Career XP`,
      state: nextState,
      coinDelta: rewardCoins,
      xpGain: 25,
    };
  }

  const clubGrant = isTeacher ? 165 : 130;
  const nextCredit = clamp(state.creditScore + 4, 300, 850);
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - energyNeeded, 0, getMaxEnergyForState(state)),
    karmaPoints: state.karmaPoints + 14,
    happiness: clamp(state.happiness + 12, 0, 100),
    stress: clamp(state.stress - 5, 0, 100),
    creditScore: nextCredit,
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    visitedLocationsToday: markVisited(state, 'school'),
    cityLog: appendLog(
      state,
      'school',
      'success',
      `ร่วมกิจกรรมชมรม & จิตอาสาโรงเรียน (+${clubGrant}🪙, แต้มบุญ +14, Credit +4)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `กิจกรรมชมรมสำเร็จ! รับ +${clubGrant}🪙, แต้มบุญ +14 และความสุข +12`,
    state: nextState,
    coinDelta: clubGrant,
    xpGain: 25,
  };
};

export const visitHospitalAction = (
  state: LifeCityState,
  action: 'check_in_wellness' | 'treat_illness' | 'rest_ward' | 'buy_insurance' | 'doctor_shift',
  currentCoins: number
): CityActionResult => {
  const discountMult = state.careerId === 'doctor_medic' ? 0.4 : state.hasHealthInsurance ? 0.5 : 1;

  if (action === 'check_in_wellness') {
    const nextState: LifeCityState = {
      ...state,
      health: clamp(state.health + 8, 0, 100),
      stress: clamp(state.stress - 6, 0, 100),
      visitedLocationsToday: markVisited(state, 'hospital'),
      cityLog: appendLog(state, 'hospital', 'success', 'เช็กอินตรวจสุขภาพประจำวันฟรีที่โรงพยาบาลชุมชน (+8 HP)'),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: 'เช็กอินตรวจสุขภาพที่โรงพยาบาลเรียบร้อย! (+8 HP, คลายเครียด -6)',
      state: nextState,
      coinDelta: 0,
      xpGain: 10,
    };
  }

  if (action === 'treat_illness') {
    if (state.illness === 'none' && state.health >= 95) {
      return { ok: false, messageTh: '', errorTh: 'สุขภาพแข็งแรงดีอยู่แล้ว ไม่จำเป็นต้องรักษา', state, coinDelta: 0 };
    }
    const baseCost = state.illness === 'none' ? 70 : ILLNESS_META[state.illness].treatCost;
    const cost = Math.round(baseCost * discountMult);
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอค่ารักษา (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
    }
    const curedName = ILLNESS_META[state.illness].nameTh;
    const nextState: LifeCityState = {
      ...state,
      illness: 'none',
      health: 100,
      stress: clamp(state.stress - 15, 0, 100),
      visitedLocationsToday: markVisited(state, 'hospital'),
      cityLog: appendLog(state, 'hospital', 'success', `แพทย์รักษาอาการ "${curedName}" หายขาด (+100 HP)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `รักษาอาการหายดีแล้ว! พลังชีวิตเต็ม 100 (-${cost} เหรียญ)`,
      state: nextState,
      coinDelta: -cost,
    };
  }

  if (action === 'rest_ward') {
    const cost = Math.round(80 * discountMult);
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอค่าห้องพักฟื้น (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
    }
    const nextState: LifeCityState = {
      ...state,
      health: clamp(state.health + 35, 0, 100),
      energy: clamp(state.energy + 45, 0, getMaxEnergyForState(state)),
      stress: clamp(state.stress - 25, 0, 100),
      visitedLocationsToday: markVisited(state, 'hospital'),
      cityLog: appendLog(state, 'hospital', 'info', 'นอนพักฟื้นที่ห้องพยาบาล ฟื้นพลังชีวิตและพลังงาน'),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `พักฟื้นเรียบร้อย! สุขภาพ +35, พลังงาน +45`,
      state: nextState,
      coinDelta: -cost,
    };
  }

  if (action === 'buy_insurance') {
    if (state.hasHealthInsurance) {
      return { ok: false, messageTh: '', errorTh: 'คุณมีประกันสุขภาพชุมชนอยู่แล้ว', state, coinDelta: 0 };
    }
    const cost = 300;
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอทำประกัน (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
    }
    const nextState: LifeCityState = {
      ...state,
      hasHealthInsurance: true,
      visitedLocationsToday: markVisited(state, 'hospital'),
      cityLog: appendLog(state, 'hospital', 'success', 'ทำประกันสุขภาพชุมชนสำเร็จ! ลดค่ารักษาพยาบาลทุกครั้ง 50%'),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: 'สมัครประกันสุขภาพชุมชนสำเร็จ! (ลดค่ารักษา 50%)',
      state: nextState,
      coinDelta: -cost,
    };
  }

  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่สามารถเข้าเวรพยาบาลระหว่างถูกคุมขัง', state, coinDelta: 0 };
  }
  const shiftEnergy = getWorkEnergyCost(state, 24);
  if (state.energy < shiftEnergy) {
    return { ok: false, messageTh: '', errorTh: `พลังงานไม่พอเข้าเวรอาสาโรงพยาบาล (ต้องการ ${shiftEnergy} พลังงาน)`, state, coinDelta: 0 };
  }
  const reward = state.careerId === 'doctor_medic' ? 270 : 120;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - shiftEnergy, 0, getMaxEnergyForState(state)),
    stress: clamp(state.stress + 12, 0, 100),
    karmaPoints: state.karmaPoints + 5,
    dailyStats: { ...state.dailyStats, workedToday: state.dailyStats.workedToday + 1 },
    visitedLocationsToday: markVisited(state, 'hospital', { job_board: true }),
    cityLog: appendLog(state, 'hospital', 'success', `ช่วยงานโรงพยาบาลชุมชน รับค่าตอบแทน +${reward} เหรียญ และแต้มดี +5`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เข้าเวรโรงพยาบาลสำเร็จ! รับ +${reward} เหรียญ`,
    state: nextState,
    coinDelta: reward,
    xpGain: 15,
  };
};

export const performPoliceAction = (
  state: LifeCityState,
  action: 'pay_bail_or_fine' | 'patrol_shift' | 'illegal_smuggle' | 'illegal_blackmarket' | 'illegal_fraud',
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (action === 'pay_bail_or_fine') {
    if (state.wantedLevel === 0 && state.jailDaysRemaining === 0) {
      return { ok: false, messageTh: '', errorTh: 'ประวัติขาวสะอาด ไม่มีค่าปรับหรือหมายจับค้างอยู่', state, coinDelta: 0 };
    }
    const finePerStar = state.careerId === 'police_officer' ? 120 : 180;
    const rawFine = Math.max(180, state.wantedLevel * finePerStar + state.jailDaysRemaining * 160);
    const totalFine = state.mayorPolicy === 'strict_law' ? Math.round(rawFine * 1.25) : rawFine;
    if (currentCoins < totalFine) {
      return {
        ok: false,
        messageTh: '',
        errorTh: `เงินสดไม่พอจ่ายค่าปรับ/ประกันตัว (ต้องการ ${totalFine} เหรียญ)`,
        state,
        coinDelta: 0,
      };
    }
    const nextState: LifeCityState = {
      ...state,
      wantedLevel: 0,
      jailDaysRemaining: 0,
      cityLog: appendLog(state, 'police', 'info', `ชำระค่าปรับและประกันตัว ${totalFine} เหรียญ ปลดล็อกอิสรภาพแล้ว`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ชำระค่าปรับ/ประกันตัว ${totalFine} เหรียญเรียบร้อย ล้างดาวหมายจับแล้ว`,
      state: nextState,
      coinDelta: -totalFine,
    };
  }

  if (action === 'patrol_shift') {
    if (state.jailDaysRemaining > 0) {
      return { ok: false, messageTh: '', errorTh: 'ไม่สามารถช่วยสายตรวจระหว่างถูกคุมขัง', state, coinDelta: 0 };
    }
    const patrolEnergy = getWorkEnergyCost(state, 22);
    if (state.energy < patrolEnergy) {
      return { ok: false, messageTh: '', errorTh: `พลังงานไม่พอออกตรวจความสงบ (ต้องการ ${patrolEnergy} พลังงาน)`, state, coinDelta: 0 };
    }
    const pay = state.careerId === 'police_officer' ? 280 : 135;
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - patrolEnergy, 0, getMaxEnergyForState(state)),
      stress: clamp(state.stress + 10, 0, 100),
      wantedLevel: Math.max(0, state.wantedLevel - 1),
      karmaPoints: state.karmaPoints + 6,
      dailyStats: {
        ...state.dailyStats,
        workedToday: state.dailyStats.workedToday + 1,
        goodDeedsToday: state.dailyStats.goodDeedsToday + 1,
      },
      visitedLocationsToday: markVisited(state, 'police', { job_board: true }),
      cityLog: appendLog(state, 'police', 'success', `ออกสายตรวจดูแลเมือง รับค่าตอบแทน +${pay} เหรียญ`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ออกลาดตระเวนร่วมกับตำรวจสำเร็จ! รับ +${pay} เหรียญ`,
      state: nextState,
      coinDelta: pay,
      xpGain: 18,
    };
  }

  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'คุณอยู่ในห้องขัง ไม่สามารถทำกิจกรรมภายนอกได้', state, coinDelta: 0 };
  }
  if (state.energy < 20) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอลงมือ (ต้องการ 20 พลังงาน)', state, coinDelta: 0 };
  }

  const ops = {
    illegal_smuggle: { label: 'ลักลอบขนส่งของหนีภาษี', reward: 420, catchChance: 0.35, fine: 320 },
    illegal_blackmarket: { label: 'ค้าขายในตลาดมืดลับ', reward: 680, catchChance: 0.48, fine: 520 },
    illegal_fraud: { label: 'เจาะระบบปั่นตัวเลขการเงิน', reward: 1100, catchChance: 0.6, fine: 850 },
  }[action];

  const caught = rng() < ops.catchChance;
  if (!caught) {
    const nextWanted = clamp(state.wantedLevel + 1, 0, 5);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 20, 0, getMaxEnergyForState(state)),
      stress: clamp(state.stress + 18, 0, 100),
      wantedLevel: nextWanted,
      karmaPoints: Math.max(0, state.karmaPoints - 10),
      cityLog: appendLog(
        state,
        'police',
        'warning',
        `ทำภารกิจเสี่ยง "${ops.label}" ได้เงิน +${ops.reward} เหรียญ (แต่ดาวหมายจับเพิ่มเป็น ${nextWanted} ★)`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `รอดพ้นสายตาตำรวจ! ได้เงิน +${ops.reward} เหรียญ (หมายจับ ${nextWanted} ★)`,
      state: nextState,
      coinDelta: ops.reward,
    };
  }

  const paidFine = Math.min(currentCoins, ops.fine);
  const nextWanted = clamp(state.wantedLevel + 2, 1, 5);
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 20, 0, getMaxEnergyForState(state)),
    happiness: clamp(state.happiness - 18, 0, 100),
    stress: clamp(state.stress + 24, 0, 100),
    wantedLevel: nextWanted,
    criminalRecord: state.criminalRecord + 1,
    jailDaysRemaining: 2,
    creditScore: clamp(state.creditScore - 40, 300, 850),
    karmaPoints: Math.max(0, state.karmaPoints - 15),
    cityLog: appendLog(
      state,
      'police',
      'danger',
      `ถูกตำรวจจับกุมคดี "${ops.label}"! ปรับ -${paidFine} เหรียญ และถูกคุมขัง 2 วัน`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ถูกตำรวจจับกุม! เสียค่าปรับ ${paidFine} เหรียญ คุมขัง 2 วัน และเครดิตลด -40`,
    state: nextState,
    coinDelta: -paidFine,
  };
};

export const performTempleAction = (
  state: LifeCityState,
  action: 'donate_merit' | 'meditate_free' | 'volunteer_service',
  currentCoins: number
): CityActionResult => {
  const civicBonus = state.careerId === 'civic_creator' ? 1.5 : 1;

  if (action === 'donate_merit') {
    const cost = 100;
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เหรียญไม่พอร่วมทำบุญ (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
    }
    const karmaGain = Math.round(16 * civicBonus);
    const nextState: LifeCityState = {
      ...state,
      karmaPoints: state.karmaPoints + karmaGain,
      happiness: clamp(state.happiness + 18, 0, 100),
      stress: clamp(state.stress - 16, 0, 100),
      creditScore: clamp(state.creditScore + 5, 300, 850),
      dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
      visitedLocationsToday: markVisited(state, 'temple'),
      cityLog: appendLog(state, 'temple', 'success', `ทำบุญถวายสังฆทานที่วัด (+${karmaGain} บุญบารมี, ความสุข +18)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `อนุโมทนาบุญ! ได้รับแต้มบุญ +${karmaGain} และใจสงบขึ้นมาก`,
      state: nextState,
      coinDelta: -cost,
      xpGain: 12,
    };
  }

  if (action === 'meditate_free') {
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy + 18, 0, getMaxEnergyForState(state)),
      happiness: clamp(state.happiness + 14, 0, 100),
      stress: clamp(state.stress - 28, 0, 100),
      karmaPoints: state.karmaPoints + 4,
      dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
      visitedLocationsToday: markVisited(state, 'temple'),
      cityLog: appendLog(state, 'temple', 'info', 'นั่งสมาธิฟังธรรมที่วัด ลดความเครียดและฟื้นพลังงานฟรี'),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: 'นั่งสมาธิจิตใจผ่องใส พลังงาน +18 และความเครียด -28!',
      state: nextState,
      coinDelta: 0,
    };
  }

  if (state.energy < 15) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอช่วยงานจิตอาสา (ต้องการ 15 พลังงาน)', state, coinDelta: 0 };
  }
  const karmaGain = Math.round(14 * civicBonus);
  const nextWanted = Math.max(0, state.wantedLevel - 1);
  const nextRecord = state.criminalRecord > 0 ? state.criminalRecord - 1 : 0;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 15, 0, getMaxEnergyForState(state)),
    karmaPoints: state.karmaPoints + karmaGain,
    happiness: clamp(state.happiness + 12, 0, 100),
    stress: clamp(state.stress - 12, 0, 100),
    wantedLevel: nextWanted,
    criminalRecord: nextRecord,
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    visitedLocationsToday: markVisited(state, 'temple'),
    cityLog: appendLog(
      state,
      'temple',
      'success',
      `บำเพ็ญประโยชน์จิตอาสาลานวัด (+${karmaGain} แต้มบุญ และช่วยล้างประวัติความผิดพลาด)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `จิตอาสาพัฒนาวัดสำเร็จ! แต้มบุญ +${karmaGain} และช่วยลดมลทินประวัติ`,
    state: nextState,
    coinDelta: 0,
    xpGain: 15,
  };
};

export const interactWithCitizen = (
  state: LifeCityState,
  citizenId: string,
  action: 'chat' | 'hangout'
): CityActionResult => {
  const citizen = state.citizens.find((c) => c.id === citizenId);
  if (!citizen) return { ok: false, messageTh: '', errorTh: 'ไม่พบพลเมืองที่เลือก', state, coinDelta: 0 };

  if (action === 'hangout' && state.energy < 10) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอออกไปสังสรรค์กับเพื่อน', state, coinDelta: 0 };
  }

  const friendGain = action === 'hangout' ? 12 : 4;
  const happyGain = action === 'hangout' ? 12 : 5;
  const stressCut = action === 'hangout' ? 14 : 5;
  const energyDelta = action === 'hangout' ? -10 : 0;

  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy + energyDelta, 0, getMaxEnergyForState(state)),
    happiness: clamp(state.happiness + happyGain, 0, 100),
    stress: clamp(state.stress - stressCut, 0, 100),
    dailyStats: { ...state.dailyStats, socializedToday: state.dailyStats.socializedToday + 1 },
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            friendship: clamp(c.friendship + friendGain, 0, 100),
            dialogueTh:
              action === 'hangout'
                ? 'ดีใจมากเลยที่ได้นั่งคุยแลกเปลี่ยนไอเดียกับเธอวันนี้!'
                : 'วันนี้สู้ๆ นะ ถ้ามีอะไรแวะมาคุยกันได้ตลอดเลย',
          }
        : c
    ),
    cityLog: appendLog(state, citizen.location, 'info', `พูดคุยสังสรรค์กับ ${citizen.nameTh} (มิตรภาพ +${friendGain})`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `คุยกับ ${citizen.nameTh} อย่างเป็นกันเอง (มิตรภาพ +${friendGain})`,
    state: nextState,
    coinDelta: 0,
    xpGain: action === 'hangout' ? 10 : 4,
  };
};

export const visitCityGardenAction = (
  state: LifeCityState,
  citizenId: string,
  action: 'water_help' | 'gift_snack'
): CityActionResult => {
  const citizen = state.citizens.find((c) => c.id === citizenId);
  if (!citizen) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบพลเมืองในชุมชน', state, coinDelta: 0 };
  }

  if (action === 'water_help') {
    if (citizen.helpedToday) {
      return { ok: false, messageTh: '', errorTh: `วันนี้คุณช่วยสวนของ ${citizen.nameTh} ไปแล้ว`, state, coinDelta: 0 };
    }
    const rewardCoins = state.careerId === 'smart_farmer' ? 65 : 45;
    const friendshipGain = state.careerId === 'civic_creator' ? 15 : 10;
    const nextState: LifeCityState = {
      ...state,
      karmaPoints: state.karmaPoints + 6,
      happiness: clamp(state.happiness + 6, 0, 100),
      dailyStats: { ...state.dailyStats, socializedToday: state.dailyStats.socializedToday + 1 },
      visitedLocationsToday: markVisited(state, 'gardens'),
      citizens: state.citizens.map((c) =>
        c.id === citizenId
          ? {
              ...c,
              helpedToday: true,
              friendship: clamp(c.friendship + friendshipGain, 0, 100),
              dialogueTh: 'ขอบใจมากนะที่มาช่วยรดน้ำสวนให้ วันนี้ผักงามมากเลย!',
            }
          : c
      ),
      cityLog: appendLog(
        state,
        'gardens',
        'success',
        `ไปเยี่ยมสวน ${citizen.nameTh} ช่วยดูแลแปลงปลูก รับน้ำใจ +${rewardCoins} เหรียญ`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ช่วยสวน ${citizen.nameTh} สำเร็จ! รับ +${rewardCoins} เหรียญ และมิตรภาพ +${friendshipGain}`,
      state: nextState,
      coinDelta: rewardCoins,
      xpGain: 12,
    };
  }

  const giftId: CityInventoryItemId | null =
    (state.bag.flower_bouquet || 0) > 0
      ? 'flower_bouquet'
      : (state.bag.herbal_coffee || 0) > 0
        ? 'herbal_coffee'
        : null;
  if (!giftId) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'ไม่มีช่อดอกไม้หรือกาแฟในกระเป๋า (แวะซื้อได้ที่ร้านค้า & คาเฟ่)',
      state,
      coinDelta: 0,
    };
  }
  const giftName = CITY_SHOP_ITEMS.find((i) => i.id === giftId)?.nameTh || 'ของขวัญ';
  const friendshipGain = 18;
  const nextState: LifeCityState = {
    ...state,
    bag: {
      ...state.bag,
      [giftId]: (state.bag[giftId] || 1) - 1,
    },
    karmaPoints: state.karmaPoints + 8,
    happiness: clamp(state.happiness + 10, 0, 100),
    dailyStats: { ...state.dailyStats, socializedToday: state.dailyStats.socializedToday + 1 },
    visitedLocationsToday: markVisited(state, 'gardens'),
    citizens: state.citizens.map((c) =>
      c.id === citizenId
        ? {
            ...c,
            friendship: clamp(c.friendship + friendshipGain, 0, 100),
            dialogueTh: `ว้าว! ขอบคุณสำหรับ${giftName}มากนะ ประทับใจสุดๆ เลย`,
          }
        : c
    ),
    cityLog: appendLog(state, 'gardens', 'success', `มอบ${giftName}ให้ ${citizen.nameTh} (มิตรภาพ +${friendshipGain})`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `มอบ${giftName}ให้ ${citizen.nameTh} แล้ว! มิตรภาพ +${friendshipGain}`,
    state: nextState,
    coinDelta: 0,
    xpGain: 10,
  };
};

export const getCityDailyQuestProgress = (
  state: LifeCityState,
  questId: CityDailyQuestDef['id']
): number => {
  const v = state.visitedLocationsToday || {};
  switch (questId) {
    case 'visit_library':
      return v.library ? 1 : 0;
    case 'checkin_hospital':
      return v.hospital ? 1 : 0;
    case 'job_board_work':
      return state.dailyStats.workedToday > 0 || v.job_board ? 1 : 0;
    case 'civic_bank_police':
      return v.bank || v.police || v.temple || state.dailyStats.goodDeedsToday > 0 ? 1 : 0;
    case 'market_gardens':
      return v.market || v.gardens || state.dailyStats.tradedToday > 0 || state.dailyStats.socializedToday > 0 ? 1 : 0;
    case 'calm_ghosts':
      return Math.min(2, state.dailyStats.ghostsCalmedToday || 0);
  }
};

export const calmTownTrafficGhost = (
  state: LifeCityState,
  ghostId: 'shuttle_ghost' | 'patrol_ghost'
): CityActionResult => {
  if ((state.calmedGhostIdsToday || []).includes(ghostId)) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'ช่วยผีตนนี้กลับบ้านแล้ววันนี้',
      state,
      coinDelta: 0,
    };
  }
  const calmedGhostIdsToday = [...(state.calmedGhostIdsToday || []), ghostId];
  const ghostsCalmedToday = calmedGhostIdsToday.length;
  const nextState: LifeCityState = {
    ...state,
    calmedGhostIdsToday,
    dailyStats: { ...state.dailyStats, ghostsCalmedToday },
    cityLog: appendLog(
      state,
      'community',
      'success',
      `ช่วยผีหลงทางกลับบ้านแล้ว (${ghostsCalmedToday}/2)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ช่วยผีหลงทางกลับบ้านแล้ว (${ghostsCalmedToday}/2)`,
    state: nextState,
    coinDelta: 0,
  };
};

export const claimCityQuestReward = (
  state: LifeCityState,
  questId: CityDailyQuestDef['id']
): CityActionResult => {
  const def = CITY_DAILY_QUESTS.find((q) => q.id === questId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบภารกิจที่เลือก', state, coinDelta: 0 };
  if (state.claimedDailyQuests.includes(questId)) {
    return { ok: false, messageTh: '', errorTh: 'รับรางวัลภารกิจนี้วันนี้แล้ว', state, coinDelta: 0 };
  }
  const progress = getCityDailyQuestProgress(state, questId);

  if (progress < def.target) {
    return { ok: false, messageTh: '', errorTh: 'ยังทำภารกิจนี้ไม่ครบเงื่อนไข', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    claimedDailyQuests: [...state.claimedDailyQuests, questId],
    cityLog: appendLog(state, 'overview', 'success', `รับรางวัลภารกิจ "${def.titleTh}" +${def.rewardCoins} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `รับรางวัลภารกิจ +${def.rewardCoins} เหรียญ · +${def.rewardXp} XP${def.rewardGems > 0 ? ` · +${def.rewardGems} เพชร` : ''}!`,
    state: nextState,
    coinDelta: def.rewardCoins,
    xpGain: def.rewardXp,
    gemGain: def.rewardGems,
  };
};

export const resolveCityEventChoice = (
  state: LifeCityState,
  optionId: string,
  currentCoins: number
): CityActionResult => {
  const evt = state.activeEvent;
  if (!evt) return { ok: false, messageTh: '', errorTh: 'ไม่มีเหตุการณ์ที่ต้องตัดสินใจในขณะนี้', state, coinDelta: 0 };
  const opt = evt.options.find((o) => o.id === optionId);
  if (!opt) return { ok: false, messageTh: '', errorTh: 'ไม่พบตัวเลือกนี้', state, coinDelta: 0 };

  if (opt.coinDelta < 0 && currentCoins < Math.abs(opt.coinDelta)) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เงินสดไม่พอสำหรับตัวเลือกนี้ (ต้องการ ${Math.abs(opt.coinDelta)} เหรียญ)`,
      state,
      coinDelta: 0,
    };
  }

  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy + (opt.energyDelta || 0), 0, getMaxEnergyForState(state)),
    happiness: clamp(state.happiness + (opt.happinessDelta || 0), 0, 100),
    stress: clamp(state.stress + (opt.stressDelta || 0), 0, 100),
    health: clamp(state.health + (opt.healthDelta || 0), 10, 100),
    karmaPoints: Math.max(0, state.karmaPoints + (opt.karmaDelta || 0)),
    creditScore: clamp(state.creditScore + (opt.creditDelta || 0), 300, 850),
    activeEvent: null,
    cityLog: appendLog(state, 'overview', 'info', `ตัดสินใจ "${evt.titleTh}": ${opt.labelTh}`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `เลือก "${opt.labelTh}" เรียบร้อย!`,
    state: nextState,
    coinDelta: opt.coinDelta,
    xpGain: 12,
  };
};

const LANDMARK_SYSTEM_EVENT_HINTS: Partial<Record<string, string[]>> = {
  temple: ['temple_fair'],
  bank: ['ponzi_scam_check', 'tech_boom'],
  hospital: ['health_campaign', 'monsoon_rain'],
  school: ['career_upskill_workshop'],
  job_board: ['career_upskill_workshop', 'tech_boom'],
  company: ['tech_boom', 'inflation_food_spike'],
  market: ['inflation_food_spike', 'temple_fair'],
  shops: ['inflation_food_spike', 'emergency_repair_bill'],
  lifestyle: ['emergency_repair_bill', 'monsoon_rain'],
};

export const triggerSystemChoiceEvent = (
  state: LifeCityState,
  contextLandmarkId?: string | null,
  rng: () => number = Math.random
): LifeCityState => {
  const hintedIds = contextLandmarkId ? LANDMARK_SYSTEM_EVENT_HINTS[contextLandmarkId] : undefined;
  const pool =
    hintedIds && hintedIds.length > 0
      ? CITY_LIFE_EVENTS.filter((e) => hintedIds.includes(e.id))
      : CITY_LIFE_EVENTS;
  const candidates = pool.filter((e) => e.id !== state.activeEvent?.id);
  const finalPool = candidates.length > 0 ? candidates : CITY_LIFE_EVENTS;
  const picked = finalPool[Math.floor(rng() * finalPool.length) % finalPool.length];
  return {
    ...state,
    activeEvent: picked,
    updatedAt: new Date().toISOString(),
  };
};

export const dismissSystemChoiceEvent = (state: LifeCityState): LifeCityState => {
  if (!state.activeEvent) return state;
  return {
    ...state,
    activeEvent: null,
    updatedAt: new Date().toISOString(),
  };
};

export const resolveTreasureChestQuiz = (
  state: LifeCityState,
  input: {
    chestId: string;
    chestTitleTh: string;
    strandNameTh: string;
    isCorrect: boolean;
    rewardCoins?: number;
    rewardXp?: number;
  }
): CityActionResult => {
  const alreadyOpened = (state.openedChestIds || []).includes(input.chestId);
  if (alreadyOpened) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'กรุสมบัตินี้ถูกเปิดแล้วในวันนี้ รอขึ้นวันใหม่เพื่อล่าสมบัติอีกครั้ง',
      state,
      coinDelta: 0,
    };
  }
  const winCoins = input.isCorrect ? Math.max(20, Math.round(input.rewardCoins ?? 65)) : 0;
  const xpGain = input.isCorrect ? Math.max(15, Math.round(input.rewardXp ?? 35)) : 8;
  const gemGain = input.isCorrect ? 1 : 0;
  const logText = input.isCorrect
    ? `ไขปริศนา${input.chestTitleTh} (สาระ${input.strandNameTh}) ถูกต้อง! +${winCoins}🪙 +${xpGain} XP +1💎`
    : `เปิด${input.chestTitleTh} (สาระ${input.strandNameTh}) — ได้ทบทวนความรู้ +${xpGain} XP`;

  const nextState: LifeCityState = {
    ...state,
    openedChestIds: [...(state.openedChestIds || []), input.chestId],
    treasureQuizzesWon: (state.treasureQuizzesWon || 0) + (input.isCorrect ? 1 : 0),
    karmaPoints: state.karmaPoints + (input.isCorrect ? 6 : 1),
    happiness: clamp(state.happiness + (input.isCorrect ? 4 : 1), 0, 100),
    dailyStats: {
      ...state.dailyStats,
      goodDeedsToday: state.dailyStats.goodDeedsToday + (input.isCorrect ? 1 : 0),
    },
    cityLog: appendLog(state, 'library', input.isCorrect ? 'success' : 'info', logText),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: logText,
    state: nextState,
    coinDelta: winCoins,
    xpGain,
    gemGain,
  };
};

export const collectVolunteerTrash = (
  state: LifeCityState,
  input: {
    litterId: string;
    labelTh: string;
    volunteerPts?: number;
    rewardCoins?: number;
    rewardXp?: number;
  }
): CityActionResult => {
  const alreadyCollected = (state.collectedLitterIds || []).includes(input.litterId);
  if (alreadyCollected) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'ขยะจุดนี้ถูกเก็บทำความสะอาดแล้ววันนี้',
      state,
      coinDelta: 0,
    };
  }
  const vPts = Math.max(5, Math.round(input.volunteerPts ?? 10));
  const rewardCoins = Math.max(5, Math.round(input.rewardCoins ?? 15));
  const rewardXp = Math.max(5, Math.round(input.rewardXp ?? 15));
  const msg = `จิตอาสาเก็บ "${input.labelTh}" (+${vPts} คะแนนจิตอาสา · +${rewardCoins}🪙 · +${rewardXp} XP)`;

  const nextState: LifeCityState = {
    ...state,
    collectedLitterIds: [...(state.collectedLitterIds || []), input.litterId],
    volunteerCleanupCount: (state.volunteerCleanupCount || 0) + 1,
    volunteerPoints: (state.volunteerPoints || 0) + vPts,
    karmaPoints: state.karmaPoints + vPts,
    happiness: clamp(state.happiness + 2, 0, 100),
    stress: clamp(state.stress - 2, 0, 100),
    dailyStats: {
      ...state.dailyStats,
      goodDeedsToday: state.dailyStats.goodDeedsToday + 1,
    },
    cityLog: appendLog(state, 'community', 'success', msg),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: msg,
    state: nextState,
    coinDelta: rewardCoins,
    xpGain: rewardXp,
  };
};

export const advanceCityDay = (
  state: LifeCityState,
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  const nextDay = state.day + 1;
  const nextSeason = getCitySeasonForDay(nextDay);
  const prevMultipliers = { ...state.marketMultipliers };
  const nextMultipliers: Record<string, number> = {};
  const nextHistory: Record<string, number[]> = { ...state.priceHistory };

  CITY_MARKET_COMMODITIES.forEach((c) => {
    const oldVal = prevMultipliers[c.id] ?? 1;
    const step = (rng() - 0.48) * 0.36;
    const nextMult = Number(clamp(oldVal + step, 0.72, 1.48).toFixed(2));
    nextMultipliers[c.id] = nextMult;
    const nextPrice = Math.max(20, Math.round(c.basePrice * nextMult));
    const prevSeries = nextHistory[c.id] || [c.basePrice];
    nextHistory[c.id] = [...prevSeries, nextPrice].slice(-6);
  });

  const interestRate = state.careerId === 'banker_finance' ? 0.035 : 0.02;
  const bankInterest = Math.floor(state.bankSavings * interestRate);
  const nextSavings = state.bankSavings + bankInterest;

  const activeSectorId: CompanySectorId | null =
    state.company.founded && state.jailDaysRemaining === 0 ? state.company.sectorId || 'tech_ai' : null;

  let companyProfit = 0;
  if (state.company.founded && state.jailDaysRemaining === 0) {
    const ceoMult = state.careerId === 'business_ceo' ? 1.25 : state.careerId === 'software_dev' ? 1.15 : 1;
    const sectorProfitMult =
      activeSectorId === 'tech_ai' ? 1.12 : activeSectorId === 'retail_ecom' ? 1.1 : 1;
    companyProfit = Math.round(state.company.dailyBaseProfit * ceoMult * sectorProfitMult);
  }

  const baseRealEstateRent = state.jailDaysRemaining === 0 ? getDailyRealEstateIncome(state) : 0;
  // Exclude starter default cottage unless player placed/upgraded items to preserve clean living-bill math
  const baseCustomTaxIncome = state.jailDaysRemaining === 0
    ? (state.townLayout?.placedItems || []).reduce((sum, item) => {
        if (item.id === 'starter-cottage-1' && item.level === 1) return sum;
        const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === item.blueprintId);
        if (!bp) return sum;
        const lvMult = 1 + (Math.max(1, item.level) - 1) * 0.55;
        return sum + Math.round(bp.dailyTaxIncome * lvMult);
      }, 0)
    : 0;
  const sectorAssetMult = activeSectorId === 'real_estate' ? 1.2 : 1;
  const realEstateRent = Math.round(baseRealEstateRent * sectorAssetMult);
  const customTaxIncome = Math.round(baseCustomTaxIncome * sectorAssetMult);
  // Auto-draw pending numbered lottery tickets if player bought any before advancing day
  const pendingTickets = state.lotteryTickets || [];
  let lotteryPrizeCoins = 0;
  let nextLotteryDraw = state.lastLotteryDraw ?? null;
  let lotterySummaryPart = '';
  if (pendingTickets.length > 0) {
    const winNum = String(Math.floor(rng() * 100)).padStart(2, '0');
    pendingTickets.forEach((t) => {
      const exactBonus = t.tier === 'vip' ? 3800 : 1200;
      const revBonus = t.tier === 'vip' ? 520 : 180;
      const tailBonus = t.tier === 'vip' ? 180 : 70;
      if (t.numberStr === winNum) {
        lotteryPrizeCoins += exactBonus;
      } else if (t.numberStr[0] === winNum[1] && t.numberStr[1] === winNum[0]) {
        lotteryPrizeCoins += revBonus;
      } else if (t.numberStr[1] === winNum[1]) {
        lotteryPrizeCoins += tailBonus;
      }
    });
    nextLotteryDraw = {
      day: nextDay,
      winning2Digit: winNum,
      ticketCount: pendingTickets.length,
      totalPrize: lotteryPrizeCoins,
    };
    lotterySummaryPart =
      lotteryPrizeCoins > 0
        ? `ผลลอตเตอรี่งวดนี้เลข "${winNum}" ถูกรางวัล +${lotteryPrizeCoins.toLocaleString()} เหรียญ!`
        : `ผลลอตเตอรี่งวดนี้เลข "${winNum}" (ยังไม่ถูกรางวัล)`;
  }

  const livingBill = getDailyLivingBill(state);
  const mayorTaxBonus = state.jailDaysRemaining === 0 && state.mayorPolicy === 'tax_relief' ? 28 : 0;
  const rawCoinDelta = companyProfit + realEstateRent + customTaxIncome + mayorTaxBonus + lotteryPrizeCoins - livingBill;
  const billShortfall = currentCoins + rawCoinDelta < 0;
  const finalCoinDelta = billShortfall ? -currentCoins : rawCoinDelta;
  const nextUnpaidDays = billShortfall ? (state.unpaidBillDays || 0) + 1 : 0;
  const unpaidBillStress = billShortfall ? 14 : 0;

  let nextCredit = state.creditScore;
  if (billShortfall) {
    nextCredit = clamp(nextCredit - 20, 300, 850);
  } else if (activeSectorId === 'retail_ecom') {
    nextCredit = clamp(nextCredit + 4, 300, 850);
  }
  let nextWanted = state.wantedLevel;
  const loanMessages: string[] = [];
  const nextLoans = state.loans.map((loan) => {
    if (loan.daysLeft > 1) {
      return { ...loan, daysLeft: loan.daysLeft - 1 };
    }
    const nextOverdue = loan.overdueDays + 1;
    const penaltyInterest = Math.round(loan.remainingDue * 0.05);
    nextCredit = clamp(nextCredit - 18, 300, 850);
    if (nextOverdue >= 3) {
      nextWanted = clamp(nextWanted + 1, 0, 5);
      loanMessages.push(`ค้างชำระ "${loan.titleTh}" เกินกำหนด 3 วัน! ตำรวจออกหมายจับ`);
    } else {
      loanMessages.push(`สินเชื่อ "${loan.titleTh}" เกินกำหนดชำระ (+ดอกเบี้ยปรับ ${penaltyInterest})`);
    }
    return {
      ...loan,
      daysLeft: 0,
      overdueDays: nextOverdue,
      remainingDue: loan.remainingDue + penaltyInterest,
    };
  });

  let nextHealth = state.health;
  let nextIllness = state.illness;
  const illnessInfo = ILLNESS_META[nextIllness];
  if (nextIllness !== 'none') {
    nextHealth = clamp(nextHealth - illnessInfo.dailyHpLoss, 10, 100);
  } else if (state.energy < 25 || state.stress > 80 || rng() < 0.14) {
    const pool: IllnessId[] = ['common_cold', 'food_poisoning', 'sprain', 'exhaustion'];
    nextIllness = pool[Math.floor(rng() * pool.length) % pool.length];
  }

  const nextJail = Math.max(0, state.jailDaysRemaining - 1);
  const activePawns = state.pawnedItems || [];
  const keptPawns = activePawns.filter((p) => p.dueDay >= nextDay);
  const expiredPawns = activePawns.filter((p) => p.dueDay < nextDay);
  const pawnMsg =
    expiredPawns.length > 0
      ? `โรงรับจำนำยึดทรัพย์หลุดจำนำ ${expiredPawns.length} รายการ (${expiredPawns.map((p) => p.labelTh).join(', ')})`
      : '';
  const home = HOME_TIERS.find((h) => h.id === state.homeId) || HOME_TIERS[0];
  const furnitureStressReduce = (state.ownedFurniture || []).reduce((sum, fId) => {
    const f = CITY_FURNITURE.find((item) => item.id === fId);
    return sum + (f?.dailyStressReduce || 0);
  }, 0);

  const nextCitizens: CityCitizen[] = state.citizens.map((c, idx) => {
    const locIdx = Math.floor((rng() * CITIZEN_LOCATIONS.length + idx + nextDay) % CITIZEN_LOCATIONS.length);
    const nextLoc = CITIZEN_LOCATIONS[locIdx];
    const quotes = CITIZEN_DIALOGUES[nextLoc];
    return {
      ...c,
      location: nextLoc,
      helpedToday: false,
      dialogueTh: quotes[nextDay % quotes.length],
    };
  });

  // Trigger a random interactive Life Event on ~75% of days when not in jail
  const spawnedEvent =
    nextJail === 0 && rng() < 0.75
      ? CITY_LIFE_EVENTS[Math.floor(rng() * CITY_LIFE_EVENTS.length) % CITY_LIFE_EVENTS.length]
      : null;

  // Trigger diverse Scammer, Multi-Step Scam, or Thief encounters on day advance (safe at rng=0.2 & rng=0.99 for deterministic tests)
  const threatRoll = rng();
  const hasExistingThreat = Boolean(state.activeScam || state.activeThief || state.activeMultiStepScam);
  let nextActiveScam: ActiveScamEncounter | null = state.activeScam ?? null;
  let nextActiveThief: ActiveThiefEncounter | null = state.activeThief ?? null;
  let nextMultiStepScam: ActiveMultiStepScam | null = state.activeMultiStepScam ?? null;

  if (nextJail === 0 && !hasExistingThreat) {
    if (threatRoll >= 0.34 && threatRoll < 0.42) {
      const saga = MULTI_STEP_SCAMS[Math.floor((rng() * 100 + nextDay) % MULTI_STEP_SCAMS.length)];
      nextMultiStepScam = {
        sagaId: saga.id,
        step: 1,
        investedTotal: 0,
        baitReturnedTotal: 0,
        startedDay: nextDay,
        lastActionDay: nextDay,
      };
    } else if (threatRoll >= 0.42 && threatRoll < 0.68) {
      const scheme = SCAM_SCHEMES[Math.floor((rng() * 100 + nextDay) % SCAM_SCHEMES.length)];
      nextActiveScam = {
        schemeId: scheme.id,
        day: nextDay,
        triggeredFromTh: 'ระบบเฝ้าระวังเมืองจำลอง',
      };
    } else if (threatRoll >= 0.68 && threatRoll < 0.88) {
      const thief = THIEF_TYPES[Math.floor((rng() * 100 + nextDay) % THIEF_TYPES.length)];
      const cashExposure = Math.max(40, Math.min(thief.stealBaseCoins, Math.round(currentCoins * 0.25)));
      nextActiveThief = {
        thiefId: thief.id,
        day: nextDay,
        targetAmount: cashExposure,
      };
    }
  }

  const summaryParts: string[] = [`ขึ้นวันที่ ${nextDay} (${nextSeason.nameTh})`];
  if (bankInterest > 0) summaryParts.push(`ดอกเบี้ยธนาคาร +${bankInterest}`);
  if (companyProfit > 0) summaryParts.push(`กำไรบริษัท +${companyProfit}`);
  if (realEstateRent > 0) summaryParts.push(`ค่าเช่าอสังหาฯ +${realEstateRent}`);
  if (customTaxIncome > 0) summaryParts.push(`รายได้ย่านเมือง +${customTaxIncome}`);
  if (lotterySummaryPart) summaryParts.push(lotterySummaryPart);
  summaryParts.push(`ค่าครองชีพ -${livingBill}`);
  if (billShortfall) summaryParts.push(`⚠️ เงินไม่พอจ่ายบิล! เครดิตลด -20`);
  if (nextIllness !== state.illness && nextIllness !== 'none') {
    summaryParts.push(`เริ่มมีอาการ "${ILLNESS_META[nextIllness].nameTh}"`);
  }
  if (state.jailDaysRemaining > 0 && nextJail === 0) {
    summaryParts.push('พ้นโทษคุมขังแล้ว!');
  }
  if (loanMessages.length > 0) summaryParts.push(loanMessages[0]);
  if (pawnMsg) summaryParts.push(pawnMsg);

  let nextLog = appendLog(
    state,
    'overview',
    billShortfall || loanMessages.length > 0 || nextIllness !== state.illness ? 'warning' : 'success',
    summaryParts.join(' · ')
  );
  nextLog = nextLog.map((e, i) => (i === 0 ? { ...e, day: nextDay } : e));

  const weatherPool: CityWeatherId[] = ['clear', 'breeze', 'rain', 'golden_hour'];
  const nextWeather = weatherPool[Math.floor((rng() * 100 + nextDay) % weatherPool.length)];
  const roommateHappyBonus = state.roommateId ? 4 : 0;

  const sectorHappyBonus = activeSectorId === 'food_cafe' ? 4 : 0;
  const sectorStressReduce = activeSectorId === 'food_cafe' ? 6 : 0;
  const sectorXpBonus = activeSectorId === 'tech_ai' ? 12 : 0;

  const nextState: LifeCityState = {
    ...state,
    day: nextDay,
    timeOfDay: 'morning',
    weather: nextWeather,
    season: nextSeason.id,
    energy: getMaxEnergyForState(state),
    health: nextHealth,
    happiness: clamp(
      state.happiness + home.dailyHappinessBonus + roommateHappyBonus + sectorHappyBonus - (billShortfall ? 8 : 0),
      0,
      100
    ),
    stress: clamp(
      state.stress + unpaidBillStress - (18 + home.dailyStressReduce + furnitureStressReduce + sectorStressReduce),
      0,
      100
    ),
    illness: nextIllness,
    unpaidBillDays: nextUnpaidDays,
    consecutiveWorkShiftsToday: 0,
    petInteractedToday: false,
    miniGamesWonToday: 0,
    bankSavings: nextSavings,
    creditScore: nextCredit,
    loans: nextLoans,
    wantedLevel: nextWanted,
    jailDaysRemaining: nextJail,
    denHeat: Math.max(0, (state.denHeat || 0) - 25),
    suspicionLevel: Math.max(0, (state.suspicionLevel || 0) - 15),
    pawnedItems: keptPawns,
    lotteryTickets: pendingTickets.length > 0 ? [] : state.lotteryTickets || [],
    lastLotteryDraw: nextLotteryDraw,
    activeScam: nextActiveScam,
    activeThief: nextActiveThief,
    activeMultiStepScam: nextMultiStepScam,
    marketPrevMultipliers: prevMultipliers,
    marketMultipliers: nextMultipliers,
    priceHistory: nextHistory,
    citizens: nextCitizens,
    dailyStats: {
      workedToday: 0,
      tradedToday: 0,
      socializedToday: 0,
      goodDeedsToday: 0,
      ghostsCalmedToday: 0,
    },
    calmedGhostIdsToday: [],
    visitedLocationsToday: {},
    claimedDailyQuests: [],
    openedChestIds: [],
    collectedLitterIds: [],
    activeEvent: spawnedEvent,
    cityLog: nextLog,
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: summaryParts.join(' · '),
    state: nextState,
    coinDelta: finalCoinDelta,
    xpGain: 10 + sectorXpBonus,
  };
};

export const getCityBreakingNews = (state: LifeCityState): string => {
  const season = getCitySeasonForDay(state.day);
  let topCommodity = CITY_MARKET_COMMODITIES[0];
  let bestDiff = -Infinity;
  CITY_MARKET_COMMODITIES.forEach((c) => {
    const cur = state.marketMultipliers[c.id] ?? 1;
    const prev = state.marketPrevMultipliers[c.id] ?? 1;
    const diff = cur - prev;
    if (diff > bestDiff) {
      bestDiff = diff;
      topCommodity = c;
    }
  });
  const topPrice = getCommodityCurrentPrice(state, topCommodity.id);
  const diffSign = bestDiff >= 0 ? 'พุ่งขึ้น' : 'ทรงตัว';
  return `${season.nameTh}: ${season.effectTh} · ข่าวตลาด: ${topCommodity.nameTh} ${diffSign} (${topPrice} เหรียญ)`;
};

export const buyRealEstateProperty = (
  state: LifeCityState,
  propertyId: CityRealEstateId,
  currentCoins: number
): CityActionResult => {
  const def = CITY_REAL_ESTATE.find((p) => p.id === propertyId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบอสังหาริมทรัพย์นี้', state, coinDelta: 0 };
  if ((state.ownedProperties || []).includes(propertyId)) {
    return { ok: false, messageTh: '', errorTh: 'คุณเป็นเจ้าของอสังหาฯ นี้แล้ว', state, coinDelta: 0 };
  }
  if (currentCoins < def.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `ต้องใช้ ${def.priceCoins.toLocaleString()} เหรียญ`, state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    ownedProperties: [...(state.ownedProperties || []), propertyId],
    happiness: clamp(state.happiness + 8, 0, 100),
    visitedLocationsToday: markVisited(state, 'lifestyle'),
    cityLog: appendLog(state, 'lifestyle', 'success', `ซื้ออสังหาฯ "${def.nameTh}" (รับค่าเช่า +${def.dailyRentIncome}/วัน)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ซื้อ "${def.nameTh}" สำเร็จ! รับค่าเช่าอัตโนมัติ +${def.dailyRentIncome} เหรียญ/วัน`,
    state: nextState,
    coinDelta: -def.priceCoins,
    xpGain: 35,
  };
};

export const buyCityFurniture = (
  state: LifeCityState,
  furnitureId: CityFurnitureId,
  currentCoins: number
): CityActionResult => {
  const def = CITY_FURNITURE.find((f) => f.id === furnitureId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบเฟอร์นิเจอร์ที่เลือก', state, coinDelta: 0 };
  if ((state.ownedFurniture || []).includes(furnitureId)) {
    return { ok: false, messageTh: '', errorTh: 'ตกแต่งรายการนี้ในบ้านแล้ว', state, coinDelta: 0 };
  }
  if (currentCoins < def.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `ต้องใช้ ${def.priceCoins.toLocaleString()} เหรียญ`, state, coinDelta: 0 };
  }
  const nextBase: LifeCityState = {
    ...state,
    ownedFurniture: [...(state.ownedFurniture || []), furnitureId],
    happiness: clamp(state.happiness + 6, 0, 100),
    stress: clamp(state.stress - def.dailyStressReduce, 0, 100),
    visitedLocationsToday: markVisited(state, 'lifestyle'),
    cityLog: appendLog(state, 'lifestyle', 'success', `ตกแต่งบ้านด้วย "${def.nameTh}" (+${def.maxEnergyBonus} Max Energy)`),
    updatedAt: new Date().toISOString(),
  };
  const nextState: LifeCityState = {
    ...nextBase,
    energy: clamp(state.energy + def.maxEnergyBonus, 0, getMaxEnergyForState(nextBase)),
  };
  return {
    ok: true,
    messageTh: `ตกแต่ง "${def.nameTh}" สำเร็จ! Max Energy +${def.maxEnergyBonus}`,
    state: nextState,
    coinDelta: -def.priceCoins,
    xpGain: 22,
  };
};

export const adoptCityPet = (
  state: LifeCityState,
  petId: Exclude<CityPetId, 'none'>,
  currentCoins: number
): CityActionResult => {
  const def = CITY_PETS.find((p) => p.id === petId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบสัตว์เลี้ยงที่เลือก', state, coinDelta: 0 };
  if (state.petId === petId) {
    return { ok: false, messageTh: '', errorTh: `คุณกำลังดูแล "${def.nameTh}" อยู่แล้ว`, state, coinDelta: 0 };
  }
  if (currentCoins < def.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `ต้องใช้ ${def.priceCoins.toLocaleString()} เหรียญ`, state, coinDelta: 0 };
  }
  const nextBase: LifeCityState = {
    ...state,
    petId,
    happiness: clamp(state.happiness + 12, 0, 100),
    visitedLocationsToday: markVisited(state, 'lifestyle'),
    cityLog: appendLog(state, 'lifestyle', 'success', `รับเลี้ยงคู่หู "${def.nameTh}" สำเร็จ!`),
    updatedAt: new Date().toISOString(),
  };
  const nextState: LifeCityState = {
    ...nextBase,
    energy: clamp(state.energy + def.maxEnergyBonus, 0, getMaxEnergyForState(nextBase)),
  };
  return {
    ok: true,
    messageTh: `รับเลี้ยง "${def.nameTh}" แล้ว! Max Energy +${def.maxEnergyBonus}`,
    state: nextState,
    coinDelta: -def.priceCoins,
    xpGain: 28,
  };
};

export const interactWithCityPet = (state: LifeCityState): CityActionResult => {
  if (state.petId === 'none') {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่ได้รับเลี้ยงสัตว์เลี้ยงคู่ใจ', state, coinDelta: 0 };
  }
  if (state.petInteractedToday) {
    return { ok: false, messageTh: '', errorTh: 'เล่นและให้อาหารสัตว์เลี้ยงวันนี้แล้ว', state, coinDelta: 0 };
  }
  const pet = CITY_PETS.find((p) => p.id === state.petId);
  const bonusCoins = pet?.dailyWorkBonusCoins || 20;
  const nextState: LifeCityState = {
    ...state,
    petInteractedToday: true,
    happiness: clamp(state.happiness + 12, 0, 100),
    stress: clamp(state.stress - 14, 0, 100),
    energy: clamp(state.energy + 10, 0, getMaxEnergyForState(state)),
    visitedLocationsToday: markVisited(state, 'lifestyle'),
    cityLog: appendLog(state, 'lifestyle', 'success', `เล่นกับ ${pet?.nameTh || 'สัตว์เลี้ยง'} +10 พลังงาน & เหรียญนำโชค +${bonusCoins}`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เล่นกับ "${pet?.nameTh}" สำเร็จ! ฟื้น +10 พลังงาน และรับเหรียญนำโชค +${bonusCoins}`,
    state: nextState,
    coinDelta: bonusCoins,
    xpGain: 15,
  };
};

export const getCityAchievementProgress = (
  state: LifeCityState,
  achievementId: string
): number => {
  switch (achievementId) {
    case 'multi_career':
      return (state.appliedCareers || []).length;
    case 'credit_star':
      return state.creditScore;
    case 'property_owner':
      return (state.ownedProperties || []).length;
    case 'pet_companion':
      return state.petId !== 'none' ? 1 : 0;
    case 'clean_citizen':
      return state.karmaPoints;
    default:
      return 0;
  }
};

export const claimCityAchievement = (
  state: LifeCityState,
  achievementId: string
): CityActionResult => {
  const def = CITY_ACHIEVEMENTS.find((a) => a.id === achievementId);
  if (!def) return { ok: false, messageTh: '', errorTh: 'ไม่พบเหรียญตรานี้', state, coinDelta: 0 };
  if ((state.claimedAchievements || []).includes(achievementId)) {
    return { ok: false, messageTh: '', errorTh: 'รับรางวัลเหรียญตรานี้ไปแล้ว', state, coinDelta: 0 };
  }
  const cur = getCityAchievementProgress(state, achievementId);
  if (cur < def.target) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่ผ่านเงื่อนไขเหรียญตรา', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    claimedAchievements: [...(state.claimedAchievements || []), achievementId],
    visitedLocationsToday: markVisited(state, 'community'),
    cityLog: appendLog(state, 'community', 'success', `ปลดล็อกเหรียญตรา "${def.titleTh}" +${def.rewardCoins} เหรียญ · +${def.rewardGems} เพชร`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปลดล็อกเหรียญตรา "${def.titleTh}" รับ +${def.rewardCoins} เหรียญ และ +${def.rewardGems} เพชร!`,
    state: nextState,
    coinDelta: def.rewardCoins,
    xpGain: 30,
    gemGain: def.rewardGems,
  };
};

export const completeJobMiniGame = (
  state: LifeCityState,
  correctCount: number,
  totalRounds: number,
  alignment?: CareerAlignmentOptions
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `กำลังถูกคุมขังเหลือ ${state.jailDaysRemaining} วัน`,
      state,
      coinDelta: 0,
    };
  }
  const career = CAREER_DEF_MAP[state.careerId] || CAREER_DEF_MAP.smart_farmer;
  const energyCost = getWorkEnergyCost(state, Math.max(12, career.energyCost - 4));
  if (state.energy < energyCost) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `พลังงานไม่พอ (ต้องการ ${energyCost} พลังงาน)`,
      state,
      coinDelta: 0,
    };
  }
  const isCareerAligned = Boolean(alignment?.alignedCityCareerIds?.includes(state.careerId));
  const alignMult = isCareerAligned ? 1.2 : 1;
  const safeTotal = Math.max(1, totalRounds);
  const accuracy = clamp(correctCount / safeTotal, 0, 1);
  const season = getCitySeasonForDay(state.day);
  const petBonus =
    state.petId !== 'none' ? CITY_PETS.find((p) => p.id === state.petId)?.dailyWorkBonusCoins || 0 : 0;
  const miniGameMultiplier = Number((1.0 + accuracy * 0.8 + season.workBonusPct / 100).toFixed(2));
  const levelBonus = 1 + (state.careerLevel - 1) * 0.08;
  const rewardCoins = Math.round((career.baseSalary * miniGameMultiplier * levelBonus + petBonus) * alignMult);
  const careerXpGain = Math.round((24 + Math.round(accuracy * 30)) * (isCareerAligned ? 1.25 : 1));
  const nextXp = state.careerXp + careerXpGain;
  const nextLevel = 1 + Math.floor(nextXp / 100);
  const nextDistrict = career.specialtyDistrict === 'overview' ? 'job_board' : career.specialtyDistrict;

  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - energyCost, 0, getMaxEnergyForState(state)),
    stress: clamp(state.stress + Math.max(4, career.stressGain - 4), 0, 100),
    careerXp: nextXp,
    careerLevel: nextLevel,
    alignedShiftCountToday: (state.alignedShiftCountToday || 0) + (isCareerAligned ? 1 : 0),
    miniGamesWonToday: (state.miniGamesWonToday || 0) + (accuracy >= 0.5 ? 1 : 0),
    dailyStats: { ...state.dailyStats, workedToday: state.dailyStats.workedToday + 1 },
    visitedLocationsToday: markVisited(state, nextDistrict, { job_board: true }),
    cityLog: appendLog(
      state,
      nextDistrict,
      'success',
      `เข้ากะมินิเกม (${correctCount}/${safeTotal}) อาชีพ ${career.nameTh} รับโบนัส +${rewardCoins} เหรียญ${isCareerAligned ? ' ✨ตรงสาย AI +20%' : ''}`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `ภารกิจเข้ากะ (${correctCount}/${safeTotal}) สำเร็จ! รับ +${rewardCoins} เหรียญ · +${careerXpGain} Career XP${isCareerAligned ? ' (โบนัสตรงสาย AI +20%)' : ''}`,
    state: nextState,
    coinDelta: rewardCoins,
    xpGain: 22 + Math.round(accuracy * 18) + (isCareerAligned ? 6 : 0),
  };
};

export const listCityP2PListings = (schoolId: string): CityP2PListing[] => {
  return loadCityP2PListingsFromStore<CityP2PListing>(schoolId);
};

export const postCityP2PListing = (params: {
  schoolId: string;
  sellerUserId: string;
  sellerNameTh: string;
  itemTitleTh: string;
  categoryTh: string;
  priceCoins: number;
}): { ok: boolean; errorTh?: string; listings: CityP2PListing[] } => {
  const cleanTitle = params.itemTitleTh.trim();
  const cleanPrice = Math.floor(params.priceCoins);
  if (!cleanTitle) return { ok: false, errorTh: 'กรุณาระบุชื่อสินค้าหรือบริการ', listings: listCityP2PListings(params.schoolId) };
  if (!Number.isFinite(cleanPrice) || cleanPrice < 10 || cleanPrice > 10000) {
    return { ok: false, errorTh: 'ตั้งราคาได้ระหว่าง 10 - 10,000 เหรียญ', listings: listCityP2PListings(params.schoolId) };
  }
  const current = listCityP2PListings(params.schoolId);
  const newItem: CityP2PListing = {
    id: `p2p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    schoolId: params.schoolId,
    sellerUserId: params.sellerUserId,
    sellerNameTh: params.sellerNameTh,
    itemTitleTh: cleanTitle,
    categoryTh: params.categoryTh,
    priceCoins: cleanPrice,
    createdAt: new Date().toISOString(),
  };
  const next = [newItem, ...current].slice(0, 30);
  saveCityP2PListingsToStore(params.schoolId, next);
  syncCityP2PListingToSupabase(params.schoolId, newItem as unknown as { id: string } & Record<string, unknown>, false);
  return { ok: true, listings: next };
};

export const buyCityP2PListing = (
  state: LifeCityState,
  listingId: string,
  currentCoins: number
): { result: CityActionResult; listings: CityP2PListing[] } => {
  const current = listCityP2PListings(state.schoolId);
  const target = current.find((item) => item.id === listingId);
  if (!target) {
    return {
      result: { ok: false, messageTh: '', errorTh: 'รายการสินค้านี้ถูกซื้อไปแล้ว', state, coinDelta: 0 },
      listings: current,
    };
  }
  if (target.sellerUserId === state.userId) {
    return {
      result: { ok: false, messageTh: '', errorTh: 'ไม่สามารถซื้อรายการที่ตัวเองลงขายได้', state, coinDelta: 0 },
      listings: current,
    };
  }
  if (currentCoins < target.priceCoins) {
    return {
      result: { ok: false, messageTh: '', errorTh: `ต้องใช้ ${target.priceCoins} เหรียญ`, state, coinDelta: 0 },
      listings: current,
    };
  }

  const nextListings = current.filter((item) => item.id !== listingId);
  saveCityP2PListingsToStore(state.schoolId, nextListings);
  syncCityP2PListingToSupabase(
    state.schoolId,
    {
      ...(target as unknown as Record<string, unknown>),
      id: target.id,
      buyerUserId: state.userId,
    },
    true
  );

  const nextState: LifeCityState = {
    ...state,
    happiness: clamp(state.happiness + 8, 0, 100),
    dailyStats: { ...state.dailyStats, tradedToday: state.dailyStats.tradedToday + 1 },
    visitedLocationsToday: markVisited(state, 'community', { market: true }),
    cityLog: appendLog(
      state,
      'community',
      'success',
      `ซื้อ "${target.itemTitleTh}" จาก ${target.sellerNameTh} ราคา ${target.priceCoins} เหรียญ`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    result: {
      ok: true,
      messageTh: `ซื้อ "${target.itemTitleTh}" จาก ${target.sellerNameTh} สำเร็จ!`,
      state: nextState,
      coinDelta: -target.priceCoins,
      xpGain: 18,
    },
    listings: nextListings,
  };
};

export const sendCoinGiftToClassmate = (
  state: LifeCityState,
  recipientNameTh: string,
  amount: number,
  currentCoins: number
): CityActionResult => {
  const cleanAmount = Math.floor(amount);
  if (!Number.isFinite(cleanAmount) || cleanAmount < 10) {
    return { ok: false, messageTh: '', errorTh: 'ส่งของขวัญขั้นต่ำ 10 เหรียญ', state, coinDelta: 0 };
  }
  if (currentCoins < cleanAmount) {
    return { ok: false, messageTh: '', errorTh: 'เหรียญในกระเป๋าไม่เพียงพอ', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    karmaPoints: state.karmaPoints + Math.max(4, Math.round(cleanAmount / 25)),
    happiness: clamp(state.happiness + 6, 0, 100),
    dailyStats: {
      ...state.dailyStats,
      goodDeedsToday: state.dailyStats.goodDeedsToday + 1,
      socializedToday: state.dailyStats.socializedToday + 1,
    },
    visitedLocationsToday: markVisited(state, 'community'),
    citizens: state.citizens.map((c) =>
      c.nameTh === recipientNameTh ? { ...c, friendship: clamp(c.friendship + 10, 0, 100) } : c
    ),
    cityLog: appendLog(state, 'community', 'success', `ส่งของขวัญ ${cleanAmount} เหรียญให้ ${recipientNameTh} (+แต้มบุญ)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ส่งของขวัญ ${cleanAmount} เหรียญให้ ${recipientNameTh} เรียบร้อย! (+แต้มดี)`,
    state: nextState,
    coinDelta: -cleanAmount,
    xpGain: 15,
  };
};

export const buildCityLeaderboard = (params: {
  schoolId: string;
  currentState: LifeCityState;
  currentUserCoins: number;
  currentUserNameTh: string;
  students: Student[];
}): CityLeaderboardEntry[] => {
  const snapshots = listLifeCitySnapshots(params.schoolId);
  const byUserId = new Map<string, CityLeaderboardEntry>();

  const curWorth = calculateCityNetWorth(params.currentState, params.currentUserCoins);
  const curCareer = CAREER_DEF_MAP[params.currentState.careerId] || CAREER_DEF_MAP.smart_farmer;
  byUserId.set(params.currentState.userId, {
    id: params.currentState.userId,
    nameTh: params.currentUserNameTh,
    careerNameTh: curCareer.nameTh,
    rankTitleTh: getCityPrestigeRank(curWorth).titleTh,
    netWorth: curWorth,
    creditScore: params.currentState.creditScore,
    isCurrentUser: true,
    isRealClassmate: true,
  });

  snapshots.forEach((snap) => {
    if (snap.userId === params.currentState.userId) return;
    const farmSnap = loadSchoolFarmState<{ ownerName?: string; coins?: number }>(
      params.schoolId,
      snap.userId
    );
    const matched = params.students.find(
      (s) => s.id === snap.userId || (snap.studentId && s.id === snap.studentId)
    );
    const snapCareer = CAREER_DEF_MAP[snap.careerId] || CAREER_DEF_MAP.smart_farmer;
    const classmateCoins =
      typeof farmSnap?.coins === 'number'
        ? farmSnap.coins
        : typeof snap.lastKnownCoins === 'number'
          ? snap.lastKnownCoins
          : 450;
    const worth = calculateCityNetWorth(snap, classmateCoins);
    byUserId.set(snap.userId, {
      id: snap.userId,
      nameTh:
        snap.ownerNameTh ||
        farmSnap?.ownerName ||
        (matched
          ? `${matched.firstNameTh} ${matched.lastNameTh}`
          : `เพื่อนร่วมโรงเรียน (${snap.userId.slice(-4)})`),
      careerNameTh: snapCareer.nameTh,
      rankTitleTh: getCityPrestigeRank(worth).titleTh,
      netWorth: worth,
      creditScore: snap.creditScore,
      isCurrentUser: false,
      isRealClassmate: true,
    });
  });

  params.currentState.citizens.forEach((c, idx) => {
    const npcWorth = 950 + c.gardenLevel * 320 + c.friendship * 14 + idx * 140;
    const career = CAREER_DEF_MAP[c.careerId] || CAREER_DEF_MAP.smart_farmer;
    byUserId.set(c.id, {
      id: c.id,
      nameTh: c.nameTh,
      careerNameTh: career.nameTh,
      rankTitleTh: getCityPrestigeRank(npcWorth).titleTh,
      netWorth: npcWorth,
      creditScore: 620 + (idx % 4) * 35,
      isCurrentUser: false,
      isRealClassmate: false,
    });
  });

  return Array.from(byUserId.values()).sort((a, b) => b.netWorth - a.netWorth);
};

export const cycleCityTimeOfDay = (state: LifeCityState): CityActionResult => {
  const order: CityTimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];
  const idx = order.indexOf(state.timeOfDay || 'morning');
  const nextTime = order[(idx + 1) % order.length];
  const meta = CITY_TIME_OF_DAY_META[nextTime];
  const energyRestore = nextTime === 'morning' ? 10 : 0;
  const stressAdjust = nextTime === 'evening' ? -5 : 0;
  const nextState: LifeCityState = {
    ...state,
    timeOfDay: nextTime,
    energy: clamp(state.energy + energyRestore, 0, getMaxEnergyForState(state)),
    stress: clamp(state.stress + stressAdjust, 0, 100),
    cityLog: appendLog(state, 'overview', 'info', `เปลี่ยนช่วงเวลาเป็น "${meta.nameTh}"`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `${meta.nameTh} — ${meta.descTh}`,
    state: nextState,
    coinDelta: 0,
  };
};

export const AUTO_TIME_OF_DAY_STORAGE_KEY = 'lifetown_auto_time_of_day_v1';

export const getTimeOfDayFromHour = (hour: number): CityTimeOfDay => {
  const h = ((Math.floor(hour) % 24) + 24) % 24;
  if (h >= 5 && h < 12) return 'morning';
  if (h >= 12 && h < 17) return 'afternoon';
  if (h >= 17 && h < 19) return 'evening';
  return 'night';
};

export const getCurrentClockTimeOfDay = (now: Date = new Date()): CityTimeOfDay =>
  getTimeOfDayFromHour(now.getHours());

export const loadAutoTimeOfDaySync = (): boolean => {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(AUTO_TIME_OF_DAY_STORAGE_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
};

export const saveAutoTimeOfDaySync = (enabled: boolean): void => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_TIME_OF_DAY_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage failures
  }
};

export const syncCityStateToTimeOfDay = (
  state: LifeCityState,
  timeOfDay: CityTimeOfDay
): LifeCityState => {
  if (state.timeOfDay === timeOfDay) return state;
  return {
    ...state,
    timeOfDay,
    updatedAt: new Date().toISOString(),
  };
};

export const getActiveCityFestival = (day: number): CityFestivalDef | null => {
  if (day % 3 !== 0 && day % 5 !== 0) return null;
  const index = Math.floor(day / 3) % CITY_FESTIVALS_META.length;
  return CITY_FESTIVALS_META[index];
};

export const participateCityFestival = (
  state: LifeCityState,
  currentCoins: number
): CityActionResult => {
  const festival = getActiveCityFestival(state.day);
  if (!festival) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'วันนี้ไม่มีเทศกาลพิเศษ (เทศกาลจัดทุกวันที่หาร 3 หรือ 5 ลงตัว)',
      state,
      coinDelta: 0,
    };
  }
  if (state.festivalParticipatedDay === state.day) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'คุณเข้าร่วมกิจกรรมเทศกาลวันนี้ไปแล้ว',
      state,
      coinDelta: 0,
    };
  }
  if (currentCoins < festival.entryCostCoins) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องใช้ค่าสนับสนุนงาน ${festival.entryCostCoins} เหรียญ`,
      state,
      coinDelta: 0,
    };
  }
  const rewardCoins = state.careerId === 'tourism_guide' ? Math.round(festival.rewardCoins * 1.5) : festival.rewardCoins;
  const netCoins = rewardCoins - festival.entryCostCoins;
  const nextState: LifeCityState = {
    ...state,
    festivalParticipatedDay: state.day,
    karmaPoints: state.karmaPoints + festival.karmaGain,
    happiness: clamp(state.happiness + 18, 0, 100),
    stress: clamp(state.stress - 16, 0, 100),
    dailyStats: {
      ...state.dailyStats,
      goodDeedsToday: state.dailyStats.goodDeedsToday + 1,
      socializedToday: state.dailyStats.socializedToday + 1,
    },
    visitedLocationsToday: markVisited(state, 'community'),
    cityLog: appendLog(
      state,
      'community',
      'success',
      `ร่วมงาน "${festival.titleTh}" รับกำไรสุทธิ +${netCoins} เหรียญ และ +${festival.rewardGems} เพชร`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ร่วมงาน "${festival.titleTh}" สนุกสุดๆ! สุทธิ +${netCoins} เหรียญ · +${festival.rewardGems} เพชร`,
    state: nextState,
    coinDelta: netCoins,
    xpGain: 25,
    gemGain: festival.rewardGems,
  };
};

export const buyNightMarketSpecial = (
  state: LifeCityState,
  itemId: string,
  currentCoins: number
): CityActionResult => {
  if (state.timeOfDay !== 'evening' && state.timeOfDay !== 'night') {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'ตลาดกลางคืนเปิดเฉพาะช่วง "ยามเย็น" หรือ "กลางคืน" (กดสลับเวลาที่แถบด้านบน)',
      state,
      coinDelta: 0,
    };
  }
  const item = CITY_NIGHT_MARKET_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบเมนูตลาดกลางคืนนี้', state, coinDelta: 0 };
  }
  if (currentCoins < item.priceCoins) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องการ ${item.priceCoins} เหรียญ`,
      state,
      coinDelta: 0,
    };
  }
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy + item.energyRestore, 0, getMaxEnergyForState(state)),
    happiness: clamp(state.happiness + item.happinessRestore, 0, 100),
    stress: clamp(state.stress - item.stressReduce, 0, 100),
    dailyStats: { ...state.dailyStats, tradedToday: state.dailyStats.tradedToday + 1 },
    visitedLocationsToday: markVisited(state, 'market'),
    cityLog: appendLog(state, 'market', 'success', `แวะตลาดกลางคืนซื้อ "${item.titleTh}" (-${item.priceCoins} เหรียญ)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ทาน "${item.titleTh}" ที่ตลาดกลางคืน! +${item.energyRestore} ⚡ · +${item.happinessRestore} ความสุข`,
    state: nextState,
    coinDelta: -item.priceCoins,
    xpGain: 8,
  };
};

export const partnerWithCitizen = (
  state: LifeCityState,
  citizenId: string
): CityActionResult => {
  const citizen = state.citizens.find((c) => c.id === citizenId);
  if (!citizen) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบพลเมืองที่เลือก', state, coinDelta: 0 };
  }
  if (citizen.friendship < 55) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องมีมิตรภาพกับ ${citizen.nameTh} อย่างน้อย 55% (ปัจจุบัน ${citizen.friendship}%)`,
      state,
      coinDelta: 0,
    };
  }
  if (state.roommateId === citizen.id) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `${citizen.nameTh} เป็นรูมเมท/พาร์ตเนอร์บ้านของคุณอยู่แล้ว`,
      state,
      coinDelta: 0,
    };
  }
  const nextState: LifeCityState = {
    ...state,
    roommateId: citizen.id,
    roommateNameTh: citizen.nameTh,
    happiness: clamp(state.happiness + 15, 0, 100),
    cityLog: appendLog(
      state,
      'lifestyle',
      'success',
      `ชวน ${citizen.nameTh} มาเป็นรูมเมทแชร์บ้าน! ลดค่าครองชีพรายวันลง 30%`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `${citizen.nameTh} ตอบตกลงเป็นรูมเมทช่วยหารค่าบ้านแล้ว! (ค่าครองชีพลด -30%)`,
    state: nextState,
    coinDelta: 0,
    xpGain: 20,
  };
};

const COOP_TITLES = [
  'โครงการเมืองสีเขียวและห้องสมุดดิจิทัล',
  'กองทุนคลินิกชุมชนและรถพยาบาล EV',
  'ตลาดนัดเยาวชนปลอดขยะทั้งโรงเรียน',
];

export const getCityCoopGoal = (schoolId: string): CityCoopGoalState => {
  const fallback: CityCoopGoalState = {
    schoolId,
    cycle: 1,
    titleTh: COOP_TITLES[0],
    targetActions: 12,
    currentActions: 3,
    rewardCoins: 240,
    rewardGems: 2,
    billDiscountPct: 20,
    contributors: ['ลุงสมชาย ใจดี', 'พี่ต้นกล้า ดิจิทัล'],
  };
  const saved = loadCityCoopGoalFromStore<Partial<CityCoopGoalState>>(schoolId);
  if (!saved) return fallback;
  return {
    ...fallback,
    ...saved,
    schoolId,
    contributors: Array.isArray(saved.contributors) ? saved.contributors : fallback.contributors,
  };
};

export const contributeCityCoopGoal = (
  state: LifeCityState,
  contributorNameTh: string,
  currentCoins: number
): { result: CityActionResult; goal: CityCoopGoalState } => {
  const goal = getCityCoopGoal(state.schoolId);
  const donationCost = 30;
  if (currentCoins < donationCost) {
    return {
      result: {
        ok: false,
        messageTh: '',
        errorTh: `ต้องใช้ ${donationCost} เหรียญเพื่อสมทบภารกิจโรงเรียน`,
        state,
        coinDelta: 0,
      },
      goal,
    };
  }
  const nextCount = Math.min(goal.targetActions, goal.currentActions + 1);
  const nextContributors = Array.from(new Set([contributorNameTh, ...goal.contributors])).slice(0, 12);
  const nextGoal: CityCoopGoalState = {
    ...goal,
    currentActions: nextCount,
    contributors: nextContributors,
  };
  saveCityCoopGoalToStore(state.schoolId, nextGoal);
  const nextState: LifeCityState = {
    ...state,
    karmaPoints: state.karmaPoints + 8,
    happiness: clamp(state.happiness + 6, 0, 100),
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    visitedLocationsToday: markVisited(state, 'community'),
    cityLog: appendLog(
      state,
      'community',
      'success',
      `ร่วมสมทบภารกิจโรงเรียน "${goal.titleTh}" (${nextCount}/${goal.targetActions})`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    result: {
      ok: true,
      messageTh: `ร่วมแรงร่วมใจสำเร็จ! ความคืบหน้าโรงเรียน ${nextCount}/${goal.targetActions} (+8 แต้มบุญ)`,
      state: nextState,
      coinDelta: -donationCost,
      xpGain: 16,
    },
    goal: nextGoal,
  };
};

export const claimCityCoopReward = (
  state: LifeCityState
): { result: CityActionResult; goal: CityCoopGoalState } => {
  const goal = getCityCoopGoal(state.schoolId);
  if (goal.currentActions < goal.targetActions) {
    return {
      result: {
        ok: false,
        messageTh: '',
        errorTh: `ความคืบหน้าโรงเรียนยังไม่ครบ (${goal.currentActions}/${goal.targetActions})`,
        state,
        coinDelta: 0,
      },
      goal,
    };
  }
  if ((state.coopRewardClaimedCycle || 0) >= goal.cycle) {
    return {
      result: {
        ok: false,
        messageTh: '',
        errorTh: 'คุณรับรางวัลรอบภารกิจนี้ไปแล้ว',
        state,
        coinDelta: 0,
      },
      goal,
    };
  }

  const nextState: LifeCityState = {
    ...state,
    coopRewardClaimedCycle: goal.cycle,
    happiness: clamp(state.happiness + 14, 0, 100),
    cityLog: appendLog(
      state,
      'community',
      'success',
      `รับรางวัลเป้าหมายร่วมทั้งโรงเรียน "${goal.titleTh}" +${goal.rewardCoins} เหรียญ · +${goal.rewardGems} เพชร!`
    ),
    updatedAt: new Date().toISOString(),
  };

  const nextCycle = goal.cycle + 1;
  const rotatedGoal: CityCoopGoalState = {
    schoolId: state.schoolId,
    cycle: nextCycle,
    titleTh: COOP_TITLES[(nextCycle - 1) % COOP_TITLES.length],
    targetActions: 12 + (nextCycle % 3) * 3,
    currentActions: 0,
    rewardCoins: 240 + (nextCycle % 3) * 40,
    rewardGems: 2,
    billDiscountPct: 20,
    contributors: [],
  };
  saveCityCoopGoalToStore(state.schoolId, rotatedGoal);

  return {
    result: {
      ok: true,
      messageTh: `เย้! ภารกิจรวมพลังทั้งโรงเรียนสำเร็จ รับ +${goal.rewardCoins} เหรียญ และ +${goal.rewardGems} เพชร!`,
      state: nextState,
      coinDelta: goal.rewardCoins,
      xpGain: 35,
      gemGain: goal.rewardGems,
    },
    goal: rotatedGoal,
  };
};

export const buildTownSocialFeed = (params: {
  schoolId: string;
  currentState: LifeCityState;
  currentUserNameTh: string;
  students: Student[];
}): CitySocialFeedItem[] => {
  const items: CitySocialFeedItem[] = [];
  const curCareer = CAREER_DEF_MAP[params.currentState.careerId]?.nameTh || 'พลเมือง';
  params.currentState.cityLog.slice(0, 4).forEach((entry) => {
    items.push({
      id: `self-${entry.id}`,
      authorNameTh: params.currentUserNameTh,
      careerNameTh: curCareer,
      district: entry.district,
      textTh: entry.textTh,
      day: entry.day,
      tone: entry.tone,
      isRealClassmate: true,
    });
  });

  const snapshots = listLifeCitySnapshots(params.schoolId);
  snapshots.forEach((snap) => {
    if (snap.userId === params.currentState.userId) return;
    const farmSnap = loadSchoolFarmState<{ ownerName?: string }>(params.schoolId, snap.userId);
    const matched = params.students.find(
      (s) => s.id === snap.userId || (snap.studentId && s.id === snap.studentId)
    );
    const nameTh =
      snap.ownerNameTh ||
      farmSnap?.ownerName ||
      (matched ? `${matched.firstNameTh} ${matched.lastNameTh}` : `เพื่อนร่วมโรงเรียน (${snap.userId.slice(-4)})`);
    const careerName = CAREER_DEF_MAP[snap.careerId]?.nameTh || 'พลเมือง';
    snap.cityLog.slice(0, 2).forEach((entry) => {
      items.push({
        id: `peer-${snap.userId}-${entry.id}`,
        authorNameTh: nameTh,
        careerNameTh: careerName,
        district: entry.district,
        textTh: entry.textTh,
        day: entry.day,
        tone: entry.tone,
        isRealClassmate: true,
      });
    });
  });

  params.currentState.citizens.slice(0, 4).forEach((c) => {
    items.push({
      id: `npc-feed-${c.id}-${params.currentState.day}`,
      authorNameTh: c.nameTh,
      careerNameTh: CAREER_DEF_MAP[c.careerId]?.nameTh || c.roleTh,
      district: c.location,
      textTh: c.dialogueTh,
      day: params.currentState.day,
      tone: 'info',
      isRealClassmate: false,
    });
  });

  return items.slice(0, 14);
};

export const inspectClassmateCityHome = (params: {
  schoolId: string;
  targetId: string;
  currentState: LifeCityState;
  currentUserCoins: number;
  currentUserNameTh: string;
  students: Student[];
}): CityHomeShowcase | null => {
  if (params.targetId === params.currentState.userId) {
    const worth = calculateCityNetWorth(params.currentState, params.currentUserCoins);
    return {
      id: params.currentState.userId,
      nameTh: params.currentUserNameTh,
      careerNameTh: CAREER_DEF_MAP[params.currentState.careerId]?.nameTh || 'พลเมือง',
      rankTitleTh: getCityPrestigeRank(worth).titleTh,
      homeNameTh: HOME_TIERS.find((h) => h.id === params.currentState.homeId)?.nameTh || HOME_TIERS[0].nameTh,
      vehicleNameTh: VEHICLE_TIERS.find((v) => v.id === params.currentState.vehicleId)?.nameTh || VEHICLE_TIERS[0].nameTh,
      petNameTh:
        params.currentState.petId !== 'none'
          ? CITY_PETS.find((p) => p.id === params.currentState.petId)?.nameTh || null
          : null,
      furnitureNamesTh: (params.currentState.ownedFurniture || [])
        .map((id) => CITY_FURNITURE.find((f) => f.id === id)?.nameTh || '')
        .filter(Boolean),
      realEstateCount: (params.currentState.ownedProperties || []).length,
      netWorth: worth,
      friendship: 100,
      isRealClassmate: true,
    };
  }

  const snap = listLifeCitySnapshots(params.schoolId).find((s) => s.userId === params.targetId);
  if (snap) {
    const farmSnap = loadSchoolFarmState<{ ownerName?: string; coins?: number }>(
      params.schoolId,
      snap.userId
    );
    const matched = params.students.find(
      (s) => s.id === snap.userId || (snap.studentId && s.id === snap.studentId)
    );
    const classmateCoins =
      typeof farmSnap?.coins === 'number'
        ? farmSnap.coins
        : typeof snap.lastKnownCoins === 'number'
          ? snap.lastKnownCoins
          : 450;
    const worth = calculateCityNetWorth(snap, classmateCoins);
    const resolvedName =
      snap.ownerNameTh ||
      farmSnap?.ownerName ||
      (matched
        ? `${matched.firstNameTh} ${matched.lastNameTh}`
        : `เพื่อนร่วมโรงเรียน (${snap.userId.slice(-4)})`);
    const resolvedGender =
      matched?.gender === 'male' || matched?.gender === 'female'
        ? matched.gender
        : inferGenderFromThaiName(resolvedName, matched?.prefixTh);
    return {
      id: snap.userId,
      nameTh: resolvedName,
      careerNameTh: CAREER_DEF_MAP[snap.careerId]?.nameTh || 'พลเมือง',
      rankTitleTh: getCityPrestigeRank(worth).titleTh,
      homeId: snap.homeId,
      homeNameTh: HOME_TIERS.find((h) => h.id === snap.homeId)?.nameTh || HOME_TIERS[0].nameTh,
      vehicleNameTh: VEHICLE_TIERS.find((v) => v.id === snap.vehicleId)?.nameTh || VEHICLE_TIERS[0].nameTh,
      petNameTh:
        snap.petId !== 'none'
          ? CITY_PETS.find((p) => p.id === snap.petId)?.nameTh || null
          : null,
      furnitureNamesTh: (snap.ownedFurniture || [])
        .map((id) => CITY_FURNITURE.find((f) => f.id === id)?.nameTh || '')
        .filter(Boolean),
      realEstateCount: (snap.ownedProperties || []).length,
      netWorth: worth,
      friendship: 60,
      isRealClassmate: true,
      gender: resolvedGender,
    };
  }

  const npcIdx = params.currentState.citizens.findIndex((c) => c.id === params.targetId);
  if (npcIdx >= 0) {
    const c = params.currentState.citizens[npcIdx];
    const npcHome = HOME_TIERS[(npcIdx + 1) % HOME_TIERS.length];
    const npcVeh = VEHICLE_TIERS[(npcIdx + 1) % VEHICLE_TIERS.length];
    const npcPet = CITY_PETS[npcIdx % CITY_PETS.length];
    const npcWorth = 950 + c.gardenLevel * 320 + c.friendship * 14 + npcIdx * 140;
    const matchedCitizenStudent = c.id.startsWith('citizen-st-')
      ? params.students.find((s) => `citizen-st-${s.id}` === c.id)
      : undefined;
    const resolvedGender =
      c.gender === 'male' || c.gender === 'female'
        ? c.gender
        : matchedCitizenStudent?.gender === 'male' || matchedCitizenStudent?.gender === 'female'
          ? matchedCitizenStudent.gender
          : inferGenderFromThaiName(c.nameTh, matchedCitizenStudent?.prefixTh);
    return {
      id: c.id,
      nameTh: c.nameTh,
      careerNameTh: CAREER_DEF_MAP[c.careerId]?.nameTh || c.roleTh,
      rankTitleTh: getCityPrestigeRank(npcWorth).titleTh,
      homeId: npcHome.id,
      homeNameTh: npcHome.nameTh,
      vehicleNameTh: npcVeh.nameTh,
      petNameTh: npcPet.nameTh,
      furnitureNamesTh: [CITY_FURNITURE[npcIdx % CITY_FURNITURE.length].nameTh],
      realEstateCount: (npcIdx % 2) + 1,
      netWorth: npcWorth,
      friendship: c.friendship,
      isRealClassmate: false,
      gender: resolvedGender,
    };
  }

  return null;
};

export const addTownRoadStroke = (
  state: LifeCityState,
  points: Array<{ x: number; z: number }>,
  currentCoins: number
): CityActionResult => {
  if (points.length < 2) {
    return { ok: false, messageTh: '', errorTh: 'ลากเส้นถนนให้ยาวขึ้นอีกนิด', state, coinDelta: 0 };
  }
  const roadCost = state.careerId === 'architect_builder' ? 13 : 15;
  if (currentCoins < roadCost) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องการ ${roadCost} เหรียญสำหรับปูถนนหินกรวด`,
      state,
      coinDelta: 0,
    };
  }
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const stroke: TownRoadStroke = {
    id: `road-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    points: points.slice(0, 48).map((p) => ({
      x: Number(p.x.toFixed(2)),
      z: Number(p.z.toFixed(2)),
    })),
    width: 1.5,
  };
  const nextLayout: TownLayoutState = {
    roadStrokes: [...(prevLayout.roadStrokes || []), stroke].slice(-45),
    placedItems: prevLayout.placedItems || [],
  };
  const nextState: LifeCityState = {
    ...state,
    townLayout: nextLayout,
    happiness: clamp(state.happiness + 2, 0, 100),
    cityLog: appendLog(state, 'overview', 'success', 'ตัดถนนหินกรวดเชื่อมต่อย่านใหม่ (+4 ความสวยงามเมือง)'),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปูถนนหินกรวดสำเร็จ! (-${roadCost} เหรียญ · +6 XP)`,
    state: nextState,
    coinDelta: -roadCost,
    xpGain: 6,
  };
};

export const removeLastTownRoad = (state: LifeCityState): CityActionResult => {
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  if (!prevLayout.roadStrokes.length) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่มีถนนที่ลากไว้เพิ่มเติม', state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    townLayout: {
      ...prevLayout,
      roadStrokes: prevLayout.roadStrokes.slice(0, -1),
    },
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: 'ยกเลิกเส้นถนนล่าสุดแล้ว (คืนเงิน +10 เหรียญ)',
    state: nextState,
    coinDelta: 10,
  };
};

export const placeTownBuilding = (
  state: LifeCityState,
  blueprintId: TownBuildingBlueprintId,
  x: number,
  z: number,
  rotY: number,
  currentCoins: number
): CityActionResult => {
  const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === blueprintId);
  if (!bp) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบแบบสิ่งปลูกสร้างที่เลือก', state, coinDelta: 0 };
  }
  const buildCost = state.careerId === 'architect_builder' ? Math.round(bp.costCoins * 0.85) : bp.costCoins;
  if (currentCoins < buildCost) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เงินไม่พอวาง "${bp.nameTh}" (ต้องการ ${buildCost} เหรียญ)`,
      state,
      coinDelta: 0,
    };
  }
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const tooClose = (prevLayout.placedItems || []).some(
    (p) => Math.hypot(p.x - x, p.z - z) < Math.max(1.2, bp.footprintRadius * 0.72)
  );
  if (tooClose) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'พื้นที่ตรงนี้ชิดกับสิ่งปลูกสร้างอื่นเกินไป ขยับออกอีกนิดนะ',
      state,
      coinDelta: 0,
    };
  }
  const placed: TownPlacedItem = {
    id: `bld-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    blueprintId,
    x: Number(x.toFixed(2)),
    z: Number(z.toFixed(2)),
    rotY: Number(rotY.toFixed(2)),
    level: 1,
  };
  const nextState: LifeCityState = {
    ...state,
    townLayout: {
      roadStrokes: prevLayout.roadStrokes || [],
      placedItems: [...(prevLayout.placedItems || []), placed].slice(-75),
    },
    happiness: clamp(state.happiness + (bp.category === 'prop' ? 4 : 6), 0, 100),
    stress: clamp(state.stress - (bp.category === 'prop' ? 4 : 2), 0, 100),
    cityLog: appendLog(
      state,
      'overview',
      'success',
      `สร้าง "${bp.nameTh}" ในเมือง (+${bp.populationGain} ประชากร · +${bp.beautyGain} ความงาม)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `วาง "${bp.nameTh}" สำเร็จ! (-${buildCost} เหรียญ · +${bp.populationGain} ประชากร)`,
    state: nextState,
    coinDelta: -buildCost,
    xpGain: bp.category === 'building' ? 22 : 10,
  };
};

export const upgradeTownBuilding = (
  state: LifeCityState,
  placedId: string,
  currentCoins: number
): CityActionResult => {
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const target = (prevLayout.placedItems || []).find((i) => i.id === placedId);
  if (!target) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสิ่งปลูกสร้างนี้ในเมือง', state, coinDelta: 0 };
  }
  if (target.level >= 3) {
    return { ok: false, messageTh: '', errorTh: 'สิ่งปลูกสร้างนี้อัปเกรดถึง Lv.3 สูงสุดแล้ว', state, coinDelta: 0 };
  }
  const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === target.blueprintId);
  if (!bp) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบข้อมูลแบบแปลน', state, coinDelta: 0 };
  }
  const upgradeCost = Math.round(
    bp.costCoins * (target.level === 1 ? 0.85 : 1.25) * (state.careerId === 'architect_builder' ? 0.85 : 1)
  );
  if (currentCoins < upgradeCost) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องการ ${upgradeCost.toLocaleString()} เหรียญเพื่ออัปเกรดเป็น Lv.${target.level + 1}`,
      state,
      coinDelta: 0,
    };
  }
  const nextItems = prevLayout.placedItems.map((item) =>
    item.id === placedId ? { ...item, level: item.level + 1 } : item
  );
  const nextState: LifeCityState = {
    ...state,
    townLayout: { ...prevLayout, placedItems: nextItems },
    happiness: clamp(state.happiness + 5, 0, 100),
    cityLog: appendLog(
      state,
      'overview',
      'success',
      `อัปเกรด "${bp.nameTh}" เป็น Lv.${target.level + 1} เพิ่มประชากรและรายได้เมือง!`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `อัปเกรด "${bp.nameTh}" เป็น Lv.${target.level + 1} สำเร็จ!`,
    state: nextState,
    coinDelta: -upgradeCost,
    xpGain: 28,
  };
};

export const removeTownBuilding = (state: LifeCityState, placedId: string): CityActionResult => {
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const target = (prevLayout.placedItems || []).find((i) => i.id === placedId);
  if (!target) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสิ่งปลูกสร้างที่ต้องการรื้อถอน', state, coinDelta: 0 };
  }
  const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === target.blueprintId);
  const refund = Math.round((bp?.costCoins || 60) * 0.5);
  const nextState: LifeCityState = {
    ...state,
    townLayout: {
      ...prevLayout,
      placedItems: prevLayout.placedItems.filter((i) => i.id !== placedId),
    },
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `รื้อถอน "${bp?.nameTh || 'สิ่งปลูกสร้าง'}" และรับคืนทุน +${refund} เหรียญ`,
    state: nextState,
    coinDelta: refund,
  };
};

export const rotateTownBuilding = (state: LifeCityState, placedId: string): CityActionResult => {
  const prevLayout = state.townLayout || { roadStrokes: [], placedItems: [] };
  const target = (prevLayout.placedItems || []).find((i) => i.id === placedId);
  if (!target) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสิ่งปลูกสร้างที่ต้องการหมุน', state, coinDelta: 0 };
  }
  const bp = TOWN_BUILDING_BLUEPRINTS.find((b) => b.id === target.blueprintId);
  const nextRotY = Number((((target.rotY || 0) + Math.PI / 2) % (Math.PI * 2)).toFixed(2));
  const nextItems = prevLayout.placedItems.map((item) =>
    item.id === placedId ? { ...item, rotY: nextRotY } : item
  );
  const nextState: LifeCityState = {
    ...state,
    townLayout: { ...prevLayout, placedItems: nextItems },
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `หมุนทิศทาง "${bp?.nameTh || 'สิ่งปลูกสร้าง'}" 90° เรียบร้อย`,
    state: nextState,
    coinDelta: 0,
  };
};

export const restructureBankLoans = (state: LifeCityState, currentCoins: number): CityActionResult => {
  if (!state.loans.length) {
    return { ok: false, messageTh: '', errorTh: 'คุณไม่มีสัญญาสินเชื่อที่ต้องปรับโครงสร้างหนี้', state, coinDelta: 0 };
  }
  const fee = 45;
  if (currentCoins < fee) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ต้องมีค่าธรรมเนียมปรับโครงสร้างหนี้ ${fee} เหรียญ`,
      state,
      coinDelta: 0,
    };
  }
  const nextLoans = state.loans.map((l) => ({
    ...l,
    daysLeft: Math.min(10, l.daysLeft + 3),
    overdueDays: 0,
  }));
  const nextState: LifeCityState = {
    ...state,
    loans: nextLoans,
    stress: clamp(state.stress - 12, 0, 100),
    creditScore: clamp(state.creditScore + 8, 300, 850),
    cityLog: appendLog(state, 'bank', 'info', 'เจรจาปรับโครงสร้างหนี้ธนาคาร ยืดเวลาผ่อนเพิ่ม +3 วัน ลดความเสี่ยงหมายจับ'),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: 'ปรับโครงสร้างหนี้สำเร็จ! ขยายเวลาชำระ +3 วัน และปลดสถานะค้างชำระ (-45 เหรียญ)',
    state: nextState,
    coinDelta: -fee,
    xpGain: 12,
  };
};

export const selectCompanySector = (
  state: LifeCityState,
  sectorId: CompanySectorId
): CityActionResult => {
  if (!state.company.founded) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'กรุณาก่อตั้งบริษัทก่อนเลือกสายธุรกิจหลัก',
      state,
      coinDelta: 0,
    };
  }
  const def = COMPANY_SECTORS.find((s) => s.id === sectorId);
  if (!def) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสายธุรกิจที่เลือก', state, coinDelta: 0 };
  }
  if (state.company.sectorId === sectorId) {
    return { ok: false, messageTh: '', errorTh: `บริษัทอยู่ในสาย "${def.nameTh}" อยู่แล้ว`, state, coinDelta: 0 };
  }
  const nextState: LifeCityState = {
    ...state,
    company: {
      ...state.company,
      sectorId,
      industryTh: def.nameTh,
    },
    cityLog: appendLog(
      state,
      'company',
      'success',
      `ปรับสายธุรกิจบริษัทเป็น "${def.nameTh}" — ${def.perkTh}`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เปลี่ยนสายธุรกิจเป็น "${def.nameTh}" เรียบร้อย!`,
    state: nextState,
    coinDelta: 0,
    xpGain: 8,
  };
};

export const claimCityPopulationMilestone = (
  state: LifeCityState,
  milestoneId: string
): CityActionResult => {
  const milestone = CITY_POPULATION_MILESTONES.find((m) => m.id === milestoneId);
  if (!milestone) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบเป้าหมายพัฒนาเมือง', state, coinDelta: 0 };
  }
  const claimed = state.claimedCityMilestones || [];
  if (claimed.includes(milestone.id)) {
    return { ok: false, messageTh: '', errorTh: 'คุณรับรางวัลระดับเมืองนี้แล้ว', state, coinDelta: 0 };
  }
  const metrics = getTownMetrics(state);
  if (metrics.population < milestone.targetPopulation) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ประชากรเมืองยังไม่ถึง ${milestone.targetPopulation} คน (ปัจจุบัน ${metrics.population} คน)`,
      state,
      coinDelta: 0,
    };
  }
  const nextState: LifeCityState = {
    ...state,
    claimedCityMilestones: [...claimed, milestone.id],
    creditScore: clamp(state.creditScore + milestone.rewardCredit, 300, 850),
    happiness: clamp(state.happiness + 8, 0, 100),
    cityLog: appendLog(
      state,
      'community',
      'success',
      `บรรลุเป้าหมายเมือง "${milestone.titleTh}"! รับ +${milestone.rewardCoins} เหรียญ · +${milestone.rewardGems} Gems · Credit +${milestone.rewardCredit}`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปลดล็อก "${milestone.titleTh}"! รับ +${milestone.rewardCoins} เหรียญ · +${milestone.rewardGems} 💎`,
    state: nextState,
    coinDelta: milestone.rewardCoins,
    gemGain: milestone.rewardGems,
    xpGain: 35,
  };
};

// ========================================================
// SCAMMERS, DIVERSE THIEVES, LOTTERY, UNDERGROUND DEN & JAIL
// ========================================================

export const triggerScammerEncounter = (
  state: LifeCityState,
  rng: () => number = Math.random,
  sourceTh?: string
): LifeCityState => {
  const idx = Math.floor(rng() * SCAM_SCHEMES.length) % SCAM_SCHEMES.length;
  const scheme = SCAM_SCHEMES[idx];
  return {
    ...state,
    activeScam: {
      schemeId: scheme.id,
      day: state.day,
      triggeredFromTh: sourceTh || 'ข้อความแจ้งเตือนต้องสงสัย',
    },
    updatedAt: new Date().toISOString(),
  };
};

export const resolveScammerEncounter = (
  state: LifeCityState,
  choice: 'report_police' | 'block_ignore' | 'fall_victim',
  currentCoins: number
): CityActionResult => {
  const enc = state.activeScam;
  if (!enc) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีข้อความมิจฉาชีพที่รอตรวจสอบ', state, coinDelta: 0 };
  }
  const scheme = SCAM_SCHEMES.find((s) => s.id === enc.schemeId) || SCAM_SCHEMES[0];
  const hasScamShield = (state.securityUpgrades || []).includes('scam_shield_app');
  const hasFraudInsurance = (state.fraudInsuranceUntilDay || 0) >= state.day;
  const isUndercover = state.underworldFaction === 'undercover_agent';

  if (choice === 'report_police') {
    const policeBonus = state.careerId === 'police_officer' ? 2 : 1;
    const shieldMult = hasScamShield ? 1.25 : 1;
    const factionMult = isUndercover ? 1.35 : 1;
    const reward = Math.round(scheme.reportRewardCoins * policeBonus * shieldMult * factionMult);
    const nextState: LifeCityState = {
      ...state,
      activeScam: null,
      scamsAvoidedCount: (state.scamsAvoidedCount || 0) + 1,
      factionXp: (state.factionXp || 0) + (isUndercover ? 18 : 0),
      creditScore: clamp(state.creditScore + 12, 300, 850),
      karmaPoints: state.karmaPoints + 10,
      happiness: clamp(state.happiness + 6, 0, 100),
      cityLog: appendLog(
        state,
        'police',
        'success',
        `แจ้งเบาะแสจับ "${scheme.patternNameTh}" สำเร็จ! รับรางวัลนำจับ +${reward} เหรียญ · Credit +12`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `รู้ทันกลโกง! แจ้งตำรวจสกัด "${scheme.patternNameTh}" รับรางวัล +${reward} เหรียญ`,
      state: nextState,
      coinDelta: reward,
      xpGain: 22,
    };
  }

  if (choice === 'block_ignore') {
    const nextState: LifeCityState = {
      ...state,
      activeScam: null,
      scamsAvoidedCount: (state.scamsAvoidedCount || 0) + 1,
      creditScore: clamp(state.creditScore + 5, 300, 850),
      cityLog: appendLog(state, 'overview', 'info', `บล็อกและปฏิเสธ "${scheme.patternNameTh}" ได้ทันเวลา (+5 Credit)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: 'บล็อกมิจฉาชีพเรียบร้อย! เงินของคุณปลอดภัยดี (+5 Credit)',
      state: nextState,
      coinDelta: 0,
      xpGain: 10,
    };
  }

  const rawLoss = Math.min(currentCoins, scheme.demandAmount);
  const afterShield = hasScamShield ? Math.round(rawLoss * 0.35) : rawLoss;
  const insuranceBack = hasFraudInsurance ? Math.round(afterShield * 0.75) : 0;
  const lostAmount = Math.max(0, afterShield - insuranceBack);
  const shieldNote =
    hasScamShield || hasFraudInsurance
      ? ` (${hasScamShield ? 'ScamShield กันยอด ' : ''}${hasFraudInsurance ? `ประกันไซเบอร์ชดเชยคืน +${insuranceBack}🪙` : ''})`
      : '';
  const nextState: LifeCityState = {
    ...state,
    activeScam: null,
    scamLossesTotal: (state.scamLossesTotal || 0) + lostAmount,
    creditScore: clamp(state.creditScore - (hasFraudInsurance ? 8 : 22), 300, 850),
    happiness: clamp(state.happiness - 14, 0, 100),
    stress: clamp(state.stress + 18, 0, 100),
    cityLog: appendLog(
      state,
      'overview',
      'danger',
      `หลงเชื่อกลโกง "${scheme.patternNameTh}"! สูญเสียสุทธิ -${lostAmount} เหรียญ${shieldNote}`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ถูกมิจฉาชีพหลอกโอนเงิน -${lostAmount} เหรียญ!${shieldNote} (${scheme.redFlagTh})`,
    state: nextState,
    coinDelta: -lostAmount,
  };
};

export const triggerThiefEncounter = (
  state: LifeCityState,
  currentCoins: number,
  rng: () => number = Math.random
): LifeCityState => {
  const idx = Math.floor(rng() * THIEF_TYPES.length) % THIEF_TYPES.length;
  const thief = THIEF_TYPES[idx];
  const targetAmount = Math.max(40, Math.min(thief.stealBaseCoins, Math.round(Math.max(80, currentCoins) * 0.25)));
  return {
    ...state,
    activeThief: {
      thiefId: thief.id,
      day: state.day,
      targetAmount,
    },
    updatedAt: new Date().toISOString(),
  };
};

export const resolveThiefEncounter = (
  state: LifeCityState,
  choice: 'call_police_catch' | 'resist_chase' | 'hand_over_cash',
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  const enc = state.activeThief;
  if (!enc) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีเหตุการณ์โจรในขณะนี้', state, coinDelta: 0 };
  }
  const thief = THIEF_TYPES.find((t) => t.id === enc.thiefId) || THIEF_TYPES[0];
  const hasGuardPet = state.petId === 'shiba_pup' || state.petId === 'robo_owl';
  const hasSmartLock = (state.securityUpgrades || []).includes('smart_door_lock');
  const hasCctv = (state.securityUpgrades || []).includes('cctv_network');
  const hasFraudInsurance = (state.fraudInsuranceUntilDay || 0) >= state.day;
  const isUndercover = state.underworldFaction === 'undercover_agent';
  const protectedTarget = hasSmartLock ? Math.max(20, Math.round(enc.targetAmount * 0.45)) : enc.targetAmount;

  if (choice === 'call_police_catch') {
    let catchOdds = state.careerId === 'police_officer' ? 1 : hasGuardPet ? 0.9 : 0.72;
    if (hasSmartLock) catchOdds = Math.min(0.98, catchOdds + 0.12);
    if (hasCctv) catchOdds = Math.max(catchOdds, 0.92);
    if (isUndercover) catchOdds = Math.max(catchOdds, 0.92);
    const caught = rng() < catchOdds;
    if (caught) {
      const careerMult = state.careerId === 'police_officer' ? 1.4 : 1;
      const agentMult = isUndercover ? 1.35 : 1;
      const bonus = Math.round(thief.rewardCoins * careerMult * agentMult);
      const nextState: LifeCityState = {
        ...state,
        activeThief: null,
        thievesFendedCount: (state.thievesFendedCount || 0) + 1,
        factionXp: (state.factionXp || 0) + (isUndercover ? 18 : 0),
        karmaPoints: state.karmaPoints + 10,
        happiness: clamp(state.happiness + 8, 0, 100),
        cityLog: appendLog(
          state,
          'police',
          'success',
          `ประสานสายตรวจจับกุม "${thief.nameTh}" สำเร็จ! รับรางวัลนำจับ +${bonus} เหรียญ`
        ),
        updatedAt: new Date().toISOString(),
      };
      return {
        ok: true,
        messageTh: `จับ "${thief.nameTh}" ส่งตำรวจได้ทัน! รับรางวัล +${bonus} เหรียญ`,
        state: nextState,
        coinDelta: bonus,
        xpGain: 24,
      };
    }
    const rawPartial = Math.min(currentCoins, Math.round(protectedTarget * 0.45));
    const insuranceBack = hasFraudInsurance ? Math.round(rawPartial * 0.75) : 0;
    const partialLoss = Math.max(0, rawPartial - insuranceBack);
    const nextState: LifeCityState = {
      ...state,
      activeThief: null,
      stress: clamp(state.stress + 12, 0, 100),
      cityLog: appendLog(state, 'police', 'warning', `"${thief.nameTh}" หนีไปได้ก่อนสายตรวจมาถึง เสียเงินสด -${partialLoss} เหรียญ`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `คนร้ายชิงหนีไปได้บางส่วน (-${partialLoss} เหรียญ${hasFraudInsurance ? ` · ประกันคืน +${insuranceBack}🪙` : ''})`,
      state: nextState,
      coinDelta: -partialLoss,
    };
  }

  if (choice === 'resist_chase') {
    const costEnergy = Math.min(state.energy, 14);
    let successOdds = hasGuardPet ? 0.88 : state.health >= 65 ? 0.7 : 0.45;
    if (hasSmartLock) successOdds = Math.min(0.95, successOdds + 0.15);
    const fended = rng() < successOdds;
    if (fended) {
      const nextState: LifeCityState = {
        ...state,
        activeThief: null,
        energy: clamp(state.energy - costEnergy, 0, getMaxEnergyForState(state)),
        thievesFendedCount: (state.thievesFendedCount || 0) + 1,
        happiness: clamp(state.happiness + 5, 0, 100),
        cityLog: appendLog(state, 'overview', 'success', `ขับไล่ "${thief.nameTh}" สำเร็จ! ทรัพย์สินปลอดภัยทั้งหมด`),
        updatedAt: new Date().toISOString(),
      };
      return {
        ok: true,
        messageTh: `สกัด "${thief.nameTh}" ได้สำเร็จ! ไม่เสียเงินแม้แต่เหรียญเดียว`,
        state: nextState,
        coinDelta: 0,
        xpGain: 18,
      };
    }
    const rawStolen = Math.min(currentCoins, protectedTarget);
    const insuranceBack = hasFraudInsurance ? Math.round(rawStolen * 0.75) : 0;
    const stolen = Math.max(0, rawStolen - insuranceBack);
    const nextState: LifeCityState = {
      ...state,
      activeThief: null,
      energy: clamp(state.energy - costEnergy, 0, getMaxEnergyForState(state)),
      health: clamp(state.health - 10, 10, 100),
      stress: clamp(state.stress + 18, 0, 100),
      cityLog: appendLog(state, 'overview', 'danger', `ต่อสู้กับ "${thief.nameTh}" พลาดท่า (-10 HP) และถูกฉกเงิน -${stolen} เหรียญ`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `คนร้ายคว้าเงินหนีไป -${stolen} เหรียญ${hasFraudInsurance ? ` (ประกันคืน +${insuranceBack}🪙)` : ''} และบาดเจ็บ -10 HP`,
      state: nextState,
      coinDelta: -stolen,
    };
  }

  const rawCash = Math.min(currentCoins, protectedTarget);
  const insuranceBack = hasFraudInsurance ? Math.round(rawCash * 0.75) : 0;
  const lostCash = Math.max(0, rawCash - insuranceBack);
  const nextState: LifeCityState = {
    ...state,
    activeThief: null,
    stress: clamp(state.stress + 10, 0, 100),
    happiness: clamp(state.happiness - 6, 0, 100),
    cityLog: appendLog(state, 'overview', 'warning', `ยอมส่งเงินสดให้ "${thief.nameTh}" (-${lostCash} เหรียญ) เพื่อความปลอดภัย`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปลอดภัยไร้รอยขีดข่วน (เสียเงินสุทธิ -${lostCash} เหรียญ${hasFraudInsurance ? ` · ประกันไซเบอร์คืน +${insuranceBack}🪙` : ''})`,
    state: nextState,
    coinDelta: -lostCash,
  };
};

export const buyLotteryTicket = (
  state: LifeCityState,
  numberStr: string,
  tier: 'standard' | 'vip',
  currentCoins: number
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: `อยู่ระหว่างคุมขัง (เหลือ ${state.jailDaysRemaining} วัน) ไม่สามารถซื้อสลากได้`, state, coinDelta: 0 };
  }
  const cleaned = numberStr.replace(/\D/g, '').slice(-2).padStart(2, '0');
  if (!/^\d{2}$/.test(cleaned)) {
    return { ok: false, messageTh: '', errorTh: 'กรุณาเลือกเลขท้าย 2 หลัก (00–99)', state, coinDelta: 0 };
  }
  const existing = state.lotteryTickets || [];
  if (existing.length >= 10) {
    return { ok: false, messageTh: '', errorTh: 'ถือสลากรอลุ้นได้สูงสุด 10 ใบต่องวด (กดออกรางวัลก่อนนะ)', state, coinDelta: 0 };
  }
  const cost = tier === 'vip' ? 150 : 50;
  if (currentCoins < cost) {
    return { ok: false, messageTh: '', errorTh: `เงินไม่พอซื้อสลาก (ต้องการ ${cost} เหรียญ)`, state, coinDelta: 0 };
  }
  const ticket: LotteryTicket = {
    id: `lotto-${state.day}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    numberStr: cleaned,
    tier,
    costCoins: cost,
    boughtDay: state.day,
  };
  const nextState: LifeCityState = {
    ...state,
    lotteryTickets: [...existing, ticket],
    visitedLocationsToday: markVisited(state, 'market'),
    cityLog: appendLog(state, 'market', 'info', `ซื้อลอตเตอรี่${tier === 'vip' ? ' VIP' : ''} หมายเลข "${cleaned}" (-${cost} เหรียญ)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ซื้อสลาก${tier === 'vip' ? ' VIP' : ''} เลขเด็ด "${cleaned}" เรียบร้อย!`,
    state: nextState,
    coinDelta: -cost,
  };
};

export const drawCityLottery = (
  state: LifeCityState,
  rng: () => number = Math.random
): CityActionResult => {
  const tickets = state.lotteryTickets || [];
  if (tickets.length === 0) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่มีสลากในมือ กรุณาเลือกซื้อเลขก่อนออกรางวัล', state, coinDelta: 0 };
  }
  const winNum = String(Math.floor(rng() * 100)).padStart(2, '0');
  let totalPrize = 0;
  let exactHits = 0;
  tickets.forEach((t) => {
    const exactBonus = t.tier === 'vip' ? 3800 : 1200;
    const revBonus = t.tier === 'vip' ? 520 : 180;
    const tailBonus = t.tier === 'vip' ? 180 : 70;
    if (t.numberStr === winNum) {
      totalPrize += exactBonus;
      exactHits += 1;
    } else if (t.numberStr[0] === winNum[1] && t.numberStr[1] === winNum[0]) {
      totalPrize += revBonus;
    } else if (t.numberStr[1] === winNum[1]) {
      totalPrize += tailBonus;
    }
  });
  const record: LotteryDrawRecord = {
    day: state.day,
    winning2Digit: winNum,
    ticketCount: tickets.length,
    totalPrize,
  };
  const msg =
    totalPrize > 0
      ? `ออกรางวัลเลข "${winNum}"! ${exactHits > 0 ? 'ถูกตรงเป๊ะแจ็กพอต ' : ''}รับเงิน +${totalPrize.toLocaleString()} เหรียญ!`
      : `ผลสลากงวดนี้ออก "${winNum}" · รอบนี้เฉียดไปนิดเดียว!`;

  const nextState: LifeCityState = {
    ...state,
    lotteryTickets: [],
    lastLotteryDraw: record,
    happiness: clamp(state.happiness + (totalPrize > 0 ? 12 : -2), 0, 100),
    karmaPoints: state.karmaPoints + (totalPrize === 0 ? 2 : 0),
    cityLog: appendLog(state, 'market', totalPrize > 0 ? 'success' : 'info', msg),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: msg,
    rollSummaryTh: `เลขที่ออก: ${winNum}`,
    state: nextState,
    coinDelta: totalPrize,
    xpGain: totalPrize > 0 ? 18 : 4,
  };
};

export const playScratchTicket = (
  state: LifeCityState,
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถซื้อบัตรขูดนำโชคได้', state, coinDelta: 0 };
  }
  const cost = 30;
  if (currentCoins < cost) {
    return { ok: false, messageTh: '', errorTh: `ต้องการ ${cost} เหรียญสำหรับบัตรขูดนำโชค`, state, coinDelta: 0 };
  }
  const roll = rng();
  const prize = roll < 0.05 ? 350 : roll < 0.22 ? 90 : roll < 0.48 ? 40 : 0;
  const net = prize - cost;
  const msg =
    prize >= 350
      ? `ขูดเจอรางวัลใหญ่ +350 เหรียญ!!`
      : prize > 0
        ? `ขูดสลากรับเงิน +${prize} เหรียญ!`
        : 'ขูดสลากไม่ถูกรางวัล (-30 เหรียญ)';
  const nextState: LifeCityState = {
    ...state,
    visitedLocationsToday: markVisited(state, 'market'),
    happiness: clamp(state.happiness + (prize > cost ? 6 : 0), 0, 100),
    cityLog: appendLog(state, 'market', prize >= 90 ? 'success' : 'info', msg),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: msg,
    rollSummaryTh: prize > 0 ? `ขูดได้ ${prize} เหรียญ` : 'เกลือ',
    state: nextState,
    coinDelta: net,
  };
};

export const getUndergroundRaidChance = (
  state: LifeCityState,
  stakeCoins = 100,
  extraRisk = 0
): number => {
  const base = 0.16;
  const heatFactor = ((state.denHeat || 0) / 100) * 0.34;
  const wantedFactor = state.wantedLevel * 0.06;
  const stakeFactor = stakeCoins >= 400 ? 0.12 : stakeCoins >= 150 ? 0.05 : 0;
  const timeFactor = state.timeOfDay === 'night' ? -0.05 : state.timeOfDay === 'evening' ? 0 : 0.1;
  const mafiaCut = (state.mafiaProtectionUntilDay || 0) >= state.day ? -0.12 : 0;
  const scannerCut = (state.scannerUntilDay || 0) >= state.day ? -0.1 : 0;
  const factionExtra = state.underworldFaction === 'mafia_boss' && mafiaCut === 0 ? 0.05 : 0;
  return Number(
    clamp(
      base + heatFactor + wantedFactor + stakeFactor + timeFactor + mafiaCut + scannerCut + factionExtra + extraRisk,
      0.06,
      0.9
    ).toFixed(2)
  );
};

export const maybeTriggerRandomCityThreat = (
  state: LifeCityState,
  currentCoins: number,
  sourceTh: string,
  chance = 0.18,
  rng: () => number = Math.random
): LifeCityState => {
  if (state.jailDaysRemaining > 0 || state.activeScam || state.activeThief || state.activeMultiStepScam) {
    return state;
  }
  const roll = rng();
  if (roll >= chance) return state;
  const branchRoll = rng();
  if (branchRoll < 0.2) {
    return triggerMultiStepScam(state, undefined, rng);
  }
  if (branchRoll < 0.65) {
    return triggerScammerEncounter(state, rng, sourceTh);
  }
  return triggerThiefEncounter(state, currentCoins, rng);
};

export const playUndergroundGambling = (
  state: LifeCityState,
  gameId: UndergroundGameId,
  stakeCoins: number,
  betChoice: 'high' | 'low' | 'triple' | 'draw' | string,
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `คุณถูกคุมขังอยู่ในเรือนจำ (เหลือ ${state.jailDaysRemaining} วัน) ไม่สามารถเข้าบ่อนได้`,
      state,
      coinDelta: 0,
    };
  }
  const cleanStake = Math.max(50, Math.round(stakeCoins));
  if (currentCoins < cleanStake) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เงินสดไม่พอวางเดิมพัน (ต้องการ ${cleanStake.toLocaleString()} เหรียญ)`,
      state,
      coinDelta: 0,
    };
  }
  if (state.energy < 8) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอเข้าบ่อน (ต้องการ 8 ⚡)', state, coinDelta: 0 };
  }

  const extraRisk = gameId === 'underground_lotto_2d' ? 0.1 : 0;
  const raidChance = getUndergroundRaidChance(state, cleanStake, extraRisk);
  const raidRoll = rng();
  if (raidRoll < raidChance) {
    // POLICE RAID! Heavy fine + Jail + Wanted stars + Credit drop
    const rawFine = Math.round(cleanStake * 1.6 + 180 + state.wantedLevel * 90);
    const totalDeducted = Math.min(currentCoins, rawFine);
    const jailDays = cleanStake >= 300 ? 3 : 2;
    const nextWanted = clamp(state.wantedLevel + 2, 1, 5);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 8, 0, getMaxEnergyForState(state)),
      happiness: clamp(state.happiness - 22, 0, 100),
      stress: clamp(state.stress + 28, 0, 100),
      wantedLevel: nextWanted,
      criminalRecord: state.criminalRecord + 1,
      jailDaysRemaining: jailDays,
      denHeat: 0,
      creditScore: clamp(state.creditScore - 35, 300, 850),
      karmaPoints: Math.max(0, state.karmaPoints - 12),
      totalFinesPaid: (state.totalFinesPaid || 0) + totalDeducted,
      cityLog: appendLog(
        state,
        'police',
        'danger',
        `ตำรวจบุกทลายบ่อนเถื่อน! ถูกจับกุม ยึดเงินและปรับ -${totalDeducted} เหรียญ · ติดคุก ${jailDays} วัน!`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      caughtByPolice: true,
      rollSummaryTh: 'ไซเรนตำรวจบุกบ่อน!',
      messageTh: `ตำรวจบุกทลายบ่อน! ถูกปรับ -${totalDeducted.toLocaleString()} เหรียญ และติดคุก ${jailDays} วัน!`,
      state: nextState,
      coinDelta: -totalDeducted,
    };
  }

  let coinDelta = -cleanStake;
  let rollSummaryTh = '';
  let won = false;

  if (gameId === 'hilo_high_low' || gameId === 'hilo_triple') {
    const d1 = 1 + (Math.floor(rng() * 6) % 6);
    const d2 = 1 + (Math.floor(rng() * 6) % 6);
    const d3 = 1 + (Math.floor(rng() * 6) % 6);
    const sum = d1 + d2 + d3;
    const isTriple = d1 === d2 && d2 === d3;
    rollSummaryTh = `ลูกเต๋า [${d1}-${d2}-${d3}] = ${sum} แต้ม${isTriple ? ' (ตอง!)' : sum >= 11 ? ' (สูง)' : ' (ต่ำ)'}`;
    if (gameId === 'hilo_triple') {
      if (isTriple) {
        won = true;
        coinDelta = cleanStake * 5;
      }
    } else if (!isTriple && ((betChoice === 'high' && sum >= 11) || (betChoice === 'low' && sum <= 10))) {
      won = true;
      coinDelta = cleanStake;
    }
  } else if (gameId === 'pok_deng_21') {
    const playerScore = 1 + (Math.floor(rng() * 9) % 9);
    const dealerScore = 1 + (Math.floor(rng() * 9) % 9);
    rollSummaryTh = `ไพ่คุณ ${playerScore} แต้ม vs เจ้ามือ ${dealerScore} แต้ม`;
    if (playerScore > dealerScore) {
      won = true;
      coinDelta = Math.round(cleanStake * 1.1);
    } else if (playerScore === dealerScore) {
      coinDelta = 0;
    }
  } else if (gameId === 'underground_lotto_2d') {
    const picked = betChoice.replace(/\D/g, '').slice(-2).padStart(2, '0');
    const winNum = String(Math.floor(rng() * 100)).padStart(2, '0');
    rollSummaryTh = `หวยใต้ดินแทง "${picked}" · เจ้ามือออกเลข "${winNum}"`;
    if (picked === winNum) {
      won = true;
      coinDelta = cleanStake * 54;
    } else if (picked[0] === winNum[1] && picked[1] === winNum[0]) {
      won = true;
      coinDelta = cleanStake * 3;
    }
  } else {
    const wheelRoll = rng();
    const mult = wheelRoll < 0.08 ? 3.5 : wheelRoll < 0.24 ? 2.5 : wheelRoll < 0.52 ? 1.5 : wheelRoll < 0.72 ? 0.5 : 0;
    const payout = Math.round(cleanStake * mult);
    coinDelta = payout - cleanStake;
    won = coinDelta > 0;
    rollSummaryTh = `วงล้อออกตัวคูณ ×${mult}`;
  }

  const nextHeat = clamp((state.denHeat || 0) + 18, 0, 100);
  const nextWanted = nextHeat >= 65 ? clamp(state.wantedLevel + 1, 0, 5) : state.wantedLevel;
  const mafiaBonus = won && state.underworldFaction === 'mafia_boss' ? Math.round(coinDelta * 0.15) : 0;
  const finalDelta = coinDelta + mafiaBonus;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 8, 0, getMaxEnergyForState(state)),
    stress: clamp(state.stress + (won ? 5 : 14), 0, 100),
    happiness: clamp(state.happiness + (won ? 8 : -8), 0, 100),
    denHeat: nextHeat,
    wantedLevel: nextWanted,
    illegalGainsTotal: (state.illegalGainsTotal || 0) + (finalDelta > 0 ? finalDelta : 0),
    factionXp: (state.factionXp || 0) + (state.underworldFaction === 'mafia_boss' ? 10 : 0),
    cityLog: appendLog(
      state,
      'police',
      won ? 'warning' : 'danger',
      `เล่นในบ่อนเถื่อน (${rollSummaryTh}) ${finalDelta >= 0 ? `ได้กำไร +${finalDelta}` : `เสีย ${finalDelta}`} เหรียญ · ความเสี่ยงตำรวจ ${Math.round(
        getUndergroundRaidChance({ ...state, denHeat: nextHeat, wantedLevel: nextWanted }, cleanStake) * 100
      )}%`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    caughtByPolice: false,
    rollSummaryTh,
    messageTh: `${rollSummaryTh} · ${
      finalDelta > 0
        ? `ชนะรับกำไร +${finalDelta.toLocaleString()} เหรียญ!${mafiaBonus > 0 ? ` (สายมาเฟีย +${mafiaBonus}🪙)` : ''}`
        : finalDelta === 0
          ? 'เสมอ คืนทุนเดิมพัน'
          : `แพ้เสีย ${Math.abs(finalDelta).toLocaleString()} เหรียญ`
    }`,
    state: nextState,
    coinDelta: finalDelta,
  };
};

export const tipOffUndergroundDen = (state: LifeCityState): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถแจ้งเบาะแสภายนอกได้', state, coinDelta: 0 };
  }
  if (state.energy < 12) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอช่วยชี้เป้าสายตรวจ (ต้องการ 12 ⚡)', state, coinDelta: 0 };
  }
  const reward = state.careerId === 'police_officer' ? 320 : state.underworldFaction === 'undercover_agent' ? 260 : 160;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 12, 0, getMaxEnergyForState(state)),
    denHeat: 0,
    wantedLevel: Math.max(0, state.wantedLevel - 1),
    karmaPoints: state.karmaPoints + 14,
    creditScore: clamp(state.creditScore + 8, 300, 850),
    happiness: clamp(state.happiness + 10, 0, 100),
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    cityLog: appendLog(state, 'police', 'success', `แจ้งเบาะแสทลายบ่อนเถื่อนสำเร็จ! รับรางวัลพลเมืองดี +${reward} เหรียญ`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `สายตรวจเข้าทลายบ่อนลับสำเร็จ! รับเงินรางวัล +${reward} เหรียญ · +14 แต้มบุญ`,
    state: nextState,
    coinDelta: reward,
    xpGain: 25,
  };
};

export const servePrisonLabor = (state: LifeCityState): CityActionResult => {
  if (state.jailDaysRemaining <= 0) {
    return { ok: false, messageTh: '', errorTh: 'คุณไม่ได้ถูกคุมขังอยู่ในขณะนี้', state, coinDelta: 0 };
  }
  if (state.energy < 24) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอทำงานลดโทษในเรือนจำ (ต้องการ 24 ⚡)', state, coinDelta: 0 };
  }
  const nextJail = Math.max(0, state.jailDaysRemaining - 1);
  const allowance = 35;
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 24, 0, getMaxEnergyForState(state)),
    jailDaysRemaining: nextJail,
    wantedLevel: nextJail === 0 ? Math.max(0, state.wantedLevel - 1) : state.wantedLevel,
    karmaPoints: state.karmaPoints + 8,
    stress: clamp(state.stress - 6, 0, 100),
    cityLog: appendLog(
      state,
      'police',
      'info',
      nextJail === 0
        ? `ทำงานบำเพ็ญประโยชน์ในเรือนจำครบกำหนด! พ้นโทษวันนี้และรับเบี้ยเลี้ยง +${allowance} เหรียญ`
        : `ทำงานช่างในเรือนจำ ลดโทษเหลือ ${nextJail} วัน (+${allowance} เหรียญ)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh:
      nextJail === 0
        ? `พ้นโทษเรียบร้อย! กลับคืนสู่อิสรภาพพร้อมเบี้ยเลี้ยง +${allowance} เหรียญ`
        : `บำเพ็ญประโยชน์ในเรือนจำ ลดวันคุมขังเหลือ ${nextJail} วัน (+${allowance} เหรียญ)`,
    state: nextState,
    coinDelta: allowance,
    xpGain: 15,
  };
};

// === 1. MAFIA / SYNDICATE VS UNDERCOVER AGENT PATH ===
export const chooseUnderworldFaction = (
  state: LifeCityState,
  faction: 'mafia_boss' | 'undercover_agent'
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถเปลี่ยนสังกัดลับได้', state, coinDelta: 0 };
  }
  if (faction === 'undercover_agent' && (state.wantedLevel > 0 || state.criminalRecord > 0)) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'สายลับนอกเครื่องแบบต้องไม่มีหมายจับหรือคดีติดตัว (ชำระค่าปรับ/ล้างประวัติที่ศาลจำลองก่อน)',
      state,
      coinDelta: 0,
    };
  }
  const label = faction === 'mafia_boss' ? 'เจ้าพ่อบ่อนลับ / สายเทา (Mafia Syndicate)' : 'สายลับนอกเครื่องแบบ (Undercover Agent)';
  const nextState: LifeCityState = {
    ...state,
    underworldFaction: faction,
    factionXp: Math.max(10, state.factionXp || 0),
    cityLog: appendLog(state, 'police', faction === 'mafia_boss' ? 'warning' : 'success', `เข้าร่วมเส้นทางลับ: ${label}`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ประจำการสาย "${label}" เรียบร้อย! ปลดล็อกภารกิจพิเศษแล้ว`,
    state: nextState,
    coinDelta: 0,
    xpGain: 15,
  };
};

export const runMafiaSyndicateOp = (
  state: LifeCityState,
  op: 'collect_tribute' | 'launder_money' | 'bribe_inspector',
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ในเรือนจำ ไม่สามารถสั่งการลูกน้องได้', state, coinDelta: 0 };
  }
  if (state.underworldFaction !== 'mafia_boss') {
    return { ok: false, messageTh: '', errorTh: 'กรุณาเลือกเข้าสังกัด "สายมาเฟีย / เจ้ามือเถื่อน" ก่อน', state, coinDelta: 0 };
  }

  if (op === 'bribe_inspector') {
    const cost = 180;
    if (currentCoins < cost) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอจ่ายค่าปิดปากสายตรวจ (ต้องการ ${cost}🪙)`, state, coinDelta: 0 };
    }
    const auditBust = rng() < 0.12;
    if (auditBust) {
      const fine = Math.min(currentCoins, 420);
      const nextState: LifeCityState = {
        ...state,
        wantedLevel: clamp(state.wantedLevel + 2, 1, 5),
        criminalRecord: state.criminalRecord + 1,
        jailDaysRemaining: 2,
        totalFinesPaid: (state.totalFinesPaid || 0) + fine,
        creditScore: clamp(state.creditScore - 30, 300, 850),
        cityLog: appendLog(state, 'police', 'danger', `ติดสินบนพลาด! เจอสายตรวจตงฉินรวบตัว ปรับ -${fine}🪙 และติดคุก 2 วัน`),
        updatedAt: new Date().toISOString(),
      };
      return {
        ok: true,
        caughtByPolice: true,
        messageTh: `ติดสินบนไม่สำเร็จ โดนซ้อนแผนจับ! ปรับ -${fine}🪙 · ติดคุก 2 วัน`,
        state: nextState,
        coinDelta: -fine,
      };
    }
    const nextState: LifeCityState = {
      ...state,
      denHeat: Math.max(0, Math.round((state.denHeat || 0) * 0.35)),
      mafiaProtectionUntilDay: state.day + 1,
      factionXp: (state.factionXp || 0) + 15,
      cityLog: appendLog(state, 'police', 'warning', `เคลียร์ทางมืดสำเร็จ! ลดความเสี่ยงตำรวจบุกบ่อนลง -12% นาน 2 วัน`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `เคลียร์เส้นสายเรียบร้อย (-${cost}🪙) ความเสี่ยงตำรวจบุกลดลงและ Heat ลดฮวบ!`,
      state: nextState,
      coinDelta: -cost,
    };
  }

  if (op === 'launder_money') {
    const dirtyPool = state.illegalGainsTotal || 0;
    if (dirtyPool < 100) {
      return { ok: false, messageTh: '', errorTh: 'ยังไม่มีกำไรสายเทารอฟอกเข้าบัญชี (เล่นบ่อนหรือเก็บส่วยก่อน)', state, coinDelta: 0 };
    }
    if (state.energy < 14) {
      return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอฟอกเงินเข้าบริษัทนอมินี (ต้องการ 14 ⚡)', state, coinDelta: 0 };
    }
    const amountToClean = Math.min(dirtyPool, 600);
    const fee = Math.round(amountToClean * 0.15);
    const cleanCredit = amountToClean - fee;
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 14, 0, getMaxEnergyForState(state)),
      illegalGainsTotal: dirtyPool - amountToClean,
      bankSavings: state.bankSavings + Math.round(cleanCredit * 0.3),
      denHeat: Math.max(0, (state.denHeat || 0) - 20),
      factionXp: (state.factionXp || 0) + 18,
      cityLog: appendLog(state, 'bank', 'warning', `ฟอกกำไรสายเทา ${amountToClean}🪙 สำเร็จ (ฝากเข้าบัญชีปลอดภัย +${Math.round(cleanCredit * 0.3)}🪙)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ฟอกยอดสายเทาเข้าบัญชีธนาคาร +${Math.round(cleanCredit * 0.3)}🪙 และลด Heat -20`,
      state: nextState,
      coinDelta: 0,
      xpGain: 15,
    };
  }

  // collect_tribute
  if (state.energy < 18) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอเดินเก็บส่วยย่านมืด (ต้องการ 18 ⚡)', state, coinDelta: 0 };
  }
  const caught = rng() < 0.24;
  if (caught) {
    const fine = Math.min(currentCoins, 380);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 18, 0, getMaxEnergyForState(state)),
      wantedLevel: clamp(state.wantedLevel + 2, 1, 5),
      criminalRecord: state.criminalRecord + 1,
      jailDaysRemaining: 2,
      totalFinesPaid: (state.totalFinesPaid || 0) + fine,
      creditScore: clamp(state.creditScore - 28, 300, 850),
      cityLog: appendLog(state, 'police', 'danger', `เดินเก็บส่วยพลาดโดนตำรวจซุ่มจับ! ปรับ -${fine}🪙 และติดคุก 2 วัน`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      caughtByPolice: true,
      messageTh: `สายตรวจซุ่มจับระหว่างเก็บส่วย! ปรับ -${fine}🪙 และติดคุก 2 วัน`,
      state: nextState,
      coinDelta: -fine,
    };
  }
  const tribute = 320 + Math.min(180, Math.floor((state.factionXp || 0) / 2));
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 18, 0, getMaxEnergyForState(state)),
    denHeat: clamp((state.denHeat || 0) + 16, 0, 100),
    wantedLevel: clamp(state.wantedLevel + (rng() < 0.4 ? 1 : 0), 0, 5),
    illegalGainsTotal: (state.illegalGainsTotal || 0) + tribute,
    factionXp: (state.factionXp || 0) + 20,
    karmaPoints: Math.max(0, state.karmaPoints - 8),
    cityLog: appendLog(state, 'police', 'warning', `เก็บส่วยบ่อนย่านมืดสำเร็จ +${tribute}🪙 (Heat เพิ่ม)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เก็บค่าคุ้มครองย่านมืดรับ +${tribute.toLocaleString()} เหรียญ!`,
    state: nextState,
    coinDelta: tribute,
    xpGain: 20,
  };
};

export const runUndercoverStingOp = (
  state: LifeCityState,
  op: 'sting_scammer_ring' | 'sting_gambling_boss' | 'trace_black_market',
  rng: () => number = Math.random
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถออกปฏิบัติการสายลับได้', state, coinDelta: 0 };
  }
  if (state.underworldFaction !== 'undercover_agent') {
    return { ok: false, messageTh: '', errorTh: 'กรุณาสมัครสังกัด "สายลับนอกเครื่องแบบ" ก่อนปฏิบัติการ', state, coinDelta: 0 };
  }
  const energyCost = op === 'sting_gambling_boss' ? 22 : op === 'sting_scammer_ring' ? 18 : 16;
  if (state.energy < energyCost) {
    return { ok: false, messageTh: '', errorTh: `พลังงานไม่พอปฏิบัติการสายลับ (ต้องการ ${energyCost} ⚡)`, state, coinDelta: 0 };
  }

  const ambushHurt = rng() < 0.16;
  const hpLoss = ambushHurt ? 8 : 0;
  const bountyMap = {
    sting_scammer_ring: 350,
    sting_gambling_boss: 480,
    trace_black_market: 290,
  };
  const labelMap = {
    sting_scammer_ring: 'ล่อซื้อทลายรังแก๊งคอลเซ็นเตอร์',
    sting_gambling_boss: 'แฝงตัวรวบเจ้ามือบ่อนเถื่อนรายใหญ่',
    trace_black_market: 'แกะรอยยึดของเถื่อนตลาดมืด',
  };
  const reward = bountyMap[op] + Math.min(160, Math.floor((state.factionXp || 0) / 2));
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - energyCost, 0, getMaxEnergyForState(state)),
    health: clamp(state.health - hpLoss, 10, 100),
    denHeat: op === 'sting_gambling_boss' ? 0 : state.denHeat,
    suspicionLevel: op === 'trace_black_market' ? Math.max(0, (state.suspicionLevel || 0) - 20) : state.suspicionLevel,
    scamsAvoidedCount: (state.scamsAvoidedCount || 0) + (op === 'sting_scammer_ring' ? 1 : 0),
    thievesFendedCount: (state.thievesFendedCount || 0) + (op === 'trace_black_market' ? 1 : 0),
    creditScore: clamp(state.creditScore + 10, 300, 850),
    karmaPoints: state.karmaPoints + 15,
    factionXp: (state.factionXp || 0) + 22,
    dailyStats: { ...state.dailyStats, goodDeedsToday: state.dailyStats.goodDeedsToday + 1 },
    cityLog: appendLog(
      state,
      'police',
      'success',
      `ปฏิบัติการสายลับ "${labelMap[op]}" สำเร็จ! รับโบนัส +${reward}🪙 · เครดิต +10`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ภารกิจสายลับ "${labelMap[op]}" สำเร็จ! รับ +${reward}🪙${ambushHurt ? ' (ปะทะเจ็บ -8 HP)' : ''}`,
    state: nextState,
    coinDelta: reward,
    xpGain: 28,
  };
};

// === 2. HOME/MOBILE SECURITY & CYBER FRAUD INSURANCE ===
export const buySecurityUpgrade = (
  state: LifeCityState,
  upgradeId: CitySecurityUpgradeId,
  currentCoins: number
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถติดตั้งระบบความปลอดภัยได้', state, coinDelta: 0 };
  }
  const def = CITY_SECURITY_UPGRADES.find((u) => u.id === upgradeId);
  if (!def) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบแพ็กเกจความปลอดภัยที่เลือก', state, coinDelta: 0 };
  }
  const owned = state.securityUpgrades || [];
  if (upgradeId !== 'cyber_fraud_insurance' && owned.includes(upgradeId)) {
    return { ok: false, messageTh: '', errorTh: `คุณติดตั้ง "${def.nameTh}" เรียบร้อยแล้ว`, state, coinDelta: 0 };
  }
  if (upgradeId === 'cyber_fraud_insurance' && (state.fraudInsuranceUntilDay || 0) >= state.day + 5) {
    return { ok: false, messageTh: '', errorTh: `กรมธรรม์ประกันภัยไซเบอร์ยังคุ้มครองอยู่ถึงวันที่ ${state.fraudInsuranceUntilDay}`, state, coinDelta: 0 };
  }
  if (currentCoins < def.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอติดตั้ง (ต้องการ ${def.priceCoins}🪙)`, state, coinDelta: 0 };
  }

  const nextOwned = owned.includes(upgradeId) ? owned : [...owned, upgradeId];
  const nextInsUntil =
    upgradeId === 'cyber_fraud_insurance'
      ? Math.max(state.day, state.fraudInsuranceUntilDay || state.day) + (def.durationDays || 7)
      : state.fraudInsuranceUntilDay || 0;

  const nextState: LifeCityState = {
    ...state,
    securityUpgrades: nextOwned,
    fraudInsuranceUntilDay: nextInsUntil,
    happiness: clamp(state.happiness + 6, 0, 100),
    stress: clamp(state.stress - 8, 0, 100),
    cityLog: appendLog(state, 'police', 'success', `ติดตั้งระบบป้องกันภัย "${def.nameTh}" สำเร็จ (-${def.priceCoins}🪙)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ติดตั้ง "${def.nameTh}" สำเร็จ! ${def.perkTh}`,
    state: nextState,
    coinDelta: -def.priceCoins,
    xpGain: 16,
  };
};

// === 3. BLACK MARKET & PAWNSHOP ===
export const pawnCityAsset = (
  state: LifeCityState,
  sourceType: PawnedAssetRecord['sourceType'],
  itemId: string
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ระหว่างคุมขัง ไม่สามารถจำนำทรัพย์สินได้', state, coinDelta: 0 };
  }
  if ((state.pawnedItems || []).length >= 8) {
    return { ok: false, messageTh: '', errorTh: 'มีตั๋วจำนำค้างสูงสุด 8 รายการแล้ว กรุณาไถ่ถอนก่อน', state, coinDelta: 0 };
  }

  let labelTh = '';
  let basePrice = 0;
  let nextBag = { ...state.bag };
  let nextFurniture = [...(state.ownedFurniture || [])];
  let nextHoldings = { ...state.commodityHoldings };

  if (sourceType === 'bag_item') {
    const qty = nextBag[itemId as CityInventoryItemId] || 0;
    const item = CITY_SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item || qty <= 0) {
      return { ok: false, messageTh: '', errorTh: 'ไม่มีไอเทมชิ้นนี้ในกระเป๋าให้จำนำ', state, coinDelta: 0 };
    }
    labelTh = item.nameTh;
    basePrice = item.priceCoins;
    nextBag = { ...nextBag, [itemId]: qty - 1 };
  } else if (sourceType === 'furniture') {
    const furn = CITY_FURNITURE.find((f) => f.id === itemId);
    if (!furn || !nextFurniture.includes(itemId as CityFurnitureId)) {
      return { ok: false, messageTh: '', errorTh: 'คุณไม่ได้เป็นเจ้าของเฟอร์นิเจอร์ชิ้นนี้', state, coinDelta: 0 };
    }
    labelTh = furn.nameTh;
    basePrice = furn.priceCoins;
    nextFurniture = nextFurniture.filter((f) => f !== itemId);
  } else {
    const qty = nextHoldings[itemId] || 0;
    const comm = CITY_MARKET_COMMODITIES.find((c) => c.id === itemId);
    if (!comm || qty <= 0) {
      return { ok: false, messageTh: '', errorTh: 'ไม่มีสินค้าตลาดกลางชิ้นนี้ให้จำนำ', state, coinDelta: 0 };
    }
    labelTh = `${comm.nameTh} (1 ${comm.unitTh})`;
    basePrice = getCommodityCurrentPrice(state, itemId);
    nextHoldings = { ...nextHoldings, [itemId]: qty - 1 };
  }

  const pawnLoanCoins = Math.max(25, Math.round(basePrice * 0.65));
  const redeemCostCoins = Math.max(pawnLoanCoins + 10, Math.round(pawnLoanCoins * 1.15));
  const ticket: PawnedAssetRecord = {
    id: `pawn-${state.day}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    sourceType,
    itemId,
    labelTh,
    pawnLoanCoins,
    redeemCostCoins,
    dueDay: state.day + 5,
  };

  const nextState: LifeCityState = {
    ...state,
    bag: nextBag,
    ownedFurniture: nextFurniture,
    commodityHoldings: nextHoldings,
    pawnedItems: [...(state.pawnedItems || []), ticket],
    cityLog: appendLog(state, 'market', 'info', `จำนำ "${labelTh}" รับเงินด่วน +${pawnLoanCoins}🪙 (ไถ่คืน ${redeemCostCoins}🪙 ภายในวันที่ ${ticket.dueDay})`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `จำนำ "${labelTh}" รับเงินสดทันที +${pawnLoanCoins}🪙 (กำหนดไถ่คืนวันที่ ${ticket.dueDay})`,
    state: nextState,
    coinDelta: pawnLoanCoins,
  };
};

export const redeemPawnedAsset = (
  state: LifeCityState,
  pawnId: string,
  currentCoins: number
): CityActionResult => {
  const ticket = (state.pawnedItems || []).find((p) => p.id === pawnId);
  if (!ticket) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบตั๋วจำนำรายการนี้', state, coinDelta: 0 };
  }
  if (currentCoins < ticket.redeemCostCoins) {
    return { ok: false, messageTh: '', errorTh: `เงินไม่พอไถ่ถอน (ต้องการ ${ticket.redeemCostCoins}🪙)`, state, coinDelta: 0 };
  }

  let nextBag = { ...state.bag };
  let nextFurniture = [...(state.ownedFurniture || [])];
  let nextHoldings = { ...state.commodityHoldings };

  if (ticket.sourceType === 'bag_item') {
    const id = ticket.itemId as CityInventoryItemId;
    nextBag = { ...nextBag, [id]: (nextBag[id] || 0) + 1 };
  } else if (ticket.sourceType === 'furniture') {
    const id = ticket.itemId as CityFurnitureId;
    if (!nextFurniture.includes(id)) nextFurniture = [...nextFurniture, id];
  } else {
    nextHoldings = { ...nextHoldings, [ticket.itemId]: (nextHoldings[ticket.itemId] || 0) + 1 };
  }

  const nextState: LifeCityState = {
    ...state,
    bag: nextBag,
    ownedFurniture: nextFurniture,
    commodityHoldings: nextHoldings,
    pawnedItems: (state.pawnedItems || []).filter((p) => p.id !== pawnId),
    creditScore: clamp(state.creditScore + 4, 300, 850),
    cityLog: appendLog(state, 'market', 'success', `ไถ่ถอน "${ticket.labelTh}" คืนจากโรงรับจำนำ (-${ticket.redeemCostCoins}🪙)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ไถ่ถอน "${ticket.labelTh}" คืนเรียบร้อย! (-${ticket.redeemCostCoins}🪙)`,
    state: nextState,
    coinDelta: -ticket.redeemCostCoins,
  };
};

export const buyBlackMarketItem = (
  state: LifeCityState,
  itemId: BlackMarketItemId,
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'อยู่ในห้องขัง ไม่สามารถติดต่อนายหน้าตลาดมืดได้', state, coinDelta: 0 };
  }
  const item = BLACK_MARKET_ITEMS.find((i) => i.id === itemId);
  if (!item) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบสินค้าในตลาดมืด', state, coinDelta: 0 };
  }
  if (currentCoins < item.priceCoins) {
    return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอซื้อของตลาดมืด (ต้องการ ${item.priceCoins}🪙)`, state, coinDelta: 0 };
  }

  const nextSuspicion = clamp((state.suspicionLevel || 0) + item.suspicionGain, 0, 100);
  const checkChance = nextSuspicion >= 70 ? 0.35 : nextSuspicion >= 45 ? 0.16 : 0.06;
  const busted = rng() < checkChance;

  if (busted) {
    const fine = Math.min(currentCoins, item.priceCoins + 180);
    const nextState: LifeCityState = {
      ...state,
      suspicionLevel: 20,
      wantedLevel: clamp(state.wantedLevel + 1, 1, 5),
      criminalRecord: state.criminalRecord + 1,
      totalFinesPaid: (state.totalFinesPaid || 0) + fine,
      creditScore: clamp(state.creditScore - 18, 300, 850),
      cityLog: appendLog(state, 'police', 'danger', `ด่านตรวจยึดของเถื่อน "${item.nameTh}" จากตลาดมืด! ถูกปรับ -${fine}🪙 และติดหมายจับ`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      caughtByPolice: true,
      messageTh: `สายตรวจค้นเจอของเถื่อนตลาดมืด! ยึดสินค้าและปรับ -${fine}🪙 (+1 ★ หมายจับ)`,
      state: nextState,
      coinDelta: -fine,
    };
  }

  const prevBag = state.blackMarketBag || {};
  const nextState: LifeCityState = {
    ...state,
    suspicionLevel: nextSuspicion,
    scannerUntilDay: itemId === 'police_scanner' ? state.day : state.scannerUntilDay,
    blackMarketBag:
      itemId === 'police_scanner'
        ? prevBag
        : { ...prevBag, [itemId]: (prevBag[itemId] || 0) + 1 },
    cityLog: appendLog(state, 'police', 'warning', `แอบซื้อ "${item.nameTh}" จากตลาดมืด (-${item.priceCoins}🪙 · ความน่าสงสัย ${nextSuspicion}%)`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh:
      itemId === 'police_scanner'
        ? `เปิดใช้งาน "${item.nameTh}" ตลอดวันนี้! โอกาสตำรวจบุกบ่อนลด -10%`
        : `ซื้อ "${item.nameTh}" เก็บเข้ากระเป๋าลับแล้ว (ความน่าสงสัย ${nextSuspicion}%)`,
    state: nextState,
    coinDelta: -item.priceCoins,
  };
};

export const useBlackMarketItem = (
  state: LifeCityState,
  itemId: BlackMarketItemId,
  rng: () => number = Math.random
): CityActionResult => {
  const bag = state.blackMarketBag || {};
  const qty = bag[itemId] || 0;
  if (qty <= 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีไอเทมตลาดมืดชิ้นนี้ในกระเป๋า', state, coinDelta: 0 };
  }
  const nextBag = { ...bag, [itemId]: qty - 1 };

  if (itemId === 'burner_phone') {
    const nextState: LifeCityState = {
      ...state,
      blackMarketBag: nextBag,
      denHeat: Math.max(0, (state.denHeat || 0) - 25),
      cityLog: appendLog(state, 'police', 'info', 'ใช้ซิมม้ากลบร่องรอยในซอยมืด ลดความร้อนบ่อน -25'),
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, messageTh: 'ใช้ซิมม้าเรียบร้อย! ความร้อนในบ่อน (Heat) ลดลง -25', state: nextState, coinDelta: 0 };
  }

  if (itemId === 'fake_alibi_pass') {
    const nextState: LifeCityState = {
      ...state,
      blackMarketBag: nextBag,
      wantedLevel: Math.max(0, state.wantedLevel - 1),
      cityLog: appendLog(state, 'police', 'warning', 'ใช้บัตรพยานเท็จสับขาหลอก ลดดาวหมายจับ -1 ★'),
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, messageTh: 'ใช้ข้ออ้างพยานเท็จ! ลดดาวหมายจับลง 1 ★', state: nextState, coinDelta: 0 };
  }

  if (itemId === 'luxury_smuggled_watch') {
    const nextState: LifeCityState = {
      ...state,
      blackMarketBag: nextBag,
      bag: { ...state.bag, luxury_watch: (state.bag.luxury_watch || 0) + 1 },
      happiness: clamp(state.happiness + 24, 0, 100),
      cityLog: appendLog(state, 'market', 'info', 'สวมใส่นาฬิกาหรู (+24 ความสุข · ย้ายเข้ากระเป๋าหลักพร้อมจำนำได้ด้วย!)'),
      updatedAt: new Date().toISOString(),
    };
    return { ok: true, messageTh: 'ใส่นาฬิกาหรูหนีภาษี! ความสุข +24 และเพิ่มลงกระเป๋าหลักแล้ว', state: nextState, coinDelta: 0 };
  }

  // insider_lotto_tip
  const luckyNum = String(Math.floor(rng() * 100)).padStart(2, '0');
  const ticket: LotteryTicket = {
    id: `vip-tip-${state.day}-${Date.now()}`,
    numberStr: luckyNum,
    tier: 'vip',
    costCoins: 0,
    boughtDay: state.day,
  };
  const nextState: LifeCityState = {
    ...state,
    blackMarketBag: nextBag,
    lotteryTickets: [...(state.lotteryTickets || []), ticket].slice(0, 10),
    cityLog: appendLog(state, 'market', 'success', `ใช้โพยเลขวงใน! ได้รับสลาก VIP เลขเด็ด "${luckyNum}" ฟรี 1 ใบ`),
    updatedAt: new Date().toISOString(),
  };
  return { ok: true, messageTh: `รับตั๋วสลาก VIP เลขวงใน "${luckyNum}" เข้ามือแล้ว!`, state: nextState, coinDelta: 0 };
};

// === 4. MULTI-STEP SCAM SAGA (2-3 STEP PROGRESSIVE SCAM) ===
export const triggerMultiStepScam = (
  state: LifeCityState,
  sagaId?: MultiStepScamId,
  rng: () => number = Math.random
): LifeCityState => {
  const chosen =
    (sagaId ? MULTI_STEP_SCAMS.find((s) => s.id === sagaId) : undefined) ||
    MULTI_STEP_SCAMS[Math.floor(rng() * MULTI_STEP_SCAMS.length) % MULTI_STEP_SCAMS.length];
  return {
    ...state,
    activeMultiStepScam: {
      sagaId: chosen.id,
      step: 1,
      investedTotal: 0,
      baitReturnedTotal: 0,
      startedDay: state.day,
      lastActionDay: state.day,
    },
    updatedAt: new Date().toISOString(),
  };
};

export const advanceMultiStepScam = (
  state: LifeCityState,
  choice: 'trust_proceed' | 'withdraw_and_report' | 'block_end',
  currentCoins: number
): CityActionResult => {
  const active = state.activeMultiStepScam;
  if (!active) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีดีลชวนลงทุนต่อเนื่องที่รอตัดสินใจ', state, coinDelta: 0 };
  }
  const saga = MULTI_STEP_SCAMS.find((s) => s.id === active.sagaId) || MULTI_STEP_SCAMS[0];
  const hasScamShield = (state.securityUpgrades || []).includes('scam_shield_app');
  const hasFraudInsurance = (state.fraudInsuranceUntilDay || 0) >= state.day;
  const isUndercover = state.underworldFaction === 'undercover_agent';

  if (choice === 'block_end') {
    const nextState: LifeCityState = {
      ...state,
      activeMultiStepScam: null,
      scamsAvoidedCount: (state.scamsAvoidedCount || 0) + 1,
      creditScore: clamp(state.creditScore + 6, 300, 850),
      cityLog: appendLog(state, 'overview', 'info', `ตัดสายและบล็อก "${saga.titleTh}" ในขั้นที่ ${active.step}/3 ได้ทัน! (+6 Credit)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ถอนตัวและบล็อก "${saga.personaTh}" ทันเวลา! (+6 Credit)`,
      state: nextState,
      coinDelta: 0,
      xpGain: 12,
    };
  }

  if (choice === 'withdraw_and_report') {
    const baseBounty = active.step === 3 ? saga.steps[2].reportBountyCoins : active.step === 2 ? 260 : 150;
    const mult = (state.careerId === 'police_officer' ? 1.5 : 1) * (isUndercover ? 1.35 : 1) * (hasScamShield ? 1.2 : 1);
    const bounty = Math.round(baseBounty * mult);
    const nextState: LifeCityState = {
      ...state,
      activeMultiStepScam: null,
      scamsAvoidedCount: (state.scamsAvoidedCount || 0) + 1,
      factionXp: (state.factionXp || 0) + (isUndercover ? 20 : 0),
      creditScore: clamp(state.creditScore + 15, 300, 850),
      karmaPoints: state.karmaPoints + 12,
      cityLog: appendLog(state, 'police', 'success', `รวบรวมแชทหลักฐาน "${saga.titleTh}" แจ้งตำรวจรวบยกแก๊ง! รับรางวัล +${bounty}🪙`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `แจ้งจับขบวนการ "${saga.titleTh}" สำเร็จ! รับรางวัลนำจับ +${bounty}🪙 · Credit +15`,
      state: nextState,
      coinDelta: bounty,
      xpGain: 28,
    };
  }

  // trust_proceed
  if (active.step === 1) {
    const s1 = saga.steps[0];
    if (currentCoins < s1.baitInvestCoins) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอลองโอนขั้นแรก (${s1.baitInvestCoins}🪙)`, state, coinDelta: 0 };
    }
    const netBaitProfit = s1.baitReturnCoins - s1.baitInvestCoins;
    const nextState: LifeCityState = {
      ...state,
      activeMultiStepScam: {
        ...active,
        step: 2,
        investedTotal: active.investedTotal + s1.baitInvestCoins,
        baitReturnedTotal: active.baitReturnedTotal + s1.baitReturnCoins,
        lastActionDay: state.day,
      },
      happiness: clamp(state.happiness + 8, 0, 100),
      cityLog: appendLog(
        state,
        'overview',
        'warning',
        `ดีล "${saga.personaTh}" ขั้น 1/3 โอนกำไรล่อใจกลับมาจริง +${netBaitProfit}🪙! (ระวังขั้นที่ 2 จะขอให้ลงหนักขึ้น)`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `รอบแรกได้กำไรโอนคืนมาจริง +${netBaitProfit}🪙! แต่อีกฝ่ายกำลังทักมาชวนอัปเกรดขั้นที่ 2...`,
      state: nextState,
      coinDelta: netBaitProfit,
    };
  }

  if (active.step === 2) {
    const s2 = saga.steps[1];
    const paid = Math.min(currentCoins, s2.demandCoins);
    const nextState: LifeCityState = {
      ...state,
      activeMultiStepScam: {
        ...active,
        step: 3,
        investedTotal: active.investedTotal + paid,
        lastActionDay: state.day,
      },
      stress: clamp(state.stress + 12, 0, 100),
      cityLog: appendLog(
        state,
        'overview',
        'warning',
        `โอนพอร์ตใหญ่ขั้น 2/3 (-${paid}🪙) ให้ "${saga.personaTh}" แล้ว! ล่าสุดระบบแจ้งล็อกถอนเงินเข้าขั้น 3!`
      ),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `โอนเข้าพอร์ตใหญ่ -${paid}🪙 แล้ว... จู่ๆ ระบบก็ล็อกปุ่มถอนเงิน! (เข้าสู่ขั้นสุดท้าย 3/3)`,
      state: nextState,
      coinDelta: -paid,
    };
  }

  // Step 3 trap springs!
  const s3 = saga.steps[2];
  const rawDemand = Math.min(currentCoins, s3.finalDemandCoins);
  const afterShield = hasScamShield ? Math.round(rawDemand * 0.4) : rawDemand;
  const insuranceBack = hasFraudInsurance ? Math.round(afterShield * 0.75) : 0;
  const lostFinal = Math.max(0, afterShield - insuranceBack);
  const totalEverLost = active.investedTotal + lostFinal - active.baitReturnedTotal;

  const nextState: LifeCityState = {
    ...state,
    activeMultiStepScam: null,
    scamLossesTotal: (state.scamLossesTotal || 0) + Math.max(lostFinal, totalEverLost),
    creditScore: clamp(state.creditScore - 26, 300, 850),
    happiness: clamp(state.happiness - 22, 0, 100),
    stress: clamp(state.stress + 26, 0, 100),
    cityLog: appendLog(
      state,
      'overview',
      'danger',
      `โดนขบวนการ "${saga.titleTh}" เชิดเงินหนี! เสียก้อนสุดท้าย -${lostFinal}🪙 (ไปฟ้องศาลจำลองเพื่อทวงเงินคืนได้!)`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `โดนเชิดเงินปิดหนี! เสียเพิ่มอีก -${lostFinal}🪙 (${s3.redFlagTh}) · สามารถไปฟ้องศาลจำลองทวงคืนได้!`,
    state: nextState,
    coinDelta: -lostFinal,
  };
};

// === 5. MOCK COURTROOM & CREDIT BUREAU ===
export const performCourtAction = (
  state: LifeCityState,
  action: 'sue_scammer_court' | 'appeal_bail_reduction' | 'expunge_criminal_record' | 'credit_bureau_repair',
  currentCoins: number,
  rng: () => number = Math.random
): CityActionResult => {
  if (action === 'appeal_bail_reduction') {
    if (state.jailDaysRemaining <= 0) {
      return { ok: false, messageTh: '', errorTh: 'คุณไม่ได้อยู่ระหว่างคุมขัง', state, coinDelta: 0 };
    }
    if (state.energy < 12) {
      return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอยื่นคำร้องอุทธรณ์ต่อศาล (ต้องการ 12 ⚡)', state, coinDelta: 0 };
    }
    const fee = 60;
    if (currentCoins < fee) {
      return { ok: false, messageTh: '', errorTh: `ต้องการค่าธรรมเนียมศาล ${fee}🪙`, state, coinDelta: 0 };
    }
    const reducedDays = Math.max(0, state.jailDaysRemaining - 1);
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 12, 0, getMaxEnergyForState(state)),
      jailDaysRemaining: reducedDays,
      wantedLevel: Math.max(0, state.wantedLevel - 1),
      cityLog: appendLog(state, 'police', 'info', `ศาลอนุมัติคำร้องลดโทษคุมขังเหลือ ${reducedDays} วัน และลดดาวหมายจับ -1 ★`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ศาลรับอุทธรณ์! ลดวันคุมขังเหลือ ${reducedDays} วัน และลดหมายจับ 1 ★ (-${fee}🪙)`,
      state: nextState,
      coinDelta: -fee,
    };
  }

  if (state.jailDaysRemaining > 0) {
    return { ok: false, messageTh: '', errorTh: 'กรุณาอุทธรณ์ลดโทษหรือพ้นโทษก่อนดำเนินการทางแพ่ง/เครดิตบูโร', state, coinDelta: 0 };
  }

  if (action === 'sue_scammer_court') {
    const recoverable = state.scamLossesTotal || 0;
    if (recoverable <= 0) {
      return { ok: false, messageTh: '', errorTh: 'ยังไม่มียอดเสียหายจาก Scammer ให้ฟ้องร้องเรียกคืน', state, coinDelta: 0 };
    }
    if (state.energy < 14) {
      return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอขึ้นเบิกความที่ศาลจำลอง (ต้องการ 14 ⚡)', state, coinDelta: 0 };
    }
    const courtFee = 90;
    if (currentCoins < courtFee) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอจ่ายค่าธรรมเนียมยื่นฟ้องศาล (${courtFee}🪙)`, state, coinDelta: 0 };
    }
    const winOdds =
      state.careerId === 'police_officer' || state.underworldFaction === 'undercover_agent'
        ? 0.92
        : (state.securityUpgrades || []).includes('scam_shield_app')
          ? 0.85
          : 0.72;
    const won = rng() < winOdds;
    if (!won) {
      const nextState: LifeCityState = {
        ...state,
        energy: clamp(state.energy - 14, 0, getMaxEnergyForState(state)),
        stress: clamp(state.stress + 8, 0, 100),
        cityLog: appendLog(state, 'police', 'warning', `ศาลยกคำร้องคดีมิจฉาชีพชั่วคราว (พยานหลักฐานยังไม่พอ · เสียค่าธรรมเนียม -${courtFee}🪙)`),
        updatedAt: new Date().toISOString(),
      };
      return {
        ok: true,
        messageTh: `หลักฐานยังไม่ครบ ศาลเลื่อนพิจารณา (-${courtFee}🪙) ลองสะสมหลักฐานแล้วยื่นฟ้องใหม่ได้`,
        state: nextState,
        coinDelta: -courtFee,
      };
    }

    const recovered = Math.min(recoverable, Math.max(220, Math.round(recoverable * 0.78)));
    const netGain = recovered - courtFee;
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 14, 0, getMaxEnergyForState(state)),
      scamLossesTotal: Math.max(0, recoverable - recovered),
      scamCasesWonCount: (state.scamCasesWonCount || 0) + 1,
      creditScore: clamp(state.creditScore + 25, 300, 850),
      happiness: clamp(state.happiness + 14, 0, 100),
      cityLog: appendLog(state, 'police', 'success', `ชนะคดีในศาลจำลอง! ยึดทรัพย์มิจฉาชีพคืน +${recovered}🪙 (สุทธิ +${netGain}🪙) · Credit +25`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ศาลพิพากษาให้ชนะคดี! อายัดเงินมิจฉาชีพคืนได้ +${recovered.toLocaleString()}🪙 (สุทธิ +${netGain.toLocaleString()}🪙)`,
      state: nextState,
      coinDelta: netGain,
      xpGain: 30,
    };
  }

  if (action === 'expunge_criminal_record') {
    if (state.criminalRecord <= 0) {
      return { ok: false, messageTh: '', errorTh: 'ประวัติอาชญากรรมของคุณสะอาดเรียบร้อยอยู่แล้ว', state, coinDelta: 0 };
    }
    if (state.wantedLevel > 0) {
      return { ok: false, messageTh: '', errorTh: 'กรุณาเคลียร์ดาวหมายจับที่สถานีตำรวจให้เป็น 0 ก่อนยื่นคำร้องล้างประวัติ', state, coinDelta: 0 };
    }
    if (state.energy < 18) {
      return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอเข้าอบรมคืนคนดีสู่สังคม (ต้องการ 18 ⚡)', state, coinDelta: 0 };
    }
    const fee = Math.min(600, 180 * state.criminalRecord);
    if (currentCoins < fee) {
      return { ok: false, messageTh: '', errorTh: `เงินสดไม่พอจ่ายค่าธรรมเนียมฟื้นฟูสิทธิพลเมือง (${fee}🪙)`, state, coinDelta: 0 };
    }
    const nextState: LifeCityState = {
      ...state,
      energy: clamp(state.energy - 18, 0, getMaxEnergyForState(state)),
      criminalRecord: 0,
      creditScore: clamp(state.creditScore + 35, 300, 850),
      karmaPoints: state.karmaPoints + 12,
      cityLog: appendLog(state, 'police', 'success', `ศาลมีคำสั่งลบประวัติอาชญากรรมทั้งหมดแล้ว! ปลดล็อกอาชีพข้าราชการและสินเชื่อใหญ่ (+35 Credit)`),
      updatedAt: new Date().toISOString(),
    };
    return {
      ok: true,
      messageTh: `ล้างประวัติอาชญากรรมสำเร็จ (-${fee}🪙)! สมัครงานราชการ/ธนาคาร และกู้อสังหาฯ ระดับสูงได้อีกครั้ง`,
      state: nextState,
      coinDelta: -fee,
      xpGain: 25,
    };
  }

  // credit_bureau_repair
  if (state.creditRepairedDay === state.day) {
    return { ok: false, messageTh: '', errorTh: 'วันนี้คุณปรึกษาปรับปรุงเครดิตบูโรไปแล้ว (ลองใหม่ในวันถัดไป)', state, coinDelta: 0 };
  }
  if (state.energy < 10) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอเข้าอบรมวางแผนเครดิตบูโร (ต้องการ 10 ⚡)', state, coinDelta: 0 };
  }
  const fee = 100;
  if (currentCoins < fee) {
    return { ok: false, messageTh: '', errorTh: `ต้องการค่าธรรมเนียมตรวจสอบเครดิตบูโร ${fee}🪙`, state, coinDelta: 0 };
  }
  const nextCredit = clamp(state.creditScore + 30, 300, 850);
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 10, 0, getMaxEnergyForState(state)),
    creditScore: nextCredit,
    creditRepairedDay: state.day,
    cityLog: appendLog(state, 'bank', 'success', `ปรับปรุงประวัติเครดิตบูโรเมืองสำเร็จ! Credit Score เพิ่มเป็น ${nextCredit}`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปรับปรุงข้อมูลเครดิตบูโรเรียบร้อย! คะแนนเครดิตพุ่งเป็น ${nextCredit} (+30)`,
    state: nextState,
    coinDelta: -fee,
    xpGain: 15,
  };
};

// ============================================================================
// === 6. CITY POLITICS, MAYOR ELECTIONS, AUCTIONS & CO-OP GUILD ECONOMY ===
// ============================================================================

export type CityPolicyId = 'balanced' | 'tax_relief' | 'welfare_boost' | 'strict_law';

export interface CityPolicyDef {
  id: CityPolicyId;
  nameTh: string;
  descTh: string;
  livingBillEffectTh: string;
  fineEffectTh: string;
}

export const CITY_POLICIES: CityPolicyDef[] = [
  {
    id: 'balanced',
    nameTh: 'งบสมดุลเมืองพัฒนา',
    descTh: 'คงภาษี ค่าปรับ และค่าครองชีพมาตรฐานอย่างยั่งยืน',
    livingBillEffectTh: 'บิลค่าครองชีพปกติ (100%)',
    fineEffectTh: 'ค่าปรับกฎหมายมาตรฐาน',
  },
  {
    id: 'tax_relief',
    nameTh: 'กระตุ้นเศรษฐกิจ & คืนภาษีผู้ประกอบการ',
    descTh: 'แจกเงินคืนภาษีผู้ทำธุรกิจและคนทำงานรายวัน +28🪙 ทุกวัน',
    livingBillEffectTh: 'รับเงินคืนภาษี +28🪙/วัน',
    fineEffectTh: 'ค่าปรับมาตรฐาน',
  },
  {
    id: 'welfare_boost',
    nameTh: 'รัฐสวัสดิการลดค่าครองชีพ -15%',
    descTh: 'อุดหนุนค่าเช่าบ้าน ไฟฟ้า และสาธารณูปโภคสำหรับนักเรียนทุกคน',
    livingBillEffectTh: 'ลดบิลรายวัน -15%',
    fineEffectTh: 'ค่าปรับมาตรฐาน',
  },
  {
    id: 'strict_law',
    nameTh: 'เมืองปลอดภัย กฎหมายเข้ม 125%',
    descTh: 'เพิ่มค่าปรับคดีอาชญากรรม +25% เพื่อยับยั้งบ่อนและมิจฉาชีพ',
    livingBillEffectTh: 'บิลค่าครองชีพ +5% (งบสายตรวจ)',
    fineEffectTh: 'ค่าปรับ +25% · ปราบปรามเด็ดขาด',
  },
];

export interface MayorCandidateRecord {
  userId: string;
  nameTh: string;
  sloganTh: string;
  proposedPolicy: CityPolicyId;
  votes: number;
  voterIds: string[];
  platformKarma: number;
  registeredAt: string;
}

export interface CityAuctionItem {
  id: string;
  titleTh: string;
  descTh: string;
  districtTh: string;
  dailyYieldCoins: number;
  currentBid: number;
  highestBidderId: string | null;
  highestBidderNameTh: string | null;
  minStep: number;
  closesAfterBids: number;
  bidCount: number;
  claimedByUserId: string | null;
}

export interface P2PFraudDisputeRecord {
  id: string;
  plaintiffId: string;
  plaintiffNameTh: string;
  accusedSellerId: string;
  accusedSellerNameTh: string;
  listingTitleTh: string;
  claimedLossCoins: number;
  reasonTh: string;
  status: 'open' | 'won' | 'dismissed';
  createdAt: string;
}

export interface SpyIntelLogEntry {
  id: string;
  targetUserId: string;
  targetNameTh: string;
  discoveredHeat: number;
  discoveredIllegalGains: number;
  discoveredFaction: UnderworldFactionId;
  verdictTh: string;
  isCorrupt: boolean;
  reported: boolean;
  day: number;
}

export interface CoopTeamMissionLog {
  id: string;
  missionType: 'police_raid_coop' | 'civic_trade_convoy';
  leaderUserId: string;
  leaderNameTh: string;
  partnerNameTh: string;
  rewardCoinsEach: number;
  summaryTh: string;
  createdAt: string;
}

export interface CityGovernanceState {
  schoolId: string;
  electionCycle: number;
  candidates: MayorCandidateRecord[];
  mayorUserId: string | null;
  mayorNameTh: string | null;
  activePolicy: CityPolicyId;
  auctions: CityAuctionItem[];
  p2pDisputes: P2PFraudDisputeRecord[];
  coopMissions: CoopTeamMissionLog[];
  updatedAt: string;
}

const DEFAULT_AUCTION_LOTS: CityAuctionItem[] = [
  {
    id: 'lot-nightmarket-plaza',
    titleTh: 'โฉนดล็อกตลาดกลางคืน (โซน VIP)',
    descTh: 'สร้างค่าเช่าแผงลอยอัตโนมัติและเพิ่มรายได้สายค้าขาย',
    districtTh: 'ตลาดสด & ไนท์มาร์เก็ต',
    dailyYieldCoins: 95,
    currentBid: 420,
    highestBidderId: null,
    highestBidderNameTh: null,
    minStep: 60,
    closesAfterBids: 4,
    bidCount: 0,
    claimedByUserId: null,
  },
  {
    id: 'lot-tech-tower-floor',
    titleTh: 'พื้นที่ออฟฟิศ Co-Working ย่านเทค',
    descTh: 'เพิ่มรายได้บริษัทประจำวันและศักดิ์ศรีผู้นำนวัตกรรม',
    districtTh: 'นิคมธุรกิจ & Tech Hub',
    dailyYieldCoins: 145,
    currentBid: 680,
    highestBidderId: null,
    highestBidderNameTh: null,
    minStep: 80,
    closesAfterBids: 4,
    bidCount: 0,
    claimedByUserId: null,
  },
  {
    id: 'lot-harbor-villa',
    titleTh: 'ที่ดินริมอ่าว EduBay วิว 360 องศา',
    descTh: 'อสังหาริมทรัพย์ระดับแลนด์มาร์ก สร้างภาษีท้องถิ่นสูง',
    districtTh: 'ย่านที่อยู่อาศัย & ท่าเรือ',
    dailyYieldCoins: 185,
    currentBid: 920,
    highestBidderId: null,
    highestBidderNameTh: null,
    minStep: 100,
    closesAfterBids: 5,
    bidCount: 0,
    claimedByUserId: null,
  },
];

export const loadOrCreateCityGovernance = (schoolId: string): CityGovernanceState => {
  const existing = loadCityGovernanceFromStore<CityGovernanceState>(schoolId);
  if (existing && typeof existing === 'object' && Array.isArray(existing.candidates)) {
    return {
      schoolId,
      electionCycle: Math.max(1, Number(existing.electionCycle || 1)),
      candidates: existing.candidates,
      mayorUserId: existing.mayorUserId ?? null,
      mayorNameTh: existing.mayorNameTh ?? null,
      activePolicy: existing.activePolicy || 'balanced',
      auctions:
        Array.isArray(existing.auctions) && existing.auctions.length > 0
          ? existing.auctions
          : DEFAULT_AUCTION_LOTS.map((l) => ({ ...l })),
      p2pDisputes: Array.isArray(existing.p2pDisputes) ? existing.p2pDisputes.slice(0, 25) : [],
      coopMissions: Array.isArray(existing.coopMissions) ? existing.coopMissions.slice(0, 20) : [],
      updatedAt: existing.updatedAt || new Date().toISOString(),
    };
  }
  const initial: CityGovernanceState = {
    schoolId,
    electionCycle: 1,
    candidates: [
      {
        userId: 'npc-mayor-pluem',
        nameTh: 'น้องปลื้ม (สภานักเรียน)',
        sloganTh: 'ลดค่าครองชีพ 15% ช่วยเพื่อนทุกคนเริ่มต้นง่าย',
        proposedPolicy: 'welfare_boost',
        votes: 3,
        voterIds: ['npc-1', 'npc-2', 'npc-3'],
        platformKarma: 24,
        registeredAt: new Date().toISOString(),
      },
      {
        userId: 'npc-mayor-mint',
        nameTh: 'พี่มิ้นท์ (สายตรวจไซเบอร์)',
        sloganTh: 'เมืองปลอดภัย จับจริงปรับหนัก 25% ไร้ Scammer',
        proposedPolicy: 'strict_law',
        votes: 2,
        voterIds: ['npc-4', 'npc-5'],
        platformKarma: 30,
        registeredAt: new Date().toISOString(),
      },
    ],
    mayorUserId: 'npc-mayor-pluem',
    mayorNameTh: 'น้องปลื้ม (สภานักเรียน)',
    activePolicy: 'welfare_boost',
    auctions: DEFAULT_AUCTION_LOTS.map((l) => ({ ...l })),
    p2pDisputes: [],
    coopMissions: [],
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernanceToStore(schoolId, initial);
  return initial;
};

export const saveCityGovernance = (gov: CityGovernanceState): void => {
  saveCityGovernanceToStore(gov.schoolId, {
    ...gov,
    updatedAt: new Date().toISOString(),
  });
};

export const runForMayor = (
  state: LifeCityState,
  schoolId: string,
  candidateNameTh: string,
  sloganTh: string,
  proposedPolicy: CityPolicyId,
  currentCoins: number
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  if (state.criminalRecord > 0 || state.jailDaysRemaining > 0) {
    return {
      res: {
        ok: false,
        messageTh: '',
        errorTh: 'ผู้ลงสมัครนายกเมืองต้องไม่มีประวัติอาชญากรรมค้าง (ไปศาลล้างประวัติก่อน)',
        state,
        coinDelta: 0,
      },
      governance: gov,
    };
  }
  const fee = 150;
  if (currentCoins < fee) {
    return {
      res: {
        ok: false,
        messageTh: '',
        errorTh: `ต้องการค่าสมัครหาเสียง ${fee}🪙`,
        state,
        coinDelta: 0,
      },
      governance: gov,
    };
  }
  const trimmedSlogan = sloganTh.trim() || 'พัฒนาเมืองโปร่งใส เศรษฐกิจดีทุกคน';
  const existingIdx = gov.candidates.findIndex((c) => c.userId === state.userId);
  const nextCandidates = [...gov.candidates];
  if (existingIdx >= 0) {
    nextCandidates[existingIdx] = {
      ...nextCandidates[existingIdx],
      nameTh: candidateNameTh,
      sloganTh: trimmedSlogan,
      proposedPolicy,
      platformKarma: state.karmaPoints,
    };
  } else {
    nextCandidates.unshift({
      userId: state.userId,
      nameTh: candidateNameTh,
      sloganTh: trimmedSlogan,
      proposedPolicy,
      votes: 1,
      voterIds: [state.userId],
      platformKarma: state.karmaPoints,
      registeredAt: new Date().toISOString(),
    });
  }
  const sorted = [...nextCandidates].sort((a, b) => b.votes - a.votes);
  const topWinner = sorted[0];
  const nextGov: CityGovernanceState = {
    ...gov,
    candidates: nextCandidates,
    mayorUserId: topWinner?.userId ?? gov.mayorUserId,
    mayorNameTh: topWinner?.nameTh ?? gov.mayorNameTh,
    activePolicy: topWinner?.proposedPolicy ?? gov.activePolicy,
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);

  const nextState: LifeCityState = {
    ...state,
    mayorPolicy: nextGov.activePolicy,
    karmaPoints: state.karmaPoints + 6,
    cityLog: appendLog(
      state,
      'city_hall',
      'success',
      `ลงสมัครรับเลือกตั้งนายกเทศมนตรีเมือง "${trimmedSlogan}" (ชูนโยบาย ${CITY_POLICIES.find((p) => p.id === proposedPolicy)?.nameTh || proposedPolicy})`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    res: {
      ok: true,
      messageTh: `ลงสมัครนายกเมืองสำเร็จ (-${fee}🪙) และได้ 1 คะแนนเสียงเริ่มต้น!`,
      state: nextState,
      coinDelta: -fee,
      xpGain: 25,
    },
    governance: nextGov,
  };
};

export const voteMayorCandidate = (
  state: LifeCityState,
  schoolId: string,
  candidateUserId: string
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  const target = gov.candidates.find((c) => c.userId === candidateUserId);
  if (!target) {
    return {
      res: { ok: false, messageTh: '', errorTh: 'ไม่พบผู้สมัครนายกเทศมนตรีที่เลือก', state, coinDelta: 0 },
      governance: gov,
    };
  }
  const nextCandidates = gov.candidates.map((c) => {
    const filteredVoters = c.voterIds.filter((v) => v !== state.userId);
    if (c.userId === candidateUserId) {
      const updatedVoters = [...filteredVoters, state.userId];
      return { ...c, voterIds: updatedVoters, votes: Math.max(c.votes, updatedVoters.length) + (c.voterIds.includes(state.userId) ? 0 : 1) };
    }
    return {
      ...c,
      voterIds: filteredVoters,
      votes: Math.max(0, c.voterIds.includes(state.userId) ? c.votes - 1 : c.votes),
    };
  });
  const topWinner = [...nextCandidates].sort((a, b) => b.votes - a.votes)[0];
  const nextGov: CityGovernanceState = {
    ...gov,
    candidates: nextCandidates,
    mayorUserId: topWinner?.userId ?? gov.mayorUserId,
    mayorNameTh: topWinner?.nameTh ?? gov.mayorNameTh,
    activePolicy: topWinner?.proposedPolicy ?? gov.activePolicy,
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);

  const nextState: LifeCityState = {
    ...state,
    mayorPolicy: nextGov.activePolicy,
    karmaPoints: state.karmaPoints + 3,
    cityLog: appendLog(
      state,
      'city_hall',
      'info',
      `ใช้สิทธิ์เลือกตั้งนายกฯ ลงคะแนนให้ ${target.nameTh} (นายกคนปัจจุบัน: ${nextGov.mayorNameTh})`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    res: {
      ok: true,
      messageTh: `โหวตให้ ${target.nameTh} เรียบร้อย! นโยบายเมืองปัจจุบัน: ${CITY_POLICIES.find((p) => p.id === nextGov.activePolicy)?.nameTh}`,
      state: nextState,
      coinDelta: 0,
      xpGain: 12,
    },
    governance: nextGov,
  };
};

export const enactMayorPolicy = (
  state: LifeCityState,
  schoolId: string,
  policyId: CityPolicyId
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  if (gov.mayorUserId && gov.mayorUserId !== state.userId) {
    return {
      res: {
        ok: false,
        messageTh: '',
        errorTh: `เฉพาะนายกเทศมนตรีคนปัจจุบัน (${gov.mayorNameTh}) จึงจะประกาศใช้นโยบายเมืองได้`,
        state,
        coinDelta: 0,
      },
      governance: gov,
    };
  }
  const policy = CITY_POLICIES.find((p) => p.id === policyId);
  if (!policy) {
    return {
      res: { ok: false, messageTh: '', errorTh: 'ไม่พบนโยบายที่เลือก', state, coinDelta: 0 },
      governance: gov,
    };
  }
  const nextGov: CityGovernanceState = {
    ...gov,
    mayorUserId: gov.mayorUserId || state.userId,
    mayorNameTh: gov.mayorNameTh || state.ownerNameTh || 'นายกเทศมนตรี',
    activePolicy: policyId,
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);
  const nextState: LifeCityState = {
    ...state,
    mayorPolicy: policyId,
    cityLog: appendLog(state, 'city_hall', 'success', `นายกเทศมนตรีประกาศใช้นโยบาย "${policy.nameTh}"`),
    updatedAt: new Date().toISOString(),
  };
  return {
    res: {
      ok: true,
      messageTh: `ประกาศใช้นโยบาย "${policy.nameTh}" สำเร็จ!`,
      state: nextState,
      coinDelta: 0,
      xpGain: 15,
    },
    governance: nextGov,
  };
};

// ============================================================================
// === 7. MULTI-ROUND LAWYER & TRIAL SYSTEM + P2P DISPUTES ===
// ============================================================================

export type LawyerTierId = 'public_defender' | 'senior_counsel' | 'supreme_qc';

export interface LawyerTierDef {
  id: LawyerTierId;
  nameTh: string;
  retainerFee: number;
  winBonusOdds: number;
  descTh: string;
}

export const LAWYER_TIERS: LawyerTierDef[] = [
  {
    id: 'public_defender',
    nameTh: 'ทนายอาสาประจำศาล',
    retainerFee: 50,
    winBonusOdds: 0.12,
    descTh: 'ค่าจ้างประหยัด ช่วยแก้ต่างพื้นฐาน +12% โอกาสชนะในแต่ละยก',
  },
  {
    id: 'senior_counsel',
    nameTh: 'ทนายความอาวุโสฝ่ายคดี',
    retainerFee: 160,
    winBonusOdds: 0.28,
    descTh: 'เชี่ยวชาญคดีแพ่งและ P2P +28% โอกาสชนะและเรียกค่าเสียหายสูง',
  },
  {
    id: 'supreme_qc',
    nameTh: 'ที่ปรึกษากฎหมายระดับสูง',
    retainerFee: 320,
    winBonusOdds: 0.45,
    descTh: 'เจาะจุดอ่อนพยานได้เฉียบคม +45% โอกาสพลิกชนะคดีใหญ่',
  },
];

export type CityTrialCaseType = 'criminal_defense' | 'civil_scam_sue' | 'p2p_dispute';
export type CourtArgumentTactic = 'present_evidence' | 'cross_examine' | 'negotiate_settlement';

export interface CityTrialRoundEntry {
  round: number;
  tactic: CourtArgumentTactic;
  wonRound: boolean;
  summaryTh: string;
}

export interface CityTrialState {
  id: string;
  caseType: CityTrialCaseType;
  titleTh: string;
  lawyerId: LawyerTierId;
  round: number; // 1..3
  playerScore: number;
  opponentScore: number;
  claimAmountCoins: number;
  disputeId?: string;
  history: CityTrialRoundEntry[];
  resolved: boolean;
  verdictWon?: boolean;
}

export const startCourtTrial = (
  state: LifeCityState,
  caseType: CityTrialCaseType,
  lawyerId: LawyerTierId,
  currentCoins: number,
  dispute?: { id: string; titleTh: string; amountCoins: number }
): CityActionResult => {
  if (state.activeTrial && !state.activeTrial.resolved) {
    return {
      ok: false,
      messageTh: '',
      errorTh: 'มีคดีที่กำลังพิจารณาอยู่บนศาลแล้ว กรุณาสู้ให้ครบ 3 ยกก่อน',
      state,
      coinDelta: 0,
    };
  }
  const lawyer = LAWYER_TIERS.find((l) => l.id === lawyerId) || LAWYER_TIERS[0];
  if (currentCoins < lawyer.retainerFee) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `เงินสดไม่พอค่าว่าจ้าง ${lawyer.nameTh} (${lawyer.retainerFee}🪙)`,
      state,
      coinDelta: 0,
    };
  }
  if (caseType === 'criminal_defense' && state.jailDaysRemaining === 0 && state.wantedLevel === 0 && state.criminalRecord === 0) {
    return { ok: false, messageTh: '', errorTh: 'ไม่มีคดีอาญาหรือหมายจับให้แก้ต่าง', state, coinDelta: 0 };
  }
  if (caseType === 'civil_scam_sue' && (state.scamLossesTotal || 0) <= 0) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่มียอดเสียหายจาก Scammer ที่ต้องฟ้องร้อง', state, coinDelta: 0 };
  }

  const claimAmount =
    caseType === 'p2p_dispute'
      ? Math.max(80, dispute?.amountCoins || 180)
      : caseType === 'civil_scam_sue'
        ? Math.max(150, Math.round((state.scamLossesTotal || 150) * 0.85))
        : 220;

  const titleTh =
    caseType === 'criminal_defense'
      ? 'คดีอุทธรณ์พ้นโทษ & ล้างข้อกล่าวหา'
      : caseType === 'civil_scam_sue'
        ? 'คดีแพ่งอายัดทรัพย์ขบวนการ Scammer'
        : `คดีฟ้องร้องตลาด P2P: ${dispute?.titleTh || 'สินค้าไม่ตรงปก'}`;

  const trial: CityTrialState = {
    id: `trial-${state.day}-${Date.now()}`,
    caseType,
    titleTh,
    lawyerId,
    round: 1,
    playerScore: 0,
    opponentScore: 0,
    claimAmountCoins: claimAmount,
    disputeId: dispute?.id,
    history: [],
    resolved: false,
  };

  const nextState: LifeCityState = {
    ...state,
    activeTrial: trial,
    cityLog: appendLog(state, 'police', 'info', `แต่งตั้ง ${lawyer.nameTh} ยื่นฟ้อง "${titleTh}" ต่อศาลเมือง`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `เปิดพิจารณาคดี 3 ยกพร้อม ${lawyer.nameTh} (-${lawyer.retainerFee}🪙)! เลือกกลยุทธ์ในยกที่ 1 ได้เลย`,
    state: nextState,
    coinDelta: -lawyer.retainerFee,
  };
};

export const playCourtTrialRound = (
  state: LifeCityState,
  tactic: CourtArgumentTactic,
  rng: () => number = Math.random
): CityActionResult => {
  const trial = state.activeTrial;
  if (!trial || trial.resolved) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่มีคดีที่กำลังเปิดพิจารณาอยู่', state, coinDelta: 0 };
  }
  const lawyer = LAWYER_TIERS.find((l) => l.id === trial.lawyerId) || LAWYER_TIERS[0];
  const tacticBaseOdds =
    tactic === 'present_evidence' ? 0.56 : tactic === 'cross_examine' ? 0.52 : 0.64;
  const cyberEdge = Math.min(0.12, (state.cyberLiteracyXp || 0) * 0.002);
  const winRoundOdds = clamp(tacticBaseOdds + lawyer.winBonusOdds + cyberEdge, 0.25, 0.96);
  const wonRound = rng() < winRoundOdds;

  const tacticLabel =
    tactic === 'present_evidence'
      ? 'ยื่นสลิปและหลักฐานดิจิทัล'
      : tactic === 'cross_examine'
        ? 'ซักค้านจุดพิรุธพยาน'
        : 'เจรจาไกล่เกลี่ยลดโทษ/คืนเงิน';

  const nextPlayerScore = trial.playerScore + (wonRound ? 1 : 0);
  const nextOpponentScore = trial.opponentScore + (wonRound ? 0 : 1);
  const entry: CityTrialRoundEntry = {
    round: trial.round,
    tactic,
    wonRound,
    summaryTh: wonRound
      ? `ยก ${trial.round} (${tacticLabel}): ศาลรับฟังน้ำหนักเหตุผล ฝ่ายคุณได้คะแนนนำ!`
      : `ยก ${trial.round} (${tacticLabel}): ทนายอีกฝ่ายโต้แย้งข้อกฎหมายทัน`,
  };

  const nextHistory = [...trial.history, entry];
  const isFinished = trial.round >= 3 || nextPlayerScore >= 2 || nextOpponentScore >= 2;

  if (!isFinished) {
    const updatedTrial: CityTrialState = {
      ...trial,
      round: trial.round + 1,
      playerScore: nextPlayerScore,
      opponentScore: nextOpponentScore,
      history: nextHistory,
    };
    return {
      ok: true,
      messageTh: `${entry.summaryTh} (คะแนน ${nextPlayerScore}:${nextOpponentScore})`,
      state: { ...state, activeTrial: updatedTrial, updatedAt: new Date().toISOString() },
      coinDelta: 0,
    };
  }

  const verdictWon = nextPlayerScore >= nextOpponentScore;
  let rewardCoins = 0;
  let nextJail = state.jailDaysRemaining;
  let nextWanted = state.wantedLevel;
  let nextRecord = state.criminalRecord;
  let nextScamLoss = state.scamLossesTotal || 0;
  let nextCredit = state.creditScore;

  if (verdictWon) {
    if (trial.caseType === 'criminal_defense') {
      nextJail = 0;
      nextWanted = Math.max(0, nextWanted - 2);
      nextRecord = Math.max(0, nextRecord - 1);
      nextCredit = clamp(nextCredit + 20, 300, 850);
    } else if (trial.caseType === 'civil_scam_sue') {
      rewardCoins = Math.min(nextScamLoss, Math.max(200, trial.claimAmountCoins));
      nextScamLoss = Math.max(0, nextScamLoss - rewardCoins);
      nextCredit = clamp(nextCredit + 20, 300, 850);
    } else {
      rewardCoins = trial.claimAmountCoins;
      nextCredit = clamp(nextCredit + 15, 300, 850);
    }
  } else {
    nextCredit = clamp(nextCredit - 10, 300, 850);
  }

  const finalTrial: CityTrialState = {
    ...trial,
    playerScore: nextPlayerScore,
    opponentScore: nextOpponentScore,
    history: nextHistory,
    resolved: true,
    verdictWon,
  };

  if (trial.disputeId && verdictWon) {
    const gov = loadOrCreateCityGovernance(state.schoolId);
    const updatedDisputes = gov.p2pDisputes.map((d) =>
      d.id === trial.disputeId ? { ...d, status: 'won' as const } : d
    );
    saveCityGovernance({ ...gov, p2pDisputes: updatedDisputes });
  } else if (trial.disputeId && !verdictWon) {
    const gov = loadOrCreateCityGovernance(state.schoolId);
    const updatedDisputes = gov.p2pDisputes.map((d) =>
      d.id === trial.disputeId ? { ...d, status: 'dismissed' as const } : d
    );
    saveCityGovernance({ ...gov, p2pDisputes: updatedDisputes });
  }

  const nextState: LifeCityState = {
    ...state,
    jailDaysRemaining: nextJail,
    wantedLevel: nextWanted,
    criminalRecord: nextRecord,
    scamLossesTotal: nextScamLoss,
    creditScore: nextCredit,
    scamCasesWonCount: (state.scamCasesWonCount || 0) + (verdictWon ? 1 : 0),
    activeTrial: finalTrial,
    cityLog: appendLog(
      state,
      'police',
      verdictWon ? 'success' : 'warning',
      verdictWon
        ? `ชนะคดี "${trial.titleTh}" (${nextPlayerScore}:${nextOpponentScore})${rewardCoins > 0 ? ` รับคืน +${rewardCoins}🪙` : ' · ลดโทษ/ล้างข้อกล่าวหาสำเร็จ!'}`
        : `แพ้คดี "${trial.titleTh}" (${nextPlayerScore}:${nextOpponentScore})`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: verdictWon
      ? `ศาลพิพากษาให้คุณชนะคดี (${nextPlayerScore}:${nextOpponentScore})!${rewardCoins > 0 ? ` ได้เงินคืน +${rewardCoins.toLocaleString()}🪙` : ' ปลดล็อกอิสรภาพแล้ว!'}`
      : `ศาลยกคำร้อง (${nextPlayerScore}:${nextOpponentScore}) สามารถจ้างทนายที่เก่งขึ้นแล้วยื่นฟ้องใหม่ได้`,
    state: nextState,
    coinDelta: rewardCoins,
    xpGain: verdictWon ? 35 : 10,
  };
};

// ============================================================================
// === 8. MULTIPLAYER ECONOMY: AUCTIONS, P2P DISPUTES, CO-OP & SPYING ===
// ============================================================================

export const fileP2PScamDispute = (
  state: LifeCityState,
  schoolId: string,
  accusedSellerNameTh: string,
  listingTitleTh: string,
  claimedLossCoins: number,
  reasonTh: string
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  const cleanAmount = clamp(Math.round(claimedLossCoins || 150), 50, 2000);
  const newDispute: P2PFraudDisputeRecord = {
    id: `disp-${Date.now()}-${Math.floor(Math.random() * 999)}`,
    plaintiffId: state.userId,
    plaintiffNameTh: state.ownerNameTh || 'ผู้เล่นในเมือง',
    accusedSellerId: `seller-${accusedSellerNameTh}`,
    accusedSellerNameTh: accusedSellerNameTh.trim() || 'ผู้ค้าไม่ระบุชื่อ',
    listingTitleTh: listingTitleTh.trim() || 'สินค้าในตลาด P2P',
    claimedLossCoins: cleanAmount,
    reasonTh: reasonTh.trim() || 'สินค้าหรือราคาผิดปกติ / ไม่ตรงตามที่โฆษณา',
    status: 'open',
    createdAt: new Date().toISOString(),
  };
  const nextGov: CityGovernanceState = {
    ...gov,
    p2pDisputes: [newDispute, ...gov.p2pDisputes].slice(0, 25),
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);

  const nextState: LifeCityState = {
    ...state,
    cityLog: appendLog(state, 'market', 'warning', `ยื่นฟ้องข้อพิพาทตลาด P2P ต่อ "${newDispute.accusedSellerNameTh}" มูลค่า ${cleanAmount}🪙`),
    updatedAt: new Date().toISOString(),
  };
  return {
    res: {
      ok: true,
      messageTh: `บันทึกคำร้องฟ้องร้อง P2P แล้ว! กด "ขึ้นศาลสู้คดี" เพื่อเรียกเงินคืน ${cleanAmount}🪙`,
      state: nextState,
      coinDelta: 0,
      xpGain: 10,
    },
    governance: nextGov,
  };
};

export const placeCityAuctionBid = (
  state: LifeCityState,
  schoolId: string,
  auctionId: string,
  currentCoins: number
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  const lot = gov.auctions.find((a) => a.id === auctionId);
  if (!lot) {
    return {
      res: { ok: false, messageTh: '', errorTh: 'ไม่พบทรัพย์สินประมูล', state, coinDelta: 0 },
      governance: gov,
    };
  }
  if (lot.claimedByUserId) {
    return {
      res: { ok: false, messageTh: '', errorTh: `ที่ดินนี้ถูกปิดประมูลโดย ${lot.highestBidderNameTh} แล้ว`, state, coinDelta: 0 },
      governance: gov,
    };
  }
  const nextBid = lot.highestBidderId ? lot.currentBid + lot.minStep : lot.currentBid;
  if (currentCoins < nextBid) {
    return {
      res: { ok: false, messageTh: '', errorTh: `เงินสดไม่พอเสนอราคาประมูล (${nextBid.toLocaleString()}🪙)`, state, coinDelta: 0 },
      governance: gov,
    };
  }

  const nextBidCount = lot.bidCount + 1;
  const closedNow = nextBidCount >= lot.closesAfterBids;
  const nextAuctions = gov.auctions.map((a) =>
    a.id === auctionId
      ? {
          ...a,
          currentBid: nextBid,
          highestBidderId: state.userId,
          highestBidderNameTh: state.ownerNameTh || 'ผู้ประมูลในเมือง',
          bidCount: nextBidCount,
          claimedByUserId: closedNow ? state.userId : null,
        }
      : a
  );
  const nextGov: CityGovernanceState = {
    ...gov,
    auctions: nextAuctions,
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);

  const prevWon = state.wonAuctionIds || [];
  const nextWon = closedNow ? Array.from(new Set([...prevWon, auctionId])) : prevWon;
  const nextBonusProfit = closedNow ? state.company.dailyBaseProfit + lot.dailyYieldCoins : state.company.dailyBaseProfit;

  const nextState: LifeCityState = {
    ...state,
    company: closedNow ? { ...state.company, founded: true, dailyBaseProfit: nextBonusProfit } : state.company,
    wonAuctionIds: nextWon,
    cityLog: appendLog(
      state,
      'city_hall',
      'success',
      closedNow
        ? `ชนะประมูล "${lot.titleTh}" ที่ ${nextBid}🪙! เพิ่มรายได้ต่อวัน +${lot.dailyYieldCoins}🪙`
        : `เสนอราคาประมูล "${lot.titleTh}" ${nextBid}🪙 (รอบ ${nextBidCount}/${lot.closesAfterBids})`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    res: {
      ok: true,
      messageTh: closedNow
        ? `เคาะค้อน! ชนะประมูล "${lot.titleTh}" ได้สิทธิ์สร้างรายได้ +${lot.dailyYieldCoins}🪙/วัน (-${nextBid}🪙)`
        : `วางบิด ${nextBid.toLocaleString()}🪙 บน "${lot.titleTh}" สำเร็จ! (อีก ${lot.closesAfterBids - nextBidCount} รอบปิดประมูล)`,
      state: nextState,
      coinDelta: -nextBid,
      xpGain: closedNow ? 40 : 12,
    },
    governance: nextGov,
  };
};

export const runCoopTeamMission = (
  state: LifeCityState,
  schoolId: string,
  missionType: 'police_raid_coop' | 'civic_trade_convoy',
  partnerNameTh: string,
  rng: () => number = Math.random
): { res: CityActionResult; governance: CityGovernanceState } => {
  const gov = loadOrCreateCityGovernance(schoolId);
  if (state.jailDaysRemaining > 0) {
    return {
      res: { ok: false, messageTh: '', errorTh: 'ไม่สามารถร่วมภารกิจทีมระหว่างถูกคุมขัง', state, coinDelta: 0 },
      governance: gov,
    };
  }
  if (state.energy < 20) {
    return {
      res: { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอทำภารกิจทีมร่วมกับเพื่อน (ต้องการ 20 ⚡)', state, coinDelta: 0 },
      governance: gov,
    };
  }
  const cleanPartner = partnerNameTh.trim() || 'ทีมเพื่อนร่วมห้อง';
  const isSuccess = rng() < 0.85;
  const reward = isSuccess ? (missionType === 'police_raid_coop' ? 240 : 210) : 70;
  const logItem: CoopTeamMissionLog = {
    id: `coopm-${Date.now()}`,
    missionType,
    leaderUserId: state.userId,
    leaderNameTh: state.ownerNameTh || 'หัวหน้าทีม',
    partnerNameTh: cleanPartner,
    rewardCoinsEach: reward,
    summaryTh:
      missionType === 'police_raid_coop'
        ? `ร่วมกับ ${cleanPartner} ปิดล้อมทลายแก๊งมิจฉาชีพ รับส่วนแบ่ง +${reward}🪙`
        : `ร่วมกับ ${cleanPartner} ส่งขบวนสินค้าสหกรณ์เมือง รับส่วนแบ่ง +${reward}🪙`,
    createdAt: new Date().toISOString(),
  };

  const nextGov: CityGovernanceState = {
    ...gov,
    coopMissions: [logItem, ...gov.coopMissions].slice(0, 20),
    updatedAt: new Date().toISOString(),
  };
  saveCityGovernance(nextGov);

  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 20, 0, getMaxEnergyForState(state)),
    karmaPoints: state.karmaPoints + (missionType === 'police_raid_coop' ? 8 : 5),
    denHeat: Math.max(0, (state.denHeat || 0) - 8),
    cityLog: appendLog(state, 'community', 'success', logItem.summaryTh),
    updatedAt: new Date().toISOString(),
  };

  return {
    res: {
      ok: true,
      messageTh: `${logItem.summaryTh} (+${reward}🪙)`,
      state: nextState,
      coinDelta: reward,
      xpGain: 28,
    },
    governance: nextGov,
  };
};

export const spyOnClassmateBusiness = (
  state: LifeCityState,
  targetSnapshot: LifeCityState,
  currentCoins: number
): CityActionResult => {
  if (targetSnapshot.userId === state.userId) {
    return { ok: false, messageTh: '', errorTh: 'ไม่สามารถส่งสายสืบตรวจสอบกิจการของตัวเองได้', state, coinDelta: 0 };
  }
  const spyFee = 45;
  if (currentCoins < spyFee) {
    return { ok: false, messageTh: '', errorTh: `ค่าจ้างสายสืบเมืองคือ ${spyFee}🪙`, state, coinDelta: 0 };
  }
  if (state.energy < 8) {
    return { ok: false, messageTh: '', errorTh: 'พลังงานไม่พอประสานงานสายสืบ (ต้องการ 8 ⚡)', state, coinDelta: 0 };
  }

  const heat = Math.round(targetSnapshot.denHeat || 0);
  const illegal = Math.round(targetSnapshot.illegalGainsTotal || 0);
  const faction = targetSnapshot.underworldFaction || 'none';
  const isCorrupt = heat >= 35 || illegal >= 300 || faction === 'mafia_boss' || targetSnapshot.wantedLevel > 0;
  const targetName = targetSnapshot.ownerNameTh || targetSnapshot.userId;

  const verdictTh = isCorrupt
    ? `พบพิรุธธุรกิจสีเทา! ค่าความร้อนบ่อน ${heat}% · เงินผิดกฎหมาย ${illegal.toLocaleString()}🪙`
    : `กิจการโปร่งใส (ความร้อน ${heat}%) ไม่พบธุรกรรมต้องสงสัย`;

  const entry: SpyIntelLogEntry = {
    id: `spy-${Date.now()}-${targetSnapshot.userId}`,
    targetUserId: targetSnapshot.userId,
    targetNameTh: targetName,
    discoveredHeat: heat,
    discoveredIllegalGains: illegal,
    discoveredFaction: faction,
    verdictTh,
    isCorrupt,
    reported: false,
    day: state.day,
  };

  const prevLogs = (state.spyLogs || []).filter((l) => l.targetUserId !== targetSnapshot.userId);
  const nextState: LifeCityState = {
    ...state,
    energy: clamp(state.energy - 8, 0, getMaxEnergyForState(state)),
    spyLogs: [entry, ...prevLogs].slice(0, 20),
    cityLog: appendLog(state, 'police', isCorrupt ? 'warning' : 'info', `สายสืบรายงานผล "${targetName}": ${verdictTh}`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `ผลสืบสวน ${targetName}: ${verdictTh} (-${spyFee}🪙)`,
    state: nextState,
    coinDelta: -spyFee,
    xpGain: 15,
  };
};

export const reportCorruptClassmate = (
  state: LifeCityState,
  targetUserId: string
): CityActionResult => {
  const log = (state.spyLogs || []).find((l) => l.targetUserId === targetUserId);
  if (!log) {
    return { ok: false, messageTh: '', errorTh: 'กรุณาส่งสายสืบเก็บหลักฐานเป้าหมายก่อนแจ้งตำรวจ', state, coinDelta: 0 };
  }
  if (!log.isCorrupt) {
    return { ok: false, messageTh: '', errorTh: 'ยังไม่พบหลักฐานกระทำผิดกฎหมายของกิจการนี้', state, coinDelta: 0 };
  }
  if (log.reported) {
    return { ok: false, messageTh: '', errorTh: 'คุณได้แจ้งเบาะแสเป้าหมายนี้รับรางวัลนำจับไปแล้ว', state, coinDelta: 0 };
  }

  const bounty = Math.min(450, Math.max(160, Math.round(log.discoveredHeat * 3 + log.discoveredIllegalGains * 0.15)));
  const updatedLogs = (state.spyLogs || []).map((l) =>
    l.targetUserId === targetUserId ? { ...l, reported: true } : l
  );

  const nextState: LifeCityState = {
    ...state,
    spyLogs: updatedLogs,
    karmaPoints: state.karmaPoints + 12,
    cityLog: appendLog(state, 'police', 'success', `แจ้งตำรวจทลายเครือข่ายสีเทาของ "${log.targetNameTh}" สำเร็จ! รับรางวัลนำจับ +${bounty}🪙`),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `แจ้งเบาะแสสำเร็จ! ตำรวจมอบรางวัลนำจับ +${bounty}🪙 และ +12 Karma`,
    state: nextState,
    coinDelta: bounty,
    xpGain: 32,
  };
};

// ============================================================================
// === 9. REAL ACADEMIC & BEHAVIOR INTEGRATION + SEASONS + AI CYBER XP ===
// ============================================================================

export interface StudentAcademicInput {
  gpax: number; // 0.00..4.00
  attendanceRate: number | null; // 0..100, null when no attendance records exist
  meritPoints: number;
  demeritPoints: number;
}

export interface AcademicCityPerksSummary {
  gpax: number;
  attendanceRate: number | null;
  netBehaviorScore: number;
  loanInterestDiscountPct: number;
  dailyScholarshipCoins: number;
  unlockedLicenseIds: string[];
  unlockedLicenseNamesTh: string[];
  tierLabelTh: string;
}

export const computeAcademicCityPerks = (input: StudentAcademicInput): AcademicCityPerksSummary => {
  const gpax = clamp(Number(input.gpax || 0), 0, 4);
  const attendanceRate =
    input.attendanceRate === null || !Number.isFinite(input.attendanceRate)
      ? null
      : clamp(input.attendanceRate, 0, 100);
  const netBehaviorScore = Math.max(0, Number(input.meritPoints || 0) - Number(input.demeritPoints || 0));

  let loanDiscount = 0;
  if (attendanceRate !== null && attendanceRate >= 90) loanDiscount += 2;
  if (gpax >= 3.2) loanDiscount += 2;
  if (netBehaviorScore >= 20) loanDiscount += 1;

  const unlockedLicenseIds: string[] = [];
  const unlockedLicenseNamesTh: string[] = [];
  if (gpax >= 3.0) {
    unlockedLicenseIds.push('honors_finance_license');
    unlockedLicenseNamesTh.push('ใบอนุญาตวาณิชธนกิจ (GPAX ≥ 3.00)');
  }
  if (attendanceRate !== null && attendanceRate >= 85) {
    unlockedLicenseIds.push('punctual_civic_badge');
    unlockedLicenseNamesTh.push('ตราพลเมืองตรงเวลา (เช็คชื่อ ≥ 85%)');
  }
  if (netBehaviorScore >= 15) {
    unlockedLicenseIds.push('ethics_ambassador_seal');
    unlockedLicenseNamesTh.push('ใบรับรองทูตคุณธรรม (ความดีเด่น)');
  }

  const dailyScholarshipCoins = Math.round(
    60 +
      gpax * 35 +
      (attendanceRate === null ? 0 : attendanceRate >= 85 ? 50 : 20) +
      Math.min(80, netBehaviorScore * 2)
  );

  const tierLabelTh =
    gpax >= 3.5 && attendanceRate !== null && attendanceRate >= 92
      ? 'ระดับเกียรตินิยม (Honors Scholar)'
      : gpax >= 3.0 || (attendanceRate !== null && attendanceRate >= 85)
        ? 'ระดับพลเมืองดีเด่น (Merit Citizen)'
        : 'ระดับมาตรฐาน (Active Learner)';

  return {
    gpax: Number(gpax.toFixed(2)),
    attendanceRate: attendanceRate === null ? null : Math.round(attendanceRate),
    netBehaviorScore,
    loanInterestDiscountPct: clamp(loanDiscount, 0, 5),
    dailyScholarshipCoins,
    unlockedLicenseIds,
    unlockedLicenseNamesTh,
    tierLabelTh,
  };
};

export const claimAcademicScholarship = (
  state: LifeCityState,
  academic: StudentAcademicInput
): { res: CityActionResult; perks: AcademicCityPerksSummary } => {
  const perks = computeAcademicCityPerks(academic);
  if ((state.lastScholarshipDay || 0) >= state.day) {
    return {
      res: {
        ok: false,
        messageTh: '',
        errorTh: 'วันนี้รับทุนการศึกษาจากผลการเรียนจริงไปแล้ว (เลื่อนวันเพื่อรับรอบใหม่)',
        state,
        coinDelta: 0,
      },
      perks,
    };
  }
  const nextCredit = clamp(state.creditScore + (perks.gpax >= 3 ? 12 : 6), 300, 850);
  const nextLicenses = Array.from(new Set([...(state.specialLicenseIds || []), ...perks.unlockedLicenseIds]));
  const nextState: LifeCityState = {
    ...state,
    lastScholarshipDay: state.day,
    creditScore: nextCredit,
    karmaPoints: state.karmaPoints + 6,
    specialLicenseIds: nextLicenses,
    cityLog: appendLog(
      state,
      'city_hall',
      'success',
      `รับทุนการศึกษา ${perks.tierLabelTh} (GPAX ${perks.gpax.toFixed(2)} · เข้าเรียน ${perks.attendanceRate === null ? 'ไม่มีข้อมูล' : `${perks.attendanceRate}%`}) +${perks.dailyScholarshipCoins}🪙`
    ),
    updatedAt: new Date().toISOString(),
  };
  return {
    res: {
      ok: true,
      messageTh: `รับทุนจากผลการเรียนจริง +${perks.dailyScholarshipCoins.toLocaleString()}🪙 · ดอกเบี้ยสินเชื่อลด -${perks.loanInterestDiscountPct}% · Credit ${nextCredit}!`,
      state: nextState,
      coinDelta: perks.dailyScholarshipCoins,
      xpGain: 30,
    },
    perks,
  };
};

export interface CompetitiveSeasonDef {
  id: string;
  seasonIndex: number;
  titleTh: string;
  themeColor: string;
  targetWealthScore: number;
  targetCyberXp: number;
  targetKarma: number;
  rewardCoins: number;
  rewardTitleTh: string;
}

export const COMPETITIVE_SEASONS: CompetitiveSeasonDef[] = [
  {
    id: 'season-cyber-shield',
    seasonIndex: 1,
    titleTh: 'Season 1: นครปลอดภัย ต้านภัยไซเบอร์',
    themeColor: 'sky',
    targetWealthScore: 1800,
    targetCyberXp: 60,
    targetKarma: 30,
    rewardCoins: 450,
    rewardTitleTh: 'ยอดนักสืบไซเบอร์ Season 1',
  },
  {
    id: 'season-civic-boom',
    seasonIndex: 2,
    titleTh: 'Season 2: มหานครสหกรณ์ & การเมืองโปร่งใส',
    themeColor: 'emerald',
    targetWealthScore: 3200,
    targetCyberXp: 110,
    targetKarma: 55,
    rewardCoins: 680,
    rewardTitleTh: 'ผู้นำเศรษฐกิจโปร่งใส Season 2',
  },
];

export const getActiveCompetitiveSeason = (day: number): CompetitiveSeasonDef => {
  const idx = Math.floor((Math.max(1, day) - 1) / 30) % COMPETITIVE_SEASONS.length;
  return COMPETITIVE_SEASONS[idx];
};

export const claimSeasonMilestoneReward = (
  state: LifeCityState,
  currentCoins: number,
  seasonId: string
): CityActionResult => {
  const season = COMPETITIVE_SEASONS.find((s) => s.id === seasonId);
  if (!season) {
    return { ok: false, messageTh: '', errorTh: 'ไม่พบข้อมูลฤดูกาลแข่งขัน', state, coinDelta: 0 };
  }
  if ((state.claimedSeasonMilestones || []).includes(seasonId)) {
    return { ok: false, messageTh: '', errorTh: 'คุณรับรางวัลประจำฤดูกาลนี้ไปแล้ว', state, coinDelta: 0 };
  }
  const wealth = currentCoins + state.bankSavings + (state.ownedProperties.length * 400);
  const cyber = state.cyberLiteracyXp || 0;
  const karma = state.karmaPoints;
  if (wealth < season.targetWealthScore && cyber < season.targetCyberXp && karma < season.targetKarma) {
    return {
      ok: false,
      messageTh: '',
      errorTh: `ยังไม่ผ่านเกณฑ์อย่างน้อย 1 สายของ ${season.titleTh} (ทรัพย์สิน ≥ ${season.targetWealthScore} หรือ Cyber XP ≥ ${season.targetCyberXp} หรือ Karma ≥ ${season.targetKarma})`,
      state,
      coinDelta: 0,
    };
  }
  const nextState: LifeCityState = {
    ...state,
    claimedSeasonMilestones: [...(state.claimedSeasonMilestones || []), seasonId],
    cyberBadges: Array.from(new Set([...(state.cyberBadges || []), season.rewardTitleTh])),
    cityLog: appendLog(state, 'community', 'success', `พิชิตรางวัล ${season.titleTh}: รับ "${season.rewardTitleTh}" และ +${season.rewardCoins}🪙!`),
    updatedAt: new Date().toISOString(),
  };
  return {
    ok: true,
    messageTh: `ปลดล็อกรางวัล ${season.titleTh} สำเร็จ! รับ +${season.rewardCoins}🪙 และฉายา "${season.rewardTitleTh}"`,
    state: nextState,
    coinDelta: season.rewardCoins,
    xpGain: 50,
  };
};

export const recordAiCyberLiteracyResult = (
  state: LifeCityState,
  detectionScore: number,
  isScamExposed: boolean,
  scamTacticTag: string
): CityActionResult => {
  const cleanScore = clamp(Math.round(detectionScore), 0, 100);
  const xpAwarded = isScamExposed ? 30 : Math.max(8, Math.round(cleanScore * 0.2));
  const coinReward = isScamExposed ? 120 : cleanScore >= 65 ? 45 : 15;
  const nextCyberXp = (state.cyberLiteracyXp || 0) + xpAwarded;
  const nextSolved = (state.cyberCasesSolved || 0) + (isScamExposed ? 1 : 0);
  const newBadges = [...(state.cyberBadges || [])];
  if (nextSolved >= 1 && !newBadges.includes('ผู้รู้ทันกลโกง AI')) {
    newBadges.push('ผู้รู้ทันกลโกง AI');
  }
  if (nextCyberXp >= 100 && !newBadges.includes('เกราะไซเบอร์ระดับทอง')) {
    newBadges.push('เกราะไซเบอร์ระดับทอง');
  }

  const nextState: LifeCityState = {
    ...state,
    cyberLiteracyXp: nextCyberXp,
    cyberCasesSolved: nextSolved,
    cyberBadges: newBadges,
    scamsAvoidedCount: (state.scamsAvoidedCount || 0) + (isScamExposed ? 1 : 0),
    karmaPoints: state.karmaPoints + (isScamExposed ? 5 : 1),
    cityLog: appendLog(
      state,
      'police',
      isScamExposed ? 'success' : 'info',
      isScamExposed
        ? `จับพิรุธ AI Scammer (${scamTacticTag}) สำเร็จ! Cyber XP +${xpAwarded} · รางวัล +${coinReward}🪙`
        : `ฝึกโต้ตอบ AI Scammer (${scamTacticTag}) คะแนนความเท่าทัน ${cleanScore}/100 · Cyber XP +${xpAwarded}`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: isScamExposed
      ? `เปิดโปงกลโกง AI สำเร็จ! รับ Cyber XP +${xpAwarded} และรางวัล +${coinReward}🪙`
      : `อัปเดตทักษะรู้ทันสื่อ +${xpAwarded} Cyber XP · +${coinReward}🪙`,
    state: nextState,
    coinDelta: coinReward,
    xpGain: xpAwarded,
  };
};

// ============================================================================
// Thai Tradition Etiquette: Cross-Gender House Entry Rules
// ============================================================================

export function inferGenderFromThaiName(
  nameTh?: string,
  prefixTh?: string
): 'male' | 'female' | 'other' {
  const combined = `${prefixTh || ''} ${nameTh || ''}`.trim().toLowerCase();
  if (!combined) return 'other';
  const femaleHints = [
    'นางสาว',
    'น.ส.',
    'เด็กหญิง',
    'ด.ญ.',
    'นาง ',
    'นาง',
    'ป้า',
    'ยาย',
    'ย่า',
    'พี่สาว',
    'น้องสาว',
    'miss ',
    'mrs.',
    'ms.',
  ];
  for (const hint of femaleHints) {
    if (combined.startsWith(hint) || combined.includes(` ${hint}`)) {
      return 'female';
    }
  }
  const maleHints = [
    'นาย',
    'เด็กชาย',
    'ด.ช.',
    'ลุง',
    'ตา',
    'ปู่',
    'พี่ชาย',
    'น้องชาย',
    'ผู้กอง',
    'mr.',
  ];
  for (const hint of maleHints) {
    if (combined.startsWith(hint) || combined.includes(` ${hint}`)) {
      return 'male';
    }
  }
  return 'other';
}

export function resolvePlayerGender(params: {
  wardrobeGender?: 'male' | 'female' | 'neutral';
  userGender?: 'male' | 'female' | 'other';
  studentGender?: 'male' | 'female' | 'other';
  nameTh?: string;
  prefixTh?: string;
}): 'male' | 'female' | 'other' {
  if (params.wardrobeGender === 'male' || params.wardrobeGender === 'female') {
    return params.wardrobeGender;
  }
  if (params.userGender === 'male' || params.userGender === 'female') {
    return params.userGender;
  }
  if (params.studentGender === 'male' || params.studentGender === 'female') {
    return params.studentGender;
  }
  return inferGenderFromThaiName(params.nameTh, params.prefixTh);
}

export function getEngagementFeeForHomeTier(homeId?: CityHomeId): number {
  switch (homeId) {
    case 'penthouse':
      return 450;
    case 'garden_villa':
      return 300;
    case 'condo':
      return 180;
    case 'dorm':
    default:
      return 100;
  }
}

export type ThaiHouseTraditionCase = 'male_entering_female' | 'female_entering_male';

export function checkCrossGenderHouseEntry(params: {
  playerGender?: 'male' | 'female' | 'other' | 'neutral';
  targetGender?: 'male' | 'female' | 'other' | 'neutral';
}): ThaiHouseTraditionCase | null {
  if (params.playerGender === 'male' && params.targetGender === 'female') {
    return 'male_entering_female';
  }
  if (params.playerGender === 'female' && params.targetGender === 'male') {
    return 'female_entering_male';
  }
  return null;
}

export const applyMaleEnterFemaleHouseEngagement = (
  state: LifeCityState,
  params: {
    targetUserId: string;
    targetNameTh: string;
    feeCoins: number;
    currentCoins: number;
  }
): CityActionResult => {
  const fee = Math.max(50, Math.round(params.feeCoins));
  const cashAvailable = Math.max(0, Math.round(params.currentCoins));
  const cashPaid = Math.min(cashAvailable, fee);
  const remainingNeeded = fee - cashPaid;
  const bankAvailable = Math.max(0, Math.round(state.bankSavings || 0));
  const bankPaid = Math.min(bankAvailable, remainingNeeded);
  const totalPaid = cashPaid + bankPaid;
  const unpaidShortfall = fee - totalPaid;
  const creditPenalty = unpaidShortfall > 0 ? 15 : 0;

  const entryRecord: ForcedEngagementRecord = {
    targetUserId: params.targetUserId,
    targetNameTh: params.targetNameTh,
    amountCoins: totalPaid > 0 ? totalPaid : fee,
    day: state.day,
  };

  const nextHistory = [entryRecord, ...(state.forcedEngagementHistory || [])].slice(0, 20);
  const nextCount = (state.forcedEngagementCount || 0) + 1;
  const nextTotal = (state.forcedEngagementTotalCoins || 0) + entryRecord.amountCoins;

  const payDetailTh =
    bankPaid > 0 && cashPaid > 0
      ? `หักเงินสด ${cashPaid.toLocaleString()} + ธนาคาร ${bankPaid.toLocaleString()} เหรียญ`
      : bankPaid > 0
        ? `หักเงินฝากธนาคาร ${bankPaid.toLocaleString()} เหรียญ`
        : cashPaid > 0
          ? `หักเงินสด ${cashPaid.toLocaleString()} เหรียญ`
          : `ค้างค่าสินสอด ${fee.toLocaleString()} เหรียญ (เครดิต -${creditPenalty})`;

  const nextState: LifeCityState = {
    ...state,
    bankSavings: bankAvailable - bankPaid,
    creditScore: clamp(state.creditScore - creditPenalty, 300, 850),
    forcedEngagementCount: nextCount,
    forcedEngagementTotalCoins: nextTotal,
    forcedEngagementHistory: nextHistory,
    cityLog: appendLog(
      state,
      'community',
      'warning',
      `เข้าบ้านคุณ${params.targetNameTh} จึงถูกจับหมั้นหมายตามธรรมเนียมไทย (${payDetailTh})`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `ถูกจับหมั้นหมายกับคุณ${params.targetNameTh} (${payDetailTh}) ตามธรรมเนียมไทย!`,
    state: nextState,
    coinDelta: -cashPaid,
  };
};

export const applyFemaleEnterMaleHousePenalty = (
  state: LifeCityState,
  params: {
    targetUserId: string;
    targetNameTh: string;
    penaltyPoints?: number;
  }
): CityActionResult => {
  const penalty = Math.max(5, Math.round(params.penaltyPoints ?? 15));
  const currentScore = Number.isFinite(Number(state.ladylikeScore))
    ? Number(state.ladylikeScore)
    : 0;
  const nextScore = currentScore - penalty;

  const nextState: LifeCityState = {
    ...state,
    ladylikeScore: nextScore,
    cityLog: appendLog(
      state,
      'community',
      'warning',
      `เข้าบ้านคุณ${params.targetNameTh} เสียคะแนนความเป็นกุลสตรี -${penalty} (คะแนนปัจจุบัน ${nextScore}) ตามธรรมเนียมไทย`
    ),
    updatedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    messageTh: `เสียคะแนนความเป็นกุลสตรี -${penalty} คะแนน (คงเหลือ ${nextScore}) จากการเข้าบ้านคุณ${params.targetNameTh}`,
    state: nextState,
    coinDelta: 0,
  };
};





