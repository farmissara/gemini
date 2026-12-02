import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Crown,
  Dices,
  Eye,
  Gift,
  GraduationCap,
  Handshake,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  Lock,
  MessageCircle,
  Moon,
  PawPrint,
  Radio,
  Scale,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Ticket,
  Trophy,
  Users,
} from 'lucide-react';
import type { AppLanguage, RewardItem, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { farmAudio } from '../../lib/farmAudioEngine';
import villaBannerImg from '../../assets/images/city_lifestyle_villa_1795925992692.jpg';
import { LANDMARK_BANNER_IMAGES } from './geminisland/districtVisualAssets';
import { CityJobMiniGameModal } from './CityJobMiniGameModal';
import { CityUnderworldLotteryModal, type UnderworldLotteryTab } from './CityUnderworldLotteryModal';
import { CityCrimeEncounterModal } from './CityCrimeEncounterModal';
import type { GovernanceModalTab } from './CityGovernanceAndSeasonsModal';
import { SystemPopupShell } from './geminisland/SystemPopupShell';
import { ThaiHouseTraditionWarningModal } from './geminisland/ThaiHouseTraditionWarningModal';
import { getMergedCareers } from '../../lib/lifeTownTemplates';
import {
  CROP_CATALOG,
  getTownLevelFromXp,
  isCropUnlocked,
  PRODUCT_CATALOG,
  type CropId,
  type ProductId,
  type SchoolFarmState,
} from '../../lib/schoolFarmEngine';
import {
  CAMPUS_DATA_UPDATED_EVENT,
  hydrateCampusDataFromSupabase,
  loadDreamTownFromStore,
} from '../../lib/campusDataStore';
import {
  CAREER_QUEST_UPDATED_EVENT,
  getCareerGameAlignmentForUser,
} from '../../lib/careerGameBridge';
import {
  adoptCityPet,
  applyFemaleEnterMaleHousePenalty,
  applyForCityJob,
  applyMaleEnterFemaleHouseEngagement,
  attendSchoolClassAction,
  bankDeposit,
  bankWithdraw,
  buildCityLeaderboard,
  buildTownSocialFeed,
  buyCityFurniture,
  buyCityHome,
  buyCityP2PListing,
  buyCityVehicle,
  buyNightMarketSpecial,
  buyRealEstateProperty,
  buyShopItem,
  CAREER_DEF_MAP,
  checkCrossGenderHouseEntry,
  CITY_ACHIEVEMENTS,
  CITY_DISTRICTS_META,
  CITY_FURNITURE,
  CITY_LOAN_TIERS,
  CITY_MARKET_COMMODITIES,
  CITY_NIGHT_MARKET_ITEMS,
  CITY_PETS,
  CITY_POPULATION_MILESTONES,
  CITY_REAL_ESTATE,
  CITY_SHOP_ITEMS,
  CITY_TIME_OF_DAY_META,
  claimAiCareerDailyBonus,
  claimCityAchievement,
  claimCityCoopReward,
  claimCityPopulationMilestone,
  COMPANY_SECTORS,
  completeJobMiniGame,
  contributeCityCoopGoal,
  cycleCityTimeOfDay,
  exchangeBankCoinsToGems,
  foundOrUpgradeCompany,
  getCityAchievementProgress,
  getCityCoopGoal,
  getCityMarketDemandMultiplier,
  getCitySeasonForDay,
  getCommodityCurrentPrice,
  getDailyLivingBill,
  getDailyRealEstateIncome,
  getEngagementFeeForHomeTier,
  getMaxEnergyForState,
  getTownMetrics,
  getWorkEnergyCost,
  hireCompanyStaff,
  HOME_TIERS,
  ILLNESS_META,
  inspectClassmateCityHome,
  interactWithCitizen,
  interactWithCityPet,
  LIFE_CITY_CAREERS,
  listCityP2PListings,
  partnerWithCitizen,
  performPoliceAction,
  performTempleAction,
  postCityP2PListing,
  repayBankLoan,
  resolvePlayerGender,
  restructureBankLoans,
  selectCompanySector,
  sellFarmItemToCityMarket,
  sendCoinGiftToClassmate,
  servePrisonLabor,
  takeBankLoan,
  tradeMarketCommodity,
  triggerMultiStepScam,
  triggerScammerEncounter,
  triggerThiefEncounter,
  useInventoryItem,
  VEHICLE_TIERS,
  visitCityGardenAction,
  visitHospitalAction,
  visitLibraryAction,
  workCareerShift,
  type CityActionResult,
  type CityCitizen,
  type CityCoopGoalState,
  type CityDistrictId,
  type CityHomeShowcase,
  type CityP2PListing,
  type LifeCityCareerDef,
  type LifeCityState,
} from '../../lib/lifeCityEngine';

export const DistrictIcon: React.FC<{ district: Exclude<CityDistrictId, 'overview'>; className?: string }> = ({
  district,
  className = 'w-4 h-4',
}) => {
  switch (district) {
    case 'gardens':
      return <Sprout className={className} />;
    case 'library':
      return <BookOpen className={className} />;
    case 'school':
      return <GraduationCap className={className} />;
    case 'shops':
      return <ShoppingBag className={className} />;
    case 'company':
      return <Building2 className={className} />;
    case 'market':
      return <Store className={className} />;
    case 'job_board':
    case 'city_hall':
      return <Briefcase className={className} />;
    case 'bank':
      return <Landmark className={className} />;
    case 'hospital':
      return <HeartPulse className={className} />;
    case 'police':
      return <Scale className={className} />;
    case 'temple':
      return <Sparkles className={className} />;
    case 'lifestyle':
      return <Home className={className} />;
    case 'community':
      return <Users className={className} />;
  }
};

export const CitizenPortraitSvg: React.FC<{ citizen: CityCitizen; className?: string }> = ({
  citizen,
  className = 'w-9 h-9',
}) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <circle cx="20" cy="20" r="19" fill={citizen.avatarColor} opacity="0.22" />
    <circle cx="20" cy="20" r="18" fill="none" stroke={citizen.avatarColor} strokeWidth="1.5" />
    <path d="M9 36 C10 27 30 27 31 36" fill={citizen.avatarColor} />
    <circle cx="20" cy="16.5" r="7.5" fill="#fde6c4" />
    <path
      d="M12.5 15 C13 9.5 27 9.5 27.5 15 C24 12.5 16 12.5 12.5 15 Z"
      fill={citizen.hairColor || '#1e293b'}
    />
    <circle cx="17.5" cy="17" r="1.1" fill="#0f172a" />
    <circle cx="22.5" cy="17" r="1.1" fill="#0f172a" />
    <path d="M17.8 20 Q20 22 22.2 20" fill="none" stroke="#9a3412" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

export const MarketSparkline: React.FC<{ points: number[]; positive: boolean }> = ({ points, positive }) => {
  const safePts = points.length >= 2 ? points : [100, 100];
  const min = Math.min(...safePts);
  const max = Math.max(...safePts);
  const span = Math.max(1, max - min);
  const coords = safePts
    .map((v, i) => {
      const x = (i / Math.max(1, safePts.length - 1)) * 72 + 4;
      const y = 24 - ((v - min) / span) * 18;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 80 28" className="w-20 h-7 shrink-0" aria-hidden="true">
      <polyline
        fill="none"
        stroke={positive ? '#059669' : '#e11d48'}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
};

export interface LifeCityDistrictPanelProps {
  lang: AppLanguage;
  district: Exclude<CityDistrictId, 'overview'>;
  farmState: SchoolFarmState;
  cityState: LifeCityState;
  playerGems: number;
  students: Student[];
  onSelectDistrict: (district: CityDistrictId) => void;
  onRunAction: (res: CityActionResult, sfx?: 'coin' | 'tap' | 'build' | 'gift' | 'weed') => void;
  onSwitchToFarm: () => void;
  onBuySeed?: (cropId: CropId) => void;
  rewardItems?: RewardItem[];
  onRedeemReward?: (itemId: string, costGems: number) => void;
  hideFarmSwitchBanner?: boolean;
  showHeader?: boolean;
  backButtonLabel?: string;
  initialCommunitySubTab?: 'leaderboard' | 'p2p' | 'achievements' | 'feed';
  onOpenGovernanceModal?: (tab: GovernanceModalTab) => void;
  onOpenCentralExamHub?: () => void;
  onOpenLearningPassport?: () => void;
  onOpenCareerQuest?: () => void;
  onOpenSchoolLandPlot?: () => void;
  academicLoanDiscountPct?: number;
  playerGender?: 'male' | 'female' | 'other';
}

export const LifeCityDistrictPanel: React.FC<LifeCityDistrictPanelProps> = ({
  lang,
  district,
  farmState,
  cityState,
  playerGems,
  students,
  onSelectDistrict,
  onRunAction,
  onSwitchToFarm,
  onBuySeed,
  rewardItems = [],
  onRedeemReward,
  hideFarmSwitchBanner = false,
  showHeader = true,
  backButtonLabel = 'กลับเมือง 3D',
  initialCommunitySubTab,
  onOpenGovernanceModal,
  onOpenCentralExamHub,
  onOpenLearningPassport,
  onOpenCareerQuest,
  onOpenSchoolLandPlot,
  academicLoanDiscountPct = 0,
  playerGender,
}) => {
  const [companyNameDraft, setCompanyNameDraft] = useState(cityState.company.name);
  const [bankAmountDraft, setBankAmountDraft] = useState<string>('200');
  const [shopSubTab, setShopSubTab] = useState<'cafe' | 'seeds' | 'rewards'>('cafe');
  const [marketSubTab, setMarketSubTab] = useState<'commodities' | 'farm_goods'>('commodities');
  const [lifestyleSubTab, setLifestyleSubTab] = useState<'homes' | 'realestate' | 'pets'>('homes');
  const [communitySubTab, setCommunitySubTab] = useState<'leaderboard' | 'p2p' | 'achievements' | 'feed'>(
    initialCommunitySubTab || 'leaderboard'
  );
  const [jobSectorFilter, setJobSectorFilter] = useState<'all' | LifeCityCareerDef['jobSector']>('all');
  const [showJobMiniGame, setShowJobMiniGame] = useState(false);
  const [underworldTab, setUnderworldTab] = useState<UnderworldLotteryTab | null>(null);
  const [inspectedHome, setInspectedHome] = useState<CityHomeShowcase | null>(null);
  const [pendingTraditionShowcase, setPendingTraditionShowcase] = useState<{
    showcase: CityHomeShowcase;
    traditionCase: 'male_entering_female' | 'female_entering_male';
    feeCoins: number;
  } | null>(null);

  const effectivePlayerGender = useMemo(() => {
    if (playerGender === 'male' || playerGender === 'female') return playerGender;
    const savedDream = loadDreamTownFromStore<{
      wardrobe?: { gender?: 'male' | 'female' | 'neutral' };
    }>(cityState.schoolId, cityState.userId);
    const matchedStu = students.find(
      (s) => s.id === cityState.userId || (cityState.studentId && s.id === cityState.studentId)
    );
    return resolvePlayerGender({
      wardrobeGender: savedDream?.wardrobe?.gender,
      studentGender: matchedStu?.gender,
      nameTh: cityState.ownerNameTh || farmState.ownerName,
      prefixTh: matchedStu?.prefixTh,
    });
  }, [
    playerGender,
    cityState.schoolId,
    cityState.userId,
    cityState.studentId,
    cityState.ownerNameTh,
    students,
    farmState.ownerName,
  ]);

  const handleRequestOpenHomeShowcase = (showcase: CityHomeShowcase) => {
    if (showcase.id !== cityState.userId) {
      const traditionCase = checkCrossGenderHouseEntry({
        playerGender: effectivePlayerGender,
        targetGender: showcase.gender,
      });
      if (traditionCase) {
        farmAudio.playSfx('open');
        setPendingTraditionShowcase({
          showcase,
          traditionCase,
          feeCoins: getEngagementFeeForHomeTier(showcase.homeId),
        });
        return;
      }
    }
    farmAudio.playSfx('open');
    setInspectedHome(showcase);
  };
  const [coopGoal, setCoopGoal] = useState<CityCoopGoalState>(() => getCityCoopGoal(cityState.schoolId));
  const [p2pListings, setP2pListings] = useState<CityP2PListing[]>(() =>
    listCityP2PListings(cityState.schoolId)
  );
  const [p2pTitleDraft, setP2pTitleDraft] = useState('');
  const [p2pPriceDraft, setP2pPriceDraft] = useState('120');
  const [careerQuestTick, setCareerQuestTick] = useState(0);

  useEffect(() => {
    const syncLocalCommunity = () => {
      setP2pListings(listCityP2PListings(cityState.schoolId));
      setCoopGoal(getCityCoopGoal(cityState.schoolId));
      setCareerQuestTick((t) => t + 1);
    };
    const onCareerQuestUpdated = () => setCareerQuestTick((t) => t + 1);
    syncLocalCommunity();
    if (district === 'community' || district === 'job_board') {
      void hydrateCampusDataFromSupabase(cityState.schoolId);
    }
    window.addEventListener(CAMPUS_DATA_UPDATED_EVENT, syncLocalCommunity);
    window.addEventListener(CAREER_QUEST_UPDATED_EVENT, onCareerQuestUpdated);
    return () => {
      window.removeEventListener(CAMPUS_DATA_UPDATED_EVENT, syncLocalCommunity);
      window.removeEventListener(CAREER_QUEST_UPDATED_EVENT, onCareerQuestUpdated);
    };
  }, [cityState.schoolId, district]);

  useEffect(() => {
    if (initialCommunitySubTab) {
      setCommunitySubTab(initialCommunitySubTab);
    }
  }, [initialCommunitySubTab]);

  const careerAlignment = useMemo(() => {
    void careerQuestTick;
    return getCareerGameAlignmentForUser(cityState.schoolId, cityState.userId);
  }, [cityState.schoolId, cityState.userId, careerQuestTick]);

  const cityCareerAlignmentOpts = useMemo(
    () =>
      careerAlignment
        ? {
            alignedCityCareerIds: careerAlignment.cityCareerIds,
            careerTitleTh: careerAlignment.career.titleTh,
          }
        : undefined,
    [careerAlignment]
  );

  const isCurrentJobAlignedWithQuest = Boolean(
    careerAlignment?.cityCareerIds.includes(cityState.careerId)
  );

  const mergedCareers = useMemo(() => getMergedCareers(LIFE_CITY_CAREERS), []);
  const activeCareer =
    mergedCareers.find((c) => c.id === cityState.careerId) || CAREER_DEF_MAP[cityState.careerId];
  const currentSeason = getCitySeasonForDay(cityState.day);
  const currentTimeMeta = CITY_TIME_OF_DAY_META[cityState.timeOfDay || 'morning'];
  const illnessInfo = ILLNESS_META[cityState.illness];
  const maxEnergy = getMaxEnergyForState(cityState);
  const currentPet =
    cityState.petId !== 'none' ? CITY_PETS.find((p) => p.id === cityState.petId) || null : null;
  const dailyLivingBill = getDailyLivingBill(cityState);
  const dailyRealEstateRent = getDailyRealEstateIncome(cityState);
  const activeDistrictMeta = CITY_DISTRICTS_META.find((d) => d.id === district);

  const leaderboard = useMemo(
    () =>
      buildCityLeaderboard({
        schoolId: cityState.schoolId,
        currentState: cityState,
        currentUserCoins: farmState.coins,
        currentUserNameTh: farmState.ownerName || 'ฉัน',
        students,
      }),
    [cityState, farmState.coins, farmState.ownerName, students]
  );

  const socialFeed = useMemo(
    () =>
      buildTownSocialFeed({
        schoolId: cityState.schoolId,
        currentState: cityState,
        currentUserNameTh: farmState.ownerName || 'ฉัน',
        students,
      }),
    [cityState, farmState.ownerName, students]
  );

  const citizensInCurrentDistrict = useMemo(
    () => cityState.citizens.filter((c) => c.location === district),
    [district, cityState.citizens]
  );

  const ownedFarmCrops = useMemo(
    () => CROP_CATALOG.filter((crop) => (farmState.barn[crop.id] || 0) > 0),
    [farmState.barn]
  );

  const ownedFarmProducts = useMemo(
    () => PRODUCT_CATALOG.filter((prod) => (farmState.goods[prod.id] || 0) > 0),
    [farmState.goods]
  );

  const readyAchievementCount = CITY_ACHIEVEMENTS.filter(
    (a) =>
      getCityAchievementProgress(cityState, a.id) >= a.target &&
      !(cityState.claimedAchievements || []).includes(a.id)
  ).length;

  return (
    <div className="space-y-4 text-[#2C2218]">
      {showHeader && (
        <div className="game-header-bar rounded-2xl border-2 border-[#e1cca3] p-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                farmAudio.playSfx('tap');
                onSelectDistrict('overview');
              }}
              className="game-btn-cream min-h-[38px] px-3.5 rounded-xl text-xs font-black inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backButtonLabel}</span>
            </button>
            {activeDistrictMeta && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl border-2 border-white/80 flex items-center justify-center text-white shrink-0 shadow-sm"
                  style={{ backgroundColor: activeDistrictMeta.accentHex }}
                >
                  <DistrictIcon district={activeDistrictMeta.id} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-base font-black text-[#2C2218] truncate">{activeDistrictMeta.nameTh}</h2>
                  <p className="text-xs text-[#6E5C46] truncate">{activeDistrictMeta.subtitleTh}</p>
                </div>
              </div>
            )}
          </div>

          {activeCareer.specialtyDistrict === district && (
            <span className="px-3 py-1 rounded-xl border border-amber-300 bg-amber-100/90 text-xs font-black text-[#3B2608]">
              โบนัสสายอาชีพ &ldquo;{activeCareer.nameTh}&rdquo; ทำงานในย่านนี้
            </span>
          )}
        </div>
      )}

      {/* Illustrated District Scene Banner */}
      {district !== 'lifestyle' && LANDMARK_BANNER_IMAGES[district] && (
        <div className="relative h-20 sm:h-24 lg:h-28 rounded-2xl overflow-hidden border-2 border-[#e1cca3] bg-[#FAF3E1] shadow-md">
          <img
            src={LANDMARK_BANNER_IMAGES[district]}
            alt={activeDistrictMeta?.nameTh || district}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/82 via-[#2B2014]/25 to-transparent"
          />
          <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black text-white truncate drop-shadow">
                {activeDistrictMeta?.nameTh}
              </p>
              <p className="text-[11px] text-[#FAF3E1] truncate">
                {activeDistrictMeta?.subtitleTh}
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold text-amber-200 shrink-0 whitespace-nowrap drop-shadow">
              {currentTimeMeta.nameTh} · {currentSeason.nameTh}
            </span>
          </div>
        </div>
      )}

      {/* Citizens Visiting This Building (With Social Chat / Hangout Actions) */}
      {citizensInCurrentDistrict.length > 0 && (
        <div className="game-panel rounded-2xl p-4 space-y-2.5">
          <p className="text-xs font-black text-[#5B4935]">ผู้คนที่อยู่ในสถานที่นี้ตอนนี้</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {citizensInCurrentDistrict.map((c) => (
              <div
                key={c.id}
                className="game-card p-3 rounded-xl flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <CitizenPortraitSvg citizen={c} className="w-10 h-10 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#2C2218] truncate">{c.nameTh}</span>
                      <span className="text-[11px] font-bold text-rose-600 inline-flex items-center gap-0.5 tabular-nums shrink-0">
                        <Heart className="w-3 h-3" /> {c.friendship}%
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6E5C46] truncate">{c.roleTh}</p>
                    <p className="text-xs text-[#2C2218] pt-0.5">&ldquo;{c.dialogueTh}&rdquo;</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onRunAction(interactWithCitizen(cityState, c.id, 'chat'), 'tap')}
                    className="game-btn-cream flex-1 min-h-[32px] px-2 rounded-lg text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 text-sky-600" />
                    <span>ทักทาย</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(interactWithCitizen(cityState, c.id, 'hangout'), 'gift')}
                    className="game-btn-sky flex-1 min-h-[32px] px-2 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    คุย (-10⚡)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const showcase = inspectClassmateCityHome({
                        schoolId: cityState.schoolId,
                        targetId: c.id,
                        currentState: cityState,
                        currentUserCoins: farmState.coins,
                        currentUserNameTh: farmState.ownerName || 'ฉัน',
                        students,
                      });
                      if (showcase) {
                        handleRequestOpenHomeShowcase(showcase);
                      }
                    }}
                    className="game-btn-cream min-h-[32px] px-2 rounded-lg text-sky-700 text-xs font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3 h-3" />
                    <span>บ้าน</span>
                  </button>
                  {c.friendship >= 55 && cityState.roommateId !== c.id && (
                    <button
                      type="button"
                      onClick={() => onRunAction(partnerWithCitizen(cityState, c.id), 'gift')}
                      className="game-btn-emerald w-full min-h-[30px] px-2 rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Handshake className="w-3 h-3" />
                      <span>ชวนเป็นรูมเมท (-30% ค่าครองชีพ)</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 1. COMMUNITY GARDENS */}
      {district === 'gardens' && (
        <section className="space-y-4">
          {!hideFarmSwitchBanner && (
            <div className="rounded-2xl bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-2 border-emerald-300 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div>
                <h3 className="text-sm font-black text-[#2C2218]">สวนของคุณ: {farmState.farmName}</h3>
                <p className="text-xs text-[#5B4935]">
                  ปลูกผัก รดน้ำ เลี้ยงสัตว์ ประมง และเสิร์ฟคาเฟ่ได้ทันทีภายในเมืองจำลองชีวิต (LifeTown 3D)
                </p>
              </div>
              <button
                type="button"
                onClick={onSwitchToFarm}
                className="game-btn-emerald min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
              >
                เปิดแปลงปลูกผักของฉัน
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {cityState.citizens.map((citizen) => (
              <div
                key={citizen.id}
                className="game-card rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <CitizenPortraitSvg citizen={citizen} className="w-11 h-11 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-[#2C2218] truncate">สวนของ {citizen.nameTh}</h4>
                      <span className="text-xs font-bold text-emerald-700 tabular-nums shrink-0">
                        Lv.{citizen.gardenLevel}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5C46]">
                      พืชเด่น: {citizen.specialtyCrop} · มิตรภาพ {citizen.friendship}%
                    </p>
                    <p className="text-xs text-[#2C2218]">&ldquo;{citizen.dialogueTh}&rdquo;</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFE6D2]">
                  <button
                    type="button"
                    disabled={citizen.helpedToday}
                    onClick={() => onRunAction(visitCityGardenAction(cityState, citizen.id, 'water_help'), 'coin')}
                    className="game-btn-emerald min-h-[36px] px-3.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {citizen.helpedToday ? 'ช่วยดูแลวันนี้แล้ว' : 'ช่วยรดน้ำสวน (+เหรียญ)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(visitCityGardenAction(cityState, citizen.id, 'gift_snack'), 'gift')}
                    className="game-btn-cream min-h-[36px] px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    มอบของขวัญ (+มิตรภาพ)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 2. UNIFIED SHOPS: CAFE SUPPLIES + FARM SEEDS + SCHOOL REWARDS */}
      {district === 'shops' && (
        <section className="space-y-4">
          <div className="game-panel rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="game-tab-tray flex items-center gap-1 p-1 rounded-xl overflow-x-auto no-scrollbar">
              {[
                { id: 'cafe' as const, label: 'เสบียง & คาเฟ่เมือง (เหรียญ)' },
                ...(onBuySeed ? [{ id: 'seeds' as const, label: 'เมล็ดพันธุ์สวน (เหรียญ)' }] : []),
                ...(onRedeemReward ? [{ id: 'rewards' as const, label: 'แลกของรางวัลครู (Gems)' }] : []),
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShopSubTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black whitespace-nowrap cursor-pointer transition ${
                    shopSubTab === t.id
                      ? 'game-btn-amber'
                      : 'text-[#5B4935] hover:bg-white/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className="font-bold text-amber-700">{farmState.coins.toLocaleString()} เหรียญ</span>
              <span className="text-[#CBBBA0]">·</span>
              <span className="font-bold text-cyan-700">{playerGems.toLocaleString()} Gems</span>
            </div>
          </div>

          {shopSubTab === 'cafe' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 game-panel rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-[#2C2218]">สินค้าในร้านค้า & คาเฟ่ชุมชน</h3>
                  {cityState.careerId === 'chef_cafe' && (
                    <span className="text-xs font-bold text-orange-700">ส่วนลดอาชีพเชฟ -15% หมวดอาหาร</span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CITY_SHOP_ITEMS.map((item) => {
                    const finalPrice =
                      cityState.careerId === 'chef_cafe' && item.category === 'food'
                        ? Math.round(item.priceCoins * 0.85)
                        : item.priceCoins;
                    return (
                      <div
                        key={item.id}
                        className="game-card p-3.5 rounded-xl flex flex-col justify-between gap-2.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-black text-[#2C2218]">{item.nameTh}</span>
                            <span className="text-xs font-black text-amber-700 tabular-nums">{finalPrice} เหรียญ</span>
                          </div>
                          <p className="text-[11px] text-[#6E5C46]">{item.descTh}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRunAction(buyShopItem(cityState, item.id, 1, farmState.coins), 'coin')}
                            className="game-btn-amber flex-1 min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                          >
                            ซื้อ 1 ชิ้น
                          </button>
                          <button
                            type="button"
                            onClick={() => onRunAction(buyShopItem(cityState, item.id, 3, farmState.coins), 'coin')}
                            className="game-btn-cream min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                          >
                            ×3
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 game-panel rounded-2xl p-4 space-y-3">
                <h3 className="text-sm font-black text-[#2C2218]">กระเป๋าเสบียงของคุณ</h3>
                <div className="space-y-2">
                  {CITY_SHOP_ITEMS.map((item) => {
                    const owned = cityState.bag[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="game-card p-2.5 rounded-xl flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2C2218] truncate">{item.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46] tabular-nums">คงเหลือ {owned} ชิ้น</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned <= 0}
                          onClick={() => onRunAction(useInventoryItem(cityState, item.id), 'tap')}
                          className="game-btn-emerald min-h-[32px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                        >
                          ใช้งาน
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {shopSubTab === 'seeds' && onBuySeed && (
            <div className="game-panel rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black text-[#2C2218]">ร้านเมล็ดพันธุ์สวนประจำเมือง</h3>
                  <p className="text-xs text-[#6E5C46]">
                    ซื้อเมล็ดด้วยเหรียญเมือง แล้วไปปลูกลงแปลงที่สวนของคุณ (Lv.{getTownLevelFromXp(farmState.farmXp).level})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDistrict('gardens')}
                  className="game-btn-emerald min-h-[34px] px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  ไปแปลงปลูกผัก →
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {CROP_CATALOG.map((crop) => {
                  const unlocked = isCropUnlocked(crop.id, farmState, 999);
                  const owned = farmState.seeds[crop.id] || 0;
                  const canAfford = farmState.coins >= crop.seedCost;
                  return (
                    <div
                      key={crop.id}
                      className="game-card p-3.5 rounded-xl flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-[#2C2218]">{crop.nameTh}</span>
                          <span className="text-xs font-black text-amber-700 tabular-nums">
                            {crop.seedCost} เหรียญ
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6E5C46] tabular-nums">
                          โตใน {crop.watersNeeded} น้ำ · ขายได้ {crop.sellPrice} เหรียญ · มี {owned} เมล็ด
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked || !canAfford}
                        onClick={() => onBuySeed(crop.id)}
                        className="game-btn-emerald min-h-[34px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                      >
                        {!unlocked
                          ? `ปลดล็อกที่สวน Lv.${crop.unlockTownLevel}`
                          : canAfford
                            ? `ซื้อเมล็ด (${crop.seedCost} เหรียญ)`
                            : 'เหรียญไม่พอ'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {shopSubTab === 'rewards' && onRedeemReward && (
            <div className="game-panel rounded-2xl p-4 space-y-3">
              <div>
                <h3 className="text-sm font-black text-[#2C2218]">ร้านแลกของรางวัล & สิทธิพิเศษจากครู</h3>
                <p className="text-xs text-[#6E5C46]">
                  ใช้ Gems ที่สะสมจากการเล่นเกม การเรียน และคาเฟ่ในเมือง มาแลกของรางวัลจริงได้เลย
                </p>
              </div>
              {rewardItems.filter((r) => r.category !== 'frame' && r.category !== 'title').length === 0 ? (
                <p className="py-8 text-center text-xs text-[#6E5C46]">
                  ยังไม่มีรายการสิทธิพิเศษจากครูในขณะนี้ — ดูกรอบโปรไฟล์และฉายาได้ในโปรไฟล์ & ภารกิจ
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {rewardItems
                    .filter((r) => r.category !== 'frame' && r.category !== 'title')
                    .map((item) => {
                      const canAfford = playerGems >= item.costGems && item.stock > 0;
                      return (
                        <div
                          key={item.id}
                          className="game-card p-3.5 rounded-xl flex flex-col justify-between gap-2.5"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2 text-xs font-mono font-bold">
                              <span className="text-cyan-700">{item.costGems} Gems</span>
                              <span className="text-[#6E5C46]">เหลือ {item.stock}</span>
                            </div>
                            <h4 className="text-xs font-bold text-[#2C2218]">{item.titleTh}</h4>
                            <p className="text-[11px] text-[#6E5C46] line-clamp-2">{item.descriptionTh}</p>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onRedeemReward(item.id, item.costGems)}
                            className="game-btn-sky min-h-[34px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                          >
                            {item.stock <= 0 ? 'หมดชั่วคราว' : canAfford ? 'ขอแลกสิทธิ์' : 'Gems ไม่พอ'}
                          </button>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 3. COMPANY & WORK */}
      {district === 'company' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="game-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">เข้าทำงานประจำวันตามสายอาชีพ</h3>
            <div className="game-card p-3.5 rounded-xl space-y-1.5 text-xs">
              <p className="font-bold text-[#2C2218]">
                อาชีพปัจจุบัน: {activeCareer.nameTh} (Lv.{cityState.careerLevel})
              </p>
              <p className="text-[#5B4935] tabular-nums">
                ค่าตอบแทนพื้นฐาน {activeCareer.baseSalary} เหรียญ/กะ · ใช้พลังงาน{' '}
                {getWorkEnergyCost(cityState, activeCareer.energyCost)}
              </p>
              <p className="text-sky-700 font-semibold">{activeCareer.perkTh}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowJobMiniGame(true)}
                className="game-btn-amber min-h-[40px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เข้ากะมินิเกม (โบนัส ×1.8)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(workCareerShift(cityState, farmState.coins, cityCareerAlignmentOpts), 'coin')}
                className="game-btn-sky min-h-[40px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ลงเวลาด่วน (+เงินเดือน{isCurrentJobAlignedWithQuest ? ' +20%' : ''})
              </button>
              <button
                type="button"
                onClick={() => onSelectDistrict('job_board')}
                className="game-btn-cream min-h-[40px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เปิดกระดานสมัครงาน
              </button>
            </div>
          </div>

          <div className="game-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">
              {cityState.company.founded ? `บริษัทของฉัน: ${cityState.company.name}` : 'ก่อตั้งบริษัทส่วนตัว'}
            </h3>
            {!cityState.company.founded ? (
              <div className="space-y-3">
                <p className="text-xs text-[#5B4935]">
                  จดทะเบียนธุรกิจของคุณเองเพื่อรับกำไรปันผลอัตโนมัติทุกวัน (500 เหรียญ · ลด 15% สำหรับ CEO)
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={40}
                    value={companyNameDraft}
                    onChange={(e) => setCompanyNameDraft(e.target.value)}
                    placeholder="ตั้งชื่อบริษัทของคุณ..."
                    className="flex-1 min-h-[38px] px-3 rounded-xl border-2 border-[#DEC99E] bg-white text-[#2C2218] placeholder:text-[#9A8972] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onRunAction(foundOrUpgradeCompany(cityState, farmState.coins, companyNameDraft), 'build')
                    }
                    className="game-btn-sky min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    ก่อตั้งบริษัท
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="game-slot p-2.5 rounded-xl">
                    <p className="text-[#6E5C46]">ระดับบริษัท</p>
                    <p className="font-black text-[#2C2218] mt-0.5">Lv.{cityState.company.level}/5</p>
                  </div>
                  <div className="game-slot p-2.5 rounded-xl">
                    <p className="text-[#6E5C46]">พนักงาน</p>
                    <p className="font-black text-[#2C2218] mt-0.5">
                      {cityState.company.staffCount}/{cityState.company.level * 3} คน
                    </p>
                  </div>
                  <div className="game-slot p-2.5 rounded-xl">
                    <p className="text-[#6E5C46]">กำไร/วัน</p>
                    <p className="font-black text-emerald-700 mt-0.5">+{cityState.company.dailyBaseProfit}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRunAction(foundOrUpgradeCompany(cityState, farmState.coins), 'build')}
                    className="game-btn-sky min-h-[38px] px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {cityState.company.level >= 5
                      ? 'ระดับสูงสุดแล้ว'
                      : `อัปเกรดบริษัทเป็น Lv.${cityState.company.level + 1}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(hireCompanyStaff(cityState, farmState.coins), 'coin')}
                    className="game-btn-cream min-h-[38px] px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    จ้างพนักงานเพิ่ม (220 เหรียญ)
                  </button>
                </div>

                {/* Company Sector Specialization */}
                <div className="pt-2 border-t border-[#E8D9B5] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-black text-[#2C2218]">สายธุรกิจเฉพาะทางของบริษัท</span>
                    <span className="text-[11px] font-bold text-sky-700">เปลี่ยนสายฟรี</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {COMPANY_SECTORS.map((sec) => {
                      const active = (cityState.company.sectorId || 'tech_ai') === sec.id;
                      return (
                        <button
                          key={sec.id}
                          type="button"
                          onClick={() => onRunAction(selectCompanySector(cityState, sec.id), 'build')}
                          className={`p-2.5 rounded-xl text-left transition cursor-pointer ${
                            active
                              ? 'border-2 border-sky-500 bg-gradient-to-br from-sky-50 to-white shadow-xs'
                              : 'game-card hover:brightness-[1.02]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-black text-[#2C2218]">{sec.nameTh}</span>
                            {active && (
                              <span className="text-[10px] font-black text-sky-700 shrink-0">ใช้งานอยู่</span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#5B4935] mt-0.5 leading-snug">{sec.perkTh}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. CENTRAL MARKET */}
      {district === 'market' && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">ตลาดกลางเมือง & กระดานราคาโภคภัณฑ์</h3>
              <p className="text-xs text-[#6E5C46]">
                ดูแนวโน้มกราฟราคารายวัน ซื้อต่ำขายสูง และขายผลผลิตจากฟาร์ม 3D
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="game-tab-tray flex items-center gap-1 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setMarketSubTab('commodities')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                    marketSubTab === 'commodities'
                      ? 'game-btn-sky'
                      : 'text-[#5B4935] hover:bg-white/60'
                  }`}
                >
                  โภคภัณฑ์ตลาด
                </button>
                <button
                  type="button"
                  onClick={() => setMarketSubTab('farm_goods')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                    marketSubTab === 'farm_goods'
                      ? 'game-btn-emerald'
                      : 'text-[#5B4935] hover:bg-white/60'
                  }`}
                >
                  ขายผลผลิตฟาร์ม ({ownedFarmCrops.length + ownedFarmProducts.length})
                </button>
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border-2 border-amber-300 bg-gradient-to-r from-[#FFFBEB] via-[#FFF7ED] to-[#FEF2F2] flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black text-[#2C2218] flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-amber-600" />
                <span>แผงลอตเตอรี่เสี่ยงโชค & ซอยมืดหลังตลาด (บ่อนเถื่อนใต้ดิน)</span>
              </p>
              <p className="text-[11px] text-[#5B4935] mt-0.5 tabular-nums">
                ถือสลากรอออกรางวัล {(cityState.lotteryTickets || []).length} ใบ · บ่อนลับจ่ายหนักแต่ระวังตำรวจบุกปรับและติดคุก!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setUnderworldTab('lottery')}
                className="game-btn-amber min-h-[34px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Ticket className="w-3.5 h-3.5" />
                <span>ซื้อลอตเตอรี่ / บัตรขูด</span>
              </button>
              <button
                type="button"
                onClick={() => setUnderworldTab('underground')}
                className="game-btn-rose min-h-[34px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>เข้าบ่อนลับใต้ดิน</span>
              </button>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border-2 space-y-2.5 ${
              currentTimeMeta.nightMarketOpen
                ? 'border-orange-300 bg-gradient-to-r from-orange-50 via-[#FFF7DF] to-amber-50'
                : 'game-card'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-orange-700 inline-flex items-center gap-1.5">
                  <Moon className="w-3.5 h-3.5" />
                  <span>ตลาดนัดกลางคืน (Night Market)</span>
                </p>
                <p className="text-[11px] text-[#5B4935]">
                  {currentTimeMeta.nightMarketOpen
                    ? 'เปิดร้านแล้ว! ซื้อเมนูสตรีทฟู้ดราคาพิเศษเพิ่มพลังงานและลดความเครียดทันที'
                    : 'เปิดบริการช่วงยามเย็นและกลางคืน กดปุ่มเวลาด้านบนเพื่อแวะมาช้อปยามค่ำได้'}
                </p>
              </div>
              {!currentTimeMeta.nightMarketOpen && (
                <button
                  type="button"
                  onClick={() => onRunAction(cycleCityTimeOfDay(cityState), 'tap')}
                  className="game-btn-amber min-h-[30px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  เลื่อนเวลาในเมือง
                </button>
              )}
            </div>
            {currentTimeMeta.nightMarketOpen && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {CITY_NIGHT_MARKET_ITEMS.map((nm) => (
                  <div
                    key={nm.id}
                    className="game-card p-3 rounded-xl flex flex-col justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#2C2218]">{nm.titleTh}</p>
                      <p className="text-[11px] text-[#6E5C46] mt-0.5">{nm.descTh}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRunAction(buyNightMarketSpecial(cityState, nm.id, farmState.coins), 'coin')}
                      className="game-btn-amber w-full min-h-[32px] rounded-lg text-xs font-black cursor-pointer tabular-nums"
                    >
                      ซื้อทานทันที ({nm.priceCoins} เหรียญ)
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {marketSubTab === 'commodities' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CITY_MARKET_COMMODITIES.map((item) => {
                const price = getCommodityCurrentPrice(cityState, item.id);
                const mult = cityState.marketMultipliers[item.id] ?? 1;
                const prev = cityState.marketPrevMultipliers[item.id] ?? 1;
                const diffPct = Math.round(((mult - prev) / Math.max(0.01, prev)) * 100);
                const held = cityState.commodityHoldings[item.id] || 0;
                const history = cityState.priceHistory[item.id] || [item.basePrice, price];
                return (
                  <div
                    key={item.id}
                    className="game-card p-3.5 rounded-xl space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#2C2218] truncate">{item.nameTh}</p>
                        <p className="text-[11px] text-[#6E5C46] tabular-nums">
                          {item.categoryTh} · ถือครอง {held} {item.unitTh}
                        </p>
                      </div>
                      <MarketSparkline points={history} positive={diffPct >= 0} />
                      <div className="text-right tabular-nums shrink-0">
                        <p className="text-sm font-black text-amber-700">{price} เหรียญ</p>
                        <p
                          className={`text-[11px] font-bold inline-flex items-center gap-0.5 ${
                            diffPct >= 0 ? 'text-emerald-700' : 'text-rose-600'
                          }`}
                        >
                          {diffPct >= 0 ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                          {diffPct >= 0 ? `+${diffPct}%` : `${diffPct}%`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'buy', item.id, 1, farmState.coins), 'coin')}
                        className="game-btn-sky flex-1 min-h-[34px] rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ซื้อ 1
                      </button>
                      <button
                        type="button"
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'buy', item.id, 5, farmState.coins), 'coin')}
                        className="game-btn-cream min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ซื้อ 5
                      </button>
                      <button
                        type="button"
                        disabled={held <= 0}
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'sell', item.id, 1, farmState.coins), 'coin')}
                        className="game-btn-emerald flex-1 min-h-[34px] rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ขาย 1
                      </button>
                      <button
                        type="button"
                        disabled={held <= 0}
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'sell', item.id, held, farmState.coins), 'coin')}
                        className="game-btn-cream min-h-[34px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-emerald-700 text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ขายหมด
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-3">
              {ownedFarmCrops.length + ownedFarmProducts.length === 0 ? (
                <div className="game-slot p-6 text-center rounded-xl border-dashed text-xs text-[#6E5C46]">
                  ยังไม่มีผลผลิตหรือสินค้าแปรรูปในยุ้งฉาง ลองแวะกลับสวนเพื่อปลูกผักหรือทำเมนูคาเฟ่ก่อนนะ
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {ownedFarmCrops.map((crop) => {
                    const qty = farmState.barn[crop.id] || 0;
                    const mult = getCityMarketDemandMultiplier(cityState, crop.id);
                    const unitPrice = Math.max(10, Math.round(crop.sellPrice * mult));
                    return (
                      <div key={crop.id} className="game-card p-3 rounded-xl space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#2C2218]">{crop.nameTh}</span>
                          <span className="text-xs font-bold text-emerald-700 tabular-nums">
                            {unitPrice} เหรียญ (×{mult})
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6E5C46] tabular-nums">ในยุ้งฉาง: {qty}</p>
                        <button
                          type="button"
                          onClick={() =>
                            onRunAction(
                              sellFarmItemToCityMarket(
                                cityState,
                                'crop',
                                crop.id as CropId,
                                crop.nameTh,
                                crop.sellPrice,
                                qty,
                                1
                              ),
                              'coin'
                            )
                          }
                          className="game-btn-emerald w-full min-h-[34px] rounded-lg text-xs font-black cursor-pointer"
                        >
                          ขาย 1 ชิ้น
                        </button>
                      </div>
                    );
                  })}
                  {ownedFarmProducts.map((prod) => {
                    const qty = farmState.goods[prod.id] || 0;
                    const mult = getCityMarketDemandMultiplier(cityState, prod.id);
                    const unitPrice = Math.max(15, Math.round(prod.sellPrice * mult));
                    return (
                      <div key={prod.id} className="game-card p-3 rounded-xl space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#2C2218]">{prod.nameTh}</span>
                          <span className="text-xs font-bold text-emerald-700 tabular-nums">
                            {unitPrice} เหรียญ (×{mult})
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6E5C46] tabular-nums">ในคลังสินค้า: {qty}</p>
                        <button
                          type="button"
                          onClick={() =>
                            onRunAction(
                              sellFarmItemToCityMarket(
                                cityState,
                                'product',
                                prod.id as ProductId,
                                prod.nameTh,
                                prod.sellPrice,
                                qty,
                                1
                              ),
                              'coin'
                            )
                          }
                          className="game-btn-emerald w-full min-h-[34px] rounded-lg text-xs font-black cursor-pointer"
                        >
                          ขาย 1 ชิ้น
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E7DCC4]">
                <button
                  type="button"
                  onClick={() => onSelectDistrict('gardens')}
                  className="game-btn-emerald min-h-[34px] px-3.5 rounded-xl text-xs font-black cursor-pointer"
                >
                  ไปแปลงปลูกผัก & เก็บเกี่ยว →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopSubTab('seeds');
                    onSelectDistrict('shops');
                  }}
                  className="game-btn-cream min-h-[34px] px-3.5 rounded-xl text-xs font-black cursor-pointer"
                >
                  ซื้อเมล็ดพันธุ์เพิ่มที่ร้านค้าเมือง
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5. LIFESTYLE: HOMES, EV VEHICLES, REAL ESTATE, FURNITURE & PETS */}
      {district === 'lifestyle' && (
        <section className="space-y-4">
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#e1cca3] bg-[#FAF3E1] min-h-[150px] flex flex-col justify-end shadow-md">
            <img
              src={villaBannerImg}
              alt="บ้านพักและยานพาหนะสมัยใหม่"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-85"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/82 via-[#2B2014]/35 to-transparent"
            />
            <div className="relative z-10 p-4 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-amber-200">
                  {currentSeason.nameTh} · Lifestyle & Passive Wealth
                </p>
                <h3 className="text-lg font-black text-white drop-shadow">
                  บ้านพัก EV · อสังหาฯ ปล่อยเช่า & สัตว์เลี้ยงคู่ใจ
                </h3>
                <p className="text-xs text-[#FAF3E1]">
                  พลังงานสูงสุด {maxEnergy} · ค่าครองชีพ -{dailyLivingBill}/วัน · ค่าเช่าอสังหาฯ +{dailyRealEstateRent}/วัน
                </p>
              </div>
              <div className="game-tab-tray flex items-center gap-1 p-1 rounded-xl shrink-0">
                {(
                  [
                    { id: 'homes', label: 'บ้าน & รถ EV' },
                    { id: 'realestate', label: 'อสังหาฯ & เฟอร์นิเจอร์' },
                    { id: 'pets', label: 'สัตว์เลี้ยงคู่ใจ' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLifestyleSubTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                      lifestyleSubTab === tab.id
                        ? 'game-btn-violet'
                        : 'text-[#5B4935] hover:bg-white/60'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {lifestyleSubTab === 'homes' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="game-panel rounded-2xl p-4 space-y-3">
                <h4 className="text-sm font-black text-[#2C2218] inline-flex items-center gap-2">
                  <Home className="w-4 h-4 text-violet-600" />
                  <span>เลือกบ้านพักอาศัย</span>
                </h4>
                <div className="space-y-2.5">
                  {HOME_TIERS.map((home) => {
                    const owned = cityState.homeId === home.id;
                    return (
                      <div
                        key={home.id}
                        className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-2 border-violet-400 bg-gradient-to-r from-violet-50 to-white shadow-xs' : 'game-card'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-[#2C2218]">{home.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{home.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityHome(cityState, home.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'game-btn-violet cursor-default'
                              : 'game-btn-sky'
                          }`}
                        >
                          {owned ? 'พักอาศัยอยู่' : `${home.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="game-panel rounded-2xl p-4 space-y-3">
                <h4 className="text-sm font-black text-[#2C2218] inline-flex items-center gap-2">
                  <Car className="w-4 h-4 text-cyan-600" />
                  <span>เลือกยานพาหนะประจำตัว</span>
                </h4>
                <div className="space-y-2.5">
                  {VEHICLE_TIERS.map((veh) => {
                    const owned = cityState.vehicleId === veh.id;
                    return (
                      <div
                        key={veh.id}
                        className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-2 border-cyan-400 bg-gradient-to-r from-cyan-50 to-white shadow-xs' : 'game-card'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-[#2C2218]">{veh.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{veh.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityVehicle(cityState, veh.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'game-btn-emerald cursor-default'
                              : 'game-btn-sky'
                          }`}
                        >
                          {owned ? 'ใช้งานอยู่' : `${veh.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {lifestyleSubTab === 'realestate' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="game-panel rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-black text-[#2C2218]">ซื้ออสังหาริมทรัพย์ปล่อยเช่า (Passive Income)</h4>
                  <span className="text-xs font-bold text-emerald-700 tabular-nums">
                    +{dailyRealEstateRent} เหรียญ/วัน
                  </span>
                </div>
                <div className="space-y-2.5">
                  {CITY_REAL_ESTATE.map((prop) => {
                    const owned = (cityState.ownedProperties || []).includes(prop.id);
                    return (
                      <div
                        key={prop.id}
                        className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-white shadow-xs' : 'game-card'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-[#2C2218]">{prop.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{prop.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyRealEstateProperty(cityState, prop.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'game-btn-emerald cursor-default'
                              : 'game-btn-sky'
                          }`}
                        >
                          {owned ? 'รับค่าเช่าอยู่' : `${prop.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="game-panel rounded-2xl p-4 space-y-3">
                <h4 className="text-sm font-black text-[#2C2218]">ตกแต่งบ้านด้วยเฟอร์นิเจอร์เสริมพลัง</h4>
                <div className="space-y-2.5">
                  {CITY_FURNITURE.map((furn) => {
                    const owned = (cityState.ownedFurniture || []).includes(furn.id);
                    return (
                      <div
                        key={furn.id}
                        className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-2 border-amber-400 bg-gradient-to-r from-amber-50 to-white shadow-xs' : 'game-card'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-black text-[#2C2218]">{furn.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{furn.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityFurniture(cityState, furn.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'game-btn-amber cursor-default'
                              : 'game-btn-sky'
                          }`}
                        >
                          {owned ? 'ติดตั้งแล้ว' : `${furn.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {lifestyleSubTab === 'pets' && (
            <div className="space-y-4">
              {currentPet && (
                <div className="rounded-2xl bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 border-2 border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl border-2 border-white flex items-center justify-center text-white shrink-0 shadow-sm"
                      style={{ backgroundColor: currentPet.accentHex }}
                    >
                      <PawPrint className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-[#2C2218]">
                        คู่หูของคุณ: {currentPet.nameTh} ({currentPet.speciesTh})
                      </h4>
                      <p className="text-xs text-[#5B4935] tabular-nums">
                        เพิ่ม Max Energy +{currentPet.maxEnergyBonus} · โบนัสเล่นประจำวัน +{currentPet.dailyWorkBonusCoins} เหรียญ
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={cityState.petInteractedToday}
                    onClick={() => onRunAction(interactWithCityPet(cityState), 'gift')}
                    className="game-btn-amber min-h-[38px] px-4 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    {cityState.petInteractedToday ? 'เล่นด้วยวันนี้แล้ว' : 'ให้อาหาร & เล่น (+10 ⚡ +เหรียญ)'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CITY_PETS.map((pet) => {
                  const owned = cityState.petId === pet.id;
                  return (
                    <div
                      key={pet.id}
                      className={`p-4 rounded-2xl flex items-center justify-between gap-3 ${
                        owned ? 'border-2 border-amber-400 bg-gradient-to-r from-amber-50 to-white shadow-xs' : 'game-card'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl border-2 border-white flex items-center justify-center text-white shrink-0 shadow-sm"
                          style={{ backgroundColor: pet.accentHex }}
                        >
                          <PawPrint className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#2C2218]">{pet.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{pet.speciesTh}</p>
                          <p className="text-[11px] text-[#5B4935] mt-1">{pet.descTh}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => onRunAction(adoptCityPet(cityState, pet.id, farmState.coins), 'gift')}
                        className={`min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap shrink-0 ${
                          owned
                            ? 'game-btn-amber cursor-default'
                            : 'game-btn-sky'
                        }`}
                      >
                        {owned ? 'กำลังดูแล' : `${pet.priceCoins.toLocaleString()} เหรียญ`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 5B. COMMUNITY PLAZA */}
      {district === 'community' && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">จัตุรัสชุมชน · อันดับเมือง ตลาดเพื่อน & เหรียญตรา</h3>
              <p className="text-xs text-[#6E5C46]">
                เทียบอันดับความมั่งคั่งกับเพื่อนในโรงเรียน แลกเปลี่ยนสินค้า P2P ส่งของขวัญ และรับรางวัลเหรียญตรา
              </p>
            </div>
            <div className="game-tab-tray flex flex-wrap items-center gap-1 p-1 rounded-xl">
              {(
                [
                  { id: 'leaderboard', label: 'อันดับเศรษฐีเมือง' },
                  { id: 'feed', label: 'ฟีดข่าว & กิจกรรมร่วม' },
                  { id: 'p2p', label: `ตลาด P2P (${p2pListings.length})` },
                  { id: 'achievements', label: `เหรียญตรา (${readyAchievementCount})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCommunitySubTab(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap ${
                    communitySubTab === tab.id
                      ? 'game-btn-emerald'
                      : 'text-[#5B4935] hover:bg-white/60'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {onOpenGovernanceModal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenGovernanceModal('politics')}
                    className="game-btn-amber px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    เลือกตั้งนายก &amp; ประมูล
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGovernanceModal('spy_coop')}
                    className="game-btn-sky px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    สายสืบ &amp; ภารกิจทีม
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#EEF7FF] to-[#ECFDF5] border-2 border-sky-300 space-y-2.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-sky-700">
                  เป้าหมายรวมพลังทั้งโรงเรียน · รอบที่ {coopGoal.cycle}
                </p>
                <h4 className="text-xs sm:text-sm font-black text-[#2C2218]">{coopGoal.titleTh}</h4>
              </div>
              <span className="text-xs font-bold text-emerald-700 tabular-nums">
                {coopGoal.currentActions}/{coopGoal.targetActions} ครั้ง
              </span>
            </div>
            <div className="game-slot w-full h-2.5 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-500 to-emerald-500 transition-all duration-300"
                style={{
                  width: `${Math.min(100, Math.round((coopGoal.currentActions / Math.max(1, coopGoal.targetActions)) * 100))}%`,
                }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-[#5B4935] font-semibold">
                รางวัลร่วมกัน: +{coopGoal.rewardCoins} เหรียญ · +{coopGoal.rewardGems} 💎
              </span>
              <div className="flex items-center gap-2">
                {coopGoal.currentActions < coopGoal.targetActions ? (
                  <button
                    type="button"
                    onClick={() => {
                      const out = contributeCityCoopGoal(
                        cityState,
                        farmState.ownerName || 'นักเรียน',
                        farmState.coins
                      );
                      setCoopGoal(out.goal);
                      onRunAction(out.result, 'gift');
                    }}
                    className="game-btn-sky min-h-[32px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    ร่วมสมทบ 30 เหรียญ (+8 แต้มบุญ)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const out = claimCityCoopReward(cityState);
                      setCoopGoal(out.goal);
                      onRunAction(out.result, 'coin');
                    }}
                    className="game-btn-amber min-h-[32px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    รับรางวัลทั้งโรงเรียน!
                  </button>
                )}
              </div>
            </div>
          </div>

          {communitySubTab === 'leaderboard' && (
            <div className="space-y-2.5">
              {leaderboard.slice(0, 12).map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`p-3 rounded-xl flex flex-wrap items-center justify-between gap-2 ${
                    entry.isCurrentUser ? 'border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-white shadow-xs' : 'game-card'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-[#3B2608] border border-amber-500'
                          : idx === 1
                            ? 'bg-slate-200 text-slate-800 border border-slate-300'
                            : idx === 2
                              ? 'bg-orange-400 text-white border border-orange-500'
                              : 'game-slot text-[#5B4935]'
                      }`}
                    >
                      {idx === 0 ? <Crown className="w-3.5 h-3.5" /> : `#${idx + 1}`}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#2C2218] truncate">
                        {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                      </p>
                      <p className="text-[11px] text-[#6E5C46] truncate">
                        {entry.careerNameTh} · {entry.rankTitleTh} · เครดิต {entry.creditScore}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-xs font-black text-amber-700">{entry.netWorth.toLocaleString()} เหรียญ</span>
                    <button
                      type="button"
                      onClick={() => {
                        const showcase = inspectClassmateCityHome({
                          schoolId: cityState.schoolId,
                          targetId: entry.id,
                          currentState: cityState,
                          currentUserCoins: farmState.coins,
                          currentUserNameTh: farmState.ownerName || 'ฉัน',
                          students,
                        });
                        if (showcase) {
                          handleRequestOpenHomeShowcase(showcase);
                        }
                      }}
                      className="game-btn-cream min-h-[30px] px-2.5 rounded-lg text-sky-700 text-xs font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Eye className="w-3 h-3" />
                      <span>เยี่ยมชมบ้าน</span>
                    </button>
                    {!entry.isCurrentUser && (
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(sendCoinGiftToClassmate(cityState, entry.nameTh, 50, farmState.coins), 'gift')
                        }
                        className="game-btn-emerald min-h-[30px] px-2.5 rounded-lg text-xs font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Gift className="w-3 h-3" />
                        <span>ส่ง 50 เหรียญ</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {communitySubTab === 'feed' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#5B4935]">
                <Radio className="w-4 h-4 text-emerald-600" />
                <span>ฟีดเหตุการณ์สดของเพื่อนร่วมโรงเรียนและชาวเมือง</span>
              </div>
              <div className="space-y-2">
                {socialFeed.map((item) => (
                  <div
                    key={item.id}
                    className="game-card p-3 rounded-xl flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2C2218]">
                        {item.authorNameTh} <span className="font-normal text-[#6E5C46]">· {item.careerNameTh}</span>
                      </p>
                      <p className="text-xs text-[#5B4935] mt-0.5">{item.textTh}</p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#8B775E] tabular-nums shrink-0">วัน {item.day}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {communitySubTab === 'p2p' && (
            <div className="space-y-4">
              <div className="game-card p-3.5 rounded-xl flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={48}
                  value={p2pTitleDraft}
                  onChange={(e) => setP2pTitleDraft(e.target.value)}
                  placeholder="ลงประกาศขายสินค้า/บริการให้เพื่อนในโรงเรียน (เช่น ช่อดอกอัญชันพรีเมียม)"
                  className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-xl border-2 border-[#DEC99E] bg-white text-[#2C2218] placeholder:text-[#9A8972] text-xs"
                />
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={p2pPriceDraft}
                  onChange={(e) => setP2pPriceDraft(e.target.value)}
                  className="w-24 min-h-[38px] px-3 rounded-xl border-2 border-[#DEC99E] bg-white text-[#2C2218] text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = postCityP2PListing({
                      schoolId: cityState.schoolId,
                      sellerUserId: cityState.userId,
                      sellerNameTh: farmState.ownerName || 'นักเรียน',
                      itemTitleTh: p2pTitleDraft,
                      categoryTh: activeCareer.nameTh,
                      priceCoins: Number(p2pPriceDraft),
                    });
                    if (!res.ok) {
                      emitAppToast({
                        title: 'ลงขายไม่สำเร็จ',
                        message: res.errorTh || 'กรุณาตรวจสอบข้อมูล',
                        tone: 'warning',
                      });
                      return;
                    }
                    setP2pListings(res.listings);
                    setP2pTitleDraft('');
                    farmAudio.playSfx('build');
                    emitAppToast({
                      title: 'ตลาด P2P ชุมชน',
                      message: 'ลงประกาศขายสินค้าบนบอร์ดโรงเรียนเรียบร้อย!',
                      tone: 'success',
                    });
                  }}
                  className="game-btn-sky min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  ลงประกาศขาย
                </button>
              </div>

              {p2pListings.length === 0 ? (
                <div className="game-slot p-6 text-center rounded-xl border-dashed text-xs text-[#6E5C46]">
                  ยังไม่มีประกาศขายของเพื่อนในตลาด P2P ลองลงขายชิ้นแรกดูสิ!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {p2pListings.map((item) => {
                    const isMine = item.sellerUserId === cityState.userId;
                    return (
                      <div
                        key={item.id}
                        className="game-card p-3.5 rounded-xl flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2C2218] truncate">{item.itemTitleTh}</p>
                          <p className="text-[11px] text-[#6E5C46] truncate">
                            ผู้ขาย: {item.sellerNameTh} · {item.categoryTh}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isMine}
                          onClick={() => {
                            const bought = buyCityP2PListing(cityState, item.id, farmState.coins);
                            setP2pListings(bought.listings);
                            onRunAction(bought.result, 'coin');
                          }}
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                            isMine
                              ? 'game-btn-cream opacity-65 cursor-default'
                              : 'game-btn-emerald'
                          }`}
                        >
                          {isMine ? `ของคุณ (${item.priceCoins})` : `ซื้อ ${item.priceCoins} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {communitySubTab === 'achievements' && (() => {
            const metrics = getTownMetrics(cityState);
            return (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-black text-[#2C2218]">เป้าหมายขยายเมือง 3D (City Population Milestones)</span>
                    <span className="font-mono font-black text-emerald-700 tabular-nums">
                      ประชากรปัจจุบัน {metrics.population} คน
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {CITY_POPULATION_MILESTONES.map((ms) => {
                      const claimed = (cityState.claimedCityMilestones || []).includes(ms.id);
                      const ready = metrics.population >= ms.targetPopulation && !claimed;
                      return (
                        <div
                          key={ms.id}
                          className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${
                            claimed ? 'border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-white shadow-xs' : 'game-card'
                          }`}
                        >
                          <div className="min-w-0 space-y-1">
                            <p className="text-xs font-black text-[#2C2218] truncate">{ms.titleTh}</p>
                            <p className="text-[11px] text-[#6E5C46]">{ms.descTh}</p>
                            <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                              +{ms.rewardCoins} เหรียญ · +{ms.rewardGems} 💎 · Credit +{ms.rewardCredit}
                            </p>
                          </div>
                          {claimed ? (
                            <span className="text-xs font-bold text-emerald-700 shrink-0">รับแล้ว</span>
                          ) : ready ? (
                            <button
                              type="button"
                              onClick={() => onRunAction(claimCityPopulationMilestone(cityState, ms.id), 'coin')}
                              className="game-btn-amber min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                            >
                              เคลมรางวัล
                            </button>
                          ) : (
                            <span className="text-[11px] font-mono font-semibold text-[#8B775E] shrink-0 tabular-nums">
                              {metrics.population}/{ms.targetPopulation}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CITY_ACHIEVEMENTS.map((ach) => {
                    const progress = Math.min(ach.target, getCityAchievementProgress(cityState, ach.id));
                    const claimed = (cityState.claimedAchievements || []).includes(ach.id);
                    const ready = progress >= ach.target && !claimed;
                    return (
                      <div
                        key={ach.id}
                        className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${
                          claimed ? 'border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-white shadow-xs' : 'game-card'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <Trophy className={`w-4 h-4 shrink-0 ${claimed || ready ? 'text-amber-500' : 'text-[#9A8972]'}`} />
                            <p className="text-xs font-black text-[#2C2218] truncate">{ach.titleTh}</p>
                          </div>
                          <p className="text-[11px] text-[#6E5C46]">{ach.descTh}</p>
                          <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                            ความคืบหน้า {progress}/{ach.target} · รางวัล +{ach.rewardCoins} เหรียญ · +{ach.rewardGems} 💎
                          </p>
                        </div>
                        {claimed ? (
                          <span className="text-xs font-bold text-emerald-700 shrink-0">รับแล้ว</span>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={() => onRunAction(claimCityAchievement(cityState, ach.id), 'coin')}
                            className="game-btn-amber min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                          >
                            เคลมรางวัล
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-[#8B775E] shrink-0">กำลังสะสม</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </section>
      )}

      {/* 6. CENTRAL BANK */}
      {district === 'bank' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 game-panel rounded-2xl p-4 space-y-4">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">บัญชีออมทรัพย์ & แลกเพชร</h3>
              <p className="text-xs text-[#6E5C46] tabular-nums">
                ยอดเงินฝาก: {cityState.bankSavings.toLocaleString()} เหรียญ · ดอกเบี้ย{' '}
                {cityState.careerId === 'banker_finance' ? '3.5%' : '2%'}/วัน
              </p>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-[#5B4935]">จำนวนเงินฝาก-ถอน</label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="number"
                  min={1}
                  value={bankAmountDraft}
                  onChange={(e) => setBankAmountDraft(e.target.value)}
                  className="w-28 min-h-[38px] px-3 rounded-xl border-2 border-[#DEC99E] bg-white text-[#2C2218] text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => onRunAction(bankDeposit(cityState, Number(bankAmountDraft), farmState.coins), 'coin')}
                  className="game-btn-emerald min-h-[38px] px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  ฝากเงิน
                </button>
                <button
                  type="button"
                  onClick={() => onRunAction(bankWithdraw(cityState, Number(bankAmountDraft)), 'coin')}
                  className="game-btn-cream min-h-[38px] px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  ถอนเงิน
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2D4B7] flex items-center justify-between gap-2">
              <div className="text-xs">
                <p className="font-bold text-[#2C2218]">แลกเปลี่ยนเงินเป็นเพชร</p>
                <p className="text-[#6E5C46] tabular-nums">350 เหรียญ → 1 เพชร (มี {playerGems} เพชร)</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(exchangeBankCoinsToGems(cityState, farmState.coins), 'coin')}
                className="game-btn-sky min-h-[36px] px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                แลก 1 เพชร
              </button>
            </div>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setUnderworldTab('court')}
                className="game-btn-emerald h-8 px-3 rounded-xl text-xs font-black cursor-pointer"
              >
                ศาลจำลอง &amp; เครดิตบูโร
              </button>
              <button
                type="button"
                onClick={() => setUnderworldTab('blackmarket')}
                className="game-btn-amber h-8 px-3 rounded-xl text-xs font-black cursor-pointer"
              >
                โรงรับจำนำ &amp; ตลาดมืด
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 game-panel rounded-2xl p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#2C2218]">สินเชื่อและกู้ยืมเงิน</h3>
                <p className="text-xs text-[#6E5C46]">ชำระคืนตรงเวลาเพื่อเพิ่มคะแนนเครดิต (ค้าง 3 วันถูกออกหมายจับ)</p>
              </div>
              <span className="text-xs font-bold text-teal-700 tabular-nums">
                Credit Score: {cityState.creditScore}/850
              </span>
            </div>

            {cityState.loans.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold text-amber-800">สัญญาเงินกู้ที่ค้างชำระ</p>
                {cityState.loans.map((loan) => (
                  <div
                    key={loan.id}
                    className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border-2 border-amber-300 flex flex-wrap items-center justify-between gap-2 shadow-xs"
                  >
                    <div className="text-xs">
                      <p className="font-black text-[#2C2218]">{loan.titleTh}</p>
                      <p className="text-amber-800 tabular-nums">
                        ค้างชำระ {loan.remainingDue.toLocaleString()} เหรียญ ·{' '}
                        {loan.overdueDays > 0 ? `เกินกำหนด ${loan.overdueDays} วัน` : `เหลือเวลา ${loan.daysLeft} วัน`}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(
                            repayBankLoan(cityState, loan.id, Math.ceil(loan.remainingDue / 2), farmState.coins),
                            'coin'
                          )
                        }
                        className="game-btn-cream min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        จ่ายครึ่งหนึ่ง
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(restructureBankLoans(cityState, farmState.coins), 'coin')
                        }
                        disabled={farmState.coins < 45}
                        className="game-btn-sky min-h-[34px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ปรับโครงสร้าง (+3 วัน · -45)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(repayBankLoan(cityState, loan.id, loan.remainingDue, farmState.coins), 'coin')
                        }
                        className="game-btn-emerald min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        ปิดยอดทั้งหมด
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CITY_LOAN_TIERS.map((tier) => (
                <div
                  key={tier.id}
                  className="game-card p-3 rounded-xl flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-black text-[#2C2218]">{tier.titleTh}</p>
                    <p className="text-sm font-black text-teal-700 tabular-nums">
                      +{tier.principal.toLocaleString()} เหรียญ
                    </p>
                    <p className="text-[11px] text-[#6E5C46] tabular-nums">
                      ดอกเบี้ย {Math.max(2, tier.interestRatePct - academicLoanDiscountPct)}%
                      {academicLoanDiscountPct > 0 ? ` (ลดผลการเรียน -${academicLoanDiscountPct}%)` : ''} · {tier.termDays} วัน · เครดิต ≥ {tier.minCreditScore}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRunAction(takeBankLoan(cityState, tier.id, academicLoanDiscountPct), 'coin')}
                    className="game-btn-sky w-full min-h-[34px] rounded-lg text-xs font-black cursor-pointer"
                  >
                    ขอกู้เงิน
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7. COMMUNITY HOSPITAL */}
      {district === 'hospital' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="game-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#2C2218]">ห้องตรวจอาการ & รักษาพยาบาล</h3>
              <span className="text-xs font-bold text-rose-600 tabular-nums">HP: {cityState.health}/100</span>
            </div>
            <div className="game-card p-3.5 rounded-xl space-y-1 text-xs">
              <p className="font-bold text-[#2C2218]">สถานะปัจจุบัน: {illnessInfo.nameTh}</p>
              <p className="text-[#5B4935]">{illnessInfo.descTh}</p>
              <p className="text-[#6E5C46] tabular-nums">
                พลังงาน {cityState.energy}/{maxEnergy} · ความเครียด {cityState.stress}% ·{' '}
                {cityState.hasHealthInsurance ? 'มีประกันสุขภาพแล้ว (ลด 50%)' : 'ยังไม่มีประกันสุขภาพ'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onRunAction(visitHospitalAction(cityState, 'check_in_wellness', farmState.coins), 'tap')}
                className="game-btn-emerald min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เช็กอินตรวจสุขภาพประจำวัน (ฟรี)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(visitHospitalAction(cityState, 'treat_illness', farmState.coins), 'tap')}
                className="game-btn-rose min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ตรวจและรักษาอาการเจ็บป่วย
              </button>
              <button
                type="button"
                onClick={() => onRunAction(visitHospitalAction(cityState, 'rest_ward', farmState.coins), 'tap')}
                className="game-btn-cream min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                นอนห้องพักฟื้น (+HP +พลังงาน)
              </button>
            </div>
          </div>

          <div className="game-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">ประกันสุขภาพ & อาสาการแพทย์</h3>
            <div className="game-card p-3.5 rounded-xl space-y-2 text-xs">
              <p className="font-bold text-[#2C2218]">แผนประกันสุขภาพชุมชน (300 เหรียญถาวร)</p>
              <p className="text-[#6E5C46]">ลดค่ารักษาโรคและค่าห้องพักฟื้นทุกครั้งลง 50% ทันที</p>
              <button
                type="button"
                disabled={cityState.hasHealthInsurance}
                onClick={() => onRunAction(visitHospitalAction(cityState, 'buy_insurance', farmState.coins), 'build')}
                className="game-btn-sky min-h-[34px] px-3.5 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
              >
                {cityState.hasHealthInsurance ? 'สมัครประกันสุขภาพแล้ว' : 'ซื้อประกันสุขภาพ (300 เหรียญ)'}
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2 text-xs">
              <p className="font-bold text-[#2C2218]">เข้าเวรแพทย์ / จิตอาสาโรงพยาบาล</p>
              <p className="text-[#6E5C46]">
                ช่วยดูแลผู้ป่วยในโรงพยาบาล (แพทย์รับ 270 เหรียญ · อาชีพอื่นรับ 120 เหรียญ + แต้มดี +5)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRunAction(visitHospitalAction(cityState, 'doctor_shift', farmState.coins), 'coin')}
                  className="game-btn-emerald min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  เข้าเวรโรงพยาบาล (-{getWorkEnergyCost(cityState, 24)} พลังงาน)
                </button>
                <button
                  type="button"
                  onClick={() => setShowJobMiniGame(true)}
                  className="game-btn-amber min-h-[34px] px-3.5 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  มินิเกมคัดกรองผู้ป่วย (โบนัส ×1.8)
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 8. COMMUNITY SAFETY & CIVIC PATROL */}
      {district === 'police' && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="game-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">ศูนย์ดูแลความปลอดภัย & สายตรวจอาสา</h3>
            <div className="game-card p-3.5 rounded-xl space-y-1 text-xs tabular-nums">
              <p className="font-bold text-[#2C2218]">
                แต้มจิตอาสา: {cityState.karmaPoints} แต้ม · ความประพฤติ: {cityState.wantedLevel === 0 ? 'ขาวสะอาด' : `แก้ไข ${cityState.wantedLevel} ★`}
              </p>
              <p className="text-[#5B4935]">
                สถานะชุมชน:{' '}
                {cityState.jailDaysRemaining > 0 ? `พักกิจกรรม ${cityState.jailDaysRemaining} วัน` : 'สงบเรียบร้อย'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onRunAction(performPoliceAction(cityState, 'patrol_shift', farmState.coins), 'coin')}
                className="game-btn-sky min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ออกสายตรวจอาสา ({cityState.careerId === 'police_officer' ? '+280' : '+135'} เหรียญ)
              </button>
              <button
                type="button"
                onClick={() => setShowJobMiniGame(true)}
                className="game-btn-amber min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                มินิเกมสายตรวจ (โบนัส ×1.8)
              </button>
              {(cityState.wantedLevel > 0 || cityState.jailDaysRemaining > 0) && (
                <button
                  type="button"
                  onClick={() => onRunAction(performPoliceAction(cityState, 'pay_bail_or_fine', farmState.coins), 'tap')}
                  className="game-btn-rose min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  เคลียร์สถานะ / จ่ายค่าประกันตัว
                </button>
              )}
              {cityState.jailDaysRemaining > 0 && (
                <button
                  type="button"
                  disabled={cityState.energy < 24}
                  onClick={() => onRunAction(servePrisonLabor(cityState), 'coin')}
                  className="game-btn-amber min-h-[38px] px-4 rounded-xl disabled:opacity-45 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>ทำงานในเรือนจำ (-1 วันโทษ · +35🪙)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setUnderworldTab('security')}
                className="game-btn-rose min-h-[38px] px-4 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>เรดาร์ Scammer & โจร 8 รูปแบบ</span>
              </button>
              <button
                type="button"
                onClick={() => setUnderworldTab('underground')}
                className="game-btn-cream min-h-[38px] px-3.5 rounded-xl text-rose-700 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Dices className="w-3.5 h-3.5" />
                <span>ซอยมืดบ่อนลับ / สายลับ</span>
              </button>
              <button
                type="button"
                onClick={() => setUnderworldTab('court')}
                className="game-btn-emerald min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>ศาลจำลอง / ฟ้อง Scam / ล้างประวัติ</span>
              </button>
              {onOpenGovernanceModal && (
                <>
                  <button
                    type="button"
                    onClick={() => onOpenGovernanceModal('court')}
                    className="game-btn-amber min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>ว่าจ้างทนาย 3 ยก / คดี P2P</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGovernanceModal('spy_coop')}
                    className="game-btn-sky min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>สายสืบเพื่อน &amp; ปราบอาชญากรร่วม</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-[#EEF7FF] via-[#F7FBFF] to-[#ECFDF5] border-2 border-sky-300 p-4 space-y-3 shadow-xs">
            <div>
              <h3 className="text-sm font-black text-sky-800">กิจกรรมอาสาดูแลชุมชนโรงเรียน</h3>
              <p className="text-xs text-[#5B4935]">
                ร่วมดูแลความเรียบร้อยในชุมชน รับแต้มจิตอาสา ค่าตอบแทน และช่วยสร้างเมืองให้น่าอยู่
              </p>
            </div>
            <div className="space-y-2 text-xs text-[#5B4935]">
              <div className="game-card p-3 rounded-xl">
                <p className="font-black text-[#2C2218]">1. เดินตรวจความสงบเรียบร้อย</p>
                <p className="text-[11px] text-[#6E5C46] mt-0.5">ช่วยลดเหตุวุ่นวาย รับเหรียญรางวัลและแต้มบุญเพิ่มทันที</p>
              </div>
              <div className="game-card p-3 rounded-xl">
                <p className="font-black text-[#2C2218]">2. มินิเกมสายตรวจความปลอดภัย</p>
                <p className="text-[11px] text-[#6E5C46] mt-0.5">ตอบคำถามด้านกฎหมายและวินัยจราจรให้ถูกต้องเพื่อรับโบนัส ×1.8</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. COMMUNITY TEMPLE */}
      {district === 'temple' && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">วัดประจำชุมชน · บำบัดจิตใจและสร้างกุศล</h3>
              <p className="text-xs text-[#6E5C46]">เพิ่มแต้มบุญ ลดความเครียด และช่วยฟื้นฟูประวัติทางสังคม</p>
            </div>
            <span className="text-xs font-bold text-amber-700 tabular-nums">
              แต้มบุญสะสม: {cityState.karmaPoints} · ความสุข {cityState.happiness}%
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">ทำบุญถวายสังฆทาน (100 เหรียญ)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">เพิ่มแต้มบุญ +16 ความสุข +18 ลดความเครียด และช่วยเครดิตสกอร์</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'donate_merit', farmState.coins), 'gift')}
                className="game-btn-amber w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                ทำบุญ 100 เหรียญ
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">นั่งสมาธิสงบใจ (ฟรี)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">ฟื้นพลังงาน +18 ความสุข +14 และลดความเครียดสะสม -28</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'meditate_free', farmState.coins), 'tap')}
                className="game-btn-emerald w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                นั่งสมาธิฟรี
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">จิตอาสาลานวัด (15 พลังงาน)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">ช่วยบำเพ็ญประโยชน์ ลดดาวหมายจับและล้างประวัติคดีความ</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'volunteer_service', farmState.coins), 'gift')}
                className="game-btn-sky w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                ทำงานจิตอาสา
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 10. CITY LIBRARY */}
      {district === 'library' && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">ห้องสมุดกลาง · พัฒนาทักษะและวิจัยชุมชน</h3>
              <p className="text-xs text-[#6E5C46]">
                อ่านหนังสือเพิ่ม Career XP ฟรี ช่วยงานวิจัยรับเหรียญ หรือเป็นติวเตอร์อาสาช่วยเพื่อน
              </p>
            </div>
            <span className="text-xs font-bold text-sky-700 tabular-nums">
              Career Lv.{cityState.careerLevel} · {cityState.careerXp} XP
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">อ่านหนังสือทบทวนความรู้ (ฟรี)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">
                  เพิ่ม +20 Career XP, +15 Account XP, ความสุข +8 และลดความเครียด -12
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'read_focus', farmState.coins), 'tap')}
                className="game-btn-sky w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                อ่านหนังสือฟรี
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">ช่วยงานวิจัยบรรณารักษ์</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 16)} พลังงาน · รับ{' '}
                  {cityState.careerId === 'software_dev' || cityState.careerId === 'civic_creator' ? '+160' : '+110'}{' '}
                  เหรียญ และ +30 Career XP
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'research_task', farmState.coins), 'coin')}
                className="game-btn-violet w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                ช่วยงานวิจัย (+เหรียญ)
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">เป็นติวเตอร์อาสาห้องสมุด</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 20)} พลังงาน · รับ +130 เหรียญ และแต้มบุญ +10
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'tutor_shift', farmState.coins), 'coin')}
                className="game-btn-emerald w-full min-h-[36px] rounded-lg text-xs font-black cursor-pointer"
              >
                สอนเสริมอาสา (+130 เหรียญ)
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 10B. CITY SCHOOL & LEARNING CAMPUS */}
      {district === 'school' && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">
                โรงเรียน & อาคารเรียนชุมชน · เติมความรู้และปลดล็อกสายอาชีพ
              </h3>
              <p className="text-xs text-[#6E5C46]">
                เข้าเรียนรับเบี้ยเลี้ยงประจำวัน ติวข้อสอบกลาง หรือทำกิจกรรมชมรมกับเพื่อนร่วมชั้น
              </p>
            </div>
            <span className="text-xs font-bold text-blue-700 tabular-nums">
              Career Lv.{cityState.careerLevel} ·{' '}
              {(cityState.attendedSchoolDay || 0) === cityState.day
                ? 'เข้าเรียนวันนี้แล้ว'
                : 'ยังไม่เช็คชื่อวันนี้'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">
                  {(cityState.attendedSchoolDay || 0) === cityState.day
                    ? 'ทบทวนบทเรียนหลังเลิกคาบ (ฟรี)'
                    : 'เช็คชื่อเข้าเรียนประจำวัน'}
                </p>
                <p className="text-[11px] text-[#6E5C46] mt-1">
                  {(cityState.attendedSchoolDay || 0) === cityState.day
                    ? 'ทบทวนความรู้ซ้ำฟรี +18 Career XP, +16 Account XP และความสุข +4'
                    : 'เข้าเรียนครั้งแรกของวันรับเบี้ยเลี้ยง +80 เหรียญ, +35 Career XP และแต้มบุญ +4'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRunAction(
                    attendSchoolClassAction(cityState, 'attend_class', farmState.coins, cityCareerAlignmentOpts),
                    'coin'
                  )
                }
                className="game-btn-sky w-full min-h-[38px] rounded-lg text-xs font-black cursor-pointer"
              >
                {(cityState.attendedSchoolDay || 0) === cityState.day
                  ? 'ทบทวนบทเรียน (+18 XP)'
                  : 'เข้าเรียนประจำวัน (+80 🪙)'}
              </button>
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">ติวเข้มเตรียมสอบกลาง</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 16)} พลังงาน · รับ +65 Career XP, +40 Account XP
                  และลดความเครียด -4
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRunAction(
                    attendSchoolClassAction(cityState, 'exam_prep', farmState.coins, cityCareerAlignmentOpts),
                    'tap'
                  )
                }
                className="game-btn-violet w-full min-h-[38px] rounded-lg text-xs font-black cursor-pointer"
              >
                ติวเข้มเตรียมสอบ (-{getWorkEnergyCost(cityState, 16)} ⚡)
              </button>
              {onOpenLearningPassport && (
                <button
                  type="button"
                  onClick={onOpenLearningPassport}
                  className="game-btn-cream w-full min-h-[38px] rounded-lg text-xs font-black cursor-pointer"
                >
                  ฝึกแนว O-NET ใน LifeTown · ไม่ใช้พลังงาน
                </button>
              )}
            </div>

            <div className="game-card p-3.5 rounded-xl space-y-2.5 flex flex-col justify-between">
              <div>
                <p className="text-xs font-black text-[#2C2218]">ชมรม & จิตอาสาโรงเรียน</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 14)} พลังงาน · รับ{' '}
                  {cityState.careerId === 'teacher_mentor' ? '+145' : '+95'} เหรียญ · แต้มบุญ +8 ·
                  ความสุข +10%
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRunAction(
                    attendSchoolClassAction(cityState, 'club_activity', farmState.coins, cityCareerAlignmentOpts),
                    'coin'
                  )
                }
                className="game-btn-emerald w-full min-h-[38px] rounded-lg text-xs font-black cursor-pointer"
              >
                ทำกิจกรรมชมรม (+{cityState.careerId === 'teacher_mentor' ? 145 : 95} 🪙)
              </button>
            </div>
          </div>

          {(onOpenCentralExamHub || onOpenCareerQuest || onOpenSchoolLandPlot) && (
            <div className="game-slot rounded-xl p-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#5B4935]">
                เชื่อมระบบการเรียนของโรงเรียนจริง:
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenCentralExamHub && (
                  <button
                    type="button"
                    onClick={onOpenCentralExamHub}
                    className="game-btn-amber h-9 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    คลังข้อสอบกลาง
                  </button>
                )}
                {onOpenCareerQuest && (
                  <button
                    type="button"
                    onClick={onOpenCareerQuest}
                    className="game-btn-sky h-9 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    ภารกิจสายอาชีพ AI
                  </button>
                )}
                {onOpenSchoolLandPlot && (
                  <button
                    type="button"
                    onClick={onOpenSchoolLandPlot}
                    className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    ลานโรงเรียน Voxel 3D
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* 11. JOB BOARD & CITY HALL */}
      {(district === 'job_board' || district === 'city_hall') && (
        <section className="game-panel rounded-2xl p-4 space-y-4">
          {careerAlignment && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#F3E8FF] via-[#EEF7FF] to-[#ECFDF5] border-2 border-violet-300 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-violet-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Career Quest AI Synergy · เป้าหมาย &ldquo;{careerAlignment.career.titleTh}&rdquo;</span>
                  {isCurrentJobAlignedWithQuest && (
                    <span className="px-2 py-0.5 rounded bg-emerald-100 border border-emerald-300 text-emerald-800">
                      กำลังทำงานตรงสาย (+20% รายได้)
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#2C2218]">
                  อาชีพในเมืองที่แนะนำ:{' '}
                  <span className="font-bold text-amber-700">
                    {careerAlignment.cityCareerIds.map((id) => CAREER_DEF_MAP[id]?.nameTh).join(' / ')}
                  </span>{' '}
                  · รับโบนัสเงินเดือน +{careerAlignment.citySalaryBonusPct}% และส่ง XP กลับ Career Quest
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {!isCurrentJobAlignedWithQuest ? (
                  <button
                    type="button"
                    onClick={() =>
                      onRunAction(applyForCityJob(cityState, careerAlignment.cityCareerIds[0]), 'build')
                    }
                    className="game-btn-violet min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    สมัครอาชีพตรงสายทันที
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onRunAction(
                        claimAiCareerDailyBonus(
                          cityState,
                          careerAlignment.career.titleTh,
                          careerAlignment.cityCareerIds
                        ),
                        'gift'
                      )
                    }
                    className="game-btn-amber min-h-[34px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    รับโบนัสตรงสายรายวัน (+120🪙 · +1💎)
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#EEF7FF] to-white border-2 border-sky-300 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-sky-700">
                ตำแหน่งงานปัจจุบันของคุณ · {activeCareer.workplaceNameTh} (ทำงานสร้างรายได้ตรง ไม่ต้องทำฟาร์ม)
              </p>
              <h3 className="text-sm font-black text-[#2C2218]">
                {activeCareer.nameTh} · Lv.{cityState.careerLevel} ({cityState.careerXp} XP)
              </h3>
              <p className="text-xs text-[#6E5C46] tabular-nums">
                เงินเดือน {activeCareer.baseSalary} เหรียญ/กะ · ใช้{' '}
                {getWorkEnergyCost(cityState, activeCareer.energyCost)} พลังงาน · ค่าครองชีพ -{dailyLivingBill}/วัน
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowJobMiniGame(true)}
                className="game-btn-amber min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                เล่นมินิเกมเข้ากะ (โบนัส ×1.8)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(workCareerShift(cityState, farmState.coins, cityCareerAlignmentOpts), 'coin')}
                className="game-btn-emerald min-h-[38px] px-4 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ทำงานเข้ากะ (+เหรียญ{isCurrentJobAlignedWithQuest ? ' +20%' : ''})
              </button>
              <button
                type="button"
                onClick={() =>
                  onSelectDistrict(
                    activeCareer.specialtyDistrict === 'overview'
                      ? 'community'
                      : activeCareer.specialtyDistrict
                  )
                }
                className="game-btn-cream min-h-[38px] px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
              >
                ไปสถานที่ทำงาน
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-black text-[#2C2218]">กระดานรับสมัครงานเมืองจำลอง (Job Board)</h4>
              <p className="text-xs text-[#6E5C46]">
                สมัครตำแหน่งต่างๆ เช่น ตำรวจ แพทย์ นายธนาคาร วิศวกร เพื่อรับโบนัสแรกเข้าและทำงานสร้างรายได้
              </p>
            </div>
            <div className="game-tab-tray flex items-center gap-1 p-1 rounded-xl overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: 'ทั้งหมด' },
                  { id: 'public_service', label: 'บริการสาธารณะ' },
                  { id: 'business_tech', label: 'ธุรกิจ & เทค' },
                  { id: 'craft_food', label: 'เกษตร & คาเฟ่' },
                ] as const
              ).map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setJobSectorFilter(sec.id)}
                  className={`min-h-[32px] px-3 rounded-lg text-xs font-black cursor-pointer whitespace-nowrap shrink-0 transition ${
                    jobSectorFilter === sec.id
                      ? 'game-btn-sky'
                      : 'text-[#5B4935] hover:bg-white/60'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {mergedCareers.filter(
              (c) => jobSectorFilter === 'all' || c.jobSector === jobSectorFilter
            ).map((career) => {
              const selected = cityState.careerId === career.id;
              const isAiMatch = Boolean(careerAlignment?.cityCareerIds.includes(career.id));
              const alreadyApplied = cityState.appliedCareers.includes(career.id);
              const blockedByJail = cityState.jailDaysRemaining > 0;
              const blockedByWanted = Boolean(career.requiresCleanRecord && cityState.wantedLevel > 0);
              const blockedByCredit = Boolean(
                career.minCreditScore && cityState.creditScore < career.minCreditScore
              );
              const isBlocked = blockedByJail || blockedByWanted || blockedByCredit;
              const blockText = blockedByJail
                ? `ถูกคุมขังเหลือ ${cityState.jailDaysRemaining} วัน`
                : blockedByWanted
                  ? 'ต้องไม่มีหมายจับ (ชำระค่าปรับก่อน)'
                  : blockedByCredit
                    ? `ต้องการเครดิต ≥ ${career.minCreditScore} (ปัจจุบัน ${cityState.creditScore})`
                    : career.requirementTh;

              return (
                <div
                  key={career.id}
                  className={`p-3.5 rounded-xl flex flex-col justify-between gap-2.5 ${
                    selected
                      ? 'border-2 border-sky-400 bg-gradient-to-b from-[#EEF7FF] to-white shadow-xs'
                      : isAiMatch
                        ? 'border-2 border-violet-300 bg-gradient-to-b from-violet-50 to-white shadow-xs'
                        : 'game-card'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#2C2218] flex items-center gap-1.5 min-w-0">
                        <span className="truncate">{career.nameTh}</span>
                        {isAiMatch && (
                          <span className="px-1.5 py-0.5 rounded bg-violet-100 border border-violet-300 text-[10px] font-bold text-violet-800 shrink-0">
                            ตรงสาย AI +20%
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 tabular-nums shrink-0">
                        +{career.baseSalary}/กะ
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6E5C46] tabular-nums">
                      {career.workplaceNameTh} · ใช้ {getWorkEnergyCost(cityState, career.energyCost)} พลังงาน
                    </p>
                    <p className="text-xs text-[#5B4935] pt-0.5">{career.perkTh}</p>
                    <p className={`text-[11px] tabular-nums ${isBlocked ? 'text-rose-600 font-bold' : 'text-amber-700 font-semibold'}`}>
                      {blockText}
                      {!isBlocked && !alreadyApplied ? ` · โบนัสแรกเข้า +${career.signingBonusCoins}` : ''}
                    </p>
                  </div>
                  {selected ? (
                    <button
                      type="button"
                      onClick={() => onRunAction(workCareerShift(cityState, farmState.coins, cityCareerAlignmentOpts), 'coin')}
                      className="game-btn-emerald w-full min-h-[34px] rounded-lg text-xs font-black cursor-pointer"
                    >
                      กำลังทำตำแหน่งนี้ · กดทำงาน (+{career.baseSalary}{isAiMatch ? ' +20%' : ''})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={() => onRunAction(applyForCityJob(cityState, career.id), 'build')}
                      className={`w-full min-h-[34px] rounded-lg text-xs font-black cursor-pointer ${
                        isBlocked
                          ? 'game-btn-cream opacity-45 cursor-not-allowed'
                          : 'game-btn-sky'
                      }`}
                    >
                      {alreadyApplied
                        ? 'ย้ายมาประจำตำแหน่งนี้'
                        : `สมัครงาน (+${career.signingBonusCoins} เหรียญ)`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      <CityJobMiniGameModal
        isOpen={showJobMiniGame}
        careerId={cityState.careerId}
        onClose={() => setShowJobMiniGame(false)}
        onComplete={(correctCount, totalRounds) => {
          onRunAction(completeJobMiniGame(cityState, correctCount, totalRounds, cityCareerAlignmentOpts), 'coin');
        }}
      />

      {/* Home Showcase Visiting Modal (Translucent System UI + Scroll-Safe) */}
      {inspectedHome && (
        <SystemPopupShell
          zIndexClass="z-50"
          maxWidthClass="max-w-md"
          eyebrow={`หน้าต่างระบบ · เยี่ยมชมบ้านพัก (${inspectedHome.rankTitleTh})`}
          title={inspectedHome.nameTh}
          subtitle={`${inspectedHome.careerNameTh} · ความมั่งคั่งสุทธิ ${inspectedHome.netWorth.toLocaleString()} เหรียญ`}
          icon={<Home className="w-4 h-4 text-sky-300" />}
          onClose={() => setInspectedHome(null)}
          ariaLabel="เยี่ยมชมบ้านพักและทรัพย์สิน"
          bodyClassName="p-0"
        >
          <div className="relative h-24 sm:h-28 overflow-hidden border-b border-white/15">
            <img
              src={villaBannerImg}
              alt={inspectedHome.homeNameTh}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
          </div>
          <div className="p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="game-slot p-2.5 rounded-xl">
                <p className="text-[11px] text-slate-300">ที่อยู่อาศัย</p>
                <p className="font-bold text-white mt-0.5 truncate">{inspectedHome.homeNameTh}</p>
              </div>
              <div className="game-slot p-2.5 rounded-xl">
                <p className="text-[11px] text-slate-300">ยานพาหนะ</p>
                <p className="font-bold text-sky-300 mt-0.5 truncate">{inspectedHome.vehicleNameTh}</p>
              </div>
              <div className="game-slot p-2.5 rounded-xl">
                <p className="text-[11px] text-slate-300">สัตว์เลี้ยงคู่ใจ</p>
                <p className="font-bold text-amber-300 mt-0.5 truncate">
                  {inspectedHome.petNameTh || 'ยังไม่ได้เลี้ยง'}
                </p>
              </div>
              <div className="game-slot p-2.5 rounded-xl">
                <p className="text-[11px] text-slate-300">อสังหาฯ ปล่อยเช่า</p>
                <p className="font-bold text-emerald-300 mt-0.5 tabular-nums">
                  {inspectedHome.realEstateCount} แห่ง
                </p>
              </div>
            </div>

            <div className="game-slot p-3 rounded-xl text-xs">
              <p className="text-[11px] text-slate-300 mb-1">เฟอร์นิเจอร์ภายในบ้าน</p>
              <p className="text-white">
                {inspectedHome.furnitureNamesTh.length > 0
                  ? inspectedHome.furnitureNamesTh.join(' · ')
                  : 'ยังไม่มีเฟอร์นิเจอร์ตกแต่งเพิ่มเติม'}
              </p>
            </div>

            {inspectedHome.id !== cityState.userId && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onRunAction(sendCoinGiftToClassmate(cityState, inspectedHome.nameTh, 50, farmState.coins), 'gift');
                    setInspectedHome(null);
                  }}
                  className="game-btn-emerald flex-1 min-h-[36px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>ส่งของขวัญ 50 เหรียญ</span>
                </button>
                {!inspectedHome.isRealClassmate &&
                  inspectedHome.friendship >= 55 &&
                  cityState.roommateId !== inspectedHome.id && (
                    <button
                      type="button"
                      onClick={() => {
                        onRunAction(partnerWithCitizen(cityState, inspectedHome.id), 'gift');
                        setInspectedHome(null);
                      }}
                      className="game-btn-sky flex-1 min-h-[36px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Handshake className="w-3.5 h-3.5" />
                      <span>ชวนเป็นรูมเมท</span>
                    </button>
                  )}
              </div>
            )}
          </div>
        </SystemPopupShell>
      )}

      {pendingTraditionShowcase && (
        <ThaiHouseTraditionWarningModal
          traditionCase={pendingTraditionShowcase.traditionCase}
          targetNameTh={pendingTraditionShowcase.showcase.nameTh}
          targetHomeNameTh={pendingTraditionShowcase.showcase.homeNameTh}
          feeCoins={pendingTraditionShowcase.feeCoins}
          currentCoins={farmState.coins}
          currentBankSavings={cityState.bankSavings}
          currentLadylikeScore={cityState.ladylikeScore ?? 0}
          onCancel={() => setPendingTraditionShowcase(null)}
          onConfirmEnter={() => {
            const { showcase, traditionCase, feeCoins } = pendingTraditionShowcase;
            if (traditionCase === 'male_entering_female') {
              onRunAction(
                applyMaleEnterFemaleHouseEngagement(cityState, {
                  targetUserId: showcase.id,
                  targetNameTh: showcase.nameTh,
                  feeCoins,
                  currentCoins: farmState.coins,
                }),
                'coin'
              );
            } else {
              onRunAction(
                applyFemaleEnterMaleHousePenalty(cityState, {
                  targetUserId: showcase.id,
                  targetNameTh: showcase.nameTh,
                  penaltyPoints: 15,
                }),
                'weed'
              );
            }
            setPendingTraditionShowcase(null);
            setInspectedHome(showcase);
          }}
        />
      )}

      <CityUnderworldLotteryModal
        open={underworldTab !== null}
        initialTab={underworldTab || 'lottery'}
        cityState={cityState}
        coins={farmState.coins}
        onClose={() => setUnderworldTab(null)}
        onRunAction={onRunAction}
        onTriggerScam={() => {
          const next = triggerScammerEncounter(cityState, Math.random, 'ศูนย์เฝ้าระวังมิจฉาชีพ');
          onRunAction(
            {
              ok: true,
              state: next,
              coinDelta: 0,
              messageTh: 'ตรวจพบสาย/ข้อความมิจฉาชีพเข้าสู่เครื่อง!',
            },
            'weed'
          );
        }}
        onTriggerMultiStepScam={() => {
          const next = triggerMultiStepScam(cityState);
          onRunAction(
            {
              ok: true,
              state: next,
              coinDelta: 0,
              messageTh: 'มีแชทชวนลงทุนหลายขั้นตอนทักเข้ามา! (ระวังกับดัก 3 ขั้น)',
            },
            'weed'
          );
        }}
        onTriggerThief={() => {
          const next = triggerThiefEncounter(cityState, farmState.coins);
          onRunAction(
            {
              ok: true,
              state: next,
              coinDelta: 0,
              messageTh: 'พบความเคลื่อนไหวของคนร้ายในจุดเสี่ยง!',
            },
            'weed'
          );
        }}
        onAdvanceDay={() => {
          setUnderworldTab(null);
          emitAppToast({
            tone: 'info',
            title: 'กลับหน้าเมือง 3D เพื่อกด +1 วัน',
            message: 'คุณสามารถใช้ปุ่ม +1 วัน หรือทำงานในเรือนจำเพื่อลดโทษได้ทันที',
          });
        }}
      />

      <CityCrimeEncounterModal
        cityState={cityState}
        coins={farmState.coins}
        onResolve={onRunAction}
      />
    </div>
  );
};
