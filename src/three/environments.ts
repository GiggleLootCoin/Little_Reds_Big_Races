import * as THREE from 'three';
import type { LightingMode, QualityTier, RaceEventDef, RaceThemeId } from '../types/race';
import {
  createBannerTextTexture,
  createBarkTexture,
  createClothTexturePair,
  createKnitTexturePair,
  createCheckerTexture,
  createCottageWallTexture,
  createGiftWrapTexture,
  createGingerbreadWallTexture,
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
  createLollipopSwirlTexture,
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

export interface WorldHandles {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  ambientParticles: THREE.Points;
  particleVelocities: Float32Array;
  particleBounds: { minX: number; maxX: number; maxY: number; maxZ: number };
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
    case 'polarbear':
      return { y: 0.9 + Math.sin(x * 0.044 + 0.4) * 0.85, z: Math.sin(x * 0.052) * 5.2, bankScale: 0.14 };
    case 'nutcracker':
      return { y: 0.24 + Math.cos(x * 0.032) * 0.2, z: Math.sin(x * 0.03) * 2.4, bankScale: 0.04 };
    case 'duck':
      return { y: 0, z: Math.sin(x * 0.058) * 5.8, bankScale: 0 };
    case 'car':
      return { y: 0.65 + Math.sin(x * 0.04) * 0.65, z: Math.sin(x * 0.052) * 5.6, bankScale: 0.22 };
    case 'penguin':
      return { y: 3.15 - t * 2.95 + Math.sin(x * 0.075) * 0.52, z: Math.sin(x * 0.048) * 4.6, bankScale: 0.15 };
    case 'sleigh':
      return { y: 2.75 - t * 2.45 + Math.cos(x * 0.05) * 0.32, z: -Math.sin(x * 0.046) * 4.6, bankScale: 0.14 };
    case 'donkey':
      return { y: 0.72 + Math.sin(x * 0.072) * 0.72, z: -Math.sin(x * 0.05) * 4.8, bankScale: 0.08 };
    case 'unicorn':
      return { y: Math.sin(t * Math.PI) * 2.75, z: Math.sin(x * 0.04) * 4.0, bankScale: 0.1 };
    case 'turkey':
      return { y: 1.15 + Math.sin(x * 0.068) * 1.12, z: Math.sin(x * 0.044) * 3.4, bankScale: 0.06 };
    case 'reindeer':
      return { y: 0.55 + Math.sin(x * 0.048) * 0.55, z: -Math.sin(x * 0.04) * 3.8, bankScale: 0.08 };
    case 'snowman':
      return { y: 0.45 + Math.cos(x * 0.042) * 0.45, z: Math.sin(x * 0.038 + 0.5) * 3.2, bankScale: 0.08 };
    case 'santa':
      return { y: 0.28 + Math.sin(x * 0.036) * 0.28, z: Math.sin(x * 0.032) * 2.6, bankScale: 0.04 };
    case 'elf':
      return { y: 0.32 + Math.cos(x * 0.05) * 0.32, z: -Math.sin(x * 0.036) * 2.8, bankScale: 0.05 };
    case 'gingerbread':
      return { y: 0.42 + Math.sin(x * 0.055) * 0.42, z: Math.sin(x * 0.045 + 1.0) * 3.4, bankScale: 0.07 };
    case 'candy':
      return { y: 0.48 + Math.sin(x * 0.06) * 0.48, z: -Math.sin(x * 0.048) * 3.6, bankScale: 0.09 };
    case 'cake':
      return { y: 0.38 + Math.sin(x * 0.046) * 0.38, z: Math.sin(x * 0.036 - 0.6) * 3.0, bankScale: 0.05 };
    case 'gifts':
      return { y: 0.25 + Math.cos(x * 0.04) * 0.25, z: -Math.sin(x * 0.035 + 0.4) * 2.6, bankScale: 0.04 };
    case 'tree':
      return { y: 0.52 + Math.sin(x * 0.052) * 0.52, z: Math.sin(x * 0.04 + 0.8) * 3.5, bankScale: 0.08 };
    case 'caroler':
      return { y: 0.22 + Math.sin(x * 0.035) * 0.22, z: -Math.sin(t * Math.PI) * 3.6, bankScale: 0.04 };
    case 'market':
      return { y: 0.2 + Math.cos(x * 0.035) * 0.2, z: Math.sin(t * Math.PI) * 3.4, bankScale: 0.04 };
    case 'train':
    default:
      return { y: 0.75 + Math.sin(x * 0.034) * 0.75, z: Math.sin(x * 0.042) * 4.2, bankScale: 0.1 };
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
    theme === 'unicorn' || theme === 'cake' || theme === 'candy'
      ? ['#ff4f9a', '#44f5ff', '#ffe14f', '#c77dff', '#fff5dc']
      : theme === 'reindeer' || theme === 'penguin' || theme === 'polarbear'
      ? ['#39f3c7', '#61b8ff', '#d07aff', '#ffe15c', '#fff7e0']
      : theme === 'car'
      ? ['#ff3b30', '#ffd000', '#00e5ff', '#39ff6d', '#fff4cc']
      : ['#ff3148', '#22e66a', '#ffd93b', '#2aa8ff', '#fff0c4'];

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
function addDecoratedTree(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  foliageHex = '#1a5236',
  _unused = true,
  ornamented = true,
  baseY = 0
): void {
  void _unused;
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.scale.setScalar(scale);

  const barkTex = createBarkTexture(2);
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.96, metalness: 0.0 });
  const pineTex = getPineBoughTexture(foliageHex, true, 4);
  const frondMat = new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    roughness: 0.58,
    metalness: 0.02,
  });
  const innerCol = new THREE.Color(foliageHex).multiplyScalar(0.72);
  const coreMat = new THREE.MeshStandardMaterial({ color: innerCol, roughness: 0.88, metalness: 0.0 });
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe994',
    emissive: new THREE.Color('#ffbe2e'),
    emissiveIntensity: 2.15,
    roughness: 0.14,
    metalness: 0.85,
    toneMapped: false,
  });
  const baubleColors = ['#e02d3a', '#f7d054', '#3896d4', '#e868a6'];

  const trunkGeo = createFlaredTrunkGeo(0.2, 0.42, 6.2, 18);
  const coreGeo = new THREE.ConeGeometry(0.92, 5.2, 12);
  const starGeo = new THREE.OctahedronGeometry(0.42, 1);
  const bGeo = new THREE.SphereGeometry(0.2, 16, 12);
  disposables.push(trunkMat, frondMat, coreMat, starMat, trunkGeo, coreGeo, starGeo, bGeo);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Subtle dark shadowed inner evergreen core so whorls look lush and deep from every angle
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

  if (ornamented) {
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.y = 7.12;
    anim.spinners.push({ obj: star, axis: 'y', speed: 1.35 });
    g.add(star);

    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + i * 0.35;
      const tierY = i % 3 === 0 ? 2.1 : i % 3 === 1 ? 3.45 : 4.75;
      const rad = i % 3 === 0 ? 2.1 : i % 3 === 1 ? 1.56 : 1.08;
      const col = baubleColors[(i + Math.round(x)) % baubleColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: new THREE.Color(col),
        emissiveIntensity: 0.72,
        roughness: 0.1,
        metalness: 0.88,
        envMapIntensity: 1.55,
      });
      disposables.push(bMat);
      const b = new THREE.Mesh(bGeo, bMat);
      b.position.set(Math.cos(angle) * rad, tierY, Math.sin(angle) * rad);
      g.add(b);
    }

    const spiralCount = 22;
    for (let s = 0; s < spiralCount; s++) {
      const t = s / (spiralCount - 1);
      const ang = t * Math.PI * 6.5 + x * 0.3;
      const localY = 1.6 + t * 4.85;
      const localR = (2.32 * (1 - t) + 0.48 * t) * scale;
      pushBlinkBulb(anim, x + Math.cos(ang) * localR, baseY + localY * scale, z + Math.sin(ang) * localR, s + Math.round(x));
    }
  }

  parent.add(g);
}

/** Instanced lush feathered pine bough forest conforming to curved track corridors */
function addPineForest(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  foliageHex: string,
  count: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const isSnowy = ['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'polarbear', 'tree', 'gifts', 'turkey', 'nutcracker'].includes(theme);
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
    // Match addSculptedTerrain elevation exactly and sink base slightly so zero trees float on slopes
    const bankInner = theme === 'duck' ? halfWidth + 0.45 : halfWidth + 2.6;
    const distOut = Math.max(0, Math.abs(lateral) - bankInner);
    const ramp = Math.min(1, distOut / 15);
    const farRamp = Math.max(0, (distOut - 22) / 38);
    const waveA = Math.sin(x * 0.055 + z * 0.048) * 1.55;
    const waveB = Math.cos(x * 0.11 - z * 0.085) * 0.85;
    const crag = Math.sin(x * 0.18 + z * 0.15) * 0.45 * farRamp;
    const isValley = ['snowman', 'sleigh', 'reindeer', 'santa', 'train', 'penguin', 'donkey', 'polarbear', 'turkey'].includes(theme);
    const isFjord = theme === 'polarbear';
    const ridgePeak = isFjord ? 32 : isValley ? 22 : 11.5;
    const ridge = Math.pow(farRamp, 1.28) * (ridgePeak + Math.sin(x * 0.068 + z * 0.032) * 8.2 + Math.cos(x * 0.135) * 3.8);
    const endFade = x < -45 || x > TRACK_LENGTH + 45 ? 1.32 : 1.0;
    const terrainY = prof.y + (ramp * (0.68 + waveA + waveB) + ridge + crag) * endFade - 0.05;
    const groundY = Math.max(prof.y - 0.08, terrainY) - 0.35;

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
  // Skip indoor grand hall / pure ice rink tracks where grass tufts would look unnatural
  if (theme === 'nutcracker') return;

  const isDesert = theme === 'donkey';
  const isSnowy = ['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'polarbear', 'tree', 'gifts', 'turkey'].includes(theme);
  const isCandy = theme === 'gingerbread' || theme === 'candy' || theme === 'cake';
  const isUnicorn = theme === 'unicorn';

  const density = resolvedTier === 'high' ? 1.0 : resolvedTier === 'balanced' ? 0.65 : 0.35;
  const rockCount = Math.round(36 * density);
  const tuftCount = Math.round((isCandy ? 0 : isSnowy ? 48 : 96) * density);
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // Grounded multi-octave sculpted boulders flanking track verges & hillsides
  const rockGeo = getSculptedBoulderGeo(0);
  const rockColor = isDesert ? '#b57b52' : isSnowy ? '#7e8fa0' : isCandy ? '#d4b8a6' : '#6c7270';
  const rockMat = new THREE.MeshStandardMaterial({ color: rockColor, roughness: 0.92, metalness: 0.04 });
  disposables.push(rockMat);
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -18 + rng(i * 4.3 + 9.1) * (TRACK_LENGTH + 48);
    getTrackProfile(theme, x, prof);
    const lat = side * (halfWidth + 2.6 + rng(i * 7.1 + 2.3) * 20);
    const scX = 0.55 + rng(i * 5.3) * 1.35;
    const scY = 0.35 + rng(i * 6.7) * 0.72;
    const scZ = 0.55 + rng(i * 8.9) * 1.15;
    const groundY = prof.y + Math.max(0, (Math.abs(lat) - (halfWidth + 8)) * 0.09) - 0.14;
    dummy.position.set(x, groundY, prof.z + lat);
    dummy.rotation.set(0, rng(i * 11.7) * Math.PI * 2, 0);
    dummy.scale.set(scX, scY, scZ);
    dummy.updateMatrix();
    rocks.setMatrixAt(i, dummy.matrix);
    tint.setRGB(1, 1, 1).offsetHSL(0, 0, (rng(i * 3.3) - 0.5) * 0.16);
    rocks.setColorAt(i, tint);
  }
  rocks.computeBoundingSphere();
  parent.add(rocks);

  // Alpha-cutout lush grass / desert sage / frosted winter reed & wildflower tufts
  if (tuftCount > 0) {
    const tuftGeo = getCrossedTuftGeo(1.05, isSnowy ? 0.62 : 0.78);
    const baseHex = isDesert ? '#6d7f4b' : isSnowy ? '#5c7c6d' : isUnicorn ? '#32a866' : '#2d7a36';
    const tipHex = isDesert ? '#a9b574' : isSnowy ? '#cfe4ea' : isUnicorn ? '#84f0a8' : '#85d65c';
    const flowerHex = isUnicorn ? '#ff72c6' : isDesert ? '#f2c14e' : !isSnowy ? '#fff08a' : null;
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
      const groundY = prof.y + Math.max(0, (Math.abs(lat) - (halfWidth + 8)) * 0.09) - 0.04;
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

/** Sculpted continuous undulating terrain with elevation & slope vertex shading for natural depth (ZERO haze!) */
function addSculptedTerrain(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const groundTex = createGroundTexture(theme, maxAnisotropy);
  const groundBump = createGroundBumpTexture(maxAnisotropy);
  const groundNormal = createGroundNormalTexture(maxAnisotropy);
  const segX = 240;
  const segZ = 152;
  const width = 580;
  const depth = 460;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const bankInner = theme === 'duck' ? halfWidth + 0.45 : halfWidth + 2.6;
  const isValley = ['snowman', 'sleigh', 'reindeer', 'santa', 'train', 'penguin', 'donkey', 'polarbear', 'turkey'].includes(theme);
  const isCoastal = theme === 'duck';
  const isFjord = theme === 'polarbear';
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  for (let i = 0; i < pos.count; i++) {
    const localX = pos.getX(i);
    const wz = pos.getZ(i);
    const wx = localX + TRACK_LENGTH * 0.5;
    getTrackProfile(theme, wx, prof);

    const absZ = Math.abs(wz - prof.z);

    if (absZ <= bankInner) {
      pos.setY(i, prof.y + (isCoastal ? -0.34 : -0.07));
      continue;
    }

    const distOut = absZ - bankInner;
    const ramp = Math.min(1, distOut / 15);
    const farRamp = Math.max(0, (distOut - 22) / 38);

    const waveA = Math.sin(wx * 0.055 + wz * 0.048) * 1.55;
    const waveB = Math.cos(wx * 0.11 - wz * 0.085) * 0.85;
    const crag = Math.sin(wx * 0.18 + wz * 0.15) * 0.45 * farRamp;
    const ridgePeak = isFjord ? 32 : isValley ? 22 : 11.5;
    const ridge = Math.pow(farRamp, 1.28) * (ridgePeak + Math.sin(wx * 0.068 + wz * 0.032) * 8.2 + Math.cos(wx * 0.135) * 3.8);

    const endFade = wx < -45 || wx > TRACK_LENGTH + 45 ? 1.32 : 1.0;
    const h = prof.y + (ramp * (0.68 + waveA + waveB) + ridge + crag) * endFade - 0.05;
    pos.setY(i, Math.max(prof.y + (isCoastal ? 0.06 : -0.06), h));
  }
  geo.computeVertexNormals();

  // Compute subtle elevation & slope shading so rolling hills, banks & ridges pop in razor-sharp 3D!
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const vColors = new Float32Array(pos.count * 3);
  const lowTint = new THREE.Color('#d2dae2');
  const midTint = new THREE.Color('#ffffff');
  const rockTint = new THREE.Color('#9fa7b2');
  const crestTint = new THREE.Color('#ffffff');
  const cTmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i);
    const ny = Math.max(0, norm.getY(i));
    const slope = 1 - ny;
    cTmp.copy(lowTint).lerp(midTint, THREE.MathUtils.clamp((h + 1) / 8, 0, 1));
    if (slope > 0.18) {
      cTmp.lerp(rockTint, THREE.MathUtils.clamp((slope - 0.18) * 1.9, 0, 0.52));
    }
    if (h > 14) {
      cTmp.lerp(crestTint, THREE.MathUtils.clamp((h - 14) / 22, 0, 0.5));
    }
    vColors[i * 3] = cTmp.r;
    vColors[i * 3 + 1] = cTmp.g;
    vColors[i * 3 + 2] = cTmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(vColors, 3));

  const isSnowGround = ['snowman', 'santa', 'sleigh', 'elf', 'caroler', 'train', 'market', 'turkey', 'tree', 'gifts', 'nutcracker'].includes(theme);
  const isIceGround = theme === 'penguin' || theme === 'reindeer' || theme === 'polarbear';
  const snowSet = isSnowGround ? createSnowSparkleTextures(maxAnisotropy) : null;
  const rockNorm = theme === 'donkey' ? createSandstoneNormalTexture(maxAnisotropy) : null;
  const mat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundBump,
    bumpScale: isIceGround ? 0.12 : 0.22,
    normalMap: snowSet ? snowSet.normalMap : rockNorm ? rockNorm : groundNormal,
    normalScale: new THREE.Vector2(theme === 'donkey' ? 1.25 : 0.9, theme === 'donkey' ? 1.25 : 0.9),
    roughnessMap: snowSet ? snowSet.roughnessMap : null,
    vertexColors: true,
    roughness: isIceGround ? 0.44 : isSnowGround ? 0.92 : theme === 'donkey' ? 0.96 : 0.9,
    metalness: isIceGround ? 0.08 : 0.0,
  });
  disposables.push(groundTex, groundBump, groundNormal, geo, mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(TRACK_LENGTH * 0.5, 0, 0);
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** Dual-tier 360° sculpted Alpine Mountain Range ring with jagged glacial peaks, rock strata, foothill layer & snowcaps (ZERO fog!) */
function addDistantHorizon(
  parent: THREE.Group,
  theme: RaceThemeId,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>
): void {
  const palette: Record<RaceThemeId, [string, string, string]> = {
    polarbear: ['#14385c', '#2c648f', '#e8f8ff'],
    penguin: ['#153d63', '#2e6896', '#e4f6ff'],
    snowman: ['#2a4466', '#4c6d91', '#f4f9ff'],
    santa: ['#213654', '#405a7d', '#f2f7ff'],
    sleigh: ['#393154', '#63537d', '#fff0f6'],
    reindeer: ['#102e4d', '#245880', '#d8f2ff'],
    caroler: ['#1e2a40', '#3d4f6b', '#e6effa'],
    train: ['#1e364f', '#3c5f80', '#eef5fc'],
    market: ['#3d2f38', '#6b5258', '#f7ebe6'],
    nutcracker: ['#261836', '#4a3363', '#f2f5fc'],
    gifts: ['#311b4f', '#5b3985', '#f3e3ff'],
    tree: ['#12382b', '#26614a', '#daf5e9'],
    elf: ['#15403b', '#2d756b', '#dffaf3'],
    gingerbread: ['#66361c', '#9c5b34', '#fff7eb'],
    candy: ['#8c355d', '#cc6291', '#ffedf6'],
    cake: ['#853861', '#c76999', '#fff0f8'],
    donkey: ['#6e321a', '#b85b2c', '#f5c284'],
    turkey: ['#1c3857', '#3a5f87', '#eef6ff'],
    unicorn: ['#21593d', '#3e9668', '#c8f7dc'],
    duck: ['#1c5234', '#398a54', '#a8e6b0'],
    car: ['#14302a', '#295948', '#78ba90'],
  };
  const [rockHex, midHex, crestHex] = palette[theme];

  const buildMountainRing = (
    innerR: number,
    outerR: number,
    peakHeight: number,
    angularSegs: number,
    radialSegs: number,
    seedOff: number,
    snowStart: number
  ) => {
    const geo = new THREE.PlaneGeometry(1, 1, angularSegs, radialSegs);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const rockCol = new THREE.Color(isNight ? new THREE.Color(rockHex).multiplyScalar(0.82) : rockHex);
    const midCol = new THREE.Color(isNight ? new THREE.Color(midHex).multiplyScalar(0.8) : midHex);
    const snowCol = new THREE.Color(isNight ? new THREE.Color(crestHex).multiplyScalar(0.76) : crestHex);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i) + 0.5; // 0..1 around 360 deg
      const v = pos.getY(i) + 0.5; // 0 = inner foot, 1 = outer base
      const ang = u * Math.PI * 2;
      const ridgeArch = Math.sin(v * Math.PI);

      // Multi-octave ridged multifractal mountain silhouette (dramatic sharp alpine peaks + valleys!)
      const n1 = 1 - Math.abs(Math.sin(ang * 5.0 + seedOff));
      const n2 = 1 - Math.abs(Math.sin(ang * 11.0 + seedOff * 1.7 + v * 2.2));
      const n3 = Math.sin(ang * 23.0 - seedOff * 0.9 + v * 4.5) * 0.5 + 0.5;
      const n4 = Math.cos(ang * 37.0 + v * 7.1 + seedOff) * 0.5 + 0.5;
      const peakFactor = Math.pow(n1, 1.45) * 0.58 + Math.pow(n2, 1.7) * 0.34 + n3 * 0.14 + n4 * 0.06;

      // Keep valley passes slightly lower along X ends so camera vistas remain soaring & open
      const h = -3.0 + Math.pow(ridgeArch, 0.85) * peakHeight * (0.28 + peakFactor * 0.95);
      const radius = THREE.MathUtils.lerp(innerR, outerR, v) + Math.sin(ang * 9 + v * 3.1 + seedOff) * 6.5;

      pos.setXYZ(i, TRACK_LENGTH * 0.5 + Math.cos(ang) * radius, h, Math.sin(ang) * radius);
    }
    geo.computeVertexNormals();

    const norm = geo.attributes.normal as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const hNorm = THREE.MathUtils.clamp((y + 3.0) / Math.max(1, peakHeight), 0, 1.3);
      const ny = Math.max(0, norm.getY(i));
      // Dramatic crisp sunlit faces + granite cliffs + bright snowcaps
      tmp.copy(rockCol).lerp(midCol, THREE.MathUtils.clamp(hNorm * 1.25, 0, 1));
      const strata = 0.92 + 0.12 * Math.sin(y * 0.55);
      tmp.multiplyScalar(strata);
      const snowBlend = THREE.MathUtils.smoothstep(hNorm + (ny - 0.55) * 0.45, snowStart, snowStart + 0.24);
      tmp.lerp(snowCol, snowBlend);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    disposables.push(geo, mat);
    const mesh = new THREE.Mesh(geo, mat);
    parent.add(mesh);
  };

  // Tier 1: Mid-ground sculpted foothill range (deep dramatic parallax framing)
  buildMountainRing(118, 178, 34, 320, 26, 0.8, 0.72);
  // Tier 2: Soaring jagged Alpine peaks crowning the horizon
  buildMountainRing(168, 255, 74, 420, 32, 2.6, 0.48);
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
  disposables: Array<{ dispose: () => void }>
): void {
  const xStart = -19;
  const xEnd = TRACK_FINISH_X + 19;
  const steps = 144;

  if (theme === 'duck') {
    const stoneTex = createStoneWallTexture(maxAnisotropy, '#8a8275');
    const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
    const copingMat = new THREE.MeshStandardMaterial({ color: '#aba294', roughness: 0.7 });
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
  if (theme === 'car') {
    const tex = createStripeTexture('#d4202c', '#f8f6f2', maxAnisotropy, 18);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  } else if (theme === 'penguin' || theme === 'reindeer' || theme === 'polarbear') {
    curbMat = new THREE.MeshStandardMaterial({
      color: theme === 'polarbear' ? '#7fe5ff' : '#c4edff',
      roughness: 0.16,
      metalness: 0.22,
    });
  } else if (theme === 'candy' || theme === 'gingerbread') {
    const tex = createStripeTexture('#d42436', '#fff8ee', maxAnisotropy, 16);
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28 });
  } else if (theme === 'cake' || theme === 'unicorn') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#f3d296', roughness: 0.26, metalness: 0.48 });
  } else if (theme === 'santa' || theme === 'gifts' || theme === 'sleigh' || theme === 'nutcracker') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.24, metalness: 0.72 });
  } else if (theme === 'donkey') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#70492b', roughness: 0.88 });
  } else {
    const tex = createStoneWallTexture(maxAnisotropy, '#6d7582');
    disposables.push(tex);
    curbMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 });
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

