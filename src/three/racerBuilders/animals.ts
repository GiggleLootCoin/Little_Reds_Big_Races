import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachWakeRing,
  addWheel,
  cachedGeo,
  getConeGeo,
  getCylGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
  makeCarPaintMat,
  makeChromeMat,
  makeFurMat,
  makeGoldMat,
  makeLimbPivot,
  makeMat,
  makePearlMat,
  makeTapestryMat,
  type RigParts,
} from './common';

export type AnimalArchetype =
  | 'camel'
  | 'frog'
  | 'dog_spaniel'
  | 'dog_husky'
  | 'dog_pug'
  | 'cat'
  | 'horse'
  | 'cow'
  | 'fox'
  | 'tiger'
  | 'gorilla'
  | 'turtle'
  | 'unicorn'
  | 'snail'
  | 'pig'
  | 'chicken'
  | 'duck'
  | 'kangaroo'
  | 'penguin'
  | 'rabbit'
  | 'elephant'
  | 'giraffe'
  | 'dinosaur'
  | 'donkey'
  | 'polarbear'
  | 'panda';

function pick<T>(list: readonly T[], v: number, offset = 0): T {
  return list[(Math.abs(v) + offset) % list.length];
}

function buildQuadrupedCore(
  bodyHex: string,
  muzzleHex: string,
  hoofHex: string,
  primary: string,
  secondary: string,
  bibNum: number,
  opts: {
    bodyScale?: [number, number, number];
    neckY?: number;
    neckX?: number;
    headSize?: number;
    snoutLen?: number;
    earLen?: number;
    earDroop?: number;
    tailLen?: number;
    legLen?: number;
    legRad?: number;
    spotsHex?: string;
    stripesHex?: string;
    hump?: boolean;
    doubleHump?: boolean;
    hornColor?: string;
    unicornHorn?: boolean;
    maneHex?: string;
    eyeColor?: string;
    goggles?: boolean;
    bell?: boolean;
    collarColor?: string;
    saddleColor?: string;
    saddleTrim?: string;
    rainbowMane?: boolean;
    pearlescent?: boolean;
    royalBridle?: boolean;
    variantSeed?: number;
  } = {}
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);
  const seed = opts.variantSeed ?? Math.max(0, bibNum - 1);

  const legL = opts.legLen ?? 0.58;
  const legR = opts.legRad ?? 0.088;
  const bScale = opts.bodyScale ?? [1.42, 0.88, 0.84];
  const bodyY = legL + 0.36 * bScale[1];

  // Organic muscular torso (iridescent pearl for unicorns, rich satin fur for other quadrupeds)
  const fur = opts.pearlescent ? makePearlMat(bodyHex) : makeFurMat(bodyHex, '#fff6eb', 0.72);
  const torso = new THREE.Mesh(getSphereGeo(0.48, 32, 24), fur);
  torso.scale.set(bScale[0], bScale[1], bScale[2]);
  torso.position.y = bodyY;
  body.add(torso);

  // Chest & hip muscle shaping
  const chestMuscle = new THREE.Mesh(getSphereGeo(0.38, 24, 18), fur);
  chestMuscle.scale.set(0.92, 0.96, 0.9);
  chestMuscle.position.set(0.24 * bScale[0], bodyY + 0.08, 0);
  const hipMuscle = new THREE.Mesh(getSphereGeo(0.36, 20, 16), fur);
  hipMuscle.scale.set(0.88, 0.94, 0.92);
  hipMuscle.position.set(-0.24 * bScale[0], bodyY + 0.04, 0);
  body.add(chestMuscle, hipMuscle);

  if (opts.hump) {
    if (opts.doubleHump) {
      const h1 = new THREE.Mesh(getSphereGeo(0.28, 24, 18), fur);
      h1.scale.set(0.96, 1.24, 0.84);
      h1.position.set(0.22, bodyY + 0.36, 0);
      const h2 = new THREE.Mesh(getSphereGeo(0.28, 24, 18), fur);
      h2.scale.set(0.96, 1.2, 0.84);
      h2.position.set(-0.24, bodyY + 0.34, 0);
      body.add(h1, h2);
    } else {
      const hump = new THREE.Mesh(getSphereGeo(0.34, 28, 20), fur);
      hump.scale.set(1.08, 1.28, 0.88);
      hump.position.set(0, bodyY + 0.38, 0);
      body.add(hump);
    }
  }

  if (opts.saddleColor) {
    const tapestryMat = makeTapestryMat(opts.saddleColor, opts.saddleTrim ?? secondary);
    const blanket = new THREE.Mesh(
      getRoundedBoxGeo(0.8, 0.15, 0.92, 0.04, 2),
      tapestryMat
    );
    blanket.position.set(-0.02, bodyY + 0.25, 0);
    const saddle = new THREE.Mesh(
      getRoundedBoxGeo(0.56, 0.18, 0.76, 0.04, 2),
      makeMat(opts.saddleColor, 0.42, 0.08)
    );
    saddle.position.set(-0.02, bodyY + 0.32, 0);
    const stirrupL = new THREE.Mesh(getTorusGeo(0.08, 0.02, 10, 18), makeGoldMat('#fbbf24'));
    stirrupL.position.set(-0.02, bodyY - 0.08, 0.45);
    const stirrupR = stirrupL.clone();
    stirrupR.position.z = -0.45;
    body.add(blanket, saddle, stirrupL, stirrupR);
    // Colorful woven tassel fringe along both sides of the saddle blanket
    const tasselPalette = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f472b6'];
    [-0.47, 0.47].forEach((zOff) => {
      [-0.3, -0.15, 0, 0.15, 0.3].forEach((xOff, idx) => {
        const tassel = new THREE.Mesh(
          getConeGeo(0.036, 0.11, 8),
          makeMat(tasselPalette[(idx + seed) % tasselPalette.length], 0.75, 0.05)
        );
        tassel.rotation.x = Math.PI;
        tassel.position.set(xOff, bodyY + 0.14, zOff);
        body.add(tassel);
      });
    });
  }

  if (opts.spotsHex) {
    const spMat = makeMat(opts.spotsHex, 0.85, 0);
    const spotLayouts: [number, number, number, number][][] = [
      [[0.22, bodyY + 0.18, 0.36, 0.15], [-0.26, bodyY + 0.1, -0.34, 0.16], [0.02, bodyY + 0.34, -0.24, 0.14], [-0.08, bodyY - 0.12, 0.35, 0.14]],
      [[0.14, bodyY + 0.24, 0.34, 0.17], [-0.18, bodyY + 0.14, 0.36, 0.13], [0.28, bodyY + 0.06, -0.33, 0.15], [-0.28, bodyY + 0.26, -0.26, 0.16]],
      [[-0.04, bodyY + 0.26, 0.34, 0.16], [0.26, bodyY - 0.04, 0.34, 0.14], [-0.22, bodyY + 0.02, -0.36, 0.18], [0.16, bodyY + 0.3, -0.22, 0.13]],
    ];
    pick(spotLayouts, seed).forEach(([sx, sy, sz, sr]) => {
      const sp = new THREE.Mesh(getSphereGeo(sr, 16, 12), spMat);
      sp.position.set(sx, sy, sz);
      body.add(sp);
    });
  }

  if (opts.stripesHex) {
    const stMat = makeMat(opts.stripesHex, 0.88, 0);
    const count = 4 + (seed % 2);
    for (let i = 0; i < count; i++) {
      const bx = -0.36 + (i / (count - 1)) * 0.72;
      const band = new THREE.Mesh(getTorusGeo(0.4 * Math.min(bScale[1], bScale[2]) + 0.06, 0.032 + (i % 2) * 0.012, 10, 24), stMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.set(bx, bodyY, 0);
      body.add(band);
    }
  }

  // Sculpted anatomical neck
  const neckX = opts.neckX ?? 0.56;
  const neckY = opts.neckY ?? bodyY + 0.38;
  const neckHeight = Math.max(0.38, neckY - bodyY + 0.18);
  const neck = new THREE.Mesh(getCylGeo(0.15, 0.23, neckHeight, 24), fur);
  neck.position.set(neckX * 0.82, bodyY + neckHeight * 0.46, 0);
  neck.rotation.z = -0.45;
  head.add(neck);

  // Sculpted head & cranium
  const hs = opts.headSize ?? 0.27;
  const skull = new THREE.Mesh(getSphereGeo(hs, 28, 20), fur);
  skull.position.set(neckX + 0.12, neckY + 0.16, 0);
  head.add(skull);

  // Snout with nostrils
  const snLen = opts.snoutLen ?? 0.3;
  const muzzle = new THREE.Mesh(getSphereGeo(hs * 0.74, 24, 18), makeMat(muzzleHex, 0.65, 0.02));
  muzzle.scale.set(snLen / 0.24, 0.84, 0.86);
  muzzle.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.24, neckY + 0.1, 0);
  head.add(muzzle);

  const nostrilMat = makeMat('#18181b', 0.9, 0);
  const nL = new THREE.Mesh(getSphereGeo(hs * 0.08, 10, 8), nostrilMat);
  nL.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.48, neckY + 0.12, hs * 0.14);
  const nR = nL.clone();
  nR.position.z = -hs * 0.14;
  // Subtle glossy wet nose glint for lively expressive faces
  const noseTip = new THREE.Mesh(
    getSphereGeo(hs * 0.12, 12, 10),
    makeMat(opts.pearlescent ? '#ff99cc' : '#1b1d24', 0.18, 0.15)
  );
  noseTip.scale.set(0.65, 0.72, 1.05);
  noseTip.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.58, neckY + 0.13, 0);
  head.add(nL, nR, noseTip);

  addEyePair(head, neckX + 0.12 + hs * 0.6, neckY + 0.26, hs * 0.48, hs * 0.22, opts.eyeColor ?? '#141720');
  addSmileMouth(head, neckX + 0.12 + hs * 0.92, neckY + 0.04, 0, hs * 0.35);

  if (opts.royalBridle) {
    const goldMat = makeGoldMat('#fbbf24');
    const collar = new THREE.Mesh(getTorusGeo(0.24, 0.032, 12, 26), goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.rotation.y = 0.28;
    collar.position.set(neckX * 0.86, bodyY + 0.24, 0);
    const chestHarness = new THREE.Mesh(getTorusGeo(0.34, 0.026, 10, 26), goldMat);
    chestHarness.rotation.y = Math.PI * 0.5;
    chestHarness.position.set(neckX * 0.56, bodyY + 0.08, 0);
    const gem = new THREE.Mesh(
      getSphereGeo(0.068, 16, 12),
      makeCarPaintMat(opts.eyeColor ?? '#a855f7')
    );
    gem.position.set(neckX * 0.86 + 0.22, bodyY + 0.18, 0);
    head.add(collar, chestHarness, gem);
  }

  if (opts.goggles) {
    const gBand = new THREE.Mesh(getCylGeo(hs * 1.04, hs * 1.04, 0.09, 24), makeChromeMat());
    gBand.position.set(neckX + 0.12, neckY + 0.28, 0);
    head.add(gBand);
  }

  if (opts.collarColor) {
    const collar = new THREE.Mesh(getTorusGeo(0.22, 0.036, 10, 22), makeCarPaintMat(opts.collarColor));
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(neckX * 0.88, bodyY + 0.2, 0);
    const tag = new THREE.Mesh(getSphereGeo(0.055, 12, 10), makeGoldMat('#fbbf24'));
    tag.position.set(neckX + 0.04, bodyY + 0.09, 0);
    head.add(collar, tag);
  }

  if (opts.bell) {
    const strap = new THREE.Mesh(getTorusGeo(0.24, 0.035, 10, 20), makeCarPaintMat(primary));
    strap.rotation.x = Math.PI * 0.5;
    strap.position.set(neckX * 0.88, bodyY + 0.18, 0);
    const bell = new THREE.Mesh(getConeGeo(0.09, 0.15, 16), makeGoldMat('#fbbf24'));
    bell.position.set(neckX + 0.08, bodyY + 0.04, 0);
    head.add(strap, bell);
  }

  // Layered outer / inner ears
  const earL = opts.earLen ?? 0.24;
  const eLeft = new THREE.Mesh(getConeGeo(0.08, earL, 18), fur);
  eLeft.position.set(neckX + 0.02, neckY + 0.16 + hs * 0.9, hs * 0.58);
  eLeft.rotation.z = opts.earDroop ? -1.8 : 0.25;
  eLeft.rotation.x = opts.earDroop ? 0.55 : -0.2;
  const eRight = eLeft.clone();
  eRight.position.z = -hs * 0.58;
  eRight.rotation.x = opts.earDroop ? -0.55 : 0.2;
  head.add(eLeft, eRight);

  const innerEarMat = makeMat('#f9a8d4', 0.75, 0);
  const inL = new THREE.Mesh(getConeGeo(0.05, earL * 0.8, 14), innerEarMat);
  inL.position.set(neckX + 0.03, neckY + 0.16 + hs * 0.9, hs * 0.56);
  inL.rotation.z = opts.earDroop ? -1.8 : 0.25;
  inL.rotation.x = opts.earDroop ? 0.55 : -0.2;
  const inR = inL.clone();
  inR.position.z = -hs * 0.56;
  inR.rotation.x = opts.earDroop ? -0.55 : 0.2;
  head.add(inL, inR);

  if (opts.hornColor) {
    const hL = new THREE.Mesh(getConeGeo(0.05, 0.22, 16), makeMat(opts.hornColor, 0.35, 0.1));
    hL.position.set(neckX + 0.12, neckY + 0.16 + hs * 1.1, hs * 0.42);
    const hR = hL.clone();
    hR.position.z = -hs * 0.42;
    head.add(hL, hR);
  }

  if (opts.unicornHorn) {
    const hornColors = ['#ffd700', '#f472b6', '#38bdf8', '#fde68a', '#e879f9'];
    const hornTilt = 0.36;
    const hornLen = 0.56;
    const hornCx = neckX + 0.29;
    const hornCy = neckY + 0.16 + hs * 1.18;
    const dirX = Math.sin(hornTilt);
    const dirY = Math.cos(hornTilt);
    const uHorn = new THREE.Mesh(getConeGeo(0.072, hornLen, 20), makeGoldMat(pick(hornColors, seed)));
    uHorn.position.set(hornCx, hornCy, 0);
    uHorn.rotation.z = -hornTilt;
    head.add(uHorn);
    // Gleaming spiral rings hugging the exact tilted horn axis
    for (let r = 0; r < 4; r++) {
      const distAlong = -hornLen * 0.32 + r * (hornLen * 0.2);
      const tNorm = (distAlong + hornLen * 0.5) / hornLen;
      const ringRadius = Math.max(0.016, 0.072 * (1 - tNorm) + 0.004);
      const ring = new THREE.Mesh(getTorusGeo(ringRadius, 0.012, 8, 16), makeChromeMat());
      ring.rotation.x = Math.PI * 0.5;
      ring.rotation.y = hornTilt;
      ring.position.set(hornCx + dirX * distAlong, hornCy + dirY * distAlong, 0);
      head.add(ring);
    }
    // Starlight tip sparkle seated squarely on the horn tip
    const tipGlint = new THREE.Mesh(
      getSphereGeo(0.042, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fde047', emissiveIntensity: 2.2, roughness: 0.08 })
    );
    tipGlint.position.set(hornCx + dirX * (hornLen * 0.5), hornCy + dirY * (hornLen * 0.5), 0);
    head.add(tipGlint);
  }

  if (opts.maneHex || opts.rainbowMane) {
    const rainbow = ['#ec4899', '#fb923c', '#fde047', '#4ade80', '#38bdf8', '#a855f7'];
    // Flowing swept-back tapered mane locks instead of stacked spheres
    const strandCount = opts.rainbowMane ? 7 : 6;
    for (let i = 0; i < strandCount; i++) {
      const mc = opts.rainbowMane ? rainbow[i % rainbow.length] : (i % 2 === 0 ? opts.maneHex! : secondary);
      const lockMat = opts.rainbowMane ? makePearlMat(mc) : makeFurMat(mc, '#ffffff', 0.8);
      const lock = new THREE.Mesh(getConeGeo(0.075 - i * 0.005, 0.34 + (i % 2) * 0.08, 12), lockMat);
      lock.scale.set(0.85, 1.15, 0.65);
      lock.position.set(neckX - 0.05 - i * 0.055, neckY + 0.22 - i * 0.095, (i % 2 === 0 ? 1 : -1) * 0.025);
      lock.rotation.z = 1.92 + i * 0.08;
      head.add(lock);
    }
  }

  // Sculpted flowing plume tail (multi-strand rainbow plume for unicorns)
  const tailLen = opts.tailLen ?? 0.48;
  const tail = new THREE.Mesh(
    getConeGeo(0.078, tailLen, 16),
    opts.rainbowMane ? makePearlMat('#ec4899') : makeFurMat(opts.maneHex ?? bodyHex, '#ffffff', 0.8)
  );
  tail.position.set(-0.62 * bScale[0], bodyY + 0.08, 0);
  tail.rotation.z = Math.PI * 0.72;
  if (opts.rainbowMane) {
    const plumeCols = ['#f472b6', '#facc15', '#38bdf8', '#a855f7'];
    plumeCols.forEach((hex, idx) => {
      const strand = new THREE.Mesh(getConeGeo(0.055, tailLen * 0.92, 10), makePearlMat(hex));
      strand.position.set((idx - 1.5) * 0.032, -0.06 - idx * 0.03, (idx - 1.5) * 0.025);
      strand.rotation.z = 0.14 * (idx - 1.5);
      tail.add(strand);
    });
  }
  body.add(tail);

  // Articulated legs with hooves/paws
  const fDist = 0.28 * bScale[0];
  const zSpread = 0.26 * bScale[2];
  const fl = makeLimbPivot(body, fDist, legL + 0.08, zSpread, legR, legR * 0.82, legL, bodyHex, hoofHex);
  const fr = makeLimbPivot(body, fDist, legL + 0.08, -zSpread, legR, legR * 0.82, legL, bodyHex, hoofHex);
  const rl = makeLimbPivot(body, -fDist, legL + 0.08, zSpread, legR * 1.12, legR * 0.85, legL, bodyHex, hoofHex);
  const rr = makeLimbPivot(body, -fDist, legL + 0.08, -zSpread, legR * 1.12, legR * 0.85, legL, bodyHex, hoofHex);

  addBibPlate(body, bibNum, primary, 0, bodyY, 0.49 * bScale[2], 0.38, 0.26);
  return {
    root,
    body,
    head,
    leftLeg: fl,
    rightLeg: fr,
    rearLeftLeg: rl,
    rearRightLeg: rr,
    tail,
    labelAnchorY: neckY + 0.16 + hs + 0.58,
  };
}

export function buildAnimalRacer(
  archetype: AnimalArchetype,
  primary: string,
  secondary: string,
  bibNum: number
): RigParts {
  const v = Math.max(0, bibNum - 1);

  switch (archetype) {
    case 'camel': {
      const coats = [
        ['#d99138', '#e6b87d', '#4a3219'],
        ['#c67f2c', '#dfae73', '#3b2410'],
        ['#e6c48c', '#f5dec0', '#5a4326'],
        ['#a45a2a', '#c9885b', '#331c0d'],
        ['#d4a359', '#ebd0a2', '#4c3419'],
        ['#b87333', '#db9f67', '#3a220e'],
        ['#e0b26c', '#f2d4a4', '#4d361b'],
        ['#8e5128', '#bb7e54', '#2c1709'],
      ] as const;
      const saddleColors = ['#c82834', '#0f766e', '#1d4ed8', '#7c2d12', '#7e22ce', '#b45309', '#be123c', '#0369a1'];
      const [coat, muz, hoof] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, hoof, primary, secondary, bibNum, {
        hump: true,
        doubleHump: v % 3 === 1,
        saddleColor: pick(saddleColors, v),
        saddleTrim: secondary,
        neckY: 1.48 + (v % 3) * 0.08,
        neckX: 0.62,
        legLen: 0.72 + (v % 2) * 0.06,
        earLen: 0.15,
        variantSeed: v,
      });
    }
    case 'giraffe': {
      const coats = [['#f2b749', '#ffe1a8', '#8a4c18'], ['#e9a838', '#f9d89c', '#6c3810'], ['#f5cb6c', '#fff0ca', '#9b5820']] as const;
      const [coat, muz, spot] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#3e2712', primary, secondary, bibNum, {
        spotsHex: spot,
        neckY: 2.12,
        neckX: 0.46,
        legLen: 0.92,
        legRad: 0.076,
        hornColor: spot,
        earLen: 0.17,
        variantSeed: v,
      });
    }
    case 'elephant': {
      const coats = [['#7d8a99', '#94a3b8'], ['#64748b', '#94a3b8'], ['#8b7f76', '#a89f96']] as const;
      const [coat, muz] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#475569', primary, secondary, bibNum, {
        bodyScale: [1.6, 1.18, 1.14],
        neckY: 1.18,
        neckX: 0.6,
        headSize: 0.36,
        snoutLen: 0.62,
        earLen: 0.48,
        earDroop: 1,
        legLen: 0.6,
        legRad: 0.15,
        hornColor: '#fef9e7',
        variantSeed: v,
      });
    }
    case 'horse': {
      const coats = [
        ['#8d4820', '#b86b38', '#231710', '#1e1b18'],
        ['#27272a', '#52525b', '#09090b', '#18181b'],
        ['#f5f0e6', '#e2d9cb', '#d4d4d8', '#3f3f46'],
        ['#b45309', '#d97706', '#fde68a', '#292524'],
        ['#7f1d1d', '#991b1b', '#1c1917', '#1c1917'],
        ['#d6c3a5', '#f5ede0', '#57534e', '#292524'],
        ['#52525b', '#a1a1aa', '#18181b', '#18181b'],
        ['#9a5b32', '#c88d61', '#3b2010', '#231710'],
      ] as const;
      const [coat, muz, mane, hoof] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, hoof, primary, secondary, bibNum, {
        maneHex: mane,
        saddleColor: v % 2 === 0 ? primary : undefined,
        saddleTrim: secondary,
        neckY: 1.42 + (v % 2) * 0.06,
        neckX: 0.58,
        legLen: 0.72,
        tailLen: 0.62,
        variantSeed: v,
      });
    }
    case 'donkey':
      return buildQuadrupedCore('#7e716a', '#e8dad2', '#1c1917', primary, secondary, bibNum, {
        maneHex: '#332924',
        earLen: 0.48,
        neckY: 1.34,
        neckX: 0.54,
        legLen: 0.62,
        saddleColor: primary,
        variantSeed: v,
      });
    case 'unicorn': {
      const coats = [
        ['#f8faff', '#ffd6eb', '#ec4899', '#7c3aed'],
        ['#fef3f2', '#fbcfe8', '#a855f7', '#db2777'],
        ['#f0f9ff', '#e0f2fe', '#38bdf8', '#2563eb'],
        ['#fefce8', '#fef08a', '#f472b6', '#c026d3'],
        ['#f5f3ff', '#ddd6fe', '#2dd4bf', '#7c3aed'],
        ['#fff7ed', '#ffedd5', '#fb7185', '#9333ea'],
      ] as const;
      const [coat, muz, mane, eye] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#fbbf24', primary, secondary, bibNum, {
        unicornHorn: true,
        pearlescent: true,
        royalBridle: true,
        maneHex: mane,
        rainbowMane: v % 2 === 0,
        neckY: 1.46,
        neckX: 0.58,
        legLen: 0.72,
        eyeColor: eye,
        variantSeed: v,
      });
    }
    case 'cow': {
      const breeds = [
        ['#f5f2eb', '#f9a8d4', '#1e242d'],
        ['#9a5b32', '#f3d1c1', '#ffffff'],
        ['#f7f3ea', '#f5b8be', '#6b3f1d'],
        ['#27272a', '#d6b4a8', '#f8fafc'],
        ['#d97736', '#f7c5a8', '#fff7ed'],
        ['#ebe5d9', '#f9a8d4', '#4b5563'],
      ] as const;
      const [coat, muz, spot] = pick(breeds, v);
      return buildQuadrupedCore(coat, muz, '#1f2937', primary, secondary, bibNum, {
        spotsHex: spot,
        hornColor: v % 3 === 0 ? '#fef3c7' : '#d6d3d1',
        bell: true,
        legLen: 0.6,
        variantSeed: v,
      });
    }
    case 'tiger': {
      const coats = [
        ['#ff7314', '#fff2e0', '#17171b'],
        ['#f59e0b', '#fef3c7', '#1c1917'],
        ['#f1f5f9', '#ffffff', '#334155'],
        ['#ea580c', '#ffedd5', '#18181b'],
        ['#d97706', '#fef3c7', '#271a12'],
        ['#fb923c', '#fff7ed', '#1f2937'],
      ] as const;
      const [coat, muz, stripe] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#18181b', primary, secondary, bibNum, {
        stripesHex: stripe,
        earLen: 0.17,
        tailLen: 0.64,
        legLen: 0.6,
        eyeColor: v % 3 === 2 ? '#38bdf8' : '#16a34a',
        variantSeed: v,
      });
    }
    case 'fox': {
      const coats = [
        ['#e5531a', '#fff6eb', '#fff6eb'],
        ['#c2410c', '#ffedd5', '#f5f5f4'],
        ['#f8fafc', '#e2e8f0', '#ffffff'],
        ['#64748b', '#e2e8f0', '#f8fafc'],
        ['#ea8c38', '#fff7ed', '#fffbeb'],
        ['#991b1b', '#fecaca', '#fff1f2'],
      ] as const;
      const [coat, muz, mane] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#1e1b18', primary, secondary, bibNum, {
        bodyScale: [1.32, 0.8, 0.74],
        earLen: 0.32,
        tailLen: 0.68,
        maneHex: mane,
        legLen: 0.48,
        variantSeed: v,
      });
    }
    case 'cat': {
      const coats = [
        ['#f48024', '#fff3e0', '#b45309', '#16a34a'],
        ['#334155', '#e2e8f0', '#0f172a', '#eab308'],
        ['#f8fafc', '#fce7f3', '#cbd5e1', '#38bdf8'],
        ['#78350f', '#fde68a', '#451a03', '#22c55e'],
        ['#6b7280', '#f3f4f6', '#374151', '#10b981'],
        ['#18181b', '#3f3f46', '#09090b', '#facc15'],
        ['#e6ccb2', '#ede0d4', '#7f5539', '#0ea5e9'],
        ['#fb923c', '#ffedd5', '#c2410c', '#16a34a'],
      ] as const;
      const [coat, muz, stripe, eye] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, '#fef3c7', primary, secondary, bibNum, {
        stripesHex: v % 3 === 1 ? undefined : stripe,
        spotsHex: v % 3 === 1 ? stripe : undefined,
        bodyScale: [1.24, 0.78, 0.74],
        earLen: 0.25,
        tailLen: 0.68,
        legLen: 0.46,
        collarColor: primary,
        eyeColor: eye,
        variantSeed: v,
      });
    }
    case 'dog_spaniel': {
      const coats = [
        ['#e09a3e', '#f5d29c', '#7c4d18'],
        ['#854d0e', '#d6b48a', '#422006'],
        ['#b45309', '#fde68a', '#451a03'],
        ['#27272a', '#71717a', '#18181b'],
        ['#d6c3a5', '#f5ede0', '#78573c'],
        ['#f5efe6', '#d6a47a', '#6b4226'],
      ] as const;
      const vestCols = ['#dc2626', '#0284c7', '#16a34a', '#9333ea', '#ea580c'];
      const [coat, muz, hoof] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, hoof, primary, secondary, bibNum, {
        spotsHex: v % 2 === 1 ? hoof : undefined,
        earLen: 0.36 + (v % 3) * 0.06,
        earDroop: 1,
        legLen: 0.48 + (v % 3) * 0.04,
        collarColor: v % 3 === 0 ? secondary : primary,
        saddleColor: v % 3 === 1 ? pick(vestCols, v) : undefined,
        saddleTrim: secondary,
        goggles: v % 4 === 2,
        variantSeed: v,
      });
    }
    case 'dog_husky': {
      const coats = [
        ['#63768f', '#f8fafc', '#475569', '#00c4ff'],
        ['#1e293b', '#f1f5f9', '#334155', '#38bdf8'],
        ['#9a5b32', '#fef3c7', '#5c3419', '#0ea5e9'],
        ['#94a3b8', '#ffffff', '#64748b', '#92400e'],
        ['#e2e8f0', '#ffffff', '#94a3b8', '#0284c7'],
      ] as const;
      const harnessCols = ['#0284c7', '#dc2626', '#f59e0b', '#10b981'];
      const [coat, muz, hoof, eye] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, hoof, primary, secondary, bibNum, {
        earLen: 0.25 + (v % 3) * 0.04,
        eyeColor: eye,
        tailLen: 0.48 + (v % 2) * 0.08,
        legLen: 0.56 + (v % 3) * 0.04,
        collarColor: primary,
        saddleColor: v % 2 === 0 ? pick(harnessCols, v) : undefined,
        saddleTrim: '#ffffff',
        goggles: v % 5 === 1,
        variantSeed: v,
      });
    }
    case 'dog_pug': {
      const coats = [
        ['#d8b48a', '#292524', '#44403c'],
        ['#1c1917', '#09090b', '#27272a'],
        ['#e7d8c5', '#3f3f46', '#57534e'],
        ['#c2996d', '#292524', '#3d2c1e'],
        ['#f5e6d3', '#332924', '#57534e'],
      ] as const;
      const [coat, muz, hoof] = pick(coats, v);
      return buildQuadrupedCore(coat, muz, hoof, primary, secondary, bibNum, {
        bodyScale: [1.14 + (v % 3) * 0.05, 0.92 + (v % 2) * 0.06, 0.88 + (v % 2) * 0.04],
        snoutLen: 0.14 + (v % 2) * 0.03,
        earDroop: 1,
        earLen: 0.17 + (v % 3) * 0.03,
        legLen: 0.34 + (v % 2) * 0.04,
        tailLen: 0.24,
        collarColor: v % 2 === 0 ? primary : '#facc15',
        saddleColor: v % 3 === 2 ? primary : undefined,
        saddleTrim: secondary,
        goggles: v % 4 === 0,
        variantSeed: v,
      });
    }
    case 'pig':
      return buildQuadrupedCore('#ff96ad', '#ffb8c6', '#be123c', primary, secondary, bibNum, {
        bodyScale: [1.36, 0.95, 0.9],
        snoutLen: 0.22,
        earLen: 0.24,
        earDroop: 1,
        legLen: 0.42,
        tailLen: 0.24,
        variantSeed: v,
      });
    case 'polarbear':
      return buildQuadrupedCore('#eef6fc', '#ffffff', '#94a3b8', primary, secondary, bibNum, {
        bodyScale: [1.52, 1.04, 1.0],
        earLen: 0.15,
        goggles: true,
        legLen: 0.56,
        legRad: 0.13,
        variantSeed: v,
      });
  }

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);

  if (archetype === 'frog') {
    const palettes = [
      ['#4cd926', '#2ea414', '#bef264', '#f97316'],
      ['#06b6d4', '#0e7490', '#67e8f9', '#facc15'],
      ['#ef4444', '#b91c1c', '#fde047', '#0f172a'],
      ['#a3e635', '#4d7c0f', '#fef08a', '#ec4899'],
      ['#10b981', '#047857', '#6ee7b7', '#f59e0b'],
      ['#f97316', '#c2410c', '#fed7aa', '#1d4ed8'],
      ['#8b5cf6', '#6d28d9', '#ddd6fe', '#fbbf24'],
      ['#22c55e', '#15803d', '#86efac', '#ef4444'],
    ] as const;
    const [skin, darkSkin, spotHex, goggleHex] = pick(palettes, v);

    const torso = new THREE.Mesh(getSphereGeo(0.48, 28, 22), makeCarPaintMat(skin));
    torso.scale.set(1.25, 0.82, 1.08);
    torso.position.y = 0.54;
    body.add(torso);

    // Light belly patch & dorsal markings
    const underbelly = new THREE.Mesh(getSphereGeo(0.38, 22, 16), makeMat('#f8fafc', 0.5, 0));
    underbelly.scale.set(1.1, 0.45, 0.9);
    underbelly.position.set(0.08, 0.34, 0);
    body.add(underbelly);

    const spotMat = makeMat(spotHex, 0.4, 0.05);
    [[-0.2, 0.88, 0.16], [0.02, 0.9, -0.18], [-0.36, 0.78, -0.04]].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(getSphereGeo(0.085, 12, 10), spotMat);
      sp.scale.set(1, 0.5, 1);
      sp.position.set(sx, sy, sz);
      body.add(sp);
    });

    // Bulging top eyes & racing goggles
    const gL = new THREE.Mesh(getTorusGeo(0.15, 0.045, 12, 24), makeCarPaintMat(goggleHex));
    gL.position.set(0.34, 0.96, 0.2);
    gL.rotation.y = Math.PI * 0.5;
    const gR = gL.clone();
    gR.position.z = -0.2;
    head.add(gL, gR);

    addEyePair(head, 0.36, 0.96, 0.2, 0.092, '#141720');
    addSmileMouth(head, 0.54, 0.64, 0, 0.19);

    const fl = makeLimbPivot(body, 0.28, 0.34, 0.4, 0.08, 0.065, 0.34, skin, goggleHex);
    const fr = makeLimbPivot(body, 0.28, 0.34, -0.4, 0.08, 0.065, 0.34, skin, goggleHex);
    const rl = makeLimbPivot(body, -0.36, 0.4, 0.44, 0.13, 0.088, 0.46, darkSkin, goggleHex);
    const rr = makeLimbPivot(body, -0.36, 0.4, -0.44, 0.13, 0.088, 0.46, darkSkin, goggleHex);

    addBibPlate(body, bibNum, primary, 0.04, 0.56, 0.52, 0.36, 0.24);
    return { root, body, head, leftLeg: fl, rightLeg: fr, rearLeftLeg: rl, rearRightLeg: rr, labelAnchorY: 1.5 };
  }

  if (archetype === 'turtle') {
    const shellPalettes = [
      ['#15803d', '#fbbf24', '#4ade80', '#ef4444'],
      ['#0f766e', '#5eead4', '#34d399', '#3b82f6'],
      ['#9a3412', '#fbbf24', '#86efac', '#f97316'],
      ['#1d4ed8', '#facc15', '#4ade80', '#ec4899'],
      ['#6b21a8', '#e879f9', '#34d399', '#eab308'],
      ['#365314', '#bef264', '#4ade80', '#06b6d4'],
    ] as const;
    const [shellHex, rimHex, skinHex, skateHex] = pick(shellPalettes, v);

    const shell = new THREE.Mesh(
      cachedGeo('turtle_shell_058', () => new THREE.SphereGeometry(0.58, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeCarPaintMat(shellHex)
    );
    shell.scale.set(1.28, 0.9, 1.02);
    shell.position.y = 0.56;
    body.add(shell);

    // Raised scute pattern on shell
    const scuteMat = makeMat(rimHex, 0.45, 0.12);
    [[0, 0.99, 0], [0.28, 0.9, 0.2], [0.28, 0.9, -0.2], [-0.28, 0.9, 0.2], [-0.28, 0.9, -0.2]].forEach(([sx, sy, sz]) => {
      const scute = new THREE.Mesh(getCylGeo(0.11, 0.14, 0.06, 6), scuteMat);
      scute.position.set(sx, sy, sz);
      body.add(scute);
    });

    const rim = new THREE.Mesh(getTorusGeo(0.58, 0.075, 12, 28), makeGoldMat(rimHex));
    rim.rotation.x = Math.PI * 0.5;
    rim.scale.set(1.26, 1.0, 1);
    rim.position.y = 0.58;
    body.add(rim);

    // Visible turtle legs leading into proper quad roller skate boots
    const tHead = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeMat(skinHex, 0.4, 0.05));
    tHead.position.set(0.76, 0.74, 0);
    head.add(tHead);
    addEyePair(head, 0.9, 0.79, 0.095, 0.058);
    addSmileMouth(head, 0.94, 0.67, 0, 0.09);

    const wheels: THREE.Object3D[] = [];
    const skatePositions: [number, number][] = [
      [0.42, 0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [-0.42, -0.42],
    ];
    skatePositions.forEach(([sx, sz]) => {
      const leg = new THREE.Mesh(getCylGeo(0.08, 0.07, 0.26, 12), makeMat(skinHex, 0.48, 0.04));
      leg.position.set(sx, 0.4, sz);
      body.add(leg);
      // High-top quad roller skate boot
      const boot = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.18, 0.19, 0.04, 2), makeCarPaintMat(skateHex));
      boot.position.set(sx + 0.04, 0.24, sz);
      const cuff = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.08, 0.2, 0.02, 2), makeMat('#ffffff', 0.4, 0));
      cuff.position.set(sx, 0.34, sz);
      const plate = new THREE.Mesh(getRoundedBoxGeo(0.34, 0.04, 0.14, 0.01, 2), makeChromeMat());
      plate.position.set(sx + 0.04, 0.14, sz);
      // Front toe stop
      const stop = new THREE.Mesh(getCylGeo(0.036, 0.04, 0.06, 10), makeMat('#18181b', 0.75, 0));
      stop.position.set(sx + 0.2, 0.1, sz);
      body.add(boot, cuff, plate, stop);
      // Dual skate wheels per corner (inner + outer)
      wheels.push(addWheel(body, sx + 0.13, 0.085, sz + 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx - 0.05, 0.085, sz + 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx + 0.13, 0.085, sz - 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx - 0.05, 0.085, sz - 0.09, 0.085, 0.052, '#facc15'));
    });

    addBibPlate(body, bibNum, primary, 0, 0.76, 0.58, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.55 };
  }

  if (archetype === 'panda') {
    return buildQuadrupedCore('#f5f5f5', '#262626', '#171717', primary, secondary, bibNum, {
      bodyScale: [1.45, 0.94, 0.9],
      legLen: 0.52,
      legRad: 0.11,
      spotsHex: '#171717',
      eyeColor: '#171717',
    });
  }

  if (archetype === 'snail') {
    const shellColors = ['#ff6622', '#ec4899', '#8b5cf6', '#0ea5e9', '#10b981', '#eab308'];
    const bodyColors = ['#22c7b8', '#fde68a', '#fbcfe8', '#a5f3fc', '#d9f99d'];
    const footHex = pick(bodyColors, v);
    const foot = new THREE.Mesh(getCylGeo(0.24, 0.28, 1.48, 24), makeMat(footHex, 0.28, 0.05));
    foot.rotation.z = -Math.PI * 0.5;
    foot.position.y = 0.24;
    body.add(foot);

    const shell = new THREE.Mesh(getTorusGeo(0.34, 0.19, 18, 32), makeCarPaintMat(pick(shellColors, v)));
    shell.position.set(-0.1, 0.7, 0);
    body.add(shell);

    const spiral = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeGoldMat(secondary));
    spiral.position.set(-0.1, 0.7, 0);
    body.add(spiral);

    const stL = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.42, 14), makeMat(footHex, 0.35, 0));
    stL.position.set(0.58, 0.6, 0.13);
    const stR = stL.clone();
    stR.position.z = -0.13;
    head.add(stL, stR);

    addEyePair(head, 0.6, 0.82, 0.13, 0.08);
    addSmileMouth(head, 0.7, 0.32, 0, 0.1);

    addBibPlate(body, bibNum, primary, -0.1, 0.7, 0.28, 0.34, 0.22);
    return { root, body, head, labelAnchorY: 1.45 };
  }

  if (archetype === 'duck' || archetype === 'chicken' || archetype === 'penguin') {
    const isDuck = archetype === 'duck';
    const isPen = archetype === 'penguin';
    const duckShellMat = makeMat('#ffd528', 0.16, 0.08, {
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    });
    const bodyColor = isDuck ? '#ffd528' : isPen ? '#1c2436' : '#fff5e0';
    const torso = new THREE.Mesh(
      getSphereGeo(0.46, 28, 22),
      isDuck ? duckShellMat : makeFurMat(bodyColor, '#ffffff', 0.72)
    );
    torso.scale.set(isDuck ? 1.36 : 0.94, isPen ? 1.35 : 0.96, isDuck ? 0.95 : 0.9);
    torso.position.y = isPen ? 0.74 : 0.58;
    body.add(torso);

    if (isDuck) {
      // Cute upturned derby duck tail curl
      const tail = new THREE.Mesh(getConeGeo(0.18, 0.34, 18), duckShellMat);
      tail.rotation.z = 0.85;
      tail.position.set(-0.56, 0.78, 0);
      body.add(tail);
    }

    if (isPen) {
      const belly = new THREE.Mesh(getSphereGeo(0.38, 24, 18), makeMat('#ffffff', 0.65, 0));
      belly.scale.set(0.72, 1.18, 0.88);
      belly.position.set(0.18, 0.7, 0);
      body.add(belly);
    }

    const headColor = isDuck ? '#ffd528' : bodyColor;
    const birdHead = new THREE.Mesh(
      getSphereGeo(isDuck ? 0.3 : 0.28, 26, 20),
      isDuck ? duckShellMat : makeMat(headColor, 0.75, 0.08)
    );
    birdHead.position.set(isDuck ? 0.42 : 0.1, isPen ? 1.36 : 1.06, 0);
    head.add(birdHead);

    if (isPen) {
      const gog = new THREE.Mesh(getCylGeo(0.28, 0.28, 0.09, 24), makeChromeMat());
      gog.position.set(0.1, 1.42, 0);
      head.add(gog);
    } else if (isDuck && v % 3 === 0) {
      // Sporty racing swim goggles on select derby ducks
      const strapColors = ['#0ea5e9', '#ec4899', '#22c55e', '#8b5cf6'];
      const gStrap = new THREE.Mesh(getTorusGeo(0.295, 0.03, 10, 26), makeCarPaintMat(strapColors[v % strapColors.length]));
      gStrap.rotation.x = Math.PI * 0.5;
      gStrap.position.set(0.42, 1.16, 0);
      const lensL = new THREE.Mesh(getTorusGeo(0.082, 0.022, 10, 20), makeCarPaintMat(strapColors[v % strapColors.length]));
      lensL.rotation.y = Math.PI * 0.5;
      lensL.position.set(0.66, 1.16, 0.14);
      const lensR = lensL.clone();
      lensR.position.z = -0.14;
      const glassMat = makeMat('#bae6fd', 0.08, 0.25, {
        clearcoat: 0.95,
        clearcoatRoughness: 0.06,
      });
      const glassL = new THREE.Mesh(getCylGeo(0.072, 0.072, 0.02, 18), glassMat);
      glassL.rotation.z = Math.PI * 0.5;
      glassL.position.copy(lensL.position);
      const glassR = glassL.clone();
      glassR.position.copy(lensR.position);
      head.add(gStrap, lensL, lensR, glassL, glassR);
    } else if (!isDuck) {
      const comb = new THREE.Mesh(
        getRoundedBoxGeo(0.26, 0.2, 0.08, 0.03, 2),
        makeCarPaintMat('#e61c34')
      );
      comb.position.set(0.12, 1.32, 0);
      head.add(comb);
    }

    if (isDuck) {
      // Sleek rounded cheerful orange duck bill
      const billMat = makeMat('#ff6b1a', 0.22, 0.05, {
        clearcoat: 0.72,
        clearcoatRoughness: 0.14,
      });
      const bill = new THREE.Mesh(getSphereGeo(0.14, 22, 16), billMat);
      bill.scale.set(1.55, 0.52, 1.15);
      bill.position.set(0.7, 1.0, 0);
      const billLip = new THREE.Mesh(getSphereGeo(0.11, 18, 14), billMat);
      billLip.scale.set(1.35, 0.36, 0.96);
      billLip.position.set(0.68, 0.94, 0);
      head.add(bill, billLip);
    } else {
      const bill = new THREE.Mesh(getConeGeo(0.11, 0.3, 16), makeMat('#ff9f1c', 0.35, 0.05));
      bill.rotation.z = -Math.PI * 0.5;
      bill.position.set(0.4, isPen ? 1.32 : 1.02, 0);
      head.add(bill);
    }

    addEyePair(head, (isDuck ? 0.42 : 0.1) + 0.2, isPen ? 1.42 : 1.14, 0.14, 0.062);

    const wL = makeLimbPivot(body, 0.04, isPen ? 0.98 : 0.74, 0.42, 0.13, 0.04, 0.46, isDuck ? '#facc15' : headColor);
    const wR = makeLimbPivot(body, 0.04, isPen ? 0.98 : 0.74, -0.42, 0.13, 0.04, 0.46, isDuck ? '#facc15' : headColor);
    const footOrange = isDuck ? '#ff6b1a' : '#ff9f1c';
    const lL = makeLimbPivot(body, 0, 0.28, 0.17, 0.07, 0.06, 0.28, footOrange, footOrange);
    const rL = makeLimbPivot(body, 0, 0.28, -0.17, 0.07, 0.06, 0.28, footOrange, footOrange);
    const wakeRing = isDuck ? attachWakeRing(root, 0.88) : undefined;

    addBibPlate(body, bibNum, primary, 0, isPen ? 0.74 : 0.6, 0.46, 0.34, 0.22);
    return {
      root,
      body,
      head,
      leftArm: wL,
      rightArm: wR,
      leftLeg: lL,
      rightLeg: rL,
      wakeRing,
      labelAnchorY: isPen ? 1.95 : 1.65,
    };
  }

  if (archetype === 'rabbit' || archetype === 'kangaroo') {
    const isRoo = archetype === 'kangaroo';
    const coat = isRoo ? '#c8712f' : '#d8b798';
    const torso = new THREE.Mesh(getSphereGeo(isRoo ? 0.46 : 0.38, 28, 20), makeFurMat(coat));
    torso.scale.set(0.96, 1.32, 0.9);
    torso.position.y = isRoo ? 0.78 : 0.58;
    body.add(torso);

    const kHead = new THREE.Mesh(getSphereGeo(isRoo ? 0.25 : 0.24, 24, 18), makeFurMat(coat));
    kHead.position.set(0.18, isRoo ? 1.42 : 1.1, 0);
    head.add(kHead);

    const earH = isRoo ? 0.3 : 0.52;
    const eL = new THREE.Mesh(getConeGeo(0.07, earH, 16), makeFurMat(coat));
    eL.position.set(0.12, (isRoo ? 1.42 : 1.1) + earH * 0.65, 0.13);
    const eR = eL.clone();
    eR.position.z = -0.13;
    head.add(eL, eR);

    addEyePair(head, 0.36, isRoo ? 1.48 : 1.16, 0.13, 0.058);
    addSmileMouth(head, 0.38, isRoo ? 1.36 : 1.04, 0, 0.085);

    const lL = makeLimbPivot(body, 0.06, 0.44, 0.23, 0.11, 0.075, 0.44, coat, coat);
    const rL = makeLimbPivot(body, 0.06, 0.44, -0.23, 0.11, 0.075, 0.44, coat, coat);
    const tail = new THREE.Mesh(getConeGeo(isRoo ? 0.12 : 0.13, isRoo ? 0.92 : 0.24, 18), makeMat(isRoo ? coat : '#ffffff', 0.8, 0));
    tail.position.set(-0.5, 0.48, 0);
    tail.rotation.z = Math.PI * 0.62;
    body.add(tail);

    addBibPlate(body, bibNum, primary, 0.06, isRoo ? 0.8 : 0.6, 0.4, 0.34, 0.22);
    return { root, body, head, leftLeg: lL, rightLeg: rL, tail, labelAnchorY: isRoo ? 2.0 : 1.8 };
  }

  // 'gorilla' or 'dinosaur'
  const isDino = archetype === 'dinosaur';
  const gorillaCoats = [
    ['#2d323b', '#9ca3af'],
    ['#1e1b18', '#cbd5e1'],
    ['#3f322a', '#a8a29e'],
    ['#374151', '#d1d5db'],
    ['#4a3b32', '#94a3b8'],
    ['#1f2937', '#e5e7eb'],
  ] as const;
  const dinoCoats = ['#1fb57a', '#16a34a', '#0284c7', '#7c3aed', '#ea580c'];
  const [col, backHex] = isDino ? [pick(dinoCoats, v), '#ff5238'] : pick(gorillaCoats, v);

  const chest = new THREE.Mesh(getSphereGeo(0.52, 28, 22), makeFurMat(col, '#94a3b8', 0.85));
  chest.scale.set(1.06, 1.26, 0.96);
  chest.position.y = 0.84;
  body.add(chest);

  if (!isDino) {
    // Silverback saddle fur + muscular chest plate
    const silverBack = new THREE.Mesh(getSphereGeo(0.42, 20, 16), makeFurMat(backHex, '#ffffff', 0.86));
    silverBack.scale.set(0.86, 0.92, 0.9);
    silverBack.position.set(-0.2, 0.96, 0);
    body.add(silverBack);
  }

  const cHead = new THREE.Mesh(
    isDino ? getRoundedBoxGeo(0.58, 0.36, 0.38, 0.06, 3) : getSphereGeo(0.3, 24, 18),
    makeMat(col, 0.6, 0.05)
  );
  cHead.position.set(isDino ? 0.36 : 0.18, 1.48, 0);
  head.add(cHead);

  if (!isDino) {
    const brow = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.11, 0.38, 0.04, 2), makeMat('#18181b', 0.65, 0.04));
    brow.position.set(0.34, 1.6, 0);
    head.add(brow);
  }

  addEyePair(head, isDino ? 0.54 : 0.38, 1.52, 0.14, 0.06, isDino ? '#fbbf24' : '#141720');
  addSmileMouth(head, isDino ? 0.62 : 0.4, 1.36, 0, 0.13);

  if (isDino) {
    const spikeMat = makeMat(backHex, 0.4, 0.05);
    [1.4, 1.16, 0.9, 0.65].forEach((sy, idx) => {
      const sp = new THREE.Mesh(getConeGeo(0.085, 0.24, 14), spikeMat);
      sp.position.set(-0.28 - idx * 0.1, sy, 0);
      sp.rotation.z = 0.85;
      body.add(sp);
    });
  }

  const tail = isDino
    ? new THREE.Mesh(getConeGeo(0.17, 1.02, 20), makeMat(col, 0.55, 0.05))
    : undefined;
  if (tail) {
    tail.position.set(-0.68, 0.6, 0);
    tail.rotation.z = Math.PI * 0.58;
    body.add(tail);
  }

  const lL = makeLimbPivot(body, 0, 0.4, 0.23, 0.13, 0.1, 0.4, col);
  const rL = makeLimbPivot(body, 0, 0.4, -0.23, 0.13, 0.1, 0.4, col);
  const lA = makeLimbPivot(body, 0.13, 1.04, 0.46, 0.12, 0.082, 0.52, col);
  const rA = makeLimbPivot(body, 0.13, 1.04, -0.46, 0.12, 0.082, 0.52, col);

  addBibPlate(body, bibNum, primary, 0.08, 0.84, 0.5, 0.4, 0.26);
  return { root, body, head, leftLeg: lL, rightLeg: rL, leftArm: lA, rightArm: rA, tail, labelAnchorY: 2.05 };
}
