import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import type {
  CameraMode,
  RaceDramaStyle,
  RaceEventDef,
  RacePhase,
  RacerSlot,
  RaceWinnerResult,
} from '../types/race';
import { generateDrawCode, secureRandomFloat, secureRandomInt } from '../lib/random';
import { buildRaceWorld, computeTrackHalfWidth, TRACK_FINISH_X, TRACK_LENGTH, TRACK_START_X, type WorldHandles } from './environments';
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
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private shadowTex: THREE.CanvasTexture;
  private isSoftwareGl: boolean;
  private canUseComposer = false;
  private contextLost = false;
  private maxAnisotropy: number;

  private world: WorldHandles | null = null;
  private racersGroup: THREE.Group = new THREE.Group();
  private racers: RacerSimState[] = [];
  private confettiGroup: THREE.Group = new THREE.Group();
  private confetti: ConfettiPiece[] = [];
  private confettiGeos: THREE.BufferGeometry[] = [];
  private winnerHalo: THREE.Mesh | null = null;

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
  private dramaStyle: RaceDramaStyle = 'photo-finish';
  private callbacks: RaceEngineCallbacks;

  private resizeObserver: ResizeObserver;
  private lastUiEmitMs = 0;

  constructor(
    container: HTMLElement,
    initialEvent: RaceEventDef,
    initialSlots: RacerSlot[],
    callbacks: RaceEngineCallbacks
  ) {
    this.container = container;
    this.currentEvent = initialEvent;
    this.callbacks = callbacks;

    // Software-WebGL probe (GPU renderer string only, safely freed)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2', { antialias: false, failIfMajorPerformanceCaveat: false });
        if (!gl || gl.isContextLost()) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    const deviceMemory = Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4);
    const mobileBudget = deviceMemory <= 4 || (navigator.hardwareConcurrency || 4) <= 4;
    const pixelRatioCap = mobileBudget ? 1.85 : 2.25;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, pixelRatioCap));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearAlpha(1);
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.info.autoReset = true;
    this.renderer.sortObjects = true;
    this.maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const gl = this.renderer.getContext();
    this.contextLost = !gl || gl.isContextLost();
    this.canUseComposer =
      !this.isSoftwareGl &&
      !this.contextLost &&
      this.renderer.capabilities.isWebGL2 &&
      Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));

    this.scene = new THREE.Scene();
    this.scene.environmentIntensity = 0.62;
    if (!this.contextLost) {
      this.setupEnvironment();
    }

    this.camera = new THREE.PerspectiveCamera(43, width / height, 0.2, 460);
    this.camera.position.set(-14, 8.8, 15.5);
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
      size: 0.72,
      transparent: true,
      opacity: 0.62,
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

    if (this.canUseComposer && !this.contextLost) {
      this.setupComposer(width, height);
    }

    if (!this.isSoftwareGl && !this.contextLost && !this.renderer.getContext().isContextLost()) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  }

  private setupEnvironment(): void {
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) return;
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();
  }

  private disposeComposer(): void {
    if (this.composer) {
      this.composer.dispose();
      this.composer = null;
    }
    this.bloomPass = null;
  }

  private setupComposer(width: number, height: number): void {
    this.disposeComposer();
    const gl = this.renderer.getContext();
    if (!this.canUseComposer || !gl || gl.isContextLost()) return;

    const safeW = Math.max(64, Math.floor(width));
    const safeH = Math.max(64, Math.floor(height));
    try {
      const composer = new EffectComposer(this.renderer);
      composer.setSize(safeW, safeH);
      const renderPass = new RenderPass(this.scene, this.camera);
      const bloomPass = new UnrealBloomPass(
        new THREE.Vector2(safeW, safeH),
        0.0,
        0.12,
        0.98
      );
      const outputPass = new OutputPass();
      composer.addPass(renderPass);
      composer.addPass(bloomPass);
      composer.addPass(outputPass);

      this.renderer.setRenderTarget(composer.renderTarget1);
      const fbStatus = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
      this.renderer.setRenderTarget(null);
      if (gl.isContextLost() || fbStatus !== gl.FRAMEBUFFER_COMPLETE) {
        composer.dispose();
        this.canUseComposer = false;
        return;
      }

      this.composer = composer;
      this.bloomPass = bloomPass;
      this.applyMoodPostSettings(this.currentEvent);
    } catch {
      this.canUseComposer = false;
      this.disposeComposer();
    }
  }

  private applyMoodPostSettings(event: RaceEventDef): void {
    const brightDay = ['snowman', 'duck', 'donkey', 'unicorn', 'cake', 'candy', 'turkey'].includes(event.id);
    const richNight = ['nutcracker', 'penguin', 'reindeer', 'car', 'market', 'caroler', 'santa', 'gifts', 'tree', 'train', 'elf'].includes(event.id);
    this.renderer.toneMappingExposure = 0.96;
    if (this.bloomPass) {
      this.bloomPass.strength = 0; // keep crisp highlights: no bloom haze
      this.bloomPass.radius = 0.08;
      this.bloomPass.threshold = brightDay ? 0.99 : 0.93;
    }
  }

  public attachLabelsLayer(el: HTMLElement | null): void {
    this.labelsLayer = el;
    this.rebuildLabelNodes();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.disposeComposer();
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(width, height);
    this.setupEnvironment();
    const savedSlots = this.racers.map((r) => r.slot);
    if (savedSlots.length > 0) {
      this.rebuildScene(this.currentEvent, savedSlots);
    }
    const gl = this.renderer.getContext();
    this.canUseComposer =
      !this.isSoftwareGl &&
      Boolean(gl) &&
      !gl.isContextLost() &&
      this.renderer.capabilities.isWebGL2 &&
      Boolean(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    if (this.canUseComposer && width >= 64 && height >= 64) {
      this.setupComposer(width, height);
    }
    this.lastFrameMs = performance.now();
    this.scheduleNextFrame();
  };

  private handleResize(): void {
    if (this.disposed || this.contextLost) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width < 2 || height < 2) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer && width >= 64 && height >= 64) {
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
    this.durationSec = Math.max(5, Math.min(300, sec));
  }

  public rebuildScene(event: RaceEventDef, slots: RacerSlot[]): void {
    this.currentEvent = event;
    this.clearConfetti();

    if (this.world) {
      this.world.dispose();
      this.world = null;
    }

    this.world = buildRaceWorld(this.scene, event, slots.length, this.maxAnisotropy, this.isSoftwareGl);
    this.applyMoodPostSettings(event);
    this.trailMat.color.set(
      event.id === 'duck' ? '#c8f4ff'
      : event.id === 'nutcracker' ? '#ffe082'
      : event.id === 'gingerbread' || event.id === 'cake' ? '#fff0d6'
      : event.id === 'unicorn' || event.id === 'candy' ? '#ffc4ee'
      : event.id === 'car' ? '#ffd280'
      : event.id === 'turkey' || event.id === 'donkey' ? '#e8c496'
      : event.id === 'gifts' || event.id === 'tree' ? '#ffe08a'
      : event.id === 'penguin' || event.id === 'reindeer' ? '#9bf6ff'
      : '#eef6ff'
    );
    this.trailMat.size = event.id === 'nutcracker' || event.id === 'unicorn' || event.id === 'penguin' ? 0.86 : 0.72;
    this.resetTrailPool();
    this.rebuildRacers(slots);
    this.resetCameraImmediate();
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
    // Dispose old racers
    while (this.racersGroup.children.length > 0) {
      const child = this.racersGroup.children[0];
      child.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.geometry?.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material?.dispose();
          }
        }
      });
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
      rig.root.position.set(startX, 0, laneZ);
      this.racersGroup.add(rig.root);

      this.racers.push({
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
      });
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
      el.style.gap = '4px';
      el.style.padding = dense ? '1px 5px' : '2px 7px';
      el.style.borderRadius = '4px';
      el.style.background = 'rgba(14, 18, 26, 0.82)';
      el.style.border = `1px solid ${r.slot.colorHex}`;
      el.style.color = '#faf7f0';
      el.style.fontSize = dense ? '10px' : '11px';
      el.style.fontWeight = '600';
      el.style.lineHeight = '1.25';
      el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.35)';

      const num = document.createElement('span');
      num.textContent = String(r.slot.displayNumber);
      num.style.display = 'inline-block';
      num.style.minWidth = '14px';
      num.style.textAlign = 'center';
      num.style.fontFamily = '"JetBrains Mono", monospace';
      num.style.fontSize = dense ? '9px' : '10px';
      num.style.fontWeight = '700';
      num.style.padding = '0 2px';
      num.style.borderRadius = '2px';
      num.style.background = r.slot.colorHex;
      num.style.color = '#ffffff';

      const name = document.createElement('span');
      name.textContent = r.slot.name;
      name.style.maxWidth = dense ? '78px' : '110px';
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
      r.rig.root.position.set(r.currentX, 0, r.laneZ);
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
        r.rig.root.position.set(r.currentX, 0, r.laneZ);
        r.rig.body.rotation.set(0, 0, 0);
        r.rig.body.position.set(0, 0, 0);
      }
    }
    this.resetCameraImmediate();
  }

  private resetCameraImmediate(): void {
    const hw = this.world?.trackHalfWidth ?? 10;
    this.camera.position.set(-14, Math.min(18, 7.5 + hw * 0.45), Math.min(28, 12 + hw * 0.85));
    this.camera.lookAt(14, 1.4, 0);
  }

  private clearWinnerHalo(): void {
    if (this.winnerHalo) {
      this.winnerHalo.geometry.dispose();
      (this.winnerHalo.material as THREE.Material).dispose();
      this.scene.remove(this.winnerHalo);
      this.winnerHalo = null;
    }
  }

  private spawnWinnerCelebration(winner: RacerSimState): void {
    this.clearConfetti();
    this.clearWinnerHalo();

    // Glowing golden spotlight ring around the champion
    const ringGeo = new THREE.RingGeometry(1.15, 1.65, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: '#f7d560',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.winnerHalo = new THREE.Mesh(ringGeo, ringMat);
    this.winnerHalo.rotation.x = -Math.PI / 2;
    this.winnerHalo.position.set(winner.currentX, 0.08, winner.laneZ);
    this.scene.add(this.winnerHalo);

    // Mixed metallic ribbons & bright tumbling confetti burst
    const count = this.isSoftwareGl ? 60 : 140;
    const sqGeo = new THREE.PlaneGeometry(0.26, 0.18);
    const ribGeo = new THREE.PlaneGeometry(0.46, 0.09);
    this.confettiGeos = [sqGeo, ribGeo];
    const colors = ['#f7d560', '#c82d38', '#4fd1c5', '#fff8eb', '#ed8936', '#9f7aea'];

    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(i % 3 === 0 ? ribGeo : sqGeo, mat);
      mesh.position.set(
        winner.currentX + (Math.random() - 0.5) * 3.8,
        1.5 + Math.random() * 1.8,
        winner.laneZ + (Math.random() - 0.5) * 4.8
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
    if (this.disposed || this.contextLost) return;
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
      if (this.disposed || this.contextLost || gl.isContextLost()) {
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
    if (this.disposed || this.contextLost) return;
    const gl = this.renderer.getContext();
    if (!gl || gl.isContextLost()) {
      this.contextLost = true;
      return;
    }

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
            const idx = this.trailCursor;
            this.trailCursor = (this.trailCursor + 1) % this.trailMax;
            this.trailPos[idx * 3] = pick.currentX - 0.65 - Math.random() * 0.35;
            this.trailPos[idx * 3 + 1] = 0.18 + Math.random() * 0.35;
            this.trailPos[idx * 3 + 2] = pick.laneZ + (Math.random() - 0.5) * 0.55;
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
      for (const c of this.confetti) {
        c.vel.y -= 9.8 * dt;
        c.mesh.position.addScaledVector(c.vel, dt);
        c.mesh.rotation.x += c.rotVel.x * dt;
        c.mesh.rotation.y += c.rotVel.y * dt;
        c.mesh.rotation.z += c.rotVel.z * dt;
        if (c.mesh.position.y < 0.05) {
          c.mesh.position.y = 0.05;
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
        r.rig.root.position.x = r.currentX;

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
        winnerRacer.rig.root.position.x = winnerRacer.currentX;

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
        r.rig.root.position.x = r.currentX;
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
      this.world.keyLight.position.x = THREE.MathUtils.damp(this.world.keyLight.position.x, focusX + 12, 3.5, dt);
      this.world.keyLight.target.position.x = focusX;
      this.world.keyLight.target.updateMatrixWorld();
    }

    if (this.composer && !this.contextLost && !gl.isContextLost()) {
      try {
        this.composer.render();
      } catch {
        this.canUseComposer = false;
        this.disposeComposer();
        if (!gl.isContextLost()) {
          this.renderer.render(this.scene, this.camera);
        }
      }
    } else if (!this.contextLost && !gl.isContextLost()) {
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
    const portraitZoom = isPortrait ? 1.38 : 1.0;

    if (this.phase === 'title') {
      // Dramatic sweeping cinematic drone hugging closer to the vivid world and racing pack
      const t = this.globalClock;
      const focusX = TRACK_START_X + 20 + Math.sin(t * 0.22) * 16;
      const camLift = 4.6 + hw * 0.19 + Math.sin(t * 0.34) * 1.4;
      const camDist = (hw * 0.62 + 7.6) * portraitZoom + Math.cos(t * 0.26) * 1.8;
      const camLead = Math.sin(t * 0.22) * 6.5 - 6.8;
      _camPos.set(focusX + camLead, camLift, camDist);
      _camTarget.set(focusX + 10.5, 1.85, -0.5 + Math.sin(t * 0.2) * 0.9);
    } else if (this.phase === 'finished' && winnerRacer) {
      const orbit = Math.sin(this.globalClock * 0.65) * 3.5;
      _camPos.set(winnerRacer.currentX - 8.5, 4.6, winnerRacer.laneZ + 8.2 * portraitZoom + orbit * 0.6);
      _camTarget.set(winnerRacer.currentX + 0.3, 1.45, winnerRacer.laneZ);
    } else if (this.phase === 'ready' || this.phase === 'countdown') {
      _camPos.set(-12.5, Math.min(18, 7.2 + hw * 0.42), Math.min(34, (10.5 + hw * 0.85) * portraitZoom));
      _camTarget.set(9.5, 1.3, 0);
    } else if (this.cameraMode === 'drone') {
      const focusX = (leadX + avgX) * 0.5;
      _camPos.set(focusX - 6, Math.max(20, hw * 1.95 * portraitZoom), Math.max(14, hw * 0.85));
      _camTarget.set(focusX + 3.5, 0.5, 0);
    } else if (this.cameraMode === 'side') {
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.55);
      _camPos.set(focusX + 2.5, Math.min(14, 5.4 + hw * 0.35), Math.max(18, hw * 1.85 * portraitZoom));
      _camTarget.set(focusX + 2.0, 1.25, 0);
    } else if (this.cameraMode === 'hero' && leaderRacer) {
      _camPos.set(leaderRacer.currentX - 9.5, 4.5, leaderRacer.laneZ + 8.5 * portraitZoom);
      _camTarget.set(leaderRacer.currentX + 4.5, 1.3, leaderRacer.laneZ * 0.6);
    } else {
      // Broadcast mode: dynamic angle sliding smoothly toward finish line spectacle
      const prog = Math.min(1, this.elapsedRaceSec / Math.max(1, this.durationSec));
      const focusX = THREE.MathUtils.lerp(avgX, leadX, 0.62);
      const finishPull = smoothstep(0.75, 1.0, prog);
      const camX = THREE.MathUtils.lerp(focusX - 11.5, TRACK_FINISH_X - 7.5, finishPull * 0.55);
      const camY = THREE.MathUtils.lerp(Math.min(17, 6.8 + hw * 0.45), 6.2 + hw * 0.25, finishPull);
      const camZ = THREE.MathUtils.lerp(
        Math.min(34, (10.5 + hw * 0.92) * portraitZoom),
        Math.min(28, (9.5 + hw * 0.88) * portraitZoom),
        finishPull
      );
      _camPos.set(camX, camY, camZ);
      _camTarget.set(focusX + 5.5 - finishPull * 2.5, 1.35, 0);
    }

    const dampLambda = this.phase === 'title' ? 2.2 : 4.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camPos.x, dampLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camPos.y, dampLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camPos.z, dampLambda, dt);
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

      _projVec.set(r.currentX, r.rig.labelAnchorY, r.laneZ);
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
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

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
    this.scene.environment = null;
    this.disposeComposer();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