/** Instanced sculpted cheering crowd people — expressive painted faces, hair, pom-pom beanies, tailored coats, scarves, waving arms, boots & flags */
function addTracksideSpectators(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  qualityTier: Exclude<QualityTier, 'auto'> = 'high'
): void {
  // Scale the instanced crowd by resolved quality tier so phones keep a lively visible audience
  // without stalling a budget mobile GPU (e.g. Samsung Galaxy A12 PowerVR GE8320).
  const count =
    qualityTier === 'performance'
      ? (theme === 'car' ? 56 : 42)
      : qualityTier === 'balanced'
      ? (theme === 'car' ? 156 : 132)
      : (theme === 'car' ? 216 : 144);
  const faceTextures = [0, 1, 2, 3].map((v) => createSpectatorFaceTexture(v));

  // Tailored layered winter parka / stadium jacket (shoulder slope, cinched waist, flared skirt hem, collar)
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

  // Knit cuffed winter beanie silhouette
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
    theme === 'candy' || theme === 'cake' || theme === 'unicorn'
      ? ['#ff5d8f', '#2ec4b6', '#ffd166', '#8d5ae8', '#ff9f1c', '#e6397b']
      : theme === 'car'
      ? ['#d9232f', '#1d6fa5', '#f5c542', '#22a362', '#e86f24', '#eef2f7']
      : theme === 'polarbear' || theme === 'penguin' || theme === 'reindeer'
      ? ['#0096c7', '#d62828', '#fcbf49', '#2a9d8f', '#f77f00', '#3d5a80']
      : theme === 'duck' || theme === 'donkey'
      ? ['#d97724', '#2e7d32', '#1976d2', '#e0b030', '#8d4e2a', '#a8323c']
      : ['#c82330', '#1d6f44', '#265c9c', '#e6a630', '#8c3b64', '#b8422c'];
  const scarfPalette = ['#fff6e0', '#f7d560', '#e63946', '#2ec4b6', '#457b9d', '#ff9f1c'];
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

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const crowdRow = Math.floor(i / 2) % 3;
    const rowDepth = crowdRow * (theme === 'car' ? 1.28 : 1.12);
    const rowStagger = (crowdRow % 2) * 0.72;
    const x = 3.2 + rng(i * 4.7) * (TRACK_LENGTH - 5.2) + rowStagger;
    getTrackProfile(theme, x, prof);
    const z = prof.z + side * (halfWidth + (theme === 'car' ? 5.1 : 2.25) + rowDepth + rng(i * 2.3) * 0.72);
    const sc = 1.02 + rng(i * 5.9) * 0.34;
    // Plant boots cleanly on the ground surface (coat bottom sits at 0.66*sc above soles)
    const yBase = prof.y + (theme === 'car' ? 1.54 + (i % 3) * 0.85 : 0.72 * sc);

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
      _specDummy.scale.setScalar(sc);

      put(0, 0.79, 0);
      _specDummy.updateMatrix();
      hats.setMatrixAt(i, _specDummy.matrix);

      put(0, 1.14, 0);
      _specDummy.updateMatrix();
      pomPoms.setMatrixAt(i, _specDummy.matrix);

      put(0, 0.42, 0);
      _specDummy.updateMatrix();
      scarves.setMatrixAt(i, _specDummy.matrix);

      put(0.21, 0.24, 0.1);
      _specDummy.rotation.set(0.18, faceYaw, 0.22);
      _specDummy.updateMatrix();
      scarfTails.setMatrixAt(i, _specDummy.matrix);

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
  const count = theme === 'nutcracker' ? 6 : 12;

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

  // Delicate beak pointing along +X
  const beakGeo = new THREE.ConeGeometry(0.032, 0.18, 8);
  beakGeo.rotateZ(-Math.PI / 2);
  beakGeo.translate(0.54, 0.01, 0);

  // Sculpted fanned tail feathers pointing backward (-X)
  const tailShape = new THREE.Shape();
  tailShape.moveTo(0, 0);
  tailShape.lineTo(-0.42, 0.19);
  tailShape.quadraticCurveTo(-0.46, 0.08, -0.36, 0);
  tailShape.quadraticCurveTo(-0.46, -0.08, -0.42, -0.19);
  tailShape.closePath();
  const tailGeo = new THREE.ShapeGeometry(tailShape, 8);
  tailGeo.rotateX(Math.PI / 2);
  tailGeo.translate(-0.34, 0.015, 0);

  // Curved swept gull/dove wing shape extending along +Z (right wing mirrored cleanly)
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
    theme === 'duck'
      ? ['#ffffff', '#e8f4fc', '#cbd9e6']
      : theme === 'unicorn' || theme === 'cake' || theme === 'candy'
      ? ['#fff5fc', '#ffd1eb', '#d9f4ff', '#fff2c2']
      : theme === 'turkey' || theme === 'donkey' || theme === 'market'
      ? ['#fff6e8', '#d9986a', '#8c5d3f', '#f4d3b0']
      : theme === 'nutcracker' || theme === 'gifts' || theme === 'tree'
      ? ['#fffdf4', '#ffe9a8', '#f5f0e2']
      : theme === 'penguin' || theme === 'polarbear' || theme === 'reindeer'
      ? ['#f8fcff', '#d6ecfa', '#eef7ff']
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
        color: new THREE.Color(hex).lerp(new THREE.Color(theme === 'duck' ? '#6c8aa3' : theme === 'turkey' ? '#5c3c24' : '#bcc8d9'), 0.28),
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
    const wMeshL = new THREE.Mesh(wingGeo, bMat);
    wingL.add(wMeshL);

    const wingR = new THREE.Group();
    wingR.position.set(0.02, 0.04, -0.07);
    const wMeshR = new THREE.Mesh(wingGeo, bMat);
    wMeshR.scale.z = -1;
    wingR.add(wMeshR);

    birdGroup.add(wingL, wingR);

    const sc = (theme === 'nutcracker' ? 0.65 : 0.85) + rng(i * 7.3) * 0.62;
    birdGroup.scale.setScalar(sc);

    const centerX = 8 + (i / Math.max(1, count - 1)) * (TRACK_LENGTH - 12) + (rng(i * 3.1) - 0.5) * 14;
    const centerZ = (i % 2 === 0 ? -1 : 1) * (8 + rng(i * 5.7) * 18);
    const baseY = theme === 'nutcracker' ? 11.5 + rng(i * 4.3) * 4.5 : 13.5 + rng(i * 4.3) * 12.5;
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
  disposables: Array<{ dispose: () => void }>
): void {
  if (theme === 'duck' || theme === 'car') return;

  let postMat: THREE.MeshStandardMaterial;
  let railMat: THREE.MeshStandardMaterial;

  if (theme === 'gingerbread' || theme === 'candy' || theme === 'cake') {
    const tex = createStripeTexture('#d42436', '#fff9f2', maxAnisotropy, 16);
    disposables.push(tex);
    postMat = new THREE.MeshPhysicalMaterial({ color: '#fff9f2', roughness: 0.16, clearcoat: 0.92, clearcoatRoughness: 0.08, envMapIntensity: 1.3 });
    railMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.14, metalness: 0.04, clearcoat: 0.95, clearcoatRoughness: 0.07, envMapIntensity: 1.35 });
  } else if (theme === 'santa' || theme === 'gifts' || theme === 'sleigh' || theme === 'unicorn' || theme === 'nutcracker') {
    postMat = new THREE.MeshStandardMaterial({ color: '#f0c85c', roughness: 0.22, metalness: 0.88, envMapIntensity: 1.4 });
    railMat = new THREE.MeshStandardMaterial({ color: theme === 'unicorn' ? '#e882b8' : theme === 'nutcracker' ? '#9c1028' : '#b81d2c', roughness: 0.52, metalness: 0.15 });
  } else if (theme === 'penguin' || theme === 'reindeer' || theme === 'polarbear') {
    postMat = new THREE.MeshPhysicalMaterial({ color: '#b8e8ff', roughness: 0.18, metalness: 0.08, clearcoat: 0.88, clearcoatRoughness: 0.12 });
    railMat = new THREE.MeshPhysicalMaterial({ color: theme === 'polarbear' ? '#00a8cc' : '#2b78b8', roughness: 0.22, metalness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.15 });
  } else if (theme === 'caroler' || theme === 'market' || theme === 'train') {
    postMat = new THREE.MeshStandardMaterial({ color: '#1d222c', roughness: 0.36, metalness: 0.82 });
    railMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.34, metalness: 0.86 });
  } else {
    const woodTex = createWeatheredWoodTexture(maxAnisotropy);
    const woodNorm = createWoodNormalTexture(maxAnisotropy);
    disposables.push(woodTex);
    postMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.85, 0.85), roughness: 0.88, metalness: 0.0 });
    railMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.95, 0.95), color: '#d8c2a6', roughness: 0.86, metalness: 0.0 });
  }
  disposables.push(postMat, railMat);

  // Sculpted turned fence post with flared plinth collar & smooth rounded finial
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
  const postGeo = new THREE.LatheGeometry(turnedPts, 16);
  postGeo.computeVertexNormals();
  const finialGeo = new THREE.SphereGeometry(0.16, 16, 12);
  disposables.push(postGeo, finialGeo);

  const postPositions: number[] = [];
  for (let x = -6; x <= TRACK_LENGTH + 12; x += 6) postPositions.push(x);
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPositions.length * 2);
  const finials = new THREE.InstancedMesh(finialGeo, railMat, postPositions.length * 2);
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  let idx = 0;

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
    const topGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 64, 0.072, 10, false);
    const midGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 64, 0.062, 10, false);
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

  // Add warm glowing post lanterns & snow caps on winter/village/bakery tracks matching event card artwork!
  const isSnowyFence = ['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'polarbear', 'tree', 'gifts', 'turkey', 'gingerbread', 'candy', 'cake'].includes(theme);
  if (isSnowyFence) {
    const lanternGlassMat = new THREE.MeshStandardMaterial({
      color: '#fff4cc',
      emissive: new THREE.Color('#ffaf32'),
      emissiveIntensity: 2.35,
      roughness: 0.16,
      toneMapped: false,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: theme === 'gingerbread' || theme === 'candy' || theme === 'cake' ? '#fff7f0' : '#f2f8ff',
      roughness: 0.78,
      metalness: 0.04,
      envMapIntensity: 1.15,
    });
    const lanternGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.24, 8);
    const lanternCapGeo = new THREE.ConeGeometry(0.155, 0.12, 8);
    const snowCapGeo = new THREE.SphereGeometry(0.19, 10, 8);
    snowCapGeo.scale(1.12, 0.52, 1.12);
    disposables.push(lanternGlassMat, capMat, lanternGeo, lanternCapGeo, snowCapGeo);

    const lanternCount = postPositions.filter((_, i) => i % 2 === 0).length * 2;
    const lanternMeshes = new THREE.InstancedMesh(lanternGeo, lanternGlassMat, lanternCount);
    const lanternCaps = new THREE.InstancedMesh(lanternCapGeo, postMat, lanternCount);
    const snowCaps = new THREE.InstancedMesh(snowCapGeo, capMat, postPositions.length * 2 - lanternCount);

    let lIdx = 0;
    let sIdx = 0;
    for (const side of [-1, 1]) {
      for (let pi = 0; pi < postPositions.length; pi++) {
        const x = postPositions[pi];
        getTrackProfile(theme, x, prof);
        const lat = side * (halfWidth + 0.68);
        const py = prof.y + lat * Math.sin(prof.bank);
        const pz = prof.z + lat * Math.cos(prof.bank);
        _specDummy.rotation.set(0, 0, 0);
        _specDummy.scale.setScalar(1);
        if (pi % 2 === 0) {
          _specDummy.position.set(x, py + 1.18, pz);
          _specDummy.updateMatrix();
          lanternMeshes.setMatrixAt(lIdx, _specDummy.matrix);
          _specDummy.position.set(x, py + 1.35, pz);
          _specDummy.updateMatrix();
          lanternCaps.setMatrixAt(lIdx, _specDummy.matrix);
          lIdx++;
        } else {
          _specDummy.position.set(x, py + 1.09, pz);
          _specDummy.updateMatrix();
          snowCaps.setMatrixAt(sIdx, _specDummy.matrix);
          sIdx++;
        }
      }
    }
    lanternMeshes.computeBoundingSphere();
    lanternCaps.computeBoundingSphere();
    snowCaps.computeBoundingSphere();
    parent.add(lanternMeshes, lanternCaps, snowCaps);
  }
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
  if (theme === 'nutcracker') return;
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  if (theme === 'penguin' || theme === 'polarbear' || theme === 'reindeer') {
    // Opaque crystalline blue glacier walls: sharper carved facets AND faster on mobile GPUs than clearcoat/transparent
    const iceMat = new THREE.MeshStandardMaterial({
      color: theme === 'reindeer' ? '#98dcf8' : '#72cef5',
      emissive: new THREE.Color(isNight ? '#0e3c68' : '#1b5a8a'),
      emissiveIntensity: isNight ? 0.34 : 0.16,
      roughness: 0.36,
      metalness: 0.08,
      flatShading: true,
      envMapIntensity: 1.25,
    });
    const frostMat = new THREE.MeshStandardMaterial({
      color: '#f2f9ff',
      roughness: 0.86,
      metalness: 0.0,
      flatShading: true,
      envMapIntensity: 1.0,
    });
    const wallCount = resolvedTier === 'performance' ? 24 : 38;
    const iceGeo = createFacetedIcebergGeo(3.6, 10.5);
    const iceWalls = new THREE.InstancedMesh(iceGeo, iceMat, wallCount);
    const capGeo = getSculptedBoulderGeo(1);
    const iceCaps = new THREE.InstancedMesh(capGeo, frostMat, wallCount);
    disposables.push(iceMat, frostMat, iceGeo);

    for (let i = 0; i < wallCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -14 + (i / wallCount) * (TRACK_LENGTH + 38) + (rng(i * 4.7) - 0.5) * 4;
      getTrackProfile(theme, x, prof);
      // Keep the near-side starting-grid camera sightline clear across desktop and portrait mobile
      const nearStartClear = side > 0 && x > -12 && x < 24;
      const lat = side * (halfWidth + (nearStartClear ? 11.8 : 6.4) + rng(i * 7.1) * 5.2);
      const hScale = (nearStartClear ? 0.34 : 0.68) + rng(i * 5.3) * (nearStartClear ? 0.25 : 0.85);
      const wScale = 0.85 + rng(i * 9.7) * 0.65;
      _specDummy.position.set(x, prof.y + hScale * 2.1 - 1.2, prof.z + lat);
      _specDummy.rotation.set((rng(i * 2.3) - 0.5) * 0.18, rng(i * 3.9) * Math.PI * 2, side * (0.08 + rng(i * 1.7) * 0.14));
      _specDummy.scale.set(wScale, hScale, wScale * 0.92);
      _specDummy.updateMatrix();
      iceWalls.setMatrixAt(i, _specDummy.matrix);

      // Anchor snowdrift firmly at the iceberg base so no slab floats above the tapered peak
      _specDummy.position.set(x, prof.y + 0.12, prof.z + lat);
      _specDummy.rotation.set(0, rng(i * 6.3) * Math.PI * 2, 0);
      _specDummy.scale.set(wScale * 2.1, 0.72, wScale * 1.9);
      _specDummy.updateMatrix();
      iceCaps.setMatrixAt(i, _specDummy.matrix);
    }
    iceWalls.computeBoundingSphere();
    iceCaps.computeBoundingSphere();
    parent.add(iceWalls, iceCaps);
  } else if (theme === 'donkey') {
    // Stratified sunlit red-rock canyon cliffs with real sandstone texture, normal relief & flat-topped stepped ridges
    const rockTex = createDesertSandstoneTexture(maxAnisotropy);
    const rockNorm = createSandstoneNormalTexture(maxAnisotropy);
    const rockMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      normalMap: rockNorm,
      normalScale: new THREE.Vector2(1.4, 1.4),
      roughness: 0.95,
      metalness: 0.0,
      flatShading: true,
      envMapIntensity: 0.9,
    });
    const rockDarkMat = new THREE.MeshStandardMaterial({
      map: rockTex,
      normalMap: rockNorm,
      normalScale: new THREE.Vector2(1.5, 1.5),
      color: '#d4a68c',
      roughness: 0.96,
      metalness: 0.0,
      envMapIntensity: 0.85,
    });
    // Sculpted flat-topped stratified butte geometry instead of smooth dodecahedron eggs
    const cliffGeo = new THREE.CylinderGeometry(2.4, 4.1, 7.6, 12, 4, false);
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
    const cliffCount = resolvedTier === 'performance' ? 22 : 34;
    const cliffs = new THREE.InstancedMesh(cliffGeo, rockMat, cliffCount);
    disposables.push(rockTex, rockMat, rockDarkMat, cliffGeo);

    for (let i = 0; i < cliffCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -18 + (i / cliffCount) * (TRACK_LENGTH + 48);
      getTrackProfile(theme, x, prof);
      // Keep the near-side starting-grid camera corridor completely clear so racers 8-12 shine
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

    // Dramatic red-rock natural arch framing mid-course sunset view
    const archProf = getTrackProfile(theme, TRACK_LENGTH * 0.52);
    const archGeo = new THREE.TorusGeometry(halfWidth + 6.4, 2.25, 14, 30, Math.PI);
    disposables.push(archGeo);
    const archMesh = new THREE.Mesh(archGeo, rockDarkMat);
    archMesh.position.set(TRACK_LENGTH * 0.52, archProf.y - 0.5, archProf.z);
    archMesh.rotation.y = Math.PI / 2 + archProf.yaw;
    archMesh.scale.set(1.0, 0.82, 1.35);
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    parent.add(archMesh);
  } else if (theme === 'gingerbread' || theme === 'candy' || theme === 'cake') {
    // Glossy sugar-lacquered gumdrop banks with powdered-sugar crystal bases flanking the bakery track
    const gumColors = ['#ff365c', '#22d97b', '#ffd026', '#ff7b24', '#9e54ff'];
    const gumGeo = new THREE.SphereGeometry(0.68, 16, 12);
    gumGeo.scale(1.0, 1.25, 1.0);
    const icingMat = new THREE.MeshPhysicalMaterial({ color: '#fff9f2', roughness: 0.32, clearcoat: 0.65, clearcoatRoughness: 0.2, envMapIntensity: 1.2 });
    const frostGeo = new THREE.TorusGeometry(0.56, 0.14, 8, 14);
    frostGeo.rotateX(Math.PI / 2);
    disposables.push(gumGeo, icingMat, frostGeo);

    const perColor = resolvedTier === 'performance' ? 4 : 7;
    gumColors.forEach((hex, ci) => {
      const mat = new THREE.MeshPhysicalMaterial({
        color: hex,
        emissive: new THREE.Color(hex),
        emissiveIntensity: 0.12,
        roughness: 0.14,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        iridescence: 0.18,
        iridescenceIOR: 1.38,
        envMapIntensity: 1.45,
      });
      disposables.push(mat);
      const im = new THREE.InstancedMesh(gumGeo, mat, perColor);
      const ring = new THREE.InstancedMesh(frostGeo, icingMat, perColor);
      for (let i = 0; i < perColor; i++) {
        const idx = ci * perColor + i;
        const side = idx % 2 === 0 ? -1 : 1;
        const x = -8 + (idx / (perColor * gumColors.length)) * (TRACK_LENGTH + 20);
        getTrackProfile(theme, x, prof);
        const nearStartClear = side > 0 && x > -8 && x < 24;
        const lat = side * (halfWidth + (nearStartClear ? 5.6 : 2.6) + rng(idx * 3.7) * 2.4);
        const sc = 0.68 + rng(idx * 5.9) * 0.65;
        _specDummy.position.set(x, prof.y + 0.5 * sc, prof.z + lat);
        _specDummy.rotation.set(0, 0, 0);
        _specDummy.scale.setScalar(sc);
        _specDummy.updateMatrix();
        im.setMatrixAt(i, _specDummy.matrix);
        _specDummy.position.y = prof.y + 0.08 * sc;
        _specDummy.updateMatrix();
        ring.setMatrixAt(i, _specDummy.matrix);
      }
      im.computeBoundingSphere();
      ring.computeBoundingSphere();
      parent.add(im, ring);
    });
  }
}

