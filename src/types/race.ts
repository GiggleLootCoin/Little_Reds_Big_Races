export type RaceThemeId =
  | 'safari'
  | 'lilymarsh'
  | 'pasture'
  | 'jungle'
  | 'glacier'
  | 'dragonpeak'
  | 'skyway'
  | 'gnomegarden'
  | 'cyberlab'
  | 'speedway'
  | 'dirtarena'
  | 'suburbia'
  | 'kitchen'
  | 'laundry'
  | 'pirate_cove'
  | 'regatta'
  | 'anything_goes'
  | 'chaos_carnival';

export type RacerCategoryId =
  | 'animals'
  | 'fantasy'
  | 'vehicles'
  | 'appliances'
  | 'water';

export type RacerArchetypeId =
  // Animal Racing (25)
  | 'camel'
  | 'frog'
  | 'dog_spaniel'
  | 'dog_husky'
  | 'dog_pug'
  | 'cat'
  | 'horse'
  | 'cow'
  | 'fox'
  | 'tiger'
  | 'gorilla'
  | 'turtle'
  | 'unicorn'
  | 'snail'
  | 'pig'
  | 'chicken'
  | 'duck'
  | 'kangaroo'
  | 'penguin'
  | 'rabbit'
  | 'elephant'
  | 'giraffe'
  | 'dinosaur'
  | 'donkey'
  | 'polarbear'
  // Fantasy & Imaginative (10)
  | 'dragon'
  | 'ufo_human'
  | 'hot_air_balloon'
  | 'airship'
  | 'root_tree'
  | 'smoking_tree'
  | 'mushroom'
  | 'gnome'
  | 'robot'
  | 'monster'
  // Vehicle Racing (13)
  | 'monster_truck'
  | 'classic_car'
  | 'sports_car'
  | 'vintage_racer'
  | 'delivery_van'
  | 'food_car'
  | 'ice_cream_van'
  | 'go_kart'
  | 'tractor'
  | 'bicycle'
  | 'skateboard'
  | 'shopping_cart'
  | 'lawn_mower'
  // Appliance & Household (7)
  | 'washing_machine'
  | 'vacuum'
  | 'toaster'
  | 'kettle'
  | 'coffee_mug'
  | 'fridge'
  | 'food_mixer'
  // Pirate & Water Racing (5)
  | 'pirate_ship'
  | 'sailing_ship'
  | 'speedboat'
  | 'wooden_boat'
  | 'sea_creature';

export type RacerLineupMode = 'category_mix' | 'anything_goes' | RacerArchetypeId;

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
  | 'Animal Racing'
  | 'Fantasy & Imaginative'
  | 'Vehicle Racing'
  | 'Appliance & Household'
  | 'Pirate & Water Racing'
  | 'Anything Goes Championship';

export type WorldSoundProfile =
  | 'safari'
  | 'marsh'
  | 'barnyard'
  | 'jungle'
  | 'glacier'
  | 'dragon'
  | 'skyway'
  | 'garden'
  | 'cyber'
  | 'engine'
  | 'dirt'
  | 'street'
  | 'kitchen'
  | 'appliance'
  | 'pirate'
  | 'splash'
  | 'stadium'
  | 'carnival';

export interface RaceEventDef {
  id: RaceThemeId;
  name: string;
  shortName: string;
  category: EventCategory;
  isWaterTrack?: boolean;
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
  soundProfile: WorldSoundProfile;
  defaultLineup: RacerArchetypeId[];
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
  archetypeId: RacerArchetypeId;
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
  archetypeId?: RacerArchetypeId;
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

export interface PersistedState {
  activeNames: string[];
  savedLists: SavedNameList[];
  selectedEventId: RaceThemeId;
  racerLineupMode: RacerLineupMode;
  durationSec: number;
  maxParticipants: number;
  randomSampleFromPool: boolean;
  avoidDuplicates: boolean;
  cameraMode: CameraMode;
  lightingMode: LightingMode;
  qualityTier: QualityTier;
  audio: AudioSettings;
  history: RaceHistoryItem[];
}
