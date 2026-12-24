import * as THREE from 'three';
import type { LightingMode, RaceEventDef, RaceThemeId, ResolvedQualityProfile } from '../types/race';
import {
  assetManager,
  disposeObjectSafely,
  getWorldAssetProfile,
  getWorldModelIds,
  type ModelId,
  type PbrTextureSet,
} from './assetManager';
import {
  createBannerTextTexture,
  createBarkTexture,
  createCheckerTexture,
  createCottageWallTexture,
  createGiftWrapTexture,
  createGingerbreadWallTexture,
  createGroundBumpTexture,
  createGroundNormalTexture,
  createGroundTexture,
  createParticleSpriteTexture,
  createSignTexture,
  createSkyDomeTexture,
  createStoneWallTexture,
  createStripeTexture,
  createTrackBumpTexture,
  createTrackNormalTexture,
  createTrackRoughnessTexture,
  createTrackTexture,
} from './textures';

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
  terrainMat: THREE.MeshStandardMaterial;
  trackMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial;
  applyPbrSets: (groundPbr: PbrTextureSet | null, trackPbr: PbrTextureSet | null) => void;
  populateGltfProps: (castShadow: boolean) => void;
  update: (elapsed: number, dt: number) => void;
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
    case 'nutcracker':
      return { y: 0.35 + Math.sin(x * 0.05) * 0.35, z: Math.sin(x * 0.045) * 3.2, bankScale: 0.06 };
    case 'polarbear':
      return { y: 0.9 + Math.sin(x * 0.044 + 0.4) * 0.85, z: Math.sin(x * 0.052) * 5.2, bankScale: 0.14 };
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
  const segs = Math.max(4, curveSegments);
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
    curveSegments: segs * 2,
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
    heads: THREE.InstancedMesh;
    basePos: Float32Array;
    phases: Float32Array;
    count: number;
  } | null;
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
    opacity: 0,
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

/** Sculpted scalloped pine tier geometry (natural irregular boughs, NO flat cap/cone look) */
function createOrganicBoughGeo(radiusBottom: number, height: number, radialSegs = 28): THREE.BufferGeometry {
  const segs = Math.max(20, radialSegs);
  const geo = new THREE.ConeGeometry(radiusBottom, height, segs, 6, false);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const lobe = 1 + 0.14 * Math.sin(ang * 5 + y * 0.7) + 0.07 * Math.cos(ang * 3);
      const droop = -0.14 * (r / Math.max(0.1, radiusBottom));
      pos.setXYZ(i, x * lobe, y + droop, z * lobe);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/** Multi-tiered evergreen tree with sculpted bark & organic scalloped boughs — ZERO caps! */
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
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 });
  const leafDark = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.84 });
  const leafMid = new THREE.MeshStandardMaterial({
    color: new THREE.Color(foliageHex).offsetHSL(0.01, 0.04, 0.06),
    roughness: 0.8,
  });
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe17a',
    emissive: new THREE.Color('#e8ab24'),
    emissiveIntensity: 1.0,
    roughness: 0.18,
    metalness: 0.88,
  });
  const baubleColors = ['#e02d3a', '#f7d054', '#3896d4', '#e868a6'];

  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.48, 2.2, 20);
  const bough1 = createOrganicBoughGeo(2.45, 2.6, 28);
  const bough2 = createOrganicBoughGeo(2.05, 2.4, 28);
  const bough3 = createOrganicBoughGeo(1.62, 2.1, 26);
  const bough4 = createOrganicBoughGeo(1.18, 1.85, 24);
  const bough5 = createOrganicBoughGeo(0.76, 1.45, 22);
  const starGeo = new THREE.OctahedronGeometry(0.42, 1);
  const bGeo = new THREE.SphereGeometry(0.21, 18, 14);
  disposables.push(barkTex, trunkMat, leafDark, leafMid, starMat, trunkGeo, bough1, bough2, bough3, bough4, bough5, starGeo, bGeo);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.05;
  trunk.castShadow = true;

  const tiers = [
    { geo: bough1, y: 2.35, rot: 0.2, mat: leafDark },
    { geo: bough2, y: 3.55, rot: 0.9, mat: leafMid },
    { geo: bough3, y: 4.65, rot: 1.7, mat: leafDark },
    { geo: bough4, y: 5.6, rot: 2.5, mat: leafMid },
    { geo: bough5, y: 6.4, rot: 3.2, mat: leafDark },
  ];

  g.add(trunk);
  for (const t of tiers) {
    const m = new THREE.Mesh(t.geo, t.mat);
    m.position.y = t.y;
    m.rotation.y = t.rot;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }

  if (ornamented) {
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.y = 7.42;
    anim.spinners.push({ obj: star, axis: 'y', speed: 1.35 });
    g.add(star);

    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2 + i * 0.4;
      const tierY = i % 3 === 0 ? 2.15 : i % 3 === 1 ? 3.5 : 4.8;
      const rad = i % 3 === 0 ? 1.98 : i % 3 === 1 ? 1.48 : 1.02;
      const col = baubleColors[(i + Math.round(x)) % baubleColors.length];
      const bMat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: new THREE.Color(col),
        emissiveIntensity: 0.4,
        roughness: 0.12,
        metalness: 0.86,
        envMapIntensity: 1.35,
      });
      disposables.push(bMat);
      const b = new THREE.Mesh(bGeo, bMat);
      b.position.set(Math.cos(angle) * rad, tierY, Math.sin(angle) * rad);
      g.add(b);
    }

    const spiralCount = 20;
    for (let s = 0; s < spiralCount; s++) {
      const t = s / (spiralCount - 1);
      const ang = t * Math.PI * 6.2 + x * 0.3;
      const localY = 1.6 + t * 4.85;
      const localR = (2.2 * (1 - t) + 0.52 * t) * scale;
      pushBlinkBulb(anim, x + Math.cos(ang) * localR, baseY + localY * scale, z + Math.sin(ang) * localR, s + Math.round(x));
    }
  }

  parent.add(g);
}

