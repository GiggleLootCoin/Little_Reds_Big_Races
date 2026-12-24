import * as THREE from 'three';
import type { RaceEventDef, RaceThemeId } from '../types/race';
import { assetManager, getWorldAssetProfile, type ModelId } from './assetManager';
import {
  createBannerTextTexture,
  createCheckerTexture,
  createCottageWallTexture,
  createGiftWrapTexture,
  createGingerbreadWallTexture,
  createGroundBumpTexture,
  createGroundTexture,
  createParticleSpriteTexture,
  createSignTexture,
  createSkyDomeTexture,
  createStripeTexture,
  createTrackBumpTexture,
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
  update: (elapsed: number, dt: number) => void;
  dispose: () => void;
}

export const TRACK_START_X = 0;
export const TRACK_LENGTH = 92;
export const TRACK_FINISH_X = TRACK_START_X + TRACK_LENGTH;

export function computeTrackHalfWidth(laneCount: number): number {
  const effectiveCols = Math.min(Math.max(1, laneCount), 22);
  const perLane = effectiveCols <= 8 ? 2.4 : effectiveCols <= 14 ? 1.9 : 1.48;
  return Math.max(6.4, Math.min(16.8, effectiveCols * perLane * 0.5 + 1.1));
}

/** Deterministic pseudo-random helper so every world looks purposefully composed */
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
    hats: THREE.InstancedMesh;
    basePos: Float32Array;
    scales: Float32Array;
    phases: Float32Array;
    count: number;
    isPenguin: boolean;
    isNutcracker: boolean;
  } | null;
}

const _specDummy = new THREE.Object3D();

function makeAnimators(disposables: Array<{ dispose: () => void }>, theme: RaceThemeId): WorldAnimators {
  const palette =
    theme === 'unicorn' || theme === 'cake' || theme === 'candy'
      ? ['#ff4f9a', '#44f5ff', '#ffe14f', '#c77dff', '#fff5dc']
      : theme === 'reindeer'
      ? ['#39f3c7', '#61b8ff', '#d07aff', '#ffe15c', '#fff7e0']
      : theme === 'car'
      ? ['#ff3b30', '#ffd000', '#00e5ff', '#39ff6d', '#fff4cc']
      : ['#ff3148', '#22e66a', '#ffd93b', '#2aa8ff', '#fff0c4'];

  const blinkChannels: BlinkChannel[] = palette.map((hex, idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: hex,
      emissive: new THREE.Color(hex),
      emissiveIntensity: 2.2,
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
      baseIntensity: 1.55,
      ampIntensity: 1.45,
      speed: idx % 3 === 0 ? 5.2 : idx % 3 === 1 ? 3.9 : 2.6,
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
  bulbRadius = 0.19
): void {
  const geo = new THREE.SphereGeometry(bulbRadius, 7, 6);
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

function addChimneySmoke(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const geo = new THREE.SphereGeometry(0.42, 8, 6);
  const mat = new THREE.MeshBasicMaterial({
    color: '#f4f7fc',
    transparent: true,
    opacity: 0, // chimney smoke disabled to prevent fog-like haze
    depthWrite: false,
  });
  disposables.push(geo, mat);
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(geo, mat);
    m.visible = false;
    m.position.set(x, y + i * 0.85, z);
    parent.add(m);
    anim.smokePuffs.push({
      mesh: m,
      baseX: x,
      baseY: y,
      baseZ: z,
      phase: i * 0.25 + rng(x + z) * 0.5,
      speed: 0.24 + rng(x * 1.7) * 0.08,
    });
  }
}

function addSignpost(
  parent: THREE.Group,
  x: number,
  z: number,
  rotY: number,
  label: string,
  bgHex: string,
  textHex: string,
  borderHex: string,
  disposables: Array<{ dispose: () => void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const postMat = new THREE.MeshStandardMaterial({ color: '#4d3321', roughness: 0.85 });
  const signTex = createSignTexture(label, bgHex, textHex, borderHex);
  const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.36 });
  const postGeo = new THREE.CylinderGeometry(0.14, 0.17, 3.6, 8);
  const boardGeo = new THREE.BoxGeometry(3.8, 1.25, 0.18);
  const capGeo = new THREE.SphereGeometry(0.22, 8, 6);
  const capMat = new THREE.MeshStandardMaterial({ color: borderHex, roughness: 0.25, metalness: 0.72 });
  disposables.push(postMat, signTex, signMat, postGeo, boardGeo, capGeo, capMat);

  const post = new THREE.Mesh(postGeo, postMat);
  post.position.y = 1.8;
  post.castShadow = true;
  const cap = new THREE.Mesh(capGeo, capMat);
  cap.position.y = 3.92;
  const board = new THREE.Mesh(boardGeo, [postMat, postMat, postMat, postMat, signMat, signMat]);
  board.position.y = 3.2;
  board.castShadow = true;
  g.add(post, cap, board);
  parent.add(g);
}

function buildEvergreenLatheGeo(radius: number, height: number, tiers: number, radialSegs = 20): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0.01, 0)];
  for (let t = 0; t < tiers; t++) {
    const f0 = t / tiers;
    const f1 = (t + 1) / tiers;
    const yBase = height * (f0 * 0.86);
    const yTip = height * (f1 * 0.94);
    const rOuter = radius * (1 - f0 * 0.72);
    const rInner = radius * (1 - f1 * 0.78) * 0.56;
    pts.push(new THREE.Vector2(rOuter, yBase + height * 0.02));
    pts.push(new THREE.Vector2(rOuter * 0.94, yBase + (yTip - yBase) * 0.28));
    pts.push(new THREE.Vector2(Math.max(0.06, rInner), yTip - height * 0.02));
  }
  pts.push(new THREE.Vector2(0.0, height));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.computeVertexNormals();
  return geo;
}

function buildExtrudedStarGeo(outerR: number, innerR: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.35,
    bevelSize: outerR * 0.08,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function addDecoratedTree(
  parent: THREE.Group,
  x: number,
  z: number,
  scale: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  foliageHex = '#1b5438',
  snowy = true
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d3221', roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.78 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f3f8fc', roughness: 0.86 });
  const starMat = new THREE.MeshStandardMaterial({
    color: '#ffe073',
    emissive: new THREE.Color('#e8ad28'),
    emissiveIntensity: 1.05,
    roughness: 0.16,
    metalness: 0.92,
  });
  const baubleColors = ['#e02d3a', '#f7d054', '#3896d4', '#e868a6'];

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.48, 1.9, 14);
  const pineGeo = buildEvergreenLatheGeo(2.45, 5.9, 5, 22);
  const starGeo = buildExtrudedStarGeo(0.52, 0.22, 0.14);
  const bGeo = new THREE.SphereGeometry(0.21, 14, 12);
  const garlandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const ang = t * Math.PI * 6.5;
    const r = 2.15 * (1 - t * 0.74) + Math.sin(t * Math.PI * 5) * 0.08;
    garlandPts.push(new THREE.Vector3(Math.cos(ang) * r, 1.5 + t * 4.6, Math.sin(ang) * r));
  }
  const garlandGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 54, 0.045, 8, false);
  const garlandMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.24, metalness: 0.88 });
  disposables.push(trunkMat, leafMat, snowMat, starMat, trunkGeo, pineGeo, starGeo, bGeo, garlandGeo, garlandMat);

  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.95;
  trunk.castShadow = true;
  const pine = new THREE.Mesh(pineGeo, leafMat);
  pine.position.y = 1.25;
  pine.castShadow = true;
  pine.receiveShadow = true;
  const garland = new THREE.Mesh(garlandGeo, garlandMat);
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.y = 7.45;
  anim.spinners.push({ obj: star, axis: 'y', speed: 1.3 });
  g.add(trunk, pine, garland, star);

  if (snowy) {
    const snowGeo = buildEvergreenLatheGeo(2.5, 1.35, 2, 20);
    const skirtGeo = new THREE.SphereGeometry(1.9, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    disposables.push(snowGeo, skirtGeo);
    const cap = new THREE.Mesh(snowGeo, snowMat);
    cap.position.y = 5.75;
    const skirt = new THREE.Mesh(skirtGeo, snowMat);
    skirt.scale.set(1.15, 0.22, 1.15);
    skirt.position.y = 0.02;
    g.add(cap, skirt);
  }

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const t = (i % 4) / 4;
    const tierY = 2.0 + t * 3.85;
    const rad = (2.08 * (1 - t * 0.65));
    const col = baubleColors[(i + Math.round(x)) % baubleColors.length];
    const bMat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: new THREE.Color(col),
      emissiveIntensity: 0.45,
      roughness: 0.12,
      metalness: 0.88,
      envMapIntensity: 1.3,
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
    const localY = 1.6 + t * 4.65;
    const localR = (2.16 * (1 - t * 0.74)) * scale;
    pushBlinkBulb(
      anim,
      x + Math.cos(ang) * localR,
      localY * scale,
      z + Math.sin(ang) * localR,
      s + Math.round(x)
    );
  }
  parent.add(g);
}

/** Theme-matched sculpted crowd spectators lining each world authentically */
function addTracksideSpectators(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const isPenguin = theme === 'penguin';
  const isNutcracker = theme === 'nutcracker';
  const isDuck = theme === 'duck';
  const isSweet = theme === 'gingerbread' || theme === 'candy' || theme === 'cake';
  const isSpeedway = theme === 'car';
  const count = isSpeedway ? 140 : isDuck ? 36 : isPenguin ? 72 : 84;

  // Sculpted torso via LatheGeometry so silhouettes read like dressed figures, penguins, or royal guards
  const torsoPts = isPenguin
    ? [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.28, 0.08),
        new THREE.Vector2(0.32, 0.36),
        new THREE.Vector2(0.24, 0.72),
        new THREE.Vector2(0.01, 0.86),
      ]
    : [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.32, 0.04),
        new THREE.Vector2(0.28, 0.42),
        new THREE.Vector2(0.24, 0.74),
        new THREE.Vector2(0.16, 0.86),
        new THREE.Vector2(0.01, 0.9),
      ];
  const bodyGeo = new THREE.LatheGeometry(torsoPts, 14);
  bodyGeo.computeVertexNormals();
  const headGeo = isNutcracker
    ? new THREE.CylinderGeometry(0.19, 0.17, 0.44, 14) // tall bearskin shako silhouette
    : new THREE.SphereGeometry(0.21, 14, 12);
  const hatGeo = isPenguin
    ? new THREE.ConeGeometry(0.09, 0.22, 10) // orange beak!
    : isNutcracker
      ? new THREE.SphereGeometry(0.19, 12, 10)
      : new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);

  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.68 });
  const headMat = new THREE.MeshStandardMaterial({
    color: isPenguin ? '#11161f' : isNutcracker ? '#1b161b' : '#f3cfb4',
    roughness: 0.62,
  });
  const hatMat = new THREE.MeshStandardMaterial({
    color: isPenguin ? '#ff7a18' : isNutcracker ? '#f3cfb4' : isSweet ? '#fff3e8' : isSpeedway ? '#d9232f' : '#d62839',
    roughness: 0.54,
  });
  disposables.push(bodyGeo, headGeo, hatGeo, bodyMat, headMat, hatMat);

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const hats = new THREE.InstancedMesh(hatGeo, hatMat, count);

  const jacketPalette = isPenguin
    ? ['#141a24', '#1d2738', '#0e131c']
    : isNutcracker
      ? ['#b81128', '#8e0d20', '#1d2b53', '#f5cb5c']
      : isSweet
        ? ['#ff5d8f', '#4ecdc4', '#ffd166', '#9b5de5', '#ff9f1c', '#f15bb5']
        : isSpeedway
          ? ['#d9232f', '#1d6fa5', '#f5c542', '#22a362', '#e86f24', '#f4f6fa']
          : ['#c82330', '#1d6f44', '#265c9c', '#e6a630', '#8c3b64', '#faf4ea'];

  const basePos = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const col = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = 3 + rng(i * 4.7) * (TRACK_LENGTH - 4);
    const rowDepth = isSpeedway ? (i % 3) * 1.15 : (i % 2) * 0.95;
    const zOffset = isDuck ? 4.2 : 2.55;
    const z = side * (halfWidth + zOffset + rowDepth + rng(i * 2.3) * 0.9);
    const yBase = isSpeedway ? 0.25 + (i % 3) * 0.45 : 0.0;

    basePos[i * 3] = x;
    basePos[i * 3 + 1] = yBase;
    basePos[i * 3 + 2] = z;
    phases[i] = rng(i * 9.1) * Math.PI * 2;

    col.set(jacketPalette[i % jacketPalette.length]);
    bodies.setColorAt(i, col);

    const sc = isPenguin ? 0.8 + rng(i * 5.9) * 0.35 : 0.9 + rng(i * 5.9) * 0.24;
    _specDummy.position.set(x, yBase, z);
    _specDummy.rotation.set(0, side > 0 ? Math.PI : 0, 0);
    _specDummy.scale.setScalar(sc);
    _specDummy.updateMatrix();
    bodies.setMatrixAt(i, _specDummy.matrix);

    if (isPenguin) {
      _specDummy.position.set(x, yBase + 0.92 * sc, z);
      _specDummy.rotation.set(0, side > 0 ? Math.PI : 0, 0);
      _specDummy.updateMatrix();
      heads.setMatrixAt(i, _specDummy.matrix);
      _specDummy.position.set(x, yBase + 0.91 * sc, z - side * 0.22 * sc);
      _specDummy.rotation.set(side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);
      _specDummy.updateMatrix();
      hats.setMatrixAt(i, _specDummy.matrix);
    } else if (isNutcracker) {
      _specDummy.position.set(x, yBase + 1.24 * sc, z);
      _specDummy.rotation.set(0, side > 0 ? Math.PI : 0, 0);
      _specDummy.updateMatrix();
      heads.setMatrixAt(i, _specDummy.matrix);
      _specDummy.position.set(x, yBase + 0.98 * sc, z);
      _specDummy.updateMatrix();
      hats.setMatrixAt(i, _specDummy.matrix);
    } else {
      _specDummy.position.set(x, yBase + 1.04 * sc, z);
      _specDummy.rotation.set(0, side > 0 ? Math.PI : 0, 0);
      _specDummy.updateMatrix();
      heads.setMatrixAt(i, _specDummy.matrix);
      _specDummy.position.set(x, yBase + 1.12 * sc, z);
      _specDummy.updateMatrix();
      hats.setMatrixAt(i, _specDummy.matrix);
    }
  }

  const scales = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    scales[i] = isPenguin ? 0.8 + rng(i * 5.9) * 0.35 : 0.9 + rng(i * 5.9) * 0.24;
  }
  bodies.instanceColor!.needsUpdate = true;
  bodies.computeBoundingSphere();
  heads.computeBoundingSphere();
  hats.computeBoundingSphere();
  parent.add(bodies, heads, hats);
  anim.spectators = { bodies, heads, hats, basePos, scales, phases, count, isPenguin, isNutcracker };
}

/** Theme-matched sculpted trackside borders (velvet stanchions, candy hoops, wrought-iron scrollwork, ice curbs, ranch rails) */
function addTracksideFences(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>
): void {
  if (theme === 'duck' || theme === 'car') return; // canal bank & F1 barriers already frame edges

  const isRoyal = theme === 'santa' || theme === 'gifts' || theme === 'sleigh' || theme === 'unicorn' || theme === 'nutcracker';
  const isSweet = theme === 'gingerbread' || theme === 'candy' || theme === 'cake';
  const isIron = theme === 'caroler' || theme === 'market' || theme === 'train';
  const isIce = theme === 'penguin' || theme === 'snowman' || theme === 'reindeer' || theme === 'elf' || theme === 'tree';

  if (isSweet) {
    // Low arched peppermint candy-cane hoops framing sweets worlds!
    const stripeTex = createStripeTexture('#d91f36', '#fffaf2', maxAnisotropy, 6);
    const hoopGeo = new THREE.TorusGeometry(1.1, 0.14, 12, 22, Math.PI);
    const hoopMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.24, metalness: 0.08 });
    const gumGeo = new THREE.SphereGeometry(0.28, 14, 10);
    const gumMat = new THREE.MeshStandardMaterial({ color: theme === 'cake' ? '#ff9ebb' : '#33d17a', roughness: 0.22 });
    disposables.push(stripeTex, hoopGeo, hoopMat, gumGeo, gumMat);
    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 0.65);
      for (let x = -4; x <= TRACK_LENGTH + 10; x += 2.6) {
        const hoop = new THREE.Mesh(hoopGeo, hoopMat);
        hoop.position.set(x, 0.0, z);
        hoop.castShadow = true;
        const gum = new THREE.Mesh(gumGeo, gumMat);
        gum.scale.set(1, 0.85, 1);
        gum.position.set(x + 1.3, 0.18, z);
        parent.add(hoop, gum);
      }
    }
    return;
  }

  if (isRoyal) {
    // Turned brass stanchion posts (LatheGeometry) connected by catenary velvet ropes!
    const postPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.24, 0.02),
      new THREE.Vector2(0.2, 0.1),
      new THREE.Vector2(0.08, 0.16),
      new THREE.Vector2(0.065, 0.82),
      new THREE.Vector2(0.14, 0.94),
      new THREE.Vector2(0.1, 1.08),
      new THREE.Vector2(0.01, 1.14),
    ];
    const postGeo = new THREE.LatheGeometry(postPts, 16);
    const postMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.2, metalness: 0.92, envMapIntensity: 1.4 });
    const ropeMat = new THREE.MeshStandardMaterial({
      color: theme === 'unicorn' ? '#e882b8' : '#b81128',
      roughness: 0.72,
      metalness: 0.08,
    });
    const spanPts = [
      new THREE.Vector3(0, 0.84, 0),
      new THREE.Vector3(1.5, 0.56, 0),
      new THREE.Vector3(3.0, 0.84, 0),
    ];
    const ropeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spanPts), 16, 0.055, 10, false);
    disposables.push(postGeo, postMat, ropeMat, ropeGeo);

    const xs: number[] = [];
    for (let x = -6; x <= TRACK_LENGTH + 12; x += 3) xs.push(x);
    const posts = new THREE.InstancedMesh(postGeo, postMat, xs.length * 2);
    const ropes = new THREE.InstancedMesh(ropeGeo, ropeMat, (xs.length - 1) * 2);
    let pi = 0;
    let ri = 0;
    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 0.65);
      for (let i = 0; i < xs.length; i++) {
        _specDummy.position.set(xs[i], 0, z);
        _specDummy.rotation.set(0, 0, 0);
        _specDummy.scale.setScalar(1);
        _specDummy.updateMatrix();
        posts.setMatrixAt(pi++, _specDummy.matrix);
        if (i < xs.length - 1) {
          _specDummy.position.set(xs[i], 0, z);
          _specDummy.updateMatrix();
          ropes.setMatrixAt(ri++, _specDummy.matrix);
        }
      }
    }
    posts.computeBoundingSphere();
    ropes.computeBoundingSphere();
    parent.add(posts, ropes);
    return;
  }

  if (isIce) {
    // Low sculpted snow/ice berm curbing with alternating crystal bollards
    const blockGeo = new THREE.CapsuleGeometry(0.32, 3.6, 8, 12);
    const blockMat = new THREE.MeshPhysicalMaterial({
      color: theme === 'penguin' ? '#8be0ff' : '#e8f5ff',
      roughness: theme === 'penguin' ? 0.14 : 0.72,
      metalness: theme === 'penguin' ? 0.16 : 0.02,
      clearcoat: theme === 'penguin' ? 0.9 : 0.25,
    });
    const postGeo = new THREE.DodecahedronGeometry(0.32, 0);
    const postMat = new THREE.MeshPhysicalMaterial({
      color: theme === 'penguin' ? '#58cfff' : '#c9e8ff',
      roughness: 0.18,
      metalness: 0.22,
      clearcoat: 0.95,
    });
    disposables.push(blockGeo, blockMat, postGeo, postMat);
    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 0.6);
      for (let x = -4; x <= TRACK_LENGTH + 10; x += 4.2) {
        const berm = new THREE.Mesh(blockGeo, blockMat);
        berm.rotation.z = Math.PI / 2;
        berm.scale.set(1, 1, 0.85);
        berm.position.set(x, 0.16, z);
        berm.receiveShadow = true;
        parent.add(berm);
        const bollard = new THREE.Mesh(postGeo, postMat);
        bollard.scale.set(0.8, 1.45, 0.8);
        bollard.position.set(x + 2.1, 0.36, z);
        parent.add(bollard);
      }
    }
    return;
  }

  // Wrought-iron arched village fence (caroler, market, train) or rustic timber split-rail ranch fence (turkey, donkey)
  const postMat = new THREE.MeshStandardMaterial({
    color: isIron ? '#1c222d' : '#6b472d',
    roughness: isIron ? 0.36 : 0.9,
    metalness: isIron ? 0.82 : 0.05,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: isIron ? '#293242' : '#855c3c',
    roughness: isIron ? 0.38 : 0.88,
    metalness: isIron ? 0.8 : 0.04,
  });
  const railGeo = new THREE.CylinderGeometry(0.06, 0.06, TRACK_LENGTH + 20, 8);
  const postGeo = isIron
    ? new THREE.CylinderGeometry(0.08, 0.11, 1.05, 10)
    : new THREE.CylinderGeometry(0.11, 0.13, 1.08, 10);
  const finialGeo = isIron ? new THREE.ConeGeometry(0.08, 0.24, 8) : new THREE.SphereGeometry(0.12, 10, 8);
  disposables.push(postMat, railMat, railGeo, postGeo, finialGeo);

  const postPositions: number[] = [];
  for (let x = -6; x <= TRACK_LENGTH + 12; x += isIron ? 2.5 : 4.5) postPositions.push(x);
  const posts = new THREE.InstancedMesh(postGeo, postMat, postPositions.length * 2);
  const finials = new THREE.InstancedMesh(finialGeo, railMat, postPositions.length * 2);
  let idx = 0;

  for (const side of [-1, 1]) {
    const z = side * (halfWidth + 0.58);
    const topRail = new THREE.Mesh(railGeo, railMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(TRACK_LENGTH * 0.5, 0.82, z);
    const midRail = new THREE.Mesh(railGeo, railMat);
    midRail.rotation.z = Math.PI / 2;
    midRail.position.set(TRACK_LENGTH * 0.5, 0.44, z);
    parent.add(topRail, midRail);

    for (const x of postPositions) {
      _specDummy.position.set(x, 0.52, z);
      _specDummy.rotation.set(0, 0, 0);
      _specDummy.scale.setScalar(1);
      _specDummy.updateMatrix();
      posts.setMatrixAt(idx, _specDummy.matrix);
      _specDummy.position.y = 1.08;
      _specDummy.updateMatrix();
      finials.setMatrixAt(idx, _specDummy.matrix);
      idx++;
    }
  }
  posts.computeBoundingSphere();
  finials.computeBoundingSphere();
  parent.add(posts, finials);
}

