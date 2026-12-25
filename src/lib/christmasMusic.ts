/**
 * Studio-Grade Orchestral Web Audio Sequencer for Little Red's Big Races.
 * Uses a sample-accurate Web Audio lookahead scheduler, dedicated session mix buses
 * for click-free track switching, warm stereo early-reflection + damped hall reverb,
 * mastering compressor/limiter, and multi-voice expressive acoustic instruments.
 */

import type { RaceThemeId } from '../types/race';

type MusicMasterId =
  | 'music_deck_halls'
  | 'music_silent_night'
  | 'music_sugar_plum'
  | 'music_winter_magic'
  | 'music_wish_box'
  | 'cc0_four_loop'
  | 'cc0_lasso_lady'
  | 'cc0_peaceful_days'
  | 'cc0_head_in_the_sand'
  | 'cc0_stage_2'
  | 'cc0_doodle'
  | 'cc0_a_place_i_call_home';

const TRACK_MASTER_MAP: Record<string, MusicMasterId> = {
  'sleighbell-promenade': 'music_deck_halls',
  'starlight-carol': 'music_silent_night',
  'sugarplum-celesta': 'music_sugar_plum',
  'snowglobe-waltz': 'music_winter_magic',
  'silver-snowfall': 'music_wish_box',
  'sunlit-river-regatta': 'cc0_four_loop',
  'canyon-hoedown': 'cc0_lasso_lady',
  'harvest-orchard-groove': 'cc0_peaceful_days',
  'turbo-night-speedway': 'cc0_head_in_the_sand',
  'adventure-trail-march': 'cc0_stage_2',
  'confetti-bakery-swing': 'cc0_doodle',
  'quiet-champions-piano': 'cc0_a_place_i_call_home',
};

const EXTERNAL_MASTER_URLS: Partial<Record<MusicMasterId, string>> = {
  cc0_four_loop: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/opengameart-pauliuw/four_loop.mp3',
  cc0_lasso_lady: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/opengameart-congusbongus/lasso_lady.mp3',
  cc0_peaceful_days: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/juhani-junkala/peaceful_days.mp3',
  cc0_head_in_the_sand: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/opengameart-congusbongus/head_in_the_sand.mp3',
  cc0_stage_2: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/juhani-junkala/stage_2.mp3',
  cc0_doodle: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/opengameart-stumpystrust/doodle.mp3',
  cc0_a_place_i_call_home: 'https://raw.githubusercontent.com/S3M1TR4SH/asset-library/main/audio/music/juhani-junkala/a_place_i_call_home.mp3',
};

