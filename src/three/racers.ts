import * as THREE from 'three';
import type { RaceThemeId } from '../types/race';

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
  contactShadow: THREE.Mesh;
  labelAnchorY: number;
  baseScale: number;
  phaseOffset: number;
}

function makeMat(
  color: THREE.ColorRepresentation,
  roughness = 0.65,
  metalness = 0.05,
  extra?: Partial<THREE.MeshPhysicalMaterialParameters>
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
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
    opacity: 0.45,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(sizeX, sizeZ), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.03;
  parent.add(mesh);
  return mesh;
}

function buildSnowman(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const snowMat = makeMat('#f3f7fc', 0.88, 0.0, { sheen: 0.4, sheenColor: new THREE.Color('#d2e9ff') });
  const coalMat = makeMat('#1f2228', 0.35, 0.15);
  const carrotMat = makeMat('#e86a17', 0.55, 0.0);
  const woodMat = makeMat('#5c3d28', 0.9, 0.0);
  const scarfMat = makeMat(primary, 0.82, 0.02);
  const trimMat = makeMat(secondary, 0.55, 0.25);

  // Lower snowball (bottom sits at y = 0)
  const lower = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), snowMat);
  lower.position.y = 0.5;
  lower.scale.set(1.04, 0.92, 1.04);
  body.add(lower);

  // Mid torso snowball
  const mid = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), snowMat);
  mid.position.y = 1.12;
  mid.scale.set(1.02, 0.95, 1.0);
  body.add(mid);

  // Coal buttons down the chest (+X is forward)
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), coalMat);
    btn.position.set(0.39 - i * 0.02, 1.27 - i * 0.17, 0);
    body.add(btn);
  }

  // Knit scarf torus + trailing tail
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.085, 12, 24), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.46;
  body.add(scarf);

  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.22, 1.43, 0.16);
  const tailSeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.18), scarfMat);
  tailSeg.position.set(-0.24, -0.05, 0);
  tailSeg.rotation.z = 0.22;
  const tailStripe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.19), trimMat);
  tailStripe.position.set(-0.4, -0.09, 0);
  tailStripe.rotation.z = 0.22;
  scarfTail.add(tailSeg, tailStripe);
  body.add(scarfTail);

  // Head group
  const head = new THREE.Group();
  head.position.y = 1.78;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 16), snowMat);
  head.add(skull);

  // Carrot nose pointing forward (+X)
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.34, 12), carrotMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.4, -0.01, 0);
  head.add(nose);

  // Expressive eyes
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), coalMat);
    eye.position.set(0.255, 0.08, side * 0.11);
    head.add(eye);
  }

  // Cheerful coal smile dots
  for (let i = -2; i <= 2; i++) {
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), coalMat);
    const angle = i * 0.16;
    sm.position.set(0.275, -0.11 + Math.abs(i) * 0.015, Math.sin(angle) * 0.16);
    head.add(sm);
  }

  // Classic top hat with colored band
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.055, 20), coalMat);
  brim.position.y = 0.25;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.21, 0.38, 20), coalMat);
  crown.position.y = 0.46;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.222, 0.218, 0.09, 20), scarfMat);
  band.position.y = 0.31;
  head.add(brim, crown, band);

  // Twig arms
  const leftArm = new THREE.Group();
  leftArm.position.set(0, 1.24, 0.38);
  const lStick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.62, 8), woodMat);
  lStick.rotation.x = Math.PI / 2 - 0.25;
  lStick.position.set(0, 0.08, 0.28);
  const lFork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.22, 6), woodMat);
  lFork.rotation.set(0.4, 0, -0.6);
  lFork.position.set(0.08, 0.18, 0.46);
  leftArm.add(lStick, lFork);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0, 1.24, -0.38);
  const rStick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.62, 8), woodMat);
  rStick.rotation.x = -Math.PI / 2 + 0.25;
  rStick.position.set(0, 0.08, -0.28);
  const rFork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.026, 0.22, 6), woodMat);
  rFork.rotation.set(-0.4, 0, -0.6);
  rFork.position.set(0.08, 0.18, -0.46);
  rightArm.add(rStick, rFork);
  body.add(rightArm);

  return { root, body, head, leftArm, rightArm, scarfTail, labelAnchorY: 2.65 };
}

