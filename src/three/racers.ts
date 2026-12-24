import * as THREE from 'three';
import type { RaceThemeId } from '../types/race';
import {
  createBibTexture,
  createGiftWrapTexture,
  createPlaidTexture,
  createStripeTexture,
} from './textures';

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
  // Premium studio-lit finish: restrained clearcoat gives icing, enamel, fabric trim
  // and polished racing surfaces more convincing highlights without turning everything glossy.
  const surfaceFinish: THREE.MeshPhysicalMaterialParameters = {
    clearcoat: roughness < 0.34 ? 0.65 : roughness < 0.58 ? 0.32 : 0.14,
    clearcoatRoughness: roughness < 0.34 ? 0.14 : 0.32,
    envMapIntensity: metalness > 0.45 ? 1.65 : metalness > 0.2 ? 1.42 : 1.16,
  };
  return new THREE.MeshPhysicalMaterial({ color, roughness, metalness, ...surfaceFinish, ...extra });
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
      child.receiveShadow = true;
    }
  });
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

function buildSnowman(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const snowMat = makeMat('#f5f9fd', 0.84, 0.0, { sheen: 0.55, sheenColor: new THREE.Color('#cce4ff') });
  const coalMat = makeMat('#1a1d24', 0.24, 0.24);
  const carrotMat = makeMat('#ee6b17', 0.46, 0.0);
  const carrotRingMat = makeMat('#c44e0b', 0.55, 0.0);
  const scarfTex = createPlaidTexture(primary, secondary);
  const scarfMat = makeMat('#ffffff', 0.8, 0.0, { map: scarfTex, sheen: 0.35 });
  const mittenMat = makeMat(primary, 0.68, 0.04, { sheen: 0.3 });
  const trimMat = makeMat('#faf6ee', 0.9, 0.0);
  const goldMat = makeMat('#f0c24b', 0.22, 0.88);

  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 18), snowMat);
  lower.position.y = 0.52;
  lower.scale.set(1.04, 0.92, 1.04);
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.43, 24, 18), snowMat);
  mid.position.y = 1.15;
  body.add(lower, mid);

  addBibBadge(body, num, primary, 0.57, 0.76, 0, Math.PI / 2, 0.38);

  for (let i = 0; i < 2; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), coalMat);
    btn.position.set(0.41, 1.24 - i * 0.17, 0);
    body.add(btn);
  }

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.095, 12, 24), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.48;
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.22, 1.45, 0.17);
  const tailSeg = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.08, 0.22), scarfMat);
  tailSeg.position.set(-0.27, -0.05, 0);
  tailSeg.rotation.z = 0.22;
  scarfTail.add(tailSeg);
  for (let t = -1; t <= 1; t++) {
    const fringe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), makeMat(secondary, 0.85, 0));
    fringe.rotation.z = Math.PI / 2 + 0.22;
    fringe.position.set(-0.6, -0.13, t * 0.075);
    scarfTail.add(fringe);
  }
  body.add(scarf, scarfTail);

  const head = new THREE.Group();
  head.position.y = 1.82;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 18), snowMat);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.38, 12), carrotMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.42, -0.01, 0);
  head.add(skull, nose);

  for (let g = 0; g < 3; g++) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(0.062 - g * 0.016, 0.008, 6, 12), carrotRingMat);
    groove.rotation.y = Math.PI / 2;
    groove.position.set(0.3 + g * 0.08, -0.01, 0);
    head.add(groove);
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), coalMat);
    eye.position.set(0.26, 0.09, side * 0.11);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.298, 0.11, side * 0.1);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.024, 0.11), coalMat);
    brow.position.set(0.265, 0.175, side * 0.115);
    brow.rotation.x = side * -0.22;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), makeMat('#f28593', 0.68, 0));
    cheek.scale.set(0.4, 0.75, 1);
    cheek.position.set(0.255, -0.04, side * 0.19);
    head.add(eye, glint, brow, cheek);
  }
  for (let i = -2; i <= 2; i++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 6), coalMat);
    sm.position.set(0.285, -0.11 + Math.abs(i) * 0.018, Math.sin(i * 0.16) * 0.16);
    head.add(sm);
  }

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.058, 24), coalMat);
  brim.position.y = 0.25;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.22, 0.42, 24), coalMat);
  crown.position.y = 0.47;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.236, 0.229, 0.11, 24), mittenMat);
  band.position.y = 0.31;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.11), goldMat);
  buckle.position.set(0.23, 0.31, 0);
  const leafMat = makeMat('#1f7a44', 0.55, 0);
  for (const ang of [-0.35, 0.35]) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), leafMat);
    leaf.scale.set(0.6, 1.35, 0.32);
    leaf.position.set(0.21, 0.37, 0.15 + ang * 0.09);
    leaf.rotation.x = ang;
    head.add(leaf);
  }
  for (const [by, bz] of [[0.34, 0.14], [0.365, 0.175], [0.32, 0.17]]) {
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), makeMat('#e02432', 0.16, 0.12));
    berry.position.set(0.24, by, bz);
    head.add(berry);
  }
  head.add(brim, crown, band, buckle);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.25, side * 0.39);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.42, 8, 12), snowMat);
    arm.rotation.x = side * (Math.PI / 2 - 0.3);
    arm.position.set(0, 0.06, side * 0.25);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.038, 8, 14), trimMat);
    cuff.position.set(0, 0.1, side * 0.41);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10), mittenMat);
    mitt.position.set(0, 0.13, side * 0.5);
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), mittenMat);
    thumb.position.set(0.08, 0.17, side * 0.46);
    g.add(arm, cuff, mitt, thumb);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  body.add(leftArm, rightArm);

  return { root, body, head, leftArm, rightArm, scarfTail, labelAnchorY: 2.82 };
}

function buildGingerbread(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const doughMat = makeMat('#b0612d', 0.84, 0.0);
  const icingMat = makeMat('#fffaf2', 0.34, 0.0, { clearcoat: 0.55 });
  const accentMat = makeMat(primary, 0.2, 0.1, { clearcoat: 0.85 });
  const gumMat = makeMat(secondary, 0.18, 0.12, { clearcoat: 0.9 });
  const goldMat = makeMat('#f2c249', 0.24, 0.72);

  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.28, 24), doughMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 0.98;
  torso.scale.set(1.24, 1.0, 0.96);
  body.add(torso);

  for (let i = -3; i <= 3; i++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), icingMat);
    dot.position.set(0.15, 1.32 - Math.abs(i) * 0.015, i * 0.085);
    body.add(dot);
  }

  const bowL = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.21, 10), accentMat);
  bowL.rotation.x = Math.PI / 2;
  bowL.position.set(0.16, 1.24, -0.095);
  const bowR = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.21, 10), accentMat);
  bowR.rotation.x = -Math.PI / 2;
  bowR.position.set(0.16, 1.24, 0.095);
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), goldMat);
  knot.position.set(0.18, 1.24, 0);
  body.add(bowL, bowR, knot);

  for (let b = 0; b < 2; b++) {
    const gBtn = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), b === 0 ? gumMat : accentMat);
    gBtn.position.set(0.16, 0.68 - b * 0.12, 0);
    body.add(gBtn);
  }
  addBibBadge(body, num, '#c82d38', 0.16, 0.94, 0, Math.PI / 2, 0.36);

  const head = new THREE.Group();
  head.position.set(0, 1.68, 0);
  const headCookie = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 26), doughMat);
  headCookie.rotation.z = Math.PI / 2;
  head.add(headCookie);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), makeMat('#1f222a', 0.15, 0.1));
    eye.position.set(0.145, 0.08, side * 0.13);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.023, 6, 6), icingMat);
    glint.position.set(0.195, 0.1, side * 0.12);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.11), icingMat);
    brow.position.set(0.15, 0.17, side * 0.13);
    brow.rotation.x = side * 0.16;
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), makeMat('#f27d8b', 0.5, 0));
    cheek.scale.set(0.4, 0.75, 1);
    cheek.position.set(0.138, -0.05, side * 0.22);
    head.add(eye, glint, brow, cheek);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.026, 8, 16, Math.PI), icingMat);
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  smile.position.set(0.148, -0.05, 0);
  const frostWave = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.058, 10, 22, Math.PI * 1.18), icingMat);
  frostWave.rotation.set(0, Math.PI / 2, -0.18);
  frostWave.position.set(0, 0.19, 0);
  const hairCurl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.04, 8, 14, Math.PI * 1.4), icingMat);
  hairCurl.position.set(0.04, 0.43, 0);
  hairCurl.rotation.z = -0.35;
  head.add(smile, frostWave, hairCurl);
  body.add(head);

  const buildLimb = (y: number, z: number, len: number, r: number, cuffY: number, isLeg: boolean) => {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 12), doughMat);
    limb.position.y = -len * 0.5;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 1.08, 0.038, 8, 14), icingMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = cuffY;
    g.add(limb, cuff);
    if (isLeg) {
      const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), accentMat);
      shoe.scale.set(1.35, 0.65, 0.9);
      shoe.position.set(0.08, -len - 0.04, 0);
      g.add(shoe);
    }
    return g;
  };
  const leftArm = buildLimb(1.25, 0.37, 0.38, 0.115, -0.32, false);
  const rightArm = buildLimb(1.25, -0.37, 0.38, 0.115, -0.32, false);
  const leftLeg = buildLimb(0.6, 0.19, 0.42, 0.13, -0.34, true);
  const rightLeg = buildLimb(0.6, -0.19, 0.42, 0.13, -0.34, true);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.52 };
}

