import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Ban,
  Eye,
  Layers,
  PhoneCall,
  ShieldCheck,
  Siren,
  Swords,
  UserX,
} from 'lucide-react';
import {
  advanceMultiStepScam,
  MULTI_STEP_SCAMS,
  resolveScammerEncounter,
  resolveThiefEncounter,
  SCAM_SCHEMES,
  THIEF_TYPES,
  type CityActionResult,
  type LifeCityState,
} from '../../lib/lifeCityEngine';

interface CityCrimeEncounterModalProps {
  cityState: LifeCityState;
  coins: number;
  onResolve: (res: CityActionResult, sfx?: 'coin' | 'tap' | 'gift' | 'weed') => void;
}

export const CityCrimeEncounterModal: React.FC<CityCrimeEncounterModalProps> = ({
  cityState,
  coins,
  onResolve,
}) => {
  const [showRedFlag, setShowRedFlag] = useState(false);

  const activeMulti = cityState.activeMultiStepScam;
  const activeScam = cityState.activeScam;
  const activeThief = cityState.activeThief;
  const hasScamShield = (cityState.securityUpgrades || []).includes('scam_shield_app');
  const hasSmartLock = (cityState.securityUpgrades || []).includes('smart_door_lock');
  const hasCctv = (cityState.securityUpgrades || []).includes('cctv_network');
  const hasInsurance = (cityState.fraudInsuranceUntilDay || 0) >= cityState.day;
  const isUndercover = cityState.underworldFaction === 'undercover_agent';

  useEffect(() => {
    setShowRedFlag(hasScamShield);
  }, [
    activeMulti?.sagaId,
    activeMulti?.step,
    activeScam?.schemeId,
    activeScam?.day,
    activeThief?.thiefId,
    activeThief?.day,
    hasScamShield,
  ]);

  if (!activeMulti && !activeScam && !activeThief) return null;

  // 1. MULTI-STEP PROGRESSIVE SCAM SAGA
  if (activeMulti) {
    const saga = MULTI_STEP_SCAMS.find((s) => s.id === activeMulti.sagaId) || MULTI_STEP_SCAMS[0];
    const stepNum = activeMulti.step;
    const stepDef = saga.steps[stepNum - 1];
    const demandCoins =
      stepNum === 1
        ? saga.steps[0].baitInvestCoins
        : stepNum === 2
          ? saga.steps[1].demandCoins
          : saga.steps[2].finalDemandCoins;
    const baseBounty = stepNum === 3 ? saga.steps[2].reportBountyCoins : stepNum === 2 ? 260 : 150;
    const estBounty = Math.round(
      baseBounty *
        (cityState.careerId === 'police_officer' ? 1.5 : 1) *
        (isUndercover ? 1.35 : 1) *
        (hasScamShield ? 1.2 : 1)
    );

    return (
      <div className="fixed inset-0 z-50 bg-[#1E293B]/65 flex items-center justify-center p-3 sm:p-4">
        <div className="game-panel max-w-lg w-full rounded-3xl overflow-hidden text-[#2C2218]">
          <div
            className="px-5 py-3.5 text-white flex items-center justify-between gap-3"
            style={{ background: `linear-gradient(135deg, ${saga.accentHex}, #4c1d95)` }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-black uppercase tracking-wide text-amber-200 truncate">
                  {saga.channelTh} · ขั้นตอนที่ {stepNum}/3
                </p>
                <h3 className="text-sm sm:text-base font-black text-white truncate">
                  {saga.personaTh}
                </h3>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-black/30 text-[11px] font-mono font-black text-amber-200 shrink-0 tabular-nums">
              {stepNum}/3
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-3.5">
            {/* Step Progress Track */}
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`h-2 rounded-full ${
                    s < stepNum ? 'bg-amber-500' : s === stepNum ? 'bg-rose-600 animate-pulse' : 'bg-[#E5D7BC]'
                  }`}
                />
              ))}
            </div>

            {activeMulti.baitReturnedTotal > 0 && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-300 px-3 py-2 text-[11.5px] font-bold text-emerald-900 tabular-nums">
                ประวัติที่ผ่านมา: คุณเคยลง {activeMulti.investedTotal.toLocaleString()}🪙 และอีกฝ่ายโอนคืนให้แล้ว{' '}
                {activeMulti.baitReturnedTotal.toLocaleString()}🪙 (ระวังกับดักถอนไม่ได้ในขั้นถัดไป!)
              </div>
            )}

            <div className="rounded-2xl bg-[#FFF7ED] border-2 border-amber-300 p-4 space-y-2">
              <p className="text-xs sm:text-sm font-black text-rose-800">{stepDef.headlineTh}</p>
              <p className="text-xs sm:text-sm text-[#3E2F1E] leading-relaxed">&ldquo;{stepDef.messageTh}&rdquo;</p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-bold text-[#6E5C46] tabular-nums">
                <span>
                  ยอดที่ขอรอบนี้: <strong className="text-rose-700">{demandCoins.toLocaleString()} เหรียญ</strong>
                </span>
                <span>เงินสดของคุณ: {coins.toLocaleString()} เหรียญ</span>
              </div>
            </div>

            {(hasScamShield || hasInsurance) && (
              <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                {hasScamShield && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">
                    ScamShield AI เปิดสแกนอัตโนมัติ
                  </span>
                )}
                {hasInsurance && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800">
                    ประกันไซเบอร์คุ้มครองคืน 75%
                  </span>
                )}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowRedFlag((v) => !v)}
                className="game-btn-cream w-full h-9 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer text-amber-800"
              >
                <Eye className="w-4 h-4 text-amber-600" />
                <span>{showRedFlag ? 'ซ่อนคำเตือนพิรุธ' : 'สแกนจับพิรุธดีลนี้ (ฟรี)'}</span>
              </button>
              {showRedFlag && (
                <div className="rounded-xl bg-emerald-50 border-2 border-emerald-400 p-3 flex items-start gap-2 text-xs text-emerald-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black">สัญญาณอันตราย: {saga.titleTh}</p>
                    <p className="mt-0.5 text-[11.5px]">{stepDef.redFlagTh}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onResolve(advanceMultiStepScam(cityState, 'withdraw_and_report', coins), 'gift')}
                className="game-btn-emerald w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer"
              >
                <Siren className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-black">
                    เก็บแชทเป็นหลักฐาน & แจ้งตำรวจรวบยกแก๊ง!
                  </p>
                  <p className="text-[11px] opacity-90">
                    รับรางวัลนำจับ +{estBounty}🪙 · Credit +15 · แต้มบุญ +12
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onResolve(advanceMultiStepScam(cityState, 'block_end', coins), 'tap')}
                className="game-btn-sky w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer"
              >
                <Ban className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-black">ถอนตัวและบล็อกการติดต่อทันที</p>
                  <p className="text-[11px] opacity-90">จบวงจรก่อนเสียหนัก · Credit +6</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = advanceMultiStepScam(cityState, 'trust_proceed', coins);
                  onResolve(res, res.coinDelta >= 0 ? 'coin' : 'weed');
                }}
                className="game-card hover:bg-rose-50 w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer border-2 border-amber-300"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-black text-[#2C2218]">
                    {stepNum === 1
                      ? `ลองเชื่อใจโอนลงทุนขั้นแรก (${demandCoins}🪙)`
                      : stepNum === 2
                        ? `เชื่อใจโอนอัปเกรดพอร์ตใหญ่ต่อ (${demandCoins}🪙)`
                        : `โอนเงินปลดล็อกก้อนสุดท้าย (${demandCoins}🪙)`}
                  </p>
                  <p className="text-[11px] text-[#6E5C46]">
                    {stepNum === 1
                      ? 'อีกฝ่ายสัญญาว่าจะคืนกำไรให้ดูในรอบแรก...'
                      : stepNum === 2
                        ? 'กำลังเดินเข้าสู่จุดที่มักถูกเชิดเงินหนี'
                        : 'คำเตือน: มีโอกาสโดนเชิดเงินปิดหนีทันที!'}
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. STANDARD SCAM ENCOUNTER
  if (activeScam) {
    const scheme = SCAM_SCHEMES.find((s) => s.id === activeScam.schemeId) || SCAM_SCHEMES[0];
    const policeReward = Math.round(
      scheme.reportRewardCoins *
        (cityState.careerId === 'police_officer' ? 2 : 1) *
        (hasScamShield ? 1.25 : 1) *
        (isUndercover ? 1.35 : 1)
    );

    return (
      <div className="fixed inset-0 z-50 bg-[#1E293B]/60 flex items-center justify-center p-3 sm:p-4">
        <div className="game-panel max-w-lg w-full rounded-3xl overflow-hidden text-[#2C2218]">
          {/* Urgent Incoming Call / Message Header */}
          <div className="bg-gradient-to-r from-rose-600 via-red-600 to-amber-600 px-5 py-3.5 text-white flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 animate-pulse">
                <PhoneCall className="w-5 h-5 text-white" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-mono font-black uppercase tracking-wide text-amber-100 truncate">
                  {scheme.channelTh} · {activeScam.triggeredFromTh || 'ข้อความด่วน'}
                </p>
                <h3 className="text-sm sm:text-base font-black text-white truncate">
                  {scheme.senderTitleTh}
                </h3>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-black/25 text-[11px] font-mono font-black text-amber-200 shrink-0 tabular-nums">
              วันที่ {activeScam.day}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <div className="rounded-2xl bg-[#FFF7ED] border-2 border-amber-300 p-4 space-y-2">
              <p className="text-xs sm:text-sm font-black text-rose-800">{scheme.headlineTh}</p>
              <p className="text-xs sm:text-sm text-[#3E2F1E] leading-relaxed">
                &ldquo;{scheme.messageTh}&rdquo;
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-bold text-[#6E5C46] tabular-nums">
                <span>
                  ยอดที่อีกฝ่ายขอ: <strong className="text-rose-700">{scheme.demandAmount} เหรียญ</strong>
                </span>
                <span>เงินสดของคุณ: {coins.toLocaleString()} เหรียญ</span>
              </div>
            </div>

            {(hasScamShield || hasInsurance) && (
              <div className="flex flex-wrap gap-1.5 text-[11px] font-black">
                {hasScamShield && (
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800">
                    ScamShield AI: แจ้งพิรุธอัตโนมัติ + ลดเสียหาย 65%
                  </span>
                )}
                {hasInsurance && (
                  <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-800">
                    ประกันไซเบอร์: ชดเชยคืน 75%
                  </span>
                )}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowRedFlag((v) => !v)}
                className="game-btn-cream w-full h-9 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer text-amber-800"
              >
                <Eye className="w-4 h-4 text-amber-600" />
                <span>
                  {showRedFlag
                    ? 'ซ่อนผลวิเคราะห์พิรุธ'
                    : 'สแกนหาพิรุธ / ตรวจจับสัญญาณมิจฉาชีพ (ฟรี)'}
                </span>
              </button>
              {showRedFlag && (
                <div className="rounded-xl bg-emerald-50 border-2 border-emerald-400 p-3 flex items-start gap-2 text-xs text-emerald-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-black">พบกลโกง: {scheme.patternNameTh}</p>
                    <p className="mt-0.5 text-[11.5px]">{scheme.redFlagTh}</p>
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  const res = resolveScammerEncounter(cityState, 'report_police', coins);
                  onResolve(res, 'gift');
                }}
                className="game-btn-emerald w-full py-2.5 px-4 rounded-2xl text-left flex items-center justify-between gap-2 cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Siren className="w-4 h-4 shrink-0" />
                  <div>
                    <p className="text-xs sm:text-sm font-black">
                      เก็บหลักฐาน & แจ้งตำรวจไซเบอร์จับมิจฉาชีพ
                    </p>
                    <p className="text-[11px] opacity-90">
                      รับรางวัลนำจับ +{policeReward} เหรียญ · Credit +12 · แต้มบุญ +10
                    </p>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = resolveScammerEncounter(cityState, 'block_ignore', coins);
                  onResolve(res, 'tap');
                }}
                className="game-btn-sky w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2 cursor-pointer"
              >
                <Ban className="w-4 h-4 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-black">วางสาย / บล็อกข้อความและไม่โอนเงิน</p>
                  <p className="text-[11px] opacity-90">ปลอดภัย 100% · Credit +5</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const res = resolveScammerEncounter(cityState, 'fall_victim', coins);
                  onResolve(res, 'weed');
                }}
                className="game-card hover:bg-rose-50 w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2 cursor-pointer border-2 border-amber-300"
              >
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-black text-[#2C2218]">
                    {scheme.trapButtonTh || `ยอมโอนเงิน / กดลิงก์ตามที่แจ้ง (${scheme.demandAmount}🪙)`}
                  </p>
                  <p className="text-[11px] text-[#6E5C46]">
                    ลองเสี่ยงดูว่าอีกฝ่ายพูดจริงหรือหลอกลวง
                  </p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. ACTIVE THIEF ENCOUNTER
  const thief = THIEF_TYPES.find((t) => t.id === activeThief!.thiefId) || THIEF_TYPES[0];
  const hasGuardPet = cityState.petId === 'shiba_pup' || cityState.petId === 'robo_owl';
  let catchOdds = cityState.careerId === 'police_officer' ? 1 : hasGuardPet ? 0.9 : 0.72;
  if (hasSmartLock) catchOdds = Math.min(0.98, catchOdds + 0.12);
  if (hasCctv || isUndercover) catchOdds = Math.max(catchOdds, 0.92);
  const catchOddsPct = Math.round(catchOdds * 100);
  const fightOddsPct = Math.round(
    Math.min(0.95, (hasGuardPet ? 0.88 : cityState.health >= 65 ? 0.7 : 0.45) + (hasSmartLock ? 0.15 : 0)) * 100
  );
  const policeReward = Math.round(
    thief.rewardCoins * (cityState.careerId === 'police_officer' ? 1.4 : 1) * (isUndercover ? 1.35 : 1)
  );
  const protectedTarget = hasSmartLock
    ? Math.max(20, Math.round(activeThief!.targetAmount * 0.45))
    : activeThief!.targetAmount;
  const cashAtRisk = Math.min(coins, protectedTarget);

  return (
    <div className="fixed inset-0 z-50 bg-[#1E293B]/60 flex items-center justify-center p-3 sm:p-4">
      <div className="game-panel max-w-lg w-full rounded-3xl overflow-hidden text-[#2C2218]">
        <div
          className="px-5 py-3.5 text-white flex items-center justify-between gap-3"
          style={{ background: `linear-gradient(135deg, ${thief.accentHex}, #1e293b)` }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-mono font-black uppercase text-amber-200 truncate">
                เหตุร้ายเฉพาะหน้า · วันที่ {activeThief!.day}
              </p>
              <h3 className="text-sm sm:text-base font-black text-white truncate">
                {thief.nameTh}
              </h3>
            </div>
          </div>
          {(hasGuardPet || hasSmartLock || hasCctv) && (
            <span className="px-2.5 py-1 rounded-xl bg-emerald-500/90 text-[11px] font-black text-white shrink-0">
              ระบบป้องกันทำงาน!
            </span>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-4">
          <div className="rounded-2xl bg-[#FFF8EB] border-2 border-[#E2D4B7] p-4 space-y-2">
            <p className="text-xs font-black text-rose-700">{thief.titleTh}</p>
            <p className="text-xs text-[#5B4935] font-semibold">สถานการณ์: {thief.sceneTh}</p>
            <p className="text-xs text-[#2C2218] leading-relaxed">{thief.descTh}</p>
            <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-bold tabular-nums">
              <div className="game-slot rounded-xl px-2.5 py-1.5 text-rose-700">
                เงินสดเสี่ยงถูกฉก: {cashAtRisk.toLocaleString()}🪙
              </div>
              <div className="game-slot rounded-xl px-2.5 py-1.5 text-emerald-700">
                เงินฝากธนาคาร (ปลอดภัย): {cityState.bankSavings.toLocaleString()}🪙
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                const res = resolveThiefEncounter(cityState, 'call_police_catch', coins);
                onResolve(res, res.coinDelta >= 0 ? 'gift' : 'weed');
              }}
              className="game-btn-sky w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer"
            >
              <Siren className="w-4 h-4 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-black">
                  โทรแจ้งสายตรวจ & ล้อมจับคนร้าย (โอกาส {catchOddsPct}%)
                </p>
                <p className="text-[11px] opacity-90">
                  จับได้สำเร็จรับรางวัลนำจับ +{policeReward} เหรียญ · แต้มบุญ +10
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                const res = resolveThiefEncounter(cityState, 'resist_chase', coins);
                onResolve(res, res.coinDelta >= 0 ? 'coin' : 'weed');
              }}
              className="game-btn-amber w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-black">
                  ฮึดสู้ & ไล่กวดสกัดโจรด้วยตัวเอง (-14 ⚡ · โอกาส {fightOddsPct}%)
                </p>
                <p className="text-[11px] opacity-90">
                  สำเร็จปกป้องเงินได้ 100% · หากพลาดอาจเสียเงินและเจ็บตัว -10 HP
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                const res = resolveThiefEncounter(cityState, 'hand_over_cash', coins);
                onResolve(res, 'tap');
              }}
              className="game-btn-cream w-full py-2.5 px-4 rounded-2xl text-left flex items-center gap-2.5 cursor-pointer"
            >
              <Banknote className="w-4 h-4 text-amber-700 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-black text-[#2C2218]">
                  ยอมส่งเงินสดให้เพื่อเอาตัวรอด (-{cashAtRisk.toLocaleString()}🪙)
                </p>
                <p className="text-[11px] text-[#6E5C46]">
                  ไม่เสียพลังชีวิตและไม่เสียพลังงาน {hasInsurance ? '(ประกันไซเบอร์คืน 75%!)' : '(เงินในธนาคารปลอดภัย)'}
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
