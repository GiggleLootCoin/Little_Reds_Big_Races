# Audio assets and licence register — Little Red's Big Races

See `/AUDIO_RIGHTS_REGISTER.md` for the full copyright, ownership, YouTube monetisation, and Content ID register.

## Policy Summary
- All 24 previously bundled undocumented MP3 files in `public/assets/audio/` (including `music_silent_night.mp3`) were permanently removed from the project.
- Active soundtrack playback is **100% original real-time Web Audio API synthesis** (zero external music recordings or remote audio URLs).
- Only verified CC0 1.0 local sound effects listed below are used, layered with original procedural Web Audio synthesis in `src/lib/audio.ts`.
- `public/audio/crowd/applause.wav` (AI-generated CC0 via Stable Audio 3) is **excluded from active playback** until provider commercial/Content ID terms are independently confirmed; applause/cheer beds are synthesised procedurally instead.

## Local CC0 1.0 Files

| Local file | Active in app | Use | Source / creator | Licence |
|---|---|---|---|---|
| `public/audio/engine/loop_0.wav` – `loop_5.wav` | Yes | RPM-crossfaded engine tone | domasx2, OpenGameArt "Racing Car Engine Sound Loops" | CC0 1.0 |
| `public/audio/snow/footstep-snow.wav` | Yes | Snow-footstep texture for snow/ice tracks | Kenney, Jinglescript SFX collection | CC0 1.0 |
| `public/audio/bells/bell_01.ogg` | Yes | Bell accent | Lavender CC0 Sounds, 100-CC0-SFX | CC0 1.0 |
| `public/audio/animals/animal-voice.wav` | Yes | Animal vocalisation accent | Lavender CC0 Sounds, beast_or_animal | CC0 1.0 |
| `public/audio/crowd/applause.wav` | No (replaced by procedural synth) | Kept archived pending AI-provider Content ID verification | receptron, Jinglescript SFX (Stable Audio 3) | CC0 1.0 claimed |

## Upstream Sources Checked
- Racing engine loops: https://opengameart.org/content/racing-car-engine-sound-loops
- Credit reference: https://github.com/yashimosh/border-run/blob/main/CREDITS.md
- SFX licence notes: https://github.com/Robj1925/free-sfx-library/blob/main/LICENSE-NOTES.md
