import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSceneChimeSchedule,
  createExportWebmSoundtrack,
  pickPreferredSpeechVoice,
  speakCartoonLine,
  stopCartoonSpeech,
} from './cartoonAudioEngine';

test('buildSceneChimeSchedule generates 2-note chime for scenes and 4-note fanfare for final scene', () => {
  const scene0 = buildSceneChimeSchedule(0, false);
  const scene2 = buildSceneChimeSchedule(2, false);
  const finalScene = buildSceneChimeSchedule(3, true);

  assert.equal(scene0.length, 2);
  assert.equal(scene2.length, 2);
  assert.equal(finalScene.length, 4);
  assert.ok(finalScene[3].freqHz > finalScene[0].freqHz);
  assert.ok(finalScene[3].delaySec > finalScene[0].delaySec);
});

test('pickPreferredSpeechVoice prefers local Thai or English voice matching app language', () => {
  const mockVoices = [
    { lang: 'en-GB', localService: true } as SpeechSynthesisVoice,
    { lang: 'th-TH', localService: false } as SpeechSynthesisVoice,
    { lang: 'th-TH', localService: true } as SpeechSynthesisVoice,
  ];

  const thVoice = pickPreferredSpeechVoice(mockVoices, 'th');
  assert.equal(thVoice?.lang, 'th-TH');
  assert.equal(thVoice?.localService, true);

  const enVoice = pickPreferredSpeechVoice(mockVoices, 'en');
  assert.equal(enVoice?.lang, 'en-GB');
});

test('audio engine helpers safely no-op in non-browser SSR or Node environments', () => {
  assert.doesNotThrow(() => speakCartoonLine('สวัสดีครับ', 'th'));
  assert.doesNotThrow(() => stopCartoonSpeech());
  const soundtrack = createExportWebmSoundtrack({ sceneCount: 4, sceneDurationMs: 3000 });
  assert.equal(soundtrack.audioStream, null);
  assert.doesNotThrow(() => soundtrack.cleanup());
});
