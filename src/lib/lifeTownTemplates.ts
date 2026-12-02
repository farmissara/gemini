import type {
  CityActionResult,
  CityDailyQuestDef,
  CityDistrictId,
  LifeCityCareerDef,
  LifeCityState,
} from './lifeCityEngine';
import type {
  IslandLandmarkDef,
  IslandLandmarkId,
  IslandZoneId,
} from '../components/games/geminisland/islandProceduralAssets';
import type {
  LandmarkCapabilityItem,
  LandmarkInspectorSpec,
} from '../components/games/geminisland/islandLandmarkSpecs';

export type TownRenderMode = '3d' | '2d_lite';
export type TownQualityMode = 'high' | 'eco';

export interface CityBuildingCapabilityTemplate {
  id: string;
  titleTh: string;
  effectTh: string;
  conditionTh: string | ((ctx: { cityState: LifeCityState; coins: number }) => string);
  isMet: (ctx: { cityState: LifeCityState; coins: number }) => boolean;
  quickAction?: {
    id: string;
    labelTh: string;
    tone?: 'primary' | 'secondary' | 'amber' | 'danger';
    isDisabled?: (ctx: { cityState: LifeCityState; coins: number }) => boolean;
    execute: (ctx: { cityState: LifeCityState; coins: number }) => CityActionResult;
  };
}

/**
 * แม่แบบสำหรับเพิ่ม "อาคาร / สถานที่ใหม่" ในเมือง LifeTown (รองรับทั้งโหมด 3D และ 2D Lite)
 */
export interface CityBuildingTemplate {
  id: string;
  /** ย่านในเมือง (เช่น 'community', 'shops', 'library', 'bank') */
  districtId: Exclude<CityDistrictId, 'overview' | 'city_hall'>;
  zone: IslandZoneId;
  nameTh: string;
  shortNameTh: string;
  subtitleTh: string;
  accentHex: string;
  x: number;
  z: number;
  enterX?: number;
  enterZ?: number;
  triggerRadius?: number;
  bannerImageUrl?: string;
  deepActionLabelTh?: string;
  capabilities: CityBuildingCapabilityTemplate[];
}

/**
 * แม่แบบสำหรับเพิ่ม "อาชีพใหม่" อย่างรวดเร็ว (กรอกเฉพาะข้อมูลหลัก ค่ามาตรฐานอื่นถูกเติมให้อัตโนมัติ)
 */
export interface CityCareerTemplate {
  id: string;
  nameTh: string;
  nameEn: string;
  categoryTh: string;
  jobSector: LifeCityCareerDef['jobSector'];
  workplaceNameTh: string;
  baseSalary: number;
  signingBonusCoins?: number;
  energyCost?: number;
  stressGain?: number;
  specialtyDistrict: CityDistrictId;
  requirementTh?: string;
  minCreditScore?: number;
  requiresCleanRecord?: boolean;
  perkTh: string;
  perkEn?: string;
  accentColor?: string;
}

/**
 * แม่แบบสำหรับเพิ่ม "ภารกิจรายวันใหม่" โดยไม่ต้องไปแก้ switch-case ใน lifeCityEngine.ts
 */
export interface CityQuestTemplate {
  id: string;
  titleTh: string;
  titleEn?: string;
  descTh: string;
  targetDistrict: Exclude<CityDistrictId, 'overview'>;
  target: number;
  rewardCoins: number;
  rewardXp: number;
  rewardGems?: number;
  evaluateProgress: (state: LifeCityState) => number;
}

const customBuildings = new Map<string, CityBuildingTemplate>();
const customCareers = new Map<string, LifeCityCareerDef>();
const customQuests = new Map<string, CityQuestTemplate>();

/**
 * สร้างคำจำกัดความอาคารใหม่พร้อมค่าเริ่มต้นที่ปลอดภัย
 */
export function defineBuildingTemplate(input: CityBuildingTemplate): CityBuildingTemplate {
  return {
    ...input,
    enterX: input.enterX ?? input.x,
    enterZ: input.enterZ ?? input.z + 4,
    triggerRadius: input.triggerRadius ?? 6.8,
    deepActionLabelTh: input.deepActionLabelTh ?? `เปิดระบบ ${input.shortNameTh}`,
  };
}

/**
 * สร้างอาชีพใหม่พร้อมค่าเริ่มต้นมาตรฐาน (Salary / Energy / Stress / Accent)
 */
