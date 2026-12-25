/**
 * Studio-Grade Orchestral Web Audio Sequencer for Little Red's Big Races.
 * Uses a sample-accurate Web Audio lookahead scheduler, dedicated session mix buses
 * for click-free track switching, warm stereo early-reflection + damped hall reverb,
 * mastering compressor/limiter, and multi-voice expressive acoustic instruments.
 */

import type { RaceThemeId } from '../types/race';
import { HOLIDAY_CAROL_SCORES, midiToHz, type HolidayCarolScore } from './holidayCarols';

type MusicMasterId =
  | 'music_deck_halls'
  | 'music_silent_night'
  | 'music_sugar_plum'
  | 'music_winter_magic'
  | 'music_wish_box';

// STRICT 1:1 mapping — every single studio MP3 master has its own unique title (NO duplicate songs!)
const TRACK_MASTER_MAP: Record<string, MusicMasterId> = {
  'deck-the-halls-master': 'music_deck_halls',
  'silent-night-master': 'music_silent_night',
  'sugar-plum-master': 'music_sugar_plum',
  'winter-magic-master': 'music_winter_magic',
  'wish-box-master': 'music_wish_box',
};

const ALL_MASTER_IDS: MusicMasterId[] = [
  'music_deck_halls',
  'music_silent_night',
  'music_sugar_plum',
  'music_winter_magic',
  'music_wish_box',
];

