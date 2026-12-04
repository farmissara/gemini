import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyOrganizationPresetToFlags,
  checkStudentAdditionQuota,
  countEnabledGames,
  DEFAULT_PACKAGE_CATALOG,
  FEATURE_FLAG_LABELS,
  GAME_CONTROL_CATALOG,
  getOrgAwareFeatureFlagLabel,
  getOrgAwarePackageCategoryMeta,
  getOrgAwarePackageLevelMeta,
  getSchoolFeatureFlags,
  getSchoolStudentQuotaLimit,
  isGameEnabledByFeatureFlags,
  isTabEnabledByFeatureFlags,
  normalizeSchoolTier,
  setGameControlEnabled,
  TIER_PRESETS,
} from './schoolFeatureFlags';
import { DEFAULT_SCHOOL_ROLE_POLICIES, getOrgAwarePolicyCopy } from './schoolPermissions';
import type { GameControlId } from '../types';

describe('schoolFeatureFlags — per-game admin controls', () => {
  it('enables all catalog games by default when package permits modules', () => {
    const flags = { ...TIER_PRESETS.level_4 };
    const enabledCount = countEnabledGames(flags);
    assert.equal(enabledCount, GAME_CONTROL_CATALOG.length);
    assert.equal(isGameEnabledByFeatureFlags('school_farm', flags), true);
    assert.equal(isGameEnabledByFeatureFlags('meteor_blaster', flags), true);
    assert.equal(isGameEnabledByFeatureFlags('boss_raid', flags), true);
  });

  it('allows admin to toggle individual games off and on cleanly', () => {
    let flags = { ...TIER_PRESETS.level_4 };
    flags = setGameControlEnabled(flags, 'school_farm', false);
    assert.equal(isGameEnabledByFeatureFlags('school_farm', flags, 'student'), false);
    assert.equal(isTabEnabledByFeatureFlags('school_farm', flags, 'student'), false);
    assert.equal(isGameEnabledByFeatureFlags('meteor_blaster', flags, 'student'), true);

    flags = setGameControlEnabled(flags, 'school_farm', true);
    assert.equal(isGameEnabledByFeatureFlags('school_farm', flags, 'student'), true);
    assert.equal(isTabEnabledByFeatureFlags('school_farm', flags, 'student'), true);
  });

  it('respects game controls even for super_admin preview when toggled off', () => {
    let flags = { ...TIER_PRESETS.level_4 };
    flags = setGameControlEnabled(flags, 'battle_royale_3d', false);
    assert.equal(isGameEnabledByFeatureFlags('battle_royale_3d', flags, 'super_admin'), false);
  });

  it('hides games / edu_battle tabs when all EduBattle sub-games are disabled', () => {
    let flags = { ...TIER_PRESETS.level_4 };
    const eduBattleIds: GameControlId[] = [
      'meteor_blaster',
      'concept_match',
      'word_builder',
      'chrono_sort',
      'arena_1v1',
      'battle_royale_3d',
      'live_room',
      'subject_labs',
    ];
    for (const id of eduBattleIds) {
      flags = setGameControlEnabled(flags, id, false);
    }
    assert.equal(isTabEnabledByFeatureFlags('games', flags, 'student'), false);
    assert.equal(isTabEnabledByFeatureFlags('edu_battle', flags, 'student'), false);
    assert.equal(isTabEnabledByFeatureFlags('edu_battle_3d', flags, 'student'), false);
    // Turning one back on restores access to games hub
    flags = setGameControlEnabled(flags, 'word_builder', true);
    assert.equal(isTabEnabledByFeatureFlags('games', flags, 'student'), true);
  });
});

describe('schoolFeatureFlags — Freemium Level 1 default & student quota', () => {
  it('defaults unknown or missing school tiers to level_1 Free Starter (0 THB, 200 students)', () => {
    assert.equal(normalizeSchoolTier(undefined), 'level_1');
    assert.equal(normalizeSchoolTier(null), 'level_1');
    assert.equal(normalizeSchoolTier('unknown_tier'), 'level_1');

    const defaultFlags = getSchoolFeatureFlags('sch-test-new');
    assert.equal(defaultFlags.tier, 'level_1');
    assert.equal(defaultFlags.allowStudentsAi, false);

    const level1 = DEFAULT_PACKAGE_CATALOG.find((p) => p.id === 'level_1');
    assert.ok(level1);
    assert.equal(level1.yearlyPriceThb, 0);
    assert.equal(level1.monthlyPriceThb, 0);
    assert.equal(level1.maxStudents, 200);
  });

  it('enforces maxStudents quota per tier while allowing super_admin bypass', () => {
    const quota = getSchoolStudentQuotaLimit(TIER_PRESETS.level_1, DEFAULT_PACKAGE_CATALOG);
    assert.equal(quota.levelId, 'level_1');
    assert.equal(quota.maxStudents, 200);

    const withinLimit = checkStudentAdditionQuota({
      currentStudentCount: 195,
      addingCount: 5,
      maxStudents: quota.maxStudents,
      userRole: 'admin',
    });
    assert.deepEqual(withinLimit, { allowed: true, remaining: 5, overflow: 0 });

    const overLimit = checkStudentAdditionQuota({
      currentStudentCount: 198,
      addingCount: 5,
      maxStudents: quota.maxStudents,
      userRole: 'admin',
    });
    assert.deepEqual(overLimit, { allowed: false, remaining: 2, overflow: 3 });

    const superAdminBypass = checkStudentAdditionQuota({
      currentStudentCount: 250,
      addingCount: 10,
      maxStudents: quota.maxStudents,
      userRole: 'super_admin',
    });
    assert.equal(superAdminBypass.allowed, true);
    assert.equal(superAdminBypass.overflow, 0);
  });
});

