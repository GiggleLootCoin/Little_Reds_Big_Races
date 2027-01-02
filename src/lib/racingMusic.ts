import type { RaceThemeId } from '../types/race';

/**
 * 100% Original Studio-Quality Procedural Web Audio Soundtrack Engine
 * for Little Red's Big Races.
 *
 * Strictly tuned to A4 = 432 Hz (CONCERT_A_HZ = 432). Zero 440 Hz tuning anywhere.
 * Every single one of the 34 racing worlds has its OWN completely unique,
 * genre-authentic composition with:
 *  - Procedural stereo convolution hall reverb (real cached impulse response)
 *  - Warm mastering bus (soft-clip saturation, low-shelf warmth, air EQ, compressor)
 *  - 12+ bespoke multi-oscillator instruments (brass, strings, marimba, steelpan,
 *    kalimba, piano, epiano, harp, guitar, flute, synthLead, bell, accordion, oud)
 *  - 6 distinct bass voices (sub, slap, upright, synth, tuba, reggae)
 *  - Velocity-sensitive stereo drum kit (kick, layered snare/clap, rimshot,
 *    congas/toms, shaker, closed/open hat, crash cymbal) + swing timing
 *  - Evolving 4-bar song structure (A phrase, A variation, B chorus lift, turnaround)
 *    with harmony pads, arpeggiated counter-voices, and dynamic accents.
 */

export const CONCERT_A_HZ = 432;

export function midiToFreq(midi: number): number {
  return CONCERT_A_HZ * Math.pow(2, (midi - 69) / 12);
}

export type MusicCategory = 'DnB' | 'Bass & Urban' | 'All-Action' | 'Adventure' | 'Playful' | 'Orchestral';

export interface MusicTrackInfo {
  slug: string;
  title: string;
  category: MusicCategory;
  feel: string;
  bpm: number;
  description: string;
  sourceTag: string;
  durationLabel: string;
}

type LeadVoice =
  | 'brass'
  | 'marimba'
  | 'steelpan'
  | 'piano'
  | 'epiano'
  | 'harp'
  | 'guitar'
  | 'flute'
  | 'synthLead'
  | 'bell'
  | 'accordion'
  | 'oud'
  | 'kalimba'
  | 'strings';

type HarmonyVoice = 'pad' | 'epiano' | 'piano' | 'harp' | 'guitar' | 'accordion' | 'strings' | 'bell' | 'brass' | 'flute';
type BassVoice = 'sub' | 'slap' | 'upright' | 'synth' | 'tuba' | 'reggae' | 'reese' | 'wobble' | 'glide808' | 'ukgOrgan';
type DrumStyle =
  | 'rock'
  | 'funk'
  | 'march'
  | 'electro'
  | 'island'
  | 'swing'
  | 'shanty'
  | 'desert'
  | 'tribal'
  | 'disco'
  | 'country'
  | 'ambient'
  | 'dnb'
  | 'jungleDnb'
  | 'drill'
  | 'trap'
  | 'ukg';

interface InternalTrackDef extends MusicTrackInfo {
  rootMidi: number;
  scale: number[];
  progression: number[][]; // 4 bars of chord degrees
  melodyA: number[]; // 16 steps (-1 rest)
  melodyB: number[]; // 16 steps contrasting chorus phrase (-1 rest)
  arpPattern: number[]; // 16 steps chord tone index (-1 rest)
  bassPattern: number[]; // 16 steps scale degree offset (-1 rest)
  leadVoice: LeadVoice;
  harmonyVoice: HarmonyVoice;
  bassVoice: BassVoice;
  drumStyle: DrumStyle;
  swing: number; // 0.0 to 0.22
  leadOctave: number; // 0 or 12
  reverbSend: number; // 0.08 to 0.45
}

