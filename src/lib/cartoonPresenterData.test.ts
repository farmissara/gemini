import assert from 'node:assert/strict';
import test from 'node:test';
import type { ModuleShowcaseCategory } from '../data/moduleVideoCatalog';
import type { OrganizationType } from '../types';
import {
  computeCartoonAnimationFrame,
  getCartoonMascotProfile,
  getCartoonSpeechText,
} from './cartoonPresenterData';

const ORG_TYPES: OrganizationType[] = ['school', 'company', 'government', 'training_center'];
const MODULE_IDS: ModuleShowcaseCategory[] = [
  'attendance',
  'payroll_eval',
  'learning_lms',
  'operations_finance',
];

test('getCartoonMascotProfile returns distinct mascots for every organization type', () => {
  const names = new Set<string>();
  for (const orgType of ORG_TYPES) {
    const profile = getCartoonMascotProfile(orgType);
    assert.equal(profile.orgType, orgType);
    assert.ok(profile.nameTh.length > 0);
    assert.ok(profile.nameEn.length > 0);
    names.add(profile.nameTh);
  }
  assert.equal(names.size, ORG_TYPES.length);
});

test('getCartoonSpeechText provides bilingual comic speech lines for all scenes', () => {
  for (const orgType of ORG_TYPES) {
    for (const moduleId of MODULE_IDS) {
      for (let sceneIdx = 0; sceneIdx < 4; sceneIdx += 1) {
        const thLine = getCartoonSpeechText(orgType, moduleId, sceneIdx, 'th');
        const enLine = getCartoonSpeechText(orgType, moduleId, sceneIdx, 'en');
        assert.ok(thLine.trim().length >= 8, `Missing Thai line for ${orgType}/${moduleId}/${sceneIdx}`);
        assert.ok(enLine.trim().length >= 8, `Missing English line for ${orgType}/${moduleId}/${sceneIdx}`);
      }
    }
  }
});

test('computeCartoonAnimationFrame animates while playing and stays calm when paused or reduced motion', () => {
  const playingFrame = computeCartoonAnimationFrame({
    elapsedSec: 1.25,
    sceneIndex: 1,
    sceneCount: 4,
    isPlaying: true,
    reducedMotion: false,
  });
  assert.ok(playingFrame.mouthOpenRatio > 0);
  assert.equal(playingFrame.isCelebrating, false);

  const reducedFrame = computeCartoonAnimationFrame({
    elapsedSec: 1.25,
    sceneIndex: 3,
    sceneCount: 4,
    isPlaying: true,
    reducedMotion: true,
  });
  assert.equal(reducedFrame.bobY, 0);
  assert.equal(reducedFrame.mouthOpenRatio, 0);
  assert.equal(reducedFrame.isBlinking, false);
  assert.equal(reducedFrame.isCelebrating, true);
});
