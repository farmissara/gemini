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
  Eye,
  Gift,
  Handshake,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  MessageCircle,
  Moon,
  PawPrint,
  Radio,
  Scale,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { AppLanguage, RewardItem, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { farmAudio } from '../../lib/farmAudioEngine';
import villaBannerImg from '../../assets/images/city_lifestyle_villa_1795925992692.jpg';
import { LANDMARK_BANNER_IMAGES } from './geminisland/districtVisualAssets';
import { CityJobMiniGameModal } from './CityJobMiniGameModal';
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
} from '../../lib/campusDataStore';
import {
  CAREER_QUEST_UPDATED_EVENT,
  getCareerGameAlignmentForUser,
} from '../../lib/careerGameBridge';
import {
  adoptCityPet,
  applyForCityJob,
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
  CITY_ACHIEVEMENTS,
  CITY_DISTRICTS_META,
  CITY_FURNITURE,
  CITY_LOAN_TIERS,
  CITY_MARKET_COMMODITIES,
  CITY_NIGHT_MARKET_ITEMS,
  CITY_PETS,
  CITY_REAL_ESTATE,
  CITY_SHOP_ITEMS,
  CITY_TIME_OF_DAY_META,
  claimAiCareerDailyBonus,
  claimCityAchievement,
  claimCityCoopReward,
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
  getMaxEnergyForState,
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
  restructureBankLoans,
  sellFarmItemToCityMarket,
  sendCoinGiftToClassmate,
  takeBankLoan,
  tradeMarketCommodity,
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
  onRunAction: (res: CityActionResult, sfx?: 'coin' | 'tap' | 'build' | 'gift') => void;
  onSwitchToFarm: () => void;
  onBuySeed?: (cropId: CropId) => void;
  rewardItems?: RewardItem[];
  onRedeemReward?: (itemId: string, costGems: number) => void;
  hideFarmSwitchBanner?: boolean;
  showHeader?: boolean;
  backButtonLabel?: string;
  initialCommunitySubTab?: 'leaderboard' | 'p2p' | 'achievements' | 'feed';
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
  const [inspectedHome, setInspectedHome] = useState<CityHomeShowcase | null>(null);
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

  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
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
        <div className="rounded-2xl bg-[#FFFDF5] border-2 border-[#E2D4B7] p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                farmAudio.playSfx('tap');
                onSelectDistrict('overview');
              }}
              className="min-h-[38px] px-3.5 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FAF3E1] text-xs font-bold text-[#2C2218] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{backButtonLabel}</span>
            </button>
            {activeDistrictMeta && (
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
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
            <span className="text-xs font-bold text-amber-700">
              โบนัสสายอาชีพ "{activeCareer.nameTh}" ทำงานในย่านนี้
            </span>
          )}
        </div>
      )}

      {/* Illustrated District Scene Banner */}
      {district !== 'lifestyle' && LANDMARK_BANNER_IMAGES[district] && (
        <div className="relative h-28 sm:h-36 rounded-2xl overflow-hidden border-2 border-[#E2D4B7] bg-[#FAF3E1] shadow-sm">
          <img
            src={LANDMARK_BANNER_IMAGES[district]}
            alt={activeDistrictMeta?.nameTh || district}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/88 via-[#2B2014]/30 to-transparent"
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
        <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-2.5">
          <p className="text-xs font-black text-[#5B4935]">ผู้คนที่อยู่ในสถานที่นี้ตอนนี้</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {citizensInCurrentDistrict.map((c) => (
              <div
                key={c.id}
                className="p-3 rounded-xl bg-white border border-[#E7DCC4] flex flex-col justify-between gap-2.5 shadow-xs"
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
                    <p className="text-xs text-[#2C2218] pt-0.5">"{c.dialogueTh}"</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onRunAction(interactWithCitizen(cityState, c.id, 'chat'), 'tap')}
                    className="flex-1 min-h-[32px] px-2 rounded-lg bg-[#FAF3E1] hover:bg-[#EFE6D2] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] text-xs font-bold text-[#2C2218] inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <MessageCircle className="w-3 h-3 text-sky-600" />
                    <span>ทักทาย</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(interactWithCitizen(cityState, c.id, 'hangout'), 'gift')}
                    className="flex-1 min-h-[32px] px-2 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-xs font-bold text-white cursor-pointer whitespace-nowrap"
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
                        farmAudio.playSfx('open');
                        setInspectedHome(showcase);
                      }
                    }}
                    className="min-h-[32px] px-2 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FAF3E1] text-sky-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3 h-3" />
                    <span>บ้าน</span>
                  </button>
                  {c.friendship >= 55 && cityState.roommateId !== c.id && (
                    <button
                      type="button"
                      onClick={() => onRunAction(partnerWithCitizen(cityState, c.id), 'gift')}
                      className="w-full min-h-[30px] px-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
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
            <div className="rounded-2xl bg-[#ECFDF5] border-2 border-emerald-300 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#2C2218]">สวนของคุณ: {farmState.farmName}</h3>
                <p className="text-xs text-[#5B4935]">
                  ปลูกผัก รดน้ำ เลี้ยงสัตว์ ประมง และเสิร์ฟคาเฟ่ได้ทันทีภายในเมืองจำลองชีวิต (LifeTown 3D)
                </p>
              </div>
              <button
                type="button"
                onClick={onSwitchToFarm}
                className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                เปิดแปลงปลูกผักของฉัน
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {cityState.citizens.map((citizen) => (
              <div
                key={citizen.id}
                className="rounded-2xl bg-white border-2 border-[#E2D4B7] p-4 flex flex-col justify-between gap-3 shadow-xs"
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
                    <p className="text-xs text-[#2C2218]">"{citizen.dialogueTh}"</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EFE6D2]">
                  <button
                    type="button"
                    disabled={citizen.helpedToday}
                    onClick={() => onRunAction(visitCityGardenAction(cityState, citizen.id, 'water_help'), 'coin')}
                    className="min-h-[36px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {citizen.helpedToday ? 'ช่วยดูแลวันนี้แล้ว' : 'ช่วยรดน้ำสวน (+เหรียญ)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(visitCityGardenAction(cityState, citizen.id, 'gift_snack'), 'gift')}
                    className="min-h-[36px] px-3.5 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#EFE6D2] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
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
          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D2] border border-[#DECFA9] overflow-x-auto no-scrollbar">
              {[
                { id: 'cafe' as const, label: 'เสบียง & คาเฟ่เมือง (เหรียญ)' },
                ...(onBuySeed ? [{ id: 'seeds' as const, label: 'เมล็ดพันธุ์สวน (เหรียญ)' }] : []),
                ...(onRedeemReward ? [{ id: 'rewards' as const, label: 'แลกของรางวัลครู (Gems)' }] : []),
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setShopSubTab(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition ${
                    shopSubTab === t.id
                      ? 'bg-orange-500 text-white border-b-2 border-b-orange-700 shadow-xs'
                      : 'text-[#5B4935] hover:text-[#2C2218]'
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
              <div className="lg:col-span-8 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                        className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] flex flex-col justify-between gap-2.5 shadow-xs"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[#2C2218]">{item.nameTh}</span>
                            <span className="text-xs font-bold text-amber-700 tabular-nums">{finalPrice} เหรียญ</span>
                          </div>
                          <p className="text-[11px] text-[#6E5C46]">{item.descTh}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onRunAction(buyShopItem(cityState, item.id, 1, farmState.coins), 'coin')}
                            className="flex-1 min-h-[34px] px-3 rounded-lg bg-orange-500 hover:bg-orange-400 border border-orange-600 border-b-2 border-b-orange-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            ซื้อ 1 ชิ้น
                          </button>
                          <button
                            type="button"
                            onClick={() => onRunAction(buyShopItem(cityState, item.id, 3, farmState.coins), 'coin')}
                            className="min-h-[34px] px-3 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#EFE6D2] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
                          >
                            ×3
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
                <h3 className="text-sm font-black text-[#2C2218]">กระเป๋าเสบียงของคุณ</h3>
                <div className="space-y-2">
                  {CITY_SHOP_ITEMS.map((item) => {
                    const owned = cityState.bag[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl bg-white border border-[#E7DCC4] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2C2218] truncate">{item.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46] tabular-nums">คงเหลือ {owned} ชิ้น</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned <= 0}
                          onClick={() => onRunAction(useInventoryItem(cityState, item.id), 'tap')}
                          className="min-h-[32px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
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
            <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                  className="min-h-[34px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                      className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] flex flex-col justify-between gap-2.5 shadow-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#2C2218]">{crop.nameTh}</span>
                          <span className="text-xs font-bold text-amber-700 tabular-nums">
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
                        className="min-h-[34px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer"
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
            <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                          className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] flex flex-col justify-between gap-2.5 shadow-xs"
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
                            className="min-h-[34px] px-3 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer"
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
          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">เข้าทำงานประจำวันตามสายอาชีพ</h3>
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-1.5 text-xs">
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
                className="min-h-[40px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                เข้ากะมินิเกม (โบนัส ×1.8)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(workCareerShift(cityState, farmState.coins, cityCareerAlignmentOpts), 'coin')}
                className="min-h-[40px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ลงเวลาด่วน (+เงินเดือน{isCurrentJobAlignedWithQuest ? ' +20%' : ''})
              </button>
              <button
                type="button"
                onClick={() => onSelectDistrict('job_board')}
                className="min-h-[40px] px-4 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FFFDF5] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                เปิดกระดานสมัครงาน
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                    className="flex-1 min-h-[38px] px-3 rounded-xl border-2 border-[#DFD2B7] bg-white text-[#2C2218] placeholder:text-[#9A8972] text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onRunAction(foundOrUpgradeCompany(cityState, farmState.coins, companyNameDraft), 'build')
                    }
                    className="min-h-[38px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    ก่อตั้งบริษัท
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                  <div className="p-2.5 rounded-xl bg-white border border-[#E7DCC4]">
                    <p className="text-[#6E5C46]">ระดับบริษัท</p>
                    <p className="font-black text-[#2C2218] mt-0.5">Lv.{cityState.company.level}/5</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#E7DCC4]">
                    <p className="text-[#6E5C46]">พนักงาน</p>
                    <p className="font-black text-[#2C2218] mt-0.5">
                      {cityState.company.staffCount}/{cityState.company.level * 3} คน
                    </p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white border border-[#E7DCC4]">
                    <p className="text-[#6E5C46]">กำไร/วัน</p>
                    <p className="font-black text-emerald-700 mt-0.5">+{cityState.company.dailyBaseProfit}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRunAction(foundOrUpgradeCompany(cityState, farmState.coins), 'build')}
                    className="min-h-[38px] px-3.5 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {cityState.company.level >= 5
                      ? 'ระดับสูงสุดแล้ว'
                      : `อัปเกรดบริษัทเป็น Lv.${cityState.company.level + 1}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRunAction(hireCompanyStaff(cityState, farmState.coins), 'coin')}
                    className="min-h-[38px] px-3.5 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FFFDF5] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    จ้างพนักงานเพิ่ม (220 เหรียญ)
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. CENTRAL MARKET */}
      {district === 'market' && (
        <section className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">ตลาดกลางเมือง & กระดานราคาโภคภัณฑ์</h3>
              <p className="text-xs text-[#6E5C46]">
                ดูแนวโน้มกราฟราคารายวัน ซื้อต่ำขายสูง และขายผลผลิตจากฟาร์ม 3D
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE6D2] border border-[#DECFA9]">
                <button
                  type="button"
                  onClick={() => setMarketSubTab('commodities')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    marketSubTab === 'commodities'
                      ? 'bg-sky-500 text-white border-b-2 border-b-sky-700 shadow-xs'
                      : 'text-[#5B4935] hover:text-[#2C2218]'
                  }`}
                >
                  โภคภัณฑ์ตลาด
                </button>
                <button
                  type="button"
                  onClick={() => setMarketSubTab('farm_goods')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    marketSubTab === 'farm_goods'
                      ? 'bg-emerald-500 text-white border-b-2 border-b-emerald-700 shadow-xs'
                      : 'text-[#5B4935] hover:text-[#2C2218]'
                  }`}
                >
                  ขายผลผลิตฟาร์ม ({ownedFarmCrops.length + ownedFarmProducts.length})
                </button>
              </div>
            </div>
          </div>

          <div
            className={`p-3.5 rounded-xl border-2 space-y-2.5 ${
              currentTimeMeta.nightMarketOpen
                ? 'border-orange-300 bg-gradient-to-r from-orange-50 via-[#FFF7DF] to-amber-50'
                : 'border-[#E7DCC4] bg-white'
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
                  className="min-h-[30px] px-3 rounded-lg bg-orange-500 hover:bg-orange-400 border border-orange-600 border-b-2 border-b-orange-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                    className="p-3 rounded-xl bg-white border border-orange-200 flex flex-col justify-between gap-2 shadow-xs"
                  >
                    <div>
                      <p className="text-xs font-bold text-[#2C2218]">{nm.titleTh}</p>
                      <p className="text-[11px] text-[#6E5C46] mt-0.5">{nm.descTh}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRunAction(buyNightMarketSpecial(cityState, nm.id, farmState.coins), 'coin')}
                      className="w-full min-h-[32px] rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer tabular-nums"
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
                    className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-3 shadow-xs"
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
                        className="flex-1 min-h-[34px] rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        ซื้อ 1
                      </button>
                      <button
                        type="button"
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'buy', item.id, 5, farmState.coins), 'coin')}
                        className="min-h-[34px] px-3 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#EFE6D2] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        ซื้อ 5
                      </button>
                      <button
                        type="button"
                        disabled={held <= 0}
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'sell', item.id, 1, farmState.coins), 'coin')}
                        className="flex-1 min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        ขาย 1
                      </button>
                      <button
                        type="button"
                        disabled={held <= 0}
                        onClick={() => onRunAction(tradeMarketCommodity(cityState, 'sell', item.id, held, farmState.coins), 'coin')}
                        className="min-h-[34px] px-3 rounded-lg border border-emerald-400 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 disabled:border-[#DECFA9] disabled:bg-[#EFE6D2] disabled:text-[#9A8972] text-xs font-bold cursor-pointer whitespace-nowrap"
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
                <div className="p-6 text-center rounded-xl border-2 border-dashed border-[#DFD2B7] bg-white text-xs text-[#6E5C46]">
                  ยังไม่มีผลผลิตหรือสินค้าแปรรูปในยุ้งฉาง ลองแวะกลับสวนเพื่อปลูกผักหรือทำเมนูคาเฟ่ก่อนนะ
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {ownedFarmCrops.map((crop) => {
                    const qty = farmState.barn[crop.id] || 0;
                    const mult = getCityMarketDemandMultiplier(cityState, crop.id);
                    const unitPrice = Math.max(10, Math.round(crop.sellPrice * mult));
                    return (
                      <div key={crop.id} className="p-3 rounded-xl bg-white border border-[#E7DCC4] space-y-2 shadow-xs">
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
                          className="w-full min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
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
                      <div key={prod.id} className="p-3 rounded-xl bg-white border border-[#E7DCC4] space-y-2 shadow-xs">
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
                          className="w-full min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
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
                  className="min-h-[34px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  ไปแปลงปลูกผัก & เก็บเกี่ยว →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShopSubTab('seeds');
                    onSelectDistrict('shops');
                  }}
                  className="min-h-[34px] px-3.5 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FFFDF5] text-[#2C2218] text-xs font-bold cursor-pointer"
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
          <div className="relative rounded-2xl overflow-hidden border-2 border-[#E2D4B7] bg-[#FAF3E1] min-h-[150px] flex flex-col justify-end shadow-sm">
            <img
              src={villaBannerImg}
              alt="บ้านพักและยานพาหนะสมัยใหม่"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-80"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#2B2014]/90 via-[#2B2014]/45 to-transparent"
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
              <div className="flex items-center gap-1 p-1 rounded-xl bg-[#FFFDF5]/95 border border-[#E2D4B7] shrink-0">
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
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                      lifestyleSubTab === tab.id
                        ? 'bg-violet-500 text-white border-b-2 border-b-violet-700 shadow-xs'
                        : 'text-[#5B4935] hover:text-[#2C2218]'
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
              <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                        className={`p-3 rounded-xl border-2 flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-violet-400 bg-violet-50 shadow-xs' : 'border-[#E7DCC4] bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2C2218]">{home.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{home.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityHome(cityState, home.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'bg-violet-500 text-white cursor-default'
                              : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
                          }`}
                        >
                          {owned ? 'พักอาศัยอยู่' : `${home.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                        className={`p-3 rounded-xl border-2 flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-cyan-400 bg-cyan-50 shadow-xs' : 'border-[#E7DCC4] bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2C2218]">{veh.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{veh.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityVehicle(cityState, veh.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'bg-cyan-600 text-white cursor-default'
                              : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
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
              <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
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
                        className={`p-3 rounded-xl border-2 flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-emerald-400 bg-emerald-50' : 'border-[#E7DCC4] bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2C2218]">{prop.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{prop.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyRealEstateProperty(cityState, prop.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'bg-emerald-500 text-white cursor-default'
                              : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
                          }`}
                        >
                          {owned ? 'รับค่าเช่าอยู่' : `${prop.priceCoins.toLocaleString()} เหรียญ`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
                <h4 className="text-sm font-black text-[#2C2218]">ตกแต่งบ้านด้วยเฟอร์นิเจอร์เสริมพลัง</h4>
                <div className="space-y-2.5">
                  {CITY_FURNITURE.map((furn) => {
                    const owned = (cityState.ownedFurniture || []).includes(furn.id);
                    return (
                      <div
                        key={furn.id}
                        className={`p-3 rounded-xl border-2 flex flex-wrap items-center justify-between gap-2 ${
                          owned ? 'border-amber-400 bg-amber-50' : 'border-[#E7DCC4] bg-white'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-[#2C2218]">{furn.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{furn.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => onRunAction(buyCityFurniture(cityState, furn.id, farmState.coins), 'build')}
                          className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                            owned
                              ? 'bg-amber-400 text-[#3B2608] cursor-default'
                              : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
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
                <div className="rounded-2xl bg-amber-50 border-2 border-amber-300 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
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
                    className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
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
                      className={`p-4 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                        owned ? 'border-amber-400 bg-amber-50' : 'border-[#E2D4B7] bg-white'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-xs"
                          style={{ backgroundColor: pet.accentHex }}
                        >
                          <PawPrint className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#2C2218]">{pet.nameTh}</p>
                          <p className="text-[11px] text-[#6E5C46]">{pet.speciesTh}</p>
                          <p className="text-[11px] text-[#5B4935] mt-1">{pet.descTh}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned}
                        onClick={() => onRunAction(adoptCityPet(cityState, pet.id, farmState.coins), 'gift')}
                        className={`min-h-[34px] px-3.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                          owned
                            ? 'bg-amber-400 text-[#3B2608] cursor-default'
                            : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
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
        <section className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-[#2C2218]">จัตุรัสชุมชน · อันดับเมือง ตลาดเพื่อน & เหรียญตรา</h3>
              <p className="text-xs text-[#6E5C46]">
                เทียบอันดับความมั่งคั่งกับเพื่อนในโรงเรียน แลกเปลี่ยนสินค้า P2P ส่งของขวัญ และรับรางวัลเหรียญตรา
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE6D2] border border-[#DECFA9]">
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
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap ${
                    communitySubTab === tab.id
                      ? 'bg-emerald-500 text-white border-b-2 border-b-emerald-700 shadow-xs'
                      : 'text-[#5B4935] hover:text-[#2C2218]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#EEF7FF] to-[#ECFDF5] border-2 border-sky-300 space-y-2.5">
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
            <div className="w-full h-2.5 rounded-full bg-white border border-[#E2D4B7] overflow-hidden">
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
                    className="min-h-[32px] px-3 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                    className="min-h-[32px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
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
                  className={`p-3 rounded-xl border-2 flex flex-wrap items-center justify-between gap-2 ${
                    entry.isCurrentUser ? 'border-emerald-400 bg-emerald-50' : 'border-[#E7DCC4] bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-[#3B2608]'
                          : idx === 1
                            ? 'bg-slate-200 text-slate-800'
                            : idx === 2
                              ? 'bg-orange-400 text-white'
                              : 'bg-[#FAF3E1] border border-[#E2D4B7] text-[#5B4935]'
                      }`}
                    >
                      {idx === 0 ? <Crown className="w-3.5 h-3.5" /> : `#${idx + 1}`}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#2C2218] truncate">
                        {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                      </p>
                      <p className="text-[11px] text-[#6E5C46] truncate">
                        {entry.careerNameTh} · {entry.rankTitleTh} · เครดิต {entry.creditScore}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 tabular-nums">
                    <span className="text-xs font-bold text-amber-700">{entry.netWorth.toLocaleString()} เหรียญ</span>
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
                          farmAudio.playSfx('open');
                          setInspectedHome(showcase);
                        }
                      }}
                      className="min-h-[30px] px-2.5 rounded-lg border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-[#FAF3E1] hover:bg-[#EFE6D2] text-sky-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                        className="min-h-[30px] px-2.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                    className="p-3 rounded-xl bg-white border border-[#E7DCC4] flex items-start justify-between gap-3"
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
              <div className="p-3.5 rounded-xl bg-white border-2 border-[#E2D4B7] flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  maxLength={48}
                  value={p2pTitleDraft}
                  onChange={(e) => setP2pTitleDraft(e.target.value)}
                  placeholder="ลงประกาศขายสินค้า/บริการให้เพื่อนในโรงเรียน (เช่น ช่อดอกอัญชันพรีเมียม)"
                  className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-xl border-2 border-[#DFD2B7] bg-white text-[#2C2218] placeholder:text-[#9A8972] text-xs"
                />
                <input
                  type="number"
                  min={10}
                  max={10000}
                  value={p2pPriceDraft}
                  onChange={(e) => setP2pPriceDraft(e.target.value)}
                  className="w-24 min-h-[38px] px-3 rounded-xl border-2 border-[#DFD2B7] bg-white text-[#2C2218] text-xs tabular-nums"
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
                  className="min-h-[38px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  ลงประกาศขาย
                </button>
              </div>

              {p2pListings.length === 0 ? (
                <div className="p-6 text-center rounded-xl border-2 border-dashed border-[#DFD2B7] bg-white text-xs text-[#6E5C46]">
                  ยังไม่มีประกาศขายของเพื่อนในตลาด P2P ลองลงขายชิ้นแรกดูสิ!
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {p2pListings.map((item) => {
                    const isMine = item.sellerUserId === cityState.userId;
                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] flex items-center justify-between gap-3"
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
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                            isMine
                              ? 'bg-[#EFE6D2] text-[#6E5C46] cursor-default'
                              : 'bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white'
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

          {communitySubTab === 'achievements' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {CITY_ACHIEVEMENTS.map((ach) => {
                const progress = Math.min(ach.target, getCityAchievementProgress(cityState, ach.id));
                const claimed = (cityState.claimedAchievements || []).includes(ach.id);
                const ready = progress >= ach.target && !claimed;
                return (
                  <div
                    key={ach.id}
                    className={`p-3.5 rounded-xl border-2 flex items-center justify-between gap-3 ${
                      claimed ? 'border-emerald-300 bg-emerald-50' : 'border-[#E7DCC4] bg-white'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <Trophy className={`w-4 h-4 shrink-0 ${claimed || ready ? 'text-amber-500' : 'text-[#9A8972]'}`} />
                        <p className="text-xs font-bold text-[#2C2218] truncate">{ach.titleTh}</p>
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
                        className="min-h-[34px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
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
          )}
        </section>
      )}

      {/* 6. CENTRAL BANK */}
      {district === 'bank' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-4">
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
                  className="w-28 min-h-[38px] px-3 rounded-xl border-2 border-[#DFD2B7] bg-white text-[#2C2218] text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => onRunAction(bankDeposit(cityState, Number(bankAmountDraft), farmState.coins), 'coin')}
                  className="min-h-[38px] px-3 rounded-xl bg-teal-600 hover:bg-teal-500 border border-teal-700 border-b-2 border-b-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  ฝากเงิน
                </button>
                <button
                  type="button"
                  onClick={() => onRunAction(bankWithdraw(cityState, Number(bankAmountDraft)), 'coin')}
                  className="min-h-[38px] px-3 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FFFDF5] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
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
                className="min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                แลก 1 เพชร
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-4">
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
                    className="p-3 rounded-xl bg-amber-50 border-2 border-amber-300 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="text-xs">
                      <p className="font-bold text-[#2C2218]">{loan.titleTh}</p>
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
                        className="min-h-[34px] px-3 rounded-lg border border-amber-400 bg-white hover:bg-amber-100 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        จ่ายครึ่งหนึ่ง
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(restructureBankLoans(cityState, farmState.coins), 'coin')
                        }
                        disabled={farmState.coins < 45}
                        className="min-h-[34px] px-3 rounded-lg border border-sky-400 bg-sky-50 hover:bg-sky-100 disabled:opacity-45 text-sky-800 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        ปรับโครงสร้าง (+3 วัน · -45)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onRunAction(repayBankLoan(cityState, loan.id, loan.remainingDue, farmState.coins), 'coin')
                        }
                        className="min-h-[34px] px-3 rounded-lg bg-teal-600 hover:bg-teal-500 border border-teal-700 border-b-2 border-b-teal-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                  className="p-3 rounded-xl bg-white border border-[#E7DCC4] flex flex-col justify-between gap-2 shadow-xs"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-bold text-[#2C2218]">{tier.titleTh}</p>
                    <p className="text-sm font-black text-teal-700 tabular-nums">
                      +{tier.principal.toLocaleString()} เหรียญ
                    </p>
                    <p className="text-[11px] text-[#6E5C46] tabular-nums">
                      ดอกเบี้ย {tier.interestRatePct}% · {tier.termDays} วัน · เครดิต ≥ {tier.minCreditScore}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRunAction(takeBankLoan(cityState, tier.id), 'coin')}
                    className="w-full min-h-[34px] rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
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
          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[#2C2218]">ห้องตรวจอาการ & รักษาพยาบาล</h3>
              <span className="text-xs font-bold text-rose-600 tabular-nums">HP: {cityState.health}/100</span>
            </div>
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-1 text-xs">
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
                className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                เช็กอินตรวจสุขภาพประจำวัน (ฟรี)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(visitHospitalAction(cityState, 'treat_illness', farmState.coins), 'tap')}
                className="min-h-[38px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 border border-rose-600 border-b-2 border-b-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ตรวจและรักษาอาการเจ็บป่วย
              </button>
              <button
                type="button"
                onClick={() => onRunAction(visitHospitalAction(cityState, 'rest_ward', farmState.coins), 'tap')}
                className="min-h-[38px] px-4 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FFFDF5] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                นอนห้องพักฟื้น (+HP +พลังงาน)
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">ประกันสุขภาพ & อาสาการแพทย์</h3>
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2 text-xs">
              <p className="font-bold text-[#2C2218]">แผนประกันสุขภาพชุมชน (300 เหรียญถาวร)</p>
              <p className="text-[#6E5C46]">ลดค่ารักษาโรคและค่าห้องพักฟื้นทุกครั้งลง 50% ทันที</p>
              <button
                type="button"
                disabled={cityState.hasHealthInsurance}
                onClick={() => onRunAction(visitHospitalAction(cityState, 'buy_insurance', farmState.coins), 'build')}
                className="min-h-[34px] px-3.5 rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 disabled:bg-[#EFE6D2] disabled:border-[#DECFA9] disabled:border-b-[#DECFA9] disabled:text-[#9A8972] text-white text-xs font-bold cursor-pointer"
              >
                {cityState.hasHealthInsurance ? 'สมัครประกันสุขภาพแล้ว' : 'ซื้อประกันสุขภาพ (300 เหรียญ)'}
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2 text-xs">
              <p className="font-bold text-[#2C2218]">เข้าเวรแพทย์ / จิตอาสาโรงพยาบาล</p>
              <p className="text-[#6E5C46]">
                ช่วยดูแลผู้ป่วยในโรงพยาบาล (แพทย์รับ 270 เหรียญ · อาชีพอื่นรับ 120 เหรียญ + แต้มดี +5)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onRunAction(visitHospitalAction(cityState, 'doctor_shift', farmState.coins), 'coin')}
                  className="min-h-[34px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  เข้าเวรโรงพยาบาล (-{getWorkEnergyCost(cityState, 24)} พลังงาน)
                </button>
                <button
                  type="button"
                  onClick={() => setShowJobMiniGame(true)}
                  className="min-h-[34px] px-3.5 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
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
          <div className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-3">
            <h3 className="text-sm font-black text-[#2C2218]">ศูนย์ดูแลความปลอดภัย & สายตรวจอาสา</h3>
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-1 text-xs tabular-nums">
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
                className="min-h-[38px] px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ออกสายตรวจอาสา ({cityState.careerId === 'police_officer' ? '+280' : '+135'} เหรียญ)
              </button>
              <button
                type="button"
                onClick={() => setShowJobMiniGame(true)}
                className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                มินิเกมสายตรวจ (โบนัส ×1.8)
              </button>
              {(cityState.wantedLevel > 0 || cityState.jailDaysRemaining > 0) && (
                <button
                  type="button"
                  onClick={() => onRunAction(performPoliceAction(cityState, 'pay_bail_or_fine', farmState.coins), 'tap')}
                  className="min-h-[38px] px-4 rounded-xl bg-rose-500 hover:bg-rose-400 border border-rose-600 border-b-2 border-b-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  เคลียร์สถานะ / ชำระค่าธรรมเนียม
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl bg-[#EEF7FF] border-2 border-sky-300 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-black text-sky-800">กิจกรรมอาสาดูแลชุมชนโรงเรียน</h3>
              <p className="text-xs text-[#5B4935]">
                ร่วมดูแลความเรียบร้อยในชุมชน รับแต้มจิตอาสา ค่าตอบแทน และช่วยสร้างเมืองให้น่าอยู่
              </p>
            </div>
            <div className="space-y-2 text-xs text-[#5B4935]">
              <div className="p-3 rounded-xl border border-sky-200 bg-white">
                <p className="font-bold text-[#2C2218]">1. เดินตรวจความสงบเรียบร้อย</p>
                <p className="text-[11px] text-[#6E5C46] mt-0.5">ช่วยลดเหตุวุ่นวาย รับเหรียญรางวัลและแต้มบุญเพิ่มทันที</p>
              </div>
              <div className="p-3 rounded-xl border border-emerald-200 bg-white">
                <p className="font-bold text-[#2C2218]">2. มินิเกมสายตรวจความปลอดภัย</p>
                <p className="text-[11px] text-[#6E5C46] mt-0.5">ตอบคำถามด้านกฎหมายและวินัยจราจรให้ถูกต้องเพื่อรับโบนัส ×1.8</p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 9. COMMUNITY TEMPLE */}
      {district === 'temple' && (
        <section className="rounded-2xl bg-[#FAF3E1] border-2 border-amber-300 p-4 space-y-4">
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
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">ทำบุญถวายสังฆทาน (100 เหรียญ)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">เพิ่มแต้มบุญ +16 ความสุข +18 ลดความเครียด และช่วยเครดิตสกอร์</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'donate_merit', farmState.coins), 'gift')}
                className="w-full min-h-[36px] rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer"
              >
                ทำบุญ 100 เหรียญ
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">นั่งสมาธิสงบใจ (ฟรี)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">ฟื้นพลังงาน +18 ความสุข +14 และลดความเครียดสะสม -28</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'meditate_free', farmState.coins), 'tap')}
                className="w-full min-h-[36px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                นั่งสมาธิฟรี
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">จิตอาสาลานวัด (15 พลังงาน)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">ช่วยบำเพ็ญประโยชน์ ลดดาวหมายจับและล้างประวัติคดีความ</p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(performTempleAction(cityState, 'volunteer_service', farmState.coins), 'gift')}
                className="w-full min-h-[36px] rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                ทำงานจิตอาสา
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 10. CITY LIBRARY */}
      {district === 'library' && (
        <section className="rounded-2xl bg-[#FAF3E1] border-2 border-sky-300 p-4 space-y-4">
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
            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">อ่านหนังสือทบทวนความรู้ (ฟรี)</p>
                <p className="text-[11px] text-[#6E5C46] mt-1">
                  เพิ่ม +20 Career XP, +15 Account XP, ความสุข +8 และลดความเครียด -12
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'read_focus', farmState.coins), 'tap')}
                className="w-full min-h-[36px] rounded-lg bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                อ่านหนังสือฟรี
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">ช่วยงานวิจัยบรรณารักษ์</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 16)} พลังงาน · รับ{' '}
                  {cityState.careerId === 'software_dev' || cityState.careerId === 'civic_creator' ? '+160' : '+110'}{' '}
                  เหรียญ และ +30 Career XP
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'research_task', farmState.coins), 'coin')}
                className="w-full min-h-[36px] rounded-lg bg-violet-500 hover:bg-violet-400 border border-violet-600 border-b-2 border-b-violet-700 text-white text-xs font-bold cursor-pointer"
              >
                ช่วยงานวิจัย (+เหรียญ)
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#E7DCC4] space-y-2.5 flex flex-col justify-between shadow-xs">
              <div>
                <p className="text-xs font-bold text-[#2C2218]">เป็นติวเตอร์อาสาห้องสมุด</p>
                <p className="text-[11px] text-[#6E5C46] mt-1 tabular-nums">
                  ใช้ {getWorkEnergyCost(cityState, 20)} พลังงาน · รับ +130 เหรียญ และแต้มบุญ +10
                </p>
              </div>
              <button
                type="button"
                onClick={() => onRunAction(visitLibraryAction(cityState, 'tutor_shift', farmState.coins), 'coin')}
                className="w-full min-h-[36px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                สอนเสริมอาสา (+130 เหรียญ)
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 11. JOB BOARD & CITY HALL */}
      {(district === 'job_board' || district === 'city_hall') && (
        <section className="rounded-2xl bg-[#FAF3E1] border-2 border-[#E2D4B7] p-4 space-y-4">
          {careerAlignment && (
            <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#F3E8FF] via-[#EEF7FF] to-[#ECFDF5] border-2 border-violet-300 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-violet-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Career Quest AI Synergy · เป้าหมาย "{careerAlignment.career.titleTh}"</span>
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
                    className="min-h-[34px] px-3 rounded-lg bg-violet-500 hover:bg-violet-400 border border-violet-600 border-b-2 border-b-violet-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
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
                    className="min-h-[34px] px-3 rounded-lg bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    รับโบนัสตรงสายรายวัน (+120🪙 · +1💎)
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#EEF7FF] to-white border-2 border-sky-300 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-sky-700">
                ตำแหน่งงานปัจจุบันของคุณ · {activeCareer.workplaceNameTh}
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
                className="min-h-[38px] px-4 rounded-xl bg-amber-400 hover:bg-amber-300 border border-amber-500 border-b-2 border-b-amber-600 text-[#3B2608] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                เล่นมินิเกมเข้ากะ (โบนัส ×1.8)
              </button>
              <button
                type="button"
                onClick={() => onRunAction(workCareerShift(cityState, farmState.coins, cityCareerAlignmentOpts), 'coin')}
                className="min-h-[38px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                ทำงานเข้ากะ (+เหรียญ{isCurrentJobAlignedWithQuest ? ' +20%' : ''})
              </button>
              <button
                type="button"
                onClick={() => onSelectDistrict(activeCareer.specialtyDistrict)}
                className="min-h-[38px] px-3.5 rounded-xl border border-[#D9C8A6] border-b-2 border-b-[#C5B189] bg-white hover:bg-[#FAF3E1] text-[#2C2218] text-xs font-bold cursor-pointer whitespace-nowrap"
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
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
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
                  className={`min-h-[32px] px-3 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition ${
                    jobSectorFilter === sec.id
                      ? 'bg-sky-500 text-white border border-sky-600 border-b-2 border-b-sky-700'
                      : 'bg-white border border-[#E2D4B7] text-[#5B4935] hover:text-[#2C2218]'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {LIFE_CITY_CAREERS.filter(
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
                  className={`p-3.5 rounded-xl border-2 flex flex-col justify-between gap-2.5 shadow-xs ${
                    selected
                      ? 'border-sky-400 bg-[#EEF7FF]'
                      : isAiMatch
                        ? 'border-violet-300 bg-violet-50'
                        : 'border-[#E7DCC4] bg-white'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2C2218] flex items-center gap-1.5 min-w-0">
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
                      className="w-full min-h-[34px] rounded-lg bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      กำลังทำตำแหน่งนี้ · กดทำงาน (+{career.baseSalary}{isAiMatch ? ' +20%' : ''})
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={() => onRunAction(applyForCityJob(cityState, career.id), 'build')}
                      className={`w-full min-h-[34px] rounded-lg text-xs font-bold cursor-pointer ${
                        isBlocked
                          ? 'bg-[#EFE6D2] border border-[#DECFA9] text-[#9A8972] cursor-not-allowed'
                          : 'bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white'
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

      {/* Home Showcase Visiting Modal (No backdrop-blur over WebGL) */}
      {inspectedHome && (
        <div
          className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-4"
          onClick={() => setInspectedHome(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-[#FFFDF5] border-2 border-[#E2D4B7] shadow-2xl overflow-hidden text-[#2C2218]"
          >
            <div className="relative h-28 bg-[#FAF3E1]">
              <img
                src={villaBannerImg}
                alt={inspectedHome.homeNameTh}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#FFFDF5] via-[#FFFDF5]/20 to-transparent" />
              <button
                type="button"
                onClick={() => setInspectedHome(null)}
                aria-label="ปิดหน้าต่างเยี่ยมชมบ้าน"
                className="absolute top-3 right-3 w-8 h-8 rounded-xl bg-white/95 hover:bg-[#FAF3E1] border border-[#D9C8A6] border-b-2 border-b-[#C5B189] flex items-center justify-center text-[#2C2218] cursor-pointer shadow-sm"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <p className="text-[11px] font-bold text-sky-700">
                  เยี่ยมชมบ้านพักและทรัพย์สิน · {inspectedHome.rankTitleTh}
                </p>
                <h3 className="text-base font-black text-[#2C2218]">{inspectedHome.nameTh}</h3>
                <p className="text-xs text-[#6E5C46]">
                  {inspectedHome.careerNameTh} · ความมั่งคั่งสุทธิ {inspectedHome.netWorth.toLocaleString()} เหรียญ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4]">
                  <p className="text-[11px] text-[#6E5C46]">ที่อยู่อาศัย</p>
                  <p className="font-bold text-[#2C2218] mt-0.5 truncate">{inspectedHome.homeNameTh}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4]">
                  <p className="text-[11px] text-[#6E5C46]">ยานพาหนะ</p>
                  <p className="font-bold text-sky-700 mt-0.5 truncate">{inspectedHome.vehicleNameTh}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4]">
                  <p className="text-[11px] text-[#6E5C46]">สัตว์เลี้ยงคู่ใจ</p>
                  <p className="font-bold text-amber-700 mt-0.5 truncate">
                    {inspectedHome.petNameTh || 'ยังไม่ได้เลี้ยง'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4]">
                  <p className="text-[11px] text-[#6E5C46]">อสังหาฯ ปล่อยเช่า</p>
                  <p className="font-bold text-emerald-700 mt-0.5 tabular-nums">
                    {inspectedHome.realEstateCount} แห่ง
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF3E1] border border-[#E7DCC4] text-xs">
                <p className="text-[11px] text-[#6E5C46] mb-1">เฟอร์นิเจอร์ภายในบ้าน</p>
                <p className="text-[#2C2218]">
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
                    className="flex-1 min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 border border-emerald-600 border-b-2 border-b-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
                        className="flex-1 min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 border border-sky-600 border-b-2 border-b-sky-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Handshake className="w-3.5 h-3.5" />
                        <span>ชวนเป็นรูมเมท</span>
                      </button>
                    )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
