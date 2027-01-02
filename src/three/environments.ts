import * as THREE from 'three';
import type { LightingMode, QualityTier, RaceEventDef, RaceThemeId } from '../types/race';
import {
  createBannerTextTexture,
  createBarkTexture,
  createClothTexturePair,
  createKnitTexturePair,
  createCheckerTexture,
  createCottageWallTexture,
  createGroundBumpTexture,
  createGroundNormalTexture,
  createGroundTexture,
  createParticleSpriteTexture,
  createShingleRoofTexture,
  createSignTexture,
  createSkyDomeTexture,
  createSpectatorFaceTexture,
  createStoneWallTexture,
  createWeatheredWoodTexture,
  createDesertSandstoneTexture,
  createSandstoneNormalTexture,
  createSnowSparkleTextures,
  createStripeTexture,
  createTrackBumpTexture,
  createTrackNormalTexture,
  createTrackRoughnessTexture,
  createTrackTexture,
  createWoodNormalTexture,
} from './textures';
import { assetManager, getWorldAssetProfile, type ModelId } from './assetManager';
import {
  getCloudPuffTexture,
  getCrossedTuftGeo,
  getFoliageCrownClusterGeo,
  getGrassTuftTexture,
  getLeafSprayTexture,
  getPineBoughTexture,
  getPineFrondWhorlGeo,
  getSculptedBoulderGeo,
} from './foliage';
import {
  addTrackBoostPadsAndRamps,
  addWorldScenery,
  type BoostPadZone,
  type JumpRampZone,
  type WorldBuilderCtx,
} from './worldThemes';

export interface WorldHandles {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  ambientParticles: THREE.Points;
  particleVelocities: Float32Array;
  particleBounds: { minX: number; maxX: number; maxY: number; maxZ: number };
  boostPads: BoostPadZone[];
  jumpRamps: JumpRampZone[];
  finishX: number;
  startX: number;
  trackHalfWidth: number;
  trackTexture: THREE.CanvasTexture;
  skyTexture: THREE.CanvasTexture;
  isNight: boolean;
  update: (elapsed: number, dt: number, focusX?: number) => void;
  hydrateAssets: (isStale: () => boolean) => Promise<void>;
  dispose: () => void;
}

export const TRACK_START_X = 0;
export const TRACK_LENGTH = 92;
export const TRACK_FINISH_X = TRACK_START_X + TRACK_LENGTH;

export interface TrackSample {
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  bank: number;
}

function evalTrackCenter(theme: RaceThemeId, x: number): { y: number; z: number; bankScale: number } {
  const t = Math.max(0, Math.min(1, x / TRACK_LENGTH));
  switch (theme) {
    case 'lilymarsh':
    case 'pirate_cove':
      return { y: 0, z: Math.sin(x * (theme === 'pirate_cove' ? 0.048 : 0.056)) * 5.6, bankScale: 0 };
    case 'safari':
      return { y: 0.72 + Math.sin(x * 0.058) * 0.72, z: -Math.sin(x * 0.044) * 4.2, bankScale: 0.09 };
    case 'dog_park':
      return { y: 0.48 + Math.sin(x * 0.046) * 0.48, z: Math.sin(x * 0.044) * 4.0, bankScale: 0.08 };
    case 'dirtarena':
      return { y: 0.9 + Math.sin(x * 0.072) * 0.85, z: -Math.sin(x * 0.05) * 4.8, bankScale: 0.16 };
    case 'suburbia':
      return { y: 0.25 + Math.sin(x * 0.036) * 0.25, z: Math.sin(x * 0.034) * 3.0, bankScale: 0.05 };
    case 'dragonpeak':
      return { y: 1.2 + Math.sin(x * 0.062) * 1.15, z: -Math.sin(x * 0.048) * 4.4, bankScale: 0.14 };
    case 'turtle_park':
      return { y: 0.55 + Math.sin(x * 0.054) * 0.5, z: Math.sin(x * 0.05) * 4.2, bankScale: 0.14 };
    case 'skyway':
      return { y: 0.35 + Math.sin(x * 0.038) * 0.3, z: Math.sin(x * 0.036) * 3.4, bankScale: 0.1 };
    case 'balloon_fest':
      return { y: Math.sin(t * Math.PI) * 2.4, z: Math.sin(x * 0.04) * 4.6, bankScale: 0.08 };
    case 'airship_harbor':
      return { y: 0.95 + Math.sin(t * Math.PI) * 1.85, z: -Math.sin(x * 0.042) * 4.4, bankScale: 0.1 };
    case 'jungle':
      return { y: 0.85 + Math.cos(x * 0.055) * 0.78, z: -Math.sin(x * 0.046) * 4.6, bankScale: 0.1 };
    case 'pasture':
      return { y: 0.62 + Math.sin(x * 0.048) * 0.58, z: Math.sin(x * 0.04) * 3.8, bankScale: 0.08 };
    case 'cow_pasture':
      return { y: 0.52 + Math.cos(x * 0.042) * 0.48, z: -Math.sin(x * 0.038) * 3.6, bankScale: 0.06 };
    case 'fox_woods':
      return { y: 0.68 + Math.sin(x * 0.052) * 0.62, z: Math.sin(x * 0.046 + 0.6) * 4.2, bankScale: 0.09 };
    case 'tiger_wilds':
      return { y: 0.8 + Math.sin(x * 0.058) * 0.74, z: -Math.sin(x * 0.05) * 4.5, bankScale: 0.1 };
    case 'uber_city':
      return { y: 0.3 + Math.sin(x * 0.04) * 0.28, z: Math.sin(x * 0.042) * 3.8, bankScale: 0.11 };
    case 'speedway':
      return { y: 0.65 + Math.sin(x * 0.04) * 0.65, z: Math.sin(x * 0.052) * 5.6, bankScale: 0.22 };
    case 'cat_garden':
      return { y: 0.45 + Math.sin(x * 0.05) * 0.42, z: Math.sin(x * 0.042 + 0.8) * 3.5, bankScale: 0.08 };
    case 'unicorn_kingdom':
      return { y: 0.75 + Math.sin(t * Math.PI) * 1.45, z: -Math.sin(x * 0.042) * 4.2, bankScale: 0.11 };
    case 'ice_cream_coast':
      return { y: 0.38 + Math.sin(x * 0.038) * 0.34, z: Math.sin(x * 0.042) * 4.0, bankScale: 0.08 };
    case 'laundry':
    case 'kitchen':
    case 'vacuum_house':
    case 'mug_cafe':
    case 'kettle_teahouse':
    default:
      return { y: 0.2 + Math.cos(x * 0.032) * 0.18, z: Math.sin(x * 0.03) * 2.4, bankScale: 0.04 };
  }
}

export function getTrackProfile(
  theme: RaceThemeId,
  x: number,
  out: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 }
): TrackSample {
  const c = evalTrackCenter(theme, x);
  const eps = 0.25;
  const p = evalTrackCenter(theme, x - eps);
  const n = evalTrackCenter(theme, x + eps);
  const dzdx = (n.z - p.z) / (2 * eps);
  const dydx = (n.y - p.y) / (2 * eps);

  out.y = c.y;
  out.z = c.z;
  out.yaw = -Math.atan2(dzdx, 1);
  out.pitch = Math.atan2(dydx, Math.hypot(1, dzdx));
  out.bank = dzdx * c.bankScale;
  return out;
}

function makeRoundedBoxGeo(
  width: number,
  height: number,
  depth: number,
  radius = 0.08,
  curveSegments = 5
): THREE.ExtrudeGeometry {
  const segs = Math.max(2, Math.min(3, curveSegments));
  const r = Math.min(radius, width * 0.45, height * 0.45, depth * 0.45);
  const w = Math.max(0.02, width - r * 2);
  const h = Math.max(0.02, height - r * 2);
  const hw = w * 0.5;
  const hh = h * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, -hh - r);
  shape.lineTo(hw, -hh - r);
  shape.quadraticCurveTo(hw + r, -hh - r, hw + r, -hh);
  shape.lineTo(hw + r, hh);
  shape.quadraticCurveTo(hw + r, hh + r, hw, hh + r);
  shape.lineTo(-hw, hh + r);
  shape.quadraticCurveTo(-hw - r, hh + r, -hw - r, hh);
  shape.lineTo(-hw - r, -hh);
  shape.quadraticCurveTo(-hw - r, -hh - r, -hw, -hh - r);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.02, depth - r * 2),
    bevelEnabled: true,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: segs,
    curveSegments: Math.min(6, segs * 2),
  });
  geo.center();
  geo.computeVertexNormals();
  return geo;
}

export function computeTrackHalfWidth(laneCount: number): number {
  const effectiveCols = Math.min(Math.max(1, laneCount), 22);
  const perLane = effectiveCols <= 8 ? 2.4 : effectiveCols <= 14 ? 1.9 : 1.48;
  return Math.max(6.4, Math.min(16.8, effectiveCols * perLane * 0.5 + 1.1));
}

function rng(seed: number): number {
  const x = Math.sin(seed * 91.345 + 47.13) * 43758.5453;
  return x - Math.floor(x);
}

interface BlinkChannel {
  mat: THREE.MeshStandardMaterial;
  positions: number[];
  phaseOffset: number;
  mode: 'chase' | 'twinkle' | 'pulse';
  baseIntensity: number;
  ampIntensity: number;
  speed: number;
}

interface WorldAnimators {
  spinners: Array<{ obj: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number }>;
  bobbers: Array<{ obj: THREE.Object3D; baseY: number; amp: number; speed: number; phase: number }>;
  smokePuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number; speed: number }>;
  auroraCurtains: Array<{ mesh: THREE.Mesh; baseOpacity: number; phase: number; baseZ: number }>;
  flickerMats: Array<{ mat: THREE.MeshStandardMaterial; base: number; amp: number; phase: number; speed: number }>;
  blinkChannels: BlinkChannel[];
  spectators: {
    bodies: THREE.InstancedMesh;
    coatTrims: THREE.InstancedMesh;
    heads: THREE.InstancedMesh[];
    ears: THREE.InstancedMesh;
    noses: THREE.InstancedMesh;
    glasses: THREE.InstancedMesh;
    hair: THREE.InstancedMesh;
    beards: THREE.InstancedMesh;
    ponytails: THREE.InstancedMesh;
    hats: THREE.InstancedMesh;
    pomPoms: THREE.InstancedMesh;
    scarves: THREE.InstancedMesh;
    scarfTails: THREE.InstancedMesh;
    armLs: THREE.InstancedMesh;
    armRs: THREE.InstancedMesh;
    gloveLs: THREE.InstancedMesh;
    gloveRs: THREE.InstancedMesh;
    legs: THREE.InstancedMesh;
    boots: THREE.InstancedMesh;
    flags: THREE.InstancedMesh;
    flagPoles: THREE.InstancedMesh;
    basePos: Float32Array;
    scales: Float32Array;
    phases: Float32Array;
    sides: Float32Array;
    exprIdx: Uint8Array;
    count: number;
  } | null;
  birds: Array<{
    group: THREE.Group;
    wingL: THREE.Group;
    wingR: THREE.Group;
    centerX: number;
    centerZ: number;
    baseY: number;
    radiusX: number;
    radiusZ: number;
    speed: number;
    phase: number;
    flapSpeed: number;
    bobAmp: number;
  }>;
  clouds: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    speed: number;
    span: number;
  }>;
}

const _specDummy = new THREE.Object3D();

function makeAnimators(disposables: Array<{ dispose: () => void }>, theme: RaceThemeId): WorldAnimators {
  const palette =
    theme === 'unicorn_kingdom' || theme === 'laundry' || theme === 'ice_cream_coast'
      ? ['#ffe4a3', '#fff5d6', '#ffd166', '#f9e0ae', '#fff7e6']
      : theme === 'skyway' || theme === 'uber_city'
      ? ['#9be7ff', '#ffe49e', '#d6f0ff', '#fff0c4', '#7fd1ff']
      : theme === 'speedway' || theme === 'dirtarena' || theme === 'dragonpeak'
      ? ['#ffb347', '#ffd166', '#ff8c42', '#ffe6a3', '#fff3d6']
      : ['#ffd166', '#ffe4a3', '#ffbd59', '#fff0c4', '#ffd880'];

  const blinkChannels: BlinkChannel[] = palette.map((hex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 2.0,
      roughness: 0.14,
      metalness: 0.05,
      toneMapped: false,
    });
    disposables.push(mat);
    return {
      mat,
      positions: [],
      phaseOffset: (idx * Math.PI * 2) / palette.length,
      mode: idx % 3 === 0 ? 'chase' : idx % 3 === 1 ? 'twinkle' : 'pulse',
      baseIntensity: 1.45,
      ampIntensity: 1.35,
      speed: idx % 3 === 0 ? 5.0 : idx % 3 === 1 ? 3.8 : 2.6,
    };
  });

  return {
    spinners: [],
    bobbers: [],
    smokePuffs: [],
    auroraCurtains: [],
    flickerMats: [],
    blinkChannels,
    spectators: null,
    birds: [],
    clouds: [],
  };
}

function pushBlinkBulb(anim: WorldAnimators, x: number, y: number, z: number, colorIdx: number): void {
  const ch = anim.blinkChannels[((colorIdx % anim.blinkChannels.length) + anim.blinkChannels.length) % anim.blinkChannels.length];
  ch.positions.push(x, y, z);
}

function flushBlinkBulbs(
  parent: THREE.Group,
  anim: WorldAnimators,
  disposables: Array<{ dispose: () => void }>,
  bulbRadius = 0.18
): void {
  const geo = new THREE.SphereGeometry(bulbRadius, 8, 6);
  disposables.push(geo);
  for (const ch of anim.blinkChannels) {
    const count = Math.floor(ch.positions.length / 3);
    if (count === 0) continue;
    const mesh = new THREE.InstancedMesh(geo, ch.mat, count);
    for (let i = 0; i < count; i++) {
      _specDummy.position.set(ch.positions[i * 3], ch.positions[i * 3 + 1], ch.positions[i * 3 + 2]);
      _specDummy.rotation.set(0, 0, 0);
      _specDummy.scale.setScalar(1);
      _specDummy.updateMatrix();
      mesh.setMatrixAt(i, _specDummy.matrix);
    }
    mesh.computeBoundingSphere();
    parent.add(mesh);
  }
}

/** Gentle chimney smoke wisps rising cleanly from cozy village hearths */
function addChimneySmoke(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const geo = new THREE.SphereGeometry(0.32, 8, 6);
  const mat = new THREE.MeshBasicMaterial({
    color: '#eef4fc',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  disposables.push(geo, mat);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y + i * 0.72, z);
    parent.add(m);
    anim.smokePuffs.push({
      mesh: m,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: i * 0.25 + rng(x + z) * 0.5,
      speed: 0.22 + rng(x * 1.7) * 0.08,
    });
  }
}

/** Sculpted feathered pine bough whorl with multi-harmonic irregular branch arms & natural snow-weighted droop */
function createOrganicBoughGeo(radiusBottom: number, height: number, radialSegs = 40, frosted = false): THREE.BufferGeometry {
  const segs = Math.max(28, radialSegs);
  const geo = new THREE.ConeGeometry(radiusBottom, height, segs, 10, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const deepCol = new THREE.Color('#2d5a42');
  const tipCol = new THREE.Color('#6aa876');
  const snowCol = new THREE.Color('#f2f8ff');
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    const normY = THREE.MathUtils.clamp((y + height * 0.5) / Math.max(0.01, height), 0, 1);
    const rFrac = r / Math.max(0.1, radiusBottom);

    if (r > 0.04) {
      const ang = Math.atan2(z, x);
      // Irregular layered branch arms (primary 7 boughs + secondary 13 sub-sprigs + subtle twist)
      const armPrimary = Math.pow(Math.abs(Math.sin(ang * 3.5 + normY * 2.1)), 0.72);
      const armSecondary = Math.sin(ang * 9.0 - normY * 3.4) * 0.14;
      const tipJitter = Math.cos(ang * 13.0 + normY * 5.2) * 0.07;
      const radialScale = 0.76 + 0.42 * armPrimary + armSecondary + tipJitter;
      // Graceful curved arch droop toward outer branch tips
      const droop = -0.34 * Math.pow(rFrac, 1.35) * (1 - normY * 0.55) + 0.08 * Math.sin(ang * 7) * rFrac;
      const skirtWave = (1 - normY) * 0.16 * Math.sin(ang * 7 + 0.5);
      pos.setXYZ(i, x * radialScale, y + droop + skirtWave, z * radialScale);

      // AO darkening deep inside the whorl, sunlit green tips, optional crisp snow frosting on upper ledges
      tmp.copy(deepCol).lerp(tipCol, THREE.MathUtils.clamp(rFrac * 0.75 + normY * 0.45, 0, 1));
      if (frosted) {
        const snowAmt = THREE.MathUtils.smoothstep(normY * 0.55 + armPrimary * 0.55 + rFrac * 0.25, 0.72, 1.08);
        tmp.lerp(snowCol, snowAmt * 0.88);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    } else {
      // Top apex or bottom center
      tmp.copy(normY > 0.5 ? (frosted ? snowCol : tipCol) : deepCol);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Organic flared tree trunk with sculpted buttress roots grounded solidly at y=0 */
function createFlaredTrunkGeo(topR: number, baseR: number, height: number, segs = 22): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(baseR * 1.56, 0),
    new THREE.Vector2(baseR * 1.24, height * 0.1),
    new THREE.Vector2(baseR * 0.96, height * 0.26),
    new THREE.Vector2(THREE.MathUtils.lerp(baseR, topR, 0.58), height * 0.62),
    new THREE.Vector2(topR, height),
  ];
  const geo = new THREE.LatheGeometry(pts, segs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.02) {
      const ang = Math.atan2(z, x);
      const t = y / Math.max(0.01, height);
      // Buttress root flutes fade smoothly up the trunk
      const rootFlare = (1 - THREE.MathUtils.smoothstep(t, 0, 0.35)) * (0.22 * Math.sin(ang * 5) + 0.08 * Math.cos(ang * 3));
      // Gentle natural organic lean curve
      const bendX = Math.sin(t * Math.PI) * 0.07;
      pos.setXYZ(i, x * (1 + rootFlare) + bendX, y, z * (1 + rootFlare));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Multi-tiered evergreen tree with sculpted bark, buttress roots & feathered alpha-cutout pine bough whorls */
function addEvergreenTree(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  disposables: Array<{ dispose: () => void }>,
  foliageHex = '#1a5236',
  frosted = false,
  baseY = 0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.scale.setScalar(scale);

  const barkTex = createBarkTexture(2);
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96, metalness: 0.0 });
  const pineTex = getPineBoughTexture(foliageHex, frosted, 4);
  const frondMat = new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.58,
    metalness: 0.02,
  });
  const innerCol = new THREE.Color(foliageHex).multiplyScalar(0.72);
  const coreMat = new THREE.MeshStandardMaterial({ color: innerCol, roughness: 0.88, metalness: 0.0 });

  const trunkGeo = createFlaredTrunkGeo(0.2, 0.42, 6.2, 18);
  const coreGeo = new THREE.ConeGeometry(0.92, 5.2, 12);
  disposables.push(trunkMat, frondMat, coreMat, trunkGeo, coreGeo);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.y = 4.2;
  g.add(core);

  const whorlSpecs = [
    { r: 2.65, droop: 0.65, fronds: 8, y: 2.2, rot: 0.15 },
    { r: 2.32, droop: 0.58, fronds: 8, y: 2.95, rot: 0.65 },
    { r: 1.98, droop: 0.52, fronds: 7, y: 3.7, rot: 1.25 },
    { r: 1.65, droop: 0.46, fronds: 7, y: 4.42, rot: 1.85 },
    { r: 1.32, droop: 0.38, fronds: 6, y: 5.08, rot: 2.45 },
    { r: 0.96, droop: 0.3, fronds: 6, y: 5.7, rot: 3.05 },
    { r: 0.64, droop: 0.22, fronds: 5, y: 6.25, rot: 3.65 },
  ];

  for (const w of whorlSpecs) {
    const wGeo = getPineFrondWhorlGeo(w.r, w.droop, w.fronds);
    const m = new THREE.Mesh(wGeo, frondMat);
    m.position.y = w.y;
    m.rotation.y = w.rot;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }

  parent.add(g);
}

function evalTerrainElevation(
  theme: RaceThemeId,
  wx: number,
  wz: number,
  halfWidth: number,
  prof: TrackSample
): number {
  const isCoastal = ['lilymarsh', 'pirate_cove'].includes(theme);
  const bankInner = isCoastal ? halfWidth + 0.55 : halfWidth + 2.6;
  const absZ = Math.abs(wz - prof.z);
  if (absZ <= bankInner) {
    return prof.y + (isCoastal ? -0.34 : -0.07);
  }
  const distOut = absZ - bankInner;
  const ramp = Math.min(1, distOut / 20);
  const farRamp = Math.max(0, (distOut - 26) / 60);
  const waveA = Math.sin(wx * 0.052 + wz * 0.044) * (isCoastal ? 0.28 : 0.62);
  const waveB = Math.cos(wx * 0.105 - wz * 0.078) * (isCoastal ? 0.16 : 0.34);
  const isValley = ['dragonpeak', 'safari', 'dirtarena', 'jungle', 'tiger_wilds', 'balloon_fest'].includes(theme);
  // Keep outer banks low and rolling so photographic horizon vistas remain completely unobstructed
  const ridgePeak = isCoastal ? 0.45 : isValley ? 2.4 : 1.6;
  const ridge = Math.min(
    ridgePeak + 0.85,
    Math.pow(farRamp, 1.35) * (ridgePeak + Math.sin(wx * 0.064 + wz * 0.03) * (isCoastal ? 0.25 : 0.85))
  );
  const endFade = wx < -45 || wx > TRACK_LENGTH + 45 ? 1.12 : 1.0;
  const h = prof.y + (ramp * ((isCoastal ? 0.18 : 0.38) + waveA + waveB) + ridge) * endFade - 0.05;
  return Math.max(prof.y + (isCoastal ? 0.05 : -0.06), h);
}

