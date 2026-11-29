import type { CareerProfile, StudentCareerQuestState } from '../types';
import type { LifeCityCareerId } from './lifeCityEngine';
import type { CareerPathId } from './schoolFarmEngine';
import { POPULAR_CAREERS } from '../data/careerQuestData';
import { readLocalCareerQuestState, saveStudentCareerQuest } from './careerQuestStore';

export const CAREER_QUEST_UPDATED_EVENT = 'baanpakkru:career-quest-updated';

export const CITY_CAREER_ALIGN_SALARY_BONUS_PCT = 20;
export const FARM_CAREER_ALIGN_ORDER_BONUS_PCT = 15;

export interface CareerGameAlignment {
  career: CareerProfile;
  cityCareerIds: LifeCityCareerId[];
  farmCareerIds: CareerPathId[];
  citySalaryBonusPct: number;
  farmOrderBonusPct: number;
  synergyQuestTitleTh: string;
  synergyQuestDescTh: string;
  readinessPercent: number;
  careerExp: number;
}

export function resolveCareerProfileFromQuestState(
  questState: StudentCareerQuestState | null | undefined
): CareerProfile | null {
  if (!questState?.activeCareerId) return null;
  return (
    questState.pinnedCareers.find((c) => c.id === questState.activeCareerId) ||
    POPULAR_CAREERS.find((c) => c.id === questState.activeCareerId) ||
    null
  );
}

export function mapCareerProfileToGameCareers(career: CareerProfile): {
  cityCareerIds: LifeCityCareerId[];
  farmCareerIds: CareerPathId[];
} {
  const titleHay = `${career.titleTh} ${career.titleEn}`.toLowerCase();

  // Keyword overrides so custom AI-analyzed careers match the closest City & Farm paths accurately
  if (/(ตำรวจ|ทหาร|อัยการ|ผู้พิพากษา|นิติ|ทนาย|police|law|detective)/.test(titleHay)) {
    return {
      cityCareerIds: ['police_officer', 'civic_creator'],
      farmCareerIds: ['agri_farmer', 'digital_merchant'],
    };
  }
  if (/(ธนาคาร|การเงิน|บัญชี|เศรษฐศาสต|นักลงทุน|finance|bank|account|econom)/.test(titleHay)) {
    return {
      cityCareerIds: ['banker_finance', 'business_ceo'],
      farmCareerIds: ['digital_merchant'],
    };
  }
  if (/(สัตวแพทย์|สัตว์|vet|animal)/.test(titleHay)) {
    return {
      cityCareerIds: ['doctor_medic', 'smart_farmer'],
      farmCareerIds: ['agri_farmer', 'herbal_wellness'],
    };
  }
  if (/(เกษตร|พืช|ฟาร์ม|สิ่งแวดล้อม|agri|farm|ecology)/.test(titleHay)) {
    return {
      cityCareerIds: ['smart_farmer', 'fishery_captain'],
      farmCareerIds: ['agri_farmer', 'herbal_wellness'],
    };
  }
  if (/(ประมง|ทะเล|เดินเรือ|โลจิสติก|fishery|marine|logistic)/.test(titleHay)) {
    return {
      cityCareerIds: ['fishery_captain', 'business_ceo'],
      farmCareerIds: ['fishery_master', 'digital_merchant'],
    };
  }
  if (/(สมุนไพร|สปา|โภชนา|เภสัช|herb|pharma|wellness)/.test(titleHay)) {
    return {
      cityCareerIds: ['doctor_medic', 'chef_cafe'],
      farmCareerIds: ['herbal_wellness'],
    };
  }

  switch (career.id) {
    case 'career-doctor':
      return { cityCareerIds: ['doctor_medic'], farmCareerIds: ['herbal_wellness'] };
    case 'career-vet':
      return { cityCareerIds: ['doctor_medic', 'smart_farmer'], farmCareerIds: ['agri_farmer', 'herbal_wellness'] };
    case 'career-programmer':
    case 'career-engineer':
      return { cityCareerIds: ['software_dev', 'business_ceo'], farmCareerIds: ['digital_merchant', 'agri_farmer'] };
    case 'career-teacher':
      return { cityCareerIds: ['civic_creator'], farmCareerIds: ['agri_farmer', 'artisan_maker'] };
    case 'career-designer':
      return { cityCareerIds: ['artisan_craft', 'civic_creator'], farmCareerIds: ['artisan_maker', 'digital_merchant'] };
    case 'career-chef':
      return { cityCareerIds: ['chef_cafe', 'fishery_captain'], farmCareerIds: ['chef_barista', 'fishery_master'] };
    case 'career-business':
      return { cityCareerIds: ['business_ceo', 'banker_finance'], farmCareerIds: ['digital_merchant'] };
    case 'career-pilot':
      return { cityCareerIds: ['police_officer', 'software_dev'], farmCareerIds: ['digital_merchant', 'fishery_master'] };
    default:
      break;
  }

  switch (career.category) {
    case 'medical':
      return { cityCareerIds: ['doctor_medic'], farmCareerIds: ['herbal_wellness'] };
    case 'tech':
    case 'science':
      return { cityCareerIds: ['software_dev', 'business_ceo'], farmCareerIds: ['digital_merchant', 'agri_farmer'] };
    case 'education':
    case 'social':
      return { cityCareerIds: ['civic_creator', 'police_officer'], farmCareerIds: ['agri_farmer', 'artisan_maker'] };
    case 'creative':
      return { cityCareerIds: ['artisan_craft', 'civic_creator'], farmCareerIds: ['artisan_maker', 'digital_merchant'] };
    case 'culinary':
      return { cityCareerIds: ['chef_cafe', 'fishery_captain'], farmCareerIds: ['chef_barista', 'fishery_master'] };
    case 'business':
      return { cityCareerIds: ['business_ceo', 'banker_finance'], farmCareerIds: ['digital_merchant'] };
    case 'aviation':
      return { cityCareerIds: ['police_officer', 'software_dev'], farmCareerIds: ['digital_merchant', 'fishery_master'] };
    default:
      return { cityCareerIds: ['civic_creator'], farmCareerIds: ['agri_farmer'] };
  }
}

