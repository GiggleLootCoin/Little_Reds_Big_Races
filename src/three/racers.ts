import * as THREE from 'three';
import { RACER_ARCHETYPE_MAP } from '../data/racers';
import type { RaceThemeId, RacerArchetypeId } from '../types/race';
import { addContactShadow, enableShadows, type RacerRig, type RigParts } from './racerBuilders/common';
import { buildAnimalRacer, type AnimalArchetype } from './racerBuilders/animals';
import { buildFantasyRacer } from './racerBuilders/fantasy';
import { buildVehicleRacer } from './racerBuilders/vehicles';
import { buildApplianceRacer } from './racerBuilders/appliances';
import { buildWaterRacer } from './racerBuilders/water';

export type { RacerRig } from './racerBuilders/common';

const THEME_DEFAULT_ARCHETYPE: Record<RaceThemeId, RacerArchetypeId> = {
  safari: 'camel',
  lilymarsh: 'frog',
  dog_park: 'dog_spaniel',
  dirtarena: 'monster_truck',
  suburbia: 'delivery_van',
  dragonpeak: 'dragon',
  turtle_park: 'turtle',
  skyway: 'ufo_human',
  balloon_fest: 'hot_air_balloon',
  airship_harbor: 'airship',
  pirate_cove: 'pirate_ship',
  jungle: 'gorilla',
  laundry: 'washing_machine',
  pasture: 'horse',
  cow_pasture: 'cow',
  fox_woods: 'fox',
  tiger_wilds: 'tiger',
  uber_city: 'food_car',
  speedway: 'classic_car',
  mug_cafe: 'coffee_mug',
  cat_garden: 'cat',
  unicorn_kingdom: 'unicorn',
  vacuum_house: 'vacuum',
  kitchen: 'toaster',
  kettle_teahouse: 'kettle',
  ice_cream_coast: 'ice_cream_van',
  banana_run: 'banana',
  doughnut_bakery: 'doughnut',
  milk_express: 'milk_carton',
  panda_grove: 'panda',
  wizard_spire: 'wizard',
  detective_alley: 'detective',
  candle_speedway: 'candle_car',
  supercar_gp: 'supercar',
};

export function createRacerRig(
  archetypeOrTheme: RacerArchetypeId | RaceThemeId,
  primary: string,
  secondary: string,
  index: number,
  bibNum: number,
  laneCount: number,
  shadowTex: THREE.Texture
): RacerRig {
  const archetypeId: RacerArchetypeId =
    RACER_ARCHETYPE_MAP[archetypeOrTheme as RacerArchetypeId]
      ? (archetypeOrTheme as RacerArchetypeId)
      : THEME_DEFAULT_ARCHETYPE[archetypeOrTheme as RaceThemeId] || 'camel';

  const def = RACER_ARCHETYPE_MAP[archetypeId];
  let parts: RigParts;

  if (
    def.category === 'fantasy' ||
    archetypeId === 'banana' ||
    archetypeId === 'doughnut' ||
    archetypeId === 'wizard' ||
    archetypeId === 'detective' ||
    archetypeId === 'candle_car'
  ) {
    parts = buildFantasyRacer(
      archetypeId as
        | 'dragon'
        | 'ufo_human'
        | 'hot_air_balloon'
        | 'airship'
        | 'root_tree'
        | 'smoking_tree'
        | 'mushroom'
        | 'gnome'
        | 'robot'
        | 'monster'
        | 'banana'
        | 'doughnut'
        | 'wizard'
        | 'detective'
        | 'candle_car',
      primary,
      secondary,
      bibNum
    );
  } else if (def.category === 'vehicles') {
    parts = buildVehicleRacer(
      archetypeId as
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
        | 'lawn_mower'
        | 'supercar',
      primary,
      secondary,
      bibNum
    );
  } else if (def.category === 'appliances') {
    parts = buildApplianceRacer(
      archetypeId as
        | 'washing_machine'
        | 'vacuum'
        | 'toaster'
        | 'kettle'
        | 'coffee_mug'
        | 'fridge'
        | 'food_mixer'
        | 'milk_carton',
      primary,
      secondary,
      bibNum
    );
  } else if (def.category === 'water') {
    parts = buildWaterRacer(
      archetypeId as 'pirate_ship' | 'sailing_ship' | 'speedboat' | 'wooden_boat' | 'sea_creature',
      primary,
      secondary,
      bibNum
    );
  } else {
    parts = buildAnimalRacer(archetypeId as AnimalArchetype, primary, secondary, bibNum);
  }

  const baseScale = laneCount <= 8 ? 1.0 : laneCount <= 16 ? 0.88 : laneCount <= 24 ? 0.78 : 0.72;
  parts.body.scale.setScalar(baseScale);
  enableShadows(parts.body, laneCount <= 20);

  const shadowSize = def.footprintScale ?? 1.65;
  const contactShadow = addContactShadow(
    parts.root,
    shadowTex,
    shadowSize * baseScale,
    shadowSize * 0.78 * baseScale
  );

  return {
    ...parts,
    contactShadow,
    baseScale,
    labelAnchorY: parts.labelAnchorY * baseScale,
    phaseOffset: index * 1.13 + (index % 5) * 0.42,
  };
}