/** Instanced lush feathered pine bough forest conforming to curved track corridors */
function addPineForest(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  foliageHex: string,
  count: number,
  disposables: Array<{ dispose: () => void }>,
  frosted = false
): void {
  const isSnowy = frosted;
  const barkTex = createBarkTexture(2);
  const trunkGeo = createFlaredTrunkGeo(0.18, 0.4, 5.8, 12);
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96, metalness: 0.0 });
  const pineTex = getPineBoughTexture(foliageHex, isSnowy, 4);
  const frondMat = new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.62,
    metalness: 0.02,
  });

  const innerCol = new THREE.Color(foliageHex).multiplyScalar(0.58);
  const coreGeo = new THREE.ConeGeometry(1.18, 5.4, 9);
  const coreMat = new THREE.MeshStandardMaterial({ color: innerCol, roughness: 0.9, metalness: 0.0 });

  const tier1Geo = getPineFrondWhorlGeo(2.82, 0.66, 8);
  const tier2Geo = getPineFrondWhorlGeo(2.38, 0.58, 7);
  const tier3Geo = getPineFrondWhorlGeo(1.94, 0.5, 7);
  const tier4Geo = getPineFrondWhorlGeo(1.5, 0.42, 6);
  const tier5Geo = getPineFrondWhorlGeo(1.06, 0.32, 6);
  const tier6Geo = getPineFrondWhorlGeo(0.64, 0.2, 5);
  disposables.push(trunkGeo, trunkMat, frondMat, coreGeo, coreMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const cores = new THREE.InstancedMesh(coreGeo, coreMat, count);
  const tier1s = new THREE.InstancedMesh(tier1Geo, frondMat, count);
  const tier2s = new THREE.InstancedMesh(tier2Geo, frondMat, count);
  const tier3s = new THREE.InstancedMesh(tier3Geo, frondMat, count);
  const tier4s = new THREE.InstancedMesh(tier4Geo, frondMat, count);
  const tier5s = new THREE.InstancedMesh(tier5Geo, frondMat, count);
  const tier6s = new THREE.InstancedMesh(tier6Geo, frondMat, count);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -28 + rng(i * 3.1) * (TRACK_LENGTH + 72);
    getTrackProfile(theme, x, prof);
    const lateral = side * (halfWidth + 8.5 + rng(i * 5.7) * 38);
    const z = prof.z + lateral;
    const scale = 0.8 + rng(i * 7.3) * 0.98;
    const baseRot = rng(i * 11.1) * Math.PI * 2;
    const tiltX = (rng(i * 13.7) - 0.5) * 0.055;
    const tiltZ = (rng(i * 17.3) - 0.5) * 0.055;
    const terrainY = evalTerrainElevation(theme, x, z, halfWidth, prof);
    const groundY = terrainY - 0.35;

    dummy.position.set(x, groundY, z);
    dummy.rotation.set(tiltX, baseRot, tiltZ);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.y = groundY + 3.85 * scale;
    dummy.updateMatrix();
    cores.setMatrixAt(i, dummy.matrix);

    const tierHeights = [1.95, 2.85, 3.75, 4.62, 5.42, 6.08];
    const tierMeshes = [tier1s, tier2s, tier3s, tier4s, tier5s, tier6s];
    tint.setRGB(1, 1, 1).offsetHSL((rng(i * 2.9) - 0.5) * 0.025, 0, (rng(i * 6.7) - 0.5) * 0.12);

    for (let t = 0; t < tierMeshes.length; t++) {
      dummy.position.y = groundY + tierHeights[t] * scale;
      dummy.rotation.y = baseRot + t * 0.85;
      dummy.updateMatrix();
      tierMeshes[t].setMatrixAt(i, dummy.matrix);
      tierMeshes[t].setColorAt(i, tint);
    }
  }

  for (const im of [trunks, cores, tier1s, tier2s, tier3s, tier4s, tier5s, tier6s]) {
    im.computeBoundingSphere();
    parent.add(im);
  }
}

/** Instanced trackside boulders, lush grass tufts, wildflowers & low leafy shrubs for rich ground-level depth */
function addTracksideFloraAndRocks(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'>
): void {
  // Skip indoor / clean studio tracks where grass tufts would look unnatural
  if (theme === 'kitchen' || theme === 'laundry' || theme === 'vacuum_house' || theme === 'mug_cafe' || theme === 'uber_city' || theme === 'skyway') return;

  const isDesert = theme === 'safari' || theme === 'dirtarena';
  const isFantasy = theme === 'unicorn_kingdom' || theme === 'cat_garden' || theme === 'balloon_fest';

  const density = resolvedTier === 'high' ? 1.0 : resolvedTier === 'balanced' ? 0.65 : 0.35;
  const rockCount = Math.round(36 * density);
  const tuftCount = Math.round(96 * density);
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // Grounded multi-octave sculpted boulders with mineral normal relief
  const rockGeo = getSculptedBoulderGeo(0);
  const rockNorm = createSandstoneNormalTexture(maxAnisotropy);
  const rockColor = isDesert ? '#9c7150' : '#656966';
  const rockMat = new THREE.MeshStandardMaterial({
    color: rockColor,
    normalMap: rockNorm,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughness: 0.9,
    metalness: 0.04,
  });
  disposables.push(rockMat);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -18 + rng(i * 4.3 + 9.1) * (TRACK_LENGTH + 48);
    getTrackProfile(theme, x, prof);
    const lat = side * (halfWidth + 2.6 + rng(i * 7.1 + 2.3) * 18);
    const scX = 0.55 + rng(i * 5.3) * 1.25;
    const scY = 0.35 + rng(i * 6.7) * 0.65;
    const scZ = 0.55 + rng(i * 8.9) * 1.1;
    const groundY = evalTerrainElevation(theme, x, prof.z + lat, halfWidth, prof) - 0.14;
    dummy.position.set(x, groundY, prof.z + lat);
    dummy.rotation.set(0, rng(i * 11.7) * Math.PI * 2, 0);
    dummy.scale.set(scX, scY, scZ);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    tint.setRGB(1, 1, 1).offsetHSL(0, 0, (rng(i * 3.3) - 0.5) * 0.12);
    rocks.setColorAt(i, tint);
  }
  rocks.computeBoundingSphere();
  parent.add(rocks);

  // Alpha-cutout lush grass / desert sage / alpine reed & wildflower tufts
  if (tuftCount > 0) {
    const tuftGeo = getCrossedTuftGeo(1.05, 0.78);
    const baseHex = isDesert ? '#6d7f4b' : isFantasy ? '#32a866' : '#2d7a36';
    const tipHex = isDesert ? '#a9b574' : isFantasy ? '#84f0a8' : '#85d65c';
    const flowerHex = isFantasy ? '#ff72c6' : isDesert ? '#f2c14e' : '#fff08a';
    const grassTex = getGrassTuftTexture(baseHex, tipHex, flowerHex, maxAnisotropy);
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      alphaTest: 0.36,
      side: THREE.DoubleSide,
      roughness: 0.84,
      metalness: 0.0,
    });
    disposables.push(grassMat);

    const tufts = new THREE.InstancedMesh(tuftGeo, grassMat, tuftCount);
    for (let i = 0; i < tuftCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -14 + rng(i * 2.7 + 15.3) * (TRACK_LENGTH + 42);
      getTrackProfile(theme, x, prof);
      const lat = side * (halfWidth + 1.55 + rng(i * 6.3 + 4.1) * 14);
      const sc = 0.75 + rng(i * 9.7) * 0.95;
      const groundY = evalTerrainElevation(theme, x, prof.z + lat, halfWidth, prof) - 0.04;
      dummy.position.set(x, groundY, prof.z + lat);
      dummy.rotation.set(0, rng(i * 12.1) * Math.PI * 2, 0);
      dummy.scale.set(sc * 1.15, sc, sc * 1.15);
      dummy.updateMatrix();
      tufts.setMatrixAt(i, dummy.matrix);
      tint.setRGB(1, 1, 1).offsetHSL((rng(i * 5.1) - 0.5) * 0.04, 0, (rng(i * 8.3) - 0.5) * 0.14);
      tufts.setColorAt(i, tint);
    }
    tufts.computeBoundingSphere();
    parent.add(tufts);
  }
}

/** Soft drifting volumetric cumulus cloud deck floating high across the horizon sky */
function addVolumetricClouds(
  parent: THREE.Group,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  resolvedTier: Exclude<QualityTier, 'auto'>
): void {
  const count = resolvedTier === 'high' ? 16 : resolvedTier === 'balanced' ? 10 : 6;
  const cloudTex = getCloudPuffTexture(isNight);
  const cloudGeo = new THREE.PlaneGeometry(58, 28);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    opacity: isNight ? 0.55 : 0.86,
    depthWrite: false,
    fog: false,
    side: THREE.DoubleSide,
  });
  disposables.push(cloudGeo, cloudMat);

  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    const baseX = -110 + (i / count) * 320 + (rng(i * 7.7) - 0.5) * 28;
    const baseY = 58 + rng(i * 3.9) * 46;
    const side = i % 2 === 0 ? -1 : 1;
    const baseZ = side * (96 + rng(i * 5.3) * 95);
    const sc = 0.72 + rng(i * 11.1) * 1.15;
    m.position.set(baseX, baseY, baseZ);
    m.scale.set(sc * (1.1 + rng(i * 2.1) * 0.5), sc, 1);
    m.lookAt(TRACK_LENGTH * 0.5, baseY * 0.65, 0);
    parent.add(m);
    anim.clouds.push({
      mesh: m,
      baseX,
      baseY,
      baseZ,
      speed: 0.75 + rng(i * 13.3) * 1.15,
      span: 340,
    });
  }
}

function addSignpost(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  label: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  disposables: Array<{ dispose: () => void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;
  const postMat = new THREE.MeshStandardMaterial({ color: '#4d3321', roughness: 0.72, metalness: 0.12 });
  const signTex = createSignTexture(label, bgHex, textHex, borderHex);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.28 });
  const postGeo = new THREE.CylinderGeometry(0.14, 0.18, 3.6, 14);
  const plinthGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.34, 14);
  const frameGeo = makeRoundedBoxGeo(3.92, 1.38, 0.2, 0.09, 4);
  const boardGeo = new THREE.PlaneGeometry(3.68, 1.16);
  const capGeo = new THREE.SphereGeometry(0.22, 14, 12);
  const capMat = new THREE.MeshStandardMaterial({ color: borderHex, roughness: 0.2, metalness: 0.82 });
  disposables.push(postMat, signTex, signMat, postGeo, plinthGeo, frameGeo, boardGeo, capGeo, capMat);

  const post = new THREE.Mesh(postGeo, postMat);
  post.position.y = 1.8;
  post.castShadow = true;
  const plinth = new THREE.Mesh(plinthGeo, capMat);
  plinth.position.y = 0.17;
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 3.92;
  const frame = new THREE.Mesh(frameGeo, capMat);
  frame.position.y = 3.2;
  frame.castShadow = true;
  const boardFront = new THREE.Mesh(boardGeo, signMat);
  boardFront.position.set(0, 3.2, 0.11);
  const boardBack = new THREE.Mesh(boardGeo, signMat);
  boardBack.position.set(0, 3.2, -0.11);
  boardBack.rotation.y = Math.PI;
  g.add(post, plinth, cap, frame, boardFront, boardBack);
  parent.add(g);
}

