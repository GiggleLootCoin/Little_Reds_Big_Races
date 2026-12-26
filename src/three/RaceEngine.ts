import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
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
  onLoadProgress?: (percent: number, stage: string) => void;
  onError?: (message: string) => void;
  onQualityResolved?: (resolved: Exclude<QualityTier, 'auto'>) => void;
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
  private labelNodes: HTMLDivElement[] = [];

  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private shadowTex: THREE.CanvasTexture;
  private isSoftwareGl: boolean;
  private isMobileGpu: boolean;
  private requestedQuality: QualityTier = 'auto';
  private resolvedQuality: Exclude<QualityTier, 'auto'> = 'high';
  private maxAnisotropy: number;

  private world: WorldHandles | null = null;
  private racersGroup: THREE.Group = new THREE.Group();
  private racers: RacerSimState[] = [];
  private confettiGroup: THREE.Group = new THREE.Group();
  private confetti: ConfettiPiece[] = [];
  private confettiGeos: THREE.BufferGeometry[] = [];
  private winnerHalo: THREE.Mesh | null = null;
  private winnerBeam: THREE.Mesh | null = null;

  // Pooled zero-GC racer trail particle system
  private trailPoints: THREE.Points | null = null;
  private trailPos: Float32Array;
  private trailVel: Float32Array;
  private trailLife: Float32Array;
  private trailCursor = 0;
  private trailMax: number;
  private trailSprite: THREE.CanvasTexture;
  private trailMat: THREE.PointsMaterial;
  private trailEmitAccum = 0;

  private currentEvent: RaceEventDef;
  private phase: RacePhase = 'title';
  private cameraMode: CameraMode = 'broadcast';
  private lightingMode: LightingMode = 'auto';
  private durationSec = 30;
  private totalLaps = 2;
  private lastLapNumber = 1;
  private currentLapProgress = 0;
  private elapsedRaceSec = 0;
  private countdownElapsed = 0;
  private lastCountdownShown = 4;
  private lastFinalTick = -1;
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
  private worldLoadSeq = 0;
  private pageHidden = false;
  private lastPackFocusX = TRACK_START_X;
  private frameCounter = 0;
  private _dampedTarget = new THREE.Vector3(TRACK_START_X + 12, 1.4, 0);
  private _smoothedDt = 1 / 60;
  private viewportW = 1;
  private viewportH = 1;
  private labelSortIdx: number[] = [];
  private labelLastState: Array<{ vis: boolean; x: number; y: number; win: boolean }> = [];
  private labelLayerVis = false;

  constructor(
    container: HTMLElement,
    initialEvent: RaceEventDef,
    initialSlots: RacerSlot[],
    callbacks: RaceEngineCallbacks,
    initialLightingMode: LightingMode = 'auto',
    initialQualityTier: QualityTier = 'auto'
  ) {
    this.container = container;
    this.currentEvent = initialEvent;
    this.callbacks = callbacks;
    this.lightingMode = initialLightingMode;
    this.requestedQuality = initialQualityTier;

    this.callbacks.onLoadProgress?.(14, 'Initializing 3D graphics engine');

    this.renderer = new THREE.WebGLRenderer({
      antialias: !(typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)),
      powerPreference: 'high-performance',
    });
    const gl = this.renderer.getContext();
    let gpuName = '';
    try {
      if (gl && typeof gl.getParameter === 'function') {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        gpuName = String(gl.getParameter(param) || '');
      }
    } catch {
      gpuName = '';
    }
    this.isSoftwareGl = !gl || /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpuName);
    this.isMobileGpu =
      /PowerVR|Mali-|Adreno|Apple GPU|Android/i.test(gpuName) ||
      (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));
    this.resolvedQuality = this.computeResolvedQuality(this.requestedQuality, gpuName);
    this.callbacks.onQualityResolved?.(this.resolvedQuality);

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    const pr = this.getTargetPixelRatio();
    this.renderer.setPixelRatio(pr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.resolvedQuality !== 'performance';
    this.renderer.shadowMap.type = this.resolvedQuality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.renderer.info.autoReset = true;
    this.renderer.sortObjects = true;
    const capsMaxAniso = Math.max(1, this.renderer.capabilities.getMaxAnisotropy());
    this.maxAnisotropy = this.resolvedQuality === 'performance' ? Math.min(2, capsMaxAniso) : this.resolvedQuality === 'balanced' ? Math.min(4, capsMaxAniso) : capsMaxAniso;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    // PMREM shader compilation is expensive on entry-level mobile GPUs.
    // Performance tier uses the scene's direct lighting and skips environment-map baking.
    if (this.resolvedQuality !== 'performance') {
      this.pmremGenerator.compileEquirectangularShader();
    }
    this.scene.environmentIntensity = 0.98;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.2, 650);
    this.camera.position.set(-14, 9.5, 16);
    this.camera.lookAt(8, 1.5, 0);

    this.shadowTex = createContactShadowTexture();
    this.trailSprite = createParticleSpriteTexture('soft');
    this.trailMax = this.isSoftwareGl ? 90 : 280;
    this.trailPos = new Float32Array(this.trailMax * 3);
    this.trailVel = new Float32Array(this.trailMax * 3);
    this.trailLife = new Float32Array(this.trailMax);
    for (let i = 0; i < this.trailMax; i++) {
      this.trailPos[i * 3 + 1] = -999; // parked hidden below track
    }
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3));
    this.trailMat = new THREE.PointsMaterial({
      map: this.trailSprite,
      color: '#ffffff',
      size: 0.4,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(trailGeo, this.trailMat);
    this.trailPoints.visible = false;
    this.trailPoints.frustumCulled = false;

    this.scene.add(this.racersGroup);
    this.scene.add(this.confettiGroup);
    this.scene.add(this.trailPoints);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);
    window.addEventListener('orientationchange', this.handleOrientationChange, false);
    window.visualViewport?.addEventListener('resize', this.handleViewportResize, false);
    document.addEventListener('visibilitychange', this.handleVisibilityChange, false);

    this.callbacks.onLoadProgress?.(36, 'Building track and stadium scenery');
    this.rebuildScene(initialEvent, initialSlots);

    this.callbacks.onLoadProgress?.(82, 'Preparing lighting and shaders');
    this.configureComposerForTier(width, height);

    // Drain any non-fatal GL flag created during extension probing so initial shaders validate cleanly
    if (gl && !gl.isContextLost()) {
      while (gl.getError() !== gl.NO_ERROR) {
        // intentionally drain
      }
    }

    // Paint the first real frame before announcing 100% ready
    requestAnimationFrame(() => {
      if (this.disposed) return;
      this.handleResize();
      this.callbacks.onLoadProgress?.(100, 'Ready to race');
    });
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private computeResolvedQuality(requested: QualityTier, gpuName = ''): Exclude<QualityTier, 'auto'> {
    if (this.isSoftwareGl) return 'performance';
    if (requested !== 'auto') return requested;

    const lowerGpu = gpuName.toLowerCase();
    // PowerVR GE8320 (Samsung Galaxy A12) and similar entry-level mobile GPUs benefit hugely from performance mode.
    const isBudgetMobileGpu = /powervr|ge8320|mali-t|mali-4|mali-g3|mali-g5[12]|adreno\s*[345]\d\d|adreno\s*61[0-5]/i.test(lowerGpu);
    const devMem = typeof navigator !== 'undefined' ? (navigator as Navigator & { deviceMemory?: number }).deviceMemory : undefined;
    const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined;
    const isSmallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth, window.innerHeight) < 768;

    // Prioritize immediate input response and stable frame pacing on entry-level phones.
    // Detailed event artwork remains intact while expensive real-time rendering is reduced.
    if (isBudgetMobileGpu || (typeof devMem === 'number' && devMem <= 4)) {
      return 'performance';
    }
    if (this.isMobileGpu || isSmallScreen || (typeof cores === 'number' && cores <= 4)) {
      return 'balanced';
    }
    return 'high';
  }

  private getTargetPixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    // Keep entry-level Android rendering crisp instead of dropping to a visibly soft 1x canvas.
    // A modest 1.15x supersample improves edge/textured detail while avoiding the cost of full device DPR.
    if (this.resolvedQuality === 'performance') return Math.min(dpr, 1);
    if (this.resolvedQuality === 'balanced') return Math.min(dpr, 1.25);
    return Math.min(dpr, 2);
  }

  private disposeComposer(): void {
    if (this.bloomPass) {
      this.bloomPass.dispose();
      this.bloomPass = null;
    }
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
  }

  private configureComposerForTier(width: number, height: number): void {
    this.disposeComposer();
    const gl = this.renderer.getContext();
    // Skip EffectComposer / HalfFloatType / SMAAPass on performance/balanced/mobile GPUs (PowerVR GE8320 stability & FPS)
    if (this.isSoftwareGl || this.resolvedQuality !== 'high' || this.isMobileGpu || !gl || gl.isContextLost()) {
      return;
    }
    const hasHalfFloatRT =
      this.renderer.capabilities.isWebGL2 &&
      Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (!hasHalfFloatRT) return;

    try {
      const pr = this.renderer.getPixelRatio();
      const maxSamples = this.renderer.capabilities.maxSamples ?? 0;
      const totalPhysicalPixels = width * height * pr * pr;
      const safeSamples = totalPhysicalPixels > 2_200_000 ? 0 : maxSamples >= 2 ? 2 : 0;
      const msaaRT = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
        samples: safeSamples,
      });
      // Probe framebuffer completeness before attaching EffectComposer so invalid RTs never poison GL state
      this.renderer.setRenderTarget(msaaRT);
      const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      this.renderer.setRenderTarget(null);
      if (fbStatus !== gl.FRAMEBUFFER_COMPLETE) {
        msaaRT.dispose();
        throw new Error(`Incomplete HalfFloat framebuffer (0x${fbStatus.toString(16)})`);
      }

      const composer = new EffectComposer(this.renderer, msaaRT);
      composer.setPixelRatio(pr);
      composer.setSize(width, height);
      composer.addPass(new RenderPass(this.scene, this.camera));
      const bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.48, 0.86);
      this.bloomPass = bloomPass;
      composer.addPass(bloomPass);
      composer.addPass(new SMAAPass());
      composer.addPass(new OutputPass());
      this.composer = composer;
    } catch (err) {
      console.warn('Post-processing disabled, falling back to direct render:', err);
      this.renderer.setRenderTarget(null);
      if (this.bloomPass) {
        this.bloomPass.dispose();
        this.bloomPass = null;
      }
      this.composer = null;
    }
  }

  public setQualityTier(tier: QualityTier): void {
    const prevResolved = this.resolvedQuality;
    this.requestedQuality = tier;
    let gpuName = '';
    try {
      const gl = this.renderer.getContext();
      if (gl && typeof gl.getParameter === 'function') {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        gpuName = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
      }
    } catch {
      gpuName = '';
    }
    this.resolvedQuality = this.computeResolvedQuality(tier, gpuName);
    this.callbacks.onQualityResolved?.(this.resolvedQuality);
    if (this.resolvedQuality === prevResolved) return;

    const capsMaxAniso = Math.max(1, this.renderer.capabilities.getMaxAnisotropy());
    this.maxAnisotropy =
      this.resolvedQuality === 'performance'
        ? Math.min(2, capsMaxAniso)
        : this.resolvedQuality === 'balanced'
        ? Math.min(4, capsMaxAniso)
        : capsMaxAniso;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.resolvedQuality !== 'performance';
    this.renderer.shadowMap.type = this.resolvedQuality === 'high' ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    this.handleResize();
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.configureComposerForTier(width, height);

    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;
    const nextWorld = buildRaceWorld(
      this.scene,
      this.currentEvent,
      Math.max(2, this.racers.length),
      this.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.resolvedQuality
    );
    const previousWorld = this.world;
    this.world = nextWorld;
    previousWorld?.dispose();
    this.applyWorldEnvironment(isStale);
  }

  public attachLabelsLayer(el: HTMLElement | null): void {
    this.labelsLayer = el;
    this.rebuildLabelNodes();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private handleContextRestored = (): void => {
    this.handleResize();
    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;
    this.applyWorldEnvironment(isStale);
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.configureComposerForTier(width, height);
    this.renderer.shadowMap.needsUpdate = true;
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
    }
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.viewportW = width;
    this.viewportH = height;
    const pr = this.getTargetPixelRatio();
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(width, height);
    }
  }

  public setPhase(phase: RacePhase): void {
    this.phase = phase;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public setDuration(sec: number): void {
    this.durationSec = Math.max(5, Math.min(7200, Math.round(sec)));
    this.totalLaps = this.durationSec <= 24 ? 1 : Math.max(2, Math.round(this.durationSec / 15));
  }

  private applyWorldEnvironment(isStale: () => boolean): void {
    if (!this.world) return;
    // On entry-level phones, baking a PMREM from the sky texture stalls the main thread
    // during every event change. Direct lights already provide the performance-tier look.
    if (this.resolvedQuality === 'performance' || this.isSoftwareGl) {
      this.scene.environment = null;
      this.scene.environmentIntensity = 0;
      this.renderer.toneMappingExposure = this.world.isNight ? 1.2 : 1.14;
      return;
    }
    const gl = this.renderer.getContext();
    if (gl && !gl.isContextLost()) {
      const prev = this.envRenderTarget;
      try {
        const nextEnv = this.pmremGenerator.fromEquirectangular(this.world.skyTexture);
        this.renderer.setRenderTarget(null);
        this.envRenderTarget = nextEnv;
        this.scene.environment = nextEnv.texture;
        if (prev) prev.dispose();
      } catch {
        this.renderer.setRenderTarget(null);
        // RoomEnvironment fallback guarantees realistic IBL reflections even offline or on quirky mobile drivers
        try {
          const room = new RoomEnvironment();
          const fallbackEnv = this.pmremGenerator.fromScene(room, 0.04);
          this.renderer.setRenderTarget(null);
          this.envRenderTarget = fallbackEnv;
          this.scene.environment = fallbackEnv.texture;
          if (prev) prev.dispose();
        } catch {
          this.renderer.setRenderTarget(null);
        }
      }
    }
    this.scene.environmentIntensity = this.world.isNight ? 0.94 : 1.06;
    this.renderer.toneMappingExposure = this.world.isNight ? 1.2 : 1.14;

    const profile = getWorldAssetProfile(this.currentEvent.id);
    const activeWorld = this.world;
    // Defer optional glTF props & HDRI upgrade briefly so the initial 3D frame paints immediately
    window.setTimeout(() => {
      if (isStale() || !this.world || this.world !== activeWorld) return;
      void activeWorld.hydrateAssets(isStale).catch(() => {});

      // Upgrade environment lighting with real PolyHaven HDRI on high/balanced tiers (keep performance tier light)
      if (!this.isSoftwareGl && this.resolvedQuality !== 'performance') {
        void assetManager.loadHdri(this.renderer, profile.hdri, this.pmremGenerator).then((rt) => {
          if (!rt || isStale() || !this.world || this.world !== activeWorld) return;
          const prevOwned = this.envRenderTarget;
          this.envRenderTarget = null;
          this.scene.environment = rt.texture;
          this.scene.environmentIntensity = this.world.isNight
            ? Math.min(0.96, Math.max(0.76, profile.envIntensity * 1.32))
            : Math.min(1.12, Math.max(0.88, profile.envIntensity * 1.38));
          if (prevOwned) prevOwned.dispose();
        }).catch(() => {});
      }
    }, 180);
  }

  public setLightingMode(mode: LightingMode): void {
    if (this.lightingMode === mode) return;
    this.lightingMode = mode;
    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;
    // Build the replacement first. If a track build fails, keep the currently visible world alive.
    const nextWorld = buildRaceWorld(
      this.scene,
      this.currentEvent,
      Math.max(2, this.racers.length),
      this.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.resolvedQuality
    );
    const previousWorld = this.world;
    this.world = nextWorld;
    previousWorld?.dispose();
    this.applyWorldEnvironment(isStale);
  }

  public rebuildScene(event: RaceEventDef, slots: RacerSlot[]): void {
    this.clearConfetti();
    const seq = ++this.worldLoadSeq;
    const isStale = () => this.disposed || seq !== this.worldLoadSeq;

    // Keep the old track on screen until the replacement has been constructed successfully.
    const nextWorld = buildRaceWorld(
      this.scene,
      event,
      slots.length,
      this.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.resolvedQuality
    );
    const previousWorld = this.world;
    this.currentEvent = event;
    this.world = nextWorld;
    previousWorld?.dispose();
    this.applyWorldEnvironment(isStale);
    this.trailMat.color.set(
      event.id === 'duck' ? '#c8f4ff'
      : event.id === 'polarbear' ? '#d8f6ff'
      : event.id === 'gingerbread' || event.id === 'cake' ? '#fff0d6'
      : event.id === 'unicorn' || event.id === 'candy' ? '#ffc4ee'
      : event.id === 'car' ? '#ffd280'
      : event.id === 'donkey' ? '#e8c496'
      : event.id === 'gifts' || event.id === 'tree' || event.id === 'nutcracker' ? '#ffe08a'
      : '#eef6ff'
    );
    this.resetTrailPool();
    this.rebuildRacers(slots);
    this.resetCameraImmediate();
    // Do not synchronously precompile the entire scene here. On mobile GPUs this
    // blocks the main thread while every material/shader variant is compiled.
    // Three.js compiles materials incrementally as visible objects are first rendered,
    // allowing the loading screen and controls to remain responsive.
  }

  private placeRacerAtTrack(r: RacerSimState): void {
    getTrackProfile(this.currentEvent.id, r.currentX, _trackSample);
    r.rig.root.position.set(
      r.currentX,
      _trackSample.y + r.laneZ * Math.sin(_trackSample.bank),
      _trackSample.z + r.laneZ * Math.cos(_trackSample.bank)
    );
    r.rig.root.rotation.order = 'YXZ';
    r.rig.root.rotation.set(_trackSample.bank, _trackSample.yaw, _trackSample.pitch);
  }

  private resetTrailPool(): void {
    for (let i = 0; i < this.trailMax; i++) {
      this.trailLife[i] = 0;
      this.trailPos[i * 3 + 1] = -999;
    }
    if (this.trailPoints) {
      (this.trailPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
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
    const cols = Math.min(count, 22);
    const halfWidth = computeTrackHalfWidth(count) - 0.9;
    const step = cols === 1 ? 0 : (halfWidth * 2) / (cols - 1);

    for (let i = 0; i < slots.length; i++) {
      const slot = slots[i];
      const row = Math.floor(i / cols);
      const col = i % cols;
      const laneZBase = cols === 1 ? 0 : -halfWidth + col * step;
      const rowZShift = row % 2 === 1 && cols > 1 ? step * 0.25 : 0;
      const laneZ = Math.max(-halfWidth, Math.min(halfWidth, laneZBase + rowZShift));
      const startX = TRACK_START_X - 1.1 - row * 1.95;

      const rig = createRacerRig(
        this.currentEvent.id,
        slot.colorHex,
        slot.secondaryColorHex,
        this.shadowTex,
        Math.min(count, 28),
        i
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
    this.labelNodes = [];

    const dense = this.racers.length > 18;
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
      el.style.gap = dense ? '5px' : '6px';
      el.style.padding = dense ? '2px 6px' : '3px 8px';
      el.style.borderRadius = '8px';
      el.style.background = 'rgba(9, 13, 22, 0.94)';
      el.style.border = `1.5px solid ${r.slot.colorHex}`;
      el.style.color = '#fffaf0';
      el.style.fontFamily = '"Outfit", "Plus Jakarta Sans", system-ui, sans-serif';
      el.style.fontSize = dense ? '10.5px' : '12px';
      el.style.fontWeight = '700';
      el.style.letterSpacing = '0.015em';
      el.style.lineHeight = '1.2';
      el.style.textShadow = '0 1px 2px rgba(0,0,0,0.9)';
      el.style.boxShadow = '0 4px 14px rgba(0,0,0,0.62)';

      const num = document.createElement('span');
      num.textContent = String(r.slot.displayNumber);
      num.style.display = 'inline-block';
      num.style.minWidth = '16px';
      num.style.textAlign = 'center';
      num.style.fontFamily = '"JetBrains Mono", monospace';
      num.style.fontVariantNumeric = 'tabular-nums';
      num.style.fontSize = dense ? '9.5px' : '10.5px';
      num.style.fontWeight = '700';
      num.style.padding = '1px 4px';
      num.style.borderRadius = '4px';
      num.style.background = r.slot.colorHex;
      num.style.color = '#ffffff';
      num.style.textShadow = '0 1px 2px rgba(0,0,0,0.5)';

      const name = document.createElement('span');
      name.textContent = r.slot.name;
      name.style.maxWidth = dense ? '82px' : '116px';
      name.style.overflow = 'hidden';
      name.style.textOverflow = 'ellipsis';

      el.appendChild(num);
      el.appendChild(name);
      this.labelsLayer.appendChild(el);
      this.labelNodes.push(el);
    }
    this.labelSortIdx = this.racers.map((_, idx) => idx);
    this.labelLastState = this.racers.map(() => ({ vis: false, x: -9999, y: -9999, win: false }));
    this.labelLayerVis = false;
    this.labelsLayer.style.opacity = '0';
  }

  /**
   * Starts a fresh race using a cryptographically selected winner completely
   * independent of visual speed, lane number, or name length.
   */
  public startRace(slots: RacerSlot[], poolSize: number, durationSec: number, skipCountdown = false): void {
    this.durationSec = Math.max(5, Math.min(7200, Math.round(durationSec)));
    this.totalLaps = this.durationSec <= 24 ? 1 : Math.max(2, Math.round(this.durationSec / 15));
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

    this.rebuildRacers(updatedSlots);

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
  }

  private resetCameraImmediate(): void {
    const hw = this.world?.trackHalfWidth ?? 10;
    getTrackProfile(this.currentEvent.id, TRACK_START_X + 9.5, _trackSample);
    this.camera.position.set(
      -14,
      _trackSample.y + Math.min(18, 7.5 + hw * 0.45),
      _trackSample.z + Math.min(28, 12 + hw * 0.85)
    );
    this._dampedTarget.set(14, _trackSample.y + 1.4, _trackSample.z);
    this.camera.lookAt(this._dampedTarget);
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

    // Mixed metallic ribbons & bright tumbling confetti burst scaled by quality tier
    const count =
      this.isSoftwareGl || this.resolvedQuality === 'performance'
        ? 64
        : this.resolvedQuality === 'balanced'
        ? 112
        : 180;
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

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || gl.isContextLost() || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || gl.isContextLost()) {
        if (sync && !gl.isContextLost()) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick(): void {
    if (this.disposed) return;

    const gl = this.renderer.getContext();
    if (this.pageHidden || !gl || gl.isContextLost()) {
      this.lastFrameMs = performance.now();
      this.scheduleNextFrame();
      return;
    }

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const clampedDt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this._smoothedDt = THREE.MathUtils.lerp(this._smoothedDt, clampedDt, 0.28);
    const dt = this._smoothedDt;
    this.globalClock += dt;

    // 1. Update living world animations & ambient particles (passing-racer crowd wave follows pack!)
    this.frameCounter++;
    if (this.world) {
      this.world.update(this.globalClock, dt, this.lastPackFocusX);

      const posAttr = this.world.ambientParticles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const vel = this.world.particleVelocities;
      const b = this.world.particleBounds;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += vel[i] * dt;
        arr[i + 1] += vel[i + 1] * dt;
        arr[i + 2] += vel[i + 2] * dt;
        if (arr[i + 1] < 0) arr[i + 1] = b.maxY;
        if (arr[i + 1] > b.maxY) arr[i + 1] = 0.2;
        if (arr[i] < b.minX) arr[i] = b.maxX;
        if (arr[i] > b.maxX) arr[i] = b.minX;
      }
      posAttr.needsUpdate = true;

      // Subtle animated water scroll for Duck Derby
      if (this.currentEvent.id === 'duck') {
        this.world.trackTexture.offset.x -= dt * 0.14;
      }
    }

    // 1b. Racer mist/dust trail disabled to keep track and racers crystal clear with zero haze
    if (this.trailPoints && this.trailPoints.visible) {
      this.trailPoints.visible = false;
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
      this.countdownElapsed += dt;
      const remain = 2.6 - this.countdownElapsed;
      const shown = remain > 1.75 ? 3 : remain > 0.9 ? 2 : remain > 0.05 ? 1 : 0;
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
      this.elapsedRaceSec += dt;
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
        // Hard physical stop clamp every single frame so racers NEVER cross past the trophy gantry
        r.currentX = Math.min(rawX, r.slot.isWinner ? stopLineX : runnerStopX);
        this.placeRacerAtTrack(r);

        // Always animate at lively full race stride velocity (never slow motion on long races!)
        const naturalLapSpeed = Math.max(1.05, Math.min(1.65, 16 / Math.max(8, lapLenSec)));
        const finishEase = isFinalLap ? 1 - smoothstep(0.94, 1.0, lapProgress) * 0.72 : 1.0;
        const instSpeed = crossedNewLap
          ? naturalLapSpeed
          : Math.max(0.85 * finishEase, Math.min(1.75, Math.max(naturalLapSpeed * 0.9, ((r.currentX - r.prevX) / Math.max(dt, 0.001)) / 5.4)));
        const shouldAnimateRig =
          this.resolvedQuality !== 'performance' ||
          this.racers.length <= 28 ||
          r.slot.isWinner ||
          Math.abs(r.currentX - this.lastPackFocusX) < 16 ||
          (this.frameCounter + (r.slot.laneIndex % 2)) % 2 === 0;
        if (shouldAnimateRig) {
          animateRacerRig(r.rig, this.currentEvent.id, this.globalClock, instSpeed, false);
        }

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

      if (nowMs - this.lastUiEmitMs > 100 || progress >= 1) {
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
      // Smooth continuous back-and-forth showcase glide along the decorated track — zero visible teleport wraps!
      const t = this.globalClock;
      const packCenter = TRACK_START_X + 34 + Math.sin(t * 0.2) * 20;
      for (let i = 0; i < this.racers.length; i++) {
        const r = this.racers[i];
        r.prevX = r.currentX;
        const offset = Math.sin(t * 0.62 + i * 1.45) * 4.2 + ((i % 4) - 1.5) * 2.15;
        r.currentX = Math.max(TRACK_START_X + 4, Math.min(TRACK_FINISH_X - 4, packCenter + offset));
        this.placeRacerAtTrack(r);
        animateRacerRig(r.rig, this.currentEvent.id, t, 1.32 + Math.sin(t * 0.7 + i) * 0.14, false);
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
        animateRacerRig(r.rig, this.currentEvent.id, this.globalClock, 0, isCeleb);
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

    // 5. Update dynamic camera with silky exponential damping
    this.updateCamera(dt, leadX, avgX, leaderRacer, winnerRacer);

    // 6. Keep directional key-light shadow frustum & spectator cheer wave centered near the pack
    const focusX = this.phase === 'finished' && winnerRacer ? winnerRacer.currentX : leadX;
    this.lastPackFocusX = focusX;
    if (this.world) {
      getTrackProfile(this.currentEvent.id, focusX, _trackSample);
      const smSize = Math.max(256, this.world.keyLight.shadow.mapSize.width || 1024);
      const texelSize = 44 / smSize;
      const snappedX = Math.round(focusX / texelSize) * texelSize;
      this.world.keyLight.position.x = snappedX + 12;
      this.world.keyLight.target.position.set(snappedX, _trackSample.y, _trackSample.z);
      this.world.keyLight.target.updateMatrixWorld();
    }

    if (this.composer) {
      try {
        this.composer.render();
      } catch (err) {
        console.warn('Post-processing render failed, switching to direct render:', err);
        this.composer = null;
        this.renderer.render(this.scene, this.camera);
      }
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.updateLabelProjections();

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
      aspect < 0.65 ? 0.88
      : aspect < 0.95 ? THREE.MathUtils.lerp(0.88, 0.78, (aspect - 0.65) / 0.3)
      : aspect > 2.0 ? 0.86
      : 0.9;
    const fovOffset = aspect < 0.7 ? 2 : aspect > 2.15 ? -4 : 0;
    let targetFov = 48 + fovOffset;

    if (this.phase === 'title') {
      // Sweeping front-3/4 cinematic showcase dolly gliding AHEAD & beside racers so every face, eye, smile & hand shines!
      const t = this.globalClock;
      const focusX = TRACK_START_X + 26 + Math.sin(t * 0.22) * 18;
      getTrackProfile(this.currentEvent.id, focusX + 4, _trackSample);
      const camLift = _trackSample.y + 4.4 + hw * 0.16 + Math.sin(t * 0.34) * 1.35;
      const camDist = _trackSample.z + (hw * 0.58 + 7.6) * portraitZoom + Math.cos(t * 0.26) * 1.8;
      const camLead = 7.6 + Math.sin(t * 0.24) * 4.4;
      _camPos.set(focusX + camLead, camLift, camDist);
      _camTarget.set(focusX + 1.2, _trackSample.y + 1.45, _trackSample.z - 0.2 + Math.sin(t * 0.2) * 0.7);
      targetFov = 46;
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
      // Dramatic front-3/4 starting-line framing so racers' eager faces & outfits greet you right away!
      getTrackProfile(this.currentEvent.id, TRACK_START_X + 6.5, _trackSample);
      _camPos.set(
        TRACK_START_X + 12.2,
        _trackSample.y + Math.min(13.5, 5.2 + hw * 0.32),
        _trackSample.z + Math.min(28, (9.4 + hw * 0.76) * portraitZoom)
      );
      _camTarget.set(TRACK_START_X + 1.5, _trackSample.y + 1.3, _trackSample.z);
      targetFov = 46;
    } else if (this.cameraMode === 'drone') {
      const focusX = (leadX + avgX) * 0.5;
      getTrackProfile(this.currentEvent.id, focusX + 3, _trackSample);
      _camPos.set(focusX + 4.5, _trackSample.y + Math.max(18.5, hw * 1.82 * portraitZoom), _trackSample.z + Math.max(12.5, hw * 0.8));
      _camTarget.set(focusX + 1.2, _trackSample.y + 0.65, _trackSample.z);
      targetFov = 49;
    } else if (this.cameraMode === 'side') {
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.58);
      getTrackProfile(this.currentEvent.id, focusX + 2.5, _trackSample);
      _camPos.set(focusX + 5.6, _trackSample.y + Math.min(10.5, 4.0 + hw * 0.24), _trackSample.z + Math.max(11.5, hw * 1.24 * portraitZoom));
      _camTarget.set(focusX + 0.4, _trackSample.y + 1.25, _trackSample.z);
      targetFov = 45;
    } else if (this.cameraMode === 'hero' && leaderRacer) {
      // Dynamic front-3/4 lead camera looking slightly back at the leader's expressive face & chasing pack!
      getTrackProfile(this.currentEvent.id, leaderRacer.currentX, _trackSample);
      const leadY = _trackSample.y + leaderRacer.laneZ * Math.sin(_trackSample.bank);
      const leadZ = _trackSample.z + leaderRacer.laneZ * Math.cos(_trackSample.bank);
      _camPos.set(leaderRacer.currentX + 7.2, leadY + 3.2, leadZ + 6.8 * portraitZoom);
      _camTarget.set(leaderRacer.currentX - 1.2, leadY + 1.28, _trackSample.z + leaderRacer.laneZ * 0.52);
      targetFov = 48.5;
    } else {
      // Broadcast mode: heroic side-3/4 angle slightly ahead of the pack so faces, hands & crowd stay front and center!
      const prog = this.currentLapProgress;
      const isFinalLap = this.lastLapNumber === this.totalLaps;
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.66);
      getTrackProfile(this.currentEvent.id, focusX + 2.5, _trackSample);
      const finishPull = isFinalLap ? smoothstep(0.70, 1.0, prog) : 0;
      const camX = THREE.MathUtils.lerp(focusX + 6.4, TRACK_FINISH_X + 7.2, finishPull * 0.52);
      const camY = _trackSample.y + THREE.MathUtils.lerp(Math.min(10.5, 4.35 + hw * 0.25), 4.1 + hw * 0.18, finishPull);
      const camZ =
        _trackSample.z +
        THREE.MathUtils.lerp(
          Math.min(18, (6.2 + hw * 0.48) * portraitZoom),
          Math.min(16, (5.8 + hw * 0.44) * portraitZoom),
          finishPull
        );
      _camPos.set(camX, camY, camZ);
      _camTarget.set(focusX + 4.4 - finishPull * 2.1, _trackSample.y + 1.2, _trackSample.z);
      targetFov = 48 + Math.sin(Math.PI * prog) * 2.5;
    }

    const dampLambda = this.phase === 'title' ? 2.4 : 4.5;
    const targetLambda = this.phase === 'title' ? 3.2 : 6.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, dampLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, dampLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, dampLambda, dt);
    this._dampedTarget.x = THREE.MathUtils.damp(this._dampedTarget.x, _camTarget.x, targetLambda, dt);
    this._dampedTarget.y = THREE.MathUtils.damp(this._dampedTarget.y, _camTarget.y, targetLambda, dt);
    this._dampedTarget.z = THREE.MathUtils.damp(this._dampedTarget.z, _camTarget.z, targetLambda, dt);
    const dampedFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 3.2, dt);
    if (Math.abs(dampedFov - this.camera.fov) > 0.015) {
      this.camera.fov = dampedFov;
      this.camera.updateProjectionMatrix();
    }
    this.camera.lookAt(this._dampedTarget);
  }

  private updateLabelProjections(): void {
    if (!this.labelsLayer || this.labelNodes.length !== this.racers.length) return;
    const width = this.viewportW;
    const height = this.viewportH;
    if (width <= 1 || height <= 1) return;

    const showLabels = this.phase !== 'title';
    if (showLabels !== this.labelLayerVis) {
      this.labelLayerVis = showLabels;
      this.labelsLayer.style.opacity = showLabels ? '1' : '0';
    }
    if (!showLabels) return;

    const hideNonWinners = this.phase === 'finished';
    const isHugePack = this.racers.length > 26;
    let cutoffX = -Infinity;
    if (isHugePack && !hideNonWinners) {
      if (this.labelSortIdx.length !== this.racers.length) {
        this.labelSortIdx = this.racers.map((_, idx) => idx);
      }
      const racersRef = this.racers;
      this.labelSortIdx.sort((a, b) => racersRef[b].currentX - racersRef[a].currentX);
      cutoffX = racersRef[this.labelSortIdx[Math.min(13, this.labelSortIdx.length - 1)]].currentX;
    }

    for (let i = 0; i < this.racers.length; i++) {
      const r = this.racers[i];
      const node = this.labelNodes[i];
      let last = this.labelLastState[i];
      if (!last) {
        last = { vis: false, x: -9999, y: -9999, win: false };
        this.labelLastState[i] = last;
      }

      if ((hideNonWinners && !r.slot.isWinner) || (isHugePack && !hideNonWinners && r.currentX < cutoffX)) {
        if (last.vis) {
          node.style.opacity = '0';
          last.vis = false;
        }
        continue;
      }

      _projVec.set(
        r.rig.root.position.x,
        r.rig.root.position.y + r.rig.labelAnchorY,
        r.rig.root.position.z
      );
      _projVec.project(this.camera);

      // Clip behind camera or outside viewport bounds
      if (_projVec.z > 1 || _projVec.z < -1) {
        if (last.vis) {
          node.style.opacity = '0';
          last.vis = false;
        }
        continue;
      }

      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const staggerY = this.racers.length > 14 ? (i % 3 - 1) * 14 : 0;

      if (sx < -60 || sx > width + 60 || sy < -30 || sy > height + 30) {
        if (last.vis) {
          node.style.opacity = '0';
          last.vis = false;
        }
        continue;
      }

      const isWin = hideNonWinners && r.slot.isWinner;
      const targetY = isWin ? sy - 14 : sy + staggerY;
      if (!last.vis) {
        node.style.opacity = '1';
        last.vis = true;
      }
      if (isWin !== last.win) {
        node.style.borderColor = isWin ? '#f7d560' : r.slot.colorHex;
        last.win = isWin;
      }
      if (Math.abs(sx - last.x) >= 0.35 || Math.abs(targetY - last.y) >= 0.35) {
        last.x = sx;
        last.y = targetY;
        node.style.transform = isWin
          ? `translate3d(${sx.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -100%) scale(1.18)`
          : `translate3d(${sx.toFixed(1)}px, ${targetY.toFixed(1)}px, 0) translate(-50%, -100%)`;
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

    if (this.world) this.world.dispose();
    while (this.racersGroup.children.length > 0) {
      const child = this.racersGroup.children[0];
      disposeObjectSafely(child);
      this.racersGroup.remove(child);
    }
    this.clearConfetti();
    this.clearWinnerHalo();
    if (this.trailPoints) {
      this.trailPoints.geometry.dispose();
      this.scene.remove(this.trailPoints);
      this.trailPoints = null;
    }
    this.trailMat.dispose();
    this.trailSprite.dispose();
    this.shadowTex.dispose();
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    this.pmremGenerator.dispose();
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
