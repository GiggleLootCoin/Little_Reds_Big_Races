# Audio Rights Register — Little Red's Big Races

**Policy status:** Enforced  
**Last audit date:** 2026-12-25  
**Core rule:** Composition rights and sound-recording rights are separate. A public-domain composition does **not** make a modern recording free to use or monetise. No undocumented audio file enters the production build.

---

## 1. Quarantine & Removal Summary (Existing Risk Eliminated)

The following **24 undocumented MP3 files** were found in `public/assets/audio/` with **no creator, licence, or Content ID documentation** and have been **permanently deleted** from the project:

- `music_silent_night.mp3` (removed — high Content ID claim risk; same composition category as prior claim)
- `music_deck_halls.mp3` (removed — undocumented recording)
- `music_sugar_plum.mp3` (removed — undocumented recording)
- `music_winter_magic.mp3` (removed — undocumented recording)
- `music_wish_box.mp3` (removed — undocumented recording)
- `airhorn.mp3`, `crowd_arena.mp3`, `crowd_cheer.mp3`, `duck_flock.mp3`, `duck_quack.mp3`, `engine_loop.mp3`, `engine_rev.mp3`, `fanfare_brass.mp3`, `hooves.mp3`, `ice_skate.mp3`, `jingle_oneshot.mp3`, `river_stream.mp3`, `sleigh_bells.mp3`, `snow_steps.mp3`, `train_loop.mp3`, `train_whistle.mp3`, `turkey_gobble.mp3`, `turkey_wild.mp3`, `winter_wind.mp3` (all 19 removed — undocumented recordings)