/** High-clearance overhead festoon arches with animated blinking lights (skipped on open river/ranch/orchard/speedway skies where authentic!) */
function addFestoonStringLights(
  parent: THREE.Group,
  halfWidth: number,
  theme: RaceThemeId,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  if (theme === 'duck' || theme === 'donkey' || theme === 'unicorn') return; // Natural sunlit open skies / rainbow kingdom

  if (theme === 'car') {
    // Sleek carbon motorsport gantry light bridges spanning the speedway
    const steelMat = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.35, metalness: 0.85 });
    const trussGeo = new THREE.BoxGeometry(0.55, 0.55, halfWidth * 2 + 4.4);
    const legGeo = new THREE.BoxGeometry(0.55, 8.2, 0.55);
    disposables.push(steelMat, trussGeo, legGeo);
    for (const x of [18, 44, 70]) {
      for (const side of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, steelMat);
        leg.position.set(x, 4.1, side * (halfWidth + 2.0));
        parent.add(leg);
      }
      const truss = new THREE.Mesh(trussGeo, steelMat);
      truss.position.set(x, 8.2, 0);
      parent.add(truss);
      for (let z = -halfWidth; z <= halfWidth; z += 1.9) {
        pushBlinkBulb(anim, x - 0.32, 8.15, z, Math.round(z) + Math.round(x * 0.2));
      }
    }
    return;
  }

  const cableMat = new THREE.MeshBasicMaterial({ color: '#1b1d24' });
  const poleMat = new THREE.MeshStandardMaterial({
    color: theme === 'turkey' ? '#5c3c24' : '#2b2f3a',
    roughness: theme === 'turkey' ? 0.82 : 0.45,
    metalness: theme === 'turkey' ? 0.1 : 0.72,
  });
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 8.8, 8);
  const capGeo = new THREE.SphereGeometry(0.24, 8, 6);
  const capMat = new THREE.MeshStandardMaterial({
    color: '#ffe082',
    emissive: new THREE.Color('#ffbd3a'),
    emissiveIntensity: 1.9,
    toneMapped: false,
  });
  disposables.push(cableMat, poleMat, poleGeo, capGeo, capMat);

  const span = halfWidth + 1.5;
  const xs = theme === 'turkey' ? [14, 38, 62, 82] : [8, 18, 28, 38, 48, 58, 68, 78, 88];
  for (const x of xs) {
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(x, 4.4, side * span);
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(x, 8.95, side * span);
      parent.add(pole, cap);
    }

    const pts: THREE.Vector3[] = [];
    const segs = 16;
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const z = -span + t * span * 2;
      const sag = Math.sin(t * Math.PI) * 1.15;
      pts.push(new THREE.Vector3(x, 8.6 - sag, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cableGeo = new THREE.TubeGeometry(curve, 20, 0.04, 6, false);
    disposables.push(cableGeo);
    parent.add(new THREE.Mesh(cableGeo, cableMat));

    for (let b = 1; b < segs; b++) {
      const pt = pts[b];
      pushBlinkBulb(anim, pt.x, pt.y - 0.19, pt.z, theme === 'turkey' ? 4 : b + Math.round(x * 0.5));
    }
  }
}

/**
 * 100% Theme-Authentic Trackside World Borders:
 * - Ducks get shimmering pond banks, weeping willows, cattails, wooden docks, duck houses & buoy ropes!
 * - Donkeys get canyon mesas, saguaro cacti, wooden ranch rails, hay bales & rustic lanterns!
 * - Turkeys get crimson/amber autumn maples, pumpkin patches, corn stalks & harvest barrels!
 * - Cars get tire barriers, floodlight masts, grandstands & racing light arches!
 * - Holiday/Sweet worlds get blinking fairy lights, spiral-lit trees, wreathed lamps & gift stacks!
 */
