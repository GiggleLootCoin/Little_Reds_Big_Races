import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  CameraMode,
  LightingMode,
  QualityTier,
  RaceDramaStyle,
  RaceEventDef,
  RacePhase,
  RacerSlot,
  RaceWinnerResult,
  ResolvedQualityProfile,
  ResolvedQualityTier,
} from '../types/race';
import { generateDrawCode, secureRandomFloat, secureRandomInt } from '../lib/random';
import { assetManager, disposeObjectSafely, getWorldAssetProfile } from './assetManager';
import { buildRaceWorld, computeTrackHalfWidth, getTrackProfile, TRACK_FINISH_X, TRACK_LENGTH, TRACK_START_X, type TrackSample, type WorldHandles } from './environments';
import { animateRacerRig, createRacerRig, type RacerRig } from './racers';
import { createContactShadowTexture, createParticleSpriteTexture } from './textures';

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
  onTimerUpdate: (remainingSec: number, progress: number, leaderName: string) => void;
  onFinalSecondTick: (sec: number) => void;
  onRaceFinished: (result: RaceWinnerResult) => void;
}

// Module-scope reusable math helpers (zero GC inside animation loop)
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _trackSample: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

const CinemaVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uDarkness: { value: 0.16 },
    uOffset: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uDarkness;
    uniform float uOffset;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - vec2(0.5)) * vec2(uOffset);
      float vig = clamp(1.0 - dot(uv, uv) * uDarkness, 0.0, 1.0);
      gl_FragColor = vec4(texel.rgb * vig, texel.a);
    }
  `,
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function resolveQualityProfile(
  tier: QualityTier,
  isSoftwareGl: boolean,
  gpuRenderer: string,
  maxAnisotropy: number
): ResolvedQualityProfile {
  let resolved: ResolvedQualityTier;
  if (tier === 'performance' || isSoftwareGl) {
    resolved = 'performance';
  } else if (tier === 'balanced' || tier === 'high') {
    resolved = tier;
  } else {
    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const cores = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
    const weakMobileGpu = /PowerVR|Mali-G31|Adreno.*(?:3\d\d|4\d\d|50\d)/i.test(gpuRenderer);
    if (weakMobileGpu || (isCoarse && cores <= 2)) {
      resolved = 'performance';
    } else if (isCoarse) {
      resolved = 'balanced';
    } else {
      resolved = 'high';
    }
  }

  if (resolved === 'performance') {
    return {
      tier: 'performance',
      useComposer: false,
      dprCap: 1.15,
      shadowMapSize: 0,
      terrainSegmentsX: 80,
      terrainSegmentsZ: 48,
      particleScale: 0.4,
      castShadowMaxLanes: 0,
      maxAnisotropy: Math.min(2, maxAnisotropy),
    };
  }
  if (resolved === 'balanced') {
    return {
      tier: 'balanced',
      useComposer: false,
      dprCap: 1.5,
      shadowMapSize: 1024,
      terrainSegmentsX: 128,
      terrainSegmentsZ: 80,
      particleScale: 0.68,
      castShadowMaxLanes: 14,
      maxAnisotropy: Math.min(4, maxAnisotropy),
    };
  }
  return {
    tier: 'high',
    useComposer: !isSoftwareGl,
    dprCap: 1.85,
    shadowMapSize: 2048,
    terrainSegmentsX: 224,
    terrainSegmentsZ: 144,
    particleScale: 1.0,
    castShadowMaxLanes: 24,
    maxAnisotropy: Math.min(8, maxAnisotropy),
  };
}

export class RaceEngine {
  private container: HTMLElement;
  private labelsLayer: HTMLElement | null = null;
  private labelNodes: HTMLDivElement[] = [];

  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private vignettePass: ShaderPass | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private shadowTex: THREE.CanvasTexture;
  private isSoftwareGl: boolean;
  private gpuRenderer = '';
  private maxAnisotropy: number;
  private qualityTier: QualityTier = 'auto';
  private qualityProfile: ResolvedQualityProfile;
  private worldLoadSeq = 0;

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
  private durationSec = 15;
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
    this.qualityTier = initialQualityTier;

    // Software-WebGL probe (GPU renderer string only)
    const probeResult = (() => {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2');
      if (!gl) return { soft: true, gpu: 'none' };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return { soft: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu), gpu };
    })();
    this.isSoftwareGl = probeResult.soft;
    this.gpuRenderer = probeResult.gpu;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.qualityProfile = resolveQualityProfile(
      this.qualityTier,
      this.isSoftwareGl,
      this.gpuRenderer,
      this.maxAnisotropy
    );
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.qualityProfile.dprCap)
    );
    this.renderer.shadowMap.enabled = this.qualityProfile.shadowMapSize > 0 && !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = true;
    this.renderer.sortObjects = true;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 1.12;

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
      size: 0.56,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    this.trailPoints = new THREE.Points(trailGeo, this.trailMat);
    this.trailPoints.frustumCulled = false;

    this.scene.add(this.racersGroup);
    this.scene.add(this.confettiGroup);
    this.scene.add(this.trailPoints);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.rebuildScene(initialEvent, initialSlots);
    this.syncComposer();

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private syncComposer(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    if (this.qualityProfile.useComposer && !this.isSoftwareGl) {
      if (!this.composer) {
        const pr = this.renderer.getPixelRatio();
        const maxSamples = this.renderer.capabilities.maxSamples ?? 4;
        const msaaRT = new THREE.WebGLRenderTarget(width, height, {
          type: THREE.HalfFloatType,
          samples: Math.min(4, maxSamples),
        });
        const composer = new EffectComposer(this.renderer, msaaRT);
        composer.setPixelRatio(pr);
        composer.setSize(width, height);
        const renderPass = new RenderPass(this.scene, this.camera);
        const smaaPass = new SMAAPass();
        const outputPass = new OutputPass();
        composer.addPass(renderPass);
        composer.addPass(smaaPass);
        composer.addPass(outputPass);
        this.composer = composer;
        this.bloomPass = null;
        this.vignettePass = null;
      }
      this.renderer.compile(this.scene, this.camera);
    } else if (this.composer) {
      this.composer.dispose();
      this.composer = null;
      this.bloomPass = null;
      this.vignettePass = null;
    }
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
  };

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    const pr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.qualityProfile.dprCap);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(pr);
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(width, height);
    }
  }

  public setPhase(phase: RacePhase): void {
    this.phase = phase;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public setDuration(sec: number): void {
    this.durationSec = Math.max(5, Math.min(300, sec));
  }

  public getQualityTier(): ResolvedQualityTier {
    return this.qualityProfile.tier;
  }

  public getDebugSnapshot() {
    return {
      phase: this.phase,
      qualityTier: this.qualityTier,
      resolvedTier: this.qualityProfile.tier,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  public setQualityTier(tier: QualityTier): void {
    if (this.qualityTier === tier) return;
    this.qualityTier = tier;
    this.qualityProfile = resolveQualityProfile(
      this.qualityTier,
      this.isSoftwareGl,
      this.gpuRenderer,
      this.maxAnisotropy
    );
    this.renderer.shadowMap.enabled = this.qualityProfile.shadowMapSize > 0 && !this.isSoftwareGl;
    this.syncComposer();
    this.handleResize();

    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    const world = buildRaceWorld(
      this.scene,
      this.currentEvent,
      Math.max(2, this.racers.length),
      this.qualityProfile.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.qualityProfile
    );
    this.world = world;
    this.applyWorldEnvironment();
    this.triggerWorldAssetUpgrade(world, this.currentEvent);
  }

  private applyWorldEnvironment(): void {
    if (!this.world) return;
    const profile = getWorldAssetProfile(this.currentEvent.id);
    const cachedHdri = assetManager.getCachedHdri(profile.hdri);
    if (cachedHdri) {
      this.scene.environment = cachedHdri.texture;
      this.scene.environmentIntensity = profile.envIntensity;
    } else {
      const prev = this.envRenderTarget;
      this.envRenderTarget = this.pmremGenerator.fromEquirectangular(this.world.skyTexture);
      this.scene.environment = this.envRenderTarget.texture;
      this.scene.environmentIntensity = this.world.isNight ? 0.85 : 0.95;
      if (prev) prev.dispose();
    }
    this.renderer.toneMappingExposure = this.world.isNight ? 1.08 : 1.12;
    if (this.bloomPass) {
      this.bloomPass.strength = this.world.isNight ? 0.28 : 0.16;
    }
    if (this.vignettePass) {
      this.vignettePass.uniforms.uDarkness.value = this.world.isNight ? 0.22 : 0.14;
    }
  }

  private triggerWorldAssetUpgrade(worldRef: WorldHandles, event: RaceEventDef): void {
    const seq = ++this.worldLoadSeq;
    const loadModels = this.qualityProfile.tier !== 'performance';
    const castShadows = this.qualityProfile.shadowMapSize > 0 && !this.isSoftwareGl;
    const profile = getWorldAssetProfile(event.id);

    assetManager
      .preloadWorldAssets(this.renderer, event.id, this.qualityProfile.maxAnisotropy, loadModels)
      .then(({ hdri, groundPbr, trackPbr }) => {
        if (this.disposed || seq !== this.worldLoadSeq || this.world !== worldRef) return;
        if (hdri) {
          this.scene.environment = hdri.texture;
          this.scene.environmentIntensity = profile.envIntensity;
        }
        worldRef.applyPbrSets(groundPbr, trackPbr);
        if (loadModels) {
          worldRef.populateGltfProps(castShadows);
        }
      })
      .catch(() => {
        // Procedural textures & lighting fallback already active cleanly
      });
  }

  public setLightingMode(mode: LightingMode): void {
    if (this.lightingMode === mode) return;
    this.lightingMode = mode;
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    const world = buildRaceWorld(
      this.scene,
      this.currentEvent,
      Math.max(2, this.racers.length),
      this.qualityProfile.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.qualityProfile
    );
    this.world = world;
    this.applyWorldEnvironment();
    this.triggerWorldAssetUpgrade(world, this.currentEvent);
  }

  public rebuildScene(event: RaceEventDef, slots: RacerSlot[]): void {
    this.currentEvent = event;
    this.clearConfetti();

    if (this.world) {
      this.world.dispose();
      this.world = null;
    }

    const world = buildRaceWorld(
      this.scene,
      event,
      slots.length,
      this.qualityProfile.maxAnisotropy,
      this.isSoftwareGl,
      this.lightingMode,
      this.qualityProfile
    );
    this.world = world;
    this.applyWorldEnvironment();
    this.triggerWorldAssetUpgrade(world, event);

    this.trailMat.color.set(
      event.id === 'duck' ? '#c8f4ff'
      : event.id === 'polarbear' ? '#d8f6ff'
      : event.id === 'gingerbread' || event.id === 'cake' ? '#fff0d6'
      : event.id === 'unicorn' || event.id === 'candy' ? '#ffc4ee'
      : event.id === 'car' ? '#ffd280'
      : event.id === 'donkey' ? '#e8c496'
      : event.id === 'gifts' || event.id === 'tree' ? '#ffe08a'
      : '#eef6ff'
    );
    this.resetTrailPool();
    this.rebuildRacers(slots);
    this.resetCameraImmediate();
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
    // Dispose only non-shared racer meshes/textures cleanly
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
        Math.min(count, this.qualityProfile.castShadowMaxLanes),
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
  }

  /**
   * Starts a fresh race using a cryptographically selected winner completely
   * independent of visual speed, lane number, or name length.
   */
  public startRace(slots: RacerSlot[], poolSize: number, durationSec: number, skipCountdown = false): void {
    this.durationSec = Math.max(5, Math.min(300, durationSec));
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
    this.camera.lookAt(14, _trackSample.y + 1.4, _trackSample.z);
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
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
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

    const nowMs = performance.now();
    const rawDt = (nowMs - this.lastFrameMs) / 1000;
    this.lastFrameMs = nowMs;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.globalClock += dt;

    // 1. Update living world animations & ambient particles
    if (this.world) {
      this.world.update(this.globalClock, dt);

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

    // 1b. Update pooled racer speed-trail particles (zero GC) during racing AND live title showcase
    if (this.trailPoints) {
      if ((this.phase === 'racing' || this.phase === 'title') && this.racers.length > 0) {
        this.trailEmitAccum += dt;
        if (this.trailEmitAccum >= (this.phase === 'title' ? 0.06 : 0.045)) {
          this.trailEmitAccum = 0;
          const emitCount = Math.min(this.racers.length, this.isSoftwareGl ? 3 : 8);
          for (let e = 0; e < emitCount; e++) {
            const pick = this.racers[Math.floor(Math.random() * this.racers.length)];
            getTrackProfile(this.currentEvent.id, pick.currentX, _trackSample);
            const idx = this.trailCursor;
            this.trailCursor = (this.trailCursor + 1) % this.trailMax;
            this.trailPos[idx * 3] = pick.currentX - 0.65 - Math.random() * 0.35;
            this.trailPos[idx * 3 + 1] =
              _trackSample.y + pick.laneZ * Math.sin(_trackSample.bank) + 0.18 + Math.random() * 0.35;
            this.trailPos[idx * 3 + 2] =
              _trackSample.z + pick.laneZ * Math.cos(_trackSample.bank) + (Math.random() - 0.5) * 0.55;
            this.trailVel[idx * 3] = -1.1 - Math.random() * 0.9;
            this.trailVel[idx * 3 + 1] = 0.65 + Math.random() * 0.85;
            this.trailVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.5;
            this.trailLife[idx] = 0.65 + Math.random() * 0.45;
          }
        }
      }
      for (let i = 0; i < this.trailMax; i++) {
        if (this.trailLife[i] > 0) {
          this.trailLife[i] -= dt;
          if (this.trailLife[i] <= 0) {
            this.trailPos[i * 3 + 1] = -999;
          } else {
            this.trailPos[i * 3] += this.trailVel[i * 3] * dt;
            this.trailPos[i * 3 + 1] += this.trailVel[i * 3 + 1] * dt;
            this.trailPos[i * 3 + 2] += this.trailVel[i * 3 + 2] * dt;
          }
        }
      }
      (this.trailPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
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

      // Final 5-second tension audio cues
      const ceilRem = Math.ceil(remaining);
      if (ceilRem <= 5 && ceilRem >= 1 && ceilRem !== this.lastFinalTick) {
        this.lastFinalTick = ceilRem;
        this.callbacks.onFinalSecondTick(ceilRem);
      }

      const envelope = Math.sin(Math.PI * progress); // 0 at start & finish, 1 in middle
      const lockIn = smoothstep(0.74, 1.0, progress);

      for (const r of this.racers) {
        r.prevX = r.currentX;

        const targetBase = r.finalFraction * progress;
        const osc =
          (Math.sin(progress * Math.PI * 2 * r.waveFreq1 + r.wavePhase1) * 0.65 +
            Math.sin(progress * Math.PI * 2 * r.waveFreq2 + r.wavePhase2) * 0.35) *
          r.waveAmp;

        const earlyWave = r.earlyBias * Math.sin(Math.PI * Math.min(1, progress * 1.15));
        const surge = r.surgePeak * Math.exp(-Math.pow((progress - r.surgeCenter) / 0.14, 2));

        let fraction = targetBase + (osc + earlyWave + surge) * envelope * (1 - lockIn * 0.96);

        // Gently keep winner from falling completely offscreen or spoiling too early
        if (r.slot.isWinner) {
          fraction = THREE.MathUtils.lerp(fraction, progress, lockIn * 0.95);
          if (progress >= 0.999) fraction = 1.0;
        } else {
          fraction = Math.min(fraction, progress >= 0.98 ? r.finalFraction : 0.995);
        }

        fraction = Math.max(0, Math.min(1.01, fraction));
        const gridFade = 1 - smoothstep(0.0, 0.22, progress);
        const startOffset = (r.startX - (TRACK_START_X - 1.1)) * gridFade;
        r.currentX = TRACK_START_X + startOffset + fraction * TRACK_LENGTH;
        this.placeRacerAtTrack(r);

        const instSpeed = Math.max(0.2, ((r.currentX - r.prevX) / Math.max(dt, 0.001)) / 6.5);
        animateRacerRig(r.rig, this.currentEvent.id, this.globalClock, instSpeed, false);

        if (r.currentX > leadX) {
          leadX = r.currentX;
          leaderRacer = r;
        }
        avgX += r.currentX;
        if (r.slot.isWinner) winnerRacer = r;
      }

      if (this.racers.length > 0) avgX /= this.racers.length;

      if (nowMs - this.lastUiEmitMs > 65 || progress >= 1) {
        this.lastUiEmitMs = nowMs;
        this.callbacks.onTimerUpdate(remaining, progress, leaderRacer?.slot.name ?? '');
      }

      if (progress >= 1 && winnerRacer) {
        this.phase = 'finished';
        // Ensure exact crossing order at finish
        winnerRacer.currentX = TRACK_FINISH_X + 1.3;
        this.placeRacerAtTrack(winnerRacer);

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
      // Live high-motion showcase parade: racers dash, weave, hop & splash down the vivid track continuously!
      const loopSpan = TRACK_LENGTH + 14;
      for (let i = 0; i < this.racers.length; i++) {
        const r = this.racers[i];
        r.prevX = r.currentX;
        const speedMult = 1.0 + Math.sin(i * 1.7 + this.globalClock * 0.55) * 0.08;
        const rawProgress = (this.globalClock * 7.2 * speedMult + i * 2.15 + Math.sin(this.globalClock * 0.8 + i) * 1.8) % loopSpan;
        r.currentX = TRACK_START_X - 4 + rawProgress;
        this.placeRacerAtTrack(r);
        animateRacerRig(r.rig, this.currentEvent.id, this.globalClock, 1.35 * speedMult, false);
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

    // 6. Keep directional key-light shadow frustum centered near the pack
    if (this.world) {
      const focusX = this.phase === 'finished' && winnerRacer ? winnerRacer.currentX : leadX;
      getTrackProfile(this.currentEvent.id, focusX, _trackSample);
      this.world.keyLight.position.x = THREE.MathUtils.damp(this.world.keyLight.position.x, focusX + 12, 3.5, dt);
      this.world.keyLight.target.position.set(focusX, _trackSample.y, _trackSample.z);
      this.world.keyLight.target.updateMatrixWorld();
    }

    if (this.composer) {
      this.composer.render();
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
    const isPortrait = this.camera.aspect < 0.85;
    const portraitZoom = isPortrait ? 1.56 : 1.0;
    let targetFov = isPortrait ? 50 : 47;

    if (this.phase === 'title') {
      const t = this.globalClock;
      const focusX = TRACK_START_X + 24 + Math.sin(t * 0.2) * 18;
      getTrackProfile(this.currentEvent.id, focusX + 8, _trackSample);
      const camLift = _trackSample.y + (isPortrait ? 7.8 : 5.6) + hw * (isPortrait ? 0.28 : 0.22) + Math.sin(t * 0.34) * 1.1;
      const camDist = _trackSample.z + (hw * 0.84 + 10.6) * portraitZoom + Math.cos(t * 0.26) * 1.1;
      const camLead = Math.sin(t * 0.22) * 6.8 - 6.2;
      _camPos.set(focusX + camLead, camLift, camDist);
      _camTarget.set(focusX + 8.5, _trackSample.y + 1.45, _trackSample.z);
    } else if (this.phase === 'finished' && winnerRacer) {
      getTrackProfile(this.currentEvent.id, winnerRacer.currentX, _trackSample);
      const winY = _trackSample.y + winnerRacer.laneZ * Math.sin(_trackSample.bank);
      const winZ = _trackSample.z + winnerRacer.laneZ * Math.cos(_trackSample.bank);
      const orbitA = this.globalClock * 0.52;
      _camPos.set(
        winnerRacer.currentX - 6.6 + Math.sin(orbitA) * 2.1,
        winY + (isPortrait ? 4.4 : 3.8) + Math.cos(orbitA * 0.7) * 0.4,
        winZ + (7.4 + Math.cos(orbitA) * 1.6) * portraitZoom
      );
      _camTarget.set(winnerRacer.currentX + 0.35, winY + 1.35, winZ);
      targetFov = isPortrait ? 46 : 44;
    } else if (this.phase === 'ready' || this.phase === 'countdown') {
      getTrackProfile(this.currentEvent.id, TRACK_START_X + 9.5, _trackSample);
      _camPos.set(
        -11.5,
        _trackSample.y + Math.min(18.0, (isPortrait ? 7.8 : 7.0) + hw * 0.42),
        _trackSample.z + Math.min(34, (10.8 + hw * 0.84) * portraitZoom)
      );
      _camTarget.set(10.0, _trackSample.y + 1.35, _trackSample.z);
    } else if (this.cameraMode === 'drone') {
      const focusX = (leadX + avgX) * 0.5;
      getTrackProfile(this.currentEvent.id, focusX + 3, _trackSample);
      _camPos.set(focusX - 6.5, _trackSample.y + Math.max(19.5, hw * 1.85 * portraitZoom), _trackSample.z + Math.max(13.5, hw * 0.84));
      _camTarget.set(focusX + 4.0, _trackSample.y + 0.65, _trackSample.z);
      targetFov = 50;
    } else if (this.cameraMode === 'side') {
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.58);
      getTrackProfile(this.currentEvent.id, focusX + 2.5, _trackSample);
      _camPos.set(focusX + 2.2, _trackSample.y + Math.min(13.5, 5.2 + hw * 0.32), _trackSample.z + Math.max(15.5, hw * 1.62 * portraitZoom));
      _camTarget.set(focusX + 2.2, _trackSample.y + 1.2, _trackSample.z);
      targetFov = 46;
    } else if (this.cameraMode === 'hero' && leaderRacer) {
      getTrackProfile(this.currentEvent.id, leaderRacer.currentX, _trackSample);
      const leadY = _trackSample.y + leaderRacer.laneZ * Math.sin(_trackSample.bank);
      const leadZ = _trackSample.z + leaderRacer.laneZ * Math.cos(_trackSample.bank);
      _camPos.set(leaderRacer.currentX - 7.8, leadY + 4.15, leadZ + 7.5 * portraitZoom);
      _camTarget.set(leaderRacer.currentX + 5.2, leadY + 1.25, _trackSample.z + leaderRacer.laneZ * 0.58);
      targetFov = 51.5;
    } else {
      const prog = Math.min(1, this.elapsedRaceSec / Math.max(1, this.durationSec));
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.64);
      getTrackProfile(this.currentEvent.id, focusX + 4.5, _trackSample);
      const finishPull = smoothstep(0.74, 1.0, prog);
      const camX = THREE.MathUtils.lerp(focusX - 10.6, TRACK_FINISH_X - 7.2, finishPull * 0.56);
      const camY = _trackSample.y + THREE.MathUtils.lerp(Math.min(17.2, (isPortrait ? 7.6 : 6.7) + hw * 0.44), 6.2 + hw * 0.26, finishPull);
      const camZ =
        _trackSample.z +
        THREE.MathUtils.lerp(
          Math.min(34, (10.2 + hw * 0.88) * portraitZoom),
          Math.min(28, (9.4 + hw * 0.84) * portraitZoom),
          finishPull
        );
      _camPos.set(camX, camY, camZ);
      _camTarget.set(focusX + 6.0 - finishPull * 2.6, _trackSample.y + 1.35, _trackSample.z);
      targetFov = (isPortrait ? 50 : 48) + Math.sin(Math.PI * prog) * 2.2;
    }

    // Ensure camera height always clears foreground track curbs & low scenery props cleanly
    _camPos.y = Math.max(_camPos.y, _trackSample.y + 3.6);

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
    if (!this.labelsLayer || this.labelNodes.length !== this.racers.length) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    const showLabels = this.phase !== 'title';
    this.labelsLayer.style.opacity = showLabels ? '1' : '0';
    if (!showLabels) return;

    const hideNonWinners = this.phase === 'finished';
    const isHugePack = this.racers.length > 26;
    let visibleSet: Set<number> | null = null;
    if (isHugePack && !hideNonWinners) {
      visibleSet = new Set(
        this.racers
          .map((r, idx) => ({ idx, x: r.currentX }))
          .sort((a, b) => b.x - a.x)
          .slice(0, 14)
          .map((item) => item.idx)
      );
    }

    for (let i = 0; i < this.racers.length; i++) {
      const r = this.racers[i];
      const node = this.labelNodes[i];

      if (hideNonWinners && !r.slot.isWinner) {
        node.style.opacity = '0';
        continue;
      }
      if (visibleSet && !visibleSet.has(i)) {
        node.style.opacity = '0';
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
        node.style.opacity = '0';
        continue;
      }

      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const staggerY = this.racers.length > 14 ? (i % 3 - 1) * 14 : 0;

      if (sx < -60 || sx > width + 60 || sy < -30 || sy > height + 30) {
        node.style.opacity = '0';
        continue;
      }

      node.style.opacity = '1';
      if (hideNonWinners && r.slot.isWinner) {
        node.style.borderColor = '#f7d560';
        node.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy - 14).toFixed(1)}px, 0) translate(-50%, -100%) scale(1.18)`;
      } else {
        node.style.borderColor = r.slot.colorHex;
        node.style.transform = `translate3d(${sx.toFixed(1)}px, ${(sy + staggerY).toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.worldLoadSeq++;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    while (this.racersGroup.children.length > 0) {
      const child = this.racersGroup.children[0];
      disposeObjectSafely(child);
      this.racersGroup.remove(child);
    }
    if (this.world) this.world.dispose();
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
      this.bloomPass = null;
      this.vignettePass = null;
    }
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