/** Instanced lush multi-tier evergreen forest conforming to curved track corridors */
function addPineForest(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  foliageHex: string,
  count: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const barkTex = createBarkTexture(2);
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.44, 2.3, 16);
  const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.94 });
  const tier1Geo = createOrganicBoughGeo(2.35, 2.8, 24);
  const tier2Geo = createOrganicBoughGeo(1.85, 2.45, 22);
  const tier3Geo = createOrganicBoughGeo(1.32, 2.1, 20);
  const tier4Geo = createOrganicBoughGeo(0.78, 1.55, 20);
  const foliageMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.85 });
  disposables.push(barkTex, trunkGeo, trunkMat, tier1Geo, tier2Geo, tier3Geo, tier4Geo, foliageMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const tier1s = new THREE.InstancedMesh(tier1Geo, foliageMat, count);
  const tier2s = new THREE.InstancedMesh(tier2Geo, foliageMat, count);
  const tier3s = new THREE.InstancedMesh(tier3Geo, foliageMat, count);
  const tier4s = new THREE.InstancedMesh(tier4Geo, foliageMat, count);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  for (let i = 0; i < count; i++) {
    const x = -22 + rng(i * 3.1) * (TRACK_LENGTH + 56);
    getTrackProfile(theme, x, prof);
    // Keep tall conifers behind the -Z scenic backdrop, on outer start/finish wings, or behind the camera radius (+Z > +hw + 34) so sightlines stay unobstructed.
    const onWing = x < -8 || x > TRACK_LENGTH + 8;
    const behindCam = !onWing && i % 6 === 0;
    const side = onWing ? (i % 2 === 0 ? -1 : 1) : behindCam ? 1 : -1;
    const lateral =
      side < 0
        ? -(halfWidth + 7.5 + rng(i * 5.7) * 32)
        : halfWidth + (onWing ? 11 + rng(i * 5.7) * 26 : 34 + rng(i * 5.7) * 22);
    const z = prof.z + lateral;
    const scale = 0.78 + rng(i * 7.3) * 0.85;
    const baseRot = rng(i * 11.1) * Math.PI * 2;
    const groundY = prof.y + Math.max(0, (Math.abs(lateral) - (halfWidth + 8)) * 0.09);

    dummy.position.set(x, groundY + 1.15 * scale, z);
    dummy.rotation.set(0, baseRot, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.y = groundY + 2.55 * scale;
    dummy.rotation.y = baseRot + 0.4;
    dummy.updateMatrix();
    tier1s.setMatrixAt(i, dummy.matrix);

    dummy.position.y = groundY + 3.85 * scale;
    dummy.rotation.y = baseRot + 1.1;
    dummy.updateMatrix();
    tier2s.setMatrixAt(i, dummy.matrix);

    dummy.position.y = groundY + 5.0 * scale;
    dummy.rotation.y = baseRot + 1.9;
    dummy.updateMatrix();
    tier3s.setMatrixAt(i, dummy.matrix);

    dummy.position.y = groundY + 6.0 * scale;
    dummy.rotation.y = baseRot + 2.6;
    dummy.updateMatrix();
    tier4s.setMatrixAt(i, dummy.matrix);

    tint.set(foliageHex).offsetHSL((rng(i * 2.9) - 0.5) * 0.03, (rng(i * 4.3) - 0.5) * 0.08, (rng(i * 6.7) - 0.5) * 0.08);
    tier1s.setColorAt(i, tint);
    tier2s.setColorAt(i, tint);
    tier3s.setColorAt(i, tint);
    tier4s.setColorAt(i, tint);
  }

  for (const im of [trunks, tier1s, tier2s, tier3s, tier4s]) {
    im.computeBoundingSphere();
    parent.add(im);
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
  const postGeo = new THREE.CylinderGeometry(0.14, 0.18, 3.6, 12);
  const plinthGeo = new THREE.CylinderGeometry(0.32, 0.38, 0.32, 12);
  const frameGeo = makeRoundedBoxGeo(3.92, 1.38, 0.2, 0.08, 3);
  const boardGeo = new THREE.PlaneGeometry(3.68, 1.16);
  const capGeo = new THREE.SphereGeometry(0.22, 12, 10);
  const capMat = new THREE.MeshStandardMaterial({ color: borderHex, roughness: 0.2, metalness: 0.82 });
  disposables.push(postMat, signTex, signMat, postGeo, plinthGeo, frameGeo, boardGeo, capGeo, capMat);

  const post = new THREE.Mesh(postGeo, postMat);
  post.position.y = 1.8;
  post.castShadow = true;
  const plinth = new THREE.Mesh(plinthGeo, capMat);
  plinth.position.y = 0.16;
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

/** Sculpted continuous undulating terrain hugging curved 3D tracks for horizon & valley depth */
function addSculptedTerrain(
  parent: THREE.Group,
  theme: RaceThemeId,
  halfWidth: number,
  maxAnisotropy: number,
  segX: number,
  segZ: number,
  disposables: Array<{ dispose: () => void }>
): THREE.MeshStandardMaterial {
  const groundTex = createGroundTexture(theme, maxAnisotropy);
  const groundBump = createGroundBumpTexture(maxAnisotropy);
  const groundNormal = createGroundNormalTexture(maxAnisotropy);
  const width = 560;
  const depth = 440;
  const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const bankInner = halfWidth + 2.6;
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
    const ramp = Math.min(1, distOut / 16);
    const farRamp = Math.max(0, (distOut - 22) / 40);

    const waveA = Math.sin(wx * 0.055 + wz * 0.048) * 1.45;
    const waveB = Math.cos(wx * 0.11 - wz * 0.085) * 0.72;
    const ridgePeak = isFjord ? 28 : isValley ? 19 : 9.5;
    const ridge = Math.pow(farRamp, 1.32) * (ridgePeak + Math.sin(wx * 0.07 + wz * 0.03) * 7.2 + Math.cos(wx * 0.14) * 3.1);

    const endFade = wx < -45 || wx > TRACK_LENGTH + 45 ? 1.28 : 1.0;
    const h = prof.y + (ramp * (0.65 + waveA + waveB) + ridge) * endFade - 0.05;
    pos.setY(i, Math.max(prof.y + (isCoastal ? 0.06 : -0.06), h));
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundBump,
    bumpScale: 0.16,
    normalMap: groundNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughness: theme === 'penguin' || theme === 'reindeer' || theme === 'polarbear' ? 0.58 : 0.88,
    metalness: theme === 'penguin' || theme === 'polarbear' ? 0.1 : 0.0,
  });
  disposables.push(groundTex, groundBump, groundNormal, geo, mat);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(TRACK_LENGTH * 0.5, 0, 0);
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mat;
}

/** Layered 360° distant sculpted mountain/ridge vista silhouettes with snow & sunlit ridges (zero fog needed) */
function addDistantHorizon(
  parent: THREE.Group,
  theme: RaceThemeId,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>
): void {
  const palette: Record<RaceThemeId, [string, string]> = {
    nutcracker: ['#4b203b', '#f0d18a'],
    polarbear: ['#1b4b75', '#dff6ff'],
    penguin: ['#1a4f7a', '#d8f2ff'],
    snowman: ['#33567d', '#eef6ff'],
    santa: ['#2a4364', '#eaf4ff'],
    sleigh: ['#493e66', '#f7eaf2'],
    reindeer: ['#163b5e', '#c9ecff'],
    caroler: ['#26344d', '#dbe7f5'],
    train: ['#26425e', '#e5f1fc'],
    market: ['#4e3b46', '#f2e0da'],
    gifts: ['#402562', '#ecd6ff'],
    tree: ['#184a39', '#cceee0'],
    elf: ['#1d554f', '#d4f6ed'],
    gingerbread: ['#8f4d28', '#fff4e6'],
    candy: ['#b64979', '#ffe8f3'],
    cake: ['#aa4b7e', '#ffeaf6'],
    donkey: ['#9c4620', '#eab06a'],
    turkey: ['#23456b', '#e6f3ff'],
    unicorn: ['#2d7552', '#a8f0c8'],
    duck: ['#2a7046', '#8cd994'],
    car: ['#1b3f36', '#5aa676'],
  };
  const [baseHex, crestHex] = palette[theme];
  const baseMat = new THREE.MeshStandardMaterial({
    color: isNight ? new THREE.Color(baseHex).multiplyScalar(0.75) : baseHex,
    roughness: 0.86,
  });
  const crestMat = new THREE.MeshStandardMaterial({
    color: isNight ? new THREE.Color(crestHex).multiplyScalar(0.72) : crestHex,
    roughness: 0.62,
  });

  // Sculpted smooth mountain mass using high-resolution spline-like LatheGeometry
  const mtnPts = [
    new THREE.Vector2(0, 32),
    new THREE.Vector2(2.8, 30.8),
    new THREE.Vector2(6.5, 27.6),
    new THREE.Vector2(11.5, 22.8),
    new THREE.Vector2(17.5, 17.2),
    new THREE.Vector2(25, 11.4),
    new THREE.Vector2(34, 5.6),
    new THREE.Vector2(45, 0),
  ];
  const mtnGeo = new THREE.LatheGeometry(mtnPts, 44);
  const pos = mtnGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const ang = Math.atan2(pz, px);
    const r = Math.hypot(px, pz);
    if (r > 0.8) {
      const ridge = 1 + 0.16 * Math.sin(ang * 5 + py * 0.13) + 0.08 * Math.cos(ang * 3 - py * 0.09);
      pos.setXYZ(i, px * ridge, py, pz * ridge);
    }
  }
  mtnGeo.computeVertexNormals();

  const capPts = [
    new THREE.Vector2(0, 32.18),
    new THREE.Vector2(2.9, 30.95),
    new THREE.Vector2(6.7, 27.75),
    new THREE.Vector2(11.8, 22.95),
    new THREE.Vector2(15.2, 19.6),
  ];
  const capGeo = new THREE.LatheGeometry(capPts, 44);
  const cPos = capGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const px = cPos.getX(i);
    const py = cPos.getY(i);
    const pz = cPos.getZ(i);
    const ang = Math.atan2(pz, px);
    const r = Math.hypot(px, pz);
    if (r > 0.8) {
      const ridge = 1 + 0.16 * Math.sin(ang * 5 + py * 0.13) + 0.08 * Math.cos(ang * 3 - py * 0.09);
      cPos.setXYZ(i, px * ridge, py, pz * ridge);
    }
  }
  capGeo.computeVertexNormals();
  disposables.push(baseMat, crestMat, mtnGeo, capGeo);

  const count = 24;
  const bases = new THREE.InstancedMesh(mtnGeo, baseMat, count);
  const caps = new THREE.InstancedMesh(capGeo, crestMat, count);
  const d = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + rng(i * 3.7) * 0.14;
    const dist = 165 + rng(i * 7.1) * 45;
    const sx = 0.85 + rng(i * 5.3) * 0.85;
    const sy = 0.72 + rng(i * 11.3) * 1.15;
    d.position.set(TRACK_LENGTH * 0.5 + Math.cos(angle) * dist, -2.5, Math.sin(angle) * dist);
    d.rotation.set(0, rng(i * 9.7) * Math.PI * 2, 0);
    d.scale.set(sx, sy, sx * (0.8 + rng(i * 2.9) * 0.4));
    d.updateMatrix();
    bases.setMatrixAt(i, d.matrix);
    caps.setMatrixAt(i, d.matrix);
  }
  bases.computeBoundingSphere();
  caps.computeBoundingSphere();
  parent.add(bases, caps);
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
  } else if (theme === 'santa' || theme === 'gifts' || theme === 'sleigh') {
    curbMat = new THREE.MeshStandardMaterial({ color: '#e6be58', roughness: 0.24, metalness: 0.72 });
  } else if (theme === 'nutcracker') {
    curbMat = new THREE.MeshPhysicalMaterial({ color: '#f2e6cf', roughness: 0.22, metalness: 0.16, clearcoat: 0.72 });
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

/** Instanced cheerful crowd spectators seated along curved trackside terrain */
function addTracksideSpectators(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const count = theme === 'car' ? 140 : 90;
  const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.56, 4, 8);
  const headGeo = new THREE.SphereGeometry(0.22, 10, 8);
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#f3cfb4', roughness: 0.65 });
  disposables.push(bodyGeo, headGeo, bodyMat, headMat);

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);

  const jacketPalette =
    theme === 'candy' || theme === 'cake' || theme === 'unicorn'
      ? ['#ff5d8f', '#4ecdc4', '#ffd166', '#9b5de5', '#ff9f1c', '#f15bb5']
      : theme === 'car'
      ? ['#d9232f', '#1d6fa5', '#f5c542', '#22a362', '#e86f24', '#f4f6fa']
      : theme === 'polarbear' || theme === 'penguin' || theme === 'reindeer'
      ? ['#00b4d8', '#ff6b6b', '#ffd166', '#2ec4b6', '#ff9f1c', '#e0fbfc']
      : theme === 'duck' || theme === 'donkey'
      ? ['#d97724', '#2e7d32', '#1976d2', '#e6b83a', '#8d4e2a', '#f4f0e6']
      : ['#c82330', '#1d6f44', '#265c9c', '#e6a630', '#8c3b64', '#faf4ea'];

  const basePos = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const col = new THREE.Color();
  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = 4 + rng(i * 4.7) * (TRACK_LENGTH - 6);
    getTrackProfile(theme, x, prof);
    const rowDepth = theme === 'car' ? (i % 3) * 1.15 : (i % 2) * 0.9;
    const z = prof.z + side * (halfWidth + (theme === 'car' ? 5.4 : 2.5) + rowDepth + rng(i * 2.3) * 0.7);
    const yBase = prof.y + (theme === 'car' ? 1.35 + (i % 3) * 0.85 : 0.56);

    basePos[i * 3] = x;
    basePos[i * 3 + 1] = yBase;
    basePos[i * 3 + 2] = z;
    phases[i] = rng(i * 9.1) * Math.PI * 2;

    col.set(jacketPalette[i % jacketPalette.length]);
    bodies.setColorAt(i, col);

    _specDummy.position.set(x, yBase, z);
    _specDummy.rotation.set(0, side > 0 ? Math.PI : 0, 0);
    _specDummy.scale.setScalar(0.88 + rng(i * 5.9) * 0.24);
    _specDummy.updateMatrix();
    bodies.setMatrixAt(i, _specDummy.matrix);

    _specDummy.position.y = yBase + 0.62;
    _specDummy.updateMatrix();
    heads.setMatrixAt(i, _specDummy.matrix);
  }

  bodies.instanceColor!.needsUpdate = true;
  bodies.computeBoundingSphere();
  heads.computeBoundingSphere();
  parent.add(bodies, heads);
  anim.spectators = { bodies, heads, basePos, phases, count };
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
    postMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.35 });
    railMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.08 });
  } else if (theme === 'santa' || theme === 'gifts' || theme === 'sleigh' || theme === 'unicorn' || theme === 'nutcracker') {
    postMat = new THREE.MeshStandardMaterial({ color: '#f2c85b', roughness: 0.2, metalness: 0.9, envMapIntensity: 1.5 });
    railMat = new THREE.MeshStandardMaterial({ color: theme === 'unicorn' ? '#e882b8' : '#a8142b', roughness: 0.62, metalness: 0.1 });
  } else if (theme === 'penguin' || theme === 'reindeer' || theme === 'polarbear') {
    postMat = new THREE.MeshStandardMaterial({ color: '#a8e2ff', roughness: 0.22, metalness: 0.38 });
    railMat = new THREE.MeshStandardMaterial({ color: theme === 'polarbear' ? '#00b4d8' : '#2b78b8', roughness: 0.28, metalness: 0.45 });
  } else if (theme === 'caroler' || theme === 'market' || theme === 'train') {
    postMat = new THREE.MeshStandardMaterial({ color: '#1d222c', roughness: 0.4, metalness: 0.78 });
    railMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.38, metalness: 0.82 });
  } else {
    postMat = new THREE.MeshStandardMaterial({ color: '#61422b', roughness: 0.9 });
    railMat = new THREE.MeshStandardMaterial({ color: '#7d5636', roughness: 0.88 });
  }
  disposables.push(postMat, railMat);

  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.98, 10);
  const finialGeo = new THREE.SphereGeometry(0.15, 10, 8);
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
      topPts.push(new THREE.Vector3(x, py + 0.78, pz));
      midPts.push(new THREE.Vector3(x, py + 0.42, pz));
    }
    const topGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(topPts), 54, 0.065, 7, false);
    const midGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(midPts), 54, 0.06, 7, false);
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
    const trussGeo = new THREE.CylinderGeometry(0.24, 0.24, halfWidth + 4.4, 8);
    trussGeo.rotateX(Math.PI / 2);
    const legGeo = new THREE.CylinderGeometry(0.24, 0.32, 8.6, 10);
    disposables.push(steelMat, trussGeo, legGeo);
    for (const x of [18, 44, 70]) {
      getTrackProfile(theme, x, prof);
      const bridge = new THREE.Group();
      bridge.position.set(x, prof.y, prof.z);
      bridge.rotation.y = prof.yaw;
      // Anchor floodlight gantry legs solely on -Z backdrop so racers stay 100% unobstructed from camera side.
      const leg = new THREE.Mesh(legGeo, steelMat);
      leg.position.set(0, 4.3, -(halfWidth + 2.2));
      bridge.add(leg);
      const truss = new THREE.Mesh(trussGeo, steelMat);
      truss.position.set(0, 8.4, -(halfWidth * 0.45));
      bridge.add(truss);
      parent.add(bridge);
      for (let z = -halfWidth; z <= halfWidth * 0.35; z += 1.9) {
        const cosY = Math.cos(prof.yaw);
        const sinY = Math.sin(prof.yaw);
        pushBlinkBulb(anim, x - 0.3 + z * sinY, prof.y + 8.32, prof.z + z * cosY, Math.round(z) + Math.round(x * 0.2));
      }
    }
    return;
  }

  // Sculpted cantilevered -Z festival arches + warm trackside bulbs without foreground +Z vertical poles
  const poleMat = new THREE.MeshStandardMaterial({
    color: '#2b2f3a',
    roughness: 0.45,
    metalness: 0.72,
  });
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.6, 10);
  const armGeo = new THREE.CylinderGeometry(0.07, 0.1, 3.2, 8);
  armGeo.rotateX(Math.PI / 2);
  const capGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const capMat = new THREE.MeshStandardMaterial({
    color: '#ffe082',
    emissive: new THREE.Color('#ffbd3a'),
    emissiveIntensity: 1.85,
    toneMapped: false,
  });
  disposables.push(poleMat, poleGeo, armGeo, capGeo, capMat);

  const xs = [8, 22, 36, 50, 64, 78, 90];
  for (const x of xs) {
    getTrackProfile(theme, x, prof);
    const zBack = prof.z - (halfWidth + 1.55);
    const pole = new THREE.Mesh(poleGeo, poleMat);
    pole.position.set(x, prof.y + 3.8, zBack);
    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(x, prof.y + 7.55, zBack + 1.45);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(x, prof.y + 7.45, zBack + 2.95);
    parent.add(pole, arm, cap);
    for (let b = 0; b < 4; b++) {
      pushBlinkBulb(anim, x - 3.6 + b * 2.4, prof.y + 7.25 - Math.abs(b - 1.5) * 0.25, zBack + 2.8, b + Math.round(x));
    }
  }
}

/** True architectural beveled gable cottage with timber beams, dormer trim, masonry plinth & arched door */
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

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.84 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.78 });
  const beamMat = new THREE.MeshStandardMaterial({ color: '#3b2416', roughness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#78808e', roughness: 0.88 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#7a1f24', roughness: 0.5 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c65a', roughness: 0.2, metalness: 0.85 });

  const plinthGeo = makeRoundedBoxGeo(width + 0.35, 0.55, 4.9, 0.08, 2);
  const plinth = new THREE.Mesh(plinthGeo, stoneMat);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;

  const bodyGeo = makeRoundedBoxGeo(width, height, 4.6, 0.08, 2);
  const body = new THREE.Mesh(bodyGeo, wallMat);
  body.position.y = 0.45 + height * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;

  const gableShape = new THREE.Shape();
  const roofSpan = 2.75;
  const roofPeak = 2.65;
  gableShape.moveTo(-roofSpan, 0);
  gableShape.lineTo(roofSpan, 0);
  gableShape.lineTo(0, roofPeak);
  gableShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: width + 0.8,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  gableGeo.rotateY(Math.PI / 2);
  gableGeo.translate(-(width + 0.8) * 0.5, 0.45 + height - 0.1, 0);
  const roof = new THREE.Mesh(gableGeo, roofMat);
  roof.castShadow = true;

  const ridgeBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, width + 1.0, 10), beamMat);
  ridgeBeam.rotation.z = Math.PI / 2;
  ridgeBeam.position.set(0, 0.45 + height + roofPeak - 0.08, 0);

  const chim = new THREE.Mesh(makeRoundedBoxGeo(0.85, 2.2, 0.85, 0.07, 2), stoneMat);
  chim.position.set(width * 0.28, 0.45 + height + 1.65, -0.9);
  const chimCap = new THREE.Mesh(makeRoundedBoxGeo(1.06, 0.24, 1.06, 0.05, 2), beamMat);
  chimCap.position.set(width * 0.28, 0.45 + height + 2.78, -0.9);

  const doorFrame = new THREE.Mesh(makeRoundedBoxGeo(1.22, 2.05, 0.24, 0.06, 4), beamMat);
  doorFrame.position.set(0, 1.48, 2.34);
  const door = new THREE.Mesh(makeRoundedBoxGeo(0.96, 1.85, 0.28, 0.05, 4), doorMat);
  door.position.set(0, 1.38, 2.36);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 16, 12), goldMat);
  knob.position.set(0.32, 1.35, 2.52);

  // Warm illuminated 3D multi-pane windows with snow sills matching festive illustrated cottages
  const winGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff6d0',
    emissive: new THREE.Color('#ffae38'),
    emissiveIntensity: 1.55,
    roughness: 0.18,
  });
  const winPaneGeo = makeRoundedBoxGeo(0.92, 1.05, 0.12, 0.04, 4);
  const winFrameGeo = makeRoundedBoxGeo(1.1, 1.2, 0.14, 0.04, 4);
  const sillGeo = makeRoundedBoxGeo(1.26, 0.18, 0.26, 0.07, 4);
  const mullionVGeo = makeRoundedBoxGeo(0.08, 1.04, 0.16, 0.02, 3);
  const mullionHGeo = makeRoundedBoxGeo(0.94, 0.08, 0.16, 0.02, 3);
  const sillSnowMat = new THREE.MeshStandardMaterial({ color: snowy ? '#f2f7fd' : '#6b472b', roughness: 0.85 });
  disposables.push(winGlowMat, winPaneGeo, winFrameGeo, sillGeo, mullionVGeo, mullionHGeo, sillSnowMat);

  for (const wx of [-width * 0.28, width * 0.28]) {
    const wf = new THREE.Mesh(winFrameGeo, beamMat);
    wf.position.set(wx, 0.45 + height * 0.56, 2.28);
    const wp = new THREE.Mesh(winPaneGeo, winGlowMat);
    wp.position.set(wx, 0.45 + height * 0.56, 2.31);
    const mv = new THREE.Mesh(mullionVGeo, beamMat);
    mv.position.set(wx, 0.45 + height * 0.56, 2.32);
    const mh = new THREE.Mesh(mullionHGeo, beamMat);
    mh.position.set(wx, 0.45 + height * 0.56, 2.32);
    const sill = new THREE.Mesh(sillGeo, sillSnowMat);
    sill.position.set(wx, 0.45 + height * 0.56 - 0.62, 2.36);
    cottage.add(wf, wp, mv, mh, sill);
  }
  for (const sx of [-1, 1]) {
    const swf = new THREE.Mesh(winFrameGeo, beamMat);
    swf.rotation.y = Math.PI / 2;
    swf.position.set(sx * (width * 0.5 + 0.01), 0.45 + height * 0.56, 0);
    const swp = new THREE.Mesh(winPaneGeo, winGlowMat);
    swp.rotation.y = Math.PI / 2;
    swp.position.set(sx * (width * 0.5 + 0.04), 0.45 + height * 0.56, 0);
    const ssill = new THREE.Mesh(sillGeo, sillSnowMat);
    ssill.rotation.y = Math.PI / 2;
    ssill.position.set(sx * (width * 0.5 + 0.08), 0.45 + height * 0.56 - 0.62, 0);
    cottage.add(swf, swp, ssill);
  }

  disposables.push(
    wallMat, roofMat, beamMat, stoneMat, doorMat, goldMat,
    plinthGeo, bodyGeo, gableGeo, ridgeBeam.geometry, chim.geometry, chimCap.geometry,
    doorFrame.geometry, door.geometry, knob.geometry
  );
  cottage.add(plinth, body, roof, ridgeBeam, chim, chimCap, doorFrame, door, knob);

  if (snowy) {
    const eaveSnowMat = new THREE.MeshStandardMaterial({ color: '#eef6fc', roughness: 0.88 });
    const eaveGeo = new THREE.CylinderGeometry(0.18, 0.22, width + 0.86, 16);
    eaveGeo.rotateZ(Math.PI / 2);
    disposables.push(eaveSnowMat, eaveGeo);
    for (const s of [-1, 1]) {
      const eave = new THREE.Mesh(eaveGeo, eaveSnowMat);
      eave.position.set(0, 0.45 + height - 0.04, s * 2.65);
      cottage.add(eave);
    }
  }

  addChimneySmoke(cottage, width * 0.28, 0.45 + height + 3.1, -0.9, disposables, anim);
  parent.add(cottage);
}