function addRichTracksideBorder(
  parent: THREE.Group,
  halfWidth: number,
  event: RaceEventDef,
  isNight: boolean,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const theme = event.id;

  // ========== 1. DUCK DERBY RIVERBANK WORLD (NO SNOW, NO GIFTS, NO CHRISTMAS TREES!) ==========
  if (theme === 'duck') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.92 });
    const willowLeafMat = new THREE.MeshStandardMaterial({ color: '#4d8c3e', roughness: 0.82 });
    const brightLeafMat = new THREE.MeshStandardMaterial({ color: '#6ba84f', roughness: 0.78 });
    const reedStemMat = new THREE.MeshStandardMaterial({ color: '#3b6e32', roughness: 0.85 });
    const cattailMat = new THREE.MeshStandardMaterial({ color: '#59331d', roughness: 0.92 });
    const boulderMat = new THREE.MeshStandardMaterial({ color: '#7e837c', roughness: 0.9 });
    const dockMat = new THREE.MeshStandardMaterial({ color: '#8a623c', roughness: 0.86 });
    const duckHouseRoofMat = new THREE.MeshStandardMaterial({ color: '#c44b32', roughness: 0.72 });
    const duckHouseWallMat = new THREE.MeshStandardMaterial({ color: '#f2ead8', roughness: 0.8 });
    const buoyRedMat = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.25 });
    const buoyYellowMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.25 });
    const hillMat = new THREE.MeshStandardMaterial({ color: '#5f9446', roughness: 0.94 });
    const ropeMat = new THREE.MeshBasicMaterial({ color: '#dce8ed' });
    const waterEdgeMat = new THREE.MeshStandardMaterial({
      color: '#f2fbff',
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
    });
    disposables.push(
      trunkMat, willowLeafMat, brightLeafMat, reedStemMat, cattailMat, boulderMat,
      dockMat, duckHouseRoofMat, duckHouseWallMat, buoyRedMat, buoyYellowMat,
      hillMat, ropeMat, waterEdgeMat
    );

    // Floating buoy lane ropes right along the canal edges
    const buoyGeo = new THREE.SphereGeometry(0.19, 8, 6);
    const edgeFoamGeo = new THREE.BoxGeometry(TRACK_LENGTH + 28, 0.04, 0.36);
    disposables.push(buoyGeo, edgeFoamGeo);
    for (const side of [-1, 1]) {
      const foam = new THREE.Mesh(edgeFoamGeo, waterEdgeMat);
      foam.position.set(TRACK_LENGTH * 0.5, 0.04, side * (halfWidth - 0.18));
      parent.add(foam);
      for (let x = 2; x <= TRACK_LENGTH + 6; x += 4.2) {
        const buoy = new THREE.Mesh(buoyGeo, Math.round(x) % 2 === 0 ? buoyRedMat : buoyYellowMat);
        buoy.position.set(x, 0.14, side * (halfWidth - 0.25));
        anim.bobbers.push({ obj: buoy, baseY: 0.14, amp: 0.04, speed: 3.1, phase: x + side });
        parent.add(buoy);
      }
    }

    // Dense cattail reed clusters + mossy boulders along both riverbanks
    const stemGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6);
    const headGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.36, 7);
    const rockGeo = new THREE.DodecahedronGeometry(0.85, 1);
    disposables.push(stemGeo, headGeo, rockGeo);

    for (let x = -8; x <= TRACK_LENGTH + 14; x += 3.2) {
      for (const side of [-1, 1]) {
        const seed = rng(x * 3.1 + side * 13);
        const z = side * (halfWidth + 1.55 + seed * 1.4);
        if (seed > 0.25) {
          for (let r = 0; r < 4; r++) {
            const ox = (rng(x + r * 7) - 0.5) * 1.1;
            const oz = (rng(x * 2 + r * 5) - 0.5) * 0.9;
            const hScale = 0.72 + rng(x + r * 11) * 0.65;
            const stem = new THREE.Mesh(stemGeo, reedStemMat);
            stem.scale.set(1, hScale, 1);
            stem.position.set(x + ox, 0.75 * hScale, z + oz);
            stem.rotation.z = (rng(x + r) - 0.5) * 0.18;
            parent.add(stem);
            if (r % 2 === 0) {
              const cat = new THREE.Mesh(headGeo, cattailMat);
              cat.position.set(x + ox, 1.38 * hScale, z + oz);
              parent.add(cat);
            }
          }
        } else {
          const rock = new THREE.Mesh(rockGeo, boulderMat);
          rock.scale.set(1.1 + seed * 0.8, 0.45 + seed * 0.4, 0.85 + seed * 0.5);
          rock.position.set(x, 0.22, z);
          rock.rotation.set(seed, seed * 3, 0);
          parent.add(rock);
        }
      }
    }

    // Lush overhanging weeping willow trees + wooden duck houses + park docks
    const trunkGeo = new THREE.CylinderGeometry(0.32, 0.52, 4.6, 8);
    const canopyGeo = new THREE.SphereGeometry(2.8, 12, 9);
    const drapeGeo = new THREE.CylinderGeometry(0.18, 0.42, 3.8, 6);
    const houseBodyGeo = new THREE.BoxGeometry(1.4, 1.1, 1.2);
    const houseRoofGeo = new THREE.ConeGeometry(1.18, 0.85, 4);
    const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 1.8, 6);
    disposables.push(trunkGeo, canopyGeo, drapeGeo, houseBodyGeo, houseRoofGeo, postGeo);

    for (let x = -4; x <= TRACK_LENGTH + 14; x += 12) {
      for (const side of [-1, 1]) {
        const seed = rng(x * 1.7 + side * 29);
        const tz = side * (halfWidth + 5.8 + seed * 4.5);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(x, 2.3, tz);
        trunk.castShadow = true;
        const crown = new THREE.Mesh(canopyGeo, seed > 0.5 ? willowLeafMat : brightLeafMat);
        crown.scale.set(1.25, 0.85, 1.2);
        crown.position.set(x, 4.9, tz);
        crown.castShadow = true;
        parent.add(trunk, crown);
        // Trailing willow vine curtains
        for (let v = 0; v < 5; v++) {
          const ang = (v / 5) * Math.PI * 2;
          const drape = new THREE.Mesh(drapeGeo, willowLeafMat);
          drape.position.set(x + Math.cos(ang) * 2.1, 3.2, tz + Math.sin(ang) * 1.9);
          parent.add(drape);
        }
      }
    }

    // Charming painted wooden duck houses & mini docks on the canal edge
    for (const dx of [14, 38, 64, 84]) {
      const side = dx % 24 === 14 ? -1 : 1;
      const z = side * (halfWidth + 1.85);
      const stilt = new THREE.Mesh(postGeo, dockMat);
      stilt.position.set(dx, 0.75, z);
      const body = new THREE.Mesh(houseBodyGeo, duckHouseWallMat);
      body.position.set(dx, 2.0, z);
      const roof = new THREE.Mesh(houseRoofGeo, duckHouseRoofMat);
      roof.position.set(dx, 2.95, z);
      roof.rotation.y = Math.PI / 4;
      parent.add(stilt, body, roof);
    }

    // Rolling sunlit green park hills framing the river horizon
    const hillGeo = new THREE.SphereGeometry(20, 14, 10);
    disposables.push(hillGeo);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hill = new THREE.Mesh(hillGeo, hillMat);
      const sc = 0.85 + rng(i * 3.1) * 1.0;
      hill.scale.set(sc * 1.4, sc * 0.48, sc * 1.1);
      hill.position.set(-20 + i * 9, -2.5, side * (halfWidth + 40 + rng(i * 4.3) * 24));
      parent.add(hill);
    }
    return;
  }

  // ========== 2. DONKEY DESERT RANCH WORLD (NO SNOW, NO CHRISTMAS GIFTS!) ==========
  if (theme === 'donkey') {
    const cactusMat = new THREE.MeshStandardMaterial({ color: '#3b7345', roughness: 0.85 });
    const hayMat = new THREE.MeshStandardMaterial({ color: '#d8aa45', roughness: 0.94 });
    const mesaMat = new THREE.MeshStandardMaterial({ color: '#b56c42', roughness: 0.95 });
    const rockMat = new THREE.MeshStandardMaterial({ color: '#8f6246', roughness: 0.92 });
    const sageMat = new THREE.MeshStandardMaterial({ color: '#6b7e50', roughness: 0.92 });
    const barnMat = new THREE.MeshStandardMaterial({ color: '#9c2d23', roughness: 0.86 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b492c', roughness: 0.88 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: '#ffdf8c',
      emissive: new THREE.Color('#ffaa33'),
      emissiveIntensity: 1.6,
      toneMapped: false,
    });
    disposables.push(cactusMat, hayMat, mesaMat, rockMat, sageMat, barnMat, woodMat, lanternMat);

    const hayGeo = new THREE.BoxGeometry(1.5, 0.95, 1.05);
    const cactusBodyGeo = new THREE.CylinderGeometry(0.28, 0.34, 3.6, 8);
    const cactusArmGeo = new THREE.CylinderGeometry(0.18, 0.2, 1.4, 7);
    const shrubGeo = new THREE.DodecahedronGeometry(0.75, 1);
    const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 3.2, 6);
    const lampGeo = new THREE.SphereGeometry(0.24, 8, 6);
    const mesaGeo = new THREE.CylinderGeometry(11, 18, 22, 7);
    disposables.push(hayGeo, cactusBodyGeo, cactusArmGeo, shrubGeo, postGeo, lampGeo, mesaGeo);

    for (let x = -6; x <= TRACK_LENGTH + 12; x += 6.5) {
      for (const side of [-1, 1]) {
        const seed = rng(x * 2.9 + side * 17);
        const z = side * (halfWidth + 2.8 + seed * 3.2);
        if (seed < 0.34) {
          const hay = new THREE.Mesh(hayGeo, hayMat);
          hay.position.set(x, 0.48, z);
          hay.rotation.y = seed * 3;
          hay.castShadow = true;
          parent.add(hay);
        } else if (seed < 0.68) {
          const body = new THREE.Mesh(cactusBodyGeo, cactusMat);
          const sc = 0.75 + seed * 0.7;
          body.scale.setScalar(sc);
          body.position.set(x, 1.8 * sc, z + side * 1.4);
          body.castShadow = true;
          const arm = new THREE.Mesh(cactusArmGeo, cactusMat);
          arm.position.set(x + 0.42 * sc, 2.1 * sc, z + side * 1.4);
          arm.rotation.z = -0.5;
          parent.add(body, arm);
        } else {
          const bush = new THREE.Mesh(shrubGeo, sageMat);
          bush.scale.set(1.2, 0.65, 1.1);
          bush.position.set(x, 0.35, z);
          parent.add(bush);
        }
        if (Math.round(x) % 13 === 0) {
          const post = new THREE.Mesh(postGeo, woodMat);
          post.position.set(x, 1.6, side * (halfWidth + 1.8));
          const lamp = new THREE.Mesh(lampGeo, lanternMat);
          lamp.position.set(x, 3.35, side * (halfWidth + 1.8));
          parent.add(post, lamp);
        }
      }
    }

    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const mesa = new THREE.Mesh(mesaGeo, mesaMat);
      const sc = 0.8 + rng(i * 3.7) * 1.15;
      mesa.scale.set(sc * 1.35, sc * 0.9, sc);
      mesa.position.set(-24 + i * 10, 9 * sc, side * (halfWidth + 46 + rng(i * 2.3) * 26));
      parent.add(mesa);
    }
    return;
  }

  // ========== 3. TURKEY AUTUMN HARVEST ORCHARD (NO SNOW, NO CHRISTMAS GIFTS!) ==========
  if (theme === 'turkey') {
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4f3320', roughness: 0.92 });
    const leafColors = ['#c43b1e', '#e07a22', '#e5a928', '#8f291c', '#b5561e'];
    const leafMats = leafColors.map((hex) => {
      const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.86 });
      disposables.push(m);
      return m;
    });
    const pumpkinMat = new THREE.MeshStandardMaterial({ color: '#e66c1c', roughness: 0.62 });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#3b5c28', roughness: 0.85 });
    const hayMat = new THREE.MeshStandardMaterial({ color: '#d4a342', roughness: 0.94 });
    const hillMat = new THREE.MeshStandardMaterial({ color: '#9c6e38', roughness: 0.95 });
    disposables.push(trunkMat, pumpkinMat, stemMat, hayMat, hillMat);

    const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.8, 8);
    const crownGeo = new THREE.DodecahedronGeometry(2.4, 1);
    const pumpGeo = new THREE.SphereGeometry(0.48, 10, 8);
    const pStemGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.25, 6);
    const hayGeo = new THREE.BoxGeometry(1.5, 0.9, 1.0);
    const hillGeo = new THREE.SphereGeometry(20, 14, 10);
    disposables.push(trunkGeo, crownGeo, pumpGeo, pStemGeo, hayGeo, hillGeo);

    // Dense pumpkin patches & hay bales along both sides
    for (let x = -8; x <= TRACK_LENGTH + 14; x += 4.2) {
      for (const side of [-1, 1]) {
        const seed = rng(x * 3.1 + side * 21);
        const z = side * (halfWidth + 2.4 + seed * 1.8);
        if (seed < 0.65) {
          const p = new THREE.Mesh(pumpGeo, pumpkinMat);
          const sc = 0.72 + seed * 0.85;
          p.scale.set(sc * 1.15, sc * 0.82, sc * 1.15);
          p.position.set(x, 0.36 * sc, z);
          p.castShadow = true;
          const st = new THREE.Mesh(pStemGeo, stemMat);
          st.position.set(x, 0.82 * sc, z);
          parent.add(p, st);
        } else {
          const hay = new THREE.Mesh(hayGeo, hayMat);
          hay.position.set(x, 0.45, z);
          hay.rotation.y = seed * 2;
          parent.add(hay);
        }
      }
    }

    // Golden & crimson autumn maple orchard lining both sides
    for (let x = -10; x <= TRACK_LENGTH + 16; x += 9.5) {
      for (const side of [-1, 1]) {
        const seed = rng(x * 2.1 + side * 11);
        const tz = side * (halfWidth + 6.0 + seed * 4.5);
        const sc = 0.85 + seed * 0.55;
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.scale.setScalar(sc);
        trunk.position.set(x, 1.9 * sc, tz);
        trunk.castShadow = true;
        const crown = new THREE.Mesh(crownGeo, leafMats[Math.floor(seed * leafMats.length) % leafMats.length]);
        crown.scale.set(sc * 1.15, sc * 0.9, sc * 1.05);
        crown.position.set(x, 4.4 * sc, tz);
        crown.castShadow = true;
        parent.add(trunk, crown);
      }
    }

    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hill = new THREE.Mesh(hillGeo, hillMat);
      const sc = 0.85 + rng(i * 4.1) * 1.05;
      hill.scale.set(sc * 1.4, sc * 0.45, sc * 1.1);
      hill.position.set(-22 + i * 9.5, -2.5, side * (halfWidth + 42 + rng(i * 3.7) * 24));
      parent.add(hill);
    }
    return;
  }

  // ========== 4. CHAMPIONSHIP NIGHT SPEEDWAY (NO SNOW, NO GIFTS, NO CHRISTMAS TREES!) ==========
  if (theme === 'car') {
    const barrierRed = new THREE.MeshStandardMaterial({ color: '#d4222c', roughness: 0.48 });
    const barrierWhite = new THREE.MeshStandardMaterial({ color: '#eef2f7', roughness: 0.48 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#2b3240', roughness: 0.36, metalness: 0.82 });
    const pitWallGeo = new THREE.BoxGeometry(2.6, 0.95, 0.72);
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 3.2, 6);
    disposables.push(barrierRed, barrierWhite, fenceMat, pitWallGeo, poleGeo);

    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 1.45);
      for (let x = -8; x <= TRACK_LENGTH + 14; x += 2.75) {
        const block = new THREE.Mesh(pitWallGeo, Math.round(x) % 2 === 0 ? barrierRed : barrierWhite);
        block.position.set(x, 0.48, z);
        parent.add(block);
        if (Math.round(x) % 4 === 0) {
          pushBlinkBulb(anim, x, 1.05, z, Math.round(x) + (side > 0 ? 1 : 0));
        }
      }
      for (let x = -6; x <= TRACK_LENGTH + 12; x += 8) {
        const pole = new THREE.Mesh(poleGeo, fenceMat);
        pole.position.set(x, 2.2, z + side * 0.18);
        parent.add(pole);
      }
    }
    return;
  }

  // ========== 4B. PURE NON-CHRISTMAS VIVID PATISSERIE & RAINBOW MEADOW WORLDS ==========
  if (theme === 'cake') {
    const cakeColors = ['#ff2e88', '#ffd230', '#00c2ff', '#9b5de5', '#00e676'];
    const frostingMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.24, clearcoat: 0.6 });
    const cherryMat = new THREE.MeshStandardMaterial({ color: '#ff0a3c', roughness: 0.14, metalness: 0.15 });
    const balloonGeo = new THREE.SphereGeometry(0.95, 16, 12);
    const cakeBaseGeo = new THREE.CylinderGeometry(2.6, 2.8, 2.4, 18);
    const cakeTopGeo = new THREE.CylinderGeometry(1.9, 2.1, 1.8, 18);
    const hillGeo = new THREE.SphereGeometry(18, 14, 10);
    const hillMat = new THREE.MeshStandardMaterial({ color: '#ff66b2', roughness: 0.85 });
    disposables.push(frostingMat, cherryMat, balloonGeo, cakeBaseGeo, cakeTopGeo, hillGeo, hillMat);

    for (let x = -6; x <= TRACK_LENGTH + 14; x += 10) {
      for (const side of [-1, 1]) {
        const sc = 0.85 + rng(x * 2.7 + side * 9) * 0.45;
        const mat = new THREE.MeshStandardMaterial({ color: cakeColors[Math.abs(Math.round(x + side)) % cakeColors.length], roughness: 0.35 });
        disposables.push(mat);
        const z = side * (halfWidth + 5.8 + rng(x + side) * 3.5);
        const base = new THREE.Mesh(cakeBaseGeo, mat);
        base.scale.setScalar(sc);
        base.position.set(x, 1.2 * sc, z);
        const top = new THREE.Mesh(cakeTopGeo, frostingMat);
        top.scale.setScalar(sc);
        top.position.set(x, 3.0 * sc, z);
        const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.42 * sc, 12, 10), cherryMat);
        cherry.position.set(x, 4.1 * sc, z);
        parent.add(base, top, cherry);
        if (Math.round(x) % 20 === 4) {
          const balloon = new THREE.Mesh(balloonGeo, cherryMat);
          balloon.position.set(x + 2, 7.6, z);
          anim.bobbers.push({ obj: balloon, baseY: 7.6, amp: 0.55, speed: 1.5, phase: x + side });
          parent.add(balloon);
        }
      }
    }
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.scale.set(1.5, 0.45, 1.1);
      hill.position.set(-20 + i * 10, -2.5, side * (halfWidth + 40));
      parent.add(hill);
    }
    return;
  }

  if (theme === 'unicorn') {
    const hillMat = new THREE.MeshStandardMaterial({ color: '#1fa83a', roughness: 0.88 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#6b4426', roughness: 0.9 });
    const crownColors = ['#00d46a', '#29b6f6', '#ff4da6', '#ffd230', '#a855f7'];
    const flowerColors = ['#ff1777', '#ffd600', '#00e5ff', '#ff6a00', '#b347ff'];
    const hillGeo = new THREE.SphereGeometry(22, 16, 12);
    const flowerGeo = new THREE.SphereGeometry(0.28, 8, 6);
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 3.2, 8);
    const crownGeo = new THREE.DodecahedronGeometry(2.0, 1);
    disposables.push(hillMat, trunkMat, hillGeo, flowerGeo, trunkGeo, crownGeo);

    // Radiant arching rainbow spanning mid-sky!
    const rainbowCols = ['#ff1744', '#ff9100', '#ffea00', '#00e676', '#00b0ff', '#aa00ff'];
    rainbowCols.forEach((hex, idx) => {
      const rGeo = new THREE.TorusGeometry(34 - idx * 1.15, 0.55, 8, 48, Math.PI);
      const rMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.88 });
      disposables.push(rGeo, rMat);
      const arc = new THREE.Mesh(rGeo, rMat);
      arc.position.set(TRACK_LENGTH * 0.58, -1, -halfWidth - 28);
      arc.rotation.y = Math.PI * 0.08;
      parent.add(arc);
    });

    for (let x = -6; x <= TRACK_LENGTH + 14; x += 2.8) {
      for (const side of [-1, 1]) {
        const z = side * (halfWidth + 2.0 + rng(x * 2.1 + side) * 3.8);
        const fMat = new THREE.MeshStandardMaterial({ color: flowerColors[Math.abs(Math.round(x * 3 + side)) % flowerColors.length], emissive: new THREE.Color('#221122'), emissiveIntensity: 0.15, roughness: 0.45 });
        disposables.push(fMat);
        const fl = new THREE.Mesh(flowerGeo, fMat);
        fl.position.set(x, 0.25, z);
        parent.add(fl);
      }
    }
    for (let x = -8; x <= TRACK_LENGTH + 14; x += 11) {
      for (const side of [-1, 1]) {
        const z = side * (halfWidth + 8.5 + rng(x + side) * 4);
        const trunk = new THREE.Mesh(trunkGeo, trunkMat);
        trunk.position.set(x, 1.6, z);
        const cMat = new THREE.MeshStandardMaterial({ color: crownColors[Math.abs(Math.round(x + side)) % crownColors.length], roughness: 0.6 });
        disposables.push(cMat);
        const crown = new THREE.Mesh(crownGeo, cMat);
        crown.position.set(x, 4.0, z);
        parent.add(trunk, crown);
      }
    }
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hill = new THREE.Mesh(hillGeo, hillMat);
      hill.scale.set(1.5, 0.48, 1.15);
      hill.position.set(-22 + i * 10, -3.5, side * (halfWidth + 40));
      parent.add(hill);
    }
    return;
  }

  // ========== 5. HOLIDAY / WINTER / SWEET WONDERLANDS (FULL BLINKING LIGHTS & TREES!) ==========
  const isSweet = ['gingerbread', 'candy'].includes(theme);

  // Garland blinking lights running along BOTH trackside fences!
  for (const side of [-1, 1]) {
    const zFence = side * (halfWidth + 0.62);
    for (let x = -4; x <= TRACK_LENGTH + 10; x += 2.4) {
      const sag = Math.abs(Math.sin((x + 4) * 0.52)) * 0.18;
      pushBlinkBulb(anim, x, 0.96 - sag, zFence, Math.round(x * 0.5) + (side > 0 ? 2 : 0));
    }
  }

  // Ornate Victorian / holiday street lamps lining BOTH sides every 10 units
  const lampPostGeo = new THREE.CylinderGeometry(0.11, 0.18, 4.4, 8);
  const lampBaseGeo = new THREE.CylinderGeometry(0.32, 0.42, 0.55, 8);
  const lampGlobeGeo = new THREE.SphereGeometry(0.34, 10, 8);
  const lampArmGeo = new THREE.BoxGeometry(0.12, 0.12, 0.95);
  const lampMat = new THREE.MeshStandardMaterial({ color: isSweet ? '#f2ece2' : '#1f2530', roughness: 0.35, metalness: 0.8 });
  const globeMat = new THREE.MeshStandardMaterial({
    color: '#fff6d8',
    emissive: new THREE.Color(isNight ? '#ffbe4a' : '#ffe091'),
    emissiveIntensity: isNight ? 2.4 : 1.5,
    roughness: 0.15,
    toneMapped: false,
  });
  const wreathMat = new THREE.MeshStandardMaterial({ color: '#1b6d3c', roughness: 0.78 });
  const wreathGeo = new THREE.TorusGeometry(0.32, 0.09, 6, 12);
  disposables.push(lampPostGeo, lampBaseGeo, lampGlobeGeo, lampArmGeo, lampMat, globeMat, wreathMat, wreathGeo);

  for (let x = -6; x <= TRACK_LENGTH + 12; x += 10) {
    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 2.05);
      const post = new THREE.Mesh(lampPostGeo, lampMat);
      post.position.set(x, 2.2, z);
      post.castShadow = true;
      const base = new THREE.Mesh(lampBaseGeo, lampMat);
      base.position.set(x, 0.275, z);
      const arm = new THREE.Mesh(lampArmGeo, lampMat);
      arm.position.set(x, 4.1, z - side * 0.42);
      const globe = new THREE.Mesh(lampGlobeGeo, globeMat);
      globe.position.set(x, 4.48, z - side * 0.72);
      const wreath = new THREE.Mesh(wreathGeo, wreathMat);
      wreath.position.set(x, 3.0, z - side * 0.22);
      wreath.rotation.y = Math.PI / 2;
      parent.add(post, base, arm, globe, wreath);
      pushBlinkBulb(anim, x - 0.16, 2.86, z - side * 0.28, Math.round(x));
      pushBlinkBulb(anim, x + 0.16, 3.12, z - side * 0.28, Math.round(x) + 2);
    }
  }

  // Abundant foreground wrapped gift stacks, twinkling pine shrubs & snowbanks
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const ribbonGeo = new THREE.BoxGeometry(1.06, 0.14, 0.14);
  const shrubGeo = new THREE.ConeGeometry(0.75, 1.55, 8);
  const moundGeo = new THREE.SphereGeometry(1.6, 12, 8);
  const palette = isSweet
    ? ['#ff5c93', '#4ecdc4', '#ffe066', '#b388ff', '#ff9f43']
    : ['#d62839', '#1d7a47', '#f0b93e', '#2669b5', '#9e3e72'];
  const giftMats = palette.map((hex) => {
    const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.34, metalness: 0.14 });
    disposables.push(m);
    return m;
  });
  const goldRibbon = new THREE.MeshStandardMaterial({ color: '#ffd966', roughness: 0.25, metalness: 0.8 });
  const shrubMat = new THREE.MeshStandardMaterial({ color: '#1b5539', roughness: 0.86 });
  const moundMat = new THREE.MeshStandardMaterial({
    color: isSweet ? '#f2dfeb' : '#d6e2ef',
    roughness: 0.94,
  });
  disposables.push(boxGeo, ribbonGeo, shrubGeo, moundGeo, goldRibbon, shrubMat, moundMat);

  for (let x = -8; x <= TRACK_LENGTH + 14; x += 4.5) {
    for (const side of [-1, 1]) {
      const seed = rng(x * 3.7 + side * 19.3);
      const z = side * (halfWidth + 3.0 + seed * 1.9);
      const kind = Math.floor(rng(x * 1.9 + side * 7.1) * 3);

      if (kind === 0) {
        const s1 = 0.65 + rng(x * 5.1) * 0.45;
        const m1 = giftMats[Math.floor(seed * giftMats.length) % giftMats.length];
        const b1 = new THREE.Mesh(boxGeo, m1);
        b1.scale.set(s1, s1 * 0.9, s1);
        b1.position.set(x, s1 * 0.45, z);
        b1.rotation.y = seed * Math.PI;
        b1.castShadow = true;
        const r1 = new THREE.Mesh(ribbonGeo, goldRibbon);
        r1.scale.set(s1, s1, s1);
        r1.position.set(x, s1 * 0.9, z);
        r1.rotation.y = b1.rotation.y;
        parent.add(b1, r1);
        if (seed > 0.42) {
          const s2 = s1 * 0.68;
          const m2 = giftMats[(Math.floor(seed * 7) + 2) % giftMats.length];
          const b2 = new THREE.Mesh(boxGeo, m2);
          b2.scale.set(s2, s2, s2);
          b2.position.set(x + s1 * 0.65, s2 * 0.5, z + side * 0.25);
          b2.rotation.y = seed * 2.1;
          parent.add(b2);
        }
      } else if (kind === 1) {
        const sc = 0.72 + seed * 0.75;
        const sh = new THREE.Mesh(shrubGeo, shrubMat);
        sh.scale.setScalar(sc);
        sh.position.set(x, 0.72 * sc, z);
        sh.castShadow = true;
        parent.add(sh);
        pushBlinkBulb(anim, x, 1.48 * sc, z, Math.round(x) + side);
        pushBlinkBulb(anim, x + 0.35 * sc, 0.68 * sc, z - side * 0.3 * sc, Math.round(x) + 3);
      } else {
        const mound = new THREE.Mesh(moundGeo, moundMat);
        mound.scale.set(1.4 + seed * 1.1, 0.42 + seed * 0.3, 1.0 + seed * 0.65);
        mound.position.set(x, 0.14, z + side * 0.75);
        parent.add(mound);
      }
    }
  }

  // Dense flanking spiral-lit Christmas trees
  const treeFoliage = isSweet ? '#26786a' : '#185036';
  for (let x = -10; x <= TRACK_LENGTH + 16; x += 11.5) {
    for (const side of [-1, 1]) {
      const jitter = (rng(x * 2.7 + side) - 0.5) * 3.0;
      const depth = halfWidth + 6.8 + rng(x * 4.1 + side * 3) * 4.8;
      const sc = 0.85 + rng(x * 1.3 + side * 5) * 0.55;
      addDecoratedTree(parent, x + jitter, side * depth, sc, disposables, anim, treeFoliage, true);
    }
  }

  // Grand snow-capped alpine mountain skyline
  const ridgeGeo = new THREE.ConeGeometry(16, 26, 7);
  const capGeo = new THREE.ConeGeometry(7.2, 11.5, 7);
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: isNight ? '#1e2c44' : isSweet ? '#9d8ec4' : '#6c87a6',
    roughness: 0.96,
  });
  const capMat = new THREE.MeshStandardMaterial({
    color: isSweet ? '#f2dfeb' : '#d8e4f0',
    roughness: 0.9,
  });
  disposables.push(ridgeGeo, capGeo, ridgeMat, capMat);

  for (let i = 0; i < 20; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -34 + (i / 2) * 19 + rng(i * 3.3) * 8;
    const z = side * (halfWidth + 46 + rng(i * 5.9) * 28);
    const scX = 0.9 + rng(i * 2.1) * 1.25;
    const scY = 0.72 + rng(i * 7.7) * 1.05;
    const peak = new THREE.Mesh(ridgeGeo, ridgeMat);
    peak.scale.set(scX, scY, scX * 0.92);
    peak.position.set(x, 12.2 * scY - 0.5, z);
    peak.rotation.y = rng(i * 4.5) * Math.PI;
    parent.add(peak);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.scale.set(scX, scY, scX * 0.92);
    cap.position.set(x, 19.8 * scY - 0.5, z);
    cap.rotation.y = peak.rotation.y;
    parent.add(cap);
  }
}

/** Towering golden championship trophy & victory podium beyond the finish line */
function addVictoryPodium(
  parent: THREE.Group,
  event: RaceEventDef,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  const g = new THREE.Group();
  g.position.set(TRACK_FINISH_X + 7.5, 0, 0);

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
  const plinthGeo = new THREE.CylinderGeometry(3.2, 3.6, 1.1, 20);
  const trimGeo = new THREE.TorusGeometry(3.25, 0.12, 8, 24);
  const cupBaseGeo = new THREE.CylinderGeometry(0.9, 1.25, 0.85, 16);
  const stemGeo = new THREE.CylinderGeometry(0.32, 0.48, 1.5, 12);
  const bowlGeo = new THREE.CylinderGeometry(1.45, 0.65, 1.9, 20);
  const handleGeo = new THREE.TorusGeometry(0.65, 0.12, 8, 16, Math.PI);
  const starGeo = new THREE.OctahedronGeometry(0.55, 0);
  disposables.push(baseMat, accentMat, goldMat, plinthGeo, trimGeo, cupBaseGeo, stemGeo, bowlGeo, handleGeo, starGeo);

  const plinth = new THREE.Mesh(plinthGeo, baseMat);
  plinth.position.y = 0.55;
  plinth.receiveShadow = true;
  const trim = new THREE.Mesh(trimGeo, goldMat);
  trim.rotation.x = Math.PI / 2;
  trim.position.y = 1.05;
  const cupBase = new THREE.Mesh(cupBaseGeo, accentMat);
  cupBase.position.y = 1.5;

  const trophy = new THREE.Group();
  trophy.position.y = 2.6;
  const stem = new THREE.Mesh(stemGeo, goldMat);
  const bowl = new THREE.Mesh(bowlGeo, goldMat);
  bowl.position.y = 1.45;
  const hL = new THREE.Mesh(handleGeo, goldMat);
  hL.position.set(0, 1.65, 1.22);
  hL.rotation.set(0, Math.PI / 2, -Math.PI / 2);
  const hR = new THREE.Mesh(handleGeo, goldMat);
  hR.position.set(0, 1.65, -1.22);
  hR.rotation.set(0, Math.PI / 2, Math.PI / 2);
  const topStar = new THREE.Mesh(starGeo, goldMat);
  topStar.position.y = 3.1;
  trophy.add(stem, bowl, hL, hR, topStar);
  anim.spinners.push({ obj: trophy, axis: 'y', speed: 0.75 });
  anim.bobbers.push({ obj: topStar, baseY: 3.1, amp: 0.16, speed: 2.8, phase: 0 });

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
  disposables: Array<{ dispose: () => void }>
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f5f9fd', roughness: 0.86 });
  const coalMat = new THREE.MeshStandardMaterial({ color: '#1b1f26', roughness: 0.4 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: scarfColor, roughness: 0.78 });
  const hatMat = new THREE.MeshStandardMaterial({ color: hatColor, roughness: 0.55 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: '#ee6b17', roughness: 0.5 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.68, 12, 10), snowMat);
  b1.position.y = 0.62;
  b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), snowMat);
  b2.position.y = 1.48;
  const b3 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), snowMat);
  b3.position.y = 2.15;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.85;
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 8), carrotMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.38, 2.14, 0);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.42, 12), hatMat);
  hat.position.y = 2.58;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12), coalMat);
  brim.position.y = 2.38;
  disposables.push(snowMat, coalMat, scarfMat, hatMat, carrotMat, b1.geometry, b2.geometry, b3.geometry, scarf.geometry, nose.geometry, hat.geometry, brim.geometry);
  g.add(b1, b2, b3, scarf, nose, hat, brim);
  parent.add(g);
}