const musicBaseUrl = () => (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

export interface MusicTrackInfo {
  id: number;
  slug: string;
  title: string;
  category: 'Holiday' | 'Non-Holiday' | 'Playful' | 'Cozy' | 'Epic';
  isHoliday: boolean;
  feel: string;
  description: string;
  tempo: number;
  beatsPerBar: number;
  style:
    | 'waltz'
    | 'promenade'
    | 'nocturne'
    | 'musicbox'
    | 'march'
    | 'polka'
    | 'carol'
    | 'aurora'
    | 'jig'
    | 'sleighride'
    | 'fanfare'
    | 'lullaby'
    | 'regatta'
    | 'hoedown'
    | 'orchard'
    | 'speedway'
    | 'meadow'
    | 'bakery';
}

export const CHRISTMAS_TRACKS: MusicTrackInfo[] = [
  // ========== NON-HOLIDAY / EVERYDAY & ANIMAL RACES ==========
  {
    id: 0,
    slug: 'sunlit-river-regatta',
    title: 'Sunlit River Regatta',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 breezy sunny strings & plucked harp',
    description: 'Bright, splashy daytime park melody with rolling water rhythms—perfect for Duck Derby.',
    tempo: 118,
    beatsPerBar: 4,
    style: 'regatta',
  },
  {
    id: 1,
    slug: 'canyon-hoedown',
    title: 'Red-Rock Canyon Hoedown',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 lively country pluck & trot',
    description: 'Foot-stomping sunny ranch rhythm bursting with cheerful energy—built for Donkey Derby.',
    tempo: 128,
    beatsPerBar: 4,
    style: 'hoedown',
  },
  {
    id: 2,
    slug: 'harvest-orchard-groove',
    title: 'Harvest Orchard Acoustic',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '3/4 warm golden autumn breeze',
    description: 'Sunny, crisp folk melody evocative of blazing maple trees and hayrides—ideal for Turkey Trot.',
    tempo: 112,
    beatsPerBar: 3,
    style: 'orchard',
  },
  {
    id: 3,
    slug: 'turbo-night-speedway',
    title: 'Turbo Night Speedway',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 high-octane arcade brass & pulse',
    description: 'Fast, electric motorsport anthem with driving basslines and soaring lead chords—made for Race Cars.',
    tempo: 136,
    beatsPerBar: 4,
    style: 'speedway',
  },
  {
    id: 4,
    slug: 'emerald-sky-harp',
    title: 'Emerald Sky Harp',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '3/4 radiant fantasy harp & flutes',
    description: 'Joyful sunlit rainbow fanfare glittering over emerald meadows—perfect for Unicorn Cup.',
    tempo: 114,
    beatsPerBar: 3,
    style: 'meadow',
  },
  {
    id: 5,
    slug: 'confetti-bakery-swing',
    title: 'Confetti Bakery Swing',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 bubbly carnival piano bounce',
    description: 'Sweet, upbeat patisserie jazz swing bursting with bright chimes—perfect for Cupcake Cup.',
    tempo: 126,
    beatsPerBar: 4,
    style: 'bakery',
  },
  // ========== HOLIDAY & WINTER CLASSICS ==========
  {
    id: 6,
    slug: 'snowglobe-waltz',
    title: 'Snowglobe Waltz',
    category: 'Holiday',
    isHoliday: true,
    feel: '3/4 warm strings & celesta',
    description: 'Graceful swirling winter waltz with shimmering celesta and silky strings.',
    tempo: 112,
    beatsPerBar: 3,
    style: 'waltz',
  },
  {
    id: 7,
    slug: 'sleighbell-promenade',
    title: 'Sleighbell Promenade',
    category: 'Holiday',
    isHoliday: true,
    feel: '4/4 bright harp & sleigh bells',
    description: 'Cheerful village parade carried by sparkling harp arpeggios and crisp sleigh bells.',
    tempo: 110,
    beatsPerBar: 4,
    style: 'promenade',
  },
  {
    id: 8,
    slug: 'fireside-nocturne',
    title: 'Fireside Nocturne',
    category: 'Cozy',
    isHoliday: true,
    feel: '4/4 warm felt piano',
    description: 'Gentle candlelit melody on warm felt piano beside a crackling winter hearth.',
    tempo: 80,
    beatsPerBar: 4,
    style: 'nocturne',
  },
  {
    id: 9,
    slug: 'sugarplum-celesta',
    title: 'Sugarplum Celesta',
    category: 'Playful',
    isHoliday: true,
    feel: '3/4 twinkling music box',
    description: 'Playful dancing music-box chimes inspired by gingerbread bakeries and candy lanes.',
    tempo: 122,
    beatsPerBar: 3,
    style: 'musicbox',
  },
  {
    id: 10,
    slug: 'north-pole-march',
    title: 'North Pole March',
    category: 'Epic',
    isHoliday: true,
    feel: '4/4 festive grand march',
    description: 'Upbeat royal holiday fanfare built for big countdowns and photo-finish sprints.',
    tempo: 120,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 11,
    slug: 'gingerbread-polka',
    title: 'Gingerbread Polka',
    category: 'Playful',
    isHoliday: true,
    feel: '4/4 bouncy bakery swing',
    description: 'Jolly, toe-tapping holiday polka bursting with bright chimes and pizzicato bounce.',
    tempo: 128,
    beatsPerBar: 4,
    style: 'polka',
  },
  {
    id: 12,
    slug: 'starlight-carol',
    title: 'Starlight Carol',
    category: 'Holiday',
    isHoliday: true,
    feel: '3/4 cathedral bells & choir pad',
    description: 'Glowing candlelit carol blending shimmering bell chimes with rich orchestral harmony.',
    tempo: 94,
    beatsPerBar: 3,
    style: 'carol',
  },
  {
    id: 13,
    slug: 'aurora-reverie',
    title: 'Aurora Reverie',
    category: 'Cozy',
    isHoliday: true,
    feel: '4/4 crystalline northern lights',
    description: 'Dreamy shimmering arpeggios drifting under glowing emerald arctic skies.',
    tempo: 86,
    beatsPerBar: 4,
    style: 'aurora',
  },
  {
    id: 14,
    slug: 'toymaker-jig',
    title: 'Toymaker Workshop Jig',
    category: 'Playful',
    isHoliday: true,
    feel: '3/4 brisk elfin fiddle dance',
    description: 'Fast, sparkling workshop jig full of busy elves, toy drums, and joyful energy.',
    tempo: 134,
    beatsPerBar: 3,
    style: 'jig',
  },
  {
    id: 15,
    slug: 'midnight-sleighride',
    title: 'Midnight Sleighride',
    category: 'Epic',
    isHoliday: true,
    feel: '4/4 galloping snow dash',
    description: 'Exhilarating rooftop dash with brisk sleigh bells, soaring strings, and sparkling leads.',
    tempo: 132,
    beatsPerBar: 4,
    style: 'sleighride',
  },
  {
    id: 16,
    slug: 'golden-fanfare',
    title: 'Golden Finish Fanfare',
    category: 'Epic',
    isHoliday: false,
    feel: '4/4 triumphant brass & drums',
    description: 'High-energy stadium celebration theme ideal for ANY championship race and grand reveal.',
    tempo: 124,
    beatsPerBar: 4,
    style: 'fanfare',
  },
  {
    id: 17,
    slug: 'silver-snowfall',
    title: 'Silver Snowfall Lullaby',
    category: 'Cozy',
    isHoliday: true,
    feel: '3/4 delicate harp & glockenspiel',
    description: 'Peaceful twinkling snowfall melody for calm classrooms, waiting screens, and cozy play.',
    tempo: 74,
    beatsPerBar: 3,
    style: 'lullaby',
  },
  {
    id: 18,
    slug: 'arctic-fjord-march',
    title: 'Arctic Fjord Charge',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 bold arctic horns & crystal bells',
    description: 'Sweeping glacier-expedition anthem with resonant horns and icy chimes—built for Polar Bear Fjord Sprint.',
    tempo: 120,
    beatsPerBar: 4,
    style: 'fanfare',
  },
  {
    id: 19,
    slug: 'royal-nutcracker-procession',
    title: 'Royal Nutcracker Procession',
    category: 'Epic',
    isHoliday: true,
    feel: '4/4 regal brass, timpani and toy-soldier rhythm',
    description: 'A bold palace procession with stately brass, marching percussion and bright orchestral flourishes.',
    tempo: 124,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 20,
    slug: 'steamline-express',
    title: 'Steamline Express',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 driving railway pulse, strings and mechanical percussion',
    description: 'A fast, adventurous railway theme with a rolling rhythmic engine pulse and soaring strings.',
    tempo: 132,
    beatsPerBar: 4,
    style: 'speedway',
  },
  // ========== MORE EVERYDAY, ADVENTURE & RACE SOUNDTRACKS ==========
  {
    id: 21,
    slug: 'neon-arcade-rush',
    title: 'Neon Arcade Rush',
    category: 'Epic',
    isHoliday: false,
    feel: '4/4 punchy arcade pulse, bold brass and racing bass',
    description: 'A faster, punchier championship soundtrack with a bright arcade feel and a driving beat.',
    tempo: 144,
    beatsPerBar: 4,
    style: 'speedway',
  },
  {
    id: 22,
    slug: 'sunset-coastline-dash',
    title: 'Sunset Coastline Dash',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 breezy coastal strings and rolling percussion',
    description: 'Warm, uplifting seaside adventure music for sunny races and relaxed fun.',
    tempo: 116,
    beatsPerBar: 4,
    style: 'regatta',
  },
  {
    id: 23,
    slug: 'wildwood-folk-run',
    title: 'Wildwood Folk Run',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 acoustic fiddle, plucked strings and lively stomp',
    description: 'A spirited woodland folk tune with a natural, hand-played feel and an upbeat pace.',
    tempo: 126,
    beatsPerBar: 4,
    style: 'hoedown',
  },
  {
    id: 24,
    slug: 'royal-champion-theme',
    title: 'Royal Champion Theme',
    category: 'Epic',
    isHoliday: false,
    feel: '4/4 cinematic brass, strings and victory percussion',
    description: 'A bigger, more dramatic winner’s theme for finals, grand entrances and close finishes.',
    tempo: 130,
    beatsPerBar: 4,
    style: 'fanfare',
  },
  {
    id: 25,
    slug: 'sunny-fairground-frolic',
    title: 'Sunny Fairground Frolic',
    category: 'Playful',
    isHoliday: false,
    feel: '4/4 bright parade melody with bouncy orchestral rhythm',
    description: 'Cheerful fairground-style music that keeps the race light, lively and full of character.',
    tempo: 132,
    beatsPerBar: 4,
    style: 'promenade',
  },
  {
    id: 26,
    slug: 'mystic-meadow-flight',
    title: 'Mystic Meadow Flight',
    category: 'Cozy',
    isHoliday: false,
    feel: '3/4 fantasy harp, flute and graceful strings',
    description: 'A dreamy but joyful fantasy soundtrack with graceful movement and sparkling melody.',
    tempo: 108,
    beatsPerBar: 3,
    style: 'meadow',
  },
  {
    id: 27,
    slug: 'midnight-pitlane-jazz',
    title: 'Midnight Pit-Lane Jazz',
    category: 'Playful',
    isHoliday: false,
    feel: '4/4 swinging piano, warm bass and playful accents',
    description: 'A jazzy late-night race groove with a swinging piano feel and cheeky little flourishes.',
    tempo: 120,
    beatsPerBar: 4,
    style: 'bakery',
  },
  {
    id: 28,
    slug: 'quiet-champions-piano',
    title: 'Quiet Champions Piano',
    category: 'Cozy',
    isHoliday: false,
    feel: '4/4 mellow piano and soft cinematic harmony',
    description: 'A calmer, elegant piano-led option for setup screens, slower races and relaxed listening.',
    tempo: 78,
    beatsPerBar: 4,
    style: 'nocturne',
  },
  {
    id: 29,
    slug: 'adventure-trail-march',
    title: 'Adventure Trail March',
    category: 'Epic',
    isHoliday: false,
    feel: '4/4 bold adventure rhythm, brass and orchestral drive',
    description: 'A confident adventure soundtrack with a strong forward pulse for high-stakes races.',
    tempo: 128,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 30,
    slug: 'golden-hour-orchard',
    title: 'Golden Hour Orchard',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '3/4 sunny folk strings and gentle rhythmic plucks',
    description: 'A warm, melodic countryside tune with an easygoing pace and bright acoustic character.',
    tempo: 106,
    beatsPerBar: 3,
    style: 'orchard',
  },
];

export function getRecommendedTrackSlug(eventId: RaceThemeId): string {
  switch (eventId) {
    case 'nutcracker':
      return 'royal-nutcracker-procession';
    case 'train':
      return 'steamline-express';
    case 'polarbear':
      return 'arctic-fjord-march';
    case 'duck':
      return 'sunlit-river-regatta';
    case 'donkey':
      return 'canyon-hoedown';
    case 'turkey':
      return 'harvest-orchard-groove';
    case 'car':
      return 'turbo-night-speedway';
    case 'unicorn':
      return 'emerald-sky-harp';
    case 'cake':
      return 'confetti-bakery-swing';
    case 'penguin':
      return 'aurora-reverie';
    case 'market':
      return 'fireside-nocturne';
    case 'gifts':
      return 'golden-fanfare';
    case 'tree':
      return 'silver-snowfall';
    case 'gingerbread':
      return 'gingerbread-polka';
    case 'elf':
      return 'toymaker-jig';
    case 'reindeer':
      return 'midnight-sleighride';
    case 'santa':
      return 'north-pole-march';
    case 'sleigh':
      return 'sleighbell-promenade';
    case 'candy':
      return 'sugarplum-celesta';
    case 'nutcracker':
      return 'sugarplum-celesta';
    case 'caroler':
      return 'starlight-carol';
    default:
      return 'snowglobe-waltz';
  }
}

type ChordDef = { bass: number; notes: number[]; scale: number[] };

// F Major / D Minor Warm Orchestral Suite
const WALTZ_CHORDS: ChordDef[] = [
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23], scale: [349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 698.46, 880.0] },
  { bass: 110.0, notes: [174.61, 220.0, 261.63, 329.63], scale: [349.23, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 116.54, notes: [174.61, 233.08, 293.66, 349.23], scale: [349.23, 440.0, 466.16, 523.25, 587.33, 698.46, 783.99] },
  { bass: 98.0, notes: [196.0, 233.08, 293.66, 349.23], scale: [392.0, 440.0, 466.16, 523.25, 587.33, 698.46] },
  { bass: 130.81, notes: [196.0, 233.08, 261.63, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], scale: [349.23, 440.0, 523.25, 587.33, 659.25, 698.46] },
  { bass: 116.54, notes: [174.61, 233.08, 293.66, 392.0], scale: [349.23, 440.0, 466.16, 523.25, 587.33, 698.46] },
  { bass: 130.81, notes: [196.0, 261.63, 329.63, 392.0], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
];

// G Major Bright Festival Suite
const PROMENADE_CHORDS: ChordDef[] = [
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 739.99, 783.99, 880.0] },
  { bass: 130.81, notes: [196.0, 261.63, 329.63, 392.0], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 123.47, notes: [196.0, 246.94, 293.66, 369.99], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 739.99] },
  { bass: 110.0, notes: [196.0, 220.0, 261.63, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 369.99], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 739.99] },
  { bass: 164.81, notes: [196.0, 246.94, 293.66, 329.63], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99] },
  { bass: 130.81, notes: [196.0, 261.63, 293.66, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 293.66, 369.99, 440.0], scale: [440.0, 493.88, 587.33, 659.25, 739.99, 880.0] },
];