/** Sculpted continuous undulating terrain with photographic 1K PBR shader breakup (ZERO neon mounds or tiling seams!) */
function addSculptedTerrain(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'>
): THREE.MeshStandardMaterial {
  const groundTex = createGroundTexture(theme, maxAnisotropy);
  const groundBump = createGroundBumpTexture(maxAnisotropy);
  const groundNormal = createGroundNormalTexture(maxAnisotropy);
  const segX = resolvedTier === 'performance' ? 84 : resolvedTier === 'balanced' ? 128 : 168;
  const segZ = resolvedTier === 'performance' ? 52 : resolvedTier === 'balanced' ? 84 : 112;
  const width = 520;
  const depth = 320;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  for (let i = 0; i < pos.count; i++) {
    const localX = pos.getX(i);
    const wz = pos.getZ(i);
    const wx = localX + TRACK_LENGTH * 0.5;
    getTrackProfile(theme, wx, prof);
    pos.setY(i, evalTerrainElevation(theme, wx, wz, halfWidth, prof));
  }
  geo.computeVertexNormals();

  // Neutral photographic vertex shading so 1K PBR grass/gravel/courtyard/castle maps render with natural depth (zero chalky pastel!)
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const vColors = new Float32Array(pos.count * 3);
  let lowHex = '#aeb6bc';
  let midHex = '#cfd6dc';
  let rockHex = '#7c8288';
  let crestHex = '#dfe5ea';
  if (theme === 'safari' || theme === 'dirtarena') {
    lowHex = '#bca286';
    midHex = '#d8c2a6';
    rockHex = '#967256';
    crestHex = '#e6d4bc';
  } else if (
    [
      'lilymarsh', 'pasture', 'cow_pasture', 'jungle', 'fox_woods',
      'panda_grove', 'banana_run', 'dog_park', 'cat_garden', 'turtle_park',
      'turkey_farm', 'pig_sty', 'frog_pond', 'snail_trail',
    ].includes(theme)
  ) {
    lowHex = '#9ea89a';
    midHex = '#c6cec2';
    rockHex = '#7a8275';
    crestHex = '#d4dcd0';
  } else if (['unicorn_kingdom', 'doughnut_bakery', 'ice_cream_coast', 'milk_express'].includes(theme)) {
    lowHex = '#bdb6c6';
    midHex = '#dcd6e2';
    rockHex = '#9c92a6';
    crestHex = '#eae4ef';
  } else if (['dragonpeak', 'candle_speedway', 'wizard_spire'].includes(theme)) {
    lowHex = '#887c8a';
    midHex = '#a89ca8';
    rockHex = '#665c68';
    crestHex = '#c0b0aa';
  } else if (['pirate_cove', 'regatta', 'duck_derby', 'glacier'].includes(theme)) {
    lowHex = '#9fb2be';
    midHex = '#c4d4de';
    rockHex = '#7c8e9a';
    crestHex = '#dce6ec';
  }
  const lowTint = new THREE.Color(lowHex);
  const midTint = new THREE.Color(midHex);
  const rockTint = new THREE.Color(rockHex);
  const crestTint = new THREE.Color(crestHex);
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i);
    const ny = Math.max(0, norm.getY(i));
    const slope = 1 - ny;
    cTmp.copy(lowTint).lerp(midTint, THREE.MathUtils.clamp((h + 1) / 5.5, 0, 1));
    if (slope > 0.14) {
      cTmp.lerp(rockTint, THREE.MathUtils.clamp((slope - 0.14) * 1.9, 0, 0.45));
    }
    if (h > 4) {
      cTmp.lerp(crestTint, THREE.MathUtils.clamp((h - 4) / 10, 0, 0.35));
    }
    vColors[i * 3] = cTmp.r;
    vColors[i * 3 + 1] = cTmp.g;
    vColors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));

  const rockNorm = theme === 'safari' || theme === 'dirtarena' ? createSandstoneNormalTexture(maxAnisotropy) : null;
  const isCoastal = ['lilymarsh', 'pirate_cove'].includes(theme);
  const mat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundBump,
    bumpScale: 0.22,
    normalMap: rockNorm ? rockNorm : groundNormal,
    normalScale: new THREE.Vector2(rockNorm ? 1.25 : 0.95, rockNorm ? 1.25 : 0.95),
    roughnessMap: null,
    vertexColors: true,
    roughness: rockNorm ? 0.88 : 0.84,
    metalness: 0.02,
  });
  mat.customProgramCacheKey = () => `lrbr-terrain-pbr-v2-${theme}`;
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
        vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vTerrainWorldPos;
        varying vec3 vTerrainWorldNorm;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec2 twp = vTerrainWorldPos.xz;
        float macroA = sin(twp.x * 0.068 + cos(twp.y * 0.054) * 1.4);
        float macroB = cos(twp.y * 0.092 - sin(twp.x * 0.048) * 1.3);
        float macroMix = clamp((macroA * 0.55 + macroB * 0.45) * 0.5 + 0.5, 0.0, 1.0);
        diffuseColor.rgb *= mix(0.84, 1.09, macroMix);
        float fineVar = sin(twp.x * 0.28 + twp.y * 0.21) * cos(twp.y * 0.34 - twp.x * 0.17);
        diffuseColor.rgb *= 0.96 + 0.05 * fineVar;
        float slopeAmt = clamp((1.0 - max(0.0, vTerrainWorldNorm.y) - 0.08) * 3.2, 0.0, 0.42);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.76, 0.74, 0.72), slopeAmt);
        ${isCoastal ? 'float shoreWet = smoothstep(1.2, -0.3, vTerrainWorldPos.y); diffuseColor.rgb *= mix(1.0, 0.72, shoreWet);' : ''}`
      );
  };
  disposables.push(groundTex, groundBump, groundNormal, geo, mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(TRACK_LENGTH * 0.5, 0, 0);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mat;
}

/** Subtle distant terrain apron feathering seamlessly into the painted panoramic vista (zero clay mountain rings!) */
function addDistantHorizon(
  parent: THREE.Group,
  theme: RaceThemeId,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'> = 'high'
): void {
  if (['kitchen', 'laundry', 'vacuum_house', 'mug_cafe', 'doughnut_bakery'].includes(theme)) {
    return;
  }

  const palette: Record<RaceThemeId, [string, string]> = {
    safari: ['#8c5b34', '#c89b6e'],
    lilymarsh: ['#2b543a', '#4d7a58'],
    dog_park: ['#36633d', '#5c8a5e'],
    dirtarena: ['#7c4628', '#b8825a'],
    suburbia: ['#3a5268', '#68849e'],
    dragonpeak: ['#33242e', '#623b3c'],
    turtle_park: ['#345e4a', '#5b8a70'],
    skyway: ['#3b4a5e', '#667a92'],
    balloon_fest: ['#2e5d48', '#56886c'],
    airship_harbor: ['#4a3c34', '#7a6452'],
    pirate_cove: ['#1d4e58', '#3c7882'],
    jungle: ['#183f2a', '#326344'],
    laundry: ['#385c78', '#6688a8'],
    pasture: ['#2e5c36', '#56885a'],
    cow_pasture: ['#325e34', '#5c8656'],
    fox_woods: ['#5c321c', '#8c5432'],
    tiger_wilds: ['#1e442c', '#3c6b48'],
    uber_city: ['#182234', '#30425c'],
    speedway: ['#223832', '#426056'],
    mug_cafe: ['#452c1f', '#7a523c'],
    cat_garden: ['#28563e', '#4c8062'],
    unicorn_kingdom: ['#56447a', '#8c74b8'],
    vacuum_house: ['#4a382c', '#7a5e4a'],
    kitchen: ['#593c2e', '#8c624d'],
    kettle_teahouse: ['#2e503e', '#567a62'],
    ice_cream_coast: ['#246278', '#4c8ca0'],
    banana_run: ['#5c4c1c', '#8a7636'],
    doughnut_bakery: ['#5e2c4a', '#a64b7c'],
    milk_express: ['#2c5076', '#567ca4'],
    panda_grove: ['#22422a', '#446e4c'],
    wizard_spire: ['#382256', '#62428c'],
    detective_alley: ['#28303c', '#4c5868'],
    candle_speedway: ['#5c3a18', '#8c5c2e'],
    supercar_gp: ['#1e2432', '#3c465a'],
  };
  const [innerHex, outerHex] = palette[theme];
  const angSegs = resolvedTier === 'performance' ? 72 : 120;
  const radSegs = resolvedTier === 'performance' ? 6 : 10;
  const geo = new THREE.PlaneGeometry(1, 1, angSegs, radSegs);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const cIn = new THREE.Color(isNight ? new THREE.Color(innerHex).multiplyScalar(0.7) : innerHex);
  const cOut = new THREE.Color(isNight ? new THREE.Color(outerHex).multiplyScalar(0.65) : outerHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) + 0.5;
    const v = pos.getY(i) + 0.5;
    const ang = u * Math.PI * 2;
    const undulate = Math.sin(ang * 7.0 + v * 2.0) * 0.45 + Math.cos(ang * 13.0) * 0.22;
    const arch = Math.sin(v * Math.PI);
    const h = -0.35 + arch * (0.85 + undulate) - v * 1.4;
    const radius = THREE.MathUtils.lerp(132, 198, v);
    pos.setXYZ(i, TRACK_LENGTH * 0.5 + Math.cos(ang) * radius, h, Math.sin(ang) * radius);
    tmp.copy(cIn).lerp(cOut, v);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const groundTex = createGroundTexture(theme, 2);
  const mat = new THREE.MeshStandardMaterial({
    map: groundTex,
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  disposables.push(groundTex, geo, mat);
  parent.add(new THREE.Mesh(geo, mat));
}

/** Built 3D curved smoothly beveled arch-profile curbs hugging every curved/undulating course */
function buildCurvedCurbGeometry(
  theme: RaceThemeId,
  side: -1 | 1,
  halfWidth: number,
  xStart: number,
  xEnd: number,
  steps: number,
  innerOffset: number,
  width: number,
  baseY: number,
  topY: number
): THREE.BufferGeometry {
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Smooth 8-point rounded-arch cross section so curbs gleam organically along every bend
  const midY = baseY + (topY - baseY) * 0.72;
  const shoulderY = baseY + (topY - baseY) * 0.94;
  const profilePts = [
    { d: 0, h: baseY },
    { d: width * 0.06, h: midY },
    { d: width * 0.16, h: shoulderY },
    { d: width * 0.34, h: topY },
    { d: width * 0.66, h: topY },
    { d: width * 0.84, h: shoulderY },
    { d: width * 0.94, h: midY },
    { d: width, h: baseY },
  ];
  const nPts = profilePts.length;

  const totalLen = xEnd - xStart;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const x = xStart + t * totalLen;
    getTrackProfile(theme, x, prof);
    const cosB = Math.cos(prof.bank);
    const sinB = Math.sin(prof.bank);

    for (let p = 0; p < nPts; p++) {
      const lat = side * (halfWidth + innerOffset + profilePts[p].d);
      const wy = prof.y + profilePts[p].h + lat * sinB;
      const wz = prof.z + lat * cosB;
      positions.push(x, wy, wz);
      uvs.push(t * 28, p / (nPts - 1));
    }
  }

  for (let s = 0; s < steps; s++) {
    const r0 = s * nPts;
    const r1 = (s + 1) * nPts;
    for (let p = 0; p < nPts - 1; p++) {
      const a = r0 + p;
      const b = r0 + p + 1;
      const c = r1 + p;
      const d = r1 + p + 1;
      if (side > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addTrackCurbs(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'> = 'high'
): void {
  const xStart = -19;
  const xEnd = TRACK_FINISH_X + 19;
  const steps = resolvedTier === 'performance' ? 84 : resolvedTier === 'balanced' ? 116 : 144;

  if (['lilymarsh', 'pirate_cove'].includes(theme)) {
    const stoneTex = createStoneWallTexture(maxAnisotropy, theme === 'pirate_cove' ? '#a69676' : '#8a8275');
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
    const copingMat = new THREE.MeshStandardMaterial({ color: '#aba294', roughness: 0.65 });
    disposables.push(stoneTex, stoneMat, copingMat);

    for (const side of [-1, 1] as const) {
      const wallGeo = buildCurvedCurbGeometry(theme, side, halfWidth, xStart, xEnd, steps, 0.05, 1.35, -0.22, 0.52);
      const capGeo = buildCurvedCurbGeometry(theme, side, halfWidth, xStart, xEnd, steps, -0.05, 1.55, 0.5, 0.66);
      disposables.push(wallGeo, capGeo);
      const wall = new THREE.Mesh(wallGeo, stoneMat);
      wall.receiveShadow = true;
      wall.castShadow = true;
      const cap = new THREE.Mesh(capGeo, copingMat);
      cap.receiveShadow = true;
      parent.add(wall, cap);
    }
    return;
  }

  let curbMat: THREE.MeshStandardMaterial;
  if (theme === 'speedway' || theme === 'uber_city') {
    const tex = createStripeTexture(theme === 'uber_city' ? '#16a34a' : '#d4202c', '#f8f6f2', maxAnisotropy, 18);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36 });
  } else if (theme === 'supercar_gp') {
    const tex = createStripeTexture('#06b6d4', '#f8fafc', maxAnisotropy, 20);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.3 });
  } else if (theme === 'skyway') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.24, metalness: 0.55 });
  } else if (theme === 'unicorn_kingdom') {
    const tex = createStripeTexture('#f59e0b', '#fff9f2', maxAnisotropy, 16);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.24, metalness: 0.45 });
  } else if (theme === 'doughnut_bakery' || theme === 'ice_cream_coast') {
    const tex = createStripeTexture('#f472b6', '#fff8ee', maxAnisotropy, 18);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.26 });
  } else if (theme === 'banana_run') {
    const tex = createStripeTexture('#eab308', '#fef9c3', maxAnisotropy, 14);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.42 });
  } else if (theme === 'panda_grove') {
    const tex = createStoneWallTexture(maxAnisotropy, '#4d8b55');
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
  } else if (theme === 'wizard_spire') {
    const tex = createStripeTexture('#9333ea', '#fbbf24', maxAnisotropy, 14);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.32, metalness: 0.35 });
  } else if (theme === 'candle_speedway') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.34, metalness: 0.65 });
  } else if (theme === 'milk_express') {
    const tex = createStripeTexture('#3b82f6', '#ffffff', maxAnisotropy, 14);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
  } else if (theme === 'detective_alley') {
    const tex = createStoneWallTexture(maxAnisotropy, '#475569');
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 });
  } else if (theme === 'dragonpeak') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#5b3a42', roughness: 0.75 });
  } else if (theme === 'safari' || theme === 'dirtarena') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#b46a32', roughness: 0.78 });
  } else if (theme === 'airship_harbor') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.38, metalness: 0.55 });
  } else {
    const tex = createStoneWallTexture(maxAnisotropy, '#7d8898');
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.76 });
  }
  disposables.push(curbMat);

  for (const side of [-1, 1] as const) {
    const curbGeo = buildCurvedCurbGeometry(theme, side, halfWidth, xStart, xEnd, steps, -0.05, 0.9, -0.06, 0.22);
    disposables.push(curbGeo);
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.receiveShadow = true;
    parent.add(curb);
  }
}

/** Stadium grandstand audience — grounded cleanly on stadium tiers in motorsport arenas ONLY (never on nature trails, ponds, or kitchen counters) */
function addTracksideSpectators(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  qualityTier: Exclude<QualityTier, 'auto'> = 'high'
): void {
  if (!['speedway', 'dirtarena', 'supercar_gp'].includes(theme)) {
    return;
  }

  const count =
    qualityTier === 'performance' ? 36 : qualityTier === 'balanced' ? 72 : 108;
  const faceTextures = [0, 1, 2, 3].map((v) => createSpectatorFaceTexture(v));

  // Tailored stadium jacket & athletic racing hoodie silhouette
  const coatPts = [
    new THREE.Vector2(0.0, -0.42),
    new THREE.Vector2(0.28, -0.42),
    new THREE.Vector2(0.32, -0.34),
    new THREE.Vector2(0.28, -0.14),
    new THREE.Vector2(0.23, 0.04),
    new THREE.Vector2(0.26, 0.22),
    new THREE.Vector2(0.27, 0.34),
    new THREE.Vector2(0.16, 0.41),
    new THREE.Vector2(0.12, 0.45),
    new THREE.Vector2(0.0, 0.45),
  ];
  const bodyGeo = new THREE.LatheGeometry(coatPts, 20);
  bodyGeo.computeVertexNormals();

  // Egg-proportioned head slightly taller than wide so painted faces read like real people
  const headGeo = new THREE.SphereGeometry(0.215, 22, 16);
  headGeo.scale(0.95, 1.08, 0.92);

  // Sculpted hair cap covering back, temples, and sides (open over the front face along +X!)
  const hairGeo = new THREE.SphereGeometry(0.228, 18, 14, Math.PI * 0.42, Math.PI * 1.16, 0.14, Math.PI * 0.72);
  hairGeo.scale(0.97, 1.06, 0.97);
  // Orient open face cut cleanly along +X
  hairGeo.rotateY(Math.PI);

  // Athletic racing cap dome silhouette
  const hatPts = [
    new THREE.Vector2(0.225, -0.02),
    new THREE.Vector2(0.252, 0.03),
    new THREE.Vector2(0.255, 0.085),
    new THREE.Vector2(0.228, 0.125),
    new THREE.Vector2(0.21, 0.2),
    new THREE.Vector2(0.145, 0.275),
    new THREE.Vector2(0.06, 0.31),
    new THREE.Vector2(0.0, 0.315),
  ];
  const hatGeo = new THREE.LatheGeometry(hatPts, 18);
  hatGeo.computeVertexNormals();

  const pomGeo = new THREE.SphereGeometry(0.072, 12, 10);

  const scarfGeo = new THREE.TorusGeometry(0.175, 0.062, 10, 20);
  scarfGeo.rotateX(Math.PI / 2);

  const scarfTailGeo = new THREE.CapsuleGeometry(0.042, 0.28, 6, 10);
  scarfTailGeo.scale(0.6, 1.0, 1.35);

  // Helper to merge arbitrary non-indexed/indexed sub-geometries into a single GPU-instanced BufferGeometry
  const mergeGeos = (parts: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const nonIdx = parts.map((p) => {
      const g = p.index ? p.toNonIndexed() : p;
      if (!g.attributes.normal) g.computeVertexNormals();
      return g;
    });
    let totalVerts = 0;
    for (const g of nonIdx) totalVerts += g.attributes.position.count;
    const pos = new Float32Array(totalVerts * 3);
    const norm = new Float32Array(totalVerts * 3);
    let offset = 0;
    for (const g of nonIdx) {
      const pArr = g.attributes.position.array as Float32Array;
      const nArr = g.attributes.normal.array as Float32Array;
      pos.set(pArr, offset * 3);
      norm.set(nArr, offset * 3);
      offset += g.attributes.position.count;
      g.dispose();
    }
    for (const p of parts) {
      if (p.index) p.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    return out;
  };

  // Separate sculpted 3D ears (skin-matched) and rosy sculpted 3D button nose (warm coral pop)
  const noseGeo = new THREE.SphereGeometry(0.038, 12, 10);
  noseGeo.scale(1.18, 0.92, 0.8);
  noseGeo.translate(0.208, -0.015, 0);
  const earL = new THREE.SphereGeometry(0.056, 10, 8);
  earL.scale(0.45, 1.1, 0.65);
  earL.translate(-0.01, -0.01, 0.198);
  const earR = new THREE.SphereGeometry(0.056, 10, 8);
  earR.scale(0.45, 1.1, 0.65);
  earR.translate(-0.01, -0.01, -0.198);
  const earsGeo = mergeGeos([earL, earR]);

  // Sculpted 3D eyeglasses frames (twin torus rims + bridge + delicate temples) worn by 1 in 4 fans
  const rimL = new THREE.TorusGeometry(0.052, 0.008, 8, 18);
  rimL.rotateY(Math.PI / 2);
  rimL.translate(0.202, 0.032, 0.072);
  const rimR = new THREE.TorusGeometry(0.052, 0.008, 8, 18);
  rimR.rotateY(Math.PI / 2);
  rimR.translate(0.202, 0.032, -0.072);
  const bridge = new THREE.CylinderGeometry(0.007, 0.007, 0.044, 6);
  bridge.rotateX(Math.PI / 2);
  bridge.translate(0.208, 0.042, 0);
  const templeL = new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6);
  templeL.rotateZ(Math.PI / 2);
  templeL.translate(0.125, 0.036, 0.125);
  const templeR = new THREE.CylinderGeometry(0.006, 0.006, 0.16, 6);
  templeR.rotateZ(Math.PI / 2);
  templeR.translate(0.125, 0.036, -0.125);
  const glassesGeo = mergeGeos([rimL, rimR, bridge, templeL, templeR]);

  // Distinct sculpted beard & ponytail accents for diverse real-person silhouettes
  const beardGeo = new THREE.SphereGeometry(0.145, 14, 10);
  beardGeo.scale(0.85, 0.78, 0.92);
  beardGeo.translate(0.105, -0.125, 0);

  const ponytailGeo = new THREE.CapsuleGeometry(0.072, 0.24, 6, 10);
  ponytailGeo.rotateZ(-0.32);
  ponytailGeo.translate(-0.24, -0.05, 0);

  // Coat placket + plush fur-trimmed collar merged into one instanced layer
  const furCollarG = new THREE.TorusGeometry(0.215, 0.052, 10, 20);
  furCollarG.rotateX(Math.PI / 2);
  furCollarG.translate(0, 0.36, 0);
  const btn1 = new THREE.SphereGeometry(0.032, 8, 6);
  btn1.translate(0.268, 0.18, 0);
  const btn2 = new THREE.SphereGeometry(0.032, 8, 6);
  btn2.translate(0.258, 0.03, 0);
  const btn3 = new THREE.SphereGeometry(0.032, 8, 6);
  btn3.translate(0.285, -0.13, 0);
  const coatTrimGeo = mergeGeos([furCollarG, btn1, btn2, btn3]);

  // Tapered sleeves pivoted at shoulder (y = 0) extending downward/outward
  const armGeo = new THREE.CapsuleGeometry(0.066, 0.36, 6, 12);
  armGeo.translate(0, -0.18, 0);

  // REAL SCULPTED 5-FINGER WAVING HAND (contoured palm + angled thumb + 4 distinct spread cheering fingers!)
  const makeHandGeo = (side: number) => {
    const hParts: THREE.BufferGeometry[] = [];
    const palm = new THREE.SphereGeometry(0.058, 12, 10);
    palm.scale(0.62, 1.02, 0.92);
    palm.translate(0, -0.035, 0);
    hParts.push(palm);
    // 4 spread cheering fingers (index, middle, ring, pinky)
    const fSpecs: Array<[number, number, number, number, number]> = [
      [0.028, -0.095, -side * 0.012, 0.28, 0.072],
      [0.008, -0.106, 0.0, 0.07, 0.088],
      [-0.012, -0.1, side * 0.01, -0.1, 0.078],
      [-0.03, -0.084, side * 0.018, -0.28, 0.058],
    ];
    for (const [fx, fy, fz, rz, fl] of fSpecs) {
      const fg = new THREE.CapsuleGeometry(0.014, fl, 5, 8);
      fg.rotateZ(rz);
      fg.translate(fx, fy, fz);
      hParts.push(fg);
    }
    // Opposable angled thumb facing forward (+X)
    const th = new THREE.CapsuleGeometry(0.016, 0.048, 5, 8);
    th.rotateZ(-0.85);
    th.translate(0.048, -0.038, -side * 0.014);
    hParts.push(th);
    return mergeGeos(hParts);
  };
  const handLGeo = makeHandGeo(1);
  const handRGeo = makeHandGeo(-1);

  // Combined sculpted trouser pair (left + right legs spaced smoothly on Z axis since forward is +X)
  const legSinglePts = [
    new THREE.Vector2(0.0, -0.34),
    new THREE.Vector2(0.075, -0.34),
    new THREE.Vector2(0.095, -0.02),
    new THREE.Vector2(0.11, 0.16),
    new THREE.Vector2(0.0, 0.16),
  ];
  const legLGeo = new THREE.LatheGeometry(legSinglePts, 14);
  legLGeo.translate(0, 0, 0.125);
  const legRGeo = new THREE.LatheGeometry(legSinglePts, 14);
  legRGeo.translate(0, 0, -0.125);

  // Merge both leg pairs into one clean BufferGeometry so 1 draw call renders all spectators' legs!
  const mergePair = (a: THREE.BufferGeometry, b: THREE.BufferGeometry): THREE.BufferGeometry => {
    const posA = a.attributes.position.array as Float32Array;
    const posB = b.attributes.position.array as Float32Array;
    const normA = a.attributes.normal.array as Float32Array;
    const normB = b.attributes.normal.array as Float32Array;
    const idxA = a.index!.array;
    const idxB = b.index!.array;
    const vCountA = a.attributes.position.count;
    const mergedPos = new Float32Array(posA.length + posB.length);
    mergedPos.set(posA, 0);
    mergedPos.set(posB, posA.length);
    const mergedNorm = new Float32Array(normA.length + normB.length);
    mergedNorm.set(normA, 0);
    mergedNorm.set(normB, normA.length);
    const mergedIdx = new Uint16Array(idxA.length + idxB.length);
    mergedIdx.set(idxA, 0);
    for (let k = 0; k < idxB.length; k++) mergedIdx[idxA.length + k] = idxB[k] + vCountA;
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
    out.setIndex(new THREE.BufferAttribute(mergedIdx, 1));
    a.dispose();
    b.dispose();
    return out;
  };
  const legsGeo = mergePair(legLGeo, legRGeo);

  // Combined cuffed winter boots pair facing +X
  const bootL = new THREE.CapsuleGeometry(0.082, 0.14, 6, 12);
  bootL.rotateZ(Math.PI / 2);
  bootL.scale(1.0, 0.85, 0.92);
  bootL.translate(0.06, 0, 0.125);
  const bootR = new THREE.CapsuleGeometry(0.082, 0.14, 6, 12);
  bootR.rotateZ(Math.PI / 2);
  bootR.scale(1.0, 0.85, 0.92);
  bootR.translate(0.06, 0, -0.125);
  const bootsGeo = mergePair(bootL, bootR);

  // Cheering pennant flag pole & sculpted curved triangular pennant banner
  const poleGeo = new THREE.CylinderGeometry(0.018, 0.022, 0.72, 8);
  poleGeo.translate(0, 0.36, 0);
  const flagShape = new THREE.Shape();
  flagShape.moveTo(0, 0);
  flagShape.lineTo(0.46, -0.12);
  flagShape.quadraticCurveTo(0.24, -0.22, 0, -0.26);
  flagShape.closePath();
  const flagGeo = new THREE.ShapeGeometry(flagShape);
  flagGeo.translate(0, 0.72, 0);

  // Shared high-detail fabric maps give every jacket and scarf visible weave, fiber relief and natural roughness.
  const crowdCloth = createClothTexturePair('#ffffff', '#d9d9d9', '#ffffff', 8, 'felt');
  const crowdKnit = createKnitTexturePair('#ffffff', '#dedede', 8);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: crowdCloth.map,
    normalMap: crowdCloth.normalMap,
    roughnessMap: crowdCloth.roughnessMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.78,
    metalness: 0.03,
    envMapIntensity: 1.15,
  });
  const coatTrimMat = new THREE.MeshStandardMaterial({ color: '#f8f3ea', roughness: 0.88, envMapIntensity: 1.05 });
  const headMats = faceTextures.map(
    (tex) => new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: 0.42, envMapIntensity: 1.15 })
  );
  const earMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.46, envMapIntensity: 1.1 });
  const noseMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.38, envMapIntensity: 1.15 });
  const glassesMat = new THREE.MeshStandardMaterial({ color: '#e6eef8', roughness: 0.14, metalness: 0.86, envMapIntensity: 1.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 1.1 });
  const hatMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, envMapIntensity: 1.05 });
  const pomMat = new THREE.MeshStandardMaterial({ color: '#fcf8f2', roughness: 0.9, envMapIntensity: 1.0 });
  const scarfMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: crowdKnit.map,
    normalMap: crowdKnit.normalMap,
    roughnessMap: crowdKnit.roughnessMap,
    normalScale: new THREE.Vector2(0.62, 0.62),
    roughness: 0.84,
    envMapIntensity: 1.12,
  });
  const legMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.76, envMapIntensity: 1.08 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.34, metalness: 0.14, envMapIntensity: 1.38 });
  const poleMat = new THREE.MeshStandardMaterial({ color: '#6b472d', roughness: 0.58, envMapIntensity: 1.15 });
  const flagMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.48, side: THREE.DoubleSide, envMapIntensity: 1.12 });

  disposables.push(
    ...faceTextures,
    bodyGeo,
    coatTrimGeo,
    headGeo,
    earsGeo,
    noseGeo,
    glassesGeo,
    hairGeo,
    beardGeo,
    ponytailGeo,
    hatGeo,
    pomGeo,
    scarfGeo,
    scarfTailGeo,
    armGeo,
    handLGeo,
    handRGeo,
    legsGeo,
    bootsGeo,
    poleGeo,
    flagGeo,
    bodyMat,
    coatTrimMat,
    ...headMats,
    earMat,
    noseMat,
    glassesMat,
    hairMat,
    hatMat,
    pomMat,
    scarfMat,
    legMat,
    bootMat,
    poleMat,
    flagMat
  );

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const coatTrims = new THREE.InstancedMesh(coatTrimGeo, coatTrimMat, count);
  const heads = headMats.map((hm) => new THREE.InstancedMesh(headGeo, hm, count));
  const ears = new THREE.InstancedMesh(earsGeo, earMat, count);
  const noses = new THREE.InstancedMesh(noseGeo, noseMat, count);
  const glasses = new THREE.InstancedMesh(glassesGeo, glassesMat, count);
  const hair = new THREE.InstancedMesh(hairGeo, hairMat, count);
  const beards = new THREE.InstancedMesh(beardGeo, hairMat, count);
  const ponytails = new THREE.InstancedMesh(ponytailGeo, hairMat, count);
  const hats = new THREE.InstancedMesh(hatGeo, hatMat, count);
  const pomPoms = new THREE.InstancedMesh(pomGeo, pomMat, count);
  const scarves = new THREE.InstancedMesh(scarfGeo, scarfMat, count);
  const scarfTails = new THREE.InstancedMesh(scarfTailGeo, scarfMat, count);
  const armLs = new THREE.InstancedMesh(armGeo, bodyMat, count);
  const armRs = new THREE.InstancedMesh(armGeo, bodyMat, count);
  const gloveLs = new THREE.InstancedMesh(handLGeo, scarfMat, count);
  const gloveRs = new THREE.InstancedMesh(handRGeo, scarfMat, count);
  const legs = new THREE.InstancedMesh(legsGeo, legMat, count);
  const boots = new THREE.InstancedMesh(bootsGeo, bootMat, count);
  const flags = new THREE.InstancedMesh(flagGeo, flagMat, count);
  const flagPoles = new THREE.InstancedMesh(poleGeo, poleMat, count);

  const jacketPalette =
    theme === 'speedway'
      ? ['#991b1b', '#1e3a5f', '#475569', '#2b4c3f', '#78350f', '#cbd5e1']
      : theme === 'supercar_gp'
      ? ['#1e293b', '#0f4c81', '#881337', '#334155', '#374151', '#d1d5db']
      : ['#6b3416', '#365314', '#1e3a5f', '#78350f', '#44403c', '#9a3412'];
  const scarfPalette = ['#e2e8f0', '#94a3b8', '#b91c1c', '#1d4ed8', '#b45309', '#475569'];
  const hairPalette = ['#231712', '#4a3022', '#7a4b2a', '#b88246', '#8c3322', '#353538', '#d4ad6e'];
  const pantPalette = ['#212836', '#2c3d57', '#3a342e', '#4d3a2f', '#253530'];
  const bootPalette = ['#2b1e16', '#4a2c1c', '#1f232c', '#6b3e26'];
  const skinTones = ['#f8d8c2', '#efc4a3', '#dba27c', '#bc7f56', '#8f5938', '#f3ccb0'];

  const basePos = new Float32Array(count * 3);
  const scales = new Float32Array(count);
  const phases = new Float32Array(count);
  const sides = new Float32Array(count);
  const col = new THREE.Color();
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  const exprIdx = new Uint8Array(count);

  // Align stadium spectators cleanly onto the actual grandstand bays & stepped concrete risers
  const standDefs =
    theme === 'speedway'
      ? [
          { cx: 24, w: 14.2, zOff: halfWidth + 8.5 },
          { cx: 62, w: 14.2, zOff: halfWidth + 8.5 },
        ]
      : theme === 'dirtarena'
      ? [{ cx: 28, w: 13.4, zOff: halfWidth + 8.5 }]
      : [
          { cx: 8, w: 14.0, zOff: halfWidth + 12.0 },
          { cx: 34, w: 14.0, zOff: halfWidth + 12.0 },
          { cx: 60, w: 14.0, zOff: halfWidth + 12.0 },
          { cx: 86, w: 14.0, zOff: halfWidth + 12.0 },
        ];

  for (let i = 0; i < count; i++) {
    const side = -1;
    const stand = standDefs[i % standDefs.length];
    const crowdRow = Math.floor(i / standDefs.length) % 3;
    const x = stand.cx + (rng(i * 4.7) - 0.5) * stand.w;
    getTrackProfile(theme, x, prof);
    const z = prof.z + side * (stand.zOff + 3.4 + crowdRow * 1.4);
    const sc = 0.86 + rng(i * 5.9) * 0.18;
    const yBase = prof.y + 1.85 + crowdRow * 1.1;

    basePos[i * 3] = x;
    basePos[i * 3 + 1] = yBase;
    basePos[i * 3 + 2] = z;
    scales[i] = sc;
    phases[i] = rng(i * 9.1) * Math.PI * 2;
    sides[i] = side;
    exprIdx[i] = (i * 3 + (i >> 2)) % 4;

    const jacketCol = jacketPalette[i % jacketPalette.length];
    const scarfCol = scarfPalette[(i + 1) % scarfPalette.length];
    const skinCol = skinTones[(i * 3) % skinTones.length];
    const hairCol = hairPalette[(i * 5) % hairPalette.length];
    col.set(jacketCol);
    bodies.setColorAt(i, col);
    armLs.setColorAt(i, col);
    armRs.setColorAt(i, col);

    col.set(i % 2 === 0 ? '#f6f0e4' : '#e0d6c6');
    coatTrims.setColorAt(i, col);

    col.set(skinCol);
    for (const hMesh of heads) hMesh.setColorAt(i, col);
    ears.setColorAt(i, col);
    // Slightly warmer rosy nose so it sculpturally pops from every camera distance
    col.set(skinCol).lerp(new THREE.Color('#df7c72'), 0.42);
    noses.setColorAt(i, col);
    // Dark tortoiseshell / brushed gold eyewear frames
    col.set(i % 8 === 2 ? '#c99c4a' : '#241b16');
    glasses.setColorAt(i, col);

    col.set(hairCol);
    hair.setColorAt(i, col);
    beards.setColorAt(i, col);
    ponytails.setColorAt(i, col);

    col.set(jacketPalette[(i + 2) % jacketPalette.length]);
    hats.setColorAt(i, col);
    flags.setColorAt(i, col);

    col.set(scarfCol);
    scarves.setColorAt(i, col);
    scarfTails.setColorAt(i, col);
    // Natural mix of bare hands & colorful racing gloves!
    col.set(i % 3 === 0 ? skinCol : scarfCol);
    gloveLs.setColorAt(i, col);
    gloveRs.setColorAt(i, col);

    col.set(pantPalette[(i * 7) % pantPalette.length]);
    legs.setColorAt(i, col);

    col.set(bootPalette[(i * 3 + 1) % bootPalette.length]);
    boots.setColorAt(i, col);
  }

  for (const im of [
    bodies,
    coatTrims,
    ...heads,
    ears,
    noses,
    glasses,
    hair,
    beards,
    ponytails,
    hats,
    pomPoms,
    scarves,
    scarfTails,
    armLs,
    armRs,
    gloveLs,
    gloveRs,
    legs,
    boots,
    flags,
    flagPoles,
  ]) {
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    parent.add(im);
  }

  anim.spectators = {
    bodies,
    coatTrims,
    heads,
    ears,
    noses,
    glasses,
    hair,
    beards,
    ponytails,
    hats,
    pomPoms,
    scarves,
    scarfTails,
    armLs,
    armRs,
    gloveLs,
    gloveRs,
    legs,
    boots,
    flags,
    flagPoles,
    basePos,
    scales,
    phases,
    sides,
    exprIdx,
    count,
  };

  // Run one initial pose placement so frame 0 renders every spectator fully assembled!
  const pose = (t: number) => {
    for (let i = 0; i < count; i++) {
      const sc = scales[i];
      const side = sides[i];
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      // +X faces straight at the track! side>0 (at +Z) needs +PI/2 to face -Z; side<0 needs -PI/2 to face +Z
      const faceYaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      const cosY = Math.cos(faceYaw);
      const sinY = Math.sin(faceYaw);
      const put = (lx: number, ly: number, lz: number) => {
        _specDummy.position.set(
          bx + (lx * cosY + lz * sinY) * sc,
          by + ly * sc,
          bz + (-lx * sinY + lz * cosY) * sc
        );
      };

      put(0, 0, 0);
      _specDummy.rotation.order = 'YXZ';
      _specDummy.rotation.set(0, faceYaw, 0);
      _specDummy.scale.setScalar(sc);
      _specDummy.updateMatrix();
      bodies.setMatrixAt(i, _specDummy.matrix);
      coatTrims.setMatrixAt(i, _specDummy.matrix);

      put(0, -0.38, 0);
      _specDummy.updateMatrix();
      legs.setMatrixAt(i, _specDummy.matrix);

      put(0, -0.71, 0);
      _specDummy.updateMatrix();
      boots.setMatrixAt(i, _specDummy.matrix);

      put(0, 0.62, 0);
      _specDummy.updateMatrix();
      hair.setMatrixAt(i, _specDummy.matrix);
      ears.setMatrixAt(i, _specDummy.matrix);
      noses.setMatrixAt(i, _specDummy.matrix);
      const myExpr = exprIdx[i];
      for (let e = 0; e < 4; e++) {
        _specDummy.scale.setScalar(e === myExpr ? sc : 0.0001);
        _specDummy.updateMatrix();
        heads[e].setMatrixAt(i, _specDummy.matrix);
      }
      _specDummy.scale.setScalar(i % 4 === 2 ? sc : 0.0001);
      _specDummy.updateMatrix();
      glasses.setMatrixAt(i, _specDummy.matrix);
      _specDummy.scale.setScalar(i % 5 === 1 ? sc : 0.0001);
      _specDummy.updateMatrix();
      beards.setMatrixAt(i, _specDummy.matrix);
      _specDummy.scale.setScalar(i % 3 === 2 ? sc : 0.0001);
      _specDummy.updateMatrix();
      ponytails.setMatrixAt(i, _specDummy.matrix);
      // Varied natural crowd: NO forced pink winter bobble hats or identical scarves!
      const wearsHat = i % 3 === 0;
      const wearsScarf = i % 3 === 1;
      _specDummy.scale.setScalar(wearsHat ? sc : 0.0001);
      put(0, 0.79, 0);
      _specDummy.updateMatrix();
      hats.setMatrixAt(i, _specDummy.matrix);

      _specDummy.scale.setScalar(0.0001);
      put(0, 1.14, 0);
      _specDummy.updateMatrix();
      pomPoms.setMatrixAt(i, _specDummy.matrix);

      _specDummy.scale.setScalar(wearsScarf ? sc : 0.0001);
      put(0, 0.42, 0);
      _specDummy.updateMatrix();
      scarves.setMatrixAt(i, _specDummy.matrix);

      put(0.21, 0.24, 0.1);
      _specDummy.rotation.set(0.18, faceYaw, 0.22);
      _specDummy.updateMatrix();
      scarfTails.setMatrixAt(i, _specDummy.matrix);
      _specDummy.scale.setScalar(sc);

      const wave = t * 3.8 + phases[i];
      const rxL = -2.35 + Math.sin(wave) * 0.28;
      const rxR = 2.15 + Math.cos(wave * 0.9) * 0.32;
      const armLen = 0.4;
      const wLy = 0.3 - Math.cos(rxL) * armLen;
      const wLz = 0.31 - Math.sin(rxL) * armLen;
      const wRy = 0.3 - Math.cos(rxR) * armLen;
      const wRz = -0.31 - Math.sin(rxR) * armLen;

      put(0, 0.3, 0.31);
      _specDummy.rotation.set(rxL, faceYaw, 0);
      _specDummy.updateMatrix();
      armLs.setMatrixAt(i, _specDummy.matrix);

      put(0, wLy, wLz);
      _specDummy.rotation.set(rxL, faceYaw, 0);
      _specDummy.updateMatrix();
      gloveLs.setMatrixAt(i, _specDummy.matrix);

      put(0, 0.3, -0.31);
      _specDummy.rotation.set(rxR, faceYaw, 0);
      _specDummy.updateMatrix();
      armRs.setMatrixAt(i, _specDummy.matrix);

      put(0, wRy, wRz);
      _specDummy.rotation.set(rxR, faceYaw, 0);
      _specDummy.updateMatrix();
      gloveRs.setMatrixAt(i, _specDummy.matrix);

      const hasFlag = i % 4 === 0;
      put(0.02, wRy, wRz);
      _specDummy.rotation.set(0.22, faceYaw, 0.12);
      _specDummy.scale.setScalar(hasFlag ? sc : 0.0001);
      _specDummy.updateMatrix();
      flagPoles.setMatrixAt(i, _specDummy.matrix);
      flags.setMatrixAt(i, _specDummy.matrix);
    }
    for (const im of [
      bodies,
      coatTrims,
      ...heads,
      ears,
      noses,
      glasses,
      hair,
      beards,
      ponytails,
      hats,
      pomPoms,
      scarves,
      scarfTails,
      armLs,
      armRs,
      gloveLs,
      gloveRs,
      legs,
      boots,
      flags,
      flagPoles,
    ]) {
      im.instanceMatrix.needsUpdate = true;
    }
  };
  pose(0);
}

/** Graceful soaring sky birds with sculpted teardrop bodies, fanned tails, beaks, and animated arched flapping wings */
function addSkyBirds(
  parent: THREE.Group,
  theme: RaceThemeId,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const count = theme === 'kitchen' || theme === 'laundry' || theme === 'vacuum_house' || theme === 'mug_cafe' ? 0 : 12;
  if (count === 0) return;

  // Sculpted bird body oriented along +X flight direction
  const bodyPts = [
    new THREE.Vector2(0.0, -0.44),
    new THREE.Vector2(0.06, -0.34),
    new THREE.Vector2(0.115, -0.1),
    new THREE.Vector2(0.125, 0.14),
    new THREE.Vector2(0.088, 0.34),
    new THREE.Vector2(0.036, 0.44),
    new THREE.Vector2(0.0, 0.47),
  ];
  const bodyGeo = new THREE.LatheGeometry(bodyPts, 14);
  bodyGeo.rotateZ(-Math.PI / 2);
  bodyGeo.scale(1.0, 0.78, 0.85);
  bodyGeo.computeVertexNormals();

  const beakGeo = new THREE.ConeGeometry(0.032, 0.18, 8);
  beakGeo.rotateZ(-Math.PI / 2);
  beakGeo.translate(0.54, 0.01, 0);

  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.42, 0.19);
  tailShape.quadraticCurveTo(-0.46, 0.08, -0.36, 0);
  tailShape.quadraticCurveTo(-0.46, -0.08, -0.42, -0.19);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape, 8);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.translate(-0.34, 0.015, 0);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.16, 0);
  wingShape.quadraticCurveTo(0.24, 0.38, 0.04, 0.92);
  wingShape.quadraticCurveTo(-0.08, 1.06, -0.18, 0.98);
  wingShape.quadraticCurveTo(-0.18, 0.62, -0.16, 0.32);
  wingShape.quadraticCurveTo(-0.22, 0.12, -0.18, 0);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 8,
  });
  wingGeo.rotateX(Math.PI / 2);
  wingGeo.computeVertexNormals();

  const palette =
    theme === 'lilymarsh' || theme === 'pirate_cove' || theme === 'ice_cream_coast'
      ? ['#ffffff', '#e8f4fc', '#cbd9e6']
      : theme === 'unicorn_kingdom' || theme === 'balloon_fest' || theme === 'cat_garden'
      ? ['#fff5fc', '#ffd1eb', '#d9f4ff', '#fff2c2']
      : theme === 'safari' || theme === 'dirtarena' || theme === 'dragonpeak' || theme === 'fox_woods'
      ? ['#fff6e8', '#d9986a', '#8c5d3f', '#f4d3b0']
      : isNight
      ? ['#f2f6ff', '#d8e4ff', '#fff3d6']
      : ['#ffffff', '#f2f5fa', '#e6edf7'];

  const beakMat = new THREE.MeshStandardMaterial({ color: '#f0a630', roughness: 0.45 });
  const bodyMats = palette.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: hex,
        roughness: 0.65,
        emissive: isNight ? new THREE.Color(hex) : new THREE.Color('#000000'),
        emissiveIntensity: isNight ? 0.24 : 0,
      })
  );
  const wingTipMats = palette.map(
    (hex) =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(hex).lerp(
          new THREE.Color(theme === 'lilymarsh' || theme === 'pirate_cove' ? '#6c8aa3' : theme === 'safari' ? '#5c3c24' : '#bcc8d9'),
          0.28
        ),
        roughness: 0.68,
        emissive: isNight ? new THREE.Color(hex) : new THREE.Color('#000000'),
        emissiveIntensity: isNight ? 0.16 : 0,
      })
  );

  disposables.push(bodyGeo, beakGeo, tailGeo, wingGeo, beakMat, ...bodyMats, ...wingTipMats);

  for (let i = 0; i < count; i++) {
    const birdGroup = new THREE.Group();
    birdGroup.rotation.order = 'YXZ';
    const bMat = bodyMats[i % bodyMats.length];
    const wMat = wingTipMats[i % wingTipMats.length];

    const body = new THREE.Mesh(bodyGeo, bMat);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    const tail = new THREE.Mesh(tailGeo, wMat);
    birdGroup.add(body, beak, tail);

    const wingL = new THREE.Group();
    wingL.position.set(0.02, 0.04, 0.07);
    wingL.add(new THREE.Mesh(wingGeo, bMat));

    const wingR = new THREE.Group();
    wingR.position.set(0.02, 0.04, -0.07);
    const wMeshR = new THREE.Mesh(wingGeo, bMat);
    wMeshR.scale.z = -1;
    wingR.add(wMeshR);

    birdGroup.add(wingL, wingR);

    const sc = 0.85 + rng(i * 7.3) * 0.62;
    birdGroup.scale.setScalar(sc);

    const centerX = 8 + (i / Math.max(1, count - 1)) * (TRACK_LENGTH - 12) + (rng(i * 3.1) - 0.5) * 14;
    const centerZ = (i % 2 === 0 ? -1 : 1) * (8 + rng(i * 5.7) * 18);
    const baseY = 13.5 + rng(i * 4.3) * 12.5;
    const radiusX = 7 + rng(i * 2.9) * 11;
    const radiusZ = 5 + rng(i * 6.1) * 9;
    const speed = (i % 2 === 0 ? 1 : -1) * (0.28 + rng(i * 8.3) * 0.24);
    const phase = rng(i * 11.7) * Math.PI * 2;
    const flapSpeed = 5.4 + rng(i * 4.9) * 2.6;
    const bobAmp = 0.45 + rng(i * 3.7) * 0.65;

    birdGroup.position.set(centerX + Math.cos(phase) * radiusX, baseY, centerZ + Math.sin(phase) * radiusZ);
    parent.add(birdGroup);

    anim.birds.push({
      group: birdGroup,
      wingL,
      wingR,
      centerX,
      centerZ,
      baseY,
      radiusX,
      radiusZ,
      speed,
      phase,
      flapSpeed,
      bobAmp,
    });
  }
}

function addTracksideFences(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'> = 'high'
): void {
  if (['lilymarsh', 'pirate_cove', 'speedway'].includes(theme)) return;

  let postMat: THREE.MeshStandardMaterial;
  let railMat: THREE.MeshStandardMaterial;

  if (theme === 'ice_cream_coast' || theme === 'laundry') {
    const tex = createStripeTexture('#ec4899', '#fff9f2', maxAnisotropy, 16);
    disposables.push(tex);
    postMat = new THREE.MeshStandardMaterial({ color: '#fff9f2', roughness: 0.16, metalness: 0.1, envMapIntensity: 1.45 });
    railMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.14, metalness: 0.08, envMapIntensity: 1.5 });
  } else if (theme === 'unicorn_kingdom' || theme === 'airship_harbor') {
    postMat = new THREE.MeshStandardMaterial({ color: '#f0c85c', roughness: 0.22, metalness: 0.88, envMapIntensity: 1.4 });
    railMat = new THREE.MeshStandardMaterial({ color: theme === 'unicorn_kingdom' ? '#c084fc' : '#92400e', roughness: 0.42, metalness: 0.22 });
  } else if (theme === 'skyway' || theme === 'uber_city' || theme === 'dragonpeak') {
    postMat = new THREE.MeshStandardMaterial({ color: '#1d222c', roughness: 0.36, metalness: 0.82 });
    railMat = new THREE.MeshStandardMaterial({ color: theme === 'skyway' ? '#38bdf8' : theme === 'uber_city' ? '#22c55e' : '#3a2d36', roughness: 0.3, metalness: 0.78 });
  } else if (theme === 'suburbia' || theme === 'kitchen' || theme === 'vacuum_house' || theme === 'mug_cafe') {
    postMat = new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.55 });
    railMat = new THREE.MeshStandardMaterial({ color: '#ebe4d5', roughness: 0.58 });
  } else {
    const woodTex = createWeatheredWoodTexture(maxAnisotropy);
    const woodNorm = createWoodNormalTexture(maxAnisotropy);
    disposables.push(woodTex);
    postMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.88, metalness: 0.0 });
    railMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.95, 0.95), color: '#d8c2a6', roughness: 0.86, metalness: 0.0 });
  }
  disposables.push(postMat, railMat);

  const turnedPts = [
    new THREE.Vector2(0.0, -0.49),
    new THREE.Vector2(0.18, -0.49),
    new THREE.Vector2(0.19, -0.38),
    new THREE.Vector2(0.13, -0.28),
    new THREE.Vector2(0.11, 0.26),
    new THREE.Vector2(0.15, 0.36),
    new THREE.Vector2(0.11, 0.49),
    new THREE.Vector2(0.0, 0.49),
  ];
  const postSegs = resolvedTier === 'performance' ? 10 : 14;
  const postGeo = new THREE.LatheGeometry(turnedPts, postSegs);
  postGeo.computeVertexNormals();
  const finialGeo = resolvedTier === 'performance'
    ? new THREE.SphereGeometry(0.16, 10, 8)
    : new THREE.SphereGeometry(0.16, 14, 10);
  disposables.push(postGeo, finialGeo);

  const postPositions: number[] = [];
  for (let x = -6; x <= TRACK_LENGTH + 12; x += 6) postPositions.push(x);
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPositions.length * 2);
  const finials = new THREE.InstancedMesh(finialGeo, railMat, postPositions.length * 2);
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  let idx = 0;

  const railTubeSegs = resolvedTier === 'performance' ? 40 : 64;
  const railRadialSegs = resolvedTier === 'performance' ? 6 : 10;
  for (const side of [-1, 1]) {
    const topPts: THREE.Vector3[] = [];
    const midPts: THREE.Vector3[] = [];
    for (let x = -6; x <= TRACK_LENGTH + 14; x += 3) {
      getTrackProfile(theme, x, prof);
      const lat = side * (halfWidth + 0.68);
      const py = prof.y + lat * Math.sin(prof.bank);
      const pz = prof.z + lat * Math.cos(prof.bank);
      topPts.push(new THREE.Vector3(x, py + 0.8, pz));
      midPts.push(new THREE.Vector3(x, py + 0.43, pz));
    }
    const topGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), railTubeSegs, 0.072, railRadialSegs, false);
    const midGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), railTubeSegs, 0.062, railRadialSegs, false);
    disposables.push(topGeo, midGeo);
    parent.add(new THREE.Mesh(topGeo, railMat), new THREE.Mesh(midGeo, railMat));

    for (const x of postPositions) {
      getTrackProfile(theme, x, prof);
      const lat = side * (halfWidth + 0.68);
      const py = prof.y + lat * Math.sin(prof.bank);
      const pz = prof.z + lat * Math.cos(prof.bank);
      _specDummy.position.set(x, py + 0.49, pz);
      _specDummy.rotation.set(0, 0, 0);
      _specDummy.scale.setScalar(1);
      _specDummy.updateMatrix();
      posts.setMatrixAt(idx, _specDummy.matrix);
      _specDummy.position.y = py + 0.99;
      _specDummy.updateMatrix();
      finials.setMatrixAt(idx, _specDummy.matrix);
      idx++;
    }
  }
  posts.computeBoundingSphere();
  finials.computeBoundingSphere();
  parent.add(posts, finials);
}

/** Dramatic themed trackside corridor framing: glacier ice canyons, red-rock cliffs & sandstone arch, and candy gumdrop banks */
function addTracksideCorridorDetails(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>,
  resolvedTier: Exclude<QualityTier, 'auto'>,
  maxAnisotropy = 4
): void {
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  if (theme === 'safari' || theme === 'dirtarena') {
    const rockTex = createDesertSandstoneTexture(maxAnisotropy);
    const rockNorm = createSandstoneNormalTexture(maxAnisotropy);
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      normalMap: rockNorm,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.95,
      metalness: 0.0,
      envMapIntensity: 0.9,
    });
    const cliffGeo = new THREE.CylinderGeometry(2.4, 4.1, 7.6, 22, 8, false);
    const cPos = cliffGeo.attributes.position as THREE.BufferAttribute;
    for (let v = 0; v < cPos.count; v++) {
      const vx = cPos.getX(v);
      const vy = cPos.getY(v);
      const vz = cPos.getZ(v);
      const ang = Math.atan2(vz, vx);
      const step = 0.88 + 0.16 * Math.sin(vy * 1.85) + 0.14 * Math.cos(ang * 3.0 + vy * 0.45);
      cPos.setX(v, vx * step);
      cPos.setZ(v, vz * step);
    }
    cliffGeo.computeVertexNormals();
    const cliffCount = resolvedTier === 'performance' ? 20 : 32;
    const cliffs = new THREE.InstancedMesh(cliffGeo, rockMat, cliffCount);
    disposables.push(rockTex, rockMat, cliffGeo);

    for (let i = 0; i < cliffCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -18 + (i / cliffCount) * (TRACK_LENGTH + 48);
      getTrackProfile(theme, x, prof);
      const nearStartClear = side > 0 && x > -14 && x < 28;
      const lat = side * (halfWidth + (nearStartClear ? 16.5 : 9.4) + rng(i * 6.1) * 7.2);
      const sx = 1.05 + rng(i * 4.3) * 0.95;
      const sy = (nearStartClear ? 0.42 : 0.78) + rng(i * 8.1) * (nearStartClear ? 0.25 : 1.15);
      const sz = 0.88 + rng(i * 2.9) * 0.75;
      _specDummy.position.set(x, prof.y + sy * 3.1 - 1.2, prof.z + lat);
      _specDummy.rotation.set(0, rng(i * 5.7) * Math.PI * 2, side * -0.05);
      _specDummy.scale.set(sx, sy, sz);
      _specDummy.updateMatrix();
      cliffs.setMatrixAt(i, _specDummy.matrix);
    }
    cliffs.computeBoundingSphere();
    parent.add(cliffs);
  }
}

function addFestoonStringLights(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  if (!['speedway', 'skyway', 'uber_city', 'ice_cream_coast', 'doughnut_bakery'].includes(theme)) {
    return;
  }

  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  if (theme === 'speedway' || theme === 'skyway' || theme === 'uber_city') {
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.34, metalness: 0.86 });
    const trussGeo = new THREE.CylinderGeometry(0.24, 0.24, halfWidth * 2 + 4.4, 8);
    trussGeo.rotateX(Math.PI / 2);
    const legGeo = new THREE.CylinderGeometry(0.26, 0.34, 8.4, 10);
    disposables.push(steelMat, trussGeo, legGeo);
    for (const x of [18, 44, 70]) {
      getTrackProfile(theme, x, prof);
      const bridge = new THREE.Group();
      bridge.position.set(x, prof.y, prof.z);
      bridge.rotation.y = prof.yaw;
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(0, 4.2, side * (halfWidth + 2.0));
        bridge.add(leg);
      }
      const truss = new THREE.Mesh(trussGeo, steelMat);
      truss.position.set(0, 8.2, 0);
      bridge.add(truss);
      parent.add(bridge);
      for (let z = -halfWidth; z <= halfWidth; z += 1.9) {
        const cosY = Math.cos(prof.yaw);
        const sinY = Math.sin(prof.yaw);
        pushBlinkBulb(anim, x - 0.3 + z * sinY, prof.y + 8.15, prof.z + z * cosY, Math.round(z) + Math.round(x * 0.2));
      }
    }
    return;
  }

  const cableMat = new THREE.MeshBasicMaterial({ color: '#1b1d24' });
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#2b2f3a',
    roughness: 0.45,
    metalness: 0.72,
  });
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 8.8, 10);
  const capGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const capMat = new THREE.MeshStandardMaterial({
    color: '#ffe082',
    emissive: new THREE.Color('#ffbd3a'),
    emissiveIntensity: 1.8,
    toneMapped: false,
  });
  disposables.push(cableMat, poleMat, poleGeo, capGeo, capMat);

  const span = halfWidth + 1.5;
  // Start overhead festoon lights after x=18 so no near-side pole slices across the starting camera sightline
  const xs = [18, 28, 38, 48, 58, 68, 78, 88];
  for (const x of xs) {
    getTrackProfile(theme, x, prof);
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, prof.y + 4.4, prof.z + side * span);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(x, prof.y + 8.95, prof.z + side * span);
      parent.add(pole, cap);
    }

    const pts: THREE.Vector3[] = [];
    const segs = 16;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const z = prof.z - span + t * span * 2;
      const sag = Math.sin(t * Math.PI) * 1.15;
      pts.push(new THREE.Vector3(x, prof.y + 8.6 - sag, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cableGeo = new THREE.TubeGeometry(curve, 20, 0.04, 6, false);
    disposables.push(cableGeo);
    parent.add(new THREE.Mesh(cableGeo, cableMat));

    for (let b = 1; b < segs; b++) {
      const pt = pts[b];
      pushBlinkBulb(anim, pt.x, pt.y - 0.19, pt.z, b + Math.round(x * 0.5));
    }
  }
}

/** Storybook alpine chalet cottage with curved bellcast shingle roof, dormer window, shutters, flower boxes, chimney pot & arched door */
function addVillageCottage(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  wallTex: THREE.CanvasTexture,
  roofHex: string,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  width = 5.8,
  height = 3.6,
  frostedRoof = false
): void {
  const cottage = new THREE.Group();
  cottage.position.set(x, y, z);
  cottage.rotation.y = rotY;
  cottage.scale.setScalar(scale);

  const shingleTex = createShingleRoofTexture(roofHex, frostedRoof, 4);
  const beamWoodTex = createWeatheredWoodTexture(4);
  const beamWoodNorm = createWoodNormalTexture(4);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({ map: shingleTex, roughness: 0.76, metalness: 0.0 });
  const beamMat = new THREE.MeshStandardMaterial({ map: beamWoodTex, normalMap: beamWoodNorm, normalScale: new THREE.Vector2(0.85, 0.85), color: '#8a6242', roughness: 0.88, metalness: 0.0 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: frostedRoof ? '#1f5e3e' : '#2e597a', roughness: 0.68, metalness: 0.0 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#78818f', roughness: 0.92, metalness: 0.0 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#8a2228', roughness: 0.44, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c65a', roughness: 0.2, metalness: 0.88 });
  const clayMat = new THREE.MeshStandardMaterial({ color: '#9e4c32', roughness: 0.88, metalness: 0.0 });
  disposables.push(beamWoodTex);

  const plinthGeo = makeRoundedBoxGeo(width + 0.42, 0.58, 5.02, 0.12, 3);
  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.position.y = 0.29;
  plinth.receiveShadow = true;

  const bodyGeo = makeRoundedBoxGeo(width, height, 4.6, 0.1, 3);
  const body = new THREE.Mesh(bodyGeo, wallMat);
  body.position.y = 0.48 + height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  // Curved flared bellcast gable roof silhouette (NO flat triangle roof!)
  const gableShape = new THREE.Shape();
  const roofSpan = 3.05;
  const roofPeak = 2.85;
  gableShape.moveTo(-roofSpan, -0.08);
  gableShape.quadraticCurveTo(-roofSpan * 0.68, 0.45, -roofSpan * 0.36, roofPeak * 0.56);
  gableShape.quadraticCurveTo(-roofSpan * 0.14, roofPeak * 0.9, 0, roofPeak);
  gableShape.quadraticCurveTo(roofSpan * 0.14, roofPeak * 0.9, roofSpan * 0.36, roofPeak * 0.56);
  gableShape.quadraticCurveTo(roofSpan * 0.68, 0.45, roofSpan, -0.08);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: width + 1.0,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-(width + 1.0) * 0.5, 0.48 + height - 0.12, 0);
  const roof = new THREE.Mesh(gableGeo, roofMat);
  roof.castShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, width + 1.24, 14), beamMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 0.48 + height + roofPeak - 0.14, 0);

  // Corner timber posts & carved knee braces
  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, height + 0.1, 10);
  for (const cx of [-width * 0.49, width * 0.49]) {
    for (const cz of [-2.28, 2.28]) {
      const cp = new THREE.Mesh(postGeo, beamMat);
      cp.position.set(cx, 0.48 + height * 0.5, cz);
      cottage.add(cp);
    }
  }

  // Stone chimney stack with flared stone crown & tapered terracotta chimney pot
  const chim = new THREE.Mesh(makeRoundedBoxGeo(0.92, 2.45, 0.92, 0.08, 2), stoneMat);
  chim.position.set(width * 0.28, 0.48 + height + 1.65, -0.92);
  const chimCap = new THREE.Mesh(makeRoundedBoxGeo(1.16, 0.26, 1.16, 0.06, 2), stoneMat);
  chimCap.position.set(width * 0.28, 0.48 + height + 2.9, -0.92);
  const potGeo = new THREE.CylinderGeometry(0.24, 0.19, 0.52, 14);
  const pot = new THREE.Mesh(potGeo, clayMat);
  pot.position.set(width * 0.28, 0.48 + height + 3.24, -0.92);

  // Arched recessed storybook doorway with brass knob & brass medallion
  const archShape = new THREE.Shape();
  archShape.moveTo(-0.56, 0);
  archShape.lineTo(0.56, 0);
  archShape.lineTo(0.56, 1.48);
  archShape.absarc(0, 1.48, 0.56, 0, Math.PI, false);
  archShape.closePath();
  const doorGeo = new THREE.ExtrudeGeometry(archShape, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.03, bevelSegments: 3 });
  const door = new THREE.Mesh(doorGeo, doorMat);
  door.position.set(0, 0.48, 2.24);

  const archFrameShape = new THREE.Shape();
  archFrameShape.moveTo(-0.72, 0);
  archFrameShape.lineTo(0.72, 0);
  archFrameShape.lineTo(0.72, 1.48);
  archFrameShape.absarc(0, 1.48, 0.72, 0, Math.PI, false);
  archFrameShape.closePath();
  const doorFrameGeo = new THREE.ExtrudeGeometry(archFrameShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 });
  const doorFrame = new THREE.Mesh(doorFrameGeo, beamMat);
  doorFrame.position.set(0, 0.48, 2.18);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), goldMat);
  knob.position.set(0.32, 1.38, 2.52);

  const plaqueGeo = new THREE.TorusGeometry(0.24, 0.06, 10, 18);
  const plaque = new THREE.Mesh(plaqueGeo, goldMat);
  plaque.position.set(0, 1.88, 2.5);

  // Curved porch step landing
  const stepGeo = new THREE.CylinderGeometry(1.15, 1.24, 0.28, 20, 1, false, -Math.PI * 0.5, Math.PI);
  const step = new THREE.Mesh(stepGeo, stoneMat);
  step.position.set(0, 0.14, 2.38);

  // Warm illuminated 3D multi-pane windows with hinged shutters & window boxes
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6d0',
    emissive: new THREE.Color('#ffaa28'),
    emissiveIntensity: 2.25,
    roughness: 0.14,
    toneMapped: false,
  });
  const winPaneGeo = makeRoundedBoxGeo(0.92, 1.05, 0.12, 0.05, 4);
  const winFrameGeo = makeRoundedBoxGeo(1.12, 1.22, 0.14, 0.05, 4);
  const shutterGeo = makeRoundedBoxGeo(0.34, 1.14, 0.09, 0.03, 2);
  const sillGeo = makeRoundedBoxGeo(1.32, 0.22, 0.34, 0.08, 4);
  const mullionVGeo = makeRoundedBoxGeo(0.08, 1.04, 0.16, 0.02, 3);
  const mullionHGeo = makeRoundedBoxGeo(0.94, 0.08, 0.16, 0.02, 3);
  const sillSnowSet = frostedRoof ? createSnowSparkleTextures(4) : null;
  const sillMat = new THREE.MeshStandardMaterial({
    color: frostedRoof ? '#f2f7fd' : '#5e4028',
    roughness: frostedRoof ? 0.92 : 0.85,
    normalMap: sillSnowSet?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: sillSnowSet?.roughnessMap ?? null,
  });

  // Charming rooftop dormer window breaking up the roofline!
  const dormerBody = new THREE.Mesh(makeRoundedBoxGeo(1.48, 1.12, 1.4, 0.06, 2), wallMat);
  dormerBody.position.set(-width * 0.18, 0.48 + height + 1.05, 1.22);
  const dormerRoofGeo = new THREE.ConeGeometry(1.18, 0.92, 4);
  dormerRoofGeo.rotateY(Math.PI / 4);
  const dormerRoof = new THREE.Mesh(dormerRoofGeo, roofMat);
  dormerRoof.scale.set(1.05, 0.9, 1.2);
  dormerRoof.position.set(-width * 0.18, 0.48 + height + 1.98, 1.22);
  const dormerWin = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), winGlowMat);
  dormerWin.position.set(-width * 0.18, 0.48 + height + 1.05, 1.95);
  const dormerRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.06, 8, 18), beamMat);
  dormerRing.position.set(-width * 0.18, 0.48 + height + 1.05, 1.95);
  cottage.add(dormerBody, dormerRoof, dormerWin, dormerRing);

  // Warm porch wall lantern beside the front door
  const lanternGlow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), winGlowMat);
  lanternGlow.position.set(-0.96, 1.98, 2.52);
  cottage.add(lanternGlow);

  for (const wx of [-width * 0.29, width * 0.29]) {
    const wy = 0.48 + height * 0.56;
    const wf = new THREE.Mesh(winFrameGeo, beamMat);
    wf.position.set(wx, wy, 2.28);
    const wp = new THREE.Mesh(winPaneGeo, winGlowMat);
    wp.position.set(wx, wy, 2.31);
    const mv = new THREE.Mesh(mullionVGeo, beamMat);
    mv.position.set(wx, wy, 2.32);
    const mh = new THREE.Mesh(mullionHGeo, beamMat);
    mh.position.set(wx, wy, 2.32);
    const sill = new THREE.Mesh(sillGeo, sillMat);
    sill.position.set(wx, wy - 0.62, 2.4);
    const shL = new THREE.Mesh(shutterGeo, shutterMat);
    shL.position.set(wx - 0.76, wy, 2.33);
    const shR = new THREE.Mesh(shutterGeo, shutterMat);
    shR.position.set(wx + 0.76, wy, 2.33);
    cottage.add(wf, wp, mv, mh, sill, shL, shR);
  }
  for (const sx of [-1, 1]) {
    const wy = 0.48 + height * 0.56;
    const swf = new THREE.Mesh(winFrameGeo, beamMat);
    swf.rotation.y = Math.PI / 2;
    swf.position.set(sx * (width * 0.5 + 0.01), wy, 0);
    const swp = new THREE.Mesh(winPaneGeo, winGlowMat);
    swp.rotation.y = Math.PI / 2;
    swp.position.set(sx * (width * 0.5 + 0.04), wy, 0);
    const ssill = new THREE.Mesh(sillGeo, sillMat);
    ssill.rotation.y = Math.PI / 2;
    ssill.position.set(sx * (width * 0.5 + 0.08), wy - 0.62, 0);
    cottage.add(swf, swp, ssill);
  }

  disposables.push(
    shingleTex, wallMat, roofMat, beamMat, shutterMat, stoneMat, doorMat, goldMat, clayMat,
    winGlowMat, winPaneGeo, winFrameGeo, shutterGeo, sillGeo, mullionVGeo, mullionHGeo, sillMat,
    plinthGeo, bodyGeo, gableGeo, ridgeBeam.geometry, postGeo, chim.geometry, chimCap.geometry, potGeo,
    doorGeo, doorFrameGeo, knob.geometry, plaqueGeo, stepGeo,
    dormerBody.geometry, dormerRoofGeo, dormerWin.geometry, dormerRing.geometry, lanternGlow.geometry
  );
  cottage.add(plinth, body, roof, ridgeBeam, chim, chimCap, pot, doorFrame, door, knob, plaque, step);

  if (frostedRoof) {
    const eaveFrostMat = new THREE.MeshStandardMaterial({
      color: '#f4f9ff',
      roughness: 0.92,
      normalMap: sillSnowSet?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: sillSnowSet?.roughnessMap ?? null,
      envMapIntensity: 1.05,
    });
    const eaveGeo = new THREE.CylinderGeometry(0.28, 0.34, width + 1.15, 16);
    eaveGeo.rotateZ(Math.PI / 2);
    const ridgeFrostGeo = new THREE.CylinderGeometry(0.24, 0.28, width + 1.1, 14);
    ridgeFrostGeo.rotateZ(Math.PI / 2);
    disposables.push(eaveFrostMat, eaveGeo, ridgeFrostGeo);
    for (const s of [-1, 1]) {
      const eave = new THREE.Mesh(eaveGeo, eaveFrostMat);
      eave.position.set(0, 0.48 + height - 0.08, s * 2.98);
      cottage.add(eave);
    }
    const ridgeFrost = new THREE.Mesh(ridgeFrostGeo, eaveFrostMat);
    ridgeFrost.position.set(0, 0.48 + height + roofPeak - 0.02, 0);
    cottage.add(ridgeFrost);
  }

  // Carved timber balcony railing under the front dormer + draped warm fairy lights across eaves
  const railBar = new THREE.Mesh(makeRoundedBoxGeo(2.05, 0.1, 0.12, 0.03, 2), beamMat);
  railBar.position.set(-width * 0.18, 0.48 + height + 0.62, 2.38);
  const balusterGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.62, 8);
  disposables.push(railBar.geometry, balusterGeo);
  cottage.add(railBar);
  for (let bi = -2; bi <= 2; bi++) {
    const bal = new THREE.Mesh(balusterGeo, beamMat);
    bal.position.set(-width * 0.18 + bi * 0.42, 0.48 + height + 0.31, 2.38);
    cottage.add(bal);
  }
  const fairyBulbGeo = new THREE.SphereGeometry(0.09, 8, 6);
  const fairyBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff3c4',
    emissive: new THREE.Color('#ffbd3a'),
    emissiveIntensity: 2.3,
    toneMapped: false,
  });
  disposables.push(fairyBulbGeo, fairyBulbMat);
  const bulbCount = 9;
  for (let bi = 0; bi < bulbCount; bi++) {
    const t = bi / (bulbCount - 1);
    const bx = (t - 0.5) * (width + 0.4);
    const sag = Math.sin(t * Math.PI) * 0.24;
    const bulb = new THREE.Mesh(fairyBulbGeo, fairyBulbMat);
    bulb.position.set(bx, 0.48 + height - 0.36 - sag, 3.04);
    cottage.add(bulb);
  }

  addChimneySmoke(cottage, width * 0.28, 0.48 + height + 3.65, -0.92, disposables, anim);
  parent.add(cottage);
}

function addLanternRow(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  spacing: number,
  glowHex: string,
  postHex: string,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const postGeo = new THREE.CylinderGeometry(0.09, 0.16, 3.45, 12);
  const plinthGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.42, 12);
  const collarGeo = new THREE.TorusGeometry(0.16, 0.04, 8, 14);
  collarGeo.rotateX(Math.PI / 2);
  const postMat = new THREE.MeshStandardMaterial({ color: postHex, roughness: 0.38, metalness: 0.68 });
  const glowGeo = new THREE.CylinderGeometry(0.24, 0.19, 0.48, 12);
  const capLathe = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.0, 0.36),
      new THREE.Vector2(0.07, 0.24),
      new THREE.Vector2(0.38, 0.02),
      new THREE.Vector2(0.4, 0.0),
    ],
    14
  );
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 2.0,
    roughness: 0.12,
    toneMapped: false,
  });
  disposables.push(postGeo, plinthGeo, collarGeo, postMat, glowGeo, capLathe, glowMat);
  anim.flickerMats.push({ mat: glowMat, base: 2.0, amp: 0.22, phase: 0.5, speed: 3.1 });

  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  for (let x = 5; x < TRACK_LENGTH; x += spacing) {
    getTrackProfile(theme, x, prof);
    for (const side of [-1, 1]) {
      // Keep the near-side starting-grid camera sightline clear of lamp posts
      if (side > 0 && x < 28) continue;
      const z = prof.z + side * (halfWidth + 1.35);
      const y = prof.y;
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, y + 1.72, z);
      const plinth = new THREE.Mesh(plinthGeo, postMat);
      plinth.position.set(x, y + 0.21, z);
      const collar = new THREE.Mesh(collarGeo, postMat);
      collar.position.set(x, y + 3.3, z);
      const lamp = new THREE.Mesh(glowGeo, glowMat);
      lamp.position.set(x, y + 3.6, z);
      const roof = new THREE.Mesh(capLathe, postMat);
      roof.position.set(x, y + 3.84, z);
      parent.add(post, plinth, collar, lamp, roof);
    }
  }
}

/** Architectural stadium grandstand with sweeping cantilevered curved canopy & steel truss ribs */
function addGrandstand(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  width: number,
  standMat: THREE.MeshStandardMaterial,
  roofMat: THREE.MeshStandardMaterial,
  ledMat: THREE.MeshStandardMaterial,
  disposables: Array<{ dispose: () => void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const riserShape = new THREE.Shape();
  riserShape.moveTo(0, 0);
  riserShape.lineTo(5.6, 0);
  riserShape.lineTo(5.6, 4.4);
  riserShape.lineTo(4.2, 4.4);
  riserShape.lineTo(4.2, 3.3);
  riserShape.lineTo(2.8, 3.3);
  riserShape.lineTo(2.8, 2.2);
  riserShape.lineTo(1.4, 2.2);
  riserShape.lineTo(1.4, 1.1);
  riserShape.lineTo(0, 1.1);
  riserShape.closePath();

  const riserGeo = new THREE.ExtrudeGeometry(riserShape, { depth: width, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 3 });
  riserGeo.rotateY(Math.PI / 2);
  riserGeo.translate(-width * 0.5, 0, -2.8);
  const riser = new THREE.Mesh(riserGeo, standMat);
  riser.castShadow = true;
  riser.receiveShadow = true;

  // Sweeping curved cantilevered aerodynamic stadium canopy (NO flat rectangular slab!)
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-3.4, 0);
  roofShape.quadraticCurveTo(0, 1.35, 3.65, 0.45);
  roofShape.lineTo(3.65, 0.14);
  roofShape.quadraticCurveTo(0, 0.95, -3.4, -0.22);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: width + 1.6, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 3 });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(width + 1.6) * 0.5, 6.25, -0.35);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;

  // Curved steel support rib arches along grandstand bays
  const archPts = [
    new THREE.Vector3(0, 0, -2.65),
    new THREE.Vector3(0, 3.4, -2.85),
    new THREE.Vector3(0, 6.25, -1.95),
    new THREE.Vector3(0, 6.95, 0.25),
    new THREE.Vector3(0, 6.55, 2.95),
  ];
  const archGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 24, 0.16, 10, false);
  for (const cx of [-width * 0.45, -width * 0.15, width * 0.15, width * 0.45]) {
    const rib = new THREE.Mesh(archGeo, standMat);
    rib.position.x = cx;
    rib.castShadow = true;
    g.add(rib);
  }

  // Smooth rounded front safety rail & glowing stadium fascia strip
  const railGeo = new THREE.CylinderGeometry(0.085, 0.085, width + 0.3, 12);
  railGeo.rotateZ(Math.PI / 2);
  const frontRail = new THREE.Mesh(railGeo, standMat);
  frontRail.position.set(0, 1.54, -2.72);
  const railPostGeo = new THREE.CylinderGeometry(0.06, 0.075, 0.58, 10);
  for (const px of [-width * 0.46, -width * 0.22, 0, width * 0.22, width * 0.46]) {
    const rp = new THREE.Mesh(railPostGeo, standMat);
    rp.position.set(px, 1.28, -2.72);
    g.add(rp);
  }

  const ledGeo = makeRoundedBoxGeo(width - 0.5, 0.46, 0.22, 0.1, 4);
  const led = new THREE.Mesh(ledGeo, ledMat);
  led.position.set(0, 6.45, 3.15);

  disposables.push(riserGeo, roofGeo, archGeo, railGeo, railPostGeo, ledGeo);
  g.add(riser, roof, frontRail, led);
  parent.add(g);
}

/** Multi-branched deciduous or blossom tree with curved TubeGeometry limbs & airy alpha-cutout leaf spray crowns */
function addOrganicDeciduousTree(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  scale: number,
  trunkMat: THREE.MeshStandardMaterial,
  canopyMat: THREE.MeshStandardMaterial,
  disposables: Array<{ dispose: () => void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const trunkGeo = createFlaredTrunkGeo(0.22, 0.46, 3.15, 16);
  const clusterGeo = getFoliageCrownClusterGeo();

  // Derive a rich botanical leaf-spray alpha-cutout material matching canopyMat's color tint
  const baseCol = canopyMat.color.clone();
  const hexBase = `#${baseCol.getHexString()}`;
  const hexTip = `#${baseCol.clone().offsetHSL(0.025, 0.04, 0.18).getHexString()}`;
  const hexShadow = `#${baseCol.clone().multiplyScalar(0.55).getHexString()}`;
  const isBlossom = baseCol.r > 0.7 && baseCol.b > 0.45 && baseCol.g < 0.75;
  const leafTex = getLeafSprayTexture(hexBase, hexTip, hexShadow, 4, isBlossom);
  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.78,
    metalness: 0.0,
  });
  disposables.push(trunkGeo, leafMat);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branches = [
    { tip: new THREE.Vector3(1.18, 4.15, 0.56), mid: new THREE.Vector3(0.45, 3.2, 0.2), cr: [1.18, 1.05, 1.1] },
    { tip: new THREE.Vector3(-1.14, 3.98, -0.58), mid: new THREE.Vector3(-0.42, 3.15, -0.22), cr: [1.12, 1.0, 1.06] },
    { tip: new THREE.Vector3(-0.36, 4.38, 1.12), mid: new THREE.Vector3(-0.15, 3.4, 0.42), cr: [1.05, 0.96, 1.02] },
    { tip: new THREE.Vector3(0.18, 5.28, -0.14), mid: new THREE.Vector3(0.06, 4.1, -0.08), cr: [1.32, 1.15, 1.28] },
    { tip: new THREE.Vector3(0.76, 4.58, -0.96), mid: new THREE.Vector3(0.32, 3.55, -0.38), cr: [1.02, 0.95, 0.98] },
  ];

  branches.forEach((b, i) => {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 2.35, 0), b.mid, b.tip]);
    const bGeo = new THREE.TubeGeometry(curve, 10, 0.12, 7, false);
    disposables.push(bGeo);
    const br = new THREE.Mesh(bGeo, trunkMat);
    g.add(br);

    const cl = new THREE.Mesh(clusterGeo, leafMat);
    cl.position.copy(b.tip).add(new THREE.Vector3(0, 0.24, 0));
    cl.scale.set(b.cr[0], b.cr[1], b.cr[2]);
    cl.rotation.y = i * 1.25 + x;
    cl.castShadow = true;
    cl.receiveShadow = true;
    g.add(cl);
  });

  parent.add(g);
}

