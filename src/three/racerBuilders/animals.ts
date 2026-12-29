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
  | 'polarbear';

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
    hornColor?: string;
    unicornHorn?: boolean;
    maneHex?: string;
    eyeColor?: string;
    goggles?: boolean;
    bell?: boolean;
    saddleColor?: string;
  } = {}
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);

  const legL = opts.legLen ?? 0.58;
  const legR = opts.legRad ?? 0.088;
  const bScale = opts.bodyScale ?? [1.42, 0.88, 0.84];
  const bodyY = legL + 0.36 * bScale[1];

  // 1. Organic Muscular Torso with High-Definition Silky Smooth Mesh
  const fur = makeFurMat(bodyHex, '#fff6eb', 0.84);
  const torso = new THREE.Mesh(getSphereGeo(0.48, 32, 24), fur);
  torso.scale.set(bScale[0], bScale[1], bScale[2]);
  torso.position.y = bodyY;
  body.add(torso);

  // Chest / Shoulder Muscle Definition
  const chestMuscle = new THREE.Mesh(getSphereGeo(0.38, 24, 18), fur);
  chestMuscle.scale.set(0.9, 0.95, 0.9);
  chestMuscle.position.set(0.24 * bScale[0], bodyY + 0.08, 0);
  body.add(chestMuscle);

  if (opts.hump) {
    const hump = new THREE.Mesh(getSphereGeo(0.34, 28, 20), fur);
    hump.scale.set(1.08, 1.25, 0.88);
    hump.position.set(0, bodyY + 0.38, 0);
    body.add(hump);
  }

  if (opts.saddleColor) {
    const saddle = new THREE.Mesh(
      getRoundedBoxGeo(0.58, 0.18, 0.82, 0.04, 2),
      makeMat(opts.saddleColor, 0.45, 0.08)
    );
    saddle.position.set(-0.02, bodyY + 0.3, 0);
    // Brass Stirrups
    const stirrupL = new THREE.Mesh(getTorusGeo(0.08, 0.02, 10, 18), makeGoldMat('#fbbf24'));
    stirrupL.position.set(-0.02, bodyY - 0.1, 0.44);
    const stirrupR = stirrupL.clone();
    stirrupR.position.z = -0.44;
    body.add(saddle, stirrupL, stirrupR);
  }

  if (opts.spotsHex) {
    const spMat = makeMat(opts.spotsHex, 0.85, 0);
    [[0.22, bodyY + 0.18, 0.36], [-0.26, bodyY + 0.1, -0.34], [0.02, bodyY + 0.34, -0.24], [-0.08, bodyY - 0.12, 0.35]].forEach(
      ([sx, sy, sz]) => {
        const sp = new THREE.Mesh(getSphereGeo(0.15, 16, 12), spMat);
        sp.position.set(sx, sy, sz);
        body.add(sp);
      }
    );
  }

  if (opts.stripesHex) {
    const stMat = makeMat(opts.stripesHex, 0.88, 0);
    [-0.32, -0.12, 0.08, 0.28].forEach((bx) => {
      const band = new THREE.Mesh(getTorusGeo(0.4, 0.038, 10, 24), stMat);
      band.rotation.y = Math.PI * 0.5;
      band.position.set(bx, bodyY, 0);
      body.add(band);
    });
  }

  // 2. Sculpted Anatomical Neck
  const neckX = opts.neckX ?? 0.56;
  const neckY = opts.neckY ?? bodyY + 0.38;
  const neckHeight = Math.max(0.38, neckY - bodyY + 0.18);
  const neck = new THREE.Mesh(getCylGeo(0.15, 0.23, neckHeight, 24), fur);
  neck.position.set(neckX * 0.82, bodyY + neckHeight * 0.46, 0);
  neck.rotation.z = -0.45;
  head.add(neck);

  // 3. Sculpted Head & Cranium
  const hs = opts.headSize ?? 0.27;
  const skull = new THREE.Mesh(getSphereGeo(hs, 28, 20), fur);
  skull.position.set(neckX + 0.12, neckY + 0.16, 0);
  head.add(skull);

  // 4. Snout with Nostril Relief
  const snLen = opts.snoutLen ?? 0.3;
  const muzzle = new THREE.Mesh(getSphereGeo(hs * 0.74, 24, 18), makeMat(muzzleHex, 0.65, 0.02));
  muzzle.scale.set(snLen / 0.24, 0.84, 0.86);
  muzzle.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.24, neckY + 0.1, 0);
  head.add(muzzle);

  // Nostrils
  const nostrilMat = makeMat('#18181b', 0.9, 0);
  const nL = new THREE.Mesh(getSphereGeo(hs * 0.08, 10, 8), nostrilMat);
  nL.position.set(neckX + 0.12 + hs * 0.74 + snLen * 0.48, neckY + 0.12, hs * 0.14);
  const nR = nL.clone();
  nR.position.z = -hs * 0.14;
  head.add(nL, nR);

  addEyePair(head, neckX + 0.12 + hs * 0.6, neckY + 0.26, hs * 0.48, hs * 0.22, opts.eyeColor ?? '#141720');
  addSmileMouth(head, neckX + 0.12 + hs * 0.92, neckY + 0.04, 0, hs * 0.35);

  if (opts.goggles) {
    const gBand = new THREE.Mesh(getCylGeo(hs * 1.04, hs * 1.04, 0.09, 24), makeChromeMat());
    gBand.position.set(neckX + 0.12, neckY + 0.28, 0);
    head.add(gBand);
  }

  if (opts.bell) {
    const strap = new THREE.Mesh(getTorusGeo(0.24, 0.035, 10, 20), makeCarPaintMat('#ef4444'));
    strap.rotation.x = Math.PI * 0.5;
    strap.position.set(neckX * 0.88, bodyY + 0.18, 0);
    const bell = new THREE.Mesh(getConeGeo(0.09, 0.15, 16), makeGoldMat('#fbbf24'));
    bell.position.set(neckX + 0.08, bodyY + 0.04, 0);
    head.add(strap, bell);
  }

  // 5. Layered Outer / Inner Ears
  const earL = opts.earLen ?? 0.24;
  const eLeft = new THREE.Mesh(getConeGeo(0.08, earL, 18), fur);
  eLeft.position.set(neckX + 0.02, neckY + 0.16 + hs * 0.9, hs * 0.58);
  eLeft.rotation.z = opts.earDroop ? -1.8 : 0.25;
  eLeft.rotation.x = opts.earDroop ? 0.55 : -0.2;
  const eRight = eLeft.clone();
  eRight.position.z = -hs * 0.58;
  eRight.rotation.x = opts.earDroop ? -0.55 : 0.2;
  head.add(eLeft, eRight);

  // Inner ear pink shading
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
    const uHorn = new THREE.Mesh(getConeGeo(0.065, 0.46, 20), makeGoldMat('#ffd700'));
    uHorn.position.set(neckX + 0.28, neckY + 0.16 + hs * 1.14, 0);
    uHorn.rotation.z = -0.35;
    head.add(uHorn);
  }

  if (opts.maneHex) {
    for (let i = 0; i < 5; i++) {
      const m = new THREE.Mesh(getSphereGeo(0.1, 16, 12), makeFurMat(i % 2 === 0 ? opts.maneHex : secondary, '#ffffff', 0.8));
      m.position.set(neckX - i * 0.08, neckY + 0.14 - i * 0.1, 0);
      head.add(m);
    }
  }

  // 6. Sculpted Flowing Tail with Tuft
  const tailLen = opts.tailLen ?? 0.46;
  const tail = new THREE.Mesh(getConeGeo(0.065, tailLen, 18), makeFurMat(opts.maneHex ?? bodyHex, '#ffffff', 0.8));
  tail.position.set(-0.6 * bScale[0], bodyY + 0.08, 0);
  tail.rotation.z = Math.PI * 0.7;
  body.add(tail);

  // 7. Articulated Legs with Jointing & Hooves/Paws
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
  switch (archetype) {
    case 'camel':
      return buildQuadrupedCore('#d99138', '#e6b87d', '#4a3219', primary, secondary, bibNum, {
        hump: true,
        saddleColor: '#c82834',
        neckY: 1.52,
        neckX: 0.62,
        legLen: 0.74,
        earLen: 0.15,
      });
    case 'giraffe':
      return buildQuadrupedCore('#f2b749', '#ffe1a8', '#3e2712', primary, secondary, bibNum, {
        spotsHex: '#8a4c18',
        neckY: 2.12,
        neckX: 0.46,
        legLen: 0.92,
        legRad: 0.076,
        hornColor: '#8a4c18',
        earLen: 0.17,
      });
    case 'elephant':
      return buildQuadrupedCore('#7d8a99', '#94a3b8', '#475569', primary, secondary, bibNum, {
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
      });
    case 'horse':
      return buildQuadrupedCore('#8d4820', '#b86b38', '#1e1b18', primary, secondary, bibNum, {
        maneHex: '#231710',
        neckY: 1.42,
        neckX: 0.58,
        legLen: 0.7,
        tailLen: 0.58,
      });
    case 'donkey':
      return buildQuadrupedCore('#7e716a', '#e8dad2', '#1c1917', primary, secondary, bibNum, {
        maneHex: '#332924',
        earLen: 0.48,
        neckY: 1.34,
        neckX: 0.54,
        legLen: 0.62,
        saddleColor: '#e11d48',
      });
    case 'unicorn':
      return buildQuadrupedCore('#f8faff', '#ffd6eb', '#fbbf24', primary, secondary, bibNum, {
        unicornHorn: true,
        maneHex: '#ec4899',
        neckY: 1.44,
        neckX: 0.58,
        legLen: 0.7,
        eyeColor: '#7c3aed',
      });
    case 'cow':
      return buildQuadrupedCore('#f5f2eb', '#f9a8d4', '#1f2937', primary, secondary, bibNum, {
        spotsHex: '#1e242d',
        hornColor: '#fef3c7',
        bell: true,
        legLen: 0.6,
      });
    case 'tiger':
      return buildQuadrupedCore('#ff7314', '#fff2e0', '#18181b', primary, secondary, bibNum, {
        stripesHex: '#17171b',
        earLen: 0.17,
        tailLen: 0.64,
        legLen: 0.6,
      });
    case 'fox':
      return buildQuadrupedCore('#e5531a', '#fff6eb', '#1e1b18', primary, secondary, bibNum, {
        bodyScale: [1.32, 0.8, 0.74],
        earLen: 0.3,
        tailLen: 0.66,
        maneHex: '#fff6eb',
        legLen: 0.48,
      });
    case 'cat':
      return buildQuadrupedCore('#f48024', '#fff3e0', '#fef3c7', primary, secondary, bibNum, {
        stripesHex: '#b45309',
        bodyScale: [1.24, 0.78, 0.74],
        earLen: 0.24,
        tailLen: 0.68,
        legLen: 0.46,
        eyeColor: '#16a34a',
      });
    case 'dog_spaniel':
      return buildQuadrupedCore('#e09a3e', '#f5d29c', '#7c4d18', primary, secondary, bibNum, {
        earLen: 0.38,
        earDroop: 1,
        legLen: 0.5,
      });
    case 'dog_husky':
      return buildQuadrupedCore('#63768f', '#f8fafc', '#475569', primary, secondary, bibNum, {
        earLen: 0.28,
        eyeColor: '#00c4ff',
        tailLen: 0.5,
        legLen: 0.58,
      });
    case 'dog_pug':
      return buildQuadrupedCore('#d8b48a', '#292524', '#44403c', primary, secondary, bibNum, {
        bodyScale: [1.18, 0.95, 0.9],
        snoutLen: 0.15,
        earDroop: 1,
        earLen: 0.19,
        legLen: 0.36,
        tailLen: 0.24,
      });
    case 'pig':
      return buildQuadrupedCore('#ff96ad', '#ffb8c6', '#be123c', primary, secondary, bibNum, {
        bodyScale: [1.36, 0.95, 0.9],
        snoutLen: 0.22,
        earLen: 0.24,
        earDroop: 1,
        legLen: 0.42,
        tailLen: 0.24,
      });
    case 'polarbear':
      return buildQuadrupedCore('#eef6fc', '#ffffff', '#94a3b8', primary, secondary, bibNum, {
        bodyScale: [1.52, 1.04, 1.0],
        earLen: 0.15,
        goggles: true,
        legLen: 0.56,
        legRad: 0.13,
      });
  }

  // Remaining distinct custom silhouettes: frog, turtle, snail, duck, chicken, penguin, rabbit, kangaroo, gorilla, dinosaur
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);

  if (archetype === 'frog') {
    // Sculpted Tree Frog with Glossy Sheen & Racing Goggles
    const belly = new THREE.Mesh(getSphereGeo(0.48, 28, 22), makeCarPaintMat('#4cd926'));
    belly.scale.set(1.25, 0.82, 1.08);
    belly.position.y = 0.54;
    body.add(belly);

    // Bulging Top Eyes + Polycarbonate Racing Goggles
    const gL = new THREE.Mesh(getTorusGeo(0.15, 0.045, 12, 24), makeCarPaintMat('#f97316'));
    gL.position.set(0.34, 0.96, 0.2);
    gL.rotation.y = Math.PI * 0.5;
    const gR = gL.clone();
    gR.position.z = -0.2;
    head.add(gL, gR);

    addEyePair(head, 0.36, 0.96, 0.2, 0.092, '#141720');
    addSmileMouth(head, 0.54, 0.64, 0, 0.19);

    const fl = makeLimbPivot(body, 0.28, 0.34, 0.4, 0.08, 0.065, 0.34, '#4cd926', '#f97316');
    const fr = makeLimbPivot(body, 0.28, 0.34, -0.4, 0.08, 0.065, 0.34, '#4cd926', '#f97316');
    const rl = makeLimbPivot(body, -0.36, 0.4, 0.44, 0.12, 0.085, 0.44, '#36b519', '#f97316');
    const rr = makeLimbPivot(body, -0.36, 0.4, -0.44, 0.12, 0.085, 0.44, '#36b519', '#f97316');

    addBibPlate(body, bibNum, primary, 0.04, 0.56, 0.52, 0.36, 0.24);
    return { root, body, head, leftLeg: fl, rightLeg: fr, rearLeftLeg: rl, rearRightLeg: rr, labelAnchorY: 1.5 };
  }

  if (archetype === 'turtle') {
    // High-Definition Carapace with Hexagonal Scutes & Quad 3D Roller Skates
    const shell = new THREE.Mesh(
      cachedGeo('turtle_shell_058', () => new THREE.SphereGeometry(0.58, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeCarPaintMat('#15803d')
    );
    shell.scale.set(1.28, 0.9, 1.02);
    shell.position.y = 0.46;
    body.add(shell);

    const rim = new THREE.Mesh(getTorusGeo(0.58, 0.075, 12, 28), makeGoldMat('#fbbf24'));
    rim.rotation.x = Math.PI * 0.5;
    rim.scale.set(1.26, 1.0, 1);
    rim.position.y = 0.48;
    body.add(rim);

    const tHead = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeMat('#4ade80', 0.4, 0.05));
    tHead.position.set(0.74, 0.65, 0);
    head.add(tHead);
    addEyePair(head, 0.88, 0.7, 0.095, 0.058);
    addSmileMouth(head, 0.92, 0.58, 0, 0.09);

    // Quad Alloy Wheel Roller Skates with Brake Snubbers
    const wheels: THREE.Object3D[] = [
      addWheel(body, 0.44, 0.13, 0.46, 0.13, 0.09, '#ff2442'),
      addWheel(body, 0.44, 0.13, -0.46, 0.13, 0.09, '#ff2442'),
      addWheel(body, -0.44, 0.13, 0.46, 0.13, 0.09, '#ff2442'),
      addWheel(body, -0.44, 0.13, -0.46, 0.13, 0.09, '#ff2442'),
    ];

    addBibPlate(body, bibNum, primary, 0, 0.68, 0.58, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.45 };
  }

  if (archetype === 'snail') {
    // Pearlescent Golden Nautilus Shell on Rippling Foot with Bouncy Eye Stalks
    const foot = new THREE.Mesh(getCylGeo(0.24, 0.28, 1.48, 24), makeMat('#22c7b8', 0.28, 0.05));
    foot.rotation.z = -Math.PI * 0.5;
    foot.position.y = 0.24;
    body.add(foot);

    const shell = new THREE.Mesh(getTorusGeo(0.34, 0.19, 18, 32), makeCarPaintMat('#ff6622'));
    shell.position.set(-0.1, 0.7, 0);
    body.add(shell);

    const spiral = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeGoldMat('#fbbf24'));
    spiral.position.set(-0.1, 0.7, 0);
    body.add(spiral);

    const stL = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.42, 14), makeMat('#22c7b8', 0.35, 0));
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
    const bodyColor = isDuck ? '#8b6a48' : isPen ? '#1c2436' : '#fff5e0';
    const torso = new THREE.Mesh(getSphereGeo(0.46, 28, 22), makeFurMat(bodyColor, '#ffffff', 0.8));
    torso.scale.set(isDuck ? 1.35 : 0.94, isPen ? 1.35 : 0.98, 0.9);
    torso.position.y = isPen ? 0.74 : 0.58;
    body.add(torso);

    if (isPen) {
      const belly = new THREE.Mesh(getSphereGeo(0.38, 24, 18), makeMat('#ffffff', 0.65, 0));
      belly.scale.set(0.72, 1.18, 0.88);
      belly.position.set(0.18, 0.7, 0);
      body.add(belly);
    }

    const headColor = isDuck ? '#1c7c54' : bodyColor;
    const birdHead = new THREE.Mesh(getSphereGeo(0.28, 24, 18), makeMat(headColor, isDuck ? 0.25 : 0.75, 0.1));
    birdHead.position.set(isDuck ? 0.44 : 0.1, isPen ? 1.36 : 1.05, 0);
    head.add(birdHead);

    if (isPen) {
      // Swimming Goggles with Polycarbonate Lenses
      const gog = new THREE.Mesh(getCylGeo(0.28, 0.28, 0.09, 24), makeChromeMat());
      gog.position.set(0.1, 1.42, 0);
      head.add(gog);
    } else if (!isDuck) {
      // Sculpted Rooster Comb & Wattle
      const comb = new THREE.Mesh(
        getRoundedBoxGeo(0.26, 0.2, 0.08, 0.03, 2),
        makeCarPaintMat('#e61c34')
      );
      comb.position.set(0.12, 1.32, 0);
      head.add(comb);
    }

    const bill = new THREE.Mesh(getConeGeo(0.11, 0.3, 16), makeMat('#ff9f1c', 0.35, 0.05));
    bill.rotation.z = -Math.PI * 0.5;
    bill.position.set((isDuck ? 0.44 : 0.1) + 0.3, isPen ? 1.32 : 1.02, 0);
    head.add(bill);

    addEyePair(head, (isDuck ? 0.44 : 0.1) + 0.19, isPen ? 1.42 : 1.12, 0.15, 0.058);

    const wL = makeLimbPivot(body, 0.04, isPen ? 0.98 : 0.74, 0.42, 0.13, 0.04, 0.46, headColor);
    const wR = makeLimbPivot(body, 0.04, isPen ? 0.98 : 0.74, -0.42, 0.13, 0.04, 0.46, headColor);
    const lL = makeLimbPivot(body, 0, 0.28, 0.17, 0.07, 0.06, 0.28, '#ff9f1c', '#ff9f1c');
    const rL = makeLimbPivot(body, 0, 0.28, -0.17, 0.07, 0.06, 0.28, '#ff9f1c', '#ff9f1c');
    const wakeRing = isDuck ? attachWakeRing(root, 0.88) : undefined;

    addBibPlate(body, bibNum, primary, 0, isPen ? 0.74 : 0.6, 0.44, 0.34, 0.22);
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
  const col = isDino ? '#1fb57a' : '#333944';
  const chest = new THREE.Mesh(getSphereGeo(0.52, 28, 22), makeMat(col, 0.65, 0.05));
  chest.scale.set(1.06, 1.26, 0.96);
  chest.position.y = 0.84;
  body.add(chest);

  const cHead = new THREE.Mesh(
    isDino ? getRoundedBoxGeo(0.58, 0.36, 0.38, 0.06, 3) : getSphereGeo(0.3, 24, 18),
    makeMat(col, 0.6, 0.05)
  );
  cHead.position.set(isDino ? 0.36 : 0.18, 1.48, 0);
  head.add(cHead);

  addEyePair(head, isDino ? 0.54 : 0.38, 1.54, 0.14, 0.06, isDino ? '#fbbf24' : '#141720');
  addSmileMouth(head, isDino ? 0.62 : 0.4, 1.38, 0, 0.13);

  if (isDino) {
    const spikeMat = makeMat('#ff5238', 0.4, 0.05);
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
  const lA = makeLimbPivot(body, 0.13, 1.04, 0.46, 0.11, 0.075, 0.5, col);
  const rA = makeLimbPivot(body, 0.13, 1.04, -0.46, 0.11, 0.075, 0.5, col);

  addBibPlate(body, bibNum, primary, 0.08, 0.84, 0.5, 0.4, 0.26);
  return { root, body, head, leftLeg: lL, rightLeg: rL, leftArm: lA, rightArm: rA, tail, labelAnchorY: 2.05 };
}