/** 4 distinct animated gingerbread architecture styles */
function addGingerbreadBuilding(
  parent: THREE.Group,
  x: number,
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
  house.position.set(x, 0, z);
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
    const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.8, 4.8), wallMat);
    base.position.y = 1.9;
    base.castShadow = true;
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.3, 5.3), icingMat);
    skirt.position.y = 0.15;
    const rGeo = new THREE.BoxGeometry(6.3, 0.42, 3.6);
    const roofL = new THREE.Mesh(rGeo, roofMat);
    roofL.position.set(0, 4.75, 1.38);
    roofL.rotation.x = 0.62;
    const roofR = new THREE.Mesh(rGeo, roofMat);
    roofR.position.set(0, 4.75, -1.38);
    roofR.rotation.x = -0.62;
    const iceSlabGeo = new THREE.BoxGeometry(6.45, 0.28, 3.75);
    const iceL = new THREE.Mesh(iceSlabGeo, icingMat);
    iceL.position.set(0, 4.96, 1.4);
    iceL.rotation.x = 0.62;
    const iceR = new THREE.Mesh(iceSlabGeo, icingMat);
    iceR.position.set(0, 4.96, -1.4);
    iceR.rotation.x = -0.62;
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 6.5, 12), icingMat);
    ridge.rotation.z = Math.PI / 2;
    ridge.position.set(0, 5.82, 0);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 1.0), roofMat);
    chimney.position.set(1.7, 5.4, -0.9);
    const chCap = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.28, 1.22), icingMat);
    chCap.position.set(1.7, 6.55, -0.9);
    disposables.push(base.geometry, skirt.geometry, rGeo, iceSlabGeo, ridge.geometry, chimney.geometry, chCap.geometry);
    house.add(base, skirt, roofL, roofR, iceL, iceR, ridge, chimney, chCap);
    addChimneySmoke(house, 1.7, 6.85, -0.9, disposables, anim);
  } else if (variant % 4 === 1) {
    const lower = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 4.6), wallMat);
    lower.position.y = 1.7;
    lower.castShadow = true;
    const upper = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.0, 3.8), wallMat);
    upper.position.y = 4.9;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.45, 4.4), icingMat);
    trim.position.y = 3.45;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.2, 4), roofMat);
    spire.position.y = 8.4;
    spire.rotation.y = Math.PI / 4;
    const icingTip = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1.6, 4), icingMat);
    icingTip.position.y = 9.8;
    icingTip.rotation.y = Math.PI / 4;
    const gumMat = new THREE.MeshStandardMaterial({ color: '#e03545', roughness: 0.2 });
    const gum = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), gumMat);
    gum.position.y = 10.7;
    disposables.push(lower.geometry, upper.geometry, trim.geometry, spire.geometry, icingTip.geometry, gum.geometry, gumMat);
    house.add(lower, upper, trim, spire, icingTip, gum);
  } else if (variant % 4 === 2) {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, 5.4, 14), wallMat);
    tower.position.y = 2.7;
    tower.castShadow = true;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), icingMat);
    dome.position.y = 5.35;
    const rotor = new THREE.Group();
    rotor.position.set(2.38, 4.2, 0);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.45, 12), candyMat);
    hub.rotation.z = Math.PI / 2;
    rotor.add(hub);
    const bladeGeo = new THREE.BoxGeometry(0.18, 3.6, 0.85);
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
    const dome = new THREE.Mesh(new THREE.ConeGeometry(3.2, 2.6, 14), roofMat);
    dome.position.y = 5.1;
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), glowMat);
    orb.position.y = 2.6;
    anim.bobbers.push({ obj: orb, baseY: 2.6, amp: 0.2, speed: 2.1, phase: x });
    disposables.push(dome.geometry, orb.geometry);
    house.add(floor, dome, orb);
  }

  if (variant % 4 !== 3) {
    const doorMat = new THREE.MeshStandardMaterial({ color: '#c42432', roughness: 0.42 });
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.0, 0.24), doorMat);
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

function addVillageCottage(
  parent: THREE.Group,
  x: number,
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
  cottage.position.set(x, 0, z);
  cottage.rotation.y = rotY;
  cottage.scale.setScalar(scale);

  const depth = 4.6;
  const plinthMat = new THREE.MeshStandardMaterial({ color: '#5c5856', roughness: 0.92 });
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.84 });
  const timberMat = new THREE.MeshStandardMaterial({ color: '#452c1c', roughness: 0.88 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#6b1d24', roughness: 0.56 });
  const winMat = new THREE.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: new THREE.Color('#ffaa38'),
    emissiveIntensity: 1.15,
    roughness: 0.18,
  });

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.35, 0.55, depth + 0.35), plinthMat);
  plinth.position.y = 0.27;
  // Main timber-framed cottage walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height * 0.5 + 0.35;
  body.castShadow = true;
  body.receiveShadow = true;

  // Sculpted overhanging gabled roof via ExtrudeGeometry!
  const gableShape = new THREE.Shape();
  const rw = depth * 0.5 + 0.65;
  const rh = 2.65;
  gableShape.moveTo(-rw, 0);
  gableShape.lineTo(0, rh);
  gableShape.lineTo(rw, 0);
  gableShape.lineTo(rw - 0.35, -0.2);
  gableShape.lineTo(0, rh - 0.32);
  gableShape.lineTo(-rw + 0.35, -0.2);
  gableShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(gableShape, {
    depth: width + 1.0,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(width + 1.0) * 0.5, height + 0.25, 0);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;

  // Arched recessed front door + wreath
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.85, 0.14), doorMat);
  door.position.set(0, 1.28, depth * 0.5 + 0.04);
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 14), new THREE.MeshStandardMaterial({ color: '#1d7540', roughness: 0.78 }));
  wreath.position.set(0, 1.65, depth * 0.5 + 0.14);

  // Corner timber posts & glowing multi-pane windows with shutters
  const postGeo = new THREE.BoxGeometry(0.22, height + 0.1, 0.22);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const p = new THREE.Mesh(postGeo, timberMat);
      p.position.set(sx * (width * 0.5 + 0.02), height * 0.5 + 0.35, sz * (depth * 0.5 + 0.02));
      cottage.add(p);
    }
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.05, 0.12), winMat);
    win.position.set(sx * (width * 0.29), 2.1, depth * 0.5 + 0.04);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 0.18), timberMat);
    frame.position.set(sx * (width * 0.29), 1.54, depth * 0.5 + 0.08);
    cottage.add(win, frame);
  }

  // Stone chimney with corbeled cap
  const chim = new THREE.Mesh(new THREE.BoxGeometry(0.78, 2.2, 0.78), plinthMat);
  chim.position.set(width * 0.28, height + 1.85, -0.75);
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 1.02), plinthMat);
  chimCap.position.set(width * 0.28, height + 3.0, -0.75);

  disposables.push(
    plinthMat, wallMat, timberMat, roofMat, doorMat, winMat,
    plinth.geometry, body.geometry, roofGeo, door.geometry,
    wreath.geometry, wreath.material as THREE.Material, postGeo, chim.geometry, chimCap.geometry
  );
  cottage.add(plinth, body, roof, door, wreath, chim, chimCap);

  if (snowy) {
    const snowMat = new THREE.MeshStandardMaterial({ color: '#f2f7fc', roughness: 0.86 });
    const snowRoofGeo = new THREE.ExtrudeGeometry(gableShape, { depth: width + 0.8, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 2 });
    snowRoofGeo.rotateY(Math.PI / 2);
    snowRoofGeo.scale(1.0, 0.34, 1.02);
    snowRoofGeo.translate(-(width + 0.8) * 0.5, height + 1.98, 0);
    const snowRoof = new THREE.Mesh(snowRoofGeo, snowMat);
    const baseSkirt = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.62, width * 0.68, 0.24, 18), snowMat);
    baseSkirt.scale.set(1.0, 1.0, 0.82);
    baseSkirt.position.y = 0.12;
    disposables.push(snowMat, snowRoofGeo, baseSkirt.geometry);
    cottage.add(snowRoof, baseSkirt);
    addChimneySmoke(cottage, width * 0.28, height + 3.2, -0.75, disposables, anim);
  }
  parent.add(cottage);
}

function addLanternRow(
  parent: THREE.Group,
  halfWidth: number,
  spacing: number,
  glowHex: string,
  postHex: string,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators,
  withWreath = false
): void {
  const postGeo = new THREE.CylinderGeometry(0.11, 0.16, 3.4, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: postHex, roughness: 0.5, metalness: 0.45 });
  const glowGeo = new THREE.BoxGeometry(0.42, 0.56, 0.42);
  const glowMat = new THREE.MeshStandardMaterial({
    color: glowHex,
    emissive: new THREE.Color(glowHex),
    emissiveIntensity: 1.55,
    roughness: 0.16,
  });
  const haloGeo = new THREE.SphereGeometry(0.68, 10, 8);
  const haloMat = new THREE.MeshBasicMaterial({
    color: glowHex,
    transparent: true,
    opacity: 0,
    visible: false,
    depthWrite: false,
  });
  const wreathMat = new THREE.MeshStandardMaterial({ color: '#1f7a44', roughness: 0.8 });
  const wreathGeo = new THREE.TorusGeometry(0.28, 0.08, 6, 12);
  disposables.push(postGeo, postMat, glowGeo, glowMat, haloGeo, haloMat, wreathMat, wreathGeo);
  anim.flickerMats.push({ mat: glowMat, base: 1.55, amp: 0.18, phase: 0.5, speed: 3.1 });

  for (let x = 5; x < TRACK_LENGTH; x += spacing) {
    for (const side of [-1, 1]) {
      const z = side * (halfWidth + 1.3);
      const post = new THREE.Mesh(postGeo, postMat);
      post.position.set(x, 1.7, z);
      const lamp = new THREE.Mesh(glowGeo, glowMat);
      lamp.position.set(x, 3.55, z);
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.position.set(x, 3.55, z);
      parent.add(post, lamp, halo);
      if (withWreath) {
        const w = new THREE.Mesh(wreathGeo, wreathMat);
        w.position.set(x, 2.55, side * (halfWidth + 1.12));
        parent.add(w);
      }
    }
  }
}

function addPineForest(
  parent: THREE.Group,
  halfWidth: number,
  isSnowy: boolean,
  foliageHex: string,
  count: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.46, 2.3, 12);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3424', roughness: 0.94 });
  const treeGeo = buildEvergreenLatheGeo(2.35, 5.8, 4, 18);
  const foliageMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.82 });
  const snowCapGeo = buildEvergreenLatheGeo(2.3, 1.45, 2, 16);
  const snowCapMat = new THREE.MeshStandardMaterial({ color: '#f3f8fc', roughness: 0.88 });
  disposables.push(trunkGeo, trunkMat, treeGeo, foliageMat, snowCapGeo, snowCapMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const canopies = new THREE.InstancedMesh(treeGeo, foliageMat, count);
  const caps = isSnowy ? new THREE.InstancedMesh(snowCapGeo, snowCapMat, count) : null;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -18 + rng(i * 3.1) * (TRACK_LENGTH + 48);
    const z = side * (halfWidth + 8.5 + rng(i * 5.7) * 26);
    const scale = 0.78 + rng(i * 7.3) * 0.82;

    dummy.position.set(x, 1.15 * scale, z);
    dummy.rotation.set(0, rng(i * 11.1) * Math.PI * 2, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 1.35 * scale;
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);

    tint.set(foliageHex).offsetHSL((rng(i * 2.9) - 0.5) * 0.035, (rng(i * 4.3) - 0.5) * 0.09, (rng(i * 6.7) - 0.5) * 0.08);
    canopies.setColorAt(i, tint);

    if (caps) {
      dummy.position.y = 5.65 * scale;
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
  }

  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  parent.add(trunks, canopies);
  if (caps) {
    caps.computeBoundingSphere();
    parent.add(caps);
  }
}

