import type { RaceEventDef } from '../types/race';

/**
 * Copyright-Safe Spatial Audio & SFX Engine for Little Red's Big Races.
 *
 * Uses ONLY:
 *  1) 100% original procedural Web Audio API synthesis (zero third-party recordings)
 *  2) Verified CC0 1.0 local audio assets documented in /AUDIO_RIGHTS_REGISTER.md:
 *     - audio/engine/loop_0.wav .. loop_5.wav (domasx2, OpenGameArt, CC0 1.0)
 *     - audio/snow/footstep-snow.wav (Kenney, CC0 1.0)
 *     - audio/bells/bell_01.ogg (Lavender CC0 Sounds, CC0 1.0)
 *     - audio/animals/animal-voice.wav (Lavender CC0 Sounds, CC0 1.0)
 *
 * All previously bundled undocumented MP3 files (and AI-generated applause.wav)
 * are excluded from active playback to protect YouTube monetisation.
 */

type VerifiedSfxId =
  | 'engine_0'
  | 'engine_1'
  | 'engine_2'
  | 'engine_3'
  | 'engine_4'
  | 'engine_5'
  | 'snow_step'
  | 'bell_01'
  | 'animal_voice';

const VERIFIED_SFX_PATHS: Record<VerifiedSfxId, string> = {
  engine_0: 'audio/engine/loop_0.wav',
  engine_1: 'audio/engine/loop_1.wav',
  engine_2: 'audio/engine/loop_2.wav',
  engine_3: 'audio/engine/loop_3.wav',
  engine_4: 'audio/engine/loop_4.wav',
  engine_5: 'audio/engine/loop_5.wav',
  snow_step: 'audio/snow/footstep-snow.wav',
  bell_01: 'audio/bells/bell_01.ogg',
  animal_voice: 'audio/animals/animal-voice.wav',
};