function addFestoonStringLights(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  if (theme === 'duck' || theme === 'donkey' || theme === 'unicorn' || theme === 'penguin' || theme === 'polarbear') return;

  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  if (theme === 'car') {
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

/** Storybook alpine chalet cottage with curved bellcast shingle roof, dormer window, shutters, flower/snow boxes, chimney pot, arched door & wreath */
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
  snowy = true
): void {
  const cottage = new THREE.Group();
  cottage.position.set(x, y, z);
  cottage.rotation.y = rotY;
  cottage.scale.setScalar(scale);

  const shingleTex = createShingleRoofTexture(roofHex, snowy, 4);
  const beamWoodTex = createWeatheredWoodTexture(4);
  const beamWoodNorm = createWoodNormalTexture(4);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.86, metalness: 0.0 });
  const roofMat = new THREE.MeshStandardMaterial({ map: shingleTex, roughness: 0.76, metalness: 0.0 });
  const beamMat = new THREE.MeshStandardMaterial({ map: beamWoodTex, normalMap: beamWoodNorm, normalScale: new THREE.Vector2(0.85, 0.85), color: '#8a6242', roughness: 0.88, metalness: 0.0 });
  const shutterMat = new THREE.MeshStandardMaterial({ color: snowy ? '#1f5e3e' : '#2e597a', roughness: 0.68, metalness: 0.0 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#78818f', roughness: 0.92, metalness: 0.0 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#8a2228', roughness: 0.44, metalness: 0.02 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c65a', roughness: 0.2, metalness: 0.88 });
  const wreathMat = new THREE.MeshStandardMaterial({ color: '#1b6e3c', roughness: 0.64, metalness: 0.02 });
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

  // Arched recessed storybook doorway with brass knob, holiday wreath & curved awning hood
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

  const wreathGeo = new THREE.TorusGeometry(0.28, 0.085, 10, 18);
  const wreath = new THREE.Mesh(wreathGeo, wreathMat);
  wreath.position.set(0, 1.88, 2.51);

  const bowGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const bow = new THREE.Mesh(bowGeo, doorMat);
  bow.position.set(0, 2.14, 2.58);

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
  const cottageSnowSet = snowy ? createSnowSparkleTextures(4) : null;
  const sillSnowMat = new THREE.MeshStandardMaterial({
    color: snowy ? '#f2f7fd' : '#5e4028',
    roughness: snowy ? 0.92 : 0.85,
    normalMap: cottageSnowSet?.normalMap ?? null,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: cottageSnowSet?.roughnessMap ?? null,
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
    const sill = new THREE.Mesh(sillGeo, sillSnowMat);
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
    const ssill = new THREE.Mesh(sillGeo, sillSnowMat);
    ssill.rotation.y = Math.PI / 2;
    ssill.position.set(sx * (width * 0.5 + 0.08), wy - 0.62, 0);
    cottage.add(swf, swp, ssill);
  }

  disposables.push(
    shingleTex, wallMat, roofMat, beamMat, shutterMat, stoneMat, doorMat, goldMat, wreathMat, clayMat,
    winGlowMat, winPaneGeo, winFrameGeo, shutterGeo, sillGeo, mullionVGeo, mullionHGeo, sillSnowMat,
    plinthGeo, bodyGeo, gableGeo, ridgeBeam.geometry, postGeo, chim.geometry, chimCap.geometry, potGeo,
    doorGeo, doorFrameGeo, knob.geometry, wreathGeo, bowGeo, stepGeo,
    dormerBody.geometry, dormerRoofGeo, dormerWin.geometry, dormerRing.geometry, lanternGlow.geometry
  );
  cottage.add(plinth, body, roof, ridgeBeam, chim, chimCap, pot, doorFrame, door, knob, wreath, bow, step);

  if (snowy) {
    const eaveSnowMat = new THREE.MeshStandardMaterial({
      color: '#f4f9ff',
      roughness: 0.92,
      normalMap: cottageSnowSet?.normalMap ?? null,
      normalScale: new THREE.Vector2(0.8, 0.8),
      roughnessMap: cottageSnowSet?.roughnessMap ?? null,
      envMapIntensity: 1.05,
    });
    const eaveGeo = new THREE.CylinderGeometry(0.28, 0.34, width + 1.15, 16);
    eaveGeo.rotateZ(Math.PI / 2);
    const ridgeSnowGeo = new THREE.CylinderGeometry(0.24, 0.28, width + 1.1, 14);
    ridgeSnowGeo.rotateZ(Math.PI / 2);
    disposables.push(eaveSnowMat, eaveGeo, ridgeSnowGeo);
    for (const s of [-1, 1]) {
      const eave = new THREE.Mesh(eaveGeo, eaveSnowMat);
      eave.position.set(0, 0.48 + height - 0.08, s * 2.98);
      cottage.add(eave);
    }
    const ridgeSnow = new THREE.Mesh(ridgeSnowGeo, eaveSnowMat);
    ridgeSnow.position.set(0, 0.48 + height + roofPeak - 0.02, 0);
    cottage.add(ridgeSnow);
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

/** 4 distinct animated sculpted gingerbread bakery & fairytale tower styles with piped icing domes & curved arches */
function addGingerbreadBuilding(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  scale: number,
  variant: number,
  wallTex: THREE.CanvasTexture,
  stripeTex: THREE.CanvasTexture,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const house = new THREE.Group();
  house.position.set(x, y, z);
  house.rotation.y = rotY;
  house.scale.setScalar(scale);

  const roofColors = ['#6e3418', '#b82436', '#1f7a4c', '#5b3822'];
  const roofTex = createShingleRoofTexture(roofColors[variant % roofColors.length], true, 4);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.68 });
  const icingMat = new THREE.MeshPhysicalMaterial({ color: '#fff9f2', roughness: 0.24, clearcoat: 0.7 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fff2c4',
    emissive: new THREE.Color('#ffaa38'),
    emissiveIntensity: 1.4,
  });
  const candyMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.24 });
  disposables.push(roofTex, wallMat, roofMat, icingMat, glowMat, candyMat);

  if (variant % 4 === 0) {
    const base = new THREE.Mesh(makeRoundedBoxGeo(5.6, 3.8, 4.8, 0.18, 4), wallMat);
    base.position.y = 1.9;
    base.castShadow = true;
    const skirt = new THREE.Mesh(makeRoundedBoxGeo(6.15, 0.36, 5.35, 0.16, 4), icingMat);
    skirt.position.y = 0.18;

    // Curved fairytale storybook roof with piped icing scallops along eaves
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-3.1, -0.05);
    gableShape.quadraticCurveTo(-1.95, 0.85, -0.8, 1.85);
    gableShape.quadraticCurveTo(0, 2.65, 0, 2.68);
    gableShape.quadraticCurveTo(0.8, 1.85, 1.95, 0.85);
    gableShape.quadraticCurveTo(2.6, 0.25, 3.1, -0.05);
    gableShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 6.3, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 3 });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-3.15, 3.76, 0);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = true;

    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.65, 16), icingMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 6.45, 0);
    // Piped icing swag scallops across the front gable
    const gumColors = ['#e63946', '#2ec4b6', '#ffd166', '#ff6b9d'];
    const gumGeo = new THREE.SphereGeometry(0.22, 12, 10);
    disposables.push(gumGeo);
    for (let i = -3; i <= 3; i++) {
      const gm = new THREE.MeshStandardMaterial({ color: gumColors[Math.abs(i) % gumColors.length], roughness: 0.18 });
      disposables.push(gm);
      const gum = new THREE.Mesh(gumGeo, gm);
      gum.position.set(i * 0.82, 3.85, 2.62);
      house.add(gum);
    }
    const chimney = new THREE.Mesh(makeRoundedBoxGeo(0.96, 2.2, 0.96, 0.12, 3), roofMat);
    chimney.position.set(1.7, 5.45, -0.9);
    const chCap = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.16, 10, 20), icingMat);
    chCap.rotation.x = Math.PI / 2;
    chCap.position.set(1.7, 6.56, -0.9);
    disposables.push(base.geometry, skirt.geometry, roofGeo, ridge.geometry, chimney.geometry, chCap.geometry);
    house.add(base, skirt, roof, ridge, chimney, chCap);
    addChimneySmoke(house, 1.7, 6.95, -0.9, disposables, anim);
  } else if (variant % 4 === 1) {
    // Sculpted onion-dome fairytale cupcake tower (zero raw cylinder/cone stack!)
    const bodyPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(3.05, 0),
      new THREE.Vector2(2.8, 1.1),
      new THREE.Vector2(2.45, 2.6),
      new THREE.Vector2(2.58, 3.4),
      new THREE.Vector2(2.1, 3.7),
      new THREE.Vector2(2.05, 5.8),
      new THREE.Vector2(2.25, 6.3),
    ];
    const lowerGeo = new THREE.LatheGeometry(bodyPts, 28);
    const lower = new THREE.Mesh(lowerGeo, wallMat);
    lower.castShadow = true;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(2.52, 0.24, 12, 28), icingMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 3.55;
    const domePts = [
      new THREE.Vector2(2.75, 0),
      new THREE.Vector2(2.92, 0.55),
      new THREE.Vector2(2.25, 1.55),
      new THREE.Vector2(1.15, 2.55),
      new THREE.Vector2(0.32, 3.5),
      new THREE.Vector2(0, 4.15),
    ];
    const spireGeo = new THREE.LatheGeometry(domePts, 28);
    const spire = new THREE.Mesh(spireGeo, roofMat);
    spire.position.y = 6.2;
    spire.castShadow = true;
    const gumMat = new THREE.MeshStandardMaterial({ color: '#e03545', roughness: 0.16, metalness: 0.1 });
    const gum = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), gumMat);
    gum.position.y = 10.45;
    disposables.push(lowerGeo, trim.geometry, spireGeo, gum.geometry, gumMat);
    house.add(lower, trim, spire, gum);
  } else if (variant % 4 === 2) {
    // Tapered curved gingerbread windmill tower
    const millPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(2.9, 0),
      new THREE.Vector2(2.48, 2.2),
      new THREE.Vector2(2.15, 4.8),
      new THREE.Vector2(2.28, 5.45),
    ];
    const towerGeo = new THREE.LatheGeometry(millPts, 28);
    const tower = new THREE.Mesh(towerGeo, wallMat);
    tower.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.42, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), icingMat);
    dome.position.y = 5.35;
    const rotor = new THREE.Group();
    rotor.position.set(2.38, 4.2, 0);
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), candyMat);
    rotor.add(hub);
    const bladeGeo = makeRoundedBoxGeo(0.18, 3.65, 0.88, 0.12, 3);
    disposables.push(towerGeo, dome.geometry, hub.geometry, bladeGeo);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(bladeGeo, candyMat);
      blade.rotation.x = (i * Math.PI) / 2;
      rotor.add(blade);
    }
    anim.spinners.push({ obj: rotor, axis: 'x', speed: 1.05 });
    house.add(tower, dome, rotor);
  } else {
    // Sculpted scalloped candy gazebo with curving sugar-cane colonnade
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.25, 0.56, 28), icingMat);
    floor.position.y = 0.28;
    const colGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.7, 14);
    disposables.push(floor.geometry, colGeo);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(colGeo, candyMat);
      col.position.set(Math.cos(ang) * 2.28, 2.05, Math.sin(ang) * 2.28);
      house.add(col);
    }
    const cupolaPts = [
      new THREE.Vector2(3.38, 0),
      new THREE.Vector2(3.15, 0.55),
      new THREE.Vector2(2.15, 1.45),
      new THREE.Vector2(0.95, 2.25),
      new THREE.Vector2(0, 2.85),
    ];
    const domeGeo = new THREE.LatheGeometry(cupolaPts, 28);
    const dome = new THREE.Mesh(domeGeo, roofMat);
    dome.position.y = 3.8;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 14), glowMat);
    orb.position.y = 2.6;
    anim.bobbers.push({ obj: orb, baseY: 2.6, amp: 0.2, speed: 2.1, phase: x });
    disposables.push(domeGeo, orb.geometry);
    house.add(floor, dome, orb);
  }

  if (variant % 4 !== 3) {
    // Arched biscuit doorway with glowing peppermint window & icing trim
    const doorMat = new THREE.MeshStandardMaterial({ color: '#c42432', roughness: 0.38 });
    const dShape = new THREE.Shape();
    dShape.moveTo(-0.62, 0);
    dShape.lineTo(0.62, 0);
    dShape.lineTo(0.62, 1.38);
    dShape.absarc(0, 1.38, 0.62, 0, Math.PI, false);
    dShape.closePath();
    const doorGeo = new THREE.ExtrudeGeometry(dShape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 3 });
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, 0.04, 2.38);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18), glowMat);
    glass.position.set(0, 1.42, 2.71);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.09, 10, 18), new THREE.MeshStandardMaterial({ color: '#1f7a44', roughness: 0.78 }));
    wreath.position.set(0, 1.42, 2.72);
    disposables.push(doorGeo, doorMat, glass.geometry, wreath.geometry, wreath.material as THREE.Material);
    house.add(door, glass, wreath);
  }

  parent.add(house);
}

function addLanternRow(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  spacing: number,
  glowHex: string,
  postHex: string,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  withWreath = false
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
  const wreathMat = new THREE.MeshStandardMaterial({ color: '#1f7a44', roughness: 0.8 });
  const wreathGeo = new THREE.TorusGeometry(0.28, 0.08, 6, 14);
  disposables.push(postGeo, plinthGeo, collarGeo, postMat, glowGeo, capLathe, glowMat, wreathMat, wreathGeo);
  anim.flickerMats.push({ mat: glowMat, base: 2.0, amp: 0.22, phase: 0.5, speed: 3.1 });

  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  for (let x = 5; x < TRACK_LENGTH; x += spacing) {
    getTrackProfile(theme, x, prof);
    for (const side of [-1, 1]) {
      // Keep the near-side starting-grid camera sightline clear of lamp posts
      if (side > 0 && x < 20) continue;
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
      if (withWreath) {
        const w = new THREE.Mesh(wreathGeo, wreathMat);
        w.position.set(x, y + 2.55, prof.z + side * (halfWidth + 1.15));
        parent.add(w);
      }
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
  if (event.id === 'gingerbread' || event.id === 'candy' || event.id === 'cake') {
    const tex = createStripeTexture('#d12836', '#fff8ef', maxAnisotropy, 1);
    tex.repeat.set(1, 3);
    disposables.push(tex);
    pillarMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.08 });
  } else if (event.id === 'polarbear' || event.id === 'penguin') {
    pillarMat = new THREE.MeshPhysicalMaterial({
      color: '#5be2ff',
      emissive: new THREE.Color('#004f80'),
      emissiveIntensity: 0.3,
      roughness: 0.14,
      metalness: 0.16,
      clearcoat: 1.0,
    });
  } else {
    const pillarColor =
      event.id === 'donkey' ? '#c88d5c'
      : event.id === 'duck' ? '#6d4c33'
      : event.id === 'unicorn' || event.id === 'sleigh' || event.id === 'santa' ? '#f0ca69'
      : event.id === 'car' || event.id === 'train' ? '#242934'
      : '#523426';
    pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: event.id === 'unicorn' || event.id === 'car' || event.id === 'sleigh' ? 0.2 : 0.62,
      metalness: event.id === 'unicorn' || event.id === 'sleigh' || event.id === 'santa' ? 0.88 : event.id === 'car' ? 0.72 : 0.14,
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

function addSpectatorSnowman(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  hatColor: string,
  scarfColor: string,
  disposables: Array<{ dispose: () => void }>,
  baseY = 0
): void {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  g.rotation.y = rotY;
  const snowMat = new THREE.MeshPhysicalMaterial({ color: '#f7fbff', roughness: 0.72, clearcoat: 0.24, clearcoatRoughness: 0.48, envMapIntensity: 1.18 });
  const coalMat = new THREE.MeshPhysicalMaterial({ color: '#141820', roughness: 0.18, clearcoat: 0.88, clearcoatRoughness: 0.08, envMapIntensity: 1.5 });
  const glintMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const mouthInMat = new THREE.MeshStandardMaterial({ color: '#2b1015', roughness: 0.55 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: '#f06282', roughness: 0.38 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.78, envMapIntensity: 1.08 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.46, envMapIntensity: 1.16 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: '#f27018', roughness: 0.42, envMapIntensity: 1.15 });
  const twigMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.9 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: '#f27e90', roughness: 0.65 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 18), snowMat);
  b1.position.y = 0.62;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.49, 22, 18), snowMat);
  b2.position.y = 1.48;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 18), snowMat);
  b3.position.y = 2.15;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.095, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.85;
  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.36, 6, 10), scarfMat);
  scarfTail.position.set(0.28, 1.62, 0.24);
  scarfTail.rotation.set(0.28, 0, -0.25);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.064, 0.38, 12), carrotMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.42, 2.14, 0);

  // Expressive glossy corneal eyes with crisp white catchlights, joyful open smile & rosy cheeks
  const eyeGeo = new THREE.SphereGeometry(0.052, 12, 10);
  const glintGeo = new THREE.SphereGeometry(0.019, 8, 6);
  const dotGeo = new THREE.SphereGeometry(0.045, 10, 8);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, coalMat);
    eye.position.set(0.305, 2.25, s * 0.125);
    const glint = new THREE.Mesh(glintGeo, glintMat);
    glint.position.set(0.348, 2.272, s * 0.112);
    const cheek = new THREE.Mesh(dotGeo, cheekMat);
    cheek.scale.set(0.55, 0.85, 1.3);
    cheek.position.set(0.315, 2.11, s * 0.205);
    g.add(eye, glint, cheek);
  }
  const smileGeo = new THREE.CircleGeometry(0.11, 16, Math.PI, Math.PI);
  const smile = new THREE.Mesh(smileGeo, mouthInMat);
  smile.rotation.y = Math.PI / 2;
  smile.position.set(0.335, 2.04, 0);
  const tongueGeo = new THREE.SphereGeometry(0.045, 10, 8);
  const tongue = new THREE.Mesh(tongueGeo, tongueMat);
  tongue.scale.set(0.38, 0.65, 1.1);
  tongue.position.set(0.342, 1.985, 0);
  g.add(smile, tongue);

  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(dotGeo, coalMat);
    btn.scale.setScalar(1.15);
    btn.position.set(0.46 - i * 0.02, 1.62 - i * 0.19, 0);
    g.add(btn);
  }

  // Cheerful raised twig arms with mittens
  const armGeo = new THREE.CylinderGeometry(0.028, 0.042, 0.72, 8);
  const mittGeo = new THREE.SphereGeometry(0.09, 12, 10);
  const armL = new THREE.Mesh(armGeo, twigMat);
  armL.position.set(0, 1.66, 0.62);
  armL.rotation.x = 0.85;
  const mittL = new THREE.Mesh(mittGeo, scarfMat);
  mittL.position.set(0, 1.9, 0.89);
  const armR = new THREE.Mesh(armGeo, twigMat);
  armR.position.set(0, 1.66, -0.62);
  armR.rotation.x = -0.85;
  const mittR = new THREE.Mesh(mittGeo, scarfMat);
  mittR.position.set(0, 1.9, -0.89);

  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 18), hatMat);
  hat.position.y = 2.6;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.292, 0.292, 0.09, 18), scarfMat);
  hatBand.position.y = 2.45;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 18), coalMat);
  brim.position.y = 2.39;

  disposables.push(
    snowMat, coalMat, glintMat, mouthInMat, tongueMat, scarfMat, hatMat, carrotMat, twigMat, cheekMat,
    b1.geometry, b2.geometry, b3.geometry, scarf.geometry, scarfTail.geometry,
    nose.geometry, eyeGeo, glintGeo, dotGeo, smileGeo, tongueGeo, armGeo, mittGeo, hat.geometry, hatBand.geometry, brim.geometry
  );
  g.add(b1, b2, b3, scarf, scarfTail, nose, armL, mittL, armR, mittR, hat, hatBand, brim);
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

/**
 * 20 completely distinct, richly crafted 3D worlds with curved & undulating courses,
 * sculpted organic geometry, and zero cross-world theme contamination.
 */

