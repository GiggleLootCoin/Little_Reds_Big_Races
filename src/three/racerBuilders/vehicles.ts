import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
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

function pick<T>(list: readonly T[], v: number): T {
  return list[Math.abs(v) % list.length];
}

export function buildVehicleRacer(
  archetype:
    | 'monster_truck'
    | 'classic_car'
    | 'sports_car'
    | 'supercar'
    | 'vintage_racer'
    | 'delivery_van'
    | 'food_car'
    | 'ice_cream_van'
    | 'go_kart'
    | 'tractor'
    | 'bicycle'
    | 'skateboard'
    | 'shopping_cart'
    | 'lawn_mower',
  primary: string,
  secondary: string,
  bibNum: number
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const wheels: THREE.Object3D[] = [];
  const head = new THREE.Group();
  body.add(head);
  const v = Math.max(0, bibNum - 1);

  const addDriver = (x: number, y: number, helmetColor: string, torsoColor: string, isHumanCap = false) => {
    const torso = new THREE.Mesh(getCylGeo(0.15, 0.18, 0.32, 24), makeMat(torsoColor, 0.55, 0.05));
    torso.position.set(x, y - 0.16, 0);
    head.add(torso);
    if (isHumanCap) {
      const skinTones = ['#f8c4a4', '#e0ac69', '#c68642', '#8d5524', '#fcd5bd'];
      const face = new THREE.Mesh(getSphereGeo(0.15, 22, 16), makeMat(pick(skinTones, v), 0.55, 0));
      face.position.set(x, y + 0.06, 0);
      const cap = new THREE.Mesh(getRoundedBoxGeo(0.26, 0.1, 0.24, 0.04, 2), makeCarPaintMat(helmetColor));
      cap.position.set(x + 0.02, y + 0.16, 0);
      head.add(face, cap);
      addEyePair(head, x + 0.12, y + 0.08, 0.055, 0.026, '#141720');
      return;
    }
    const helm = new THREE.Mesh(getSphereGeo(0.18, 28, 20), makeCarPaintMat(helmetColor));
    helm.position.set(x, y + 0.06, 0);
    head.add(helm);
    const visor = new THREE.Mesh(
      getRoundedBoxGeo(0.15, 0.09, 0.28, 0.02, 2),
      makeMat('#0a0e17', 0.04, 0.6, { clearcoat: 1.0 })
    );
    visor.position.set(x + 0.1, y + 0.06, 0);
    head.add(visor);
  };

  if (archetype === 'monster_truck') {
    const chassis = new THREE.Mesh(getRoundedBoxGeo(1.82, 0.44, 0.96, 0.06, 3), makeCarPaintMat(primary));
    chassis.position.y = 0.94;
    body.add(chassis);

    // Contrasting racing stripe along body
    const stripe = new THREE.Mesh(getRoundedBoxGeo(1.84, 0.14, 0.98, 0.02, 2), makeCarPaintMat(secondary));
    stripe.position.y = 0.88;
    body.add(stripe);

    const cab = new THREE.Mesh(getRoundedBoxGeo(0.86, 0.46, 0.86, 0.06, 3), makeCarPaintMat(primary));
    cab.position.set(-0.06, 1.36, 0);
    body.add(cab);

    const glass = new THREE.Mesh(
      getRoundedBoxGeo(0.88, 0.34, 0.8, 0.04, 2),
      makeMat('#0f172a', 0.04, 0.2, { clearcoat: 1.0, reflectivity: 0.95 })
    );
    glass.position.set(-0.04, 1.38, 0);
    body.add(glass);

    // Heavy coil suspension shocks visible under lifted frame
    const springMat = makeCarPaintMat(secondary);
    [[0.62, 0.46], [0.62, -0.46], [-0.62, 0.46], [-0.62, -0.46]].forEach(([sx, sz]) => {
      const shock = new THREE.Mesh(getCylGeo(0.06, 0.06, 0.44, 12), springMat);
      shock.position.set(sx, 0.64, sz);
      body.add(shock);
    });

    const rollBar1 = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.88, 16), makeChromeMat());
    rollBar1.rotation.x = Math.PI * 0.5;
    rollBar1.position.set(-0.48, 1.54, 0);
    body.add(rollBar1);
    const strutL = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.58, 14), makeChromeMat());
    strutL.position.set(-0.68, 1.25, 0.38);
    strutL.rotation.z = 0.55;
    const strutR = strutL.clone();
    strutR.position.z = -0.38;
    body.add(strutL, strutR);

    [-0.34, 0.34].forEach((zOff) => {
      const stack = new THREE.Mesh(getCylGeo(0.045, 0.05, 0.65, 18), makeChromeMat());
      stack.position.set(-0.46, 1.48, zOff);
      const cap = new THREE.Mesh(getCylGeo(0.055, 0.055, 0.04, 14), makeChromeMat());
      cap.position.set(-0.46, 1.82, zOff);
      cap.rotation.z = 0.25;
      body.add(stack, cap);
    });

    const bullBar = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.28, 0.92, 0.03, 2), makeChromeMat());
    bullBar.position.set(0.98, 0.92, 0);
    body.add(bullBar);

    const lightMat = new THREE.MeshStandardMaterial({
      color: '#fff5b0',
      emissive: new THREE.Color('#ffd000'),
      emissiveIntensity: 1.4,
      roughness: 0.1,
      toneMapped: false,
    });
    [-0.28, -0.09, 0.09, 0.28].forEach((z) => {
      const pod = new THREE.Mesh(getCylGeo(0.075, 0.075, 0.08, 16), makeChromeMat());
      pod.rotation.z = Math.PI * 0.5;
      pod.position.set(0.12, 1.66, z);
      const lens = new THREE.Mesh(getSphereGeo(0.065, 14, 12), lightMat);
      lens.position.set(0.16, 1.66, z);
      lens.scale.set(0.4, 1, 1);
      body.add(pod, lens);
    });

    [-0.34, 0.34].forEach((z) => {
      const hLamp = new THREE.Mesh(getSphereGeo(0.09, 16, 14), lightMat);
      hLamp.position.set(0.92, 0.98, z);
      hLamp.scale.set(0.45, 1, 1);
      body.add(hLamp);
    });

    wheels.push(addWheel(body, 0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, 0.66, 0.48, -0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, -0.68, 0.48, 0.36, secondary));

    addBibPlate(body, bibNum, primary, -0.06, 0.98, 0.52, 0.44, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.1 };
  }

  if (archetype === 'classic_car') {
    const roofColors = ['#fff9f0', '#e2e8f0', '#fef3c7', '#1e293b', secondary];
    const roofHex = pick(roofColors, v);

    const hull = new THREE.Mesh(getRoundedBoxGeo(1.94, 0.38, 0.92, 0.08, 3), makeCarPaintMat(primary));
    hull.position.y = 0.46;
    body.add(hull);

    const roof = new THREE.Mesh(getRoundedBoxGeo(0.92, 0.32, 0.76, 0.06, 3), makeCarPaintMat(roofHex));
    roof.position.set(-0.12, 0.8, 0);
    body.add(roof);

    const wind = new THREE.Mesh(
      getRoundedBoxGeo(0.95, 0.26, 0.72, 0.05, 2),
      makeMat('#1e293b', 0.05, 0.2, { clearcoat: 1.0 })
    );
    wind.position.set(-0.1, 0.8, 0);
    body.add(wind);

    [-0.4, 0.4].forEach((zOff) => {
      const fin = new THREE.Mesh(getConeGeo(0.16, 0.55, 14), makeCarPaintMat(primary));
      fin.rotation.z = Math.PI * 0.45;
      fin.position.set(-0.84, 0.68, zOff);
      const finTrim = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.54, 12), makeChromeMat());
      finTrim.rotation.z = Math.PI * 0.45;
      finTrim.position.set(-0.84, 0.74, zOff);
      const tailLight = new THREE.Mesh(
        getSphereGeo(0.06, 12, 10),
        new THREE.MeshStandardMaterial({
          color: '#ef4444',
          emissive: new THREE.Color('#dc2626'),
          emissiveIntensity: 0.9,
          roughness: 0.1,
        })
      );
      tailLight.position.set(-1.08, 0.68, zOff);
      body.add(fin, finTrim, tailLight);
    });

    const frontBumper = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.16, 0.98, 0.04, 2), makeChromeMat());
    frontBumper.position.set(1.0, 0.38, 0);
    const rearBumper = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.16, 0.98, 0.04, 2), makeChromeMat());
    rearBumper.position.set(-1.0, 0.38, 0);
    body.add(frontBumper, rearBumper);

    [-0.48, 0.48].forEach((z) => {
      const spear = new THREE.Mesh(getRoundedBoxGeo(1.68, 0.04, 0.02, 0.01, 2), makeChromeMat());
      spear.position.set(0, 0.46, z);
      body.add(spear);
    });

    [-0.32, 0.32].forEach((z) => {
      const bezel = new THREE.Mesh(getTorusGeo(0.09, 0.025, 10, 20), makeChromeMat());
      bezel.rotation.y = Math.PI * 0.5;
      bezel.position.set(0.98, 0.52, z);
      const lamp = new THREE.Mesh(
        getSphereGeo(0.08, 14, 12),
        new THREE.MeshStandardMaterial({
          color: '#fffcee',
          emissive: new THREE.Color('#ffe28a'),
          emissiveIntensity: 1.2,
          roughness: 0.1,
        })
      );
      lamp.position.set(0.98, 0.52, z);
      lamp.scale.set(0.35, 1, 1);
      body.add(bezel, lamp);
    });

    wheels.push(addWheel(body, 0.58, 0.24, 0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, 0.58, 0.24, -0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, -0.58, 0.24, 0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, -0.58, 0.24, -0.49, 0.24, 0.15, '#fff9f0'));

    addBibPlate(body, bibNum, primary, 0.02, 0.48, 0.49, 0.4, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.45 };
  }

  if (archetype === 'supercar') {
    const carbonMat = makeMat('#0f172a', 0.24, 0.65);
    const chassis = new THREE.Mesh(getRoundedBoxGeo(2.14, 0.24, 1.0, 0.06, 3), makeCarPaintMat(primary));
    chassis.position.y = 0.29;
    body.add(chassis);

    // Sculpted sloped aero nose & front carbon splitter
    const nose = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.14, 0.9, 0.05, 3), makeCarPaintMat(primary));
    nose.position.set(0.76, 0.34, 0);
    nose.rotation.z = -0.14;
    const splitter = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.035, 1.06, 0.01, 2), carbonMat);
    splitter.position.set(1.06, 0.18, 0);
    body.add(nose, splitter);

    // Side air intakes
    [-0.51, 0.51].forEach((zOff) => {
      const intake = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.15, 0.06, 0.01, 2), carbonMat);
      intake.position.set(-0.18, 0.31, zOff);
      body.add(intake);
    });

    // Low-slung tinted glass canopy
    const canopy = new THREE.Mesh(
      getRoundedBoxGeo(0.96, 0.24, 0.76, 0.08, 3),
      makeCarPaintMat('#0b1120')
    );
    canopy.position.set(-0.08, 0.51, 0);
    body.add(canopy);

    // Elevated rear GT wing with twin stanchions & endplates
    const rearWing = new THREE.Mesh(getRoundedBoxGeo(0.3, 0.04, 1.12, 0.01, 2), carbonMat);
    rearWing.position.set(-0.98, 0.76, 0);
    const wingPlateL = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.16, 0.03, 0.01, 1), makeCarPaintMat(secondary));
    wingPlateL.position.set(-0.98, 0.75, 0.56);
    const wingPlateR = wingPlateL.clone();
    wingPlateR.position.z = -0.56;
    [-0.3, 0.3].forEach((zOff) => {
      const stan = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.34, 0.03, 0.01, 1), carbonMat);
      stan.position.set(-0.94, 0.56, zOff);
      body.add(stan);
    });
    body.add(rearWing, wingPlateL, wingPlateR);

    // Glowing LED headlights & full-width taillight bar
    const headGlow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.8, roughness: 0.1 });
    const tailGlow = new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 1.7, roughness: 0.1 });
    [-0.32, 0.32].forEach((zOff) => {
      const hl = new THREE.Mesh(getRoundedBoxGeo(0.1, 0.05, 0.22, 0.01, 1), headGlow);
      hl.position.set(1.06, 0.34, zOff);
      body.add(hl);
    });
    const tailBar = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.06, 0.86, 0.01, 1), tailGlow);
    tailBar.position.set(-1.07, 0.35, 0);
    body.add(tailBar);

    // Quad chrome exhausts
    [-0.22, -0.12, 0.12, 0.22].forEach((zOff) => {
      const pipe = new THREE.Mesh(getCylGeo(0.036, 0.036, 0.12, 12), makeChromeMat());
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set(-1.1, 0.22, zOff);
      body.add(pipe);
    });

    wheels.push(addWheel(body, 0.64, 0.22, 0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, 0.64, 0.22, -0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, -0.64, 0.22, 0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, -0.64, 0.22, -0.53, 0.22, 0.17, secondary));

    addBibPlate(body, bibNum, primary, 0.05, 0.41, 0.53, 0.42, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.48 };
  }

  if (archetype === 'sports_car') {
    const chassis = new THREE.Mesh(getRoundedBoxGeo(1.98, 0.32, 0.94, 0.06, 3), makeCarPaintMat(primary));
    chassis.position.y = 0.36;
    body.add(chassis);

    const splitter = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.03, 0.98, 0.01, 2), makeMat('#1e293b', 0.3, 0.5));
    splitter.position.set(1.02, 0.22, 0);
    body.add(splitter);

    const canopy = new THREE.Mesh(
      getRoundedBoxGeo(0.92, 0.28, 0.76, 0.07, 3),
      makeMat('#0b1120', 0.04, 0.3, { clearcoat: 1.0 })
    );
    canopy.position.set(-0.06, 0.62, 0);
    body.add(canopy);

    const wing = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.04, 1.02, 0.01, 2), makeMat('#0f172a', 0.25, 0.6));
    wing.position.set(-0.88, 0.82, 0);
    const stanL = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.24, 10), makeMat('#0f172a', 0.3, 0.6));
    stanL.position.set(-0.86, 0.68, 0.34);
    const stanR = stanL.clone();
    stanR.position.z = -0.34;
    body.add(wing, stanL, stanR);

    [-0.24, -0.16, 0.16, 0.24].forEach((z) => {
      const tip = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.12, 16), makeChromeMat());
      tip.rotation.z = Math.PI * 0.5;
      tip.position.set(-1.02, 0.28, z);
      body.add(tip);
    });

    const lightMat = new THREE.MeshStandardMaterial({
      color: '#e0f2fe',
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 1.4,
      roughness: 0.1,
    });
    [-0.36, 0.36].forEach((z) => {
      const cluster = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.06, 0.14, 0.02, 2), lightMat);
      cluster.position.set(0.92, 0.44, z);
      body.add(cluster);
    });

    wheels.push(addWheel(body, 0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, 0.62, 0.24, -0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, -0.5, 0.24, 0.17, secondary));

    addBibPlate(body, bibNum, primary, 0.04, 0.38, 0.5, 0.42, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.35 };
  }

  if (archetype === 'vintage_racer') {
    const torpedo = new THREE.Mesh(getCylGeo(0.3, 0.16, 1.95, 28), makeCarPaintMat(primary));
    torpedo.rotation.z = -Math.PI * 0.5;
    torpedo.position.y = 0.46;
    body.add(torpedo);

    const brassGrill = new THREE.Mesh(getCylGeo(0.26, 0.26, 0.14, 28), makeGoldMat('#fbbf24'));
    brassGrill.rotation.z = Math.PI * 0.5;
    brassGrill.position.set(0.92, 0.46, 0);
    const mascot = new THREE.Mesh(getSphereGeo(0.045, 12, 10), makeGoldMat('#fbbf24'));
    mascot.position.set(0.96, 0.74, 0);
    body.add(brassGrill, mascot);

    const pipeMat = makeMat('#b45309', 0.32, 0.75);
    const manifold = new THREE.Mesh(getCylGeo(0.04, 0.04, 1.35, 16), pipeMat);
    manifold.rotation.z = -Math.PI * 0.5;
    manifold.position.set(-0.15, 0.42, 0.34);
    body.add(manifold);

    addDriver(0, 0.82, '#78350f', '#1e293b');

    const screen = new THREE.Mesh(
      getRoundedBoxGeo(0.04, 0.14, 0.28, 0.02, 2),
      makeMat('#e0f2fe', 0.05, 0.1, { transparent: true, opacity: 0.75 })
    );
    screen.position.set(0.24, 0.82, 0);
    screen.rotation.z = -0.35;
    body.add(screen);

    wheels.push(addWheel(body, 0.65, 0.3, 0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, 0.65, 0.3, -0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, 0.5, 0.34, 0.12, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, -0.5, 0.34, 0.12, '#fbbf24'));

    addBibPlate(body, bibNum, primary, 0.16, 0.48, 0.33, 0.36, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.5 };
  }

  if (archetype === 'delivery_van') {
    // Amazon-inspired Prime Delivery Van with distinct fleet accents & VISIBLE HUMAN DRIVER
    const bodyTones = ['#1e3a5f', '#172554', '#254d7e', '#1e293b', '#0f4c81', '#2b4f7a'];
    const vanHex = pick(bodyTones, v);
    const cargo = new THREE.Mesh(getRoundedBoxGeo(1.36, 0.94, 0.94, 0.08, 3), makeCarPaintMat(vanHex));
    cargo.position.set(-0.24, 0.72, 0);
    body.add(cargo);

    // Lower cab chassis + clear panoramic windshield with human courier seated inside
    const cabLower = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.4, 0.9, 0.07, 3), makeCarPaintMat(vanHex));
    cabLower.position.set(0.7, 0.42, 0);
    const cabRoof = new THREE.Mesh(getRoundedBoxGeo(0.54, 0.14, 0.88, 0.05, 2), makeCarPaintMat(vanHex));
    cabRoof.position.set(0.62, 1.02, 0);
    body.add(cabLower, cabRoof);

    // Visible human courier driver wearing blue vest/cap
    addDriver(0.58, 0.72, '#1d4ed8', '#38bdf8', true);

    const wind = new THREE.Mesh(
      getRoundedBoxGeo(0.08, 0.36, 0.82, 0.03, 2),
      makeMat('#bae6fd', 0.05, 0.1, { transparent: true, opacity: 0.38, clearcoat: 1.0 })
    );
    wind.position.set(0.92, 0.78, 0);
    wind.rotation.z = -0.14;
    body.add(wind);

    // Amber-orange signature smile/stripe livery + side mirrors + headlights
    const band = new THREE.Mesh(getRoundedBoxGeo(1.38, 0.16, 0.96, 0.03, 2), makeCarPaintMat('#ff9900'));
    band.position.set(-0.24, 0.68, 0);
    const accentStripe = new THREE.Mesh(getRoundedBoxGeo(1.38, 0.05, 0.965, 0.01, 2), makeCarPaintMat(primary));
    accentStripe.position.set(-0.24, 0.56, 0);
    body.add(band, accentStripe);

    [-0.5, 0.5].forEach((z) => {
      const mirror = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.12, 0.06, 0.02, 2), makeChromeMat());
      mirror.position.set(0.78, 0.74, z);
      const lamp = new THREE.Mesh(
        getSphereGeo(0.06, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.1 })
      );
      lamp.position.set(1.04, 0.44, z * 0.68);
      lamp.scale.set(0.4, 1, 1);
      body.add(mirror, lamp);
    });

    wheels.push(addWheel(body, 0.64, 0.24, 0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, 0.64, 0.24, -0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, -0.54, 0.24, 0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, -0.54, 0.24, -0.49, 0.24, 0.15, '#e2e8f0'));

    addBibPlate(body, bibNum, '#ff9900', -0.24, 0.72, 0.5, 0.44, 0.28);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'food_car') {
    // Uber Eats-style compact urban delivery car (NOT a van, NOT a motorcycle) with VISIBLE HUMAN DRIVER
    const bodyColors = ['#111827', '#1f2937', '#f8fafc', '#064e3b', '#334155', '#0f172a'];
    const carHex = pick(bodyColors, v);

    const car = new THREE.Mesh(getRoundedBoxGeo(1.76, 0.44, 0.88, 0.07, 3), makeCarPaintMat(carHex));
    car.position.y = 0.44;
    body.add(car);

    const roof = new THREE.Mesh(getRoundedBoxGeo(0.76, 0.12, 0.76, 0.04, 2), makeCarPaintMat('#06c167'));
    roof.position.set(-0.08, 0.96, 0);
    body.add(roof);

    // Visible human driver inside compact hatchback
    addDriver(0.08, 0.72, '#06c167', '#18181b', true);

    // Clear wraparound glass windows
    const glass = new THREE.Mesh(
      getRoundedBoxGeo(0.86, 0.3, 0.78, 0.04, 2),
      makeMat('#bae6fd', 0.04, 0.1, { transparent: true, opacity: 0.34, clearcoat: 1.0 })
    );
    glass.position.set(-0.06, 0.78, 0);
    body.add(glass);

    // Signature green insulated food-delivery roof sign/pod
    const hotBox = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.3, 0.52, 0.05, 3), makeCarPaintMat('#06c167'));
    hotBox.position.set(-0.08, 1.16, 0);
    const hotStripe = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.07, 0.54, 0.02, 2), makeCarPaintMat(primary));
    hotStripe.position.set(-0.08, 1.16, 0);
    body.add(hotBox, hotStripe);

    // Headlights & taillights
    [-0.3, 0.3].forEach((z) => {
      const hLamp = new THREE.Mesh(
        getSphereGeo(0.06, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde047', emissiveIntensity: 1.2 })
      );
      hLamp.position.set(0.88, 0.48, z);
      hLamp.scale.set(0.4, 1, 1);
      const tLamp = new THREE.Mesh(
        getSphereGeo(0.055, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 1.1 })
      );
      tLamp.position.set(-0.88, 0.48, z);
      tLamp.scale.set(0.4, 1, 1);
      body.add(hLamp, tLamp);
    });

    wheels.push(addWheel(body, 0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, 0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));

    addBibPlate(body, bibNum, '#06c167', 0, 0.46, 0.47, 0.4, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.75 };
  }

  if (archetype === 'ice_cream_van') {
    const basePastels = ['#fff8fa', '#f0f9ff', '#fefce8', '#f5f3ff', '#ecfdf5', '#fff1f2'];
    const stripeColors = ['#ff70a6', '#38bdf8', '#fbbf24', '#c084fc', '#34d399', '#fb7185'];
    const swirlFlavors = ['#70d6ff', '#f472b6', '#a7f3d0', '#fde047', '#ddd6fe', '#fed7aa'];
    const stripeHex = pick(stripeColors, v);

    const van = new THREE.Mesh(getRoundedBoxGeo(1.8, 0.86, 0.9, 0.08, 3), makeCarPaintMat(pick(basePastels, v)));
    van.position.y = 0.66;
    body.add(van);

    const stripe = new THREE.Mesh(getRoundedBoxGeo(1.82, 0.22, 0.92, 0.04, 2), makeCarPaintMat(stripeHex));
    stripe.position.y = 0.52;
    body.add(stripe);

    // Serving window & striped awning
    const win = new THREE.Mesh(getRoundedBoxGeo(0.76, 0.34, 0.06, 0.02, 2), makeMat('#bae6fd', 0.1, 0.1));
    win.position.set(-0.08, 0.78, 0.45);
    const awning = new THREE.Mesh(getRoundedBoxGeo(0.84, 0.08, 0.24, 0.02, 2), makeCarPaintMat(stripeHex));
    awning.position.set(-0.08, 0.96, 0.54);
    awning.rotation.x = 0.25;
    body.add(win, awning);

    // Giant swirl ice cream cone roof mascot
    const cone = new THREE.Mesh(getConeGeo(0.2, 0.44, 16), makeMat('#e09f4c', 0.65, 0));
    cone.rotation.x = Math.PI;
    cone.position.set(-0.15, 1.32, 0);
    const swirl = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeMat(pick(swirlFlavors, v), 0.25, 0.05));
    swirl.position.set(-0.15, 1.58, 0);
    const cherry = new THREE.Mesh(getSphereGeo(0.08, 14, 12), makeCarPaintMat('#ef4444'));
    cherry.position.set(-0.15, 1.82, 0);
    body.add(cone, swirl, cherry);

    wheels.push(addWheel(body, 0.58, 0.23, 0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, 0.58, 0.23, -0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, -0.58, 0.23, 0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, -0.58, 0.23, -0.48, 0.23, 0.14, stripeHex));

    addBibPlate(body, bibNum, primary, -0.1, 0.7, 0.48, 0.42, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.05 };
  }

  if (archetype === 'go_kart') {
    const pan = new THREE.Mesh(getRoundedBoxGeo(1.52, 0.14, 0.78, 0.04, 2), makeCarPaintMat(primary));
    pan.position.y = 0.22;
    body.add(pan);

    const nose = new THREE.Mesh(getRoundedBoxGeo(0.38, 0.24, 0.44, 0.04, 2), makeCarPaintMat(secondary));
    nose.position.set(0.62, 0.34, 0);
    body.add(nose);

    [-0.38, 0.38].forEach((z) => {
      const pod = new THREE.Mesh(getRoundedBoxGeo(0.82, 0.16, 0.18, 0.03, 2), makeCarPaintMat(primary));
      pod.position.set(-0.06, 0.25, z);
      body.add(pod);
    });

    const seat = new THREE.Mesh(getRoundedBoxGeo(0.34, 0.46, 0.36, 0.04, 2), makeMat('#18181b', 0.6, 0.1));
    seat.position.set(-0.18, 0.46, 0);
    const wheelCol = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.32, 12), makeChromeMat());
    wheelCol.position.set(0.24, 0.42, 0);
    wheelCol.rotation.z = -0.55;
    const steeringWheel = new THREE.Mesh(getTorusGeo(0.12, 0.02, 10, 20), makeMat('#18181b', 0.4, 0.2));
    steeringWheel.position.set(0.15, 0.54, 0);
    steeringWheel.rotation.y = Math.PI * 0.5;
    body.add(seat, wheelCol, steeringWheel);

    addDriver(-0.1, 0.62, primary, secondary);

    wheels.push(addWheel(body, 0.52, 0.18, 0.46, 0.18, 0.15));
    wheels.push(addWheel(body, 0.52, 0.18, -0.46, 0.18, 0.15));
    wheels.push(addWheel(body, -0.52, 0.2, 0.48, 0.2, 0.18));
    wheels.push(addWheel(body, -0.52, 0.2, -0.48, 0.2, 0.18));

    addBibPlate(body, bibNum, primary, -0.04, 0.26, 0.42, 0.36, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.4 };
  }

  if (archetype === 'tractor') {
    const hood = new THREE.Mesh(getRoundedBoxGeo(1.15, 0.52, 0.68, 0.06, 3), makeCarPaintMat('#1f9d3a'));
    hood.position.set(0.3, 0.66, 0);
    body.add(hood);

    const cab = new THREE.Mesh(getRoundedBoxGeo(0.72, 0.68, 0.78, 0.06, 3), makeCarPaintMat('#177a2d'));
    cab.position.set(-0.38, 1.08, 0);
    body.add(cab);

    const stack = new THREE.Mesh(getCylGeo(0.05, 0.06, 0.58, 16), makeChromeMat());
    stack.position.set(0.62, 1.14, 0.2);
    const rainCap = new THREE.Mesh(getCylGeo(0.065, 0.065, 0.02, 12), makeChromeMat());
    rainCap.position.set(0.62, 1.44, 0.2);
    rainCap.rotation.z = 0.35;
    body.add(stack, rainCap);

    wheels.push(addWheel(body, 0.6, 0.24, 0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, 0.6, 0.24, -0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, 0.52, 0.46, 0.28, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, -0.52, 0.46, 0.28, '#ffd400'));

    addBibPlate(body, bibNum, primary, 0.18, 0.66, 0.38, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'bicycle') {
    const topTube = new THREE.Mesh(getCylGeo(0.03, 0.03, 0.88, 14), makeCarPaintMat(primary));
    topTube.rotation.z = Math.PI * 0.5;
    topTube.position.set(0, 0.62, 0);
    const downTube = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.82, 14), makeCarPaintMat(primary));
    downTube.rotation.z = 0.52;
    downTube.position.set(0.08, 0.44, 0);
    const seatTube = new THREE.Mesh(getCylGeo(0.03, 0.03, 0.72, 14), makeCarPaintMat(primary));
    seatTube.rotation.z = -0.32;
    seatTube.position.set(-0.28, 0.48, 0);
    body.add(topTube, downTube, seatTube);

    const stem = new THREE.Mesh(getCylGeo(0.025, 0.025, 0.28, 12), makeChromeMat());
    stem.position.set(0.42, 0.74, 0);
    const bar = new THREE.Mesh(getCylGeo(0.025, 0.025, 0.54, 16), makeMat('#18181b', 0.4, 0.1));
    bar.rotation.x = Math.PI * 0.5;
    bar.position.set(0.42, 0.86, 0);
    body.add(stem, bar);

    addDriver(-0.1, 1.12, primary, secondary);

    wheels.push(addWheel(body, 0.58, 0.34, 0, 0.34, 0.08, '#e2e8f0'));
    wheels.push(addWheel(body, -0.58, 0.34, 0, 0.34, 0.08, '#e2e8f0'));

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.14, 0.34, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.7 };
  }

  if (archetype === 'skateboard') {
    const deck = new THREE.Mesh(getRoundedBoxGeo(1.46, 0.07, 0.44, 0.03, 2), makeCarPaintMat(primary));
    deck.position.y = 0.22;
    body.add(deck);

    const grip = new THREE.Mesh(getRoundedBoxGeo(1.44, 0.02, 0.42, 0.02, 2), makeMat('#18181b', 0.95, 0.05));
    grip.position.y = 0.26;
    body.add(grip);

    [-0.44, 0.44].forEach((xOff) => {
      const truck = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.38, 14), makeChromeMat());
      truck.rotation.x = Math.PI * 0.5;
      truck.position.set(xOff, 0.15, 0);
      body.add(truck);
    });

    const riderBody = new THREE.Mesh(getCylGeo(0.18, 0.24, 0.48, 20), makeMat(secondary, 0.65, 0.05));
    riderBody.position.set(0, 0.62, 0);
    body.add(riderBody);

    const riderHead = new THREE.Mesh(getSphereGeo(0.22, 24, 18), makeMat('#f8cbb0', 0.55, 0));
    riderHead.position.set(0.05, 1.02, 0);
    head.add(riderHead);
    const snapback = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.14, 0.26, 0.05, 2), makeCarPaintMat(primary));
    snapback.position.set(0.05, 1.15, 0);
    head.add(snapback);

    addEyePair(head, 0.22, 1.04, 0.09, 0.055);
    wheels.push(addWheel(body, 0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, 0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, -0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, -0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6'));

    addBibPlate(body, bibNum, primary, 0, 0.64, 0.24, 0.32, 0.2);
    return { root, body, head, wheels, labelAnchorY: 1.75 };
  }

  if (archetype === 'shopping_cart') {
    const basket = new THREE.Mesh(getRoundedBoxGeo(1.12, 0.6, 0.76, 0.04, 2), makeChromeMat());
    basket.position.set(0.08, 0.72, 0);
    body.add(basket);

    const handleBar = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.8, 14), makeCarPaintMat(primary));
    handleBar.rotation.x = Math.PI * 0.5;
    handleBar.position.set(-0.58, 1.12, 0);
    body.add(handleBar);

    const melon = new THREE.Mesh(getSphereGeo(0.2, 20, 16), makeMat('#16a34a', 0.45, 0.05));
    melon.position.set(0.26, 1.06, 0.14);
    const cereal = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.38, 0.18, 0.02, 2), makeMat('#f59e0b', 0.5, 0.05));
    cereal.position.set(-0.06, 1.1, -0.14);
    body.add(melon, cereal);

    wheels.push(addWheel(body, 0.46, 0.14, 0.34, 0.14, 0.08));
    wheels.push(addWheel(body, 0.46, 0.14, -0.34, 0.14, 0.08));
    wheels.push(addWheel(body, -0.46, 0.14, 0.34, 0.14, 0.08));
    wheels.push(addWheel(body, -0.46, 0.14, -0.34, 0.14, 0.08));

    addBibPlate(body, bibNum, primary, 0.08, 0.72, 0.4, 0.36, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.7 };
  }

  // 'lawn_mower'
  const deck = new THREE.Mesh(getRoundedBoxGeo(1.48, 0.36, 0.86, 0.06, 3), makeCarPaintMat('#d91e28'));
  deck.position.y = 0.42;
  body.add(deck);

  const engineBlock = new THREE.Mesh(getCylGeo(0.24, 0.26, 0.34, 20), makeMat('#1e293b', 0.4, 0.7));
  engineBlock.position.set(0.18, 0.72, 0);
  body.add(engineBlock);

  const bag = new THREE.Mesh(getRoundedBoxGeo(0.52, 0.38, 0.72, 0.05, 2), makeMat('#0f172a', 0.85, 0.02));
  bag.position.set(-0.76, 0.62, 0);
  body.add(bag);

  addDriver(-0.08, 0.94, primary, '#facc15');

  wheels.push(addWheel(body, 0.5, 0.2, 0.46, 0.2, 0.13));
  wheels.push(addWheel(body, 0.5, 0.2, -0.46, 0.2, 0.13));
  wheels.push(addWheel(body, -0.44, 0.28, 0.48, 0.28, 0.18));
  wheels.push(addWheel(body, -0.44, 0.28, -0.48, 0.28, 0.18));

  addBibPlate(body, bibNum, primary, 0.14, 0.44, 0.45, 0.38, 0.24);
  return { root, body, head, wheels, labelAnchorY: 1.6 };
}
