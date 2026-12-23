import * as THREE from 'three';
import type { RaceEventDef, RaceThemeId } from '../types/race';
import {
  createBannerTextTexture,
  createCheckerTexture,
  createGroundTexture,
  createSkyDomeTexture,
  createStripeTexture,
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
  dispose: () => void;
}

export const TRACK_START_X = 0;
export const TRACK_LENGTH = 92;
export const TRACK_FINISH_X = TRACK_START_X + TRACK_LENGTH;

export function computeTrackHalfWidth(laneCount: number): number {
  const perLane = laneCount <= 8 ? 2.4 : laneCount <= 16 ? 1.85 : laneCount <= 24 ? 1.45 : 1.25;
  return Math.max(6.2, (laneCount * perLane) * 0.5 + 1.0);
}

function buildGantry(
  x: number,
  halfWidth: number,
  event: RaceEventDef,
  isFinish: boolean,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>
): THREE.Group {
  const gantry = new THREE.Group();
  gantry.position.set(x, 0, 0);

  const pillarColor =
    event.id === 'gingerbread' ? '#fff7eb'
    : event.id === 'donkey' ? '#d4b48a'
    : event.id === 'duck' ? '#6d4c33'
    : event.id === 'unicorn' ? '#f6d887'
    : event.id === 'car' ? '#232830'
    : '#4e372a';

  let pillarMat: THREE.Material;
  if (event.id === 'gingerbread') {
    const tex = createStripeTexture('#c82832', '#fff7ef', maxAnisotropy, 1);
    tex.repeat.set(1, 3);
    disposables.push(tex);
    pillarMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, metalness: 0.05 });
  } else {
    pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: event.id === 'unicorn' || event.id === 'car' ? 0.3 : 0.72,
      metalness: event.id === 'unicorn' ? 0.75 : event.id === 'car' ? 0.6 : 0.08,
    });
  }
  disposables.push(pillarMat);

  const height = 7.2;
  const span = halfWidth * 2 + 1.6;
  const postGeo = new THREE.CylinderGeometry(0.45, 0.52, height, 14);
  disposables.push(postGeo);

  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(postGeo, pillarMat);
    post.position.set(0, height * 0.5, side * (halfWidth + 0.7));
    post.castShadow = true;
    post.receiveShadow = true;
    gantry.add(post);

    // Ornamental finial cap
    const capGeo = new THREE.SphereGeometry(0.62, 14, 10);
    const capMat = new THREE.MeshStandardMaterial({
      color: isFinish ? '#f2c14e' : event.accentHex,
      roughness: 0.28,
      metalness: isFinish ? 0.8 : 0.2,
    });
    disposables.push(capGeo, capMat);
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(0, height + 0.32, side * (halfWidth + 0.7));
    gantry.add(cap);
  }

  // Top cross-banner facing toward start/camera side
  const bannerHeight = 2.05;
  const bannerGeo = new THREE.BoxGeometry(0.55, bannerHeight, span);
  const bannerTex = isFinish
    ? createBannerTextTexture('FINISH', '#191d24', '#f7d560', event.accentHex, maxAnisotropy)
    : createBannerTextTexture('START', event.accentHex, '#fff8ed', '#f5d27a', maxAnisotropy);
  const checkerTex = createCheckerTexture(maxAnisotropy);
  disposables.push(bannerGeo, bannerTex, checkerTex);

  const bannerFrontMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.48, metalness: 0.1 });
  const sideMat = new THREE.MeshStandardMaterial({ color: isFinish ? '#1f242e' : event.accentHex, roughness: 0.6 });
  disposables.push(bannerFrontMat, sideMat);

  const beam = new THREE.Mesh(bannerGeo, [bannerFrontMat, bannerFrontMat, sideMat, sideMat, sideMat, sideMat]);
  beam.position.set(0, height - 0.5, 0);
  beam.castShadow = true;
  gantry.add(beam);

  // Subtle checker strip below finish gantry
  if (isFinish) {
    const stripGeo = new THREE.BoxGeometry(0.58, 0.52, span);
    const stripMat = new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.5 });
    disposables.push(stripGeo, stripMat);
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.position.set(0, height - 1.78, 0);
    gantry.add(strip);
  }

  // Ground start / finish line mat
  const groundLineGeo = new THREE.PlaneGeometry(isFinish ? 2.4 : 1.0, halfWidth * 2);
  const groundLineMat = isFinish
    ? new THREE.MeshStandardMaterial({
        map: checkerTex,
        roughness: 0.6,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    : new THREE.MeshStandardMaterial({
        color: '#faf6ee',
        roughness: 0.55,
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

function addPineForest(
  parent: THREE.Group,
  halfWidth: number,
  isSnowy: boolean,
  count: number,
  disposables: Array<{ dispose: () => void }>
): void {
  const trunkGeo = new THREE.CylinderGeometry(0.32, 0.45, 2.2, 8);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4c3424', roughness: 0.92 });
  const tier1Geo = new THREE.ConeGeometry(2.3, 3.8, 9);
  const tier2Geo = new THREE.ConeGeometry(1.75, 3.3, 9);
  const foliageColor = isSnowy ? '#214a42' : '#2e5d3d';
  const foliageMat = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.85 });
  const snowCapGeo = new THREE.ConeGeometry(1.15, 1.8, 9);
  const snowCapMat = new THREE.MeshStandardMaterial({ color: '#f2f7fc', roughness: 0.9 });
  disposables.push(trunkGeo, trunkMat, tier1Geo, tier2Geo, foliageMat, snowCapGeo, snowCapMat);

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  const tier1s = new THREE.InstancedMesh(tier1Geo, foliageMat, count);
  const tier2s = new THREE.InstancedMesh(tier2Geo, foliageMat, count);
  const caps = isSnowy ? new THREE.InstancedMesh(snowCapGeo, snowCapMat, count) : null;

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = -18 + Math.random() * (TRACK_LENGTH + 48);
    const z = side * (halfWidth + 4.5 + Math.random() * 24);
    const scale = 0.78 + Math.random() * 0.65;

    dummy.position.set(x, 1.1 * scale, z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 3.2 * scale;
    dummy.updateMatrix();
    tier1s.setMatrixAt(i, dummy.matrix);

    dummy.position.y = 5.1 * scale;
    dummy.updateMatrix();
    tier2s.setMatrixAt(i, dummy.matrix);

    tint.set(foliageColor).offsetHSL((Math.random() - 0.5) * 0.03, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.08);
    tier1s.setColorAt(i, tint);
    tier2s.setColorAt(i, tint);

    if (caps) {
      dummy.position.y = 6.2 * scale;
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
    }
  }

  trunks.computeBoundingSphere();
  tier1s.computeBoundingSphere();
  tier2s.computeBoundingSphere();
  parent.add(trunks, tier1s, tier2s);
  if (caps) {
    caps.computeBoundingSphere();
    parent.add(caps);
  }
}

function addThemeProps(
  theme: RaceThemeId,
  parent: THREE.Group,
  halfWidth: number,
  maxAnisotropy: number,
  disposables: Array<{ dispose: () => void }>
): void {
  // Distant mountain / ridge silhouette horizon ring so the world feels vast
  if (theme === 'snowman' || theme === 'reindeer' || theme === 'donkey') {
    const peakGeo = new THREE.ConeGeometry(16, 28, 6);
    const peakColor = theme === 'donkey' ? '#b88b61' : theme === 'reindeer' ? '#2c485e' : '#8da9c4';
    const peakMat = new THREE.MeshStandardMaterial({ color: peakColor, roughness: 0.95, flatShading: true });
    disposables.push(peakGeo, peakMat);
    const peaks = new THREE.InstancedMesh(peakGeo, peakMat, 18);
    const d = new THREE.Object3D();
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -25 + (i / 18) * (TRACK_LENGTH + 75);
      const z = side * (halfWidth + 46 + Math.random() * 20);
      const s = 0.8 + Math.random() * 1.1;
      d.position.set(x, 12 * s, z);
      d.scale.set(s * 1.4, s, s);
      d.rotation.y = Math.random() * Math.PI;
      d.updateMatrix();
      peaks.setMatrixAt(i, d.matrix);
    }
    peaks.computeBoundingSphere();
    parent.add(peaks);
  }

  // Side curb rails / decorative border posts running the entire course
  if (theme === 'gingerbread') {
    const stripeTex = createStripeTexture('#cc2b36', '#fff8ee', maxAnisotropy, 1);
    stripeTex.repeat.set(1, 2);
    const poleGeo = new THREE.CylinderGeometry(0.22, 0.22, 2.8, 12);
    const poleMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.35, metalness: 0.05 });
    const gumGeo = new THREE.SphereGeometry(0.85, 14, 12);
    const gumColors = ['#e04652', '#2ca56f', '#f0a630', '#9254c4'];
    disposables.push(stripeTex, poleGeo, poleMat, gumGeo);

    for (let x = 2; x < TRACK_LENGTH; x += 10) {
      for (const side of [-1, 1]) {
        const cane = new THREE.Mesh(poleGeo, poleMat);
        cane.position.set(x, 1.4, side * (halfWidth + 1.1));
        cane.castShadow = true;
        parent.add(cane);

        const gumMat = new THREE.MeshStandardMaterial({
          color: gumColors[(x + (side > 0 ? 1 : 0)) % gumColors.length],
          roughness: 0.28,
          metalness: 0.05,
        });
        disposables.push(gumMat);
        const gum = new THREE.Mesh(gumGeo, gumMat);
        gum.scale.set(1.2, 0.85, 1.2);
        gum.position.set(x + 4.5, 0.55, side * (halfWidth + 3.2 + Math.random() * 6));
        parent.add(gum);
      }
    }
    // Frosted gingerbread cottages in the distance
    const wallGeo = new THREE.BoxGeometry(5.5, 4.2, 4.8);
    const wallMat = new THREE.MeshStandardMaterial({ color: '#8f4f28', roughness: 0.85 });
    const roofGeo = new THREE.ConeGeometry(4.6, 3.2, 4);
    const roofMat = new THREE.MeshStandardMaterial({ color: '#fff8ef', roughness: 0.65 });
    disposables.push(wallGeo, wallMat, roofGeo, roofMat);
    for (let i = 0; i < 10; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const hx = 6 + i * 9;
      const hz = side * (halfWidth + 12 + (i % 3) * 4);
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(hx, 2.1, hz);
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.position.set(hx, 5.6, hz);
      roof.rotation.y = Math.PI / 4;
      parent.add(wall, roof);
    }
  } else if (theme === 'snowman' || theme === 'reindeer') {
    addPineForest(parent, halfWidth, true, 76, disposables);
    // Warm wooden lantern posts lining track edge
    const postGeo = new THREE.CylinderGeometry(0.12, 0.16, 3.0, 8);
    const postMat = new THREE.MeshStandardMaterial({ color: '#3b281c', roughness: 0.88 });
    const glowGeo = new THREE.BoxGeometry(0.42, 0.55, 0.42);
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#ffdfa0',
      emissive: new THREE.Color('#ffaa38'),
      emissiveIntensity: 1.35,
      roughness: 0.2,
    });
    disposables.push(postGeo, postMat, glowGeo, glowMat);
    for (let x = 4; x < TRACK_LENGTH; x += 14) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(x, 1.5, side * (halfWidth + 1.2));
        const lamp = new THREE.Mesh(glowGeo, glowMat);
        lamp.position.set(x, 3.1, side * (halfWidth + 1.2));
        parent.add(post, lamp);
      }
    }
    if (theme === 'reindeer') {
      // Soft glowing aurora ribbons across the Nordic sky
      const auroraColors = ['#3be3b8', '#4d9ee8'];
      for (let i = 0; i < 2; i++) {
        const aGeo = new THREE.PlaneGeometry(140, 22, 24, 1);
        const pos = aGeo.attributes.position;
        for (let v = 0; v < pos.count; v++) {
          const px = pos.getX(v);
          pos.setZ(v, Math.sin(px * 0.06 + i * 2) * 12);
        }
        aGeo.computeVertexNormals();
        const aMat = new THREE.MeshBasicMaterial({
          color: auroraColors[i],
          transparent: true,
          opacity: 0.2,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        ribbon.position.set(TRACK_LENGTH * 0.5, 34 + i * 8, -halfWidth - 36 - i * 10);
        ribbon.rotation.x = 0.2;
        parent.add(ribbon);
      }
    }
  } else if (theme === 'elf') {
    addPineForest(parent, halfWidth, true, 54, disposables);
    // Colorful stacked gift boxes lining the workshop lane
    const giftGeo = new THREE.BoxGeometry(1.7, 1.4, 1.7);
    const giftPalette = ['#c82d38', '#1f7a4c', '#d9a426', '#2864a8'];
    const ribbonMat = new THREE.MeshStandardMaterial({ color: '#f7d560', roughness: 0.3, metalness: 0.55 });
    disposables.push(giftGeo, ribbonMat);
    for (let x = 4; x < TRACK_LENGTH; x += 9) {
      for (const side of [-1, 1]) {
        const mat = new THREE.MeshStandardMaterial({
          color: giftPalette[(x + (side > 0 ? 2 : 0)) % giftPalette.length],
          roughness: 0.5,
        });
        disposables.push(mat);
        const gift = new THREE.Mesh(giftGeo, mat);
        const s = 0.75 + (x % 3) * 0.22;
        gift.scale.setScalar(s);
        gift.position.set(x, 0.7 * s, side * (halfWidth + 2.2));
        gift.rotation.y = (x * 0.3) % 0.8;
        gift.castShadow = true;
        parent.add(gift);

        const ribGeo = new THREE.BoxGeometry(1.74 * s, 0.22 * s, 1.74 * s);
        disposables.push(ribGeo);
        const rib = new THREE.Mesh(ribGeo, ribbonMat);
        rib.position.copy(gift.position);
        rib.rotation.y = gift.rotation.y;
        parent.add(rib);
      }
    }
  } else if (theme === 'donkey') {
    // Tall Italian cypress trees & terracotta stone bollards
    const cTrunkGeo = new THREE.CylinderGeometry(0.28, 0.35, 2.0, 8);
    const cTrunkMat = new THREE.MeshStandardMaterial({ color: '#5c4028', roughness: 0.92 });
    const cLeafGeo = new THREE.ConeGeometry(1.3, 8.2, 10);
    const cLeafMat = new THREE.MeshStandardMaterial({ color: '#3b5c34', roughness: 0.88 });
    disposables.push(cTrunkGeo, cTrunkMat, cLeafGeo, cLeafMat);
    const trunks = new THREE.InstancedMesh(cTrunkGeo, cTrunkMat, 52);
    const leaves = new THREE.InstancedMesh(cLeafGeo, cLeafMat, 52);
    const d = new THREE.Object3D();
    for (let i = 0; i < 52; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = -12 + Math.random() * (TRACK_LENGTH + 32);
      const z = side * (halfWidth + 4 + Math.random() * 20);
      const s = 0.75 + Math.random() * 0.55;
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

    // Low terracotta fence posts
    const fenceGeo = new THREE.BoxGeometry(0.65, 1.2, 0.65);
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#c47b4a', roughness: 0.85 });
    disposables.push(fenceGeo, fenceMat);
    for (let x = 2; x < TRACK_LENGTH; x += 8) {
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(fenceGeo, fenceMat);
        post.position.set(x, 0.6, side * (halfWidth + 0.9));
        post.castShadow = true;
        parent.add(post);
      }
    }
  } else if (theme === 'unicorn') {
    // Silk golden pennant poles + fluffy cloud clusters
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 8);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#f2cb68', roughness: 0.25, metalness: 0.85 });
    const flagGeo = new THREE.ConeGeometry(0.65, 1.9, 4);
    const colors = ['#f28db2', '#b983ff', '#7bdff2', '#ffcf70'];
    disposables.push(poleGeo, poleMat, flagGeo);
    for (let x = 4; x < TRACK_LENGTH; x += 10) {
      for (const side of [-1, 1]) {
        const pole = new THREE.Mesh(poleGeo, poleMat);
        pole.position.set(x, 2.1, side * (halfWidth + 1.2));
        const fMat = new THREE.MeshStandardMaterial({ color: colors[x % colors.length], roughness: 0.55 });
        disposables.push(fMat);
        const flag = new THREE.Mesh(flagGeo, fMat);
        flag.rotation.z = Math.PI / 2;
        flag.position.set(x - 0.8, 3.7, side * (halfWidth + 1.2));
        parent.add(pole, flag);
      }
    }
    const cloudGeo = new THREE.SphereGeometry(2.8, 12, 10);
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#fff8fc', roughness: 0.9 });
    disposables.push(cloudGeo, cloudMat);
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const cl = new THREE.Mesh(cloudGeo, cloudMat);
      cl.scale.set(1.8, 0.75, 1.2);
      cl.position.set(i * 6.5 - 5, 1.1, side * (halfWidth + 14 + (i % 3) * 5));
      parent.add(cl);
    }
  } else if (theme === 'duck') {
    addPineForest(parent, halfWidth + 3, false, 40, disposables);
    // Stone canal walls + lily pads
    const wallGeo = new THREE.BoxGeometry(TRACK_LENGTH + 30, 0.75, 1.1);
    const wallMat = new THREE.MeshStandardMaterial({ color: '#a8a296', roughness: 0.9 });
    disposables.push(wallGeo, wallMat);
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(TRACK_LENGTH * 0.5, 0.25, side * (halfWidth + 0.55));
      wall.receiveShadow = true;
      parent.add(wall);
    }
    const padGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12);
    const padMat = new THREE.MeshStandardMaterial({ color: '#3b8c4e', roughness: 0.6 });
    disposables.push(padGeo, padMat);
    for (let x = 3; x < TRACK_LENGTH; x += 6) {
      for (const side of [-1, 1]) {
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(x + Math.random() * 2, 0.05, side * (halfWidth - 0.85));
        parent.add(pad);
      }
    }
  } else {
    // Car: red/white kerbs + floodlight towers
    const kerbGeo = new THREE.BoxGeometry(TRACK_LENGTH + 20, 0.16, 0.95);
    const kerbTex = createStripeTexture('#cc222a', '#f7f5f0', maxAnisotropy, 18);
    const kerbMat = new THREE.MeshStandardMaterial({ map: kerbTex, roughness: 0.7 });
    disposables.push(kerbGeo, kerbTex, kerbMat);
    for (const side of [-1, 1]) {
      const kerb = new THREE.Mesh(kerbGeo, kerbMat);
      kerb.position.set(TRACK_LENGTH * 0.5, 0.08, side * (halfWidth + 0.45));
      parent.add(kerb);
    }
    const mastGeo = new THREE.CylinderGeometry(0.16, 0.24, 11, 8);
    const mastMat = new THREE.MeshStandardMaterial({ color: '#39404d', roughness: 0.4, metalness: 0.8 });
    const headGeo = new THREE.BoxGeometry(1.4, 0.7, 2.2);
    const headMat = new THREE.MeshStandardMaterial({
      color: '#fff4da',
      emissive: new THREE.Color('#ffefc2'),
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    disposables.push(mastGeo, mastMat, headGeo, headMat);
    for (let x = 5; x < TRACK_LENGTH + 5; x += 18) {
      for (const side of [-1, 1]) {
        const mast = new THREE.Mesh(mastGeo, mastMat);
        mast.position.set(x, 5.5, side * (halfWidth + 3.2));
        const head = new THREE.Mesh(headGeo, headMat);
        head.position.set(x, 11, side * (halfWidth + 3.0));
        parent.add(mast, head);
      }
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
  const group = new THREE.Group();
  scene.add(group);

  const trackHalfWidth = computeTrackHalfWidth(laneCount);
  const isNight = event.id !== 'donkey' && event.id !== 'duck' && event.id !== 'unicorn' && event.id !== 'car';

  // Horizon-matched atmospheric fog
  scene.fog = new THREE.FogExp2(event.fogHex, isNight ? 0.0068 : 0.0055);
  scene.background = new THREE.Color(event.skyHorizonHex);

  // Gradient sky dome
  const skyTex = createSkyDomeTexture(event.skyTopHex, event.skyHorizonHex, isNight);
  const skyGeo = new THREE.SphereGeometry(220, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false });
  disposables.push(skyTex, skyGeo, skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.set(TRACK_LENGTH * 0.5, 0, 0);
  group.add(skyDome);

  // Warm / cool 3-point lighting rig
  const hemi = new THREE.HemisphereLight(
    event.skyHorizonHex,
    event.groundHex,
    isNight ? 0.85 : 1.05
  );
  group.add(hemi);

  const keyLight = new THREE.DirectionalLight(
    isNight ? '#fff2d8' : '#fff7e6',
    isNight ? 1.85 : 2.15
  );
  keyLight.position.set(22, 34, 24);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 1024;
  keyLight.shadow.mapSize.height = 1024;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 110;
  keyLight.shadow.camera.left = -28;
  keyLight.shadow.camera.right = 28;
  keyLight.shadow.camera.top = 24;
  keyLight.shadow.camera.bottom = -24;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  group.add(keyLight);
  group.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(
    event.id === 'reindeer' ? '#58e2c4' : event.id === 'unicorn' ? '#f7b2d9' : '#9cc7f2',
    0.7
  );
  rimLight.position.set(-20, 16, -28);
  group.add(rimLight);

  // Vast surrounding ground plane
  const groundTex = createGroundTexture(event.id, maxAnisotropy);
  const groundGeo = new THREE.PlaneGeometry(340, 260);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  disposables.push(groundTex, groundGeo, groundMat);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(TRACK_LENGTH * 0.5, -0.04, 0);
  ground.receiveShadow = true;
  group.add(ground);

  // Textured race course surface
  const trackTexture = createTrackTexture(event.id, laneCount, maxAnisotropy);
  const trackGeo = new THREE.PlaneGeometry(TRACK_LENGTH + 34, trackHalfWidth * 2);
  const trackMat = new THREE.MeshStandardMaterial({
    map: trackTexture,
    roughness: event.id === 'duck' ? 0.16 : event.id === 'car' ? 0.72 : 0.85,
    metalness: event.id === 'duck' ? 0.25 : 0.04,
  });
  disposables.push(trackTexture, trackGeo, trackMat);
  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.set(TRACK_LENGTH * 0.5 - 2, 0.015, 0);
  trackMesh.receiveShadow = true;
  group.add(trackMesh);

  // Grand Start & Finish arches
  const startGate = buildGantry(TRACK_START_X + 0.6, trackHalfWidth, event, false, maxAnisotropy, disposables);
  const finishGate = buildGantry(TRACK_FINISH_X, trackHalfWidth, event, true, maxAnisotropy, disposables);
  group.add(startGate, finishGate);

  // Rich environmental props
  addThemeProps(event.id, group, trackHalfWidth, maxAnisotropy, disposables);

  // Floating atmospheric particles
  const particleCount = isSoftwareGl ? 140 : 280;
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

    if (['snowman', 'elf', 'reindeer', 'santa', 'tree', 'gifts', 'candy', 'cake', 'train', 'market'].includes(event.id)) {
      velocities[i * 3] = -0.6 - Math.random() * 1.1;
      velocities[i * 3 + 1] = -1.6 - Math.random() * 1.8;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.6;
    } else if (event.id === 'gingerbread' || event.id === 'unicorn') {
      velocities[i * 3] = (Math.random() - 0.5) * 0.8;
      velocities[i * 3 + 1] = 0.5 + Math.random() * 0.9;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.8;
    } else {
      velocities[i * 3] = -1.2 - Math.random() * 1.2;
      velocities[i * 3 + 1] = (Math.random() - 0.5) * 0.6;
      velocities[i * 3 + 2] = (Math.random() - 0.5) * 0.5;
    }
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const pColor =
    ['snowman', 'elf', 'reindeer', 'santa', 'tree', 'gifts', 'candy', 'cake', 'train', 'market'].includes(event.id) ? '#ffffff'
    : event.id === 'gingerbread' ? '#ffe2b0'
    : event.id === 'unicorn' ? '#ffdcf5'
    : event.id === 'donkey' ? '#f5dbb3'
    : event.id === 'duck' ? '#dff5ff'
    : '#ffd080';
  const pMat = new THREE.PointsMaterial({
    color: pColor,
    size: ['snowman', 'reindeer', 'santa', 'tree', 'gifts', 'candy', 'cake', 'train', 'market'].includes(event.id) ? 0.42 : 0.34,
    transparent: true,
    opacity: event.id === 'donkey' || event.id === 'car' ? 0.55 : 0.82,
    depthWrite: false,
  });
  disposables.push(pGeo, pMat);
  const ambientParticles = new THREE.Points(pGeo, pMat);
  ambientParticles.frustumCulled = false;
  group.add(ambientParticles);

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
    dispose: () => {
      scene.remove(group);
      disposables.forEach((d) => d.dispose());
    },
  };
}
