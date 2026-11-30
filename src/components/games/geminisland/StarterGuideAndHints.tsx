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

export const FARM_FOCUSED_CITY_CAREERS = new Set<LifeCityCareerId>([
  'smart_farmer',
  'chef_cafe',
  'fishery_captain',
  'ecommerce_merchant',
]);

export const isFarmFocusedCityCareer = (careerId: LifeCityCareerId): boolean =>
  FARM_FOCUSED_CITY_CAREERS.has(careerId);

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

  const career = CAREER_DEF_MAP[cityState.careerId];
  const isFarmCareer = isFarmFocusedCityCareer(cityState.careerId);
  const careerTargetLandmark: IslandLandmarkId =
    career?.specialtyDistrict && career.specialtyDistrict !== 'overview'
      ? (career.specialtyDistrict as IslandLandmarkId)
      : 'job_board';

  // Prioritize the player's chosen career work shift BEFORE any optional farm tasks
  if (cityState.dailyStats.workedToday === 0) {
    return {
      id: 'work_shift',
      shortLabelTh: `เข้ากะ: ${career?.nameTh || 'ทำงานเมือง'}`,
      detailTh: `ไปทำงานสาย "${career?.nameTh || 'อาชีพเมือง'}" รับเงินเดือนเข้ากระเป๋าทันที`,
      tone: 'income',
      targetLandmarkId:
        careerTargetLandmark === 'company' || careerTargetLandmark === 'job_board'
          ? 'job_board'
          : careerTargetLandmark,
    };
  }

  // Only suggest farm harvest/selling proactively for farm/food/trade careers
  if (isFarmCareer) {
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
  const career = CAREER_DEF_MAP[cityState.careerId];
  const isFarmCareer = isFarmFocusedCityCareer(cityState.careerId);
  const careerLandmark: IslandLandmarkId =
    career?.specialtyDistrict && career.specialtyDistrict !== 'overview'
      ? (career.specialtyDistrict as IslandLandmarkId)
      : 'job_board';

  const step1Done =
    cityState.dailyStats.workedToday >= 1 ||
    cityState.careerXp > 0;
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
      titleTh: `เข้าทำงานกะแรก (${career?.nameTh || 'อาชีพเมือง'})`,
      ctaTh: 'ไปทำงานเลย',
      done: step1Done,
      targetLandmarkId: careerLandmark === 'company' ? 'job_board' : careerLandmark,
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
      titleTh: isFarmCareer
        ? 'แวะตลาดกลางเมือง / โรงพยาบาล / วัด'
        : 'แวะโรงพยาบาล / วัด / ย่านไลฟ์สไตล์ดูแลสมดุลชีวิต',
      ctaTh: isFarmCareer ? 'ไปตลาดเมือง' : 'ไปโรงพยาบาล',
      done: step3Done,
      targetLandmarkId: isFarmCareer ? 'market' : 'hospital',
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
    <div className="pointer-events-auto game-hud-bar flex items-center gap-2 rounded-2xl px-2.5 py-1.5 max-w-[calc(100vw-1rem)]">
      <div className="flex items-center gap-1.5 min-w-0">
        <span className="game-btn-sky px-2 py-0.5 rounded-lg font-mono font-black text-[10px] tabular-nums shrink-0 pointer-events-none">
          {allDone ? '3/3' : `ขั้น ${activeStep.stepNumber}/3`}
        </span>
        <span className="text-[11px] font-black text-[#2C2218] truncate max-w-[185px] sm:max-w-[290px]">
          {allDone
            ? `ครบภารกิจเริ่มต้นแล้ว! ใช้ชีวิตอิสระได้เต็มที่`
            : activeStep.titleTh}
        </span>
      </div>

      {!allDone ? (
        <button
          type="button"
          onClick={() => onAction(activeStep)}
          className="game-btn-amber h-7 px-2.5 rounded-xl text-[10.5px] font-black flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>{activeStep.ctaTh}</span>
          <ArrowRight className="w-3 h-3" />
        </button>
      ) : (
        <span className="text-[10.5px] font-black text-emerald-700 flex items-center gap-1 shrink-0">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">({completedCount}/3)</span>
        </span>
      )}

      <button
        type="button"
        onClick={onDismiss}
        title="ซ่อนแถบภารกิจ"
        aria-label="ซ่อนแถบภารกิจ"
        className="game-btn-cream w-6 h-6 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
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
    <div className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[92vh] rounded-3xl game-panel flex flex-col overflow-hidden text-[#2C2218]">
        <header className="game-header-bar px-4 sm:px-6 py-4 flex items-start justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-black text-sky-700 tracking-wide">
              Dream Town 3D · เลือกสายชีวิตเริ่มต้น
            </p>
            <h2 className="text-base sm:text-xl font-black text-[#2C2218] mt-0.5">
              อยากใช้ชีวิตแบบไหนในเมืองจำลอง?
            </h2>
            <p className="text-xs text-[#5B4935] mt-1 leading-relaxed">
              เริ่มต้นด้วยทุน <span className="font-mono font-black text-amber-700 tabular-nums">{startingCoins.toLocaleString()} เหรียญ</span> — เลือกทำงานประจำ ทำธุรกิจ สร้างเมือง หรือแวะทำฟาร์มเสริมได้ทันที (เปลี่ยนอาชีพทีหลังได้ฟรี)
            </p>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="ข้ามไปเดินชมเมือง"
            className="game-btn-cream w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Sector Switcher */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-[#E7DCC4] bg-[#FAF3E1]/85 shrink-0">
          <div className="game-tab-tray p-1 rounded-2xl flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {SECTOR_META.map((tab) => {
              const active = sector === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSector(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-black whitespace-nowrap cursor-pointer ${
                    active ? 'game-btn-sky' : 'game-btn-cream'
                  }`}
                >
                  {tab.labelTh}
                </button>
              );
            })}
          </div>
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
                className={`p-3 rounded-2xl text-left transition cursor-pointer flex flex-col justify-between gap-2 ${
                  selected
                    ? 'bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-[#ECFDF5] border-2 border-sky-500 border-b-4 border-b-sky-700 shadow-md'
                    : 'game-card hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-8 rounded-lg shrink-0 mt-0.5 border border-white shadow-xs"
                      style={{ backgroundColor: career.accentColor }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-black text-[#2C2218] truncate">
                        {career.nameTh}
                      </p>
                      <p className="text-[10.5px] font-semibold text-[#7A664E] truncate">
                        {career.workplaceNameTh}
                      </p>
                    </div>
                  </div>
                  <div className="game-slot px-2 py-1 rounded-xl text-right shrink-0 font-mono tabular-nums">
                    <p className="text-xs font-black text-emerald-700">+{career.baseSalary}/กะ</p>
                    <p className="text-[10px] font-bold text-amber-700">โบนัส +{career.signingBonusCoins}</p>
                  </div>
                </div>
                <p className="text-[11px] text-[#5B4935] leading-snug line-clamp-2">
                  {career.perkTh}
                </p>
              </button>
            );
          })}
        </div>

        {/* Selected Career Summary & Confirm Footer */}
        <footer className="game-header-bar px-4 sm:px-6 py-3.5 border-t-2 border-b-0 border-[#E1CCA3] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <p className="text-xs font-black text-[#2C2218] truncate">
              สายที่เลือก: <span className="text-sky-700">{pickedCareer.nameTh}</span>
            </p>
            <p className="text-[11px] text-[#5B4935] truncate">
              {pickedCareer.perkTh}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSkip}
              className="game-btn-cream h-10 px-3.5 rounded-xl text-xs font-black cursor-pointer whitespace-nowrap"
            >
              ข้ามไปเดินชมเมือง
            </button>
            <button
              type="button"
              onClick={() => onSelectCareer(pickedCareer)}
              className="game-btn-emerald h-10 px-4 rounded-xl text-xs sm:text-sm font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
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
    <div className="fixed inset-0 z-50 bg-[#1E293B]/45 flex items-center justify-center p-3 sm:p-5">
      <div className="max-w-3xl w-full max-h-[92vh] overflow-hidden rounded-3xl game-panel flex flex-col text-[#2C2218]">
        <div className="game-header-bar px-4 sm:px-6 py-4 flex items-start justify-between gap-3 shrink-0">
          <div>
            <p className="text-[11px] font-black text-amber-800 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-amber-600" />
              สรุปวิธีเล่นภาพเดียวจบ (อ่านใน 10 วินาที)
            </p>
            <h3 className="text-base sm:text-xl font-black text-[#2C2218] mt-0.5">
              เมืองจำลอง 3D & ฟาร์มเกษตร เชื่อมกันอย่างไร?
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดคู่มือ"
            className="game-btn-cream w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {/* 3 Vibrant Gradient Visual Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-gradient-to-b from-[#E0F2FE] via-[#F0F9FF] to-[#DBEAFE] border-2 border-sky-300 border-b-4 border-b-sky-400 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-sky-900 font-black text-sm">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-b from-sky-400 to-sky-600 text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <span>1. เมืองจำลอง 3D (หลัก)</span>
              </div>
              <p className="text-xs text-[#334155] leading-relaxed">
                เดินสำรวจเมือง เลือกทำได้ <strong>16 อาชีพ</strong> เช่น หมอ ตำรวจ ธนาคาร สถาปนิก CEO อีคอมเมิร์ซ ก่อตั้งบริษัท ฝากเงิน หรือลากถนน-วางอาคารสร้างรายได้ภาษี
              </p>
              <p className="text-[11px] text-sky-800 font-black">
                ไม่ต้องปลูกผักก็รวยและขยายเมืองได้เต็มที่
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-b from-[#D1FAE5] via-[#ECFDF5] to-[#A7F3D0] border-2 border-emerald-300 border-b-4 border-b-emerald-400 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white flex items-center justify-center shrink-0">
                  <Sprout className="w-4 h-4" />
                </div>
                <span>2. ฟาร์มเกษตร (เสริม)</span>
              </div>
              <p className="text-xs text-[#334155] leading-relaxed">
                กดปุ่ม <strong>ไปฟาร์มเกษตร</strong> ด้านบนเมื่ออยากปลูกผัก เก็บผลผลิต หรือแปรรูปอาหาร เพื่อนำมาขายทำกำไรเพิ่มใน<strong>ตลาดกลางเมือง</strong>
              </p>
              <p className="text-[11px] text-emerald-800 font-black">
                สายค้าขาย/เชฟ/เกษตรจะได้ราคาขายเพิ่มพิเศษ
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-b from-[#FEF3C7] via-[#FFFBEB] to-[#FDE68A] border-2 border-amber-300 border-b-4 border-b-amber-400 shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                <div className="w-7 h-7 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-[#3B2608] flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <span>3. เงินเดียว & สมดุลชีวิต</span>
              </div>
              <p className="text-xs text-[#334155] leading-relaxed">
                เหรียญและ XP จากงานเมือง-ฟาร์มเชื่อมบัญชีเดียวกันหมด ดูแลพลังชีวิตและอารมณ์ด้วย <strong>โรงพยาบาล / วัด / ร้านค้า</strong> เพื่อไม่ให้ Burnout
              </p>
              <p className="text-[11px] text-amber-900 font-black">
                หากไม่แน่ใจให้กดปุ่ม “แนะนำ” ด้านล่างได้ตลอด
              </p>
            </div>
          </div>

          {/* Quick Keyboard / Controls Strip */}
          <div className="game-slot p-3 rounded-2xl flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#5B4935]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="w-3.5 h-3.5 text-sky-600" />
                แตะอาคาร 3D เพื่อสั่งงานด่วน
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-amber-600" />
                เดินด้วย WASD / ลูกศร หรือกดปุ่มลัด
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5 text-emerald-600" />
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
                className="game-btn-cream h-9 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                <span>เปลี่ยนสายชีวิตเริ่มต้น</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetStarterGuide();
                  onClose();
                }}
                className="game-btn-cream h-9 px-3.5 rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5 text-amber-600" />
                <span>แสดงภารกิจเริ่มต้น 3 ขั้น</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="game-btn-amber h-9 px-5 rounded-xl text-xs font-black cursor-pointer"
            >
              เข้าใจแล้ว ลุยต่อ!
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