const musicBaseUrl = () => (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

export interface MusicTrackInfo {
  id: number;
  slug: string;
  title: string;
  category: 'Holiday' | 'Non-Holiday' | 'Playful' | 'Cozy' | 'Epic';
  isHoliday: boolean;
  feel: string;
  description: string;
  durationLabel?: string;
  sourceTag?: 'Studio Recording' | 'Full Carol Arrangement' | 'Original Orchestral';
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
    title: 'Christmas Bakery Waltz',
    category: 'Holiday',
    isHoliday: true,
    feel: '3/4 sparkling celesta & holiday strings',
    description: 'Sweet, glittering patisserie Christmas recording crafted for the Christmas Cupcake Cup.',
    tempo: 122,
    beatsPerBar: 3,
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
  // ========== 5 AUTHENTIC STUDIO RECORDINGS (1:1 UNIQUE MASTERS) ==========
  {
    id: 21,
    slug: 'deck-the-halls-master',
    title: 'Deck the Halls (Studio Master)',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:30 auto-cycle',
    sourceTag: 'Studio Recording',
    feel: '4/4 lively live orchestra recording',
    description: 'Authentic full-orchestra studio recording of Deck the Halls — warm strings, bells & crisp percussion.',
    tempo: 124,
    beatsPerBar: 4,
    style: 'promenade',
  },
  {
    id: 22,
    slug: 'silent-night-master',
    title: 'Silent Night (Studio Master)',
    category: 'Cozy',
    isHoliday: true,
    durationLabel: '2:30 auto-cycle',
    sourceTag: 'Studio Recording',
    feel: '3/4 peaceful candlelit studio recording',
    description: 'Rich, soothing concert studio recording of Silent Night — warm strings & gentle chimes.',
    tempo: 88,
    beatsPerBar: 3,
    style: 'carol',
  },
  {
    id: 23,
    slug: 'sugar-plum-master',
    title: 'Dance of the Sugar Plum (Studio)',
    category: 'Playful',
    isHoliday: true,
    durationLabel: '2:00 auto-cycle',
    sourceTag: 'Studio Recording',
    feel: '4/4 sparkling celesta studio recording',
    description: 'Playful real studio recording of the Nutcracker classic — twinkling celesta & strings.',
    tempo: 122,
    beatsPerBar: 4,
    style: 'musicbox',
  },
  {
    id: 24,
    slug: 'winter-magic-master',
    title: 'Winter Magic Waltz (Studio)',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:15 auto-cycle',
    sourceTag: 'Studio Recording',
    feel: '3/4 cinematic holiday studio recording',
    description: 'Sweeping orchestral studio recording brimming with cozy fireplace & snowfall magic.',
    tempo: 112,
    beatsPerBar: 3,
    style: 'waltz',
  },
  {
    id: 25,
    slug: 'wish-box-master',
    title: 'Holiday Music Box (Studio)',
    category: 'Cozy',
    isHoliday: true,
    durationLabel: '2:10 auto-cycle',
    sourceTag: 'Studio Recording',
    feel: '3/4 delicate chimes studio recording',
    description: 'Authentic shimmering holiday music-box recording for calm waiting rooms & intros.',
    tempo: 96,
    beatsPerBar: 3,
    style: 'lullaby',
  },
  // ========== 12 CLASSIC FULL-LENGTH CHRISTMAS CAROLS (3-PASS KEY-CHANGE ARRANGEMENTS) ==========
  {
    id: 26,
    slug: 'jingle-bells-festival',
    title: 'Jingle Bells Grand Festival',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:35',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 full chorus + verse + key lift',
    description: 'Complete upbeat Jingle Bells arrangement with verse, chorus, sleigh bells, brass & triumphant modulation.',
    tempo: 132,
    beatsPerBar: 4,
    style: 'sleighride',
  },
  {
    id: 27,
    slug: 'we-wish-merry-christmas',
    title: 'We Wish You a Merry Christmas',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:25',
    sourceTag: 'Full Carol Arrangement',
    feel: '3/4 joyful waltz, flute & bells',
    description: 'Warm orchestrated 3/4 classic evolving from gentle piano & harp to full soaring finale.',
    tempo: 138,
    beatsPerBar: 3,
    style: 'waltz',
  },
  {
    id: 28,
    slug: 'joy-to-the-world',
    title: 'Joy to the World Fanfare',
    category: 'Epic',
    isHoliday: true,
    durationLabel: '2:15',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 triumphant brass & timpani',
    description: 'Bold concert-hall arrangement with royal brass horns, rolling timpani & shimmering strings.',
    tempo: 112,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 29,
    slug: 'o-christmas-tree',
    title: 'O Christmas Tree (Tannenbaum)',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:40',
    sourceTag: 'Full Carol Arrangement',
    feel: '3/4 lush strings & felt piano',
    description: 'Timeless cozy waltz rising softly from intimate felt piano to glowing cathedral strings.',
    tempo: 98,
    beatsPerBar: 3,
    style: 'waltz',
  },
  {
    id: 30,
    slug: 'first-noel',
    title: 'The First Noel',
    category: 'Cozy',
    isHoliday: true,
    durationLabel: '3:00',
    sourceTag: 'Full Carol Arrangement',
    feel: '3/4 flowing harp, flute & choir strings',
    description: 'Sweeping, unhurried full-length arrangement that creates warm magic during long live streams.',
    tempo: 102,
    beatsPerBar: 3,
    style: 'carol',
  },
  {
    id: 31,
    slug: 'hark-herald-angels',
    title: 'Hark! The Herald Angels Sing',
    category: 'Epic',
    isHoliday: true,
    durationLabel: '2:45',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 stately horns & orchestral sweep',
    description: 'Grand festive anthem with full multi-section brass harmony, sleigh bells & uplifting key change.',
    tempo: 114,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 32,
    slug: 'angels-heard-on-high',
    title: 'Angels We Have Heard on High',
    category: 'Holiday',
    isHoliday: true,
    durationLabel: '2:50',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 soaring Gloria runs & bells',
    description: 'Sparkling cascading Gloria melody woven over rich strings, velvet flute & soft chimes.',
    tempo: 112,
    beatsPerBar: 4,
    style: 'carol',
  },
  {
    id: 33,
    slug: 'good-king-wenceslas',
    title: 'Good King Wenceslas',
    category: 'Playful',
    isHoliday: true,
    durationLabel: '2:20',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 lively village march & harp',
    description: 'Crisp wintry storybook march driven by plucked acoustic harp, soft snare & sleigh shimmer.',
    tempo: 120,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 34,
    slug: 'away-in-a-manger',
    title: 'Away in a Manger',
    category: 'Cozy',
    isHoliday: true,
    durationLabel: '2:35',
    sourceTag: 'Full Carol Arrangement',
    feel: '3/4 peaceful celesta & felt piano',
    description: 'Gentle starry-night lullaby — soothing and airy with zero fatigue over long streams.',
    tempo: 94,
    beatsPerBar: 3,
    style: 'lullaby',
  },
  {
    id: 35,
    slug: 'up-on-the-housetop',
    title: 'Up on the Housetop',
    category: 'Playful',
    isHoliday: true,
    durationLabel: '2:10',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 bouncy festive swing',
    description: 'Cheerful rooftop bounce featuring crisp bells, plucked rhythm & joyful key-lift finale.',
    tempo: 132,
    beatsPerBar: 4,
    style: 'polka',
  },
  {
    id: 36,
    slug: 'o-come-all-ye-faithful',
    title: 'O Come, All Ye Faithful',
    category: 'Epic',
    isHoliday: true,
    durationLabel: '2:55',
    sourceTag: 'Full Carol Arrangement',
    feel: '4/4 grand cathedral procession',
    description: 'Noble full-length orchestral arrangement building from warm solo piano to majestic brass chorus.',
    tempo: 102,
    beatsPerBar: 4,
    style: 'march',
  },
  {
    id: 37,
    slug: 'greensleeves-carol',
    title: 'What Child Is This (Greensleeves)',
    category: 'Cozy',
    isHoliday: true,
    durationLabel: '3:05',
    sourceTag: 'Full Carol Arrangement',
    feel: '3/4 timeless harp, cello & velvet flute',
    description: 'Lush atmospheric Renaissance carol with expressive plucked harp & warm string swells.',
    tempo: 100,
    beatsPerBar: 3,
    style: 'aurora',
  },
];

export function getRecommendedTrackSlug(eventId: RaceThemeId): string {
  switch (eventId) {
    case 'nutcracker':
      return 'sugar-plum-master';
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
      return 'we-wish-merry-christmas';
    case 'tree':
      return 'o-christmas-tree';
    case 'gingerbread':
      return 'gingerbread-polka';
    case 'elf':
      return 'toymaker-jig';
    case 'reindeer':
      return 'jingle-bells-festival';
    case 'santa':
      return 'up-on-the-housetop';
    case 'sleigh':
      return 'deck-the-halls-master';
    case 'candy':
      return 'wish-box-master';
    case 'caroler':
      return 'first-noel';
    default:
      return 'winter-magic-master';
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

// Music playback is blocked until each recording and arrangement has verified commercial/YouTube rights.
const MUSIC_RELEASE_APPROVED = false;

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
  private htmlAudio: HTMLAudioElement | null = null;
  private htmlAudioId: MusicMasterId | null = null;

  private schedulerTimer = 0;
  private nextStepTime = 0;
  private stepIndex = 0;
  private selectedIndex = 0;
  private activeIndex = 0;
  private volume = 0.78;
  private playing = false;
  private previewing = false;
  private shuffleHoliday = true;
  private playedHistory = new Set<number>();
  private carolNoteIdx = 0;
  private carolPass = 0;
  private sessionSeq = 0;
  private onTrackChange?: (info: MusicTrackInfo) => void;

  public setOnTrackChange(cb: (info: MusicTrackInfo) => void): void {
    this.onTrackChange = cb;
  }

  public isShuffleEnabled(): boolean {
    return this.shuffleHoliday;
  }

  public setShuffleEnabled(enabled: boolean): void {
    this.shuffleHoliday = enabled;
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
    if (this.htmlAudio) {
      try {
        this.htmlAudio.volume = Math.max(0, Math.min(1, this.previewing ? Math.max(0.55, this.volume) : this.volume));
      } catch {
        // ignore iOS read-only volume
      }
    }
    if (this.masterGain && this.ctx && this.playing && !this.previewing) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.96), this.ctx.currentTime, 0.05);
    }
  }

  /** Unlocks Web Audio (including the iOS Safari 1-sample silent buffer trick) synchronously inside a user gesture */
  public unlock(): void {
    const ctx = this.ensureAudio();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore unlock errors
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
    if (!MUSIC_RELEASE_APPROVED) return null;
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
      this.compressor = null;
      this.reverbNode = null;
      this.reverbTone = null;
    }
    if (!this.ctx) {
      try {
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        this.ctx = new Ctor();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -9;
        this.compressor.knee.value = 14;
        this.compressor.ratio.value = 2.4;
        this.compressor.attack.value = 0.006;
        this.compressor.release.value = 0.22;

        // Subtle high-frequency velvet shelf keeping celesta, chimes & strings airy
        const warmthTilt = this.ctx.createBiquadFilter();
        warmthTilt.type = 'lowpass';
        warmthTilt.frequency.value = 13200;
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
        // Preload all 5 real studio MP3 masters right away for instant playback
        for (const id of ALL_MASTER_IDS) {
          void this.loadMasterBuffer(id);
        }
      } catch {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.reverbNode = null;
        this.reverbTone = null;
        return null;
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
        const res = await fetch(`${musicBaseUrl()}assets/audio/${id}.mp3`);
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
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {
        // ignore
      }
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
    // Fail closed at the public playback entry point as well as in ensureAudio().
    // This also protects the separate HTMLAudioElement studio-master path below.
    if (!MUSIC_RELEASE_APPROVED) {
      this.stop();
      return false;
    }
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
    this.carolNoteIdx = 0;
    this.carolPass = 0;
    if (!isPreview) this.playedHistory.add(idx);

    const targetGain = isPreview ? Math.max(0.68, this.volume) * 1.15 : Math.max(0.12, this.volume) * 1.05;
    const info = CHRISTMAS_TRACKS[idx];
    const masterId = TRACK_MASTER_MAP[info.slug];

    // Resume Web Audio synchronously inside user gesture!
    try {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      // ignore
    }

    // Primary studio MP3 path via HTMLAudioElement so music plays even when iOS silent switch is ON!
    const tryHtmlAudioMaster = (id: MusicMasterId): boolean => {
      if (typeof Audio === 'undefined') return false;
      try {
        if (!this.htmlAudio) {
          this.htmlAudio = new Audio();
          this.htmlAudio.preload = 'auto';
          this.htmlAudio.loop = true;
          (this.htmlAudio as unknown as { playsInline?: boolean }).playsInline = true;
        }
        const el = this.htmlAudio;
        const srcUrl = `${musicBaseUrl()}assets/audio/${id}.mp3`;
        if (this.htmlAudioId !== id || !el.src.endsWith(`${id}.mp3`)) {
          el.pause();
          el.src = srcUrl;
          this.htmlAudioId = id;
        }
        if (el.readyState > 0) {
          el.currentTime = 0;
        }
        el.volume = Math.max(0, Math.min(1, isPreview ? Math.max(0.62, this.volume) : Math.max(0.1, this.volume)));
        const playPromise = el.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (!this.playing || this.sessionSeq !== seq) return;
            // Fallback to Web Audio decoded buffer if media element is blocked
            void this.loadMasterBuffer(id).then((buf) => {
              if (!this.playing || this.sessionSeq !== seq) return;
              if (buf) launchWebAudio(buf);
              else launchSchedulerOnly();
            });
          });
        }
        if (!isPreview) {
          this.activeBufferRotateTimer = window.setTimeout(() => {
            if (this.playing && !this.previewing && this.sessionSeq === seq) {
              this.nextTrack();
            }
          }, 150000); // Rotate every 2.5 minutes for fresh live streams
        }
        this.onTrackChange?.(this.getCurrentTrack());
        return true;
      } catch {
        return false;
      }
    };

    const launchSchedulerOnly = () => {
      if (!this.playing || this.sessionSeq !== seq || !this.ctx || !this.masterGain) return;
      const bus = this.createSessionBus();
      this.activeBus = bus;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(targetGain, now, 0.04);
      this.nextStepTime = now + 0.03;
      this.runLookaheadScheduler();
      this.schedulerTimer = window.setInterval(() => this.runLookaheadScheduler(), 25);
      this.onTrackChange?.(this.getCurrentTrack());
    };

    const launchWebAudio = (buf?: AudioBuffer) => {
      if (!this.playing || this.sessionSeq !== seq || !this.ctx || !this.masterGain) return;
      const bus = this.createSessionBus();
      this.activeBus = bus;
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(targetGain, now, 0.04);

      if (buf && bus) {
        try {
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.playbackRate.value = 1.0;
          const mGain = this.ctx.createGain();
          mGain.gain.setValueAtTime(0.0001, now);
          mGain.gain.linearRampToValueAtTime(0.95, now + 0.35);
          src.connect(mGain);
          mGain.connect(bus.dry);
          src.start(now);
          this.activeBufferSource = src;
          if (!isPreview) {
            this.activeBufferRotateTimer = window.setTimeout(() => {
              if (this.playing && !this.previewing && this.sessionSeq === seq) {
                this.nextTrack();
              }
            }, 150000);
          }
          this.onTrackChange?.(this.getCurrentTrack());
        } catch {
          launchSchedulerOnly();
        }
      } else {
        launchSchedulerOnly();
      }
    };

    if (masterId && tryHtmlAudioMaster(masterId)) {
      return true;
    }

    if (ctx.state === 'suspended') {
      ctx.resume().then(launchSchedulerOnly).catch(launchSchedulerOnly);
    } else {
      launchSchedulerOnly();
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
    const cur = CHRISTMAS_TRACKS[this.selectedIndex];
    if (this.shuffleHoliday) {
      const pool = CHRISTMAS_TRACKS.map((t, i) => ({ t, i })).filter(
        ({ t, i }) => t.isHoliday === cur.isHoliday && i !== this.selectedIndex
      );
      let unplayed = pool.filter(({ i }) => !this.playedHistory.has(i));
      if (unplayed.length === 0) {
        this.playedHistory.clear();
        unplayed = pool;
      }
      if (unplayed.length > 0) {
        this.selectedIndex = unplayed[Math.floor(Math.random() * unplayed.length)].i;
      } else {
        this.selectedIndex = (this.selectedIndex + 1) % CHRISTMAS_TRACKS.length;
      }
    } else {
      this.selectedIndex = (this.selectedIndex + 1) % CHRISTMAS_TRACKS.length;
    }
    this.activeIndex = this.selectedIndex;
    this.previewing = false;
    this.stepIndex = 0;
    this.carolNoteIdx = 0;
    this.carolPass = 0;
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
    if (this.htmlAudio) {
      try {
        this.htmlAudio.pause();
      } catch {
        // ignore
      }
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
    osc1Gain.gain.value = 0.16; // warm mellow bow sheen without buzz

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1480;
    lp.Q.value = 0.5;

    const attack = Math.min(0.42, dur * 0.28);
    const release = Math.min(0.55, dur * 0.36);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + attack);
    g.gain.setValueAtTime(peak * 0.86, Math.max(at + attack, at + dur - release));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.28);

    osc1.connect(osc1Gain);
    osc1Gain.connect(lp);
    osc2.connect(lp);
    lp.connect(g);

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
    osc1.stop(at + dur + 0.34);
    osc2.stop(at + dur + 0.34);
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
    sawMix.gain.value = 0.24;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(420, at);
    lp.frequency.exponentialRampToValueAtTime(1060, at + 0.12);
    lp.frequency.exponentialRampToValueAtTime(560, at + dur);
    lp.Q.value = 0.65;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * 0.88, at + 0.085);
    g.gain.setValueAtTime(peak * 0.72, Math.max(at + 0.09, at + dur * 0.72));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.18);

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
    hGain.gain.value = 0.12;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1650, at);
    lp.frequency.exponentialRampToValueAtTime(440, at + Math.max(0.24, dur));
    lp.Q.value = 0.45;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.34);

    const pan = Math.max(-0.45, Math.min(0.45, (freq - 320) / 520));
    osc.connect(lp);
    harm.connect(hGain);
    hGain.connect(lp);
    lp.connect(g);
    this.connectStereo(g, bus, pan, 1);

    osc.start(at);
    harm.start(at);
    osc.stop(at + dur + 0.38);
    harm.stop(at + dur + 0.38);
  }

  /**
   * Warm velvet celesta / marimba-bell tone with gentle low-pass warmth (zero harsh ringing).
   */
  private playCelesta(bus: SessionBus, freq: number, at: number, peak: number, bright = false): void {
    if (!this.ctx || bus.disposed) return;
    // Gently pull piercing high notes down an octave so long sessions stay soothing & lush
    const warmFreq = freq > 1050 ? freq * 0.5 : freq;
    const osc = this.ctx.createOscillator();
    const over = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'sine';
    over.type = 'sine';
    osc.frequency.setValueAtTime(warmFreq, at);
    over.frequency.setValueAtTime(warmFreq * 2.0, at);

    oGain.gain.setValueAtTime(bright ? 0.075 : 0.045, at);
    oGain.gain.exponentialRampToValueAtTime(0.0005, at + 0.28);

    lp.type = 'lowpass';
    lp.frequency.value = bright ? 2450 : 1950;
    lp.Q.value = 0.5;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak * 0.86, at + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.25);

    const pan = Math.max(-0.35, Math.min(0.35, (warmFreq - 440) / 620));
    osc.connect(lp);
    over.connect(oGain);
    oGain.connect(lp);
    lp.connect(g);
    this.connectStereo(g, bus, pan, 1);

    osc.start(at);
    over.start(at);
    osc.stop(at + 1.32);
    over.stop(at + 0.34);
  }

  /**
   * Soft brushed sleigh-bell shimmer (warm, subtle, never shrill).
   */
  private playSoftSleighShake(bus: SessionBus, at: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const bells = [2093, 2637];
    bells.forEach((hz, i) => {
      const t = at + i * 0.01;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak * 0.14, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      osc.connect(g);
      this.connectStereo(g, bus, (i - 0.5) * 0.28, 0.72);
      osc.start(t);
      osc.stop(t + 0.18);
    });

    if (this.softBrushBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.softBrushBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 3400;
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak * 0.24, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.12);
      src.connect(bp);
      bp.connect(g);
      this.connectStereo(g, bus, 0.12, 0.5);
      src.start(at);
      src.stop(at + 0.14);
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
    osc.frequency.setValueAtTime(freq * 1.18, at);
    osc.frequency.exponentialRampToValueAtTime(freq, at + 0.065);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.44);
    osc.connect(g);
    this.connectStereo(g, bus, -0.22, 0.72);
    osc.start(at);
    osc.stop(at + 0.48);
  }

  /**
   * Warm plucked acoustic guitar / harp / banjo string with realistic harmonic body decay.
   */
  private playAcousticPluck(bus: SessionBus, freq: number, at: number, dur: number, peak: number, pan = 0, bright = false): void {
    if (!this.ctx || bus.disposed) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, at);
    osc2.frequency.setValueAtTime(freq, at);
    osc2.detune.setValueAtTime(2.5, at);
    g2.gain.value = bright ? 0.36 : 0.2;

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(bright ? 3600 : 2300, at);
    lp.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), at + Math.max(0.18, dur * 0.85));
    lp.Q.value = 0.75;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.22);

    osc1.connect(lp);
    osc2.connect(g2);
    g2.connect(lp);
    lp.connect(g);
    this.connectStereo(g, bus, pan, 0.82);

    osc1.start(at);
    osc2.start(at);
    osc1.stop(at + dur + 0.26);
    osc2.stop(at + dur + 0.26);
  }

  /**
   * Tight punchy acoustic kick drum (never boomy or muddy).
   */
  private playKick(bus: SessionBus, at: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(142, at);
    osc.frequency.exponentialRampToValueAtTime(48, at + 0.11);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    osc.connect(g);
    g.connect(bus.dry);
    osc.start(at);
    osc.stop(at + 0.26);
  }

  /**
   * Crisp filtered acoustic snare / rimshot with subtle woody shell tone.
   */
  private playSnare(bus: SessionBus, at: number, peak: number): void {
    if (!this.ctx || bus.disposed) return;
    const tone = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(215, at);
    tone.frequency.exponentialRampToValueAtTime(145, at + 0.055);
    tg.gain.setValueAtTime(0.0001, at);
    tg.gain.linearRampToValueAtTime(peak * 0.45, at + 0.004);
    tg.gain.exponentialRampToValueAtTime(0.0001, at + 0.11);
    tone.connect(tg);
    this.connectStereo(tg, bus, 0.06, 0.42);
    tone.start(at);
    tone.stop(at + 0.13);

    if (this.softBrushBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.softBrushBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2150;
      bp.Q.value = 0.9;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(peak * 0.72, at + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
      src.connect(bp);
      bp.connect(g);
      this.connectStereo(g, bus, 0.06, 0.55);
      src.start(at);
      src.stop(at + 0.16);
    }
  }

  /**
   * Airy brushed hi-hat / acoustic shaker pulse adding infectious rhythmic lift.
   */
  private playShaker(bus: SessionBus, at: number, peak: number, pan = 0.24): void {
    if (!this.ctx || bus.disposed || !this.softBrushBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.softBrushBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    src.connect(hp);
    hp.connect(g);
    this.connectStereo(g, bus, pan, 0.28);
    src.start(at);
    src.stop(at + 0.085);
  }

  private runLookaheadScheduler(): void {
    if (!this.playing || !this.ctx || !this.activeBus || this.activeBus.disposed) return;
    const info = CHRISTMAS_TRACKS[this.activeIndex];
    const carol = HOLIDAY_CAROL_SCORES[info.slug];
    if (carol) {
      this.runCarolScheduler(carol);
      return;
    }

    const beat = 60 / info.tempo;
    const stepsPerBar = info.beatsPerBar === 3 ? 6 : 8;
    const stepDur = (beat * info.beatsPerBar) / stepsPerBar;

    if (this.nextStepTime < this.ctx.currentTime - 0.25) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    const scheduleAheadTime = 0.14;
    while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
      const bar = Math.floor(this.stepIndex / stepsPerBar);
      const stepInBar = this.stepIndex % stepsPerBar;

      // Play full lush 96-bar evolving orchestral arrangements (~2.5–3.5 minutes per song!)
      if (!this.previewing && stepInBar === 0 && bar > 0 && bar % 96 === 0) {
        this.nextTrack();
        return;
      }

      this.scheduleSubBeat(bar, stepInBar, stepsPerBar, beat, stepDur, this.nextStepTime);
      this.nextStepTime += stepDur;
      this.stepIndex++;
    }
  }

  /**
   * Plays authentic multi-section Christmas carols across 3 evolving orchestral passes:
   *  - Pass 0: Intimate acoustic felt piano, harp arpeggios, velvet flute & soft strings
   *  - Pass 1: Lush full orchestra adding counter-octave celesta, sleigh bells & gentle groove
   *  - Pass 2: +2 semitone modulation Grand Finale with soaring brass horns, timpani & sparkle!
   */
  private runCarolScheduler(carol: HolidayCarolScore): void {
    if (!this.ctx || !this.activeBus || this.activeBus.disposed) return;
    const bus = this.activeBus;
    const beat = 60 / carol.tempo;

    if (this.nextStepTime < this.ctx.currentTime - 0.25) {
      this.nextStepTime = this.ctx.currentTime + 0.04;
    }

    const scheduleAheadTime = 0.16;
    while (this.nextStepTime < this.ctx.currentTime + scheduleAheadTime) {
      const note = carol.notes[this.carolNoteIdx];
      const dur = Math.max(0.12, note.beats * beat);
      const at = this.nextStepTime;
      const pass = this.carolPass;
      const transpose = pass >= 2 ? 2 : 0; // Classic uplifting key lift for Grand Finale!

      // Harmony chords: warm bowed strings + bass anchor + gentle harp/piano arpeggio
      if (note.chordMidi && note.chordMidi.length > 0) {
        const rootHz = midiToHz(note.chordMidi[0] - 12 + transpose);
        this.playBass(bus, rootHz, at, Math.max(dur * 2.2, beat * 2.2), pass === 0 ? 0.085 : 0.115);

        const padGain = pass === 0 ? 0.028 : pass === 1 ? 0.036 : 0.044;
        const pans = [-0.5, -0.15, 0.2, 0.5];
        note.chordMidi.forEach((m, idx) => {
          const chz = midiToHz(m + transpose);
          this.playStringNote(bus, chz, at + idx * 0.028, Math.max(dur * 2.1, beat * 2.6), padGain, pans[idx % pans.length]);
          if (carol.style === 'renaissance' || carol.style === 'lullaby' || carol.style === 'waltz') {
            this.playAcousticPluck(bus, chz, at + idx * (beat * 0.32), beat * 1.4, pass === 0 ? 0.055 : 0.068, (idx - 1) * 0.32, false);
          } else {
            this.playFeltPiano(bus, chz, at + idx * 0.015, beat * 1.6, pass === 0 ? 0.055 : 0.068);
          }
        });

        // Subtle brass warmth & timpani on grand marches / finale key change
        if ((carol.style === 'march' || carol.style === 'stately' || pass >= 2) && note.beats >= 1) {
          this.playBrassHorn(bus, midiToHz(note.chordMidi[0] + transpose), at, beat * 1.5, pass >= 2 ? 0.04 : 0.028, -0.22);
          if (carol.percussion === 'march' || pass >= 2) {
            this.playTimpani(bus, rootHz, at, pass >= 2 ? 0.088 : 0.062);
          }
        }
      }

      // Expressive melody line tailored to each pass & carol mood
      if (note.midi !== null) {
        const mHz = midiToHz(note.midi + transpose);
        if (pass === 0) {
          this.playFeltPiano(bus, mHz, at, dur * 1.25, 0.105);
          this.playFluteNote(bus, mHz, at, dur * 1.15, 0.062, -0.18);
        } else if (pass === 1) {
          this.playCelesta(bus, mHz, at, 0.095, carol.style === 'festive');
          this.playFluteNote(bus, mHz, at, dur * 1.05, 0.065, -0.22);
          if (carol.style === 'march' || carol.style === 'stately') {
            this.playBrassHorn(bus, mHz * 0.5, at, dur * 0.95, 0.036, 0.24);
          }
        } else {
          this.playCelesta(bus, mHz, at, 0.102, true);
          this.playStringNote(bus, mHz, at, dur * 1.12, 0.046, 0.24);
          this.playBrassHorn(bus, mHz * 0.5, at, dur * 0.98, 0.04, -0.18);
        }
      }

      // Authentic brushed sleigh shimmer & tasteful percussion on upbeat carols
      if (pass >= 1 && carol.sleighBells && note.beats >= 1) {
        this.playSoftSleighShake(bus, at + beat * 0.5, pass >= 2 ? 0.03 : 0.02);
      }
      if (pass >= 1 && carol.percussion === 'bouncy' && note.beats >= 1) {
        if (note.chordMidi) this.playKick(bus, at, 0.12);
        else this.playShaker(bus, at, 0.032, 0.26);
      } else if (pass >= 1 && carol.percussion === 'march' && note.chordMidi) {
        this.playKick(bus, at, 0.115);
        this.playSnare(bus, at + beat * 0.5, 0.052);
      } else if (pass >= 1 && carol.percussion === 'soft' && note.chordMidi) {
        this.playShaker(bus, at, 0.024, -0.2);
      }

      this.nextStepTime += dur;
      this.carolNoteIdx++;
      if (this.carolNoteIdx >= carol.notes.length) {
        this.carolNoteIdx = 0;
        this.carolPass++;
        // Slight breath pause before key change / next carol
        this.nextStepTime += beat * 1.5;
        if (!this.previewing && this.carolPass >= 3) {
          this.nextTrack();
          return;
        }
      }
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
    // 4-part rich musical arc across 96 bars (Intro -> Theme -> Breathing Bridge -> Grand Finale)
    const macroBlock = Math.floor(bar / 8) % 12;
    const isBridge = macroBlock === 3 || macroBlock === 7;
    const isIntro = macroBlock === 0;
    const isFinale = macroBlock >= 9;
    const section = isIntro ? 0 : isBridge ? 1 : isFinale ? 2 : macroBlock % 3;
    const localBar = bar % 8;
    const chord = suite[localBar];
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

    // 1. Bar downbeat: lush warm strings, occasional mellow horns, soft timpani pulse & deep bass anchor
    if (stepInBar === 0) {
      const padGain = isBridge ? 0.044 : isFinale ? 0.052 : isEpic ? 0.046 : 0.036;
      const pans = [-0.48, -0.16, 0.18, 0.48];
      chord.notes.forEach((hz, i) => {
        const oct = isFinale && i === 3 ? 2 : 1;
        this.playStringNote(bus, hz * oct, at + i * 0.03, barLen * 0.99, padGain, pans[i % pans.length]);
      });

      if (isEpic && !isBridge && !isIntro && (localBar % 2 === 0 || isFinale)) {
        this.playBrassHorn(bus, chord.notes[0], at, beat * 1.45, 0.042, -0.25);
        this.playBrassHorn(bus, chord.notes[2], at + 0.02, beat * 1.45, 0.036, 0.25);
      }
      if (isEpic && !isBridge && (localBar % 4 === 0 || isFinale)) {
        this.playTimpani(bus, chord.bass, at, 0.11);
      }

      const bassDur =
        isBridge || isGentle
          ? barLen * 0.85
          : info.style === 'polka' || info.style === 'march' || info.style === 'hoedown' || info.style === 'speedway'
            ? beat * 0.72
            : beat * 1.8;
      this.playBass(bus, chord.bass, at, bassDur, isBridge ? 0.095 : 0.12);
    }

    // 2. Gentle rhythmic bass support (rests during lyrical bridge)
    if (!isBridge && !isIntro) {
      if (info.beatsPerBar === 4) {
        if (info.style === 'polka' || info.style === 'march' || info.style === 'sleighride' || info.style === 'hoedown' || info.style === 'speedway') {
          if (stepInBar === 4) {
            this.playBass(bus, chord.bass * 1.498, at, beat * 0.72, 0.09);
            if (isEpic && isFinale) this.playTimpani(bus, chord.bass * 1.498, at, 0.075);
          }
        } else if (stepInBar === 4 && !isGentle) {
          this.playBass(bus, chord.bass * (localBar % 2 === 0 ? 1.498 : 1), at, beat * 1.4, 0.072);
        }
      } else if (info.beatsPerBar === 3 && stepInBar === 4 && !isGentle) {
        this.playBass(bus, chord.bass * 1.498, at, beat * 0.65, 0.056);
      }
    }

    // 3. Flowing acoustic guitar / harp / felt piano arpeggio
    const isPluckStyle = info.style === 'hoedown' || info.style === 'regatta' || info.style === 'orchard' || info.style === 'meadow';
    const skipArp =
      isBridge
        ? stepInBar % 2 === 1
        : (isGentle || isIntro)
          ? stepInBar % 2 === 1 && localBar % 2 === 0
          : info.style === 'speedway'
            ? false
            : stepInBar === 3 || stepInBar === 7;
    if (!skipArp) {
      const pattern = stepsPerBar === 6 ? [0, 1, 2, 3, 2, 1] : [0, 2, 1, 3, 2, 1, 3, 2];
      const noteIdx = pattern[stepInBar % pattern.length];
      const oct = stepInBar >= stepsPerBar - 2 && isFinale ? 2 : 1;
      const hz = chord.notes[noteIdx % chord.notes.length] * oct;
      const dyn = stepInBar === 0 ? 0.088 : stepInBar % 2 === 0 ? 0.066 : 0.05;
      if (isPluckStyle) {
        const pan = Math.max(-0.48, Math.min(0.48, ((stepInBar % 4) - 1.5) * 0.28));
        this.playAcousticPluck(bus, hz, at, beat * 0.95, dyn * 1.15, pan, info.style === 'hoedown');
      } else {
        this.playFeltPiano(bus, hz, at, beat * 1.35, dyn);
      }
    }

    // 4. Expressive singing lead melody with natural breathing space & warm flute/brass harmony
    const phrases = MELODY_PHRASES[info.style];
    const phrase = phrases[section % phrases.length];
    const scale = chord.scale;

    const leadStep = isBridge
      ? stepInBar === 0 || (info.beatsPerBar === 4 ? stepInBar === 4 : stepInBar === 3)
      : info.beatsPerBar === 3
        ? stepInBar === 0 || stepInBar === 2 || (localBar % 2 === 1 && stepInBar === 4)
        : stepInBar === 0 || stepInBar === 2 || stepInBar === 4 || (localBar % 2 === 0 && stepInBar === 6);

    if (leadStep) {
      const phraseSlot = (localBar * 2 + Math.floor(stepInBar / 2) + (macroBlock >= 4 ? 1 : 0)) % phrase.length;
      const deg = phrase[phraseSlot];
      const isBreathRest = localBar % 4 === 3 && stepInBar >= 4 && !isFinale;
      if (deg >= 0 && !isBreathRest) {
        const vel = stepInBar === 0 ? 0.1 : 0.078;
        const noteHz = scale[deg % scale.length];
        if (!isBridge) {
          if (info.style === 'hoedown') {
            this.playAcousticPluck(bus, noteHz > 1050 ? noteHz * 0.5 : noteHz, at, beat * 0.72, vel * 1.15, 0.16, true);
          } else if (info.style === 'speedway' || info.style === 'fanfare') {
            this.playBrassHorn(bus, noteHz > 880 ? noteHz * 0.5 : noteHz, at, beat * 0.85, vel * 0.62, 0.18);
            this.playCelesta(bus, noteHz, at, vel * 0.55, true);
          } else {
            this.playCelesta(bus, noteHz, at, vel, isBright && isFinale);
          }
        }
        if (isBridge || isIntro || isFinale || stepInBar === 0 || stepInBar === 4) {
          this.playFluteNote(bus, noteHz > 1050 ? noteHz * 0.5 : noteHz, at, beat * (isBridge ? 1.85 : 1.15), isBridge ? 0.062 : 0.052, -0.2);
        }
      }
    }

    // 5. Genre-authentic punchy drum & percussion grooves making every non-holiday track feel alive!
    if (!isBridge && !isIntro) {
      if (info.style === 'speedway' || info.style === 'fanfare') {
        if (stepInBar === 0 || stepInBar === 4) this.playKick(bus, at, isFinale ? 0.19 : 0.16);
        if (stepInBar === 2 || stepInBar === 6) this.playSnare(bus, at, isFinale ? 0.11 : 0.09);
        this.playShaker(bus, at, stepInBar % 2 === 1 ? 0.048 : 0.03, stepInBar % 2 === 0 ? -0.22 : 0.22);
      } else if (info.style === 'hoedown') {
        if (stepInBar === 0 || stepInBar === 4) this.playKick(bus, at, 0.15);
        if (stepInBar === 2 || stepInBar === 6) this.playSnare(bus, at, 0.088);
        if (stepInBar % 2 === 1) this.playShaker(bus, at, 0.046, 0.28);
      } else if (info.style === 'regatta') {
        if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6) this.playKick(bus, at, 0.11);
        if (stepInBar === 4) this.playSnare(bus, at, 0.055);
        if (stepInBar % 2 === 1) this.playShaker(bus, at, 0.04, -0.26);
      } else if (info.style === 'orchard' || info.style === 'meadow') {
        if (stepInBar === 0) this.playKick(bus, at, 0.095);
        if (stepInBar === 2 || stepInBar === 4) this.playShaker(bus, at, 0.032, stepInBar === 2 ? -0.22 : 0.22);
      }
    }

    // 6. Subtle sleigh shimmer on holiday grooves
    if (
      info.isHoliday &&
      !isBridge &&
      !isIntro &&
      (info.style === 'promenade' ||
        info.style === 'sleighride' ||
        info.style === 'march' ||
        info.style === 'polka' ||
        info.style === 'jig')
    ) {
      const hitBell = info.beatsPerBar === 3 ? stepInBar === 4 : stepInBar === 2 || stepInBar === 6;
      if (hitBell) {
        this.playSoftSleighShake(bus, at, isFinale ? 0.034 : 0.024);
      }
    }

    void stepDur;
  }
}

export const christmasMusic = new ChristmasMusicEngine();
