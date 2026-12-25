# Audio assets and licence register — Little Red's Big Races

All locally bundled files below are free to use commercially under CC0 1.0. The seven additional music recordings listed separately are loaded from their public CC0 source repository on demand; if that host is unavailable, the existing procedural score remains as a fallback. Licence terms were checked against the source catalogue and its licence register on 25 December 2026.

## Installed audio

| Local file | Use | Original source / creator | Licence |
|---|---|---|---|
| `public/audio/engine/loop_0.wav` through `loop_5.wav` | Six RPM layers, crossfaded for a changing engine tone | domasx2, OpenGameArt “Racing Car Engine Sound Loops” | CC0 1.0 |
| `public/audio/snow/footstep-snow.wav` | Snow-footstep texture for snow/ice worlds | Kenney, Jinglescript SFX collection | CC0 1.0 |
| `public/audio/bells/bell_01.ogg` | Recorded bell accent | Lavender CC0 Sounds, 100-CC0-SFX collection | CC0 1.0 |
| `public/audio/animals/animal-voice.wav` | Animal vocalisation accent for hoof/reindeer worlds | Lavender CC0 Sounds, beast_or_animal collection | CC0 1.0 |
| `public/audio/crowd/applause.wav` | Finish celebration layer | receptron, Jinglescript SFX collection (Stable Audio 3 generated) | CC0 1.0 |


## Additional soundtrack recordings (remote CC0 sources)

| Game track | Recording / creator | Length | Source / licence |
|---|---|---:|---|
| Sunlit River Regatta | Four loop — pauliuw | 97s | [OpenGameArt](https://opengameart.org/content/music-loops) · CC0 1.0 |
| Red-Rock Canyon Hoedown | Lasso Lady — congusbongus | 74s | [OpenGameArt](https://opengameart.org/content/lasso-lady-seamless-loop) · CC0 1.0 |
| Harvest Orchard Acoustic | Peaceful Days — Juhani Junkala | 64s | [OpenGameArt](https://opengameart.org/content/jrpg-pack-4-calm) · CC0 1.0 |
| Turbo Night Speedway | Head in the Sand — congusbongus | 38s | [OpenGameArt](https://opengameart.org/content/head-in-the-sand-seamless-loop) · CC0 1.0 |
| Adventure Trail March | Stage 2 — Juhani Junkala | 56s | [OpenGameArt](https://opengameart.org/content/4-chiptunes-adventure) · CC0 1.0 |
| Confetti Bakery Swing | Doodle — StumpyStrust | 84s | [OpenGameArt](https://opengameart.org/content/doodle-menu-like-song) · CC0 1.0 |
| Quiet Champions Piano | A Place I Call Home — Juhani Junkala | 46s | [OpenGameArt](https://opengameart.org/content/jrpg-pack-4-calm) · CC0 1.0 |

The recordings are served from the curated [S3M1TR4SH CC0 asset-library](https://github.com/S3M1TR4SH/asset-library), whose `LICENSES.md` identifies each upstream OpenGameArt source and CC0 1.0 terms. The files are fetched only when one of the mapped tracks is played; decoded audio is cached for the current session. A network connection is required for these seven recordings.

## Upstream sources

- Racing engine loops: https://opengameart.org/content/racing-car-engine-sound-loops
- Engine asset credit reference: https://github.com/yashimosh/border-run/blob/main/CREDITS.md
- Sound collection and individual licence notes: https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md
- Snow, bells, animal and applause files were copied from the CC0 collection above. Its licence notes identify the source pack and its CC0 terms.

## Implementation

- Engine recordings are decoded locally and crossfaded between six RPM layers while an engine-profile race runs.
- Seven additional CC0 music masters are fetched on demand from the curated public source repository; other tracks retain the four-section procedural arrangement.
- Snow, bell, animal and finish-applause recordings are loaded locally and played through the existing master gain, so the existing mute/volume control applies.
- Procedural Web Audio effects remain as fallbacks if a recording fails to load.
- No third-party audio service, subscription, API key or runtime hotlink is required.

## Important quality note

The applause file in this bundle is an AI-generated CC0 effect, not a field recording of a real stadium. The animal file is catalogued as an animal vocalisation, but the source collection does not identify a species for that individual clip. These are not represented as species-specific or authentic stadium field recordings. Replacing them with individually identified field recordings remains a future sound-library improvement.

The music suite remains the project's existing generated music. The installed recordings above are sound effects, not a replacement soundtrack.
