# Audio Rights Register — Little Red's Big Races

**Last Audited:** 26 December 2026  
**Owner:** Little Red's Big Races (`littleredbigsmile@gmail.com`)  
**Scope:** Complete inventory of all active audio assets, excluded/quarantined files, ownership, licensing, commercial usage, attribution, YouTube Monetisation, and Content ID risk management.

---

## 1. Executive Summary

During the 26 December 2026 audit:

1. **24 undocumented MP3 files** formerly stored in `public/assets/audio/` were inspected and **permanently deleted**. Reading ID3 tags inside `public/assets/audio/music_silent_night.mp3` (480,985 bytes) confirmed a third-party recording:
   - **Title (`TIT2`):** `Silent Night`
   - **Conductor (`TPE2`):** `Col Alan Sierichs, Commander/Conductor`
   - **Performer (`TPE1`):** `Concert Band`
   - **Album (`TALB`):** `A Holiday Sampler` (United States Air Force Bands recording)
   This matches the reported **YouTube Content ID** claim (RouteNote / The Orchard Music). All runtime references to those MP3s were removed from `src/lib/christmasMusic.ts`, `src/lib/audio.ts`, and `src/lib/storage.ts`.
2. **Discrepancy resolved on `public/audio/crowd/applause.wav`:** Because that 456 KB file is listed by its upstream catalogue (`Robj1925/free-sfx-library`) as AI-generated via *Stable Audio 3*, and independent upstream commercial/model licence evidence cannot be verified from inside this offline build container, **`public/audio/crowd/applause.wav` has been EXCLUDED from active runtime playback** as of 26 December 2026. Start cheers and finish celebrations now use a 100% original stereo procedural Web Audio stadium cheer & applause synthesizer (`playSynthCrowdApplause` in `src/lib/audio.ts`).

> **Existing YouTube Claim Guidance:** Do **not** automatically dispute any existing Content ID claim on a previously uploaded video containing `music_silent_night.mp3` unless you hold a valid commercial licence for that specific USAF Band / RouteNote / The Orchard Music master recording. Use **YouTube Studio → Content → Copyright → Trim / Mute Song / Replace Song** on the affected video.

---

## 2. Rights Register — Active Runtime Audio

| Asset / Module | Recording Ownership | Composition Ownership | Licensing | Commercial Usage | Attribution | YouTube Monetisation | Content ID Status |
|---|---|---|---|---|---|---|---|
| `src/lib/christmasMusic.ts` (26 original tracks, default **`snowglobe-waltz`**) | Project owner (original real-time Web Audio synthesis generated in repo) | Project owner (original algorithmic note scores) | Original source code (proprietary to repo) | Permitted for owner's livestreams & videos | None required | Suitable (no third-party master recordings) | Low risk; no third-party master sample |
| `src/lib/holidayCarols.ts` (12 traditional holiday carols) | Project owner (original real-time Web Audio oscillator synthesis) | Traditional public-domain compositions | Public-domain melodies + original synthesis code | Permitted | None required | Suitable; note well-known carol melodies can occasionally trigger automated matches | Low-to-moderate false-positive risk on shared public-domain melodies |
| `src/lib/audio.ts` (airhorn, whistle, brass fanfare, stereo crowd cheer/applause, river, wind, ice glide, duck, turkey, hooves, sleigh shimmer, clicks, chimes) | Project owner (original real-time Web Audio synthesis) | Original procedural audio design | Original source code | Permitted | None required | Suitable | Very low risk |
| `public/audio/engine/loop_0.wav` .. `loop_5.wav` (6× mono 44.1 kHz WAV, 54–75 KB each) | Attributed upstream to `domasx2` (OpenGameArt — *Racing Car Engine Sound Loops*) | Non-musical SFX | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 (subject to upstream veracity) | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk; verify upstream archive snapshot externally |
| `public/audio/snow/footstep-snow.wav` (mono 48 kHz WAV, 20 KB) | Attributed upstream to Kenney (*Jinglescript SFX* collection) | Non-musical SFX | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk |
| `public/audio/bells/bell_01.ogg` (stereo 48 kHz Ogg Vorbis, 39 KB) | Attributed upstream to Lavender CC0 Sounds (*100-CC0-SFX*) | Non-musical single bell SFX | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk |
| `public/audio/animals/animal-voice.wav` (mono 44.1 kHz WAV, 55 KB) | Attributed upstream to Lavender CC0 Sounds (*beast_or_animal*) | Non-musical SFX (species unspecified in upstream catalogue) | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk; document species remains unspecified |

