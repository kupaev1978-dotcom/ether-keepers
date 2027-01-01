/** Procedural Web Audio sound and music. No external files, nothing to download. */

import { musicPatternFor } from './musicPatterns';

interface MusicTheme {
  root: number;
  tempo: number;
  accent: string;
  islandId: number;
  restoredBuildings: number;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private sfx: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicTheme: MusicTheme | null = null;
  private nextNoteTime = 0;

  soundOn = true;
  musicOn = true;

  /** Must be called from a user gesture (first tap) to satisfy iOS autoplay rules. */
  unlock(): void {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      try {
        this.ctx = new Ctor();
      } catch {
        return;
      }
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain();
      this.sfx.gain.value = 0.55;
      this.sfx.connect(this.master);
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 0.22;
      this.musicBus.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    if (this.musicOn && this.musicTheme && this.musicTimer === null) this.scheduleMusic();
  }

  suspend(): void {
    if (this.ctx && this.ctx.state === 'running') void this.ctx.suspend();
  }

  resume(): void {
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setSound(on: boolean): void {
    this.soundOn = on;
  }

  setMusic(on: boolean): void {
    this.musicOn = on;
    if (!on) this.stopMusicLoop();
    else if (this.musicTheme) this.startMusic(this.musicTheme);
  }

  private tone(
    freq: number,
    duration: number,
    opts: { type?: OscillatorType; gain?: number; delay?: number; slideTo?: number; bus?: GainNode | null } = {},
  ): void {
    const ctx = this.ctx;
    const bus = opts.bus ?? this.sfx;
    if (!ctx || !bus || !this.soundOn) return;
    const t0 = ctx.currentTime + (opts.delay ?? 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = opts.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slideTo), t0 + duration);
    const peak = opts.gain ?? 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(bus);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  playUi(): void {
    this.tone(660, 0.08, { type: 'triangle', gain: 0.14 });
    this.tone(880, 0.1, { type: 'triangle', gain: 0.1, delay: 0.04 });
  }

  playSwap(): void {
    this.tone(420, 0.09, { type: 'sine', gain: 0.1, slideTo: 560 });
  }

  playInvalid(): void {
    this.tone(180, 0.14, { type: 'sawtooth', gain: 0.07, slideTo: 120 });
  }

  /** Pitch rises with every cascade so chain reactions feel rewarding. */
  playMatch(cascade: number): void {
    const step = Math.min(cascade - 1, 8);
    const base = 392 * Math.pow(2, step / 12);
    this.tone(base, 0.16, { type: 'triangle', gain: 0.2 });
    this.tone(base * 1.5, 0.2, { type: 'sine', gain: 0.12, delay: 0.04 });
    if (cascade >= 3) this.tone(base * 2, 0.24, { type: 'sine', gain: 0.08, delay: 0.08 });
  }

  playSpecial(kind: string): void {
    switch (kind) {
      case 'rocketH':
      case 'rocketV':
        this.tone(300, 0.22, { type: 'sawtooth', gain: 0.08, slideTo: 900 });
        break;
      case 'bomb':
        this.tone(140, 0.3, { type: 'square', gain: 0.1, slideTo: 50 });
        break;
      case 'dragon':
        this.tone(520, 0.18, { type: 'sine', gain: 0.14, slideTo: 880 });
        this.tone(700, 0.22, { type: 'triangle', gain: 0.1, delay: 0.06 });
        break;
      case 'sphere':
        [0, 4, 7, 12].forEach((s, i) => this.tone(523 * Math.pow(2, s / 12), 0.22, { type: 'sine', gain: 0.12, delay: i * 0.05 }));
        break;
      default:
        this.tone(440, 0.12, { type: 'triangle', gain: 0.12 });
    }
  }

  /** Активная способность Искры: у каждой свой узнаваемый росчерк. */
  playAbility(id: string): void {
    switch (id) {
      case 'fire-breath':
        this.tone(240, 0.35, { type: 'sawtooth', gain: 0.12, slideTo: 90 });
        this.tone(480, 0.28, { type: 'triangle', gain: 0.1, slideTo: 160, delay: 0.05 });
        this.tone(120, 0.4, { type: 'sine', gain: 0.14, delay: 0.12 });
        break;
      case 'chain-lightning':
        [0, 2, 4, 7, 12].forEach((s, i) =>
          this.tone(880 * Math.pow(2, s / 12), 0.09, { type: 'square', gain: 0.07, delay: i * 0.045, slideTo: 1320 }),
        );
        break;
      case 'aether-whirl':
        [0, 3, 7, 10, 12, 7, 3].forEach((s, i) =>
          this.tone(392 * Math.pow(2, s / 12), 0.16, { type: 'sine', gain: 0.11, delay: i * 0.05 }),
        );
        break;
      case 'star-rain':
        [12, 16, 19, 24].forEach((s, i) =>
          this.tone(523 * Math.pow(2, s / 12), 0.24, { type: 'triangle', gain: 0.12, delay: i * 0.07 }),
        );
        break;
      case 'crystal-burst':
        this.tone(1320, 0.3, { type: 'sine', gain: 0.12, slideTo: 660 });
        this.tone(990, 0.34, { type: 'triangle', gain: 0.08, delay: 0.05 });
        this.tone(330, 0.36, { type: 'sine', gain: 0.12, delay: 0.1 });
        break;
      case 'heart-of-aether':
        [0, 4, 7, 12, 16, 19].forEach((s, i) =>
          this.tone(392 * Math.pow(2, s / 12), 0.4, { type: 'triangle', gain: 0.13, delay: i * 0.05 }),
        );
        this.tone(98, 0.5, { type: 'sine', gain: 0.16 });
        break;
      default:
        this.playSpecial('sphere');
    }
  }

  /** Слияния стихий: у каждого своя узнаваемая интонация. */
  playFusion(id: string): void {
    switch (id) {
      case 'steam-burst':
        this.tone(520, 0.4, { type: 'sine', gain: 0.1, slideTo: 180 });
        this.tone(260, 0.45, { type: 'triangle', gain: 0.12, delay: 0.05, slideTo: 90 });
        this.tone(780, 0.2, { type: 'sine', gain: 0.06, delay: 0.12 });
        break;
      case 'plasma-storm':
        [0, 3, 7, 12].forEach((s, i) =>
          this.tone(660 * Math.pow(2, s / 12), 0.12, { type: 'sawtooth', gain: 0.07, delay: i * 0.05, slideTo: 1320 }),
        );
        this.tone(140, 0.4, { type: 'square', gain: 0.09, delay: 0.08, slideTo: 70 });
        break;
      case 'crystal-thunder':
        this.tone(1320, 0.28, { type: 'sine', gain: 0.11, slideTo: 440 });
        this.tone(196, 0.45, { type: 'square', gain: 0.09, delay: 0.06, slideTo: 60 });
        this.tone(990, 0.25, { type: 'triangle', gain: 0.08, delay: 0.14 });
        break;
      default:
        this.playSpecial('sphere');
    }
  }

  playShuffle(): void {
    [0, 2, 4].forEach((s, i) => this.tone(330 * Math.pow(2, s / 12), 0.14, { type: 'triangle', gain: 0.1, delay: i * 0.05 }));
  }

  playWin(): void {
    const notes = [0, 4, 7, 12, 16, 19, 24];
    notes.forEach((s, i) => this.tone(523.25 * Math.pow(2, s / 12), 0.32, { type: 'triangle', gain: 0.18, delay: i * 0.09 }));
  }

  playLose(): void {
    const notes = [7, 4, 2, 0];
    notes.forEach((s, i) => this.tone(392 * Math.pow(2, s / 12), 0.34, { type: 'sine', gain: 0.15, delay: i * 0.14 }));
  }

  playStar(index: number): void {
    this.tone(880 * Math.pow(2, Math.min(index, 4) / 12), 0.25, { type: 'triangle', gain: 0.16 });
  }

  startMusic(theme: MusicTheme): void {
    this.musicTheme = theme;
    if (!this.musicOn || !this.ctx) return;
    if (this.musicTimer === null) this.scheduleMusic();
  }

  stopMusic(): void {
    this.musicTheme = null;
    this.stopMusicLoop();
  }

  private stopMusicLoop(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private scheduleMusic(): void {
    const ctx = this.ctx;
    if (!ctx || this.musicTimer !== null) return;
    this.nextNoteTime = ctx.currentTime + 0.05;
    this.musicStep = 0;
    this.musicTimer = window.setInterval(() => {
      const theme = this.musicTheme;
      if (!this.ctx || !theme || !this.musicOn || !this.musicBus) return;
      if (!this.soundOn) return;
      while (this.nextNoteTime < this.ctx.currentTime + 0.3) {
        this.scheduleMusicStep(this.nextNoteTime, theme);
        this.nextNoteTime += theme.tempo;
        this.musicStep++;
      }
    }, 60);
  }

  private scheduleMusicStep(time: number, theme: MusicTheme): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const idx = this.musicStep;
    const pattern = musicPatternFor(theme.islandId, theme.restoredBuildings);
    const position = idx % pattern.melody.length;
    const degree = pattern.melody[position] ?? null;
    const semitones = degree === null ? null : (pattern.scale[degree] ?? 0);
    const freq = semitones === null ? 0 : theme.root * Math.pow(2, semitones / 12);
    if (freq > 0) this.musicNote(freq, time, theme.tempo * 0.9, 'triangle', 0.09);

    if (pattern.bassRoots && idx % 8 === 0) {
      const bassDegree = pattern.bassRoots[Math.floor(idx / 8) % pattern.bassRoots.length] ?? 0;
      const bassSemitones = (pattern.scale[bassDegree] ?? 0) - 12;
      this.musicNote(theme.root * Math.pow(2, bassSemitones / 12), time, theme.tempo * 7.6, 'sine', 0.09);
    } else if (!pattern.bassRoots && idx % 4 === 0) {
      this.musicNote(theme.root / 2, time, theme.tempo * 3.6, 'sine', 0.11);
    }

    const waterwheelDegree = pattern.waterwheelLayer?.[position];
    if (waterwheelDegree !== null && waterwheelDegree !== undefined) {
      const waterwheelSemitones = pattern.scale[waterwheelDegree] ?? 0;
      const waterwheelFreq = theme.root * Math.pow(2, waterwheelSemitones / 12);
      this.musicNote(waterwheelFreq, time, theme.tempo * 0.46, 'sine', 0.035);
    }

    if (idx % 8 === 4 && freq > 0) {
      this.musicNote(freq * 1.5, time + theme.tempo * 0.5, theme.tempo * 0.6, 'sine', 0.045);
    }
  }

  private musicNote(freq: number, start: number, dur: number, type: OscillatorType, gain: number): void {
    const ctx = this.ctx;
    const bus = this.musicBus;
    if (!ctx || !bus) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(gain, start + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(g);
    g.connect(bus);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }
}

export const audio = new AudioEngine();