function buildSanta(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatColor = num % 3 === 0 ? '#a81924' : num % 3 === 1 ? '#c82330' : primary;
  const suitMat = makeMat(coatColor, 0.72, 0.04, { sheen: 0.65, sheenColor: new THREE.Color('#ffdfe2') });
  const furMat = makeMat('#faf7f2', 0.92, 0.0);
  const beltMat = makeMat('#1c1a1a', 0.34, 0.14);
  const goldMat = makeMat('#f2c249', 0.18, 0.92);
  const skinMat = makeMat('#f4c4a2', 0.6, 0.0);
  const bootMat = makeMat('#1a1818', 0.38, 0.12);
  const sackMat = makeMat(secondary === '#1c2430' ? '#b07b42' : '#8c5a32', 0.88, 0.0);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.54, 22, 18), suitMat);
  belly.position.y = 0.98;
  belly.scale.set(1.06, 1.05, 1.02);
  const hemFur = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.105, 10, 24), furMat);
  hemFur.rotation.x = Math.PI / 2;
  hemFur.position.y = 0.6;
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.86, 0.11), furMat);
  frontTrim.position.set(0.52, 1.02, 0);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.545, 0.545, 0.13, 24), beltMat);
  belt.position.y = 0.92;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.24), goldMat);
  buckle.position.set(0.53, 0.92, 0);
  const buckleIn = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.14), beltMat);
  buckleIn.position.set(0.535, 0.92, 0);
  body.add(belly, hemFur, frontTrim, belt, buckle, buckleIn);

  const sack = new THREE.Mesh(new THREE.SphereGeometry(0.44, 16, 12), sackMat);
  sack.scale.set(0.88, 1.15, 0.92);
  sack.position.set(-0.52, 1.18, 0);
  const sackTie = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.24, 10), sackMat);
  sackTie.position.set(-0.54, 1.72, 0);
  const peekGift = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.28),
    makeMat('#248c58', 0.35, 0.12)
  );
  peekGift.position.set(-0.46, 1.68, 0.16);
  peekGift.rotation.set(0.2, 0.4, -0.2);
  const peekRib = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.06), goldMat);
  peekRib.position.copy(peekGift.position);
  peekRib.rotation.copy(peekGift.rotation);
  const peekCane = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8),
    makeMat('#ffffff', 0.2, 0.05, { map: createStripeTexture('#d92434', '#fffdf8', 4, 2) })
  );
  peekCane.position.set(-0.52, 1.76, -0.18);
  peekCane.rotation.z = 0.28;
  body.add(sack, sackTie, peekGift, peekRib, peekCane);

  addBibBadge(body, num, '#f2c249', 0.56, 1.24, 0, Math.PI / 2, 0.3);

  const head = new THREE.Group();
  head.position.set(0.05, 1.74, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), skinMat);
  const beard = new THREE.Mesh(new THREE.SphereGeometry(0.295, 18, 14), furMat);
  beard.scale.set(0.92, 1.08, 0.98);
  beard.position.set(0.14, -0.18, 0);
  const stacheL = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), furMat);
  stacheL.scale.set(0.8, 0.65, 1.38);
  stacheL.position.set(0.27, -0.05, 0.1);
  const stacheR = stacheL.clone();
  stacheR.position.z = -0.1;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), makeMat('#e37872', 0.42, 0));
  nose.position.set(0.32, 0.02, 0);
  const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6), goldMat);
  bridge.rotation.x = Math.PI / 2;
  bridge.position.set(0.29, 0.09, 0);
  head.add(skull, beard, stacheL, stacheR, nose, bridge);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeMat('#1d2028', 0.15, 0.2));
    eye.position.set(0.26, 0.09, side * 0.1);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.013, 6, 14), goldMat);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(0.278, 0.09, side * 0.1);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.038, 0.11), furMat);
    brow.position.set(0.26, 0.175, side * 0.1);
    head.add(eye, rim, brow);
  }

  const hatTrim = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.078, 10, 22), furMat);
  hatTrim.rotation.x = Math.PI / 2;
  hatTrim.position.y = 0.22;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.255, 0.58, 18), suitMat);
  hatCone.position.set(-0.08, 0.49, 0);
  hatCone.rotation.z = 0.34;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), furMat);
  pom.position.set(-0.22, 0.73, 0);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), goldMat);
  bell.position.set(-0.28, 0.67, 0);
  head.add(hatTrim, hatCone, pom, bell);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.44);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.34, 8, 10), suitMat);
    sleeve.position.y = -0.18;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.042, 8, 14), furMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.35;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.112, 10, 8), beltMat);
    glove.position.y = -0.44;
    g.add(sleeve, cuff, glove);
    return g;
  };
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.55, side * 0.18);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.12, 0.28, 6, 10), suitMat);
    leg.position.y = -0.14;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.2), bootMat);
    boot.position.set(0.08, -0.42, 0);
    const bBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.22), goldMat);
    bBuckle.position.set(0.1, -0.36, 0);
    g.add(leg, boot, bBuckle);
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

  const hullMat = makeMat(primary, 0.16, 0.52, { clearcoat: 1.0, clearcoatRoughness: 0.06 });
  const brassMat = makeMat('#f2c652', 0.18, 0.92);
  const seatMat = makeMat('#3a1c1a', 0.62, 0.08, { sheen: 0.6, sheenColor: new THREE.Color('#c84452') });
  const trimMat = makeMat(secondary, 0.28, 0.45, { clearcoat: 0.6 });

  for (const side of [-1, 1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 0.08, side * 0.48),
      new THREE.Vector3(0.75, 0.08, side * 0.48),
      new THREE.Vector3(1.22, 0.34, side * 0.48),
      new THREE.Vector3(1.32, 0.72, side * 0.48),
      new THREE.Vector3(1.12, 0.88, side * 0.48),
      new THREE.Vector3(1.0, 0.78, side * 0.48),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.055, 10, false), brassMat);
    body.add(runner);

    for (const sx of [-0.62, -0.05, 0.52]) {
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.36, 10), brassMat);
      strut.position.set(sx, 0.26, side * 0.48);
      body.add(strut);
    }

    // Sweeping Victorian sleigh curved side panel via beveled ExtrudeGeometry!
    const sideShape = new THREE.Shape();
    sideShape.moveTo(-0.98, 0.38);
    sideShape.lineTo(0.84, 0.38);
    sideShape.quadraticCurveTo(1.22, 0.45, 1.18, 0.86);
    sideShape.quadraticCurveTo(0.95, 1.04, 0.68, 0.76);
    sideShape.lineTo(0.18, 0.74);
    sideShape.quadraticCurveTo(-0.35, 0.74, -0.66, 1.24);
    sideShape.quadraticCurveTo(-0.88, 1.48, -1.04, 1.32);
    sideShape.quadraticCurveTo(-1.12, 1.12, -0.98, 0.38);
    const panelGeo = new THREE.ExtrudeGeometry(sideShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.024,
      bevelSegments: 3,
    });
    const panel = new THREE.Mesh(panelGeo, hullMat);
    panel.position.z = side > 0 ? 0.43 : -0.505;
    body.add(panel);

    // Curved gold rim trim tracing top of side panel
    const trimPts = [
      new THREE.Vector3(-1.02, 1.34, side * 0.49),
      new THREE.Vector3(-0.68, 1.25, side * 0.49),
      new THREE.Vector3(-0.22, 0.76, side * 0.49),
      new THREE.Vector3(0.68, 0.78, side * 0.49),
      new THREE.Vector3(1.1, 0.94, side * 0.49),
    ];
    const trim = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(trimPts), 24, 0.032, 8, false),
      brassMat
    );
    body.add(trim);
  }

  // Curved seat bench, backrest, and front floorboard joining both side panels
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.92), hullMat);
  floor.position.set(-0.08, 0.44, 0);
  const backShape = new THREE.Shape();
  backShape.moveTo(-0.46, 0);
  backShape.lineTo(0.46, 0);
  backShape.quadraticCurveTo(0.46, 0.84, 0, 0.94);
  backShape.quadraticCurveTo(-0.46, 0.84, -0.46, 0);
  const backGeo = new THREE.ExtrudeGeometry(backShape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  backGeo.rotateY(Math.PI / 2);
  const back = new THREE.Mesh(backGeo, hullMat);
  back.position.set(-0.98, 0.45, 0);
  back.rotation.z = 0.22;

  const frontCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.9, 20, 1, false, 0, Math.PI), hullMat);
  frontCowl.rotation.x = Math.PI / 2;
  frontCowl.position.set(0.68, 0.56, 0);

  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.62, 8, 12), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.25, 1.0, 0.72);
  seat.position.set(-0.26, 0.74, 0);
  body.add(floor, back, frontCowl, seat);

  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.055, 10, 18), makeMat('#1f7a44', 0.78, 0));
  wreath.rotation.y = Math.PI / 2;
  wreath.position.set(1.18, 0.64, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    makeMat('#fff2b0', 0.14, 0.1, { emissive: new THREE.Color('#ffbf3f'), emissiveIntensity: 1.55 })
  );
  lamp.position.set(1.18, 0.96, 0);
  body.add(wreath, lamp);

  // Stacked festive wrapped parcels nestled in the back
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.4, 0.44), trimMat);
  p1.position.set(-0.46, 1.1, 0.18);
  p1.rotation.y = 0.15;
  const p1Rib = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.42, 0.08), brassMat);
  p1Rib.position.copy(p1.position);
  p1Rib.rotation.copy(p1.rotation);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), makeMat('#248c58', 0.3, 0.12));
  p2.position.set(-0.36, 1.08, -0.2);
  p2.rotation.y = -0.2;
  body.add(p1, p1Rib, p2);

  addBibBadge(body, num, '#f0c24b', 0.05, 0.62, 0.54, 0, 0.36);
  addBibBadge(body, num, '#f0c24b', 0.05, 0.62, -0.54, Math.PI, 0.36);

  return { root, body, labelAnchorY: 2.02 };
}

function buildCaroler(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatMat = makeMat(primary, 0.78, 0.04, { sheen: 0.48 });
  const skinMat = makeMat('#f2c8a8', 0.62, 0);
  const hatMat = makeMat('#1d2028', 0.42, 0.14);
  const scarfTex = createPlaidTexture(secondary, '#c82d38');
  const scarfMat = makeMat('#ffffff', 0.85, 0, { map: scarfTex });
  const brassMat = makeMat('#e8bc4c', 0.22, 0.88);
  const trimMat = makeMat('#f5f0e6', 0.9, 0);

  const coat = new THREE.Mesh(new THREE.ConeGeometry(0.49, 1.05, 18), coatMat);
  coat.position.y = 0.9;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.37, 0.56, 18), coatMat);
  torso.position.y = 1.16;
  const capelet = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.34, 18), coatMat);
  capelet.position.y = 1.32;
  const capeTrim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.032, 8, 20), trimMat);
  capeTrim.rotation.x = Math.PI / 2;
  capeTrim.position.y = 1.16;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.075, 10, 18), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.44;
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.18, 1.42, 0.16);
  const sSeg = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.07, 0.18), scarfMat);
  sSeg.position.set(-0.22, -0.08, 0);
  sSeg.rotation.z = 0.32;
  scarfTail.add(sSeg);
  body.add(coat, torso, capelet, capeTrim, scarf, scarfTail);
  addBibBadge(body, num, '#e8bc4c', 0.37, 0.95, 0, Math.PI / 2, 0.3);

  const head = new THREE.Group();
  head.position.y = 1.7;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), skinMat);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.048, 18), hatMat);
  brim.position.y = 0.21;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.195, 0.38, 18), hatMat);
  crown.position.y = 0.41;
  const hBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.202, 0.085, 18), makeMat('#b8202c', 0.65, 0));
  hBand.position.y = 0.26;
  const hollyLeaf = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), makeMat('#1f7a44', 0.55, 0));
  hollyLeaf.scale.set(0.55, 1.25, 0.3);
  hollyLeaf.position.set(0.18, 0.32, 0.14);
  const hollyBerry = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), makeMat('#e02432', 0.2, 0.1));
  hollyBerry.position.set(0.21, 0.3, 0.12);
  head.add(skull, brim, crown, hBand, hollyLeaf, hollyBerry);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), hatMat);
    eye.position.set(0.23, 0.05, side * 0.09);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), makeMat('#ef8c98', 0.65, 0));
    cheek.scale.set(0.35, 0.7, 1);
    cheek.position.set(0.22, -0.04, side * 0.16);
    head.add(eye, cheek);
  }
  const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), makeMat('#b8444c', 0.5, 0));
  mouth.scale.set(0.5, 1.0, 0.8);
  mouth.position.set(0.245, -0.09, 0);
  head.add(mouth);
  body.add(head);

  const leftArm = new THREE.Group();
  leftArm.position.set(0.06, 1.32, 0.34);
  const lSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 6, 10), coatMat);
  lSleeve.rotation.z = 0.7;
  lSleeve.position.set(0.14, -0.1, 0);
  const lantern = new THREE.Mesh(
    new THREE.BoxGeometry(0.17, 0.25, 0.17),
    makeMat('#ffefc0', 0.2, 0.1, { emissive: new THREE.Color('#ffaa38'), emissiveIntensity: 1.45 })
  );
  lantern.position.set(0.32, -0.26, 0.04);
  const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.12, 4), brassMat);
  lCap.position.set(0.32, -0.09, 0.04);
  lCap.rotation.y = Math.PI / 4;
  const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.21), brassMat);
  lBase.position.set(0.32, -0.4, 0.04);
  leftArm.add(lSleeve, lantern, lCap, lBase);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.06, 1.32, -0.34);
  const rSleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.32, 6, 10), coatMat);
  rSleeve.rotation.z = 0.8;
  rSleeve.position.set(0.16, -0.1, 0);
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.34), makeMat('#7a1c28', 0.65, 0.15));
  bookCover.position.set(0.33, -0.08, 0.05);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.27, 0.3), makeMat('#fff7e6', 0.78, 0));
  pages.position.set(0.35, -0.08, 0.05);
  rightArm.add(rSleeve, bookCover, pages);
  body.add(leftArm, rightArm);

  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.45, side * 0.14);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.15), hatMat);
    boot.position.set(0.06, -0.34, 0);
    g.add(boot);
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

  // Realistic iridescent bronze/copper/mahogany wild turkey coat variations
  const plumagePalettes = [
    { torso: '#4f2912', sheen: '#8a4b1f', neck: '#38231c' },
    { torso: '#5c3318', sheen: '#a86424', neck: '#3e2920' },
    { torso: '#3d2417', sheen: '#7c5332', neck: '#2d1c16' },
    { torso: '#693619', sheen: '#b87628', neck: '#472c22' },
  ];
  const pal = plumagePalettes[(num - 1) % plumagePalettes.length];

  const bodyMat = makeMat(pal.torso, 0.42, 0.32, { clearcoat: 0.42, sheen: 0.45 });
  const breastMat = makeMat(pal.sheen, 0.36, 0.38, { clearcoat: 0.5, sheen: 0.55 });
  const wingMat = makeMat('#3b1f0f', 0.62, 0.18);
  const tipLightMat = makeMat('#f5e1bd', 0.72, 0.0);
  const bandDarkMat = makeMat('#1f1512', 0.65, 0.08);
  const headSkinMat = makeMat('#5c7db5', 0.48, 0.04); // authentic blue-violet wild turkey head!
  const wattleMat = makeMat('#e01a28', 0.34, 0.08);
  const beakMat = makeMat('#e8a33a', 0.4, 0.06);
  const legMat = makeMat('#d48238', 0.58, 0.05);

  // Sculpted plump body + iridescent layered breast feathers
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.58, 24, 20), bodyMat);
  torso.position.y = 0.88;
  torso.scale.set(1.14, 0.94, 0.96);
  body.add(torso);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.46, 20, 16), breastMat);
  breast.position.set(0.24, 0.86, 0);
  breast.scale.set(0.9, 0.88, 0.88);
  body.add(breast);

  // Authentic black bristled turkey beard tuft on chest
  const beard = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.058, 0.34, 8), bandDarkMat);
  beard.position.set(0.62, 0.62, 0);
  beard.rotation.z = 0.25;
  body.add(beard);

  // Full realistic arched 11-feather scalloped tail fan with dark band & buff-cream tips!
  const tail = new THREE.Group();
  tail.position.set(-0.52, 0.98, 0);
  const outerMatA = makeMat('#7d3f1a', 0.48, 0.22);
  const outerMatB = makeMat('#b86820', 0.45, 0.25);
  for (let i = -5; i <= 5; i++) {
    const angle = i * 0.23;
    const pivot = new THREE.Group();
    pivot.rotation.x = angle;
    pivot.rotation.z = 0.28 + Math.abs(i) * 0.025;
    const feather = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.78, 6, 10), i % 2 === 0 ? outerMatA : outerMatB);
    feather.position.set(-0.18, 0.56, 0);
    feather.scale.set(0.48, 1, 1.05);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.22), bandDarkMat);
    band.position.set(-0.18, 0.9, 0);
    const tip = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.08, 6, 8), tipLightMat);
    tip.position.set(-0.18, 1.02, 0);
    tip.scale.set(0.48, 1, 1.08);
    pivot.add(feather, band, tip);
    tail.add(pivot);
  }
  body.add(tail);

  // Sculpted layered wings with barred tips
  const leftArm = new THREE.Group();
  leftArm.position.set(0.02, 0.9, 0.5);
  const lw = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), wingMat);
  lw.scale.set(1.28, 0.72, 0.34);
  const lwBar = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), tipLightMat);
  lwBar.position.set(-0.16, -0.05, 0.04);
  lwBar.scale.set(1.1, 0.48, 0.32);
  leftArm.add(lw, lwBar);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.02, 0.9, -0.5);
  const rw = lw.clone();
  const rwBar = lwBar.clone();
  rwBar.position.z = -0.04;
  rightArm.add(rw, rwBar);
  body.add(leftArm, rightArm);

  // Clean athletic racing bib on chest (NO Santa hat!)
  addBibBadge(body, num, secondary, 0.66, 0.88, 0, Math.PI / 2, 0.3);

  const head = new THREE.Group();
  head.position.set(0.46, 1.24, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.165, 0.52, 12), headSkinMat);
  neck.position.set(0.08, 0.2, 0);
  neck.rotation.z = -0.3;
  // Red caruncles bumping down neck
  for (let c = 0; c < 4; c++) {
    const car = new THREE.Mesh(new THREE.SphereGeometry(0.042 + (c % 2) * 0.014, 8, 6), wattleMat);
    car.position.set(0.16 + c * 0.02, 0.08 + c * 0.085, (c % 2 === 0 ? 1 : -1) * 0.045);
    head.add(car);
  }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 14), headSkinMat);
  skull.position.set(0.2, 0.48, 0);
  skull.scale.set(1.12, 0.95, 0.9);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 10), beakMat);
  beak.rotation.z = -Math.PI / 2 - 0.15;
  beak.position.set(0.42, 0.44, 0);
  const wattle = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 8), wattleMat);
  wattle.position.set(0.32, 0.26, 0);
  const snood = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.15, 6, 8), wattleMat);
  snood.rotation.z = -0.75;
  snood.position.set(0.41, 0.53, 0.02);
  head.add(neck, skull, beak, wattle, snood);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeMat('#161414', 0.1, 0.2));
    eye.position.set(0.3, 0.52, side * 0.125);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.33, 0.535, side * 0.12);
    head.add(eye, glint);
  }
  body.add(head);

  // Realistic scaled amber legs with three spread toes
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0.02, 0.48, side * 0.21);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.44, 8), legMat);
    leg.position.y = -0.22;
    g.add(leg);
    for (const toeAngle of [-0.36, 0, 0.36]) {
      const toe = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.05), legMat);
      toe.position.set(0.09, -0.45, toeAngle * 0.14);
      toe.rotation.y = -toeAngle;
      g.add(toe);
    }
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, tail, labelAnchorY: 2.66 };
}

