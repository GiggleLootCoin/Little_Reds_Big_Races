import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addWheel,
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
  type RigParts,
} from './common';

function pick<T>(list: readonly T[], v: number): T {
  return list[Math.abs(v) % list.length];
}

/** Traces a wheel-arch semicircular notch into a 2D car side-profile Shape (moving left-to-right along bottom sill) */
function addWheelArch(shape: THREE.Shape, cx: number, cy: number, r: number, yBase: number): void {
  shape.lineTo(cx - r, yBase);
  shape.absarc(cx, cy, r, Math.PI, 0, true);
  shape.lineTo(cx + r, yBase);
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
    const torsoGeo = getLatheGeo(
      'driver_torso',
      [
        [0.001, -0.16],
        [0.18, -0.16],
        [0.19, 0.0],
        [0.14, 0.14],
        [0.001, 0.15],
      ],
      14
    );
    const torso = new THREE.Mesh(torsoGeo, makeMat(torsoColor, 0.55, 0.06));
    torso.position.set(x, y - 0.14, 0);
    head.add(torso);
    if (isHumanCap) {
      const skinTones = ['#f8c4a4', '#e0ac69', '#c68642', '#8d5524', '#fcd5bd'];
      const face = new THREE.Mesh(getSphereGeo(0.145, 18, 14), makeMat(pick(skinTones, v), 0.58, 0));
      face.position.set(x, y + 0.07, 0);
      const capCrown = new THREE.Mesh(
        getLatheGeo(
          'cap_crown',
          [
            [0.001, 0],
            [0.15, 0],
            [0.145, 0.06],
            [0.09, 0.1],
            [0.001, 0.11],
          ],
          14
        ),
        makeCarPaintMat(helmetColor)
      );
      capCrown.position.set(x, y + 0.13, 0);
      const brim = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.024, 0.22, 0.01, 1), makeCarPaintMat(helmetColor));
      brim.position.set(x + 0.11, y + 0.14, 0);
      head.add(face, capCrown, brim);
      addEyePair(head, x + 0.12, y + 0.08, 0.052, 0.026, '#1e293b');
      return;
    }
    const helm = new THREE.Mesh(getSphereGeo(0.175, 22, 16), makeCarPaintMat(helmetColor));
    helm.scale.set(1.06, 0.98, 0.96);
    helm.position.set(x, y + 0.06, 0);
    head.add(helm);
    const visor = new THREE.Mesh(
      getCylGeo(0.178, 0.178, 0.085, 18),
      makeMat('#0a0e17', 0.04, 0.45, { clearcoat: 1.0 })
    );
    visor.position.set(x + 0.02, y + 0.07, 0);
    head.add(visor);
  };

  if (archetype === 'monster_truck') {
    const paintMat = makeCarPaintMat(primary);
    const accentMat = makeCarPaintMat(secondary);
    const darkSteel = makeMat('#1e293b', 0.42, 0.72);

    // Sculpted lifted pickup truck silhouette (hood, cab, open pickup bed, flared wheel cutouts)
    const bodyGeo = getExtrudeShapeGeo(
      'monster_truck_body',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.98, 0.76);
        s.lineTo(-0.88, 0.76);
        s.absarc(-0.66, 0.76, 0.28, Math.PI, 0, true);
        s.lineTo(0.36, 0.76);
        s.absarc(0.66, 0.76, 0.28, Math.PI, 0, true);
        s.lineTo(0.98, 0.76);
        s.quadraticCurveTo(1.04, 0.96, 0.98, 1.12);
        s.lineTo(0.44, 1.16);
        s.lineTo(0.22, 1.54);
        s.quadraticCurveTo(0.14, 1.6, -0.32, 1.6);
        s.lineTo(-0.4, 1.18);
        s.lineTo(-0.96, 1.16);
        s.closePath();
        return s;
      },
      0.86,
      0.045,
      0.04,
      2,
      10
    );
    const truckBody = new THREE.Mesh(bodyGeo, paintMat);
    body.add(truckBody);

    // Raised fender flares + dark windshield & side glass wrap
    const glass = new THREE.Mesh(
      getExtrudeShapeGeo(
        'monster_truck_glass',
        () => {
          const s = new THREE.Shape();
          s.moveTo(-0.34, 1.22);
          s.lineTo(0.36, 1.22);
          s.lineTo(0.19, 1.5);
          s.lineTo(-0.31, 1.5);
          s.closePath();
          return s;
        },
        0.89,
        0.015,
        0.015,
        1,
        4
      ),
      makeMat('#0f172a', 0.04, 0.22, { clearcoat: 1.0, reflectivity: 0.95 })
    );
    body.add(glass);

    // Side racing livery band
    const stripe = new THREE.Mesh(getRoundedBoxGeo(1.94, 0.11, 0.96, 0.015, 2), accentMat);
    stripe.position.set(0, 0.95, 0);
    body.add(stripe);

    // Heavy tubular steel chassis frame rails + front/rear solid axles + coilover shocks
    [-0.24, 0.24].forEach((fz) => {
      const rail = new THREE.Mesh(getRoundedBoxGeo(1.76, 0.09, 0.08, 0.02, 1), darkSteel);
      rail.position.set(0, 0.68, fz);
      body.add(rail);
    });
    [-0.66, 0.66].forEach((ax) => {
      const axle = new THREE.Mesh(getCylGeo(0.06, 0.06, 1.18, 12), darkSteel);
      axle.rotation.x = Math.PI * 0.5;
      axle.position.set(ax, 0.48, 0);
      const diff = new THREE.Mesh(getSphereGeo(0.13, 12, 10), darkSteel);
      diff.position.set(ax, 0.48, 0);
      body.add(axle, diff);
    });
    [[0.62, 0.42], [0.62, -0.42], [-0.62, 0.42], [-0.62, -0.42]].forEach(([sx, sz]) => {
      const shock = new THREE.Mesh(getCylGeo(0.055, 0.055, 0.44, 12), accentMat);
      shock.position.set(sx, 0.66, sz);
      body.add(shock);
    });

    // Chrome bed roll bar + angled rear struts + dual exhaust stacks
    const rollBar = new THREE.Mesh(getTubeGeo('mt_rollbar', [[-0.44, 1.16, -0.4], [-0.44, 1.62, -0.34], [-0.44, 1.66, 0], [-0.44, 1.62, 0.34], [-0.44, 1.16, 0.4]], 14, 0.04, 8), makeChromeMat());
    body.add(rollBar);
    [-0.32, 0.32].forEach((zOff) => {
      const stack = new THREE.Mesh(getCylGeo(0.042, 0.048, 0.62, 14), makeChromeMat());
      stack.position.set(-0.56, 1.44, zOff);
      const cap = new THREE.Mesh(getCylGeo(0.052, 0.052, 0.04, 12), makeChromeMat());
      cap.position.set(-0.56, 1.76, zOff);
      cap.rotation.z = 0.25;
      body.add(stack, cap);
    });

    // Heavy chrome grille bullbar & roof light bar
    const bullBar = new THREE.Mesh(getRoundedBoxGeo(0.14, 0.26, 0.9, 0.03, 2), makeChromeMat());
    bullBar.position.set(1.04, 0.94, 0);
    body.add(bullBar);

    const lightMat = new THREE.MeshStandardMaterial({
      color: '#fff5b0',
      emissive: new THREE.Color('#ffd000'),
      emissiveIntensity: 1.4,
      roughness: 0.1,
      toneMapped: false,
    });
    [-0.26, -0.09, 0.09, 0.26].forEach((z) => {
      const pod = new THREE.Mesh(getCylGeo(0.072, 0.072, 0.08, 14), makeChromeMat());
      pod.rotation.z = Math.PI * 0.5;
      pod.position.set(0.08, 1.66, z);
      const lens = new THREE.Mesh(getSphereGeo(0.06, 12, 10), lightMat);
      lens.position.set(0.12, 1.66, z);
      lens.scale.set(0.4, 1, 1);
      body.add(pod, lens);
    });
    [-0.32, 0.32].forEach((z) => {
      const hLamp = new THREE.Mesh(getSphereGeo(0.082, 14, 10), lightMat);
      hLamp.position.set(1.01, 1.0, z);
      hLamp.scale.set(0.45, 1, 1);
      body.add(hLamp);
    });

    wheels.push(addWheel(body, 0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, 0.66, 0.48, -0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, 0.68, 0.48, 0.36, secondary));
    wheels.push(addWheel(body, -0.66, 0.48, -0.68, 0.48, 0.36, secondary));

    addBibPlate(body, bibNum, primary, -0.04, 1.0, 0.5, 0.44, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.1 };
  }

  if (archetype === 'classic_car') {
    const roofColors = ['#fff9f0', '#e2e8f0', '#fef3c7', '#1e293b', secondary];
    const roofHex = pick(roofColors, v);
    const paintMat = makeCarPaintMat(primary);

    // Sculpted 1950s pontoon-fender cruiser profile with arched wheel wells & swept tailfin haunch
    const hullGeo = getExtrudeShapeGeo(
      'classic_car_hull',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-1.02, 0.24);
        addWheelArch(s, -0.58, 0.24, 0.28, 0.24);
        addWheelArch(s, 0.58, 0.24, 0.28, 0.24);
        s.lineTo(1.02, 0.24);
        s.quadraticCurveTo(1.08, 0.44, 0.98, 0.56);
        s.quadraticCurveTo(0.68, 0.64, 0.38, 0.62);
        s.lineTo(-0.76, 0.64);
        s.quadraticCurveTo(-0.98, 0.72, -1.08, 0.78);
        s.quadraticCurveTo(-1.06, 0.44, -1.02, 0.24);
        return s;
      },
      0.86,
      0.045,
      0.04,
      2,
      12
    );
    const hull = new THREE.Mesh(hullGeo, paintMat);
    body.add(hull);

    // Sculpted two-tone fastback roof & curved glass greenhouse
    const roofGeo = getExtrudeShapeGeo(
      'classic_car_roof',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.56, 0.6);
        s.lineTo(0.38, 0.6);
        s.lineTo(0.18, 0.92);
        s.quadraticCurveTo(-0.1, 0.96, -0.36, 0.9);
        s.closePath();
        return s;
      },
      0.68,
      0.035,
      0.035,
      2,
      8
    );
    const roof = new THREE.Mesh(roofGeo, makeCarPaintMat(roofHex));
    body.add(roof);

    const glassGeo = getExtrudeShapeGeo(
      'classic_car_glass',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.48, 0.63);
        s.lineTo(0.33, 0.63);
        s.lineTo(0.17, 0.87);
        s.lineTo(-0.33, 0.86);
        s.closePath();
        return s;
      },
      0.72,
      0.015,
      0.015,
      1,
      6
    );
    const glass = new THREE.Mesh(glassGeo, makeMat('#1e293b', 0.04, 0.25, { clearcoat: 1.0 }));
    body.add(glass);

    // Swept sculpted 1950s tailfins with chrome top trim & twin bullet taillights
    const finGeo = getExtrudeShapeGeo(
      'classic_car_fin',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.44, 0.6);
        s.lineTo(-1.04, 0.62);
        s.lineTo(-1.12, 0.86);
        s.quadraticCurveTo(-0.82, 0.78, -0.44, 0.6);
        return s;
      },
      0.06,
      0.015,
      0.015,
      1,
      6
    );
    const tailLampMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: new THREE.Color('#dc2626'),
      emissiveIntensity: 0.95,
      roughness: 0.1,
    });
    [-0.39, 0.39].forEach((zOff) => {
      const fin = new THREE.Mesh(finGeo, paintMat);
      fin.position.z = zOff;
      const tailLight = new THREE.Mesh(getSphereGeo(0.055, 10, 8), tailLampMat);
      tailLight.position.set(-1.11, 0.74, zOff);
      body.add(fin, tailLight);
    });

    // Chrome front & rear bumpers, side trim spears & hooded chrome headlights
    const frontBumper = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.13, 0.96, 0.035, 2), makeChromeMat());
    frontBumper.position.set(1.04, 0.31, 0);
    const rearBumper = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.13, 0.96, 0.035, 2), makeChromeMat());
    rearBumper.position.set(-1.04, 0.31, 0);
    const grille = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.14, 0.52, 0.02, 1), makeChromeMat());
    grille.position.set(1.02, 0.43, 0);
    body.add(frontBumper, rearBumper, grille);

    [-0.47, 0.47].forEach((z) => {
      const spear = new THREE.Mesh(getRoundedBoxGeo(1.66, 0.035, 0.02, 0.01, 1), makeChromeMat());
      spear.position.set(0, 0.48, z);
      body.add(spear);
    });

    const headLampMat = new THREE.MeshStandardMaterial({
      color: '#fffcee',
      emissive: new THREE.Color('#ffe28a'),
      emissiveIntensity: 1.2,
      roughness: 0.1,
    });
    [-0.31, 0.31].forEach((z) => {
      const bezel = new THREE.Mesh(getTorusGeo(0.085, 0.022, 8, 16), makeChromeMat());
      bezel.rotation.y = Math.PI * 0.5;
      bezel.position.set(1.01, 0.5, z);
      const lamp = new THREE.Mesh(getSphereGeo(0.075, 12, 10), headLampMat);
      lamp.position.set(1.01, 0.5, z);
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
    const paintMat = makeCarPaintMat(primary);

    // Sculpted mid-engine wedge silhouette with carved wheel-arch cutouts & sloped aero nose
    const bodyGeo = getExtrudeShapeGeo(
      'supercar_chassis',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-1.08, 0.19);
        addWheelArch(s, -0.64, 0.22, 0.265, 0.19);
        addWheelArch(s, 0.64, 0.22, 0.265, 0.19);
        s.lineTo(1.06, 0.19);
        s.quadraticCurveTo(1.12, 0.28, 0.96, 0.35);
        s.quadraticCurveTo(0.62, 0.44, 0.34, 0.46);
        s.lineTo(-0.34, 0.5);
        s.quadraticCurveTo(-0.78, 0.52, -1.08, 0.46);
        s.closePath();
        return s;
      },
      0.92,
      0.04,
      0.035,
      2,
      12
    );
    const chassis = new THREE.Mesh(bodyGeo, paintMat);
    body.add(chassis);

    // Sculpted teardrop mid-engine greenhouse canopy & engine cover
    const canopyGeo = getExtrudeShapeGeo(
      'supercar_canopy',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.62, 0.46);
        s.lineTo(0.38, 0.44);
        s.quadraticCurveTo(0.14, 0.69, -0.14, 0.69);
        s.quadraticCurveTo(-0.42, 0.64, -0.62, 0.46);
        return s;
      },
      0.7,
      0.035,
      0.035,
      2,
      10
    );
    const canopy = new THREE.Mesh(canopyGeo, makeCarPaintMat('#0b1120'));
    body.add(canopy);

    // Front carbon splitter & sculpted side intake blades
    const splitter = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.035, 1.04, 0.01, 2), carbonMat);
    splitter.position.set(1.02, 0.17, 0);
    body.add(splitter);

    [-0.49, 0.49].forEach((zOff) => {
      const intake = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.14, 0.06, 0.015, 1), carbonMat);
      intake.position.set(-0.14, 0.34, zOff);
      body.add(intake);
    });

    // Elevated swan-neck rear GT wing with carbon endplates
    const rearWing = new THREE.Mesh(getRoundedBoxGeo(0.3, 0.04, 1.12, 0.01, 2), carbonMat);
    rearWing.position.set(-0.98, 0.78, 0);
    const wingPlateL = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.16, 0.03, 0.01, 1), makeCarPaintMat(secondary));
    wingPlateL.position.set(-0.98, 0.77, 0.56);
    const wingPlateR = wingPlateL.clone();
    wingPlateR.position.z = -0.56;
    [-0.28, 0.28].forEach((zOff) => {
      const stan = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.32, 0.03, 0.01, 1), carbonMat);
      stan.position.set(-0.94, 0.62, zOff);
      body.add(stan);
    });
    body.add(rearWing, wingPlateL, wingPlateR);

    // Glowing LED headlights, full-width taillight bar & quad exhausts
    const headGlow = new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#38bdf8', emissiveIntensity: 1.8, roughness: 0.1 });
    const tailGlow = new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 1.7, roughness: 0.1 });
    [-0.31, 0.31].forEach((zOff) => {
      const hl = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.045, 0.22, 0.01, 1), headGlow);
      hl.position.set(1.03, 0.32, zOff);
      hl.rotation.z = -0.18;
      body.add(hl);
    });
    const tailBar = new THREE.Mesh(getRoundedBoxGeo(0.05, 0.055, 0.84, 0.01, 1), tailGlow);
    tailBar.position.set(-1.11, 0.39, 0);
    body.add(tailBar);

    [-0.2, -0.1, 0.1, 0.2].forEach((zOff) => {
      const pipe = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.12, 12), makeChromeMat());
      pipe.rotation.z = Math.PI * 0.5;
      pipe.position.set(-1.12, 0.24, zOff);
      body.add(pipe);
    });

    wheels.push(addWheel(body, 0.64, 0.22, 0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, 0.64, 0.22, -0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, -0.64, 0.22, 0.53, 0.22, 0.17, secondary));
    wheels.push(addWheel(body, -0.64, 0.22, -0.53, 0.22, 0.17, secondary));

    addBibPlate(body, bibNum, primary, 0.04, 0.38, 0.5, 0.42, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.48 };
  }

  if (archetype === 'sports_car') {
    const paintMat = makeCarPaintMat(primary);
    const darkMat = makeMat('#0f172a', 0.25, 0.6);

    // Sculpted GT coupe body profile with wheel arches, muscular hood & fastback roofline
    const hullGeo = getExtrudeShapeGeo(
      'sports_car_hull',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.98, 0.22);
        addWheelArch(s, -0.62, 0.24, 0.28, 0.22);
        addWheelArch(s, 0.62, 0.24, 0.28, 0.22);
        s.lineTo(0.98, 0.22);
        s.quadraticCurveTo(1.04, 0.36, 0.94, 0.48);
        s.quadraticCurveTo(0.62, 0.56, 0.34, 0.56);
        s.lineTo(0.06, 0.78);
        s.quadraticCurveTo(-0.22, 0.82, -0.56, 0.62);
        s.lineTo(-0.96, 0.56);
        s.closePath();
        return s;
      },
      0.88,
      0.04,
      0.035,
      2,
      10
    );
    const chassis = new THREE.Mesh(hullGeo, paintMat);
    body.add(chassis);

    // Dark tinted fastback glass greenhouse
    const glassGeo = getExtrudeShapeGeo(
      'sports_car_glass',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.48, 0.58);
        s.lineTo(0.3, 0.57);
        s.lineTo(0.05, 0.75);
        s.lineTo(-0.24, 0.76);
        s.closePath();
        return s;
      },
      0.74,
      0.015,
      0.015,
      1,
      6
    );
    const glass = new THREE.Mesh(glassGeo, makeMat('#0b1120', 0.04, 0.3, { clearcoat: 1.0 }));
    body.add(glass);

    const splitter = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.03, 0.96, 0.01, 2), darkMat);
    splitter.position.set(0.98, 0.2, 0);
    body.add(splitter);

    const wing = new THREE.Mesh(getRoundedBoxGeo(0.26, 0.04, 1.0, 0.01, 2), darkMat);
    wing.position.set(-0.9, 0.74, 0);
    const stanL = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.2, 10), darkMat);
    stanL.position.set(-0.88, 0.63, 0.32);
    const stanR = stanL.clone();
    stanR.position.z = -0.32;
    body.add(wing, stanL, stanR);

    [-0.22, -0.14, 0.14, 0.22].forEach((z) => {
      const tip = new THREE.Mesh(getCylGeo(0.038, 0.038, 0.12, 12), makeChromeMat());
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
    [-0.32, 0.32].forEach((z) => {
      const cluster = new THREE.Mesh(getRoundedBoxGeo(0.18, 0.05, 0.14, 0.015, 1), lightMat);
      cluster.position.set(0.94, 0.42, z);
      body.add(cluster);
    });

    wheels.push(addWheel(body, 0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, 0.62, 0.24, -0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, 0.5, 0.24, 0.17, secondary));
    wheels.push(addWheel(body, -0.62, 0.24, -0.5, 0.24, 0.17, secondary));

    addBibPlate(body, bibNum, primary, 0.04, 0.38, 0.49, 0.42, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.35 };
  }

  if (archetype === 'vintage_racer') {
    // Turned classic torpedo Grand Prix body (no flat cylinder cone!)
    const fuselageGeo = getLatheGeo(
      'vintage_fuselage',
      [
        [0.001, -1.04],
        [0.14, -0.96],
        [0.24, -0.65],
        [0.31, -0.15],
        [0.31, 0.42],
        [0.27, 0.82],
        [0.22, 0.98],
        [0.001, 1.0],
      ],
      22
    );
    const torpedo = new THREE.Mesh(fuselageGeo, makeCarPaintMat(primary));
    torpedo.rotation.z = -Math.PI * 0.5;
    torpedo.position.y = 0.48;
    body.add(torpedo);

    // Padded leather cockpit rim
    const coaming = new THREE.Mesh(getTorusGeo(0.24, 0.045, 8, 18), makeMat('#78350f', 0.62, 0.06));
    coaming.rotation.x = Math.PI * 0.5;
    coaming.position.set(-0.04, 0.72, 0);
    body.add(coaming);

    const brassGrill = new THREE.Mesh(getCylGeo(0.22, 0.24, 0.14, 22), makeGoldMat('#fbbf24'));
    brassGrill.rotation.z = Math.PI * 0.5;
    brassGrill.position.set(0.96, 0.48, 0);
    const mascot = new THREE.Mesh(getSphereGeo(0.045, 10, 8), makeGoldMat('#fbbf24'));
    mascot.position.set(0.98, 0.74, 0);
    body.add(brassGrill, mascot);

    // Sweeping copper external exhaust header pipe
    const manifold = new THREE.Mesh(
      getTubeGeo('vr_exhaust', [[0.62, 0.52, 0.29], [0.22, 0.44, 0.34], [-0.45, 0.38, 0.31], [-0.88, 0.38, 0.24]], 14, 0.036, 8),
      makeMat('#b45309', 0.3, 0.78)
    );
    body.add(manifold);

    addDriver(-0.04, 0.84, '#78350f', '#1e293b');

    const screen = new THREE.Mesh(
      getRoundedBoxGeo(0.035, 0.14, 0.28, 0.015, 1),
      makeMat('#e0f2fe', 0.05, 0.1, { transparent: true, opacity: 0.75 })
    );
    screen.position.set(0.22, 0.82, 0);
    screen.rotation.z = -0.35;
    body.add(screen);

    wheels.push(addWheel(body, 0.65, 0.3, 0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, 0.65, 0.3, -0.48, 0.3, 0.1, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, 0.5, 0.34, 0.12, '#fbbf24'));
    wheels.push(addWheel(body, -0.65, 0.34, -0.5, 0.34, 0.12, '#fbbf24'));

    addBibPlate(body, bibNum, primary, 0.18, 0.48, 0.33, 0.36, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.5 };
  }

  if (archetype === 'delivery_van') {
    const bodyTones = ['#1e3a5f', '#172554', '#254d7e', '#1e293b', '#0f4c81', '#2b4f7a'];
    const vanHex = pick(bodyTones, v);
    const vanMat = makeCarPaintMat(vanHex);

    // Sculpted rear cargo van + lower cab nose with wheel arch cutouts
    const cargoGeo = getExtrudeShapeGeo(
      'delivery_van_cargo',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.96, 0.24);
        addWheelArch(s, -0.54, 0.24, 0.27, 0.24);
        s.lineTo(0.42, 0.24);
        s.lineTo(0.42, 1.16);
        s.quadraticCurveTo(-0.24, 1.22, -0.94, 1.16);
        s.closePath();
        return s;
      },
      0.88,
      0.04,
      0.035,
      2,
      8
    );
    const cargo = new THREE.Mesh(cargoGeo, vanMat);
    body.add(cargo);

    // Lower cab apron + sloped nose with front wheel arch + curved roof visor
    const cabLowerGeo = getExtrudeShapeGeo(
      'delivery_van_cab',
      () => {
        const s = new THREE.Shape();
        s.moveTo(0.4, 0.24);
        addWheelArch(s, 0.64, 0.24, 0.27, 0.24);
        s.lineTo(1.02, 0.24);
        s.quadraticCurveTo(1.06, 0.42, 0.96, 0.56);
        s.lineTo(0.4, 0.58);
        s.closePath();
        return s;
      },
      0.84,
      0.035,
      0.03,
      2,
      8
    );
    const cabLower = new THREE.Mesh(cabLowerGeo, vanMat);
    const cabRoof = new THREE.Mesh(getRoundedBoxGeo(0.56, 0.14, 0.84, 0.04, 2), vanMat);
    cabRoof.position.set(0.64, 1.08, 0);
    body.add(cabLower, cabRoof);

    // Visible human courier driver wearing blue vest/cap
    addDriver(0.58, 0.72, '#1d4ed8', '#38bdf8', true);

    const wind = new THREE.Mesh(
      getRoundedBoxGeo(0.06, 0.42, 0.8, 0.02, 2),
      makeMat('#bae6fd', 0.04, 0.12, { transparent: true, opacity: 0.36, clearcoat: 1.0 })
    );
    wind.position.set(0.91, 0.82, 0);
    wind.rotation.z = -0.18;
    body.add(wind);

    // Amber-orange signature stripe + accent + mirrors + headlights
    const band = new THREE.Mesh(getRoundedBoxGeo(1.36, 0.15, 0.96, 0.02, 2), makeCarPaintMat('#ff9900'));
    band.position.set(-0.26, 0.68, 0);
    const accentStripe = new THREE.Mesh(getRoundedBoxGeo(1.36, 0.05, 0.965, 0.01, 2), makeCarPaintMat(primary));
    accentStripe.position.set(-0.26, 0.56, 0);
    body.add(band, accentStripe);

    [-0.48, 0.48].forEach((z) => {
      const mirror = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.12, 0.06, 0.02, 1), makeChromeMat());
      mirror.position.set(0.78, 0.76, z);
      const lamp = new THREE.Mesh(
        getSphereGeo(0.058, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde047', emissiveIntensity: 1.15 })
      );
      lamp.position.set(1.03, 0.44, z * 0.68);
      lamp.scale.set(0.4, 1, 1);
      body.add(mirror, lamp);
    });

    wheels.push(addWheel(body, 0.64, 0.24, 0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, 0.64, 0.24, -0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, -0.54, 0.24, 0.49, 0.24, 0.15, '#e2e8f0'));
    wheels.push(addWheel(body, -0.54, 0.24, -0.49, 0.24, 0.15, '#e2e8f0'));

    addBibPlate(body, bibNum, '#ff9900', -0.26, 0.72, 0.5, 0.44, 0.28);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'food_car') {
    const bodyColors = ['#111827', '#1f2937', '#f8fafc', '#064e3b', '#334155', '#0f172a'];
    const carHex = pick(bodyColors, v);
    const carMat = makeCarPaintMat(carHex);

    // Sculpted 5-door urban hatchback beltline + wheel arches
    const carGeo = getExtrudeShapeGeo(
      'food_car_body',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.88, 0.22);
        addWheelArch(s, -0.56, 0.22, 0.255, 0.22);
        addWheelArch(s, 0.56, 0.22, 0.255, 0.22);
        s.lineTo(0.88, 0.22);
        s.quadraticCurveTo(0.94, 0.4, 0.84, 0.52);
        s.quadraticCurveTo(0.54, 0.62, 0.34, 0.62);
        s.lineTo(-0.76, 0.64);
        s.quadraticCurveTo(-0.92, 0.46, -0.88, 0.22);
        return s;
      },
      0.82,
      0.04,
      0.035,
      2,
      10
    );
    const car = new THREE.Mesh(carGeo, carMat);
    body.add(car);

    const roof = new THREE.Mesh(getRoundedBoxGeo(0.76, 0.11, 0.74, 0.04, 2), makeCarPaintMat('#06c167'));
    roof.position.set(-0.1, 0.96, 0);
    body.add(roof);

    // Visible human driver inside compact hatchback
    addDriver(0.06, 0.72, '#06c167', '#18181b', true);

    const glass = new THREE.Mesh(
      getRoundedBoxGeo(0.88, 0.3, 0.76, 0.04, 2),
      makeMat('#bae6fd', 0.04, 0.1, { transparent: true, opacity: 0.34, clearcoat: 1.0 })
    );
    glass.position.set(-0.08, 0.78, 0);
    body.add(glass);

    // Signature green insulated food-delivery roof sign/pod
    const hotBox = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.28, 0.5, 0.04, 2), makeCarPaintMat('#06c167'));
    hotBox.position.set(-0.1, 1.15, 0);
    const hotStripe = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.065, 0.52, 0.015, 2), makeCarPaintMat(primary));
    hotStripe.position.set(-0.1, 1.15, 0);
    body.add(hotBox, hotStripe);

    [-0.29, 0.29].forEach((z) => {
      const hLamp = new THREE.Mesh(
        getSphereGeo(0.058, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde047', emissiveIntensity: 1.2 })
      );
      hLamp.position.set(0.89, 0.46, z);
      hLamp.scale.set(0.4, 1, 1);
      const tLamp = new THREE.Mesh(
        getSphereGeo(0.054, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#fecaca', emissive: '#ef4444', emissiveIntensity: 1.1 })
      );
      tLamp.position.set(-0.9, 0.48, z);
      tLamp.scale.set(0.4, 1, 1);
      body.add(hLamp, tLamp);
    });

    wheels.push(addWheel(body, 0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, 0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, 0.47, 0.22, 0.14, '#06c167'));
    wheels.push(addWheel(body, -0.56, 0.22, -0.47, 0.22, 0.14, '#06c167'));

    addBibPlate(body, bibNum, '#06c167', 0, 0.46, 0.46, 0.4, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.75 };
  }

  if (archetype === 'ice_cream_van') {
    const basePastels = ['#fff8fa', '#f0f9ff', '#fefce8', '#f5f3ff', '#ecfdf5', '#fff1f2'];
    const stripeColors = ['#ff70a6', '#38bdf8', '#fbbf24', '#c084fc', '#34d399', '#fb7185'];
    const swirlFlavors = ['#70d6ff', '#f472b6', '#a7f3d0', '#fde047', '#ddd6fe', '#fed7aa'];
    const stripeHex = pick(stripeColors, v);

    // Sculpted retro curved ice-cream van with wheel-arch cutouts & sloped cab nose
    const vanGeo = getExtrudeShapeGeo(
      'ice_cream_van_body',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.9, 0.23);
        addWheelArch(s, -0.58, 0.23, 0.265, 0.23);
        addWheelArch(s, 0.58, 0.23, 0.265, 0.23);
        s.lineTo(0.92, 0.23);
        s.quadraticCurveTo(0.98, 0.48, 0.9, 0.66);
        s.lineTo(0.68, 1.06);
        s.quadraticCurveTo(0.6, 1.14, -0.82, 1.12);
        s.quadraticCurveTo(-0.94, 0.78, -0.9, 0.23);
        return s;
      },
      0.84,
      0.045,
      0.04,
      2,
      10
    );
    const van = new THREE.Mesh(vanGeo, makeCarPaintMat(pick(basePastels, v)));
    body.add(van);

    const stripe = new THREE.Mesh(getRoundedBoxGeo(1.82, 0.2, 0.92, 0.03, 2), makeCarPaintMat(stripeHex));
    stripe.position.y = 0.54;
    body.add(stripe);

    const win = new THREE.Mesh(getRoundedBoxGeo(0.76, 0.32, 0.05, 0.02, 2), makeMat('#bae6fd', 0.08, 0.12));
    win.position.set(-0.08, 0.82, 0.45);
    const awning = new THREE.Mesh(getRoundedBoxGeo(0.84, 0.07, 0.24, 0.02, 2), makeCarPaintMat(stripeHex));
    awning.position.set(-0.08, 0.99, 0.54);
    awning.rotation.x = 0.25;
    body.add(win, awning);

    // Sculpted waffle cone + ribbed spiral soft-serve roof mascot (LatheGeometry!)
    const cone = new THREE.Mesh(getConeGeo(0.19, 0.44, 16), makeMat('#e09f4c', 0.65, 0));
    cone.rotation.x = Math.PI;
    cone.position.set(-0.15, 1.35, 0);
    const swirlGeo = getLatheGeo(
      'ice_cream_swirl',
      [
        [0.001, 0],
        [0.21, 0],
        [0.22, 0.1],
        [0.14, 0.16],
        [0.17, 0.24],
        [0.1, 0.31],
        [0.12, 0.38],
        [0.04, 0.46],
        [0.001, 0.48],
      ],
      18
    );
    const swirl = new THREE.Mesh(swirlGeo, makeMat(pick(swirlFlavors, v), 0.26, 0.04));
    swirl.position.set(-0.15, 1.48, 0);
    const cherry = new THREE.Mesh(getSphereGeo(0.068, 12, 10), makeCarPaintMat('#ef4444'));
    cherry.position.set(-0.15, 1.98, 0);
    body.add(cone, swirl, cherry);

    wheels.push(addWheel(body, 0.58, 0.23, 0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, 0.58, 0.23, -0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, -0.58, 0.23, 0.48, 0.23, 0.14, stripeHex));
    wheels.push(addWheel(body, -0.58, 0.23, -0.48, 0.23, 0.14, stripeHex));

    addBibPlate(body, bibNum, primary, -0.1, 0.7, 0.48, 0.42, 0.26);
    return { root, body, head, wheels, labelAnchorY: 2.15 };
  }

  if (archetype === 'go_kart') {
    const pan = new THREE.Mesh(getRoundedBoxGeo(1.5, 0.12, 0.74, 0.04, 2), makeCarPaintMat(primary));
    pan.position.y = 0.22;
    body.add(pan);

    // Sculpted aerodynamic nosecone fairing + front bumper loop
    const noseGeo = getExtrudeShapeGeo(
      'gokart_nose',
      () => {
        const s = new THREE.Shape();
        s.moveTo(0.28, 0.22);
        s.lineTo(0.78, 0.2);
        s.quadraticCurveTo(0.84, 0.34, 0.56, 0.46);
        s.lineTo(0.28, 0.48);
        s.closePath();
        return s;
      },
      0.4,
      0.03,
      0.03,
      2,
      8
    );
    const nose = new THREE.Mesh(noseGeo, makeCarPaintMat(secondary));
    body.add(nose);

    [-0.38, 0.38].forEach((z) => {
      const pod = new THREE.Mesh(getRoundedBoxGeo(0.78, 0.16, 0.18, 0.04, 2), makeCarPaintMat(primary));
      pod.position.set(-0.06, 0.26, z);
      body.add(pod);
    });

    // Exposed rear kart engine block & chrome pipe
    const engine = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.28, 0.24, 0.03, 2), makeMat('#475569', 0.32, 0.8));
    engine.position.set(-0.62, 0.38, -0.14);
    const pipe = new THREE.Mesh(getCylGeo(0.032, 0.042, 0.38, 10), makeChromeMat());
    pipe.rotation.z = Math.PI * 0.42;
    pipe.position.set(-0.78, 0.42, -0.16);
    body.add(engine, pipe);

    const seat = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.44, 0.34, 0.04, 2), makeMat('#18181b', 0.6, 0.1));
    seat.position.set(-0.18, 0.46, 0);
    const wheelCol = new THREE.Mesh(getCylGeo(0.02, 0.02, 0.32, 10), makeChromeMat());
    wheelCol.position.set(0.24, 0.42, 0);
    wheelCol.rotation.z = -0.55;
    const steeringWheel = new THREE.Mesh(getTorusGeo(0.12, 0.02, 8, 18), makeMat('#18181b', 0.4, 0.2));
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
    const greenPaint = makeCarPaintMat('#1f9d3a');
    const darkGreen = makeCarPaintMat('#177a2d');

    // Contoured tapered tractor engine hood + grille
    const hoodGeo = getExtrudeShapeGeo(
      'tractor_hood',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.24, 0.42);
        s.lineTo(0.86, 0.44);
        s.quadraticCurveTo(0.92, 0.66, 0.84, 0.84);
        s.lineTo(-0.24, 0.92);
        s.closePath();
        return s;
      },
      0.58,
      0.04,
      0.035,
      2,
      8
    );
    const hood = new THREE.Mesh(hoodGeo, greenPaint);
    body.add(hood);

    const grille = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.28, 0.44, 0.02, 1), makeMat('#1e293b', 0.4, 0.6));
    grille.position.set(0.9, 0.64, 0);
    body.add(grille);

    // Glazed cab + roof visor + curved rear fenders over giant rear tires
    const cabFrame = new THREE.Mesh(getRoundedBoxGeo(0.7, 0.66, 0.74, 0.05, 2), darkGreen);
    cabFrame.position.set(-0.42, 1.12, 0);
    const cabGlass = new THREE.Mesh(
      getRoundedBoxGeo(0.72, 0.46, 0.68, 0.03, 2),
      makeMat('#bae6fd', 0.05, 0.15, { transparent: true, opacity: 0.4, clearcoat: 1.0 })
    );
    cabGlass.position.set(-0.4, 1.12, 0);
    body.add(cabFrame, cabGlass);

    [-0.5, 0.5].forEach((fz) => {
      const fender = new THREE.Mesh(
        getCylGeo(0.54, 0.54, 0.3, 18, ),
        darkGreen
      );
      fender.rotation.x = Math.PI * 0.5;
      fender.scale.set(1, 0.28, 1);
      fender.position.set(-0.44, 0.88, fz);
      body.add(fender);
    });

    const stack = new THREE.Mesh(getCylGeo(0.048, 0.058, 0.58, 14), makeChromeMat());
    stack.position.set(0.58, 1.14, 0.2);
    const rainCap = new THREE.Mesh(getCylGeo(0.065, 0.065, 0.02, 12), makeChromeMat());
    rainCap.position.set(0.58, 1.44, 0.2);
    rainCap.rotation.z = 0.35;
    body.add(stack, rainCap);

    wheels.push(addWheel(body, 0.62, 0.24, 0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, 0.62, 0.24, -0.44, 0.24, 0.15, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, 0.52, 0.46, 0.28, '#ffd400'));
    wheels.push(addWheel(body, -0.44, 0.46, -0.52, 0.46, 0.28, '#ffd400'));

    addBibPlate(body, bibNum, primary, 0.18, 0.66, 0.38, 0.38, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.85 };
  }

  if (archetype === 'bicycle') {
    const frameMat = makeCarPaintMat(primary);
    const topTube = new THREE.Mesh(getCylGeo(0.028, 0.028, 0.84, 12), frameMat);
    topTube.rotation.z = Math.PI * 0.5;
    topTube.position.set(0, 0.62, 0);
    const downTube = new THREE.Mesh(getCylGeo(0.032, 0.032, 0.8, 12), frameMat);
    downTube.rotation.z = 0.52;
    downTube.position.set(0.08, 0.44, 0);
    const seatTube = new THREE.Mesh(getCylGeo(0.028, 0.028, 0.72, 12), frameMat);
    seatTube.rotation.z = -0.32;
    seatTube.position.set(-0.28, 0.48, 0);
    const fork = new THREE.Mesh(getCylGeo(0.026, 0.02, 0.52, 12), frameMat);
    fork.rotation.z = 0.24;
    fork.position.set(0.49, 0.48, 0);
    body.add(topTube, downTube, seatTube, fork);

    const stem = new THREE.Mesh(getCylGeo(0.024, 0.024, 0.28, 10), makeChromeMat());
    stem.position.set(0.42, 0.74, 0);
    const bar = new THREE.Mesh(
      getTubeGeo('bike_bar', [[0.42, 0.86, -0.26], [0.46, 0.86, -0.22], [0.42, 0.86, 0], [0.46, 0.86, 0.22], [0.42, 0.86, 0.26]], 12, 0.022, 8),
      makeMat('#18181b', 0.4, 0.1)
    );
    const saddle = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.055, 0.13, 0.02, 1), makeMat('#18181b', 0.55, 0.08));
    saddle.position.set(-0.34, 0.78, 0);
    body.add(stem, bar, saddle);

    addDriver(-0.1, 1.12, primary, secondary);

    wheels.push(addWheel(body, 0.58, 0.34, 0, 0.34, 0.08, '#e2e8f0'));
    wheels.push(addWheel(body, -0.58, 0.34, 0, 0.34, 0.08, '#e2e8f0'));

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.14, 0.34, 0.22);
    return { root, body, head, wheels, labelAnchorY: 1.7 };
  }

  if (archetype === 'skateboard') {
    // Concave twin-kicktail skateboard deck profile
    const deckGeo = getExtrudeShapeGeo(
      'skate_deck',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.74, 0.28);
        s.quadraticCurveTo(-0.56, 0.19, -0.42, 0.19);
        s.lineTo(0.42, 0.19);
        s.quadraticCurveTo(0.56, 0.19, 0.74, 0.28);
        s.lineTo(0.71, 0.33);
        s.quadraticCurveTo(0.54, 0.24, 0.42, 0.24);
        s.lineTo(-0.42, 0.24);
        s.quadraticCurveTo(-0.54, 0.24, -0.71, 0.33);
        s.closePath();
        return s;
      },
      0.38,
      0.015,
      0.015,
      1,
      8
    );
    const deck = new THREE.Mesh(deckGeo, makeCarPaintMat(primary));
    body.add(deck);

    [-0.44, 0.44].forEach((xOff) => {
      const truck = new THREE.Mesh(getCylGeo(0.035, 0.035, 0.38, 12), makeChromeMat());
      truck.rotation.x = Math.PI * 0.5;
      truck.position.set(xOff, 0.14, 0);
      body.add(truck);
    });

    // Dynamic crouched street skater with sculpted hoodie torso & sneakers
    const torso = new THREE.Mesh(
      getLatheGeo('skater_hoodie', [[0.001, -0.22], [0.22, -0.22], [0.24, 0.05], [0.18, 0.24], [0.001, 0.26]], 16),
      makeMat(secondary, 0.65, 0.04)
    );
    torso.position.set(0, 0.74, 0);
    torso.rotation.z = -0.15;
    body.add(torso);

    [-0.14, 0.14].forEach((lz) => {
      const leg = new THREE.Mesh(getCylGeo(0.075, 0.06, 0.34, 10), makeMat('#1e293b', 0.75, 0.02));
      leg.position.set(lz > 0 ? 0.12 : -0.14, 0.42, lz * 0.65);
      leg.rotation.z = lz > 0 ? -0.25 : 0.25;
      const shoe = new THREE.Mesh(getRoundedBoxGeo(0.22, 0.09, 0.12, 0.03, 1), makeCarPaintMat('#ffffff'));
      shoe.position.set(lz > 0 ? 0.18 : -0.2, 0.28, lz * 0.65);
      body.add(leg, shoe);
    });

    const riderHead = new THREE.Mesh(getSphereGeo(0.21, 20, 16), makeMat('#f8cbb0', 0.55, 0));
    riderHead.position.set(0.08, 1.1, 0);
    head.add(riderHead);
    const snapback = new THREE.Mesh(
      getLatheGeo('snapback_cap', [[0.001, 0], [0.22, 0], [0.21, 0.08], [0.13, 0.13], [0.001, 0.14]], 16),
      makeCarPaintMat(primary)
    );
    snapback.position.set(0.08, 1.18, 0);
    const brim = new THREE.Mesh(getRoundedBoxGeo(0.18, 0.03, 0.26, 0.015, 1), makeCarPaintMat(primary));
    brim.position.set(-0.08, 1.19, 0);
    head.add(snapback, brim);

    addEyePair(head, 0.24, 1.12, 0.085, 0.05);
    wheels.push(addWheel(body, 0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, 0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, -0.44, 0.1, 0.2, 0.1, 0.09, '#08d9d6'));
    wheels.push(addWheel(body, -0.44, 0.1, -0.2, 0.1, 0.09, '#08d9d6'));

    addBibPlate(body, bibNum, primary, 0, 0.72, 0.24, 0.32, 0.2);
    return { root, body, head, wheels, labelAnchorY: 1.78 };
  }

  if (archetype === 'shopping_cart') {
    const chrome = makeChromeMat();
    // Tubular steel undercarriage + tapered basket rails (no solid chrome brick!)
    const baseFrame = new THREE.Mesh(getRoundedBoxGeo(1.02, 0.06, 0.64, 0.02, 2), chrome);
    baseFrame.position.set(0.04, 0.28, 0);
    body.add(baseFrame);

    // Tapered basket lower tray + upper rim + vertical corner/side wire ribs
    const bottomTray = new THREE.Mesh(getRoundedBoxGeo(0.96, 0.05, 0.68, 0.02, 1), chrome);
    bottomTray.position.set(0.06, 0.52, 0);
    body.add(bottomTray);

    const upperRim = new THREE.Mesh(
      getTubeGeo('cart_rim', [[0.6, 1.02, 0.36], [0.6, 1.02, -0.36], [-0.46, 1.02, -0.38], [-0.46, 1.02, 0.38], [0.6, 1.02, 0.36]], 16, 0.028, 8),
      chrome
    );
    const midRim = new THREE.Mesh(
      getTubeGeo('cart_mid', [[0.56, 0.78, 0.34], [0.56, 0.78, -0.34], [-0.44, 0.78, -0.36], [-0.44, 0.78, 0.36], [0.56, 0.78, 0.34]], 16, 0.02, 6),
      chrome
    );
    body.add(upperRim, midRim);

    [-0.35, 0.35].forEach((rz) => {
      [-0.36, -0.1, 0.16, 0.42].forEach((rx) => {
        const strut = new THREE.Mesh(getCylGeo(0.016, 0.016, 0.52, 6), chrome);
        strut.position.set(rx, 0.77, rz);
        body.add(strut);
      });
    });

    const handleStanchionL = new THREE.Mesh(getCylGeo(0.024, 0.024, 0.6, 8), chrome);
    handleStanchionL.position.set(-0.5, 0.78, 0.36);
    handleStanchionL.rotation.z = 0.24;
    const handleStanchionR = handleStanchionL.clone();
    handleStanchionR.position.z = -0.36;
    const handleBar = new THREE.Mesh(getCylGeo(0.036, 0.036, 0.8, 14), makeCarPaintMat(primary));
    handleBar.rotation.x = Math.PI * 0.5;
    handleBar.position.set(-0.6, 1.08, 0);
    body.add(handleStanchionL, handleStanchionR, handleBar);

    const melon = new THREE.Mesh(getSphereGeo(0.2, 18, 14), makeMat('#16a34a', 0.45, 0.05));
    melon.position.set(0.24, 0.78, 0.12);
    const cereal = new THREE.Mesh(getRoundedBoxGeo(0.26, 0.4, 0.16, 0.02, 2), makeMat('#f59e0b', 0.5, 0.05));
    cereal.position.set(-0.12, 0.82, -0.12);
    const baguette = new THREE.Mesh(getCylGeo(0.06, 0.055, 0.54, 12), makeMat('#d97706', 0.78, 0));
    baguette.rotation.set(0.2, 0, -0.55);
    baguette.position.set(0.18, 0.94, -0.14);
    body.add(melon, cereal, baguette);

    wheels.push(addWheel(body, 0.46, 0.14, 0.34, 0.14, 0.08));
    wheels.push(addWheel(body, 0.46, 0.14, -0.34, 0.14, 0.08));
    wheels.push(addWheel(body, -0.46, 0.14, 0.34, 0.14, 0.08));
    wheels.push(addWheel(body, -0.46, 0.14, -0.34, 0.14, 0.08));

    addBibPlate(body, bibNum, primary, 0.08, 0.76, 0.4, 0.36, 0.24);
    return { root, body, head, wheels, labelAnchorY: 1.7 };
  }

  // 'lawn_mower'
  const mowerHoodGeo = getExtrudeShapeGeo(
    'lawn_mower_body',
    () => {
      const s = new THREE.Shape();
      s.moveTo(-0.56, 0.28);
      s.lineTo(0.68, 0.28);
      s.quadraticCurveTo(0.76, 0.46, 0.68, 0.62);
      s.lineTo(0.04, 0.66);
      s.lineTo(-0.18, 0.46);
      s.lineTo(-0.56, 0.48);
      s.closePath();
      return s;
    },
    0.72,
    0.04,
    0.035,
    2,
    8
  );
  const deck = new THREE.Mesh(mowerHoodGeo, makeCarPaintMat('#d91e28'));
  body.add(deck);

  const bladeDeck = new THREE.Mesh(getCylGeo(0.42, 0.44, 0.1, 16), makeMat('#1e293b', 0.45, 0.7));
  bladeDeck.position.set(0.04, 0.22, 0);
  body.add(bladeDeck);

  const bag = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.36, 0.68, 0.05, 2), makeMat('#0f172a', 0.85, 0.02));
  bag.position.set(-0.74, 0.6, 0);
  body.add(bag);

  addDriver(-0.14, 0.94, primary, '#facc15');

  wheels.push(addWheel(body, 0.5, 0.2, 0.46, 0.2, 0.13));
  wheels.push(addWheel(body, 0.5, 0.2, -0.46, 0.2, 0.13));
  wheels.push(addWheel(body, -0.44, 0.28, 0.48, 0.28, 0.18));
  wheels.push(addWheel(body, -0.44, 0.28, -0.48, 0.28, 0.18));

  addBibPlate(body, bibNum, primary, 0.14, 0.44, 0.42, 0.38, 0.24);
  return { root, body, head, wheels, labelAnchorY: 1.6 };
}
