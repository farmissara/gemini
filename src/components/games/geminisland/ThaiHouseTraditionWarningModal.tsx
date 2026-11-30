import React from 'react';
import { AlertTriangle, Coins, HeartCrack, ShieldAlert, Undo2 } from 'lucide-react';
import type { ThaiHouseTraditionCase } from '../../../lib/lifeCityEngine';
import { SystemPopupShell } from './SystemPopupShell';

export interface ThaiHouseTraditionWarningModalProps {
  traditionCase: ThaiHouseTraditionCase;
  targetNameTh: string;
  targetHomeNameTh?: string;
  feeCoins: number;
  currentCoins: number;
  currentBankSavings: number;
  currentLadylikeScore: number;
  penaltyPoints?: number;
  onCancel: () => void;
  onConfirmEnter: () => void;
}

export const ThaiHouseTraditionWarningModal: React.FC<ThaiHouseTraditionWarningModalProps> = ({
  traditionCase,
  targetNameTh,
  targetHomeNameTh,
  feeCoins,
  currentCoins,
  currentBankSavings,
  currentLadylikeScore,
  penaltyPoints = 15,
  onCancel,
  onConfirmEnter,
}) => {
  const isMaleEnteringFemale = traditionCase === 'male_entering_female';
  const totalFunds = Math.max(0, currentCoins) + Math.max(0, currentBankSavings);
  const afterPenaltyScore = currentLadylikeScore - penaltyPoints;

  return (
    <SystemPopupShell
      zIndexClass="z-50"
      maxWidthClass="max-w-md"
      closeOnBackdrop={false}
      borderGlowClass={isMaleEnteringFemale ? 'border-amber-300/60' : 'border-rose-300/60'}
      accentTopGradient={
        isMaleEnteringFemale
          ? 'from-amber-300/90 via-rose-400/90 to-amber-300/90'
          : 'from-rose-400/90 via-pink-300/90 to-amber-300/85'
      }
      eyebrow="คำเตือนธรรมเนียมไทย · ระบบแจ้งเตือนก่อนเข้าบ้าน"
      title={
        isMaleEnteringFemale
          ? 'ผู้ชายกำลังจะเข้าบ้านผู้หญิง!'
          : 'ผู้หญิงกำลังจะเข้าบ้านผู้ชาย!'
      }
      subtitle={`บ้านของ ${targetNameTh}${targetHomeNameTh ? ` (${targetHomeNameTh})` : ''}`}
      icon={
        isMaleEnteringFemale ? (
          <AlertTriangle className="w-4 h-4 text-amber-300" />
        ) : (
          <HeartCrack className="w-4 h-4 text-rose-300" />
        )
      }
      onClose={onCancel}
      ariaLabel="คำเตือนธรรมเนียมไทยก่อนเข้าบ้าน"
    >
      <div className="space-y-3">
        <div
          className={`rounded-2xl p-3.5 border text-xs leading-relaxed ${
            isMaleEnteringFemale
              ? 'bg-amber-500/12 border-amber-300/40 text-amber-50'
              : 'bg-rose-500/12 border-rose-300/40 text-rose-50'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className={`w-4 h-4 shrink-0 mt-0.5 ${
                isMaleEnteringFemale ? 'text-amber-300' : 'text-rose-300'
              }`}
            />
            <div className="space-y-1.5">
              {isMaleEnteringFemale ? (
                <>
                  <p className="font-black text-amber-200 text-[13px]">
                    ระวังถูกจับหมั้นหมายตามธรรมเนียมไทย!
                  </p>
                  <p className="text-white/90">
                    ตามธรรมเนียมไทย การที่ผู้ชายเข้าไปในบ้านของฝ่ายหญิงโดยพลการ
                    อาจทำให้ฝ่ายหญิงเสียเกียรติและเสื่อมเสียชื่อเสียงได้
                  </p>
                  <p className="font-bold text-amber-200">
                    หากยืนยันเข้าบ้าน จะถูกจับหมั้นหมายและหักเงินค่าสินสอด{' '}
                    <span className="font-mono underline">
                      {feeCoins.toLocaleString()} เหรียญ
                    </span>{' '}
                    ทันที
                  </p>
                </>
              ) : (
                <>
                  <p className="font-black text-rose-200 text-[13px]">
                    ระวังเสียคะแนนความเป็นกุลสตรี!
                  </p>
                  <p className="text-white/90">
                    ตามธรรมเนียมไทย การที่ฝ่ายหญิงเข้าไปในบ้านของฝ่ายชายตามลำพัง
                    ถือเป็นการไม่สำรวมกิริยามารยาทและอาจถูกครหาได้
                  </p>
                  <p className="font-bold text-rose-200">
                    หากยืนยันเข้าบ้าน จะถูกหัก{' '}
                    <span className="font-mono underline">
                      คะแนนความเป็นกุลสตรี -{penaltyPoints} คะแนน
                    </span>{' '}
                    (ติดลบได้)
                  </p>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Consequence Preview Grid */}
        {isMaleEnteringFemale ? (
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
              <p className="text-[11px] text-slate-300 font-bold">ค่าหมั้นหมาย / สินสอด</p>
              <p className="text-sm font-black text-amber-300 flex items-center gap-1 mt-0.5">
                <Coins className="w-3.5 h-3.5 shrink-0" />
                <span>-{feeCoins.toLocaleString()} เหรียญ</span>
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
              <p className="text-[11px] text-slate-300 font-bold">เงินสด + ธนาคารที่มี</p>
              <p
                className={`text-sm font-black mt-0.5 ${
                  totalFunds >= feeCoins ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {totalFunds.toLocaleString()} เหรียญ
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 text-xs tabular-nums">
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
              <p className="text-[11px] text-slate-300 font-bold">คะแนนกุลสตรีปัจจุบัน</p>
              <p
                className={`text-sm font-black mt-0.5 ${
                  currentLadylikeScore < 0 ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {currentLadylikeScore} คะแนน
              </p>
            </div>
            <div className="rounded-xl bg-white/10 border border-white/15 p-2.5">
              <p className="text-[11px] text-slate-300 font-bold">หลังเข้าบ้าน (ติดลบ)</p>
              <p className="text-sm font-black text-rose-300 mt-0.5">
                {afterPenaltyScore} คะแนน (-{penaltyPoints})
              </p>
            </div>
          </div>
        )}

        {isMaleEnteringFemale && totalFunds < feeCoins && (
          <p className="text-[11px] text-rose-200 bg-rose-500/15 border border-rose-300/35 rounded-xl px-3 py-2 font-semibold">
            หมายเหตุ: เงินสดและเงินฝากธนาคารรวมกันไม่พอจ่ายเต็มจำนวน ระบบจะหักเงินที่มีทั้งหมดและลดเครดิตสกอร์ -15 แต้ม
          </p>
        )}

        {/* Action Choices */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 px-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition"
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            <span>ถอยกลับ · ไม่เข้าบ้าน</span>
          </button>
          <button
            type="button"
            onClick={onConfirmEnter}
            className={`h-10 px-3 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition ${
              isMaleEnteringFemale
                ? 'bg-amber-400/90 hover:bg-amber-300 text-slate-950'
                : 'bg-rose-400/90 hover:bg-rose-300 text-slate-950'
            }`}
          >
            <span>
              {isMaleEnteringFemale
                ? `ยืนยันเข้าบ้าน (จ่ายหมั้น ${feeCoins.toLocaleString()}🪙)`
                : `ยืนยันเข้าบ้าน (-${penaltyPoints} กุลสตรี)`}
            </span>
          </button>
        </div>
      </div>
    </SystemPopupShell>
  );
};