/** Theme-sculpted vaulted Start & Finish Archways aligned cleanly with track slope & curve */
function buildGantry(
  x: number,
  halfWidth: number,
  event: RaceEventDef,
  isFinish: boolean,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): THREE.Group {
  const prof = getTrackProfile(event.id, x);
  const gantry = new THREE.Group();
  gantry.position.set(x, prof.y, prof.z);
  gantry.rotation.order = 'YXZ';
  gantry.rotation.set(prof.bank, prof.yaw, prof.pitch);

  let pillarMat: THREE.Material;
  if (event.id === 'speedway' || event.id === 'ice_cream_coast' || event.id === 'balloon_fest') {
    const tex = createStripeTexture(event.accentHex, '#fff8ef', maxAnisotropy, 1);
    tex.repeat.set(1, 3);
    disposables.push(tex);
    pillarMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.14 });
  } else {
    const pillarColor =
      event.id === 'safari' || event.id === 'dirtarena' ? '#c88d5c'
      : event.id === 'lilymarsh' || event.id === 'pirate_cove' ? '#6d4c33'
      : event.id === 'unicorn_kingdom' || event.id === 'dragonpeak' || event.id === 'airship_harbor' ? '#f0ca69'
      : event.id === 'skyway' || event.id === 'uber_city' ? '#1c263b'
      : '#523426';
    pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: event.id === 'skyway' || event.id === 'unicorn_kingdom' ? 0.2 : 0.62,
      metalness: event.id === 'skyway' || event.id === 'airship_harbor' ? 0.86 : 0.14,
      envMapIntensity: 1.4,
    });
  }
  disposables.push(pillarMat);

  const height = 7.4;
  const span = halfWidth * 2 + 1.8;
  const postGeo = new THREE.CylinderGeometry(0.42, 0.56, height, 16);
  const ringGeo = new THREE.TorusGeometry(0.56, 0.1, 10, 18);
  const plinthGeo = new THREE.CylinderGeometry(0.82, 1.02, 0.7, 14);
  const finialGeo = isFinish ? new THREE.OctahedronGeometry(0.68, 0) : new THREE.SphereGeometry(0.62, 16, 12);
  disposables.push(postGeo, ringGeo, plinthGeo, finialGeo);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, pillarMat);
    post.position.set(0, height * 0.5, side * (halfWidth + 0.85));
    post.castShadow = true;
    post.receiveShadow = true;
    const base = new THREE.Mesh(plinthGeo, pillarMat);
    base.position.set(0, 0.35, side * (halfWidth + 0.85));
    const collar = new THREE.Mesh(ringGeo, pillarMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, height - 0.3, side * (halfWidth + 0.85));
    gantry.add(post, base, collar);

    const capMat = new THREE.MeshStandardMaterial({
      color: isFinish ? '#f5cb5c' : event.accentHex,
      emissive: new THREE.Color(isFinish ? '#b87d10' : event.accentHex),
      emissiveIntensity: isFinish ? 0.65 : 0.34,
      roughness: 0.18,
      metalness: isFinish ? 0.92 : 0.35,
      envMapIntensity: 1.5,
    });
    disposables.push(capMat);
    const cap = new THREE.Mesh(finialGeo, capMat);
    cap.position.set(0, height + 0.55, side * (halfWidth + 0.85));
    if (isFinish) {
      anim.spinners.push({ obj: cap, axis: 'y', speed: 1.8 });
    }
    gantry.add(cap);
  }

  // Sculpted sweeping arch truss crowning the banner
  const archPts: THREE.Vector3[] = [];
  const zEdge = halfWidth + 0.85;
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const z = -zEdge + t * zEdge * 2;
    const archY = height - 0.15 + Math.sin(t * Math.PI) * 2.15;
    archPts.push(new THREE.Vector3(0, archY, z));
  }
  const archGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 28, 0.3, 12, false);
  const crownGeo = new THREE.OctahedronGeometry(0.55, 0);
  const crownMat = new THREE.MeshStandardMaterial({
    color: isFinish ? '#ffe169' : event.accentHex,
    emissive: new THREE.Color(isFinish ? '#e6a817' : event.accentHex),
    emissiveIntensity: 0.65,
    roughness: 0.16,
    metalness: 0.88,
  });
  disposables.push(archGeo, crownGeo, crownMat);
  const arch = new THREE.Mesh(archGeo, pillarMat);
  arch.castShadow = true;
  const crown = new THREE.Mesh(crownGeo, crownMat);
  crown.position.set(0, height + 2.45, 0);
  anim.spinners.push({ obj: crown, axis: 'y', speed: 1.2 });
  gantry.add(arch, crown);

  const bannerHeight = 2.05;
  const bannerFrameGeo = makeRoundedBoxGeo(0.52, bannerHeight, span - 0.3, 0.14, 3);
  const bannerFaceGeo = new THREE.PlaneGeometry(span - 0.8, bannerHeight - 0.24);
  const bannerTex = isFinish
    ? createBannerTextTexture(`${event.shortName} · FINISH`, '#141923', '#ffe078', event.accentHex, maxAnisotropy)
    : createBannerTextTexture(`${event.shortName} · START`, event.accentHex, '#fff9ee', '#ffd978', maxAnisotropy);
  const checkerTex = createCheckerTexture(maxAnisotropy);
  disposables.push(bannerFrameGeo, bannerFaceGeo, bannerTex, checkerTex);

  const bannerFrontMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32, metalness: 0.16 });
  const sideMat = new THREE.MeshStandardMaterial({ color: isFinish ? '#1c222c' : event.accentHex, roughness: 0.42, metalness: 0.35 });
  disposables.push(bannerFrontMat, sideMat);

  const beam = new THREE.Mesh(bannerFrameGeo, sideMat);
  beam.position.set(0, height - 0.45, 0);
  beam.castShadow = true;

  // Measure actual outer X face (makeRoundedBoxGeo bevel adds +r to both sides!) so signage never buries inside the beam
  bannerFrameGeo.computeBoundingBox();
  const faceOffsetX = (bannerFrameGeo.boundingBox?.max.x ?? 0.4) + 0.018;

  const faceNegX = new THREE.Mesh(bannerFaceGeo, bannerFrontMat);
  faceNegX.position.set(-faceOffsetX, height - 0.45, 0);
  faceNegX.rotation.y = -Math.PI / 2;

  const facePosX = new THREE.Mesh(bannerFaceGeo, bannerFrontMat);
  facePosX.position.set(faceOffsetX, height - 0.45, 0);
  facePosX.rotation.y = Math.PI / 2;

  gantry.add(beam, faceNegX, facePosX);

  if (isFinish) {
    const stripGeo = makeRoundedBoxGeo(0.56, 0.48, span - 0.4, 0.08, 2);
    const stripMat = new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.45 });
    disposables.push(stripGeo, stripMat);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, height - 1.72, 0);
    gantry.add(strip);
  }

  const groundLineGeo = new THREE.PlaneGeometry(isFinish ? 2.6 : 1.1, halfWidth * 2);
  const groundLineMat = isFinish
    ? new THREE.MeshStandardMaterial({
        map: checkerTex,
        roughness: 0.52,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    : new THREE.MeshStandardMaterial({
        color: '#faf6ee',
        roughness: 0.52,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
  disposables.push(groundLineGeo, groundLineMat);
  const line = new THREE.Mesh(groundLineGeo, groundLineMat);
  line.rotation.x = -Math.PI / 2;
  // Do not rotate around Z: PlaneGeometry(widthX, heightY) already aligns across track Z when pitched -PI/2
  line.position.y = 0.04;
  line.receiveShadow = true;
  gantry.add(line);

  return gantry;
}

/** Towering golden championship trophy & victory podium beyond the finish line */
function addVictoryPodium(
  parent: THREE.Group,
  event: RaceEventDef,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const px = TRACK_FINISH_X + 7.5;
  const prof = getTrackProfile(event.id, px);
  const g = new THREE.Group();
  g.position.set(px, prof.y, prof.z);
  g.rotation.y = prof.yaw;

  const baseMat = new THREE.MeshStandardMaterial({ color: '#1b202c', roughness: 0.45, metalness: 0.5 });
  const accentMat = new THREE.MeshStandardMaterial({ color: event.accentHex, roughness: 0.35, metalness: 0.25 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#f5ca5a',
    emissive: new THREE.Color('#7a5308'),
    emissiveIntensity: 0.28,
    roughness: 0.14,
    metalness: 0.94,
    envMapIntensity: 1.6,
  });

  // Sculpted LatheGeometry trophy silhouette (much higher quality than raw cylinders!)
  const trophyPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.05, 0.0),
    new THREE.Vector2(1.0, 0.35),
    new THREE.Vector2(0.42, 0.55),
    new THREE.Vector2(0.28, 1.35),
    new THREE.Vector2(0.55, 1.65),
    new THREE.Vector2(1.42, 2.85),
    new THREE.Vector2(1.52, 3.15),
    new THREE.Vector2(1.32, 3.2),
    new THREE.Vector2(0.15, 2.1),
  ];
  const cupGeo = new THREE.LatheGeometry(trophyPts, 28);
  const plinthGeo = new THREE.CylinderGeometry(3.2, 3.6, 1.0, 24);
  const trimGeo = new THREE.TorusGeometry(3.25, 0.12, 10, 28);
  const cupBaseGeo = new THREE.CylinderGeometry(0.95, 1.28, 0.75, 20);
  const handleGeo = new THREE.TorusGeometry(0.68, 0.11, 10, 18, Math.PI);
  const starGeo = new THREE.OctahedronGeometry(0.55, 0);
  disposables.push(baseMat, accentMat, goldMat, cupGeo, plinthGeo, trimGeo, cupBaseGeo, handleGeo, starGeo);

  const plinth = new THREE.Mesh(plinthGeo, baseMat);
  plinth.position.y = 0.5;
  plinth.receiveShadow = true;
  const trim = new THREE.Mesh(trimGeo, goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.0;
  const cupBase = new THREE.Mesh(cupBaseGeo, accentMat);
  cupBase.position.y = 1.38;

  const trophy = new THREE.Group();
  trophy.position.y = 1.75;
  const chalice = new THREE.Mesh(cupGeo, goldMat);
  chalice.castShadow = true;
  const hL = new THREE.Mesh(handleGeo, goldMat);
  hL.position.set(0, 2.45, 1.18);
  hL.rotation.set(0, Math.PI / 2, -Math.PI / 2);
  const hR = new THREE.Mesh(handleGeo, goldMat);
  hR.position.set(0, 2.45, -1.18);
  hR.rotation.set(0, Math.PI / 2, Math.PI / 2);
  const topStar = new THREE.Mesh(starGeo, goldMat);
  topStar.position.y = 3.95;
  trophy.add(chalice, hL, hR, topStar);
  anim.spinners.push({ obj: trophy, axis: 'y', speed: 0.75 });
  anim.bobbers.push({ obj: topStar, baseY: 3.95, amp: 0.16, speed: 2.8, phase: 0 });

  g.add(plinth, trim, cupBase, trophy);

  // Grand curved Championship Pavilion Backstop behind the trophy so there is NEVER an empty drop-off or blank wall!
  const pillarMat = new THREE.MeshStandardMaterial({ color: '#1e2534', roughness: 0.42, metalness: 0.35 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#ffe89c',
    emissive: new THREE.Color('#ffb830'),
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });
  const colGeo = new THREE.CylinderGeometry(0.32, 0.42, 7.6, 16);
  const archGeo = new THREE.TorusGeometry(9.6, 0.32, 10, 42, Math.PI);
  const bulbGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const backdropGeo = new THREE.CylinderGeometry(10.8, 11.2, 4.4, 32, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
  const backdropMat = new THREE.MeshStandardMaterial({
    color: event.accentHex,
    roughness: 0.55,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  disposables.push(pillarMat, glowMat, colGeo, archGeo, bulbGeo, backdropGeo, backdropMat);

  const stageArc = new THREE.Mesh(backdropGeo, backdropMat);
  stageArc.position.set(1.8, 2.2, 0);
  stageArc.rotation.y = Math.PI / 2;
  g.add(stageArc);

  for (let i = -3; i <= 3; i++) {
    const ang = (i / 3.4) * (Math.PI * 0.42);
    const cx = 1.8 + Math.cos(ang) * 10.6;
    const cz = Math.sin(ang) * 10.6;
    const col = new THREE.Mesh(colGeo, pillarMat);
    col.position.set(cx, 3.8, cz);
    const finial = new THREE.Mesh(bulbGeo, glowMat);
    finial.scale.setScalar(1.65);
    finial.position.set(cx, 7.85, cz);
    g.add(col, finial);
  }

  const grandArch = new THREE.Mesh(archGeo, goldMat);
  grandArch.position.set(3.2, 0.4, 0);
  grandArch.rotation.y = Math.PI / 2;
  g.add(grandArch);

  parent.add(g);
}


/** Sculpted angular faceted glacial monolith / crystal ridge with flat-shaded non-indexed facets */
function createFacetedIcebergGeo(radius = 4.0, height = 11.0): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -height * 0.5),
    new THREE.Vector2(radius * 1.12, -height * 0.5),
    new THREE.Vector2(radius * 0.98, -height * 0.28),
    new THREE.Vector2(radius * 0.82, -height * 0.08),
    new THREE.Vector2(radius * 0.68, height * 0.14),
    new THREE.Vector2(radius * 0.44, height * 0.34),
    new THREE.Vector2(radius * 0.22, height * 0.45),
    new THREE.Vector2(0.0, height * 0.5),
  ];
  const base = new THREE.LatheGeometry(pts, 11);
  const pos = base.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 0.05) {
      const ang = Math.atan2(pz, px);
      const step = 1 + 0.24 * Math.sin(ang * 3 + py * 0.42) + 0.14 * Math.cos(ang * 5 - py * 0.28);
      const shearX = (py / height) * radius * 0.22;
      pos.setXYZ(i, px * step + shearX, py + Math.sin(ang * 2) * (r / radius) * 0.45, pz * step);
    }
  }
  const faceted = base.toNonIndexed();
  base.dispose();
  faceted.computeVertexNormals();
  return faceted;
}