function buildGingerbread(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const doughMat = makeMat('#a85d2d', 0.88, 0.0);
  const icingMat = makeMat('#fff8ef', 0.4, 0.02, { clearcoat: 0.45, clearcoatRoughness: 0.35 });
  const accentMat = makeMat(primary, 0.28, 0.05, { clearcoat: 0.75 });
  const goldMat = makeMat(secondary, 0.32, 0.3);

  // Rounded cookie torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.26, 20), doughMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 0.98;
  torso.scale.set(1.25, 1.0, 0.95);
  body.add(torso);

  // Icing chest swirl / bow tie
  const bowLeft = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 10), accentMat);
  bowLeft.rotation.x = Math.PI / 2;
  bowLeft.position.set(0.16, 1.24, -0.09);
  const bowRight = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.18, 10), accentMat);
  bowRight.rotation.x = -Math.PI / 2;
  bowRight.position.set(0.16, 1.24, 0.09);
  const bowKnot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), goldMat);
  bowKnot.position.set(0.17, 1.24, 0);
  body.add(bowLeft, bowRight, bowKnot);

  // Gumdrop buttons on chest
  for (let i = 0; i < 2; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.095, 12, 10), accentMat);
    drop.position.set(0.14, 1.02 - i * 0.24, 0);
    drop.scale.set(0.8, 1, 1);
    body.add(drop);
  }

  // Head
  const head = new THREE.Group();
  head.position.set(0, 1.66, 0);
  body.add(head);

  const headCookie = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 22), doughMat);
  headCookie.rotation.z = Math.PI / 2;
  head.add(headCookie);

  // Icing eyes + eyebrows + rosy cheeks
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), icingMat);
    eye.position.set(0.13, 0.07, side * 0.13);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), makeMat('#2b1a12', 0.3, 0));
    pupil.position.set(0.17, 0.07, side * 0.13);
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), accentMat);
    cheek.scale.set(0.45, 0.7, 1);
    cheek.position.set(0.125, -0.05, side * 0.2);
    head.add(eye, pupil, cheek);
  }

  // Icing smile arc
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.025, 8, 16, Math.PI), icingMat);
  smile.rotation.set(0, Math.PI / 2, Math.PI);
  smile.position.set(0.135, -0.05, 0);
  head.add(smile);

  // Piped frosting hair wave on top
  const frostHat = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 10, 18, Math.PI * 1.15), icingMat);
  frostHat.rotation.set(0, Math.PI / 2, -0.18);
  frostHat.position.set(0, 0.18, 0);
  head.add(frostHat);

  // Articulated arms & legs
  const buildLimb = (y: number, z: number, len: number, r: number, cuffY: number) => {
    const g = new THREE.Group();
    g.position.set(0, y, z);
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 8, 12), doughMat);
    limb.position.y = -len * 0.5;
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(r * 1.05, 0.032, 8, 14), icingMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = cuffY;
    g.add(limb, cuff);
    return g;
  };

  const leftArm = buildLimb(1.24, 0.36, 0.38, 0.11, -0.32);
  const rightArm = buildLimb(1.24, -0.36, 0.38, 0.11, -0.32);
  const leftLeg = buildLimb(0.6, 0.18, 0.42, 0.125, -0.34);
  const rightLeg = buildLimb(0.6, -0.18, 0.42, 0.125, -0.34);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.38 };
}