function addWorldScenery(
  parent: THREE.Group,
  halfWidth: number,
  event: RaceEventDef,
  isNight: boolean,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const theme = event.id;
  const tp: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  // Skip legacy flat-box addArtworkBackdrop: real sculpted cottages, alpha-cutout trees & 360° mountain ranges already frame every world cleanly.

  // Event-specific scenic dressing: a distinct focal landmark and foreground
  // signature for each race world. Keep the reusable geometry/material set small
  // so the richer silhouettes remain practical on entry-level Android hardware.
  const scenicMat = new THREE.MeshStandardMaterial({
    color: event.accentHex,
    roughness: 0.42,
    metalness: ['nutcracker', 'car', 'train', 'market'].includes(theme) ? 0.22 : 0.04,
    emissive: isNight ? event.accentHex : '#000000',
    emissiveIntensity: isNight ? 0.12 : 0,
  });
  const scenicTrim = new THREE.MeshStandardMaterial({ color: event.secondaryHex, roughness: 0.34, metalness: 0.18 });
  const scenicLight = new THREE.MeshStandardMaterial({
    color: '#fff0b8', emissive: '#ffb34d',
    emissiveIntensity: isNight ? 1.45 : 0.32, toneMapped: false,
  });
  const scenicStone = new THREE.MeshStandardMaterial({ color: '#d5e0eb', roughness: 0.76 });
  const scenicWhite = new THREE.MeshStandardMaterial({ color: '#fff6e7', roughness: 0.34, metalness: 0.08 });
  const scenicDark = new THREE.MeshStandardMaterial({ color: '#263143', roughness: 0.52, metalness: 0.24 });
  const scenicWater = new THREE.MeshStandardMaterial({ color: '#27b8d8', roughness: 0.22, metalness: 0.28, transparent: true, opacity: 0.78 });
  const scenicCandy = new THREE.MeshStandardMaterial({ color: '#ffb3cb', roughness: 0.28, metalness: 0.06 });
  const scenicGeo: THREE.BufferGeometry[] = [
    new THREE.CylinderGeometry(0.7, 1.05, 7.4, 12),
    new THREE.ConeGeometry(1.55, 2.8, 8),
    new THREE.TorusGeometry(2.1, 0.26, 10, 32),
    new THREE.BoxGeometry(3.2, 0.28, 0.32),
    new THREE.SphereGeometry(0.34, 12, 8),
    new THREE.CylinderGeometry(0.12, 0.2, 2.4, 8),
    new THREE.BoxGeometry(1.2, 0.16, 0.22),
  ];
  disposables.push(scenicMat, scenicTrim, scenicLight, scenicStone, scenicWhite, scenicDark, scenicWater, scenicCandy, ...scenicGeo);
  const addScenicMesh = (
    geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number,
    sx = 1, sy = 1, sz = 1, rotY = 0
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.rotation.y = rotY;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const focalX = TRACK_LENGTH * 0.32;
  const farZ = halfWidth + 24;
  switch (theme) {
    case 'penguin':
    case 'polarbear':
      // Sculpted ice spires and luminous glacier hoops frame the arctic worlds.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicStone, focalX, 3.5, side * farZ, 1.8, 1, 1.25);
        addScenicMesh(scenicGeo[1], scenicMat, focalX - 4.2, 8.4, side * (farZ + 2), 2.4, 1.9, 2.2);
        const hoop = addScenicMesh(scenicGeo[2], scenicTrim, focalX + 2.5, 7.2, side * (farZ + 1), 1.35, 1.5, 1);
        hoop.rotation.x = Math.PI / 2;
      }
      break;
    case 'duck':
      // Bright botanical riverbank: tall cattails, layered lily pads and arcing reeds.
      for (let side of [-1, 1]) {
        for (let i = 0; i < 8; i++) {
          const x = -12 + i * 14;
          const bankZ = side * (halfWidth + 3.8 + (i % 3) * 0.65);
          addScenicMesh(scenicGeo[5], scenicTrim, x, 1.35, bankZ, 0.7, 1.15 + (i % 3) * 0.4, 0.7, i * 0.32);
          addScenicMesh(scenicGeo[4], scenicMat, x + 1.4, 0.18, bankZ + side * 1.2, 1.8, 0.16, 1.25);
          addScenicMesh(scenicGeo[4], scenicWater, x - 2.0, 0.1, bankZ - side * 1.3, 2.2, 0.12, 1.5);
        }
      }
      break;
    case 'nutcracker':
      // Royal toy palace: fluted gold towers, crown rings, red/blue finials.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicMat, focalX, 4.1, side * farZ, 1.2, 1.2, 1.2);
        addScenicMesh(scenicGeo[1], scenicTrim, focalX, 9.1, side * farZ, 2.2, 1.65, 2.1);
        addScenicMesh(scenicGeo[2], scenicTrim, focalX + 1.4, 7.1, side * (farZ + 1), 1.2, 1.25, 1);
        addScenicMesh(scenicGeo[4], scenicLight, focalX, 11.3, side * farZ, 1.3, 1.5, 1.3);
      }
      break;
    case 'santa':
    case 'market':
    case 'gifts':
      // Cozy North Pole village: warm window-lit cottage silhouettes and lanterns.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicMat, focalX, 3.6, side * farZ, 1.1, 1.0, 1.1);
        addScenicMesh(scenicGeo[1], scenicTrim, focalX - 3.2, 8.1, side * farZ, 2.1, 1.5, 2.1);
        addScenicMesh(scenicGeo[4], scenicLight, focalX + 2.6, 6.4, side * (farZ + 1), 1.4, 1.4, 1.4);
      }
      break;
    case 'car':
    case 'train':
      // Night speed worlds: tall stadium floodlight masts and luminous gantry bars.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[5], scenicMat, focalX, 6.4, side * (halfWidth + 12), 1.1, 3.2, 1.1);
        addScenicMesh(scenicGeo[4], scenicLight, focalX, 10.1, side * (halfWidth + 12), 3.3, 1.2, 2.4);
        addScenicMesh(scenicGeo[3], scenicTrim, focalX + 5.5, 8.2, side * (halfWidth + 10), 1.7, 1.1, 1);
      }
      break;
    case 'gingerbread':
      // Gingerbread lane: iced roofline, candy-cane-like towers and sugar lanterns.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicMat, focalX, 4.2, side * farZ, 1.25, 1.2, 1.2);
        addScenicMesh(scenicGeo[1], scenicWhite, focalX - 3.1, 8.3, side * farZ, 2.0, 1.45, 2.0);
        addScenicMesh(scenicGeo[4], scenicCandy, focalX + 2.8, 7.4, side * (farZ + 1), 1.8, 1.4, 1.8);
      }
      break;
    case 'candy':
      // Candyland: pink confectionery columns, striped candy loops and bright sweets.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicCandy, focalX, 4.2, side * farZ, 1.25, 1.2, 1.2);
        addScenicMesh(scenicGeo[2], scenicWhite, focalX - 3.1, 8.3, side * farZ, 2.0, 1.45, 2.0);
        addScenicMesh(scenicGeo[4], scenicLight, focalX + 2.8, 7.4, side * (farZ + 1), 1.8, 1.4, 1.8);
      }
      break;
    case 'cake':
      // Celebration cake course: tiered silhouettes, icing bands and glowing candles.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicCandy, focalX, 4.2, side * farZ, 1.55, 1.15, 1.55);
        addScenicMesh(scenicGeo[1], scenicWhite, focalX - 3.1, 8.3, side * farZ, 2.0, 1.45, 2.0);
        for (let candle = -1; candle <= 1; candle++) {
          addScenicMesh(scenicGeo[5], scenicTrim, focalX + candle * 1.3, 10.4, side * farZ, 0.4, 1.5, 0.4);
          addScenicMesh(scenicGeo[4], scenicLight, focalX + candle * 1.3, 12.0, side * farZ, 0.75, 0.8, 0.75);
        }
      }
      break;
    case 'unicorn':
      // Fantasy meadow: pearlescent towers, jeweled loops and bright accents.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicWhite, focalX, 3.6, side * farZ, 1.3, 1.2, 1.2);
        addScenicMesh(scenicGeo[1], scenicTrim, focalX - 3.2, 8.2, side * farZ, 2.1, 1.5, 2.1);
        addScenicMesh(scenicGeo[2], scenicMat, focalX + 2.4, 6.8, side * (farZ + 1), 1.15, 1.2, 1);
        addScenicMesh(scenicGeo[4], scenicCandy, focalX + 5.0, 7.5, side * (farZ + 2), 1.6, 1.4, 1.6);
      }
      break;
    case 'donkey':
      // Canyon ranch: sandstone buttes, rustic signs and warm lanterns.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicMat, focalX, 3.6, side * farZ, 1.8, 1.3, 1.7);
        addScenicMesh(scenicGeo[1], scenicTrim, focalX - 3.2, 8.2, side * farZ, 2.1, 1.5, 2.1);
        addScenicMesh(scenicGeo[3], scenicDark, focalX + 2.4, 6.8, side * (farZ + 1), 1.15, 1.2, 1);
        addScenicMesh(scenicGeo[4], scenicLight, focalX + 5.0, 5.8, side * (farZ + 2), 1.5, 1.4, 1.5);
      }
      break;
    default:
      // Palette-specific sculptural skyline for remaining event themes.
      for (let side of [-1, 1]) {
        addScenicMesh(scenicGeo[0], scenicMat, focalX, 3.6, side * farZ, 1.3, 1.2, 1.2);
        addScenicMesh(scenicGeo[1], scenicTrim, focalX - 3.2, 8.2, side * farZ, 2.1, 1.5, 2.1);
        addScenicMesh(scenicGeo[2], scenicMat, focalX + 2.4, 6.8, side * (farZ + 1), 1.15, 1.2, 1);
      }
      break;
  }
  // Event-specific landmark silhouettes give each race a recognizable focal set piece.
  const landmarkMat = new THREE.MeshStandardMaterial({
    color: event.id === 'penguin' || event.id === 'polarbear' ? '#8ed9f2'
      : event.id === 'gingerbread' || event.id === 'candy' || event.id === 'cake' ? '#f18aaf'
      : event.id === 'nutcracker' || event.id === 'santa' ? '#d9ad58'
      : event.id === 'car' || event.id === 'train' ? '#d94b38' : '#7bc6a0',
    roughness: 0.38, metalness: 0.12, emissive: isNight ? '#35202a' : '#000000', emissiveIntensity: isNight ? 0.18 : 0
  });
  const landmarkTrim = new THREE.MeshStandardMaterial({ color: '#fff0c7', roughness: 0.3, metalness: 0.18 });
  const archGeo = new THREE.TorusGeometry(3.4, 0.42, 12, 40, Math.PI);
  const pillarGeo = new THREE.CylinderGeometry(0.48, 0.68, 5.2, 12);
  const signGeo = new THREE.BoxGeometry(5.8, 1.25, 0.24);
  const capGeo = new THREE.SphereGeometry(0.62, 12, 8);
  disposables.push(landmarkMat, landmarkTrim, archGeo, pillarGeo, signGeo, capGeo);
  for (const side of [-1, 1]) {
    const arch = new THREE.Group();
    const top = new THREE.Mesh(archGeo, landmarkMat);
    top.rotation.z = Math.PI;
    top.position.y = 5.2;
    top.castShadow = true;
    arch.add(top);
    for (const x of [-3.15, 3.15]) {
      const pillar = new THREE.Mesh(pillarGeo, landmarkMat);
      pillar.position.set(x, 2.5, 0);
      pillar.castShadow = true;
      arch.add(pillar);
      const cap = new THREE.Mesh(capGeo, landmarkTrim);
      cap.position.set(x, 5.25, 0);
      arch.add(cap);
    }
    const plaque = new THREE.Mesh(signGeo, landmarkTrim);
    plaque.position.set(0, 6.15, 0);
    arch.add(plaque);
    arch.position.set(TRACK_LENGTH * 0.5 - 12, 0, side * (halfWidth + 18));
    arch.scale.setScalar(event.id === 'car' ? 1.12 : 0.9);
    parent.add(arch);
  }

  const sampleAt = (x: number): TrackSample => getTrackProfile(theme, x, tp);

  // Holiday/sweet garland bulbs along curved fences for festive worlds
  const isFestive = [
    'snowman', 'santa', 'sleigh', 'caroler', 'market', 'elf',
    'gifts', 'tree', 'train', 'gingerbread', 'candy', 'reindeer', 'turkey', 'nutcracker',
  ].includes(theme);

  if (isFestive) {
    for (const side of [-1, 1]) {
      for (let x = -4; x <= TRACK_LENGTH + 10; x += 2.6) {
        sampleAt(x);
        const lat = side * (halfWidth + 0.68);
        const sag = Math.abs(Math.sin((x + 4) * 0.52)) * 0.16;
        pushBlinkBulb(
          anim,
          x,
          tp.y + lat * Math.sin(tp.bank) + 0.94 - sag,
          tp.z + lat * Math.cos(tp.bank),
          Math.round(x * 0.5) + (side > 0 ? 2 : 0)
        );
      }
    }
  }

  switch (theme) {
    case 'polarbear': {
      // Polar Bear Arctic Glacier Fjord: crisp faceted sea-ice, carved natural ice arches over track, aurora curtains, floating icebergs & arctic outpost beacons
      const glacierMat = new THREE.MeshStandardMaterial({
        color: '#5ccff0',
        emissive: new THREE.Color('#0c4870'),
        emissiveIntensity: 0.22,
        roughness: 0.34,
        metalness: 0.08,
        flatShading: true,
      });
      const snowCapMat = new THREE.MeshStandardMaterial({ color: '#effaff', roughness: 0.86, flatShading: true });
      const fjordWaterMat = new THREE.MeshStandardMaterial({
        color: '#084166',
        roughness: 0.16,
        metalness: 0.34,
        envMapIntensity: 1.5,
      });
      const beaconPostMat = new THREE.MeshStandardMaterial({ color: '#243447', roughness: 0.35, metalness: 0.65 });
      const beaconGlowMat = new THREE.MeshStandardMaterial({
        color: '#72f6ff',
        emissive: new THREE.Color('#00d4ff'),
        emissiveIntensity: 1.85,
        toneMapped: false,
      });
      disposables.push(glacierMat, snowCapMat, fjordWaterMat, beaconPostMat, beaconGlowMat);
      anim.flickerMats.push({ mat: beaconGlowMat, base: 1.85, amp: 0.28, phase: 0.4, speed: 3.4 });

      // Shimmering polar aurora ribbons arched across the fjord horizon
      const auroraCols = ['#00ffa6', '#2ad8ff', '#9c6bff'];
      for (let a = 0; a < 3; a++) {
        const aGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 95, 26, 40, 8);
        const pos = aGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          pos.setZ(i, Math.sin(px * 0.055 + a * 1.6) * 9.5 + Math.cos(px * 0.11 - a) * 2.5);
        }
        aGeo.computeVertexNormals();
        const aMat = createAuroraMaterial(auroraCols[a], 0.46);
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        const baseZ = -halfWidth - 36 - a * 7;
        ribbon.position.set(TRACK_LENGTH * 0.5, 29 + a * 5, baseZ);
        ribbon.rotation.x = 0.2;
        anim.auroraCurtains.push({ mesh: ribbon, baseOpacity: 0.46, phase: a * 1.4, baseZ });
        parent.add(ribbon);
      }

      // Fjord icy bay water flanking both sides of the curved glacial causeway
      const waterGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 90, 22);
      waterGeo.rotateX(-Math.PI / 2);
      disposables.push(waterGeo);
      for (const side of [-1, 1]) {
        const water = new THREE.Mesh(waterGeo, fjordWaterMat);
        water.position.set(TRACK_LENGTH * 0.5, -0.38, side * (halfWidth + 16));
        parent.add(water);
      }

      // Natural sculpted glacial ice arches spanning high above the track
      for (const ax of [24, 52, 78]) {
        sampleAt(ax);
        const archGrp = new THREE.Group();
        archGrp.position.set(ax, tp.y, tp.z);
        archGrp.rotation.y = tp.yaw;
        const pts: THREE.Vector3[] = [];
        const spanZ = halfWidth + 4.2;
        for (let i = 0; i <= 16; i++) {
          const t = i / 16;
          const pz = -spanZ + t * spanZ * 2;
          const py = Math.sin(t * Math.PI) * 9.8 + Math.sin(t * Math.PI * 3) * 0.35;
          pts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2) * 0.45, py, pz));
        }
        const archGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, 1.05, 9, false);
        disposables.push(archGeo);
        const iceArch = new THREE.Mesh(archGeo, glacierMat);
        iceArch.castShadow = true;
        archGrp.add(iceArch);
        parent.add(archGrp);
      }

      // Towering sculpted fjord icebergs + drifting sea-ice floes
      const bergGeo = createFacetedIcebergGeo(4.8, 14.5);
      const floeGeo = new THREE.CylinderGeometry(2.6, 2.9, 0.48, 9);
      disposables.push(bergGeo, floeGeo);
      for (let x = -12; x <= TRACK_LENGTH + 20; x += 11) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 2.3 + side * 19);
          const sc = 0.72 + seed * 1.18;
          const berg = new THREE.Mesh(bergGeo, glacierMat);
          berg.scale.set(sc * 1.25, sc, sc * 0.9);
          berg.position.set(x, tp.y + 4.6 * sc, tp.z + side * (halfWidth + 13.5 + seed * 12));
          berg.rotation.y = seed * Math.PI * 2;
          parent.add(berg);

          const floe = new THREE.Mesh(floeGeo, snowCapMat);
          floe.scale.set(0.9 + seed * 0.8, 1, 0.85 + seed * 0.6);
          const baseFloeY = -0.18;
          floe.position.set(x + 4.2, baseFloeY, tp.z + side * (halfWidth + 6.8 + seed * 5.2));
          floe.rotation.y = seed * 3;
          anim.bobbers.push({ obj: floe, baseY: baseFloeY, amp: 0.08, speed: 1.6, phase: x + side });
          parent.add(floe);
        }
      }

      // Arctic research beacon posts along curved track shoulders
      const postGeo = new THREE.CylinderGeometry(0.14, 0.2, 3.2, 10);
      const orbGeo = new THREE.OctahedronGeometry(0.32, 1);
      disposables.push(postGeo, orbGeo);
      for (let x = 6; x < TRACK_LENGTH; x += 12) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          // Keep near-side starting camera sightline completely clear of beacon posts
          if (side > 0 && x < 22) continue;
          const z = tp.z + side * (halfWidth + 1.45);
          const post = new THREE.Mesh(postGeo, beaconPostMat);
          post.position.set(x, tp.y + 1.6, z);
          const orb = new THREE.Mesh(orbGeo, beaconGlowMat);
          orb.position.set(x, tp.y + 3.45, z);
          anim.spinners.push({ obj: orb, axis: 'y', speed: 1.1 });
          parent.add(post, orb);
        }
      }

      const s16 = sampleAt(16);
      addSignpost(parent, 16, s16.y, s16.z - halfWidth - 2.8, 0.3 + s16.yaw, 'FJORD RUN', '#004b73', '#f2fdff', '#7af4ff', disposables);
      break;
    }

    case 'duck': {
      const stoneTex = createStoneWallTexture(maxAnisotropy, '#7c7e76');
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });
      const willowLeafMat = new THREE.MeshStandardMaterial({ color: '#4d8c3e', roughness: 0.82 });
      const brightLeafMat = new THREE.MeshStandardMaterial({ color: '#6ba84f', roughness: 0.78 });
      const reedStemMat = new THREE.MeshStandardMaterial({ color: '#3b6e32', roughness: 0.85 });
      const cattailMat = new THREE.MeshStandardMaterial({ color: '#59331d', roughness: 0.92 });
      const boulderMat = new THREE.MeshStandardMaterial({ color: '#7e837c', roughness: 0.76 });
      const dockMat = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.86 });
      const duckHouseRoofMat = new THREE.MeshStandardMaterial({ color: '#c44b32', roughness: 0.72 });
      const duckHouseWallMat = new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.8 });
      const buoyRedMat = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.25 });
      const buoyYellowMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.25 });
      const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.86 });
      const padMat = new THREE.MeshStandardMaterial({ color: '#3b9450', roughness: 0.42, envMapIntensity: 1.1 });
      const lotusMat = new THREE.MeshStandardMaterial({ color: '#ffa3ca', emissive: new THREE.Color('#ff6e9c'), emissiveIntensity: 0.35, roughness: 0.35 });
      const waterEdgeMat = new THREE.MeshStandardMaterial({ color: '#f2fbff', transparent: true, opacity: 0.45, roughness: 0.15 });
      disposables.push(
        stoneTex, barkTex, trunkMat, willowLeafMat, brightLeafMat, reedStemMat, cattailMat,
        boulderMat, dockMat, duckHouseRoofMat, duckHouseWallMat, buoyRedMat, buoyYellowMat,
        wallMat, padMat, lotusMat, waterEdgeMat
      );

      // Curved river foam wakes & floating buoys hugging the meandering river
      const buoyGeo = new THREE.SphereGeometry(0.19, 10, 8);
      disposables.push(buoyGeo);
      for (const side of [-1, 1]) {
        const foamPts: THREE.Vector3[] = [];
        for (let x = -14; x <= TRACK_LENGTH + 14; x += 3) {
          sampleAt(x);
          foamPts.push(new THREE.Vector3(x, tp.y + 0.04, tp.z + side * (halfWidth - 0.18)));
        }
        const foamGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(foamPts), 64, 0.16, 6, false);
        disposables.push(foamGeo);
        parent.add(new THREE.Mesh(foamGeo, waterEdgeMat));

        for (let x = 2; x <= TRACK_LENGTH + 6; x += 4.2) {
          sampleAt(x);
          const buoy = new THREE.Mesh(buoyGeo, Math.round(x) % 2 === 0 ? buoyRedMat : buoyYellowMat);
          buoy.position.set(x, tp.y + 0.14, tp.z + side * (halfWidth - 0.25));
          anim.bobbers.push({ obj: buoy, baseY: tp.y + 0.14, amp: 0.04, speed: 3.1, phase: x + side });
          parent.add(buoy);
        }
      }

      const stemGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6);
      const headGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.36, 7);
      const rockGeo = getSculptedBoulderGeo(1);
      const padGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.06, 14);
      const bloomGeo = new THREE.ConeGeometry(0.28, 0.3, 8);
      disposables.push(stemGeo, headGeo, padGeo, bloomGeo);

      for (let x = -8; x <= TRACK_LENGTH + 14; x += 3.5) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 3.1 + side * 13);
          const z = tp.z + side * (halfWidth + 1.65 + seed * 1.4);
          if (seed > 0.25) {
            for (let r = 0; r < 4; r++) {
              const ox = (rng(x + r * 7) - 0.5) * 1.1;
              const oz = (rng(x * 2 + r * 5) - 0.5) * 0.9;
              const hScale = 0.72 + rng(x + r * 11) * 0.65;
              const stem = new THREE.Mesh(stemGeo, reedStemMat);
              stem.scale.set(1, hScale, 1);
              stem.position.set(x + ox, tp.y + 0.75 * hScale, z + oz);
              stem.rotation.z = (rng(x + r) - 0.5) * 0.18;
              parent.add(stem);
              if (r % 2 === 0) {
                const cat = new THREE.Mesh(headGeo, cattailMat);
                cat.position.set(x + ox, tp.y + 1.38 * hScale, z + oz);
                parent.add(cat);
              }
            }
          } else {
            const rock = new THREE.Mesh(rockGeo, boulderMat);
            rock.scale.set(1.1 + seed * 0.8, 0.45 + seed * 0.4, 0.85 + seed * 0.5);
            rock.position.set(x, tp.y + 0.22, z);
            rock.rotation.set(seed, seed * 3, 0);
            parent.add(rock);
          }
          if (Math.round(x) % 6 === 0) {
            const pad = new THREE.Mesh(padGeo, padMat);
            pad.position.set(x + seed * 1.5, tp.y + 0.05, tp.z + side * (halfWidth - 0.85));
            anim.bobbers.push({ obj: pad, baseY: tp.y + 0.05, amp: 0.03, speed: 2.0, phase: x + side });
            parent.add(pad);
            if (Math.round(x) % 12 === 0) {
              const bloom = new THREE.Mesh(bloomGeo, lotusMat);
              bloom.position.set(pad.position.x, tp.y + 0.2, pad.position.z);
              anim.bobbers.push({ obj: bloom, baseY: tp.y + 0.2, amp: 0.03, speed: 2.0, phase: x + side });
              parent.add(bloom);
            }
          }
        }
      }

      // Graceful curved weeping willow tendrils using TubeGeometry (zero stiff cone/cylinder curtains)
      const drapeCurves = [
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 4.6, 0),
          new THREE.Vector3(0.55, 3.2, 0.12),
          new THREE.Vector3(0.8, 1.5, 0.15),
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 4.4, 0),
          new THREE.Vector3(0.35, 2.9, -0.18),
          new THREE.Vector3(0.52, 1.2, -0.22),
        ]),
      ];
      const drapeGeoA = new THREE.TubeGeometry(drapeCurves[0], 10, 0.16, 6, false);
      const drapeGeoB = new THREE.TubeGeometry(drapeCurves[1], 10, 0.13, 6, false);
      disposables.push(drapeGeoA, drapeGeoB);
      for (let x = -4; x <= TRACK_LENGTH + 14; x += 12) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 1.7 + side * 29);
          const tz = tp.z + side * (halfWidth + 6.2 + seed * 4.5);
          addOrganicDeciduousTree(parent, x, tp.y, tz, 1.05, trunkMat, seed > 0.5 ? willowLeafMat : brightLeafMat, disposables);
          for (let v = 0; v < 6; v++) {
            const ang = (v / 6) * Math.PI * 2;
            const drape = new THREE.Mesh(v % 2 === 0 ? drapeGeoA : drapeGeoB, willowLeafMat);
            drape.position.set(x + Math.cos(ang) * 1.65, tp.y, tz + Math.sin(ang) * 1.55);
            drape.rotation.y = -ang;
            parent.add(drape);
          }
        }
      }

      // Beveled dock houses with curved pagoda roofs & glowing lanterns aligned to curved river
      const houseBodyGeo = makeRoundedBoxGeo(1.48, 1.15, 1.28, 0.12, 3);
      const houseRoofGeo = new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 1.02),
          new THREE.Vector2(0.14, 0.78),
          new THREE.Vector2(0.58, 0.34),
          new THREE.Vector2(1.22, 0.04),
          new THREE.Vector2(1.26, 0.0),
        ],
        18
      );
      const postGeo = new THREE.CylinderGeometry(0.12, 0.15, 1.8, 10);
      disposables.push(houseBodyGeo, houseRoofGeo, postGeo);
      for (const dx of [14, 38, 64, 84]) {
        sampleAt(dx);
        const side = dx % 24 === 14 ? -1 : 1;
        const z = tp.z + side * (halfWidth + 1.95);
        const stilt = new THREE.Mesh(postGeo, dockMat);
        stilt.position.set(dx, tp.y + 0.75, z);
        const body = new THREE.Mesh(houseBodyGeo, duckHouseWallMat);
        body.position.set(dx, tp.y + 2.0, z);
        const roof = new THREE.Mesh(houseRoofGeo, duckHouseRoofMat);
        roof.position.set(dx, tp.y + 2.55, z);
        parent.add(stilt, body, roof);
      }

      const bX = TRACK_LENGTH * 0.56;
      const bProf = sampleAt(bX);
      const bridgeGeo = new THREE.TorusGeometry(halfWidth + 2.4, 0.95, 10, 36, Math.PI);
      const bridge = new THREE.Mesh(bridgeGeo, wallMat);
      bridge.rotation.y = Math.PI / 2 + bProf.yaw;
      bridge.position.set(bX, bProf.y + 2.6, bProf.z);
      disposables.push(bridgeGeo);
      parent.add(bridge);
      // Cascading misty riverside cliff & sparkling waterfall matching Duck Derby art
      const wfProf = sampleAt(48);
      const wfCliffMat = new THREE.MeshStandardMaterial({ color: '#5b665d', roughness: 0.88 });
      const wfWaterMat = new THREE.MeshPhysicalMaterial({
        color: '#a8f0ff',
        emissive: new THREE.Color('#2ba4c8'),
        emissiveIntensity: 0.35,
        roughness: 0.12,
        clearcoat: 0.9,
        transparent: true,
        opacity: 0.86,
      });
      const wfMistMat = new THREE.MeshStandardMaterial({ color: '#f2fcff', roughness: 0.92, transparent: true, opacity: 0.72 });
      const wfCliffGeo = new THREE.CylinderGeometry(5.5, 8.2, 13.5, 14);
      const wfFallGeo = new THREE.CylinderGeometry(1.9, 2.5, 11.2, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
      const wfMistGeo = new THREE.SphereGeometry(2.2, 12, 10);
      disposables.push(wfCliffMat, wfWaterMat, wfMistMat, wfCliffGeo, wfFallGeo, wfMistGeo);
      const wfCliff = new THREE.Mesh(wfCliffGeo, wfCliffMat);
      wfCliff.position.set(48, wfProf.y + 6.4, wfProf.z - halfWidth - 19.5);
      const wfFall = new THREE.Mesh(wfFallGeo, wfWaterMat);
      wfFall.position.set(48, wfProf.y + 5.6, wfProf.z - halfWidth - 15.2);
      const wfMist = new THREE.Mesh(wfMistGeo, wfMistMat);
      wfMist.scale.set(2.1, 0.52, 1.3);
      wfMist.position.set(48, wfProf.y + 0.5, wfProf.z - halfWidth - 13.2);
      anim.bobbers.push({ obj: wfMist, baseY: wfProf.y + 0.5, amp: 0.14, speed: 2.8, phase: 0.4 });
      parent.add(wfCliff, wfFall, wfMist);

      const s32 = sampleAt(32);
      addSignpost(parent, 32, s32.y, s32.z - halfWidth - 2.6, 0.3 + s32.yaw, 'REGATTA', '#1c6d92', '#fff9ee', '#ffd86b', disposables);
      break;
    }

    case 'donkey': {
      const stuccoTex = createCottageWallTexture('#e5cda8', maxAnisotropy);
      const cactusMat = new THREE.MeshStandardMaterial({ color: '#3b7345', roughness: 0.78, metalness: 0.0 });
      const hayMat = new THREE.MeshStandardMaterial({ color: '#d8aa45', roughness: 0.96, metalness: 0.0 });
      const mesaTex = createDesertSandstoneTexture(maxAnisotropy);
      const mesaNorm = createSandstoneNormalTexture(maxAnisotropy);
      const mesaMat = new THREE.MeshStandardMaterial({
        map: mesaTex,
        normalMap: mesaNorm,
        normalScale: new THREE.Vector2(1.45, 1.45),
        roughness: 0.96,
        metalness: 0.0,
        flatShading: true,
      });
      const sageMat = new THREE.MeshStandardMaterial({ color: '#6b7e50', roughness: 0.92, metalness: 0.0 });
      const timberTex = createWeatheredWoodTexture(maxAnisotropy);
      const woodNorm = createWoodNormalTexture(maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ map: timberTex, normalMap: woodNorm, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.9, metalness: 0.0 });
      const terraMat = new THREE.MeshStandardMaterial({ color: '#b85c34', roughness: 0.84, metalness: 0.0 });
      const lanternMat = new THREE.MeshStandardMaterial({
        color: '#ffdf8c',
        emissive: new THREE.Color('#ffaa33'),
        emissiveIntensity: 1.6,
        toneMapped: false,
      });
      disposables.push(stuccoTex, mesaTex, timberTex, cactusMat, hayMat, mesaMat, sageMat, woodMat, terraMat, lanternMat);

      const c1 = sampleAt(20);
      addVillageCottage(parent, 20, c1.y, c1.z - halfWidth - 11.5, c1.yaw, 1.15, stuccoTex, '#b55630', disposables, anim, 6.8, 4.2, false);
      const c2 = sampleAt(64);
      addVillageCottage(parent, 64, c2.y, c2.z + halfWidth + 11.5, Math.PI + c2.yaw, 1.1, stuccoTex, '#a84b2a', disposables, anim, 6.2, 4.0, false);

      const hayGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.45, 14);
      hayGeo.rotateZ(Math.PI / 2);
      const cactusBodyGeo = new THREE.CapsuleGeometry(0.28, 3.0, 6, 10);
      const cactusArmGeo = new THREE.CapsuleGeometry(0.18, 1.1, 6, 8);
      const sageTex = getGrassTuftTexture('#5f7344', '#a4b276', '#f2cf66', maxAnisotropy);
      sageMat.map = sageTex;
      sageMat.alphaTest = 0.38;
      sageMat.side = THREE.DoubleSide;
      sageMat.color.set('#ffffff');
      const shrubGeo = getCrossedTuftGeo(1.45, 1.1);
      const potGeo = new THREE.CylinderGeometry(0.62, 0.44, 1.0, 18);
      const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10);
      const lampGeo = new THREE.SphereGeometry(0.24, 12, 10);
      const mesaGeo = new THREE.CylinderGeometry(10.5, 18.5, 22, 18, 4);
      const mPos = mesaGeo.attributes.position as THREE.BufferAttribute;
      for (let v = 0; v < mPos.count; v++) {
        const vx = mPos.getX(v);
        const vy = mPos.getY(v);
        const vz = mPos.getZ(v);
        const ang = Math.atan2(vz, vx);
        const ledge = 0.88 + 0.12 * Math.sin(vy * 0.62) + 0.14 * Math.cos(ang * 4.0 + vy * 0.12);
        mPos.setX(v, vx * ledge);
        mPos.setZ(v, vz * ledge);
      }
      mesaGeo.computeVertexNormals();
      disposables.push(hayGeo, cactusBodyGeo, cactusArmGeo, potGeo, postGeo, lampGeo, mesaGeo);

      for (let x = -6; x <= TRACK_LENGTH + 12; x += 6.0) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 2.9 + side * 17);
          const z = tp.z + side * (halfWidth + 2.8 + seed * 3.8);
          if (seed < 0.34) {
            const hay = new THREE.Mesh(hayGeo, hayMat);
            hay.position.set(x, tp.y + 0.68, z);
            hay.rotation.y = seed * 3;
            hay.castShadow = true;
            parent.add(hay);
          } else if (seed < 0.72) {
            const sc = 0.75 + seed * 0.75;
            const body = new THREE.Mesh(cactusBodyGeo, cactusMat);
            body.scale.setScalar(sc);
            body.position.set(x, tp.y + 1.75 * sc, z + side * 2.0);
            body.castShadow = true;
            const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
            armL.position.set(x + 0.46 * sc, tp.y + 2.05 * sc, z + side * 2.0);
            armL.rotation.z = -0.55;
            const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
            armR.position.set(x - 0.42 * sc, tp.y + 2.45 * sc, z + side * 2.0);
            armR.rotation.z = 0.5;
            parent.add(body, armL, armR);
          } else {
            const bush = new THREE.Mesh(shrubGeo, sageMat);
            bush.scale.set(1.15, 0.92, 1.15);
            bush.position.set(x, tp.y - 0.04, z);
            bush.rotation.y = seed * 6.28;
            parent.add(bush);
          }
          if (Math.round(x) % 12 === 0 && !(side > 0 && x < 20)) {
            const post = new THREE.Mesh(postGeo, woodMat);
            post.position.set(x, tp.y + 1.6, tp.z + side * (halfWidth + 1.75));
            const lamp = new THREE.Mesh(lampGeo, lanternMat);
            lamp.position.set(x, tp.y + 3.35, tp.z + side * (halfWidth + 1.75));
            const pot = new THREE.Mesh(potGeo, terraMat);
            pot.position.set(x + 2.5, tp.y + 0.5, tp.z + side * (halfWidth + 1.8));
            parent.add(post, lamp, pot);
          }
        }
      }

      for (let i = 0; i < 16; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const mx = -24 + i * 10;
        sampleAt(mx);
        const mesa = new THREE.Mesh(mesaGeo, mesaMat);
        const sc = 0.8 + rng(i * 3.7) * 1.15;
        mesa.scale.set(sc * 1.4, sc * 0.9, sc);
        mesa.position.set(mx, tp.y + 9 * sc, tp.z + side * (halfWidth + 48 + rng(i * 2.3) * 24));
        parent.add(mesa);
      }
      // Detailed ranch windmills: tapered masonry towers, timber lattice, shaped sails and animated rotors.
      const millTowerGeo = new THREE.CylinderGeometry(0.82, 1.48, 8.8, 12, 3, false);
      const millRoofGeo = new THREE.ConeGeometry(1.08, 1.45, 12);
      const millHubGeo = new THREE.SphereGeometry(0.48, 20, 16);
      const millDoorGeo = new THREE.BoxGeometry(0.82, 1.72, 0.12);
      const millSailShape = new THREE.Shape();
      millSailShape.moveTo(-0.16, 0.28);
      millSailShape.lineTo(-0.42, 3.75);
      millSailShape.quadraticCurveTo(0.02, 3.98, 0.42, 3.75);
      millSailShape.lineTo(0.16, 0.28);
      millSailShape.closePath();
      const millSailGeo = new THREE.ShapeGeometry(millSailShape, 8);
      const millBraceGeo = new THREE.CylinderGeometry(0.055, 0.055, 3.15, 8);
      const millStoneMat = new THREE.MeshStandardMaterial({ map: stuccoTex, roughness: 0.92 });
      const millWoodMat = new THREE.MeshStandardMaterial({ color: '#593923', roughness: 0.86 });
      const millSailMat = new THREE.MeshStandardMaterial({ color: '#ead9b8', roughness: 0.78, side: THREE.DoubleSide });
      const millIronMat = new THREE.MeshStandardMaterial({ color: '#34302b', roughness: 0.34, metalness: 0.72 });
      disposables.push(millTowerGeo, millRoofGeo, millHubGeo, millDoorGeo, millSailGeo, millBraceGeo, millStoneMat, millWoodMat, millSailMat, millIronMat);
      const millPlinthGeo = new THREE.CylinderGeometry(1.75, 2.05, 3.0, 12);
      disposables.push(millPlinthGeo);
      for (let i = 0; i < 3; i++) {
        const mx = 22 + i * 34;
        const side = i % 2 === 0 ? -1 : 1;
        sampleAt(mx);
        const mz = tp.z + side * (halfWidth + 15.5 + (i % 2) * 3.5);
        const plinth = new THREE.Mesh(millPlinthGeo, mesaMat);
        plinth.position.set(mx, tp.y - 0.6, mz);
        const tower = new THREE.Mesh(millTowerGeo, millStoneMat);
        tower.position.set(mx, tp.y + 4.4, mz);
        tower.castShadow = true;
        tower.receiveShadow = true;
        const roof = new THREE.Mesh(millRoofGeo, millWoodMat);
        roof.position.set(mx, tp.y + 9.35, mz);
        const door = new THREE.Mesh(millDoorGeo, millWoodMat);
        door.position.set(mx, tp.y + 0.92, mz + side * 0.76);
        const rotor = new THREE.Group();
        rotor.position.set(mx, tp.y + 8.55, mz + side * 1.02);
        rotor.rotation.y = side > 0 ? Math.PI : 0;
        const hub = new THREE.Mesh(millHubGeo, millIronMat);
        rotor.add(hub);
        for (let bladeIndex = 0; bladeIndex < 4; bladeIndex++) {
          const sail = new THREE.Mesh(millSailGeo, millSailMat);
          sail.rotation.z = bladeIndex * Math.PI * 0.5;
          sail.position.z = 0.035;
          rotor.add(sail);
          const brace = new THREE.Mesh(millBraceGeo, millWoodMat);
          brace.position.y = 1.72;
          brace.rotation.z = bladeIndex * Math.PI * 0.5;
          rotor.add(brace);
        }
        const axleGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.9, 12);
        disposables.push(axleGeo);
        const axle = new THREE.Mesh(axleGeo, millIronMat);
        axle.rotation.x = Math.PI / 2;
        rotor.add(axle);
        anim.spinners.push({ obj: rotor, axis: 'z', speed: 0.42 + i * 0.08 });
        parent.add(plinth, tower, roof, door, rotor);
      }

      // Monumental red sandstone natural desert canyon arch spanning over the track
      const archProf = sampleAt(46);
      const canyonArchPts: THREE.Vector3[] = [];
      const archSpan = halfWidth + 7.2;
      for (let i = 0; i <= 18; i++) {
        const t = i / 18;
        const pz = -archSpan + t * archSpan * 2;
        const py = Math.sin(t * Math.PI) * 12.6 + Math.cos(t * Math.PI * 3) * 0.35;
        canyonArchPts.push(new THREE.Vector3(Math.sin(t * Math.PI * 2) * 0.7, py, pz));
      }
      const canyonArchGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(canyonArchPts), 32, 1.48, 10, false);
      const canyonArch = new THREE.Mesh(canyonArchGeo, mesaMat);
      canyonArch.position.set(46, archProf.y, archProf.z);
      canyonArch.rotation.y = archProf.yaw;
      canyonArch.castShadow = true;
      disposables.push(canyonArchGeo);
      parent.add(canyonArch);

      const s16 = sampleAt(16);
      addSignpost(parent, 16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'RANCH DERBY', '#9c3a14', '#fff8ee', '#f2c45a', disposables);
      break;
    }

    case 'turkey': {
      // Christmas Turkeys Snowy Cobblestone Holiday Village matching Event Artwork
      const brickWallTex = createCottageWallTexture('#8b2d2d', maxAnisotropy, true);
      const creamWallTex = createCottageWallTexture('#b5a38e', maxAnisotropy, false);
      const bowMat = new THREE.MeshStandardMaterial({ color: '#d41f30', roughness: 0.55 });
      const pineGarlandMat = new THREE.MeshStandardMaterial({ color: '#1b5c3b', roughness: 0.85 });
      const snowMoundMat = new THREE.MeshStandardMaterial({ color: '#eef7ff', roughness: 0.88 });
      const goldTrimMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.2, metalness: 0.88 });
      const bowGeo = new THREE.TorusKnotGeometry(0.16, 0.05, 18, 6);
      const snowMoundGeo = new THREE.SphereGeometry(1.15, 12, 10);
      disposables.push(brickWallTex, creamWallTex, bowMat, pineGarlandMat, snowMoundMat, goldTrimMat, bowGeo, snowMoundGeo);

      // Cozy snow-draped winter cottages flanking the cobblestone lane
      const tc14 = sampleAt(14);
      addVillageCottage(parent, 14, tc14.y, tc14.z - halfWidth - 11.2, tc14.yaw, 1.16, brickWallTex, '#3d1d22', disposables, anim, 6.4, 4.0, true);
      const tc42 = sampleAt(42);
      addVillageCottage(parent, 42, tc42.y, tc42.z + halfWidth + 11.5, Math.PI + tc42.yaw, 1.12, creamWallTex, '#1f4f38', disposables, anim, 6.2, 3.9, true);
      const tc68 = sampleAt(68);
      addVillageCottage(parent, 68, tc68.y, tc68.z - halfWidth - 11.4, tc68.yaw, 1.18, creamWallTex, '#4f1e26', disposables, anim, 6.6, 4.1, true);
      const tc84 = sampleAt(84);
      addVillageCottage(parent, 84, tc84.y, tc84.z + halfWidth + 11.2, Math.PI + tc84.yaw, 1.1, brickWallTex, '#22455c', disposables, anim, 6.0, 3.8, true);

      // Decorated frosted Christmas trees & wrapped holiday presents along the snowy shoulders
      const giftPairs: Array<[string, string]> = [['#c82330', '#ffd454'], ['#1f7a4c', '#fff4d6'], ['#2864a8', '#ffd454']];
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.5;
        sampleAt(x);
        if (i % 2 === 0) {
          addDecoratedTree(parent, x, tp.z + side * (halfWidth + 4.8 + (i % 3) * 1.1), 1.05 + (i % 3) * 0.22, disposables, anim, '#1b563a', true, true, tp.y);
        } else {
          const [wc, rc] = giftPairs[i % giftPairs.length];
          const wTex = createGiftWrapTexture(wc, rc, i + 7);
          const gMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.42 });
          const parcel = new THREE.Mesh(makeRoundedBoxGeo(1.15, 0.92, 1.15, 0.1, 2), gMat);
          parcel.position.set(x, tp.y + 0.46, tp.z + side * (halfWidth + 3.0));
          parcel.rotation.y = rng(i * 4.1) * 0.8;
          parcel.castShadow = true;
          const rib = new THREE.Mesh(makeRoundedBoxGeo(1.22, 0.96, 0.18, 0.04, 2), goldTrimMat);
          rib.position.copy(parcel.position);
          rib.rotation.y = parcel.rotation.y;
          disposables.push(wTex, gMat, parcel.geometry, rib.geometry);
          parent.add(parcel, rib);
        }

        // Soft snow banks hugging the cobblestone village curb
        const bank = new THREE.Mesh(snowMoundGeo, snowMoundMat);
        bank.scale.set(1.4, 0.36, 0.95);
        bank.position.set(x + 2.5, tp.y + 0.12, tp.z + side * (halfWidth + 2.1));
        parent.add(bank);
      }

      // Red velvet bows crowning lamp posts alongside evergreen garland wreaths
      for (let x = 5; x < TRACK_LENGTH; x += 14) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const bow = new THREE.Mesh(bowGeo, bowMat);
          bow.position.set(x, tp.y + 2.86, tp.z + side * (halfWidth + 1.15));
          parent.add(bow);
        }
      }

      const stMid = sampleAt(TRACK_LENGTH * 0.52);
      addDecoratedTree(parent, TRACK_LENGTH * 0.52, stMid.z - halfWidth - 13.5, 1.75, disposables, anim, '#195438', true, true, stMid.y);
      const s22 = sampleAt(22);
      addSignpost(parent, 22, s22.y, s22.z - halfWidth - 2.6, 0.3 + s22.yaw, 'TURKEY DASH', '#a61c28', '#fff8ee', '#f5cb66', disposables);
      addPineForest(parent, theme, halfWidth + 7.5, '#1d4c3e', 56, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe18c', '#242934', disposables, anim, true);
      break;
    }

    case 'car': {
      const standMat = new THREE.MeshStandardMaterial({ color: '#222733', roughness: 0.56, metalness: 0.52 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#141821', roughness: 0.42, metalness: 0.68 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffd966', emissive: new THREE.Color('#ff8c1a'), emissiveIntensity: 1.5 });
      const mastMat = new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.34, metalness: 0.88 });
      const headMat = new THREE.MeshStandardMaterial({ color: '#fff6de', emissive: new THREE.Color('#ffefc2'), emissiveIntensity: 1.9 });
      const barrierRed = new THREE.MeshStandardMaterial({ color: '#d4222c', roughness: 0.48 });
      const barrierWhite = new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.48 });
      const fenceMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.36, metalness: 0.82 });
      const flareGeo = new THREE.SphereGeometry(2.0, 10, 8);
      const flareMat = new THREE.MeshBasicMaterial({ color: '#ffefc2', transparent: true, opacity: 0.14, depthWrite: false });
      const tireGeo = new THREE.TorusGeometry(0.45, 0.2, 10, 16);
      const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8);
      const headGeo = makeRoundedBoxGeo(1.5, 0.72, 2.4, 0.12, 2);
      disposables.push(standMat, roofMat, ledMat, mastMat, headMat, barrierRed, barrierWhite, fenceMat, flareGeo, flareMat, tireGeo, poleGeo, headGeo);
      anim.flickerMats.push({ mat: ledMat, base: 1.5, amp: 0.32, phase: 0, speed: 4.5 });

      const g22 = sampleAt(22);
      addGrandstand(parent, 22, g22.y, g22.z - halfWidth - 9.2, g22.yaw, 24, standMat, roofMat, ledMat, disposables);
      const g66 = sampleAt(66);
      addGrandstand(parent, 66, g66.y, g66.z - halfWidth - 9.2, g66.yaw, 24, standMat, roofMat, ledMat, disposables);
      const g44 = sampleAt(44);
      addGrandstand(parent, 44, g44.y, g44.z + halfWidth + 9.2, Math.PI + g44.yaw, 26, standMat, roofMat, ledMat, disposables);

      for (const side of [-1, 1]) {
        for (let x = -8; x <= TRACK_LENGTH + 14; x += 2.6) {
          sampleAt(x);
          const z = tp.z + side * (halfWidth + 1.55);
          const mat = Math.round(x) % 2 === 0 ? barrierRed : barrierWhite;
          for (let h = 0; h < 2; h++) {
            const tire = new THREE.Mesh(tireGeo, mat);
            tire.rotation.x = Math.PI / 2;
            tire.position.set(x, tp.y + 0.22 + h * 0.42, z);
            parent.add(tire);
          }
          if (Math.round(x) % 4 === 0) {
            pushBlinkBulb(anim, x, tp.y + 1.05, z, Math.round(x) + (side > 0 ? 1 : 0));
          }
        }
        for (let x = -6; x <= TRACK_LENGTH + 12; x += 8) {
          sampleAt(x);
          const pole = new THREE.Mesh(poleGeo, fenceMat);
          pole.position.set(x, tp.y + 2.2, tp.z + side * (halfWidth + 1.9));
          parent.add(pole);
        }
      }

      for (let x = 6; x < TRACK_LENGTH + 5; x += 18) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 11.8, 10), mastMat);
          mast.position.set(x, tp.y + 5.9, tp.z + side * (halfWidth + 3.8));
          const head = new THREE.Mesh(headGeo, headMat);
          head.position.set(x, tp.y + 11.8, tp.z + side * (halfWidth + 3.6));
          const flare = new THREE.Mesh(flareGeo, flareMat);
          flare.position.set(x, tp.y + 11.8, tp.z + side * (halfWidth + 3.4));
          disposables.push(mast.geometry);
          parent.add(mast, head, flare);
        }
      }
      // Coastal harbor bay water & moored yacht lights along outer shoulder matching Grand Prix art
      const bayWaterMat = new THREE.MeshPhysicalMaterial({ color: '#0a2b4a', roughness: 0.14, metalness: 0.32, clearcoat: 0.95 });
      const palmTrunkMat = new THREE.MeshStandardMaterial({ color: '#6b4d32', roughness: 0.88 });
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#2b6b3e', roughness: 0.72 });
      const yachtMat = new THREE.MeshStandardMaterial({ color: '#f4f7fc', roughness: 0.24, metalness: 0.18 });
      const bayGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 80, 32);
      bayGeo.rotateX(-Math.PI / 2);
      const palmTrunkGeo = new THREE.CylinderGeometry(0.14, 0.24, 5.2, 8);
      const palmFrondGeo = new THREE.ConeGeometry(0.42, 2.2, 6);
      const yachtHullGeo = new THREE.CylinderGeometry(0.65, 1.0, 4.6, 12);
      yachtHullGeo.rotateZ(Math.PI / 2);
      disposables.push(bayWaterMat, palmTrunkMat, palmLeafMat, yachtMat, bayGeo, palmTrunkGeo, palmFrondGeo, yachtHullGeo);

      const bay = new THREE.Mesh(bayGeo, bayWaterMat);
      bay.position.set(TRACK_LENGTH * 0.5, -0.34, halfWidth + 28);
      parent.add(bay);

      for (let x = 10; x <= TRACK_LENGTH; x += 18) {
        sampleAt(x);
        const ych = new THREE.Mesh(yachtHullGeo, yachtMat);
        ych.position.set(x, -0.05, tp.z + halfWidth + 22 + rng(x) * 8);
        ych.rotation.y = 0.25 - rng(x * 2) * 0.5;
        anim.bobbers.push({ obj: ych, baseY: -0.05, amp: 0.08, speed: 1.5, phase: x });
        const pt = new THREE.Mesh(palmTrunkGeo, palmTrunkMat);
        pt.position.set(x + 4, tp.y + 2.6, tp.z - halfWidth - 14.5);
        pt.rotation.z = 0.12;
        for (let f = 0; f < 5; f++) {
          const fr = new THREE.Mesh(palmFrondGeo, palmLeafMat);
          fr.position.set(x + 4, tp.y + 5.2, tp.z - halfWidth - 14.5);
          fr.rotation.set(0.95, (f / 5) * Math.PI * 2, 0.35);
          parent.add(fr);
        }
        parent.add(ych, pt);
      }
      break;
    }

    case 'penguin': {
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: '#34d4ff',
        emissive: new THREE.Color('#004880'),
        emissiveIntensity: 0.32,
        roughness: 0.14,
        metalness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const snowMat = new THREE.MeshStandardMaterial({ color: '#edf9ff', roughness: 0.68 });
      const glowDoorMat = new THREE.MeshStandardMaterial({
        color: '#ffe299',
        emissive: new THREE.Color('#ffaa22'),
        emissiveIntensity: 1.8,
        toneMapped: false,
      });
      const postMat = new THREE.MeshStandardMaterial({ color: '#cceeff', roughness: 0.22, metalness: 0.25 });
      disposables.push(iceMat, snowMat, glowDoorMat, postMat);

      const auroraColors = ['#00ffa6', '#00d2ff', '#a855f7'];
      for (let a = 0; a < 3; a++) {
        const aGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 90, 22, 36, 8);
        const pos = aGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          pos.setZ(i, Math.sin(px * 0.06 + a * 1.4) * 6.5);
        }
        aGeo.computeVertexNormals();
        const aMat = createAuroraMaterial(auroraColors[a], 0.42);
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        ribbon.position.set(TRACK_LENGTH * 0.5, 27 + a * 4.2, -halfWidth - 36 - a * 5);
        anim.auroraCurtains.push({ mesh: ribbon, baseOpacity: 0.42, phase: a * 1.5, baseZ: ribbon.position.z });
        parent.add(ribbon);
      }

      const iglooGeo = new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const tunnelGeo = new THREE.CylinderGeometry(0.95, 1.05, 1.6, 12, 1, false, 0, Math.PI);
      disposables.push(iglooGeo, tunnelGeo);
      for (let x = 10; x < TRACK_LENGTH; x += 22) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const ig = new THREE.Group();
          ig.position.set(x + (side > 0 ? 7 : 0), tp.y - 0.05, tp.z + side * (halfWidth + 7.2));
          ig.rotation.y = side > 0 ? Math.PI : 0;
          const dome = new THREE.Mesh(iglooGeo, snowMat);
          const tun = new THREE.Mesh(tunnelGeo, snowMat);
          tun.rotation.z = Math.PI / 2;
          tun.rotation.y = Math.PI / 2;
          tun.position.set(0, 0, 2.2);
          const door = new THREE.Mesh(new THREE.CircleGeometry(0.82, 12), glowDoorMat);
          door.position.set(0, 0.4, 2.95);
          ig.add(dome, tun, door);
          parent.add(ig);
        }
      }

      const bergGeo = createFacetedIcebergGeo(4.4, 12.5);
      disposables.push(bergGeo);
      for (let x = -10; x < TRACK_LENGTH + 20; x += 14) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const sc = 0.78 + rng(x * 3.1 + side) * 1.15;
          const berg = new THREE.Mesh(bergGeo, iceMat);
          berg.scale.set(sc * 1.15, sc, sc * 0.92);
          berg.position.set(x, tp.y + 5.2 * sc, tp.z + side * (halfWidth + 14 + rng(x + side) * 10));
          berg.rotation.y = rng(x * 5) * Math.PI;
          parent.add(berg);
        }
      }

      const icePostGeo = new THREE.CylinderGeometry(0.16, 0.22, 2.5, 8);
      disposables.push(icePostGeo);
      for (let x = 4; x < TRACK_LENGTH + 4; x += 9) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const p = new THREE.Mesh(icePostGeo, postMat);
          p.position.set(x, tp.y + 1.25, tp.z + side * (halfWidth + 1.2));
          parent.add(p);
          pushBlinkBulb(anim, x, tp.y + 2.65, tp.z + side * (halfWidth + 1.2), Math.round(x * 0.25) + (side > 0 ? 1 : 0));
        }
      }
      // Cascading translucent frozen waterfall canyon flanking the penguin ice chute
      const frozenFallMat = new THREE.MeshPhysicalMaterial({
        color: '#8cf2ff',
        emissive: new THREE.Color('#1488b8'),
        emissiveIntensity: 0.42,
        roughness: 0.1,
        metalness: 0.22,
        clearcoat: 1.0,
      });
      const icicleGeo = new THREE.ConeGeometry(0.45, 3.2, 8);
      const fallCurtainGeo = new THREE.CylinderGeometry(2.6, 3.4, 14.5, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
      disposables.push(frozenFallMat, icicleGeo, fallCurtainGeo);
      for (const fx of [34, 68]) {
        const fp = sampleAt(fx);
        const side = fx === 34 ? -1 : 1;
        const fall = new THREE.Mesh(fallCurtainGeo, frozenFallMat);
        fall.position.set(fx, fp.y + 6.8, fp.z + side * (halfWidth + 13.5));
        fall.rotation.y = side > 0 ? Math.PI : 0;
        parent.add(fall);
        for (let ic = -2; ic <= 2; ic++) {
          const icicle = new THREE.Mesh(icicleGeo, iceMat);
          icicle.rotation.x = Math.PI;
          icicle.position.set(fx + ic * 0.9, fp.y + 11.2, fp.z + side * (halfWidth + 11.2));
          parent.add(icicle);
        }
      }

      const s16 = sampleAt(16);
      addSignpost(parent, 16, s16.y, s16.z - halfWidth - 2.8, 0.3 + s16.yaw, 'ICE SLIDE', '#005ea8', '#ffffff', '#72f2ff', disposables);
      break;
    }

    case 'cake': {
      // Festive Christmas Cupcake Bakery Village matching our new artwork!
      const gbWallTex = createGingerbreadWallTexture(maxAnisotropy, '#9b562b');
      const stripeTex = createStripeTexture('#cc1f32', '#fff8ef', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 3);
      const foilColors = ['#0f7a44', '#c9182b', '#d4a024', '#1754b0'];
      const frostWhiteMat = new THREE.MeshPhysicalMaterial({ color: '#fffaf6', roughness: 0.24, clearcoat: 0.7 });
      const hollyGreenMat = new THREE.MeshStandardMaterial({ color: '#18783f', roughness: 0.38 });
      const berryRedMat = new THREE.MeshPhysicalMaterial({ color: '#d8162a', roughness: 0.14, clearcoat: 0.95 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5c956', roughness: 0.18, metalness: 0.9, envMapIntensity: 1.5 });
      const warmBulbMat = new THREE.MeshStandardMaterial({
        color: '#fff4c8',
        emissive: new THREE.Color('#ffba38'),
        emissiveIntensity: 1.9,
        roughness: 0.15,
      });

      const cupBasePts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(1.45, 0.0),
        new THREE.Vector2(1.85, 1.35),
        new THREE.Vector2(2.15, 2.35),
        new THREE.Vector2(2.0, 2.42),
      ];
      const cupBaseGeo = new THREE.LatheGeometry(cupBasePts, 24);
      const cupTopPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(1.82, 0.0),
        new THREE.Vector2(1.92, 0.45),
        new THREE.Vector2(1.42, 1.15),
        new THREE.Vector2(0.82, 1.88),
        new THREE.Vector2(0.28, 2.45),
        new THREE.Vector2(0.0, 2.75),
      ];
      const cupTopGeo = new THREE.LatheGeometry(cupTopPts, 24);
      const rimGeo = new THREE.TorusGeometry(2.08, 0.12, 10, 24);
      const archGeo = new THREE.TorusGeometry(halfWidth + 1.8, 0.28, 12, 36, Math.PI);
      const bulbGeo = new THREE.SphereGeometry(0.16, 10, 8);
      disposables.push(
        gbWallTex, stripeTex, frostWhiteMat, hollyGreenMat, berryRedMat, goldMat, warmBulbMat,
        cupBaseGeo, cupTopGeo, rimGeo, archGeo, bulbGeo
      );

      // Gingerbread bakery cottages & decorated Christmas evergreens along the avenue
      for (let i = 0; i < 8; i++) {
        const x = 4 + i * 11.5;
        const p = sampleAt(x);
        const side = i % 2 === 0 ? -1 : 1;
        addGingerbreadBuilding(
          parent,
          x,
          p.y,
          p.z + side * (halfWidth + 9.2),
          side < 0 ? p.yaw : Math.PI + p.yaw,
          0.95 + (i % 3) * 0.12,
          i,
          gbWallTex,
          stripeTex,
          disposables,
          anim
        );
        addDecoratedTree(
          parent,
          x + 5.2,
          p.z - side * (halfWidth + 8.5),
          1.15 + (i % 2) * 0.28,
          disposables,
          anim,
          '#175938',
          true,
          true,
          p.y
        );
      }

      // Giant sculpted Christmas cupcake monuments flanking the track (zero plain cylinders!)
      for (let x = 2; x <= TRACK_LENGTH + 4; x += 14) {
        const p = sampleAt(x);
        for (const side of [-1, 1]) {
          const idx = Math.abs(Math.round(x + side));
          const fMat = new THREE.MeshStandardMaterial({
            color: foilColors[idx % foilColors.length],
            roughness: 0.24,
            metalness: 0.78,
          });
          disposables.push(fMat);
          const sc = 0.72 + rng(x * 1.9 + side * 7) * 0.22;
          const gz = p.z + side * (halfWidth + 4.4);
          const mon = new THREE.Group();
          mon.position.set(x, p.y, gz);
          mon.scale.setScalar(sc);

          const base = new THREE.Mesh(cupBaseGeo, fMat);
          base.castShadow = true;
          const rim = new THREE.Mesh(rimGeo, goldMat);
          rim.rotation.x = Math.PI / 2;
          rim.position.y = 2.38;
          const top = new THREE.Mesh(cupTopGeo, idx % 3 === 0 ? hollyGreenMat : frostWhiteMat);
          top.position.y = 2.3;
          const berry = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), idx % 3 === 0 ? goldMat : berryRedMat);
          berry.position.y = 5.15;
          disposables.push(berry.geometry);
          mon.add(base, rim, top, berry);
          parent.add(mon);
        }
      }

      // Festive twinkling garland archways crossing overhead
      for (const ax of [26, 56, 78]) {
        const ap = sampleAt(ax);
        const arch = new THREE.Mesh(archGeo, hollyGreenMat);
        arch.position.set(ax, ap.y + 0.65, ap.z);
        arch.rotation.y = Math.PI / 2 + ap.yaw;
        parent.add(arch);
        for (let b = 1; b < 11; b++) {
          const t = (b / 11) * Math.PI;
          const bulb = new THREE.Mesh(bulbGeo, b % 2 === 0 ? warmBulbMat : berryRedMat);
          bulb.position.set(
            ax + Math.sin(ap.yaw) * Math.cos(t) * (halfWidth + 1.8),
            ap.y + 0.65 + Math.sin(t) * (halfWidth + 1.8),
            ap.z + Math.cos(ap.yaw) * Math.cos(t) * (halfWidth + 1.8)
          );
          parent.add(bulb);
        }
      }

      const s18 = sampleAt(18);
      addSignpost(parent, 18, s18.y, s18.z - halfWidth - 2.6, 0.3 + s18.yaw, 'XMAS BAKERY', '#a81c2e', '#fff9f2', '#ffe07a', disposables);
      break;
    }

    case 'unicorn': {
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#faf6f2', roughness: 0.22, metalness: 0.14 });
      const barkTex = createBarkTexture(maxAnisotropy, '#6d4c3b', '#9b745d');
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88 });
      const cloudTex = getCloudPuffTexture(false);
      const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.92, depthWrite: false, side: THREE.DoubleSide });
      const cloudCardGeo = new THREE.PlaneGeometry(11.5, 5.8);
      const crownColors = ['#2dd4bf', '#60a5fa', '#f472b6', '#fbbf24', '#c084fc'];
      const flowerColors = ['#ff1777', '#ffd600', '#00e5ff', '#ff6a00', '#b347ff'];
      const flowerGeo = getCrossedTuftGeo(0.95, 0.72);
      const flowerMats = flowerColors.map((hex) => {
        const tex = getGrassTuftTexture('#2c9952', '#7be882', hex, maxAnisotropy);
        const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.7 });
        disposables.push(m);
        return m;
      });
      disposables.push(marbleMat, trunkMat, cloudMat, cloudCardGeo);

      // Soft luminescent spectral rainbow anchored in fluffy cloud puffs
      const rainbowCols = ['#ff3b6b', '#ff9e3b', '#ffea54', '#2de392', '#38bdf8', '#b066ff'];
      rainbowCols.forEach((hex, idx) => {
        const rGeo = new THREE.TorusGeometry(35 - idx * 1.08, 0.58, 12, 64, Math.PI);
        const rMat = new THREE.MeshStandardMaterial({
          color: hex,
          emissive: new THREE.Color(hex),
          emissiveIntensity: 0.55,
          roughness: 0.25,
          transparent: true,
          opacity: 0.78,
        });
        disposables.push(rGeo, rMat);
        const arc = new THREE.Mesh(rGeo, rMat);
        arc.position.set(TRACK_LENGTH * 0.58, -1, -halfWidth - 30);
        arc.rotation.y = Math.PI * 0.08;
        parent.add(arc);
      });
      for (const endX of [TRACK_LENGTH * 0.58 - 32, TRACK_LENGTH * 0.58 + 32]) {
        for (let cl = 0; cl < 3; cl++) {
          const cf = new THREE.Mesh(cloudCardGeo, cloudMat);
          cf.scale.set(1.25 + cl * 0.2, 1.05 + cl * 0.14, 1);
          cf.position.set(endX + (cl - 1) * 3.0, 2.2 + (cl % 2) * 0.9, -halfWidth - 29 + (cl % 2) * 1.5);
          cf.rotation.y = (cl - 1) * 0.2;
          parent.add(cf);
        }
      }

      for (let x = -6; x <= TRACK_LENGTH + 14; x += 3.2) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 2.0 + rng(x * 2.1 + side) * 3.8);
          const fl = new THREE.Mesh(flowerGeo, flowerMats[Math.abs(Math.round(x * 3 + side)) % flowerMats.length]);
          fl.position.set(x, tp.y - 0.03, z);
          fl.rotation.y = rng(x + side) * Math.PI * 2;
          parent.add(fl);
        }
      }
      for (let x = -8; x <= TRACK_LENGTH + 14; x += 11) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const cMat = new THREE.MeshStandardMaterial({ color: crownColors[Math.abs(Math.round(x + side)) % crownColors.length], roughness: 0.6 });
          disposables.push(cMat);
          addOrganicDeciduousTree(parent, x, tp.y, tp.z + side * (halfWidth + 8.5 + rng(x + side) * 4), 0.95, trunkMat, cMat, disposables);
        }
      }
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 9.0;
        sampleAt(x);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 5.2, 12), marbleMat);
        col.position.set(x, tp.y + 2.6, tp.z + side * (halfWidth + 2.4));
        const capMat = new THREE.MeshStandardMaterial({ color: crownColors[i % crownColors.length], emissive: new THREE.Color(crownColors[i % crownColors.length]), emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.35 });
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), capMat);
        cap.position.set(x, tp.y + 5.75, tp.z + side * (halfWidth + 2.4));
        anim.spinners.push({ obj: cap, axis: 'y', speed: 1.5 });
        anim.bobbers.push({ obj: cap, baseY: tp.y + 5.75, amp: 0.25, speed: 2.2, phase: i });
        const cloud = new THREE.Mesh(cloudCardGeo, cloudMat);
        cloud.scale.set(0.65, 0.65, 1);
        cloud.position.set(x + 3.8, tp.y + 1.45, tp.z + side * (halfWidth + 5.8));
        cloud.rotation.y = side > 0 ? Math.PI : 0;
        anim.bobbers.push({ obj: cloud, baseY: tp.y + 1.45, amp: 0.14, speed: 1.1, phase: i * 0.7 });
        disposables.push(col.geometry, cap.geometry, capMat);
        parent.add(col, cap, cloud);
      }

      // Giant glowing amethyst & rose-quartz crystal spire clusters framing the rainbow valley
      const crystalCols = ['#b066ff', '#ff6ec7', '#4de1ff'];
      const spireGeo = new THREE.ConeGeometry(0.75, 5.2, 6);
      disposables.push(spireGeo);
      for (const cx of [18, 42, 68, 84]) {
        sampleAt(cx);
        for (const side of [-1, 1]) {
          const cMat = new THREE.MeshPhysicalMaterial({
            color: crystalCols[(cx + (side > 0 ? 1 : 0)) % crystalCols.length],
            emissive: new THREE.Color(crystalCols[(cx + (side > 0 ? 1 : 0)) % crystalCols.length]),
            emissiveIntensity: 0.45,
            roughness: 0.12,
            clearcoat: 1.0,
          });
          disposables.push(cMat);
          for (let s = 0; s < 3; s++) {
            const sp = new THREE.Mesh(spireGeo, cMat);
            const sc = 0.72 + s * 0.25;
            sp.scale.set(sc, sc, sc);
            sp.position.set(cx + (s - 1) * 1.1, tp.y + 2.1 * sc, tp.z + side * (halfWidth + 11.5 + s * 0.8));
            sp.rotation.set((s - 1) * 0.18, s * 0.9, side * 0.22);
            parent.add(sp);
          }
        }
      }
      break;
    }

    case 'gingerbread': {
      const gbWallA = createGingerbreadWallTexture(maxAnisotropy, '#9c5629');
      const gbWallB = createGingerbreadWallTexture(maxAnisotropy, '#7d411c');
      const stripeTex = createStripeTexture('#cc2432', '#fff8ee', maxAnisotropy, 1);
      const mintTex = createStripeTexture('#24a874', '#fff8ee', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 3);
      mintTex.repeat.set(1, 3);
      disposables.push(gbWallA, gbWallB, stripeTex, mintTex);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const hx = 4 + i * 8.1 + (rng(i * 2.1) - 0.5) * 1.8;
        sampleAt(hx);
        const hz = tp.z + side * (halfWidth + 9.4 + (i % 3) * 2.1);
        addGingerbreadBuilding(
          parent, hx, tp.y, hz, (side > 0 ? Math.PI : 0) + tp.yaw, 0.88 + (i % 3) * 0.14,
          i, i % 2 === 0 ? gbWallA : gbWallB, i % 3 === 0 ? mintTex : stripeTex, disposables, anim
        );
      }
      const s14 = sampleAt(14);
      addSignpost(parent, 14, s14.y, s14.z - halfWidth - 2.6, 0.35 + s14.yaw, 'BAKERY', '#9e471e', '#fff8ee', '#f5cb66', disposables);
      const s54 = sampleAt(54);
      addSignpost(parent, 54, s54.y, s54.z + halfWidth + 2.6, Math.PI - 0.35 + s54.yaw, 'SUGAR LN', '#c42436', '#fff8ee', '#fff0d6', disposables);

      const lolliColors = ['#e03545', '#27a86c', '#f5b82e', '#9254c4'];
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.5 });
      const marshMat = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.9 });
      disposables.push(stickMat, marshMat);
      for (let x = 3; x < TRACK_LENGTH; x += 7) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const roll = rng(x * 3 + side * 11);
          const zOff = halfWidth + 2.4 + roll * 2.8;
          if (roll < 0.36) {
            const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.0, 8), stickMat);
            stick.position.set(x, tp.y + 2.0, tp.z + side * zOff);
            const swirl = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.36, 20), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.18 }));
            swirl.rotation.x = Math.PI / 2;
            swirl.position.set(x, tp.y + 4.3, tp.z + side * zOff);
            anim.spinners.push({ obj: swirl, axis: 'y', speed: 0.9 + roll });
            disposables.push(stick.geometry, swirl.geometry, swirl.material as THREE.Material);
            parent.add(stick, swirl);
          } else if (roll < 0.68) {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.1, 12), marshMat);
            m.position.set(x, tp.y + 0.55, tp.z + side * zOff);
            disposables.push(m.geometry);
            parent.add(m);
          } else {
            const gm = new THREE.MeshPhysicalMaterial({ color: lolliColors[Math.floor(roll * 16) % lolliColors.length], roughness: 0.18, clearcoat: 0.9 });
            const gum = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), gm);
            gum.scale.set(1.2, 0.85, 1.2);
            gum.position.set(x, tp.y + 0.55, tp.z + side * zOff);
            disposables.push(gm, gum.geometry);
            parent.add(gum);
          }
        }
      }
      // Giant striped peppermint candy-cane archways spanning overhead across Gingerbread Lane
      const caneArchMat = new THREE.MeshPhysicalMaterial({ map: stripeTex, roughness: 0.2, clearcoat: 0.9 });
      const archRingGeo = new THREE.TorusGeometry(halfWidth + 1.4, 0.42, 12, 34, Math.PI);
      disposables.push(caneArchMat, archRingGeo);
      for (const gx of [24, 50, 76]) {
        const gp = sampleAt(gx);
        const cArch = new THREE.Mesh(archRingGeo, caneArchMat);
        cArch.position.set(gx, gp.y + 0.4, gp.z);
        cArch.rotation.y = Math.PI / 2 + gp.yaw;
        cArch.castShadow = true;
        parent.add(cArch);
      }

      addLanternRow(parent, theme, halfWidth + 0.5, 16, '#ffe5a8', '#fff8ee', disposables, anim);
      break;
    }

    case 'snowman': {
      const chaletTex = createCottageWallTexture('#5e402b', maxAnisotropy);
      const iceMat = new THREE.MeshPhysicalMaterial({ color: '#a8e2ff', roughness: 0.1, transparent: true, opacity: 0.8, clearcoat: 1.0, envMapIntensity: 1.6 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#e2eef8', roughness: 0.85 });
      disposables.push(chaletTex, iceMat, stoneMat);

      const c12 = sampleAt(12);
      addVillageCottage(parent, 12, c12.y, c12.z - halfWidth - 11.5, c12.yaw, 1.12, chaletTex, '#3a5575', disposables, anim);
      const c44 = sampleAt(44);
      addVillageCottage(parent, 44, c44.y, c44.z + halfWidth + 12.2, Math.PI + c44.yaw, 1.05, chaletTex, '#4c3424', disposables, anim);
      const c76 = sampleAt(76);
      addVillageCottage(parent, 76, c76.y, c76.z - halfWidth - 11, c76.yaw, 1.15, chaletTex, '#2b4a68', disposables, anim);

      const hats = ['#1d222b', '#c82832', '#1f7a4c', '#2864a8'];
      const scarves = ['#c82832', '#f0a630', '#2882c8', '#9c3fa8'];
      const bergGeo = createFacetedIcebergGeo(1.1, 4.4);
      disposables.push(bergGeo);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const sx = 5 + i * 7.8;
        sampleAt(sx);
        if (i % 2 === 0) {
          addSpectatorSnowman(parent, sx, tp.z + side * (halfWidth + 3.2), side > 0 ? -Math.PI / 2 : Math.PI / 2, hats[i % 4], scarves[i % 4], disposables, tp.y);
        } else {
          const spire = new THREE.Mesh(bergGeo, iceMat);
          spire.position.set(sx, tp.y + 2.1, tp.z + side * (halfWidth + 3.4));
          parent.add(spire);
        }
      }
      // Warm glowing low path bollards lining the groomed snow lane
      const bolPostGeo = new THREE.CylinderGeometry(0.14, 0.18, 1.05, 10);
      const bolGlowGeo = new THREE.SphereGeometry(0.22, 10, 8);
      const bolGlowMat = new THREE.MeshStandardMaterial({ color: '#ffd982', emissive: new THREE.Color('#ffaa38'), emissiveIntensity: 1.9, toneMapped: false });
      disposables.push(bolPostGeo, bolGlowGeo, bolGlowMat);
      for (let x = 8; x < TRACK_LENGTH; x += 10) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 1.05);
          const bp = new THREE.Mesh(bolPostGeo, stoneMat);
          bp.position.set(x, tp.y + 0.52, z);
          const bg = new THREE.Mesh(bolGlowGeo, bolGlowMat);
          bg.position.set(x, tp.y + 1.15, z);
          parent.add(bp, bg);
        }
      }

      const s22 = sampleAt(22);
      addSignpost(parent, 22, s22.y, s22.z - halfWidth - 2.6, 0.25 + s22.yaw, 'FROST WAY', '#1f4f82', '#ffffff', '#d8f0ff', disposables);
      addPineForest(parent, theme, halfWidth + 5, '#1e4e44', 60, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#d9f2ff', '#2a3748', disposables, anim);
      break;
    }

    case 'santa': {
      const redHouse = createCottageWallTexture('#7d1e28', maxAnisotropy, true);
      const creamHouse = createCottageWallTexture('#a89378', maxAnisotropy);
      const stripeTex = createStripeTexture('#c81d25', '#fff8ee', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 4);
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c44d', roughness: 0.16, metalness: 0.94, envMapIntensity: 1.6 });
      const boxMat = new THREE.MeshStandardMaterial({ color: '#c41e2e', roughness: 0.32, metalness: 0.28 });
      const mBoxGeo = makeRoundedBoxGeo(1.1, 1.6, 0.9, 0.1, 2);
      disposables.push(redHouse, creamHouse, stripeTex, goldMat, boxMat, mBoxGeo);

      const c10 = sampleAt(10);
      addVillageCottage(parent, 10, c10.y, c10.z - halfWidth - 11.5, c10.yaw, 1.18, redHouse, '#471219', disposables, anim, 6.8, 4.2);
      const c34 = sampleAt(34);
      addVillageCottage(parent, 34, c34.y, c34.z + halfWidth + 11.5, Math.PI + c34.yaw, 1.1, creamHouse, '#5e1a20', disposables, anim, 6.0, 3.8);
      const c60 = sampleAt(60);
      addVillageCottage(parent, 60, c60.y, c60.z - halfWidth - 11.8, c60.yaw, 1.2, redHouse, '#471219', disposables, anim, 7.0, 4.4);
      const c82 = sampleAt(82);
      addVillageCottage(parent, 82, c82.y, c82.z + halfWidth + 11.5, Math.PI + c82.yaw, 1.08, creamHouse, '#1b4730', disposables, anim, 6.2, 3.9);

      const s18 = sampleAt(18);
      addSignpost(parent, 18, s18.y, s18.z - halfWidth - 2.6, 0.3 + s18.yaw, 'NORTH POLE', '#a81c28', '#fff8ee', '#f5cb66', disposables);
      const s58 = sampleAt(58);
      addSignpost(parent, 58, s58.y, s58.z + halfWidth + 2.6, Math.PI - 0.3 + s58.yaw, 'TOY SHOP', '#1f6a40', '#fff8ee', '#f5cb66', disposables);

      for (let x = 8; x < TRACK_LENGTH; x += 14) {
        sampleAt(x);
        const yPole = tp.y;
        const zPoleBase = tp.z;
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.8, 12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.32 }));
          pole.position.set(x, yPole + 1.9, zPoleBase + side * (halfWidth + 1.8));
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), goldMat);
          orb.position.set(x, yPole + 4.0, zPoleBase + side * (halfWidth + 1.8));
          disposables.push(pole.geometry, pole.material as THREE.Material, orb.geometry);
          parent.add(pole, orb);

          const pNext = sampleAt(x + 6);
          if ((x + (side > 0 ? 7 : 0)) % 28 === 8) {
            const mBox = new THREE.Mesh(mBoxGeo, boxMat);
            mBox.position.set(x + 6, pNext.y + 1.1, pNext.z + side * (halfWidth + 3.8));
            const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12, 1, false, 0, Math.PI), boxMat);
            dome.rotation.z = Math.PI / 2;
            dome.rotation.y = Math.PI / 2;
            dome.position.set(x + 6, pNext.y + 1.9, pNext.z + side * (halfWidth + 3.8));
            disposables.push(dome.geometry);
            parent.add(mBox, dome);
          } else {
            addDecoratedTree(parent, x + 6, pNext.z + side * (halfWidth + 5.6), 1.15, disposables, anim, '#1a5236', true, true, pNext.y);
          }
        }
      }
      // Ornate golden & crimson North Pole archways framing Santa's village avenue
      const npArchGeo = new THREE.TorusGeometry(halfWidth + 1.6, 0.28, 10, 32, Math.PI);
      disposables.push(npArchGeo);
      for (const nx of [26, 68]) {
        const np = sampleAt(nx);
        const arch = new THREE.Mesh(npArchGeo, goldMat);
        arch.position.set(nx, np.y + 1.1, np.z);
        arch.rotation.y = Math.PI / 2 + np.yaw;
        parent.add(arch);
        for (let b = 1; b < 10; b++) {
          const ang = (b / 10) * Math.PI;
          const r = halfWidth + 1.6;
          pushBlinkBulb(anim, nx, np.y + 1.1 + Math.sin(ang) * r, np.z + Math.cos(ang) * r, b + nx);
        }
      }

      addPineForest(parent, theme, halfWidth + 9, '#194534', 44, disposables);
      addLanternRow(parent, theme, halfWidth + 0.5, 16, '#ffe49e', '#26201e', disposables, anim, true);
      break;
    }

    case 'sleigh': {
      const lodgeTex = createCottageWallTexture('#6e482b', maxAnisotropy);
      const standMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.85 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: '#c42434', roughness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5ca5a', roughness: 0.22, metalness: 0.88 });
      const flareMat = new THREE.MeshStandardMaterial({
        color: '#ffb84a',
        emissive: new THREE.Color('#ff7b1c'),
        emissiveIntensity: 1.8,
      });
      const flagGeo = makeRoundedBoxGeo(1.4, 0.9, 0.08, 0.03, 2);
      disposables.push(lodgeTex, standMat, bannerMat, goldMat, flareMat, flagGeo);
      anim.flickerMats.push({ mat: flareMat, base: 1.8, amp: 0.45, phase: 1.2, speed: 6.2 });

      const g24 = sampleAt(24);
      addGrandstand(parent, 24, g24.y, g24.z - halfWidth - 9.5, g24.yaw, 15, standMat, bannerMat, goldMat, disposables);
      const g64 = sampleAt(64);
      addGrandstand(parent, 64, g64.y, g64.z + halfWidth + 9.5, Math.PI + g64.yaw, 15, standMat, bannerMat, goldMat, disposables);

      for (let x = 8; x < TRACK_LENGTH; x += 10) {
        sampleAt(x);
        const yS = tp.y;
        const zS = tp.z;
        for (const side of [-1, 1]) {
          const slalom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 8), x % 20 === 8 ? bannerMat : goldMat);
          slalom.position.set(x, yS + 2.1, zS + side * (halfWidth + 1.2));
          slalom.rotation.x = side * -0.14;
          const flag = new THREE.Mesh(flagGeo, x % 20 === 8 ? bannerMat : goldMat);
          flag.position.set(x, yS + 3.6, zS + side * (halfWidth + 1.7));
          const pNext = sampleAt(x + 4.5);
          const flare = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), flareMat);
          flare.position.set(x + 4.5, pNext.y + 0.45, pNext.z + side * (halfWidth + 1.6));
          disposables.push(slalom.geometry, flare.geometry);
          parent.add(slalom, flag, flare);
        }
      }
      const c48 = sampleAt(48);
      addVillageCottage(parent, 48, c48.y, c48.z - halfWidth - 13, c48.yaw, 1.25, lodgeTex, '#473022', disposables, anim, 7.6, 4.2);
      const s14 = sampleAt(14);
      addSignpost(parent, 14, s14.y, s14.z + halfWidth + 2.8, Math.PI - 0.3 + s14.yaw, 'SUMMIT RUN', '#702648', '#fff5ea', '#f5cb66', disposables);
      addPineForest(parent, theme, halfWidth + 6, '#21424c', 54, disposables);
      break;
    }

    case 'caroler': {
      const brickA = createCottageWallTexture('#5e322e', maxAnisotropy, true);
      const brickB = createCottageWallTexture('#3a3e4d', maxAnisotropy, true);
      const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1f28', roughness: 0.38, metalness: 0.78 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#9ca6b8', roughness: 0.85 });
      disposables.push(brickA, brickB, ironMat, stoneMat);

      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const bx = 6 + i * 11.2;
        sampleAt(bx);
        addVillageCottage(parent, bx, tp.y, tp.z + side * (halfWidth + 10.2), (side > 0 ? Math.PI : 0) + tp.yaw, 1.05 + (i % 2) * 0.2, i % 2 === 0 ? brickA : brickB, '#242936', disposables, anim, 6.2, 4.2);
      }

      const gMid = sampleAt(TRACK_LENGTH * 0.5);
      const gz = new THREE.Group();
      gz.position.set(TRACK_LENGTH * 0.5, gMid.y, gMid.z - halfWidth - 6.8);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.9, 14), stoneMat);
      deck.position.y = 0.45;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.0, 14), ironMat);
      dome.position.y = 5.6;
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), new THREE.MeshStandardMaterial({ color: '#f5ca5a', metalness: 0.9, roughness: 0.18 }));
      spire.position.y = 7.4;
      anim.spinners.push({ obj: spire, axis: 'y', speed: 1.1 });
      disposables.push(deck.geometry, dome.geometry, spire.geometry, spire.material as THREE.Material);
      gz.add(deck, dome, spire);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.8, 8), ironMat);
        col.position.set(Math.cos(ang) * 3.4, 2.6, Math.sin(ang) * 3.4);
        disposables.push(col.geometry);
        gz.add(col);
      }
      parent.add(gz);
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, gMid.z - halfWidth - 6.8, 0.65, disposables, anim, '#1a5236', true, true, gMid.y);
      addPineForest(parent, theme, halfWidth + 14, '#1b3f36', 40, disposables);
      addLanternRow(parent, theme, halfWidth, 11, '#ffcf70', '#1c2029', disposables, anim, true);
      break;
    }

    case 'market': {
      const colors = [['#a8202c', '#faf4e8'], ['#1d6b42', '#faf4e8'], ['#264b7a', '#fff5de'], ['#8c561e', '#fff5de']];
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3b26', roughness: 0.88 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: '#ffefc2',
        emissive: new THREE.Color('#ffaa38'),
        emissiveIntensity: 1.5,
      });
      const barrelMat = new THREE.MeshStandardMaterial({ color: '#4a2e1a', roughness: 0.85 });
      const counterGeo = makeRoundedBoxGeo(5.6, 1.4, 2.6, 0.08, 2);
      const backGeo = makeRoundedBoxGeo(5.6, 3.8, 0.25, 0.05, 2);
      const roofGeo = makeRoundedBoxGeo(6.2, 0.28, 3.6, 0.06, 2);
      disposables.push(woodMat, glowMat, barrelMat, counterGeo, backGeo, roofGeo);
      anim.flickerMats.push({ mat: glowMat, base: 1.5, amp: 0.2, phase: 2.0, speed: 3.8 });

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + Math.floor(i / 2) * 14.5 + (side > 0 ? 3.5 : 0);
        sampleAt(x);
        const [a, b] = colors[i % colors.length];
        const awnTex = createStripeTexture(a, b, maxAnisotropy, 2);
        const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.62 });
        disposables.push(awnTex, awnMat);

        const stall = new THREE.Group();
        stall.position.set(x, tp.y, tp.z + side * (halfWidth + 4.8));
        stall.rotation.y = (side > 0 ? Math.PI : 0) + tp.yaw;
        const counter = new THREE.Mesh(counterGeo, woodMat);
        counter.position.y = 0.7;
        counter.castShadow = true;
        for (const px of [-2.55, 2.55]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 4.0, 8), woodMat);
          post.position.set(px, 2.0, 1.15);
          disposables.push(post.geometry);
          stall.add(post);
        }
        const back = new THREE.Mesh(backGeo, woodMat);
        back.position.set(0, 1.9, -1.2);
        const roof = new THREE.Mesh(roofGeo, awnMat);
        roof.position.set(0, 4.1, 0.1);
        roof.rotation.x = 0.22;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), glowMat);
        lamp.position.set(0, 3.25, 0.55);
        disposables.push(lamp.geometry);
        stall.add(counter, back, roof, lamp);
        parent.add(stall);

        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.3, 12), barrelMat);
        barrel.position.set(x + 3.8, tp.y + 0.65, tp.z + side * (halfWidth + 2.7));
        disposables.push(barrel.geometry);
        parent.add(barrel);
      }

      const pMid = sampleAt(TRACK_LENGTH * 0.5);
      const pyr = new THREE.Group();
      pyr.position.set(TRACK_LENGTH * 0.5, pMid.y, pMid.z - halfWidth - 11.2);
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.2, 14), woodMat);
      pBase.position.y = 0.6;
      const pTier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.0, 14), new THREE.MeshStandardMaterial({ color: '#b82434', roughness: 0.5 }));
      pTier1.position.y = 2.4;
      const pTier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 2.0, 14), new THREE.MeshStandardMaterial({ color: '#1f7a4c', roughness: 0.5 }));
      pTier2.position.y = 4.6;
      const blades = new THREE.Group();
      blades.position.y = 6.8;
      const bGeo = makeRoundedBoxGeo(5.6, 0.16, 0.9, 0.06, 2);
      for (let i = 0; i < 3; i++) {
        const bl = new THREE.Mesh(bGeo, woodMat);
        bl.rotation.y = (i * Math.PI) / 3;
        blades.add(bl);
      }
      anim.spinners.push({ obj: pTier1, axis: 'y', speed: 0.45 });
      anim.spinners.push({ obj: pTier2, axis: 'y', speed: -0.6 });
      anim.spinners.push({ obj: blades, axis: 'y', speed: 1.4 });
      disposables.push(pBase.geometry, pTier1.geometry, pTier1.material as THREE.Material, pTier2.geometry, pTier2.material as THREE.Material, bGeo);
      pyr.add(pBase, pTier1, pTier2, blades);
      parent.add(pyr);

      addDecoratedTree(parent, TRACK_LENGTH * 0.5, pMid.z + halfWidth + 11.5, 1.85, disposables, anim, '#1a5236', true, true, pMid.y);
      const t22 = sampleAt(22);
      addDecoratedTree(parent, 22, t22.z - halfWidth - 11.5, 1.45, disposables, anim, '#1a5236', true, true, t22.y);
      const s12 = sampleAt(12);
      addSignpost(parent, 12, s12.y, s12.z - halfWidth - 2.6, 0.3 + s12.yaw, 'COCOA DASH', '#d90429', '#fff8ee', '#ffd230', disposables);
      addLanternRow(parent, theme, halfWidth, 12, '#ffd888', '#2a2220', disposables, anim, true);
      break;
    }

    case 'gifts': {
      const giftColors = [['#c82d38', '#f7d560'], ['#1f7a4c', '#fff4d6'], ['#2864a8', '#f7d560'], ['#8c3fb5', '#f5c2d8'], ['#d99622', '#fff8ee']];
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f7d560', roughness: 0.18, metalness: 0.88, envMapIntensity: 1.5 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#c82330', roughness: 0.34 });
      const blackMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.45 });
      disposables.push(goldMat, redMat, blackMat);

      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 5 + i * 6.5;
        sampleAt(x);
        const [pCol, sCol] = giftColors[i % giftColors.length];
        const wrapTex = createGiftWrapTexture(pCol, sCol, i);
        const boxMat = new THREE.MeshPhysicalMaterial({ map: wrapTex, roughness: 0.2, clearcoat: 0.85, envMapIntensity: 1.4 });
        disposables.push(wrapTex, boxMat);

        if (i % 4 === 1) {
          const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 12), blackMat);
          legs.position.set(x, tp.y + 1.1, tp.z + side * (halfWidth + 3.2));
          const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 2.4, 14), redMat);
          coat.position.set(x, tp.y + 3.2, tp.z + side * (halfWidth + 3.2));
          coat.castShadow = true;
          const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.5, 14), blackMat);
          hat.position.set(x, tp.y + 5.4, tp.z + side * (halfWidth + 3.2));
          const headMat = new THREE.MeshStandardMaterial({ color: '#f2c7a5', roughness: 0.6 });
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), headMat);
          head.position.set(x, tp.y + 4.5, tp.z + side * (halfWidth + 3.2));
          disposables.push(legs.geometry, coat.geometry, hat.geometry, head.geometry, headMat);
          parent.add(legs, coat, hat, head);
        } else {
          const s = 1.6 + rng(i * 3.3) * 1.1;
          const b1 = new THREE.Mesh(makeRoundedBoxGeo(s, s * 0.9, s, 0.1, 2), boxMat);
          b1.position.set(x, tp.y + s * 0.45, tp.z + side * (halfWidth + 3.6));
          b1.rotation.y = rng(i) * 0.9;
          b1.castShadow = true;
          const rib = new THREE.Mesh(makeRoundedBoxGeo(s + 0.08, s * 0.95, 0.25, 0.05, 2), goldMat);
          rib.position.copy(b1.position);
          rib.rotation.y = b1.rotation.y;
          const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(s * 0.2, 0.06, 28, 6), goldMat);
          bow.position.set(x, tp.y + s * 0.98, tp.z + side * (halfWidth + 3.6));
          disposables.push(b1.geometry, rib.geometry, bow.geometry);
          parent.add(b1, rib, bow);
        }
      }
      // Vaulted timber & stone workshop archways + hanging warm crystal chandeliers overhead
      const vaultMat = new THREE.MeshStandardMaterial({ color: '#4d3120', roughness: 0.8 });
      const crystalMat = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: new THREE.Color('#ffbd42'), emissiveIntensity: 1.9, toneMapped: false });
      const vaultArchGeo = new THREE.TorusGeometry(halfWidth + 2.2, 0.42, 10, 32, Math.PI);
      const chainGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.0, 6);
      const chRingGeo = new THREE.TorusGeometry(1.15, 0.09, 8, 18);
      chRingGeo.rotateX(Math.PI / 2);
      const chGemGeo = new THREE.OctahedronGeometry(0.26, 0);
      disposables.push(vaultMat, crystalMat, vaultArchGeo, chainGeo, chRingGeo, chGemGeo);
      for (const gx of [16, 42, 68]) {
        const gp = sampleAt(gx);
        const vault = new THREE.Mesh(vaultArchGeo, vaultMat);
        vault.position.set(gx, gp.y + 1.2, gp.z);
        vault.rotation.y = Math.PI / 2 + gp.yaw;
        const chY = gp.y + 1.2 + (halfWidth + 2.2) - 1.8;
        const chain = new THREE.Mesh(chainGeo, goldMat);
        chain.position.set(gx, chY + 1.0, gp.z);
        const ring = new THREE.Mesh(chRingGeo, goldMat);
        ring.position.set(gx, chY, gp.z);
        const gem = new THREE.Mesh(chGemGeo, crystalMat);
        gem.position.set(gx, chY - 0.15, gp.z);
        anim.spinners.push({ obj: ring, axis: 'y', speed: 0.65 });
        parent.add(vault, chain, ring, gem);
      }

      const gm = sampleAt(TRACK_LENGTH * 0.5);
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, gm.z - halfWidth - 11, 1.6, disposables, anim, '#1a5236', true, true, gm.y);
      addPineForest(parent, theme, halfWidth + 10, '#2a2252', 36, disposables);
      const s18 = sampleAt(18);
      addSignpost(parent, 18, s18.y, s18.z - halfWidth - 2.6, 0.35 + s18.yaw, 'GIFT HALL', '#7b2248', '#fff8ee', '#f5cb66', disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe5a8', '#3c2552', disposables, anim);
      break;
    }

    case 'candy': {
      const stripeTex = createStripeTexture('#d42436', '#fff8ee', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 3);
      const poleMat = new THREE.MeshPhysicalMaterial({ map: stripeTex, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.45 });
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fffaf4', roughness: 0.92, metalness: 0.0 }); // Matte rolled paper stick
      const sweetColors = ['#ff3b78', '#22c997', '#ffc83d', '#9b5de5', '#ff6f3c'];
      const discGeo = new THREE.CylinderGeometry(1.38, 1.38, 0.3, 28);
      discGeo.rotateX(Math.PI / 2);
      const rimGeo = new THREE.TorusGeometry(1.36, 0.16, 12, 28);
      const stickGeo = new THREE.CylinderGeometry(0.11, 0.12, 4.1, 10);
      const candyRimMat = new THREE.MeshPhysicalMaterial({ color: '#fff8f2', roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.5 });
      disposables.push(stripeTex, poleMat, stickMat, discGeo, rimGeo, stickGeo, candyRimMat);

      for (let i = 0; i < 16; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 4 + i * 5.8;
        sampleAt(x);
        // Keep the near-side starting camera sightline clear of oversized props blocking racers 8-12
        const nearStartClear = side > 0 && x < 24;
        const propZ = tp.z + side * (halfWidth + (nearStartClear ? 7.8 : 3.2));
        if (i % 3 === 0) {
          const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.2, 14), poleMat);
          cane.position.set(x, tp.y + 2.6, tp.z + side * (halfWidth + (nearStartClear ? 6.8 : 2.4)));
          cane.castShadow = true;
          const hook = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 12, 18, Math.PI), poleMat);
          hook.position.set(x + 0.95, tp.y + 5.2, cane.position.z);
          disposables.push(cane.geometry, hook.geometry);
          parent.add(cane, hook);
        } else if (i % 3 === 1) {
          // Real glossy hard-candy spiral swirl lollipop on matte paper stick
          const col = sweetColors[i % sweetColors.length];
          const swirlTex = createLollipopSwirlTexture(col, '#fff9f2', maxAnisotropy);
          const popMat = new THREE.MeshPhysicalMaterial({
            map: swirlTex,
            roughness: 0.12,
            metalness: 0.02,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            iridescence: 0.24,
            iridescenceIOR: 1.4,
            envMapIntensity: 1.55,
          });
          disposables.push(popMat);
          const popGroup = new THREE.Group();
          popGroup.position.set(x, tp.y, propZ + side * 1.4);
          popGroup.rotation.y = side > 0 ? 0.22 : -0.22;
          const stick = new THREE.Mesh(stickGeo, stickMat);
          stick.position.y = 2.05;
          stick.castShadow = true;
          const disc = new THREE.Mesh(discGeo, popMat);
          disc.position.y = 4.55;
          disc.castShadow = true;
          const rim = new THREE.Mesh(rimGeo, candyRimMat);
          rim.position.y = 4.55;
          popGroup.add(stick, disc, rim);
          anim.bobbers.push({ obj: disc, baseY: 4.55, amp: 0.08, speed: 1.6, phase: i });
          anim.spinners.push({ obj: disc, axis: 'z', speed: side * 0.45 });
          parent.add(popGroup);
        } else {
          // Delicate Parisian macaron with matte almond shell & fluffy buttercream filling
          const mCol = sweetColors[(i + 2) % sweetColors.length];
          const shellMat = new THREE.MeshStandardMaterial({ color: mCol, roughness: 0.72, metalness: 0.0 });
          const creamMat = new THREE.MeshStandardMaterial({ color: '#fff9f0', roughness: 0.88, metalness: 0.0 });
          const shellGeo = new THREE.SphereGeometry(1.12, 20, 14);
          shellGeo.scale(1.0, 0.4, 1.0);
          const cream = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.34, 20), creamMat);
          cream.position.set(x, tp.y + 0.56, propZ + side * 0.6);
          const bot = new THREE.Mesh(shellGeo, shellMat);
          bot.position.set(x, tp.y + 0.32, cream.position.z);
          const top = bot.clone();
          top.position.y = tp.y + 0.82;
          disposables.push(shellMat, creamMat, shellGeo, cream.geometry);
          parent.add(bot, cream, top);
        }
      }
      const s28 = sampleAt(28);
      addSignpost(parent, 28, s28.y, s28.z - halfWidth - 2.6, 0.3 + s28.yaw, 'MINT PARK', '#d22a40', '#fff8f5', '#fff8f5', disposables);
      addLanternRow(parent, theme, halfWidth, 16, '#ffe5a8', '#fff8f0', disposables, anim);
      break;
    }

    case 'elf': {
      const woodTex = createCottageWallTexture('#6e4425', maxAnisotropy);
      const wrapColors = [['#d92e3a', '#ffd230'], ['#268a52', '#fff8ee'], ['#2f6aa6', '#ffd230'], ['#e8b638', '#c41e2e']];
      disposables.push(woodTex);

      const e14 = sampleAt(14);
      addVillageCottage(parent, 14, e14.y, e14.z - halfWidth - 10.5, e14.yaw, 1.08, woodTex, '#1f6a42', disposables, anim);
      const e46 = sampleAt(46);
      addVillageCottage(parent, 46, e46.y, e46.z + halfWidth + 10.5, Math.PI + e46.yaw, 1.12, woodTex, '#a82230', disposables, anim);
      const e78 = sampleAt(78);
      addVillageCottage(parent, 78, e78.y, e78.z - halfWidth - 10.5, e78.yaw, 1.05, woodTex, '#1f6a42', disposables, anim);

      const goldRibbon = new THREE.MeshStandardMaterial({ color: '#ffd454', roughness: 0.2, metalness: 0.85 });
      disposables.push(goldRibbon);
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.6;
        sampleAt(x);
        const s = 1.2 + (i % 3) * 0.28;
        const [wc, sc] = wrapColors[i % wrapColors.length];
        const wTex = createGiftWrapTexture(wc, sc, i);
        const bMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.38 });
        const toy = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.65, s * 0.65, s, 14), bMat);
        toy.position.set(x, tp.y + s * 0.5, tp.z + side * (halfWidth + 2.8));
        toy.castShadow = true;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(s * 0.66, 0.08, 8, 16), goldRibbon);
        rim.rotation.x = Math.PI / 2;
        rim.position.set(x, tp.y + s * 0.92, tp.z + side * (halfWidth + 2.8));
        disposables.push(wTex, bMat, toy.geometry, rim.geometry);
        parent.add(toy, rim);
      }
      // Evergreen holly-garland archways spanning over the Elf Toy Workshop lane
      const garlandArchMat = new THREE.MeshStandardMaterial({ color: '#1b5e3b', roughness: 0.82 });
      const garlandArchGeo = new THREE.TorusGeometry(halfWidth + 1.5, 0.36, 10, 32, Math.PI);
      disposables.push(garlandArchMat, garlandArchGeo);
      for (const ex of [22, 54, 78]) {
        const ep = sampleAt(ex);
        const gArch = new THREE.Mesh(garlandArchGeo, garlandArchMat);
        gArch.position.set(ex, ep.y + 0.8, ep.z);
        gArch.rotation.y = Math.PI / 2 + ep.yaw;
        parent.add(gArch);
        for (let b = 1; b < 9; b++) {
          const ang = (b / 9) * Math.PI;
          const r = halfWidth + 1.5;
          pushBlinkBulb(anim, ex, ep.y + 0.8 + Math.sin(ang) * r, ep.z + Math.cos(ang) * r, b + ex);
        }
      }

      const s30 = sampleAt(30);
      addSignpost(parent, 30, s30.y, s30.z - halfWidth - 2.6, 0.3 + s30.yaw, 'WORKSHOP', '#1e7044', '#fff8ee', '#f5cb66', disposables);
      const s62 = sampleAt(62);
      addSignpost(parent, 62, s62.y, s62.z + halfWidth + 2.6, Math.PI - 0.3 + s62.yaw, 'TOYS', '#a82230', '#fff8ee', '#f5cb66', disposables);
      addPineForest(parent, theme, halfWidth + 6, '#1a4c3e', 52, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe59c', '#3d281a', disposables, anim);
      break;
    }

    case 'reindeer': {
      addPineForest(parent, theme, halfWidth, '#1a3f3a', 72, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#7af5d8', '#2a333c', disposables, anim);

      const iceMat = new THREE.MeshPhysicalMaterial({ color: '#9de5ff', roughness: 0.08, transparent: true, opacity: 0.8, metalness: 0.18, clearcoat: 1.0, envMapIntensity: 1.6 });
      const fireMat = new THREE.MeshStandardMaterial({ color: '#ffcf66', emissive: new THREE.Color('#ff6a1a'), emissiveIntensity: 2.0 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#394656', roughness: 0.8 });
      disposables.push(iceMat, fireMat, stoneMat);
      anim.flickerMats.push({ mat: fireMat, base: 2.0, amp: 0.55, phase: 0, speed: 7.5 });

      const spireGeo = createFacetedIcebergGeo(1.4, 6.2);
      const brazierGeo = new THREE.CylinderGeometry(0.65, 0.4, 0.7, 10);
      disposables.push(spireGeo, brazierGeo);

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 8.8;
        sampleAt(x);
        if (i % 2 === 0) {
          const spire = new THREE.Mesh(spireGeo, iceMat);
          spire.position.set(x, tp.y + 2.8, tp.z + side * (halfWidth + 4.4));
          spire.rotation.z = (rng(i) - 0.5) * 0.22;
          parent.add(spire);
        } else {
          const bowl = new THREE.Mesh(brazierGeo, stoneMat);
          bowl.position.set(x, tp.y + 0.35, tp.z + side * (halfWidth + 3.2));
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 8), fireMat);
          flame.position.set(x, tp.y + 1.15, tp.z + side * (halfWidth + 3.2));
          disposables.push(flame.geometry);
          parent.add(bowl, flame);
        }
      }
      const auroraColors = ['#3be3b8', '#4d9ee8', '#a06be8'];
      for (let i = 0; i < 3; i++) {
        const aGeo = new THREE.PlaneGeometry(165, 28, 40, 8);
        const pos = aGeo.attributes.position as THREE.BufferAttribute;
        for (let v = 0; v < pos.count; v++) {
          pos.setZ(v, Math.sin(pos.getX(v) * 0.052 + i * 1.8) * 15);
        }
        aGeo.computeVertexNormals();
        const aMat = createAuroraMaterial(auroraColors[i], 0.42);
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        const baseZ = -halfWidth - 36 - i * 8;
        ribbon.position.set(TRACK_LENGTH * 0.5, 34 + i * 7, baseZ);
        ribbon.rotation.x = 0.22;
        anim.auroraCurtains.push({ mesh: ribbon, baseOpacity: 0.42, phase: i * 1.7, baseZ });
        parent.add(ribbon);
      }
      break;
    }

    case 'tree': {
      const palette = ['#1b5438', '#226650', '#184232', '#2b6b58'];
      const orbColors = ['#e03545', '#f5cb52', '#3896d4', '#e868a6'];
      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 5 + i * 6.4;
        sampleAt(x);
        addDecoratedTree(parent, x, tp.z + side * (halfWidth + 3.6 + (i % 2) * 2.4), 0.92 + (i % 3) * 0.26, disposables, anim, palette[i % palette.length], true, true, tp.y);

        if (i % 2 === 1) {
          const om = new THREE.MeshPhysicalMaterial({ color: orbColors[i % orbColors.length], roughness: 0.1, metalness: 0.88, clearcoat: 1.0, envMapIntensity: 1.6 });
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), om);
          const oNext = sampleAt(x + 2.8);
          orb.position.set(x + 2.8, oNext.y + 0.82, oNext.z + side * (halfWidth + 2.2));
          orb.castShadow = true;
          disposables.push(om, orb.geometry);
          parent.add(orb);
        }
      }
      const tm = sampleAt(TRACK_LENGTH * 0.5);
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, tm.z - halfWidth - 13, 2.15, disposables, anim, '#1a5a3a', true, true, tm.y);
      addPineForest(parent, theme, halfWidth + 8, '#184032', 58, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffdf88', '#2a3830', disposables, anim);
      break;
    }

    case 'nutcracker': {
      // Royal Nutcracker Palace Courtyard: crimson velvet banners, gilded arches, giant toy drums, marble columns & twinkling pines
      const marbleMat = new THREE.MeshPhysicalMaterial({ color: '#efe9df', roughness: 0.28, metalness: 0.08, clearcoat: 0.35 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.2, metalness: 0.9, envMapIntensity: 1.6 });
      const crimsonMat = new THREE.MeshStandardMaterial({ color: '#9c1028', roughness: 0.68, metalness: 0.08 });
      const royalBlueMat = new THREE.MeshStandardMaterial({ color: '#1b2b59', roughness: 0.58, metalness: 0.15 });
      const drumSkinMat = new THREE.MeshStandardMaterial({ color: '#faf4e6', roughness: 0.78 });
      const wallTex = createCottageWallTexture('#dce4f0', maxAnisotropy, true);
      disposables.push(marbleMat, goldMat, crimsonMat, royalBlueMat, drumSkinMat, wallTex);

      // Ornate gilded palace arches framing the velvet runway
      for (const ax of [26, 52, 78]) {
        sampleAt(ax);
        const archGrp = new THREE.Group();
        archGrp.position.set(ax, tp.y, tp.z);
        archGrp.rotation.y = tp.yaw;
        const archSpan = halfWidth + 2.4;
        const archGeo = new THREE.TorusGeometry(archSpan, 0.58, 12, 32, Math.PI);
        const trimGeo = new THREE.TorusGeometry(archSpan + 0.42, 0.16, 10, 32, Math.PI);
        const colGeo = new THREE.CylinderGeometry(0.62, 0.74, 5.2, 16);
        const capGeo = new THREE.CylinderGeometry(0.92, 0.64, 0.45, 16);
        const baseGeo = new THREE.CylinderGeometry(0.86, 0.96, 0.55, 16);
        disposables.push(archGeo, trimGeo, colGeo, capGeo, baseGeo);

        const arch = new THREE.Mesh(archGeo, marbleMat);
        arch.position.y = 4.6;
        const trim = new THREE.Mesh(trimGeo, goldMat);
        trim.position.y = 4.6;
        archGrp.add(arch, trim);

        // Hanging central gilded crown ornament
        const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 1), goldMat);
        crown.position.set(0, 4.6 + archSpan - 0.95, 0);
        disposables.push(crown.geometry);
        archGrp.add(crown);
        anim.spinners.push({ obj: crown, axis: 'y', speed: 0.9 });

        for (const s of [-1, 1]) {
          const col = new THREE.Mesh(colGeo, marbleMat);
          col.position.set(0, 2.6, s * archSpan);
          col.castShadow = true;
          const cap = new THREE.Mesh(capGeo, goldMat);
          cap.position.set(0, 5.1, s * archSpan);
          const base = new THREE.Mesh(baseGeo, goldMat);
          base.position.set(0, 0.27, s * archSpan);
          archGrp.add(col, cap, base);
          pushBlinkBulb(anim, ax, tp.y + 5.65, tp.z + s * archSpan, ax + s);
        }
        parent.add(archGrp);
      }

      // Giant painted royal toy drums lining both sides of the courtyard
      const drumGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.4, 24);
      const drumTopGeo = new THREE.CylinderGeometry(1.16, 1.16, 0.12, 24);
      const hoopGeo = new THREE.TorusGeometry(1.17, 0.08, 10, 24);
      hoopGeo.rotateX(Math.PI / 2);
      disposables.push(drumGeo, drumTopGeo, hoopGeo);
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const dx = 8 + i * 10.5;
        sampleAt(dx);
        const dz = tp.z + side * (halfWidth + 3.2);
        const drum = new THREE.Group();
        drum.position.set(dx, tp.y, dz);
        const body = new THREE.Mesh(drumGeo, i % 3 === 0 ? royalBlueMat : crimsonMat);
        body.position.y = 0.7;
        body.castShadow = true;
        const head = new THREE.Mesh(drumTopGeo, drumSkinMat);
        head.position.y = 1.4;
        const topHoop = new THREE.Mesh(hoopGeo, goldMat);
        topHoop.position.y = 1.38;
        const botHoop = new THREE.Mesh(hoopGeo, goldMat);
        botHoop.position.y = 0.08;
        drum.add(body, head, topHoop, botHoop);
        parent.add(drum);

        if (i % 2 === 0) {
          addDecoratedTree(parent, dx + 4.4, dz + side * 2.2, 1.18 + (i % 3) * 0.18, disposables, anim, '#164d36', true, true, tp.y);
        }
      }

      // Grand royal palace facade cottages across the background
      for (const px of [14, 46, 78]) {
        sampleAt(px);
        addVillageCottage(parent, px, tp.y, tp.z - halfWidth - 13.5, tp.yaw, 1.45, wallTex, '#222e54', disposables, anim, 9.2, 4.6);
      }
      const sp10 = sampleAt(10);
      addSignpost(parent, 10, sp10.y, sp10.z + halfWidth + 2.8, Math.PI - 0.35 + sp10.yaw, 'ROYAL COURT', '#8d1026', '#fff8ee', '#f5cb5c', disposables);
      addPineForest(parent, theme, halfWidth + 10, '#194538', 50, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe088', '#2a2029', disposables, anim);
      break;
    }

    case 'train':
    default: {
      // 'train' Railway Express
      const stationTex = createCottageWallTexture('#7a3228', maxAnisotropy, true);
      const signalMat = new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.38, metalness: 0.72 });
      const greenGlow = new THREE.MeshStandardMaterial({ color: '#4aff96', emissive: new THREE.Color('#19c462'), emissiveIntensity: 1.7 });
      const amberGlow = new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: new THREE.Color('#e69a1a'), emissiveIntensity: 1.45 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.9 });
      disposables.push(stationTex, signalMat, greenGlow, amberGlow, woodMat);
      anim.flickerMats.push({ mat: greenGlow, base: 1.7, amp: 0.35, phase: 0.3, speed: 2.2 });
      anim.flickerMats.push({ mat: amberGlow, base: 1.4, amp: 0.3, phase: 1.6, speed: 1.6 });

      const st22 = sampleAt(22);
      addVillageCottage(parent, 22, st22.y, st22.z - halfWidth - 10.5, st22.yaw, 1.25, stationTex, '#2b3545', disposables, anim, 8.8, 4.2);
      const st70 = sampleAt(70);
      addVillageCottage(parent, 70, st70.y, st70.z + halfWidth + 10.5, Math.PI + st70.yaw, 1.15, stationTex, '#2b3545', disposables, anim, 7.6, 4.0);

      const wt48 = sampleAt(48);
      const wt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 16), woodMat);
      wt.position.set(48, wt48.y + 5.2, wt48.z - halfWidth - 9.2);
      const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.0, 16), signalMat);
      wtRoof.position.set(48, wt48.y + 7.8, wt48.z - halfWidth - 9.2);
      const wtLegs = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.6, 8), signalMat);
      wtLegs.position.set(48, wt48.y + 1.8, wt48.z - halfWidth - 9.2);
      disposables.push(wt.geometry, wtRoof.geometry, wtLegs.geometry);
      parent.add(wt, wtRoof, wtLegs);

      // Dual-aspect railway signal masts + crossbars along the line
      for (let x = 12; x < TRACK_LENGTH; x += 22) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.8, 8), signalMat);
          pole.position.set(x, tp.y + 2.4, tp.z + side * (halfWidth + 1.8));
          const housing = new THREE.Mesh(makeRoundedBoxGeo(0.42, 0.96, 0.36, 0.06, 2), signalMat);
          housing.position.set(x, tp.y + 4.25, tp.z + side * (halfWidth + 1.8));
          const topLight = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), greenGlow);
          topLight.position.set(x - 0.18, tp.y + 4.46, tp.z + side * (halfWidth + 1.8));
          const lowLight = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), amberGlow);
          lowLight.position.set(x - 0.18, tp.y + 4.02, tp.z + side * (halfWidth + 1.8));
          disposables.push(pole.geometry, housing.geometry, topLight.geometry, lowLight.geometry);
          parent.add(pole, housing, topLight, lowLight);
        }
      }
      // Curved stone alpine viaduct arch bridge sweeping across the winter valley backdrop
      const viaductStoneMat = new THREE.MeshStandardMaterial({ color: '#6b7585', roughness: 0.88 });
      const vDeckGeo = makeRoundedBoxGeo(66, 1.35, 3.4, 0.14, 2);
      const vPierGeo = new THREE.CylinderGeometry(1.1, 1.35, 11.5, 12);
      const vArchGeo = new THREE.TorusGeometry(4.2, 0.65, 10, 20, Math.PI);
      disposables.push(viaductStoneMat, vDeckGeo, vPierGeo, vArchGeo);
      const vp = sampleAt(48);
      const viaduct = new THREE.Group();
      viaduct.position.set(48, vp.y + 8.5, vp.z - halfWidth - 26);
      const deck = new THREE.Mesh(vDeckGeo, viaductStoneMat);
      deck.position.y = 5.4;
      viaduct.add(deck);
      for (let i = -3; i <= 3; i++) {
        const pier = new THREE.Mesh(vPierGeo, viaductStoneMat);
        pier.position.set(i * 9.5, 0, 0);
        viaduct.add(pier);
        if (i < 3) {
          const arch = new THREE.Mesh(vArchGeo, viaductStoneMat);
          arch.position.set(i * 9.5 + 4.75, 1.1, 0);
          viaduct.add(arch);
        }
      }
      parent.add(viaduct);

      const s16 = sampleAt(16);
      addSignpost(parent, 16, s16.y, s16.z + halfWidth + 2.6, Math.PI - 0.3 + s16.yaw, 'ST. NICHOLAS', '#204d7a', '#fff8ee', '#f2c45a', disposables);
      addPineForest(parent, theme, halfWidth + 5, '#214a3e', 58, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe088', '#282d38', disposables, anim);
      break;
    }
  }
}