/** Creates a soft-feathered aurora curtain material using smooth vertical UV alpha attenuation */
function createAuroraMaterial(colorHex: string, opacity = 0.42): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float vertFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.18, 1.0, vUv.y));
        float horizFade = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float streak = 0.65 + 0.35 * sin(vUv.x * 34.0 + uTime * 1.4 + sin(vUv.x * 11.0));
        float alpha = vertFade * horizFade * streak * uOpacity;
        gl_FragColor = vec4(uColor * (1.25 + 0.35 * vertFade), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
}

const SKY_PALETTES: Record<RaceThemeId, { day: [string, string, string]; night: [string, string, string] }> = {
  safari: { day: ['#1584d8', '#ffe8bd', '#dc7d3b'], night: ['#1e0e18', '#4c1e2a', '#824322'] },
  lilymarsh: { day: ['#1b75bc', '#c8e9f2', '#2d6e35'], night: ['#081930', '#153a5e', '#1b4728'] },
  dog_park: { day: ['#1a8ee0', '#d8f4ff', '#62bd60'], night: ['#0c1c30', '#1d3a58', '#2e5d38'] },
  dirtarena: { day: ['#2a88d6', '#ffd6ad', '#c9884c'], night: ['#1a0e12', '#42221a', '#754626'] },
  suburbia: { day: ['#1986d6', '#d8f0ff', '#6ab56c'], night: ['#0b1528', '#1d3252', '#395568'] },
  dragonpeak: { day: ['#3b4f78', '#f5be9e', '#8c5a44'], night: ['#120810', '#38151c', '#6e2c22'] },
  turtle_park: { day: ['#1c96d8', '#d4f7ea', '#5cbf78'], night: ['#0a1d28', '#1a3f4a', '#2c6448'] },
  skyway: { day: ['#1d7ec8', '#d6e9f8', '#788898'], night: ['#091528', '#1c304c', '#3a4a60'] },
  balloon_fest: { day: ['#0e84d8', '#d4f2ff', '#5cb85e'], night: ['#0b1c36', '#1e3e68', '#2e5c48'] },
  airship_harbor: { day: ['#2b78b8', '#ffe4c4', '#9e744e'], night: ['#16101e', '#3c2a3a', '#6e4a32'] },
  pirate_cove: { day: ['#1291d8', '#d2f6ff', '#d6b67c'], night: ['#07162b', '#143354', '#2e4e68'] },
  jungle: { day: ['#157a59', '#b6f2dc', '#489968'], night: ['#051815', '#123d32', '#265c42'] },
  laundry: { day: ['#2697e8', '#e3f7ff', '#9cd4f0'], night: ['#0d1a2e', '#1e395c', '#3d638a'] },
  pasture: { day: ['#178ee0', '#d6f4ff', '#62bd60'], night: ['#0b1c2e', '#1a3854', '#2e5d38'] },
  cow_pasture: { day: ['#1d8ed8', '#dcf4ff', '#72c258'], night: ['#0c1c28', '#1f3848', '#345c32'] },
  fox_woods: { day: ['#2680c8', '#ffe2be', '#c8723a'], night: ['#181020', '#3d2432', '#6e3a24'] },
  tiger_wilds: { day: ['#147a5e', '#c8f0d8', '#4c9460'], night: ['#081814', '#143c2e', '#285c3a'] },
  uber_city: { day: ['#1e6eb8', '#c8e4ff', '#4c6278'], night: ['#070f1f', '#142544', '#22424a'] },
  speedway: { day: ['#1d84ce', '#caeaff', '#5c6678'], night: ['#070d19', '#141f36', '#2a3752'] },
  mug_cafe: { day: ['#3b8ec8', '#fff0dc', '#c69a74'], night: ['#1e1410', '#422c20', '#6e4e38'] },
  cat_garden: { day: ['#1d91c9', '#dcf7d8', '#68b86a'], night: ['#0d1c1e', '#1c3e36', '#336148'] },
  unicorn_kingdom: { day: ['#38a0e8', '#ffe8fa', '#b8e8c8'], night: ['#1a1038', '#3e246e', '#584488'] },
  vacuum_house: { day: ['#3892d4', '#f4ebd8', '#c49e78'], night: ['#1c1512', '#3c2e26', '#664f3e'] },
  kitchen: { day: ['#2b9be8', '#fff0db', '#e6b892'], night: ['#1f1410', '#422b1e', '#75513b'] },
  kettle_teahouse: { day: ['#2a94c8', '#e8f4e2', '#70aa74'], night: ['#101c1a', '#243c32', '#3e5e46'] },
  ice_cream_coast: { day: ['#0ea5e9', '#fff2dc', '#f0cf98'], night: ['#0e1a30', '#24385c', '#6e524a'] },
  banana_run: { day: ['#2ab2e8', '#fef08a', '#eab308'], night: ['#1a1408', '#382810', '#6e5218'] },
  doughnut_bakery: { day: ['#ec4899', '#fce7f3', '#f43f5e'], night: ['#200c19', '#4a1d3c', '#8a356c'] },
  milk_express: { day: ['#0284c7', '#e0f2fe', '#38bdf8'], night: ['#081424', '#173254', '#2e5d91'] },
  panda_grove: { day: ['#16a34a', '#dcfce7', '#4ade80'], night: ['#081c12', '#143d26', '#286e46'] },
  wizard_spire: { day: ['#7c3aed', '#f3e8ff', '#a78bfa'], night: ['#14082b', '#32146e', '#5b24b8'] },
  detective_alley: { day: ['#475569', '#f1f5f9', '#94a3b8'], night: ['#090d16', '#1e293b', '#334155'] },
  candle_speedway: { day: ['#d97706', '#fef3c7', '#f59e0b'], night: ['#1c0c04', '#42200a', '#854114'] },
  supercar_gp: { day: ['#dc2626', '#fee2e2', '#38bdf8'], night: ['#020617', '#1e1b4b', '#7f1d1d'] },
};

