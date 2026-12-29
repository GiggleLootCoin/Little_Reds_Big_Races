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

export function buildVehicleRacer(
  archetype:
    | 'monster_truck'
    | 'classic_car'
    | 'sports_car'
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

  const addDriver = (x: number, y: number, helmetColor: string, torsoColor: string) => {
    const torso = new THREE.Mesh(getCylGeo(0.15, 0.18, 0.32, 24), makeMat(torsoColor, 0.55, 0.05));
    torso.position.set(x, y - 0.16, 0);
    head.add(torso);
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
    // 1. Sculpted High-Clearance Chassis with Beveled Contours
    const chassis = new THREE.Mesh(
      getRoundedBoxGeo(1.82, 0.44, 0.96, 0.06, 3),
      makeCarPaintMat(primary)
    );
    chassis.position.y = 0.94;
    body.add(chassis);

    // Sculpted Pickup Cab with Angled Windscreen
    const cab = new THREE.Mesh(
      getRoundedBoxGeo(0.86, 0.46, 0.86, 0.06, 3),
      makeCarPaintMat(primary)
    );
    cab.position.set(-0.06, 1.36, 0);
    body.add(cab);

    // Panoramic Tinted Glass Windows
    const glass = new THREE.Mesh(
      getRoundedBoxGeo(0.88, 0.34, 0.8, 0.04, 2),
      makeMat('#0f172a', 0.04, 0.2, { clearcoat: 1.0, reflectivity: 0.95 })
    );
    glass.position.set(-0.04, 1.38, 0);
    body.add(glass);

    // Heavy-duty Tubular Roll Cage in Bed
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

    // Twin High-Mounted Chrome Vertical Exhaust Stacks with Flapper Caps
    [-0.34, 0.34].forEach((zOff) => {
      const stack = new THREE.Mesh(getCylGeo(0.045, 0.05, 0.65, 18), makeChromeMat());
      stack.position.set(-0.46, 1.48, zOff);
      const cap = new THREE.Mesh(getCylGeo(0.055, 0.055, 0.04, 14), makeChromeMat());
      cap.position.set(-0.46, 1.82, zOff);
      cap.rotation.z = 0.25;
      body.add(stack, cap);
    });

    // Front Chrome Bull-Bar & Winch
    const bullBar = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.28, 0.92, 0.03, 2), makeChromeMat());
    bullBar.position.set(0.98, 0.92, 0);
    body.add(bullBar);

    // Roof LED Light-Bar with 4 Chrome Pods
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

    // Front Headlights with Lens Glass
    [-0.34, 0.34].forEach((z) => {
      const hLamp = new THREE.Mesh(getSphereGeo(0.09, 16, 14), lightMat);
      hLamp.position.set(0.92, 0.98, z);
      hLamp.scale.set(0.45, 1, 1);
      body.add(hLamp);
    });

    // Huge Heavy-Duty Mud Tires on Alloy Wheels
    wheels.push(addWheel(body, 0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, 0.66, 0.48, -0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, -0.68, 0.48, 0.36, secondary));

    addBibPlate(body, bibNum, primary, -0.06, 0.98, 0.52, 0.44, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.1 };
  }

  if (archetype === 'classic_car') {
    // 1950s Streamlined Cruiser with Tailfins & Chrome Spear
    const hull = new THREE.Mesh(
      getRoundedBoxGeo(1.94, 0.38, 0.92, 0.08, 3),
      makeCarPaintMat(primary)
    );
    hull.position.y = 0.46;
    body.add(hull);

    // Cream / Ivory Two-Tone Hardtop Roof
    const roof = new THREE.Mesh(
      getRoundedBoxGeo(0.92, 0.32, 0.76, 0.06, 3),
      makeCarPaintMat('#fff9f0')
    );
    roof.position.set(-0.12, 0.8, 0);
    body.add(roof);

    // Wrap-Around Tinted Windscreen
    const wind = new THREE.Mesh(
      getRoundedBoxGeo(0.95, 0.26, 0.72, 0.05, 2),
      makeMat('#1e293b', 0.05, 0.2, { clearcoat: 1.0 })
    );
    wind.position.set(-0.1, 0.8, 0);
    body.add(wind);

    // Chrome Torpedo Tailfins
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

    // Massive Chrome Wrap-Around Bumpers & Grille
    const frontBumper = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.16, 0.98, 0.04, 2), makeChromeMat());
    frontBumper.position.set(1.0, 0.38, 0);
    const rearBumper = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.16, 0.98, 0.04, 2), makeChromeMat());
    rearBumper.position.set(-1.0, 0.38, 0);
    body.add(frontBumper, rearBumper);

    // Chrome Side Spear Trim
    [-0.48, 0.48].forEach((z) => {
      const spear = new THREE.Mesh(getRoundedBoxGeo(1.68, 0.04, 0.02, 0.01, 2), makeChromeMat());
      spear.position.set(0, 0.46, z);
      body.add(spear);
    });

    // Dual Round Headlights with Chrome Bezels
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

    // Whitewall Classic Wheels
    wheels.push(addWheel(body, 0.58, 0.24, 0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, 0.58, 0.24, -0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, -0.58, 0.24, 0.49, 0.24, 0.15, '#fff9f0'));
    wheels.push(addWheel(body, -0.58, 0.24, -0.49, 0.24, 0.15, '#fff9f0'));

    addBibPlate(body, bibNum, primary, 0.02, 0.48, 0.49, 0.4, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.45 };
  }

  if (archetype === 'sports_car') {
    // Low-Slung GT Aerodynamic Wedge Body with Splitters & Diffusers
    const chassis = new THREE.Mesh(
      getRoundedBoxGeo(1.98, 0.32, 0.94, 0.06, 3),
      makeCarPaintMat(primary)
    );
    chassis.position.y = 0.36;
    body.add(chassis);

    // Front Carbon Fiber Splitter
    const splitter = new THREE.Mesh(
      getRoundedBoxGeo(0.24, 0.03, 0.98, 0.01, 2),
      makeMat('#1e293b', 0.3, 0.5)
    );
    splitter.position.set(1.02, 0.22, 0);
    body.add(splitter);

    // Sleek Aerodynamic Bubble Canopy Cockpit
    const canopy = new THREE.Mesh(
      getRoundedBoxGeo(0.92, 0.28, 0.76, 0.07, 3),
      makeMat('#0b1120', 0.04, 0.3, { clearcoat: 1.0 })
    );
    canopy.position.set(-0.06, 0.62, 0);
    body.add(canopy);

    // High-Downforce GT Rear Wing with Dual Carbon Stanchions
    const wing = new THREE.Mesh(
      getRoundedBoxGeo(0.28, 0.04, 1.02, 0.01, 2),
      makeMat('#0f172a', 0.25, 0.6)
    );
    wing.position.set(-0.88, 0.82, 0);
    const stanL = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.24, 10), makeMat('#0f172a', 0.3, 0.6));
    stanL.position.set(-0.86, 0.68, 0.34);
    const stanR = stanL.clone();
    stanR.position.z = -0.34;
    body.add(wing, stanL, stanR);

    // Dual Quad Chrome Exhaust Tips
    [-0.24, -0.16, 0.16, 0.24].forEach((z) => {
      const tip = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.12, 16), makeChromeMat());
      tip.rotation.z = Math.PI * 0.5;
      tip.position.set(-1.02, 0.28, z);
      body.add(tip);
    });

    // Sleek Headlight Clusters with LED Daytime Running Strips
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

    // Low-Profile High-Performance Alloy Wheels with Spoke Rims
    wheels.push(addWheel(body, 0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, 0.62, 0.24, -0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, -0.5, 0.24, 0.17, secondary));

    addBibPlate(body, bibNum, primary, 0.04, 0.38, 0.5, 0.42, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.35 };
  }

  if (archetype === 'vintage_racer') {
    // Torpedo Streamlined Fuselage with Louvred Air Vents & Rivets
    const torpedo = new THREE.Mesh(getCylGeo(0.3, 0.16, 1.95, 28), makeCarPaintMat(primary));
    torpedo.rotation.z = -Math.PI * 0.5;
    torpedo.position.y = 0.46;
    body.add(torpedo);

    // Polished Brass Radiator Grille with Vintage Mascot
    const brassGrill = new THREE.Mesh(getCylGeo(0.26, 0.26, 0.14, 28), makeGoldMat('#fbbf24'));
    brassGrill.rotation.z = Math.PI * 0.5;
    brassGrill.position.set(0.92, 0.46, 0);
    const mascot = new THREE.Mesh(getSphereGeo(0.045, 12, 10), makeGoldMat('#fbbf24'));
    mascot.position.set(0.96, 0.74, 0);
    body.add(brassGrill, mascot);

    // External Copper Exhaust Manifold Wrapping Down the Side
    const pipeMat = makeMat('#b45309', 0.32, 0.75);
    const manifold = new THREE.Mesh(getCylGeo(0.04, 0.04, 1.35, 16), pipeMat);
    manifold.rotation.z = -Math.PI * 0.5;
    manifold.position.set(-0.15, 0.42, 0.34);
    body.add(manifold);

    // Vintage Goggled Driver with Leather Helmet
    addDriver(0, 0.82, '#78350f', '#1e293b');

    // Aero Windscreen Screen
    const screen = new THREE.Mesh(
      getRoundedBoxGeo(0.04, 0.14, 0.28, 0.02, 2),
      makeMat('#e0f2fe', 0.05, 0.1, { transparent: true, opacity: 0.75 })
    );
    screen.position.set(0.24, 0.82, 0);
    screen.rotation.z = -0.35;
    body.add(screen);

    // Wire-Spoke Racing Wheels with Brass Knock-Off Hubs
    wheels.push(addWheel(body, 0.65, 0.3, 0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, 0.65, 0.3, -0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, 0.5, 0.34, 0.12, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, -0.5, 0.34, 0.12, '#fbbf24'));

    addBibPlate(body, bibNum, primary, 0.16, 0.48, 0.33, 0.36, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.5 };
  }

  if (archetype === 'delivery_van') {
    // Sculpted Express Delivery Van with Rounded Aerodynamics
    const cargo = new THREE.Mesh(
      getRoundedBoxGeo(1.32, 0.92, 0.94, 0.08, 3),
      makeCarPaintMat('#1e3a5f')
    );
    cargo.position.set(-0.24, 0.72, 0);
    body.add(cargo);

    const cab = new THREE.Mesh(
      getRoundedBoxGeo(0.64, 0.68, 0.9, 0.08, 3),
      makeCarPaintMat('#254d7e')
    );
    cab.position.set(0.7, 0.58, 0);
    body.add(cab);

    // Curved Panoramic Windshield
    const wind = new THREE.Mesh(
      getRoundedBoxGeo(0.1, 0.3, 0.8, 0.04, 2),
      makeMat('#0f172a', 0.05, 0.3, { clearcoat: 1.0 })
    );
    wind.position.set(0.98, 0.72, 0);
    body.add(wind);

    // Aerodynamic Side Mirrors
    [-0.5, 0.5].forEach((z) => {
      const mirror = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.12, 0.06, 0.02, 2), makeChromeMat());
      mirror.position.set(0.74, 0.72, z);
      body.add(mirror);
    });

    // High-Gloss Express Orange Swoosh Livery
    const band = new THREE.Mesh(
      getRoundedBoxGeo(1.34, 0.18, 0.96, 0.03, 2),
      makeCarPaintMat('#ff9900')
    );
    band.position.set(-0.24, 0.72, 0);
    body.add(band);

    wheels.push(addWheel(body, 0.64, 0.24, 0.49, 0.24, 0.15));
    wheels.push(addWheel(body, 0.64, 0.24, -0.49, 0.24, 0.15));
    wheels.push(addWheel(body, -0.54, 0.24, 0.49, 0.24, 0.15));
    wheels.push(addWheel(body, -0.54, 0.24, -0.49, 0.24, 0.15));

    addBibPlate(body, bibNum, '#ff9900', -0.24, 0.72, 0.5, 0.44, 0.28);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'food_car') {
    // Sleek Hot-Meal Courier Hatch with Aerodynamic Lines
    const car = new THREE.Mesh(
      getRoundedBoxGeo(1.74, 0.46, 0.88, 0.07, 3),
      makeCarPaintMat('#111827')
    );
    car.position.y = 0.44;
    body.add(car);

    const roof = new THREE.Mesh(
      getRoundedBoxGeo(0.88, 0.34, 0.76, 0.06, 3),
      makeCarPaintMat('#06c167')
    );
    roof.position.set(-0.08, 0.82, 0);
    body.add(roof);

    // Insulated Hot Delivery Pod Mounted on Roof Rack
    const hotBox = new THREE.Mesh(
      getRoundedBoxGeo(0.46, 0.38, 0.5, 0.05, 3),
      makeCarPaintMat('#06c167')
    );
    hotBox.position.set(-0.08, 1.16, 0);
    body.add(hotBox);

    wheels.push(addWheel(body, 0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, 0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));

    addBibPlate(body, bibNum, '#06c167', 0, 0.46, 0.47, 0.4, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.75 };
  }

  if (archetype === 'ice_cream_van') {
    // Delightful Sculpted Ice Cream Van with High-Gloss Shimmer
    const van = new THREE.Mesh(
      getRoundedBoxGeo(1.8, 0.86, 0.9, 0.08, 3),
      makeCarPaintMat('#fff8fa')
    );
    van.position.y = 0.66;
    body.add(van);

    const stripe = new THREE.Mesh(
      getRoundedBoxGeo(1.82, 0.22, 0.92, 0.04, 2),
      makeCarPaintMat('#ff70a6')
    );
    stripe.position.y = 0.52;
    body.add(stripe);

    // 3D Giant Swirl Ice Cream Cone Roof Mascot
    const cone = new THREE.Mesh(getConeGeo(0.2, 0.44, 16), makeMat('#e09f4c', 0.65, 0));
    cone.rotation.x = Math.PI;
    cone.position.set(-0.15, 1.32, 0);
    const swirl = new THREE.Mesh(getSphereGeo(0.24, 24, 18), makeMat('#70d6ff', 0.25, 0.05));
    swirl.position.set(-0.15, 1.58, 0);
    const cherry = new THREE.Mesh(getSphereGeo(0.08, 14, 12), makeCarPaintMat('#ef4444'));
    cherry.position.set(-0.15, 1.82, 0);
    body.add(cone, swirl, cherry);

    wheels.push(addWheel(body, 0.58, 0.23, 0.48, 0.23, 0.14, '#ff70a6'));
    wheels.push(addWheel(body, 0.58, 0.23, -0.48, 0.23, 0.14, '#ff70a6'));
    wheels.push(addWheel(body, -0.58, 0.23, 0.48, 0.23, 0.14, '#ff70a6'));
    wheels.push(addWheel(body, -0.58, 0.23, -0.48, 0.23, 0.14, '#ff70a6'));

    addBibPlate(body, bibNum, primary, -0.1, 0.7, 0.48, 0.42, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.05 };
  }

  if (archetype === 'go_kart') {
    // Professional Apex Go-Kart with Tubular Steel Frame & Side Pods
    const pan = new THREE.Mesh(
      getRoundedBoxGeo(1.52, 0.14, 0.78, 0.04, 2),
      makeCarPaintMat(primary)
    );
    pan.position.y = 0.22;
    body.add(pan);

    // Nassau Front Panel
    const nose = new THREE.Mesh(
      getRoundedBoxGeo(0.38, 0.24, 0.44, 0.04, 2),
      makeCarPaintMat(secondary)
    );
    nose.position.set(0.62, 0.34, 0);
    body.add(nose);

    // Left and Right Aerodynamic Side Pods
    [-0.38, 0.38].forEach((z) => {
      const pod = new THREE.Mesh(getRoundedBoxGeo(0.82, 0.16, 0.18, 0.03, 2), makeCarPaintMat(primary));
      pod.position.set(-0.06, 0.25, z);
      body.add(pod);
    });

    // Real Bucket Seat & Steering Wheel with Telemetry Display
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
    // Heavy Agricultural Farm Tractor with Sculpted Hood & Deep Lug Tires
    const hood = new THREE.Mesh(
      getRoundedBoxGeo(1.15, 0.52, 0.68, 0.06, 3),
      makeCarPaintMat('#1f9d3a')
    );
    hood.position.set(0.3, 0.66, 0);
    body.add(hood);

    const cab = new THREE.Mesh(
      getRoundedBoxGeo(0.72, 0.68, 0.78, 0.06, 3),
      makeCarPaintMat('#177a2d')
    );
    cab.position.set(-0.38, 1.08, 0);
    body.add(cab);

    // Tall Curved Exhaust Chimney with Rain-Cap
    const stack = new THREE.Mesh(getCylGeo(0.05, 0.06, 0.58, 16), makeChromeMat());
    stack.position.set(0.62, 1.14, 0.2);
    const rainCap = new THREE.Mesh(getCylGeo(0.065, 0.065, 0.02, 12), makeChromeMat());
    rainCap.position.set(0.62, 1.44, 0.2);
    rainCap.rotation.z = 0.35;
    body.add(stack, rainCap);

    // Front Steer Wheels & Huge Lugged Rear Wheels
    wheels.push(addWheel(body, 0.6, 0.24, 0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, 0.6, 0.24, -0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, 0.52, 0.46, 0.28, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, -0.52, 0.46, 0.28, '#ffd400'));

    addBibPlate(body, bibNum, primary, 0.18, 0.66, 0.38, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'bicycle') {
    // Diamond Tube Bicycle Frame with Wrapped Drop Handlebars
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

    // Handlebars with Wrapped Tape & Stem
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
    // 7-Ply Laminated Maple Concave Skateboard Deck with Kicktails
    const deck = new THREE.Mesh(
      getRoundedBoxGeo(1.46, 0.07, 0.44, 0.03, 2),
      makeCarPaintMat(primary)
    );
    deck.position.y = 0.22;
    body.add(deck);

    // Griptape Top Surface
    const grip = new THREE.Mesh(
      getRoundedBoxGeo(1.44, 0.02, 0.42, 0.02, 2),
      makeMat('#18181b', 0.95, 0.05)
    );
    grip.position.y = 0.26;
    body.add(grip);

    // Polished Aluminum Trucks with Bushings
    [-0.44, 0.44].forEach((xOff) => {
      const truck = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.38, 14), makeChromeMat());
      truck.rotation.x = Math.PI * 0.5;
      truck.position.set(xOff, 0.15, 0);
      body.add(truck);
    });

    // Expressive Skater Crouched on Deck
    const riderBody = new THREE.Mesh(getCylGeo(0.18, 0.24, 0.48, 20), makeMat(secondary, 0.65, 0.05));
    riderBody.position.set(0, 0.62, 0);
    body.add(riderBody);

    const riderHead = new THREE.Mesh(getSphereGeo(0.22, 24, 18), makeMat('#f8cbb0', 0.55, 0));
    riderHead.position.set(0.05, 1.02, 0);
    head.add(riderHead);
    const snapback = new THREE.Mesh(
      getRoundedBoxGeo(0.24, 0.14, 0.26, 0.05, 2),
      makeCarPaintMat(primary)
    );
    snapback.position.set(0.05, 1.15, 0);
    head.add(snapback);

    addEyePair(head, 0.22, 1.04, 0.09, 0.055);
    addWheel(body, 0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6');
    addWheel(body, 0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6');
    addWheel(body, -0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6');
    addWheel(body, -0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6');

    addBibPlate(body, bibNum, primary, 0, 0.64, 0.24, 0.32, 0.2);
    return { root, body, head, wheels, labelAnchorY: 1.75 };
  }

  if (archetype === 'shopping_cart') {
    // Chrome Wireframe Basket Shopping Cart with Groceries
    const basket = new THREE.Mesh(
      getRoundedBoxGeo(1.12, 0.6, 0.76, 0.04, 2),
      makeChromeMat()
    );
    basket.position.set(0.08, 0.72, 0);
    body.add(basket);

    // Push Handle with Plastic Grip
    const handleBar = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.8, 14), makeCarPaintMat(primary));
    handleBar.rotation.x = Math.PI * 0.5;
    handleBar.position.set(-0.58, 1.12, 0);
    body.add(handleBar);

    // Fun Groceries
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

  // 'lawn_mower' - Turbo Gas Lawn Mower
  const deck = new THREE.Mesh(
    getRoundedBoxGeo(1.48, 0.36, 0.86, 0.06, 3),
    makeCarPaintMat('#d91e28')
  );
  deck.position.y = 0.42;
  body.add(deck);

  // Engine Cowling with Chrome Pull-Start Hub
  const engineBlock = new THREE.Mesh(getCylGeo(0.24, 0.26, 0.34, 20), makeMat('#1e293b', 0.4, 0.7));
  engineBlock.position.set(0.18, 0.72, 0);
  body.add(engineBlock);

  // Mesh Grass Collector Bag
  const bag = new THREE.Mesh(
    getRoundedBoxGeo(0.52, 0.38, 0.72, 0.05, 2),
    makeMat('#0f172a', 0.85, 0.02)
  );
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
