import * as THREE from 'three';
import {
  addBibPlate,
  addEyePair,
  addSmileMouth,
  attachWakeRing,
  cachedGeo,
  getConeGeo,
  getCylGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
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
    const [hullWood, bowWood, deckWood] = pick(woodPalettes, v);

    const hull = new THREE.Mesh(getRoundedBoxGeo(1.88, 0.56, 0.86, 0.08, 3), makeWoodMat(hullWood));
    hull.position.y = 0.38;
    body.add(hull);

    // Side brass cannon ports
    [-0.44, 0.44].forEach((zOff) => {
      [-0.36, 0.08, 0.5].forEach((cx) => {
        const cannon = new THREE.Mesh(getCylGeo(0.045, 0.055, 0.14, 12), makeMat('#18181b', 0.4, 0.8));
        cannon.rotation.x = Math.PI * 0.5;
        cannon.position.set(cx, 0.42, zOff);
        body.add(cannon);
      });
    });

    const bow = new THREE.Mesh(getConeGeo(0.45, 0.78, 16), makeWoodMat(bowWood));
    bow.rotation.z = -Math.PI * 0.5;
    bow.position.set(1.26, 0.42, 0);
    body.add(bow);

    // Bowsprit spar
    const bowsprit = new THREE.Mesh(getCylGeo(0.03, 0.045, 0.7, 10), makeWoodMat('#3d1e0c'));
    bowsprit.rotation.z = -Math.PI * 0.42;
    bowsprit.position.set(1.42, 0.74, 0);
    body.add(bowsprit);

    const poopDeck = new THREE.Mesh(getRoundedBoxGeo(0.68, 0.38, 0.88, 0.05, 3), makeWoodMat(deckWood));
    poopDeck.position.set(-0.6, 0.74, 0);
    body.add(poopDeck);

    const trim = new THREE.Mesh(getRoundedBoxGeo(1.9, 0.08, 0.9, 0.02, 2), makeGoldMat('#f5b82e'));
    trim.position.y = 0.64;
    const sternLantern = new THREE.Mesh(
      getCylGeo(0.06, 0.08, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 1.4 })
    );
    sternLantern.position.set(-0.98, 1.0, 0);
    body.add(trim, sternLantern);

    // Main mast + secondary mizzen mast + billowing square sails
    const mast = new THREE.Mesh(getCylGeo(0.06, 0.08, 2.05, 18), makeWoodMat('#3d1e0c'));
    mast.position.set(0.16, 1.48, 0);
    const yard = new THREE.Mesh(getCylGeo(0.035, 0.035, 1.1, 14), makeWoodMat('#3d1e0c'));
    yard.rotation.x = Math.PI * 0.5;
    yard.position.set(0.22, 2.06, 0);
    const foreMast = new THREE.Mesh(getCylGeo(0.04, 0.055, 1.45, 14), makeWoodMat('#3d1e0c'));
    foreMast.position.set(0.74, 1.18, 0);
    body.add(mast, yard, foreMast);

    const sailMat = makeMat(pick(sailTones, v), 0.72, 0.02, { side: THREE.DoubleSide });
    const billowGeo = cachedGeo('pirate_sail_main', () => new THREE.CylinderGeometry(0.95, 0.95, 0.98, 12, 1, true, -0.62, 1.24));
    const sail = new THREE.Mesh(billowGeo, sailMat);
    sail.rotation.y = Math.PI * 0.5;
    sail.position.set(-0.56, 1.58, 0);
    const foreBillowGeo = cachedGeo('pirate_sail_fore', () => new THREE.CylinderGeometry(0.68, 0.68, 0.68, 10, 1, true, -0.6, 1.2));
    const foreSail = new THREE.Mesh(foreBillowGeo, sailMat);
    foreSail.rotation.y = Math.PI * 0.5;
    foreSail.position.set(0.22, 1.28, 0);
    // Wooden crow's nest on main mast
    const crowsNest = new THREE.Mesh(getCylGeo(0.22, 0.16, 0.18, 14), makeWoodMat('#3d1e0c'));
    crowsNest.position.set(0.16, 2.24, 0);
    // Crisp bowstay rigging rope snapped exactly from crow's nest (0.16, 2.24) to bowsprit tip (1.72, 0.83)
    const stayDx = 1.72 - 0.16;
    const stayDy = 2.24 - 0.83;
    const stayLen = Math.hypot(stayDx, stayDy);
    const stay = new THREE.Mesh(getCylGeo(0.012, 0.012, stayLen, 6), makeMat('#d6c7a1', 0.9, 0));
    stay.position.set((0.16 + 1.72) * 0.5, (2.24 + 0.83) * 0.5, 0);
    stay.rotation.z = Math.atan2(stayDx, stayDy);
    body.add(sail, foreSail, crowsNest, stay);

    const pennant = new THREE.Mesh(getRoundedBoxGeo(0.4, 0.22, 0.04, 0.01, 2), makeMat(pick(pennantColors, v), 0.7, 0));
    pennant.position.set(-0.04, 2.46, 0);
    body.add(pennant);

    addBibPlate(body, bibNum, primary, 0.1, 0.4, 0.47, 0.44, 0.28);
    return { root, body, wakeRing, labelAnchorY: 2.86 };
  }

  if (archetype === 'sailing_ship') {
    const hull = new THREE.Mesh(getRoundedBoxGeo(1.64, 0.44, 0.72, 0.06, 3), makeCarPaintMat(primary));
    hull.position.y = 0.32;
    body.add(hull);

    const stripe = new THREE.Mesh(getRoundedBoxGeo(1.68, 0.1, 0.74, 0.02, 2), makeCarPaintMat(secondary));
    stripe.position.y = 0.48;
    body.add(stripe);

    const prow = new THREE.Mesh(getConeGeo(0.38, 0.68, 16), makeCarPaintMat(primary));
    prow.rotation.z = -Math.PI * 0.5;
    prow.position.set(1.12, 0.36, 0);
    body.add(prow);

    const mast = new THREE.Mesh(getCylGeo(0.045, 0.065, 2.15, 18), makeChromeMat());
    mast.position.set(0.1, 1.48, 0);
    body.add(mast);

    const mainSail = new THREE.Mesh(getConeGeo(0.58, 1.55, 12), makeMat('#ffffff', 0.5, 0.02));
    mainSail.scale.set(0.18, 1, 1.3);
    mainSail.position.set(-0.24, 1.54, 0);
    body.add(mainSail);

    const jibSail = new THREE.Mesh(getConeGeo(0.38, 1.22, 12), makeMat(primary, 0.5, 0.02));
    jibSail.scale.set(0.16, 1, 0.95);
    jibSail.position.set(0.5, 1.28, 0);
    body.add(jibSail);

    addBibPlate(body, bibNum, primary, 0.05, 0.34, 0.39, 0.4, 0.26);
    return { root, body, wakeRing, labelAnchorY: 2.7 };
  }

  if (archetype === 'speedboat') {
    const hull = new THREE.Mesh(getRoundedBoxGeo(1.82, 0.38, 0.76, 0.06, 3), makeCarPaintMat(primary));
    hull.position.y = 0.3;
    body.add(hull);

    const deckTrim = new THREE.Mesh(getRoundedBoxGeo(1.74, 0.12, 0.6, 0.03, 2), makeCarPaintMat(secondary));
    deckTrim.position.y = 0.48;
    body.add(deckTrim);

    const nose = new THREE.Mesh(getConeGeo(0.4, 0.74, 16), makeCarPaintMat(secondary));
    nose.rotation.z = -Math.PI * 0.5;
    nose.position.set(1.24, 0.32, 0);
    body.add(nose);

    const shield = new THREE.Mesh(
      getRoundedBoxGeo(0.42, 0.24, 0.56, 0.04, 2),
      makeMat('#0f172a', 0.04, 0.2, { transparent: true, opacity: 0.8, clearcoat: 1.0 })
    );
    shield.position.set(0.26, 0.62, 0);
    shield.rotation.z = -0.38;
    body.add(shield);

    const helmet = new THREE.Mesh(getSphereGeo(0.19, 24, 18), makeCarPaintMat(secondary));
    helmet.position.set(-0.08, 0.74, 0);
    body.add(helmet);

    [-0.2, 0.2].forEach((zOff) => {
      const motor = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.42, 0.18, 0.04, 2), makeMat('#1e293b', 0.25, 0.6));
      motor.position.set(-0.98, 0.38, zOff);
      const prop = new THREE.Mesh(getCylGeo(0.04, 0.04, 0.1, 12), makeChromeMat());
      prop.rotation.z = Math.PI * 0.5;
      prop.position.set(-1.14, 0.24, zOff);
      body.add(motor, prop);
    });

    addBibPlate(body, bibNum, primary, 0.05, 0.34, 0.4, 0.42, 0.26);
    return { root, body, wakeRing, labelAnchorY: 1.55 };
  }

  if (archetype === 'wooden_boat') {
    const skiff = new THREE.Mesh(getRoundedBoxGeo(1.7, 0.4, 0.72, 0.06, 3), makeWoodMat('#92400e'));
    skiff.position.y = 0.28;
    body.add(skiff);

    const gunwale = new THREE.Mesh(getRoundedBoxGeo(1.74, 0.09, 0.76, 0.02, 2), makeWoodMat('#b45309'));
    gunwale.position.y = 0.48;
    body.add(gunwale);

    const bench = new THREE.Mesh(getRoundedBoxGeo(0.28, 0.06, 0.7, 0.01, 2), makeWoodMat('#78350f'));
    bench.position.set(0, 0.42, 0);
    body.add(bench);

    const leftOar = new THREE.Mesh(getRoundedBoxGeo(0.08, 0.06, 0.98, 0.02, 2), makeWoodMat('#d97706'));
    leftOar.position.set(-0.08, 0.42, 0.62);
    leftOar.rotation.y = -0.3;
    const rightOar = leftOar.clone();
    rightOar.position.z = -0.62;
    rightOar.rotation.y = 0.3;
    body.add(leftOar, rightOar);

    addBibPlate(body, bibNum, primary, 0, 0.32, 0.38, 0.38, 0.24);
    return { root, body, leftArm: leftOar, rightArm: rightOar, wakeRing, labelAnchorY: 1.45 };
  }

  // 'sea_creature'
  const head = new THREE.Group();
  body.add(head);
  const mantle = new THREE.Mesh(getSphereGeo(0.48, 28, 22), makeCarPaintMat(primary));
  mantle.scale.set(1.08, 1.18, 0.98);
  mantle.position.y = 0.72;
  head.add(mantle);

  const strap = new THREE.Mesh(getCylGeo(0.48, 0.48, 0.1, 28), makeMat(secondary, 0.35, 0.1));
  strap.position.y = 0.78;
  head.add(strap);

  [-0.18, 0.18].forEach((zOff) => {
    const rim = new THREE.Mesh(getTorusGeo(0.12, 0.035, 12, 24), makeChromeMat());
    rim.position.set(0.46, 0.78, zOff);
    rim.rotation.y = Math.PI * 0.5;
    const lens = new THREE.Mesh(
      getSphereGeo(0.11, 20, 16),
      makeMat('#00f5d4', 0.05, 0.1, { transparent: true, opacity: 0.8, clearcoat: 1.0 })
    );
    lens.position.set(0.46, 0.78, zOff);
    lens.scale.set(0.3, 1, 1);
    head.add(rim, lens);
  });

  addEyePair(head, 0.42, 0.78, 0.18, 0.088, '#143878');
  addSmileMouth(head, 0.45, 0.56, 0, 0.14);

  const tentacleL = new THREE.Group();
  const tentacleR = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const ang = -0.45 + i * 0.3;
    const tR = new THREE.Mesh(getCylGeo(0.085, 0.04, 0.6, 20), makeCarPaintMat(primary));
    tR.position.set(Math.sin(ang) * 0.4, 0.2, 0.3 + Math.cos(ang) * 0.24);
    tR.rotation.x = 0.65;
    tentacleR.add(tR);

    const tL = tR.clone();
    tL.position.z = -tR.position.z;
    tL.rotation.x = -0.65;
    tentacleL.add(tL);
  }
  body.add(tentacleL, tentacleR);

  addBibPlate(body, bibNum, primary, 0, 0.44, 0.48, 0.34, 0.22);
  return { root, body, head, leftArm: tentacleL, rightArm: tentacleR, wakeRing, labelAnchorY: 1.6 };
}
