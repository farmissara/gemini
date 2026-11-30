import React, { useState } from 'react';
import {
  AlertTriangle,
  Briefcase,
  Coins,
  Dices,
  Flame,
  Gavel,
  Layers,
  Lock,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Siren,
  Sparkles,
  Ticket,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  BLACK_MARKET_ITEMS,
  buyBlackMarketItem,
  buyLotteryTicket,
  buySecurityUpgrade,
  chooseUnderworldFaction,
  CITY_FURNITURE,
  CITY_MARKET_COMMODITIES,
  CITY_SECURITY_UPGRADES,
  CITY_SHOP_ITEMS,
  drawCityLottery,
  getUndergroundRaidChance,
  MULTI_STEP_SCAMS,
  pawnCityAsset,
  performCourtAction,
  performPoliceAction,
  playCommunityLottery,
  playScratchTicket,
  playUndergroundGambling,
  redeemPawnedAsset,
  runMafiaSyndicateOp,
  runUndercoverStingOp,
  SCAM_SCHEMES,
  servePrisonLabor,
  THIEF_TYPES,
  tipOffUndergroundDen,
  useBlackMarketItem,
  type BlackMarketItemId,
  type CityActionResult,
  type CityInventoryItemId,
  type LifeCityState,
} from '../../lib/lifeCityEngine';

export type UnderworldLotteryTab = 'lottery' | 'underground' | 'blackmarket' | 'court' | 'security';

interface CityUnderworldLotteryModalProps {
  open: boolean;
  initialTab?: UnderworldLotteryTab;
  cityState: LifeCityState;
  coins: number;
  onClose: () => void;
  onRunAction: (res: CityActionResult, sfx?: 'coin' | 'tap' | 'gift' | 'weed') => void;
  onTriggerScam: () => void;
  onTriggerMultiStepScam?: () => void;
  onTriggerThief: () => void;
  onAdvanceDay: () => void;
}