function buildGiftBox(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const wrapTex = createGiftWrapTexture(primary, secondary, num);
  const boxMat = makeMat('#ffffff', 0.24, 0.3, { map: wrapTex, clearcoat: 0.8, clearcoatRoughness: 0.16 });
  const ribbonMat = makeMat(secondary, 0.2, 0.78, { clearcoat: 0.65 });
  const bootMat = makeMat('#1e222a', 0.45, 0.1);
  const mittMat = makeMat('#fffbf2', 0.82, 0);

  const roundRect = (w: number, h: number, r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-w + r, -h);
    s.lineTo(w - r, -h);
    s.quadraticCurveTo(w, -h, w, -h + r);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h);
    s.lineTo(-w + r, h);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.lineTo(-w, -h + r);
    s.quadraticCurveTo(-w, -h, -w + r, -h);
    return s;
  };
  const cubeGeo = new THREE.ExtrudeGeometry(roundRect(0.46, 0.46, 0.09), {
    depth: 0.88,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  cubeGeo.rotateX(Math.PI / 2);
  cubeGeo.center();
  const cube = new THREE.Mesh(cubeGeo, boxMat);
  cube.position.y = 0.88;

  const lidGeo = new THREE.ExtrudeGeometry(roundRect(0.51, 0.51, 0.09), {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 3,
  });
  lidGeo.rotateX(Math.PI / 2);
  lidGeo.center();
  const lid = new THREE.Mesh(lidGeo, boxMat);
  lid.position.y = 1.38;
  body.add(cube, lid);

  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.12, 0.16), ribbonMat);
  rib1.position.y = 0.96;
  const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 1.12), ribbonMat);
  rib2.position.y = 0.96;
  body.add(rib1, rib2);

  // Sculpted satin multi-loop bow petals
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const loopPts = [
      new THREE.Vector3(0, 1.5, 0),
      new THREE.Vector3(Math.cos(a) * 0.24, 1.72, Math.sin(a) * 0.24),
      new THREE.Vector3(Math.cos(a) * 0.3, 1.62, Math.sin(a) * 0.3),
      new THREE.Vector3(0, 1.5, 0),
    ];
    const loop = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loopPts), 14, 0.046, 8, false),
      ribbonMat
    );
    body.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), ribbonMat);
  knot.position.y = 1.52;
  body.add(knot);
  for (const side of [-1, 1]) {
    const stPts = [
      new THREE.Vector3(0, 1.52, side * 0.04),
      new THREE.Vector3(-0.22, 1.56, side * 0.18),
      new THREE.Vector3(-0.48, 1.38, side * 0.28),
    ];
    const streamer = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(stPts), 12, 0.036, 8, false),
      ribbonMat
    );
    body.add(streamer);
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), makeMat('#fffdf8', 0.18, 0));
    eye.position.set(0.49, 1.07, side * 0.21);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), bootMat);
    pupil.position.set(0.55, 1.07, side * 0.21);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), mittMat);
    glint.position.set(0.585, 1.09, side * 0.2);
    body.add(eye, pupil, glint);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 14, Math.PI), bootMat);
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  smile.position.set(0.495, 0.94, 0);
  body.add(smile);

  addBibBadge(body, num, secondary, 0.51, 0.66, 0, Math.PI / 2, 0.34);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.98, side * 0.5);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.34, 8), ribbonMat);
    arm.rotation.x = side * Math.PI * 0.45;
    arm.position.set(0, 0.04, side * 0.16);
    const mitt = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), mittMat);
    mitt.position.set(0, 0.07, side * 0.34);
    g.add(arm, mitt);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.44, side * 0.24);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.36, 8), ribbonMat);
    leg.position.y = -0.18;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.16), bootMat);
    boot.position.set(0.08, -0.36, 0);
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

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), makeMat('#181c24', 0.1, 0.2));
    eye.position.set(0.18, 1.24, side * 0.09);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.225, 1.26, side * 0.08);
    body.add(eye, glint);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.015, 6, 12, Math.PI), makeMat('#181c24', 0.2, 0.1));
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  smile.position.set(0.19, 1.15, 0);
  body.add(smile);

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
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.11), goldMat);
    buckle.position.set(0.21, 0.62, 0);
    body.add(trim, cone, pom, belt, buckle);
  } else if (outfit === 1) {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 16), outfitMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.06;
    const sTail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.14), outfitMat);
    sTail.position.set(-0.22, 1.0, 0.14);
    sTail.rotation.z = 0.45;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 6, 14, Math.PI), goldMat);
    band.rotation.y = Math.PI / 2;
    band.position.set(0, 1.58, 0);
    for (const side of [-1, 1]) {
      const muff = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 8), trimMat);
      muff.position.set(0, 1.56, side * 0.25);
      body.add(muff);
    }
    body.add(scarf, sTail, band);
  } else if (outfit === 2) {
    const collar = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.24, 8), makeMat('#1f7a4c', 0.7, 0));
    collar.position.y = 1.08;
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.34), trimMat);
    bow.position.set(0.2, 1.06, 0);
    for (const ang of [0, 2.1, 4.2]) {
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), goldMat);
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
    const antlerMat = makeMat('#b89566', 0.6, 0);
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.38, 6), antlerMat);
      ant.position.set(0.1, 2.18, side * 0.16);
      ant.rotation.x = side * 0.45;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 8, 8),
        makeMat(side > 0 ? '#ffe066' : '#ff5964', 0.15, 0, {
          emissive: new THREE.Color(side > 0 ? '#ffbf2f' : '#ff3344'),
          emissiveIntensity: 1.2,
        })
      );
      bulb.position.set(0.1, 2.34, side * 0.24);
      body.add(ant, bulb);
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
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.14), makeMat('#221f20', 0.45, 0.1));
    boot.position.set(0.06, -0.28, 0);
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
  const leafMat = makeMat('#1a693f', 0.72, 0.0, { sheen: 0.35, sheenColor: new THREE.Color('#3ea66b') });
  const trunkMat = makeMat('#5a3924', 0.9, 0.0);
  const goldMat = makeMat('#ffd860', 0.16, 0.92, { emissive: new THREE.Color('#e0a624'), emissiveIntensity: 0.72 });

  // Turned ceramic planter pot via LatheGeometry
  const potPts = [
    new THREE.Vector2(0.01, 0.04),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.32, 0.28),
    new THREE.Vector2(0.35, 0.38),
    new THREE.Vector2(0.31, 0.42),
    new THREE.Vector2(0.01, 0.42),
  ];
  const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 20), makeMat(primary, 0.28, 0.24));
  const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.036, 10, 22), goldMat);
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.4;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.44, 12), trunkMat);
  trunk.position.y = 0.48;

  // Sculpted 5-tier drooping evergreen boughs via LatheGeometry (no stacked sharp cones!)
  const boughPts: THREE.Vector2[] = [new THREE.Vector2(0.01, 0)];
  for (let t = 0; t < 5; t++) {
    const f0 = t / 5;
    const f1 = (t + 1) / 5;
    const y0 = 1.65 * f0 * 0.85;
    const y1 = 1.65 * f1 * 0.96;
    const rOut = 0.72 * (1 - f0 * 0.72);
    const rIn = 0.72 * (1 - f1 * 0.78) * 0.56;
    boughPts.push(new THREE.Vector2(rOut, y0 + 0.03));
    boughPts.push(new THREE.Vector2(rOut * 0.92, y0 + (y1 - y0) * 0.3));
    boughPts.push(new THREE.Vector2(Math.max(0.04, rIn), y1 - 0.02));
  }
  boughPts.push(new THREE.Vector2(0, 1.72));
  const treeGeo = new THREE.LatheGeometry(boughPts, 24);
  treeGeo.computeVertexNormals();
  const treeMesh = new THREE.Mesh(treeGeo, leafMat);
  treeMesh.position.y = 0.52;

  // Extruded beveled 5-point Bethlehem topper star
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rad = i % 2 === 0 ? 0.24 : 0.1;
    if (i === 0) starShape.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else starShape.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  starGeo.center();
  const star = new THREE.Mesh(starGeo, goldMat);
  star.position.y = 2.38;
  body.add(pot, potRim, trunk, treeMesh, star);

  const garlandPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 28; i++) {
    const f = i / 28;
    const ang = f * Math.PI * 5;
    const r = 0.68 * (1 - f * 0.72);
    garlandPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.62 + f * 1.48, Math.sin(ang) * r));
  }
  const garland = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(garlandPts), 40, 0.03, 8, false),
    goldMat
  );
  body.add(garland);

  const bColors = [primary, secondary, '#ff5964', '#4ecdc4', '#ffe066'];
  for (let i = 0; i < 10; i++) {
    const f = (i % 4) / 4;
    const ang = (i / 10) * Math.PI * 2;
    const tierY = 0.78 + f * 1.1;
    const tierR = 0.58 * (1 - f * 0.62);
    const c = bColors[i % bColors.length];
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.072, 12, 10),
      makeMat(c, 0.14, 0.72, { emissive: new THREE.Color(c), emissiveIntensity: 0.48 })
    );
    b.position.set(Math.cos(ang) * tierR, tierY, Math.sin(ang) * tierR);
    body.add(b);
  }
  addBibBadge(body, num, secondary, 0.34, 0.25, 0, Math.PI / 2, 0.26);
  return { root, body, labelAnchorY: 2.75 };
}