/** 4 distinct animated beveled gingerbread architecture styles */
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

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.78 });
  const roofColors = ['#6e3418', '#b82436', '#1f7a4c', '#5b3822'];
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColors[variant % roofColors.length], roughness: 0.72 });
  const icingMat = new THREE.MeshPhysicalMaterial({ color: '#fff9f0', roughness: 0.28, clearcoat: 0.65 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#fff2c4',
    emissive: new THREE.Color('#ffaa38'),
    emissiveIntensity: 1.35,
  });
  const candyMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.26 });
  disposables.push(wallMat, roofMat, icingMat, glowMat, candyMat);

  if (variant % 4 === 0) {
    const base = new THREE.Mesh(makeRoundedBoxGeo(5.6, 3.8, 4.8, 0.14, 3), wallMat);
    base.position.y = 1.9;
    base.castShadow = true;
    const skirt = new THREE.Mesh(makeRoundedBoxGeo(6.1, 0.34, 5.3, 0.12, 3), icingMat);
    skirt.position.y = 0.17;

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-2.9, 0);
    gableShape.lineTo(2.9, 0);
    gableShape.lineTo(0, 2.35);
    gableShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 6.2, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3 });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-3.1, 3.8, 0);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = true;

    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.5, 12), icingMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 6.18, 0);
    const chimney = new THREE.Mesh(makeRoundedBoxGeo(1.0, 2.2, 1.0, 0.1, 2), roofMat);
    chimney.position.set(1.7, 5.4, -0.9);
    const chCap = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.16, 8, 16), icingMat);
    chCap.rotation.x = Math.PI / 2;
    chCap.position.set(1.7, 6.5, -0.9);
    disposables.push(base.geometry, skirt.geometry, roofGeo, ridge.geometry, chimney.geometry, chCap.geometry);
    house.add(base, skirt, roof, ridge, chimney, chCap);
    addChimneySmoke(house, 1.7, 6.85, -0.9, disposables, anim);
  } else if (variant % 4 === 1) {
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 3.4, 14), wallMat);
    lower.position.y = 1.7;
    lower.castShadow = true;
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 3.0, 14), wallMat);
    upper.position.y = 4.9;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 8, 18), icingMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 3.45;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(2.7, 3.8, 14), roofMat);
    spire.position.y = 8.2;
    const gumMat = new THREE.MeshStandardMaterial({ color: '#e03545', roughness: 0.2 });
    const gum = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), gumMat);
    gum.position.y = 10.3;
    disposables.push(lower.geometry, upper.geometry, trim.geometry, spire.geometry, gum.geometry, gumMat);
    house.add(lower, upper, trim, spire, gum);
  } else if (variant % 4 === 2) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, 5.4, 16), wallMat);
    tower.position.y = 2.7;
    tower.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), icingMat);
    dome.position.y = 5.35;
    const rotor = new THREE.Group();
    rotor.position.set(2.38, 4.2, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 12), candyMat);
    hub.rotation.z = Math.PI / 2;
    rotor.add(hub);
    const bladeGeo = makeRoundedBoxGeo(0.18, 3.6, 0.85, 0.06, 2);
    disposables.push(tower.geometry, dome.geometry, hub.geometry, bladeGeo);
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(bladeGeo, candyMat);
      blade.rotation.x = (i * Math.PI) / 2;
      rotor.add(blade);
    }
    anim.spinners.push({ obj: rotor, axis: 'x', speed: 1.05 });
    house.add(tower, dome, rotor);
  } else {
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 3.1, 0.5, 16), icingMat);
    floor.position.y = 0.25;
    const colGeo = new THREE.CylinderGeometry(0.24, 0.24, 3.6, 10);
    disposables.push(floor.geometry, colGeo);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(colGeo, candyMat);
      col.position.set(Math.cos(ang) * 2.2, 2.0, Math.sin(ang) * 2.2);
      house.add(col);
    }
    const dome = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.6, 16), roofMat);
    dome.position.y = 5.1;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), glowMat);
    orb.position.y = 2.6;
    anim.bobbers.push({ obj: orb, baseY: 2.6, amp: 0.2, speed: 2.1, phase: x });
    disposables.push(dome.geometry, orb.geometry);
    house.add(floor, dome, orb);
  }

  if (variant % 4 !== 3) {
    const doorMat = new THREE.MeshStandardMaterial({ color: '#c42432', roughness: 0.42 });
    const door = new THREE.Mesh(makeRoundedBoxGeo(1.25, 2.0, 0.24, 0.08, 2), doorMat);
    door.position.set(0, 1.0, 2.48);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), glowMat);
    glass.position.set(0, 1.35, 2.63);
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.08, 6, 12), new THREE.MeshStandardMaterial({ color: '#1f7a44', roughness: 0.8 }));
    wreath.position.set(0, 1.55, 2.64);
    disposables.push(door.geometry, doorMat, glass.geometry, wreath.geometry, wreath.material as THREE.Material);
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

  const bollardGeo = new THREE.CylinderGeometry(0.11, 0.16, 1.15, 12);
  const bollardGlowGeo = new THREE.SphereGeometry(0.2, 10, 8);
  disposables.push(bollardGeo, bollardGlowGeo);

  const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };
  for (let x = 5; x < TRACK_LENGTH; x += spacing) {
    getTrackProfile(theme, x, prof);
    // -Z backdrop side: full sculpted street lamp posts; +Z camera side: sleek 1.25m path bollards so sightlines stay wide open.
    const zBack = prof.z - (halfWidth + 1.35);
    const y = prof.y;
    const post = new THREE.Mesh(postGeo, postMat);
    post.position.set(x, y + 1.72, zBack);
    const plinth = new THREE.Mesh(plinthGeo, postMat);
    plinth.position.set(x, y + 0.21, zBack);
    const collar = new THREE.Mesh(collarGeo, postMat);
    collar.position.set(x, y + 3.3, zBack);
    const lamp = new THREE.Mesh(glowGeo, glowMat);
    lamp.position.set(x, y + 3.6, zBack);
    const roof = new THREE.Mesh(capLathe, postMat);
    roof.position.set(x, y + 3.84, zBack);
    parent.add(post, plinth, collar, lamp, roof);
    if (withWreath) {
      const w = new THREE.Mesh(wreathGeo, wreathMat);
      w.position.set(x, y + 2.55, prof.z - (halfWidth + 1.15));
      parent.add(w);
    }

    const zFront = prof.z + (halfWidth + 1.25);
    const bPost = new THREE.Mesh(bollardGeo, postMat);
    bPost.position.set(x, y + 0.58, zFront);
    const bGlow = new THREE.Mesh(bollardGlowGeo, glowMat);
    bGlow.position.set(x, y + 1.22, zFront);
    parent.add(bPost, bGlow);
  }
}

/** Architectural beveled stadium grandstand aligned cleanly along curved track shoulders */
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

  const riserGeo = new THREE.ExtrudeGeometry(riserShape, { depth: width, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 });
  riserGeo.rotateY(Math.PI / 2);
  riserGeo.translate(-width * 0.5, 0, -2.8);
  const riser = new THREE.Mesh(riserGeo, standMat);
  riser.castShadow = true;
  riser.receiveShadow = true;

  const roofGeo = makeRoundedBoxGeo(width + 1.2, 0.34, 6.4, 0.1, 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.set(0, 6.6, -0.3);
  roof.rotation.x = 0.14;

  const colGeo = new THREE.CylinderGeometry(0.18, 0.24, 6.8, 10);
  for (const cx of [-width * 0.44, 0, width * 0.44]) {
    const col = new THREE.Mesh(colGeo, standMat);
    col.position.set(cx, 3.4, -2.5);
    g.add(col);
  }

  const ledGeo = makeRoundedBoxGeo(width - 0.8, 0.42, 0.2, 0.06, 2);
  const led = new THREE.Mesh(ledGeo, ledMat);
  led.position.set(0, 5.8, 2.45);

  disposables.push(riserGeo, roofGeo, colGeo, ledGeo);
  g.add(riser, roof, led);
  parent.add(g);
}

/** Multi-branched autumn maple or blossom deciduous tree (zero plain primitive lollipop spheres) */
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

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.44, 3.2, 10);
  const branchGeo = new THREE.CylinderGeometry(0.11, 0.2, 1.8, 8);
  const clusterGeo = new THREE.IcosahedronGeometry(1.55, 2);
  disposables.push(trunkGeo, branchGeo, clusterGeo);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 1.6;
  trunk.castShadow = true;
  g.add(trunk);

  const offsets = [
    { x: 0.75, y: 3.1, z: 0.4, rx: 0.35, rz: -0.45, cr: [1.05, 0.85, 0.95] },
    { x: -0.7, y: 3.0, z: -0.45, rx: -0.35, rz: 0.48, cr: [0.95, 0.82, 0.92] },
    { x: -0.25, y: 3.3, z: 0.75, rx: 0.42, rz: 0.15, cr: [0.9, 0.78, 0.9] },
    { x: 0.1, y: 3.85, z: -0.1, rx: 0, rz: 0, cr: [1.15, 0.9, 1.1] },
  ];

  offsets.forEach((o, i) => {
    const br = new THREE.Mesh(branchGeo, trunkMat);
    br.position.set(o.x * 0.55, o.y - 0.5, o.z * 0.55);
    br.rotation.set(o.rx, 0, o.rz);
    g.add(br);

    const cl = new THREE.Mesh(clusterGeo, canopyMat);
    cl.position.set(o.x * 1.15, o.y + 1.05 + (i === 3 ? 0.55 : 0), o.z * 1.15);
    cl.scale.set(o.cr[0], o.cr[1], o.cr[2]);
    cl.rotation.y = i * 1.2 + x;
    cl.castShadow = true;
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
  } else if (event.id === 'polarbear') {
    // Polar Bear Fjord: pale glacial ice with a frosted clearcoat and cold blue core.
    pillarMat = new THREE.MeshPhysicalMaterial({
      color: '#d9f7ff',
      emissive: new THREE.Color('#2a9fc7'),
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.12,
    });
  } else if (event.id === 'penguin') {
    // Penguin course keeps its deeper turquoise, polished-ice identity.
    pillarMat = new THREE.MeshPhysicalMaterial({
      color: '#2b9fbd',
      emissive: new THREE.Color('#004f80'),
      emissiveIntensity: 0.34,
      roughness: 0.12,
      metalness: 0.22,
      clearcoat: 1.0,
    });
  } else {
    const pillarColor =
      event.id === 'donkey' ? '#c88d5c'
      : event.id === 'duck' ? '#6d4c33'
      : event.id === 'unicorn' || event.id === 'sleigh' || event.id === 'santa' || event.id === 'nutcracker' ? '#f0ca69'
      : event.id === 'car' || event.id === 'train' ? '#242934'
      : '#523426';
    pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: event.id === 'unicorn' || event.id === 'car' || event.id === 'sleigh' || event.id === 'nutcracker' ? 0.2 : 0.62,
      metalness: event.id === 'unicorn' || event.id === 'sleigh' || event.id === 'santa' || event.id === 'nutcracker' ? 0.88 : event.id === 'car' ? 0.72 : 0.14,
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
    ? createBannerTextTexture('FINISH', '#141923', '#ffe078', event.accentHex, maxAnisotropy)
    : createBannerTextTexture('START', event.accentHex, '#fff9ee', '#ffd978', maxAnisotropy);
  const checkerTex = createCheckerTexture(maxAnisotropy);
  disposables.push(bannerFrameGeo, bannerFaceGeo, bannerTex, checkerTex);

  const bannerFrontMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.32, metalness: 0.16 });
  const sideMat = new THREE.MeshStandardMaterial({ color: isFinish ? '#1c222c' : event.accentHex, roughness: 0.42, metalness: 0.35 });
  disposables.push(bannerFrontMat, sideMat);

  const beam = new THREE.Mesh(bannerFrameGeo, sideMat);
  beam.position.set(0, height - 0.45, 0);
  beam.castShadow = true;

  const faceNegX = new THREE.Mesh(bannerFaceGeo, bannerFrontMat);
  faceNegX.position.set(-0.27, height - 0.45, 0);
  faceNegX.rotation.y = -Math.PI / 2;

  const facePosX = new THREE.Mesh(bannerFaceGeo, bannerFrontMat);
  facePosX.position.set(0.27, height - 0.45, 0);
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
  line.rotation.z = Math.PI / 2;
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
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f5f9fd', roughness: 0.86 });
  const coalMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.4 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.78 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.55 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: '#ee6b17', roughness: 0.5 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 14, 12), snowMat);
  b1.position.y = 0.62;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), snowMat);
  b2.position.y = 1.48;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 12), snowMat);
  b3.position.y = 2.15;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.85;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), carrotMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.38, 2.14, 0);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 14), hatMat);
  hat.position.y = 2.58;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 14), coalMat);
  brim.position.y = 2.38;
  disposables.push(snowMat, coalMat, scarfMat, hatMat, carrotMat, b1.geometry, b2.geometry, b3.geometry, scarf.geometry, nose.geometry, hat.geometry, brim.geometry);
  g.add(b1, b2, b3, scarf, nose, hat, brim);
  parent.add(g);
}

