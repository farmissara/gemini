export type FarmSfxType =
  | 'tap'
  | 'open'
  | 'close'
  | 'till'
  | 'plant'
  | 'water'
  | 'fertilize'
  | 'golden'
  | 'harvest'
  | 'coin'
  | 'gem'
  | 'build'
  | 'weed'
  | 'truck'
  | 'levelUp'
  | 'chicken'
  | 'cow'
  | 'sheep'
  | 'duck'
  | 'wheelTick'
  | 'gift'
  | 'siren';

export type MusicMoodMode = 'day' | 'evening_lofi' | 'rush';

export interface FarmAudioSettings {
  musicVolume: number;
  sfxVolume: number;
  mood: MusicMoodMode;
}

const AUDIO_VOLS_KEY = 'lifetown_audio_vols_v1';

const MOOD_STEP_MS: Record<MusicMoodMode, number> = {
  day: 265,
  evening_lofi: 335,
  rush: 215,
};

// ============================================================================
// LifeTown 3D — Brand-New Cozy Sunlit Lo-Fi Rhodes & Kalimba Town Soundtrack
// Key: F Major / D Minor7 (~113 BPM, 64 eighth-note steps across 8 full bars)
// Warm electric Rhodes chords, wooden Kalimba melody, Nylon acoustic arpeggios,
// Celesta bell countermelody, Fretless sub-bass, and Soft Lo-Fi Bossa percussion.
// ============================================================================

interface TownMusicStep {
  kalimba?: number;
  kalimbaEcho?: number;
  nylon?: number;
  bass?: number;
  rhodes?: readonly number[];
  pad?: readonly number[];
  celesta?: number;
  kick?: boolean;
  rim?: boolean;
  shaker?: 'soft' | 'accent' | 'double';
}

// Rich Neo-Cozy Town Sim Chord Voicings (Fmaj9 -> Dm9 -> Bbmaj9 -> C13sus4 -> Am7 -> Dm9 -> Gm9 -> C9sus4)
const CHORD_FMAJ9 = [174.61, 220.0, 261.63, 329.63, 392.0] as const;
const CHORD_DM9 = [146.83, 220.0, 261.63, 329.63, 349.23] as const;
const CHORD_BBMAJ9 = [233.08, 293.66, 349.23, 440.0, 523.25] as const;
const CHORD_C13SUS = [261.63, 349.23, 392.0, 466.16, 587.33] as const;
const CHORD_AM7 = [220.0, 261.63, 329.63, 392.0, 493.88] as const;
const CHORD_GM9 = [196.0, 233.08, 293.66, 349.23, 440.0] as const;

const PAD_F = [174.61, 261.63, 329.63] as const;
const PAD_DM = [146.83, 220.0, 329.63] as const;
const PAD_BB = [116.54, 233.08, 293.66] as const;
const PAD_C = [130.81, 261.63, 349.23] as const;
const PAD_AM = [110.0, 220.0, 329.63] as const;
const PAD_GM = [196.0, 293.66, 349.23] as const;