function buildGantry(
  x: number,
  halfWidth: number,
  event: RaceEventDef,
  isFinish: boolean,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): THREE.Group {
  const gantry = new THREE.Group();
  gantry.position.set(x, 0, 0);

  const isSweet = event.id === 'gingerbread' || event.id === 'candy' || event.id === 'cake';
  const isRoyal = event.id === 'nutcracker' || event.id === 'sleigh' || event.id === 'santa' || event.id === 'gifts';
  const isIce = event.id === 'penguin';
  const isSpeedway = event.id === 'car' || event.id === 'train';
  const isUnicorn = event.id === 'unicorn';

  let pillarMat: THREE.Material;
  if (isSweet) {
    const tex = createStripeTexture('#d12836', '#fff8ef', maxAnisotropy, 3);
    tex.repeat.set(2, 4);
    disposables.push(tex);
    pillarMat = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.22, metalness: 0.06, clearcoat: 0.85 });
  } else if (isIce) {
    pillarMat = new THREE.MeshPhysicalMaterial({
      color: '#7be0ff',
      roughness: 0.12,
      metalness: 0.18,
      clearcoat: 1.0,
      envMapIntensity: 1.4,
    });
  } else {
    const pillarColor =
      event.id === 'donkey' ? '#b8804e'
      : event.id === 'duck' ? '#6d4c33'
      : isRoyal || isUnicorn ? '#f5cf68'
      : isSpeedway ? '#202632'
      : '#5a3a28';
    pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: isRoyal || isUnicorn || isSpeedway ? 0.22 : 0.62,
      metalness: isRoyal || isUnicorn ? 0.92 : isSpeedway ? 0.78 : 0.14,
      envMapIntensity: 1.35,
    });
  }
  disposables.push(pillarMat);

  const span = halfWidth * 2 + 1.8;
  const colH = 6.8;
  const archRise = isSpeedway ? 1.5 : 3.2;

  // Sculpted classical/fluted column pedestals via LatheGeometry
  const pedPts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(1.05, 0.02),
    new THREE.Vector2(0.95, 0.34),
    new THREE.Vector2(0.72, 0.56),
    new THREE.Vector2(0.62, 0.95),
    new THREE.Vector2(0.54, colH * 0.5),
    new THREE.Vector2(0.64, colH - 0.5),
    new THREE.Vector2(0.88, colH - 0.1),
    new THREE.Vector2(0.01, colH),
  ];
  const postGeo = new THREE.LatheGeometry(pedPts, 18);
  const finialGeo = isFinish ? buildExtrudedStarGeo(0.78, 0.34, 0.22) : new THREE.SphereGeometry(0.58, 16, 14);
  disposables.push(postGeo, finialGeo);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, pillarMat);
    post.position.set(0, 0, side * (halfWidth + 0.9));
    post.castShadow = true;
    post.receiveShadow = true;
    gantry.add(post);

    const capMat = new THREE.MeshStandardMaterial({
      color: isFinish ? '#f5cb5c' : event.accentHex,
      emissive: new THREE.Color(isFinish ? '#b87d10' : event.accentHex),
      emissiveIntensity: isFinish ? 0.65 : 0.3,
      roughness: 0.18,
      metalness: isFinish ? 0.92 : 0.38,
      envMapIntensity: 1.4,
    });
    disposables.push(capMat);
    const cap = new THREE.Mesh(finialGeo, capMat);
    cap.position.set(0, colH + 0.72, side * (halfWidth + 0.9));
    if (isFinish) {
      anim.spinners.push({ obj: cap, axis: 'y', speed: 1.8 });
    }
    gantry.add(cap);
  }

  // Sweeping curved arch spanning the entire track!
  const archPts = [
    new THREE.Vector3(0, colH - 0.35, -(halfWidth + 0.9)),
    new THREE.Vector3(0, colH + archRise * 0.72, -(halfWidth * 0.55)),
    new THREE.Vector3(0, colH + archRise, 0),
    new THREE.Vector3(0, colH + archRise * 0.72, halfWidth * 0.55),
    new THREE.Vector3(0, colH - 0.35, halfWidth + 0.9),
  ];
  const archCurve = new THREE.CatmullRomCurve3(archPts);
  const archGeo = new THREE.TubeGeometry(archCurve, 36, isSpeedway ? 0.38 : 0.42, 14, false);
  const arch = new THREE.Mesh(archGeo, pillarMat);
  arch.castShadow = true;
  disposables.push(archGeo);
  gantry.add(arch);

  // Rainbow prismatic trim bands on unicorn arches
  if (isUnicorn) {
    const rbCols = ['#ff5994', '#ffa438', '#ffe052', '#52e09d', '#4bb8ff'];
    rbCols.forEach((c, idx) => {
      const rbPts = archPts.map((p) => new THREE.Vector3(p.x, p.y + (idx - 2) * 0.24, p.z));
      const rbGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rbPts), 30, 0.14, 8, false);
      const rbMat = new THREE.MeshBasicMaterial({ color: c });
      disposables.push(rbGeo, rbMat);
      gantry.add(new THREE.Mesh(rbGeo, rbMat));
    });
  }

  // Sculpted beveled crest sign suspended inside the arch
  const bannerHeight = 1.95;
  const bannerWidth = Math.min(span * 0.72, 16);
  const bannerTex = isFinish
    ? createBannerTextTexture('FINISH', '#141923', '#ffe078', event.accentHex, maxAnisotropy)
    : createBannerTextTexture('START', event.accentHex, '#fff9ee', '#ffd978', maxAnisotropy);
  const checkerTex = createCheckerTexture(maxAnisotropy);
  const bannerGeo = new THREE.BoxGeometry(0.42, bannerHeight, bannerWidth);
  disposables.push(bannerGeo, bannerTex, checkerTex);

  const bannerFrontMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.34, metalness: 0.18 });
  const sideMat = new THREE.MeshStandardMaterial({ color: isFinish ? '#1c222c' : event.accentHex, roughness: 0.42 });
  disposables.push(bannerFrontMat, sideMat);

  const beam = new THREE.Mesh(bannerGeo, [bannerFrontMat, bannerFrontMat, sideMat, sideMat, sideMat, sideMat]);
  beam.position.set(0, colH + archRise * 0.28, 0);
  beam.castShadow = true;
  gantry.add(beam);

  if (isFinish) {
    const stripGeo = new THREE.BoxGeometry(0.48, 0.46, bannerWidth);
    const stripMat = new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.44 });
    disposables.push(stripGeo, stripMat);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, colH + archRise * 0.28 - bannerHeight * 0.5 - 0.24, 0);
    gantry.add(strip);
  }

  // F1 glowing LED starting lights on speedway gantries
  if (isSpeedway && !isFinish) {
    const podMat = new THREE.MeshStandardMaterial({ color: '#11151d', roughness: 0.4, metalness: 0.6 });
    const ledMat = new THREE.MeshBasicMaterial({ color: '#ff2b2b' });
    const podGeo = new THREE.BoxGeometry(0.56, 0.65, 0.6);
    const ledGeo = new THREE.CircleGeometry(0.18, 16);
    disposables.push(podMat, ledMat, podGeo, ledGeo);
    for (let i = -2; i <= 2; i++) {
      const pod = new THREE.Mesh(podGeo, podMat);
      pod.position.set(0.28, colH - 0.55, i * 1.15);
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.rotation.y = Math.PI / 2;
      led.position.set(0.58, colH - 0.55, i * 1.15);
      gantry.add(pod, led);
    }
  }

  // Crisp glowing marquee bulbs tracing the arch curve
  const bulbCount = 15;
  const bulbGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({ color: isFinish ? '#ffe585' : '#fff5d4' });
  disposables.push(bulbGeo, bulbMat);
  for (let i = 0; i <= bulbCount; i++) {
    const pt = archCurve.getPoint(i / bulbCount);
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(pt.x + 0.42, pt.y, pt.z);
    gantry.add(bulb);
  }

  const groundLineGeo = new THREE.PlaneGeometry(isFinish ? 2.6 : 1.1, halfWidth * 2);
  const groundLineMat = isFinish
    ? new THREE.MeshStandardMaterial({
        map: checkerTex,
        roughness: 0.5,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    : new THREE.MeshStandardMaterial({
        color: '#faf6ee',
        roughness: 0.5,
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

/**
 * 20 distinct, richly animated, non-repetitive 3D worlds!
 */
function addThemeProps(
  theme: RaceThemeId,
  parent: THREE.Group,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>,
  anim: WorldAnimators
): void {
  // Varied distant horizon silhouettes
  if (['snowman', 'reindeer', 'sleigh', 'santa', 'donkey', 'train'].includes(theme)) {
    const peakGeo = new THREE.ConeGeometry(16, 32, 6);
    const peakColor =
      theme === 'donkey' ? '#c28c5c'
      : theme === 'reindeer' ? '#24465e'
      : theme === 'sleigh' ? '#8c6e8e'
      : theme === 'santa' ? '#3d5878'
      : '#8aaac8';
    const peakMat = new THREE.MeshStandardMaterial({ color: peakColor, roughness: 0.94, flatShading: true });
    disposables.push(peakGeo, peakMat);
    const peaks = new THREE.InstancedMesh(peakGeo, peakMat, 22);
    const d = new THREE.Object3D();
    for (let i = 0; i < 22; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -28 + (i / 22) * (TRACK_LENGTH + 95);
      const z = side * (halfWidth + 46 + rng(i * 4.1) * 20);
      const s = 0.72 + rng(i * 6.3) * 1.25;
      d.position.set(x, 14 * s, z);
      d.scale.set(s * 1.4, s, s);
      d.rotation.y = rng(i * 8.2) * Math.PI;
      d.updateMatrix();
      peaks.setMatrixAt(i, d.matrix);
    }
    peaks.computeBoundingSphere();
    parent.add(peaks);
  }

  switch (theme) {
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
        const hz = side * (halfWidth + 9.4 + (i % 3) * 2.1);
        addGingerbreadBuilding(
          parent, hx, hz, side > 0 ? Math.PI : 0, 0.88 + (i % 3) * 0.14,
          i, i % 2 === 0 ? gbWallA : gbWallB, i % 3 === 0 ? mintTex : stripeTex, disposables, anim
        );
      }
      addSignpost(parent, 14, -halfWidth - 2.6, 0.35, 'BAKERY', '#9e471e', '#fff8ee', '#f5cb66', disposables);
      addSignpost(parent, 54, halfWidth + 2.6, Math.PI - 0.35, 'SUGAR LN', '#c42436', '#fff8ee', '#fff0d6', disposables);

      // Iconic giant spinning peppermint windmills framing the gingerbread skyline!
      for (const [wx, wz, rot] of [[28, -halfWidth - 18, 0.1], [68, -halfWidth - 19, -0.1]] as const) {
        const wm = new THREE.Group();
        wm.position.set(wx, 0, wz);
        wm.rotation.y = rot;
        const millBody = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.2, 11.5, 14), new THREE.MeshStandardMaterial({ map: gbWallA, roughness: 0.76 }));
        millBody.position.y = 5.75;
        const millCap = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.8, 14), new THREE.MeshStandardMaterial({ color: '#c42436', roughness: 0.45 }));
        millCap.position.y = 13.2;
        const millIcing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.35, 10, 20), new THREE.MeshPhysicalMaterial({ color: '#fff9f0', roughness: 0.25, clearcoat: 0.6 }));
        millIcing.rotation.x = Math.PI / 2;
        millIcing.position.y = 11.5;
        const rotor = new THREE.Group();
        rotor.position.set(0, 9.2, 2.75);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.6, 16), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.22 }));
        hub.rotation.x = Math.PI / 2;
        rotor.add(hub);
        const vaneGeo = new THREE.BoxGeometry(1.5, 6.2, 0.22);
        const vaneMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.22 });
        for (let v = 0; v < 4; v++) {
          const vane = new THREE.Mesh(vaneGeo, vaneMat);
          vane.rotation.z = (v * Math.PI) / 2 + Math.PI / 4;
          vane.position.set(Math.sin(vane.rotation.z) * 3.1, Math.cos(vane.rotation.z) * 3.1, 0);
          rotor.add(vane);
        }
        anim.spinners.push({ obj: rotor, axis: 'z', speed: 0.72 });
        disposables.push(millBody.geometry, millBody.material as THREE.Material, millCap.geometry, millCap.material as THREE.Material, millIcing.geometry, millIcing.material as THREE.Material, hub.geometry, hub.material as THREE.Material, vaneGeo, vaneMat);
        wm.add(millBody, millCap, millIcing, rotor);
        parent.add(wm);
      }

      const lolliColors = ['#e03545', '#27a86c', '#f5b82e', '#9254c4'];
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.5 });
      const marshMat = new THREE.MeshStandardMaterial({ color: '#fffdf8', roughness: 0.9 });
      disposables.push(stickMat, marshMat);
      for (let x = 3; x < TRACK_LENGTH; x += 7) {
        for (const side of [-1, 1]) {
          const roll = rng(x * 3 + side * 11);
          const zOff = halfWidth + 2.4 + roll * 2.8;
          if (roll < 0.36) {
            const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.0, 8), stickMat);
            stick.position.set(x, 2.0, side * zOff);
            const swirl = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.36, 20), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.18 }));
            swirl.rotation.x = Math.PI / 2;
            swirl.position.set(x, 4.3, side * zOff);
            anim.spinners.push({ obj: swirl, axis: 'y', speed: 0.9 + roll });
            disposables.push(stick.geometry, swirl.geometry, swirl.material as THREE.Material);
            parent.add(stick, swirl);
          } else if (roll < 0.68) {
            const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.1, 12), marshMat);
            m.position.set(x, 0.55, side * zOff);
            disposables.push(m.geometry);
            parent.add(m);
          } else {
            const gm = new THREE.MeshPhysicalMaterial({ color: lolliColors[Math.floor(roll * 16) % lolliColors.length], roughness: 0.18, clearcoat: 0.9 });
            const gum = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), gm);
            gum.scale.set(1.2, 0.85, 1.2);
            gum.position.set(x, 0.55, side * zOff);
            disposables.push(gm, gum.geometry);
            parent.add(gum);
          }
        }
      }
      addLanternRow(parent, halfWidth + 0.5, 16, '#ffe5a8', '#fff8ee', disposables, anim);
      break;
    }

    case 'snowman': {
      const chaletTex = createCottageWallTexture('#5e402b', maxAnisotropy);
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#d8e7f4', roughness: 0.88 });
      const iceMat = new THREE.MeshPhysicalMaterial({ color: '#a8e2ff', roughness: 0.1, transparent: true, opacity: 0.8, clearcoat: 1.0, envMapIntensity: 1.6 });
      disposables.push(chaletTex, stoneMat, iceMat);

      addVillageCottage(parent, 12, -halfWidth - 11.5, 0, 1.12, chaletTex, '#3a5575', disposables, anim);
      addVillageCottage(parent, 44, halfWidth + 12.2, Math.PI, 1.05, chaletTex, '#4c3424', disposables, anim);
      addVillageCottage(parent, 76, -halfWidth - 11, 0, 1.15, chaletTex, '#2b4a68', disposables, anim);

      const hats = ['#1d222b', '#c82832', '#1f7a4c', '#2864a8'];
      const scarves = ['#c82832', '#f0a630', '#2882c8', '#9c3fa8'];
      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const sx = 6 + i * 8.6;
        if (i % 3 === 0) {
          addSpectatorSnowman(parent, sx, side * (halfWidth + 3.2), side > 0 ? -Math.PI / 2 : Math.PI / 2, hats[i % 4], scarves[i % 4], disposables);
        } else if (i % 3 === 1) {
          for (let k = -1; k <= 1; k++) {
            const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 0.9), stoneMat);
            b.position.set(sx + k * 1.4, 0.5, side * (halfWidth + 2.6));
            disposables.push(b.geometry);
            parent.add(b);
          }
          const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 0.9), stoneMat);
          top.position.set(sx, 1.4, side * (halfWidth + 2.6));
          disposables.push(top.geometry);
          parent.add(top);
        } else {
          const c = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.6, 6), iceMat);
          c.position.set(sx, 2.3, side * (halfWidth + 3.4));
          disposables.push(c.geometry);
          parent.add(c);
        }
      }
      addSignpost(parent, 22, -halfWidth - 2.6, 0.25, 'FROST WAY', '#1f4f82', '#ffffff', '#d8f0ff', disposables);
      addPineForest(parent, halfWidth + 5, true, '#1e4e44', 58, disposables);
      addLanternRow(parent, halfWidth, 14, '#d9f2ff', '#2a3748', disposables, anim);
      break;
    }

    case 'santa': {
      const redHouse = createCottageWallTexture('#7d1e28', maxAnisotropy, true);
      const creamHouse = createCottageWallTexture('#a89378', maxAnisotropy);
      const stripeTex = createStripeTexture('#c81d25', '#fff8ee', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 4);
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f2c44d', roughness: 0.16, metalness: 0.94, envMapIntensity: 1.6 });
      const boxMat = new THREE.MeshStandardMaterial({ color: '#c41e2e', roughness: 0.32, metalness: 0.28 });
      disposables.push(redHouse, creamHouse, stripeTex, goldMat, boxMat);

      addVillageCottage(parent, 10, -halfWidth - 11.5, 0, 1.18, redHouse, '#471219', disposables, anim, 6.8, 4.2);
      addVillageCottage(parent, 34, halfWidth + 11.5, Math.PI, 1.1, creamHouse, '#5e1a20', disposables, anim, 6.0, 3.8);
      addVillageCottage(parent, 60, -halfWidth - 11.8, 0, 1.2, redHouse, '#471219', disposables, anim, 7.0, 4.4);
      addVillageCottage(parent, 82, halfWidth + 11.5, Math.PI, 1.08, creamHouse, '#1b4730', disposables, anim, 6.2, 3.9);

      addSignpost(parent, 18, -halfWidth - 2.6, 0.3, 'NORTH POLE', '#a81c28', '#fff8ee', '#f5cb66', disposables);
      addSignpost(parent, 58, halfWidth + 2.6, Math.PI - 0.3, 'TOY SHOP', '#1f6a40', '#fff8ee', '#f5cb66', disposables);

      for (let x = 8; x < TRACK_LENGTH; x += 14) {
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 3.8, 10), new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.32 }));
          pole.position.set(x, 1.9, side * (halfWidth + 1.8));
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), goldMat);
          orb.position.set(x, 4.0, side * (halfWidth + 1.8));
          disposables.push(pole.geometry, pole.material as THREE.Material, orb.geometry);
          parent.add(pole, orb);

          if ((x + (side > 0 ? 7 : 0)) % 28 === 8) {
            const mBox = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 0.9), boxMat);
            mBox.position.set(x + 6, 1.1, side * (halfWidth + 3.8));
            const dome = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.9, 12, 1, false, 0, Math.PI), boxMat);
            dome.rotation.z = Math.PI / 2;
            dome.rotation.y = Math.PI / 2;
            dome.position.set(x + 6, 1.9, side * (halfWidth + 3.8));
            disposables.push(mBox.geometry, dome.geometry);
            parent.add(mBox, dome);
          } else {
            addDecoratedTree(parent, x + 6, side * (halfWidth + 5.2), 1.15, disposables, anim);
          }
        }
      }
      addLanternRow(parent, halfWidth + 0.5, 16, '#ffe49e', '#26201e', disposables, anim, true);
      break;
    }

    case 'sleigh': {
      const lodgeTex = createCottageWallTexture('#6e482b', maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.88 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: '#c42434', roughness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5ca5a', roughness: 0.22, metalness: 0.88 });
      const flareMat = new THREE.MeshStandardMaterial({
        color: '#ffb84a',
        emissive: new THREE.Color('#ff7b1c'),
        emissiveIntensity: 1.8,
      });
      disposables.push(lodgeTex, woodMat, bannerMat, goldMat, flareMat);
      anim.flickerMats.push({ mat: flareMat, base: 1.8, amp: 0.45, phase: 1.2, speed: 6.2 });

      for (const [sx, sz, rot] of [[24, -halfWidth - 9.5, 0], [64, halfWidth + 9.5, Math.PI]] as const) {
        const stand = new THREE.Mesh(new THREE.BoxGeometry(14, 3.8, 4.2), woodMat);
        stand.position.set(sx, 1.9, sz);
        stand.castShadow = true;
        const roof = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.55, 5.4), bannerMat);
        roof.position.set(sx, 4.2, sz);
        roof.rotation.x = rot === 0 ? 0.2 : -0.2;
        disposables.push(stand.geometry, roof.geometry);
        parent.add(stand, roof);
      }

      for (let x = 8; x < TRACK_LENGTH; x += 10) {
        for (const side of [-1, 1]) {
          const slalom = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 4.2, 8), x % 20 === 8 ? bannerMat : goldMat);
          slalom.position.set(x, 2.1, side * (halfWidth + 1.2));
          slalom.rotation.x = side * -0.14;
          const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.08), x % 20 === 8 ? bannerMat : goldMat);
          flag.position.set(x, 3.6, side * (halfWidth + 1.7));
          const flare = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), flareMat);
          flare.position.set(x + 4.5, 0.45, side * (halfWidth + 1.6));
          disposables.push(slalom.geometry, flag.geometry, flare.geometry);
          parent.add(slalom, flag, flare);
        }
      }
      addVillageCottage(parent, 48, -halfWidth - 13, 0, 1.25, lodgeTex, '#473022', disposables, anim, 7.6, 4.2);
      addSignpost(parent, 14, halfWidth + 2.8, Math.PI - 0.3, 'SUMMIT RUN', '#702648', '#fff5ea', '#f5cb66', disposables);
      addPineForest(parent, halfWidth + 6, true, '#21424c', 50, disposables);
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
        addVillageCottage(parent, bx, side * (halfWidth + 10.2), side > 0 ? Math.PI : 0, 1.05 + (i % 2) * 0.2, i % 2 === 0 ? brickA : brickB, '#242936', disposables, anim, 6.2, 5.2);
      }

      const gz = new THREE.Group();
      gz.position.set(TRACK_LENGTH * 0.5, 0, -halfWidth - 6.8);
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.9, 8), stoneMat);
      deck.position.y = 0.45;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(4.8, 3.0, 8), ironMat);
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
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, -halfWidth - 6.8, 0.65, disposables, anim);

      for (let x = 8; x < TRACK_LENGTH; x += 14) {
        for (const side of [-1, 1]) {
          const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 0.8), ironMat);
          bench.position.set(x, 0.45, side * (halfWidth + 2.8));
          const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.1, 8), stoneMat);
          bollard.position.set(x + 5, 0.55, side * (halfWidth + 1.3));
          disposables.push(bench.geometry, bollard.geometry);
          parent.add(bench, bollard);
        }
      }
      addLanternRow(parent, halfWidth, 11, '#ffcf70', '#1c2029', disposables, anim, true);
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
      disposables.push(woodMat, glowMat, barrelMat);
      anim.flickerMats.push({ mat: glowMat, base: 1.5, amp: 0.2, phase: 2.0, speed: 3.8 });

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + Math.floor(i / 2) * 14.5 + (side > 0 ? 3.5 : 0);
        const [a, b] = colors[i % colors.length];
        const awnTex = createStripeTexture(a, b, maxAnisotropy, 2);
        const awnMat = new THREE.MeshStandardMaterial({ map: awnTex, roughness: 0.62 });
        disposables.push(awnTex, awnMat);

        const stall = new THREE.Group();
        stall.position.set(x, 0, side * (halfWidth + 4.8));
        stall.rotation.y = side > 0 ? Math.PI : 0;
        const counter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.5, 2.8), woodMat);
        counter.position.y = 0.75;
        counter.castShadow = true;
        const back = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.0, 0.3), woodMat);
        back.position.set(0, 2.0, -1.25);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.3, 3.6), awnMat);
        roof.position.set(0, 4.1, 0.1);
        roof.rotation.x = 0.22;
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), glowMat);
        lamp.position.set(0, 3.25, 0.55);
        disposables.push(counter.geometry, back.geometry, roof.geometry, lamp.geometry);
        stall.add(counter, back, roof, lamp);
        parent.add(stall);

        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 1.3, 12), barrelMat);
        barrel.position.set(x + 3.8, 0.65, side * (halfWidth + 2.7));
        disposables.push(barrel.geometry);
        parent.add(barrel);
      }

      // Iconic animated German wooden 3-tier Christmas Pyramid!
      const pyr = new THREE.Group();
      pyr.position.set(TRACK_LENGTH * 0.5, 0, -halfWidth - 11.2);
      const pBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 1.2, 12), woodMat);
      pBase.position.y = 0.6;
      const pTier1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.0, 12), new THREE.MeshStandardMaterial({ color: '#b82434', roughness: 0.5 }));
      pTier1.position.y = 2.4;
      const pTier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 2.0, 12), new THREE.MeshStandardMaterial({ color: '#1f7a4c', roughness: 0.5 }));
      pTier2.position.y = 4.6;
      const blades = new THREE.Group();
      blades.position.y = 6.8;
      const bGeo = new THREE.BoxGeometry(5.6, 0.16, 0.9);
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

      addDecoratedTree(parent, TRACK_LENGTH * 0.5, halfWidth + 11.5, 1.85, disposables, anim);
      addDecoratedTree(parent, 22, -halfWidth - 11.5, 1.45, disposables, anim);
      addSignpost(parent, 12, -halfWidth - 2.6, 0.3, 'COCOA DASH', '#d90429', '#fff8ee', '#ffd230', disposables);
      addLanternRow(parent, halfWidth, 12, '#ffd888', '#2a2220', disposables, anim, true);
      break;
    }

    case 'turkey': {
      const barnMat = new THREE.MeshStandardMaterial({ color: '#9c2822', roughness: 0.84 });
      const siloMat = new THREE.MeshStandardMaterial({ color: '#b5afa6', roughness: 0.68, metalness: 0.28 });
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d311d', roughness: 0.92 });
      const baleMat = new THREE.MeshStandardMaterial({ color: '#d4ab48', roughness: 0.95 });
      const pumpMat = new THREE.MeshStandardMaterial({ color: '#e0721e', roughness: 0.62 });
      const vaneMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.25, metalness: 0.88 });
      const leafColors = ['#b8461c', '#d98a28', '#8f241c', '#c96f24', '#e3aa2b'];
      disposables.push(barnMat, siloMat, trunkMat, baleMat, pumpMat, vaneMat);

      const barn = new THREE.Mesh(new THREE.BoxGeometry(10, 6.2, 6.5), barnMat);
      barn.position.set(28, 3.1, -halfWidth - 13);
      barn.castShadow = true;
      const bRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.4, 4), trunkMat);
      bRoof.position.set(28, 7.6, -halfWidth - 13);
      bRoof.rotation.y = Math.PI / 4;
      const vane = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.16), vaneMat);
      vane.position.set(28, 9.6, -halfWidth - 13);
      anim.spinners.push({ obj: vane, axis: 'y', speed: 0.7 });
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 10.5, 16), siloMat);
      silo.position.set(35.5, 5.25, -halfWidth - 12.5);
      const siloCap = new THREE.Mesh(new THREE.SphereGeometry(2.1, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), siloMat);
      siloCap.position.set(35.5, 10.5, -halfWidth - 12.5);
      disposables.push(barn.geometry, bRoof.geometry, vane.geometry, silo.geometry, siloCap.geometry);
      parent.add(barn, bRoof, vane, silo, siloCap);

      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const tx = 4 + i * 6.5;
        const zOff = halfWidth + 4.8 + rng(i * 4.2) * 5.0;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3.6, 8), trunkMat);
        trunk.position.set(tx, 1.8, side * zOff);
        const lMat = new THREE.MeshStandardMaterial({ color: leafColors[i % leafColors.length], roughness: 0.86 });
        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3 + rng(i) * 0.8, 1), lMat);
        crown.position.set(tx, 4.9, side * zOff);
        crown.castShadow = true;
        disposables.push(trunk.geometry, lMat, crown.geometry);
        parent.add(trunk, crown);

        if (i % 2 === 0) {
          const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.5, 12), baleMat);
          bale.rotation.z = Math.PI / 2;
          bale.position.set(tx + 2, 0.72, side * (halfWidth + 1.8));
          disposables.push(bale.geometry);
          parent.add(bale);
        } else {
          const p = new THREE.Mesh(new THREE.SphereGeometry(0.58, 12, 10), pumpMat);
          p.scale.set(1.2, 0.82, 1.2);
          p.position.set(tx + 2, 0.46, side * (halfWidth + 1.7));
          disposables.push(p.geometry);
          parent.add(p);
        }
      }
      addSignpost(parent, 54, halfWidth + 2.8, Math.PI - 0.35, 'ORCHARD', '#9e451e', '#fff5e2', '#e8b854', disposables);
      addLanternRow(parent, halfWidth, 16, '#ffd27a', '#4a311e', disposables, anim);
      break;
    }

    case 'gifts': {
      const giftColors = [['#c82d38', '#f7d560'], ['#1f7a4c', '#fff4d6'], ['#2864a8', '#f7d560'], ['#8c3fb5', '#f5c2d8'], ['#d99622', '#fff8ee']];
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f7d560', roughness: 0.18, metalness: 0.88, envMapIntensity: 1.5 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#c82330', roughness: 0.34 });
      const blackMat = new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.45 });
      disposables.push(goldMat, redMat, blackMat);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 5 + i * 7.6;
        const [pCol, sCol] = giftColors[i % giftColors.length];
        const wrapTex = createGiftWrapTexture(pCol, sCol, i);
        const boxMat = new THREE.MeshPhysicalMaterial({ map: wrapTex, roughness: 0.2, clearcoat: 0.85, envMapIntensity: 1.4 });
        disposables.push(wrapTex, boxMat);

        if (i % 4 === 1) {
          const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 10), blackMat);
          legs.position.set(x, 1.1, side * (halfWidth + 3.2));
          const coat = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.56, 2.4, 12), redMat);
          coat.position.set(x, 3.2, side * (halfWidth + 3.2));
          coat.castShadow = true;
          const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.5, 1.5, 12), blackMat);
          hat.position.set(x, 5.4, side * (halfWidth + 3.2));
          const headMat = new THREE.MeshStandardMaterial({ color: '#f2c7a5', roughness: 0.6 });
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), headMat);
          head.position.set(x, 4.5, side * (halfWidth + 3.2));
          disposables.push(legs.geometry, coat.geometry, hat.geometry, head.geometry, headMat);
          parent.add(legs, coat, hat, head);
        } else {
          const s = 1.6 + rng(i * 3.3) * 1.1;
          const b1 = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.9, s), boxMat);
          b1.position.set(x, s * 0.45, side * (halfWidth + 3.6));
          b1.rotation.y = rng(i) * 0.9;
          b1.castShadow = true;
          const rib = new THREE.Mesh(new THREE.BoxGeometry(s + 0.08, s * 0.95, 0.25), goldMat);
          rib.position.copy(b1.position);
          rib.rotation.y = b1.rotation.y;
          disposables.push(b1.geometry, rib.geometry);
          parent.add(b1, rib);

          if (i % 2 === 0) {
            const b2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.66, s * 0.6, s * 0.66), redMat);
            b2.position.set(x, s * 1.2, side * (halfWidth + 3.6));
            b2.rotation.y = b1.rotation.y + 0.4;
            disposables.push(b2.geometry);
            parent.add(b2);
          }
        }
      }
      addSignpost(parent, 18, -halfWidth - 2.6, 0.35, 'GIFT HALL', '#7b2248', '#fff8ee', '#f5cb66', disposables);
      addLanternRow(parent, halfWidth, 14, '#ffe5a8', '#3c2552', disposables, anim);
      break;
    }

    case 'candy': {
      const stripeTex = createStripeTexture('#d42436', '#fff8ee', maxAnisotropy, 1);
      stripeTex.repeat.set(1, 3);
      const poleMat = new THREE.MeshPhysicalMaterial({ map: stripeTex, roughness: 0.2, clearcoat: 0.95, envMapIntensity: 1.4 });
      const stickMat = new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.5 });
      const sweetColors = ['#ff6b9d', '#4ad4a5', '#ffd24d', '#b570f5', '#ff8552'];
      disposables.push(stripeTex, poleMat, stickMat);

      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 5 + i * 6.5;
        if (i % 3 === 0) {
          const cane = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.2, 12), poleMat);
          cane.position.set(x, 2.6, side * (halfWidth + 2.0));
          cane.castShadow = true;
          const hook = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.28, 10, 16, Math.PI), poleMat);
          hook.position.set(x + 0.95, 5.2, side * (halfWidth + 2.0));
          disposables.push(cane.geometry, hook.geometry);
          parent.add(cane, hook);
        } else if (i % 3 === 1) {
          const col = sweetColors[i % sweetColors.length];
          const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 8), stickMat);
          tr.position.set(x, 1.9, side * (halfWidth + 4.4));
          const puffMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
          const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 1), puffMat);
          puff.position.set(x, 4.4, side * (halfWidth + 4.4));
          anim.bobbers.push({ obj: puff, baseY: 4.4, amp: 0.14, speed: 1.8, phase: i });
          disposables.push(tr.geometry, puff.geometry, puffMat);
          parent.add(tr, puff);
        } else {
          const mCol = sweetColors[(i + 2) % sweetColors.length];
          const mat = new THREE.MeshPhysicalMaterial({ color: mCol, roughness: 0.28, clearcoat: 0.65 });
          const cream = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.36, 16), stickMat);
          cream.position.set(x, 0.65, side * (halfWidth + 3.4));
          const bot = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 0.4, 16), mat);
          bot.position.set(x, 0.28, side * (halfWidth + 3.4));
          const top = bot.clone();
          top.position.y = 1.0;
          disposables.push(mat, cream.geometry, bot.geometry);
          parent.add(bot, cream, top);
        }
      }
      addSignpost(parent, 28, -halfWidth - 2.6, 0.3, 'MINT PARK', '#d22a40', '#fff8f5', '#fff8f5', disposables);
      break;
    }

    case 'elf': {
      const woodTex = createCottageWallTexture('#6e4425', maxAnisotropy);
      const blockColors = ['#d92e3a', '#268a52', '#2f6aa6', '#e8b638'];
      disposables.push(woodTex);

      addVillageCottage(parent, 14, -halfWidth - 10.5, 0, 1.08, woodTex, '#1f6a42', disposables, anim);
      addVillageCottage(parent, 46, halfWidth + 10.5, Math.PI, 1.12, woodTex, '#a82230', disposables, anim);
      addVillageCottage(parent, 78, -halfWidth - 10.5, 0, 1.05, woodTex, '#1f6a42', disposables, anim);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.6;
        const s = 1.2 + (i % 3) * 0.28;
        const bMat = new THREE.MeshStandardMaterial({ color: blockColors[i % blockColors.length], roughness: 0.48 });
        const block = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), bMat);
        block.position.set(x, s * 0.5, side * (halfWidth + 2.6));
        block.rotation.y = rng(i * 4.5) * 1.1;
        block.castShadow = true;
        disposables.push(bMat, block.geometry);
        parent.add(block);
        if (i % 2 === 0) {
          const b2Mat = new THREE.MeshStandardMaterial({ color: blockColors[(i + 2) % blockColors.length], roughness: 0.48 });
          const b2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.72, s * 0.72, s * 0.72), b2Mat);
          b2.position.set(x, s + s * 0.36, side * (halfWidth + 2.6));
          b2.rotation.y = block.rotation.y + 0.5;
          disposables.push(b2Mat, b2.geometry);
          parent.add(b2);
        }
      }
      addSignpost(parent, 30, -halfWidth - 2.6, 0.3, 'WORKSHOP', '#1e7044', '#fff8ee', '#f5cb66', disposables);
      addPineForest(parent, halfWidth + 6, true, '#1a4c3e', 44, disposables);
      addLanternRow(parent, halfWidth, 14, '#ffe59c', '#3d281a', disposables, anim);
      break;
    }

    case 'reindeer': {
      addPineForest(parent, halfWidth, true, '#1a3f3a', 70, disposables);
      addLanternRow(parent, halfWidth, 14, '#7af5d8', '#2a333c', disposables, anim);

      const iceMat = new THREE.MeshPhysicalMaterial({ color: '#9de5ff', roughness: 0.08, transparent: true, opacity: 0.78, metalness: 0.18, clearcoat: 1.0, envMapIntensity: 1.6 });
      const fireMat = new THREE.MeshStandardMaterial({ color: '#ffcf66', emissive: new THREE.Color('#ff6a1a'), emissiveIntensity: 2.0 });
      disposables.push(iceMat, fireMat);
      anim.flickerMats.push({ mat: fireMat, base: 2.0, amp: 0.55, phase: 0, speed: 7.5 });

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 8.8;
        if (i % 2 === 0) {
          const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 5.5 + (i % 3) * 1.4, 6), iceMat);
          spire.position.set(x, 2.7, side * (halfWidth + 4.2));
          spire.rotation.z = (rng(i) - 0.5) * 0.25;
          disposables.push(spire.geometry);
          parent.add(spire);
        } else {
          const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.5, 8), fireMat);
          flame.position.set(x, 0.85, side * (halfWidth + 3.2));
          disposables.push(flame.geometry);
          parent.add(flame);
        }
      }
      const auroraColors = ['#3be3b8', '#4d9ee8', '#a06be8'];
      for (let i = 0; i < 3; i++) {
        const aGeo = new THREE.PlaneGeometry(165, 28, 28, 1);
        const pos = aGeo.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          pos.setZ(v, Math.sin(pos.getX(v) * 0.052 + i * 1.8) * 15);
        }
        aGeo.computeVertexNormals();
        const aMat = new THREE.MeshBasicMaterial({
          color: auroraColors[i],
          transparent: true,
          opacity: 0.3,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        const baseZ = -halfWidth - 36 - i * 8;
        ribbon.position.set(TRACK_LENGTH * 0.5, 34 + i * 7, baseZ);
        ribbon.rotation.x = 0.22;
        anim.auroraCurtains.push({ mesh: ribbon, baseOpacity: 0.3, phase: i * 1.7, baseZ });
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
        addDecoratedTree(parent, x, side * (halfWidth + 3.6 + (i % 2) * 2.4), 0.92 + (i % 3) * 0.26, disposables, anim, palette[i % palette.length], i % 2 === 0);

        if (i % 2 === 1) {
          const om = new THREE.MeshPhysicalMaterial({ color: orbColors[i % orbColors.length], roughness: 0.1, metalness: 0.88, clearcoat: 1.0, envMapIntensity: 1.6 });
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), om);
          orb.position.set(x + 2.8, 0.82, side * (halfWidth + 2.2));
          orb.castShadow = true;
          disposables.push(om, orb.geometry);
          parent.add(orb);
        }
      }
      addDecoratedTree(parent, TRACK_LENGTH * 0.5, -halfWidth - 13, 2.15, disposables, anim, '#1a5a3a', true);
      addPineForest(parent, halfWidth + 8, true, '#184032', 54, disposables);
      addLanternRow(parent, halfWidth, 14, '#ffdf88', '#2a3830', disposables, anim);
      break;
    }

    case 'cake': {
      const creamMat = new THREE.MeshStandardMaterial({ color: '#fff4f8', roughness: 0.55 });
      const spongeMat = new THREE.MeshStandardMaterial({ color: '#e8b67a', roughness: 0.8 });
      const waferMat = new THREE.MeshStandardMaterial({ color: '#d49a5a', roughness: 0.78 });
      const cherryMat = new THREE.MeshPhysicalMaterial({ color: '#d41f35', roughness: 0.08, clearcoat: 1.0, envMapIntensity: 1.5 });
      const frostCols = ['#ff2e88', '#00c2ff', '#ffd230', '#9b5de5'];
      disposables.push(creamMat, spongeMat, waferMat, cherryMat);

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 8.8;
        if (i % 2 === 0) {
          const fm = new THREE.MeshPhysicalMaterial({ color: frostCols[i % frostCols.length], roughness: 0.38, clearcoat: 0.55 });
          const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.8, 18), spongeMat);
          t1.position.set(x, 0.9, side * (halfWidth + 4.8));
          t1.castShadow = true;
          const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.85, 1.6, 18), fm);
          t2.position.set(x, 2.6, side * (halfWidth + 4.8));
          const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), cherryMat);
          cherry.position.set(x, 3.7, side * (halfWidth + 4.8));
          disposables.push(fm, t1.geometry, t2.geometry, cherry.geometry);
          parent.add(t1, t2, cherry);
        } else {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.4, 12), waferMat);
          cone.position.set(x, 2.2, side * (halfWidth + 4.2));
          const scoopMat = new THREE.MeshStandardMaterial({ color: frostCols[(i + 1) % 4], roughness: 0.5 });
          const scoop = new THREE.Mesh(new THREE.SphereGeometry(1.35, 14, 12), scoopMat);
          scoop.position.set(x, 4.5, side * (halfWidth + 4.2));
          disposables.push(cone.geometry, scoop.geometry, scoopMat);
          parent.add(cone, scoop);
        }
      }
      addSignpost(parent, 20, -halfWidth - 2.6, 0.3, 'PATISSERIE', '#c44880', '#fff8fb', '#ffe8a8', disposables);
      break;
    }

    case 'train': {
      const stationTex = createCottageWallTexture('#7a3228', maxAnisotropy, true);
      const signalMat = new THREE.MeshStandardMaterial({ color: '#242933', roughness: 0.38, metalness: 0.72 });
      const greenGlow = new THREE.MeshStandardMaterial({ color: '#4aff96', emissive: new THREE.Color('#19c462'), emissiveIntensity: 1.7 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.9 });
      disposables.push(stationTex, signalMat, greenGlow, woodMat);
      anim.flickerMats.push({ mat: greenGlow, base: 1.7, amp: 0.35, phase: 0.3, speed: 2.2 });

      addVillageCottage(parent, 22, -halfWidth - 10.5, 0, 1.25, stationTex, '#2b3545', disposables, anim, 8.8, 4.2);
      addVillageCottage(parent, 70, halfWidth + 10.5, Math.PI, 1.15, stationTex, '#2b3545', disposables, anim, 7.6, 4.0);

      const wt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 14), woodMat);
      wt.position.set(48, 5.2, -halfWidth - 9.2);
      const wtRoof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.0, 14), signalMat);
      wtRoof.position.set(48, 7.8, -halfWidth - 9.2);
      const wtLegs = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 3.6, 8), signalMat);
      wtLegs.position.set(48, 1.8, -halfWidth - 9.2);
      disposables.push(wt.geometry, wtRoof.geometry, wtLegs.geometry);
      parent.add(wt, wtRoof, wtLegs);

      for (let x = 12; x < TRACK_LENGTH; x += 22) {
        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 4.6, 8), signalMat);
          pole.position.set(x, 2.3, side * (halfWidth + 1.8));
          const light = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), greenGlow);
          light.position.set(x, 4.3, side * (halfWidth + 1.8));
          disposables.push(pole.geometry, light.geometry);
          parent.add(pole, light);
        }
      }
      addSignpost(parent, 16, halfWidth + 2.6, Math.PI - 0.3, 'EXPRESS', '#204d7a', '#fff8ee', '#f2c45a', disposables);
      addPineForest(parent, halfWidth + 5, true, '#214a3e', 58, disposables);
      addLanternRow(parent, halfWidth, 14, '#ffe088', '#282d38', disposables, anim);
      break;
    }

    case 'donkey': {
      const stuccoTex = createCottageWallTexture('#e5cda8', maxAnisotropy);
      const cTrunkGeo = new THREE.CylinderGeometry(0.28, 0.35, 2.0, 8);
      const cTrunkMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.92 });
      const cLeafGeo = new THREE.ConeGeometry(1.3, 8.2, 10);
      const cLeafMat = new THREE.MeshStandardMaterial({ color: '#3b5c34', roughness: 0.88 });
      const terraMat = new THREE.MeshStandardMaterial({ color: '#b85c34', roughness: 0.8 });
      const umbMat = new THREE.MeshStandardMaterial({ color: '#d96b34', roughness: 0.65 });
      disposables.push(stuccoTex, cTrunkGeo, cTrunkMat, cLeafGeo, cLeafMat, terraMat, umbMat);

      addVillageCottage(parent, 20, -halfWidth - 11.5, 0, 1.15, stuccoTex, '#b55630', disposables, anim, 6.8, 4.2, false);
      addVillageCottage(parent, 64, halfWidth + 11.5, Math.PI, 1.1, stuccoTex, '#a84b2a', disposables, anim, 6.2, 4.0, false);

      const trunks = new THREE.InstancedMesh(cTrunkGeo, cTrunkMat, 48);
      const leaves = new THREE.InstancedMesh(cLeafGeo, cLeafMat, 48);
      const d = new THREE.Object3D();
      for (let i = 0; i < 48; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = -12 + rng(i * 3.1) * (TRACK_LENGTH + 32);
        const z = side * (halfWidth + 4.8 + rng(i * 5.3) * 20);
        const s = 0.72 + rng(i * 7.1) * 0.62;
        d.position.set(x, 1.0 * s, z);
        d.scale.setScalar(s);
        d.updateMatrix();
        trunks.setMatrixAt(i, d.matrix);
        d.position.y = 5.2 * s;
        d.updateMatrix();
        leaves.setMatrixAt(i, d.matrix);
      }
      trunks.computeBoundingSphere();
      leaves.computeBoundingSphere();
      parent.add(trunks, leaves);

      for (let x = 6; x < TRACK_LENGTH; x += 12) {
        for (const side of [-1, 1]) {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.45, 1.1, 12), terraMat);
          pot.position.set(x, 0.55, side * (halfWidth + 1.8));
          disposables.push(pot.geometry);
          parent.add(pot);
          if (x % 24 === 6) {
            const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.6, 8), cTrunkMat);
            uPole.position.set(x + 4, 1.8, side * (halfWidth + 3.4));
            const umb = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.85, 8), umbMat);
            umb.position.set(x + 4, 3.6, side * (halfWidth + 3.4));
            disposables.push(uPole.geometry, umb.geometry);
            parent.add(uPole, umb);
          }
        }
      }
      break;
    }

    case 'unicorn': {
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#faf6f2', roughness: 0.22, metalness: 0.14 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f2cb68', roughness: 0.16, metalness: 0.92, envMapIntensity: 1.5 });
      const cloudMat = new THREE.MeshStandardMaterial({ color: '#fff9fc', roughness: 0.92 });
      const colors = ['#ff2e88', '#9b5de5', '#00d2ff', '#ffd230'];
      disposables.push(marbleMat, goldMat, cloudMat);

      const rbCols = ['#ff1744', '#ff9100', '#ffe600', '#00e676', '#00b0ff', '#aa00ff'];
      rbCols.forEach((c, idx) => {
        const arcGeo = new THREE.TorusGeometry(34 - idx * 1.4, 0.85, 10, 48, Math.PI);
        const arcMat = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.62 });
        disposables.push(arcGeo, arcMat);
        const arc = new THREE.Mesh(arcGeo, arcMat);
        arc.position.set(TRACK_LENGTH * 0.5, 4, -halfWidth - 28);
        parent.add(arc);
      });

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 9.0;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 5.4, 12), marbleMat);
        col.position.set(x, 2.7, side * (halfWidth + 2.4));
        const capRing = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.55, 0.42, 12), goldMat);
        capRing.position.set(x, 5.45, side * (halfWidth + 2.4));
        const banMat = new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? '#2b59c3' : '#7b2cbf', roughness: 0.62, side: THREE.DoubleSide });
        const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 2.9), banMat);
        banner.position.set(x, 3.6, side * (halfWidth + 1.82));
        const capMat = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], emissive: new THREE.Color(colors[i % colors.length]), emissiveIntensity: 0.72, roughness: 0.16, metalness: 0.35, toneMapped: false });
        const cap = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), capMat);
        cap.position.set(x, 6.25, side * (halfWidth + 2.4));
        anim.spinners.push({ obj: cap, axis: 'y', speed: 1.5 });
        anim.bobbers.push({ obj: cap, baseY: 6.25, amp: 0.25, speed: 2.2, phase: i });
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), cloudMat);
        cloud.scale.set(1.8, 0.65, 1.2);
        cloud.position.set(x + 3.8, 0.7, side * (halfWidth + 5.8));
        anim.bobbers.push({ obj: cloud, baseY: 0.7, amp: 0.12, speed: 1.1, phase: i * 0.7 });
        disposables.push(col.geometry, capRing.geometry, banner.geometry, banMat, cap.geometry, capMat, cloud.geometry);
        parent.add(col, capRing, banner, cap, cloud);
      }

      // Distant golden-spired Fairy-Tale Castle framing the rainbow horizon!
      const castle = new THREE.Group();
      castle.position.set(TRACK_LENGTH * 0.64, 0, -halfWidth - 36);
      const keep = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 8), marbleMat);
      keep.position.y = 6;
      const spireRoofMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.18, metalness: 0.88, emissive: new THREE.Color('#8a5e0e'), emissiveIntensity: 0.28 });
      const towerGeo = new THREE.CylinderGeometry(1.6, 1.9, 16, 12);
      const spireGeo = new THREE.ConeGeometry(2.1, 7.5, 12);
      for (const [tx, tz, th] of [[-5.2, 2.5, 1.0], [5.2, 2.5, 1.0], [0, -1.5, 1.38], [-3.8, -3.5, 0.9], [3.8, -3.5, 0.9]] as const) {
        const tw = new THREE.Mesh(towerGeo, marbleMat);
        tw.scale.set(1, th, 1);
        tw.position.set(tx, 8 * th, tz);
        const sp = new THREE.Mesh(spireGeo, spireRoofMat);
        sp.position.set(tx, 16 * th + 3.5, tz);
        castle.add(tw, sp);
      }
      disposables.push(keep.geometry, spireRoofMat, towerGeo, spireGeo);
      castle.add(keep);
      parent.add(castle);
      break;
    }

    case 'penguin': {
      // Dazzling Antarctic Glacier Wonderland: Aurora Borealis + Igloos + Crystal Icebergs + Candy Buoys!
      const iceMat = new THREE.MeshPhysicalMaterial({
        color: '#00d2ff',
        emissive: new THREE.Color('#004d80'),
        emissiveIntensity: 0.35,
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
      const caneTex = createStripeTexture('#ff1738', '#ffffff', 4, 2);
      const caneMat = new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.22 });
      disposables.push(iceMat, snowMat, glowDoorMat, caneTex, caneMat);

      // Soaring vivid Emerald, Cyan & Magenta Aurora Borealis curtains with additive glow!
      const auroraColors = ['#00ffa6', '#00d2ff', '#d64cff'];
      for (let a = 0; a < 3; a++) {
        const aGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 110, 24, 28, 2);
        const pos = aGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i);
          pos.setZ(i, Math.sin(px * 0.055 + a * 1.4) * 8.5);
        }
        aGeo.computeVertexNormals();
        const aMat = new THREE.MeshBasicMaterial({
          color: auroraColors[a],
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        const baseZ = -halfWidth - 36 - a * 6;
        ribbon.position.set(TRACK_LENGTH * 0.5, 27 + a * 4.5, baseZ);
        ribbon.rotation.x = 0.2;
        anim.auroraCurtains.push({ mesh: ribbon, baseOpacity: 0.38, phase: a * 1.6, baseZ });
        parent.add(ribbon);
      }

      // Cozy glowing Snow Igloos with twinkling fairy-bulb rims along both banks!
      const iglooGeo = new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
      const tunnelGeo = new THREE.CylinderGeometry(0.95, 1.05, 1.6, 12, 1, false, 0, Math.PI);
      disposables.push(iglooGeo, tunnelGeo);
      for (let x = 10; x < TRACK_LENGTH; x += 22) {
        for (const side of [-1, 1]) {
          const ix = x + (side > 0 ? 7 : 0);
          const iz = side * (halfWidth + 7.2);
          const ig = new THREE.Group();
          ig.position.set(ix, -0.05, iz);
          ig.rotation.y = side > 0 ? Math.PI : 0;
          const dome = new THREE.Mesh(iglooGeo, snowMat);
          const tun = new THREE.Mesh(tunnelGeo, snowMat);
          tun.rotation.z = Math.PI / 2;
          tun.rotation.y = Math.PI / 2;
          tun.position.set(0, 0, 2.2);
          const door = new THREE.Mesh(new THREE.CircleGeometry(0.82, 12), glowDoorMat);
          door.position.set(0, 0.4, 2.95);
          const win = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.72), glowDoorMat);
          win.position.set(1.75, 1.05, 1.68);
          win.rotation.y = Math.PI / 3.8;
          disposables.push(door.geometry, win.geometry);
          ig.add(dome, tun, door, win);
          parent.add(ig);
          for (let b = 0; b < 8; b++) {
            const ang = (b / 8) * Math.PI * 2;
            pushBlinkBulb(anim, ix + Math.cos(ang) * 2.38, 1.25, iz + Math.sin(ang) * 2.38, b);
          }
        }
      }

      // Sculpted vivid crystal icebergs framing the glacier!
      const bergGeo = new THREE.ConeGeometry(4.2, 11.5, 6);
      disposables.push(bergGeo);
      for (let x = -8; x < TRACK_LENGTH + 20; x += 14) {
        for (const side of [-1, 1]) {
          const sc = 0.75 + rng(x * 3.1 + side) * 1.1;
          const berg = new THREE.Mesh(bergGeo, iceMat);
          berg.scale.set(sc * 1.1, sc, sc * 0.9);
          berg.position.set(x, 4.8 * sc, side * (halfWidth + 13.5 + rng(x + side) * 8));
          berg.rotation.y = rng(x * 5) * Math.PI;
          parent.add(berg);
        }
      }

      // Curved candy-cane glacier lane markers with twinkling bulbs
      const canePostGeo = new THREE.CylinderGeometry(0.18, 0.2, 2.9, 10);
      const caneHookGeo = new THREE.TorusGeometry(0.55, 0.18, 8, 14, Math.PI);
      disposables.push(canePostGeo, caneHookGeo);
      for (let x = 4; x < TRACK_LENGTH + 4; x += 8) {
        for (const side of [-1, 1]) {
          const cz = side * (halfWidth + 1.2);
          const p = new THREE.Mesh(canePostGeo, caneMat);
          p.position.set(x, 1.45, cz);
          const hook = new THREE.Mesh(caneHookGeo, caneMat);
          hook.position.set(x + 0.55, 2.9, cz);
          parent.add(p, hook);
          pushBlinkBulb(anim, x, 0.75, cz - side * 0.25, Math.round(x * 0.25) + (side > 0 ? 1 : 0));
        }
      }

      addSignpost(parent, 16, -halfWidth - 2.8, 0.3, 'ICE SLIDE', '#0066cc', '#ffffff', '#00ffc8', disposables);
      break;
    }

    case 'nutcracker': {
      // Royal Palace Courtyard: arched colonnade, velvet banners, giant Nutcracker guards, toy drums & chandeliers!
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#e8e0d8', roughness: 0.42, metalness: 0.08 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f6cd58', roughness: 0.16, metalness: 0.94, envMapIntensity: 1.65 });
      const redVelvet = new THREE.MeshStandardMaterial({ color: '#9e1028', roughness: 0.62, side: THREE.DoubleSide });
      const blueVelvet = new THREE.MeshStandardMaterial({ color: '#1b3f8b', roughness: 0.62, side: THREE.DoubleSide });
      const greenVelvet = new THREE.MeshStandardMaterial({ color: '#0f6a40', roughness: 0.62, side: THREE.DoubleSide });
      const plumVelvet = new THREE.MeshStandardMaterial({ color: '#5c1854', roughness: 0.62, side: THREE.DoubleSide });
      const shakoMat = new THREE.MeshStandardMaterial({ color: '#151822', roughness: 0.58, metalness: 0.15 });
      const skinMat = new THREE.MeshStandardMaterial({ color: '#f2c49b', roughness: 0.65 });
      const beardMat = new THREE.MeshStandardMaterial({ color: '#fff9ed', roughness: 0.85 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: '#fff4cc',
        emissive: new THREE.Color('#ffbe42'),
        emissiveIntensity: 2.3,
        toneMapped: false,
      });
      const velvetPalette = [redVelvet, blueVelvet, greenVelvet, plumVelvet];
      disposables.push(marbleMat, goldMat, redVelvet, blueVelvet, greenVelvet, plumVelvet, shakoMat, skinMat, beardMat, glowMat);

      // Ornate palace courtyard colonnade + hanging royal velvet banners!
      const colGeo = new THREE.CylinderGeometry(0.62, 0.72, 10.5, 14);
      const baseGeo = new THREE.BoxGeometry(1.85, 0.9, 1.85);
      const archGeo = new THREE.TorusGeometry(4.8, 0.55, 10, 24, Math.PI);
      const banGeo = new THREE.PlaneGeometry(2.1, 5.2);
      const corniceGeo = new THREE.BoxGeometry(TRACK_LENGTH + 40, 1.1, 2.2);
      disposables.push(colGeo, baseGeo, archGeo, banGeo, corniceGeo);

      for (const side of [-1, 1]) {
        const cz = side * (halfWidth + 11.2);
        const cornice = new THREE.Mesh(corniceGeo, marbleMat);
        cornice.position.set(TRACK_LENGTH * 0.5, 10.8, cz);
        parent.add(cornice);

        for (let i = 0; i < 11; i++) {
          const x = -2 + i * 10.2;
          const base = new THREE.Mesh(baseGeo, marbleMat);
          base.position.set(x, 0.45, cz);
          const col = new THREE.Mesh(colGeo, marbleMat);
          col.position.set(x, 5.65, cz);
          const cap = new THREE.Mesh(baseGeo, goldMat);
          cap.scale.set(1.08, 0.45, 1.08);
          cap.position.set(x, 10.5, cz);
          parent.add(base, col, cap);

          // Hanging royal velvet banner between every pair of columns
          if (i < 10) {
            const bMat = velvetPalette[(i + (side > 0 ? 2 : 0)) % velvetPalette.length];
            const banner = new THREE.Mesh(banGeo, bMat);
            banner.position.set(x + 5.1, 7.6, cz - side * 0.65);
            const trim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.24, 0.1), goldMat);
            trim.position.set(x + 5.1, 5.0, cz - side * 0.65);
            const arch = new THREE.Mesh(archGeo, marbleMat);
            arch.position.set(x + 5.1, 5.8, cz);
            disposables.push(trim.geometry);
            parent.add(banner, trim, arch);

            // Sparkling chandelier bulb cluster tucked beneath each arch!
            const chRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 16), goldMat);
            chRing.rotation.x = Math.PI / 2;
            chRing.position.set(x + 5.1, 8.2, cz - side * 2.3);
            const chOrb = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), glowMat);
            chOrb.position.set(x + 5.1, 8.2, cz - side * 2.3);
            disposables.push(chRing.geometry, chOrb.geometry);
            parent.add(chRing, chOrb);
            for (let k = 0; k < 6; k++) {
              const ang = (k / 6) * Math.PI * 2;
              pushBlinkBulb(anim, x + 5.1 + Math.cos(ang) * 0.95, 8.45, cz - side * 2.3 + Math.sin(ang) * 0.95, k + i);
            }
          }
        }
      }

      // Giant towering wooden Nutcracker Honor Guard statues lining the velvet carpet!
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const gx = 8 + i * 11.2;
        const gz = side * (halfWidth + 3.4);
        const coatMat = velvetPalette[i % velvetPalette.length];
        const guard = new THREE.Group();
        guard.position.set(gx, 0, gz);
        guard.rotation.y = side > 0 ? Math.PI : 0;

        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 0.6, 14), goldMat);
        plinth.position.y = 0.3;
        const boots = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.2, 0.65), shakoMat);
        boots.position.y = 1.2;
        const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.68, 2.2, 14), coatMat);
        tunic.position.y = 2.8;
        const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.25, 14), shakoMat);
        belt.position.y = 2.3;
        const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.14), goldMat);
        buckle.position.set(0, 2.3, 0.72);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.65, 14, 12), skinMat);
        head.position.y = 4.4;
        const beard = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.78, 0.32), beardMat);
        beard.position.set(0, 3.85, 0.56);
        const stache = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.25), beardMat);
        stache.position.set(0, 4.25, 0.62);
        const shako = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.62, 1.65, 14), shakoMat);
        shako.position.y = 5.45;
        const plume = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), goldMat);
        plume.position.set(0, 6.45, 0.15);
        const spear = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 8), goldMat);
        spear.position.set(1.05, 3.2, 0.3);
        disposables.push(plinth.geometry, boots.geometry, tunic.geometry, belt.geometry, buckle.geometry, head.geometry, beard.geometry, stache.geometry, shako.geometry, plume.geometry, spear.geometry);
        guard.add(plinth, boots, tunic, belt, buckle, head, beard, stache, shako, plume, spear);
        parent.add(guard);
      }

      // Giant Royal Red-and-Gold Toy Drums with drumsticks along the track!
      const drumShellGeo = new THREE.CylinderGeometry(1.25, 1.25, 1.35, 18);
      const drumHeadGeo = new THREE.CylinderGeometry(1.28, 1.28, 0.12, 18);
      const drumRimGeo = new THREE.TorusGeometry(1.27, 0.1, 8, 22);
      const drumSkinMat = new THREE.MeshStandardMaterial({ color: '#fff7e6', roughness: 0.48 });
      disposables.push(drumShellGeo, drumHeadGeo, drumRimGeo, drumSkinMat);
      for (let x = 14; x < TRACK_LENGTH; x += 16) {
        for (const side of [-1, 1]) {
          const dz = side * (halfWidth + 2.65);
          const drum = new THREE.Group();
          drum.position.set(x, 0.72, dz);
          const shell = new THREE.Mesh(drumShellGeo, x % 32 === 14 ? redVelvet : blueVelvet);
          const top = new THREE.Mesh(drumHeadGeo, drumSkinMat);
          top.position.y = 0.68;
          const rimT = new THREE.Mesh(drumRimGeo, goldMat);
          rimT.rotation.x = Math.PI / 2;
          rimT.position.y = 0.65;
          const rimB = new THREE.Mesh(drumRimGeo, goldMat);
          rimB.rotation.x = Math.PI / 2;
          rimB.position.y = -0.65;
          drum.add(shell, top, rimT, rimB);
          parent.add(drum);
        }
      }

      // Towering twinkling royal Christmas trees behind the finish courtyard
      addDecoratedTree(parent, TRACK_FINISH_X + 12, -halfWidth - 6.5, 2.05, disposables, anim, '#0e4c30', true);
      addDecoratedTree(parent, TRACK_FINISH_X + 12, halfWidth + 6.5, 2.05, disposables, anim, '#0e4c30', true);
      addSignpost(parent, 16, -halfWidth - 2.6, 0.3, 'ROYAL COURT', '#9e1028', '#fff8ee', '#ffd24a', disposables);
      addSignpost(parent, 60, halfWidth + 2.6, Math.PI - 0.3, 'NUTCRACKER', '#1b3f8b', '#fff8ee', '#ffd24a', disposables);
      addLanternRow(parent, halfWidth + 0.5, 12, '#ffe088', '#f5cb5c', disposables, anim, true);
      break;
    }

    case 'duck': {
      const wallMat = new THREE.MeshStandardMaterial({ color: '#9c9588', roughness: 0.86 });
      const padMat = new THREE.MeshStandardMaterial({ color: '#3b9450', roughness: 0.42, envMapIntensity: 1.1 });
      const lotusMat = new THREE.MeshStandardMaterial({ color: '#ffa3ca', emissive: new THREE.Color('#ff6e9c'), emissiveIntensity: 0.35, roughness: 0.35 });
      const pierMat = new THREE.MeshStandardMaterial({ color: '#6b4c30', roughness: 0.82 });
      disposables.push(wallMat, padMat, lotusMat, pierMat);

      for (const side of [-1, 1]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LENGTH + 30, 0.82, 1.2), wallMat);
        wall.position.set(TRACK_LENGTH * 0.5, 0.26, side * (halfWidth + 0.58));
        wall.receiveShadow = true;
        disposables.push(wall.geometry);
        parent.add(wall);
      }
      for (let x = 4; x < TRACK_LENGTH; x += 6) {
        for (const side of [-1, 1]) {
          const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.06, 12), padMat);
          pad.position.set(x + rng(x + side) * 2, 0.05, side * (halfWidth - 0.85));
          anim.bobbers.push({ obj: pad, baseY: 0.05, amp: 0.03, speed: 2.0, phase: x + side });
          disposables.push(pad.geometry);
          parent.add(pad);
          if (x % 12 === 4) {
            const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.3, 8), lotusMat);
            bloom.position.set(pad.position.x, 0.2, pad.position.z);
            anim.bobbers.push({ obj: bloom, baseY: 0.2, amp: 0.03, speed: 2.0, phase: x + side });
            disposables.push(bloom.geometry);
            parent.add(bloom);
          }
          if (x % 18 === 4) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.9, 10), pierMat);
            post.position.set(x, 0.95, side * (halfWidth + 1.85));
            disposables.push(post.geometry);
            parent.add(post);
          }
        }
      }
      // Graceful arched stone bridge spanning mid-canal background
      const bridgeGeo = new THREE.TorusGeometry(halfWidth + 2.2, 0.9, 10, 32, Math.PI);
      const bridge = new THREE.Mesh(bridgeGeo, wallMat);
      bridge.rotation.y = Math.PI / 2;
      bridge.position.set(TRACK_LENGTH * 0.56, 2.2, 0);
      disposables.push(bridgeGeo);
      parent.add(bridge);

      addSignpost(parent, 32, -halfWidth - 2.6, 0.3, 'REGATTA', '#1c6d92', '#fff9ee', '#ffd86b', disposables);
      break;
    }

    default: {
      const kerbTex = createStripeTexture('#cc222a', '#f7f5f0', maxAnisotropy, 18);
      const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.58 });
      const standMat = new THREE.MeshStandardMaterial({ color: '#1f2430', roughness: 0.62, metalness: 0.48 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffd966', emissive: new THREE.Color('#ff8c1a'), emissiveIntensity: 1.5 });
      const mastMat = new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.36, metalness: 0.88 });
      const headMat = new THREE.MeshStandardMaterial({ color: '#fff6de', emissive: new THREE.Color('#ffefc2'), emissiveIntensity: 1.9 });
      const flareGeo = new THREE.SphereGeometry(2.0, 10, 8);
      const flareMat = new THREE.MeshBasicMaterial({ color: '#ffefc2', transparent: true, opacity: 0, visible: false, depthWrite: false });
      disposables.push(kerbTex, kerbMat, standMat, ledMat, mastMat, headMat, flareGeo, flareMat);
      anim.flickerMats.push({ mat: ledMat, base: 1.5, amp: 0.32, phase: 0, speed: 4.5 });

      for (const side of [-1, 1]) {
        const kerb = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LENGTH + 20, 0.16, 0.95), kerbMat);
        kerb.position.set(TRACK_LENGTH * 0.5, 0.08, side * (halfWidth + 0.45));
        disposables.push(kerb.geometry);
        parent.add(kerb);
      }

      for (const [gx, gz] of [[24, -halfWidth - 9.5], [68, -halfWidth - 9.5], [46, halfWidth + 9.5]] as const) {
        const gstand = new THREE.Mesh(new THREE.BoxGeometry(26, 6.2, 6.2), standMat);
        gstand.position.set(gx, 3.1, gz);
        const led = new THREE.Mesh(new THREE.BoxGeometry(25.6, 0.65, 6.35), ledMat);
        led.position.set(gx, 2.2, gz);
        disposables.push(gstand.geometry, led.geometry);
        parent.add(gstand, led);
      }

      for (let x = 6; x < TRACK_LENGTH + 5; x += 18) {
        for (const side of [-1, 1]) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 11.5, 8), mastMat);
          mast.position.set(x, 5.75, side * (halfWidth + 3.4));
          const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.72, 2.4), headMat);
          head.position.set(x, 11.5, side * (halfWidth + 3.2));
          const flare = new THREE.Mesh(flareGeo, flareMat);
          flare.position.set(x, 11.5, side * (halfWidth + 3.0));
          disposables.push(mast.geometry, head.geometry);
          parent.add(mast, head, flare);
        }
      }
      break;
    }
  }
}

