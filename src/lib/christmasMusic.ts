/**
 * Ultra-Lush Holiday & Championship Orchestral Suite for Little Red's Big Races.
 * Pure Web Audio API synthesis with concert-hall convolution reverb, warm strings,
 * felt piano/harp arpeggios, celesta/music-box lead, pizzicato bass, brass accents,
 * and brushed sleigh bells.
 *
 * Includes 19 distinct original musical pieces (Holiday & Non-Holiday) with INSTANT audible Preview playback
 * (awaits AudioContext.resume cleanly & always plays audibly even if music toggle is Off).
 */

import type { RaceThemeId } from '../types/race';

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
  /** Optional real recorded CC0 / Public Domain MP3 file inside /public/assets/audio/ */
  audioFile?: string;
}

export const CHRISTMAS_TRACKS: MusicTrackInfo[] = [
  // ========== RECORDED PUBLIC DOMAIN & CC0 ORCHESTRAL / HOLIDAY CLASSICS ==========
  {
    id: 19,
    slug: 'deck-the-halls-concert',
    title: 'Deck the Halls (Concert Band)',
    category: 'Holiday',
    isHoliday: true,
    feel: 'Live US Air Force Concert Band recording (Public Domain)',
    description: 'Real recorded brass, woodwind, and percussion concert-band performance of Deck the Halls.',
    tempo: 126,
    beatsPerBar: 4,
    style: 'fanfare',
    audioFile: 'music_deck_halls.mp3',
  },
  {
    id: 20,
    slug: 'sugar-plum-fairy-recorded',
    title: 'Dance of the Sugar Plum Fairy',
    category: 'Holiday',
    isHoliday: true,
    feel: 'Recorded celesta classical arrangement (CC0)',
    description: 'Authentic recorded performance of Tchaikovsky’s sparkling Sugar Plum Fairy—tailored for Nutcrackers & Candy.',
    tempo: 112,
    beatsPerBar: 4,
    style: 'musicbox',
    audioFile: 'music_sugar_plum.mp3',
  },
  {
    id: 21,
    slug: 'silent-night-choir',
    title: 'Silent Night (Singing Sergeants)',
    category: 'Cozy',
    isHoliday: true,
    feel: 'Live US Air Force Band vocal choir recording (Public Domain)',
    description: 'Rich recorded choral arrangement of Silent Night for peaceful snowscapes and cozy village races.',
    tempo: 84,
    beatsPerBar: 3,
    style: 'carol',
    audioFile: 'music_silent_night.mp3',
  },
  {
    id: 22,
    slug: 'we-wish-music-box',
    title: 'We Wish You a Merry Christmas (Music Box)',
    category: 'Playful',
    isHoliday: true,
    feel: 'Real recorded vintage music box (CC0)',
    description: 'Charming genuine mechanical music-box recording—great for Elf Workshop, Gifts, and Gingerbread.',
    tempo: 120,
    beatsPerBar: 3,
    style: 'musicbox',
    audioFile: 'music_wish_box.mp3',
  },
  {
    id: 23,
    slug: 'winter-magic-recorded',
    title: 'Winter Magic Suite (Recorded)',
    category: 'Epic',
    isHoliday: true,
    feel: 'Real recorded seasonal orchestral loop (CC0)',
    description: 'Lush recorded holiday instrumental soundtrack ideal for Penguin Ice Slide, Reindeer, and Santa Dash.',
    tempo: 108,
    beatsPerBar: 4,
    style: 'aurora',
    audioFile: 'music_winter_magic.mp3',
  },
  // ========== NON-HOLIDAY / EVERYDAY & ANIMAL RACES ==========
  {
    id: 0,
    slug: 'sunlit-river-regatta',
    title: 'Sunlit River Regatta',
    category: 'Non-Holiday',
    isHoliday: false,
    feel: '4/4 breezy sunny strings & plucked harp',
    description: 'Bright, splashy daytime park melody with rolling water rhythms—perfect for Duck Derby.',
    tempo: 122,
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
    tempo: 134,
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
    tempo: 116,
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
    tempo: 142,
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
    tempo: 120,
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
    tempo: 132,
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
    tempo: 118,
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
    tempo: 112,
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
    tempo: 82,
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
    tempo: 132,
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
    tempo: 124,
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
    description: 'Jolly, toe-tapping holiday polka bursting with bright woodwind chimes and pizzicato bounce.',
    tempo: 136,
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
    tempo: 96,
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
    tempo: 88,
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
    tempo: 146,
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
    tempo: 138,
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
    tempo: 128,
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
    tempo: 76,
    beatsPerBar: 3,
    style: 'lullaby',
  },
  {
    id: 18,
    slug: 'nutcracker-toy-march',
    title: 'Royal Nutcracker March',
    category: 'Holiday',
    isHoliday: true,
    feel: '4/4 crisp toy-soldier brass & celesta',
    description: 'Prancing royal court march with sparkling celesta, taut toy-soldier brass, and festive sleigh chimes—tailored for Nutcrackers.',
    tempo: 130,
    beatsPerBar: 4,
    style: 'march',
  },
];

