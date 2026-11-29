import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ambulance,
  ArrowLeft,
  Award,
  Bike,
  Bus,
  Car,
  Check,
  CloudRain,
  Coins,
  Compass,
  HeartPulse,
  Landmark,
  Moon,
  Newspaper,
  PartyPopper,
  PawPrint,
  ShieldAlert,
  Siren,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  Zap,
} from 'lucide-react';
import type { AppLanguage, Student } from '../../types';
import { emitAppToast } from '../common/ToastProvider';
import { farmAudio } from '../../lib/farmAudioEngine';
import townMapImg from '../../assets/images/life_city_town_map_1795925991544.jpg';
import { type SchoolFarmState } from '../../lib/schoolFarmEngine';
import {
  CitizenPortraitSvg,
  DistrictIcon,
  LifeCityDistrictPanel,
} from './LifeCityDistrictPanel';
import {
  advanceCityDay,
  buildCityLeaderboard,
  buildTownSocialFeed,
  calculateCityNetWorth,
  CAREER_DEF_MAP,
  CITY_ACHIEVEMENTS,
  CITY_DAILY_QUESTS,
  CITY_DISTRICTS_META,
  CITY_PETS,
  CITY_TIME_OF_DAY_META,
  CITY_WEATHER_META,
  claimCityQuestReward,
  cycleCityTimeOfDay,
  getActiveCityFestival,
  getCareerRankTitle,
  getCityAchievementProgress,
  getCityBreakingNews,
  getCityDailyQuestProgress,
  getCityPrestigeRank,
  getDailyLivingBill,
  getDailyRealEstateIncome,
  getMaxEnergyForState,
  HOME_TIERS,
  ILLNESS_META,
  interactWithCitizen,
  participateCityFestival,
  resolveCityEventChoice,
  VEHICLE_TIERS,
  type CityActionResult,
  type CityDistrictId,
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
  const [communityTabOverride, setCommunityTabOverride] = useState<
    'leaderboard' | 'p2p' | 'achievements' | 'feed' | undefined
  >(undefined);
  const [showQuestsDrawer, setShowQuestsDrawer] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(false);
  const [floatingPopups, setFloatingPopups] = useState<Array<{ id: string; text: string; tone: 'coin' | 'xp' | 'gem' }>>([]);
  const [trafficTick, setTrafficTick] = useState(0);
  const [roamOffsetByCitizen, setRoamOffsetByCitizen] = useState<Record<string, { dx: number; dy: number }>>({});
  const [avatarPos, setAvatarPos] = useState<{ x: number; y: number }>(
    () => cityState.avatarPos || { x: 52, y: 58 }
  );
  const mapContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDistrict) {
      setActiveDistrict(initialDistrict);
    }
  }, [initialDistrict]);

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
                    setCommunityTabOverride('achievements');
                    setActiveDistrict('community');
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
            <LifeCityDistrictPanel
              lang={lang}
              district={activeDistrict}
              farmState={farmState}
              cityState={cityState}
              playerGems={playerGems}
              students={students}
              onSelectDistrict={(d) => {
                setCommunityTabOverride(undefined);
                setActiveDistrict(d);
              }}
              onRunAction={runAction}
              onSwitchToFarm={onSwitchToFarm}
              initialCommunitySubTab={communityTabOverride}
            />
          )}
        </div>
      </main>
    </div>
  );
};
