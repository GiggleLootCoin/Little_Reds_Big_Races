import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { EVENT_MAP, RACE_EVENTS, STARTER_PRESETS } from '../data/events';
import { RACER_ARCHETYPES, RACER_ARCHETYPE_MAP, RACER_CATEGORY_META } from '../data/racers';
import { CONCERT_A_HZ, getRecommendedTrackSlug, midiToFreq, migrateLegacyTrackSlug, RACING_TRACKS } from './racingMusic';
import { dedupeNames, generateDrawCode, parseNamesInput, secureShuffle } from './random';
import { getDefaultState, loadPersistedState } from './storage';
import { computeAdaptiveStep, guessInitialAntialias, resolveLabelCollisions, resolveQualityTier, shouldEnableAntialias } from '../three/RaceEngine';
import { getTrackProfile } from '../three/environments';

test('RACE_EVENTS defines 26 unique valid year-round worlds across 5 categories with strict isolation', () => {
  assert.equal(RACE_EVENTS.length, 26);
  const ids = new Set<string>();
  const cats = new Set<string>();
  for (const ev of RACE_EVENTS) {
    assert.ok(ev.id && ev.name && ev.shortName && ev.soundProfile && ev.category, `Missing metadata on ${ev.id}`);
    assert.ok(!ids.has(ev.id), `Duplicate event id ${ev.id}`);
    ids.add(ev.id);
    cats.add(ev.category);
    assert.equal(EVENT_MAP[ev.id]?.id, ev.id);
  }
  assert.equal(cats.size, 5);
  assert.deepEqual(EVENT_MAP.safari.defaultLineup, ['camel']);
  assert.deepEqual(EVENT_MAP.lilymarsh.defaultLineup, ['frog']);
  assert.equal(EVENT_MAP.lilymarsh.isWaterTrack, true);
  assert.deepEqual(EVENT_MAP.dragonpeak.defaultLineup, ['dragon']);
  assert.deepEqual(EVENT_MAP.turtle_park.defaultLineup, ['turtle']);
  assert.deepEqual(EVENT_MAP.skyway.defaultLineup, ['ufo_human']);
  assert.deepEqual(EVENT_MAP.balloon_fest.defaultLineup, ['hot_air_balloon']);
  assert.deepEqual(EVENT_MAP.airship_harbor.defaultLineup, ['airship']);
  assert.deepEqual(EVENT_MAP.pirate_cove.defaultLineup, ['pirate_ship']);
  assert.equal(EVENT_MAP.pirate_cove.isWaterTrack, true);
  assert.deepEqual(EVENT_MAP.suburbia.defaultLineup, ['delivery_van']);
  assert.deepEqual(EVENT_MAP.uber_city.defaultLineup, ['food_car']);
  assert.deepEqual(EVENT_MAP.mug_cafe.defaultLineup, ['coffee_mug']);
});

test('RACER_ARCHETYPES defines 60 unique racers across 5 categories with strictly human UFO pilot', () => {
  assert.equal(RACER_ARCHETYPES.length, 60);
  assert.equal(RACER_CATEGORY_META.length, 5);
  const ids = new Set<string>();
  const cats = new Set<string>();
  for (const racer of RACER_ARCHETYPES) {
    assert.ok(racer.id && racer.name && racer.shortName && racer.category, `Missing racer metadata on ${racer.id}`);
    assert.ok(!ids.has(racer.id), `Duplicate racer id ${racer.id}`);
    ids.add(racer.id);
    cats.add(racer.category);
    assert.equal(RACER_ARCHETYPE_MAP[racer.id]?.id, racer.id);
  }
  for (const meta of RACER_CATEGORY_META) {
    assert.ok(cats.has(meta.id), `Missing racers in category ${meta.id}`);
  }

  const ufo = RACER_ARCHETYPE_MAP.ufo_human;
  assert.ok(ufo, 'ufo_human archetype must exist');
  assert.match(ufo.name + ' ' + ufo.trait, /Human/i);
  assert.ok(!/alien|martian|extraterrestrial/i.test(`${ufo.name} ${ufo.shortName} ${ufo.trait}`));
});

