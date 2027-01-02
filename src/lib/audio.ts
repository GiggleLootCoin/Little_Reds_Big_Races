import type { RaceEventDef } from '../types/race';

/**
 * Spatial Audio & SFX Engine for Little Red's Big Races (100% Year-Round).
 *
 * Uses ONLY:
 *  1) Verified CC0 1.0 local sound effects in /public/audio/ (documented in
 *     public/audio/ASSET-LICENSES.md and AUDIO_RIGHTS_REGISTER.md)
 *  2) 100% original procedural Web Audio synthesis (zero third-party recordings,
 *     zero undocumented MP3s, zero holiday bells/carols, zero external network calls)
 */

type VerifiedSfxId =
  | 'engine_0'
  | 'engine_1'
  | 'engine_2'
  | 'engine_3'
  | 'engine_4'
  | 'engine_5'
  | 'animal';

const VERIFIED_SFX_PATHS: Record<VerifiedSfxId, string> = {
  engine_0: 'audio/engine/loop_0.wav',
  engine_1: 'audio/engine/loop_1.wav',
  engine_2: 'audio/engine/loop_2.wav',
  engine_3: 'audio/engine/loop_3.wav',
  engine_4: 'audio/engine/loop_4.wav',
  engine_5: 'audio/engine/loop_5.wav',
  animal: 'audio/animals/animal-voice.wav',
};

