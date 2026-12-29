import * as THREE from 'three';
import type { QualityTier, RaceEventDef, RaceThemeId } from '../types/race';
import {
  createBarkTexture,
  createBannerPatternTexture,
  createCheckerTexture,
  createCottageWallTexture,
  createDesertSandstoneTexture,
  createSandstoneNormalTexture,
  createShingleRoofTexture,
  createStoneWallTexture,
  createStripeTexture,
  createWeatheredWoodTexture,
  createWoodNormalTexture,
} from './textures';
import {
  getCloudPuffTexture,
  getCrossedTuftGeo,
  getGrassTuftTexture,
  getSculptedBoulderGeo,
} from './foliage';

export interface BoostPadZone {
  x: number;
  halfLen: number;
  mult: number;
}

export interface JumpRampZone {
  x: number;
  len: number;
  height: number;
}

export interface WorldBuilderCtx {
  parent: THREE.Group;
  theme: RaceThemeId;
  event: RaceEventDef;
  halfWidth: number;
  trackLength: number;
  isNight: boolean;
  maxAnisotropy: number;
  resolvedTier: Exclude<QualityTier, 'auto'>;
  disposables: Array<{ dispose: () => void }>;
  sampleAt: (x: number) => { y: number; z: number; yaw: number; pitch: number; bank: number };
  rng: (seed: number) => number;
  makeRoundedBoxGeo: (w: number, h: number, d: number, r?: number, segs?: number) => THREE.ExtrudeGeometry;
  createFacetedIcebergGeo: (radius?: number, height?: number) => THREE.BufferGeometry;
  createAuroraMaterial: (colorHex: string, opacity?: number) => THREE.ShaderMaterial;
  addVillageCottage: (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    rotY: number,
    scale: number,
    wallTex: THREE.CanvasTexture,
    roofHex: string,
    width?: number,
    height?: number,
    frostedRoof?: boolean
  ) => void;
  addGrandstand: (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    rotY: number,
    width: number,
    standMat: THREE.MeshStandardMaterial,
    roofMat: THREE.MeshStandardMaterial,
    ledMat: THREE.MeshStandardMaterial
  ) => void;
  addOrganicDeciduousTree: (
    parent: THREE.Group,
    x: number,
    y: number,
    z: number,
    scale: number,
    trunkMat: THREE.MeshStandardMaterial,
    canopyMat: THREE.MeshStandardMaterial
  ) => void;
  addEvergreenTree: (
    parent: THREE.Group,
    x: number,
    z: number,
    scale: number,
    foliageHex: string,
    frosted: boolean,
    baseY: number
  ) => void;
  addPineForest: (halfOffset: number, foliageHex: string, count: number, frosted?: boolean) => void;
  addSignpost: (
    x: number,
    y: number,
    z: number,
    rotY: number,
    label: string,
    bgHex: string,
    textHex: string,
    borderHex: string
  ) => void;
  addLanternRow: (spacing: number, glowHex: string, postHex: string) => void;
  pushBlinkBulb: (x: number, y: number, z: number, colorIdx: number) => void;
  addSpinner: (obj: THREE.Object3D, axis: 'x' | 'y' | 'z', speed: number) => void;
  addBobber: (obj: THREE.Object3D, baseY: number, amp: number, speed: number, phase: number) => void;
  addAurora: (mesh: THREE.Mesh, baseOpacity: number, phase: number, baseZ: number) => void;
  addFlicker: (mat: THREE.MeshStandardMaterial, base: number, amp: number, phase: number, speed: number) => void;
}