function buildCupcake(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const cupMat = makeMat(secondary, 0.34, 0.45);
  const frostMat = makeMat(primary, 0.34, 0.04, { clearcoat: 0.58 });
  const cherryMat = makeMat('#d41e30', 0.12, 0.08, { clearcoat: 0.98 });

  // Sculpted flared fluted cupcake liner via LatheGeometry
  const cupPts = [
    new THREE.Vector2(0.01, 0.18),
    new THREE.Vector2(0.36, 0.18),
    new THREE.Vector2(0.45, 0.46),
    new THREE.Vector2(0.52, 0.74),
    new THREE.Vector2(0.49, 0.78),
    new THREE.Vector2(0.01, 0.76),
  ];
  const cupGeo = new THREE.LatheGeometry(cupPts, 28);
  const cPos = cupGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const r = Math.hypot(cPos.getX(i), cPos.getZ(i));
    if (r > 0.2) {
      const ang = Math.atan2(cPos.getZ(i), cPos.getX(i));
      const flute = 1 + Math.sin(ang * 14) * 0.045;
      cPos.setX(i, cPos.getX(i) * flute);
      cPos.setZ(i, cPos.getZ(i) * flute);
    }
  }
  cupGeo.computeVertexNormals();
  body.add(new THREE.Mesh(cupGeo, cupMat));

  // Continuous coiled swirled bakery frosting spiral via CatmullRomCurve3 + TubeGeometry!
  const swirlPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 42; i++) {
    const t = i / 42;
    const ang = t * Math.PI * 5.2;
    const r = 0.38 * (1 - t * 0.9);
    swirlPts.push(new THREE.Vector3(Math.cos(ang) * r, 0.78 + t * 0.68, Math.sin(ang) * r));
  }
  const swirlGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(swirlPts), 54, 0.135, 12, false);
  const frosting = new THREE.Mesh(swirlGeo, frostMat);
  const frostCore = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14), frostMat);
  frostCore.scale.set(1.05, 0.95, 1.05);
  frostCore.position.y = 0.96;

  const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), cherryMat);
  cherry.position.y = 1.56;
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.66, 0),
    new THREE.Vector3(0.06, 1.84, 0.02),
    new THREE.Vector3(0.16, 1.9, 0.03),
  ]);
  const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.016, 6, false), makeMat('#426b2c', 0.55, 0));
  body.add(frostCore, frosting, cherry, stem);

  const sprColors = ['#ffe066', '#4ecdc4', '#ff6b9d', '#ffffff', '#6bcb77'];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const spr = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.075, 4, 8), makeMat(sprColors[i % sprColors.length], 0.25, 0.1));
    const y = 0.94 + (i % 3) * 0.16;
    const r = 0.44 - (i % 3) * 0.08;
    spr.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    spr.rotation.set(a, 0.5, 0.8);
    body.add(spr);
  }

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), makeMat('#1a1d24', 0.12, 0.15));
    eye.position.set(0.47, 0.62, side * 0.14);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.51, 0.64, side * 0.13);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), makeMat('#ff8fab', 0.6, 0));
    cheek.scale.set(0.35, 0.7, 1);
    cheek.position.set(0.46, 0.53, side * 0.22);
    body.add(eye, glint, cheek);
  }
  addBibBadge(body, num, primary, 0.48, 0.36, 0, Math.PI / 2, 0.28);
  return { root, body, labelAnchorY: 2.15 };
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

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 0.78), darkMat);
  chassis.position.y = 0.34;
  const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 1.04, 20), paintMat);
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
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.36, -0.44);
  cabShape.lineTo(0.36, -0.44);
  cabShape.lineTo(0.36, 0.36);
  cabShape.quadraticCurveTo(0, 0.56, -0.36, 0.36);
  cabShape.closePath();
  const cabGeo = new THREE.ExtrudeGeometry(cabShape, { depth: 0.84, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3 });
  cabGeo.translate(0, 0, -0.42);
  const cab = new THREE.Mesh(cabGeo, cabMat);
  cab.position.set(-0.46, 0.88, 0);
  for (const side of [-1, 1]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.03), brassMat);
    winFrame.position.set(-0.46, 1.06, side * 0.445);
    const win = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.25), glassMat);
    win.position.set(-0.46, 1.06, side * 0.462);
    win.rotation.y = side > 0 ? 0 : Math.PI;
    const rail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.08, 0.92, side * 0.36), new THREE.Vector3(0.68, 0.92, side * 0.36), new THREE.Vector3(0.76, 0.78, side * 0.24)]), 12, 0.016, 8, false),
      brassMat
    );
    body.add(winFrame, win, rail);
  }
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.46, -0.02);
  roofShape.quadraticCurveTo(0, 0.16, 0.46, -0.02);
  roofShape.lineTo(0.46, 0.05);
  roofShape.quadraticCurveTo(0, 0.23, -0.46, 0.05);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 0.98, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  roofGeo.translate(0, 0, -0.49);
  const roof = new THREE.Mesh(roofGeo, paintMat);
  roof.position.set(-0.46, 1.28, 0);
  const stackPts = [
    new THREE.Vector2(0.085, 0),
    new THREE.Vector2(0.095, 0.18),
    new THREE.Vector2(0.185, 0.36),
    new THREE.Vector2(0.175, 0.45),
    new THREE.Vector2(0.125, 0.5),
    new THREE.Vector2(0.07, 0.44),
  ];
  const stack = new THREE.Mesh(new THREE.LatheGeometry(stackPts, 20), brassMat);
  stack.position.set(0.56, 0.98, 0);
  const stackRim = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 22), paintMat);
  stackRim.rotation.x = Math.PI / 2;
  stackRim.position.set(0.56, 1.4, 0);
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 14, 12),
    makeMat('#fff3b8', 0.12, 0.1, { emissive: new THREE.Color('#ffbf3f'), emissiveIntensity: 1.45 })
  );
  lamp.position.set(0.78, 0.74, 0);
  const lampHood = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.15, 0.16, 16, 1, true), brassMat);
  lampHood.rotation.z = Math.PI / 2;
  lampHood.position.set(0.73, 0.74, 0);
  const cow = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.36, 4), brassMat);
  cow.rotation.z = -Math.PI / 2;
  cow.rotation.x = Math.PI / 4;
  cow.position.set(0.95, 0.24, 0);
  body.add(chassis, boiler, dome, whistle, cab, roof, stack, stackRim, lamp, lampHood, cow);

  const wheels: THREE.Object3D[] = [];
  for (const wx of [-0.52, 0.04, 0.56]) {
    for (const wz of [-0.42, 0.42]) {
      const wg = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20), brassMat);
      wg.rotation.x = Math.PI / 2;
      wg.position.set(wx, 0.22, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 12), paintMat);
      hub.rotation.x = Math.PI / 2;
      wg.add(hub);
      body.add(wg);
      wheels.push(wg);
    }
  }
  for (const side of [-1, 1]) {
    const rod = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.055, 0.04), darkMat);
    rod.position.set(0.02, 0.2, side * 0.48);
    body.add(rod);
  }
  addBibBadge(body, num, '#efc24c', -0.46, 0.74, 0.46, 0, 0.32);
  addBibBadge(body, num, '#efc24c', -0.46, 0.74, -0.46, Math.PI, 0.32);
  return { root, body, wheels, labelAnchorY: 2.02 };
}

function createHolidayMugTexture(variant: number, primary: string, secondary: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const bases = ['#e61938', '#008c45', '#0047ab', '#d90429', '#7b1fa2', '#007a6e', '#c81d25', '#1d3557'];
  const bg = variant === 0 ? primary : bases[variant % bases.length];
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  if (variant % 8 === 0) {
    // Classic Nordic Knit Snowflakes
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 12, 256, 10);
    ctx.fillRect(0, 106, 256, 10);
    ctx.strokeStyle = '#fff9eb';
    ctx.lineWidth = 3;
    for (let x = 24; x < 256; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x - 14, 64); ctx.lineTo(x + 14, 64);
      ctx.moveTo(x, 50); ctx.lineTo(x, 78);
      ctx.moveTo(x - 10, 54); ctx.lineTo(x + 10, 74);
      ctx.moveTo(x + 10, 54); ctx.lineTo(x - 10, 74);
      ctx.stroke();
    }
  } else if (variant % 8 === 1) {
    // Diagonal Candy-Cane Stripes
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    for (let x = -128; x < 384; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 128, 128);
      ctx.stroke();
    }
  } else if (variant % 8 === 2) {
    // Festive Tartan Plaid
    ctx.fillStyle = 'rgba(255,215,0,0.68)';
    for (let x = 20; x < 256; x += 48) ctx.fillRect(x, 0, 8, 128);
    for (let y = 18; y < 128; y += 44) ctx.fillRect(0, y, 256, 8);
    ctx.fillStyle = 'rgba(255,30,56,0.72)';
    for (let x = 44; x < 256; x += 48) ctx.fillRect(x, 0, 5, 128);
  } else if (variant % 8 === 3) {
    // Holly Leaves & Red Berries on cream glaze
    ctx.fillStyle = '#fff9ee';
    ctx.fillRect(0, 0, 256, 128);
    for (let x = 32; x < 256; x += 64) {
      ctx.fillStyle = '#009e4d';
      ctx.beginPath(); ctx.ellipse(x - 12, 64, 14, 7, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x + 12, 64, 14, 7, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff1738';
      ctx.beginPath(); ctx.arc(x, 60, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x - 6, 68, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 6, 68, 6, 0, Math.PI * 2); ctx.fill();
    }
  } else if (variant % 8 === 4) {
    // Santa Belt & Gleaming Gold Buckle
    ctx.fillStyle = '#e6102b';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#17171c';
    ctx.fillRect(0, 52, 256, 28);
    ctx.strokeStyle = '#ffd230';
    ctx.lineWidth = 8;
    ctx.strokeRect(108, 48, 40, 36);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 256, 18);
  } else if (variant % 8 === 5) {
    // Midnight Starry Sky Gold Stars
    ctx.fillStyle = '#0c2370';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#ffd633';
    for (let i = 0; i < 18; i++) {
      const sx = (i * 53 + 19) % 246 + 5;
      const sy = (i * 37 + 17) % 108 + 10;
      ctx.beginPath();
      ctx.arc(sx, sy, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (variant % 8 === 6) {
    // Bright Polka Dots & Gold Trim
    ctx.fillStyle = secondary;
    for (let y = 24; y < 128; y += 36) {
      for (let x = 20; x < 256; x += 38) {
        ctx.beginPath(); ctx.arc(x + ((y / 36) % 2) * 16, y, 9, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Bold Chevron Holiday Stripes
    ctx.strokeStyle = '#ffd633';
    ctx.lineWidth = 10;
    for (let y = 16; y < 128; y += 38) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 32) {
        const py = y + ((x / 32) % 2 === 0 ? -12 : 12);
        if (x === 0) ctx.moveTo(x, py); else ctx.lineTo(x, py);
      }
      ctx.stroke();
    }
  }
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
  const mugMat = makeMat('#ffffff', 0.14, 0.1, { map: mugTex, clearcoat: 0.96, clearcoatRoughness: 0.08 });
  const handleColors = ['#ff1738', '#00a84c', '#ffd026', '#ffffff', '#0066ff', '#d90429', '#ff6a00', '#e61938'];
  const handleMat = makeMat(handleColors[variant], 0.14, 0.12, { clearcoat: 0.92 });
  const saucerMat = makeMat('#fffcf5', 0.18, 0.08, { clearcoat: 0.85 });
  const cocoaMat = makeMat('#4d2410', 0.14, 0.08, { clearcoat: 0.95 });
  const creamMat = makeMat('#fffdf7', 0.76, 0);
  const drizzleMat = makeMat('#3b1908', 0.22, 0.1);
  const caneMat = makeMat('#ffffff', 0.16, 0.05, { map: createStripeTexture('#ff1738', '#ffffff', 5, 2), clearcoat: 0.8 });
  const cinnMat = makeMat('#9c4c1e', 0.78, 0);

  // Sculpted porcelain saucer via LatheGeometry
  const saucerPts = [
    new THREE.Vector2(0.01, 0.1),
    new THREE.Vector2(0.45, 0.1),
    new THREE.Vector2(0.68, 0.18),
    new THREE.Vector2(0.73, 0.24),
    new THREE.Vector2(0.68, 0.25),
    new THREE.Vector2(0.42, 0.14),
    new THREE.Vector2(0.01, 0.14),
  ];
  const saucer = new THREE.Mesh(new THREE.LatheGeometry(saucerPts, 28), saucerMat);

  // Sculpted bellied ceramic mug via LatheGeometry
  const mugPts = [
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.42, 0.16),
    new THREE.Vector2(0.51, 0.38),
    new THREE.Vector2(0.55, 0.78),
    new THREE.Vector2(0.54, 1.15),
    new THREE.Vector2(0.58, 1.2),
    new THREE.Vector2(0.52, 1.22),
    new THREE.Vector2(0.01, 1.15),
  ];
  const mug = new THREE.Mesh(new THREE.LatheGeometry(mugPts, 28), mugMat);
  const mugRim = new THREE.Mesh(new THREE.TorusGeometry(0.545, 0.036, 12, 28), makeMat('#ffd036', 0.16, 0.92));
  mugRim.rotation.x = Math.PI / 2;
  mugRim.position.y = 1.2;

  // Ear-shaped sculpted ceramic handle via CatmullRomCurve3
  const handlePts = [
    new THREE.Vector3(-0.48, 1.0, 0),
    new THREE.Vector3(-0.84, 0.98, 0),
    new THREE.Vector3(-0.9, 0.68, 0),
    new THREE.Vector3(-0.78, 0.42, 0),
    new THREE.Vector3(-0.44, 0.36, 0),
  ];
  const handle = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(handlePts), 22, 0.072, 12, false), handleMat);

  const cocoaPool = new THREE.Mesh(new THREE.CircleGeometry(0.51, 28), cocoaMat);
  cocoaPool.rotation.x = -Math.PI / 2;
  cocoaPool.position.y = 1.17;
  body.add(saucer, mug, mugRim, handle, cocoaPool);

  // Continuous coiled whipped cream swirl (no stacked donuts!)
  const creamPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = i / 36;
    const ang = t * Math.PI * 4.6;
    const r = 0.36 * (1 - t * 0.9);
    creamPts.push(new THREE.Vector3(Math.cos(ang) * r, 1.2 + t * 0.48, Math.sin(ang) * r));
  }
  const creamSwirl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(creamPts), 46, 0.115, 10, false), creamMat);
  const creamBase = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 12), creamMat);
  creamBase.scale.set(1, 0.62, 1);
  creamBase.position.y = 1.28;
  body.add(creamBase, creamSwirl);

  // Rich chocolate drizzle & mini marshmallows
  const drizzlePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const ang = t * Math.PI * 3.5;
    const r = 0.3 * (1 - t * 0.65);
    drizzlePts.push(new THREE.Vector3(Math.cos(ang) * r, 1.32 + t * 0.36, Math.sin(ang) * r));
  }
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(drizzlePts), 32, 0.022, 6, false), drizzleMat));

  const mmCount = variant % 2 === 0 ? 5 : 4;
  for (let m = 0; m < mmCount; m++) {
    const ang = (m / mmCount) * Math.PI * 2 + variant * 0.4;
    const mm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.11, 12),
      makeMat(m % 2 === 0 ? '#fffdf8' : '#ffd8a8', 0.85, 0)
    );
    mm.position.set(Math.cos(ang) * 0.31, 1.26, Math.sin(ang) * 0.31);
    mm.rotation.set(Math.sin(ang) * 0.35, 0, Math.cos(ang) * 0.35);
    body.add(mm);
  }

  const caneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.12, 1.2, 0.16),
    new THREE.Vector3(0.24, 1.66, 0.18),
    new THREE.Vector3(0.35, 1.78, 0.18),
    new THREE.Vector3(0.42, 1.66, 0.18),
  ]);
  body.add(new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 18, 0.05, 10, false), caneMat));

  if (variant % 2 === 0) {
    const cinn = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.68, 10), cinnMat);
    cinn.position.set(-0.22, 1.48, -0.14);
    cinn.rotation.set(0.32, 0.4, 0.45);
    body.add(cinn);
  }

  addBibBadge(body, num, secondary, 0.54, 0.62, 0, Math.PI / 2, 0.34);
  return { root, body, labelAnchorY: 2.28 };
}

