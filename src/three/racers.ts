import * as THREE from 'three';
import type { RaceThemeId } from '../types/race';
import {
  createBibTexture,
  createClothTexturePair,
  createGiftWrapTexture,
  createKnitTexturePair,
  createPlaidTexture,
  createPlushFeatherTexturePair,
  createSouthwestBlanketTexturePair,
  createStripeTexture,
  type ClothStyle,
} from './textures';
import { getPineBoughTexture, getPineFrondWhorlGeo } from './foliage';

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
  glintHalo?: THREE.Object3D;
  wakeRing?: THREE.Object3D;
  contactShadow: THREE.Mesh;
  labelAnchorY: number;
  baseScale: number;
  phaseOffset: number;
}

type RigParts = Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'>;

function makeMat(
  color: THREE.ColorRepresentation,
  roughness = 0.62,
  metalness = 0.05,
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>
): THREE.MeshPhysicalMaterial {
  const surfaceFinish: THREE.MeshPhysicalMaterialParameters = {
    clearcoat: roughness < 0.34 ? 0.72 : roughness < 0.58 ? 0.38 : 0.14,
    clearcoatRoughness: roughness < 0.34 ? 0.12 : 0.24,
    envMapIntensity: metalness > 0.25 ? 1.78 : 1.28,
  };
  return new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...surfaceFinish, ...extra });
}

/** Tactile handcrafted stitched-cloth/felt material backed by baked albedo, tangent normal, and roughness maps */
function makeClothMat(
  baseHex: string,
  stitchHex = '#fff5e4',
  style: ClothStyle = 'felt',
  roughness = 0.86,
  accentHex?: string
): THREE.MeshPhysicalMaterial {
  const set = createClothTexturePair(baseHex, accentHex ?? baseHex, stitchHex, 4, style);
  return new THREE.MeshPhysicalMaterial({
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.58, 0.58),
    roughnessMap: set.roughnessMap,
    roughness,
    metalness: 0.03,
    sheen: 1.0,
    sheenRoughness: 0.58,
    sheenColor: new THREE.Color('#fff9f0'),
    envMapIntensity: 1.16,
  });
}

/** Chunky cable-knit sweater/scarf fabric with baked V-stitch normal relief */
function makeKnitMat(primaryHex: string, secondaryHex: string): THREE.MeshPhysicalMaterial {
  const set = createKnitTexturePair(primaryHex, secondaryHex, 4);
  return new THREE.MeshPhysicalMaterial({
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: set.roughnessMap,
    roughness: 0.9,
    metalness: 0.0,
    sheen: 0.95,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#fff8f0'),
    envMapIntensity: 0.94,
  });
}

/** Layered plumage material for ducks, turkeys & winged racers */
function makeFeatherMat(baseHex: string, tipHex: string, stitchHex = '#fff3df'): THREE.MeshPhysicalMaterial {
  const set = createPlushFeatherTexturePair(baseHex, tipHex, stitchHex, 4);
  return new THREE.MeshPhysicalMaterial({
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.72, 0.72),
    roughnessMap: set.roughnessMap,
    roughness: 0.74,
    metalness: 0.04,
    sheen: 0.92,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(tipHex),
    iridescence: 0.16,
    iridescenceIOR: 1.32,
    envMapIntensity: 1.15,
  });
}

/** Realistic dense animal fur material with directional sheen & warm micro-relief */
function makeAnimalFurMat(baseHex: string, sheenHex = '#fff5e6', roughness = 0.92): THREE.MeshPhysicalMaterial {
  const set = createClothTexturePair(baseHex, baseHex, sheenHex, 6, 'felt');
  return new THREE.MeshPhysicalMaterial({
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.86, 0.86),
    roughnessMap: set.roughnessMap,
    roughness,
    metalness: 0.0,
    sheen: 1.0,
    sheenRoughness: 0.64,
    sheenColor: new THREE.Color(sheenHex),
    envMapIntensity: 1.14,
  });
}

/** Realistic semi-gloss keratin material for bills, beaks, hooves, claws, and antlers */
function makeKeratinMat(colorHex: string, roughness = 0.34, clearcoat = 0.52): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness,
    metalness: 0.04,
    clearcoat,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.32,
  });
}

/** Lifelike glossy corneal eye material with crisp sky/environment reflections */
function makeEyeMat(colorHex = '#101218'): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    roughness: 0.05,
    metalness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
  });
}

const _featherBladeCache = new Map<string, THREE.ExtrudeGeometry>();
/** Reusable cached beveled feather-blade geometry for layered wings and tail fans */
function createFeatherBladeGeo(length: number, width: number, thickness = 0.025): THREE.ExtrudeGeometry {
  const key = `${length.toFixed(3)}:${width.toFixed(3)}:${thickness.toFixed(3)}`;
  const cached = _featherBladeCache.get(key);
  if (cached) return cached;
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(width * 0.62, length * 0.3, width * 0.44, length * 0.76);
  s.quadraticCurveTo(width * 0.14, length * 0.98, 0, length);
  s.quadraticCurveTo(-width * 0.14, length * 0.98, -width * 0.44, length * 0.76);
  s.quadraticCurveTo(-width * 0.62, length * 0.3, 0, 0);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: width * 0.04,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -thickness * 0.5);
  geo.computeVertexNormals();
  geo.userData.sharedAsset = true;
  _featherBladeCache.set(key, geo);
  return geo;
}

const _webbedFootCache = new Map<string, THREE.ExtrudeGeometry>();
/** Reusable cached 3-toed webbed aquatic foot geometry for ducks and penguins */
function createWebbedFootGeo(length = 0.3, width = 0.24): THREE.ExtrudeGeometry {
  const key = `${length.toFixed(3)}:${width.toFixed(3)}`;
  const cached = _webbedFootCache.get(key);
  if (cached) return cached;
  const s = new THREE.Shape();
  s.moveTo(-width * 0.16, 0);
  s.lineTo(-width * 0.52, length * 0.78);
  s.quadraticCurveTo(-width * 0.28, length * 0.68, -width * 0.16, length * 0.94);
  s.quadraticCurveTo(0, length * 0.84, 0, length);
  s.quadraticCurveTo(0, length * 0.84, width * 0.16, length * 0.94);
  s.quadraticCurveTo(width * 0.28, length * 0.68, width * 0.52, length * 0.78);
  s.lineTo(width * 0.16, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.026,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  geo.userData.sharedAsset = true;
  _webbedFootCache.set(key, geo);
  return geo;
}

const _cuppedEarCache = new Map<string, THREE.LatheGeometry>();
/** Reusable cached sculpted equine/reindeer/bear cupped outer ear shell */
function createCuppedEarGeo(height = 0.22, width = 0.085): THREE.LatheGeometry {
  const key = `${height.toFixed(3)}:${width.toFixed(3)}`;
  const cached = _cuppedEarCache.get(key);
  if (cached) return cached;
  const pts = [
    new THREE.Vector2(0.015, 0),
    new THREE.Vector2(width * 0.62, height * 0.14),
    new THREE.Vector2(width * 0.74, height * 0.42),
    new THREE.Vector2(width * 0.46, height * 0.78),
    new THREE.Vector2(0.008, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 10, -Math.PI * 0.15, Math.PI * 1.3);
  geo.scale(0.68, 1.0, 1.0);
  geo.computeVertexNormals();
  geo.userData.sharedAsset = true;
  _cuppedEarCache.set(key, geo);
  return geo;
}

/** Shared anatomical eye assembly (socket rim, glossy cornea, bright highlight glint) */
function addLifelikeEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  irisHex = '#141316',
  lidHex?: string
): void {
  const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), makeEyeMat(irisHex));
  eye.position.set(x, y, z);
  parent.add(eye);
  const glint = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.34, 6, 6),
    makeMat('#ffffff', 0.05, 0.0, { clearcoat: 1.0 })
  );
  glint.position.set(x + radius * 0.68, y + radius * 0.34, z + (z >= 0 ? radius * 0.16 : -radius * 0.16));
  parent.add(glint);
  if (lidHex) {
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.04, radius * 0.22, 6, 12, Math.PI * 1.15),
      makeAnimalFurMat(lidHex, '#fff4e4', 0.9)
    );
    lid.position.set(x + radius * 0.12, y + radius * 0.14, z);
    lid.rotation.set(0, z >= 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0.2);
    parent.add(lid);
  }
}

/** Southwest geometric woven blanket material with normal map */
function makeSwBlanketMat(primaryHex: string, secondaryHex: string): THREE.MeshPhysicalMaterial {
  const set = createSouthwestBlanketTexturePair(primaryHex, secondaryHex, 4);
  return new THREE.MeshPhysicalMaterial({
    map: set.map,
    normalMap: set.normalMap,
    normalScale: new THREE.Vector2(0.65, 0.65),
    roughnessMap: set.roughnessMap,
    roughness: 0.88,
    metalness: 0.02,
    sheen: 0.88,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color('#fff5e2'),
  });
}

function addBibBadge(
  parent: THREE.Object3D,
  num: number,
  borderHex: string,
  x: number,
  y: number,
  z = 0,
  rotY = Math.PI / 2,
  size = 0.34,
  rotX = 0
): void {
  const tex = createBibTexture(num, borderHex);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.08 });
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  badge.position.set(x, y, z);
  badge.rotation.order = 'YXZ';
  badge.rotation.y = rotY;
  badge.rotation.x = rotX;
  parent.add(badge);
}

function enableShadows(group: THREE.Object3D, cast: boolean): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = cast;
    }
  });
}

function makeRoundedBoxGeo(w: number, h: number, d: number, r = 0.06, segs = 5): THREE.ExtrudeGeometry {
  const smoothSegs = Math.max(5, segs);
  const cr = Math.min(r, w * 0.25, h * 0.25, d * 0.35);
  const hw = Math.max(0.01, w * 0.5 - cr);
  const hh = Math.max(0.01, h * 0.5 - cr);
  const cornerR = cr * 0.55;
  const s = new THREE.Shape();
  s.moveTo(-hw + cornerR, -hh);
  s.lineTo(hw - cornerR, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cornerR);
  s.lineTo(hw, hh - cornerR);
  s.quadraticCurveTo(hw, hh, hw - cornerR, hh);
  s.lineTo(-hw + cornerR, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cornerR);
  s.lineTo(-hw, -hh + cornerR);
  s.quadraticCurveTo(-hw, -hh, -hw + cornerR, -hh);
  s.closePath();
  const depth = Math.max(0.01, d - cr * 2);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: cr,
    bevelSize: cr,
    bevelSegments: smoothSegs,
    curveSegments: smoothSegs * 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  geo.computeVertexNormals();
  return geo;
}

function addContactShadow(
  parent: THREE.Group,
  shadowTex: THREE.CanvasTexture,
  sizeX: number,
  sizeZ: number
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.46,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sizeX, sizeZ), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  parent.add(mesh);
  return mesh;
}

// =========================================================================
// AAA Sculpted Anatomy Helpers (Cached Shared Geometries -> Zero GC Bloat)
// =========================================================================

type HandStyle = 'human' | 'gloved' | 'icing' | 'twig';
type FaceExpression = 'joyful' | 'determined' | 'excited' | 'cheerful';

let _handGeoCache: {
  palm: THREE.BufferGeometry;
  heel: THREE.BufferGeometry;
  fingerSeg: THREE.BufferGeometry;
  fingerTip: THREE.BufferGeometry;
  nail: THREE.BufferGeometry;
  knuckleRidge: THREE.BufferGeometry;
  twigSeg: THREE.BufferGeometry;
  earOuter: THREE.BufferGeometry;
  earInner: THREE.BufferGeometry;
  sclera: THREE.BufferGeometry;
  iris: THREE.BufferGeometry;
  pupil: THREE.BufferGeometry;
  glintBig: THREE.BufferGeometry;
  glintSmall: THREE.BufferGeometry;
  eyelid: THREE.BufferGeometry;
} | null = null;

function getSharedAnatomyGeos() {
  if (!_handGeoCache) {
    const palm = new THREE.SphereGeometry(0.068, 16, 12);
    palm.scale(0.68, 1.05, 0.96);
    const heel = new THREE.SphereGeometry(0.046, 12, 10);
    heel.scale(0.75, 0.85, 0.92);
    const fingerSeg = new THREE.CapsuleGeometry(0.0175, 0.048, 6, 10);
    const fingerTip = new THREE.SphereGeometry(0.0175, 10, 8);
    const nail = new THREE.SphereGeometry(0.013, 8, 6);
    nail.scale(0.35, 0.95, 0.82);
    const knuckleRidge = new THREE.CapsuleGeometry(0.0085, 0.036, 4, 8);
    const twigSeg = new THREE.CylinderGeometry(0.011, 0.018, 0.088, 7);
    const earOuter = new THREE.SphereGeometry(0.072, 14, 12);
    earOuter.scale(0.45, 1.08, 0.72);
    const earInner = new THREE.SphereGeometry(0.042, 10, 8);
    earInner.scale(0.32, 0.82, 0.56);
    const sclera = new THREE.SphereGeometry(0.046, 16, 14);
    sclera.scale(0.78, 1.04, 1.0);
    const iris = new THREE.CircleGeometry(0.029, 18);
    const pupil = new THREE.CircleGeometry(0.016, 14);
    const glintBig = new THREE.SphereGeometry(0.011, 8, 8);
    const glintSmall = new THREE.SphereGeometry(0.0058, 6, 6);
    const eyelid = new THREE.TorusGeometry(0.045, 0.011, 8, 14, Math.PI * 1.04);

    for (const g of [
      palm, heel, fingerSeg, fingerTip, nail, knuckleRidge, twigSeg,
      earOuter, earInner, sclera, iris, pupil, glintBig, glintSmall, eyelid,
    ]) {
      g.userData.sharedAsset = true;
    }
    _handGeoCache = {
      palm, heel, fingerSeg, fingerTip, nail, knuckleRidge, twigSeg,
      earOuter, earInner, sclera, iris, pupil, glintBig, glintSmall, eyelid,
    };
  }
  return _handGeoCache;
}

const _sharedAnatomyMats = new Map<string, THREE.Material>();
function getSharedAnatomyMat(key: string, factory: () => THREE.Material): THREE.Material {
  let m = _sharedAnatomyMats.get(key);
  if (!m) {
    m = factory();
    m.userData.sharedAsset = true;
    _sharedAnatomyMats.set(key, m);
  }
  return m;
}

/**
 * Anatomically sculpted 5-finger hand (palm + heel pad + opposable thumb + 4 curved articulated fingers).
 * Pivoted cleanly at the wrist (y = 0) extending downward along -Y, palm facing inward/down, thumb forward (+X).
 */
function buildArticulatedHand(
  mat: THREE.Material,
  side: number,
  scale = 1.0,
  style: HandStyle = 'human',
  stitchHex = '#f5d27a',
  tipMat?: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const geos = getSharedAnatomyGeos();
  const fingerMat = tipMat ?? mat;
  const nailMat = getSharedAnatomyMat(
    `nail:${style}`,
    () =>
      new THREE.MeshPhysicalMaterial({
        color: style === 'human' ? '#f8dfd6' : style === 'icing' ? '#fffdf8' : '#2a2220',
        roughness: 0.22,
        metalness: 0.04,
        clearcoat: 0.85,
      })
  );
  const stitchMat = getSharedAnatomyMat(
    `stitch:${stitchHex}`,
    () => new THREE.MeshStandardMaterial({ color: stitchHex, roughness: 0.35, metalness: 0.65 })
  );

  if (style === 'twig') {
    // Articulated 5-branch wooden twig hand for Snowman!
    const palmNode = new THREE.Mesh(geos.heel, mat);
    palmNode.position.set(0, -0.025, 0);
    palmNode.scale.set(0.9, 1.05, 1.15);
    g.add(palmNode);

    const twigs: Array<[number, number, number, number, number, number]> = [
      // [x, y, z, rotX, rotZ, lenScale] — thumb + 4 spread crooked fingers
      [0.055, -0.03, -side * 0.025, -0.2 * side, -0.95, 0.92],
      [0.032, -0.088, -side * 0.03, -0.28 * side, -0.24, 1.18],
      [0.008, -0.105, 0.0, -0.04 * side, -0.06, 1.38],
      [-0.018, -0.095, side * 0.028, 0.2 * side, 0.14, 1.22],
      [-0.038, -0.078, side * 0.052, 0.42 * side, 0.3, 0.95],
    ];
    for (const [tx, ty, tz, rx, rz, ls] of twigs) {
      const twig = new THREE.Group();
      twig.position.set(tx, ty, tz);
      twig.rotation.set(rx, 0, rz);
      const seg1 = new THREE.Mesh(geos.twigSeg, mat);
      seg1.position.y = -0.038 * ls;
      seg1.scale.set(1, ls, 1);
      const seg2 = new THREE.Mesh(geos.twigSeg, mat);
      seg2.position.set(0.01, -0.105 * ls, 0);
      seg2.rotation.z = -0.26;
      seg2.scale.set(0.72, ls * 0.8, 0.72);
      twig.add(seg1, seg2);
      g.add(twig);
    }
    g.scale.setScalar(scale);
    return g;
  }

  // Sculpted palm + heel pad
  const palm = new THREE.Mesh(geos.palm, mat);
  palm.position.set(0, -0.062, 0);
  const heel = new THREE.Mesh(geos.heel, mat);
  heel.position.set(0.015, -0.024, -side * 0.018);
  g.add(palm, heel);

  // Subtle decorative dorsal stitching ribs on tailored leather/dress gloves
  if (style === 'gloved') {
    for (const rz of [-0.024, 0, 0.024]) {
      const rib = new THREE.Mesh(geos.knuckleRidge, stitchMat);
      rib.position.set(0.0, -0.064, side * (0.044 + (rz === 0 ? 0.004 : 0)));
      rib.rotation.z = rz * 2.2;
      rib.scale.set(0.42, 1.0, 0.42);
      g.add(rib);
    }
  }

  // 4 Individual Curved Articulated Fingers (index -> pinky with natural arc & splay)
  const fingerDefs = [
    { x: 0.034, z: -side * 0.016, splayX: 0.24, len: 0.94, curl: 0.34, thick: 0.96 }, // Index
    { x: 0.012, z: -side * 0.004, splayX: 0.06, len: 1.08, curl: 0.42, thick: 1.0 },  // Middle
    { x: -0.012, z: side * 0.006, splayX: -0.08, len: 0.98, curl: 0.48, thick: 0.95 }, // Ring
    { x: -0.034, z: side * 0.016, splayX: -0.22, len: 0.78, curl: 0.56, thick: 0.84 }, // Pinky
  ];
  for (const f of fingerDefs) {
    const fBase = new THREE.Group();
    fBase.position.set(f.x, -0.118, f.z);
    fBase.rotation.set(f.curl * 0.35 * -side, 0, f.splayX);

    const prox = new THREE.Mesh(geos.fingerSeg, fingerMat);
    prox.position.y = -0.03 * f.len;
    prox.scale.set(f.thick, f.len * 0.88, f.thick);

    const fDist = new THREE.Group();
    fDist.position.set(0, -0.062 * f.len, 0);
    fDist.rotation.x = f.curl * -side * 0.68;

    const dist = new THREE.Mesh(geos.fingerSeg, fingerMat);
    dist.position.y = -0.025 * f.len;
    dist.scale.set(f.thick * 0.88, f.len * 0.74, f.thick * 0.88);
    const tip = new THREE.Mesh(geos.fingerTip, fingerMat);
    tip.position.y = -0.056 * f.len;
    tip.scale.setScalar(f.thick * 0.88);

    fDist.add(dist, tip);
    if (style === 'human' || style === 'icing') {
      const nail = new THREE.Mesh(geos.nail, nailMat);
      nail.position.set(0, -0.052 * f.len, side * 0.013 * f.thick);
      fDist.add(nail);
    }
    fBase.add(prox, fDist);
    g.add(fBase);
  }

  // Opposable Angled Articulated Thumb (facing forward +X!)
  const thumbBase = new THREE.Group();
  thumbBase.position.set(0.044, -0.058, -side * 0.016);
  thumbBase.rotation.set(-side * 0.36, 0, -0.78);
  const tProx = new THREE.Mesh(geos.fingerSeg, fingerMat);
  tProx.position.y = -0.024;
  tProx.scale.set(1.16, 0.74, 1.16);
  const tDist = new THREE.Group();
  tDist.position.set(0, -0.048, 0);
  tDist.rotation.z = 0.28;
  const tTip = new THREE.Mesh(geos.fingerSeg, fingerMat);
  tTip.position.y = -0.02;
  tTip.scale.set(1.02, 0.62, 1.02);
  tDist.add(tTip);
  if (style === 'human' || style === 'icing') {
    const tNail = new THREE.Mesh(geos.nail, nailMat);
    tNail.position.set(0.012, -0.036, 0);
    tNail.rotation.y = Math.PI / 2;
    tDist.add(tNail);
  }
  thumbBase.add(tProx, tDist);
  g.add(thumbBase);

  g.scale.setScalar(scale);
  return g;
}

/** Expressive multi-part eye (sclera, colored iris ring, pupil, dual catchlights, upper eyelid & eyebrow) */
function addDetailedEye(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  side: number,
  irisHex: string,
  browMat: THREE.Material,
  skinLidMat: THREE.Material,
  scale = 1.0,
  expression: FaceExpression = 'cheerful'
): void {
  const geos = getSharedAnatomyGeos();
  const eg = new THREE.Group();
  eg.position.set(x, y, z);
  eg.rotation.y = Math.PI / 2; // Local +Z faces outward along +X

  const scleraMat = getSharedAnatomyMat(
    'sclera',
    () => new THREE.MeshPhysicalMaterial({ color: '#fcfcfa', roughness: 0.14, metalness: 0.0, clearcoat: 0.9 })
  );
  const irisMat = getSharedAnatomyMat(
    `iris:${irisHex}`,
    () => new THREE.MeshPhysicalMaterial({ color: irisHex, roughness: 0.2, metalness: 0.05, clearcoat: 0.85 })
  );
  const pupilMat = getSharedAnatomyMat(
    'pupil',
    () => new THREE.MeshStandardMaterial({ color: '#0d0b0e', roughness: 0.12, metalness: 0.1 })
  );
  const glintMat = getSharedAnatomyMat(
    'glint',
    () => new THREE.MeshBasicMaterial({ color: '#ffffff' })
  );

  const eyeBall = new THREE.Mesh(geos.sclera, scleraMat);
  eyeBall.rotation.y = Math.PI / 2;
  const iris = new THREE.Mesh(geos.iris, irisMat);
  iris.position.set(0, 0.002, 0.0365);
  const pupil = new THREE.Mesh(geos.pupil, pupilMat);
  pupil.position.set(0, 0.002, 0.0375);
  const glint1 = new THREE.Mesh(geos.glintBig, glintMat);
  glint1.position.set(-0.011 * side, 0.014, 0.04);
  const glint2 = new THREE.Mesh(geos.glintSmall, glintMat);
  glint2.position.set(0.011 * side, -0.01, 0.04);

  // Upper eyelid & subtle lash line sculpting real facial character!
  const lid = new THREE.Mesh(geos.eyelid, skinLidMat);
  lid.position.set(0, expression === 'determined' ? 0.008 : 0.014, 0.018);
  lid.rotation.z = expression === 'determined' ? side * -0.22 : side * 0.06;
  const lash = new THREE.Mesh(geos.eyelid, pupilMat);
  lash.position.set(0, 0.012, 0.025);
  lash.scale.set(1.02, 0.42, 0.5);
  lash.rotation.z = expression === 'determined' ? side * -0.2 : side * 0.05;

  // Expressive arched eyebrow
  const brow = new THREE.Mesh(geos.fingerSeg, browMat);
  brow.position.set(0, expression === 'excited' ? 0.088 : 0.072, 0.024);
  brow.rotation.z =
    Math.PI / 2 +
    (expression === 'determined'
      ? side * 0.34
      : expression === 'excited'
      ? side * -0.24
      : side * -0.14);
  brow.scale.set(1.05, 1.35, 0.85);

  eg.add(eyeBall, iris, pupil, glint1, glint2, lid, lash, brow);
  eg.scale.setScalar(scale);
  parent.add(eg);
}

/** Expressive sculpted smiling / shouting / grinning mouth with lips and teeth */
function addExpressiveMouth(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1.0,
  expression: FaceExpression = 'joyful'
): void {
  const mg = new THREE.Group();
  mg.position.set(x, y, z);
  mg.rotation.y = Math.PI / 2;

  const lipMat = getSharedAnatomyMat(
    'lip',
    () => new THREE.MeshPhysicalMaterial({ color: '#b83c48', roughness: 0.44, clearcoat: 0.35 })
  );
  const darkMouthMat = getSharedAnatomyMat(
    'mouthIn',
    () => new THREE.MeshStandardMaterial({ color: '#5c1822', roughness: 0.72 })
  );
  const teethMat = getSharedAnatomyMat(
    'teeth',
    () => new THREE.MeshPhysicalMaterial({ color: '#faf7f0', roughness: 0.25, clearcoat: 0.65 })
  );

  if (expression === 'excited') {
    const hole = new THREE.Mesh(new THREE.SphereGeometry(0.044, 12, 10), darkMouthMat);
    hole.scale.set(1.25, 1.0, 0.42);
    const teeth = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), teethMat);
    teeth.scale.set(1.18, 0.38, 0.4);
    teeth.position.y = 0.02;
    const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 8, 16), lipMat);
    lipRing.scale.set(1.24, 1.0, 0.6);
    mg.add(hole, teeth, lipRing);
  } else {
    const smileArc = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI), lipMat);
    smileArc.rotation.z = Math.PI;
    const teeth = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 6, 12, Math.PI * 0.76), teethMat);
    teeth.rotation.z = Math.PI + 0.38;
    teeth.position.y = 0.008;
    mg.add(smileArc, teeth);
    if (expression === 'joyful') {
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.058, 12, Math.PI, Math.PI), darkMouthMat);
      inner.position.z = -0.004;
      mg.add(inner);
    }
  }
  mg.scale.setScalar(scale);
  parent.add(mg);
}