export function defineCareerTemplate(input: CityCareerTemplate): LifeCityCareerDef {
  return {
    id: input.id as LifeCityCareerDef['id'],
    nameTh: input.nameTh,
    nameEn: input.nameEn,
    categoryTh: input.categoryTh,
    jobSector: input.jobSector,
    workplaceNameTh: input.workplaceNameTh,
    baseSalary: input.baseSalary,
    signingBonusCoins: input.signingBonusCoins ?? Math.round(input.baseSalary * 0.45),
    energyCost: input.energyCost ?? 24,
    stressGain: input.stressGain ?? 12,
    specialtyDistrict: input.specialtyDistrict,
    requirementTh: input.requirementTh ?? 'เปิดรับสมัครทั่วไป',
    minCreditScore: input.minCreditScore,
    requiresCleanRecord: input.requiresCleanRecord,
    perkTh: input.perkTh,
    perkEn: input.perkEn ?? input.perkTh,
    accentColor: input.accentColor ?? '#0284c7',
  };
}

/**
 * สร้างภารกิจรายวันใหม่แบบ self-contained (ผูกฟังก์ชันคำนวณความคืบหน้าไว้ในตัว)
 */
export function defineQuestTemplate(input: CityQuestTemplate): CityQuestTemplate {
  return {
    ...input,
    titleEn: input.titleEn ?? input.titleTh,
    rewardGems: input.rewardGems ?? 0,
    target: Math.max(1, input.target),
  };
}

export function registerCustomBuildingTemplate(template: CityBuildingTemplate): CityBuildingTemplate {
  const normalized = defineBuildingTemplate(template);
  customBuildings.set(normalized.id, normalized);
  return normalized;
}

export function registerCustomCareerTemplate(template: CityCareerTemplate): LifeCityCareerDef {
  const normalized = defineCareerTemplate(template);
  customCareers.set(normalized.id, normalized);
  return normalized;
}

export function registerCustomQuestTemplate(template: CityQuestTemplate): CityQuestTemplate {
  const normalized = defineQuestTemplate(template);
  customQuests.set(normalized.id, normalized);
  return normalized;
}

export function clearCustomCityTemplatesForTest(): void {
  customBuildings.clear();
  customCareers.clear();
  customQuests.clear();
}

export function getRegisteredBuildingTemplates(): CityBuildingTemplate[] {
  return Array.from(customBuildings.values());
}

export function getMergedLandmarks(baseLandmarks: IslandLandmarkDef[]): IslandLandmarkDef[] {
  if (customBuildings.size === 0) return baseLandmarks;
  const existingIds = new Set<string>(baseLandmarks.map((l) => l.id));
  const extra: IslandLandmarkDef[] = [];
  for (const b of customBuildings.values()) {
    if (existingIds.has(b.id) || existingIds.has(b.districtId)) continue;
    extra.push({
      id: b.districtId as IslandLandmarkId,
      zone: b.zone,
      nameTh: b.nameTh,
      shortNameTh: b.shortNameTh,
      subtitleTh: b.subtitleTh,
      accentHex: b.accentHex,
      x: b.x,
      z: b.z,
      enterX: b.enterX ?? b.x,
      enterZ: b.enterZ ?? b.z + 4,
      triggerRadius: b.triggerRadius ?? 6.8,
    });
  }
  return [...baseLandmarks, ...extra];
}

export function getMergedCareers(baseCareers: LifeCityCareerDef[]): LifeCityCareerDef[] {
  if (customCareers.size === 0) return baseCareers;
  const map = new Map<string, LifeCityCareerDef>(baseCareers.map((c) => [c.id, c]));
  for (const [id, career] of customCareers) {
    map.set(id, career);
  }
  return Array.from(map.values());
}

export function getMergedDailyQuests(baseQuests: CityDailyQuestDef[]): CityDailyQuestDef[] {
  if (customQuests.size === 0) return baseQuests;
  const map = new Map<string, CityDailyQuestDef>(baseQuests.map((q) => [q.id, q]));
  for (const q of customQuests.values()) {
    map.set(q.id, {
      id: q.id as CityDailyQuestDef['id'],
      titleTh: q.titleTh,
      titleEn: q.titleEn || q.titleTh,
      descTh: q.descTh,
      targetDistrict: q.targetDistrict,
      target: q.target,
      rewardCoins: q.rewardCoins,
      rewardXp: q.rewardXp,
      rewardGems: q.rewardGems ?? 0,
    });
  }
  return Array.from(map.values());
}