test('Audio rights safety: default track is original racing soundtrack, zero holiday tracks or legacy MP3s', () => {
  const def = getDefaultState();
  assert.equal(def.audio.selectedTrackId, 'safari-sunbeat');
  assert.equal(def.qualityTier, 'auto');

  const slugs = new Set(RACING_TRACKS.map((t) => t.slug));
  assert.equal(RACING_TRACKS.length, 37);
  assert.equal(slugs.size, 37, 'All 37 soundtracks must have unique slugs');
  const dnbTracks = RACING_TRACKS.filter((t) => t.category === 'DnB');
  assert.equal(dnbTracks.length, 8, 'Expected 8 original 432 Hz DnB tracks (incl. Liquid & Soulful)');
  const urbanTracks = RACING_TRACKS.filter((t) => t.category === 'Bass & Urban');
  assert.equal(urbanTracks.length, 3, 'Expected 3 original 432 Hz Drill, Trap, and UK Garage tracks');
  assert.equal(CONCERT_A_HZ, 432, 'Music engine must be strictly tuned to 432 Hz');
  assert.equal(midiToFreq(69), 432, 'A4 (MIDI 69) must resolve to exactly 432 Hz');

  const musicSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/racingMusic.ts'), 'utf8');
  assert.ok(!/\b440\b/.test(musicSrc.replace(/440 Hz/g, '')), 'Zero 440 Hz frequency math allowed in racingMusic.ts');

  for (const track of RACING_TRACKS) {
    assert.notEqual(track.sourceTag as string, 'Studio Recording', `Track ${track.slug} mislabeled Studio Recording`);
    assert.ok(!track.slug.endsWith('-master'), `Legacy master slug still exposed: ${track.slug}`);
  }

  const assigned = new Set<string>();
  for (const ev of RACE_EVENTS) {
    const rec = getRecommendedTrackSlug(ev.id);
    assert.ok(slugs.has(rec), `Recommended track "${rec}" missing for event "${ev.id}"`);
    assert.ok(!assigned.has(rec), `Track "${rec}" is shared by multiple worlds — every world must have its own unique song`);
    assigned.add(rec);
  }
  assert.equal(assigned.size, 26, 'All 26 worlds must have 26 distinct soundtracks');

  // Verify LoadingScreen has zero keyboard emojis
  const loadingSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/LoadingScreen.tsx'), 'utf8');
  assert.ok(!/[✨⭐✦★🎉🏆🔥💎⚡]/u.test(loadingSrc), 'LoadingScreen must not contain keyboard emojis');

  // Legacy holiday slugs cleanly migrate to original racing tracks
  assert.equal(migrateLegacyTrackSlug('snowglobe-waltz'), 'turbo-grand-prix');
  assert.equal(migrateLegacyTrackSlug('jingle-bells'), 'turbo-grand-prix');

  // Verify quarantined directory is gone
  const quarantinedDir = path.resolve(process.cwd(), 'public/assets/audio');
  assert.equal(fs.existsSync(quarantinedDir), false, 'public/assets/audio must be deleted');
});

test('Zero holiday references remain in events, racers, tracks, or presets', () => {
  const holidayRe = /christmas|xmas|holiday|santa|reindeer|snowman|gingerbread|nutcracker|caroler|mistletoe|candy_cane|candycane|sleigh|turkey|wreath|tinsel|stocking|northpole/i;
  const corpus = [
    ...RACE_EVENTS.map((e) => `${e.id} ${e.name} ${e.shortName} ${e.tagline} ${e.description}`),
    ...RACER_ARCHETYPES.map((r) => `${r.id} ${r.name} ${r.shortName} ${r.trait}`),
    ...RACING_TRACKS.map((t) => `${t.slug} ${t.title} ${t.description}`),
    ...STARTER_PRESETS.map((p) => `${p.title} ${p.names.join(' ')}`),
  ].join('\n');
  assert.equal(holidayRe.test(corpus), false, 'Holiday term detected in game data');
});