const LIFETOWN_THEME_SEQUENCE: TownMusicStep[] = [
  // === BAR 1 (Fmaj9): Sunlit Morning Stroll ===
  { bass: 87.31, rhodes: CHORD_FMAJ9, pad: PAD_F, kalimba: 523.25, kick: true, shaker: 'soft' },
  { nylon: 329.63, shaker: 'soft' },
  { kalimba: 659.25, nylon: 392.0, shaker: 'accent' },
  { bass: 130.81, kalimba: 587.33, rim: true, shaker: 'soft' },
  { kalimba: 523.25, bass: 87.31, nylon: 440.0, kick: true, shaker: 'soft' },
  { kalimbaEcho: 659.25, rhodes: CHORD_FMAJ9, shaker: 'double' },
  { kalimba: 440.0, bass: 109.99, nylon: 392.0, shaker: 'accent' },
  { kalimba: 523.25, rim: true, shaker: 'soft' },

  // === BAR 2 (Dm9): Cozy Coffee & Garden Corner ===
  { bass: 73.42, rhodes: CHORD_DM9, pad: PAD_DM, kalimba: 587.33, kick: true, shaker: 'soft' },
  { nylon: 349.23, shaker: 'soft' },
  { kalimba: 659.25, nylon: 440.0, shaker: 'accent' },
  { bass: 110.0, kalimba: 698.46, rim: true, shaker: 'soft' },
  { kalimba: 659.25, bass: 73.42, nylon: 329.63, kick: true, shaker: 'soft' },
  { rhodes: CHORD_DM9, kalimbaEcho: 587.33, shaker: 'double' },
  { kalimba: 523.25, bass: 98.0, nylon: 440.0, shaker: 'accent' },
  { kalimba: 440.0, rim: true, shaker: 'soft' },

  // === BAR 3 (Bbmaj9): Breezy Town Square Walk ===
  { bass: 116.54, rhodes: CHORD_BBMAJ9, pad: PAD_BB, kalimba: 466.16, kick: true, shaker: 'soft' },
  { nylon: 349.23, shaker: 'soft' },
  { kalimba: 523.25, nylon: 440.0, shaker: 'accent' },
  { bass: 174.61, kalimba: 587.33, rim: true, shaker: 'soft' },
  { kalimba: 698.46, bass: 116.54, nylon: 523.25, kick: true, shaker: 'soft' },
  { rhodes: CHORD_BBMAJ9, kalimbaEcho: 587.33, shaker: 'double' },
  { kalimba: 659.25, bass: 146.83, nylon: 440.0, shaker: 'accent' },
  { kalimba: 587.33, rim: true, shaker: 'soft' },

  // === BAR 4 (C13sus4): Warm Smile Turnaround ===
  { bass: 130.81, rhodes: CHORD_C13SUS, pad: PAD_C, kalimba: 523.25, kick: true, shaker: 'soft' },
  { nylon: 392.0, shaker: 'soft' },
  { kalimba: 587.33, celesta: 1174.66, shaker: 'accent' },
  { bass: 98.0, kalimba: 659.25, rim: true, shaker: 'soft' },
  { kalimba: 783.99, bass: 130.81, nylon: 466.16, kick: true, shaker: 'soft' },
  { rhodes: CHORD_C13SUS, celesta: 1046.5, shaker: 'double' },
  { kalimba: 659.25, bass: 146.83, shaker: 'accent' },
  { kalimba: 587.33, rim: true, shaker: 'double' },

  // === BAR 5 (Am7): Bright Afternoon Community Chorus ===
  { bass: 110.0, rhodes: CHORD_AM7, pad: PAD_AM, kalimba: 659.25, celesta: 1318.51, kick: true, shaker: 'soft' },
  { nylon: 392.0, shaker: 'soft' },
  { kalimba: 783.99, nylon: 493.88, shaker: 'accent' },
  { bass: 164.81, kalimba: 880.0, rim: true, shaker: 'soft' },
  { kalimba: 783.99, bass: 110.0, celesta: 1567.98, kick: true, shaker: 'soft' },
  { rhodes: CHORD_AM7, kalimbaEcho: 659.25, shaker: 'double' },
  { kalimba: 659.25, bass: 130.81, nylon: 440.0, shaker: 'accent' },
  { kalimba: 587.33, rim: true, shaker: 'soft' },

  // === BAR 6 (Dm9): Friendly Neighborhood Groove ===
  { bass: 73.42, rhodes: CHORD_DM9, pad: PAD_DM, kalimba: 587.33, celesta: 1174.66, kick: true, shaker: 'soft' },
  { nylon: 329.63, shaker: 'soft' },
  { kalimba: 698.46, nylon: 440.0, shaker: 'accent' },
  { bass: 110.0, kalimba: 880.0, rim: true, shaker: 'soft' },
  { kalimba: 783.99, bass: 73.42, celesta: 1318.51, kick: true, shaker: 'soft' },
  { rhodes: CHORD_DM9, kalimbaEcho: 698.46, shaker: 'double' },
  { kalimba: 659.25, bass: 98.0, nylon: 440.0, shaker: 'accent' },
  { kalimba: 523.25, rim: true, shaker: 'soft' },

  // === BAR 7 (Gm9): Golden Sunset Garden ===
  { bass: 98.0, rhodes: CHORD_GM9, pad: PAD_GM, kalimba: 587.33, celesta: 1174.66, kick: true, shaker: 'soft' },
  { nylon: 349.23, shaker: 'soft' },
  { kalimba: 659.25, nylon: 440.0, shaker: 'accent' },
  { bass: 146.83, kalimba: 698.46, rim: true, shaker: 'soft' },
  { kalimba: 587.33, bass: 98.0, nylon: 466.16, kick: true, shaker: 'soft' },
  { rhodes: CHORD_GM9, kalimbaEcho: 523.25, shaker: 'double' },
  { kalimba: 466.16, bass: 116.54, celesta: 932.33, shaker: 'accent' },
  { kalimba: 523.25, rim: true, shaker: 'soft' },

  // === BAR 8 (C9sus4 -> F Resolution): Gentle Uplifting Loop Back ===
  { bass: 130.81, rhodes: CHORD_C13SUS, pad: PAD_C, kalimba: 587.33, celesta: 1174.66, kick: true, shaker: 'soft' },
  { nylon: 392.0, shaker: 'soft' },
  { kalimba: 659.25, nylon: 466.16, shaker: 'accent' },
  { bass: 98.0, kalimba: 783.99, rim: true, shaker: 'soft' },
  { kalimba: 698.46, bass: 130.81, celesta: 1396.91, kick: true, shaker: 'soft' },
  { rhodes: CHORD_C13SUS, kalimbaEcho: 659.25, shaker: 'double' },
  { kalimba: 587.33, bass: 146.83, celesta: 1046.5, shaker: 'accent' },
  { kalimba: 523.25, rim: true, shaker: 'double' },
];