/** Contoured 3D ears (rounded human or pointed elf) with inner shell recess */
function addSculptedEars(
  parent: THREE.Object3D,
  y: number,
  z: number,
  skinMat: THREE.Material,
  scale = 1.0,
  pointed = false
): void {
  const geos = getSharedAnatomyGeos();
  const innerMat = getSharedAnatomyMat(
    'earInnerTint',
    () => new THREE.MeshStandardMaterial({ color: '#c98874', roughness: 0.72 })
  );
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(-0.02, y, side * z);
    if (pointed) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.27, 10), skinMat);
      cone.rotation.x = side * Math.PI * 0.42;
      cone.rotation.z = 0.35;
      ear.add(cone);
    } else {
      const outer = new THREE.Mesh(geos.earOuter, skinMat);
      const inner = new THREE.Mesh(geos.earInner, innerMat);
      inner.position.set(0.016, 0, side * 0.012);
      ear.add(outer, inner);
    }
    ear.scale.setScalar(scale);
    parent.add(ear);
  }
}

function buildSnowman(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const snowSet = createClothTexturePair('#f8fcff', '#d4e6f8', '#ffffff', 4, 'felt');
  const snowMat = new THREE.MeshPhysicalMaterial({
    map: snowSet.map,
    normalMap: snowSet.normalMap,
    normalScale: new THREE.Vector2(0.45, 0.45),
    roughness: 0.68,
    metalness: 0.02,
    sheen: 0.95,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#eef7ff'),
    clearcoat: 0.3,
    clearcoatRoughness: 0.42,
    envMapIntensity: 1.26,
  });
  const coalMat = makeMat('#151922', 0.16, 0.28);
  const carrotMat = makeClothMat('#f57219', '#cf520a', 'felt', 0.66);
  const carrotRingMat = makeMat('#c44e0b', 0.48, 0.0);
  const scarfMat = makeKnitMat(primary, secondary);
  const mittenMat = makeKnitMat(primary, '#fff8ee');
  const trimMat = makeClothMat('#faf6ee', '#dce6f2', 'felt', 0.92);
  const goldMat = makeMat('#f0c24b', 0.22, 0.88);
  const woodMat = makeClothMat('#7b4827', '#4e2c15', 'linen', 0.82);

  // Handcrafted miniature wooden toboggan sled under Snowman matching Snowman artwork!
  for (const side of [-1, 1]) {
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.78, 0.06, side * 0.42),
      new THREE.Vector3(0.62, 0.06, side * 0.42),
      new THREE.Vector3(0.95, 0.28, side * 0.42),
      new THREE.Vector3(0.88, 0.46, side * 0.42),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 18, 0.045, 8, false), goldMat);
    body.add(runner);
  }
  const sledDeck = new THREE.Mesh(makeRoundedBoxGeo(1.42, 0.1, 0.88, 0.04, 2), woodMat);
  sledDeck.position.set(0, 0.18, 0);
  body.add(sledDeck);

  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.56, 26, 20), snowMat);
  lower.position.y = 0.64;
  lower.scale.set(1.04, 0.92, 1.04);
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), snowMat);
  mid.position.y = 1.24;
  body.add(lower, mid);

  addBibBadge(body, num, primary, 0.56, 0.86, 0, Math.PI / 2, 0.36);

  for (let i = 0; i < 2; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), coalMat);
    btn.position.set(0.41, 1.24 - i * 0.17, 0);
    body.add(btn);
  }

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.095, 14, 28), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.48;
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.22, 1.45, 0.17);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0),
    new THREE.Vector3(-0.22, -0.04, 0.03),
    new THREE.Vector3(-0.48, -0.14, -0.02),
  ]);
  const tailSeg = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 14, 0.075, 10, false), scarfMat);
  tailSeg.scale.set(1, 0.52, 1.45);
  scarfTail.add(tailSeg);
  for (let t = -1; t <= 1; t++) {
    const fringe = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.1, 4, 6), makeMat(secondary, 0.85, 0));
    fringe.rotation.z = Math.PI / 2 + 0.22;
    fringe.position.set(-0.56, -0.15, t * 0.07);
    scarfTail.add(fringe);
  }
  body.add(scarf, scarfTail);

  const head = new THREE.Group();
  head.position.y = 1.82;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 22), snowMat);
  // Sculpted slightly curved organic carrot nose with natural ridges
  const nosePts = [
    new THREE.Vector2(0.078, 0),
    new THREE.Vector2(0.068, 0.09),
    new THREE.Vector2(0.052, 0.19),
    new THREE.Vector2(0.032, 0.29),
    new THREE.Vector2(0.012, 0.37),
    new THREE.Vector2(0.0, 0.39),
  ];
  const noseGeo = new THREE.LatheGeometry(nosePts, 16);
  noseGeo.rotateZ(-Math.PI / 2);
  const np = noseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < np.count; i++) {
    const nx = np.getX(i);
    np.setY(i, np.getY(i) - nx * nx * 0.16);
  }
  noseGeo.computeVertexNormals();
  const nose = new THREE.Mesh(noseGeo, carrotMat);
  nose.position.set(0.25, -0.005, 0);
  head.add(skull, nose);

  for (let g = 0; g < 3; g++) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.064 - g * 0.016, 0.007, 6, 14), carrotRingMat);
    groove.rotation.y = Math.PI / 2;
    groove.position.set(0.34 + g * 0.08, -0.012 - g * 0.008, 0);
    head.add(groove);
  }

  const smExpr: FaceExpression = num % 3 === 0 ? 'excited' : num % 3 === 1 ? 'joyful' : 'cheerful';
  for (const side of [-1, 1]) {
    addDetailedEye(head, 0.268, 0.092, side * 0.112, side, '#243a56', coalMat, snowMat, 0.98, smExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), makeMat('#f28593', 0.68, 0));
    cheek.scale.set(0.4, 0.75, 1);
    cheek.position.set(0.255, -0.04, side * 0.19);
    head.add(cheek);
  }
  // Joyful sculpted D-shaped open smiling mouth with bright pink tongue (matching Snowman & sleds artwork!)
  const mouthIn = new THREE.Mesh(
    new THREE.CircleGeometry(0.112, 18, Math.PI, Math.PI),
    makeMat('#2d1016', 0.5, 0.0)
  );
  mouthIn.rotation.y = Math.PI / 2;
  mouthIn.position.set(0.302, -0.095, 0);
  const mouthRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.112, 0.015, 8, 18, Math.PI),
    coalMat
  );
  mouthRim.rotation.set(0, Math.PI / 2, Math.PI);
  mouthRim.position.set(0.302, -0.095, 0);
  const tongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 10, 8),
    makeMat('#f25c7e', 0.32, 0.0)
  );
  tongue.scale.set(0.36, 0.65, 1.15);
  tongue.position.set(0.308, -0.15, 0);
  head.add(mouthIn, mouthRim, tongue);

  const brimCurve = [
    new THREE.Vector2(0.21, 0.24),
    new THREE.Vector2(0.32, 0.235),
    new THREE.Vector2(0.41, 0.255),
    new THREE.Vector2(0.42, 0.285),
    new THREE.Vector2(0.32, 0.275),
    new THREE.Vector2(0.22, 0.285),
    new THREE.Vector2(0.235, 0.56),
    new THREE.Vector2(0.268, 0.67),
    new THREE.Vector2(0.25, 0.69),
    new THREE.Vector2(0.0, 0.69),
  ];
  const topHat = new THREE.Mesh(new THREE.LatheGeometry(brimCurve, 28), coalMat);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.236, 0.105, 28), mittenMat);
  band.position.y = 0.335;
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.016, 8, 16), goldMat);
  buckle.rotation.y = Math.PI / 2;
  buckle.position.set(0.245, 0.335, 0);
  const leafMat = makeMat('#1f7a44', 0.55, 0);
  for (const ang of [-0.35, 0.35]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), leafMat);
    leaf.scale.set(0.6, 1.35, 0.32);
    leaf.position.set(0.22, 0.39, 0.15 + ang * 0.09);
    leaf.rotation.x = ang;
    head.add(leaf);
  }
  for (const [by, bz] of [[0.36, 0.14], [0.385, 0.175], [0.34, 0.17]]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeMat('#e02432', 0.16, 0.12));
    berry.position.set(0.25, by, bz);
    head.add(berry);
  }
  head.add(topHat, band, buckle);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.39);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.4, 6, 10), snowMat);
    arm.rotation.x = side * (Math.PI / 2 - 0.3);
    arm.position.set(0.08, 0.04, side * 0.24);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 14), trimMat);
    cuff.position.set(0.12, 0.08, side * 0.4);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mittenMat);
    mitt.position.set(0.12, 0.08, side * 0.41);
    // Real 5-branch articulated wooden twig hand!
    const twigHand = buildArticulatedHand(woodMat, side, 1.38, 'twig');
    twigHand.position.set(0.14, 0.1, side * 0.45);
    twigHand.rotation.x = side * (Math.PI / 2 - 0.25);
    twigHand.rotation.z = -0.18;
    g.add(arm, cuff, mitt, twigHand);
    if (side > 0) {
      // Glowing warm brass lantern held out in Snowman's left hand matching artwork!
      const lanternBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.092, 0.26, 12),
        makeMat('#fff2c4', 0.14, 0.05, { emissive: new THREE.Color('#ffaa28'), emissiveIntensity: 2.35, toneMapped: false })
      );
      lanternBody.position.set(0.24, -0.06, side * 0.52);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.12, 12), goldMat);
      cap.position.set(0.24, 0.1, side * 0.52);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.125, 0.05, 12), goldMat);
      base.position.set(0.24, -0.2, side * 0.52);
      g.add(lanternBody, cap, base);
    }
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  body.add(leftArm, rightArm);

  return { root, body, head, leftArm, rightArm, scarfTail, labelAnchorY: 2.86 };
}

function buildGingerbread(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Glossy caramel-baked cookie dough matching gingerbread HD artwork!
  const doughSet = createClothTexturePair('#c26e32', '#9e5120', '#ffe9c6', 4, 'felt');
  const doughMat = new THREE.MeshPhysicalMaterial({
    map: doughSet.map,
    normalMap: doughSet.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.56,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.28,
  });
  const icingMat = new THREE.MeshPhysicalMaterial({
    color: '#fffbf5',
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.68,
    clearcoatRoughness: 0.16,
    envMapIntensity: 1.24,
  });
  const accentMat = makeMat(primary, 0.18, 0.12, { clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const gumMat = makeMat(secondary, 0.18, 0.12, { clearcoat: 0.9, clearcoatRoughness: 0.1 });
  const goldMat = makeMat('#f5c84c', 0.18, 0.85);
  const scarfMat = makeKnitMat(primary, secondary);

  // Sculpted beveled baked-cookie torso silhouette (replaces flattened sphere!)
  const torsoShape = new THREE.Shape();
  torsoShape.moveTo(0, -0.44);
  torsoShape.bezierCurveTo(0.36, -0.44, 0.42, -0.12, 0.36, 0.18);
  torsoShape.bezierCurveTo(0.32, 0.42, 0.18, 0.52, 0, 0.52);
  torsoShape.bezierCurveTo(-0.18, 0.52, -0.32, 0.42, -0.36, 0.18);
  torsoShape.bezierCurveTo(-0.42, -0.12, -0.36, -0.44, 0, -0.44);
  const torsoGeo = new THREE.ExtrudeGeometry(torsoShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 16,
  });
  torsoGeo.rotateY(Math.PI / 2);
  torsoGeo.translate(-0.1, 0, 0);
  torsoGeo.computeVertexNormals();
  const torso = new THREE.Mesh(torsoGeo, doughMat);
  torso.position.y = 0.98;
  body.add(torso);

  // Cozy knitted winter scarf around neck matching Gingerbread artwork!
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.082, 12, 22), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.4;
  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.34, 6, 8), scarfMat);
  scarfTail.position.set(-0.18, 1.24, 0.22);
  scarfTail.rotation.set(0.2, 0, 0.48);
  body.add(scarf, scarfTail);

  for (let i = -3; i <= 3; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), icingMat);
    dot.position.set(0.18, 1.32 - Math.abs(i) * 0.015, i * 0.085);
    body.add(dot);
  }

  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.21, 12), accentMat);
  bowL.rotation.x = Math.PI / 2;
  bowL.position.set(0.19, 1.24, -0.095);
  const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.21, 12), accentMat);
  bowR.rotation.x = -Math.PI / 2;
  bowR.position.set(0.19, 1.24, 0.095);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), goldMat);
  knot.position.set(0.21, 1.24, 0);
  body.add(bowL, bowR, knot);

  // Piped peppermint swirl buttons matching gingerbread HD artwork!
  for (let b = 0; b < 2; b++) {
    const btnGroup = new THREE.Group();
    btnGroup.position.set(0.195, 0.68 - b * 0.155, 0);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.032, 16), icingMat);
    disc.rotation.z = Math.PI / 2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 8, 16), b === 0 ? accentMat : gumMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = 0.012;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), b === 0 ? gumMat : accentMat);
    dot.position.x = 0.018;
    btnGroup.add(disc, ring, dot);
    body.add(btnGroup);
  }
  addBibBadge(body, num, '#c82d38', 0.205, 0.94, 0, Math.PI / 2, 0.34);

  const head = new THREE.Group();
  head.position.set(0, 1.68, 0);
  const headShape = new THREE.Shape();
  headShape.absellipse(0, 0, 0.35, 0.33, 0, Math.PI * 2, false, 0);
  const headGeo = new THREE.ExtrudeGeometry(headShape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.055,
    bevelSegments: 4,
    curveSegments: 22,
  });
  headGeo.rotateY(Math.PI / 2);
  headGeo.translate(-0.09, 0, 0);
  headGeo.computeVertexNormals();
  const headCookie = new THREE.Mesh(headGeo, doughMat);
  head.add(headCookie);

  const gbExpr: FaceExpression = num % 3 === 0 ? 'joyful' : num % 3 === 1 ? 'excited' : 'cheerful';
  for (const side of [-1, 1]) {
    addDetailedEye(head, 0.165, 0.075, side * 0.135, side, '#2d1c13', icingMat, doughMat, 1.0, gbExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 8), makeMat('#f27d8b', 0.5, 0));
    cheek.scale.set(0.42, 0.72, 1);
    cheek.position.set(0.168, -0.05, side * 0.22);
    head.add(cheek);
  }
  // Joyful open grinning cookie mouth with bright red icing lip rim & pink tongue!
  const smileIn = new THREE.Mesh(
    new THREE.CircleGeometry(0.132, 18, Math.PI, Math.PI),
    makeMat('#3b1218', 0.45, 0.0)
  );
  smileIn.rotation.y = Math.PI / 2;
  smileIn.position.set(0.178, -0.065, 0);
  const smileLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.132, 0.022, 10, 18, Math.PI),
    makeMat('#e83242', 0.22, 0.08, { clearcoat: 0.78 })
  );
  smileLip.rotation.set(0, Math.PI / 2, Math.PI);
  smileLip.position.set(0.179, -0.065, 0);
  const gbTongue = new THREE.Mesh(
    new THREE.SphereGeometry(0.054, 10, 8),
    makeMat('#f56484', 0.3, 0.0)
  );
  gbTongue.scale.set(0.36, 0.62, 1.18);
  gbTongue.position.set(0.184, -0.132, 0);
  const frostWave = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.056, 10, 26, Math.PI * 1.18), icingMat);
  frostWave.rotation.set(0, Math.PI / 2, -0.18);
  frostWave.position.set(0, 0.19, 0);
  const hairCurl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 10, 16, Math.PI * 1.4), icingMat);
  hairCurl.position.set(0.04, 0.43, 0);
  hairCurl.rotation.z = -0.35;
  head.add(smileIn, smileLip, gbTongue, frostWave, hairCurl);
  body.add(head);

  const buildLimb = (y: number, z: number, len: number, r: number, cuffY: number, isLeg: boolean, side = 1) => {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 12), doughMat);
    limb.position.y = -len * 0.5;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, 0.038, 8, 14), icingMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = cuffY;
    g.add(limb, cuff);
    if (isLeg) {
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), accentMat);
      shoe.scale.set(1.38, 0.68, 0.92);
      shoe.position.set(0.08, -len - 0.04, 0);
      g.add(shoe);
    } else {
      // Sculpted 5-finger gingerbread cookie hand with piped icing trim!
      const hand = buildArticulatedHand(doughMat, side, 1.18, 'icing', '#fffaf2');
      hand.position.y = -len * 0.88;
      g.add(hand);
    }
    return g;
  };
  const leftArm = buildLimb(1.25, 0.37, 0.38, 0.115, -0.32, false, 1);
  const rightArm = buildLimb(1.25, -0.37, 0.38, 0.115, -0.32, false, -1);
  const leftLeg = buildLimb(0.6, 0.19, 0.42, 0.13, -0.34, true, 1);
  const rightLeg = buildLimb(0.6, -0.19, 0.42, 0.13, -0.34, true, -1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.52 };
}

function buildSanta(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatColor = num % 3 === 0 ? '#a81924' : num % 3 === 1 ? '#c82330' : primary;
  const suitMat = makeClothMat(coatColor, '#fff4dc', 'velvet', 0.84);
  const furMat = makeClothMat('#faf7f2', '#e4dfd6', 'felt', 0.94);
  const beltMat = makeMat('#1c1a1a', 0.34, 0.14);
  const goldMat = makeMat('#f2c249', 0.18, 0.92);
  const skinMat = makeClothMat('#f4c4a2', '#e6ad8c', 'felt', 0.82);
  const bootMat = makeMat('#1a1818', 0.38, 0.12);
  const sackMat = makeClothMat(secondary === '#1c2430' ? '#b07b42' : '#8c5a32', '#f7e5c6', 'linen', 0.9);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), suitMat);
  belly.position.y = 0.98;
  belly.scale.set(1.06, 1.05, 1.02);
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.105, 10, 24), furMat);
  hemFur.rotation.x = Math.PI / 2;
  hemFur.position.y = 0.6;
  const frontTrim = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.72, 6, 10), furMat);
  frontTrim.position.set(0.51, 1.02, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.545, 0.545, 0.13, 24), beltMat);
  belt.position.y = 0.92;
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.028, 8, 18), goldMat);
  buckle.rotation.y = Math.PI / 2;
  buckle.position.set(0.538, 0.92, 0);
  body.add(belly, hemFur, frontTrim, belt, buckle);

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.44, 18, 14), sackMat);
  sack.scale.set(0.88, 1.15, 0.92);
  sack.position.set(-0.52, 1.18, 0);
  const sackTie = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 12), sackMat);
  sackTie.position.set(-0.54, 1.72, 0);
  const peekGift = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.155, 0.26, 16),
    makeMat('#248c58', 0.35, 0.16)
  );
  peekGift.position.set(-0.46, 1.68, 0.16);
  peekGift.rotation.set(0.2, 0.4, -0.2);
  const peekRib = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.024, 8, 16), goldMat);
  peekRib.position.copy(peekGift.position);
  peekRib.rotation.copy(peekGift.rotation);
  peekRib.rotation.x += Math.PI / 2;
  const peekCane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.42, 10),
    makeMat('#ffffff', 0.2, 0.05, { map: createStripeTexture('#d92434', '#fffdf8', 4, 2) })
  );
  peekCane.position.set(-0.52, 1.76, -0.18);
  peekCane.rotation.z = 0.28;
  body.add(sack, sackTie, peekGift, peekRib, peekCane);

  addBibBadge(body, num, '#f2c249', 0.56, 1.24, 0, Math.PI / 2, 0.3);

  const head = new THREE.Group();
  head.position.set(0.05, 1.74, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 22, 18), skinMat);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.295, 20, 16), furMat);
  beard.scale.set(0.92, 1.08, 0.98);
  beard.position.set(0.14, -0.18, 0);
  const stacheL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), furMat);
  stacheL.scale.set(0.8, 0.65, 1.38);
  stacheL.position.set(0.27, -0.05, 0.1);
  const stacheR = stacheL.clone();
  stacheR.position.z = -0.1;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), makeMat('#e37872', 0.42, 0));
  nose.position.set(0.32, 0.02, 0);
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 8), goldMat);
  bridge.rotation.x = Math.PI / 2;
  bridge.position.set(0.29, 0.09, 0);
  head.add(skull, beard, stacheL, stacheR, nose, bridge);

  const santaExpr: FaceExpression = num % 3 === 0 ? 'joyful' : num % 3 === 1 ? 'cheerful' : 'excited';
  const santaIris = num % 4 === 0 ? '#2b6cb0' : num % 4 === 1 ? '#2f855a' : '#4a3525';
  addSculptedEars(head, 0.02, 0.285, skinMat, 0.95, false);
  for (const side of [-1, 1]) {
    addDetailedEye(head, 0.262, 0.09, side * 0.1, side, santaIris, furMat, skinMat, 0.95, santaExpr);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.013, 10, 20), goldMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(0.296, 0.09, side * 0.1);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), makeMat('#ee8d98', 0.65, 0));
    cheek.scale.set(0.35, 0.72, 1.0);
    cheek.position.set(0.245, -0.025, side * 0.175);
    head.add(rim, cheek);
  }

  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.078, 12, 26), furMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 0.22;
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.24, 0),
    new THREE.Vector3(-0.04, 0.48, 0),
    new THREE.Vector3(-0.14, 0.68, 0),
    new THREE.Vector3(-0.26, 0.74, 0),
  ]);
  // Tapered drooping Santa cap via Lathe + curved droop tip
  const capLathe = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.27, 0),
        new THREE.Vector2(0.23, 0.18),
        new THREE.Vector2(0.15, 0.36),
        new THREE.Vector2(0.07, 0.52),
        new THREE.Vector2(0.02, 0.6),
        new THREE.Vector2(0, 0.61),
      ],
      24
    ),
    suitMat
  );
  capLathe.position.set(-0.02, 0.22, 0);
  capLathe.rotation.z = 0.36;
  const hatDropTip = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 12, 0.065, 10, false), suitMat);
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), furMat);
  pom.position.set(-0.28, 0.74, 0);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), goldMat);
  bell.position.set(-0.34, 0.67, 0);
  head.add(hatTrim, capLathe, hatDropTip, pom, bell);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.44);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 10), suitMat);
    sleeve.position.y = -0.18;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.042, 8, 14), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.35;
    const glove = buildArticulatedHand(beltMat, side, 1.24, 'gloved', '#f2c249');
    glove.position.y = -0.37;
    g.add(sleeve, cuff, glove);
    return g;
  };
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.55, side * 0.18);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), suitMat);
    leg.position.y = -0.14;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.032, 8, 14), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.28;
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.2, 12), bootMat);
    bootShaft.position.y = -0.36;
    const bootFoot = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 8, 12), bootMat);
    bootFoot.rotation.z = Math.PI / 2;
    bootFoot.scale.set(0.88, 1.0, 1.06);
    bootFoot.position.set(0.08, -0.45, 0);
    const bBuckle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 10), goldMat);
    bBuckle.rotation.y = Math.PI / 2;
    bBuckle.position.set(0.12, -0.37, 0);
    g.add(leg, cuff, bootShaft, bootFoot, bBuckle);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.86 };
}

function buildSleigh(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const hullMat = makeMat(primary, 0.16, 0.58, { clearcoat: 1.0, clearcoatRoughness: 0.07 });
  const brassMat = makeMat('#f2c652', 0.18, 0.92);
  const seatMat = makeMat('#2f1e18', 0.72, 0.05);
  const trimMat = makeMat(secondary, 0.3, 0.45, { clearcoat: 0.5 });

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.98, 0.08, side * 0.48),
      new THREE.Vector3(0.75, 0.08, side * 0.48),
      new THREE.Vector3(1.18, 0.32, side * 0.48),
      new THREE.Vector3(1.26, 0.68, side * 0.48),
      new THREE.Vector3(1.1, 0.8, side * 0.48),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.058, 8, false), brassMat);
    body.add(runner);

    for (const sx of [-0.55, 0.42]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.38, 8), brassMat);
      strut.position.set(sx, 0.26, side * 0.48);
      body.add(strut);
    }
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 1.56, 8), brassMat);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(-0.08, 0.84, side * 0.48);
    body.add(rail);
  }

  // Sculpted swooping sleigh hull profile extruded smoothly across width
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.05, 0.36);
  hullShape.lineTo(0.86, 0.36);
  hullShape.quadraticCurveTo(1.24, 0.42, 1.24, 0.84);
  hullShape.quadraticCurveTo(1.06, 0.96, 0.82, 0.82);
  hullShape.quadraticCurveTo(0.45, 0.62, 0.08, 0.72);
  hullShape.lineTo(-0.56, 0.82);
  hullShape.quadraticCurveTo(-0.92, 1.32, -1.04, 1.36);
  hullShape.quadraticCurveTo(-1.14, 1.34, -1.05, 0.36);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 18,
  });
  hullGeo.translate(0, 0, -0.46);
  const hull = new THREE.Mesh(hullGeo, hullMat);

  const crestRail = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.04, 12), brassMat);
  crestRail.rotation.x = Math.PI / 2;
  crestRail.position.set(-0.98, 1.37, 0);
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.56, 8, 14), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.65, 1.0, 0.78);
  seat.position.set(-0.22, 0.82, 0);
  body.add(hull, crestRail, seat);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 8, 16), makeMat('#1f7a44', 0.8, 0));
  wreath.rotation.y = Math.PI / 2;
  wreath.position.set(1.24, 0.64, 0);
  const wBow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.02, 6, 10), makeMat('#d92434', 0.45, 0));
  wBow.rotation.y = Math.PI / 2;
  wBow.position.set(1.26, 0.78, 0);
  body.add(wreath, wBow);

  const lampHousing = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.05, 0),
        new THREE.Vector2(0.13, 0.06),
        new THREE.Vector2(0.15, 0.14),
        new THREE.Vector2(0.11, 0.18),
      ],
      16
    ),
    brassMat
  );
  lampHousing.rotation.z = -Math.PI / 2;
  lampHousing.position.set(1.06, 0.94, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 16, 14),
    makeMat('#fff7cc', 0.12, 0.05, {
      emissive: new THREE.Color('#ffd052'),
      emissiveIntensity: 2.1,
      toneMapped: false,
    })
  );
  lamp.position.set(1.2, 0.94, 0);
  body.add(lampHousing, lamp);

  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.4, 24), trimMat);
  p1.position.set(-0.42, 1.15, 0.18);
  const p1Lid = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.09, 24), trimMat);
  p1Lid.position.set(-0.42, 1.33, 0.18);
  const p1Rib = new THREE.Mesh(new THREE.TorusGeometry(0.252, 0.028, 10, 24), brassMat);
  p1Rib.rotation.x = Math.PI / 2;
  p1Rib.position.set(-0.42, 1.16, 0.18);
  const p1Bow = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.026, 8, 14), brassMat);
  p1Bow.position.set(-0.42, 1.42, 0.18);

  const p2 = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.34, 22), makeMat('#248c58', 0.32, 0.14));
  p2.position.set(-0.34, 1.12, -0.22);
  const p2Rib = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.025, 10, 22), makeMat('#d92434', 0.32, 0.12));
  p2Rib.rotation.x = Math.PI / 2;
  p2Rib.position.copy(p2.position);
  const caneCargo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.56, 12),
    makeMat('#ffffff', 0.2, 0.05, { map: createStripeTexture('#d92434', '#fffdf8', 4, 2) })
  );
  caneCargo.position.set(-0.08, 1.15, 0.28);
  caneCargo.rotation.z = -0.35;
  body.add(p1, p1Lid, p1Rib, p1Bow, p2, p2Rib, caneCargo);

  addBibBadge(body, num, '#f0c24b', 0.05, 0.62, 0.5, 0, 0.36);
  addBibBadge(body, num, '#f0c24b', 0.05, 0.62, -0.5, Math.PI, 0.36);

  return { root, body, glintHalo: lamp, labelAnchorY: 2.02 };
}

