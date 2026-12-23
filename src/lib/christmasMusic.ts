/**
 * Original, procedural festive instrumental written for Little Red's Big Races.
 * Synthesised in Web Audio: no samples, recordings, or borrowed melodies.
 * Four evolving sections with piano-like arpeggios, warm strings, bass and bell lead.
 */
class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer = 0;
  private bar = 0;
  private readonly tempo = 96;
  private readonly beat = 60 / this.tempo;
  private readonly chords = [
    [261.63, 329.63, 392.00, 493.88], // C
    [220.00, 261.63, 329.63, 392.00], // Am7
    [174.61, 220.00, 261.63, 349.23], // F
    [196.00, 246.94, 293.66, 392.00], // G
    [146.83, 196.00, 246.94, 293.66], // Dm
    [164.81, 207.65, 261.63, 329.63], // Em
    [174.61, 220.00, 261.63, 349.23],
    [196.00, 246.94, 293.66, 392.00],
  ];
  private readonly melodies = [
    [0, 7, 9, 7, 4, 7, 12, 9], [7, 9, 12, 14, 12, 9, 7, 4],
    [4, 7, 9, 12, 9, 7, 4, 2], [0, 4, 7, 9, 7, 4, 2, 0],
    [12, 14, 16, 19, 16, 14, 12, 9], [9, 12, 14, 16, 14, 12, 9, 7],
    [7, 11, 14, 16, 14, 11, 9, 7], [4, 7, 12, 16, 14, 12, 7, 4],
  ];
  private readonly scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];

  start(): boolean {
    if (typeof window === 'undefined') return false;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return false;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      this.master!.gain.setTargetAtTime(0.68, this.ctx.currentTime, 0.35);
      if (this.timer) window.clearInterval(this.timer);
      this.bar = 0;
      this.playBar();
      this.timer = window.setInterval(() => this.playBar(), this.beat * 4 * 1000);
      return true;
    } catch { return false; }
  }

  stop(): void {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = 0;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    if (this.ctx?.state === 'running') window.setTimeout(() => {
      if (!this.timer && this.ctx?.state === 'running') void this.ctx.suspend();
    }, 450);
  }

  private envelope(freq: number, at: number, length: number, peak: number, type: OscillatorType, attack: number, release: number, detune = 0): void {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    osc.detune.setValueAtTime(detune, at);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), at + attack);
    amp.gain.setTargetAtTime(0.0001, at + Math.max(attack, length - release), release / 3);
    osc.connect(amp); amp.connect(this.master);
    osc.start(at); osc.stop(at + length + release);
  }

  private bell(freq: number, at: number, strength = 0.1): void {
    this.envelope(freq, at, 0.72, strength, 'sine', 0.006, 0.48);
    this.envelope(freq * 2.756, at, 0.32, strength * 0.22, 'sine', 0.004, 0.2);
    this.envelope(freq * 4.08, at, 0.2, strength * 0.08, 'sine', 0.003, 0.12);
  }

  private piano(freq: number, at: number, strength = 0.055): void {
    this.envelope(freq, at, 0.38, strength, 'triangle', 0.008, 0.24);
    this.envelope(freq * 2, at, 0.2, strength * 0.25, 'sine', 0.006, 0.12);
  }

  private playBar(): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + 0.06;
    const section = Math.floor(this.bar / 8) % 4;
    const local = this.bar % 8;
    const chord = this.chords[local];
    const phrase = this.melodies[(local + section * 2) % this.melodies.length];
    const barLength = this.beat * 4;

    // Soft, slowly swelling string-like chord bed.
    chord.forEach((hz, i) => {
      const freq = hz * (section === 2 ? 0.5 : 1);
      this.envelope(freq, now, barLength * 0.94, section === 1 ? 0.018 : 0.024, 'sawtooth', 0.28, 0.7, i % 2 ? 5 : -5);
    });

    // Rolling piano arpeggio; pattern changes with each section.
    const arp = section % 2 ? [0, 2, 1, 3, 2, 1, 3, 2] : [0, 1, 2, 3, 2, 1, 2, 3];
    for (let i = 0; i < 8; i++) {
      const note = chord[arp[(i + local) % 8]];
      const octave = section === 3 && i > 5 ? 2 : 1;
      this.piano(note * octave, now + i * this.beat / 2, section === 2 ? 0.042 : 0.052);
    }

    // A lyrical bell melody with rests and phrase endings, not a four-note loop.
    for (let i = 0; i < 8; i++) {
      const degree = phrase[i];
      const octave = section === 2 && i % 3 === 0 ? 2 : 1;
      if ((local + i + section) % 7 !== 3) {
        const freq = 523.25 * Math.pow(2, degree / 12) * octave;
        this.bell(freq, now + i * this.beat / 2 + (i % 2 ? 0.04 : 0), section === 2 ? 0.12 : 0.085);
      }
    }

    // Gentle bass pulse anchors the harmony.
    const bass = chord[0] / 2;
    this.envelope(bass, now, 0.72, 0.052, 'triangle', 0.025, 0.38);
    this.envelope(bass, now + this.beat * 2, 0.55, 0.035, 'triangle', 0.02, 0.3);

    // A little turnaround flourish at each 8-bar phrase boundary.
    if (local === 7) {
      [0, 2, 4, 7].forEach((n, i) => this.bell(783.99 * Math.pow(2, n / 12), now + this.beat * (i * 0.38), 0.07));
    }
    this.bar++;
  }
}

export const christmasMusic = new ChristmasMusicEngine();