function buildElf(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const tunicMat = makeMat(primary, 0.72, 0.05, { sheen: 0.55, sheenColor: new THREE.Color('#ffffff') });
  const skinMat = makeMat('#f2c7a5', 0.65, 0.0);
  const beltMat = makeMat('#1f1b1a', 0.38, 0.1);
  const brassMat = makeMat('#e0b34c', 0.25, 0.85);
  const tightMat = makeMat(secondary, 0.75, 0.02);
  const bootMat = makeMat('#3a2417', 0.5, 0.05);

  // Tunic skirt & torso
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.55, 16), tunicMat);
  skirt.position.y = 0.86;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.52, 16), tunicMat);
  torso.position.y = 1.15;
  body.add(skirt, torso);

  // Leather belt + brass buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.34, 0.1, 18), beltMat);
  belt.position.y = 0.94;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.16), brassMat);
  buckle.position.set(0.31, 0.94, 0);
  body.add(belt, buckle);

  // White jagged collar ruff
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 10, 18), makeMat('#f7f4ec', 0.8, 0));
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.4;
  body.add(collar);

  // Head
  const head = new THREE.Group();
  head.position.y = 1.67;
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.26, 18, 14), skinMat);
  head.add(skull);

  // Pointed elf ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.22, 8), skinMat);
    ear.rotation.x = side * Math.PI * 0.42;
    ear.rotation.z = 0.35;
    ear.position.set(-0.02, 0.02, side * 0.3);
    head.add(ear);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeMat('#1d2026', 0.2, 0.1));
    eye.position.set(0.225, 0.05, side * 0.095);
    head.add(eye);
  }

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), makeMat('#e3a288', 0.55, 0));
  nose.position.set(0.26, -0.01, 0);
  head.add(nose);

  // Tall curved elf cap + brass jingle bell
  const hatBase = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.055, 10, 18), makeMat('#f5f1e6', 0.82, 0));
  hatBase.rotation.x = Math.PI / 2;
  hatBase.position.y = 0.18;
  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.62, 16), tunicMat);
  hatCone.position.set(-0.08, 0.46, 0);
  hatCone.rotation.z = 0.32;
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), brassMat);
  bell.position.set(-0.2, 0.76, 0);
  head.add(hatBase, hatCone, bell);

  // Arms
  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 1.32, side * 0.29);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.32, 6, 10), tunicMat);
    sleeve.position.y = -0.18;
    const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), tightMat);
    mitten.position.y = -0.39;
    g.add(sleeve, mitten);
    return g;
  };
  const leftArm = makeArm(1);
  const rightArm = makeArm(-1);

  // Legs with curled boots
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(0, 0.62, side * 0.14);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.36, 6, 10), tightMat);
    leg.position.y = -0.22;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.15), bootMat);
    boot.position.set(0.08, -0.5, 0);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), brassMat);
    toe.position.set(0.24, -0.45, 0);
    g.add(leg, boot, toe);
    return g;
  };
  const leftLeg = makeLeg(1);
  const rightLeg = makeLeg(-1);
  body.add(leftArm, rightArm, leftLeg, rightLeg);

  return { root, body, head, leftArm, rightArm, leftLeg, rightLeg, labelAnchorY: 2.75 };
}

