# Audio asset register — Little Red's Big Races

This register is the source-of-truth for any recorded audio added to the game. Keep the original downloaded file, source URL, creator, licence and download date together. Do not hotlink third-party preview players or scrape protected media.

## Approved candidates

| Game use | Recording | Creator | Licence | Source |
|---|---|---|---|---|
| Snow running / footfalls | Fast Footsteps on Snow (MP3, 8 sec) | DRAGON-STUDIO | Pixabay Content License | https://pixabay.com/sound-effects/nature-fast-footsteps-on-snow-335509/ |
| Finish atmosphere | Crowd Cheering (MP3, 46 sec) | VoiceBosch | Pixabay Content License | https://pixabay.com/sound-effects/people-crowd-cheering-198411/ |
| Racing pass-by / circuit bed | Racing Lap Sounds (WAV, 24-bit / 48 kHz, 1:50) | mitchgardner1 via Freesound | CC0 1.0 | https://soundspool.com/sounds/racing-lap-sounds |
| Engine rev loop candidates | Racing Car Engine Sound Loops | domasx2 | CC0 1.0 | https://opengameart.org/content/racing-car-engine-sound-loops |

## Required before shipping recorded files

1. Download each original file from its source page using the site's own download control.
2. Confirm the licence shown on the actual asset page on the download date.
3. Store approved audio in this folder using descriptive, lowercase filenames.
4. Keep this register updated with exact filename, creator, licence, source URL and date acquired.
5. Normalize loudness, trim silence, check loop points, and test on Android speakers and headphones.
6. Do not include any asset marked CC-BY-NC, CC-BY-ND, or with unclear terms in the public game.

## Planned local filenames

- `engine-race-lap.wav`
- `engine-idle-loop.ogg`
- `engine-high-rev-loop.ogg`
- `snow-fast-footsteps.mp3`
- `stadium-crowd-cheer.mp3`
- `sleigh-bells-close.ogg`
- `ice-skate-slide.ogg`
- `reindeer-hooves.ogg`
- `horse-whinny.ogg`

## Current implementation status

The game currently contains its original Web Audio procedural sound engine and original synthesized music suite. The candidates above have been checked for their displayed licence/source information, but the binary recordings have **not** yet been downloaded into this repository. Do not describe them as installed until the actual files are committed and tested.

Animal recordings and high-quality sleigh-bell recordings still require individually verified, commercially usable licences before inclusion.