/** Glowing speed boost strips & sculpted launch ramps aligned to track curvature */
export function addTrackBoostPadsAndRamps(ctx: WorldBuilderCtx): {
  boostPads: BoostPadZone[];
  jumpRamps: JumpRampZone[];
} {
  const { parent, event, halfWidth, disposables, sampleAt, makeRoundedBoxGeo, addFlicker } = ctx;
  const boostPads: BoostPadZone[] = [];
  const jumpRamps: JumpRampZone[] = [];

  const isWater = Boolean(event.isWaterTrack);
  const padColor = isWater ? '#38f2ff' : event.id === 'cyberlab' ? '#00f5d4' : '#ffcf33';
  const padMat = new THREE.MeshStandardMaterial({
    color: padColor,
    emissive: new THREE.Color(padColor),
    emissiveIntensity: 1.5,
    roughness: 0.22,
    metalness: 0.35,
    transparent: isWater,
    opacity: isWater ? 0.85 : 1.0,
    toneMapped: false,
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#1b2230', roughness: 0.38, metalness: 0.72 });
  const rampMat = new THREE.MeshStandardMaterial({
    color: isWater ? '#d98a36' : event.accentHex,
    roughness: 0.42,
    metalness: 0.25,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: '#ffe078',
    emissive: new THREE.Color('#ff9d1c'),
    emissiveIntensity: 0.8,
    roughness: 0.25,
  });
  disposables.push(padMat, trimMat, rampMat, stripeMat);
  addFlicker(padMat, 1.45, 0.4, 0.3, 4.4);

  const padXs = [30, 56, 80];
  const padW = Math.max(4.4, halfWidth * 1.45);
  const baseGeo = makeRoundedBoxGeo(3.2, 0.07, padW, 0.03, 2);
  const railGeo = makeRoundedBoxGeo(3.32, 0.095, 0.24, 0.03, 2);
  const chevShape = new THREE.Shape();
  chevShape.moveTo(-0.42, -0.58);
  chevShape.lineTo(0.05, -0.58);
  chevShape.lineTo(0.55, 0);
  chevShape.lineTo(0.05, 0.58);
  chevShape.lineTo(-0.42, 0.58);
  chevShape.lineTo(0.05, 0);
  chevShape.closePath();
  const arrowGeo = new THREE.ExtrudeGeometry(chevShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  arrowGeo.rotateX(-Math.PI / 2);
  disposables.push(baseGeo, railGeo, arrowGeo);

  for (const bx of padXs) {
    const p = sampleAt(bx);
    const padGrp = new THREE.Group();
    padGrp.position.set(bx, p.y + 0.035, p.z);
    padGrp.rotation.order = 'YXZ';
    padGrp.rotation.set(p.bank, p.yaw, p.pitch);

    const base = new THREE.Mesh(baseGeo, trimMat);
    base.receiveShadow = true;
    padGrp.add(base);

    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(railGeo, trimMat);
      rail.position.set(0, 0.02, side * (padW * 0.5 - 0.1));
      padGrp.add(rail);
    }

    const laneCount = Math.max(2, Math.floor((halfWidth * 1.3) / 3.2));
    for (let li = 0; li < laneCount; li++) {
      const zOff = (li - (laneCount - 1) * 0.5) * 3.0;
      const chevA = new THREE.Mesh(arrowGeo, padMat);
      chevA.position.set(-0.62, 0.042, zOff);
      const chevB = new THREE.Mesh(arrowGeo, padMat);
      chevB.position.set(0.32, 0.042, zOff);
      padGrp.add(chevA, chevB);
    }

    parent.add(padGrp);
    boostPads.push({ x: bx, halfLen: 1.85, mult: 1.28 });
  }

  // Sculpted launch ramps on action / terrain / vehicle / stunt tracks
  const hasRamps = !['kitchen', 'laundry', 'suburbia'].includes(event.id);
  if (hasRamps) {
    const rampXs = [38, 66];
    const rampW = Math.max(4.4, halfWidth * 1.32);
    const rampLen = 4.2;
    const rampH = isWater ? 0.55 : 0.78;

    const rShape = new THREE.Shape();
    rShape.moveTo(-rampLen * 0.5, 0);
    rShape.lineTo(rampLen * 0.5, 0);
    rShape.lineTo(rampLen * 0.5, rampH);
    rShape.quadraticCurveTo(0, rampH * 0.42, -rampLen * 0.5, 0);
    rShape.closePath();

    const rGeo = new THREE.ExtrudeGeometry(rShape, {
      depth: rampW,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    rGeo.translate(0, 0, -rampW * 0.5);
    const lipGeo = new THREE.BoxGeometry(0.28, 0.14, rampW + 0.1);
    disposables.push(rGeo, lipGeo);

    for (const rx of rampXs) {
      const p = sampleAt(rx);
      const grp = new THREE.Group();
      grp.position.set(rx, p.y + 0.02, p.z);
      grp.rotation.order = 'YXZ';
      grp.rotation.set(p.bank, p.yaw, p.pitch);

      const ramp = new THREE.Mesh(rGeo, rampMat);
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      const lip = new THREE.Mesh(lipGeo, stripeMat);
      lip.position.set(rampLen * 0.48, rampH, 0);
      grp.add(ramp, lip);
      parent.add(grp);

      jumpRamps.push({ x: rx, len: rampLen + 2.4, height: rampH + 0.45 });
    }
  }

  return { boostPads, jumpRamps };
}

/** Builds distinct, vivid year-round 3D scenery for all 18 race worlds */
export function addWorldScenery(ctx: WorldBuilderCtx): void {
  const {
    parent,
    theme,
    event,
    halfWidth,
    trackLength,
    isNight,
    maxAnisotropy,
    resolvedTier,
    disposables,
    sampleAt,
    rng,
    makeRoundedBoxGeo,
    createFacetedIcebergGeo,
    createAuroraMaterial,
    addVillageCottage,
    addGrandstand,
    addOrganicDeciduousTree,
    addEvergreenTree,
    addPineForest,
    addSignpost,
    addLanternRow,
    pushBlinkBulb,
    addSpinner,
    addBobber,
    addAurora,
    addFlicker,
  } = ctx;

  // Festive championship archway pair framing mid-course skyline on outdoor tracks
  if (!['kitchen', 'laundry', 'cyberlab'].includes(theme)) {
    const landmarkMat = new THREE.MeshStandardMaterial({
      color: event.accentHex,
      roughness: 0.36,
      metalness: 0.16,
      emissive: isNight ? event.accentHex : '#000000',
      emissiveIntensity: isNight ? 0.14 : 0,
    });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#ffea9c', roughness: 0.25, metalness: 0.55 });
    const archGeo = new THREE.TorusGeometry(3.2, 0.38, 10, 32, Math.PI);
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.6, 4.8, 10);
    disposables.push(landmarkMat, trimMat, archGeo, pillarGeo);

    for (const side of [-1, 1]) {
      const arch = new THREE.Group();
      const top = new THREE.Mesh(archGeo, landmarkMat);
      top.rotation.z = Math.PI;
      top.position.y = 4.8;
      arch.add(top);
      for (const px of [-2.95, 2.95]) {
        const pil = new THREE.Mesh(pillarGeo, landmarkMat);
        pil.position.set(px, 2.4, 0);
        arch.add(pil);
      }
      const p = sampleAt(trackLength * 0.42);
      arch.position.set(trackLength * 0.42, p.y, p.z + side * (halfWidth + 19));
      parent.add(arch);
    }
  }

  switch (theme) {
    case 'safari': {
      const barkTex = createBarkTexture(maxAnisotropy, '#593b25', '#875f3e');
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });
      const acaciaMat = new THREE.MeshStandardMaterial({ color: '#5c8a36', roughness: 0.78 });
      const acaciaGoldMat = new THREE.MeshStandardMaterial({ color: '#829c3a', roughness: 0.78 });
      const sandstoneTex = createDesertSandstoneTexture(maxAnisotropy);
      const sandstoneNorm = createSandstoneNormalTexture(maxAnisotropy);
      const mesaMat = new THREE.MeshStandardMaterial({
        map: sandstoneTex,
        normalMap: sandstoneNorm,
        normalScale: new THREE.Vector2(1.3, 1.3),
        roughness: 0.94,
        flatShading: true,
      });
      const grassTex = getGrassTuftTexture('#8a8f3e', '#d6be62', '#ffcf48', maxAnisotropy);
      const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.88 });
      const tuftGeo = getCrossedTuftGeo(1.6, 1.25);
      const mesaGeo = new THREE.CylinderGeometry(8.5, 15.5, 18, 12, 3);
      const mPos = mesaGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < mPos.count; i++) {
        const vx = mPos.getX(i);
        const vy = mPos.getY(i);
        const vz = mPos.getZ(i);
        const s = 0.86 + 0.14 * Math.sin(vy * 0.7) + 0.12 * Math.cos(Math.atan2(vz, vx) * 4);
        mPos.setX(i, vx * s);
        mPos.setZ(i, vz * s);
      }
      mesaGeo.computeVertexNormals();
      disposables.push(barkTex, trunkMat, acaciaMat, acaciaGoldMat, sandstoneTex, mesaMat, grassMat, mesaGeo);

      for (let x = -6; x <= trackLength + 14; x += 6.5) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 2.7 + side * 9);
          const z = tp.z + side * (halfWidth + 3.2 + seed * 4.5);
          if (side > 0) {
            // Foreground (camera side): low desert tufts only so track and racers are completely visible
            const g = new THREE.Mesh(tuftGeo, grassMat);
            g.scale.setScalar(0.9 + seed * 0.6);
            g.position.set(x, tp.y - 0.04, z);
            g.rotation.y = seed * 6.28;
            parent.add(g);
          } else if (seed < 0.45) {
            const g = new THREE.Mesh(tuftGeo, grassMat);
            g.scale.setScalar(1.1 + seed * 0.8);
            g.position.set(x, tp.y - 0.04, z);
            g.rotation.y = seed * 6.28;
            parent.add(g);
          } else {
            // Backdrop side: majestic acacia trees
            addOrganicDeciduousTree(parent, x, tp.y, z - 3.5, 0.95 + seed * 0.55, trunkMat, seed > 0.72 ? acaciaGoldMat : acaciaMat);
          }
        }
      }
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const mx = -18 + i * 11;
        const tp = sampleAt(mx);
        const mesa = new THREE.Mesh(mesaGeo, mesaMat);
        const sc = 0.78 + rng(i * 4.1) * 0.95;
        mesa.scale.set(sc * 1.3, sc * 0.9, sc);
        mesa.position.set(mx, tp.y + 7.5 * sc, tp.z + side * (halfWidth + 42 + rng(i * 2.9) * 22));
        parent.add(mesa);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'SAFARI SPRINT', '#8f4719', '#fff8ee', '#f5cb5c');
      addLanternRow(18, '#ffd984', '#5c3c24');
      break;
    }

    case 'lilymarsh': {
      const stoneTex = createStoneWallTexture(maxAnisotropy, '#747a72');
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });
      const willowMat = new THREE.MeshStandardMaterial({ color: '#4c8e3e', roughness: 0.8 });
      const padMat = new THREE.MeshStandardMaterial({ color: '#399650', roughness: 0.42 });
      const lotusMat = new THREE.MeshStandardMaterial({ color: '#ff9ac6', emissive: new THREE.Color('#ff5e9e'), emissiveIntensity: 0.32, roughness: 0.32 });
      const stemMat = new THREE.MeshStandardMaterial({ color: '#386b30', roughness: 0.84 });
      const catMat = new THREE.MeshStandardMaterial({ color: '#59331d', roughness: 0.9 });
      const waterEdgeMat = new THREE.MeshStandardMaterial({ color: '#ebfbff', transparent: true, opacity: 0.46, roughness: 0.15 });
      const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.86 });
      const dockMat = new THREE.MeshStandardMaterial({ color: '#86603b', roughness: 0.85 });
      const padGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.06, 14);
      const bloomGeo = new THREE.ConeGeometry(0.28, 0.32, 8);
      const stemGeo = new THREE.CylinderGeometry(0.035, 0.045, 1.55, 6);
      const headGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.36, 7);
      disposables.push(stoneTex, barkTex, trunkMat, willowMat, padMat, lotusMat, stemMat, catMat, waterEdgeMat, wallMat, dockMat, padGeo, bloomGeo, stemGeo, headGeo);

      for (const side of [-1, 1]) {
        const pts: THREE.Vector3[] = [];
        for (let x = -14; x <= trackLength + 14; x += 3) {
          const tp = sampleAt(x);
          pts.push(new THREE.Vector3(x, tp.y + 0.04, tp.z + side * (halfWidth - 0.18)));
        }
        const fGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.15, 6, false);
        disposables.push(fGeo);
        parent.add(new THREE.Mesh(fGeo, waterEdgeMat));
      }

      for (let x = -8; x <= trackLength + 12; x += 4) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 3.1 + side * 13);
          const z = tp.z + side * (halfWidth + 1.65 + seed * 1.4);
          for (let r = 0; r < 3; r++) {
            const ox = (rng(x + r * 7) - 0.5) * 1.0;
            const oz = (rng(x * 2 + r * 5) - 0.5) * 0.8;
            const stem = new THREE.Mesh(stemGeo, stemMat);
            stem.position.set(x + ox, tp.y + 0.72, z + oz);
            parent.add(stem);
            if (r % 2 === 0) {
              const cat = new THREE.Mesh(headGeo, catMat);
              cat.position.set(x + ox, tp.y + 1.38, z + oz);
              parent.add(cat);
            }
          }
          if (Math.round(x) % 8 === 0) {
            const pad = new THREE.Mesh(padGeo, padMat);
            pad.position.set(x + seed, tp.y + 0.05, tp.z + side * (halfWidth - 0.85));
            addBobber(pad, tp.y + 0.05, 0.03, 2.2, x + side);
            parent.add(pad);
            if (Math.round(x) % 16 === 0) {
              const bloom = new THREE.Mesh(bloomGeo, lotusMat);
              bloom.position.set(pad.position.x, tp.y + 0.2, pad.position.z);
              addBobber(bloom, tp.y + 0.2, 0.03, 2.2, x + side);
              parent.add(bloom);
            }
          }
        }
      }

      for (let x = -4; x <= trackLength + 12; x += 12) {
        const tp = sampleAt(x);
        // Willows frame the backdrop side behind the lily marsh
        addOrganicDeciduousTree(parent, x, tp.y, tp.z - (halfWidth + 6.5), 1.05, trunkMat, willowMat);
      }

      const bProf = sampleAt(trackLength * 0.54);
      const bridgeGeo = new THREE.TorusGeometry(halfWidth + 2.4, 0.9, 10, 32, Math.PI);
      const bridge = new THREE.Mesh(bridgeGeo, wallMat);
      bridge.rotation.y = Math.PI / 2 + bProf.yaw;
      bridge.position.set(trackLength * 0.54, bProf.y + 2.5, bProf.z);
      disposables.push(bridgeGeo);
      parent.add(bridge);

      const s20 = sampleAt(20);
      addSignpost(20, s20.y, s20.z - halfWidth - 2.6, 0.3 + s20.yaw, 'LILY MARSH', '#1a6e54', '#fff9ee', '#ff9ec9');
      break;
    }

    case 'pasture': {
      const barnWall = createCottageWallTexture('#a42e2a', maxAnisotropy);
      const creamWall = createCottageWallTexture('#e5d8bf', maxAnisotropy);
      const hayMat = new THREE.MeshStandardMaterial({ color: '#deb048', roughness: 0.94 });
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const oakMat = new THREE.MeshStandardMaterial({ color: '#398a3f', roughness: 0.72 });
      const hayGeo = new THREE.CylinderGeometry(0.72, 0.72, 1.5, 14);
      hayGeo.rotateZ(Math.PI / 2);
      disposables.push(barnWall, creamWall, hayMat, barkTex, trunkMat, oakMat, hayGeo);

      for (const [bx, side, wall] of [[14, -1, barnWall], [44, 1, creamWall], [72, -1, barnWall]] as const) {
        const bp = sampleAt(bx);
        addVillageCottage(parent, bx, bp.y, bp.z + side * (halfWidth + 11.2), (side > 0 ? Math.PI : 0) + bp.yaw, 1.15, wall, '#4e3422', 6.4, 4.1, false);
      }
      for (let x = 2; x < trackLength; x += 8) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 2.8 + rng(x + side) * 2.5);
          if (side > 0 || Math.round(x) % 16 === 2) {
            // Low hay bales on foreground, zero camera blockage
            const hay = new THREE.Mesh(hayGeo, hayMat);
            hay.position.set(x, tp.y + 0.72, z);
            hay.rotation.y = rng(x) * 3;
            hay.castShadow = true;
            parent.add(hay);
          } else {
            // Oak trees on backdrop side
            addOrganicDeciduousTree(parent, x, tp.y, z - 4.5, 1.0, trunkMat, oakMat);
          }
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'PASTURE DERBY', '#216b3b', '#fff8ee', '#f5cb5c');
      break;
    }

    case 'jungle': {
      const stoneTex = createStoneWallTexture(maxAnisotropy, '#5f695b');
      const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.88 });
      const mossMat = new THREE.MeshStandardMaterial({ color: '#3b8c42', roughness: 0.82 });
      const palmMat = new THREE.MeshStandardMaterial({ color: '#277a38', roughness: 0.72 });
      const orchidMat = new THREE.MeshStandardMaterial({ color: '#ff52b8', emissive: new THREE.Color('#d9268a'), emissiveIntensity: 0.3, roughness: 0.32 });
      const barkTex = createBarkTexture(maxAnisotropy, '#3d2817', '#6b492e');
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });
      const colGeo = new THREE.CylinderGeometry(0.55, 0.68, 5.8, 10);
      const wfWaterMat = new THREE.MeshPhysicalMaterial({ color: '#9cf0ff', emissive: new THREE.Color('#1a98b8'), emissiveIntensity: 0.32, roughness: 0.14, transparent: true, opacity: 0.85 });
      const wfFallGeo = new THREE.CylinderGeometry(2.1, 2.7, 11.5, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
      disposables.push(stoneTex, stoneMat, mossMat, palmMat, orchidMat, barkTex, trunkMat, colGeo, wfWaterMat, wfFallGeo);

      for (let x = 8; x < trackLength; x += 14) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 3.8);
          const col = new THREE.Mesh(colGeo, stoneMat);
          col.position.set(x, tp.y + 2.9, z);
          col.castShadow = true;
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), orchidMat);
          cap.position.set(x, tp.y + 6.0, z);
          disposables.push(cap.geometry);
          parent.add(col, cap);
          if (side < 0) {
            addOrganicDeciduousTree(parent, x + 5.5, tp.y, tp.z - (halfWidth + 8.5), 1.2, trunkMat, palmMat);
          }
        }
      }
      const wfProf = sampleAt(48);
      const fall = new THREE.Mesh(wfFallGeo, wfWaterMat);
      fall.position.set(48, wfProf.y + 5.6, wfProf.z - halfWidth - 15.5);
      parent.add(fall);
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'JUNGLE TEMPLE', '#195e3a', '#fff8ee', '#ffaa2b');
      break;
    }

    case 'glacier': {
      const iceMat = new THREE.MeshStandardMaterial({ color: '#5ccff0', emissive: new THREE.Color('#0c4870'), emissiveIntensity: 0.22, roughness: 0.34, metalness: 0.08, flatShading: true });
      const capMat = new THREE.MeshStandardMaterial({ color: '#effaff', roughness: 0.86, flatShading: true });
      const fjordWaterMat = new THREE.MeshStandardMaterial({ color: '#084166', roughness: 0.16, metalness: 0.34 });
      const beaconMat = new THREE.MeshStandardMaterial({ color: '#72f6ff', emissive: new THREE.Color('#00d4ff'), emissiveIntensity: 1.8, toneMapped: false });
      const postMat = new THREE.MeshStandardMaterial({ color: '#243447', roughness: 0.35, metalness: 0.65 });
      disposables.push(iceMat, capMat, fjordWaterMat, beaconMat, postMat);
      addFlicker(beaconMat, 1.8, 0.3, 0.4, 3.2);

      const auroraCols = ['#00ffa6', '#2ad8ff', '#9c6bff'];
      for (let a = 0; a < 3; a++) {
        const aGeo = new THREE.PlaneGeometry(trackLength + 90, 24, 36, 8);
        const pos = aGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 0.055 + a * 1.6) * 8.5);
        aGeo.computeVertexNormals();
        const aMat = createAuroraMaterial(auroraCols[a], 0.44);
        disposables.push(aGeo, aMat);
        const ribbon = new THREE.Mesh(aGeo, aMat);
        const baseZ = -halfWidth - 36 - a * 7;
        ribbon.position.set(trackLength * 0.5, 29 + a * 5, baseZ);
        ribbon.rotation.x = 0.2;
        addAurora(ribbon, 0.44, a * 1.4, baseZ);
        parent.add(ribbon);
      }

      const bergGeo = createFacetedIcebergGeo(4.5, 13.5);
      const floeGeo = new THREE.CylinderGeometry(2.5, 2.8, 0.46, 9);
      const waterGeo = new THREE.PlaneGeometry(trackLength + 88, 22);
      waterGeo.rotateX(-Math.PI / 2);
      disposables.push(bergGeo, floeGeo, waterGeo);
      for (const side of [-1, 1]) {
        const water = new THREE.Mesh(waterGeo, fjordWaterMat);
        water.position.set(trackLength * 0.5, -0.38, side * (halfWidth + 16));
        parent.add(water);
      }
      for (let x = -10; x <= trackLength + 18; x += 12) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 2.3 + side * 19);
          const sc = 0.72 + seed * 1.1;
          const berg = new THREE.Mesh(bergGeo, iceMat);
          berg.scale.set(sc * 1.2, sc, sc * 0.9);
          berg.position.set(x, tp.y + 4.4 * sc, tp.z + side * (halfWidth + 13.5 + seed * 10));
          parent.add(berg);
          const floe = new THREE.Mesh(floeGeo, capMat);
          floe.position.set(x + 4, -0.18, tp.z + side * (halfWidth + 6.8 + seed * 4.8));
          addBobber(floe, -0.18, 0.08, 1.6, x + side);
          parent.add(floe);
        }
      }
      for (const ax of [26, 56, 80]) {
        const tp = sampleAt(ax);
        const spanZ = halfWidth + 4.2;
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= 14; i++) {
          const t = i / 14;
          pts.push(new THREE.Vector3(0, Math.sin(t * Math.PI) * 9.5, -spanZ + t * spanZ * 2));
        }
        const archGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 1.0, 8, false);
        disposables.push(archGeo);
        const arch = new THREE.Mesh(archGeo, iceMat);
        arch.position.set(ax, tp.y, tp.z);
        arch.rotation.y = tp.yaw;
        parent.add(arch);
      }
      addPineForest(halfWidth + 12, '#1f4d4f', 32, true);
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.8, 0.3 + s16.yaw, 'GLACIER FJORD', '#004b73', '#f2fdff', '#7af4ff');
      break;
    }

    case 'dragonpeak': {
      const basaltMat = new THREE.MeshStandardMaterial({ color: '#2b2833', roughness: 0.88, flatShading: true });
      const lavaMat = new THREE.MeshStandardMaterial({ color: '#ff5e1a', emissive: new THREE.Color('#ff4500'), emissiveIntensity: 1.9, toneMapped: false });
      const towerMat = new THREE.MeshStandardMaterial({ color: '#3b3744', roughness: 0.8 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: '#c41e3a', roughness: 0.55 });
      const spireGeo = createFacetedIcebergGeo(3.6, 12.5);
      const brazierGeo = new THREE.CylinderGeometry(0.48, 0.32, 2.2, 8);
      const flameGeo = new THREE.SphereGeometry(0.46, 10, 8);
      disposables.push(basaltMat, lavaMat, towerMat, bannerMat, spireGeo, brazierGeo, flameGeo);
      addFlicker(lavaMat, 1.9, 0.45, 0.2, 5.5);

      for (let x = 6; x < trackLength + 6; x += 12) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 3.2);
          const br = new THREE.Mesh(brazierGeo, towerMat);
          br.position.set(x, tp.y + 1.1, z);
          const fl = new THREE.Mesh(flameGeo, lavaMat);
          fl.position.set(x, tp.y + 2.45, z);
          addBobber(fl, tp.y + 2.45, 0.08, 6.2, x + side);
          parent.add(br, fl);

          const sp = new THREE.Mesh(spireGeo, basaltMat);
          const sc = 0.8 + rng(x + side) * 0.9;
          sp.scale.set(sc, sc * 1.1, sc);
          sp.position.set(x + 4, tp.y + 4.5 * sc, tp.z + side * (halfWidth + 12 + rng(x * 2) * 8));
          parent.add(sp);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'DRAGON PEAK', '#5c1414', '#ffe9b8', '#ff6d1f');
      break;
    }

    case 'skyway': {
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#f7f4f0', roughness: 0.22, metalness: 0.14 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.18, metalness: 0.88 });
      const cloudTex = getCloudPuffTexture(isNight);
      const cloudMat = new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
      const cloudGeo = new THREE.PlaneGeometry(12.5, 6.2);
      const colGeo = new THREE.CylinderGeometry(0.42, 0.52, 5.2, 12);
      const gemGeo = new THREE.OctahedronGeometry(0.62, 0);
      disposables.push(marbleMat, goldMat, cloudMat, cloudGeo, colGeo, gemGeo);

      const rainbowCols = ['#ff3b6b', '#ff9e3b', '#ffea54', '#2de392', '#38bdf8', '#b066ff'];
      rainbowCols.forEach((hex, idx) => {
        const rGeo = new THREE.TorusGeometry(34 - idx * 1.08, 0.56, 10, 48, Math.PI);
        const rMat = new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 0.55, roughness: 0.25, transparent: true, opacity: 0.78 });
        disposables.push(rGeo, rMat);
        const arc = new THREE.Mesh(rGeo, rMat);
        arc.position.set(trackLength * 0.55, -0.5, -halfWidth - 28);
        parent.add(arc);
      });

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 4 + i * 8.0;
        const tp = sampleAt(x);
        const col = new THREE.Mesh(colGeo, marbleMat);
        col.position.set(x, tp.y + 2.6, tp.z + side * (halfWidth + 2.6));
        const gemMat = new THREE.MeshStandardMaterial({ color: rainbowCols[i % rainbowCols.length], emissive: new THREE.Color(rainbowCols[i % rainbowCols.length]), emissiveIntensity: 0.45, roughness: 0.16 });
        const gem = new THREE.Mesh(gemGeo, gemMat);
        gem.position.set(x, tp.y + 5.7, tp.z + side * (halfWidth + 2.6));
        disposables.push(gemMat);
        addSpinner(gem, 'y', 1.4);
        addBobber(gem, tp.y + 5.7, 0.24, 2.2, i);

        const cloud = new THREE.Mesh(cloudGeo, cloudMat);
        cloud.position.set(x + 3.2, tp.y + 1.2, tp.z + side * (halfWidth + 7.5));
        cloud.rotation.y = side > 0 ? Math.PI : 0;
        addBobber(cloud, tp.y + 1.2, 0.18, 1.1, i * 0.7);
        parent.add(col, gem, cloud);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CLOUD SKYWAY', '#1f5ea8', '#ffffff', '#ffd86b');
      break;
    }

    case 'gnomegarden': {
      const cottTex = createCottageWallTexture('#d9c2a3', maxAnisotropy);
      const stemMat = new THREE.MeshStandardMaterial({ color: '#f5ead8', roughness: 0.78 });
      const capCols = ['#e63946', '#ff8c24', '#8f47c4', '#2ec4b6'];
      const spotMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.6 });
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#38964e', roughness: 0.72 });
      const mushStemGeo = new THREE.CylinderGeometry(0.45, 0.62, 2.6, 12);
      const mushCapGeo = new THREE.SphereGeometry(1.45, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52);
      disposables.push(cottTex, stemMat, spotMat, barkTex, trunkMat, leafMat, mushStemGeo, mushCapGeo);

      for (const [cx, side] of [[16, -1], [50, 1], [76, -1]] as const) {
        const cp = sampleAt(cx);
        addVillageCottage(parent, cx, cp.y, cp.z + side * (halfWidth + 10.5), (side > 0 ? Math.PI : 0) + cp.yaw, 1.05, cottTex, '#5c3c24', 5.6, 3.6, false);
      }
      for (let i = 0; i < 14; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 4 + i * 6.8;
        const tp = sampleAt(x);
        const sc = 0.75 + rng(i * 4.3) * 0.65;
        const capMat = new THREE.MeshStandardMaterial({ color: capCols[i % capCols.length], roughness: 0.35 });
        disposables.push(capMat);
        const st = new THREE.Mesh(mushStemGeo, stemMat);
        st.scale.setScalar(sc);
        st.position.set(x, tp.y + 1.3 * sc, tp.z + side * (halfWidth + 3.4));
        const cp = new THREE.Mesh(mushCapGeo, capMat);
        cp.scale.setScalar(sc);
        cp.position.set(x, tp.y + 2.4 * sc, tp.z + side * (halfWidth + 3.4));
        parent.add(st, cp);
        if (i % 2 === 0) {
          addOrganicDeciduousTree(parent, x + 3, tp.y, tp.z + side * (halfWidth + 8.5), 1.0, trunkMat, leafMat);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'GNOME GARDEN', '#1f6e3f', '#fff8ee', '#ff9f1c');
      break;
    }

    case 'cyberlab': {
      const darkMetal = new THREE.MeshStandardMaterial({ color: '#141926', roughness: 0.28, metalness: 0.85 });
      const cyanGlow = new THREE.MeshStandardMaterial({ color: '#00f5ff', emissive: new THREE.Color('#00d8ff'), emissiveIntensity: 1.9, toneMapped: false });
      const magGlow = new THREE.MeshStandardMaterial({ color: '#ff48e8', emissive: new THREE.Color('#e61cff'), emissiveIntensity: 1.8, toneMapped: false });
      const archGeo = new THREE.TorusGeometry(halfWidth + 1.6, 0.24, 6, 8, Math.PI);
      const pylonGeo = makeRoundedBoxGeo(0.8, 6.4, 0.8, 0.08, 2);
      disposables.push(darkMetal, cyanGlow, magGlow, archGeo, pylonGeo);
      addFlicker(cyanGlow, 1.85, 0.4, 0, 4.0);
      addFlicker(magGlow, 1.8, 0.4, 1.6, 4.0);

      for (let x = 12; x < trackLength; x += 16) {
        const tp = sampleAt(x);
        const arch = new THREE.Mesh(archGeo, x % 32 === 12 ? cyanGlow : magGlow);
        arch.position.set(x, tp.y + 0.5, tp.z);
        arch.rotation.y = Math.PI / 2 + tp.yaw;
        parent.add(arch);
        for (const side of [-1, 1]) {
          const pylon = new THREE.Mesh(pylonGeo, darkMetal);
          pylon.position.set(x + 6, tp.y + 3.2, tp.z + side * (halfWidth + 4.2));
          parent.add(pylon);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CYBER LAB', '#0b1024', '#00f5ff', '#ff48e8');
      break;
    }

    case 'speedway': {
      const standMat = new THREE.MeshStandardMaterial({ color: '#273040', roughness: 0.52, metalness: 0.35 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#d4202c', roughness: 0.42 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffea80', emissive: new THREE.Color('#ffaa22'), emissiveIntensity: 1.6, toneMapped: false });
      const mastMat = new THREE.MeshStandardMaterial({ color: '#1b222e', roughness: 0.35, metalness: 0.8 });
      const flareMat = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: new THREE.Color('#ffe088'), emissiveIntensity: 2.2, toneMapped: false });
      const yachtMat = new THREE.MeshStandardMaterial({ color: '#f4f7fc', roughness: 0.22, metalness: 0.18 });
      const waterMat = new THREE.MeshPhysicalMaterial({ color: '#0a2b4a', roughness: 0.14, metalness: 0.32, clearcoat: 0.9 });
      const mastGeo = new THREE.CylinderGeometry(0.16, 0.24, 11.4, 8);
      const flareGeo = new THREE.SphereGeometry(0.55, 10, 8);
      const bayGeo = new THREE.PlaneGeometry(trackLength + 80, 30);
      bayGeo.rotateX(-Math.PI / 2);
      const yachtGeo = new THREE.CylinderGeometry(0.65, 1.0, 4.4, 10);
      yachtGeo.rotateZ(Math.PI / 2);
      disposables.push(standMat, roofMat, ledMat, mastMat, flareMat, yachtMat, waterMat, mastGeo, flareGeo, bayGeo, yachtGeo);

      const g24 = sampleAt(24);
      addGrandstand(parent, 24, g24.y, g24.z - halfWidth - 8.5, g24.yaw, 16, standMat, roofMat, ledMat);
      const g62 = sampleAt(62);
      addGrandstand(parent, 62, g62.y, g62.z - halfWidth - 8.5, g62.yaw, 16, standMat, roofMat, ledMat);

      for (let x = 8; x < trackLength + 4; x += 18) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const mast = new THREE.Mesh(mastGeo, mastMat);
          mast.position.set(x, tp.y + 5.7, tp.z + side * (halfWidth + 3.6));
          const flare = new THREE.Mesh(flareGeo, flareMat);
          flare.position.set(x, tp.y + 11.5, tp.z + side * (halfWidth + 3.4));
          parent.add(mast, flare);
        }
      }
      const bay = new THREE.Mesh(bayGeo, waterMat);
      bay.position.set(trackLength * 0.5, -0.35, halfWidth + 28);
      parent.add(bay);
      for (let x = 12; x <= trackLength; x += 20) {
        const tp = sampleAt(x);
        const ych = new THREE.Mesh(yachtGeo, yachtMat);
        ych.position.set(x, -0.05, tp.z + halfWidth + 22);
        addBobber(ych, -0.05, 0.08, 1.5, x);
        parent.add(ych);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'GRAND PRIX', '#c41e2e', '#ffffff', '#ffd230');
      break;
    }

    case 'dirtarena': {
      const sandstoneTex = createDesertSandstoneTexture(maxAnisotropy);
      const sandstoneNorm = createSandstoneNormalTexture(maxAnisotropy);
      const rockMat = new THREE.MeshStandardMaterial({ map: sandstoneTex, normalMap: sandstoneNorm, roughness: 0.94, flatShading: true });
      const standMat = new THREE.MeshStandardMaterial({ color: '#4d3a2c', roughness: 0.85 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#d96b1f', roughness: 0.55 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffd97a', emissive: new THREE.Color('#ffaa28'), emissiveIntensity: 1.5, toneMapped: false });
      const tireMat = new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.82 });
      const tireGeo = new THREE.TorusGeometry(0.55, 0.24, 8, 14);
      tireGeo.rotateX(Math.PI / 2);
      const boulderGeo = getSculptedBoulderGeo(0);
      disposables.push(sandstoneTex, rockMat, standMat, roofMat, ledMat, tireMat, tireGeo);

      const g28 = sampleAt(28);
      addGrandstand(parent, 28, g28.y, g28.z - halfWidth - 8.5, g28.yaw, 15, standMat, roofMat, ledMat);
      for (let x = 6; x < trackLength; x += 8) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const tire = new THREE.Mesh(tireGeo, tireMat);
          tire.position.set(x, tp.y + 0.24, tp.z + side * (halfWidth + 1.8));
          parent.add(tire);
          if (Math.round(x) % 16 === 6) {
            const rock = new THREE.Mesh(boulderGeo, rockMat);
            rock.scale.set(2.2, 1.4, 2.0);
            rock.position.set(x, tp.y + 0.6, tp.z + side * (halfWidth + 11));
            parent.add(rock);
          }
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'DIRT ARENA', '#9e3e12', '#fff8ee', '#ffbe3b');
      break;
    }

    case 'suburbia': {
      const wallCols = ['#8a3238', '#466b8f', '#c9a678', '#3c7a5c'].map((c) => createCottageWallTexture(c, maxAnisotropy));
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#398f46', roughness: 0.72 });
      const blossomMat = new THREE.MeshStandardMaterial({ color: '#ff8ec8', roughness: 0.65 });
      disposables.push(...wallCols, barkTex, trunkMat, leafMat, blossomMat);

      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 8 + i * 10.8;
        const tp = sampleAt(x);
        addVillageCottage(parent, x, tp.y, tp.z + side * (halfWidth + 10.6), (side > 0 ? Math.PI : 0) + tp.yaw, 1.05, wallCols[i % wallCols.length], i % 2 === 0 ? '#323846' : '#5e3c28', 6.0, 3.8, false);
        addOrganicDeciduousTree(parent, x + 5.2, tp.y, tp.z - side * (halfWidth + 7.2), 0.95, trunkMat, i % 3 === 0 ? blossomMat : leafMat);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'SUBURBIA RUN', '#2b5d8f', '#ffffff', '#ffd166');
      addLanternRow(16, '#ffe5a8', '#222834');
      break;
    }

    case 'kitchen': {
      const ceramicMat = new THREE.MeshPhysicalMaterial({ color: '#fff8ee', roughness: 0.16, clearcoat: 0.92 });
      const copperMat = new THREE.MeshStandardMaterial({ color: '#d97a38', roughness: 0.22, metalness: 0.85 });
      const glazeCols = ['#e63946', '#2ec4b6', '#ffbe0b', '#3a86ff'];
      const woodTex = createWeatheredWoodTexture(maxAnisotropy);
      const woodNorm = createWoodNormalTexture(maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, normalMap: woodNorm, roughness: 0.72 });
      const mugGeo = new THREE.CylinderGeometry(1.45, 1.35, 3.8, 18);
      const handleGeo = new THREE.TorusGeometry(0.95, 0.2, 8, 16, Math.PI);
      const plateGeo = new THREE.CylinderGeometry(2.6, 2.2, 0.35, 20);
      disposables.push(ceramicMat, copperMat, woodTex, woodMat, mugGeo, handleGeo, plateGeo);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.6;
        const tp = sampleAt(x);
        const z = tp.z + side * (halfWidth + 4.2);
        const cMat = new THREE.MeshPhysicalMaterial({ color: glazeCols[i % glazeCols.length], roughness: 0.18, clearcoat: 0.9 });
        disposables.push(cMat);
        if (i % 2 === 0) {
          const mug = new THREE.Mesh(mugGeo, cMat);
          mug.position.set(x, tp.y + 1.9, z);
          mug.castShadow = true;
          const h = new THREE.Mesh(handleGeo, cMat);
          h.position.set(x, tp.y + 2.0, z + side * 1.4);
          h.rotation.y = Math.PI / 2;
          parent.add(mug, h);
        } else {
          const pot = new THREE.Mesh(mugGeo, copperMat);
          pot.scale.set(1.25, 0.8, 1.25);
          pot.position.set(x, tp.y + 1.5, z);
          const plate = new THREE.Mesh(plateGeo, ceramicMat);
          plate.position.set(x + 2.8, tp.y + 0.18, z + side * 1.5);
          parent.add(pot, plate);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'KITCHEN DASH', '#b83228', '#fff8ee', '#ffd166');
      break;
    }

    case 'laundry': {
      const jugColors = ['#38bdf8', '#f472b6', '#a78bfa', '#34d399'];
      const basketMat = new THREE.MeshStandardMaterial({ color: '#e5d4b7', roughness: 0.78 });
      const bubbleMat = new THREE.MeshPhysicalMaterial({
        color: '#e0f7ff',
        roughness: 0.08,
        metalness: 0.1,
        iridescence: 1.0,
        transparent: true,
        opacity: 0.7,
        clearcoat: 1.0,
      });
      const jugGeo = makeRoundedBoxGeo(1.9, 3.8, 1.2, 0.35, 3);
      const bubbleGeo = new THREE.SphereGeometry(0.85, 14, 12);
      const basketGeo = new THREE.CylinderGeometry(1.9, 1.45, 2.5, 16);
      disposables.push(basketMat, bubbleMat, jugGeo, bubbleGeo, basketGeo);

      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 7.6;
        const tp = sampleAt(x);
        const z = tp.z + side * (halfWidth + 4.0);
        const jMat = new THREE.MeshPhysicalMaterial({ color: jugColors[i % jugColors.length], roughness: 0.25, clearcoat: 0.75 });
        disposables.push(jMat);
        const jug = new THREE.Mesh(jugGeo, jMat);
        jug.position.set(x, tp.y + 1.9, z);
        jug.castShadow = true;
        const basket = new THREE.Mesh(basketGeo, basketMat);
        basket.position.set(x + 3.2, tp.y + 1.25, z + side * 2.5);
        const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
        bubble.position.set(x + 1.5, tp.y + 4.6 + (i % 3), z);
        addBobber(bubble, tp.y + 4.6 + (i % 3), 0.38, 1.8, i * 0.9);
        parent.add(jug, basket, bubble);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'LAUNDRY RUSH', '#0284c7', '#ffffff', '#fde047');
      break;
    }

    case 'pirate_cove': {
      const woodTex = createWeatheredWoodTexture(maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
      const sailMat = new THREE.MeshStandardMaterial({ color: '#f7efd8', roughness: 0.78, side: THREE.DoubleSide });
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#2b8a3e', roughness: 0.72 });
      const chestMat = new THREE.MeshStandardMaterial({ color: '#6b3e22', roughness: 0.8 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.18, metalness: 0.88 });
      const mastGeo = new THREE.CylinderGeometry(0.18, 0.26, 7.6, 10);
      const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 6.2, 8);
      const frondGeo = new THREE.ConeGeometry(0.5, 2.4, 6);
      const chestGeo = makeRoundedBoxGeo(1.8, 1.1, 1.2, 0.1, 2);
      disposables.push(woodTex, woodMat, sailMat, palmLeafMat, chestMat, goldMat, mastGeo, palmTrunkGeo, frondGeo, chestGeo);

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 9.0;
        const tp = sampleAt(x);
        const z = tp.z + side * (halfWidth + 4.8);
        const palm = new THREE.Mesh(palmTrunkGeo, woodMat);
        palm.position.set(x, tp.y + 3.0, z);
        palm.rotation.z = side * 0.12;
        parent.add(palm);
        for (let f = 0; f < 5; f++) {
          const fr = new THREE.Mesh(frondGeo, palmLeafMat);
          fr.position.set(x - side * 0.35, tp.y + 6.0, z);
          fr.rotation.set(0.9, (f / 5) * Math.PI * 2, 0.35);
          parent.add(fr);
        }
        if (i % 2 === 0) {
          const chest = new THREE.Mesh(chestGeo, chestMat);
          chest.position.set(x + 2.5, tp.y + 0.55, tp.z + side * (halfWidth + 2.6));
          const trim = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), goldMat);
          trim.position.set(x + 2.5, tp.y + 1.15, tp.z + side * (halfWidth + 2.6));
          disposables.push(trim.geometry);
          parent.add(chest, trim);
        } else {
          const mast = new THREE.Mesh(mastGeo, woodMat);
          mast.position.set(x, tp.y + 3.8, z + side * 4.5);
          const yard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 3.6), sailMat);
          yard.position.set(x, tp.y + 5.1, z + side * 4.5);
          disposables.push(yard.geometry);
          parent.add(mast, yard);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'PIRATE COVE', '#4a2c16', '#ffe9a8', '#f5cb5c');
      break;
    }

    case 'regatta': {
      const stripTex = createStripeTexture('#e63946', '#ffffff', maxAnisotropy, 2);
      const boatWhite = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 0.24, metalness: 0.14 });
      const dockMat = new THREE.MeshStandardMaterial({ color: '#7d5634', roughness: 0.84 });
      const lightMat = new THREE.MeshStandardMaterial({ map: stripTex, roughness: 0.45 });
      const beaconMat = new THREE.MeshStandardMaterial({ color: '#ffea80', emissive: new THREE.Color('#ffaa28'), emissiveIntensity: 2.0, toneMapped: false });
      const buoyGeo = new THREE.SphereGeometry(0.28, 10, 8);
      const buoyRed = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.3 });
      const buoyBlue = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 });
      const lhGeo = new THREE.CylinderGeometry(1.1, 1.7, 9.8, 14);
      const boatGeo = new THREE.CylinderGeometry(0.7, 1.0, 4.2, 10);
      boatGeo.rotateZ(Math.PI / 2);
      disposables.push(stripTex, boatWhite, dockMat, lightMat, beaconMat, buoyGeo, buoyRed, buoyBlue, lhGeo, boatGeo);

      for (let x = 2; x <= trackLength + 6; x += 5) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const b = new THREE.Mesh(buoyGeo, Math.round(x) % 2 === 0 ? buoyRed : buoyBlue);
          b.position.set(x, tp.y + 0.16, tp.z + side * (halfWidth - 0.25));
          addBobber(b, tp.y + 0.16, 0.05, 3.0, x + side);
          parent.add(b);
        }
      }
      for (const [lx, side] of [[24, -1], [66, 1]] as const) {
        const lp = sampleAt(lx);
        const lh = new THREE.Mesh(lhGeo, lightMat);
        lh.position.set(lx, lp.y + 4.9, lp.z + side * (halfWidth + 9.5));
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), beaconMat);
        lamp.position.set(lx, lp.y + 10.2, lp.z + side * (halfWidth + 9.5));
        disposables.push(lamp.geometry);
        parent.add(lh, lamp);
      }
      for (let x = 10; x < trackLength; x += 16) {
        const tp = sampleAt(x);
        const boat = new THREE.Mesh(boatGeo, boatWhite);
        boat.position.set(x, tp.y + 0.15, tp.z + halfWidth + 6.5);
        addBobber(boat, tp.y + 0.15, 0.08, 1.8, x);
        parent.add(boat);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'HARBOR REGATTA', '#0369a1', '#ffffff', '#ffd166');
      break;
    }

    case 'chaos_carnival': {
      const tentTex = createStripeTexture('#e63946', '#fff8ee', maxAnisotropy, 3);
      const tentTex2 = createStripeTexture('#2ec4b6', '#fff8ee', maxAnisotropy, 3);
      const tentMat1 = new THREE.MeshStandardMaterial({ map: tentTex, roughness: 0.55 });
      const tentMat2 = new THREE.MeshStandardMaterial({ map: tentTex2, roughness: 0.55 });
      const ferrisMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.25, metalness: 0.72 });
      const podCols = ['#ff3b78', '#22c997', '#38bdf8', '#a855f7'];
      const tentGeo = new THREE.ConeGeometry(4.4, 5.2, 14);
      const baseGeo = new THREE.CylinderGeometry(3.9, 4.1, 3.0, 14);
      disposables.push(tentTex, tentTex2, tentMat1, tentMat2, ferrisMat, tentGeo, baseGeo);

      for (let i = 0; i < 6; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 10 + i * 15;
        const tp = sampleAt(x);
        const z = tp.z + side * (halfWidth + 8.5);
        const base = new THREE.Mesh(baseGeo, i % 2 === 0 ? tentMat1 : tentMat2);
        base.position.set(x, tp.y + 1.5, z);
        const roof = new THREE.Mesh(tentGeo, i % 2 === 0 ? tentMat1 : tentMat2);
        roof.position.set(x, tp.y + 5.5, z);
        parent.add(base, roof);
      }
      // Iconic spinning Carnival Ferris Wheel landmark!
      const fwProf = sampleAt(trackLength * 0.55);
      const wheel = new THREE.Group();
      wheel.position.set(trackLength * 0.55, fwProf.y + 11.5, fwProf.z - halfWidth - 15);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.35, 10, 32), ferrisMat);
      wheel.add(rim);
      const podGeo = new THREE.SphereGeometry(0.95, 10, 8);
      disposables.push(rim.geometry, podGeo);
      for (let p = 0; p < 8; p++) {
        const ang = (p / 8) * Math.PI * 2;
        const pMat = new THREE.MeshStandardMaterial({ color: podCols[p % podCols.length], roughness: 0.25 });
        disposables.push(pMat);
        const pod = new THREE.Mesh(podGeo, pMat);
        pod.position.set(Math.cos(ang) * 8.5, Math.sin(ang) * 8.5, 0);
        wheel.add(pod);
      }
      addSpinner(wheel, 'z', 0.42);
      parent.add(wheel);

      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CHAOS CARNIVAL', '#b81d62', '#fff8ee', '#ffd166');
      addLanternRow(12, '#ffe082', '#261e36');
      break;
    }

    case 'anything_goes':
    default: {
      const standMat = new THREE.MeshStandardMaterial({ color: '#1c2434', roughness: 0.45, metalness: 0.4 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#b8202c', roughness: 0.45 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffe078', emissive: new THREE.Color('#ffaa28'), emissiveIntensity: 1.7, toneMapped: false });
      const wrapColors = [['#d9232f', '#ffd166'], ['#0ea5e9', '#fff8ee'], ['#22c55e', '#ffd166'], ['#a855f7', '#fff8ee']];
      const towerGeo = makeRoundedBoxGeo(2.2, 4.4, 2.2, 0.14, 2);
      disposables.push(standMat, roofMat, ledMat, towerGeo);

      const g26 = sampleAt(26);
      addGrandstand(parent, 26, g26.y, g26.z - halfWidth - 9.2, g26.yaw, 16, standMat, roofMat, ledMat);
      const g62 = sampleAt(62);
      addGrandstand(parent, 62, g62.y, g62.z + halfWidth + 9.2, Math.PI + g62.yaw, 16, standMat, roofMat, ledMat);

      for (let i = 0; i < 10; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = 6 + i * 9.0;
        const tp = sampleAt(x);
        const [a, b] = wrapColors[i % wrapColors.length];
        const tex = createBannerPatternTexture(a, b, i);
        const bMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.35 });
        disposables.push(tex, bMat);
        const tower = new THREE.Mesh(towerGeo, bMat);
        tower.position.set(x, tp.y + 2.2, tp.z + side * (halfWidth + 3.8));
        parent.add(tower);
        pushBlinkBulb(x, tp.y + 4.7, tp.z + side * (halfWidth + 3.8), i);
      }
      addPineForest(halfWidth + 14, '#1b633c', 30, false);
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CHAMPIONSHIP', '#9e1928', '#fff8ee', '#f5cb5c');
      addLanternRow(14, '#ffe5a8', '#202634');
      break;
    }
  }

  // Ensure unused import/helper warnings stay zero cleanly
  void addEvergreenTree;
  void resolvedTier;
}
