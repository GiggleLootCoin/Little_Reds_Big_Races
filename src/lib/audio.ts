import type { RaceEventDef } from '../types/race';

type SampleId =
  | 'sleigh_bells'
  | 'jingle_oneshot'
  | 'engine_loop'
  | 'engine_rev'
  | 'hooves'
  | 'crowd_cheer'
  | 'crowd_arena'
  | 'snow_steps'
  | 'ice_skate'
  | 'winter_wind'
  | 'river_stream'
  | 'duck_quack'
  | 'duck_flock'
  | 'turkey_gobble'
  | 'turkey_wild'
  | 'train_loop'
  | 'train_whistle'
  | 'airhorn'
  | 'fanfare_brass';

const SAMPLE_IDS: SampleId[] = [
  'sleigh_bells',
  'jingle_oneshot',
  'engine_loop',
  'engine_rev',
  'hooves',
  'crowd_cheer',
  'crowd_arena',
  'snow_steps',
  'ice_skate',
  'winter_wind',
  'river_stream',
  'duck_quack',
  'duck_flock',
  'turkey_gobble',
  'turkey_wild',
  'train_loop',
  'train_whistle',
  'airhorn',
  'fanfare_brass',
];

const audioBaseUrl = () => `${(import.meta.env.BASE_URL || './').replace(/\/?$/, '/')}assets/audio/`;

interface ActiveLoop {
  id: SampleId;
  source: AudioBufferSourceNode;
  gain: GainNode;
  baseRate: number;
  baseGain: number;
}

/**
 * Recorded CC0 soundscape & SFX engine for Little Red's Big Races.
 * Plays real CC0 field recordings from /public/assets/audio/ (Freesound CC0):
 * - Dynamic RPM-shifting racing engine loop synced to race speed/progress
 * - Authentic sleigh bells, hoofbeats, snow crunch, ice skates, winter wind
 * - Real river stream, duck flock/quacks, turkey gobbles, steam train chug/whistle
 * - Real stadium crowd ambiance, cheering, airhorn start signal, brass fanfare
 */