export function getRecommendedTrackSlug(eventId: RaceThemeId): string {
  switch (eventId) {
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
      return 'winter-magic-recorded';
    case 'market':
      return 'deck-the-halls-concert';
    case 'gingerbread':
      return 'we-wish-music-box';
    case 'elf':
      return 'we-wish-music-box';
    case 'reindeer':
      return 'deck-the-halls-concert';
    case 'santa':
      return 'deck-the-halls-concert';
    case 'sleigh':
      return 'winter-magic-recorded';
    case 'candy':
      return 'sugar-plum-fairy-recorded';
    case 'caroler':
      return 'silent-night-choir';
    case 'nutcracker':
      return 'sugar-plum-fairy-recorded';
    default:
      return 'deck-the-halls-concert';
  }
}

type ChordDef = { bass: number; notes: number[]; scale: number[] };

const WALTZ_CHORDS: ChordDef[] = [
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], scale: [349.23, 440.0, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0] },
  { bass: 110.0, notes: [174.61, 220.0, 261.63, 392.0], scale: [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99] },
  { bass: 116.54, notes: [196.0, 233.08, 293.66, 349.23], scale: [392.0, 440.0, 466.16, 587.33, 698.46, 783.99] },
  { bass: 98.0, notes: [196.0, 233.08, 293.66, 349.23], scale: [392.0, 440.0, 466.16, 523.25, 587.33, 698.46] },
  { bass: 130.81, notes: [196.0, 233.08, 261.63, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], scale: [349.23, 440.0, 523.25, 587.33, 659.25, 698.46] },
  { bass: 116.54, notes: [174.61, 233.08, 293.66, 349.23], scale: [349.23, 440.0, 466.16, 523.25, 587.33, 698.46] },
  { bass: 130.81, notes: [196.0, 261.63, 329.63, 392.0], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
];

const PROMENADE_CHORDS: ChordDef[] = [
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 369.99], scale: [392.0, 493.88, 587.33, 659.25, 739.99, 783.99, 880.0] },
  { bass: 130.81, notes: [196.0, 246.94, 261.63, 329.63], scale: [392.0, 493.88, 523.25, 587.33, 659.25, 783.99] },
  { bass: 123.47, notes: [196.0, 246.94, 293.66, 392.0], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99] },
  { bass: 110.0, notes: [196.0, 220.0, 261.63, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 369.99], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 739.99] },
  { bass: 164.81, notes: [196.0, 246.94, 293.66, 329.63], scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99] },
  { bass: 130.81, notes: [196.0, 261.63, 293.66, 329.63], scale: [392.0, 440.0, 523.25, 587.33, 659.25, 783.99] },
  { bass: 146.83, notes: [220.0, 293.66, 369.99, 440.0], scale: [440.0, 493.88, 587.33, 659.25, 739.99, 880.0] },
];