export const CityUnderworldLotteryModal: React.FC<CityUnderworldLotteryModalProps> = ({
  open,
  initialTab = 'lottery',
  cityState,
  coins,
  onClose,
  onRunAction,
  onTriggerScam,
  onTriggerMultiStepScam,
  onTriggerThief,
  onAdvanceDay,
}) => {
  const [activeTab, setActiveTab] = useState<UnderworldLotteryTab>(initialTab);
  const [pickedNum, setPickedNum] = useState('88');
  const [undergroundLottoNum, setUndergroundLottoNum] = useState('77');
  const [ticketTier, setTicketTier] = useState<'standard' | 'vip'>('standard');
  const [stakeCoins, setStakeCoins] = useState<number>(150);
  const [lastOutcome, setLastOutcome] = useState<{
    tone: 'win' | 'loss' | 'raid' | 'info';
    headline: string;
    detail: string;
  } | null>(null);

  React.useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const inJail = cityState.jailDaysRemaining > 0;
  const tickets = cityState.lotteryTickets || [];
  const raidChancePct = Math.round(getUndergroundRaidChance(cityState, stakeCoins) * 100);
  const lottoRaidChancePct = Math.round(getUndergroundRaidChance(cityState, stakeCoins, 0.1) * 100);
  const bailFine = Math.max(
    180,
    cityState.wantedLevel * (cityState.careerId === 'police_officer' ? 120 : 180) +
      cityState.jailDaysRemaining * 160
  );
  const hasGuardPet = cityState.petId === 'shiba_pup' || cityState.petId === 'robo_owl';

  const handleRunUnderground = (
    res: CityActionResult,
    defaultSfx: 'coin' | 'tap' | 'gift' | 'weed' = 'coin'
  ) => {
    if (!res.ok) {
      setLastOutcome({
        tone: 'info',
        headline: 'ไม่สามารถดำเนินการได้',
        detail: res.errorTh || 'ตรวจสอบเงื่อนไขอีกครั้ง',
      });
      onRunAction(res, 'weed');
      return;
    }
    if (res.caughtByPolice || res.state.jailDaysRemaining > cityState.jailDaysRemaining) {
      setLastOutcome({
        tone: 'raid',
        headline: 'ไซเรนดังลั่น! ตำรวจบุกทลายบ่อนเถื่อน!',
        detail: res.messageTh,
      });
      onRunAction(res, 'weed');
      return;
    }
    setLastOutcome({
      tone: res.coinDelta > 0 ? 'win' : 'loss',
      headline: res.rollSummaryTh || (res.coinDelta > 0 ? 'ผลเดิมพันชนะ!' : 'ผลเดิมพันรอบนี้'),
      detail: res.messageTh,
    });
    onRunAction(res, res.coinDelta > 0 ? defaultSfx : 'tap');
  };

  const handleIllegalMission = (
    action: 'illegal_smuggle' | 'illegal_blackmarket' | 'illegal_fraud'
  ) => {
    const res = performPoliceAction(cityState, action, coins);
    handleRunUnderground(res, 'coin');
  };

  const randomizeLuckyNumber = () => {
    const num = String(Math.floor(Math.random() * 100)).padStart(2, '0');
    setPickedNum(num);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1E293B]/55 flex items-center justify-center p-3 sm:p-4">
      <div className="game-panel max-w-3xl w-full max-h-[92vh] rounded-3xl overflow-hidden flex flex-col text-[#2C2218]">
        {/* Header */}
        <div className="game-header-bar px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-mono font-black text-amber-700">
              เสี่ยงโชค · ซอยมืด · เรดาร์จับโจร & Scammer
            </p>
            <h3 className="text-base sm:text-lg font-black text-[#2C2218] truncate">
              แผงสลากกินแบ่ง, บ่อนเถื่อนใต้ดิน & ศูนย์ต้านมิจฉาชีพ
            </h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="game-slot px-2.5 py-1 rounded-xl text-xs font-mono font-black text-amber-800 tabular-nums whitespace-nowrap">
              เงินสด {coins.toLocaleString()}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่าง"
              className="game-btn-cream w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 sm:px-5 pt-3 shrink-0">
          <div className="game-tab-tray p-1 rounded-2xl grid grid-cols-2 sm:grid-cols-5 gap-1">
            <button
              type="button"
              onClick={() => {
                setActiveTab('lottery');
                setLastOutcome(null);
              }}
              className={`h-9 px-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'lottery' ? 'game-btn-amber' : 'text-[#5B4935] hover:bg-white/60'
              }`}
            >
              <Ticket className="w-3.5 h-3.5 shrink-0" />
              <span>ลอตเตอรี่ ({tickets.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('underground');
                setLastOutcome(null);
              }}
              className={`h-9 px-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'underground' ? 'game-btn-rose' : 'text-[#5B4935] hover:bg-white/60'
              }`}
            >
              <Dices className="w-3.5 h-3.5 shrink-0" />
              <span>บ่อน & สายลับ ({raidChancePct}%)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('blackmarket');
                setLastOutcome(null);
              }}
              className={`h-9 px-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'blackmarket' ? 'game-btn-violet' : 'text-[#5B4935] hover:bg-white/60'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
              <span>ตลาดมืด & จำนำ</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('court');
                setLastOutcome(null);
              }}
              className={`h-9 px-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'court' ? 'game-btn-emerald' : 'text-[#5B4935] hover:bg-white/60'
              }`}
            >
              <Scale className="w-3.5 h-3.5 shrink-0" />
              <span>ศาล & เครดิตบูโร</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('security');
                setLastOutcome(null);
              }}
              className={`col-span-2 sm:col-span-1 h-9 px-2 rounded-xl text-[11.5px] font-black flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                activeTab === 'security' ? 'game-btn-sky' : 'text-[#5B4935] hover:bg-white/60'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>กันภัย & เรดาร์</span>
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* ACTIVE IN-JAIL ALERT */}
          {inJail && (
            <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-[#FFF4F2] to-amber-50 border-2 border-rose-400 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-rose-900">
                      คุณกำลังถูกคุมขังในเรือนจำเมือง (เหลืออีก {cityState.jailDaysRemaining} วัน)
                    </h4>
                    <p className="text-xs text-rose-800 mt-0.5 tabular-nums">
                      หมายจับ {cityState.wantedLevel}★ · ประวัติคดี {cityState.criminalRecord} ครั้ง · ระหว่างติดคุกจะทำงานและเสี่ยงโชคไม่ได้
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={coins < bailFine}
                  onClick={() => onRunAction(performPoliceAction(cityState, 'pay_bail_or_fine', coins), 'tap')}
                  className="game-btn-rose h-9 px-3.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap tabular-nums"
                >
                  <Gavel className="w-3.5 h-3.5" />
                  <span>ยื่นประกันตัว ({bailFine.toLocaleString()} เหรียญ)</span>
                </button>
                <button
                  type="button"
                  disabled={cityState.energy < 24}
                  onClick={() => onRunAction(servePrisonLabor(cityState), 'coin')}
                  className="game-btn-amber h-9 px-3.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  ทำงานในเรือนจำ (-1 วันโทษ · +35🪙)
                </button>
                <button
                  type="button"
                  onClick={onAdvanceDay}
                  className="game-btn-cream h-9 px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                >
                  นอนชดใช้โทษ (+1 วัน)
                </button>
              </div>
            </div>
          )}

          {/* LIVE RESULT FEEDBACK */}
          {lastOutcome && (
            <div
              className={`rounded-2xl border-2 p-3.5 flex items-start gap-3 ${
                lastOutcome.tone === 'raid'
                  ? 'bg-rose-100 border-rose-500 text-rose-950'
                  : lastOutcome.tone === 'win'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                    : lastOutcome.tone === 'loss'
                      ? 'bg-amber-50 border-amber-400 text-amber-950'
                      : 'bg-[#FFFDF5] border-[#DEC99E] text-[#2C2218]'
              }`}
            >
              {lastOutcome.tone === 'raid' ? (
                <Siren className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              ) : lastOutcome.tone === 'win' ? (
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-black">{lastOutcome.headline}</p>
                <p className="text-xs opacity-90 mt-0.5">{lastOutcome.detail}</p>
              </div>
            </div>
          )}

          {/* TAB 1: LOTTERY */}
          {activeTab === 'lottery' && (
            <div className="space-y-4">
              <div className="game-card rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218]">
                      สลากกินแบ่งเมืองจำลอง (เลือกเลขท้าย 2 ตัว 00–99)
                    </h4>
                    <p className="text-xs text-[#6E5C46]">
                      ซื้อสะสมไว้รอออกรางวัลเมื่อกด +1 วัน หรือกดหมุนวงล้อออกรางวัลทันทีได้เลย!
                    </p>
                  </div>
                  {cityState.lastLotteryDraw && (
                    <span className="text-xs font-mono font-black text-emerald-700 tabular-nums">
                      งวดล่าสุด (วันที่ {cityState.lastLotteryDraw.day}): เลข {cityState.lastLotteryDraw.winning2Digit} · จ่าย {cityState.lastLotteryDraw.totalPrize.toLocaleString()}🪙
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-[11px] font-black text-[#5B4935] mb-1">
                      กรอกเลขเด็ด 2 หลัก (00–99)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        maxLength={2}
                        value={pickedNum}
                        onChange={(e) => setPickedNum(e.target.value.replace(/\D/g, '').slice(0, 2))}
                        className="w-24 h-10 rounded-xl bg-white border-2 border-[#D4C198] text-center text-lg font-mono font-black text-[#2C2218] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={randomizeLuckyNumber}
                        className="game-btn-cream h-10 px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                      >
                        สุ่มเลข
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-[#5B4935] mb-1">
                      ประเภทสลาก
                    </label>
                    <div className="game-tab-tray p-1 rounded-xl grid grid-cols-2 gap-1">
                      <button
                        type="button"
                        onClick={() => setTicketTier('standard')}
                        className={`h-8 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${
                          ticketTier === 'standard' ? 'game-btn-sky' : 'text-[#5B4935]'
                        }`}
                      >
                        ปกติ (50🪙)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTicketTier('vip')}
                        className={`h-8 rounded-lg text-[11px] font-black cursor-pointer whitespace-nowrap ${
                          ticketTier === 'vip' ? 'game-btn-amber' : 'text-[#5B4935]'
                        }`}
                      >
                        VIP (150🪙)
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => {
                      const res = buyLotteryTicket(cityState, pickedNum || '00', ticketTier, coins);
                      setLastOutcome({
                        tone: res.ok ? 'info' : 'loss',
                        headline: res.ok ? `จองสลากเลข ${pickedNum.padStart(2, '0')} สำเร็จ` : 'ซื้อสลากไม่สำเร็จ',
                        detail: res.ok ? res.messageTh : res.errorTh || '',
                      });
                      onRunAction(res, res.ok ? 'coin' : 'weed');
                    }}
                    className="game-btn-emerald h-10 px-4 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    ซื้อสลาก ({ticketTier === 'vip' ? '150' : '50'} เหรียญ)
                  </button>
                </div>

                <div className="text-[11px] text-[#5B4935] flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold tabular-nums">
                  <span>รางวัลปกติ: ตรงเป๊ะ +1,200 · กลับเลข +180 · ท้ายตรง +70</span>
                  <span aria-hidden="true">·</span>
                  <span>VIP: ตรงเป๊ะ +3,800 · กลับเลข +520 · ท้ายตรง +180</span>
                </div>

                {/* Pending Tickets & Instant Draw */}
                <div className="game-slot rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-black text-[#2C2218]">
                      สลากในมือรอบนี้ ({tickets.length}/10 ใบ)
                    </p>
                    {tickets.length === 0 ? (
                      <p className="text-[11px] text-[#6E5C46]">ยังไม่มีสลากที่ซื้อไว้ เลือกเลขแล้วกดซื้อได้เลย</p>
                    ) : (
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        {tickets.map((t) => (
                          <span
                            key={t.id}
                            className={`px-2 py-0.5 rounded-lg text-xs font-mono font-black border tabular-nums ${
                              t.tier === 'vip'
                                ? 'bg-amber-100 border-amber-400 text-amber-900'
                                : 'bg-white border-[#DEC99E] text-[#2C2218]'
                            }`}
                          >
                            {t.numberStr} {t.tier === 'vip' ? 'VIP' : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={tickets.length === 0}
                    onClick={() => {
                      const res = drawCityLottery(cityState);
                      setLastOutcome({
                        tone: res.coinDelta > 0 ? 'win' : 'loss',
                        headline: res.rollSummaryTh || 'ประกาศผลรางวัลสลากเมือง',
                        detail: res.ok ? res.messageTh : res.errorTh || '',
                      });
                      onRunAction(res, res.coinDelta > 0 ? 'gift' : 'tap');
                    }}
                    className="game-btn-amber h-9 px-4 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap shrink-0"
                  >
                    หมุนวงล้อออกรางวัลทันที!
                  </button>
                </div>
              </div>

              {/* Quick Scratch & Classic Community Lottery */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218]">บัตรขูดนำโชคด่วน (30 เหรียญ)</h4>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      ลุ้นรับเงินสดทันที 40 / 90 / 350 เหรียญ รู้ผลทันใจใน 1 วินาที
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => {
                      const res = playScratchTicket(cityState, coins);
                      setLastOutcome({
                        tone: res.coinDelta > 0 ? 'win' : 'loss',
                        headline: res.rollSummaryTh || 'ผลบัตรขูดนำโชค',
                        detail: res.ok ? res.messageTh : res.errorTh || '',
                      });
                      onRunAction(res, res.coinDelta > 0 ? 'coin' : 'tap');
                    }}
                    className="game-btn-sky h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    ขูดบัตรนำโชค (-30 เหรียญ)
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218]">สลากการกุศลชุมชน (50 เหรียญ)</h4>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      ลุ้นแจ็กพอต 500 เหรียญ หากไม่ถูกยังได้แต้มบุญชุมชน +2 แต้มฟรี
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => {
                      const res = playCommunityLottery(cityState, coins);
                      setLastOutcome({
                        tone: res.coinDelta > 0 ? 'win' : 'info',
                        headline: res.coinDelta > 0 ? 'ถูกรางวัลสลากชุมชน!' : 'สมทบทุนชุมชนแล้ว',
                        detail: res.ok ? res.messageTh : res.errorTh || '',
                      });
                      onRunAction(res, res.coinDelta > 0 ? 'gift' : 'tap');
                    }}
                    className="game-btn-amber h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    ลุ้นสลากการกุศล (-50 เหรียญ)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: UNDERGROUND ILLEGAL GAMBLING DEN & BLACK MARKET */}
          {activeTab === 'underground' && (
            <div className="space-y-4">
              {/* Police Raid Risk Meter + Honest Tip-Off */}
              <div className="rounded-2xl bg-gradient-to-br from-[#FFF1F2] via-[#FFF8EB] to-[#FEF2F2] border-2 border-rose-300 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-rose-900 flex items-center gap-1.5">
                      <Siren className="w-4 h-4 text-rose-600" />
                      <span>เขตบ่อนเถื่อนผิดกฎหมาย — เสี่ยงตำรวจบุกจับจริง!</span>
                    </h4>
                    <p className="text-xs text-rose-800 mt-0.5 tabular-nums">
                      ถ้าโดนตำรวจบุก: ถูกยึดเดิมพัน + ปรับเงินหนัก + ติดคุก 2–3 วัน + เครดิตสกอร์ตก -35! (ค่าปรับสะสม: {(cityState.totalFinesPaid || 0).toLocaleString()}🪙)
                    </p>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-[11px] font-bold text-rose-700">โอกาสตำรวจบุกตานี้</p>
                    <p className="text-xl font-black text-rose-600">{raidChancePct}%</p>
                  </div>
                </div>

                {/* Risk Gauge Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[#5B4935] tabular-nums">
                    <span>ความร้อนของซอยมืด (Heat): {cityState.denHeat || 0}/100</span>
                    <span>หมายจับ: {cityState.wantedLevel} ★ · {cityState.timeOfDay === 'night' ? 'กลางคืน (-5% เสี่ยง)' : 'กลางวัน (+10% สายตรวจชุก)'}</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-rose-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 transition-all"
                      style={{ width: `${Math.max(8, raidChancePct)}%` }}
                    />
                  </div>
                </div>

                {/* Stake selector & Police tip-off */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-black text-[#2C2218]">ลงเดิมพัน:</span>
                    {[50, 150, 350, 600].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setStakeCoins(amt)}
                        className={`h-8 px-3 rounded-lg text-xs font-mono font-black cursor-pointer tabular-nums ${
                          stakeCoins === amt ? 'game-btn-rose' : 'game-btn-cream'
                        }`}
                      >
                        {amt}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={inJail || cityState.energy < 12}
                    onClick={() => handleRunUnderground(tipOffUndergroundDen(cityState), 'gift')}
                    className="game-btn-sky h-8 px-3 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                  >
                    แจ้งตำรวจทลายบ่อน (+{cityState.careerId === 'police_officer' ? 320 : 160}🪙)
                  </button>
                </div>
              </div>

              {/* Underground Betting Games */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-[#2C2218]">ไฮโลใต้ดิน (แทงสูง / ต่ำ)</h4>
                      <span className="text-[11px] font-mono font-black text-emerald-700">จ่าย 2.0×</span>
                    </div>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      ลูกเต๋า 3 ลูก: 4–10 แต้มออกต่ำ, 11–17 แต้มออกสูง (ออกตองเจ้ามือกิน)
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() =>
                        handleRunUnderground(
                          playUndergroundGambling(cityState, 'hilo_high_low', stakeCoins, 'low', coins)
                        )
                      }
                      className="game-btn-amber h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                    >
                      แทงต่ำ ({stakeCoins})
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() =>
                        handleRunUnderground(
                          playUndergroundGambling(cityState, 'hilo_high_low', stakeCoins, 'high', coins)
                        )
                      }
                      className="game-btn-rose h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                    >
                      แทงสูง ({stakeCoins})
                    </button>
                  </div>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-[#2C2218]">แทงตองไฮโลเสี่ยงสูง</h4>
                      <span className="text-[11px] font-mono font-black text-amber-700">จ่าย 6.0×</span>
                    </div>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      ลุ้นลูกเต๋า 3 ลูกออกเลขเดียวกันทุกหน้า อัตราจ่ายสูง 6 เท่า!
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() =>
                      handleRunUnderground(
                        playUndergroundGambling(cityState, 'hilo_triple', stakeCoins, 'triple', coins)
                      )
                    }
                    className="game-btn-violet h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    ลุ้นตอง 3 ลูก ({stakeCoins} เหรียญ)
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-[#2C2218]">ไพ่ป๊อกเด้งใต้ดิน</h4>
                      <span className="text-[11px] font-mono font-black text-emerald-700">จ่าย 2.1×</span>
                    </div>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      ดวลแต้ม 1–9 กับเจ้ามือบ่อนเถื่อนแบบตาต่อตา ฟันต่อฟัน
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() =>
                      handleRunUnderground(
                        playUndergroundGambling(cityState, 'pok_deng_21', stakeCoins, 'draw', coins)
                      )
                    }
                    className="game-btn-rose h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    จั่วไพ่ดวลเจ้ามือ ({stakeCoins} เหรียญ)
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-[#2C2218]">วงล้อรูเล็ตเถื่อน</h4>
                      <span className="text-[11px] font-mono font-black text-amber-700">สูงสุด 3.5×</span>
                    </div>
                    <p className="text-xs text-[#6E5C46] mt-1">
                      หมุนวงล้อลุ้นตัวคูณ 0× / 0.5× / 1.5× / 2.5× / 3.5× (เสียง่าย-รวยไว-เสี่ยงคุก)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() =>
                      handleRunUnderground(
                        playUndergroundGambling(cityState, 'underground_wheel', stakeCoins, 'draw', coins)
                      )
                    }
                    className="game-btn-amber h-9 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer"
                  >
                    หมุนวงล้อเถื่อน ({stakeCoins} เหรียญ)
                  </button>
                </div>

                {/* Underground 2-Digit Illegal Bookie Lottery */}
                <div className="sm:col-span-2 game-card rounded-2xl p-4 space-y-2.5 border-2 border-rose-300 bg-gradient-to-r from-[#FFF5F5] to-[#FFFBEB]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-black text-rose-900">
                        หวยใต้ดิน 2 ตัว (เจ้ามือเถื่อน · จ่ายตรงเป๊ะ 55× / กลับเลข 4×)
                      </h4>
                      <p className="text-xs text-[#5B4935] mt-0.5">
                        ออกผลทันที! จ่ายหนักกว่าสลากถูกกฎหมาย แต่สายสืบจับตาเข้มงวด (เสี่ยงตำรวจบุก {lottoRaidChancePct}%)
                      </p>
                    </div>
                    <span className="text-xs font-mono font-black text-rose-700 tabular-nums">
                      ถูกตรงเป๊ะรับ {(stakeCoins * 55).toLocaleString()}🪙
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={2}
                      value={undergroundLottoNum}
                      onChange={(e) => setUndergroundLottoNum(e.target.value.replace(/\D/g, '').slice(0, 2))}
                      aria-label="เลขหวยใต้ดิน 2 ตัว"
                      className="w-20 h-9 rounded-xl bg-white border-2 border-rose-300 text-center text-base font-mono font-black text-[#2C2218] tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setUndergroundLottoNum(String(Math.floor(Math.random() * 100)).padStart(2, '0'))
                      }
                      className="game-btn-cream h-9 px-3 rounded-xl text-xs font-black cursor-pointer"
                    >
                      สุ่มเลข
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() =>
                        handleRunUnderground(
                          playUndergroundGambling(
                            cityState,
                            'underground_lotto_2d',
                            stakeCoins,
                            undergroundLottoNum || '00',
                            coins
                          )
                        )
                      }
                      className="game-btn-rose flex-1 min-w-[180px] h-9 px-4 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-black cursor-pointer whitespace-nowrap"
                    >
                      แทงหวยใต้ดินเลข {undergroundLottoNum.padStart(2, '0')} ({stakeCoins} เหรียญ)
                    </button>
                  </div>
                </div>
              </div>

              {/* Faction Path: Mafia Syndicate vs Undercover Agent */}
              <div className="game-panel rounded-2xl p-4 space-y-3 border-2 border-[#DEC99E]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 text-amber-700" />
                      <span>เลือกเส้นทางลับ 2 ด้าน: สายมาเฟีย/สายเทา vs สายลับนอกเครื่องแบบ</span>
                    </h4>
                    <p className="text-xs text-[#6E5C46] mt-0.5">
                      สถานะปัจจุบัน:{' '}
                      <strong className="text-[#2C2218]">
                        {cityState.underworldFaction === 'mafia_boss'
                          ? `เจ้าพ่อบ่อนลับ (XP ${cityState.factionXp || 0})`
                          : cityState.underworldFaction === 'undercover_agent'
                            ? `สายลับนอกเครื่องแบบ (XP ${cityState.factionXp || 0})`
                            : 'พลเมืองทั่วไป (ยังไม่เลือกสังกัด)'}
                      </strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(chooseUnderworldFaction(cityState, 'mafia_boss'), 'tap')}
                      className={`h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45 ${
                        cityState.underworldFaction === 'mafia_boss' ? 'game-btn-rose' : 'game-btn-cream'
                      }`}
                    >
                      เข้าสายมาเฟีย (+15% กำไรบ่อน)
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() =>
                        handleRunUnderground(chooseUnderworldFaction(cityState, 'undercover_agent'), 'gift')
                      }
                      className={`h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45 ${
                        cityState.underworldFaction === 'undercover_agent' ? 'game-btn-sky' : 'game-btn-cream'
                      }`}
                    >
                      เป็นสายลับนอกเครื่องแบบ (+35% รางวัลจับ)
                    </button>
                  </div>
                </div>

                {cityState.underworldFaction === 'mafia_boss' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runMafiaSyndicateOp(cityState, 'collect_tribute', coins), 'coin')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                    >
                      <p className="text-xs font-black text-[#2C2218]">เดินเก็บส่วยย่านมืด (-18 ⚡)</p>
                      <p className="text-[11px] text-emerald-700 font-bold mt-0.5">รับ +320+🪙 · เสี่ยงตำรวจจับ 24%</p>
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runMafiaSyndicateOp(cityState, 'launder_money', coins), 'coin')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                    >
                      <p className="text-xs font-black text-[#2C2218]">ฟอกกำไรสายเทา (-14 ⚡)</p>
                      <p className="text-[11px] text-amber-700 font-bold mt-0.5">
                        รอฟอก {(cityState.illegalGainsTotal || 0).toLocaleString()}🪙 · โอนเข้าธนาคาร
                      </p>
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runMafiaSyndicateOp(cityState, 'bribe_inspector', coins), 'tap')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                    >
                      <p className="text-xs font-black text-[#2C2218]">จ่ายส่วยเคลียร์สายตรวจ (-180🪙)</p>
                      <p className="text-[11px] text-sky-700 font-bold mt-0.5">ลดโอกาสบุกบ่อน -12% นาน 2 วัน</p>
                    </button>
                  </div>
                )}

                {cityState.underworldFaction === 'undercover_agent' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runUndercoverStingOp(cityState, 'sting_scammer_ring'), 'gift')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition border-sky-300"
                    >
                      <p className="text-xs font-black text-[#2C2218]">ล่อซื้อรังแก๊งคอลฯ (-18 ⚡)</p>
                      <p className="text-[11px] text-emerald-700 font-bold mt-0.5">รับ +350+🪙 · เครดิต +10</p>
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runUndercoverStingOp(cityState, 'sting_gambling_boss'), 'gift')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition border-sky-300"
                    >
                      <p className="text-xs font-black text-[#2C2218]">แฝงตัวทลายเจ้ามือใหญ่ (-22 ⚡)</p>
                      <p className="text-[11px] text-emerald-700 font-bold mt-0.5">รับ +480+🪙 · ล้าง Heat หมด</p>
                    </button>
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(runUndercoverStingOp(cityState, 'trace_black_market'), 'gift')}
                      className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition border-sky-300"
                    >
                      <p className="text-xs font-black text-[#2C2218]">แกะรอยยึดตลาดมืด (-16 ⚡)</p>
                      <p className="text-[11px] text-sky-700 font-bold mt-0.5">รับ +290+🪙 · ลดน่าสงสัย -20</p>
                    </button>
                  </div>
                )}
              </div>

              {/* Black Market Underground Missions */}
              <div className="game-panel rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-black text-[#2C2218] flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>งานใต้ดินผิดกฎหมาย (ใช้ 20 พลังงาน · ถ้าพลาดโดนปรับ + ติดคุก 2 วัน)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => handleIllegalMission('illegal_smuggle')}
                    className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                  >
                    <p className="text-xs font-black text-[#2C2218]">ลักลอบขนของหนีภาษี</p>
                    <p className="text-[11px] text-emerald-700 font-bold mt-0.5">ได้ +420🪙 · โอกาสโดนจับ 35%</p>
                  </button>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => handleIllegalMission('illegal_blackmarket')}
                    className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                  >
                    <p className="text-xs font-black text-[#2C2218]">ค้าขายในตลาดมืดลับ</p>
                    <p className="text-[11px] text-amber-700 font-bold mt-0.5">ได้ +680🪙 · โอกาสโดนจับ 48%</p>
                  </button>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => handleIllegalMission('illegal_fraud')}
                    className="game-card p-3 rounded-xl text-left disabled:opacity-45 cursor-pointer hover:-translate-y-0.5 transition"
                  >
                    <p className="text-xs font-black text-[#2C2218]">เจาะระบบปั่นตัวเลขการเงิน</p>
                    <p className="text-[11px] text-rose-700 font-bold mt-0.5">ได้ +1,100🪙 · โอกาสโดนจับ 60%</p>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: BLACK MARKET & PAWNSHOP */}
          {activeTab === 'blackmarket' && (
            <div className="space-y-4">
              {/* Suspicion Meter */}
              <div className="rounded-2xl bg-[#FFFDF5] border-2 border-purple-300 p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-purple-950">ตลาดมืดลับ &amp; ร้านของร้อนซอยมืด</h4>
                    <p className="text-xs text-[#5B4935]">
                      ซื้อของเถื่อนช่วยเอาตัวรอดได้ แต่ยิ่งค่าความน่าสงสัยสูงยิ่งเสี่ยงตำรวจตั้งด่านค้น!
                    </p>
                  </div>
                  <span className="font-mono text-sm font-black text-purple-800 tabular-nums">
                    ความน่าสงสัย {cityState.suspicionLevel || 0}/100%
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-purple-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-purple-700 transition-all"
                    style={{ width: `${Math.max(5, cityState.suspicionLevel || 0)}%` }}
                  />
                </div>
              </div>

              {/* Black Market Catalog & Owned Items */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {BLACK_MARKET_ITEMS.map((item) => {
                  const ownedQty = (cityState.blackMarketBag || {})[item.id as BlackMarketItemId] || 0;
                  const isScannerActive = item.id === 'police_scanner' && (cityState.scannerUntilDay || 0) >= cityState.day;
                  return (
                    <div key={item.id} className="game-card rounded-2xl p-3.5 space-y-2 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h5 className="text-xs sm:text-sm font-black text-[#2C2218]">{item.nameTh}</h5>
                          <span className="text-xs font-mono font-black text-purple-700 shrink-0 tabular-nums">
                            {item.priceCoins}🪙
                          </span>
                        </div>
                        <p className="text-[11px] text-[#5B4935] mt-1">{item.effectTh}</p>
                        <p className="text-[10.5px] text-rose-700 font-semibold mt-0.5">
                          +ความน่าสงสัย {item.suspicionGain}% · {item.descTh}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={inJail || coins < item.priceCoins || isScannerActive}
                          onClick={() =>
                            handleRunUnderground(buyBlackMarketItem(cityState, item.id, coins), 'tap')
                          }
                          className="game-btn-violet flex-1 h-8 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                        >
                          {isScannerActive ? 'เปิดใช้งานอยู่' : `แอบซื้อ (${item.priceCoins}🪙)`}
                        </button>
                        {item.id !== 'police_scanner' && ownedQty > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleRunUnderground(useBlackMarketItem(cityState, item.id), 'gift')
                            }
                            className="game-btn-amber h-8 px-3 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
                          >
                            ใช้ ({ownedQty})
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Pawnshop */}
              <div className="game-panel rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <Coins className="w-4 h-4 text-amber-600" />
                      <span>โรงรับจำนำฉุกเฉินเมือง (จำนำรับเงินสด 65% · ไถ่คืนภายใน 5 วัน)</span>
                    </h4>
                    <p className="text-xs text-[#6E5C46]">
                      เปลี่ยนไอเทม เฟอร์นิเจอร์ หรือสินค้าตลาดกลางเป็นเงินหมุนด่วน (หากเลยกำหนดจะหลุดจำนำ!)
                    </p>
                  </div>
                </div>

                {/* Pawnable Items */}
                <div className="flex flex-wrap gap-2">
                  {CITY_SHOP_ITEMS.filter((i) => (cityState.bag[i.id as CityInventoryItemId] || 0) > 0).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(pawnCityAsset(cityState, 'bag_item', item.id), 'coin')}
                      className="game-btn-cream h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45"
                    >
                      จำนำ {item.nameTh} (x{cityState.bag[item.id as CityInventoryItemId]}) +{Math.max(25, Math.round(item.priceCoins * 0.65))}🪙
                    </button>
                  ))}
                  {(cityState.ownedFurniture || []).map((fId) => {
                    const f = CITY_FURNITURE.find((x) => x.id === fId);
                    if (!f) return null;
                    return (
                      <button
                        key={fId}
                        type="button"
                        disabled={inJail}
                        onClick={() => handleRunUnderground(pawnCityAsset(cityState, 'furniture', fId), 'coin')}
                        className="game-btn-amber h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45"
                      >
                        จำนำ {f.nameTh} +{Math.max(25, Math.round(f.priceCoins * 0.65))}🪙
                      </button>
                    );
                  })}
                  {CITY_MARKET_COMMODITIES.filter((c) => (cityState.commodityHoldings[c.id] || 0) > 0).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      disabled={inJail}
                      onClick={() => handleRunUnderground(pawnCityAsset(cityState, 'commodity', c.id), 'coin')}
                      className="game-btn-cream h-8 px-3 rounded-xl text-xs font-black cursor-pointer disabled:opacity-45"
                    >
                      จำนำ {c.nameTh} (x{cityState.commodityHoldings[c.id]})
                    </button>
                  ))}
                </div>

                {/* Active Pawn Tickets */}
                {(cityState.pawnedItems || []).length > 0 ? (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-black text-[#5B4935]">
                      ตั๋วจำนำที่รอไถ่ถอน ({cityState.pawnedItems!.length} รายการ):
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {cityState.pawnedItems!.map((t) => (
                        <div key={t.id} className="game-slot rounded-xl p-3 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-black text-[#2C2218] truncate">{t.labelTh}</p>
                            <p className="text-[11px] text-[#6E5C46] tabular-nums">
                              ไถ่คืน {t.redeemCostCoins}🪙 · ครบกำหนดวันที่ {t.dueDay}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={coins < t.redeemCostCoins}
                            onClick={() => handleRunUnderground(redeemPawnedAsset(cityState, t.id, coins), 'gift')}
                            className="game-btn-emerald h-8 px-3 rounded-lg disabled:opacity-45 text-xs font-black cursor-pointer shrink-0"
                          >
                            ไถ่คืน
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#6E5C46]">ยังไม่มีตั๋วจำนำค้างอยู่</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: MOCK COURTROOM & CREDIT BUREAU */}
          {activeTab === 'court' && (
            <div className="space-y-4">
              {/* Bureau & Court Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="game-slot rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-[#6E5C46]">เครดิตบูโรเมือง</p>
                  <p className="text-lg font-mono font-black text-emerald-700 tabular-nums">
                    {cityState.creditScore}/850
                  </p>
                </div>
                <div className="game-slot rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-[#6E5C46]">ประวัติคดีติดตัว</p>
                  <p className={`text-lg font-mono font-black tabular-nums ${cityState.criminalRecord > 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {cityState.criminalRecord} คดี
                  </p>
                </div>
                <div className="game-slot rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-[#6E5C46]">เสียหายโดนโกงรอฟ้อง</p>
                  <p className="text-lg font-mono font-black text-amber-700 tabular-nums">
                    {(cityState.scamLossesTotal || 0).toLocaleString()}🪙
                  </p>
                </div>
                <div className="game-slot rounded-2xl p-3">
                  <p className="text-[11px] font-bold text-[#6E5C46]">ชนะคดีในศาลแล้ว</p>
                  <p className="text-lg font-mono font-black text-sky-700 tabular-nums">
                    {cityState.scamCasesWonCount || 0} ครั้ง
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <Gavel className="w-4 h-4 text-emerald-700" />
                      <span>ฟ้องศาลทวงคืนเงินจาก Scammer</span>
                    </h4>
                    <p className="text-xs text-[#5B4935] mt-1">
                      ใช้ค่าธรรมเนียมศาล 90🪙 + 14⚡ ยื่นฟ้องอายัดบัญชีม้าคืน ~78% ของยอดที่เคยโดนหลอก + Credit +25
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail || (cityState.scamLossesTotal || 0) <= 0}
                    onClick={() => handleRunUnderground(performCourtAction(cityState, 'sue_scammer_court', coins), 'coin')}
                    className="game-btn-emerald h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                  >
                    ยื่นฟ้องเรียกค่าเสียหาย (-90🪙)
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4 text-sky-700" />
                      <span>ยื่นคำร้องล้างประวัติอาชญากรรม</span>
                    </h4>
                    <p className="text-xs text-[#5B4935] mt-1">
                      เมื่อมีประวัติคดีจะสมัครตำรวจ/กู้เงินนักลงทุนไม่ได้ · ล้างประวัติปลดล็อกสิทธิ์ + Credit +35
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail || cityState.criminalRecord <= 0 || cityState.wantedLevel > 0}
                    onClick={() => handleRunUnderground(performCourtAction(cityState, 'expunge_criminal_record', coins), 'gift')}
                    className="game-btn-sky h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                  >
                    ล้างประวัติคดี ({Math.min(600, 180 * Math.max(1, cityState.criminalRecord))}🪙)
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218]">ปรึกษาปรับปรุงคะแนนเครดิตบูโร</h4>
                    <p className="text-xs text-[#5B4935] mt-1">
                      ตรวจแก้ข้อมูลหนี้สินและวางแผนการเงินประจำวัน (+30 Credit Score · ใช้ 100🪙 + 10⚡)
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={inJail || cityState.creditRepairedDay === cityState.day}
                    onClick={() => handleRunUnderground(performCourtAction(cityState, 'credit_bureau_repair', coins), 'gift')}
                    className="game-btn-amber h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                  >
                    {cityState.creditRepairedDay === cityState.day ? 'ปรับปรุงเครดิตวันนี้แล้ว' : 'อัปเกรดเครดิตบูโร (+30 Credit)'}
                  </button>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218]">ยื่นอุทธรณ์ลดโทษระหว่างติดคุก</h4>
                    <p className="text-xs text-[#5B4935] mt-1">
                      จ่ายค่าธรรมเนียมศาล 60🪙 + 12⚡ ขอความเมตตาลดวันจำคุก -1 วัน และลดหมายจับ -1 ★
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!inJail}
                    onClick={() => handleRunUnderground(performCourtAction(cityState, 'appeal_bail_reduction', coins), 'tap')}
                    className="game-btn-rose h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                  >
                    ยื่นอุทธรณ์ลดโทษ (-60🪙)
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SECURITY UPGRADES, SCAMMERS & DIVERSE THIEVES RADAR */}
          {activeTab === 'security' && (
            <div className="space-y-4">
              {/* Home & Mobile Security + Cyber Fraud Insurance */}
              <div className="game-panel rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>ระบบรักษาความปลอดภัยบ้าน/มือถือ &amp; ประกันภัยไซเบอร์</span>
                    </h4>
                    <p className="text-xs text-[#6E5C46]">
                      อัปเกรดป้องกันมิจฉาชีพ โจรย่องเบา และรับเงินชดเชยคืนอัตโนมัติเมื่อเกิดเหตุ!
                    </p>
                  </div>
                  {(cityState.fraudInsuranceUntilDay || 0) >= cityState.day && (
                    <span className="px-2.5 py-1 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-black tabular-nums">
                      ประกันภัยไซเบอร์คุ้มครองถึงวันที่ {cityState.fraudInsuranceUntilDay}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CITY_SECURITY_UPGRADES.map((u) => {
                    const owned = (cityState.securityUpgrades || []).includes(u.id);
                    const insActive =
                      u.id === 'cyber_fraud_insurance' && (cityState.fraudInsuranceUntilDay || 0) >= cityState.day + 5;
                    const disabled =
                      inJail ||
                      coins < u.priceCoins ||
                      (u.id !== 'cyber_fraud_insurance' && owned) ||
                      insActive;
                    return (
                      <div key={u.id} className="game-card rounded-xl p-3 space-y-1.5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-black text-[#2C2218]">{u.nameTh}</p>
                            <span className="text-xs font-mono font-black text-amber-700 shrink-0 tabular-nums">
                              {u.priceCoins}🪙
                            </span>
                          </div>
                          <p className="text-[11px] text-emerald-800 font-bold mt-0.5">{u.perkTh}</p>
                          <p className="text-[10.5px] text-[#6E5C46] mt-0.5">{u.descTh}</p>
                        </div>
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleRunUnderground(buySecurityUpgrade(cityState, u.id, coins), 'gift')}
                          className={`h-8 rounded-lg text-xs font-black cursor-pointer disabled:opacity-50 ${
                            owned && u.id !== 'cyber_fraud_insurance' ? 'game-btn-emerald' : 'game-btn-amber'
                          }`}
                        >
                          {u.id !== 'cyber_fraud_insurance' && owned
                            ? 'ติดตั้งแล้ว ✓'
                            : insActive
                              ? 'คุ้มครองอยู่ ✓'
                              : `ติดตั้ง / สมัคร (${u.priceCoins}🪙)`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Protection Stats & Interactive Trigger Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="game-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <PhoneCall className="w-4 h-4 text-rose-600" />
                      <span>เรดาร์มิจฉาชีพ (Scammers)</span>
                    </h4>
                    <span className="text-xs font-mono font-black text-emerald-700 tabular-nums">
                      รู้ทันแล้ว {cityState.scamsAvoidedCount || 0} ครั้ง
                    </span>
                  </div>
                  <p className="text-xs text-[#5B4935]">
                    เงินฝากในธนาคาร ({cityState.bankSavings.toLocaleString()}🪙) ปลอดภัยกว่าเงินสดที่พกติดตัว · ห้ามโอนหรือบอก OTP ให้สายแปลก!
                  </p>
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={inJail}
                      onClick={() => {
                        onTriggerScam();
                        onClose();
                      }}
                      className="game-btn-rose w-full h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                    >
                      จำลองสาย/ข้อความมิจฉาชีพ {SCAM_SCHEMES.length} แบบทันที
                    </button>
                    {onTriggerMultiStepScam && (
                      <button
                        type="button"
                        disabled={inJail}
                        onClick={() => {
                          onTriggerMultiStepScam();
                          onClose();
                        }}
                        className="game-btn-violet w-full h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>จำลองแชทหลอกลวงหลายขั้น ({MULTI_STEP_SCAMS.length} ซีรีส์)</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="game-card rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#2C2218] flex items-center gap-1.5">
                      <UserX className="w-4 h-4 text-amber-600" />
                      <span>โจรและผู้ร้ายในเมือง</span>
                    </h4>
                    <span className="text-xs font-mono font-black text-sky-700 tabular-nums">
                      สกัดได้ {cityState.thievesFendedCount || 0} ครั้ง
                    </span>
                  </div>
                  <p className="text-xs text-[#5B4935]">
                    {hasGuardPet
                      ? 'มีสัตว์เลี้ยงเฝ้าบ้านช่วยสกัดโจร (+โอกาสจับโจรสำเร็จสูง!)'
                      : 'แนะนำเลี้ยงน้องชิบะ/นกฮูกเอไอ และติดตั้งกลอนประตู/กล้องวงจรปิด'}
                  </p>
                  <button
                    type="button"
                    disabled={inJail}
                    onClick={() => {
                      onTriggerThief();
                      onClose();
                    }}
                    className="game-btn-amber w-full h-9 rounded-xl disabled:opacity-45 text-xs font-black cursor-pointer"
                  >
                    เดินตรวจจุดเสี่ยงเจอโจร {THIEF_TYPES.length} รูปแบบทันที
                  </button>
                </div>
              </div>

              {/* Directory of Scammer Tactics */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-[#5B4935] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>ฐานข้อมูลกลโกง Scammer ทั้ง {SCAM_SCHEMES.length} รูปแบบ + หลอกต่อเนื่อง {MULTI_STEP_SCAMS.length} ขบวนการ</span>
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SCAM_SCHEMES.map((s) => (
                    <div key={s.id} className="game-slot rounded-xl p-3 space-y-1">
                      <p className="text-xs font-black text-[#2C2218]">{s.patternNameTh}</p>
                      <p className="text-[11px] text-[#5B4935]">
                        หลอกเอาเงิน ~{s.demandAmount} เหรียญ · แจ้งจับรับ +{s.reportRewardCoins} เหรียญ
                      </p>
                      <p className="text-[10.5px] text-rose-700 font-semibold">{s.redFlagTh}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Directory of Thief Types */}
              <div className="space-y-2">
                <h4 className="text-xs font-black text-[#5B4935]">
                  กลุ่มโจรหลากหลายประเภทในเมืองจำลอง ({THIEF_TYPES.length} รูปแบบ)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {THIEF_TYPES.map((t) => (
                    <div key={t.id} className="game-slot rounded-xl p-3 space-y-1">
                      <p className="text-xs font-black text-[#2C2218]">{t.nameTh}</p>
                      <p className="text-[11px] text-[#5B4935]">{t.descTh}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

