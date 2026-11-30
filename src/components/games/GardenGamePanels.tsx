import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Gift,
  Lock,
  ShoppingBag,
  Sparkles,
  Truck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { AppLanguage, QuizQuestion, RewardItem } from '../../types';
import {
  BUILDING_CATALOG,
  BUILDING_MAP,
  CAPITAL_TOKEN_BUY_COST,
  CAREER_CATALOG,
  CAREER_MAP,
  CROP_CATALOG,
  CROP_MAP,
  EXTRA_LUCKY_WHEEL_COST,
  FARM_CHARACTER_PRESETS,
  LUCKY_WHEEL_REWARDS,
  PRODUCT_CATALOG,
  PRODUCT_MAP,
  calculateTownProsperity,
  getBuildingMaxQueueSlots,
  getNpcDailyQuotaStatus,
  getTownLevelFromXp,
  isCropUnlocked,
  type BuildingId,
  type CareerPathId,
  type CropId,
  type DailyDirtAd,
  type DisciplineChestSummary,
  type FarmAchievementDef,
  type FarmOwnerCharacter,
  type LuckyWheelSlot,
  type ProductId,
  type SchoolFarmState,
  type VisitorRequest,
} from '../../lib/schoolFarmEngine';
import {
  GardenBuildingBadgeIcon,
  GardenCafeCupIcon,
  GardenCapitalTokenIcon,
  GardenCareerIcon,
  GardenCoinCrest,
  GardenEventsIcon,
  GardenGazetteIcon,
  GardenGemCrest,
  GardenGiftBasketIcon,
  GardenItemIcon,
  GardenMortarCraftIcon,
  GardenNeighborsIcon,
  GardenStallIcon,
} from './GardenFarmIcons';
import { FarmOwnerPortraitSvg } from './HayDayHudIcons';
import type { CareerGameAlignment } from '../../lib/careerGameBridge';
import {
  CAREER_DEF_MAP,
  type LifeCityCareerId,
} from '../../lib/lifeCityEngine';
import { IsometricFarmBoard } from './IsometricFarmBoard';
import { LifeSubjectsMatrixPanel } from './GardenLifeSubjectOverlay';
import type { LifeSubjectId } from '../../lib/farmLifeSubjects';
import farmCottageBarnImg from '../../assets/images/farm_cottage_barn_hero_1795935576764.jpg';
import farmMarketOrdersImg from '../../assets/images/farm_market_orders_banner_1795935576774.jpg';

export type GardenBoardKind =
  | 'craft'
  | 'cafe'
  | 'trade'
  | 'events'
  | 'town'
  | 'chest'
  | 'newspaper'
  | 'character'
  | 'guide'
  | 'careers'
  | null;

export type CafeSubTab = 'visitors' | 'orders';
export type TradeSubTab = 'seeds_barn' | 'roadside' | 'rewards';
export type EventsSubTab = 'subjects' | 'wheel' | 'achievements' | 'quiz';