// D Major Warm Fireside Suite
const NOCTURNE_CHORDS: ChordDef[] = [
  { bass: 73.42, notes: [146.83, 185.0, 220.0, 277.18], scale: [293.66, 329.63, 369.99, 440.0, 493.88, 554.37, 587.33, 659.25] },
  { bass: 92.5, notes: [146.83, 185.0, 220.0, 293.66], scale: [293.66, 369.99, 440.0, 493.88, 587.33, 659.25] },
  { bass: 98.0, notes: [146.83, 196.0, 246.94, 293.66], scale: [293.66, 369.99, 392.0, 493.88, 587.33, 659.25] },
  { bass: 110.0, notes: [164.81, 196.0, 220.0, 277.18], scale: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25] },
  { bass: 123.47, notes: [185.0, 220.0, 246.94, 293.66], scale: [293.66, 369.99, 440.0, 493.88, 587.33, 659.25] },
  { bass: 98.0, notes: [146.83, 196.0, 246.94, 329.63], scale: [293.66, 329.63, 392.0, 493.88, 587.33] },
  { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66], scale: [329.63, 369.99, 392.0, 493.88, 587.33] },
  { bass: 110.0, notes: [164.81, 220.0, 277.18, 329.63], scale: [329.63, 369.99, 440.0, 554.37, 659.25] },
];

// C Major Crisp Sparkling Suite
const C_BRIGHT_CHORDS: ChordDef[] = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], scale: [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5] },
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0], scale: [523.25, 587.33, 659.25, 783.99, 880.0, 987.77] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], scale: [523.25, 587.33, 659.25, 698.46, 880.0] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0], scale: [493.88, 587.33, 659.25, 783.99, 880.0] },
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 523.25], scale: [523.25, 659.25, 783.99, 880.0, 1046.5] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], scale: [523.25, 587.33, 659.25, 783.99, 880.0] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23], scale: [523.25, 587.33, 698.46, 783.99, 880.0] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 349.23], scale: [493.88, 587.33, 698.46, 783.99, 987.77] },
];

// E Major Ethereal Aurora / Fantasy Suite
const E_MYSTIC_CHORDS: ChordDef[] = [
  { bass: 82.41, notes: [164.81, 207.65, 246.94, 311.13], scale: [329.63, 415.3, 493.88, 554.37, 622.25, 659.25, 739.99] },
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 415.3], scale: [329.63, 415.3, 493.88, 554.37, 659.25, 739.99] },
  { bass: 123.47, notes: [246.94, 293.66, 369.99, 440.0], scale: [369.99, 440.0, 493.88, 587.33, 659.25, 739.99] },
  { bass: 92.5, notes: [185.0, 220.0, 277.18, 369.99], scale: [369.99, 440.0, 493.88, 554.37, 659.25] },
  { bass: 110.0, notes: [220.0, 277.18, 329.63, 415.3], scale: [329.63, 415.3, 493.88, 554.37, 659.25, 739.99] },
  { bass: 82.41, notes: [164.81, 196.0, 246.94, 329.63], scale: [329.63, 392.0, 493.88, 587.33, 659.25] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 369.99], scale: [392.0, 440.0, 493.88, 587.33, 739.99] },
  { bass: 123.47, notes: [246.94, 311.13, 369.99, 493.88], scale: [369.99, 493.88, 554.37, 622.25, 739.99] },
];