function buildCaroler(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatMat = makeClothMat(primary, '#f5ebd6', 'felt', 0.88);
  const skinMat = makeClothMat('#f2c8a8', '#dfa888', 'felt', 0.84);
  const hatMat = makeClothMat('#1d2028', '#8a92a4', 'felt', 0.86);
  const scarfMat = makeKnitMat(secondary, '#c82d38');
  const brassMat = makeMat('#e8bc4c', 0.22, 0.88);
  const trimMat = makeClothMat('#f5f0e6', '#dcd6cc', 'felt', 0.92);

  // Gracefully tailored bell-flared wool Victorian greatcoat & double shoulder capelet
  const coatProfile = [
    new THREE.Vector2(0.0, 0.38),
    new THREE.Vector2(0.49, 0.38),
    new THREE.Vector2(0.44, 0.62),
    new THREE.Vector2(0.35, 0.96),
    new THREE.Vector2(0.29, 1.28),
    new THREE.Vector2(0.26, 1.44),
    new THREE.Vector2(0.0, 1.44),
  ];
  const coat = new THREE.Mesh(new THREE.LatheGeometry(coatProfile, 28), coatMat);
  const capeProfile = [
    new THREE.Vector2(0.43, 1.14),
    new THREE.Vector2(0.38, 1.27),
    new THREE.Vector2(0.28, 1.42),
    new THREE.Vector2(0.22, 1.46),
  ];
  const capelet = new THREE.Mesh(new THREE.LatheGeometry(capeProfile, 28), coatMat);
  const capeTrim = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.032, 10, 26), trimMat);
  capeTrim.rotation.x = Math.PI / 2;
  capeTrim.position.y = 1.15;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 12, 22), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.18, 1.42, 0.16);
  const sCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.01, 0),
    new THREE.Vector3(-0.22, -0.05, 0.02),
    new THREE.Vector3(-0.45, -0.14, -0.03),
  ]);
  const sSeg = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 14, 0.068, 10, false), scarfMat);
  sSeg.scale.set(1, 0.48, 1.38);
  scarfTail.add(sSeg);
  body.add(coat, capelet, capeTrim, scarf, scarfTail);
  addBibBadge(body, num, '#e8bc4c', 0.37, 0.95, 0, Math.PI / 2, 0.3);

  const head = new THREE.Group();
  head.position.y = 1.7;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 20), skinMat);
  const hatProfile = [
    new THREE.Vector2(0.18, 0.19),
    new THREE.Vector2(0.29, 0.185),
    new THREE.Vector2(0.35, 0.21),
    new THREE.Vector2(0.28, 0.22),
    new THREE.Vector2(0.195, 0.23),
    new THREE.Vector2(0.22, 0.56),
    new THREE.Vector2(0.21, 0.58),
    new THREE.Vector2(0, 0.58),
  ];
  const topHat = new THREE.Mesh(new THREE.LatheGeometry(hatProfile, 26), hatMat);
  const hBand = new THREE.Mesh(new THREE.CylinderGeometry(0.206, 0.202, 0.085, 24), makeMat('#b8202c', 0.65, 0));
  hBand.position.y = 0.27;
  const hollyLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), makeMat('#1f7a44', 0.55, 0));
  hollyLeaf.scale.set(0.55, 1.25, 0.3);
  hollyLeaf.position.set(0.18, 0.33, 0.14);
  const hollyBerry = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), makeMat('#e02432', 0.2, 0.1));
  hollyBerry.position.set(0.21, 0.31, 0.12);
  head.add(skull, topHat, hBand, hollyLeaf, hollyBerry);
  const carolerExpr: FaceExpression = num % 3 === 0 ? 'joyful' : num % 3 === 1 ? 'excited' : 'cheerful';
  const carolerIris = num % 4 === 0 ? '#2b6cb0' : num % 4 === 1 ? '#5c3c24' : num % 4 === 2 ? '#2f7a55' : '#6b4c35';
  const carolerBrowMat = makeMat(num % 2 === 0 ? '#3a261c' : '#6d472c', 0.84, 0);
  addSculptedEars(head, 0.01, 0.258, skinMat, 0.92, false);
  for (const side of [-1, 1]) {
    addDetailedEye(head, 0.232, 0.055, side * 0.09, side, carolerIris, carolerBrowMat, skinMat, 0.92, carolerExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), makeMat('#ef8c98', 0.65, 0));
    cheek.scale.set(0.35, 0.72, 1);
    cheek.position.set(0.222, -0.04, side * 0.16);
    head.add(cheek);
  }
  const cNose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), makeMat('#e5a58b', 0.56, 0));
  cNose.position.set(0.262, -0.005, 0);
  head.add(cNose);
  addExpressiveMouth(head, 0.25, -0.092, 0, 0.95, carolerExpr);
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.06, 1.32, 0.34);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 8, 12), coatMat);
  lSleeve.rotation.z = 0.7;
  lSleeve.position.set(0.14, -0.1, 0);
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.085, 0.24, 12),
    makeMat('#ffefc0', 0.2, 0.1, { emissive: new THREE.Color('#ffaa38'), emissiveIntensity: 1.45 })
  );
  lantern.position.set(0.32, -0.26, 0.04);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.12, 12), brassMat);
  lCap.position.set(0.32, -0.09, 0.04);
  const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.04, 12), brassMat);
  lBase.position.set(0.32, -0.4, 0.04);
  const lHand = buildArticulatedHand(hatMat, 1, 1.08, 'gloved', '#e8bc4c');
  lHand.position.set(0.26, -0.17, 0.03);
  lHand.rotation.z = 0.62;
  leftArm.add(lSleeve, lHand, lantern, lCap, lBase);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.06, 1.32, -0.34);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 8, 12), coatMat);
  rSleeve.rotation.z = 0.8;
  rSleeve.position.set(0.16, -0.1, 0);
  const rHand = buildArticulatedHand(hatMat, -1, 1.08, 'gloved', '#e8bc4c');
  rHand.position.set(0.28, -0.16, 0.02);
  rHand.rotation.z = 0.82;
  const bookCover = new THREE.Mesh(makeRoundedBoxGeo(0.13, 0.3, 0.34, 0.022, 3), makeMat('#7a1c28', 0.65, 0.15));
  bookCover.position.set(0.33, -0.08, 0.05);
  const pages = new THREE.Mesh(makeRoundedBoxGeo(0.11, 0.27, 0.3, 0.018, 2), makeMat('#fff7e6', 0.78, 0));
  pages.position.set(0.35, -0.08, 0.05);
  rightArm.add(rSleeve, rHand, bookCover, pages);
  body.add(leftArm, rightArm);

  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.45, side * 0.14);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.22, 10), hatMat);
    shaft.position.y = -0.22;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.15, 6, 10), hatMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.06, -0.36, 0);
    g.add(shaft, boot);
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, scarfTail, labelAnchorY: 2.72 };
}

function buildTurkey(_primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const plumagePalettes = [
    { torso: '#5a321b', sheen: '#9c562c', tailA: '#4a2614', tailB: '#2f4532', tailC: '#c98834', breast: '#7c4424' },
    { torso: '#4f2c19', sheen: '#a86032', tailA: '#5c2a1b', tailB: '#2a4a38', tailC: '#d69838', breast: '#8a4c28' },
    { torso: '#482818', sheen: '#8d4c26', tailA: '#632820', tailB: '#274234', tailC: '#c48d3c', breast: '#753f21' },
    { torso: '#61351c', sheen: '#b06436', tailA: '#522518', tailB: '#2d4d3a', tailC: '#dba142', breast: '#914f29' },
  ];
  const pal = plumagePalettes[(num - 1) % plumagePalettes.length];

  const bodyMat = makeFeatherMat(pal.torso, pal.sheen, '#f7e5c6');
  const breastMat = makeFeatherMat(pal.breast, '#c78a52', '#fff3dc');
  const wingMat = makeFeatherMat('#3f2213', '#8c522c', '#f5e0c2');
  const primaryWingMat = makeFeatherMat('#2b1a12', '#c8b69c', '#eee2ce');
  const tipLightMat = makeFeatherMat('#f0dfc2', '#fff7e8', '#d4b488');
  const bandDarkMat = makeKeratinMat('#1f1410', 0.42, 0.25);
  const santaRedMat = makeClothMat('#cf202e', '#fff4e0', 'velvet', 0.84);
  const furMat = makeAnimalFurMat('#fbf8f3', '#dce4ee', 0.94);
  const scarfMat = makeKnitMat(num % 2 === 0 ? '#1b7a44' : '#cf202e', '#fff8ee');
  const wattleMat = makeKeratinMat('#d61c2c', 0.36, 0.56);
  const headSkinMat = makeAnimalFurMat('#b8444a', '#e08a8c', 0.72);
  const beakMat = makeKeratinMat('#e6a532', 0.3, 0.58);
  const legMat = makeKeratinMat('#c97a2c', 0.48, 0.24);

  // Sculpted LatheGeometry proud plump turkey torso (full arched chest, tapered back)
  const torsoPts = [
    new THREE.Vector2(0.0, -0.62),
    new THREE.Vector2(0.28, -0.5),
    new THREE.Vector2(0.5, -0.22),
    new THREE.Vector2(0.58, 0.1),
    new THREE.Vector2(0.52, 0.38),
    new THREE.Vector2(0.32, 0.58),
    new THREE.Vector2(0.0, 0.64),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.rotateZ(-Math.PI / 2 - 0.16);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  torso.position.set(0.0, 0.88, 0);
  torso.scale.set(1.06, 0.96, 0.94);
  body.add(torso);

  // Layered scalloped bronze chest ruff feathers
  const breastFeatherGeo = createFeatherBladeGeo(0.26, 0.17, 0.025);
  for (let row = 0; row < 2; row++) {
    for (let i = -2; i <= 2; i++) {
      const bf = new THREE.Mesh(breastFeatherGeo, row === 0 ? breastMat : bodyMat);
      const a = i * 0.34;
      bf.position.set(0.46 + row * -0.08, 0.92 - row * 0.14, Math.sin(a) * 0.34);
      bf.rotation.set(a * 0.6, Math.PI * 0.5 - a * 0.5, Math.PI + 0.32);
      body.add(bf);
    }
  }

  // Festive holly sprig & berries pinned on chest
  const leafGeo = createFeatherBladeGeo(0.18, 0.09, 0.015);
  const leafMat = makeFeatherMat('#1c7a44', '#4ab874', '#165a33');
  for (const ang of [-0.55, 0.55]) {
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.set(0.62, 1.0, ang * 0.06);
    leaf.rotation.set(ang, Math.PI * 0.5, 0.25);
    body.add(leaf);
  }
  for (const [by, bz] of [[1.01, 0], [0.965, -0.045], [0.965, 0.045]]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeKeratinMat('#e01e2e', 0.2, 0.85));
    berry.position.set(0.66, by, bz);
    body.add(berry);
  }

  // Multi-layered fanned tail built from beveled ExtrudeGeometry feather blades
  const tail = new THREE.Group();
  tail.position.set(-0.5, 0.98, 0);
  const tailMatA = makeFeatherMat(pal.tailA, pal.tailC, '#f7e5c6');
  const tailMatB = makeFeatherMat(pal.tailB, pal.tailC, '#f7e5c6');
  const mainBladeGeo = createFeatherBladeGeo(0.98, 0.21, 0.026);
  const tipBandGeo = createFeatherBladeGeo(0.18, 0.19, 0.028);
  const darkBandGeo = createFeatherBladeGeo(0.12, 0.195, 0.03);
  const covertGeo = createFeatherBladeGeo(0.56, 0.17, 0.024);

  for (let i = -6; i <= 6; i++) {
    const angle = i * 0.215;
    const pivot = new THREE.Group();
    pivot.rotation.x = angle;
    pivot.rotation.z = 0.28 + Math.abs(i) * 0.024;
    const fMat = Math.abs(i) % 2 === 0 ? tailMatA : tailMatB;
    const blade = new THREE.Mesh(mainBladeGeo, fMat);
    blade.position.set(-0.14, 0.08, 0);
    blade.rotation.y = Math.PI * 0.5;
    const dBand = new THREE.Mesh(darkBandGeo, bandDarkMat);
    dBand.position.set(-0.145, 0.78, 0);
    dBand.rotation.y = Math.PI * 0.5;
    const tip = new THREE.Mesh(tipBandGeo, tipLightMat);
    tip.position.set(-0.148, 0.9, 0);
    tip.rotation.y = Math.PI * 0.5;
    pivot.add(blade, dBand, tip);
    tail.add(pivot);
  }
  // Inner covert feather tier for real biological depth
  for (let i = -4; i <= 4; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.x = i * 0.22;
    pivot.rotation.z = 0.36;
    const cov = new THREE.Mesh(covertGeo, breastMat);
    cov.position.set(-0.07, 0.05, 0);
    cov.rotation.y = Math.PI * 0.5;
    pivot.add(cov);
    tail.add(pivot);
  }
  body.add(tail);

  // Layered feathered wings with sculpted primary flight feathers
  const wingBladeGeo = createFeatherBladeGeo(0.56, 0.16, 0.026);
  const buildTurkeyWing = (side: number) => {
    const wg = new THREE.Group();
    wg.position.set(0.06, 0.92, side * 0.48);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), wingMat);
    shoulder.scale.set(1.25, 0.72, 0.38);
    shoulder.position.set(0.02, -0.02, side * 0.04);
    wg.add(shoulder);
    for (let f = 0; f < 5; f++) {
      const fb = new THREE.Mesh(wingBladeGeo, f >= 3 ? primaryWingMat : wingMat);
      fb.position.set(-0.06 - f * 0.065, -0.02 - f * 0.032, side * (0.06 + (f % 2) * 0.015));
      fb.rotation.set(side * 0.14, 0, Math.PI * 0.5 + 0.22 + f * 0.085);
      wg.add(fb);
    }
    return wg;
  };
  const leftArm = buildTurkeyWing(1);
  const rightArm = buildTurkeyWing(-1);
  body.add(leftArm, rightArm);

  // Knitted striped winter scarf + trailing tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.076, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0.42, 1.24, 0);
  const scarfTail = new THREE.Group();
  scarfTail.position.set(0.28, 1.18, 0.16);
  const stCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.24, -0.06, 0.04),
    new THREE.Vector3(-0.52, -0.14, -0.02),
  ]);
  const stSeg = new THREE.Mesh(new THREE.TubeGeometry(stCurve, 12, 0.062, 8, false), scarfMat);
  stSeg.scale.set(1, 0.48, 1.35);
  scarfTail.add(stSeg);
  body.add(scarf, scarfTail);

  addBibBadge(body, num, secondary, 0.62, 0.72, 0, Math.PI / 2, 0.28);

  // Sculpted S-curve neck + detailed head with curved upper/lower beak, rippled wattle & snood
  const head = new THREE.Group();
  head.position.set(0.42, 1.2, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, 0),
    new THREE.Vector3(0.08, 0.16, 0),
    new THREE.Vector3(0.14, 0.36, 0),
    new THREE.Vector3(0.2, 0.46, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.125, 12, false), headSkinMat);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), headSkinMat);
  skull.position.set(0.21, 0.49, 0);
  skull.scale.set(1.18, 0.94, 0.88);
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.23, 10), beakMat);
  upperBeak.rotation.z = -Math.PI / 2 - 0.22;
  upperBeak.scale.set(0.85, 1.0, 0.78);
  upperBeak.position.set(0.45, 0.46, 0);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.16, 8), beakMat);
  lowerBeak.rotation.z = -Math.PI / 2 + 0.08;
  lowerBeak.position.set(0.41, 0.415, 0);

  // Rippled crimson wattle + caruncles + drooping snood
  const wattleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.39, 0),
    new THREE.Vector3(0.35, 0.26, 0.015),
    new THREE.Vector3(0.29, 0.15, -0.01),
  ]);
  const wattle = new THREE.Mesh(new THREE.TubeGeometry(wattleCurve, 8, 0.052, 8, false), wattleMat);
  const snoodCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 0.56, 0),
    new THREE.Vector3(0.45, 0.53, 0.03),
    new THREE.Vector3(0.49, 0.41, 0.05),
  ]);
  const snood = new THREE.Mesh(new THREE.TubeGeometry(snoodCurve, 8, 0.028, 7, false), wattleMat);

  // Festive velvet Santa hat perched cleanly behind the brow
  const hatCuff = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.056, 10, 16), furMat);
  hatCuff.rotation.x = Math.PI / 2;
  hatCuff.position.set(0.18, 0.63, 0);
  const hatCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.18, 0.63, 0),
    new THREE.Vector3(0.08, 0.86, 0),
    new THREE.Vector3(-0.08, 1.0, 0),
    new THREE.Vector3(-0.22, 0.92, 0),
  ]);
  const hatTube = new THREE.Mesh(new THREE.TubeGeometry(hatCurve, 12, 0.11, 10, false), santaRedMat);
  const hatTip = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), furMat);
  hatTip.position.set(-0.24, 0.9, 0);

  head.add(neck, skull, upperBeak, lowerBeak, wattle, snood, hatCuff, hatTube, hatTip);
  for (const side of [-1, 1]) {
    addLifelikeEye(head, 0.31, 0.53, side * 0.118, 0.038, '#140f0c', pal.torso);
  }
  body.add(head);

  // Feathered drumstick thighs + scaled keratin legs + 4 splayed toes with claws
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0.02, 0.54, side * 0.22);
    const thigh = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), bodyMat);
    thigh.scale.set(1.05, 1.35, 0.9);
    thigh.position.set(0, -0.08, 0);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.038, 0.36, 8), legMat);
    shin.position.set(0, -0.32, 0);
    const ankle = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), legMat);
    ankle.position.y = -0.49;
    g.add(thigh, shin, ankle);
    for (const toeAngle of [-0.42, 0, 0.42]) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.17, 4, 6), legMat);
      toe.rotation.z = Math.PI / 2;
      toe.position.set(0.09, -0.51, toeAngle * 0.15);
      toe.rotation.y = -toeAngle;
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.055, 6), bandDarkMat);
      claw.rotation.z = -Math.PI / 2 - 0.18;
      claw.position.set(0.19, -0.52, toeAngle * 0.22);
      g.add(toe, claw);
    }
    // Rear spur toe
    const spur = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.09, 4, 6), legMat);
    spur.rotation.z = Math.PI / 2;
    spur.position.set(-0.07, -0.51, 0);
    g.add(spur);
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, tail, scarfTail, labelAnchorY: 2.74 };
}

function buildGiftBox(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const boxMat = makeClothMat(primary, '#fff6df', 'gingham', 0.82, secondary);
  const ribbonMat = makeClothMat(secondary, '#fff9ec', 'velvet', 0.56);
  const bootMat = makeClothMat('#1e222a', '#d8dee8', 'felt', 0.78);
  const mittMat = makeClothMat('#fffbf2', '#dcd6cc', 'felt', 0.9);
  const goldMat = makeMat('#f2c249', 0.2, 0.88);

  // Plush rounded stitched-cloth cushion parcel + soft domed stitched lid (matches Gifts artwork!)
  const cushion = new THREE.Mesh(makeRoundedBoxGeo(0.96, 0.84, 0.94, 0.22, 4), boxMat);
  cushion.position.y = 0.88;
  const lid = new THREE.Mesh(makeRoundedBoxGeo(1.06, 0.24, 1.04, 0.09, 3), boxMat);
  lid.position.y = 1.36;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), goldMat);
  bell.position.set(0.51, 1.24, 0.24);
  body.add(cushion, lid, bell);

  const rib1 = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.056, 10, 32), ribbonMat);
  rib1.position.y = 0.96;
  const rib2 = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.056, 10, 32), ribbonMat);
  rib2.rotation.y = Math.PI / 2;
  rib2.position.y = 0.96;
  body.add(rib1, rib2);

  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.056, 10, 18), ribbonMat);
    loop.position.set(Math.cos(a) * 0.145, 1.63, Math.sin(a) * 0.145);
    loop.rotation.y = a;
    loop.rotation.z = 0.56;
    body.add(loop);
  }
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), ribbonMat);
  bowKnot.position.set(0, 1.56, 0);
  body.add(bowKnot);
  for (const side of [-1, 1]) {
    const sCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 1.54, side * 0.06),
      new THREE.Vector3(-0.28, 1.51, side * 0.22),
      new THREE.Vector3(-0.48, 1.42, side * 0.34),
    ]);
    const streamer = new THREE.Mesh(new THREE.TubeGeometry(sCurve, 12, 0.038, 8, false), ribbonMat);
    streamer.scale.set(1, 0.45, 1.5);
    body.add(streamer);
  }

  const giftExpr: FaceExpression = num % 3 === 0 ? 'excited' : num % 3 === 1 ? 'joyful' : 'cheerful';
  for (const side of [-1, 1]) {
    addDetailedEye(body, 0.475, 1.07, side * 0.2, side, '#2c5385', bootMat, boxMat, 1.25, giftExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 8), makeMat('#ff8fa3', 0.55, 0));
    cheek.scale.set(0.4, 0.72, 1);
    cheek.position.set(0.468, 0.96, side * 0.27);
    body.add(cheek);
  }
  addExpressiveMouth(body, 0.505, 0.93, 0, 1.12, giftExpr);

  addBibBadge(body, num, secondary, 0.525, 0.66, 0, Math.PI / 2, 0.34);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.98, side * 0.51);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.28, 6, 12), ribbonMat);
    arm.rotation.x = side * Math.PI * 0.45;
    arm.position.set(0, 0.04, side * 0.16);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 8, 12), mittMat);
    cuff.rotation.x = side * Math.PI * 0.45;
    cuff.position.set(0, 0.06, side * 0.28);
    const hand = buildArticulatedHand(mittMat, side, 1.12, 'human', '#f2c249', mittMat);
    hand.position.set(0, 0.07, side * 0.34);
    hand.rotation.x = side * (Math.PI / 2 - 0.15);
    g.add(arm, cuff, hand);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.44, side * 0.24);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 10), ribbonMat);
    leg.position.y = -0.18;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.16, 8, 12), bootMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.08, -0.37, 0);
    g.add(leg, boot);
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.38 };
}

function buildCandyCane(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const stripeTex = createStripeTexture(num % 2 === 0 ? '#d92232' : primary, '#fffdf9', 4, 3);
  const caneMat = makeMat('#ffffff', 0.16, 0.06, { map: stripeTex, clearcoat: 1.0, clearcoatRoughness: 0.07 });
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.36, 0),
    new THREE.Vector3(0, 1.38, 0),
    new THREE.Vector3(0.08, 1.88, 0),
    new THREE.Vector3(0.32, 2.02, 0),
    new THREE.Vector3(0.48, 1.84, 0),
    new THREE.Vector3(0.48, 1.56, 0),
  ]);
  const cane = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.19, 16, false), caneMat);
  body.add(cane);

  const ccExpr: FaceExpression = num % 3 === 0 ? 'joyful' : num % 3 === 1 ? 'excited' : 'cheerful';
  const ccBrow = makeMat('#1f1a18', 0.6, 0);
  for (const side of [-1, 1]) {
    addDetailedEye(body, 0.168, 1.245, side * 0.088, side, '#2c6896', ccBrow, caneMat, 0.85, ccExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), makeMat('#ff8298', 0.55, 0));
    cheek.scale.set(0.45, 0.72, 1);
    cheek.position.set(0.162, 1.18, side * 0.13);
    body.add(cheek);
  }
  addExpressiveMouth(body, 0.19, 1.15, 0, 0.86, ccExpr);

  addBibBadge(body, num, primary, 0.21, 0.85, 0, Math.PI / 2, 0.3);

  const outfit = num % 5;
  const outfitMat = makeMat(primary, 0.72, 0.05);
  const trimMat = makeMat(secondary, 0.55, 0.2);
  const furMat = makeMat('#fffdf8', 0.9, 0);
  const goldMat = makeMat('#f2c249', 0.2, 0.9);

  if (outfit === 0) {
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 8, 14), furMat);
    trim.rotation.x = Math.PI / 2;
    trim.position.set(0.14, 1.98, 0);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.44, 12), makeMat('#c82330', 0.7, 0));
    cone.position.set(0.06, 2.2, 0);
    cone.rotation.z = 0.35;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), furMat);
    pom.position.set(-0.04, 2.4, 0);
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.042, 8, 14), makeMat('#1a1818', 0.35, 0.1));
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.62;
    const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.015, 6, 14), goldMat);
    buckle.rotation.y = Math.PI / 2;
    buckle.position.set(0.205, 0.62, 0);
    body.add(trim, cone, pom, belt, buckle);
  } else if (outfit === 1) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 18), outfitMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.06;
    const sTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 6, 10), outfitMat);
    sTail.position.set(-0.22, 1.0, 0.14);
    sTail.rotation.z = 1.1;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16, Math.PI), goldMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(0, 1.58, 0);
    for (const side of [-1, 1]) {
      const muff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), trimMat);
      muff.position.set(0, 1.56, side * 0.25);
      body.add(muff);
    }
    body.add(scarf, sTail, band);
  } else if (outfit === 2) {
    const collar = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 16), makeMat('#1f7a4c', 0.7, 0));
    collar.position.y = 1.08;
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), trimMat);
    bow.position.set(0.21, 1.06, 0);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.17, 10), trimMat);
      wing.rotation.x = s * Math.PI * 0.5;
      wing.position.set(0.2, 1.06, s * 0.09);
      body.add(wing);
    }
    for (const ang of [0, 2.1, 4.2]) {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), goldMat);
      bell.position.set(Math.cos(ang) * 0.34, 0.96, Math.sin(ang) * 0.34);
      body.add(bell);
    }
    body.add(collar, bow);
  } else if (outfit === 3) {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), makeMat('#1d2028', 0.35, 0.15));
    brim.position.set(0.12, 2.02, 0);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.17, 0.34, 16), makeMat('#1d2028', 0.35, 0.15));
    crown.position.set(0.12, 2.19, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.176, 0.075, 16), makeMat('#c82330', 0.6, 0));
    band.position.set(0.12, 2.07, 0);
    body.add(brim, crown, band);
  } else {
    const antlerMat = makeMat('#b89566', 0.62, 0);
    for (const side of [-1, 1]) {
      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.09, 2.02, side * 0.08),
        new THREE.Vector3(0.08, 2.22, side * 0.18),
        new THREE.Vector3(0.06, 2.4, side * 0.26),
      ]);
      const mainAnt = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.028, 8, false), antlerMat);
      const tineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.08, 2.2, side * 0.17),
        new THREE.Vector3(0.14, 2.31, side * 0.15),
      ]);
      const tine = new THREE.Mesh(new THREE.TubeGeometry(tineCurve, 8, 0.018, 6, false), antlerMat);
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 10, 10),
        makeMat(side > 0 ? '#ffe066' : '#ff5964', 0.15, 0, {
          emissive: new THREE.Color(side > 0 ? '#ffbf2f' : '#ff3344'),
          emissiveIntensity: 1.2,
        })
      );
      bulb.position.set(0.06, 2.41, side * 0.26);
      body.add(mainAnt, tine, bulb);
    }
  }

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.96, side * 0.22);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), outfitMat);
    mitt.position.set(0, 0, side * 0.16);
    g.add(mitt);
    return g;
  };
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.38, side * 0.12);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 6, 12), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.18;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.16, 6, 10), makeMat('#221f20', 0.45, 0.1));
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.07, -0.3, 0);
    g.add(cuff, boot);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.8 };
}