function buildElf(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const tunicMat = makeMat(primary, 0.72, 0.05, { sheen: 0.58, sheenColor: new THREE.Color('#ffffff') });
  const skinMat = makeMat('#f2c7a5', 0.62, 0.0);
  const beltMat = makeMat('#1f1b1a', 0.36, 0.12);
  const brassMat = makeMat('#e8bc4c', 0.22, 0.88);
  const tightTex = createStripeTexture(secondary, '#fffdf9', 4, 3);
  const tightMat = makeMat('#ffffff', 0.78, 0.02, { map: tightTex });
  const bootMat = makeMat('#3a2417', 0.48, 0.06);

  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 18), tunicMat);
  skirt.position.y = 0.86;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.52, 18), tunicMat);
  torso.position.y = 1.15;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.34, 0.1, 18), beltMat);
  belt.position.y = 0.94;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.16), brassMat);
  buckle.position.set(0.31, 0.94, 0);
  const collarMat = makeMat('#c82832', 0.74, 0);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 6), collarMat);
    petal.rotation.set(Math.cos(a) * 0.6, 0, Math.sin(a) * -0.6);
    petal.position.set(Math.cos(a) * 0.26, 1.38, Math.sin(a) * 0.26);
    body.add(petal);
  }
  body.add(skirt, torso, belt, buckle);
  addBibBadge(body, num, '#e0b34c', 0.31, 1.18, 0, Math.PI / 2, 0.28);

  const head = new THREE.Group();
  head.position.y = 1.67;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 16), skinMat);
  head.add(skull);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.24, 8), skinMat);
    ear.rotation.x = side * Math.PI * 0.42;
    ear.rotation.z = 0.35;
    ear.position.set(-0.02, 0.02, side * 0.3);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeMat('#1d2026', 0.12, 0.15));
    eye.position.set(0.225, 0.05, side * 0.095);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.258, 0.065, side * 0.09);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), makeMat('#f28b96', 0.65, 0));
    cheek.scale.set(0.35, 0.7, 1);
    cheek.position.set(0.22, -0.04, side * 0.16);
    head.add(ear, eye, glint, cheek);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), makeMat('#e3a288', 0.52, 0));
  nose.position.set(0.26, -0.01, 0);
  const hatBase = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.058, 10, 18), makeMat('#f5f1e6', 0.85, 0));
  hatBase.rotation.x = Math.PI / 2;
  hatBase.position.y = 0.18;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.62, 16), tunicMat);
  hatCone.position.set(-0.08, 0.46, 0);
  hatCone.rotation.z = 0.32;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), brassMat);
  bell.position.set(-0.2, 0.76, 0);
  head.add(nose, hatBase, hatCone, bell);
  body.add(head);

  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.29);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.32, 6, 10), tunicMat);
    sleeve.position.y = -0.18;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.025, 6, 12), makeMat('#f5f1e6', 0.85, 0));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.32;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), collarMat);
    mitten.position.y = -0.4;
    g.add(sleeve, cuff, mitten);
    return g;
  };
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.62, side * 0.14);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 6, 10), tightMat);
    leg.position.y = -0.22;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.15), bootMat);
    boot.position.set(0.08, -0.5, 0);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.078, 8, 6), brassMat);
    toe.position.set(0.24, -0.45, 0);
    g.add(leg, boot, toe);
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

  // Realistic varied natural donkey coat breeds + authentic dorsal shoulder cross!
  const coats = [
    { body: '#807a72', belly: '#d9d2c5', dark: '#292522' }, // classic slate gray
    { body: '#8c5a38', belly: '#dfc4a6', dark: '#362114' }, // warm chestnut
    { body: '#a88963', belly: '#efe1cc', dark: '#423322' }, // sandy dun
    { body: '#4a4644', belly: '#b8b0a6', dark: '#1a1817' }, // deep charcoal
  ];
  const coat = coats[(num - 1) % coats.length];
  const coatMat = makeMat(coat.body, 0.84, 0.0, { sheen: 0.35 });
  const bellyMat = makeMat(coat.belly, 0.86, 0.0);
  const darkMat = makeMat(coat.dark, 0.56, 0.06);
  const saddleTex = createPlaidTexture(primary, secondary);
  const saddleMat = makeMat('#ffffff', 0.72, 0.04, { map: saddleTex, sheen: 0.42 });
  const strapMat = makeMat('#5c3018', 0.5, 0.1);
  const brassMat = makeMat('#ffd036', 0.22, 0.88);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.9, 14, 20), coatMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.02;
  const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), bellyMat);
  bellyPatch.scale.set(1.5, 0.55, 0.88);
  bellyPatch.position.set(0.02, 0.84, 0);
  // Authentic dark dorsal shoulder cross stripe!
  const dorsalStripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.09), darkMat);
  dorsalStripe.position.set(-0.04, 1.36, 0);
  const shoulderCross = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.38, 0.72), darkMat);
  shoulderCross.position.set(0.32, 1.24, 0);

  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.62, 18, 1, false, 0, Math.PI * 1.25), saddleMat);
  saddle.rotation.set(0, 0, Math.PI / 2);
  saddle.rotation.x = -Math.PI * 0.625;
  saddle.position.y = 1.05;
  const girth = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.032, 8, 18), strapMat);
  girth.rotation.y = Math.PI / 2;
  girth.position.set(0.18, 1.02, 0);
  const chestStrap = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 8, 18), strapMat);
  chestStrap.rotation.y = Math.PI / 2;
  chestStrap.position.set(0.38, 1.08, 0);
  const medallion = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 12), brassMat);
  medallion.rotation.z = Math.PI / 2;
  medallion.position.set(0.7, 1.02, 0);
  body.add(torso, bellyPatch, dorsalStripe, shoulderCross, saddle, girth, chestStrap, medallion);
  addBibBadge(body, num, primary, 0, 1.06, 0.43, 0, 0.32);
  addBibBadge(body, num, primary, 0, 1.06, -0.43, Math.PI, 0.32);

  const head = new THREE.Group();
  head.position.set(0.56, 1.24, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.25, 0.58, 12), coatMat);
  neck.position.set(0.14, 0.24, 0);
  neck.rotation.z = -0.45;
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.52, 0.085), darkMat);
  mane.position.set(0.0, 0.3, 0);
  mane.rotation.z = -0.45;
  const forelock = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 6), darkMat);
  forelock.position.set(0.36, 0.72, 0);
  forelock.rotation.z = -0.7;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), coatMat);
  skull.position.set(0.32, 0.52, 0);
  skull.scale.set(1.22, 0.96, 0.88);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.175, 0.32, 14), bellyMat);
  muzzle.rotation.z = Math.PI / 2 + 0.18;
  muzzle.position.set(0.56, 0.46, 0);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), darkMat);
  noseTip.position.set(0.68, 0.45, 0);
  noseTip.scale.set(0.7, 0.82, 1);
  // Warm brown leather ranch bridle (NO red Christmas bridle!)
  const bridle = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.026, 8, 16), strapMat);
  bridle.rotation.y = Math.PI / 2;
  bridle.position.set(0.45, 0.49, 0);
  head.add(neck, mane, forelock, skull, muzzle, noseTip, bridle);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.56, 10), coatMat);
    ear.position.set(0.25, 0.9, side * 0.125);
    ear.rotation.set(side * 0.24, 0, 0.2);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.38, 8), bellyMat);
    earIn.position.set(0.28, 0.88, side * 0.125);
    earIn.rotation.set(side * 0.24, 0, 0.2);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), makeMat('#1a1412', 0.1, 0.25));
    eye.position.set(0.42, 0.58, side * 0.16);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.45, 0.595, side * 0.155);
    head.add(ear, earIn, eye, glint);
  }
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.05, 0);
  const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.5, 8), coatMat);
  tShaft.rotation.z = 0.65;
  tShaft.position.set(-0.18, -0.15, 0);
  const tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), darkMat);
  tTuft.position.set(-0.36, -0.32, 0);
  tail.add(tShaft, tTuft);
  body.add(tail);

  const makeLeg = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.82, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.056, 0.72, 10), coatMat);
    leg.position.y = -0.36;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.12, 10), darkMat);
    hoof.position.y = -0.74;
    g.add(leg, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.44, 0.21);
  const rightLeg = makeLeg(0.44, -0.21);
  const rearLeftLeg = makeLeg(-0.46, 0.21);
  const rearRightLeg = makeLeg(-0.46, -0.21);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.62 };
}