// Bb Major Grand Championship Suite
const BB_EPIC_CHORDS: ChordDef[] = [
  { bass: 116.54, notes: [233.08, 293.66, 349.23, 440.0], scale: [466.16, 523.25, 587.33, 698.46, 783.99, 880.0, 932.33] },
  { bass: 77.78, notes: [155.56, 233.08, 293.66, 392.0], scale: [466.16, 523.25, 587.33, 698.46, 783.99, 932.33] },
  { bass: 87.31, notes: [174.61, 233.08, 261.63, 349.23], scale: [466.16, 523.25, 587.33, 698.46, 783.99, 880.0] },
  { bass: 98.0, notes: [196.0, 233.08, 293.66, 349.23], scale: [466.16, 523.25, 587.33, 698.46, 783.99] },
  { bass: 77.78, notes: [155.56, 196.0, 233.08, 349.23], scale: [466.16, 523.25, 587.33, 698.46, 783.99] },
  { bass: 130.81, notes: [196.0, 233.08, 293.66, 349.23], scale: [466.16, 523.25, 587.33, 698.46, 783.99] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23], scale: [440.0, 466.16, 523.25, 587.33, 698.46, 880.0] },
  { bass: 116.54, notes: [233.08, 293.66, 349.23, 466.16], scale: [466.16, 523.25, 587.33, 698.46, 783.99, 932.33] },
];

const SUITES: Record<MusicTrackInfo['style'], ChordDef[]> = {
  waltz: WALTZ_CHORDS,
  promenade: PROMENADE_CHORDS,
  nocturne: NOCTURNE_CHORDS,
  musicbox: C_BRIGHT_CHORDS,
  march: BB_EPIC_CHORDS,
  polka: C_BRIGHT_CHORDS,
  carol: WALTZ_CHORDS,
  aurora: E_MYSTIC_CHORDS,
  jig: PROMENADE_CHORDS,
  sleighride: BB_EPIC_CHORDS,
  fanfare: BB_EPIC_CHORDS,
  lullaby: NOCTURNE_CHORDS,
  regatta: C_BRIGHT_CHORDS,
  hoedown: PROMENADE_CHORDS,
  orchard: WALTZ_CHORDS,
  speedway: BB_EPIC_CHORDS,
  meadow: E_MYSTIC_CHORDS,
  bakery: C_BRIGHT_CHORDS,
};

// Curated 8-bar melodic contours (scale indices, -1 = rest) for clean lyrical phrasing
const MELODY_PHRASES: Record<MusicTrackInfo['style'], number[][]> = {
  waltz: [
    [2, 4, 3, -1, 4, 5, 4, -1, 3, 2, 1, 2],
    [4, 6, 5, -1, 3, 4, 2, -1, 1, 2, 0, -1],
  ],
  promenade: [
    [0, 2, 4, 2, 5, 4, 2, 0, 2, 3, 4, 5],
    [4, 3, 2, 0, 1, 2, 4, 2, 5, 4, 2, 1],
  ],
  nocturne: [
    [4, -1, 2, 3, 4, -1, 5, 4, 2, -1, 1, 0],
    [2, -1, 4, 5, 4, -1, 2, 1, 0, -1, 2, -1],
  ],
  musicbox: [
    [4, 5, 4, 2, 4, 6, 5, 3, 2, 4, 3, 1],
    [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, -1],
  ],
  march: [
    [0, 0, 2, 4, 5, 4, 2, 0, 4, 5, 6, 4],
    [2, 4, 5, 4, 2, 1, 0, 2, 4, 2, 0, -1],
  ],
  polka: [
    [0, 2, 4, 2, 5, 4, 3, 2, 1, 3, 2, 0],
    [4, 5, 4, 2, 0, 2, 4, 5, 6, 4, 2, 0],
  ],
  carol: [
    [2, 3, 4, -1, 5, 4, 2, -1, 1, 2, 0, -1],
    [4, 5, 6, -1, 5, 4, 3, -1, 2, 1, 0, -1],
  ],
  aurora: [
    [4, -1, 5, 4, 2, -1, 0, 2, 4, -1, 6, 4],
    [2, -1, 4, 5, 6, -1, 4, 2, 1, -1, 0, -1],
  ],
  jig: [
    [0, 2, 4, 5, 4, 2, 3, 5, 4, 2, 1, 0],
    [4, 5, 6, 4, 2, 4, 3, 2, 1, 2, 4, 0],
  ],
  sleighride: [
    [4, 4, 5, 4, 2, 0, 2, 4, 5, 6, 5, 4],
    [2, 4, 5, 6, 4, 2, 0, 2, 4, 2, 1, 0],
  ],
  fanfare: [
    [0, 2, 4, 4, 6, 5, 4, 2, 4, 5, 6, 4],
    [4, 6, 5, 4, 2, 4, 5, 2, 4, 2, 0, -1],
  ],
  lullaby: [
    [4, -1, 2, -1, 0, 2, 4, -1, 3, 2, 0, -1],
    [2, -1, 4, -1, 5, 4, 2, -1, 1, 0, -1, -1],
  ],
  regatta: [
    [0, 2, 4, 5, 4, 2, 1, 2, 4, 5, 4, 2],
    [2, 4, 5, 6, 5, 4, 2, 0, 1, 2, 4, -1],
  ],
  hoedown: [
    [0, 2, 4, 2, 0, 2, 4, 5, 4, 2, 1, 0],
    [4, 2, 4, 5, 6, 4, 2, 4, 2, 1, 0, 2],
  ],
  orchard: [
    [0, 2, 4, -1, 5, 4, 2, -1, 3, 2, 1, 0],
    [2, 4, 5, -1, 4, 2, 1, -1, 0, 2, 0, -1],
  ],
  speedway: [
    [0, 2, 4, 4, 5, 4, 2, 4, 6, 5, 4, 2],
    [4, 5, 6, 4, 2, 4, 5, 4, 2, 0, 2, 4],
  ],
  meadow: [
    [2, 4, 5, -1, 6, 4, 2, -1, 0, 2, 4, -1],
    [4, 5, 6, -1, 4, 2, 1, -1, 2, 4, 0, -1],
  ],
  bakery: [
    [0, 2, 4, 5, 4, 2, 3, 4, 2, 1, 0, 2],
    [4, 5, 4, 3, 2, 4, 5, 6, 4, 2, 1, 0],
  ],
};