function buildChristmasTreeRacer(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const leafMat = makeFeatherMat('#1c6a40', '#124a2b', '#e8f8ed');
  const trunkMat = makeClothMat('#5a3924', '#c99c72', 'linen', 0.9);
  const skiMat = makeClothMat('#8c532c', '#f5cb66', 'linen', 0.72);
  const goldMat = makeMat('#ffd860', 0.16, 0.88, { emissive: new THREE.Color('#e0a624'), emissiveIntensity: 0.75 });

  // Sculpted miniature wooden skis + cozy winter boots under stitched-felt tree (matches Christmas Tree artwork!)
  for (const side of [-1, 1]) {
    const skiCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.68, 0.04, side * 0.26),
      new THREE.Vector3(0.55, 0.04, side * 0.26),
      new THREE.Vector3(0.76, 0.15, side * 0.26),
    ]);
    const ski = new THREE.Mesh(new THREE.TubeGeometry(skiCurve, 12, 0.045, 8, false), skiMat);
    ski.scale.set(1, 0.45, 1.8);
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.14, 6, 8), makeClothMat(primary, '#fff6df', 'felt', 0.86));
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.05, 0.12, side * 0.26);
    body.add(ski, boot);
  }
  const potCurve = [
    new THREE.Vector2(0.0, 0.14),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.29, 0.28),
    new THREE.Vector2(0.34, 0.44),
    new THREE.Vector2(0.37, 0.48),
    new THREE.Vector2(0.31, 0.49),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potCurve, 22), makeClothMat(primary, '#fff6e0', 'felt', 0.86));
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.036, 10, 22), goldMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.47;
  const tinyGift = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.19, 14), makeClothMat(secondary, '#fff6e0', 'gingham', 0.82));
  tinyGift.position.set(-0.28, 0.22, 0.26);
  const tinyBow = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 8, 12), goldMat);
  tinyBow.position.set(-0.28, 0.34, 0.26);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.4, 12), trunkMat);
  trunk.position.y = 0.52;
  const frostMat = makeClothMat('#eaf6ff', '#c5e4ff', 'felt', 0.88);

  const pineTex = getPineBoughTexture('#1b683e', true, 4);
  const frondMat = new THREE.MeshStandardMaterial({
    map: pineTex,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
  });
  const innerCore = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.56, 16), leafMat);
  innerCore.position.y = 1.32;
  body.add(innerCore);

  const whorlSpecs = [
    { r: 0.78, droop: 0.24, fronds: 8, y: 0.74, rot: 0.1 },
    { r: 0.68, droop: 0.21, fronds: 8, y: 1.04, rot: 0.52 },
    { r: 0.56, droop: 0.17, fronds: 7, y: 1.34, rot: 1.04 },
    { r: 0.45, droop: 0.14, fronds: 7, y: 1.62, rot: 1.55 },
    { r: 0.34, droop: 0.1, fronds: 6, y: 1.88, rot: 2.05 },
    { r: 0.23, droop: 0.07, fronds: 5, y: 2.1, rot: 2.55 },
  ];
  for (const w of whorlSpecs) {
    const m = new THREE.Mesh(getPineFrondWhorlGeo(w.r, w.droop, w.fronds), frondMat);
    m.position.y = w.y;
    m.rotation.y = w.rot;
    body.add(m);
  }

  const glowStarMat = makeMat('#ffea8a', 0.14, 0.75, {
    emissive: new THREE.Color('#ffca42'),
    emissiveIntensity: 2.0,
    toneMapped: false,
  });
  const star1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.19, 1), glowStarMat);
  star1.position.y = 2.34;
  const star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), glowStarMat);
  star2.rotation.set(0, Math.PI / 4, Math.PI / 4);
  star2.position.y = 2.34;
  body.add(pot, potRim, tinyGift, tinyBow, trunk, star1, star2);
  void frostMat;

  const garlandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 22; i++) {
    const f = i / 22;
    const ang = f * Math.PI * 4.5;
    const r = 0.66 * (1 - f * 0.68);
    garlandPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.65 + f * 1.38, Math.sin(ang) * r));
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 32, 0.028, 8, false),
    goldMat
  );
  body.add(garland);

  const bColors = [primary, secondary, '#ff5964', '#4ecdc4', '#ffe066'];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const tierY = i % 3 === 0 ? 0.85 : i % 3 === 1 ? 1.28 : 1.66;
    const tierR = i % 3 === 0 ? 0.52 : i % 3 === 1 ? 0.42 : 0.28;
    const c = bColors[i % bColors.length];
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 12, 10),
      makeMat(c, 0.16, 0.6, { emissive: new THREE.Color(c), emissiveIntensity: 0.72 })
    );
    b.position.set(Math.cos(ang) * tierR, tierY, Math.sin(ang) * tierR);
    body.add(b);
  }
  addBibBadge(body, num, secondary, 0.34, 0.26, 0, Math.PI / 2, 0.26);
  return { root, body, glintHalo: star1, labelAnchorY: 2.75 };
}

function buildCupcake(_primary: string, _secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const variant = Math.abs(num - 1) % 5;
  const foilColors = ['#0f7a44', '#c9182b', '#d4a024', '#9e1c2b', '#1754b0'];
  const frostColors = ['#1d8c46', '#fffaf6', '#ffffff', '#fff0d8', '#1f62c9'];
  const frostAccents = ['#157037', '#d41b2c', '#f5f8fc', '#f5d9b2', '#3b82f6'];
  const foilHex = foilColors[variant];
  const frostHex = frostColors[variant];

  const goldMat = makeMat('#f5cb5c', 0.16, 0.94, { clearcoat: 0.7 });
  const creamChassisMat = makeMat('#fff4e3', 0.34, 0.18, { clearcoat: 0.6 });
  const tireMat = makeMat('#1f232c', 0.82, 0.08);
  const foilMat = makeMat(foilHex, 0.24, 0.78, { clearcoat: 0.85 });
  const spongeMat = makeMat(variant === 2 ? '#7b1d28' : '#8b512e', 0.86, 0.02);
  const frostMat = makeClothMat(frostHex, frostAccents[variant], 'felt', 0.45);
  const redMat = makeMat('#d41628', 0.16, 0.12, { clearcoat: 0.92 });
  const greenMat = makeMat('#18783f', 0.26, 0.08, { clearcoat: 0.65 });
  const whiteMat = makeMat('#fffaf5', 0.22, 0.04, { clearcoat: 0.55 });
  const starGoldMat = makeMat('#ffd84d', 0.14, 0.92, { emissive: '#a66d00', emissiveIntensity: 0.35 });

  // Ornate golden-trimmed patisserie race kart chassis
  const deck = new THREE.Mesh(makeRoundedBoxGeo(1.14, 0.13, 0.86, 0.06, 3), creamChassisMat);
  deck.position.y = 0.21;
  const trimBand = new THREE.Mesh(makeRoundedBoxGeo(1.18, 0.06, 0.9, 0.03, 2), goldMat);
  trimBand.position.y = 0.22;
  const noseBumper = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.042, 10, 20, Math.PI), goldMat);
  noseBumper.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  noseBumper.position.set(0.46, 0.24, 0);
  const rearSpoiler = new THREE.Mesh(makeRoundedBoxGeo(0.24, 0.04, 0.74, 0.02, 2), goldMat);
  rearSpoiler.position.set(-0.56, 0.54, 0);
  rearSpoiler.rotation.z = 0.22;
  for (const s of [-0.26, 0.26]) {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.34, 8), goldMat);
    strut.position.set(-0.52, 0.38, s);
    strut.rotation.z = 0.22;
    body.add(strut);
  }
  body.add(deck, trimBand, noseBumper, rearSpoiler);

  // Glossy tiny race kart wheels with golden hubs & rims
  const wheels: THREE.Object3D[] = [];
  for (const [wx, wz] of [[0.38, 0.46], [0.38, -0.46], [-0.38, 0.46], [-0.38, -0.46]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, 0.165, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.125, 20), tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 18), goldMat);
    rim.position.z = wz > 0 ? 0.062 : -0.062;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.14, 14), goldMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(tire, rim, hub);
    body.add(wg);
    wheels.push(wg);
  }

  // Sculpted metallic fluted foil cupcake liner
  const cupProfile = [
    new THREE.Vector2(0.0, 0.25),
    new THREE.Vector2(0.37, 0.25),
    new THREE.Vector2(0.45, 0.54),
    new THREE.Vector2(0.53, 0.8),
    new THREE.Vector2(0.49, 0.82),
  ];
  const cup = new THREE.Mesh(new THREE.LatheGeometry(cupProfile, 28), foilMat);
  const cupRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.032, 10, 28), goldMat);
  cupRim.rotation.x = Math.PI / 2;
  cupRim.position.y = 0.8;
  body.add(cup, cupRim);

  // Fluted metallic foil pleats around liner
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.48, 6, 8), i % 2 === 0 ? foilMat : goldMat);
    pleat.scale.set(0.65, 1.0, 0.65);
    pleat.position.set(Math.cos(a) * 0.45, 0.52, Math.sin(a) * 0.45);
    pleat.rotation.z = Math.cos(a) * 0.18;
    pleat.rotation.x = Math.sin(a) * -0.18;
    body.add(pleat);
  }

  // Baked cake dome peeking just above the foil cup
  const cakeDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55), spongeMat);
  cakeDome.scale.set(1.0, 0.42, 1.0);
  cakeDome.position.y = 0.76;
  body.add(cakeDome);

  // Piped buttercream swirl (taller evergreen tree for variant 0!)
  const swirlTurns = variant === 0 ? 7.5 : 5.6;
  const swirlHeight = variant === 0 ? 0.96 : 0.66;
  const swirlPts: THREE.Vector3[] = [];
  for (let s = 0; s <= 44; s++) {
    const f = s / 44;
    const ang = f * Math.PI * swirlTurns;
    const rad = Math.max(0.015, 0.42 * (1 - f * 0.93));
    swirlPts.push(new THREE.Vector3(Math.cos(ang) * rad, 0.85 + f * swirlHeight, Math.sin(ang) * rad));
  }
  const frostingCoil = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swirlPts), 54, variant === 0 ? 0.135 : 0.13, 12, false),
    frostMat
  );
  const frostingCore = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 14), frostMat);
  frostingCore.position.y = 1.02;
  frostingCore.scale.set(1.16, variant === 0 ? 1.38 : 1.06, 1.16);
  body.add(frostingCore, frostingCoil);

  // 5 UNIQUE CHRISTMAS TOPPERS matching our new Christmas Cupcake Cup artwork!
  if (variant === 0) {
    // Christmas Tree Cupcake: glowing gold star topper + colorful sugar baubles
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.17 : 0.075;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 2 });
    starGeo.center();
    const star = new THREE.Mesh(starGeo, starGoldMat);
    star.position.y = 1.94;
    star.rotation.y = Math.PI / 2;
    body.add(star);

    const orbCols = ['#ff2e44', '#ffd84d', '#38bdf8', '#ffffff'];
    for (let i = 0; i < 14; i++) {
      const f = i / 14;
      const a = i * 2.1;
      const r = 0.42 * (1 - f * 0.72);
      const bauble = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), makeMat(orbCols[i % orbCols.length], 0.14, 0.45, { clearcoat: 0.9 }));
      bauble.position.set(Math.cos(a) * r, 0.96 + f * 0.78, Math.sin(a) * r);
      body.add(bauble);
    }
  } else if (variant === 1) {
    // Peppermint Swirl Cupcake: twin curved mini candy canes + peppermint ribbons
    for (const side of [-1, 1]) {
      const canePts = [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0.36, 0),
        new THREE.Vector3(0, 0.48, side * 0.08),
        new THREE.Vector3(0, 0.45, side * 0.18),
        new THREE.Vector3(0, 0.34, side * 0.2),
      ];
      const cane = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(canePts), 22, 0.042, 10, false), redMat);
      cane.position.set(0.02, 1.24, side * 0.16);
      body.add(cane);
      // White peppermint stripe bands
      for (let b = 0; b < 4; b++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 6, 12), whiteMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0.02, 1.3 + b * 0.085, side * 0.16);
        body.add(ring);
      }
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dot = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.06, 4, 6), i % 2 === 0 ? redMat : whiteMat);
      dot.position.set(Math.cos(a) * 0.34, 1.08 + (i % 3) * 0.12, Math.sin(a) * 0.34);
      dot.rotation.set(a, 0.4, 0.8);
      body.add(dot);
    }
  } else if (variant === 2) {
    // Holly & Berry Cupcake: sculpted holly leaves + glossy trio of red berries + silver pearls
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), greenMat);
      leaf.scale.set(0.55, 1.55, 0.24);
      leaf.position.set(0.02, 1.62, side * 0.22);
      leaf.rotation.set(side * 0.55, 0.2 * side, side * -0.15);
      body.add(leaf);
    }
    const berryPositions: Array<[number, number, number]> = [
      [0.08, 1.54, 0],
      [0.04, 1.64, -0.075],
      [0.04, 1.64, 0.075],
    ];
    for (const [bx, by, bz] of berryPositions) {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.088, 14, 12), redMat);
      berry.position.set(bx, by, bz);
      body.add(berry);
    }
    const pearlMat = makeMat('#eef4ff', 0.12, 0.72, { clearcoat: 0.9 });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), pearlMat);
      p.position.set(Math.cos(a) * 0.36, 1.02 + (i % 2) * 0.18, Math.sin(a) * 0.36);
      body.add(p);
    }
  } else if (variant === 3) {
    // Gingerbread Star & Satin Bow Cupcake: smiling cookie star topper + crisp crimson bow
    const cookieMat = makeMat('#b8682d', 0.76, 0.02);
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.28 : 0.145;
      const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.022, bevelSegments: 2 });
    starGeo.center();
    const cookie = new THREE.Mesh(starGeo, cookieMat);
    cookie.position.set(0, 1.68, 0);
    cookie.rotation.y = Math.PI / 2;
    body.add(cookie);
    // Cute white icing eyes on gingerbread star
    for (const s of [-0.065, 0.065]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), whiteMat);
      eye.position.set(0.072, 1.72, s);
      body.add(eye);
    }
    // Festive red ribbon bow hugging front base of frosting
    const bowCenter = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), redMat);
    bowCenter.position.set(0.32, 1.16, 0);
    body.add(bowCenter);
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.032, 8, 16), redMat);
      loop.position.set(0.31, 1.18, side * 0.11);
      loop.rotation.y = Math.PI / 2;
      body.add(loop);
    }
  } else {
    // Royal Blue Snowflake Cupcake: 6-point sparkling crystal snowflake topper
    const crystalMat = makeMat('#e8f4ff', 0.1, 0.78, { emissive: '#64a8ff', emissiveIntensity: 0.45, clearcoat: 1.0 });
    const flake = new THREE.Group();
    flake.position.set(0, 1.72, 0);
    flake.rotation.y = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.24, 6, 8), crystalMat);
      arm.position.set(Math.cos((i / 6) * Math.PI * 2) * 0.14, Math.sin((i / 6) * Math.PI * 2) * 0.14, 0);
      arm.rotation.z = (i / 6) * Math.PI * 2 - Math.PI / 2;
      flake.add(arm);
    }
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), crystalMat);
    flake.add(core);
    body.add(flake);
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), crystalMat);
      bead.position.set(Math.cos(a) * 0.36, 1.04 + (i % 2) * 0.18, Math.sin(a) * 0.36);
      body.add(bead);
    }
  }

  // Cheerful glossy front face + racing bib number plaque
  addBibBadge(body, num, foilHex, 0.56, 0.32, 0, Math.PI / 2, 0.3);
  return { root, body, wheels, labelAnchorY: variant === 0 ? 2.45 : 2.28 };
}

function buildToyTrain(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const paintMat = makeMat(primary, 0.22, 0.6, { clearcoat: 0.95 });
  const brassMat = makeMat('#f2c44c', 0.18, 0.92);
  const darkMat = makeMat('#1f222a', 0.52, 0.45);
  const cabMat = makeMat(secondary, 0.3, 0.48);
  const glassMat = makeMat('#d9f0ff', 0.1, 0.15, { emissive: new THREE.Color('#ffda8c'), emissiveIntensity: 0.55 });

  const chassis = new THREE.Mesh(makeRoundedBoxGeo(1.72, 0.25, 0.8, 0.05, 3), darkMat);
  chassis.position.y = 0.34;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.04, 24), paintMat);
  boiler.rotation.z = Math.PI / 2;
  boiler.position.set(0.24, 0.74, 0);
  for (const bx of [-0.12, 0.26, 0.64]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.022, 8, 22), brassMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(bx, 0.74, 0);
    body.add(band);
  }
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), brassMat);
  dome.position.set(0.12, 1.08, 0);
  const whistle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.22, 8), brassMat);
  whistle.position.set(-0.08, 1.14, 0.1);
  const cab = new THREE.Mesh(makeRoundedBoxGeo(0.7, 0.88, 0.86, 0.11, 5), cabMat);
  cab.position.set(-0.46, 0.87, 0);
  const winFrameGeo = new THREE.TorusGeometry(0.145, 0.018, 8, 18);
  const winGlassGeo = new THREE.CircleGeometry(0.14, 18);
  for (const side of [-1, 1]) {
    const wf = new THREE.Mesh(winFrameGeo, brassMat);
    wf.position.set(-0.46, 1.06, side * 0.432);
    const win = new THREE.Mesh(winGlassGeo, glassMat);
    win.position.set(-0.46, 1.06, side * 0.43);
    win.rotation.y = side > 0 ? 0 : Math.PI;
    body.add(wf, win);
  }
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.88, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7), paintMat);
  roof.rotation.z = Math.PI / 2;
  roof.position.set(-0.46, 1.08, 0);
  const stackProfile = [
    new THREE.Vector2(0.08, 0),
    new THREE.Vector2(0.095, 0.18),
    new THREE.Vector2(0.145, 0.36),
    new THREE.Vector2(0.17, 0.46),
    new THREE.Vector2(0.135, 0.48),
    new THREE.Vector2(0.08, 0.44),
  ];
  const stack = new THREE.Mesh(new THREE.LatheGeometry(stackProfile, 22), brassMat);
  stack.position.set(0.56, 0.96, 0);
  const puffMat = new THREE.MeshBasicMaterial({ color: '#eef6ff', transparent: true, opacity: 0.62, depthWrite: false });
  const puffOrbs: THREE.Object3D[] = [];
  for (let p = 0; p < 3; p++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.12 + p * 0.045, 12, 10), puffMat);
    puff.position.set(0.52 - p * 0.24, 1.54 + p * 0.18, (p % 2 === 0 ? 1 : -1) * 0.04);
    body.add(puff);
    puffOrbs.push(puff);
  }
  const lampCowling = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.14, 18), brassMat);
  lampCowling.rotation.z = Math.PI / 2;
  lampCowling.position.set(0.75, 0.74, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    makeMat('#fff7cc', 0.12, 0.05, {
      emissive: new THREE.Color('#ffd052'),
      emissiveIntensity: 2.2,
      toneMapped: false,
    })
  );
  lamp.position.set(0.81, 0.74, 0);

  // Festive holly wreath adorning front smokebox door matching Toy Train artwork!
  const frontWreath = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 8, 16), makeClothMat('#1f7a44', '#a4f0be', 'felt', 0.84));
  frontWreath.rotation.y = Math.PI / 2;
  frontWreath.position.set(0.77, 0.54, 0);
  const wreathBow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), makeClothMat('#d92434', '#ffd0d4', 'velvet', 0.75));
  wreathBow.position.set(0.8, 0.74, 0);

  // Curved brass & iron bar cowcatcher grill
  const cowArch = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 8, 18, Math.PI), brassMat);
  cowArch.rotation.set(Math.PI / 2, 0, -Math.PI / 2);
  cowArch.position.set(0.76, 0.14, 0);
  for (let b = -3; b <= 3; b++) {
    const ang = b * 0.22;
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.28, 6, 8), brassMat);
    bar.position.set(0.88 + Math.cos(ang) * 0.12, 0.23, Math.sin(ang) * 0.3);
    bar.rotation.z = -0.68;
    bar.rotation.y = ang * 0.5;
    body.add(bar);
  }
  body.add(chassis, boiler, dome, whistle, cab, roof, stack, lampCowling, lamp, frontWreath, wreathBow, cowArch);

  const wheels: THREE.Object3D[] = [];
  for (const wx of [-0.52, 0.04, 0.56]) {
    for (const wz of [-0.42, 0.42]) {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.22, wz);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.09, 22), darkMat);
      rim.rotation.x = Math.PI / 2;
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.025, 8, 22), brassMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.11, 14), brassMat);
      hub.rotation.x = Math.PI / 2;
      wg.add(rim, flange, hub);
      body.add(wg);
      wheels.push(wg);
    }
  }
  for (const side of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 1.1, 8, 12), brassMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0.02, 0.2, side * 0.48);
    body.add(rod);
  }
  addBibBadge(body, num, '#efc24c', -0.46, 0.74, 0.44, 0, 0.32);
  addBibBadge(body, num, '#efc24c', -0.46, 0.74, -0.44, Math.PI, 0.32);
  return { root, body, wheels, puffOrbs, labelAnchorY: 2.02 };
}

