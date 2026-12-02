import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Briefcase,
  Building2,
  CalendarCheck,
  Check,
  Coins,
  Compass,
  Flame,
  Gamepad2,
  Gem,
  Gift,
  Heart,
  Leaf,
  Lock,
  PawPrint,
  PiggyBank,
  Shield,
  Sparkles,
  Ticket,
  Zap,
} from 'lucide-react';
import {
  CITY_PETS,
  adoptCityPet,
  interactWithCityPet,
  type CityActionResult,
  type CityPetId,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import type { SchoolFarmState } from '../../../lib/schoolFarmEngine';
import {
  canClaimDailyGiftToday,
  claimDailyLoginGift,
  claimFunFeverChest,
  claimKidStickerReward,
  DAILY_GIFT_CALENDAR,
  FUN_FEVER_MAX_POINTS,
  getLocalDateKey,
  getNextDailyGiftTier,
  KID_STICKER_ALBUM,
  LUCKY_WHEEL_SLICES,
  spinLuckyMysteryWheel,
  type KidFunLoopState,
  type LuckyWheelSlice,
} from '../../../lib/kidFunLoopEngine';
import { farmAudio } from '../../../lib/farmAudioEngine';
import { SystemPopupShell } from './SystemPopupShell';

export type KidAdventureTab = 'wheel' | 'gifts' | 'stickers' | 'pet';

export interface KidAdventureModalProps {
  open: boolean;
  initialTab?: KidAdventureTab;
  funState: KidFunLoopState;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  onClose: () => void;
  onUpdateFunState: (next: KidFunLoopState) => void;
  onApplyCityResult: (res: CityActionResult, opts?: { skipFever?: boolean }) => void;
}

const STICKER_ICONS: Record<string, React.ReactNode> = {
  treasure_hunter: <Compass className="w-5 h-5" />,
  eco_guardian: <Leaf className="w-5 h-5" />,
  pet_bestie: <PawPrint className="w-5 h-5" />,
  city_hero: <Shield className="w-5 h-5" />,
  architect_kid: <Building2 className="w-5 h-5" />,
  career_starter: <Briefcase className="w-5 h-5" />,
  arcade_challenger: <Gamepad2 className="w-5 h-5" />,
  smart_saver: <PiggyBank className="w-5 h-5" />,
};

const WHEEL_CENTER = 140;
const WHEEL_RADIUS = 126;
const SLICE_DEG = 360 / LUCKY_WHEEL_SLICES.length;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function buildWedgePath(index: number): string {
  const startAngle = index * SLICE_DEG;
  const endAngle = startAngle + SLICE_DEG;
  const p1 = polarToCartesian(WHEEL_CENTER, WHEEL_CENTER, WHEEL_RADIUS, startAngle);
  const p2 = polarToCartesian(WHEEL_CENTER, WHEEL_CENTER, WHEEL_RADIUS, endAngle);
  return `M ${WHEEL_CENTER} ${WHEEL_CENTER} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 0 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;
}

export const KidAdventureModal: React.FC<KidAdventureModalProps> = ({
  open,
  initialTab = 'wheel',
  funState,
  cityState,
  farmState,
  onClose,
  onUpdateFunState,
  onApplyCityResult,
}) => {
  const [activeTab, setActiveTab] = useState<KidAdventureTab>(initialTab);
  const [wheelRotation, setWheelRotation] = useState<number>(0);
  const [isSpinning, setIsSpinning] = useState<boolean>(false);
  const [wonSlice, setWonSlice] = useState<LuckyWheelSlice | null>(null);
  const [inlineNotice, setInlineNotice] = useState<string | null>(null);
  const spinTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setInlineNotice(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    return () => {
      spinTimersRef.current.forEach((id) => window.clearTimeout(id));
      spinTimersRef.current = [];
    };
  }, []);

  const todayKey = getLocalDateKey();
  const dailyReady = canClaimDailyGiftToday(funState, todayKey);
  const nextDailyTier = getNextDailyGiftTier(funState);

  const readyStickerIds = useMemo(() => {
    return new Set(
      KID_STICKER_ALBUM.filter(
        (s) =>
          !funState.claimedStickerIds.includes(s.id) &&
          s.evaluateProgress(cityState, farmState) >= s.target
      ).map((s) => s.id)
    );
  }, [funState.claimedStickerIds, cityState, farmState]);

  const activePet = useMemo(
    () => CITY_PETS.find((p) => p.id === cityState.petId) || CITY_PETS[0],
    [cityState.petId]
  );

  if (!open) return null;

  const handleSpinWheel = () => {
    if (isSpinning) return;
    const outcome = spinLuckyMysteryWheel(funState, cityState);
    if (!outcome.ok || outcome.sliceIndex === undefined || !outcome.slice || !outcome.cityResult) {
      setInlineNotice(outcome.errorTh || 'ยังไม่มีตั๋วหมุนวงล้อ');
      farmAudio.playSfx('weed');
      return;
    }

    setInlineNotice(null);
    setWonSlice(null);
    setIsSpinning(true);

    const targetSliceCenterDeg = outcome.sliceIndex * SLICE_DEG + SLICE_DEG / 2;
    const desiredMod = (360 - targetSliceCenterDeg) % 360;
    const currentMod = ((wheelRotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const nextRot = wheelRotation + 360 * 5 + delta;
    setWheelRotation(nextRot);

    spinTimersRef.current.forEach((id) => window.clearTimeout(id));
    spinTimersRef.current = [];

    [120, 420, 760, 1180, 1650, 2120].forEach((ms) => {
      const tid = window.setTimeout(() => {
        farmAudio.playSfx('wheelTick');
      }, ms);
      spinTimersRef.current.push(tid);
    });

    const finishId = window.setTimeout(() => {
      setIsSpinning(false);
      setWonSlice(outcome.slice!);
      onUpdateFunState(outcome.funState);
      onApplyCityResult(outcome.cityResult!, { skipFever: true });
      farmAudio.playSfx(outcome.slice!.id === 'jackpot_treasure' ? 'levelUp' : 'gift');
    }, 2650);
    spinTimersRef.current.push(finishId);
  };

  const handleClaimDailyGift = () => {
    const res = claimDailyLoginGift(funState, cityState, todayKey);
    if (!res.ok || !res.cityResult) {
      setInlineNotice(res.errorTh || 'รับของขวัญวันนี้ไปแล้ว');
      return;
    }
    onUpdateFunState(res.funState);
    onApplyCityResult(res.cityResult, { skipFever: true });
    farmAudio.playSfx('gift');
    setInlineNotice(res.cityResult.messageTh);
  };

  const handleClaimFeverChest = () => {
    const res = claimFunFeverChest(funState, cityState);
    if (!res.ok || !res.cityResult) {
      setInlineNotice(res.errorTh || 'สะสมพลังสนุกให้ครบ 4 ก่อนนะ');
      return;
    }
    onUpdateFunState(res.funState);
    onApplyCityResult(res.cityResult, { skipFever: true });
    farmAudio.playSfx('golden');
    setInlineNotice(res.cityResult.messageTh);
  };

  const handleClaimSticker = (stickerId: string) => {
    const res = claimKidStickerReward(funState, cityState, farmState, stickerId);
    if (!res.ok || !res.cityResult) {
      setInlineNotice(res.errorTh || 'ยังไม่ปลดล็อกสติกเกอร์นี้');
      return;
    }
    onUpdateFunState(res.funState);
    onApplyCityResult(res.cityResult, { skipFever: true });
    farmAudio.playSfx('gift');
    setInlineNotice(res.cityResult.messageTh);
  };

  const handlePetInteract = () => {
    const res = interactWithCityPet(cityState);
    onApplyCityResult(res);
    if (res.ok) {
      farmAudio.playSfx('golden');
      setInlineNotice(res.messageTh);
    }
  };

  const handleAdoptPet = (petId: Exclude<CityPetId, 'none'>) => {
    const res = adoptCityPet(cityState, petId, farmState.coins);
    onApplyCityResult(res);
    if (res.ok) {
      farmAudio.playSfx('levelUp');
      setInlineNotice(res.messageTh);
    } else {
      setInlineNotice(res.errorTh || res.messageTh);
    }
  };

  const feverPct = Math.round((funState.feverPoints / FUN_FEVER_MAX_POINTS) * 100);
  const feverReady = funState.feverPoints >= FUN_FEVER_MAX_POINTS;

  return (
    <SystemPopupShell
      zIndexClass="z-50"
      maxWidthClass="max-w-2xl"
      eyebrow="ศูนย์ความสนุก & ของรางวัล · LifeTown"
      title="ผจญภัยลุ้นโชค & เพื่อนซี้ตัวจิ๋ว"
      subtitle={`ตั๋ววงล้อ ${funState.wheelSpinsAvailable} ใบ · เช็กอินวันที่ ${funState.streakCount}/7 · สติกเกอร์ ${funState.claimedStickerIds.length}/${KID_STICKER_ALBUM.length}`}
      icon={<Gift className="w-4 h-4 text-amber-300" />}
      onClose={isSpinning ? undefined : onClose}
      closeOnBackdrop={!isSpinning}
      topBar={
        <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(
            [
              {
                id: 'wheel',
                label: 'วงล้อนำโชค',
                badge: funState.wheelSpinsAvailable > 0 ? funState.wheelSpinsAvailable : 0,
              },
              {
                id: 'gifts',
                label: 'ของขวัญ 7 วัน',
                badge: dailyReady ? 1 : 0,
              },
              {
                id: 'stickers',
                label: 'สมุดสติกเกอร์',
                badge: readyStickerIds.size,
              },
              {
                id: 'pet',
                label: 'เพื่อนซี้สัตว์เลี้ยง',
                badge: cityState.petId === 'none' && farmState.coins >= 420 ? 1 : 0,
              },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={isSpinning}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-black whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  active ? 'game-btn-sky' : 'game-btn-cream'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-mono font-black flex items-center justify-center tabular-nums">
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <Flame className="w-4 h-4 text-orange-300 shrink-0" />
            <span className="font-bold text-slate-200 truncate">
              แถบพลังสนุก (Fun Fever):{' '}
              <span className="font-mono font-black text-amber-300 tabular-nums">
                {funState.feverPoints}/{FUN_FEVER_MAX_POINTS}
              </span>
            </span>
          </div>
          {feverReady ? (
            <button
              type="button"
              onClick={handleClaimFeverChest}
              className="game-btn-amber min-h-[38px] px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Gift className="w-4 h-4" />
              <span>เปิดหีบ Fever (+90🪙 & ตั๋วฟรี)</span>
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-cyan-200">
              ทำกิจกรรมในเมืองอีก {FUN_FEVER_MAX_POINTS - funState.feverPoints} ครั้ง รับตั๋วหมุนวงล้อฟรี!
            </span>
          )}
        </div>
      }
      bodyClassName="p-3.5 sm:p-5 space-y-4"
    >
      {inlineNotice && (
        <div className="rounded-2xl bg-cyan-400/15 border border-cyan-300/40 px-3.5 py-2 text-xs font-bold text-cyan-100">
          {inlineNotice}
        </div>
      )}

      {/* TAB 1: LUCKY MYSTERY WHEEL + FUN FEVER */}
      {activeTab === 'wheel' && (
        <div className="grid grid-cols-1 sm:grid-cols-[280px_1fr] gap-4 items-center">
          <div className="relative mx-auto w-[264px] h-[264px] sm:w-[280px] sm:h-[280px] flex items-center justify-center">
            {/* Top Pointer */}
            <div
              aria-hidden="true"
              className="absolute -top-1 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_3px_6px_rgba(0,0,0,0.6)]"
            >
              <svg width="28" height="24" viewBox="0 0 28 24">
                <polygon points="14,23 2,2 26,2" fill="#facc15" stroke="#ffffff" strokeWidth="2.5" />
              </svg>
            </div>

            {/* Rotating Wheel SVG */}
            <svg
              viewBox="0 0 280 280"
              className="w-full h-full drop-shadow-[0_10px_28px_rgba(0,0,0,0.45)]"
              style={{
                transform: `rotate(${wheelRotation}deg)`,
                transition: isSpinning
                  ? 'transform 2.6s cubic-bezier(0.16, 1, 0.22, 1)'
                  : 'transform 0.3s ease-out',
              }}
            >
              <circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={136} fill="#1e293b" stroke="#fcd34d" strokeWidth="4" />
              {LUCKY_WHEEL_SLICES.map((slice, idx) => {
                const midAngle = idx * SLICE_DEG + SLICE_DEG / 2;
                const labelPos = polarToCartesian(WHEEL_CENTER, WHEEL_CENTER, 82, midAngle);
                return (
                  <g key={slice.id}>
                    <path
                      d={buildWedgePath(idx)}
                      fill={slice.colorHex}
                      stroke="#ffffff"
                      strokeWidth="1.6"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#ffffff"
                      fontSize="10.5"
                      fontWeight="900"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngle}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {slice.shortLabelTh}
                    </text>
                  </g>
                );
              })}
              <circle cx={WHEEL_CENTER} cy={WHEEL_CENTER} r={30} fill="#0f172a" stroke="#ffffff" strokeWidth="3" />
            </svg>

            {/* Center Spin Trigger */}
            <button
              type="button"
              disabled={isSpinning || funState.wheelSpinsAvailable <= 0}
              onClick={handleSpinWheel}
              className="absolute w-14 h-14 rounded-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 border-2 border-white text-slate-950 disabled:text-slate-300 text-xs font-black shadow-lg flex flex-col items-center justify-center cursor-pointer disabled:cursor-not-allowed transition"
            >
              <span>{isSpinning ? 'หมุน...' : 'หมุน!'}</span>
            </button>
          </div>

          <div className="space-y-3">
            <div className="game-card rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                  <Ticket className="w-4 h-4 text-amber-300" />
                  <span>ตั๋วหมุนวงล้อของคุณ</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-xl bg-amber-400 text-slate-950 font-mono font-black text-sm tabular-nums">
                  {funState.wheelSpinsAvailable} ใบ
                </span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">
                หมุนลุ้นรับเหรียญโบนัส เพชร พลังงานเต็มหลอด และจรวดเร่ง XP ทันที!
              </p>
              <button
                type="button"
                disabled={isSpinning || funState.wheelSpinsAvailable <= 0}
                onClick={handleSpinWheel}
                className="game-btn-amber w-full min-h-[42px] rounded-xl text-sm font-black flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {isSpinning
                    ? 'กำลังลุ้นรางวัล...'
                    : funState.wheelSpinsAvailable > 0
                      ? 'หมุนวงล้อนำโชคเลย!'
                      : 'ตั๋วหมดแล้ว · เก็บแต้ม Fun Fever เพื่อรับเพิ่ม'}
                </span>
              </button>
            </div>

            {wonSlice && (
              <div className="rounded-2xl bg-emerald-400/20 border border-emerald-300/60 p-3 space-y-1">
                <p className="text-xs font-black text-emerald-200">
                  ยินดีด้วย! คุณได้รับ "{wonSlice.labelTh}"
                </p>
                <p className="text-xs font-mono font-bold text-white tabular-nums">
                  +{wonSlice.rewardCoins}🪙 · +{wonSlice.rewardXp} XP
                  {wonSlice.rewardGems > 0 ? ` · +${wonSlice.rewardGems}💎` : ''}
                  {wonSlice.energyRestore > 0 ? ` · +${wonSlice.energyRestore}⚡` : ''}
                </p>
              </div>
            )}

            {/* Fun Fever Gauge Card */}
            <div className="game-slot rounded-2xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-black">
                <span className="text-orange-200 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-orange-400" />
                  <span>Fun Fever · หีบโบนัสฟรี</span>
                </span>
                <span className="font-mono text-amber-200 tabular-nums">
                  {funState.feverPoints}/{FUN_FEVER_MAX_POINTS}
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-900/90 border border-white/15 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-300 transition-all duration-300"
                  style={{ width: `${feverPct}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-300">
                ทุกๆ 4 กิจกรรมสนุก (ทำงาน เปิดหีบ เก็บขยะ เล่นกับสัตว์เลี้ยง มินิเกมส์) รับตั๋ววงล้อฟรี +1 ใบ!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 7-DAY DAILY GIFT CALENDAR */}
      {activeTab === 'gifts' && (
        <div className="space-y-3">
          <div className="game-card rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-0">
              <p className="text-xs font-black text-amber-200 flex items-center gap-1.5">
                <CalendarCheck className="w-4 h-4" />
                <span>
                  {dailyReady
                    ? `ของขวัญวันที่ ${nextDailyTier.day} พร้อมให้เปิดแล้ว!`
                    : 'วันนี้คุณเปิดกล่องของขวัญเรียบร้อยแล้ว'}
                </span>
              </p>
              <p className="text-xs text-slate-200 truncate">
                {dailyReady
                  ? `${nextDailyTier.titleTh} (+${nextDailyTier.rewardCoins}🪙 · +${nextDailyTier.rewardXp} XP${nextDailyTier.bonusSpinTickets > 0 ? ` · +${nextDailyTier.bonusSpinTickets} ตั๋ววงล้อ` : ''})`
                  : 'เข้ามาเล่นทุกวันให้ครบ 7 วันเพื่อปลดล็อกหีบสมบัติยักษ์ 500 เหรียญ!'}
              </p>
            </div>
            <button
              type="button"
              disabled={!dailyReady}
              onClick={handleClaimDailyGift}
              className="game-btn-emerald min-h-[42px] px-4 rounded-xl text-xs font-black whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {dailyReady ? 'เปิดของขวัญวันนี้!' : 'รับแล้ววันนี้ ✓'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {DAILY_GIFT_CALENDAR.map((tier) => {
              const claimed = funState.claimedStreakDays.includes(tier.day);
              const isTodayTarget = dailyReady && tier.day === nextDailyTier.day;
              return (
                <div
                  key={tier.day}
                  className={`rounded-2xl p-3 border flex flex-col justify-between gap-2 ${
                    tier.isMega ? 'sm:col-span-2' : ''
                  } ${
                    claimed
                      ? 'bg-emerald-500/15 border-emerald-300/45'
                      : isTodayTarget
                        ? 'bg-amber-400/20 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                        : 'bg-white/5 border-white/15'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-black text-cyan-200">
                      วันที่ {tier.day}
                    </span>
                    {claimed ? (
                      <Check className="w-4 h-4 text-emerald-300" />
                    ) : isTodayTarget ? (
                      <Gift className="w-4 h-4 text-amber-300" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-black text-white line-clamp-1">{tier.titleTh}</p>
                    <p className="text-[11px] font-mono font-bold text-amber-200 tabular-nums mt-0.5">
                      +{tier.rewardCoins}🪙 · +{tier.rewardXp} XP
                      {tier.rewardGems > 0 ? ` · +${tier.rewardGems}💎` : ''}
                    </p>
                    {tier.bonusSpinTickets > 0 && (
                      <p className="text-[10.5px] font-bold text-cyan-200 mt-0.5">
                        +ตั๋วหมุนวงล้อ {tier.bonusSpinTickets} ใบ
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: KID STICKER ALBUM */}
      {activeTab === 'stickers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {KID_STICKER_ALBUM.map((sticker) => {
            const claimed = funState.claimedStickerIds.includes(sticker.id);
            const progress = Math.min(sticker.target, sticker.evaluateProgress(cityState, farmState));
            const unlocked = progress >= sticker.target;
            const pct = Math.round((progress / sticker.target) * 100);

            return (
              <div
                key={sticker.id}
                className={`rounded-2xl p-3 border flex flex-col justify-between gap-2.5 ${
                  claimed
                    ? 'bg-emerald-500/15 border-emerald-300/45'
                    : unlocked
                      ? 'bg-amber-400/18 border-amber-300/80'
                      : 'bg-white/8 border-white/15'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border border-white/25"
                    style={{
                      backgroundColor: `${sticker.accentHex}30`,
                      color: sticker.accentHex,
                    }}
                  >
                    {STICKER_ICONS[sticker.id] || <Award className="w-5 h-5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="text-xs font-black text-white truncate">{sticker.titleTh}</p>
                      <span className="text-[10px] font-bold text-slate-300 shrink-0">
                        {sticker.categoryTh}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200/85 leading-snug mt-0.5">
                      {sticker.descTh}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-amber-200 font-bold">
                      +{sticker.rewardCoins}🪙 · +{sticker.rewardXp} XP
                      {sticker.rewardGems > 0 ? ` · +${sticker.rewardGems}💎` : ''} · +1 ตั๋ว
                    </span>
                    <span className="text-cyan-200 font-black">
                      {progress}/{sticker.target}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-900/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: sticker.accentHex,
                      }}
                    />
                  </div>
                </div>

                {claimed ? (
                  <div className="text-[11px] font-black text-emerald-300 flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" />
                    <span>สะสมลงสมุดสติกเกอร์แล้ว</span>
                  </div>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => handleClaimSticker(sticker.id)}
                    className="game-btn-amber w-full min-h-[38px] rounded-xl text-xs font-black cursor-pointer"
                  >
                    รับสติกเกอร์ + รางวัลเลย!
                  </button>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: PET BUDDY COMPANION */}
      {activeTab === 'pet' && (
        <div className="space-y-3">
          {cityState.petId !== 'none' ? (
            <div className="game-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-12 h-12 rounded-2xl bg-pink-400/20 border border-pink-300/45 text-pink-200 flex items-center justify-center shrink-0">
                  <PawPrint className="w-6 h-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-black text-white truncate">
                    เพื่อนซี้: {activePet.nameTh}
                  </p>
                  <p className="text-xs text-slate-200">
                    ความสุขเมือง{' '}
                    <span className="font-mono font-black text-pink-200 tabular-nums">
                      {cityState.happiness}/100
                    </span>{' '}
                    · พลังงานสูงสุด +{activePet.maxEnergyBonus} · โบนัสวันละ +{activePet.dailyWorkBonusCoins}🪙
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={cityState.petInteractedToday}
                onClick={handlePetInteract}
                className="game-btn-emerald min-h-[42px] px-4 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-55"
              >
                <Heart className="w-4 h-4" />
                <span>
                  {cityState.petInteractedToday
                    ? 'เล่นด้วยกันแล้ววันนี้ ✓'
                    : 'ลูบหัว & ให้อาหาร (+10⚡)'}
                </span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl bg-pink-400/15 border border-pink-300/40 p-3.5 flex items-center gap-3">
              <PawPrint className="w-6 h-6 text-pink-200 shrink-0" />
              <div className="text-xs">
                <p className="font-black text-white">ยังไม่มีเพื่อนซี้ร่วมผจญภัย!</p>
                <p className="text-slate-200">
                  หมุนวงล้อ & เปิดของขวัญวันแรกก็ได้เหรียญรับเลี้ยงน้องวิเชียรมาศ (420🪙) แล้ว!
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CITY_PETS.map((pet) => {
              const owned = cityState.petId === pet.id;
              const affordable = farmState.coins >= pet.priceCoins;
              return (
                <div
                  key={pet.id}
                  className={`rounded-2xl p-3 border flex flex-col justify-between gap-2.5 ${
                    owned
                      ? 'bg-pink-400/20 border-pink-300/75'
                      : 'bg-white/8 border-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-white truncate">
                        {pet.nameTh}
                      </p>
                      <p className="text-[11px] text-slate-200/85 mt-0.5">{pet.descTh}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-lg bg-slate-900/80 text-amber-200 font-mono font-black text-xs tabular-nums shrink-0">
                      {pet.priceCoins.toLocaleString()}🪙
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-cyan-200">
                    <span className="inline-flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />+{pet.maxEnergyBonus} พลังงานสูงสุด
                    </span>
                    <span className="inline-flex items-center gap-1 text-amber-200">
                      <Coins className="w-3.5 h-3.5" />+{pet.dailyWorkBonusCoins}/กะ
                    </span>
                  </div>
                  {owned ? (
                    <div className="text-xs font-black text-pink-200 flex items-center gap-1">
                      <Check className="w-4 h-4" />
                      <span>กำลังร่วมเดินทางกับคุณ</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={!affordable}
                      onClick={() => handleAdoptPet(pet.id)}
                      className="game-btn-sky w-full min-h-[38px] rounded-xl text-xs font-black cursor-pointer disabled:opacity-45"
                    >
                      {affordable
                        ? `รับเลี้ยง ${pet.nameTh}`
                        : `ต้องมี ${pet.priceCoins.toLocaleString()}🪙 (ขาด ${(pet.priceCoins - farmState.coins).toLocaleString()})`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </SystemPopupShell>
  );
};