export function buildRaceWorld(
  scene: THREE.Scene,
  event: RaceEventDef,
  laneCount: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): WorldHandles {
  const disposables: Array<{ dispose: () => void }> = [];
  const anim = makeAnimators(disposables, event.id);
  const group = new THREE.Group();
  scene.add(group);

  const trackHalfWidth = computeTrackHalfWidth(laneCount);
  const isNight = ['reindeer', 'penguin', 'car', 'elf', 'santa', 'caroler', 'gifts', 'tree', 'train', 'market', 'nutcracker'].includes(event.id);

  // Zero atmospheric fog for a clean, crisp, vivid view across every world.
  scene.fog = null;
  scene.background = new THREE.Color(event.skyHorizonHex);

  const skyTex = createSkyDomeTexture(event.skyTopHex, event.skyHorizonHex, isNight);
  const skyGeo = new THREE.SphereGeometry(220, 28, 18);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  disposables.push(skyTex, skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(TRACK_LENGTH * 0.5, 0, 0);
  group.add(skyDome);

  addDistantHorizonRing(group, event, isNight, trackHalfWidth, disposables);

  // Balanced crisp 3-point lighting rig (pairs cleanly with HDRI so colors stay rich and shadows stay deep)
  const hemi = new THREE.HemisphereLight(event.skyHorizonHex, event.groundHex, isNight ? 0.34 : 0.42);
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(isNight ? '#fff0d4' : '#fff8e8', isNight ? 1.55 : 1.75);
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = isSoftwareGl ? 512 : 2048;
  keyLight.shadow.mapSize.height = isSoftwareGl ? 512 : 2048;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 115;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 24;
  keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.bias = -0.00035;
  keyLight.shadow.normalBias = 0.022;
  group.add(keyLight);
  group.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(
    event.id === 'reindeer' || event.id === 'penguin' ? '#00ffc8'
    : event.id === 'unicorn' || event.id === 'candy' || event.id === 'cake' ? '#ff6ec7'
    : event.id === 'car' ? '#ffd040'
    : '#ffdba8',
    0.55
  );
  rimLight.position.set(-22, 18, -28);
  group.add(rimLight);

  // Subtle golden finish-line accent light illuminating the trophy podium
  const finishGlow = new THREE.PointLight('#ffd97a', isNight ? 3.5 : 2.0, 28, 1.4);
  finishGlow.position.set(TRACK_FINISH_X + 4, 8, 0);
  group.add(finishGlow);

  // Ground with procedural bump relief
  const groundTex = createGroundTexture(event.id, maxAnisotropy);
  const groundBump = createGroundBumpTexture(maxAnisotropy);
  const groundGeo = new THREE.PlaneGeometry(340, 260);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    bumpMap: groundBump,
    bumpScale: 0.14,
    roughness: 0.92,
  });
  disposables.push(groundTex, groundBump, groundGeo, groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(TRACK_LENGTH * 0.5, -0.04, 0);
  ground.receiveShadow = true;
  group.add(ground);

  // Track with aligned color + bump + roughness maps!
  const trackTexture = createTrackTexture(event.id, laneCount, maxAnisotropy);
  const trackBump = createTrackBumpTexture(event.id, laneCount, maxAnisotropy);
  const trackRough = createTrackRoughnessTexture(event.id, laneCount, maxAnisotropy);
  const trackGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 34, trackHalfWidth * 2);
  const trackMat = event.id === 'duck' || event.id === 'penguin' || event.id === 'reindeer' || event.id === 'unicorn'
    ? new THREE.MeshPhysicalMaterial({
        map: trackTexture,
        bumpMap: trackBump,
        bumpScale: event.id === 'duck' ? 0.14 : 0.06,
        roughnessMap: trackRough,
        roughness: event.id === 'penguin' ? 0.1 : event.id === 'unicorn' ? 0.12 : 0.14,
        metalness: event.id === 'penguin' ? 0.38 : event.id === 'unicorn' ? 0.28 : 0.34,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        reflectivity: 0.96,
        envMapIntensity: 2.35,
      })
    : event.id === 'nutcracker'
    ? new THREE.MeshPhysicalMaterial({
        map: trackTexture,
        bumpMap: trackBump,
        bumpScale: 0.12,
        roughness: 0.72,
        metalness: 0.14,
        sheen: 0.85,
        sheenColor: new THREE.Color('#ff8aa0'),
        sheenRoughness: 0.45,
        envMapIntensity: 1.15,
      })
    : new THREE.MeshStandardMaterial({
        map: trackTexture,
        bumpMap: trackBump,
        bumpScale: event.id === 'gingerbread' || event.id === 'caroler' || event.id === 'market' ? 0.18 : 0.08,
        roughnessMap: trackRough,
        roughness: 1.0,
        metalness: event.id === 'train' ? 0.25 : 0.05,
        envMapIntensity: 0.98,
      });
  disposables.push(trackTexture, trackBump, trackRough, trackGeo, trackMat);
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.set(TRACK_LENGTH * 0.5 - 2, 0.015, 0);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  const startGate = buildGantry(TRACK_START_X + 0.6, trackHalfWidth, event, false, maxAnisotropy, disposables, anim);
  const finishGate = buildGantry(TRACK_FINISH_X, trackHalfWidth, event, true, maxAnisotropy, disposables, anim);
  group.add(startGate, finishGate);

  addVictoryPodium(group, event, disposables, anim);
  addTracksideFences(group, trackHalfWidth, event.id, maxAnisotropy, disposables);
  addFestoonStringLights(group, trackHalfWidth, event.id, disposables, anim);
  addTracksideSpectators(group, trackHalfWidth, event.id, disposables, anim);
  addThemeProps(event.id, group, trackHalfWidth, maxAnisotropy, disposables, anim);
  addRichTracksideBorder(group, trackHalfWidth, event, isNight, disposables, anim);
  flushBlinkBulbs(group, anim, disposables, 0.18);

  // Asynchronously upgrade ground/track with real Poly Haven CC0 PBR maps & normalized GLTF 3D models
  let worldCancelled = false;
  void attachRealPbrAndModels(
    event,
    groundMat,
    trackMat,
    group,
    trackHalfWidth,
    maxAnisotropy,
    isSoftwareGl,
    disposables,
    () => worldCancelled
  );

  // Atmospheric particle system using soft glowing sprite textures
  const particleCount = isSoftwareGl ? 170 : 420;
  const pGeo = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);
  const velocities = new Float32Array(particleCount * 3);
  const minX = -15;
  const maxX = TRACK_LENGTH + 25;
  const maxY = 22;
  const maxZ = trackHalfWidth + 24;

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = minX + Math.random() * (maxX - minX);
    positions[i * 3 + 1] = Math.random() * maxY;
    positions[i * 3 + 2] = (Math.random() * 2 - 1) * maxZ;

    if (['gingerbread', 'unicorn', 'cake', 'candy'].includes(event.id)) {
      velocities[i * 3] = (Math.random() - 0.5) * 0.85;
      velocities[i * 3 + 1] = 0.45 + Math.random() * 0.9;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.85;
    } else if (['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin', 'tree', 'gifts', 'nutcracker'].includes(event.id)) {
      // Snow drifts in layered, gently varying paths instead of falling in a rigid line.
      velocities[i * 3] = -0.25 - Math.random() * 0.85;
      velocities[i * 3 + 1] = -0.75 - Math.random() * 1.55;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 1.05;
    } else if (event.id === 'donkey' || event.id === 'turkey' || event.id === 'car') {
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
    : ['snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'train', 'market', 'penguin'].includes(event.id) ? 'flake'
    : 'soft';
  const pSprite = createParticleSpriteTexture(spriteKind);
  const pColor =
    event.id === 'gingerbread' || event.id === 'gifts' || event.id === 'nutcracker' ? '#ffe6a3'
    : event.id === 'unicorn' || event.id === 'cake' || event.id === 'candy' ? '#ffddf5'
    : event.id === 'donkey' || event.id === 'turkey' ? '#f5d8a8'
    : event.id === 'duck' ? '#dff6ff'
    : event.id === 'car' ? '#ffd080'
    : '#ffffff';
  const pMat = new THREE.PointsMaterial({
    map: pSprite,
    color: pColor,
    size: 0.3,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });
  disposables.push(pGeo, pSprite, pMat);
  const ambientParticles = new THREE.Points(pGeo, pMat);
  ambientParticles.visible = false;
  ambientParticles.frustumCulled = false;
  group.add(ambientParticles);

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
        sp.baseX + Math.sin(t * 5 + sp.phase) * 0.45 + t * 1.4,
        sp.baseY + t * 3.8,
        sp.baseZ
      );
      sp.mesh.scale.setScalar(0.55 + t * 1.25);
    }
    for (let i = 0; i < anim.auroraCurtains.length; i++) {
      const a = anim.auroraCurtains[i];
      a.mesh.position.z = a.baseZ + Math.sin(elapsed * 0.35 + a.phase) * 2.5;
      (a.mesh.material as THREE.MeshBasicMaterial).opacity =
        a.baseOpacity + Math.sin(elapsed * 0.8 + a.phase) * 0.1;
    }
    for (let i = 0; i < anim.flickerMats.length; i++) {
      const f = anim.flickerMats[i];
      f.mat.emissiveIntensity = f.base + Math.sin(elapsed * f.speed + f.phase) * f.amp;
    }
    // Animated blinking / chasing / twinkling Christmas fairy lights!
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
      const { bodies, heads, hats, basePos, scales, phases, count, isPenguin, isNutcracker } = anim.spectators;
      for (let i = 0; i < count; i++) {
        const sc = scales[i];
        const bounce = Math.abs(Math.sin(elapsed * 3.4 + phases[i])) * 0.22;
        const bx = basePos[i * 3];
        const by = basePos[i * 3 + 1] + bounce;
        const bz = basePos[i * 3 + 2];
        const side = bz >= 0 ? 1 : -1;
        const rotY = side > 0 ? Math.PI : 0;

        _specDummy.position.set(bx, by, bz);
        _specDummy.rotation.set(0, rotY, 0);
        _specDummy.scale.setScalar(sc);
        _specDummy.updateMatrix();
        bodies.setMatrixAt(i, _specDummy.matrix);

        if (isPenguin) {
          _specDummy.position.set(bx, by + 0.92 * sc, bz);
          _specDummy.rotation.set(0, rotY, 0);
          _specDummy.updateMatrix();
          heads.setMatrixAt(i, _specDummy.matrix);
          _specDummy.position.set(bx, by + 0.91 * sc, bz - side * 0.22 * sc);
          _specDummy.rotation.set(side > 0 ? -Math.PI / 2 : Math.PI / 2, 0, 0);
          _specDummy.updateMatrix();
          hats.setMatrixAt(i, _specDummy.matrix);
        } else if (isNutcracker) {
          _specDummy.position.set(bx, by + 1.24 * sc, bz);
          _specDummy.rotation.set(0, rotY, 0);
          _specDummy.updateMatrix();
          heads.setMatrixAt(i, _specDummy.matrix);
          _specDummy.position.set(bx, by + 0.98 * sc, bz);
          _specDummy.updateMatrix();
          hats.setMatrixAt(i, _specDummy.matrix);
        } else {
          _specDummy.position.set(bx, by + 1.04 * sc, bz);
          _specDummy.rotation.set(0, rotY, 0);
          _specDummy.updateMatrix();
          heads.setMatrixAt(i, _specDummy.matrix);
          _specDummy.position.set(bx, by + 1.12 * sc, bz);
          _specDummy.updateMatrix();
          hats.setMatrixAt(i, _specDummy.matrix);
        }
      }
      bodies.instanceMatrix.needsUpdate = true;
      heads.instanceMatrix.needsUpdate = true;
      hats.instanceMatrix.needsUpdate = true;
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
    update,
    dispose: () => {
      worldCancelled = true;
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}