function createHolidayMugTexture(variant: number, primary: string, secondary: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const bases = ['#e61938', '#008c45', '#0047ab', '#d90429', '#7b1fa2', '#007a6e', '#c81d25', '#1d3557'];
  const bg = variant === 0 ? primary : bases[variant % bases.length];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 256);

  if (variant % 8 === 0) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 24, 512, 18);
    ctx.fillRect(0, 214, 512, 18);
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 5;
    for (let x = 48; x < 512; x += 96) {
      ctx.beginPath();
      ctx.moveTo(x - 28, 128); ctx.lineTo(x + 28, 128);
      ctx.moveTo(x, 100); ctx.lineTo(x, 156);
      ctx.moveTo(x - 20, 108); ctx.lineTo(x + 20, 148);
      ctx.moveTo(x + 20, 108); ctx.lineTo(x - 20, 148);
      ctx.stroke();
    }
  } else if (variant % 8 === 1) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 28;
    for (let x = -256; x < 768; x += 68) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 256, 256);
      ctx.stroke();
    }
  } else if (variant % 8 === 2) {
    ctx.fillStyle = 'rgba(255,215,0,0.68)';
    for (let x = 40; x < 512; x += 96) ctx.fillRect(x, 0, 16, 256);
    for (let y = 36; y < 256; y += 88) ctx.fillRect(0, y, 512, 16);
    ctx.fillStyle = 'rgba(255,30,56,0.72)';
    for (let x = 88; x < 512; x += 96) ctx.fillRect(x, 0, 10, 256);
  } else if (variant % 8 === 3) {
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, 512, 256);
    for (let x = 64; x < 512; x += 128) {
      ctx.fillStyle = '#009e4d';
      ctx.beginPath(); ctx.ellipse(x - 24, 128, 28, 14, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 24, 128, 28, 14, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff1738';
      ctx.beginPath(); ctx.arc(x, 120, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 12, 136, 11, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 12, 136, 11, 0, Math.PI * 2); ctx.fill();
    }
  } else if (variant % 8 === 4) {
    ctx.fillStyle = '#e6102b';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#17171c';
    ctx.fillRect(0, 104, 512, 54);
    ctx.strokeStyle = '#ffd230';
    ctx.lineWidth = 14;
    ctx.strokeRect(216, 96, 80, 72);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 512, 34);
  } else if (variant % 8 === 5) {
    ctx.fillStyle = '#0c2370';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#ffd633';
    for (let i = 0; i < 22; i++) {
      const sx = (i * 106 + 38) % 490 + 11;
      const sy = (i * 74 + 34) % 214 + 20;
      ctx.beginPath();
      ctx.arc(sx, sy, 7 + (i % 3) * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant % 8 === 6) {
    ctx.fillStyle = secondary;
    for (let y = 48; y < 256; y += 72) {
      for (let x = 40; x < 512; x += 76) {
        ctx.beginPath(); ctx.arc(x + ((y / 72) % 2) * 32, y, 18, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    ctx.strokeStyle = '#ffd633';
    ctx.lineWidth = 18;
    for (let y = 32; y < 256; y += 76) {
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 64) {
        const py = y + ((x / 64) % 2 === 0 ? -24 : 24);
        if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }
  // Fine ceramic decoration: pinstripes, maker-style medallion and tiny seasonal
  // motifs give each mug a designed collectible finish instead of a flat colour wrap.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,245,220,0.42)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.strokeStyle = 'rgba(255,220,135,0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 58); ctx.lineTo(512, 58); ctx.moveTo(0, 198); ctx.lineTo(512, 198); ctx.stroke();
  const medalX = 256, medalY = 128;
  ctx.fillStyle = 'rgba(255,245,220,0.22)';
  ctx.beginPath(); ctx.ellipse(medalX, medalY, 74, 58, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,235,180,0.82)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(medalX, medalY, 74, 58, 0, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    const x = medalX + Math.cos(a) * 54, y = medalY + Math.sin(a) * 42;
    ctx.fillStyle = '#fff3d0';
    ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Subtle ceramic glaze gradient sheen
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0.22)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
  g.addColorStop(1, 'rgba(0,0,0,0.2)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function buildMarketCocoa(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const variant = (num - 1) % 8;
  const mugTex = createHolidayMugTexture(variant, primary, secondary);
  const mugMat = makeMat('#ffffff', 0.12, 0.08, { map: mugTex, clearcoat: 0.98, clearcoatRoughness: 0.06 });
  const handleColors = ['#ff1738', '#00a84c', '#ffd026', '#ffffff', '#0066ff', '#d90429', '#ff6a00', '#e61938'];
  const handleMat = makeMat(handleColors[variant], 0.14, 0.1, { clearcoat: 0.94 });
  const saucerMat = makeMat('#fffcf5', 0.16, 0.08, { clearcoat: 0.85 });
  const cocoaMat = makeMat('#4d2410', 0.15, 0.05, { clearcoat: 0.96 });
  const creamMat = makeMat('#fffdf7', 0.72, 0, { sheen: 0.3 });
  const drizzleMat = makeMat('#3b1908', 0.2, 0.08, { clearcoat: 0.75 });
  const caneMat = makeMat('#ffffff', 0.16, 0.05, { map: createStripeTexture('#ff1738', '#ffffff', 5, 2), clearcoat: 0.85 });
  const cinnMat = makeMat('#9c4c1e', 0.78, 0);

  // Curved scalloped porcelain saucer + hourglass-curved ceramic mug + helical piped whipped cream
  const saucerProfile = [
    new THREE.Vector2(0.0, 0.09),
    new THREE.Vector2(0.42, 0.09),
    new THREE.Vector2(0.58, 0.13),
    new THREE.Vector2(0.71, 0.21),
    new THREE.Vector2(0.68, 0.23),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerProfile, 32), saucerMat);
  const mugProfile = [
    new THREE.Vector2(0.0, 0.19),
    new THREE.Vector2(0.42, 0.19),
    new THREE.Vector2(0.51, 0.42),
    new THREE.Vector2(0.55, 0.76),
    new THREE.Vector2(0.52, 1.08),
    new THREE.Vector2(0.555, 1.19),
    new THREE.Vector2(0.51, 1.2),
  ];
  const mug = new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 32), mugMat);
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.036, 12, 32), makeMat('#ffd036', 0.16, 0.92));
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 1.185;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.072, 12, 20), handleMat);
  handle.position.set(-0.56, 0.72, 0);

  const cocoaPool = new THREE.Mesh(new THREE.CircleGeometry(0.51, 28), cocoaMat);
  cocoaPool.rotation.x = -Math.PI / 2;
  cocoaPool.position.y = 1.16;
  body.add(saucer, mug, mugRim, handle, cocoaPool);

  // Collectible-grade ceramic detailing: raised bands, double-glazed handle trim,
  // a sculpted holiday medallion and tiny embossed studs catch light in motion.
  const bandMat = makeMat('#f6d27a', 0.2, 0.72, { clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const accentMat = makeMat(variant % 3 === 0 ? '#e63a4d' : variant % 3 === 1 ? '#176b49' : '#2468a8', 0.18, 0.12, { clearcoat: 0.92 });
  const bandLower = new THREE.Mesh(new THREE.TorusGeometry(0.505, 0.018, 10, 32), bandMat);
  bandLower.rotation.x = Math.PI / 2;
  bandLower.position.y = 0.39;
  const bandUpper = new THREE.Mesh(new THREE.TorusGeometry(0.535, 0.014, 10, 32), bandMat);
  bandUpper.rotation.x = Math.PI / 2;
  bandUpper.position.y = 1.02;
  const handleInset = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.024, 10, 24), bandMat);
  handleInset.position.set(-0.56, 0.72, 0);
  const medallion = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.025, 10, 28), bandMat);
  medallion.position.set(0.02, 0.72, 0.515);
  const medallionFill = new THREE.Mesh(new THREE.CircleGeometry(0.16, 24), accentMat);
  medallionFill.position.set(0.02, 0.72, 0.512);
  const starShape = new THREE.Shape();
  for (let p = 0; p < 10; p++) {
    const a = p * Math.PI / 5 - Math.PI / 2;
    const r = p % 2 === 0 ? 0.105 : 0.047;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    if (p === 0) starShape.moveTo(x, y); else starShape.lineTo(x, y);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.018, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.008, bevelThickness: 0.006, curveSegments: 6 });
  const star = new THREE.Mesh(starGeo, bandMat);
  star.position.set(0.02, 0.72, 0.53);
  const studs: THREE.Mesh[] = [];
  for (let d = 0; d < 8; d++) {
    const a = d * Math.PI / 4;
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), bandMat);
    stud.position.set(0.02 + Math.cos(a) * 0.235, 0.72 + Math.sin(a) * 0.235, 0.52);
    studs.push(stud);
  }
  body.add(bandLower, bandUpper, handleInset, medallion, medallionFill, star, ...studs);

  const creamPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const f = i / 36;
    const ang = f * Math.PI * 6;
    const r = Math.max(0.02, 0.36 * (1 - f * 0.9));
    creamPts.push(new THREE.Vector3(Math.cos(ang) * r, 1.17 + f * 0.52, Math.sin(ang) * r));
  }
  const creamSpiral = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(creamPts), 48, 0.11, 12, false),
    creamMat
  );
  const creamBase = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), creamMat);
  creamBase.position.y = 1.28;
  body.add(creamBase, creamSpiral);

  const drizzle = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 24), drizzleMat);
  drizzle.rotation.x = Math.PI / 2;
  drizzle.position.y = 1.38;
  body.add(drizzle);

  const mmCount = variant % 2 === 0 ? 5 : 4;
  for (let m = 0; m < mmCount; m++) {
    const ang = (m / mmCount) * Math.PI * 2 + variant * 0.4;
    const mm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.11, 10),
      makeMat(m % 2 === 0 ? '#fffdf8' : '#ffd8a8', 0.85, 0)
    );
    mm.position.set(Math.cos(ang) * 0.29, 1.3, Math.sin(ang) * 0.29);
    mm.rotation.set(Math.sin(ang) * 0.35, 0, Math.cos(ang) * 0.35);
    body.add(mm);
  }

  // Vivid festive sprinkles scattered on whipped cream!
  const sprColors = ['#ff1738', '#00d46a', '#ffd000', '#00a8ff', '#ff4da6'];
  for (let s = 0; s < 10; s++) {
    const ang = s * 0.65 + variant;
    const spr = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.018, 0.06, 4, 6),
      makeMat(sprColors[s % sprColors.length], 0.2, 0.1)
    );
    spr.position.set(Math.cos(ang) * (0.14 + (s % 3) * 0.08), 1.46 + (s % 2) * 0.08, Math.sin(ang) * (0.14 + (s % 3) * 0.08));
    spr.rotation.set(ang, s, ang * 0.5);
    body.add(spr);
  }

  // Alternating toppings: Peppermint candy cane, Cinnamon stick, Star cookie!
  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 1.2, 0.16),
    new THREE.Vector3(0.24, 1.66, 0.18),
    new THREE.Vector3(0.35, 1.78, 0.18),
    new THREE.Vector3(0.42, 1.66, 0.18),
  ]);
  const cane = new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 14, 0.052, 8, false), caneMat);
  body.add(cane);

  if (variant % 2 === 0) {
    const cinn = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.68, 8), cinnMat);
    cinn.position.set(-0.22, 1.48, -0.14);
    cinn.rotation.set(0.32, 0.4, 0.45);
    body.add(cinn);
  }
  if (variant % 3 === 1) {
    const cookie = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.06, 5),
      makeMat('#d97828', 0.72, 0)
    );
    cookie.position.set(0.38, 1.28, -0.32);
    cookie.rotation.set(0.3, 0.6, -0.5);
    body.add(cookie);
  }

  // Curling animated rising steam
  const puffMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.52, depthWrite: false });
  const puffOrbs: THREE.Object3D[] = [];
  for (let p = 0; p < 4; p++) {
    const steam = new THREE.Mesh(new THREE.SphereGeometry(0.09 + p * 0.032, 8, 6), puffMat);
    steam.position.set(-0.08 * p, 1.68 + p * 0.16, (p - 1.5) * 0.08);
    body.add(steam);
    puffOrbs.push(steam);
  }
  addBibBadge(body, num, secondary, 0.52, 0.58, 0, Math.PI / 2, 0.34);
  return { root, body, puffOrbs, labelAnchorY: 2.28 };
}

function buildElf(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const tunicMat = makeClothMat(primary, '#fff6df', 'felt', 0.86);
  const skinMat = makeClothMat('#f2c7a5', '#e0a988', 'felt', 0.84);
  const beltMat = makeMat('#1f1b1a', 0.36, 0.12);
  const brassMat = makeMat('#e8bc4c', 0.22, 0.88);
  const tightMat = makeKnitMat(secondary, '#fffdf9');
  const bootMat = makeClothMat('#3a2417', '#b57b4c', 'felt', 0.82);

  // Tailored flared elf tunic & bodice via curved Lathe profile
  const tunicProfile = [
    new THREE.Vector2(0.0, 0.58),
    new THREE.Vector2(0.43, 0.58),
    new THREE.Vector2(0.37, 0.76),
    new THREE.Vector2(0.31, 0.94),
    new THREE.Vector2(0.28, 1.16),
    new THREE.Vector2(0.24, 1.38),
    new THREE.Vector2(0.0, 1.4),
  ];
  const tunicMesh = new THREE.Mesh(new THREE.LatheGeometry(tunicProfile, 26), tunicMat);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.34, 0.1, 24), beltMat);
  belt.position.y = 0.94;
  const buckle = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.018, 10, 16), brassMat);
  buckle.rotation.y = Math.PI / 2;
  buckle.position.set(0.325, 0.94, 0);
  const collarMat = makeMat('#c82832', 0.74, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), collarMat);
    petal.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * -0.6);
    petal.position.set(Math.cos(a) * 0.26, 1.38, Math.sin(a) * 0.26);
    body.add(petal);
  }
  body.add(tunicMesh, belt, buckle);
  addBibBadge(body, num, '#e0b34c', 0.31, 1.18, 0, Math.PI / 2, 0.28);

  const head = new THREE.Group();
  head.position.y = 1.67;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), skinMat);
  head.add(skull);
  const elfExpr: FaceExpression = num % 3 === 0 ? 'excited' : num % 3 === 1 ? 'joyful' : 'cheerful';
  const elfIris = num % 4 === 0 ? '#2f8f5b' : num % 4 === 1 ? '#2e72b8' : num % 4 === 2 ? '#8f5a2c' : '#5e3d8a';
  const elfBrowMat = makeMat(num % 2 === 0 ? '#5c341f' : '#a86b2d', 0.82, 0);
  addSculptedEars(head, 0.02, 0.3, skinMat, 1.0, true);
  for (const side of [-1, 1]) {
    addDetailedEye(head, 0.228, 0.055, side * 0.095, side, elfIris, elfBrowMat, skinMat, 0.96, elfExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), makeMat('#f28b96', 0.65, 0));
    cheek.scale.set(0.35, 0.72, 1);
    cheek.position.set(0.22, -0.04, side * 0.16);
    head.add(cheek);
  }
  addExpressiveMouth(head, 0.246, -0.088, 0, 0.96, elfExpr);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), makeMat('#e3a288', 0.52, 0));
  nose.position.set(0.26, -0.01, 0);
  const hatBase = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.062, 12, 22), makeMat('#f5f1e6', 0.88, 0));
  hatBase.rotation.x = Math.PI / 2;
  hatBase.position.y = 0.18;
  // Curved drooping knitted elf cap tapered smoothly via Lathe + bend
  const hatPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const f = i / 10;
    hatPts.push(new THREE.Vector2(Math.max(0.015, 0.24 * (1 - Math.pow(f, 0.85))), f * 0.72));
  }
  const hatGeo = new THREE.LatheGeometry(hatPts, 18);
  const hp = hatGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hp.count; i++) {
    const hy = hp.getY(i);
    const f = hy / 0.72;
    hp.setX(i, hp.getX(i) - f * f * 0.42);
    hp.setY(i, hy - f * f * f * 0.18);
  }
  hatGeo.computeVertexNormals();
  const hatCap = new THREE.Mesh(hatGeo, tunicMat);
  hatCap.position.set(0, 0.19, 0);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), brassMat);
  bell.position.set(-0.42, 0.71, 0);
  head.add(nose, hatBase, hatCap, bell);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.29);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.32, 6, 10), tunicMat);
    sleeve.position.y = -0.18;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.025, 6, 12), makeMat('#f5f1e6', 0.85, 0));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.32;
    // Real 5-finger fingerless workshop hand!
    const elfHand = buildArticulatedHand(collarMat, side, 1.06, 'human', '#e8bc4c', skinMat);
    elfHand.position.y = -0.34;
    g.add(sleeve, cuff, elfHand);
    return g;
  };
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.62, side * 0.14);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 6, 10), tightMat);
    leg.position.y = -0.22;
    const boot = new THREE.Mesh(new THREE.CapsuleGeometry(0.078, 0.17, 6, 10), bootMat);
    boot.rotation.z = Math.PI / 2;
    boot.position.set(0.08, -0.5, 0);
    const curl = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 8), bootMat);
    curl.rotation.z = -0.55;
    curl.position.set(0.21, -0.45, 0);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), brassMat);
    toe.position.set(0.25, -0.38, 0);
    g.add(leg, boot, curl, toe);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.8 };
}

function buildDonkey(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coats = [
    { body: '#827c74', belly: '#dfd8cb', dark: '#282320', muzzle: '#ede5d7' },
    { body: '#8c5a38', belly: '#dfc4a6', dark: '#362114', muzzle: '#ebd7be' },
    { body: '#a88963', belly: '#efe1cc', dark: '#423322', muzzle: '#f5ebd9' },
    { body: '#5a5452', belly: '#cbc3b8', dark: '#201c1a', muzzle: '#e0d9ce' },
  ];
  const coat = coats[(num - 1) % coats.length];
  const coatMat = makeAnimalFurMat(coat.body, coat.belly, 0.92);
  const bellyMat = makeAnimalFurMat(coat.belly, '#fff9ef', 0.94);
  const muzzleMat = makeAnimalFurMat(coat.muzzle, '#fffdf8', 0.88);
  const darkMat = makeAnimalFurMat(coat.dark, '#726960', 0.86);
  const hoofMat = makeKeratinMat('#221d1a', 0.34, 0.56);
  const saddleMat = makeSwBlanketMat(primary, secondary);
  const strapMat = makeKeratinMat('#5c3018', 0.44, 0.32);
  const brassMat = makeMat('#f0c246', 0.2, 0.92);

  // Contoured equine barrel torso (deep chest, slight withers, rounded croup)
  const torsoPts = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.28, -0.56),
    new THREE.Vector2(0.36, -0.34),
    new THREE.Vector2(0.34, 0.0),
    new THREE.Vector2(0.38, 0.36),
    new THREE.Vector2(0.31, 0.58),
    new THREE.Vector2(0.0, 0.68),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.rotateZ(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 1.02;
  torso.scale.set(1.06, 0.98, 0.9);

  const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10), bellyMat);
  bellyPatch.scale.set(1.62, 0.54, 0.84);
  bellyPatch.position.set(0.02, 0.82, 0);
  const dorsalStripe = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.92, 6, 8), darkMat);
  dorsalStripe.rotation.z = Math.PI / 2;
  dorsalStripe.position.set(-0.04, 1.37, 0);
  const shoulderCross = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.034, 8, 16, Math.PI * 0.9), darkMat);
  shoulderCross.rotation.y = Math.PI / 2;
  shoulderCross.rotation.z = -Math.PI * 0.45;
  shoulderCross.position.set(0.32, 1.04, 0);

  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.62, 18, 1, false, 0, Math.PI * 1.25), saddleMat);
  saddle.rotation.set(0, 0, Math.PI / 2);
  saddle.rotation.x = -Math.PI * 0.625;
  saddle.position.y = 1.05;
  const girth = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.028, 8, 16), strapMat);
  girth.rotation.y = Math.PI / 2;
  girth.position.set(0.18, 1.02, 0);
  const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.026, 8, 16), strapMat);
  chestStrap.rotation.y = Math.PI / 2;
  chestStrap.position.set(0.38, 1.08, 0);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.035, 14), brassMat);
  medallion.rotation.z = Math.PI / 2;
  medallion.position.set(0.7, 1.02, 0);
  body.add(torso, bellyPatch, dorsalStripe, shoulderCross, saddle, girth, chestStrap, medallion);
  addBibBadge(body, num, primary, 0.72, 1.02, 0, Math.PI / 2, 0.3);
  addBibBadge(body, num, primary, 0, 1.06, 0.42, 0, 0.32);
  addBibBadge(body, num, primary, 0, 1.06, -0.42, Math.PI, 0.32);

  // Muscular arched TubeGeometry neck + sculpted equine head + cupped tall ears
  const head = new THREE.Group();
  head.position.set(0.54, 1.2, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, -0.02, 0),
    new THREE.Vector3(0.08, 0.24, 0),
    new THREE.Vector3(0.24, 0.5, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.195, 12, false), coatMat);
  for (let m = 0; m < 7; m++) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.13, 6), darkMat);
    tuft.position.set(-0.09 + m * 0.046, 0.11 + m * 0.08, 0);
    tuft.rotation.z = 0.78;
    head.add(tuft);
  }
  const forelock = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.16, 8), darkMat);
  forelock.position.set(0.36, 0.72, 0);
  forelock.rotation.z = -0.78;

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), coatMat);
  skull.position.set(0.32, 0.52, 0);
  skull.scale.set(1.24, 0.94, 0.84);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), coatMat);
  jaw.scale.set(1.0, 0.95, 0.96);
  jaw.position.set(0.28, 0.41, 0);
  const muzzle = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 8, 12), muzzleMat);
  muzzle.rotation.z = Math.PI / 2 + 0.16;
  muzzle.position.set(0.56, 0.45, 0);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), darkMat);
  noseTip.position.set(0.69, 0.44, 0);
  noseTip.scale.set(0.66, 0.78, 1.0);
  // Nostrils + lip line
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), hoofMat);
    nostril.position.set(0.73, 0.46, s * 0.052);
    head.add(nostril);
  }
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.024, 8, 16), strapMat);
  bridle.rotation.y = Math.PI / 2;
  bridle.position.set(0.45, 0.48, 0);
  head.add(neck, forelock, skull, jaw, muzzle, noseTip, bridle);

  const earGeo = createCuppedEarGeo(0.54, 0.088);
  const earInGeo = createCuppedEarGeo(0.4, 0.052);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.position.set(0.24, 0.66, side * 0.115);
    ear.rotation.set(side * 0.22, side * 0.35, 0.24);
    const earIn = new THREE.Mesh(earInGeo, bellyMat);
    earIn.position.set(0.265, 0.68, side * 0.118);
    earIn.rotation.set(side * 0.22, side * 0.35, 0.24);
    head.add(ear, earIn);
    addLifelikeEye(head, 0.42, 0.58, side * 0.155, 0.044, '#181210', coat.body);
  }
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.05, 0);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.18, -0.14, 0),
    new THREE.Vector3(-0.34, -0.34, 0),
  ]);
  const tShaft = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.028, 7, false), coatMat);
  const tTuft = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.26, 8), darkMat);
  tTuft.rotation.z = 2.42;
  tTuft.position.set(-0.38, -0.4, 0);
  tail.add(tShaft, tTuft);
  body.add(tail);

  const makeLeg = (x: number, z: number, rear: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0.86, z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(rear ? 0.095 : 0.078, 0.3, 8, 12), coatMat);
    upper.position.set(rear ? -0.02 : 0.015, -0.17, 0);
    upper.rotation.z = rear ? 0.12 : -0.06;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), coatMat);
    knee.position.set(0.025, -0.38, 0);
    const cannon = new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.32, 8, 12), coatMat);
    cannon.position.set(0.02, -0.56, 0);
    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), darkMat);
    fetlock.position.set(0.02, -0.71, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.072, 0.11, 12), hoofMat);
    hoof.position.set(0.03, -0.79, 0);
    g.add(upper, knee, cannon, fetlock, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.44, 0.21, false);
  const rightLeg = makeLeg(0.44, -0.21, false);
  const rearLeftLeg = makeLeg(-0.46, 0.21, true);
  const rearRightLeg = makeLeg(-0.46, -0.21, true);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.62 };
}

function buildReindeer(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const furMat = makeAnimalFurMat('#7c4f31', '#e8d0b2', 0.92);
  const chestMat = makeAnimalFurMat('#ede1cd', '#ffffff', 0.95);
  const antlerMat = makeKeratinMat('#cbb799', 0.56, 0.18);
  const hoofMat = makeKeratinMat('#221b17', 0.34, 0.55);
  const harnessMat = makeClothMat(primary, '#ffd86a', 'velvet', 0.68);
  const bellMat = makeMat('#f0c246', 0.18, 0.92);
  const scarfMat = makeKnitMat(primary, secondary);

  // Contoured caribou/reindeer torso + shaggy winter chest ruff
  const torsoPts = [
    new THREE.Vector2(0.0, -0.68),
    new THREE.Vector2(0.27, -0.56),
    new THREE.Vector2(0.34, -0.26),
    new THREE.Vector2(0.31, 0.08),
    new THREE.Vector2(0.36, 0.4),
    new THREE.Vector2(0.28, 0.6),
    new THREE.Vector2(0.0, 0.66),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.rotateZ(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.y = 1.08;
  torso.scale.set(1.06, 0.98, 0.88);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), chestMat);
  chest.position.set(0.42, 1.08, 0);
  chest.scale.set(0.92, 1.12, 0.9);
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.048, 10, 18), harnessMat);
  harness.rotation.y = Math.PI / 2;
  harness.position.set(0.26, 1.08, 0);
  for (const bz of [-0.09, 0, 0.09]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), bellMat);
    bell.position.set(0.56, 0.85 + (bz === 0 ? -0.02 : 0.03), bz);
    body.add(bell);
  }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.056, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.rotation.z = -0.3;
  scarf.position.set(0.5, 1.38, 0);
  const blanket = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.56, 18, 1, false, 0, Math.PI * 1.25), harnessMat);
  blanket.rotation.set(0, 0, Math.PI / 2);
  blanket.rotation.x = -Math.PI * 0.625;
  blanket.position.set(-0.08, 1.08, 0);
  const trim = new THREE.Mesh(new THREE.CylinderGeometry(0.362, 0.362, 0.08, 18, 1, false, 0, Math.PI * 1.28), makeMat(secondary, 0.42, 0.35));
  trim.rotation.set(0, 0, Math.PI / 2);
  trim.rotation.x = -Math.PI * 0.64;
  trim.position.set(-0.34, 1.08, 0);
  body.add(torso, chest, harness, scarf, blanket, trim);
  addBibBadge(body, num, '#f0c246', -0.08, 1.12, 0.36, 0, 0.3);
  addBibBadge(body, num, '#f0c246', -0.08, 1.12, -0.36, Math.PI, 0.3);

  const head = new THREE.Group();
  head.position.set(0.52, 1.28, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0, 0),
    new THREE.Vector3(0.1, 0.28, 0),
    new THREE.Vector3(0.22, 0.56, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.165, 12, false), furMat);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12), furMat);
  skull.position.set(0.28, 0.59, 0);
  skull.scale.set(1.26, 0.9, 0.84);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.22, 8, 12), furMat);
  snout.rotation.z = Math.PI / 2 + 0.14;
  snout.position.set(0.49, 0.53, 0);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.082, 14, 12),
    makeMat('#ff2b3f', 0.1, 0.08, {
      clearcoat: 1.0,
      emissive: new THREE.Color('#ff1e33'),
      emissiveIntensity: 1.8,
      toneMapped: false,
    })
  );
  nose.position.set(0.62, 0.52, 0);
  head.add(neck, skull, snout, nose);

  const earGeo = createCuppedEarGeo(0.22, 0.072);
  for (const side of [-1, 1]) {
    // Organic curved branching antlers built with TubeGeometry
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.72, side * 0.11),
      new THREE.Vector3(0.08, 0.96, side * 0.22),
      new THREE.Vector3(0.14, 1.24, side * 0.34),
      new THREE.Vector3(0.28, 1.44, side * 0.36),
    ]);
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.12, 0.88, side * 0.18),
      new THREE.Vector3(0.28, 0.98, side * 0.22),
      new THREE.Vector3(0.4, 1.08, side * 0.18),
    ]);
    const crownCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.13, 1.18, side * 0.32),
      new THREE.Vector3(0.04, 1.38, side * 0.42),
    ]);
    head.add(
      new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.032, 7, false), antlerMat),
      new THREE.Mesh(new THREE.TubeGeometry(browCurve, 8, 0.02, 6, false), antlerMat),
      new THREE.Mesh(new THREE.TubeGeometry(crownCurve, 6, 0.018, 6, false), antlerMat)
    );
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(0.16, 0.68, side * 0.13);
    ear.rotation.set(side * 0.48, side * 0.4, 0.35);
    head.add(ear);
    addLifelikeEye(head, 0.37, 0.63, side * 0.138, 0.036, '#140f0c', '#7c4f31');
  }
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.15, 0);
  const tMesh = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), chestMat);
  tMesh.scale.set(1.42, 0.86, 0.82);
  tMesh.rotation.z = 0.45;
  tail.add(tMesh);
  body.add(tail);

  const makeLeg = (x: number, z: number, rear: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0.88, z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(rear ? 0.082 : 0.064, 0.34, 8, 12), furMat);
    upper.position.set(rear ? -0.02 : 0.015, -0.19, 0);
    upper.rotation.z = rear ? 0.12 : -0.06;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), furMat);
    knee.position.set(0.03, -0.4, 0);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.34, 8, 12), furMat);
    lower.position.set(0.02, -0.6, 0);
    // Cloven caribou hooves
    const hoofL = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.11, 8), hoofMat);
    hoofL.position.set(0.03, -0.8, 0.022);
    const hoofR = hoofL.clone();
    hoofR.position.z = -0.022;
    g.add(upper, knee, lower, hoofL, hoofR);
    return g;
  };
  const leftLeg = makeLeg(0.42, 0.19, false);
  const rightLeg = makeLeg(0.42, -0.19, false);
  const rearLeftLeg = makeLeg(-0.46, 0.19, true);
  const rearRightLeg = makeLeg(-0.46, -0.19, true);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.75 };
}

