import * as THREE from 'three';
import type {
  CameraMode,
  LightingMode,
  QualityTier,
  RaceDramaStyle,
  RaceEventDef,
  RacePhase,
  RacerSlot,
  RaceWinnerResult,
} from '../types/race';
import { generateDrawCode, secureRandomFloat, secureRandomInt } from '../lib/random';
import { buildRaceWorld, computeTrackHalfWidth, getTrackProfile, TRACK_FINISH_X, TRACK_LENGTH, TRACK_START_X, type TrackSample, type WorldHandles } from './environments';
import { animateRacerRig, createRacerRig, type RacerRig } from './racers';
import { createContactShadowTexture, createParticleSpriteTexture } from './textures';
import { assetManager, disposeObjectSafely, getWorldAssetProfile } from './assetManager';

interface RacerSimState {
  slot: RacerSlot;
  rig: RacerRig;
  laneZ: number;
  startX: number;
  currentX: number;
  prevX: number;
  finalFraction: number; // 1.0 for winner, 0.82..0.992 for others
  waveFreq1: number;
  waveFreq2: number;
  wavePhase1: number;
  wavePhase2: number;
  waveAmp: number;
  earlyBias: number;
  surgePeak: number;
  surgeCenter: number;
}

interface ConfettiPiece {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
}

export interface RaceEngineCallbacks {
  onCountdownTick: (step: number) => void; // 3, 2, 1, 0(GO)
  onTimerUpdate: (remainingSec: number, progress: number, leaderName: string, currentLap?: number, totalLaps?: number) => void;
  onFinalSecondTick: (sec: number) => void;
  onRaceFinished: (result: RaceWinnerResult) => void;
  onLapChange?: (currentLap: number, totalLaps: number) => void;
  onProgress?: (pct: number, label: string) => void;
  onContextStateChange?: (lost: boolean) => void;
}

export type ResolvedQualityTier = 'performance' | 'balanced' | 'high';

export function resolveQualityTier(
  tier: QualityTier,
  isSoftwareGl: boolean,
  _gpuRenderer = '',
  isSmallScreen = false,
  deviceMemoryGb?: number,
  cpuCores?: number
): ResolvedQualityTier {
  if (tier === 'performance' || tier === 'balanced' || tier === 'high') {
    return tier;
  }
  if (isSoftwareGl) return 'performance';
  // Start real hardware GPUs (including Samsung Galaxy A12 / PowerVR GE8320) at a crisp balanced baseline.
  // Only drop immediately on very low RAM (<= 2 GB); actual frame-time benchmarking adapts dynamically afterward.
  if (typeof deviceMemoryGb === 'number' && deviceMemoryGb <= 2) return 'performance';
  if (isSmallScreen || (typeof deviceMemoryGb === 'number' && deviceMemoryGb <= 4)) return 'balanced';
  if (typeof cpuCores === 'number' && cpuCores > 0 && cpuCores <= 4) return 'balanced';
  return 'high';
}

export function shouldEnableAntialias(
  resolvedTier: ResolvedQualityTier,
  isSoftwareGl: boolean
): boolean {
  if (isSoftwareGl) return false;
  return resolvedTier !== 'performance';
}

/**
 * Pure zero-GL-context heuristic for selecting initial native WebGL MSAA.
 * Avoids creating throwaway WebGL contexts or calling WEBGL_lose_context,
 * which can poison or invalidate the real renderer context on real GPUs.
 */
export function guessInitialAntialias(
  tier: QualityTier,
  isSmallScreen: boolean,
  deviceMemoryGb?: number,
  cpuCores?: number,
  _userAgent = ''
): boolean {
  if (tier === 'performance') return false;
  if (tier === 'high') return true;
  if (typeof deviceMemoryGb === 'number' && deviceMemoryGb <= 2) return false;
  if (tier === 'balanced') return !(isSmallScreen && typeof deviceMemoryGb === 'number' && deviceMemoryGb <= 3);
  if (isSmallScreen && typeof cpuCores === 'number' && cpuCores > 0 && cpuCores <= 2) return false;
  return true;
}

export interface AdaptiveStepDecision {
  nextDpr: number;
  nextParticleStride: 1 | 2 | 3;
  nextShadowSize: 1024 | 1536 | 2048;
  nextShadowsEnabled: boolean;
  nextTier: ResolvedQualityTier;
  note: string;
}

/**
 * Pure stepwise adaptive-quality controller:
 * reduces least visually destructive expensive effects first (DPR -> particle stride -> shadow size -> shadows off),
 * and smoothly recovers when headroom returns. Never sacrifices character geometry or texture crispness unnecessarily.
 */
export function computeAdaptiveStep(
  avgFrameMs: number,
  curDpr: number,
  maxDpr: number,
  curParticleStride: 1 | 2 | 3,
  curShadowSize: 1024 | 1536 | 2048,
  curShadowsEnabled: boolean,
  curTier: ResolvedQualityTier
): AdaptiveStepDecision {
  const unchanged: AdaptiveStepDecision = {
    nextDpr: curDpr,
    nextParticleStride: curParticleStride,
    nextShadowSize: curShadowSize,
    nextShadowsEnabled: curShadowsEnabled,
    nextTier: curTier,
    note: 'steady',
  };

  if (avgFrameMs > 38) {
    // Step 1: Trim dynamic pixel ratio slightly before touching lighting/shadows
    if (curDpr > 0.9) {
      const nextDpr = Math.max(0.85, Math.round((curDpr - 0.15) * 100) / 100);
      return { ...unchanged, nextDpr, note: `dpr→${nextDpr}` };
    }
    // Step 2: Update ambient particle buffer less frequently (speed-compensated)
    if (curParticleStride < 3) {
      const nextParticleStride = (curParticleStride + 1) as 1 | 2 | 3;
      return { ...unchanged, nextParticleStride, note: `particles→${nextParticleStride}x` };
    }
    // Step 3: Reduce shadow map resolution while keeping shadows enabled
    if (curShadowsEnabled && curShadowSize > 1024) {
      const nextShadowSize: 1024 | 1536 = curShadowSize === 2048 ? 1536 : 1024;
      return { ...unchanged, nextShadowSize, note: `shadow→${nextShadowSize}` };
    }
    // Step 4: Only disable shadows under sustained severe frame pacing (< ~18 FPS)
    if (curShadowsEnabled && avgFrameMs > 55) {
      return { ...unchanged, nextShadowsEnabled: false, nextTier: 'performance', note: 'shadows→off' };
    }
    return unchanged;
  }

  // Smooth recovery when frame pacing is comfortably fast (> 48 FPS)
  if (avgFrameMs < 21) {
    if (!curShadowsEnabled) {
      return { ...unchanged, nextShadowsEnabled: true, nextShadowSize: 1024, nextTier: 'balanced', note: 'shadows→1024' };
    }
    if (curShadowSize < 1536 && curTier !== 'performance') {
      return { ...unchanged, nextShadowSize: 1536, note: 'shadow→1536' };
    }
    if (curParticleStride > 1) {
      const nextParticleStride = (curParticleStride - 1) as 1 | 2 | 3;
      return { ...unchanged, nextParticleStride, note: `particles→${nextParticleStride}x` };
    }
    if (curDpr < maxDpr - 0.04) {
      const nextDpr = Math.min(maxDpr, Math.round((curDpr + 0.15) * 100) / 100);
      return { ...unchanged, nextDpr, note: `dpr→${nextDpr}` };
    }
  }

  return unchanged;
}

/** Build a staggered starting grid that keeps every racer centre inside the generated track. */
export function computeRacerGridPositions(
  count: number,
  roadHalfWidth: number
): Array<{ row: number; col: number; laneZ: number }> {
  const safeCount = Math.max(1, Math.floor(count));
  const cols = Math.min(safeCount, 22);
  const halfWidth = Math.max(0.8, Math.min(computeTrackHalfWidth(safeCount) - 0.9, roadHalfWidth - 1.15));
  const step = cols === 1 ? 0 : (halfWidth * 2) / (cols - 1);
  return Array.from({ length: safeCount }, (_, i) => {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const laneZBase = cols === 1 ? 0 : -halfWidth + col * step;
    const rowZShift = row % 2 === 1 && cols > 1 ? step * 0.25 : 0;
    return { row, col, laneZ: Math.max(-halfWidth, Math.min(halfWidth, laneZBase + rowZShift)) };
  });
}

export interface LabelCandidate {
  idx: number;
  sx: number;
  sy: number;
  priority: number;
  pinned?: boolean;
}

export interface PlacedLabel {
  idx: number;
  x: number;
  y: number;
  visible: boolean;
}

/**
 * Pure screen-space 2D AABB collision avoidance for floating racer labels.
 * Sorts highest-priority racers first (leaders / winner), clamps inside HUD safe
 * margins, nudges overlaps vertically, and hides overflow labels on crowded phones.
 */
export function resolveLabelCollisions(
  candidates: LabelCandidate[],
  viewportW: number,
  viewportH: number,
  labelW: number,
  labelH: number,
  maxVisible: number,
  marginTop = 68,
  marginBottom = 96
): PlacedLabel[] {
  const ordered = candidates.slice().sort((a, b) => {
    if (a.pinned && !b.pinned) return -1;
    if (!a.pinned && b.pinned) return 1;
    return b.priority - a.priority;
  });
  const halfW = labelW * 0.5;
  const minX = halfW + 8;
  const maxX = Math.max(minX, viewportW - halfW - 8);
  const minY = marginTop + labelH;
  const maxY = Math.max(minY, viewportH - marginBottom);

  const placed: Array<{ x: number; y: number }> = [];
  const results: PlacedLabel[] = [];

  for (let i = 0; i < ordered.length; i++) {
    const c = ordered[i];
    if (placed.length >= maxVisible && !c.pinned) {
      results.push({ idx: c.idx, x: c.sx, y: c.sy, visible: false });
      continue;
    }

    const x = Math.max(minX, Math.min(maxX, c.sx));
    let y = Math.max(minY, Math.min(maxY, c.sy));
    let fits = false;

    // Try anchor, then step upward/downward cleanly in discrete rows
    const step = labelH + 4;
    const offsets = [0, -step, step, -step * 2, step * 2, -step * 3];
    for (let k = 0; k < offsets.length; k++) {
      const testY = y + offsets[k];
      if (testY < minY || testY > maxY) continue;
      let overlaps = false;
      for (let p = 0; p < placed.length; p++) {
        const other = placed[p];
        if (Math.abs(x - other.x) < labelW && Math.abs(testY - other.y) < labelH + 2) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        y = testY;
        fits = true;
        break;
      }
    }

    if (fits || c.pinned) {
      placed.push({ x, y });
      results.push({ idx: c.idx, x, y, visible: true });
    } else {
      results.push({ idx: c.idx, x, y, visible: false });
    }
  }

  return results;
}