const NOCTURNE_CHORDS: ChordDef[] = [
  { bass: 73.42, notes: [146.83, 185.0, 220.0, 277.18], scale: [293.66, 369.99, 440.0, 493.88, 554.37, 587.33, 659.25] },
  { bass: 92.5, notes: [146.83, 185.0, 220.0, 293.66], scale: [293.66, 369.99, 440.0, 493.88, 587.33, 659.25] },
  { bass: 98.0, notes: [146.83, 196.0, 246.94, 293.66], scale: [293.66, 369.99, 392.0, 493.88, 587.33, 659.25] },
  { bass: 110.0, notes: [164.81, 196.0, 220.0, 277.18], scale: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25] },
  { bass: 123.47, notes: [185.0, 220.0, 246.94, 293.66], scale: [293.66, 369.99, 440.0, 493.88, 587.33, 659.25] },
  { bass: 98.0, notes: [146.83, 196.0, 246.94, 329.63], scale: [293.66, 329.63, 392.0, 493.88, 587.33] },
  { bass: 82.41, notes: [164.81, 196.0, 246.94, 293.66], scale: [329.63, 369.99, 392.0, 493.88, 587.33] },
  { bass: 110.0, notes: [164.81, 220.0, 277.18, 329.63], scale: [329.63, 369.99, 440.0, 554.37, 659.25] },
];

const C_BRIGHT_CHORDS: ChordDef[] = [
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], scale: [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1046.5] },
  { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0], scale: [523.25, 587.33, 659.25, 783.99, 880.0] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], scale: [523.25, 587.33, 659.25, 698.46, 880.0] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 392.0], scale: [493.88, 587.33, 659.25, 783.99, 880.0] },
  { bass: 130.81, notes: [261.63, 329.63, 392.0, 523.25], scale: [523.25, 659.25, 783.99, 880.0, 1046.5] },
  { bass: 146.83, notes: [220.0, 261.63, 293.66, 349.23], scale: [523.25, 587.33, 659.25, 783.99, 880.0] },
  { bass: 87.31, notes: [174.61, 220.0, 261.63, 349.23], scale: [523.25, 587.33, 698.46, 783.99, 880.0] },
  { bass: 98.0, notes: [196.0, 246.94, 293.66, 349.23], scale: [493.88, 587.33, 698.46, 783.99, 987.77] },
];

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

class ChristmasMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private wetBus: GainNode | null = null;
  private stringFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private timer = 0;
  private bar = 0;
  private selectedIndex = 0;
  private activeIndex = 0;
  private volume = 0.78;
  private playing = false;
  private previewing = false;
  private motif: number[] = [0, 2, 4, 2, 5, 4, 2, 1];
  private onTrackChange?: (info: MusicTrackInfo) => void;
  private audioEl: HTMLAudioElement | null = null;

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
    if (this.audioEl && this.playing && !this.previewing) {
      this.audioEl.volume = Math.max(0, Math.min(1, this.volume * 0.85));
    }
    if (this.masterGain && this.ctx && this.playing && !this.previewing) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.0001, this.volume * 0.92), this.ctx.currentTime, 0.08);
    }
  }

  private createHallReverb(ctx: AudioContext): ConvolverNode {
    const duration = 1.6;
    const rate = ctx.sampleRate;
    const length = Math.floor(rate * duration);
    const impulse = ctx.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2.8);
        data[i] = (Math.random() * 2 - 1) * decay * 0.45;
      }
    }
    const convolver = ctx.createConvolver();
    convolver.buffer = impulse;
    return convolver;
  }

  private ensureAudio(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 0.92;
      this.dryBus.connect(this.masterGain);

      this.wetBus = this.ctx.createGain();
      this.wetBus.gain.value = 0.36;
      const reverb = this.createHallReverb(this.ctx);
      const reverbFilter = this.ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 3400;
      this.wetBus.connect(reverb);
      reverb.connect(reverbFilter);
      reverbFilter.connect(this.masterGain);

      this.stringFilter = this.ctx.createBiquadFilter();
      this.stringFilter.type = 'lowpass';
      this.stringFilter.frequency.value = 1100;
      this.stringFilter.Q.value = 0.65;
      this.stringFilter.connect(this.dryBus);
      this.stringFilter.connect(this.wetBus);

      const nLen = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const d = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nLen; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.ctx;
  }

  private startPlayback(idx: number, isPreview: boolean): boolean {
    const info = CHRISTMAS_TRACKS[idx];
    this.activeIndex = idx;
    this.playing = true;
    this.previewing = isPreview;
    this.bar = 0;

    // Stop any previously active synth timer / audio element cleanly
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
    }

    if (info.audioFile && typeof window !== 'undefined') {
      const base = `${(import.meta.env.BASE_URL || './').replace(/\/?$/, '/')}assets/audio/`;
      if (!this.audioEl) {
        this.audioEl = new Audio();
        this.audioEl.loop = true;
        this.audioEl.preload = 'auto';
      }
      this.audioEl.src = `${base}${info.audioFile}`;
      this.audioEl.loop = true;
      this.audioEl.volume = isPreview
        ? Math.max(0.55, this.volume) * 0.9
        : Math.max(0.05, this.volume) * 0.85;
      this.audioEl.play().catch(() => {});
      this.onTrackChange?.(this.getCurrentTrack());
      return true;
    }

    const ctx = this.ensureAudio();
    if (!ctx || !this.masterGain) return false;
    this.evolveMotif();

    const targetGain = isPreview ? Math.max(0.48, this.volume) * 0.95 : Math.max(0.05, this.volume) * 0.92;

    const launch = () => {
      if (!this.playing || !this.ctx || !this.masterGain) return;
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.08);
      this.scheduleLoop();
      this.onTrackChange?.(this.getCurrentTrack());
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(launch).catch(launch);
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

  /**
   * Immediately plays any song loudly & clearly for previewing inside the Music Picker,
   * even if background music is currently turned Off or AudioContext was suspended.
   */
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
    this.bar = 0;
    this.evolveMotif();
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
    this.bar = 0;
    this.evolveMotif();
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
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.14);
    }
  }

  private scheduleLoop(): void {
    if (this.timer) {
      window.clearInterval(this.timer);
      this.timer = 0;
    }
    const info = CHRISTMAS_TRACKS[this.activeIndex];
    const barMs = (60 / info.tempo) * info.beatsPerBar * 1000;
    this.playBar();
    this.timer = window.setInterval(() => this.playBar(), barMs);
  }

  private evolveMotif(): void {
    const templates = [
      [0, 2, 4, 2, 5, 4, 2, 1],
      [4, 5, 4, 2, 0, 2, 3, 2],
      [2, 4, 5, 6, 4, 2, 1, 0],
      [0, 1, 2, 4, 3, 2, 4, 5],
      [5, 4, 2, 4, 3, 1, 2, 0],
      [0, 2, 3, 5, 6, 4, 2, 0],
      [6, 4, 5, 3, 4, 2, 1, 2],
    ];
    const base = templates[Math.floor(Math.random() * templates.length)];
    this.motif = base.map((step) =>
      Math.random() < 0.25 ? Math.max(0, Math.min(6, step + (Math.random() < 0.5 ? 1 : -1))) : step
    );
  }

  private playStringNote(freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || !this.stringFilter) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, at);
    osc2.frequency.setValueAtTime(freq, at);
    osc1.detune.setValueAtTime(-4, at);
    osc2.detune.setValueAtTime(4.5, at);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + Math.min(0.28, dur * 0.22));
    g.gain.setTargetAtTime(0.0001, at + dur * 0.72, 0.26);

    osc1.connect(g);
    osc2.connect(g);
    g.connect(this.stringFilter);

    osc1.start(at);
    osc2.start(at);
    osc1.stop(at + dur + 0.8);
    osc2.stop(at + dur + 0.8);
  }

  private playBrassHorn(freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, at);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900, at);
    lp.frequency.exponentialRampToValueAtTime(2100, at + 0.08);
    lp.frequency.exponentialRampToValueAtTime(750, at + dur);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.1);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.dryBus);
    g.connect(this.wetBus);
    osc.start(at);
    osc.stop(at + dur + 0.16);
  }

  private playFeltPiano(freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    osc.type = 'triangle';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    harm.frequency.setValueAtTime(freq * 2, at);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, at);
    lp.frequency.exponentialRampToValueAtTime(680, at + dur);

    const hGain = this.ctx.createGain();
    hGain.gain.value = 0.25;

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.22);

    osc.connect(lp);
    harm.connect(hGain);
    hGain.connect(lp);
    lp.connect(g);
    g.connect(this.dryBus);
    g.connect(this.wetBus);

    osc.start(at);
    harm.start(at);
    osc.stop(at + dur + 0.3);
    harm.stop(at + dur + 0.3);
  }

  private playCelesta(freq: number, at: number, peak: number, bright = false): void {
    if (!this.ctx || !this.dryBus || !this.wetBus) return;
    const osc = this.ctx.createOscillator();
    const shimmer = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const sGain = this.ctx.createGain();

    osc.type = 'sine';
    shimmer.type = bright ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, at);
    shimmer.frequency.setValueAtTime(freq * (bright ? 3.002 : 2.002), at);

    sGain.gain.setValueAtTime(bright ? 0.16 : 0.18, at);
    sGain.gain.exponentialRampToValueAtTime(0.001, at + 0.45);

    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 1.35);

    osc.connect(g);
    shimmer.connect(sGain);
    sGain.connect(g);
    g.connect(this.dryBus);
    g.connect(this.wetBus);

    osc.start(at);
    shimmer.start(at);
    osc.stop(at + 1.45);
    shimmer.stop(at + 0.55);
  }

  private playSoftSleighShake(at: number, peak: number): void {
    if (!this.ctx || !this.noiseBuffer || !this.dryBus || !this.wetBus) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 6400 + Math.random() * 1400;
    bp.Q.value = 3.0;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.dryBus);
    g.connect(this.wetBus);
    src.start(at);
    src.stop(at + 0.16);
  }

  private playBass(freq: number, at: number, dur: number, peak: number): void {
    if (!this.ctx || !this.dryBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(this.dryBus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  private playBar(): void {
    if (!this.playing || !this.ctx) return;
    const info = CHRISTMAS_TRACKS[this.activeIndex];
    const suite = SUITES[info.style];
    const beat = 60 / info.tempo;
    const barLen = beat * info.beatsPerBar;
    const now = this.ctx.currentTime + 0.03;

    if (!this.previewing && this.bar > 0 && this.bar % 24 === 0) {
      this.nextTrack();
      return;
    }

    const section = Math.floor(this.bar / 8) % 3;
    const local = this.bar % 8;
    if (local === 0 && this.bar > 0) this.evolveMotif();

    const chord = suite[local];
    const isEpic = info.style === 'march' || info.style === 'fanfare' || info.style === 'sleighride' || info.style === 'speedway';
    const isBright = info.style === 'musicbox' || info.style === 'polka' || info.style === 'jig' || info.style === 'carol' || info.style === 'regatta' || info.style === 'bakery' || info.style === 'hoedown';

    // 1. Warm silky string chord pad
    const padGain = isEpic ? 0.052 : section === 1 ? 0.044 : 0.034;
    chord.notes.forEach((hz, i) => {
      const octaveMul = section === 1 && i === 3 ? 2 : 1;
      this.playStringNote(hz * octaveMul, now + i * 0.03, barLen * 0.96, padGain);
    });

    // Optional warm brass chords on Fanfare / March / Sleighride / Speedway
    if (isEpic && (section === 1 || local === 0 || local === 4)) {
      this.playBrassHorn(chord.notes[0], now, beat * 1.4, 0.048);
      this.playBrassHorn(chord.notes[2], now, beat * 1.4, 0.04);
    }

    // 2. Bass anchor customized per style
    this.playBass(chord.bass, now, beat * (info.style === 'polka' || info.style === 'march' || info.style === 'hoedown' || info.style === 'speedway' ? 0.7 : 1.8), 0.13);
    if (info.style === 'polka' || info.style === 'march' || info.style === 'sleighride' || info.style === 'hoedown' || info.style === 'speedway') {
      this.playBass(chord.bass * 1.498, now + beat * 1, beat * 0.65, 0.095);
      this.playBass(chord.bass, now + beat * 2, beat * 0.75, 0.125);
      this.playBass(chord.bass * 1.498, now + beat * 3, beat * 0.65, 0.095);
    } else if (info.beatsPerBar === 4 && section !== 2) {
      this.playBass(chord.bass * (local % 2 === 0 ? 1.5 : 1), now + beat * 2, beat * 1.4, 0.08);
    }

    // 3. Flowing harp / felt-piano arpeggios
    const arpSteps = info.beatsPerBar === 3 ? 6 : 8;
    const stepDur = barLen / arpSteps;
    for (let i = 0; i < arpSteps; i++) {
      if (info.style === 'nocturne' && i % 3 === 2 && local % 2 === 1) continue;
      if (info.style === 'lullaby' && i % 2 === 1) continue;
      const patternIdx = info.beatsPerBar === 3 ? [0, 1, 2, 3, 2, 1][i] : [0, 2, 1, 3, 2, 3, 1, 2][i];
      const hz = chord.notes[patternIdx % chord.notes.length] * (i >= arpSteps - 2 && section === 1 ? 2 : 1);
      const dyn = (i === 0 ? 0.095 : 0.068) * (0.88 + Math.random() * 0.22);
      this.playFeltPiano(hz, now + i * stepDur, beat * 1.25, dyn);
    }

    // 4. Expressive lyrical celesta / music-box / bell lead
    const scale = chord.scale;
    const phraseDensity =
      info.style === 'nocturne' || info.style === 'lullaby' ? 2
      : info.style === 'jig' || info.style === 'polka' || info.style === 'sleighride' || info.style === 'hoedown' || info.style === 'speedway' ? 5
      : 4;

    for (let slot = 0; slot < phraseDensity; slot++) {
      const beatPos =
        info.beatsPerBar === 3
          ? [0, 0.75, 1.5, 2.0, 2.5][slot]
          : [0, 0.75, 1.5, 2.25, 3.0][slot];
      const motifIdx = (local * 2 + slot) % this.motif.length;
      const deg = (this.motif[motifIdx] + (section === 1 ? 1 : 0)) % scale.length;
      const vel = (slot === 0 ? 0.13 : 0.095) * (section === 2 ? 0.85 : 1);
      this.playCelesta(scale[deg], now + beatPos * beat, vel, isBright);
    }

    // 5. Brushed sleigh bells ONLY on holiday songs!
    if (info.isHoliday && (info.style === 'promenade' || info.style === 'sleighride' || info.style === 'march' || info.style === 'polka' || info.style === 'jig')) {
      const bellBeats = info.beatsPerBar === 3 ? [1, 2] : [0.5, 1, 1.5, 2.5, 3, 3.5];
      for (const b of bellBeats) {
        this.playSoftSleighShake(now + b * beat, 0.048);
      }
    }

    this.bar++;
  }
}

export const christmasMusic = new ChristmasMusicEngine();
