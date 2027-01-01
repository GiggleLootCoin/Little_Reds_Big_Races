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
  getExtrudeShapeGeo,
  getLatheGeo,
  getRoundedBoxGeo,
  getSphereGeo,
  getTorusGeo,
  getTubeGeo,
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
    const hulls = ['#94a3b8', '#cbd5e1', '#475569', '#334155', '#b8c4d4', '#64748b'];
    const glowRings = ['#00e5ff', '#38bdf8', '#22d3ee', '#f59e0b', '#a855f7', '#34d399', '#fb7185', '#facc15'];
    const skinTones = ['#f8c4a4', '#e0ac69', '#c68642', '#8d5524', '#fcd5bd', '#d19a6b'];
    const helmetColors = ['#f8fafc', '#ef4444', '#f59e0b', '#2563eb', '#10b981', '#ec4899'];

    const hullHex = pick(hulls, v);
    const ringHex = pick(glowRings, v);
    const skinHex = pick(skinTones, v);
    const helmHex = pick(helmetColors, v);

    // Sleek turned precision aerospace flying-saucer fuselage profile
    const saucerGeo = getLatheGeo(
      'ufo_saucer_hull',
      [
        [0.001, 0.56],
        [0.34, 0.58],
        [0.64, 0.66],
        [0.88, 0.76],
        [0.9, 0.8],
        [0.72, 0.87],
        [0.48, 0.92],
        [0.001, 0.92],
      ],
      28
    );
    const saucerHull = new THREE.Mesh(saucerGeo, makeCarPaintMat(hullHex));
    body.add(saucerHull);

    const saucerAccent = new THREE.Mesh(getCylGeo(0.54, 0.72, 0.08, 28), makeCarPaintMat(primary));
    saucerAccent.position.y = 0.89;
    body.add(saucerAccent);

    const rim = new THREE.Mesh(
      getTorusGeo(0.86, 0.055, 10, 28),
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

    [0, 1, 2, 3].forEach((i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
      const pod = new THREE.Mesh(getSphereGeo(0.085, 10, 8), makeChromeMat());
      pod.position.set(Math.cos(a) * 0.55, 0.6, Math.sin(a) * 0.55);
      body.add(pod);
    });

    const consoleBox = new THREE.Mesh(getRoundedBoxGeo(0.36, 0.22, 0.34, 0.04, 2), makeMat('#0f172a', 0.4, 0.5));
    consoleBox.position.set(0.2, 0.95, 0);
    const seat = new THREE.Mesh(getRoundedBoxGeo(0.32, 0.44, 0.34, 0.04, 2), makeMat('#1e293b', 0.6, 0.1));
    seat.position.set(-0.12, 1.0, 0);
    body.add(consoleBox, seat);

    // HUMAN Pilot in flight suit & aviation helmet
    const humanSuit = new THREE.Mesh(getCylGeo(0.16, 0.22, 0.38, 18), makeCarPaintMat(primary));
    humanSuit.position.set(0, 1.06, 0);
    head.add(humanSuit);

    const humanFace = new THREE.Mesh(getSphereGeo(0.18, 20, 14), makeMat(skinHex, 0.52, 0));
    humanFace.position.set(0.02, 1.34, 0);
    head.add(humanFace);
    addEyePair(head, 0.15, 1.36, 0.07, 0.036, '#1e3a8a');
    addSmileMouth(head, 0.17, 1.27, 0, 0.06);

    const pilotHelmet = new THREE.Mesh(
      cachedGeo('ufo_helmet_0205', () => new THREE.SphereGeometry(0.205, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.6)),
      makeCarPaintMat(helmHex)
    );
    pilotHelmet.position.set(0.01, 1.35, 0);
    pilotHelmet.rotation.z = -0.15;
    head.add(pilotHelmet);

    const glassDome = new THREE.Mesh(
      cachedGeo('ufo_dome_050', () => new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56)),
      makeMat('#bae6fd', 0.04, 0.05, { transparent: true, opacity: 0.34, clearcoat: 1.0 })
    );
    glassDome.position.set(0, 0.9, 0);
    body.add(glassDome);

    addBibPlate(body, bibNum, primary, 0.1, 0.76, 0.88, 0.4, 0.24);
    return { root, body, head, labelAnchorY: 1.98 };
  }

  if (archetype === 'dragon') {
    const palettes = [
      ['#9e1c1c', '#e6bd78', '#c84b18', '#e6d3a3', '#ffb703'], // Crimson Flame
      ['#0c5742', '#cde894', '#169c6d', '#ede2b8', '#facc15'], // Emerald Wyrm
      ['#1e3d8f', '#b2ceeb', '#2a8ec7', '#d8dee8', '#7dd3fc'], // Sapphire Storm
      ['#52219c', '#dfd0f2', '#8f4cd9', '#f2da91', '#f472b6'], // Amethyst Dusk
      ['#a83b11', '#f2d98d', '#d95e1a', '#f2e088', '#fb923c'], // Sunfire Ember
      ['#1c1e24', '#8592a3', '#9e1c1c', '#cca954', '#ff4d4d'], // Obsidian Sovereign
      ['#8a1a47', '#f0c2d8', '#cf3c82', '#f2e6bf', '#f9a8d4'], // Rose Quartz
      ['#803b12', '#f5e4bd', '#ba6614', '#f7eed2', '#fde047'], // Aureate Gold
      ['#175266', '#bfeaf0', '#1298b0', '#d6ebf2', '#67e8f9'], // Glacial Tide
      ['#365217', '#dbe8b7', '#6da824', '#f0e292', '#bef264'], // Verdant Moss
      ['#332d91', '#bcc7f0', '#5357d6', '#f0da92', '#a5b4fc'], // Royal Cobalt
      ['#6e1b1b', '#edd0ab', '#bd2828', '#e6ad32', '#ff7b00'], // Volcano Drake
    ] as const;
    const [scaleHex, bellyHex, wingHex, hornHex, eyeHex] = pick(palettes, v);
    const scaleVar = 0.94 + (v % 5) * 0.036;
    const hornStyle = v % 3;
    const tailStyle = (v + 1) % 3;

    const dragonGroup = new THREE.Group();
    dragonGroup.scale.setScalar(scaleVar);
    body.add(dragonGroup);

    // Textured reptilian scale look: low metalness satin keratin + clearcoat sheen (zero toy plastic/metallic paint!)
    const scaleMat = makeMat(scaleHex, 0.42, 0.14, { clearcoat: 0.35, clearcoatRoughness: 0.28, envMapIntensity: 1.05 });
    const bellyMat = makeMat(bellyHex, 0.52, 0.05, { sheen: 0.25 });
    const hornMat = makeMat(hornHex, 0.38, 0.18, { clearcoat: 0.35 });
    const clawMat = makeMat('#1c1816', 0.32, 0.25, { clearcoat: 0.5 });
    const membraneMat = makeMat(wingHex, 0.52, 0.04, {
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      emissive: new THREE.Color(wingHex),
      emissiveIntensity: 0.12,
      sheen: 0.4,
    });
    const emberMat = new THREE.MeshStandardMaterial({
      color: eyeHex,
      emissive: new THREE.Color(eyeHex),
      emissiveIntensity: 1.8,
      roughness: 0.18,
      toneMapped: false,
    });

    const makeDragonLeg = (x: number, y: number, z: number, isFront: boolean): THREE.Group => {
      const legPivot = new THREE.Group();
      legPivot.position.set(x, y, z);

      const thigh = new THREE.Mesh(
        getTubeGeo(
          `dr_leg_${isFront ? 'f' : 'r'}`,
          [
            [0, 0, 0],
            [isFront ? -0.02 : -0.1, -0.24, 0],
            [isFront ? 0.08 : -0.04, -0.48, 0],
            [isFront ? 0.12 : 0.04, -0.62, 0],
          ],
          10,
          isFront ? 0.115 : 0.14,
          10,
          0.46
        ),
        scaleMat
      );
      legPivot.add(thigh);

      const foot = new THREE.Mesh(getRoundedBoxGeo(0.2, 0.075, 0.17, 0.025, 2), scaleMat);
      foot.position.set(isFront ? 0.14 : 0.06, -0.63, 0);
      legPivot.add(foot);

      [-0.06, 0, 0.06].forEach((cz, idx) => {
        const talon = new THREE.Mesh(getConeGeo(0.026, idx === 1 ? 0.15 : 0.125, 8), clawMat);
        talon.position.set((isFront ? 0.25 : 0.17) + (idx === 1 ? 0.02 : 0), -0.63, cz);
        talon.rotation.z = -Math.PI * 0.46;
        talon.rotation.y = (idx - 1) * -0.18;
        legPivot.add(talon);
      });

      const heelSpur = new THREE.Mesh(getConeGeo(0.022, 0.085, 8), clawMat);
      heelSpur.position.set(isFront ? 0.02 : -0.06, -0.61, 0);
      heelSpur.rotation.z = Math.PI * 0.42;
      legPivot.add(heelSpur);

      dragonGroup.add(legPivot);
      return legPivot;
    };

    // Sculpted sinuous LatheGeometry dragon fuselage (slender hips -> tucked waist -> deep armored keel chest)
    const fuselageGeo = getLatheGeo(
      'dragon_fuselage_v2',
      [
        [0.001, -0.74],
        [0.2, -0.62],
        [0.31, -0.4],
        [0.29, -0.16], // lean athletic waist
        [0.38, 0.14],
        [0.44, 0.4], // powerful keel chest
        [0.32, 0.62],
        [0.001, 0.72],
      ],
      20
    );
    const torso = new THREE.Mesh(fuselageGeo, scaleMat);
    torso.rotation.z = -Math.PI * 0.5 + 0.16;
    torso.scale.set(0.92, 1.08, 0.88);
    torso.position.set(0.02, 0.92, 0);
    dragonGroup.add(torso);

    // Overlapping segmented ventral belly scute plates
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const plate = new THREE.Mesh(getRoundedBoxGeo(0.18, 0.075, 0.38 - Math.abs(t - 0.52) * 0.14, 0.025, 1), bellyMat);
      plate.position.set(-0.44 + t * 0.94, 0.63 + t * 0.12, 0);
      plate.rotation.z = 0.18 + t * 0.24;
      dragonGroup.add(plate);
    }

    const fl = makeDragonLeg(0.44, 0.74, 0.3, true);
    const fr = makeDragonLeg(0.44, 0.74, -0.3, true);
    const rl = makeDragonLeg(-0.44, 0.72, 0.31, false);
    const rr = makeDragonLeg(-0.44, 0.72, -0.31, false);

    // Sinuous continuous S-curved TubeGeometry dragon neck + throat scutes
    const headPivot = new THREE.Group();
    dragonGroup.add(headPivot);

    const neck = new THREE.Mesh(
      getTubeGeo(
        'dragon_neck_v2',
        [
          [0.52, 1.02, 0],
          [0.72, 1.24, 0],
          [0.82, 1.54, 0],
          [0.98, 1.72, 0],
        ],
        14,
        0.22,
        12,
        0.58
      ),
      scaleMat
    );
    headPivot.add(neck);

    // Angular sculpted ExtrudeGeometry dragon cranium + tapered snout + articulated lower jaw
    const skullGeo = getExtrudeShapeGeo(
      'dragon_skull_v2',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.24, -0.1);
        s.lineTo(0.48, -0.06); // sharp upper jaw line
        s.lineTo(0.56, 0.04); // hooked nasal tip
        s.lineTo(0.32, 0.12); // snout bridge
        s.lineTo(0.08, 0.22); // high brow crest
        s.lineTo(-0.26, 0.16); // occipital horn base
        s.closePath();
        return s;
      },
      0.26,
      0.03,
      0.03,
      2,
      6
    );
    const cranium = new THREE.Mesh(skullGeo, scaleMat);
    cranium.position.set(1.06, 1.72, 0);
    headPivot.add(cranium);

    const jawGeo = getExtrudeShapeGeo(
      'dragon_jaw_v2',
      () => {
        const s = new THREE.Shape();
        s.moveTo(-0.16, -0.05);
        s.lineTo(0.4, -0.02);
        s.lineTo(0.42, 0.05);
        s.lineTo(-0.14, 0.06);
        s.closePath();
        return s;
      },
      0.2,
      0.02,
      0.02,
      1,
      4
    );
    const lowerJaw = new THREE.Mesh(jawGeo, bellyMat);
    lowerJaw.position.set(1.04, 1.56, 0);
    lowerJaw.rotation.z = -0.22;
    headPivot.add(lowerJaw);

    const emberThroat = new THREE.Mesh(getSphereGeo(0.08, 10, 8), emberMat);
    emberThroat.scale.set(1.4, 0.55, 0.85);
    emberThroat.position.set(1.26, 1.63, 0);
    headPivot.add(emberThroat);

    [-0.075, 0.075].forEach((zOff) => {
      const nostril = new THREE.Mesh(getSphereGeo(0.038, 8, 6), scaleMat);
      nostril.position.set(1.52, 1.78, zOff);
      headPivot.add(nostril);

      const brow = new THREE.Mesh(getRoundedBoxGeo(0.24, 0.055, 0.075, 0.02, 1), scaleMat);
      brow.position.set(1.12, 1.86, zOff * 2.0);
      brow.rotation.z = -0.22;
      brow.rotation.y = zOff > 0 ? -0.18 : 0.18;
      headPivot.add(brow);

      const fangTop = new THREE.Mesh(getConeGeo(0.022, 0.088, 8), hornMat);
      fangTop.position.set(1.44, 1.63, zOff * 1.1);
      fangTop.rotation.z = Math.PI;
      headPivot.add(fangTop);

      const cheekSpikes = new THREE.Mesh(getConeGeo(0.036, 0.2, 8), hornMat);
      cheekSpikes.position.set(0.92, 1.68, zOff * 2.4);
      cheekSpikes.rotation.z = Math.PI * 0.58;
      cheekSpikes.rotation.y = zOff > 0 ? -0.35 : 0.35;
      headPivot.add(cheekSpikes);
    });

    addEyePair(headPivot, 1.16, 1.78, 0.145, 0.052, eyeHex);

    // Swept curved TubeGeometry dragon horns (3 distinct shapes!)
    [-0.12, 0.12].forEach((zOff) => {
      const sgn = zOff > 0 ? 1 : -1;
      const hornPts: [number, number, number][] =
        hornStyle === 1
          ? [[0.92, 1.88, zOff], [0.76, 2.04, zOff * 1.5], [0.64, 1.94, zOff * 1.8], [0.76, 1.82, zOff * 1.7]]
          : [[0.94, 1.88, zOff], [0.74, 2.04, zOff * 1.25], [0.54, 2.12, zOff * 1.45]];
      const horn = new THREE.Mesh(getTubeGeo(`dragon_horn:${hornStyle}:${sgn}`, hornPts, 12, 0.052, 8, 0.16), hornMat);
      headPivot.add(horn);

      if (hornStyle === 2) {
        const tine = new THREE.Mesh(getConeGeo(0.026, 0.22, 8), hornMat);
        tine.position.set(0.76, 2.08, zOff * 1.3);
        tine.rotation.z = 0.2;
        tine.rotation.x = sgn * -0.4;
        headPivot.add(tine);
      }
    });

    // Continuous serrated dorsal spine ridge
    const dorsalCoords: [number, number, number, THREE.Object3D][] = [
      [0.82, 1.76, 0.16, headPivot],
      [0.72, 1.58, 0.18, headPivot],
      [0.64, 1.38, 0.19, headPivot],
      [0.4, 1.38, 0.22, dragonGroup],
      [0.18, 1.35, 0.26, dragonGroup],
      [-0.04, 1.29, 0.24, dragonGroup],
      [-0.26, 1.22, 0.21, dragonGroup],
      [-0.48, 1.13, 0.18, dragonGroup],
    ];
    dorsalCoords.forEach(([sx, sy, sh, tgt]) => {
      const sp = new THREE.Mesh(getConeGeo(0.046, sh, 8), hornMat);
      sp.position.set(sx, sy, 0);
      sp.rotation.z = 0.48;
      tgt.add(sp);
    });

    // Scalloped ribbed bat-membrane wings
    const wingMembraneGeo = cachedGeo('dragon_wing_mem_v2', () => {
      const shape = new THREE.Shape();
      shape.moveTo(0.28, 0.0);
      shape.lineTo(0.46, 0.56);
      shape.lineTo(0.32, 1.28);
      shape.lineTo(0.08, 1.78);
      shape.quadraticCurveTo(-0.08, 1.36, -0.34, 1.48);
      shape.quadraticCurveTo(-0.34, 1.08, -0.62, 1.04);
      shape.quadraticCurveTo(-0.48, 0.68, -0.74, 0.54);
      shape.quadraticCurveTo(-0.42, 0.34, -0.44, 0.04);
      shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 1,
        curveSegments: 10,
      });
      geo.rotateX(Math.PI / 2);
      return geo;
    });

    const buildWing = (isLeft: boolean): THREE.Group => {
      const wGroup = new THREE.Group();
      wGroup.position.set(0.22, 1.22, isLeft ? 0.32 : -0.32);

      const wingCore = new THREE.Group();
      if (!isLeft) wingCore.scale.z = -1;
      wGroup.add(wingCore);

      const membrane = new THREE.Mesh(wingMembraneGeo, membraneMat);
      membrane.rotation.x = -0.22;
      wingCore.add(membrane);

      const addBone = (ax: number, az: number, bx: number, bz: number, rA: number, rB: number) => {
        const p1 = new THREE.Vector3(ax, -az * Math.sin(-0.22), az * Math.cos(-0.22));
        const p2 = new THREE.Vector3(bx, -bz * Math.sin(-0.22), bz * Math.cos(-0.22));
        const len = p1.distanceTo(p2);
        const bone = new THREE.Mesh(getCylGeo(rB, rA, len, 10), scaleMat);
        bone.position.copy(p1).add(p2).multiplyScalar(0.5);
        bone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
        wingCore.add(bone);
      };

      addBone(0.24, 0.0, 0.44, 0.56, 0.068, 0.052);
      addBone(0.44, 0.56, 0.3, 1.26, 0.052, 0.04);
      addBone(0.3, 1.26, 0.08, 1.78, 0.036, 0.016);
      addBone(0.3, 1.26, -0.34, 1.48, 0.032, 0.014);
      addBone(0.3, 1.26, -0.62, 1.04, 0.03, 0.014);
      addBone(0.3, 1.26, -0.74, 0.54, 0.028, 0.013);

      const thumbClaw = new THREE.Mesh(getConeGeo(0.034, 0.16, 8), hornMat);
      thumbClaw.position.set(0.42, 0.28, 1.24);
      thumbClaw.rotation.z = -Math.PI * 0.38;
      wingCore.add(thumbClaw);

      return wGroup;
    };

    const wingL = buildWing(true);
    const wingR = buildWing(false);
    wingL.rotation.x = -0.36;
    wingR.rotation.x = 0.36;
    dragonGroup.add(wingL, wingR);

    // Sinuous curved TubeGeometry tail tapering to spade barb / ember / twin-fin
    const tailPivot = new THREE.Group();
    tailPivot.position.set(-0.62, 0.84, 0);
    dragonGroup.add(tailPivot);

    const tailMesh = new THREE.Mesh(
      getTubeGeo('dragon_tail_v2', [[0, 0, 0], [-0.45, -0.1, 0], [-0.95, -0.06, 0], [-1.42, 0.1, 0]], 16, 0.19, 10, 0.18),
      scaleMat
    );
    tailPivot.add(tailMesh);

    if (tailStyle === 0) {
      const spade = new THREE.Mesh(getConeGeo(0.14, 0.32, 4), hornMat);
      spade.scale.set(1.0, 1.0, 0.26);
      spade.position.set(-1.44, 0.1, 0);
      spade.rotation.z = Math.PI * 0.46;
      tailPivot.add(spade);
    } else if (tailStyle === 1) {
      const plume = new THREE.Mesh(getConeGeo(0.12, 0.36, 10), emberMat);
      plume.position.set(-1.46, 0.12, 0);
      plume.rotation.z = Math.PI * 0.46;
      tailPivot.add(plume);
    } else {
      [-0.08, 0.08].forEach((fz) => {
        const fin = new THREE.Mesh(getConeGeo(0.07, 0.28, 8), membraneMat);
        fin.scale.set(1.0, 1.0, 0.3);
        fin.position.set(-1.4, 0.1, fz);
        fin.rotation.z = Math.PI * 0.45;
        fin.rotation.y = fz > 0 ? -0.35 : 0.35;
        tailPivot.add(fin);
      });
    }

    addBibPlate(dragonGroup, bibNum, primary, 0.04, 0.94, 0.44, 0.38, 0.24);
    return {
      root,
      body,
      head: headPivot,
      leftArm: wingL,
      rightArm: wingR,
      leftLeg: fl,
      rightLeg: fr,
      rearLeftLeg: rl,
      rearRightLeg: rr,
      tail: tailPivot,
      labelAnchorY: 2.38 * scaleVar,
    };
  }

  if (archetype === 'hot_air_balloon') {
    const stripeAccents = ['#facc15', '#ffffff', '#38bdf8', '#fb7185', '#34d399', '#f97316'];
    const stripeHex = pick(stripeAccents, v);

    const basket = new THREE.Mesh(getRoundedBoxGeo(0.5, 0.38, 0.5, 0.05, 2), makeWoodMat('#854d0e'));
    basket.position.y = 0.46;
    body.add(basket);

    const ropeMat = makeMat('#a16207', 0.85, 0);
    [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([rx, rz]) => {
      const rope = new THREE.Mesh(getCylGeo(0.015, 0.015, 0.56, 8), ropeMat);
      rope.position.set(rx, 0.86, rz);
      body.add(rope);
    });

    const flame = new THREE.Mesh(
      getSphereGeo(0.11, 12, 10),
      new THREE.MeshStandardMaterial({
        color: '#ffedd5',
        emissive: new THREE.Color('#f97316'),
        emissiveIntensity: 2.4,
        roughness: 0.1,
      })
    );
    flame.position.set(0, 0.96, 0);
    body.add(flame);

    // Authentic teardrop hot-air balloon envelope (LatheGeometry!)
    const envelopeGeo = getLatheGeo(
      'balloon_envelope_teardrop',
      [
        [0.001, 0.98],
        [0.24, 1.02],
        [0.44, 1.28],
        [0.64, 1.62],
        [0.68, 1.9],
        [0.56, 2.22],
        [0.28, 2.44],
        [0.001, 2.5],
      ],
      24
    );
    const balloon = new THREE.Mesh(envelopeGeo, makeMat(primary, 0.62, 0.02));
    body.add(balloon);

    const band = new THREE.Mesh(getCylGeo(0.69, 0.64, 0.28, 24), makeMat(secondary, 0.6, 0.02));
    band.position.y = 1.76;
    const crownBand = new THREE.Mesh(getCylGeo(0.57, 0.66, 0.2, 24), makeMat(stripeHex, 0.6, 0.02));
    crownBand.position.y = 2.08;
    body.add(band, crownBand);

    addBibPlate(body, bibNum, primary, 0, 1.74, 0.7, 0.42, 0.28);
    return { root, body, labelAnchorY: 2.75 };
  }

  if (archetype === 'airship') {
    const woodHulls = ['#78350f', '#5c2d16', '#3e2723', '#6b4226'];
    const gondHex = pick(woodHulls, v);

    // Streamlined turned Zeppelin envelope (tapered elliptical profile, not stretched sphere!)
    const hullGeo = getLatheGeo(
      'airship_envelope',
      [
        [0.001, -1.2],
        [0.22, -1.04],
        [0.45, -0.68],
        [0.57, -0.22],
        [0.58, 0.24],
        [0.48, 0.72],
        [0.26, 1.06],
        [0.001, 1.2],
      ],
      24
    );
    const hull = new THREE.Mesh(hullGeo, makeCarPaintMat(primary));
    hull.rotation.z = -Math.PI * 0.5;
    hull.position.y = 1.36;
    body.add(hull);

    [-0.55, 0, 0.55].forEach((bx) => {
      const bScale = bx === 0 ? 1.0 : 0.85;
      const ring = new THREE.Mesh(getTorusGeo(0.57 * bScale, 0.03, 8, 24), makeGoldMat('#fbbf24'));
      ring.rotation.y = Math.PI * 0.5;
      ring.position.set(bx, 1.36, 0);
      body.add(ring);
    });

    const finMat = makeCarPaintMat(secondary);
    const finV = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.86, 0.05, 0.02, 1), finMat);
    finV.position.set(-0.92, 1.36, 0);
    const finH = new THREE.Mesh(getRoundedBoxGeo(0.42, 0.05, 0.9, 0.02, 1), finMat);
    finH.position.set(-0.92, 1.36, 0);
    body.add(finV, finH);

    const gondola = new THREE.Mesh(getRoundedBoxGeo(0.88, 0.34, 0.4, 0.05, 2), makeWoodMat(gondHex));
    gondola.position.y = 0.66;
    body.add(gondola);

    const winMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.9,
    });
    [-0.22, 0, 0.22].forEach((wx) => {
      const wL = new THREE.Mesh(getSphereGeo(0.05, 8, 6), winMat);
      wL.position.set(wx, 0.68, 0.2);
      const wR = wL.clone();
      wR.position.z = -0.2;
      body.add(wL, wR);
    });

    const propMat = makeGoldMat('#fbbf24');
    const propellers: THREE.Object3D[] = [];
    [-0.3, 0.3].forEach((pz) => {
      const prop = new THREE.Group();
      prop.position.set(-0.48, 0.68, pz);
      const hub = new THREE.Mesh(getCylGeo(0.05, 0.05, 0.08, 10), propMat);
      hub.rotation.z = Math.PI * 0.5;
      const b1 = new THREE.Mesh(getRoundedBoxGeo(0.03, 0.42, 0.07, 0.01, 1), propMat);
      const b2 = b1.clone();
      b2.rotation.x = Math.PI * 0.5;
      prop.add(hub, b1, b2);
      body.add(prop);
      propellers.push(prop);
    });

    addBibPlate(body, bibNum, primary, 0, 1.36, 0.59, 0.46, 0.28);
    return { root, body, propellers, labelAnchorY: 2.25 };
  }

  if (archetype === 'root_tree' || archetype === 'smoking_tree') {
    const trunkGeo = getLatheGeo(
      'root_tree_trunk',
      [
        [0.48, 0.34],
        [0.4, 0.58],
        [0.32, 0.98],
        [0.3, 1.34],
        [0.36, 1.48],
      ],
      16
    );
    const trunk = new THREE.Mesh(trunkGeo, makeWoodMat('#5c3818'));
    body.add(trunk);

    const leafMat1 = makeMat('#2f7a3d', 0.85, 0);
    const leafMat2 = makeMat('#3b8c48', 0.85, 0);
    const crown1 = new THREE.Mesh(getSphereGeo(0.58, 18, 14), leafMat1);
    crown1.position.set(0, 1.56, 0);
    const crown2 = new THREE.Mesh(getSphereGeo(0.45, 16, 12), leafMat2);
    crown2.position.set(0.24, 1.76, 0.2);
    const crown3 = crown2.clone();
    crown3.position.set(-0.24, 1.7, -0.2);
    body.add(crown1, crown2, crown3);

    addEyePair(head, 0.32, 1.04, 0.13, 0.06, '#141414');
    addSmileMouth(head, 0.34, 0.88, 0, 0.11);

    const fl = makeLimbPivot(body, 0.18, 0.44, 0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const fr = makeLimbPivot(body, 0.18, 0.44, -0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const rl = makeLimbPivot(body, -0.2, 0.44, 0.24, 0.1, 0.06, 0.44, '#4a2c13');
    const rr = makeLimbPivot(body, -0.2, 0.44, -0.24, 0.1, 0.06, 0.44, '#4a2c13');

    let puffOrbs: THREE.Object3D[] | undefined;
    if (archetype === 'smoking_tree') {
      const chimney = new THREE.Mesh(getCylGeo(0.09, 0.1, 0.42, 14), makeChromeMat());
      chimney.position.set(-0.08, 2.12, 0);
      body.add(chimney);
      puffOrbs = attachPuffSmoke(body, -0.08, 2.38, '#f1f5f9', 4);
    }

    addBibPlate(body, bibNum, primary, 0, 0.84, 0.38, 0.36, 0.24);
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
    const stemGeo = getLatheGeo(
      'mushroom_stem',
      [
        [0.001, 0.14],
        [0.36, 0.16],
        [0.38, 0.42],
        [0.31, 0.72],
        [0.27, 0.94],
      ],
      18
    );
    const stem = new THREE.Mesh(stemGeo, makeMat('#f8efe0', 0.68, 0));
    body.add(stem);

    const capColors = ['#d92638', '#7c3aed', '#ea6b15', '#0284c7', '#db2777'];
    const capGeo = getLatheGeo(
      'mushroom_cap_v2',
      [
        [0.24, 0.88],
        [0.68, 0.88],
        [0.69, 1.04],
        [0.54, 1.32],
        [0.26, 1.48],
        [0.001, 1.52],
      ],
      22
    );
    const cap = new THREE.Mesh(capGeo, makeMat(pick(capColors, v), 0.36, 0.04, { clearcoat: 0.4 }));
    body.add(cap);

    const spotMat = makeMat('#fffdf8', 0.45, 0);
    [[0.4, 1.18, 0.28], [-0.34, 1.2, -0.28], [0.12, 1.42, -0.1], [-0.38, 1.14, 0.3]].forEach(([sx, sy, sz]) => {
      const sp = new THREE.Mesh(getSphereGeo(0.11, 12, 10), spotMat);
      sp.scale.set(1.0, 0.55, 1.0);
      sp.position.set(sx, sy, sz);
      body.add(sp);
    });

    addEyePair(head, 0.31, 0.66, 0.13, 0.058);
    addSmileMouth(head, 0.32, 0.5, 0, 0.1);

    const ll = makeLimbPivot(body, 0, 0.2, 0.15, 0.08, 0.06, 0.2, '#f8efe0', '#8f4412');
    const rl = makeLimbPivot(body, 0, 0.2, -0.15, 0.08, 0.06, 0.2, '#f8efe0', '#8f4412');

    addBibPlate(body, bibNum, primary, 0, 0.48, 0.38, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, labelAnchorY: 1.85 };
  }

  if (archetype === 'banana') {
    const bananaGeo = getTubeGeo(
      'banana_curve_v2',
      [
        [-0.36, 1.22, 0],
        [-0.24, 0.88, 0],
        [0.02, 0.6, 0],
        [0.34, 0.52, 0],
        [0.54, 0.62, 0],
      ],
      16,
      0.22,
      10,
      0.42
    );
    const bananaBody = new THREE.Mesh(bananaGeo, makeMat('#f5cb22', 0.38, 0.02, { clearcoat: 0.35 }));
    body.add(bananaBody);

    const stemTip = new THREE.Mesh(getCylGeo(0.05, 0.08, 0.18, 10), makeMat('#5c3c16', 0.82, 0));
    stemTip.position.set(-0.39, 1.3, 0);
    stemTip.rotation.z = 0.28;
    body.add(stemTip);

    addEyePair(head, 0.22, 0.72, 0.14, 0.052);
    addSmileMouth(head, 0.24, 0.58, 0, 0.085);

    const ll = makeLimbPivot(body, 0, 0.26, 0.16, 0.07, 0.05, 0.32, '#f5cb22', shoeHex);
    const rl = makeLimbPivot(body, 0, 0.26, -0.16, 0.07, 0.05, 0.32, '#f5cb22', shoeHex);
    const lArm = makeLimbPivot(body, 0, 0.82, 0.26, 0.06, 0.04, 0.32, armHex);
    const rArm = makeLimbPivot(body, 0, 0.82, -0.26, 0.06, 0.04, 0.32, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.28, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.85 };
  }

  if (archetype === 'doughnut') {
    const frostings = ['#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#3b82f6'];
    const frostHex = pick(frostings, v);

    const dough = new THREE.Mesh(getTorusGeo(0.42, 0.22, 14, 26), makeMat('#e8b86d', 0.68, 0.02));
    dough.position.y = 0.72;
    dough.rotation.x = Math.PI * 0.5;
    body.add(dough);

    const icing = new THREE.Mesh(getTorusGeo(0.43, 0.17, 12, 24), makeGlazeMat(frostHex));
    icing.position.set(0, 0.79, 0);
    icing.rotation.x = Math.PI * 0.5;
    body.add(icing);

    const dripMat = makeGlazeMat(frostHex);
    for (let s = 0; s < 14; s++) {
      const ang = (s / 14) * Math.PI * 2;
      if (s % 2 === 0) {
        const drip = new THREE.Mesh(getSphereGeo(0.066, 8, 6), dripMat);
        drip.scale.set(0.85, 1.35, 0.85);
        drip.position.set(Math.cos(ang) * 0.56, 0.7, Math.sin(ang) * 0.56);
        body.add(drip);
      }
      const sp = new THREE.Mesh(getRoundedBoxGeo(0.09, 0.03, 0.03, 0.01, 1), makeGlazeMat(pick(['#ffffff', '#fbbf24', '#38bdf8', '#ef4444', '#a855f7'], s + v)));
      sp.position.set(Math.cos(ang) * 0.39, 0.94, Math.sin(ang) * 0.39);
      sp.rotation.y = ang + 0.5;
      body.add(sp);
    }

    const creamDot = new THREE.Mesh(getConeGeo(0.11, 0.12, 10), makeMat('#fffdf7', 0.45, 0));
    creamDot.position.set(0.36, 0.95, 0.18);
    const cherry = new THREE.Mesh(getSphereGeo(0.09, 12, 10), makeGlazeMat('#dc2626'));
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
    const robeGeo = getLatheGeo(
      'wizard_robe',
      [
        [0.001, 0.22],
        [0.4, 0.24],
        [0.34, 0.56],
        [0.24, 0.92],
        [0.001, 0.96],
      ],
      18
    );
    const robe = new THREE.Mesh(robeGeo, makeMat(primary, 0.75, 0.04));
    body.add(robe);

    const face = new THREE.Mesh(getSphereGeo(0.21, 18, 14), makeMat('#fcd5bd', 0.55, 0));
    face.position.y = 1.04;
    head.add(face);

    const beard = new THREE.Mesh(getConeGeo(0.24, 0.48, 14), makeFurMat('#ffffff', '#ffffff', 0.85));
    beard.rotation.x = Math.PI;
    beard.position.set(0.14, 0.82, 0);
    head.add(beard);

    const hatBrim = new THREE.Mesh(getCylGeo(0.42, 0.44, 0.038, 20), makeMat(secondary, 0.65, 0.05));
    hatBrim.position.set(0, 1.2, 0);
    const hatBand = new THREE.Mesh(getCylGeo(0.265, 0.265, 0.075, 18), makeGoldMat('#fbbf24'));
    hatBand.position.set(0, 1.24, 0);
    const hat = new THREE.Mesh(
      getTubeGeo('wizard_hat_spire', [[0, 1.24, 0], [-0.04, 1.54, 0], [-0.14, 1.82, 0], [-0.26, 1.92, 0]], 12, 0.24, 12, 0.08),
      makeMat(secondary, 0.65, 0.05)
    );
    head.add(hatBrim, hatBand, hat);

    const staff = new THREE.Mesh(getCylGeo(0.028, 0.03, 1.2, 10), makeWoodMat('#5c3c1e'));
    staff.position.set(0.35, 0.75, 0.25);
    body.add(staff);
    const crystal = new THREE.Mesh(
      getSphereGeo(0.08, 12, 10),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: new THREE.Color('#38bdf8'), emissiveIntensity: 2.0, roughness: 0.1 })
    );
    crystal.position.set(0.35, 1.32, 0.25);
    body.add(crystal);

    addEyePair(head, 0.19, 1.08, 0.09, 0.042);

    const ll = makeLimbPivot(body, 0, 0.25, 0.14, 0.08, 0.06, 0.3, primary, shoeHex);
    const rl = makeLimbPivot(body, 0, 0.25, -0.14, 0.08, 0.06, 0.3, primary, shoeHex);
    const lArm = makeLimbPivot(body, 0.05, 0.78, 0.28, 0.06, 0.05, 0.34, armHex);
    const rArm = makeLimbPivot(body, 0.05, 0.78, -0.28, 0.06, 0.05, 0.34, armHex);

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.32, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.1 };
  }

  if (archetype === 'detective') {
    const coatGeo = getLatheGeo(
      'detective_trench',
      [
        [0.001, 0.26],
        [0.37, 0.28],
        [0.31, 0.56],
        [0.27, 0.92],
        [0.001, 0.96],
      ],
      18
    );
    const coat = new THREE.Mesh(coatGeo, makeMat('#334155', 0.72, 0.06));
    body.add(coat);

    const belt = new THREE.Mesh(getCylGeo(0.31, 0.32, 0.075, 18), makeMat('#1e293b', 0.45, 0.15));
    belt.position.y = 0.56;
    const buckle = new THREE.Mesh(getRoundedBoxGeo(0.06, 0.1, 0.12, 0.015, 1), makeGoldMat('#fbbf24'));
    buckle.position.set(0.31, 0.56, 0);
    body.add(belt, buckle);

    const face = new THREE.Mesh(getSphereGeo(0.21, 18, 14), makeMat('#eac086', 0.52, 0));
    face.position.y = 1.04;
    head.add(face);

    const fedoraBrim = new THREE.Mesh(getCylGeo(0.32, 0.32, 0.036, 18), makeMat('#1e293b', 0.55, 0.08));
    fedoraBrim.position.y = 1.24;
    const fedoraBand = new THREE.Mesh(getCylGeo(0.225, 0.228, 0.055, 16), makeGoldMat('#d97706'));
    fedoraBand.position.y = 1.28;
    const fedoraCrown = new THREE.Mesh(getCylGeo(0.19, 0.22, 0.22, 16), makeMat('#1e293b', 0.55, 0.08));
    fedoraCrown.position.y = 1.36;
    head.add(fedoraBrim, fedoraBand, fedoraCrown);

    addEyePair(head, 0.19, 1.06, 0.09, 0.042);
    addSmileMouth(head, 0.2, 0.94, 0, 0.07);

    const ll = makeLimbPivot(body, 0, 0.28, 0.14, 0.08, 0.06, 0.32, '#1e293b', shoeHex);
    const rl = makeLimbPivot(body, 0, 0.28, -0.14, 0.08, 0.06, 0.32, '#1e293b', shoeHex);
    const lArm = makeLimbPivot(body, 0.06, 0.8, 0.28, 0.07, 0.05, 0.35, '#334155');
    const rArm = makeLimbPivot(body, 0.06, 0.8, -0.28, 0.07, 0.05, 0.35, '#334155');

    const magHandle = new THREE.Mesh(getCylGeo(0.02, 0.022, 0.18, 8), makeWoodMat('#5c3818'));
    magHandle.position.set(0.16, -0.24, 0.02);
    magHandle.rotation.z = -0.6;
    const magRim = new THREE.Mesh(getTorusGeo(0.1, 0.018, 8, 16), makeGoldMat('#fbbf24'));
    magRim.position.set(0.27, -0.16, 0.02);
    magRim.rotation.y = Math.PI * 0.5;
    const magLens = new THREE.Mesh(
      getCylGeo(0.09, 0.09, 0.02, 12),
      makeMat('#bae6fd', 0.05, 0.08, { transparent: true, opacity: 0.45 })
    );
    magLens.rotation.z = Math.PI * 0.5;
    magLens.position.set(0.27, -0.16, 0.02);
    rArm.add(magHandle, magRim, magLens);

    addBibPlate(body, bibNum, primary, 0, 0.62, 0.34, 0.3, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.0 };
  }

  if (archetype === 'candle_car') {
    const saucerGeo = getLatheGeo(
      'candle_saucer_base',
      [
        [0.001, 0.14],
        [0.44, 0.14],
        [0.54, 0.22],
        [0.58, 0.28],
        [0.42, 0.26],
        [0.34, 0.3],
      ],
      22
    );
    const saucer = new THREE.Mesh(saucerGeo, makeGoldMat('#d4af37'));
    body.add(saucer);

    const waxGeo = getLatheGeo(
      'candle_car_wax',
      [
        [0.001, 0.24],
        [0.35, 0.24],
        [0.34, 0.62],
        [0.32, 0.98],
        [0.24, 0.96],
        [0.001, 0.94],
      ],
      20
    );
    const candleWax = new THREE.Mesh(waxGeo, makeGlazeMat('#fef3c7'));
    body.add(candleWax);

    const dripMat = makeGlazeMat('#fff8dc');
    for (let d = 0; d < 6; d++) {
      const ang = (d / 6) * Math.PI * 2;
      const dLen = 0.16 + (d % 3) * 0.08;
      const drip = new THREE.Mesh(getCylGeo(0.036, 0.028, dLen, 8), dripMat);
      drip.position.set(Math.cos(ang) * 0.32, 0.94 - dLen * 0.5, Math.sin(ang) * 0.32);
      body.add(drip);
    }

    const wick = new THREE.Mesh(getCylGeo(0.024, 0.024, 0.14, 8), makeMat('#1c1917', 0.9, 0));
    wick.position.y = 1.04;
    const flameOuter = new THREE.Mesh(
      getConeGeo(0.14, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: new THREE.Color('#ea580c'), emissiveIntensity: 2.0, roughness: 0.1, transparent: true, opacity: 0.85 })
    );
    flameOuter.position.y = 1.24;
    const flameCore = new THREE.Mesh(
      getSphereGeo(0.075, 10, 8),
      new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: new THREE.Color('#fde047'), emissiveIntensity: 2.6, roughness: 0.05 })
    );
    flameCore.position.y = 1.16;
    body.add(wick, flameOuter, flameCore);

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
    const coat = new THREE.Mesh(
      getLatheGeo('gnome_coat', [[0.001, 0.28], [0.36, 0.3], [0.32, 0.62], [0.25, 0.88], [0.001, 0.9]], 16),
      makeMat(coatHex, 0.72, 0)
    );
    body.add(coat);

    const face = new THREE.Mesh(getSphereGeo(0.24, 18, 14), makeMat('#fcc9a8', 0.54, 0));
    face.position.y = 1.02;
    head.add(face);

    const beard = new THREE.Mesh(getConeGeo(0.24, 0.46, 14), makeFurMat('#ffffff', '#ffffff', 0.85));
    beard.rotation.x = Math.PI;
    beard.position.set(0.16, 0.8, 0);
    head.add(beard);

    const hat = new THREE.Mesh(
      getTubeGeo('gnome_hat_curved', [[0, 1.18, 0], [-0.04, 1.44, 0], [-0.14, 1.66, 0], [-0.24, 1.76, 0]], 10, 0.24, 12, 0.08),
      makeMat(hatHex, 0.6, 0.05)
    );
    head.add(hat);

    addEyePair(head, 0.22, 1.06, 0.1, 0.048);

    const ll = makeLimbPivot(body, 0, 0.3, 0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const rl = makeLimbPivot(body, 0, 0.3, -0.14, 0.09, 0.07, 0.3, '#1e3a8a', '#5c3c1e');
    const lArm = makeLimbPivot(body, 0.07, 0.76, 0.3, 0.07, 0.05, 0.32, coatHex);
    const rArm = makeLimbPivot(body, 0.07, 0.76, -0.3, 0.07, 0.05, 0.32, coatHex);

    addBibPlate(body, bibNum, primary, 0, 0.58, 0.34, 0.32, 0.2);
    return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 2.05 };
  }

  if (archetype === 'robot') {
    const botHex = primary;
    const torso = new THREE.Mesh(getRoundedBoxGeo(0.56, 0.66, 0.56, 0.06, 2), makeCarPaintMat(botHex));
    torso.position.y = 0.76;
    body.add(torso);

    // Armored shoulder pauldrons + chest reactor emblem
    [-0.36, 0.36].forEach((pz) => {
      const pauldron = new THREE.Mesh(getSphereGeo(0.14, 12, 10), makeChromeMat());
      pauldron.position.set(0, 1.04, pz);
      body.add(pauldron);
    });

    const botHead = new THREE.Mesh(getRoundedBoxGeo(0.46, 0.4, 0.44, 0.06, 2), makeChromeMat());
    botHead.position.y = 1.34;
    head.add(botHead);

    const visor = new THREE.Mesh(
      getRoundedBoxGeo(0.08, 0.14, 0.34, 0.02, 1),
      new THREE.MeshStandardMaterial({
        color: secondary,
        emissive: new THREE.Color(secondary),
        emissiveIntensity: 1.5,
        roughness: 0.1,
      })
    );
    visor.position.set(0.24, 1.36, 0);
    head.add(visor);

    const antenna = new THREE.Mesh(getCylGeo(0.024, 0.024, 0.28, 10), makeChromeMat());
    antenna.position.set(0, 1.66, 0);
    const orb = new THREE.Mesh(
      getSphereGeo(0.068, 12, 10),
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
  const belly = new THREE.Mesh(
    getLatheGeo('monster_torso', [[0.001, 0.32], [0.46, 0.46], [0.54, 0.84], [0.46, 1.22], [0.28, 1.44], [0.001, 1.48]], 18),
    makeFurMat(primary, secondary, 0.88)
  );
  body.add(belly);

  const spot = new THREE.Mesh(getSphereGeo(0.32, 16, 12), makeFurMat(secondary, '#ffffff', 0.88));
  spot.position.set(0.24, 0.76, 0);
  body.add(spot);

  const hornMat = makeGoldMat('#fde047');
  [-0.22, 0.22].forEach((zOff) => {
    const horn = new THREE.Mesh(
      getTubeGeo(`mon_horn:${zOff > 0 ? 'l' : 'r'}`, [[0, 1.4, zOff], [0.04, 1.56, zOff * 1.15], [0.12, 1.68, zOff * 0.9]], 8, 0.068, 8, 0.2),
      hornMat
    );
    head.add(horn);
  });

  addEyePair(head, 0.4, 1.1, 0.17, 0.088, '#f43f5e');
  addSmileMouth(head, 0.43, 0.86, 0, 0.16, '#0f172a');

  const ll = makeLimbPivot(body, 0, 0.36, 0.22, 0.12, 0.1, 0.36, primary, secondary);
  const rl = makeLimbPivot(body, 0, 0.36, -0.22, 0.12, 0.1, 0.36, primary, secondary);
  const lArm = makeLimbPivot(body, 0.08, 0.96, 0.48, 0.09, 0.07, 0.44, primary);
  const rArm = makeLimbPivot(body, 0.08, 0.96, -0.48, 0.09, 0.07, 0.44, primary);

  addBibPlate(body, bibNum, primary, 0, 0.78, 0.54, 0.38, 0.26);
  return { root, body, head, leftLeg: ll, rightLeg: rl, leftArm: lArm, rightArm: rArm, labelAnchorY: 1.95 };
}
