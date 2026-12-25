import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const read = (path) => readFileSync(path, 'utf8');
const fail = (message) => { console.error(`FAIL: ${message}`); process.exitCode = 1; };
const pass = (message) => console.log(`PASS: ${message}`);

const events = read('src/data/events.ts');
const eventIds = [...events.matchAll(/id:\s*'([a-z0-9_-]+)'/g)].map((m) => m[1]);
const uniqueEventIds = [...new Set(eventIds)];
if (uniqueEventIds.length !== 21) fail(`Expected 21 unique race events, found ${uniqueEventIds.length}`);
else pass('21 unique race events are defined');

const raceTypes = read('src/types/race.ts');
const union = raceTypes.match(/export type RaceThemeId =([\s\S]*?);/);
const themeIds = union ? [...union[1].matchAll(/'([a-z0-9_-]+)'/g)].map((m) => m[1]) : [];
if (themeIds.length !== 21 || themeIds.some((id) => !uniqueEventIds.includes(id)) || uniqueEventIds.some((id) => !themeIds.includes(id))) {
  fail('RaceThemeId and event catalog do not match exactly');
} else pass('TypeScript race-theme union matches the full event catalog');

const picker = read('src/components/EventPickerModal.tsx');
const artworkMap = picker.match(/export const EVENT_ARTWORK:[\s\S]*?=\s*\{([\s\S]*?)\};/);
const artworkIds = artworkMap ? [...artworkMap[1].matchAll(/([a-z0-9_-]+):\s*img[A-Z][a-zA-Z]+/g)].map((m) => m[1]) : [];
if (artworkIds.length !== 21 || themeIds.some((id) => !artworkIds.includes(id))) fail('Event artwork mapping is missing one or more race themes');
else pass('All 21 events have individual picker artwork mappings');

const importedImages = [...picker.matchAll(/from\s+['"]\.\.\/assets\/images\/([^'"]+)['"]/g)].map((m) => m[1]);
for (const image of importedImages) if (!existsSync(join('src/assets/images', image))) fail(`Missing event artwork: ${image}`);
if (importedImages.length && importedImages.every((image) => existsSync(join('src/assets/images', image)))) pass(`All ${importedImages.length} imported event images exist`);

const profiles = read('src/three/assetManager.ts');
const profileBlock = profiles.match(/const WORLD_PROFILES:[\s\S]*?=\s*\{([\s\S]*?)\n\};/);
const profileIds = profileBlock ? [...profileBlock[1].matchAll(/^\s{2}([a-z]+):\s*\{/gm)].map((m) => m[1]) : [];
if (profileIds.length !== 21 || themeIds.some((id) => !profileIds.includes(id))) fail('3D world material/lighting profiles are incomplete');
else pass('All 21 worlds have explicit 3D material and lighting profiles');

const assetTree = readdirSync('public/assets/pbr');
const pbrSets = assetTree.filter((name) => existsSync(join('public/assets/pbr', name, 'diff.jpg')) && existsSync(join('public/assets/pbr', name, 'nor.jpg')) && existsSync(join('public/assets/pbr', name, 'rough.jpg')));
if (pbrSets.length < 8) fail(`Expected 8+ complete PBR texture sets, found ${pbrSets.length}`);
else pass(`${pbrSets.length} complete PBR material texture sets are bundled`);

const hdris = readdirSync('public/assets/hdri').filter((name) => name.endsWith('.hdr'));
if (hdris.length < 5) fail(`Expected 5 HDR environment maps, found ${hdris.length}`);
else pass(`${hdris.length} local HDR environment maps are bundled`);

const audio = read('src/lib/audio.ts');
const music = read('src/lib/christmasMusic.ts');
const license = read('AUDIO_RIGHTS_REGISTER.md');
if (/\.mp3\b|https?:\/\/[^\s'"]+\.(?:mp3|wav|ogg)/i.test(audio + music)) fail('Potential remote or MP3 audio reference found in active audio source');
else pass('Active music/SFX code has no direct MP3 or remote audio file hotlinks');
if (!license.includes('CC0') || !license.includes('Content ID') || !license.includes('YouTube Monetisation')) fail('Audio rights register missing key rights-safety documentation');
else pass('Audio rights register includes license, Content ID, and monetisation fields');

const app = read('src/App.tsx');
for (const feature of ['handleStartRace', 'handlePauseToggle', 'handleRestart', 'handleReset', 'handleSelectEvent', 'handleChangeNames']) {
  if (!app.includes(feature)) fail(`Core game interaction handler missing: ${feature}`);
}
if (!process.exitCode) pass('Core race, event, roster, pause, restart, and reset handlers are present');

if (process.exitCode) console.error('Production smoke checks failed. Do not publish this build.');
else console.log('Production source smoke checks completed. This does not replace browser/WebGL or Android device QA.');
