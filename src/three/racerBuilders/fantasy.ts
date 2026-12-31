import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  addWheel,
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
  makeGlazeMat,
  makeGoldMat,
  makeLimbPivot,
  makeMat,
  makeWoodMat,
  type RigParts,
} from './common';

function pick<T>(list: readonly T[], v: number): T {
  return list[Math.abs(v) % list.length];
}

export function buildFantasyRacer(
  archetype:
    | 'dragon'
    | 'ufo_human'
    | 'hot_air_balloon'
    | 'airship'
    | 'root_tree'
    | 'smoking_tree'
    | 'mushroom'
    | 'banana'
    | 'doughnut'
    | 'wizard'
    | 'detective'
    | 'candle_car'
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
  const v = Math.max(0, bibNum - 1);
  const armColors = ['#f59e0b', '#38bdf8', '#ec4899', '#10b981', '#8b5cf6', '#f43f5e', '#06b6d4', '#84cc16'];
  const shoeColors = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#e11d48'];
  const armHex = pick(armColors, v);
  const shoeHex = pick(shoeColors, v + 2);

  if (archetype === 'ufo_human') {
    // High-tech anti-gravity saucer piloted strictly by a HUMAN pilot (zero aliens!)
    const hulls = ['#94a3b8', '#e2e8f0', '#475569', '#334155', '#cbd5e1', '#64748b'];
    const glowRings = ['#00e5ff', '#38bdf8', '#22d3ee', '#f59e0b', '#a855f7', '#34d399', '#fb7185', '#facc15'];
    const skinTones = ['#f8c4a4', '#e0ac69', '#c68642', '#8d5524', '#fcd5bd', '#d19a6b'];
    const helmetColors = ['#f8fafc', '#ef4444', '#f59e0b', '#2563eb', '#10b981', '#ec4899'];

    const hullHex = pick(hulls, v);
    const ringHex = pick(glowRings, v);
    const skinHex = pick(skinTones, v);
    const helmHex = pick(helmetColors, v);

    const saucerBase = new THREE.Mesh(getCylGeo(0.84, 0.5, 0.24, 32), makeCarPaintMat(hullHex));
    saucerBase.position.y = 0.76;
    body.add(saucerBase);

    const saucerTopRing = new THREE.Mesh(getCylGeo(0.56, 0.78, 0.14, 32), makeCarPaintMat(primary));
    saucerTopRing.position.y = 0.9;
    body.add(saucerTopRing);

    // Glowing anti-gravity plasma ring + stabilizer fins
    const rim = new THREE.Mesh(
      getTorusGeo(0.8, 0.085, 14, 32),
      new THREE.MeshStandardMaterial({
        color: ringHex,
        emissive: new THREE.Color(ringHex),
        emissiveIntensity: 1.7,
        roughness: 0.1,
        toneMapped: false,
      })
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.78;
    body.add(rim);

    // Underside landing thruster pods
    [0, 1, 2, 3].forEach((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const pod = new THREE.Mesh(getSphereGeo(0.09, 12, 10), makeChromeMat());
      pod.position.set(Math.cos(a) * 0.55, 0.62, Math.sin(a) * 0.55);
      body.add(pod);
    });

    // Cockpit console & pilot seat
    const consoleBox = new THREE.Mesh(getRoundedBoxGeo(0.36, 0.22, 0.34, 0.04, 2), makeMat('#0f172a', 0.4, 0.5));
    consoleBox.position.set(0.2, 0.95, 0);
    const seat = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.44, 0.34, 0.04, 2), makeMat('#1e293b', 0.6, 0.1));
    seat.position.set(-0.12, 1.0, 0);
    body.add(consoleBox, seat);

    // HUMAN Pilot in flight suit & open-face aviation helmet
    const humanSuit = new THREE.Mesh(getCylGeo(0.16, 0.22, 0.38, 20), makeCarPaintMat(primary));
    humanSuit.position.set(0, 1.06, 0);
    head.add(humanSuit);

    const humanFace = new THREE.Mesh(getSphereGeo(0.18, 24, 18), makeMat(skinHex, 0.5, 0));
    humanFace.position.set(0.02, 1.34, 0);
    head.add(humanFace);
    addEyePair(head, 0.15, 1.36, 0.07, 0.036, '#1e3a8a');
    addSmileMouth(head, 0.17, 1.27, 0, 0.06);

    const pilotHelmet = new THREE.Mesh(
      cachedGeo('ufo_helmet_0205', () => new THREE.SphereGeometry(0.205, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      makeCarPaintMat(helmHex)
    );
    pilotHelmet.position.set(0.01, 1.35, 0);
    pilotHelmet.rotation.z = -0.15;
    head.add(pilotHelmet);

    // Clear glass canopy dome
    const glassDome = new THREE.Mesh(
      cachedGeo('ufo_dome_050', () => new THREE.SphereGeometry(0.5, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeMat('#bae6fd', 0.04, 0.05, { transparent: true, opacity: 0.34, clearcoat: 1.0 })
    );
    glassDome.position.set(0, 0.9, 0);
    body.add(glassDome);

    addBibPlate(body, bibNum, primary, 0.1, 0.76, 0.82, 0.4, 0.24);
    return { root, body, head, labelAnchorY: 1.98 };
  }

  if (archetype === 'dragon') {
    // 10 distinct dragon colorways (scales, belly, wings, horns, eye glow)
    const palettes = [
      ['#d92138', '#fbbf24', '#f97316', '#fde68a', '#f59e0b'],
      ['#059669', '#fde68a', '#34d399', '#fef08a', '#facc15'],
      ['#1d4ed8', '#bae6fd', '#38bdf8', '#e0f2fe', '#7dd3fc'],
      ['#7c3aed', '#f5d0fe', '#c084fc', '#fde68a', '#f472b6'],
      ['#ea580c', '#fef08a', '#fb923c', '#fde047', '#fef08a'],
      ['#0f172a', '#cbd5e1', '#dc2626', '#fbbf24', '#ef4444'],
      ['#be185d', '#fbcfe8', '#f472b6', '#fde68a', '#fbcfe8'],
      ['#b45309', '#fef3c7', '#fbbf24', '#fffbeb', '#fde047'],
      ['#0e7490', '#cffafe', '#22d3ee', '#fde68a', '#67e8f9'],
      ['#4d7c0f', '#ecfccb', '#a3e635', '#fef08a', '#fde047'],
    ] as const;
    const [scaleHex, bellyHex, wingHex, hornHex, eyeHex] = pick(palettes, v);

    const torso = new THREE.Mesh(getSphereGeo(0.52, 28, 20), makeCarPaintMat(scaleHex));
    torso.scale.set(1.48, 0.92, 0.92);
    torso.position.y = 0.78;
    body.add(torso);

    const belly = new THREE.Mesh(getSphereGeo(0.42, 24, 18), makeMat(bellyHex, 0.4, 0.05));
    belly.scale.set(1.32, 0.54, 0.78);
    belly.position.set(0.04, 0.62, 0);
    body.add(belly);

    // Dorsal ridge spikes along back
    const spikeMat = makeGoldMat(hornHex);
    [-0.4, -0.14, 0.12, 0.36].forEach((sx, i) => {
      const sp = new THREE.Mesh(getConeGeo(0.065, 0.24 - i * 0.02, 12), spikeMat);
      sp.position.set(sx, 1.24 + (i === 1 ? 0.04 : 0), 0);
      sp.rotation.z = 0.3;
      body.add(sp);
    });

    // Sculpted neck, horned skull & snout
    const neck = new THREE.Mesh(getCylGeo(0.18, 0.26, 0.58, 24), makeCarPaintMat(scaleHex));
    neck.position.set(0.6, 1.12, 0);
    neck.rotation.z = -0.38;
    head.add(neck);

    const headSkull = new THREE.Mesh(getSphereGeo(0.28, 24, 18), makeCarPaintMat(scaleHex));
    headSkull.position.set(0.78, 1.36, 0);
    head.add(headSkull);

    const snout = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.24, 0.32, 0.04, 2), makeCarPaintMat(scaleHex));
    snout.position.set(1.0, 1.3, 0);
    head.add(snout);

    [-0.14, 0.14].forEach((zOff) => {
      const horn = new THREE.Mesh(getConeGeo(0.07, 0.38, 16), makeGoldMat(hornHex));
      horn.position.set(0.66, 1.56, zOff);
      horn.rotation.z = 0.55;
      head.add(horn);
    });

    addEyePair(head, 0.88, 1.4, 0.15, 0.058, eyeHex);

    // Ribbed leather bat wings with bone spars
    const wingMat = makeMat(wingHex, 0.52, 0.08);
    const sparMat = makeCarPaintMat(scaleHex);
    const wingL = new THREE.Group();
    wingL.position.set(-0.08, 1.18, 0.5);
    const memL = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.05, 0.94, 0.02, 2), wingMat);
    memL.position.set(-0.06, 0.06, 0.38);
    memL.rotation.x = 0.3;
    const sparL = new THREE.Mesh(getCylGeo(0.035, 0.045, 0.98, 10), sparMat);
    sparL.rotation.x = Math.PI * 0.5 - 0.3;
    sparL.position.set(0.24, 0.08, 0.38);
    wingL.add(memL, sparL);

    const wingR = wingL.clone();
    wingR.position.z = -0.5;
    wingR.scale.z = -1;
    body.add(wingL, wingR);

    // Tapering tail with barb
    const tail = new THREE.Mesh(getConeGeo(0.15, 0.96, 20), makeCarPaintMat(scaleHex));
    tail.rotation.z = Math.PI * 0.52;
    tail.position.set(-0.96, 0.72, 0);
    const arrowBarb = new THREE.Mesh(getConeGeo(0.12, 0.26, 14), makeGoldMat(hornHex));
    arrowBarb.position.set(-1.46, 0.78, 0);
    arrowBarb.rotation.z = -Math.PI * 0.5;
    body.add(tail, arrowBarb);

    addBibPlate(body, bibNum, primary, 0.05, 0.78, 0.48, 0.38, 0.24);
    return { root, body, head, leftArm: wingL, rightArm: wingR, tail, labelAnchorY: 2.02 };
  }

  if (archetype === 'hot_air_balloon') {
    const stripeAccents = ['#facc15', '#ffffff', '#38bdf8', '#fb7185', '#34d399', '#f97316'];
    const stripeHex = pick(stripeAccents, v);

    // Woven wicker basket with corner ropes
    const basket = new THREE.Mesh(getRoundedBoxGeo(0.5, 0.38, 0.5, 0.05, 3), makeWoodMat('#854d0e'));
    basket.position.y = 0.46;
    body.add(basket);

    const ropeMat = makeMat('#a16207', 0.85, 0);
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([rx, rz]) => {
      const rope = new THREE.Mesh(getCylGeo(0.015, 0.015, 0.58, 8), ropeMat);
      rope.position.set(rx, 0.88, rz);
      body.add(rope);
    });

    // Burner flame
    const flame = new THREE.Mesh(
      getSphereGeo(0.11, 14, 12),
      new THREE.MeshStandardMaterial({
        color: '#ffedd5',
        emissive: new THREE.Color('#f97316'),
        emissiveIntensity: 2.4,
        roughness: 0.1,
      })
    );
    flame.position.set(0, 0.96, 0);
    body.add(flame);

    // Teardrop multi-gore striped envelope
    const balloon = new THREE.Mesh(getSphereGeo(0.66, 32, 24), makeCarPaintMat(primary));
    balloon.scale.set(1.0, 1.26, 1.0);
    balloon.position.y = 1.66;
    body.add(balloon);

    const band = new THREE.Mesh(getCylGeo(0.67, 0.63, 0.3, 32), makeCarPaintMat(secondary));
    band.position.y = 1.64;
    const crownBand = new THREE.Mesh(getCylGeo(0.52, 0.6, 0.2, 32), makeCarPaintMat(stripeHex));
    crownBand.position.y = 2.02;
    body.add(band, crownBand);

    // Vertical gore ribs
    for (let i = 0; i < 4; i++) {
      const rib = new THREE.Mesh(getTorusGeo(0.66, 0.032, 8, 28), makeCarPaintMat(i % 2 === 0 ? secondary : stripeHex));
      rib.scale.set(1.0, 1.25, 1.0);
      rib.rotation.y = (i / 4) * Math.PI;
      rib.position.y = 1.66;
      body.add(rib);
    }

    addBibPlate(body, bibNum, primary, 0, 1.64, 0.68, 0.42, 0.28);
    return { root, body, labelAnchorY: 2.65 };
  }

  if (archetype === 'airship') {
    const woodHulls = ['#78350f', '#5c2d16', '#3e2723', '#6b4226'];
    const gondHex = pick(woodHulls, v);

    // Sleek ribbed dirigible envelope
    const hull = new THREE.Mesh(getSphereGeo(0.58, 32, 24), makeCarPaintMat(primary));
    hull.scale.set(2.0, 0.94, 0.94);
    hull.position.y = 1.34;
    body.add(hull);

    // Brass structural bands around dirigible hull
    [-0.55, 0, 0.55].forEach((bx) => {
      const bScale = bx === 0 ? 1.0 : 0.86;
      const ring = new THREE.Mesh(getTorusGeo(0.54 * bScale, 0.032, 10, 28), makeGoldMat('#fbbf24'));
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(bx, 1.34, 0);
      body.add(ring);
    });

    // Tail stabilizer fins (cruciform)
    const finMat = makeCarPaintMat(secondary);
    const finV = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.88, 0.06, 0.02, 2), finMat);
    finV.position.set(-0.92, 1.34, 0);
    const finH = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.06, 0.92, 0.02, 2), finMat);
    finH.position.set(-0.92, 1.34, 0);
    body.add(finV, finH);

    // Suspended wooden gondola with glowing portholes
    const gondola = new THREE.Mesh(getRoundedBoxGeo(0.88, 0.34, 0.4, 0.05, 3), makeWoodMat(gondHex));
    gondola.position.y = 0.66;
    body.add(gondola);

    const winMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.9,
    });
    [-0.22, 0, 0.22].forEach((wx) => {
      const wL = new THREE.Mesh(getSphereGeo(0.05, 10, 8), winMat);
      wL.position.set(wx, 0.68, 0.2);
      const wR = wL.clone();
      wR.position.z = -0.2;
      body.add(wL, wR);
    });

    // Twin side-mounted brass propellers
    const propMat = makeGoldMat('#fbbf24');
    const propellers: THREE.Object3D[] = [];
    [-0.3, 0.3].forEach((pz) => {
      const prop = new THREE.Group();
      prop.position.set(-0.48, 0.68, pz);
      const hub = new THREE.Mesh(getCylGeo(0.05, 0.05, 0.08, 12), propMat);
      hub.rotation.z = Math.PI * 0.5;
      const b1 = new THREE.Mesh(getRoundedBoxGeo(0.03, 0.42, 0.07, 0.01, 2), propMat);
      const b2 = b1.clone();
      b2.rotation.x = Math.PI * 0.5;
      prop.add(hub, b1, b2);
      body.add(prop);
      propellers.push(prop);
    });

    addBibPlate(body, bibNum, primary, 0, 1.34, 0.56, 0.46, 0.28);
    return { root, body, propellers, labelAnchorY: 2.25 };
  }

  if (archetype === 'root_tree' || archetype === 'smoking_tree') {
    const trunk = new THREE.Mesh(getCylGeo(0.3, 0.42, 1.05, 24), makeWoodMat('#5c3818'));
    trunk.position.y = 0.88;
    body.add(trunk);

    const crown1 = new THREE.Mesh(getSphereGeo(0.6, 28, 20), makeMat('#2f9e44', 0.8, 0));
    crown1.position.set(0, 1.56, 0);
    const crown2 = new THREE.Mesh(getSphereGeo(0.46, 24, 18), makeMat('#40c057', 0.8, 0));
    crown2.position.set(0.24, 1.76, 0.2);
    const crown3 = crown2.clone();
    crown3.position.set(-0.24, 1.7, -0.2);
    body.add(crown1, crown2, crown3);

    addEyePair(head, 0.32, 1.04, 0.13, 0.062, '#141414');
    addSmileMouth(head, 0.34, 0.88, 0, 0.11);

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
    const stem = new THREE.Mesh(getCylGeo(0.3, 0.38, 0.78, 28), makeMat('#fff8ed', 0.6, 0));
    stem.position.y = 0.52;
    body.add(stem);

    const capColors = ['#e62235', '#7c3aed', '#f97316', '#0ea5e9', '#ec4899'];
    const cap = new THREE.Mesh(
      cachedGeo('mushroom_cap_066', () => new THREE.SphereGeometry(0.66, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58)),
      makeCarPaintMat(pick(capColors, v))
    );
    cap.position.y = 0.92;
    body.add(cap);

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

  if (archetype === 'banana') {
    const bananaBody = new THREE.Mesh(getTorusGeo(0.45, 0.22, 10, 24, Math.PI * 1.1), makeCarPaintMat('#facc15'));
    bananaBody.position.y = 0.72;
    bananaBody.rotation.z = 0.35;
    body.add(bananaBody);

    const stemTip = new THREE.Mesh(getCylGeo(0.06, 0.08, 0.2, 10), makeMat('#713f12', 0.8, 0));
    stemTip.position.set(-0.35, 1.12, 0);
    body.add(stemTip);

    addEyePair(head, 0.28, 0.76, 0.14, 0.052);
    addSmileMouth(head, 0.29, 0.62, 0, 0.09);

    const ll = makeLimbPivot(body, 0, 0.26, 0.16, 0.07, 0.05, 0.32, '#facc15', shoeHex);
    const rl = makeLimbPivot(body, 0, 0.26, -0.16, 0.07, 0.05, 0.32, '#facc15', shoeHex);
    const lArm = makeLimbPivot(body, 0, 0.82, 0.28, 0.06, 0.04, 0.32, armHex);
    const rArm = makeLimbPivot(body, 0, 0.82, -0.28, 0.06, 0.04, 0.32, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.72, 0.32, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.85 };
  }

  if (archetype === 'doughnut') {
    const frostings = ['#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#3b82f6'];
    const frostHex = pick(frostings, v);

    const dough = new THREE.Mesh(getTorusGeo(0.42, 0.22, 16, 30), makeMat('#f3c57b', 0.65, 0.04));
    dough.position.y = 0.72;
    dough.rotation.x = Math.PI * 0.5;
    body.add(dough);

    const icing = new THREE.Mesh(getTorusGeo(0.43, 0.17, 14, 28), makeGlazeMat(frostHex));
    icing.position.set(0, 0.79, 0);
    icing.rotation.x = Math.PI * 0.5;
    body.add(icing);

    // Glossy icing drip beads & vibrant multi-color sprinkles
    const dripMat = makeGlazeMat(frostHex);
    for (let s = 0; s < 14; s++) {
      const ang = (s / 14) * Math.PI * 2;
      if (s % 2 === 0) {
        const drip = new THREE.Mesh(getSphereGeo(0.068, 10, 8), dripMat);
        drip.scale.set(0.85, 1.35, 0.85);
        drip.position.set(Math.cos(ang) * 0.56, 0.7, Math.sin(ang) * 0.56);
        body.add(drip);
      }
      const sp = new THREE.Mesh(getRoundedBoxGeo(0.09, 0.032, 0.032, 0.01, 1), makeGlazeMat(pick(['#ffffff', '#fbbf24', '#38bdf8', '#ef4444', '#a855f7'], s + v)));
      sp.position.set(Math.cos(ang) * 0.39, 0.94, Math.sin(ang) * 0.39);
      sp.rotation.y = ang + 0.5;
      body.add(sp);
    }

    // Playful whipped-cream rosette & glossy cherry perched on the icing rim (not floating over the hole)
    const creamDot = new THREE.Mesh(getConeGeo(0.11, 0.12, 12), makeMat('#fffdf7', 0.45, 0));
    creamDot.position.set(0.36, 0.95, 0.18);
    const cherry = new THREE.Mesh(getSphereGeo(0.095, 14, 12), makeGlazeMat('#dc2626'));
    cherry.position.set(0.36, 1.04, 0.18);
    const cherryStem = new THREE.Mesh(getCylGeo(0.012, 0.012, 0.16, 6), makeMat('#3f2314', 0.85, 0));
    cherryStem.position.set(0.39, 1.15, 0.18);
    cherryStem.rotation.z = -0.35;
    body.add(creamDot, cherry, cherryStem);

    addEyePair(head, 0.26, 0.76, 0.16, 0.052);
    addSmileMouth(head, 0.27, 0.64, 0, 0.08);

    const ll = makeLimbPivot(body, 0, 0.28, 0.16, 0.07, 0.05, 0.3, frostHex, shoeHex);
    const rl = makeLimbPivot(body, 0, 0.28, -0.16, 0.07, 0.05, 0.3, frostHex, shoeHex);
    const lArm = makeLimbPivot(body, 0, 0.76, 0.28, 0.06, 0.04, 0.28, armHex);
    const rArm = makeLimbPivot(body, 0, 0.76, -0.28, 0.06, 0.04, 0.28, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.72, 0.66, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.85 };
  }

  if (archetype === 'wizard') {
    const robe = new THREE.Mesh(getCylGeo(0.24, 0.38, 0.72, 24), makeMat(primary, 0.7, 0.05));
    robe.position.y = 0.58;
    body.add(robe);

    const face = new THREE.Mesh(getSphereGeo(0.22, 22, 18), makeMat('#fcd5bd', 0.5, 0));
    face.position.y = 1.04;
    head.add(face);

    const beard = new THREE.Mesh(getConeGeo(0.26, 0.5, 20), makeMat('#ffffff', 0.8, 0));
    beard.rotation.x = Math.PI;
    beard.position.set(0.14, 0.82, 0);
    head.add(beard);

    const hatBrim = new THREE.Mesh(getCylGeo(0.42, 0.44, 0.04, 22), makeCarPaintMat(secondary));
    hatBrim.position.set(0, 1.2, 0);
    const hatBand = new THREE.Mesh(getCylGeo(0.265, 0.265, 0.08, 22), makeGoldMat('#fbbf24'));
    hatBand.position.set(0, 1.24, 0);
    const hat = new THREE.Mesh(getConeGeo(0.26, 0.72, 22), makeCarPaintMat(secondary));
    hat.position.set(-0.02, 1.54, 0);
    hat.rotation.z = 0.2;
    head.add(hatBrim, hatBand, hat);

    // Magic staff
    const staff = new THREE.Mesh(getCylGeo(0.03, 0.03, 1.2, 10), makeMat('#5c3c1e', 0.8, 0.1));
    staff.position.set(0.35, 0.75, 0.25);
    body.add(staff);
    const crystal = new THREE.Mesh(
      getSphereGeo(0.08, 14, 12),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 2.0, roughness: 0.1 })
    );
    crystal.position.set(0.35, 1.32, 0.25);
    body.add(crystal);

    addEyePair(head, 0.2, 1.08, 0.09, 0.042);

    const ll = makeLimbPivot(body, 0, 0.25, 0.14, 0.08, 0.06, 0.3, primary, shoeHex);
    const rl = makeLimbPivot(body, 0, 0.25, -0.14, 0.08, 0.06, 0.3, primary, shoeHex);
    const lArm = makeLimbPivot(body, 0.05, 0.78, 0.28, 0.06, 0.05, 0.34, armHex);
    const rArm = makeLimbPivot(body, 0.05, 0.78, -0.28, 0.06, 0.05, 0.34, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.32, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.1 };
  }

  if (archetype === 'detective') {
    const coat = new THREE.Mesh(getCylGeo(0.26, 0.36, 0.68, 24), makeMat('#334155', 0.6, 0.1));
    coat.position.y = 0.6;
    body.add(coat);

    // Trench coat belt & brass buckle
    const belt = new THREE.Mesh(getCylGeo(0.305, 0.32, 0.08, 20), makeMat('#1e293b', 0.45, 0.15));
    belt.position.y = 0.56;
    const buckle = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.1, 0.12, 0.015, 1), makeGoldMat('#fbbf24'));
    buckle.position.set(0.31, 0.56, 0);
    body.add(belt, buckle);

    const face = new THREE.Mesh(getSphereGeo(0.22, 22, 18), makeMat('#eac086', 0.5, 0));
    face.position.y = 1.04;
    head.add(face);

    // Fedora hat with contrasting band
    const fedoraBrim = new THREE.Mesh(getCylGeo(0.32, 0.32, 0.04, 20), makeMat('#1e293b', 0.5, 0.1));
    fedoraBrim.position.y = 1.24;
    const fedoraBand = new THREE.Mesh(getCylGeo(0.225, 0.228, 0.055, 18), makeGoldMat('#d97706'));
    fedoraBand.position.y = 1.28;
    const fedoraCrown = new THREE.Mesh(getCylGeo(0.2, 0.22, 0.22, 18), makeMat('#1e293b', 0.5, 0.1));
    fedoraCrown.position.y = 1.36;
    head.add(fedoraBrim, fedoraBand, fedoraCrown);

    addEyePair(head, 0.2, 1.06, 0.09, 0.042);
    addSmileMouth(head, 0.21, 0.94, 0, 0.07);

    const ll = makeLimbPivot(body, 0, 0.28, 0.14, 0.08, 0.06, 0.32, '#1e293b', shoeHex);
    const rl = makeLimbPivot(body, 0, 0.28, -0.14, 0.08, 0.06, 0.32, '#1e293b', shoeHex);
    const lArm = makeLimbPivot(body, 0.06, 0.8, 0.28, 0.07, 0.05, 0.35, '#334155');
    const rArm = makeLimbPivot(body, 0.06, 0.8, -0.28, 0.07, 0.05, 0.35, '#334155');

    // Classic brass magnifying glass held in the detective's right hand
    const magHandle = new THREE.Mesh(getCylGeo(0.02, 0.022, 0.18, 8), makeWoodMat('#5c3818'));
    magHandle.position.set(0.16, -0.24, 0.02);
    magHandle.rotation.z = -0.6;
    const magRim = new THREE.Mesh(getTorusGeo(0.1, 0.018, 8, 16), makeGoldMat('#fbbf24'));
    magRim.position.set(0.27, -0.16, 0.02);
    magRim.rotation.y = Math.PI * 0.5;
    const magLens = new THREE.Mesh(
      getCylGeo(0.09, 0.09, 0.02, 14),
      makeMat('#bae6fd', 0.05, 0.08, { transparent: true, opacity: 0.45 })
    );
    magLens.rotation.z = Math.PI * 0.5;
    magLens.position.set(0.27, -0.16, 0.02);
    rArm.add(magHandle, magRim, magLens);

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.34, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.0 };
  }

  if (archetype === 'candle_car') {
    // Ornate brass candle holder saucer base
    const saucer = new THREE.Mesh(getCylGeo(0.56, 0.46, 0.14, 24), makeGoldMat('#d4af37'));
    saucer.position.y = 0.22;
    body.add(saucer);

    const candleWax = new THREE.Mesh(getCylGeo(0.32, 0.35, 0.78, 24), makeGlazeMat('#fef3c7'));
    candleWax.position.y = 0.62;
    body.add(candleWax);

    // Sculpted melted wax drips around the upper rim
    const dripMat = makeGlazeMat('#fff8dc');
    for (let d = 0; d < 6; d++) {
      const ang = (d / 6) * Math.PI * 2;
      const dLen = 0.16 + (d % 3) * 0.08;
      const drip = new THREE.Mesh(getCylGeo(0.036, 0.028, dLen, 8), dripMat);
      drip.position.set(Math.cos(ang) * 0.32, 0.96 - dLen * 0.5, Math.sin(ang) * 0.32);
      body.add(drip);
    }

    // Wick & dual-layer flickering flame core + outer glow halo
    const wick = new THREE.Mesh(getCylGeo(0.024, 0.024, 0.14, 8), makeMat('#1c1917', 0.9, 0));
    wick.position.y = 1.07;
    const flameOuter = new THREE.Mesh(
      getConeGeo(0.14, 0.34, 14),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: new THREE.Color('#ea580c'), emissiveIntensity: 2.0, roughness: 0.1, transparent: true, opacity: 0.85 })
    );
    flameOuter.position.y = 1.28;
    const flameCore = new THREE.Mesh(
      getSphereGeo(0.075, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fde047'), emissiveIntensity: 2.6, roughness: 0.05 })
    );
    flameCore.position.y = 1.2;
    body.add(wick, flameOuter, flameCore);

    // Proper alloy racing wheels via shared wheel helper
    const wheels: THREE.Object3D[] = [
      addWheel(body, 0.42, 0.2, 0.48, 0.2, 0.12, '#fbbf24'),
      addWheel(body, 0.42, 0.2, -0.48, 0.2, 0.12, '#fbbf24'),
      addWheel(body, -0.42, 0.2, 0.48, 0.2, 0.12, '#fbbf24'),
      addWheel(body, -0.42, 0.2, -0.48, 0.2, 0.12, '#fbbf24'),
    ];

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.37, 0.32, 0.2);
    return { root, body, head, wheels, labelAnchorY: 1.78 };
  }

  if (archetype === 'gnome') {
    const coatHex = primary;
    const hatHex = secondary;
    const coat = new THREE.Mesh(getCylGeo(0.26, 0.35, 0.6, 24), makeMat(coatHex, 0.65, 0));
    coat.position.y = 0.58;
    body.add(coat);

    const face = new THREE.Mesh(getSphereGeo(0.25, 24, 18), makeMat('#fcc9a8', 0.5, 0));
    face.position.y = 1.02;
    head.add(face);

    const beard = new THREE.Mesh(getConeGeo(0.24, 0.46, 20), makeFurMat('#ffffff', '#ffffff', 0.8));
    beard.rotation.x = Math.PI;
    beard.position.set(0.16, 0.8, 0);
    head.add(beard);

    const hat = new THREE.Mesh(getConeGeo(0.28, 0.66, 24), makeCarPaintMat(hatHex));
    hat.position.set(-0.04, 1.46, 0);
    hat.rotation.z = 0.18;
    head.add(hat);

    addEyePair(head, 0.22, 1.06, 0.1, 0.048);

    const ll = makeLimbPivot(body, 0, 0.3, 0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const rl = makeLimbPivot(body, 0, 0.3, -0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const lArm = makeLimbPivot(body, 0.07, 0.76, 0.3, 0.07, 0.05, 0.32, coatHex);
    const rArm = makeLimbPivot(body, 0.07, 0.76, -0.3, 0.07, 0.05, 0.32, coatHex);

    addBibPlate(body, bibNum, primary, 0, 0.58, 0.33, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.05 };
  }

  if (archetype === 'robot') {
    const botHex = primary;
    const torso = new THREE.Mesh(getRoundedBoxGeo(0.6, 0.68, 0.6, 0.06, 3), makeCarPaintMat(botHex));
    torso.position.y = 0.76;
    body.add(torso);

    const botHead = new THREE.Mesh(getRoundedBoxGeo(0.48, 0.42, 0.46, 0.06, 3), makeChromeMat());
    botHead.position.y = 1.34;
    head.add(botHead);

    const visor = new THREE.Mesh(
      getRoundedBoxGeo(0.08, 0.15, 0.36, 0.02, 2),
      new THREE.MeshStandardMaterial({
        color: secondary,
        emissive: new THREE.Color(secondary),
        emissiveIntensity: 1.5,
        roughness: 0.1,
      })
    );
    visor.position.set(0.24, 1.36, 0);
    head.add(visor);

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

  // 'monster'
  const belly = new THREE.Mesh(getSphereGeo(0.54, 28, 20), makeFurMat(primary, secondary, 0.85));
  belly.scale.set(1.0, 1.22, 1.0);
  belly.position.y = 0.86;
  body.add(belly);

  const spot = new THREE.Mesh(getSphereGeo(0.34, 20, 16), makeFurMat(secondary, '#ffffff', 0.85));
  spot.position.set(0.26, 0.76, 0);
  body.add(spot);

  const hornMat = makeGoldMat('#fde047');
  [-0.24, 0.24].forEach((zOff) => {
    const horn = new THREE.Mesh(getConeGeo(0.09, 0.3, 16), hornMat);
    horn.position.set(0, 1.5, zOff);
    head.add(horn);
  });

  addEyePair(head, 0.42, 1.1, 0.17, 0.092, '#f43f5e');
  addSmileMouth(head, 0.45, 0.86, 0, 0.17, '#0f172a');

  const ll = makeLimbPivot(body, 0, 0.36, 0.22, 0.12, 0.1, 0.36, primary, secondary);
  const rl = makeLimbPivot(body, 0, 0.36, -0.22, 0.12, 0.1, 0.36, primary, secondary);
  const lArm = makeLimbPivot(body, 0.08, 0.96, 0.48, 0.09, 0.07, 0.44, primary);
  const rArm = makeLimbPivot(body, 0.08, 0.96, -0.48, 0.09, 0.07, 0.44, primary);

  addBibPlate(body, bibNum, primary, 0, 0.78, 0.54, 0.38, 0.26);
  return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.95 };
}