export interface RacePerfSnapshot {
  eventId: string;
  phase: RacePhase;
  racerCount: number;
  qualityTier: QualityTier;
  resolvedTier: ResolvedQualityTier;
  antialias: boolean;
  isSoftwareGl: boolean;
  gpuRenderer: string;
  pixelRatio: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  maxAnisotropy: number;
  particleStride: 1 | 2 | 3;
  adaptiveNote: string;
  avgFps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  maxFrameMs: number;
  longFrames33: number;
  longFrames50: number;
  samples: number;
  bootMs: number;
  lastTransitionMs: number;
  lastRaceStartMs: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  webglErrors: number;
}

interface LabelCacheEntry {
  node: HTMLDivElement;
  lastOpacity: string;
  lastBorder: string;
  lastTransform: string;
  lastZIndex: string;
}

interface LabelSlotBuffer {
  idx: number;
  sx: number;
  sy: number;
  priority: number;
  pinned: boolean;
}

// Module-scope reusable math helpers (zero GC inside animation loop)
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _trackSample: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export class RaceEngine {
  private container: HTMLElement;
  private labelsLayer: HTMLElement | null = null;
  private labelCache: LabelCacheEntry[] = [];
  private labelSlotPool: LabelSlotBuffer[] = [];
  private labelPlacedPool: Array<{ x: number; y: number }> = [];
  private labelSortIndices: number[] = [];
  private labelsLayerOpacity = '';

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private shadowTex: THREE.CanvasTexture;
  private isSoftwareGl: boolean;
  private isSmallScreen = false;
  private gpuRendererName = '';
  private antialiasEnabled = false;
  private qualityTier: QualityTier = 'auto';
  private resolvedTier: ResolvedQualityTier = 'balanced';
  private maxDpr = 1.5;
  private dynamicDpr = 1.5;
  private maxAnisotropy: number;
  private currentShadowSize: 1024 | 1536 | 2048 = 1536;
  private particleStride: 1 | 2 | 3 = 1;
  private particleFrameCounter = 0;
  private particleAccumDt = 0;
  private adaptiveNote = 'baseline';
  private adaptiveEvalCounter = 0;
  private adaptiveWarmupSec = 1.6;
  private lastFocusX = TRACK_START_X;
  private lastShadowFocusX = -999;

  // Lightweight zero-GC rolling performance diagnostics (exposed via window.__LRBR_PERF__)
  private frameTimesMs = new Float32Array(120);
  private frameTimeCursor = 0;
  private frameTimeSamples = 0;
  private longFrames33 = 0;
  private longFrames50 = 0;
  private bootMs = 0;
  private lastTransitionMs = 0;
  private lastRaceStartMs = 0;
  private webglErrorCount = 0;

  private world: WorldHandles | null = null;
  private racersGroup: THREE.Group = new THREE.Group();
  private racers: RacerSimState[] = [];
  private confettiGroup: THREE.Group = new THREE.Group();
  private confetti: ConfettiPiece[] = [];
  private confettiGeos: THREE.BufferGeometry[] = [];
  private winnerHalo: THREE.Mesh | null = null;
  private winnerBeam: THREE.Mesh | null = null;
  private readonly trailCount = 160;
  private trailPositions = new Float32Array(160 * 3);
  private trailVelocities = new Float32Array(160 * 3);
  private trailAges = new Float32Array(160);
  private trailCursor = 0;
  private trailEmitAccum = 0;
  private trailGeo: THREE.BufferGeometry | null = null;
  private trailMat: THREE.PointsMaterial | null = null;
  private trailSprite: THREE.CanvasTexture | null = null;
  private trailPoints: THREE.Points | null = null;
  private activeBoostCam = 0;

  private currentEvent: RaceEventDef;
  private phase: RacePhase = 'title';
  private cameraMode: CameraMode = 'broadcast';
  private lightingMode: LightingMode = 'auto';
  private durationSec = 600;
  private totalLaps = 24;
  private lastLapNumber = 1;
  private currentLapProgress = 0;
  private elapsedRaceSec = 0;
  private countdownElapsed = 0;
  private lastCountdownShown = 4;
  private lastFinalTick = -1;
  private lastAutoLightingCheckMs = 0;
  private globalClock = 0;
  private lastFrameMs = 0;
  private frameId = 0;
  private disposed = false;

  private poolSize = 0;
  private activeResult: RaceWinnerResult | null = null;
  private winnerFloorY = 0;
  private dramaStyle: RaceDramaStyle = 'photo-finish';
  private callbacks: RaceEngineCallbacks;

  private resizeObserver: ResizeObserver;
  private lastUiEmitMs = 0;
  private lastLabelProjectionMs = 0;
  private worldLoadSeq = 0;
  private pageHidden = false;

  constructor(
    container: HTMLElement,
    initialEvent: RaceEventDef,
    initialSlots: RacerSlot[],
    callbacks: RaceEngineCallbacks,
    initialLightingMode: LightingMode = 'auto',
    initialQualityTier: QualityTier = 'auto'
  ) {
    const bootStartMs = performance.now();
    this.container = container;
    this.currentEvent = initialEvent;
    this.callbacks = callbacks;
    this.lightingMode = initialLightingMode;
    this.qualityTier = initialQualityTier;

    this.callbacks.onProgress?.(18, 'Starting 3D graphics engine…');

    // Pick initial native MSAA using pure JS hardware heuristics (never create/destroy a throwaway GL context)
    const isSmallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 768;
    this.isSmallScreen = isSmallScreen;
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
    const initialAA = guessInitialAntialias(
      this.qualityTier,
      isSmallScreen,
      nav?.deviceMemory,
      nav?.hardwareConcurrency,
      nav?.userAgent || ''
    );

    this.renderer = new THREE.WebGLRenderer({
      antialias: initialAA,
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext();
    if (gl && typeof gl.getParameter === 'function' && !gl.isContextLost()) {
      try {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        this.gpuRendererName = String(gl.getParameter(param) || '');
      } catch {
        this.gpuRendererName = '';
      }
    }
    this.isSoftwareGl =
      !gl ||
      typeof gl.getParameter !== 'function' ||
      gl.isContextLost() ||
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(this.gpuRendererName);

    this.resolvedTier = resolveQualityTier(
      this.qualityTier,
      this.isSoftwareGl,
      this.gpuRendererName,
      isSmallScreen,
      nav?.deviceMemory,
      nav?.hardwareConcurrency
    );
    const actualAA =
      gl && typeof gl.getContextAttributes === 'function'
        ? Boolean(gl.getContextAttributes()?.antialias)
        : initialAA;
    this.antialiasEnabled = actualAA && shouldEnableAntialias(this.resolvedTier, this.isSoftwareGl);

    this.maxDpr =
      this.resolvedTier === 'performance' ? 1.0 : isSmallScreen ? (this.resolvedTier === 'balanced' ? 1.15 : 1.35) : this.resolvedTier === 'balanced' ? 1.5 : 2.0;
    this.dynamicDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.currentShadowSize = isSmallScreen ? 1024 : this.resolvedTier === 'high' ? 2048 : this.resolvedTier === 'balanced' ? 1536 : 1024;
    this.particleStride = isSmallScreen || this.resolvedTier === 'performance' ? 2 : 1;

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.dynamicDpr);
    this.renderer.shadowMap.enabled = this.resolvedTier !== 'performance' && !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = true;
    this.renderer.sortObjects = true;
    // Preserve crisp textures even on balanced/mobile GPUs instead of dropping to blurry 2x filtering
    this.maxAnisotropy = Math.max(
      1,
      Math.min(
        this.resolvedTier === 'performance' ? 4 : this.resolvedTier === 'balanced' ? 6 : 8,
        this.renderer.capabilities.getMaxAnisotropy()
      )
    );

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    // Compile PMREM shaders lazily when the deferred environment upgrade runs;
    // compiling during construction delays the first visible frame on mobile.
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environmentIntensity = 0.72;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 650);
    this.camera.position.set(-14, 9.5, 16);
    this.camera.lookAt(8, 1.5, 0);

    this.shadowTex = createContactShadowTexture();

    this.scene.add(this.racersGroup);
    this.scene.add(this.confettiGroup);

    // Zero-GC pooled terrain trail particles (sand dust, water wake spray, embers, sparkles)
    this.trailGeo = new THREE.BufferGeometry();
    for (let i = 0; i < this.trailCount; i++) {
      this.trailPositions[i * 3 + 1] = -999;
      this.trailAges[i] = 99;
    }
    this.trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPositions, 3));
    this.trailSprite = createParticleSpriteTexture('soft');
    this.trailMat = new THREE.PointsMaterial({
      map: this.trailSprite,
      color: '#f7dba7',
      size: 1.05,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    this.trailPoints = new THREE.Points(this.trailGeo, this.trailMat);
    this.trailPoints.frustumCulled = false;
    this.scene.add(this.trailPoints);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('orientationchange', this.handleOrientationChange, false);
    window.visualViewport?.addEventListener('resize', this.handleViewportResize, false);
    document.addEventListener('visibilitychange', this.handleVisibilityChange, false);

    this.callbacks.onProgress?.(44, `Building ${initialEvent.name}…`);
    this.rebuildScene(initialEvent, initialSlots);
    this.callbacks.onProgress?.(78, 'Preparing racers & stadium lighting…');

    this.handleResize();
    this.updateCamera(0.016, TRACK_START_X, TRACK_START_X, this.racers[0] ?? null, this.racers[0] ?? null);
    this.renderer.render(this.scene, this.camera);
    this.updateLabelProjections();

    // Do not synchronously drain WebGL errors here: a persistent driver error can trap startup in an unbounded loop.

    this.callbacks.onProgress?.(94, 'Opening the starting gate…');
    this.bootMs = Math.round((performance.now() - bootStartMs) * 10) / 10;
    this.exposePerfHook();
    requestAnimationFrame(() => this.handleResize());
    this.lastFrameMs = performance.now() - 16;
    this.scheduleNextFrame();
    this.callbacks.onProgress?.(100, 'Ready!');
  }

  private exposePerfHook(): void {
    if (typeof window === 'undefined') return;
    const win = window as Window & { __LRBR_PERF__?: () => RacePerfSnapshot };
    win.__LRBR_PERF__ = () => this.getPerfSnapshot();
  }

  public getPerfSnapshot(): RacePerfSnapshot {
    const gl = this.renderer.getContext();
    if (gl && !gl.isContextLost()) {
      try {
        let guard = 0;
        while (gl.getError() !== gl.NO_ERROR && guard < 8) {
          this.webglErrorCount++;
          guard++;
        }
      } catch {
        // ignore
      }
    }

    const n = this.frameTimeSamples;
    let sum = 0;
    let maxMs = 0;
    const copy: number[] = [];
    for (let i = 0; i < n; i++) {
      const v = this.frameTimesMs[i];
      sum += v;
      if (v > maxMs) maxMs = v;
      copy.push(v);
    }
    copy.sort((a, b) => a - b);
    const avgMs = n > 0 ? sum / n : 0;
    const p95Ms = n > 0 ? copy[Math.min(n - 1, Math.floor(n * 0.95))] : 0;

    return {
      eventId: this.currentEvent.id,
      phase: this.phase,
      racerCount: this.racers.length,
      qualityTier: this.qualityTier,
      resolvedTier: this.resolvedTier,
      antialias: this.antialiasEnabled,
      isSoftwareGl: this.isSoftwareGl,
      gpuRenderer: this.gpuRendererName,
      pixelRatio: this.renderer.getPixelRatio(),
      shadowsEnabled: this.renderer.shadowMap.enabled,
      shadowMapSize: this.currentShadowSize,
      maxAnisotropy: this.maxAnisotropy,
      particleStride: this.particleStride,
      adaptiveNote: this.adaptiveNote,
      avgFps: avgMs > 0 ? Math.round((1000 / avgMs) * 10) / 10 : 0,
      avgFrameMs: Math.round(avgMs * 10) / 10,
      p95FrameMs: Math.round(p95Ms * 10) / 10,
      maxFrameMs: Math.round(maxMs * 10) / 10,
      longFrames33: this.longFrames33,
      longFrames50: this.longFrames50,
      samples: n,
      bootMs: this.bootMs,
      lastTransitionMs: this.lastTransitionMs,
      lastRaceStartMs: this.lastRaceStartMs,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      webglErrors: this.webglErrorCount,
    };
  }

  public attachLabelsLayer(el: HTMLElement | null): void {
    this.labelsLayer = el;
    this.rebuildLabelNodes();
    this.requestSoftwareRedraw();
  }

  public getResolvedQualityTier(): ResolvedQualityTier {
    return this.resolvedTier;
  }

  public setQualityTier(tier: QualityTier): ResolvedQualityTier {
    const prevTier = this.resolvedTier;
    this.qualityTier = tier;
    const isSmallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 768;
    this.isSmallScreen = isSmallScreen;
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }) : undefined;
    this.resolvedTier = resolveQualityTier(
      tier,
      this.isSoftwareGl,
      this.gpuRendererName,
      isSmallScreen,
      nav?.deviceMemory,
      nav?.hardwareConcurrency
    );
    this.maxDpr =
      this.resolvedTier === 'performance' ? 1.0 : isSmallScreen ? (this.resolvedTier === 'balanced' ? 1.15 : 1.35) : this.resolvedTier === 'balanced' ? 1.5 : 2.0;
    this.dynamicDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.maxDpr);
    this.particleStride = isSmallScreen || this.resolvedTier === 'performance' ? 2 : 1;
    this.adaptiveNote = tier === 'auto' ? 'auto-baseline' : `manual-${tier}`;
    this.adaptiveWarmupSec = 1.6;
    this.frameTimeSamples = 0;
    this.frameTimeCursor = 0;

    const enableShadows = this.resolvedTier !== 'performance' && !this.isSoftwareGl;
    const shadowSize: 1024 | 1536 | 2048 = isSmallScreen ? 1024 : this.resolvedTier === 'high' ? 2048 : this.resolvedTier === 'balanced' ? 1536 : 1024;
    this.applyShadowConfig(enableShadows, shadowSize);
    this.renderer.setPixelRatio(this.dynamicDpr);

    if (prevTier !== this.resolvedTier && this.world) {
      const seq = ++this.worldLoadSeq;
      const isStale = () => this.disposed || seq !== this.worldLoadSeq;
      this.world.dispose();
      this.world = buildRaceWorld(
        this.scene,
        this.currentEvent,
        Math.max(2, this.racers.length),
        this.maxAnisotropy,
        this.isSoftwareGl,
        this.lightingMode,
        this.resolvedTier,
        this.isSmallScreen,
        () => this.requestSoftwareRedraw()
      );
      this.applyWorldEnvironment(isStale);
    }

    this.handleResize();
    this.requestSoftwareRedraw();
    return this.resolvedTier;
  }

  private applyShadowConfig(enableShadows: boolean, shadowSize: 1024 | 1536 | 2048): void {
    this.currentShadowSize = shadowSize;
    this.renderer.shadowMap.enabled = enableShadows;
    const keyLight = this.world?.keyLight;
    if (keyLight) {
      keyLight.castShadow = enableShadows;
      if (enableShadows && keyLight.shadow && keyLight.shadow.mapSize.width !== shadowSize) {
        keyLight.shadow.mapSize.set(shadowSize, shadowSize);
        keyLight.shadow.map?.dispose();
        keyLight.shadow.map = null;
      }
    }
    this.renderer.shadowMap.needsUpdate = true;
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextStateChange?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextStateChange?.(false);
    if (this.world) {
      const seq = ++this.worldLoadSeq;
      const isStale = () => this.disposed || seq !== this.worldLoadSeq;
      this.applyWorldEnvironment(isStale);
    }
    this.renderer.shadowMap.needsUpdate = true;
    this.handleResize();
    this.requestSoftwareRedraw();
  };

  private handleOrientationChange = (): void => {
    window.setTimeout(() => this.handleResize(), 120);
  };

  private handleViewportResize = (): void => {
    this.handleResize();
  };

  private handleVisibilityChange = (): void => {
    this.pageHidden = document.hidden;
    if (!this.pageHidden) {
      this.lastFrameMs = performance.now();
      this.requestSoftwareRedraw();
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    // Preserve the adaptive frame-time governor's chosen DPR across orientation/viewport changes.
    const pr = this.isSoftwareGl ? 1 : this.dynamicDpr;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    this.requestSoftwareRedraw();
  }

  public setPhase(phase: RacePhase): void {
    this.phase = phase;
    if (this.isSoftwareGl) {
      this.renderImmediateSync();
    }
    this.requestSoftwareRedraw();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (this.isSoftwareGl) {
      this.renderImmediateSync();
    }
    this.requestSoftwareRedraw();
  }

  public setDuration(sec: number): void {
    this.durationSec = Math.max(5, Math.min(7200, Math.round(sec)));
    this.totalLaps = this.durationSec <= 24 ? 1 : Math.max(2, Math.round(this.durationSec / 25));
  }

  private applyWorldEnvironment(isStale: () => boolean): void {
    if (!this.world) return;
    const gl = this.renderer.getContext();
    this.scene.environmentIntensity = this.world.isNight ? 0.85 : 1.0;
    this.renderer.toneMappingExposure = this.world.isNight ? 1.24 : 1.14;

    // Retune pooled terrain trail particles to match the active world's artwork atmosphere
    if (this.trailMat) {
      const id = this.currentEvent.id;
      if (this.currentEvent.isWaterTrack) {
        this.trailMat.color.set('#e8fbff');
        this.trailMat.size = 1.18;
        this.trailMat.opacity = 0.68;
        this.trailMat.blending = THREE.NormalBlending;
      } else if (id === 'dragonpeak') {
        this.trailMat.color.set('#ff9b42');
        this.trailMat.size = 0.92;
        this.trailMat.opacity = 0.78;
        this.trailMat.blending = THREE.AdditiveBlending;
      } else if (id === 'safari' || id === 'dirtarena') {
        this.trailMat.color.set('#ebd09b');
        this.trailMat.size = 1.38;
        this.trailMat.opacity = 0.54;
        this.trailMat.blending = THREE.NormalBlending;
      } else if (id === 'unicorn_kingdom' || id === 'skyway' || id === 'uber_city' || id === 'speedway') {
        this.trailMat.color.set(id === 'unicorn_kingdom' ? '#ffbdf0' : id === 'uber_city' ? '#6dffb5' : '#80f0ff');
        this.trailMat.size = 0.86;
        this.trailMat.opacity = 0.72;
        this.trailMat.blending = THREE.AdditiveBlending;
      } else {
        this.trailMat.color.set('#f4ead6');
        this.trailMat.size = 1.02;
        this.trailMat.opacity = 0.4;
        this.trailMat.blending = THREE.NormalBlending;
      }
      this.trailMat.needsUpdate = true;
    }

    const profile = getWorldAssetProfile(this.currentEvent.id);
    const activeWorld = this.world;
    // PMREM conversion + scene.environment assignment triggers a full PBR shader recompile across
    // every material. Keep Hemisphere/Directional lighting on software GL and performance tier
    // so race start & world switches never freeze on a mid-session shader recompile.
    window.setTimeout(() => {
      if (isStale() || !this.world || this.world !== activeWorld) return;
      if (!this.isSoftwareGl && this.resolvedTier !== 'performance') {
        const gl = this.renderer.getContext();
        if (gl && !gl.isContextLost()) {
          const prev = this.envRenderTarget;
          try {
            const nextEnv = this.pmremGenerator.fromEquirectangular(activeWorld.skyTexture);
            if (isStale() || this.world !== activeWorld) nextEnv.dispose();
            else {
              this.envRenderTarget = nextEnv;
              this.scene.environment = nextEnv.texture;
              if (prev) prev.dispose();
            }
          } catch {
            // Keep rendering cleanly without IBL if PMREM generation fails on this driver.
          } finally {
            this.renderer.setRenderTarget(null);
          }
        }
      }
      if (isStale() || !this.world || this.world !== activeWorld) return;
      void activeWorld.hydrateAssets(isStale).catch(() => {});
      this.requestSoftwareRedraw();

      // Enable HDRI reflections on balanced/high devices across desktop & mobile (skip software GL & performance tier).
      if (!this.isSoftwareGl && this.resolvedTier !== 'performance') {
        void assetManager.loadHdri(this.renderer, profile.hdri, this.pmremGenerator).then((rt) => {
          if (!rt || isStale() || !this.world || this.world !== activeWorld) return;
          const prevOwned = this.envRenderTarget;
          this.envRenderTarget = null;
          this.scene.environment = rt.texture;
          this.scene.environmentIntensity = this.world.isNight
            ? Math.min(0.75, profile.envIntensity * 1.12)
            : Math.min(0.95, profile.envIntensity * 1.22);
          if (prevOwned) prevOwned.dispose();
        }).catch(() => {});
      }
    }, this.isSmallScreen ? 420 : 180);
  }

  public setLightingMode(mode: LightingMode): void {
    if (this.lightingMode === mode) return;
    this.lightingMode = mode;
    this.lastAutoLightingCheckMs = 0;
    this.rebuildLightingWorld();
  }

  /** Rebuild only the world lighting/scenery; keep every racer, race position and result intact. */
  private rebuildLightingWorld(): void {
    const t0 = performance.now();
    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    this.world = buildRaceWorld(
      this.scene,
      this.currentEvent,
      Math.max(2, this.racers.length),
      this.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.resolvedTier,
      this.isSmallScreen,
      () => this.requestSoftwareRedraw()
    );
    this.applyWorldEnvironment(isStale);
    this.renderImmediateSync();
    this.lastTransitionMs = Math.round((performance.now() - t0) * 10) / 10;
    this.requestSoftwareRedraw();
  }

  public rebuildScene(event: RaceEventDef, slots: RacerSlot[]): void {
    const t0 = performance.now();
    this.currentEvent = event;
    this.clearConfetti();
    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;

    if (this.world) {
      this.world.dispose();
      this.world = null;
    }

    this.world = buildRaceWorld(
      this.scene,
      event,
      slots.length,
      this.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.resolvedTier,
      this.isSmallScreen,
      () => this.requestSoftwareRedraw()
    );
    this.applyWorldEnvironment(isStale);
    this.rebuildRacers(slots);
    this.resetCameraImmediate();
    this.renderImmediateSync();
    this.lastTransitionMs = Math.round((performance.now() - t0) * 10) / 10;
    this.requestSoftwareRedraw();
  }

  private renderImmediateSync(): void {
    if (this.disposed || this.pageHidden) return;
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) return;
    if (this.world) {
      this.lastFocusX = TRACK_START_X;
      this.lastShadowFocusX = TRACK_START_X;
      getTrackProfile(this.currentEvent.id, TRACK_START_X, _trackSample);
      this.world.keyLight.position.x = TRACK_START_X + 12;
      this.world.keyLight.target.position.set(TRACK_START_X, _trackSample.y, _trackSample.z);
      this.world.keyLight.target.updateMatrixWorld();
    }
    this.renderer.render(this.scene, this.camera);
    this.updateLabelProjections();
  }

  private placeRacerAtTrack(r: RacerSimState): void {
    getTrackProfile(this.currentEvent.id, r.currentX, _trackSample);
    let jumpOffsetY = 0;
    let jumpPitch = 0;
    if (this.world?.jumpRamps) {
      for (const ramp of this.world.jumpRamps) {
        const arcLen = ramp.len * 1.45;
        const dx = r.currentX - ramp.x;
        if (dx >= 0 && dx <= arcLen) {
          const u = dx / arcLen;
          jumpOffsetY = 4 * u * (1 - u) * ramp.height;
          jumpPitch = (1 - 2 * u) * 0.24;
          break;
        }
      }
    }
    r.rig.root.position.set(
      r.currentX,
      _trackSample.y + jumpOffsetY + r.laneZ * Math.sin(_trackSample.bank),
      _trackSample.z + r.laneZ * Math.cos(_trackSample.bank)
    );
    r.rig.root.rotation.order = 'YXZ';
    r.rig.root.rotation.set(_trackSample.bank, _trackSample.yaw, _trackSample.pitch + jumpPitch);
  }

  public rebuildRacers(slots: RacerSlot[]): void {
    // Safely dispose old non-shared racer geometries & materials (preserve cached shared assets)
    while (this.racersGroup.children.length > 0) {
      const child = this.racersGroup.children[0];
      disposeObjectSafely(child);
      this.racersGroup.remove(child);
    }

    this.racers = [];
    this.clearWinnerHalo();

    const count = Math.max(1, slots.length);
    const roadHalfWidth = this.world?.trackHalfWidth ?? computeTrackHalfWidth(count);
    const grid = computeRacerGridPositions(count, roadHalfWidth);

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const { row, laneZ } = grid[i];
      const startX = TRACK_START_X - 1.1 - row * 1.95;

      const rig = createRacerRig(
        slot.archetypeId || this.currentEvent.id,
        slot.colorHex,
        slot.secondaryColorHex,
        i,
        slot.displayNumber,
        count,
        this.shadowTex
      );
      if (count > 40) {
        rig.root.scale.multiplyScalar(0.84);
      }
      this.racersGroup.add(rig.root);

      const simState: RacerSimState = {
        slot,
        rig,
        laneZ,
        startX,
        currentX: startX,
        prevX: startX,
        finalFraction: 0.9,
        waveFreq1: 1.5 + secureRandomFloat() * 1.6,
        waveFreq2: 3.1 + secureRandomFloat() * 2.1,
        wavePhase1: secureRandomFloat() * Math.PI * 2,
        wavePhase2: secureRandomFloat() * Math.PI * 2,
        waveAmp: 0.045 + secureRandomFloat() * 0.04,
        earlyBias: (secureRandomFloat() - 0.48) * 0.14,
        surgePeak: (secureRandomFloat() - 0.35) * 0.09,
        surgeCenter: 0.25 + secureRandomFloat() * 0.55,
      };
      this.placeRacerAtTrack(simState);
      this.racers.push(simState);
    }

    this.rebuildLabelNodes();
  }

  private rebuildLabelNodes(): void {
    if (!this.labelsLayer) return;
    this.labelsLayer.innerHTML = '';
    this.labelCache = [];
    this.labelSlotPool = [];
    this.labelSortIndices = [];
    this.labelsLayerOpacity = '';

    const dense = this.racers.length > 16;
    for (let i = 0; i < this.racers.length; i++) {
      const r = this.racers[i];
      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.left = '0';
      el.style.top = '0';
      el.style.willChange = 'transform, opacity';
      el.style.pointerEvents = 'none';
      el.style.whiteSpace = 'nowrap';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.gap = dense ? '4px' : '6px';
      el.style.padding = dense ? '2px 5px' : '3px 7px';
      el.style.borderRadius = '8px';
      el.style.background = 'rgba(9, 13, 22, 0.92)';
      el.style.border = `1.5px solid ${r.slot.colorHex}`;
      el.style.color = '#fffaf0';
      el.style.fontFamily = '"Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
      el.style.fontSize = dense ? '10px' : '11.5px';
      el.style.fontWeight = '700';
      el.style.letterSpacing = '0.015em';
      el.style.lineHeight = '1.2';
      el.style.textShadow = '0 1px 2px rgba(0,0,0,0.9)';
      el.style.boxShadow = '0 4px 12px rgba(0,0,0,0.58)';
      el.style.opacity = '0';

      const num = document.createElement('span');
      num.textContent = String(r.slot.displayNumber);
      num.style.display = 'inline-block';
      num.style.minWidth = '15px';
      num.style.textAlign = 'center';
      num.style.fontFamily = '"JetBrains Mono", monospace';
      num.style.fontVariantNumeric = 'tabular-nums';
      num.style.fontSize = dense ? '9px' : '10px';
      num.style.fontWeight = '700';
      num.style.padding = '1px 3px';
      num.style.borderRadius = '4px';
      num.style.background = r.slot.colorHex;
      num.style.color = '#ffffff';
      num.style.textShadow = '0 1px 2px rgba(0,0,0,0.5)';

      const name = document.createElement('span');
      name.textContent = r.slot.name;
      name.style.maxWidth = dense ? '72px' : '104px';
      name.style.overflow = 'hidden';
      name.style.textOverflow = 'ellipsis';

      el.appendChild(num);
      el.appendChild(name);
      this.labelsLayer.appendChild(el);
      this.labelCache.push({
        node: el,
        lastOpacity: '0',
        lastBorder: r.slot.colorHex,
        lastTransform: '',
        lastZIndex: '',
      });
      this.labelSlotPool.push({ idx: i, sx: 0, sy: 0, priority: 0, pinned: false });
      this.labelSortIndices.push(i);
    }
  }

  /**
   * Starts a fresh race using a cryptographically selected winner completely
   * independent of visual speed, lane number, or name length.
   */
  public startRace(slots: RacerSlot[], poolSize: number, durationSec: number, skipCountdown = false): void {
    const startT0 = performance.now();
    this.durationSec = Math.max(5, Math.min(7200, Math.round(durationSec)));
    this.totalLaps = this.durationSec <= 24 ? 1 : Math.max(2, Math.round(this.durationSec / 25));
    this.lastLapNumber = 1;
    this.currentLapProgress = 0;
    this.poolSize = poolSize;
    this.elapsedRaceSec = 0;
    this.countdownElapsed = 0;
    this.lastCountdownShown = 4;
    this.lastFinalTick = -1;
    this.activeResult = null;
    this.clearConfetti();
    this.clearWinnerHalo();

    // Fair cryptographic random winner index!
    const winnerIndex = secureRandomInt(slots.length);
    const updatedSlots: RacerSlot[] = slots.map((s, idx) => ({
      ...s,
      isWinner: idx === winnerIndex,
    }));

    // Pick a dramatic story archetype so every race feels fresh and exciting
    const styles: RaceDramaStyle[] = ['photo-finish', 'late-comeback', 'pack-battle', 'front-duel'];
    this.dramaStyle = styles[secureRandomInt(styles.length)];

    // Winner selection only changes slot metadata. Reuse the already-built 3D rigs instead
    // of disposing and rebuilding every racer (which was a major avoidable start-up hitch).
    const lineupMatches =
      this.racers.length === updatedSlots.length &&
      this.racers.every((r, idx) =>
        r.slot.name === updatedSlots[idx].name &&
        r.slot.archetypeId === updatedSlots[idx].archetypeId &&
        r.slot.colorHex === updatedSlots[idx].colorHex &&
        r.slot.secondaryColorHex === updatedSlots[idx].secondaryColorHex &&
        r.slot.displayNumber === updatedSlots[idx].displayNumber
      );
    if (lineupMatches) {
      for (let i = 0; i < this.racers.length; i++) {
        this.racers[i].slot = updatedSlots[i];
      }
    } else {
      this.rebuildRacers(updatedSlots);
    }

    // Assign choreographed race waves so the pack trades leads all race long,
    // while strictly guaranteeing the fairly chosen winner crosses first at t=1.0
    const runnerUps = this.racers.filter((r) => !r.slot.isWinner);
    const finishSlots = runnerUps.map((_, idx) => {
      if (this.dramaStyle === 'photo-finish' && idx === 0) return 0.992 - secureRandomFloat() * 0.008;
      if (this.dramaStyle === 'front-duel' && idx === 0) return 0.985 - secureRandomFloat() * 0.015;
      const spread = 0.02 + (idx / Math.max(1, runnerUps.length)) * 0.16;
      return Math.max(0.76, 0.982 - spread - secureRandomFloat() * 0.025);
    });
    // Shuffle non-winner finish slots so lane order never correlates with finish order
    for (let i = finishSlots.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      const tmp = finishSlots[i];
      finishSlots[i] = finishSlots[j];
      finishSlots[j] = tmp;
    }

    let runnerIdx = 0;
    for (const r of this.racers) {
      r.currentX = r.startX;
      r.prevX = r.currentX;
      this.placeRacerAtTrack(r);
      r.waveFreq1 = 1.4 + secureRandomFloat() * 1.6;
      r.waveFreq2 = 2.8 + secureRandomFloat() * 2.2;
      r.wavePhase1 = secureRandomFloat() * Math.PI * 2;
      r.wavePhase2 = secureRandomFloat() * Math.PI * 2;
      r.waveAmp = 0.045 + secureRandomFloat() * 0.035;

      if (r.slot.isWinner) {
        r.finalFraction = 1.0;
        r.earlyBias =
          this.dramaStyle === 'late-comeback' ? -0.09
          : this.dramaStyle === 'front-duel' ? 0.06
          : -0.02 + secureRandomFloat() * 0.05;
        r.surgePeak = this.dramaStyle === 'late-comeback' ? 0.14 : 0.07;
        r.surgeCenter = 0.84;
      } else {
        r.finalFraction = finishSlots[runnerIdx++];
        r.earlyBias = (secureRandomFloat() - 0.42) * 0.13;
        r.surgePeak = (secureRandomFloat() - 0.35) * 0.09;
        r.surgeCenter = 0.25 + secureRandomFloat() * 0.5;
      }
    }

    if (skipCountdown) {
      this.phase = 'racing';
      this.callbacks.onCountdownTick(0);
    } else {
      this.phase = 'countdown';
    }
    this.lastRaceStartMs = Math.round((performance.now() - startT0) * 10) / 10;
    this.requestSoftwareRedraw();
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
      this.requestSoftwareRedraw();
    }
  }

  public resetToLine(slots?: RacerSlot[]): void {
    this.elapsedRaceSec = 0;
    this.countdownElapsed = 0;
    this.lastLapNumber = 1;
    this.currentLapProgress = 0;
    this.activeResult = null;
    this.clearConfetti();
    this.clearWinnerHalo();
    this.phase = 'ready';

    if (slots) {
      this.rebuildRacers(slots);
    } else {
      for (const r of this.racers) {
        r.currentX = r.startX;
        r.prevX = r.currentX;
        this.placeRacerAtTrack(r);
        r.rig.body.rotation.set(0, 0, 0);
        r.rig.body.position.set(0, 0, 0);
      }
    }
    this.resetCameraImmediate();
    if (this.isSoftwareGl) {
      this.renderImmediateSync();
    }
    this.requestSoftwareRedraw();
  }

  private resetCameraImmediate(): void {
    const hw = this.world?.trackHalfWidth ?? 10;
    const aspect = this.camera.aspect || 1;
    const isPortrait = aspect < 0.72;
    const portraitZoom =
      aspect < 0.65 ? 1.66
      : aspect < 0.95 ? THREE.MathUtils.lerp(1.66, 1.0, (aspect - 0.65) / 0.3)
      : aspect > 2.0 ? 0.94
      : 1.0;
    getTrackProfile(this.currentEvent.id, TRACK_START_X + 6.5, _trackSample);
    this.camera.fov = isPortrait ? 52 : 46;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      TRACK_START_X + (isPortrait ? 18.2 : 15.2),
      _trackSample.y + Math.min(10.5, 4.1 + hw * 0.22 + (isPortrait ? 0.9 : 0)),
      _trackSample.z + Math.min(34, (9.8 + hw * 0.72) * portraitZoom)
    );
    this.camera.lookAt(TRACK_START_X + 1.8, _trackSample.y + 1.35, _trackSample.z);
  }

  private clearWinnerHalo(): void {
    if (this.winnerHalo) {
      this.winnerHalo.geometry.dispose();
      (this.winnerHalo.material as THREE.Material).dispose();
      this.scene.remove(this.winnerHalo);
      this.winnerHalo = null;
    }
    if (this.winnerBeam) {
      this.winnerBeam.geometry.dispose();
      (this.winnerBeam.material as THREE.Material).dispose();
      this.scene.remove(this.winnerBeam);
      this.winnerBeam = null;
    }
  }

  private spawnWinnerCelebration(winner: RacerSimState): void {
    this.clearConfetti();
    this.clearWinnerHalo();

    getTrackProfile(this.currentEvent.id, winner.currentX, _trackSample);
    const winY = _trackSample.y + winner.laneZ * Math.sin(_trackSample.bank);
    const winZ = _trackSample.z + winner.laneZ * Math.cos(_trackSample.bank);
    this.winnerFloorY = winY;

    // Glowing golden spotlight ring + soft volumetric celebration beam around the champion
    const ringGeo = new THREE.RingGeometry(1.15, 1.72, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#ffdf6b',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.winnerHalo = new THREE.Mesh(ringGeo, ringMat);
    this.winnerHalo.rotation.x = -Math.PI / 2 + _trackSample.bank;
    this.winnerHalo.rotation.y = _trackSample.pitch;
    this.winnerHalo.position.set(winner.currentX, winY + 0.08, winZ);
    this.scene.add(this.winnerHalo);

    const beamGeo = new THREE.CylinderGeometry(1.05, 1.68, 9.5, 36, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: '#ffe384',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.winnerBeam = new THREE.Mesh(beamGeo, beamMat);
    this.winnerBeam.position.set(winner.currentX, winY + 4.8, winZ);
    this.scene.add(this.winnerBeam);

    // Mixed metallic ribbons & bright tumbling confetti burst
    const count = this.isSoftwareGl ? 70 : 180;
    const sqGeo = new THREE.PlaneGeometry(0.26, 0.18);
    const ribGeo = new THREE.PlaneGeometry(0.48, 0.09);
    this.confettiGeos = [sqGeo, ribGeo];
    const colors = ['#f7d560', '#e63946', '#4fd1c5', '#fff8eb', '#ff9f1c', '#a78bfa'];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(i % 3 === 0 ? ribGeo : sqGeo, mat);
      mesh.position.set(
        winner.currentX + (Math.random() - 0.5) * 3.8,
        winY + 1.5 + Math.random() * 1.8,
        winZ + (Math.random() - 0.5) * 4.8
      );
      const angle = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 5.8;
      this.confettiGroup.add(mesh);
      this.confetti.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * spd, 6.2 + Math.random() * 7.5, Math.sin(angle) * spd),
        rotVel: new THREE.Vector3(Math.random() * 9, Math.random() * 9, Math.random() * 9),
      });
    }
  }

  private clearConfetti(): void {
    for (const c of this.confetti) {
      this.confettiGroup.remove(c.mesh);
      (c.mesh.material as THREE.Material).dispose();
    }
    for (const g of this.confettiGeos) {
      g.dispose();
    }
    this.confettiGeos = [];
    this.confetti = [];
  }

  private afterDraw(cb: () => void): void {
    const idleWaitMs =
      this.phase === 'countdown' ? 60
      : this.phase === 'racing' ? 95
      : 280;
    const gl = this.renderer.getContext() as WebGL2RenderingContext | null;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, idleWaitMs);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!sync) {
      this.frameId = window.setTimeout(cb, idleWaitMs);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        try {
          gl.deleteSync(sync);
        } catch {
          // ignore
        }
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 12);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, idleWaitMs);
      }
    };
    this.frameId = window.setTimeout(poll, 12);
  }

  private requestSoftwareRedraw(): void {
    if (this.disposed || !this.isSoftwareGl) return;
    if (this.frameId !== 0) return;
    this.lastFrameMs = performance.now() - 16;
    this.frameId = window.setTimeout(() => this.tick(), 16);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      if ((this.phase === 'ready' || this.phase === 'paused') && this.frameTimeSamples >= 1) {
        this.frameId = 0;
        return;
      }
      // Wait for CPU SwiftShader rasterization to finish before queuing the next frame.
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    this.frameId = 0;
    if (this.disposed) return;

    const gl = this.renderer.getContext();
    if (this.pageHidden || !gl || gl.isContextLost()) {
      this.lastFrameMs = performance.now();
      this.scheduleNextFrame();
      return;
    }

    const nowMs = performance.now();
    // Re-check infrequently to avoid per-frame Date work. Auto mode follows local time
    // and rebuilds the sky/lights/scenery when the real clock crosses a day/night boundary.
    if (this.lightingMode === 'auto' && nowMs - this.lastAutoLightingCheckMs >= 30000) {
      this.lastAutoLightingCheckMs = nowMs;
      const hour = new Date().getHours();
      const shouldBeNight = hour < 6 || hour >= 19;
      if (this.world && this.world.isNight !== shouldBeNight) this.rebuildLightingWorld();
    }
    const rawFrameMs = Math.max(0, nowMs - this.lastFrameMs);
    this.lastFrameMs = nowMs;
    if (rawFrameMs > 0 && rawFrameMs < 5000) {
      this.frameTimesMs[this.frameTimeCursor] = rawFrameMs;
      this.frameTimeCursor = (this.frameTimeCursor + 1) % this.frameTimesMs.length;
      if (this.frameTimeSamples < this.frameTimesMs.length) this.frameTimeSamples++;
      if (rawFrameMs > 33.4) this.longFrames33++;
      if (rawFrameMs > 50.0) this.longFrames50++;
    }
    const dt = Math.min(Math.max(rawFrameMs / 1000, 0.001), 0.05);
    const simDt = this.isSoftwareGl ? Math.min(Math.max(rawFrameMs / 1000, 0.001), 0.65) : dt;
    this.globalClock += simDt;

    // Adaptive real-time frame-time governor (Auto mode on real GPUs only)
    if (this.adaptiveWarmupSec > 0) {
      this.adaptiveWarmupSec -= dt;
    } else if (this.qualityTier === 'auto' && !this.isSoftwareGl && this.frameTimeSamples >= 45) {
      this.adaptiveEvalCounter++;
      if (this.adaptiveEvalCounter >= 45) {
        this.adaptiveEvalCounter = 0;
        let sum = 0;
        for (let i = 0; i < this.frameTimeSamples; i++) sum += this.frameTimesMs[i];
        const avgMs = sum / this.frameTimeSamples;
        const step = computeAdaptiveStep(
          avgMs,
          this.dynamicDpr,
          Math.min(window.devicePixelRatio || 1, this.maxDpr),
          this.particleStride,
          this.currentShadowSize,
          this.renderer.shadowMap.enabled,
          this.resolvedTier
        );
        if (step.note !== 'steady') {
          this.adaptiveNote = step.note;
          if (step.nextDpr !== this.dynamicDpr) {
            this.dynamicDpr = step.nextDpr;
            this.renderer.setPixelRatio(this.dynamicDpr);
            this.handleResize();
          }
          if (step.nextParticleStride !== this.particleStride) {
            this.particleStride = step.nextParticleStride;
          }
          if (step.nextShadowSize !== this.currentShadowSize || step.nextShadowsEnabled !== this.renderer.shadowMap.enabled) {
            this.applyShadowConfig(step.nextShadowsEnabled, step.nextShadowSize);
          }
          this.resolvedTier = step.nextTier;
          // Reset rolling buffer so the new setting is measured cleanly
          this.frameTimeSamples = 0;
          this.frameTimeCursor = 0;
        }
      }
    }

    // 1. Update living world animations (pass lastFocusX to drive crowd excitement wave!) & strided ambient particles
    if (this.world) {
      this.world.update(this.globalClock, dt, this.lastFocusX);

      this.particleAccumDt += dt;
      this.particleFrameCounter++;
      if (this.particleFrameCounter >= this.particleStride) {
        const pdt = this.particleAccumDt;
        this.particleAccumDt = 0;
        this.particleFrameCounter = 0;
        const posAttr = this.world.ambientParticles.geometry.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        const vel = this.world.particleVelocities;
        const b = this.world.particleBounds;
        for (let i = 0; i < arr.length; i += 3) {
          arr[i] += vel[i] * pdt;
          arr[i + 1] += vel[i + 1] * pdt;
          arr[i + 2] += vel[i + 2] * pdt;
          if (arr[i + 1] < 0) arr[i + 1] = b.maxY;
          if (arr[i + 1] > b.maxY) arr[i + 1] = 0.2;
          if (arr[i] < b.minX) arr[i] = b.maxX;
          if (arr[i] > b.maxX) arr[i] = b.minX;
        }
        posAttr.needsUpdate = true;
      }

      // Animated water current scroll on water courses
      if (this.currentEvent.isWaterTrack) {
        this.world.trackTexture.offset.x -= dt * 0.14;
      }
    }

    // 2. Update confetti celebration physics
    if (this.confetti.length > 0) {
      const floorY = this.winnerFloorY + 0.05;
      for (const c of this.confetti) {
        c.vel.y -= 9.8 * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.rotVel.x * dt;
        c.mesh.rotation.y += c.rotVel.y * dt;
        c.mesh.rotation.z += c.rotVel.z * dt;
        if (c.mesh.position.y < floorY) {
          c.mesh.position.y = floorY;
          c.vel.y *= -0.35;
          c.vel.x *= 0.85;
          c.vel.z *= 0.85;
        }
      }
    }

    // 3. Countdown phase
    if (this.phase === 'countdown') {
      this.countdownElapsed += simDt;
      // Faster, punchier 1.8-second countdown: 0.6 seconds per number.
      const remain = 1.8 - this.countdownElapsed;
      const shown = remain > 1.2 ? 3 : remain > 0.6 ? 2 : remain > 0.05 ? 1 : 0;
      if (shown !== this.lastCountdownShown) {
        this.lastCountdownShown = shown;
        this.callbacks.onCountdownTick(shown);
      }
      if (remain <= 0) {
        this.phase = 'racing';
      }
    }

    // 4. Active racing simulation
    let leadX = TRACK_START_X;
    let avgX = TRACK_START_X;
    let leaderRacer: RacerSimState | null = null;
    let winnerRacer: RacerSimState | null = null;

    if (this.phase === 'racing') {
      this.elapsedRaceSec += simDt;
      const progress = Math.min(1, this.elapsedRaceSec / this.durationSec);
      const remaining = Math.max(0, this.durationSec - this.elapsedRaceSec);

      // Multi-lap endurance pacing keeps racers at lively, exciting full speed for ANY duration (30s..2h!)
      const lapFloat = progress * this.totalLaps;
      const currentLap = progress >= 1 ? this.totalLaps : Math.min(this.totalLaps, Math.floor(lapFloat) + 1);
      const isFinalLap = currentLap === this.totalLaps;
      const lapProgress = progress >= 1 ? 1.0 : lapFloat - Math.floor(lapFloat);
      this.currentLapProgress = lapProgress;
      const crossedNewLap = currentLap !== this.lastLapNumber && progress < 1;
      if (crossedNewLap) {
        this.lastLapNumber = currentLap;
        this.callbacks.onLapChange?.(currentLap, this.totalLaps);
      }

      // Final 5-second tension audio cues
      const ceilRem = Math.ceil(remaining);
      if (ceilRem <= 5 && ceilRem >= 1 && ceilRem !== this.lastFinalTick) {
        this.lastFinalTick = ceilRem;
        this.callbacks.onFinalSecondTick(ceilRem);
      }

      const lapLenSec = this.durationSec / this.totalLaps;
      const stopLineX = TRACK_FINISH_X - 0.55; // stop squarely AT the finish/trophy line!
      const runnerStopX = stopLineX - 0.65;
      const targetLineLen = stopLineX - TRACK_START_X;
      const envelope = Math.sin(Math.PI * lapProgress); // 0 at start & finish of each lap, 1 in middle
      const lockIn = isFinalLap ? smoothstep(0.68, 1.0, lapProgress) : 0;

      for (const r of this.racers) {
        r.prevX = r.currentX;

        const targetBase = isFinalLap
          ? r.finalFraction * lapProgress
          : lapProgress;

        // Unique lively racing wave that stays fresh across laps without stalling
        const lapSeed = currentLap * 1.17;
        const osc =
          (Math.sin(lapProgress * Math.PI * 2 * r.waveFreq1 + r.wavePhase1 + lapSeed) * 0.65 +
            Math.sin(lapProgress * Math.PI * 2 * r.waveFreq2 + r.wavePhase2 - lapSeed * 0.6) * 0.35) *
          (isFinalLap ? r.waveAmp : r.waveAmp * 1.4);

        const earlyWave = isFinalLap
          ? r.earlyBias * Math.sin(Math.PI * Math.min(1, lapProgress * 1.15))
          : r.earlyBias * 0.7 * Math.sin(Math.PI * lapProgress + lapSeed);
        const surge = isFinalLap
          ? r.surgePeak * Math.exp(-Math.pow((lapProgress - r.surgeCenter) / 0.14, 2))
          : r.surgePeak * 0.75 * Math.exp(-Math.pow((lapProgress - ((r.surgeCenter + currentLap * 0.27) % 0.8 + 0.1)) / 0.16, 2));

        let fraction = targetBase + (osc + earlyWave + surge) * envelope * (1 - lockIn * 0.96);

        if (isFinalLap) {
          if (r.slot.isWinner) {
            fraction = THREE.MathUtils.lerp(fraction, lapProgress, lockIn * 0.96);
            if (progress >= 0.999) fraction = 1.0;
          } else {
            // Strictly keep non-winners behind the finish line so nobody blows past the trophy
            fraction = Math.min(fraction, lapProgress >= 0.94 ? r.finalFraction : 0.975);
          }
          fraction = Math.max(0, Math.min(1.0, fraction));
        } else {
          // Keep full pack visible & racing energetically during endurance laps
          fraction = Math.max(0, Math.min(0.985, fraction));
        }

        const gridFade = currentLap === 1 ? 1 - smoothstep(0.0, 0.22, lapProgress) : 0;
        const startOffset = (r.startX - (TRACK_START_X - 1.1)) * gridFade;
        const rawX = TRACK_START_X + startOffset + fraction * targetLineLen;
        let boostMult = 1.0;
        if (this.world?.boostPads) {
          for (const pad of this.world.boostPads) {
            if (Math.abs(rawX - pad.x) <= pad.halfLen) {
              boostMult = pad.mult;
              break;
            }
          }
        }
        const boostLead = boostMult > 1 ? (boostMult - 1) * 2.2 * (1 - lockIn) : 0;
        // Hard physical stop clamp every single frame so racers NEVER cross past the trophy gantry
        r.currentX = Math.min(rawX + boostLead, r.slot.isWinner ? stopLineX : runnerStopX);
        this.placeRacerAtTrack(r);

        // Always animate at lively full race stride velocity (never slow motion on long races!)
        const naturalLapSpeed = Math.max(1.05, Math.min(1.65, 16 / Math.max(8, lapLenSec)));
        const finishEase = isFinalLap ? 1 - smoothstep(0.94, 1.0, lapProgress) * 0.72 : 1.0;
        const instSpeed = (crossedNewLap
          ? naturalLapSpeed
          : Math.max(0.85 * finishEase, Math.min(1.75, Math.max(naturalLapSpeed * 0.9, ((r.currentX - r.prevX) / Math.max(simDt, 0.001)) / 5.4)))) * boostMult;
        animateRacerRig(r.rig, r.slot.archetypeId || this.currentEvent.id, this.globalClock, instSpeed, false);

        if (r.currentX > leadX) {
          leadX = r.currentX;
          leaderRacer = r;
        }
        avgX += r.currentX;
        if (r.slot.isWinner) winnerRacer = r;
      }

      if (this.racers.length > 0) avgX /= this.racers.length;

      // On lap wrap, cleanly snap camera to the start of the new lap (zero nauseating reverse whip!)
      if (crossedNewLap) {
        this.resetCameraImmediate();
      }

      if (nowMs - this.lastUiEmitMs > 65 || progress >= 1) {
        this.lastUiEmitMs = nowMs;
        this.callbacks.onTimerUpdate(remaining, progress, leaderRacer?.slot.name ?? '', currentLap, this.totalLaps);
      }

      if (progress >= 1 && winnerRacer) {
        this.phase = 'finished';
        // Stop cleanly AT the finish/trophy line — never run past it!
        winnerRacer.currentX = stopLineX;
        this.placeRacerAtTrack(winnerRacer);
        for (const r of this.racers) {
          if (!r.slot.isWinner && r.currentX > runnerStopX) {
            r.currentX = runnerStopX;
            this.placeRacerAtTrack(r);
          }
        }

        const sorted = this.racers
          .slice()
          .sort((a, b) => {
            if (a.slot.isWinner) return -1;
            if (b.slot.isWinner) return 1;
            return b.currentX - a.currentX;
          })
          .map((r) => r.slot);

        this.activeResult = {
          winner: winnerRacer.slot,
          eventId: this.currentEvent.id,
          eventName: this.currentEvent.name,
          durationSec: this.durationSec,
          totalRacers: this.racers.length,
          poolSize: this.poolSize,
          drawCode: generateDrawCode(),
          dramaStyle: this.dramaStyle,
          timestamp: Date.now(),
          finishOrder: sorted,
        };

        this.spawnWinnerCelebration(winnerRacer);
        this.callbacks.onRaceFinished(this.activeResult);
      }
    } else if (this.phase === 'title') {
      // Live showcase parade stays strictly inside the decorated track between start & finish gantries!
      const loopSpan = TRACK_LENGTH - 2.0;
      for (let i = 0; i < this.racers.length; i++) {
        const r = this.racers[i];
        r.prevX = r.currentX;
        const speedMult = 1.0 + Math.sin(i * 1.7 + this.globalClock * 0.55) * 0.08;
        const rawProgress = (this.globalClock * 7.2 * speedMult + i * 2.15 + Math.sin(this.globalClock * 0.8 + i) * 1.6) % loopSpan;
        r.currentX = Math.min(TRACK_FINISH_X - 0.8, TRACK_START_X + 0.5 + rawProgress);
        this.placeRacerAtTrack(r);
        animateRacerRig(r.rig, r.slot.archetypeId || this.currentEvent.id, this.globalClock, 1.35 * speedMult, false);
        if (r.currentX > leadX) {
          leadX = r.currentX;
          leaderRacer = r;
        }
        avgX += r.currentX;
        if (r.slot.isWinner) winnerRacer = r;
      }
      if (this.racers.length > 0) avgX /= this.racers.length;
    } else {
      // Idle / Paused / Finished animations
      for (const r of this.racers) {
        const isCeleb = this.phase === 'finished' && r.slot.isWinner;
        animateRacerRig(r.rig, r.slot.archetypeId || this.currentEvent.id, this.globalClock, 0, isCeleb);
        if (r.currentX > leadX) {
          leadX = r.currentX;
          leaderRacer = r;
        }
        avgX += r.currentX;
        if (r.slot.isWinner) winnerRacer = r;
      }
      if (this.racers.length > 0) avgX /= this.racers.length;
    }

    // Pulse winner halo gently
    if (this.winnerHalo) {
      const s = 1 + Math.sin(this.globalClock * 4.5) * 0.08;
      this.winnerHalo.scale.setScalar(s);
    }

    // 4b. Update zero-GC pooled racer dust/wake/ember/sparkle trails
    if (this.trailGeo && this.trailPoints && this.racers.length > 0) {
      const emitActive = this.phase === 'racing' || this.phase === 'title';
      let leaderBoosted = false;
      if (emitActive) {
        this.trailEmitAccum += dt;
        const interval = this.isSmallScreen ? 0.042 : 0.026;
        while (this.trailEmitAccum >= interval) {
          this.trailEmitAccum -= interval;
          // Emit from 1-2 racers per burst around the front pack for lush trailer energy
          const bursts = this.isSmallScreen ? 1 : 2;
          for (let b = 0; b < bursts; b++) {
            const pick = this.racers[Math.floor(Math.random() * this.racers.length)];
            const idx = this.trailCursor;
            this.trailCursor = (this.trailCursor + 1) % this.trailCount;
            getTrackProfile(this.currentEvent.id, pick.currentX - 0.85, _trackSample);
            const ry = _trackSample.y + pick.laneZ * Math.sin(_trackSample.bank) + (this.currentEvent.isWaterTrack ? 0.22 : 0.28);
            const rz = _trackSample.z + pick.laneZ * Math.cos(_trackSample.bank) + (Math.random() - 0.5) * 0.9;
            this.trailPositions[idx * 3] = pick.currentX - 0.8 - Math.random() * 0.5;
            this.trailPositions[idx * 3 + 1] = ry;
            this.trailPositions[idx * 3 + 2] = rz;
            this.trailVelocities[idx * 3] = -2.6 - Math.random() * 1.8;
            this.trailVelocities[idx * 3 + 1] = (this.currentEvent.id === 'dragonpeak' ? 1.8 : 0.75) + Math.random() * 1.1;
            this.trailVelocities[idx * 3 + 2] = (Math.random() - 0.5) * 1.4;
            this.trailAges[idx] = 0;
          }
        }
        if (leaderRacer && this.world?.boostPads) {
          for (const pad of this.world.boostPads) {
            if (Math.abs(leaderRacer.currentX - pad.x) <= pad.halfLen + 0.8) {
              leaderBoosted = true;
              break;
            }
          }
        }
      }
      this.activeBoostCam = THREE.MathUtils.damp(this.activeBoostCam, leaderBoosted ? 1 : 0, 5.2, dt);

      const posAttr = this.trailGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < this.trailCount; i++) {
        if (this.trailAges[i] < 0.85) {
          this.trailAges[i] += dt;
          this.trailPositions[i * 3] += this.trailVelocities[i * 3] * dt;
          this.trailPositions[i * 3 + 1] += this.trailVelocities[i * 3 + 1] * dt;
          this.trailPositions[i * 3 + 2] += this.trailVelocities[i * 3 + 2] * dt;
          this.trailVelocities[i * 3 + 1] *= 0.96;
        } else if (this.trailPositions[i * 3 + 1] > -900) {
          this.trailPositions[i * 3 + 1] = -999;
        }
      }
      posAttr.needsUpdate = true;
    }

    // 5. Update dynamic camera with silky exponential damping
    this.updateCamera(dt, leadX, avgX, leaderRacer, winnerRacer);

    // 6. Keep directional key-light shadow frustum centered near the pack (dirty-checked to save matrix updates)
    const focusX = this.phase === 'finished' && winnerRacer ? winnerRacer.currentX : leadX;
    this.lastFocusX = focusX;
    if (this.world && Math.abs(focusX - this.lastShadowFocusX) > 0.35) {
      this.lastShadowFocusX = focusX;
      getTrackProfile(this.currentEvent.id, focusX, _trackSample);
      this.world.keyLight.position.x = THREE.MathUtils.damp(this.world.keyLight.position.x, focusX + 12, 3.5, dt);
      this.world.keyLight.target.position.set(focusX, _trackSample.y, _trackSample.z);
      this.world.keyLight.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.camera);
    // DOM labels are expensive on mobile when projected for every 3D frame (up to 100 racers).
    // 20 Hz remains visually smooth while cutting repeated projection, sorting and style writes.
    if (nowMs - this.lastLabelProjectionMs >= 50 || this.phase === 'finished') {
      this.lastLabelProjectionMs = nowMs;
      this.updateLabelProjections();
    }

    this.scheduleNextFrame();
  }

  private updateCamera(
    dt: number,
    leadX: number,
    avgX: number,
    leaderRacer: RacerSimState | null,
    winnerRacer: RacerSimState | null
  ): void {
    const hw = this.world?.trackHalfWidth ?? 10;
    const aspect = this.camera.aspect || 1;
    // Smooth continuous framing across narrow phones, portrait tablets, desktop, and ultrawide
    const portraitZoom =
      aspect < 0.65 ? 1.58
      : aspect < 0.95 ? THREE.MathUtils.lerp(1.58, 1.0, (aspect - 0.65) / 0.3)
      : aspect > 2.0 ? 0.94
      : 1.0;
    const fovOffset = aspect < 0.7 ? 5 : aspect > 2.15 ? -4 : 0;
    let targetFov = 48 + fovOffset;

    if (this.phase === 'title') {
      // Sweeping front-3/4 cinematic showcase dolly gliding AHEAD & beside racers so every face, eye, smile & hand shines!
      const t = this.globalClock;
      const focusX = TRACK_START_X + 26 + Math.sin(t * 0.22) * 18;
      getTrackProfile(this.currentEvent.id, focusX + 4, _trackSample);
      const isPortrait = aspect < 0.72;
      const camLift = _trackSample.y + (isPortrait ? 4.8 : 4.4) + hw * 0.16 + Math.sin(t * 0.34) * 1.15;
      const camDist = _trackSample.z + (hw * 0.58 + (isPortrait ? 8.8 : 7.6)) * portraitZoom + Math.cos(t * 0.26) * 1.8;
      const camLead = 7.6 + Math.sin(t * 0.24) * 4.4;
      _camPos.set(focusX + camLead, camLift, camDist);
      _camTarget.set(focusX + 1.2, _trackSample.y + (isPortrait ? 0.55 : 1.45), _trackSample.z - 0.2 + Math.sin(t * 0.2) * 0.7);
      targetFov = isPortrait ? 50 : 46;
    } else if (this.phase === 'finished' && winnerRacer) {
      // Front-3/4 hero victory orbit showing the champion's beaming face, waving fingers & trophy!
      getTrackProfile(this.currentEvent.id, winnerRacer.currentX, _trackSample);
      const winY = _trackSample.y + winnerRacer.laneZ * Math.sin(_trackSample.bank);
      const winZ = _trackSample.z + winnerRacer.laneZ * Math.cos(_trackSample.bank);
      const orbitA = this.globalClock * 0.55;
      _camPos.set(
        winnerRacer.currentX + 6.0 + Math.sin(orbitA) * 2.1,
        winY + 3.0 + Math.cos(orbitA * 0.7) * 0.38,
        winZ + (6.6 + Math.cos(orbitA) * 1.6) * portraitZoom
      );
      _camTarget.set(winnerRacer.currentX, winY + 1.35, winZ);
      targetFov = 43;
    } else if (this.phase === 'ready' || this.phase === 'countdown') {
      // Unobstructed front-3/4 starting-line framing ahead of the gate banner so racers' faces & outfits shine!
      const isPortrait = aspect < 0.72;
      const startZoom =
        aspect < 0.65 ? 1.66
        : aspect < 0.95 ? THREE.MathUtils.lerp(1.66, 1.0, (aspect - 0.65) / 0.3)
        : portraitZoom;
      getTrackProfile(this.currentEvent.id, TRACK_START_X + 6.5, _trackSample);
      _camPos.set(
        TRACK_START_X + (isPortrait ? 18.2 : 13.8),
        _trackSample.y + Math.min(10.5, (isPortrait ? 5.2 : 3.75) + hw * 0.2),
        _trackSample.z + Math.min(34, (isPortrait ? 10.4 + hw * 0.72 : 8.6 + hw * 0.66) * startZoom)
      );
      _camTarget.set(TRACK_START_X + (isPortrait ? 1.8 : 1.15), _trackSample.y + (isPortrait ? 0.65 : 1.38), _trackSample.z);
      targetFov = isPortrait ? 52 : 45;
    } else if (this.cameraMode === 'drone') {
      const focusX = (leadX + avgX) * 0.5;
      getTrackProfile(this.currentEvent.id, focusX + 3, _trackSample);
      _camPos.set(focusX + 4.5, _trackSample.y + Math.max(18.5, hw * 1.82 * portraitZoom), _trackSample.z + Math.max(12.5, hw * 0.8));
      _camTarget.set(focusX + 1.2, _trackSample.y + 0.65, _trackSample.z);
      targetFov = 49;
    } else if (this.cameraMode === 'side') {
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.58);
      getTrackProfile(this.currentEvent.id, focusX + 2.5, _trackSample);
      _camPos.set(focusX + 5.6, _trackSample.y + Math.min(10.5, 4.0 + hw * 0.24), _trackSample.z + Math.max(13.5, hw * 1.48 * portraitZoom));
      _camTarget.set(focusX + 0.4, _trackSample.y + 1.25, _trackSample.z);
      targetFov = 45;
    } else if (this.cameraMode === 'hero' && leaderRacer) {
      // Dynamic front-3/4 lead camera looking slightly back at the leader's expressive face & chasing pack!
      getTrackProfile(this.currentEvent.id, leaderRacer.currentX, _trackSample);
      const leadY = _trackSample.y + leaderRacer.laneZ * Math.sin(_trackSample.bank);
      const leadZ = _trackSample.z + leaderRacer.laneZ * Math.cos(_trackSample.bank);
      _camPos.set(leaderRacer.currentX + 6.4, leadY + 2.85, leadZ + 6.2 * portraitZoom);
      _camTarget.set(leaderRacer.currentX - 0.9, leadY + 1.28, _trackSample.z + leaderRacer.laneZ * 0.52);
      targetFov = this.phase === 'racing' ? 50.5 : 46;
    } else {
      // Broadcast mode: heroic closer side-3/4 angle slightly ahead of the pack so faces, hands & crowd stay front and center!
      const prog = this.currentLapProgress;
      const isFinalLap = this.lastLapNumber === this.totalLaps;
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.68);
      getTrackProfile(this.currentEvent.id, focusX + 2.5, _trackSample);
      const finishPull = isFinalLap ? smoothstep(0.70, 1.0, prog) : 0;
      const camX = THREE.MathUtils.lerp(focusX + 6.1, TRACK_FINISH_X + 6.8, finishPull * 0.52);
      const camY = _trackSample.y + THREE.MathUtils.lerp(Math.min(11.8, 4.5 + hw * 0.28), 4.2 + hw * 0.2, finishPull);
      const camZ =
        _trackSample.z +
        THREE.MathUtils.lerp(
          Math.min(26, (8.4 + hw * 0.74) * portraitZoom),
          Math.min(23, (7.8 + hw * 0.7) * portraitZoom),
          finishPull
        );
      _camPos.set(camX, camY, camZ);
      _camTarget.set(focusX + 5.2 - finishPull * 2.4, _trackSample.y + 1.38, _trackSample.z);
      targetFov = 46 + Math.sin(Math.PI * prog) * 2.2 + this.activeBoostCam * 4.2;
    }

    const dampLambda = this.phase === 'title' ? 2.4 : 4.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, dampLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, dampLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, dampLambda, dt);
    const dampedFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 3.2, dt);
    if (Math.abs(dampedFov - this.camera.fov) > 0.015) {
      this.camera.fov = dampedFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(_camTarget);
  }

  private updateLabelProjections(): void {
    if (!this.labelsLayer || this.labelCache.length !== this.racers.length) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    const showLabels = this.phase !== 'title';
    const nextLayerOpacity = showLabels ? '1' : '0';
    if (this.labelsLayerOpacity !== nextLayerOpacity) {
      this.labelsLayerOpacity = nextLayerOpacity;
      this.labelsLayer.style.opacity = nextLayerOpacity;
    }
    if (!showLabels) return;

    const hideNonWinners = this.phase === 'finished';
    const isNarrow = width < 520;
    const isShort = height < 480;
    const maxVisible = hideNonWinners ? 1 : isNarrow ? 7 : isShort ? 8 : 14;
    const labelW = isNarrow ? 94 : 114;
    const labelH = isNarrow ? 22 : 24;
    const marginTop = isShort ? 52 : 68;
    const marginBottom = isShort ? 70 : isNarrow ? 92 : 98;
    const halfW = labelW * 0.5;
    const minX = halfW + 8;
    const maxX = Math.max(minX, width - halfW - 8);
    const minY = marginTop + labelH;
    const maxY = Math.max(minY, height - marginBottom);

    let activeCount = 0;
    for (let i = 0; i < this.racers.length; i++) {
      const r = this.racers[i];
      const entry = this.labelCache[i];

      if (hideNonWinners && !r.slot.isWinner) {
        if (entry.lastOpacity !== '0') {
          entry.lastOpacity = '0';
          entry.node.style.opacity = '0';
        }
        continue;
      }

      _projVec.set(
        r.rig.root.position.x,
        r.rig.root.position.y + r.rig.labelAnchorY,
        r.rig.root.position.z
      );
      _projVec.project(this.camera);

      if (_projVec.z > 1 || _projVec.z < -1) {
        if (entry.lastOpacity !== '0') {
          entry.lastOpacity = '0';
          entry.node.style.opacity = '0';
        }
        continue;
      }

      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      if (sx < -60 || sx > width + 60 || sy < -30 || sy > height + 30) {
        if (entry.lastOpacity !== '0') {
          entry.lastOpacity = '0';
          entry.node.style.opacity = '0';
        }
        continue;
      }

      const slot = this.labelSlotPool[activeCount];
      slot.idx = i;
      slot.sx = sx;
      slot.sy = sy;
      slot.pinned = hideNonWinners && r.slot.isWinner;
      slot.priority = r.currentX + (r.slot.isWinner && hideNonWinners ? 1000 : 0);
      this.labelSortIndices[activeCount] = activeCount;
      activeCount++;
    }

    // Insertion sort on pooled indices (zero allocations, fast for <= 100 racers)
    for (let i = 1; i < activeCount; i++) {
      const curIdx = this.labelSortIndices[i];
      const cur = this.labelSlotPool[curIdx];
      let j = i - 1;
      while (j >= 0) {
        const prev = this.labelSlotPool[this.labelSortIndices[j]];
        const prevWins = prev.pinned && !cur.pinned;
        const curWins = cur.pinned && !prev.pinned;
        if (prevWins || (!curWins && prev.priority >= cur.priority)) break;
        this.labelSortIndices[j + 1] = this.labelSortIndices[j];
        j--;
      }
      this.labelSortIndices[j + 1] = curIdx;
    }

    this.labelPlacedPool.length = 0;
    const step = labelH + 4;
    const offsets = [0, -step, step, -step * 2, step * 2, -step * 3];

    for (let s = 0; s < activeCount; s++) {
      const cand = this.labelSlotPool[this.labelSortIndices[s]];
      const entry = this.labelCache[cand.idx];
      const r = this.racers[cand.idx];

      if (this.labelPlacedPool.length >= maxVisible && !cand.pinned) {
        if (entry.lastOpacity !== '0') {
          entry.lastOpacity = '0';
          entry.node.style.opacity = '0';
        }
        continue;
      }

      const x = Math.max(minX, Math.min(maxX, cand.sx));
      let y = Math.max(minY, Math.min(maxY, cand.sy));
      let fits = false;

      for (let k = 0; k < offsets.length; k++) {
        const testY = y + offsets[k];
        if (testY < minY || testY > maxY) continue;
        let overlaps = false;
        for (let p = 0; p < this.labelPlacedPool.length; p++) {
          const other = this.labelPlacedPool[p];
          if (Math.abs(x - other.x) < labelW && Math.abs(testY - other.y) < labelH + 2) {
            overlaps = true;
            break;
          }
        }
        if (!overlaps) {
          y = testY;
          fits = true;
          break;
        }
      }

      if (!fits && !cand.pinned) {
        if (entry.lastOpacity !== '0') {
          entry.lastOpacity = '0';
          entry.node.style.opacity = '0';
        }
        continue;
      }

      this.labelPlacedPool.push({ x, y });

      const nextOpacity = '1';
      const nextBorder = cand.pinned ? '#f7d560' : r.slot.colorHex;
      const nextZ = String(maxVisible + 5 - s);
      const qx = Math.round(x * 2) * 0.5;
      const qy = Math.round((cand.pinned ? y - 10 : y) * 2) * 0.5;
      const nextTransform = cand.pinned
        ? `translate3d(${qx}px, ${qy}px, 0) translate(-50%, -100%) scale(1.16)`
        : `translate3d(${qx}px, ${qy}px, 0) translate(-50%, -100%)`;

      if (entry.lastOpacity !== nextOpacity) {
        entry.lastOpacity = nextOpacity;
        entry.node.style.opacity = nextOpacity;
      }
      if (entry.lastBorder !== nextBorder) {
        entry.lastBorder = nextBorder;
        entry.node.style.borderColor = nextBorder;
      }
      if (entry.lastZIndex !== nextZ) {
        entry.lastZIndex = nextZ;
        entry.node.style.zIndex = nextZ;
      }
      if (entry.lastTransform !== nextTransform) {
        entry.lastTransform = nextTransform;
        entry.node.style.transform = nextTransform;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('orientationchange', this.handleOrientationChange);
    window.visualViewport?.removeEventListener('resize', this.handleViewportResize);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (typeof window !== 'undefined') {
      const win = window as Window & { __LRBR_PERF__?: () => RacePerfSnapshot };
      delete win.__LRBR_PERF__;
    }

    if (this.labelsLayer) {
      this.labelsLayer.innerHTML = '';
    }
    this.labelCache = [];
    this.labelSlotPool = [];
    this.labelPlacedPool = [];
    this.labelSortIndices = [];

    if (this.world) this.world.dispose();
    while (this.racersGroup.children.length > 0) {
      const child = this.racersGroup.children[0];
      disposeObjectSafely(child);
      this.racersGroup.remove(child);
    }
    this.clearConfetti();
    this.clearWinnerHalo();
    if (this.trailPoints) this.scene.remove(this.trailPoints);
    this.trailGeo?.dispose();
    this.trailMat?.dispose();
    this.trailSprite?.dispose();
    this.shadowTex.dispose();
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
