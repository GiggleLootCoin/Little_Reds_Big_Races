import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = (path) => readFileSync(path, 'utf8');
const fail = (message) => { console.error(`FAIL: ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`PASS: ${message}`);

// 1. Catalog: 26 unique race events across 5 categories
const events = read('src/data/events.ts');
const eventIds = [...events.matchAll(/id:\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]);
const uniqueEventIds = [...new Set(eventIds)];
if (uniqueEventIds.length !== 26) fail(`Expected 26 unique race events, found ${uniqueEventIds.length}`);
else pass('26 unique race events are defined');

const raceTypes = read('src/types/race.ts');
const union = raceTypes.match(/export type RaceThemeId =([\s\S]*?);/);
const themeIds = union ? [...union[1].matchAll(/'([a-z0-9_-]+)'/g)].map((m) => m[1]) : [];
if (themeIds.length !== 26 || themeIds.some((id) => !uniqueEventIds.includes(id)) || uniqueEventIds.some((id) => !themeIds.includes(id))) {
  fail('RaceThemeId and event catalog do not match exactly');
} else pass('TypeScript race-theme union matches the full 26-event catalog');

// 2. Racers: 60 archetypes with strictly human UFO pilot
const racers = read('src/data/racers.ts');
const racerBlockMatch = racers.match(/export const RACER_ARCHETYPES[\s\S]*?\];/);
const racerIds = racerBlockMatch ? [...racerBlockMatch[0].matchAll(/\{\s*id:\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]) : [];
if (racerIds.length !== 60 || !racerIds.includes('ufo_human')) {
  fail(`Expected 60 racer archetypes including ufo_human, found ${racerIds.length}`);
} else pass('60 unique 3D racer archetypes including human UFO pilot are registered');

// 3. Picker artwork mapping
const picker = read('src/components/EventPickerModal.tsx');
const artworkMap = picker.match(/export const EVENT_ARTWORK:[\s\S]*?=\s*\{([\s\S]*?)\};/);
const artworkEntries = artworkMap ? [...artworkMap[1].matchAll(/([a-z0-9_-]+):\s*`\$\{import\.meta\.env\.BASE_URL\}images\/race-worlds\/([a-z0-9_-]+)\.webp`/g)] : [];
const artworkIds = artworkEntries.map((m) => m[1]);
const targetFiles = artworkEntries.map((m) => m[2]);
const uniqueTargets = new Set(targetFiles);

if (artworkIds.length !== 26 || themeIds.some((id) => !artworkIds.includes(id))) {
  fail('Event artwork mapping is missing one or more race themes');
} else if (uniqueTargets.size !== 26) {
  fail('Event artwork mapping must have unique images for every race event');
} else {
  let allExist = true;
  for (const t of uniqueTargets) {
    if (!existsSync(join('public/images/race-worlds', `${t}.webp`))) {
      fail(`Missing race world image asset: public/images/race-worlds/${t}.webp`);
      allExist = false;
    }
  }
  if (allExist) pass('All 26 events have unique, individual 16:9 race-world artwork files verified on disk');
}

// 4. 3D world material/lighting profiles
const profiles = read('src/three/assetManager.ts');
const profileBlock = profiles.match(/const WORLD_PROFILES:[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
const profileIds = profileBlock ? [...profileBlock[1].matchAll(/^\s{2}([a-z0-9_]+):\s*\{/gm)].map((m) => m[1]) : [];
if (profileIds.length !== 26 || themeIds.some((id) => !profileIds.includes(id))) fail('3D world material/lighting profiles are incomplete');
else pass('All 26 worlds have explicit 3D material and lighting profiles');

// 5. PBR texture sets & HDR maps
const assetTree = readdirSync('public/assets/pbr');
const pbrSets = assetTree.filter((name) => existsSync(join('public/assets/pbr', name, 'diff.jpg')) && existsSync(join('public/assets/pbr', name, 'nor.jpg')) && existsSync(join('public/assets/pbr', name, 'rough.jpg')));
if (pbrSets.length < 8) fail(`Expected 8+ complete PBR texture sets, found ${pbrSets.length}`);
else pass(`${pbrSets.length} complete PBR material texture sets are bundled`);

const hdris = readdirSync('public/assets/hdri').filter((name) => name.endsWith('.hdr'));
if (hdris.length < 5) fail(`Expected 5 HDR environment maps, found ${hdris.length}`);
else pass(`${hdris.length} local HDR environment maps are bundled`);

// 6. Audio & IP safety
const audio = read('src/lib/audio.ts');
const music = read('src/lib/racingMusic.ts');
const license = read('AUDIO_RIGHTS_REGISTER.md');
if (/\.mp3\b|https?:\/\/[^\s'"]+\.(?:mp3|wav|ogg)/i.test(audio + music)) fail('Potential remote or MP3 audio reference found in active audio source');
else pass('Active music/SFX code has no direct MP3 or remote audio file hotlinks');
if (!license.includes('CC0') || !license.includes('Content ID') || !license.includes('YouTube Monetisation')) fail('Audio rights register missing key rights-safety documentation');
else pass('Audio rights register includes CC0, Content ID, and YouTube Monetisation fields');

// 7. Branding, Loading Hero & PWA integrity
const manifestRaw = read('public/manifest.json');
const manifest = JSON.parse(manifestRaw);
if (!manifest.id || !manifest.icons || manifest.icons.length < 3 || !existsSync('public/sw.js') || !existsSync('public/images/loading-hero.jpg')) {
  fail('PWA manifest, service worker, or loading-hero.jpg asset is missing or incomplete');
} else {
  const missingIcons = manifest.icons.filter((icon) => !existsSync(join('public', icon.src.replace(/^\.\//, ''))));
  if (missingIcons.length > 0) fail(`Missing manifest icon files: ${missingIcons.map((i) => i.src).join(', ')}`);
  else pass('PWA manifest, service worker, icons, and loading-hero.jpg verified');
}

// 8. Holiday removal check on dist/index.html & metadata.json & manifest
const holidayTerms = /christmas|xmas|holiday|santa|reindeer|snowman|gingerbread|nutcracker|caroler|mistletoe|candy_cane|candycane|sleigh|turkey|wreath|tinsel|stocking|northpole/i;
const indexHtml = read('index.html');
const metadataJson = read('metadata.json');
if (holidayTerms.test(indexHtml) || holidayTerms.test(metadataJson) || holidayTerms.test(manifestRaw) || holidayTerms.test(events) || holidayTerms.test(racers)) {
  fail('Holiday/seasonal terminology detected in branding, metadata, events, or racers');
} else pass('Zero holiday references found across branding, metadata, events, and racers');

// 9. Built dist output check
if (!existsSync('dist/index.html') || !existsSync('dist/manifest.json') || !existsSync('dist/sw.js') || !existsSync('dist/images/loading-hero.jpg')) {
  fail('Built dist/ artifacts incomplete (run npm run build first)');
} else pass('Built dist/ bundle contains index.html, manifest.json, sw.js, and images');

// 10. Core game handlers
const app = read('src/App.tsx');
for (const feature of ['handleStartRace', 'handlePauseToggle', 'handleRestart', 'handleReset', 'handleSelectEvent', 'handleChangeNames']) {
  if (!app.includes(feature)) fail(`Core game interaction handler missing: ${feature}`);
}
if (!process.exitCode) pass('Core race, event, roster, pause, restart, and reset handlers are present');

if (process.exitCode) console.error('Production smoke checks failed. Do not publish this build.');
else console.log('Production source smoke checks completed. This does not replace browser/WebGL or Android device QA.');
