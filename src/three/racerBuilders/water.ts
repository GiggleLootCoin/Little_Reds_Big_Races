import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachWakeRing,
  cachedGeo,
  getCylGeo,
  getLatheGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
  getTubeGeo,
  makeCarPaintMat,
  makeChromeMat,
  makeGoldMat,
  makeMat,
  makeWoodMat,
  type RigParts,
} from './common';

function pick<T>(list: readonly T[], v: number): T {
  return list[Math.abs(v) % list.length];
}

/**
 * Generates a true flared multi-station lofted boat hull BufferGeometry
 * extending along +X (pointed upswept bow stem) to -X (transom stern), Y up, Z port/starboard.
 */
function getBoatHullGeo(
  key: string,
  length: number,
  maxHalfBeam: number,
  depth: number,
  bowLift = 0.14,
  sternTaper = 0.68
): THREE.BufferGeometry {
  return cachedGeo(`hull:${key}`, () => {
    const stations = 16;
    const rings = 7; // keel -> chine -> flare -> sheer -> deck lip
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= stations; i++) {
      const u = i / stations; // 0 = stern (-X), 1 = bow (+X)
      const x = (u - 0.48) * length;
      // Smooth beam envelope: wide amidships, pinched at bow stem, slight taper at transom
      const bowFactor = Math.pow(Math.max(0, Math.sin(Math.min(1, 1 - u) * Math.PI * 0.5)), 0.72);
      const sternFactor = sternTaper + (1 - sternTaper) * Math.min(1, u * 3.2);
      const beam = maxHalfBeam * Math.min(1, bowFactor * sternFactor);
      const sheerY = depth + Math.pow(Math.max(0, u - 0.55) / 0.45, 1.8) * bowLift;
      const keelY = Math.pow(Math.max(0, u - 0.7) / 0.3, 2.0) * (depth * 0.45);

      const profilePts: [number, number][] = [
        [keelY, 0.0], // keel center
        [keelY + depth * 0.22, beam * 0.56], // bilge
        [sheerY * 0.72, beam * 0.94], // topside
        [sheerY, beam], // starboard sheer
        [sheerY, -beam], // port sheer
        [sheerY * 0.72, -beam * 0.94], // port topside
        [keelY + depth * 0.22, -beam * 0.56], // port bilge
      ];

      for (let j = 0; j < rings; j++) {
        const [py, pz] = profilePts[j];
        positions.push(x, py, pz);
        uvs.push(u * 2, j / (rings - 1));
      }
    }

    for (let i = 0; i < stations; i++) {
      const rowA = i * rings;
      const rowB = (i + 1) * rings;
      for (let j = 0; j < rings; j++) {
        const nextJ = (j + 1) % rings;
        const a = rowA + j;
        const b = rowB + j;
        const c = rowB + nextJ;
        const d = rowA + nextJ;
        indices.push(a, b, c, a, c, d);
      }
    }

    // Close flat stern transom cap at station 0
    for (let j = 1; j < rings - 1; j++) {
      indices.push(0, j + 1, j);
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
}

/** Smooth cambered triangular yacht sail with wind belly */
function getTriangularSailGeo(key: string, foot: number, height: number, camber = 0.16): THREE.BufferGeometry {
  return cachedGeo(`sail:${key}`, () => {
    const segU = 10;
    const segV = 12;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = boom foot, 1 = masthead peak
      const chord = foot * (1 - v * 0.92);
      for (let iu = 0; iu <= segU; iu++) {
        const u = iu / segU; // 0 = luff (mast), 1 = leech (trailing edge)
        const x = -u * chord;
        const y = v * height;
        const z = Math.sin(u * Math.PI) * Math.sin((0.15 + v * 0.85) * Math.PI) * camber * (1 - v * 0.55);
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
    for (let iv = 0; iv < segV; iv++) {
      for (let iu = 0; iu < segU; iu++) {
        const a = iv * (segU + 1) + iu;
        const b = a + 1;
        const c = a + segU + 2;
        const d = a + segU + 1;
        indices.push(a, b, c, a, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  });
}

export function buildWaterRacer(
  archetype: 'pirate_ship' | 'sailing_ship' | 'speedboat' | 'wooden_boat' | 'sea_creature',
  primary: string,
  secondary: string,
  bibNum: number
): RigParts {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const wakeRing = attachWakeRing(root, archetype === 'sea_creature' ? 0.85 : 1.15);
  const v = Math.max(0, bibNum - 1);

  if (archetype === 'pirate_ship') {
    const woodPalettes = [
      ['#5a3016', '#4a2510', '#6b3b1e'],
      ['#3e2723', '#2e1a16', '#4e342e'],
      ['#6d3b1e', '#522c14', '#854d0e'],
      ['#451a03', '#2e1002', '#78350f'],
      ['#523a28', '#3c291b', '#6b4e38'],
      ['#7c2d12', '#5c1f0c', '#9a3412'],
    ] as const;
    const sailTones = ['#fef7e8', '#f5e6c8', '#e2e8f0', '#fef3c7', '#e5d3b3'];
    const pennantColors = ['#0f172a', '#7f1d1d', '#1e3a8a', '#064e3b', '#581c87', '#9a3412'];
    const [hullWood, , deckWood] = pick(woodPalettes, v);

    // Sculpted lofted wooden galleon hull with upswept prow
    const hull = new THREE.Mesh(getBoatHullGeo('pirate_galleon', 2.45, 0.52, 0.56, 0.24, 0.72), makeWoodMat(hullWood));
    hull.position.y = 0.08;
    body.add(hull);

    // Raised stern poop deck & ornate gold gunwale rail
    const poopDeck = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.34, 0.76, 0.04, 2), makeWoodMat(deckWood));
    poopDeck.position.set(-0.76, 0.74, 0);
    body.add(poopDeck);

    const trim = new THREE.Mesh(getRoundedBoxGeo(1.72, 0.07, 0.84, 0.02, 1), makeGoldMat('#f5b82e'));
    trim.position.set(-0.1, 0.64, 0);
    const sternLantern = new THREE.Mesh(
      getCylGeo(0.06, 0.078, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.4 })
    );
    sternLantern.position.set(-1.14, 0.98, 0);
    body.add(trim, sternLantern);

    // Side brass cannon batteries
    [-0.45, 0.45].forEach((zOff) => {
      [-0.42, 0.02, 0.46].forEach((cx) => {
        const cannon = new THREE.Mesh(getCylGeo(0.042, 0.055, 0.16, 10), makeMat('#18181b', 0.4, 0.82));
        cannon.rotation.x = Math.PI * 0.5;
        cannon.position.set(cx, 0.46, zOff);
        body.add(cannon);
      });
    });

    // Bowsprit spar
    const bowsprit = new THREE.Mesh(getCylGeo(0.028, 0.048, 0.78, 10), makeWoodMat('#3d1e0c'));
    bowsprit.rotation.z = -Math.PI * 0.41;
    bowsprit.position.set(1.42, 0.86, 0);
    body.add(bowsprit);

    // Main mast + foremast + wooden crow's nest + billowing square canvas sails
    const mast = new THREE.Mesh(getCylGeo(0.055, 0.078, 2.05, 16), makeWoodMat('#3d1e0c'));
    mast.position.set(0.12, 1.5, 0);
    const yard = new THREE.Mesh(getCylGeo(0.032, 0.032, 1.12, 12), makeWoodMat('#3d1e0c'));
    yard.rotation.x = Math.PI * 0.5;
    yard.position.set(0.18, 2.06, 0);
    const foreMast = new THREE.Mesh(getCylGeo(0.038, 0.054, 1.48, 12), makeWoodMat('#3d1e0c'));
    foreMast.position.set(0.7, 1.2, 0);
    body.add(mast, yard, foreMast);

    const sailMat = makeMat(pick(sailTones, v), 0.74, 0.02, { side: THREE.DoubleSide });
    const billowGeo = cachedGeo('pirate_sail_main', () => new THREE.CylinderGeometry(0.95, 0.95, 0.98, 12, 1, true, -0.62, 1.24));
    const sail = new THREE.Mesh(billowGeo, sailMat);
    sail.rotation.y = Math.PI * 0.5;
    sail.position.set(-0.6, 1.58, 0);
    const foreBillowGeo = cachedGeo('pirate_sail_fore', () => new THREE.CylinderGeometry(0.68, 0.68, 0.68, 10, 1, true, -0.6, 1.2));
    const foreSail = new THREE.Mesh(foreBillowGeo, sailMat);
    foreSail.rotation.y = Math.PI * 0.5;
    foreSail.position.set(0.18, 1.28, 0);
    const crowsNest = new THREE.Mesh(getCylGeo(0.22, 0.16, 0.18, 12), makeWoodMat('#3d1e0c'));
    crowsNest.position.set(0.12, 2.24, 0);

    const stayDx = 1.74 - 0.12;
    const stayDy = 2.24 - 0.94;
    const stayLen = Math.hypot(stayDx, stayDy);
    const stay = new THREE.Mesh(getCylGeo(0.012, 0.012, stayLen, 6), makeMat('#d6c7a1', 0.9, 0));
    stay.position.set((0.12 + 1.74) * 0.5, (2.24 + 0.94) * 0.5, 0);
    stay.rotation.z = Math.atan2(stayDx, stayDy);
    body.add(sail, foreSail, crowsNest, stay);

    const pennant = new THREE.Mesh(getRoundedBoxGeo(0.4, 0.2, 0.03, 0.01, 1), makeMat(pick(pennantColors, v), 0.7, 0));
    pennant.position.set(-0.08, 2.46, 0);
    body.add(pennant);

    addBibPlate(body, bibNum, primary, 0.08, 0.44, 0.49, 0.44, 0.28);
    return { root, body, wakeRing, labelAnchorY: 2.86 };
  }

  if (archetype === 'sailing_ship') {
    // Sleek lofted Americas-Cup racing yacht hull (no box+cone!)
    const hull = new THREE.Mesh(getBoatHullGeo('racing_yacht', 2.26, 0.42, 0.42, 0.12, 0.65), makeCarPaintMat(primary));
    hull.position.y = 0.06;
    body.add(hull);

    // Teak cockpit deck & chrome helm wheel
    const deck = new THREE.Mesh(getRoundedBoxGeo(1.42, 0.05, 0.58, 0.02, 1), makeWoodMat('#9a6838'));
    deck.position.set(-0.14, 0.47, 0);
    const helm = new THREE.Mesh(getTorusGeo(0.14, 0.018, 8, 16), makeChromeMat());
    helm.rotation.y = Math.PI * 0.5;
    helm.position.set(-0.62, 0.62, 0);
    body.add(deck, helm);

    // Tall aluminum mast + horizontal boom + cambered racing mainsail & jib
    const mast = new THREE.Mesh(getCylGeo(0.038, 0.056, 2.18, 14), makeChromeMat());
    mast.position.set(0.12, 1.54, 0);
    const boom = new THREE.Mesh(getCylGeo(0.026, 0.03, 0.96, 10), makeChromeMat());
    boom.rotation.z = Math.PI * 0.5;
    boom.position.set(-0.36, 0.72, 0);
    body.add(mast, boom);

    const mainSail = new THREE.Mesh(
      getTriangularSailGeo('yacht_main', 0.94, 1.88, 0.15),
      makeMat('#ffffff', 0.45, 0.02, { side: THREE.DoubleSide })
    );
    mainSail.position.set(0.1, 0.74, 0);
    const jibSail = new THREE.Mesh(
      getTriangularSailGeo('yacht_jib', 0.68, 1.44, 0.1),
      makeMat(secondary, 0.45, 0.02, { side: THREE.DoubleSide })
    );
    jibSail.rotation.y = Math.PI;
    jibSail.position.set(0.16, 0.68, 0);
    body.add(mainSail, jibSail);

    addBibPlate(body, bibNum, primary, 0.04, 0.34, 0.42, 0.4, 0.26);
    return { root, body, wakeRing, labelAnchorY: 2.75 };
  }

  if (archetype === 'speedboat') {
    // Deep-V offshore cigarette racing hull
    const hull = new THREE.Mesh(getBoatHullGeo('offshore_speedboat', 2.42, 0.44, 0.36, 0.1, 0.85), makeCarPaintMat(primary));
    hull.position.y = 0.06;
    body.add(hull);

    const deckTrim = new THREE.Mesh(getRoundedBoxGeo(1.56, 0.07, 0.58, 0.02, 2), makeCarPaintMat(secondary));
    deckTrim.position.set(-0.14, 0.44, 0);
    body.add(deckTrim);

    const shield = new THREE.Mesh(
      getRoundedBoxGeo(0.42, 0.22, 0.56, 0.04, 2),
      makeMat('#0f172a', 0.04, 0.25, { transparent: true, opacity: 0.78, clearcoat: 1.0 })
    );
    shield.position.set(0.24, 0.56, 0);
    shield.rotation.z = -0.45;
    body.add(shield);

    const helmet = new THREE.Mesh(getSphereGeo(0.175, 20, 14), makeCarPaintMat(secondary));
    helmet.position.set(-0.08, 0.66, 0);
    body.add(helmet);

    [-0.19, 0.19].forEach((zOff) => {
      const motor = new THREE.Mesh(getRoundedBoxGeo(0.26, 0.4, 0.17, 0.04, 2), makeMat('#1e293b', 0.24, 0.65));
      motor.position.set(-1.14, 0.34, zOff);
      const prop = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.1, 10), makeChromeMat());
      prop.rotation.z = Math.PI * 0.5;
      prop.position.set(-1.3, 0.2, zOff);
      body.add(motor, prop);
    });

    addBibPlate(body, bibNum, primary, 0.04, 0.32, 0.44, 0.42, 0.26);
    return { root, body, wakeRing, labelAnchorY: 1.55 };
  }

  if (archetype === 'wooden_boat') {
    // Classic clinker lapstrake wooden skiff
    const skiff = new THREE.Mesh(getBoatHullGeo('wooden_skiff', 2.02, 0.41, 0.38, 0.12, 0.74), makeWoodMat('#8c4514'));
    skiff.position.y = 0.06;
    body.add(skiff);

    const bench = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.05, 0.68, 0.01, 1), makeWoodMat('#6e330e'));
    bench.position.set(0, 0.38, 0);
    body.add(bench);

    const leftOar = new THREE.Mesh(getCylGeo(0.025, 0.028, 1.02, 10), makeWoodMat('#d97706'));
    leftOar.rotation.x = Math.PI * 0.5;
    leftOar.position.set(-0.08, 0.44, 0.6);
    leftOar.rotation.y = -0.3;
    const paddleL = new THREE.Mesh(getRoundedBoxGeo(0.12, 0.025, 0.3, 0.01, 1), makeWoodMat('#b45309'));
    paddleL.position.set(0, 0, 0.42);
    leftOar.add(paddleL);
    const rightOar = leftOar.clone();
    rightOar.position.z = -0.6;
    rightOar.rotation.y = 0.3;
    body.add(leftOar, rightOar);

    addBibPlate(body, bibNum, primary, 0, 0.3, 0.41, 0.38, 0.24);
    return { root, body, leftArm: leftOar, rightArm: rightOar, wakeRing, labelAnchorY: 1.45 };
  }

  // 'sea_creature' — Sculpted LatheGeometry cephalopod kraken + 8 curving TubeGeometry tentacles
  const head = new THREE.Group();
  body.add(head);
  const creatureMat = makeMat(primary, 0.26, 0.06, { clearcoat: 0.72, clearcoatRoughness: 0.16 });
  const mantleGeo = getLatheGeo(
    'sea_creature_mantle',
    [
      [0.001, 0.32],
      [0.44, 0.34],
      [0.48, 0.62],
      [0.52, 0.88],
      [0.44, 1.12],
      [0.24, 1.28],
      [0.001, 1.34],
    ],
    22
  );
  const mantle = new THREE.Mesh(mantleGeo, creatureMat);
  head.add(mantle);

  // Side squid fins
  [-0.4, 0.4].forEach((fz) => {
    const fin = new THREE.Mesh(getSphereGeo(0.22, 12, 10), creatureMat);
    fin.scale.set(0.75, 0.32, 1.45);
    fin.position.set(-0.18, 1.12, fz * 0.75);
    head.add(fin);
  });

  const strap = new THREE.Mesh(getCylGeo(0.49, 0.48, 0.09, 24), makeMat(secondary, 0.38, 0.1));
  strap.position.y = 0.78;
  head.add(strap);

  [-0.18, 0.18].forEach((zOff) => {
    const rim = new THREE.Mesh(getTorusGeo(0.115, 0.032, 10, 20), makeChromeMat());
    rim.position.set(0.48, 0.78, zOff);
    rim.rotation.y = Math.PI * 0.5;
    const lens = new THREE.Mesh(
      getSphereGeo(0.105, 16, 12),
      makeMat('#00f5d4', 0.05, 0.1, { transparent: true, opacity: 0.72, clearcoat: 1.0 })
    );
    lens.position.set(0.48, 0.78, zOff);
    lens.scale.set(0.3, 1, 1);
    head.add(rim, lens);
  });

  addEyePair(head, 0.44, 0.78, 0.18, 0.082, '#143878');
  addSmileMouth(head, 0.47, 0.56, 0, 0.13);

  const tentacleL = new THREE.Group();
  const tentacleR = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = -0.45 + i * 0.3;
    const xBase = Math.sin(ang) * 0.34;
    const zBase = 0.24 + Math.cos(ang) * 0.18;
    const tR = new THREE.Mesh(
      getTubeGeo(
        `tent_r_${i}`,
        [
          [xBase * 0.8, 0.38, zBase * 0.8],
          [xBase, 0.24, zBase + 0.16],
          [xBase - 0.16, 0.12, zBase + 0.32],
          [xBase - 0.36, 0.16, zBase + 0.38],
        ],
        12,
        0.078,
        8,
        0.28
      ),
      creatureMat
    );
    tentacleR.add(tR);

    const tL = tR.clone();
    tL.scale.z = -1;
    tentacleL.add(tL);
  }
  body.add(tentacleL, tentacleR);

  addBibPlate(body, bibNum, primary, 0, 0.54, 0.5, 0.34, 0.22);
  return { root, body, head, leftArm: tentacleL, rightArm: tentacleR, wakeRing, labelAnchorY: 1.65 };
}