/**
 * Sculpted, biome-specific 360-degree terrain & architectural skylines using smooth displaced ridges,
 * vertex-colored sunlit peaks, baroque palace domes, sweeping stadium canopies, and rolling storybook hills.
 */
function addDistantHorizonRing(
  parent: THREE.Group,
  event: RaceEventDef,
  isNight: boolean,
  trackHalfWidth: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const isSnowy = ['penguin', 'snowman', 'santa', 'sleigh', 'reindeer', 'elf', 'caroler', 'market', 'train', 'tree', 'gifts'].includes(event.id);
  const isSweet = ['gingerbread', 'candy', 'cake', 'unicorn'].includes(event.id);
  const isPalace = event.id === 'nutcracker';
  const isSpeedway = event.id === 'car';
  const centerX = TRACK_LENGTH * 0.5;
  const horizonGroup = new THREE.Group();

  // Build 2 layered sculpted terrain rings using displaced open CylinderGeometry with vertex colors!
  const buildTerrainRing = (radius: number, baseHeight: number, amp: number, freq: number, lowHex: string, highHex: string, zScale: number) => {
    const segs = 128;
    const geo = new THREE.CylinderGeometry(radius, radius * 1.06, 1, segs, 6, true);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const lowCol = new THREE.Color(lowHex);
    const highCol = new THREE.Color(highHex);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const ang = Math.atan2(vz, vx);
      // Smooth multi-octave ridge profile (no jagged 7-sided cones!)
      const wave =
        Math.sin(ang * freq + 0.4) * 0.5 +
        Math.sin(ang * (freq * 2.1) + 1.9) * 0.3 +
        Math.cos(ang * (freq * 3.7) - 0.7) * 0.2;
      const ridgeH = Math.max(2.5, baseHeight + (wave * 0.5 + 0.5) * amp);
      const hFrac = vy + 0.5; // 0 at base, 1 at crest
      pos.setY(i, hFrac * ridgeH - 1.2);
      pos.setZ(i, vz * zScale);

      // Blend deep valley color cleanly to sunlit/snowy ridge crest!
      const blend = Math.pow(hFrac, isSnowy ? 1.35 : 1.8);
      tmpCol.copy(lowCol).lerp(highCol, blend);
      colors[i * 3] = tmpCol.r;
      colors[i * 3 + 1] = tmpCol.g;
      colors[i * 3 + 2] = tmpCol.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      side: THREE.BackSide,
    });
    disposables.push(geo, mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(centerX, 0, 0);
    return mesh;
  };

  if (isSnowy) {
    horizonGroup.add(
      buildTerrainRing(
        Math.max(115, trackHalfWidth + 86),
        14,
        24,
        6,
        isNight ? '#1b2c4e' : '#5882b0',
        isNight ? '#b5d2f7' : '#f7fbff',
        0.74
      ),
      buildTerrainRing(
        Math.max(92, trackHalfWidth + 62),
        7,
        12,
        9,
        isNight ? '#162540' : '#406a94',
        isNight ? '#587aa8' : '#b7d5f0',
        0.7
      )
    );
  } else if (isSweet) {
    horizonGroup.add(
      buildTerrainRing(
        Math.max(108, trackHalfWidth + 78),
        12,
        16,
        5,
        event.id === 'gingerbread' ? '#6b3828' : '#9c6db8',
        event.id === 'gingerbread' ? '#ffd9a8' : '#ffe3f2',
        0.74
      )
    );
  } else if (isPalace) {
    horizonGroup.add(
      buildTerrainRing(Math.max(110, trackHalfWidth + 80), 10, 12, 8, '#1e1633', '#613c6b', 0.72)
    );
    // Grand baroque palace colonnade with sculpted LatheGeometry onion domes!
    const domePts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(2.8, 0.2),
      new THREE.Vector2(3.1, 1.5),
      new THREE.Vector2(2.1, 3.3),
      new THREE.Vector2(0.85, 4.6),
      new THREE.Vector2(0.18, 5.8),
      new THREE.Vector2(0.01, 6.2),
    ];
    const domeGeo = new THREE.LatheGeometry(domePts, 24);
    const domeMat = new THREE.MeshStandardMaterial({ color: '#f2c652', roughness: 0.24, metalness: 0.88 });
    const wallMat = new THREE.MeshStandardMaterial({ color: '#38223d', roughness: 0.7 });
    const archWinMat = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
    disposables.push(domeGeo, domeMat, wallMat, archWinMat);

    for (let i = 0; i < 6; i++) {
      const px = -4 + i * 21;
      const pz = -(trackHalfWidth + 36);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 10 + (i % 2) * 3, 18), wallMat);
      tower.position.set(px, 5 + (i % 2) * 1.5, pz);
      const dome = new THREE.Mesh(domeGeo, domeMat);
      dome.position.set(px, 10 + (i % 2) * 3, pz);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 3.8), archWinMat);
      win.position.set(px, 5.5, pz + 3.4);
      disposables.push(tower.geometry, win.geometry);
      horizonGroup.add(tower, dome, win);
    }
  } else if (isSpeedway) {
    // Sweeping rolling hills + curved grandstands amphitheater canopy!
    horizonGroup.add(
      buildTerrainRing(Math.max(112, trackHalfWidth + 82), 8, 10, 7, '#2f4534', '#638252', 0.72)
    );
    const roofCurve = new THREE.CylinderGeometry(18, 18, TRACK_LENGTH + 32, 24, 1, true, 0, Math.PI * 0.42);
    roofCurve.rotateZ(Math.PI / 2);
    const roofMat = new THREE.MeshStandardMaterial({ color: '#d8dde6', roughness: 0.36, metalness: 0.65, side: THREE.DoubleSide });
    const bowlMat = new THREE.MeshStandardMaterial({ color: '#222834', roughness: 0.7 });
    disposables.push(roofCurve, roofMat, bowlMat);
    const bowl = new THREE.Mesh(new THREE.BoxGeometry(TRACK_LENGTH + 30, 8.5, 9), bowlMat);
    bowl.position.set(centerX, 3.5, -(trackHalfWidth + 28));
    const canopy = new THREE.Mesh(roofCurve, roofMat);
    canopy.position.set(centerX, 4.5, -(trackHalfWidth + 16));
    disposables.push(bowl.geometry);
    horizonGroup.add(bowl, canopy);
  } else {
    // Lush sweeping countryside hills for duck / turkey / donkey!
    horizonGroup.add(
      buildTerrainRing(
        Math.max(108, trackHalfWidth + 78),
        9,
        14,
        5,
        event.id === 'turkey' ? '#6e4728' : '#3a6e34',
        event.id === 'turkey' ? '#d98a3b' : '#7cb85a',
        0.74
      )
    );
  }

  parent.add(horizonGroup);
}

