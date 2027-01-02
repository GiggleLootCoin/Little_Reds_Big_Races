import { resolveLabelCollisions, type RaceEngineCallbacks, type RacePerfSnapshot, type ResolvedQualityTier } from '../three/RaceEngine';
import { generateDrawCode, secureRandomFloat, secureRandomInt } from '../lib/random';
import type {
  CameraMode,
  LightingMode,
  QualityTier,
  RaceEventDef,
  RacePhase,
  RacerSlot,
  RaceThemeId,
  RaceWinnerResult,
} from '../types/race';

const JPG_WORLD_ART = new Set<RaceThemeId>([
  'banana_run',
  'doughnut_bakery',
  'milk_express',
  'panda_grove',
  'wizard_spire',
  'detective_alley',
  'candle_speedway',
  'supercar_gp',
]);

function getWorldArtworkUrl(eventId: RaceThemeId): string {
  const ext = JPG_WORLD_ART.has(eventId) ? 'jpg' : 'webp';
  return `${import.meta.env.BASE_URL}images/race-worlds/${eventId}.${ext}`;
}

const DRAGON_SPRITES = [
  'dragon_emerald.png',
  'dragon_crimson.png',
  'dragon_sapphire.png',
  'dragon_gold.png',
  'dragon_amethyst.png',
  'dragon_jade.png',
];

const UNICORN_SPRITES = [
  'unicorn_pearl.png',
  'unicorn_sapphire.png',
  'unicorn_gold.png',
  'unicorn_lavender.png',
  'unicorn_rose.png',
  'unicorn_mint.png',
];

function resolveSpriteFile(archetypeId: string, idx: number): string | null {
  if (archetypeId === 'dragon' || archetypeId.includes('dragon')) {
    return DRAGON_SPRITES[idx % DRAGON_SPRITES.length];
  }
  if (archetypeId === 'unicorn' || archetypeId.includes('unicorn')) {
    return UNICORN_SPRITES[idx % UNICORN_SPRITES.length];
  }
  if (archetypeId === 'camel') return 'camel.png';
  if (archetypeId === 'duck') return 'duck.png';
  if (archetypeId === 'frog') return 'frog.png';
  if (archetypeId === 'turtle') return 'turtle.png';
  if (archetypeId === 'rabbit' || archetypeId === 'kangaroo') return 'hare.png';
  if (archetypeId.startsWith('dog_') || archetypeId === 'greyhound' || archetypeId === 'wolf') return 'greyhound.png';
  return null;
}

type ThemeFxKind = 'ember' | 'sparkle' | 'splash' | 'dust' | 'petal' | 'speed' | 'steam';

function resolveThemeFx(ev: RaceEventDef): { kind: ThemeFxKind; palette: string[]; tintDay: string; tintNight: string } {
  const id = ev.id;
  if (id === 'dragonpeak' || id === 'candle_speedway') {
    return {
      kind: 'ember',
      palette: ['#ff9e2c', '#ff5722', '#ffd166', '#ffe8a3'],
      tintDay: 'rgba(255, 130, 50, 0.08)',
      tintNight: 'rgba(18, 10, 28, 0.42)',
    };
  }
  if (id === 'unicorn_kingdom' || id === 'wizard_spire' || id === 'skyway' || id === 'balloon_fest') {
    return {
      kind: 'sparkle',
      palette: ['#ffd6ff', '#a5f3fc', '#fde68a', '#f9a8d4', '#ffffff'],
      tintDay: 'rgba(255, 210, 245, 0.06)',
      tintNight: 'rgba(22, 16, 48, 0.44)',
    };
  }
  if (ev.isWaterTrack || id === 'lilymarsh' || id === 'pirate_cove' || id === 'ice_cream_coast') {
    return {
      kind: 'splash',
      palette: ['#e0f2fe', '#7dd3fc', '#bae6fd', '#ffffff'],
      tintDay: 'rgba(120, 220, 255, 0.05)',
      tintNight: 'rgba(8, 22, 42, 0.44)',
    };
  }
  if (id === 'safari' || id === 'dirtarena' || id === 'pasture' || id === 'cow_pasture') {
    return {
      kind: 'dust',
      palette: ['#f5d7a3', '#e7b875', '#fff2d6', '#d69e5a'],
      tintDay: 'rgba(255, 200, 110, 0.07)',
      tintNight: 'rgba(20, 18, 36, 0.45)',
    };
  }
  if (id === 'panda_grove' || id === 'fox_woods' || id === 'cat_garden' || id === 'banana_run' || id === 'jungle') {
    return {
      kind: 'petal',
      palette: ['#bbf7d0', '#fef08a', '#fbcfe8', '#ffffff'],
      tintDay: 'rgba(140, 240, 180, 0.05)',
      tintNight: 'rgba(10, 24, 28, 0.44)',
    };
  }
  if (id === 'speedway' || id === 'supercar_gp' || id === 'uber_city' || id === 'suburbia' || id === 'detective_alley') {
    return {
      kind: 'speed',
      palette: ['#38bdf8', '#facc15', '#fb7185', '#e2e8f0'],
      tintDay: 'rgba(80, 190, 255, 0.05)',
      tintNight: 'rgba(6, 12, 28, 0.44)',
    };
  }
  return {
    kind: 'steam',
    palette: ['#ffffff', '#fef3c7', '#e0f2fe', '#fde68a'],
    tintDay: 'rgba(255, 235, 200, 0.04)',
    tintNight: 'rgba(14, 16, 30, 0.42)',
  };
}

