/**
 * Original procedural Christmas instrumental. No samples, recordings, or borrowed melodies.
 * Starts only after a user tap (mobile-browser autoplay policy) and can be stopped at any time.
 */
class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer = 0;
  private step = 0;
  private readonly scale = [0, 2, 4, 7, 9, 11, 12, 14, 16, 19];

  start(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtor) return false;
        this.ctx = new AudioCtor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.22;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      if (this.master) this.master.gain.setTargetAtTime(0.22, this.ctx.currentTime, 0.08);
      if (this.timer) window.clearInterval(this.timer);
      this.step = 0;
      this.playPhrase();
      this.timer = window.setInterval(() => this.playPhrase(), 2400);
      return true;
    } catch { return false; }
  }

  stop(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    if (this.ctx?.state === 'running') void this.ctx.suspend();
  }

  private note(freq: number, at: number, duration: number, type: OscillatorType, level: number, bell = false): void {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(level, at + (bell ? 0.008 : 0.045));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain); gain.connect(this.master);
    osc.start(at); osc.stop(at + duration + 0.03);
  }

  private playPhrase(): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.04;
    const roots = [196, 174.61, 146.83, 164.81, 130.81, 174.61, 196, 146.83];
    const root = roots[Math.floor(this.step / 2) % roots.length];
    [1, 1.25, 1.5].forEach((ratio, i) => this.note(root * ratio, now + i * 0.025, 2.15, 'sine', 0.025));
    const phraseShift = [0, 2, 4, 1, 3, 2, 5, 0][this.step % 8];
    for (let i = 0; i < 4; i++) {
      const degree = this.scale[(phraseShift + i * 2 + (Math.random() > 0.72 ? 1 : 0)) % this.scale.length];
      const freq = 523.25 * Math.pow(2, degree / 12);
      this.note(freq, now + i * 0.48 + Math.random() * 0.09, 0.72, 'sine', 0.055, true);
    }
    if (this.step % 2 === 0) {
      const bass = root / 2;
      this.note(bass, now + 0.02, 1.5, 'triangle', 0.045);
      this.note(bass * 2, now + 1.15, 0.75, 'triangle', 0.025);
    }
    this.step++;
  }
}

export const christmasMusic = new ChristmasMusicEngine();