export function animateRacerRig(
  rig: RacerRig,
  archetypeOrTheme: RacerArchetypeId | RaceThemeId,
  elapsed: number,
  speedNorm: number,
  isCelebrating: boolean
): void {
  const archetypeId: RacerArchetypeId =
    RACER_ARCHETYPE_MAP[archetypeOrTheme as RacerArchetypeId]
      ? (archetypeOrTheme as RacerArchetypeId)
      : THEME_DEFAULT_ARCHETYPE[archetypeOrTheme as RaceThemeId] || 'camel';

  const gait = RACER_ARCHETYPE_MAP[archetypeId]?.gait ?? 'quadruped';
  const ph = rig.phaseOffset;
  const phase = elapsed * (gait === 'roll' ? 14.5 : 10.2) + ph;
  const bs = rig.baseScale;

  if (isCelebrating) {
    const jump = Math.abs(Math.sin(elapsed * 7.2));
    const stretch = (jump - 0.35) * 0.085;
    rig.body.position.y = jump * 0.82;
    rig.body.scale.set(bs * (1 - stretch * 0.45), bs * (1 + stretch), bs * (1 - stretch * 0.45));
    rig.body.rotation.y = Math.sin(elapsed * 3.4) * 0.52;
    rig.body.rotation.z = Math.sin(elapsed * 7.2) * 0.08;
    rig.body.rotation.x = 0;
    if (rig.leftArm) rig.leftArm.rotation.z = 0.88 + Math.sin(elapsed * 11.5) * 0.28;
    if (rig.rightArm) rig.rightArm.rotation.z = -0.88 - Math.sin(elapsed * 11.5) * 0.28;
    if (rig.head) {
      rig.head.rotation.z = Math.sin(elapsed * 7.5) * 0.14;
      rig.head.rotation.y = Math.sin(elapsed * 4.2) * 0.18;
    }
    return;
  }

  if (speedNorm < 0.05) {
    const breath = Math.sin(elapsed * 2.5 + ph);
    const sway = Math.sin(elapsed * 1.45 + ph);
    rig.body.position.y = gait === 'hover' ? 0.12 + breath * 0.06 : Math.max(0, breath * 0.03);
    rig.body.scale.set(bs * (1 - breath * 0.012), bs * (1 + breath * 0.016), bs * (1 - breath * 0.012));
    rig.body.rotation.set(Math.cos(elapsed * 1.3 + ph) * 0.02, sway * 0.03, sway * 0.025);
    if (rig.head) {
      rig.head.rotation.y = Math.sin(elapsed * 1.25 + ph) * 0.15;
      rig.head.rotation.z = Math.cos(elapsed * 1.6 + ph) * 0.04;
    }
    if (archetypeId === 'dragon') {
      const idleFlap = Math.sin(elapsed * 2.2 + ph) * 0.16;
      if (rig.leftArm) rig.leftArm.rotation.x = -0.32 + idleFlap;
      if (rig.rightArm) rig.rightArm.rotation.x = 0.32 - idleFlap;
      if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * 1.7 + ph) * 0.18;
    }
    return;
  }

  const amp = Math.min(1.42, Math.max(0.35, speedNorm));

  if (archetypeId === 'dragon') {
    // Majestic dragon wing-beat flight hovering boldly above the volcanic track
    const beat = phase * 0.62;
    const flap = Math.sin(beat);
    rig.body.position.y = 0.72 + Math.sin(beat - 0.55) * 0.28 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = -0.06 * amp + Math.cos(beat) * 0.06;
    rig.body.rotation.x = Math.sin(beat * 0.5) * 0.09;
    rig.body.rotation.y = Math.sin(beat * 0.35) * 0.05;
    if (rig.leftArm) rig.leftArm.rotation.x = -0.28 + flap * 0.68;
    if (rig.rightArm) rig.rightArm.rotation.x = 0.28 - flap * 0.68;
    if (rig.leftLeg) rig.leftLeg.rotation.z = -0.35 + flap * 0.18;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -0.35 - flap * 0.14;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = -0.52 + flap * 0.16;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = -0.52 - flap * 0.16;
    if (rig.head) {
      rig.head.rotation.z = -Math.sin(beat - 0.3) * 0.08;
      rig.head.rotation.y = Math.sin(beat * 0.45) * 0.1;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(beat * 1.1) * 0.22;
      rig.tail.rotation.z = Math.cos(beat * 0.9) * 0.1;
    }
  } else if (gait === 'roll' || gait === 'skate') {
    rig.body.position.y = Math.sin(phase * 2.2) * 0.025 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = Math.max(-0.04, Math.min(0.08, (amp - 0.9) * 0.06));
    rig.body.rotation.x = Math.sin(phase * 1.1) * 0.035;
    rig.body.rotation.y = 0;
    if (rig.wheels) {
      for (const w of rig.wheels) w.rotation.z -= 0.48 * amp;
    }
  } else if (gait === 'hover') {
    rig.body.position.y = 0.22 + Math.sin(phase * 0.8) * 0.12;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = -0.07 * amp + Math.sin(phase * 0.5) * 0.04;
    rig.body.rotation.x = Math.sin(phase * 0.9) * 0.06;
    if (rig.leftArm) rig.leftArm.rotation.x = 0.2 + Math.sin(phase * 1.5) * 0.35 * amp;
    if (rig.rightArm) rig.rightArm.rotation.x = -0.2 - Math.sin(phase * 1.5) * 0.35 * amp;
  } else if (gait === 'swim') {
    rig.body.position.y = Math.sin(phase * 0.95) * 0.08 + 0.02;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = Math.sin(phase * 0.72) * 0.065;
    rig.body.rotation.x = Math.sin(phase * 1.25) * 0.08;
    if (rig.leftArm) rig.leftArm.rotation.y = Math.sin(phase * 1.65) * 0.35;
    if (rig.rightArm) rig.rightArm.rotation.y = -Math.sin(phase * 1.65) * 0.35;
  } else if (gait === 'hop') {
    const hop = Math.abs(Math.sin(phase * 1.18));
    const sq = (hop - 0.42) * 0.08 * amp;
    rig.body.position.y = hop * 0.36 * amp;
    rig.body.scale.set(bs * (1 - sq * 0.45), bs * (1 + sq), bs * (1 - sq * 0.45));
    rig.body.rotation.z = -0.14 * amp + Math.cos(phase * 1.18) * 0.08;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(phase * 1.18) * 0.65 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = Math.sin(phase * 1.18) * 0.65 * amp;
  } else if (gait === 'waddle') {
    const w = Math.sin(phase * 1.38);
    rig.body.position.y = Math.abs(w) * 0.16 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.x = w * 0.2 * amp;
    rig.body.rotation.z = -0.14 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = w * 0.62 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -w * 0.62 * amp;
    if (rig.leftArm) rig.leftArm.rotation.x = 0.2 + Math.abs(w) * 0.32 * amp;
    if (rig.rightArm) rig.rightArm.rotation.x = -0.2 - Math.abs(w) * 0.32 * amp;
  } else if (gait === 'biped' || gait === 'rootwalk') {
    const s = Math.sin(phase * 1.32);
    rig.body.position.y = Math.abs(Math.cos(phase * 1.32)) * 0.2 * amp;
    rig.body.scale.setScalar(bs);
    rig.body.rotation.z = -0.12 * amp;
    rig.body.rotation.y = s * 0.08 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = s * 0.72 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = -s * 0.72 * amp;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = -s * 0.68 * amp;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = s * 0.68 * amp;
    if (rig.leftArm) rig.leftArm.rotation.z = -s * 0.6 * amp;
    if (rig.rightArm) rig.rightArm.rotation.z = s * 0.6 * amp;
  } else if (gait === 'slither') {
    rig.body.position.y = 0.02;
    rig.body.scale.set(bs * (1 + Math.sin(phase * 1.8) * 0.08), bs, bs);
    rig.body.rotation.y = Math.sin(phase * 1.6) * 0.12 * amp;
  } else {
    // quadruped gallop
    const g = phase * 1.3;
    const arc = Math.abs(Math.sin(g));
    const sq = (arc - 0.42) * 0.05 * amp;
    rig.body.position.y = arc * 0.24 * amp;
    rig.body.scale.set(bs * (1 + sq * 0.3), bs * (1 - sq * 0.45), bs * (1 - sq * 0.35));
    rig.body.rotation.z = Math.sin(g) * 0.12 * amp;
    if (rig.head) rig.head.rotation.z = -Math.sin(g + 0.45) * 0.12 * amp;
    if (rig.leftLeg) rig.leftLeg.rotation.z = Math.sin(g) * 0.68 * amp;
    if (rig.rightLeg) rig.rightLeg.rotation.z = Math.sin(g + 0.72) * 0.68 * amp;
    if (rig.rearLeftLeg) rig.rearLeftLeg.rotation.z = -Math.sin(g + 0.35) * 0.66 * amp;
    if (rig.rearRightLeg) rig.rearRightLeg.rotation.z = -Math.sin(g + 1.05) * 0.66 * amp;
    if (rig.tail) rig.tail.rotation.z = Math.sin(g * 1.45) * 0.28 * amp;
  }

  // Toaster toast pop, spinning washing machine drum / mixer whisk / airship propeller, puffing smoke
  if (rig.propellers) {
    for (const p of rig.propellers) {
      p.rotation.x += 0.32 * amp;
      p.rotation.y += 0.22 * amp;
    }
  }
  if (rig.popParts) {
    const popOffset = Math.max(0, Math.sin(phase * 1.4)) * 0.26 * amp;
    for (const part of rig.popParts) {
      part.position.y = 0.94 + popOffset;
    }
  }
  if (rig.puffOrbs) {
    for (let i = 0; i < rig.puffOrbs.length; i++) {
      const p = rig.puffOrbs[i];
      const baseX = (p.userData.baseX as number) ?? 0;
      const baseY = (p.userData.baseY as number) ?? 1.2;
      const t = (elapsed * 1.15 + i * 0.32 + ph) % 1;
      p.position.y = baseY + t * 0.72;
      p.position.x = baseX - t * 0.42;
      p.scale.setScalar(0.55 + t * 0.95);
    }
  }
  if (rig.wakeRing) {
    const wPulse = 0.92 + Math.sin(elapsed * 4.2 + ph) * 0.16;
    rig.wakeRing.scale.set(wPulse * 1.15, 1, wPulse);
  }
}
