import type { SchoolFarmState } from '../../../lib/schoolFarmEngine';
import type { UserRole } from '../../../types';
import {
  attendSchoolClassAction,
  bankDeposit,
  bankWithdraw,
  buyShopItem,
  CAREER_DEF_MAP,
  CITY_LOAN_TIERS,
  CITY_MARKET_COMMODITIES,
  CITY_PETS,
  cycleCityTimeOfDay,
  exchangeBankCoinsToGems,
  foundOrUpgradeCompany,
  getCommodityCurrentPrice,
  getMaxEnergyForState,
  getWorkEnergyCost,
  hireCompanyStaff,
  HOME_TIERS,
  ILLNESS_META,
  interactWithCityPet,
  performPoliceAction,
  performTempleAction,
  repayBankLoan,
  restructureBankLoans,
  takeBankLoan,
  useInventoryItem,
  VEHICLE_TIERS,
  visitCityGardenAction,
  visitHospitalAction,
  visitLibraryAction,
  workCareerShift,
  type CareerAlignmentOptions,
  type CityActionResult,
  type LifeCityState,
} from '../../../lib/lifeCityEngine';
import { LANDMARK_BANNER_IMAGES } from './districtVisualAssets';
import { LANDMARK_MAP, type IslandLandmarkId } from './islandProceduralAssets';
import {
  buildInspectorSpecFromTemplate,
  getRegisteredBuildingTemplates,
} from '../../../lib/lifeTownTemplates';

export interface LandmarkQuickAction {
  id: string;
  labelTh: string;
  tone?: 'primary' | 'secondary' | 'amber' | 'danger';
  disabled?: boolean;
  onTrigger: () => void;
}

export interface LandmarkCapabilityItem {
  id: string;
  titleTh: string;
  effectTh: string;
  conditionTh: string;
  met: boolean;
  quickActions?: LandmarkQuickAction[];
}

export interface LandmarkInspectorSpec {
  id: IslandLandmarkId;
  nameTh: string;
  subtitleTh: string;
  accentHex: string;
  bannerImageUrl?: string;
  summaryMetrics: { labelTh: string; valueTh: string }[];
  capabilities: LandmarkCapabilityItem[];
  deepActionLabelTh: string;
  secondaryDeepAction?: {
    labelTh: string;
    onTrigger: () => void;
  };
}

export interface BuildLandmarkSpecParams {
  landmarkId: IslandLandmarkId;
  cityState: LifeCityState;
  farmState: SchoolFarmState;
  playerGems: number;
  arcadeCount: number;
  onRunCityAction: (res: CityActionResult) => void;
  onOpenDeepDistrict: (opts?: { gardenSubTab?: 'plots' | 'neighbors'; communityTab?: 'leaderboard' | 'p2p' | 'achievements' | 'feed' }) => void;
  onOpenArcadeFull: () => void;
  onLaunchArcadeSubTab?: (
    subTab: 'live_room' | 'meteor_blaster' | 'concept_match' | 'word_builder' | 'chrono_sort' | 'battle_royale_3d' | 'subject_labs' | 'arena'
  ) => void;
  onOpenBossRaid?: () => void;
  onOpenJobMiniGame?: () => void;
  onOpenUnderworldLottery?: (tab: 'lottery' | 'underground' | 'security') => void;
  onOpenCentralExamHub?: () => void;
  onOpenCareerQuest?: () => void;
  onOpenSchoolLandPlot?: () => void;
  isLiveRoomEnabled?: boolean;
  isBossRaidEnabled?: boolean;
  careerAlignment?: CareerAlignmentOptions;
  currentRole?: UserRole;
}