describe('schoolFeatureFlags — organization-type presets & tier guardrails', () => {
  it('disables school-specific modules for company on Level 4 while keeping HR/LMS/ops modules', () => {
    const companyFlags = applyOrganizationPresetToFlags(
      'company',
      { ...TIER_PRESETS.level_4 },
      DEFAULT_PACKAGE_CATALOG
    );

    assert.equal(companyFlags.tier, 'level_4');
    assert.equal(companyFlags.students, true);
    assert.equal(companyFlags.teachers, true);
    assert.equal(companyFlags.attendance, true);
    assert.equal(companyFlags.lms_classroom, true);
    assert.equal(companyFlags.central_exam_hub, true);
    assert.equal(companyFlags.ai_diagnostic, true);

    assert.equal(companyFlags.parent_portal, false);
    assert.equal(companyFlags.behavior_sdq, false);
    assert.equal(companyFlags.infirmary, false);
    assert.equal(companyFlags.games_3d, false);
    assert.equal(companyFlags.school_farm, false);
    assert.equal(companyFlags.socratic_tutor, false);
  });

  it('disables parent/infirmary/farm for training_center while keeping subject_labs and games', () => {
    const trainFlags = applyOrganizationPresetToFlags(
      'training_center',
      { ...TIER_PRESETS.level_3 },
      DEFAULT_PACKAGE_CATALOG
    );

    assert.equal(trainFlags.parent_portal, false);
    assert.equal(trainFlags.infirmary, false);
    assert.equal(trainFlags.school_farm, false);
    assert.equal(trainFlags.lms_classroom, true);
    assert.equal(trainFlags.central_exam_hub, true);
    assert.equal(trainFlags.subject_labs, true);
  });

  it('never unlocks Level 2+ modules when applying company preset to Level 1 Free Starter', () => {
    const level1Company = applyOrganizationPresetToFlags(
      'company',
      { ...TIER_PRESETS.level_1 },
      DEFAULT_PACKAGE_CATALOG
    );

    assert.equal(level1Company.tier, 'level_1');
    assert.equal(level1Company.students, true);
    assert.equal(level1Company.teachers, true);
    assert.equal(level1Company.attendance, false);
    assert.equal(level1Company.lms_classroom, false);
    assert.equal(level1Company.ai_diagnostic, false);
    assert.equal(level1Company.allowStudentsAi, false);
  });

  it('adapts package category headers, module descriptions, package levels, and role policies per org type', () => {
    const companyCats = getOrgAwarePackageCategoryMeta('company', 'th');
    assert.equal(companyCats[0].label, 'บุคลากร โครงการ & โครงสร้างบริษัท');

    const studentsDesc = FEATURE_FLAG_LABELS.find((f) => f.key === 'students')!;
    const companyStudents = getOrgAwareFeatureFlagLabel(studentsDesc, 'company', 'th');
    assert.equal(companyStudents.label, 'ทะเบียนพนักงาน & แผนก');
    assert.ok(!companyStudents.desc.includes('นักเรียน'));

    const govLevel1 = getOrgAwarePackageLevelMeta(DEFAULT_PACKAGE_CATALOG[0], 'government', 'th');
    assert.ok(govLevel1.name.includes('Agency'));
    assert.ok(!govLevel1.audience.includes('โรงเรียน'));

    const teacherPolicy = DEFAULT_SCHOOL_ROLE_POLICIES.find((p) => p.id === 'teacher_grade_entry')!;
    const trainPolicy = getOrgAwarePolicyCopy(teacherPolicy, 'training_center', 'th');
    assert.ok(trainPolicy.title.includes('วิทยากร'));
    assert.ok(!trainPolicy.title.includes('ปพ.1'));
  });
});