const audioBaseUrl = () => (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.78;
  private bufferCache = new Map<VerifiedSfxId, AudioBuffer>();
  private inflight = new Map<VerifiedSfxId, Promise<AudioBuffer | null>>();

  private activeBedNodes: Array<{ stop: () => void; gain: GainNode }> = [];
  private cueTimer = 0;
  private crowdWaveTimer = 0;
  private rpmTimer = 0;
  private atmosphereActive = false;
  private atmosphereSeq = 0;
  private engineLayers: Array<{ src: AudioBufferSourceNode; gain: GainNode; baseRate: number; baseGain: number }> = [];

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (this.muted && !ignoreMute) return null;
    if (typeof window === 'undefined') return null;

    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
      this.pinkNoiseBuffer = null;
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
        hp.frequency.value = 46;
        hp.Q.value = 0.6;

        const body = this.ctx.createBiquadFilter();
        body.type = 'lowshelf';
        body.frequency.value = 190;
        body.gain.value = 1.4;

        const presence = this.ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 2900;
        presence.Q.value = 0.8;
        presence.gain.value = 1.2;

        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -11;
        limiter.knee.value = 14;
        limiter.ratio.value = 4.0;
        limiter.attack.value = 0.004;
        limiter.release.value = 0.18;

        this.masterGain.connect(hp);
        hp.connect(body);
        body.connect(presence);
        presence.connect(limiter);
        limiter.connect(this.ctx.destination);

        // Pre-build reusable white & pink noise buffers for wind, stream, crowds, applause & steam
        const len = Math.floor(this.ctx.sampleRate * 2.5);
        this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        this.pinkNoiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const wData = this.noiseBuffer.getChannelData(0);
        const pData = this.pinkNoiseBuffer.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        let b3 = 0;
        let b4 = 0;
        let b5 = 0;
        let b6 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          wData[i] = white;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
          b6 = white * 0.115926;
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
    const cached = this.bufferCache.get(id);
    if (cached) return cached;
    const existing = this.inflight.get(id);
    if (existing) return existing;

    const ctx = this.ensureContext(true);
    if (!ctx || typeof fetch !== 'function') return null;

    const relPath = VERIFIED_SFX_PATHS[id];
    const promise = (async () => {
      try {
        const res = await fetch(`${audioBaseUrl()}${relPath}`);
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

  /** Preloads only verified CC0 1.0 local sound effects. */
  public preloadCore(): void {
    const core: VerifiedSfxId[] = ['bell_01', 'snow_step', 'animal_voice'];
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
    id: VerifiedSfxId,
    gainLevel = 0.45,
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
      src.playbackRate.value = Math.max(0.75, Math.min(1.35, rate));

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainLevel, t0 + 0.018);

      if (maxDurSec && maxDurSec < buf.duration / src.playbackRate.value) {
        const stopAt = t0 + maxDurSec;
        g.gain.setValueAtTime(gainLevel, Math.max(t0 + 0.03, stopAt - 0.18));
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
      });
    }
  }

  /** Original procedural warm marimba/concert chime */
  private richChime(freq: number, dur: number, peak: number, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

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

  /** Original procedural stadium crowd cheer / applause swell (zero external recordings) */
  private playCrowdSwell(durationSec: number, peakGain: number, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.pinkNoiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(720, t0);
    bp.frequency.linearRampToValueAtTime(1180, t0 + durationSec * 0.35);
    bp.frequency.linearRampToValueAtTime(840, t0 + durationSec);
    bp.Q.value = 0.65;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peakGain, t0 + Math.min(0.45, durationSec * 0.25));
    g.gain.setValueAtTime(peakGain * 0.85, t0 + durationSec * 0.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + durationSec);

    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    src.start(t0);
    src.stop(t0 + durationSec + 0.05);

    // Subtle crisp clap bursts layered across stereo field
    const claps = Math.min(18, Math.floor(durationSec * 6));
    for (let i = 0; i < claps; i++) {
      const ct = t0 + 0.08 + Math.random() * (durationSec * 0.72);
      const cSrc = ctx.createBufferSource();
      cSrc.buffer = this.noiseBuffer ?? this.pinkNoiseBuffer;
      const cBp = ctx.createBiquadFilter();
      cBp.type = 'bandpass';
      cBp.frequency.value = 1400 + Math.random() * 1400;
      cBp.Q.value = 2.0;
      const cg = ctx.createGain();
      const amp = peakGain * (0.14 + Math.random() * 0.16);
      cg.gain.setValueAtTime(0.0001, ct);
      cg.gain.linearRampToValueAtTime(amp, ct + 0.004);
      cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.055 + Math.random() * 0.03);
      cSrc.connect(cBp);
      cBp.connect(cg);
      this.connectPanned(cg, (Math.random() - 0.5) * 1.1);
      cSrc.start(ct);
      cSrc.stop(ct + 0.11);
    }
  }

  /** Original procedural brass fanfare horn chord */
  private playBrassNote(freq: number, dur: number, peak: number, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, t0);
    osc2.frequency.setValueAtTime(freq * 1.004, t0);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(Math.min(4800, freq * 2.1), t0);
    lp.frequency.exponentialRampToValueAtTime(Math.min(6200, freq * 6.5), t0 + 0.09);
    lp.frequency.exponentialRampToValueAtTime(Math.min(3400, freq * 3.0), t0 + dur);
    lp.Q.value = 0.8;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.045);
    g.gain.setValueAtTime(peak * 0.86, t0 + Math.max(0.08, dur * 0.65));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    this.connectPanned(g, pan);
    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + dur + 0.05);
    osc2.stop(t0 + dur + 0.05);
  }

  /** Original procedural race start airhorn */
  private playAirhorn(delaySec = 0, pan = 0): void {
    this.playBrassNote(349.23, 0.52, 0.075, delaySec, pan);
    this.playBrassNote(440.0, 0.52, 0.065, delaySec, pan);
    this.playBrassNote(523.25, 0.56, 0.06, delaySec, pan);
  }

  /** Original procedural playful duck quack (formant-filtered pitch drop) */
  private playDuckQuack(rate = 1, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520 * rate, t0);
    osc.frequency.exponentialRampToValueAtTime(310 * rate, t0 + 0.14);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450 * rate, t0);
    bp.frequency.exponentialRampToValueAtTime(780 * rate, t0 + 0.16);
    bp.Q.value = 3.2;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.14, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.19);

    osc.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    osc.stop(t0 + 0.22);
  }

  /** Original procedural turkey gobble warble */
  private playTurkeyGobble(rate = 1, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(410 * rate, t0);
    osc.frequency.linearRampToValueAtTime(280 * rate, t0 + 0.42);
    lfo.frequency.value = 24;
    lfoGain.gain.value = 65 * rate;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 920 * rate;
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.16, t0 + 0.03);
    g.gain.setValueAtTime(0.14, t0 + 0.28);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.46);

    osc.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    osc.start(t0);
    lfo.start(t0);
    osc.stop(t0 + 0.48);
    lfo.stop(t0 + 0.48);
  }

  /** Original procedural steam train whistle chord */
  private playTrainWhistle(delaySec = 0, pan = 0): void {
    this.playBrassNote(587.33, 0.85, 0.048, delaySec, pan);
    this.playBrassNote(739.99, 0.85, 0.04, delaySec, pan);
    this.playBrassNote(880.0, 0.9, 0.036, delaySec, pan);
  }

  /** Original procedural sleigh-bell cluster burst */
  private playSleighBellShake(gainLevel = 0.08, delaySec = 0, pan = 0): void {
    const freqs = [2850, 3420, 4180, 4960, 5820];
    freqs.forEach((f, idx) => {
      this.richChime(f, 0.14 + idx * 0.02, gainLevel * (0.45 + idx * 0.08), delaySec + idx * 0.012, pan);
    });
  }

  /** Original procedural hoofbeat clip-clop */
  private playHoofStep(delaySec = 0, pan = 0, rate = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 620 * rate;
    bp.Q.value = 4.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    src.start(t0);
    src.stop(t0 + 0.07);
  }

  /** Original procedural steam locomotive breathy double-puff chug */
  private playSteamChug(rate = 1, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.pinkNoiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    for (let p = 0; p < 4; p++) {
      const pt = t0 + p * (0.19 / rate);
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = (p % 2 === 0 ? 480 : 620) * rate;
      bp.Q.value = 1.1;
      const g = ctx.createGain();
      const peak = p % 2 === 0 ? 0.085 : 0.062;
      g.gain.setValueAtTime(0.0001, pt);
      g.gain.linearRampToValueAtTime(peak, pt + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, pt + 0.14 / rate);
      src.connect(bp);
      bp.connect(g);
      this.connectPanned(g, pan);
      src.start(pt);
      src.stop(pt + 0.18 / rate);
    }
  }

  /** Original procedural crystalline ice-blade carve shimmer */
  private playIceGlide(rate = 1, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2400 * rate, t0);
    bp.frequency.exponentialRampToValueAtTime(4200 * rate, t0 + 0.28);
    bp.frequency.exponentialRampToValueAtTime(1900 * rate, t0 + 0.65);
    bp.Q.value = 2.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.032, t0 + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.72);
    src.connect(bp);
    bp.connect(g);
    this.connectPanned(g, pan);
    src.start(t0);
    src.stop(t0 + 0.76);
  }

  /** Original procedural soft feather wing flutter */
  private playWingFlutter(rate = 1, delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || !this.pinkNoiseBuffer || this.muted) return;
    const t0 = ctx.currentTime + delaySec;
    for (let i = 0; i < 3; i++) {
      const wt = t0 + i * 0.085;
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 640 * rate + i * 110;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, wt);
      g.gain.linearRampToValueAtTime(0.055, wt + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, wt + 0.075);
      src.connect(lp);
      lp.connect(g);
      this.connectPanned(g, pan);
      src.start(wt);
      src.stop(wt + 0.09);
    }
  }

  /** Evolving LFO-modulated noise bed so wind, water & ambience breathe naturally without static looping */
  private startNoiseBed(
    freq: number,
    q: number,
    targetGain: number,
    seq: number,
    pan = 0,
    pink = true
  ): void {
    const ctx = this.ensureContext();
    const buf = pink ? this.pinkNoiseBuffer : this.noiseBuffer;
    if (!ctx || !this.masterGain || !buf || this.muted || !this.atmosphereActive || this.atmosphereSeq !== seq) {
      return;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    // Start at a random offset in the noise buffer so consecutive races never sound identical
    src.loopStart = 0;
    src.loopEnd = buf.duration;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq;
    bp.Q.value = q;

    const freqLfo = ctx.createOscillator();
    freqLfo.type = 'sine';
    freqLfo.frequency.value = 0.08 + Math.random() * 0.07; // slow 7–12s breathing cycle
    const freqLfoGain = ctx.createGain();
    freqLfoGain.gain.value = freq * 0.28;
    freqLfo.connect(freqLfoGain);
    freqLfoGain.connect(bp.frequency);

    const ampMod = ctx.createGain();
    ampMod.gain.value = 1.0;
    const ampLfo = ctx.createOscillator();
    ampLfo.type = 'sine';
    ampLfo.frequency.value = 0.055 + Math.random() * 0.06; // slow 9–18s swell
    const ampLfoGain = ctx.createGain();
    ampLfoGain.gain.value = 0.26;
    ampLfo.connect(ampLfoGain);
    ampLfoGain.connect(ampMod.gain);

    const g = ctx.createGain();
    const now = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(targetGain, now + 1.1);

    src.connect(bp);
    bp.connect(ampMod);
    ampMod.connect(g);
    this.connectPanned(g, pan);
    src.start(now, Math.random() * buf.duration * 0.8);
    freqLfo.start(now);
    ampLfo.start(now);

    this.activeBedNodes.push({
      gain: g,
      stop: () => {
        try {
          src.stop();
          freqLfo.stop();
          ampLfo.stop();
          src.disconnect();
          freqLfo.disconnect();
          ampLfo.disconnect();
          freqLfoGain.disconnect();
          ampLfoGain.disconnect();
          bp.disconnect();
          ampMod.disconnect();
          g.disconnect();
        } catch {
          // ignore
        }
      },
    });
  }

  /** Crossfaded verified CC0 engine RPM loops (loop_0.wav .. loop_5.wav) with live surging RPM sweep */
  private startEngineLoopBed(seq: number): void {
    const ids: VerifiedSfxId[] = ['engine_0', 'engine_2', 'engine_4'];
    ids.forEach((id, idx) => {
      void this.loadBuffer(id).then((buf) => {
        if (!buf || !this.atmosphereActive || this.atmosphereSeq !== seq || !this.ctx || !this.masterGain || this.muted) {
          return;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const baseRate = 0.94 + idx * 0.06;
        const baseGain = idx === 1 ? 0.088 : 0.048;
        src.playbackRate.value = baseRate;
        const g = this.ctx.createGain();
        const now = this.ctx.currentTime;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(baseGain, now + 0.85);
        src.connect(g);
        this.connectPanned(g, (idx - 1) * 0.22);
        src.start(now, Math.random() * Math.max(0.05, buf.duration * 0.5));
        this.engineLayers.push({ src, gain: g, baseRate, baseGain });
        this.activeBedNodes.push({
          gain: g,
          stop: () => {
            try {
              src.stop();
              src.disconnect();
              g.disconnect();
            } catch {
              // ignore
            }
          },
        });
      });
    });

    // Slowly surge & crossfade RPM across the 3 loops so race cars feel alive on straights & turns
    let phase = Math.random() * Math.PI * 2;
    const sweep = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || !this.ctx || this.muted) return;
      phase += 0.42;
      const now = this.ctx.currentTime;
      for (let i = 0; i < this.engineLayers.length; i++) {
        const layer = this.engineLayers[i];
        const surge = Math.sin(phase + i * 1.15);
        const rate = layer.baseRate * (0.95 + (surge * 0.5 + 0.5) * 0.14);
        const gain = layer.baseGain * (0.68 + (Math.cos(phase * 0.8 + i) * 0.5 + 0.5) * 0.55);
        try {
          layer.src.playbackRate.setTargetAtTime(rate, now, 0.35);
          layer.gain.gain.setTargetAtTime(gain, now, 0.35);
        } catch {
          // ignore
        }
      }
      this.rpmTimer = window.setTimeout(sweep, 900);
    };
    this.rpmTimer = window.setTimeout(sweep, 1100);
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

  /** Resonant concert-chime 3-2-1 countdown */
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

  /** Copyright-safe stereo start launch tailored to every world */
  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.playCrowdSwell(2.2, 0.16, 0.04, 0);
    this.richChime(523.25, 0.62, 0.075, 0, -0.18);
    this.richChime(659.25, 0.62, 0.065, 0.02, 0);
    this.richChime(783.99, 0.68, 0.06, 0.04, 0.18);

    switch (profile) {
      case 'splash':
        this.playAirhorn(0, 0);
        this.playDuckQuack(1.04, 0.14, 0.22);
        this.playDuckQuack(0.94, 0.38, -0.2);
        break;
      case 'turkey':
        this.playAirhorn(0, 0);
        this.playTurkeyGobble(1.0, 0.14, -0.18);
        break;
      case 'engine':
        this.playAirhorn(0, 0.12);
        this.playSample('engine_5', 0.26, 1.08, 0.04, 1.4, 0);
        break;
      case 'steam':
        this.playTrainWhistle(0.02, 0);
        break;
      case 'hoof':
        this.playAirhorn(0, 0);
        this.playHoofStep(0.18, -0.2, 1.0);
        this.playHoofStep(0.32, 0.2, 1.12);
        this.playSample('animal_voice', 0.22, 1.0, 0.14, 1.2, 0.18);
        break;
      case 'penguin':
      case 'polarbear':
      case 'ice':
        this.playSample('bell_01', 0.32, 1.05, 0.02, 1.4, -0.18);
        this.playSample('snow_step', 0.28, 1.0, 0.14, 1.0, 0.2);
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
        this.playSample('bell_01', 0.34, 1.0, 0.02, 1.5, -0.2);
        this.playSleighBellShake(0.055, 0.12, 0.22);
        break;
      default:
        this.playBrassNote(523.25, 0.5, 0.055, 0, -0.15);
        this.playBrassNote(659.25, 0.55, 0.05, 0.08, 0.15);
        break;
    }
  }

  /** Safe ambience beds & naturally spaced world cues */
  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    this.atmosphereActive = true;
    const seq = ++this.atmosphereSeq;

    switch (profile) {
      case 'splash':
        this.startNoiseBed(520, 0.65, 0.06, seq, -0.2, true);
        this.startNoiseBed(980, 0.9, 0.035, seq, 0.22, true);
        break;
      case 'engine':
        this.startEngineLoopBed(seq);
        this.startNoiseBed(860, 0.85, 0.04, seq, 0.2, true);
        break;
      case 'steam':
        this.startNoiseBed(360, 0.7, 0.05, seq, -0.12, true);
        break;
      case 'ice':
      case 'penguin':
      case 'polarbear':
        this.startNoiseBed(420, 0.8, 0.055, seq, -0.2, true);
        break;
      case 'sleigh':
      case 'bells':
      case 'reindeer':
      case 'santa':
        this.startNoiseBed(460, 0.8, 0.035, seq, -0.24, true);
        break;
      default:
        this.startNoiseBed(780, 0.9, 0.03, seq, 0, true);
        break;
    }

    let count = 0;
    const scheduleNext = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
      const delayMs = 3600 + Math.random() * 2800;
      this.cueTimer = window.setTimeout(() => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
        count++;
        const rateJitter = 0.94 + Math.random() * 0.12;
        const pan = (count % 2 === 0 ? 1 : -1) * (0.2 + Math.random() * 0.35);

        switch (profile) {
          case 'splash':
            this.playDuckQuack(rateJitter, 0, pan);
            if (count % 2 === 0) this.playWingFlutter(rateJitter, 0.14, -pan * 0.6);
            if (count % 3 === 0) this.playDuckQuack(rateJitter * 1.12, 0.26, -pan * 0.7);
            break;
          case 'turkey':
            this.playTurkeyGobble(rateJitter, 0, pan);
            if (count % 2 === 1) this.playWingFlutter(rateJitter * 0.9, 0.35, -pan * 0.5);
            break;
          case 'steam':
            if (count % 2 === 0) {
              this.playSteamChug(rateJitter, 0, pan * 0.5);
            } else {
              this.playTrainWhistle(0, pan * 0.6);
            }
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
            this.playSleighBellShake(0.036 + Math.random() * 0.014, 0, pan);
            if (profile === 'reindeer' && count % 2 === 0) {
              this.playHoofStep(0.18, -pan * 0.4, rateJitter);
              this.playHoofStep(0.34, -pan * 0.4, rateJitter * 1.08);
            }
            break;
          case 'ice':
          case 'penguin':
          case 'polarbear':
            if (count % 2 === 0) {
              this.playSample('snow_step', 0.2, rateJitter, 0, 0.9, pan);
            } else {
              this.playIceGlide(rateJitter, 0, pan);
            }
            break;
          case 'hoof':
            // Natural 4-beat galloping hoof cadence with slight timing & pitch jitter
            this.playHoofStep(0, pan, rateJitter);
            this.playHoofStep(0.12, pan * 0.85, rateJitter * 1.06);
            this.playHoofStep(0.27, pan * 0.7, rateJitter * 0.94);
            this.playHoofStep(0.41, pan * 0.6, rateJitter * 1.12);
            break;
          case 'unicorn':
            this.richChime(587.33 * rateJitter, 0.55, 0.028, 0, pan);
            this.richChime(880 * rateJitter, 0.6, 0.022, 0.14, -pan);
            break;
          default:
            break;
        }
        scheduleNext();
      }, delayMs);
    };
    scheduleNext();

    // Long, layered procedural crowd ambience. Vary timing, duration and stereo
    // position so cheers feel like a living stadium, not a tiny repeating cue.
    const scheduleCrowdWave = () => {
      if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
      const waitMs = 18000 + Math.random() * 12000;
      this.crowdWaveTimer = window.setTimeout(() => {
        if (!this.atmosphereActive || this.atmosphereSeq !== seq || this.muted) return;
        const pan = (Math.random() - 0.5) * 0.82;
        const duration = 6.5 + Math.random() * 3.5;
        const gain = 0.045 + Math.random() * 0.025;
        this.playCrowdSwell(duration, gain, 0, pan);
        // A second, quieter distant group gives the main cheer a wider,
        // less synthetic stadium response without introducing outside audio.
        this.playCrowdSwell(duration * 0.72, gain * 0.58, 1.4 + Math.random() * 1.2, -pan * 0.8);
        scheduleCrowdWave();
      }, waitMs);
    };
    scheduleCrowdWave();
  }

  public stopAtmosphere(): void {
    this.atmosphereActive = false;
    this.atmosphereSeq++;
    this.engineLayers = [];
    if (this.cueTimer) {
      window.clearTimeout(this.cueTimer);
      this.cueTimer = 0;
    }
    if (this.crowdWaveTimer) {
      window.clearTimeout(this.crowdWaveTimer);
      this.crowdWaveTimer = 0;
    }
    if (this.rpmTimer) {
      window.clearTimeout(this.rpmTimer);
      this.rpmTimer = 0;
    }
    const nodes = this.activeBedNodes.splice(0, this.activeBedNodes.length);
    if (!this.ctx || nodes.length === 0) return;

    const now = this.ctx.currentTime;
    for (const n of nodes) {
      try {
        n.gain.gain.cancelScheduledValues(now);
        n.gain.gain.setValueAtTime(n.gain.gain.value, now);
        n.gain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
      } catch {
        // ignore
      }
      window.setTimeout(() => n.stop(), 360);
    }
  }

  /** Clean subtle concert chime tick for final 5 seconds */
  public playFinalTick(): void {
    this.richChime(659.25, 0.22, 0.085, 0, 0);
  }

  /** Original procedural championship brass fanfare + crowd cheer swell */
  public playFinishFanfare(isHoliday = true): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    // Triumphant original C-major brass fanfare motif
    this.playBrassNote(523.25, 0.24, 0.06, 0.0, -0.2);
    this.playBrassNote(659.25, 0.24, 0.06, 0.14, 0.0);
    this.playBrassNote(783.99, 0.28, 0.065, 0.28, 0.2);
    this.playBrassNote(1046.5, 1.35, 0.072, 0.44, 0.0);
    this.playBrassNote(523.25, 1.35, 0.055, 0.44, -0.28);
    this.playBrassNote(659.25, 1.35, 0.052, 0.44, 0.28);
    this.playBrassNote(783.99, 1.35, 0.05, 0.44, 0.0);

    // Original procedural cheering stadium crowd + applause swell
    this.playCrowdSwell(4.2, 0.22, 0.08, 0);

    // Shimmering championship major-9th arpeggio lift
    this.richChime(523.25, 1.2, 0.07, 0.12, -0.35);
    this.richChime(659.25, 1.25, 0.065, 0.22, -0.12);
    this.richChime(783.99, 1.3, 0.065, 0.32, 0.12);
    this.richChime(1046.5, 1.45, 0.06, 0.44, 0.35);
    if (isHoliday) {
      this.playSample('bell_01', 0.28, 1.0, 0.48, 2.0, 0);
      this.playSleighBellShake(0.048, 0.56, 0);
    }
  }
}

export const raceAudio = new RaceAudioEngine();