/**
 * Loads real Poly Haven CC0 PBR textures (diffuse/normal/roughness) and normalized
 * GLTF 3D prop models asynchronously so startup stays instant and every world gains
 * authentic surface relief and detailed real-world scenery.
 */
async function attachRealPbrAndModels(
  event: RaceEventDef,
  groundMat: THREE.MeshStandardMaterial,
  trackMat: THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial,
  parent: THREE.Group,
  trackHalfWidth: number,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  disposables: Array<{ dispose: () => void }>,
  isCancelled: () => boolean
): Promise<void> {
  const profile = getWorldAssetProfile(event.id);

  // 1. Apply real CC0 PBR textures to ground (full diff + nor + rough) & track (nor + rough under lane art)
  const [groundBase, trackBase] = await Promise.all([
    assetManager.loadPbrBase(profile.groundPbr, maxAnisotropy),
    assetManager.loadPbrBase(profile.trackPbr, maxAnisotropy),
  ]);
  if (isCancelled()) return;

  if (groundBase) {
    const tiled = assetManager.clonePbrWithRepeat(groundBase, 26, 20);
    disposables.push(tiled.diff, tiled.nor, tiled.rough);
    groundMat.map = tiled.diff;
    groundMat.normalMap = tiled.nor;
    groundMat.normalScale.set(profile.groundNormalScale, profile.groundNormalScale);
    groundMat.roughnessMap = tiled.rough;
    groundMat.roughness = 0.92;
    groundMat.bumpMap = null;
    groundMat.needsUpdate = true;
  }

  if (trackBase) {
    const repeatX = event.id === 'car' ? 18 : 14;
    const repeatY = Math.max(2, Math.round(trackHalfWidth * 0.42));
    const tiled = assetManager.clonePbrWithRepeat(trackBase, repeatX, repeatY);
    disposables.push(tiled.diff, tiled.nor, tiled.rough);
    // Keep procedural lane markings & start/finish graphics on trackMat.map,
    // while layering genuine Poly Haven normal & roughness micro-detail underneath!
    trackMat.normalMap = tiled.nor;
    trackMat.normalScale.set(profile.trackNormalScale, profile.trackNormalScale);
    trackMat.roughnessMap = tiled.rough;
    trackMat.roughness = profile.trackRoughnessScale;
    trackMat.bumpMap = null;
    trackMat.needsUpdate = true;
  }

  // 2. Place authentic normalized Poly Haven CC0 3D GLTF props matching each world!
  const modelPlacements: Array<{ id: ModelId; x: number; y: number; z: number; h: number; rotY: number }> = [];
  const edgeZ = trackHalfWidth + 2.35;

  const lampWorlds = ['caroler', 'market', 'nutcracker', 'gingerbread', 'tree', 'gifts', 'train', 'elf', 'santa', 'sleigh', 'penguin', 'reindeer'];
  if (lampWorlds.includes(event.id)) {
    const step = 18;
    for (let x = 2; x <= TRACK_LENGTH + 8; x += step) {
      modelPlacements.push({ id: 'street_lamp', x, y: 0, z: -edgeZ - 0.6, h: 4.5, rotY: 0 });
      modelPlacements.push({ id: 'street_lamp', x, y: 0, z: edgeZ + 0.6, h: 4.5, rotY: Math.PI });
    }
  }

  if (['market', 'turkey', 'donkey', 'caroler', 'train', 'elf'].includes(event.id)) {
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = 9 + Math.floor(i / 2) * 24;
      modelPlacements.push({ id: 'wine_barrel', x, y: 0, z: side * (edgeZ + 1.6), h: 1.25, rotY: i * 0.9 });
      modelPlacements.push({ id: 'wine_barrel', x: x + 1.05, y: 0, z: side * (edgeZ + 2.15), h: 1.15, rotY: i * 1.4 });
    }
  }

  if (['market', 'caroler', 'tree', 'snowman', 'duck', 'unicorn'].includes(event.id)) {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = 14 + i * 16;
      modelPlacements.push({ id: 'wooden_bench', x, y: 0, z: side * (edgeZ + 2.3), h: 1.05, rotY: side > 0 ? Math.PI : 0 });
    }
  }

  if (event.id === 'nutcracker' || event.id === 'unicorn') {
    const statueH = event.id === 'nutcracker' ? 3.2 : 3.6;
    modelPlacements.push(
      { id: 'horse_statue', x: TRACK_START_X - 2, y: 0, z: -edgeZ - 1.2, h: statueH, rotY: Math.PI / 2 },
      { id: 'horse_statue', x: TRACK_START_X - 2, y: 0, z: edgeZ + 1.2, h: statueH, rotY: Math.PI / 2 },
      { id: 'horse_statue', x: TRACK_FINISH_X - 1.5, y: 0, z: -edgeZ - 1.2, h: statueH, rotY: Math.PI / 2 },
      { id: 'horse_statue', x: TRACK_FINISH_X - 1.5, y: 0, z: edgeZ + 1.2, h: statueH, rotY: Math.PI / 2 }
    );
  }

  if (['nutcracker', 'gifts', 'cake'].includes(event.id)) {
    for (let x = 10; x <= TRACK_LENGTH - 4; x += 28) {
      modelPlacements.push({ id: 'chandelier', x, y: 8.6, z: 0, h: 2.2, rotY: 0 });
    }
  }

  if (event.id === 'cake' || event.id === 'gingerbread') {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      modelPlacements.push({
        id: 'carrot_cake',
        x: 12 + i * 16,
        y: 0,
        z: side * (edgeZ + 2.6),
        h: event.id === 'cake' ? 2.1 : 1.55,
        rotY: i * 0.7,
      });
    }
  }

  if (event.id === 'car') {
    for (let x = -4; x <= TRACK_LENGTH + 8; x += 6.2) {
      modelPlacements.push({ id: 'road_barrier', x, y: 0, z: -trackHalfWidth - 1.15, h: 1.05, rotY: 0 });
      modelPlacements.push({ id: 'road_barrier', x, y: 0, z: trackHalfWidth + 1.15, h: 1.05, rotY: Math.PI });
    }
  }

  if (modelPlacements.length === 0) return;

  // Preload unique models in parallel once, then clone cleanly into parent group
  const uniqueIds = Array.from(new Set(modelPlacements.map((p) => p.id)));
  await Promise.all(uniqueIds.map((id) => assetManager.loadModelNormalized(id)));
  if (isCancelled()) return;

  const modelContainer = new THREE.Group();
  const warmBulbGeo = new THREE.SphereGeometry(0.18, 10, 8);
  const warmBulbMat = new THREE.MeshBasicMaterial({ color: '#ffefc0' });
  let addedAnyBulb = false;

  for (const p of modelPlacements) {
    const inst = await assetManager.instantiateModel(p.id, p.h, isSoftwareGl, p.id !== 'chandelier');
    if (isCancelled()) return;
    if (!inst) continue;
    inst.position.set(p.x, p.y, p.z);
    inst.rotation.y = p.rotY;
    modelContainer.add(inst);

    if (p.id === 'street_lamp' || p.id === 'chandelier') {
      const bulb = new THREE.Mesh(warmBulbGeo, warmBulbMat);
      bulb.position.set(p.x, p.id === 'street_lamp' ? p.y + p.h * 0.86 : p.y + p.h * 0.4, p.z);
      modelContainer.add(bulb);
      addedAnyBulb = true;
    }
  }
  if (addedAnyBulb) {
    disposables.push(warmBulbGeo, warmBulbMat);
  } else {
    warmBulbGeo.dispose();
    warmBulbMat.dispose();
  }
  parent.add(modelContainer);
}