function buildDonkey(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatMat = makeMat('#7f7b76', 0.85, 0.0);
  const bellyMat = makeMat('#b8afa4', 0.88, 0.0);
  const darkMat = makeMat('#2e2a28', 0.6, 0.05);
  const saddleMat = makeMat(primary, 0.78, 0.02, { sheen: 0.35 });
  const trimMat = makeMat(secondary, 0.5, 0.15);

  // Barrel torso along +X axis
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 0.88, 12, 18), coatMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.02;
  body.add(torso);

  // Woven racing saddlecloth
  const saddle = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.58, 16, 1, false, 0, Math.PI * 1.25), saddleMat);
  saddle.rotation.set(0, 0, Math.PI / 2);
  saddle.rotation.x = -Math.PI * 0.625;
  saddle.position.y = 1.05;
  body.add(saddle);

  const saddleBand = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.82), trimMat);
  saddleBand.position.set(0, 1.02, 0);
  body.add(saddleBand);

  // Neck + expressive donkey head
  const head = new THREE.Group();
  head.position.set(0.56, 1.24, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 12), coatMat);
  neck.position.set(0.14, 0.24, 0);
  neck.rotation.z = -0.45;
  head.add(neck);

  // Bristly dark mane along neck
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.08), darkMat);
  mane.position.set(0.0, 0.3, 0);
  mane.rotation.z = -0.45;
  head.add(mane);

  // Head + cream muzzle
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), coatMat);
  skull.position.set(0.32, 0.52, 0);
  skull.scale.set(1.2, 0.95, 0.88);
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.3, 12), bellyMat);
  muzzle.rotation.z = Math.PI / 2 + 0.18;
  muzzle.position.set(0.55, 0.46, 0);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), darkMat);
  noseTip.position.set(0.66, 0.45, 0);
  noseTip.scale.set(0.7, 0.8, 1);
  head.add(skull, muzzle, noseTip);

  // Signature tall donkey ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.5, 10), coatMat);
    ear.position.set(0.25, 0.88, side * 0.12);
    ear.rotation.set(side * 0.22, 0, 0.22);
    const earIn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.36, 8), bellyMat);
    earIn.position.set(0.28, 0.86, side * 0.12);
    earIn.rotation.set(side * 0.22, 0, 0.22);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), darkMat);
    eye.position.set(0.42, 0.57, side * 0.16);
    head.add(ear, earIn, eye);
  }

  // Tufted tail
  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.05, 0);
  const tShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.48, 8), coatMat);
  tShaft.rotation.z = 0.65;
  tShaft.position.set(-0.18, -0.15, 0);
  const tTuft = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), darkMat);
  tTuft.position.set(-0.35, -0.31, 0);
  tail.add(tShaft, tTuft);
  body.add(tail);

  // Four articulated legs
  const makeLeg = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.82, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.72, 10), coatMat);
    leg.position.y = -0.36;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.12, 10), darkMat);
    hoof.position.y = -0.74;
    g.add(leg, hoof);
    return g;
  };
  const leftLeg = makeLeg(0.44, 0.21);
  const rightLeg = makeLeg(0.44, -0.21);
  const rearLeftLeg = makeLeg(-0.46, 0.21);
  const rearRightLeg = makeLeg(-0.46, -0.21);
  body.add(leftLeg, rightLeg, rearLeftLeg, rearRightLeg);

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.55 };
}

function buildReindeer(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const furMat = makeMat('#8c5a37', 0.82, 0.0);
  const chestMat = makeMat('#e3d3bc', 0.88, 0.0);
  const antlerMat = makeMat('#d4c2a3', 0.65, 0.05);
  const hoofMat = makeMat('#241c17', 0.45, 0.1);
  const harnessMat = makeMat(primary, 0.55, 0.12);
  const bellMat = makeMat('#f0c246', 0.22, 0.9);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 12, 18), furMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.08;
  body.add(torso);

  // Plush collar chest & brass bell harness
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), chestMat);
  chest.position.set(0.42, 1.08, 0);
  chest.scale.set(0.9, 1.1, 0.92);
  const harness = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 10, 18), harnessMat);
  harness.rotation.y = Math.PI / 2;
  harness.position.set(0.26, 1.08, 0);
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), bellMat);
  bell.position.set(0.55, 0.85, 0);
  const blanket = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.66), harnessMat);
  blanket.position.set(-0.08, 1.36, 0);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.68), makeMat(secondary, 0.5, 0.3));
  trim.position.set(-0.08, 1.42, 0);
  body.add(chest, harness, bell, blanket, trim);

  const head = new THREE.Group();
  head.position.set(0.52, 1.32, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.58, 12), furMat);
  neck.position.set(0.12, 0.25, 0);
  neck.rotation.z = -0.35;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), furMat);
  skull.position.set(0.28, 0.56, 0);
  skull.scale.set(1.25, 0.92, 0.88);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.26, 10), furMat);
  snout.rotation.z = Math.PI / 2 + 0.15;
  snout.position.set(0.5, 0.5, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), makeMat(primary === '#c82d38' ? '#e32636' : '#d63e4a', 0.25, 0.1));
  nose.position.set(0.62, 0.5, 0);
  head.add(neck, skull, snout, nose);

  // Sculpted curved branching antlers
  for (const side of [-1, 1]) {
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.045, 0.65, 8), antlerMat);
    main.position.set(0.16, 0.95, side * 0.18);
    main.rotation.set(side * 0.45, 0, 0.25);
    const prong = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.028, 0.34, 6), antlerMat);
    prong.position.set(0.25, 0.96, side * 0.26);
    prong.rotation.set(side * 0.25, 0, -0.55);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), hoofMat);
    eye.position.set(0.38, 0.6, side * 0.145);
    head.add(main, prong, eye);
  }

  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.15, 0);
  const tMesh = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), chestMat);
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

  return { root, body, head, leftLeg, rightLeg, rearLeftLeg, rearRightLeg, tail, labelAnchorY: 2.7 };
}