function buildReindeer(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const furMat = makeMat('#8c5a37', 0.82, 0.0);
  const chestMat = makeMat('#e3d3bc', 0.88, 0.0);
  const antlerMat = makeMat('#d4c2a3', 0.65, 0.05);
  const hoofMat = makeMat('#241c17', 0.45, 0.1);
  const harnessMat = makeMat(primary, 0.52, 0.14);
  const bellMat = makeMat('#f0c246', 0.2, 0.92);
  const scarfTex = createPlaidTexture(primary, secondary);
  const scarfMat = makeMat('#ffffff', 0.84, 0, { map: scarfTex });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 12, 18), furMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.08;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), chestMat);
  chest.position.set(0.42, 1.08, 0);
  chest.scale.set(0.9, 1.1, 0.92);
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 10, 18), harnessMat);
  harness.rotation.y = Math.PI / 2;
  harness.position.set(0.26, 1.08, 0);
  for (const bz of [-0.09, 0, 0.09]) {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), bellMat);
    bell.position.set(0.56, 0.85 + (bz === 0 ? -0.02 : 0.03), bz);
    body.add(bell);
  }
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.rotation.z = -0.3;
  scarf.position.set(0.5, 1.38, 0);
  const blanketGeo = new THREE.CylinderGeometry(0.335, 0.335, 0.58, 18, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  blanketGeo.rotateZ(Math.PI / 2);
  const blanket = new THREE.Mesh(blanketGeo, makeMat(primary, 0.55, 0.12, { side: THREE.DoubleSide }));
  blanket.position.set(-0.08, 1.08, 0);
  const trimGeo = new THREE.CylinderGeometry(0.342, 0.342, 0.06, 18, 1, true, -Math.PI * 0.43, Math.PI * 0.86);
  trimGeo.rotateZ(Math.PI / 2);
  const trimF = new THREE.Mesh(trimGeo, makeMat(secondary, 0.35, 0.45, { side: THREE.DoubleSide }));
  trimF.position.set(0.2, 1.08, 0);
  const trimB = new THREE.Mesh(trimGeo, makeMat(secondary, 0.35, 0.45, { side: THREE.DoubleSide }));
  trimB.position.set(-0.36, 1.08, 0);
  body.add(torso, chest, harness, scarf, blanket, trimF, trimB);
  addBibBadge(body, num, '#f0c246', -0.08, 1.12, 0.36, 0, 0.3);
  addBibBadge(body, num, '#f0c246', -0.08, 1.12, -0.36, Math.PI, 0.3);

  const head = new THREE.Group();
  head.position.set(0.52, 1.32, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.58, 12), furMat);
  neck.position.set(0.12, 0.25, 0);
  neck.rotation.z = -0.35;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), furMat);
  skull.position.set(0.28, 0.56, 0);
  skull.scale.set(1.25, 0.92, 0.88);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.26, 10), furMat);
  snout.rotation.z = Math.PI / 2 + 0.15;
  snout.position.set(0.5, 0.5, 0);
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 12, 10),
    makeMat('#e32636', 0.16, 0.1, { emissive: new THREE.Color('#b01824'), emissiveIntensity: 0.72 })
  );
  nose.position.set(0.62, 0.5, 0);
  head.add(neck, skull, snout, nose);

  for (const side of [-1, 1]) {
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, 0.68, side * 0.1),
      new THREE.Vector3(0.14, 0.92, side * 0.22),
      new THREE.Vector3(0.24, 1.18, side * 0.32),
      new THREE.Vector3(0.32, 1.34, side * 0.28),
    ]);
    const main = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 12, 0.032, 8, false), antlerMat);
    const prong1 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.16, 0.9, side * 0.2), new THREE.Vector3(0.34, 1.02, side * 0.28), new THREE.Vector3(0.42, 1.16, side * 0.26)]), 8, 0.02, 7, false),
      antlerMat
    );
    const prong2 = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.2, 1.08, side * 0.28), new THREE.Vector3(0.1, 1.24, side * 0.36)]), 6, 0.016, 6, false),
      antlerMat
    );
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), hoofMat);
    eye.position.set(0.38, 0.6, side * 0.145);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.013, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.41, 0.615, side * 0.142);
    head.add(main, prong1, prong2, eye, glint);
  }
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.15, 0);
  const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.24, 8), chestMat);
  tMesh.rotation.z = Math.PI * 0.68;
  tail.add(tMesh);
  body.add(tail);

  const makeLeg = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.88, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.78, 10), furMat);
    leg.position.y = -0.39;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.066, 0.12, 8), hoofMat);
    hoof.position.y = -0.8;
    g.add(leg, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.42, 0.19);
  const rightLeg = makeLeg(0.42, -0.19);
  const rearLeftLeg = makeLeg(-0.46, 0.19);
  const rearRightLeg = makeLeg(-0.46, -0.19);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.75 };
}

function buildUnicorn(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const coatMat = makeMat('#faf6f2', 0.36, 0.06, { clearcoat: 0.52, clearcoatRoughness: 0.3 });
  const maneMat = makeMat(primary, 0.48, 0.08, { sheen: 0.75, sheenColor: new THREE.Color(secondary) });
  const hornMat = makeMat('#f5d576', 0.14, 0.94, { emissive: new THREE.Color('#6b4f0c'), emissiveIntensity: 0.48 });
  const hoofMat = makeMat(secondary, 0.25, 0.48, { clearcoat: 0.6 });
  const rainbowColors = ['#ff6b9d', '#ffd166', '#6bcb77', '#4d96ff', '#c77dff'];

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 12, 18), coatMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.08;
  const saddleGeo = new THREE.CylinderGeometry(0.335, 0.335, 0.56, 18, 1, true, -Math.PI * 0.42, Math.PI * 0.84);
  saddleGeo.rotateZ(Math.PI / 2);
  const saddle = new THREE.Mesh(saddleGeo, makeMat(primary, 0.42, 0.14, { sheen: 0.8, side: THREE.DoubleSide }));
  saddle.position.set(0, 1.08, 0);
  const sTrimGeo = new THREE.CylinderGeometry(0.342, 0.342, 0.055, 18, 1, true, -Math.PI * 0.43, Math.PI * 0.86);
  sTrimGeo.rotateZ(Math.PI / 2);
  const sTrimF = new THREE.Mesh(sTrimGeo, hornMat);
  sTrimF.material = makeMat('#f5d576', 0.16, 0.92, { side: THREE.DoubleSide });
  sTrimF.position.set(0.26, 1.08, 0);
  const sTrimB = new THREE.Mesh(sTrimGeo, sTrimF.material);
  sTrimB.position.set(-0.26, 1.08, 0);
  body.add(torso, saddle, sTrimF, sTrimB);

  addBibBadge(body, num, primary, 0, 1.12, 0.36, 0, 0.32);
  addBibBadge(body, num, primary, 0, 1.12, -0.36, Math.PI, 0.32);

  const head = new THREE.Group();
  head.position.set(0.52, 1.32, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.62, 14), coatMat);
  neck.position.set(0.12, 0.28, 0);
  neck.rotation.z = -0.35;
  for (let m = 0; m < 5; m++) {
    const strand = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02 + m * 0.032, 0.16 + m * 0.13, 0),
      new THREE.Vector3(-0.18 + m * 0.025, 0.12 + m * 0.125, (m % 2 === 0 ? 1 : -1) * 0.06),
      new THREE.Vector3(-0.28 + m * 0.015, 0.06 + m * 0.11, (m % 2 === 0 ? -1 : 1) * 0.04),
    ]);
    const tuft = new THREE.Mesh(
      new THREE.TubeGeometry(strand, 10, 0.046 - m * 0.003, 8, false),
      makeMat(rainbowColors[m], 0.38, 0.08, { sheen: 0.72 })
    );
    head.add(tuft);
  }
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 12), coatMat);
  skull.position.set(0.3, 0.6, 0);
  skull.scale.set(1.25, 0.92, 0.85);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.135, 0.25, 10), coatMat);
  snout.rotation.z = Math.PI / 2 + 0.15;
  snout.position.set(0.52, 0.54, 0);
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.64, 14), hornMat);
  horn.position.set(0.43, 0.94, 0);
  horn.rotation.z = -0.45;
  for (let r = 0; r < 4; r++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.052 - r * 0.011, 0.012, 6, 10), hornMat);
    ring.position.set(0.36 + r * 0.055, 0.74 + r * 0.125, 0);
    ring.rotation.set(Math.PI / 2, -0.45, 0);
    head.add(ring);
  }
  head.add(neck, skull, snout, horn);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.19, 8), coatMat);
    ear.position.set(0.22, 0.8, side * 0.11);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), makeMat('#242038', 0.12, 0.25));
    eye.position.set(0.4, 0.64, side * 0.145);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.43, 0.655, side * 0.14);
    head.add(ear, eye, glint);
  }
  body.add(head);

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.15, 0);
  for (let t = 0; t < 5; t++) {
    const zOff = (t - 2) * 0.048;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, zOff * 0.4),
      new THREE.Vector3(-0.24, -0.1 + (t % 2) * 0.05, zOff),
      new THREE.Vector3(-0.48, -0.28 - t * 0.02, zOff * 1.4),
      new THREE.Vector3(-0.68, -0.24 - t * 0.03, zOff * 0.8),
    ]);
    const tFlow = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 12, 0.042, 8, false), makeMat(rainbowColors[t], 0.4, 0.08, { sheen: 0.7 }));
    tail.add(tFlow);
  }
  body.add(tail);

  const makeLeg = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.88, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.78, 10), coatMat);
    leg.position.y = -0.39;
    const fetlock = new THREE.Mesh(new THREE.ConeGeometry(0.078, 0.16, 8), makeMat('#fff9fc', 0.85, 0));
    fetlock.position.set(-0.02, -0.68, 0);
    fetlock.rotation.z = Math.PI;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 8), hoofMat);
    hoof.position.y = -0.8;
    g.add(leg, fetlock, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.42, 0.19);
  const rightLeg = makeLeg(0.42, -0.19);
  const rearLeftLeg = makeLeg(-0.46, 0.19);
  const rearRightLeg = makeLeg(-0.46, -0.19);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.8 };
}

function buildDuck(_primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Realistic lifelike duck species variations (Mallard, Mandarin, Wood Duck, Pekin, Cinnamon Teal!)
  const breeds = [
    { head: '#006e44', neckRing: '#ffffff', breast: '#7a2f14', back: '#70604e', wingBar: '#0066cc', bill: '#ffb703' }, // Mallard
    { head: '#ffaa00', neckRing: '#ffaa00', breast: '#fff5d6', back: '#ffe57f', wingBar: '#ff8c00', bill: '#ff7b00' }, // Golden Pekin
    { head: '#0a4a38', neckRing: '#fff5e0', breast: '#6e2130', back: '#4d3a2c', wingBar: '#0099d6', bill: '#e63946' }, // Wood Duck
    { head: '#b84214', neckRing: '#fff0d6', breast: '#d95d1e', back: '#2d3b59', wingBar: '#00b4d8', bill: '#ff9e00' }, // Mandarin
  ];
  const breed = breeds[(num - 1) % breeds.length];
  const headMat = makeMat(breed.head, 0.24, 0.28, { clearcoat: 0.85, sheen: 0.55 });
  const bodyMat = makeMat(breed.back, 0.42, 0.08, { clearcoat: 0.45 });
  const breastMat = makeMat(breed.breast, 0.4, 0.08, { clearcoat: 0.45 });
  const wingBarMat = makeMat(breed.wingBar, 0.22, 0.32, { clearcoat: 0.85 });
  const billMat = makeMat(breed.bill, 0.32, 0.06, { clearcoat: 0.55 });

  // Sleek realistic duck body floating low inside the water
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 20), bodyMat);
  hull.scale.set(1.32, 0.68, 0.88);
  hull.position.y = 0.29;
  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), breastMat);
  breast.scale.set(0.95, 0.72, 0.82);
  breast.position.set(0.32, 0.31, 0);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.045, 8, 16), makeMat(breed.neckRing, 0.48, 0.02));
  collar.rotation.x = Math.PI / 2 - 0.18;
  collar.position.set(0.43, 0.56, 0);

  const tail = new THREE.Group();
  tail.position.set(-0.66, 0.36, 0);
  const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.48, 10), bodyMat);
  tTip.rotation.z = 1.05;
  const curl = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.03, 6, 12, Math.PI * 1.4), headMat);
  curl.position.set(-0.18, 0.16, 0);
  tail.add(tTip, curl);

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.04, 0.36, 0.44);
  const lw = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), bodyMat);
  lw.scale.set(1.4, 0.46, 0.34);
  const lwSpec = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), wingBarMat);
  lwSpec.scale.set(1.2, 0.38, 0.3);
  lwSpec.position.set(-0.08, 0.04, 0.04);
  leftArm.add(lw, lwSpec);
  const rightArm = new THREE.Group();
  rightArm.position.set(-0.04, 0.36, -0.44);
  const rw = lw.clone();
  const rwSpec = lwSpec.clone();
  rwSpec.position.z = -0.04;
  rightArm.add(rw, rwSpec);
  body.add(hull, breast, collar, tail, leftArm, rightArm);

  // Clean small athletic racing bib band on back/side
  addBibBadge(body, num, secondary, -0.04, 0.48, 0.49, 0, 0.25, -0.2);
  addBibBadge(body, num, secondary, -0.04, 0.48, -0.49, Math.PI, 0.25, -0.2);

  const head = new THREE.Group();
  head.position.set(0.45, 0.72, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.34, 14), headMat);
  neck.position.set(-0.02, -0.1, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.29, 20, 16), headMat);
  skull.scale.set(1.12, 0.96, 0.9);
  // Sculpted rounded duck bill (NOT a rectangular box!)
  const bill = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.22, 8, 12), billMat);
  bill.rotation.z = Math.PI / 2;
  bill.scale.set(0.62, 1.0, 1.32);
  bill.position.set(0.32, -0.06, 0);
  head.add(neck, skull, bill);
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), makeMat('#111217', 0.08, 0.25));
    eye.position.set(0.18, 0.06, side * 0.185);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.22, 0.08, side * 0.18);
    head.add(eye, glint);
  }
  body.add(head);

  const wake = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.88, 28),
    new THREE.MeshBasicMaterial({ color: '#eefcff', transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
  );
  outerRing.rotation.x = -Math.PI / 2;
  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 24),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.01;
  const vWakeMat = new THREE.MeshBasicMaterial({ color: '#e6f9ff', transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false });
  const vLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.15), vWakeMat);
  vLeft.rotation.set(-Math.PI / 2, 0, 0.38);
  vLeft.position.set(-0.82, 0.005, 0.4);
  const vRight = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.15), vWakeMat);
  vRight.rotation.set(-Math.PI / 2, 0, -0.38);
  vRight.position.set(-0.82, 0.005, -0.4);
  wake.add(outerRing, innerRing, vLeft, vRight);
  wake.position.y = 0.045;
  root.add(wake);

  return { root, body, head, leftArm, rightArm, tail, wakeRing: wake, labelAnchorY: 1.85 };
}

