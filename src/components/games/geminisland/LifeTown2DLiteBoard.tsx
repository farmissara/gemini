import React, { useMemo, useState } from 'react';
import {
  Award,
  Box,
  Coins,
  Compass,
  Flame,
  Gift,
  HandHeart,
  Heart,
  Home,
  LayoutGrid,
  MapPin,
  PartyPopper,
  PawPrint,
  Search,
  Shirt,
  Sparkles,
  Sprout,
  Sun,
  Users,
  Zap,
} from 'lucide-react';
import {
  CITY_PETS,
  type LifeCityCareerDef,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import type { SchoolFarmState } from '../../../lib/schoolFarmEngine';
import {
  FUN_FEVER_MAX_POINTS,
  ISLAND_COIN_RUSH_SPAWNS,
  KID_STICKER_ALBUM,
  type KidFunLoopState,
} from '../../../lib/kidFunLoopEngine';
import { getMergedLandmarks } from '../../../lib/lifeTownTemplates';
import {
  ISLAND_LANDMARKS,
  ISLAND_ZONES,
  type IslandLandmarkDef,
  type IslandLandmarkId,
  type IslandZoneId,
} from './islandProceduralAssets';
import type { IslandLitterSpotDef, IslandTreasureChestDef } from './islandActivitiesData';
import type { KidAdventureTab } from './KidAdventureModal';
import { DistrictIcon } from '../LifeCityDistrictPanel';

export interface LifeTown2DLiteBoardProps {
  playerName: string;
  playerLevel: number;
  activeCareer: LifeCityCareerDef;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  playerGems: number;
  maxEnergy: number;
  timeLabelTh: string;
  selectedLandmarkId: IslandLandmarkId | null;
  unopenedChests: IslandTreasureChestDef[];
  uncollectedLitter: IslandLitterSpotDef[];
  totalReadyQuests: number;
  funLoopState?: KidFunLoopState;
  readyFunCount?: number;
  onOpenKidAdventure?: (tab?: KidAdventureTab) => void;
  onQuickClaimFever?: () => void;
  onQuickPetAction?: () => void;
  onCollectRushCoin?: (spawnId: string) => void;
  onOpenNeighbors?: () => void;
  onOpenWardrobe?: () => void;
  onSwitchTo3D: () => void;
  onSelectLandmark: (id: IslandLandmarkId) => void;
  onOpenTreasureChest: (chestId: string) => void;
  onCollectLitter: (litterId: string) => void;
  onOpenGameWheel: () => void;
  onOpenProfileQuests: () => void;
  onOpenMyHome: () => void;
  onSwitchToFarmPlots?: () => void;
  onOpenDreamMenu: () => void;
  onCycleTime: () => void;
  onNewDay: () => void;
}

const IslandBuddyMascotSvg: React.FC<{ hasPet: boolean }> = ({ hasPet }) => (
  <svg
    viewBox="0 0 64 64"
    className="w-12 h-12 shrink-0 drop-shadow-sm"
    aria-hidden="true"
  >
    <circle cx="32" cy="34" r="24" fill={hasPet ? '#FEF3C7' : '#E0F2FE'} />
    <path
      d="M17 24 L22 10 L30 19 Z"
      fill={hasPet ? '#F59E0B' : '#38BDF8'}
    />
    <path
      d="M47 24 L42 10 L34 19 Z"
      fill={hasPet ? '#F59E0B' : '#38BDF8'}
    />
    <circle cx="32" cy="35" r="16" fill={hasPet ? '#FDE68A' : '#BAE6FD'} />
    <circle cx="26" cy="33" r="2.5" fill="#1E293B" />
    <circle cx="38" cy="33" r="2.5" fill="#1E293B" />
    <circle cx="26.8" cy="32.2" r="0.8" fill="#FFFFFF" />
    <circle cx="38.8" cy="32.2" r="0.8" fill="#FFFFFF" />
    <ellipse cx="32" cy="37.5" rx="2.8" ry="2" fill="#FB7185" />
    <path
      d="M27.5 41 Q32 45 36.5 41"
      fill="none"
      stroke="#1E293B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="21.5" cy="37" r="2.5" fill="#FDA4AF" opacity="0.7" />
    <circle cx="42.5" cy="37" r="2.5" fill="#FDA4AF" opacity="0.7" />
  </svg>
);

export const LifeTown2DLiteBoard: React.FC<LifeTown2DLiteBoardProps> = ({
  playerName,
  playerLevel,
  activeCareer,
  cityState,
  farmState,
  playerGems,
  maxEnergy,
  timeLabelTh,
  selectedLandmarkId,
  unopenedChests,
  uncollectedLitter,
  totalReadyQuests,
  funLoopState,
  readyFunCount = 0,
  onOpenKidAdventure,
  onQuickClaimFever,
  onQuickPetAction,
  onCollectRushCoin,
  onOpenNeighbors,
  onOpenWardrobe,
  onSwitchTo3D,
  onSelectLandmark,
  onOpenTreasureChest,
  onCollectLitter,
  onOpenGameWheel,
  onOpenProfileQuests,
  onOpenMyHome,
  onSwitchToFarmPlots,
  onOpenDreamMenu,
  onCycleTime,
  onNewDay,
}) => {
  const [zoneFilter, setZoneFilter] = useState<'all' | IslandZoneId>('all');
  const [query, setQuery] = useState('');

  const landmarks = useMemo(() => getMergedLandmarks(ISLAND_LANDMARKS), []);

  const filteredLandmarks = useMemo(() => {
    const q = query.trim().toLowerCase();
    return landmarks.filter((lm) => {
      if (zoneFilter !== 'all' && lm.zone !== zoneFilter) return false;
      if (!q) return true;
      return (
        lm.nameTh.toLowerCase().includes(q) ||
        lm.shortNameTh.toLowerCase().includes(q) ||
        lm.subtitleTh.toLowerCase().includes(q)
      );
    });
  }, [landmarks, zoneFilter, query]);

  const nextChest = unopenedChests[0] || null;
  const nextLitter = uncollectedLitter[0] || null;
  const collectedRushSet = useMemo(
    () => new Set(funLoopState?.collectedRushIds || []),
    [funLoopState?.collectedRushIds]
  );
  const nextRushCoin = useMemo(
    () => ISLAND_COIN_RUSH_SPAWNS.find((s) => !collectedRushSet.has(s.id)) || null,
    [collectedRushSet]
  );
  const rushPct = Math.round(
    (collectedRushSet.size / Math.max(1, ISLAND_COIN_RUSH_SPAWNS.length)) * 100
  );
  const feverPoints = funLoopState?.feverPoints ?? 0;
  const feverPct = Math.round((feverPoints / FUN_FEVER_MAX_POINTS) * 100);

  const activePet = useMemo(
    () => CITY_PETS.find((p) => p.id === cityState.petId) || CITY_PETS[0],
    [cityState.petId]
  );

  const renderLandmarkCard = (lm: IslandLandmarkDef) => {
    const isSelected = selectedLandmarkId === lm.id;
    const isCareerHome = activeCareer.specialtyDistrict === lm.id;
    const zoneMeta = ISLAND_ZONES.find((z) => z.id === lm.zone);

    return (
      <button
        key={lm.id}
        type="button"
        onClick={() => onSelectLandmark(lm.id)}
        className={`group text-left rounded-2xl p-3.5 border transition cursor-pointer flex flex-col justify-between gap-2.5 shadow-sm ${
          isSelected
            ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-200'
            : 'bg-white/95 hover:bg-white border-sky-200/80 hover:border-sky-400 hover:-translate-y-0.5'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-slate-200/80"
              style={{
                backgroundColor: `${lm.accentHex}20`,
                color: lm.accentHex,
              }}
            >
              {lm.id === 'arcade' ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <DistrictIcon district={lm.id} className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                {lm.shortNameTh}
              </p>
              <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                {zoneMeta?.labelTh || lm.zone}
              </p>
            </div>
          </div>

          {isCareerHome && (
            <span className="shrink-0 px-2 py-0.5 rounded-lg bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-black">
              ที่ทำงาน
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
          {lm.subtitleTh}
        </p>

        <div className="flex items-center justify-between text-[11px] font-bold pt-1.5 border-t border-slate-100">
          <span className="text-sky-700 inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5" />
            <span>เปิดกิจกรรม</span>
          </span>
          <span className="text-slate-400 group-hover:text-sky-600 transition">เข้าไปเลย →</span>
        </div>
      </button>
    );
  };

  return (
    <div className="w-full h-full min-h-0 overflow-y-auto bg-gradient-to-b from-sky-200 via-cyan-50 to-emerald-50 text-slate-900 pt-14 pb-24 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Sunny Island Hero Banner */}
        <section className="rounded-3xl bg-white/95 border border-sky-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-md">
          <div className="flex items-center gap-3 min-w-0">
            <IslandBuddyMascotSvg hasPet={cityState.petId !== 'none'} />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10.5px] font-black">
                  <Zap className="w-3 h-3" />
                  โหมด 2D ลื่นไว
                </span>
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  วันที่ {cityState.day} · {timeLabelTh}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                เกาะผจญภัยของ {playerName} · Lv.{playerLevel}
              </h2>
              <p className="text-xs text-slate-600 truncate tabular-nums">
                อาชีพ <span className="text-amber-700 font-bold">{activeCareer.nameTh}</span> ·
                เงินสด <span className="font-bold text-slate-900">{farmState.coins.toLocaleString()}🪙</span> ·
                พลังงาน <span className="font-bold text-sky-700">{cityState.energy}/{maxEnergy}⚡</span> ·{' '}
                <span className="font-bold text-cyan-700">{playerGems} 💎</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchTo3D}
              className="min-h-[42px] px-4 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-sm transition whitespace-nowrap shrink-0"
            >
              <Box className="w-4 h-4" />
              <span>เข้าสู่เมือง 3D</span>
            </button>
            <button
              type="button"
              onClick={onOpenGameWheel}
              className="min-h-[42px] px-3.5 rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-900 text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition"
            >
              <Compass className="w-4 h-4 text-amber-700" />
              <span>ศูนย์คำสั่ง</span>
            </button>
          </div>
        </section>

        {/* Interactive Kid Fun Loop Spotlights */}
        {onOpenKidAdventure && funLoopState && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* 1. Lucky Wheel & Fun Fever Card */}
            <div className="rounded-3xl bg-gradient-to-br from-amber-50 via-white to-orange-50 border border-amber-200 p-4 flex flex-col justify-between gap-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-900">
                  <Gift className="w-4 h-4 text-amber-600" />
                  <span>วงล้อนำโชค & Fun Fever</span>
                </span>
                {readyFunCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-black tabular-nums">
                    พร้อม {readyFunCount}
                  </span>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 tabular-nums">
                  <span>ตั๋วหมุนฟรี {funLoopState.wheelSpinsAvailable} ใบ</span>
                  <span className="inline-flex items-center gap-1 text-rose-600">
                    <Flame className="w-3.5 h-3.5" />
                    {feverPoints}/{FUN_FEVER_MAX_POINTS}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-amber-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all"
                    style={{ width: `${feverPct}%` }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                {feverPoints >= FUN_FEVER_MAX_POINTS && onQuickClaimFever ? (
                  <button
                    type="button"
                    onClick={onQuickClaimFever}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer shadow-sm"
                  >
                    <PartyPopper className="w-3.5 h-3.5" />
                    <span>เปิดหีบโบนัส +90🪙!</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenKidAdventure('wheel')}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-sm"
                  >
                    หมุนวงล้อ / ของขวัญ 7 วัน
                  </button>
                )}
              </div>
            </div>

            {/* 2. Interactive Pet Companion Card */}
            <div className="rounded-3xl bg-gradient-to-br from-rose-50 via-white to-pink-50 border border-pink-200 p-4 flex flex-col justify-between gap-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-rose-900">
                  <PawPrint className="w-4 h-4 text-rose-500" />
                  <span>
                    {cityState.petId !== 'none' ? activePet.nameTh : 'เพื่อนซี้สัตว์เลี้ยง'}
                  </span>
                </span>
                {cityState.petId !== 'none' && (
                  <span className="text-[11px] font-mono font-black text-rose-600 tabular-nums">
                    ความสุข {cityState.happiness}%
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">
                {cityState.petId !== 'none'
                  ? `เพิ่มพลังสูงสุด +${activePet.maxEnergyBonus} · โบนัสทำงาน +${activePet.dailyWorkBonusCoins}🪙`
                  : 'รับเลี้ยงสัตว์เลี้ยงคู่ใจเพื่อออกผจญภัยและรับโบนัสพลังงาน!'}
              </p>
              <div className="flex items-center gap-2">
                {cityState.petId !== 'none' && onQuickPetAction ? (
                  <button
                    type="button"
                    disabled={cityState.petInteractedToday}
                    onClick={onQuickPetAction}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>
                      {cityState.petInteractedToday ? 'เล่นด้วยกันแล้ววันนี้' : 'กอดเล่นเติมพลัง (+10⚡)'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenKidAdventure('pet')}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-rose-500 hover:bg-rose-400 text-white text-xs font-black cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    เลือกสัตว์เลี้ยงคู่ใจ
                  </button>
                )}
              </div>
            </div>

            {/* 3. Coin Rush Progress + Sticker Album */}
            <div className="rounded-3xl bg-gradient-to-br from-sky-50 via-white to-cyan-50 border border-sky-200 p-4 flex flex-col justify-between gap-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-sky-900">
                  <Coins className="w-4 h-4 text-amber-500" />
                  <span>เก็บเหรียญรอบเกาะ</span>
                </span>
                <span className="text-[11px] font-mono font-black text-sky-700 tabular-nums">
                  {collectedRushSet.size}/{ISLAND_COIN_RUSH_SPAWNS.length}
                </span>
              </div>
              <div className="space-y-1.5">
                <div className="w-full h-2 rounded-full bg-sky-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all"
                    style={{ width: `${rushPct}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-600 truncate">
                  {nextRushCoin
                    ? `ถัดไป: ${nextRushCoin.labelTh} (+${nextRushCoin.rewardCoins}🪙)`
                    : 'เก็บครบ 10/10 แล้ว! ไปเปิดสมุดสติกเกอร์กันเลย'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {nextRushCoin && onCollectRushCoin ? (
                  <button
                    type="button"
                    onClick={() => onCollectRushCoin(nextRushCoin.id)}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black cursor-pointer shadow-sm"
                  >
                    เก็บเหรียญถัดไป (+{nextRushCoin.rewardCoins}🪙)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenKidAdventure('stickers')}
                    className="flex-1 min-h-[38px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-black cursor-pointer shadow-sm"
                  >
                    สมุดสติกเกอร์ ({funLoopState.claimedStickerIds.length}/{KID_STICKER_ALBUM.length})
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Tactile Kid-Friendly Shortcuts */}
        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={onOpenMyHome}
            className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
          >
            <Home className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="text-xs font-black text-slate-800 truncate">บ้าน & ห้อง 3D</span>
          </button>

          {onSwitchToFarmPlots && (
            <button
              type="button"
              onClick={onSwitchToFarmPlots}
              className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
            >
              <Sprout className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs font-black text-slate-800 truncate">ไปแปลงฟาร์ม</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProfileQuests}
            className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center justify-between gap-1.5 text-left cursor-pointer shadow-xs transition"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-sky-600 shrink-0" />
              <span className="text-xs font-black text-slate-800 truncate">ภารกิจรายวัน</span>
            </span>
            {totalReadyQuests > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black font-mono tabular-nums">
                {totalReadyQuests}
              </span>
            )}
          </button>

          {onOpenNeighbors && (
            <button
              type="button"
              onClick={onOpenNeighbors}
              className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
            >
              <Users className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="text-xs font-black text-slate-800 truncate">บ้านเพื่อน</span>
            </button>
          )}

          {onOpenWardrobe && (
            <button
              type="button"
              onClick={onOpenWardrobe}
              className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
            >
              <Shirt className="w-4 h-4 text-violet-600 shrink-0" />
              <span className="text-xs font-black text-slate-800 truncate">แต่งตัวฮีโร่</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDreamMenu}
            className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
          >
            <LayoutGrid className="w-4 h-4 text-teal-600 shrink-0" />
            <span className="text-xs font-black text-slate-800 truncate">เมนูทั้งหมด</span>
          </button>

          <button
            type="button"
            onClick={onCycleTime}
            className="min-h-[44px] rounded-2xl bg-white/95 hover:bg-white border border-sky-200/80 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition"
          >
            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="text-xs font-black text-slate-800 truncate">เวลา ({timeLabelTh})</span>
          </button>

          <button
            type="button"
            onClick={onNewDay}
            className="min-h-[44px] rounded-2xl bg-amber-100 hover:bg-amber-200 border border-amber-300 p-2.5 flex items-center gap-2 text-left cursor-pointer shadow-xs transition text-amber-900"
          >
            <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="text-xs font-black truncate">ขึ้นวันใหม่ (+1 วัน)</span>
          </button>
        </section>

        {/* Chests & Volunteer Quick Pickups */}
        {(nextChest || nextLitter) && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {nextChest && (
              <div className="rounded-2xl bg-amber-50 border border-amber-300 p-3.5 flex items-center justify-between gap-3 shadow-xs">
                <div className="min-w-0">
                  <p className="text-xs font-black text-amber-900 truncate">
                    กรุสมบัติคำถาม: {nextChest.titleTh}
                  </p>
                  <p className="text-[11px] text-amber-800/85 truncate tabular-nums">
                    เหลือ {unopenedChests.length} จุด · +{nextChest.rewardCoins}🪙 · +{nextChest.rewardXp} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTreasureChest(nextChest.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
                >
                  เปิดหีบ
                </button>
              </div>
            )}

            {nextLitter && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-300 p-3.5 flex items-center justify-between gap-3 shadow-xs">
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-900 truncate flex items-center gap-1">
                    <HandHeart className="w-3.5 h-3.5 shrink-0" />
                    <span>จิตอาสา: {nextLitter.labelTh}</span>
                  </p>
                  <p className="text-[11px] text-emerald-800/85 truncate tabular-nums">
                    เหลือ {uncollectedLitter.length} จุด · +{nextLitter.volunteerPoints} แต้ม · +{nextLitter.rewardCoins}🪙
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCollectLitter(nextLitter.id)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-xs font-black shrink-0 cursor-pointer"
                >
                  เก็บเลย
                </button>
              </div>
            )}
          </section>
        )}

        {/* Zone Filter + Search */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setZoneFilter('all')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                zoneFilter === 'all'
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-white/90 hover:bg-white text-slate-700 border border-sky-200'
              }`}
            >
              ทุกย่าน ({landmarks.length})
            </button>
            {ISLAND_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoneFilter(z.id)}
                className={`min-h-[36px] px-3.5 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                  zoneFilter === z.id
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'bg-white/90 hover:bg-white text-slate-700 border border-sky-200'
                }`}
              >
                {z.labelTh}
              </button>
            ))}
          </div>

          <label className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาสถานที่สนุก ๆ..."
              className="w-full h-9 pl-8 pr-3 rounded-xl bg-white/95 border border-sky-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
            />
          </label>
        </section>

        {/* Energy warning if low */}
        {cityState.energy < Math.round(maxEnergy * 0.2) && (
          <div className="rounded-2xl bg-rose-50 border border-rose-300 px-4 py-2.5 text-xs text-rose-900 font-bold">
            พลังงานเหลือน้อย ({cityState.energy}/{maxEnergy}) — กดเล่นกับสัตว์เลี้ยง หรือแวะพักผ่อนที่บ้านเพื่อเติมพลัง!
          </div>
        )}

        {/* Bright Playful Landmarks 2D Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredLandmarks.map(renderLandmarkCard)}
        </section>
      </div>
    </div>
  );
};
