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
  PawPrint,
  Search,
  Shirt,
  Sparkles,
  Sprout,
  Users,
  Volume2,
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

  const renderLandmarkCard = (lm: IslandLandmarkDef) => {
    const isSelected = selectedLandmarkId === lm.id;
    const isCareerHome = activeCareer.specialtyDistrict === lm.id;
    const zoneMeta = ISLAND_ZONES.find((z) => z.id === lm.zone);

    return (
      <button
        key={lm.id}
        type="button"
        onClick={() => onSelectLandmark(lm.id)}
        className={`group text-left rounded-2xl p-3.5 border transition cursor-pointer flex flex-col justify-between gap-2.5 ${
          isSelected
            ? 'bg-sky-950/85 border-cyan-300 shadow-[0_0_0_2px_rgba(34,211,238,0.35)]'
            : 'bg-slate-900/80 hover:bg-slate-800/90 border-white/12 hover:border-cyan-300/45'
        }`}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/15"
              style={{
                backgroundColor: `${lm.accentHex}26`,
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
              <p className="text-xs sm:text-sm font-black text-white truncate">
                {lm.shortNameTh}
              </p>
              <p className="text-[10.5px] font-semibold text-slate-300 truncate">
                {zoneMeta?.labelTh || lm.zone}
              </p>
            </div>
          </div>

          {isCareerHome && (
            <span className="shrink-0 px-2 py-0.5 rounded-lg bg-amber-400/20 border border-amber-300/40 text-amber-200 text-[10px] font-black">
              ที่ทำงาน
            </span>
          )}
        </div>

        <p className="text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
          {lm.subtitleTh}
        </p>

        <div className="flex items-center justify-between text-[10.5px] font-bold pt-1 border-t border-white/10">
          <span className="text-cyan-300 inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" />
            <span>เปิดรายละเอียด</span>
          </span>
          <span className="text-slate-400 group-hover:text-white transition">เข้าอาคาร →</span>
        </div>
      </button>
    );
  };

  const activePet = useMemo(
    () => CITY_PETS.find((p) => p.id === cityState.petId) || CITY_PETS[0],
    [cityState.petId]
  );

  return (
    <div className="w-full h-full min-h-0 overflow-y-auto bg-gradient-to-b from-slate-950 via-[#0d182b] to-slate-950 text-white pt-14 pb-24 px-3 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-4">
        {/* Top Hero / Mode Switch Banner */}
        <section className="rounded-3xl bg-slate-900/85 border border-cyan-300/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xl">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-emerald-400/15 border border-emerald-300/35 text-emerald-200 text-[10.5px] font-black">
                <Zap className="w-3 h-3" />
                โหมด 2D Lite · ประหยัดแบต & ลื่นสุดบนมือถือ
              </span>
              <span className="text-[11px] font-mono text-slate-300 tabular-nums">
                วันที่ {cityState.day} · {timeLabelTh}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-white truncate">
              LifeTown · {playerName} (Lv.{playerLevel})
            </h2>
            <p className="text-xs text-slate-300 truncate tabular-nums">
              อาชีพ: <span className="text-amber-200 font-bold">{activeCareer.nameTh}</span> ·
              เงินฝาก {cityState.bankSavings.toLocaleString()}🪙 · เงินสด{' '}
              {farmState.coins.toLocaleString()}🪙 · {playerGems} Gems
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchTo3D}
              className="min-h-[40px] px-3.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-black flex items-center gap-1.5 cursor-pointer shadow transition whitespace-nowrap shrink-0"
            >
              <Box className="w-4 h-4" />
              <span>สลับไปโหมด 3D</span>
            </button>
            <button
              type="button"
              onClick={onOpenGameWheel}
              className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Compass className="w-4 h-4 text-sky-300" />
              <span>ศูนย์คำสั่ง</span>
            </button>
          </div>
        </section>

        {/* Kid Fun Spotlight: Lucky Wheel & Daily Gifts, Pet Buddy, Sticker Album */}
        {onOpenKidAdventure && funLoopState && (
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenKidAdventure('wheel')}
              className="rounded-2xl bg-gradient-to-br from-amber-500/20 via-orange-500/15 to-slate-900/90 border border-amber-300/45 hover:border-amber-200 p-3.5 text-left flex flex-col justify-between gap-2 cursor-pointer transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-200">
                  <Gift className="w-4 h-4 text-amber-300" />
                  <span>วงล้อนำโชค & ของขวัญ</span>
                </span>
                {readyFunCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-black tabular-nums">
                    พร้อม {readyFunCount}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                ตั๋วหมุน {funLoopState.wheelSpinsAvailable} ใบ · เช็กอินวันที่{' '}
                {funLoopState.streakCount}/7
              </p>
              <div className="flex items-center gap-2 text-[10.5px] font-bold text-orange-200">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono tabular-nums">
                  Fun Fever {funLoopState.feverPoints}/{FUN_FEVER_MAX_POINTS}
                </span>
              </div>
            </button>

            <div className="rounded-2xl bg-gradient-to-br from-pink-500/18 via-rose-500/10 to-slate-900/90 border border-pink-300/35 p-3.5 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-pink-200">
                  <PawPrint className="w-4 h-4 text-pink-300" />
                  <span>
                    {cityState.petId !== 'none' ? activePet.nameTh : 'เพื่อนซี้สัตว์เลี้ยง'}
                  </span>
                </span>
                {cityState.petId !== 'none' && (
                  <span className="text-[10.5px] font-mono font-black text-pink-200 tabular-nums">
                    ความสุข {cityState.happiness}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                {cityState.petId !== 'none'
                  ? `เพิ่มพลังงานสูงสุด +${activePet.maxEnergyBonus} · โบนัส +${activePet.dailyWorkBonusCoins}🪙/กะ`
                  : 'รับเลี้ยงน้องแมววิเชียรมาศ (420🪙) เพื่อเดินผจญภัยไปด้วยกัน!'}
              </p>
              <div className="flex items-center gap-2">
                {cityState.petId !== 'none' && onQuickPetAction ? (
                  <button
                    type="button"
                    disabled={cityState.petInteractedToday}
                    onClick={onQuickPetAction}
                    className="h-8 px-3 rounded-xl bg-pink-400 hover:bg-pink-300 disabled:bg-white/10 disabled:text-slate-400 text-slate-950 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>
                      {cityState.petInteractedToday
                        ? 'เล่นแล้ววันนี้'
                        : 'ลูบหัว (+10⚡)'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenKidAdventure('pet')}
                    className="h-8 px-3 rounded-xl bg-pink-400 hover:bg-pink-300 text-slate-950 text-[11px] font-black cursor-pointer whitespace-nowrap"
                  >
                    เลือกสัตว์เลี้ยงคู่ใจ
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onOpenKidAdventure('stickers')}
              className="rounded-2xl bg-gradient-to-br from-cyan-500/18 via-sky-500/12 to-slate-900/90 border border-cyan-300/35 hover:border-cyan-200 p-3.5 text-left flex flex-col justify-between gap-2 cursor-pointer transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-cyan-200">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  <span>สมุดสติกเกอร์เกาะ</span>
                </span>
                <span className="text-[11px] font-mono font-black text-cyan-100 tabular-nums">
                  {funLoopState.claimedStickerIds.length}/{KID_STICKER_ALBUM.length}
                </span>
              </div>
              <p className="text-[11px] text-slate-200 leading-snug">
                สะสมตราฮีโร่จากการเปิดหีบ เก็บขยะ สร้างเมือง และเล่นมินิเกมส์
              </p>
              <span className="text-[11px] font-black text-cyan-300">เปิดสมุดสติกเกอร์ →</span>
            </button>
          </section>
        )}

        {/* Quick Actions & Mobile Shortcuts */}
        <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
          <button
            type="button"
            onClick={onOpenMyHome}
            className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
          >
            <Home className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-black truncate">บ้าน & ห้อง 3D</span>
          </button>

          {onSwitchToFarmPlots && (
            <button
              type="button"
              onClick={onSwitchToFarmPlots}
              className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
            >
              <Sprout className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="text-xs font-black truncate">ไปแปลงฟาร์ม 2D</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenProfileQuests}
            className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center justify-between gap-1.5 text-left cursor-pointer transition"
          >
            <span className="flex items-center gap-2 min-w-0">
              <Award className="w-4 h-4 text-sky-300 shrink-0" />
              <span className="text-xs font-black truncate">ภารกิจรายวัน</span>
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
              className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
            >
              <Users className="w-4 h-4 text-pink-300 shrink-0" />
              <span className="text-xs font-black truncate">บ้านเพื่อน & ไลก์</span>
            </button>
          )}

          {onOpenWardrobe && (
            <button
              type="button"
              onClick={onOpenWardrobe}
              className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
            >
              <Shirt className="w-4 h-4 text-violet-300 shrink-0" />
              <span className="text-xs font-black truncate">แต่งตัวฮีโร่</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenDreamMenu}
            className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
          >
            <LayoutGrid className="w-4 h-4 text-teal-300 shrink-0" />
            <span className="text-xs font-black truncate">เมนูทั้งหมด</span>
          </button>

          <button
            type="button"
            onClick={onCycleTime}
            className="min-h-[42px] rounded-2xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 p-2.5 flex items-center gap-2 text-left cursor-pointer transition"
          >
            <Volume2 className="w-4 h-4 text-indigo-300 shrink-0" />
            <span className="text-xs font-black truncate">สลับเวลา ({timeLabelTh})</span>
          </button>

          <button
            type="button"
            onClick={onNewDay}
            className="min-h-[42px] rounded-2xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-300/40 p-2.5 flex items-center gap-2 text-left cursor-pointer transition text-amber-100"
          >
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-black truncate">ขึ้นวันใหม่ (+1 วัน)</span>
          </button>
        </section>

        {/* Instant Island Activities in 2D Lite (Coin Rush, Chests & Volunteer Cleanup) */}
        {(nextRushCoin || nextChest || nextLitter) && (
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {nextRushCoin && onCollectRushCoin && (
              <div className="rounded-2xl bg-yellow-950/40 border border-yellow-300/35 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-yellow-200 truncate flex items-center gap-1">
                    <Coins className="w-3.5 h-3.5 shrink-0" />
                    <span>เก็บเหรียญรอบเกาะ ({collectedRushSet.size}/{ISLAND_COIN_RUSH_SPAWNS.length})</span>
                  </p>
                  <p className="text-[11px] text-yellow-100/80 truncate">
                    {nextRushCoin.labelTh} · +{nextRushCoin.rewardCoins}🪙 · ครบ 10 จุดแถมตั๋ววงล้อ!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCollectRushCoin(nextRushCoin.id)}
                  className="h-8 px-3 rounded-xl bg-yellow-400 hover:bg-yellow-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
                >
                  เก็บเลย
                </button>
              </div>
            )}
            {nextChest && (
              <div className="rounded-2xl bg-amber-950/40 border border-amber-300/30 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-amber-200 truncate">
                    กรุสมบัติคำถาม: {nextChest.titleTh}
                  </p>
                  <p className="text-[11px] text-amber-100/80 truncate">
                    เหลือ {unopenedChests.length} จุด · +{nextChest.rewardCoins}🪙 · +{nextChest.rewardXp} XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTreasureChest(nextChest.id)}
                  className="h-8 px-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
                >
                  เปิดหีบ
                </button>
              </div>
            )}

            {nextLitter && (
              <div className="rounded-2xl bg-emerald-950/40 border border-emerald-300/30 p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-black text-emerald-200 truncate flex items-center gap-1">
                    <HandHeart className="w-3.5 h-3.5 shrink-0" />
                    <span>จิตอาสา: {nextLitter.labelTh}</span>
                  </p>
                  <p className="text-[11px] text-emerald-100/80 truncate">
                    เหลือ {uncollectedLitter.length} จุด · +{nextLitter.volunteerPoints} แต้ม · +{nextLitter.rewardCoins}🪙
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCollectLitter(nextLitter.id)}
                  className="h-8 px-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black shrink-0 cursor-pointer"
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
              className={`h-8 px-3 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                zoneFilter === 'all'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-white/10'
              }`}
            >
              ทุกย่าน ({landmarks.length})
            </button>
            {ISLAND_ZONES.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => setZoneFilter(z.id)}
                className={`h-8 px-3 rounded-xl text-xs font-black shrink-0 cursor-pointer transition ${
                  zoneFilter === z.id
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-slate-900/80 hover:bg-slate-800 text-slate-200 border border-white/10'
                }`}
              >
                {z.labelTh}
              </button>
            ))}
          </div>

          <label className="relative w-full sm:w-60 shrink-0">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาอาคารหรือสถานที่..."
              className="w-full h-8 pl-8 pr-3 rounded-xl bg-slate-900/85 border border-white/15 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-400"
            />
          </label>
        </section>

        {/* Energy status warning if low */}
        {cityState.energy < Math.round(maxEnergy * 0.2) && (
          <div className="rounded-2xl bg-rose-950/45 border border-rose-300/35 px-3.5 py-2 text-xs text-rose-100 font-bold">
            พลังงานเหลือน้อย ({cityState.energy}/{maxEnergy}) — แวะร้านค้า/คาเฟ่ หรือกลับบ้านพักผ่อนเพื่อฟื้นพลังงาน
          </div>
        )}

        {/* Landmarks 2D Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filteredLandmarks.map(renderLandmarkCard)}
        </section>
      </div>
    </div>
  );
};
