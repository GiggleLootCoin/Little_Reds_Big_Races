import { DEFAULT_NAMES, EVENT_MAP, STARTER_PRESETS } from '../data/events';
import type { PersistedState } from '../types/race';

const STORAGE_KEY = 'little_reds_big_races_v1';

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
    selectedEventId: 'snowman',
    durationSec: 30,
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
      selectedTrackId: 'snowglobe-waltz',
    },
    history: [],
  };
}

export function loadPersistedState(): PersistedState {
  const fallback = getDefaultState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;

    const validNames = Array.isArray(parsed.activeNames)
      ? parsed.activeNames.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
      : fallback.activeNames;

    return {
      activeNames: validNames.length > 0 ? validNames : fallback.activeNames,
      savedLists: Array.isArray(parsed.savedLists) && parsed.savedLists.length > 0
        ? parsed.savedLists
        : fallback.savedLists,
      selectedEventId: parsed.selectedEventId && EVENT_MAP[parsed.selectedEventId] ? parsed.selectedEventId : fallback.selectedEventId,
      durationSec: typeof parsed.durationSec === 'number'
        ? Math.max(5, Math.min(7200, Math.round(parsed.durationSec)))
        : fallback.durationSec,
      maxParticipants: typeof parsed.maxParticipants === 'number'
        ? Math.max(2, Math.min(100, Math.round(parsed.maxParticipants)))
        : fallback.maxParticipants,
      randomSampleFromPool: typeof parsed.randomSampleFromPool === 'boolean'
        ? parsed.randomSampleFromPool
        : fallback.randomSampleFromPool,
      avoidDuplicates: typeof parsed.avoidDuplicates === 'boolean'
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
        sfxMuted: typeof parsed.audio?.sfxMuted === 'boolean'
          ? parsed.audio.sfxMuted
          : Boolean(parsed.audio?.muted),
        musicMuted: typeof parsed.audio?.musicMuted === 'boolean'
          ? parsed.audio.musicMuted
          : false,
        volume: typeof parsed.audio?.volume === 'number'
          ? Math.max(0, Math.min(1, parsed.audio.volume))
          : fallback.audio.volume,
        selectedTrackId:
          typeof parsed.audio?.selectedTrackId === 'string' && parsed.audio.selectedTrackId.length > 0
            ? parsed.audio.selectedTrackId === 'silent-night-master'
              ? 'snowglobe-waltz'
              : parsed.audio.selectedTrackId === 'deck-the-halls-master'
                ? 'deck-the-halls-orchestral'
                : parsed.audio.selectedTrackId === 'sugar-plum-master'
                  ? 'sugarplum-celesta'
                  : parsed.audio.selectedTrackId === 'winter-magic-master'
                    ? 'winter-magic-orchestral'
                    : parsed.audio.selectedTrackId === 'wish-box-master'
                      ? 'holiday-music-box'
                      : parsed.audio.selectedTrackId
            : 'snowglobe-waltz',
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
    // Ignore storage quota errors on private browsing / constrained mobile devices
  }
}