function buildUnicorn(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coatMat = makeAnimalFurMat('#fbf7f3', '#ede1f6', 0.58);
  const muzzleMat = makeAnimalFurMat('#f5e5ea', '#ffdde8', 0.64);
  const maneMat = makeClothMat(primary, '#fff6df', 'velvet', 0.74, secondary);
  const hornMat = makeMat('#f8dc7e', 0.12, 0.94, {
    emissive: new THREE.Color('#ffc442'),
    emissiveIntensity: 0.68,
    toneMapped: false,
  });
  const hoofMat = makeKeratinMat(secondary, 0.22, 0.56);
  const strapMat = makeKeratinMat('#f1d795', 0.3, 0.48);
  const rainbowColors = ['#ff6b9d', '#ffd166', '#6bcb77', '#4d96ff', '#c77dff'];

  // Contoured equine LatheGeometry torso (narrower waist, muscular hindquarters, deep chest)
  const torsoPts = [
    new THREE.Vector2(0.0, -0.72),
    new THREE.Vector2(0.28, -0.58),
    new THREE.Vector2(0.35, -0.26),
    new THREE.Vector2(0.31, 0.1),
    new THREE.Vector2(0.36, 0.42),
    new THREE.Vector2(0.29, 0.64),
    new THREE.Vector2(0.0, 0.72),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 18);
  torsoGeo.rotateZ(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, coatMat);
  torso.position.y = 1.08;
  torso.scale.set(1.06, 0.98, 0.88);
  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.54, 20, 1, false, 0, Math.PI * 1.25), maneMat);
  saddle.rotation.set(0, 0, Math.PI / 2);
  saddle.rotation.x = -Math.PI * 0.625;
  saddle.position.set(0, 1.08, 0);
  const sTrim = new THREE.Mesh(new THREE.CylinderGeometry(0.366, 0.366, 0.07, 20, 1, false, 0, Math.PI * 1.28), hornMat);
  sTrim.rotation.set(0, 0, Math.PI / 2);
  sTrim.rotation.x = -Math.PI * 0.64;
  sTrim.position.set(-0.26, 1.08, 0);
  const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 16), strapMat);
  chestStrap.rotation.y = Math.PI / 2;
  chestStrap.position.set(0.36, 1.08, 0);
  body.add(torso, saddle, sTrim, chestStrap);

  addBibBadge(body, num, primary, 0, 1.12, 0.36, 0, 0.32);
  addBibBadge(body, num, primary, 0, 1.12, -0.36, Math.PI, 0.32);

  // Muscular arched TubeGeometry neck + sculpted equine head + cupped ears + nostrils
  const head = new THREE.Group();
  head.position.set(0.54, 1.24, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, -0.02, 0),
    new THREE.Vector3(0.08, 0.28, 0),
    new THREE.Vector3(0.24, 0.58, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.185, 12, false), coatMat);
  // Flowing wind-swept rainbow mane ribbons
  for (let m = 0; m < 5; m++) {
    const mCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.06 + m * 0.06, 0.14 + m * 0.12, 0),
      new THREE.Vector3(-0.24 + m * 0.05, 0.12 + m * 0.13, (m % 2 === 0 ? 1 : -1) * 0.06),
      new THREE.Vector3(-0.42 + m * 0.04, 0.04 + m * 0.13, (m % 2 === 0 ? -1 : 1) * 0.05),
    ]);
    const strand = new THREE.Mesh(
      new THREE.TubeGeometry(mCurve, 14, 0.052, 8, false),
      makeMat(rainbowColors[m], 0.36, 0.06, { sheen: 0.78 })
    );
    head.add(strand);
  }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.205, 16, 14), coatMat);
  skull.position.set(0.32, 0.6, 0);
  skull.scale.set(1.26, 0.92, 0.84);
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), coatMat);
  jaw.scale.set(1.0, 0.95, 0.94);
  jaw.position.set(0.28, 0.49, 0);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.24, 8, 12), muzzleMat);
  snout.rotation.z = Math.PI / 2 + 0.16;
  snout.position.set(0.54, 0.54, 0);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), muzzleMat);
  noseTip.position.set(0.67, 0.52, 0);
  noseTip.scale.set(0.68, 0.76, 1.0);
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), hoofMat);
    nostril.position.set(0.7, 0.545, s * 0.048);
    head.add(nostril);
  }
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.64, 16), hornMat);
  horn.position.set(0.45, 0.94, 0);
  horn.rotation.z = -0.45;
  for (let r = 0; r < 5; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048 - r * 0.009, 0.011, 6, 12), hornMat);
    ring.position.set(0.36 + r * 0.048, 0.73 + r * 0.105, 0);
    ring.rotation.set(Math.PI / 2, -0.45, 0);
    head.add(ring);
  }
  const starGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.045, 1),
    makeMat('#fff2b2', 0.1, 0.2, { emissive: new THREE.Color('#ffd85c'), emissiveIntensity: 1.85, toneMapped: false })
  );
  starGem.position.set(0.6, 1.18, 0);
  head.add(neck, skull, jaw, snout, noseTip, horn, starGem);

  const earGeo = createCuppedEarGeo(0.26, 0.068);
  const earInGeo = createCuppedEarGeo(0.18, 0.042);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, coatMat);
    ear.position.set(0.23, 0.73, side * 0.115);
    ear.rotation.set(side * 0.2, side * 0.34, 0.24);
    const earIn = new THREE.Mesh(earInGeo, muzzleMat);
    earIn.position.set(0.25, 0.75, side * 0.116);
    earIn.rotation.set(side * 0.2, side * 0.34, 0.24);
    head.add(ear, earIn);
    addLifelikeEye(head, 0.42, 0.65, side * 0.145, 0.038, '#261c42', '#ede1f6');
  }
  body.add(head);

  // Flowing multi-ribbon S-curved rainbow tail
  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.14, 0);
  for (let t = 0; t < 4; t++) {
    const zOff = (t - 1.5) * 0.05;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, zOff * 0.4),
      new THREE.Vector3(-0.32, -0.06 - t * 0.03, zOff),
      new THREE.Vector3(-0.62, -0.26 - t * 0.04, -zOff * 0.7),
      new THREE.Vector3(-0.88, -0.34 - t * 0.05, zOff * 0.6),
    ]);
    const tFlow = new THREE.Mesh(
      new THREE.TubeGeometry(tCurve, 16, 0.058, 9, false),
      makeMat(rainbowColors[t], 0.36, 0.06, { sheen: 0.7 })
    );
    tail.add(tFlow);
  }
  body.add(tail);

  const makeLeg = (x: number, z: number, rear: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0.88, z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(rear ? 0.088 : 0.068, 0.32, 8, 12), coatMat);
    upper.position.set(rear ? -0.02 : 0.015, -0.18, 0);
    upper.rotation.z = rear ? 0.1 : -0.06;
    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), coatMat);
    knee.position.set(0.025, -0.4, 0);
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 8, 12), coatMat);
    lower.position.set(0.02, -0.6, 0);
    const fetlock = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), makeAnimalFurMat('#fff9fc', '#f5dcf0', 0.8));
    fetlock.position.set(0.01, -0.71, 0);
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.07, 0.11, 12), hoofMat);
    hoof.position.set(0.03, -0.8, 0);
    g.add(upper, knee, lower, fetlock, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.42, 0.19, false);
  const rightLeg = makeLeg(0.42, -0.19, false);
  const rearLeftLeg = makeLeg(-0.46, 0.19, true);
  const rearRightLeg = makeLeg(-0.46, -0.19, true);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.8 };
}

function buildDuck(_primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Smooth, glossy moulded rubber-duck finish with subtle individual yellow variations.
  const rubberPalette = ['#ffd52e', '#ffe15b', '#ffc928', '#ffdf48', '#f6d34b', '#ffe98b'];
  const rubberHex = rubberPalette[(num - 1) % rubberPalette.length];
  const plastic = (hex: string) => makeMat(hex, 0.17, 0.0, { clearcoat: 1.0, clearcoatRoughness: 0.055, envMapIntensity: 1.35 });
  const headMat = plastic(rubberHex);
  const bodyMat = plastic(rubberHex);
  const breastMat = plastic('#ffe56b');
  const wingBarMat = plastic(secondary);
  const billMat = plastic('#ff8b18');
  const nailMat = plastic('#f5a02b');
  const feetMat = plastic('#f28a24');

  // Sculpted hydrodynamic LatheGeometry duck hull (deep chest keel, curved back, tapered rump)
  const hullPts = [
    new THREE.Vector2(0.0, -0.74),
    new THREE.Vector2(0.22, -0.58),
    new THREE.Vector2(0.42, -0.26),
    new THREE.Vector2(0.48, 0.08),
    new THREE.Vector2(0.44, 0.42),
    new THREE.Vector2(0.28, 0.62),
    new THREE.Vector2(0.0, 0.68),
  ];
  const hullGeo = new THREE.LatheGeometry(hullPts, 18);
  hullGeo.rotateZ(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, bodyMat);
  hull.scale.set(1.06, 0.72, 0.86);
  hull.position.y = 0.36;

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), breastMat);
  breast.scale.set(0.95, 0.72, 0.82);
  breast.position.set(0.34, 0.38, 0);

  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.036, 8, 16),
    plastic('#ffe98b')
  );
  collar.rotation.x = Math.PI / 2 - 0.16;
  collar.position.set(0.46, 0.64, 0);

  // Rounded moulded tail and smooth toy-plastic wings (no feather geometry).
  const tail = new THREE.Group();
  tail.position.set(-0.62, 0.42, 0);
  const tailNub = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), bodyMat);
  tailNub.scale.set(1.25, 0.72, 0.86);
  tailNub.rotation.z = -0.38;
  tail.add(tailNub);

  const buildDuckWing = (side: number) => {
    const wing = new THREE.Group();
    wing.position.set(0.02, 0.42, side * 0.39);
    const mouldedWing = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), bodyMat);
    mouldedWing.scale.set(1.28, 0.46, 0.34);
    mouldedWing.rotation.y = side * 0.12;
    const accent = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), wingBarMat);
    accent.scale.set(1.15, 0.34, 0.18);
    accent.position.set(-0.035, 0.015, side * 0.025);
    wing.add(mouldedWing, accent);
    return wing;
  };
  const leftArm = buildDuckWing(1);
  const rightArm = buildDuckWing(-1);
  body.add(hull, breast, collar, tail, leftArm, rightArm);

  // Orange webbed paddling feet slightly visible at the waterline
  const webGeo = createWebbedFootGeo(0.28, 0.22);
  const footL = new THREE.Group();
  const legStL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.028, 0.24, 8), feetMat);
  legStL.position.set(-0.08, 0.16, 0.18);
  const webL = new THREE.Mesh(webGeo, feetMat);
  webL.position.set(-0.08, 0.045, 0.18);
  footL.add(legStL, webL);
  const footR = footL.clone();
  footR.children.forEach((c) => {
    c.position.z = -0.18;
  });
  body.add(footL, footR);

  // Clean racing bibs
  addBibBadge(body, num, secondary, 0.69, 0.42, 0, Math.PI / 2, 0.24);
  addBibBadge(body, num, secondary, -0.04, 0.52, 0.45, 0, 0.22, -0.2);
  addBibBadge(body, num, secondary, -0.04, 0.52, -0.45, Math.PI, 0.22, -0.2);

  // Arched S-curve TubeGeometry neck + sculpted duck head + realistic upper/lower bill with nostrils & nail tip
  const head = new THREE.Group();
  head.position.set(0.45, 0.72, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.02, -0.16, 0),
    new THREE.Vector3(-0.04, 0.0, 0),
    new THREE.Vector3(0.04, 0.14, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.135, 12, false), headMat);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), headMat);
  skull.scale.set(1.18, 0.94, 0.88);
  skull.position.set(0.06, 0.18, 0);

  // Distinct upper bill, lower mandible, keratin nail tip & nostrils
  const upperBill = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.22, 8, 12), billMat);
  upperBill.rotation.z = Math.PI / 2 + 0.08;
  upperBill.scale.set(0.48, 1.0, 1.38);
  upperBill.position.set(0.36, 0.14, 0);
  const lowerBill = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.18, 6, 10), billMat);
  lowerBill.rotation.z = Math.PI / 2 - 0.02;
  lowerBill.scale.set(0.36, 1.0, 1.18);
  lowerBill.position.set(0.33, 0.1, 0);
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), nailMat);
  nail.scale.set(0.95, 0.52, 1.0);
  nail.position.set(0.49, 0.132, 0);
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), nailMat);
    nostril.position.set(0.29, 0.168, s * 0.034);
    head.add(nostril);
  }
  head.add(neck, skull, upperBill, lowerBill, nail);
  for (const side of [-1, 1]) {
    addLifelikeEye(head, 0.18, 0.23, side * 0.168, 0.04, '#111014', rubberHex);
  }
  body.add(head);

  const wake = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.56, 0.9, 28),
    new THREE.MeshBasicMaterial({ color: '#eefcff', transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
  );
  outerRing.rotation.x = -Math.PI / 2;
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.58, 24),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.64, side: THREE.DoubleSide, depthWrite: false })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.01;
  const vWakeMat = new THREE.MeshBasicMaterial({ color: '#e6f9ff', transparent: true, opacity: 0.36, side: THREE.DoubleSide, depthWrite: false });
  const vLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.14), vWakeMat);
  vLeft.rotation.set(-Math.PI / 2, 0, 0.38);
  vLeft.position.set(-0.84, 0.005, 0.42);
  const vRight = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.14), vWakeMat);
  vRight.rotation.set(-Math.PI / 2, 0, -0.38);
  vRight.position.set(-0.84, 0.005, -0.42);
  wake.add(outerRing, innerRing, vLeft, vRight);
  wake.position.y = 0.045;
  root.add(wake);

  return { root, body, head, leftArm, rightArm, leftLeg: footL, rightLeg: footR, tail, wakeRing: wake, labelAnchorY: 1.92 };
}

function buildPenguin(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const isBellySlider = num % 2 === 0;

  const backMat = makeFeatherMat('#1a2232', '#3a4b6b', '#1a2232');
  const bellyMat = makeAnimalFurMat('#fbfdff', '#dcebf5', 0.88);
  const vestMat = makeClothMat(primary, '#fff6df', 'felt', 0.82);
  const neckGoldMat = makeFeatherMat('#e8a318', '#ffcf5c', '#e8a318');
  const beakMat = makeKeratinMat('#ff7a08', 0.22, 0.72);
  const hatMat = makeMat(primary, 0.18, 0.36, { clearcoat: 0.92, clearcoatRoughness: 0.1 });
  const visorMat = makeMat('#00d8ff', 0.08, 0.85, { emissive: new THREE.Color('#008cc8'), emissiveIntensity: 0.36, clearcoat: 1.0 });
  const scarfMat = makeKnitMat(primary, secondary);

  const bird = new THREE.Group();
  body.add(bird);

  if (isBellySlider) {
    const sledWood = makeKeratinMat('#7b4827', 0.52, 0.2);
    const sledDeck = new THREE.Mesh(makeRoundedBoxGeo(1.22, 0.08, 0.76, 0.03, 2), sledWood);
    sledDeck.position.y = 0.14;
    const brassMat = makeMat('#f0c24b', 0.18, 0.9);
    for (const side of [-1, 1]) {
      const rCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.62, 0.05, side * 0.34),
        new THREE.Vector3(0.48, 0.05, side * 0.34),
        new THREE.Vector3(0.76, 0.22, side * 0.34),
      ]);
      body.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 12, 0.038, 6, false), brassMat));
    }
    body.add(sledDeck);
    bird.rotation.z = -1.16;
    bird.position.set(-0.56, 0.62, 0);
  }

  const penguinProfile = [
    new THREE.Vector2(0.0, 0.24),
    new THREE.Vector2(0.36, 0.28),
    new THREE.Vector2(0.48, 0.56),
    new THREE.Vector2(0.47, 0.88),
    new THREE.Vector2(0.39, 1.18),
    new THREE.Vector2(0.31, 1.36),
    new THREE.Vector2(0.0, 1.38),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(penguinProfile, 22), backMat);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.49, 0.62, 20), vestMat);
  vest.position.y = 0.86;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), bellyMat);
  belly.scale.set(0.76, 1.24, 0.88);
  belly.position.set(0.2, 0.82, 0);
  const chestGlow = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), neckGoldMat);
  chestGlow.scale.set(0.65, 0.65, 0.92);
  chestGlow.position.set(0.26, 1.15, 0);
  // Emperor-style golden auricular neck crescents wrapping behind the cheeks
  for (const s of [-1, 1]) {
    const aur = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), neckGoldMat);
    aur.scale.set(0.75, 1.18, 0.55);
    aur.position.set(0.18, 1.24, s * 0.24);
    aur.rotation.y = s * -0.42;
    bird.add(aur);
  }
  bird.add(torso, vest, belly, chestGlow);

  // Sculpted hydrofoil flipper blades
  const flipperGeo = createFeatherBladeGeo(0.58, 0.19, 0.045);
  const leftArm = new THREE.Group();
  leftArm.position.set(0.02, 1.1, 0.46);
  const lf = new THREE.Mesh(flipperGeo, backMat);
  lf.rotation.set(0.58, Math.PI * 0.5, Math.PI + 0.18);
  lf.position.set(0, -0.02, 0.02);
  leftArm.add(lf);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.02, 1.1, -0.46);
  const rf = new THREE.Mesh(flipperGeo, backMat);
  rf.rotation.set(-0.58, Math.PI * 0.5, Math.PI + 0.18);
  rf.position.set(0, -0.02, -0.02);
  rightArm.add(rf);
  bird.add(leftArm, rightArm);

  // 3-blade splayed waterproof tail feather fan
  const tail = new THREE.Group();
  tail.position.set(-0.42, 0.5, 0);
  const tailBladeGeo = createFeatherBladeGeo(0.32, 0.11, 0.032);
  for (const a of [-0.36, 0, 0.36]) {
    const tMesh = new THREE.Mesh(tailBladeGeo, backMat);
    tMesh.rotation.set(0, a, 1.38);
    tMesh.position.set(-0.08, -0.02, a * 0.16);
    tail.add(tMesh);
  }
  bird.add(tail);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.082, 8, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0.04, 1.24, 0);
  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 6, 8), scarfMat);
  scarfTail.position.set(-0.2, 1.04, 0.34);
  scarfTail.rotation.set(0.25, 0, 0.58);
  scarfTail.scale.set(1.2, 1.0, 0.48);
  bird.add(scarf, scarfTail);

  addBibBadge(bird, num, secondary, 0.53, 0.72, 0, Math.PI / 2, 0.28);

  const head = new THREE.Group();
  head.position.set(0.06, 1.48, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), backMat);
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bellyMat);
  cheekL.position.set(0.2, -0.02, 0.14);
  const cheekR = cheekL.clone();
  cheekR.position.z = -0.14;
  // Split upper & lower keratin penguin beak
  const upperBeak = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.34, 10), beakMat);
  upperBeak.rotation.z = -Math.PI / 2 - 0.16;
  upperBeak.scale.set(0.84, 1.0, 0.78);
  upperBeak.position.set(0.38, 0.01, 0);
  const lowerBeak = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.24, 8), makeKeratinMat('#d65e00', 0.32, 0.52));
  lowerBeak.rotation.z = -Math.PI / 2 + 0.06;
  lowerBeak.position.set(0.34, -0.05, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.365, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hatMat);
  helmet.position.y = 0.04;
  // Twin sculpted ski-goggle lenses with elastic strap (replaces single bare torus)
  const strapMat = makeClothMat('#1a1f2a', '#2e384b', 'felt', 0.85);
  const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.03, 6, 22), strapMat);
  goggleStrap.rotation.x = Math.PI / 2;
  goggleStrap.position.set(0.0, 0.19, 0);
  head.add(goggleStrap);
  for (const s of [-1, 1]) {
    const gFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.055, 14), strapMat);
    gFrame.rotation.z = Math.PI / 2;
    gFrame.position.set(0.3, 0.2, s * 0.115);
    const gLens = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), visorMat);
    gLens.scale.set(0.45, 0.82, 1.0);
    gLens.position.set(0.328, 0.2, s * 0.115);
    head.add(gFrame, gLens);
  }
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 6), strapMat);
  bridge.rotation.x = Math.PI / 2;
  bridge.position.set(0.315, 0.2, 0);
  head.add(skull, cheekL, cheekR, upperBeak, lowerBeak, helmet, bridge);
  for (const side of [-1, 1]) {
    addLifelikeEye(head, 0.285, 0.085, side * 0.16, 0.058, '#0a0a0f');
  }
  bird.add(head);

  const webGeo = createWebbedFootGeo(0.32, 0.26);
  const makeFoot = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0.06, 0.28, side * 0.22);
    const foot = new THREE.Mesh(webGeo, beakMat);
    foot.position.set(-0.02, -0.23, 0);
    g.add(foot);
    return g;
  };
  const leftLeg = makeFoot(1);
  const rightLeg = makeFoot(-1);
  bird.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, tail, scarfTail, labelAnchorY: isBellySlider ? 1.85 : 2.38 };
}

function buildCar(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const paintMat = makeMat(primary, 0.16, 0.72, { clearcoat: 1.0, clearcoatRoughness: 0.06 });
  const trimMat = makeMat(secondary, 0.26, 0.5);
  const carbonMat = makeMat('#1b1f26', 0.44, 0.36);
  const tireMat = makeMat('#17181c', 0.88, 0.05);
  const rimMat = makeMat('#d6dde6', 0.18, 0.94);
  const visorMat = makeMat('#111622', 0.06, 0.92);

  // Sculpted Formula-style monocoque hull extruded sideways with sloped nose & curved engine cover
  const carShape = new THREE.Shape();
  carShape.moveTo(-0.84, 0.16);
  carShape.lineTo(1.2, 0.14);
  carShape.quadraticCurveTo(1.32, 0.22, 1.12, 0.32);
  carShape.lineTo(0.28, 0.48);
  carShape.lineTo(-0.18, 0.5);
  carShape.quadraticCurveTo(-0.28, 0.78, -0.52, 0.78);
  carShape.lineTo(-0.84, 0.48);
  carShape.closePath();
  const bodyGeo = new THREE.ExtrudeGeometry(carShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 14,
  });
  bodyGeo.translate(0, 0, -0.24);
  const chassis = new THREE.Mesh(bodyGeo, paintMat);

  const floorPlank = new THREE.Mesh(makeRoundedBoxGeo(1.98, 0.05, 0.98, 0.02, 2), carbonMat);
  floorPlank.position.set(0.02, 0.12, 0);
  const frontWing = new THREE.Mesh(makeRoundedBoxGeo(0.28, 0.05, 1.26, 0.02, 3), trimMat);
  frontWing.position.set(1.12, 0.14, 0);
  const rearWingTop = new THREE.Mesh(makeRoundedBoxGeo(0.24, 0.05, 1.08, 0.02, 3), trimMat);
  rearWingTop.position.set(-0.8, 0.82, 0);
  rearWingTop.rotation.z = 0.14;
  const rearWingLow = new THREE.Mesh(makeRoundedBoxGeo(0.18, 0.04, 1.0, 0.015, 2), carbonMat);
  rearWingLow.position.set(-0.78, 0.66, 0);
  const wingStrut = new THREE.Mesh(makeRoundedBoxGeo(0.18, 0.42, 0.07, 0.02, 2), carbonMat);
  wingStrut.position.set(-0.76, 0.58, 0);
  for (const side of [-1, 1]) {
    const fEnd = new THREE.Mesh(makeRoundedBoxGeo(0.36, 0.17, 0.04, 0.015, 2), paintMat);
    fEnd.position.set(1.1, 0.18, side * 0.62);
    const rEnd = new THREE.Mesh(makeRoundedBoxGeo(0.34, 0.35, 0.04, 0.015, 2), paintMat);
    rEnd.position.set(-0.78, 0.74, side * 0.54);
    body.add(fEnd, rEnd);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 16, Math.PI), carbonMat);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = -Math.PI / 2;
  halo.position.set(0.02, 0.64, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.175, 16, 12), trimMat);
  helmet.position.set(-0.04, 0.66, 0);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), visorMat);
  visor.position.set(0.03, 0.66, 0);
  visor.scale.set(0.75, 0.55, 0.88);
  for (const ez of [-0.14, 0.14]) {
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.22, 10), rimMat);
    exh.rotation.z = Math.PI / 2;
    exh.position.set(-0.84, 0.36, ez);
    body.add(exh);
  }
  const rainLight = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.036, 0.065, 8, 10),
    makeMat('#ff2a3a', 0.14, 0.1, {
      emissive: new THREE.Color('#ff1c2c'),
      emissiveIntensity: 2.3,
      toneMapped: false,
    })
  );
  rainLight.position.set(-0.84, 0.26, 0);
  body.add(chassis, floorPlank, frontWing, rearWingTop, rearWingLow, wingStrut, halo, helmet, visor, rainLight);

  for (const side of [-1, 1]) {
    const sidepod = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.66, 10, 14), paintMat);
    sidepod.rotation.z = Math.PI / 2;
    sidepod.scale.set(0.88, 1.0, 1.05);
    sidepod.position.set(-0.14, 0.28, side * 0.36);
    const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.08, 14), carbonMat);
    intake.rotation.z = Math.PI / 2;
    intake.position.set(0.24, 0.28, side * 0.36);
    const mirrorArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.14, 6, 8), carbonMat);
    mirrorArm.position.set(0.22, 0.5, side * 0.3);
    mirrorArm.rotation.x = side * 0.68;
    const mirrorCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), paintMat);
    mirrorCap.scale.set(1.2, 0.6, 1.15);
    mirrorCap.position.set(0.22, 0.55, side * 0.37);
    const headlight = new THREE.Mesh(
      new THREE.SphereGeometry(0.038, 10, 8),
      makeMat('#ffffff', 0.1, 0.05, {
        emissive: new THREE.Color('#eef7ff'),
        emissiveIntensity: 2.0,
        toneMapped: false,
      })
    );
    headlight.scale.set(0.7, 0.55, 1.4);
    headlight.position.set(1.06, 0.26, side * 0.18);
    body.add(sidepod, intake, mirrorArm, mirrorCap, headlight);
  }
  addBibBadge(body, num, secondary, -0.14, 0.3, 0.495, 0, 0.24);
  addBibBadge(body, num, secondary, -0.14, 0.3, -0.495, Math.PI, 0.24);
  addBibBadge(body, num, secondary, 0.52, 0.46, 0, Math.PI / 2, 0.28, -Math.PI / 2.3);

  const caliperMat = makeMat('#e02432', 0.25, 0.55);
  const wheels: THREE.Object3D[] = [];
  for (const [wx, wy, wz] of [[0.58, 0.24, 0.54], [0.58, 0.24, -0.54], [-0.58, 0.28, 0.56], [-0.58, 0.28, -0.56]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wy, wy, 0.22, 24), tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wy * 0.56, wy * 0.56, 0.24, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    const caliper = new THREE.Mesh(new THREE.TorusGeometry(wy * 0.38, 0.025, 6, 10, Math.PI * 0.75), caliperMat);
    caliper.position.z = wz > 0 ? 0.05 : -0.05;
    wg.add(tire, rim, caliper);
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, wy * 0.85, 6, 8), paintMat);
      spoke.rotation.z = (s * Math.PI) / 5;
      wg.add(spoke);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.27, 12), rimMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);
    body.add(wg);
    wheels.push(wg);
  }
  return { root, body, wheels, labelAnchorY: 1.56 };
}