function buildPenguin(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const outfit = (num - 1) % 6;

  const backMat = makeMat('#111622', 0.28, 0.22, { clearcoat: 0.72 });
  const bellyMat = makeMat('#fffdf8', 0.68, 0.0);
  const neckGoldMat = makeMat('#ffae00', 0.48, 0.06); // iconic Emperor penguin glow!
  const beakMat = makeMat('#ff6a00', 0.32, 0.08, { clearcoat: 0.55 });
  const hatMat = makeMat(primary, 0.58, 0.05);
  const trimMat = makeMat('#ffffff', 0.88, 0);
  const scarfTex = createStripeTexture(primary, secondary, 5, 1);
  const scarfMat = makeMat('#ffffff', 0.78, 0, { map: scarfTex });

  // Plump Emperor / Adélie tuxedo torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 0.58, 12, 22), backMat);
  torso.position.y = 0.86;
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.41, 20, 16), bellyMat);
  belly.scale.set(0.76, 1.24, 0.88);
  belly.position.set(0.22, 0.82, 0);
  const chestGlow = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), neckGoldMat);
  chestGlow.scale.set(0.65, 0.65, 0.92);
  chestGlow.position.set(0.28, 1.15, 0);
  body.add(torso, belly, chestGlow);

  // Cute tuxedo flippers flapping wide!
  const leftArm = new THREE.Group();
  leftArm.position.set(0.02, 1.08, 0.48);
  const lf = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.52, 8, 12), backMat);
  lf.position.set(-0.04, -0.22, 0.14);
  lf.rotation.set(0.62, 0, 0.25);
  leftArm.add(lf);
  const rightArm = new THREE.Group();
  rightArm.position.set(0.02, 1.08, -0.48);
  const rf = lf.clone();
  rf.position.z = -0.14;
  rf.rotation.x = -0.62;
  rightArm.add(rf);
  body.add(leftArm, rightArm);

  // Tail stub
  const tail = new THREE.Group();
  tail.position.set(-0.42, 0.5, 0);
  const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 8), backMat);
  tMesh.rotation.z = 1.25;
  tail.add(tMesh);
  body.add(tail);

  // Festive Scarf around every penguin neck
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.082, 10, 20), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.set(0.04, 1.24, 0);
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.06), scarfMat);
  scarfTail.position.set(-0.18, 1.04, 0.34);
  scarfTail.rotation.set(0.25, 0, 0.55);
  body.add(scarf, scarfTail);

  addBibBadge(body, num, secondary, 0.55, 0.72, 0, Math.PI / 2, 0.28);

  const head = new THREE.Group();
  head.position.set(0.06, 1.48, 0);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.34, 20, 16), backMat);
  const cheekL = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bellyMat);
  cheekL.position.set(0.2, -0.02, 0.14);
  const cheekR = cheekL.clone();
  cheekR.position.z = -0.14;
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 10), beakMat);
  beak.rotation.z = -Math.PI / 2 - 0.12;
  beak.position.set(0.38, -0.02, 0);
  head.add(skull, cheekL, cheekR, beak);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), makeMat('#0a0a0f', 0.08, 0.25));
    eye.position.set(0.28, 0.08, side * 0.16);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), makeMat('#ffffff', 0.1, 0));
    glint.position.set(0.32, 0.1, side * 0.155);
    head.add(eye, glint);
  }

  // Varied holiday outfits! (Santa hat, earmuffs, knit beanie, top hat, reindeer antlers, holly cap)
  if (outfit === 0 || outfit === 3) {
    // Classic red Santa hat with fluffy trim & pom
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.62, 16), makeMat('#e61734', 0.68, 0.04));
    hat.position.set(-0.08, 0.5, 0);
    hat.rotation.z = 0.32;
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.075, 10, 18), trimMat);
    brim.rotation.x = Math.PI / 2;
    brim.position.y = 0.24;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), trimMat);
    pom.position.set(-0.24, 0.78, 0);
    head.add(hat, brim, pom);
  } else if (outfit === 1) {
    // Bright knit pom-pom beanie
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hatMat);
    beanie.position.y = 0.06;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.068, 8, 18), makeMat(secondary, 0.7, 0));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.2;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), makeMat(secondary, 0.9, 0));
    pom.position.set(0, 0.44, 0);
    head.add(beanie, cuff, pom);
  } else if (outfit === 2) {
    // Cozy plush holiday earmuffs!
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.036, 8, 18, Math.PI), makeMat(secondary, 0.6, 0));
    band.rotation.y = Math.PI / 2;
    band.position.y = 0.04;
    const muffMat = makeMat(primary, 0.85, 0);
    const mL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), muffMat);
    mL.position.set(0, 0.04, 0.36);
    const mR = mL.clone();
    mR.position.z = -0.36;
    head.add(band, mL, mR);
  } else if (outfit === 4) {
    // Cute holiday antler headband!
    const antMat = makeMat('#8c5327', 0.65, 0.05);
    for (const side of [-1, 1]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.42, 8), antMat);
      ant.position.set(0.02, 0.44, side * 0.18);
      ant.rotation.x = side * 0.42;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), makeMat('#ff1738', 0.2, 0.15));
      tip.position.set(0.02, 0.62, side * 0.28);
      head.add(ant, tip);
    }
  } else {
    // Festive emerald holly elf cap + gold bell
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.56, 14), makeMat('#00a84c', 0.6, 0.05));
    cap.position.set(-0.04, 0.48, 0);
    cap.rotation.z = 0.22;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), makeMat('#ffd230', 0.18, 0.92));
    bell.position.set(-0.15, 0.74, 0);
    head.add(cap, bell);
  }
  body.add(head);

  // Vivid orange webbed paddling feet
  const makeFoot = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0.06, 0.28, side * 0.22);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.09, 0.22), beakMat);
    foot.position.set(0.14, -0.22, 0);
    g.add(foot);
    return g;
  };
  const leftLeg = makeFoot(1);
  const rightLeg = makeFoot(-1);
  body.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, tail, scarfTail, labelAnchorY: 2.38 };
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

  // Sculpted beveled aerodynamic fuselage (ExtrudeGeometry side profile)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-0.84, 0.18);
  hullShape.lineTo(0.88, 0.15);
  hullShape.quadraticCurveTo(1.22, 0.16, 1.24, 0.25);
  hullShape.quadraticCurveTo(1.16, 0.35, 0.68, 0.44);
  hullShape.lineTo(0.18, 0.5);
  hullShape.lineTo(-0.18, 0.54);
  hullShape.quadraticCurveTo(-0.42, 0.72, -0.68, 0.62);
  hullShape.lineTo(-0.84, 0.44);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.48,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 3,
    curveSegments: 14,
  });
  hullGeo.translate(0, 0, -0.24);
  const chassis = new THREE.Mesh(hullGeo, paintMat);

  // Sculpted underbody carbon floor & rear diffuser
  const floorPlate = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 0.98), carbonMat);
  floorPlate.position.set(0.02, 0.14, 0);
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.68), carbonMat);
  diffuser.position.set(-0.84, 0.2, 0);
  diffuser.rotation.z = 0.24;

  // Curved dual-plane front wing & rear DRS wing
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 1.28), trimMat);
  frontWing.position.set(1.08, 0.15, 0);
  const frontFlap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 1.22), carbonMat);
  frontFlap.position.set(1.0, 0.2, 0);
  frontFlap.rotation.z = 0.18;

  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.12), trimMat);
  rearWing.position.set(-0.82, 0.84, 0);
  const rearDrs = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 1.08), carbonMat);
  rearDrs.position.set(-0.88, 0.92, 0);
  rearDrs.rotation.z = 0.28;
  const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.1), carbonMat);
  wingStrut.position.set(-0.78, 0.62, 0);

  for (const side of [-1, 1]) {
    const fEnd = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.04), paintMat);
    fEnd.position.set(1.06, 0.21, side * 0.65);
    const rEnd = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.04), paintMat);
    rEnd.position.set(-0.82, 0.8, side * 0.56);
    body.add(fEnd, rEnd);

    // Sculpted intake sidepods
    const podShape = new THREE.Shape();
    podShape.moveTo(-0.56, 0.17);
    podShape.lineTo(0.36, 0.17);
    podShape.quadraticCurveTo(0.42, 0.36, 0.24, 0.4);
    podShape.lineTo(-0.34, 0.38);
    podShape.quadraticCurveTo(-0.56, 0.32, -0.56, 0.17);
    const podGeo = new THREE.ExtrudeGeometry(podShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    const sidepod = new THREE.Mesh(podGeo, paintMat);
    sidepod.position.set(0, 0, side > 0 ? 0.28 : -0.46);
    body.add(sidepod);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.18), carbonMat);
    intake.position.set(0.38, 0.29, side * 0.37);
    body.add(intake);

    // Bright LED headlights
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      makeMat('#fffbe8', 0.1, 0.1, { emissive: new THREE.Color('#fff2b8'), emissiveIntensity: 2.2 })
    );
    led.scale.set(1.2, 0.65, 1.0);
    led.position.set(1.16, 0.27, side * 0.18);
    body.add(led);
  }

  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.4), carbonMat);
  pod.position.set(-0.08, 0.5, 0);
  const airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 12), paintMat);
  airbox.position.set(-0.38, 0.68, 0);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 16, Math.PI), carbonMat);
  halo.rotation.x = Math.PI / 2;
  halo.rotation.z = -Math.PI / 2;
  halo.position.set(-0.02, 0.68, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 14), trimMat);
  helmet.position.set(-0.08, 0.68, 0);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 10), visorMat);
  visor.position.set(0.01, 0.69, 0);
  visor.scale.set(0.76, 0.52, 0.88);
  for (const ez of [-0.14, 0.14]) {
    const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.052, 0.26, 12), rimMat);
    exh.rotation.z = Math.PI / 2;
    exh.position.set(-0.88, 0.36, ez);
    body.add(exh);
  }
  const rainLight = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.09, 0.12),
    makeMat('#ff2a3a', 0.2, 0.1, { emissive: new THREE.Color('#ff1c2c'), emissiveIntensity: 2.0 })
  );
  rainLight.position.set(-0.88, 0.28, 0);
  body.add(chassis, floorPlate, diffuser, frontWing, frontFlap, rearWing, rearDrs, wingStrut, pod, airbox, halo, helmet, visor, rainLight);

  addBibBadge(body, num, secondary, -0.1, 0.3, 0.51, 0, 0.24);
  addBibBadge(body, num, secondary, -0.1, 0.3, -0.51, Math.PI, 0.24);
  addBibBadge(body, num, secondary, 0.54, 0.48, 0, Math.PI / 2, 0.26, -Math.PI / 2.3);

  const wheels: THREE.Object3D[] = [];
  for (const [wx, wy, wz] of [[0.62, 0.24, 0.58], [0.62, 0.24, -0.58], [-0.58, 0.28, 0.6], [-0.58, 0.28, -0.6]]) {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(wy, wy, 0.24, 24), tireMat);
    tire.rotation.x = Math.PI / 2;
    const sidewall = new THREE.Mesh(new THREE.TorusGeometry(wy * 0.78, 0.025, 8, 20), trimMat);
    sidewall.position.z = wz > 0 ? 0.11 : -0.11;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(wy * 0.58, wy * 0.58, 0.25, 16), rimMat);
    rim.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(wy * 0.18, wy * 0.18, 0.27, 10), paintMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(tire, sidewall, rim, hub);
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(wy * 0.98, 0.036, 0.26), rimMat);
      spoke.rotation.z = (s * Math.PI) / 5;
      wg.add(spoke);
    }
    body.add(wg);
    wheels.push(wg);
  }
  return { root, body, wheels, labelAnchorY: 1.56 };
}