const SKY_PALETTES: Record<RaceThemeId, { day: [string, string, string]; night: [string, string, string] }> = {
  polarbear: { day: ['#0c74bc', '#b6ecff', '#def5ff'], night: ['#030c1f', '#103760', '#4da4d6'] },
  penguin: { day: ['#0b82cf', '#bceeff', '#d0f1ff'], night: ['#041028', '#0e3660', '#4a93c4'] },
  snowman: { day: ['#197dd6', '#d2ecff', '#eaf7ff'], night: ['#0a1632', '#1d3c6d', '#7da8d6'] },
  gingerbread: { day: ['#2a88d6', '#ffd6ad', '#e8aa72'], night: ['#1a0d1e', '#48213a', '#8c5332'] },
  santa: { day: ['#1870ba', '#bce3ff', '#deeffe'], night: ['#091226', '#1c2f54', '#6d8cb8'] },
  sleigh: { day: ['#1a78c9', '#ffd9e5', '#f2d0da'], night: ['#0c122a', '#262752', '#75678c'] },
  caroler: { day: ['#2074ba', '#d2e6fa', '#c9d9ed'], night: ['#090e1d', '#1c2944', '#4e6285'] },
  turkey: { day: ['#197ad4', '#cfeaff', '#e6f4ff'], night: ['#0a1428', '#1e355a', '#6a8cb8'] },
  gifts: { day: ['#2c7ad1', '#ead0ff', '#c59fe3'], night: ['#120828', '#2d164c', '#613c8a'] },
  candy: { day: ['#2c9de8', '#ffdcef', '#f9b5cf'], night: ['#1c0b26', '#42194d', '#8e466f'] },
  tree: { day: ['#157a59', '#b6f2dc', '#61ba90'], night: ['#051815', '#123d32', '#2d6e55'] },
  cake: { day: ['#2b9be8', '#ffe6f3', '#f7b2d4'], night: ['#1b0c24', '#421a46', '#87446d'] },
  train: { day: ['#1d78c4', '#cae6fc', '#abd2f2'], night: ['#081022', '#172c4e', '#5a7aa6'] },
  market: { day: ['#257cc6', '#ffe8d2', '#cfaaa0'], night: ['#130e17', '#35222a', '#6d4946'] },
  nutcracker: { day: ['#1e66b8', '#f5dff0', '#b8c4e0'], night: ['#090f2b', '#441a3e', '#5a4475'] },
  elf: { day: ['#17917a', '#baf9e8', '#75cdb4'], night: ['#061b1c', '#134444', '#357d72'] },
  donkey: { day: ['#1584d8', '#ffe8bd', '#dc7d3b'], night: ['#1e0e18', '#4c1e2a', '#824322'] },
  reindeer: { day: ['#1078c9', '#baedff', '#8cd4f4'], night: ['#03091b', '#0d284f', '#4079aa'] },
  unicorn: { day: ['#1c9ce8', '#ffe0f6', '#7ee691'], night: ['#14082b', '#2f1559', '#377356'] },
  duck: { day: ['#0f8de2', '#c8f4ff', '#4eba54'], night: ['#081930', '#153a5e', '#225c36'] },
  car: { day: ['#1d84ce', '#caeaff', '#2a6c44'], night: ['#070d19', '#141f36', '#173e27'] },
};

