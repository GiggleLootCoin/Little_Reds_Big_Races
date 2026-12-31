import * as THREE from 'three';
import { createBibTexture, createClothTexturePair, createStripeTexture, createWeatheredWoodTexture, createWoodNormalTexture } from '../textures';

export interface RacerRig {
  root: THREE.Group;
  body: THREE.Group;
  head?: THREE.Group;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  rearLeftLeg?: THREE.Object3D;
  rearRightLeg?: THREE.Object3D;
  tail?: THREE.Object3D;
  scarfTail?: THREE.Object3D;
  wheels?: THREE.Object3D[];
  puffOrbs?: THREE.Object3D[];
  propellers?: THREE.Object3D[];
  glintHalo?: THREE.Object3D;
  wakeRing?: THREE.Object3D;
  popParts?: THREE.Object3D[];
  contactShadow: THREE.Mesh;
  labelAnchorY: number;
  baseScale: number;
  phaseOffset: number;
}

export type RigParts = Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'>;

const geoCache = new Map<string, THREE.BufferGeometry>();

export function cachedGeo<T extends THREE.BufferGeometry>(key: string, build: () => T): T {
  const existing = geoCache.get(key);
  if (existing) return existing as T;
  const g = build();
  g.userData.sharedAsset = true;
  geoCache.set(key, g);
  return g;
}

/** Smooth high-craft sphere for curved sculpted racer bodies and heads */
export function getSphereGeo(r: number, ws = 18, hs = 14): THREE.SphereGeometry {
  const cws = Math.min(Math.max(8, ws), 28);
  const chs = Math.min(Math.max(6, hs), 20);
  return cachedGeo(`sph:${r.toFixed(3)}:${cws}:${chs}`, () => new THREE.SphereGeometry(r, cws, chs));
}

/** Standard box for flat planes or structural cores */
export function getBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  return cachedGeo(`box:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`, () => new THREE.BoxGeometry(w, h, d));
}

/** Rounded & beveled box - eliminates sharp blocky edges */
export function getRoundedBoxGeo(
  w: number,
  h: number,
  d: number,
  radius = 0.05,
  curveSegments = 2
): THREE.BufferGeometry {
  const r = Math.min(radius, w * 0.45, h * 0.45, d * 0.45);
  const segs = Math.min(Math.max(1, curveSegments), 3);
  const key = `rbox:${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}:${r.toFixed(3)}:${segs}`;
  return cachedGeo(key, () => {
    const hw = Math.max(0.01, w * 0.5 - r);
    const hh = Math.max(0.01, h * 0.5 - r);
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
      depth: Math.max(0.01, d - r * 2),
      bevelEnabled: true,
      bevelThickness: r,
      bevelSize: r,
      bevelSegments: segs,
      curveSegments: segs * 2,
    });
    geo.center();
    geo.computeVertexNormals();
    return geo;
  });
}

/** Smooth cylinder for wheels, necks, crowns, and props */
export function getCylGeo(rt: number, rb: number, h: number, seg = 18): THREE.CylinderGeometry {
  const cseg = Math.min(Math.max(6, seg), 24);
  return cachedGeo(
    `cyl:${rt.toFixed(3)}:${rb.toFixed(3)}:${h.toFixed(3)}:${cseg}`,
    () => new THREE.CylinderGeometry(rt, rb, h, cseg)
  );
}

/** Smooth cone for horns, ears, spikes, and hats */
export function getConeGeo(r: number, h: number, seg = 16): THREE.ConeGeometry {
  const cseg = Math.min(Math.max(6, seg), 20);
  return cachedGeo(`cone:${r.toFixed(3)}:${h.toFixed(3)}:${cseg}`, () => new THREE.ConeGeometry(r, h, cseg));
}

