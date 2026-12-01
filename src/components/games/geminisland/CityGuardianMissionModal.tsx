import React, { useState } from 'react';
import {
  CheckCircle2,
  Radio,
  ShieldAlert,
  Sparkles,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { CITY_GUARDIAN_MISSION_REWARD } from '../../../lib/lifeCityEngine';

export type CityGuardianRole = 'city_guard' | 'police' | 'rescue_volunteer';

interface CityGuardianMissionModalProps {
  stage: 'dispatch' | 'encounter';
  role: CityGuardianRole | null;
  cityDay: number;
  onChooseRole: (role: CityGuardianRole) => void;
  onComplete: () => void;
  onClose: () => void;
}

const CITY_GUARDIAN_ROLES: Array<{
  id: CityGuardianRole;
  titleTh: string;
  descriptionTh: string;
  taskTh: string;
}> = [
  {
    id: 'city_guard',
    titleTh: 'ทหารพิทักษ์เมือง',
    descriptionTh: 'คุ้มกันพื้นที่และช่วยจัดแนวป้องกัน',
    taskTh: 'คุ้มครองชุมชน',
  },
  {
    id: 'police',
    titleTh: 'ตำรวจเมือง',
    descriptionTh: 'ประสานทีมและควบคุมสถานการณ์',
    taskTh: 'ดูแลความปลอดภัย',
  },
  {
    id: 'rescue_volunteer',
    titleTh: 'อาสาป้องกันภัย',
    descriptionTh: 'พาชาวเมืองไปจุดปลอดภัยและช่วยเหลือทีม',
    taskTh: 'ช่วยเหลือชาวเมือง',
  },
];

type MissionPhase = 'evacuate' | 'battle' | 'restore' | 'complete';

export const CityGuardianMissionModal: React.FC<CityGuardianMissionModalProps> = ({
  stage,
  role,
  cityDay,
  onChooseRole,
  onComplete,
  onClose,
}) => {
  const [phase, setPhase] = useState<MissionPhase>('evacuate');
  const [enemyHealth, setEnemyHealth] = useState(4);
  const [feedback, setFeedback] = useState('');
  const [lastAction, setLastAction] = useState('');

  const roleInfo = role ? CITY_GUARDIAN_ROLES.find((item) => item.id === role) : null;
  const enemyName = cityDay % 2 === 0 ? 'หุ่นยนต์จอมซน' : 'ผีเงาป่วนเมือง';

  if (stage === 'encounter' && !roleInfo) return null;

  const answerEvacuation = (choice: 'shelter' | 'solo' | 'hide') => {
    if (choice === 'shelter') {
      setFeedback('เยี่ยมเลย! ชาวเมืองไปอยู่ในจุดปลอดภัยแล้ว');
      setPhase('battle');
      return;
    }
    setFeedback('ลองอีกครั้งนะ คิดถึงความปลอดภัยของชาวเมืองและทำงานเป็นทีมก่อน');
  };

  const performAction = (action: 'light' | 'punch') => {
    const damage = action === 'light' ? 1 : 2;
    const remainingHealth = Math.max(0, enemyHealth - damage);
    setEnemyHealth(remainingHealth);
    setLastAction(
      action === 'light'
        ? 'ยิงแสงแฟนตาซี! เป้าหมายหยุดชั่วคราว'
        : 'หมัดพลังการ์ตูน! เกราะพลังงานอ่อนลง'
    );
    if (remainingHealth === 0) {
      setPhase('restore');
      setFeedback(`${enemyName} ถูกหยุดอย่างปลอดภัยแล้ว`);
    }
  };

  const answerRestore = (choice: 'team' | 'alone' | 'leave') => {
    if (choice === 'team') {
      setFeedback('ถูกต้อง! ทีมช่วยกันตรวจพื้นที่และรายงานศูนย์ควบคุม');
      setPhase('complete');
      return;
    }
    setFeedback('ภารกิจนี้ต้องดูแลกันเป็นทีม เลือกวิธีที่ช่วยให้ทุกคนปลอดภัย');
  };

  return (
    <div
      className="fixed inset-0 z-120 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="city-guardian-title"
    >
      <div className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-3xl border border-cyan-200/25 bg-slate-950 text-white shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดภารกิจพิทักษ์เมือง"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>

        {stage === 'dispatch' ? (
          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex items-start gap-3 pr-9">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-300">
                <Radio className="h-6 w-6 animate-pulse" />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-rose-200">
                  LifeTown · ภารกิจจำลอง
                </p>
                <h2 id="city-guardian-title" className="mt-1 text-xl font-black sm:text-2xl">
                  สัญญาณเตือนภัยในเมือง!
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  พบสิ่งมีชีวิตแฟนตาซีหรือหุ่นยนต์ก่อกวนที่ศูนย์ความปลอดภัยชุมชน
                  เลือกบทบาทแล้วไปช่วยทีม
                </p>
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {CITY_GUARDIAN_ROLES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChooseRole(item.id)}
                  className="rounded-2xl border border-white/10 bg-white/6 p-4 text-left transition hover:border-cyan-300/60 hover:bg-cyan-400/10"
                >
                  <ShieldAlert className="h-5 w-5 text-cyan-300" />
                  <span className="mt-3 block text-sm font-black">{item.titleTh}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-slate-300">
                    {item.descriptionTh}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex gap-2 rounded-2xl border border-amber-300/20 bg-amber-400/10 p-3 text-xs leading-relaxed text-amber-100">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                เป็นบทบาทสมมติในเกมเท่านั้น หากเกิดเหตุจริง ให้รีบบอกครูหรือผู้ใหญ่และทำตามคำแนะนำ
                อย่าออกไปเผชิญเหตุเอง
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-5 p-5 sm:p-7">
            <div className="flex items-start gap-3 pr-9">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-cyan-400/15 text-cyan-200">
                {phase === 'battle' ? <Zap className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />}
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-cyan-200">
                  {roleInfo?.titleTh} · {roleInfo?.taskTh}
                </p>
                <h2 id="city-guardian-title" className="mt-1 text-xl font-black sm:text-2xl">
                  {phase === 'evacuate' && 'ช่วยชาวเมืองก่อน!'}
                  {phase === 'battle' && `หยุด${enemyName}`}
                  {phase === 'restore' && 'ตรวจพื้นที่ให้ปลอดภัย'}
                  {phase === 'complete' && 'ภารกิจสำเร็จ!'}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-slate-300">
                  {phase === 'evacuate' && 'มีชาวเมืองอยู่ใกล้จุดเกิดเหตุ ควรทำอย่างไรก่อน?'}
                  {phase === 'battle' && 'ใช้ท่าต่อสู้แฟนตาซีเพื่อหยุดเป้าหมาย ไม่ทำให้บาดเจ็บจริง'}
                  {phase === 'restore' && 'หลังควบคุมสถานการณ์ได้แล้ว ทีมควรทำอะไรต่อ?'}
                  {phase === 'complete' && 'ทีมช่วยชุมชนได้ครบ ทั้งอพยพ หยุดเหตุ และตรวจพื้นที่'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2" aria-label="ความคืบหน้าภารกิจ">
              {(['evacuate', 'battle', 'restore'] as const).map((step, index) => {
                const activeIndex = phase === 'evacuate' ? 0 : phase === 'battle' ? 1 : 2;
                const done = phase === 'complete' || index < activeIndex;
                const active = phase !== 'complete' && index === activeIndex;
                return (
                  <div
                    key={step}
                    className={`h-2 flex-1 rounded-full ${
                      done || active ? 'bg-cyan-300' : 'bg-white/15'
                    }`}
                  />
                );
              })}
            </div>

            {phase === 'evacuate' && (
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => answerEvacuation('shelter')}
                  className="rounded-2xl bg-emerald-500/20 p-4 text-left text-sm font-bold text-emerald-100 ring-1 ring-emerald-300/20 hover:bg-emerald-500/30"
                >
                  พาชาวเมืองไปจุดปลอดภัยและแจ้งทีม
                </button>
                <button
                  type="button"
                  onClick={() => answerEvacuation('solo')}
                  className="rounded-2xl bg-white/6 p-4 text-left text-sm font-bold text-white hover:bg-white/10"
                >
                  วิ่งเข้าไปจัดการเหตุคนเดียว
                </button>
                <button
                  type="button"
                  onClick={() => answerEvacuation('hide')}
                  className="rounded-2xl bg-white/6 p-4 text-left text-sm font-bold text-white hover:bg-white/10"
                >
                  ปิดสัญญาณเตือนเพื่อไม่ให้ใครรู้
                </button>
              </div>
            )}

            {phase === 'battle' && (
              <div className="space-y-4 rounded-2xl border border-cyan-200/15 bg-slate-900 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-fuchsia-300" />
                    <span className="font-black">{enemyName}</span>
                  </div>
                  <span className="text-xs font-bold text-cyan-100">
                    พลังคงเหลือ {enemyHealth}/4
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-linear-to-r from-fuchsia-400 to-cyan-300 transition-all duration-300"
                    style={{ width: `${(enemyHealth / 4) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => performAction('light')}
                    className="rounded-2xl bg-cyan-500/20 p-4 font-black text-cyan-100 ring-1 ring-cyan-300/20 hover:bg-cyan-500/30 active:scale-[0.98]"
                  >
                    <Zap className="mx-auto mb-2 h-5 w-5" />
                    ยิงแสงแฟนตาซี
                    <span className="mt-1 block text-[11px] font-medium text-cyan-100/70">
                      หยุดเป้าหมายชั่วคราว
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => performAction('punch')}
                    className="rounded-2xl bg-violet-500/20 p-4 font-black text-violet-100 ring-1 ring-violet-300/20 hover:bg-violet-500/30 active:scale-[0.98]"
                  >
                    <Users className="mx-auto mb-2 h-5 w-5" />
                    หมัดพลังการ์ตูน
                    <span className="mt-1 block text-[11px] font-medium text-violet-100/70">
                      ทำให้เกราะพลังงานอ่อนลง
                    </span>
                  </button>
                </div>
                {lastAction && (
                  <p className="text-center text-sm font-bold text-amber-200" aria-live="polite">
                    {lastAction}
                  </p>
                )}
              </div>
            )}

            {phase === 'restore' && (
              <div className="grid gap-2">
                <button
                  type="button"
                  onClick={() => answerRestore('team')}
                  className="rounded-2xl bg-emerald-500/20 p-4 text-left text-sm font-bold text-emerald-100 ring-1 ring-emerald-300/20 hover:bg-emerald-500/30"
                >
                  ช่วยกันตรวจจุดปลอดภัยและรายงานศูนย์ควบคุม
                </button>
                <button
                  type="button"
                  onClick={() => answerRestore('alone')}
                  className="rounded-2xl bg-white/6 p-4 text-left text-sm font-bold text-white hover:bg-white/10"
                >
                  ออกไปหาเหตุใหม่คนเดียวทันที
                </button>
                <button
                  type="button"
                  onClick={() => answerRestore('leave')}
                  className="rounded-2xl bg-white/6 p-4 text-left text-sm font-bold text-white hover:bg-white/10"
                >
                  ทิ้งอุปกรณ์ไว้แล้วกลับบ้าน
                </button>
              </div>
            )}

            {feedback && (
              <p
                className="rounded-xl bg-white/6 px-3 py-2 text-sm font-semibold text-cyan-100"
                aria-live="polite"
              >
                {feedback}
              </p>
            )}

            {phase === 'complete' && (
              <div className="space-y-4 rounded-2xl border border-emerald-300/25 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-2 text-emerald-100">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-black">ชาวเมืองปลอดภัย และทีมทำงานร่วมกันสำเร็จ</span>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-bold text-amber-100">
                  <span className="rounded-full bg-amber-300/10 px-3 py-1">
                    +{CITY_GUARDIAN_MISSION_REWARD.coins} เหรียญ
                  </span>
                  <span className="rounded-full bg-cyan-300/10 px-3 py-1">
                    +{CITY_GUARDIAN_MISSION_REWARD.xp} XP
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onComplete}
                  className="w-full rounded-2xl bg-emerald-400 px-4 py-3 font-black text-emerald-950 hover:bg-emerald-300"
                >
                  รับรางวัลและกลับเมือง
                </button>
              </div>
            )}

            <p className="text-center text-[11px] leading-relaxed text-slate-400">
              เหตุการณ์และการต่อสู้เป็นเรื่องสมมติในเกมเท่านั้น · ไม่มีภาพบาดเจ็บหรือเลือด
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