class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.78;
  private buffers = new Map<SampleId, AudioBuffer>();
  private loading = new Map<SampleId, Promise<AudioBuffer | null>>();
  private preloaded = false;

  private activeLoops: ActiveLoop[] = [];
  private accentTimer = 0;
  private activeProfile: RaceEventDef['soundProfile'] | null = null;
  private lastMotionEmit = 0;

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (this.muted && !ignoreMute) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.knee.value = 14;
      limiter.ratio.value = 3.5;
      limiter.attack.value = 0.008;
      limiter.release.value = 0.2;
      this.masterGain.connect(limiter);
      limiter.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (!this.preloaded) {
      this.preloaded = true;
      // Warm up core shared samples immediately; others load cleanly on demand
      void Promise.all([
        this.loadSample('crowd_arena'),
        this.loadSample('crowd_cheer'),
        this.loadSample('airhorn'),
        this.loadSample('fanfare_brass'),
        this.loadSample('sleigh_bells'),
        this.loadSample('jingle_oneshot'),
      ]);
      // Queue remaining samples lazily so initial load stays responsive
      window.setTimeout(() => {
        for (const id of SAMPLE_IDS) void this.loadSample(id);
      }, 900);
    }

    return this.ctx;
  }

  private async loadSample(id: SampleId): Promise<AudioBuffer | null> {
    const cached = this.buffers.get(id);
    if (cached) return cached;
    const inflight = this.loading.get(id);
    if (inflight) return inflight;
    if (!this.ctx) return null;

    const ctx = this.ctx;
    const p = (async () => {
      try {
        const res = await fetch(`${audioBaseUrl()}${id}.mp3`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.buffers.set(id, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(id);
      }
    })();

    this.loading.set(id, p);
    return p;
  }

  private playOneShot(
    id: SampleId,
    gainPeak = 0.65,
    rate = 1.0,
    delaySec = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    void this.loadSample(id).then((buf) => {
      if (!buf || !this.ctx || !this.masterGain || this.muted) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = rate;
      const g = this.ctx.createGain();
      const startAt = this.ctx.currentTime + delaySec;
      g.gain.setValueAtTime(gainPeak, startAt);
      src.connect(g);
      g.connect(this.masterGain);
      src.start(startAt);
    });
  }

  private addLoop(id: SampleId, gainLevel: number, rate = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const expectedProfile = this.activeProfile;
    void this.loadSample(id).then((buf) => {
      if (!buf || !this.ctx || !this.masterGain || this.muted) return;
      if (this.activeProfile !== expectedProfile) return;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.playbackRate.value = rate;

      const g = this.ctx.createGain();
      const now = this.ctx.currentTime;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gainLevel, now + 0.35);

      src.connect(g);
      g.connect(this.masterGain);
      src.start(now);
      this.activeLoops.push({ id, source: src, gain: g, baseRate: rate, baseGain: gainLevel });
    });
  }

  public setSettings(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.muted) {
      this.stopAtmosphere();
    }
  }

  public unlock(): void {
    if (this.muted) return;
    this.ensureContext();
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    // Ultra-crisp subtle tactile UI tick
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  public playCountdownBeep(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const isGo = step === 0;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(isGo ? 0.16 : 0.11, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isGo ? 0.28 : 0.18));
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + (isGo ? 0.3 : 0.2));
  }

  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    if (this.muted) return;
    this.ensureContext();
    switch (profile) {
      case 'engine':
        this.playOneShot('airhorn', 0.45, 1.0);
        this.playOneShot('engine_rev', 0.72, 1.0, 0.06);
        this.playOneShot('crowd_cheer', 0.34, 1.0, 0.12);
        break;
      case 'steam':
        this.playOneShot('train_whistle', 0.65, 1.0);
        this.playOneShot('crowd_cheer', 0.26, 1.0, 0.2);
        break;
      case 'splash':
        this.playOneShot('airhorn', 0.34, 1.12);
        this.playOneShot('duck_quack', 0.75, 1.0, 0.05);
        this.playOneShot('duck_quack', 0.62, 1.18, 0.26);
        break;
      case 'turkey':
        this.playOneShot('airhorn', 0.32, 1.0);
        this.playOneShot('turkey_gobble', 0.75, 1.0, 0.06);
        break;
      case 'hoof':
      case 'reindeer':
      case 'unicorn':
        this.playOneShot('airhorn', 0.36, 1.05);
        this.playOneShot('hooves', 0.35, 1.15, 0.08);
        this.playOneShot('crowd_cheer', 0.28, 1.0, 0.15);
        break;
      case 'nutcracker':
        this.playOneShot('fanfare_brass', 0.42, 1.05);
        this.playOneShot('jingle_oneshot', 0.55, 1.0, 0.08);
        break;
      default:
        this.playOneShot('jingle_oneshot', 0.62, 1.0);
        this.playOneShot('crowd_cheer', 0.3, 1.0, 0.1);
        break;
    }
  }

  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.activeProfile = profile;

    switch (profile) {
      case 'engine':
        this.addLoop('engine_loop', 0.48, 0.9);
        this.addLoop('crowd_arena', 0.24, 1.0);
        break;
      case 'steam':
        this.addLoop('train_loop', 0.52, 0.96);
        this.addLoop('snow_steps', 0.14, 1.1);
        this.addLoop('crowd_arena', 0.18, 1.0);
        break;
      case 'splash':
        this.addLoop('river_stream', 0.48, 1.0);
        this.addLoop('duck_flock', 0.3, 1.0);
        this.addLoop('crowd_arena', 0.16, 1.0);
        break;
      case 'turkey':
        this.addLoop('turkey_wild', 0.32, 1.0);
        this.addLoop('crowd_arena', 0.24, 1.0);
        break;
      case 'hoof':
        this.addLoop('hooves', 0.5, 0.95);
        this.addLoop('crowd_arena', 0.26, 1.0);
        break;
      case 'unicorn':
      case 'sparkle':
        this.addLoop('hooves', 0.42, 1.15);
        this.addLoop('sleigh_bells', 0.22, 1.12);
        this.addLoop('crowd_arena', 0.22, 1.0);
        break;
      case 'penguin':
        this.addLoop('ice_skate', 0.45, 1.0);
        this.addLoop('winter_wind', 0.28, 1.0);
        this.addLoop('crowd_arena', 0.2, 1.0);
        break;
      case 'reindeer':
      case 'sleigh':
        this.addLoop('sleigh_bells', 0.46, 1.04);
        this.addLoop('hooves', 0.42, 1.08);
        this.addLoop('winter_wind', 0.22, 1.0);
        break;
      case 'ice':
      case 'santa':
      case 'workshop':
      case 'bells':
      case 'forest':
        this.addLoop('sleigh_bells', 0.34, 1.0);
        this.addLoop('snow_steps', 0.34, 1.05);
        this.addLoop('winter_wind', 0.22, 1.0);
        break;
      case 'nutcracker':
        this.addLoop('sleigh_bells', 0.32, 1.06);
        this.addLoop('crowd_arena', 0.24, 1.0);
        break;
      default:
        // bakery, caroler, market, gift, candy, cupcake, chime
        this.addLoop('sleigh_bells', 0.26, 1.0);
        this.addLoop('crowd_arena', 0.24, 1.0);
        this.addLoop('winter_wind', 0.14, 0.96);
        break;
    }

    // Periodic real recorded accents matching each world
    let tick = 0;
    this.accentTimer = window.setInterval(() => {
      if (this.muted || !this.activeProfile) return;
      tick++;
      switch (this.activeProfile) {
        case 'splash':
          if (tick % 2 === 0) this.playOneShot('duck_quack', 0.42, 0.92 + Math.random() * 0.25);
          break;
        case 'turkey':
          if (tick % 2 === 1) this.playOneShot('turkey_gobble', 0.46, 0.94 + Math.random() * 0.18);
          break;
        case 'steam':
          if (tick % 5 === 0) this.playOneShot('train_whistle', 0.32, 0.98 + Math.random() * 0.08);
          break;
        case 'engine':
          if (tick % 4 === 0) this.playOneShot('engine_rev', 0.28, 1.08 + Math.random() * 0.24);
          break;
        case 'santa':
        case 'sleigh':
        case 'reindeer':
        case 'nutcracker':
        case 'bells':
          if (tick % 3 === 0) this.playOneShot('jingle_oneshot', 0.32, 0.96 + Math.random() * 0.14);
          break;
        default:
          break;
      }
    }, 1150);
  }

  /**
   * Real-time dynamic RPM / intensity modulation driven by race progress.
   * Smoothly raises engine pitch, train chug tempo, hoofbeat cadence, and stadium roar toward the finish line!
   */
  public updateRaceMotion(
    progress: number,
    profile: RaceEventDef['soundProfile'],
    isRacing: boolean
  ): void {
    if (!isRacing || this.muted || !this.ctx || this.activeLoops.length === 0) return;
    const nowMs = performance.now();
    if (nowMs - this.lastMotionEmit < 80) return;
    this.lastMotionEmit = nowMs;

    const clamped = Math.max(0, Math.min(1, progress));
    const t = this.ctx.currentTime;
    const revWave = Math.sin(t * 2.2) * 0.05;

    for (const loop of this.activeLoops) {
      if (loop.id === 'engine_loop') {
        const rpmRate = profile === 'engine' ? 0.85 + clamped * 0.82 + revWave : loop.baseRate;
        loop.source.playbackRate.setTargetAtTime(rpmRate, t, 0.12);
        loop.gain.gain.setTargetAtTime(loop.baseGain * (0.9 + clamped * 0.25), t, 0.12);
      } else if (loop.id === 'train_loop') {
        loop.source.playbackRate.setTargetAtTime(0.88 + clamped * 0.44, t, 0.14);
      } else if (loop.id === 'hooves') {
        loop.source.playbackRate.setTargetAtTime(loop.baseRate * (0.94 + clamped * 0.28), t, 0.14);
      } else if (loop.id === 'sleigh_bells') {
        loop.source.playbackRate.setTargetAtTime(loop.baseRate * (0.96 + clamped * 0.2), t, 0.15);
      } else if (loop.id === 'crowd_arena') {
        // Stadium roar swells excitingly in the final 35% stretch!
        const swell = clamped > 0.65 ? 1 + (clamped - 0.65) * 1.6 : 1;
        loop.gain.gain.setTargetAtTime(Math.min(0.62, loop.baseGain * swell), t, 0.2);
      }
    }
  }

  public stopAtmosphere(): void {
    this.activeProfile = null;
    if (this.accentTimer) {
      window.clearInterval(this.accentTimer);
      this.accentTimer = 0;
    }
    const ctx = this.ctx;
    for (const loop of this.activeLoops) {
      try {
        if (ctx) {
          const now = ctx.currentTime;
          loop.gain.gain.cancelScheduledValues(now);
          loop.gain.gain.setTargetAtTime(0.0001, now, 0.06);
          loop.source.stop(now + 0.24);
        } else {
          loop.source.stop();
        }
      } catch {
        // ignore already-stopped sources
      }
    }
    this.activeLoops = [];
  }

  public playFinalTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(988, now);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playFinishFanfare(isHoliday = true): void {
    this.stopAtmosphere();
    if (this.muted) return;
    this.ensureContext();
    // Genuine recorded stadium crowd roar + brass fanfare (+ sleigh bell flourish for holiday events!)
    this.playOneShot('crowd_cheer', 0.72, 1.0);
    this.playOneShot('fanfare_brass', 0.56, 1.0, 0.08);
    if (isHoliday) {
      this.playOneShot('jingle_oneshot', 0.52, 1.02, 0.15);
    }
  }
}

export const raceAudio = new RaceAudioEngine();