test('resolveQualityTier starts real mobile GPUs at balanced and reserves immediate performance for software GL or <=2GB RAM', () => {
  assert.equal(resolveQualityTier('auto', false, 'PowerVR Rogue GE8320', true, 3, 8), 'balanced');
  assert.equal(resolveQualityTier('auto', false, 'PowerVR Rogue GE8320', true, 2, 4), 'performance');
  assert.equal(resolveQualityTier('auto', false, 'Mali-G52', true, 4, 8), 'balanced');
  assert.equal(resolveQualityTier('auto', true, 'SwiftShader', false, 8, 8), 'performance');
  assert.equal(resolveQualityTier('auto', false, 'Apple GPU', true, 4, 6), 'balanced');
  assert.equal(resolveQualityTier('auto', false, 'ANGLE (NVIDIA RTX 4070)', false, 16, 16), 'high');
  assert.equal(resolveQualityTier('performance', false, 'ANGLE (NVIDIA RTX 4070)', false, 16, 16), 'performance');
  assert.equal(resolveQualityTier('high', true, 'SwiftShader', true, 2, 2), 'high');
});

test('computeAdaptiveStep degrades DPR -> particle stride -> shadow size -> shadows off, then recovers smoothly', () => {
  const s1 = computeAdaptiveStep(44, 1.5, 1.5, 1, 1536, true, 'balanced');
  assert.equal(s1.nextDpr, 1.35);
  assert.equal(s1.nextShadowsEnabled, true);
  assert.equal(s1.nextParticleStride, 1);

  const s2 = computeAdaptiveStep(44, 0.85, 1.5, 1, 1536, true, 'balanced');
  assert.equal(s2.nextParticleStride, 2);
  assert.equal(s2.nextShadowsEnabled, true);

  const s3 = computeAdaptiveStep(44, 0.85, 1.5, 3, 1536, true, 'balanced');
  assert.equal(s3.nextShadowSize, 1024);
  assert.equal(s3.nextShadowsEnabled, true);

  const s4 = computeAdaptiveStep(60, 0.85, 1.5, 3, 1024, true, 'balanced');
  assert.equal(s4.nextShadowsEnabled, false);
  assert.equal(s4.nextTier, 'performance');

  const rec = computeAdaptiveStep(16, 0.85, 1.5, 3, 1024, false, 'performance');
  assert.equal(rec.nextShadowsEnabled, true);
  assert.equal(rec.nextTier, 'balanced');
});

test('random helpers preserve fairness, deduplication, and draw codes', () => {
  const parsed = parseNamesInput('Alice\nBob, alice\n\nCarol\r\nDave', false);
  assert.deepEqual(parsed, ['Alice', 'Bob', 'alice', 'Carol', 'Dave']);
  const deduped = dedupeNames(parsed);
  assert.deepEqual(deduped, ['Alice', 'Bob', 'Carol', 'Dave']);

  const shuffled = secureShuffle(['a', 'b', 'c', 'd', 'e']);
  assert.equal(shuffled.length, 5);
  assert.deepEqual([...shuffled].sort(), ['a', 'b', 'c', 'd', 'e']);

  const code = generateDrawCode();
  assert.match(code, /^[A-Z0-9-]{4,16}$/);
});

test('storage loadPersistedState safely falls back when window is undefined', () => {
  const loaded = loadPersistedState();
  assert.equal(loaded.audio.selectedTrackId, 'safari-sunbeat');
  assert.equal(loaded.racerLineupMode, 'category_mix');
  assert.equal(loaded.qualityTier, 'auto');
  assert.ok(loaded.activeNames.length >= 2);
});

test('shouldEnableAntialias disables expensive MSAA on performance tier and software GL', () => {
  assert.equal(shouldEnableAntialias('performance', false), false);
  assert.equal(shouldEnableAntialias('balanced', true), false);
  assert.equal(shouldEnableAntialias('high', true), false);
  assert.equal(shouldEnableAntialias('balanced', false), true);
  assert.equal(shouldEnableAntialias('high', false), true);
});