export function getCareerGameAlignmentForUser(
  schoolId: string,
  userId: string
): CareerGameAlignment | null {
  if (!schoolId || !userId) return null;
  const questState = readLocalCareerQuestState(schoolId, userId);
  const career = resolveCareerProfileFromQuestState(questState);
  if (!career || !questState) return null;

  const { cityCareerIds, farmCareerIds } = mapCareerProfileToGameCareers(career);
  return {
    career,
    cityCareerIds,
    farmCareerIds,
    citySalaryBonusPct: CITY_CAREER_ALIGN_SALARY_BONUS_PCT,
    farmOrderBonusPct: FARM_CAREER_ALIGN_ORDER_BONUS_PCT,
    synergyQuestTitleTh: `ภารกิจตรงสาย "${career.titleTh}"`,
    synergyQuestDescTh: `เลือกอาชีพที่ตรงกับเป้าหมาย Career Quest AI แล้วเข้ากะทำงานในเมืองหรือเปิดกิจการในฟาร์มเพื่อรับโบนัสรายวัน`,
    readinessPercent: questState.lastReadinessPercent ?? 0,
    careerExp: questState.careerExp ?? 0,
  };
}

export function syncCareerExpFromGameActivity(
  schoolId: string,
  userId: string,
  expGain: number
): void {
  if (!schoolId || !userId || expGain <= 0) return;
  const current = readLocalCareerQuestState(schoolId, userId);
  if (!current) return;
  const next: StudentCareerQuestState = {
    ...current,
    careerExp: (current.careerExp || 0) + expGain,
    updatedAt: new Date().toISOString(),
  };
  void saveStudentCareerQuest(next);
}