const audioBaseUrl = () => (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

// Production audio remains fail-closed until rights review is complete.
const AUDIO_RELEASE_APPROVED = false;

interface ActiveBedHandle {
  stop: (ctx: AudioContext) => void;
}

class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.78;
  private bufferCache = new Map<VerifiedSfxId, AudioBuffer>();
  private inflight = new Map<VerifiedSfxId, Promise<AudioBuffer | null>>();

  private activeBeds: ActiveBedHandle[] = [];
  private cueTimer = 0;
  private rpmTimer = 0;
  private atmosphereActive = false;
  private atmosphereSeq = 0;

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (!AUDIO_RELEASE_APPROVED) return null;
    if (this.muted && !ignoreMute) return null;
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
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

        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 48;
        hp.Q.value = 0.6;

        const body = this.ctx.createBiquadFilter();
        body.type = 'lowshelf';
        body.frequency.value = 190;
        body.gain.value = 1.4;

        const presence = this.ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 2800;
        presence.Q.value = 0.85;
        presence.gain.value = 1.1;

        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -10;
        limiter.knee.value = 14;
        limiter.ratio.value = 4.0;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.2;

        this.masterGain.connect(hp);
        hp.connect(body);
        body.connect(presence);
        presence.connect(limiter);
        limiter.connect(this.ctx.destination);

        // Soft pink-filtered noise buffer shared across waves, wind, steam & crowd applause
        const nLen = Math.floor(this.ctx.sampleRate * 2.5);
        this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < nLen; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.950 * b2 + white * 0.048;
          data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.14) * 1.45));
        }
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

  private async loadBuffer(id: VerifiedSfxId): Promise<AudioBuffer | null> {
    if (!AUDIO_RELEASE_APPROVED) return null;
    const cached = this.bufferCache.get(id);
    if (cached) return cached;
    const existing = this.inflight.get(id);
    if (existing) return existing;

    const ctx = this.ensureContext(true);
    if (!ctx || typeof fetch !== 'function') return null;

    const promise = (async () => {
      try {
        const res = await fetch(`${audioBaseUrl()}${VERIFIED_SFX_PATHS[id]}`);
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

  public preloadCore(): void {
    void this.loadBuffer('animal');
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
    id: VerifiedSfxId,
    gainLevel = 0.45,
    rate = 1.0,
    delaySec = 0,
    maxDurSec?: number,
    pan = 0,
    fallback?: () => void
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    const startNow = (buf: AudioBuffer) => {
      if (!this.ctx || !this.masterGain || this.muted) return;
      const t0 = this.ctx.currentTime + delaySec;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = Math.max(0.65, Math.min(1.45, rate));

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainLevel, t0 + 0.02);

      const effectiveDur = buf.duration / src.playbackRate.value;
      if (maxDurSec && maxDurSec < effectiveDur) {
        const stopAt = t0 + maxDurSec;
        g.gain.setValueAtTime(gainLevel, Math.max(t0 + 0.035, stopAt - 0.22));
        g.gain.exponentialRampToValueAtTime(0.0001, stopAt);
        src.connect(g);
        this.connectPanned(g, pan);
        src.start(t0);
        src.stop(stopAt + 0.05);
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
        else fallback?.();
      });
    }
  }

  private richChime(freq: number, dur: number, peak: number, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    const tunedFreq = freq * (432 / 440);

    const ratios = [1, 2, 3.005];
    const gains = [1.0, 0.22, 0.07];
    const decays = [dur, dur * 0.56, dur * 0.32];

    ratios.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(tunedFreq * ratio, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * gains[i], t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + decays[i]);
      osc.connect(g);
      this.connectPanned(g, pan);
      osc.start(t0);
      osc.stop(t0 + decays[i] + 0.04);
    });
  }

  private playSynthAirhorn(peak = 0.16, dur = 0.72, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, t0);
    lp.frequency.linearRampToValueAtTime(2100, t0 + 0.09);
    lp.frequency.exponentialRampToValueAtTime(1100, t0 + dur);
    lp.Q.value = 1.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.03);
    g.gain.setValueAtTime(peak * 0.92, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    lp.connect(g);
    this.connectPanned(g, pan);

    // Concert F-major triad strictly tuned to A4 = 432 Hz
    const freqs = [342.88, 432.0, 513.74];
    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.96, t0);
      osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.06);
      osc.connect(lp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    }
  }

  private playSynthShipHorn(peak = 0.14, dur = 1.2, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 780;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.08);
    g.gain.setValueAtTime(peak * 0.85, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    lp.connect(g);
    this.connectPanned(g, pan);
    for (const f of [128.43, 161.81, 192.43]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f * 0.98, t0);
      osc.frequency.linearRampToValueAtTime(f, t0 + 0.1);
      osc.connect(lp);
      osc.start(t0);
      osc.stop(t0 + dur + 0.06);
    }
  }

  private playSynthUfoWarp(peak = 0.11, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, t0);
    osc.frequency.exponentialRampToValueAtTime(880, t0 + 0.18);
    osc.frequency.exponentialRampToValueAtTime(420, t0 + 0.36);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
    osc.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.42);
  }

  private playSynthDuckQuack(peak = 0.12, pan = 0, rate = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420 * rate, t0);
    osc.frequency.exponentialRampToValueAtTime(290 * rate, t0 + 0.18);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(1180 * rate, t0);
    formant.frequency.exponentialRampToValueAtTime(640 * rate, t0 + 0.18);
    formant.Q.value = 3.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.22);

    osc.connect(formant);
    formant.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  }

  private playSynthFrogRibbit(peak = 0.11, pan = 0, rate = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const base = ctx.currentTime;
    [0, 0.14].forEach((off, idx) => {
      const t0 = base + off;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime((idx === 0 ? 185 : 230) * rate, t0);
      osc.frequency.exponentialRampToValueAtTime((idx === 0 ? 320 : 390) * rate, t0 + 0.09);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);
      osc.connect(g);
      this.connectPanned(g, pan);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    });
  }

  private playSynthToasterPop(peak = 0.12, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, t0);
    osc.frequency.exponentialRampToValueAtTime(760, t0 + 0.075);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12);
    osc.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.14);
    this.richChime(1318.5, 0.25, peak * 0.45, 0.04, pan);
  }

  private playSynthHoofbeats(peak = 0.11, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const base = ctx.currentTime;
    const offsets = [0, 0.09, 0.22, 0.31];
    offsets.forEach((off, i) => {
      const t0 = base + off;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      const pitch = i % 2 === 0 ? 195 : 155;
      osc.frequency.setValueAtTime(pitch * 1.4, t0);
      osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, t0 + 0.055);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * (i % 2 === 0 ? 1 : 0.72), t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      osc.connect(g);
      this.connectPanned(g, pan);
      osc.start(t0);
      osc.stop(t0 + 0.08);
    });
  }

  private playSynthIceGlide(peak = 0.06, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400, t0);
    bp.frequency.exponentialRampToValueAtTime(4200, t0 + 0.32);
    bp.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.42);
    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    src.start(t0);
    src.stop(t0 + 0.45);
  }

  private playSynthDragonRoar(peak = 0.14, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, t0);
    osc.frequency.exponentialRampToValueAtTime(58, t0 + 0.65);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t0);
    filter.frequency.exponentialRampToValueAtTime(180, t0 + 0.65);
    filter.Q.value = 4.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);

    osc.connect(filter);
    filter.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.75);
  }

  private playSynthSkateGlide(peak = 0.08, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted || !this.noiseBuffer) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3200, t0);
    bp.frequency.linearRampToValueAtTime(2200, t0 + 0.28);
    bp.Q.value = 2.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);

    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    src.start(t0);
    src.stop(t0 + 0.35);
  }

  private playSynthShipCreak(peak = 0.09, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(82, t0);
    osc.frequency.linearRampToValueAtTime(118, t0 + 0.25);
    osc.frequency.linearRampToValueAtTime(74, t0 + 0.55);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.58);

    osc.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.6);
  }

  private playSynthSpinCycle(peak = 0.11, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, t0);
    osc.frequency.exponentialRampToValueAtTime(260, t0 + 0.52);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.58);

    osc.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.6);
  }

  private playSynthTruckImpact(peak = 0.15, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t0);
    osc.frequency.exponentialRampToValueAtTime(28, t0 + 0.22);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);

    osc.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.38);
  }

  private playSynthBrassFanfare(peak = 0.14): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    // Brass fanfare tuned strictly to A4 = 432 Hz
    const notes: Array<{ f: number; at: number; dur: number; pan: number }> = [
      { f: 256.87, at: 0, dur: 0.24, pan: -0.25 },
      { f: 323.63, at: 0.14, dur: 0.24, pan: 0 },
      { f: 384.87, at: 0.28, dur: 0.26, pan: 0.25 },
      { f: 513.74, at: 0.44, dur: 1.15, pan: -0.2 },
      { f: 384.87, at: 0.44, dur: 1.15, pan: 0.2 },
      { f: 256.87, at: 0.44, dur: 1.15, pan: 0 },
    ];

    for (const n of notes) {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(n.f, t0 + n.at);
      osc2.frequency.setValueAtTime(n.f, t0 + n.at);
      osc1.detune.setValueAtTime(4, t0 + n.at);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(950, t0 + n.at);
      lp.frequency.linearRampToValueAtTime(2150, t0 + n.at + 0.08);
      lp.frequency.exponentialRampToValueAtTime(1100, t0 + n.at + n.dur);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + n.at);
      g.gain.linearRampToValueAtTime(peak * (n.at >= 0.44 ? 0.65 : 0.85), t0 + n.at + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.dur);

      osc1.connect(lp);
      osc2.connect(lp);
      lp.connect(g);
      this.connectPanned(g, n.pan);
      osc1.start(t0 + n.at);
      osc2.start(t0 + n.at);
      osc1.stop(t0 + n.at + n.dur + 0.05);
      osc2.stop(t0 + n.at + n.dur + 0.05);
    }
  }

  /**
   * 100% original procedural stereo stadium cheer & applause synthesis.
   * Replaces public/audio/crowd/applause.wav while that AI-generated clip remains
   * excluded from active playback pending independent licence verification.
   */
  private playSynthCrowdApplause(peak = 0.22, dur = 2.4, delaySec = 0.04): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    const bands: Array<{ freq: number; q: number; pan: number; amp: number }> = [
      { freq: 620, q: 0.9, pan: -0.42, amp: 0.48 },
      { freq: 1180, q: 1.15, pan: 0.36, amp: 0.42 },
      { freq: 2150, q: 0.8, pan: 0.0, amp: 0.28 },
    ];
    for (const b of bands) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(b.freq * 0.92, t0);
      bp.frequency.linearRampToValueAtTime(b.freq * 1.1, t0 + dur * 0.28);
      bp.frequency.exponentialRampToValueAtTime(b.freq * 0.86, t0 + dur);
      bp.Q.value = b.q;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * b.amp, t0 + Math.min(0.32, dur * 0.18));
      g.gain.setValueAtTime(peak * b.amp * 0.82, t0 + Math.max(0.4, dur * 0.52));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(bp);
      bp.connect(g);
      this.connectPanned(g, b.pan);
      src.start(t0, Math.random() * 1.2);
      src.stop(t0 + dur + 0.08);
    }

    const clapCount = Math.min(34, Math.max(12, Math.round(dur * 10)));
    for (let i = 0; i < clapCount; i++) {
      const progress = i / clapCount;
      const offset = progress * dur * 0.88 + Math.random() * 0.09;
      const env = Math.sin(Math.min(1, progress) * Math.PI);
      const ct = t0 + offset;

      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = 1450 + Math.random() * 1650;
      hp.Q.value = 2.0 + Math.random() * 1.5;

      const cg = ctx.createGain();
      const amp = peak * (0.16 + 0.24 * env) * (0.65 + Math.random() * 0.55);
      cg.gain.setValueAtTime(0.0001, ct);
      cg.gain.linearRampToValueAtTime(amp, ct + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.042 + Math.random() * 0.025);

      src.connect(hp);
      hp.connect(cg);
      this.connectPanned(cg, (Math.random() * 2 - 1) * 0.72);
      src.start(ct, Math.random() * 1.8);
      src.stop(ct + 0.09);
    }
  }

  private startNoiseBed(
    filterType: BiquadFilterType,
    freq: number,
    q: number,
    targetGain: number,
    pan: number,
    lfoFreq = 0.14,
    lfoDepth = 140
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = freq;
    flt.Q.value = q;

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = lfoFreq;
    lfoG.gain.value = lfoDepth;
    lfo.connect(lfoG);
    lfoG.connect(flt.frequency);

    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(targetGain, now + 0.85);

    src.connect(flt);
    flt.connect(g);
    this.connectPanned(g, pan);
    src.start(now);
    lfo.start(now);

    this.activeBeds.push({
      stop: (c: AudioContext) => {
        const t = c.currentTime;
        try {
          g.gain.cancelScheduledValues(t);
          g.gain.setValueAtTime(g.gain.value, t);
          g.gain.linearRampToValueAtTime(0.0001, t + 0.35);
        } catch {
          // ignore
        }
        window.setTimeout(() => {
          try {
            src.stop();
            lfo.stop();
            src.disconnect();
            lfo.disconnect();
            flt.disconnect();
            g.disconnect();
          } catch {
            // ignore
          }
        }, 420);
      },
    });
  }

  /** Six-layer CC0 racing engine crossfade bed (domasx2 OpenGameArt CC0 1.0) */
  private startEngineRpmBed(seq: number): void {
    const ids: VerifiedSfxId[] = ['engine_0', 'engine_1', 'engine_2', 'engine_3', 'engine_4', 'engine_5'];
    void Promise.all(ids.map((id) => this.loadBuffer(id))).then((bufs) => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || !this.ctx || !this.masterGain || this.muted) {
        return;
      }
      const valid = bufs.filter((b): b is AudioBuffer => Boolean(b));
      if (valid.length === 0) {
        this.startNoiseBed('lowpass', 240, 2.2, 0.08, 0, 0.45, 90);
        return;
      }
      const now = this.ctx.currentTime;
      const layers = valid.map((buf, idx) => {
        const src = this.ctx!.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const g = this.ctx!.createGain();
        g.gain.setValueAtTime(idx === 1 ? 0.14 : 0.0001, now);
        src.connect(g);
        this.connectPanned(g, 0);
        src.start(now);
        return { src, g };
      });

      this.activeBeds.push({
        stop: (c: AudioContext) => {
          const t = c.currentTime;
          for (const l of layers) {
            try {
              l.g.gain.cancelScheduledValues(t);
              l.g.gain.setValueAtTime(l.g.gain.value, t);
              l.g.gain.linearRampToValueAtTime(0.0001, t + 0.32);
            } catch {
              // ignore
            }
          }
          window.setTimeout(() => {
            for (const l of layers) {
              try {
                l.src.stop();
                l.src.disconnect();
                l.g.disconnect();
              } catch {
                // ignore
              }
            }
          }, 380);
        },
      });

      let rpmPhase = 0;
      const tickRpm = () => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || !this.ctx || this.muted) return;
        rpmPhase += 0.25;
        const normalizedRpm =
          0.25 + 0.65 * (0.5 + 0.5 * Math.sin(rpmPhase * 0.7)) * (0.88 + 0.12 * Math.cos(rpmPhase * 1.9));
        const pos = normalizedRpm * (layers.length - 1);
        const nowT = this.ctx.currentTime;
        layers.forEach((l, i) => {
          const dist = Math.abs(i - pos);
          const weight = Math.max(0, 1 - dist);
          l.g.gain.setTargetAtTime(weight * 0.16, nowT, 0.12);
          l.src.playbackRate.setTargetAtTime(0.92 + normalizedRpm * 0.22, nowT, 0.12);
        });
        this.rpmTimer = window.setTimeout(tickRpm, 220);
      };
      this.rpmTimer = window.setTimeout(tickRpm, 220);
    });
  }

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
    g.gain.linearRampToValueAtTime(0.048, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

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

  public playBoostPad(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, t0);
    osc.frequency.exponentialRampToValueAtTime(1040, t0 + 0.19);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.09, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.26);
  }

  public playJump(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t0);
    osc.frequency.exponentialRampToValueAtTime(590, t0 + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.085, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + 0.2);
  }

  public playSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t0 = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(980, t0);
    bp.frequency.exponentialRampToValueAtTime(340, t0 + 0.22);
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.095, t0 + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(t0, Math.random() * 0.8);
    src.stop(t0 + 0.28);
  }

  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.playSynthCrowdApplause(0.16, 2.0, 0.04);
    this.richChime(523.25, 0.6, 0.08, 0, -0.18);
    this.richChime(659.25, 0.6, 0.07, 0.02, 0);
    this.richChime(783.99, 0.68, 0.065, 0.04, 0.18);

    switch (profile) {
      case 'dragon':
        this.playSynthAirhorn(0.16, 0.75, 0);
        this.playSynthDragonRoar(0.15, 0);
        break;
      case 'splash':
        this.playSynthAirhorn(0.14, 0.68, -0.1);
        this.playSynthDuckQuack(0.14, 0.22, 1.04);
        break;
      case 'pirate':
        this.playSynthShipHorn(0.16, 1.35, 0);
        this.playSynthShipCreak(0.12, -0.1);
        break;
      case 'marsh':
        this.playSynthAirhorn(0.12, 0.56, -0.1);
        this.playSynthFrogRibbit(0.13, 0.2, 1.0);
        this.playSynthSkateGlide(0.1, 0.15);
        break;
      case 'dirt':
        this.playSynthAirhorn(0.18, 0.8, 0);
        this.playSynthTruckImpact(0.16, 0);
        this.playSample('engine_5', 0.26, 1.05, 0.05, 1.4, 0);
        break;
      case 'engine':
      case 'street':
        this.playSynthAirhorn(0.18, 0.8, 0);
        this.playSample('engine_5', 0.26, 1.05, 0.05, 1.4, 0);
        break;
      case 'skyway':
      case 'cyber':
        this.playSynthUfoWarp(0.13, 0);
        this.playSynthBrassFanfare(0.11);
        break;
      case 'appliance':
        this.playSynthToasterPop(0.14, 0);
        this.playSynthSpinCycle(0.12, 0.15);
        this.playSynthAirhorn(0.11, 0.55, 0);
        break;
      case 'kitchen':
        this.playSynthToasterPop(0.14, 0);
        this.playSynthAirhorn(0.11, 0.55, 0);
        break;
      case 'safari':
      case 'barnyard':
      case 'jungle':
        this.playSynthAirhorn(0.14, 0.68, 0);
        this.playSynthHoofbeats(0.13, -0.15);
        break;
      case 'glacier':
        this.playSynthAirhorn(0.12, 0.62, -0.1);
        this.playSynthIceGlide(0.085, 0.2);
        break;
      default:
        this.playSynthBrassFanfare(0.13);
        break;
    }
  }

  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    this.atmosphereActive = true;
    const seq = ++this.atmosphereSeq;

    switch (profile) {
      case 'dragon':
        this.startNoiseBed('lowpass', 450, 0.9, 0.055, -0.15, 0.15, 180);
        break;
      case 'splash':
      case 'pirate':
      case 'marsh':
        this.startNoiseBed('lowpass', 720, 0.8, 0.065, -0.18, 0.18, 220);
        break;
      case 'engine':
      case 'dirt':
      case 'street':
        this.startEngineRpmBed(seq);
        break;
      case 'glacier':
        this.startNoiseBed('bandpass', 480, 0.9, 0.045, -0.22, 0.12, 210);
        break;
      default:
        this.startNoiseBed('lowpass', 360, 0.6, 0.028, 0, 0.09, 90);
        break;
    }

    let count = 0;
    const scheduleNext = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
      const delayMs = 3600 + Math.random() * 2800;
      this.cueTimer = window.setTimeout(() => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
        count++;
        const rateJitter = 0.92 + Math.random() * 0.16;
        const pan = (count % 2 === 0 ? 1 : -1) * (0.2 + Math.random() * 0.35);

        switch (profile) {
          case 'dragon':
            this.playSynthDragonRoar(0.095, pan);
            break;
          case 'splash':
            this.playSynthDuckQuack(0.075, pan, rateJitter);
            break;
          case 'pirate':
            if (count % 3 === 0) this.playSynthShipHorn(0.08, 0.85, pan * 0.5);
            else this.playSynthShipCreak(0.07, pan);
            break;
          case 'marsh':
            if (count % 2 === 0) this.playSynthFrogRibbit(0.075, pan, rateJitter);
            else this.playSynthSkateGlide(0.065, pan);
            break;
          case 'dirt':
            if (count % 2 === 0) this.playSynthTruckImpact(0.11, pan);
            break;
          case 'glacier':
            this.playSynthIceGlide(0.055, pan);
            break;
          case 'appliance':
            if (count % 2 === 0) this.playSynthSpinCycle(0.08, pan);
            else this.playSynthToasterPop(0.07, pan);
            break;
          case 'kitchen':
            if (count % 2 === 0) this.playSynthToasterPop(0.07, pan);
            break;
          case 'skyway':
          case 'cyber':
            if (count % 2 === 0) this.playSynthUfoWarp(0.06, pan);
            break;
          case 'safari':
          case 'barnyard':
          case 'jungle':
            if (count % 3 === 0) this.playSample('animal', 0.16, rateJitter, 0, 1.1, pan);
            else this.playSynthHoofbeats(0.085, pan);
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
    if (this.rpmTimer) {
      window.clearTimeout(this.rpmTimer);
      this.rpmTimer = 0;
    }
    const beds = this.activeBeds.splice(0, this.activeBeds.length);
    if (!this.ctx || beds.length === 0) return;
    for (const b of beds) {
      b.stop(this.ctx);
    }
  }

  public playFinalTick(): void {
    this.richChime(659.25, 0.22, 0.085, 0, 0);
  }

  public playFinishFanfare(): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.playSynthBrassFanfare(0.16);
    this.playSynthCrowdApplause(0.24, 3.8, 0.08);
    this.richChime(523.25, 1.25, 0.075, 0.1, -0.35);
    this.richChime(659.25, 1.25, 0.07, 0.2, -0.12);
    this.richChime(783.99, 1.3, 0.07, 0.3, 0.12);
    this.richChime(1046.5, 1.45, 0.065, 0.4, 0.35);
  }
}

export const raceAudio = new RaceAudioEngine();