function buildUnicorn(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatMat = makeMat('#faf6f2', 0.42, 0.05, { clearcoat: 0.35, clearcoatRoughness: 0.4 });
  const maneMat = makeMat(primary, 0.52, 0.08, { sheen: 0.7, sheenColor: new THREE.Color(secondary) });
  const hornMat = makeMat('#f5d576', 0.18, 0.9, { emissive: new THREE.Color('#473509'), emissiveIntensity: 0.35 });
  const hoofMat = makeMat(secondary, 0.3, 0.4);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.92, 12, 18), coatMat);
  torso.rotation.z = Math.PI / 2;
  torso.position.y = 1.08;
  body.add(torso);

  // Flowing saddle ribbon
  const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.68), maneMat);
  saddle.position.set(0, 1.36, 0);
  body.add(saddle);

  const head = new THREE.Group();
  head.position.set(0.52, 1.32, 0);
  body.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.23, 0.62, 12), coatMat);
  neck.position.set(0.12, 0.28, 0);
  neck.rotation.z = -0.35;
  const mane = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.48, 8, 10), maneMat);
  mane.position.set(-0.04, 0.36, 0);
  mane.rotation.z = -0.3;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), coatMat);
  skull.position.set(0.3, 0.6, 0);
  skull.scale.set(1.25, 0.92, 0.85);
  const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.135, 0.25, 10), coatMat);
  snout.rotation.z = Math.PI / 2 + 0.15;
  snout.position.set(0.52, 0.54, 0);
  // Spiral golden horn
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.58, 12), hornMat);
  horn.position.set(0.42, 0.92, 0);
  horn.rotation.z = -0.45;
  head.add(neck, mane, skull, snout, horn);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 8), coatMat);
    ear.position.set(0.22, 0.8, side * 0.11);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), makeMat('#242038', 0.15, 0.2));
    eye.position.set(0.4, 0.64, side * 0.145);
    head.add(ear, eye);
  }

  // Long sweeping unicorn tail
  const tail = new THREE.Group();
  tail.position.set(-0.68, 1.15, 0);
  const tFlow = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.68, 10), maneMat);
  tFlow.rotation.z = Math.PI * 0.65;
  tFlow.position.set(-0.28, -0.18, 0);
  tail.add(tFlow);
  body.add(tail);

  const makeLeg = (x: number, z: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.88, z);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.78, 10), coatMat);
    leg.position.y = -0.39;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 8), hoofMat);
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

function buildDuck(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const bodyMat = makeMat(primary, 0.28, 0.05, { clearcoat: 0.85, clearcoatRoughness: 0.15 });
  const billMat = makeMat('#ef8c1a', 0.42, 0.0);
  const bandMat = makeMat(secondary, 0.45, 0.1);

  // Floating duck hull
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), bodyMat);
  hull.scale.set(1.28, 0.76, 0.92);
  hull.position.y = 0.48;
  body.add(hull);

  // Upturned tail tip
  const tail = new THREE.Group();
  tail.position.set(-0.62, 0.56, 0);
  const tTip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 10), bodyMat);
  tTip.rotation.z = 0.95;
  tail.add(tTip);
  body.add(tail);

  // Side sculpted wings
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.04, 0.52, 0.46);
  const lw = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bandMat);
  lw.scale.set(1.35, 0.45, 0.35);
  leftArm.add(lw);
  body.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(-0.04, 0.52, -0.46);
  const rw = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), bandMat);
  rw.scale.set(1.35, 0.45, 0.35);
  rightArm.add(rw);
  body.add(rightArm);

  // Glossy head & bill
  const head = new THREE.Group();
  head.position.set(0.45, 0.96, 0);
  body.add(head);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.32, 18, 14), bodyMat);
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.11, 0.24), billMat);
  bill.position.set(0.32, -0.06, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 14), bandMat);
  cap.position.y = 0.27;
  head.add(skull, bill, cap);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), makeMat('#16191f', 0.1, 0.2));
    eye.position.set(0.21, 0.08, side * 0.19);
    head.add(eye);
  }

  // Wake ring around duck base
  const wake = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.68, 20),
    new THREE.MeshBasicMaterial({ color: '#e6f7ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
  );
  wake.rotation.x = -Math.PI / 2;
  wake.position.y = 0.06;
  root.add(wake);

  return { root, body, head, leftArm, rightArm, tail, labelAnchorY: 1.95 };
}