interface RunnerState {
  slot: RacerSlot;
  laneFrac: number; // 0 (top/far) .. 1 (bottom/near)
  spriteFile: string | null;
  progress: number; // 0 .. 1 (1 = finish line)
  prevProgress: number;
  finalFraction: number;
  waveFreq1: number;
  waveFreq2: number;
  wavePhase1: number;
  wavePhase2: number;
  waveAmp: number;
  earlyBias: number;
  surgePeak: number;
  surgeCenter: number;
  bobPhase: number;
  bobSpeed: number;
  cropSeedX: number; // deterministic crop offset for world-art crests
  cropSeedY: number;
}

interface Particle {
  x: number; // normalized 0..1 of viewport width
  y: number; // normalized 0..1 of viewport height
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  alpha: number;
  rot: number;
  vrot: number;
}

interface Confetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  color: string;
  rot: number;
  vrot: number;
}

export class Cinema2DRaceEngine {
  private container: HTMLElement;
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: RaceEngineCallbacks;
  private event: RaceEventDef;
  private slots: RacerSlot[];
  private lightingMode: LightingMode;
  private qualityTier: QualityTier;
  private resolvedTier: ResolvedQualityTier = 'high';
  private cameraMode: CameraMode = 'broadcast';
  private phase: RacePhase = 'title';
  private durationSec = 15;
  private totalLaps = 1;
  private currentLap = 1;

  private rafId = 0;
  private disposed = false;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private resizeObs: ResizeObserver | null = null;

  private imageCache = new Map<string, HTMLImageElement>();
  private worldImg: HTMLImageElement | null = null;
  private worldReady = false;

  private runners: RunnerState[] = [];
  private particles: Particle[] = [];
  private confetti: Confetti[] = [];

  private elapsed = 0;
  private lastFrameMs = 0;
  private countdownElapsed = 0;
  private lastCountdownStep = 4;
  private raceElapsed = 0;
  private lastFinalTick = -1;
  private finishElapsed = 0;
  private flashAlpha = 0;
  private shakeMag = 0;
  private cameraPan = 0; // 0..1 smoothed scroll across panoramic scene
  private cameraZoom = 1;
  private lastTimerEmit = 0;
  private winnerIndex = 0;
  private totalEntrants = 0;
  private bootStartMs = performance.now();
  private bootMs = 0;
  private lastTransitionMs = 0;
  private lastRaceStartMs = 0;
  private frameSamples: number[] = [];
  private longFrames33 = 0;
  private longFrames50 = 0;

  constructor(
    container: HTMLElement,
    event: RaceEventDef,
    slots: RacerSlot[],
    callbacks: RaceEngineCallbacks,
    lightingMode: LightingMode = 'auto',
    qualityTier: QualityTier = 'auto'
  ) {
    this.container = container;
    this.event = event;
    this.slots = slots.slice();
    this.callbacks = callbacks;
    this.lightingMode = lightingMode;
    this.qualityTier = qualityTier;
    this.resolvedTier = qualityTier === 'performance' ? 'performance' : qualityTier === 'balanced' ? 'balanced' : 'high';

    this.canvas = document.createElement('canvas');
    this.canvas.className = 'block h-full w-full select-none';
    this.canvas.style.touchAction = 'none';
    this.container.innerHTML = '';
    this.container.appendChild(this.canvas);

    const ctx = this.canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('2D Canvas context unavailable');
    }
    this.ctx = ctx;

