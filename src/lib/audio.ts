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
    // Hard release gate: block ALL procedural and sampled SFX until rights review is complete.
    // This must guard context creation, not just file loading, because generated tones are audio too.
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
    if (!AUDIO_RELEASE_APPROVED) return null;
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
    const now = ctx.currentTime;
    // Original synthesised race launch: rising engine-like sweep, layered horn and bright finish chord.
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(profile === 'engine' ? 72 : 110, now);
    osc.frequency.exponentialRampToValueAtTime(profile === 'steam' ? 520 : 330, now + 1.25);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 1.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.18);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.55);
    osc.connect(filter); filter.connect(gain); gain.connect(this.masterGain);
    osc.start(now); osc.stop(now + 1.6);
    this.richChime(523.25, 0.9, 0.09, 0.55, -0.2);
    this.richChime(659.25, 1.0, 0.075, 0.68, 0.2);
    this.richChime(783.99, 1.1, 0.065, 0.82, 0);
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
    const now = ctx.currentTime;

    // Generate a long-form, non-recorded ambience bed. No third-party audio files are loaded.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.32;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer; noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = profile === 'splash' ? 'lowpass' : 'bandpass';
    filter.frequency.value = profile === 'splash' ? 520 : profile === 'engine' ? 170 : 900;
    filter.Q.value = profile === 'engine' ? 0.7 : 0.35;
    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, now);
    bedGain.gain.linearRampToValueAtTime(profile === 'engine' ? 0.075 : 0.035, now + 2.2);
    noise.connect(filter); filter.connect(bedGain); bedGain.connect(this.masterGain);
    noise.start(now);
    this.activeBedNodes.push({src: noise, gain: bedGain});

    if (profile === 'engine' || profile === 'steam') {
      const motor = ctx.createOscillator();
      const motorGain = ctx.createGain();
      const motorFilter = ctx.createBiquadFilter();
      motor.type = 'sawtooth';
      motor.frequency.value = profile === 'steam' ? 48 : 62;
      motorFilter.type = 'lowpass'; motorFilter.frequency.value = 260;
      motorGain.gain.setValueAtTime(0.0001, now);
      motorGain.gain.linearRampToValueAtTime(0.035, now + 1.8);
      motor.connect(motorFilter); motorFilter.connect(motorGain); motorGain.connect(this.masterGain);
      motor.start(now);
      // Stop and release the motor with the atmosphere sequence.
      const motorSource = motor as OscillatorNode;
      this.activeBedNodes.push({src: motorSource as unknown as AudioBufferSourceNode, gain: motorGain});
    }

    let count = 0;
    const schedule = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
      const wait = 5200 + Math.random() * 5200;
      this.cueTimer = window.setTimeout(() => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted || !this.ctx || !this.masterGain) return;
        count++;
        const t = this.ctx.currentTime;
        const tone = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        tone.type = profile === 'engine' ? 'sawtooth' : 'triangle';
        const base = profile === 'engine' ? 95 + Math.random() * 55 : profile === 'steam' ? 180 : 420 + Math.random() * 280;
        tone.frequency.setValueAtTime(base, t);
        tone.frequency.exponentialRampToValueAtTime(base * (profile === 'engine' ? 2.2 : 1.35), t + 0.65);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(profile === 'engine' ? 0.025 : 0.012, t + 0.12);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.25 + Math.random() * 0.5);
        tone.connect(g); g.connect(this.masterGain);
        tone.start(t); tone.stop(t + 1.9);
        schedule();
      }, wait);
    };
    schedule();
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
    const masterGain = this.masterGain;
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    // Original synthesized multi-layer championship sting with a sustained celebratory tail.
    const notes = [392, 493.88, 587.33, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = i < 3 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      filter.type = 'lowpass'; filter.frequency.value = 4200;
      const start = now + i * 0.16;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.075 - i * 0.006, start + 0.06);
      g.gain.setValueAtTime(0.065 - i * 0.005, start + 0.45);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 3.6);
      osc.connect(filter); filter.connect(g); g.connect(masterGain);
      osc.start(start); osc.stop(start + 3.7);
    });
    if (isHoliday) this.richChime(1318.5, 2.4, 0.035, 0.7, 0.18);
  }
}

export const raceAudio = new RaceAudioEngine();