function buildCar(primary: string, secondary: string): Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'> {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const paintMat = makeMat(primary, 0.2, 0.65, { clearcoat: 1.0, clearcoatRoughness: 0.08 });
  const trimMat = makeMat(secondary, 0.3, 0.45);
  const carbonMat = makeMat('#1b1f26', 0.48, 0.3);
  const tireMat = makeMat('#17181c', 0.88, 0.05);
  const rimMat = makeMat('#cfd6e0', 0.2, 0.9);
  const visorMat = makeMat('#111622', 0.08, 0.9);

  // Chassis monocoque
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.32, 0.66), paintMat);
  chassis.position.set(0, 0.34, 0);
  body.add(chassis);

  // Tapered nose cone
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 4), paintMat);
  nose.rotation.set(Math.PI / 4, 0, -Math.PI / 2);
  nose.scale.set(1.0, 1.0, 0.48);
  nose.position.set(0.95, 0.28, 0);
  body.add(nose);

  // Front & rear wings
  const frontWing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.18), trimMat);
  frontWing.position.set(1.06, 0.16, 0);
  const rearWing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 1.02), trimMat);
  rearWing.position.set(-0.78, 0.78, 0);
  const wingStrut = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.12), carbonMat);
  wingStrut.position.set(-0.76, 0.58, 0);
  body.add(frontWing, rearWing, wingStrut);

  // Cockpit roll hoop + driver helmet
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.2, 0.42), carbonMat);
  pod.position.set(-0.1, 0.5, 0);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), trimMat);
  helmet.position.set(-0.08, 0.68, 0);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), visorMat);
  visor.position.set(0.0, 0.68, 0);
  visor.scale.set(0.75, 0.55, 0.88);
  body.add(pod, helmet, visor);

  // Sidepods
  for (const side of [-1, 1]) {
    const sidepod = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.22), paintMat);
    sidepod.position.set(-0.14, 0.3, side * 0.42);
    body.add(sidepod);
  }

  // Spinning wheels (4)
  const wheels: THREE.Object3D[] = [];
  const wheelCoords: Array<[number, number, number]> = [
    [0.58, 0.24, 0.54],
    [0.58, 0.24, -0.54],
    [-0.58, 0.28, 0.56],
    [-0.58, 0.28, -0.56],
  ];
  for (const [wx, wy, wz] of wheelCoords) {
    const radius = wy;
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.22, 18), tireMat);
    tire.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, 0.24, 12), rimMat);
    rim.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.9, 0.05, 0.25), paintMat);
    wg.add(tire, rim, spoke);
    body.add(wg);
    wheels.push(wg);
  }

  return { root, body, wheels, labelAnchorY: 1.5 };
}

