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
  const padColor = isWater ? '#38f2ff' : event.id === 'skyway' || event.id === 'uber_city' ? '#00f5d4' : '#ffcf33';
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
  const hasRamps = !['kitchen', 'laundry', 'vacuum_house', 'mug_cafe', 'kettle_teahouse', 'suburbia'].includes(event.id);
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

/** Builds distinct, vivid year-round 3D scenery for all 34 race worlds */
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
  if (!['kitchen', 'laundry', 'vacuum_house', 'mug_cafe'].includes(theme)) {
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
      });
      const grassTex = getGrassTuftTexture('#8a8f3e', '#d6be62', '#ffcf48', maxAnisotropy);
      const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, alphaTest: 0.36, side: THREE.DoubleSide, roughness: 0.88 });
      const tuftGeo = getCrossedTuftGeo(1.6, 1.25);
      const mesaGeo = new THREE.CylinderGeometry(8.5, 15.5, 18, 22, 6);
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
      const woodMat = new THREE.MeshStandardMaterial({ color: '#7a5234', roughness: 0.9 });
      const barnWallTex = createCottageWallTexture('#a42e2a', maxAnisotropy);
      const barnRoofMat = new THREE.MeshStandardMaterial({ color: '#6b7280', roughness: 0.56, metalness: 0.35 });
      const barnWallMat = new THREE.MeshStandardMaterial({ map: barnWallTex, roughness: 0.85 });
      const hayMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.95 });
      const steelMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.4, metalness: 0.72 });
      const postGeo = new THREE.BoxGeometry(0.18, 1.35, 0.18);
      const railGeo = new THREE.BoxGeometry(4.2, 0.12, 0.08);
      const baleGeo = new THREE.CylinderGeometry(0.62, 0.62, 1.05, 14);
      disposables.push(woodMat, barnWallTex, barnRoofMat, barnWallMat, hayMat, steelMat, postGeo, railGeo, baleGeo);

      // Sunlit stepped red-rock mesas & layered canyon buttes
      for (let i = 0; i < 12; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const mx = -18 + i * 11;
        const tp = sampleAt(mx);
        const mesaGrp = new THREE.Group();
        const sc = 0.78 + rng(i * 4.1) * 0.95;
        const base = new THREE.Mesh(mesaGeo, mesaMat);
        base.scale.set(sc * 1.4, sc * 0.52, sc * 1.05);
        base.position.y = 4.2 * sc;
        const mid = new THREE.Mesh(mesaGeo, mesaMat);
        mid.scale.set(sc * 0.95, sc * 0.48, sc * 0.72);
        mid.position.set(sc * 0.8, 9.2 * sc, 0);
        const cap = new THREE.Mesh(mesaGeo, mesaMat);
        cap.scale.set(sc * 0.62, sc * 0.34, sc * 0.48);
        cap.position.set(-sc * 0.4, 13.0 * sc, 0);
        mesaGrp.add(base, mid, cap);
        mesaGrp.position.set(mx, tp.y - 0.5, tp.z + side * (halfWidth + 36 + rng(i * 2.9) * 20));
        mesaGrp.rotation.y = rng(i * 5.7) * Math.PI * 2;
        parent.add(mesaGrp);
      }

      // Split-rail timber ranch fence framing the backdrop edge, following track elevation & curve
      for (let x = -4; x <= trackLength + 6; x += 4.2) {
        const tp = sampleAt(x);
        const fz = tp.z - (halfWidth + 2.35);
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(x, tp.y + 0.65, fz);
        parent.add(post);
        if (x + 4.2 <= trackLength + 6) {
          const tpNext = sampleAt(x + 4.2);
          const fzNext = tpNext.z - (halfWidth + 2.35);
          const dx = 4.2;
          const dy = tpNext.y - tp.y;
          const dz = fzNext - fz;
          const segLen = Math.hypot(dx, dy, dz);
          const ry = Math.atan2(-dz, dx);
          const rz = Math.atan2(dy, Math.hypot(dx, dz));
          const r1 = new THREE.Mesh(railGeo, woodMat);
          r1.scale.x = segLen / 4.2;
          r1.position.set(x + dx * 0.5, (tp.y + tpNext.y) * 0.5 + 0.98, (fz + fzNext) * 0.5);
          r1.rotation.set(0, ry, rz);
          const r2 = new THREE.Mesh(railGeo, woodMat);
          r2.scale.x = segLen / 4.2;
          r2.position.set(x + dx * 0.5, (tp.y + tpNext.y) * 0.5 + 0.5, (fz + fzNext) * 0.5);
          r2.rotation.set(0, ry, rz);
          parent.add(r1, r2);
        }
      }

      // Classic sunlit red ranch barn, hay bales & spinning lattice windmill
      const btp = sampleAt(48);
      const barn = new THREE.Group();
      const bBody = new THREE.Mesh(makeRoundedBoxGeo(9.6, 5.2, 6.2, 0.14, 2), barnWallMat);
      bBody.position.y = 2.6;
      const bRoof = new THREE.Mesh(new THREE.ConeGeometry(6.8, 3.2, 4), barnRoofMat);
      bRoof.rotation.y = Math.PI * 0.25;
      bRoof.scale.set(1.18, 1, 0.82);
      bRoof.position.y = 6.7;
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.2, 0.22), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 }));
      doorFrame.position.set(0, 1.6, 3.12);
      disposables.push(bBody.geometry, bRoof.geometry, doorFrame.geometry, doorFrame.material);
      barn.add(bBody, bRoof, doorFrame);
      barn.position.set(48, btp.y, btp.z - (halfWidth + 13.5));
      barn.rotation.y = btp.yaw;
      parent.add(barn);

      const wm = new THREE.Group();
      const wmTower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.15, 11.2, 4), steelMat);
      wmTower.position.y = 5.6;
      const wmRotor = new THREE.Group();
      wmRotor.position.set(0, 10.6, 0.55);
      for (let b = 0; b < 10; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.35, 0.06), steelMat);
        blade.rotation.z = (b / 10) * Math.PI * 2;
        blade.position.set(Math.sin(blade.rotation.z) * -1.15, Math.cos(blade.rotation.z) * 1.15, 0);
        disposables.push(blade.geometry);
        wmRotor.add(blade);
      }
      addSpinner(wmRotor, 'z', 1.1);
      disposables.push(wmTower.geometry);
      wm.add(wmTower, wmRotor);
      wm.position.set(57, btp.y, btp.z - (halfWidth + 12.2));
      wm.rotation.y = btp.yaw;
      parent.add(wm);

      for (const [hx, hz, ry] of [[42, 6.2, 0.4], [43.5, 6.8, 0.6], [53, 5.8, -0.3]] as const) {
        const htp = sampleAt(hx);
        const bale = new THREE.Mesh(baleGeo, hayMat);
        bale.rotation.set(Math.PI * 0.5, 0, ry);
        bale.position.set(hx, htp.y + 0.6, htp.z - (halfWidth + hz));
        parent.add(bale);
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
      const padMat = new THREE.MeshStandardMaterial({ color: '#39a34c', roughness: 0.34, metalness: 0.05 });
      const lotusMat = new THREE.MeshStandardMaterial({ color: '#ff9ac6', emissive: new THREE.Color('#ff5e9e'), emissiveIntensity: 0.24, roughness: 0.26 });
      const lotusCoreMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.25, roughness: 0.35 });
      const stemMat = new THREE.MeshStandardMaterial({ color: '#2f6d2c', roughness: 0.82 });
      const catMat = new THREE.MeshStandardMaterial({ color: '#59331d', roughness: 0.9 });
      const waterEdgeMat = new THREE.MeshStandardMaterial({ color: '#ebfbff', transparent: true, opacity: 0.56, roughness: 0.14 });
      const wallMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.84 });
      const dockMat = new THREE.MeshStandardMaterial({ color: '#8c6239', roughness: 0.84 });
      // Notched lily pad pie wedge with crisp raised bevel
      const padGeo = new THREE.CylinderGeometry(0.86, 0.84, 0.06, 18, 1, false, 0.35, Math.PI * 1.82);
      const petalGeo = new THREE.ConeGeometry(0.14, 0.38, 6);
      const coreGeo = new THREE.SphereGeometry(0.11, 10, 8);
      const stemGeo = new THREE.CylinderGeometry(0.032, 0.044, 1.65, 6);
      const headGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.38, 8);
      const frondGeo = new THREE.CylinderGeometry(0.04, 0.12, 3.6, 5);
      disposables.push(stoneTex, barkTex, trunkMat, willowMat, padMat, lotusMat, lotusCoreMat, stemMat, catMat, waterEdgeMat, wallMat, dockMat, padGeo, petalGeo, coreGeo, stemGeo, headGeo, frondGeo);

      for (const side of [-1, 1]) {
        const pts: THREE.Vector3[] = [];
        for (let x = -14; x <= trackLength + 14; x += 3) {
          const tp = sampleAt(x);
          pts.push(new THREE.Vector3(x, tp.y + 0.04, tp.z + side * (halfWidth - 0.18)));
        }
        const fGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.16, 6, false);
        disposables.push(fGeo);
        parent.add(new THREE.Mesh(fGeo, waterEdgeMat));
      }

      const addLotusBloom = (bx: number, by: number, bz: number, phase: number) => {
        const grp = new THREE.Group();
        for (let p = 0; p < 7; p++) {
          const ang = (p / 7) * Math.PI * 2;
          const petal = new THREE.Mesh(petalGeo, lotusMat);
          petal.position.set(Math.cos(ang) * 0.18, 0.12, Math.sin(ang) * 0.18);
          petal.rotation.z = -0.95;
          petal.rotation.y = -ang;
          grp.add(petal);
        }
        const core = new THREE.Mesh(coreGeo, lotusCoreMat);
        core.position.y = 0.16;
        grp.add(core);
        grp.position.set(bx, by, bz);
        addBobber(grp, by, 0.03, 2.2, phase);
        parent.add(grp);
      };

      for (let x = -8; x <= trackLength + 12; x += 4) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const seed = rng(x * 3.1 + side * 13);
          const z = tp.z + side * (halfWidth + 1.6 + seed * 1.45);
          for (let r = 0; r < 4; r++) {
            const ox = (rng(x + r * 7) - 0.5) * 1.1;
            const oz = (rng(x * 2 + r * 5) - 0.5) * 0.85;
            const stem = new THREE.Mesh(stemGeo, stemMat);
            stem.position.set(x + ox, tp.y + 0.78, z + oz);
            stem.rotation.z = (rng(x + r * 11) - 0.5) * 0.16;
            parent.add(stem);
            if (r % 2 === 0) {
              const cat = new THREE.Mesh(headGeo, catMat);
              cat.position.set(x + ox, tp.y + 1.48, z + oz);
              parent.add(cat);
            }
          }
          if (Math.round(x) % 8 === 0) {
            const pad = new THREE.Mesh(padGeo, padMat);
            pad.rotation.y = seed * Math.PI * 2;
            pad.position.set(x + seed, tp.y + 0.05, tp.z + side * (halfWidth - 0.9));
            addBobber(pad, tp.y + 0.05, 0.03, 2.2, x + side);
            parent.add(pad);
            if (Math.round(x) % 16 === 0) {
              addLotusBloom(pad.position.x, tp.y + 0.08, pad.position.z, x + side);
            }
          }
        }
      }

      // Weeping willows with cascading verdant frond curtains framing the back shore
      for (let x = -4; x <= trackLength + 12; x += 12) {
        const tp = sampleAt(x);
        const wz = tp.z - (halfWidth + 6.6);
        addOrganicDeciduousTree(parent, x, tp.y, wz, 1.08, trunkMat, willowMat);
        for (let f = 0; f < 6; f++) {
          const ang = (f / 6) * Math.PI * 2;
          const frond = new THREE.Mesh(frondGeo, willowMat);
          frond.position.set(x + Math.cos(ang) * 1.9, tp.y + 3.4, wz + Math.sin(ang) * 1.6);
          parent.add(frond);
        }
      }

      // Arched masonry stone bridge with piers & low parapets
      const bProf = sampleAt(trackLength * 0.54);
      const bridgeGrp = new THREE.Group();
      const bridgeGeo = new THREE.TorusGeometry(halfWidth + 2.5, 0.96, 12, 34, Math.PI);
      const bridgeArch = new THREE.Mesh(bridgeGeo, wallMat);
      bridgeArch.rotation.y = Math.PI / 2;
      bridgeArch.position.y = 2.6;
      const paraGeo = new THREE.TorusGeometry(halfWidth + 2.5, 0.34, 8, 30, Math.PI);
      const paraL = new THREE.Mesh(paraGeo, wallMat);
      paraL.rotation.y = Math.PI / 2;
      paraL.position.set(-0.78, 3.65, 0);
      const paraR = paraL.clone();
      paraR.position.x = 0.78;
      disposables.push(bridgeGeo, paraGeo);
      bridgeGrp.add(bridgeArch, paraL, paraR);
      bridgeGrp.position.set(trackLength * 0.54, bProf.y, bProf.z);
      bridgeGrp.rotation.y = bProf.yaw;
      parent.add(bridgeGrp);

      // Charming lakeside timber dock on the far bank
      const dtp = sampleAt(28);
      const dockGrp = new THREE.Group();
      const deck = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.24, 3.2), dockMat);
      deck.position.y = 0.68;
      const postG = new THREE.CylinderGeometry(0.16, 0.18, 1.85, 8);
      disposables.push(deck.geometry, postG);
      dockGrp.add(deck);
      for (const [px, pz] of [[-2.3, -1.2], [2.3, -1.2], [-2.3, 1.2], [2.3, 1.2]] as const) {
        const dp = new THREE.Mesh(postG, dockMat);
        dp.position.set(px, 0.52, pz);
        dockGrp.add(dp);
      }
      dockGrp.position.set(28, dtp.y, dtp.z - (halfWidth + 2.2));
      parent.add(dockGrp);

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

      for (const [bx, side, wall] of [[14, -1, barnWall], [44, -1, creamWall], [72, -1, barnWall]] as const) {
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
      const wfWaterMat = new THREE.MeshStandardMaterial({ color: '#9cf0ff', emissive: new THREE.Color('#1a98b8'), emissiveIntensity: 0.42, roughness: 0.12, metalness: 0.18, envMapIntensity: 1.5, transparent: true, opacity: 0.86 });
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

    case 'dog_park': {
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#3b9c46', roughness: 0.72 });
      const blossomMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.65 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55 });
      const blueMat = new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.4 });
      const hydrantMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.25 });
      const hoopGeo = new THREE.TorusGeometry(1.15, 0.14, 8, 22);
      const aFrameGeo = new THREE.BoxGeometry(2.6, 0.18, 1.8);
      const hydGeo = new THREE.CylinderGeometry(0.24, 0.3, 1.15, 10);
      disposables.push(barkTex, trunkMat, leafMat, blossomMat, woodMat, blueMat, hydrantMat, hoopGeo, aFrameGeo, hydGeo);

      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 8.6;
        const tp = sampleAt(x);
        const zBack = tp.z - (halfWidth + 7.4);
        addOrganicDeciduousTree(parent, x, tp.y, zBack - rng(i * 3.1) * 4, 0.95 + rng(i * 2.3) * 0.4, trunkMat, i % 4 === 0 ? blossomMat : leafMat);
        if (i % 2 === 0) {
          const hoop = new THREE.Mesh(hoopGeo, blueMat);
          hoop.position.set(x, tp.y + 1.4, tp.z - (halfWidth + 3.4));
          hoop.rotation.y = Math.PI / 2 + tp.yaw;
          parent.add(hoop);
        } else {
          const rampA = new THREE.Mesh(aFrameGeo, woodMat);
          rampA.position.set(x, tp.y + 0.68, tp.z - (halfWidth + 3.8));
          rampA.rotation.z = 0.55;
          const rampB = new THREE.Mesh(aFrameGeo, blueMat);
          rampB.position.set(x + 1.8, tp.y + 0.68, tp.z - (halfWidth + 3.8));
          rampB.rotation.z = -0.55;
          parent.add(rampA, rampB);
        }
        const hyd = new THREE.Mesh(hydGeo, hydrantMat);
        hyd.position.set(x + 2, tp.y + 0.55, tp.z + halfWidth + 2.8);
        parent.add(hyd);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'DOG PARK CUP', '#15803d', '#fff8ee', '#fbbf24');
      break;
    }

    case 'turtle_park': {
      const concreteTex = createStoneWallTexture(maxAnisotropy, '#9aa5b4');
      const concreteNorm = createSandstoneNormalTexture(maxAnisotropy);
      const concreteMat = new THREE.MeshStandardMaterial({
        map: concreteTex,
        normalMap: concreteNorm,
        normalScale: new THREE.Vector2(0.95, 0.95),
        color: '#b4c0ce',
        roughness: 0.72,
        metalness: 0.06,
      });
      const tealMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.42, metalness: 0.24 });
      const railMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.24, metalness: 0.78 });
      const darkSteelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 });
      const pondMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', roughness: 0.14, metalness: 0.22, envMapIntensity: 1.4 });
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#2e8b57', roughness: 0.74 });

      // Sculpted skatepark quarter-pipe profile extruded along X (open concave transition facing +Z toward the track)
      const qShape = new THREE.Shape();
      qShape.moveTo(-2.1, 0);
      qShape.lineTo(1.85, 0);
      qShape.quadraticCurveTo(0.2, 0.18, -0.35, 1.95);
      qShape.lineTo(-2.1, 1.95);
      qShape.closePath();
      const quarterPipeGeo = new THREE.ExtrudeGeometry(qShape, {
        depth: 5.0,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2,
        curveSegments: 10,
      });
      quarterPipeGeo.translate(0, 0, -2.5);
      quarterPipeGeo.rotateY(-Math.PI / 2);

      const copingGeo = new THREE.CylinderGeometry(0.085, 0.085, 5.1, 8);
      copingGeo.rotateZ(Math.PI / 2);
      const trimStripeGeo = new THREE.BoxGeometry(5.12, 0.22, 1.85);
      const railGeo = new THREE.CylinderGeometry(0.085, 0.085, 4.8, 8);
      railGeo.rotateZ(Math.PI / 2);
      const railPostGeo = new THREE.CylinderGeometry(0.065, 0.08, 0.78, 6);
      const railFootGeo = new THREE.CylinderGeometry(0.2, 0.22, 0.06, 8);
      const pondGeo = new THREE.CircleGeometry(5.5, 24);
      pondGeo.rotateX(-Math.PI / 2);
      disposables.push(
        concreteTex,
        concreteNorm,
        concreteMat,
        tealMat,
        railMat,
        darkSteelMat,
        pondMat,
        barkTex,
        trunkMat,
        leafMat,
        quarterPipeGeo,
        copingGeo,
        trimStripeGeo,
        railGeo,
        railPostGeo,
        railFootGeo,
        pondGeo
      );

      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 10.6;
        const tp = sampleAt(x);

        const rampGroup = new THREE.Group();
        rampGroup.position.set(x, tp.y - 0.04, tp.z - (halfWidth + 6.4));
        rampGroup.rotation.y = tp.yaw;

        const body = new THREE.Mesh(quarterPipeGeo, concreteMat);
        rampGroup.add(body);

        const deckTrim = new THREE.Mesh(trimStripeGeo, tealMat);
        deckTrim.position.set(0, 1.88, -1.22);
        rampGroup.add(deckTrim);

        const coping = new THREE.Mesh(copingGeo, railMat);
        coping.position.set(0, 1.98, -0.35);
        rampGroup.add(coping);
        parent.add(rampGroup);

        // Grounded street grind rail on front side of track
        const railGroup = new THREE.Group();
        railGroup.position.set(x, tp.y, tp.z + (halfWidth + 2.8));
        railGroup.rotation.y = tp.yaw;
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.y = 0.78;
        railGroup.add(rail);
        for (const px of [-1.85, 1.85]) {
          const post = new THREE.Mesh(railPostGeo, darkSteelMat);
          post.position.set(px, 0.39, 0);
          const foot = new THREE.Mesh(railFootGeo, darkSteelMat);
          foot.position.set(px, 0.03, 0);
          railGroup.add(post, foot);
        }
        parent.add(railGroup);

        if (i % 2 === 1) {
          addOrganicDeciduousTree(parent, x + 3, tp.y, tp.z - (halfWidth + 11.5), 0.95, trunkMat, leafMat);
        }
      }
      const pProf = sampleAt(trackLength * 0.5);
      const pond = new THREE.Mesh(pondGeo, pondMat);
      pond.position.set(trackLength * 0.5, pProf.y + 0.04, pProf.z - halfWidth - 13);
      parent.add(pond);
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'SKATE PARK', '#0f766e', '#ffffff', '#facc15');
      break;
    }

    case 'dragonpeak': {
      // Smooth sculpted volcanic basalt crags, forged-iron fire braziers & fortress battlements (zero flat-shaded pyramids!)
      const basaltMat = new THREE.MeshStandardMaterial({ color: '#27232d', roughness: 0.84, metalness: 0.08 });
      const stoneMat = new THREE.MeshStandardMaterial({ color: '#3a3442', roughness: 0.78, metalness: 0.1 });
      const ironMat = new THREE.MeshStandardMaterial({ color: '#1b1820', roughness: 0.38, metalness: 0.78 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#d4a14a', roughness: 0.28, metalness: 0.85 });
      const bannerMat = new THREE.MeshStandardMaterial({ color: '#7f1d1d', roughness: 0.75, side: THREE.DoubleSide });
      const lavaMat = new THREE.MeshStandardMaterial({
        color: '#ff6b1a',
        emissive: new THREE.Color('#ff4500'),
        emissiveIntensity: 2.1,
        toneMapped: false,
      });
      const flameCoreMat = new THREE.MeshStandardMaterial({
        color: '#ffe082',
        emissive: new THREE.Color('#ffb703'),
        emissiveIntensity: 2.3,
        toneMapped: false,
      });

      // Smoothly sculpted organic volcanic basalt column (no flatShading!)
      const cragGeo = new THREE.CylinderGeometry(1.15, 4.4, 15.5, 22, 10);
      const cp = cragGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) {
        const vx = cp.getX(i);
        const vy = cp.getY(i);
        const vz = cp.getZ(i);
        const ang = Math.atan2(vz, vx);
        const hNorm = (vy + 7.75) / 15.5;
        const strata = 1 + Math.sin(hNorm * Math.PI * 5.2) * 0.08 + Math.sin(ang * 5.0 + hNorm * 3.1) * 0.14;
        const ridge = 1 + Math.cos(ang * 3.0 - hNorm * 2.4) * 0.11;
        cp.setX(i, vx * strata * ridge);
        cp.setZ(i, vz * strata * ridge);
      }
      cragGeo.computeVertexNormals();

      const pedBaseGeo = new THREE.CylinderGeometry(0.46, 0.62, 0.34, 14);
      const pedShaftGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.55, 14);
      const bowlGeo = new THREE.CylinderGeometry(0.68, 0.28, 0.48, 16);
      const emberBedGeo = new THREE.CylinderGeometry(0.56, 0.52, 0.12, 16);
      const flameOuterGeo = new THREE.ConeGeometry(0.42, 0.96, 12);
      const flameInnerGeo = new THREE.ConeGeometry(0.22, 0.62, 10);
      const turretGeo = new THREE.CylinderGeometry(2.2, 2.55, 11.5, 18);
      const parapetGeo = new THREE.CylinderGeometry(2.55, 2.35, 1.1, 18);
      const slitGeo = new THREE.BoxGeometry(0.32, 1.05, 0.24);
      const bannerGeo = new THREE.PlaneGeometry(1.15, 2.9);

      disposables.push(
        basaltMat,
        stoneMat,
        ironMat,
        goldMat,
        bannerMat,
        lavaMat,
        flameCoreMat,
        cragGeo,
        pedBaseGeo,
        pedShaftGeo,
        bowlGeo,
        emberBedGeo,
        flameOuterGeo,
        flameInnerGeo,
        turretGeo,
        parapetGeo,
        slitGeo,
        bannerGeo
      );
      addFlicker(lavaMat, 2.0, 0.45, 0.2, 5.2);
      addFlicker(flameCoreMat, 2.2, 0.4, 1.1, 6.8);

      // Ornate forged-iron pedestal braziers lining both sides of the arena
      for (let x = 6; x < trackLength + 6; x += 14) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const z = tp.z + side * (halfWidth + 3.0);
          const brazier = new THREE.Group();
          brazier.position.set(x, tp.y, z);

          const base = new THREE.Mesh(pedBaseGeo, stoneMat);
          base.position.y = 0.17;
          const shaft = new THREE.Mesh(pedShaftGeo, ironMat);
          shaft.position.y = 1.05;
          const bowl = new THREE.Mesh(bowlGeo, ironMat);
          bowl.position.y = 1.98;
          const embers = new THREE.Mesh(emberBedGeo, lavaMat);
          embers.position.y = 2.22;
          const flameOut = new THREE.Mesh(flameOuterGeo, lavaMat);
          flameOut.position.y = 2.66;
          const flameIn = new THREE.Mesh(flameInnerGeo, flameCoreMat);
          flameIn.position.y = 2.54;
          addBobber(flameOut, 2.66, 0.06, 7.2, x + side);
          addBobber(flameIn, 2.54, 0.05, 8.8, x + side + 1.3);

          brazier.add(base, shaft, bowl, embers, flameOut, flameIn);
          parent.add(brazier);
        }
      }

      // Sculpted volcanic basalt spires & distant stone fortress turrets along the far cliffside
      for (let x = 10; x < trackLength + 12; x += 22) {
        const tp = sampleAt(x);
        const zCliff = tp.z - (halfWidth + 15.5 + rng(x * 1.9) * 6.5);
        const crag = new THREE.Mesh(cragGeo, basaltMat);
        const sc = 0.72 + rng(x + 3) * 0.65;
        crag.scale.set(sc * 1.25, sc * 0.92, sc);
        crag.position.set(x, tp.y + 5.6 * sc, zCliff);
        crag.rotation.y = rng(x * 3.7) * Math.PI * 2;
        parent.add(crag);

        // Alternate fortress watch-turrets with ember slit windows & banners
        if ((Math.round(x) / 22) % 2 === 0) {
          const tz = tp.z - (halfWidth + 11.2);
          const turret = new THREE.Group();
          turret.position.set(x + 9, tp.y, tz);
          const body = new THREE.Mesh(turretGeo, stoneMat);
          body.position.y = 5.4;
          const cap = new THREE.Mesh(parapetGeo, stoneMat);
          cap.position.y = 11.1;
          const trimRing = new THREE.Mesh(new THREE.TorusGeometry(2.52, 0.09, 8, 22), goldMat);
          trimRing.rotation.x = Math.PI / 2;
          trimRing.position.y = 10.6;
          disposables.push(trimRing.geometry);
          const slit = new THREE.Mesh(slitGeo, lavaMat);
          slit.position.set(0, 7.6, 2.24);
          const banner = new THREE.Mesh(bannerGeo, bannerMat);
          banner.position.set(0, 8.8, 2.48);
          turret.add(body, cap, trimRing, slit, banner);
          parent.add(turret);
        }
      }

      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'DRAGON PEAK', '#5c1414', '#ffe9b8', '#ff6d1f');
      break;
    }

    case 'skyway': {
      // Terrestrial aviation test facility — hangars, radar dishes, landing pads, control tower (NO outer space, NO balloons/airships!)
      const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.72 });
      const hangarMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.38, metalness: 0.48 });
      const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.32, metalness: 0.82 });
      const beaconMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: new THREE.Color('#0ea5e9'), emissiveIntensity: 1.85, toneMapped: false });
      const amberMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 1.2, toneMapped: false });
      const hangarGeo = new THREE.CylinderGeometry(5.6, 5.6, 12, 16, 1, false, 0, Math.PI);
      hangarGeo.rotateZ(Math.PI / 2);
      const towerGeo = makeRoundedBoxGeo(2.8, 12, 2.8, 0.15, 2);
      const dishGeo = new THREE.ConeGeometry(2.2, 1.0, 14, 1, true);
      const padGeo = new THREE.CylinderGeometry(3.4, 3.6, 0.18, 20);
      disposables.push(concreteMat, hangarMat, steelMat, beaconMat, amberMat, hangarGeo, towerGeo, dishGeo, padGeo);
      addFlicker(beaconMat, 1.85, 0.4, 0, 3.6);

      for (const hx of [18, 54, 78]) {
        const hp = sampleAt(hx);
        const h = new THREE.Mesh(hangarGeo, hangarMat);
        h.position.set(hx, hp.y, hp.z - (halfWidth + 13.5));
        parent.add(h);
      }
      for (let i = 0; i < 6; i++) {
        const x = 8 + i * 14.5;
        const tp = sampleAt(x);
        const tw = new THREE.Mesh(towerGeo, concreteMat);
        tw.position.set(x, tp.y + 6.0, tp.z - (halfWidth + 8.5));
        const dish = new THREE.Mesh(dishGeo, steelMat);
        dish.position.set(x, tp.y + 12.8, tp.z - (halfWidth + 8.5));
        dish.rotation.x = 0.7;
        addSpinner(dish, 'y', 0.9);
        const pad = new THREE.Mesh(padGeo, concreteMat);
        pad.position.set(x, tp.y + 0.08, tp.z + (halfWidth + 4.4));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.12, 8, 20), beaconMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, tp.y + 0.18, tp.z + (halfWidth + 4.4));
        disposables.push(ring.geometry);
        parent.add(tw, dish, pad, ring);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'UFO TEST RANGE', '#0f172a', '#38bdf8', '#facc15');
      addLanternRow(16, '#38bdf8', '#1e293b');
      break;
    }

    case 'balloon_fest': {
      // Sunlit green valley launch field with striped tents, distant horizon rally gates, and mountain backdrop (NO UFOs, NO airships!)
      const tentCols = [['#ef4444', '#fff8ee'], ['#3b82f6', '#fff8ee'], ['#f59e0b', '#fff8ee'], ['#10b981', '#fff8ee']];
      const gateMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.25 });
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#3b9c46', roughness: 0.74 });
      const tentGeo = new THREE.ConeGeometry(3.4, 3.6, 12);
      const baseGeo = new THREE.CylinderGeometry(3.0, 3.2, 2.2, 12);
      const archGeo = new THREE.TorusGeometry(halfWidth + 1.8, 0.42, 8, 28, Math.PI);
      disposables.push(gateMat, barkTex, trunkMat, leafMat, tentGeo, baseGeo, archGeo);

      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 14.5;
        const tp = sampleAt(x);
        const [a, b] = tentCols[i % tentCols.length];
        const tex = createStripeTexture(a, b, maxAnisotropy, 3);
        const tMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.58 });
        disposables.push(tex, tMat);
        const base = new THREE.Mesh(baseGeo, tMat);
        base.position.set(x, tp.y + 1.1, tp.z - (halfWidth + 8.5));
        const roof = new THREE.Mesh(tentGeo, tMat);
        roof.position.set(x, tp.y + 4.0, tp.z - (halfWidth + 8.5));
        parent.add(base, roof);
        addOrganicDeciduousTree(parent, x + 5.5, tp.y, tp.z - (halfWidth + 12.2), 1.0, trunkMat, leafMat);
      }
      for (const gx of [24, 52, 76]) {
        const gp = sampleAt(gx);
        const gate = new THREE.Mesh(archGeo, gateMat);
        gate.position.set(gx, gp.y + 0.5, gp.z);
        gate.rotation.y = Math.PI / 2 + gp.yaw;
        parent.add(gate);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'BALLOON VALLEY', '#15803d', '#fff8ee', '#facc15');
      break;
    }

    case 'airship_harbor': {
      // Steampunk sky-harbor: tall brass docking towers, iron sky bridges, industrial chimneys & hangars (NO UFOs, NO hot-air balloons!)
      const ironMat = new THREE.MeshStandardMaterial({ color: '#3b3532', roughness: 0.44, metalness: 0.72 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#d99b26', roughness: 0.25, metalness: 0.86 });
      const brickTex = createStoneWallTexture(maxAnisotropy, '#7c533a');
      const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.86 });
      const towerGeo = new THREE.CylinderGeometry(1.1, 2.2, 16, 10);
      const gearGeo = new THREE.TorusGeometry(2.0, 0.32, 6, 12);
      const glowMat = new THREE.MeshStandardMaterial({ color: '#ffcf70', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 1.5, toneMapped: false });
      disposables.push(ironMat, brassMat, brickTex, brickMat, towerGeo, gearGeo, glowMat);

      for (let i = 0; i < 6; i++) {
        const x = 10 + i * 14.5;
        const tp = sampleAt(x);
        const tw = new THREE.Mesh(towerGeo, i % 2 === 0 ? brickMat : ironMat);
        tw.position.set(x, tp.y + 8.0, tp.z - (halfWidth + 10.5));
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 10), brassMat);
        cap.position.set(x, tp.y + 17.5, tp.z - (halfWidth + 10.5));
        const gear = new THREE.Mesh(gearGeo, brassMat);
        gear.position.set(x, tp.y + 11.2, tp.z - (halfWidth + 8.6));
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), glowMat);
        beacon.position.set(x, tp.y + 19.3, tp.z - (halfWidth + 10.5));
        disposables.push(cap.geometry, beacon.geometry);
        addSpinner(gear, 'z', i % 2 === 0 ? 0.55 : -0.55);
        parent.add(tw, cap, gear, beacon);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'AIRSHIP HARBOR', '#451a03', '#fde68a', '#d97706');
      addLanternRow(14, '#fbbf24', '#3b3532');
      break;
    }

    case 'unicorn_kingdom': {
      // Majestic sunlit golden-spired royal castle, fluted colonnade with banners, double rainbow arc & crystalline spires
      const marbleMat = new THREE.MeshStandardMaterial({ color: '#fdf7ff', roughness: 0.18, metalness: 0.12 });
      const spireMat = new THREE.MeshStandardMaterial({ color: '#a855f7', roughness: 0.2, metalness: 0.55 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.16, metalness: 0.9 });
      const bannerBlue = new THREE.MeshStandardMaterial({ color: '#2563eb', roughness: 0.55, side: THREE.DoubleSide });
      const bannerPurple = new THREE.MeshStandardMaterial({ color: '#9333ea', roughness: 0.55, side: THREE.DoubleSide });
      const crystalMat = new THREE.MeshStandardMaterial({ color: '#e879f9', emissive: '#c084fc', emissiveIntensity: 0.45, roughness: 0.1, metalness: 0.35, transparent: true, opacity: 0.88 });
      const waterfallMat = new THREE.MeshStandardMaterial({ color: '#7dd3fc', emissive: '#38bdf8', emissiveIntensity: 0.4, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.84 });
      const flowerColors = ['#fb7185', '#facc15', '#c084fc', '#38bdf8', '#ffffff'];
      const colGeo = new THREE.CylinderGeometry(0.42, 0.54, 6.2, 16);
      const capGeo = new THREE.CylinderGeometry(0.76, 0.48, 0.55, 16);
      const towerGeo = new THREE.CylinderGeometry(1.85, 2.25, 10.5, 16);
      const roofGeo = new THREE.ConeGeometry(2.4, 5.4, 16);
      const gemGeo = new THREE.OctahedronGeometry(0.66, 0);
      const floatSpireGeo = new THREE.OctahedronGeometry(1.4, 0);
      const bannerGeo = new THREE.PlaneGeometry(1.15, 2.65);
      const flowerGeo = new THREE.SphereGeometry(0.24, 8, 6);
      disposables.push(marbleMat, spireMat, goldMat, bannerBlue, bannerPurple, crystalMat, waterfallMat, colGeo, capGeo, towerGeo, roofGeo, gemGeo, floatSpireGeo, bannerGeo, flowerGeo);

      // Luminous double rainbow sky arc
      const rainbowCols = ['#ff5c97', '#ff9e4d', '#ffe55c', '#4ade80', '#38bdf8', '#a855f7'];
      rainbowCols.forEach((hex, idx) => {
        const rGeo = new THREE.TorusGeometry(37 - idx * 1.15, 0.58, 10, 56, Math.PI);
        const rMat = new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 0.52, roughness: 0.22, transparent: true, opacity: 0.84 });
        disposables.push(rGeo, rMat);
        const arc = new THREE.Mesh(rGeo, rMat);
        arc.position.set(trackLength * 0.52, -0.5, -halfWidth - 30);
        parent.add(arc);

        const outerGeo = new THREE.TorusGeometry(45 - idx * 0.85, 0.34, 8, 52, Math.PI);
        const outerMat = new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 0.28, roughness: 0.25, transparent: true, opacity: 0.4 });
        disposables.push(outerGeo, outerMat);
        const outerArc = new THREE.Mesh(outerGeo, outerMat);
        outerArc.position.set(trackLength * 0.52, -0.5, -halfWidth - 33);
        parent.add(outerArc);
      });

      // Grand royal castle silhouette with golden spires & crystal waterfall
      const ctp = sampleAt(52);
      const castle = new THREE.Group();
      const keep = new THREE.Mesh(makeRoundedBoxGeo(11, 8.2, 6.4, 0.2, 2), marbleMat);
      keep.position.y = 4.1;
      castle.add(keep);
      for (const [ox, oz, h, spMat] of [[-5.2, 1.8, 11, spireMat], [5.2, 1.8, 11, spireMat], [0, 0, 14.5, goldMat], [-3.2, -1.8, 9.6, goldMat], [3.2, -1.8, 9.6, spireMat]] as const) {
        const tw = new THREE.Mesh(towerGeo, marbleMat);
        tw.scale.set(0.9, h / 10.5, 0.9);
        tw.position.set(ox, h * 0.5, oz);
        const sp = new THREE.Mesh(roofGeo, spMat);
        sp.position.set(ox, h + 2.4, oz);
        castle.add(tw, sp);
      }
      const fall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 6.2, 0.55), waterfallMat);
      fall.position.set(0, 2.2, 3.6);
      disposables.push(keep.geometry, fall.geometry);
      castle.add(fall);
      castle.position.set(52, ctp.y + 1.2, ctp.z - (halfWidth + 22));
      parent.add(castle);

      // Floating crystal spires on either side of the rainbow castle
      for (const [fx, fz, fy] of [[18, -halfWidth - 19, 10.5], [84, -halfWidth - 18, 11.2], [34, -halfWidth - 26, 13.5], [70, -halfWidth - 25, 13.0]] as const) {
        const ftp = sampleAt(fx);
        const cr = new THREE.Mesh(floatSpireGeo, crystalMat);
        cr.scale.set(1.15, 2.75, 1.15);
        cr.position.set(fx, ftp.y + fy, ftp.z + fz);
        addSpinner(cr, 'y', 0.65);
        addBobber(cr, ftp.y + fy, 0.72, 1.4, fx * 0.13);
        parent.add(cr);
      }

      // Fluted marble & gold colonnade columns with hanging royal banners & vivid flower meadows
      const gemMats = rainbowCols.map(
        (hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 0.55, roughness: 0.12 })
      );
      const flowerMats = flowerColors.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.65 }));
      disposables.push(...gemMats, ...flowerMats);

      for (let i = 0; i < 12; i++) {
        const x = 4 + i * 8.0;
        const tp = sampleAt(x);
        const col = new THREE.Mesh(colGeo, marbleMat);
        col.position.set(x, tp.y + 3.1, tp.z - (halfWidth + 2.85));
        const baseCap = new THREE.Mesh(capGeo, goldMat);
        baseCap.position.set(x, tp.y + 0.28, col.position.z);
        const topCap = new THREE.Mesh(capGeo, goldMat);
        topCap.position.set(x, tp.y + 6.25, col.position.z);
        const banner = new THREE.Mesh(bannerGeo, i % 2 === 0 ? bannerBlue : bannerPurple);
        banner.position.set(x, tp.y + 4.35, col.position.z + 0.56);
        const gem = new THREE.Mesh(gemGeo, gemMats[i % gemMats.length]);
        gem.position.set(x, tp.y + 7.1, col.position.z);
        addSpinner(gem, 'y', 1.4);
        addBobber(gem, tp.y + 7.1, 0.24, 2.2, i);
        parent.add(col, baseCap, topCap, banner, gem);

        // Low colorful wildflower tufts bordering the track
        for (const side of [-1, 1]) {
          for (let f = 0; f < 3; f++) {
            const fl = new THREE.Mesh(flowerGeo, flowerMats[(i + f) % flowerMats.length]);
            fl.position.set(x + (f - 1) * 1.15, tp.y + 0.22, tp.z + side * (halfWidth + 1.35 + (f % 2) * 0.48));
            parent.add(fl);
          }
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'UNICORN REALM', '#7e22ce', '#ffffff', '#f9a8d4');
      break;
    }

    case 'cat_garden': {
      const cottTex = createCottageWallTexture('#e8dcc8', maxAnisotropy);
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#3a9b4e', roughness: 0.72 });
      const flowerCols = ['#f472b6', '#fbbf24', '#a78bfa', '#fb7185'];
      const woodMat = new THREE.MeshStandardMaterial({ color: '#8a5a3c', roughness: 0.76 });
      const hedgeGeo = makeRoundedBoxGeo(4.8, 1.35, 1.2, 0.45, 2);
      const flowerGeo = new THREE.SphereGeometry(0.32, 8, 6);
      disposables.push(cottTex, barkTex, trunkMat, leafMat, woodMat, hedgeGeo, flowerGeo);

      for (const cx of [18, 52, 78]) {
        const cp = sampleAt(cx);
        addVillageCottage(parent, cx, cp.y, cp.z - (halfWidth + 11), cp.yaw, 1.0, cottTex, '#6b4c35', 5.8, 3.6, false);
      }
      for (let i = 0; i < 12; i++) {
        const x = 6 + i * 7.6;
        const tp = sampleAt(x);
        const hedge = new THREE.Mesh(hedgeGeo, leafMat);
        hedge.position.set(x, tp.y + 0.65, tp.z + (halfWidth + 3.0));
        parent.add(hedge);
        const fMat = new THREE.MeshStandardMaterial({ color: flowerCols[i % flowerCols.length], roughness: 0.5 });
        disposables.push(fMat);
        for (let f = 0; f < 3; f++) {
          const fl = new THREE.Mesh(flowerGeo, fMat);
          fl.position.set(x - 1.4 + f * 1.4, tp.y + 1.45, tp.z + (halfWidth + 3.0));
          parent.add(fl);
        }
        if (i % 2 === 0) {
          addOrganicDeciduousTree(parent, x + 2, tp.y, tp.z - (halfWidth + 7.2), 1.0, trunkMat, leafMat);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CAT GARDEN', '#166534', '#fff8ee', '#f472b6');
      break;
    }

    case 'cow_pasture': {
      const barnWall = createCottageWallTexture('#991b1b', maxAnisotropy);
      const siloMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.36, metalness: 0.65 });
      const hayMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.92 });
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const oakMat = new THREE.MeshStandardMaterial({ color: '#4d7c0f', roughness: 0.78 });
      const hayGeo = new THREE.CylinderGeometry(0.75, 0.75, 1.6, 14);
      hayGeo.rotateZ(Math.PI / 2);
      const siloGeo = new THREE.CylinderGeometry(2.1, 2.1, 9.2, 16);
      const domeGeo = new THREE.SphereGeometry(2.1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
      disposables.push(barnWall, siloMat, hayMat, barkTex, trunkMat, oakMat, hayGeo, siloGeo, domeGeo);

      for (const bx of [16, 52, 78]) {
        const bp = sampleAt(bx);
        addVillageCottage(parent, bx, bp.y, bp.z - (halfWidth + 11.8), bp.yaw, 1.2, barnWall, '#3f3f46', 6.8, 4.4, false);
        const silo = new THREE.Mesh(siloGeo, siloMat);
        silo.position.set(bx + 5.2, bp.y + 4.6, bp.z - (halfWidth + 12.2));
        const dome = new THREE.Mesh(domeGeo, siloMat);
        dome.position.set(bx + 5.2, bp.y + 9.2, bp.z - (halfWidth + 12.2));
        parent.add(silo, dome);
      }
      for (let x = 4; x < trackLength; x += 8.5) {
        const tp = sampleAt(x);
        const hay = new THREE.Mesh(hayGeo, hayMat);
        hay.position.set(x, tp.y + 0.75, tp.z + (halfWidth + 3.0));
        hay.rotation.y = rng(x) * 3;
        parent.add(hay);
        if (Math.round(x) % 17 < 8) {
          addOrganicDeciduousTree(parent, x, tp.y, tp.z - (halfWidth + 7.4), 1.0, trunkMat, oakMat);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'COW MEADOW', '#7f1d1d', '#fff8ee', '#facc15');
      break;
    }

    case 'fox_woods': {
      // Vibrant sunlit autumn forest: crimson, amber & gold maples, pumpkins, hay bales, red barn & silo
      const barkTex = createBarkTexture(maxAnisotropy, '#3d2514', '#6b4228');
      const barnTex = createCottageWallTexture('#b91c1c', maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.92 });
      const autumnMats = ['#dc2626', '#ea580c', '#f59e0b', '#d97706'].map(
        (hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 })
      );
      const pumpkinMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.56 });
      const stemMat = new THREE.MeshStandardMaterial({ color: '#3f6212', roughness: 0.85 });
      const hayMat = new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.95 });
      const barnMat = new THREE.MeshStandardMaterial({ map: barnTex, roughness: 0.82 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.6 });
      const boulderGeo = getSculptedBoulderGeo(0);
      const pumpGeo = new THREE.SphereGeometry(0.46, 12, 10);
      const pStemGeo = new THREE.CylinderGeometry(0.05, 0.08, 0.22, 6);
      const baleGeo = new THREE.BoxGeometry(1.4, 0.82, 0.95);
      const leafGeo = new THREE.PlaneGeometry(0.36, 0.24);
      const rockMat = new THREE.MeshStandardMaterial({ color: '#5c6158', roughness: 0.92 });
      disposables.push(barkTex, barnTex, trunkMat, ...autumnMats, pumpkinMat, stemMat, hayMat, barnMat, roofMat, pumpGeo, pStemGeo, baleGeo, leafGeo, rockMat);

      for (let i = 0; i < 16; i++) {
        const x = 2 + i * 6.0;
        const tp = sampleAt(x);
        addOrganicDeciduousTree(parent, x, tp.y, tp.z - (halfWidth + 6.2 + rng(i * 3) * 5.2), 1.05 + rng(i * 5) * 0.45, trunkMat, autumnMats[i % autumnMats.length]);
        if (i % 3 === 0) {
          const rock = new THREE.Mesh(boulderGeo, rockMat);
          rock.scale.set(1.2, 0.75, 1.1);
          rock.position.set(x, tp.y + 0.25, tp.z + (halfWidth + 3.2));
          parent.add(rock);
        }
        // Autumn pumpkins & golden hay bales bordering both sides
        for (const side of [-1, 1]) {
          const px = x + 1.8;
          const pz = tp.z + side * (halfWidth + 1.55 + (i % 2) * 0.45);
          const pump = new THREE.Mesh(pumpGeo, pumpkinMat);
          pump.scale.set(1.18, 0.82, 1.18);
          pump.position.set(px, tp.y + 0.34, pz);
          const pStem = new THREE.Mesh(pStemGeo, stemMat);
          pStem.position.set(px, tp.y + 0.72, pz);
          parent.add(pump, pStem);

          if (i % 2 === 0 && side < 0) {
            const bale = new THREE.Mesh(baleGeo, hayMat);
            bale.position.set(x + 3.1, tp.y + 0.41, tp.z - (halfWidth + 2.4));
            bale.rotation.y = (rng(i * 3.3) - 0.5) * 0.4;
            parent.add(bale);
          }
          // Fallen autumn leaf patches along the track shoulders
          for (let l = 0; l < 4; l++) {
            const lf = new THREE.Mesh(leafGeo, autumnMats[(i + l) % autumnMats.length]);
            lf.rotation.x = -Math.PI * 0.5;
            lf.rotation.z = rng(x + l * 7) * Math.PI * 2;
            lf.position.set(x + (l - 1.5) * 1.1, tp.y + 0.04, tp.z + side * (halfWidth + 0.55 + rng(l * 5 + i) * 0.85));
            parent.add(lf);
          }
        }
      }

      // Classic autumn red barn & cylindrical silo in the sunlit meadow backdrop
      const btp = sampleAt(54);
      const barn = new THREE.Group();
      const bBox = new THREE.Mesh(makeRoundedBoxGeo(10, 5.4, 6.4, 0.14, 2), barnMat);
      bBox.position.y = 2.7;
      const bRoof = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.6, 4), roofMat);
      bRoof.rotation.y = Math.PI * 0.25;
      bRoof.scale.set(1.16, 1, 0.8);
      bRoof.position.y = 7.0;
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 9.2, 16), barnMat);
      silo.position.set(-6.8, 4.6, -0.4);
      const siloCap = new THREE.Mesh(new THREE.SphereGeometry(1.82, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), roofMat);
      siloCap.position.set(-6.8, 9.2, -0.4);
      disposables.push(bBox.geometry, bRoof.geometry, silo.geometry, siloCap.geometry);
      barn.add(bBox, bRoof, silo, siloCap);
      barn.position.set(54, btp.y, btp.z - (halfWidth + 16));
      barn.rotation.y = btp.yaw;
      parent.add(barn);

      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'FOX WOODS', '#7c2d12', '#fff8ee', '#fb923c');
      break;
    }

    case 'tiger_wilds': {
      // Towering emerald bamboo groves, jungle boulders & waterfall
      const bambooMat = new THREE.MeshStandardMaterial({ color: '#65a30d', roughness: 0.48 });
      const bambooLeafMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.7 });
      const rockMat = new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.92 });
      const wfWaterMat = new THREE.MeshStandardMaterial({ color: '#9cf0ff', emissive: new THREE.Color('#0ea5e9'), emissiveIntensity: 0.38, roughness: 0.12, metalness: 0.18, envMapIntensity: 1.5, transparent: true, opacity: 0.86 });
      const stalkGeo = new THREE.CylinderGeometry(0.16, 0.22, 8.6, 8);
      const wfFallGeo = new THREE.CylinderGeometry(2.2, 2.8, 11.5, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7);
      const boulderGeo = getSculptedBoulderGeo(0);
      disposables.push(bambooMat, bambooLeafMat, rockMat, wfWaterMat, stalkGeo, wfFallGeo);

      for (let i = 0; i < 20; i++) {
        const x = 2 + i * 4.8;
        const tp = sampleAt(x);
        const zBack = tp.z - (halfWidth + 4.4 + (i % 3) * 1.4);
        for (let s = 0; s < 3; s++) {
          const st = new THREE.Mesh(stalkGeo, bambooMat);
          st.position.set(x + s * 0.65, tp.y + 4.3, zBack + (s % 2) * 0.7);
          parent.add(st);
        }
        if (i % 4 === 0) {
          const rock = new THREE.Mesh(boulderGeo, rockMat);
          rock.scale.set(1.3, 0.75, 1.2);
          rock.position.set(x, tp.y + 0.2, tp.z + (halfWidth + 3.0));
          parent.add(rock);
        }
      }
      const wfProf = sampleAt(50);
      const fall = new THREE.Mesh(wfFallGeo, wfWaterMat);
      fall.position.set(50, wfProf.y + 5.6, wfProf.z - halfWidth - 15);
      parent.add(fall);
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'TIGER WILDS', '#9a3412', '#fff8ee', '#fbbf24');
      break;
    }

    case 'uber_city': {
      // Modern city avenue with restaurants, apartments, green Uber Eats delivery signage bands & streetlights
      const bldgCols = ['#1e293b', '#334155', '#27272a', '#1f2937'];
      const signGreen = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: new THREE.Color('#16a34a'), emissiveIntensity: 1.4, toneMapped: false });
      const winWarm = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 1.1, toneMapped: false });
      const bldgGeo = makeRoundedBoxGeo(6.4, 14, 5.8, 0.16, 2);
      const bandGeo = new THREE.BoxGeometry(6.6, 0.45, 6.0);
      disposables.push(signGreen, winWarm, bldgGeo, bandGeo);

      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 9.2;
        const tp = sampleAt(x);
        const hScale = 0.75 + rng(i * 4.3) * 0.9;
        const bMat = new THREE.MeshStandardMaterial({ color: bldgCols[i % bldgCols.length], roughness: 0.45, metalness: 0.42 });
        disposables.push(bMat);
        const b = new THREE.Mesh(bldgGeo, bMat);
        b.scale.y = hScale;
        b.position.set(x, tp.y + 7 * hScale, tp.z - (halfWidth + 10.2));
        const sign = new THREE.Mesh(bandGeo, signGreen);
        sign.position.set(x, tp.y + 3.2, tp.z - (halfWidth + 10.2));
        const win = new THREE.Mesh(bandGeo, winWarm);
        win.scale.y = 0.65;
        win.position.set(x, tp.y + 8.5 * hScale, tp.z - (halfWidth + 10.2));
        parent.add(b, sign, win);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'UBER EATS CITY', '#052e16', '#4ade80', '#ffffff');
      addLanternRow(12, '#4ade80', '#1e293b');
      break;
    }

    case 'mug_cafe': {
      // Cozy oversized espresso cafe — coffee cups, saucers, bean mounds (ZERO Christmas decorations!)
      const porcelain = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 0.14, metalness: 0.08, envMapIntensity: 1.45 });
      const espresso = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.4 });
      const cupCols = ['#b45309', '#0f766e', '#7c2d12', '#1d4ed8', '#be123c'];
      const mugGeo = new THREE.CylinderGeometry(1.5, 1.35, 3.6, 18);
      const saucerGeo = new THREE.CylinderGeometry(2.6, 2.2, 0.35, 22);
      const beanGeo = new THREE.SphereGeometry(0.42, 10, 8);
      disposables.push(porcelain, espresso, mugGeo, saucerGeo, beanGeo);

      for (let i = 0; i < 12; i++) {
        const x = 6 + i * 7.6;
        const tp = sampleAt(x);
        const cMat = new THREE.MeshStandardMaterial({ color: cupCols[i % cupCols.length], roughness: 0.16, metalness: 0.1, envMapIntensity: 1.4 });
        disposables.push(cMat);
        const zBack = tp.z - (halfWidth + 4.4);
        const saucer = new THREE.Mesh(saucerGeo, porcelain);
        saucer.position.set(x, tp.y + 0.18, zBack);
        const mug = new THREE.Mesh(mugGeo, cMat);
        mug.position.set(x, tp.y + 1.98, zBack);
        parent.add(saucer, mug);
        const bean = new THREE.Mesh(beanGeo, espresso);
        bean.scale.set(1.3, 0.7, 0.9);
        bean.position.set(x, tp.y + 0.32, tp.z + (halfWidth + 2.8));
        parent.add(bean);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'MUG CAFE RUN', '#451a03', '#fffbeb', '#d97706');
      break;
    }

    case 'vacuum_house': {
      // Oversized living room: sofa blocks, tall bookshelf, potted houseplants, floor rug borders
      const sofaMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.88 });
      const woodMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.65 });
      const potMat = new THREE.MeshStandardMaterial({ color: '#c2410c', roughness: 0.7 });
      const plantMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.7 });
      const sofaGeo = makeRoundedBoxGeo(11, 4.2, 4.4, 0.65, 3);
      const shelfGeo = makeRoundedBoxGeo(6.4, 10.5, 2.2, 0.16, 2);
      const potGeo = new THREE.CylinderGeometry(1.1, 0.8, 2.0, 14);
      const leafGeo = new THREE.ConeGeometry(1.35, 3.4, 10);
      disposables.push(sofaMat, woodMat, potMat, plantMat, sofaGeo, shelfGeo, potGeo, leafGeo);

      for (const sx of [20, 62]) {
        const sp = sampleAt(sx);
        const sofa = new THREE.Mesh(sofaGeo, sofaMat);
        sofa.position.set(sx, sp.y + 2.1, sp.z - (halfWidth + 8.6));
        parent.add(sofa);
      }
      for (const bx of [40, 82]) {
        const bp = sampleAt(bx);
        const shelf = new THREE.Mesh(shelfGeo, woodMat);
        shelf.position.set(bx, bp.y + 5.2, bp.z - (halfWidth + 8.8));
        parent.add(shelf);
      }
      for (let i = 0; i < 8; i++) {
        const x = 8 + i * 10.6;
        const tp = sampleAt(x);
        const pot = new THREE.Mesh(potGeo, potMat);
        pot.position.set(x, tp.y + 1.0, tp.z - (halfWidth + 4.0));
        const leaf = new THREE.Mesh(leafGeo, plantMat);
        leaf.position.set(x, tp.y + 3.4, tp.z - (halfWidth + 4.0));
        parent.add(pot, leaf);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'VACUUM HOUSE', '#0f766e', '#ffffff', '#facc15');
      break;
    }

    case 'kettle_teahouse': {
      // Serene traditional tea-house pavilions, red ceramic lanterns & trimmed tea hedges
      const wallTex = createCottageWallTexture('#f5ede0', maxAnisotropy);
      const hedgeMat = new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.78 });
      const lanternMat = new THREE.MeshStandardMaterial({ color: '#e11d48', emissive: new THREE.Color('#be123c'), emissiveIntensity: 0.85, toneMapped: false });
      const hedgeGeo = makeRoundedBoxGeo(4.4, 1.3, 1.4, 0.5, 2);
      const lantGeo = new THREE.SphereGeometry(0.55, 12, 10);
      disposables.push(wallTex, hedgeMat, lanternMat, hedgeGeo, lantGeo);

      for (const tx of [20, 52, 78]) {
        const tp = sampleAt(tx);
        addVillageCottage(parent, tx, tp.y, tp.z - (halfWidth + 11.2), tp.yaw, 1.15, wallTex, '#7f1d1d', 6.4, 3.8, false);
      }
      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 9.0;
        const tp = sampleAt(x);
        const hedge = new THREE.Mesh(hedgeGeo, hedgeMat);
        hedge.position.set(x, tp.y + 0.65, tp.z + (halfWidth + 2.8));
        const lant = new THREE.Mesh(lantGeo, lanternMat);
        lant.position.set(x, tp.y + 3.2, tp.z - (halfWidth + 3.4));
        addBobber(lant, tp.y + 3.2, 0.08, 2.0, i);
        parent.add(hedge, lant);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'TEA HOUSE', '#881337', '#fff8ee', '#fbbf24');
      break;
    }

    case 'ice_cream_coast': {
      // Sunny coastal boardwalk with pastel striped beach shops, palm trees & giant waffle cones
      const woodTex = createWeatheredWoodTexture(maxAnisotropy);
      const palmMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#16a34a', roughness: 0.72 });
      const coneMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.78 });
      const scoopCols = ['#f472b6', '#fef08a', '#67e8f9', '#d8b4fe'];
      const palmGeo = new THREE.CylinderGeometry(0.18, 0.28, 6.2, 8);
      const frondGeo = new THREE.ConeGeometry(0.5, 2.4, 6);
      const coneGeo = new THREE.ConeGeometry(0.95, 2.4, 14);
      coneGeo.rotateX(Math.PI);
      const scoopGeo = new THREE.SphereGeometry(0.92, 14, 12);
      disposables.push(woodTex, palmMat, leafMat, coneMat, palmGeo, frondGeo, coneGeo, scoopGeo);

      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 9.0;
        const tp = sampleAt(x);
        const zBack = tp.z - (halfWidth + 5.8);
        const palm = new THREE.Mesh(palmGeo, palmMat);
        palm.position.set(x, tp.y + 3.0, zBack);
        palm.rotation.z = -0.14;
        parent.add(palm);
        for (let f = 0; f < 5; f++) {
          const fr = new THREE.Mesh(frondGeo, leafMat);
          fr.position.set(x + 0.35, tp.y + 6.0, zBack);
          fr.rotation.set(0.9, (f / 5) * Math.PI * 2, 0.35);
          parent.add(fr);
        }
        const sMat = new THREE.MeshStandardMaterial({ color: scoopCols[i % scoopCols.length], roughness: 0.42 });
        disposables.push(sMat);
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(x + 2.8, tp.y + 1.2, tp.z - (halfWidth + 4.4));
        const scoop = new THREE.Mesh(scoopGeo, sMat);
        scoop.position.set(x + 2.8, tp.y + 2.55, tp.z - (halfWidth + 4.4));
        parent.add(cone, scoop);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'ICE CREAM PIER', '#db2777', '#ffffff', '#67e8f9');
      addLanternRow(14, '#fef08a', '#ec4899');
      break;
    }

    case 'speedway': {
      const standMat = new THREE.MeshStandardMaterial({ color: '#273040', roughness: 0.52, metalness: 0.35 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#d4202c', roughness: 0.42 });
      const ledMat = new THREE.MeshStandardMaterial({ color: '#ffea80', emissive: new THREE.Color('#ffaa22'), emissiveIntensity: 1.6, toneMapped: false });
      const mastMat = new THREE.MeshStandardMaterial({ color: '#1b222e', roughness: 0.35, metalness: 0.8 });
      const flareMat = new THREE.MeshStandardMaterial({ color: '#fff8e8', emissive: new THREE.Color('#ffe088'), emissiveIntensity: 2.2, toneMapped: false });
      const mastGeo = new THREE.CylinderGeometry(0.16, 0.24, 11.4, 8);
      const flareGeo = new THREE.SphereGeometry(0.55, 10, 8);
      disposables.push(standMat, roofMat, ledMat, mastMat, flareMat, mastGeo, flareGeo);

      const g24 = sampleAt(24);
      addGrandstand(parent, 24, g24.y, g24.z - halfWidth - 8.5, g24.yaw, 16, standMat, roofMat, ledMat);
      const g62 = sampleAt(62);
      addGrandstand(parent, 62, g62.y, g62.z - halfWidth - 8.5, g62.yaw, 16, standMat, roofMat, ledMat);

      for (let x = 8; x < trackLength + 4; x += 18) {
        const tp = sampleAt(x);
        const mast = new THREE.Mesh(mastGeo, mastMat);
        mast.position.set(x, tp.y + 5.7, tp.z - (halfWidth + 3.6));
        const flare = new THREE.Mesh(flareGeo, flareMat);
        flare.position.set(x, tp.y + 11.5, tp.z - (halfWidth + 3.4));
        parent.add(mast, flare);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'CLASSIC CIRCUIT', '#c41e2e', '#ffffff', '#ffd230');
      break;
    }

    case 'dirtarena': {
      const sandstoneTex = createDesertSandstoneTexture(maxAnisotropy);
      const sandstoneNorm = createSandstoneNormalTexture(maxAnisotropy);
      const rockMat = new THREE.MeshStandardMaterial({ map: sandstoneTex, normalMap: sandstoneNorm, normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.94 });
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
          if (side < 0 && Math.round(x) % 16 === 6) {
            const rock = new THREE.Mesh(boulderGeo, rockMat);
            rock.scale.set(2.2, 1.4, 2.0);
            rock.position.set(x, tp.y + 0.6, tp.z + side * (halfWidth + 11));
            parent.add(rock);
          }
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'MONSTER ARENA', '#9e3e12', '#fff8ee', '#ffbe3b');
      break;
    }

    case 'suburbia': {
      // Amazon fulfillment distribution center warehouses + suburban delivery avenue
      const whMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.62, metalness: 0.3 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 });
      const bayMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 });
      const whGeo = makeRoundedBoxGeo(14, 7.6, 6.2, 0.14, 2);
      const stripeGeo = new THREE.BoxGeometry(14.2, 0.55, 6.4);
      const bayGeo = new THREE.BoxGeometry(2.6, 3.6, 0.25);
      const barkTex = createBarkTexture(maxAnisotropy);
      const trunkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.9 });
      const leafMat = new THREE.MeshStandardMaterial({ color: '#398f46', roughness: 0.72 });
      disposables.push(whMat, stripeMat, bayMat, whGeo, stripeGeo, bayGeo, barkTex, trunkMat, leafMat);

      for (const wx of [18, 48, 76]) {
        const tp = sampleAt(wx);
        const wh = new THREE.Mesh(whGeo, whMat);
        wh.position.set(wx, tp.y + 3.8, tp.z - (halfWidth + 10.6));
        const st = new THREE.Mesh(stripeGeo, stripeMat);
        st.position.set(wx, tp.y + 6.4, tp.z - (halfWidth + 10.6));
        parent.add(wh, st);
        for (const bo of [-4, 0, 4]) {
          const bay = new THREE.Mesh(bayGeo, bayMat);
          bay.position.set(wx + bo, tp.y + 1.8, tp.z - (halfWidth + 7.4));
          parent.add(bay);
        }
        addOrganicDeciduousTree(parent, wx + 9, tp.y, tp.z - (halfWidth + 7.6), 0.92, trunkMat, leafMat);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'DELIVERY DEPOT', '#1e3a5f', '#ffffff', '#f59e0b');
      addLanternRow(16, '#ffe5a8', '#222834');
      break;
    }

    case 'kitchen': {
      const ceramicMat = new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.15, metalness: 0.08, envMapIntensity: 1.45 });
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
        const x = 6 + i * 7.6;
        const tp = sampleAt(x);
        const cMat = new THREE.MeshStandardMaterial({ color: glazeCols[i % glazeCols.length], roughness: 0.16, metalness: 0.1, envMapIntensity: 1.4 });
        disposables.push(cMat);
        if (i % 2 === 0) {
          const zBack = tp.z - (halfWidth + 4.2);
          const mug = new THREE.Mesh(mugGeo, cMat);
          mug.position.set(x, tp.y + 1.9, zBack);
          mug.castShadow = true;
          const h = new THREE.Mesh(handleGeo, cMat);
          h.position.set(x, tp.y + 2.0, zBack - 1.4);
          h.rotation.y = Math.PI / 2;
          parent.add(mug, h);
        } else {
          const zBack = tp.z - (halfWidth + 4.4);
          const pot = new THREE.Mesh(mugGeo, copperMat);
          pot.scale.set(1.25, 0.8, 1.25);
          pot.position.set(x, tp.y + 1.5, zBack);
          const plate = new THREE.Mesh(plateGeo, ceramicMat);
          plate.position.set(x + 1.4, tp.y + 0.18, tp.z + (halfWidth + 4.2));
          parent.add(pot, plate);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'TOASTER DASH', '#b83228', '#fff8ee', '#ffd166');
      break;
    }

    case 'laundry': {
      const jugColors = ['#38bdf8', '#f472b6', '#a78bfa', '#34d399'];
      const basketMat = new THREE.MeshStandardMaterial({ color: '#e5d4b7', roughness: 0.78 });
      const bubbleMat = new THREE.MeshStandardMaterial({
        color: '#e0f7ff',
        emissive: new THREE.Color('#7dd3fc'),
        emissiveIntensity: 0.25,
        roughness: 0.08,
        metalness: 0.22,
        envMapIntensity: 1.85,
        transparent: true,
        opacity: 0.68,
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
        const jMat = new THREE.MeshStandardMaterial({ color: jugColors[i % jugColors.length], roughness: 0.22, metalness: 0.12, envMapIntensity: 1.35 });
        disposables.push(jMat);
        if (side < 0) {
          const jug = new THREE.Mesh(jugGeo, jMat);
          jug.position.set(x, tp.y + 1.9, z);
          jug.castShadow = true;
          parent.add(jug);
        }
        const basket = new THREE.Mesh(basketGeo, basketMat);
        basket.position.set(x + 3.2, tp.y + 1.25, z + side * 2.5);
        const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
        bubble.position.set(x + 1.5, tp.y + 4.6 + (i % 3), tp.z - (halfWidth + 4.4));
        addBobber(bubble, tp.y + 4.6 + (i % 3), 0.38, 1.8, i * 0.9);
        parent.add(basket, bubble);
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'LAUNDRY RUSH', '#0284c7', '#ffffff', '#fde047');
      break;
    }

    // Eight newer worlds were previously falling through to the pirate-cove scenery.
    // Keep them explicit so each event receives its own recognisable environment.
    case 'banana_run':
    case 'doughnut_bakery':
    case 'milk_express':
    case 'panda_grove':
    case 'wizard_spire':
    case 'detective_alley':
    case 'candle_speedway':
    case 'supercar_gp': {
      const woodTex = createWeatheredWoodTexture(maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.82 });
      const accentMat = new THREE.MeshStandardMaterial({
        color: event.accentHex,
        roughness: theme === 'doughnut_bakery' ? 0.24 : 0.62,
        metalness: theme === 'supercar_gp' ? 0.48 : 0.04,
        emissive: isNight && ['wizard_spire', 'candle_speedway', 'supercar_gp'].includes(theme) ? event.accentHex : '#000000',
        emissiveIntensity: isNight ? 0.22 : 0,
      });
      const creamMat = new THREE.MeshStandardMaterial({ color: '#fff1d6', roughness: 0.42 });
      const darkMat = new THREE.MeshStandardMaterial({ color: '#273142', roughness: 0.68 });
      const boxGeo = makeRoundedBoxGeo(2.0, 2.4, 1.5, 0.18, 3);
      const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 4.2, 8);
      const sphereGeo = new THREE.SphereGeometry(0.72, 12, 10);
      const torusGeo = new THREE.TorusGeometry(0.9, 0.32, 10, 20);
      const coneGeo = new THREE.ConeGeometry(1.1, 5.0, 8);
      disposables.push(woodTex, woodMat, accentMat, creamMat, darkMat, boxGeo, poleGeo, sphereGeo, torusGeo, coneGeo);

      if (theme === 'banana_run') {
        const bananaMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.42 });
        const leafMat = new THREE.MeshStandardMaterial({ color: '#34864a', roughness: 0.84 });
        const bananaGeo = new THREE.TorusGeometry(0.9, 0.28, 9, 18, Math.PI * 1.35);
        disposables.push(bananaMat, leafMat, bananaGeo);
        for (let x = 5; x <= trackLength + 5; x += 8) {
          const p = sampleAt(x);
          for (const side of [-1, 1]) {
            const bunch = new THREE.Group();
            for (let n = 0; n < 3; n++) {
              const fruit = new THREE.Mesh(bananaGeo, bananaMat);
              fruit.rotation.set(0.25 * n, n * 0.55, 0.5 + n * 0.12);
              fruit.position.set(n * 0.38, 1.15 + n * 0.12, n * 0.18);
              bunch.add(fruit);
            }
            bunch.position.set(x, p.y + 0.15, p.z + side * (halfWidth + 3.0 + (x % 3)));
            parent.add(bunch);
            if (side < 0) addOrganicDeciduousTree(parent, x + 2, p.y, p.z - (halfWidth + 7), 0.72, woodMat, leafMat);
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'BANANA RUN', '#b7791f', '#fff8dc', '#facc15');
      } else if (theme === 'doughnut_bakery') {
        const pastelCols = ['#f472b6', '#fde047', '#38bdf8', '#c084fc', '#4ade80'];
        const icingMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.16, metalness: 0.08 });
        const spongeMat = new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.72 });
        const cherryMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.14, metalness: 0.12 });
        const globeMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde68a', emissiveIntensity: 1.4, roughness: 0.15 });
        const macGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.24, 16);
        const cake1Geo = new THREE.CylinderGeometry(2.4, 2.45, 1.65, 24);
        const cake2Geo = new THREE.CylinderGeometry(1.75, 1.8, 1.45, 24);
        const cake3Geo = new THREE.CylinderGeometry(1.12, 1.18, 1.2, 20);
        disposables.push(icingMat, spongeMat, cherryMat, globeMat, macGeo, cake1Geo, cake2Geo, cake3Geo);

        // Stacked pastel macaron lampposts with glowing warm globes along the track
        const macMats = pastelCols.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32 }));
        disposables.push(...macMats);
        for (let x = 6; x <= trackLength + 6; x += 10) {
          const p = sampleAt(x);
          const lz = p.z - (halfWidth + 2.85);
          for (let m = 0; m < 6; m++) {
            const disc = new THREE.Mesh(macGeo, macMats[m % macMats.length]);
            disc.position.set(x, p.y + 0.22 + m * 0.42, lz);
            parent.add(disc);
          }
          const globe = new THREE.Mesh(sphereGeo, globeMat);
          globe.scale.setScalar(0.68);
          globe.position.set(x, p.y + 3.05, lz);
          parent.add(globe);

          // Oversized glossy sprinkle doughnuts standing upright & grounded along the far side
          const donut = new THREE.Mesh(torusGeo, x % 20 === 6 ? icingMat : accentMat);
          donut.position.set(x + 4.5, p.y + 1.22, p.z - (halfWidth + 4.4));
          donut.rotation.y = p.yaw;
          donut.castShadow = true;
          parent.add(donut);
        }

        // Giant multi-tier celebration cakes & cherry toppers in the bakery skyline
        for (const [cx, cz] of [[24, -halfWidth - 11], [58, -halfWidth - 12.5]] as const) {
          const cp = sampleAt(cx);
          const cGrp = new THREE.Group();
          const t1 = new THREE.Mesh(cake1Geo, new THREE.MeshStandardMaterial({ color: '#ff85b3', roughness: 0.25 }));
          t1.position.y = 0.85;
          const t2 = new THREE.Mesh(cake2Geo, new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.22 }));
          t2.position.y = 2.38;
          const t3 = new THREE.Mesh(cake3Geo, creamMat);
          t3.position.y = 3.68;
          const cherry = new THREE.Mesh(sphereGeo, cherryMat);
          cherry.scale.setScalar(0.68);
          cherry.position.y = 4.65;
          disposables.push(t1.material, t2.material);
          cGrp.add(t1, t2, t3, cherry);
          cGrp.position.set(cx, cp.y, cp.z + cz);
          parent.add(cGrp);
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'DOUGHNUT DERBY', '#9d174d', '#fff7ed', '#f9a8d4');
      } else if (theme === 'milk_express') {
        for (let x = 6; x <= trackLength + 6; x += 8) {
          const p = sampleAt(x);
          for (const side of [-1, 1]) {
            const carton = new THREE.Mesh(boxGeo, creamMat);
            carton.position.set(x, p.y + 1.15, p.z + side * (halfWidth + 3.8));
            carton.rotation.y = side * 0.12;
            const cap = new THREE.Mesh(coneGeo, accentMat);
            cap.scale.set(0.32, 0.24, 0.32);
            cap.position.set(x, p.y + 2.55, carton.position.z);
            parent.add(carton, cap);
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'MILK EXPRESS', '#2563eb', '#ffffff', '#bfdbfe');
      } else if (theme === 'panda_grove') {
        const bambooMat = new THREE.MeshStandardMaterial({ color: '#4d9b54', roughness: 0.76 });
        const darkBambooMat = new THREE.MeshStandardMaterial({ color: '#285d39', roughness: 0.82 });
        const bambooGeo = new THREE.CylinderGeometry(0.16, 0.2, 5.5, 8);
        disposables.push(bambooMat, darkBambooMat, bambooGeo);
        for (let x = 4; x <= trackLength + 8; x += 5.5) {
          const p = sampleAt(x);
          const side = x % 2 ? -1 : 1;
          const stem = new THREE.Mesh(bambooGeo, bambooMat);
          stem.position.set(x, p.y + 2.7, p.z + side * (halfWidth + 5.0));
          stem.rotation.z = (x % 3) * 0.06;
          parent.add(stem);
          if (x % 3 === 0) {
            const canopy = new THREE.Mesh(sphereGeo, darkBambooMat);
            canopy.scale.set(1.6, 0.45, 0.8);
            canopy.position.set(x + 0.8, p.y + 5.1, stem.position.z);
            parent.add(canopy);
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'PANDA GROVE', '#166534', '#f0fdf4', '#86efac');
      } else if (theme === 'wizard_spire') {
        const crystalMat = new THREE.MeshStandardMaterial({ color: '#a78bfa', emissive: '#6d28d9', emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.18 });
        const spireGeo = new THREE.ConeGeometry(1.4, 11, 7);
        disposables.push(crystalMat, spireGeo);
        for (let x = 8; x <= trackLength + 8; x += 12) {
          const p = sampleAt(x);
          for (const side of [-1, 1]) {
            const spire = new THREE.Mesh(spireGeo, side < 0 ? crystalMat : accentMat);
            spire.position.set(x, p.y + 5.2, p.z + side * (halfWidth + 8.0));
            spire.rotation.z = side * 0.08;
            spire.castShadow = true;
            parent.add(spire);
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'WIZARD SPIRE', '#4c1d95', '#f5f3ff', '#c4b5fd');
      } else if (theme === 'detective_alley') {
        const lampGeo = new THREE.CylinderGeometry(0.12, 0.18, 4.4, 8);
        const lampGlow = new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#f59e0b', emissiveIntensity: 0.75, roughness: 0.3 });
        disposables.push(lampGeo, lampGlow);
        for (let x = 5; x <= trackLength + 5; x += 10) {
          const p = sampleAt(x);
          const lamp = new THREE.Mesh(lampGeo, darkMat);
          lamp.position.set(x, p.y + 2.2, p.z - (halfWidth + 5.2));
          const bulb = new THREE.Mesh(sphereGeo, lampGlow);
          bulb.scale.set(0.32, 0.24, 0.32);
          bulb.position.set(x, p.y + 4.5, lamp.position.z);
          const crate = new THREE.Mesh(boxGeo, woodMat);
          crate.scale.set(1.3, 0.7, 1.1);
          crate.position.set(x + 2, p.y + 0.8, p.z + halfWidth + 4.2);
          parent.add(lamp, bulb, crate);
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'DETECTIVE ALLEY', '#1f2937', '#f9fafb', '#fbbf24');
      } else if (theme === 'candle_speedway') {
        const candleMat = new THREE.MeshStandardMaterial({ color: '#f8e7c2', roughness: 0.62 });
        const flameMat = new THREE.MeshStandardMaterial({ color: '#ffb02e', emissive: '#ff6b00', emissiveIntensity: 1.5, roughness: 0.22 });
        const candleGeo = new THREE.CylinderGeometry(0.42, 0.48, 3.6, 12);
        const flameGeo = new THREE.ConeGeometry(0.22, 0.72, 8);
        disposables.push(candleMat, flameMat, candleGeo, flameGeo);
        for (let x = 6; x <= trackLength + 6; x += 8) {
          const p = sampleAt(x);
          for (const side of [-1, 1]) {
            const candle = new THREE.Mesh(candleGeo, candleMat);
            candle.position.set(x, p.y + 1.8, p.z + side * (halfWidth + 3.8));
            const flame = new THREE.Mesh(flameGeo, flameMat);
            flame.position.set(x, p.y + 3.95, candle.position.z);
            addFlicker(flameMat, 1.3, 0.45, x * 0.1, 5.2);
            parent.add(candle, flame);
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'CANDLE SPEEDWAY', '#7c2d12', '#fff7ed', '#fb923c');
      } else {
        const standMat = new THREE.MeshStandardMaterial({ color: '#27364a', roughness: 0.62, metalness: 0.28 });
        const roofMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.42, metalness: 0.48 });
        const ledMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 1.0, roughness: 0.22 });
        disposables.push(standMat, roofMat, ledMat);
        for (let x = 8; x <= trackLength; x += 26) {
          const p = sampleAt(x);
          addGrandstand(parent, x, p.y, p.z - (halfWidth + 12), p.yaw, 16, standMat, roofMat, ledMat);
          for (const side of [-1, 1]) {
            for (let n = 0; n < 3; n++) {
              const tyre = new THREE.Mesh(torusGeo, darkMat);
              tyre.scale.set(0.9, 0.9, 0.55);
              tyre.rotation.x = Math.PI / 2;
              tyre.position.set(x + n * 1.5, p.y + 0.45, p.z + side * (halfWidth + 3.2));
              parent.add(tyre);
            }
          }
        }
        addSignpost(16, sampleAt(16).y, sampleAt(16).z - halfWidth - 2.6, 0.3 + sampleAt(16).yaw, 'SUPERCAR GRAND PRIX', '#0f172a', '#f8fafc', '#38bdf8');
      }
      break;
    }

    case 'pirate_cove':
    default: {
      const woodTex = createWeatheredWoodTexture(maxAnisotropy);
      const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.88 });
      const sailMat = new THREE.MeshStandardMaterial({ color: '#f7efd8', roughness: 0.78, side: THREE.DoubleSide });
      const palmLeafMat = new THREE.MeshStandardMaterial({ color: '#2b8a3e', roughness: 0.72 });
      const chestMat = new THREE.MeshStandardMaterial({ color: '#6b3e22', roughness: 0.8 });
      const goldMat = new THREE.MeshStandardMaterial({ color: '#f5cb5c', roughness: 0.18, metalness: 0.88 });
      const buoyRed = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.3 });
      const buoyGeo = new THREE.SphereGeometry(0.28, 10, 8);
      const mastGeo = new THREE.CylinderGeometry(0.18, 0.26, 7.6, 10);
      const palmTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 6.2, 8);
      const frondGeo = new THREE.ConeGeometry(0.5, 2.4, 6);
      const chestGeo = makeRoundedBoxGeo(1.8, 1.1, 1.2, 0.1, 2);
      disposables.push(woodTex, woodMat, sailMat, palmLeafMat, chestMat, goldMat, buoyRed, buoyGeo, mastGeo, palmTrunkGeo, frondGeo, chestGeo);

      for (let x = 4; x <= trackLength + 4; x += 8) {
        const tp = sampleAt(x);
        for (const side of [-1, 1]) {
          const b = new THREE.Mesh(buoyGeo, buoyRed);
          b.position.set(x, tp.y + 0.16, tp.z + side * (halfWidth - 0.25));
          addBobber(b, tp.y + 0.16, 0.05, 3.0, x + side);
          parent.add(b);
        }
      }
      for (let i = 0; i < 10; i++) {
        const x = 6 + i * 9.0;
        const tp = sampleAt(x);
        const z = tp.z - (halfWidth + 5.2);
        const palm = new THREE.Mesh(palmTrunkGeo, woodMat);
        palm.position.set(x, tp.y + 3.0, z);
        palm.rotation.z = -0.12;
        parent.add(palm);
        for (let f = 0; f < 5; f++) {
          const fr = new THREE.Mesh(frondGeo, palmLeafMat);
          fr.position.set(x + 0.35, tp.y + 6.0, z);
          fr.rotation.set(0.9, (f / 5) * Math.PI * 2, 0.35);
          parent.add(fr);
        }
        if (i % 2 === 0) {
          const chest = new THREE.Mesh(chestGeo, chestMat);
          chest.position.set(x + 2.5, tp.y + 0.55, tp.z - (halfWidth + 2.8));
          const trim = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), goldMat);
          trim.position.set(x + 2.5, tp.y + 1.15, tp.z - (halfWidth + 2.8));
          disposables.push(trim.geometry);
          parent.add(chest, trim);
        } else {
          const mast = new THREE.Mesh(mastGeo, woodMat);
          mast.position.set(x, tp.y + 3.8, z - 4.5);
          const yard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 3.6), sailMat);
          yard.position.set(x, tp.y + 5.1, z - 4.5);
          disposables.push(yard.geometry);
          parent.add(mast, yard);
        }
      }
      const s16 = sampleAt(16);
      addSignpost(16, s16.y, s16.z - halfWidth - 2.6, 0.3 + s16.yaw, 'PIRATE COVE', '#4a2c16', '#ffe9a8', '#f5cb5c');
      break;
    }
  }

  void addEvergreenTree;
  void createAuroraMaterial;
  void createBannerPatternTexture;
  void createCheckerTexture;
  void createShingleRoofTexture;
  void addAurora;
  void resolvedTier;
}
