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
  getExtrudeShapeGeo,
  getLatheGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
  getTubeGeo,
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

/** Shared curved leaf-shaped animal ear with gentle taper */
function getLeafEarGeo(radius: number, len: number): THREE.LatheGeometry {
  return getLatheGeo(
    `leaf_ear:${radius.toFixed(2)}:${len.toFixed(2)}`,
    [
      [0.001, -len * 0.5],
      [radius * 0.82, -len * 0.36],
      [radius * 1.05, -len * 0.08],
      [radius * 0.78, len * 0.24],
      [radius * 0.36, len * 0.42],
      [0.001, len * 0.5],
    ],
    10
  );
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
    hasTrunk?: boolean;
    hasTusks?: boolean;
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
  const bodyY = legL + 0.34 * bScale[1];

  const fur = opts.pearlescent ? makePearlMat(bodyHex) : makeFurMat(bodyHex, '#fff6eb', 0.88);

  // Sculpted anatomical quadruped torso (muscular croup -> tucked waist -> deep chest brisket)
  const torsoGeo = getLatheGeo(
    'quad_torso_v2',
    [
      [0.001, -0.58],
      [0.24, -0.52],
      [0.4, -0.36],
      [0.41, -0.18],
      [0.37, 0.02], // subtle anatomical waist tuck
      [0.44, 0.28], // deep ribcage/chest
      [0.39, 0.46],
      [0.22, 0.56],
      [0.001, 0.59],
    ],
    22
  );
  const torso = new THREE.Mesh(torsoGeo, fur);
  torso.rotation.z = -Math.PI * 0.5;
  torso.scale.set(bScale[1], bScale[0], bScale[2]);
  torso.position.y = bodyY;
  body.add(torso);

  if (opts.hump) {
    if (opts.doubleHump) {
      const h1 = new THREE.Mesh(getSphereGeo(0.27, 20, 14), fur);
      h1.scale.set(0.96, 1.24, 0.82);
      h1.position.set(0.22, bodyY + 0.34, 0);
      const h2 = new THREE.Mesh(getSphereGeo(0.27, 20, 14), fur);
      h2.scale.set(0.96, 1.2, 0.82);
      h2.position.set(-0.24, bodyY + 0.32, 0);
      body.add(h1, h2);
    } else {
      const hump = new THREE.Mesh(getSphereGeo(0.32, 22, 16), fur);
      hump.scale.set(1.08, 1.26, 0.84);
      hump.position.set(0, bodyY + 0.36, 0);
      body.add(hump);
    }
  }

  if (opts.saddleColor) {
    const tapestryMat = makeTapestryMat(opts.saddleColor, opts.saddleTrim ?? secondary);
    // Curved saddle blanket hugging the anatomical back arch
    const blanketGeo = cachedGeo(
      'saddle_blanket_arc',
      () => new THREE.CylinderGeometry(0.45, 0.46, 0.72, 18, 1, false, -Math.PI * 0.42, Math.PI * 0.84)
    );
    const blanket = new THREE.Mesh(blanketGeo, tapestryMat);
    blanket.rotation.z = Math.PI * 0.5;
    blanket.scale.set(1.02 * bScale[1], 1.0, 1.02 * bScale[2]);
    blanket.position.set(-0.02, bodyY + 0.02, 0);

    const saddle = new THREE.Mesh(
      getRoundedBoxGeo(0.52, 0.14, 0.62, 0.04, 2),
      makeMat(opts.saddleColor, 0.46, 0.06)
    );
    saddle.position.set(-0.02, bodyY + 0.38 * bScale[1], 0);
    const stirrupL = new THREE.Mesh(getTorusGeo(0.075, 0.018, 8, 16), makeGoldMat('#fbbf24'));
    stirrupL.position.set(-0.02, bodyY - 0.08, 0.42 * bScale[2]);
    const stirrupR = stirrupL.clone();
    stirrupR.position.z = -0.42 * bScale[2];
    body.add(blanket, saddle, stirrupL, stirrupR);

    const tasselPalette = ['#ef4444', '#facc15', '#38bdf8', '#22c55e', '#f472b6'];
    [-0.44 * bScale[2], 0.44 * bScale[2]].forEach((zOff) => {
      [-0.28, -0.14, 0, 0.14, 0.28].forEach((xOff, idx) => {
        const tassel = new THREE.Mesh(
          getConeGeo(0.032, 0.1, 8),
          makeMat(tasselPalette[(idx + seed) % tasselPalette.length], 0.78, 0.04)
        );
        tassel.rotation.x = Math.PI;
        tassel.position.set(xOff, bodyY + 0.05, zOff);
        body.add(tassel);
      });
    });
  }

  if (opts.spotsHex) {
    const spMat = makeMat(opts.spotsHex, 0.88, 0);
    const spotLayouts: [number, number, number, number][][] = [
      [[0.22, bodyY + 0.16, 0.34, 0.13], [-0.24, bodyY + 0.09, -0.32, 0.14], [0.02, bodyY + 0.3, -0.22, 0.12], [-0.08, bodyY - 0.1, 0.32, 0.12]],
      [[0.14, bodyY + 0.22, 0.32, 0.15], [-0.18, bodyY + 0.12, 0.34, 0.12], [0.26, bodyY + 0.06, -0.31, 0.14], [-0.26, bodyY + 0.24, -0.24, 0.14]],
      [[-0.04, bodyY + 0.24, 0.32, 0.14], [0.24, bodyY - 0.04, 0.32, 0.13], [-0.2, bodyY + 0.02, -0.33, 0.15], [0.16, bodyY + 0.26, -0.2, 0.12]],
    ];
    pick(spotLayouts, seed).forEach(([sx, sy, sz, sr]) => {
      const sp = new THREE.Mesh(getSphereGeo(sr, 12, 10), spMat);
      sp.scale.set(1.1, 0.9, 0.45);
      sp.position.set(sx, sy, sz * bScale[2]);
      body.add(sp);
    });
  }

  if (opts.stripesHex) {
    const stMat = makeMat(opts.stripesHex, 0.9, 0);
    const count = 4 + (seed % 2);
    for (let i = 0; i < count; i++) {
      const bx = -0.34 + (i / (count - 1)) * 0.68;
      const band = new THREE.Mesh(getTorusGeo(0.36 * Math.min(bScale[1], bScale[2]) + 0.04, 0.028 + (i % 2) * 0.01, 8, 22), stMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.set(bx, bodyY, 0);
      body.add(band);
    }
  }

  // Sweeping anatomical S-curved neck (TubeGeometry tapered seamlessly from brisket to cranium!)
  const neckX = opts.neckX ?? 0.56;
  const neckY = opts.neckY ?? bodyY + 0.38;
  const neckStart: [number, number, number] = [0.36 * bScale[0], bodyY + 0.08 * bScale[1], 0];
  const neckMid1: [number, number, number] = [0.44 * bScale[0], bodyY + 0.26 * bScale[1], 0];
  const neckMid2: [number, number, number] = [neckX + 0.02, (bodyY + neckY) * 0.5 + 0.14, 0];
  const neckEnd: [number, number, number] = [neckX + 0.1, neckY + 0.14, 0];
  const neckRadius = opts.hasTrunk ? 0.26 : opts.headSize && opts.headSize < 0.24 ? 0.16 : 0.19;
  const neckGeo = getTubeGeo(
    `qneck:${neckX.toFixed(2)}:${neckY.toFixed(2)}:${bScale[0].toFixed(2)}:${neckRadius.toFixed(2)}`,
    [neckStart, neckMid1, neckMid2, neckEnd],
    14,
    neckRadius,
    12,
    0.66
  );
  const neck = new THREE.Mesh(neckGeo, fur);
  head.add(neck);

  // Sculpted head cranium + cheek/jaw bridge + tapered muzzle
  const hs = opts.headSize ?? 0.26;
  const skull = new THREE.Mesh(getSphereGeo(hs, 22, 16), fur);
  skull.scale.set(1.12, 0.96, 0.92);
  skull.position.set(neckX + 0.12, neckY + 0.16, 0);
  head.add(skull);

  const snLen = opts.snoutLen ?? 0.3;
  if (opts.hasTrunk) {
    // Elephant S-curved ribbed proboscis trunk!
    const trunkGeo = getTubeGeo(
      `ele_trunk:${seed % 2}`,
      [
        [neckX + 0.34, neckY + 0.1, 0],
        [neckX + 0.62, neckY - 0.08, 0],
        [neckX + 0.72, neckY - 0.38, 0],
        [neckX + 0.86, neckY - 0.26 + (seed % 2) * 0.12, 0],
      ],
      16,
      0.13,
      12,
      0.38
    );
    const trunk = new THREE.Mesh(trunkGeo, fur);
    head.add(trunk);
  } else {
    const muzzle = new THREE.Mesh(getSphereGeo(hs * 0.68, 20, 14), makeFurMat(muzzleHex, '#fff4e8', 0.9));
    muzzle.scale.set(snLen / 0.24, 0.78, 0.8);
    muzzle.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.22, neckY + 0.09, 0);
    head.add(muzzle);

    const nostrilMat = makeMat('#161414', 0.92, 0);
    const nL = new THREE.Mesh(getSphereGeo(hs * 0.072, 8, 6), nostrilMat);
    nL.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.45, neckY + 0.11, hs * 0.13);
    const nR = nL.clone();
    nR.position.z = -hs * 0.13;
    const noseTip = new THREE.Mesh(
      getSphereGeo(hs * 0.11, 10, 8),
      makeMat(opts.pearlescent ? '#c988a4' : '#18161a', 0.32, 0.06)
    );
    noseTip.scale.set(0.58, 0.66, 1.0);
    noseTip.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.54, neckY + 0.12, 0);
    head.add(nL, nR, noseTip);
  }

  addEyePair(head, neckX + 0.12 + hs * 0.54, neckY + 0.24, hs * 0.46, hs * 0.2, opts.eyeColor ?? '#2a1c14');
  if (!opts.hasTrunk) {
    addSmileMouth(head, neckX + 0.12 + hs * 0.88, neckY + 0.03, 0, hs * 0.3);
  }

  if (opts.royalBridle) {
    const goldMat = makeGoldMat('#e6b84c');
    const collar = new THREE.Mesh(getTorusGeo(0.22, 0.03, 10, 22), goldMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.rotation.y = 0.28;
    collar.position.set(neckX * 0.88, bodyY + 0.24, 0);
    const chestHarness = new THREE.Mesh(getTorusGeo(0.32, 0.024, 8, 22), goldMat);
    chestHarness.rotation.y = Math.PI * 0.5;
    chestHarness.position.set(neckX * 0.56, bodyY + 0.08, 0);
    const gem = new THREE.Mesh(
      getSphereGeo(0.064, 14, 10),
      makeCarPaintMat(opts.eyeColor ?? '#a855f7')
    );
    gem.position.set(neckX * 0.88 + 0.21, bodyY + 0.18, 0);
    head.add(collar, chestHarness, gem);
  }

  if (opts.goggles) {
    const gBand = new THREE.Mesh(getCylGeo(hs * 1.02, hs * 1.02, 0.085, 20), makeChromeMat());
    gBand.position.set(neckX + 0.12, neckY + 0.27, 0);
    head.add(gBand);
  }

  if (opts.collarColor) {
    const collar = new THREE.Mesh(getTorusGeo(0.21, 0.034, 8, 18), makeMat(opts.collarColor, 0.58, 0.04));
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(neckX * 0.88, bodyY + 0.2, 0);
    const tag = new THREE.Mesh(getSphereGeo(0.052, 10, 8), makeGoldMat('#e6b84c'));
    tag.position.set(neckX + 0.04, bodyY + 0.09, 0);
    head.add(collar, tag);
  }

  if (opts.bell) {
    const strap = new THREE.Mesh(getTorusGeo(0.23, 0.032, 8, 18), makeMat(primary, 0.62, 0.04));
    strap.rotation.x = Math.PI * 0.5;
    strap.position.set(neckX * 0.88, bodyY + 0.18, 0);
    const bell = new THREE.Mesh(getConeGeo(0.085, 0.14, 14), makeGoldMat('#e6b84c'));
    bell.position.set(neckX + 0.08, bodyY + 0.04, 0);
    head.add(strap, bell);
  }

  // Sculpted curved leaf-shaped ears (no sharp cones!)
  const earL = opts.earLen ?? 0.24;
  const earGeo = getLeafEarGeo(opts.hasTrunk ? 0.18 : 0.078, earL);
  const eLeft = new THREE.Mesh(earGeo, fur);
  eLeft.scale.set(0.46, 1.0, 1.0);
  eLeft.position.set(neckX + 0.02, neckY + 0.16 + hs * 0.88, hs * 0.6);
  eLeft.rotation.z = opts.earDroop ? -1.85 : 0.22;
  eLeft.rotation.x = opts.earDroop ? 0.45 : -0.22;
  const eRight = eLeft.clone();
  eRight.position.z = -hs * 0.6;
  eRight.rotation.x = opts.earDroop ? -0.45 : 0.22;
  head.add(eLeft, eRight);

  const innerEarMat = makeFurMat(opts.pearlescent ? '#e2b8cb' : '#c79f96', '#f2dcd4', 0.92);
  const inGeo = getLeafEarGeo(opts.hasTrunk ? 0.13 : 0.052, earL * 0.78);
  const inL = new THREE.Mesh(inGeo, innerEarMat);
  inL.scale.set(0.42, 1.0, 0.92);
  inL.position.set(neckX + 0.038, neckY + 0.16 + hs * 0.88, hs * 0.58);
  inL.rotation.z = eLeft.rotation.z;
  inL.rotation.x = eLeft.rotation.x;
  const inR = inL.clone();
  inR.position.z = -hs * 0.58;
  inR.rotation.x = eRight.rotation.x;
  head.add(inL, inR);

  if (opts.hasTusks) {
    const ivoryMat = makeMat('#fef9e7', 0.28, 0.05);
    [-0.14, 0.14].forEach((tz) => {
      const tusk = new THREE.Mesh(
        getTubeGeo(
          `ele_tusk:${tz > 0 ? 'l' : 'r'}`,
          [
            [neckX + 0.3, neckY + 0.02, tz],
            [neckX + 0.54, neckY - 0.04, tz * 1.25],
            [neckX + 0.72, neckY + 0.12, tz * 1.15],
          ],
          12,
          0.048,
          8,
          0.2
        ),
        ivoryMat
      );
      head.add(tusk);
    });
  } else if (opts.hornColor) {
    const hL = new THREE.Mesh(
      getTubeGeo(
        'quad_horn',
        [[0, 0, 0], [0.02, 0.12, 0.03], [-0.02, 0.22, 0.02]],
        8,
        0.046,
        8,
        0.25
      ),
      makeMat(opts.hornColor, 0.38, 0.08)
    );
    hL.position.set(neckX + 0.1, neckY + 0.16 + hs * 0.88, hs * 0.38);
    const hR = hL.clone();
    hR.scale.z = -1;
    hR.position.z = -hs * 0.38;
    head.add(hL, hR);
  }

  if (opts.unicornHorn) {
    const hornColors = ['#ffd700', '#f472b6', '#38bdf8', '#fde68a', '#e879f9'];
    // Sculpted LatheGeometry ribbed spiral horn
    const hornProfile: [number, number][] = [[0.001, 0]];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const baseR = 0.074 * (1 - t * 0.92);
      const wave = Math.sin(t * Math.PI * 10) * 0.011 * (1 - t * 0.7);
      hornProfile.push([Math.max(0.002, baseR + wave), t * 0.56]);
    }
    const uHorn = new THREE.Mesh(getLatheGeo('unicorn_spiral_horn', hornProfile, 16), makeGoldMat(pick(hornColors, seed)));
    uHorn.position.set(neckX + 0.19, neckY + 0.16 + hs * 0.86, 0);
    uHorn.rotation.z = -0.38;
    head.add(uHorn);

    const tipGlint = new THREE.Mesh(
      getSphereGeo(0.036, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fde047', emissiveIntensity: 2.0, roughness: 0.08 })
    );
    tipGlint.position.set(neckX + 0.19 + Math.sin(0.38) * 0.56, neckY + 0.16 + hs * 0.86 + Math.cos(0.38) * 0.56, 0);
    head.add(tipGlint);
  }

  if (opts.maneHex || opts.rainbowMane) {
    const rainbow = ['#ec4899', '#fb923c', '#fde047', '#4ade80', '#38bdf8', '#a855f7'];
    const strandCount = opts.rainbowMane ? 6 : 5;
    for (let i = 0; i < strandCount; i++) {
      const mc = opts.rainbowMane ? rainbow[i % rainbow.length] : (i % 2 === 0 ? opts.maneHex! : secondary);
      const lockMat = opts.rainbowMane ? makePearlMat(mc) : makeFurMat(mc, '#ffffff', 0.84);
      const lock = new THREE.Mesh(
        getTubeGeo(
          `mane_lock:${i}`,
          [
            [0, 0, 0],
            [-0.12, -0.04, (i % 2 === 0 ? 1 : -1) * 0.04],
            [-0.26, -0.14, (i % 2 === 0 ? 1 : -1) * 0.06],
          ],
          8,
          0.062 - i * 0.004,
          8,
          0.2
        ),
        lockMat
      );
      lock.position.set(neckX - 0.02 - i * 0.055, neckY + 0.24 - i * 0.095, (i % 2 === 0 ? 1 : -1) * 0.02);
      head.add(lock);
    }
  }

  // Sculpted flowing curved tail plume
  const tailLen = opts.tailLen ?? 0.48;
  const tailGroup = new THREE.Group();
  tailGroup.position.set(-0.56 * bScale[0], bodyY + 0.08 * bScale[1], 0);
  body.add(tailGroup);

  const mainTailMat = opts.rainbowMane ? makePearlMat('#ec4899') : makeFurMat(opts.maneHex ?? bodyHex, '#ffffff', 0.84);
  const tailGeo = getTubeGeo(
    `qtail:${tailLen.toFixed(2)}`,
    [[0, 0, 0], [-tailLen * 0.32, -tailLen * 0.14, 0], [-tailLen * 0.62, -tailLen * 0.44, 0], [-tailLen * 0.78, -tailLen * 0.75, 0]],
    12,
    0.072,
    8,
    0.22
  );
  const mainTail = new THREE.Mesh(tailGeo, mainTailMat);
  tailGroup.add(mainTail);
  if (opts.rainbowMane) {
    ['#f472b6', '#facc15', '#38bdf8', '#a855f7'].forEach((hex, idx) => {
      const strand = new THREE.Mesh(tailGeo, makePearlMat(hex));
      strand.scale.setScalar(0.84);
      strand.rotation.y = (idx - 1.5) * 0.16;
      tailGroup.add(strand);
    });
  }

  const fDist = 0.28 * bScale[0];
  const zSpread = 0.26 * bScale[2];
  const fl = makeLimbPivot(body, fDist, legL + 0.08, zSpread, legR, legR * 0.82, legL, bodyHex, hoofHex);
  const fr = makeLimbPivot(body, fDist, legL + 0.08, -zSpread, legR, legR * 0.82, legL, bodyHex, hoofHex);
  const rl = makeLimbPivot(body, -fDist, legL + 0.08, zSpread, legR * 1.12, legR * 0.85, legL, bodyHex, hoofHex);
  const rr = makeLimbPivot(body, -fDist, legL + 0.08, -zSpread, legR * 1.12, legR * 0.85, legL, bodyHex, hoofHex);

  addBibPlate(body, bibNum, primary, 0, bodyY, 0.45 * bScale[2], 0.38, 0.26);
  return {
    root,
    body,
    head,
    leftLeg: fl,
    rightLeg: fr,
    rearLeftLeg: rl,
    rearRightLeg: rr,
    tail: tailGroup,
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
        earLen: 0.14,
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
        neckX: 0.56,
        headSize: 0.36,
        snoutLen: 0.36,
        earLen: 0.54,
        earDroop: 1,
        legLen: 0.6,
        legRad: 0.15,
        hasTrunk: true,
        hasTusks: true,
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
        earLen: 0.46,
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
        earLen: 0.16,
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
        earLen: 0.3,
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
        earLen: 0.24,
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
        earLen: 0.24 + (v % 3) * 0.04,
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
        earLen: 0.16 + (v % 3) * 0.03,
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
        earLen: 0.22,
        earDroop: 1,
        legLen: 0.42,
        tailLen: 0.24,
        variantSeed: v,
      });
    case 'polarbear':
      return buildQuadrupedCore('#eef6fc', '#ffffff', '#94a3b8', primary, secondary, bibNum, {
        bodyScale: [1.52, 1.04, 1.0],
        earLen: 0.14,
        goggles: true,
        legLen: 0.56,
        legRad: 0.13,
        variantSeed: v,
      });
    case 'panda':
      return buildQuadrupedCore('#f5f5f5', '#262626', '#171717', primary, secondary, bibNum, {
        bodyScale: [1.45, 0.94, 0.9],
        legLen: 0.52,
        legRad: 0.11,
        spotsHex: '#171717',
        eyeColor: '#171717',
        variantSeed: v,
      });
  }

  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);

  if (archetype === 'frog') {
    // Rich natural rainforest & marsh amphibian palettes (no neon toy plastic!)
    const palettes = [
      ['#2f6e39', '#1b4322', '#7ac74f', '#cfd9be', '#d99b26'], // Marsh Bullfrog
      ['#256d85', '#133d4d', '#1c1c1e', '#d2e6ed', '#e0a82e'], // Cobalt Dart
      ['#b86e18', '#6e3d0a', '#e6c245', '#ede4ce', '#f2b705'], // Golden Mantella
      ['#246b3c', '#124021', '#88c980', '#dde3cc', '#d48b1e'], // Emerald Tree Frog
      ['#20635d', '#113b37', '#5cb3a7', '#d5e6e2', '#e0b03b'], // Mossy Lagoon
      ['#9c2929', '#571212', '#1d2229', '#ebdada', '#e3a52b'], // Crimson Poison Dart
      ['#4b6b19', '#293b0b', '#a8cc5c', '#e1e8ce', '#d9ad26'], // Canopy Leaf Frog
      ['#563487', '#2f1654', '#c96f9f', '#e5dcf0', '#e3be39'], // Orchid Dart
      ['#9e4219', '#5c240b', '#db9a3b', '#ede0cf', '#d6861c'], // Copper Bullfrog
      ['#1e6478', '#103b47', '#61b5c7', '#d8ebf0', '#d9b22e'], // Teal Stream Frog
    ] as const;
    const [skin, darkSkin, spotHex, bellyHex, irisHex] = pick(palettes, v);
    const scaleVar = 0.94 + (v % 4) * 0.04;

    const frogGrp = new THREE.Group();
    frogGrp.scale.setScalar(scaleVar);
    body.add(frogGrp);

    // Semi-matte moist amphibian skin (subtle wet sheen without metallic/toy gloss)
    const skinMat = makeMat(skin, 0.42, 0.02, { clearcoat: 0.34, clearcoatRoughness: 0.28, envMapIntensity: 0.85 });
    const darkMat = makeMat(darkSkin, 0.48, 0.02, { clearcoat: 0.28, clearcoatRoughness: 0.32, envMapIntensity: 0.8 });
    const bellyMat = makeMat(bellyHex, 0.56, 0.01);
    const patternMat = makeMat(spotHex, 0.46, 0.02, { clearcoat: 0.24 });
    const irisMat = makeMat(irisHex, 0.14, 0.06, { clearcoat: 0.9 });
    const pupilMat = makeMat('#0a0c10', 0.06, 0.08, { clearcoat: 1.0 });

    // Sculpted anatomical leaning amphibian torso (broad shoulder girdle tapering to narrow waist & hip)
    const frogTorsoGeo = getLatheGeo(
      'frog_torso_v2',
      [
        [0.001, -0.52],
        [0.2, -0.44],
        [0.27, -0.24], // narrow pelvis
        [0.33, -0.02], // flared flank
        [0.39, 0.22], // broad shoulder girdle
        [0.32, 0.42],
        [0.001, 0.5],
      ],
      18
    );
    const torso = new THREE.Mesh(frogTorsoGeo, skinMat);
    torso.rotation.z = -Math.PI * 0.5 + 0.32;
    torso.scale.set(0.68, 1.05, 1.06);
    torso.position.set(-0.04, 0.46, 0);
    frogGrp.add(torso);

    // Subtle cream/pale ventral chest & throat pouch
    const belly = new THREE.Mesh(getSphereGeo(0.28, 16, 12), bellyMat);
    belly.scale.set(1.28, 0.42, 0.88);
    belly.position.set(0.1, 0.33, 0);
    belly.rotation.z = 0.26;
    frogGrp.add(belly);

    // Dorsal camouflage markings (natural blotches along spine ridge)
    const spotPts: [number, number, number, number][] = [
      [-0.22, 0.62, 0.18, 0.072],
      [0.02, 0.68, -0.18, 0.068],
      [-0.36, 0.54, -0.12, 0.064],
      [-0.08, 0.65, 0.22, 0.056],
    ];
    spotPts.forEach(([sx, sy, sz, sr]) => {
      const sp = new THREE.Mesh(getSphereGeo(sr, 10, 8), patternMat);
      sp.scale.set(1.25, 0.32, 0.95);
      sp.position.set(sx, sy, sz);
      frogGrp.add(sp);
    });

    // Broad sculpted triangular amphibian cranium seamlessly bridging shoulders
    const frogHead = new THREE.Group();
    frogGrp.add(frogHead);

    const headProfile = getExtrudeShapeGeo(
      'frog_skull_profile',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.22, -0.18);
        s.lineTo(0.22, -0.2);
        s.quadraticCurveTo(0.46, -0.06, 0.38, 0.06); // rounded tapered snout
        s.quadraticCurveTo(0.12, 0.16, -0.2, 0.12);
        s.closePath();
        return s;
      },
      0.56,
      0.04,
      0.04,
      2,
      8
    );
    const skull = new THREE.Mesh(headProfile, skinMat);
    skull.position.set(0.42, 0.58, 0);
    skull.rotation.z = 0.1;
    frogHead.add(skull);

    const jaw = new THREE.Mesh(getSphereGeo(0.24, 16, 10), bellyMat);
    jaw.scale.set(1.36, 0.3, 1.04);
    jaw.position.set(0.48, 0.45, 0);
    frogHead.add(jaw);

    [-0.08, 0.08].forEach((nz) => {
      const nostril = new THREE.Mesh(getSphereGeo(0.022, 8, 6), darkMat);
      nostril.position.set(0.76, 0.61, nz);
      frogHead.add(nostril);
    });

    // Raised dorsal orbital turrets with golden iris & horizontal amphibian slit pupil
    [-0.19, 0.19].forEach((ez) => {
      const turret = new THREE.Mesh(getSphereGeo(0.11, 14, 10), skinMat);
      turret.position.set(0.44, 0.77, ez);
      frogHead.add(turret);

      const iris = new THREE.Mesh(getSphereGeo(0.078, 12, 10), irisMat);
      iris.position.set(0.5, 0.78, ez * 1.05);
      frogHead.add(iris);

      const pupil = new THREE.Mesh(getSphereGeo(0.048, 10, 8), pupilMat);
      pupil.scale.set(0.52, 0.65, 1.32);
      pupil.position.set(0.558, 0.78, ez * 1.08);
      frogHead.add(pupil);

      const glint = new THREE.Mesh(getSphereGeo(0.016, 6, 6), makeMat('#ffffff', 0.04, 0));
      glint.position.set(0.574, 0.806, ez * 1.02);
      frogHead.add(glint);
    });

    // Articulated Z-folded jumping hind legs + webbed splayed toes
    const makeFrogHindLeg = (side: 1 | -1): THREE.Group => {
      const piv = new THREE.Group();
      piv.position.set(-0.24, 0.38, side * 0.28);

      const thigh = new THREE.Mesh(
        getTubeGeo(
          `frog_thigh:${side}`,
          [[0, 0, 0], [-0.14, 0.08, side * 0.14], [-0.26, -0.04, side * 0.22]],
          8,
          0.115,
          10,
          0.72
        ),
        darkMat
      );
      const calf = new THREE.Mesh(
        getTubeGeo(
          `frog_calf:${side}`,
          [[-0.25, -0.04, side * 0.22], [-0.08, -0.22, side * 0.22], [0.02, -0.34, side * 0.24]],
          8,
          0.078,
          10,
          0.65
        ),
        skinMat
      );
      const webFoot = new THREE.Mesh(getConeGeo(0.15, 0.34, 4), patternMat);
      webFoot.scale.set(1.0, 1.0, 0.2);
      webFoot.position.set(0.04, -0.35, side * 0.24);
      webFoot.rotation.z = -Math.PI * 0.5;
      webFoot.rotation.y = side * -0.24;

      piv.add(thigh, calf, webFoot);
      frogGrp.add(piv);
      return piv;
    };

    const makeFrogFrontLeg = (side: 1 | -1): THREE.Group => {
      const piv = new THREE.Group();
      piv.position.set(0.28, 0.38, side * 0.24);

      const arm = new THREE.Mesh(
        getTubeGeo(
          `frog_arm:${side}`,
          [[0, 0, 0], [0.04, -0.14, side * 0.08], [0.08, -0.28, side * 0.08]],
          8,
          0.062,
          8,
          0.7
        ),
        skinMat
      );
      const hand = new THREE.Mesh(getConeGeo(0.08, 0.16, 4), darkMat);
      hand.scale.set(1.0, 1.0, 0.26);
      hand.position.set(0.14, -0.28, side * 0.09);
      hand.rotation.z = -Math.PI * 0.5;

      piv.add(arm, hand);
      frogGrp.add(piv);
      return piv;
    };

    const rl = makeFrogHindLeg(1);
    const rr = makeFrogHindLeg(-1);
    const fl = makeFrogFrontLeg(1);
    const fr = makeFrogFrontLeg(-1);

    addBibPlate(frogGrp, bibNum, primary, -0.02, 0.52, 0.38, 0.28, 0.18);
    return {
      root,
      body,
      head: frogHead,
      leftLeg: fl,
      rightLeg: fr,
      rearLeftLeg: rl,
      rearRightLeg: rr,
      labelAnchorY: 1.48 * scaleVar,
    };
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
      cachedGeo('turtle_shell_058', () => new THREE.SphereGeometry(0.58, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeCarPaintMat(shellHex)
    );
    shell.scale.set(1.28, 0.9, 1.02);
    shell.position.y = 0.56;
    body.add(shell);

    const scuteMat = makeMat(rimHex, 0.45, 0.12);
    [[0, 0.99, 0], [0.28, 0.9, 0.2], [0.28, 0.9, -0.2], [-0.28, 0.9, 0.2], [-0.28, 0.9, -0.2]].forEach(([sx, sy, sz]) => {
      const scute = new THREE.Mesh(getCylGeo(0.11, 0.14, 0.06, 6), scuteMat);
      scute.position.set(sx, sy, sz);
      body.add(scute);
    });

    const rim = new THREE.Mesh(getTorusGeo(0.58, 0.075, 10, 24), makeGoldMat(rimHex));
    rim.rotation.x = Math.PI * 0.5;
    rim.scale.set(1.26, 1.0, 1);
    rim.position.y = 0.58;
    body.add(rim);

    // Curved turtle neck + sculpted beak head
    const tNeck = new THREE.Mesh(
      getTubeGeo('turtle_neck', [[0.46, 0.62, 0], [0.64, 0.68, 0], [0.74, 0.74, 0]], 8, 0.13, 10, 0.88),
      makeMat(skinHex, 0.46, 0.03)
    );
    const tHead = new THREE.Mesh(getSphereGeo(0.23, 20, 14), makeMat(skinHex, 0.44, 0.04));
    tHead.scale.set(1.18, 0.92, 0.92);
    tHead.position.set(0.76, 0.74, 0);
    head.add(tNeck, tHead);
    addEyePair(head, 0.9, 0.79, 0.095, 0.056);
    addSmileMouth(head, 0.94, 0.67, 0, 0.09);

    const wheels: THREE.Object3D[] = [];
    const skatePositions: [number, number][] = [
      [0.42, 0.42],
      [0.42, -0.42],
      [-0.42, 0.42],
      [-0.42, -0.42],
    ];
    skatePositions.forEach(([sx, sz]) => {
      const leg = new THREE.Mesh(getCylGeo(0.08, 0.07, 0.26, 10), makeMat(skinHex, 0.48, 0.04));
      leg.position.set(sx, 0.4, sz);
      body.add(leg);
      const boot = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.18, 0.19, 0.04, 2), makeCarPaintMat(skateHex));
      boot.position.set(sx + 0.04, 0.24, sz);
      const cuff = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.08, 0.2, 0.02, 2), makeMat('#ffffff', 0.4, 0));
      cuff.position.set(sx, 0.34, sz);
      const plate = new THREE.Mesh(getRoundedBoxGeo(0.34, 0.04, 0.14, 0.01, 2), makeChromeMat());
      plate.position.set(sx + 0.04, 0.14, sz);
      const stop = new THREE.Mesh(getCylGeo(0.036, 0.04, 0.06, 8), makeMat('#18181b', 0.75, 0));
      stop.position.set(sx + 0.2, 0.1, sz);
      body.add(boot, cuff, plate, stop);
      wheels.push(addWheel(body, sx + 0.13, 0.085, sz + 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx - 0.05, 0.085, sz + 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx + 0.13, 0.085, sz - 0.09, 0.085, 0.052, '#facc15'));
      wheels.push(addWheel(body, sx - 0.05, 0.085, sz - 0.09, 0.085, 0.052, '#facc15'));
    });

    addBibPlate(body, bibNum, primary, 0, 0.76, 0.58, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.55 };
  }

  if (archetype === 'snail') {
    const shellColors = ['#d96b27', '#c2410c', '#7c3aed', '#0284c7', '#15803d', '#ca8a04'];
    const bodyColors = ['#2ab7a9', '#e6c88a', '#e8b4c8', '#8ad2e0', '#b8d47b'];
    const footHex = pick(bodyColors, v);

    // Sculpted undulating creeping snail foot tapering at tail and widening under mantle
    const footGeo = getLatheGeo(
      'snail_foot',
      [
        [0.001, -0.78],
        [0.12, -0.62],
        [0.24, -0.25],
        [0.27, 0.18],
        [0.23, 0.55],
        [0.15, 0.74],
        [0.001, 0.8],
      ],
      18
    );
    const foot = new THREE.Mesh(footGeo, makeMat(footHex, 0.38, 0.04));
    foot.rotation.z = -Math.PI * 0.5;
    foot.scale.set(0.75, 1.0, 1.08);
    foot.position.y = 0.22;
    body.add(foot);

    // Coiled logarithmic nautilus/garden-snail spiral shell built with TubeGeometry!
    const spiralPts: [number, number, number][] = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26;
      const theta = t * Math.PI * 3.8;
      const rad = 0.42 * Math.pow(1 - t * 0.78, 1.15);
      spiralPts.push([-0.1 + Math.cos(theta) * rad, 0.68 + Math.sin(theta) * rad, t * 0.22]);
    }
    const shellMat = makeCarPaintMat(pick(shellColors, v));
    const spiralShellR = new THREE.Mesh(
      getTubeGeo('snail_spiral_shell', spiralPts, 28, 0.21, 12, 0.16),
      shellMat
    );
    const spiralShellL = spiralShellR.clone();
    spiralShellL.scale.z = -1;
    body.add(spiralShellR, spiralShellL);

    const stL = new THREE.Mesh(
      getTubeGeo('snail_stalk_l', [[0.56, 0.38, 0.11], [0.62, 0.62, 0.13], [0.66, 0.82, 0.14]], 8, 0.032, 8, 0.85),
      makeMat(footHex, 0.38, 0)
    );
    const stR = stL.clone();
    stR.scale.z = -1;
    head.add(stL, stR);

    addEyePair(head, 0.66, 0.82, 0.14, 0.078);
    addSmileMouth(head, 0.72, 0.28, 0, 0.095);

    addBibPlate(body, bibNum, primary, -0.1, 0.66, 0.3, 0.34, 0.22);
    return { root, body, head, labelAnchorY: 1.48 };
  }

  if (archetype === 'duck' || archetype === 'chicken' || archetype === 'penguin') {
    const isDuck = archetype === 'duck';
    const isPen = archetype === 'penguin';
    const duckShellMat = makeMat('#ffd528', 0.22, 0.06, {
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
    });
    const bodyColor = isDuck ? '#ffd528' : isPen ? '#1c2436' : '#fff5e0';
    const bodyMat = isDuck ? duckShellMat : makeFurMat(bodyColor, '#ffffff', 0.78);

    // Sculpted teardrop avian torso
    const avianGeo = getLatheGeo(
      isPen ? 'avian_penguin' : 'avian_bird',
      isPen
        ? [
            [0.001, -0.58],
            [0.36, -0.45],
            [0.44, -0.1],
            [0.38, 0.34],
            [0.24, 0.62],
            [0.001, 0.68],
          ]
        : [
            [0.001, -0.54],
            [0.26, -0.4],
            [0.42, -0.1],
            [0.44, 0.22],
            [0.32, 0.46],
            [0.001, 0.56],
          ],
      20
    );
    const torso = new THREE.Mesh(avianGeo, bodyMat);
    if (!isPen) {
      torso.rotation.z = -Math.PI * 0.5;
      torso.scale.set(0.95, isDuck ? 1.24 : 0.94, 0.94);
    }
    torso.position.y = isPen ? 0.78 : 0.58;
    body.add(torso);

    if (isDuck) {
      const tail = new THREE.Mesh(getConeGeo(0.16, 0.34, 14), duckShellMat);
      tail.rotation.z = 0.85;
      tail.position.set(-0.56, 0.78, 0);
      body.add(tail);
    }

    if (isPen) {
      const belly = new THREE.Mesh(getSphereGeo(0.36, 18, 14), makeMat('#ffffff', 0.72, 0));
      belly.scale.set(0.68, 1.18, 0.86);
      belly.position.set(0.18, 0.72, 0);
      body.add(belly);
    }

    const headColor = isDuck ? '#ffd528' : bodyColor;
    const birdHead = new THREE.Mesh(
      getSphereGeo(isDuck ? 0.29 : 0.27, 20, 16),
      isDuck ? duckShellMat : makeMat(headColor, 0.75, 0.06)
    );
    birdHead.position.set(isDuck ? 0.42 : 0.1, isPen ? 1.38 : 1.06, 0);
    head.add(birdHead);

    if (isPen) {
      const gog = new THREE.Mesh(getCylGeo(0.27, 0.27, 0.085, 20), makeChromeMat());
      gog.position.set(0.1, 1.44, 0);
      head.add(gog);
    } else if (isDuck && v % 3 === 0) {
      const strapColors = ['#0ea5e9', '#ec4899', '#22c55e', '#8b5cf6'];
      const gStrap = new THREE.Mesh(getTorusGeo(0.285, 0.028, 8, 22), makeCarPaintMat(strapColors[v % strapColors.length]));
      gStrap.rotation.x = Math.PI * 0.5;
      gStrap.position.set(0.42, 1.16, 0);
      const lensL = new THREE.Mesh(getTorusGeo(0.08, 0.02, 8, 16), makeCarPaintMat(strapColors[v % strapColors.length]));
      lensL.rotation.y = Math.PI * 0.5;
      lensL.position.set(0.65, 1.16, 0.14);
      const lensR = lensL.clone();
      lensR.position.z = -0.14;
      const glassMat = makeMat('#bae6fd', 0.08, 0.25, { clearcoat: 0.95, clearcoatRoughness: 0.06 });
      const glassL = new THREE.Mesh(getCylGeo(0.07, 0.07, 0.02, 14), glassMat);
      glassL.rotation.z = Math.PI * 0.5;
      glassL.position.copy(lensL.position);
      const glassR = glassL.clone();
      glassR.position.copy(lensR.position);
      head.add(gStrap, lensL, lensR, glassL, glassR);
    } else if (!isDuck) {
      // Sculpted scalloped rooster comb
      const combGeo = getExtrudeShapeGeo(
        'chicken_comb',
        () => {
          const s = new THREE.Shape();
          s.moveTo(-0.12, 0);
          s.quadraticCurveTo(-0.08, 0.16, 0, 0.11);
          s.quadraticCurveTo(0.06, 0.18, 0.11, 0.09);
          s.quadraticCurveTo(0.16, 0.12, 0.14, 0);
          s.closePath();
          return s;
        },
        0.04,
        0.015,
        0.015,
        1,
        6
      );
      const comb = new THREE.Mesh(combGeo, makeCarPaintMat('#e61c34'));
      comb.position.set(0.1, 1.28, 0);
      head.add(comb);
    }

    if (isDuck) {
      const billMat = makeMat('#ff6b1a', 0.24, 0.04, { clearcoat: 0.65, clearcoatRoughness: 0.16 });
      const bill = new THREE.Mesh(getSphereGeo(0.14, 18, 12), billMat);
      bill.scale.set(1.55, 0.48, 1.15);
      bill.position.set(0.7, 1.0, 0);
      const billLip = new THREE.Mesh(getSphereGeo(0.11, 14, 10), billMat);
      billLip.scale.set(1.35, 0.34, 0.96);
      billLip.position.set(0.68, 0.94, 0);
      head.add(bill, billLip);
    } else {
      const bill = new THREE.Mesh(getConeGeo(0.1, 0.28, 12), makeMat('#ff9f1c', 0.35, 0.05));
      bill.rotation.z = -Math.PI * 0.5;
      bill.position.set(0.4, isPen ? 1.34 : 1.02, 0);
      head.add(bill);
    }

    addEyePair(head, (isDuck ? 0.42 : 0.1) + 0.19, isPen ? 1.44 : 1.14, 0.135, 0.06);

    // Sculpted airfoil wing / flipper geometry instead of stick arms!
    const wingGeo = getExtrudeShapeGeo(
      'bird_wing_airfoil',
      () => {
        const s = new THREE.Shape();
        s.moveTo(0.18, 0.04);
        s.quadraticCurveTo(0.02, 0.12, -0.34, 0.04);
        s.quadraticCurveTo(-0.42, -0.18, -0.12, -0.32);
        s.quadraticCurveTo(0.12, -0.22, 0.18, 0.04);
        return s;
      },
      0.06,
      0.02,
      0.02,
      1,
      6
    );
    const wingMat = isDuck ? duckShellMat : makeFurMat(headColor, '#ffffff', 0.78);
    const wL = new THREE.Group();
    wL.position.set(0.04, isPen ? 0.98 : 0.72, 0.4);
    const wLMesh = new THREE.Mesh(wingGeo, wingMat);
    wL.add(wLMesh);
    const wR = new THREE.Group();
    wR.position.set(0.04, isPen ? 0.98 : 0.72, -0.4);
    const wRMesh = new THREE.Mesh(wingGeo, wingMat);
    wR.add(wRMesh);
    body.add(wL, wR);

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
    const coatMat = makeFurMat(coat, '#fff5e6', 0.88);
    // Upright sculpted pear-shaped haunched torso
    const torsoGeo = getLatheGeo(
      isRoo ? 'roo_torso' : 'rabbit_torso',
      [
        [0.001, -0.52],
        [0.42, -0.34],
        [0.44, -0.08],
        [0.32, 0.26],
        [0.22, 0.5],
        [0.001, 0.56],
      ],
      18
    );
    const torso = new THREE.Mesh(torsoGeo, coatMat);
    torso.scale.setScalar(isRoo ? 1.06 : 0.84);
    torso.position.y = isRoo ? 0.78 : 0.58;
    body.add(torso);

    const kHead = new THREE.Mesh(getSphereGeo(isRoo ? 0.24 : 0.23, 20, 14), coatMat);
    kHead.scale.set(1.18, 0.96, 0.92);
    kHead.position.set(0.18, isRoo ? 1.42 : 1.1, 0);
    head.add(kHead);

    const earH = isRoo ? 0.28 : 0.54;
    const earGeo = getLeafEarGeo(0.068, earH);
    const eL = new THREE.Mesh(earGeo, coatMat);
    eL.scale.set(0.45, 1.0, 1.0);
    eL.position.set(0.1, (isRoo ? 1.42 : 1.1) + earH * 0.6, 0.13);
    const eR = eL.clone();
    eR.position.z = -0.13;
    head.add(eL, eR);

    addEyePair(head, 0.36, isRoo ? 1.48 : 1.16, 0.13, 0.056);
    addSmileMouth(head, 0.38, isRoo ? 1.36 : 1.04, 0, 0.085);

    const lL = makeLimbPivot(body, 0.06, 0.44, 0.23, 0.11, 0.075, 0.44, coat, coat);
    const rL = makeLimbPivot(body, 0.06, 0.44, -0.23, 0.11, 0.075, 0.44, coat, coat);
    const tail = isRoo
      ? new THREE.Mesh(
          getTubeGeo('roo_tail', [[0, 0, 0], [-0.36, -0.12, 0], [-0.72, -0.22, 0], [-0.96, -0.08, 0]], 12, 0.12, 10, 0.28),
          coatMat
        )
      : new THREE.Mesh(getSphereGeo(0.14, 12, 10), makeFurMat('#ffffff', '#ffffff', 0.9));
    tail.position.set(-0.34, 0.46, 0);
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
  const bodyMat = isDino ? makeMat(col, 0.48, 0.06, { clearcoat: 0.25 }) : makeFurMat(col, '#94a3b8', 0.86);

  // Sculpted barrel torso
  const chestGeo = getLatheGeo(
    isDino ? 'dino_torso' : 'gorilla_torso',
    [
      [0.001, -0.58],
      [0.36, -0.44],
      [0.44, -0.14],
      [0.52, 0.2],
      [0.38, 0.48],
      [0.001, 0.58],
    ],
    20
  );
  const chest = new THREE.Mesh(chestGeo, bodyMat);
  if (isDino) {
    chest.rotation.z = -Math.PI * 0.5 + 0.42;
    chest.scale.set(0.92, 1.15, 0.86);
    chest.position.set(0.06, 0.86, 0);
  } else {
    chest.position.y = 0.84;
  }
  body.add(chest);

  if (!isDino) {
    const silverBack = new THREE.Mesh(getSphereGeo(0.4, 18, 14), makeFurMat(backHex, '#ffffff', 0.88));
    silverBack.scale.set(0.84, 0.92, 0.88);
    silverBack.position.set(-0.18, 0.94, 0);
    body.add(silverBack);
  }

  if (isDino) {
    const dinoSkullGeo = getExtrudeShapeGeo(
      'dino_skull',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.24, -0.14);
        s.lineTo(0.32, -0.1);
        s.quadraticCurveTo(0.38, 0.06, 0.22, 0.18);
        s.lineTo(-0.2, 0.18);
        s.closePath();
        return s;
      },
      0.32,
      0.04,
      0.04,
      2,
      6
    );
    const cHead = new THREE.Mesh(dinoSkullGeo, bodyMat);
    cHead.position.set(0.46, 1.44, 0);
    const jaw = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.1, 0.24, 0.03, 1), bodyMat);
    jaw.position.set(0.5, 1.28, 0);
    jaw.rotation.z = -0.16;
    head.add(cHead, jaw);
  } else {
    const cHead = new THREE.Mesh(getSphereGeo(0.29, 20, 14), bodyMat);
    cHead.position.set(0.18, 1.48, 0);
    const brow = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.11, 0.36, 0.04, 2), makeMat('#18181b', 0.65, 0.04));
    brow.position.set(0.34, 1.6, 0);
    head.add(cHead, brow);
  }

  addEyePair(head, isDino ? 0.56 : 0.38, 1.5, 0.14, 0.058, isDino ? '#fbbf24' : '#141720');
  addSmileMouth(head, isDino ? 0.62 : 0.4, 1.34, 0, 0.12);

  if (isDino) {
    const spikeMat = makeMat(backHex, 0.45, 0.04);
    [1.38, 1.14, 0.9, 0.68].forEach((sy, idx) => {
      const sp = new THREE.Mesh(getConeGeo(0.08, 0.22, 10), spikeMat);
      sp.position.set(-0.26 - idx * 0.12, sy, 0);
      sp.rotation.z = 0.85;
      body.add(sp);
    });
  }

  const tail = isDino
    ? new THREE.Mesh(
        getTubeGeo('dino_tail', [[0, 0, 0], [-0.38, -0.06, 0], [-0.76, -0.02, 0], [-1.08, 0.12, 0]], 12, 0.18, 10, 0.2),
        bodyMat
      )
    : undefined;
  if (tail) {
    tail.position.set(-0.42, 0.66, 0);
    body.add(tail);
  }

  const lL = makeLimbPivot(body, 0, 0.4, 0.23, 0.13, 0.1, 0.4, col);
  const rL = makeLimbPivot(body, 0, 0.4, -0.23, 0.13, 0.1, 0.4, col);
  const lA = makeLimbPivot(body, 0.13, 1.04, 0.46, 0.12, 0.082, 0.52, col);
  const rA = makeLimbPivot(body, 0.13, 1.04, -0.46, 0.12, 0.082, 0.52, col);

  addBibPlate(body, bibNum, primary, 0.08, 0.84, 0.5, 0.4, 0.26);
  return { root, body, head, leftLeg: lL, rightLeg: rL, leftArm: lA, rightArm: rA, tail, labelAnchorY: 2.05 };
}
