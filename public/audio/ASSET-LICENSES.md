# Audio Assets and Licence Register — Little Red's Big Races

**Audit Date:** 29 December 2026  
**Policy:** Every active audio file shipped inside `public/audio/` is either a locally bundled **CC0 1.0** sound effect with documented upstream provenance or original real-time Web Audio synthesis written in this repository. All legacy MP3s and all holiday/seasonal bells, snow footsteps, and carol modules have been permanently removed.

No remote audio files are fetched at runtime. All audio works offline without external CDNs, API keys, or third-party music streaming services.

## Active Local CC0 Sound Effects (`public/audio/`)

| Local file | Use in app | Upstream source / creator | Licence |
|---|---|---|---|
| `public/audio/engine/loop_0.wav` .. `loop_5.wav` | Six RPM engine layers crossfaded dynamically during vehicle races (`src/lib/audio.ts`) | domasx2, OpenGameArt — *Racing Car Engine Sound Loops* | CC0 1.0 |
| `public/audio/animals/animal-voice.wav` | Subtle wildlife world accent (species unspecified upstream) | Lavender CC0 Sounds, beast_or_animal collection | CC0 1.0 |

## Excluded From Active Playback (Pending Independent Licence Verification)

| Local file | Reason excluded | Runtime replacement |
|---|---|---|
| `public/audio/crowd/applause.wav` | Documented by upstream catalogue as AI-generated (`receptron`, Jinglescript SFX, Stable Audio 3). Because commercial / AI-model licence provenance cannot be independently verified from this container, the file is **not loaded or played** at runtime. | Original stereo procedural Web Audio stadium cheer & applause (`playSynthCrowdApplause` in `src/lib/audio.ts`). |

## Upstream Reference Links

- Racing engine loops: https://opengameart.org/content/racing-car-engine-sound-loops
- Engine asset credit reference: https://github.com/yashimosh/border-run/blob/main/CREDITS.md
- CC0 sound collection licence notes: https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md

## Active Original Procedural Audio (Generated Live in Browser)

| Module | Contents | Rights status |
|---|---|---|
| `src/lib/racingMusic.ts` | 18 original procedural racing & adventure compositions + Web Audio lookahead scheduler, stereo reverb, and Auto-DJ | 100% original code synthesis — no third-party recordings |
| `src/lib/audio.ts` | Procedural airhorn, ship horn, brass victory fanfare, stereo crowd cheer/applause, boost pad, jump, water splash, frog ribbit, toaster pop, UFO warp, UI clicks, and countdown chimes | 100% original code synthesis — no third-party recordings |

## Content ID & YouTube Monetisation Notes

- Original Web Audio synthesis and CC0 1.0 audio files prevent third-party **Content ID** master claims and support safe **YouTube Monetisation** for livestreams and VOD uploads.
- Music and Race Sounds can be toggled independently at any time from the top bar or inside the Soundtrack modal.
