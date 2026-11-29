import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CareerProfile, StudentCareerQuestState } from '../types';
import {
  mapCareerProfileToGameCareers,
  resolveCareerProfileFromQuestState,
} from './careerGameBridge';

const makeCareer = (overrides: Partial<CareerProfile>): CareerProfile => ({
  id: 'custom-career',
  titleTh: 'อาชีพทดสอบ',
  titleEn: 'Test Career',
  category: 'tech',
  taglineTh: 'ทดสอบ',
  taglineEn: 'Test tagline',
  targetGpax: 2.75,
  unlockableTitleTh: 'ผู้เชี่ยวชาญ',
  unlockableTitleEn: 'Specialist',
  keySubjects: [],
  roadmaps: {
    primary: 'เริ่มต้นฝึกทักษะพื้นฐาน',
    middle: 'ทำโครงงานที่เกี่ยวข้อง',
    high: 'เตรียมพอร์ตโฟลิโอเข้าศึกษาต่อ',
  },
  examFocusHighTh: 'TGAT / TPAT3',
  quests: [],
  isCustomAi: true,
  ...overrides,
});

describe('careerGameBridge', () => {
  it('maps custom AI careers by Thai/English title keywords accurately', () => {
    const cyberCop = mapCareerProfileToGameCareers(
      makeCareer({ titleTh: 'ตำรวจไซเบอร์', titleEn: 'Cyber Police Detective', category: 'tech' })
    );
    assert.ok(cyberCop.cityCareerIds.includes('police_officer'));

    const analyst = mapCareerProfileToGameCareers(
      makeCareer({ titleTh: 'นักวิเคราะห์การเงินและธนาคาร', titleEn: 'Financial Analyst', category: 'business' })
    );
    assert.ok(analyst.cityCareerIds.includes('banker_finance'));
    assert.ok(analyst.farmCareerIds.includes('digital_merchant'));

    const vet = mapCareerProfileToGameCareers(
      makeCareer({ titleTh: 'สัตวแพทย์สัตว์ใหญ่', titleEn: 'Veterinarian', category: 'medical' })
    );
    assert.ok(vet.cityCareerIds.includes('doctor_medic'));
    assert.ok(vet.farmCareerIds.includes('agri_farmer'));
  });

  it('maps preset careers and resolves active career from quest state', () => {
    const prog = mapCareerProfileToGameCareers(
      makeCareer({ id: 'career-programmer', titleTh: 'โปรแกรมเมอร์', titleEn: 'Programmer', category: 'tech' })
    );
    assert.deepEqual(prog.cityCareerIds, ['software_dev', 'business_ceo']);
    assert.deepEqual(prog.farmCareerIds, ['digital_merchant', 'agri_farmer']);

    const doctor = mapCareerProfileToGameCareers(
      makeCareer({ id: 'career-doctor', titleTh: 'แพทย์', titleEn: 'Doctor', category: 'medical' })
    );
    assert.deepEqual(doctor.cityCareerIds, ['doctor_medic']);
    assert.deepEqual(doctor.farmCareerIds, ['herbal_wellness']);

    const pinned = makeCareer({ id: 'ai-marine-1', titleTh: 'นักเดินเรือพาณิชย์', category: 'science' });
    const questState: StudentCareerQuestState = {
      studentId: 'stu-1',
      schoolId: 'sch-1',
      userId: 'usr-1',
      studentName: 'นักเรียนทดสอบ',
      activeCareerId: 'ai-marine-1',
      pinnedCareers: [pinned],
      completedQuestIds: [],
      roleplayRunsCount: 0,
      coachMessages: [],
      careerExp: 100,
      unlockedTitles: [],
      shareWithTeachersAndParents: true,
      vibeQuizAnswers: [],
      vibeMatches: [],
      updatedAt: '2026-11-29T00:00:00.000Z',
    };
    assert.equal(resolveCareerProfileFromQuestState(questState)?.id, 'ai-marine-1');
  });
});