function buildNutcracker(primary: string, secondary: string, num: number): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  // Classic royal toy-soldier coat colors varied across slots (crimson, royal blue, emerald, plum, gold-trimmed primary)
  const coatPalette = ['#b81128', '#153e8c', '#0e6b40', '#5e1758', primary];
  const coatHex = coatPalette[num % coatPalette.length];
  const jacket = makeMat(coatHex, 0.42, 0.08, { sheen: 0.72, sheenColor: new THREE.Color('#ffe8d6') });
  const trousers = makeMat(num % 2 === 0 ? '#faf6ee' : '#1b2640', 0.65, 0.04);
  const gold = makeMat('#f5cb56', 0.16, 0.94, { envMapIntensity: 1.55 });
  const shakoMat = makeMat('#141720', 0.56, 0.12, { sheen: 0.35, sheenColor: new THREE.Color('#5a6885') });
  const bootMat = makeMat('#15171e', 0.24, 0.22, { clearcoat: 0.75 });
  const skin = makeMat('#f4c49c', 0.62, 0.02);
  const white = makeMat('#fff9ef', 0.86, 0.0);
  const cheekMat = makeMat('#ef6c7c', 0.55, 0.0);
  const eyeMat = makeMat('#151822', 0.12, 0.15);
  const accentMat = makeMat(secondary, 0.22, 0.68);

  // Tailored military torso facing +X with flared coat tails, gold frog braid & brass belt buckle
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.3, 0.86, 18), jacket);
  torso.position.y = 1.1;
  torso.scale.set(0.84, 1, 1.05);
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.42, 0.36, 18), jacket);
  skirt.position.y = 0.62;
  skirt.scale.set(0.84, 1, 1.06);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.12, 18), shakoMat);
  belt.position.y = 0.78;
  belt.scale.set(0.87, 1, 1.08);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.2), gold);
  buckle.position.set(0.29, 0.78, 0);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.14, 16), gold);
  collar.position.y = 1.54;
  body.add(torso, skirt, belt, buckle, collar);

  // Gold horizontal chest braid & brass buttons on front (+X)
  for (let i = 0; i < 3; i++) {
    const by = 1.38 - i * 0.18;
    const braid = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.38), gold);
    braid.position.set(0.285, by, 0);
    body.add(braid);
    for (const side of [-1, 1]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), gold);
      btn.position.set(0.31, by, side * 0.18);
      body.add(btn);
    }
  }
  addBibBadge(body, num, coatHex, 0.34, 1.06, 0, Math.PI / 2, 0.34);

  // Articulated royal head facing +X with rosy cheeks, mustache, snapping beard & tall bearskin shako!
  const head = new THREE.Group();
  head.position.y = 1.88;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), skin);
  skull.scale.set(0.95, 1.04, 0.92);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.09), skin);
  nose.position.set(0.3, -0.01, 0);
  const beard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.24), white);
  beard.position.set(0.24, -0.25, 0);
  const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.18), white);
  teeth.position.set(0.28, -0.1, 0);
  head.add(skull, nose, beard, teeth);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 8), eyeMat);
    eye.position.set(0.26, 0.07, side * 0.11);
    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), white);
    glint.position.set(0.295, 0.09, side * 0.1);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), cheekMat);
    cheek.scale.set(0.45, 0.78, 1);
    cheek.position.set(0.24, -0.04, side * 0.19);
    const stache = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), white);
    stache.scale.set(0.45, 0.42, 1.25);
    stache.position.set(0.28, -0.07, side * 0.11);
    stache.rotation.x = side * -0.25;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), white);
    hair.scale.set(0.85, 1.3, 0.65);
    hair.position.set(-0.04, -0.02, side * 0.29);
    head.add(eye, glint, cheek, stache, hair);
  }

  // Tall black bearskin shako hat with gold brim, chinstrap, medallion & brass plume
  const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.1, 18), gold);
  hatBase.position.y = 0.28;
  const shako = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.66, 18), shakoMat);
  shako.position.y = 0.62;
  const hatRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.036, 8, 20), gold);
  hatRim.rotation.x = Math.PI / 2;
  hatRim.position.y = 0.9;
  const emblem = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), accentMat);
  emblem.scale.set(0.45, 1.15, 0.95);
  emblem.position.set(0.29, 0.62, 0);
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 10), gold);
  plume.position.set(0.24, 1.0, 0);
  head.add(hatBase, shako, hatRim, emblem, plume);
  body.add(head);

  // Articulated arms with fringed brass epaulettes, white gloves & gleaming royal baton on right hand
  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.44, side * 0.42);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 8), gold);
    ep.scale.set(1.1, 0.68, 1.0);
    ep.position.y = 0.04;
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.38, 6, 10), jacket);
    sleeve.position.y = -0.26;
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.08, 12), gold);
    cuff.position.y = -0.45;
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 8), white);
    glove.position.set(0.02, -0.56, 0);
    g.add(ep, sleeve, cuff, glove);
    if (side === 1) {
      const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.68, 8), gold);
      baton.position.set(0.16, -0.42, 0.04);
      baton.rotation.z = -0.52;
      const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), gold);
      pommel.position.set(0.32, -0.14, 0.04);
      g.add(baton, pommel);
    }
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);
  body.add(leftArm, rightArm);

  // Articulated marching legs & glossy black boots with gold cuffs
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.56, side * 0.17);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.105, 0.28, 10), trousers);
    thigh.position.y = -0.14;
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.32, 12), bootMat);
    boot.position.y = -0.38;
    const trim = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 14), gold);
    trim.rotation.x = Math.PI / 2;
    trim.position.y = -0.24;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.19), bootMat);
    foot.position.set(0.08, -0.5, 0);
    g.add(thigh, boot, trim, foot);
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 3.16 };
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
    case 'nutcracker':
      parts = buildNutcracker(primary, secondary, bibNum);
      break;
  }

  const baseScale = laneCount <= 8 ? 1.0 : laneCount <= 16 ? 0.88 : laneCount <= 24 ? 0.78 : 0.72;
  parts.body.scale.setScalar(baseScale);
  enableShadows(parts.body, laneCount <= 20);

  const shadowSize = ['car', 'sleigh', 'train', 'donkey', 'reindeer', 'unicorn'].includes(theme) ? 1.95 : 1.45;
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
  const phase = elapsed * (theme === 'car' || theme === 'train' ? 14 : 9.5) + rig.phaseOffset;

  if (isCelebrating) {
    rig.body.position.y = Math.abs(Math.sin(elapsed * 7.5)) * 0.78;
    rig.body.rotation.y = Math.sin(elapsed * 3.5) * 0.48;
    rig.body.rotation.z = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = 0.85 + Math.sin(elapsed * 12) * 0.25;
    if (rig.rightArm) rig.rightArm.rotation.z = -0.85 - Math.sin(elapsed * 12) * 0.25;
    if (rig.head) rig.head.rotation.z = Math.sin(elapsed * 8) * 0.12;
    return;
  }

  if (speedNorm < 0.05) {
    rig.body.position.y = Math.max(0, Math.sin(elapsed * 2.6 + rig.phaseOffset) * 0.04);
    rig.body.rotation.z = Math.sin(elapsed * 1.8 + rig.phaseOffset) * 0.03;
    rig.body.rotation.x = 0;
    rig.body.rotation.y = 0;
    if (rig.head) rig.head.rotation.y = Math.sin(elapsed * 1.3 + rig.phaseOffset) * 0.16;
    if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * 4.5 + rig.phaseOffset) * 0.22;
    if (rig.leftLeg) rig.leftLeg.rotation.z = 0;
    if (rig.rightLeg) rig.rightLeg.rotation.z = 0;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = 0;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = 0;
    if (rig.rightArm) rig.rightArm.rotation.z = 0;
    return;
  }

  const amp = Math.min(1.4, Math.max(0.35, speedNorm));

  if (theme === 'snowman' || theme === 'santa' || theme === 'turkey') {
    const waddle = Math.sin(phase * 1.15);
    rig.body.position.y = Math.abs(waddle) * (theme === 'turkey' ? 0.26 : 0.22) * amp;
    rig.body.rotation.x = waddle * 0.12 * amp;
    rig.body.rotation.z = -0.14 * amp;
    if (rig.head) rig.head.rotation.x = -waddle * 0.08;
    if (rig.leftArm) rig.leftArm.rotation.z = waddle * (theme === 'turkey' ? 0.6 : 0.45) * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = -waddle * (theme === 'turkey' ? 0.6 : 0.45) * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = waddle * 0.55 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -waddle * 0.55 * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.2) * 0.35;
    if (rig.tail) rig.tail.rotation.x = Math.sin(phase * 1.4) * 0.14 * amp;
  } else if (theme === 'gingerbread' || theme === 'elf' || theme === 'caroler' || theme === 'candy' || theme === 'nutcracker') {
    const isMarch = theme === 'nutcracker';
    const stride = Math.sin(phase * (isMarch ? 1.15 : 1.25));
    rig.body.position.y = Math.abs(Math.cos(phase * (isMarch ? 1.15 : 1.25))) * (theme === 'candy' ? 0.28 : isMarch ? 0.22 : 0.18) * amp;
    rig.body.rotation.z = isMarch ? -0.1 : -0.16 * amp;
    rig.body.rotation.x = stride * (isMarch ? 0.09 : 0.06);
    if (rig.leftLeg) rig.leftLeg.rotation.z = stride * (isMarch ? 0.82 : 0.68) * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -stride * (isMarch ? 0.82 : 0.68) * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = -stride * (isMarch ? 0.72 : 0.55) * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = stride * (isMarch ? 0.72 : 0.55) * amp;
    if (isMarch && rig.head) rig.head.rotation.z = Math.abs(stride) * 0.08;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.0) * 0.3;
  } else if (theme === 'penguin') {
    // Adorable lively penguin waddle & occasional forward slide lean!
    const waddle = Math.sin(phase * 1.45);
    rig.body.position.y = Math.abs(waddle) * 0.16 * amp;
    rig.body.rotation.x = waddle * 0.22 * amp;
    rig.body.rotation.z = -0.18 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = waddle * 0.65 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -waddle * 0.65 * amp;
    if (rig.leftArm) rig.leftArm.rotation.x = 0.2 + Math.abs(waddle) * 0.35 * amp;
    if (rig.rightArm) rig.rightArm.rotation.x = -0.2 - Math.abs(waddle) * 0.35 * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.2) * 0.35;
  } else if (theme === 'gifts' || theme === 'tree' || theme === 'cake' || theme === 'market') {
    const hop = Math.abs(Math.sin(phase * 1.1));
    rig.body.position.y = hop * 0.32 * amp;
    rig.body.rotation.z = -0.12 * amp + Math.sin(phase * 1.1) * 0.08;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(phase * 1.1) * 0.65 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -Math.sin(phase * 1.1) * 0.65 * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = Math.sin(phase * 1.6) * 0.45 * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = -Math.sin(phase * 1.6) * 0.45 * amp;
  } else if (theme === 'donkey' || theme === 'reindeer' || theme === 'unicorn') {
    const g = phase * 1.3;
    rig.body.position.y = Math.abs(Math.sin(g)) * (theme === 'unicorn' ? 0.32 : 0.22) * amp;
    rig.body.rotation.z = Math.sin(g) * 0.14 * amp;
    if (rig.head) rig.head.rotation.z = -Math.sin(g + 0.4) * 0.12 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(g) * 0.65 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = Math.sin(g + 0.6) * 0.65 * amp;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = -Math.sin(g + 0.4) * 0.65 * amp;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = -Math.sin(g) * 0.65 * amp;
    if (rig.tail) rig.tail.rotation.z = Math.sin(g * 1.5) * 0.25 * amp;
  } else if (theme === 'duck') {
    rig.body.position.y = Math.sin(phase * 0.9) * 0.08 + 0.02;
    rig.body.rotation.z = Math.sin(phase * 0.7) * 0.06;
    rig.body.rotation.x = Math.sin(phase * 1.2) * 0.08;
    if (rig.leftArm) rig.leftArm.rotation.x = Math.sin(phase * 1.6) * 0.22;
    if (rig.rightArm) rig.rightArm.rotation.x = -Math.sin(phase * 1.6) * 0.22;
    if (rig.head) rig.head.rotation.z = Math.sin(phase * 1.2) * 0.09;
  } else if (theme === 'sleigh') {
    rig.body.position.y = Math.abs(Math.sin(phase * 0.85)) * 0.08 * amp;
    rig.body.rotation.z = Math.sin(phase * 0.65) * 0.04;
    rig.body.rotation.x = Math.sin(phase * 0.9) * 0.05;
  } else if (theme === 'car' || theme === 'train') {
    rig.body.position.y = Math.sin(phase * 2.5) * 0.018 * amp;
    if (rig.wheels) {
      for (const w of rig.wheels) w.rotation.z -= 0.45 * amp;
    }
  }

  // Secondary motion for glowing halos, rising steam puffs, and duck wake ripple
  if (rig.glintHalo) {
    const gPulse = 1 + Math.sin(elapsed * 5.2 + rig.phaseOffset) * 0.22;
    rig.glintHalo.scale.setScalar(gPulse);
  }
  if (rig.puffOrbs) {
    const baseY = theme === 'train' ? 1.52 : 1.48;
    const baseX = theme === 'train' ? 0.56 : 0;
    for (let i = 0; i < rig.puffOrbs.length; i++) {
      const p = rig.puffOrbs[i];
      const t = (elapsed * (theme === 'train' ? 1.6 : 0.85) + i * 0.33 + rig.phaseOffset) % 1;
      p.position.y = baseY + t * 0.72;
      p.position.x = baseX - t * (theme === 'train' ? 0.65 : 0.22);
      p.scale.setScalar(0.55 + t * 0.95);
    }
  }
  if (rig.wakeRing) {
    const wPulse = 0.92 + Math.sin(elapsed * 4.2 + rig.phaseOffset) * 0.16;
    rig.wakeRing.scale.set(wPulse * 1.15, 1, wPulse);
  }
}