export function evaluateDailyQuestProgress(
  state: LifeCityState,
  questId: string,
  baseEvaluator: (state: LifeCityState, questId: CityDailyQuestDef['id']) => number
): number {
  const custom = customQuests.get(questId);
  if (custom) {
    return Math.min(custom.target, Math.max(0, custom.evaluateProgress(state)));
  }
  return baseEvaluator(state, questId as CityDailyQuestDef['id']);
}

export function buildInspectorSpecFromTemplate(
  template: CityBuildingTemplate,
  ctx: {
    cityState: LifeCityState;
    coins: number;
    onRunCityAction: (res: CityActionResult) => void;
  }
): LandmarkInspectorSpec {
  const capabilities: LandmarkCapabilityItem[] = template.capabilities.map((cap) => {
    const condText =
      typeof cap.conditionTh === 'function' ? cap.conditionTh(ctx) : cap.conditionTh;
    const met = cap.isMet(ctx);
    return {
      id: cap.id,
      titleTh: cap.titleTh,
      effectTh: cap.effectTh,
      conditionTh: condText,
      met,
      quickActions: cap.quickAction
        ? [
            {
              id: cap.quickAction.id,
              labelTh: cap.quickAction.labelTh,
              tone: cap.quickAction.tone ?? 'primary',
              disabled: cap.quickAction.isDisabled
                ? cap.quickAction.isDisabled(ctx)
                : !met,
              onTrigger: () => ctx.onRunCityAction(cap.quickAction!.execute(ctx)),
            },
          ]
        : undefined,
    };
  });

  return {
    id: template.districtId as IslandLandmarkId,
    nameTh: template.nameTh,
    subtitleTh: template.subtitleTh,
    accentHex: template.accentHex,
    bannerImageUrl: template.bannerImageUrl,
    summaryMetrics: [
      { labelTh: 'โซน', valueTh: template.zone },
      { labelTh: 'เงินในกระเป๋า', valueTh: `${ctx.coins.toLocaleString()} เหรียญ` },
    ],
    capabilities,
    deepActionLabelTh: template.deepActionLabelTh || `เข้า ${template.shortNameTh}`,
  };
}

/**
 * คำนวณค่าเริ่มต้นของโหมด 3D / 2D Lite และระดับกราฟิกให้เหมาะกับอุปกรณ์มือถืออัตโนมัติ
 */
export function detectRecommendedQualityMode(caps?: {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  isTouch?: boolean;
  viewportMinSide?: number;
}): TownQualityMode {
  const cores =
    caps?.hardwareConcurrency ??
    (typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 8 : 8);
  const mem =
    caps?.deviceMemory ??
    (typeof navigator !== 'undefined'
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8)
      : 8);
  const isTouch =
    caps?.isTouch ??
    (typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches);
  const minSide =
    caps?.viewportMinSide ??
    (typeof window !== 'undefined' ? Math.min(window.innerWidth, window.innerHeight) : 1024);

  if (cores > 0 && cores <= 4) return 'eco';
  if (mem > 0 && mem <= 4) return 'eco';
  if (isTouch && minSide <= 460) return 'eco';
  return 'high';
}

export function computeMobileRendererSettings(opts: {
  qualityMode: TownQualityMode;
  isTouchDevice: boolean;
  isSoftwareGl: boolean;
  devicePixelRatio: number;
}): {
  pixelRatio: number;
  enableShadows: boolean;
  enablePostProcessing: boolean;
  maxAnisotropy: number;
} {
  const dpr = Math.max(1, opts.devicePixelRatio || 1);
  if (opts.isSoftwareGl || opts.qualityMode === 'eco') {
    return {
      pixelRatio: 1,
      enableShadows: false,
      enablePostProcessing: false,
      maxAnisotropy: 1,
    };
  }
  return {
    pixelRatio: opts.isTouchDevice ? Math.min(dpr, 1.5) : Math.min(dpr, 2),
    enableShadows: true,
    enablePostProcessing: true,
    maxAnisotropy: opts.isTouchDevice ? 4 : 8,
  };
}