/** Silky smooth torus for doughnuts, tires, goggle rims, and rings */
export function getTorusGeo(r: number, tube: number, rs = 12, ts = 22, arc = Math.PI * 2): THREE.TorusGeometry {
  const crs = Math.min(Math.max(6, rs), 14);
  const cts = Math.min(Math.max(10, ts), 28);
  return cachedGeo(
    `tor:${r.toFixed(3)}:${tube.toFixed(3)}:${crs}:${cts}:${arc.toFixed(3)}`,
    () => new THREE.TorusGeometry(r, tube, crs, cts, arc)
  );
}

const matCache = new Map<string, THREE.Material>();

function cachedMat<T extends THREE.Material>(key: string, build: () => T): T {
  const existing = matCache.get(key);
  if (existing) return existing as T;
  const m = build();
  m.userData.sharedAsset = true;
  matCache.set(key, m);
  return m;
}

function colorKey(color: THREE.ColorRepresentation): string {
  return new THREE.Color(color).getHexString();
}

/**
 * Unified High-Speed PBR Material: uses fast single-shader MeshStandardMaterial
 * with crisp calibrated envMapIntensity for silky 60fps mobile & desktop rendering.
 */
export function makeMat(
  color: THREE.ColorRepresentation,
  roughness = 0.45,
  metalness = 0.08,
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>
): THREE.MeshStandardMaterial {
  const isMetallic = metalness > 0.4;
  const isGlossy = roughness < 0.4;

  if (!extra) {
    return cachedMat(
      `std:${colorKey(color)}:${roughness.toFixed(2)}:${metalness.toFixed(2)}`,
      () =>
        new THREE.MeshStandardMaterial({
          color,
          roughness: isGlossy ? Math.max(0.08, roughness) : roughness,
          metalness,
          envMapIntensity: isMetallic ? 1.85 : isGlossy ? 1.45 : 1.08,
        })
    );
  }

  const hasPhys = extra.clearcoat !== undefined || extra.sheen !== undefined || extra.reflectivity !== undefined || extra.iridescence !== undefined;
  if (hasPhys) {
    return new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness,
      envMapIntensity: isMetallic ? 1.9 : isGlossy ? 1.65 : 1.25,
      ...extra,
    });
  }
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    envMapIntensity: isMetallic ? 1.85 : isGlossy ? 1.48 : 1.18,
    ...extra,
  });
}

let cachedFlakeTex: THREE.CanvasTexture | null = null;
function getMetallicFlakeRoughnessMap(): THREE.CanvasTexture {
  if (cachedFlakeTex) return cachedFlakeTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d2d2d';
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 1400; i++) {
      const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const rx = (s - Math.floor(s)) * size;
      const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const ry = (s2 - Math.floor(s2)) * size;
      const bright = i % 3 === 0 ? 115 : i % 2 === 0 ? 64 : 26;
      ctx.fillStyle = `rgb(${bright},${bright},${bright})`;
      ctx.fillRect(rx, ry, 1.5, 1.5);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.sharedAsset = true;
  cachedFlakeTex = tex;
  return tex;
}

let cachedTireTreadTex: THREE.CanvasTexture | null = null;
function getTireTreadBumpMap(): THREE.CanvasTexture {
  if (cachedTireTreadTex) return cachedTireTreadTex;
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#242424';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d8d8d8';
    ctx.lineWidth = 5;
    for (let y = -16; y < h + 24; y += 14) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w * 0.5, y + 10);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#141414';
    ctx.fillRect(w * 0.46, 0, w * 0.08, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.NoColorSpace;
  tex.userData.sharedAsset = true;
  cachedTireTreadTex = tex;
  return tex;
}

/** High-gloss metallic car paint with single-pass clearcoat specular reflection */
export function makeCarPaintMat(color: THREE.ColorRepresentation, flakeHex = '#ffffff'): THREE.MeshStandardMaterial {
  void flakeHex;
  return cachedMat(
    `paint:${colorKey(color)}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.16,
        roughnessMap: getMetallicFlakeRoughnessMap(),
        metalness: 0.54,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        envMapIntensity: 2.1,
      })
  );
}

/** Iridescent pearlescent coat for unicorns & fantasy racers (single-pass, no transmission overhead) */
export function makePearlMat(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  return cachedMat(
    `pearl:${colorKey(color)}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
        iridescence: 0.85,
        iridescenceIOR: 1.42,
        envMapIntensity: 1.65,
      })
  );
}

