# Audio Rights Register — Little Red's Big Races

**Release status: AUDIO DISABLED — RIGHTS REVIEW REQUIRED**

No audio in the production application is approved for playback until the records below are completed and supporting licence evidence is retained. The current safety branch hard-blocks both the SFX engine and music engine at runtime. Audio controls remain present for compatibility, but playback is intentionally silent.

This register distinguishes the musical composition from the sound recording. A public-domain composition does not clear a modern recording. A CC0 or other licence assertion must be supported by the actual source record and terms applicable to commercial use, monetised YouTube videos, redistribution, and Content ID.

## Bundled files under `public/assets/audio/`

These files are referenced by the current `src/lib/audio.ts` and/or `src/lib/christmasMusic.ts` runtime. The repository's existing `public/audio/ASSET-LICENSES.md` does not list these files. Their source, creator, composition/recording ownership, licence evidence, monetisation permission, attribution and Content ID status are therefore **unverified**.

| Filename | Description / runtime use | Source / creator | Rights / YouTube status |
|---|---|---|---|
| `airhorn.mp3` | Start cue | Unknown | UNVERIFIED — DO NOT USE |
| `crowd_arena.mp3` | Crowd ambience | Unknown | UNVERIFIED — DO NOT USE |
| `crowd_cheer.mp3` | Crowd cheer / finish | Unknown | UNVERIFIED — DO NOT USE |
| `duck_flock.mp3` | Duck ambience | Unknown | UNVERIFIED — DO NOT USE |
| `duck_quack.mp3` | Duck vocalisation | Unknown | UNVERIFIED — DO NOT USE |
| `engine_loop.mp3` | Engine ambience | Unknown | UNVERIFIED — DO NOT USE |
| `engine_rev.mp3` | Engine rev | Unknown | UNVERIFIED — DO NOT USE |
| `fanfare_brass.mp3` | Start / victory fanfare | Unknown | UNVERIFIED — DO NOT USE |
| `hooves.mp3` | Hoofbeat ambience | Unknown | UNVERIFIED — DO NOT USE |
| `ice_skate.mp3` | Ice movement | Unknown | UNVERIFIED — DO NOT USE |
| `jingle_oneshot.mp3` | Holiday accent | Unknown | UNVERIFIED — DO NOT USE |
| `music_deck_halls.mp3` | Music master | Unknown | UNVERIFIED — DO NOT USE |
| `music_silent_night.mp3` | Music master; heightened review due to prior YouTube claim involving a modern Silent Night recording | Unknown | UNVERIFIED — DO NOT USE |
| `music_sugar_plum.mp3` | Music master | Unknown | UNVERIFIED — DO NOT USE |
| `music_winter_magic.mp3` | Music master | Unknown | UNVERIFIED — DO NOT USE |
| `music_wish_box.mp3` | Music master | Unknown | UNVERIFIED — DO NOT USE |
| `river_stream.mp3` | Water ambience | Unknown | UNVERIFIED — DO NOT USE |
| `sleigh_bells.mp3` | Bell ambience | Unknown | UNVERIFIED — DO NOT USE |
| `snow_steps.mp3` | Snow footsteps | Unknown | UNVERIFIED — DO NOT USE |
| `train_loop.mp3` | Train ambience | Unknown | UNVERIFIED — DO NOT USE |
| `train_whistle.mp3` | Train whistle | Unknown | UNVERIFIED — DO NOT USE |
| `turkey_gobble.mp3` | Turkey vocalisation | Unknown | UNVERIFIED — DO NOT USE |
| `turkey_wild.mp3` | Turkey ambience | Unknown | UNVERIFIED — DO NOT USE |
| `winter_wind.mp3` | Winter ambience | Unknown | UNVERIFIED — DO NOT USE |

## Bundled files under `public/audio/`

The pre-existing `public/audio/ASSET-LICENSES.md` claims CC0 1.0 for these ten files and names sources/creators. This is a repository-recorded claim, not a substitute for retaining the original source-page snapshots, exact licence declarations and asset-to-source correspondence. Until those documents are checked and archived, these files remain **HOLD / NOT APPROVED FOR RELEASE**.