/** Sculpted organic glacial monolith / crystal spire using high-resolution LatheGeometry profile */
function createFacetedIcebergGeo(radius = 4.0, height = 11.0): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, -height * 0.5),
    new THREE.Vector2(radius * 1.06, -height * 0.5),
    new THREE.Vector2(radius * 0.96, -height * 0.32),
    new THREE.Vector2(radius * 0.84, -height * 0.14),
    new THREE.Vector2(radius * 0.7, 0.04),
    new THREE.Vector2(radius * 0.52, height * 0.2),
    new THREE.Vector2(radius * 0.34, height * 0.35),
    new THREE.Vector2(radius * 0.15, height * 0.45),
    new THREE.Vector2(0.0, height * 0.5),
  ];
  const geo = new THREE.LatheGeometry(pts, 36);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const r = Math.hypot(px, pz);
    if (r > 0.05) {
      const ang = Math.atan2(pz, px);
      const lobe = 1 + 0.15 * Math.sin(ang * 4 + py * 0.34) + 0.08 * Math.cos(ang * 3 - py * 0.2);
      pos.setXYZ(i, px * lobe, py, pz * lobe);
    }
  }
  geo.computeVertexNormals();
  return geo;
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
        float vertFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float horizFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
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
  const sampleAt = (x: number): TrackSample => getTrackProfile(theme, x, tp);

  // Holiday/sweet garland bulbs along curved fences for festive worlds
  const isFestive = [
    'snowman', 'santa', 'sleigh', 'caroler', 'market', 'elf',
    'gifts', 'tree', 'train', 'gingerbread', 'candy', 'reindeer', 'turkey',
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
      // Polar Bear Arctic Glacier Fjord: turquoise sea-ice, carved natural ice arches over track, aurora curtains, floating icebergs & arctic outpost beacons
      const glacierMat = new THREE.MeshPhysicalMaterial({
        color: '#4de1ff',
        emissive: new THREE.Color('#004f7a'),
        emissiveIntensity: 0.3,
        roughness: 0.14,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      });
      const snowCapMat = new THREE.MeshStandardMaterial({ color: '#effaff', roughness: 0.72 });
      const fjordWaterMat = new THREE.MeshPhysicalMaterial({
        color: '#063b5e',
        roughness: 0.12,
        metalness: 0.28,
        clearcoat: 0.95,
        envMapIntensity: 1.8,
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

      // Towering sculpted fjord icebergs framing the -Z backdrop + drifting sea-ice floes both sides
      const bergGeo = createFacetedIcebergGeo(4.8, 14.5);
      const floeGeo = new THREE.CylinderGeometry(2.6, 2.9, 0.48, 9);
      disposables.push(bergGeo, floeGeo);
      for (let x = -12; x <= TRACK_LENGTH + 20; x += 11) {
        sampleAt(x);
        const seed = rng(x * 2.3 + 19);
        const sc = 0.72 + seed * 1.18;
        const berg = new THREE.Mesh(bergGeo, glacierMat);
        berg.scale.set(sc * 1.25, sc, sc * 0.9);
        berg.position.set(x, tp.y + 4.6 * sc, tp.z - (halfWidth + 13.5 + seed * 12));
        berg.rotation.y = seed * Math.PI * 2;
        parent.add(berg);

        for (const side of [-1, 1]) {
          const sSeed = rng(x * 2.3 + side * 19);
          const floe = new THREE.Mesh(floeGeo, snowCapMat);
          floe.scale.set(0.9 + sSeed * 0.8, 1, 0.85 + sSeed * 0.6);
          const baseFloeY = -0.18;
          floe.position.set(x + 4.2, baseFloeY, tp.z + side * (halfWidth + 6.8 + sSeed * 5.2));
          floe.rotation.y = sSeed * 3;
          anim.bobbers.push({ obj: floe, baseY: baseFloeY, amp: 0.08, speed: 1.6, phase: x + side });
          parent.add(floe);
        }
      }

      // Arctic research beacon posts on -Z + low crystal bollards on +Z camera shoulder
      const postGeo = new THREE.CylinderGeometry(0.14, 0.2, 3.2, 10);
      const frontPostGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.05, 10);
      const orbGeo = new THREE.OctahedronGeometry(0.28, 1);
      disposables.push(postGeo, frontPostGeo, orbGeo);
      for (let x = 6; x < TRACK_LENGTH; x += 12) {
        sampleAt(x);
        const zBack = tp.z - (halfWidth + 1.45);
        const post = new THREE.Mesh(postGeo, beaconPostMat);
        post.position.set(x, tp.y + 1.6, zBack);
        const orbB = new THREE.Mesh(orbGeo, beaconGlowMat);
        orbB.position.set(x, tp.y + 3.45, zBack);
        anim.spinners.push({ obj: orbB, axis: 'y', speed: 1.1 });
        parent.add(post, orbB);

        const zFront = tp.z + (halfWidth + 1.45);
        const fPost = new THREE.Mesh(frontPostGeo, beaconPostMat);
        fPost.position.set(x, tp.y + 0.52, zFront);
        const orbF = new THREE.Mesh(orbGeo, beaconGlowMat);
        orbF.position.set(x, tp.y + 1.25, zFront);
        anim.spinners.push({ obj: orbF, axis: 'y', speed: 1.1 });
        parent.add(fPost, orbF);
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
      const rockGeo = new THREE.IcosahedronGeometry(0.84, 2);
      const padGeo = new THREE.CylinderGeometry(0.72, 0.72, 0.06, 14);
      const bloomGeo = new THREE.ConeGeometry(0.28, 0.3, 8);
      disposables.push(stemGeo, headGeo, rockGeo, padGeo, bloomGeo);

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
        const seed = rng(x * 1.7 + 29);
        const tz = tp.z - (halfWidth + 6.2 + seed * 4.5);
        addOrganicDeciduousTree(parent, x, tp.y, tz, 1.05, trunkMat, seed > 0.5 ? willowLeafMat : brightLeafMat, disposables);
        for (let v = 0; v < 6; v++) {
          const ang = (v / 6) * Math.PI * 2;
          const drape = new THREE.Mesh(v % 2 === 0 ? drapeGeoA : drapeGeoB, willowLeafMat);
          drape.position.set(x + Math.cos(ang) * 1.65, tp.y, tz + Math.sin(ang) * 1.55);
          drape.rotation.y = -ang;
          parent.add(drape);
        }
      }

      // Beveled dock houses on -Z backdrop & low mooring posts on +Z riverbank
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
      const moorGeo = new THREE.CylinderGeometry(0.14, 0.18, 0.95, 10);
      disposables.push(houseBodyGeo, houseRoofGeo, postGeo, moorGeo);
      for (const dx of [14, 38, 64, 84]) {
        sampleAt(dx);
        const z = tp.z - (halfWidth + 1.95);
        const stilt = new THREE.Mesh(postGeo, dockMat);
        stilt.position.set(dx, tp.y + 0.75, z);
        const body = new THREE.Mesh(houseBodyGeo, duckHouseWallMat);
        body.position.set(dx, tp.y + 2.0, z);
        const roof = new THREE.Mesh(houseRoofGeo, duckHouseRoofMat);
        roof.position.set(dx, tp.y + 2.55, z);
        const moor = new THREE.Mesh(moorGeo, dockMat);
        moor.position.set(dx + 3, tp.y + 0.45, tp.z + (halfWidth + 1.85));
        parent.add(stilt, body, roof, moor);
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
      const wfMistMat = new THREE.MeshStandardMaterial({ color: '#f2fcff', roughness: 0.92, transparent: true, opacity: 0 });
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
      // Keep the waterfall crisp: no white mist cloud obscuring the course.
      parent.add(wfCliff, wfFall);

      const s32 = sampleAt(32);
      addSignpost(parent, 32, s32.y, s32.z - halfWidth - 2.6, 0.3 + s32.yaw, 'REGATTA', '#1c6d92', '#fff9ee', '#ffd86b', disposables);
      break;
    }

    case 'donkey': {
      const stuccoTex = createCottageWallTexture('#e5cda8', maxAnisotropy);
      const cactusMat = new THREE.MeshStandardMaterial({ color: '#3b7345', roughness: 0.85 });
      const hayMat = new THREE.MeshStandardMaterial({ color: '#d8aa45', roughness: 0.94 });
      const mesaMat = new THREE.MeshStandardMaterial({ color: '#b56c42', roughness: 0.88 });
      const sageMat = new THREE.MeshStandardMaterial({ color: '#6b7e50', roughness: 0.92 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#6b492c', roughness: 0.88 });
      const terraMat = new THREE.MeshStandardMaterial({ color: '#b85c34', roughness: 0.8 });
      const lanternMat = new THREE.MeshStandardMaterial({
        color: '#ffdf8c',
        emissive: new THREE.Color('#ffaa33'),
        emissiveIntensity: 1.6,
        toneMapped: false,
      });
      disposables.push(stuccoTex, cactusMat, hayMat, mesaMat, sageMat, woodMat, terraMat, lanternMat);

      const c1 = sampleAt(20);
      addVillageCottage(parent, 20, c1.y, c1.z - halfWidth - 11.5, c1.yaw, 1.15, stuccoTex, '#b55630', disposables, anim, 6.8, 4.2, false);
      const c2 = sampleAt(64);
      addVillageCottage(parent, 64, c2.y, c2.z - halfWidth - 12.2, c2.yaw, 1.1, stuccoTex, '#a84b2a', disposables, anim, 6.2, 4.0, false);

      const hayGeo = new THREE.CylinderGeometry(0.68, 0.68, 1.45, 14);
      hayGeo.rotateZ(Math.PI / 2);
      const cactusBodyGeo = new THREE.CapsuleGeometry(0.28, 3.0, 6, 10);
      const cactusArmGeo = new THREE.CapsuleGeometry(0.18, 1.1, 6, 8);
      const shrubGeo = new THREE.IcosahedronGeometry(0.75, 2);
      const potGeo = new THREE.CylinderGeometry(0.62, 0.44, 1.0, 18);
      const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 3.2, 10);
      const lowPostGeo = new THREE.CylinderGeometry(0.1, 0.12, 1.15, 10);
      const lampGeo = new THREE.SphereGeometry(0.24, 12, 10);
      const mesaGeo = new THREE.CylinderGeometry(11, 18, 22, 28);
      disposables.push(hayGeo, cactusBodyGeo, cactusArmGeo, shrubGeo, potGeo, postGeo, lowPostGeo, lampGeo, mesaGeo);

      for (let x = -6; x <= TRACK_LENGTH + 12; x += 6.0) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 2.9 + side * 17);
          const z = tp.z + side * (halfWidth + 2.8 + seed * 3.8);
          if (seed < 0.34 || (side > 0 && seed < 0.7)) {
            const hay = new THREE.Mesh(hayGeo, hayMat);
            hay.position.set(x, tp.y + 0.68, z);
            hay.rotation.y = seed * 3;
            hay.castShadow = true;
            parent.add(hay);
          } else if (side < 0 && seed < 0.72) {
            const sc = 0.75 + seed * 0.75;
            const body = new THREE.Mesh(cactusBodyGeo, cactusMat);
            body.scale.setScalar(sc);
            body.position.set(x, tp.y + 1.75 * sc, z - 2.0);
            body.castShadow = true;
            const armL = new THREE.Mesh(cactusArmGeo, cactusMat);
            armL.position.set(x + 0.46 * sc, tp.y + 2.05 * sc, z - 2.0);
            armL.rotation.z = -0.55;
            const armR = new THREE.Mesh(cactusArmGeo, cactusMat);
            armR.position.set(x - 0.42 * sc, tp.y + 2.45 * sc, z - 2.0);
            armR.rotation.z = 0.5;
            parent.add(body, armL, armR);
          } else {
            const bush = new THREE.Mesh(shrubGeo, sageMat);
            bush.scale.set(1.2, 0.65, 1.1);
            bush.position.set(x, tp.y + 0.35, z);
            parent.add(bush);
          }
          if (Math.round(x) % 12 === 0) {
            const zLamp = tp.z + side * (halfWidth + 1.75);
            const post = new THREE.Mesh(side < 0 ? postGeo : lowPostGeo, woodMat);
            post.position.set(x, tp.y + (side < 0 ? 1.6 : 0.58), zLamp);
            const lamp = new THREE.Mesh(lampGeo, lanternMat);
            lamp.position.set(x, tp.y + (side < 0 ? 3.35 : 1.28), zLamp);
            const pot = new THREE.Mesh(potGeo, terraMat);
            pot.position.set(x + 2.5, tp.y + 0.5, tp.z + side * (halfWidth + 1.8));
            parent.add(post, lamp, pot);
          }
        }
      }

      for (let i = 0; i < 16; i++) {
        const mx = -24 + i * 10;
        sampleAt(mx);
        const mesa = new THREE.Mesh(mesaGeo, mesaMat);
        const sc = 0.8 + rng(i * 3.7) * 1.15;
        mesa.scale.set(sc * 1.4, sc * 0.9, sc);
        mesa.position.set(mx, tp.y + 9 * sc, tp.z - (halfWidth + 46 + rng(i * 2.3) * 24));
        parent.add(mesa);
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

      // Cozy snow-draped winter cottages forming the -Z cobblestone skyline (leaving +Z camera corridor wide open)
      const tc14 = sampleAt(14);
      addVillageCottage(parent, 14, tc14.y, tc14.z - halfWidth - 11.2, tc14.yaw, 1.16, brickWallTex, '#3d1d22', disposables, anim, 6.4, 4.0, true);
      const tc42 = sampleAt(40);
      addVillageCottage(parent, 40, tc42.y, tc42.z - halfWidth - 12.6, tc42.yaw, 1.12, creamWallTex, '#1f4f38', disposables, anim, 6.2, 3.9, true);
      const tc68 = sampleAt(68);
      addVillageCottage(parent, 68, tc68.y, tc68.z - halfWidth - 11.4, tc68.yaw, 1.18, creamWallTex, '#4f1e26', disposables, anim, 6.6, 4.1, true);
      const tc84 = sampleAt(86);
      addVillageCottage(parent, 86, tc84.y, tc84.z - halfWidth - 12.0, tc84.yaw, 1.1, brickWallTex, '#22455c', disposables, anim, 6.0, 3.8, true);

      // Decorated frosted Christmas trees on -Z backdrop & wrapped holiday presents along both snowy shoulders
      const giftPairs: Array<[string, string]> = [['#c82330', '#ffd454'], ['#1f7a4c', '#fff4d6'], ['#2864a8', '#ffd454']];
      for (let i = 0; i < 12; i++) {
        const x = 6 + i * 7.5;
        sampleAt(x);
        if (i % 2 === 0) {
          addDecoratedTree(parent, x, tp.z - (halfWidth + 4.8 + (i % 3) * 1.1), 1.05 + (i % 3) * 0.22, disposables, anim, '#1b563a', true, true, tp.y);
        } else {
          const side = i % 4 === 1 ? 1 : -1;
          const [wc, rc] = giftPairs[i % giftPairs.length];
          const wTex = createGiftWrapTexture(wc, rc, i + 7);
          const gMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.42 });
          const parcel = new THREE.Mesh(makeRoundedBoxGeo(1.15, 0.92, 1.15, 0.1, 2), gMat);
          parcel.position.set(x, tp.y + 0.46, tp.z + side * (halfWidth + 2.8));
          parcel.rotation.y = rng(i * 4.1) * 0.8;
          parcel.castShadow = true;
          const rib = new THREE.Mesh(makeRoundedBoxGeo(1.22, 0.96, 0.18, 0.04, 2), goldTrimMat);
          rib.position.copy(parcel.position);
          rib.rotation.y = parcel.rotation.y;
          disposables.push(wTex, gMat, parcel.geometry, rib.geometry);
          parent.add(parcel, rib);
        }

        // Soft snow banks hugging both cobblestone village curbs
        for (const side of [-1, 1]) {
          const bank = new THREE.Mesh(snowMoundGeo, snowMoundMat);
          bank.scale.set(1.4, 0.34, 0.95);
          bank.position.set(x + 2.5, tp.y + 0.12, tp.z + side * (halfWidth + 2.1));
          parent.add(bank);
        }
      }

      // Red velvet bows crowning lamp posts on -Z
      for (let x = 5; x < TRACK_LENGTH; x += 14) {
        sampleAt(x);
        const bow = new THREE.Mesh(bowGeo, bowMat);
        bow.position.set(x, tp.y + 2.86, tp.z - (halfWidth + 1.15));
        parent.add(bow);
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

      const g22 = sampleAt(20);
      addGrandstand(parent, 20, g22.y, g22.z - halfWidth - 9.2, g22.yaw, 22, standMat, roofMat, ledMat, disposables);
      const g44 = sampleAt(46);
      addGrandstand(parent, 46, g44.y, g44.z - halfWidth - 9.2, g44.yaw, 22, standMat, roofMat, ledMat, disposables);
      const g66 = sampleAt(72);
      addGrandstand(parent, 72, g66.y, g66.z - halfWidth - 9.2, g66.yaw, 22, standMat, roofMat, ledMat, disposables);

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
        if (side < 0) {
          for (let x = -6; x <= TRACK_LENGTH + 12; x += 8) {
            sampleAt(x);
            const pole = new THREE.Mesh(poleGeo, fenceMat);
            pole.position.set(x, tp.y + 2.2, tp.z + side * (halfWidth + 1.9));
            parent.add(pole);
          }
        }
      }

      for (let x = 6; x < TRACK_LENGTH + 5; x += 18) {
        sampleAt(x);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 11.8, 10), mastMat);
        mast.position.set(x, tp.y + 5.9, tp.z - (halfWidth + 3.8));
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.set(x, tp.y + 11.8, tp.z - (halfWidth + 3.6));
        const flare = new THREE.Mesh(flareGeo, flareMat);
        flare.position.set(x, tp.y + 11.8, tp.z - (halfWidth + 3.4));
        disposables.push(mast.geometry);
        parent.add(mast, head, flare);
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
        const ig = new THREE.Group();
        ig.position.set(x, tp.y - 0.05, tp.z - (halfWidth + 7.2));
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

      const bergGeo = createFacetedIcebergGeo(4.4, 12.5);
      disposables.push(bergGeo);
      for (let x = -10; x < TRACK_LENGTH + 20; x += 14) {
        sampleAt(x);
        const sc = 0.78 + rng(x * 3.1) * 1.15;
        const berg = new THREE.Mesh(bergGeo, iceMat);
        berg.scale.set(sc * 1.15, sc, sc * 0.92);
        berg.position.set(x, tp.y + 5.2 * sc, tp.z - (halfWidth + 14 + rng(x) * 10));
        berg.rotation.y = rng(x * 5) * Math.PI;
        parent.add(berg);
      }

      const icePostGeo = new THREE.CylinderGeometry(0.16, 0.22, 2.5, 8);
      const lowIcePostGeo = new THREE.CylinderGeometry(0.16, 0.22, 0.95, 8);
      disposables.push(icePostGeo, lowIcePostGeo);
      for (let x = 4; x < TRACK_LENGTH + 4; x += 9) {
        sampleAt(x);
        const pB = new THREE.Mesh(icePostGeo, postMat);
        pB.position.set(x, tp.y + 1.25, tp.z - (halfWidth + 1.2));
        parent.add(pB);
        pushBlinkBulb(anim, x, tp.y + 2.65, tp.z - (halfWidth + 1.2), Math.round(x * 0.25));

        const pF = new THREE.Mesh(lowIcePostGeo, postMat);
        pF.position.set(x, tp.y + 0.48, tp.z + (halfWidth + 1.2));
        parent.add(pF);
        pushBlinkBulb(anim, x, tp.y + 1.1, tp.z + (halfWidth + 1.2), Math.round(x * 0.25) + 1);
      }
      // Cascading translucent frozen waterfall canyon framing the -Z backdrop behind the ice chute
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
        const fall = new THREE.Mesh(fallCurtainGeo, frozenFallMat);
        fall.position.set(fx, fp.y + 6.8, fp.z - (halfWidth + 13.5));
        parent.add(fall);
        for (let ic = -2; ic <= 2; ic++) {
          const icicle = new THREE.Mesh(icicleGeo, iceMat);
          icicle.rotation.x = Math.PI;
          icicle.position.set(fx + ic * 0.9, fp.y + 11.2, fp.z - (halfWidth + 11.2));
          parent.add(icicle);
        }
      }

      const s16 = sampleAt(16);
      addSignpost(parent, 16, s16.y, s16.z - halfWidth - 2.8, 0.3 + s16.yaw, 'ICE SLIDE', '#005ea8', '#ffffff', '#72f2ff', disposables);
      break;
    }

    case 'cake': {
      const cakeColors = ['#ff2e88', '#ffd230', '#00c2ff', '#9b5de5', '#00e676'];
      const frostingMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.22, clearcoat: 0.75 });
      const cherryMat = new THREE.MeshStandardMaterial({ color: '#ff0a3c', roughness: 0.14, metalness: 0.15 });
      const balloonGeo = new THREE.SphereGeometry(0.95, 16, 12);
      const cakeBaseGeo = new THREE.CylinderGeometry(2.6, 2.8, 2.4, 20);
      const cakeTopGeo = new THREE.CylinderGeometry(1.9, 2.1, 1.8, 20);
      disposables.push(frostingMat, cherryMat, balloonGeo, cakeBaseGeo, cakeTopGeo);

      for (let x = -6; x <= TRACK_LENGTH + 14; x += 10) {
        sampleAt(x);
        const sc = 0.85 + rng(x * 2.7 + 9) * 0.45;
        const mat = new THREE.MeshStandardMaterial({ color: cakeColors[Math.abs(Math.round(x)) % cakeColors.length], roughness: 0.35 });
        disposables.push(mat);
        const z = tp.z - (halfWidth + 5.8 + rng(x) * 3.5);
        const base = new THREE.Mesh(cakeBaseGeo, mat);
        base.scale.setScalar(sc);
        base.position.set(x, tp.y + 1.2 * sc, z);
        const top = new THREE.Mesh(cakeTopGeo, frostingMat);
        top.scale.setScalar(sc);
        top.position.set(x, tp.y + 3.0 * sc, z);
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.42 * sc, 12, 10), cherryMat);
        cherry.position.set(x, tp.y + 4.1 * sc, z);
        parent.add(base, top, cherry);
        if (Math.round(x) % 20 === 4) {
          const balloon = new THREE.Mesh(balloonGeo, cherryMat);
          balloon.position.set(x + 2, tp.y + 7.6, z);
          anim.bobbers.push({ obj: balloon, baseY: tp.y + 7.6, amp: 0.55, speed: 1.5, phase: x });
          parent.add(balloon);
        }
      }
      // Towering pastel macaron stacks (-Z) & single low macarons (+Z) + sculpted golden patisserie archways
      const patGoldMat = new THREE.MeshStandardMaterial({ color: '#f4c860', roughness: 0.2, metalness: 0.88, envMapIntensity: 1.5 });
      const creamFillMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.35 });
      const macShellGeo = new THREE.CylinderGeometry(1.18, 1.12, 0.44, 18);
      const macFillGeo = new THREE.CylinderGeometry(1.14, 1.14, 0.28, 18);
      const pArchGeo = new THREE.TorusGeometry(halfWidth + 1.8, 0.34, 10, 32, Math.PI);
      disposables.push(patGoldMat, creamFillMat, macShellGeo, macFillGeo, pArchGeo);
      for (const ax of [28, 62]) {
        const ap = sampleAt(ax);
        const arch = new THREE.Mesh(pArchGeo, patGoldMat);
        arch.position.set(ax, ap.y + 0.6, ap.z);
        arch.rotation.y = Math.PI / 2 + ap.yaw;
        parent.add(arch);
      }
      for (let x = 10; x < TRACK_LENGTH; x += 18) {
        sampleAt(x);
        const stacks = 3;
        for (let m = 0; m < stacks; m++) {
          const mCol = cakeColors[(Math.round(x) + m) % cakeColors.length];
          const mMat = new THREE.MeshStandardMaterial({ color: mCol, roughness: 0.38 });
          disposables.push(mMat);
          const mz = tp.z - (halfWidth + 3.2);
          const my = tp.y + m * 1.08;
          const bot = new THREE.Mesh(macShellGeo, mMat);
          bot.position.set(x, my + 0.22, mz);
          const fil = new THREE.Mesh(macFillGeo, creamFillMat);
          fil.position.set(x, my + 0.56, mz);
          const top = new THREE.Mesh(macShellGeo, mMat);
          top.position.set(x, my + 0.9, mz);
          parent.add(bot, fil, top);
        }
        // Low single macaron on +Z shoulder (height ~1.1m) for colorful edge charm without camera occlusion
        const fMat = new THREE.MeshStandardMaterial({ color: cakeColors[Math.round(x) % cakeColors.length], roughness: 0.38 });
        disposables.push(fMat);
        const fz = tp.z + (halfWidth + 2.8);
        const fBot = new THREE.Mesh(macShellGeo, fMat);
        fBot.position.set(x + 4, tp.y + 0.22, fz);
        const fFil = new THREE.Mesh(macFillGeo, creamFillMat);
        fFil.position.set(x + 4, tp.y + 0.56, fz);
        const fTop = new THREE.Mesh(macShellGeo, fMat);
        fTop.position.set(x + 4, tp.y + 0.9, fz);
        parent.add(fBot, fFil, fTop);
      }

      const s20 = sampleAt(20);
      addSignpost(parent, 20, s20.y, s20.z - halfWidth - 2.6, 0.3 + s20.yaw, 'PATISSERIE', '#c44880', '#fff8fb', '#ffe8a8', disposables);
      break;
    }

    case 'unicorn': {
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#faf6f2', roughness: 0.22, metalness: 0.14 });
      const barkTex = createBarkTexture(maxAnisotropy, '#6d4c3b', '#9b745d');
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88 });
      const cloudMat = new THREE.MeshStandardMaterial({ color: '#fff9fc', roughness: 0.9 });
      const crownColors = ['#2dd4bf', '#60a5fa', '#f472b6', '#fbbf24', '#c084fc'];
      const flowerColors = ['#ff1777', '#ffd600', '#00e5ff', '#ff6a00', '#b347ff'];
      const flowerGeo = new THREE.SphereGeometry(0.28, 8, 6);
      disposables.push(marbleMat, barkTex, trunkMat, cloudMat, flowerGeo);

      // Soft luminescent spectral rainbow anchored in fluffy clouds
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
          const cf = new THREE.Mesh(new THREE.SphereGeometry(2.6 + cl * 0.4, 14, 12), cloudMat);
          cf.scale.set(1.6, 0.75, 1.2);
          cf.position.set(endX + (cl - 1) * 2.4, 1.2, -halfWidth - 30 + (cl % 2) * 1.2);
          disposables.push(cf.geometry);
          parent.add(cf);
        }
      }

      for (let x = -6; x <= TRACK_LENGTH + 14; x += 2.8) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 2.0 + rng(x * 2.1 + side) * 3.8);
          const fMat = new THREE.MeshStandardMaterial({ color: flowerColors[Math.abs(Math.round(x * 3 + side)) % flowerColors.length], roughness: 0.45 });
          disposables.push(fMat);
          const fl = new THREE.Mesh(flowerGeo, fMat);
          fl.position.set(x, tp.y + 0.25, z);
          parent.add(fl);
        }
      }
      for (let x = -8; x <= TRACK_LENGTH + 14; x += 11) {
        sampleAt(x);
        const cMat = new THREE.MeshStandardMaterial({ color: crownColors[Math.abs(Math.round(x)) % crownColors.length], roughness: 0.6 });
        disposables.push(cMat);
        addOrganicDeciduousTree(parent, x, tp.y, tp.z - (halfWidth + 8.5 + rng(x) * 4), 0.95, trunkMat, cMat, disposables);
      }
      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 9.0;
        sampleAt(x);
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 5.2, 12), marbleMat);
        col.position.set(x, tp.y + 2.6, tp.z - (halfWidth + 2.4));
        const capMat = new THREE.MeshStandardMaterial({ color: crownColors[i % crownColors.length], emissive: new THREE.Color(crownColors[i % crownColors.length]), emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.35 });
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), capMat);
        cap.position.set(x, tp.y + 5.75, tp.z - (halfWidth + 2.4));
        anim.spinners.push({ obj: cap, axis: 'y', speed: 1.5 });
        anim.bobbers.push({ obj: cap, baseY: tp.y + 5.75, amp: 0.25, speed: 2.2, phase: i });
        // Low 1.1m marble pedestals with glowing crystals along +Z edge
        const lowCol = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.0, 12), marbleMat);
        lowCol.position.set(x + 4.0, tp.y + 0.5, tp.z + (halfWidth + 2.2));
        const lowGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), capMat);
        lowGem.position.set(x + 4.0, tp.y + 1.32, tp.z + (halfWidth + 2.2));
        anim.spinners.push({ obj: lowGem, axis: 'y', speed: -1.3 });

        const cloud = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), cloudMat);
        cloud.scale.set(1.8, 0.65, 1.2);
        cloud.position.set(x + 3.8, tp.y + 0.7, tp.z - (halfWidth + 5.8));
        anim.bobbers.push({ obj: cloud, baseY: tp.y + 0.7, amp: 0.12, speed: 1.1, phase: i * 0.7 });
        disposables.push(col.geometry, cap.geometry, capMat, lowCol.geometry, lowGem.geometry, cloud.geometry);
        parent.add(col, cap, lowCol, lowGem, cloud);
      }

      // Giant glowing amethyst & rose-quartz crystal spire clusters framing the -Z rainbow valley
      const crystalCols = ['#b066ff', '#ff6ec7', '#4de1ff'];
      const spireGeo = new THREE.ConeGeometry(0.75, 5.2, 6);
      disposables.push(spireGeo);
      for (const cx of [18, 42, 68, 84]) {
        sampleAt(cx);
        const cMat = new THREE.MeshPhysicalMaterial({
          color: crystalCols[cx % crystalCols.length],
          emissive: new THREE.Color(crystalCols[cx % crystalCols.length]),
          emissiveIntensity: 0.45,
          roughness: 0.12,
          clearcoat: 1.0,
        });
        disposables.push(cMat);
        for (let s = 0; s < 3; s++) {
          const sp = new THREE.Mesh(spireGeo, cMat);
          const sc = 0.72 + s * 0.25;
          sp.scale.set(sc, sc, sc);
          sp.position.set(cx + (s - 1) * 1.1, tp.y + 2.1 * sc, tp.z - (halfWidth + 11.5 + s * 0.8));
          sp.rotation.set((s - 1) * 0.18, s * 0.9, -0.22);
          parent.add(sp);
        }
      }
      break;
    }

    case 'nutcracker': {
      const stripe = createStripeTexture('#c51d35', '#fff1cf', maxAnisotropy, 1);
      stripe.repeat.set(1, 5);
      const red = new THREE.MeshStandardMaterial({ color: '#a5142d', roughness: 0.36, metalness: 0.14 });
      const velvet = new THREE.MeshStandardMaterial({ color: '#173d36', roughness: 0.78 });
      const royalBlue = new THREE.MeshStandardMaterial({ color: '#1c3b6e', roughness: 0.56, metalness: 0.15 });
      const gold = new THREE.MeshPhysicalMaterial({ color: '#f3c451', roughness: 0.18, metalness: 0.9, clearcoat: 0.65 });
      const marble = new THREE.MeshPhysicalMaterial({ color: '#ede3d1', roughness: 0.28, metalness: 0.08, clearcoat: 0.5 });
      const cream = new THREE.MeshStandardMaterial({ color: '#fff3da', roughness: 0.6 });
      const winGlowMat = new THREE.MeshStandardMaterial({
        color: '#ffe394',
        emissive: new THREE.Color('#ffaa38'),
        emissiveIntensity: 1.65,
      });
      disposables.push(stripe, red, velvet, royalBlue, gold, marble, cream, winGlowMat);
      anim.flickerMats.push({ mat: winGlowMat, base: 1.65, amp: 0.16, phase: 0.4, speed: 2.2 });

      // Helper: Extruded toothed brass clockwork gear silhouette (with inner hub hole & rim)
      const makeClockGearGeo = (outerR: number, teeth: number, thickness: number): THREE.ExtrudeGeometry => {
        const shape = new THREE.Shape();
        const rootR = outerR * 0.84;
        for (let t = 0; t < teeth; t++) {
          const a0 = (t / teeth) * Math.PI * 2;
          const step = (Math.PI * 2) / teeth;
          const p0 = a0;
          const p1 = a0 + step * 0.18;
          const p2 = a0 + step * 0.32;
          const p3 = a0 + step * 0.62;
          const p4 = a0 + step * 0.76;
          if (t === 0) shape.moveTo(Math.cos(p0) * rootR, Math.sin(p0) * rootR);
          else shape.lineTo(Math.cos(p0) * rootR, Math.sin(p0) * rootR);
          shape.lineTo(Math.cos(p1) * rootR, Math.sin(p1) * rootR);
          shape.lineTo(Math.cos(p2) * outerR, Math.sin(p2) * outerR);
          shape.lineTo(Math.cos(p3) * outerR, Math.sin(p3) * outerR);
          shape.lineTo(Math.cos(p4) * rootR, Math.sin(p4) * rootR);
        }
        shape.closePath();
        const hole = new THREE.Path();
        hole.absarc(0, 0, outerR * 0.56, 0, Math.PI * 2, true);
        shape.holes.push(hole);
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: thickness,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.04,
          bevelSegments: 2,
        });
        geo.center();
        geo.computeVertexNormals();
        return geo;
      };

      const bigGearGeo = makeClockGearGeo(2.05, 16, 0.28);
      const smallGearGeo = makeClockGearGeo(1.18, 12, 0.22);
      const colGeo = new THREE.CylinderGeometry(0.46, 0.56, 6.2, 16);
      const colCapGeo = makeRoundedBoxGeo(1.28, 0.42, 1.28, 0.08, 2);
      const archWinGeo = makeRoundedBoxGeo(1.65, 3.3, 0.26, 0.22, 3);
      const presentGeo = makeRoundedBoxGeo(1.12, 1.05, 1.12, 0.12, 3);
      const ribGeo = makeRoundedBoxGeo(1.18, 0.16, 1.18, 0.04, 2);
      disposables.push(bigGearGeo, smallGearGeo, colGeo, colCapGeo, archWinGeo, presentGeo, ribGeo);

      // Grand Royal Palace Wing Colonnade along -Z backdrop: fluted marble columns, glowing arched windows & domed clockwork towers
      const towerXs = [6, 28, 52, 76, 92];
      for (let i = 0; i < towerXs.length; i++) {
        const x = towerXs[i];
        sampleAt(x);
        const z = tp.z - (halfWidth + 11.4);
        const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 2.0, 18), marble);
        towerBase.position.set(x, tp.y + 1.0, z);
        const towerShaft = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.92, 6.2, 18), i % 2 === 0 ? red : royalBlue);
        towerShaft.position.set(x, tp.y + 5.1, z);
        towerShaft.castShadow = true;
        const cornice = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.16, 10, 22), gold);
        cornice.rotation.x = Math.PI / 2;
        cornice.position.set(x, tp.y + 8.2, z);
        const dome = new THREE.Mesh(
          new THREE.LatheGeometry(
            [
              new THREE.Vector2(0.0, 3.8),
              new THREE.Vector2(0.24, 2.7),
              new THREE.Vector2(1.15, 1.5),
              new THREE.Vector2(1.95, 0.45),
              new THREE.Vector2(1.82, 0.0),
            ],
            22
          ),
          gold
        );
        dome.position.set(x, tp.y + 8.25, z);
        dome.castShadow = true;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), cream);
        star.position.set(x, tp.y + 12.2, z);
        parent.add(towerBase, towerShaft, cornice, dome, star);
        disposables.push(towerBase.geometry, towerShaft.geometry, cornice.geometry, dome.geometry, star.geometry);

        // Tall arched stained-glass glow pane recessed flush onto the tower facade
        const win = new THREE.Mesh(archWinGeo, winGlowMat);
        win.position.set(x, tp.y + 4.8, z + 1.75);
        parent.add(win);
      }

      // Connecting Palace Colonnade Loggia spans between towers along -Z
      for (let i = 0; i < towerXs.length - 1; i++) {
        const xA = towerXs[i];
        const xB = towerXs[i + 1];
        const midX = (xA + xB) * 0.5;
        sampleAt(midX);
        const zWall = tp.z - (halfWidth + 11.8);
        const spanW = xB - xA - 3.6;
        if (spanW > 4) {
          const loggiaWall = new THREE.Mesh(makeRoundedBoxGeo(spanW, 6.2, 1.8, 0.14, 3), marble);
          loggiaWall.position.set(midX, tp.y + 3.1, zWall);
          loggiaWall.receiveShadow = true;
          const roofTrim = new THREE.Mesh(makeRoundedBoxGeo(spanW + 0.6, 0.45, 2.2, 0.1, 2), gold);
          roofTrim.position.set(midX, tp.y + 6.35, zWall);
          parent.add(loggiaWall, roofTrim);
          disposables.push(loggiaWall.geometry, roofTrim.geometry);

          for (const bayOffset of [-spanW * 0.28, 0, spanW * 0.28]) {
            const bx = midX + bayOffset;
            sampleAt(bx);
            const col = new THREE.Mesh(colGeo, marble);
            col.position.set(bx - 1.5, tp.y + 3.1, tp.z - (halfWidth + 10.4));
            const cap = new THREE.Mesh(colCapGeo, gold);
            cap.position.set(bx - 1.5, tp.y + 6.1, tp.z - (halfWidth + 10.4));
            const pane = new THREE.Mesh(archWinGeo, winGlowMat);
            pane.position.set(bx, tp.y + 3.55, zWall + 0.85);
            parent.add(col, cap, pane);
          }
        }
      }

      // Meshed Twin Brass Clockwork Gears spinning in counterpoint on ornamental pedestals along -Z
      for (const gx of [17, 40, 64, 84]) {
        sampleAt(gx);
        const gz = tp.z - (halfWidth + 6.8);
        const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.1, 14), marble);
        ped.position.set(gx, tp.y + 1.05, gz);
        const gBig = new THREE.Mesh(bigGearGeo, gold);
        gBig.position.set(gx, tp.y + 4.3, gz);
        const spokeL = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), gold);
        spokeL.rotation.z = Math.PI / 4;
        const spokeR = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.6, 8), gold);
        spokeR.rotation.z = -Math.PI / 4;
        gBig.add(spokeL, spokeR);
        const gemHub = new THREE.Mesh(new THREE.OctahedronGeometry(0.44, 0), red);
        gBig.add(gemHub);

        const gSmall = new THREE.Mesh(smallGearGeo, gold);
        gSmall.position.set(gx + 2.55, tp.y + 3.3, gz + 0.18);
        const sHub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 12), royalBlue);
        sHub.rotation.x = Math.PI / 2;
        gSmall.add(sHub);

        anim.spinners.push({ obj: gBig, axis: 'z', speed: 0.42 });
        anim.spinners.push({ obj: gSmall, axis: 'z', speed: -0.68 });
        parent.add(ped, gBig, gSmall);
        disposables.push(ped.geometry, spokeL.geometry, spokeR.geometry, gemHub.geometry, sHub.geometry);
      }

      // Ceremonial Triumphal Palace Arches spanning cleanly from marble curb plinths on both sides
      for (const ax of [22, 46, 72]) {
        sampleAt(ax);
        const archSpan = new THREE.Mesh(new THREE.TorusGeometry(halfWidth + 1.35, 0.32, 12, 40, Math.PI), gold);
        archSpan.rotation.y = Math.PI / 2 + tp.yaw;
        archSpan.position.set(ax, tp.y + 1.6, tp.z);
        archSpan.castShadow = true;
        parent.add(archSpan);
        disposables.push(archSpan.geometry);

        // Twin fluted marble+candy plinth pillars supporting the arch on -Z and low marble socket on +Z
        const pBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 2.2, 14), marble);
        pBack.position.set(ax, tp.y + 1.1, tp.z - (halfWidth + 1.35));
        const pFront = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 1.75, 14), marble);
        pFront.position.set(ax, tp.y + 0.88, tp.z + (halfWidth + 1.35));
        parent.add(pBack, pFront);
        disposables.push(pBack.geometry, pFront.geometry);

        // Heraldic crimson & sapphire velvet pennants hanging cleanly on -Z backdrop pole
        const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 4.6, 12), new THREE.MeshStandardMaterial({ map: stripe, roughness: 0.3 }));
        bannerPole.position.set(ax, tp.y + 3.9, tp.z - (halfWidth + 2.3));
        const pennant = new THREE.Mesh(makeRoundedBoxGeo(0.1, 1.8, 0.9, 0.04, 2), ax % 4 === 2 ? red : royalBlue);
        pennant.position.set(ax, tp.y + 5.1, tp.z - (halfWidth + 1.75));
        parent.add(bannerPole, pennant);
        disposables.push(bannerPole.geometry, bannerPole.material as THREE.Material, pennant.geometry);
      }

      // Cross-laced Toy Parade Drums, Wrapped Royal Gifts & Christmas Pines (strictly clear of GLTF horses at 14/48/82)
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.4;
        sampleAt(x);
        const z = tp.z + side * (halfWidth + 2.75);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.94, 18), i % 3 === 0 ? red : i % 3 === 1 ? royalBlue : velvet);
        drum.position.set(x, tp.y + 0.48, z);
        const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 8, 22), gold);
        rimTop.rotation.x = Math.PI / 2;
        rimTop.position.set(x, tp.y + 0.95, z);
        const rimBot = rimTop.clone();
        rimBot.position.y = tp.y + 0.04;
        const drumHead = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 18), cream);
        drumHead.position.set(x, tp.y + 0.96, z);
        // Crossed wooden drumsticks resting atop the drumhead
        const stickMat = cream;
        const ds1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.92, 8), stickMat);
        ds1.rotation.set(Math.PI / 2, 0, 0.55);
        ds1.position.set(x, tp.y + 1.02, z);
        const ds2 = ds1.clone();
        ds2.rotation.z = -0.55;
        parent.add(drum, rimTop, rimBot, drumHead, ds1, ds2);
        disposables.push(drum.geometry, rimTop.geometry, drumHead.geometry, ds1.geometry);

        const present = new THREE.Mesh(presentGeo, i % 2 ? cream : red);
        present.position.set(x + 1.9, tp.y + 0.52, z + side * 0.4);
        const ribbon = new THREE.Mesh(ribGeo, gold);
        ribbon.position.copy(present.position);
        parent.add(present, ribbon);

        if (side < 0) {
          addDecoratedTree(parent, x - 2.2, z - 4.4, 1.05, disposables, anim, '#113c30', true, true, tp.y);
        }
      }

      const soldierSign = sampleAt(18);
      addSignpost(parent, 18, soldierSign.y, soldierSign.z - halfWidth - 2.7, soldierSign.yaw + 0.3, 'TOY SOLDIER SQUARE', '#a71932', '#fff4d8', '#f4c451', disposables);
      const palaceSign = sampleAt(66);
      addSignpost(parent, 66, palaceSign.y, palaceSign.z - halfWidth - 2.7, palaceSign.yaw + 0.25, 'ROYAL CLOCKWORK PALACE', '#173d36', '#fff4d8', '#f4c451', disposables);
      addLanternRow(parent, theme, halfWidth, 12, '#ffd77a', '#d9aa42', disposables, anim);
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

      for (let i = 0; i < 10; i++) {
        const hx = 4 + i * 9.2 + (rng(i * 2.1) - 0.5) * 1.4;
        sampleAt(hx);
        const hz = tp.z - (halfWidth + 9.4 + (i % 3) * 2.2);
        addGingerbreadBuilding(
          parent, hx, tp.y, hz, tp.yaw, 0.9 + (i % 3) * 0.14,
          i, i % 2 === 0 ? gbWallA : gbWallB, i % 3 === 0 ? mintTex : stripeTex, disposables, anim
        );
      }
      const s14 = sampleAt(14);
      addSignpost(parent, 14, s14.y, s14.z - halfWidth - 2.6, 0.35 + s14.yaw, 'BAKERY', '#9e471e', '#fff8ee', '#f5cb66', disposables);
      const s54 = sampleAt(54);
      addSignpost(parent, 54, s54.y, s54.z - halfWidth - 2.6, 0.25 + s54.yaw, 'SUGAR LN', '#c42436', '#fff8ee', '#fff0d6', disposables);

      const lolliColors = ['#e03545', '#27a86c', '#f5b82e', '#9254c4'];
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.5 });
      const marshMat = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.9 });
      disposables.push(stickMat, marshMat);
      for (let x = 3; x < TRACK_LENGTH; x += 7) {
        sampleAt(x);
        for (const side of [-1, 1]) {
          const roll = rng(x * 3 + side * 11);
          const zOff = halfWidth + 2.4 + roll * 2.8;
          if (side < 0 && roll < 0.36) {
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
      addVillageCottage(parent, 44, c44.y, c44.z - halfWidth - 12.6, c44.yaw, 1.05, chaletTex, '#4c3424', disposables, anim);
      const c76 = sampleAt(76);
      addVillageCottage(parent, 76, c76.y, c76.z - halfWidth - 11, c76.yaw, 1.15, chaletTex, '#2b4a68', disposables, anim);

      const hats = ['#1d222b', '#c82832', '#1f7a4c', '#2864a8'];
      const scarves = ['#c82832', '#f0a630', '#2882c8', '#9c3fa8'];
      const bergGeo = createFacetedIcebergGeo(1.1, 4.4);
      disposables.push(bergGeo);

      for (let i = 0; i < 12; i++) {
        const sx = 5 + i * 7.8;
        sampleAt(sx);
        if (i % 2 === 0) {
          const side = i % 4 === 0 ? -1 : 1;
          addSpectatorSnowman(parent, sx, tp.z + side * (halfWidth + 3.2), side > 0 ? -Math.PI / 2 : Math.PI / 2, hats[i % 4], scarves[i % 4], disposables, tp.y);
        } else {
          const spire = new THREE.Mesh(bergGeo, iceMat);
          spire.position.set(sx, tp.y + 2.1, tp.z - (halfWidth + 3.4));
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
      addVillageCottage(parent, 34, c34.y, c34.z - halfWidth - 12.2, c34.yaw, 1.1, creamHouse, '#5e1a20', disposables, anim, 6.0, 3.8);
      const c60 = sampleAt(60);
      addVillageCottage(parent, 60, c60.y, c60.z - halfWidth - 11.8, c60.yaw, 1.2, redHouse, '#471219', disposables, anim, 7.0, 4.4);
      const c82 = sampleAt(82);
      addVillageCottage(parent, 82, c82.y, c82.z - halfWidth - 12.0, c82.yaw, 1.08, creamHouse, '#1b4730', disposables, anim, 6.2, 3.9);

      const s18 = sampleAt(18);
      addSignpost(parent, 18, s18.y, s18.z - halfWidth - 2.6, 0.3 + s18.yaw, 'NORTH POLE', '#a81c28', '#fff8ee', '#f5cb66', disposables);
      const s58 = sampleAt(58);
      addSignpost(parent, 58, s58.y, s58.z - halfWidth - 2.6, 0.25 + s58.yaw, 'TOY SHOP', '#1f6a40', '#fff8ee', '#f5cb66', disposables);

      for (let x = 8; x < TRACK_LENGTH; x += 14) {
        sampleAt(x);
        const yPole = tp.y;
        const zPoleBase = tp.z;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.8, 12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.32 }));
        pole.position.set(x, yPole + 1.9, zPoleBase - (halfWidth + 1.8));
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 10), goldMat);
        orb.position.set(x, yPole + 4.0, zPoleBase - (halfWidth + 1.8));
        // Low 1.2m peppermint curb bollard on +Z camera shoulder
        const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.15, 12), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.32 }));
        fPole.position.set(x, yPole + 0.58, zPoleBase + (halfWidth + 1.65));
        const fOrb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), goldMat);
        fOrb.position.set(x, yPole + 1.26, zPoleBase + (halfWidth + 1.65));
        disposables.push(pole.geometry, pole.material as THREE.Material, orb.geometry, fPole.geometry, fPole.material as THREE.Material, fOrb.geometry);
        parent.add(pole, orb, fPole, fOrb);

        const pNext = sampleAt(x + 6);
        if (x % 28 === 8) {
          for (const side of [-1, 1]) {
            const mBox = new THREE.Mesh(mBoxGeo, boxMat);
            mBox.position.set(x + 6, pNext.y + 0.9, pNext.z + side * (halfWidth + 3.2));
            const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12, 1, false, 0, Math.PI), boxMat);
            dome.rotation.z = Math.PI / 2;
            dome.rotation.y = Math.PI / 2;
            dome.position.set(x + 6, pNext.y + 1.7, pNext.z + side * (halfWidth + 3.2));
            disposables.push(dome.geometry);
            parent.add(mBox, dome);
          }
        } else {
          addDecoratedTree(parent, x + 6, pNext.z - (halfWidth + 5.6), 1.15, disposables, anim, '#1a5236', true, true, pNext.y);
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
      addGrandstand(parent, 24, g24.y, g24.z - halfWidth - 9.5, g24.yaw, 16, standMat, bannerMat, goldMat, disposables);
      const g64 = sampleAt(68);
      addGrandstand(parent, 68, g64.y, g64.z - halfWidth - 9.5, g64.yaw, 16, standMat, bannerMat, goldMat, disposables);

      for (let x = 8; x < TRACK_LENGTH; x += 10) {
        sampleAt(x);
        const yS = tp.y;
        const zS = tp.z;
        // Full 4.2m slalom poles on -Z, low 1.35m slalom markers on +Z
        const slalomB = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 8), x % 20 === 8 ? bannerMat : goldMat);
        slalomB.position.set(x, yS + 2.1, zS - (halfWidth + 1.2));
        slalomB.rotation.x = 0.14;
        const flagB = new THREE.Mesh(flagGeo, x % 20 === 8 ? bannerMat : goldMat);
        flagB.position.set(x, yS + 3.6, zS - (halfWidth + 1.7));

        const slalomF = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.35, 8), x % 20 === 8 ? bannerMat : goldMat);
        slalomF.position.set(x, yS + 0.68, zS + (halfWidth + 1.2));
        slalomF.rotation.x = -0.14;
        disposables.push(slalomB.geometry, slalomF.geometry);
        parent.add(slalomB, flagB, slalomF);

        for (const side of [-1, 1]) {
          const pNext = sampleAt(x + 4.5);
          const flare = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), flareMat);
          flare.position.set(x + 4.5, pNext.y + 0.45, pNext.z + side * (halfWidth + 1.6));
          disposables.push(flare.geometry);
          parent.add(flare);
        }
      }
      const c48 = sampleAt(48);
      addVillageCottage(parent, 48, c48.y, c48.z - halfWidth - 13, c48.yaw, 1.25, lodgeTex, '#473022', disposables, anim, 7.6, 4.2);
      const s14 = sampleAt(14);
      addSignpost(parent, 14, s14.y, s14.z - halfWidth - 2.8, 0.3 + s14.yaw, 'SUMMIT RUN', '#702648', '#fff5ea', '#f5cb66', disposables);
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
        const bx = 6 + i * 11.2;
        sampleAt(bx);
        addVillageCottage(parent, bx, tp.y, tp.z - (halfWidth + 10.2 + (i % 2) * 1.4), tp.yaw, 1.05 + (i % 2) * 0.18, i % 2 === 0 ? brickA : brickB, '#242936', disposables, anim, 6.2, 4.2);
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

      for (let i = 0; i < 9; i++) {
        const x = 6 + i * 10.2;
        sampleAt(x);
        const [a, b] = colors[i % colors.length];
        const awnTex = createStripeTexture(a, b, maxAnisotropy, 2);
        const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.62 });
        disposables.push(awnTex, awnMat);

        const stall = new THREE.Group();
        stall.position.set(x, tp.y, tp.z - (halfWidth + 4.8));
        stall.rotation.y = tp.yaw;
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

        for (const side of [-1, 1]) {
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.25, 12), barrelMat);
          barrel.position.set(x + 3.8, tp.y + 0.62, tp.z + side * (halfWidth + 2.7));
          disposables.push(barrel.geometry);
          parent.add(barrel);
        }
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

      const t68 = sampleAt(68);
      addDecoratedTree(parent, 68, t68.z - halfWidth - 11.5, 1.75, disposables, anim, '#1a5236', true, true, t68.y);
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
        const x = 5 + i * 6.5;
        sampleAt(x);
        const [pCol, sCol] = giftColors[i % giftColors.length];
        const wrapTex = createGiftWrapTexture(pCol, sCol, i);
        const boxMat = new THREE.MeshPhysicalMaterial({ map: wrapTex, roughness: 0.2, clearcoat: 0.85, envMapIntensity: 1.4 });
        disposables.push(wrapTex, boxMat);

        if (i % 4 === 1) {
          const zBack = tp.z - (halfWidth + 3.2);
          const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 12), blackMat);
          legs.position.set(x, tp.y + 1.1, zBack);
          const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 2.4, 14), redMat);
          coat.position.set(x, tp.y + 3.2, zBack);
          coat.castShadow = true;
          const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.5, 14), blackMat);
          hat.position.set(x, tp.y + 5.4, zBack);
          const headMat = new THREE.MeshStandardMaterial({ color: '#f2c7a5', roughness: 0.6 });
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), headMat);
          head.position.set(x, tp.y + 4.5, zBack);
          disposables.push(legs.geometry, coat.geometry, hat.geometry, head.geometry, headMat);
          parent.add(legs, coat, hat, head);
        } else {
          const side = i % 2 === 0 ? -1 : 1;
          const s = side > 0 ? 1.15 : 1.6 + rng(i * 3.3) * 1.1;
          const b1 = new THREE.Mesh(makeRoundedBoxGeo(s, s * 0.9, s, 0.1, 2), boxMat);
          b1.position.set(x, tp.y + s * 0.45, tp.z + side * (halfWidth + 3.2));
          b1.rotation.y = rng(i) * 0.9;
          b1.castShadow = true;
          const rib = new THREE.Mesh(makeRoundedBoxGeo(s + 0.08, s * 0.95, 0.25, 0.05, 2), goldMat);
          rib.position.copy(b1.position);
          rib.rotation.y = b1.rotation.y;
          const bow = new THREE.Mesh(new THREE.TorusKnotGeometry(s * 0.2, 0.06, 28, 6), goldMat);
          bow.position.set(x, tp.y + s * 0.98, tp.z + side * (halfWidth + 3.2));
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
      const poleMat = new THREE.MeshPhysicalMaterial({ map: stripeTex, roughness: 0.2, clearcoat: 0.95, envMapIntensity: 1.4 });
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.5 });
      const sweetColors = ['#ff6b9d', '#4ad4a5', '#ffd24d', '#b570f5', '#ff8552'];
      disposables.push(stripeTex, poleMat, stickMat);

      for (let i = 0; i < 16; i++) {
        const x = 4 + i * 5.8;
        sampleAt(x);
        if (i % 3 === 0) {
          const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.2, 14), poleMat);
          cane.position.set(x, tp.y + 2.6, tp.z - (halfWidth + 2.0));
          cane.castShadow = true;
          const hook = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 12, 18, Math.PI), poleMat);
          hook.position.set(x + 0.95, tp.y + 5.2, tp.z - (halfWidth + 2.0));
          disposables.push(cane.geometry, hook.geometry);
          parent.add(cane, hook);
        } else if (i % 3 === 1) {
          const col = sweetColors[i % sweetColors.length];
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 8), stickMat);
          tr.position.set(x, tp.y + 1.9, tp.z - (halfWidth + 4.4));
          const puffMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
          const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(1.7, 2), puffMat);
          puff.position.set(x, tp.y + 4.4, tp.z - (halfWidth + 4.4));
          anim.bobbers.push({ obj: puff, baseY: tp.y + 4.4, amp: 0.14, speed: 1.8, phase: i });
          disposables.push(tr.geometry, puff.geometry, puffMat);
          parent.add(tr, puff);
        } else {
          const side = i % 2 === 0 ? -1 : 1;
          const mCol = sweetColors[(i + 2) % sweetColors.length];
          const mat = new THREE.MeshPhysicalMaterial({ color: mCol, roughness: 0.28, clearcoat: 0.65 });
          const cream = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.36, 18), stickMat);
          cream.position.set(x, tp.y + 0.65, tp.z + side * (halfWidth + 3.2));
          const bot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 0.4, 18), mat);
          bot.position.set(x, tp.y + 0.28, tp.z + side * (halfWidth + 3.2));
          const top = bot.clone();
          top.position.y = tp.y + 1.0;
          disposables.push(mat, cream.geometry, bot.geometry);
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
      addVillageCottage(parent, 46, e46.y, e46.z - halfWidth - 11.4, e46.yaw, 1.12, woodTex, '#a82230', disposables, anim);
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
      addSignpost(parent, 62, s62.y, s62.z - halfWidth - 2.6, 0.25 + s62.yaw, 'TOYS', '#a82230', '#fff8ee', '#f5cb66', disposables);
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
        const x = 6 + i * 8.8;
        sampleAt(x);
        if (i % 2 === 0) {
          const spire = new THREE.Mesh(spireGeo, iceMat);
          spire.position.set(x, tp.y + 2.8, tp.z - (halfWidth + 4.4));
          spire.rotation.z = (rng(i) - 0.5) * 0.22;
          parent.add(spire);
        } else {
          const side = i % 4 === 1 ? 1 : -1;
          const bowl = new THREE.Mesh(brazierGeo, stoneMat);
          bowl.position.set(x, tp.y + 0.35, tp.z + side * (halfWidth + 3.0));
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.35, 8), fireMat);
          flame.position.set(x, tp.y + 1.15, tp.z + side * (halfWidth + 3.0));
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
        const x = 5 + i * 6.4;
        sampleAt(x);
        addDecoratedTree(parent, x, tp.z - (halfWidth + 3.6 + (i % 2) * 2.4), 0.92 + (i % 3) * 0.26, disposables, anim, palette[i % palette.length], true, true, tp.y);

        const side = i % 2 === 1 ? 1 : -1;
        const om = new THREE.MeshPhysicalMaterial({ color: orbColors[i % orbColors.length], roughness: 0.1, metalness: 0.88, clearcoat: 1.0, envMapIntensity: 1.6 });
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), om);
        const oNext = sampleAt(x + 2.8);
        orb.position.set(x + 2.8, oNext.y + 0.72, oNext.z + side * (halfWidth + 2.2));
        orb.castShadow = true;
        disposables.push(om, orb.geometry);
        parent.add(orb);
      }
      const tm = sampleAt(TRACK_LENGTH * 0.5);
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, tm.z - halfWidth - 13, 2.15, disposables, anim, '#1a5a3a', true, true, tm.y);
      addPineForest(parent, theme, halfWidth + 8, '#184032', 58, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffdf88', '#2a3830', disposables, anim);
      break;
    }

    default: {
      // 'train' Railway Express
      const stationTex = createCottageWallTexture('#7a3228', maxAnisotropy, true);
      const signalMat = new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.38, metalness: 0.72 });
      const greenGlow = new THREE.MeshStandardMaterial({ color: '#4aff96', emissive: new THREE.Color('#19c462'), emissiveIntensity: 1.7 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.9 });
      disposables.push(stationTex, signalMat, greenGlow, woodMat);
      anim.flickerMats.push({ mat: greenGlow, base: 1.7, amp: 0.35, phase: 0.3, speed: 2.2 });

      const st22 = sampleAt(22);
      addVillageCottage(parent, 22, st22.y, st22.z - halfWidth - 10.5, st22.yaw, 1.25, stationTex, '#2b3545', disposables, anim, 8.8, 4.2);
      const st70 = sampleAt(70);
      addVillageCottage(parent, 70, st70.y, st70.z - halfWidth - 11.2, st70.yaw, 1.15, stationTex, '#2b3545', disposables, anim, 7.6, 4.0);

      const wt48 = sampleAt(48);
      const wt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 16), woodMat);
      wt.position.set(48, wt48.y + 5.2, wt48.z - halfWidth - 9.2);
      const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.0, 16), signalMat);
      wtRoof.position.set(48, wt48.y + 7.8, wt48.z - halfWidth - 9.2);
      const wtLegs = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.6, 8), signalMat);
      wtLegs.position.set(48, wt48.y + 1.8, wt48.z - halfWidth - 9.2);
      disposables.push(wt.geometry, wtRoof.geometry, wtLegs.geometry);
      parent.add(wt, wtRoof, wtLegs);

      for (let x = 12; x < TRACK_LENGTH; x += 22) {
        sampleAt(x);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8), signalMat);
        pole.position.set(x, tp.y + 2.3, tp.z - (halfWidth + 1.8));
        const light = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), greenGlow);
        light.position.set(x, tp.y + 4.3, tp.z - (halfWidth + 1.8));
        // Dwarf railway signal on +Z shoulder (1.15m)
        const dPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.95, 8), signalMat);
        dPole.position.set(x, tp.y + 0.48, tp.z + (halfWidth + 1.75));
        const dLight = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), greenGlow);
        dLight.position.set(x, tp.y + 1.08, tp.z + (halfWidth + 1.75));
        disposables.push(pole.geometry, light.geometry, dPole.geometry, dLight.geometry);
        parent.add(pole, light, dPole, dLight);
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
      addSignpost(parent, 16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'ST. NICHOLAS', '#204d7a', '#fff8ee', '#f2c45a', disposables);
      addPineForest(parent, theme, halfWidth + 5, '#214a3e', 58, disposables);
      addLanternRow(parent, theme, halfWidth, 14, '#ffe088', '#282d38', disposables, anim);
      break;
    }
  }
}