function buildPolarBear(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Realistic arctic polar bear fur, wet leathery nose, keratin claws & tailored harness contrast
  const furTones = ['#f4f9fc', '#ebf3f8', '#f7f4ec', '#e5eff6'];
  const furMat = makeAnimalFurMat(furTones[(num - 1) % furTones.length], '#ffffff', 0.94);
  const bellyMat = makeAnimalFurMat('#fbfdff', '#d6e9f7', 0.95);
  const noseMat = makeKeratinMat('#171a20', 0.18, 0.88);
  const padMat = makeKeratinMat('#262930', 0.62, 0.1);
  const clawMat = makeKeratinMat('#1c1c20', 0.26, 0.62);
  const harnessMat = makeClothMat(primary, '#fff6df', 'felt', 0.8);
  const leatherMat = makeKeratinMat('#4a2d1b', 0.42, 0.34);
  const trimMat = makeClothMat(secondary, '#fff8eb', 'felt', 0.78);
  const brassMat = makeMat('#f0c246', 0.18, 0.92);

  // Contoured muscular polar bear torso (broad shoulders, tucked flanks, deep barrel chest, heavy hips)
  const bearPts = [
    new THREE.Vector2(0.0, -0.84),
    new THREE.Vector2(0.38, -0.68),
    new THREE.Vector2(0.46, -0.34),
    new THREE.Vector2(0.42, 0.04),
    new THREE.Vector2(0.5, 0.44),
    new THREE.Vector2(0.42, 0.72),
    new THREE.Vector2(0.0, 0.82),
  ];
  const torsoGeo = new THREE.LatheGeometry(bearPts, 20);
  torsoGeo.rotateZ(-Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.position.set(0.0, 0.94, 0);
  torso.scale.set(1.06, 1.0, 0.94);

  const shoulderHump = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), furMat);
  shoulderHump.scale.set(1.04, 1.0, 0.9);
  shoulderHump.position.set(0.36, 1.08, 0);

  // Layered chest fur ruff
  const ruffGeo = createFeatherBladeGeo(0.24, 0.16, 0.045);
  for (let i = -2; i <= 2; i++) {
    const tuft = new THREE.Mesh(ruffGeo, bellyMat);
    const a = i * 0.34;
    tuft.position.set(0.66, 0.98, Math.sin(a) * 0.32);
    tuft.rotation.set(a * 0.55, Math.PI * 0.5 - a * 0.45, Math.PI + 0.36);
    body.add(tuft);
  }

  // Tailored arctic racing harness + blanket saddle + leather chest strap + brass medallion
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.056, 10, 22), leatherMat);
  harness.rotation.y = Math.PI / 2;
  harness.position.set(0.32, 0.98, 0);

  const saddle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.47, 0.47, 0.64, 22, 1, false, 0, Math.PI * 1.26),
    harnessMat
  );
  saddle.rotation.set(0, 0, Math.PI / 2);
  saddle.rotation.x = -Math.PI * 0.63;
  saddle.position.set(-0.08, 0.96, 0);

  const saddleTrim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.484, 0.484, 0.09, 22, 1, false, 0, Math.PI * 1.28),
    trimMat
  );
  saddleTrim.rotation.set(0, 0, Math.PI / 2);
  saddleTrim.rotation.x = -Math.PI * 0.64;
  saddleTrim.position.set(-0.36, 0.96, 0);

  const breastCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.045, 16), brassMat);
  breastCrest.rotation.z = Math.PI / 2;
  breastCrest.position.set(0.82, 0.89, 0);

  // High-contrast arctic team scarf ring so polar bears pop against snowy fjords
  const collarScarf = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.068, 8, 20), harnessMat);
  collarScarf.rotation.y = Math.PI / 2;
  collarScarf.rotation.x = 0.22;
  collarScarf.position.set(0.68, 1.12, 0);

  body.add(torso, shoulderHump, harness, saddle, saddleTrim, breastCrest, collarScarf);
  addBibBadge(body, num, secondary, -0.06, 0.98, 0.49, 0, 0.36);
  addBibBadge(body, num, secondary, -0.06, 0.98, -0.49, Math.PI, 0.36);

  // Articulated powerful neck & anatomical polar bear head (brow, cheeks, jaw, wet nose & nostrils)
  const head = new THREE.Group();
  head.position.set(0.68, 1.12, 0);
  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.06, -0.02, 0),
    new THREE.Vector3(0.18, 0.08, 0),
    new THREE.Vector3(0.42, 0.17, 0),
  ]);
  const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 10, 0.255, 14, false), furMat);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), furMat);
  skull.scale.set(1.18, 0.94, 0.92);
  skull.position.set(0.44, 0.18, 0);
  const snout = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.25, 10, 14), furMat);
  snout.rotation.z = Math.PI / 2 + 0.1;
  snout.scale.set(0.86, 1.0, 0.94);
  snout.position.set(0.68, 0.125, 0);
  const lowerJaw = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.18, 8, 10), bellyMat);
  lowerJaw.rotation.z = Math.PI / 2 + 0.02;
  lowerJaw.position.set(0.64, 0.04, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), noseMat);
  nose.scale.set(0.76, 0.72, 1.02);
  nose.position.set(0.86, 0.15, 0);
  for (const s of [-1, 1]) {
    const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), padMat);
    nostril.position.set(0.91, 0.158, s * 0.036);
    head.add(nostril);
  }
  const muzzleLine = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.013, 6, 12, Math.PI), padMat);
  muzzleLine.rotation.set(0, Math.PI / 2, Math.PI);
  muzzleLine.position.set(0.81, 0.068, 0);
  head.add(neck, skull, snout, lowerJaw, nose, muzzleLine);

  const earGeo = createCuppedEarGeo(0.15, 0.105);
  const earInGeo = createCuppedEarGeo(0.1, 0.064);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, furMat);
    ear.position.set(0.32, 0.36, side * 0.21);
    ear.rotation.set(side * 0.26, side * 0.4, 0.15);
    const earInner = new THREE.Mesh(earInGeo, makeAnimalFurMat('#d9c1c6', '#f2e4e8', 0.9));
    earInner.position.set(0.34, 0.37, side * 0.212);
    earInner.rotation.set(side * 0.26, side * 0.4, 0.15);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.08, 6, 8), furMat);
    brow.rotation.x = Math.PI / 2 + side * -0.14;
    brow.position.set(0.56, 0.31, side * 0.175);
    head.add(ear, earInner, brow);
    addLifelikeEye(head, 0.57, 0.255, side * 0.18, 0.042, '#14171d', '#f0f6fa');
  }
  body.add(head);

  // Short fluffy arctic bear tail
  const tail = new THREE.Group();
  tail.position.set(-0.84, 1.02, 0);
  const tailPuff = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bellyMat);
  tailPuff.scale.set(1.15, 0.9, 0.9);
  tail.add(tailPuff);
  body.add(tail);

  // 4 thick muscular bear legs + wide padded paws with 4 distinct toes & curved claws
  const makeLeg = (x: number, z: number, rear: boolean) => {
    const g = new THREE.Group();
    g.position.set(x, 0.72, z);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(rear ? 0.165 : 0.15, 0.36, 10, 14), furMat);
    upper.position.set(rear ? -0.02 : 0, -0.23, 0);
    upper.rotation.z = rear ? 0.1 : -0.04;
    const lower = new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 8, 12), furMat);
    lower.position.set(0.03, -0.46, 0);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.155, 12, 10), furMat);
    paw.scale.set(1.28, 0.56, 1.08);
    paw.position.set(0.09, -0.62, 0);
    const palmPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 6), padMat);
    palmPad.scale.set(1.15, 0.35, 1.0);
    palmPad.position.set(0.08, -0.67, 0);
    g.add(upper, lower, paw, palmPad);
    for (let c = -1.5; c <= 1.5; c += 1) {
      const tz = c * 0.044;
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.042, 7, 6), furMat);
      toe.position.set(0.22, -0.635, tz);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.072, 6), clawMat);
      claw.rotation.z = -Math.PI * 0.48;
      claw.position.set(0.28, -0.648, tz);
      g.add(toe, claw);
    }
    return g;
  };
  const leftLeg = makeLeg(0.42, 0.28, false);
  const rightLeg = makeLeg(0.42, -0.28, false);
  const rearLeftLeg = makeLeg(-0.46, 0.28, true);
  const rearRightLeg = makeLeg(-0.46, -0.28, true);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.04 };
}

function buildNutcracker(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Tactile painted turned-wood & royal velvet materials matching the Nutcracker artwork
  const coatMat = makeClothMat(primary, '#ffd97a', 'velvet', 0.68);
  const pantsMat = makeClothMat('#f5efe2', '#d9ceb8', 'felt', 0.82);
  const woodSkinMat = makeMat('#f1cbb0', 0.44, 0.02, { clearcoat: 0.36, clearcoatRoughness: 0.38 });
  const ivoryMat = makeMat('#fffdf6', 0.28, 0.04, { clearcoat: 0.4 });
  const goldMat = makeMat('#f5cb5c', 0.18, 0.92, { clearcoat: 0.6 });
  const bootMat = makeMat('#1a1d26', 0.24, 0.18, { clearcoat: 0.55 });
  const shakoMat = makeClothMat('#1b1f29', '#3b4254', 'velvet', 0.86);
  const hairMat = makeClothMat('#faf6ee', '#dce2ec', 'felt', 0.92);
  const blushMat = makeMat('#e86a7c', 0.65, 0.0);
  const plumeMat = makeClothMat(secondary === '#ffffff' ? '#e61938' : secondary, '#fff4cc', 'felt', 0.84);

  // Rounded painted base plinth (subtle toy-soldier feel)
  const makeBootLeg = (zOff: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 0.52, zOff);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.34, 14), pantsMat);
    thigh.position.y = -0.17;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.122, 0.06, 14), goldMat);
    cuff.position.y = -0.34;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.105, 0.24, 14), bootMat);
    boot.position.y = -0.42;
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), bootMat);
    toe.scale.set(1.38, 0.72, 0.95);
    toe.position.set(0.08, -0.5, 0);
    legPivot.add(thigh, cuff, boot, toe);
    return legPivot;
  };
  const leftLeg = makeBootLeg(0.17);
  const rightLeg = makeBootLeg(-0.17);
  body.add(leftLeg, rightLeg);

  // Sculpted hourglass wooden toy-soldier tunic (broad shoulders, cinched waist, flared coattails!)
  const tunicPts = [
    new THREE.Vector2(0.0, 0.44),
    new THREE.Vector2(0.36, 0.46),
    new THREE.Vector2(0.32, 0.6),
    new THREE.Vector2(0.26, 0.72),
    new THREE.Vector2(0.31, 0.96),
    new THREE.Vector2(0.355, 1.2),
    new THREE.Vector2(0.24, 1.28),
    new THREE.Vector2(0.0, 1.28),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(tunicPts, 24), coatMat);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.295, 0.095, 22), bootMat);
  belt.position.y = 0.7;
  const buckle = new THREE.Mesh(makeRoundedBoxGeo(0.08, 0.125, 0.17, 0.02, 2), goldMat);
  buckle.position.set(0.29, 0.7, 0);
  // Diagonal gold officer bandolier sash across chest
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 8, 24), goldMat);
  sash.position.set(0.01, 0.98, 0);
  sash.rotation.set(0.68, Math.PI / 2, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.11, 20), goldMat);
  collar.position.y = 1.29;
  body.add(torso, belt, buckle, sash, collar);

  // Gold frogs / chest braids
  for (let i = 0; i < 3; i++) {
    const by = 0.85 + i * 0.14;
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), goldMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(0.31, by, 0);
    body.add(bar);
    for (const s of [-0.15, 0.15]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), goldMat);
      btn.position.set(0.31, by, s);
      body.add(btn);
    }
  }

  // Ornate shoulder epaulettes
  for (const s of [-1, 1]) {
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), goldMat);
    ep.scale.set(1.0, 0.52, 1.35);
    ep.position.set(0, 1.24, s * 0.35);
    body.add(ep);
  }

  // Bib badge cleanly on jacket back so number reads from broadcast chase angle
  addBibBadge(body, num, primary, -0.32, 0.92, 0, -Math.PI / 2, 0.34);

  // Arms + royal brass baton
  const makeArm = (s: number, withBaton: boolean) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 1.18, s * 0.37);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.088, 0.44, 14), coatMat);
    sleeve.position.y = -0.22;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.07, 14), goldMat);
    cuff.position.y = -0.43;
    const glove = buildArticulatedHand(hairMat, s, 1.12, 'gloved', '#f5cb5c');
    glove.position.y = -0.44;
    armPivot.add(sleeve, cuff, glove);
    if (withBaton) {
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.72, 10), goldMat);
      shaft.rotation.z = -0.45;
      shaft.position.set(0.18, -0.36, 0.06);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), goldMat);
      orb.position.set(0.34, -0.04, 0.06);
      armPivot.add(shaft, orb);
    }
    return armPivot;
  };
  const leftArm = makeArm(1, true);
  const rightArm = makeArm(-1, false);
  body.add(leftArm, rightArm);

  // Expressive sculpted Nutcracker head with rosy cheeks, mustache, beard & tall shako hat
  const head = new THREE.Group();
  head.position.set(0, 1.54, 0);
  body.add(head);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 18), woodSkinMat);
  cranium.scale.set(1.0, 1.04, 0.98);
  head.add(cranium);

  // Classic curved wooden nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), woodSkinMat);
  nose.scale.set(1.25, 0.9, 0.85);
  nose.position.set(0.28, 0.0, 0);
  head.add(nose);

  // Expressive sculpted Nutcracker eyes with royal irises, eyelids & curled locks
  addSculptedEars(head, 0.02, 0.278, woodSkinMat, 0.9, false);
  const nutExpr: FaceExpression = num % 2 === 0 ? 'determined' : 'cheerful';
  for (const s of [-1, 1]) {
    addDetailedEye(head, 0.246, 0.082, s * 0.105, s, '#2563a8', hairMat, woodSkinMat, 1.0, nutExpr);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), blushMat);
    cheek.scale.set(0.42, 0.78, 1.0);
    cheek.position.set(0.245, -0.02, s * 0.18);
    const curl = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.042, 0.28, 12), hairMat);
    curl.position.set(-0.04, -0.04, s * 0.27);
    head.add(cheek, curl);
  }

  // Classic carved wooden Nutcracker hinged jaw plate with upper & lower ivory teeth slats
  const mouthCavity = new THREE.Mesh(makeRoundedBoxGeo(0.08, 0.085, 0.18, 0.012, 1), bootMat);
  mouthCavity.position.set(0.255, -0.145, 0);
  head.add(mouthCavity);
  for (let ti = -1.5; ti <= 1.5; ti += 1) {
    const tooth = new THREE.Mesh(makeRoundedBoxGeo(0.036, 0.044, 0.034, 0.008, 1), ivoryMat);
    tooth.position.set(0.282, -0.125, ti * 0.04);
    const toothLow = tooth.clone();
    toothLow.position.y = -0.168;
    head.add(tooth, toothLow);
  }
  const jawBlock = new THREE.Mesh(makeRoundedBoxGeo(0.11, 0.085, 0.2, 0.022, 2), woodSkinMat);
  jawBlock.position.set(0.24, -0.215, 0);
  head.add(jawBlock);

  // Sculpted handlebar mustache + tapered layered wooden beard (replaces flat box!)
  for (const s of [-1, 1]) {
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), hairMat);
    stache.scale.set(0.85, 0.56, 1.65);
    stache.position.set(0.265, -0.072, s * 0.1);
    stache.rotation.x = s * -0.28;
    head.add(stache);
  }
  const beardPts = [
    new THREE.Vector2(0.0, -0.18),
    new THREE.Vector2(0.125, -0.02),
    new THREE.Vector2(0.105, 0.08),
    new THREE.Vector2(0.068, 0.16),
    new THREE.Vector2(0.0, 0.18),
  ];
  const beardGeo = new THREE.LatheGeometry(beardPts, 10);
  const beard = new THREE.Mesh(beardGeo, hairMat);
  beard.scale.set(0.55, 0.85, 1.0);
  beard.position.set(0.24, -0.26, 0);
  beard.rotation.z = 0.08;
  // Brass chinstrap framing the carved wooden cheeks
  const chinStrap = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.015, 6, 18, Math.PI), goldMat);
  chinStrap.rotation.set(0, Math.PI / 2, Math.PI * 0.82);
  chinStrap.position.set(0.04, 0.02, 0);
  head.add(beard, chinStrap);

  // Tall regal bearskin shako crown with brass visor, medallion & bright plume
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.295, 0.56, 22), shakoMat);
  hatBase.position.y = 0.43;
  const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.308, 0.308, 0.065, 22), goldMat);
  hatBand.position.y = 0.2;
  const hatMedallion = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), goldMat);
  hatMedallion.scale.set(0.45, 1.0, 1.0);
  hatMedallion.position.set(0.31, 0.42, 0);
  const plume = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), plumeMat);
  plume.scale.set(0.85, 1.7, 0.85);
  plume.position.set(0.29, 0.64, 0);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.31, 0.035, 16, 1, false, -Math.PI * 0.4, Math.PI * 0.8), bootMat);
  visor.position.set(0.07, 0.18, 0);
  head.add(hatBase, hatBand, hatMedallion, plume, visor);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.55 };
}

/**
 * Adds bespoke sculpted metallic championship bracers (wrist cuffs/gauntlets),
 * matching ankle/hoof/paw wraps, glowing trim studs, and polished wheel hubs
 * to EVERY racer rig — fitted precisely to each limb's actual bounding box so
 * nothing ever floats or clips.
 */
const _sharedBracerGeoCache: {
  cuff?: THREE.LatheGeometry;
  ring?: THREE.TorusGeometry;
  gem?: THREE.OctahedronGeometry;
  bezel?: THREE.TorusGeometry;
  rivet?: THREE.SphereGeometry;
  wheelCap?: THREE.OctahedronGeometry;
  collarRing?: THREE.TorusGeometry;
  crestPlate?: THREE.CylinderGeometry;
  crestBezel?: THREE.TorusGeometry;
} = {};

const _sharedBracerMatCache = new Map<string, THREE.MeshPhysicalMaterial>();

function getSharedBracerMat(key: string, build: () => THREE.MeshPhysicalMaterial): THREE.MeshPhysicalMaterial {
  let mat = _sharedBracerMatCache.get(key);
  if (!mat) {
    mat = build();
    mat.userData.sharedAsset = true;
    _sharedBracerMatCache.set(key, mat);
  }
  return mat;
}

function getSharedBracerGeos() {
  if (!_sharedBracerGeoCache.cuff) {
    // Normalized unit flared cuff profile (radius ~1, height ~1 centered on Y=0)
    const bracerPts = [
      new THREE.Vector2(0.88, -0.5),
      new THREE.Vector2(1.04, -0.36),
      new THREE.Vector2(0.98, 0.0),
      new THREE.Vector2(1.08, 0.36),
      new THREE.Vector2(0.92, 0.5),
    ];
    _sharedBracerGeoCache.cuff = new THREE.LatheGeometry(bracerPts, 16);
    _sharedBracerGeoCache.ring = new THREE.TorusGeometry(1.06, 0.14, 6, 16);
    _sharedBracerGeoCache.gem = new THREE.OctahedronGeometry(0.26, 0);
    _sharedBracerGeoCache.bezel = new THREE.TorusGeometry(0.28, 0.075, 6, 12);
    _sharedBracerGeoCache.rivet = new THREE.SphereGeometry(0.12, 6, 5);
    _sharedBracerGeoCache.wheelCap = new THREE.OctahedronGeometry(0.055, 0);
    _sharedBracerGeoCache.collarRing = new THREE.TorusGeometry(0.24, 0.018, 6, 16);
    _sharedBracerGeoCache.crestPlate = new THREE.CylinderGeometry(0.11, 0.11, 0.032, 16);
    _sharedBracerGeoCache.crestBezel = new THREE.TorusGeometry(0.115, 0.016, 6, 16);
    Object.values(_sharedBracerGeoCache).forEach((g) => {
      if (g) g.userData.sharedAsset = true;
    });
  }
  return _sharedBracerGeoCache as Required<typeof _sharedBracerGeoCache>;
}

/**
 * Adds bespoke sculpted metallic championship bracers (wrist cuffs/gauntlets),
 * matching ankle/hoof/paw wraps, glowing trim studs, and polished wheel hubs
 * to EVERY racer rig — using shared cached geometries & materials so even
 * 100 racers render smoothly on mobile with zero WebGL bloat.
 */