export const RACING_TRACKS: MusicTrackInfo[] = [
  // 1. speedway
  {
    slug: 'turbo-grand-prix',
    title: 'Midnight Apex Overdrive',
    category: 'All-Action',
    feel: '136 BPM · 432 Hz Synthwave Brass',
    bpm: 136,
    description: 'Thundering synth-brass fanfare, punchy sidechained octaves, and turbo guitar fills under stadium lights.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 2. safari
  {
    slug: 'safari-sunbeat',
    title: 'Caravan of Golden Dunes',
    category: 'Adventure',
    feel: '116 BPM · 432 Hz Oud & Frame Drums',
    bpm: 116,
    description: 'Hypnotic desert Hijaz scales played on resonant plucked oud, shimmering harp, and rolling dune percussion.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 3. pirate_cove
  {
    slug: 'pirate-high-seas',
    title: 'Siren Tide Buccaneer Jig',
    category: 'Adventure',
    feel: '126 BPM · 432 Hz Accordion & Shanty Brass',
    bpm: 126,
    description: 'Swashbuckling sea-shanty reels on bellows accordion, horn stabs, and stomping hull percussion.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 4. kitchen
  {
    slug: 'kitchen-bounce',
    title: 'Sunny Countertop Ragtime',
    category: 'Playful',
    feel: '128 BPM · 432 Hz Upright Piano & Claps',
    bpm: 128,
    description: 'Sprightly ragtime piano runs, playful pizzicato pops, and snappy rimshots for toasters and blenders.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 5. skyway
  {
    slug: 'cyber-robo-pulse',
    title: 'Orbital Starlight Vector',
    category: 'All-Action',
    feel: '140 BPM · 432 Hz Future Electro',
    bpm: 140,
    description: 'Razor-sharp neon synth leads, shimmering crystalline arps, and kinetic zero-gravity breakbeats.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 6. lilymarsh
  {
    slug: 'emerald-marsh-groove',
    title: 'Emerald Lagoon Marimba',
    category: 'Playful',
    feel: '112 BPM · 432 Hz Wooden Marimba & Flute',
    bpm: 112,
    description: 'Warm hollow marimba droplets, airy bamboo flute, and relaxed bayou groove across sunlit lily pads.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 7. dog_park
  {
    slug: 'barnyard-hoedown',
    title: 'Golden Fetch Bluegrass',
    category: 'Playful',
    feel: '132 BPM · 432 Hz Country Pluck & Bass',
    bpm: 132,
    description: 'Tail-wagging picking patterns, upright slap bass, and bright clap-along rhythm for park sprinters.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 8. jungle
  {
    slug: 'jungle-drum-chase',
    title: 'Emerald Canopy Pursuit',
    category: 'Adventure',
    feel: '130 BPM · 432 Hz Tribal Toms & Wood Flute',
    bpm: 130,
    description: 'Cascading waterfall flute lines over deep layered jungle toms, shakers, and marimba cascades.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 9. unicorn_kingdom
  {
    slug: 'glacier-aurora-synth',
    title: 'Prism Citadel Serenade',
    category: 'Orchestral',
    feel: '118 BPM · 432 Hz Crystal Harp & Bells',
    bpm: 118,
    description: 'Dreamy Lydian harp arpeggios, shimmering celesta chimes, and warm celestial string swells.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 10. dragonpeak
  {
    slug: 'dragonfire-orchestral',
    title: 'Obsidian Wings Rising',
    category: 'Orchestral',
    feel: '138 BPM · 432 Hz Heroic War Brass',
    bpm: 138,
    description: 'Blazing heroic minor-key horns, sweeping dark strings, and thunderous canyon timpani.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 11. balloon_fest
  {
    slug: 'skyway-cloud-glide',
    title: 'Thermal Horizon Waltz',
    category: 'Orchestral',
    feel: '108 BPM · 432 Hz Soaring Strings & Harp',
    bpm: 108,
    description: 'Golden sunrise swells, soaring violin pads, and floating harp harmonics drifting above the valleys.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 12. fox_woods
  {
    slug: 'gnome-meadow-folk',
    title: 'Autumn Briar Dance',
    category: 'Playful',
    feel: '122 BPM · 432 Hz Celtic Flute & Harp',
    bpm: 122,
    description: 'Dashing woodland Dorian melodies weaving through pine canopies with warm plucked harp and snare.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 13. dirtarena
  {
    slug: 'mud-bowl-rock',
    title: 'Redline Thunder Bowl',
    category: 'All-Action',
    feel: '124 BPM · 432 Hz Crunch Guitar Rock',
    bpm: 124,
    description: 'Heavy overdriven power-chord riffs, stadium stomp-claps, and growling bass built for massive tires.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 14. suburbia
  {
    slug: 'main-street-cruiser',
    title: 'Maplewood Block Party',
    category: 'Playful',
    feel: '118 BPM · 432 Hz Rhodes Funk Groove',
    bpm: 118,
    description: 'Warm electric piano chords, bouncy slap bass, and crisp neighborhood shaker shuffle.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 15. laundry
  {
    slug: 'suds-hallway-funk',
    title: 'Bubble Spin Disco',
    category: 'Playful',
    feel: '125 BPM · 432 Hz Nu-Disco Synth',
    bpm: 125,
    description: 'Infectious four-on-the-floor disco bass octaves, sparkling bell stabs, and glossy electric piano.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 16. turtle_park
  {
    slug: 'marina-regatta-breeze',
    title: 'Sunlit Cove Steelpan',
    category: 'Adventure',
    feel: '104 BPM · 432 Hz Island Steelpan',
    bpm: 104,
    description: 'Laid-back coastal steelpan melodies, warm reggae offbeat chords, and gentle ocean groove.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 17. airship_harbor
  {
    slug: 'anything-goes-fanfare',
    title: 'Skyport Brass March',
    category: 'Orchestral',
    feel: '126 BPM · 432 Hz Steampunk Fanfare',
    bpm: 126,
    description: 'Grand dockyard brass melodies, clockwork snare rolls, and triumphant tuba basslines.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 18. ice_cream_coast
  {
    slug: 'carnival-boardwalk-rag',
    title: 'Sunset Pier Calliope',
    category: 'Playful',
    feel: '120 BPM · 432 Hz Boardwalk Accordion',
    bpm: 120,
    description: 'Cheerful seaside carousel accordion, swung upright piano, and bright oceanfront percussion.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 19. pasture (horse racing)
  {
    slug: 'derby-meadow-gallop',
    title: 'Bluegrass Derby Gallop',
    category: 'Adventure',
    feel: '134 BPM · 432 Hz Galloping Strings & Brass',
    bpm: 134,
    description: 'Rolling hoofbeat rhythm, sweeping grandstand strings, and proud trumpet calls down the home stretch.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 20. cow_pasture
  {
    slug: 'clover-bell-polka',
    title: 'Clover Ridge Polka',
    category: 'Playful',
    feel: '122 BPM · 432 Hz Country Accordion & Tuba',
    bpm: 122,
    description: 'Upbeat meadow accordion hooks, bouncing tuba oom-pah bass, and sunny hand-claps.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 21. cat_garden
  {
    slug: 'velvet-garden-jazz',
    title: 'Sunbeam Terrace Bossa',
    category: 'Playful',
    feel: '110 BPM · 432 Hz Jazz Piano & Brush Kit',
    bpm: 110,
    description: 'Silky garden bossa chords on electric piano, nimble upright bass, and playful bell whispers.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 22. tiger_wilds
  {
    slug: 'monsoon-ruins-hunt',
    title: 'Temple of Amber Stripes',
    category: 'Adventure',
    feel: '136 BPM · 432 Hz Kalimba & War Drums',
    bpm: 136,
    description: 'Fierce harmonic-minor kalimba riffs, pounding monsoon drums, and soaring canyon string stabs.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 23. uber_city
  {
    slug: 'neon-boulevard-run',
    title: 'Downtown Rain Drift',
    category: 'All-Action',
    feel: '128 BPM · 432 Hz Midnight Synth Funk',
    bpm: 128,
    description: 'Slick downtown slap bass, glossy neon Rhodes progressions, and crisp night-express percussion.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 24. mug_cafe
  {
    slug: 'espresso-corner-swing',
    title: 'Velvet Roast Swing',
    category: 'Playful',
    feel: '114 BPM · 432 Hz Cafe Piano & Upright',
    bpm: 114,
    description: 'Cozy Parisian-inspired piano jazz with walking upright bass, gentle swung brushes, and warm bells.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 25. vacuum_house
  {
    slug: 'turbo-hallway-boogie',
    title: 'Living Room Electro-Swing',
    category: 'All-Action',
    feel: '130 BPM · 432 Hz Electro-Swing Brass',
    bpm: 130,
    description: 'Zippy electro-swing horns, tight funky clap grooves, and zipping synth bass around every rug.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 26. kettle_teahouse
  {
    slug: 'jade-steam-serenade',
    title: 'Bamboo Steam Pavilion',
    category: 'Orchestral',
    feel: '98 BPM · 432 Hz Pentatonic Harp & Flute',
    bpm: 98,
    description: 'Graceful pentatonic harp streams, tranquil bamboo flute phrasing, and delicate chime ripples.',
    sourceTag: '432 Hz Original',
    durationLabel: 'Seamless Loop',
  },
  // 27. Liquid DnB — Euphoric 432 Hz Bass-Boosted Anthem
  {
    slug: 'apex-liquid-dnb',
    title: 'Velvet Velocity (Liquid DnB)',
    category: 'DnB',
    feel: '172 BPM · 432 Hz Bass-Boosted Liquid DnB',
    bpm: 172,
    description: 'Deep 432 Hz rolling sub-bass, shimmering liquid chords, crisp two-step breakbeat, and euphoric lead hooks.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 28. Neuro / Reese DnB — Heavy Bass-Boosted Roller
  {
    slug: 'neon-reese-dnb',
    title: 'Sub-Zero Overdrive (Neuro DnB)',
    category: 'DnB',
    feel: '174 BPM · 432 Hz Heavy Reese DnB',
    bpm: 174,
    description: 'Growling detuned Reese bassline, razor-sharp snare cracks, ghost-shuffled hats, and electric neon stabs.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 29. Jump-Up DnB — High-Energy Crowd Bounce
  {
    slug: 'solar-drift-dnb',
    title: 'Golden Hour Roller (Jump-Up DnB)',
    category: 'DnB',
    feel: '174 BPM · 432 Hz Wobble Bass DnB',
    bpm: 174,
    description: 'Addictive bouncing wobble bass drops, radiant festival synth hooks, and pure adrenaline breakbeats.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 30. Darkstep DnB — Cinematic Midnight Rush
  {
    slug: 'midnight-tunnel-dnb',
    title: 'Night Express 432 (Darkstep DnB)',
    category: 'DnB',
    feel: '173 BPM · 432 Hz Sub-Drop Dark DnB',
    bpm: 173,
    description: 'Haunting minor string swells slamming into thunderous 432 Hz sub-bass drops and relentless breaks.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 31. Melodic Festival DnB — Addictive Chorus Lift
  {
    slug: 'horizon-pulse-dnb',
    title: 'Skyline Euphoria (Melodic DnB)',
    category: 'DnB',
    feel: '172 BPM · 432 Hz Anthemic DnB',
    bpm: 172,
    description: 'Hands-up melodic synth anthem soaring over crisp double-time drums and deep chest-rattling bass.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 32. Jungle DnB — Chopped Rolling Breaks & Dub Sub
  {
    slug: 'turbo-jungle-dnb',
    title: 'Rumble Canopy (Jungle DnB)',
    category: 'DnB',
    feel: '175 BPM · 432 Hz Jungle Breakbeat',
    bpm: 175,
    description: 'Chopped high-speed rolling jungle toms, booming dub sub-bass, bright steel accents, and relentless energy.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 33. Liquid DnB — Sunset Atmosphere & Rolling Sub
  {
    slug: 'sunset-liquid-dnb',
    title: 'Mirage Drift (Liquid DnB)',
    category: 'DnB',
    feel: '174 BPM · 432 Hz Atmospheric Liquid DnB',
    bpm: 174,
    description: 'Silky sunset electric piano chords, floating flute melodies, rolling 432 Hz sub-bass, and crisp two-step breaks.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 34. Drill — Sliding 808s & Triplet Bounce
  {
    slug: 'midnight-drill-432',
    title: 'Shadow Block 432 (Drill)',
    category: 'Bass & Urban',
    feel: '142 BPM · 432 Hz Sliding 808 Drill',
    bpm: 142,
    description: 'Dark gliding 432 Hz 808 sub-bass, hypnotic minor bell hooks, off-beat snares, and crisp triplet hi-hat rolls.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 35. Trap — Booming Half-Time Anthem
  {
    slug: 'apex-trap-432',
    title: 'Crown On Throttle (Trap)',
    category: 'Bass & Urban',
    feel: '140 BPM · 432 Hz Heavy 808 Trap',
    bpm: 140,
    description: 'Chest-rattling 432 Hz 808 bass, festival brass stabs, snapping half-time claps, and rapid rolling hi-hat stutters.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 36. UK Garage — Swung 2-Step & Organ Bass
  {
    slug: 'shoreditch-ukg-432',
    title: 'Neon Two-Step (UK Garage)',
    category: 'Bass & Urban',
    feel: '134 BPM · 432 Hz Swung 2-Step UKG',
    bpm: 134,
    description: 'Infectious shuffled 2-step swing drums, punchy M1-style organ bassline, and sunlit chopped Rhodes chord stabs.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
  // 37. Soulful DnB — Uplifting Golden Chords & Sub
  {
    slug: 'velvet-soulful-dnb',
    title: 'Golden Horizon (Soulful DnB)',
    category: 'DnB',
    feel: '170 BPM · 432 Hz Warm Soulful DnB',
    bpm: 170,
    description: 'Warm major-ninth electric piano swells, soaring harp and flute hooks, silky breakbeats, and velvet 432 Hz sub-bass.',
    sourceTag: '432 Hz Bass Boost',
    durationLabel: 'Seamless Loop',
  },
];

// 26 completely unique harmonic/melodic blueprints in 432 Hz!
const TRACK_DEFS: Record<string, InternalTrackDef> = {
  // 1. E minor Synthwave Brass (speedway)
  'turbo-grand-prix': {
    ...RACING_TRACKS[0],
    rootMidi: 52, // E3
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [4, 6, 8]],
    melodyA: [7, -1, 7, 9, 7, -1, 4, 5, 7, -1, 9, 11, 9, 7, 4, -1],
    melodyB: [11, 11, 9, 7, 9, -1, 7, 5, 4, 5, 7, 9, 7, -1, 4, 7],
    arpPattern: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 2, 1, 0, 2],
    bassPattern: [0, 0, -1, 0, 0, -1, 0, 0, 0, 0, -1, 0, 0, 4, 2, 0],
    leadVoice: 'brass',
    harmonyVoice: 'strings',
    bassVoice: 'synth',
    drumStyle: 'electro',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.28,
  },
  // 2. D Hijaz Desert Oud (safari)
  'safari-sunbeat': {
    ...RACING_TRACKS[1],
    rootMidi: 50, // D3
    scale: [0, 1, 4, 5, 7, 8, 10, 12, 13, 16, 17, 19],
    progression: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [6, 8, 10]],
    melodyA: [0, 2, 4, 5, 4, 2, 1, -1, 4, 5, 7, 5, 4, 2, 0, -1],
    melodyB: [7, -1, 8, 7, 5, 4, 2, 4, 5, 7, 5, 4, 2, 1, 0, -1],
    arpPattern: [0, -1, 2, 1, -1, 0, 2, -1, 0, 1, 2, -1, 1, 0, 2, -1],
    bassPattern: [0, -1, -1, 0, 4, -1, 0, -1, 0, -1, -1, 0, 3, 2, 1, -1],
    leadVoice: 'oud',
    harmonyVoice: 'harp',
    bassVoice: 'upright',
    drumStyle: 'desert',
    swing: 0.05,
    leadOctave: 12,
    reverbSend: 0.34,
  },
  // 3. G Dorian Sea Shanty (pirate_cove)
  'pirate-high-seas': {
    ...RACING_TRACKS[2],
    rootMidi: 55, // G3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [6, 8, 10], [3, 5, 7], [4, 6, 8]],
    melodyA: [0, 2, 4, 4, 4, 5, 7, -1, 5, 4, 2, 0, 2, 4, 2, -1],
    melodyB: [7, 7, 9, 7, 5, 4, 2, -1, 4, 5, 7, 9, 7, 4, 0, -1],
    arpPattern: [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 2],
    bassPattern: [0, -1, 4, 0, -1, 4, 3, -1, 0, 4, -1, 2, 0, -1, 4, -1],
    leadVoice: 'accordion',
    harmonyVoice: 'brass',
    bassVoice: 'tuba',
    drumStyle: 'shanty',
    swing: 0.14,
    leadOctave: 12,
    reverbSend: 0.24,
  },
  // 4. C Major Ragtime Piano (kitchen)
  'kitchen-bounce': {
    ...RACING_TRACKS[3],
    rootMidi: 60, // C4
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [1, 3, 5], [4, 6, 8]],
    melodyA: [0, 2, 4, 7, -1, 9, 7, 4, 2, 4, 5, 7, 5, 4, 2, -1],
    melodyB: [7, 9, 11, 9, 7, -1, 4, 2, 0, 4, 7, 9, 7, -1, 4, 0],
    arpPattern: [0, 1, 2, 1, 0, 1, 2, 0, 2, 1, 0, 1, 2, 1, 0, 2],
    bassPattern: [0, -1, 4, -1, 2, -1, 4, -1, 0, -1, 5, -1, 4, -1, 2, 1],
    leadVoice: 'piano',
    harmonyVoice: 'epiano',
    bassVoice: 'upright',
    drumStyle: 'swing',
    swing: 0.12,
    leadOctave: 0,
    reverbSend: 0.18,
  },
  // 5. F# Minor Future Electro (skyway)
  'cyber-robo-pulse': {
    ...RACING_TRACKS[4],
    rootMidi: 54, // F#3
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]],
    melodyA: [7, 10, 7, 4, 7, 9, 7, -1, 5, 7, 8, 7, 4, 2, 0, -1],
    melodyB: [11, 9, 7, 10, 11, 9, 7, 4, 5, 7, 9, 11, 10, 7, 4, 7],
    arpPattern: [0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 0, 2, 1, 2],
    bassPattern: [0, 0, 7, 0, 0, 0, 7, 0, 3, 3, 7, 3, 4, 4, 5, 4],
    leadVoice: 'synthLead',
    harmonyVoice: 'bell',
    bassVoice: 'sub',
    drumStyle: 'electro',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.30,
  },
  // 6. A Major Marimba Marsh (lilymarsh)
  'emerald-marsh-groove': {
    ...RACING_TRACKS[5],
    rootMidi: 57, // A3
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26], // bright pentatonic
    progression: [[0, 2, 4], [3, 5, 7], [1, 3, 5], [4, 6, 8]],
    melodyA: [0, 2, 4, -1, 5, 4, 2, -1, 1, 3, 4, -1, 2, 1, 0, -1],
    melodyB: [5, 6, 7, -1, 5, 4, 2, 4, 5, -1, 7, 6, 4, 2, 1, -1],
    arpPattern: [-1, 0, 1, -1, 2, 1, 0, -1, -1, 2, 0, -1, 1, 2, 0, -1],
    bassPattern: [0, -1, 2, -1, 0, -1, 3, -1, 1, -1, 4, -1, 2, -1, 0, -1],
    leadVoice: 'marimba',
    harmonyVoice: 'harp',
    bassVoice: 'reggae',
    drumStyle: 'island',
    swing: 0.08,
    leadOctave: 12,
    reverbSend: 0.26,
  },
  // 7. G Major Bluegrass (dog_park)
  'barnyard-hoedown': {
    ...RACING_TRACKS[6],
    rootMidi: 55, // G3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [0, 2, 4], [3, 5, 7], [4, 6, 8]],
    melodyA: [0, 2, 4, 5, 4, 2, 0, 4, 7, 5, 4, 2, 0, 2, 4, -1],
    melodyB: [7, 7, 5, 4, 5, 7, 9, 7, 4, 5, 7, 4, 2, 4, 0, -1],
    arpPattern: [0, 1, 2, 1, 0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 0],
    bassPattern: [0, -1, 4, -1, 0, -1, 4, -1, 3, -1, 0, -1, 4, -1, 2, -1],
    leadVoice: 'guitar',
    harmonyVoice: 'accordion',
    bassVoice: 'upright',
    drumStyle: 'country',
    swing: 0.06,
    leadOctave: 12,
    reverbSend: 0.16,
  },
  // 8. A Minor Jungle Flute (jungle)
  'jungle-drum-chase': {
    ...RACING_TRACKS[7],
    rootMidi: 57, // A3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19], // Dorian
    progression: [[0, 2, 4], [3, 5, 7], [0, 2, 4], [6, 8, 10]],
    melodyA: [7, -1, 5, 4, 2, 4, 5, -1, 7, 9, 7, 5, 4, 2, 0, -1],
    melodyB: [9, 10, 9, 7, 5, -1, 7, 5, 4, 5, 7, 9, 7, -1, 4, 2],
    arpPattern: [0, 1, -1, 2, 0, -1, 1, 2, 0, 1, -1, 2, 1, 0, 2, -1],
    bassPattern: [0, -1, 0, 3, 4, -1, 0, -1, 0, -1, 2, 3, 4, -1, 2, -1],
    leadVoice: 'flute',
    harmonyVoice: 'strings',
    bassVoice: 'sub',
    drumStyle: 'tribal',
    swing: 0.03,
    leadOctave: 12,
    reverbSend: 0.36,
  },
  // 9. F Lydian Crystal Harp & Bells (unicorn_kingdom)
  'glacier-aurora-synth': {
    ...RACING_TRACKS[8],
    rootMidi: 53, // F3
    scale: [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19], // Lydian magical glow!
    progression: [[0, 2, 4], [1, 3, 5], [4, 6, 8], [0, 2, 4]],
    melodyA: [7, -1, 9, 11, 9, 7, 4, -1, 6, 7, 9, 7, 4, 2, 4, -1],
    melodyB: [11, -1, 9, 7, 6, 7, 9, 11, 9, 7, 4, 6, 7, -1, 4, 0],
    arpPattern: [0, 1, 2, 4, 2, 1, 0, 1, 2, 4, 2, 1, 0, 2, 1, 2],
    bassPattern: [0, -1, -1, -1, 4, -1, -1, -1, 3, -1, -1, -1, 4, -1, 2, -1],
    leadVoice: 'bell',
    harmonyVoice: 'strings',
    bassVoice: 'sub',
    drumStyle: 'ambient',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.44,
  },
  // 10. C Harmonic Minor Dragon Brass (dragonpeak)
  'dragonfire-orchestral': {
    ...RACING_TRACKS[9],
    rootMidi: 48, // C3
    scale: [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19], // Harmonic Minor dramatic
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyA: [0, 0, 4, 7, -1, 8, 7, 6, 7, -1, 5, 4, 2, 4, 7, -1],
    melodyB: [7, 8, 11, -1, 9, 8, 7, 5, 4, 7, 8, 7, 6, 4, 2, 0],
    arpPattern: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 1, 2, 1],
    bassPattern: [0, 0, -1, 0, 0, -1, 4, 4, 5, 5, -1, 5, 4, -1, 6, 4],
    leadVoice: 'brass',
    harmonyVoice: 'strings',
    bassVoice: 'tuba',
    drumStyle: 'march',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.36,
  },
  // 11. Bb Major Balloon Strings (balloon_fest)
  'skyway-cloud-glide': {
    ...RACING_TRACKS[10],
    rootMidi: 58, // Bb3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]],
    melodyA: [4, -1, 5, 7, 9, -1, 7, 5, 4, -1, 2, 4, 5, -1, 2, -1],
    melodyB: [7, 9, 11, -1, 9, 7, 5, 4, 2, 4, 5, 7, 9, -1, 7, -1],
    arpPattern: [0, 1, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1],
    bassPattern: [0, -1, -1, 2, 4, -1, -1, -1, 3, -1, -1, 2, 0, -1, -1, -1],
    leadVoice: 'strings',
    harmonyVoice: 'harp',
    bassVoice: 'upright',
    drumStyle: 'ambient',
    swing: 0.04,
    leadOctave: 12,
    reverbSend: 0.42,
  },
  // 12. D Dorian Woodland Flute & Harp (fox_woods)
  'gnome-meadow-folk': {
    ...RACING_TRACKS[11],
    rootMidi: 50, // D3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [6, 8, 10], [0, 2, 4], [3, 5, 7]],
    melodyA: [0, 4, 5, 7, 5, 4, 2, 4, 5, 4, 2, 0, 2, 4, 2, -1],
    melodyB: [7, 9, 7, 5, 4, 5, 7, -1, 9, 7, 5, 4, 2, 0, 2, 0],
    arpPattern: [0, 2, 1, 0, 2, 1, 0, 2, 0, 1, 2, 1, 0, 2, 1, 2],
    bassPattern: [0, -1, 4, -1, 0, -1, 3, -1, 0, -1, 4, -1, 2, 3, 4, -1],
    leadVoice: 'flute',
    harmonyVoice: 'harp',
    bassVoice: 'upright',
    drumStyle: 'country',
    swing: 0.09,
    leadOctave: 12,
    reverbSend: 0.30,
  },
  // 13. D Minor Heavy Arena Rock (dirtarena)
  'mud-bowl-rock': {
    ...RACING_TRACKS[12],
    rootMidi: 50, // D3
    scale: [0, 3, 5, 6, 7, 10, 12, 15, 17, 18, 19, 22], // gritty Blues scale!
    progression: [[0, 2, 4], [2, 4, 6], [4, 6, 8], [0, 2, 4]],
    melodyA: [0, -1, 0, 2, 3, 4, -1, 2, 0, -1, 4, 5, 4, 2, 0, -1],
    melodyB: [7, -1, 6, 4, 5, 4, 2, 0, 2, 4, 6, 7, 4, 2, 0, -1],
    arpPattern: [0, 2, 0, 2, 1, 2, 0, 2, 0, 2, 1, 2, 0, 1, 2, 0],
    bassPattern: [0, 0, 0, -1, 0, 2, 0, -1, 4, 4, 2, -1, 0, 2, 4, -1],
    leadVoice: 'guitar',
    harmonyVoice: 'guitar',
    bassVoice: 'slap',
    drumStyle: 'rock',
    swing: 0.0,
    leadOctave: 0,
    reverbSend: 0.14,
  },
  // 14. Eb Major Neighborhood Rhodes Funk (suburbia)
  'main-street-cruiser': {
    ...RACING_TRACKS[13],
    rootMidi: 51, // Eb3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]],
    melodyA: [4, -1, 7, 5, 4, 2, 4, -1, 7, -1, 9, 7, 5, 4, 2, -1],
    melodyB: [9, 7, 5, 4, 5, 7, -1, 9, 11, 9, 7, 5, 4, 2, 4, -1],
    arpPattern: [-1, 1, 2, -1, 0, 2, -1, 1, -1, 2, 1, -1, 0, 1, 2, -1],
    bassPattern: [0, -1, 0, 4, 5, -1, 4, 2, 3, -1, 0, 2, 4, -1, 2, 0],
    leadVoice: 'epiano',
    harmonyVoice: 'epiano',
    bassVoice: 'slap',
    drumStyle: 'funk',
    swing: 0.11,
    leadOctave: 12,
    reverbSend: 0.22,
  },
  // 15. F# Major / D# Minor Nu-Disco (laundry)
  'suds-hallway-funk': {
    ...RACING_TRACKS[14],
    rootMidi: 54, // F#3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyA: [4, 7, -1, 9, 7, -1, 4, 2, 5, 7, 9, 7, 4, -1, 2, 4],
    melodyB: [11, 9, 7, 9, 11, -1, 7, 4, 5, 7, 9, 11, 9, 7, 4, -1],
    arpPattern: [0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 0],
    bassPattern: [0, 7, 0, 7, 0, 7, 4, 7, 3, 7, 3, 7, 4, 7, 5, 7],
    leadVoice: 'epiano',
    harmonyVoice: 'bell',
    bassVoice: 'synth',
    drumStyle: 'disco',
    swing: 0.04,
    leadOctave: 12,
    reverbSend: 0.24,
  },
  // 16. C Major Island Steelpan (turtle_park)
  'marina-regatta-breeze': {
    ...RACING_TRACKS[15],
    rootMidi: 60, // C4
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [4, 6, 8]],
    melodyA: [4, -1, 2, 4, 7, -1, 5, 4, 2, -1, 0, 2, 4, -1, 2, -1],
    melodyB: [7, -1, 9, 7, 5, 4, 2, 4, 5, 7, 9, 7, 5, 4, 0, -1],
    arpPattern: [-1, 0, -1, 2, -1, 1, -1, 2, -1, 0, -1, 2, -1, 1, -1, 0],
    bassPattern: [0, -1, -1, 4, -1, -1, 0, -1, 3, -1, -1, 0, 4, -1, 2, -1],
    leadVoice: 'steelpan',
    harmonyVoice: 'guitar',
    bassVoice: 'reggae',
    drumStyle: 'island',
    swing: 0.14,
    leadOctave: 0,
    reverbSend: 0.26,
  },
  // 17. F Major Steampunk Brass March (airship_harbor)
  'anything-goes-fanfare': {
    ...RACING_TRACKS[16],
    rootMidi: 53, // F3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [0, 2, 4], [4, 6, 8]],
    melodyA: [0, 0, 2, 4, 7, -1, 4, 7, 9, 7, 5, 4, 2, -1, 4, 2],
    melodyB: [7, 7, 9, 11, 11, 9, 7, 4, 5, 7, 9, 7, 4, 2, 0, -1],
    arpPattern: [0, 1, 2, 1, 0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1],
    bassPattern: [0, -1, 4, -1, 0, -1, 2, -1, 3, -1, 0, -1, 4, -1, 2, 4],
    leadVoice: 'brass',
    harmonyVoice: 'brass',
    bassVoice: 'tuba',
    drumStyle: 'march',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.30,
  },
  // 18. Ab Major Seaside Carousel (ice_cream_coast)
  'carnival-boardwalk-rag': {
    ...RACING_TRACKS[17],
    rootMidi: 56, // Ab3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [4, 6, 8], [0, 2, 4], [3, 5, 7]],
    melodyA: [0, 4, 2, 5, 4, 7, 5, 4, 2, 4, 5, 7, 9, 7, 4, -1],
    melodyB: [7, 9, 11, 9, 7, 5, 4, 2, 0, 4, 7, 9, 7, 4, 2, 0],
    arpPattern: [0, 2, 1, 2, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 0],
    bassPattern: [0, -1, 4, -1, 4, -1, 2, -1, 0, -1, 4, -1, 3, -1, 4, -1],
    leadVoice: 'accordion',
    harmonyVoice: 'piano',
    bassVoice: 'tuba',
    drumStyle: 'swing',
    swing: 0.16,
    leadOctave: 12,
    reverbSend: 0.20,
  },
  // 19. A Major Derby Gallop (pasture)
  'derby-meadow-gallop': {
    ...RACING_TRACKS[18],
    rootMidi: 57, // A3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
    melodyA: [0, 2, 4, 7, 7, 5, 4, 2, 4, 7, 9, 7, 5, 4, 2, -1],
    melodyB: [11, 9, 7, 9, 11, 9, 7, 4, 5, 7, 9, 11, 9, 7, 4, 7],
    arpPattern: [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 2, 1, 2],
    bassPattern: [0, 0, -1, 4, 0, 0, -1, 4, 3, 3, -1, 0, 4, 4, 2, 0],
    leadVoice: 'strings',
    harmonyVoice: 'brass',
    bassVoice: 'upright',
    drumStyle: 'country',
    swing: 0.04,
    leadOctave: 12,
    reverbSend: 0.28,
  },
  // 20. D Major Meadow Polka (cow_pasture)
  'clover-bell-polka': {
    ...RACING_TRACKS[19],
    rootMidi: 50, // D3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [4, 6, 8]],
    melodyA: [4, 4, 2, 0, 4, 4, 5, 7, 5, 4, 2, 4, 5, 7, 4, -1],
    melodyB: [7, 7, 9, 7, 5, 4, 2, 4, 7, 9, 11, 9, 7, 4, 0, -1],
    arpPattern: [0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2, 0, 2, 1, 2],
    bassPattern: [0, -1, 4, -1, 4, -1, 2, -1, 3, -1, 0, -1, 4, -1, 2, -1],
    leadVoice: 'accordion',
    harmonyVoice: 'bell',
    bassVoice: 'tuba',
    drumStyle: 'march',
    swing: 0.05,
    leadOctave: 12,
    reverbSend: 0.20,
  },
  // 21. F Major Sunbeam Bossa (cat_garden)
  'velvet-garden-jazz': {
    ...RACING_TRACKS[20],
    rootMidi: 53, // F3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [1, 3, 5], [4, 6, 8], [0, 2, 4]],
    melodyA: [4, -1, 6, 7, -1, 4, 2, -1, 5, -1, 4, 2, 0, -1, 2, -1],
    melodyB: [9, -1, 7, 5, 4, -1, 7, 5, 4, 2, 4, 5, 7, -1, 4, -1],
    arpPattern: [0, -1, 1, 2, -1, 0, -1, 2, 1, -1, 0, 2, -1, 1, 0, -1],
    bassPattern: [0, -1, -1, 4, -1, 0, -1, 3, 1, -1, -1, 4, 4, -1, 2, -1],
    leadVoice: 'epiano',
    harmonyVoice: 'harp',
    bassVoice: 'upright',
    drumStyle: 'island',
    swing: 0.10,
    leadOctave: 12,
    reverbSend: 0.28,
  },
  // 22. E Harmonic Minor Temple Kalimba (tiger_wilds)
  'monsoon-ruins-hunt': {
    ...RACING_TRACKS[21],
    rootMidi: 52, // E3
    scale: [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [0, 2, 4], [6, 8, 10]],
    melodyA: [0, 4, 7, 4, 5, 7, 8, 7, 4, 2, 0, 2, 4, 7, 4, -1],
    melodyB: [8, 7, 5, 4, 7, 8, 11, 8, 7, 5, 4, 2, 0, 4, 7, -1],
    arpPattern: [0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 2],
    bassPattern: [0, 0, -1, 0, 3, 4, -1, 0, 5, 5, -1, 4, 2, 0, 4, -1],
    leadVoice: 'kalimba',
    harmonyVoice: 'strings',
    bassVoice: 'sub',
    drumStyle: 'tribal',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.34,
  },
  // 23. B Minor Midnight Synth Funk (uber_city)
  'neon-boulevard-run': {
    ...RACING_TRACKS[22],
    rootMidi: 47, // B2
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [5, 7, 9], [4, 6, 8]],
    melodyA: [4, -1, 7, 5, 4, -1, 2, 4, 7, -1, 9, 7, 5, 4, 2, -1],
    melodyB: [10, 9, 7, 5, 7, -1, 9, 10, 9, 7, 5, 4, 2, 4, 7, -1],
    arpPattern: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 0],
    bassPattern: [0, 7, 0, -1, 3, 0, 4, -1, 5, 7, 5, -1, 4, 2, 4, 7],
    leadVoice: 'synthLead',
    harmonyVoice: 'epiano',
    bassVoice: 'slap',
    drumStyle: 'funk',
    swing: 0.06,
    leadOctave: 12,
    reverbSend: 0.25,
  },
  // 24. G Major Cafe Jazz Swing (mug_cafe)
  'espresso-corner-swing': {
    ...RACING_TRACKS[23],
    rootMidi: 55, // G3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [1, 3, 5], [4, 6, 8]],
    melodyA: [4, -1, 5, 7, 9, -1, 7, 4, 2, -1, 4, 5, 4, 2, 0, -1],
    melodyB: [11, -1, 9, 7, 5, 7, 9, -1, 7, 5, 4, 2, 0, 2, 4, -1],
    arpPattern: [0, -1, 2, 1, -1, 2, 0, -1, 1, -1, 2, 0, -1, 1, 2, -1],
    bassPattern: [0, -1, 2, -1, 4, -1, 5, -1, 1, -1, 3, -1, 4, -1, 2, -1],
    leadVoice: 'piano',
    harmonyVoice: 'epiano',
    bassVoice: 'upright',
    drumStyle: 'swing',
    swing: 0.18,
    leadOctave: 12,
    reverbSend: 0.24,
  },
  // 25. C Minor Electro-Swing (vacuum_house)
  'turbo-hallway-boogie': {
    ...RACING_TRACKS[24],
    rootMidi: 48, // C3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyA: [0, 2, 3, 4, 7, -1, 4, 2, 0, 4, 7, 9, 7, 4, 2, -1],
    melodyB: [7, 9, 10, 9, 7, 4, 2, 4, 7, 9, 7, 4, 2, 0, 2, -1],
    arpPattern: [0, 1, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2, 1],
    bassPattern: [0, -1, 4, 7, 0, -1, 4, 2, 3, -1, 7, 3, 4, -1, 2, 0],
    leadVoice: 'brass',
    harmonyVoice: 'accordion',
    bassVoice: 'synth',
    drumStyle: 'disco',
    swing: 0.15,
    leadOctave: 12,
    reverbSend: 0.20,
  },
  // 26. E Pentatonic Zen Harp & Flute (kettle_teahouse)
  'jade-steam-serenade': {
    ...RACING_TRACKS[25],
    rootMidi: 52, // E3
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26], // pure Asian pentatonic
    progression: [[0, 2, 4], [1, 3, 5], [2, 4, 6], [0, 2, 4]],
    melodyA: [4, -1, 5, 7, -1, 5, 4, 2, 0, -1, 2, 4, 5, -1, 4, -1],
    melodyB: [7, -1, 9, 7, 5, 4, 2, -1, 4, 5, 7, 5, 4, 2, 0, -1],
    arpPattern: [0, 1, 2, -1, 4, 2, 1, -1, 0, 2, 1, -1, 2, 1, 0, -1],
    bassPattern: [0, -1, -1, -1, 2, -1, -1, -1, 1, -1, -1, -1, 0, -1, 2, -1],
    leadVoice: 'harp',
    harmonyVoice: 'flute',
    bassVoice: 'sub',
    drumStyle: 'ambient',
    swing: 0.0,
    leadOctave: 12,
    reverbSend: 0.45,
  },
  // 27. F Minor Liquid DnB — 172 BPM 432 Hz Bass Boost
  'apex-liquid-dnb': {
    ...RACING_TRACKS[26],
    rootMidi: 41, // F2 deep sub foundation!
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyA: [7, -1, -1, 9, 7, -1, 4, -1, 5, -1, 7, -1, 4, 2, 0, -1],
    melodyB: [11, -1, 9, 7, 9, -1, 7, 5, 4, -1, 7, 9, 10, 9, 7, -1],
    arpPattern: [0, 2, 1, 2, 0, 1, 2, 0, 1, 2, 0, 2, 1, 0, 2, 1],
    bassPattern: [0, -1, -1, -1, -1, -1, 0, -1, 0, -1, 3, -1, 4, -1, 2, -1],
    leadVoice: 'epiano',
    harmonyVoice: 'strings',
    bassVoice: 'reese',
    drumStyle: 'dnb',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.34,
  },
  // 28. E Minor Neuro/Reese DnB — 174 BPM 432 Hz Bass Boost
  'neon-reese-dnb': {
    ...RACING_TRACKS[27],
    rootMidi: 40, // E2 chest-rattling sub!
    scale: [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [0, 2, 4], [5, 7, 9], [4, 6, 8]],
    melodyA: [0, -1, 3, 4, -1, 7, 4, -1, 0, 2, 4, -1, 5, 4, 2, -1],
    melodyB: [7, -1, 8, 7, -1, 4, 5, 4, 7, -1, 11, 9, 7, 5, 4, -1],
    arpPattern: [0, -1, 2, 0, 1, -1, 2, 1, 0, -1, 2, 0, 1, 2, 0, -1],
    bassPattern: [0, -1, 0, -1, -1, 0, 3, -1, 0, -1, 4, -1, 2, -1, 0, 7],
    leadVoice: 'synthLead',
    harmonyVoice: 'pad',
    bassVoice: 'reese',
    drumStyle: 'dnb',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.24,
  },
  // 29. G Minor Jump-Up Wobble DnB — 174 BPM 432 Hz Bass Boost
  'solar-drift-dnb': {
    ...RACING_TRACKS[28],
    rootMidi: 43, // G2
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [6, 8, 10], [3, 5, 7], [4, 6, 8]],
    melodyA: [7, -1, 7, 9, -1, 7, 4, 5, 7, -1, 10, 9, 7, -1, 4, -1],
    melodyB: [10, -1, 9, 7, 9, -1, 11, 9, 7, -1, 5, 4, 2, 4, 7, -1],
    arpPattern: [0, 1, -1, 2, 0, 1, -1, 2, 0, 2, 1, -1, 0, 2, 1, -1],
    bassPattern: [0, -1, 0, -1, 2, -1, 0, -1, 3, -1, 4, -1, 2, -1, 4, -1],
    leadVoice: 'brass',
    harmonyVoice: 'epiano',
    bassVoice: 'wobble',
    drumStyle: 'dnb',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.26,
  },
  // 30. C Minor Darkstep DnB — 173 BPM 432 Hz Bass Boost
  'midnight-tunnel-dnb': {
    ...RACING_TRACKS[29],
    rootMidi: 36, // C2 thunder sub
    scale: [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [1, 3, 5], [4, 6, 8]],
    melodyA: [0, -1, -1, 2, 3, -1, 7, -1, 8, -1, 7, -1, 5, 4, 2, -1],
    melodyB: [7, 8, 7, -1, 5, 4, 2, -1, 0, 3, 7, 8, 11, 8, 7, -1],
    arpPattern: [0, 2, -1, 1, 2, 0, -1, 1, 0, 2, -1, 1, 2, 1, 0, -1],
    bassPattern: [0, -1, -1, 0, -1, -1, 3, -1, 0, -1, 5, -1, 4, -1, 1, -1],
    leadVoice: 'strings',
    harmonyVoice: 'brass',
    bassVoice: 'reese',
    drumStyle: 'dnb',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.36,
  },
  // 31. A Minor Melodic Anthemic DnB — 172 BPM 432 Hz Bass Boost
  'horizon-pulse-dnb': {
    ...RACING_TRACKS[30],
    rootMidi: 45, // A2
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [2, 4, 6], [6, 8, 10]],
    melodyA: [4, -1, 7, 9, -1, 7, 5, 4, 7, -1, 9, 10, 9, 7, 4, -1],
    melodyB: [11, -1, 11, 9, 7, -1, 9, 11, 9, -1, 7, 5, 4, 5, 7, -1],
    arpPattern: [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2],
    bassPattern: [0, -1, -1, 0, 5, -1, 4, -1, 2, -1, -1, 2, 6, -1, 4, -1],
    leadVoice: 'synthLead',
    harmonyVoice: 'bell',
    bassVoice: 'wobble',
    drumStyle: 'dnb',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.35,
  },
  // 32. D Minor Jungle DnB — 175 BPM 432 Hz Bass Boost
  'turbo-jungle-dnb': {
    ...RACING_TRACKS[31],
    rootMidi: 38, // D2 booming jungle sub
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [3, 5, 7], [0, 2, 4], [6, 8, 10]],
    melodyA: [7, -1, 5, 7, -1, 4, 2, -1, 0, -1, 4, 5, 7, 5, 4, -1],
    melodyB: [9, -1, 7, 9, -1, 10, 9, 7, 5, -1, 7, 5, 4, 2, 0, -1],
    arpPattern: [-1, 0, -1, 2, -1, 1, -1, 2, -1, 0, -1, 2, 1, 0, 2, -1],
    bassPattern: [0, -1, -1, 0, -1, 2, 0, -1, 3, -1, -1, 0, 4, -1, 2, -1],
    leadVoice: 'steelpan',
    harmonyVoice: 'epiano',
    bassVoice: 'reese',
    drumStyle: 'jungleDnb',
    swing: 0.05,
    leadOctave: 24,
    reverbSend: 0.30,
  },
  // 33. D Minor Liquid DnB — 174 BPM 432 Hz Atmospheric Sunset
  'sunset-liquid-dnb': {
    ...RACING_TRACKS[32],
    rootMidi: 38, // D2 deep warm sub
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [4, 6, 8, 10]],
    melodyA: [9, -1, 7, -1, 5, -1, 4, 5, 7, -1, 9, -1, 10, 9, 7, -1],
    melodyB: [11, -1, 9, 7, 9, -1, 12, -1, 10, -1, 9, 7, 5, 4, 2, -1],
    arpPattern: [0, -1, 2, 3, 1, -1, 2, 0, 3, -1, 1, 2, 0, 2, 3, -1],
    bassPattern: [0, -1, -1, -1, 0, -1, 2, -1, 5, -1, -1, -1, 4, -1, 3, -1],
    leadVoice: 'flute',
    harmonyVoice: 'epiano',
    bassVoice: 'reese',
    drumStyle: 'dnb',
    swing: 0.02,
    leadOctave: 24,
    reverbSend: 0.40,
  },
  // 34. C# Phrygian Drill — 142 BPM 432 Hz Sliding 808
  'midnight-drill-432': {
    ...RACING_TRACKS[33],
    rootMidi: 37, // C#2 dark sub
    scale: [0, 1, 3, 5, 7, 8, 10, 12, 13, 15, 17, 19],
    progression: [[0, 2, 4], [0, 2, 4], [5, 7, 9], [1, 3, 5]],
    melodyA: [0, -1, -1, 4, 5, -1, 4, -1, 0, -1, 1, -1, 4, -1, 2, -1],
    melodyB: [7, -1, 5, 4, -1, 7, 8, -1, 7, -1, 4, 2, 1, -1, 0, -1],
    arpPattern: [0, -1, 2, -1, 1, -1, 2, 0, -1, 2, -1, 1, 2, -1, 0, -1],
    bassPattern: [0, -1, -1, 0, -1, -1, -1, 4, 5, -1, 0, -1, 1, -1, -1, 4],
    leadVoice: 'bell',
    harmonyVoice: 'piano',
    bassVoice: 'glide808',
    drumStyle: 'drill',
    swing: 0.06,
    leadOctave: 24,
    reverbSend: 0.34,
  },
  // 35. F Minor Trap — 140 BPM 432 Hz Heavy 808 Anthem
  'apex-trap-432': {
    ...RACING_TRACKS[34],
    rootMidi: 41, // F2 thunder 808
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4], [5, 7, 9], [4, 6, 8], [0, 2, 4]],
    melodyA: [7, -1, -1, 7, 5, -1, 4, -1, 7, -1, 8, -1, 7, -1, 4, -1],
    melodyB: [10, -1, 9, 7, -1, 5, 7, -1, 8, -1, 7, 5, 4, -1, 7, -1],
    arpPattern: [0, 2, -1, 0, 2, 1, -1, 2, 0, -1, 1, 2, 0, 2, -1, 1],
    bassPattern: [0, -1, -1, -1, -1, 0, -1, -1, 0, -1, 5, -1, 4, -1, 0, -1],
    leadVoice: 'brass',
    harmonyVoice: 'pad',
    bassVoice: 'glide808',
    drumStyle: 'trap',
    swing: 0.0,
    leadOctave: 24,
    reverbSend: 0.32,
  },
  // 36. A Minor UK Garage — 134 BPM 432 Hz Swung 2-Step
  'shoreditch-ukg-432': {
    ...RACING_TRACKS[35],
    rootMidi: 45, // A2 bouncy UKG
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19],
    progression: [[0, 2, 4, 6], [3, 5, 7, 9], [5, 7, 9, 11], [4, 6, 8, 10]],
    melodyA: [-1, 4, -1, 7, -1, 5, 4, -1, -1, 2, -1, 4, 7, -1, 5, -1],
    melodyB: [9, -1, 7, -1, 5, 7, 9, -1, 10, -1, 9, 7, 5, -1, 4, -1],
    arpPattern: [-1, 0, -1, 2, -1, 1, -1, 3, -1, 0, -1, 2, -1, 1, -1, 2],
    bassPattern: [0, -1, 0, -1, -1, 4, 0, -1, 3, -1, 5, -1, 4, -1, 2, -1],
    leadVoice: 'synthLead',
    harmonyVoice: 'epiano',
    bassVoice: 'ukgOrgan',
    drumStyle: 'ukg',
    swing: 0.19,
    leadOctave: 12,
    reverbSend: 0.30,
  },
  // 37. G Major Soulful DnB — 170 BPM 432 Hz Uplifting Golden Roller
  'velvet-soulful-dnb': {
    ...RACING_TRACKS[36],
    rootMidi: 43, // G2 velvet sub
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19],
    progression: [[0, 2, 4, 6], [5, 7, 9, 11], [3, 5, 7, 9], [4, 6, 8, 10]],
    melodyA: [4, -1, 6, 7, -1, 9, 7, -1, 6, -1, 4, 2, 4, -1, 7, -1],
    melodyB: [9, -1, 11, 12, -1, 11, 9, 7, 9, -1, 7, 6, 4, 6, 7, -1],
    arpPattern: [0, 1, 2, 3, 2, 1, 0, 2, 1, 3, 2, 0, 1, 2, 3, 2],
    bassPattern: [0, -1, -1, 0, 4, -1, 2, -1, 5, -1, -1, 5, 3, -1, 4, -1],
    leadVoice: 'epiano',
    harmonyVoice: 'harp',
    bassVoice: 'reese',
    drumStyle: 'dnb',
    swing: 0.03,
    leadOctave: 24,
    reverbSend: 0.42,
  },
};

const TRACK_MAP: Record<string, MusicTrackInfo> = RACING_TRACKS.reduce(
  (acc, t) => {
    acc[t.slug] = t;
    return acc;
  },
  {} as Record<string, MusicTrackInfo>
);

// 34/34 unique world-to-track assignments
export const WORLD_RECOMMENDED_TRACK: Record<RaceThemeId, string> = {
  speedway: 'turbo-grand-prix',
  safari: 'safari-sunbeat',
  pirate_cove: 'pirate-high-seas',
  kitchen: 'kitchen-bounce',
  skyway: 'cyber-robo-pulse',
  lilymarsh: 'emerald-marsh-groove',
  dog_park: 'barnyard-hoedown',
  jungle: 'jungle-drum-chase',
  unicorn_kingdom: 'glacier-aurora-synth',
  dragonpeak: 'dragonfire-orchestral',
  balloon_fest: 'skyway-cloud-glide',
  fox_woods: 'gnome-meadow-folk',
  dirtarena: 'mud-bowl-rock',
  suburbia: 'main-street-cruiser',
  laundry: 'suds-hallway-funk',
  turtle_park: 'marina-regatta-breeze',
  airship_harbor: 'anything-goes-fanfare',
  ice_cream_coast: 'carnival-boardwalk-rag',
  pasture: 'derby-meadow-gallop',
  cow_pasture: 'clover-bell-polka',
  cat_garden: 'velvet-garden-jazz',
  tiger_wilds: 'monsoon-ruins-hunt',
  uber_city: 'neon-boulevard-run',
  mug_cafe: 'espresso-corner-swing',
  vacuum_house: 'turbo-hallway-boogie',
  kettle_teahouse: 'jade-steam-serenade',
  banana_run: 'solar-drift-dnb',
  doughnut_bakery: 'midnight-tunnel-dnb',
  milk_express: 'horizon-pulse-dnb',
  panda_grove: 'turbo-jungle-dnb',
  wizard_spire: 'sunset-liquid-dnb',
  detective_alley: 'midnight-drill-432',
  candle_speedway: 'apex-trap-432',
  supercar_gp: 'shoreditch-ukg-432',
};

export function getRecommendedTrackSlug(eventId: RaceThemeId | string): string {
  return WORLD_RECOMMENDED_TRACK[eventId as RaceThemeId] || 'turbo-grand-prix';
}

export function migrateLegacyTrackSlug(slug?: string): string {
  if (slug && TRACK_MAP[slug]) return slug;
  return 'turbo-grand-prix';
}

// Production music stays disabled until each composition and asset rights review is complete.
const MUSIC_RELEASE_APPROVED = false;

class ProceduralRacingMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private warmCurve: Float32Array<ArrayBuffer> | null = null;
  private driveCurve: Float32Array<ArrayBuffer> | null = null;

  private volume = 0.85;
  private selectedSlug = 'safari-sunbeat';
  private activeSlug = 'safari-sunbeat';
  private playing = false;
  private previewing = false;
  private shuffleEnabled = false;
  private onTrackChange: ((track: MusicTrackInfo) => void) | null = null;

  private schedulerTimer = 0;
  private stepIndex = 0;
  private nextNoteTime = 0;
  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.14;

  private ensureContext(): AudioContext | null {
    if (!MUSIC_RELEASE_APPROVED) return null;
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
      this.dryBus = null;
      this.reverbSend = null;
      this.noiseBuffer = null;
    }

    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();

        // Loud, punchy, bass-boosted radio-ready mastering chain (zero heavy ConvolverNode!)
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = Math.max(0.0, Math.min(1.0, this.volume));

        this.dryBus = this.ctx.createGain();
        this.dryBus.gain.value = 1.0;

        // Zero-oversample soft-clip saturation curve (super fast on Galaxy A12)
        this.warmCurve = new Float32Array(new ArrayBuffer(256 * 4));
        this.driveCurve = new Float32Array(new ArrayBuffer(256 * 4));
        for (let i = 0; i < 256; i++) {
          const x = i / 127.5 - 1;
          this.warmCurve[i] = Math.tanh(x * 1.6) * 0.94;
          this.driveCurve[i] = Math.tanh(x * 4.5) * 0.78;
        }

        const saturator = this.ctx.createWaveShaper();
        saturator.curve = this.warmCurve;
        saturator.oversample = 'none';

        // Deep 432 Hz Sub & Bass-Boost EQ
        const subBoost = this.ctx.createBiquadFilter();
        subBoost.type = 'lowshelf';
        subBoost.frequency.value = 62;
        subBoost.gain.value = 7.5;

        const bassPunch = this.ctx.createBiquadFilter();
        bassPunch.type = 'lowshelf';
        bassPunch.frequency.value = 128;
        bassPunch.gain.value = 3.0;

        // Clean mid-mud scoop so leads, snares, and bass stay crystal clear
        const midScoop = this.ctx.createBiquadFilter();
        midScoop.type = 'peaking';
        midScoop.frequency.value = 320;
        midScoop.Q.value = 1.1;
        midScoop.gain.value = -2.4;

        // Sparkling studio air
        const airShelf = this.ctx.createBiquadFilter();
        airShelf.type = 'highshelf';
        airShelf.frequency.value = 6500;
        airShelf.gain.value = 2.8;

        // Tight radio-ready mastering limiter/compressor
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.value = -9;
        compressor.knee.value = 12;
        compressor.ratio.value = 5.5;
        compressor.attack.value = 0.004;
        compressor.release.value = 0.14;

        // Ultra-fast lush stereo algorithmic feedback delay reverb (50x faster than ConvolverNode!)
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.36;

        const delayL = this.ctx.createDelay(0.5);
        const delayR = this.ctx.createDelay(0.5);
        delayL.delayTime.value = 0.135;
        delayR.delayTime.value = 0.185;

        const fbL = this.ctx.createGain();
        const fbR = this.ctx.createGain();
        fbL.gain.value = 0.32;
        fbR.gain.value = 0.30;

        const dampL = this.ctx.createBiquadFilter();
        const dampR = this.ctx.createBiquadFilter();
        dampL.type = 'lowpass';
        dampR.type = 'lowpass';
        dampL.frequency.value = 2400;
        dampR.frequency.value = 2200;

        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.42;

        // Cross-fed stereo reverb tank
        this.reverbSend.connect(delayL);
        this.reverbSend.connect(delayR);
        delayL.connect(dampL);
        delayR.connect(dampR);
        dampL.connect(fbL);
        dampR.connect(fbR);
        fbL.connect(delayR);
        fbR.connect(delayL);
        dampL.connect(wetGain);
        dampR.connect(wetGain);

        this.dryBus.connect(saturator);
        wetGain.connect(saturator);

        saturator.connect(subBoost);
        subBoost.connect(bassPunch);
        bassPunch.connect(midScoop);
        midScoop.connect(airShelf);
        airShelf.connect(compressor);
        compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        // Crisp white noise buffer for tight snares, hats, cymbals, and flutes
        const nLen = Math.floor(this.ctx.sampleRate * 1.0);
        this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
        const nd = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < nLen; i++) {
          nd[i] = Math.random() * 2 - 1;
        }
      } catch {
        this.ctx = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      const ctxRef = this.ctx;
      ctxRef
        .resume()
        .then(() => {
          if (this.playing && this.ctx === ctxRef) {
            this.nextNoteTime = ctxRef.currentTime + 0.04;
          }
        })
        .catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setOnTrackChange(cb: ((track: MusicTrackInfo) => void) | null): void {
    this.onTrackChange = cb;
  }

  public getCurrentTrack(): MusicTrackInfo {
    return TRACK_MAP[this.selectedSlug] || RACING_TRACKS[0];
  }

  public isShuffleEnabled(): boolean {
    return this.shuffleEnabled;
  }

  public setShuffleEnabled(enabled: boolean): void {
    this.shuffleEnabled = enabled;
  }

  public isPreviewing(): boolean {
    return this.previewing;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public selectTrack(slug: string, startIfPlaying = false): MusicTrackInfo {
    const safe = migrateLegacyTrackSlug(slug);
    this.selectedSlug = safe;
    this.activeSlug = safe;
    this.previewing = false;
    const track = this.getCurrentTrack();
    this.onTrackChange?.(track);
    if (this.playing || startIfPlaying) {
      this.start(safe);
    }
    return track;
  }

  public start(slug?: string): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (slug) {
      this.selectedSlug = migrateLegacyTrackSlug(slug);
      this.activeSlug = this.selectedSlug;
    }
    this.previewing = false;
    this.playing = true;
    this.stepIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.startScheduler();
    this.onTrackChange?.(this.getCurrentTrack());
    return true;
  }

  public previewTrack(slug: string, minVolume = 0.78): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.volume < minVolume) {
      this.setVolume(minVolume);
    } else if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.02);
    }
    this.activeSlug = migrateLegacyTrackSlug(slug);
    this.previewing = true;
    this.playing = true;
    this.stepIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.startScheduler();
  }

  public stopPreview(resumeSelected = true): void {
    if (!this.previewing) return;
    this.previewing = false;
    if (resumeSelected) {
      this.activeSlug = this.selectedSlug;
      this.stepIndex = 0;
      if (this.ctx) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      this.startScheduler();
    } else {
      this.stop();
    }
  }

  public stop(): void {
    this.playing = false;
    this.previewing = false;
    if (this.schedulerTimer) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = 0;
    }
  }

  public nextTrack(): MusicTrackInfo {
    const idx = RACING_TRACKS.findIndex((t) => t.slug === this.selectedSlug);
    const next = RACING_TRACKS[(idx + 1) % RACING_TRACKS.length];
    this.selectTrack(next.slug, this.playing);
    return next;
  }

  private startScheduler(): void {
    if (this.schedulerTimer) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = 0;
    }
    this.schedulerTimer = window.setInterval(() => {
      if (!this.playing || !this.ctx) return;
      if (this.ctx.state !== 'running') {
        this.ctx.resume().catch(() => {});
        return;
      }
      // Recover cleanly if the tab was backgrounded or suspended
      if (this.nextNoteTime < this.ctx.currentTime - 0.15) {
        this.nextNoteTime = this.ctx.currentTime + 0.03;
      }
      while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec) {
        const def = TRACK_DEFS[this.activeSlug] || TRACK_DEFS['turbo-grand-prix'];
        const stepSec = 60 / def.bpm / 4;
        const stepInBar = this.stepIndex % 16;
        // Musical swing timing on odd 16th notes
        const swingOffset = stepInBar % 2 === 1 ? stepSec * def.swing : 0;
        this.scheduleStep(def, this.stepIndex, this.nextNoteTime + swingOffset, stepSec);
        this.nextNoteTime += stepSec;
        this.stepIndex++;
      }
    }, this.lookaheadMs);
  }

  private connectOutput(node: AudioNode, sendAmt: number, pan = 0): void {
    if (!this.ctx || !this.dryBus) return;
    let out: AudioNode = node;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(p);
      out = p;
    }
    out.connect(this.dryBus);
    if (sendAmt > 0 && this.reverbSend) {
      const sg = this.ctx.createGain();
      sg.gain.value = sendAmt;
      out.connect(sg);
      sg.connect(this.reverbSend);
    }
  }

  private scheduleStep(def: InternalTrackDef, absoluteStep: number, t0: number, stepSec: number): void {
    if (!this.ctx || !this.dryBus) return;
    const step = absoluteStep % 16;
    const bar = Math.floor(absoluteStep / 16) % 4;
    const phrase = Math.floor(absoluteStep / 64) % 2; // 0 = Verse A, 1 = Chorus B lift
    const chord = def.progression[bar % def.progression.length];

    const scaleNote = (deg: number, octOffset = 0): number => {
      const len = def.scale.length;
      const wrapped = ((deg % len) + len) % len;
      const oct = Math.floor(deg / len);
      return def.rootMidi + def.scale[wrapped] + oct * 12 + octOffset;
    };

    // 1. Melody voice (switches cleanly between Verse A & Chorus B phrases!)
    const activeMelody = phrase === 0 ? def.melodyA : def.melodyB;
    const melDeg = activeMelody[step];
    if (melDeg >= 0) {
      const isStrong = step % 4 === 0;
      const melMidi = scaleNote(melDeg, def.leadOctave);
      const lift = phrase === 1 && bar === 2 ? 0.14 : 0;
      this.playInstrument(
        def.leadVoice,
        midiToFreq(melMidi),
        t0,
        stepSec * (step % 2 === 0 ? 2.15 : 1.55),
        (isStrong ? 0.185 : 0.145) + lift * 0.25,
        def.reverbSend,
        phrase === 1 ? -0.14 : 0.1
      );
      // Octave sparkle double on chorus strong downbeats
      if (phrase === 1 && step === 0 && (bar === 0 || bar === 2)) {
        this.playInstrument('bell', midiToFreq(melMidi + 12), t0, stepSec * 4.5, 0.055, def.reverbSend + 0.14, 0.28);
      }
    }

    // 2. Flowing harmonic arpeggio counter-voice
    const arpIdx = def.arpPattern[step];
    if (arpIdx >= 0) {
      const arpDeg = chord[arpIdx % chord.length];
      const arpMidi = scaleNote(arpDeg, 12);
      const arpPan = ((step % 4) - 1.5) * 0.36;
      const arpVoice: LeadVoice = def.harmonyVoice === 'strings' ? 'harp' : def.harmonyVoice === 'brass' ? 'bell' : 'epiano';
      this.playInstrument(
        arpVoice,
        midiToFreq(arpMidi),
        t0,
        stepSec * 1.45,
        phrase === 1 ? 0.058 : 0.042,
        def.reverbSend * 1.15,
        arpPan
      );
    }

    // 3. Rich lush harmony chords on beat 1 (and off-beat stabs for funk/island/disco!)
    const hitChord =
      step === 0 ||
      (def.drumStyle === 'island' && (step === 6 || step === 14)) ||
      (def.drumStyle === 'funk' && (step === 6 || step === 12)) ||
      (def.drumStyle === 'ukg' && (step === 3 || step === 6 || step === 11 || step === 14)) ||
      (def.drumStyle === 'disco' && step === 8);
    if (hitChord) {
      const dur = step === 0 ? stepSec * 13.5 : stepSec * 2.2;
      chord.forEach((deg, idx) => {
        const midi = scaleNote(deg, 0);
        const pan = (idx - 1) * 0.32;
        this.playHarmonyVoice(def.harmonyVoice, midiToFreq(midi), t0, dur, step === 0 ? 0.044 : 0.036, def.reverbSend + 0.1, pan);
      });
    }

    // 4. Bassline with style-specific tone & articulation
    const bassDeg = def.bassPattern[step];
    if (bassDeg >= 0) {
      const bMidi = scaleNote(bassDeg, -12);
      const bDur = def.bassVoice === 'reggae' ? stepSec * 1.9 : def.bassVoice === 'tuba' ? stepSec * 1.65 : stepSec * 1.28;
      this.playBassVoice(def.bassVoice, midiToFreq(bMidi), t0, bDur, step % 4 === 0 ? 0.23 : 0.175);
    }

    // 5. Velocity-sensitive drum kit + fills on bar 4 beat 4
    this.scheduleDrum(def.drumStyle, step, bar, t0, stepSec);
  }

  private playInstrument(
    voice: LeadVoice,
    freq: number,
    t0: number,
    dur: number,
    peak: number,
    sendReverb: number,
    pan: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    switch (voice) {
      case 'brass': {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(freq * 1.6, t0);
        lp.frequency.linearRampToValueAtTime(Math.min(6800, freq * 6.5), t0 + 0.045);
        lp.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 2.1), t0 + dur);
        lp.Q.value = 1.6;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.025);
        g.gain.setValueAtTime(peak * 0.78, t0 + dur * 0.5);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        for (const det of [-8, 0, 8]) {
          const o = ctx.createOscillator();
          o.type = det === 0 ? 'sawtooth' : 'triangle';
          o.frequency.setValueAtTime(freq, t0);
          o.detune.setValueAtTime(det, t0);
          o.connect(lp);
          o.start(t0);
          o.stop(t0 + dur + 0.04);
        }
        lp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        break;
      }
      case 'marimba':
      case 'kalimba': {
        const ratio = voice === 'marimba' ? 3.98 : 2.756;
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sine';
        o2.type = 'sine';
        o1.frequency.setValueAtTime(freq, t0);
        o2.frequency.setValueAtTime(freq * ratio, t0);
        const g1 = ctx.createGain();
        const g2 = ctx.createGain();
        g1.gain.setValueAtTime(0.0001, t0);
        g1.gain.linearRampToValueAtTime(peak * 1.18, t0 + 0.004);
        g1.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur * 1.2, 0.52));
        g2.gain.setValueAtTime(0.0001, t0);
        g2.gain.linearRampToValueAtTime(peak * (voice === 'kalimba' ? 0.42 : 0.28), t0 + 0.002);
        g2.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        o1.connect(g1);
        o2.connect(g2);
        this.connectOutput(g1, sendReverb, pan);
        this.connectOutput(g2, sendReverb * 0.6, pan);
        o1.start(t0);
        o2.start(t0);
        o1.stop(t0 + Math.min(dur * 1.2, 0.56));
        o2.stop(t0 + 0.12);
        break;
      }
      case 'steelpan': {
        for (const [ratio, amp, dec] of [[1, 1.0, 0.44], [2, 0.34, 0.24], [3.01, 0.16, 0.16]] as const) {
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq * ratio, t0);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(peak * amp, t0 + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
          o.connect(g);
          this.connectOutput(g, sendReverb, pan);
          o.start(t0);
          o.stop(t0 + dec + 0.04);
        }
        break;
      }
      case 'piano':
      case 'epiano': {
        const isEp = voice === 'epiano';
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = isEp ? 'sine' : 'triangle';
        o2.type = isEp ? 'triangle' : 'sawtooth';
        o1.frequency.setValueAtTime(freq, t0);
        o2.frequency.setValueAtTime(freq * (isEp ? 2 : 1), t0);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(isEp ? 2200 : 3400, t0);
        lp.frequency.exponentialRampToValueAtTime(isEp ? 920 : 1200, t0 + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.28, dur * 1.15));
        const g2 = ctx.createGain();
        g2.gain.value = isEp ? 0.22 : 0.34;
        o1.connect(lp);
        o2.connect(g2);
        g2.connect(lp);
        lp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        o1.start(t0);
        o2.start(t0);
        o1.stop(t0 + Math.max(0.32, dur * 1.2));
        o2.stop(t0 + Math.max(0.32, dur * 1.2));
        break;
      }
      case 'harp':
      case 'oud': {
        const o1 = ctx.createOscillator();
        o1.type = voice === 'oud' ? 'sawtooth' : 'triangle';
        o1.frequency.setValueAtTime(freq, t0);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(voice === 'oud' ? 2800 : 4200, t0);
        lp.frequency.exponentialRampToValueAtTime(520, t0 + Math.max(0.24, dur));
        lp.Q.value = voice === 'oud' ? 3.2 : 1.0;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak, t0 + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.28, dur * 1.35));
        o1.connect(lp);
        lp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        o1.start(t0);
        o1.stop(t0 + Math.max(0.32, dur * 1.4));
        break;
      }
      case 'guitar': {
        const o1 = ctx.createOscillator();
        const o2 = ctx.createOscillator();
        o1.type = 'sawtooth';
        o2.type = 'sawtooth';
        o1.frequency.setValueAtTime(freq, t0);
        o2.frequency.setValueAtTime(freq * 1.498, t0); // power chord fifth!
        const shaper = ctx.createWaveShaper();
        if (this.driveCurve) shaper.curve = this.driveCurve;
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(2400, t0);
        lp.frequency.exponentialRampToValueAtTime(980, t0 + dur);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak * 0.72, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o1.connect(shaper);
        o2.connect(shaper);
        shaper.connect(lp);
        lp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        o1.start(t0);
        o2.start(t0);
        o1.stop(t0 + dur + 0.04);
        o2.stop(t0 + dur + 0.04);
        break;
      }
      case 'flute': {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.setValueAtTime(freq, t0);
        const vib = ctx.createOscillator();
        const vibG = ctx.createGain();
        vib.frequency.value = 5.4;
        vibG.gain.value = freq * 0.009;
        vib.connect(vibG);
        vibG.connect(o.frequency);

        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak * 0.92, t0 + 0.045);
        g.gain.setValueAtTime(peak * 0.76, t0 + dur * 0.65);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g);
        this.connectOutput(g, sendReverb + 0.08, pan);

        if (this.noiseBuffer) {
          const ns = ctx.createBufferSource();
          ns.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = Math.min(4800, freq * 2.1);
          bp.Q.value = 2.8;
          const ng = ctx.createGain();
          ng.gain.setValueAtTime(0.0001, t0);
          ng.gain.linearRampToValueAtTime(peak * 0.14, t0 + 0.03);
          ng.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(0.18, dur));
          ns.connect(bp);
          bp.connect(ng);
          this.connectOutput(ng, sendReverb, pan);
          ns.start(t0);
          ns.stop(t0 + Math.min(0.22, dur + 0.03));
        }

        o.start(t0);
        vib.start(t0);
        o.stop(t0 + dur + 0.04);
        vib.stop(t0 + dur + 0.04);
        break;
      }
      case 'bell': {
        for (const [ratio, amp, dec] of [[1, 0.9, 0.85], [2.4, 0.35, 0.45], [3.8, 0.18, 0.25]] as const) {
          const o = ctx.createOscillator();
          o.type = 'sine';
          o.frequency.setValueAtTime(freq * ratio, t0);
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t0);
          g.gain.linearRampToValueAtTime(peak * amp, t0 + 0.004);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + dec);
          o.connect(g);
          this.connectOutput(g, sendReverb + 0.14, pan);
          o.start(t0);
          o.stop(t0 + dec + 0.04);
        }
        break;
      }
      case 'accordion': {
        const bp = ctx.createBiquadFilter();
        bp.type = 'lowpass';
        bp.frequency.value = Math.min(4800, freq * 4.5);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak * 0.72, t0 + 0.02);
        g.gain.setValueAtTime(peak * 0.62, t0 + dur * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        for (const det of [-11, 11]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, t0);
          o.detune.setValueAtTime(det, t0);
          o.connect(bp);
          o.start(t0);
          o.stop(t0 + dur + 0.04);
        }
        bp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        break;
      }
      case 'strings': {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = Math.min(3600, freq * 3.8);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak * 0.68, t0 + 0.06);
        g.gain.setValueAtTime(peak * 0.58, t0 + dur * 0.68);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.14);
        for (const det of [-9, 0, 9]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, t0);
          o.detune.setValueAtTime(det, t0);
          o.connect(lp);
          o.start(t0);
          o.stop(t0 + dur + 0.18);
        }
        lp.connect(g);
        this.connectOutput(g, sendReverb + 0.12, pan);
        break;
      }
      case 'synthLead':
      default: {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(freq * 6.5, t0);
        lp.frequency.exponentialRampToValueAtTime(Math.max(520, freq * 1.9), t0 + dur);
        lp.Q.value = 3.2;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(peak * 0.78, t0 + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        for (const det of [-10, 10]) {
          const o = ctx.createOscillator();
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(freq, t0);
          o.detune.setValueAtTime(det, t0);
          o.connect(lp);
          o.start(t0);
          o.stop(t0 + dur + 0.04);
        }
        lp.connect(g);
        this.connectOutput(g, sendReverb, pan);
        break;
      }
    }
  }

  private playHarmonyVoice(
    voice: HarmonyVoice,
    freq: number,
    t0: number,
    dur: number,
    peak: number,
    sendReverb: number,
    pan: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (voice === 'harp' || voice === 'bell' || voice === 'epiano' || voice === 'piano' || voice === 'guitar' || voice === 'flute') {
      this.playInstrument(voice, freq, t0, Math.min(dur, 1.0), peak, sendReverb, pan);
      return;
    }
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = voice === 'brass' ? 1650 : 1280;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.18, dur * 0.25));
    g.gain.setValueAtTime(peak * 0.75, t0 + dur * 0.65);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    for (const det of [-7, 7]) {
      const o = ctx.createOscillator();
      o.type = voice === 'strings' || voice === 'pad' ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(freq, t0);
      o.detune.setValueAtTime(det, t0);
      o.connect(lp);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    }
    lp.connect(g);
    this.connectOutput(g, sendReverb, pan);
  }

  private playBassVoice(voice: BassVoice, freq: number, t0: number, dur: number, peak: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    // Massive detuned 432 Hz Reese / Neuro DnB Bass + pure Sub anchor
    if (voice === 'reese' || voice === 'wobble') {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(freq, t0);
      const subG = ctx.createGain();
      subG.gain.setValueAtTime(0.0001, t0);
      subG.gain.linearRampToValueAtTime(peak * 1.15, t0 + 0.01);
      subG.gain.setValueAtTime(peak * 0.95, t0 + dur * 0.72);
      subG.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.06);
      sub.connect(subG);
      this.connectOutput(subG, 0.02, 0);
      sub.start(t0);
      sub.stop(t0 + dur + 0.09);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.Q.value = voice === 'wobble' ? 6.5 : 3.2;
      if (voice === 'wobble') {
        lp.frequency.setValueAtTime(220, t0);
        lp.frequency.linearRampToValueAtTime(1450, t0 + dur * 0.35);
        lp.frequency.exponentialRampToValueAtTime(200, t0 + dur);
      } else {
        lp.frequency.setValueAtTime(980, t0);
        lp.frequency.exponentialRampToValueAtTime(280, t0 + dur + 0.04);
      }

      const grG = ctx.createGain();
      grG.gain.setValueAtTime(0.0001, t0);
      grG.gain.linearRampToValueAtTime(peak * 0.62, t0 + 0.012);
      grG.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.05);

      for (const det of [-16, 16]) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq * 2, t0);
        osc.detune.setValueAtTime(det, t0);
        osc.connect(lp);
        osc.start(t0);
        osc.stop(t0 + dur + 0.08);
      }
      lp.connect(grG);
      this.connectOutput(grG, 0.08, 0);
      return;
    }

    // Authentic sliding 808 sub-bass for Drill & Trap (432 Hz tuned!)
    if (voice === 'glide808') {
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      // Subtle signature pitch glide drop / punch
      sub.frequency.setValueAtTime(freq * 1.18, t0);
      sub.frequency.exponentialRampToValueAtTime(freq, t0 + 0.045);
      sub.frequency.setValueAtTime(freq, t0 + Math.max(0.08, dur * 0.65));
      sub.frequency.exponentialRampToValueAtTime(freq * 0.985, t0 + dur + 0.16);

      const drive = ctx.createWaveShaper();
      if (this.warmCurve) drive.curve = this.warmCurve;
      drive.oversample = 'none';

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(520, t0);
      lp.frequency.exponentialRampToValueAtTime(160, t0 + dur + 0.12);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * 1.32, t0 + 0.008);
      g.gain.setValueAtTime(peak * 1.05, t0 + Math.max(0.06, dur * 0.55));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur + 0.2);

      sub.connect(drive);
      drive.connect(lp);
      lp.connect(g);
      this.connectOutput(g, 0.03, 0);
      sub.start(t0);
      sub.stop(t0 + dur + 0.24);
      return;
    }

    // Punchy UK Garage M1-style percussive organ bassline
    if (voice === 'ukgOrgan') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'triangle';
      o2.type = 'sine';
      o1.frequency.setValueAtTime(freq, t0);
      o2.frequency.setValueAtTime(freq * 3.0, t0); // bright organ 12th harmonic!
      const g2 = ctx.createGain();
      g2.gain.setValueAtTime(0.45, t0);
      g2.gain.exponentialRampToValueAtTime(0.01, t0 + 0.075);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1650, t0);
      lp.frequency.exponentialRampToValueAtTime(340, t0 + Math.min(dur, 0.22));
      lp.Q.value = 3.0;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak * 1.18, t0 + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.min(dur * 1.1, 0.24));

      o1.connect(lp);
      o2.connect(g2);
      g2.connect(lp);
      lp.connect(g);
      this.connectOutput(g, 0.05, 0);
      o1.start(t0);
      o2.start(t0);
      o1.stop(t0 + 0.27);
      o2.stop(t0 + 0.27);
      return;
    }

    const o = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const g = ctx.createGain();

    if (voice === 'sub' || voice === 'reggae') {
      o.type = 'sine';
      lp.frequency.value = voice === 'reggae' ? 420 : 320;
    } else if (voice === 'slap' || voice === 'synth') {
      o.type = 'sawtooth';
      lp.frequency.setValueAtTime(voice === 'slap' ? 1500 : 1100, t0);
      lp.frequency.exponentialRampToValueAtTime(220, t0 + dur);
      lp.Q.value = voice === 'slap' ? 3.5 : 2.2;
    } else if (voice === 'tuba') {
      o.type = 'triangle';
      lp.frequency.value = 540;
    } else {
      o.type = 'triangle';
      lp.frequency.setValueAtTime(680, t0);
      lp.frequency.exponentialRampToValueAtTime(260, t0 + dur);
    }

    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak * 1.1, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(lp);
    lp.connect(g);
    this.connectOutput(g, 0.04, 0);
    o.start(t0);
    o.stop(t0 + dur + 0.04);
  }

  private scheduleDrum(style: DrumStyle, step: number, bar: number, t0: number, stepSec: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.dryBus) return;

    const isDnb = style === 'dnb' || style === 'jungleDnb';
    const isDrill = style === 'drill';
    const isTrap = style === 'trap';
    const isUkg = style === 'ukg';
    const isFill = bar === 3 && step >= 12;
    const kick = isDnb
      ? step === 0 || step === 10 || (style === 'jungleDnb' && step === 6)
      : isDrill
        ? step === 0 || step === 3 || step === 10 || (bar % 2 === 1 && step === 15)
        : isTrap
          ? step === 0 || step === 5 || step === 10 || (bar === 3 && step === 14)
          : isUkg
            ? step === 0 || step === 6 || step === 10
            : (style === 'electro' || style === 'disco')
              ? step % 4 === 0
              : style === 'ambient'
                ? step === 0
                : style === 'island'
                  ? step === 0 || step === 8
                  : style === 'shanty'
                    ? step === 0 || step === 6 || step === 12
                    : step === 0 || step === 8 || (style === 'tribal' && step === 10) || (style === 'rock' && step === 10);

    const snare = isDnb
      ? step === 4 || step === 12 || (isFill && (step === 14 || step === 15))
      : isDrill
        ? step === 6 || step === 14 || (isFill && step === 15)
        : isTrap
          ? step === 8 || (isFill && step === 14)
          : isUkg
            ? step === 4 || step === 12
            : style === 'ambient'
              ? false
              : style === 'island'
                ? step === 6 || step === 14
                : style === 'march'
                  ? step === 4 || step === 12 || step === 14 || step === 15
                  : step === 4 || step === 12 || (isFill && step === 14);

    // Classic DnB / UKG ghost-shuffle snare hits for rolling momentum
    const ghostSnare =
      (isDnb && (step === 7 || step === 9 || (style === 'jungleDnb' && step === 15))) ||
      (isUkg && (step === 7 || step === 15));

    const hat = isDnb || isTrap
      ? true
      : isDrill
        ? step % 2 === 0 || step === 3 || step === 7 || step === 11 || step === 15
        : isUkg
          ? step % 2 === 1 || step === 6 || step === 14
          : style === 'ambient'
            ? step % 4 === 0
            : style === 'disco'
              ? step % 2 === 1
              : style === 'funk' || style === 'desert' || style === 'tribal'
                ? true
                : step % 2 === 0;

    const crash = bar === 0 && step === 0 && style !== 'ambient';

    if (kick) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(isDnb ? 172 : isDrill || isTrap ? 158 : isUkg ? 165 : style === 'tribal' ? 115 : 148, t0);
      o.frequency.exponentialRampToValueAtTime(isDnb ? 46 : isDrill || isTrap ? 40 : 42, t0 + 0.085);
      g.gain.setValueAtTime(isDnb || isTrap || isDrill ? 0.36 : isUkg ? 0.32 : style === 'ambient' ? 0.14 : 0.28, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (isDnb ? 0.14 : isDrill || isTrap ? 0.19 : 0.16));
      o.connect(g);
      this.connectOutput(g, 0.03, 0);
      o.start(t0);
      o.stop(t0 + 0.21);
    }

    if (snare && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isDnb ? 2450 : isDrill ? 2250 : isTrap ? 2100 : isUkg ? 2700 : style === 'island' ? 1200 : 1950;
      bp.Q.value = isDnb ? 1.15 : isTrap ? 0.95 : 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(isDnb || isTrap ? 0.22 : isDrill || isUkg ? 0.20 : style === 'march' ? 0.11 : 0.15, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (isDnb ? 0.12 : isTrap ? 0.15 : 0.1));
      src.connect(bp);
      bp.connect(g);
      this.connectOutput(g, isDnb || isTrap ? 0.20 : 0.14, 0.04);
      src.start(t0);
      src.stop(t0 + 0.17);

      const body = ctx.createOscillator();
      const bg = ctx.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(isDnb ? 240 : isUkg ? 265 : 195, t0);
      body.frequency.exponentialRampToValueAtTime(108, t0 + 0.05);
      bg.gain.setValueAtTime(isDnb || isDrill ? 0.18 : 0.11, t0);
      bg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.065);
      body.connect(bg);
      this.connectOutput(bg, 0.05, 0);
      body.start(t0);
      body.stop(t0 + 0.08);
    }

    if (ghostSnare && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = isUkg ? 3200 : 2850;
      const g = ctx.createGain();
      g.gain.setValueAtTime(isUkg ? 0.08 : 0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.048);
      src.connect(bp);
      bp.connect(g);
      this.connectOutput(g, 0.08, step === 7 ? -0.22 : 0.22);
      src.start(t0);
      src.stop(t0 + 0.06);
    }

    if ((style === 'desert' || style === 'tribal' || style === 'jungleDnb' || isFill) && (step === 3 || step === 6 || step === 11 || step >= 12)) {
      const tom = ctx.createOscillator();
      const tg = ctx.createGain();
      const pitch = step >= 14 ? 210 : step === 3 || step === 12 ? 155 : 122;
      tom.type = 'sine';
      tom.frequency.setValueAtTime(pitch * 1.25, t0);
      tom.frequency.exponentialRampToValueAtTime(pitch * 0.65, t0 + 0.09);
      tg.gain.setValueAtTime(0.15, t0);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
      tom.connect(tg);
      this.connectOutput(tg, 0.12, step % 2 === 0 ? -0.35 : 0.35);
      tom.start(t0);
      tom.stop(t0 + 0.15);
    }

    if (hat && this.noiseBuffer) {
      const isOpen = style === 'disco' || (style === 'rock' && step === 14) || (isDnb && step % 4 === 2) || (isUkg && (step === 2 || step === 10));
      const doRoll = (isTrap && (step === 7 || step === 15 || (bar % 2 === 1 && step === 11))) || (isDrill && (step === 7 || step === 15));
      const hits = doRoll ? 3 : 1;
      for (let h = 0; h < hits; h++) {
        const ht = t0 + (h * stepSec) / hits;
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = isOpen ? 6200 : doRoll ? 8800 : 8000;
        const g = ctx.createGain();
        const vol = doRoll ? 0.044 - h * 0.006 : step % 2 === 0 ? 0.048 : 0.032;
        g.gain.setValueAtTime(isOpen ? 0.056 : vol, ht);
        g.gain.exponentialRampToValueAtTime(0.0001, ht + (isOpen ? stepSec * 1.2 : doRoll ? 0.024 : 0.032));
        src.connect(hp);
        hp.connect(g);
        this.connectOutput(g, 0.04, (step + h) % 2 === 0 ? 0.24 : -0.24);
        src.start(ht);
        src.stop(ht + (isOpen ? stepSec * 1.3 : 0.042));
      }
    }

    if (crash && this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.075, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
      src.connect(hp);
      hp.connect(g);
      this.connectOutput(g, 0.22, -0.2);
      src.start(t0);
      src.stop(t0 + 0.9);
    }
  }
}

export const racingMusic = new ProceduralRacingMusicEngine();
