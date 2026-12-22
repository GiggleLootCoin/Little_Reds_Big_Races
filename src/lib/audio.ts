import type { RaceEventDef } from '../types/race';

/**
 * Zero-dependency Web Audio procedural sound engine.
 * Synthesizes countdown ticks, themed start cues, rhythmic atmosphere,
 * finish buzzer/bells, and victory fanfare without any external audio files.
 */
class RaceAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.72;
  private noiseBuffer: AudioBuffer | null = null;
  private pulseInterval = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public setSettings(muted: boolean, volume: number): void {
    this.muted = muted;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.03);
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
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playCountdownBeep(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const freq = step === 3 ? 440 : step === 2 ? 523.25 : 659.25;

    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    sub.frequency.setValueAtTime(freq * 0.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(gain);
    sub.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.38);
    sub.stop(now + 0.38);
  }

  public playStartSignal(profile: RaceEventDef['soundProfile']): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Bright brass/whistle starter chord
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile === 'engine' ? 'sawtooth' : 'triangle';
      const start = now + idx * 0.025;
      osc.frequency.setValueAtTime(profile === 'engine' ? f * 0.5 : f, start);
      if (profile === 'engine') {
        osc.frequency.exponentialRampToValueAtTime(f, start + 0.28);
      }

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = profile === 'engine' ? 1400 : 3200;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + 0.7);
    });

    // Subtle crowd burst / themed texture
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value =
        profile === 'sleigh' || profile === 'bells' ? 4200
        : profile === 'splash' ? 1600
        : profile === 'engine' ? 650
        : 1200;
      filter.Q.value = profile === 'sleigh' || profile === 'bells' ? 2.5 : 1.1;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(profile === 'sleigh' ? 0.14 : 0.1, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(now);
      src.stop(now + 0.6);
    }
  }

  public startAtmosphere(profile: RaceEventDef['soundProfile']): void {
    this.stopAtmosphere();
    if (this.muted) return;

    let tick = 0;
    this.pulseInterval = window.setInterval(() => {
      if (this.muted || !this.ctx || this.ctx.state !== 'running' || !this.masterGain) return;
      const now = this.ctx.currentTime;
      tick++;

      // Gentle rhythmic motion accent so it stays lively without getting annoying
      if (profile === 'sleigh' || profile === 'bells') {
        if (this.noiseBuffer) {
          const src = this.ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.value = 5200;
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.018, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          src.connect(hp);
          hp.connect(g);
          g.connect(this.masterGain);
          src.start(now);
          src.stop(now + 0.09);
        }
      } else if (profile === 'hoof') {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(tick % 2 === 0 ? 150 : 125, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.055);
        g.gain.setValueAtTime(0.045, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.065);
      } else if (profile === 'engine') {
        const osc = this.ctx.createOscillator();
        const lp = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(75 + (tick % 4) * 6, now);
        lp.type = 'lowpass';
        lp.frequency.value = 260;
        g.gain.setValueAtTime(0.032, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
        osc.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.17);
      } else if (profile === 'splash' && this.noiseBuffer) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1100 + (tick % 3) * 200;
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.015, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        src.connect(bp);
        bp.connect(g);
        g.connect(this.masterGain);
        src.start(now);
        src.stop(now + 0.12);
      } else {
        // Light wooden pulse for bakery/sparkle
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(tick % 2 === 0 ? 330 : 293.66, now);
        g.gain.setValueAtTime(0.016, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.connect(g);
        g.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    }, 360);
  }

  public stopAtmosphere(): void {
    if (this.pulseInterval) {
      window.clearInterval(this.pulseInterval);
      this.pulseInterval = 0;
    }
  }

  public playFinalTick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playFinishFanfare(): void {
    this.stopAtmosphere();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;

    // Celebratory brass-bell fanfare (C5 -> E5 -> G5 -> C6)
    const arpeggio = [
      { freq: 523.25, t: 0.0, d: 0.22 },
      { freq: 659.25, t: 0.11, d: 0.22 },
      { freq: 783.99, t: 0.22, d: 0.26 },
      { freq: 1046.5, t: 0.34, d: 0.95 },
      { freq: 659.25, t: 0.34, d: 0.85 },
      { freq: 783.99, t: 0.34, d: 0.85 },
    ];

    arpeggio.forEach((n) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const start = now + n.t;
      osc.frequency.setValueAtTime(n.freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + n.d);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(start);
      osc.stop(start + n.d + 0.05);
    });

    // Warm applause/cheer shimmer
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1450;
      bp.Q.value = 0.7;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now + 0.1);
      gain.gain.linearRampToValueAtTime(0.12, now + 0.35);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
      src.connect(bp);
      bp.connect(gain);
      gain.connect(this.masterGain);
      src.start(now + 0.05);
      src.stop(now + 1.2);
    }
  }
}

export const raceAudio = new RaceAudioEngine();