const SKY_PALETTES: Record<RaceThemeId, { day: [string, string, string]; night: [string, string, string] }> = {
  nutcracker: { day: ['#143470', '#c7d9f2', '#e0d2ba'], night: ['#080f2e', '#2d1646', '#6b2c4e'] },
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
  elf: { day: ['#17917a', '#baf9e8', '#75cdb4'], night: ['#061b1c', '#134444', '#357d72'] },
  donkey: { day: ['#1584d8', '#ffe8bd', '#dc7d3b'], night: ['#1e0e18', '#4c1e2a', '#824322'] },
  reindeer: { day: ['#1078c9', '#baedff', '#8cd4f4'], night: ['#03091b', '#0d284f', '#4079aa'] },
  unicorn: { day: ['#1c9ce8', '#ffe0f6', '#7ee691'], night: ['#14082b', '#2f1559', '#377356'] },
  duck: { day: ['#0f8de2', '#c8f4ff', '#4eba54'], night: ['#081930', '#153a5e', '#225c36'] },
  car: { day: ['#1d84ce', '#caeaff', '#2a6c44'], night: ['#070d19', '#141f36', '#173e27'] },
};

/**
 * Round off the visible primitive silhouettes used by scenery, gates and
 * trackside details. Keep instanced crowd geometry untouched for phone FPS.
 * Reuse each refined geometry so repeated props do not multiply GPU memory.
 */