| Filename | Existing register attribution | Licence stated in existing register | YouTube / Content ID |
|---|---|---|---|
| `animals/animal-voice.wav` | Lavender CC0 Sounds; beast_or_animal collection | CC0 1.0 claimed | Not established |
| `bells/bell_01.ogg` | Lavender CC0 Sounds; 100-CC0-SFX collection | CC0 1.0 claimed | Not established |
| `crowd/applause.wav` | receptron; Jinglescript SFX collection; Stable Audio 3 generated | CC0 1.0 claimed | Not established |
| `engine/loop_0.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `engine/loop_1.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `engine/loop_2.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `engine/loop_3.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `engine/loop_4.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `engine/loop_5.wav` | domasx2; OpenGameArt Racing Car Engine Sound Loops | CC0 1.0 claimed | Not established |
| `snow/footstep-snow.wav` | Kenney; Jinglescript SFX collection | CC0 1.0 claimed | Not established |

## Remote soundtrack entries in the pre-existing register

The existing register describes seven OpenGameArt recordings as CC0 1.0 and says they are served through the S3M1TR4SH asset-library. It does not provide a complete per-file runtime URL, downloaded-file hash, archived source-page evidence, or Content ID result in this register. Keep all remote tracks disabled until those details are added and verified.

| Game track | Recording / creator stated in existing register | Source / licence stated there | Status |
|---|---|---|---|
| Sunlit River Regatta | Four loop — pauliuw | OpenGameArt; CC0 1.0 claimed | HOLD |
| Red-Rock Canyon Hoedown | Lasso Lady — congusbongus | OpenGameArt; CC0 1.0 claimed | HOLD |
| Harvest Orchard Acoustic | Peaceful Days — Juhani Junkala | OpenGameArt; CC0 1.0 claimed | HOLD |
| Turbo Night Speedway | Head in the Sand — congusbongus | OpenGameArt; CC0 1.0 claimed | HOLD |
| Adventure Trail March | Stage 2 — Juhani Junkala | OpenGameArt; CC0 1.0 claimed | HOLD |
| Confetti Bakery Swing | Doodle — StumpyStrust | OpenGameArt; CC0 1.0 claimed | HOLD |
| Quiet Champions Piano | A Place I Call Home — Juhani Junkala | OpenGameArt; CC0 1.0 claimed | HOLD |

## Procedurally generated Web Audio music and cues

The code in `src/lib/christmasMusic.ts` and `src/lib/audio.ts` generates tones, chord progressions, melodies, countdowns, fanfares and other synthesised cues. These do not use a third-party recording when generated live, but the underlying composition/arrangement authorship and similarity review have not yet been documented. They are also disabled pending review.

## Required evidence before enabling any audio

For every individual file or generated composition, complete all applicable fields:

- Exact filename / stable asset ID and SHA-256 hash.
- Work description and intended use in the game / gameplay capture / trailer / export.
- Composition title, author and ownership, where music is involved.
- Recording title, performer, producer and master owner, where a recording is involved.
- Original source URL and dated copy/screenshot of the source and licence.
- Exact licence version and proof that commercial use, monetisation and redistribution are permitted.
- Attribution wording and where it must appear, or explicit confirmation that none is required.
- AI provider, model and applicable terms, if generated; include commercial rights and Content ID policy.
- Content ID registration / claim status, or explicit statement that it is unknown.
- Review date and reviewer.
- Final approval status.

Unknown information means **NOT APPROVED**. No automatic dispute or ownership claim is authorised by this register.

## Release controls

- SFX runtime gate: disabled in `src/lib/audio.ts`.
- Music runtime gate: disabled in `src/lib/christmasMusic.ts`.
- New-install audio defaults: muted in `src/lib/storage.ts`.
- Existing stored preferences cannot bypass the runtime gates.
- The Silent Night YouTube claim remains a separate YouTube Studio matter. This code change does not clear, dispute or resolve it.