    this.callbacks.onProgress?.(25, 'Loading ultra-HD world cinema artwork…');
    this.handleResize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.handleResize());
      this.resizeObs.observe(this.container);
    }
    window.addEventListener('resize', this.handleResize);

    this.buildRunners(this.slots);
    this.seedAmbientParticles();
    this.loadWorldArtwork(this.event);
    this.preloadNeededSprites(this.runners);

    this.callbacks.onProgress?.(78, 'Preparing cinematic starting gate…');
    this.bootMs = performance.now() - this.bootStartMs;
    this.lastFrameMs = performance.now();
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth || 1280));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight || 720));
    const maxDpr = this.resolvedTier === 'performance' ? 1.25 : this.resolvedTier === 'balanced' ? 1.75 : 2.25;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.width = w;
    this.height = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private loadImage(url: string, onLoad?: (img: HTMLImageElement) => void): HTMLImageElement {
    const existing = this.imageCache.get(url);
    if (existing) {
      if (existing.complete && existing.naturalWidth > 0) {
        onLoad?.(existing);
      } else if (onLoad) {
        existing.addEventListener('load', () => onLoad(existing), { once: true });
      }
      return existing;
    }
    const img = new Image();
    img.decoding = 'async';
    img.crossOrigin = 'anonymous';
    if (onLoad) {
      img.addEventListener('load', () => onLoad(img), { once: true });
    }
    img.src = url;
    this.imageCache.set(url, img);
    return img;
  }

  private loadWorldArtwork(ev: RaceEventDef): void {
    this.worldReady = false;
    const url = getWorldArtworkUrl(ev.id);
    const img = this.loadImage(url, (loaded) => {
      if (this.disposed || this.event.id !== ev.id) return;
      this.worldImg = loaded;
      this.worldReady = true;
    });
    if (img.complete && img.naturalWidth > 0) {
      this.worldImg = img;
      this.worldReady = true;
    } else {
      this.worldImg = img;
    }
  }

  private preloadNeededSprites(runners: RunnerState[]): void {
    const seen = new Set<string>();
    for (const r of runners) {
      if (!r.spriteFile || seen.has(r.spriteFile)) continue;
      seen.add(r.spriteFile);
      this.loadImage(`${import.meta.env.BASE_URL}images/racers-2d/${r.spriteFile}`);
    }
  }

  private buildRunners(slots: RacerSlot[]): void {
    const count = Math.max(1, slots.length);
    this.runners = slots.map((slot, idx) => {
      const laneFrac = count === 1 ? 0.5 : idx / (count - 1);
      const spriteFile = resolveSpriteFile(slot.archetypeId, idx);
      const seed = (idx * 37 + slot.displayNumber * 13) % 100;
      return {
        slot: { ...slot, isWinner: false },
        laneFrac,
        spriteFile,
        progress: 0.04 + (idx % 3) * 0.015,
        prevProgress: 0.04,
        finalFraction: 0.9,
        waveFreq1: 1.6 + secureRandomFloat() * 1.6,
        waveFreq2: 3.1 + secureRandomFloat() * 2.2,
        wavePhase1: secureRandomFloat() * Math.PI * 2,
        wavePhase2: secureRandomFloat() * Math.PI * 2,
        waveAmp: 0.04 + secureRandomFloat() * 0.045,
        earlyBias: (secureRandomFloat() - 0.5) * 0.06,
        surgePeak: 0.05 + secureRandomFloat() * 0.07,
        surgeCenter: 0.42 + secureRandomFloat() * 0.44,
        bobPhase: secureRandomFloat() * Math.PI * 2,
        bobSpeed: 5.5 + secureRandomFloat() * 3.0,
        cropSeedX: 0.14 + ((seed % 72) / 100),
        cropSeedY: 0.25 + (((seed * 3) % 50) / 100),
      };
    });
  }

  private seedAmbientParticles(): void {
    const fx = resolveThemeFx(this.event);
    const count = this.resolvedTier === 'performance' ? 22 : this.resolvedTier === 'balanced' ? 38 : 54;
    this.particles = Array.from({ length: count }, () => this.makeAmbientParticle(fx.kind, fx.palette, true));
  }

  private makeAmbientParticle(kind: ThemeFxKind, palette: string[], anywhere = false): Particle {
    const color = palette[Math.floor(Math.random() * palette.length)];
    return {
      x: anywhere ? Math.random() : Math.random() * 1.08,
      y: anywhere ? Math.random() : kind === 'ember' ? 1.05 : kind === 'petal' ? -0.05 : Math.random(),
      vx: kind === 'speed' ? -(0.35 + Math.random() * 0.45) : -(0.04 + Math.random() * 0.12),
      vy:
        kind === 'ember'
          ? -(0.07 + Math.random() * 0.14)
          : kind === 'petal'
            ? 0.04 + Math.random() * 0.09
            : (Math.random() - 0.5) * 0.05,
      size: kind === 'speed' ? 18 + Math.random() * 32 : 2.5 + Math.random() * 4.5,
      life: anywhere ? Math.random() * 4 : 0,
      maxLife: 3 + Math.random() * 4,
      color,
      alpha: 0.28 + Math.random() * 0.48,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.5,
    };
  }

  private burstConfetti(): void {
    const colors = ['#ffe08a', '#ff4d6d', '#38bdf8', '#4ade80', '#c084fc', '#fb923c', '#ffffff'];
    const count = this.resolvedTier === 'performance' ? 55 : 110;
    this.confetti = Array.from({ length: count }, () => {
      const angle = -Math.PI * (0.15 + Math.random() * 0.7);
      const speed = 260 + Math.random() * 520;
      return {
        x: this.width * (0.25 + Math.random() * 0.5),
        y: this.height * (0.28 + Math.random() * 0.18),
        vx: Math.cos(angle) * speed * (Math.random() > 0.5 ? 1 : -1) * 0.75,
        vy: Math.sin(angle) * speed * 0.85,
        w: 7 + Math.random() * 8,
        h: 4 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
      };
    });
  }

  private isNightActive(): boolean {
    if (this.lightingMode === 'night') return true;
    if (this.lightingMode === 'day') return false;
    return this.event.id === 'dragonpeak' || this.event.id === 'candle_speedway' || this.event.id === 'detective_alley' || this.event.id === 'wizard_spire';
  }

  // --- Public API matching RaceEngine ---
  public attachLabelsLayer(_el: HTMLElement): void {
    // Labels are painted directly on the razor-sharp HiDPI 2D Canvas.
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public setLightingMode(mode: LightingMode): void {
    this.lightingMode = mode;
  }

  public setDuration(sec: number): void {
    this.durationSec = Math.max(5, Math.min(7200, Math.round(sec)));
    this.totalLaps = this.durationSec <= 24 ? 1 : Math.max(2, Math.round(this.durationSec / 15));
  }

  public setQualityTier(tier: QualityTier): ResolvedQualityTier {
    this.qualityTier = tier;
    this.resolvedTier = tier === 'performance' ? 'performance' : tier === 'balanced' ? 'balanced' : 'high';
    this.handleResize();
    this.seedAmbientParticles();
    return this.resolvedTier;
  }

  public getResolvedQualityTier(): ResolvedQualityTier {
    return this.resolvedTier;
  }

  public getPerfSnapshot(): RacePerfSnapshot {
    const n = this.frameSamples.length;
    const avg = n ? this.frameSamples.reduce((a, b) => a + b, 0) / n : 16.6;
    const sorted = this.frameSamples.slice().sort((a, b) => a - b);
    const p95 = n ? sorted[Math.min(n - 1, Math.floor(n * 0.95))] : avg;
    const max = n ? sorted[n - 1] : avg;
    return {
      eventId: this.event.id,
      phase: this.phase,
      racerCount: this.runners.length,
      qualityTier: this.qualityTier,
      resolvedTier: this.resolvedTier,
      antialias: true,
      isSoftwareGl: false,
      gpuRenderer: 'Cinema 2D HiDPI Canvas',
      pixelRatio: this.dpr,
      shadowsEnabled: true,
      shadowMapSize: 0,
      maxAnisotropy: 0,
      particleStride: 1,
      adaptiveNote: '60fps 2D Cinema Engine',
      avgFps: avg > 0 ? Math.min(120, Math.round(1000 / avg)) : 60,
      avgFrameMs: Number(avg.toFixed(1)),
      p95FrameMs: Number(p95.toFixed(1)),
      maxFrameMs: Number(max.toFixed(1)),
      longFrames33: this.longFrames33,
      longFrames50: this.longFrames50,
      samples: n,
      bootMs: Math.round(this.bootMs),
      lastTransitionMs: Math.round(this.lastTransitionMs),
      lastRaceStartMs: Math.round(this.lastRaceStartMs),
      drawCalls: this.runners.length + 4,
      triangles: 0,
      geometries: 0,
      textures: this.imageCache.size,
      webglErrors: 0,
    };
  }

  public setPhase(phase: RacePhase): void {
    this.phase = phase;
    if (phase === 'title' || phase === 'ready') {
      this.confetti = [];
    }
  }

  public rebuildScene(ev: RaceEventDef, slots: RacerSlot[]): void {
    const t0 = performance.now();
    this.event = ev;
    this.slots = slots.slice();
    this.buildRunners(this.slots);
    this.seedAmbientParticles();
    this.loadWorldArtwork(ev);
    this.preloadNeededSprites(this.runners);
    this.confetti = [];
    this.flashAlpha = 0;
    this.cameraPan = 0;
    this.lastTransitionMs = performance.now() - t0;
  }

  public rebuildRacers(slots: RacerSlot[]): void {
    this.slots = slots.slice();
    this.buildRunners(this.slots);
    this.preloadNeededSprites(this.runners);
  }

  public resetToLine(slots?: RacerSlot[]): void {
    if (slots) {
      this.slots = slots.slice();
      this.buildRunners(this.slots);
      this.preloadNeededSprites(this.runners);
    } else {
      for (const r of this.runners) {
        r.progress = 0.04;
        r.prevProgress = 0.04;
        r.slot.isWinner = false;
      }
    }
    this.countdownElapsed = 0;
    this.lastCountdownStep = 4;
    this.raceElapsed = 0;
    this.lastFinalTick = -1;
    this.finishElapsed = 0;
    this.currentLap = 1;
    this.confetti = [];
    this.flashAlpha = 0;
    this.shakeMag = 0;
    this.cameraPan = 0;
    this.phase = 'ready';
  }

  public startRace(slots: RacerSlot[], totalEntrants: number, durationSec: number, _instant = false): void {
    const t0 = performance.now();
    this.setDuration(durationSec);
    this.totalEntrants = Math.max(slots.length, totalEntrants);
    this.slots = slots.slice();
    this.buildRunners(this.slots);
    this.preloadNeededSprites(this.runners);

    // Cryptographically fair random winner selection
    this.winnerIndex = secureRandomInt(this.runners.length);
    this.runners.forEach((r, idx) => {
      r.slot.isWinner = idx === this.winnerIndex;
      r.finalFraction =
        idx === this.winnerIndex
          ? 1.0
          : 0.78 + secureRandomFloat() * 0.2;
      r.progress = 0.04;
      r.prevProgress = 0.04;
    });

    this.phase = 'countdown';
    this.countdownElapsed = 0;
    this.lastCountdownStep = 4;
    this.raceElapsed = 0;
    this.lastFinalTick = -1;
    this.finishElapsed = 0;
    this.currentLap = 1;
    this.confetti = [];
    this.flashAlpha = 0;
    this.shakeMag = 0;
    this.cameraPan = 0;
    this.lastRaceStartMs = performance.now() - t0;
  }

  public pause(): void {
    if (this.phase === 'racing') {
      this.phase = 'paused';
    }
  }

  public resume(): void {
    if (this.phase === 'paused') {
      this.phase = 'racing';
      this.lastFrameMs = performance.now();
    }
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.resizeObs?.disconnect();
    this.resizeObs = null;
  }

  // --- Main loop ---
  private loop = (now: number): void => {
    if (this.disposed) return;
    const rawDt = (now - this.lastFrameMs) / 1000;
    this.lastFrameMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (rawDt > 0 && rawDt < 0.5) {
      const ms = rawDt * 1000;
      this.frameSamples.push(ms);
      if (this.frameSamples.length > 120) this.frameSamples.shift();
      if (ms > 33) this.longFrames33++;
      if (ms > 50) this.longFrames50++;
    }

    this.update(dt, now);
    this.render();
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private update(dt: number, now: number): void {
    if (this.phase !== 'paused') {
      this.elapsed += dt;
    }

    if (this.flashAlpha > 0) this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.9);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - dt * 28);

    // Update ambient FX
    const fx = resolveThemeFx(this.event);
    const speedBoost = this.phase === 'racing' ? 2.1 : this.phase === 'finished' ? 1.3 : 1.0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt * speedBoost;
      p.y += p.vy * dt * speedBoost;
      p.rot += p.vrot * dt;
      if (p.life > p.maxLife || p.x < -0.12 || p.y < -0.12 || p.y > 1.12) {
        this.particles[i] = this.makeAmbientParticle(fx.kind, fx.palette, false);
      }
    }

    // Update confetti
    for (let i = this.confetti.length - 1; i >= 0; i--) {
      const c = this.confetti[i];
      c.vy += 420 * dt;
      c.vx *= 0.992;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      if (c.y > this.height + 40) {
        this.confetti.splice(i, 1);
      }
    }

    // Phase logic
    if (this.phase === 'title') {
      // Lively cinematic showcase drift across the world
      for (const r of this.runners) {
        const wave = Math.sin(this.elapsed * 0.42 + r.bobPhase * 0.7) * 0.12;
        const base = 0.24 + ((r.laneFrac * 0.5 + Math.sin(r.bobPhase) * 0.2) * 0.42);
        r.prevProgress = r.progress;
        r.progress = Math.max(0.08, Math.min(0.86, base + wave));
      }
      const targetPan = 0.5 + Math.sin(this.elapsed * 0.16) * 0.42;
      this.cameraPan += (targetPan - this.cameraPan) * Math.min(1, dt * 1.4);
      this.cameraZoom += (1.06 - this.cameraZoom) * Math.min(1, dt * 1.2);
      return;
    }

    if (this.phase === 'ready') {
      for (const r of this.runners) {
        r.prevProgress = r.progress;
        r.progress += (0.06 - r.progress) * Math.min(1, dt * 6);
      }
      this.cameraPan += (0 - this.cameraPan) * Math.min(1, dt * 3);
      this.cameraZoom += (1.02 - this.cameraZoom) * Math.min(1, dt * 2.5);
      return;
    }

    if (this.phase === 'countdown') {
      this.countdownElapsed += dt;
      const step = this.countdownElapsed < 0.85 ? 3 : this.countdownElapsed < 1.7 ? 2 : this.countdownElapsed < 2.55 ? 1 : 0;
      if (step < this.lastCountdownStep) {
        this.lastCountdownStep = step;
        if (step === 0) {
          this.phase = 'racing';
          this.raceElapsed = 0;
          this.shakeMag = 9;
          this.flashAlpha = 0.45;
        }
        this.callbacks.onCountdownTick(step);
      }
      return;
    }

    if (this.phase === 'racing') {
      this.raceElapsed += dt;
      const overallT = Math.min(1, this.raceElapsed / this.durationSec);
      const remaining = Math.max(0, this.durationSec - this.raceElapsed);

      if (remaining > 0 && remaining <= 5.05) {
        const sec = Math.ceil(remaining);
        if (sec !== this.lastFinalTick && sec >= 1) {
          this.lastFinalTick = sec;
          this.callbacks.onFinalSecondTick(sec);
        }
      }

      const nextLap = Math.min(this.totalLaps, Math.floor(overallT * this.totalLaps) + 1);
      if (nextLap !== this.currentLap) {
        this.currentLap = nextLap;
        this.callbacks.onLapChange?.(this.currentLap, this.totalLaps);
      }

      let leaderIdx = 0;
      let maxProg = -1;
      for (let i = 0; i < this.runners.length; i++) {
        const r = this.runners[i];
        r.prevProgress = r.progress;
        // Dramatic organic racing envelope: smooth start, surging pack battles, photo-finish sprint!
        const eased = Math.pow(overallT, 0.94);
        const midEnv = Math.sin(overallT * Math.PI);
        const wave =
          (Math.sin(overallT * Math.PI * 2 * r.waveFreq1 + r.wavePhase1) * 0.6 +
            Math.sin(overallT * Math.PI * 2 * r.waveFreq2 + r.wavePhase2) * 0.4) *
          r.waveAmp *
          midEnv;
        const surge = Math.exp(-Math.pow((overallT - r.surgeCenter) / 0.16, 2)) * r.surgePeak * midEnv;
        const bias = r.earlyBias * Math.sin(overallT * Math.PI);
        const winnerLift = r.slot.isWinner ? Math.pow(overallT, 2.2) * 0.08 : 0;
        const target = Math.max(0.03, Math.min(1.0, 0.04 + (r.finalFraction - 0.04) * eased + wave + surge + bias + winnerLift));
        r.progress = overallT >= 0.999 ? r.finalFraction : target;
        if (r.progress > maxProg) {
          maxProg = r.progress;
          leaderIdx = i;
        }
      }

      // Dynamic camera scroll tracking the race leader
      const targetPan = Math.min(1, Math.max(0, overallT * 0.96));
      const desiredZoom = this.cameraMode === 'hero' ? 1.16 : this.cameraMode === 'side' ? 1.1 : this.cameraMode === 'drone' ? 1.0 : 1.08;
      const sprintZoom = overallT > 0.78 ? (overallT - 0.78) * 0.25 : 0;
      this.cameraPan += (targetPan - this.cameraPan) * Math.min(1, dt * 4.5);
      this.cameraZoom += (desiredZoom + sprintZoom - this.cameraZoom) * Math.min(1, dt * 3.2);

      if (now - this.lastTimerEmit > 70) {
        this.lastTimerEmit = now;
        const leadName = this.runners[leaderIdx]?.slot.name ?? '';
        this.callbacks.onTimerUpdate(remaining, overallT, leadName, this.currentLap, this.totalLaps);
      }

      if (overallT >= 1) {
        this.phase = 'finished';
        this.finishElapsed = 0;
        this.flashAlpha = 0.82;
        this.shakeMag = 12;
        this.burstConfetti();

        const winner = this.runners[this.winnerIndex]?.slot ?? this.runners[leaderIdx]?.slot;
        if (winner) {
          winner.isWinner = true;
          const ranked = this.runners
            .slice()
            .sort((a, b) => (a.slot.isWinner ? -1 : b.slot.isWinner ? 1 : b.finalFraction - a.finalFraction))
            .map((r) => r.slot);
          const result: RaceWinnerResult = {
            winner,
            eventId: this.event.id,
            eventName: this.event.name,
            durationSec: this.durationSec,
            totalRacers: this.runners.length,
            poolSize: this.totalEntrants || this.runners.length,
            drawCode: generateDrawCode(),
            dramaStyle: 'photo-finish',
            timestamp: Date.now(),
            finishOrder: ranked,
          };
          this.callbacks.onRaceFinished(result);
        }
      }
      return;
    }

    if (this.phase === 'finished') {
      this.finishElapsed += dt;
      this.cameraPan += (1 - this.cameraPan) * Math.min(1, dt * 2.5);
      this.cameraZoom += (1.14 - this.cameraZoom) * Math.min(1, dt * 2);
      if (this.finishElapsed < 4 && Math.random() < dt * 2.4 && this.confetti.length < 140) {
        this.burstConfetti();
      }
    }
  }

  // --- Rendering ---
  private render(): void {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const isPortrait = h > w * 1.05;
    const isNight = this.isNightActive();
    const fx = resolveThemeFx(this.event);

    ctx.save();
    if (this.shakeMag > 0.2) {
      ctx.translate((Math.random() - 0.5) * this.shakeMag, (Math.random() - 0.5) * this.shakeMag);
    }

    // 1. Base rich cinema background fill
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, w, h);

    // 2. Full-bleed Ultra-HD Photorealistic World Backdrop with parallax pan & cinematic zoom
    if (this.worldImg && this.worldReady && this.worldImg.naturalWidth > 0) {
      const iw = this.worldImg.naturalWidth;
      const ih = this.worldImg.naturalHeight;
      const scale = Math.max(w / iw, h / ih) * this.cameraZoom;
      const drawW = iw * scale;
      const drawH = ih * scale;
      const maxPanX = Math.max(0, drawW - w);
      const drawX = -maxPanX * this.cameraPan;
      const drawY = (h - drawH) * 0.44;
      ctx.drawImage(this.worldImg, drawX, drawY, drawW, drawH);
    }

    // 3. Atmospheric Day / Night cinematic grade (NO white fog washout!)
    ctx.fillStyle = isNight ? fx.tintNight : fx.tintDay;
    ctx.fillRect(0, 0, w, h);

    // Subtle sunlit top-left volumetric diagonal beam (Day mode) or arena spotlights (Night mode)
    const beamGrad = ctx.createRadialGradient(
      isNight ? w * 0.5 : w * 0.22,
      isNight ? h * 0.08 : h * 0.04,
      10,
      isNight ? w * 0.5 : w * 0.35,
      h * 0.42,
      Math.max(w, h) * 0.72
    );
    if (isNight) {
      beamGrad.addColorStop(0, 'rgba(255, 226, 150, 0.22)');
      beamGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.05)');
      beamGrad.addColorStop(1, 'rgba(2, 6, 16, 0.48)');
    } else {
      beamGrad.addColorStop(0, 'rgba(255, 244, 200, 0.16)');
      beamGrad.addColorStop(0.55, 'rgba(255, 210, 140, 0.02)');
      beamGrad.addColorStop(1, 'rgba(4, 8, 18, 0.34)');
    }
    ctx.fillStyle = beamGrad;
    ctx.fillRect(0, 0, w, h);

    // 4. Perspective Track Band & Glowing Start/Finish Ribbon
    const bandTop = isPortrait
      ? this.phase === 'title' ? h * 0.2 : h * 0.22
      : this.phase === 'title' ? h * 0.18 : h * 0.2;
    const bandBottom = isPortrait
      ? this.phase === 'title' ? h * 0.54 : h * 0.72
      : this.phase === 'title' ? h * 0.64 : h * 0.8;

    if (this.phase !== 'title') {
      // Soft dark atmospheric ground strip so photorealistic racers & finish banner read crisply
      const stripGrad = ctx.createLinearGradient(0, bandTop - 24, 0, bandBottom + 36);
      stripGrad.addColorStop(0, 'rgba(4, 8, 16, 0.0)');
      stripGrad.addColorStop(0.18, 'rgba(4, 8, 16, 0.22)');
      stripGrad.addColorStop(0.82, 'rgba(4, 8, 16, 0.26)');
      stripGrad.addColorStop(1, 'rgba(4, 8, 16, 0.0)');
      ctx.fillStyle = stripGrad;
      ctx.fillRect(0, bandTop - 24, w, bandBottom - bandTop + 60);

      // Sleek subtle glowing race lane guide hairlines
      const visibleLanes = Math.min(8, Math.max(2, this.runners.length));
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 232, 163, 0.14)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= visibleLanes; i++) {
        const y = bandTop + ((bandBottom - bandTop) * i) / visibleLanes;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();

      // Glowing Checkered Finish Line on the right edge of the track
      const finishX = w * 0.88;
      this.drawFinishLine(ctx, finishX, bandTop - 10, bandBottom + 10);
    }

    // 5. Render Photorealistic 2D Racers sorted back-to-front by lane Y
    const trackStartX = w * (isPortrait ? 0.12 : 0.09);
    const trackEndX = w * (isPortrait ? 0.85 : 0.88);
    const ordered = this.runners.slice().sort((a, b) => a.laneFrac - b.laneFrac);

    let leaderRunner = ordered[0];
    for (const r of ordered) {
      if (r.progress > (leaderRunner?.progress ?? -1)) leaderRunner = r;
    }

    const densityScale =
      this.runners.length <= 6 ? 1.0
      : this.runners.length <= 12 ? 0.84
      : this.runners.length <= 24 ? 0.66
      : 0.5;

    const labelCandidates: Array<{ idx: number; sx: number; sy: number; priority: number; r: RunnerState }> = [];

    for (let i = 0; i < ordered.length; i++) {
      const r = ordered[i];
      const depth = r.laneFrac; // 0 = far, 1 = near
      const y = bandTop + (bandBottom - bandTop) * depth;
      const x = trackStartX + (trackEndX - trackStartX) * r.progress;
      const isLeader = r === leaderRunner && (this.phase === 'racing' || this.phase === 'finished');
      const perspScale = (0.78 + depth * 0.34) * densityScale * (isPortrait ? 0.92 : 1.05);
      const spriteSize = Math.min(isPortrait ? 132 : 168, Math.max(46, Math.round(126 * perspScale)));

      const bobAmp = this.phase === 'racing' ? 6.5 : this.phase === 'title' ? 5.0 : 2.5;
      const bobY = Math.sin(this.elapsed * r.bobSpeed + r.bobPhase) * bobAmp * (this.phase === 'paused' ? 0 : 1);
      const tilt = this.phase === 'racing' ? Math.sin(this.elapsed * r.bobSpeed + r.bobPhase) * 0.055 + 0.02 : 0;

      // Ground contact shadow
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.ellipse(x, y + spriteSize * 0.32, spriteSize * 0.44, spriteSize * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Speed wake / magic trail behind racer
      if (this.phase === 'racing' || this.phase === 'title') {
        this.drawRacerTrail(ctx, x, y + bobY, spriteSize, r, isLeader, fx.kind);
      }

      // Draw photorealistic full-body sprite OR ultra-crisp world-artwork championship crest
      const spriteImg = r.spriteFile ? this.imageCache.get(`${import.meta.env.BASE_URL}images/racers-2d/${r.spriteFile}`) : undefined;
      ctx.save();
      ctx.translate(x, y + bobY);
      ctx.rotate(tilt);

      if (isLeader) {
        ctx.shadowColor = 'rgba(255, 224, 138, 0.85)';
        ctx.shadowBlur = 18;
      } else {
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 10;
      }

      if (spriteImg && spriteImg.complete && spriteImg.naturalWidth > 0) {
        const aspect = spriteImg.naturalWidth / Math.max(1, spriteImg.naturalHeight);
        const rw = spriteSize * Math.min(1.55, Math.max(1.05, aspect));
        const rh = rw / aspect;
        ctx.drawImage(spriteImg, -rw * 0.5, -rh * 0.54, rw, rh);
      } else {
        this.drawWorldArtCrest(ctx, spriteSize * 0.92, r, isLeader);
      }
      ctx.restore();

      // Collect nameplate anchor
      labelCandidates.push({
        idx: i,
        sx: x,
        sy: y + bobY - spriteSize * 0.48,
        priority: isLeader ? 1000 : Math.round(r.progress * 500 + depth * 40),
        r,
      });
    }

    // 6. Crisp collision-resolved Nameplates (never overlapping!)
    const maxLabels = isPortrait ? 8 : 14;
    const placed = resolveLabelCollisions(labelCandidates, w, h, 72, 22, maxLabels);
    for (const p of placed) {
      if (!p.visible) continue;
      const cand = labelCandidates[p.idx];
      if (!cand) continue;
      const r = cand.r;
      const isLeader = r === leaderRunner && (this.phase === 'racing' || this.phase === 'finished');
      this.drawNameplate(ctx, p.x, p.y, r.slot, isLeader);
    }

    // 7. Ambient cinematic particles (embers, water spray, sparkles, dust, petals, speed lines)
    this.drawAmbientParticles(ctx, w, h, fx.kind);

    // 8. Celebration confetti
    if (this.confetti.length > 0) {
      for (const c of this.confetti) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w * 0.5, -c.h * 0.5, c.w, c.h);
        ctx.restore();
      }
    }

    // 9. Rich cinematic vignette edge framing
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.46, Math.min(w, h) * 0.3, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(3,6,14,0.52)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 10. Photo-finish camera flash
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(255, 248, 224, ${this.flashAlpha})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  private drawFinishLine(ctx: CanvasRenderingContext2D, x: number, topY: number, botY: number): void {
    const lineH = botY - topY;
    const sq = 10;
    const rows = Math.max(4, Math.floor(lineH / sq));
    ctx.save();
    // Glowing golden rim behind checkered tape
    const glow = ctx.createLinearGradient(x - 18, 0, x + 18, 0);
    glow.addColorStop(0, 'rgba(255, 224, 138, 0)');
    glow.addColorStop(0.5, 'rgba(255, 224, 138, 0.45)');
    glow.addColorStop(1, 'rgba(255, 224, 138, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 18, topY - 12, 36, lineH + 24);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(12,16,26,0.9)';
        ctx.fillRect(x - sq + c * sq, topY + r * sq, sq, sq);
      }
    }
    // Top gold finial cap
    ctx.fillStyle = '#ffe08a';
    ctx.fillRect(x - 14, topY - 6, 28, 6);
    ctx.font = '900 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe08a';
    ctx.fillText('FINISH', x, topY - 11);
    ctx.restore();
  }

  private drawRacerTrail(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    r: RunnerState,
    isLeader: boolean,
    fxKind: ThemeFxKind
  ): void {
    const len = size * (isLeader ? 1.45 : 0.95);
    const g = ctx.createLinearGradient(x - len, y, x, y);
    const trailCol =
      fxKind === 'ember' ? '255, 130, 40'
      : fxKind === 'sparkle' ? '240, 180, 255'
      : fxKind === 'splash' ? '125, 211, 252'
      : fxKind === 'dust' ? '245, 205, 130'
      : isLeader ? '255, 224, 138'
      : '200, 230, 255';
    g.addColorStop(0, `rgba(${trailCol}, 0)`);
    g.addColorStop(1, `rgba(${trailCol}, ${isLeader ? 0.45 : 0.24})`);
    ctx.save();
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - len, y + size * 0.04);
    ctx.lineTo(x, y - size * 0.16);
    ctx.lineTo(x, y + size * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  private drawWorldArtCrest(ctx: CanvasRenderingContext2D, size: number, r: RunnerState, isLeader: boolean): void {
    const rad = size * 0.42;
    ctx.save();
    // Outer metallic halo ring
    ctx.beginPath();
    ctx.arc(0, 0, rad + 4, 0, Math.PI * 2);
    ctx.fillStyle = isLeader ? '#ffe08a' : r.slot.colorHex;
    ctx.fill();

    // Inner clipped photorealistic crop from the active world painting
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, Math.PI * 2);
    ctx.clip();
    if (this.worldImg && this.worldReady && this.worldImg.naturalWidth > 0) {
      const iw = this.worldImg.naturalWidth;
      const ih = this.worldImg.naturalHeight;
      const crop = Math.min(iw, ih) * 0.36;
      const sx = Math.max(0, Math.min(iw - crop, iw * r.cropSeedX - crop * 0.5));
      const sy = Math.max(0, Math.min(ih - crop, ih * r.cropSeedY - crop * 0.5));
      ctx.drawImage(this.worldImg, sx, sy, crop, crop, -rad, -rad, rad * 2, rad * 2);
    } else {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    }
    // Glossy glass lens sweep
    const sheen = ctx.createLinearGradient(-rad, -rad, rad * 0.6, rad * 0.6);
    sheen.addColorStop(0, 'rgba(255,255,255,0.34)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.0)');
    sheen.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
    ctx.restore();

    // Crisp bib medallion on lower right edge
    ctx.save();
    const br = Math.max(10, rad * 0.34);
    ctx.beginPath();
    ctx.arc(rad * 0.66, rad * 0.58, br, 0, Math.PI * 2);
    ctx.fillStyle = '#090d16';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = isLeader ? '#ffe08a' : '#ffffff';
    ctx.stroke();
    ctx.font = `900 ${Math.round(br * 1.05)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isLeader ? '#ffe08a' : '#ffffff';
    ctx.fillText(String(r.slot.displayNumber), rad * 0.66, rad * 0.6);
    ctx.restore();
  }

  private drawNameplate(ctx: CanvasRenderingContext2D, x: number, y: number, slot: RacerSlot, isLeader: boolean): void {
    const label = slot.name.length > 14 ? `${slot.name.slice(0, 13)}…` : slot.name;
    const numStr = `#${slot.displayNumber}`;
    ctx.save();
    ctx.font = '800 11px Inter, system-ui, sans-serif';
    const nameW = ctx.measureText(label).width;
    ctx.font = '900 10px Inter, system-ui, sans-serif';
    const numW = ctx.measureText(numStr).width;
    const padX = 8;
    const gap = 5;
    const pillW = padX * 2 + numW + gap + nameW + (isLeader ? 14 : 0);
    const pillH = 20;
    const px = Math.max(8, Math.min(this.width - pillW - 8, x - pillW * 0.5));
    const py = Math.max(66, Math.min(this.height - pillH - 12, y - pillH * 0.5));

    ctx.beginPath();
    ctx.roundRect(px, py, pillW, pillH, 10);
    ctx.fillStyle = isLeader ? 'rgba(28, 20, 6, 0.92)' : 'rgba(8, 12, 22, 0.84)';
    ctx.fill();
    ctx.lineWidth = isLeader ? 1.5 : 1;
    ctx.strokeStyle = isLeader ? '#ffe08a' : 'rgba(255,255,255,0.28)';
    ctx.stroke();

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    let tx = px + padX;
    if (isLeader) {
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.moveTo(tx, py + 13);
      ctx.lineTo(tx + 2, py + 7);
      ctx.lineTo(tx + 5, py + 10);
      ctx.lineTo(tx + 8, py + 7);
      ctx.lineTo(tx + 10, py + 13);
      ctx.closePath();
      ctx.fill();
      tx += 14;
    }

    ctx.font = '900 10px Inter, system-ui, sans-serif';
    ctx.fillStyle = isLeader ? '#ffe08a' : slot.colorHex;
    ctx.fillText(numStr, tx, py + pillH * 0.53);
    tx += numW + gap;

    ctx.font = '800 11px Inter, system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, tx, py + pillH * 0.53);
    ctx.restore();
  }

  private drawAmbientParticles(ctx: CanvasRenderingContext2D, w: number, h: number, kind: ThemeFxKind): void {
    ctx.save();
    for (const p of this.particles) {
      const fade = Math.sin((p.life / p.maxLife) * Math.PI);
      const a = Math.max(0, Math.min(1, p.alpha * fade));
      const px = p.x * w;
      const py = p.y * h;
      ctx.globalAlpha = a;
      if (kind === 'speed') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + p.size, py);
        ctx.stroke();
      } else if (kind === 'petal') {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 1.15, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}
