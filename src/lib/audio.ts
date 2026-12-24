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
  private reverb: ConvolverNode | null = null;
  private reverbSend: GainNode | null = null;
  private recordedBuffers: Record<string, AudioBuffer> = {};
  private recordedLoad: Promise<void> | null = null;
  private engineActive = false;
  private engineNodes: Array<{ source: AudioBufferSourceNode; gain: GainNode }> = [];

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
      limiter.threshold.value = -18;
      limiter.knee.value = 16;
      limiter.ratio.value = 3.5;
      limiter.attack.value = 0.008;
      limiter.release.value = 0.22;
      this.masterGain.connect(limiter);
      limiter.connect(this.ctx.destination);

      // Short, warm room reverb on a quiet parallel send adds depth without washing out transients.
      this.reverb = this.ctx.createConvolver();
      this.reverbSend = this.ctx.createGain();
      const impulseLength = Math.floor(this.ctx.sampleRate * 0.72);
      const impulse = this.ctx.createBuffer(2, impulseLength, this.ctx.sampleRate);
      for (let channel = 0; channel < 2; channel++) {
        const data = impulse.getChannelData(channel);
        for (let i = 0; i < impulseLength; i++) {
          const decay = Math.pow(1 - i / impulseLength, 3.4);
          data[i] = (Math.random() * 2 - 1) * decay * 0.16;
        }
      }
      this.reverb.buffer = impulse;
      this.reverbSend.gain.value = 0.075;
      this.masterGain.connect(this.reverb);
      this.reverb.connect(this.reverbSend);
      this.reverbSend.connect(limiter);
      this.createNoiseBuffers();
      this.loadRecordedAssets();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private loadRecordedAssets(): Promise<void> {
    if (this.recordedLoad) return this.recordedLoad;
    if (!this.ctx) return Promise.resolve();
    const assets: Record<string, string> = {
      snow: 'audio/snow/footstep-snow.wav',
      crowd: 'audio/crowd/applause.wav',
      bells: 'audio/bells/bell_01.ogg',
      animal: 'audio/animals/animal-voice.wav',
      engine0: 'audio/engine/loop_0.wav',
      engine1: 'audio/engine/loop_1.wav',
      engine2: 'audio/engine/loop_2.wav',
      engine3: 'audio/engine/loop_3.wav',
      engine4: 'audio/engine/loop_4.wav',
      engine5: 'audio/engine/loop_5.wav',
    };
    const base = typeof import.meta !== 'undefined' ? import.meta.env.BASE_URL : '/';
    this.recordedLoad = Promise.all(Object.entries(assets).map(async ([key, path]) => {
      try {
        const response = await fetch(`${base}${path}`);
        if (!response.ok) return;
        const bytes = await response.arrayBuffer();
        if (!this.ctx) return;
        this.recordedBuffers[key] = await this.ctx.decodeAudioData(bytes);
      } catch {
        // Keep the existing procedural fallback if an optional recording cannot load.
      }
    })).then(() => {
      if (this.engineActive) this.startRecordedEngineNodes();
    });
    return this.recordedLoad;
  }

  private playRecorded(key: string, volume = 0.3, rate = 1): void {
    const ctx = this.ensureContext();
    const buffer = this.recordedBuffers[key];
    if (!ctx || !buffer || !this.masterGain || this.muted) return;
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.masterGain);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    source.start();
  }

  private startRecordedEngineNodes(): void {
    const ctx = this.ctx;
    if (!ctx || this.engineNodes.length || !this.engineActive) return;
    for (let i = 0; i < 6; i++) {
      const buffer = this.recordedBuffers[`engine${i}`];
      if (!buffer) continue;
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.loop = true;
      gain.gain.value = i === 0 ? 0.42 : 0.0001;
      source.connect(gain);
      gain.connect(this.masterGain!);
      source.start();
      this.engineNodes.push({ source, gain });
    }
  }

  private updateRecordedEngine(tick: number): void {
    if (!this.ctx || !this.engineNodes.length) return;
    const position = ((Math.sin(tick * 0.105) + 1) * 0.5) * (this.engineNodes.length - 1);
    const lower = Math.floor(position);
    const blend = position - lower;
    this.engineNodes.forEach((node, index) => {
      const weight = index === lower ? 1 - blend : index === lower + 1 ? blend : 0;
      node.gain.gain.setTargetAtTime(Math.max(0.0001, weight * 0.46), this.ctx!.currentTime, 0.16);
    });
  }

  private stopRecordedEngine(): void {
    this.engineActive = false;
    for (const node of this.engineNodes) {
      try { node.gain.gain.setTargetAtTime(0.0001, this.ctx?.currentTime ?? 0, 0.035); node.source.stop((this.ctx?.currentTime ?? 0) + 0.18); } catch { /* already stopped */ }
    }
    this.engineNodes = [];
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
    form.frequency.setValueAtTime(1350 * pitch, now);
    form.frequency.exponentialRampToValueAtTime(920 * pitch, now + 0.18);
    form.Q.value = 3.2;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.23);

    osc.connect(form);
    form.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  private playTurkeyGobble(now: number, gainPeak = 0.1): void {
    if (!this.ctx || !this.masterGain) return;
    for (let j = 0; j < 4; j++) {
      const st = now + j * 0.055;
      const osc = this.ctx.createOscillator();
      const bp = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(490 - j * 38, st);
      osc.frequency.exponentialRampToValueAtTime(290, st + 0.052);
      bp.type = 'bandpass';
      bp.frequency.value = 1150;
      bp.Q.value = 2.6;
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(gainPeak, st + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.055);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      osc.start(st);
      osc.stop(st + 0.06);
    }
  }

  private playDonkeyBray(now: number, gainPeak = 0.08): void {
    if (!this.ctx || !this.masterGain) return;
    // Realistic cheerful hee-haw motif
    const osc = this.ctx.createOscillator();
    const bp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
    osc.frequency.setValueAtTime(270, now + 0.15);
    osc.frequency.exponentialRampToValueAtTime(215, now + 0.34);
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 2.4;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.02);
    g.gain.setValueAtTime(gainPeak * 0.45, now + 0.14);
    g.gain.linearRampToValueAtTime(gainPeak * 0.9, now + 0.17);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  private playEngineRev(now: number, gainPeak = 0.11, duration = 0.45): void {
    if (!this.ctx || !this.masterGain) return;
    // Layered low combustion pulse, harmonics and a rising intake whine.
    const layers: Array<{ type: OscillatorType; start: number; end: number; level: number; cutoff: number; detune: number }> = [
      { type: 'sawtooth', start: 76, end: 188, level: 0.42, cutoff: 1250, detune: -5 },
      { type: 'sawtooth', start: 82, end: 204, level: 0.34, cutoff: 1550, detune: 5 },
      { type: 'triangle', start: 38, end: 94, level: 0.52, cutoff: 260, detune: 0 },
      { type: 'triangle', start: 152, end: 376, level: 0.12, cutoff: 2600, detune: 0 },
    ];
    layers.forEach((layer, index) => {
      const osc = this.ctx!.createOscillator();
      const filter = this.ctx!.createBiquadFilter();
      const amp = this.ctx!.createGain();
      osc.type = layer.type;
      osc.detune.value = layer.detune;
      osc.frequency.setValueAtTime(layer.start, now);
      osc.frequency.exponentialRampToValueAtTime(layer.end, now + duration * 0.62);
      osc.frequency.exponentialRampToValueAtTime(layer.start * 1.28, now + duration);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(layer.cutoff * 0.42, now);
      filter.frequency.exponentialRampToValueAtTime(layer.cutoff, now + duration * 0.5);
      filter.Q.value = index < 2 ? 1.15 : 0.55;
      amp.gain.setValueAtTime(0.0001, now);
      amp.gain.linearRampToValueAtTime(gainPeak * layer.level, now + 0.055);
      amp.gain.setValueAtTime(gainPeak * layer.level * 0.78, now + duration * 0.58);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(filter);
      filter.connect(amp);
      amp.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + duration + 0.025);
    });
  }

  private playSleighBellBurst(now: number, gainPeak = 0.11): void {
    if (!this.ctx || !this.masterGain) return;
    // Small inharmonic partial stacks emulate struck metal bells, with varied timing and stereo placement.
    const notes = [1568, 1976, 2349, 2637, 3136];
    notes.forEach((hz, i) => {
      const at = now + i * 0.026 + Math.random() * 0.012;
      const pan = this.ctx!.createStereoPanner();
      pan.pan.value = (i - 2) * 0.24;
      const body = this.ctx!.createGain();
      const shimmer = this.ctx!.createGain();
      const fundamental = this.ctx!.createOscillator();
      const upper = this.ctx!.createOscillator();
      const high = this.ctx!.createOscillator();
      fundamental.type = 'sine';
      upper.type = 'sine';
      high.type = 'sine';
      fundamental.frequency.setValueAtTime(hz, at);
      upper.frequency.setValueAtTime(hz * 2.71, at);
      high.frequency.setValueAtTime(hz * 5.43, at);
      body.gain.setValueAtTime(0.0001, at);
      body.gain.linearRampToValueAtTime(gainPeak * (0.26 + Math.random() * 0.12), at + 0.004);
      body.gain.exponentialRampToValueAtTime(0.0001, at + 0.58);
      shimmer.gain.setValueAtTime(0.0001, at);
      shimmer.gain.linearRampToValueAtTime(gainPeak * 0.075, at + 0.002);
      shimmer.gain.exponentialRampToValueAtTime(0.0001, at + 0.31);
      fundamental.connect(body);
      upper.connect(body);
      high.connect(shimmer);
      body.connect(pan);
      shimmer.connect(pan);
      pan.connect(this.masterGain!);
      fundamental.start(at); upper.start(at); high.start(at);
      fundamental.stop(at + 0.61); upper.stop(at + 0.59); high.stop(at + 0.33);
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
    gain.gain.setValueAtTime(0.09, now);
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

    // Warm layered brass/chime countdown tone
    for (const [type, mul, vol] of [
      ['triangle', 1, 0.22],
      ['sine', 0.5, 0.14],
      ['sine', 2, 0.06],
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

    // Bright fanfare chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile === 'engine' ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.022;
      osc.frequency.setValueAtTime(f, start);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = profile === 'engine' ? 1600 : 3800;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.72);
    });

    // World-authentic launch cue!
    if (profile === 'splash') {
      this.playDuckQuack(now + 0.05, 1.15, 0.14);
      this.playDuckQuack(now + 0.22, 0.92, 0.11);
    } else if (profile === 'turkey') {
      this.playTurkeyGobble(now + 0.04, 0.11);
    } else if (profile === 'penguin') {

    } else if (profile === 'hoof') {
      this.playRecorded('animal', 0.48);
      // Use the installed animal recording; avoid layering an obviously synthetic bray.
    } else if (profile === 'engine') {
      this.playEngineRev(now, 0.16, 0.55);
    } else if (profile === 'sleigh' || profile === 'bells') {
      this.playSleighBellBurst(now, 0.13);
    }

    // Clean launch sparkle: a short, pitched three-note flourish instead of broadband noise.
    [1, 1.25, 1.5].forEach((ratio, index) => {
      const bell = ctx.createOscillator();
      const partial = ctx.createOscillator();
      const envelope = ctx.createGain();
      const shimmer = ctx.createGain();
      const at = now + index * 0.075;
      bell.type = 'sine';
      partial.type = 'triangle';
      bell.frequency.setValueAtTime(660 * ratio, at);
      partial.frequency.setValueAtTime(1320 * ratio, at);
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.linearRampToValueAtTime(0.075 - index * 0.012, at + 0.012);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.62);
      shimmer.gain.setValueAtTime(0.0001, at);
      shimmer.gain.linearRampToValueAtTime(0.018, at + 0.008);
      shimmer.gain.exponentialRampToValueAtTime(0.0001, at + 0.38);
      bell.connect(envelope); envelope.connect(this.masterGain!);
      partial.connect(shimmer); shimmer.connect(this.masterGain!);
      bell.start(at); partial.start(at);
      bell.stop(at + 0.65); partial.stop(at + 0.4);
    });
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
      case 'reindeer': case 'forest': note(tick % 2 ? 392 : 294, 'triangle', 0.28, 0.035, 196); if (tick % 4 === 0) this.playSleighBellBurst(now, 0.045); break;
      case 'steam': note(110 + (tick % 3) * 24, 'sawtooth', 0.32, 0.06, 58); if (tick % 3 === 0) note(880, 'sine', 0.1, 0.025, 440); break;
      case 'cupcake': case 'unicorn': note([784, 988, 1175, 1568][tick % 4], 'sine', 0.28, 0.04, 1175); break;
      case 'nutcracker':
        note(tick % 2 ? 1318.5 : 987.77, 'triangle', 0.24, 0.052, tick % 2 ? 1568 : 1175);
        note(tick % 4 === 0 ? 185 : 240, 'square', 0.06, 0.025, 120);
        if (tick % 2 === 0) this.playSleighBellBurst(now + 0.02, 0.032);
        break;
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

    // Keep the soundstage clean: no continuous synthetic pink-noise bed.
    if (profile === 'engine') {
      this.engineActive = true;
      void this.loadRecordedAssets();
      this.startRecordedEngineNodes();
    }

    // 2. Dynamic rhythmic character & environmental SFX
    let tick = 0;
    this.pulseInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;
      const now = this.ctx.currentTime;
      tick++;

      if (profile === 'engine') {
        this.updateRecordedEngine(tick);
        // Keep the engine bed recording-led; no synthetic oscillator rev layered over it.
      } else if (profile === 'penguin' || profile === 'ice') {
        if (tick % 3 === 0) this.playRecorded('snow', 0.28, 0.92 + Math.random() * 0.18);
      } else if (profile === 'hoof' || profile === 'reindeer' || profile === 'forest') {
        if (tick % 6 === 0) this.playRecorded('animal', 0.25, 0.92 + Math.random() * 0.16);
        if (tick % 3 === 0) this.playRecorded('bells', 0.12, 0.95 + Math.random() * 0.1);
      } else if (profile === 'sleigh' || profile === 'bells') {
        if (tick % 4 === 0) this.playRecorded('bells', 0.20, 0.9 + Math.random() * 0.2);
      } else if (profile === 'splash') {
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
      } else if (['ice','santa','caroler','market','gift','candy','workshop','reindeer','forest','steam','cupcake','unicorn'].includes(profile)) {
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
    }, 760);
  }

  public stopAtmosphere(): void {
    this.stopRecordedEngine();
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

    this.playRecorded('crowd', 0.58);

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
      this.playRecorded('bells', 0.34);
    }

    // Layered applause-like transients: short filtered claps with irregular timing and stereo spread.
    if (this.noiseBuffer) {
      for (let i = 0; i < 26; i++) {
        const at = now + 0.08 + i * 0.052 + Math.random() * 0.16;
        const src = ctx.createBufferSource();
        const band = ctx.createBiquadFilter();
        const high = ctx.createBiquadFilter();
        const envelope = ctx.createGain();
        const pan = ctx.createStereoPanner();
        src.buffer = this.noiseBuffer;
        band.type = 'bandpass';
        band.frequency.value = 1050 + Math.random() * 1500;
        band.Q.value = 0.85 + Math.random() * 0.65;
        high.type = 'highpass';
        high.frequency.value = 520;
        pan.pan.value = Math.random() * 1.7 - 0.85;
        const peak = 0.025 + Math.random() * 0.026;
        envelope.gain.setValueAtTime(0.0001, at);
        envelope.gain.linearRampToValueAtTime(peak, at + 0.006);
        envelope.gain.exponentialRampToValueAtTime(0.0001, at + 0.075 + Math.random() * 0.035);
        src.connect(band);
        band.connect(high);
        high.connect(envelope);
        envelope.connect(pan);
        pan.connect(this.masterGain);
        src.start(at);
        src.stop(at + 0.12);
      }
    }
  }
}

export const raceAudio = new RaceAudioEngine();