### Separate Action Required for Existing YouTube Claim
- **Prior claimed video song:** *Silent Night* — Recording: *United States Air Force Bands / United States Air Force Singing Sergeants* (Claimant: *RouteNote / The Orchard Music*).
- **Important:** Updating this game's code does **not** retroactively remove an existing claim on an already-uploaded YouTube video.
- **Recommended action (do NOT auto-dispute):** Unless you hold written documentary permission to use that specific USAF Bands / Singing Sergeants recording, open **YouTube Studio → Content → Claims** on the affected video and use **Mute song** or **Replace song** (or re-upload with this game's original synth audio or silence). Never claim ownership of a third-party recording.

---

## 2. Active Music Engine (100% Original Web Audio Synthesis)

Every selectable song in `src/lib/christmasMusic.ts` is rendered **live in the browser** via the Web Audio API (`OscillatorNode`, `BiquadFilterNode`, `GainNode`, procedural impulse reverb). **Zero external MP3/WAV music recordings** are fetched, bundled, or played.

| Asset / Track Group | Description | Source & Creator | Composition Ownership | Recording Ownership | Licence | Commercial Use | YouTube Monetisation | Attribution | Content ID Status |
|---|---|---|---|---|---|---|---|---|---|
| Original Soundtrack Suite (21 original tracks, e.g., *Snowglobe Waltz*, *Sunlit River Regatta*, *Red-Rock Canyon Hoedown*, *Turbo Night Speedway*, *Arctic Fjord Charge*, *Steamline Express*, etc.) | Multi-voice procedural orchestral, folk, harp, brass & arcade compositions | Little Red's Big Races (`src/lib/christmasMusic.ts`) | Project Owner / Original procedural work | Project Owner (real-time Web Audio synthesis) | Original project asset | Allowed | Safe — no third-party master recording | None required | Not registered with Content ID |
| Classic Carol Original Synth Arrangements (12+ public-domain melodies in `src/lib/holidayCarols.ts`, incl. *Jingle Bells*, *We Wish You a Merry Christmas*, *Joy to the World*, *Deck the Halls*, *Dance of the Sugar Plum*, *Silent Night* synth lullaby, etc.) | Real-time procedural Web Audio synth renditions of verified pre-1929 public-domain melodies | Public-domain scores arranged & synthesised live in `src/lib/christmasMusic.ts` + `src/lib/holidayCarols.ts` | Public domain (pre-1929 compositions) | Project Owner (original browser-synthesised recording; zero sampled performances) | Public-domain composition + original synth output | Allowed | Safe — no third-party sound recording used | None required | Not registered with Content ID (if any automated melody match ever occurs on a PD tune, only dispute with clear explanation that it is your own browser-synthesised recording, never a commercial band) |
| Studio-Named Legacy Slugs (`deck-the-halls-master`, `silent-night-master`, `sugar-plum-master`, `winter-magic-master`, `wish-box-master`) | Migrated in-place to 100% original Web Audio synth arrangements so saved user preferences never break or load MP3 files | Project Owner (`src/lib/christmasMusic.ts`) | Public domain / Original | Project Owner (Web Audio synthesis) | Original synth | Allowed | Safe | None required | Not registered with Content ID |

---

## 3. Active Sound Effects & Local CC0 Files

| Filename | Description | Source & Creator | Composition / Work Ownership | Recording Ownership | Licence | Commercial Use | YouTube Monetisation | Attribution | Content ID Notes |
|---|---|---|---|---|---|---|---|---|---|
| `public/audio/engine/loop_0.wav` – `loop_5.wav` | Six RPM racing-engine loops crossfaded by speed | domasx2, OpenGameArt ("Racing Car Engine Sound Loops") | domasx2 (CC0 dedication) | domasx2 (CC0 1.0) | CC0 1.0 Universal | Allowed | Safe (CC0) | Not required | Verify if ever flagged; keep link to OpenGameArt page |
| `public/audio/snow/footstep-snow.wav` | Snow crunch texture for snow/ice tracks | Kenney, Jinglescript SFX collection | Kenney (CC0) | Kenney (CC0 1.0) | CC0 1.0 Universal | Allowed | Safe (CC0) | Not required | Widely used CC0 SFX pack; no Content ID registration expected |
| `public/audio/bells/bell_01.ogg` | Single chime/bell accent | Lavender CC0 Sounds, 100-CC0-SFX | Lavender CC0 Sounds | Lavender CC0 Sounds (CC0 1.0) | CC0 1.0 Universal | Allowed | Safe (CC0) | Not required | CC0 dedication |
| `public/audio/animals/animal-voice.wav` | Generic animal vocalisation accent (hoof/reindeer events) | Lavender CC0 Sounds, beast_or_animal | Lavender CC0 Sounds | Lavender CC0 Sounds (CC0 1.0) | CC0 1.0 Universal | Allowed | Safe (CC0) | Not required | Note: species not specified in source pack |
| `public/audio/crowd/applause.wav` | Finish applause (AI-generated CC0) | receptron, Jinglescript SFX (Stable Audio 3) | AI-generated under CC0 label | Quarantined from default playback | CC0 1.0 claimed | **Held back from active playback** until provider terms/Content ID status are confirmed | **Disabled in `audio.ts`** — replaced by original procedural Web Audio applause synth | N/A | Conservative policy applied per project rules |
| Procedural SFX (`src/lib/audio.ts`) | Start countdown chimes, brass victory fanfare, airhorn, duck quacks, turkey gobble, steam train whistle & chug, hoofbeats, winter wind, river stream, ice-skate shimmer, sleigh bells, crowd cheer/applause swells, UI clicks | Little Red's Big Races (`src/lib/audio.ts`) | Project Owner | Project Owner (real-time Web Audio synthesis) | Original project asset | Allowed | Safe — 100% procedural | None required | Not registered with Content ID |

---

## 4. Excluded Remote Audio Sources

The remote GitHub / OpenGameArt URLs previously noted in `public/audio/ASSET-LICENSES.md` (`S3M1TR4SH/asset-library`) are **not** loaded anywhere in the application code. The game operates **100% offline** with zero remote audio hotlinks.

---

## 5. YouTube Export & Stream-Safety Controls

- Default music state on first load is **OFF** (`musicMuted` / explicit user gesture required) so no background soundtrack is accidentally baked into screen recordings or video exports.
- A one-click **YouTube Safe / Silence All** toggle is available in both the main controls and the **Soundtrack & Audio** modal to mute **all** music and sound effects simultaneously.
- Every track in the **Soundtrack & Audio** modal clearly displays its verified source tag:
  - **Original Synth** (100% original composition + real-time Web Audio synthesis)
  - **PD Melody · Original Synth** (verified public-domain pre-1929 melody + 100% original real-time Web Audio synthesis; zero external recordings)
