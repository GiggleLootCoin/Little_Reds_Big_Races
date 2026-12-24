export type RaceThemeId =
  | 'snowman'
  | 'gingerbread'
  | 'elf'
  | 'donkey'
  | 'santa'
  | 'sleigh'
  | 'caroler'
  | 'turkey'
  | 'gifts'
  | 'candy'
  | 'reindeer'
  | 'penguin'
  | 'polarbear'
  | 'tree'
  | 'cake'
  | 'train'
  | 'market'
  | 'unicorn'
  | 'duck'
  | 'car'
  | 'nutcracker';

export type RacePhase =
  | 'title'
  | 'ready'
  | 'countdown'
  | 'racing'
  | 'paused'
  | 'finished';

export type CameraMode = 'broadcast' | 'drone' | 'side' | 'hero';

export type RaceDramaStyle =
  | 'photo-finish'
  | 'late-comeback'
  | 'pack-battle'
  | 'front-duel';

export type EventCategory =
  | 'Holiday Classics'
  | 'Village & Sweets'
  | 'Animal Derby'
  | 'Fantasy & Speed';

export interface RaceEventDef {
  id: RaceThemeId;
  name: string;
  shortName: string;
  category: EventCategory;
  isHoliday?: boolean;
  tagline: string;
  description: string;
  accentHex: string;
  secondaryHex: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  groundHex: string;
  trackHex: string;
  cardGradient: string;
  isFeatured?: boolean;
  startCallout: string;
  soundProfile: 'sleigh' | 'bakery' | 'bells' | 'hoof' | 'sparkle' | 'splash' | 'engine' | 'turkey' | 'chime' | 'penguin' | 'polarbear' | 'ice' | 'santa' | 'caroler' | 'market' | 'gift' | 'candy' | 'workshop' | 'reindeer' | 'forest' | 'steam' | 'cupcake' | 'unicorn' | 'nutcracker';
}

export interface SavedNameList {
  id: string;
  title: string;
  names: string[];
  updatedAt: number;
}

export interface RacerSlot {
  laneIndex: number; // 0-based
  displayNumber: number; // 1-based lane number
  name: string;
  colorHex: string;
  secondaryColorHex: string;
  isWinner: boolean;
}

export interface RaceWinnerResult {
  winner: RacerSlot;
  eventId: RaceThemeId;
  eventName: string;
  durationSec: number;
  totalRacers: number;
  poolSize: number;
  drawCode: string;
  dramaStyle: RaceDramaStyle;
  timestamp: number;
  finishOrder: RacerSlot[];
}

export interface RaceHistoryItem {
  id: string;
  winnerName: string;
  laneNumber: number;
  eventId: RaceThemeId;
  eventName: string;
  totalRacers: number;
  durationSec: number;
  timestamp: number;
  drawCode: string;
}

export interface AudioSettings {
  muted: boolean; // legacy master / SFX mirror
  sfxMuted?: boolean;
  musicMuted?: boolean;
  volume: number; // 0..1
  selectedTrackId?: string;
}

export type LightingMode = 'auto' | 'day' | 'night';

export type QualityTier = 'auto' | 'high' | 'balanced' | 'performance';

export type ResolvedQualityTier = 'high' | 'balanced' | 'performance';

export interface ResolvedQualityProfile {
  tier: ResolvedQualityTier;
  useComposer: boolean;
  dprCap: number;
  shadowMapSize: 0 | 512 | 1024 | 2048;
  terrainSegmentsX: number;
  terrainSegmentsZ: number;
  particleScale: number;
  castShadowMaxLanes: number;
  maxAnisotropy: number;
}

export interface PersistedState {
  activeNames: string[];
  savedLists: SavedNameList[];
  selectedEventId: RaceThemeId;
  durationSec: number;
  maxParticipants: number;
  randomSampleFromPool: boolean;
  avoidDuplicates: boolean;
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  qualityTier?: QualityTier;
  audio: AudioSettings;
  history: RaceHistoryItem[];
}
