import type { RaceEventDef } from '../types/race';

/**
 * Studio-Grade Spatial Audio & SFX Engine for Little Red's Big Races.
 * Uses the 19 high-fidelity MP3 sound effects installed in /public/assets/audio/
 * routed through a mastered Web Audio console (rumble high-pass, warm body shelf,
 * crisp presence EQ, smooth limiter, and StereoPanner width) for natural,
 * exhilarating, zero-fatigue audio across desktop and mobile.
 */

type SfxAssetId =
  | 'airhorn'
  | 'crowd_arena'
  | 'crowd_cheer'
  | 'duck_flock'
  | 'duck_quack'
  | 'engine_loop'
  | 'engine_rev'
  | 'fanfare_brass'
  | 'hooves'
  | 'ice_skate'
  | 'jingle_oneshot'
  | 'river_stream'
  | 'sleigh_bells'
  | 'snow_steps'
  | 'train_loop'
  | 'train_whistle'
  | 'turkey_gobble'
  | 'turkey_wild'
  | 'winter_wind';

const audioBaseUrl = () => (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

// Production audio stays disabled until every bundled and generated asset has verified rights.
const AUDIO_RELEASE_APPROVED = false;

class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.82;
  private bufferCache = new Map<SfxAssetId, AudioBuffer>();
  private inflight = new Map<SfxAssetId, Promise<AudioBuffer | null>>();

  private activeBedNodes: Array<{ src: AudioBufferSourceNode; gain: GainNode }> = [];
  private cueTimer = 0;
  private atmosphereActive = false;
  private atmosphereSeq = 0;

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (!AUDIO_RELEASE_APPROVED) return null;
    if (this.muted && !ignoreMute) return null;
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
    }

    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;

        // Clean high-pass cuts muddy sub-bass rumble on phone speakers
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 42;
        hp.Q.value = 0.6;

        // Warm body lift for crowds, brass, and chimes
        const body = this.ctx.createBiquadFilter();
        body.type = 'lowshelf';
        body.frequency.value = 185;
        body.gain.value = 1.6;

        // Crisp clarity peak without harshness
        const presence = this.ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 3100;
        presence.Q.value = 0.8;
        presence.gain.value = 1.8;

        // Smooth airy top shelf
        const air = this.ctx.createBiquadFilter();
        air.type = 'highshelf';
        air.frequency.value = 8800;
        air.gain.value = 1.2;

        // Transparent studio limiter
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -11;
        limiter.knee.value = 14;
        limiter.ratio.value = 4.0;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.18;

        this.masterGain.connect(hp);
        hp.connect(body);
        body.connect(presence);
        presence.connect(air);
        air.connect(limiter);
        limiter.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        this.masterGain = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private connectPanned(node: AudioNode, pan: number): void {
    if (!this.ctx || !this.masterGain) return;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(p);
      p.connect(this.masterGain);
    } else {
      node.connect(this.masterGain);
    }
  }

  private async loadBuffer(id: SfxAssetId): Promise<AudioBuffer | null> {
    const cached = this.bufferCache.get(id);
    if (cached) return cached;
    const existing = this.inflight.get(id);
    if (existing) return existing;

    const ctx = this.ensureContext(true);
    if (!ctx || typeof fetch !== 'function') return null;

    const promise = (async () => {
      try {
        const res = await fetch(`${audioBaseUrl()}assets/audio/${id}.mp3`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.bufferCache.set(id, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inflight.delete(id);
      }
    })();

    this.inflight.set(id, promise);
    return promise;
  }

  /** Quietly preloads core start/finish recordings after user gesture so cues fire with zero latency. */
  public preloadCore(): void {
    const core: SfxAssetId[] = [
      'fanfare_brass',
      'crowd_cheer',
      'crowd_arena',
      'jingle_oneshot',
      'sleigh_bells',
      'airhorn',
    ];
    for (const id of core) {
      void this.loadBuffer(id);
    }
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
    const ctx = this.ensureContext();
    if (ctx) {
      this.preloadCore();
    }
  }

  private playSample(
    id: SfxAssetId,
    gainLevel = 0.58,
    rate = 1.0,
    delaySec = 0,
    maxDurSec?: number,
    pan = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    const startNow = (buf: AudioBuffer) => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const t0 = this.ctx.currentTime + delaySec;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.75, Math.min(1.3, rate));

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainLevel, t0 + 0.022);

      if (maxDurSec && maxDurSec < buf.duration / src.playbackRate.value) {
        const stopAt = t0 + maxDurSec;
        g.gain.setValueAtTime(gainLevel, Math.max(t0 + 0.04, stopAt - 0.24));
        g.gain.exponentialRampToValueAtTime(0.0001, stopAt);
        src.connect(g);
        this.connectPanned(g, pan);
        src.start(t0);
        src.stop(stopAt + 0.06);
      } else {
        src.connect(g);
        this.connectPanned(g, pan);
        src.start(t0);
      }
    };

    const cached = this.bufferCache.get(id);
    if (cached) {
      startNow(cached);
    } else {
      void this.loadBuffer(id).then((buf) => {
        if (buf) startNow(buf);
      });
    }
  }

  private startLoopBed(id: SfxAssetId, targetGain: number, seq: number, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    const attach = (buf: AudioBuffer) => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || !this.ctx || !this.masterGain || this.muted) {
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const g = this.ctx.createGain();
      const now = this.ctx.currentTime;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(targetGain, now + 0.85);

      src.connect(g);
      this.connectPanned(g, pan);
      src.start(now);
      this.activeBedNodes.push({ src, gain: g });
    };

    const cached = this.bufferCache.get(id);
    if (cached) {
      attach(cached);
    } else {
      void this.loadBuffer(id).then((buf) => {
        if (buf) attach(buf);
      });
    }
  }

  private richChime(freq: number, dur: number, peak: number, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    // Warm marimba/concert-chime layered harmonics
    const ratios = [1, 2, 3.01];
    const gains = [1.0, 0.24, 0.08];
    const decays = [dur, dur * 0.58, dur * 0.34];

    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * ratio, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * gains[i], t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);
      osc.connect(g);
      this.connectPanned(g, pan);
      osc.start(t0);
      osc.stop(t0 + decays[i] + 0.04);
    });
  }

  /** Crisp, tactile woody UI tap */
  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.032);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.045, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.048);
  }

  /** Resonant concert-chime 3-2-1 countdown building harmonic excitement */
  public playCountdownBeep(step: number): void {
    if (step === 3) {
      this.richChime(392.0, 0.42, 0.12, 0, -0.15);
      this.richChime(196.0, 0.36, 0.06, 0, 0.15);
    } else if (step === 2) {
      this.richChime(493.88, 0.44, 0.13, 0, -0.1);
      this.richChime(246.94, 0.38, 0.065, 0, 0.1);
    } else {
      this.richChime(587.33, 0.48, 0.145, 0, 0);
      this.richChime(293.66, 0.42, 0.075, 0, 0);
    }
  }

  /** Wide stereo stadium start launch matched authentically to each racing world */
  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    // Wide cheering stadium launch swell
    this.playSample('crowd_cheer', 0.32, 1.0, 0.03, 2.5, -0.22);
    this.playSample('crowd_arena', 0.24, 1.02, 0.08, 2.5, 0.22);
    // Crisp celebratory launch chord
    this.richChime(523.25, 0.62, 0.075, 0, -0.18);
    this.richChime(659.25, 0.62, 0.065, 0.02, 0);
    this.richChime(783.99, 0.68, 0.06, 0.04, 0.18);

    switch (profile) {
      case 'splash':
        this.playSample('airhorn', 0.24, 1.02, 0, 0.95, 0);
        this.playSample('duck_quack', 0.56, 1.02, 0.12, 1.5, 0.24);
        break;
      case 'turkey':
        this.playSample('airhorn', 0.22, 0.98, 0, 0.9, 0);
        this.playSample('turkey_gobble', 0.58, 1.0, 0.12, 1.9, -0.2);
        break;
      case 'engine':
        this.playSample('engine_rev', 0.62, 1.0, 0, 2.6, 0);
        this.playSample('airhorn', 0.3, 1.0, 0.06, 1.15, 0.16);
        break;
      case 'steam':
        this.playSample('train_whistle', 0.48, 1.0, 0, 2.3, 0);
        break;
      case 'hoof':
        this.playSample('airhorn', 0.25, 1.0, 0, 0.95, 0);
        this.playSample('hooves', 0.52, 1.0, 0.12, 2.1, -0.16);
        break;
      case 'penguin':
      case 'polarbear':
      case 'ice':
        this.playSample('jingle_oneshot', 0.46, 1.0, 0, 1.9, -0.18);
        this.playSample('ice_skate', 0.38, 1.0, 0.14, 1.5, 0.22);
        break;
      case 'sleigh':
      case 'bells':
      case 'santa':
      case 'reindeer':
      case 'gift':
      case 'caroler':
      case 'market':
      case 'cupcake':
      case 'candy':
      case 'workshop':
      case 'nutcracker':
      case 'forest':
        this.playSample('jingle_oneshot', 0.52, 1.0, 0, 2.0, -0.2);
        this.playSample('sleigh_bells', 0.4, 1.0, 0.12, 2.1, 0.22);
        break;
      default:
        this.playSample('fanfare_brass', 0.38, 1.0, 0, 1.6, 0);
        break;
    }
  }

  /**
   * Starts authentic stereo ambience beds + naturally spaced, panned world cues
   * (never repetitive, never shrill!).
   */
  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    this.atmosphereActive = true;
    const seq = ++this.atmosphereSeq;

    switch (profile) {
      case 'splash':
        this.startLoopBed('river_stream', 0.22, seq, -0.2);
        this.startLoopBed('crowd_arena', 0.13, seq, 0.22);
        break;
      case 'engine':
        this.startLoopBed('engine_loop', 0.22, seq, 0);
        this.startLoopBed('crowd_arena', 0.16, seq, 0.24);
        break;
      case 'steam':
        this.startLoopBed('train_loop', 0.24, seq, -0.12);
        this.startLoopBed('crowd_arena', 0.12, seq, 0.22);
        break;
      case 'hoof':
        this.startLoopBed('hooves', 0.2, seq, 0);
        this.startLoopBed('crowd_arena', 0.14, seq, 0.2);
        break;
      case 'ice':
      case 'penguin':
      case 'polarbear':
        this.startLoopBed('winter_wind', 0.18, seq, -0.22);
        this.startLoopBed('crowd_arena', 0.11, seq, 0.22);
        break;
      case 'sleigh':
      case 'bells':
      case 'reindeer':
      case 'santa':
        this.startLoopBed('winter_wind', 0.12, seq, -0.26);
        this.startLoopBed('sleigh_bells', 0.15, seq, 0.24);
        this.startLoopBed('crowd_arena', 0.1, seq, 0);
        break;
      default:
        this.startLoopBed('crowd_arena', 0.14, seq, 0);
        break;
    }

    let count = 0;
    const scheduleNext = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
      const delayMs = 3400 + Math.random() * 2600;
      this.cueTimer = window.setTimeout(() => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
        count++;
        const rateJitter = 0.94 + Math.random() * 0.12;
        const pan = ((count % 2 === 0 ? 1 : -1) * (0.22 + Math.random() * 0.35));

        switch (profile) {
          case 'splash':
            this.playSample(count % 2 === 0 ? 'duck_quack' : 'duck_flock', 0.24, rateJitter, 0, 1.5, pan);
            break;
          case 'turkey':
            this.playSample(count % 2 === 0 ? 'turkey_gobble' : 'turkey_wild', 0.26, rateJitter, 0, 1.7, pan);
            break;
          case 'engine':
            this.playSample('engine_rev', 0.24, rateJitter, 0, 1.8, pan * 0.7);
            break;
          case 'steam':
            this.playSample('train_whistle', 0.2, rateJitter, 0, 1.8, pan * 0.6);
            break;
          case 'sleigh':
          case 'bells':
          case 'santa':
          case 'reindeer':
          case 'cupcake':
          case 'candy':
          case 'gift':
          case 'caroler':
          case 'market':
          case 'nutcracker':
            this.playSample(count % 3 === 0 ? 'jingle_oneshot' : 'sleigh_bells', 0.15, rateJitter, 0, 1.6, pan);
            break;
          case 'ice':
          case 'penguin':
          case 'polarbear':
            this.playSample(count % 2 === 0 ? 'ice_skate' : 'snow_steps', 0.21, rateJitter, 0, 1.6, pan);
            break;
          case 'hoof':
            this.playSample('hooves', 0.22, rateJitter, 0, 1.5, pan);
            break;
          default:
            break;
        }
        scheduleNext();
      }, delayMs);
    };
    scheduleNext();
  }

  public stopAtmosphere(): void {
    this.atmosphereActive = false;
    this.atmosphereSeq++;
    if (this.cueTimer) {
      window.clearTimeout(this.cueTimer);
      this.cueTimer = 0;
    }
    const nodes = this.activeBedNodes.splice(0, this.activeBedNodes.length);
    if (!this.ctx || nodes.length === 0) return;

    const now = this.ctx.currentTime;
    for (const n of nodes) {
      try {
        n.gain.gain.cancelScheduledValues(now);
        n.gain.gain.setValueAtTime(n.gain.gain.value, now);
        n.gain.gain.linearRampToValueAtTime(0.0001, now + 0.34);
      } catch {
        // ignore
      }
      window.setTimeout(() => {
        try {
          n.src.stop();
          n.src.disconnect();
          n.gain.disconnect();
        } catch {
          // ignore
        }
      }, 400);
    }
  }

  /** Clean subtle concert chime tick for final 5 seconds */
  public playFinalTick(): void {
    this.richChime(659.25, 0.22, 0.085, 0, 0);
  }

  /** Grand wide-stereo brass victory fanfare + roaring crowd cheer + sparkling trophy chord */
  public playFinishFanfare(isHoliday = true): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.playSample('fanfare_brass', 0.6, 1.0, 0, 4.8, 0);
    this.playSample('crowd_cheer', 0.44, 1.0, 0.08, 4.6, -0.25);
    this.playSample('crowd_arena', 0.32, 0.99, 0.2, 4.4, 0.25);
    // Shimmering championship major-9th arpeggio lift
    this.richChime(523.25, 1.2, 0.07, 0.1, -0.35);
    this.richChime(659.25, 1.25, 0.065, 0.19, -0.12);
    this.richChime(783.99, 1.3, 0.065, 0.28, 0.12);
    this.richChime(1046.5, 1.45, 0.06, 0.38, 0.35);
    if (isHoliday) {
      this.playSample('jingle_oneshot', 0.34, 1.0, 0.42, 2.4, 0);
    }
  }
}

export const raceAudio = new RaceAudioEngine();

