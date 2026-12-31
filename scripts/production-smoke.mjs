import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = (path) => readFileSync(path, 'utf8');
const fail = (message) => { console.error(`FAIL: ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`PASS: ${message}`);

// 1. Catalog: derive expected world count from the current typed catalog.
const events = read('src/data/events.ts');
const eventIds = [...events.matchAll(/id:\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]);
const uniqueEventIds = [...new Set(eventIds)];
if (uniqueEventIds.length !== eventIds.length || uniqueEventIds.length === 0) fail(\`Race event IDs must be non-empty and unique; found ${uniqueEventIds.length} unique of ${eventIds.length}\`);
else pass(\`${uniqueEventIds.length} unique race worlds are defined\`);

const raceTypes = read('src/types/race.ts');
const union = raceTypes.match(/export type RaceThemeId =([\s\S]*?);/);
const themeIds = union ? [...union[1].matchAll(/'([a-z0-9_-]+)'/g)].map((m) => m[1]) : [];
if (themeIds.length !== uniqueEventIds.length || new Set(themeIds).size !== themeIds.length || themeIds.some((id) => !uniqueEventIds.includes(id)) || uniqueEventIds.some((id) => !themeIds.includes(id))) {
  fail('RaceThemeId and event catalog do not match exactly');
} else pass(\`TypeScript race-theme union matches all ${themeIds.length} catalog worlds\`);

// 2. Racers: derive count from actual registered archetypes; require human UFO pilot.
const racers = read('src/data/racers.ts');
const racerBlockMatch = racers.match(/export const RACER_ARCHETYPES[\s\S]*?\];/);
const racerIds = racerBlockMatch ? [...racerBlockMatch[0].matchAll(/\{\s*id:\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]) : [];
if (racerIds.length === 0 || new Set(racerIds).size !== racerIds.length || !racerIds.includes('ufo_human')) {
  fail(\`Racer archetypes must be unique and include ufo_human; found ${racerIds.length}\`);
} else pass(\`${racerIds.length} unique racer archetypes including the human UFO pilot are registered\`);

// 3. Every world has a valid artwork path. Shared artwork is allowed until bespoke art is added.
const picker = read('src/components/EventPickerModal.tsx');
const artworkMap = picker.match(/export const EVENT_ARTWORK:[\s\S]*?=\s*\{([\s\S]*?)\};/);
const artworkEntries = artworkMap ? [...artworkMap[1].matchAll(/([a-z0-9_-]+):\s*\`\$\{import\.meta\.env\.BASE_URL\}images\/race-worlds\/([a-z0-9_-]+)\.webp\`/g)] : [];
const artworkIds = artworkEntries.map((m) => m[1]);
if (artworkIds.length !== themeIds.length || new Set(artworkIds).size !== artworkIds.length || themeIds.some((id) => !artworkIds.includes(id))) {
  fail('Event artwork mapping must contain exactly one entry for every race theme');
} else {
  let allExist = true;
  for (const entry of artworkEntries) {
    if (!existsSync(join('public/images/race-worlds', \`${entry[2]}.webp\`))) {
      fail(\`Missing race world image asset for ${entry[1]}: public/images/race-worlds/${entry[2]}.webp\`);
      allExist = false;
    }
  }
  if (allExist) pass(\`All ${artworkEntries.length} event artwork paths resolve to bundled images (shared interim art permitted)\`);
}

// 4. Every world has an explicit 3D material/lighting profile.
const profiles = read('src/three/assetManager.ts');
const profileBlock = profiles.match(/const WORLD_PROFILES:[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
const profileIds = profileBlock ? [...profileBlock[1].matchAll(/^\s{2}([a-z0-9_]+):\s*\{/gm)].map((m) => m[1]) : [];
if (profileIds.length !== themeIds.length || new Set(profileIds).size !== profileIds.length || themeIds.some((id) => !profileIds.includes(id))) fail('3D world material/lighting profiles are incomplete');
else pass(\`All ${profileIds.length} worlds have explicit 3D material and lighting profiles\`);

// 5. Every catalog world must have an explicit scenery builder, not the pirate-cove fallback.
const worldThemes = read('src/three/worldThemes.ts');
const builderCases = [...worldThemes.matchAll(/case '([a-z0-9_]+)'/g)].map((m) => m[1]);
if (themeIds.some((id) => !builderCases.includes(id))) {
  fail(`Missing dedicated 3D scenery builders: ${themeIds.filter((id) => !builderCases.includes(id)).join(', ')}`);
} else pass(`All ${themeIds.length} race worlds have explicit 3D scenery cases`);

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
