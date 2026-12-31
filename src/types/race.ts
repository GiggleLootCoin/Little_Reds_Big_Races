export type RaceThemeId =
  | 'safari'           // 01 Camel Racing
  | 'lilymarsh'        // 02 Frog Racing
  | 'dog_park'         // 03 Dog Racing
  | 'dirtarena'        // 04 Monster Truck Racing
  | 'suburbia'         // 05 Amazon Delivery Racing
  | 'dragonpeak'       // 06 Dragon Racing
  | 'turtle_park'      // 07 Roller-Skating Turtle Racing
  | 'skyway'           // 08 UFO Racing (Human Pilots Only)
  | 'balloon_fest'     // 09 Hot-Air Balloon Racing
  | 'airship_harbor'   // 10 Airship Racing
  | 'pirate_cove'      // 11 Pirate Ship Racing
  | 'jungle'           // 12 Gorilla Racing
  | 'laundry'          // 13 Washing Machine Racing
  | 'pasture'          // 14 Horse Racing
  | 'cow_pasture'      // 15 Cow Racing
  | 'fox_woods'        // 16 Fox Racing
  | 'tiger_wilds'      // 17 Tiger Racing
  | 'uber_city'        // 18 Uber Eats Delivery Racing
  | 'speedway'         // 19 Classic Car Racing
  | 'mug_cafe'         // 20 Mug Racing
  | 'cat_garden'       // 21 Cat Racing
  | 'unicorn_kingdom'  // 22 Unicorn Racing
  | 'vacuum_house'     // 23 Vacuum Cleaner Racing
  | 'kitchen'          // 24 Toaster Racing
  | 'kettle_teahouse'  // 25 Kettle Racing
  | 'ice_cream_coast'  // 26 Ice Cream Van Racing
  | 'banana_run'       // 27 Banana Racing
  | 'doughnut_bakery'  // 28 Doughnut Racing
  | 'milk_express'     // 29 Milk Carton Racing
  | 'panda_grove'      // 30 Panda Racing
  | 'wizard_spire'     // 31 Wizard Racing
  | 'detective_alley'  // 32 Detective Racing
  | 'candle_speedway'  // 33 Candle Racing
  | 'supercar_gp';     // 34 Supercar Racing

export type RacerCategoryId =
  | 'animals'
  | 'fantasy'
  | 'vehicles'
  | 'appliances'
  | 'water';

export type RacerArchetypeId =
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
  | 'panda'
  | 'dragon'
  | 'ufo_human'
  | 'hot_air_balloon'
  | 'airship'
  | 'root_tree'
  | 'smoking_tree'
  | 'mushroom'
  | 'banana'
  | 'doughnut'
  | 'wizard'
  | 'detective'
  | 'gnome'
  | 'robot'
  | 'monster'
  | 'monster_truck'
  | 'classic_car'
  | 'sports_car'
  | 'supercar'
  | 'vintage_racer'
  | 'delivery_van'
  | 'food_car'
  | 'ice_cream_van'
  | 'candle_car'
  | 'go_kart'
  | 'tractor'
  | 'bicycle'
  | 'skateboard'
  | 'shopping_cart'
  | 'lawn_mower'
  | 'washing_machine'
  | 'vacuum'
  | 'toaster'
  | 'kettle'
  | 'milk_carton'
  | 'coffee_mug'
  | 'fridge'
  | 'food_mixer'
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
  | 'Fantasy & Aerial Racing'
  | 'Fantasy & Imaginative'
  | 'Vehicle & Delivery Racing'
  | 'Appliance & Household'
  | 'Sea Racing';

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
  | 'carnival'
  | 'speedway';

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
