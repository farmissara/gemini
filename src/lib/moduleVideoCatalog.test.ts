import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  getClipTotalDurationSec,
  getLocalizedSceneText,
  getModuleVideoCatalog,
} from '../data/moduleVideoCatalog';
import { VALID_ORGANIZATION_TYPES } from './orgTerminology';

describe('moduleVideoCatalog — overview video storyboard coverage', () => {
  it('provides 4 complete overview clips with 4 storyboard scenes each for all 4 organization types', () => {
    for (const orgType of VALID_ORGANIZATION_TYPES) {
      const clips = getModuleVideoCatalog(orgType);
      assert.equal(clips.length, 4, `Expected 4 module clips for ${orgType}`);

      for (const clip of clips) {
        assert.ok(clip.titleTh.trim().length > 0);
        assert.ok(clip.titleEn.trim().length > 0);
        assert.equal(clip.scenes.length, 4);
        assert.equal(getClipTotalDurationSec(clip), 16);

        for (const scene of clip.scenes) {
          const th = getLocalizedSceneText(scene, 'th');
          const en = getLocalizedSceneText(scene, 'en');
          assert.ok(th.title.trim().length > 0);
          assert.ok(en.title.trim().length > 0);
          assert.ok(th.caption.trim().length > 0);
          assert.ok(en.caption.trim().length > 0);
          assert.equal(th.rows.length, 3);
        }
      }
    }
  });

  it('keeps company and government video storyboards free of school-only terms', () => {
    const forbiddenSchoolTerms = ['นักเรียน', 'ผู้ปกครอง', 'สพฐ.', 'หน้าเสาธง', 'ปพ.', 'คุณครู', 'โรงเรียน'];
    for (const orgType of ['company', 'government'] as const) {
      const clips = getModuleVideoCatalog(orgType);
      for (const clip of clips) {
        const textPool: string[] = [
          clip.titleTh,
          clip.taglineTh,
          clip.outcomeStatTh,
          ...clip.scenes.flatMap((s) => [
            s.titleTh,
            s.captionTh,
            s.metricLabelTh,
            ...s.highlightRows.flatMap((r) => [r.labelTh, r.valueTh]),
          ]),
        ];
        for (const entry of textPool) {
          for (const forbidden of forbiddenSchoolTerms) {
            assert.equal(
              entry.includes(forbidden),
              false,
              `Unexpected school term "${forbidden}" in ${orgType} clip "${clip.id}": ${entry}`
            );
          }
        }
      }
    }
  });
});