interface SessionBus {
  gain: GainNode;
  dry: GainNode;
  wet: GainNode;
  strings: BiquadFilterNode;
  disposed: boolean;
}

class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private reverbNode: ConvolverNode | null = null;
  private reverbTone: BiquadFilterNode | null = null;
  private activeBus: SessionBus | null = null;
  private softBrushBuffer: AudioBuffer | null = null;

  private masterBufferCache = new Map<MusicMasterId, AudioBuffer>();
  private masterInflight = new Map<MusicMasterId, Promise<AudioBuffer | null>>();
  private activeBufferSource: AudioBufferSourceNode | null = null;
  private activeBufferRotateTimer = 0;

  private schedulerTimer = 0;
  private nextStepTime = 0;
  private stepIndex = 0;
  private selectedIndex = 0;
  private activeIndex = 0;
  private volume = 0.78;
  private playing = false;
  private previewing = false;
  private sessionSeq = 0;
  private onTrackChange?: (info: MusicTrackInfo) => void;

  public setOnTrackChange(cb: (info: MusicTrackInfo) => void): void {
    this.onTrackChange = cb;
  }

  private resolveIndex(trackIdOrSlug?: number | string): number {
    if (typeof trackIdOrSlug === 'number' && Number.isFinite(trackIdOrSlug)) {
      return ((Math.round(trackIdOrSlug) % CHRISTMAS_TRACKS.length) + CHRISTMAS_TRACKS.length) % CHRISTMAS_TRACKS.length;
    }
    if (typeof trackIdOrSlug === 'string') {
      const idx = CHRISTMAS_TRACKS.findIndex((t) => t.slug === trackIdOrSlug);
      if (idx >= 0) return idx;
    }
    return this.selectedIndex;
  }

  public getCurrentTrack(): MusicTrackInfo {
    return CHRISTMAS_TRACKS[this.activeIndex];
  }

  public getSelectedTrack(): MusicTrackInfo {
    return CHRISTMAS_TRACKS[this.selectedIndex];
  }

  public getSelectedSlug(): string {
    return CHRISTMAS_TRACKS[this.selectedIndex].slug;
  }

  public getPlayingSlug(): string | null {
    return this.playing ? CHRISTMAS_TRACKS[this.activeIndex].slug : null;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public isPreviewing(): boolean {
    return this.previewing;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && this.playing && !this.previewing) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.86), this.ctx.currentTime, 0.06);
    }
  }

  /**
   * Builds a silky, non-grainy stereo concert-hall impulse response using smooth pink-damped
   * noise, pre-delay, and early reflection taps so there is zero white-noise fizz.
   */
  private createHallReverb(ctx: AudioContext): ConvolverNode {
    const duration = 1.9;
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    const preDelaySamples = Math.floor(rate * 0.018);

    const earlyTaps = [
      { t: 0.012, gL: 0.34, gR: 0.18 },
      { t: 0.023, gL: 0.16, gR: 0.31 },
      { t: 0.037, gL: 0.24, gR: 0.21 },
      { t: 0.054, gL: 0.15, gR: 0.19 },
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (const tap of earlyTaps) {
        const idx = Math.floor(tap.t * rate);
        if (idx < length) {
          data[idx] += ch === 0 ? tap.gL : tap.gR;
        }
      }

      // Smooth pink-filtered tail for lush acoustic warmth
      let lp1 = 0;
      let lp2 = 0;
      for (let i = preDelaySamples; i < length; i++) {
        const tNorm = (i - preDelaySamples) / (length - preDelaySamples);
        const env = Math.pow(1 - tNorm, 2.75) * Math.min(1, (i - preDelaySamples) / (rate * 0.03));
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency damping as hall tail decays
        const cutoff = 0.26 - 0.18 * tNorm;
        lp1 += (white - lp1) * cutoff;
        lp2 += (lp1 - lp2) * (cutoff * 0.85);
        data[i] += lp2 * env * 0.52;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private ensureAudio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -16;
      this.compressor.knee.value = 18;
      this.compressor.ratio.value = 3.2;
      this.compressor.attack.value = 0.008;
      this.compressor.release.value = 0.24;

      // Subtle high-frequency velvet shelf keeping celesta, chimes & strings airy
      const warmthTilt = this.ctx.createBiquadFilter();
      warmthTilt.type = 'lowpass';
      warmthTilt.frequency.value = 11200;
      warmthTilt.Q.value = 0.5;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;

      this.compressor.connect(warmthTilt);
      warmthTilt.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.reverbNode = this.createHallReverb(this.ctx);
      this.reverbTone = this.ctx.createBiquadFilter();
      this.reverbTone.type = 'lowpass';
      this.reverbTone.frequency.value = 3100;
      this.reverbTone.Q.value = 0.5;
      this.reverbNode.connect(this.reverbTone);
      this.reverbTone.connect(this.compressor);

      // Soft pink-tinted percussion brush buffer (filtered, no raw static)
      const nLen = Math.floor(this.ctx.sampleRate * 0.22);
      this.softBrushBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const d = this.softBrushBuffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < nLen; i++) {
        const w = Math.random() * 2 - 1;
        prev = prev * 0.55 + w * 0.45;
        d[i] = prev;
      }
    }
    return this.ctx;
  }

  private async loadMasterBuffer(id: MusicMasterId): Promise<AudioBuffer | null> {
    const cached = this.masterBufferCache.get(id);
    if (cached) return cached;
    const inflight = this.masterInflight.get(id);
    if (inflight) return inflight;
    if (!this.ctx || typeof fetch !== 'function') return null;

    const ctx = this.ctx;
    const p = (async () => {
      try {
        const res = await fetch(EXTERNAL_MASTER_URLS[id] ?? `${musicBaseUrl()}assets/audio/${id}.mp3`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        this.masterBufferCache.set(id, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.masterInflight.delete(id);
      }
    })();
    this.masterInflight.set(id, p);
    return p;
  }

  private retireActiveBus(): void {
    if (this.activeBufferRotateTimer) {
      window.clearTimeout(this.activeBufferRotateTimer);
      this.activeBufferRotateTimer = 0;
    }
    if (this.activeBufferSource) {
      const oldSrc = this.activeBufferSource;
      this.activeBufferSource = null;
      window.setTimeout(() => {
        try {
          oldSrc.stop();
          oldSrc.disconnect();
        } catch {
          // ignore
        }
      }, 95);
    }

    if (!this.activeBus || !this.ctx) return;
    const oldBus = this.activeBus;
    this.activeBus = null;
    oldBus.disposed = true;
    const now = this.ctx.currentTime;
    try {
      oldBus.gain.gain.cancelScheduledValues(now);
      oldBus.gain.gain.setValueAtTime(oldBus.gain.gain.value, now);
      oldBus.gain.gain.linearRampToValueAtTime(0.0001, now + 0.055);
    } catch {
      // Ignore context state issues
    }
    window.setTimeout(() => {
      try {
        oldBus.strings.disconnect();
        oldBus.dry.disconnect();
        oldBus.wet.disconnect();
        oldBus.gain.disconnect();
      } catch {
        // Ignore already disconnected nodes
      }
    }, 110);
  }

  private createSessionBus(): SessionBus | null {
    if (!this.ctx || !this.compressor || !this.reverbNode) return null;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(1.0, this.ctx.currentTime + 0.04);

    const dry = this.ctx.createGain();
    dry.gain.value = 0.88;
    dry.connect(gain);

    const wet = this.ctx.createGain();
    wet.gain.value = 0.28;
    wet.connect(this.reverbNode);

    const strings = this.ctx.createBiquadFilter();
    strings.type = 'lowpass';
    strings.frequency.value = 1450;
    strings.Q.value = 0.55;
    strings.connect(dry);
    strings.connect(wet);

    gain.connect(this.compressor);
    return { gain, dry, wet, strings, disposed: false };
  }

  private startPlayback(idx: number, isPreview: boolean): boolean {
    const ctx = this.ensureAudio();
    if (!ctx || !this.masterGain) return false;

    this.retireActiveBus();
    if (this.schedulerTimer) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = 0;
    }

    const seq = ++this.sessionSeq;
    this.activeIndex = idx;
    this.playing = true;
    this.previewing = isPreview;
    this.stepIndex = 0;

    const targetGain = isPreview ? Math.max(0.54, this.volume) * 0.9 : Math.max(0.06, this.volume) * 0.86;
    const info = CHRISTMAS_TRACKS[idx];
    const masterId = TRACK_MASTER_MAP[info.slug];

    const launch = () => {
      if (!this.playing || this.sessionSeq !== seq || !this.ctx || !this.masterGain) return;
      const bus = this.createSessionBus();
      this.activeBus = bus;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(targetGain, now, 0.05);

      const startMasterBuffer = (buf: AudioBuffer) => {
        if (!this.playing || this.sessionSeq !== seq || !this.ctx || !bus || bus.disposed) return;
        // Stop lookahead synth if switching cleanly into recorded studio master
        if (this.schedulerTimer) {
          window.clearInterval(this.schedulerTimer);
          this.schedulerTimer = 0;
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const mGain = this.ctx.createGain();
        const tNow = this.ctx.currentTime;
        // Clean master playback: bypass the synth/reverb/compressor chain so
        // recorded music stays clear and doesn't acquire a fuzzy, overloaded tone.
        mGain.gain.setValueAtTime(0.0001, tNow);
        mGain.gain.linearRampToValueAtTime(0.78, tNow + 0.12);
        src.connect(mGain);
        mGain.connect(this.masterGain!);
        src.start(tNow);
        this.activeBufferSource = src;

        // Keep the selected master playing continuously. Automatically rotating
        // tracks on a short timer interrupted playback and caused audible gaps.

      };

      const startSynthFallback = () => {
        if (!this.playing || this.sessionSeq !== seq || !this.ctx || !bus || bus.disposed) return;
        this.nextStepTime = this.ctx.currentTime + 0.05;
        this.runLookaheadScheduler();
        this.schedulerTimer = window.setInterval(() => this.runLookaheadScheduler(), 25);
      };

      const cachedMaster = masterId ? this.masterBufferCache.get(masterId) : undefined;
      if (cachedMaster) {
        startMasterBuffer(cachedMaster);
      } else if (masterId) {
        // Start the bundled soundtrack after its fetch/decode completes.
        // Previously this promise was discarded, so the selected MP3 never played.
        void this.loadMasterBuffer(masterId).then((buf) => {
          if (!this.playing || this.sessionSeq !== seq || !this.ctx || !bus || bus.disposed) return;
          if (buf) startMasterBuffer(buf);
          else startSynthFallback();
        });
      } else {
        startSynthFallback();
      }

      this.onTrackChange?.(this.getCurrentTrack());
    };

    // Mobile browsers may suspend Web Audio after tab switches or screen lock.
    // Resume from the initiating tap and launch only when the context is running.
    if (ctx.state === 'suspended') {
      void ctx.resume().then(() => {
        if (ctx.state === 'running') launch();
      }).catch(() => {
        this.playing = false;
      });
    } else {
      launch();
    }
    return true;
  }

  public start(trackIdOrSlug?: number | string): boolean {
    if (trackIdOrSlug !== undefined) {
      this.selectedIndex = this.resolveIndex(trackIdOrSlug);
    }
    return this.startPlayback(this.selectedIndex, false);
  }

  public previewTrack(trackIdOrSlug: number | string): boolean {
    const idx = this.resolveIndex(trackIdOrSlug);
    return this.startPlayback(idx, true);
  }

  public stopPreview(resumeSelectedIfOn = false): void {
    if (!this.previewing) return;
    this.previewing = false;
    if (resumeSelectedIfOn) {
      this.start(this.selectedIndex);
    } else {
      this.stop();
    }
  }

  public selectTrack(trackIdOrSlug: number | string, startIfPlaying = true): MusicTrackInfo {
    this.selectedIndex = this.resolveIndex(trackIdOrSlug);
    this.activeIndex = this.selectedIndex;
    this.previewing = false;
    this.stepIndex = 0;
    if (startIfPlaying && this.playing) {
      this.startPlayback(this.selectedIndex, false);
    }
    const info = this.getSelectedTrack();
    this.onTrackChange?.(info);
    return info;
  }

  public nextTrack(): MusicTrackInfo {
    this.selectedIndex = (this.selectedIndex + 1) % CHRISTMAS_TRACKS.length;
    this.activeIndex = this.selectedIndex;
    this.previewing = false;
    this.stepIndex = 0;
    if (this.playing) {
      this.startPlayback(this.selectedIndex, false);
    }
    const info = this.getCurrentTrack();
    this.onTrackChange?.(info);
    return info;
  }

  public stop(): void {
    this.playing = false;
    this.previewing = false;
    this.sessionSeq++;
    if (this.schedulerTimer) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = 0;
    }
    this.retireActiveBus();
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.08);
    }
  }

  private connectStereo(node: AudioNode, bus: SessionBus, pan = 0, wetAmt = 1): void {
    if (!this.ctx || bus.disposed) return;
    if (typeof this.ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.01) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.8, Math.min(0.8, pan));
      node.connect(panner);
      panner.connect(bus.dry);
      if (wetAmt > 0) panner.connect(bus.wet);
    } else {
      node.connect(bus.dry);
      if (wetAmt > 0) node.connect(bus.wet);
    }
  }

  /**
   * Lush detuned orchestral string ensemble with warm bow envelope.
   */
  private playStringNote(bus: SessionBus, freq: number, at: number, dur: number, peak: number, pan = 0): void {
    if (!this.ctx || bus.disposed) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, at);
    osc2.frequency.setValueAtTime(freq, at);
    osc1.detune.setValueAtTime(-5.5, at);
    osc2.detune.setValueAtTime(5.5, at);

    const osc1Gain = this.ctx.createGain();
    osc1Gain.gain.value = 0.28; // blend softened saw into warm triangle core

    const attack = Math.min(0.28, dur * 0.24);
    const release = Math.min(0.45, dur * 0.35);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setValueAtTime(peak * 0.88, Math.max(at + attack, at + dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.18);

    osc1.connect(osc1Gain);
    osc1Gain.connect(g);
    osc2.connect(g);

    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.65, Math.min(0.65, pan));
      g.connect(panner);
      panner.connect(bus.strings);
    } else {
      g.connect(bus.strings);
    }

    osc1.start(at);
    osc2.start(at);
    osc1.stop(at + dur + 0.24);
    osc2.stop(at + dur + 0.24);
  }

  /**
   * Mellow rounded orchestral horn/brass without harsh buzzing saw transients.
   */
  private playBrassHorn(bus: SessionBus, freq: number, at: number, dur: number, peak: number, pan = 0): void {
    if (!this.ctx || bus.disposed) return;
    const tri = this.ctx.createOscillator();
    const saw = this.ctx.createOscillator();
    const sawMix = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    tri.type = 'triangle';
    saw.type = 'sawtooth';
    tri.frequency.setValueAtTime(freq, at);
    saw.frequency.setValueAtTime(freq, at);
    saw.detune.setValueAtTime(3.5, at);
    sawMix.gain.value = 0.38;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, at);
    lp.frequency.exponentialRampToValueAtTime(1450, at + 0.09);
    lp.frequency.exponentialRampToValueAtTime(680, at + dur);
    lp.Q.value = 0.8;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.055);
    g.gain.setValueAtTime(peak * 0.84, Math.max(at + 0.06, at + dur * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.14);

    tri.connect(lp);
    saw.connect(sawMix);
    sawMix.connect(lp);
    lp.connect(g);
    this.connectStereo(g, bus, pan, 1);

    tri.start(at);
    saw.start(at);
    tri.stop(at + dur + 0.18);
    saw.stop(at + dur + 0.18);
  }

  /**
   * Warm concert felt piano / harp pluck with hammer warmth and pitch-mapped stereo spread.
   */
  private playFeltPiano(bus: SessionBus, freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const hGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    harm.frequency.setValueAtTime(freq * 2, at);
    hGain.gain.value = 0.18;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2100, at);
    lp.frequency.exponentialRampToValueAtTime(540, at + Math.max(0.2, dur));
    lp.Q.value = 0.55;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.24);

    const pan = Math.max(-0.45, Math.min(0.45, (freq - 320) / 520));
    osc.connect(lp);
    harm.connect(hGain);
    hGain.connect(lp);
    lp.connect(g);
    this.connectStereo(g, bus, pan, 1);

    osc.start(at);
    harm.start(at);
    osc.stop(at + dur + 0.28);
    harm.stop(at + dur + 0.28);
  }

  /**
   * Pure velvet celesta / glockenspiel without harsh inharmonic ringing.
   */
  private playCelesta(bus: SessionBus, freq: number, at: number, peak: number, bright = false): void {
    if (!this.ctx || bus.disposed) return;
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    over.frequency.setValueAtTime(freq * (bright ? 2.0 : 2.0), at);

    oGain.gain.setValueAtTime(bright ? 0.16 : 0.11, at);
    oGain.gain.exponentialRampToValueAtTime(0.0005, at + 0.32);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.05);

    const pan = Math.max(-0.35, Math.min(0.35, (freq - 580) / 700));
    osc.connect(g);
    over.connect(oGain);
    oGain.connect(g);
    this.connectStereo(g, bus, pan, 1);

    osc.start(at);
    over.start(at);
    osc.stop(at + 1.12);
    over.stop(at + 0.38);
  }

  /**
   * Tuned metallic sleigh-bell jingle + soft silk brush (zero harsh white-noise pops).
   */
  private playSoftSleighShake(bus: SessionBus, at: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const bells = [2637, 3136, 3951];
    bells.forEach((hz, i) => {
      const t = at + i * 0.008;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * 0.24, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      this.connectStereo(g, bus, (i - 1) * 0.22, 0.7);
      osc.start(t);
      osc.stop(t + 0.18);
    });

    if (this.softBrushBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.softBrushBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 4600;
      bp.Q.value = 1.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak * 0.36, at + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
      src.connect(bp);
      bp.connect(g);
      this.connectStereo(g, bus, 0.15, 0.5);
      src.start(at);
      src.stop(at + 0.13);
    }
  }

  /**
   * Warm acoustic bass with soft harmonic body.
   */
  private playBass(bus: SessionBus, freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const sub = this.ctx.createOscillator();
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    sub.type = 'sine';
    body.type = 'triangle';
    sub.frequency.setValueAtTime(freq, at);
    body.frequency.setValueAtTime(freq * 2, at);
    bGain.gain.value = 0.22;

    lp.type = 'lowpass';
    lp.frequency.value = 380;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.022);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.05);

    sub.connect(g);
    body.connect(bGain);
    bGain.connect(lp);
    lp.connect(g);
    g.connect(bus.dry);

    sub.start(at);
    body.start(at);
    sub.stop(at + dur + 0.09);
    body.stop(at + dur + 0.09);
  }

  /**
   * Warm orchestral flute voice with soft breath onset for expressive counter-melodies.
   */
  private playFluteNote(bus: SessionBus, freq: number, at: number, dur: number, peak: number, pan = 0): void {
    if (!this.ctx || bus.disposed) return;
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    over.type = 'triangle';
    osc.frequency.setValueAtTime(freq, at);
    over.frequency.setValueAtTime(freq * 2, at);
    oGain.gain.value = 0.09;

    const attack = Math.min(0.09, dur * 0.3);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.14);

    osc.connect(g);
    over.connect(oGain);
    oGain.connect(g);
    this.connectStereo(g, bus, pan, 0.9);
    osc.start(at);
    over.start(at);
    osc.stop(at + dur + 0.18);
    over.stop(at + dur + 0.18);
  }

  /**
   * Tuned orchestral kettledrum / timpani punch for marches, Nutcracker, and fanfares.
   */
  private playTimpani(bus: SessionBus, freq: number, at: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.15, at);
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.06);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.42);
    osc.connect(g);
    this.connectStereo(g, bus, -0.22, 0.65);
    osc.start(at);
    osc.stop(at + 0.46);
  }

  private runLookaheadScheduler(): void {
    if (!this.playing || !this.ctx || !this.activeBus || this.activeBus.disposed) return;
    const info = CHRISTMAS_TRACKS[this.activeIndex];
    const beat = 60 / info.tempo;
    const stepsPerBar = info.beatsPerBar === 3 ? 6 : 8;
    const stepDur = (beat * info.beatsPerBar) / stepsPerBar;

    if (this.nextStepTime < this.ctx.currentTime - 0.75) {
      // Recover from background-tab throttling without trying to replay missed notes.
      this.nextStepTime = this.ctx.currentTime + 0.06;
    }

    // Keep a generous sample-accurate queue ahead of the JS timer. Phones can
    // briefly throttle timers during rendering, touch input, or power saving;
    // scheduling 1.25 seconds ahead prevents those stalls becoming audible gaps.
    // Never auto-change songs during playback: the selected score continues
    // indefinitely until the user explicitly stops or chooses another track.
    const scheduleAheadTime = 1.25;
    while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
      const bar = Math.floor(this.stepIndex / stepsPerBar);
      const stepInBar = this.stepIndex % stepsPerBar;
      this.scheduleSubBeat(bar, stepInBar, stepsPerBar, beat, stepDur, this.nextStepTime);
      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  private scheduleSubBeat(
    bar: number,
    stepInBar: number,
    stepsPerBar: number,
    beat: number,
    stepDur: number,
    at: number
  ): void {
    const bus = this.activeBus;
    if (!bus || bus.disposed) return;

    const info = CHRISTMAS_TRACKS[this.activeIndex];
    const suite = SUITES[info.style];
    const section = Math.floor(bar / 8) % 4; // 4-section form (A -> B -> Lift -> Return), 32 bars before the full arrangement repeats
    const localBar = bar % 8;
    // Alternate the chord journey on sections B and Return instead of replaying
    // the same eight-bar harmonic order every time the arrangement changes.
    const chordIndex = section % 2 === 1 ? 7 - localBar : localBar;
    const chord = suite[chordIndex];
    const barLen = beat * info.beatsPerBar;

    const isEpic =
      info.style === 'march' ||
      info.style === 'fanfare' ||
      info.style === 'sleighride' ||
      info.style === 'speedway';
    const isBright =
      info.style === 'musicbox' ||
      info.style === 'polka' ||
      info.style === 'jig' ||
      info.style === 'carol' ||
      info.style === 'regatta' ||
      info.style === 'bakery' ||
      info.style === 'hoedown';
    const isGentle = info.style === 'nocturne' || info.style === 'lullaby' || info.style === 'aurora';

    // 1. Bar downbeat: warm orchestral strings, horn swells, timpani accents, and bass anchor
    if (stepInBar === 0) {
      const padGain = isEpic ? 0.048 : section >= 1 ? 0.04 : 0.032;
      const pans = [-0.45, -0.15, 0.18, 0.45];
      chord.notes.forEach((hz, i) => {
        const oct = section >= 1 && i === 3 ? 2 : 1;
        this.playStringNote(bus, hz * oct, at + i * 0.025, barLen * 0.96, padGain, pans[i % pans.length]);
      });

      if (isEpic && (section >= 1 || localBar % 2 === 0)) {
        this.playBrassHorn(bus, chord.notes[0], at, beat * 1.35, 0.048, -0.25);
        this.playBrassHorn(bus, chord.notes[2], at + 0.015, beat * 1.35, 0.04, 0.25);
      }
      if (isEpic && (localBar % 2 === 0 || section === 2)) {
        this.playTimpani(bus, chord.bass, at, 0.14);
      }

      const bassDur =
        info.style === 'polka' || info.style === 'march' || info.style === 'hoedown' || info.style === 'speedway'
          ? beat * 0.65
          : beat * 1.65;
      this.playBass(bus, chord.bass, at, bassDur, 0.125);
    }

    // 2. Rhythmic bass & timpani momentum
    if (info.beatsPerBar === 4) {
      if (info.style === 'polka' || info.style === 'march' || info.style === 'sleighride' || info.style === 'hoedown' || info.style === 'speedway') {
        if (stepInBar === 2 || stepInBar === 6) {
          this.playBass(bus, chord.bass * 1.498, at, beat * 0.55, 0.088);
        } else if (stepInBar === 4) {
          this.playBass(bus, chord.bass, at, beat * 0.65, 0.115);
          if (isEpic && section === 2) this.playTimpani(bus, chord.bass * 1.498, at, 0.095);
        }
      } else if (stepInBar === 4 && !isGentle) {
        this.playBass(bus, chord.bass * (localBar % 2 === 0 ? 1.498 : 1), at, beat * 1.35, 0.082);
      }
    } else if (info.beatsPerBar === 3 && (stepInBar === 2 || stepInBar === 4) && !isGentle) {
      this.playBass(bus, chord.bass * 1.498, at, beat * 0.55, 0.068);
    }

    // 3. Flowing piano / harp accompaniment
    const skipArp =
      (info.style === 'nocturne' && stepInBar % 3 === 2 && localBar % 2 === 1) ||
      (info.style === 'lullaby' && stepInBar % 2 === 1);
    if (!skipArp) {
      const pattern = stepsPerBar === 6 ? [0, 1, 2, 3, 2, 1] : [0, 2, 1, 3, 2, 3, 1, 2];
      const noteIdx = pattern[stepInBar % pattern.length];
      const oct = stepInBar >= stepsPerBar - 2 && section >= 1 ? 2 : 1;
      const hz = chord.notes[noteIdx % chord.notes.length] * oct;
      const dyn = stepInBar === 0 ? 0.082 : stepInBar % 2 === 0 ? 0.064 : 0.052;
      this.playFeltPiano(bus, hz, at, beat * 1.1, dyn);
    }

    // 4. Expressive curated lead melody + lyrical woodwind counter-melody
    const phrases = MELODY_PHRASES[info.style];
    // The final two sections revisit the themes with the melodic contour turned around,
    // giving the longer arrangement a recognisable return rather than a short copy-paste loop.
    const basePhrase = phrases[section % phrases.length];
    const phrase = section >= 2 ? [...basePhrase].reverse() : basePhrase;
    const scale = chord.scale;

    const leadStep =
      info.beatsPerBar === 3
        ? stepInBar === 0 || stepInBar === 2 || stepInBar === 3 || stepInBar === 4 || stepInBar === 5
        : stepInBar === 0 || stepInBar === 2 || stepInBar === 3 || stepInBar === 4 || stepInBar === 6;

    if (leadStep) {
      const phraseSlot = (localBar * 3 + Math.floor(stepInBar / 1.5)) % phrase.length;
      const deg = phrase[phraseSlot];
      if (deg >= 0) {
        const vel = stepInBar === 0 ? 0.115 : 0.084;
        const noteHz = scale[deg % scale.length];
        this.playCelesta(bus, noteHz, at, vel, isBright);
        if ((section >= 1 || info.style === 'meadow' || info.style === 'carol' || info.style === 'orchard' || info.style === 'regatta') && stepInBar % 2 === 0) {
          this.playFluteNote(bus, noteHz, at, beat * 0.9, 0.048, -0.22);
        }
      }
    }

    // 5. Crisp brushed sleigh bells on upbeat holiday rhythms only
    if (
      info.isHoliday &&
      (info.style === 'promenade' ||
        info.style === 'sleighride' ||
        info.style === 'march' ||
        info.style === 'polka' ||
        info.style === 'jig')
    ) {
      const hitBell = info.beatsPerBar === 3 ? stepInBar === 2 || stepInBar === 4 : stepInBar % 2 === 1;
      if (hitBell) {
        this.playSoftSleighShake(bus, at, stepInBar === 1 || stepInBar === 5 ? 0.044 : 0.032);
      }
    }

    void stepDur;
  }
}

export const christmasMusic = new ChristmasMusicEngine();
