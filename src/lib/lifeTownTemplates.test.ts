import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearCustomCityTemplatesForTest,
  computeMobileRendererSettings,
  defineBuildingTemplate,
  defineCareerTemplate,
  defineQuestTemplate,
  detectRecommendedQualityMode,
  evaluateDailyQuestProgress,
  getMergedCareers,
  getMergedDailyQuests,
  getMergedLandmarks,
  registerCustomBuildingTemplate,
  registerCustomCareerTemplate,
  registerCustomQuestTemplate,
} from './lifeTownTemplates.ts';
import {
  CITY_DAILY_QUESTS,
  getCityDailyQuestProgress,
  LIFE_CITY_CAREERS,
  normalizeLifeCityState,
} from './lifeCityEngine.ts';
import { ISLAND_LANDMARKS } from '../components/games/geminisland/islandProceduralAssets.ts';

test('lifeTownTemplates — building, career, and quest templates register and merge cleanly', () => {
  clearCustomCityTemplatesForTest();

  const building = defineBuildingTemplate({
    id: 'maker_lab_custom',
    districtId: 'library',
    zone: 'business',
    nameTh: 'ศูนย์ Maker Lab',
    shortNameTh: 'Maker Lab',
    subtitleTh: 'ห้องประดิษฐ์และนวัตกรรม',
    accentHex: '#06b6d4',
    x: 20,
    z: 14,
    capabilities: [],
  });
  assert.equal(building.enterX, 20);
  assert.equal(building.enterZ, 18);
  assert.equal(building.triggerRadius, 6.8);

  registerCustomBuildingTemplate({
    ...building,
    id: 'custom_non_colliding_landmark',
    districtId: 'school',
  });
  // Existing districtId 'school' already in ISLAND_LANDMARKS shouldn't duplicate
  const mergedNoDup = getMergedLandmarks(ISLAND_LANDMARKS);
  assert.equal(mergedNoDup.length, ISLAND_LANDMARKS.length);

  registerCustomCareerTemplate({
    id: 'drone_pilot_custom',
    nameTh: 'นักบินโดรนเกษตร',
    nameEn: 'Agri Drone Pilot',
    categoryTh: 'เกษตรอัจฉริยะ',
    jobSector: 'craft_food',
    workplaceNameTh: 'ศูนย์โดรนฟาร์ม',
    baseSalary: 220,
    specialtyDistrict: 'gardens',
    perkTh: 'โบนัสผลผลิตฟาร์ม +25%',
  });
  const careers = getMergedCareers(LIFE_CITY_CAREERS);
  const addedCareer = careers.find((c) => c.id === ('drone_pilot_custom' as any));
  assert.ok(addedCareer);
  assert.equal(addedCareer.signingBonusCoins, 99);
  assert.equal(addedCareer.energyCost, 24);

  registerCustomQuestTemplate(
    defineQuestTemplate({
      id: 'custom_litter_3',
      titleTh: 'เก็บขยะ 3 จุด',
      descTh: 'เก็บขยะในเมืองครบ 3 จุด',
      targetDistrict: 'community',
      target: 3,
      rewardCoins: 150,
      rewardXp: 40,
      rewardGems: 2,
      evaluateProgress: (s) => (s.collectedLitterIds || []).length,
    })
  );

  const quests = getMergedDailyQuests(CITY_DAILY_QUESTS);
  assert.equal(quests.length, CITY_DAILY_QUESTS.length + 1);

  const sampleState = normalizeLifeCityState(
    { collectedLitterIds: ['litter_1', 'litter_2'] },
    'sch-1',
    'user-1'
  );
  assert.equal(
    evaluateDailyQuestProgress(sampleState, 'custom_litter_3', getCityDailyQuestProgress),
    2
  );

  clearCustomCityTemplatesForTest();
});

test('lifeTownTemplates — mobile quality detection and renderer DPR settings cap GPU load', () => {
  assert.equal(
    detectRecommendedQualityMode({ hardwareConcurrency: 4, deviceMemory: 8, isTouch: false }),
    'eco'
  );
  assert.equal(
    detectRecommendedQualityMode({ hardwareConcurrency: 8, deviceMemory: 4, isTouch: false }),
    'eco'
  );
  assert.equal(
    detectRecommendedQualityMode({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      isTouch: true,
      viewportMinSide: 390,
    }),
    'eco'
  );
  assert.equal(
    detectRecommendedQualityMode({
      hardwareConcurrency: 8,
      deviceMemory: 8,
      isTouch: false,
      viewportMinSide: 1080,
    }),
    'high'
  );

  const mobileHigh = computeMobileRendererSettings({
    qualityMode: 'high',
    isTouchDevice: true,
    isSoftwareGl: false,
    devicePixelRatio: 3,
  });
  assert.equal(mobileHigh.pixelRatio, 1.5);
  assert.equal(mobileHigh.maxAnisotropy, 4);
  assert.equal(mobileHigh.enablePostProcessing, true);

  const ecoMode = computeMobileRendererSettings({
    qualityMode: 'eco',
    isTouchDevice: true,
    isSoftwareGl: false,
    devicePixelRatio: 3,
  });
  assert.equal(ecoMode.pixelRatio, 1);
  assert.equal(ecoMode.enableShadows, false);
  assert.equal(ecoMode.enablePostProcessing, false);
  assert.equal(ecoMode.maxAnisotropy, 1);
});
