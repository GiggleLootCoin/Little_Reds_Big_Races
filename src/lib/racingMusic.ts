import type { RaceThemeId } from '../types/race';

/**
 * 100% Original Procedural Web Audio Racing & Adventure Soundtrack Engine
 * for Little Red's Big Races.
 *
 * Zero third-party recordings, zero holiday/Christmas carols, zero external CDN calls.
 * Built with lookahead scheduling, stereo hall reverb, basslines, chords, arpeggios,
 * melody leads, and crisp percussion voices across 18 year-round racing tracks.
 */

export type MusicCategory = 'All-Action' | 'Adventure' | 'Playful' | 'Orchestral';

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

interface InternalTrackDef extends MusicTrackInfo {
  scale: number[]; // MIDI offsets from root
  rootMidi: number;
  progression: number[][]; // chord degree arrays
  melodyPattern: number[]; // step indexes into scale (-1 = rest)
  bassPattern: number[]; // 16-step bass pattern
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  drumStyle: 'rock' | 'funk' | 'march' | 'electro' | 'island' | 'swing';
}

export const RACING_TRACKS: MusicTrackInfo[] = [
  {
    slug: 'turbo-grand-prix',
    title: 'Turbo Grand Prix Anthem',
    category: 'All-Action',
    feel: '132 BPM · High-Octane Synth Brass',
    bpm: 132,
    description: 'Pumping championship basslines and soaring brass synth hooks built for wheel-to-wheel finishes.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'safari-sunbeat',
    title: 'Safari Sunbeat Sprint',
    category: 'Adventure',
    feel: '124 BPM · Marimba & Desert Percussion',
    bpm: 124,
    description: 'Warm marimba syncopations and driving savanna drums made for camels, giraffes, and oasis chases.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'pirate-high-seas',
    title: 'High Seas Buccaneer Reel',
    category: 'Adventure',
    feel: '128 BPM · 6/8 Ocean Horntrumpet',
    bpm: 128,
    description: 'Rolling shanty-style brass chords and crisp snare snaps as ships carve sunlit ocean waves.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'kitchen-bounce',
    title: 'Countertop Bounce',
    category: 'Playful',
    feel: '126 BPM · Pop-Up Pluck & Pizzicato',
    bpm: 126,
    description: 'Sprightly staccato plucks and cheerful chimes perfect for toasters, mugs, and vacuums.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'cyber-robo-pulse',
    title: 'Neon Robo Overdrive',
    category: 'All-Action',
    feel: '138 BPM · Electro Arpeggio',
    bpm: 138,
    description: 'Crisp synthwave arpeggios and punchy electronic drums for robots and human UFOs.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'emerald-marsh-groove',
    title: 'Emerald Lily Groove',
    category: 'Playful',
    feel: '116 BPM · Steelpan & Pond Bounce',
    bpm: 116,
    description: 'Breezy bell-mallet melodies and cheerful hops designed for frogs, snails, and skate-turtles.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'barnyard-hoedown',
    title: 'Sunny Meadow Stampede',
    category: 'Playful',
    feel: '130 BPM · Country Pluck Dash',
    bpm: 130,
    description: 'Upbeat acoustic-style strums and energetic claps for pups, cows, pigs, and derby horses.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'jungle-drum-chase',
    title: 'Treetop Waterfall Run',
    category: 'Adventure',
    feel: '134 BPM · Tribal Rhythm & Flute',
    bpm: 134,
    description: 'Energetic toms, woodblock syncopation, and bright lead calls through ancient stone ruins.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'glacier-aurora-synth',
    title: 'Crystal Fjord Horizon',
    category: 'Orchestral',
    feel: '118 BPM · Shimmering Bells & Pad',
    bpm: 118,
    description: 'Year-round crisp crystalline bells over lush major chords for polar bears, penguins, and huskies.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'dragonfire-orchestral',
    title: 'Dragonfire Canyon Finale',
    category: 'Orchestral',
    feel: '136 BPM · Heroic Orchestral Brass',
    bpm: 136,
    description: 'Bold heroic brass intervals and thundering timpani pulses for winged dragons and dinos.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'skyway-cloud-glide',
    title: 'Cloudtop Balloon Glide',
    category: 'Orchestral',
    feel: '114 BPM · Uplifting Sky Strings',
    bpm: 114,
    description: 'Soaring sunlit harmonies as hot air balloons, airships, and human-piloted saucers climb.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'gnome-meadow-folk',
    title: 'Enchanted Root Sprint',
    category: 'Playful',
    feel: '122 BPM · Whimsical Flute & Harp',
    bpm: 122,
    description: 'Lighthearted woodland pipes and bouncy basslines for running trees, mushrooms, and gnomes.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'mud-bowl-rock',
    title: 'Monster Mud Crunch',
    category: 'All-Action',
    feel: '126 BPM · Heavy Stadium Groove',
    bpm: 126,
    description: 'Chunky distorted synth riffs and stadium kick drums for monster trucks and tractors.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'main-street-cruiser',
    title: 'Main Street Express',
    category: 'Playful',
    feel: '120 BPM · Retro Arcade Funk',
    bpm: 120,
    description: 'Clean slap-style synth bass and sunny electric piano riffs for couriers, bikes, and carts.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'suds-hallway-funk',
    title: 'Spin-Cycle Boogie',
    category: 'Playful',
    feel: '124 BPM · Bubbly Disco Synth',
    bpm: 124,
    description: 'Cheerful disco octave basslines for smiley vacuums, washing machines, and fridges.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'marina-regatta-breeze',
    title: 'Marina Bay Regatta',
    category: 'Adventure',
    feel: '122 BPM · Coastal Synth Yacht-Pop',
    bpm: 122,
    description: 'Bright coastal leads and crisp hi-hats celebrating speedboats carving harbor water.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'anything-goes-fanfare',
    title: 'Victory Podium Parade',
    category: 'All-Action',
    feel: '130 BPM · Grand Championship March',
    bpm: 130,
    description: 'Triumphant major-key fanfare built for cross-category chaos heats and trophy runs.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
  {
    slug: 'carnival-boardwalk-rag',
    title: 'Boardwalk Carnival Rag',
    category: 'Playful',
    feel: '132 BPM · Sunny Calliope & Ragtime',
    bpm: 132,
    description: 'Jubilant calliope-bright leads and bouncing carnival brass for mix-up boardwalk races.',
    sourceTag: 'Original Procedural',
    durationLabel: 'Seamless Loop',
  },
];

const INTERNAL_DEFS: Record<string, InternalTrackDef> = {
  'turbo-grand-prix': {
    ...RACING_TRACKS[0],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 62, // D4
    progression: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]],
    melodyPattern: [0, 2, 4, 7, -1, 6, 4, 2, 4, 5, 7, -1, 9, 7, 5, 4],
    bassPattern: [0, 0, -1, 0, 0, -1, 4, 2, 5, 5, -1, 5, 3, 3, 4, 2],
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumStyle: 'electro',
  },
  'safari-sunbeat': {
    ...RACING_TRACKS[1],
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    rootMidi: 60, // C4
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 1, 2, 4, 2, -1, 4, 5, 4, 2, 1, 0, 2, 4, 5, -1],
    bassPattern: [0, -1, 0, 2, 0, -1, 3, -1, 4, -1, 4, 2, 0, -1, 2, 4],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'island',
  },
  'pirate-high-seas': {
    ...RACING_TRACKS[2],
    scale: [0, 2, 3, 5, 7, 8, 10, 12],
    rootMidi: 62,
    progression: [[0, 2, 4], [5, 7, 9], [6, 8, 10], [4, 6, 8]],
    melodyPattern: [0, 2, 4, 4, 5, 4, 2, 0, 3, 5, 7, 5, 4, 2, 1, 0],
    bassPattern: [0, -1, 4, 0, -1, 4, 5, -1, 2, 6, -1, 4, 0, -1, 4, 2],
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumStyle: 'march',
  },
  'kitchen-bounce': {
    ...RACING_TRACKS[3],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 65, // F4
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 4, 2, 7, -1, 5, 4, 2, 3, 5, 4, 2, 0, 2, 4, -1],
    bassPattern: [0, 7, 0, 4, 3, 7, 3, 5, 4, 7, 4, 2, 0, 4, 7, 4],
    leadWave: 'triangle',
    bassWave: 'triangle',
    drumStyle: 'swing',
  },
  'cyber-robo-pulse': {
    ...RACING_TRACKS[4],
    scale: [0, 2, 3, 5, 7, 10, 12, 14],
    rootMidi: 64, // E4
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyPattern: [0, 4, 2, 6, 4, 7, 5, 2, 0, 5, 3, 6, 4, 7, 6, 4],
    bassPattern: [0, 0, 7, 0, 5, 5, 7, 5, 3, 3, 7, 3, 4, 4, 6, 4],
    leadWave: 'square',
    bassWave: 'sawtooth',
    drumStyle: 'electro',
  },
  'emerald-marsh-groove': {
    ...RACING_TRACKS[5],
    scale: [0, 2, 4, 7, 9, 12, 14, 16],
    rootMidi: 67, // G4
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [1, 3, 5]],
    melodyPattern: [0, -1, 2, 4, 5, -1, 4, 2, 1, 2, 4, -1, 2, 1, 0, -1],
    bassPattern: [0, -1, 2, 0, 3, -1, 5, 3, 4, -1, 2, 4, 1, -1, 2, 0],
    leadWave: 'sine',
    bassWave: 'triangle',
    drumStyle: 'island',
  },
  'barnyard-hoedown': {
    ...RACING_TRACKS[6],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 67,
    progression: [[0, 2, 4], [3, 5, 7], [0, 2, 4], [4, 6, 8]],
    melodyPattern: [0, 2, 4, 4, 5, 4, 2, 0, 2, 4, 7, 5, 4, 2, 0, -1],
    bassPattern: [0, 4, 0, 4, 3, 5, 3, 5, 0, 4, 0, 4, 4, 2, 4, 0],
    leadWave: 'triangle',
    bassWave: 'triangle',
    drumStyle: 'swing',
  },
  'jungle-drum-chase': {
    ...RACING_TRACKS[7],
    scale: [0, 2, 3, 5, 7, 9, 10, 12],
    rootMidi: 62,
    progression: [[0, 2, 4], [6, 8, 10], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 0, 4, 3, -1, 5, 4, 2, 0, 3, 5, 7, 6, 5, 4, -1],
    bassPattern: [0, 0, -1, 0, 6, 6, -1, 4, 4, 4, -1, 2, 0, 2, 4, -1],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'island',
  },
  'glacier-aurora-synth': {
    ...RACING_TRACKS[8],
    scale: [0, 2, 4, 7, 9, 11, 12, 14],
    rootMidi: 64,
    progression: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [5, 7, 9]],
    melodyPattern: [0, 4, 6, 7, -1, 6, 4, 2, 3, 5, 7, -1, 6, 4, 2, 0],
    bassPattern: [0, -1, -1, 4, 0, -1, 2, -1, 3, -1, -1, 5, 4, -1, 2, -1],
    leadWave: 'sine',
    bassWave: 'sine',
    drumStyle: 'electro',
  },
  'dragonfire-orchestral': {
    ...RACING_TRACKS[9],
    scale: [0, 2, 3, 5, 7, 8, 11, 12],
    rootMidi: 57, // A3
    progression: [[0, 2, 4], [5, 7, 9], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 0, 4, 5, 7, -1, 5, 4, 3, 4, 5, 7, 6, 5, 4, -1],
    bassPattern: [0, 0, 0, 4, 5, 5, 5, 4, 4, 4, 2, 4, 0, 0, 4, 2],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    drumStyle: 'rock',
  },
  'skyway-cloud-glide': {
    ...RACING_TRACKS[10],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 60,
    progression: [[0, 2, 4], [5, 7, 9], [3, 5, 7], [4, 6, 8]],
    melodyPattern: [0, -1, 2, 4, 7, -1, 5, 4, 3, 5, 4, 2, 4, -1, 2, 0],
    bassPattern: [0, -1, 4, -1, 5, -1, 2, -1, 3, -1, 5, -1, 4, -1, 2, 4],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'march',
  },
  'gnome-meadow-folk': {
    ...RACING_TRACKS[11],
    scale: [0, 2, 4, 6, 7, 9, 11, 12],
    rootMidi: 65,
    progression: [[0, 2, 4], [1, 3, 5], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 2, 4, 5, 4, 2, 1, -1, 2, 4, 6, 7, 5, 4, 2, 0],
    bassPattern: [0, 4, 0, 4, 1, 5, 1, 5, 4, 2, 4, 2, 0, 4, 2, 0],
    leadWave: 'sine',
    bassWave: 'triangle',
    drumStyle: 'swing',
  },
  'mud-bowl-rock': {
    ...RACING_TRACKS[12],
    scale: [0, 3, 5, 6, 7, 10, 12, 15],
    rootMidi: 55, // G3
    progression: [[0, 2, 4], [4, 6, 8], [3, 5, 7], [0, 2, 4]],
    melodyPattern: [0, 0, -1, 2, 4, 3, 2, 0, 4, 4, -1, 5, 4, 2, 1, 0],
    bassPattern: [0, 0, 0, 0, 4, 4, 4, 4, 3, 3, 3, 3, 0, 0, 4, 2],
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    drumStyle: 'rock',
  },
  'main-street-cruiser': {
    ...RACING_TRACKS[13],
    scale: [0, 2, 4, 7, 9, 11, 12, 14],
    rootMidi: 62,
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [5, 7, 9]],
    melodyPattern: [2, 4, 5, -1, 4, 2, 0, 2, 4, 7, -1, 5, 4, 2, 1, -1],
    bassPattern: [0, -1, 7, 0, 3, -1, 5, 3, 4, -1, 7, 4, 5, -1, 4, 2],
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    drumStyle: 'funk',
  },
  'suds-hallway-funk': {
    ...RACING_TRACKS[14],
    scale: [0, 2, 3, 5, 7, 9, 10, 12],
    rootMidi: 60,
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 2, 4, -1, 6, 4, 2, 0, 3, 5, 7, -1, 5, 4, 2, 4],
    bassPattern: [0, 7, 0, 7, 3, 7, 3, 5, 4, 7, 4, 7, 0, 4, 2, 4],
    leadWave: 'square',
    bassWave: 'triangle',
    drumStyle: 'funk',
  },
  'marina-regatta-breeze': {
    ...RACING_TRACKS[15],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 64,
    progression: [[0, 2, 4], [4, 6, 8], [5, 7, 9], [3, 5, 7]],
    melodyPattern: [4, 5, 7, -1, 4, 2, 4, 5, 7, 9, 7, -1, 5, 4, 2, 0],
    bassPattern: [0, -1, 4, 0, 4, -1, 2, 4, 5, -1, 2, 5, 3, -1, 4, 2],
    leadWave: 'triangle',
    bassWave: 'sine',
    drumStyle: 'island',
  },
  'anything-goes-fanfare': {
    ...RACING_TRACKS[16],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 60,
    progression: [[0, 2, 4], [3, 5, 7], [4, 6, 8], [0, 2, 4]],
    melodyPattern: [0, 2, 4, 7, 7, 5, 4, 2, 3, 5, 7, 9, 7, 5, 4, 7],
    bassPattern: [0, 0, 4, 0, 3, 3, 5, 3, 4, 4, 7, 4, 0, 4, 2, 4],
    leadWave: 'sawtooth',
    bassWave: 'triangle',
    drumStyle: 'march',
  },
  'carnival-boardwalk-rag': {
    ...RACING_TRACKS[17],
    scale: [0, 2, 4, 5, 7, 9, 11, 12],
    rootMidi: 67,
    progression: [[0, 2, 4], [4, 6, 8], [0, 2, 4], [3, 5, 7]],
    melodyPattern: [0, 4, 2, 5, 4, 7, 5, 4, 2, 4, 5, 7, 9, 7, 4, 2],
    bassPattern: [0, 4, 2, 4, 4, 6, 2, 6, 0, 4, 2, 4, 3, 5, 4, 2],
    leadWave: 'square',
    bassWave: 'triangle',
    drumStyle: 'swing',
  },
};

