# Audio Rights Register — Little Red's Big Races

**Release status: AUDIO DISABLED — RIGHTS REVIEW REQUIRED**

No runtime audio is approved for release until the records below are completed and supporting licence evidence is retained. The application hard-blocks both the SFX engine and the procedural music engine. Existing stored audio preferences cannot bypass these gates.

## Bundled sound effects

The repository retains local CC0-claimed engine and animal sound effects. Their licence evidence and source records remain pending verification.

| Asset | Runtime use | Existing attribution | Status |
|---|---|---|---|
| `public/audio/engine/loop_0.wav` through `loop_5.wav` | Engine ambience | `domasx2`, OpenGameArt Racing Car Engine Sound Loops; CC0 1.0 claimed | HOLD |
| `public/audio/animals/animal-voice.wav` | Animal cue | Lavender CC0 Sounds; beast_or_animal; CC0 1.0 claimed | HOLD |
| `public/audio/crowd/applause.wav` | Quarantined AI-generated crowd clip | Receptron / Stable Audio 3; CC0 1.0 claim not independently verified | EXCLUDED |

Legacy MP3 masters, holiday modules, and traditional carol arrangements are removed from the active runtime.

## Procedurally generated audio

`src/lib/audio.ts` generates SFX and ambient cues. `src/lib/racingMusic.ts` generates the year-round procedural soundtrack. These compositions and arrangements are original to the repository, but final authorship and similarity review records are still required before release approval.

## Remote tracks

No remote soundtrack remains in the active runtime.

## Required evidence before enabling audio

### YouTube Monetisation and Content ID review

Complete and retain evidence for every asset or generated arrangement:

- Exact stable asset ID and SHA-256 hash.
- Composition and recording ownership or original authorship record.
- Original source URL and a dated copy or screenshot of its licence.
- Exact licence terms for commercial use, monetisation, redistribution, and attribution.
- AI provider/model terms and commercial/Content ID policy where applicable.
- Content ID and claim status.
- Attribution text and placement, if required.
- Reviewer name and approval date.

Unknown information means **NOT APPROVED**.

## Release controls

- SFX runtime gate: disabled in `src/lib/audio.ts`.
- Music runtime gate: disabled in `src/lib/racingMusic.ts`.
- New and existing installations default to muted until separately approved.
- The previous Silent Night YouTube claim remains a separate YouTube Studio matter.