function refineWorldPrimitives(
  root: THREE.Object3D,
  laneCount: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const cache = new Map<THREE.BufferGeometry, THREE.BufferGeometry>();
  const detailed = laneCount <= 16;

  root.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || !mesh.geometry) return;
    const source = mesh.geometry;
    const p = (source as THREE.BufferGeometry & { parameters?: Record<string, any> }).parameters;
    if (!p) return;

    let refined = cache.get(source);
    if (!refined) {
      switch (source.type) {
        case 'SphereGeometry':
          refined = new THREE.SphereGeometry(
            p.radius, Math.max(p.widthSegments ?? 8, detailed ? 32 : 24),
            Math.max(p.heightSegments ?? 6, detailed ? 24 : 18),
            p.phiStart, p.phiLength, p.thetaStart, p.thetaLength
          );
          break;
        case 'CylinderGeometry':
          refined = new THREE.CylinderGeometry(
            p.radiusTop, p.radiusBottom, p.height,
            Math.max(p.radialSegments ?? 8, detailed ? 24 : 20),
            Math.max(p.heightSegments ?? 1, 2),
            p.openEnded, p.thetaStart, p.thetaLength
          );
          break;
        case 'ConeGeometry':
          refined = new THREE.ConeGeometry(
            p.radius, p.height, Math.max(p.radialSegments ?? 8, detailed ? 24 : 20),
            Math.max(p.heightSegments ?? 1, 2), p.openEnded, p.thetaStart, p.thetaLength
          );
          break;
        case 'CapsuleGeometry':
          refined = new THREE.CapsuleGeometry(
            p.radius, p.length, Math.max(p.capSegments ?? 4, 8),
            Math.max(p.radialSegments ?? 8, detailed ? 18 : 14)
          );
          break;
        case 'TorusGeometry':
          refined = new THREE.TorusGeometry(
            p.radius, p.tube, Math.max(p.radialSegments ?? 8, 14),
            Math.max(p.tubularSegments ?? 12, detailed ? 36 : 28), p.arc
          );
          break;
        case 'LatheGeometry':
          if (Array.isArray(p.points)) {
            refined = new THREE.LatheGeometry(
              p.points, Math.max(p.segments ?? 12, detailed ? 32 : 24),
              p.phiStart, p.phiLength
            );
          }
          break;
      }
      if (refined) {
        cache.set(source, refined);
        disposables.push(refined);
      }
    }

    if (refined) mesh.geometry = refined;
  });
}