test('resolveLabelCollisions keeps overlapping labels separated and prioritizes leaders', () => {
  const placed = resolveLabelCollisions(
    [
      { idx: 0, sx: 200, sy: 300, priority: 10 },
      { idx: 1, sx: 202, sy: 300, priority: 20 },
      { idx: 2, sx: 204, sy: 300, priority: 30 },
    ],
    390,
    844,
    94,
    22,
    7
  );
  assert.equal(placed.length, 3);
  const vis = placed.filter((p) => p.visible);
  assert.equal(vis.length, 3);
  assert.equal(vis[0].idx, 2);
  for (let i = 0; i < vis.length; i++) {
    for (let j = i + 1; j < vis.length; j++) {
      assert.ok(Math.abs(vis[i].y - vis[j].y) >= 22, `Labels ${vis[i].idx} and ${vis[j].idx} overlapped`);
    }
  }
});

test('audio.ts excludes crowd/applause.wav from active playback while documenting it in register', () => {
  const audioSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/lib/audio.ts'), 'utf8');
  assert.ok(!/['"]audio\/crowd\/applause\.wav['"]/.test(audioSrc), 'applause.wav must not be loaded by active audio engine');
  assert.ok(audioSrc.includes('playSynthCrowdApplause'), 'procedural stereo crowd applause replacement missing');

  const register = fs.readFileSync(path.resolve(process.cwd(), 'AUDIO_RIGHTS_REGISTER.md'), 'utf8');
  assert.ok(register.includes('CC0'));
  assert.ok(register.includes('Content ID'));
  assert.ok(register.includes('YouTube Monetisation'));
  assert.ok(register.includes('EXCLUDED'));
});

test('getTrackProfile produces finite geometry metrics across all 26 worlds', () => {
  for (const ev of RACE_EVENTS) {
    for (const x of [-25, -10, 0, 25, 50, 75, 110]) {
      const p = getTrackProfile(ev.id, x);
      for (const [k, v] of Object.entries(p)) {
        if (typeof v === 'number') {
          assert.ok(Number.isFinite(v), `Non-finite track profile value ${ev.id}@${x}.${k}=${v}`);
        }
      }
    }
  }
});

test('guessInitialAntialias enables AA on balanced mobile devices and disables only on performance tier or <=2GB RAM', () => {
  assert.equal(guessInitialAntialias('auto', true, 3, 8, 'Mozilla/5.0 (Linux; Android 12; SM-A125F)'), true);
  assert.equal(guessInitialAntialias('auto', true, 2, 4, 'Mozilla/5.0 (Linux; Android 12; LowRAM)'), false);
  assert.equal(guessInitialAntialias('auto', true, 4, 8, 'Mozilla/5.0 (Linux; Android 13; Pixel 7)'), true);
  assert.equal(guessInitialAntialias('performance', false, 16, 16, 'Mozilla/5.0 (Windows NT 10.0)'), false);
  assert.equal(guessInitialAntialias('balanced', true, 3, 8, 'Mozilla/5.0 (Linux; Android 12)'), false);
  assert.equal(guessInitialAntialias('balanced', true, 6, 8, 'Mozilla/5.0 (iPhone)'), true);
  assert.equal(guessInitialAntialias('auto', false, 16, 16, 'Mozilla/5.0 (Windows NT 10.0)'), true);
  assert.equal(guessInitialAntialias('high', true, 4, 8, 'Mozilla/5.0 (Linux; Android 13)'), true);
});

test('RaceEngine avoids loseContext() probes and fragile HalfFloat MSAA EffectComposer', () => {
  const engineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/three/RaceEngine.ts'), 'utf8');
  assert.ok(!engineSrc.includes('loseContext('), 'RaceEngine must not call loseContext()');
  assert.ok(!engineSrc.includes('new EffectComposer'), 'RaceEngine must not attach fragile EffectComposer');
  assert.ok(!engineSrc.includes('SMAAPass'), 'RaceEngine must not use SMAAPass');
  assert.ok(!engineSrc.includes('HalfFloatType'), 'RaceEngine must not allocate HalfFloat multisampled RTs');
});
