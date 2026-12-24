# Audio assets and licence register — Little Red's Big Races

All imported files below are free to use commercially under CC0 1.0. Copies are stored locally in this repository; the game does not hotlink the original hosts. Licence terms were checked against the upstream source repositories on 24 December 2026.

## Installed audio

| Local file | Use | Original source / creator | Licence |
|---|---|---|---|
| `public/audio/engine/loop_0.wav` through `loop_5.wav` | Six RPM layers, crossfaded for a changing engine tone | domasx2, OpenGameArt “Racing Car Engine Sound Loops” | CC0 1.0 |
| `public/audio/snow/footstep-snow.wav` | Snow-footstep texture for snow/ice worlds | Kenney, Jinglescript SFX collection | CC0 1.0 |
| `public/audio/bells/bell_01.ogg` | Recorded bell accent | Lavender CC0 Sounds, 100-CC0-SFX collection | CC0 1.0 |
| `public/audio/animals/animal-voice.wav` | Animal vocalisation accent for hoof/reindeer worlds | Lavender CC0 Sounds, beast_or_animal collection | CC0 1.0 |
| `public/audio/crowd/applause.wav` | Finish celebration layer | receptron, Jinglescript SFX collection (Stable Audio 3 generated) | CC0 1.0 |

## Upstream sources

- Racing engine loops: https://opengameart.org/content/racing-car-engine-sound-loops
- Engine asset credit reference: https://github.com/yashimosh/border-run/blob/main/CREDITS.md
- Sound collection and individual licence notes: https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md
- Snow, bells, animal and applause files were copied from the CC0 collection above. Its licence notes identify the source pack and its CC0 terms.

## Implementation

- Engine recordings are decoded locally and crossfaded between six RPM layers while an engine-profile race runs.
- Snow, bell, animal and finish-applause recordings are loaded locally and played through the existing master gain, so the existing mute/volume control applies.
- Procedural Web Audio effects remain as fallbacks if a recording fails to load.
- No third-party audio service, subscription, API key or runtime hotlink is required.

## Important quality note

The applause file in this bundle is an AI-generated CC0 effect, not a field recording of a real stadium. The animal file is catalogued as an animal vocalisation, but the source collection does not identify a species for that individual clip. These are not represented as species-specific or authentic stadium field recordings. Replacing them with individually identified field recordings remains a future sound-library improvement.

The music suite remains the project's existing generated music. The installed recordings above are sound effects, not a replacement soundtrack.
