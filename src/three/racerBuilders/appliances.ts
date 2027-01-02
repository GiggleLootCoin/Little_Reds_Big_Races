import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachPuffSmoke,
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
  makeGoldMat,
  makeMat,
  makeLimbPivot,
  type RigParts,
} from './common';

function pick<T>(list: readonly T[], v: number): T {
  return list[Math.abs(v) % list.length];
}

export function buildApplianceRacer(
  archetype:
    | 'washing_machine'
    | 'vacuum'
    | 'toaster'
    | 'kettle'
    | 'coffee_mug'
    | 'fridge'
    | 'food_mixer'
    | 'milk_carton',
  primary: string,
  secondary: string,
  bibNum: number
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const wheels: THREE.Object3D[] = [];
  let puffOrbs: THREE.Object3D[] | undefined;
  let propellers: THREE.Object3D[] | undefined;
  let popParts: THREE.Object3D[] | undefined;
  let head: THREE.Group | undefined;
  const v = Math.max(0, bibNum - 1);
  const armColors = ['#2563eb', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  const shoeColors = ['#1e293b', '#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6'];
  const armHex = pick(armColors, v);
  const shoeHex = pick(shoeColors, v + 1);

  if (archetype === 'vacuum') {
    const vacColors = ['#e11d2a', '#2563eb', '#16a34a', '#9333ea', '#f59e0b', '#ec4899', '#0891b2', '#334155'];
    const trimColors = ['#181b22', '#0f172a', '#334155', '#1e1b4b'];
    const tubHex = pick(vacColors, v);
    const lidHex = pick(trimColors, v);

    // Turned canister tub with beveled bumper base & tapered drum
    const tubGeo = getLatheGeo(
      'vacuum_canister',
      [
        [0.001, 0.2],
        [0.53, 0.22],
        [0.51, 0.42],
        [0.48, 0.92],
        [0.51, 0.98],
        [0.001, 0.98],
      ],
      24
    );
    const tub = new THREE.Mesh(tubGeo, makeCarPaintMat(tubHex));
    body.add(tub);

    const bumperRing = new THREE.Mesh(getTorusGeo(0.52, 0.042, 8, 24), makeMat(lidHex, 0.55, 0.1));
    bumperRing.rotation.x = Math.PI * 0.5;
    bumperRing.position.y = 0.26;
    body.add(bumperRing);

    const crownGeo = getLatheGeo(
      'vacuum_lid',
      [
        [0.51, 0.94],
        [0.5, 1.04],
        [0.43, 1.18],
        [0.24, 1.25],
        [0.001, 1.27],
      ],
      22
    );
    const crownLid = new THREE.Mesh(crownGeo, makeMat(lidHex, 0.32, 0.15));
    body.add(crownLid);

    const powerSwitch = new THREE.Mesh(getRoundedBoxGeo(0.11, 0.075, 0.15, 0.02, 1), makeChromeMat());
    powerSwitch.position.set(-0.32, 1.12, 0);
    body.add(powerSwitch);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.45, 0.74, 0.17, 0.082, '#123878');
    addSmileMouth(head, 0.47, 0.54, 0, 0.15, '#14151a');

    // Continuous arched corrugated hose sweeping cleanly into floor brush nozzle!
    const hose = new THREE.Mesh(
      getTubeGeo(
        'vacuum_hose_arc',
        [
          [0.06, 1.22, 0],
          [0.34, 1.46, 0],
          [0.68, 1.22, 0],
          [0.8, 0.64, 0],
          [0.72, 0.18, 0],
        ],
        18,
        0.056,
        10,
        0.85
      ),
      makeMat('#1e222b', 0.65, 0.08)
    );
    body.add(hose);

    const brush = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.11, 0.56, 0.03, 2), makeCarPaintMat(secondary));
    brush.position.set(0.74, 0.14, 0);
    body.add(brush);

    wheels.push(addWheel(body, -0.26, 0.24, 0.5, 0.24, 0.12, '#f1f5f9'));
    wheels.push(addWheel(body, -0.26, 0.24, -0.5, 0.24, 0.12, '#f1f5f9'));
    wheels.push(addWheel(body, 0.38, 0.14, 0.32, 0.14, 0.08, '#cbd5e1'));
    wheels.push(addWheel(body, 0.38, 0.14, -0.32, 0.14, 0.08, '#cbd5e1'));

    addBibPlate(body, bibNum, primary, -0.04, 0.58, 0.53, 0.38, 0.26);
    return { root, body, head, wheels, labelAnchorY: 1.8 };
  }

  if (archetype === 'washing_machine') {
    const enamelTones = ['#f8fafc', '#e0f2fe', '#fce7f3', '#fef9c3', '#e2e8f0', '#dcfce7', '#ede9fe', '#ffedd5'];
    const cabHex = pick(enamelTones, v);

    const cab = new THREE.Mesh(getRoundedBoxGeo(0.96, 1.12, 0.96, 0.06, 3), makeCarPaintMat(cabHex));
    cab.position.y = 0.7;
    body.add(cab);

    const topPanel = new THREE.Mesh(getRoundedBoxGeo(0.98, 0.24, 0.98, 0.04, 2), makeCarPaintMat(primary));
    topPanel.position.y = 1.22;
    body.add(topPanel);

    const drawer = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.12, 0.26, 0.015, 2), makeMat('#f8fafc', 0.3, 0.1));
    drawer.position.set(0.48, 1.22, -0.26);
    const dial1 = new THREE.Mesh(getCylGeo(0.068, 0.068, 0.06, 18), makeChromeMat());
    dial1.rotation.z = Math.PI * 0.5;
    dial1.position.set(0.49, 1.22, 0.16);
    const dial2 = new THREE.Mesh(getCylGeo(0.045, 0.045, 0.06, 14), makeCarPaintMat(secondary));
    dial2.rotation.z = Math.PI * 0.5;
    dial2.position.set(0.49, 1.22, 0.32);
    body.add(drawer, dial1, dial2);

    const cavity = new THREE.Mesh(getCylGeo(0.295, 0.295, 0.14, 24), makeMat('#0f172a', 0.65, 0.35));
    cavity.rotation.z = Math.PI * 0.5;
    cavity.position.set(0.43, 0.65, 0);
    body.add(cavity);

    const rotor = new THREE.Group();
    rotor.position.set(0.455, 0.65, 0);
    const hub = new THREE.Mesh(getCylGeo(0.075, 0.075, 0.08, 14), makeChromeMat());
    hub.rotation.z = Math.PI * 0.5;
    const paddle1 = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.44, 0.1, 0.02, 2), makeCarPaintMat(secondary));
    const paddle2 = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.1, 0.44, 0.02, 2), makeCarPaintMat('#38bdf8'));
    const bubble1 = new THREE.Mesh(getSphereGeo(0.07, 10, 8), makeMat('#e0f2fe', 0.15, 0));
    bubble1.position.set(0.02, 0.14, 0.1);
    const bubble2 = new THREE.Mesh(getSphereGeo(0.055, 10, 8), makeMat('#bae6fd', 0.15, 0));
    bubble2.position.set(0.02, -0.12, -0.12);
    rotor.add(hub, paddle1, paddle2, bubble1, bubble2);
    body.add(rotor);
    propellers = [rotor];

    const doorRing = new THREE.Mesh(getTorusGeo(0.32, 0.055, 12, 28), makeChromeMat());
    doorRing.position.set(0.49, 0.65, 0);
    doorRing.rotation.y = Math.PI * 0.5;
    const hinge = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.18, 0.06, 0.015, 2), makeMat('#475569', 0.3, 0.7));
    hinge.position.set(0.49, 0.65, -0.34);
    const doorGlass = new THREE.Mesh(
      cachedGeo('washer_dome_0285', () => new THREE.SphereGeometry(0.285, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.48)),
      makeMat('#7dd3fc', 0.04, 0.1, { transparent: true, opacity: 0.32, clearcoat: 1.0 })
    );
    doorGlass.rotation.z = -Math.PI * 0.5;
    doorGlass.scale.set(1, 0.32, 1);
    doorGlass.position.set(0.48, 0.65, 0);
    body.add(doorRing, hinge, doorGlass);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.5, 1.22, 0.0, 0.065);

    wheels.push(addWheel(body, 0.34, 0.15, 0.46, 0.15, 0.09, secondary));
    wheels.push(addWheel(body, 0.34, 0.15, -0.46, 0.15, 0.09, secondary));
    wheels.push(addWheel(body, -0.34, 0.15, 0.46, 0.15, 0.09, secondary));
    wheels.push(addWheel(body, -0.34, 0.15, -0.46, 0.15, 0.09, secondary));

    addBibPlate(body, bibNum, primary, 0, 0.7, 0.51, 0.42, 0.28);
    return { root, body, head, wheels, propellers, labelAnchorY: 1.85 };
  }

  if (archetype === 'toaster') {
    const shellColors = ['#e2e8f0', '#fecdd3', '#bae6fd', '#fef08a', '#bbf7d0', '#ddd6fe', '#fed7aa'];
    const toastShades = ['#e59a3a', '#d97706', '#c26d1f', '#eab308', '#b45309'];
    const shellMat = v % 3 === 0 ? makeChromeMat() : makeCarPaintMat(pick(shellColors, v));

    const shell = new THREE.Mesh(getRoundedBoxGeo(0.96, 0.7, 0.72, 0.09, 3), shellMat);
    shell.position.y = 0.48;
    body.add(shell);

    const stripe = new THREE.Mesh(getRoundedBoxGeo(0.98, 0.16, 0.74, 0.03, 2), makeCarPaintMat(primary));
    stripe.position.y = 0.24;
    body.add(stripe);

    const slot1 = new THREE.Mesh(getRoundedBoxGeo(0.72, 0.06, 0.15, 0.02, 2), makeMat('#111827', 0.8, 0.2));
    slot1.position.set(0, 0.83, 0.15);
    const slot2 = slot1.clone();
    slot2.position.z = -0.15;
    body.add(slot1, slot2);

    // Sculpted arched bread-loaf toast slices (ExtrudeGeometry!)
    const toastGeo = getExtrudeShapeGeo(
      'toast_slice_arch',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.26, -0.22);
        s.lineTo(0.26, -0.22);
        s.lineTo(0.26, 0.12);
        s.quadraticCurveTo(0.32, 0.26, 0, 0.28);
        s.quadraticCurveTo(-0.32, 0.26, -0.26, 0.12);
        s.closePath();
        return s;
      },
      0.08,
      0.015,
      0.015,
      1,
      6
    );
    const toastHex = pick(toastShades, v);
    const toast1 = new THREE.Mesh(toastGeo, makeMat(toastHex, 0.78, 0.02));
    toast1.position.set(0, 1.0, 0.15);
    const toast2 = toast1.clone();
    toast2.position.set(0, 1.0, -0.15);
    body.add(toast1, toast2);
    popParts = [toast1, toast2];

    const lever = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.04, 0.06, 0.01, 2), makeCarPaintMat(secondary));
    lever.position.set(0.49, 0.56, 0);
    body.add(lever);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.48, 0.6, 0.16, 0.068);
    addSmileMouth(head, 0.49, 0.42, 0, 0.12);

    wheels.push(addWheel(body, 0.32, 0.14, 0.37, 0.14, 0.09, secondary));
    wheels.push(addWheel(body, 0.32, 0.14, -0.37, 0.14, 0.09, secondary));
    wheels.push(addWheel(body, -0.32, 0.14, 0.37, 0.14, 0.09, secondary));
    wheels.push(addWheel(body, -0.32, 0.14, -0.37, 0.14, 0.09, secondary));

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.38, 0.38, 0.24);
    return { root, body, head, wheels, popParts, labelAnchorY: 1.85 };
  }

  if (archetype === 'kettle') {
    // Turned classic stovetop bell kettle silhouette (LatheGeometry!)
    const potGeo = getLatheGeo(
      'stovetop_kettle_bell',
      [
        [0.001, 0.14],
        [0.54, 0.16],
        [0.55, 0.3],
        [0.48, 0.62],
        [0.36, 0.92],
        [0.39, 0.96],
        [0.33, 0.96],
        [0.001, 0.94],
      ],
      26
    );
    const pot = new THREE.Mesh(potGeo, makeCarPaintMat(primary));
    body.add(pot);

    const trimRing = new THREE.Mesh(getTorusGeo(0.54, 0.03, 8, 24), makeChromeMat());
    trimRing.rotation.x = Math.PI * 0.5;
    trimRing.position.y = 0.28;
    body.add(trimRing);

    const lid = new THREE.Mesh(
      getLatheGeo('kettle_lid', [[0.001, 0.94], [0.35, 0.96], [0.24, 1.1], [0.001, 1.14]], 20),
      makeChromeMat()
    );
    body.add(lid);

    const knob = new THREE.Mesh(getSphereGeo(0.085, 12, 10), makeGoldMat(secondary));
    knob.position.y = 1.2;
    body.add(knob);

    // Sweeping gooseneck spout + arched handle
    const spout = new THREE.Mesh(
      getTubeGeo('kettle_spout', [[0.42, 0.38, 0], [0.62, 0.54, 0], [0.66, 0.84, 0], [0.76, 0.92, 0]], 12, 0.095, 10, 0.42),
      makeChromeMat()
    );
    const handle = new THREE.Mesh(
      getTubeGeo('kettle_handle', [[0.2, 0.92, 0], [0, 1.32, 0], [-0.42, 1.12, 0], [-0.46, 0.62, 0]], 14, 0.056, 8, 0.92),
      makeMat('#181b22', 0.4, 0.1)
    );
    body.add(spout, handle);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.44, 0.64, 0.17, 0.066);
    puffOrbs = attachPuffSmoke(body, 0.78, 0.96, '#f8fafc', 3);

    wheels.push(addWheel(body, 0.3, 0.14, 0.44, 0.14, 0.09));
    wheels.push(addWheel(body, 0.3, 0.14, -0.44, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, 0.44, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, -0.44, 0.14, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.52, 0.36, 0.24);
    return { root, body, head, wheels, puffOrbs, labelAnchorY: 1.85 };
  }

  if (archetype === 'coffee_mug') {
    const glazes = ['#fffbf0', '#fef3c7', '#e0f2fe', '#fce7f3', '#ecfdf5', '#f3e8ff', '#ffedd5', '#f1f5f9'];
    const drinks = ['#3b1a0d', '#7c4a2d', '#5c3317', '#4d7c0f', '#92400e'];

    // Sculpted ceramic mug with rounded foot ring & real hollowed rim wall!
    const mugGeo = getLatheGeo(
      'artisan_coffee_mug',
      [
        [0.001, 0.11],
        [0.39, 0.12],
        [0.43, 0.24],
        [0.47, 0.64],
        [0.49, 0.98],
        [0.47, 1.03],
        [0.42, 1.02],
        [0.41, 0.9],
        [0.001, 0.89],
      ],
      26
    );
    const mug = new THREE.Mesh(mugGeo, makeMat(pick(glazes, v), 0.14, 0.04, { clearcoat: 0.65 }));
    body.add(mug);

    const accentMat = makeCarPaintMat(primary);
    if (v % 2 === 0) {
      [0.5, 1.3, 2.2, 3.0, 3.9, 4.9, 5.7].forEach((a, i) => {
        const dot = new THREE.Mesh(getSphereGeo(0.08, 12, 10), accentMat);
        dot.position.set(Math.cos(a) * 0.44, 0.4 + (i % 3) * 0.2, Math.sin(a) * 0.44);
        body.add(dot);
      });
    } else {
      const band1 = new THREE.Mesh(getCylGeo(0.475, 0.46, 0.14, 24), accentMat);
      band1.position.y = 0.72;
      const band2 = new THREE.Mesh(getCylGeo(0.448, 0.432, 0.1, 24), makeCarPaintMat(secondary));
      band2.position.y = 0.34;
      body.add(band1, band2);
    }

    const drink = new THREE.Mesh(getCylGeo(0.415, 0.415, 0.04, 24), makeMat(pick(drinks, v), 0.1, 0.04));
    drink.position.y = 0.95;
    body.add(drink);

    const earHandle = new THREE.Mesh(
      getTubeGeo('mug_ear_handle', [[-0.45, 0.84, 0], [-0.72, 0.78, 0], [-0.74, 0.52, 0], [-0.62, 0.34, 0], [-0.41, 0.3, 0]], 14, 0.062, 10, 0.95),
      makeCarPaintMat(secondary)
    );
    body.add(earHandle);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.45, 0.68, 0.17, 0.068);
    addSmileMouth(head, 0.46, 0.48, 0, 0.12);
    puffOrbs = attachPuffSmoke(body, 0, 1.14, '#ffffff', 3);

    addBibPlate(body, bibNum, primary, 0, 0.52, 0.48, 0.36, 0.24);
    return { root, body, head, puffOrbs, labelAnchorY: 1.75 };
  }

  if (archetype === 'fridge') {
    const chest = new THREE.Mesh(getRoundedBoxGeo(0.88, 1.54, 0.88, 0.08, 3), makeCarPaintMat(primary));
    chest.position.y = 0.88;
    body.add(chest);

    const freezerSeam = new THREE.Mesh(getRoundedBoxGeo(0.9, 0.04, 0.9, 0.01, 2), makeMat('#0f172a', 0.4, 0.2));
    freezerSeam.position.y = 1.18;
    body.add(freezerSeam);

    const h1 = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.32, 12), makeChromeMat());
    h1.position.set(0.48, 1.38, 0.28);
    const h2 = h1.clone();
    h2.position.y = 0.88;
    body.add(h1, h2);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.45, 1.38, 0.15, 0.066);

    wheels.push(addWheel(body, 0.3, 0.14, 0.42, 0.14, 0.09));
    wheels.push(addWheel(body, 0.3, 0.14, -0.42, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, 0.42, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, -0.42, 0.14, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.68, 0.46, 0.4, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.05 };
  }

  if (archetype === 'milk_carton') {
    const cartonBox = new THREE.Mesh(getRoundedBoxGeo(0.56, 0.94, 0.56, 0.05, 3), makeCarPaintMat('#ffffff'));
    cartonBox.position.y = 0.72;
    body.add(cartonBox);

    const foldL = new THREE.Mesh(getConeGeo(0.4, 0.28, 4), makeCarPaintMat(primary));
    foldL.position.set(0, 1.32, 0);
    foldL.rotation.y = Math.PI * 0.25;
    body.add(foldL);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.29, 0.88, 0.14, 0.055);
    addSmileMouth(head, 0.3, 0.74, 0, 0.08);

    const ll = makeLimbPivot(body, 0, 0.3, 0.16, 0.07, 0.05, 0.34, '#ffffff', shoeHex);
    const rl = makeLimbPivot(body, 0, 0.3, -0.16, 0.07, 0.05, 0.34, '#ffffff', shoeHex);
    const lArm = makeLimbPivot(body, 0, 0.92, 0.3, 0.06, 0.04, 0.32, armHex);
    const rArm = makeLimbPivot(body, 0, 0.92, -0.3, 0.06, 0.04, 0.32, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.72, 0.3, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.85 };
  }

  // 'food_mixer' — Sculpted iconic C-frame stand mixer!
  const mixerMat = makeCarPaintMat(primary);
  const mixerFrameGeo = getExtrudeShapeGeo(
    'stand_mixer_cframe',
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.48, 0.18);
      s.lineTo(0.46, 0.18);
      s.lineTo(0.46, 0.32);
      s.lineTo(-0.14, 0.34);
      s.quadraticCurveTo(-0.22, 0.68, -0.12, 0.94);
      s.lineTo(0.42, 0.94);
      s.quadraticCurveTo(0.54, 1.12, 0.38, 1.28);
      s.lineTo(-0.34, 1.28);
      s.quadraticCurveTo(-0.5, 1.12, -0.48, 0.18);
      return s;
    },
    0.44,
    0.04,
    0.04,
    2,
    8
  );
  const mixerBody = new THREE.Mesh(mixerFrameGeo, mixerMat);
  body.add(mixerBody);

  const bowl = new THREE.Mesh(
    getLatheGeo('mixer_bowl', [[0.001, 0.32], [0.24, 0.32], [0.33, 0.56], [0.36, 0.76], [0.33, 0.76], [0.3, 0.56], [0.22, 0.34], [0.001, 0.34]], 20),
    makeChromeMat()
  );
  bowl.position.set(0.24, 0, 0);
  body.add(bowl);

  const whisk = new THREE.Group();
  whisk.position.set(0.26, 0.82, 0);
  const wLoop1 = new THREE.Mesh(getTorusGeo(0.14, 0.02, 8, 18), makeChromeMat());
  const wLoop2 = wLoop1.clone();
  wLoop2.rotation.y = Math.PI * 0.5;
  whisk.add(wLoop1, wLoop2);
  body.add(whisk);
  propellers = [whisk];

  head = new THREE.Group();
  body.add(head);
  addEyePair(head, 0.48, 1.12, 0.13, 0.058);

  wheels.push(addWheel(body, 0.34, 0.14, 0.36, 0.14, 0.08));
  wheels.push(addWheel(body, 0.34, 0.14, -0.36, 0.14, 0.08));
  wheels.push(addWheel(body, -0.34, 0.14, 0.36, 0.14, 0.08));
  wheels.push(addWheel(body, -0.34, 0.14, -0.36, 0.14, 0.08));

  addBibPlate(body, bibNum, primary, 0.02, 0.52, 0.34, 0.36, 0.22);
  return { root, body, head, wheels, propellers, labelAnchorY: 1.8 };
}