class FarmAudioEngine {
  private ctx: AudioContext | null = null;
  private masterMusicBus: GainNode | null = null;
  private masterSfxBus: GainNode | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private musicRunning = false;
  private musicVolume = 0.85;
  private sfxVolume = 0.9;
  private musicMood: MusicMoodMode = 'day';
  private activeStepMs = 265;
  private stepIndex = 0;
  private timerId: number | null = null;
  private cityAmbienceTimerId: number | null = null;
  private cityAmbienceEnabled = false;
  private ambienceStep = 0;
  private currentCityDistrict = 'overview';
  private currentCityWeather = 'clear';
  private currentCityTime = 'morning';
  private noiseBuffer: AudioBuffer | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(AUDIO_VOLS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<FarmAudioSettings>;
          if (typeof parsed.musicVolume === 'number') {
            this.musicVolume = Math.max(0, Math.min(1, parsed.musicVolume));
          }
          if (typeof parsed.sfxVolume === 'number') {
            this.sfxVolume = Math.max(0, Math.min(1, parsed.sfxVolume));
          }
        }
      } catch {
        // Ignore storage read failure
      }
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
      this.noiseBuffer = null;
      this.masterMusicBus = null;
      this.masterSfxBus = null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private getMusicBus(ctx: AudioContext): AudioNode {
    if (this.masterMusicBus) return this.masterMusicBus;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolume * 0.92, ctx.currentTime);

    const warmthFilter = ctx.createBiquadFilter();
    warmthFilter.type = 'lowshelf';
    warmthFilter.frequency.setValueAtTime(160, ctx.currentTime);
    warmthFilter.gain.setValueAtTime(2.2, ctx.currentTime);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-18, ctx.currentTime);
    compressor.knee.setValueAtTime(20, ctx.currentTime);
    compressor.ratio.setValueAtTime(2.8, ctx.currentTime);
    compressor.attack.setValueAtTime(0.008, ctx.currentTime);
    compressor.release.setValueAtTime(0.18, ctx.currentTime);

    masterGain.connect(warmthFilter);
    warmthFilter.connect(compressor);
    compressor.connect(ctx.destination);
    this.masterMusicBus = masterGain;
    return masterGain;
  }

  private getSfxBus(ctx: AudioContext): AudioNode {
    if (this.masterSfxBus) return this.masterSfxBus;
    const sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolume, ctx.currentTime);
    sfxGain.connect(ctx.destination);
    this.masterSfxBus = sfxGain;
    return sfxGain;
  }

  public getAudioSettings(): FarmAudioSettings {
    return {
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      mood: this.musicMood,
    };
  }

  public setVolumeLevels(
    musicOrOpts: number | { musicVolume?: number; sfxVolume?: number },
    sfxLevel?: number
  ) {
    const opts =
      typeof musicOrOpts === 'number'
        ? { musicVolume: musicOrOpts, sfxVolume: sfxLevel }
        : musicOrOpts;
    if (typeof opts.musicVolume === 'number') {
      this.musicVolume = Math.max(0, Math.min(1, opts.musicVolume));
    }
    if (typeof opts.sfxVolume === 'number') {
      this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          AUDIO_VOLS_KEY,
          JSON.stringify({ musicVolume: this.musicVolume, sfxVolume: this.sfxVolume })
        );
      } catch {
        // Ignore storage errors
      }
    }
    if (this.ctx) {
      if (this.masterMusicBus) {
        this.masterMusicBus.gain.setTargetAtTime(
          this.musicMuted ? 0 : this.musicVolume * 0.92,
          this.ctx.currentTime,
          0.02
        );
      }
      if (this.masterSfxBus) {
        this.masterSfxBus.gain.setTargetAtTime(
          this.sfxMuted ? 0 : this.sfxVolume,
          this.ctx.currentTime,
          0.02
        );
      }
    }
  }

  public setMusicMood(mood: MusicMoodMode) {
    if (this.musicMood === mood) return;
    this.musicMood = mood;
    const nextStepMs = MOOD_STEP_MS[mood] || 265;
    if (this.musicRunning && nextStepMs !== this.activeStepMs) {
      this.stopMusic();
      this.startMusicLoop();
    }
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 0.6);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Soft pink-ish filtered random noise for warmer shakers, wind & rain
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.16;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
    destination?: AudioNode
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq && endFreq > 0) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, startTime + duration);
    }
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.014, duration * 0.22));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(destination ?? ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.025);
  }

  // 1. Warm Rhodes Electric Piano Chords with gentle tine bell attack
  private playRhodesChord(ctx: AudioContext, chord: readonly number[], startTime: number, duration = 0.65) {
    const bus = this.getMusicBus(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, startTime);
    filter.frequency.exponentialRampToValueAtTime(980, startTime + duration);
    filter.connect(bus);

    chord.forEach((f, idx) => {
      const voiceTime = startTime + idx * 0.012;
      this.playTone(ctx, f, voiceTime, duration, 'sine', 0.015, undefined, filter);
      this.playTone(ctx, f * 1.003, voiceTime, duration * 0.9, 'triangle', 0.007, undefined, filter);
      // Soft Rhodes tine bell attack on upper voices
      if (idx >= 2) {
        this.playTone(ctx, f * 2, voiceTime, 0.09, 'sine', 0.004, undefined, filter);
      }
    });
  }

  // 2. Cozy Wooden Kalimba / Marimba Lead Melody
  private playKalimbaLead(ctx: AudioContext, freq: number, startTime: number, duration = 0.34, peakGain = 0.036) {
    const bus = this.getMusicBus(ctx);
    // Warm woody sine fundamental
    this.playTone(ctx, freq, startTime, duration, 'sine', peakGain, undefined, bus);
    // Subtle soft triangle body
    this.playTone(ctx, freq, startTime, duration * 0.55, 'triangle', peakGain * 0.32, undefined, bus);
    // Crisp percussive kalimba tine transient
    this.playTone(ctx, freq * 2.95, startTime, 0.042, 'sine', peakGain * 0.22, freq * 2.8, bus);
  }

  // 3. Soft Nylon Acoustic Pluck Arpeggio
  private playNylonPluck(ctx: AudioContext, freq: number, startTime: number, peakGain = 0.022) {
    const bus = this.getMusicBus(ctx);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4.2, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.3), startTime + 0.18);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(startTime);
    osc.stop(startTime + 0.3);
  }

  // 4. Smooth Fretless / Upright Sub-Bass
  private playWarmBass(ctx: AudioContext, freq: number, startTime: number) {
    const bus = this.getMusicBus(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, startTime);
    filter.connect(bus);

    this.playTone(ctx, freq, startTime, 0.38, 'sine', 0.085, undefined, filter);
    this.playTone(ctx, freq * 2, startTime, 0.18, 'triangle', 0.022, undefined, filter);
  }

  // 5. Lush Warm Pad Swell
  private playAtmospherePad(ctx: AudioContext, notes: readonly number[], startTime: number) {
    const bus = this.getMusicBus(ctx);
    notes.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, startTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(0.011, startTime + 0.28);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 1.85);

      osc.connect(gain);
      gain.connect(bus);
      osc.start(startTime);
      osc.stop(startTime + 1.9);
    });
  }

  // 6. Airy Music-Box Celesta Countermelody
  private playCelestaSparkle(ctx: AudioContext, freq: number, startTime: number) {
    const bus = this.getMusicBus(ctx);
    this.playTone(ctx, freq, startTime, 0.36, 'sine', 0.014, undefined, bus);
    this.playTone(ctx, freq * 2, startTime, 0.12, 'sine', 0.005, undefined, bus);
  }

  // 7. Cozy Lo-Fi Bossa Rhythm Section
  private playSoftKick(ctx: AudioContext, startTime: number) {
    const bus = this.getMusicBus(ctx);
    this.playTone(ctx, 102, startTime, 0.12, 'sine', 0.075, 44, bus);
  }

  private playWoodRim(ctx: AudioContext, startTime: number) {
    const bus = this.getMusicBus(ctx);
    this.playTone(ctx, 1180, startTime, 0.036, 'triangle', 0.018, 860, bus);
    this.playFilteredNoise(ctx, startTime, 0.032, 'bandpass', 2100, 1400, 0.012, bus);
  }

  private playBrushedShaker(ctx: AudioContext, startTime: number, mode: 'soft' | 'accent' | 'double') {
    const bus = this.getMusicBus(ctx);
    if (mode === 'accent') {
      this.playFilteredNoise(ctx, startTime, 0.055, 'highpass', 4800, 6200, 0.016, bus);
    } else if (mode === 'double') {
      this.playFilteredNoise(ctx, startTime, 0.038, 'highpass', 5200, 6400, 0.012, bus);
      this.playFilteredNoise(ctx, startTime + 0.132, 0.042, 'highpass', 4800, 6000, 0.01, bus);
    } else {
      this.playFilteredNoise(ctx, startTime, 0.035, 'highpass', 5400, 6800, 0.009, bus);
    }
  }

  private playFilteredNoise(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    peakGain: number,
    destination?: AudioNode
  ) {
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqStart, startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startTime + duration);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination ?? this.getSfxBus(ctx));
    src.start(startTime);
    src.stop(startTime + duration + 0.025);
  }

  public unlockAndStartMusic(sfxMuted: boolean, musicMuted: boolean) {
    this.sfxMuted = sfxMuted;
    this.musicMuted = musicMuted;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.masterMusicBus) {
      this.masterMusicBus.gain.setTargetAtTime(musicMuted ? 0 : this.musicVolume * 0.92, ctx.currentTime, 0.02);
    }
    if (this.masterSfxBus) {
      this.masterSfxBus.gain.setTargetAtTime(sfxMuted ? 0 : this.sfxVolume, ctx.currentTime, 0.02);
    }
    if (!this.musicMuted && !this.musicRunning) {
      this.startMusicLoop();
    }
  }

  public setMutedState(sfxMuted: boolean, musicMuted: boolean) {
    this.sfxMuted = sfxMuted;
    this.musicMuted = musicMuted;
    if (this.ctx) {
      if (this.masterMusicBus) {
        this.masterMusicBus.gain.setTargetAtTime(musicMuted ? 0 : this.musicVolume * 0.92, this.ctx.currentTime, 0.02);
      }
      if (this.masterSfxBus) {
        this.masterSfxBus.gain.setTargetAtTime(sfxMuted ? 0 : this.sfxVolume, this.ctx.currentTime, 0.02);
      }
    }
    if (musicMuted) {
      this.stopMusic();
    } else {
      const ctx = this.ensureContext();
      if (ctx && !this.musicRunning) {
        this.startMusicLoop();
      }
    }
  }

  public startMusicLoop() {
    if (typeof window === 'undefined' || this.musicMuted || this.musicRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicRunning = true;

    const stepMs = MOOD_STEP_MS[this.musicMood] || 265;
    this.activeStepMs = stepMs;
    const tick = () => {
      if (!this.musicRunning || this.musicMuted) return;
      const audio = this.ensureContext();
      if (!audio || audio.state !== 'running') return;

      const idx = this.stepIndex % LIFETOWN_THEME_SEQUENCE.length;
      const step = LIFETOWN_THEME_SEQUENCE[idx];
      const now = audio.currentTime + 0.02;
      const mood = this.musicMood;
      const echoOffset = (stepMs / 1000) * 0.5;

      if (step.kick) this.playSoftKick(audio, now);
      if (step.rim && mood !== 'evening_lofi') this.playWoodRim(audio, now);
      if (step.shaker) {
        if (mood !== 'evening_lofi' || step.shaker === 'soft') {
          this.playBrushedShaker(audio, now, step.shaker);
        }
      }
      if (step.bass) this.playWarmBass(audio, step.bass, now);
      if (step.pad) this.playAtmospherePad(audio, step.pad, now);
      if (step.rhodes) this.playRhodesChord(audio, step.rhodes, now, mood === 'evening_lofi' ? 0.85 : 0.72);
      if (step.nylon) this.playNylonPluck(audio, step.nylon, now, mood === 'rush' ? 0.024 : 0.018);
      if (step.kalimba) {
        this.playKalimbaLead(
          audio,
          mood === 'rush' ? step.kalimba * 1.0 : step.kalimba,
          now,
          mood === 'evening_lofi' ? 0.4 : 0.34,
          mood === 'evening_lofi' ? 0.028 : 0.036
        );
      }
      if (step.kalimbaEcho) this.playKalimbaLead(audio, step.kalimbaEcho, now + echoOffset, 0.24, 0.02);
      if (step.celesta && mood !== 'evening_lofi') this.playCelestaSparkle(audio, step.celesta, now);

      this.stepIndex += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, stepMs);
  }

  public stopMusic() {
    this.musicRunning = false;
    if (this.timerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public playSfx(type: FarmSfxType) {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sfxBus = this.getSfxBus(ctx);
    const now = ctx.currentTime;

    try {
      switch (type) {
        case 'tap':
          // Crisp tactile wooden marimba bubble tap
          this.playTone(ctx, 640, now, 0.048, 'sine', 0.055, 790);
          this.playTone(ctx, 1280, now, 0.024, 'triangle', 0.018);
          break;
        case 'open':
          // Breezy welcoming two-note F-major sparkle chime
          this.playTone(ctx, 523.25, now, 0.085, 'sine', 0.052, 587.33);
          this.playTone(ctx, 698.46, now + 0.052, 0.12, 'sine', 0.055, 783.99);
          break;
        case 'close':
          // Soft descending cushion marimba tap
          this.playTone(ctx, 587.33, now, 0.065, 'sine', 0.045, 440);
          this.playTone(ctx, 392.0, now + 0.045, 0.08, 'sine', 0.035, 329.63);
          break;
        case 'till':
          // Warm earthy soil thud + soft shovel crunch
          this.playFilteredNoise(ctx, now, 0.14, 'lowpass', 540, 150, 0.085);
          this.playTone(ctx, 155, now, 0.11, 'sine', 0.075, 82);
          break;
        case 'plant':
          // Botanical upward seed pop trio (F5 -> G5 -> A5 -> C6)
          this.playTone(ctx, 440.0, now, 0.065, 'sine', 0.052, 523.25);
          this.playTone(ctx, 587.33, now + 0.055, 0.075, 'sine', 0.055, 698.46);
          this.playTone(ctx, 783.99, now + 0.11, 0.11, 'sine', 0.05, 880.0);
          break;
        case 'water':
          // Refreshing water pour + sparkling droplet bubbles
          this.playFilteredNoise(ctx, now, 0.25, 'bandpass', 850, 1750, 0.065);
          this.playTone(ctx, 540, now + 0.025, 0.08, 'sine', 0.045, 920);
          this.playTone(ctx, 680, now + 0.095, 0.09, 'sine', 0.048, 1180);
          this.playTone(ctx, 880, now + 0.165, 0.09, 'sine', 0.035, 1420);
          break;
        case 'fertilize':
          // Warm nutrient shimmer triad (F5 -> A5 -> C6 -> E6)
          [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.048, 0.16, 'sine', 0.048);
          });
          break;
        case 'golden':
          // Radiant golden harp glissando
          [587.33, 698.46, 880.0, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.042, 0.24, 'sine', 0.052);
            this.playTone(ctx, f * 2, now + i * 0.042, 0.11, 'sine', 0.015);
          });
          break;
        case 'harvest':
          // Crisp leaf pluck + cheerful harvest triad
          this.playFilteredNoise(ctx, now, 0.08, 'highpass', 2000, 3600, 0.042);
          this.playTone(ctx, 587.33, now + 0.015, 0.09, 'sine', 0.065);
          this.playTone(ctx, 783.99, now + 0.075, 0.11, 'sine', 0.065);
          this.playTone(ctx, 1046.5, now + 0.135, 0.16, 'sine', 0.06);
          break;
        case 'coin':
          // Crisp warm metallic bell double-clink (F6 -> A6)
          this.playTone(ctx, 1396.91, now, 0.11, 'sine', 0.062);
          this.playTone(ctx, 1760.0, now + 0.058, 0.24, 'sine', 0.068);
          this.playTone(ctx, 2793.83, now + 0.058, 0.15, 'sine', 0.018);
          break;
        case 'gem':
          // Crystalline diamond celesta cascade
          [1046.5, 1396.91, 1760.0, 2093.0].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.038, 0.22, 'sine', 0.048);
            this.playTone(ctx, f * 1.5, now + i * 0.038, 0.12, 'sine', 0.015);
          });
          break;
        case 'build':
          // Warm wooden mallet taps + cozy completed home chord (no harsh square waves)
          this.playTone(ctx, 210, now, 0.055, 'triangle', 0.06, 130);
          this.playTone(ctx, 260, now + 0.09, 0.055, 'triangle', 0.06, 155);
          this.playTone(ctx, 523.25, now + 0.17, 0.14, 'sine', 0.058);
          this.playTone(ctx, 698.46, now + 0.23, 0.2, 'sine', 0.062);
          this.playTone(ctx, 880.0, now + 0.28, 0.24, 'sine', 0.05);
          break;
        case 'weed':
          // Clean garden snip + breezy chime
          this.playFilteredNoise(ctx, now, 0.11, 'bandpass', 1500, 620, 0.06);
          this.playTone(ctx, 493.88, now + 0.055, 0.095, 'sine', 0.048, 698.46);
          break;
        case 'truck':
          // Friendly EV city delivery chime + warm two-tone horn
          this.playTone(ctx, 164.81, now, 0.28, 'sine', 0.032, 220);
          this.playTone(ctx, 523.25, now + 0.07, 0.095, 'triangle', 0.052);
          this.playTone(ctx, 659.25, now + 0.18, 0.16, 'triangle', 0.058);
          break;
        case 'levelUp':
        case 'gift':
          // Warm celebratory Fmaj9 celesta fanfare
          [523.25, 659.25, 783.99, 1046.5, 1396.91].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.07, 0.3, 'sine', 0.06);
            this.playTone(ctx, f * 0.5, now + i * 0.07, 0.24, 'triangle', 0.022);
          });
          break;
        case 'chicken':
          this.playTone(ctx, 840, now, 0.055, 'triangle', 0.045, 1120);
          this.playTone(ctx, 900, now + 0.075, 0.055, 'triangle', 0.045, 1180);
          this.playTone(ctx, 790, now + 0.15, 0.085, 'sine', 0.04, 610);
          break;
        case 'cow': {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(520, now);
          filter.connect(sfxBus);
          this.playTone(ctx, 152, now, 0.36, 'triangle', 0.055, 128, filter);
          this.playTone(ctx, 304, now, 0.32, 'sine', 0.028, 256, filter);
          break;
        }
        case 'sheep':
          for (let i = 0; i < 4; i += 1) {
            this.playTone(ctx, i % 2 === 0 ? 440 : 418, now + i * 0.06, 0.058, 'sine', 0.045);
          }
          break;
        case 'duck': {
          const filter = ctx.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(980, now);
          filter.connect(sfxBus);
          this.playTone(ctx, 610, now, 0.075, 'triangle', 0.055, 470, filter);
          this.playTone(ctx, 590, now + 0.1, 0.085, 'triangle', 0.055, 450, filter);
          break;
        }
        case 'wheelTick':
          this.playTone(ctx, 980, now, 0.032, 'sine', 0.048, 760);
          break;
        case 'siren':
          this.playTone(ctx, 698.46, now, 0.15, 'sine', 0.05, 880);
          this.playTone(ctx, 880, now + 0.15, 0.15, 'sine', 0.045, 698.46);
          this.playTone(ctx, 698.46, now + 0.31, 0.15, 'sine', 0.042, 880);
          break;
      }
    } catch {
      // Ignore autoplay errors gracefully
    }
  }

  public startCityAmbience(district: string, weather: string, timeOfDay: string) {
    this.currentCityDistrict = district;
    this.currentCityWeather = weather;
    this.currentCityTime = timeOfDay;
    this.cityAmbienceEnabled = true;
    if (this.cityAmbienceTimerId !== null || typeof window === 'undefined') return;

    const pulse = () => {
      if (!this.cityAmbienceEnabled || this.musicMuted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const bus = this.getMusicBus(ctx);
      const now = ctx.currentTime;
      const step = this.ambienceStep;
      this.ambienceStep += 1;

      try {
        if (this.currentCityWeather === 'rain') {
          this.playFilteredNoise(ctx, now, 0.85, 'bandpass', 950, 1250, 0.011, bus);
          if (step % 2 === 0) {
            this.playTone(ctx, 1174.66, now + 0.22, 0.11, 'sine', 0.006, 987.77, bus);
          }
        }
        if (this.currentCityDistrict === 'temple') {
          // Serene singing bowl harmonic bloom
          this.playTone(ctx, 293.66, now, 1.8, 'sine', 0.012, 292.5, bus);
          this.playTone(ctx, 587.33, now + 0.08, 1.3, 'sine', 0.005, undefined, bus);
        } else if (
          this.currentCityDistrict === 'gardens' ||
          (this.currentCityDistrict === 'overview' && this.currentCityTime !== 'night')
        ) {
          // Soft musical sunlit garden breeze + gentle flute bird motif
          const birdNotes = [1396.91, 1567.98, 1760.0];
          const root = birdNotes[step % birdNotes.length];
          this.playTone(ctx, root, now + 0.08, 0.075, 'sine', 0.007, root * 1.18, bus);
          this.playTone(ctx, root * 1.12, now + 0.19, 0.09, 'sine', 0.006, root * 1.33, bus);
        } else if (this.currentCityDistrict === 'market' || this.currentCityDistrict === 'shops') {
          const cafeArp = [523.25, 587.33, 698.46, 880.0];
          const note = cafeArp[step % cafeArp.length];
          this.playTone(ctx, note, now, 0.28, 'sine', 0.01, undefined, bus);
        } else {
          // Calm city twilight / night Rhodes dyad shimmer
          const dyad =
            this.currentCityTime === 'night'
              ? ([293.66, 349.23, 440.0] as const)
              : ([349.23, 440.0, 523.25] as const);
          this.playTone(ctx, dyad[step % dyad.length], now, 0.72, 'sine', 0.008, undefined, bus);
        }
      } catch {
        // Ignore ambient Web Audio glitches
      }
    };

    pulse();
    this.cityAmbienceTimerId = window.setInterval(pulse, 2600);
  }

  public stopCityAmbience() {
    this.cityAmbienceEnabled = false;
    if (this.cityAmbienceTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.cityAmbienceTimerId);
      this.cityAmbienceTimerId = null;
    }
  }
}

export const farmAudio = new FarmAudioEngine();