export function createRacerRig(
  theme: RaceThemeId,
  primary: string,
  secondary: string,
  shadowTex: THREE.CanvasTexture,
  laneCount: number,
  index: number
): RacerRig {
  let parts: Omit<RacerRig, 'contactShadow' | 'baseScale' | 'phaseOffset'>;
  switch (theme) {
    case 'snowman':
      parts = buildSnowman(primary, secondary);
      break;
    case 'gingerbread':
      parts = buildGingerbread(primary, secondary);
      break;
    case 'elf':
      parts = buildElf(primary, secondary);
      break;
    case 'donkey':
      parts = buildDonkey(primary, secondary);
      break;
    case 'reindeer':
      parts = buildReindeer(primary, secondary);
      break;
    case 'unicorn':
      parts = buildUnicorn(primary, secondary);
      break;
    case 'duck':
      parts = buildDuck(primary, secondary);
      break;
    case 'car':
      parts = buildCar(primary, secondary);
      break;
    default:
      parts = buildElf(primary, secondary);
      break;
  }

  // Slight natural size adaptation when crowding up to 30 racers
  const baseScale = laneCount <= 8 ? 1.0 : laneCount <= 16 ? 0.88 : laneCount <= 24 ? 0.78 : 0.72;
  parts.body.scale.setScalar(baseScale);
  enableShadows(parts.body, laneCount <= 20);

  const shadowSize = theme === 'car' || theme === 'donkey' || theme === 'reindeer' || theme === 'unicorn' ? 1.9 : 1.4;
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

/**
 * Per-frame procedural kinematics tuned to each event theme.
 */
export function animateRacerRig(
  rig: RacerRig,
  theme: RaceThemeId,
  elapsed: number,
  speedNorm: number, // 0 idle, 1 racing, >1.2 surge
  isCelebrating: boolean
): void {
  const phase = elapsed * (theme === 'car' ? 14 : 9.5) + rig.phaseOffset;

  if (isCelebrating) {
    const hop = Math.abs(Math.sin(elapsed * 7.5)) * 0.75;
    rig.body.position.y = hop;
    rig.body.rotation.y = Math.sin(elapsed * 3.5) * 0.45;
    rig.body.rotation.z = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = 0.85 + Math.sin(elapsed * 12) * 0.25;
    if (rig.rightArm) rig.rightArm.rotation.z = -0.85 - Math.sin(elapsed * 12) * 0.25;
    if (rig.head) rig.head.rotation.z = Math.sin(elapsed * 8) * 0.12;
    return;
  }

  // Idle warm-up bounce before the start gun
  if (speedNorm < 0.05) {
    const breath = Math.sin(elapsed * 2.6 + rig.phaseOffset) * 0.04;
    rig.body.position.y = Math.max(0, breath);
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

  if (theme === 'snowman') {
    const waddle = Math.sin(phase * 1.15);
    rig.body.position.y = Math.abs(Math.sin(phase * 1.15)) * 0.22 * amp;
    rig.body.rotation.x = waddle * 0.11 * amp;
    rig.body.rotation.z = -0.14 * amp; // forward lean
    if (rig.head) rig.head.rotation.x = -waddle * 0.08;
    if (rig.leftArm) rig.leftArm.rotation.z = Math.sin(phase * 1.15) * 0.45 * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = -Math.sin(phase * 1.15) * 0.45 * amp;
    if (rig.scarfTail) rig.scarfTail.rotation.y = Math.sin(phase * 2.2) * 0.35;
  } else if (theme === 'gingerbread' || theme === 'elf') {
    const stride = Math.sin(phase * 1.25);
    rig.body.position.y = Math.abs(Math.cos(phase * 1.25)) * 0.18 * amp;
    rig.body.rotation.z = -0.18 * amp;
    rig.body.rotation.x = stride * 0.06;
    if (rig.leftLeg) rig.leftLeg.rotation.z = stride * 0.65 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -stride * 0.65 * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = -stride * 0.6 * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = stride * 0.6 * amp;
  } else if (theme === 'donkey' || theme === 'reindeer' || theme === 'unicorn') {
    const g = phase * 1.3;
    const bounce = Math.abs(Math.sin(g)) * (theme === 'unicorn' ? 0.32 : 0.22) * amp;
    rig.body.position.y = bounce;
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
  } else if (theme === 'car') {
    rig.body.position.y = Math.sin(phase * 2.5) * 0.015 * amp;
    rig.body.rotation.x = Math.sin(phase * 0.5) * 0.02;
    if (rig.wheels) {
      for (const w of rig.wheels) {
        w.rotation.z -= 0.45 * amp;
      }
    }
  }
}
