import type { RaceEventDef } from '../types/race';

/**
 * Rich Web Audio procedural soundscape & SFX engine for Little Red's Big Races.
 * Synthesizes distinct world-authentic ambient beds (flowing river & duck quacks,
 * layered sleigh bells & winter wind, warm brass chimes, multi-harmonic race engines,
 * hoofbeats, turkey gobbles, sparkling chimes), countdown horns, cheering crowds,
 * and celebratory victory fanfare — zero external audio dependencies.
 */
class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.78;
  private noiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private pulseInterval = 0;
  private bedSource: AudioBufferSourceNode | null = null;
  private bedGain: GainNode | null = null;

  private ensureContext(ignoreMute = false): AudioContext | null {
    if (this.muted && !ignoreMute) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;

      const limiter = this.ctx.createDynamicsCompressor();
      limiter.threshold.value = -16;
      limiter.knee.value = 18;
      limiter.ratio.value = 3.0;
      limiter.attack.value = 0.006;
      limiter.release.value = 0.22;

      const dryGain = this.ctx.createGain();
      dryGain.gain.value = 0.88;
      this.masterGain.connect(dryGain);
      dryGain.connect(limiter);

      // Subtle damped stadium/arena early-reflection room reverb
      const roomDur = 0.72;
      const roomLen = Math.floor(this.ctx.sampleRate * roomDur);
      const roomIr = this.ctx.createBuffer(2, roomLen, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = roomIr.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < roomLen; i++) {
          const t = i / roomLen;
          const env = Math.pow(1 - t, 2.9);
          lp += ((Math.random() * 2 - 1) - lp) * 0.22;
          d[i] = lp * env * 0.44;
        }
      }
      const convolver = this.ctx.createConvolver();
      convolver.buffer = roomIr;
      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.24;
      this.masterGain.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(limiter);

      limiter.connect(this.ctx.destination);
      this.createNoiseBuffers();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffers(): void {
    if (!this.ctx) return;
    const rate = this.ctx.sampleRate;
    const len = rate * 2;

    // White noise buffer
    const white = this.ctx.createBuffer(1, len, rate);
    const wd = white.getChannelData(0);
    for (let i = 0; i < len; i++) wd[i] = Math.random() * 2 - 1;
    this.noiseBuffer = white;

    // Warm pink-ish noise buffer for realistic water, wind, fireplace, and crowd beds
    const pink = this.ctx.createBuffer(1, len, rate);
    const pd = pink.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.08;
      b6 = w * 0.115926;
    }
    this.pinkNoiseBuffer = pink;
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

  private playDuckQuack(now: number, pitch = 1, gainPeak = 0.12): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const form = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(245 * pitch, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(195 * pitch, now + 0.22);

    form.type = 'bandpass';
    form.frequency.setValueAtTime(1180 * pitch, now);
    form.frequency.exponentialRampToValueAtTime(790 * pitch, now + 0.18);
    form.Q.value = 2.4;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak * 0.85, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    osc.connect(form);
    form.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  private playTurkeyGobble(now: number, gainPeak = 0.09): void {
    if (!this.ctx || !this.masterGain) return;
    for (let j = 0; j < 4; j++) {
      const st = now + j * 0.055;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(470 - j * 36, st);
      osc.frequency.exponentialRampToValueAtTime(280, st + 0.052);
      bp.type = 'bandpass';
      bp.frequency.value = 1040;
      bp.Q.value = 2.0;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(gainPeak, st + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.056);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.062);
    }
  }

  private playDonkeyBray(now: number, gainPeak = 0.075): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(410, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.12);
    osc.frequency.setValueAtTime(265, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.34);
    bp.type = 'bandpass';
    bp.frequency.value = 1050;
    bp.Q.value = 1.9;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.022);
    g.gain.setValueAtTime(gainPeak * 0.45, now + 0.14);
    g.gain.linearRampToValueAtTime(gainPeak * 0.85, now + 0.17);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  private playPenguinChirp(now: number, gainPeak = 0.095): void {
    if (!this.ctx || !this.masterGain) return;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.09;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(760 + i * 160, t);
      osc.frequency.exponentialRampToValueAtTime(1180 + i * 140, t + 0.055);
      osc.frequency.exponentialRampToValueAtTime(690, t + 0.09);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gainPeak, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.11);
    }
  }

  private playPolarBearRoar(now: number, gainPeak = 0.1): void {
    if (!this.ctx || !this.masterGain) return;
    const sub = this.ctx.createOscillator();
    const growl = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    sub.type = 'triangle';
    growl.type = 'sawtooth';
    sub.frequency.setValueAtTime(92, now);
    sub.frequency.exponentialRampToValueAtTime(58, now + 0.42);
    growl.frequency.setValueAtTime(138, now);
    growl.frequency.exponentialRampToValueAtTime(84, now + 0.42);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(480, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.42);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    sub.connect(lp);
    growl.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    sub.start(now);
    growl.start(now);
    sub.stop(now + 0.46);
    growl.stop(now + 0.46);
  }

  private playEngineRev(now: number, gainPeak = 0.09, duration = 0.45): void {
    if (!this.ctx || !this.masterGain) return;
    for (const det of [-8, 0, 7]) {
      const osc = this.ctx.createOscillator();
      const lp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(88, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + duration * 0.6);
      osc.frequency.exponentialRampToValueAtTime(132, now + duration);
      osc.detune.value = det;

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(360, now);
      lp.frequency.exponentialRampToValueAtTime(1100, now + duration * 0.5);

      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(gainPeak / 3, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + duration + 0.05);
    }
  }

  private playSleighBellBurst(now: number, gainPeak = 0.095): void {
    if (!this.ctx || !this.masterGain) return;
    const bellFreqs = [2349, 2637, 3136, 3520, 4186];
    bellFreqs.forEach((hz, i) => {
      const t = now + i * 0.014;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const pan = this.ctx!.createStereoPanner();
      pan.pan.value = (i - 2) * 0.26;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(gainPeak * 0.34, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(g);
      g.connect(pan);
      pan.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.045);
    gain.gain.setValueAtTime(0.085, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playCountdownBeep(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freq = step === 3 ? 440 : step === 2 ? 554.37 : 659.25;

    for (const [type, mul, vol] of [
      ['triangle', 1, 0.2],
      ['sine', 0.5, 0.13],
      ['sine', 2, 0.05],
    ] as const) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mul, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.4);
    }
  }

  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile === 'engine' ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.022;
      osc.frequency.setValueAtTime(f, start);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = profile === 'engine' ? 1400 : 3400;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.72);
    });

    if (profile === 'splash') {
      this.playDuckQuack(now + 0.05, 1.15, 0.13);
      this.playDuckQuack(now + 0.22, 0.92, 0.1);
    } else if (profile === 'turkey') {
      this.playTurkeyGobble(now + 0.04, 0.1);
    } else if (profile === 'penguin') {
      this.playPenguinChirp(now + 0.04, 0.1);
    } else if (profile === 'polarbear') {
      this.playPolarBearRoar(now + 0.03, 0.11);
    } else if (profile === 'hoof') {
      this.playDonkeyBray(now + 0.04, 0.085);
    } else if (profile === 'engine') {
      this.playEngineRev(now, 0.14, 0.55);
    } else if (profile === 'sleigh' || profile === 'bells') {
      this.playSleighBellBurst(now, 0.11);
    }

    // Crowd cheer burst
    if (this.pinkNoiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = profile === 'splash' ? 1400 : 1050;
      filter.Q.value = 0.75;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.26, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 1.0);
    }
  }

  private playTrackAccent(profile: RaceEventDef['soundProfile'], now: number, tick: number): void {
    if (!this.ctx || !this.masterGain) return;
    const ctx = this.ctx;
    const note = (freq: number, type: OscillatorType = 'sine', duration = 0.22, volume = 0.045, endFreq = freq): void => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      filter.type = 'lowpass';
      filter.frequency.value = 4200;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(filter); filter.connect(gain); gain.connect(this.masterGain!);
      osc.start(now); osc.stop(now + duration + 0.02);
    };
    switch (profile) {
      case 'ice': note(tick % 2 ? 1680 : 1320, 'sine', 0.3, 0.035, 760); break;
      case 'santa': case 'gift': note(tick % 2 ? 1046 : 784, 'triangle', 0.42, 0.055, 1568); this.playSleighBellBurst(now + 0.04, 0.035); break;
      case 'caroler': case 'market': note([523, 659, 784, 988][tick % 4], 'sine', 0.34, 0.04); break;
      case 'candy': note(tick % 2 ? 1568 : 1175, 'sine', 0.18, 0.035, 1900); break;
      case 'workshop': note(tick % 2 ? 220 : 330, 'triangle', 0.11, 0.05, 110); note(1760, 'sine', 0.16, 0.018); break;
      case 'nutcracker': { const chord = [392, 493.88, 587.33, 783.99]; note(chord[tick % 4], 'sawtooth', 0.26, 0.026, chord[tick % 4] * 0.985); if (tick % 2 === 0) note(98, 'triangle', 0.18, 0.065, 62); if (tick % 4 === 0) this.playSleighBellBurst(now + 0.06, 0.025); break; }
      case 'steam': note(tick % 2 ? 146.83 : 110, 'sawtooth', 0.3, 0.045, 55); if (tick % 3 === 0) note(659.25, 'triangle', 0.16, 0.025, 440); break;
      case 'reindeer': case 'forest': note(tick % 2 ? 392 : 294, 'triangle', 0.28, 0.035, 196); if (tick % 4 === 0) this.playSleighBellBurst(now, 0.045); break;
      case 'cupcake': case 'unicorn': note([784, 988, 1175, 1568][tick % 4], 'sine', 0.28, 0.04, 1175); break;
      default: note(440, 'triangle', 0.12, 0.025, 330); break;
    }
  }

  /**
   * Starts a continuous, world-matched ambient bed (flowing river, winter breeze,
   * roaring grandstands, etc.) plus lively periodic character sounds during the race.
   */
  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;

    // 1. Continuous soft ambient background bed using looped pink noise
    if (this.pinkNoiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      if (profile === 'splash') {
        filter.type = 'bandpass';
        filter.frequency.value = 680;
        filter.Q.value = 0.6;
      } else if (profile === 'engine') {
        filter.type = 'lowpass';
        filter.frequency.value = 340;
      } else if (profile === 'polarbear') {
        // Wide, low arctic wind bed; transient paw-crunches remain clear above it.
        filter.type = 'lowpass';
        filter.frequency.value = 285;
        filter.Q.value = 0.32;
      } else if (profile === 'sleigh' || profile === 'bells') {
        filter.type = 'bandpass';
        filter.frequency.value = 520;
        filter.Q.value = 0.45;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 460;
      }
      const bedGain = ctx.createGain();
      bedGain.gain.setValueAtTime(0.001, ctx.currentTime);
      bedGain.gain.linearRampToValueAtTime(profile === 'splash' ? 0.24 : profile === 'engine' ? 0.22 : profile === 'polarbear' ? 0.105 : 0.14, ctx.currentTime + 0.45);
      src.connect(filter);
      filter.connect(bedGain);
      bedGain.connect(this.masterGain);
      src.start();
      this.bedSource = src;
      this.bedGain = bedGain;
    }

    // 2. Dynamic rhythmic character & environmental SFX
    let tick = 0;
    this.pulseInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;
      const now = this.ctx.currentTime;
      tick++;

      if (profile === 'splash') {
        // Gentle splash bursts + playful duck quacks
        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1150 + Math.random() * 650;
          bp.Q.value = 1.6;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.032, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          src.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.18);
        }
        if (tick % 5 === 1 || tick % 8 === 0) {
          this.playDuckQuack(now, 0.88 + Math.random() * 0.36, 0.085);
        }
      } else if (profile === 'sleigh' || profile === 'bells') {
        if (tick % 2 === 0) this.playSleighBellBurst(now, 0.068);
      } else if (profile === 'penguin') {
        if (tick % 2 === 0 && this.noiseBuffer) {
          // Crisp ice-skate / belly-slide swoosh
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1850 + Math.random() * 650;
          bp.Q.value = 0.85;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.038, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
          src.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.16);
        }
      } else if (profile === 'polarbear') {
        // Crisp snow paw crunch + occasional arctic bear growl
        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1220 + Math.random() * 480;
          bp.Q.value = 0.7;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.042, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          src.connect(bp);
          bp.connect(g);
          g.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.13);
        }
        if (tick % 9 === 3) {
          this.playPolarBearRoar(now, 0.068);
        }
      } else if (profile === 'hoof') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tick % 2 === 0 ? 185 : 145, now);
        osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);
        g.gain.setValueAtTime(0.085, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.07);
        if (tick % 10 === 4) {
          this.playDonkeyBray(now, 0.065);
        }
      } else if (profile === 'engine') {
        this.playEngineRev(now, 0.065, 0.24);
      } else if (profile === 'turkey') {
        if (tick % 4 === 0) this.playTurkeyGobble(now, 0.08);
      } else if (['ice','santa','caroler','market','gift','candy','workshop','nutcracker','reindeer','forest','steam','cupcake','unicorn'].includes(profile)) {
        this.playTrackAccent(profile, now, tick);
      } else if (profile === 'chime' || profile === 'sparkle') {
        const notes = [659.25, 783.99, 987.77, 1174.66, 1318.51];
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(notes[tick % notes.length], now);
        g.gain.setValueAtTime(0.04, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.45);
      } else {
        // Light jolly bakery woodblock + tiny bell shimmer
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tick % 2 === 0 ? 440 : 349.23, now);
        g.gain.setValueAtTime(0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    }, 340);
  }

  public stopAtmosphere(): void {
    if (this.pulseInterval) {
      window.clearInterval(this.pulseInterval);
      this.pulseInterval = 0;
    }
    if (this.bedGain && this.ctx) {
      try {
        this.bedGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.12);
      } catch {
        // ignore closed context
      }
    }
    if (this.bedSource) {
      const old = this.bedSource;
      this.bedSource = null;
      window.setTimeout(() => {
        try {
          old.stop();
          old.disconnect();
        } catch {
          // ignore
        }
      }, 220);
    }
    this.bedGain = null;
  }

  public playFinalTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(988, now);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playFinishFanfare(isHoliday = true): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Grand victory brass + bell arpeggio
    const arpeggio = [
      { freq: 523.25, t: 0.0, d: 0.25 },
      { freq: 659.25, t: 0.09, d: 0.25 },
      { freq: 783.99, t: 0.18, d: 0.3 },
      { freq: 1046.5, t: 0.3, d: 1.25 },
      { freq: 659.25, t: 0.3, d: 1.15 },
      { freq: 783.99, t: 0.3, d: 1.15 },
      { freq: 1318.51, t: 0.44, d: 1.1 },
    ];

    arpeggio.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + n.t;
      osc.frequency.setValueAtTime(n.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + n.d + 0.06);
    });

    if (isHoliday) {
      this.playSleighBellBurst(now + 0.32, 0.12);
    }

    // Rich stadium applause & cheering roar
    if (this.pinkNoiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.pinkNoiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1280;
      bp.Q.value = 0.65;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + 0.08);
      gain.gain.linearRampToValueAtTime(0.32, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now + 0.05);
      src.stop(now + 1.9);
    }
  }
}

export const raceAudio = new RaceAudioEngine();
