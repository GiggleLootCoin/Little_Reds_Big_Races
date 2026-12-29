import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachPuffSmoke,
  addWheel,
  getConeGeo,
  getCylGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
  makeCarPaintMat,
  makeChromeMat,
  makeGoldMat,
  makeMat,
  type RigParts,
} from './common';

export function buildApplianceRacer(
  archetype:
    | 'washing_machine'
    | 'vacuum'
    | 'toaster'
    | 'kettle'
    | 'coffee_mug'
    | 'fridge'
    | 'food_mixer',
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

  if (archetype === 'vacuum') {
    // Smiley high-gloss cylindrical wheeled canister vacuum with chrome trim
    const tub = new THREE.Mesh(getCylGeo(0.48, 0.52, 0.76, 32), makeCarPaintMat('#e11d2a'));
    tub.position.y = 0.58;
    body.add(tub);

    const blackHatRim = new THREE.Mesh(getCylGeo(0.5, 0.5, 0.14, 32), makeMat('#181b22', 0.35, 0.15));
    blackHatRim.position.y = 0.98;
    body.add(blackHatRim);

    const crownLid = new THREE.Mesh(getSphereGeo(0.46, 28, 20), makeMat('#181b22', 0.28, 0.15));
    crownLid.scale.set(1, 0.48, 1);
    crownLid.position.y = 1.04;
    body.add(crownLid);

    // Front Chrome Switch and Power Cable Reeler
    const powerSwitch = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.08, 0.16, 0.02, 2), makeChromeMat());
    powerSwitch.position.set(-0.32, 1.1, 0);
    body.add(powerSwitch);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.44, 0.74, 0.17, 0.085, '#123878');
    addSmileMouth(head, 0.46, 0.54, 0, 0.16, '#14151a');

    // Arched flexible corrugated nozzle hose + floor brush
    const hose = new THREE.Mesh(getTorusGeo(0.44, 0.06, 12, 28, Math.PI * 1.1), makeMat('#1e222b', 0.65, 0.08));
    hose.position.set(0.34, 1.08, 0);
    hose.rotation.z = -0.35;
    body.add(hose);

    const brush = new THREE.Mesh(getRoundedBoxGeo(0.3, 0.12, 0.58, 0.03, 2), makeMat('#222733', 0.4, 0.2));
    brush.position.set(0.74, 0.14, 0);
    body.add(brush);

    wheels.push(addWheel(body, -0.26, 0.24, 0.5, 0.24, 0.12, '#f1f5f9'));
    wheels.push(addWheel(body, -0.26, 0.24, -0.5, 0.24, 0.12, '#f1f5f9'));
    wheels.push(addWheel(body, 0.38, 0.14, 0.32, 0.14, 0.08, '#cbd5e1'));
    wheels.push(addWheel(body, 0.38, 0.14, -0.32, 0.14, 0.08, '#cbd5e1'));

    addBibPlate(body, bibNum, primary, -0.04, 0.58, 0.54, 0.38, 0.26);
    return { root, body, head, wheels, labelAnchorY: 1.8 };
  }

  if (archetype === 'washing_machine') {
    // Beveled White Enamel Cabinet with Glass Porthole & Chrome Bezel
    const cab = new THREE.Mesh(
      getRoundedBoxGeo(0.96, 1.12, 0.96, 0.06, 3),
      makeCarPaintMat('#f8fafc')
    );
    cab.position.y = 0.7;
    body.add(cab);

    const topPanel = new THREE.Mesh(
      getRoundedBoxGeo(0.98, 0.24, 0.98, 0.04, 2),
      makeCarPaintMat(primary)
    );
    topPanel.position.y = 1.22;
    body.add(topPanel);

    // Chrome Control Dial Knob & LED display
    const dial = new THREE.Mesh(getCylGeo(0.08, 0.08, 0.06, 20), makeChromeMat());
    dial.rotation.z = Math.PI * 0.5;
    dial.position.set(0.49, 1.22, 0.24);
    body.add(dial);

    // Round Porthole Door with Chrome Trim & Curved Glass
    const doorRing = new THREE.Mesh(getTorusGeo(0.32, 0.06, 14, 32), makeChromeMat());
    doorRing.position.set(0.49, 0.65, 0);
    doorRing.rotation.y = Math.PI * 0.5;
    body.add(doorRing);

    const drumGlass = new THREE.Mesh(
      getCylGeo(0.3, 0.3, 0.08, 28),
      makeMat('#38bdf8', 0.05, 0.2, { transparent: true, opacity: 0.75, clearcoat: 1.0 })
    );
    drumGlass.rotation.z = Math.PI * 0.5;
    drumGlass.position.set(0.48, 0.65, 0);
    body.add(drumGlass);

    // Spinning Soapy Agitator Rotor
    const rotor = new THREE.Group();
    rotor.position.set(0.44, 0.65, 0);
    const bar1 = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.46, 0.14, 0.02, 2), makeCarPaintMat(secondary));
    const bar2 = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.14, 0.46, 0.02, 2), makeCarPaintMat('#ffffff'));
    rotor.add(bar1, bar2);
    body.add(rotor);
    propellers = [rotor];

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.5, 1.22, 0.2, 0.065);

    wheels.push(addWheel(body, 0.34, 0.15, 0.46, 0.15, 0.09));
    wheels.push(addWheel(body, 0.34, 0.15, -0.46, 0.15, 0.09));
    wheels.push(addWheel(body, -0.34, 0.15, 0.46, 0.15, 0.09));
    wheels.push(addWheel(body, -0.34, 0.15, -0.46, 0.15, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.7, 0.51, 0.42, 0.28);
    return { root, body, head, wheels, propellers, labelAnchorY: 1.85 };
  }

  if (archetype === 'toaster') {
    // 1950s Curved Chrome / Enamel Toaster with Beveled Slots
    const shell = new THREE.Mesh(
      getRoundedBoxGeo(0.96, 0.7, 0.72, 0.08, 3),
      makeChromeMat()
    );
    shell.position.y = 0.48;
    body.add(shell);

    const stripe = new THREE.Mesh(
      getRoundedBoxGeo(0.98, 0.16, 0.74, 0.03, 2),
      makeCarPaintMat(primary)
    );
    stripe.position.y = 0.24;
    body.add(stripe);

    // Beveled Toast Slots
    const slot1 = new THREE.Mesh(getRoundedBoxGeo(0.72, 0.06, 0.15, 0.02, 2), makeMat('#111827', 0.8, 0.2));
    slot1.position.set(0, 0.83, 0.15);
    const slot2 = slot1.clone();
    slot2.position.z = -0.15;
    body.add(slot1, slot2);

    // Golden Brown Toasts with Darker Crusts Popping Out
    const toast1 = new THREE.Mesh(
      getRoundedBoxGeo(0.58, 0.48, 0.09, 0.03, 2),
      makeMat('#e59a3a', 0.75, 0.02)
    );
    toast1.position.set(0, 1.0, 0.15);
    const crust1 = new THREE.Mesh(
      getRoundedBoxGeo(0.6, 0.08, 0.1, 0.02, 2),
      makeMat('#78350f', 0.85, 0.02)
    );
    crust1.position.y = 0.24;
    toast1.add(crust1);
    const toast2 = toast1.clone();
    toast2.position.set(0, 1.0, -0.15);
    body.add(toast1, toast2);
    popParts = [toast1, toast2];

    // Heat Lever on Front
    const lever = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.04, 0.06, 0.01, 2), makeCarPaintMat(secondary));
    lever.position.set(0.49, 0.56, 0);
    body.add(lever);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.48, 0.6, 0.16, 0.07);
    addSmileMouth(head, 0.49, 0.42, 0, 0.13);

    wheels.push(addWheel(body, 0.32, 0.14, 0.37, 0.14, 0.09));
    wheels.push(addWheel(body, 0.32, 0.14, -0.37, 0.14, 0.09));
    wheels.push(addWheel(body, -0.32, 0.14, 0.37, 0.14, 0.09));
    wheels.push(addWheel(body, -0.32, 0.14, -0.37, 0.14, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.38, 0.38, 0.24);
    return { root, body, head, wheels, popParts, labelAnchorY: 1.85 };
  }

  if (archetype === 'kettle') {
    // Retro Enamel Teapot / Kettle with Polished Stainless Trim
    const pot = new THREE.Mesh(getCylGeo(0.34, 0.54, 0.82, 32), makeCarPaintMat(primary));
    pot.position.y = 0.54;
    body.add(pot);

    const lid = new THREE.Mesh(getConeGeo(0.34, 0.24, 28), makeChromeMat());
    lid.position.y = 1.06;
    body.add(lid);

    const knob = new THREE.Mesh(getSphereGeo(0.09, 16, 12), makeGoldMat('#fbbf24'));
    knob.position.y = 1.2;
    body.add(knob);

    // Curved Gooseneck Spout
    const spout = new THREE.Mesh(getConeGeo(0.12, 0.42, 20), makeChromeMat());
    spout.position.set(0.56, 0.72, 0);
    spout.rotation.z = -1.05;
    body.add(spout);

    // Ergonomic Arched Handle
    const handle = new THREE.Mesh(getTorusGeo(0.36, 0.06, 12, 24, Math.PI * 1.1), makeMat('#181b22', 0.4, 0.1));
    handle.position.set(-0.24, 0.88, 0);
    handle.rotation.z = 0.5;
    body.add(handle);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.42, 0.65, 0.18, 0.068);
    puffOrbs = attachPuffSmoke(body, 0.72, 0.94, '#f8fafc', 3);

    wheels.push(addWheel(body, 0.3, 0.14, 0.44, 0.14, 0.09));
    wheels.push(addWheel(body, 0.3, 0.14, -0.44, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, 0.44, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, -0.44, 0.14, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.52, 0.36, 0.24);
    return { root, body, head, wheels, puffOrbs, labelAnchorY: 1.85 };
  }

  if (archetype === 'coffee_mug') {
    // Ceramic Coffee Mug with High-Gloss Glaze & Polka Dots
    const mug = new THREE.Mesh(getCylGeo(0.48, 0.42, 0.9, 32), makeMat('#fffbf0', 0.15, 0.04));
    mug.position.y = 0.56;
    body.add(mug);

    // Colorful Glossy Polka Dots
    const dotMat = makeCarPaintMat(primary);
    [0.5, 1.3, 2.2, 3.0, 3.9, 4.9, 5.7].forEach((a, i) => {
      const dot = new THREE.Mesh(getSphereGeo(0.085, 16, 12), dotMat);
      dot.position.set(Math.cos(a) * 0.44, 0.4 + (i % 3) * 0.2, Math.sin(a) * 0.44);
      body.add(dot);
    });

    // Dark Espresso Crema Liquid Top
    const coffee = new THREE.Mesh(getCylGeo(0.43, 0.43, 0.08, 28), makeMat('#3b1a0d', 0.12, 0.05));
    coffee.position.y = 0.98;
    body.add(coffee);

    // Loop Ear Handle
    const earHandle = new THREE.Mesh(getTorusGeo(0.26, 0.065, 12, 24, Math.PI * 1.1), makeCarPaintMat(secondary));
    earHandle.position.set(-0.46, 0.58, 0);
    earHandle.rotation.z = Math.PI * 0.5;
    body.add(earHandle);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.45, 0.68, 0.17, 0.07);
    addSmileMouth(head, 0.46, 0.48, 0, 0.12);
    puffOrbs = attachPuffSmoke(body, 0, 1.14, '#ffffff', 3);

    addBibPlate(body, bibNum, primary, 0, 0.52, 0.48, 0.36, 0.24);
    return { root, body, head, puffOrbs, labelAnchorY: 1.75 };
  }

  if (archetype === 'fridge') {
    // Retro Dual-Door Refrigerator with Chrome Handles & Beveled Corners
    const chest = new THREE.Mesh(
      getRoundedBoxGeo(0.88, 1.54, 0.88, 0.08, 3),
      makeCarPaintMat('#5ce1e6')
    );
    chest.position.y = 0.88;
    body.add(chest);

    const freezerSeam = new THREE.Mesh(
      getRoundedBoxGeo(0.9, 0.04, 0.9, 0.01, 2),
      makeMat('#0f172a', 0.4, 0.2)
    );
    freezerSeam.position.y = 1.18;
    body.add(freezerSeam);

    // Sculpted Chrome Latches
    const h1 = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.32, 14), makeChromeMat());
    h1.position.set(0.48, 1.38, 0.28);
    const h2 = h1.clone();
    h2.position.y = 0.88;
    body.add(h1, h2);

    head = new THREE.Group();
    body.add(head);
    addEyePair(head, 0.45, 1.38, 0.15, 0.068);

    wheels.push(addWheel(body, 0.3, 0.14, 0.42, 0.14, 0.09));
    wheels.push(addWheel(body, 0.3, 0.14, -0.42, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, 0.42, 0.14, 0.09));
    wheels.push(addWheel(body, -0.3, 0.14, -0.42, 0.14, 0.09));

    addBibPlate(body, bibNum, primary, 0, 0.68, 0.46, 0.4, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.05 };
  }

  // 'food_mixer' - Heavy Stand Mixer with Stainless Bowl & Whisk
  const basePlate = new THREE.Mesh(
    getRoundedBoxGeo(0.98, 0.16, 0.68, 0.05, 3),
    makeCarPaintMat('#ff6f7d')
  );
  basePlate.position.y = 0.24;
  body.add(basePlate);

  const standPillar = new THREE.Mesh(getCylGeo(0.18, 0.22, 0.88, 24), makeCarPaintMat('#ff6f7d'));
  standPillar.position.set(-0.28, 0.72, 0);
  body.add(standPillar);

  const motorHead = new THREE.Mesh(
    getRoundedBoxGeo(0.8, 0.34, 0.4, 0.06, 3),
    makeCarPaintMat('#ff6f7d')
  );
  motorHead.position.set(0.06, 1.12, 0);
  body.add(motorHead);

  // Polished Stainless Steel Mixing Bowl
  const bowl = new THREE.Mesh(getCylGeo(0.34, 0.24, 0.46, 28), makeChromeMat());
  bowl.position.set(0.26, 0.52, 0);
  body.add(bowl);

  // 3D Planetary Wire Whisk Loops
  const whisk = new THREE.Group();
  whisk.position.set(0.26, 0.82, 0);
  const wLoop1 = new THREE.Mesh(getTorusGeo(0.14, 0.02, 10, 20), makeChromeMat());
  const wLoop2 = wLoop1.clone();
  wLoop2.rotation.y = Math.PI * 0.5;
  whisk.add(wLoop1, wLoop2);
  body.add(whisk);
  propellers = [whisk];

  head = new THREE.Group();
  body.add(head);
  addEyePair(head, 0.46, 1.14, 0.13, 0.06);

  wheels.push(addWheel(body, 0.34, 0.14, 0.36, 0.14, 0.08));
  wheels.push(addWheel(body, 0.34, 0.14, -0.36, 0.14, 0.08));
  wheels.push(addWheel(body, -0.34, 0.14, 0.36, 0.14, 0.08));
  wheels.push(addWheel(body, -0.34, 0.14, -0.36, 0.14, 0.08));

  addBibPlate(body, bibNum, primary, 0.02, 0.52, 0.38, 0.36, 0.22);
  return { root, body, head, wheels, propellers, labelAnchorY: 1.8 };
}
