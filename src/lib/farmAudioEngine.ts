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
  | 'siren'
  | 'systemDing'
  | 'jump'
  | 'boost'
  | 'firework'
  | 'combo';

export type MusicMoodMode = 'day' | 'evening_lofi' | 'rush';

export interface FarmAudioSettings {
  musicVolume: number;
  sfxVolume: number;
  mood: MusicMoodMode;
}

const AUDIO_VOLS_KEY = 'lifetown_audio_vols_v1';

// Bright major-pentatonic city theme: upbeat, clear, and more suitable for active play.
const AMBIENT_BRIGHT_NOTES = [
  261.63, // C4
  293.66, // D4
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
] as const;

const AMBIENT_CHORD_TONES: ReadonlyArray<readonly [number, number]> = [
  [261.63, 392.0], // C - G
  [220.0, 329.63], // A - E
  [293.66, 440.0], // D - A
  [196.0, 293.66], // G - D
];

class FarmAudioEngine {
  private ctx: AudioContext | null = null;
  private masterOutputChain: AudioNode | null = null;
  private masterMusicBus: GainNode | null = null;
  private masterSfxBus: GainNode | null = null;
  private sfxMuted = false;
  private musicMuted = false;
  private musicRunning = false;
  private musicVolume = 0.72;
  private sfxVolume = 0.78;
  private musicMood: MusicMoodMode = 'day';
  private musicTimerId: number | null = null;
  private phraseIndex = 0;

  private breezeSource: AudioBufferSourceNode | null = null;
  private breezeGain: GainNode | null = null;
  private breezeFilter: BiquadFilterNode | null = null;

  private cityAmbienceTimerId: number | null = null;
  private cityAmbienceEnabled = false;
  private ambienceStep = 0;
  private currentCityDistrict = 'overview';
  private currentCityWeather = 'clear';
  private currentCityTime = 'morning';
  private currentCityTheme = 'normal';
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
      this.masterOutputChain = null;
      this.masterMusicBus = null;
      this.masterSfxBus = null;
      this.breezeSource = null;
      this.breezeGain = null;
      this.breezeFilter = null;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /**
   * Shared anti-clipping master bus:
   * - Soft warmth lowpass (3200 Hz) prevents mobile/laptop speaker buzz & crackle
   * - High-ratio soft-knee DynamicsCompressor acts as a clean brickwall limiter
   * - Conservative headroom gain prevents DAC clipping when multiple voices overlap
   */
  private getMasterOutput(ctx: AudioContext): AudioNode {
    if (this.masterOutputChain) return this.masterOutputChain;

    const speakerGuard = ctx.createBiquadFilter();
    speakerGuard.type = 'lowpass';
    speakerGuard.frequency.setValueAtTime(3200, ctx.currentTime);
    speakerGuard.Q.setValueAtTime(0.5, ctx.currentTime);

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-16, ctx.currentTime);
    limiter.knee.setValueAtTime(16, ctx.currentTime);
    limiter.ratio.setValueAtTime(12, ctx.currentTime);
    limiter.attack.setValueAtTime(0.004, ctx.currentTime);
    limiter.release.setValueAtTime(0.24, ctx.currentTime);

    const headroom = ctx.createGain();
    headroom.gain.setValueAtTime(0.62, ctx.currentTime);

    speakerGuard.connect(limiter);
    limiter.connect(headroom);
    headroom.connect(ctx.destination);

