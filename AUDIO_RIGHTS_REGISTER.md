# Audio Rights Register — Little Red's Big Races

**Last Audited:** 26 December 2026  
**Owner:** Little Red's Big Races (`littleredbigsmile@gmail.com`)  
**Scope:** Complete inventory of all audio assets, procedural synthesizers, removed third-party files, and YouTube Content ID mitigation guidance.

---

## 1. Executive Summary

During the 26 December 2026 audit, **24 undocumented MP3 files** were found inside `public/assets/audio/`. Inspecting the ID3 tags of `public/assets/audio/music_silent_night.mp3` (480,985 bytes) confirmed it contained a third-party recording:

- **Title (`TIT2`):** `Silent Night`
- **Conductor (`TPE2`):** `Col Alan Sierichs, Commander/Conductor`
- **Performer (`TPE1`):** `Concert Band`
- **Album (`TALB`):** `A Holiday Sampler` (United States Air Force Bands recording)

This matches the reported **YouTube Content ID claim** (RouteNote / The Orchard Music). **All 24 files in `public/assets/audio/` have been deleted from the workspace** and all runtime references in `src/lib/christmasMusic.ts`, `src/lib/audio.ts`, and `src/lib/storage.ts` have been removed or migrated to 100% original procedural synthesis.

> **Existing YouTube Claim Guidance:** Do **not** automatically dispute the existing YouTube Content ID claim on any previously uploaded video containing `music_silent_night.mp3` unless you hold a valid commercial licence covering that specific USAF Band / RouteNote / The Orchard Music master recording. Instead, use **YouTube Studio → Content → Copyright → Trim / Mute Song / Replace Song** on the affected video.

---

## 2. Active Safe Audio Inventory

### A. Verified Local CC0 1.0 Files (`public/audio/`)

| File Path | Runtime Usage | Creator / Source | Licence | Verification Notes |
|---|---|---|---|---|
| `public/audio/engine/loop_0.wav` .. `loop_5.wav` | 6-layer RPM crossfade engine bed (`engine` worlds) | domasx2 — OpenGameArt (*Racing Car Engine Sound Loops*) | CC0 1.0 | Local file; no external fetch |
| `public/audio/snow/footstep-snow.wav` | Snow/ice footstep accents | Kenney — Jinglescript SFX collection | CC0 1.0 | Local file; no external fetch |
| `public/audio/bells/bell_01.ogg` | Bell start/finish/holiday accents | Lavender CC0 Sounds — 100-CC0-SFX | CC0 1.0 | Local file; no external fetch |
| `public/audio/animals/animal-voice.wav` | Occasional hoof/animal world accent | Lavender CC0 Sounds — beast_or_animal | CC0 1.0 | Species unspecified in upstream pack |
| `public/audio/crowd/applause.wav` | Start cheer & finish applause bed | receptron — Jinglescript SFX (Stable Audio 3) | CC0 1.0 | Disclosed as AI-generated CC0 effect |

### B. Original Procedural Audio Engines (100% In-Repo Web Audio)

| Source File | Description | Rights Basis |
|---|---|---|
| `src/lib/christmasMusic.ts` | 26 original orchestral compositions (including default track **`snowglobe-waltz`**) rendered via Web Audio lookahead scheduler + stereo hall reverb | Original code / original procedural compositions |
| `src/lib/holidayCarols.ts` | 12 traditional public-domain carol note scores rendered live via Web Audio oscillators (no external recordings or samples) | Public-domain compositions + original synthesis |
| `src/lib/audio.ts` | Original synthesized brass fanfare, airhorn, steam whistle, river noise, winter wind, ice glide, duck quack, turkey gobble, hoofbeats, sleigh shimmer, UI clicks, countdown chimes | Original code / original procedural synthesis |

### C. Legacy Preference Migration

Users whose browser `localStorage` previously stored one of the removed `*-master` slugs are silently migrated in both `src/lib/storage.ts` and `src/lib/christmasMusic.ts`:

| Legacy Saved Slug | Migrates To (100% Procedural) |
|---|---|
| `silent-night-master` | `snowglobe-waltz` (original composition) |
| `deck-the-halls-master` | `deck-the-halls-orchestral` (original synth arrangement) |
| `sugar-plum-master` | `sugarplum-celesta` (original composition) |
| `winter-magic-master` | `winter-magic-orchestral` (original composition) |
| `wish-box-master` | `holiday-music-box` (original composition) |

---

## 3. Quarantined / Deleted Files (26 December 2026)

All files formerly under `public/assets/audio/` were deleted and excluded from future builds:

- **Music MP3s (5 deleted):** `music_silent_night.mp3` (USAF Band Content ID match), `music_deck_halls.mp3`, `music_sugar_plum.mp3`, `music_winter_magic.mp3`, `music_wish_box.mp3`
- **SFX MP3s (19 deleted):** `airhorn.mp3`, `crowd_arena.mp3`, `crowd_cheer.mp3`, `duck_flock.mp3`, `duck_quack.mp3`, `engine_loop.mp3`, `engine_rev.mp3`, `fanfare_brass.mp3`, `hooves.mp3`, `ice_skate.mp3`, `jingle_oneshot.mp3`, `river_stream.mp3`, `sleigh_bells.mp3`, `snow_steps.mp3`, `train_loop.mp3`, `train_whistle.mp3`, `turkey_gobble.mp3`, `turkey_wild.mp3`, `winter_wind.mp3`

*(Note: Several deleted SFX MP3 pairs were byte-identical duplicates: `airhorn`/`jingle_oneshot`, `hooves`/`sleigh_bells`, `river_stream`/`winter_wind`, and `ice_skate`/`turkey_wild`.)*

---

## 4. Controls & Disclaimers

- **Independent Controls:** Master Volume, Music On/Off, Race Sounds (SFX) On/Off, and Auto-DJ Shuffle work independently on desktop and mobile.
- **Default Track:** **`Snowglobe Waltz`** (`snowglobe-waltz`) — an original procedural composition.
- **Zero False Guarantees:** Removing third-party recordings and switching to CC0 1.0 + original Web Audio synthesis eliminates known infringing masters and substantially reduces monetisation risk. However, **automated Content ID systems can occasionally issue false-positive matches on public-domain melodies or generic sounds**. If using public-domain carol arrangements on YouTube streams, creators can toggle straight to `All-Season` or original Holiday tracks (`Snowglobe Waltz`, `Sleighbell Promenade`, `Fireside Nocturne`, `Aurora Reverie`, etc.) at any time.
