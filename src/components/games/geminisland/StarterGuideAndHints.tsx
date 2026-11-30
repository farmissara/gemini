import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Compass,
  HelpCircle,
  Landmark,
  Sparkles,
  Sprout,
  Store,
  Wallet,
  X,
} from 'lucide-react';
import {
  CAREER_DEF_MAP,
  LIFE_CITY_CAREERS,
  type LifeCityCareerDef,
  type LifeCityCareerId,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import { CROP_MAP, type SchoolFarmState } from '../../../lib/schoolFarmEngine';
import type { IslandLandmarkId } from './islandProceduralAssets';

export interface NextBestActionSpec {
  id: string;
  shortLabelTh: string;
  detailTh: string;
  tone: 'urgent' | 'farm' | 'income' | 'growth';
  targetLandmarkId?: IslandLandmarkId;
  switchToFarm?: boolean;
  startBuilder?: boolean;
}

export interface StarterProgressStep {
  stepNumber: 1 | 2 | 3;
  titleTh: string;
  ctaTh: string;
  done: boolean;
  targetLandmarkId?: IslandLandmarkId;
  openLifePath?: boolean;
  startBuilder?: boolean;
}

export interface StarterProgressSpec {
  completedCount: number;
  allDone: boolean;
  activeStep: StarterProgressStep;
}

export const countReadyFarmCrops = (farmState: SchoolFarmState): number => {
  if (!farmState?.tiles) return 0;
  let ready = 0;
  for (const tile of farmState.tiles) {
    if (tile.kind === 'crop' && tile.cropId) {
      const crop = CROP_MAP[tile.cropId];
      if (crop && (tile.growthProgress || 0) >= crop.watersNeeded) {
        ready += 1;
      }
    }
  }
  return ready;
};

export const countSellableFarmItems = (farmState: SchoolFarmState): number => {
  if (!farmState) return 0;
  const barnTotal = Object.values(farmState.barn || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const goodsTotal = Object.values(farmState.goods || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  return barnTotal + goodsTotal;
};

export const computeNextBestAction = (
  cityState: LifeCityState,
  farmState: SchoolFarmState
): NextBestActionSpec => {
  if (cityState.illness !== 'none' || cityState.health < 55) {
    return {
      id: 'heal_hospital',
      shortLabelTh: 'แวะโรงพยาบาล',
      detailTh: 'ตรวจสุขภาพหรือรักษาตัวก่อนทำงานต่อ',
      tone: 'urgent',
      targetLandmarkId: 'hospital',
    };
  }
  if (cityState.stress >= 72) {
    return {
      id: 'relax_temple',
      shortLabelTh: 'พักใจที่วัด',
      detailTh: 'ความเครียดเริ่มสูง แวะนั่งสมาธิฟรีคลายเครียด',
      tone: 'urgent',
      targetLandmarkId: 'temple',
    };
  }
  if (cityState.energy < 22) {
    return {
      id: 'refuel_shops',
      shortLabelTh: 'เติมพลังที่ร้านค้า',
      detailTh: 'พลังงานเหลือน้อย ซื้ออาหาร/กาแฟเพิ่มพลัง',
      tone: 'urgent',
      targetLandmarkId: 'shops',
    };
  }

  const readyCrops = countReadyFarmCrops(farmState);
  if (readyCrops > 0) {
    return {
      id: 'harvest_farm',
      shortLabelTh: `เก็บผักฟาร์ม (${readyCrops})`,
      detailTh: `มีผักสุกพร้อมเก็บ ${readyCrops} แปลงในโซนฟาร์ม`,
      tone: 'farm',
      switchToFarm: true,
    };
  }

  const sellableItems = countSellableFarmItems(farmState);
  if (sellableItems > 0) {
    return {
      id: 'sell_market',
      shortLabelTh: `ขายผลผลิต (${sellableItems})`,
      detailTh: `นำของจากฟาร์ม ${sellableItems} ชิ้นไปขายที่ตลาดเมือง`,
      tone: 'income',
      targetLandmarkId: 'market',
    };
  }

  if (cityState.dailyStats.workedToday === 0) {
    const career = CAREER_DEF_MAP[cityState.careerId];
    const targetLandmarkId: IslandLandmarkId =
      career?.specialtyDistrict && career.specialtyDistrict !== 'overview'
        ? (career.specialtyDistrict as IslandLandmarkId)
        : 'job_board';
    return {
      id: 'work_shift',
      shortLabelTh: 'เข้ากะรับเงินเดือน',
      detailTh: `ทำงานสาย "${career?.nameTh || 'อาชีพเมือง'}" รับเงินเข้ากระเป๋า`,
      tone: 'income',
      targetLandmarkId: targetLandmarkId === 'company' || targetLandmarkId === 'job_board'
        ? 'job_board'
        : targetLandmarkId,
    };
  }

  if (farmState.coins >= 450 && !cityState.company.founded) {
    return {
      id: 'found_company',
      shortLabelTh: 'ก่อตั้งบริษัท',
      detailTh: 'ทุนพร้อมแล้ว! เปิดบริษัทสร้างรายได้ประจำวัน',
      tone: 'growth',
      targetLandmarkId: 'company',
    };
  }

  if (farmState.coins >= 300) {
    return {
      id: 'bank_or_build',
      shortLabelTh: 'ฝากเงิน / สร้างเมือง',
      detailTh: 'นำเงินไปออมรับดอกเบี้ยที่ธนาคาร หรือวางอาคารใหม่',
      tone: 'growth',
      targetLandmarkId: 'bank',
    };
  }

  return {
    id: 'explore_build',
    shortLabelTh: 'วางอาคาร / ขยายเมือง',
    detailTh: 'ออกแบบเมือง 3D เพิ่มประชากรและภาษีประจำวัน',
    tone: 'growth',
    startBuilder: true,
  };
};

export const computeStarterStepsProgress = (
  cityState: LifeCityState,
  farmState: SchoolFarmState
): StarterProgressSpec => {
  const step1Done =
    cityState.dailyStats.workedToday >= 1 ||
    cityState.careerXp > 0 ||
    (cityState.appliedCareers?.length || 0) > 1;
  const step2Done =
    cityState.bankSavings > 200 ||
    (cityState.townLayout?.placedItems?.length || 0) > 2 ||
    (cityState.townLayout?.roadStrokes?.length || 0) > 0 ||
    cityState.company.founded;
  const step3Done =
    Boolean(cityState.visitedLocationsToday.hospital) ||
    Boolean(cityState.visitedLocationsToday.temple) ||
    Boolean(cityState.visitedLocationsToday.market) ||
    Boolean(cityState.visitedLocationsToday.library) ||
    cityState.dailyStats.tradedToday > 0 ||
    (farmState.totalHarvested || 0) > 0;

  const steps: StarterProgressStep[] = [
    {
      stepNumber: 1,
      titleTh: 'เลือกสายอาชีพ & เข้าทำงานกะแรก',
      ctaTh: 'ไปศูนย์งาน',
      done: step1Done,
      targetLandmarkId: 'job_board',
    },
    {
      stepNumber: 2,
      titleTh: 'ฝากเงินธนาคาร หรือวางอาคารขยายเมือง',
      ctaTh: 'ไปธนาคาร',
      done: step2Done,
      targetLandmarkId: 'bank',
    },
    {
      stepNumber: 3,
      titleTh: 'แวะตลาด / โรงพยาบาล / วัด หรือลองปลูกผัก',
      ctaTh: 'ไปตลาดเมือง',
      done: step3Done,
      targetLandmarkId: 'market',
    },
  ];

  const completedCount = steps.filter((s) => s.done).length;
  const activeStep = steps.find((s) => !s.done) || steps[2];

  return {
    completedCount,
    allDone: completedCount === 3,
    activeStep,
  };
};

export interface StarterQuestStripProps {
  progress: StarterProgressSpec;
  onAction: (step: StarterProgressStep) => void;
  onDismiss: () => void;
}

export const StarterQuestStrip: React.FC<StarterQuestStripProps> = ({
  progress,
  onAction,
  onDismiss,
}) => {
  const { activeStep, completedCount, allDone } = progress;
  return (
    <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-[#0B1222]/94 border border-cyan-400/35 px-2.5 py-1.5 shadow-xl max-w-[calc(100vw-1rem)]">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono font-bold text-[10px] tabular-nums shrink-0">
          {allDone ? '3/3' : `ขั้น ${activeStep.stepNumber}/3`}
        </span>
        <span className="text-[11px] font-semibold text-slate-100 truncate max-w-[185px] sm:max-w-[290px]">
          {allDone
            ? `ครบภารกิจเริ่มต้นแล้ว! ใช้ชีวิตอิสระได้เต็มที่`
            : activeStep.titleTh}
        </span>
      </div>

      {!allDone ? (
        <button
          type="button"
          onClick={() => onAction(activeStep)}
          className="h-6 px-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap transition"
        >
          <span>{activeStep.ctaTh}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      ) : (
        <span className="text-[10.5px] font-bold text-emerald-300 flex items-center gap-1 shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">({completedCount}/3)</span>
        </span>
      )}

      <button
        type="button"
        onClick={onDismiss}
        title="ซ่อนแถบภารกิจ"
        aria-label="ซ่อนแถบภารกิจ"
        className="w-5 h-5 rounded-md hover:bg-white/10 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

type SectorFilter = 'all' | 'public_service' | 'business_tech' | 'craft_food';

const SECTOR_META: Array<{
  id: SectorFilter;
  labelTh: string;
  subTh: string;
}> = [
  { id: 'public_service', labelTh: 'งานประจำ & ราชการ', subTh: 'หมอ ตำรวจ ธนาคาร ครู จิตอาสา' },
  { id: 'business_tech', labelTh: 'ธุรกิจ เทค & สร้างเมือง', subTh: 'สถาปนิก CEO วิศวกรAI ครีเอเตอร์ EV' },
  { id: 'craft_food', labelTh: 'ค้าขาย บริการ & ฟาร์มเสริม', subTh: 'อีคอมเมิร์ซ เชฟ ท่องเที่ยว ประมง ฟาร์ม' },
  { id: 'all', labelTh: 'ดูทั้งหมด (16)', subTh: 'รวมทุกอาชีพในเมือง' },
];

export interface LifePathStarterModalProps {
  open: boolean;
  currentCareerId: LifeCityCareerId;
  startingCoins: number;
  onSelectCareer: (career: LifeCityCareerDef) => void;
  onSkip: () => void;
}

export const LifePathStarterModal: React.FC<LifePathStarterModalProps> = ({
  open,
  currentCareerId,
  startingCoins,
  onSelectCareer,
  onSkip,
}) => {
  const [sector, setSector] = useState<SectorFilter>('business_tech');
  const [pickedId, setPickedId] = useState<LifeCityCareerId>(currentCareerId || 'architect_builder');

  const visibleCareers = useMemo(() => {
    if (sector === 'all') return LIFE_CITY_CAREERS;
    return LIFE_CITY_CAREERS.filter((c) => c.jobSector === sector);
  }, [sector]);

  const pickedCareer = CAREER_DEF_MAP[pickedId] || LIFE_CITY_CAREERS[0];

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[92vh] rounded-2xl bg-[#0B1222] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        <header className="px-4 sm:px-6 py-4 border-b border-white/10 bg-[#0F172A] flex items-start justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-mono font-bold text-cyan-300 uppercase tracking-wider">
              Dream Town 3D · เลือกสายชีวิตเริ่มต้น
            </p>
            <h2 className="text-base sm:text-xl font-black text-white mt-0.5">
              อยากใช้ชีวิตแบบไหนในเมืองจำลอง?
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              เริ่มต้นด้วยทุน <span className="font-mono font-bold text-amber-300 tabular-nums">{startingCoins.toLocaleString()} เหรียญ</span> — เลือกทำงานประจำ ทำธุรกิจ สร้างเมือง หรือแวะทำฟาร์มเสริมได้ทันที (เปลี่ยนอาชีพทีหลังได้ฟรี)
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="ข้ามไปเดินชมเมือง"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Sector Switcher */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-white/10 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-[#0B1222]">
          {SECTOR_META.map((tab) => {
            const active = sector === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSector(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition border ${
                  active
                    ? 'bg-indigo-600 border-indigo-400 text-white'
                    : 'bg-slate-900 border-white/10 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {tab.labelTh}
              </button>
            );
          })}
        </div>

        {/* Career Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {visibleCareers.map((career) => {
            const selected = pickedId === career.id;
            return (
              <button
                key={career.id}
                type="button"
                onClick={() => setPickedId(career.id)}
                className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                  selected
                    ? 'bg-indigo-950/80 border-cyan-400 ring-1 ring-cyan-400/50'
                    : 'bg-slate-900/90 border-white/10 hover:border-white/25 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-3 h-8 rounded-sm shrink-0 mt-0.5"
                      style={{ backgroundColor: career.accentColor }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-white truncate">
                        {career.nameTh}
                      </p>
                      <p className="text-[10.5px] text-slate-400 truncate">
                        {career.workplaceNameTh}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <p className="text-xs font-bold text-emerald-300">+{career.baseSalary}/กะ</p>
                    <p className="text-[10px] text-amber-300">โบนัส +{career.signingBonusCoins}</p>
                  </div>
                </div>
                <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                  {career.perkTh}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Career Summary & Confirm Footer */}
        <footer className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#0F172A] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-bold text-white truncate">
              สายที่เลือก: <span className="text-cyan-300">{pickedCareer.nameTh}</span>
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {pickedCareer.perkTh}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSkip}
              className="h-10 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              ข้ามไปเดินชมเมือง
            </button>
            <button
              type="button"
              onClick={() => onSelectCareer(pickedCareer)}
              className="h-10 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg transition"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>เริ่มเล่นสายนี้เลย</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export interface CityPlaybookModalProps {
  open: boolean;
  onClose: () => void;
  onOpenLifePath: () => void;
  onResetStarterGuide: () => void;
}

export const CityPlaybookModal: React.FC<CityPlaybookModalProps> = ({
  open,
  onClose,
  onOpenLifePath,
  onResetStarterGuide,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[92vh] overflow-y-auto rounded-2xl bg-[#0B1222] border border-white/15 p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              สรุปวิธีเล่นภาพเดียวจบ (อ่านใน 10 วินาที)
            </p>
            <h3 className="text-base sm:text-xl font-black text-white mt-0.5">
              เมืองจำลอง 3D & ฟาร์มเกษตร เชื่อมกันอย่างไร?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคู่มือ"
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3 Visual Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-indigo-950/55 border border-indigo-400/35 space-y-2">
            <div className="flex items-center gap-2 text-indigo-300 font-black text-sm">
              <Building2 className="w-4 h-4 shrink-0" />
              <span>1. เมืองจำลอง 3D (หลัก)</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              เดินสำรวจเมือง เลือกทำได้ <strong>16 อาชีพ</strong> เช่น หมอ ตำรวจ ธนาคาร สถาปนิก CEO อีคอมเมิร์ซ ก่อตั้งบริษัท ฝากเงิน หรือลากถนน-วางอาคารสร้างรายได้ภาษี
            </p>
            <p className="text-[11px] text-indigo-200/90 font-semibold">
              ไม่ต้องปลูกผักก็รวยและขยายเมืองได้เต็มที่
            </p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-950/55 border border-emerald-400/35 space-y-2">
            <div className="flex items-center gap-2 text-emerald-300 font-black text-sm">
              <Sprout className="w-4 h-4 shrink-0" />
              <span>2. ฟาร์มเกษตร (เสริม)</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              กดปุ่ม <strong>ไปฟาร์มเกษตร</strong> ด้านบนเมื่ออยากปลูกผัก เก็บผลผลิต หรือแปรรูปอาหาร เพื่อนำมาขายทำกำไรเพิ่มใน<strong>ตลาดกลางเมือง</strong>
            </p>
            <p className="text-[11px] text-emerald-200/90 font-semibold">
              สายค้าขาย/เชฟ/เกษตรจะได้ราคาขายเพิ่มพิเศษ
            </p>
          </div>

          <div className="p-4 rounded-xl bg-amber-950/45 border border-amber-400/35 space-y-2">
            <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
              <Wallet className="w-4 h-4 shrink-0" />
              <span>3. เงินเดียว & สมดุลชีวิต</span>
            </div>
            <p className="text-xs text-slate-200 leading-relaxed">
              เหรียญและ XP จากงานเมือง-ฟาร์มเชื่อมบัญชีเดียวกันหมด ดูแลพลังชีวิตและอารมณ์ด้วย <strong>โรงพยาบาล / วัด / ร้านค้า</strong> เพื่อไม่ให้ Burnout
            </p>
            <p className="text-[11px] text-amber-200/90 font-semibold">
              หากไม่แน่ใจให้กดปุ่ม “แนะนำ” ด้านล่างได้ตลอด
            </p>
          </div>
        </div>

        {/* Quick Keyboard / Controls Strip */}
        <div className="p-3 rounded-xl bg-slate-900 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-cyan-300" />
              แตะอาคาร 3D เพื่อสั่งงานด่วน
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-amber-300" />
              เดินด้วย WASD / ลูกศร หรือกดปุ่มลัด
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-emerald-300" />
              ขายผลผลิตฟาร์มที่ตลาดกลาง
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLifePath();
              }}
              className="h-9 px-3 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-400/40 text-indigo-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>เปลี่ยนสายชีวิตเริ่มต้น</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onResetStarterGuide();
                onClose();
              }}
              className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300" />
              <span>แสดงภารกิจเริ่มต้น 3 ขั้น</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-black cursor-pointer"
          >
            เข้าใจแล้ว ลุยต่อ!
          </button>
        </div>
      </div>
    </div>
  );
};