export function buildRaceWorld(
  scene: THREE.Scene,
  event: RaceEventDef,
  laneCount: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  lightingMode: LightingMode = 'auto',
  qualityTier: Exclude<QualityTier, 'auto'> = 'high',
  isSmallScreen = false,
  onVistaLoaded?: () => void
): WorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const anim = makeAnimators(disposables, event.id);
  const group = new THREE.Group();
  scene.add(group);

  const resolvedTier: Exclude<QualityTier, 'auto'> = isSoftwareGl ? 'performance' : qualityTier;
  const enableShadows = !isSoftwareGl && resolvedTier !== 'performance';
  const shadowSize = isSmallScreen ? 1024 : resolvedTier === 'high' ? 2048 : resolvedTier === 'balanced' ? 1536 : 1024;

  const trackHalfWidth = computeTrackHalfWidth(laneCount);
  const defaultNight = ['dragonpeak', 'uber_city', 'speedway'].includes(event.id);
  const isNight = lightingMode === 'day' ? false : lightingMode === 'night' ? true : defaultNight;
  const [skyTopHex, skyHorizonHex, groundBounceHex] = SKY_PALETTES[event.id][isNight ? 'night' : 'day'];

  const isIndoorWorld = ['kitchen', 'laundry', 'vacuum_house', 'mug_cafe', 'doughnut_bakery'].includes(event.id);
  scene.fog = new THREE.FogExp2(skyHorizonHex, isIndoorWorld ? 0.0005 : isNight ? 0.00145 : 0.00115);
  scene.background = new THREE.Color(skyHorizonHex);

  const skyTex = createSkyDomeTexture(skyTopHex, skyHorizonHex, isNight);
  const skyGeo = new THREE.SphereGeometry(360, resolvedTier === 'performance' ? 28 : 40, resolvedTier === 'performance' ? 16 : 22);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  disposables.push(skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(TRACK_LENGTH * 0.5, 0, 0);
  group.add(skyDome);

  // Glowing atmospheric sun / moon disc & warm horizon bloom halo matched to outdoor worlds ONLY
  const sunGroup = new THREE.Group();
  const sunColor = isNight ? '#d8e8ff' : event.id === 'dragonpeak' ? '#ff9d47' : event.id === 'unicorn_kingdom' ? '#ffd6f6' : '#fff2cc';
  const sunHaloMat = new THREE.MeshBasicMaterial({
    color: sunColor,
    transparent: true,
    opacity: isNight ? 0.2 : 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const sunCoreMat = new THREE.MeshBasicMaterial({
    color: '#fffdf5',
    transparent: true,
    opacity: isNight ? 0.68 : 0.88,
    depthWrite: false,
    fog: false,
  });
  const sunCoreGeo = new THREE.CircleGeometry(isNight ? 9 : 14, 24);
  const sunHaloGeo = new THREE.CircleGeometry(isNight ? 28 : 54, 24);
  disposables.push(sunHaloMat, sunCoreMat, sunCoreGeo, sunHaloGeo);
  if (!isIndoorWorld) {
    const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    const sunHalo = new THREE.Mesh(sunHaloGeo, sunHaloMat);
    sunHalo.position.z = -0.4;
    sunGroup.add(sunHalo, sunCore);
    sunGroup.position.set(TRACK_LENGTH * 0.68, isNight ? 95 : 78, -225);
    group.add(sunGroup);
  }

  // Curved Panoramic World Vista Cyclorama — matches the painted world vista with open horizon seating!
  let vistaUniforms: { uTime: { value: number }; uOpacity: { value: number }; uFogColor: { value: THREE.Color }; uTex: { value: THREE.Texture | null } } | null = null;
  let vistaTexRef: THREE.Texture | null = null;
  let vistaDisposed = false;
  if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
    const vistaGeo = new THREE.CylinderGeometry(186, 186, 86, 48, 1, true, Math.PI * 0.6, Math.PI * 0.8);
    vistaGeo.scale(-1, 1, 1);
    vistaUniforms = {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uFogColor: { value: new THREE.Color(skyHorizonHex) },
      uTex: { value: null },
    };
    const vistaMat = new THREE.ShaderMaterial({
      uniforms: vistaUniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uTex;
        uniform vec3 uFogColor;
        uniform float uOpacity;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 sampleUv = vec2(clamp(vUv.x, 0.01, 0.99), mix(0.14, 0.98, vUv.y));
          vec3 col = texture2D(uTex, sampleUv).rgb;
          float bottomHaze = 1.0 - smoothstep(0.0, 0.14, vUv.y);
          float topFade = 1.0 - smoothstep(0.84, 1.0, vUv.y);
          float sideFade = smoothstep(0.0, 0.08, vUv.x) * (1.0 - smoothstep(0.92, 1.0, vUv.x));
          float alpha = uOpacity * topFade * sideFade * smoothstep(0.0, 0.05, vUv.y);
          vec3 blended = mix(col, uFogColor, bottomHaze * 0.28);
          float lum = dot(blended, vec3(0.299, 0.587, 0.114));
          blended = mix(vec3(lum), blended, 1.02);
          blended = clamp((blended - 0.5) * 1.03 + 0.5, 0.0, 1.0);
          blended *= 0.99 + 0.01 * sin(uTime * 0.35 + vUv.x * 5.0);
          gl_FragColor = vec4(blended, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    disposables.push(vistaGeo, vistaMat);
    const vistaMesh = new THREE.Mesh(vistaGeo, vistaMat);
    vistaMesh.position.set(TRACK_LENGTH * 0.5, 16, 44);
    vistaMesh.renderOrder = -2;
    group.add(vistaMesh);

    const JPG_VISTAS = new Set<RaceThemeId>([
      'banana_run',
      'doughnut_bakery',
      'milk_express',
      'panda_grove',
      'wizard_spire',
      'detective_alley',
      'candle_speedway',
      'supercar_gp',
    ]);
    const vistaExt = JPG_VISTAS.has(event.id) ? 'jpg' : 'webp';
    const vistaUrl = `${import.meta.env.BASE_URL}images/race-worlds/${event.id}.${vistaExt}`;
    const loader = new THREE.TextureLoader();
    loader.load(
      vistaUrl,
      (tex) => {
        if (vistaDisposed) {
          tex.dispose();
          return;
        }
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = Math.min(4, maxAnisotropy);
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        vistaTexRef = tex;
        disposables.push(tex);
        if (vistaUniforms) {
          vistaUniforms.uTex.value = tex;
          if (isSoftwareGl) {
            vistaUniforms.uOpacity.value = 0.96;
          }
        }
        onVistaLoaded?.();
      },
      undefined,
      () => {
        // Keep clean procedural sky dome if image is unavailable
      }
    );
  }

  // Calibrated filmic lighting — warm sunlight vs cool sky bounce with crisp directional shadows
  const hemi = new THREE.HemisphereLight(skyHorizonHex, groundBounceHex, isNight ? 0.62 : 0.68);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(isNight ? '#c8deff' : '#ffe8c2', isNight ? 2.45 : 2.75);
  keyLight.position.set(22, 32, 22);
  keyLight.castShadow = enableShadows;
  keyLight.shadow.mapSize.width = shadowSize;
  keyLight.shadow.mapSize.height = shadowSize;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 110;
  keyLight.shadow.camera.left = -20;
  keyLight.shadow.camera.right = 20;
  keyLight.shadow.camera.top = 18;
  keyLight.shadow.camera.bottom = -18;
  keyLight.shadow.bias = -0.00025;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.radius = resolvedTier === 'high' ? 3.2 : 2.2;
  group.add(keyLight);
  group.add(keyLight.target);

  const fillLight = new THREE.DirectionalLight(
    isNight ? '#f7a85b' : '#96c4f5',
    isNight ? 0.58 : 0.56
  );
  fillLight.position.set(-16, 14, 28);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight(
    event.id === 'unicorn_kingdom' ? '#f5b8e8'
    : event.id === 'doughnut_bakery' ? '#ffd8e8'
    : event.id === 'speedway' || event.id === 'supercar_gp' || event.id === 'skyway' || event.id === 'uber_city' ? '#9be8ff'
    : event.id === 'dragonpeak' || event.id === 'candle_speedway' ? '#ff9652'
    : '#ffe8c2',
    isNight ? 1.95 : 1.38
  );
  rimLight.position.set(-22, 18, -28);
  group.add(rimLight);

  const finishProf = getTrackProfile(event.id, TRACK_FINISH_X + 4);
  const finishGlow = new THREE.PointLight('#ffe08c', isNight ? 5.2 : 2.8, 36, 1.32);
  finishGlow.position.set(TRACK_FINISH_X + 4, finishProf.y + 8, finishProf.z);
  group.add(finishGlow);

  const groundMat = addSculptedTerrain(group, event.id, trackHalfWidth, maxAnisotropy, disposables, resolvedTier);
  addDistantHorizon(group, event.id, isNight, disposables, resolvedTier);
  if (!['kitchen', 'laundry', 'vacuum_house', 'mug_cafe'].includes(event.id)) {
    addVolumetricClouds(group, isNight, disposables, anim, resolvedTier);
  }
  addTracksideFloraAndRocks(group, event.id, trackHalfWidth, maxAnisotropy, disposables, resolvedTier);
  addTrackCurbs(group, event.id, trackHalfWidth, maxAnisotropy, disposables, resolvedTier);

  const trackTexture = createTrackTexture(event.id, laneCount, maxAnisotropy);
  const trackBump = createTrackBumpTexture(event.id, laneCount, maxAnisotropy);
  const trackNormal = createTrackNormalTexture(event.id, laneCount, maxAnisotropy);
  const trackRough = createTrackRoughnessTexture(event.id, laneCount, maxAnisotropy);
  const trackLen = TRACK_LENGTH + 34;
  const trackXOffset = TRACK_LENGTH * 0.5 - 2;
  const trackSegX = resolvedTier === 'performance' ? 112 : resolvedTier === 'balanced' ? 148 : 192;
  const trackSegZ = resolvedTier === 'performance' ? 8 : 16;
  const trackGeo = new THREE.PlaneGeometry(trackLen, trackHalfWidth * 2, trackSegX, trackSegZ);
  const tPos = trackGeo.attributes.position as THREE.BufferAttribute;
  const tProf: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  for (let i = 0; i < tPos.count; i++) {
    const px = tPos.getX(i) + trackXOffset;
    const u = -tPos.getY(i);
    getTrackProfile(event.id, px, tProf);
    tPos.setXYZ(
      i,
      px,
      tProf.y + 0.02 + u * Math.sin(tProf.bank),
      tProf.z + u * Math.cos(tProf.bank)
    );
  }
  trackGeo.computeVertexNormals();

  const isRoughSoilTrack = ['safari', 'dirtarena', 'pasture', 'cow_pasture', 'dog_park', 'fox_woods'].includes(event.id);
  const usePhysTrack = resolvedTier !== 'performance' && !isSoftwareGl;
  const waterUniforms = event.isWaterTrack
    ? {
        uWaterTime: { value: 0 },
        uSkyTint: { value: new THREE.Color(skyHorizonHex) },
        uHalfWidth: { value: trackHalfWidth },
      }
    : null;
  const pbrRepeatX = event.id === 'speedway' || event.id === 'supercar_gp' || event.id === 'uber_city' ? 22 : 18;
  const trackPbrUniforms = !event.isWaterTrack
    ? {
        uTrackPbrDiff: { value: trackTexture as THREE.Texture },
        uTrackPbrBlend: { value: 0 },
        uTrackRepeat: { value: new THREE.Vector2(pbrRepeatX, 2.2) },
      }
    : null;
  const trackMat = event.isWaterTrack
    ? (usePhysTrack
        ? new THREE.MeshPhysicalMaterial({
            map: trackTexture,
            bumpMap: trackBump,
            bumpScale: 0.055,
            normalMap: trackNormal,
            normalScale: new THREE.Vector2(1.05, 1.05),
            roughnessMap: trackRough,
            roughness: 0.08,
            metalness: 0.16,
            clearcoat: 1.0,
            clearcoatRoughness: 0.03,
            envMapIntensity: 1.75,
          })
        : new THREE.MeshStandardMaterial({
            map: trackTexture,
            bumpMap: trackBump,
            bumpScale: 0.05,
            normalMap: trackNormal,
            normalScale: new THREE.Vector2(0.85, 0.85),
            roughnessMap: trackRough,
            roughness: 0.12,
            metalness: 0.22,
            envMapIntensity: 1.5,
          }))
    : event.id === 'unicorn_kingdom' || event.id === 'laundry' || event.id === 'doughnut_bakery'
      ? (usePhysTrack
          ? new THREE.MeshPhysicalMaterial({
              map: trackTexture,
              bumpMap: trackBump,
              bumpScale: 0.055,
              normalMap: trackNormal,
              normalScale: new THREE.Vector2(0.75, 0.75),
              roughnessMap: trackRough,
              roughness: event.id === 'unicorn_kingdom' ? 0.18 : 0.28,
              metalness: event.id === 'unicorn_kingdom' ? 0.12 : 0.06,
              clearcoat: event.id === 'unicorn_kingdom' ? 0.88 : 0.62,
              clearcoatRoughness: 0.12,
              iridescence: event.id === 'unicorn_kingdom' ? 0.48 : 0.0,
              iridescenceIOR: 1.38,
              envMapIntensity: 1.3,
            })
          : new THREE.MeshStandardMaterial({
              map: trackTexture,
              bumpMap: trackBump,
              bumpScale: 0.055,
              normalMap: trackNormal,
              normalScale: new THREE.Vector2(0.72, 0.72),
              roughnessMap: trackRough,
              roughness: 0.24,
              metalness: 0.14,
              envMapIntensity: 1.2,
            }))
      : new THREE.MeshStandardMaterial({
          map: trackTexture,
          bumpMap: trackBump,
          bumpScale: isRoughSoilTrack ? 0.16 : 0.09,
          normalMap: trackNormal,
          normalScale: new THREE.Vector2(isRoughSoilTrack ? 1.25 : 0.98, isRoughSoilTrack ? 1.25 : 0.98),
          roughnessMap: trackRough,
          roughness: isRoughSoilTrack ? 0.94 : event.id === 'uber_city' || event.id === 'speedway' || event.id === 'supercar_gp' ? 0.44 : 0.82,
          metalness: event.id === 'uber_city' || event.id === 'supercar_gp' ? 0.16 : event.id === 'speedway' ? 0.1 : 0.02,
          envMapIntensity: isRoughSoilTrack ? 0.72 : 1.08,
        });
  if (waterUniforms) {
    trackMat.customProgramCacheKey = () => `lrbr-water-v2-${event.id}`;
    trackMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWaterTime = waterUniforms.uWaterTime;
      shader.uniforms.uSkyTint = waterUniforms.uSkyTint;
      shader.uniforms.uHalfWidth = waterUniforms.uHalfWidth;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWaterTime;
          varying vec3 vWaterWorldPos;
          varying float vWaterEdgeDist;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float w1 = sin(position.x * 0.48 + uWaterTime * 1.9 + position.z * 0.31) * 0.04;
          float w2 = cos(position.x * 0.92 - uWaterTime * 2.4 + position.z * 0.74) * 0.022;
          transformed.y += w1 + w2;
          vWaterEdgeDist = abs(uv.y - 0.5) * 2.0;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWaterTime;
          uniform vec3 uSkyTint;
          varying vec3 vWaterWorldPos;
          varying float vWaterEdgeDist;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float rA = sin(vWaterWorldPos.x * 1.85 + uWaterTime * 1.7 + sin(vWaterWorldPos.z * 1.3) * 1.5);
          float rB = sin(vWaterWorldPos.z * 2.35 - uWaterTime * 1.4 + cos(vWaterWorldPos.x * 1.05) * 1.3);
          float caustic = pow(max(0.0, (rA * rB) * 0.5 + 0.5), 4.5);
          diffuseColor.rgb *= mix(0.86, 1.04, 1.0 - vWaterEdgeDist * 0.35);
          diffuseColor.rgb += vec3(0.09, 0.17, 0.15) * caustic;
          float foamBand = smoothstep(0.88, 0.99, vWaterEdgeDist + sin(vWaterWorldPos.x * 1.9 + uWaterTime * 1.5) * 0.03);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.92, 0.92), foamBand * 0.34);`
        )
        .replace(
          '#include <dithering_fragment>',
          `vec3 wViewDir = normalize(cameraPosition - vWaterWorldPos);
          float dxWave = cos(vWaterWorldPos.x * 2.2 + uWaterTime * 2.1) * 0.08 + sin(vWaterWorldPos.z * 3.1 - uWaterTime * 1.7) * 0.06;
          float dzWave = sin(vWaterWorldPos.z * 2.7 - uWaterTime * 2.3) * 0.08 + cos(vWaterWorldPos.x * 1.9 + uWaterTime * 1.4) * 0.05;
          vec3 wNorm = normalize(vec3(dxWave, 1.0, dzWave));
          float fresnel = 0.04 + 0.96 * pow(clamp(1.0 - max(dot(wViewDir, wNorm), 0.0), 0.0, 1.0), 4.0);
          vec3 sunDirW = normalize(vec3(0.45, 0.72, -0.52));
          vec3 sunHalf = normalize(sunDirW + wViewDir);
          float sunGlint = pow(max(dot(wNorm, sunHalf), 0.0), 92.0);
          gl_FragColor.rgb = mix(gl_FragColor.rgb, uSkyTint * 0.92, fresnel * 0.56);
          gl_FragColor.rgb += vec3(1.0, 0.96, 0.86) * sunGlint * 0.78;
          #include <dithering_fragment>`
        );
    };
  } else if (trackPbrUniforms) {
    trackMat.customProgramCacheKey = () => `lrbr-track-pbr-v2-${event.id}`;
    trackMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTrackPbrDiff = trackPbrUniforms.uTrackPbrDiff;
      shader.uniforms.uTrackPbrBlend = trackPbrUniforms.uTrackPbrBlend;
      shader.uniforms.uTrackRepeat = trackPbrUniforms.uTrackRepeat;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec2 vTrackPbrUv;
          varying vec3 vTrackWorldPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vTrackPbrUv = uv;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vTrackWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uTrackPbrDiff;
          uniform float uTrackPbrBlend;
          uniform vec2 uTrackRepeat;
          varying vec2 vTrackPbrUv;
          varying vec3 vTrackWorldPos;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          if (uTrackPbrBlend > 0.01) {
            vec2 pUv = vTrackPbrUv * uTrackRepeat;
            vec3 pbrDiff = texture2D(uTrackPbrDiff, pUv).rgb;
            float tMacro = 0.9 + 0.14 * sin(vTrackWorldPos.x * 0.14 + cos(vTrackWorldPos.z * 0.22));
            float markLum = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));
            float markingMask = smoothstep(0.68, 0.88, markLum) * 0.72;
            vec3 blendedRoad = mix(diffuseColor.rgb, pbrDiff * tMacro * (0.48 + 0.75 * diffuseColor.rgb), uTrackPbrBlend * (1.0 - markingMask));
            diffuseColor.rgb = blendedRoad;
          }`
        );
    };
  }
  disposables.push(trackTexture, trackBump, trackNormal, trackRough, trackGeo, trackMat);
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  const startGate = buildGantry(TRACK_START_X + 0.6, trackHalfWidth, event, false, maxAnisotropy, disposables, anim);
  const finishGate = buildGantry(TRACK_FINISH_X, trackHalfWidth, event, true, maxAnisotropy, disposables, anim);
  group.add(startGate, finishGate);

  addVictoryPodium(group, event, disposables, anim);
  addTracksideFences(group, trackHalfWidth, event.id, maxAnisotropy, disposables, resolvedTier);
  addTracksideCorridorDetails(group, event.id, trackHalfWidth, isNight, disposables, resolvedTier, maxAnisotropy);
  addFestoonStringLights(group, trackHalfWidth, event.id, disposables, anim);
  addTracksideSpectators(group, trackHalfWidth, event.id, disposables, anim, resolvedTier);

  const worldCtx: WorldBuilderCtx = {
    parent: group,
    theme: event.id,
    event,
    halfWidth: trackHalfWidth,
    trackLength: TRACK_LENGTH,
    isNight,
    maxAnisotropy,
    resolvedTier,
    disposables,
    sampleAt: (x: number) => getTrackProfile(event.id, x),
    rng,
    makeRoundedBoxGeo,
    createFacetedIcebergGeo,
    createAuroraMaterial,
    addVillageCottage: (p, x, y, z, rotY, scale, wallTex, roofHex, width, height, frostedRoof) =>
      addVillageCottage(p, x, y, z, rotY, scale, wallTex, roofHex, disposables, anim, width, height, frostedRoof),
    addGrandstand: (p, x, y, z, rotY, width, standMat, roofMat, ledMat) =>
      addGrandstand(p, x, y, z, rotY, width, standMat, roofMat, ledMat, disposables),
    addOrganicDeciduousTree: (p, x, y, z, scale, trunkMat, canopyMat) =>
      addOrganicDeciduousTree(p, x, y, z, scale, trunkMat, canopyMat, disposables),
    addEvergreenTree: (p, x, z, scale, foliageHex, frosted, baseY) =>
      addEvergreenTree(p, x, z, scale, disposables, foliageHex, frosted, baseY),
    addPineForest: (halfOffset, foliageHex, count, frosted) =>
      addPineForest(group, event.id, halfOffset, foliageHex, count, disposables, Boolean(frosted)),
    addSignpost: (x, y, z, rotY, label, bgHex, textHex, borderHex) =>
      addSignpost(group, x, y, z, rotY, label, bgHex, textHex, borderHex, disposables),
    addLanternRow: (spacing, glowHex, postHex) =>
      addLanternRow(group, event.id, trackHalfWidth, spacing, glowHex, postHex, disposables, anim),
    pushBlinkBulb: (x, y, z, colorIdx) => pushBlinkBulb(anim, x, y, z, colorIdx),
    addSpinner: (obj, axis, speed) => anim.spinners.push({ obj, axis, speed }),
    addBobber: (obj, baseY, amp, speed, phase) => anim.bobbers.push({ obj, baseY, amp, speed, phase }),
    addAurora: (mesh, baseOpacity, phase, baseZ) => anim.auroraCurtains.push({ mesh, baseOpacity, phase, baseZ }),
    addFlicker: (mat, base, amp, phase, speed) => anim.flickerMats.push({ mat, base, amp, phase, speed }),
  };

  const { boostPads, jumpRamps } = addTrackBoostPadsAndRamps(worldCtx);
  addWorldScenery(worldCtx);
  addSkyBirds(group, event.id, isNight, disposables, anim);
  flushBlinkBulbs(group, anim, disposables, 0.11);

  const particleCount = isSmallScreen
    ? resolvedTier === 'performance'
      ? 32
      : resolvedTier === 'balanced'
        ? 56
        : 84
    : resolvedTier === 'performance'
      ? 48
      : resolvedTier === 'balanced'
        ? 84
        : 128;
  const pGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);
  const minX = -15;
  const maxX = TRACK_LENGTH + 25;
  const maxY = 24;
  const maxZ = trackHalfWidth + 28;

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = minX + Math.random() * (maxX - minX);
    positions[i * 3 + 1] = Math.random() * maxY;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * maxZ;

    if (['unicorn_kingdom', 'dragonpeak', 'balloon_fest'].includes(event.id)) {
      velocities[i * 3] = (Math.random() - 0.5) * 0.9;
      velocities[i * 3 + 1] = 0.45 + Math.random() * 0.95;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    } else if (event.isWaterTrack) {
      velocities[i * 3] = -0.35 - Math.random() * 0.7;
      velocities[i * 3 + 1] = 0.2 + Math.random() * 0.65;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    } else {
      velocities[i * 3] = -1.1 - Math.random() * 1.2;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.55;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const spriteKind =
    event.isWaterTrack ? 'splash'
    : ['unicorn_kingdom', 'dragonpeak', 'speedway', 'uber_city', 'skyway'].includes(event.id) ? 'sparkle'
    : 'soft';
  const pSprite = createParticleSpriteTexture(spriteKind);
  const pColor =
    event.isWaterTrack ? '#dff8ff'
    : event.id === 'unicorn_kingdom' ? '#ffddf5'
    : event.id === 'skyway' || event.id === 'uber_city' ? '#70ffe8'
    : event.id === 'dragonpeak' ? '#ffb86b'
    : event.id === 'safari' || event.id === 'dirtarena' ? '#f5d8a8'
    : '#ffffff';
  const pMat = new THREE.PointsMaterial({
    map: pSprite,
    color: pColor,
    size: spriteKind === 'sparkle' ? 0.44 : spriteKind === 'splash' ? 0.4 : 0.34,
    transparent: true,
    opacity: spriteKind === 'soft' ? (['safari', 'dirtarena', 'fox_woods', 'pasture', 'cow_pasture', 'dog_park', 'jungle', 'tiger_wilds'].includes(event.id) ? 0.34 : 0.18) : 0.62,
    depthWrite: false,
    blending: spriteKind === 'sparkle' ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  disposables.push(pGeo, pSprite, pMat);
  const ambientParticles = new THREE.Points(pGeo, pMat);
  ambientParticles.frustumCulled = false;
  group.add(ambientParticles);

  const specUpdateInterval = resolvedTier === 'performance' ? 0.055 : resolvedTier === 'balanced' ? 0.032 : 0;
  let specUpdateAccum = specUpdateInterval;

  const update = (elapsed: number, dt: number, focusX?: number): void => {
    // Animate living water surfaces with crossed wave drift & real-time Fresnel/caustic shimmer
    if (event.isWaterTrack) {
      trackTexture.offset.x = (elapsed * 0.022) % 1;
      trackTexture.offset.y = Math.sin(elapsed * 0.28) * 0.04;
      trackNormal.offset.x = (elapsed * 0.055) % 1;
      trackNormal.offset.y = (elapsed * 0.032) % 1;
      if (waterUniforms) waterUniforms.uWaterTime.value = elapsed;
    } else if (event.id === 'unicorn_kingdom') {
      trackNormal.offset.x = (elapsed * 0.018) % 1;
    }
    // Smoothly fade in the painted panoramic vista once loaded & drift subtly with time
    if (vistaUniforms) {
      vistaUniforms.uTime.value = elapsed;
      if (vistaTexRef && vistaUniforms.uOpacity.value < 0.98) {
        vistaUniforms.uOpacity.value = Math.min(0.98, vistaUniforms.uOpacity.value + dt * 4.5);
      }
    }
    for (let i = 0; i < anim.spinners.length; i++) {
      const s = anim.spinners[i];
      s.obj.rotation[s.axis] += s.speed * dt;
    }
    for (let i = 0; i < anim.bobbers.length; i++) {
      const b = anim.bobbers[i];
      b.obj.position.y = b.baseY + Math.sin(elapsed * b.speed + b.phase) * b.amp;
    }
    for (let i = 0; i < anim.smokePuffs.length; i++) {
      const sp = anim.smokePuffs[i];
      const t = (elapsed * sp.speed + sp.phase) % 1;
      sp.mesh.position.set(
        sp.baseX + Math.sin(t * 5 + sp.phase) * 0.42 + t * 1.35,
        sp.baseY + t * 3.4,
        sp.baseZ
      );
      sp.mesh.scale.setScalar(0.55 + t * 1.15);
    }
    for (let i = 0; i < anim.auroraCurtains.length; i++) {
      const a = anim.auroraCurtains[i];
      a.mesh.position.z = a.baseZ + Math.sin(elapsed * 0.35 + a.phase) * 2.5;
      const mat = a.mesh.material as THREE.ShaderMaterial;
      if (mat.uniforms?.uTime) {
        mat.uniforms.uTime.value = elapsed + a.phase;
        mat.uniforms.uOpacity.value = a.baseOpacity + Math.sin(elapsed * 0.8 + a.phase) * 0.09;
      }
    }
    for (let i = 0; i < anim.flickerMats.length; i++) {
      const f = anim.flickerMats[i];
      f.mat.emissiveIntensity = f.base + Math.sin(elapsed * f.speed + f.phase) * f.amp;
    }
    for (let i = 0; i < anim.blinkChannels.length; i++) {
      const ch = anim.blinkChannels[i];
      const wave = elapsed * ch.speed + ch.phaseOffset;
      if (ch.mode === 'chase') {
        const s = Math.sin(wave);
        ch.mat.emissiveIntensity = s > 0 ? ch.baseIntensity + s * ch.ampIntensity * 1.15 : 0.35;
      } else if (ch.mode === 'twinkle') {
        const spark = Math.pow(Math.max(0, Math.sin(wave) * 0.5 + 0.5), 3);
        ch.mat.emissiveIntensity = 0.55 + spark * (ch.baseIntensity + ch.ampIntensity);
      } else {
        ch.mat.emissiveIntensity = ch.baseIntensity * 0.8 + (Math.sin(wave) * 0.5 + 0.5) * ch.ampIntensity;
      }
    }
    specUpdateAccum += dt;
    if (anim.spectators && (specUpdateInterval === 0 || specUpdateAccum >= specUpdateInterval)) {
      specUpdateAccum = 0;
      const {
        bodies,
        coatTrims,
        heads,
        ears,
        noses,
        glasses,
        hair,
        beards,
        ponytails,
        hats,
        pomPoms,
        scarves,
        scarfTails,
        armLs,
        armRs,
        gloveLs,
        gloveRs,
        legs,
        boots,
        flags,
        flagPoles,
        basePos,
        scales,
        phases,
        sides,
        exprIdx,
        count,
      } = anim.spectators;

      for (let i = 0; i < count; i++) {
        const sc = scales[i];
        const side = sides[i];
        const bx = basePos[i * 3];
        const byBase = basePos[i * 3 + 1];
        const bz = basePos[i * 3 + 2];
        const distToPack = focusX !== undefined ? Math.abs(bx - focusX) : 999;
        const excitement = distToPack < 16 ? 1 + (1 - distToPack / 16) * 1.15 : 1.0;
        const wave = elapsed * (3.4 + (excitement - 1) * 1.8) + phases[i];
        const bounce = Math.abs(Math.sin(wave)) * (0.15 * excitement);
        const sway = Math.sin(wave * 0.65) * (0.062 * excitement);
        const by = byBase + bounce;
        const faceYaw = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        const cosY = Math.cos(faceYaw);
        const sinY = Math.sin(faceYaw);
        const put = (lx: number, ly: number, lz: number) => {
          _specDummy.position.set(
            bx + (lx * cosY + lz * sinY) * sc,
            by + ly * sc,
            bz + (-lx * sinY + lz * cosY) * sc
          );
        };

        put(0, 0, 0);
        _specDummy.rotation.order = 'YXZ';
        _specDummy.rotation.set(sway, faceYaw, 0);
        _specDummy.scale.setScalar(sc);
        _specDummy.updateMatrix();
        bodies.setMatrixAt(i, _specDummy.matrix);
        coatTrims.setMatrixAt(i, _specDummy.matrix);

        put(0, -0.38 - bounce * 0.45, 0);
        _specDummy.rotation.set(0, faceYaw, 0);
        _specDummy.updateMatrix();
        legs.setMatrixAt(i, _specDummy.matrix);

        _specDummy.position.set(bx, byBase - 0.71 * sc, bz);
        _specDummy.rotation.set(0, faceYaw, 0);
        _specDummy.updateMatrix();
        boots.setMatrixAt(i, _specDummy.matrix);

        put(0, 0.62, 0);
        _specDummy.rotation.set(sway * 0.45, faceYaw, Math.sin(wave * 0.5) * 0.05);
        _specDummy.updateMatrix();
        hair.setMatrixAt(i, _specDummy.matrix);
        ears.setMatrixAt(i, _specDummy.matrix);
        noses.setMatrixAt(i, _specDummy.matrix);
        const myExpr = exprIdx[i];
        heads[myExpr].setMatrixAt(i, _specDummy.matrix);
        if (i % 4 === 2) glasses.setMatrixAt(i, _specDummy.matrix);
        if (i % 5 === 1) beards.setMatrixAt(i, _specDummy.matrix);
        if (i % 3 === 2) ponytails.setMatrixAt(i, _specDummy.matrix);

        if (i % 3 === 0) {
          put(0, 0.79, 0);
          _specDummy.updateMatrix();
          hats.setMatrixAt(i, _specDummy.matrix);
        }

        if (i % 3 === 1) {
          put(0, 0.42, 0);
          _specDummy.rotation.set(sway * 0.75, faceYaw, 0);
          _specDummy.updateMatrix();
          scarves.setMatrixAt(i, _specDummy.matrix);

          put(0.21, 0.24, 0.1);
          _specDummy.rotation.set(0.18 + Math.sin(wave * 1.1) * 0.12, faceYaw, 0.22 + bounce * 0.4);
          _specDummy.updateMatrix();
          scarfTails.setMatrixAt(i, _specDummy.matrix);
        }

        const armAmp = 0.28 * Math.min(1.4, excitement);
        const armSwingL = Math.sin(wave * 1.15) * armAmp;
        const armSwingR = Math.cos(wave * 1.05) * (armAmp * 1.1);
        const rxL = -1.65 + armSwingL;
        const rxR = 1.65 + armSwingR;
        const armLen = 0.4;
        const wLy = 0.3 - Math.cos(rxL) * armLen;
        const wLz = 0.31 - Math.sin(rxL) * armLen;
        const wRy = 0.3 - Math.cos(rxR) * armLen;
        const wRz = -0.31 - Math.sin(rxR) * armLen;

        put(0, 0.3, 0.31);
        _specDummy.rotation.set(rxL, faceYaw, 0);
        _specDummy.updateMatrix();
        armLs.setMatrixAt(i, _specDummy.matrix);

        put(0, wLy, wLz);
        _specDummy.rotation.set(rxL, faceYaw, Math.sin(wave * 2.2) * 0.12);
        _specDummy.updateMatrix();
        gloveLs.setMatrixAt(i, _specDummy.matrix);

        put(0, 0.3, -0.31);
        _specDummy.rotation.set(rxR, faceYaw, 0);
        _specDummy.updateMatrix();
        armRs.setMatrixAt(i, _specDummy.matrix);

        put(0, wRy, wRz);
        _specDummy.rotation.set(rxR, faceYaw, -Math.sin(wave * 2.1) * 0.12);
        _specDummy.updateMatrix();
        gloveRs.setMatrixAt(i, _specDummy.matrix);

        if (i % 4 === 0) {
          put(0.02, wRy, wRz);
          _specDummy.rotation.set(0.18 + Math.sin(wave * 1.4) * (0.22 * excitement), faceYaw, 0.12);
          _specDummy.updateMatrix();
          flagPoles.setMatrixAt(i, _specDummy.matrix);
          flags.setMatrixAt(i, _specDummy.matrix);
        }
      }

      for (const im of [
        bodies,
        coatTrims,
        ...heads,
        ears,
        noses,
        glasses,
        hair,
        beards,
        ponytails,
        hats,
        pomPoms,
        scarves,
        scarfTails,
        armLs,
        armRs,
        gloveLs,
        gloveRs,
        legs,
        boots,
        flags,
        flagPoles,
      ]) {
        im.instanceMatrix.needsUpdate = true;
      }
    }

    for (let i = 0; i < anim.birds.length; i++) {
      const b = anim.birds[i];
      const ang = elapsed * b.speed + b.phase;
      const x = b.centerX + Math.cos(ang) * b.radiusX;
      const z = b.centerZ + Math.sin(ang) * b.radiusZ;
      const dx = -Math.sin(ang) * b.radiusX * b.speed;
      const dz = Math.cos(ang) * b.radiusZ * b.speed;
      const y = b.baseY + Math.sin(elapsed * 0.9 + b.phase) * b.bobAmp;
      b.group.position.set(x, y, z);
      b.group.rotation.y = Math.atan2(-dz, dx);
      b.group.rotation.x = Math.sin(ang) * (b.speed > 0 ? 0.16 : -0.16);
      b.group.rotation.z = Math.cos(elapsed * 0.9 + b.phase) * 0.08;
      const flap = Math.sin(elapsed * b.flapSpeed + b.phase) * (0.48 + 0.22 * Math.sin(elapsed * 0.6 + b.phase));
      b.wingL.rotation.x = flap;
      b.wingR.rotation.x = -flap;
    }

    for (let i = 0; i < anim.clouds.length; i++) {
      const c = anim.clouds[i];
      const offset = ((elapsed * c.speed + i * 31) % c.span) - c.span * 0.5;
      c.mesh.position.x = TRACK_LENGTH * 0.5 + offset;
      c.mesh.position.y = c.baseY + Math.sin(elapsed * 0.14 + i) * 1.4;
    }
  };

  const hydrateAssets = async (isStale: () => boolean): Promise<void> => {
    const profile = getWorldAssetProfile(event.id);
    const propsGroup = new THREE.Group();
    const placements: Array<{ id: ModelId; x: number; zOff: number; h: number; yOff?: number; rotY?: number }> = [];
    const sideBase = trackHalfWidth + 2.4;

    if (['suburbia', 'cat_garden', 'dog_park', 'turtle_park', 'mug_cafe', 'kettle_teahouse', 'ice_cream_coast', 'detective_alley', 'candle_speedway'].includes(event.id)) {
      for (const lx of [8, 28, 48, 68, 86]) {
        placements.push({ id: 'street_lamp', x: lx, zOff: -(sideBase + 0.5), h: 4.6 });
      }
      placements.push({ id: 'wooden_bench', x: 18, zOff: -(sideBase + 1.3), h: 1.05, rotY: Math.PI });
      placements.push({ id: 'wooden_bench', x: 58, zOff: -(sideBase + 1.3), h: 1.05, rotY: Math.PI });
    } else if (['speedway', 'supercar_gp', 'dirtarena', 'uber_city', 'skyway'].includes(event.id)) {
      for (const bx of [10, 26, 42, 58, 74, 88]) {
        placements.push({ id: 'road_barrier', x: bx, zOff: -(trackHalfWidth + 1.15), h: 0.95, rotY: 0 });
      }
    } else if (event.id === 'unicorn_kingdom') {
      placements.push({ id: 'horse_statue', x: 24, zOff: -(sideBase + 2.4), h: 3.1, rotY: Math.PI * 0.45 });
      placements.push({ id: 'horse_statue', x: 64, zOff: -(sideBase + 2.4), h: 3.1, rotY: Math.PI * 0.45 });
    } else if (event.id === 'doughnut_bakery') {
      placements.push({ id: 'carrot_cake', x: 22, zOff: -(sideBase + 1.8), h: 2.0 });
      placements.push({ id: 'wooden_bench', x: 40, zOff: -(sideBase + 1.3), h: 1.05, rotY: Math.PI });
      placements.push({ id: 'carrot_cake', x: 58, zOff: -(sideBase + 1.8), h: 2.0 });
    } else if (['pirate_cove', 'airship_harbor', 'pasture', 'cow_pasture'].includes(event.id)) {
      placements.push({ id: 'wine_barrel', x: 18, zOff: -(sideBase + 1.2), h: 1.15 });
      placements.push({ id: 'wine_barrel', x: 20, zOff: -(sideBase + 1.5), h: 1.05 });
      placements.push({ id: 'wine_barrel', x: 56, zOff: -(sideBase + 1.2), h: 1.15 });
      if (event.id === 'airship_harbor') {
        placements.push({ id: 'street_lamp', x: 32, zOff: -(sideBase + 0.8), h: 4.5 });
        placements.push({ id: 'street_lamp', x: 68, zOff: -(sideBase + 0.8), h: 4.5 });
      }
    } else if (event.id === 'wizard_spire') {
      placements.push({ id: 'chandelier', x: 28, zOff: -(sideBase + 2.6), h: 2.6, yOff: 3.8 });
      placements.push({ id: 'chandelier', x: 62, zOff: -(sideBase + 2.6), h: 2.6, yOff: 3.8 });
    }

    // Bind real 1K photographic ground PBR albedo/normal/roughness maps directly onto terrain
    if (profile.groundPbr) {
      assetManager.loadPbrBase(profile.groundPbr, maxAnisotropy).then((set) => {
        if (!set || isStale()) return;
        const cloned = assetManager.clonePbrWithRepeat(set, 26, 22);
        disposables.push(cloned.diff, cloned.nor, cloned.rough);
        groundMat.map = cloned.diff;
        groundMat.normalMap = cloned.nor;
        groundMat.normalScale.set(profile.groundNormalScale * 0.92, profile.groundNormalScale * 0.92);
        groundMat.roughnessMap = cloned.rough;
        groundMat.roughness = 0.94;
        groundMat.needsUpdate = true;
      }).catch(() => {});
    }

    // Bind real 1K photographic track PBR albedo + normal + roughness micro-relief onto all non-water tracks
    if (!event.isWaterTrack && profile.trackPbr) {
      assetManager.loadPbrBase(profile.trackPbr, maxAnisotropy).then((set) => {
        if (!set || isStale()) return;
        const cloned = assetManager.clonePbrWithRepeat(set, pbrRepeatX, 2.2);
        disposables.push(cloned.diff, cloned.nor, cloned.rough);
        if (trackPbrUniforms) {
          trackPbrUniforms.uTrackPbrDiff.value = cloned.diff;
          trackPbrUniforms.uTrackPbrBlend.value = event.id === 'unicorn_kingdom' ? 0.42 : 0.72;
        }
        trackMat.normalMap = cloned.nor;
        trackMat.normalScale.set(profile.trackNormalScale, profile.trackNormalScale);
        trackMat.roughnessMap = cloned.rough;
        trackMat.roughness = Math.max(0.28, profile.trackRoughnessScale);
        trackMat.needsUpdate = true;
      }).catch(() => {});
    }

    if (placements.length === 0) return;
    const sample: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
    const loaded = await Promise.all(
      placements.map(async (p) => {
        const inst = await assetManager.instantiateModel(p.id, p.h, isSoftwareGl || !enableShadows, enableShadows);
        if (!inst) return null;
        getTrackProfile(event.id, p.x, sample);
        inst.position.set(p.x, sample.y + (p.yOff ?? 0), sample.z + p.zOff);
        inst.rotation.y = (p.rotY ?? 0) + sample.yaw;
        return inst;
      })
    );
    if (isStale()) return;
    let added = 0;
    for (const inst of loaded) {
      if (inst) {
        propsGroup.add(inst);
        added++;
      }
    }
    if (added > 0) {
      group.add(propsGroup);
    }
  };

  return {
    group,
    keyLight,
    ambientParticles,
    particleVelocities: velocities,
    particleBounds: { minX, maxX, maxY, maxZ },
    boostPads,
    jumpRamps,
    finishX: TRACK_FINISH_X,
    startX: TRACK_START_X,
    trackHalfWidth,
    trackTexture,
    skyTexture: skyTex,
    isNight,
    update,
    hydrateAssets,
    dispose: () => {
      vistaDisposed = true;
      scene.remove(group);
      disposables.forEach((d) => {
        const maybeShared = d as { userData?: { sharedAsset?: boolean }; dispose: () => void };
        if (maybeShared?.userData?.sharedAsset) return;
        maybeShared.dispose();
      });
    },
  };
}