const TRACK_MAP: Record<string, MusicTrackInfo> = RACING_TRACKS.reduce(
  (acc, t) => {
    acc[t.slug] = t;
    return acc;
  },
  {} as Record<string, MusicTrackInfo>
);

const WORLD_RECOMMENDED_TRACK: Record<RaceThemeId, string> = {
  safari: 'safari-sunbeat',
  lilymarsh: 'emerald-marsh-groove',
  dog_park: 'barnyard-hoedown',
  dirtarena: 'mud-bowl-rock',
  suburbia: 'main-street-cruiser',
  dragonpeak: 'dragonfire-orchestral',
  turtle_park: 'marina-regatta-breeze',
  skyway: 'cyber-robo-pulse',
  balloon_fest: 'skyway-cloud-glide',
  airship_harbor: 'anything-goes-fanfare',
  pirate_cove: 'pirate-high-seas',
  jungle: 'jungle-drum-chase',
  laundry: 'suds-hallway-funk',
  pasture: 'barnyard-hoedown',
  cow_pasture: 'barnyard-hoedown',
  fox_woods: 'gnome-meadow-folk',
  tiger_wilds: 'jungle-drum-chase',
  uber_city: 'main-street-cruiser',
  speedway: 'turbo-grand-prix',
  mug_cafe: 'kitchen-bounce',
  cat_garden: 'gnome-meadow-folk',
  unicorn_kingdom: 'glacier-aurora-synth',
  vacuum_house: 'suds-hallway-funk',
  kitchen: 'kitchen-bounce',
  kettle_teahouse: 'kitchen-bounce',
  ice_cream_coast: 'carnival-boardwalk-rag',
};