export function buildLandmarkInspectorSpec(params: BuildLandmarkSpecParams): LandmarkInspectorSpec {
  const {
    landmarkId,
    cityState,
    farmState,
    playerGems,
    arcadeCount,
    onRunCityAction,
    onOpenDeepDistrict,
    onOpenArcadeFull,
    onLaunchArcadeSubTab,
    onOpenBossRaid,
    onOpenJobMiniGame,
    onOpenUnderworldLottery,
    onOpenCentralExamHub,
    onOpenCareerQuest,
    onOpenSchoolLandPlot,
    isLiveRoomEnabled,
    isBossRaidEnabled,
    careerAlignment,
    currentRole,
  } = params;

  const customTemplate = getRegisteredBuildingTemplates().find(
    (b) => b.id === (landmarkId as string)
  );
  if (customTemplate) {
    return buildInspectorSpecFromTemplate(customTemplate, {
      cityState,
      coins: farmState.coins,
      onRunCityAction,
    });
  }

  const lm = LANDMARK_MAP[landmarkId];
  const coins = farmState.coins;
  const maxEnergy = getMaxEnergyForState(cityState);
  const career = CAREER_DEF_MAP[cityState.careerId];
  const inJail = cityState.jailDaysRemaining > 0;
  const isCareerAligned = Boolean(careerAlignment?.alignedCityCareerIds?.includes(cityState.careerId));
  const bannerImageUrl = LANDMARK_BANNER_IMAGES[landmarkId];

  const spec = ((): LandmarkInspectorSpec => {
    switch (landmarkId) {
    case 'bank': {
      const interestPct = cityState.careerId === 'banker_finance' ? '3.5%' : '2%';
      const microTier = CITY_LOAN_TIERS[0];
      const activeLoan = cityState.loans[0];
      const canLoan =
        !inJail &&
        cityState.wantedLevel < 3 &&
        cityState.loans.length < 2 &&
        cityState.creditScore >= microTier.minCreditScore;

      return {
        id: 'bank',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'เงินออมในธนาคาร', valueTh: `${cityState.bankSavings.toLocaleString()} เหรียญ` },
          { labelTh: 'ดอกเบี้ยต่อวัน', valueTh: interestPct },
          { labelTh: 'เครดิตสกอร์', valueTh: `${cityState.creditScore}/850` },
        ],
        capabilities: [
          {
            id: 'deposit',
            titleTh: 'ฝากออมทรัพย์รับดอกเบี้ยรายวัน',
            effectTh: `รับดอกเบี้ยทบต้น ${interestPct} ทุกครั้งที่ขึ้นวันใหม่ (นายธนาคารได้ 3.5%)`,
            conditionTh:
              coins >= 100
                ? `เงื่อนไข: ใช้เงินสดขั้นต่ำ 1 เหรียญ · กระเป๋ามี ${coins.toLocaleString()} เหรียญ`
                : `เงื่อนไข: มีเงินสดอย่างน้อย 100 เหรียญ (ปัจจุบันมี ${coins.toLocaleString()})`,
            met: coins >= 100,
            quickActions: [
              {
                id: 'dep-200',
                labelTh: 'ฝาก 200',
                tone: 'primary',
                disabled: coins < 200,
                onTrigger: () => onRunCityAction(bankDeposit(cityState, 200, coins)),
              },
              {
                id: 'dep-all',
                labelTh: 'ฝาก 500',
                tone: 'secondary',
                disabled: coins < 500,
                onTrigger: () => onRunCityAction(bankDeposit(cityState, 500, coins)),
              },
            ],
          },
          {
            id: 'withdraw',
            titleTh: 'ถอนเงินสดจากบัญชีออมทรัพย์',
            effectTh: 'นำเงินฝากออกมาใช้ซื้อสินค้า จ้างพนักงาน หรืออัปเกรดบ้านได้ทันที',
            conditionTh:
              cityState.bankSavings > 0
                ? `เงื่อนไข: มียอดฝากคงเหลือ · ถอนได้สูงสุด ${cityState.bankSavings.toLocaleString()} เหรียญ`
                : 'เงื่อนไข: ต้องมียอดเงินฝากในธนาคารมากกว่า 0',
            met: cityState.bankSavings > 0,
            quickActions: [
              {
                id: 'wd-200',
                labelTh: 'ถอน 200',
                tone: 'secondary',
                disabled: cityState.bankSavings < 200,
                onTrigger: () => onRunCityAction(bankWithdraw(cityState, 200)),
              },
              {
                id: 'wd-all',
                labelTh: 'ถอนทั้งหมด',
                tone: 'secondary',
                disabled: cityState.bankSavings <= 0,
                onTrigger: () => onRunCityAction(bankWithdraw(cityState, cityState.bankSavings)),
              },
            ],
          },
          {
            id: 'gems',
            titleTh: 'แลกเหรียญเมืองเป็น Gems',
            effectTh: 'เปลี่ยน 350 เหรียญ เป็น +1 Gem ใช้ซื้อกรอบโปรไฟล์และรางวัลโรงเรียน',
            conditionTh:
              coins >= 350
                ? `เงื่อนไข: ใช้ 350 เหรียญ/Gem · พร้อมแลก (ปัจจุบันมี ${playerGems} Gems)`
                : `เงื่อนไข: ต้องมี 350 เหรียญ (ขาดอีก ${(350 - coins).toLocaleString()} เหรียญ)`,
            met: coins >= 350,
            quickActions: [
              {
                id: 'swap-gem',
                labelTh: 'แลก 1 Gem (-350)',
                tone: 'amber',
                disabled: coins < 350,
                onTrigger: () => onRunCityAction(exchangeBankCoinsToGems(cityState, coins)),
              },
            ],
          },
          {
            id: 'loan',
            titleTh: activeLoan ? `ชำระหนี้สัญญา (${activeLoan.titleTh})` : 'ขอสินเชื่อเงินกู้พัฒนาธุรกิจ',
            effectTh: activeLoan
              ? `ค้างชำระ ${activeLoan.remainingDue.toLocaleString()} เหรียญ (เหลือ ${activeLoan.daysLeft} วัน) · ปิดยอดเพิ่ม Credit +25`
              : `กู้ตั้งตัว +${microTier.principal} เหรียญ (ดอกเบี้ย ${microTier.interestRatePct}% · คืนใน ${microTier.termDays} วัน)`,
            conditionTh: activeLoan
              ? `เงื่อนไข: ชำระตรงเวลาห้ามเกิน 3 วัน (ค้างเกิน 3 วันถูกออกหมายจับ)`
              : `เงื่อนไข: ถือได้สูงสุด 2 สัญญา · ไม่มีหมายจับ ≥3 ★ · Credit ≥ ${microTier.minCreditScore}`,
            met: activeLoan ? coins >= activeLoan.remainingDue : canLoan,
            quickActions: activeLoan
              ? [
                  {
                    id: 'repay-part',
                    labelTh: `จ่ายบางส่วน (-${Math.min(150, activeLoan.remainingDue)})`,
                    tone: 'secondary',
                    disabled: coins < Math.min(150, activeLoan.remainingDue),
                    onTrigger: () =>
                      onRunCityAction(
                        repayBankLoan(cityState, activeLoan.id, Math.min(150, activeLoan.remainingDue), coins)
                      ),
                  },
                  {
                    id: 'repay-loan',
                    labelTh: `ปิดหนี้ (${activeLoan.remainingDue.toLocaleString()})`,
                    tone: 'primary',
                    disabled: coins < activeLoan.remainingDue,
                    onTrigger: () =>
                      onRunCityAction(repayBankLoan(cityState, activeLoan.id, activeLoan.remainingDue, coins)),
                  },
                  {
                    id: 'restructure-loan',
                    labelTh: 'ปรับโครงสร้างหนี้ (+3 วัน · -45)',
                    tone: 'amber',
                    disabled: coins < 45,
                    onTrigger: () =>
                      onRunCityAction(restructureBankLoans(cityState, coins)),
                  },
                ]
              : [
                  {
                    id: 'take-micro',
                    labelTh: `กู้ ${microTier.principal} เหรียญ`,
                    tone: 'secondary',
                    disabled: !canLoan,
                    onTrigger: () => onRunCityAction(takeBankLoan(cityState, 'micro')),
                  },
                ],
          },
        ],
        deepActionLabelTh: 'เปิดสินเชื่อ 3 ระดับ & ฝากถอนกำหนดเอง',
      };
    }

    case 'job_board': {
      const shiftEnergy = getWorkEnergyCost(cityState, career.energyCost);
      const canWork = !inJail && cityState.energy >= shiftEnergy;
      return {
        id: 'job_board',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'อาชีพปัจจุบัน', valueTh: career.nameTh },
          { labelTh: 'ระดับอาชีพ', valueTh: `Lv.${cityState.careerLevel}` },
          { labelTh: 'ค่าแรงพื้นฐาน', valueTh: `+${career.baseSalary} เหรียญ/กะ` },
        ],
        capabilities: [
          {
            id: 'work-shift',
            titleTh: `เข้ากะทำงาน (${career.nameTh})`,
            effectTh: `รับค่าตอบแทน ~${career.baseSalary}+ เหรียญ${isCareerAligned ? ' (+20% ตรงสาย AI)' : ''} · +${isCareerAligned ? 32 : 25} Career XP`,
            conditionTh: inJail
              ? `เงื่อนไข: ติดคุกอยู่ (เหลือ ${cityState.jailDaysRemaining} วัน) ต้องประกันตัวก่อน`
              : `เงื่อนไข: ใช้พลังงาน ${shiftEnergy} หน่วย (ปัจจุบันมี ${cityState.energy}/${maxEnergy})`,
            met: canWork,
            quickActions: [
              {
                id: 'do-shift',
                labelTh: `เข้ากะงาน (-${shiftEnergy} ⚡)`,
                tone: 'primary',
                disabled: !canWork,
                onTrigger: () => onRunCityAction(workCareerShift(cityState, coins, careerAlignment)),
              },
            ],
          },
          {
            id: 'apply-jobs',
            titleTh: 'สมัครเปลี่ยนสายงาน 16 อาชีพในเมือง',
            effectTh: 'รับโบนัสเซ็นสัญญาครั้งแรก (+60 ถึง +120 เหรียญ) และทำงานสายนั้นได้ทันทีโดยไม่ต้องทำฟาร์ม',
            conditionTh:
              'เงื่อนไข: ตำรวจต้องไม่มีหมายจับ · นายธนาคารต้องมี Credit ≥ 550 · สายอื่นสมัครฟรีทันที',
            met: !inJail,
          },
          {
            id: 'job-minigame',
            titleTh: 'มินิเกมภารกิจอาชีพ (โบนัส ×1.8)',
            effectTh: 'ตอบคำถาม/ทักษะประจำสายงานเพื่อรับรายได้ทวีคูณสูงสุด 1.8 เท่า',
            conditionTh: `เงื่อนไข: ใช้พลังงานลดลงเล็กน้อย · ต้องไม่อยู่ระหว่างถูกคุมขัง`,
            met: !inJail && cityState.energy >= 12,
            quickActions: onOpenJobMiniGame
              ? [
                  {
                    id: 'launch-job-mini',
                    labelTh: 'เล่นมินิเกมเข้ากะ (×1.8)',
                    tone: 'amber',
                    disabled: inJail || cityState.energy < 12,
                    onTrigger: onOpenJobMiniGame,
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เลือกสมัคร 16 อาชีพ & เล่นมินิเกมเข้ากะ',
      };
    }

    case 'company': {
      const isCeo = cityState.careerId === 'business_ceo';
      const discount = isCeo ? 0.85 : 1;
      const foundCost = Math.round(500 * discount);
      const upgradeCost = Math.round((450 + cityState.company.level * 350) * discount);
      const maxStaff = cityState.company.level * 3;
      const shiftEnergy = getWorkEnergyCost(cityState, career.energyCost);

      return {
        id: 'company',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          {
            labelTh: 'สถานะบริษัท',
            valueTh: cityState.company.founded ? `${cityState.company.name} (Lv.${cityState.company.level})` : 'ยังไม่ก่อตั้ง',
          },
          {
            labelTh: 'พนักงาน',
            valueTh: cityState.company.founded ? `${cityState.company.staffCount}/${maxStaff} คน` : '0 คน',
          },
          {
            labelTh: 'ปันผลต่อวัน',
            valueTh: cityState.company.founded ? `+${cityState.company.dailyBaseProfit} เหรียญ` : '-',
          },
        ],
        capabilities: [
          {
            id: 'found-upgrade',
            titleTh: cityState.company.founded
              ? `อัปเกรดบริษัทเป็น Lv.${Math.min(5, cityState.company.level + 1)}`
              : 'จดทะเบียนก่อตั้งบริษัทส่วนตัว',
            effectTh: cityState.company.founded
              ? 'เพิ่มปันผลอัตโนมัติทุกวัน +110 เหรียญ/วัน และขยายโควต้าจ้างพนักงาน'
              : 'เปิดสำนักงานของตัวเอง รับกำไรปันผล +130 เหรียญทุกครั้งที่ขึ้นวันใหม่',
            conditionTh: !cityState.company.founded
              ? `เงื่อนไข: ใช้เงิน ${foundCost} เหรียญ${isCeo ? ' (ลด 15% สำหรับ CEO)' : ''} · มี ${coins.toLocaleString()}`
              : cityState.company.level >= 5
                ? 'เงื่อนไข: อัปเกรดถึงระดับสูงสุด (Lv.5) แล้ว'
                : `เงื่อนไข: ใช้เงิน ${upgradeCost.toLocaleString()} เหรียญ · ต้องไม่ถูกคุมขัง`,
            met: !inJail && (!cityState.company.founded ? coins >= foundCost : cityState.company.level < 5 && coins >= upgradeCost),
            quickActions: [
              {
                id: 'comp-act',
                labelTh: !cityState.company.founded
                  ? `ตั้งบริษัท (-${foundCost})`
                  : cityState.company.level >= 5
                    ? 'ระดับสูงสุด'
                    : `อัปเกรด (-${upgradeCost})`,
                tone: 'primary',
                disabled:
                  inJail ||
                  (!cityState.company.founded
                    ? coins < foundCost
                    : cityState.company.level >= 5 || coins < upgradeCost),
                onTrigger: () => onRunCityAction(foundOrUpgradeCompany(cityState, coins)),
              },
            ],
          },
          {
            id: 'hire-staff',
            titleTh: 'จ้างพนักงานเพิ่มในสำนักงาน',
            effectTh: 'เพิ่มกำไรรายวัน +45 เหรียญ/วัน ต่อพนักงาน 1 คน',
            conditionTh: !cityState.company.founded
              ? 'เงื่อนไข: ต้องจดทะเบียนก่อตั้งบริษัทก่อน'
              : cityState.company.staffCount >= maxStaff
                ? `เงื่อนไข: เต็มโควต้า Lv.${cityState.company.level} (${maxStaff} คน) ต้องอัปเกรดบริษัทก่อน`
                : `เงื่อนไข: ใช้เงิน 220 เหรียญ/คน · ว่างอีก ${maxStaff - cityState.company.staffCount} ตำแหน่ง`,
            met: cityState.company.founded && cityState.company.staffCount < maxStaff && coins >= 220,
            quickActions: [
              {
                id: 'hire-1',
                labelTh: 'จ้าง 1 คน (-220)',
                tone: 'secondary',
                disabled: !cityState.company.founded || cityState.company.staffCount >= maxStaff || coins < 220,
                onTrigger: () => onRunCityAction(hireCompanyStaff(cityState, coins)),
              },
            ],
          },
          {
            id: 'office-work',
            titleTh: 'ลงเวลาทำงานประจำออฟฟิศ',
            effectTh: `รับค่าแรง +${career.baseSalary + (cityState.company.founded ? cityState.company.level * 18 : 0)} เหรียญ`,
            conditionTh: `เงื่อนไข: ใช้พลังงาน ${shiftEnergy} หน่วย`,
            met: !inJail && cityState.energy >= shiftEnergy,
            quickActions: [
              {
                id: 'comp-work',
                labelTh: `ทำงาน (-${shiftEnergy} ⚡)`,
                tone: 'secondary',
                disabled: inJail || cityState.energy < shiftEnergy,
                onTrigger: () => onRunCityAction(workCareerShift(cityState, coins, careerAlignment)),
              },
            ],
          },
        ],
        deepActionLabelTh: 'ตั้งชื่อบริษัท & จัดการพนักงานเต็มรูปแบบ',
      };
    }

    case 'hospital': {
      const illnessInfo = ILLNESS_META[cityState.illness];
      const discountMult = cityState.careerId === 'doctor_medic' ? 0.4 : cityState.hasHealthInsurance ? 0.5 : 1;
      const treatCost = Math.round((cityState.illness === 'none' ? 70 : illnessInfo.treatCost) * discountMult);
      const restCost = Math.round(80 * discountMult);
      const shiftEnergy = getWorkEnergyCost(cityState, 24);
      const needsCure = cityState.illness !== 'none' || cityState.health < 95;

      return {
        id: 'hospital',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'พลังชีวิต (HP)', valueTh: `${cityState.health}/100` },
          { labelTh: 'อาการปัจจุบัน', valueTh: illnessInfo.nameTh },
          { labelTh: 'ประกันสุขภาพ', valueTh: cityState.hasHealthInsurance ? 'มี (ลด 50%)' : 'ยังไม่มี' },
        ],
        capabilities: [
          {
            id: 'wellness',
            titleTh: 'เช็กอินตรวจสุขภาพประจำวัน (ฟรี)',
            effectTh: 'ฟื้นพลังชีวิต +8 HP · ลดความเครียด -6 · +10 XP · ผ่านเควสโรงพยาบาล',
            conditionTh: 'เงื่อนไข: ฟรี ไม่มีค่าใช้จ่าย เข้ารับบริการได้ทันที',
            met: true,
            quickActions: [
              {
                id: 'hosp-check',
                labelTh: 'ตรวจฟรี (+8 HP)',
                tone: 'primary',
                onTrigger: () => onRunCityAction(visitHospitalAction(cityState, 'check_in_wellness', coins)),
              },
            ],
          },
          {
            id: 'treat',
            titleTh: 'รักษาอาการเจ็บป่วย / ฟื้น HP เต็ม 100',
            effectTh: `รักษา "${illnessInfo.nameTh}" หายขาด ลดเครียด -15 · พักฟื้น +35 HP/+45 ⚡`,
            conditionTh: needsCure
              ? `เงื่อนไข: ค่ารักษา ${treatCost} เหรียญ · ค่าพักฟื้น ${restCost} เหรียญ`
              : 'เงื่อนไข: ร่างกายแข็งแรงดี (HP ≥ 95 และไม่ป่วย)',
            met: needsCure ? coins >= treatCost : coins >= restCost,
            quickActions: [
              {
                id: 'hosp-treat',
                labelTh: `รักษา (-${treatCost})`,
                tone: 'danger',
                disabled: !needsCure || coins < treatCost,
                onTrigger: () => onRunCityAction(visitHospitalAction(cityState, 'treat_illness', coins)),
              },
              {
                id: 'hosp-rest',
                labelTh: `พักฟื้น (-${restCost})`,
                tone: 'secondary',
                disabled: coins < restCost,
                onTrigger: () => onRunCityAction(visitHospitalAction(cityState, 'rest_ward', coins)),
              },
            ],
          },
          {
            id: 'insurance-shift',
            titleTh: 'ซื้อประกันสุขภาพถาวร & เข้าเวรแพทย์/อาสา',
            effectTh: `ประกันลดค่ารักษา 50% ตลอดเกม · เข้าเวรรับ +${cityState.careerId === 'doctor_medic' ? 270 : 120} เหรียญ`,
            conditionTh: `เงื่อนไข: ประกัน 300 เหรียญ · เข้าเวรใช้พลังงาน ${shiftEnergy} หน่วย`,
            met: !cityState.hasHealthInsurance ? coins >= 300 : !inJail && cityState.energy >= shiftEnergy,
            quickActions: [
              ...(!cityState.hasHealthInsurance
                ? [
                    {
                      id: 'hosp-ins',
                      labelTh: 'ทำประกัน (-300)',
                      tone: 'amber' as const,
                      disabled: coins < 300,
                      onTrigger: () => onRunCityAction(visitHospitalAction(cityState, 'buy_insurance', coins)),
                    },
                  ]
                : []),
              {
                id: 'hosp-shift',
                labelTh: `เข้าเวร (-${shiftEnergy} ⚡)`,
                tone: 'secondary',
                disabled: inJail || cityState.energy < shiftEnergy,
                onTrigger: () => onRunCityAction(visitHospitalAction(cityState, 'doctor_shift', coins)),
              },
            ],
          },
        ],
        deepActionLabelTh: 'เปิดห้องตรวจ & มินิเกมคัดกรองผู้ป่วย',
      };
    }

    case 'temple': {
      const civicBonus = cityState.careerId === 'civic_creator' ? 1.5 : 1;
      const meritKarma = Math.round(16 * civicBonus);
      return {
        id: 'temple',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'แต้มบุญสะสม', valueTh: `${cityState.karmaPoints}` },
          { labelTh: 'ความสุข', valueTh: `${cityState.happiness}%` },
          { labelTh: 'ความเครียด', valueTh: `${cityState.stress}%` },
        ],
        capabilities: [
          {
            id: 'meditate',
            titleTh: 'นั่งสมาธิฟังธรรม (ฟรี)',
            effectTh: 'ฟื้นพลังงาน +18 ⚡ · ความสุข +14% · ลดความเครียด -28% · +4 แต้มบุญ',
            conditionTh: 'เงื่อนไข: ฟรี ไม่เสียเงินหรือพลังงาน',
            met: true,
            quickActions: [
              {
                id: 'temple-meditate',
                labelTh: 'นั่งสมาธิฟรี (+18 ⚡)',
                tone: 'primary',
                onTrigger: () => onRunCityAction(performTempleAction(cityState, 'meditate_free', coins)),
              },
            ],
          },
          {
            id: 'merit',
            titleTh: 'ทำบุญถวายสังฆทาน',
            effectTh: `รับแต้มบุญ +${meritKarma} · ความสุข +18% · ลดเครียด -16% · Credit +5`,
            conditionTh:
              coins >= 100
                ? `เงื่อนไข: ร่วมทำบุญ 100 เหรียญ (มี ${coins.toLocaleString()} เหรียญ)`
                : `เงื่อนไข: ต้องมี 100 เหรียญ (ขาด ${100 - coins} เหรียญ)`,
            met: coins >= 100,
            quickActions: [
              {
                id: 'temple-donate',
                labelTh: 'ทำบุญ (-100)',
                tone: 'amber',
                disabled: coins < 100,
                onTrigger: () => onRunCityAction(performTempleAction(cityState, 'donate_merit', coins)),
              },
            ],
          },
          {
            id: 'volunteer',
            titleTh: 'จิตอาสาลานวัด (ล้างหมายจับ & คดี)',
            effectTh: `รับแต้มบุญ +${Math.round(14 * civicBonus)} · ลดดาวหมายจับ -1 ★ และลบประวัติคดี -1`,
            conditionTh:
              cityState.energy >= 15
                ? `เงื่อนไข: ใช้พลังงาน 15 หน่วย (มี ${cityState.energy}/${maxEnergy})`
                : `เงื่อนไข: ต้องมีพลังงานอย่างน้อย 15 หน่วย`,
            met: cityState.energy >= 15,
            quickActions: [
              {
                id: 'temple-vol',
                labelTh: 'จิตอาสา (-15 ⚡)',
                tone: 'secondary',
                disabled: cityState.energy < 15,
                onTrigger: () => onRunCityAction(performTempleAction(cityState, 'volunteer_service', coins)),
              },
            ],
          },
        ],
        deepActionLabelTh: 'ดูรายละเอียดกิจกรรมวัดทั้งหมด',
      };
    }

    case 'library': {
      const resPay = cityState.careerId === 'software_dev' || cityState.careerId === 'civic_creator' ? 160 : 110;
      const resEnergy = getWorkEnergyCost(cityState, 16);
      const tutEnergy = getWorkEnergyCost(cityState, 20);
      return {
        id: 'library',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ระดับอาชีพ', valueTh: `Lv.${cityState.careerLevel}` },
          { labelTh: 'Career XP', valueTh: `${cityState.careerXp} XP` },
          { labelTh: 'ความเครียด', valueTh: `${cityState.stress}%` },
        ],
        capabilities: [
          {
            id: 'read',
            titleTh: 'อ่านหนังสือเพิ่มทักษะอาชีพ (ฟรี)',
            effectTh: 'รับ +20 Career XP · +15 Account XP · ความสุข +8% · ลดเครียด -12%',
            conditionTh: 'เงื่อนไข: ฟรี ไม่เสียเงินและไม่เสียพลังงาน · ผ่านเควสห้องสมุดทันที',
            met: true,
            quickActions: [
              {
                id: 'lib-read',
                labelTh: 'อ่านหนังสือฟรี (+20 XP)',
                tone: 'primary',
                onTrigger: () => onRunCityAction(visitLibraryAction(cityState, 'read_focus', coins)),
              },
            ],
          },
          {
            id: 'research',
            titleTh: 'ช่วยงานวิจัยบรรณารักษ์',
            effectTh: `รับค่าตอบแทน +${resPay} เหรียญ · +30 Career XP · +20 Account XP`,
            conditionTh: inJail
              ? 'เงื่อนไข: ต้องไม่ถูกคุมขัง'
              : `เงื่อนไข: ใช้พลังงาน ${resEnergy} หน่วย (มี ${cityState.energy}/${maxEnergy})`,
            met: !inJail && cityState.energy >= resEnergy,
            quickActions: [
              {
                id: 'lib-res',
                labelTh: `ช่วยวิจัย (+${resPay})`,
                tone: 'secondary',
                disabled: inJail || cityState.energy < resEnergy,
                onTrigger: () => onRunCityAction(visitLibraryAction(cityState, 'research_task', coins)),
              },
            ],
          },
          {
            id: 'tutor',
            titleTh: 'ติวเตอร์อาสาช่วยเพื่อนนักเรียน',
            effectTh: 'รับ +130 เหรียญ · +10 แต้มบุญ · ความสุข +10%',
            conditionTh: `เงื่อนไข: ใช้พลังงาน ${tutEnergy} หน่วย และไม่ถูกคุมขัง`,
            met: !inJail && cityState.energy >= tutEnergy,
            quickActions: [
              {
                id: 'lib-tut',
                labelTh: 'เป็นติวเตอร์ (+130)',
                tone: 'secondary',
                disabled: inJail || cityState.energy < tutEnergy,
                onTrigger: () => onRunCityAction(visitLibraryAction(cityState, 'tutor_shift', coins)),
              },
            ],
          },
        ],
        deepActionLabelTh: 'เปิดหอสมุด & มุมวิจัยเต็มรูปแบบ',
      };
    }

    case 'school': {
      const attendedToday = (cityState.attendedSchoolDay || 0) === cityState.day;
      const prepEnergy = getWorkEnergyCost(cityState, 16);
      const clubEnergy = getWorkEnergyCost(cityState, 14);
      const clubCoin = cityState.careerId === 'teacher_mentor' ? 145 : 95;
      return {
        id: 'school',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ระดับอาชีพ', valueTh: `Lv.${cityState.careerLevel}` },
          { labelTh: 'ความสุข', valueTh: `${cityState.happiness}%` },
          { labelTh: 'เช็คชื่อวันนี้', valueTh: attendedToday ? 'เข้าเรียนแล้ว' : 'ยังไม่เข้า' },
        ],
        capabilities: [
          {
            id: 'school-attend',
            titleTh: attendedToday
              ? 'ทบทวนบทเรียนหลังเลิกคาบ (ฟรี)'
              : 'เช็คชื่อเข้าเรียนประจำวัน (+เบี้ยเลี้ยง 80 🪙)',
            effectTh: attendedToday
              ? 'เพิ่ม +18 Career XP · +16 Account XP · ความสุข +4'
              : 'รับเบี้ยเลี้ยง +80 เหรียญ · +35 Career XP · +25 Account XP · แต้มบุญ +4',
            conditionTh: inJail
              ? 'เงื่อนไข: ต้องไม่อยู่ในสถานะคุมขัง'
              : attendedToday
                ? 'เงื่อนไข: ทบทวนซ้ำได้ฟรีตลอดวัน'
                : 'เงื่อนไข: เข้าเรียนครั้งแรกของวันรับเบี้ยเลี้ยงนักเรียนทันที',
            met: !inJail,
            quickActions: [
              {
                id: 'sch-attend',
                labelTh: attendedToday ? 'ทบทวนฟรี (+18 XP)' : 'เข้าเรียน (+80 🪙)',
                tone: 'primary',
                disabled: inJail,
                onTrigger: () =>
                  onRunCityAction(
                    attendSchoolClassAction(cityState, 'attend_class', coins, careerAlignment)
                  ),
              },
            ],
          },
          {
            id: 'school-prep',
            titleTh: 'ติวเข้มเตรียมสอบ & ทำแบบฝึกหัดกลาง',
            effectTh: 'รับ +65 Career XP · +40 Account XP · ลดความเครียด -4',
            conditionTh: inJail
              ? 'เงื่อนไข: ต้องไม่อยู่ในสถานะคุมขัง'
              : `เงื่อนไข: ใช้พลังงาน ${prepEnergy} หน่วย (มี ${cityState.energy}/${maxEnergy})`,
            met: !inJail && cityState.energy >= prepEnergy,
            quickActions: [
              {
                id: 'sch-prep',
                labelTh: `ติวสอบ (-${prepEnergy} ⚡)`,
                tone: 'secondary',
                disabled: inJail || cityState.energy < prepEnergy,
                onTrigger: () =>
                  onRunCityAction(
                    attendSchoolClassAction(cityState, 'exam_prep', coins, careerAlignment)
                  ),
              },
              ...(onOpenCentralExamHub
                ? [
                    {
                      id: 'sch-exam-hub',
                      labelTh: 'คลังข้อสอบกลาง',
                      tone: 'amber' as const,
                      onTrigger: onOpenCentralExamHub,
                    },
                  ]
                : []),
            ],
          },
          {
            id: 'school-club',
            titleTh: 'กิจกรรมชมรม & จิตอาสาโรงเรียน',
            effectTh: `รับ +${clubCoin} เหรียญ · แต้มบุญ +8 · ความสุข +10%`,
            conditionTh: inJail
              ? 'เงื่อนไข: ต้องไม่อยู่ในสถานะคุมขัง'
              : `เงื่อนไข: ใช้พลังงาน ${clubEnergy} หน่วย`,
            met: !inJail && cityState.energy >= clubEnergy,
            quickActions: [
              {
                id: 'sch-club',
                labelTh: `ช่วยชมรม (+${clubCoin} 🪙)`,
                tone: 'secondary',
                disabled: inJail || cityState.energy < clubEnergy,
                onTrigger: () =>
                  onRunCityAction(
                    attendSchoolClassAction(cityState, 'club_activity', coins, careerAlignment)
                  ),
              },
              ...(onOpenCareerQuest
                ? [
                    {
                      id: 'sch-career-quest',
                      labelTh: 'ภารกิจอาชีพ AI',
                      tone: 'secondary' as const,
                      onTrigger: onOpenCareerQuest,
                    },
                  ]
                : []),
            ],
          },
        ],
        deepActionLabelTh: 'เปิดอาคารเรียน & กิจกรรมโรงเรียน',
        secondaryDeepAction: onOpenSchoolLandPlot
          ? {
              labelTh: 'ลานโรงเรียน Voxel 3D',
              onTrigger: onOpenSchoolLandPlot,
            }
          : onOpenCentralExamHub
            ? {
                labelTh: 'เปิดคลังข้อสอบกลาง',
                onTrigger: onOpenCentralExamHub,
              }
            : undefined,
      };
    }

    case 'police': {
      const patrolEnergy = getWorkEnergyCost(cityState, 22);
      const patrolPay = cityState.careerId === 'police_officer' ? 280 : 135;
      const finePerStar = cityState.careerId === 'police_officer' ? 120 : 180;
      const totalFine = Math.max(180, cityState.wantedLevel * finePerStar + cityState.jailDaysRemaining * 160);
      const hasBounty = cityState.wantedLevel > 0 || cityState.jailDaysRemaining > 0;
      void currentRole;

      return {
        id: 'police',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ดาวหมายจับ', valueTh: hasBounty ? `${cityState.wantedLevel} ★` : 'ขาวสะอาด' },
          { labelTh: 'ประวัติคดี', valueTh: `${cityState.criminalRecord} คดี` },
          { labelTh: 'สถานะคุมขัง', valueTh: inJail ? `ติดคุก ${cityState.jailDaysRemaining} วัน` : 'อิสระ' },
        ],
        capabilities: [
          {
            id: 'patrol',
            titleTh: 'ออกสายตรวจดูแลความปลอดภัยชุมชน',
            effectTh: `รับ +${patrolPay} เหรียญ (สายตำรวจได้ +280) · แต้มบุญ +6`,
            conditionTh: inJail
              ? `เงื่อนไข: กำลังติดคุก (เหลือ ${cityState.jailDaysRemaining} วัน) ต้องประกันตัวหรือรับโทษให้ครบก่อน`
              : `เงื่อนไข: ใช้พลังงาน ${patrolEnergy} หน่วย`,
            met: !inJail && cityState.energy >= patrolEnergy,
            quickActions: [
              {
                id: 'pol-patrol',
                labelTh: `ออกสายตรวจ (+${patrolPay})`,
                tone: 'primary',
                disabled: inJail || cityState.energy < patrolEnergy,
                onTrigger: () => onRunCityAction(performPoliceAction(cityState, 'patrol_shift', coins)),
              },
            ],
          },
          ...(hasBounty
            ? [
                {
                  id: 'bail',
                  titleTh: inJail ? 'ยื่นประกันตัวออกจากเรือนจำ / จ่ายค่าปรับ' : 'ชำระค่าปรับล้างดาวหมายจับ',
                  effectTh: 'ปลดล็อกสถานะติดคุกและล้างดาวหมายจับเป็น 0 ★ ทันที',
                  conditionTh: `เงื่อนไข: ค่าประกันตัว/ปรับ ${totalFine.toLocaleString()} เหรียญ (มี ${coins.toLocaleString()})`,
                  met: coins >= totalFine,
                  quickActions: [
                    {
                      id: 'pol-bail',
                      labelTh: inJail ? `จ่ายประกันตัว (-${totalFine})` : `จ่ายค่าปรับ (-${totalFine})`,
                      tone: 'danger' as const,
                      disabled: coins < totalFine,
                      onTrigger: () => onRunCityAction(performPoliceAction(cityState, 'pay_bail_or_fine', coins)),
                    },
                  ],
                },
              ]
            : []),
          {
            id: 'scam-thief-radar',
            titleTh: 'ศูนย์รับแจ้งภัย Scammer, โจร & ทลายบ่อนเถื่อน',
            effectTh: `รู้ทันกลโกงแล้ว ${cityState.scamsAvoidedCount || 0} ครั้ง · จับโจร ${cityState.thievesFendedCount || 0} ครั้ง`,
            conditionTh: 'เงื่อนไข: เปิดเรดาร์ Scammer, กลุ่มโจร และทางเข้าซอยมืดได้ทันที',
            met: true,
            quickActions: onOpenUnderworldLottery
              ? [
                  {
                    id: 'pol-security-hub',
                    labelTh: 'เรดาร์ Scammer & โจร',
                    tone: 'secondary',
                    onTrigger: () => onOpenUnderworldLottery('security'),
                  },
                  {
                    id: 'pol-underground-hub',
                    labelTh: 'บ่อนลับ & แจ้งเบาะแส',
                    tone: 'amber',
                    onTrigger: () => onOpenUnderworldLottery('underground'),
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เปิดสถานีตำรวจ เรือนจำ & ศูนย์แจ้งเหตุเต็มรูปแบบ',
      };
    }

    case 'shops': {
      const coffeeOwned = cityState.bag.herbal_coffee || 0;
      const bentoOwned = cityState.bag.bento_meal || 0;
      const coffeePrice = cityState.careerId === 'chef_cafe' ? Math.round(35 * 0.85) : 35;
      const bentoPrice = cityState.careerId === 'chef_cafe' ? Math.round(65 * 0.85) : 65;

      return {
        id: 'shops',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'พลังงานปัจจุบัน', valueTh: `${cityState.energy}/${maxEnergy}` },
          { labelTh: 'กาแฟในกระเป๋า', valueTh: `${coffeeOwned} แก้ว` },
          { labelTh: 'ข้าวกล่องในกระเป๋า', valueTh: `${bentoOwned} กล่อง` },
        ],
        capabilities: [
          {
            id: 'coffee',
            titleTh: `ซื้อ/ดื่มกาแฟสมุนไพรเย็น (${coffeePrice} เหรียญ)`,
            effectTh: 'ฟื้นพลังงานทันที +28 ⚡ · +2 HP · ความสุข +8% · ลดเครียด -6%',
            conditionTh: `เงื่อนไข: ราคา ${coffeePrice} เหรียญ (เชฟคาเฟ่ลด 15%) · กระเป๋ามี ${coffeeOwned} ชิ้น`,
            met: coins >= coffeePrice || coffeeOwned > 0,
            quickActions: [
              {
                id: 'buy-coffee',
                labelTh: `ซื้อ (-${coffeePrice})`,
                tone: 'primary',
                disabled: coins < coffeePrice,
                onTrigger: () => onRunCityAction(buyShopItem(cityState, 'herbal_coffee', 1, coins)),
              },
              ...(coffeeOwned > 0
                ? [
                    {
                      id: 'use-coffee',
                      labelTh: 'ดื่มจากกระเป๋า (+28 ⚡)',
                      tone: 'amber' as const,
                      onTrigger: () => onRunCityAction(useInventoryItem(cityState, 'herbal_coffee')),
                    },
                  ]
                : []),
            ],
          },
          {
            id: 'bento',
            titleTh: `ซื้อ/ทานข้าวกล่องสุขภาพ (${bentoPrice} เหรียญ)`,
            effectTh: 'ฟื้นพลังงาน +45 ⚡ · +10 HP · ความสุข +12% · ลดเครียด -10%',
            conditionTh: `เงื่อนไข: ราคา ${bentoPrice} เหรียญ · กระเป๋ามี ${bentoOwned} ชิ้น`,
            met: coins >= bentoPrice || bentoOwned > 0,
            quickActions: [
              {
                id: 'buy-bento',
                labelTh: `ซื้อ (-${bentoPrice})`,
                tone: 'secondary',
                disabled: coins < bentoPrice,
                onTrigger: () => onRunCityAction(buyShopItem(cityState, 'bento_meal', 1, coins)),
              },
              ...(bentoOwned > 0
                ? [
                    {
                      id: 'use-bento',
                      labelTh: 'ทานเลย (+45 ⚡)',
                      tone: 'amber' as const,
                      onTrigger: () => onRunCityAction(useInventoryItem(cityState, 'bento_meal')),
                    },
                  ]
                : []),
            ],
          },
          {
            id: 'meds-seeds',
            titleTh: 'ชุดยาสามัญ วิตามิน ช่อดอกไม้ & เมล็ดพันธุ์ฟาร์ม',
            effectTh: 'ซื้อยารักษาโรคเบา ของขวัญเพิ่มมิตรภาพ และเมล็ดพันธุ์ปลูกผัก 3D',
            conditionTh: 'เงื่อนไข: ใช้เหรียญเมืองซื้อได้ไม่จำกัดจำนวนรอบ',
            met: coins >= 35,
          },
        ],
        deepActionLabelTh: 'เข้าร้านค้าเต็มรูปแบบ (ยา ของขวัญ & เมล็ดพันธุ์)',
      };
    }

    case 'market': {
      const ricePrice = getCommodityCurrentPrice(cityState, 'jasmine_rice_sack');
      const goldPrice = getCommodityCurrentPrice(cityState, 'city_gold_bar');
      const ownedUnits = Object.values(cityState.commodityHoldings || {}).reduce((s, v) => s + (v || 0), 0);
      const isNightOpen = cityState.timeOfDay === 'evening' || cityState.timeOfDay === 'night';

      return {
        id: 'market',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ข้าวหอมมะลิวันนี้', valueTh: `${ricePrice} เหรียญ` },
          { labelTh: 'ทองคำเมืองวันนี้', valueTh: `${goldPrice} เหรียญ` },
          { labelTh: 'สินค้าถือครองรวม', valueTh: `${ownedUnits} หน่วย` },
        ],
        capabilities: [
          {
            id: 'commodities',
            titleTh: `ซื้อขายหุ้นโภคภัณฑ์ (${CITY_MARKET_COMMODITIES.length} รายการ)`,
            effectTh: 'ซื้อราคาต่ำ ขายราคาสูงเมื่อเปลี่ยนวัน (เกษตรกร/ประมง/เชฟได้โบนัสราคาขายเพิ่ม)',
            conditionTh: 'เงื่อนไข: กัปตันประมงขายฟรีค่าธรรมเนียม · สายอื่นหักค่าธรรมเนียมตลาด 4%',
            met: coins >= 100,
          },
          {
            id: 'farm-sell',
            titleTh: 'ขายผลผลิตจากฟาร์ม 3D ตามดีมานด์เมือง',
            effectTh: 'ราคาคูณความต้องการ 0.85× – 1.35× ตามวันและสภาพอากาศ',
            conditionTh: 'เงื่อนไข: ต้องมีผลผลิตหรือสินค้าแปรรูปในยุ้งฉางฟาร์ม',
            met: Object.values(farmState.barn || {}).some((n) => (n || 0) > 0),
          },
          {
            id: 'night-market',
            titleTh: 'ตลาดกลางคืน & สินค้าพิเศษประจำวัน',
            effectTh: isNightOpen
              ? 'ตลาดกลางคืนเปิดแล้ว! กดเปิดกระดานเพื่อเลือกซื้อสินค้าพิเศษ'
              : 'เปิดให้บริการช่วงเย็นและกลางคืน (สลับเวลาเมืองเพื่อเข้าชมได้ทันที)',
            conditionTh: isNightOpen
              ? 'เงื่อนไข: พร้อมเข้าชมสินค้าพิเศษช่วงกลางคืน'
              : 'เงื่อนไข: กดปุ่มสลับเวลาเพื่อเปิดบรรยากาศตลาดกลางคืน',
            met: isNightOpen,
            quickActions: !isNightOpen
              ? [
                  {
                    id: 'mkt-time',
                    labelTh: 'สลับช่วงเวลาเมือง',
                    tone: 'amber',
                    onTrigger: () => onRunCityAction(cycleCityTimeOfDay(cityState)),
                  },
                ]
              : undefined,
          },
          {
            id: 'lottery-underground',
            titleTh: 'แผงลอตเตอรี่เสี่ยงโชค & ซอยมืดหลังตลาด',
            effectTh: 'เลือกเลขเด็ดลุ้นรางวัลใหญ่สูงสุด +3,800🪙 หรือแอบลุ้นบ่อนใต้ดิน (ระวังตำรวจบุกจับ!)',
            conditionTh: `ถือสลากรอออกรางวัล ${(cityState.lotteryTickets || []).length} ใบ · ระวังโจรล้วงกระเป๋าในตลาด`,
            met: !inJail,
            quickActions: onOpenUnderworldLottery
              ? [
                  {
                    id: 'mkt-lotto',
                    labelTh: 'แผงลอตเตอรี่ (50🪙)',
                    tone: 'amber',
                    onTrigger: () => onOpenUnderworldLottery('lottery'),
                  },
                  {
                    id: 'mkt-underground',
                    labelTh: 'ซอยมืดบ่อนลับ',
                    tone: 'danger',
                    onTrigger: () => onOpenUnderworldLottery('underground'),
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เปิดกระดานราคาสินค้า & ซื้อขายทั้งหมด',
      };
    }

    case 'gardens': {
      const nextNeighbor = cityState.citizens.find((c) => !c.helpedToday) || cityState.citizens[0];
      const waterPay = cityState.careerId === 'smart_farmer' ? 65 : 45;
      const plantedCount = farmState.tiles.filter((t) => t.kind === 'crop').length;
      const unlockedPlots = farmState.tiles.filter((t) => t.unlocked).length;
      const farmLevel = Math.floor((farmState.farmXp || 0) / 100) + 1;

      return {
        id: 'gardens',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ระดับสวนของคุณ', valueTh: `Lv.${farmLevel}` },
          { labelTh: 'แปลงที่กำลังปลูก', valueTh: `${plantedCount}/${unlockedPlots} แปลง` },
          { labelTh: 'เพื่อนรอช่วยสวน', valueTh: `${cityState.citizens.filter((c) => !c.helpedToday).length} คน` },
        ],
        capabilities: [
          {
            id: 'plots-3d',
            titleTh: 'เข้าแปลงปลูกผัก 3D & บ่อปลา & โรงเรือนแปรรูป',
            effectTh: 'ปลูกข้าว มะม่วง สตรอว์เบอร์รี เลี้ยงปลา และแปรรูปสินค้าขายในตลาดเมือง',
            conditionTh: `เงื่อนไข: ใช้เมล็ดพันธุ์จากร้านค้าเมืองหรือร้านฟาร์ม · มี ${plantedCount} แปลงกำลังโต`,
            met: true,
            quickActions: [
              {
                id: 'open-plots',
                labelTh: 'เข้าแปลงปลูกผัก 3D',
                tone: 'primary',
                onTrigger: () => onOpenDeepDistrict({ gardenSubTab: 'plots' }),
              },
            ],
          },
          {
            id: 'neighbor-help',
            titleTh: nextNeighbor
              ? `ช่วยรดน้ำสวนเพื่อน (${nextNeighbor.nameTh})`
              : 'เยี่ยมสวนเพื่อนบ้านในชุมชน',
            effectTh: `รับน้ำใจทันที +${waterPay} เหรียญ · +10 มิตรภาพ · +6 แต้มบุญ · ฟรีไม่เสียพลังงาน`,
            conditionTh: nextNeighbor?.helpedToday
              ? 'เงื่อนไข: วันนี้ช่วยรดน้ำสวนเพื่อนครบทุกคนแล้ว (ขึ้นวันใหม่เพื่อรีเซ็ต)'
              : 'เงื่อนไข: ช่วยรดน้ำได้ฟรีวันละ 1 ครั้งต่อเพื่อน 1 คน',
            met: Boolean(nextNeighbor && !nextNeighbor.helpedToday),
            quickActions: nextNeighbor
              ? [
                  {
                    id: 'water-neighbor',
                    labelTh: nextNeighbor.helpedToday ? 'ช่วยครบแล้ว' : `ช่วยรดน้ำ (+${waterPay})`,
                    tone: 'secondary',
                    disabled: nextNeighbor.helpedToday,
                    onTrigger: () => onRunCityAction(visitCityGardenAction(cityState, nextNeighbor.id, 'water_help')),
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เข้าแปลงปลูกผัก & สวนฟาร์ม 3D',
        secondaryDeepAction: {
          labelTh: 'ดูสวนเพื่อนบ้านทั้งหมด',
          onTrigger: () => onOpenDeepDistrict({ gardenSubTab: 'neighbors' }),
        },
      };
    }

    case 'lifestyle': {
      const home = HOME_TIERS.find((h) => h.id === cityState.homeId) || HOME_TIERS[0];
      const vehicle = VEHICLE_TIERS.find((v) => v.id === cityState.vehicleId) || VEHICLE_TIERS[0];
      const pet = cityState.petId !== 'none' ? CITY_PETS.find((p) => p.id === cityState.petId) : null;

      return {
        id: 'lifestyle',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ที่พักปัจจุบัน', valueTh: home.nameTh },
          { labelTh: 'พาหนะ', valueTh: vehicle.nameTh },
          { labelTh: 'อสังหาฯ ให้เช่า', valueTh: `${(cityState.ownedProperties || []).length}/4 แห่ง` },
        ],
        capabilities: [
          {
            id: 'home-ev',
            titleTh: 'อัปเกรดบ้านพัก & ยานพาหนะไฟฟ้า EV',
            effectTh: 'บ้านระดับสูงเพิ่ม Max Energy สูงสุด 150 · รถ EV ประหยัดพลังงานทำงานถึง 35%',
            conditionTh: 'เงื่อนไข: คอนโด 650 เหรียญ · จักรยานไฟฟ้า 320 เหรียญ · อาคารบนเกาะปรับรูปทรงตามระดับบ้าน!',
            met: coins >= 320,
          },
          {
            id: 'realestate',
            titleTh: 'ลงทุนอสังหาริมทรัพย์ & แต่งบ้าน',
            effectTh: 'ซื้อแผงอาหาร ตึกแถว อพาร์ตเมนต์ หรือสถานี EV เพื่อรับค่าเช่าอัตโนมัติทุกวัน (+85 ถึง +840/วัน)',
            conditionTh: 'เงื่อนไข: เริ่มต้นลงทุน 550 เหรียญ (หรือเฟอร์นิเจอร์ 280 เหรียญ)',
            met: coins >= 280,
          },
          {
            id: 'pet',
            titleTh: pet ? `เล่นกับสัตว์เลี้ยงคู่ใจ (${pet.nameTh})` : 'รับเลี้ยงสัตว์เลี้ยงคู่ใจ (แมว/ชิบะ/ปลาคาร์ฟ/นกฮูก)',
            effectTh: pet
              ? `ฟื้นพลังงาน +10 ⚡ · ลดเครียด -14% · เหรียญนำโชค +${pet.dailyWorkBonusCoins} เหรียญ`
              : 'เพิ่ม Max Energy ถาวร +6 ถึง +18 และเล่นรับเหรียญนำโชคฟรีทุกวัน',
            conditionTh: pet
              ? cityState.petInteractedToday
                ? 'เงื่อนไข: เล่นกับสัตว์เลี้ยงวันนี้แล้ว (รีเซ็ตวันถัดไป)'
                : 'เงื่อนไข: ฟรี! เล่นได้วันละ 1 ครั้ง'
              : 'เงื่อนไข: ค่าดูแลเริ่มต้น 420 เหรียญ',
            met: pet ? !cityState.petInteractedToday : coins >= 420,
            quickActions: pet
              ? [
                  {
                    id: 'play-pet',
                    labelTh: cityState.petInteractedToday ? 'เล่นแล้ววันนี้' : `เล่นกับ ${pet.nameTh}`,
                    tone: 'primary',
                    disabled: cityState.petInteractedToday,
                    onTrigger: () => onRunCityAction(interactWithCityPet(cityState)),
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เปิดโชว์รูมบ้าน รถ EV อสังหาฯ & สัตว์เลี้ยง',
      };
    }

    case 'community': {
      return {
        id: 'community',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'ชาวเมือง & เพื่อน', valueTh: `${cityState.citizens.length} คน` },
          { labelTh: 'เหรียญตราที่รับ', valueTh: `${(cityState.claimedAchievements || []).length}/5` },
          { labelTh: 'แต้มบุญ', valueTh: `${cityState.karmaPoints}` },
        ],
        capabilities: [
          {
            id: 'leaderboard',
            titleTh: 'อันดับเศรษฐีห้องเรียน & เยี่ยมบ้านเพื่อน',
            effectTh: 'จัดอันดับมูลค่าสุทธิของทุกคนในโรงเรียน และส่งของขวัญ 50 เหรียญรับแต้มดี & XP',
            conditionTh: 'เงื่อนไข: อัปเดตอัตโนมัติจากเงินสด เงินฝาก หุ้น อสังหาฯ และบริษัท',
            met: true,
          },
          {
            id: 'p2p',
            titleTh: 'ตลาด P2P ซื้อขายระหว่างนักเรียน',
            effectTh: 'ลงประกาศขายสินค้า/บริการให้เพื่อนร่วมโรงเรียนซื้อได้จริงด้วยเหรียญเมือง',
            conditionTh: 'เงื่อนไข: ตั้งราคาได้ 10 – 10,000 เหรียญ · ซื้อรายการตัวเองไม่ได้',
            met: true,
          },
          {
            id: 'coop-ach',
            titleTh: 'ภารกิจร่วมใจโรงเรียน & เหรียญตราความสำเร็จ',
            effectTh: 'สมทบทุน 30 เหรียญช่วยโครงการโรงเรียน และรับรางวัลเหรียญ + Gems จากเหรียญตรา',
            conditionTh: 'เงื่อนไข: เคลมรางวัลทันทีเมื่อผ่านเป้าหมาย เช่น Credit ≥ 700 หรือมีอสังหาฯ',
            met: true,
          },
        ],
        deepActionLabelTh: 'เปิดจัตุรัสชุมชน อันดับเมือง & ตลาด P2P',
      };
    }

    case 'arcade': {
      return {
        id: 'arcade',
        nameTh: lm.nameTh,
        subtitleTh: lm.subtitleTh,
        accentHex: lm.accentHex,
        summaryMetrics: [
          { labelTh: 'โหมดเกมทั้งหมด', valueTh: `${arcadeCount} มินิเกม` },
          { labelTh: 'Gems ของคุณ', valueTh: `${playerGems} Gems` },
          { labelTh: 'โบนัสเข้าชม', valueTh: 'รับ EXP & Gems' },
        ],
        capabilities: [
          {
            id: 'live-arena',
            titleTh: 'ห้องแข่งสดทั้งห้องเรียน (6-Digit PIN) & บอสเรด',
            effectTh: 'แข่งตอบคำถามแบบเรียลไทม์พร้อมเพื่อนหรือร่วมปราบบอสรับ EXP & Gems',
            conditionTh: 'เงื่อนไข: เข้าร่วมได้ฟรี ไม่จำกัดพลังงาน และซิงค์คะแนนเข้าลีดเดอร์บอร์ดโรงเรียน',
            met: true,
            quickActions: [
              ...(isLiveRoomEnabled && onLaunchArcadeSubTab
                ? [
                    {
                      id: 'arc-live',
                      labelTh: 'ห้องแข่งสด PIN',
                      tone: 'primary' as const,
                      onTrigger: () => onLaunchArcadeSubTab('live_room'),
                    },
                  ]
                : []),
              ...(isBossRaidEnabled && onOpenBossRaid
                ? [
                    {
                      id: 'arc-boss',
                      labelTh: 'ศึกบอสเรด',
                      tone: 'amber' as const,
                      onTrigger: () => onOpenBossRaid(),
                    },
                  ]
                : []),
            ],
          },
          {
            id: 'arcade-modes',
            titleTh: 'มินิเกมไว & 3D Battle Royale & Subject Labs',
            effectTh: 'Meteor Blaster, Match, Word Builder, ChronoSort, 1v1 Duel และแล็บวิทยาศาสตร์',
            conditionTh: 'เงื่อนไข: เล่นจบแต่ละรอบรับ EXP อัปเลเวลและทำภารกิจรับ Gems รายวัน',
            met: true,
            quickActions: onLaunchArcadeSubTab
              ? [
                  {
                    id: 'arc-royale',
                    labelTh: '3D Battle Royale',
                    tone: 'secondary',
                    onTrigger: () => onLaunchArcadeSubTab('battle_royale_3d'),
                  },
                  {
                    id: 'arc-labs',
                    labelTh: 'Subject Labs',
                    tone: 'secondary',
                    onTrigger: () => onLaunchArcadeSubTab('subject_labs'),
                  },
                ]
              : undefined,
          },
        ],
        deepActionLabelTh: 'เปิดท่าเรือ GeminArcade เต็มรูปแบบ',
        secondaryDeepAction: {
          labelTh: 'เปิดศูนย์เกมส์ทั้งหมด',
          onTrigger: onOpenArcadeFull,
        },
      };
    }
    }
  })();

  const workplaceShiftEnergy = getWorkEnergyCost(cityState, career.energyCost);
  const matchesCareerWorkplace =
    Boolean(onOpenJobMiniGame) &&
    landmarkId !== 'job_board' &&
    career.specialtyDistrict === landmarkId;

  const finalCapabilities = matchesCareerWorkplace
    ? [
        {
          id: 'workplace-career-minigame',
          titleTh: `เข้ากะประจำย่าน: ${career.nameTh}`,
          effectTh: `รับเงินเดือน ${career.baseSalary}+ เหรียญ${isCareerAligned ? ' (+20% ตรงสาย AI)' : ''} หรือเล่นมินิเกมเข้ากะรับโบนัส ×1.8`,
          conditionTh: inJail
            ? `เงื่อนไข: ติดคุกอยู่ (เหลือ ${cityState.jailDaysRemaining} วัน) ต้องเคลียร์สถานะก่อน`
            : `เงื่อนไข: ใช้พลังงาน ${workplaceShiftEnergy} หน่วย (มินิเกมใช้ขั้นต่ำ 12 ⚡)`,
          met: !inJail && cityState.energy >= 12,
          quickActions: [
            {
              id: 'wp-quick-mini',
              labelTh: 'มินิเกมเข้ากะ (×1.8)',
              tone: 'amber' as const,
              disabled: inJail || cityState.energy < 12,
              onTrigger: () => onOpenJobMiniGame?.(),
            },
            {
              id: 'wp-quick-shift',
              labelTh: `เข้ากะด่วน (-${workplaceShiftEnergy} ⚡)`,
              tone: 'primary' as const,
              disabled: inJail || cityState.energy < workplaceShiftEnergy,
              onTrigger: () => onRunCityAction(workCareerShift(cityState, coins, careerAlignment)),
            },
          ],
        },
        ...spec.capabilities,
      ]
    : spec.capabilities;

  return {
    ...spec,
    capabilities: finalCapabilities,
    bannerImageUrl,
  };
}