/** Resolve Auto from the device clock; explicit modes always take precedence. */
export function isNightForLightingMode(mode: LightingMode, now = new Date()): boolean {
  if (mode === 'day') return false;
  if (mode === 'night') return true;
  const hour = now.getHours();
  return hour < 6 || hour >= 19;
}

export function buildRaceWorld(
  scene: THREE.Scene,
  event: RaceEventDef,
  laneCount: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  lightingMode: LightingMode = 'auto',
  qualityTier: Exclude<QualityTier, 'auto'> = 'high',
  isSmallScreen = false
): WorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const anim = makeAnimators(disposables, event.id);
  const group = new THREE.Group();
  scene.add(group);

  const resolvedTier: Exclude<QualityTier, 'auto'> = isSoftwareGl ? 'performance' : qualityTier;
  const enableShadows = !isSoftwareGl && resolvedTier !== 'performance';
  // Keep the balanced tier mobile-safe: 1024² shadows avoid a costly 1536² atlas
  // (more than twice the texels) on mid-range phones. High desktop remains 2048².
  const shadowSize = resolvedTier === 'high' ? 2048 : 1024;

  const trackHalfWidth = computeTrackHalfWidth(laneCount);
  // Auto follows the device's actual local clock: daytime 06:00–18:59, night 19:00–05:59.
  // Explicit Day/Night always overrides the clock, regardless of event theme.
  const isNight = isNightForLightingMode(lightingMode);
  const [skyTopHex, skyHorizonHex, groundBounceHex] = SKY_PALETTES[event.id][isNight ? 'night' : 'day'];

  // Ultra-subtle horizon-matched aerial perspective keeps foreground & midground crystal clear with zero haze
  scene.fog = new THREE.FogExp2(skyHorizonHex, isNight ? 0.00105 : 0.0009);
  scene.background = new THREE.Color(skyHorizonHex);

  const skyTex = createSkyDomeTexture(skyTopHex, skyHorizonHex, isNight);
  const skyGeo = new THREE.SphereGeometry(360, resolvedTier === 'performance' ? 28 : 44, resolvedTier === 'performance' ? 16 : 24);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  disposables.push(skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(TRACK_LENGTH * 0.5, 0, 0);
  group.add(skyDome);

  // Calibrated Warm-Key vs Cool-Shadow 4-point storybook lighting rig matching event artwork contrast
  const hemi = new THREE.HemisphereLight(skyHorizonHex, groundBounceHex, isNight ? 0.38 : 0.98);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(isNight ? '#b9d4ff' : '#ffe4b0', isNight ? 1.42 : 3.35);
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = enableShadows;
  keyLight.shadow.mapSize.width = shadowSize;
  keyLight.shadow.mapSize.height = shadowSize;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 115;
  keyLight.shadow.camera.left = -22;
  keyLight.shadow.camera.right = 22;
  keyLight.shadow.camera.top = 20;
  keyLight.shadow.camera.bottom = -20;
  keyLight.shadow.bias = -0.00024;
  keyLight.shadow.normalBias = 0.018;
  keyLight.shadow.radius = resolvedTier === 'high' ? 2.8 : 1.6;
  group.add(keyLight);
  group.add(keyLight.target);

  // Warm village bounce fill on cozy night tracks, cool arctic sky bounce on glacier/day tracks
  const isGlacier = event.id === 'penguin' || event.id === 'polarbear' || event.id === 'reindeer';
  const fillLight = new THREE.DirectionalLight(
    isNight ? (isGlacier ? '#80b8ff' : '#ffa85c') : '#9bd0ff',
    isNight ? 0.32 : 0.82
  );
  fillLight.position.set(-16, 14, 28);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight(
    isGlacier ? '#50ffe0'
    : event.id === 'unicorn' || event.id === 'candy' || event.id === 'cake' ? '#ff94dc'
    : event.id === 'car' || event.id === 'nutcracker' ? '#ffda62'
    : '#ffd89a',
    isNight ? 1.15 : 2.05
  );
  rimLight.position.set(-22, 18, -28);
  group.add(rimLight);

  const finishProf = getTrackProfile(event.id, TRACK_FINISH_X + 4);
  const finishGlow = new THREE.PointLight('#ffd97a', isNight ? 4.8 : 2.4, 34, 1.35);
  finishGlow.position.set(TRACK_FINISH_X + 4, finishProf.y + 8, finishProf.z);
  group.add(finishGlow);

  // Sculpted organic undulating terrain + distant horizon mountain ring + volumetric drifting clouds + trackside flora & boulders
  addSculptedTerrain(group, event.id, trackHalfWidth, maxAnisotropy, disposables);
  addDistantHorizon(group, event.id, isNight, disposables);
  if (event.id !== 'nutcracker') {
    addVolumetricClouds(group, isNight, disposables, anim, resolvedTier);
  }
  addTracksideFloraAndRocks(group, event.id, trackHalfWidth, maxAnisotropy, disposables, resolvedTier);
  addTrackCurbs(group, event.id, trackHalfWidth, maxAnisotropy, disposables);

  // Sculpted curved & banked track ribbon preserving crisp lane, bump & true normal relief
  const trackTexture = createTrackTexture(event.id, laneCount, maxAnisotropy);
  const trackBump = createTrackBumpTexture(event.id, laneCount, maxAnisotropy);
  const trackNormal = createTrackNormalTexture(event.id, laneCount, maxAnisotropy);
  const trackRough = createTrackRoughnessTexture(event.id, laneCount, maxAnisotropy);
  const trackLen = TRACK_LENGTH + 34;
  const trackXOffset = TRACK_LENGTH * 0.5 - 2;
  const trackGeo = new THREE.PlaneGeometry(trackLen, trackHalfWidth * 2, 192, 24);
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

  const trackMat = event.id === 'duck'
    ? new THREE.MeshPhysicalMaterial({
        map: trackTexture,
        color: new THREE.Color('#8de8ee'),
        bumpMap: trackBump,
        bumpScale: 0.11,
        normalMap: trackNormal,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: trackRough,
        roughness: 0.16,
        metalness: 0.12,
        clearcoat: 0.98,
        clearcoatRoughness: 0.055,
        reflectivity: 0.92,
        envMapIntensity: 1.2,
      })
    : event.id === 'penguin' || event.id === 'reindeer' || event.id === 'polarbear'
      ? new THREE.MeshPhysicalMaterial({
          map: trackTexture,
          bumpMap: trackBump,
          bumpScale: 0.05,
          normalMap: trackNormal,
          normalScale: new THREE.Vector2(0.65, 0.65),
          roughnessMap: trackRough,
          roughness: event.id === 'polarbear' ? 0.14 : 0.18,
          metalness: 0.12,
          clearcoat: 0.92,
          clearcoatRoughness: 0.08,
          reflectivity: 0.85,
          envMapIntensity: 1.08,
        })
      : new THREE.MeshStandardMaterial({
          map: trackTexture,
          bumpMap: trackBump,
          bumpScale: event.id === 'gingerbread' || event.id === 'caroler' || event.id === 'market' ? 0.14 : event.id === 'donkey' ? 0.16 : 0.06,
          normalMap: trackNormal,
          normalScale: new THREE.Vector2(event.id === 'donkey' ? 1.15 : 0.85, event.id === 'donkey' ? 1.15 : 0.85),
          roughnessMap: trackRough,
          roughness: event.id === 'donkey' ? 0.96 : 1.0,
          metalness: event.id === 'train' ? 0.25 : event.id === 'donkey' ? 0.0 : 0.04,
          envMapIntensity: event.id === 'donkey' ? 0.85 : 1.05,
        });
  disposables.push(trackTexture, trackBump, trackNormal, trackRough, trackGeo, trackMat);
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  const startGate = buildGantry(TRACK_START_X + 0.6, trackHalfWidth, event, false, maxAnisotropy, disposables, anim);
  const finishGate = buildGantry(TRACK_FINISH_X, trackHalfWidth, event, true, maxAnisotropy, disposables, anim);
  group.add(startGate, finishGate);

  addVictoryPodium(group, event, disposables, anim);
  addTracksideFences(group, trackHalfWidth, event.id, maxAnisotropy, disposables);
  addTracksideCorridorDetails(group, event.id, trackHalfWidth, isNight, disposables, resolvedTier, maxAnisotropy);
  addFestoonStringLights(group, trackHalfWidth, event.id, disposables, anim);
  addTracksideSpectators(group, trackHalfWidth, event.id, disposables, anim, resolvedTier);
  addWorldScenery(group, trackHalfWidth, event, isNight, maxAnisotropy, disposables, anim);
  addSkyBirds(group, event.id, isNight, disposables, anim);
  flushBlinkBulbs(group, anim, disposables, 0.18);

  // Light crisp ambient flakes/sparkles scaled cleanly by quality tier
  const particleCount = resolvedTier === 'performance' ? 42 : resolvedTier === 'balanced' ? 84 : 128;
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

    if (['gingerbread', 'unicorn', 'cake', 'candy'].includes(event.id)) {
      velocities[i * 3] = (Math.random() - 0.5) * 0.85;
      velocities[i * 3 + 1] = 0.45 + Math.random() * 0.9;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.85;
    } else if (['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'polarbear', 'tree', 'gifts', 'turkey', 'nutcracker'].includes(event.id)) {
      velocities[i * 3] = -0.25 - Math.random() * 0.85;
      velocities[i * 3 + 1] = -0.75 - Math.random() * 1.55;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.05;
    } else if (event.id === 'donkey' || event.id === 'car') {
      velocities[i * 3] = -1.2 - Math.random() * 1.4;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.65;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    } else {
      velocities[i * 3] = -0.6 - Math.random() * 1.1;
      velocities[i * 3 + 1] = -1.5 - Math.random() * 1.9;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    }
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const spriteKind =
    ['gingerbread', 'unicorn', 'cake', 'candy', 'gifts', 'tree', 'nutcracker'].includes(event.id) ? 'sparkle'
    : ['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'polarbear', 'turkey'].includes(event.id) ? 'flake'
    : 'soft';
  const pSprite = createParticleSpriteTexture(spriteKind);
  const pColor =
    event.id === 'gingerbread' || event.id === 'gifts' ? '#ffe5ad'
    : event.id === 'unicorn' || event.id === 'cake' || event.id === 'candy' ? '#ffddf5'
    : event.id === 'donkey' ? '#f5d8a8'
    : event.id === 'duck' ? '#dff6ff'
    : event.id === 'polarbear' ? '#e2f9ff'
    : event.id === 'car' ? '#ffd080'
    : '#ffffff';
  const pMat = new THREE.PointsMaterial({
    map: pSprite,
    color: pColor,
    size: spriteKind === 'sparkle' ? 0.36 : spriteKind === 'flake' ? 0.42 : 0.24,
    transparent: true,
    opacity: spriteKind === 'soft' ? 0 : 0.48,
    depthWrite: false,
    blending: spriteKind === 'sparkle' ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  disposables.push(pGeo, pSprite, pMat);
  const ambientParticles = new THREE.Points(pGeo, pMat);
  ambientParticles.frustumCulled = false;
  group.add(ambientParticles);

  const specUpdateInterval = resolvedTier === 'performance' ? 0.055 : resolvedTier === 'balanced' ? 0.032 : 0;
  let specUpdateAccum = specUpdateInterval; // update on first frame immediately

  const update = (elapsed: number, dt: number, focusX?: number): void => {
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
        // Passing-racer excitement wave: crowd surges higher & waves faster near the racing pack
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

        // Legs stay firmly anchored on ground with subtle knee bend offset during bounce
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
        // Only update the spectator's active head expression mesh (inactive heads stay parked at scale 0.0001)
        const myExpr = exprIdx[i];
        heads[myExpr].setMatrixAt(i, _specDummy.matrix);
        if (i % 4 === 2) glasses.setMatrixAt(i, _specDummy.matrix);
        if (i % 5 === 1) beards.setMatrixAt(i, _specDummy.matrix);
        if (i % 3 === 2) ponytails.setMatrixAt(i, _specDummy.matrix);

        put(0, 0.79, 0);
        _specDummy.updateMatrix();
        hats.setMatrixAt(i, _specDummy.matrix);

        put(0, 1.14, 0);
        _specDummy.updateMatrix();
        pomPoms.setMatrixAt(i, _specDummy.matrix);

        put(0, 0.42, 0);
        _specDummy.rotation.set(sway * 0.75, faceYaw, 0);
        _specDummy.updateMatrix();
        scarves.setMatrixAt(i, _specDummy.matrix);

        put(0.21, 0.24, 0.1);
        _specDummy.rotation.set(0.18 + Math.sin(wave * 1.1) * 0.12, faceYaw, 0.22 + bounce * 0.4);
        _specDummy.updateMatrix();
        scarfTails.setMatrixAt(i, _specDummy.matrix);

        // Enthusiastic cheering arm wave with sculpted 5-finger hands & flags locked exactly to sleeve wrists!
        const armAmp = 0.36 * Math.min(1.55, excitement);
        const armSwingL = Math.sin(wave * 1.15) * armAmp;
        const armSwingR = Math.cos(wave * 1.05) * (armAmp * 1.1);
        const rxL = -2.35 + armSwingL;
        const rxR = 2.22 + armSwingR;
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
      // Smooth glide-and-flap rhythm like real soaring birds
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

    if (event.id === 'nutcracker') {
      for (const ax of [26, 52, 78]) {
        placements.push({ id: 'chandelier', x: ax, zOff: 0, h: 2.35, yOff: trackHalfWidth + 2.4 });
      }
      for (const lx of [10, 32, 60, 82]) {
        if (lx >= 20) placements.push({ id: 'street_lamp', x: lx, zOff: sideBase + 0.5, h: 4.5 });
        placements.push({ id: 'street_lamp', x: lx, zOff: -(sideBase + 0.5), h: 4.5 });
      }
    } else if (event.id === 'caroler' || event.id === 'market' || event.id === 'turkey' || event.id === 'santa') {
      for (const lx of [12, 34, 56, 78]) {
        if (lx >= 20) placements.push({ id: 'street_lamp', x: lx, zOff: sideBase + 0.4, h: 4.4 });
        placements.push({ id: 'street_lamp', x: lx, zOff: -(sideBase + 0.4), h: 4.4 });
      }
      placements.push({ id: 'wooden_bench', x: 24, zOff: sideBase + 1.5, h: 1.0, rotY: 0 });
      placements.push({ id: 'wooden_bench', x: 66, zOff: -(sideBase + 1.5), h: 1.0, rotY: Math.PI });
      if (event.id === 'market' || event.id === 'caroler') {
        placements.push({ id: 'wine_barrel', x: 40, zOff: sideBase + 1.3, h: 1.15 });
        placements.push({ id: 'wine_barrel', x: 42, zOff: sideBase + 1.8, h: 1.0 });
      }
    } else if (event.id === 'car') {
      for (const bx of [16, 38, 60, 80]) {
        placements.push({ id: 'road_barrier', x: bx, zOff: trackHalfWidth + 1.15, h: 0.95, rotY: 0 });
        placements.push({ id: 'road_barrier', x: bx, zOff: -(trackHalfWidth + 1.15), h: 0.95, rotY: 0 });
      }
    } else if (event.id === 'cake' || event.id === 'gingerbread') {
      placements.push({ id: 'carrot_cake', x: 22, zOff: sideBase + 1.9, h: 1.35 });
      placements.push({ id: 'carrot_cake', x: 62, zOff: -(sideBase + 1.9), h: 1.45 });
    } else if (event.id === 'unicorn') {
      placements.push({ id: 'horse_statue', x: 24, zOff: sideBase + 2.2, h: 3.1, rotY: -Math.PI * 0.45 });
      placements.push({ id: 'horse_statue', x: 64, zOff: -(sideBase + 2.2), h: 3.1, rotY: Math.PI * 0.45 });
    } else if (event.id === 'donkey') {
      placements.push({ id: 'wine_barrel', x: 28, zOff: sideBase + 1.3, h: 1.15 });
      placements.push({ id: 'wine_barrel', x: 58, zOff: -(sideBase + 1.3), h: 1.15 });
    }

    // Subtle real PBR roughness/normal detail applied onto ground mesh when available
    if (!isSmallScreen && resolvedTier !== 'performance' && profile.groundPbr) {
      assetManager.loadPbrBase(profile.groundPbr, maxAnisotropy).then((set) => {
        if (!set || isStale()) return;
        const cloned = assetManager.clonePbrWithRepeat(set, 18, 18);
        disposables.push(cloned.diff, cloned.nor, cloned.rough);
        group.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          const m = mesh.material as THREE.MeshStandardMaterial;
          if (m && m.isMeshStandardMaterial && mesh.geometry instanceof THREE.PlaneGeometry && mesh.position.x === TRACK_LENGTH * 0.5) {
            m.normalMap = cloned.nor;
            m.normalScale.set(profile.groundNormalScale * 0.65, profile.groundNormalScale * 0.65);
            m.roughnessMap = cloned.rough;
            m.needsUpdate = true;
          }
        });
      }).catch(() => {});
    }

    // Keep RAM & draw calls light on performance tier (e.g. Samsung Galaxy A12) while keeping sculpted procedural world props
    if (isSmallScreen || resolvedTier === 'performance' || placements.length === 0) return;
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
    finishX: TRACK_FINISH_X,
    startX: TRACK_START_X,
    trackHalfWidth,
    trackTexture,
    skyTexture: skyTex,
    isNight,
    update,
    hydrateAssets,
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => {
        const maybeShared = d as { userData?: { sharedAsset?: boolean }; dispose: () => void };
        if (maybeShared?.userData?.sharedAsset) return;
        maybeShared.dispose();
      });
    },
  };
}