export const GameFloatingBoard: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidth?: string;
  children: React.ReactNode;
}> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = 'max-w-2xl',
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/45"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`game-panel w-full ${maxWidth} max-h-[86dvh] flex flex-col rounded-[26px] overflow-hidden text-[#2c2218]`}
      >
        {/* Cheerful Game Header Bar */}
        <div className="game-header-bar px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {icon && (
              <div className="w-9 h-9 rounded-xl bg-white border-2 border-[#e1cca3] flex items-center justify-center shrink-0 shadow-xs">
                {icon}
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black text-[#2c2218] tracking-tight truncate">{title}</h2>
              {subtitle && (
                <p className="text-[11px] font-bold text-[#6e5c46] truncate tabular-nums">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="game-btn-cream w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-y-auto no-scrollbar space-y-3">{children}</div>
      </div>
    </div>
  );
};

export const NpcGardenPortrait: React.FC<{ npcId: VisitorRequest['npcId'] }> = ({ npcId }) => {
  const shirt =
    npcId === 'aunt_malee'
      ? '#ec4899'
      : npcId === 'uncle_somchai'
        ? '#0284c7'
        : npcId === 'teacher_dao'
          ? '#7c3aed'
          : '#10b981';
  return (
    <svg
      viewBox="0 0 48 48"
      className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-slate-800 border border-[#d6b37c] shrink-0"
      aria-hidden="true"
    >
      <circle cx="24" cy="46" r="16" fill={shirt} />
      <circle cx="24" cy="21" r="10" fill="#fed7aa" stroke="#9a3412" strokeWidth="1.2" />
      <circle cx="20.5" cy="20" r="1.4" fill="#1e293b" />
      <circle cx="27.5" cy="20" r="1.4" fill="#1e293b" />
      <path d="M20.5 24.5 Q24 27 27.5 24.5" stroke="#9a3412" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {npcId === 'aunt_malee' && <circle cx="24" cy="10" r="5" fill="#334155" />}
      {npcId === 'uncle_somchai' && (
        <>
          <ellipse cx="24" cy="13" rx="13" ry="3.6" fill="#f59e0b" stroke="#92400e" strokeWidth="1.2" />
          <path d="M16 12 Q24 4 32 12 Z" fill="#eab308" stroke="#92400e" strokeWidth="1" />
        </>
      )}
      {npcId === 'namsai' && (
        <>
          <path d="M14 19 Q24 9 34 19" stroke="#1e293b" strokeWidth="4" fill="none" />
          <circle cx="33" cy="14" r="3" fill="#f43f5e" />
        </>
      )}
      {npcId === 'teacher_dao' && (
        <>
          <rect x="17" y="18" width="6" height="4.5" rx="1.5" fill="none" stroke="#1e293b" strokeWidth="1.2" />
          <rect x="25" y="18" width="6" height="4.5" rx="1.5" fill="none" stroke="#1e293b" strokeWidth="1.2" />
          <line x1="23" y1="20" x2="25" y2="20" stroke="#1e293b" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
};

interface GardenBoardSetProps {
  activeBoard: GardenBoardKind;
  onClose: () => void;
  lang: AppLanguage;
  farmState: SchoolFarmState;
  nowMs: number;
  playerGems: number;
  todayDate: string;
  sellMultiplier: number;
  disciplineSummary: DisciplineChestSummary;
  hasGoldenStreakBuff: boolean;
  // Sub tabs
  focusBuildingId: BuildingId | null;
  setFocusBuildingId: (id: BuildingId | null) => void;
  cafeTab: CafeSubTab;
  setCafeTab: (tab: CafeSubTab) => void;
  tradeTab: TradeSubTab;
  setTradeTab: (tab: TradeSubTab) => void;
  eventsTab: EventsSubTab;
  setEventsTab: (tab: EventsSubTab) => void;
  // Crafting & queue
  onStartProduction: (productId: ProductId) => void;
  onCollectJob: (jobId: string) => void;
  onCollectAllBuilding: (buildingId: BuildingId) => void;
  onSpeedUpJob: (jobId: string) => void;
  onJumpToBuild: (buildingId: BuildingId) => void;
  // Cafe & Orders
  onFulfillVisitor: (visitorId: string) => void;
  onDismissVisitor: (visitorId: string) => void;
  onFulfillOrder: (orderId: string) => void;
  // Trade / Shop / Rewards
  roadsideItemKey: string;
  setRoadsideItemKey: (val: string) => void;
  roadsideQty: number;
  setRoadsideQty: (qty: number) => void;
  roadsidePrice: number;
  setRoadsidePrice: (price: number) => void;
  onListRoadside: () => void;
  onBuySeed: (cropId: CropId) => void;
  onSellBarn: (cropId: CropId) => void;
  onExchangeGems: () => void;
  rewardItems: RewardItem[];
  onRedeemReward: (item: RewardItem) => void;
  // Events (Wheel, Achievements, Quiz)
  wheelSpinning: boolean;
  wheelAngle: number;
  wheelWonSlot: LuckyWheelSlot | null;
  spinAvailable: boolean;
  onSpinWheel: () => void;
  achievementsList: Array<FarmAchievementDef & { current: number; completed: boolean; claimed: boolean }>;
  onClaimAchievement: (id: string) => void;
  activeQuestion?: QuizQuestion;
  quizPicked: number | null;
  quizUsedToday: number;
  onAnswerQuiz: (idx: number) => void;
  onNextQuiz: () => void;
  lifeAutoPromptEnabled: boolean;
  onToggleLifeAutoPrompt: () => void;
  onLaunchSubjectScenario: (subjectId: LifeSubjectId) => void;
  // Town / Neighbors
  neighbors: SchoolFarmState[];
  visitingNeighbor: SchoolFarmState | null;
  setVisitingNeighbor: (neighbor: SchoolFarmState | null) => void;
  isStaff: boolean;
  onHelpNeighbor: (neighbor: SchoolFarmState, tileIndex?: number) => void;
  onBuyFromNeighbor: (neighbor: SchoolFarmState, listingId: string) => void;
  onTeacherGift: (neighbor: SchoolFarmState) => void;
  // Chest, Newspaper, Character
  onClaimChest: () => void;
  onClaimBeginnerPack?: () => void;
  dailyDirtAds: DailyDirtAd[];
  onBuyDailyDirtAd: (ad: DailyDirtAd) => void;
  onOpenChest: () => void;
  charDraft: FarmOwnerCharacter;
  setCharDraft: React.Dispatch<React.SetStateAction<FarmOwnerCharacter>>;
  onSaveCharacter: () => void;
  // Careers & Startup Business Capital
  onSwitchCareer?: (careerId: CareerPathId) => void;
  onClaimCareerGrant?: (careerId: CareerPathId) => void;
  onBuyCapitalToken?: () => void;
  careerAlignment?: CareerGameAlignment | null;
  onClaimAiCareerFarmBonus?: () => void;
  cityCareerId?: LifeCityCareerId;
  onSwitchToCityCareer?: (careerId?: LifeCityCareerId) => void;
}

const PRODUCTION_FILTER_BUILDINGS: BuildingId[] = [
  'lotus_fish_pond',
  'fishery_pier',
  'garden_cafe',
  'herbal_pavilion',
  'thai_kitchen',
  'craft_studio',
  'digital_hub',
  'chicken_coop',
  'dairy_barn',
  'juice_stand',
  'windmill_bakery',
  'sheep_pen',
];

const LuckySpinWheelPanel: React.FC<{
  wheelAngle: number;
  wheelSpinning: boolean;
  wheelWonSlot: LuckyWheelSlot | null;
  spinAvailable: boolean;
  coins: number;
  onSpinWheel: () => void;
}> = ({ wheelAngle, wheelSpinning, wheelWonSlot, spinAvailable, coins, onSpinWheel }) => {
  const wheelDiscRef = useRef<HTMLDivElement | null>(null);
  const currentAngleRef = useRef<number>(wheelAngle);
  const [renderAngle, setRenderAngle] = useState<number>(wheelAngle);

  useEffect(() => {
    if (!wheelSpinning) {
      currentAngleRef.current = wheelAngle;
      setRenderAngle(wheelAngle);
      if (wheelDiscRef.current) {
        wheelDiscRef.current.style.transform = `rotate(${wheelAngle}deg)`;
      }
      return;
    }

    const startAngle = currentAngleRef.current;
    const targetAngle = wheelAngle;
    const delta = targetAngle - startAngle;
    if (Math.abs(delta) < 0.01) return;

    const durationMs = 2600;
    const startTs = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTs;
      const t = Math.min(1, Math.max(0, elapsed / durationMs));
      const eased = 1 - Math.pow(1 - t, 4);
      const nextDeg = startAngle + delta * eased;
      currentAngleRef.current = nextDeg;
      if (wheelDiscRef.current) {
        wheelDiscRef.current.style.transform = `rotate(${nextDeg}deg)`;
      }
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setRenderAngle(targetAngle);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [wheelAngle, wheelSpinning]);

  const canPayExtraSpin = coins >= EXTRA_LUCKY_WHEEL_COST;
  const canSpin = !wheelSpinning && (spinAvailable || canPayExtraSpin);

  return (
    <div className="flex flex-col items-center gap-3 py-1">
      <div className="relative w-56 h-56 flex items-center justify-center">
        {/* Top Pointer Needle */}
        <div
          className={`absolute -top-2 z-20 w-0 h-0 border-l-[11px] border-r-[11px] border-t-[20px] border-l-transparent border-r-transparent border-t-rose-600 drop-shadow ${
            wheelSpinning ? 'animate-bounce' : ''
          }`}
        />

        {/* Clickable Rotating HTML Wrapper (reliable across all browsers/mobile) */}
        <button
          type="button"
          onClick={onSpinWheel}
          disabled={!canSpin}
          aria-label={spinAvailable ? 'แตะเพื่อหมุนวงล้อฟรี' : 'แตะเพื่อหมุนวงล้อรางวัล'}
          className="relative w-52 h-52 rounded-full cursor-pointer disabled:cursor-default focus:outline-none group"
        >
          <div
            ref={wheelDiscRef}
            className="w-full h-full will-change-transform"
            style={{ transform: `rotate(${renderAngle}deg)` }}
          >
            <svg viewBox="0 0 200 200" className="w-full h-full drop-shadow-xl">
              <circle cx="100" cy="100" r="97" fill="#78350f" stroke="#f59e0b" strokeWidth="3" />
              {LUCKY_WHEEL_REWARDS.map((slot, idx) => {
                const n = LUCKY_WHEEL_REWARDS.length;
                const startDeg = idx * (360 / n) - 90;
                const endDeg = (idx + 1) * (360 / n) - 90;
                const startRad = (startDeg * Math.PI) / 180;
                const endRad = (endDeg * Math.PI) / 180;
                const x1 = 100 + 91 * Math.cos(startRad);
                const y1 = 100 + 91 * Math.sin(startRad);
                const x2 = 100 + 91 * Math.cos(endRad);
                const y2 = 100 + 91 * Math.sin(endRad);
                const midRad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
                const tx = 100 + 57 * Math.cos(midRad);
                const ty = 100 + 57 * Math.sin(midRad);
                const pegX = 100 + 93.5 * Math.cos(startRad);
                const pegY = 100 + 93.5 * Math.sin(startRad);
                return (
                  <g key={slot.id}>
                    <path
                      d={`M100,100 L${x1},${y1} A91,91 0 0,1 ${x2},${y2} Z`}
                      fill={slot.color}
                      stroke="#ffffff"
                      strokeWidth="2"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="8.5"
                      fontWeight="900"
                      fill="#0f172a"
                      transform={`rotate(${(startDeg + endDeg) / 2 + 90}, ${tx}, ${ty})`}
                    >
                      {slot.labelTh.slice(0, 12)}
                    </text>
                    <circle cx={pegX} cy={pegY} r="2.8" fill="#fef3c7" stroke="#92400e" strokeWidth="0.9" />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Stationary Center Spin Hub */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="w-11 h-11 rounded-full bg-[#fffbeb] border-[3px] border-[#78350f] shadow-md flex items-center justify-center group-hover:scale-105 transition-transform">
              <span className="text-[10px] font-black text-[#b45309]">
                {wheelSpinning ? '...' : 'หมุน!'}
              </span>
            </div>
          </div>
        </button>
      </div>

      {wheelWonSlot && (
        <div className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 border-2 border-emerald-400 text-xs font-black text-emerald-800 shadow-xs">
          ยินดีด้วย! ได้รับ {wheelWonSlot.labelTh}
        </div>
      )}

      <button
        type="button"
        disabled={!canSpin}
        onClick={onSpinWheel}
        className="game-btn-rose w-full max-w-xs min-h-[42px] px-4 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
      >
        {wheelSpinning
          ? 'กำลังหมุนวงล้อ...'
          : spinAvailable
            ? 'หมุนวงล้อฟรีวันนี้!'
            : canPayExtraSpin
              ? `หมุนเพิ่มอีกครั้ง (${EXTRA_LUCKY_WHEEL_COST} 🪙)`
              : `หมุนฟรีครบแล้ว (ต้องใช้ ${EXTRA_LUCKY_WHEEL_COST} 🪙)`}
      </button>

      {!spinAvailable && (
        <p className="text-[11px] font-bold text-[#6e5c46] text-center">
          ใช้สิทธิ์หมุนฟรีวันนี้ไปแล้ว · หมุนเพิ่มได้ตลอดด้วย {EXTRA_LUCKY_WHEEL_COST} เหรียญ (มี {coins.toLocaleString()} 🪙)
        </p>
      )}
    </div>
  );
};

export const GardenBoardSet: React.FC<GardenBoardSetProps> = ({
  activeBoard,
  onClose,
  lang,
  farmState,
  nowMs,
  playerGems,
  todayDate,
  sellMultiplier,
  disciplineSummary,
  hasGoldenStreakBuff,
  focusBuildingId,
  setFocusBuildingId,
  cafeTab,
  setCafeTab,
  tradeTab,
  setTradeTab,
  eventsTab,
  setEventsTab,
  onStartProduction,
  onCollectJob,
  onCollectAllBuilding,
  onSpeedUpJob,
  onJumpToBuild,
  onFulfillVisitor,
  onDismissVisitor,
  onFulfillOrder,
  roadsideItemKey,
  setRoadsideItemKey,
  roadsideQty,
  setRoadsideQty,
  roadsidePrice,
  setRoadsidePrice,
  onListRoadside,
  onBuySeed,
  onSellBarn,
  onExchangeGems,
  rewardItems,
  onRedeemReward,
  wheelSpinning,
  wheelAngle,
  wheelWonSlot,
  spinAvailable,
  onSpinWheel,
  achievementsList,
  onClaimAchievement,
  activeQuestion,
  quizPicked,
  quizUsedToday,
  onAnswerQuiz,
  onNextQuiz,
  lifeAutoPromptEnabled,
  onToggleLifeAutoPrompt,
  onLaunchSubjectScenario,
  neighbors,
  visitingNeighbor,
  setVisitingNeighbor,
  isStaff,
  onHelpNeighbor,
  onBuyFromNeighbor,
  onTeacherGift,
  onClaimChest,
  onClaimBeginnerPack,
  dailyDirtAds,
  onBuyDailyDirtAd,
  onOpenChest,
  charDraft,
  setCharDraft,
  onSaveCharacter,
  onSwitchCareer,
  onClaimCareerGrant,
  onBuyCapitalToken,
  careerAlignment,
  onClaimAiCareerFarmBonus,
  cityCareerId,
  onSwitchToCityCareer,
}) => {
  const queue = farmState.productionQueue || [];
  const activeRoadsideCount = (farmState.roadsideShop || []).filter((l) => !l.sold).length;
  const totalBarnItems = (Object.values(farmState.barn) as number[]).reduce((a, b) => a + b, 0);
  const totalGoodsItems = (Object.values(farmState.goods || {}) as number[]).reduce((a, b) => a + b, 0);
  const activeCareer = CAREER_MAP[farmState.activeCareerId || 'agri_farmer'] || CAREER_CATALOG[0];
  const capitalTokens = farmState.capitalTokens ?? 0;
  const claimedGrants = new Set(farmState.claimedCareerGrants || []);

  return (
    <>
      {/* 1. PRODUCTION CHAIN & ACTIVE CRAFTING QUEUE */}
      <GameFloatingBoard
        isOpen={activeBoard === 'craft'}
        onClose={onClose}
        title={lang === 'th' ? 'สายการผลิต ประมง & กิจการอาชีพ' : 'Production, Fishery & Career Crafts'}
        subtitle={
          lang === 'th'
            ? 'ปลูกผักผลไม้ & เลี้ยงปลา-กุ้ง → แปรรูปอาหาร หัตถกรรม & กระเช้าออนไลน์'
            : 'Harvest & aquaculture → Process Thai cuisine, crafts & gifts'
        }
        icon={<GardenMortarCraftIcon className="w-6 h-6" />}
      >
        {/* Building Filter Pills */}
        <div className="game-tab-tray p-1 rounded-xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFocusBuildingId(null)}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-black whitespace-nowrap shrink-0 cursor-pointer transition ${
              focusBuildingId === null
                ? 'game-btn-emerald'
                : 'text-[#5b4935] hover:text-[#2c2218]'
            }`}
          >
            ทั้งหมด ({PRODUCT_CATALOG.length})
          </button>
          {PRODUCTION_FILTER_BUILDINGS.map((bId) => {
            const bDef = BUILDING_MAP[bId];
            const readyCount = queue.filter((j) => j.buildingId === bId && nowMs >= j.readyAtMs).length;
            const runningCount = queue.filter((j) => j.buildingId === bId && nowMs < j.readyAtMs).length;
            const isActive = focusBuildingId === bId;
            return (
              <button
                key={bId}
                type="button"
                onClick={() => setFocusBuildingId(bId)}
                className={`min-h-[34px] px-2.5 rounded-lg text-xs font-black whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer transition ${
                  isActive
                    ? 'game-btn-amber'
                    : 'text-[#5b4935] hover:text-[#2c2218]'
                }`}
              >
                <GardenBuildingBadgeIcon buildingId={bId} className="w-4 h-4 shrink-0" />
                <span>{bDef.nameTh}</span>
                {(readyCount > 0 || runningCount > 0) && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums ${
                      readyCount > 0 ? 'bg-emerald-500 text-white' : 'bg-black/15 text-current'
                    }`}
                  >
                    {readyCount > 0 ? `✓${readyCount}` : runningCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Active Production Queue Strip */}
        {queue.length > 0 && (
          <div className="game-slot rounded-2xl p-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-[#2c2218]">
                คิวกำลังผลิต ({queue.length})
              </span>
              {focusBuildingId &&
                queue.some((j) => j.buildingId === focusBuildingId && nowMs >= j.readyAtMs) && (
                  <button
                    type="button"
                    onClick={() => onCollectAllBuilding(focusBuildingId)}
                    className="game-btn-emerald min-h-[28px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer"
                  >
                    เก็บทั้งหมด
                  </button>
                )}
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {queue.map((job) => {
                const prod = PRODUCT_MAP[job.productId];
                const totalMs = Math.max(1000, job.readyAtMs - job.startedAtMs);
                const elapsedMs = Math.max(0, nowMs - job.startedAtMs);
                const pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
                const isReady = nowMs >= job.readyAtMs;
                const remainSec = Math.max(1, Math.ceil((job.readyAtMs - nowMs) / 1000));
                return (
                  <div
                    key={job.id}
                    className={`w-[152px] shrink-0 rounded-xl p-2 flex flex-col gap-1.5 ${
                      isReady
                        ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-400'
                        : 'game-card'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <GardenItemIcon kind="product" id={job.productId} className="w-6 h-6 shrink-0" />
                      <span className="text-[11px] font-black text-[#2c2218] truncate">
                        {prod.nameTh}
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#eadbbd] overflow-hidden">
                      <div
                        className={`h-full transition-all ${isReady ? 'bg-emerald-500' : 'bg-amber-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {isReady ? (
                      <button
                        type="button"
                        onClick={() => onCollectJob(job.id)}
                        className="game-btn-emerald w-full min-h-[28px] rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>รับเข้าคลัง</span>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black text-amber-800 tabular-nums inline-flex items-center gap-0.5">
                          <Clock className="w-3 h-3" />
                          {remainSec}s
                        </span>
                        <button
                          type="button"
                          onClick={() => onSpeedUpJob(job.id)}
                          disabled={farmState.coins < 10}
                          className="game-btn-amber min-h-[24px] px-2 rounded-lg disabled:opacity-45 text-[10px] font-black inline-flex items-center gap-0.5 cursor-pointer tabular-nums"
                        >
                          <Zap className="w-2.5 h-2.5" />
                          <span>10🪙</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recipe Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {PRODUCT_CATALOG.filter((p) => !focusBuildingId || p.sourceBuildingId === focusBuildingId).map((prod) => {
            const hasBuilt = farmState.tiles.some(
              (t) => t.kind === 'building' && t.buildingId === prod.sourceBuildingId
            );
            const maxSlots = getBuildingMaxQueueSlots(farmState, prod.sourceBuildingId);
            const curSlots = queue.filter((j) => j.buildingId === prod.sourceBuildingId).length;
            const hasIngredients = prod.ingredients.every((ing) =>
              ing.kind === 'crop'
                ? (farmState.barn[ing.id as CropId] || 0) >= ing.qty
                : (farmState.goods?.[ing.id as ProductId] || 0) >= ing.qty
            );
            const canQueue = hasBuilt && hasIngredients && curSlots < maxSlots;
            const ownedCount = farmState.goods?.[prod.id] || 0;

            return (
              <div
                key={prod.id}
                className="game-card rounded-2xl p-3 flex flex-col justify-between gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="game-slot w-10 h-10 rounded-xl flex items-center justify-center shrink-0">
                      <GardenItemIcon kind="product" id={prod.id} className="w-7 h-7" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-black text-[#2c2218] truncate">
                        {prod.nameTh} <span className="text-[11px] font-mono text-emerald-700">×{ownedCount}</span>
                      </p>
                      <p className="text-[10px] font-semibold text-[#6e5c46] truncate">
                        {BUILDING_MAP[prod.sourceBuildingId].nameTh} · ⏱ {prod.craftTimeSec}s
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-black text-amber-700 tabular-nums shrink-0">
                    {prod.sellPrice}🪙
                  </span>
                </div>

                {/* Compact Ingredient Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {prod.ingredients.map((ing) => {
                    const have =
                      ing.kind === 'crop'
                        ? farmState.barn[ing.id as CropId] || 0
                        : farmState.goods?.[ing.id as ProductId] || 0;
                    const name =
                      ing.kind === 'crop'
                        ? CROP_MAP[ing.id as CropId].nameTh
                        : PRODUCT_MAP[ing.id as ProductId].nameTh;
                    const ok = have >= ing.qty;
                    return (
                      <span
                        key={`${ing.kind}-${ing.id}`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold tabular-nums border ${
                          ok
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : 'bg-rose-50 border-rose-300 text-rose-700'
                        }`}
                      >
                        <GardenItemIcon kind={ing.kind} id={ing.id} className="w-3.5 h-3.5" />
                        <span>{name}</span>
                        <span>{have}/{ing.qty}</span>
                      </span>
                    );
                  })}
                </div>

                {hasBuilt ? (
                  <button
                    type="button"
                    disabled={!canQueue}
                    onClick={() => onStartProduction(prod.id)}
                    className="game-btn-emerald w-full min-h-[34px] rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    {curSlots >= maxSlots
                      ? `คิวเต็ม (${curSlots}/${maxSlots})`
                      : hasIngredients
                        ? `เริ่มผลิต (${curSlots}/${maxSlots})`
                        : 'วัตถุดิบยังไม่พอ'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onJumpToBuild(prod.sourceBuildingId)}
                    className="game-btn-amber w-full min-h-[34px] rounded-xl text-xs font-black cursor-pointer"
                  >
                    สร้าง {BUILDING_MAP[prod.sourceBuildingId].nameTh}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </GameFloatingBoard>

      {/* 2. GARDEN CAFE GUESTS & DELIVERY ORDERS */}
      <GameFloatingBoard
        isOpen={activeBoard === 'cafe'}
        onClose={onClose}
        title={lang === 'th' ? 'คาเฟ่ในสวน & รถส่งตลาด' : 'Garden Cafe & Delivery Orders'}
        subtitle={`เสิร์ฟแขกในสวนหรือจัดส่งตลาดเพื่อรับเหรียญ ดาว และเพชร (${playerGems}💎)`}
        icon={<GardenCafeCupIcon className="w-6 h-6" />}
      >
        <div className="relative h-28 sm:h-36 rounded-2xl overflow-hidden border border-[#c8a165]/70 bg-gradient-to-br from-emerald-950 to-amber-950 shadow-md">
          <img
            src={farmCottageBarnImg}
            alt="คาเฟ่ในสวนและโรงนาไม้ 3 มิติ"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
            <div>
              <p className="text-xs sm:text-sm font-black text-amber-100">ลานคาเฟ่สวนพฤกษา & ครัวแปรรูป</p>
              <p className="text-[10px] text-amber-200/90 tabular-nums">
                แขกรอเสิร์ฟ {farmState.visitorQueue.length} ท่าน · ออเดอร์ตลาด {farmState.marketOrders.length} รายการ
              </p>
            </div>
          </div>
        </div>

        <div className="game-tab-tray p-1 rounded-xl flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setCafeTab('visitors')}
            className={`flex-1 min-h-[36px] rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
              cafeTab === 'visitors' ? 'game-btn-amber' : 'text-[#5b4935] hover:text-[#2c2218]'
            }`}
          >
            <GardenCafeCupIcon className="w-4 h-4" />
            <span>ลูกค้าคาเฟ่ในสวน ({farmState.visitorQueue.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setCafeTab('orders')}
            className={`flex-1 min-h-[36px] rounded-lg text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${
              cafeTab === 'orders' ? 'game-btn-emerald' : 'text-[#5b4935] hover:text-[#2c2218]'
            }`}
          >
            <Truck className="w-4 h-4" />
            <span>รถส่งตลาดชุมชน ({farmState.marketOrders.length})</span>
          </button>
        </div>

        {cafeTab === 'visitors' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {farmState.visitorQueue.map((vis) => {
              const have =
                vis.itemKind === 'crop'
                  ? farmState.barn[vis.itemId as CropId] || 0
                  : farmState.goods?.[vis.itemId as ProductId] || 0;
              const itemName =
                vis.itemKind === 'crop'
                  ? CROP_MAP[vis.itemId as CropId]?.nameTh
                  : PRODUCT_MAP[vis.itemId as ProductId]?.nameTh;
              const quota = getNpcDailyQuotaStatus(farmState, vis.npcId, todayDate, vis.dailyQuotaLimit || 3);
              const gemReward = vis.rewardGems ?? 2;
              const ready = have >= vis.quantity && quota.remaining > 0;
              return (
                <div
                  key={vis.id}
                  className="game-card rounded-2xl p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <NpcGardenPortrait npcId={vis.npcId} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-black text-[#2c2218] truncate">{vis.nameTh}</p>
                        <span className="text-[10px] font-black text-amber-700 tabular-nums shrink-0">
                          {quota.remaining}/{quota.limit}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6e5c46] line-clamp-2 mt-0.5">
                        “{vis.dialogueTh}”
                      </p>
                    </div>
                  </div>

                  <div className="game-slot rounded-xl px-2.5 py-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <GardenItemIcon kind={vis.itemKind} id={vis.itemId} className="w-6 h-6 shrink-0" />
                      <span className="text-xs font-black text-[#2c2218] truncate tabular-nums">
                        {itemName} ({have}/{vis.quantity})
                      </span>
                    </div>
                    <span className="text-[11px] font-black text-emerald-700 tabular-nums shrink-0">
                      +{vis.rewardCoins}🪙 +{gemReward}💎
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDismissVisitor(vis.id)}
                      className="game-btn-cream min-h-[36px] px-3 rounded-xl text-[11px] font-black cursor-pointer"
                    >
                      คนถัดไป
                    </button>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onFulfillVisitor(vis.id)}
                      className="game-btn-amber flex-1 min-h-[36px] rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                    >
                      {quota.remaining <= 0
                        ? 'ครบโควตาวันนี้'
                        : ready
                          ? 'เสิร์ฟเลย!'
                          : 'ของยังไม่พอ'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {farmState.marketOrders.map((order) => {
              const crop = CROP_MAP[order.cropId];
              const ownedCrop = farmState.barn[order.cropId] || 0;
              const prod = order.productId ? PRODUCT_MAP[order.productId] : null;
              const ownedProd = order.productId ? farmState.goods?.[order.productId] || 0 : 0;
              const ready =
                ownedCrop >= order.quantity &&
                (!order.productId || !order.productQty || ownedProd >= order.productQty);
              return (
                <div
                  key={order.id}
                  className={`rounded-2xl p-3 flex flex-col justify-between gap-2.5 ${
                    ready
                      ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-2 border-emerald-400'
                      : 'game-card'
                  }`}
                >
                  <p className="text-xs font-black text-[#2c2218] line-clamp-2">{order.titleTh}</p>
                  <div className="space-y-1.5">
                    <div className="game-slot flex items-center gap-2 rounded-xl px-2 py-1.5">
                      <GardenItemIcon kind="crop" id={order.cropId} className="w-5 h-5 shrink-0" />
                      <span className="text-[11px] font-bold text-[#2c2218] truncate tabular-nums">
                        {crop.nameTh}: {ownedCrop}/{order.quantity}
                      </span>
                    </div>
                    {prod && order.productId && order.productQty && (
                      <div className="game-slot flex items-center gap-2 rounded-xl px-2 py-1.5">
                        <GardenItemIcon kind="product" id={order.productId} className="w-5 h-5 shrink-0" />
                        <span className="text-[11px] font-bold text-[#2c2218] truncate tabular-nums">
                          {prod.nameTh}: {ownedProd}/{order.productQty}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-black text-center text-amber-800 tabular-nums">
                      +{order.rewardCoins}🪙 · +1★ · +{order.rewardGems}💎
                    </p>
                    <button
                      type="button"
                      disabled={!ready}
                      onClick={() => onFulfillOrder(order.id)}
                      className="game-btn-emerald w-full min-h-[36px] rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>{ready ? 'ส่งตลาด!' : 'ของไม่ครบ'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </GameFloatingBoard>

      {/* 3. TRADING, SEEDS, BARN & CLASSROOM REWARDS */}
      <GameFloatingBoard
        isOpen={activeBoard === 'trade'}
        onClose={onClose}
        title={lang === 'th' ? 'ร้านเมล็ด · ซุ้มหน้าสวน & คลังรางวัล' : 'Garden Market, Seeds & Rewards'}
        subtitle={`เหรียญ ${farmState.coins.toLocaleString()}🪙 · เพชร ${playerGems}💎${sellMultiplier > 1 ? ` · โบนัสเตาอบ +${Math.round((sellMultiplier - 1) * 100)}%` : ''}`}
        icon={<GardenStallIcon className="w-6 h-6" />}
      >
        <div className="relative h-28 sm:h-36 rounded-2xl overflow-hidden border-2 border-[#e1cca3] bg-gradient-to-br from-amber-100 to-emerald-100 shadow-md">
          <img
            src={farmMarketOrdersImg}
            alt="ซุ้มขายผลผลิตหน้าสวนและรถส่งของ 3 มิติ"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute inset-x-3 bottom-2.5 flex items-end justify-between gap-2">
            <div>
              <p className="text-xs sm:text-sm font-black text-white">ซุ้มผลผลิตชุมชน & คลังสินค้า</p>
              <p className="text-[10px] text-amber-100 tabular-nums">
                ผลผลิตในคลัง {totalBarnItems} ชิ้น · สินค้าแปรรูป {totalGoodsItems} ชิ้น
              </p>
            </div>
          </div>
        </div>

        <div className="game-tab-tray p-1 rounded-xl flex items-center gap-1.5">
          {[
            { id: 'seeds_barn' as const, label: `เมล็ด & คลัง (${totalBarnItems + totalGoodsItems})` },
            { id: 'roadside' as const, label: `ซุ้มหน้าสวน (${activeRoadsideCount}/6)` },
            { id: 'rewards' as const, label: `รางวัลครู (${rewardItems.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTradeTab(t.id)}
              className={`flex-1 min-h-[34px] px-2 rounded-lg text-[11px] sm:text-xs font-black whitespace-nowrap cursor-pointer transition ${
                tradeTab === t.id ? 'game-btn-emerald' : 'text-[#5b4935] hover:text-[#2c2218]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tradeTab === 'seeds_barn' && (
          <div className="space-y-3">
            {!farmState.claimedBeginnerPack && onClaimBeginnerPack && (
              <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-900">
                    ชุดเสบียงฝึกหัดมือใหม่ฟรี (Starter Boost)
                  </p>
                  <p className="text-[11px] font-semibold text-emerald-800 tabular-nums">
                    +12💧 น้ำ · +200🪙 เหรียญ · +4🌱 ปุ๋ย · +16 เมล็ดพันธุ์ · +4 ผลผลิตในคลัง
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClaimBeginnerPack}
                  className="game-btn-emerald min-h-[34px] px-3 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>รับชุดฝึกหัดฟรี!</span>
                </button>
              </div>
            )}
            <div className="space-y-1.5">
              <p className="text-xs font-black text-[#2c2218]">ซื้อเมล็ดพันธุ์ลงแปลง</p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CROP_CATALOG.map((crop) => {
                  const unlocked = isCropUnlocked(crop.id, farmState, disciplineSummary.submittedHomeworkCount);
                  const ownedSeeds = farmState.seeds[crop.id] || 0;
                  return (
                    <button
                      key={crop.id}
                      type="button"
                      disabled={!unlocked || farmState.coins < crop.seedCost}
                      onClick={() => onBuySeed(crop.id)}
                      className="game-card rounded-xl hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed p-2 flex items-center justify-between gap-1.5 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GardenItemIcon kind="crop" id={crop.id} className="w-6 h-6 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-[#2c2218] truncate">{crop.nameTh}</p>
                          <p className="text-[10px] font-bold text-[#6e5c46] tabular-nums">
                            มี {ownedSeeds} · {unlocked ? `${crop.seedCost}🪙` : `Lv.${crop.unlockTownLevel}`}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-black text-[#2c2218]">คลังผลผลิต & สินค้าแปรรูป</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CROP_CATALOG.filter((c) => (farmState.barn[c.id] || 0) > 0).map((crop) => {
                  const qty = farmState.barn[crop.id] || 0;
                  const price = Math.round(crop.sellPrice * sellMultiplier);
                  return (
                    <div
                      key={crop.id}
                      className="game-card rounded-xl p-2 flex items-center justify-between gap-1.5"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <GardenItemIcon kind="crop" id={crop.id} className="w-6 h-6 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-[11px] font-black text-[#2c2218] truncate">{crop.nameTh}</p>
                          <p className="text-[10px] text-[#6e5c46] tabular-nums">คลัง {qty}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSellBarn(crop.id)}
                        className="game-btn-emerald min-h-[28px] px-2 rounded-lg text-[10px] font-black whitespace-nowrap cursor-pointer tabular-nums shrink-0"
                      >
                        ขาย +{price}🪙
                      </button>
                    </div>
                  );
                })}
                {PRODUCT_CATALOG.filter((p) => (farmState.goods?.[p.id] || 0) > 0).map((prod) => (
                  <div
                    key={prod.id}
                    className="rounded-xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-50 to-teal-50 p-2 flex items-center gap-1.5"
                  >
                    <GardenItemIcon kind="product" id={prod.id} className="w-6 h-6 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-black text-[#2c2218] truncate">{prod.nameTh}</p>
                      <p className="text-[10px] font-bold text-emerald-700 tabular-nums">
                        มี {farmState.goods?.[prod.id] || 0} · {prod.sellPrice}🪙
                      </p>
                    </div>
                  </div>
                ))}
                {totalBarnItems === 0 && totalGoodsItems === 0 && (
                  <p className="col-span-full text-center text-xs text-[#6e5c46] py-4">
                    ยังไม่มีผลผลิตในคลัง ลองเก็บเกี่ยวพืชผลในสวนก่อนนะ!
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {tradeTab === 'roadside' && (
          <div className="space-y-3">
            <div className="game-card rounded-2xl p-2.5 grid grid-cols-1 sm:grid-cols-5 gap-2">
              <select
                value={roadsideItemKey}
                onChange={(e) => {
                  const val = e.target.value;
                  setRoadsideItemKey(val);
                  const [kind, id] = val.split(':');
                  const unitPrice =
                    kind === 'product'
                      ? PRODUCT_MAP[id as ProductId]?.sellPrice || 50
                      : CROP_MAP[id as CropId]?.sellPrice || 25;
                  setRoadsidePrice(Math.round(unitPrice * roadsideQty * 1.15));
                }}
                className="sm:col-span-2 min-h-[36px] px-2 rounded-xl border-2 border-[#dec99e] bg-white text-xs font-bold text-[#2c2218]"
              >
                {CROP_CATALOG.map((c) => (
                  <option key={`crop:${c.id}`} value={`crop:${c.id}`}>
                    {c.nameTh} (มี {farmState.barn[c.id] || 0})
                  </option>
                ))}
                {PRODUCT_CATALOG.map((p) => (
                  <option key={`product:${p.id}`} value={`product:${p.id}`}>
                    {p.nameTh} (มี {farmState.goods?.[p.id] || 0})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={roadsideQty}
                onChange={(e) => setRoadsideQty(Math.max(1, Number(e.target.value) || 1))}
                aria-label="จำนวน"
                className="min-h-[36px] px-2 rounded-xl border-2 border-[#dec99e] bg-white text-xs font-bold text-[#2c2218] tabular-nums"
              />
              <input
                type="number"
                min={1}
                max={9999}
                value={roadsidePrice}
                onChange={(e) => setRoadsidePrice(Math.max(1, Number(e.target.value) || 1))}
                aria-label="ราคาเหรียญ"
                className="min-h-[36px] px-2 rounded-xl border-2 border-[#dec99e] bg-white text-xs font-bold text-[#2c2218] tabular-nums"
              />
              <button
                type="button"
                onClick={onListRoadside}
                className="game-btn-emerald min-h-[36px] px-3 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>วางขาย</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {farmState.roadsideShop.length === 0 ? (
                <p className="col-span-full text-center text-xs text-[#6e5c46] py-5">
                  ซุ้มหน้าสวนยังว่างอยู่ เลือกสินค้าด้านบนเพื่อวางขายให้เพื่อนร่วมโรงเรียน
                </p>
              ) : (
                farmState.roadsideShop.map((item) => {
                  const label =
                    item.itemKind === 'crop'
                      ? CROP_MAP[item.itemId as CropId]?.nameTh
                      : PRODUCT_MAP[item.itemId as ProductId]?.nameTh;
                  return (
                    <div key={item.id} className="game-slot rounded-xl p-2.5 flex items-center gap-2">
                      <GardenItemIcon kind={item.itemKind} id={item.itemId} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[11px] font-black text-[#2c2218] truncate">
                          {label} ×{item.quantity}
                        </p>
                        <p className="text-[11px] font-bold text-amber-700 tabular-nums">
                          {item.priceCoins}🪙 · {item.sold ? 'ขายแล้ว ✓' : 'วางขายอยู่'}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {tradeTab === 'rewards' && (
          <div className="space-y-3">
            <div className="rounded-2xl border-2 border-sky-300 bg-gradient-to-r from-sky-50 to-cyan-50 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GardenGemCrest className="w-7 h-7 shrink-0" />
                <div>
                  <p className="text-xs font-black text-[#2c2218]">
                    แลกเหรียญสวนเป็นเพชร ({playerGems} 💎)
                  </p>
                  <p className="text-[10px] font-semibold text-[#6e5c46]">
                    สะสมเพชรเพื่อแลกไอเทมรางวัลของคุณครู
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={farmState.coins < 50}
                onClick={onExchangeGems}
                className="game-btn-sky min-h-[36px] px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer tabular-nums"
              >
                50🪙 → +10💎
              </button>
            </div>

            {rewardItems.length === 0 ? (
              <p className="text-center text-xs text-[#6e5c46] py-5">ยังไม่มีของรางวัลจากคุณครูในขณะนี้</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {rewardItems.map((item) => {
                  const canAfford = playerGems >= item.costGems && item.stock > 0;
                  return (
                    <div key={item.id} className="game-card rounded-2xl p-3 flex flex-col justify-between gap-2">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-black text-[#2c2218]">{item.titleTh}</p>
                        <span className="text-xs font-black text-sky-700 tabular-nums shrink-0">
                          {item.costGems}💎
                        </span>
                      </div>
                      <p className="text-[11px] text-[#6e5c46] line-clamp-2">{item.descriptionTh}</p>
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onRedeemReward(item)}
                        className="game-btn-amber w-full min-h-[34px] rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                      >
                        {item.stock <= 0 ? 'หมดสต็อก' : canAfford ? `แลกรางวัล (${item.stock} ชิ้น)` : `ต้องการ ${item.costGems}💎`}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </GameFloatingBoard>

      {/* 4. DAILY EVENTS & 8 LIFE SUBJECTS */}
      <GameFloatingBoard
        isOpen={activeBoard === 'events'}
        onClose={onClose}
        title={lang === 'th' ? 'วิชาชีวิตจริง & กิจกรรมสวน' : 'Life Subjects & Events'}
        subtitle="บูรณาการ 8 กลุ่มสาระ · วงล้อนำโชค · ภารกิจสวน"
        icon={<GardenEventsIcon className="w-6 h-6" />}
      >
        <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5">
          {[
            { id: 'subjects' as const, label: 'วิชาชีวิต (8 แขนง)' },
            { id: 'wheel' as const, label: spinAvailable ? 'วงล้อ (ฟรี!)' : 'วงล้อนำโชค' },
            {
              id: 'achievements' as const,
              label: `ภารกิจ (${achievementsList.filter((a) => a.completed && !a.claimed).length})`,
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEventsTab(t.id)}
              className={`flex-1 min-h-[38px] px-2 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer transition ${
                eventsTab === t.id || (t.id === 'subjects' && eventsTab === 'quiz')
                  ? 'game-btn-amber'
                  : 'text-[#5b4935] hover:bg-white/60'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {eventsTab === 'wheel' && (
          <LuckySpinWheelPanel
            wheelAngle={wheelAngle}
            wheelSpinning={wheelSpinning}
            wheelWonSlot={wheelWonSlot}
            spinAvailable={spinAvailable}
            coins={farmState.coins}
            onSpinWheel={onSpinWheel}
          />
        )}

        {eventsTab === 'achievements' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {achievementsList.map((ach) => {
              const pct = Math.min(100, Math.round((ach.current / ach.target) * 100));
              return (
                <div
                  key={ach.id}
                  className="game-card rounded-2xl p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-black text-[#2c2218] truncate">{ach.titleTh}</p>
                      <span className="text-[11px] font-bold text-[#6e5c46] tabular-nums">
                        {Math.min(ach.current, ach.target)}/{ach.target}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6e5c46]">{ach.descTh}</p>
                    <div className="game-slot w-full h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-amber-700 tabular-nums">
                      +{ach.rewardCoins}🪙 +{ach.rewardStars}★
                    </span>
                    <button
                      type="button"
                      disabled={!ach.completed || ach.claimed}
                      onClick={() => onClaimAchievement(ach.id)}
                      className={`min-h-[30px] px-3 rounded-lg text-[11px] font-black cursor-pointer ${
                        ach.claimed
                          ? 'game-btn-cream opacity-60 cursor-default'
                          : ach.completed
                            ? 'game-btn-emerald'
                            : 'game-btn-cream opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {ach.claimed ? 'รับแล้ว ✓' : ach.completed ? 'รับรางวัล' : 'ยังไม่ครบ'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {eventsTab === 'subjects' && (
          <LifeSubjectsMatrixPanel
            farmState={farmState}
            lifeAutoPromptEnabled={lifeAutoPromptEnabled}
            onToggleLifeAutoPrompt={onToggleLifeAutoPrompt}
            onLaunchSubjectScenario={onLaunchSubjectScenario}
          />
        )}

        {eventsTab === 'quiz' && activeQuestion && (
          <div className="space-y-3">
            <div className="game-card rounded-2xl p-3.5 space-y-2.5">
              <p className="text-[11px] font-bold text-emerald-700">
                คลังควิซจากครู · {activeQuestion.subject} · โควตาวันนี้ {quizUsedToday}/3 (ตอบถูก +2💧 +1✨ +18🪙)
              </p>
              <p className="text-xs sm:text-sm font-black text-[#2c2218]">
                {activeQuestion.questionTh}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeQuestion.options.map((opt, idx) => {
                  const isSelected = quizPicked === idx;
                  const isCorrect = idx === activeQuestion.correctIndex;
                  let cls = 'game-btn-cream';
                  if (quizPicked !== null) {
                    if (isCorrect) cls = 'border-2 border-emerald-500 bg-gradient-to-b from-emerald-50 to-emerald-100 text-emerald-900';
                    else if (isSelected) cls = 'border-2 border-rose-500 bg-gradient-to-b from-rose-50 to-rose-100 text-rose-900';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={quizPicked !== null}
                      onClick={() => onAnswerQuiz(idx)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer transition ${cls}`}
                    >
                      {idx + 1}. {opt}
                    </button>
                  );
                })}
              </div>
              {quizPicked !== null && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <p className="text-[11px] text-[#6e5c46] flex-1">{activeQuestion.explanationTh}</p>
                  <button
                    type="button"
                    onClick={onNextQuiz}
                    className="game-btn-sky min-h-[36px] px-4 rounded-xl text-xs font-black cursor-pointer shrink-0"
                  >
                    ข้อถัดไป
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </GameFloatingBoard>

      {/* 5. NEIGHBORS GARDEN VISIT */}
      <GameFloatingBoard
        isOpen={activeBoard === 'town'}
        onClose={() => {
          setVisitingNeighbor(null);
          onClose();
        }}
        title={visitingNeighbor ? `สวนของ ${visitingNeighbor.ownerName}` : 'เยี่ยมชมสวนเพื่อนร่วมโรงเรียน'}
        subtitle={
          visitingNeighbor
            ? `Lv.${getTownLevelFromXp(visitingNeighbor.farmXp).level} · แตะแปลงเพื่อนช่วยรดน้ำหรือเลือกซื้อของจากซุ้มหน้าสวน`
            : 'ช่วยรดน้ำรับ +15🪙 +12 XP และแวะอุดหนุนผลผลิตจากซุ้มของเพื่อน'
        }
        icon={<GardenNeighborsIcon className="w-6 h-6" />}
        maxWidth="max-w-3xl"
      >
        {visitingNeighbor ? (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setVisitingNeighbor(null)}
                className="game-btn-cream min-h-[34px] px-3 rounded-xl text-xs font-bold cursor-pointer"
              >
                ← รายชื่อเพื่อน
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onHelpNeighbor(visitingNeighbor)}
                  className="game-btn-sky min-h-[34px] px-3 rounded-xl text-xs font-black cursor-pointer"
                >
                  ช่วยรดน้ำสวนเพื่อน 💧
                </button>
                {isStaff && (
                  <button
                    type="button"
                    onClick={() => onTeacherGift(visitingNeighbor)}
                    className="game-btn-amber min-h-[34px] px-3 rounded-xl text-xs font-black cursor-pointer"
                  >
                    ครูส่งกล่องกำลังใจ 🎁
                  </button>
                )}
              </div>
            </div>

            <IsometricFarmBoard
              tiles={visitingNeighbor.tiles}
              selectedTileIndex={null}
              activeTool="water"
              todayDate={todayDate}
              farmName={visitingNeighbor.farmName}
              ownerName={visitingNeighbor.ownerName}
              ownerCharacter={visitingNeighbor.ownerCharacter}
              readOnly
              allowNeighborCropWater
              feedbacks={[]}
              lang={lang}
              onTileActivate={(tileIdx) => onHelpNeighbor(visitingNeighbor, tileIdx)}
            />

            {(visitingNeighbor.roadsideShop || []).some((l) => !l.sold) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visitingNeighbor.roadsideShop
                  .filter((l) => !l.sold)
                  .map((listing) => {
                    const label =
                      listing.itemKind === 'crop'
                        ? CROP_MAP[listing.itemId as CropId]?.nameTh
                        : PRODUCT_MAP[listing.itemId as ProductId]?.nameTh;
                    return (
                      <div
                        key={listing.id}
                        className="game-card rounded-xl p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GardenItemIcon kind={listing.itemKind} id={listing.itemId} className="w-6 h-6 shrink-0" />
                          <span className="text-xs font-black text-[#2c2218] truncate">
                            {label} ×{listing.quantity}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={farmState.coins < listing.priceCoins}
                          onClick={() => onBuyFromNeighbor(visitingNeighbor, listing.id)}
                          className="game-btn-emerald min-h-[32px] px-3 rounded-lg disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                        >
                          ซื้อ {listing.priceCoins}🪙
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        ) : neighbors.length === 0 ? (
          <p className="text-center text-xs text-[#6e5c46] py-6">ยังไม่มีสวนของเพื่อนในโรงเรียนนี้</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {neighbors.map((n) => {
              const isMe = n.userId === farmState.userId;
              const nLv = getTownLevelFromXp(n.farmXp).level;
              const nScore = calculateTownProsperity(n);
              const shopActive = (n.roadsideShop || []).filter((l) => !l.sold).length;
              return (
                <div
                  key={n.userId}
                  className="game-card rounded-2xl p-3 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#2c2218] truncate">
                      {n.farmName} {isMe ? '(สวนของฉัน)' : ''}
                    </p>
                    <p className="text-[11px] text-[#6e5c46] truncate tabular-nums">
                      {n.ownerName} · Lv.{nLv} · คะแนน {nScore}
                      {shopActive > 0 ? ` · ร้าน (${shopActive})` : ''}
                    </p>
                  </div>
                  {!isMe && (
                    <button
                      type="button"
                      onClick={() => setVisitingNeighbor(n)}
                      className="game-btn-emerald min-h-[34px] px-3 rounded-xl text-xs font-black inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <Users className="w-3.5 h-3.5" />
                      <span>เยี่ยมชม</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </GameFloatingBoard>

      {/* 6. DISCIPLINE CHEST */}
      <GameFloatingBoard
        isOpen={activeBoard === 'chest'}
        onClose={onClose}
        title={lang === 'th' ? 'กล่องเสบียงจากวินัยการเรียน' : 'Daily Discipline Supplies'}
        subtitle="เข้าเรียนตรงเวลา > 5 วัน ปลดล็อกปุ๋ยทองคำโตไว ×2 อัตโนมัติ"
        icon={<GardenGiftBasketIcon className="w-6 h-6" />}
        maxWidth="max-w-lg"
      >
        {hasGoldenStreakBuff && (
          <div className="rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-50 px-3 py-2 flex items-center gap-2 shadow-xs">
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <p className="text-xs font-black text-[#3b2608]">
              ปุ๋ยทองคำโตไว ×2 เปิดใช้งานอยู่ ({disciplineSummary.attendanceStreakDays} วันติด)
            </p>
          </div>
        )}
        <div className="space-y-2 text-xs text-[#2c2218]">
          <div className="game-slot rounded-xl px-3 py-2.5 flex items-center justify-between">
            <span className="font-bold">เช็กชื่อเข้าเรียนวันนี้</span>
            <span className="font-black text-emerald-700 tabular-nums">
              {disciplineSummary.attendanceStatusToday === 'present'
                ? `ตรงเวลา (${disciplineSummary.attendanceStreakDays} วันติด)`
                : disciplineSummary.attendanceStatusToday === 'late'
                  ? 'มาสาย'
                  : disciplineSummary.attendanceStatusToday === 'absent'
                    ? 'ขาดเรียน'
                    : 'ยังไม่มีข้อมูลวันนี้'}
            </span>
          </div>
          <div className="game-slot rounded-xl px-3 py-2.5 flex items-center justify-between">
            <span className="font-bold">การบ้าน & ความดี</span>
            <span className="font-black text-amber-800 tabular-nums">
              ส่งงาน {disciplineSummary.submittedHomeworkCount} · ความดี +{disciplineSummary.totalMeritPoints}
            </span>
          </div>
          {disciplineSummary.homeworkBonusLocked && (
            <p className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">งานค้าง: {disciplineSummary.pendingHomeworkTitles.join(', ')}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={onClaimChest}
          className={`w-full min-h-[42px] rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer transition ${
            disciplineSummary.hasAnythingToClaim
              ? 'game-btn-emerald'
              : 'game-btn-cream opacity-65'
          }`}
        >
          <Gift className="w-4 h-4" />
          <span>
            {disciplineSummary.hasAnythingToClaim
              ? `เปิดรับเสบียง (+${disciplineSummary.claimableWater}💧 +${disciplineSummary.claimableDailyFertilizer}🌱 +${disciplineSummary.claimableFertilizer}✨ +${disciplineSummary.claimableStars}★)`
              : 'รับเสบียงรอบล่าสุดครบแล้ว'}
          </span>
        </button>

        {!farmState.claimedBeginnerPack && onClaimBeginnerPack && (
          <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 to-teal-50 p-3 flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="min-w-0">
              <p className="text-xs font-black text-emerald-900">
                ของขวัญต้อนรับผู้เล่นฝึกหัดมือใหม่ 🎁
              </p>
              <p className="text-[11px] text-emerald-800 tabular-nums">
                +12💧 น้ำ · +200🪙 · +4🌱 ปุ๋ย · +3★ · เมล็ดข้าว-อัญชัน-ใบเตย-มะพร้าว-มะม่วง +16 ถุง
              </p>
            </div>
            <button
              type="button"
              onClick={onClaimBeginnerPack}
              className="game-btn-emerald min-h-[36px] px-3.5 rounded-xl text-xs font-black cursor-pointer shrink-0"
            >
              รับชุดมือใหม่ฟรี
            </button>
          </div>
        )}
      </GameFloatingBoard>

      {/* 7. DAILY DIRT GAZETTE */}
      <GameFloatingBoard
        isOpen={activeBoard === 'newspaper'}
        onClose={onClose}
        title={lang === 'th' ? 'ข่าวตลาดชุมชนในสวน' : 'Garden Market Gazette'}
        subtitle="สินค้าลดราคาจากสวนเพื่อนบ้านและพ่อค้าชุมชน"
        icon={<GardenGazetteIcon className="w-6 h-6" />}
      >
        <div className="rounded-2xl border-2 border-emerald-400 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 px-3 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-black text-emerald-900">
            {disciplineSummary.hasAnythingToClaim ? 'กล่องเสบียงวินัยพร้อมเปิดรับ!' : 'ดูสินค้าราคาพิเศษประจำวัน'}
          </span>
          <button
            type="button"
            onClick={onOpenChest}
            className="game-btn-emerald min-h-[32px] px-3 rounded-lg text-[11px] font-black cursor-pointer shrink-0"
          >
            กล่องเสบียง
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {dailyDirtAds.map((ad) => {
            const itemName =
              ad.itemKind === 'crop'
                ? CROP_MAP[ad.itemId as CropId]?.nameTh
                : PRODUCT_MAP[ad.itemId as ProductId]?.nameTh;
            return (
              <div
                key={ad.id}
                className="game-card rounded-2xl border-dashed border-[#c8a165] p-2.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <GardenItemIcon kind={ad.itemKind} id={ad.itemId} className="w-7 h-7 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#2c2218] truncate">
                      {itemName} ×{ad.quantity}
                    </p>
                    <p className="text-[10px] text-[#6e5c46] truncate">
                      {ad.farmName} ({ad.sellerName})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={farmState.coins < ad.priceCoins}
                  onClick={() => onBuyDailyDirtAd(ad)}
                  className="game-btn-amber min-h-[34px] px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer tabular-nums shrink-0"
                >
                  {ad.priceCoins}🪙
                </button>
              </div>
            );
          })}
        </div>
      </GameFloatingBoard>

      {/* 8. OWNER CHARACTER WARDROBE */}
      <GameFloatingBoard
        isOpen={activeBoard === 'character'}
        onClose={onClose}
        title={lang === 'th' ? 'แต่งตัวเจ้าของสวน' : 'Garden Owner Style'}
        subtitle="เลือกหมวกและชุดคู่ใจสำหรับเดินดูแลสวนคาเฟ่"
        maxWidth="max-w-lg"
      >
        <div className="game-card flex items-center gap-3 rounded-2xl p-3">
          <FarmOwnerPortraitSvg character={charDraft} className="w-16 h-16 rounded-full border-2 border-amber-400 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-black text-[#2c2218] truncate">{farmState.ownerName}</p>
            <p className="text-xs text-[#6e5c46]">
              {FARM_CHARACTER_PRESETS.find((p) => p.id === charDraft.styleId)?.nameTh}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {FARM_CHARACTER_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setCharDraft({ ...preset.defaultCharacter })}
              className={`p-2 rounded-xl flex items-center gap-2 text-left cursor-pointer transition ${
                charDraft.styleId === preset.id
                  ? 'border-2 border-emerald-500 bg-gradient-to-b from-emerald-50 to-teal-50 shadow-xs'
                  : 'game-btn-cream'
              }`}
            >
              <FarmOwnerPortraitSvg character={preset.defaultCharacter} className="w-9 h-9 rounded-full shrink-0" />
              <span className="text-[11px] font-black text-[#2c2218] leading-tight">{preset.nameTh}</span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5">
            {['#facc15', '#86efac', '#fb923c', '#38bdf8', '#f472b6'].map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`หมวก ${hex}`}
                onClick={() => setCharDraft((p) => ({ ...p, hatColor: hex }))}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer shadow-xs ${charDraft.hatColor === hex ? 'border-slate-900 scale-110' : 'border-white'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            {['#2563eb', '#059669', '#e11d48', '#d97706', '#7c3aed'].map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`ชุด ${hex}`}
                onClick={() => setCharDraft((p) => ({ ...p, outfitColor: hex }))}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer shadow-xs ${charDraft.outfitColor === hex ? 'border-slate-900 scale-110' : 'border-white'}`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={onSaveCharacter}
            className="game-btn-emerald min-h-[36px] px-4 rounded-xl text-xs font-black cursor-pointer"
          >
            บันทึก
          </button>
        </div>
      </GameFloatingBoard>

      {/* 9. COMPACT GAME GUIDE */}
      <GameFloatingBoard
        isOpen={activeBoard === 'guide'}
        onClose={onClose}
        title={lang === 'th' ? 'คู่มือเมืองอาชีพแสนสนุก' : 'Career Valley & Farm Guide'}
        maxWidth="max-w-lg"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="game-card rounded-2xl p-3 space-y-1">
            <p className="font-black text-emerald-700">1. เกษตร · ประมง · แปรรูป</p>
            <p className="text-[11px] text-[#6e5c46]">
              ปลูกผักบุ้ง พริก กะเพรา กล้วย แตงโม สับปะรด เลี้ยงปลานิลและกุ้งแม่น้ำ ทำต้มยำกุ้ง ปลาย่าง และเครื่องดื่มคาเฟ่
            </p>
          </div>
          <div className="game-card rounded-2xl p-3 space-y-1">
            <p className="font-black text-amber-700">2. สายอาชีพ & ทุนสร้างกิจการ</p>
            <p className="text-[11px] text-[#6e5c46]">
              ใช้บัตรทุนสร้างกิจการรับเงินตั้งต้น พิมพ์เขียว และวัตถุดิบ เพื่อลองสลับทำอาชีพประมง เชฟ ช่างฝีมือ หรือค้าขายออนไลน์
            </p>
          </div>
          <div className="game-card rounded-2xl p-3 space-y-1">
            <p className="font-black text-sky-700">3. 8 วิชาชีวิต & วินัยการเรียน</p>
            <p className="text-[11px] text-[#6e5c46]">
              ตอบคำถาม 8 วิชาในชีวิตจริงเพื่อรับเหรียญ-น้ำ-XP และเปิดกล่องเสบียงรับปุ๋ยทองคำ ×2
            </p>
          </div>
          <div className="game-card rounded-2xl p-3 space-y-1">
            <p className="font-black text-indigo-700">4. เล่นไวสไตล์เกม</p>
            <p className="text-[11px] text-[#6e5c46]">
              แตะหรือลากนิ้วผ่านแปลงเพื่อรดน้ำ-เก็บเกี่ยวรวดเดียว และแตะบนอาคารผลิตเพื่อรับสินค้าที่เสร็จทันที
            </p>
          </div>
        </div>
      </GameFloatingBoard>

      {/* 10. CAREERS & BUSINESS STARTUP CAPITAL HUB */}
      <GameFloatingBoard
        isOpen={activeBoard === 'careers'}
        onClose={onClose}
        title={lang === 'th' ? 'สายอาชีพ & ทุนสร้างกิจการ' : 'Careers & Startup Business Capital'}
        subtitle={`อาชีพในฟาร์ม: ${activeCareer.nameTh}${cityCareerId && CAREER_DEF_MAP[cityCareerId] ? ` · อาชีพในเมือง: ${CAREER_DEF_MAP[cityCareerId].nameTh}` : ''}`}
        icon={<GardenCareerIcon className="w-6 h-6" />}
        maxWidth="max-w-3xl"
      >
        {onSwitchToCityCareer && (
          <div className="rounded-2xl border-2 border-sky-400 bg-gradient-to-r from-[#E0F2FE] via-[#F0F9FF] to-[#ECFDF5] p-3.5 space-y-2.5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black text-[#2c2218]">
                  ไม่อยากปลูกผัก? เลือกอาชีพในเมืองจำลอง 3D ได้เลย
                </p>
                <p className="text-[11px] font-semibold text-[#475569]">
                  สมัครเป็นหมอ ตำรวจ CEO สถาปนิก วิศวกร หรือนายธนาคาร แล้วทำงานรับเงินเดือนในเมือง 3D ทันที
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSwitchToCityCareer()}
                className="game-btn-sky min-h-[34px] px-3 rounded-xl text-[11px] font-black cursor-pointer shrink-0 whitespace-nowrap"
              >
                เปิดกระดาน 16 อาชีพในเมือง 3D →
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  'doctor_medic',
                  'police_officer',
                  'business_ceo',
                  'software_dev',
                  'architect_builder',
                  'banker_finance',
                  'teacher_mentor',
                  'digital_creator',
                ] as LifeCityCareerId[]
              ).map((cid) => {
                const c = CAREER_DEF_MAP[cid];
                if (!c) return null;
                const activeCity = cityCareerId === cid;
                return (
                  <button
                    key={cid}
                    type="button"
                    onClick={() => onSwitchToCityCareer(cid)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${
                      activeCity ? 'game-btn-emerald' : 'game-btn-cream'
                    }`}
                  >
                    {c.nameTh} (+{c.baseSalary}/กะ){activeCity ? ' ✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-emerald-50 via-amber-50 to-sky-50 p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <GardenCapitalTokenIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-black text-[#2c2218]">
                บัตรทุนสร้างกิจการ (Startup Capital): <span className="text-emerald-700 tabular-nums">{capitalTokens} ใบ</span>
              </p>
              <p className="text-[11px] text-[#6e5c46]">
                ใช้ 1 บัตรทุนเพื่อรับเงิน เสบียง พิมพ์เขียวอาคาร และวัตถุดิบตั้งต้นลองทำอาชีพใหม่!
              </p>
            </div>
          </div>
          {onBuyCapitalToken && (
            <button
              type="button"
              disabled={farmState.coins < CAPITAL_TOKEN_BUY_COST}
              onClick={onBuyCapitalToken}
              className="game-btn-amber min-h-[36px] px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer shrink-0 tabular-nums"
            >
              แลก +1 บัตรทุน ({CAPITAL_TOKEN_BUY_COST}🪙)
            </button>
          )}
        </div>

        {careerAlignment && (
          <div className="rounded-2xl border-2 border-violet-400 bg-gradient-to-r from-violet-50 via-sky-50 to-emerald-50 p-3 flex flex-wrap items-center justify-between gap-2.5 shadow-xs">
            <div className="min-w-0 space-y-0.5">
              <p className="text-[11px] font-black text-violet-800 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                <span>
                  เชื่อมโยง Career Quest AI: เป้าหมาย &ldquo;{careerAlignment.career.titleTh}&rdquo;
                </span>
              </p>
              <p className="text-[11px] text-[#5c4026]">
                สายตรงในฟาร์ม: <span className="font-black text-emerald-700">{careerAlignment.farmCareerIds.map((id) => CAREER_MAP[id]?.nameTh).filter(Boolean).join(' / ')}</span> · รับรายได้ส่งออเดอร์และขายผลผลิต +{careerAlignment.farmOrderBonusPct}% และโบนัส XP!
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!careerAlignment.farmCareerIds.includes(activeCareer.id) && onSwitchCareer ? (
                <button
                  type="button"
                  onClick={() => onSwitchCareer(careerAlignment.farmCareerIds[0])}
                  className="game-btn-violet min-h-[34px] px-3 rounded-xl text-[11px] font-black cursor-pointer"
                >
                  สลับเป็นสายตรงทันที
                </button>
              ) : onClaimAiCareerFarmBonus ? (
                <button
                  type="button"
                  disabled={farmState.claimedAiCareerFarmBonusDate === todayDate}
                  onClick={onClaimAiCareerFarmBonus}
                  className="game-btn-emerald min-h-[34px] px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-[11px] font-black cursor-pointer tabular-nums"
                >
                  {farmState.claimedAiCareerFarmBonusDate === todayDate
                    ? 'รับโบนัสตรงสายวันนี้แล้ว ✓'
                    : 'รับโบนัสรายวันตรงสาย (+80🪙 · +1✨ · +1บัตรทุน)'}
                </button>
              ) : null}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {CAREER_CATALOG.map((career) => {
            const isCurrent = activeCareer.id === career.id;
            const isAiAligned = Boolean(careerAlignment?.farmCareerIds.includes(career.id));
            const isGranted = claimedGrants.has(career.id);
            const seedCount = Object.values(career.grantSeeds).reduce((s, v) => s + (v || 0), 0);
            const goodsCount = Object.values(career.grantGoods).reduce((s, v) => s + (v || 0), 0);
            const barnCount = Object.values(career.grantBarn).reduce((s, v) => s + (v || 0), 0);
            return (
              <div
                key={career.id}
                className={`rounded-2xl p-3 flex flex-col justify-between gap-2.5 transition ${
                  isCurrent
                    ? 'border-2 border-emerald-500 bg-gradient-to-b from-emerald-50 to-white shadow-sm'
                    : isAiAligned
                      ? 'border-2 border-violet-400 bg-gradient-to-b from-violet-50 to-white shadow-sm'
                      : 'game-card'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-[#2c2218] truncate">
                        {career.nameTh}
                      </p>
                      <p className="text-[10px] font-bold" style={{ color: career.accentColor }}>
                        {career.roleTagTh}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {isAiAligned && (
                        <span className="px-2 py-0.5 rounded-full bg-violet-600 text-white text-[10px] font-black">
                          ตรงสาย AI +{careerAlignment?.farmOrderBonusPct || 15}%
                        </span>
                      )}
                      {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                          กำลังทำอยู่ ✓
                        </span>
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] text-[#6e5c46]">{career.descTh}</p>
                  <div className="game-slot rounded-xl px-2.5 py-1.5 text-[10px] font-bold text-[#5c4026] tabular-nums space-y-0.5">
                    <p>
                      ทุนตั้งต้น: +{career.grantCoins}🪙 · +{career.grantStars}★ · +{career.grantWater}💧 · +{career.grantFertilizer}✨
                    </p>
                    <p className="truncate">
                      พิมพ์เขียว: {career.unlockBlueprints.map((bId) => BUILDING_MAP[bId]?.nameTh).join(', ')}
                      {seedCount + barnCount + goodsCount > 0 ? ` · ไอเทมตั้งต้น +${seedCount + barnCount + goodsCount}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  {onSwitchCareer && (
                    <button
                      type="button"
                      disabled={isCurrent}
                      onClick={() => onSwitchCareer(career.id)}
                      className={`min-h-[34px] px-2.5 rounded-xl text-[11px] font-black cursor-pointer transition ${
                        isCurrent
                          ? 'border-2 border-emerald-300 bg-emerald-100 text-emerald-800 cursor-default'
                          : 'game-btn-cream'
                      }`}
                    >
                      {isCurrent ? 'อาชีพหลัก' : 'สลับอาชีพ'}
                    </button>
                  )}
                  {onClaimCareerGrant && (
                    <button
                      type="button"
                      disabled={isGranted || capitalTokens < 1}
                      onClick={() => onClaimCareerGrant(career.id)}
                      className="game-btn-emerald flex-1 min-h-[34px] px-2.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-[11px] font-black cursor-pointer"
                    >
                      {isGranted
                        ? 'รับทุนตั้งต้นแล้ว ✓'
                        : capitalTokens >= 1
                          ? 'รับทุนตั้งต้น (1 บัตรทุน)'
                          : 'บัตรทุนไม่พอ'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </GameFloatingBoard>
    </>
  );
};
