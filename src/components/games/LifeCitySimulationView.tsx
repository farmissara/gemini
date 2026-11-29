import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ambulance,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Award,
  Bike,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Car,
  Check,
  CloudRain,
  Coins,
  Compass,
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
  Newspaper,
  PartyPopper,
  PawPrint,
  Radio,
  Scale,
  ShieldAlert,
  ShoppingBag,
  Siren,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Sunset,
  Ticket,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { AppLanguage, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { farmAudio } from '../../lib/farmAudioEngine';
import townMapImg from '../../assets/images/life_city_town_map_1795925991544.jpg';
import villaBannerImg from '../../assets/images/city_lifestyle_villa_1795925992692.jpg';
import { CityJobMiniGameModal } from './CityJobMiniGameModal';
import {
  CROP_CATALOG,
  PRODUCT_CATALOG,
  type CropId,
  type ProductId,
  type SchoolFarmState,
} from '../../lib/schoolFarmEngine';
import {
  adoptCityPet,
  advanceCityDay,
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
  calculateCityNetWorth,
  CAREER_DEF_MAP,
  CITY_ACHIEVEMENTS,
  CITY_DAILY_QUESTS,
  CITY_DISTRICTS_META,
  CITY_FURNITURE,
  CITY_LOAN_TIERS,
  CITY_MARKET_COMMODITIES,
  CITY_NIGHT_MARKET_ITEMS,
  CITY_PETS,
  CITY_REAL_ESTATE,
  CITY_SHOP_ITEMS,
  CITY_TIME_OF_DAY_META,
  CITY_WEATHER_META,
  claimCityAchievement,
  claimCityCoopReward,
  claimCityQuestReward,
  completeJobMiniGame,
  contributeCityCoopGoal,
  cycleCityTimeOfDay,
  exchangeBankCoinsToGems,
  foundOrUpgradeCompany,
  getActiveCityFestival,
  getCareerRankTitle,
  getCityAchievementProgress,
  getCityBreakingNews,
  getCityCoopGoal,
  getCityDailyQuestProgress,
  getCityMarketDemandMultiplier,
  getCityPrestigeRank,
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
  participateCityFestival,
  partnerWithCitizen,
  performPoliceAction,
  performTempleAction,
  playCommunityLottery,
  postCityP2PListing,
  repayBankLoan,
  resolveCityEventChoice,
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

interface LifeCitySimulationViewProps {
  lang: AppLanguage;
  farmState: SchoolFarmState;
  cityState: LifeCityState;
  playerGems: number;
  students: Student[];
  initialDistrict?: CityDistrictId;
  onApplyCityResult: (result: CityActionResult) => void;
  onSwitchToFarm: () => void;
  onExitGame?: () => void;
}

const DistrictIcon: React.FC<{ district: Exclude<CityDistrictId, 'overview'>; className?: string }> = ({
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

const CitizenPortraitSvg: React.FC<{ citizen: CityCitizen; className?: string }> = ({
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

const MarketSparkline: React.FC<{ points: number[]; positive: boolean }> = ({ points, positive }) => {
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
        stroke={positive ? '#34d399' : '#fb7185'}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={coords}
      />
    </svg>
  );
};

export const LifeCitySimulationView: React.FC<LifeCitySimulationViewProps> = ({
  lang,
  farmState,
  cityState,
  playerGems,
  students,
  initialDistrict,
  onApplyCityResult,
  onSwitchToFarm,
  onExitGame,
}) => {
  const [activeDistrict, setActiveDistrict] = useState<CityDistrictId>(initialDistrict || 'overview');
  const [companyNameDraft, setCompanyNameDraft] = useState(cityState.company.name);
  const [bankAmountDraft, setBankAmountDraft] = useState<string>('200');
  const [marketSubTab, setMarketSubTab] = useState<'commodities' | 'farm_goods'>('commodities');
  const [lifestyleSubTab, setLifestyleSubTab] = useState<'homes' | 'realestate' | 'pets'>('homes');
  const [communitySubTab, setCommunitySubTab] = useState<'leaderboard' | 'p2p' | 'achievements' | 'feed'>('leaderboard');
  const [jobSectorFilter, setJobSectorFilter] = useState<'all' | LifeCityCareerDef['jobSector']>('all');
  const [showQuestsDrawer, setShowQuestsDrawer] = useState(false);
  const [showJobMiniGame, setShowJobMiniGame] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [inspectedHome, setInspectedHome] = useState<CityHomeShowcase | null>(null);
  const [coopGoal, setCoopGoal] = useState<CityCoopGoalState>(() => getCityCoopGoal(cityState.schoolId));
  const [floatingPopups, setFloatingPopups] = useState<Array<{ id: string; text: string; tone: 'coin' | 'xp' | 'gem' }>>([]);
  const [trafficTick, setTrafficTick] = useState(0);
  const [roamOffsetByCitizen, setRoamOffsetByCitizen] = useState<Record<string, { dx: number; dy: number }>>({});
  const [avatarPos, setAvatarPos] = useState<{ x: number; y: number }>(
    () => cityState.avatarPos || { x: 52, y: 58 }
  );
  const [p2pListings, setP2pListings] = useState<CityP2PListing[]>(() =>
    listCityP2PListings(cityState.schoolId)
  );
  const [p2pTitleDraft, setP2pTitleDraft] = useState('');
  const [p2pPriceDraft, setP2pPriceDraft] = useState('120');
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDistrict) {
      setActiveDistrict(initialDistrict);
    }
  }, [initialDistrict]);

  useEffect(() => {
    setP2pListings(listCityP2PListings(cityState.schoolId));
    setCoopGoal(getCityCoopGoal(cityState.schoolId));
  }, [cityState.schoolId, activeDistrict]);

  useEffect(() => {
    if (!ambienceOn) {
      farmAudio.stopCityAmbience();
      return;
    }
    farmAudio.startCityAmbience(activeDistrict, cityState.weather, cityState.timeOfDay);
  }, [ambienceOn, activeDistrict, cityState.weather, cityState.timeOfDay]);

  useEffect(() => () => farmAudio.stopCityAmbience(), []);

  useEffect(() => {
    if (activeDistrict !== 'overview') return;
    const interval = window.setInterval(() => {
      setTrafficTick((t) => (t + 1) % 1000);
      setRoamOffsetByCitizen((prev) => {
        const next: Record<string, { dx: number; dy: number }> = { ...prev };
        cityState.citizens.forEach((c, idx) => {
          const angle = ((Date.now() / 1800 + idx * 1.37) % (Math.PI * 2));
          next[c.id] = {
            dx: Number((Math.cos(angle) * 5.2).toFixed(1)),
            dy: Number((Math.sin(angle) * 4.2).toFixed(1)),
          };
        });
        return next;
      });
    }, 1800);
    return () => window.clearInterval(interval);
  }, [activeDistrict, cityState.citizens]);

  useEffect(() => {
    if (activeDistrict !== 'overview') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const step = cityState.vehicleId === 'ev_sports' ? 6 : cityState.vehicleId === 'walk' ? 3.5 : 5;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') dy = -step;
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') dy = step;
      else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') dx = -step;
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') dx = step;
      else return;
      e.preventDefault();
      setAvatarPos((prev) => ({
        x: Math.max(8, Math.min(92, Number((prev.x + dx).toFixed(1)))),
        y: Math.max(12, Math.min(88, Number((prev.y + dy).toFixed(1)))),
      }));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDistrict, cityState.vehicleId]);

  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
  const careerRankTitle = getCareerRankTitle(cityState.careerId, cityState.careerLevel);
  const currentSeason = getCitySeasonForDay(cityState.day);
  const currentTimeMeta = CITY_TIME_OF_DAY_META[cityState.timeOfDay || 'morning'];
  const currentWeatherMeta = CITY_WEATHER_META[cityState.weather || 'clear'];
  const activeFestival = getActiveCityFestival(cityState.day);
  const breakingNews = useMemo(() => getCityBreakingNews(cityState), [cityState]);
  const illnessInfo = ILLNESS_META[cityState.illness];
  const maxEnergy = getMaxEnergyForState(cityState);
  const currentHome = HOME_TIERS.find((h) => h.id === cityState.homeId) || HOME_TIERS[0];
  const currentVehicle = VEHICLE_TIERS.find((v) => v.id === cityState.vehicleId) || VEHICLE_TIERS[0];
  const currentPet =
    cityState.petId !== 'none' ? CITY_PETS.find((p) => p.id === cityState.petId) || null : null;
  const dailyLivingBill = getDailyLivingBill(cityState);
  const dailyRealEstateRent = getDailyRealEstateIncome(cityState);
  const netWorth = useMemo(() => calculateCityNetWorth(cityState, farmState.coins), [cityState, farmState.coins]);
  const prestigeRank = useMemo(() => getCityPrestigeRank(netWorth), [netWorth]);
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

  const roamingCitizens = useMemo(() => {
    return cityState.citizens.map((c) => {
      const dist = CITY_DISTRICTS_META.find((d) => d.id === c.location);
      const offset = roamOffsetByCitizen[c.id] || { dx: 0, dy: 0 };
      const x = Math.max(10, Math.min(90, (dist?.mapX || 50) + offset.dx));
      const y = Math.max(14, Math.min(86, (dist?.mapY || 50) + offset.dy));
      const nearPlayer = Math.hypot(x - avatarPos.x, y - avatarPos.y) <= 13;
      return { citizen: c, x, y, nearPlayer };
    });
  }, [cityState.citizens, roamOffsetByCitizen, avatarPos.x, avatarPos.y]);

  const nearbyDistrict = useMemo(() => {
    let best: (typeof CITY_DISTRICTS_META)[number] | null = null;
    let bestDist = Infinity;
    CITY_DISTRICTS_META.forEach((d) => {
      const dist = Math.hypot(d.mapX - avatarPos.x, d.mapY - avatarPos.y);
      if (dist <= 13 && dist < bestDist) {
        best = d;
        bestDist = dist;
      }
    });
    return best as (typeof CITY_DISTRICTS_META)[number] | null;
  }, [avatarPos.x, avatarPos.y]);

  const totalLoanDebt = useMemo(
    () => cityState.loans.reduce((sum, loan) => sum + loan.remainingDue, 0),
    [cityState.loans]
  );

  const activeDistrictMeta = CITY_DISTRICTS_META.find((d) => d.id === activeDistrict);

  const pushFloatingPopup = (text: string, tone: 'coin' | 'xp' | 'gem') => {
    const id = `pop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setFloatingPopups((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setFloatingPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1700);
  };

  const runAction = (res: CityActionResult, sfx: 'coin' | 'tap' | 'build' | 'gift' = 'tap') => {
    if (!res.ok) {
      emitAppToast({
        title: lang === 'th' ? 'ทำรายการไม่สำเร็จ' : 'Action unavailable',
        message: res.errorTh || 'กรุณาตรวจสอบเงื่อนไขอีกครั้ง',
        tone: 'warning',
      });
      return;
    }
    if (res.coinDelta > 0) farmAudio.playSfx('coin');
    else farmAudio.playSfx(sfx);

    if (res.coinDelta !== 0) {
      pushFloatingPopup(
        `${res.coinDelta > 0 ? '+' : ''}${res.coinDelta.toLocaleString()} เหรียญ`,
        'coin'
      );
    } else if (res.xpGain && res.xpGain > 0) {
      pushFloatingPopup(`+${res.xpGain} XP`, 'xp');
    }
    if (res.gemGain && res.gemGain > 0) {
      pushFloatingPopup(`+${res.gemGain} 💎`, 'gem');
    }

    onApplyCityResult(res);
    emitAppToast({
      title: activeDistrictMeta?.nameTh || (lang === 'th' ? 'เมืองจำลองชุมชน' : 'City Simulation'),
      message: res.messageTh,
      tone: res.state.jailDaysRemaining > cityState.jailDaysRemaining ? 'error' : 'success',
    });
  };

  const citizensInCurrentDistrict = useMemo(
    () =>
      activeDistrict === 'overview'
        ? cityState.citizens
        : cityState.citizens.filter((c) => c.location === activeDistrict),
    [activeDistrict, cityState.citizens]
  );

  const ownedFarmCrops = useMemo(
    () => CROP_CATALOG.filter((crop) => (farmState.barn[crop.id] || 0) > 0),
    [farmState.barn]
  );

  const ownedFarmProducts = useMemo(
    () => PRODUCT_CATALOG.filter((prod) => (farmState.goods[prod.id] || 0) > 0),
    [farmState.goods]
  );

  const readyQuestCount = CITY_DAILY_QUESTS.filter(
    (q) => getCityDailyQuestProgress(cityState, q.id) >= q.target && !cityState.claimedDailyQuests.includes(q.id)
  ).length;

  const readyAchievementCount = CITY_ACHIEVEMENTS.filter(
    (a) =>
      getCityAchievementProgress(cityState, a.id) >= a.target &&
      !(cityState.claimedAchievements || []).includes(a.id)
  ).length;

  return (
    <div className="w-full h-full min-h-0 flex flex-col bg-[#080D1A] text-slate-100 overflow-hidden">
      {/* Modern Dark Game HUD Header */}
      <header className="shrink-0 bg-[#0F172A]/95 backdrop-blur-md border-b border-white/[0.08] px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {onExitGame && (
            <button
              type="button"
              onClick={onExitGame}
              className="min-h-[36px] px-2.5 rounded-xl border border-white/[0.1] bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">ออก</span>
            </button>
          )}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-900 border border-white/[0.08] shrink-0">
            <button
              type="button"
              onClick={() => {
                farmAudio.playSfx('tap');
                onSwitchToFarm();
              }}
              className="min-h-[32px] px-3 rounded-lg text-xs font-semibold text-slate-400 hover:text-white cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              สวนของฉัน
            </button>
            <button
              type="button"
              className="min-h-[32px] px-3 rounded-lg text-xs font-semibold bg-emerald-600 text-white shadow-sm whitespace-nowrap shrink-0"
            >
              เมืองจำลอง
            </button>
          </div>
          <div className="hidden xl:flex items-center gap-2 text-xs text-slate-400 min-w-0 pl-1">
            <span className="font-semibold text-white truncate">
              {careerRankTitle} ({activeCareer.nameTh} Lv.{cityState.careerLevel})
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-amber-300 tabular-nums">{prestigeRank.titleTh}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">วันที่ {cityState.day}</span>
          </div>
        </div>

        {/* Live Vitals & Wallet Strip */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs tabular-nums">
          <span className="font-bold text-amber-300 inline-flex items-center gap-1">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            {farmState.coins.toLocaleString()}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-semibold text-teal-300 inline-flex items-center gap-1" title="เงินฝากธนาคาร">
            <Landmark className="w-3.5 h-3.5 text-teal-400" />
            {cityState.bankSavings.toLocaleString()}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span
            className={`font-semibold inline-flex items-center gap-1 ${
              cityState.health < 45 || cityState.illness !== 'none' ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            <HeartPulse className="w-3.5 h-3.5" />
            {cityState.health}/100
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="font-semibold text-cyan-300 inline-flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" />
            {cityState.energy}/{maxEnergy}
          </span>
          {cityState.wantedLevel > 0 && (
            <>
              <span className="text-slate-600" aria-hidden="true">·</span>
              <span className="font-semibold text-rose-400 inline-flex items-center gap-0.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                {cityState.wantedLevel}★
              </span>
            </>
          )}

          <button
            type="button"
            onClick={() => runAction(cycleCityTimeOfDay(cityState), 'tap')}
            title={`เวลา: ${currentTimeMeta.nameTh} · สภาพอากาศ: ${currentWeatherMeta.nameTh}`}
            className="min-h-[34px] px-3 rounded-xl border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
          >
            {cityState.timeOfDay === 'night' ? (
              <Moon className="w-3.5 h-3.5 text-indigo-300" />
            ) : cityState.timeOfDay === 'evening' ? (
              <Sunset className="w-3.5 h-3.5 text-orange-300" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{currentTimeMeta.nameTh.split(' ')[0]}</span>
            <span className="text-slate-500" aria-hidden="true">·</span>
            {cityState.weather === 'rain' ? (
              <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            ) : cityState.weather === 'breeze' ? (
              <Wind className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span className="hidden md:inline">{currentWeatherMeta.nameTh}</span>
          </button>

          <button
            type="button"
            onClick={() => setAmbienceOn((v) => !v)}
            title={ambienceOn ? 'ปิดเสียงบรรยากาศเมือง' : 'เปิดเสียงบรรยากาศเมือง'}
            className={`min-h-[34px] w-[34px] rounded-xl border inline-flex items-center justify-center cursor-pointer shrink-0 transition ${
              ambienceOn
                ? 'bg-emerald-600/25 border-emerald-400/50 text-emerald-300'
                : 'bg-slate-900 border-white/[0.1] text-slate-400 hover:text-white'
            }`}
          >
            {ambienceOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowQuestsDrawer((v) => !v)}
            className={`min-h-[34px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
              readyQuestCount > 0
                ? 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400/60 text-white'
                : 'bg-slate-900 hover:bg-slate-800 border-white/[0.1] text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>ภารกิจ{readyQuestCount > 0 ? ` (${readyQuestCount})` : ''}</span>
          </button>

          <button
            type="button"
            onClick={() => runAction(advanceCityDay(cityState, farmState.coins), 'build')}
            className="min-h-[34px] px-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 shadow-sm transition"
          >
            <Sun className="w-3.5 h-3.5" />
            <span>ขึ้นวันใหม่</span>
          </button>
        </div>
      </header>

      {/* Collapsible Daily Quests Drawer */}
      {showQuestsDrawer && (
        <section className="shrink-0 bg-slate-900/95 border-b border-white/[0.08] px-4 py-3">
          <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CITY_DAILY_QUESTS.map((q) => {
              const progress = Math.min(q.target, getCityDailyQuestProgress(cityState, q.id));
              const claimed = cityState.claimedDailyQuests.includes(q.id);
              const ready = progress >= q.target && !claimed;
              return (
                <div
                  key={q.id}
                  className="p-3 rounded-xl bg-slate-950/75 border border-white/[0.08] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{q.titleTh}</p>
                    <p className="text-[11px] text-slate-400 tabular-nums">
                      {progress}/{q.target} · +{q.rewardCoins} เหรียญ · +{q.rewardXp} XP
                      {q.rewardGems > 0 ? ` · +${q.rewardGems} 💎` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {!claimed && (
                      <button
                        type="button"
                        onClick={() => {
                          farmAudio.playSfx('open');
                          setActiveDistrict(q.targetDistrict);
                          setShowQuestsDrawer(false);
                        }}
                        className="min-h-[30px] px-2.5 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ไปสถานที่
                      </button>
                    )}
                    {claimed ? (
                      <span className="text-xs font-semibold text-emerald-400 inline-flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" /> รับแล้ว
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => runAction(claimCityQuestReward(cityState, q.id), 'coin')}
                        className="min-h-[30px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        รับรางวัล
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-500 tabular-nums shrink-0">กำลังทำ</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Critical Status Strip (Jail / Illness / Debt) */}
      {(cityState.jailDaysRemaining > 0 || cityState.illness !== 'none' || totalLoanDebt > 0) && (
        <div className="shrink-0 bg-rose-950/50 border-b border-rose-500/25 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-3 text-rose-100 font-medium">
            {cityState.jailDaysRemaining > 0 && (
              <span className="text-rose-300 font-semibold tabular-nums">
                ถูกคุมขังที่สถานีตำรวจเหลือ {cityState.jailDaysRemaining} วัน
              </span>
            )}
            {cityState.illness !== 'none' && (
              <span className="text-amber-200 font-semibold">
                กำลังป่วย: {illnessInfo.nameTh} (ลดรายได้ -{illnessInfo.workPenaltyPct}%)
              </span>
            )}
            {totalLoanDebt > 0 && (
              <span className="text-cyan-200 tabular-nums">
                หนี้ธนาคาร: {totalLoanDebt.toLocaleString()} เหรียญ · เครดิต {cityState.creditScore}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {cityState.jailDaysRemaining > 0 && (
              <button
                type="button"
                onClick={() => setActiveDistrict('police')}
                className="text-xs font-semibold text-cyan-300 hover:underline cursor-pointer whitespace-nowrap"
              >
                ไปประกันตัว
              </button>
            )}
            {cityState.illness !== 'none' && (
              <button
                type="button"
                onClick={() => setActiveDistrict('hospital')}
                className="text-xs font-semibold text-rose-300 hover:underline cursor-pointer whitespace-nowrap"
              >
                ไปรักษาที่โรงพยาบาล
              </button>
            )}
          </div>
        </div>
      )}

      {/* District Quick-Jump Navigation */}
      <nav
        aria-label="เขตต่างๆ ในเมืองจำลอง"
        className="shrink-0 bg-[#0F172A] border-b border-white/[0.08] px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        <button
          type="button"
          onClick={() => {
            farmAudio.playSfx('tap');
            setActiveDistrict('overview');
          }}
          className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
            activeDistrict === 'overview'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 border border-white/[0.06] text-slate-300 hover:text-white hover:bg-slate-800'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>แผนที่เมือง</span>
        </button>
        {CITY_DISTRICTS_META.map((dist) => {
          const active = activeDistrict === dist.id;
          const visitorsCount = cityState.citizens.filter((c) => c.location === dist.id).length;
          return (
            <button
              key={dist.id}
              type="button"
              onClick={() => {
                farmAudio.playSfx('tap');
                setActiveDistrict(dist.id);
              }}
              className={`min-h-[34px] px-3 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition ${
                active
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 border border-white/[0.06] text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <DistrictIcon district={dist.id} className="w-3.5 h-3.5" />
              <span>{dist.nameTh.split(' ')[0]}</span>
              {visitorsCount > 0 && (
                <span className={`text-[10px] tabular-nums ${active ? 'text-amber-300' : 'text-slate-400'}`}>
                  {visitorsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Floating Reward Popups */}
      {floatingPopups.length > 0 && (
        <div className="fixed top-20 right-5 z-50 pointer-events-none flex flex-col items-end gap-1.5">
          {floatingPopups.map((pop) => (
            <div
              key={pop.id}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold shadow-lg tabular-nums backdrop-blur-md transition-all animate-bounce ${
                pop.tone === 'coin'
                  ? 'bg-amber-950/90 border-amber-400/60 text-amber-300'
                  : pop.tone === 'gem'
                    ? 'bg-fuchsia-950/90 border-fuchsia-400/60 text-fuchsia-200'
                    : 'bg-emerald-950/90 border-emerald-400/60 text-emerald-200'
              }`}
            >
              {pop.text}
            </div>
          ))}
        </div>
      )}

      {/* Main Scrollable Viewport */}
      <main className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Season, Weather & Breaking News Strip */}
          <div className="rounded-xl bg-slate-900/75 border border-white/[0.08] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0 text-slate-200">
              <Newspaper className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">{breakingNews} · สภาพอากาศ: {currentWeatherMeta.effectTh}</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] tabular-nums shrink-0">
              <span className="text-slate-400">
                ค่าครองชีพ -{dailyLivingBill}/วัน
                {cityState.roommateNameTh ? ` (รูมเมท ${cityState.roommateNameTh})` : ''}
                {dailyRealEstateRent > 0 ? ` · ค่าเช่า +${dailyRealEstateRent}/วัน` : ''}
              </span>
              {readyAchievementCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveDistrict('community');
                    setCommunitySubTab('achievements');
                  }}
                  className="text-amber-300 font-semibold hover:underline cursor-pointer whitespace-nowrap"
                >
                  เคลมเหรียญตรา ({readyAchievementCount})
                </button>
              )}
            </div>
          </div>

          {/* Town Festival Event Banner */}
          {activeFestival && (
            <section className="rounded-2xl bg-gradient-to-r from-amber-950/75 via-slate-900 to-fuchsia-950/70 border border-amber-400/40 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: activeFestival.accentHex }}
                >
                  <PartyPopper className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-amber-300">เทศกาลเมืองประจำวันที่ {cityState.day}</p>
                  <h3 className="text-sm font-bold text-white truncate">{activeFestival.titleTh}</h3>
                  <p className="text-xs text-slate-300">
                    {activeFestival.descTh} (สุทธิ +{activeFestival.rewardCoins - activeFestival.entryCostCoins} เหรียญ · +{activeFestival.rewardGems} 💎)
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={cityState.festivalParticipatedDay === cityState.day}
                onClick={() => runAction(participateCityFestival(cityState, farmState.coins), 'gift')}
                className="min-h-[36px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                {cityState.festivalParticipatedDay === cityState.day ? 'เข้าร่วมแล้ววันนี้' : `ร่วมงาน (${activeFestival.entryCostCoins} เหรียญ)`}
              </button>
            </section>
          )}

          {/* Interactive Random Life Event Banner */}
          {cityState.activeEvent && (
            <section className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-emerald-950/70 border border-indigo-400/35 p-4 sm:p-5 space-y-3 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold text-amber-300">
                    ข่าวด่วนประจำวันที่ {cityState.day} · {cityState.activeEvent.categoryTh}
                  </p>
                  <h3 className="text-base font-bold text-white mt-0.5">{cityState.activeEvent.titleTh}</h3>
                </div>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{cityState.activeEvent.descTh}</p>
              <div className="flex flex-wrap gap-2">
                {cityState.activeEvent.options.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => runAction(resolveCityEventChoice(cityState, opt.id, farmState.coins), 'coin')}
                    className="min-h-[38px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-left transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-white">{opt.labelTh}</p>
                    <p className="text-[11px] text-slate-300">{opt.hintTh}</p>
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeDistrict === 'overview' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Interactive Isometric City Illustration Map */}
              <section className="lg:col-span-8 rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base sm:text-lg font-bold text-white tracking-tight">
                      แผนที่เมืองจำลองชุมชน (เดินสำรวจด้วยปุ่มทิศทาง / แตะพื้นถนน)
                    </h2>
                    <p className="text-xs text-slate-400">
                      บังคับตัวละครด้วยปุ่ม WASD / ลูกศร หรือแตะถนนเพื่อเดิน/ขับ {currentVehicle.nameTh} ไปตามอาคาร
                    </p>
                  </div>
                  <div className="text-xs text-slate-300 tabular-nums">
                    ความมั่งคั่งสุทธิ {netWorth.toLocaleString()} · ความสุข {cityState.happiness}% · แต้มบุญ {cityState.karmaPoints}
                  </div>
                </div>

                {/* Illustrated 16:9 Town Canvas with Walkable Avatar & Positioned Interactive Landmarks */}
                <div
                  ref={mapContainerRef}
                  onClick={(e) => {
                    const rect = mapContainerRef.current?.getBoundingClientRect();
                    if (!rect) return;
                    const x = Math.max(8, Math.min(92, ((e.clientX - rect.left) / rect.width) * 100));
                    const y = Math.max(12, Math.min(88, ((e.clientY - rect.top) / rect.height) * 100));
                    setAvatarPos({ x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) });
                    farmAudio.playSfx('tap');
                  }}
                  className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-emerald-950/40 aspect-video cursor-crosshair"
                >
                  <img
                    src={townMapImg}
                    alt="แผนที่เมืองจำลองชุมชน"
                    referrerPolicy="no-referrer"
                    className={`w-full h-full object-cover select-none transition-all duration-700 ${
                      cityState.timeOfDay === 'night'
                        ? 'brightness-55 saturate-125 contrast-110'
                        : cityState.timeOfDay === 'evening'
                          ? 'brightness-85 sepia-[.18] saturate-125'
                          : cityState.weather === 'rain'
                            ? 'brightness-85 saturate-75'
                            : 'brightness-100'
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 pointer-events-none transition-colors duration-700 ${
                      cityState.timeOfDay === 'night'
                        ? 'bg-gradient-to-t from-indigo-950/75 via-slate-950/35 to-indigo-950/55'
                        : cityState.timeOfDay === 'evening'
                          ? 'bg-gradient-to-t from-slate-950/60 via-orange-500/10 to-amber-500/20'
                          : 'bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/15'
                    }`}
                  />

                  {/* Dynamic Weather Effect Layer */}
                  {cityState.weather === 'rain' && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none opacity-45"
                      style={{
                        backgroundImage:
                          'repeating-linear-gradient(108deg, rgba(147,197,253,0.45) 0px, rgba(147,197,253,0.45) 1px, transparent 1px, transparent 14px)',
                      }}
                    />
                  )}

                  {CITY_DISTRICTS_META.map((dist) => {
                    const visitors = cityState.citizens.filter((c) => c.location === dist.id);
                    const isBonus = activeCareer.specialtyDistrict === dist.id;
                    const nightLit = cityState.timeOfDay === 'night' || cityState.timeOfDay === 'evening';
                    return (
                      <button
                        key={dist.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setAvatarPos({ x: dist.mapX, y: dist.mapY });
                          farmAudio.playSfx('open');
                          setActiveDistrict(dist.id);
                        }}
                        style={{ left: `${dist.mapX}%`, top: `${dist.mapY}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 z-10"
                      >
                        <div className="flex flex-col items-center gap-1 transition-transform duration-150 group-hover:scale-105">
                          <div
                            className={`px-2 py-1 rounded-xl border shadow-lg backdrop-blur-md flex items-center gap-1.5 text-[11px] font-bold text-white whitespace-nowrap ${
                              isBonus
                                ? 'border-amber-300 bg-slate-950/90'
                                : nightLit
                                  ? 'border-amber-400/50 bg-slate-950/90 shadow-amber-500/20'
                                  : 'border-white/25 bg-slate-950/80 group-hover:bg-slate-900'
                            }`}
                          >
                            <span
                              className="w-5 h-5 rounded-lg flex items-center justify-center shrink-0"
                              style={{ backgroundColor: dist.accentHex }}
                            >
                              <DistrictIcon district={dist.id} className="w-3 h-3" />
                            </span>
                            <span className="hidden sm:inline">{dist.nameTh.split(' ')[0]}</span>
                            {visitors.length > 0 && (
                              <span className="text-[10px] text-amber-300 tabular-nums">· {visitors.length}</span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}

                  {/* Roaming Autonomous NPC Citizens with Nearby Greeting Bubbles */}
                  {roamingCitizens.map(({ citizen, x, y, nearPlayer }) => (
                    <div
                      key={`roam-${citizen.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        farmAudio.playSfx('tap');
                        runAction(interactWithCitizen(cityState, citizen.id, 'chat'), 'tap');
                      }}
                      style={{ left: `${x}%`, top: `${y}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer transition-all duration-[1700ms] ease-linear"
                    >
                      <div className="relative flex flex-col items-center">
                        {nearPlayer && (
                          <div className="mb-1 px-2 py-1 rounded-lg bg-slate-950/95 border border-cyan-400/60 text-[10px] text-cyan-200 whitespace-nowrap max-w-[170px] truncate shadow-md">
                            {citizen.nameTh.split(' ')[0]}: "{citizen.dialogueTh}"
                          </div>
                        )}
                        <div
                          className="w-6 h-6 rounded-full border border-white/60 shadow-md flex items-center justify-center text-[9px] font-bold text-white"
                          style={{ backgroundColor: citizen.avatarColor }}
                          title={`${citizen.nameTh} — คลิกเพื่อทักทาย`}
                        >
                          {citizen.nameTh.slice(0, 2)}
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Autonomous EV City Bus & Emergency Vehicles */}
                  <div
                    aria-hidden="true"
                    style={{ left: `${14 + ((trafficTick * 9) % 72)}%`, top: '48%' }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none transition-all duration-[1700ms] ease-linear"
                  >
                    <div className="px-1.5 py-0.5 rounded-lg bg-emerald-600/90 border border-emerald-300/60 text-white shadow-md flex items-center gap-1 text-[9px] font-bold whitespace-nowrap">
                      <Bus className="w-3 h-3" />
                      <span className="hidden md:inline">EV Bus</span>
                    </div>
                  </div>

                  {cityState.wantedLevel > 0 && (
                    <div
                      aria-hidden="true"
                      style={{ left: `${82 - ((trafficTick * 11) % 66)}%`, top: '66%' }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none transition-all duration-[1700ms] ease-linear"
                    >
                      <div className="px-1.5 py-0.5 rounded-lg bg-blue-700/95 border border-rose-400 text-white shadow-md flex items-center gap-1 text-[9px] font-bold whitespace-nowrap">
                        <Siren className="w-3 h-3 text-rose-300" />
                        <span>สายตรวจ</span>
                      </div>
                    </div>
                  )}

                  {(cityState.illness !== 'none' || cityState.health < 55) && (
                    <div
                      aria-hidden="true"
                      style={{ left: '72%', top: `${20 + ((trafficTick * 10) % 60)}%` }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 z-10 pointer-events-none transition-all duration-[1700ms] ease-linear"
                    >
                      <div className="px-1.5 py-0.5 rounded-lg bg-rose-600/95 border border-white/70 text-white shadow-md flex items-center gap-1 text-[9px] font-bold whitespace-nowrap">
                        <Ambulance className="w-3 h-3" />
                        <span>รถพยาบาล</span>
                      </div>
                    </div>
                  )}

                  {/* Walkable Player Avatar + Driven EV Vehicle + Pet */}
                  <div
                    style={{ left: `${avatarPos.x}%`, top: `${avatarPos.y}%` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none transition-all duration-200 ease-out"
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <div
                        className="px-2 py-1 rounded-xl border-2 border-amber-300 bg-slate-950/95 shadow-xl flex items-center gap-1 text-[11px] font-bold text-white whitespace-nowrap"
                        style={{ boxShadow: '0 4px 14px rgba(0,0,0,0.6)' }}
                      >
                        <span
                          className="w-4 h-4 rounded-full flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: activeCareer.accentColor }}
                        >
                          {cityState.vehicleId === 'ev_sports' || cityState.vehicleId === 'ev_scooter' ? (
                            <Car className="w-2.5 h-2.5" />
                          ) : cityState.vehicleId === 'ebike' ? (
                            <Bike className="w-2.5 h-2.5" />
                          ) : (
                            <Compass className="w-2.5 h-2.5" />
                          )}
                        </span>
                        <span>คุณ</span>
                        {currentPet && <PawPrint className="w-3 h-3 text-amber-300 shrink-0" />}
                      </div>
                    </div>
                  </div>

                  {/* Nearby Building Enter Prompt */}
                  {nearbyDistrict && (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-3 left-3 z-20 rounded-xl bg-slate-950/90 border border-emerald-400/50 px-3 py-2 flex items-center gap-2.5 shadow-lg"
                    >
                      <span className="text-xs text-slate-200 font-medium">
                        อยู่หน้า: <strong className="text-white">{nearbyDistrict.nameTh.split(' ')[0]}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          farmAudio.playSfx('open');
                          setActiveDistrict(nearbyDistrict.id);
                        }}
                        className="min-h-[28px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        เข้าไปข้างใน
                      </button>
                    </div>
                  )}
                </div>

                {/* Accessible Quick-Select Grid Below Map (Mobile & Accessibility Friendly) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                  {CITY_DISTRICTS_META.map((dist) => {
                    const visitors = cityState.citizens.filter((c) => c.location === dist.id);
                    return (
                      <button
                        key={dist.id}
                        type="button"
                        onClick={() => {
                          farmAudio.playSfx('open');
                          setActiveDistrict(dist.id);
                        }}
                        className="p-2.5 rounded-xl bg-slate-950/65 hover:bg-slate-800 border border-white/[0.07] text-left transition cursor-pointer flex items-center gap-2"
                      >
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center text-white shrink-0"
                          style={{ backgroundColor: dist.accentHex }}
                        >
                          <DistrictIcon district={dist.id} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-white truncate">{dist.nameTh.split(' ')[0]}</p>
                          <p className="text-[10px] text-slate-400 tabular-nums">
                            {visitors.length > 0 ? `${visitors.length} คนอยู่` : 'เปิดอยู่'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Right Column: Prestige Summary, Citizens & Event Feed */}
              <aside className="lg:col-span-4 space-y-4 flex flex-col">
                {/* Net Worth & Lifestyle Summary Card */}
                <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-indigo-300">สถานะพลเมือง</p>
                      <h3 className="text-sm font-bold text-white">{prestigeRank.titleTh}</h3>
                    </div>
                    <span className="text-xs font-bold text-amber-300 tabular-nums">
                      {netWorth.toLocaleString()} ทรัพย์สิน
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                      style={{ width: `${Math.min(100, Math.round((netWorth / prestigeRank.nextTarget) * 100))}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 truncate">
                    บ้าน: {currentHome.nameTh} · รถ: {currentVehicle.nameTh}
                  </p>
                </div>

                {/* Live Citizens Directory */}
                <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">พลเมืองในเมืองตอนนี้</h3>
                    <span className="text-xs text-slate-400 tabular-nums">{cityState.citizens.length} คน</span>
                  </div>
                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1 no-scrollbar">
                    {cityState.citizens.map((c) => {
                      const dist = CITY_DISTRICTS_META.find((d) => d.id === c.location);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            farmAudio.playSfx('tap');
                            setActiveDistrict(c.location);
                          }}
                          className="w-full text-left p-2.5 rounded-xl bg-slate-950/65 hover:bg-slate-800/80 border border-white/[0.07] transition cursor-pointer flex items-center gap-2.5"
                        >
                          <CitizenPortraitSvg citizen={c} className="w-9 h-9 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">{c.nameTh}</span>
                              <span className="text-[11px] font-semibold text-cyan-300 shrink-0">
                                {dist?.nameTh.split(' ')[0]}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">
                              มิตรภาพ {c.friendship}% · "{c.dialogueTh}"
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* City Event Log */}
                <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-2.5 flex-1">
                  <h3 className="text-sm font-bold text-white">บันทึกเหตุการณ์เมือง</h3>
                  <div className="space-y-2 max-h-[190px] overflow-y-auto pr-1 no-scrollbar">
                    {cityState.cityLog.slice(0, 8).map((entry) => (
                      <div
                        key={entry.id}
                        className="text-xs pb-2 border-b border-white/[0.06] last:border-b-0 flex items-start justify-between gap-2"
                      >
                        <span
                          className={
                            entry.tone === 'danger'
                              ? 'text-rose-300'
                              : entry.tone === 'warning'
                                ? 'text-amber-300'
                                : entry.tone === 'success'
                                  ? 'text-emerald-300'
                                  : 'text-slate-300'
                          }
                        >
                          {entry.textTh}
                        </span>
                        <span className="text-[11px] text-slate-500 tabular-nums shrink-0">วัน {entry.day}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </aside>
            </div>
          ) : (
            /* Building Interior Workspace */
            <div className="space-y-4">
              {/* Building Interior Header */}
              <div className="rounded-2xl bg-slate-900/85 border border-white/[0.08] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      farmAudio.playSfx('tap');
                      setActiveDistrict('overview');
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl border border-white/[0.1] bg-slate-950/70 hover:bg-slate-800 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>กลับแผนที่เมือง</span>
                  </button>
                  {activeDistrictMeta && (
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: activeDistrictMeta.accentHex }}
                      >
                        <DistrictIcon district={activeDistrictMeta.id} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-white truncate">{activeDistrictMeta.nameTh}</h2>
                        <p className="text-xs text-slate-400 truncate">{activeDistrictMeta.subtitleTh}</p>
                      </div>
                    </div>
                  )}
                </div>

                {activeCareer.specialtyDistrict === activeDistrict && (
                  <span className="text-xs font-semibold text-amber-300">
                    โบนัสสายอาชีพ "{activeCareer.nameTh}" ทำงานในย่านนี้
                  </span>
                )}
              </div>

              {/* Citizens Visiting This Building (With Social Chat / Hangout Actions) */}
              {citizensInCurrentDistrict.length > 0 && (
                <div className="rounded-2xl bg-slate-900/75 border border-white/[0.08] p-4 space-y-2.5">
                  <p className="text-xs font-bold text-slate-300">ผู้คนที่อยู่ในสถานที่นี้ตอนนี้</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {citizensInCurrentDistrict.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07] flex flex-col justify-between gap-2.5"
                      >
                        <div className="flex items-start gap-2.5">
                          <CitizenPortraitSvg citizen={c} className="w-10 h-10 shrink-0" />
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white truncate">{c.nameTh}</span>
                              <span className="text-[11px] text-rose-300 inline-flex items-center gap-0.5 tabular-nums shrink-0">
                                <Heart className="w-3 h-3" /> {c.friendship}%
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{c.roleTh}</p>
                            <p className="text-xs text-slate-200 pt-0.5">"{c.dialogueTh}"</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => runAction(interactWithCitizen(cityState, c.id, 'chat'), 'tap')}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>ทักทาย</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(interactWithCitizen(cityState, c.id, 'hangout'), 'gift')}
                            className="flex-1 min-h-[32px] px-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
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
                            className="min-h-[32px] px-2 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Eye className="w-3 h-3" />
                            <span>บ้าน</span>
                          </button>
                          {c.friendship >= 55 && cityState.roommateId !== c.id && (
                            <button
                              type="button"
                              onClick={() => runAction(partnerWithCitizen(cityState, c.id), 'gift')}
                              className="w-full min-h-[30px] px-2 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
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
              {activeDistrict === 'gardens' && (
                <section className="space-y-4">
                  <div className="rounded-2xl bg-slate-900/80 border border-emerald-500/30 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">สวนของคุณ: {farmState.farmName}</h3>
                      <p className="text-xs text-slate-400">
                        กลับไปปลูกผัก เลี้ยงสัตว์ ประมง และรับออเดอร์ร้านกาแฟในสวนแบบเต็มจอได้ทันที
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onSwitchToFarm}
                      className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      เปิดสวนของฉัน
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {cityState.citizens.map((citizen) => (
                      <div
                        key={citizen.id}
                        className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <CitizenPortraitSvg citizen={citizen} className="w-11 h-11 shrink-0" />
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="text-sm font-bold text-white truncate">สวนของ {citizen.nameTh}</h4>
                              <span className="text-xs font-semibold text-emerald-400 tabular-nums shrink-0">
                                Lv.{citizen.gardenLevel}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400">
                              พืชเด่น: {citizen.specialtyCrop} · มิตรภาพ {citizen.friendship}%
                            </p>
                            <p className="text-xs text-slate-300">"{citizen.dialogueTh}"</p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/[0.06]">
                          <button
                            type="button"
                            disabled={citizen.helpedToday}
                            onClick={() => runAction(visitCityGardenAction(cityState, citizen.id, 'water_help'), 'coin')}
                            className="min-h-[36px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            {citizen.helpedToday ? 'ช่วยดูแลวันนี้แล้ว' : 'ช่วยรดน้ำสวน (+เหรียญ)'}
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(visitCityGardenAction(cityState, citizen.id, 'gift_snack'), 'gift')}
                            className="min-h-[36px] px-3.5 rounded-xl border border-white/[0.12] bg-slate-950/60 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            มอบของขวัญ (+มิตรภาพ)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 2. SHOPS & CAFE */}
              {activeDistrict === 'shops' && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-8 rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-white">สินค้าในร้านค้า & คาเฟ่ชุมชน</h3>
                      {cityState.careerId === 'chef_cafe' && (
                        <span className="text-xs font-semibold text-orange-300">ส่วนลดอาชีพเชฟ -15% หมวดอาหาร</span>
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
                            className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] flex flex-col justify-between gap-2.5"
                          >
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-white">{item.nameTh}</span>
                                <span className="text-xs font-bold text-amber-300 tabular-nums">{finalPrice} เหรียญ</span>
                              </div>
                              <p className="text-[11px] text-slate-400">{item.descTh}</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => runAction(buyShopItem(cityState, item.id, 1, farmState.coins), 'coin')}
                                className="flex-1 min-h-[34px] px-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                ซื้อ 1 ชิ้น
                              </button>
                              <button
                                type="button"
                                onClick={() => runAction(buyShopItem(cityState, item.id, 3, farmState.coins), 'coin')}
                                className="min-h-[34px] px-3 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                ×3
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-4 rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">กระเป๋าเสบียงของคุณ</h3>
                    <div className="space-y-2">
                      {CITY_SHOP_ITEMS.map((item) => {
                        const owned = cityState.bag[item.id] || 0;
                        return (
                          <div
                            key={item.id}
                            className="p-2.5 rounded-xl bg-slate-950/65 border border-white/[0.07] flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{item.nameTh}</p>
                              <p className="text-[11px] text-slate-400 tabular-nums">คงเหลือ {owned} ชิ้น</p>
                            </div>
                            <button
                              type="button"
                              disabled={owned <= 0}
                              onClick={() => runAction(useInventoryItem(cityState, item.id), 'tap')}
                              className="min-h-[32px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                            >
                              ใช้งาน
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}

              {/* 3. COMPANY & WORK */}
              {activeDistrict === 'company' && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">เข้าทำงานประจำวันตามสายอาชีพ</h3>
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-1.5 text-xs">
                      <p className="font-bold text-white">
                        อาชีพปัจจุบัน: {activeCareer.nameTh} (Lv.{cityState.careerLevel})
                      </p>
                      <p className="text-slate-300 tabular-nums">
                        ค่าตอบแทนพื้นฐาน {activeCareer.baseSalary} เหรียญ/กะ · ใช้พลังงาน{' '}
                        {getWorkEnergyCost(cityState, activeCareer.energyCost)}
                      </p>
                      <p className="text-cyan-300">{activeCareer.perkTh}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowJobMiniGame(true)}
                        className="min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        เข้ากะมินิเกม (โบนัส ×1.8)
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(workCareerShift(cityState, farmState.coins), 'coin')}
                        className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ลงเวลาด่วน (+เงินเดือน)
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveDistrict('job_board')}
                        className="min-h-[40px] px-4 rounded-xl border border-white/[0.12] bg-slate-950/60 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        เปิดกระดานสมัครงาน
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">
                      {cityState.company.founded ? `บริษัทของฉัน: ${cityState.company.name}` : 'ก่อตั้งบริษัทส่วนตัว'}
                    </h3>
                    {!cityState.company.founded ? (
                      <div className="space-y-3">
                        <p className="text-xs text-slate-300">
                          จดทะเบียนธุรกิจของคุณเองเพื่อรับกำไรปันผลอัตโนมัติทุกวัน (500 เหรียญ · ลด 15% สำหรับ CEO)
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            maxLength={40}
                            value={companyNameDraft}
                            onChange={(e) => setCompanyNameDraft(e.target.value)}
                            placeholder="ตั้งชื่อบริษัทของคุณ..."
                            className="flex-1 min-h-[38px] px-3 rounded-xl border border-white/[0.12] bg-slate-950 text-white text-xs"
                          />
                          <button
                            type="button"
                            onClick={() => runAction(foundOrUpgradeCompany(cityState, farmState.coins, companyNameDraft), 'build')}
                            className="min-h-[38px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            ก่อตั้งบริษัท
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                            <p className="text-slate-400">ระดับบริษัท</p>
                            <p className="font-bold text-white mt-0.5">Lv.{cityState.company.level}/5</p>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                            <p className="text-slate-400">พนักงาน</p>
                            <p className="font-bold text-white mt-0.5">
                              {cityState.company.staffCount}/{cityState.company.level * 3} คน
                            </p>
                          </div>
                          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-white/[0.07]">
                            <p className="text-slate-400">กำไร/วัน</p>
                            <p className="font-bold text-emerald-400 mt-0.5">+{cityState.company.dailyBaseProfit}</p>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => runAction(foundOrUpgradeCompany(cityState, farmState.coins), 'build')}
                            className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            {cityState.company.level >= 5 ? 'ระดับสูงสุดแล้ว' : `อัปเกรดบริษัทเป็น Lv.${cityState.company.level + 1}`}
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(hireCompanyStaff(cityState, farmState.coins), 'coin')}
                            className="min-h-[38px] px-3.5 rounded-xl border border-white/[0.12] bg-slate-950/60 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            จ้างพนักงานเพิ่ม (220 เหรียญ)
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 4. CENTRAL MARKET (SPARKLINES, FARM GOODS & LOTTERY) */}
              {activeDistrict === 'market' && (
                <section className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">ตลาดกลางเมือง & กระดานราคาโภคภัณฑ์</h3>
                      <p className="text-xs text-slate-400">
                        ดูแนวโน้มกราฟราคารายวัน ซื้อต่ำขายสูง ขายผลผลิตจากฟาร์ม หรือเสี่ยงโชคสลากชุมชน
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runAction(playCommunityLottery(cityState, farmState.coins), 'coin')}
                        className="min-h-[36px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        <span>สลากชุมชน (50 เหรียญ)</span>
                      </button>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-white/[0.08]">
                        <button
                          type="button"
                          onClick={() => setMarketSubTab('commodities')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            marketSubTab === 'commodities' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          โภคภัณฑ์ตลาด
                        </button>
                        <button
                          type="button"
                          onClick={() => setMarketSubTab('farm_goods')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            marketSubTab === 'farm_goods' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          ขายผลผลิตฟาร์ม ({ownedFarmCrops.length + ownedFarmProducts.length})
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Night Market Special Section (Active in Evening / Night) */}
                  <div
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      currentTimeMeta.nightMarketOpen
                        ? 'border-orange-400/50 bg-gradient-to-r from-orange-950/60 via-slate-950 to-indigo-950/60'
                        : 'border-white/[0.08] bg-slate-950/55'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-orange-300 inline-flex items-center gap-1.5">
                          <Moon className="w-3.5 h-3.5" />
                          <span>ตลาดนัดกลางคืน (Night Market)</span>
                        </p>
                        <p className="text-[11px] text-slate-300">
                          {currentTimeMeta.nightMarketOpen
                            ? 'เปิดร้านแล้ว! ซื้อเมนูสตรีทฟู้ดราคาพิเศษเพิ่มพลังงานและลดความเครียดทันที'
                            : 'เปิดบริการช่วงยามเย็นและกลางคืน กดปุ่มเวลาด้านบนเพื่อแวะมาช้อปยามค่ำได้'}
                        </p>
                      </div>
                      {!currentTimeMeta.nightMarketOpen && (
                        <button
                          type="button"
                          onClick={() => runAction(cycleCityTimeOfDay(cityState), 'tap')}
                          className="min-h-[30px] px-3 rounded-lg bg-orange-600 hover:bg-orange-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                            className="p-3 rounded-xl bg-slate-900/90 border border-orange-400/25 flex flex-col justify-between gap-2"
                          >
                            <div>
                              <p className="text-xs font-bold text-white">{nm.titleTh}</p>
                              <p className="text-[11px] text-slate-300 mt-0.5">{nm.descTh}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => runAction(buyNightMarketSpecial(cityState, nm.id, farmState.coins), 'coin')}
                              className="w-full min-h-[32px] rounded-lg bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-bold cursor-pointer tabular-nums"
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
                            className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-3"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-white truncate">{item.nameTh}</p>
                                <p className="text-[11px] text-slate-400 tabular-nums">
                                  {item.categoryTh} · ถือครอง {held} {item.unitTh}
                                </p>
                              </div>
                              <MarketSparkline points={history} positive={diffPct >= 0} />
                              <div className="text-right tabular-nums shrink-0">
                                <p className="text-sm font-bold text-amber-300">{price} เหรียญ</p>
                                <p
                                  className={`text-[11px] font-semibold inline-flex items-center gap-0.5 ${
                                    diffPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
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
                                onClick={() => runAction(tradeMarketCommodity(cityState, 'buy', item.id, 1, farmState.coins), 'coin')}
                                className="flex-1 min-h-[34px] rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                ซื้อ 1
                              </button>
                              <button
                                type="button"
                                onClick={() => runAction(tradeMarketCommodity(cityState, 'buy', item.id, 5, farmState.coins), 'coin')}
                                className="min-h-[34px] px-3 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                ซื้อ 5
                              </button>
                              <button
                                type="button"
                                disabled={held <= 0}
                                onClick={() => runAction(tradeMarketCommodity(cityState, 'sell', item.id, 1, farmState.coins), 'coin')}
                                className="flex-1 min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                ขาย 1
                              </button>
                              <button
                                type="button"
                                disabled={held <= 0}
                                onClick={() => runAction(tradeMarketCommodity(cityState, 'sell', item.id, held, farmState.coins), 'coin')}
                                className="min-h-[34px] px-3 rounded-lg border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/10 disabled:border-white/[0.06] disabled:text-slate-500 text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                        <div className="p-6 text-center rounded-xl border border-dashed border-white/[0.15] text-xs text-slate-400">
                          ยังไม่มีผลผลิตหรือสินค้าแปรรูปในยุ้งฉาง ลองแวะกลับสวนเพื่อปลูกผักหรือทำเมนูคาเฟ่ก่อนนะ
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          {ownedFarmCrops.map((crop) => {
                            const qty = farmState.barn[crop.id] || 0;
                            const mult = getCityMarketDemandMultiplier(cityState, crop.id);
                            const unitPrice = Math.max(10, Math.round(crop.sellPrice * mult));
                            return (
                              <div key={crop.id} className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white">{crop.nameTh}</span>
                                  <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                                    {unitPrice} เหรียญ (×{mult})
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 tabular-nums">ในยุ้งฉาง: {qty}</p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    runAction(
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
                                  className="w-full min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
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
                              <div key={prod.id} className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-bold text-white">{prod.nameTh}</span>
                                  <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                                    {unitPrice} เหรียญ (×{mult})
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 tabular-nums">ในคลังสินค้า: {qty}</p>
                                <button
                                  type="button"
                                  onClick={() =>
                                    runAction(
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
                                  className="w-full min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                                >
                                  ขาย 1 ชิ้น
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

              {/* 5. LIFESTYLE: HOMES, EV VEHICLES, REAL ESTATE, FURNITURE & PETS */}
              {activeDistrict === 'lifestyle' && (
                <section className="space-y-4">
                  <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-slate-900 min-h-[160px] flex flex-col justify-end">
                    <img
                      src={villaBannerImg}
                      alt="บ้านพักและยานพาหนะสมัยใหม่"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover opacity-50"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/65 to-transparent"
                    />
                    <div className="relative z-10 p-4 sm:p-5 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-violet-300">
                          {currentSeason.nameTh} · Lifestyle & Passive Wealth
                        </p>
                        <h3 className="text-lg font-bold text-white">
                          บ้านพัก EV · อสังหาฯ ปล่อยเช่า & สัตว์เลี้ยงคู่ใจ
                        </h3>
                        <p className="text-xs text-slate-300">
                          พลังงานสูงสุด {maxEnergy} · ค่าครองชีพ -{dailyLivingBill}/วัน · ค่าเช่าอสังหาฯ +{dailyRealEstateRent}/วัน
                        </p>
                      </div>
                      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/90 border border-white/[0.12] shrink-0">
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
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              lifestyleSubTab === tab.id
                                ? 'bg-violet-600 text-white'
                                : 'text-slate-300 hover:text-white'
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
                      <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                        <h4 className="text-sm font-bold text-white inline-flex items-center gap-2">
                          <Home className="w-4 h-4 text-violet-400" />
                          <span>เลือกบ้านพักอาศัย</span>
                        </h4>
                        <div className="space-y-2.5">
                          {HOME_TIERS.map((home) => {
                            const owned = cityState.homeId === home.id;
                            return (
                              <div
                                key={home.id}
                                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                                  owned
                                    ? 'border-violet-400/60 bg-violet-950/40'
                                    : 'border-white/[0.07] bg-slate-950/65'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-white">{home.nameTh}</p>
                                  <p className="text-[11px] text-slate-400">{home.descTh}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => runAction(buyCityHome(cityState, home.id, farmState.coins), 'build')}
                                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    owned
                                      ? 'bg-violet-600 text-white cursor-default'
                                      : 'bg-slate-800 hover:bg-slate-700 text-white'
                                  }`}
                                >
                                  {owned ? 'พักอาศัยอยู่' : `${home.priceCoins.toLocaleString()} เหรียญ`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                        <h4 className="text-sm font-bold text-white inline-flex items-center gap-2">
                          <Car className="w-4 h-4 text-cyan-400" />
                          <span>เลือกยานพาหนะประจำตัว</span>
                        </h4>
                        <div className="space-y-2.5">
                          {VEHICLE_TIERS.map((veh) => {
                            const owned = cityState.vehicleId === veh.id;
                            return (
                              <div
                                key={veh.id}
                                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                                  owned
                                    ? 'border-cyan-400/60 bg-cyan-950/40'
                                    : 'border-white/[0.07] bg-slate-950/65'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-white">{veh.nameTh}</p>
                                  <p className="text-[11px] text-slate-400">{veh.descTh}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => runAction(buyCityVehicle(cityState, veh.id, farmState.coins), 'build')}
                                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    owned
                                      ? 'bg-cyan-600 text-white cursor-default'
                                      : 'bg-slate-800 hover:bg-slate-700 text-white'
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
                      <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <h4 className="text-sm font-bold text-white">ซื้ออสังหาริมทรัพย์ปล่อยเช่า (Passive Income)</h4>
                          <span className="text-xs font-semibold text-emerald-400 tabular-nums">
                            +{dailyRealEstateRent} เหรียญ/วัน
                          </span>
                        </div>
                        <div className="space-y-2.5">
                          {CITY_REAL_ESTATE.map((prop) => {
                            const owned = (cityState.ownedProperties || []).includes(prop.id);
                            return (
                              <div
                                key={prop.id}
                                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                                  owned
                                    ? 'border-emerald-400/60 bg-emerald-950/35'
                                    : 'border-white/[0.07] bg-slate-950/65'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-white">{prop.nameTh}</p>
                                  <p className="text-[11px] text-slate-400">{prop.descTh}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => runAction(buyRealEstateProperty(cityState, prop.id, farmState.coins), 'build')}
                                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    owned
                                      ? 'bg-emerald-600 text-white cursor-default'
                                      : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                  }`}
                                >
                                  {owned ? 'รับค่าเช่าอยู่' : `${prop.priceCoins.toLocaleString()} เหรียญ`}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                        <h4 className="text-sm font-bold text-white">ตกแต่งบ้านด้วยเฟอร์นิเจอร์เสริมพลัง</h4>
                        <div className="space-y-2.5">
                          {CITY_FURNITURE.map((furn) => {
                            const owned = (cityState.ownedFurniture || []).includes(furn.id);
                            return (
                              <div
                                key={furn.id}
                                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                                  owned
                                    ? 'border-amber-400/60 bg-amber-950/30'
                                    : 'border-white/[0.07] bg-slate-950/65'
                                }`}
                              >
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-white">{furn.nameTh}</p>
                                  <p className="text-[11px] text-slate-400">{furn.descTh}</p>
                                </div>
                                <button
                                  type="button"
                                  disabled={owned}
                                  onClick={() => runAction(buyCityFurniture(cityState, furn.id, farmState.coins), 'build')}
                                  className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                    owned
                                      ? 'bg-amber-500 text-slate-950 font-bold cursor-default'
                                      : 'bg-slate-800 hover:bg-slate-700 text-white'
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
                        <div className="rounded-2xl bg-slate-900/80 border border-amber-400/40 p-4 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0"
                              style={{ backgroundColor: currentPet.accentHex }}
                            >
                              <PawPrint className="w-5 h-5" />
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white">
                                คู่หูของคุณ: {currentPet.nameTh} ({currentPet.speciesTh})
                              </h4>
                              <p className="text-xs text-slate-300 tabular-nums">
                                เพิ่ม Max Energy +{currentPet.maxEnergyBonus} · โบนัสเล่นประจำวัน +{currentPet.dailyWorkBonusCoins} เหรียญ
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={cityState.petInteractedToday}
                            onClick={() => runAction(interactWithCityPet(cityState), 'gift')}
                            className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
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
                              className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                                owned
                                  ? 'border-amber-400/60 bg-amber-950/30'
                                  : 'border-white/[0.08] bg-slate-900/80'
                              }`}
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                                  style={{ backgroundColor: pet.accentHex }}
                                >
                                  <PawPrint className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white">{pet.nameTh}</p>
                                  <p className="text-[11px] text-slate-400">{pet.speciesTh}</p>
                                  <p className="text-[11px] text-slate-300 mt-1">{pet.descTh}</p>
                                </div>
                              </div>
                              <button
                                type="button"
                                disabled={owned}
                                onClick={() => runAction(adoptCityPet(cityState, pet.id, farmState.coins), 'gift')}
                                className={`min-h-[34px] px-3.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                  owned
                                    ? 'bg-amber-500 text-slate-950 font-bold cursor-default'
                                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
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

              {/* 5B. COMMUNITY PLAZA: LEADERBOARD, P2P MARKET, GIFTING & ACHIEVEMENTS */}
              {activeDistrict === 'community' && (
                <section className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-white">จัตุรัสชุมชน · อันดับเมือง ตลาดเพื่อน & เหรียญตรา</h3>
                      <p className="text-xs text-slate-400">
                        เทียบอันดับความมั่งคั่งกับเพื่อนในโรงเรียน แลกเปลี่ยนสินค้า P2P ส่งของขวัญ และรับรางวัลเหรียญตรา
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950 border border-white/[0.08]">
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
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            communitySubTab === tab.id
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* School-Wide Co-op Goal Card */}
                  <div className="p-3.5 rounded-xl bg-gradient-to-r from-indigo-950/60 to-emerald-950/50 border border-indigo-400/35 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-semibold text-indigo-300">
                          เป้าหมายรวมพลังทั้งโรงเรียน · รอบที่ {coopGoal.cycle}
                        </p>
                        <h4 className="text-xs sm:text-sm font-bold text-white">{coopGoal.titleTh}</h4>
                      </div>
                      <span className="text-xs font-bold text-emerald-300 tabular-nums">
                        {coopGoal.currentActions}/{coopGoal.targetActions} ครั้ง
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.round((coopGoal.currentActions / Math.max(1, coopGoal.targetActions)) * 100))}%`,
                        }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-300">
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
                              runAction(out.result, 'gift');
                            }}
                            className="min-h-[32px] px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            ร่วมสมทบ 30 เหรียญ (+8 แต้มบุญ)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              const out = claimCityCoopReward(cityState);
                              setCoopGoal(out.goal);
                              runAction(out.result, 'coin');
                            }}
                            className="min-h-[32px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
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
                          className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                            entry.isCurrentUser
                              ? 'border-emerald-400/60 bg-emerald-950/35'
                              : 'border-white/[0.07] bg-slate-950/65'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                                idx === 0
                                  ? 'bg-amber-500 text-slate-950'
                                  : idx === 1
                                    ? 'bg-slate-300 text-slate-950'
                                    : idx === 2
                                      ? 'bg-orange-600 text-white'
                                      : 'bg-slate-800 text-slate-300'
                              }`}
                            >
                              {idx === 0 ? <Crown className="w-3.5 h-3.5" /> : `#${idx + 1}`}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {entry.nameTh} {entry.isCurrentUser ? '(คุณ)' : ''}
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                {entry.careerNameTh} · {entry.rankTitleTh} · เครดิต {entry.creditScore}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 tabular-nums">
                            <span className="text-xs font-bold text-amber-300">
                              {entry.netWorth.toLocaleString()} เหรียญ
                            </span>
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
                              className="min-h-[30px] px-2.5 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-cyan-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                            >
                              <Eye className="w-3 h-3" />
                              <span>เยี่ยมชมบ้าน</span>
                            </button>
                            {!entry.isCurrentUser && (
                              <button
                                type="button"
                                onClick={() =>
                                  runAction(
                                    sendCoinGiftToClassmate(cityState, entry.nameTh, 50, farmState.coins),
                                    'gift'
                                  )
                                }
                                className="min-h-[30px] px-2.5 rounded-lg border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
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
                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <Radio className="w-4 h-4 text-emerald-400" />
                        <span>ฟีดเหตุการณ์สดของเพื่อนร่วมโรงเรียนและชาวเมือง</span>
                      </div>
                      <div className="space-y-2">
                        {socialFeed.map((item) => (
                          <div
                            key={item.id}
                            className="p-3 rounded-xl bg-slate-950/70 border border-white/[0.07] flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white">
                                {item.authorNameTh}{' '}
                                <span className="font-normal text-slate-400">· {item.careerNameTh}</span>
                              </p>
                              <p className="text-xs text-slate-300 mt-0.5">{item.textTh}</p>
                            </div>
                            <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                              วัน {item.day}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {communitySubTab === 'p2p' && (
                    <div className="space-y-4">
                      <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.08] flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          maxLength={48}
                          value={p2pTitleDraft}
                          onChange={(e) => setP2pTitleDraft(e.target.value)}
                          placeholder="ลงประกาศขายสินค้า/บริการให้เพื่อนในโรงเรียน (เช่น ช่อดอกอัญชันพรีเมียม)"
                          className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-xl border border-white/[0.12] bg-slate-900 text-white text-xs"
                        />
                        <input
                          type="number"
                          min={10}
                          max={10000}
                          value={p2pPriceDraft}
                          onChange={(e) => setP2pPriceDraft(e.target.value)}
                          className="w-24 min-h-[38px] px-3 rounded-xl border border-white/[0.12] bg-slate-900 text-white text-xs tabular-nums"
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
                          className="min-h-[38px] px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          ลงประกาศขาย
                        </button>
                      </div>

                      {p2pListings.length === 0 ? (
                        <div className="p-6 text-center rounded-xl border border-dashed border-white/[0.15] text-xs text-slate-400">
                          ยังไม่มีประกาศขายของเพื่อนในตลาด P2P ลองลงขายชิ้นแรกดูสิ!
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {p2pListings.map((item) => {
                            const isMine = item.sellerUserId === cityState.userId;
                            return (
                              <div
                                key={item.id}
                                className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.08] flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-white truncate">{item.itemTitleTh}</p>
                                  <p className="text-[11px] text-slate-400 truncate">
                                    ผู้ขาย: {item.sellerNameTh} · {item.categoryTh}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  disabled={isMine}
                                  onClick={() => {
                                    const bought = buyCityP2PListing(cityState, item.id, farmState.coins);
                                    setP2pListings(bought.listings);
                                    runAction(bought.result, 'coin');
                                  }}
                                  className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                                    isMine
                                      ? 'bg-slate-800 text-slate-400 cursor-default'
                                      : 'bg-emerald-600 hover:bg-emerald-500 text-white'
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
                            className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                              claimed
                                ? 'border-emerald-400/40 bg-emerald-950/25'
                                : 'border-white/[0.08] bg-slate-950/65'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <Trophy className={`w-4 h-4 shrink-0 ${claimed || ready ? 'text-amber-400' : 'text-slate-500'}`} />
                                <p className="text-xs font-bold text-white truncate">{ach.titleTh}</p>
                              </div>
                              <p className="text-[11px] text-slate-400">{ach.descTh}</p>
                              <p className="text-[11px] text-amber-300 tabular-nums">
                                ความคืบหน้า {progress}/{ach.target} · รางวัล +{ach.rewardCoins} เหรียญ · +{ach.rewardGems} 💎
                              </p>
                            </div>
                            {claimed ? (
                              <span className="text-xs font-semibold text-emerald-400 shrink-0">รับแล้ว</span>
                            ) : ready ? (
                              <button
                                type="button"
                                onClick={() => runAction(claimCityAchievement(cityState, ach.id), 'coin')}
                                className="min-h-[34px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                เคลมรางวัล
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500 shrink-0">กำลังสะสม</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* 6. CENTRAL BANK */}
              {activeDistrict === 'bank' && (
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-5 rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-white">บัญชีออมทรัพย์ & แลกเพชร</h3>
                      <p className="text-xs text-slate-400 tabular-nums">
                        ยอดเงินฝาก: {cityState.bankSavings.toLocaleString()} เหรียญ · ดอกเบี้ย{' '}
                        {cityState.careerId === 'banker_finance' ? '3.5%' : '2%'}/วัน
                      </p>
                    </div>
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-slate-300">จำนวนเงินฝาก-ถอน</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={bankAmountDraft}
                          onChange={(e) => setBankAmountDraft(e.target.value)}
                          className="w-32 min-h-[38px] px-3 rounded-xl border border-white/[0.12] bg-slate-950 text-white text-xs tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => runAction(bankDeposit(cityState, Number(bankAmountDraft), farmState.coins), 'coin')}
                          className="min-h-[38px] px-3 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          ฝากเงิน
                        </button>
                        <button
                          type="button"
                          onClick={() => runAction(bankWithdraw(cityState, Number(bankAmountDraft)), 'coin')}
                          className="min-h-[38px] px-3 rounded-xl border border-white/[0.12] bg-slate-950/70 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          ถอนเงิน
                        </button>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                      <div className="text-xs">
                        <p className="font-bold text-white">แลกเปลี่ยนเงินเป็นเพชร</p>
                        <p className="text-slate-400 tabular-nums">350 เหรียญ → 1 เพชร (มี {playerGems} เพชร)</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(exchangeBankCoinsToGems(cityState, farmState.coins), 'coin')}
                        className="min-h-[36px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        แลก 1 เพชร
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-7 rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-white">สินเชื่อและกู้ยืมเงิน</h3>
                        <p className="text-xs text-slate-400">ชำระคืนตรงเวลาเพื่อเพิ่มคะแนนเครดิต (ค้าง 3 วันถูกออกหมายจับ)</p>
                      </div>
                      <span className="text-xs font-bold text-teal-300 tabular-nums">
                        Credit Score: {cityState.creditScore}/850
                      </span>
                    </div>

                    {cityState.loans.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-bold text-amber-300">สัญญาเงินกู้ที่ค้างชำระ</p>
                        {cityState.loans.map((loan) => (
                          <div
                            key={loan.id}
                            className="p-3 rounded-xl bg-amber-950/40 border border-amber-400/30 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="text-xs">
                              <p className="font-bold text-white">{loan.titleTh}</p>
                              <p className="text-amber-200 tabular-nums">
                                ค้างชำระ {loan.remainingDue.toLocaleString()} เหรียญ ·{' '}
                                {loan.overdueDays > 0
                                  ? `เกินกำหนด ${loan.overdueDays} วัน`
                                  : `เหลือเวลา ${loan.daysLeft} วัน`}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  runAction(
                                    repayBankLoan(cityState, loan.id, Math.ceil(loan.remainingDue / 2), farmState.coins),
                                    'coin'
                                  )
                                }
                                className="min-h-[34px] px-3 rounded-lg border border-amber-400/50 bg-slate-950 text-amber-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                              >
                                จ่ายครึ่งหนึ่ง
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  runAction(repayBankLoan(cityState, loan.id, loan.remainingDue, farmState.coins), 'coin')
                                }
                                className="min-h-[34px] px-3 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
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
                          className="p-3 rounded-xl bg-slate-950/65 border border-white/[0.07] flex flex-col justify-between gap-2"
                        >
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-white">{tier.titleTh}</p>
                            <p className="text-sm font-bold text-teal-300 tabular-nums">
                              +{tier.principal.toLocaleString()} เหรียญ
                            </p>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              ดอกเบี้ย {tier.interestRatePct}% · {tier.termDays} วัน · เครดิต ≥ {tier.minCreditScore}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => runAction(takeBankLoan(cityState, tier.id), 'coin')}
                            className="w-full min-h-[34px] rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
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
              {activeDistrict === 'hospital' && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-white">ห้องตรวจอาการ & รักษาพยาบาล</h3>
                      <span className="text-xs font-bold text-rose-400 tabular-nums">HP: {cityState.health}/100</span>
                    </div>
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-1 text-xs">
                      <p className="font-bold text-white">สถานะปัจจุบัน: {illnessInfo.nameTh}</p>
                      <p className="text-slate-300">{illnessInfo.descTh}</p>
                      <p className="text-slate-400 tabular-nums">
                        พลังงาน {cityState.energy}/{maxEnergy} · ความเครียด {cityState.stress}% ·{' '}
                        {cityState.hasHealthInsurance ? 'มีประกันสุขภาพแล้ว (ลด 50%)' : 'ยังไม่มีประกันสุขภาพ'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runAction(visitHospitalAction(cityState, 'check_in_wellness', farmState.coins), 'tap')}
                        className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        เช็กอินตรวจสุขภาพประจำวัน (ฟรี)
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(visitHospitalAction(cityState, 'treat_illness', farmState.coins), 'tap')}
                        className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ตรวจและรักษาอาการเจ็บป่วย
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(visitHospitalAction(cityState, 'rest_ward', farmState.coins), 'tap')}
                        className="min-h-[38px] px-4 rounded-xl border border-white/[0.12] bg-slate-950/70 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        นอนห้องพักฟื้น (+HP +พลังงาน)
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">ประกันสุขภาพ & อาสาการแพทย์</h3>
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-2 text-xs">
                      <p className="font-semibold text-white">แผนประกันสุขภาพชุมชน (300 เหรียญถาวร)</p>
                      <p className="text-slate-400">ลดค่ารักษาโรคและค่าห้องพักฟื้นทุกครั้งลง 50% ทันที</p>
                      <button
                        type="button"
                        disabled={cityState.hasHealthInsurance}
                        onClick={() => runAction(visitHospitalAction(cityState, 'buy_insurance', farmState.coins), 'build')}
                        className="min-h-[34px] px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        {cityState.hasHealthInsurance ? 'สมัครประกันสุขภาพแล้ว' : 'ซื้อประกันสุขภาพ (300 เหรียญ)'}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-2 text-xs">
                      <p className="font-semibold text-white">เข้าเวรแพทย์ / จิตอาสาโรงพยาบาล</p>
                      <p className="text-slate-400">
                        ช่วยดูแลผู้ป่วยในโรงพยาบาล (แพทย์รับ 270 เหรียญ · อาชีพอื่นรับ 120 เหรียญ + แต้มดี +5)
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => runAction(visitHospitalAction(cityState, 'doctor_shift', farmState.coins), 'coin')}
                          className="min-h-[34px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          เข้าเวรโรงพยาบาล (-{getWorkEnergyCost(cityState, 24)} พลังงาน)
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowJobMiniGame(true)}
                          className="min-h-[34px] px-3.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          มินิเกมคัดกรองผู้ป่วย (โบนัส ×1.8)
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 8. POLICE STATION */}
              {activeDistrict === 'police' && (
                <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-3">
                    <h3 className="text-sm font-bold text-white">สถานะกฎหมาย & สายตรวจยุติธรรม</h3>
                    <div className="p-3.5 rounded-xl bg-slate-950/70 border border-white/[0.07] space-y-1 text-xs tabular-nums">
                      <p className="font-bold text-white">
                        ระดับหมายจับ: {cityState.wantedLevel}/5 ★ · ประวัติคดี: {cityState.criminalRecord} ครั้ง
                      </p>
                      <p className="text-slate-300">
                        สถานะคุมขัง:{' '}
                        {cityState.jailDaysRemaining > 0 ? `อยู่ในห้องขัง ${cityState.jailDaysRemaining} วัน` : 'อิสระ'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => runAction(performPoliceAction(cityState, 'patrol_shift', farmState.coins), 'coin')}
                        className="min-h-[38px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ออกสายตรวจตำรวจ ({cityState.careerId === 'police_officer' ? '+280' : '+135'} เหรียญ)
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowJobMiniGame(true)}
                        className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        มินิเกมสายตรวจ (โบนัส ×1.8)
                      </button>
                      {(cityState.wantedLevel > 0 || cityState.jailDaysRemaining > 0) && (
                        <button
                          type="button"
                          onClick={() => runAction(performPoliceAction(cityState, 'pay_bail_or_fine', farmState.coins), 'tap')}
                          className="min-h-[38px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          ชำระค่าปรับ / ประกันตัว
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-900/80 border border-rose-500/30 p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-rose-300">กิจกรรมเสี่ยงผิดกฎหมาย (จำลองผลลัพธ์ทางกฎหมาย)</h3>
                      <p className="text-xs text-slate-400">
                        เงินรางวัลสูงแต่มีความเสี่ยงถูกตำรวจจับกุม เสียค่าปรับ ติดคุก และเครดิตสกอร์ตก
                      </p>
                    </div>
                    <div className="space-y-2">
                      {[
                        {
                          action: 'illegal_smuggle' as const,
                          title: 'ลักลอบขนส่งของหนีภาษี',
                          detail: 'รอดได้ +420 เหรียญ · โอกาสโดนจับ 35% (ปรับ 320, คุก 2 วัน)',
                        },
                        {
                          action: 'illegal_blackmarket' as const,
                          title: 'ค้าขายในตลาดมืดลับ',
                          detail: 'รอดได้ +680 เหรียญ · โอกาสโดนจับ 48% (ปรับ 520, คุก 2 วัน)',
                        },
                        {
                          action: 'illegal_fraud' as const,
                          title: 'เจาะระบบปั่นตัวเลขการเงิน',
                          detail: 'รอดได้ +1,100 เหรียญ · โอกาสโดนจับ 60% (ปรับ 850, คุก 2 วัน)',
                        },
                      ].map((op) => (
                        <div
                          key={op.action}
                          className="p-3 rounded-xl border border-rose-500/25 bg-rose-950/25 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-white">{op.title}</p>
                            <p className="text-[11px] text-rose-200/80 tabular-nums">{op.detail}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => runAction(performPoliceAction(cityState, op.action, farmState.coins), 'tap')}
                            className="min-h-[34px] px-3 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            ลองเสี่ยง
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              )}

              {/* 9. COMMUNITY TEMPLE */}
              {activeDistrict === 'temple' && (
                <section className="rounded-2xl bg-slate-900/80 border border-amber-500/25 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">วัดประจำชุมชน · บำบัดจิตใจและสร้างกุศล</h3>
                      <p className="text-xs text-slate-400">เพิ่มแต้มบุญ ลดความเครียด และช่วยฟื้นฟูประวัติทางสังคม</p>
                    </div>
                    <span className="text-xs font-bold text-amber-300 tabular-nums">
                      แต้มบุญสะสม: {cityState.karmaPoints} · ความสุข {cityState.happiness}%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">ทำบุญถวายสังฆทาน (100 เหรียญ)</p>
                        <p className="text-[11px] text-slate-400 mt-1">เพิ่มแต้มบุญ +16 ความสุข +18 ลดความเครียด และช่วยเครดิตสกอร์</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(performTempleAction(cityState, 'donate_merit', farmState.coins), 'gift')}
                        className="w-full min-h-[36px] rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                      >
                        ทำบุญ 100 เหรียญ
                      </button>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">นั่งสมาธิสงบใจ (ฟรี)</p>
                        <p className="text-[11px] text-slate-400 mt-1">ฟื้นพลังงาน +18 ความสุข +14 และลดความเครียดสะสม -28</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(performTempleAction(cityState, 'meditate_free', farmState.coins), 'tap')}
                        className="w-full min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        นั่งสมาธิฟรี
                      </button>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">จิตอาสาลานวัด (15 พลังงาน)</p>
                        <p className="text-[11px] text-slate-400 mt-1">ช่วยบำเพ็ญประโยชน์ ลดดาวหมายจับและล้างประวัติคดีความ</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(performTempleAction(cityState, 'volunteer_service', farmState.coins), 'gift')}
                        className="w-full min-h-[36px] rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        ทำงานจิตอาสา
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* 10. CITY LIBRARY */}
              {activeDistrict === 'library' && (
                <section className="rounded-2xl bg-slate-900/80 border border-sky-500/25 p-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">ห้องสมุดกลาง · พัฒนาทักษะและวิจัยชุมชน</h3>
                      <p className="text-xs text-slate-400">
                        อ่านหนังสือเพิ่ม Career XP ฟรี ช่วยงานวิจัยรับเหรียญ หรือเป็นติวเตอร์อาสาช่วยเพื่อน
                      </p>
                    </div>
                    <span className="text-xs font-bold text-sky-300 tabular-nums">
                      Career Lv.{cityState.careerLevel} · {cityState.careerXp} XP
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">อ่านหนังสือทบทวนความรู้ (ฟรี)</p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          เพิ่ม +20 Career XP, +15 Account XP, ความสุข +8 และลดความเครียด -12
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(visitLibraryAction(cityState, 'read_focus', farmState.coins), 'tap')}
                        className="w-full min-h-[36px] rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        อ่านหนังสือฟรี
                      </button>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">ช่วยงานวิจัยบรรณารักษ์</p>
                        <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          ใช้ {getWorkEnergyCost(cityState, 16)} พลังงาน · รับ{' '}
                          {cityState.careerId === 'software_dev' || cityState.careerId === 'civic_creator'
                            ? '+160'
                            : '+110'}{' '}
                          เหรียญ และ +30 Career XP
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(visitLibraryAction(cityState, 'research_task', farmState.coins), 'coin')}
                        className="w-full min-h-[36px] rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        ช่วยงานวิจัย (+เหรียญ)
                      </button>
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-950/65 border border-white/[0.07] space-y-2.5 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">เป็นติวเตอร์อาสาห้องสมุด</p>
                        <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                          ใช้ {getWorkEnergyCost(cityState, 20)} พลังงาน · รับ +130 เหรียญ และแต้มบุญ +10
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => runAction(visitLibraryAction(cityState, 'tutor_shift', farmState.coins), 'coin')}
                        className="w-full min-h-[36px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        สอนเสริมอาสา (+130 เหรียญ)
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* 11. INTERACTIVE CITY JOB BOARD & CAREERS */}
              {(activeDistrict === 'job_board' || activeDistrict === 'city_hall') && (
                <section className="rounded-2xl bg-slate-900/80 border border-white/[0.08] p-4 space-y-4">
                  <div className="p-3.5 rounded-xl bg-slate-950/75 border border-indigo-500/35 flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-indigo-300">
                        ตำแหน่งงานปัจจุบันของคุณ · {activeCareer.workplaceNameTh}
                      </p>
                      <h3 className="text-sm font-bold text-white">
                        {activeCareer.nameTh} · Lv.{cityState.careerLevel} ({cityState.careerXp} XP)
                      </h3>
                      <p className="text-xs text-slate-400 tabular-nums">
                        เงินเดือน {activeCareer.baseSalary} เหรียญ/กะ · ใช้{' '}
                        {getWorkEnergyCost(cityState, activeCareer.energyCost)} พลังงาน
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowJobMiniGame(true)}
                        className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        เล่นมินิเกมเข้ากะ (โบนัส ×1.8)
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction(workCareerShift(cityState, farmState.coins), 'coin')}
                        className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ทำงานเข้ากะ (+เหรียญ)
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveDistrict(activeCareer.specialtyDistrict)}
                        className="min-h-[38px] px-3.5 rounded-xl border border-white/[0.12] bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ไปสถานที่ทำงาน
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-white">กระดานรับสมัครงานเมืองจำลอง (Job Board)</h4>
                      <p className="text-xs text-slate-400">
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
                          className={`min-h-[32px] px-3 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition ${
                            jobSectorFilter === sec.id
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-950/70 border border-white/[0.08] text-slate-300 hover:text-white'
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
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 ${
                            selected
                              ? 'border-indigo-400/70 bg-indigo-950/45'
                              : 'border-white/[0.07] bg-slate-950/65'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-white">{career.nameTh}</span>
                              <span className="text-[11px] font-semibold text-emerald-400 tabular-nums shrink-0">
                                +{career.baseSalary}/กะ
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400 tabular-nums">
                              {career.workplaceNameTh} · ใช้ {getWorkEnergyCost(cityState, career.energyCost)} พลังงาน
                            </p>
                            <p className="text-xs text-slate-300 pt-0.5">{career.perkTh}</p>
                            <p className={`text-[11px] tabular-nums ${isBlocked ? 'text-rose-400 font-semibold' : 'text-amber-300'}`}>
                              {blockText}
                              {!isBlocked && !alreadyApplied ? ` · โบนัสแรกเข้า +${career.signingBonusCoins}` : ''}
                            </p>
                          </div>
                          {selected ? (
                            <button
                              type="button"
                              onClick={() => runAction(workCareerShift(cityState, farmState.coins), 'coin')}
                              className="w-full min-h-[34px] rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                            >
                              กำลังทำตำแหน่งนี้ · กดทำงาน (+{career.baseSalary})
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBlocked}
                              onClick={() => runAction(applyForCityJob(cityState, career.id), 'build')}
                              className={`w-full min-h-[34px] rounded-lg text-xs font-semibold cursor-pointer ${
                                isBlocked
                                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                  : 'bg-indigo-600 hover:bg-indigo-500 text-white'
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
            </div>
          )}
        </div>
      </main>

      <CityJobMiniGameModal
        isOpen={showJobMiniGame}
        careerId={cityState.careerId}
        onClose={() => setShowJobMiniGame(false)}
        onComplete={(correctCount, totalRounds) => {
          runAction(completeJobMiniGame(cityState, correctCount, totalRounds), 'coin');
        }}
      />

      {/* Home Showcase Visiting Modal */}
      {inspectedHome && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInspectedHome(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#0F172A] border border-white/[0.12] shadow-2xl overflow-hidden text-slate-100"
          >
            <div className="relative h-28 bg-slate-900">
              <img
                src={villaBannerImg}
                alt={inspectedHome.homeNameTh}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-transparent to-transparent" />
              <button
                type="button"
                onClick={() => setInspectedHome(null)}
                aria-label="ปิดหน้าต่างเยี่ยมชมบ้าน"
                className="absolute top-3 right-3 w-8 h-8 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/15 flex items-center justify-center text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <p className="text-[11px] font-semibold text-cyan-300">
                  เยี่ยมชมบ้านพักและทรัพย์สิน · {inspectedHome.rankTitleTh}
                </p>
                <h3 className="text-base font-bold text-white">{inspectedHome.nameTh}</h3>
                <p className="text-xs text-slate-400">
                  {inspectedHome.careerNameTh} · ความมั่งคั่งสุทธิ {inspectedHome.netWorth.toLocaleString()} เหรียญ
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-900 border border-white/[0.08]">
                  <p className="text-[11px] text-slate-400">ที่อยู่อาศัย</p>
                  <p className="font-bold text-white mt-0.5 truncate">{inspectedHome.homeNameTh}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-white/[0.08]">
                  <p className="text-[11px] text-slate-400">ยานพาหนะ</p>
                  <p className="font-bold text-cyan-300 mt-0.5 truncate">{inspectedHome.vehicleNameTh}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-white/[0.08]">
                  <p className="text-[11px] text-slate-400">สัตว์เลี้ยงคู่ใจ</p>
                  <p className="font-bold text-amber-300 mt-0.5 truncate">
                    {inspectedHome.petNameTh || 'ยังไม่ได้เลี้ยง'}
                  </p>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900 border border-white/[0.08]">
                  <p className="text-[11px] text-slate-400">อสังหาฯ ปล่อยเช่า</p>
                  <p className="font-bold text-emerald-300 mt-0.5 tabular-nums">
                    {inspectedHome.realEstateCount} แห่ง
                  </p>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-900/90 border border-white/[0.08] text-xs">
                <p className="text-[11px] text-slate-400 mb-1">เฟอร์นิเจอร์ภายในบ้าน</p>
                <p className="text-slate-200">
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
                      runAction(sendCoinGiftToClassmate(cityState, inspectedHome.nameTh, 50, farmState.coins), 'gift');
                      setInspectedHome(null);
                    }}
                    className="flex-1 min-h-[36px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Gift className="w-3.5 h-3.5" />
                    <span>ส่งของขวัญ 50 เหรียญ</span>
                  </button>
                  {!inspectedHome.isRealClassmate && inspectedHome.friendship >= 55 && cityState.roommateId !== inspectedHome.id && (
                    <button
                      type="button"
                      onClick={() => {
                        runAction(partnerWithCitizen(cityState, inspectedHome.id), 'gift');
                        setInspectedHome(null);
                      }}
                      className="flex-1 min-h-[36px] px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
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