export function getRecommendedTrackSlug(eventId: RaceThemeId | string): string {
  return WORLD_RECOMMENDED_TRACK[eventId as RaceThemeId] || 'turbo-grand-prix';
}

export function migrateLegacyTrackSlug(slug?: string): string {
  if (slug && TRACK_MAP[slug]) return slug;
  return 'turbo-grand-prix';
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class ProceduralRacingMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private isPlaying = false;
  private previewing = false;
  private shuffleEnabled = true;
  private volume = 0.72;
  private currentSlug = 'turbo-grand-prix';
  private savedSlugBeforePreview: string | null = null;
  private playedSlugs = new Set<string>();
  private onTrackChangeCb: ((track: MusicTrackInfo) => void) | null = null;

  private schedulerTimer = 0;
  private nextStepTime = 0;
  private stepIdx = 0;
  private barCount = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.ctx && this.ctx.state === 'closed') {
      this.ctx = null;
      this.masterGain = null;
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

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.volume * 0.42;

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 6800;

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.ratio.value = 3.5;

        this.masterGain.connect(lp);
        lp.connect(comp);
        comp.connect(this.ctx.destination);

        // Simple lush hall delay feedback send for stereo shimmer
        const delayL = this.ctx.createDelay(0.5);
        delayL.delayTime.value = 0.19;
        const delayFb = this.ctx.createGain();
        delayFb.gain.value = 0.24;
        const revLp = this.ctx.createBiquadFilter();
        revLp.type = 'lowpass';
        revLp.frequency.value = 2400;
        this.reverbSend = this.ctx.createGain();
        this.reverbSend.gain.value = 0.22;

        this.reverbSend.connect(delayL);
        delayL.connect(revLp);
        revLp.connect(delayFb);
        delayFb.connect(delayL);
        revLp.connect(this.masterGain);

        const nLen = Math.floor(this.ctx.sampleRate * 0.25);
        this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
        const data = this.noiseBuffer.getChannelData(0);
        for (let i = 0; i < nLen; i++) {
          data[i] = Math.random() * 2 - 1;
        }
      } catch {
        this.ctx = null;
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setOnTrackChange(cb: (track: MusicTrackInfo) => void): void {
    this.onTrackChangeCb = cb;
  }

  public getCurrentTrack(): MusicTrackInfo {
    return TRACK_MAP[this.currentSlug] || RACING_TRACKS[0];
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
      this.masterGain.gain.setTargetAtTime(this.volume * 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public selectTrack(slug: string, autoStart = false): MusicTrackInfo {
    const clean = migrateLegacyTrackSlug(slug);
    this.savedSlugBeforePreview = null;
    this.currentSlug = clean;
    const info = this.getCurrentTrack();
    if (autoStart) {
      this.start(clean);
    }
    this.onTrackChangeCb?.(info);
    return info;
  }

  public start(slug?: string): boolean {
    if (slug) {
      this.currentSlug = migrateLegacyTrackSlug(slug);
    }
    const ctx = this.ensureContext();
    if (!ctx) return false;
    this.savedSlugBeforePreview = null;
    this.previewing = false;
    this.isPlaying = true;
    this.stepIdx = 0;
    this.barCount = 0;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.scheduleLoop();
    return true;
  }

  public previewTrack(slug: string): void {
    if (!this.previewing && this.savedSlugBeforePreview === null) {
      this.savedSlugBeforePreview = this.currentSlug;
    }
    this.currentSlug = migrateLegacyTrackSlug(slug);
    this.previewing = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.isPlaying = true;
    this.stepIdx = 0;
    this.barCount = 0;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.onTrackChangeCb?.(this.getCurrentTrack());
    this.scheduleLoop();
  }

  public stopPreview(resumeSelectedMusic: boolean): void {
    const prevSlug = this.savedSlugBeforePreview;
    this.savedSlugBeforePreview = null;
    this.previewing = false;
    if (prevSlug) {
      this.currentSlug = prevSlug;
      this.stepIdx = 0;
      this.barCount = 0;
      this.onTrackChangeCb?.(this.getCurrentTrack());
    }
    if (!resumeSelectedMusic) {
      this.stop();
    } else if (this.ctx) {
      this.isPlaying = true;
      this.nextStepTime = this.ctx.currentTime + 0.04;
      this.scheduleLoop();
    }
  }

  public stop(): void {
    this.isPlaying = false;
    this.previewing = false;
    if (this.schedulerTimer) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = 0;
    }
  }

  public nextTrack(): MusicTrackInfo {
    const curIdx = RACING_TRACKS.findIndex((t) => t.slug === this.currentSlug);
    let next: MusicTrackInfo;
    if (this.shuffleEnabled) {
      this.playedSlugs.add(this.currentSlug);
      let pool = RACING_TRACKS.filter((t) => !this.playedSlugs.has(t.slug));
      if (pool.length === 0) {
        this.playedSlugs.clear();
        pool = RACING_TRACKS.filter((t) => t.slug !== this.currentSlug);
      }
      next = pool[Math.floor(Math.random() * pool.length)] || RACING_TRACKS[0];
    } else {
      next = RACING_TRACKS[(curIdx + 1) % RACING_TRACKS.length];
    }
    this.currentSlug = next.slug;
    this.stepIdx = 0;
    this.barCount = 0;
    this.onTrackChangeCb?.(next);
    return next;
  }

  private scheduleLoop(): void {
    if (this.schedulerTimer) {
      window.clearTimeout(this.schedulerTimer);
      this.schedulerTimer = 0;
    }
    if (!this.isPlaying || !this.ctx) return;

    const def = INTERNAL_DEFS[this.currentSlug] || INTERNAL_DEFS['turbo-grand-prix'];
    const stepSec = 60 / def.bpm / 4; // 16th-note resolution

    while (this.nextStepTime < this.ctx.currentTime + 0.14) {
      this.scheduleStep(def, this.stepIdx, this.barCount, this.nextStepTime, stepSec);
      this.nextStepTime += stepSec;
      this.stepIdx++;
      if (this.stepIdx >= 16) {
        this.stepIdx = 0;
        this.barCount++;
        // Auto-DJ advances cleanly every 12 bars if shuffle enabled & not previewing
        if (this.shuffleEnabled && !this.previewing && this.barCount >= 12) {
          this.nextTrack();
          break;
        }
      }
    }

    this.schedulerTimer = window.setTimeout(() => this.scheduleLoop(), 55);
  }

  private scheduleStep(
    def: InternalTrackDef,
    step: number,
    bar: number,
    t0: number,
    stepSec: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const chord = def.progression[bar % def.progression.length];
    const scaleNote = (deg: number) => {
      const len = def.scale.length;
      const oct = Math.floor(deg / len);
      const idx = ((deg % len) + len) % len;
      return def.rootMidi + def.scale[idx] + oct * 12;
    };

    // 1. Melody lead
    const melDeg = def.melodyPattern[step % def.melodyPattern.length];
    if (melDeg >= 0) {
      const lift = bar % 4 === 3 ? 2 : 0;
      const freq = midiToFreq(scaleNote(melDeg + lift) + 12);
      const dur = stepSec * (step % 4 === 0 ? 1.8 : 1.2);
      this.playTone(freq, def.leadWave, t0, dur, 0.16, true);
    }

    // 2. Chord pad / stabs on beat 1 & beat 3
    if (step === 0 || step === 8) {
      for (const deg of chord) {
        const freq = midiToFreq(scaleNote(deg));
        this.playTone(freq, 'triangle', t0, stepSec * 5.2, 0.055, true);
      }
    }

    // 3. Bassline
    const bassDeg = def.bassPattern[step % def.bassPattern.length];
    if (bassDeg >= 0) {
      const bFreq = midiToFreq(scaleNote(bassDeg) - 12);
      this.playTone(bFreq, def.bassWave, t0, stepSec * 1.35, 0.18, false);
    }

    // 4. Drums
    this.scheduleDrum(def.drumStyle, step, t0);
  }

  private playTone(
    freq: number,
    wave: OscillatorType,
    t0: number,
    dur: number,
    peak: number,
    sendReverb: boolean
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    if (sendReverb && this.reverbSend) {
      g.connect(this.reverbSend);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private scheduleDrum(style: InternalTrackDef['drumStyle'], step: number, t0: number): void {
    if (!this.ctx || !this.masterGain) return;

    const kick = step === 0 || step === 8 || (style === 'electro' && (step === 4 || step === 12)) || (style === 'island' && step === 6);
    const snare = step === 4 || step === 12 || (style === 'march' && (step === 7 || step === 14));
    const hat = step % 2 === 0 || (style === 'funk' && step % 4 === 3);

    if (kick) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.09);
      g.gain.setValueAtTime(0.24, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.16);
    }

    if (snare && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.masterGain);
      src.start(t0);
      src.stop(t0 + 0.11);
    }

    if (hat && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 6500;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.036, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.038);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.masterGain);
      src.start(t0);
      src.stop(t0 + 0.05);
    }
  }
}

export const racingMusic = new ProceduralRacingMusicEngine();
