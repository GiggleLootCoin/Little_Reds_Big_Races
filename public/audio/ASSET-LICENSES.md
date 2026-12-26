# Audio Assets and Licence Register — Little Red's Big Races

**Audit Date:** 26 December 2026  
**Policy:** Every active audio file shipped inside `public/audio/` is either a locally bundled CC0 1.0 sound effect with documented upstream provenance or original real-time Web Audio synthesis written in this repository. All undocumented MP3 files previously stored in `public/assets/audio/` (24 files, including a third-party USAF Band *Silent Night* recording matching a RouteNote / The Orchard Music YouTube Content ID claim) have been permanently removed.

No remote audio files are fetched at runtime. All audio works offline and without external CDNs, API keys, or third-party music streaming services.

## Active Local CC0 Sound Effects (`public/audio/`)

| Local file | Use in app | Upstream source / creator | Licence |
|---|---|---|---|
| `public/audio/engine/loop_0.wav` .. `loop_5.wav` | Six RPM engine layers crossfaded dynamically during engine-profile races (`src/lib/audio.ts`) | domasx2, OpenGameArt — *Racing Car Engine Sound Loops* | CC0 1.0 |
| `public/audio/snow/footstep-snow.wav` | Crisp snow footstep accents in snow/ice races | Kenney, Jinglescript SFX collection | CC0 1.0 |
| `public/audio/bells/bell_01.ogg` | Holiday bell start/accent/finish cue | Lavender CC0 Sounds, 100-CC0-SFX collection | CC0 1.0 |
| `public/audio/animals/animal-voice.wav` | Subtle hoof/animal world accent (species unspecified upstream) | Lavender CC0 Sounds, beast_or_animal collection | CC0 1.0 |

## Excluded From Active Playback (Pending Independent Licence Verification)

| Local file | Reason excluded | Runtime replacement |
|---|---|---|
| `public/audio/crowd/applause.wav` | Documented by upstream catalogue as AI-generated (`receptron`, Jinglescript SFX, Stable Audio 3). Because commercial / AI-model licence provenance cannot be independently verified from this build container, the file is **not loaded or played** at runtime. | Original stereo procedural Web Audio stadium cheer & applause (`playSynthCrowdApplause` in `src/lib/audio.ts`). |

## Upstream Reference Links

- Racing engine loops: https://opengameart.org/content/racing-car-engine-sound-loops
- Engine asset credit reference: https://github.com/yashimosh/border-run/blob/main/CREDITS.md
- CC0 sound collection licence notes: https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md

## Active Original Procedural Audio (Generated Live in Browser)

| Module | Contents | Rights status |
|---|---|---|
| `src/lib/christmasMusic.ts` | 26 original procedural orchestral compositions (including 5 newly renamed orchestral synth holiday suites) + Web Audio lookahead scheduler, hall reverb, and Auto-DJ | 100% original code synthesis — no third-party recordings |
| `src/lib/holidayCarols.ts` | 12 note-score arrangements of traditional **public-domain** Christmas carols synthesized live with Web Audio oscillators | Public-domain compositions + original real-time synthesis |
| `src/lib/audio.ts` | Procedural airhorn, steam train whistle, brass victory fanfare, stereo crowd cheer/applause, river stream, winter wind, ice-skate glide, duck quack, turkey gobble, wooden hoofbeats, sleigh shimmer, UI clicks, and countdown chimes | 100% original code synthesis — no third-party recordings |

## Removed / Quarantined Audio (`public/assets/audio/` — Deleted)

All 24 files formerly in `public/assets/audio/` were removed on 26 December 2026 because they lacked verifiable licence provenance:

- `music_silent_night.mp3` (480,985 bytes) — **ID3 metadata revealed:** `TIT2: Silent Night | TPE2: Col Alan Sierichs, Commander/Conductor | TPE1: Concert Band | TALB: A Holiday Sampler` (United States Air Force Bands recording; matches reported YouTube Content ID claim by RouteNote / The Orchard Music). **Removed permanently.**
- `music_deck_halls.mp3`, `music_sugar_plum.mp3`, `music_winter_magic.mp3`, `music_wish_box.mp3` — undocumented Lavf-stripped MP3s. **Removed permanently.**
- All 19 SFX MP3s (`airhorn.mp3`, `crowd_arena.mp3`, `crowd_cheer.mp3`, `duck_flock.mp3`, `duck_quack.mp3`, `engine_loop.mp3`, `engine_rev.mp3`, `fanfare_brass.mp3`, `hooves.mp3`, `ice_skate.mp3`, `jingle_oneshot.mp3`, `river_stream.mp3`, `sleigh_bells.mp3`, `snow_steps.mp3`, `train_loop.mp3`, `train_whistle.mp3`, `turkey_gobble.mp3`, `turkey_wild.mp3`, `winter_wind.mp3`) — undocumented provenance and several byte-identical duplicates. **Removed permanently.**

## Important Provenance & Risk Notes

1. **Excluded AI-generated clip & unspecified species clip:** `crowd/applause.wav` is excluded from active playback pending independent licence verification; `animals/animal-voice.wav` does not list a specific species in its source catalogue and is not represented as a species-specific field recording.
2. **Remote tracks not used:** Earlier drafts of this file listed 7 remote MP3 URLs from `S3M1TR4SH/asset-library`. Those files are **not** downloaded or referenced anywhere in the current codebase.
3. **No absolute Content ID guarantee:** Original Web Audio synthesis and CC0 1.0 audio greatly reduce copyright and YouTube Monetisation risk, **but no developer can guarantee zero automated false-positive Content ID matches** (for example, on well-known public-domain melodies such as *Jingle Bells* or *Joy to the World*). Default playback starts on **Snowglobe Waltz** (an original procedural composition) and Music / Race Sounds can be muted independently at any time.
