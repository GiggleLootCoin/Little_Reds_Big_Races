import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachPuffSmoke,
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
  makeWoodMat,
  type RigParts,
} from './common';

export function buildFantasyRacer(
  archetype:
    | 'dragon'
    | 'ufo_human'
    | 'hot_air_balloon'
    | 'airship'
    | 'root_tree'
    | 'smoking_tree'
    | 'mushroom'
    | 'gnome'
    | 'robot'
    | 'monster',
  primary: string,
  secondary: string,
  bibNum: number
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const head = new THREE.Group();
  body.add(head);

  if (archetype === 'ufo_human') {
    // High-Tech Anti-Gravity Saucer Piloted by a Human Driver
    const saucerBase = new THREE.Mesh(
      getCylGeo(0.82, 0.48, 0.24, 32),
      makeCarPaintMat('#94a3b8')
    );
    saucerBase.position.y = 0.76;
    body.add(saucerBase);

    // Glowing Neon Anti-Gravity Plasma Ring
    const rim = new THREE.Mesh(
      getTorusGeo(0.78, 0.09, 14, 32),
      new THREE.MeshStandardMaterial({
        color: '#00e5ff',
        emissive: new THREE.Color('#00e5ff'),
        emissiveIntensity: 1.8,
        roughness: 0.1,
        toneMapped: false,
      })
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.78;
    body.add(rim);

    // Cockpit Cockpit Tub & Control Console
    const consoleBox = new THREE.Mesh(
      getRoundedBoxGeo(0.38, 0.24, 0.32, 0.04, 2),
      makeMat('#0f172a', 0.4, 0.5)
    );
    consoleBox.position.set(0.18, 0.94, 0);
    body.add(consoleBox);

    const seat = new THREE.Mesh(
      getRoundedBoxGeo(0.36, 0.44, 0.36, 0.04, 2),
      makeMat('#1e293b', 0.6, 0.1)
    );
    seat.position.set(-0.1, 0.98, 0);
    body.add(seat);

    // Human Pilot in Flight Suit
    const humanSuit = new THREE.Mesh(getCylGeo(0.17, 0.22, 0.38, 20), makeCarPaintMat(primary));
    humanSuit.position.set(0, 1.04, 0);
    head.add(humanSuit);

    // Human Head with Natural Skin Tone & Warm Eyes
    const humanFace = new THREE.Mesh(getSphereGeo(0.18, 24, 18), makeMat('#f8c4a4', 0.5, 0));
    humanFace.position.set(0.02, 1.32, 0);
    head.add(humanFace);
    addEyePair(head, 0.15, 1.34, 0.07, 0.038, '#1e3a8a');
    addSmileMouth(head, 0.17, 1.25, 0, 0.06);

    // Aerodynamic Flight Helmet
    const pilotHelmet = new THREE.Mesh(
      cachedGeo('ufo_helmet_0205', () => new THREE.SphereGeometry(0.205, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      makeCarPaintMat('#f8fafc')
    );
    pilotHelmet.position.set(0.01, 1.33, 0);
    pilotHelmet.rotation.z = -0.15;
    head.add(pilotHelmet);

    // Polished Glass Canopy Dome
    const glassDome = new THREE.Mesh(
      cachedGeo('ufo_dome_048', () => new THREE.SphereGeometry(0.48, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeMat('#bae6fd', 0.04, 0.05, { transparent: true, opacity: 0.4, clearcoat: 1.0 })
    );
    glassDome.position.set(0, 0.88, 0);
    body.add(glassDome);

    addBibPlate(body, bibNum, primary, 0.1, 0.76, 0.8, 0.4, 0.24);
    return { root, body, head, labelAnchorY: 1.95 };
  }

  if (archetype === 'dragon') {
    // Crimson Dragon with Scaled Torso & Gold Underside
    const torso = new THREE.Mesh(getSphereGeo(0.52, 28, 20), makeCarPaintMat('#d92138'));
    torso.scale.set(1.48, 0.92, 0.92);
    torso.position.y = 0.76;
    body.add(torso);

    const belly = new THREE.Mesh(getSphereGeo(0.42, 24, 18), makeMat('#fbbf24', 0.4, 0.05));
    belly.scale.set(1.32, 0.54, 0.78);
    belly.position.set(0.04, 0.6, 0);
    body.add(belly);

    // Sculpted S-Curve Neck
    const neck = new THREE.Mesh(getCylGeo(0.18, 0.26, 0.58, 24), makeCarPaintMat('#d92138'));
    neck.position.set(0.6, 1.1, 0);
    neck.rotation.z = -0.38;
    head.add(neck);

    // Sculpted Horned Dragon Head with Snout
    const headSkull = new THREE.Mesh(getSphereGeo(0.28, 24, 18), makeCarPaintMat('#e11d48'));
    headSkull.position.set(0.78, 1.34, 0);
    head.add(headSkull);

    const snout = new THREE.Mesh(
      getRoundedBoxGeo(0.42, 0.24, 0.32, 0.04, 2),
      makeCarPaintMat('#d92138')
    );
    snout.position.set(1.0, 1.28, 0);
    head.add(snout);

    // Swept Back Gold Horns
    [-0.14, 0.14].forEach((zOff) => {
      const horn = new THREE.Mesh(getConeGeo(0.07, 0.36, 16), makeGoldMat('#fde68a'));
      horn.position.set(0.66, 1.54, zOff);
      horn.rotation.z = 0.55;
      head.add(horn);
    });

    addEyePair(head, 0.88, 1.38, 0.15, 0.058, '#f59e0b');

    // Ribbed Leather Bat Wings with Bone Struts
    const wingMat = makeMat('#f97316', 0.55, 0.08);
    const wingL = new THREE.Mesh(getRoundedBoxGeo(0.62, 0.05, 0.92, 0.02, 2), wingMat);
    wingL.position.set(-0.08, 1.18, 0.62);
    wingL.rotation.x = 0.35;
    const wingR = wingL.clone();
    wingR.position.z = -0.62;
    wingR.rotation.x = -0.35;
    body.add(wingL, wingR);

    // Tapering Spined Tail with Arrow Tip
    const tail = new THREE.Mesh(getConeGeo(0.15, 0.94, 20), makeCarPaintMat('#d92138'));
    tail.rotation.z = Math.PI * 0.52;
    tail.position.set(-0.96, 0.7, 0);
    const arrowBarb = new THREE.Mesh(getConeGeo(0.12, 0.24, 14), makeGoldMat('#fbbf24'));
    arrowBarb.position.set(-1.46, 0.76, 0);
    arrowBarb.rotation.z = -Math.PI * 0.5;
    body.add(tail, arrowBarb);

    addBibPlate(body, bibNum, primary, 0.05, 0.76, 0.48, 0.38, 0.24);
    return { root, body, head, leftArm: wingL, rightArm: wingR, tail, labelAnchorY: 1.95 };
  }

  if (archetype === 'hot_air_balloon') {
    // Woven Wicker Basket with Leather Trim
    const basket = new THREE.Mesh(
      getRoundedBoxGeo(0.48, 0.36, 0.48, 0.05, 3),
      makeWoodMat('#854d0e')
    );
    basket.position.y = 0.48;
    body.add(basket);

    // Burner Frame with Glowing Flame
    const burnerFrame = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.38, 12), makeChromeMat());
    burnerFrame.position.set(0, 0.82, 0);
    const flame = new THREE.Mesh(
      getSphereGeo(0.1, 14, 12),
      new THREE.MeshStandardMaterial({
        color: '#ffedd5',
        emissive: new THREE.Color('#f97316'),
        emissiveIntensity: 2.2,
        roughness: 0.1,
      })
    );
    flame.position.set(0, 0.94, 0);
    body.add(burnerFrame, flame);

    // Teardrop Shaped Hot Air Balloon Envelope
    const balloon = new THREE.Mesh(getSphereGeo(0.64, 32, 24), makeCarPaintMat(primary));
    balloon.scale.set(1.0, 1.25, 1.0);
    balloon.position.y = 1.62;
    body.add(balloon);

    const band = new THREE.Mesh(getCylGeo(0.65, 0.62, 0.34, 32), makeCarPaintMat(secondary));
    band.position.y = 1.6;
    body.add(band);

    addBibPlate(body, bibNum, primary, 0, 1.6, 0.66, 0.42, 0.28);
    return { root, body, labelAnchorY: 2.5 };
  }

  if (archetype === 'airship') {
    // Steampunk Brass & Mahogany Dirigible
    const hull = new THREE.Mesh(getSphereGeo(0.58, 32, 24), makeCarPaintMat(primary));
    hull.scale.set(1.95, 0.95, 0.95);
    hull.position.y = 1.32;
    body.add(hull);

    // Mahogany Gondola with Panoramic Windows
    const gondola = new THREE.Mesh(
      getRoundedBoxGeo(0.84, 0.32, 0.38, 0.05, 3),
      makeWoodMat('#78350f')
    );
    gondola.position.y = 0.68;
    body.add(gondola);

    // Counter-Rotating Brass Propellers
    const propMat = makeGoldMat('#fbbf24');
    const propHub = new THREE.Mesh(getCylGeo(0.06, 0.06, 0.08, 16), propMat);
    propHub.rotation.z = Math.PI * 0.5;
    propHub.position.set(-0.52, 0.68, 0);
    const blade1 = new THREE.Mesh(getRoundedBoxGeo(0.04, 0.52, 0.08, 0.01, 2), propMat);
    const blade2 = blade1.clone();
    blade2.rotation.x = Math.PI * 0.5;
    const prop = new THREE.Group();
    prop.position.set(-0.52, 0.68, 0);
    prop.add(propHub, blade1, blade2);
    body.add(prop);

    addBibPlate(body, bibNum, primary, 0, 1.32, 0.55, 0.46, 0.28);
    return { root, body, propellers: [prop], labelAnchorY: 2.2 };
  }

  if (archetype === 'root_tree' || archetype === 'smoking_tree') {
    // Sculpted Gnarled Bark Trunk with Organic Roots
    const trunk = new THREE.Mesh(getCylGeo(0.3, 0.42, 1.05, 24), makeWoodMat('#5c3818'));
    trunk.position.y = 0.88;
    body.add(trunk);

    // Multi-Layer Lush Green Crown Spheres
    const crown1 = new THREE.Mesh(getSphereGeo(0.6, 28, 20), makeMat('#2f9e44', 0.8, 0));
    crown1.position.set(0, 1.56, 0);
    const crown2 = new THREE.Mesh(getSphereGeo(0.46, 24, 18), makeMat('#40c057', 0.8, 0));
    crown2.position.set(0.24, 1.76, 0.2);
    const crown3 = crown2.clone();
    crown3.position.set(-0.24, 1.7, -0.2);
    body.add(crown1, crown2, crown3);

    addEyePair(head, 0.32, 1.04, 0.13, 0.062, '#141414');
    addSmileMouth(head, 0.34, 0.88, 0, 0.11);

    // Scuttling Root Legs with Natural Joints
    const fl = makeLimbPivot(body, 0.18, 0.44, 0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const fr = makeLimbPivot(body, 0.18, 0.44, -0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const rl = makeLimbPivot(body, -0.2, 0.44, 0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const rr = makeLimbPivot(body, -0.2, 0.44, -0.24, 0.1, 0.06, 0.44, '#4a2c13');

    let puffOrbs: THREE.Object3D[] | undefined;
    if (archetype === 'smoking_tree') {
      const chimney = new THREE.Mesh(getCylGeo(0.09, 0.1, 0.42, 16), makeChromeMat());
      chimney.position.set(-0.08, 2.12, 0);
      body.add(chimney);
      puffOrbs = attachPuffSmoke(body, -0.08, 2.38, '#f1f5f9', 4);
    }

    addBibPlate(body, bibNum, primary, 0, 0.84, 0.4, 0.36, 0.24);
    return {
      root,
      body,
      head,
      leftLeg: fl,
      rightLeg: fr,
      rearLeftLeg: rl,
      rearRightLeg: rr,
      puffOrbs,
      labelAnchorY: archetype === 'smoking_tree' ? 2.6 : 2.3,
    };
  }

  if (archetype === 'mushroom') {
    // Velvety Toadstool with Gills & Spots
    const stem = new THREE.Mesh(getCylGeo(0.3, 0.38, 0.78, 28), makeMat('#fff8ed', 0.6, 0));
    stem.position.y = 0.52;
    body.add(stem);

    const cap = new THREE.Mesh(
      cachedGeo('mushroom_cap_066', () => new THREE.SphereGeometry(0.66, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      makeCarPaintMat('#e62235')
    );
    cap.position.y = 0.92;
    body.add(cap);

    // Cream Spots
    const spotMat = makeMat('#fffdf8', 0.35, 0);
    [[0.38, 1.18, 0.28], [-0.32, 1.2, -0.28], [0.12, 1.46, -0.1], [-0.36, 1.14, 0.3]].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(getSphereGeo(0.12, 14, 12), spotMat);
      sp.position.set(sx, sy, sz);
      body.add(sp);
    });

    addEyePair(head, 0.31, 0.66, 0.13, 0.058);
    addSmileMouth(head, 0.32, 0.5, 0, 0.1);

    const ll = makeLimbPivot(body, 0, 0.2, 0.15, 0.08, 0.06, 0.2, '#fff8ed', '#b45309');
    const rl = makeLimbPivot(body, 0, 0.2, -0.15, 0.08, 0.06, 0.2, '#fff8ed', '#b45309');

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.37, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, labelAnchorY: 1.85 };
  }

  if (archetype === 'gnome') {
    // Sunny Backyard Garden Gnome with Blue Tunic, Red Pointed Hat & Flowing Beard
    const coat = new THREE.Mesh(getCylGeo(0.26, 0.35, 0.6, 24), makeMat('#2572d6', 0.65, 0));
    coat.position.y = 0.58;
    body.add(coat);

    const face = new THREE.Mesh(getSphereGeo(0.25, 24, 18), makeMat('#fcc9a8', 0.5, 0));
    face.position.y = 1.02;
    head.add(face);

    const beard = new THREE.Mesh(getConeGeo(0.24, 0.46, 20), makeFurMat('#ffffff', '#ffffff', 0.8));
    beard.rotation.x = Math.PI;
    beard.position.set(0.16, 0.8, 0);
    head.add(beard);

    const hat = new THREE.Mesh(getConeGeo(0.28, 0.66, 24), makeCarPaintMat('#e11d48'));
    hat.position.set(-0.04, 1.46, 0);
    hat.rotation.z = 0.18;
    head.add(hat);

    addEyePair(head, 0.22, 1.06, 0.1, 0.048);

    const ll = makeLimbPivot(body, 0, 0.3, 0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const rl = makeLimbPivot(body, 0, 0.3, -0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const lArm = makeLimbPivot(body, 0.07, 0.76, 0.3, 0.07, 0.05, 0.32, '#2572d6');
    const rArm = makeLimbPivot(body, 0.07, 0.76, -0.3, 0.07, 0.05, 0.32, '#2572d6');

    addBibPlate(body, bibNum, primary, 0, 0.58, 0.33, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.05 };
  }

  if (archetype === 'robot') {
    // Retro-Futuristic Beveled Robot with Glowing Core & Antenna
    const torso = new THREE.Mesh(
      getRoundedBoxGeo(0.6, 0.68, 0.6, 0.06, 3),
      makeCarPaintMat('#38bdf8')
    );
    torso.position.y = 0.76;
    body.add(torso);

    const botHead = new THREE.Mesh(
      getRoundedBoxGeo(0.48, 0.42, 0.46, 0.06, 3),
      makeChromeMat()
    );
    botHead.position.y = 1.34;
    head.add(botHead);

    // Glowing Cyan Visor
    const visor = new THREE.Mesh(
      getRoundedBoxGeo(0.08, 0.15, 0.36, 0.02, 2),
      new THREE.MeshStandardMaterial({
        color: '#22d3ee',
        emissive: new THREE.Color('#06b6d4'),
        emissiveIntensity: 1.6,
        roughness: 0.1,
      })
    );
    visor.position.set(0.24, 1.36, 0);
    head.add(visor);

    // Chrome Antenna with Golden Beacon
    const antenna = new THREE.Mesh(getCylGeo(0.025, 0.025, 0.28, 14), makeChromeMat());
    antenna.position.set(0, 1.66, 0);
    const orb = new THREE.Mesh(
      getSphereGeo(0.07, 14, 12),
      new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: new THREE.Color('#fbbf24'),
        emissiveIntensity: 1.2,
        roughness: 0.1,
      })
    );
    orb.position.set(0, 1.82, 0);
    head.add(antenna, orb);

    const ll = makeLimbPivot(body, 0, 0.44, 0.18, 0.09, 0.08, 0.44, '#64748b', '#0f172a');
    const rl = makeLimbPivot(body, 0, 0.44, -0.18, 0.09, 0.08, 0.44, '#64748b', '#0f172a');
    const lArm = makeLimbPivot(body, 0, 1.02, 0.36, 0.08, 0.06, 0.42, '#94a3b8');
    const rArm = makeLimbPivot(body, 0, 1.02, -0.36, 0.08, 0.06, 0.42, '#94a3b8');

    addBibPlate(body, bibNum, primary, 0, 0.76, 0.32, 0.36, 0.24);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.05 };
  }

  // 'monster' - Goofy Fuzzy Monster with Ribbed Horns
  const belly = new THREE.Mesh(getSphereGeo(0.54, 28, 20), makeFurMat('#8b2cf5', '#c084fc', 0.85));
  belly.scale.set(1.0, 1.22, 1.0);
  belly.position.y = 0.86;
  body.add(belly);

  const spot = new THREE.Mesh(getSphereGeo(0.34, 20, 16), makeFurMat('#3bff9a', '#86efac', 0.85));
  spot.position.set(0.26, 0.76, 0);
  body.add(spot);

  // Ribbed Yellow Curved Horns
  const hornMat = makeGoldMat('#fde047');
  [-0.24, 0.24].forEach((zOff) => {
    const horn = new THREE.Mesh(getConeGeo(0.09, 0.3, 16), hornMat);
    horn.position.set(0, 1.5, zOff);
    head.add(horn);
  });

  addEyePair(head, 0.42, 1.1, 0.17, 0.092, '#f43f5e');
  addSmileMouth(head, 0.45, 0.86, 0, 0.17, '#0f172a');

  const ll = makeLimbPivot(body, 0, 0.36, 0.22, 0.12, 0.1, 0.36, '#8b2cf5', '#3bff9a');
  const rl = makeLimbPivot(body, 0, 0.36, -0.22, 0.12, 0.1, 0.36, '#8b2cf5', '#3bff9a');
  const lArm = makeLimbPivot(body, 0.08, 0.96, 0.48, 0.09, 0.07, 0.44, '#8b2cf5');
  const rArm = makeLimbPivot(body, 0.08, 0.96, -0.48, 0.09, 0.07, 0.44, '#8b2cf5');

  addBibPlate(body, bibNum, primary, 0, 0.78, 0.54, 0.38, 0.26);
  return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.95 };
}
