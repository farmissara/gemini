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
  Sparkles,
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
import { farmAudio } from '../../lib/farmAudioEngine';

interface CityCrimeEncounterModalProps {
  cityState: LifeCityState;
  coins: number;
  onResolve: (res: CityActionResult, sfx?: 'coin' | 'tap' | 'gift' | 'weed') => void;
}

interface SystemEncounterFrameProps {
  badgeText: string;
  titleText: string;
  rightChip?: string;
  accentTopGradient: string;
  borderGlowClass: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}

const SystemEncounterFrame: React.FC<SystemEncounterFrameProps> = ({
  badgeText,
  titleText,
  rightChip,
  accentTopGradient,
  borderGlowClass,
  icon,
  children,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="crime-system-title"
    className="fixed inset-0 z-50 bg-slate-950/30 backdrop-blur-[2px] flex items-center justify-center p-2.5 sm:p-4"
  >
    <div
      className={`relative max-w-md w-full max-h-[92%] flex flex-col rounded-3xl bg-slate-950/52 backdrop-blur-md border ${borderGlowClass} shadow-[0_14px_44px_rgba(8,145,178,0.24)] text-white overflow-hidden`}
    >
      {/* Holographic Corner Brackets */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t-2 border-l-2 border-cyan-300/80 rounded-tl-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t-2 border-r-2 border-cyan-300/80 rounded-tr-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b-2 border-l-2 border-amber-300/75 rounded-bl-md"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b-2 border-r-2 border-amber-300/75 rounded-br-md"
      />

      {/* Hairline Top Glow */}
      <div aria-hidden="true" className={`h-0.5 w-full shrink-0 bg-gradient-to-r ${accentTopGradient}`} />

      {/* Compact System Header */}
      <header className="shrink-0 px-4 pt-3 pb-2.5 border-b border-white/15 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[10.5px] font-bold text-cyan-200">
              <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
              <span className="truncate">{badgeText}</span>
            </div>
            <h3
              id="crime-system-title"
              className="text-sm sm:text-base font-black text-white leading-snug truncate [text-shadow:0_1px_2px_rgba(0,0,0,0.65)]"
            >
              {titleText}
            </h3>
          </div>
        </div>
        {rightChip && (
          <span className="px-2 py-0.5 rounded-xl bg-emerald-400/20 border border-emerald-300/45 text-[10px] font-black text-emerald-200 shrink-0 whitespace-nowrap">
            {rightChip}
          </span>
        )}
      </header>

      {/* Scrollable Body (never overflows short landscape screens) */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5">{children}</div>
    </div>
  </div>
);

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

  const encounterKey = activeMulti
    ? `m:${activeMulti.sagaId}:${activeMulti.step}`
    : activeScam
      ? `s:${activeScam.schemeId}:${activeScam.day}`
      : activeThief
        ? `t:${activeThief.thiefId}:${activeThief.day}`
        : '';

  useEffect(() => {
    setShowRedFlag(hasScamShield);
    if (encounterKey) {
      farmAudio.playSfx('systemDing');
    }
  }, [encounterKey, hasScamShield]);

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
      <SystemEncounterFrame
        badgeText={`หน้าต่างระบบ · ${saga.channelTh} · ขั้นที่ ${stepNum}/3`}
        titleText={saga.personaTh}
        rightChip={`${stepNum}/3`}
        accentTopGradient="from-rose-400/85 via-amber-300/90 to-cyan-300/85"
        borderGlowClass="border-rose-300/45"
        icon={<Layers className="w-4 h-4 text-rose-300" />}
      >
        {/* Step Progress Track */}
        <div className="grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1.5 rounded-full ${
                s < stepNum ? 'bg-amber-300' : s === stepNum ? 'bg-rose-400 animate-pulse' : 'bg-white/15'
              }`}
            />
          ))}
        </div>

        {activeMulti.baitReturnedTotal > 0 && (
          <div className="rounded-xl bg-emerald-400/15 border border-emerald-300/40 px-3 py-1.5 text-[11px] font-bold text-emerald-100 tabular-nums">
            เคยลง {activeMulti.investedTotal.toLocaleString()}🪙 · อีกฝ่ายโอนคืนแล้ว{' '}
            {activeMulti.baitReturnedTotal.toLocaleString()}🪙 (ระวังกับดักถอนไม่ได้!)
          </div>
        )}

        <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1.5">
          <p className="text-xs sm:text-sm font-black text-amber-200">{stepDef.headlineTh}</p>
          <p className="text-xs text-white/90 leading-relaxed">&ldquo;{stepDef.messageTh}&rdquo;</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono font-bold text-slate-200 tabular-nums">
            <span>
              ขอรอบนี้: <strong className="text-rose-300">{demandCoins.toLocaleString()}🪙</strong>
            </span>
            <span>เงินสด: {coins.toLocaleString()}🪙</span>
          </div>
        </div>

        {(hasScamShield || hasInsurance) && (
          <div className="flex flex-wrap gap-1.5 text-[10.5px] font-black">
            {hasScamShield && (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-400/20 border border-emerald-300/35 text-emerald-200">
                ScamShield AI เปิดสแกนอัตโนมัติ
              </span>
            )}
            {hasInsurance && (
              <span className="px-2 py-0.5 rounded-lg bg-sky-400/20 border border-sky-300/35 text-sky-200">
                ประกันไซเบอร์คืน 75%
              </span>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setShowRedFlag((v) => !v)}
            className="w-full h-8 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-[11px] font-black text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>{showRedFlag ? 'ซ่อนคำเตือนพิรุธ' : 'สแกนจับพิรุธดีลนี้ (ฟรี)'}</span>
          </button>
          {showRedFlag && (
            <div className="rounded-xl bg-emerald-400/18 border border-emerald-300/45 p-2.5 flex items-start gap-2 text-[11px] text-emerald-100">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-black">สัญญาณอันตราย: {saga.titleTh}</p>
                <p className="mt-0.5 text-emerald-50/90">{stepDef.redFlagTh}</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onResolve(advanceMultiStepScam(cityState, 'withdraw_and_report', coins), 'gift')}
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-emerald-400/22 border-emerald-300/45 hover:border-emerald-300/80 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-emerald-400/25 group-hover:bg-emerald-300 group-hover:text-slate-950 border border-emerald-300/50 text-emerald-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <Siren className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>เก็บหลักฐาน & แจ้งตำรวจรวบยกแก๊ง!</span>
              </p>
              <p className="text-[11px] font-mono text-amber-200/95 tabular-nums mt-0.5">
                ผลลัพธ์: +{estBounty}🪙 · Credit +15 · แต้มบุญ +12
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onResolve(advanceMultiStepScam(cityState, 'block_end', coins), 'tap')}
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-cyan-400/20 border-white/20 hover:border-cyan-300/65 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-cyan-400/20 group-hover:bg-cyan-300 group-hover:text-slate-950 border border-cyan-300/45 text-cyan-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              B
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>ถอนตัวและบล็อกการติดต่อทันที</span>
              </p>
              <p className="text-[11px] text-slate-200/85 mt-0.5">จบวงจรก่อนเสียหนัก · Credit +6</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              const res = advanceMultiStepScam(cityState, 'trust_proceed', coins);
              onResolve(res, res.coinDelta >= 0 ? 'coin' : 'weed');
            }}
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-amber-400/18 border-amber-300/35 hover:border-amber-300/75 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-amber-400/20 group-hover:bg-amber-300 group-hover:text-slate-950 border border-amber-300/45 text-amber-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              C
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>
                  {stepNum === 1
                    ? `ลองเชื่อใจโอนลงทุนขั้นแรก (${demandCoins}🪙)`
                    : stepNum === 2
                      ? `เชื่อใจโอนอัปเกรดพอร์ตใหญ่ต่อ (${demandCoins}🪙)`
                      : `โอนเงินปลดล็อกก้อนสุดท้าย (${demandCoins}🪙)`}
                </span>
              </p>
              <p className="text-[11px] text-slate-200/85 mt-0.5">
                {stepNum === 1
                  ? 'อีกฝ่ายสัญญาว่าจะคืนกำไรให้ดูในรอบแรก...'
                  : stepNum === 2
                    ? 'กำลังเดินเข้าสู่จุดที่มักถูกเชิดเงินหนี'
                    : 'คำเตือน: มีโอกาสโดนเชิดเงินปิดหนีทันที!'}
              </p>
            </div>
          </button>
        </div>
      </SystemEncounterFrame>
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
      <SystemEncounterFrame
        badgeText={`หน้าต่างระบบ · ${scheme.channelTh} · วันที่ ${activeScam.day}`}
        titleText={scheme.senderTitleTh}
        rightChip={activeScam.triggeredFromTh || 'ข้อความด่วน'}
        accentTopGradient="from-rose-400/85 via-amber-300/90 to-cyan-300/85"
        borderGlowClass="border-rose-300/45"
        icon={<PhoneCall className="w-4 h-4 text-rose-300 animate-pulse" />}
      >
        <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1.5">
          <p className="text-xs sm:text-sm font-black text-amber-200">{scheme.headlineTh}</p>
          <p className="text-xs text-white/90 leading-relaxed">&ldquo;{scheme.messageTh}&rdquo;</p>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-mono font-bold text-slate-200 tabular-nums">
            <span>
              ยอดที่ขอ: <strong className="text-rose-300">{scheme.demandAmount}🪙</strong>
            </span>
            <span>เงินสด: {coins.toLocaleString()}🪙</span>
          </div>
        </div>

        {(hasScamShield || hasInsurance) && (
          <div className="flex flex-wrap gap-1.5 text-[10.5px] font-black">
            {hasScamShield && (
              <span className="px-2 py-0.5 rounded-lg bg-emerald-400/20 border border-emerald-300/35 text-emerald-200">
                ScamShield AI: แจ้งพิรุธอัตโนมัติ + ลดเสียหาย 65%
              </span>
            )}
            {hasInsurance && (
              <span className="px-2 py-0.5 rounded-lg bg-sky-400/20 border border-sky-300/35 text-sky-200">
                ประกันไซเบอร์: ชดเชยคืน 75%
              </span>
            )}
          </div>
        )}

        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setShowRedFlag((v) => !v)}
            className="w-full h-8 px-3 rounded-xl bg-white/10 hover:bg-white/18 border border-white/20 text-[11px] font-black text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            <span>
              {showRedFlag ? 'ซ่อนผลวิเคราะห์พิรุธ' : 'สแกนหาพิรุธ / ตรวจจับสัญญาณมิจฉาชีพ (ฟรี)'}
            </span>
          </button>
          {showRedFlag && (
            <div className="rounded-xl bg-emerald-400/18 border border-emerald-300/45 p-2.5 flex items-start gap-2 text-[11px] text-emerald-100">
              <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-black">พบกลโกง: {scheme.patternNameTh}</p>
                <p className="mt-0.5 text-emerald-50/90">{scheme.redFlagTh}</p>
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
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-emerald-400/22 border-emerald-300/45 hover:border-emerald-300/80 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-emerald-400/25 group-hover:bg-emerald-300 group-hover:text-slate-950 border border-emerald-300/50 text-emerald-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              A
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <Siren className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>เก็บหลักฐาน & แจ้งตำรวจไซเบอร์จับมิจฉาชีพ</span>
              </p>
              <p className="text-[11px] font-mono text-amber-200/95 tabular-nums mt-0.5">
                ผลลัพธ์: +{policeReward}🪙 · Credit +12 · แต้มบุญ +10
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              const res = resolveScammerEncounter(cityState, 'block_ignore', coins);
              onResolve(res, 'tap');
            }}
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-cyan-400/20 border-white/20 hover:border-cyan-300/65 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-cyan-400/20 group-hover:bg-cyan-300 group-hover:text-slate-950 border border-cyan-300/45 text-cyan-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              B
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <Ban className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                <span>วางสาย / บล็อกข้อความและไม่โอนเงิน</span>
              </p>
              <p className="text-[11px] text-slate-200/85 mt-0.5">ปลอดภัย 100% · Credit +5</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              const res = resolveScammerEncounter(cityState, 'fall_victim', coins);
              onResolve(res, 'weed');
            }}
            className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-amber-400/18 border-amber-300/35 hover:border-amber-300/75 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
          >
            <span className="w-7 h-7 rounded-xl bg-amber-400/20 group-hover:bg-amber-300 group-hover:text-slate-950 border border-amber-300/45 text-amber-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
              C
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{scheme.trapButtonTh || `ยอมโอนเงิน / กดลิงก์ตามที่แจ้ง (${scheme.demandAmount}🪙)`}</span>
              </p>
              <p className="text-[11px] text-slate-200/85 mt-0.5">ลองเสี่ยงดูว่าอีกฝ่ายพูดจริงหรือหลอกลวง</p>
            </div>
          </button>
        </div>
      </SystemEncounterFrame>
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
    <SystemEncounterFrame
      badgeText={`หน้าต่างระบบ · เหตุร้ายเฉพาะหน้า · วันที่ ${activeThief!.day}`}
      titleText={thief.nameTh}
      rightChip={hasGuardPet || hasSmartLock || hasCctv ? 'ระบบป้องกันทำงาน!' : undefined}
      accentTopGradient="from-cyan-300/85 via-sky-200/90 to-amber-300/85"
      borderGlowClass="border-cyan-300/40"
      icon={<UserX className="w-4 h-4 text-amber-300" />}
    >
      <div className="rounded-2xl bg-white/10 border border-white/15 p-3 space-y-1.5">
        <p className="text-xs sm:text-sm font-black text-amber-200">{thief.titleTh}</p>
        <p className="text-[11.5px] text-cyan-100/95 font-semibold">สถานการณ์: {thief.sceneTh}</p>
        <p className="text-xs text-white/90 leading-relaxed">{thief.descTh}</p>
        <div className="grid grid-cols-2 gap-2 pt-1 text-[11px] font-mono font-bold tabular-nums">
          <div className="rounded-xl bg-rose-500/15 border border-rose-300/35 px-2.5 py-1.5 text-rose-200 truncate">
            เงินสดเสี่ยง: {cashAtRisk.toLocaleString()}🪙
          </div>
          <div className="rounded-xl bg-emerald-500/15 border border-emerald-300/35 px-2.5 py-1.5 text-emerald-200 truncate">
            ธนาคารปลอดภัย: {cityState.bankSavings.toLocaleString()}🪙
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
          className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-cyan-400/20 border-cyan-300/40 hover:border-cyan-300/75 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
        >
          <span className="w-7 h-7 rounded-xl bg-cyan-400/20 group-hover:bg-cyan-300 group-hover:text-slate-950 border border-cyan-300/45 text-cyan-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
            A
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
              <Siren className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>โทรแจ้งสายตรวจ & ล้อมจับคนร้าย (โอกาส {catchOddsPct}%)</span>
            </p>
            <p className="text-[11px] font-mono text-amber-200/95 tabular-nums mt-0.5">
              ผลลัพธ์: จับได้ +{policeReward}🪙 · แต้มบุญ +10
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            const res = resolveThiefEncounter(cityState, 'resist_chase', coins);
            onResolve(res, res.coinDelta >= 0 ? 'coin' : 'weed');
          }}
          className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-amber-400/20 border-amber-300/40 hover:border-amber-300/75 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
        >
          <span className="w-7 h-7 rounded-xl bg-amber-400/20 group-hover:bg-amber-300 group-hover:text-slate-950 border border-amber-300/45 text-amber-200 font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
            B
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>ฮึดสู้ & ไล่กวดสกัดโจรด้วยตัวเอง (-14 ⚡ · โอกาส {fightOddsPct}%)</span>
            </p>
            <p className="text-[11px] text-slate-200/85 mt-0.5">
              สำเร็จปกป้องเงิน 100% · พลาดเสียเงินและ -10 HP
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            const res = resolveThiefEncounter(cityState, 'hand_over_cash', coins);
            onResolve(res, 'tap');
          }}
          className="group w-full p-2.5 rounded-2xl border bg-white/10 hover:bg-white/18 border-white/20 hover:border-white/45 text-left flex items-start gap-2.5 cursor-pointer transition active:scale-[0.99]"
        >
          <span className="w-7 h-7 rounded-xl bg-white/15 group-hover:bg-white group-hover:text-slate-950 border border-white/30 text-white font-mono font-black text-xs flex items-center justify-center shrink-0 mt-0.5 transition">
            C
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span>ยอมส่งเงินสดให้เพื่อเอาตัวรอด (-{cashAtRisk.toLocaleString()}🪙)</span>
            </p>
            <p className="text-[11px] text-slate-200/85 mt-0.5">
              ไม่เสีย HP/พลังงาน {hasInsurance ? '(ประกันไซเบอร์คืน 75%!)' : '(เงินธนาคารปลอดภัย)'}
            </p>
          </div>
        </button>
      </div>
    </SystemEncounterFrame>
  );
};
