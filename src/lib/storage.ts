import { DEFAULT_NAMES, EVENT_MAP, STARTER_PRESETS } from '../data/events';
import { RACER_ARCHETYPE_MAP } from '../data/racers';
import type { PersistedState, RaceThemeId, RacerLineupMode } from '../types/race';
import { migrateLegacyTrackSlug } from './racingMusic';

const STORAGE_KEY = 'little_reds_big_races_v3';
const PREV_STORAGE_KEY = 'little_reds_big_races_v2';
const LEGACY_STORAGE_KEY = 'little_reds_big_races_v1';

const LEGACY_EVENT_MIGRATION: Record<string, RaceThemeId> = {
  glacier: 'pirate_cove',
  gnomegarden: 'fox_woods',
  cyberlab: 'skyway',
  regatta: 'pirate_cove',
  anything_goes: 'safari',
  chaos_carnival: 'ice_cream_coast',
  snowman: 'safari',
  snowstorm: 'safari',
  polarbear: 'dog_park',
  penguin: 'pirate_cove',
  sleigh: 'skyway',
  northpole: 'fox_woods',
  santa: 'dragonpeak',
  reindeer: 'safari',
  nutcracker: 'kitchen',
  gift: 'suburbia',
  caroler: 'ice_cream_coast',
  bells: 'ice_cream_coast',
  market: 'suburbia',
  cupcake: 'mug_cafe',
  candy: 'ice_cream_coast',
  firewood: 'fox_woods',
  train: 'speedway',
  workshop: 'skyway',
  hotchocolate: 'mug_cafe',
  forest: 'jungle',
  duck: 'lilymarsh',
  turkey: 'cow_pasture',
  car: 'speedway',
  horse: 'pasture',
  pony: 'pasture',
};

export function getDefaultState(): PersistedState {
  const now = Date.now();
  return {
    activeNames: DEFAULT_NAMES.slice(),
    savedLists: STARTER_PRESETS.map((preset, idx) => ({
      id: `preset-${idx}`,
      title: preset.title,
      names: preset.names.slice(),
      updatedAt: now - idx * 1000,
    })),
    selectedEventId: 'safari',
    racerLineupMode: 'category_mix',
    durationSec: 600,
    maxParticipants: 30,
    randomSampleFromPool: true,
    avoidDuplicates: true,
    cameraMode: 'broadcast',
    lightingMode: 'auto',
    qualityTier: 'auto',
    audio: {
      muted: false,
      sfxMuted: false,
      musicMuted: false,
      volume: 0.78,
      selectedTrackId: 'safari-sunbeat',
    },
    history: [],
  };
}

function migrateLineupMode(mode: unknown): RacerLineupMode {
  if (mode === 'category_mix' || mode === 'anything_goes') return mode;
  if (typeof mode === 'string' && RACER_ARCHETYPE_MAP[mode as keyof typeof RACER_ARCHETYPE_MAP]) {
    return mode as RacerLineupMode;
  }
  return 'category_mix';
}

export function loadPersistedState(): PersistedState {
  const fallback = getDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const v3Raw = window.localStorage.getItem(STORAGE_KEY);
    const raw = v3Raw || window.localStorage.getItem(PREV_STORAGE_KEY) || window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return fallback;
    const isMigratingFromOlder = !v3Raw;
    const parsed = JSON.parse(raw) as Partial<PersistedState> & { selectedEventId?: string };

    const validNames = Array.isArray(parsed.activeNames)
      ? parsed.activeNames.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
      : fallback.activeNames;

    const rawEventId = parsed.selectedEventId || fallback.selectedEventId;
    const resolvedEventId: RaceThemeId = EVENT_MAP[rawEventId as RaceThemeId]
      ? (rawEventId as RaceThemeId)
      : LEGACY_EVENT_MIGRATION[rawEventId] || fallback.selectedEventId;

    return {
      activeNames: validNames.length > 0 ? validNames : fallback.activeNames,
      savedLists:
        Array.isArray(parsed.savedLists) && parsed.savedLists.length > 0
          ? parsed.savedLists
          : fallback.savedLists,
      selectedEventId: resolvedEventId,
      racerLineupMode: migrateLineupMode(parsed.racerLineupMode),
      durationSec:
        typeof parsed.durationSec === 'number' && !(isMigratingFromOlder && parsed.durationSec === 30)
          ? Math.max(5, Math.min(7200, Math.round(parsed.durationSec)))
          : fallback.durationSec,
      maxParticipants:
        typeof parsed.maxParticipants === 'number'
          ? Math.max(2, Math.min(100, Math.round(parsed.maxParticipants)))
          : fallback.maxParticipants,
      randomSampleFromPool:
        typeof parsed.randomSampleFromPool === 'boolean'
          ? parsed.randomSampleFromPool
          : fallback.randomSampleFromPool,
      avoidDuplicates:
        typeof parsed.avoidDuplicates === 'boolean'
          ? parsed.avoidDuplicates
          : fallback.avoidDuplicates,
      cameraMode: parsed.cameraMode || fallback.cameraMode,
      lightingMode:
        parsed.lightingMode === 'day' || parsed.lightingMode === 'night' || parsed.lightingMode === 'auto'
          ? parsed.lightingMode
          : fallback.lightingMode,
      qualityTier:
        parsed.qualityTier === 'high' ||
        parsed.qualityTier === 'balanced' ||
        parsed.qualityTier === 'performance' ||
        parsed.qualityTier === 'auto'
          ? parsed.qualityTier
          : fallback.qualityTier,
      audio: {
        muted: Boolean(parsed.audio?.muted),
        sfxMuted:
          typeof parsed.audio?.sfxMuted === 'boolean'
            ? parsed.audio.sfxMuted
            : Boolean(parsed.audio?.muted),
        musicMuted:
          typeof parsed.audio?.musicMuted === 'boolean'
            ? parsed.audio.musicMuted
            : false,
        volume:
          typeof parsed.audio?.volume === 'number'
            ? Math.max(0, Math.min(1, parsed.audio.volume))
            : fallback.audio.volume,
        selectedTrackId: migrateLegacyTrackSlug(parsed.audio?.selectedTrackId),
      },
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, 25) : [],
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}
