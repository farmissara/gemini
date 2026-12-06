import type { AppLanguage } from '../types';

export interface AudioChimeScheduleItem {
  delaySec: number;
  freqHz: number;
  durationSec: number;
  gain: number;
}

const MAJOR_PENTATONIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

export function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function isWebAudioAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  return typeof (win.AudioContext || win.webkitAudioContext) === 'function';
}

export function stopCartoonSpeech(): void {
  if (!isSpeechSynthesisAvailable()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore browser speech cancel errors
  }
}

export function pickPreferredSpeechVoice(
  voices: SpeechSynthesisVoice[],
  lang: AppLanguage
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const targetPrefix = lang === 'th' ? 'th' : 'en';
  const exactMatches = voices.filter((v) => v.lang.toLowerCase().startsWith(targetPrefix));
  if (exactMatches.length > 0) {
    const localPreferred = exactMatches.find((v) => v.localService);
    return localPreferred || exactMatches[0];
  }
  return null;
}

export function speakCartoonLine(text: string, lang: AppLanguage): void {
  if (!text.trim() || !isSpeechSynthesisAvailable()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'th' ? 'th-TH' : 'en-US';
    utterance.rate = lang === 'th' ? 1.04 : 1.0;
    utterance.pitch = 1.08;
    utterance.volume = 0.9;

    const voices = window.speechSynthesis.getVoices?.() || [];
    const chosen = pickPreferredSpeechVoice(voices, lang);
    if (chosen) {
      utterance.voice = chosen;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore autoplay/speech blocking without disrupting playback
  }
}

export function buildSceneChimeSchedule(
  sceneIndex: number,
  isFinalScene: boolean
): AudioChimeScheduleItem[] {
  const baseIdx = Math.max(0, sceneIndex % 4);
  if (isFinalScene) {
    return [
      { delaySec: 0, freqHz: 523.25, durationSec: 0.16, gain: 0.055 },
      { delaySec: 0.09, freqHz: 659.25, durationSec: 0.16, gain: 0.055 },
      { delaySec: 0.18, freqHz: 783.99, durationSec: 0.22, gain: 0.06 },
      { delaySec: 0.28, freqHz: 1046.5, durationSec: 0.34, gain: 0.065 },
    ];
  }
  const f1 = MAJOR_PENTATONIC_NOTES[baseIdx] ?? 523.25;
  const f2 = MAJOR_PENTATONIC_NOTES[(baseIdx + 2) % MAJOR_PENTATONIC_NOTES.length] ?? 659.25;
  return [
    { delaySec: 0, freqHz: f1, durationSec: 0.14, gain: 0.045 },
    { delaySec: 0.08, freqHz: f2, durationSec: 0.2, gain: 0.05 },
  ];
}

let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  if (!isWebAudioAvailable()) return null;
  try {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      const win = window as unknown as {
        AudioContext?: typeof AudioContext;
        webkitAudioContext?: typeof AudioContext;
      };
      const Ctor = win.AudioContext || win.webkitAudioContext;
      if (!Ctor) return null;
      sharedAudioCtx = new Ctor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function playSceneTransitionChime(sceneIndex: number, isFinalScene: boolean): void {
  const ctx = getSharedAudioContext();
  if (!ctx) return;

  const schedule = buildSceneChimeSchedule(sceneIndex, isFinalScene);
  const now = ctx.currentTime;

  for (const note of schedule) {
    try {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.freqHz, now + note.delaySec);

      gainNode.gain.setValueAtTime(0.0001, now + note.delaySec);
      gainNode.gain.exponentialRampToValueAtTime(note.gain, now + note.delaySec + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + note.delaySec + note.durationSec);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start(now + note.delaySec);
      osc.stop(now + note.delaySec + note.durationSec + 0.02);
    } catch {
      // Ignore Web Audio errors safely
    }
  }
}

export interface ExportSoundtrackHandle {
  audioStream: MediaStream | null;
  cleanup: () => void;
}

export function createExportWebmSoundtrack(options: {
  sceneCount: number;
  sceneDurationMs: number;
}): ExportSoundtrackHandle {
  if (!isWebAudioAvailable()) {
    return { audioStream: null, cleanup: () => {} };
  }

  try {
    const win = window as unknown as {
      AudioContext?: typeof AudioContext;
      webkitAudioContext?: typeof AudioContext;
    };
    const Ctor = win.AudioContext || win.webkitAudioContext;
    if (!Ctor) return { audioStream: null, cleanup: () => {} };

    const ctx = new Ctor();
    if (typeof ctx.createMediaStreamDestination !== 'function') {
      void ctx.close().catch(() => {});
      return { audioStream: null, cleanup: () => {} };
    }

    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const dest = ctx.createMediaStreamDestination();
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.85;
    masterGain.connect(dest);

    const baseTime = ctx.currentTime + 0.05;
    const totalSec = (options.sceneCount * options.sceneDurationMs) / 1000;

    // Gentle upbeat marimba pulse every 0.75s across all scenes
    const pulseStepSec = 0.75;
    const pulseCount = Math.floor(totalSec / pulseStepSec);
    for (let i = 0; i < pulseCount; i += 1) {
      const startAt = baseTime + i * pulseStepSec;
      const freq = MAJOR_PENTATONIC_NOTES[i % 4] ?? 523.25;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.5, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(0.028, startAt + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.35);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(startAt);
      osc.stop(startAt + 0.38);
    }

    // Scene transition chimes & final celebration fanfare
    const sceneSec = options.sceneDurationMs / 1000;
    for (let s = 0; s < options.sceneCount; s += 1) {
      const sceneStart = baseTime + s * sceneSec;
      const chimes = buildSceneChimeSchedule(s, s === options.sceneCount - 1);
      for (const note of chimes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.freqHz, sceneStart + note.delaySec);

        gain.gain.setValueAtTime(0.0001, sceneStart + note.delaySec);
        gain.gain.exponentialRampToValueAtTime(note.gain, sceneStart + note.delaySec + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, sceneStart + note.delaySec + note.durationSec);

        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(sceneStart + note.delaySec);
        osc.stop(sceneStart + note.delaySec + note.durationSec + 0.03);
      }
    }

    return {
      audioStream: dest.stream,
      cleanup: () => {
        dest.stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    return { audioStream: null, cleanup: () => {} };
  }
}