    this.masterOutputChain = speakerGuard;
    return speakerGuard;
  }

  private getMusicBus(ctx: AudioContext): AudioNode {
    if (this.masterMusicBus) return this.masterMusicBus;
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(this.musicMuted ? 0 : this.musicVolume * 0.65, ctx.currentTime);
    masterGain.connect(this.getMasterOutput(ctx));
    this.masterMusicBus = masterGain;
    return masterGain;
  }

  private getSfxBus(ctx: AudioContext): AudioNode {
    if (this.masterSfxBus) return this.masterSfxBus;
    const sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(this.sfxMuted ? 0 : this.sfxVolume * 0.75, ctx.currentTime);
    sfxGain.connect(this.getMasterOutput(ctx));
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
          this.musicMuted ? 0 : this.musicVolume * 0.65,
          this.ctx.currentTime,
          0.04
        );
      }
      if (this.masterSfxBus) {
        this.masterSfxBus.gain.setTargetAtTime(
          this.sfxMuted ? 0 : this.sfxVolume * 0.75,
          this.ctx.currentTime,
          0.03
        );
      }
    }
  }

  public setMusicMood(mood: MusicMoodMode) {
    this.musicMood = mood;
    if (this.ctx && this.breezeFilter) {
      const targetFreq = mood === 'evening_lofi' ? 620 : mood === 'rush' ? 760 : 680;
      this.breezeFilter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.4);
    }
  }

  /**
   * Seamless looping brown/pink natural air buffer (zero harsh high-frequency hiss).
   */
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.floor(ctx.sampleRate * 3.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.025 * white) / 1.025;
      data[i] = lastOut * 1.8;
    }
    // Smooth crossfade at loop boundaries so looping never clicks
    const fadeSamples = Math.min(4096, Math.floor(len * 0.1));
    for (let i = 0; i < fadeSamples; i += 1) {
      const t = i / fadeSamples;
      data[i] *= t;
      data[len - 1 - i] *= t;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /**
   * Click-free pure tone helper: always routes to sfxBus (or explicit bus),
   * uses smooth attack & release ramps so oscillators never pop on start/stop.
   */
  private playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
    destination?: AudioNode,
    attackSec = 0.018
  ) {
    const safeStart = Math.max(ctx.currentTime + 0.005, startTime);
    const safeDuration = Math.max(0.06, duration);
    const safeAttack = Math.min(attackSec, safeDuration * 0.35);
    const safeGain = Math.min(0.08, Math.max(0.001, peakGain));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, safeStart);
    if (endFreq && endFreq > 0) {
      osc.frequency.linearRampToValueAtTime(endFreq, safeStart + safeDuration);
    }

    gain.gain.setValueAtTime(0, safeStart);
    gain.gain.linearRampToValueAtTime(safeGain, safeStart + safeAttack);
    gain.gain.setTargetAtTime(0, safeStart + safeAttack, Math.max(0.025, (safeDuration - safeAttack) * 0.32));

    osc.connect(gain);
    gain.connect(destination ?? this.getSfxBus(ctx));
    osc.start(safeStart);
    osc.stop(safeStart + safeDuration + 0.18);
  }

  /**
   * Bright acoustic felt-pad / harmonic swell for an upbeat town theme.
   */
  private playBrightAcousticBloom(
    ctx: AudioContext,
    freqA: number,
    freqB: number,
    startTime: number,
    duration = 3.2,
    peakGain = 0.018
  ) {
    const bus = this.getMusicBus(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1480, startTime);
    filter.Q.setValueAtTime(0.4, startTime);
    filter.connect(bus);

    this.playTone(ctx, freqA, startTime, duration, 'sine', peakGain, undefined, filter, 0.24);
    this.playTone(ctx, freqB, startTime + 0.14, duration * 0.9, 'sine', peakGain * 0.72, undefined, filter, 0.26);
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
    const safeStart = Math.max(ctx.currentTime + 0.005, startTime);
    const safeDuration = Math.max(0.06, duration);
    const safeGain = Math.min(0.06, Math.max(0.001, peakGain));

    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.min(2600, freqStart), safeStart);
    filter.frequency.linearRampToValueAtTime(Math.min(2600, Math.max(80, freqEnd)), safeStart + safeDuration);
    filter.Q.setValueAtTime(0.6, safeStart);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, safeStart);
    gain.gain.linearRampToValueAtTime(safeGain, safeStart + Math.min(0.03, safeDuration * 0.3));
    gain.gain.setTargetAtTime(0, safeStart + safeDuration * 0.4, safeDuration * 0.28);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(destination ?? this.getSfxBus(ctx));
    src.start(safeStart);
    src.stop(safeStart + safeDuration + 0.16);
  }

  private startSoftBreezeBed(ctx: AudioContext) {
    if (this.breezeSource || this.musicMuted) return;
    try {
      const bus = this.getMusicBus(ctx);
      const src = ctx.createBufferSource();
      src.buffer = this.getNoiseBuffer(ctx);
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.musicMood === 'evening_lofi' ? 620 : 680, ctx.currentTime);
      filter.Q.setValueAtTime(0.4, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setTargetAtTime(0.012, ctx.currentTime, 0.8);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(ctx.currentTime + 0.02);

      this.breezeSource = src;
      this.breezeFilter = filter;
      this.breezeGain = gain;
    } catch {
      // Ignore if AudioContext is locked
    }
  }

  private stopSoftBreezeBed() {
    if (this.breezeSource) {
      try {
        if (this.ctx && this.breezeGain) {
          this.breezeGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        }
        this.breezeSource.stop((this.ctx?.currentTime || 0) + 0.25);
      } catch {
        // Ignore stop error
      }
      this.breezeSource = null;
      this.breezeGain = null;
      this.breezeFilter = null;
    }
  }

  public unlockAndStartMusic(sfxMuted: boolean, musicMuted: boolean) {
    this.sfxMuted = sfxMuted;
    this.musicMuted = musicMuted;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.masterMusicBus) {
      this.masterMusicBus.gain.setTargetAtTime(musicMuted ? 0 : this.musicVolume * 0.65, ctx.currentTime, 0.04);
    }
    if (this.masterSfxBus) {
      this.masterSfxBus.gain.setTargetAtTime(sfxMuted ? 0 : this.sfxVolume * 0.75, ctx.currentTime, 0.03);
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
        this.masterMusicBus.gain.setTargetAtTime(musicMuted ? 0 : this.musicVolume * 0.65, this.ctx.currentTime, 0.04);
      }
      if (this.masterSfxBus) {
        this.masterSfxBus.gain.setTargetAtTime(sfxMuted ? 0 : this.sfxVolume * 0.75, this.ctx.currentTime, 0.03);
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

  /**
   * Non-MIDI Organic Ambient Soundscape:
   * Gentle natural breeze + sparse, soft felt-harmonic chords every ~3.8 seconds.
   * Zero step-sequencer notes, zero drum machine clicks, zero clipping.
   */
  public startMusicLoop() {
    if (typeof window === 'undefined' || this.musicMuted || this.musicRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.musicRunning = true;
    this.startSoftBreezeBed(ctx);

    const pulseSoundscape = () => {
      if (!this.musicRunning || this.musicMuted) return;
      const audio = this.ensureContext();
      if (!audio || audio.state !== 'running') return;
      if (!this.breezeSource) {
        this.startSoftBreezeBed(audio);
      }

      const now = audio.currentTime + 0.06;
      const chord = AMBIENT_CHORD_TONES[this.phraseIndex % AMBIENT_CHORD_TONES.length];
      const melodyNote = AMBIENT_BRIGHT_NOTES[(this.phraseIndex * 3) % AMBIENT_BRIGHT_NOTES.length];
      const bus = this.getMusicBus(audio);

      this.playBrightAcousticBloom(
        audio,
        chord[0],
        chord[1],
        now,
        this.musicMood === 'evening_lofi' ? 2.2 : 2.4,
        this.musicMood === 'evening_lofi' ? 0.014 : 0.018
      );

      if (this.phraseIndex % 2 === 0) {
        this.playTone(audio, melodyNote, now + 0.45, 0.75, 'triangle', 0.014, melodyNote * 1.03, bus, 0.028);
      }

      this.phraseIndex += 1;
    };

    pulseSoundscape();
    this.musicTimerId = window.setInterval(pulseSoundscape, 3000);
  }

  public stopMusic() {
    this.musicRunning = false;
    this.stopSoftBreezeBed();
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  public playSfx(type: FarmSfxType) {
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sfxBus = this.getSfxBus(ctx);
    const now = ctx.currentTime + 0.008;

    try {
      switch (type) {
        case 'tap':
          this.playTone(ctx, 540, now, 0.065, 'sine', 0.036, 620, sfxBus, 0.012);
          break;
        case 'open':
          this.playTone(ctx, 440.0, now, 0.11, 'sine', 0.038, 493.88, sfxBus, 0.016);
          this.playTone(ctx, 587.33, now + 0.055, 0.14, 'sine', 0.038, 659.25, sfxBus, 0.016);
          break;
        case 'close':
          this.playTone(ctx, 523.25, now, 0.08, 'sine', 0.032, 440, sfxBus, 0.014);
          this.playTone(ctx, 392.0, now + 0.045, 0.1, 'sine', 0.026, 349.23, sfxBus, 0.014);
          break;
        case 'till':
          this.playFilteredNoise(ctx, now, 0.16, 'lowpass', 420, 140, 0.042, sfxBus);
          this.playTone(ctx, 145, now, 0.12, 'sine', 0.048, 86, sfxBus, 0.016);
          break;
        case 'plant':
          this.playTone(ctx, 392.0, now, 0.09, 'sine', 0.038, 440.0, sfxBus, 0.016);
          this.playTone(ctx, 523.25, now + 0.065, 0.12, 'sine', 0.038, 587.33, sfxBus, 0.016);
          break;
        case 'water':
          this.playFilteredNoise(ctx, now, 0.26, 'bandpass', 620, 1100, 0.036, sfxBus);
          this.playTone(ctx, 480, now + 0.03, 0.1, 'sine', 0.03, 740, sfxBus, 0.02);
          this.playTone(ctx, 620, now + 0.11, 0.11, 'sine', 0.03, 880, sfxBus, 0.02);
          break;
        case 'fertilize':
          [440.0, 523.25, 659.25].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.055, 0.18, 'sine', 0.034, undefined, sfxBus, 0.02);
          });
          break;
        case 'golden':
          [440.0, 523.25, 659.25, 783.99, 880.0].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.05, 0.24, 'sine', 0.036, undefined, sfxBus, 0.02);
          });
          break;
        case 'harvest':
          this.playTone(ctx, 523.25, now, 0.1, 'sine', 0.042, undefined, sfxBus, 0.015);
          this.playTone(ctx, 659.25, now + 0.06, 0.13, 'sine', 0.042, undefined, sfxBus, 0.015);
          this.playTone(ctx, 783.99, now + 0.12, 0.18, 'sine', 0.04, undefined, sfxBus, 0.015);
          break;
        case 'coin':
          this.playTone(ctx, 880.0, now, 0.1, 'sine', 0.04, undefined, sfxBus, 0.014);
          this.playTone(ctx, 1174.66, now + 0.055, 0.2, 'sine', 0.042, undefined, sfxBus, 0.014);
          break;
        case 'gem':
          [783.99, 987.77, 1174.66].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.048, 0.2, 'sine', 0.036, undefined, sfxBus, 0.016);
          });
          break;
        case 'build':
          this.playTone(ctx, 196, now, 0.08, 'sine', 0.042, 130, sfxBus, 0.015);
          this.playTone(ctx, 440.0, now + 0.1, 0.16, 'sine', 0.04, undefined, sfxBus, 0.018);
          this.playTone(ctx, 587.33, now + 0.17, 0.22, 'sine', 0.042, undefined, sfxBus, 0.018);
          break;
        case 'weed':
          this.playFilteredNoise(ctx, now, 0.12, 'lowpass', 950, 420, 0.035, sfxBus);
          this.playTone(ctx, 440.0, now + 0.05, 0.11, 'sine', 0.032, 349.23, sfxBus, 0.016);
          break;
        case 'truck':
          this.playTone(ctx, 164.81, now, 0.26, 'sine', 0.028, 196, sfxBus, 0.03);
          this.playTone(ctx, 440.0, now + 0.08, 0.11, 'sine', 0.034, undefined, sfxBus, 0.018);
          this.playTone(ctx, 523.25, now + 0.19, 0.16, 'sine', 0.036, undefined, sfxBus, 0.018);
          break;
        case 'levelUp':
        case 'gift':
          [440.0, 523.25, 659.25, 880.0].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.075, 0.28, 'sine', 0.042, undefined, sfxBus, 0.02);
          });
          break;
        case 'chicken':
          this.playTone(ctx, 680, now, 0.07, 'sine', 0.034, 860, sfxBus, 0.014);
          this.playTone(ctx, 720, now + 0.085, 0.07, 'sine', 0.034, 900, sfxBus, 0.014);
          break;
        case 'cow': {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(420, now);
          filter.connect(sfxBus);
          this.playTone(ctx, 148, now, 0.38, 'sine', 0.045, 126, filter, 0.04);
          break;
        }
        case 'sheep':
          for (let i = 0; i < 3; i += 1) {
            this.playTone(ctx, i % 2 === 0 ? 420 : 398, now + i * 0.07, 0.07, 'sine', 0.034, undefined, sfxBus, 0.015);
          }
          break;
        case 'duck': {
          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(980, now);
          filter.connect(sfxBus);
          this.playTone(ctx, 540, now, 0.09, 'sine', 0.038, 430, filter, 0.015);
          this.playTone(ctx, 520, now + 0.11, 0.095, 'sine', 0.038, 410, filter, 0.015);
          break;
        }
        case 'wheelTick':
          this.playTone(ctx, 720, now, 0.045, 'sine', 0.03, 620, sfxBus, 0.012);
          break;
        case 'siren':
          this.playTone(ctx, 587.33, now, 0.18, 'sine', 0.034, 698.46, sfxBus, 0.025);
          this.playTone(ctx, 698.46, now + 0.18, 0.18, 'sine', 0.032, 587.33, sfxBus, 0.025);
          break;
        case 'systemDing':
          // Soft crystal glass "Ding!" (pure sine harmonics routed through safety limiter)
          this.playTone(ctx, 1046.5, now, 0.36, 'sine', 0.032, undefined, sfxBus, 0.014);
          this.playTone(ctx, 1567.98, now + 0.06, 0.44, 'sine', 0.026, undefined, sfxBus, 0.016);
          break;
        case 'jump':
          this.playTone(ctx, 330, now, 0.13, 'sine', 0.04, 680, sfxBus, 0.012);
          break;
        case 'boost':
          this.playFilteredNoise(ctx, now, 0.22, 'bandpass', 520, 1450, 0.038, sfxBus);
          this.playTone(ctx, 440, now, 0.14, 'triangle', 0.035, 880, sfxBus, 0.014);
          this.playTone(ctx, 659.25, now + 0.07, 0.18, 'sine', 0.032, 1046.5, sfxBus, 0.014);
          break;
        case 'combo':
          [659.25, 880.0, 1174.66].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.04, 0.14, 'sine', 0.038, undefined, sfxBus, 0.012);
          });
          break;
        case 'firework':
          this.playFilteredNoise(ctx, now, 0.28, 'bandpass', 900, 320, 0.04, sfxBus);
          [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
            this.playTone(ctx, f, now + i * 0.045, 0.24, 'sine', 0.034, undefined, sfxBus, 0.016);
          });
          break;
      }
    } catch {
      // Ignore autoplay errors gracefully
    }
  }

  public startCityAmbience(
    district: string,
    weather: string,
    timeOfDay: string,
    theme = 'normal'
  ) {
    this.currentCityDistrict = district;
    this.currentCityWeather = weather;
    this.currentCityTime = timeOfDay;
    this.currentCityTheme = theme;
    this.cityAmbienceEnabled = true;
    if (this.cityAmbienceTimerId !== null || typeof window === 'undefined') return;

    const pulse = () => {
      if (!this.cityAmbienceEnabled || this.musicMuted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== 'running') return;
      const bus = this.getMusicBus(ctx);
      const now = ctx.currentTime + 0.05;
      const step = this.ambienceStep;
      this.ambienceStep += 1;

      try {
        if (this.currentCityWeather === 'rain') {
          this.playFilteredNoise(ctx, now, 1.4, 'lowpass', 720, 540, 0.016, bus);
        }
        const themeNotes: Record<string, number> = {
          normal: 587.33,
          loy_krathong: 783.99,
          songkran: 698.46,
          science_fair: 987.77,
          japanese_village: 523.25,
          thai_village: 659.25,
          cowboy_town: 392,
          chinese_village: 739.99,
          medieval_town: 349.23,
          fantasy_realm: 880,
          futuristic_city: 1046.5,
          pirate_village: 440,
        };
        const themeNote = themeNotes[this.currentCityTheme] || themeNotes.normal;
        if (step % 2 === 0) {
          const waveform = this.currentCityTheme === 'science_fair' ||
            this.currentCityTheme === 'futuristic_city'
            ? 'triangle'
            : 'sine';
          this.playTone(ctx, themeNote, now + 0.08, 0.28, waveform, 0.005, undefined, bus, 0.035);
        }
        if (this.currentCityDistrict === 'temple') {
          this.playTone(ctx, 261.63, now, 2.2, 'sine', 0.011, 260.5, bus, 0.18);
        } else if (
          this.currentCityDistrict === 'gardens' ||
          (this.currentCityDistrict === 'overview' && this.currentCityTime !== 'night')
        ) {
          if (step % 2 === 0) {
            const softFlute = [587.33, 659.25, 783.99];
            const root = softFlute[step % softFlute.length];
            this.playTone(ctx, root, now + 0.15, 0.14, 'sine', 0.008, root * 1.08, bus, 0.035);
          }
        } else {
          const warmPad = this.currentCityTime === 'night' ? 220.0 : 293.66;
          this.playTone(ctx, warmPad, now, 1.6, 'sine', 0.008, undefined, bus, 0.22);
        }
      } catch {
        // Ignore ambient Web Audio glitches
      }
    };

    pulse();
    this.cityAmbienceTimerId = window.setInterval(pulse, 4200);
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