/* ============================================================================
 * ตัวอย่างแม่แบบสำเร็จรูป (Copy-Paste เพื่อต่อยอดอาคาร / อาชีพ / ภารกิจใหม่ได้ทันที)
 * ============================================================================
 *
 * 1) เพิ่มอาคารใหม่:
 *    registerCustomBuildingTemplate({
 *      id: 'innovation_hub',
 *      districtId: 'library', // หรือ districtId ของอาคารนั้น
 *      zone: 'business',
 *      nameTh: 'ศูนย์นวัตกรรม & หุ่นยนต์',
 *      shortNameTh: 'ศูนย์นวัตกรรม',
 *      subtitleTh: 'ทำโปรเจกต์ AI และรับโบนัสทักษะดิจิทัล',
 *      accentHex: '#06b6d4',
 *      x: 24,
 *      z: 18,
 *      capabilities: [...],
 *    });
 *
 * 2) เพิ่มอาชีพใหม่:
 *    registerCustomCareerTemplate({
 *      id: 'robotics_engineer',
 *      nameTh: 'วิศวกรหุ่นยนต์โรงเรียน',
 *      nameEn: 'Robotics Engineer',
 *      categoryTh: 'เทคโนโลยี & นวัตกรรม',
 *      jobSector: 'business_tech',
 *      workplaceNameTh: 'ห้องปฏิบัติการหุ่นยนต์',
 *      baseSalary: 230,
 *      specialtyDistrict: 'library',
 *      perkTh: 'โบนัส +20% เมื่อทำภารกิจสายวิทย์-เทคโนโลยี',
 *    });
 *
 * 3) เพิ่มภารกิจใหม่:
 *    registerCustomQuestTemplate({
 *      id: 'volunteer_3_litter',
 *      titleTh: 'จิตอาสาเก็บขยะ 3 จุด',
 *      descTh: 'ช่วยรักษาความสะอาดรอบเมือง LifeTown',
 *      targetDistrict: 'community',
 *      target: 3,
 *      rewardCoins: 120,
 *      rewardXp: 35,
 *      rewardGems: 1,
 *      evaluateProgress: (s) => (s.collectedLitterIds || []).length,
 *    });
 */
export const LIFETOWN_EXTENSION_EXAMPLES = {
  buildingExample: defineBuildingTemplate({
    id: 'template_innovation_hub',
    districtId: 'library',
    zone: 'business',
    nameTh: 'ศูนย์นวัตกรรม & หุ่นยนต์ (แม่แบบ)',
    shortNameTh: 'ศูนย์นวัตกรรม',
    subtitleTh: 'แม่แบบตัวอย่างสำหรับต่อยอดอาคารใหม่ใน LifeTown',
    accentHex: '#06b6d4',
    x: 24,
    z: 18,
    capabilities: [
      {
        id: 'prototype_sprint',
        titleTh: 'ทดลองสร้างสิ่งประดิษฐ์',
        effectTh: 'รับรางวัลเหรียญและ XP เมื่อพลังงานเพียงพอ',
        conditionTh: ({ cityState }) =>
          cityState.energy >= 15
            ? 'เงื่อนไข: ใช้พลังงาน 15 หน่วย'
            : 'พลังงานไม่พอ (ต้องการ 15 หน่วย)',
        isMet: ({ cityState }) => cityState.energy >= 15,
        quickAction: {
          id: 'run_sprint',
          labelTh: 'เริ่มโปรเจกต์ (+100🪙)',
          tone: 'primary',
          execute: ({ cityState }) => ({
            ok: true,
            coinDelta: 100,
            xpGain: 20,
            messageTh: 'สร้างโปรเจกต์นวัตกรรมสำเร็จ (+100🪙)',
            state: {
              ...cityState,
              energy: Math.max(0, cityState.energy - 15),
            },
          }),
        },
      },
    ],
  }),
  careerExample: defineCareerTemplate({
    id: 'template_robotics_engineer',
    nameTh: 'วิศวกรหุ่นยนต์ (แม่แบบ)',
    nameEn: 'Robotics Engineer',
    categoryTh: 'เทคโนโลยี & นวัตกรรม',
    jobSector: 'business_tech',
    workplaceNameTh: 'ศูนย์นวัตกรรมโรงเรียน',
    baseSalary: 230,
    specialtyDistrict: 'library',
    perkTh: 'โบนัสงานสายเทคโนโลยี +20%',
  }),
  questExample: defineQuestTemplate({
    id: 'template_volunteer_cleanup',
    titleTh: 'จิตอาสารักษ์เมือง (แม่แบบ)',
    descTh: 'เก็บขยะบนเกาะหรือช่วยดูแลสิ่งแวดล้อมอย่างน้อย 2 จุด',
    targetDistrict: 'community',
    target: 2,
    rewardCoins: 100,
    rewardXp: 30,
    rewardGems: 1,
    evaluateProgress: (state) => (state.collectedLitterIds || []).length,
  }),
};