function attachChampionshipBracersAndTrim(
  parts: RigParts,
  theme: RaceThemeId,
  primary: string,
  secondary: string,
  index: number
): void {
  const geos = getSharedBracerGeos();
  const goldMat = getSharedBracerMat('gold', () =>
    makeMat('#f8d264', 0.16, 0.94, {
      emissive: '#6e4c05',
      emissiveIntensity: 0.18,
      clearcoat: 0.85,
    })
  );
  const enamelMat = getSharedBracerMat(`enamel:${primary}`, () =>
    makeMat(primary, 0.2, 0.36, { clearcoat: 0.92, clearcoatRoughness: 0.14 })
  );
  const accentHex = secondary === '#ffffff' ? '#e8b948' : secondary;
  const accentMat = getSharedBracerMat(`accent:${accentHex}`, () =>
    makeMat(accentHex, 0.22, 0.55, { clearcoat: 0.88 })
  );
  const gemColors = ['#ff3b5c', '#38d9ff', '#ffd84d', '#4ef09c', '#c77dff'];
  const gemHex = gemColors[index % gemColors.length];
  const gemMat = getSharedBracerMat(`gem:${gemHex}`, () =>
    makeMat(gemHex, 0.08, 0.22, {
      emissive: gemHex,
      emissiveIntensity: 0.65,
      clearcoat: 1.0,
    })
  );

  const localBox = new THREE.Box3();
  const meshBox = new THREE.Box3();
  const inv = new THREE.Matrix4();
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();

  // Helper to wrap a limb with a beveled enameled bracer cuff + twin gold trim rings + gem rivets
  const fitBracerOnLimb = (limb: THREE.Object3D | undefined, yFraction: number, heightFactor: number, padScale: number) => {
    if (!limb) return;
    limb.updateMatrixWorld(true);
    const det = limb.matrixWorld.determinant();
    if (!Number.isFinite(det) || Math.abs(det) < 1e-8) return;
    inv.copy(limb.matrixWorld).invert();
    localBox.makeEmpty();
    let meshCount = 0;
    limb.traverse((child) => {
      const m = child as THREE.Mesh;
      if (m.isMesh && m.geometry) {
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        if (m.geometry.boundingBox) {
          meshBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
          localBox.union(meshBox);
          meshCount++;
        }
      }
    });
    if (meshCount === 0 || localBox.isEmpty()) return;

    localBox.getSize(size);
    localBox.getCenter(center);
    if (!Number.isFinite(size.y) || size.y <= 0.001) return;

    const radial = Math.max(0.052, Math.min(0.22, Math.max(size.x, size.z) * 0.44 * padScale));
    const cuffH = Math.max(0.055, Math.min(0.16, size.y * heightFactor));
    const cuffY = localBox.min.y + size.y * yFraction;

    const group = new THREE.Group();
    group.position.set(center.x, cuffY, center.z);

    // Sculpted flared bracer sleeve (shared unit LatheGeometry scaled precisely to limb)
    const cuff = new THREE.Mesh(geos.cuff, enamelMat);
    cuff.scale.set(radial, cuffH, radial);
    group.add(cuff);

    // Twin gleaming beveled gold trim collars
    const ringTop = new THREE.Mesh(geos.ring, goldMat);
    ringTop.rotation.x = Math.PI / 2;
    ringTop.scale.set(radial, radial, radial);
    ringTop.position.y = cuffH * 0.42;
    const ringBot = new THREE.Mesh(geos.ring, goldMat);
    ringBot.rotation.x = Math.PI / 2;
    ringBot.scale.set(radial * 0.96, radial * 0.96, radial);
    ringBot.position.y = -cuffH * 0.42;
    group.add(ringTop, ringBot);

    // Faceted gemstone clasp & opposing metallic rivet studs around the bracer
    const gem = new THREE.Mesh(geos.gem, gemMat);
    gem.scale.setScalar(radial);
    gem.position.set(radial * 1.06, 0, 0);
    const bezel = new THREE.Mesh(geos.bezel, goldMat);
    bezel.rotation.y = Math.PI / 2;
    bezel.scale.setScalar(radial);
    bezel.position.set(radial * 1.02, 0, 0);
    group.add(gem, bezel);

    for (const ang of [Math.PI * 0.5, Math.PI, -Math.PI * 0.5]) {
      const rivet = new THREE.Mesh(geos.rivet, accentMat);
      rivet.scale.setScalar(radial);
      rivet.position.set(Math.cos(ang) * radial * 1.02, 0, Math.sin(ang) * radial * 1.02);
      group.add(rivet);
    }

    limb.add(group);
  };

  // 1. Ornate wrist bracers / gauntlets on arms (biped & character racers)
  const armPad = theme === 'penguin' ? 0.72 : theme === 'polarbear' ? 0.92 : theme === 'turkey' || theme === 'duck' ? 0.65 : 1.04;
  fitBracerOnLimb(parts.leftArm, theme === 'penguin' || theme === 'duck' || theme === 'turkey' ? 0.48 : 0.3, 0.26, armPad);
  fitBracerOnLimb(parts.rightArm, theme === 'penguin' || theme === 'duck' || theme === 'turkey' ? 0.48 : 0.3, 0.26, armPad);

  // 2. Matching ankle bracers / racing hoof guards on legs (all bipeds & quadrupeds)
  const isQuadruped = theme === 'reindeer' || theme === 'unicorn' || theme === 'donkey' || theme === 'polarbear';
  const legFrac = isQuadruped ? 0.24 : 0.3;
  const legPad = isQuadruped ? 0.96 : 1.02;
  if (theme !== 'duck') {
    fitBracerOnLimb(parts.leftLeg, legFrac, 0.22, legPad);
    fitBracerOnLimb(parts.rightLeg, legFrac, 0.22, legPad);
    fitBracerOnLimb(parts.rearLeftLeg, legFrac, 0.22, legPad);
    fitBracerOnLimb(parts.rearRightLeg, legFrac, 0.22, legPad);
  }

  // 3. Gleaming gold spinner hubs & trim rings on wheeled vehicles (cars, trains, cupcakes)
  if (parts.wheels && parts.wheels.length > 0 && theme !== 'cake') {
    for (const wg of parts.wheels) {
      const cap = new THREE.Mesh(geos.wheelCap, goldMat);
      cap.position.z = wg.position.z >= 0 ? 0.09 : -0.09;
      wg.add(cap);
    }
  }

  // 4. Championship crest gem pin at the base of the head/collar or front emblem on vehicles/treats
  if (parts.head && theme !== 'snowman') {
    const collarRing = new THREE.Mesh(geos.collarRing, goldMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, -0.22, 0);
    parts.head.add(collarRing);
  }
  if (!parts.leftArm && !parts.rightArm && theme !== 'cake') {
    // Sleek enameled championship crest medallion with gold bezel for vehicles, sleighs, trains & treats
    const emblem = new THREE.Group();
    emblem.position.set(
      theme === 'train' ? 0.92 : theme === 'sleigh' ? 0.88 : theme === 'car' ? 0.94 : 0.44,
      theme === 'tree' ? 0.56 : theme === 'candy' ? 0.58 : 0.62,
      0
    );
    emblem.rotation.y = Math.PI / 2;
    const plate = new THREE.Mesh(geos.crestPlate, enamelMat);
    plate.rotation.x = Math.PI / 2;
    const bezel = new THREE.Mesh(geos.crestBezel, goldMat);
    const gem = new THREE.Mesh(geos.wheelCap, gemMat);
    gem.position.z = 0.024;
    emblem.add(plate, bezel, gem);
    parts.body.add(emblem);
  }

  // 5. Crisp finish polish: only refine non-shared materials to avoid mutating cached assets
  parts.body.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (
      m.isMesh &&
      m.material instanceof THREE.MeshPhysicalMaterial &&
      !m.material.userData?.sharedAsset
    ) {
      if (m.material.metalness > 0.35 && m.material.roughness > 0.22) {
        m.material.roughness = Math.max(0.16, m.material.roughness * 0.84);
      }
      m.material.envMapIntensity = Math.max(
        m.material.envMapIntensity,
        m.material.metalness > 0.3 ? 1.55 : 1.12
      );
    }
  });
}


/**
 * Deterministic visual identity layer. Each lane receives a distinct silhouette accent,
 * scale and colour treatment so large fields do not look like repeated copies.
 * Shared geometry/material caches keep the extra detail inexpensive on mobile.
 */
const _identityGeometries: THREE.BufferGeometry[] = [];
const _identityMaterials = new Map<string, THREE.MeshStandardMaterial>();
let _identityStudGeometry: THREE.SphereGeometry | null = null;
function getIdentityGeometry(variant: number): THREE.BufferGeometry {
  if (!_identityGeometries[variant]) {
    const shapes: Array<() => THREE.BufferGeometry> = [
      () => new THREE.ConeGeometry(0.14, 0.32, 5),
      () => new THREE.SphereGeometry(0.145, 12, 10),
      () => new THREE.TorusGeometry(0.14, 0.035, 8, 18),
      () => new THREE.CapsuleGeometry(0.07, 0.22, 4, 8),
      () => new THREE.CylinderGeometry(0.045, 0.11, 0.27, 7),
      () => new THREE.DodecahedronGeometry(0.14, 0),
      () => new THREE.ConeGeometry(0.11, 0.28, 4),
      () => new THREE.TorusKnotGeometry(0.09, 0.035, 32, 6, 2, 3),
      () => new THREE.SphereGeometry(0.12, 10, 8),
      () => new THREE.CylinderGeometry(0.11, 0.07, 0.22, 6),
      () => new THREE.ConeGeometry(0.12, 0.3, 7),
      () => new THREE.TorusGeometry(0.1, 0.055, 7, 14),
      () => new THREE.CapsuleGeometry(0.055, 0.3, 4, 7),
      () => new THREE.SphereGeometry(0.13, 8, 12),
      () => new THREE.CylinderGeometry(0.035, 0.13, 0.3, 5),
      () => new THREE.TorusKnotGeometry(0.1, 0.025, 24, 5, 3, 2),
    ];
    const geo = shapes[variant % shapes.length]();
    geo.userData.sharedAsset = true;
    _identityGeometries[variant] = geo;
  }
  return _identityGeometries[variant];
}
function getIdentityMaterial(hex: string): THREE.MeshStandardMaterial {
  let mat = _identityMaterials.get(hex);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.28, metalness: 0.24 });
    mat.userData.sharedAsset = true;
    _identityMaterials.set(hex, mat);
  }
  return mat;
}
function addRacerIdentityDetails(parts: RigParts, theme: RaceThemeId, primary: string, secondary: string, index: number): void {
  const anchor = parts.head ?? parts.body;
  // A large-period deterministic identity seed: no small 16- or 52-racer visual cycle.
  const seed = Math.abs(Math.trunc(index));
  const variant = (seed * 7 + Math.floor(seed / 16) * 11) % 16;
  const hue = (seed * 137.50776405) % 360;
  const accentHex = new THREE.Color().setHSL(hue / 360, 0.78, 0.52 + (seed % 5) * 0.035).lerp(new THREE.Color(primary), 0.22).getStyle();
  const trimHex = new THREE.Color().setHSL(((hue + 167) % 360) / 360, 0.82, 0.58).lerp(new THREE.Color(secondary), 0.18).getStyle();
  const identityMat = getIdentityMaterial(accentHex);
  const scale = 0.68 + ((seed * 73) % 997) / 997 * 0.62;
  const topper = new THREE.Mesh(getIdentityGeometry(variant), identityMat);
  topper.position.set((((seed * 37) % 101) / 100 - 0.5) * 0.22, parts.head ? 0.27 : (theme === 'car' || theme === 'train' ? 0.58 : 0.72), (((seed * 53) % 97) / 96 - 0.5) * 0.16);
  topper.rotation.set(((seed * 29) % 251) / 250 * 0.72, ((seed * 47) % 359) / 359 * Math.PI * 2, (((seed * 61) % 241) / 240 - 0.5) * 0.72);
  topper.scale.set(scale * (0.78 + ((seed * 17) % 223) / 223 * 0.48), scale * (0.82 + ((seed * 31) % 227) / 227 * 0.42), scale * (0.76 + ((seed * 43) % 229) / 229 * 0.5));
  topper.castShadow = false;
  topper.receiveShadow = false;
  anchor.add(topper);

  // Small contrasting identity studs add another visible cue without changing race physics.
  if (!_identityStudGeometry) {
    _identityStudGeometry = new THREE.SphereGeometry(0.052, 8, 6);
    _identityStudGeometry.userData.sharedAsset = true;
  }
  const stud = new THREE.Mesh(_identityStudGeometry, getIdentityMaterial(trimHex));
  stud.position.set((((seed * 19) % 83) / 82 - 0.5) * 0.3, parts.head ? -0.08 : 0.18, 0.22 + (((seed * 23) % 79) / 78 - 0.5) * 0.18);
  stud.scale.set(0.72 + ((seed * 13) % 193) / 193 * 0.72, 0.62 + ((seed * 41) % 197) / 197 * 0.82, 0.62 + ((seed * 59) % 199) / 199 * 0.76);
  stud.castShadow = false;
  stud.receiveShadow = false;
  parts.body.add(stud);

  // Paired costume fins/ears/shoulder badges create a second silhouette cue.
  // Their geometry is shared; per-racer scale, spread, rotation and placement are seeded.
  const sideGeo = getIdentityGeometry((variant + 7 + (seed % 9)) % 16);
  const sideMat = getIdentityMaterial(trimHex);
  const spread = 0.13 + ((seed * 67) % 173) / 172 * 0.12;
  for (const side of [-1, 1]) {
    const ornament = new THREE.Mesh(sideGeo, sideMat);
    ornament.position.set(side * spread, parts.head ? 0.13 : 0.22, (((seed * 31) % 89) / 88 - 0.5) * 0.16);
    ornament.rotation.set(side * (((seed * 11) % 17) / 30), side * (0.12 + ((seed * 7) % 19) / 24), side * (0.16 + ((seed * 13) % 23) / 35));
    const ornamentScale = 0.28 + ((seed * (side < 0 ? 83 : 89)) % 191) / 190 * 0.36;
    ornament.scale.set(ornamentScale * 0.7, ornamentScale, ornamentScale * 0.72);
    ornament.castShadow = false;
    ornament.receiveShadow = false;
    (parts.head ?? parts.body).add(ornament);
  }
}

export function createRacerRig(
  theme: RaceThemeId,
  primary: string,
  secondary: string,
  shadowTex: THREE.CanvasTexture,
  laneCount: number,
  index: number
): RacerRig {
  const bibNum = index + 1;
  let parts: RigParts;
  switch (theme) {
    case 'polarbear':
      parts = buildPolarBear(primary, secondary, bibNum);
      break;
    case 'nutcracker':
      parts = buildNutcracker(primary, secondary, bibNum);
      break;
    case 'snowman':
      parts = buildSnowman(primary, secondary, bibNum);
      break;
    case 'gingerbread':
      parts = buildGingerbread(primary, secondary, bibNum);
      break;
    case 'santa':
      parts = buildSanta(primary, secondary, bibNum);
      break;
    case 'sleigh':
      parts = buildSleigh(primary, secondary, bibNum);
      break;
    case 'caroler':
      parts = buildCaroler(primary, secondary, bibNum);
      break;
    case 'turkey':
      parts = buildTurkey(primary, secondary, bibNum);
      break;
    case 'gifts':
      parts = buildGiftBox(primary, secondary, bibNum);
      break;
    case 'candy':
      parts = buildCandyCane(primary, secondary, bibNum);
      break;
    case 'tree':
      parts = buildChristmasTreeRacer(primary, secondary, bibNum);
      break;
    case 'cake':
      parts = buildCupcake(primary, secondary, bibNum);
      break;
    case 'train':
      parts = buildToyTrain(primary, secondary, bibNum);
      break;
    case 'market':
      parts = buildMarketCocoa(primary, secondary, bibNum);
      break;
    case 'elf':
      parts = buildElf(primary, secondary, bibNum);
      break;
    case 'donkey':
      parts = buildDonkey(primary, secondary, bibNum);
      break;
    case 'reindeer':
      parts = buildReindeer(primary, secondary, bibNum);
      break;
    case 'penguin':
      parts = buildPenguin(primary, secondary, bibNum);
      break;
    case 'unicorn':
      parts = buildUnicorn(primary, secondary, bibNum);
      break;
    case 'duck':
      parts = buildDuck(primary, secondary, bibNum);
      break;
    case 'car':
      parts = buildCar(primary, secondary, bibNum);
      break;
  }

  // Deterministic head, limb and overall proportion changes create visibly different silhouettes.
  const seed = Math.abs(Math.trunc(index));
  const headX = 0.88 + ((seed * 71) % 401) / 400 * 0.24;
  const headY = 0.88 + ((seed * 97) % 397) / 396 * 0.25;
  const headZ = 0.88 + ((seed * 113) % 389) / 388 * 0.25;
  if (parts.head) parts.head.scale.set(headX, headY, headZ);
  const limbScale = 0.88 + ((seed * 131) % 383) / 382 * 0.28;
  for (const limb of [parts.leftArm, parts.rightArm, parts.leftLeg, parts.rightLeg, parts.rearLeftLeg, parts.rearRightLeg]) {
    if (limb) limb.scale.multiplyScalar(limbScale);
  }
  parts.root.scale.multiplyScalar(0.88 + ((seed * 149) % 379) / 378 * 0.28);

  addRacerIdentityDetails(parts, theme, primary, secondary, index);

  // Upgrade every racer with sculpted metallic championship bracers, cuffs, hoof/ankle guards & gem trim!
  attachChampionshipBracersAndTrim(parts, theme, primary, secondary, index);

  const baseScale = laneCount <= 8 ? 1.0 : laneCount <= 16 ? 0.88 : laneCount <= 24 ? 0.78 : 0.72;
  parts.body.scale.setScalar(baseScale);
  enableShadows(parts.body, laneCount <= 20);

  const shadowSize = ['car', 'sleigh', 'train', 'donkey', 'reindeer', 'unicorn', 'polarbear'].includes(theme) ? 1.95 : 1.45;
  const contactShadow = addContactShadow(
    parts.root,
    shadowTex,
    shadowSize * baseScale,
    shadowSize * 0.78 * baseScale
  );

  return {
    ...parts,
    contactShadow,
    baseScale,
    labelAnchorY: parts.labelAnchorY * baseScale,
    phaseOffset: index * 1.13 + (index % 5) * 0.42,
  };
}

export function animateRacerRig(
  rig: RacerRig,
  theme: RaceThemeId,
  elapsed: number,
  speedNorm: number,
  isCelebrating: boolean
): void {
  const ph = rig.phaseOffset;
  const phase = elapsed * (theme === 'car' || theme === 'train' ? 14.5 : 9.8) + ph;
  const bs = rig.baseScale;

  if (isCelebrating) {
    const jump = Math.abs(Math.sin(elapsed * 7.2));
    const stretch = (jump - 0.35) * 0.085;
    rig.body.position.y = jump * 0.82;
    rig.body.scale.set(bs * (1 - stretch * 0.45), bs * (1 + stretch), bs * (1 - stretch * 0.45));
    rig.body.rotation.y = Math.sin(elapsed * 3.4) * 0.52;
    rig.body.rotation.z = Math.sin(elapsed * 7.2) * 0.08;
    rig.body.rotation.x = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = 0.88 + Math.sin(elapsed * 11.5) * 0.28;
    if (rig.rightArm) rig.rightArm.rotation.z = -0.88 - Math.sin(elapsed * 11.5) * 0.28;
    if (rig.head) {
      rig.head.rotation.z = Math.sin(elapsed * 7.5) * 0.14;
      rig.head.rotation.y = Math.sin(elapsed * 4.2) * 0.18;
    }
    if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * 12) * 0.32;
    return;
  }

  if (speedNorm < 0.05) {
    const breath = Math.sin(elapsed * 2.5 + ph);
    const sway = Math.sin(elapsed * 1.45 + ph);
    rig.body.position.y = Math.max(0, breath * 0.032);
    rig.body.scale.set(bs * (1 - breath * 0.014), bs * (1 + breath * 0.018), bs * (1 - breath * 0.014));
    rig.body.rotation.z = sway * 0.028;
    rig.body.rotation.x = Math.cos(elapsed * 1.3 + ph) * 0.022;
    rig.body.rotation.y = Math.sin(elapsed * 0.95 + ph) * 0.04;
    if (rig.head) {
      rig.head.rotation.y = Math.sin(elapsed * 1.25 + ph) * 0.17;
      rig.head.rotation.z = Math.cos(elapsed * 1.6 + ph) * 0.055;
      rig.head.rotation.x = 0;
    }
    if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * 4.2 + ph) * 0.24;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(elapsed * 2.1 + ph) * 0.12;
    if (rig.leftLeg) rig.leftLeg.rotation.z = 0;
    if (rig.rightLeg) rig.rightLeg.rotation.z = 0;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = 0;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = sway * 0.07;
    if (rig.rightArm) rig.rightArm.rotation.z = -sway * 0.07;
    return;
  }

  const amp = Math.min(1.42, Math.max(0.35, speedNorm));

  if (theme === 'snowman' || theme === 'santa' || theme === 'turkey') {
    const waddle = Math.sin(phase * 1.15);
    const bounce = Math.abs(waddle);
    const sq = (bounce - 0.45) * 0.065 * amp;
    rig.body.position.y = bounce * (theme === 'turkey' ? 0.25 : 0.21) * amp;
    rig.body.scale.set(bs * (1 - sq * 0.45), bs * (1 + sq), bs * (1 - sq * 0.45));
    rig.body.rotation.x = waddle * 0.13 * amp;
    rig.body.rotation.y = waddle * 0.09 * amp;
    rig.body.rotation.z = -0.14 * amp + Math.cos(phase * 2.3) * 0.035;
    if (rig.head) {
      rig.head.rotation.x = -waddle * 0.09;
      rig.head.rotation.z = Math.sin(phase * 2.3) * 0.06;
    }
    if (rig.leftArm) rig.leftArm.rotation.z = waddle * (theme === 'turkey' ? 0.62 : 0.46) * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = -waddle * (theme === 'turkey' ? 0.62 : 0.46) * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = waddle * 0.58 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -waddle * 0.58 * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.2) * 0.36 + Math.sin(phase * 4.1) * 0.12;
    if (rig.tail) rig.tail.rotation.x = Math.sin(phase * 1.4) * 0.16 * amp;
  } else if (theme === 'gingerbread' || theme === 'elf' || theme === 'caroler' || theme === 'candy' || theme === 'nutcracker') {
    const stride = Math.sin(phase * (theme === 'nutcracker' ? 1.18 : 1.25));
    const arc = Math.abs(Math.cos(phase * (theme === 'nutcracker' ? 1.18 : 1.25)));
    const sq = (arc - 0.45) * (theme === 'nutcracker' ? 0.03 : 0.06) * amp;
    rig.body.position.y = arc * (theme === 'candy' ? 0.27 : theme === 'nutcracker' ? 0.14 : 0.19) * amp;
    rig.body.scale.set(bs * (1 - sq * 0.4), bs * (1 + sq), bs * (1 - sq * 0.4));
    rig.body.rotation.z = (theme === 'nutcracker' ? -0.06 : -0.16) * amp + Math.cos(phase * 2.5) * 0.025;
    rig.body.rotation.x = stride * (theme === 'nutcracker' ? 0.045 : 0.07);
    rig.body.rotation.y = stride * (theme === 'nutcracker' ? 0.04 : 0.08) * amp;
    if (rig.head) {
      rig.head.rotation.y = -stride * 0.05 * amp;
      rig.head.rotation.z = Math.sin(phase * 1.25 + 0.4) * (theme === 'nutcracker' ? 0.025 : 0.05);
    }
    if (rig.leftLeg) rig.leftLeg.rotation.z = stride * (theme === 'nutcracker' ? 0.78 : 0.7) * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -stride * (theme === 'nutcracker' ? 0.78 : 0.7) * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = -stride * (theme === 'nutcracker' ? 0.68 : 0.56) * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = stride * (theme === 'nutcracker' ? 0.68 : 0.56) * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.1) * 0.34 + Math.cos(phase * 3.8) * 0.1;
  } else if (theme === 'penguin') {
    const waddle = Math.sin(phase * 1.42);
    const sq = (Math.abs(waddle) - 0.45) * 0.06 * amp;
    rig.body.position.y = Math.abs(waddle) * 0.16 * amp;
    rig.body.scale.set(bs * (1 - sq * 0.45), bs * (1 + sq), bs * (1 - sq * 0.45));
    rig.body.rotation.x = waddle * 0.22 * amp;
    rig.body.rotation.y = waddle * 0.08 * amp;
    rig.body.rotation.z = -0.18 * amp;
    if (rig.head) rig.head.rotation.x = -waddle * 0.1 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = waddle * 0.66 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -waddle * 0.66 * amp;
    if (rig.leftArm) rig.leftArm.rotation.x = 0.22 + Math.abs(waddle) * 0.36 * amp;
    if (rig.rightArm) rig.rightArm.rotation.x = -0.22 - Math.abs(waddle) * 0.36 * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.2) * 0.36;
  } else if (theme === 'gifts' || theme === 'tree' || theme === 'cake' || theme === 'market') {
    const hop = Math.abs(Math.sin(phase * 1.1));
    const sq = (hop - 0.42) * 0.075 * amp;
    rig.body.position.y = hop * 0.3 * amp;
    rig.body.scale.set(bs * (1 - sq * 0.45), bs * (1 + sq), bs * (1 - sq * 0.45));
    rig.body.rotation.z = -0.12 * amp + Math.sin(phase * 1.1) * 0.08;
    rig.body.rotation.x = Math.cos(phase * 1.1) * 0.05;
    rig.body.rotation.y = 0;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(phase * 1.1) * 0.66 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -Math.sin(phase * 1.1) * 0.66 * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = Math.sin(phase * 1.6) * 0.48 * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = -Math.sin(phase * 1.6) * 0.48 * amp;
  } else if (theme === 'donkey' || theme === 'reindeer' || theme === 'unicorn' || theme === 'polarbear') {
    // Organic 4-beat gallop arc with subtle spine squash-stretch and counter-stabilized head
    const g = phase * (theme === 'polarbear' ? 1.14 : 1.32);
    const gallopArc = Math.abs(Math.sin(g));
    const sq = (gallopArc - 0.42) * 0.055 * amp;
    rig.body.position.y = gallopArc * (theme === 'unicorn' ? 0.31 : theme === 'polarbear' ? 0.24 : 0.22) * amp;
    rig.body.scale.set(bs * (1 + sq * 0.3), bs * (1 - sq * 0.45), bs * (1 - sq * 0.35));
    rig.body.rotation.z = Math.sin(g) * (theme === 'polarbear' ? 0.14 : 0.13) * amp;
    rig.body.rotation.x = Math.cos(g * 0.5) * 0.03 * amp;
    rig.body.rotation.y = 0;
    if (rig.head) {
      rig.head.rotation.z = -Math.sin(g + 0.45) * 0.13 * amp;
      rig.head.rotation.y = Math.sin(g * 0.5) * 0.04;
    }
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(g) * 0.68 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = Math.sin(g + 0.72) * 0.68 * amp;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = -Math.sin(g + 0.35) * 0.66 * amp;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = -Math.sin(g + 1.05) * 0.66 * amp;
    if (rig.tail) rig.tail.rotation.z = Math.sin(g * 1.45) * 0.28 * amp;
  } else if (theme === 'duck') {
    rig.body.position.y = Math.sin(phase * 0.95) * 0.075 + 0.025;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = Math.sin(phase * 0.72) * 0.065;
    rig.body.rotation.x = Math.sin(phase * 1.25) * 0.085;
    rig.body.rotation.y = Math.cos(phase * 0.65) * 0.04;
    if (rig.leftArm) rig.leftArm.rotation.x = Math.sin(phase * 1.65) * 0.24;
    if (rig.rightArm) rig.rightArm.rotation.x = -Math.sin(phase * 1.65) * 0.24;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(phase * 2.1) * 0.42 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -Math.sin(phase * 2.1) * 0.42 * amp;
    if (rig.tail) rig.tail.rotation.y = Math.sin(phase * 1.45) * 0.16;
    if (rig.head) rig.head.rotation.z = -Math.sin(phase * 1.25) * 0.095;
  } else if (theme === 'sleigh') {
    rig.body.position.y = Math.abs(Math.sin(phase * 0.85)) * 0.075 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = Math.sin(phase * 0.65) * 0.045;
    rig.body.rotation.x = Math.sin(phase * 0.9) * 0.055;
    rig.body.rotation.y = 0;
  } else if (theme === 'car' || theme === 'train') {
    rig.body.position.y = Math.sin(phase * 2.5) * 0.016 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = Math.max(-0.04, Math.min(0.06, (amp - 0.95) * 0.06));
    rig.body.rotation.x = Math.sin(phase * 1.1) * 0.02;
    rig.body.rotation.y = 0;
    if (rig.wheels) {
      for (const w of rig.wheels) w.rotation.z -= 0.48 * amp;
    }
  }
  // Spin cupcake kart wheels when moving
  if (theme === 'cake' && rig.wheels) {
    for (const w of rig.wheels) w.rotation.z -= 0.38 * amp;
  }

  // Secondary motion for subtle ornamental shimmer, rising steam puffs, and duck wake ripple
  if (rig.glintHalo) {
    const gPulse = 1 + Math.sin(elapsed * 5.2 + ph) * 0.08;
    rig.glintHalo.scale.setScalar(gPulse);
  }
  if (rig.puffOrbs) {
    const baseY = theme === 'train' ? 1.52 : 1.48;
    const baseX = theme === 'train' ? 0.56 : 0;
    for (let i = 0; i < rig.puffOrbs.length; i++) {
      const p = rig.puffOrbs[i];
      const t = (elapsed * (theme === 'train' ? 1.6 : 0.85) + i * 0.33 + ph) % 1;
      p.position.y = baseY + t * 0.74;
      p.position.x = baseX - t * (theme === 'train' ? 0.68 : 0.24);
      p.scale.setScalar(0.55 + t * 0.98);
    }
  }
  if (rig.wakeRing) {
    const wPulse = 0.92 + Math.sin(elapsed * 4.2 + ph) * 0.16;
    rig.wakeRing.scale.set(wPulse * 1.15, 1, wPulse);
  }
}