**Verification Note:** Automated checks in this environment confirm file formats, local bundling, and zero remote hotlinks or MP3 files. Because this build container does not verify third-party webpage archives live, the project owner should archive copies/screenshots of upstream **CC0** licence declarations for `domasx2`, `Kenney`, and `Lavender CC0 Sounds` inside their private legal records for dispute defence if ever needed.

---

## 3. Excluded & Quarantined Files

### A. Excluded From Active Playback (Retained on Disk Pending Verification)

| File Path | Reason for Exclusion | Runtime Replacement |
|---|---|---|
| `public/audio/crowd/applause.wav` (456 KB, mono 48 kHz WAV) | Upstream catalogue (`Robj1925/free-sfx-library`) credits `receptron` and describes the file as AI-generated (*Stable Audio 3*, CC0 1.0). Because upstream AI-model commercial licensing and CC0 release terms cannot be independently verified from this container, the clip is **not loaded or played at runtime**. | 100% original stereo Web Audio procedural stadium cheer & applause (`playSynthCrowdApplause` in `src/lib/audio.ts`). |

### B. Permanently Deleted (`public/assets/audio/` — Removed 26 December 2026)

- **Deleted Music MP3s (5):** `music_silent_night.mp3` (USAF Band **Content ID** match), `music_deck_halls.mp3`, `music_sugar_plum.mp3`, `music_winter_magic.mp3`, `music_wish_box.mp3`.
- **Deleted SFX MP3s (19):** `airhorn.mp3`, `crowd_arena.mp3`, `crowd_cheer.mp3`, `duck_flock.mp3`, `duck_quack.mp3`, `engine_loop.mp3`, `engine_rev.mp3`, `fanfare_brass.mp3`, `hooves.mp3`, `ice_skate.mp3`, `jingle_oneshot.mp3`, `river_stream.mp3`, `sleigh_bells.mp3`, `snow_steps.mp3`, `train_loop.mp3`, `train_whistle.mp3`, `turkey_gobble.mp3`, `turkey_wild.mp3`, `winter_wind.mp3`.  
  *(Several deleted SFX MP3 pairs were byte-identical duplicates: `airhorn`/`jingle_oneshot`, `hooves`/`sleigh_bells`, `river_stream`/`winter_wind`, and `ice_skate`/`turkey_wild`.)*

---

## 4. Legacy Preference Migration

Users whose browser `localStorage` previously stored removed `*-master` slugs are silently migrated in both `src/lib/storage.ts` and `src/lib/christmasMusic.ts`:

| Legacy Saved Slug | Migrates To (100% Original Procedural) |
|---|---|
| `silent-night-master` | `snowglobe-waltz` |
| `deck-the-halls-master` | `deck-the-halls-orchestral` |
| `sugar-plum-master` | `sugarplum-celesta` |
| `winter-magic-master` | `winter-magic-orchestral` |
| `wish-box-master` | `holiday-music-box` |

---

## 5. YouTube Monetisation & Content ID Risk Controls

- **Default Track:** **`Snowglobe Waltz`** (`snowglobe-waltz`) — 100% original procedural composition, avoiding third-party recordings and well-known public-domain melodies on first load.
- **Independent Audio Toggles:** Master Volume, Music On/Off, Race Sounds (SFX) On/Off, and Auto-DJ Shuffle operate independently on desktop and mobile.
- **No False Guarantees:** Removing infringing masters, excluding unverified AI-generated clips, and relying on original Web Audio synthesis plus documented **CC0** effects materially reduces **YouTube Monetisation** disruption risk. However, **automated Content ID systems can still generate false-positive claims** on generic sounds or widely recorded public-domain carol melodies. For maximum safety during monetised broadcasts, stick to original compositions (`Snowglobe Waltz`, `Sleighbell Promenade`, `Fireside Nocturne`, `Aurora Reverie`, and `All-Season` tracks).
