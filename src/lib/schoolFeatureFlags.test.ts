import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  checkStudentAdditionQuota,
  countEnabledGames,
  DEFAULT_PACKAGE_CATALOG,
  GAME_CONTROL_CATALOG,
  getSchoolFeatureFlags,
  getSchoolStudentQuotaLimit,
  isGameEnabledByFeatureFlags,
  isTabEnabledByFeatureFlags,
  normalizeSchoolTier,
  setGameControlEnabled,
  TIER_PRESETS,
} from './schoolFeatureFlags';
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