export function buildRaceWorld(
  scene: THREE.Scene,
  event: RaceEventDef,
  laneCount: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  lightingMode: LightingMode = 'auto',
  qualityProfile?: ResolvedQualityProfile
): WorldHandles {
  const disposables: Array<{ dispose: () => void; userData?: Record<string, unknown> }> = [];
  const anim = makeAnimators(disposables, event.id);
  const group = new THREE.Group();
  scene.add(group);

  const segX = qualityProfile?.terrainSegmentsX ?? (isSoftwareGl ? 80 : 180);
  const segZ = qualityProfile?.terrainSegmentsZ ?? (isSoftwareGl ? 48 : 112);
  const shadowMapSize = qualityProfile?.shadowMapSize ?? (isSoftwareGl ? 0 : 2048);
  const particleScale = qualityProfile?.particleScale ?? (isSoftwareGl ? 0.4 : 1.0);
  const castWorldShadows = shadowMapSize > 0 && !isSoftwareGl;

  const trackHalfWidth = computeTrackHalfWidth(laneCount);
  const defaultNight = ['nutcracker', 'reindeer', 'penguin', 'polarbear', 'car', 'elf', 'santa', 'caroler', 'gifts', 'tree', 'train', 'market', 'turkey'].includes(event.id);
  const isNight = lightingMode === 'day' ? false : lightingMode === 'night' ? true : defaultNight;
  const [skyTopHex, skyHorizonHex, groundBounceHex] = SKY_PALETTES[event.id][isNight ? 'night' : 'day'];

  // Clean distance fog far behind racing pack for depth separation without haze
  scene.fog = new THREE.Fog(skyHorizonHex, 118, 265);
  scene.background = new THREE.Color(skyHorizonHex);

  const skyTex = createSkyDomeTexture(skyTopHex, skyHorizonHex, isNight);
  const skyGeo = new THREE.SphereGeometry(360, 44, 24);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  disposables.push(skyTex, skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(TRACK_LENGTH * 0.5, 0, 0);
  group.add(skyDome);

  // Calibrated 4-point Studio Day/Night lighting rig with soft shadows and fill separation
  const hemi = new THREE.HemisphereLight(skyHorizonHex, groundBounceHex, isNight ? 0.92 : 1.08);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(isNight ? '#e9f1ff' : '#fff3df', isNight ? 1.85 : 2.05);
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = castWorldShadows;
  keyLight.shadow.mapSize.width = Math.max(512, shadowMapSize || 512);
  keyLight.shadow.mapSize.height = Math.max(512, shadowMapSize || 512);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 115;
  keyLight.shadow.camera.left = -26;
  keyLight.shadow.camera.right = 26;
  keyLight.shadow.camera.top = 24;
  keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.bias = -0.00028;
  keyLight.shadow.normalBias = 0.022;
  keyLight.shadow.radius = 3.5;
  group.add(keyLight);
  group.add(keyLight.target);

  // Soft camera-side bounce fill light so plush fabrics & faces never have harsh dark undersides
  const fillLight = new THREE.DirectionalLight(isNight ? '#8bb6f2' : '#d9edff', isNight ? 0.44 : 0.5);
  fillLight.position.set(-16, 14, 28);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight(
    event.id === 'reindeer' || event.id === 'penguin' || event.id === 'polarbear' ? '#00ffc8'
    : event.id === 'unicorn' || event.id === 'candy' || event.id === 'cake' ? '#ff6ec7'
    : event.id === 'car' ? '#ffd040'
    : '#ffdba8',
    isNight ? 0.94 : 0.8
  );
  rimLight.position.set(-22, 18, -28);
  group.add(rimLight);

  const finishProf = getTrackProfile(event.id, TRACK_FINISH_X + 4);
  const finishGlow = new THREE.PointLight('#ffd97a', isNight ? 3.8 : 1.9, 30, 1.4);
  finishGlow.position.set(TRACK_FINISH_X + 4, finishProf.y + 8, finishProf.z);
  group.add(finishGlow);

  // Sculpted organic undulating terrain + distant horizon mountain ring + curved 3D track curbs
  const terrainMat = addSculptedTerrain(group, event.id, trackHalfWidth, maxAnisotropy, segX, segZ, disposables);
  addDistantHorizon(group, event.id, isNight, disposables);
  addTrackCurbs(group, event.id, trackHalfWidth, maxAnisotropy, disposables);

  // Sculpted curved & banked track ribbon preserving crisp lane, bump & true normal relief
  const trackTexture = createTrackTexture(event.id, laneCount, maxAnisotropy);
  const trackBump = createTrackBumpTexture(event.id, laneCount, maxAnisotropy);
  const trackNormal = createTrackNormalTexture(event.id, laneCount, maxAnisotropy);
  const trackRough = createTrackRoughnessTexture(event.id, laneCount, maxAnisotropy);
  const trackLen = TRACK_LENGTH + 34;
  const trackXOffset = TRACK_LENGTH * 0.5 - 2;
  const trackGeo = new THREE.PlaneGeometry(trackLen, trackHalfWidth * 2, Math.max(96, segX), 24);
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

  const trackMat = event.id === 'duck' || event.id === 'penguin' || event.id === 'reindeer' || event.id === 'polarbear'
    ? new THREE.MeshPhysicalMaterial({
        map: trackTexture,
        bumpMap: trackBump,
        bumpScale: event.id === 'duck' ? 0.1 : 0.05,
        normalMap: trackNormal,
        normalScale: new THREE.Vector2(event.id === 'duck' ? 0.9 : 0.65, event.id === 'duck' ? 0.9 : 0.65),
        roughnessMap: trackRough,
        roughness: event.id === 'penguin' || event.id === 'polarbear' ? 0.12 : 0.16,
        metalness: event.id === 'penguin' || event.id === 'polarbear' ? 0.3 : 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.09,
        reflectivity: 0.94,
        envMapIntensity: 1.9,
      })
    : new THREE.MeshStandardMaterial({
        map: trackTexture,
        bumpMap: trackBump,
        bumpScale: event.id === 'gingerbread' || event.id === 'caroler' || event.id === 'market' ? 0.14 : 0.06,
        normalMap: trackNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: trackRough,
        roughness: 1.0,
        metalness: event.id === 'train' ? 0.22 : 0.05,
        envMapIntensity: 1.05,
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
  addFestoonStringLights(group, trackHalfWidth, event.id, disposables, anim);
  addTracksideSpectators(group, trackHalfWidth, event.id, disposables, anim);
  addWorldScenery(group, trackHalfWidth, event, isNight, maxAnisotropy, disposables, anim);
  refineWorldPrimitives(group, laneCount, disposables);
  flushBlinkBulbs(group, anim, disposables, 0.18);

  // Atmospheric particle system using soft glowing sprite textures
  const particleCount = Math.max(70, Math.round(420 * particleScale));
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
    event.id === 'gingerbread' || event.id === 'gifts' || event.id === 'nutcracker' ? '#ffe5ad'
    : event.id === 'unicorn' || event.id === 'cake' || event.id === 'candy' ? '#ffddf5'
    : event.id === 'donkey' ? '#f5d8a8'
    : event.id === 'duck' ? '#dff6ff'
    : event.id === 'polarbear' ? '#e2f9ff'
    : event.id === 'car' ? '#ffd080'
    : '#ffffff';
  const pMat = new THREE.PointsMaterial({
    map: pSprite,
    color: pColor,
    size: spriteKind === 'sparkle' ? 0.7 : spriteKind === 'flake' ? 0.8 : 0.48,
    transparent: true,
    opacity: spriteKind === 'soft' ? 0 : event.id === 'donkey' || event.id === 'car' ? 0.62 : 0.88,
    depthWrite: false,
    blending: spriteKind === 'sparkle' ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  disposables.push(pGeo, pSprite, pMat);
  const ambientParticles = new THREE.Points(pGeo, pMat);
  ambientParticles.frustumCulled = false;
  group.add(ambientParticles);

  const assetProfile = getWorldAssetProfile(event.id);
  let pbrApplied = false;
  let propsPopulated = false;

  const applyPbrSets = (groundPbr: PbrTextureSet | null, trackPbr: PbrTextureSet | null): void => {
    if (pbrApplied) return;
    pbrApplied = true;
    if (groundPbr) {
      const tiledG = assetManager.clonePbrWithRepeat(groundPbr, 26, 20);
      terrainMat.normalMap = tiledG.nor;
      terrainMat.normalScale.set(assetProfile.groundNormalScale, assetProfile.groundNormalScale);
      terrainMat.roughnessMap = tiledG.rough;
      terrainMat.needsUpdate = true;
      disposables.push(tiledG.diff, tiledG.nor, tiledG.rough);
    }
    if (trackPbr) {
      const tiledT = assetManager.clonePbrWithRepeat(trackPbr, 16, 2);
      trackMat.normalMap = tiledT.nor;
      trackMat.normalScale.set(assetProfile.trackNormalScale, assetProfile.trackNormalScale);
      trackMat.roughnessMap = tiledT.rough;
      trackMat.roughness = assetProfile.trackRoughnessScale;
      trackMat.needsUpdate = true;
      disposables.push(tiledT.diff, tiledT.nor, tiledT.rough);
    }
  };

  const populateGltfProps = (castShadow: boolean): void => {
    if (propsPopulated) return;
    const modelIds: ModelId[] = getWorldModelIds(event.id);
    if (modelIds.length === 0) return;
    propsPopulated = true;
    const glGroup = new THREE.Group();
    const prof: TrackSample = { y: 0, z: 0, yaw: 0, pitch: 0, bank: 0 };

    for (const mid of modelIds) {
      if (mid === 'street_lamp') {
        for (let px = -4; px <= TRACK_LENGTH + 6; px += 18) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('street_lamp', 4.4, castShadow);
          if (!inst) break;
          inst.position.set(px, prof.y - 0.05, prof.z - trackHalfWidth - 2.9);
          inst.rotation.y = prof.yaw;
          glGroup.add(inst);
        }
      } else if (mid === 'wooden_bench') {
        for (let px = 4; px <= TRACK_LENGTH - 4; px += 19) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('wooden_bench', 1.15, castShadow);
          if (!inst) break;
          inst.position.set(px, prof.y - 0.04, prof.z - trackHalfWidth - 3.6);
          inst.rotation.y = prof.yaw;
          glGroup.add(inst);
        }
      } else if (mid === 'wine_barrel') {
        for (let px = 8; px <= TRACK_LENGTH - 2; px += 22) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('wine_barrel', 1.1, castShadow);
          if (!inst) break;
          inst.position.set(px, prof.y - 0.04, prof.z - trackHalfWidth - 2.5);
          inst.rotation.y = prof.yaw + (px % 5) * 0.4;
          glGroup.add(inst);
        }
      } else if (mid === 'road_barrier') {
        // Low 0.78m outer curb barriers keep +Z foreground cameras completely unobstructed
        for (let px = 2; px <= TRACK_LENGTH - 2; px += 14) {
          getTrackProfile(event.id, px, prof);
          const instBack = assetManager.instantiateCachedModel('road_barrier', 0.78, castShadow);
          if (!instBack) break;
          instBack.position.set(px, prof.y - 0.02, prof.z - trackHalfWidth - 1.65);
          instBack.rotation.y = prof.yaw;
          glGroup.add(instBack);
        }
      } else if (mid === 'horse_statue') {
        for (const px of [14, 48, 82]) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('horse_statue', 3.1, castShadow);
          if (!inst) break;
          inst.position.set(px, prof.y - 0.04, prof.z - trackHalfWidth - 4.4);
          inst.rotation.y = prof.yaw - Math.PI * 0.5;
          glGroup.add(inst);
        }
      } else if (mid === 'chandelier') {
        const archTopY = Math.max(7.0, trackHalfWidth * 0.44 + 5.6);
        for (const px of [TRACK_START_X + 0.6, TRACK_FINISH_X]) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('chandelier', 1.75, false);
          if (!inst) break;
          inst.position.set(px, prof.y + archTopY - 2.1, prof.z);
          inst.rotation.y = prof.yaw;
          glGroup.add(inst);
        }
      } else if (mid === 'carrot_cake') {
        for (const px of [16, 46, 76]) {
          getTrackProfile(event.id, px, prof);
          const inst = assetManager.instantiateCachedModel('carrot_cake', 1.35, castShadow);
          if (!inst) break;
          inst.position.set(px, prof.y + 0.55, prof.z - trackHalfWidth - 4.0);
          inst.rotation.y = prof.yaw;
          glGroup.add(inst);
        }
      }
    }

    group.add(glGroup);
  };

  const update = (elapsed: number, dt: number): void => {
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
    if (anim.spectators) {
      const { bodies, heads, basePos, phases, count } = anim.spectators;
      for (let i = 0; i < count; i++) {
        const bounce = Math.abs(Math.sin(elapsed * 3.4 + phases[i])) * 0.24;
        const bx = basePos[i * 3];
        const by = basePos[i * 3 + 1] + bounce;
        const bz = basePos[i * 3 + 2];
        _specDummy.position.set(bx, by, bz);
        _specDummy.rotation.set(0, bz > 0 ? Math.PI : 0, 0);
        _specDummy.scale.setScalar(1);
        _specDummy.updateMatrix();
        bodies.setMatrixAt(i, _specDummy.matrix);
        _specDummy.position.y = by + 0.62;
        _specDummy.updateMatrix();
        heads.setMatrixAt(i, _specDummy.matrix);
      }
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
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
    terrainMat,
    trackMat,
    applyPbrSets,
    populateGltfProps,
    update,
    dispose: () => {
      scene.remove(group);
      disposeObjectSafely(group);
      for (const d of disposables) {
        if (!d.userData?.sharedAsset) {
          d.dispose();
        }
      }
    },
  };
}