/** Glossy confectionery icing/glaze sheen for doughnuts, cupcakes & fruit racers */
export function makeGlazeMat(color: THREE.ColorRepresentation): THREE.MeshStandardMaterial {
  return cachedMat(
    `glaze:${colorKey(color)}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.14,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        envMapIntensity: 1.55,
      })
  );
}

/** Woven geometric desert tapestry texture for donkey, camel & horse saddle blankets */
export function makeTapestryMat(primaryHex: string, trimHex: string): THREE.MeshStandardMaterial {
  return cachedMat(`tapestry:${primaryHex}:${trimHex}`, () => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = primaryHex;
      ctx.fillRect(0, 0, 128, 128);
      // Striped bands
      const bandColors = ['#facc15', '#38bdf8', '#fb7185', '#ffffff', trimHex];
      for (let y = 0; y < 128; y += 22) {
        ctx.fillStyle = bandColors[(y / 22) % bandColors.length];
        ctx.fillRect(0, y, 128, 6);
      }
      // Woven diamond motifs
      ctx.fillStyle = '#fef08a';
      for (let y = 12; y < 128; y += 22) {
        for (let x = 8; x < 128; x += 24) {
          ctx.beginPath();
          ctx.moveTo(x, y - 6);
          ctx.lineTo(x + 8, y);
          ctx.lineTo(x, y + 6);
          ctx.lineTo(x - 8, y);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.88,
      metalness: 0.02,
      envMapIntensity: 0.9,
    });
  });
}

/** Crisp mirror chrome with fast high-intensity environment reflections */
export function makeChromeMat(): THREE.MeshStandardMaterial {
  return cachedMat(
    'chrome:v3',
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f8fafc',
        roughness: 0.09,
        metalness: 0.96,
        envMapIntensity: 2.25,
      })
  );
}

/** Polished gold / brass championship finish */
export function makeGoldMat(color = '#f5c242'): THREE.MeshStandardMaterial {
  return cachedMat(
    `gold:${colorKey(color)}`,
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.16,
        metalness: 0.92,
        envMapIntensity: 2.1,
      })
  );
}

/** Tactile treaded rubber with chevron grip bump relief */
export function makeTireRubberMat(): THREE.MeshStandardMaterial {
  return cachedMat(
    'tire:rubber:v2',
    () =>
      new THREE.MeshStandardMaterial({
        color: '#181b22',
        bumpMap: getTireTreadBumpMap(),
        bumpScale: 0.045,
        roughness: 0.84,
        metalness: 0.04,
        envMapIntensity: 0.92,
      })
  );
}

/** Realistic textured wood finish with grain normal map */
export function makeWoodMat(color = '#784421'): THREE.MeshStandardMaterial {
  return cachedMat(`wood:${colorKey(color)}`, () => {
    const woodTex = createWeatheredWoodTexture(4);
    const woodNorm = createWoodNormalTexture(4);
    woodTex.userData.sharedAsset = true;
    woodNorm.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({
      map: woodTex,
      normalMap: woodNorm,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color,
      roughness: 0.72,
      metalness: 0.02,
    });
  });
}

/** Rich velvety fur / organic felt with crisp normal relief and warm specular response */
export function makeFurMat(baseHex: string, sheenHex = '#fff5e6', roughness = 0.68): THREE.MeshStandardMaterial {
  return cachedMat(`fur:${colorKey(baseHex)}:${colorKey(sheenHex)}:${roughness.toFixed(2)}`, () => {
    const set = createClothTexturePair(baseHex, baseHex, sheenHex, 4, 'felt');
    set.map.userData.sharedAsset = true;
    set.normalMap.userData.sharedAsset = true;
    set.roughnessMap.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({
      map: set.map,
      normalMap: set.normalMap,
      normalScale: new THREE.Vector2(0.75, 0.75),
      roughnessMap: set.roughnessMap,
      roughness: Math.min(roughness, 0.74),
      metalness: 0.04,
      envMapIntensity: 1.42,
    });
  });
}

/** Crisp glossy eye material */
export function makeEyeMat(colorHex = '#101218'): THREE.MeshStandardMaterial {
  return cachedMat(
    `eye:${colorKey(colorHex)}`,
    () =>
      new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.04,
        metalness: 0.14,
        envMapIntensity: 2.2,
      })
  );
}

/** Expressive Pixar-style sculpted eye: sclera, vibrant iris, dark pupil, bright specular catchlight & warm eyelid */
export function addEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius = 0.068,
  irisHex = '#111622'
): void {
  const sclera = new THREE.Mesh(getSphereGeo(radius * 1.15, 16, 12), makeMat('#ffffff', 0.05, 0.02));
  sclera.position.set(x, y, z);
  parent.add(sclera);

  const iris = new THREE.Mesh(getSphereGeo(radius * 0.76, 14, 10), makeEyeMat(irisHex));
  iris.position.set(x + radius * 0.56, y + radius * 0.02, z);
  iris.scale.set(0.58, 1.02, 1.02);
  parent.add(iris);

  const pupil = new THREE.Mesh(getSphereGeo(radius * 0.44, 12, 8), makeEyeMat('#090b10'));
  pupil.position.set(x + radius * 0.76, y + radius * 0.01, z);
  pupil.scale.set(0.42, 0.96, 0.96);
  parent.add(pupil);

  const catchlightMat = cachedMat('eye_catchlight', () => new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.85,
    roughness: 0.04,
  }));
  const glint = new THREE.Mesh(getSphereGeo(radius * 0.22, 8, 6), catchlightMat);
  glint.position.set(x + radius * 0.82, y + radius * 0.34, z + (z >= 0 ? radius * 0.22 : -radius * 0.22));
  parent.add(glint);
}

export function addEyePair(
  parent: THREE.Object3D,
  x: number,
  y: number,
  zOffset: number,
  radius = 0.068,
  irisHex = '#111622'
): void {
  addEye(parent, x, y, zOffset, radius, irisHex);
  addEye(parent, x, y, -zOffset, radius, irisHex);
}

export function addSmileMouth(parent: THREE.Object3D, x: number, y: number, z = 0, radius = 0.11, color = '#241418'): void {
  const mouth = new THREE.Mesh(
    getTorusGeo(radius, radius * 0.18, 6, 12, Math.PI * 0.8),
    makeMat(color, 0.45, 0)
  );
  mouth.position.set(x, y, z);
  mouth.rotation.set(0, Math.PI * 0.5, Math.PI * 1.1);
  parent.add(mouth);
}

export function addBibPlate(
  parent: THREE.Object3D,
  bibNum: number,
  primary: string,
  x: number,
  y: number,
  zDist: number,
  width = 0.36,
  height = 0.26
): void {
  const mat = cachedMat(`bibmat:${bibNum}:${colorKey(primary)}`, () => {
    const tex = createBibTexture(bibNum, primary, '#fff8e8');
    tex.userData.sharedAsset = true;
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.36,
      metalness: 0.06,
      envMapIntensity: 1.15,
    });
  });
  const geo = cachedGeo(`bib:${width.toFixed(2)}:${height.toFixed(2)}`, () => new THREE.PlaneGeometry(width, height));

  const right = new THREE.Mesh(geo, mat);
  right.position.set(x, y, zDist);
  parent.add(right);

  const left = new THREE.Mesh(geo, mat);
  left.position.set(x, y, -zDist);
  left.rotation.y = Math.PI;
  parent.add(left);
}

export function addStripeBand(parent: THREE.Object3D, primary: string, secondary: string, rTop: number, rBot: number, h: number, y: number): void {
  const tex = createStripeTexture(primary, secondary, 2, 3);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 });
  const mesh = new THREE.Mesh(getCylGeo(rTop, rBot, h, 20), mat);
  mesh.position.y = y;
  parent.add(mesh);
}

/**
 * High-end 3D racing wheel:
 * - Contoured treaded rubber tire with rounded sidewalls
 * - Deep-dish alloy rim with 5 sculpted spokes
 * - Cross-drilled vented brake rotor disc inside
 * - Red racing brake caliper with gold hub & chrome lug nuts
 */
export function addWheel(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  width: number,
  rimHex = '#e2e8f0'
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const isLeft = z > 0;
  const wheelFacing = isLeft ? 1 : -1;

  // Compact 3-mesh silhouette for small skate / skateboard / shopping-cart wheels
  if (radius < 0.16) {
    const tire = new THREE.Mesh(
      getCylGeo(radius, radius, width, 12),
      makeMat(rimHex, 0.25, 0.35)
    );
    tire.rotation.x = Math.PI * 0.5;
    g.add(tire);

    const core = new THREE.Mesh(
      getCylGeo(radius * 0.58, radius * 0.58, width * 1.06, 10),
      makeMat('#334155', 0.3, 0.8)
    );
    core.rotation.x = Math.PI * 0.5;
    g.add(core);

    const hub = new THREE.Mesh(
      getCylGeo(radius * 0.28, radius * 0.28, width * 1.16, 8),
      makeGoldMat('#fbbf24')
    );
    hub.rotation.x = Math.PI * 0.5;
    g.add(hub);

    parent.add(g);
    return g;
  }

  // 1. Contoured Tire with rounded sidewall & tread surface
  const tire = new THREE.Mesh(
    getCylGeo(radius, radius, width, 16),
    makeTireRubberMat()
  );
  tire.rotation.x = Math.PI * 0.5;
  g.add(tire);

  // Outer tire shoulder bead
  const bead = new THREE.Mesh(
    getTorusGeo(radius * 0.94, width * 0.36, 6, 16),
    makeTireRubberMat()
  );
  bead.rotation.y = Math.PI * 0.5;
  g.add(bead);

  // 2. Alloy Wheel Rim
  const rimOuter = new THREE.Mesh(
    getTorusGeo(radius * 0.62, radius * 0.08, 6, 16),
    makeMat(rimHex, 0.22, 0.85)
  );
  rimOuter.rotation.y = Math.PI * 0.5;
  rimOuter.position.z = wheelFacing * (width * 0.38);
  g.add(rimOuter);

  const rimBarrel = new THREE.Mesh(
    getCylGeo(radius * 0.62, radius * 0.62, width * 0.94, 14),
    makeMat('#2d3748', 0.35, 0.8)
  );
  rimBarrel.rotation.x = Math.PI * 0.5;
  g.add(rimBarrel);

  // 3. Five Sculpted Alloy Wheel Spokes
  const spokeCount = 5;
  const spokeGeo = getBoxGeo(radius * 0.54, radius * 0.11, width * 0.16);
  const spokeMat = makeMat(rimHex, 0.2, 0.88);
  for (let s = 0; s < spokeCount; s++) {
    const ang = (s / spokeCount) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, spokeMat);
    spoke.position.set(Math.cos(ang) * (radius * 0.32), Math.sin(ang) * (radius * 0.32), wheelFacing * (width * 0.36));
    spoke.rotation.z = ang;
    g.add(spoke);
  }

  // 4. Cross-drilled vented brake rotor disc inside wheel
  const rotor = new THREE.Mesh(
    getCylGeo(radius * 0.52, radius * 0.52, width * 0.14, 12),
    makeMat('#94a3b8', 0.28, 0.92)
  );
  rotor.rotation.x = Math.PI * 0.5;
  rotor.position.z = wheelFacing * (width * 0.05);
  g.add(rotor);

  // 5. Brembo-style red performance brake caliper
  const caliper = new THREE.Mesh(
    getBoxGeo(radius * 0.28, radius * 0.42, width * 0.34),
    makeMat('#dc2626', 0.28, 0.15)
  );
  caliper.position.set(0, radius * 0.36, wheelFacing * (width * 0.12));
  g.add(caliper);

  // 6. Chrome center hub cap & gold lug nuts
  const hub = new THREE.Mesh(
    getCylGeo(radius * 0.18, radius * 0.2, width * 0.4, 10),
    makeGoldMat('#fbbf24')
  );
  hub.rotation.x = Math.PI * 0.5;
  hub.position.z = wheelFacing * (width * 0.4);
  g.add(hub);

  parent.add(g);
  return g;
}

export function attachPuffSmoke(parent: THREE.Object3D, startX: number, startY: number, colorHex = '#e8eef5', count = 3): THREE.Object3D[] {
  const orbs: THREE.Object3D[] = [];
  const mat = makeMat(colorHex, 0.92, 0, { transparent: true, opacity: 0.78 });
  for (let i = 0; i < count; i++) {
    const orb = new THREE.Mesh(getSphereGeo(0.12 + i * 0.03, 16, 12), mat);
    orb.position.set(startX - i * 0.14, startY + i * 0.22, 0);
    orb.userData.baseX = startX;
    orb.userData.baseY = startY;
    parent.add(orb);
    orbs.push(orb);
  }
  return orbs;
}

export function attachWakeRing(parent: THREE.Object3D, radius = 0.86): THREE.Mesh {
  const ring = new THREE.Mesh(
    getTorusGeo(radius, 0.07, 12, 28),
    makeMat('#e0f7ff', 0.18, 0.08, { transparent: true, opacity: 0.65 })
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.04;
  parent.add(ring);
  return ring;
}

export function addContactShadow(root: THREE.Group, tex: THREE.Texture, width: number, depth: number): THREE.Mesh {
  const geo = cachedGeo(`shd:${width.toFixed(2)}:${depth.toFixed(2)}`, () => new THREE.PlaneGeometry(width, depth));
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = 0.022;
  root.add(mesh);
  return mesh;
}

export function enableShadows(obj: THREE.Object3D, cast: boolean): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = false;
    }
  });
}

/** Sculpted anatomical limb with articulated knee/elbow joint, shank taper, and contoured foot */
export function makeLimbPivot(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radiusTop: number,
  radiusBot: number,
  length: number,
  colorHex: string,
  shoeHex?: string
): THREE.Group {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, z);

  // Upper thigh / arm
  const upperLen = length * 0.54;
  const upper = new THREE.Mesh(
    getCylGeo(radiusTop, (radiusTop + radiusBot) * 0.5, upperLen, 9),
    makeMat(colorHex, 0.65, 0.04)
  );
  upper.position.y = -upperLen * 0.5;
  pivot.add(upper);

  // Knee / elbow joint sphere
  const joint = new THREE.Mesh(
    getSphereGeo(radiusTop * 0.95, 8, 6),
    makeMat(colorHex, 0.62, 0.04)
  );
  joint.position.y = -upperLen;
  pivot.add(joint);

  // Lower shank / forearm
  const lowerLen = length * 0.52;
  const lower = new THREE.Mesh(
    getCylGeo((radiusTop + radiusBot) * 0.48, radiusBot, lowerLen, 9),
    makeMat(colorHex, 0.65, 0.04)
  );
  lower.position.y = -upperLen - lowerLen * 0.5;
  pivot.add(lower);

  // Contoured shoe or paw with rounded sole
  if (shoeHex) {
    const foot = new THREE.Mesh(
      getRoundedBoxGeo(radiusBot * 2.8, radiusBot * 1.25, radiusBot * 1.85, radiusBot * 0.4, 1),
      makeMat(shoeHex, 0.38, 0.12)
    );
    foot.position.set(radiusBot * 0.52, -length + radiusBot * 0.45, 0);
    pivot.add(foot);
  }

  parent.add(pivot);
  return pivot;
}
