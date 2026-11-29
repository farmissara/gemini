import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Car,
  Check,
  Coins,
  Compass,
  Heart,
  HeartPulse,
  Home,
  Landmark,
  MessageCircle,
  Scale,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Sun,
  Ticket,
  Zap,
} from 'lucide-react';
import type { AppLanguage, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { farmAudio } from '../../lib/farmAudioEngine';
import townMapImg from '../../assets/images/life_city_town_map_1795925991544.jpg';
import villaBannerImg from '../../assets/images/city_lifestyle_villa_1795925992692.jpg';
import {
  CROP_CATALOG,
  PRODUCT_CATALOG,
  type CropId,
  type ProductId,
  type SchoolFarmState,
} from '../../lib/schoolFarmEngine';
import {
  advanceCityDay,
  applyForCityJob,
  bankDeposit,
  bankWithdraw,
  buyCityHome,
  buyCityVehicle,
  buyShopItem,
  calculateCityNetWorth,
  CAREER_DEF_MAP,
  CITY_DAILY_QUESTS,
  CITY_DISTRICTS_META,
  CITY_LOAN_TIERS,
  CITY_MARKET_COMMODITIES,
  CITY_SHOP_ITEMS,
  claimCityQuestReward,
  exchangeBankCoinsToGems,
  foundOrUpgradeCompany,
  getCityDailyQuestProgress,
  getCityMarketDemandMultiplier,
  getCityPrestigeRank,
  getCommodityCurrentPrice,
  getMaxEnergyForState,
  getWorkEnergyCost,
  hireCompanyStaff,
  HOME_TIERS,
  ILLNESS_META,
  interactWithCitizen,
  LIFE_CITY_CAREERS,
  performPoliceAction,
  performTempleAction,
  playCommunityLottery,
  repayBankLoan,
  resolveCityEventChoice,
  sellFarmItemToCityMarket,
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
  type CityDistrictId,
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
  initialDistrict,
  onApplyCityResult,
  onSwitchToFarm,
  onExitGame,
}) => {
  const [activeDistrict, setActiveDistrict] = useState<CityDistrictId>(initialDistrict || 'overview');
  const [companyNameDraft, setCompanyNameDraft] = useState(cityState.company.name);
  const [bankAmountDraft, setBankAmountDraft] = useState<string>('200');
  const [marketSubTab, setMarketSubTab] = useState<'commodities' | 'farm_goods'>('commodities');
  const [jobSectorFilter, setJobSectorFilter] = useState<'all' | LifeCityCareerDef['jobSector']>('all');
  const [showQuestsDrawer, setShowQuestsDrawer] = useState(false);

  useEffect(() => {
    if (initialDistrict) {
      setActiveDistrict(initialDistrict);
    }
  }, [initialDistrict]);

  const activeCareer = CAREER_DEF_MAP[cityState.careerId];
  const illnessInfo = ILLNESS_META[cityState.illness];
  const maxEnergy = getMaxEnergyForState(cityState);
  const currentHome = HOME_TIERS.find((h) => h.id === cityState.homeId) || HOME_TIERS[0];
  const currentVehicle = VEHICLE_TIERS.find((v) => v.id === cityState.vehicleId) || VEHICLE_TIERS[0];
  const netWorth = useMemo(() => calculateCityNetWorth(cityState, farmState.coins), [cityState, farmState.coins]);
  const prestigeRank = useMemo(() => getCityPrestigeRank(netWorth), [netWorth]);

  const totalLoanDebt = useMemo(
    () => cityState.loans.reduce((sum, loan) => sum + loan.remainingDue, 0),
    [cityState.loans]
  );

  const activeDistrictMeta = CITY_DISTRICTS_META.find((d) => d.id === activeDistrict);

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
            <span className="font-semibold text-white truncate">{activeCareer.nameTh} Lv.{cityState.careerLevel}</span>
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

      {/* Main Scrollable Viewport */}
      <main className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-5">
        <div className="max-w-6xl mx-auto space-y-5">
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
                      แผนที่เมืองจำลองชุมชนแบบอินเทอร์แอกทีฟ
                    </h2>
                    <p className="text-xs text-slate-400">
                      แตะที่อาคารบนแผนที่เพื่อเข้าเยี่ยมชมร้านค้า บริษัท ตลาด ธนาคาร โรงพยาบาล ตำรวจ วัด หรือศาลากลาง
                    </p>
                  </div>
                  <div className="text-xs text-slate-300 tabular-nums">
                    ความมั่งคั่งสุทธิ {netWorth.toLocaleString()} · ความสุข {cityState.happiness}% · แต้มบุญ {cityState.karmaPoints}
                  </div>
                </div>

                {/* Illustrated 16:9 Town Canvas with Positioned Interactive Landmarks */}
                <div className="relative rounded-2xl overflow-hidden border border-white/[0.1] bg-emerald-950/40 aspect-video">
                  <img
                    src={townMapImg}
                    alt="แผนที่เมืองจำลองชุมชน"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover select-none"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-slate-950/20 pointer-events-none"
                  />

                  {CITY_DISTRICTS_META.map((dist) => {
                    const visitors = cityState.citizens.filter((c) => c.location === dist.id);
                    const isBonus = activeCareer.specialtyDistrict === dist.id;
                    return (
                      <button
                        key={dist.id}
                        type="button"
                        onClick={() => {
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
                </div>

                {/* Accessible Quick-Select Grid Below Map (Mobile & Accessibility Friendly) */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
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
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => runAction(interactWithCitizen(cityState, c.id, 'chat'), 'tap')}
                            className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>ทักทายฟรี</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => runAction(interactWithCitizen(cityState, c.id, 'hangout'), 'gift')}
                            className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
                          >
                            นั่งคุย (-10 ⚡)
                          </button>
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
                        onClick={() => runAction(workCareerShift(cityState, farmState.coins), 'coin')}
                        className="min-h-[40px] px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        ลงเวลาทำงาน (+เงินเดือน)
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

              {/* 5. LIFESTYLE: HOMES & EV VEHICLES */}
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
                        <p className="text-xs font-semibold text-violet-300">Lifestyle & Smart Living</p>
                        <h3 className="text-lg font-bold text-white">อัปเกรดบ้านพักอาศัย & ยานพาหนะไฟฟ้า EV</h3>
                        <p className="text-xs text-slate-300">
                          บ้านพักช่วยเพิ่มพลังงานสูงสุดและความสุขรายวัน ส่วนยานพาหนะช่วยลดพลังงานที่ใช้ทำงานทุกกะ
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-amber-300 tabular-nums">
                        พลังงานสูงสุดปัจจุบัน: {maxEnergy} · ประหยัดแรงทำงาน: {currentVehicle.workEnergySavePct}%
                      </span>
                    </div>
                  </div>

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
                      <button
                        type="button"
                        onClick={() => runAction(visitHospitalAction(cityState, 'doctor_shift', farmState.coins), 'coin')}
                        className="min-h-[34px] px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                      >
                        เข้าเวรโรงพยาบาล (-{getWorkEnergyCost(cityState, 24)} พลังงาน)
                      </button>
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
                      {(cityState.wantedLevel > 0 || cityState.jailDaysRemaining > 0) && (
                        <button
                          type="button"
                          onClick={() => runAction(performPoliceAction(cityState, 'pay_bail_or_fine', farmState.coins), 'tap')}
                          className="min-h-[38px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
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
    </div>
  );
};
