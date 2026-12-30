# Audio Rights Register — Little Red's Big Races

**Last Audited:** 29 December 2026  
**Owner:** Little Red's Big Races (`littleredbigsmile@gmail.com`)  
**Scope:** Complete inventory of all active audio assets, excluded/quarantined files, ownership, licensing, commercial usage, attribution, YouTube Monetisation, and Content ID risk management.

---

## 1. Executive Summary

1. **All holiday carols & seasonal SFX removed:** Legacy modules `src/lib/holidayCarols.ts`, `src/lib/christmasMusic.ts`, `public/audio/bells/bell_01.ogg`, and `public/audio/snow/footstep-snow.wav` were permanently removed as part of the permanent year-round Little Red's Big Races upgrade.
2. **100% original year-round soundtrack (`src/lib/racingMusic.ts`):** Music playback is driven exclusively by original real-time Web Audio procedural composition written in this repository (18 year-round racing soundtracks, zero third-party master recordings, zero third-party public-domain carol arrangements).
3. **Quarantined AI clip remains excluded (`public/audio/crowd/applause.wav`):** That file remains **EXCLUDED from active runtime playback** because upstream commercial licensing for Stable Audio 3 cannot be verified from this container. Start cheers and finish celebrations use 100% original procedural stadium cheer synthesis (`playSynthCrowdApplause` in `src/lib/audio.ts`).

---

## 2. Rights Register — Active Runtime Audio

| Asset / Module | Recording Ownership | Composition Ownership | Licensing | Commercial Usage | Attribution | YouTube Monetisation | Content ID Status |
|---|---|---|---|---|---|---|---|
| `src/lib/racingMusic.ts` (18 original tracks, default **`safari-sunbeat`** / **`turbo-grand-prix`**) | Project owner (original real-time Web Audio synthesis generated in repo) | Project owner (original algorithmic note scores) | Original source code (proprietary to repo) | Permitted for owner's livestreams & videos | None required | Suitable (no third-party master recordings or shared melodies) | Very low risk |
| `src/lib/audio.ts` (airhorn, ship horn, brass fanfare, stereo crowd cheer/applause, water splash, boost pad, jump, frog ribbit, toaster pop, UFO warp, dragon roar, skate glide, ship creak, spin cycle, truck impact, clicks, chimes) | Project owner (original real-time Web Audio synthesis) | Original procedural audio design | Original source code | Permitted | None required | Suitable | Very low risk |
| `public/audio/engine/loop_0.wav` .. `loop_5.wav` (6x mono 44.1 kHz WAV, 54–75 KB each) | Attributed upstream to `domasx2` (OpenGameArt — *Racing Car Engine Sound Loops*) | Non-musical SFX | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk |
| `public/audio/animals/animal-voice.wav` (mono 44.1 kHz WAV, 55 KB) | Attributed upstream to Lavender CC0 Sounds (*beast_or_animal*) | Non-musical SFX | **CC0 1.0** (as recorded in `public/audio/ASSET-LICENSES.md`) | Permitted under CC0 1.0 | Not required under CC0; credit retained in `ASSET-LICENSES.md` | Suitable under CC0 1.0 | Low risk |

---

## 3. Excluded & Quarantined Files

### A. Excluded From Active Playback (Retained on Disk Pending Verification)

| File Path | Reason for Exclusion | Runtime Replacement |
|---|---|---|
| `public/audio/crowd/applause.wav` (456 KB, mono 48 kHz WAV) | Upstream catalogue (`Robj1925/free-sfx-library`) credits `receptron` and describes the file as AI-generated (*Stable Audio 3*, CC0 1.0). Because upstream AI-model commercial licensing cannot be independently verified from this container, the clip is **EXCLUDED from active runtime playback**. | 100% original stereo Web Audio procedural stadium cheer & applause (`playSynthCrowdApplause` in `src/lib/audio.ts`). |

### B. Removed Holiday & Legacy Third-Party Audio

- **24 legacy MP3s (`public/assets/audio/`):** Permanently deleted (including third-party USAF Band recording).
- **Removed seasonal audio:** `public/audio/bells/bell_01.ogg`, `public/audio/snow/footstep-snow.wav`, `src/lib/christmasMusic.ts`, `src/lib/holidayCarols.ts` permanently deleted.

---

## 4. YouTube Monetisation & Content ID Risk Controls

- **100% Original Soundtrack Only:** Removing all traditional holiday melodies and third-party recordings eliminates shared-melody **Content ID** false-positive triggers.
- **Independent Audio Toggles:** Master Volume, Music On/Off, Race Sounds (SFX) On/Off, and Auto-DJ Shuffle operate independently on desktop and mobile.
