import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  BellOff,
  Camera,
  ChevronDown,
  ChevronUp,
  Flag,
  Maximize,
  Minimize,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { EVENT_ARTWORK, EventPickerModal } from './components/EventPickerModal';
import { MusicModal } from './components/MusicModal';
import { NameManagerModal } from './components/NameManagerModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { RacerPickerModal } from './components/RacerPickerModal';
import { WinnerCeremony } from './components/WinnerCeremony';
import { DURATION_PRESETS, EVENT_MAP, formatDurationLabel, RACE_EVENTS, RACER_COLORS } from './data/events';
import { RACER_ARCHETYPE_MAP, resolveRacerArchetypeForSlot } from './data/racers';
import { raceAudio } from './lib/audio';
import { getRecommendedTrackSlug, RACING_TRACKS, racingMusic, type MusicTrackInfo } from './lib/racingMusic';
import { secureRandomInt, secureShuffle } from './lib/random';
import { loadPersistedState, savePersistedState } from './lib/storage';
import { RaceEngine, type RacePerfSnapshot } from './three/RaceEngine';
import type {
  CameraMode,
  LightingMode,
  PersistedState,
  QualityTier,
  RaceEventDef,
  RaceHistoryItem,
  RacePhase,
  RacerLineupMode,
  RacerSlot,
  RaceThemeId,
  RaceWinnerResult,
  SavedNameList,
} from './types/race';

const CAMERA_MODES: Array<{ id: CameraMode; label: string }> = [
  { id: 'broadcast', label: 'Broadcast' },
  { id: 'drone', label: 'Overhead' },
  { id: 'side', label: 'Side Rail' },
  { id: 'hero', label: 'Lead Cam' },
];

function buildRacerSlots(
  poolNames: string[],
  maxParticipants: number,
  randomSampleFromPool: boolean,
  eventId: RaceThemeId,
  lineupMode: RacerLineupMode
): RacerSlot[] {
  const capped = Math.max(2, Math.min(100, maxParticipants));
  const working = poolNames.length > 0 ? poolNames.slice() : ['Racer 1', 'Racer 2'];
  const selected =
    randomSampleFromPool && working.length > capped
      ? secureShuffle(working).slice(0, capped)
      : working.slice(0, capped);

  const assigned = secureShuffle(selected);
  const colorOrder = secureShuffle(RACER_COLORS);
  const ev = EVENT_MAP[eventId] || RACE_EVENTS[0];
  const seedOffset = secureRandomInt(60);

  return assigned.map((name, idx) => {
    const palette = colorOrder[idx % colorOrder.length];
    return {
      laneIndex: idx,
      displayNumber: idx + 1,
      name,
      colorHex: palette.primary,
      secondaryColorHex: palette.secondary,
      archetypeId: resolveRacerArchetypeForSlot(ev.id, ev.defaultLineup, lineupMode, idx, seedOffset),
      isWinner: false,
    };
  });
}

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  if (mins > 0) {
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  return `${String(secs).padStart(2, '0')}.${tenths}`;
}

export default function App() {
  const autostartParam = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      return new URLSearchParams(window.location.search).get('autostart') === '1';
    } catch {
      return false;
    }
  }, []);
  const perfParam = useMemo(() => {
    if (typeof window === 'undefined') return false;
    try {
      return new URLSearchParams(window.location.search).get('perf') === '1';
    } catch {
      return false;
    }
  }, []);
  const [perfSnap, setPerfSnap] = useState<RacePerfSnapshot | null>(null);

  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [showOpeningScreen, setShowOpeningScreen] = useState(() => !autostartParam);
  const [loadingExiting, setLoadingExiting] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(() => (autostartParam ? 100 : 8));
  const [loadingStageText, setLoadingStageText] = useState('Loading saved race settings…');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [bootNonce, setBootNonce] = useState(0);
  const [resolvedTier, setResolvedTier] = useState<'performance' | 'balanced' | 'high'>('balanced');
  const [currentTrack, setCurrentTrack] = useState<MusicTrackInfo>(() => racingMusic.getCurrentTrack());
  const [phase, setPhase] = useState<RacePhase>(() => (autostartParam ? 'ready' : 'title'));
  const [countdownNum, setCountdownNum] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(state.durationSec);
  const [progress, setProgress] = useState<number>(0);
  const [leaderName, setLeaderName] = useState<string>('');
  const [winnerResult, setWinnerResult] = useState<RaceWinnerResult | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [namesOpen, setNamesOpen] = useState<boolean>(false);
  const [eventsOpen, setEventsOpen] = useState<boolean>(false);
  const [musicOpen, setMusicOpen] = useState<boolean>(false);
  const [racerPickerOpen, setRacerPickerOpen] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [showCustomDuration, setShowCustomDuration] = useState<boolean>(false);
  const [showCustomInputs, setShowCustomInputs] = useState<boolean>(false);
  const [customMinInput, setCustomMinInput] = useState<string>(() => String(Math.floor(state.durationSec / 60)));
  const [customSecInput, setCustomSecInput] = useState<string>(() => String(state.durationSec % 60));
  const [lapInfo, setLapInfo] = useState<{ current: number; total: number } | null>(null);
  const [worldTransitioning, setWorldTransitioning] = useState<boolean>(false);
  const [transitionEventName, setTransitionEventName] = useState<string>('');
  const autoMusicStartedRef = useRef<boolean>(false);

  const [slots, setSlots] = useState<RacerSlot[]>(() =>
    buildRacerSlots(
      state.activeNames,
      state.maxParticipants,
      state.randomSampleFromPool,
      state.selectedEventId,
      state.racerLineupMode
    )
  );

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelsMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<RaceEngine | null>(null);
  const appRootRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef(state);
  const phaseRef = useRef(phase);
  const slotsRef = useRef(slots);

  stateRef.current = state;
  phaseRef.current = phase;
  slotsRef.current = slots;

  const currentEvent = useMemo(
    () => EVENT_MAP[state.selectedEventId] || RACE_EVENTS[0],
    [state.selectedEventId]
  );

  const flashNotice = useCallback((msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2600);
  }, []);

  const dismissTimerRef = useRef<number>(0);

  const dismissOpeningScreen = useCallback(() => {
    setLoadingExiting(true);
    if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
    dismissTimerRef.current = window.setTimeout(() => {
      dismissTimerRef.current = 0;
      setShowOpeningScreen(false);
    }, 440);
  }, []);

  useEffect(() => {
    return () => {
      if (dismissTimerRef.current) window.clearTimeout(dismissTimerRef.current);
    };
  }, []);

  // Mirror high-level app state for accessibility and automated test hooks
  useEffect(() => {
    const mapped =
      phase === 'title'
        ? 'title'
        : phase === 'paused'
          ? 'paused'
          : phase === 'finished'
            ? 'gameover'
            : 'playing';
    document.body.dataset.state = mapped;
  }, [phase]);

  // Opt-in hidden performance readout (?perf=1 only — completely inert for normal users)
  useEffect(() => {
    if (!perfParam) return;
    const poll = () => {
      const snap = engineRef.current?.getPerfSnapshot();
      if (snap) setPerfSnap(snap);
    };
    poll();
    const id = window.setInterval(poll, 500);
    return () => window.clearInterval(id);
  }, [perfParam]);

  // Safety timeout only if opening screen somehow stalls past engine init
  useEffect(() => {
    if (!showOpeningScreen || engineError) return;
    const safety = window.setTimeout(() => {
      dismissOpeningScreen();
    }, 6500);
    return () => window.clearTimeout(safety);
  }, [showOpeningScreen, engineError, dismissOpeningScreen]);

  // Persist settings/lists/history to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const sfxMuted = state.audio.sfxMuted ?? state.audio.muted;
  const musicPlaying = !state.audio.musicMuted && !state.audio.muted;

  // Keep original procedural racing soundtrack synced with track selection
  useEffect(() => {
    const savedSlug = stateRef.current.audio.selectedTrackId;
    if (savedSlug) {
      const info = racingMusic.selectTrack(savedSlug, false);
      setCurrentTrack(info);
    } else {
      const initialEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
      const rec = getRecommendedTrackSlug(initialEv.id);
      const info = racingMusic.selectTrack(rec, false);
      setCurrentTrack(info);
    }
    racingMusic.setOnTrackChange((info) => {
      setCurrentTrack(info);
    });
  }, []);

  useEffect(() => {
    racingMusic.setVolume(musicPlaying ? state.audio.volume : 0);
  }, [state.audio.volume, musicPlaying]);

  // Global first-gesture audio unlock so mobile Safari & Chrome play music & SFX immediately
  useEffect(() => {
    const unlockOnGesture = () => {
      raceAudio.unlock();
      racingMusic.unlock();
      if (!autoMusicStartedRef.current && !stateRef.current.audio.musicMuted) {
        autoMusicStartedRef.current = true;
        const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.78;
        const slug = stateRef.current.audio.selectedTrackId || getRecommendedTrackSlug(stateRef.current.selectedEventId);
        racingMusic.setVolume(vol);
        const started = racingMusic.start(slug);
        if (started) {
          setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: false } }));
          setCurrentTrack(racingMusic.getCurrentTrack());
        }
      }
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture);
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, []);

  // Keep Web Audio Race SFX synced INDEPENDENTLY from Music
  useEffect(() => {
    raceAudio.setSettings(sfxMuted, state.audio.volume);
  }, [sfxMuted, state.audio.volume]);

  // Track browser fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Mount isolated Three.js RaceEngine driven by genuine initialization stages (no fake timer!)
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: RaceEngine | null = null;
    let cancelled = false;
    setEngineError(null);
    setContextLost(false);
    setLoadingProgress(10);
    setLoadingStageText('Initializing WebGL renderer…');

    const bootTimer = window.setTimeout(() => {
      if (cancelled) return;
      const initialEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
      try {
        engine = new RaceEngine(
          mount,
          initialEv,
          slotsRef.current,
          {
            onCountdownTick: (step) => {
              if (step > 0) {
                setCountdownNum(step);
                raceAudio.playCountdownBeep(step);
              } else {
                setCountdownNum(0);
                setPhase('racing');
                const ev = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
                raceAudio.playStartSignal(ev.soundProfile);
                raceAudio.startAtmosphere(ev.soundProfile);
                window.setTimeout(() => setCountdownNum(null), 650);
              }
            },
            onTimerUpdate: (rem, prog, lead, currentLap, totalLaps) => {
              setRemainingSec(rem);
              setProgress(prog);
              setLeaderName(lead);
              if (currentLap && totalLaps && totalLaps > 1) {
                setLapInfo((prev) =>
                  prev && prev.current === currentLap && prev.total === totalLaps
                    ? prev
                    : { current: currentLap, total: totalLaps }
                );
              } else {
                setLapInfo((prev) => (prev ? null : prev));
              }
            },
            onLapChange: (currentLap, totalLaps) => {
              if (totalLaps > 1) {
                flashNotice(currentLap === totalLaps ? 'Final Lap! Sprint to the Trophy!' : `Lap ${currentLap} of ${totalLaps}`);
              }
            },
            onFinalSecondTick: () => {
              raceAudio.playFinalTick();
            },
            onProgress: (pct, label) => {
              if (cancelled) return;
              setLoadingProgress(pct);
              setLoadingStageText(label);
            },
            onContextStateChange: (lost) => {
              if (cancelled) return;
              setContextLost(lost);
              if (lost) {
                flashNotice('Graphics paused by device — restoring automatically…');
              }
            },
            onRaceFinished: (result) => {
              setRemainingSec(0);
              setProgress(1);
              setWinnerResult(result);
              setPhase('finished');
              raceAudio.playFinishFanfare();

              const item: RaceHistoryItem = {
                id: `${result.timestamp}-${result.drawCode}`,
                winnerName: result.winner.name,
                laneNumber: result.winner.displayNumber,
                eventId: result.eventId,
                eventName: result.eventName,
                totalRacers: result.totalRacers,
                durationSec: result.durationSec,
                timestamp: result.timestamp,
                drawCode: result.drawCode,
              };
              setState((prev) => ({
                ...prev,
                history: [item, ...prev.history].slice(0, 20),
              }));
            },
          },
          stateRef.current.lightingMode,
          stateRef.current.qualityTier
        );

        engine.setCameraMode(stateRef.current.cameraMode);
        engine.setDuration(stateRef.current.durationSec);
        engine.setPhase(phaseRef.current);
        if (labelsMountRef.current) {
          engine.attachLabelsLayer(labelsMountRef.current);
        }
        setResolvedTier(engine.getResolvedQualityTier());
        engineRef.current = engine;
        setLoadingProgress(100);
        setLoadingStageText('Starting gate ready!');
        if (!autostartParam) {
          window.setTimeout(() => {
            if (!cancelled) dismissOpeningScreen();
          }, 2200);
        }
      } catch (err) {
        console.error('3D engine failed to start:', err);
        setEngineError('WebGL 3D graphics could not start on this browser or device. Close extra tabs or try reloading.');
        setLoadingStageText('Graphics failed to start');
      }
    }, 32);

    return () => {
      cancelled = true;
      window.clearTimeout(bootTimer);
      raceAudio.stopAtmosphere();
      engine?.dispose();
      engineRef.current = null;
    };
  }, [autostartParam, bootNonce, dismissOpeningScreen, flashNotice]);

  // Update engine camera mode immediately
  useEffect(() => {
    engineRef.current?.setCameraMode(state.cameraMode);
  }, [state.cameraMode]);

  // Update engine Day/Night lighting immediately without resetting racers
  useEffect(() => {
    engineRef.current?.setLightingMode(state.lightingMode);
  }, [state.lightingMode]);

  // Update adaptive graphics quality tier immediately
  useEffect(() => {
    if (engineRef.current) {
      setResolvedTier(engineRef.current.setQualityTier(state.qualityTier));
    }
  }, [state.qualityTier]);

  const handleChangeQualityTier = useCallback((tier: QualityTier) => {
    raceAudio.playClick();
    setState((prev) => ({ ...prev, qualityTier: tier }));
    flashNotice(
      tier === 'auto'
        ? 'Graphics: Auto (device-tuned)'
        : tier === 'performance'
          ? 'Graphics: Performance (smooth mobile)'
          : tier === 'balanced'
            ? 'Graphics: Balanced'
            : 'Graphics: High'
    );
  }, [flashNotice]);

  const rebuildLineup = useCallback(
    (
      nextNames: string[] = stateRef.current.activeNames,
      nextMax: number = stateRef.current.maxParticipants,
      nextRandomSample: boolean = stateRef.current.randomSampleFromPool,
      nextEventId: RaceThemeId = stateRef.current.selectedEventId,
      rebuildWorld = false,
      nextLineupMode: RacerLineupMode = stateRef.current.racerLineupMode
    ) => {
      const nextSlots = buildRacerSlots(nextNames, nextMax, nextRandomSample, nextEventId, nextLineupMode);
      setSlots(nextSlots);
      slotsRef.current = nextSlots;

      const ev = EVENT_MAP[nextEventId] || RACE_EVENTS[0];
      if (engineRef.current) {
        if (rebuildWorld) {
          engineRef.current.rebuildScene(ev, nextSlots);
        } else {
          engineRef.current.rebuildRacers(nextSlots);
        }
      }
      return nextSlots;
    },
    []
  );

  const handleSelectLineupMode = useCallback((mode: RacerLineupMode) => {
    raceAudio.unlock();
    raceAudio.playClick();
    setState((prev) => ({ ...prev, racerLineupMode: mode }));
    rebuildLineup(
      stateRef.current.activeNames,
      stateRef.current.maxParticipants,
      stateRef.current.randomSampleFromPool,
      stateRef.current.selectedEventId,
      false,
      mode
    );
    flashNotice(
      mode === 'anything_goes'
        ? 'Anything Goes All-Stars lineup active'
        : mode === 'category_mix'
          ? 'Arena default racer mix active'
          : `Locked champion lineup: ${RACER_ARCHETYPE_MAP[mode]?.name ?? mode}`
    );
  }, [rebuildLineup, flashNotice]);

  const handleSelectEvent = useCallback(
    (ev: RaceEventDef, openArena = true) => {
      raceAudio.unlock();
      racingMusic.unlock();
      raceAudio.playClick();
      raceAudio.stopAtmosphere();

      // Close picker immediately and show sleek transition indicator BEFORE heavy 3D scene build
      setEventsOpen(false);
      setTransitionEventName(ev.name);
      setWorldTransitioning(true);

      const nextPhase: RacePhase = openArena ? 'ready' : 'title';
      setCountdownNum(null);
      setWinnerResult(null);
      setProgress(0);
      setLapInfo(null);
      setRemainingSec(stateRef.current.durationSec);
      setPhase(nextPhase);

      // Yield a real paint frame so the Events page disappears cleanly on mobile immediately upon tap!
      window.requestAnimationFrame(() => {
        window.setTimeout(() => {
          try {
            const currentSlug = stateRef.current.audio.selectedTrackId;
            const nextTrackSlug = getRecommendedTrackSlug(ev.id);
            const musicShouldPlay = !stateRef.current.audio.musicMuted && !stateRef.current.audio.muted;
            if (currentSlug !== nextTrackSlug) {
              const info = racingMusic.selectTrack(nextTrackSlug, musicShouldPlay);
              setCurrentTrack(info);
              if (musicShouldPlay) {
                racingMusic.setVolume(stateRef.current.audio.volume || 0.78);
              }
            }

            const nextLineupMode =
              stateRef.current.racerLineupMode !== 'category_mix' &&
              (stateRef.current.racerLineupMode === 'anything_goes' ||
                !ev.defaultLineup.includes(stateRef.current.racerLineupMode))
                ? 'category_mix'
                : stateRef.current.racerLineupMode;

            setState((prev) => ({
              ...prev,
              selectedEventId: ev.id,
              racerLineupMode: nextLineupMode,
              audio: nextTrackSlug ? { ...prev.audio, selectedTrackId: nextTrackSlug } : prev.audio,
            }));

            // Construct fresh racer slots tailored to the newly selected world
            const nextSlots = buildRacerSlots(
              stateRef.current.activeNames,
              stateRef.current.maxParticipants,
              stateRef.current.randomSampleFromPool,
              ev.id,
              nextLineupMode
            );
            setSlots(nextSlots);
            slotsRef.current = nextSlots;

            if (engineRef.current) {
              engineRef.current.rebuildScene(ev, nextSlots);
              engineRef.current.setPhase(nextPhase);
              if (openArena) {
                engineRef.current.resetToLine(nextSlots);
              }
            }
          } catch (err) {
            console.error('Failed to switch race world:', err);
          } finally {
            window.setTimeout(() => setWorldTransitioning(false), 120);
          }
        }, 45);
      });
    },
    []
  );

  const handleEnterReady = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
    setCountdownNum(null);
    setWinnerResult(null);
    setLapInfo(null);
    setLeaderName('');
    setPhase('ready');
    setRemainingSec(stateRef.current.durationSec);
    setProgress(0);
    engineRef.current?.resetToLine(slotsRef.current);
  }, []);

  const handleStartRace = useCallback(
    (reshuffle = false) => {
      raceAudio.unlock();
      if (stateRef.current.activeNames.length < 2) {
        flashNotice('Add at least 2 racer names to start a race.');
        setNamesOpen(true);
        return;
      }

      const activeSlots = reshuffle
        ? rebuildLineup(
            stateRef.current.activeNames,
            stateRef.current.maxParticipants,
            stateRef.current.randomSampleFromPool,
            stateRef.current.selectedEventId,
            false
          )
        : slotsRef.current;

      setWinnerResult(null);
      setCountdownNum(3);
      setLapInfo(null);
      setRemainingSec(stateRef.current.durationSec);
      setProgress(0);
      setLeaderName('');
      setPhase('countdown');
      raceAudio.playClick();
      engineRef.current?.startRace(
        activeSlots,
        stateRef.current.activeNames.length,
        stateRef.current.durationSec,
        false
      );
    },
    [flashNotice, rebuildLineup]
  );

  const handlePauseToggle = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
    if (phaseRef.current === 'racing') {
      engineRef.current?.pause();
      raceAudio.stopAtmosphere();
      setPhase('paused');
    } else if (phaseRef.current === 'paused') {
      engineRef.current?.resume();
      const ev = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
      raceAudio.startAtmosphere(ev.soundProfile);
      setPhase('racing');
    }
  }, []);

  const handleReset = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
    raceAudio.stopAtmosphere();
    setCountdownNum(null);
    setWinnerResult(null);
    setLapInfo(null);
    setProgress(0);
    setLeaderName('');
    setRemainingSec(stateRef.current.durationSec);
    setPhase('ready');
    engineRef.current?.resetToLine(slotsRef.current);
  }, []);

  const handleRestart = useCallback(() => {
    raceAudio.stopAtmosphere();
    handleStartRace(true);
  }, [handleStartRace]);

  const handleDurationSelect = useCallback((sec: number) => {
    const clean = Math.max(5, Math.min(7200, Math.round(sec)));
    raceAudio.unlock();
    raceAudio.playClick();
    setState((prev) => ({ ...prev, durationSec: clean }));
    setCustomMinInput(String(Math.floor(clean / 60)));
    setCustomSecInput(String(clean % 60));
    setLapInfo(null);
    engineRef.current?.setDuration(clean);
    if (phaseRef.current !== 'racing' && phaseRef.current !== 'countdown') {
      setRemainingSec(clean);
    }
  }, []);

  const handleCycleCamera = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
    setState((prev) => {
      const idx = CAMERA_MODES.findIndex((m) => m.id === prev.cameraMode);
      const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length].id;
      flashNotice(`Camera: ${CAMERA_MODES[(idx + 1) % CAMERA_MODES.length].label}`);
      return { ...prev, cameraMode: next };
    });
  }, [flashNotice]);

  const handleCycleLightingMode = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
    const order: LightingMode[] = ['auto', 'day', 'night'];
    const labels: Record<LightingMode, string> = {
      auto: 'Lighting: Auto Theme',
      day: 'Lighting: Bright Day',
      night: 'Lighting: Starry Night',
    };
    setState((prev) => {
      const idx = order.indexOf(prev.lightingMode);
      const next = order[(idx + 1) % order.length];
      flashNotice(labels[next]);
      return { ...prev, lightingMode: next };
    });
  }, [flashNotice]);

  const handleToggleSfx = useCallback(() => {
    raceAudio.unlock();
    setState((prev) => {
      const nextMuted = !(prev.audio.sfxMuted ?? prev.audio.muted);
      flashNotice(nextMuted ? 'Race sounds off' : 'Race sounds on');
      if (nextMuted) {
        raceAudio.stopAtmosphere();
      } else if (phaseRef.current === 'racing') {
        const ev = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
        raceAudio.setSettings(false, prev.audio.volume);
        raceAudio.startAtmosphere(ev.soundProfile);
      }
      return {
        ...prev,
        audio: { ...prev.audio, sfxMuted: nextMuted, muted: nextMuted && Boolean(prev.audio.musicMuted) },
      };
    });
  }, [flashNotice]);

  const handleToggleMute = handleToggleSfx;

  const handleToggleFullscreen = useCallback(async () => {
    raceAudio.unlock();
    try {
      if (!document.fullscreenElement) {
        await (appRootRef.current || document.documentElement).requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      flashNotice('Fullscreen is not supported in this browser view.');
    }
  }, [flashNotice]);

  // Name management handlers — debounced racer-only rebuild so typing/adding/scrolling stays instant on mobile!
  const lineupDebounceRef = useRef<number>(0);

  const scheduleFastLineupRebuild = useCallback(
    (nextNames: string[], nextMax: number) => {
      if (lineupDebounceRef.current) {
        window.clearTimeout(lineupDebounceRef.current);
      }
      lineupDebounceRef.current = window.setTimeout(() => {
        lineupDebounceRef.current = 0;
        if (nextNames.length >= 2) {
          rebuildLineup(
            nextNames,
            nextMax,
            stateRef.current.randomSampleFromPool,
            stateRef.current.selectedEventId,
            false
          );
        }
      }, 110);
    },
    [rebuildLineup]
  );

  useEffect(() => {
    return () => {
      if (lineupDebounceRef.current) window.clearTimeout(lineupDebounceRef.current);
    };
  }, []);

  const handleChangeNames = useCallback(
    (nextNames: string[]) => {
      setState((prev) => ({ ...prev, activeNames: nextNames }));
      scheduleFastLineupRebuild(nextNames, stateRef.current.maxParticipants);
    },
    [scheduleFastLineupRebuild]
  );

  const handleChangeMaxParticipants = useCallback(
    (nextMax: number) => {
      setState((prev) => ({ ...prev, maxParticipants: nextMax }));
      scheduleFastLineupRebuild(stateRef.current.activeNames, nextMax);
    },
    [scheduleFastLineupRebuild]
  );

  const handleSaveList = useCallback((title: string, listNames: string[]) => {
    const newList: SavedNameList = {
      id: `list-${Date.now()}`,
      title,
      names: listNames.slice(),
      updatedAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      savedLists: [newList, ...prev.savedLists],
    }));
  }, []);

  const handleDeleteList = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      savedLists: prev.savedLists.filter((l) => l.id !== id),
    }));
  }, []);

  const handleLoadList = useCallback(
    (list: SavedNameList) => {
      handleChangeNames(list.names.slice());
    },
    [handleChangeNames]
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (namesOpen || eventsOpen || musicOpen || racerPickerOpen) {
        if (e.key === 'Escape') {
          setNamesOpen(false);
          setEventsOpen(false);
          setMusicOpen(false);
          setRacerPickerOpen(false);
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        if (phaseRef.current === 'title') {
          handleEnterReady();
        } else if (phaseRef.current === 'ready') {
          handleStartRace(false);
        } else if (phaseRef.current === 'racing' || phaseRef.current === 'paused') {
          handlePauseToggle();
        } else if (phaseRef.current === 'finished') {
          handleStartRace(true);
        }
      } else if (e.key === 'r' || e.key === 'R') {
        if (phaseRef.current !== 'title') handleReset();
      } else if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
      } else if (e.key === 'f' || e.key === 'F') {
        handleToggleFullscreen();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.key === 'c' || e.key === 'C') {
        handleCycleCamera();
      } else if (e.key === 'l' || e.key === 'L') {
        handleCycleLightingMode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    eventsOpen,
    handleCycleCamera,
    handleCycleLightingMode,
    handleEnterReady,
    handlePauseToggle,
    handleReset,
    handleStartRace,
    handleToggleFullscreen,
    handleToggleMute,
    musicOpen,
    namesOpen,
    racerPickerOpen,
  ]);

  const activeCameraLabel =
    CAMERA_MODES.find((m) => m.id === state.cameraMode)?.label ?? 'Broadcast';
  const featuredEvents = useMemo(() => {
    const featured = RACE_EVENTS.filter((e) => e.isFeatured);
    return featured.sort((a, b) => {
      if (a.id === 'safari') return -1;
      if (b.id === 'safari') return 1;
      if (a.id === 'dragonpeak') return -1;
      if (b.id === 'dragonpeak') return 1;
      return 0;
    });
  }, []);
  const isFinalWarning = phase === 'racing' && remainingSec <= 5;
  const activeRacerCount = Math.min(state.activeNames.length, state.maxParticipants);
  const activeLineupLabel =
    state.racerLineupMode === 'category_mix'
      ? 'Arena Mix'
      : state.racerLineupMode === 'anything_goes'
        ? 'All-Stars'
        : (RACER_ARCHETYPE_MAP[state.racerLineupMode]?.shortName ?? 'Custom');
  const loadingStageLabel = loadingStageText;

  const handleToggleMusic = useCallback(() => {
    raceAudio.unlock();
    if (musicPlaying) {
      racingMusic.stop();
      setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: true } }));
      flashNotice('Music off');
    } else {
      const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
      if (stateRef.current.audio.volume === 0) {
        setState((prev) => ({ ...prev, audio: { ...prev.audio, volume: vol, musicMuted: false, muted: false } }));
      } else {
        setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: false, muted: false } }));
      }
      racingMusic.setVolume(vol);
      const started = racingMusic.start(stateRef.current.audio.selectedTrackId || getRecommendedTrackSlug(stateRef.current.selectedEventId));
      setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: !started, muted: !started && Boolean(prev.audio.sfxMuted ?? prev.audio.muted) } }));
      setCurrentTrack(racingMusic.getCurrentTrack());
      flashNotice(started ? `Music on: ${racingMusic.getCurrentTrack().title}` : 'Tap again to start music');
    }
  }, [musicPlaying, flashNotice]);

  const handleSelectMusicTrack = useCallback((track: MusicTrackInfo) => {
    raceAudio.unlock();
    const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, selectedTrackId: track.slug, musicMuted: false, muted: false, volume: vol },
    }));
    racingMusic.setVolume(vol);
    racingMusic.start(track.slug);
    setCurrentTrack(track);
    flashNotice(`Selected: ${track.title}`);
  }, [flashNotice]);

  const handleChangeVolume = useCallback((vol: number) => {
    const clean = Math.max(0, Math.min(1, vol));
    raceAudio.unlock();
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, volume: clean },
    }));
    racingMusic.setVolume(musicPlaying ? clean : 0);
    raceAudio.setSettings(stateRef.current.audio.sfxMuted ?? stateRef.current.audio.muted, clean);
  }, [musicPlaying]);

  const handleNextTrack = useCallback(() => {
    raceAudio.unlock();
    const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
    if (!musicPlaying) {
      setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: false, muted: false, volume: vol } }));
      racingMusic.setVolume(vol);
      racingMusic.start(stateRef.current.audio.selectedTrackId || getRecommendedTrackSlug(stateRef.current.selectedEventId));
    }
    const next = racingMusic.nextTrack();
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, selectedTrackId: next.slug },
    }));
    setCurrentTrack(next);
    flashNotice(`Now playing: ${next.title}`);
  }, [musicPlaying, flashNotice]);

  return (
    <div
      ref={appRootRef}
      className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#14171f] text-[#f8f5ef] select-none"
    >
      {/* Refined Opening Loading Screen with Smooth Eased Transition */}
      {showOpeningScreen && (
        <div
          className={`fixed inset-0 z-[100] flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden overflow-y-auto bg-[#070a11] px-4 py-6 text-center transition-[opacity,transform] duration-500 ease-out safe-top safe-bottom ${
            loadingExiting ? 'pointer-events-none scale-[1.02] opacity-0' : 'opacity-100'
          }`}
          role="status"
          aria-label="Loading Little Red's Big Races"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/loading-hero.jpg`}
            alt=""
            aria-hidden="true"
            className="ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, rgba(196, 30, 44, 0.28) 0%, rgba(7, 10, 17, 0.86) 52%, rgba(5, 7, 13, 0.98) 100%)',
            }}
          />

          <div className="hero-entrance relative z-10 my-auto flex w-full max-w-md sm:max-w-lg flex-col items-center rounded-3xl border border-[#ffe08a]/45 bg-[#090d16]/96 px-4 py-5 sm:px-7 sm:py-6 shadow-[0_32px_90px_rgba(0,0,0,0.92),0_0_40px_rgba(255,224,138,0.2)]">
            {/* Resized, Animated Championship Logo Emblem */}
            <div className="loading-hero-float relative w-44 sm:w-60 md:w-68 aspect-square shrink-0 overflow-hidden rounded-2xl border-2 border-[#ffe08a] bg-[#0e131e] shadow-[0_20px_50px_rgba(0,0,0,0.92),0_0_36px_rgba(245,210,122,0.45)]">
              <img
                src={`${import.meta.env.BASE_URL}images/loading-hero.jpg`}
                alt="Little Red's Big Races"
                className="h-full w-full object-contain bg-[#0e131e]"
              />
              <div className="pointer-events-none absolute inset-0 loading-sheen-sweep bg-gradient-to-r from-transparent via-white/20 to-transparent" />
              {/* Corner Sparkle Accents */}
              <span className="pointer-events-none absolute left-2 top-2 text-sm text-[#ffe08a] animate-magic-star-1">✨</span>
              <span className="pointer-events-none absolute right-2 top-2 text-sm text-[#ffd700] animate-magic-star-2">⭐</span>
              <span className="pointer-events-none absolute bottom-2 right-2 text-sm text-[#00f5d4] animate-magic-star-3">✨</span>
            </div>

            <div className="font-eyebrow mt-3 text-[10.5px] sm:text-[11px] text-[#ffe08a] text-hud-crisp">
              Championship Starting Gate
            </div>
            <h1 className="mt-0.5 font-display text-gold-gradient text-2xl sm:text-3xl font-black tracking-[-0.025em]">
              Little Red&apos;s Big Races
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm font-semibold text-[#f3e6c8]">
              {RACE_EVENTS.length} Sculpted 3D Worlds · 60 Racers · {RACING_TRACKS.length} Original Songs
            </p>

            {engineError ? (
              <div className="mt-4 w-full max-w-[22rem] rounded-2xl border border-rose-400/50 bg-rose-950/70 p-4 text-center">
                <p className="text-xs sm:text-sm font-semibold text-rose-100">{engineError}</p>
                <button
                  type="button"
                  onClick={() => setBootNonce((n) => n + 1)}
                  className="btn-gold mt-3 min-h-[44px] rounded-xl px-6 text-xs font-extrabold"
                >
                  Retry Graphics
                </button>
              </div>
            ) : (
              <>
                {/* MAGICAL SPARKLING LOADING BAR */}
                <div className="mt-4 sm:mt-5 w-full max-w-[23rem]">
                  <div className="mb-2 flex items-center justify-between text-xs sm:text-sm font-semibold text-[#fff2d4]">
                    <span className="flex items-center gap-1.5 truncate pr-2 text-left">
                      <span className="text-[#ffe08a] animate-spin-sparkle inline-block text-xs">✨</span>
                      <span className="truncate">{loadingStageLabel}</span>
                    </span>
                    <span className="font-mono-tabular shrink-0 text-sm sm:text-base font-black text-[#ffe08a] drop-shadow-[0_0_10px_rgba(255,224,138,0.8)]">
                      {loadingProgress}%
                    </span>
                  </div>

                  {/* Sparkling Rail & Radiant Magic Bar */}
                  <div className="magic-bar-rail relative h-5 sm:h-6 w-full rounded-full">
                    <div
                      className="magic-gold-bar h-full rounded-full transition-[width] duration-150 ease-out"
                      style={{ width: `${Math.max(6, Math.min(100, loadingProgress))}%` }}
                    >
                      {/* Flowing Shimmer Wave */}
                      <div className="magic-prismatic-flow" />

                      {/* Twinkling Magical Sparkle Stars along the bar */}
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-around overflow-hidden px-2">
                        <span className="text-[10px] text-white opacity-85 animate-magic-star-1">✦</span>
                        <span className="text-[12px] text-[#ffe08a] opacity-90 animate-magic-star-2">★</span>
                        <span className="text-[9px] text-[#00f5d4] opacity-80 animate-magic-star-3">✦</span>
                      </div>

                      {/* Brilliant Leading-Edge Starburst Orb */}
                      <div className="absolute right-0 top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none">
                        <div className="relative flex items-center justify-center">
                          {/* Pulsing outer halo */}
                          <div className="absolute h-7 w-7 sm:h-9 sm:w-9 rounded-full bg-[#ffea85] opacity-80 blur-[3px] animate-halo-pulse" />
                          {/* Glowing inner core */}
                          <div className="relative h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-full bg-white shadow-[0_0_10px_#ffffff,0_0_18px_#ffe08a,0_0_28px_#ff1361]" />
                          {/* 4-point rotating sparkle star */}
                          <svg className="absolute h-5 w-5 sm:h-6 sm:w-6 text-white animate-spin-sparkle drop-shadow-[0_0_6px_#ffffff]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 0L14.2 9.8L24 12L14.2 14.2L12 24L9.8 14.2L0 12L9.8 9.8L12 0Z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={dismissOpeningScreen}
                  className="btn-obsidian mt-5 sm:mt-6 min-h-[42px] sm:min-h-[44px] rounded-xl px-6 text-xs font-bold tracking-wide text-[#faf6ee] hover:border-[#ffe08a]/60 active:scale-95 transition-all"
                >
                  Skip Intro
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* WebGL Context Lost Banner */}
      {contextLost && (
        <div className="fixed inset-x-4 top-4 z-[90] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-amber-300/70 bg-[#2b1d0c]/95 px-4 py-3 text-xs font-semibold text-amber-100 shadow-2xl">
          <span>3D graphics paused by device. Restoring…</span>
          <button
            type="button"
            onClick={() => setBootNonce((n) => n + 1)}
            className="btn-gold min-h-[36px] shrink-0 rounded-lg px-3 text-xs font-bold"
          >
            Reload 3D
          </button>
        </div>
      )}

      {/* Isolated WebGL canvas mount — zero React re-renders during gameplay */}
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {/* GPU-projected racer name tags layer */}
      <div
        ref={labelsMountRef}
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden transition-opacity duration-300"
        style={{ opacity: 0 }}
      />

      {/* Quick smooth crossfade veil when switching race worlds */}
      <div
        className={`pointer-events-none fixed inset-0 z-[25] flex items-center justify-center bg-[#0a0e16]/85 transition-opacity duration-200 ease-out ${
          worldTransitioning ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {worldTransitioning && transitionEventName && (
          <div className="rounded-2xl border border-[#ffe08a]/55 bg-[#121723]/95 px-6 py-4 text-center shadow-2xl">
            <div className="font-eyebrow text-[10px] text-[#ffe08a]">Entering Arena</div>
            <div className="mt-1 font-display text-lg font-extrabold text-[#fffaf2]">{transitionEventName}</div>
          </div>
        )}
      </div>

      {/* Subtle top-edge legibility scrim during active races only (title screen stays 100% crystal clear!) */}
      {phase !== 'title' && (
        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-20 bg-transparent" />
      )}

      {/* Brief floating status toast */}
      {notice && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-xl border border-[#f5d27a]/60 bg-[#121620]/95 px-4 py-2 text-xs font-semibold text-[#fff8ed] shadow-xl whitespace-nowrap">
          {notice}
        </div>
      )}

      {/* CRYSTAL-CLEAR CINEMATIC TITLE SCREEN OVERLAY */}
      {phase === 'title' && (
        <div className="pointer-events-none absolute inset-0 z-20 flex min-h-0 flex-col justify-start gap-4 overflow-y-auto scroll-clean p-3 sm:p-5 lg:p-8 safe-top safe-bottom safe-x">
          {/* Bottom-only subtle edge legibility gradient — keeps 3D center 100% sharp & bright */}
          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 h-[28vh] -z-10"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,11,18,0) 0%, rgba(8,11,18,0.22) 55%, rgba(8,11,18,0.68) 100%)',
            }}
          />

          {/* Top Bar — Responsive Mobile-First Header */}
          <div className="flex min-w-0 items-center justify-between gap-2.5">
            {/* Event Name Pill */}
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#ffe08a]/40 bg-[#0b0f18]/92 px-3 py-2 text-xs sm:text-sm font-bold text-[#ffe8b5] shadow-[0_10px_28px_rgba(0,0,0,0.5)]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#ffd97a]" />
              <span className="truncate">{currentEvent.name}</span>
              <span className="text-white/35">·</span>
              <span className="font-mono-tabular shrink-0 text-white">{activeRacerCount} racers</span>
            </div>

            {/* Mobile Compact Quick-Controls (< sm) */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  musicPlaying
                    ? 'border-emerald-300/75 bg-emerald-800/94 text-white'
                    : 'border-white/20 bg-[#0d121c]/94 text-slate-300'
                }`}
                aria-label={musicPlaying ? 'Turn music off' : 'Turn music on'}
              >
                {musicPlaying ? <Volume2 className="h-4 w-4 text-emerald-200" /> : <VolumeX className="h-4 w-4 text-slate-300" />}
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  !sfxMuted
                    ? 'border-sky-300/75 bg-sky-800/94 text-white'
                    : 'border-white/20 bg-[#0d121c]/94 text-slate-300'
                }`}
                aria-label={sfxMuted ? 'Turn race sounds on' : 'Turn race sounds off'}
              >
                {!sfxMuted ? <Bell className="h-4 w-4 text-sky-200" /> : <BellOff className="h-4 w-4 text-slate-300" />}
              </button>

              <button
                type="button"
                onClick={handleCycleLightingMode}
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  state.lightingMode === 'day'
                    ? 'border-amber-300/80 bg-amber-600/90 text-white'
                    : state.lightingMode === 'night'
                    ? 'border-indigo-300/80 bg-indigo-900/94 text-indigo-100'
                    : 'border-white/20 bg-[#0d121c]/94 text-[#ffe7a4]'
                }`}
                aria-label="Cycle lighting mode"
              >
                {state.lightingMode === 'day' ? (
                  <Sun className="h-4 w-4 text-amber-100" />
                ) : state.lightingMode === 'night' ? (
                  <Moon className="h-4 w-4 text-indigo-200" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#ffd97a]" />
                )}
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/20 bg-[#0d121c]/94 text-white"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              </button>
            </div>

            {/* Desktop Full Controls (>= sm) */}
            <div className="pointer-events-auto hidden sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <button
                type="button"
                onClick={() => setMusicOpen(true)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/55 bg-[#0d121c]/94 px-4 text-xs sm:text-sm font-bold text-[#ffe7a4] hover:bg-[#192133] transition-colors whitespace-nowrap"
                title="Preview original racing songs and choose your soundtrack"
              >
                <Music className="h-4 w-4 text-[#ffd97a]" />
                <span>Songs &amp; Preview</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  musicPlaying
                    ? 'border-emerald-300/75 bg-emerald-800/94 text-white hover:bg-emerald-700/94'
                    : 'border-white/22 bg-[#0d121c]/94 text-slate-200 hover:bg-[#192133]'
                }`}
                aria-label={musicPlaying ? 'Turn music off' : 'Turn music on'}
              >
                {musicPlaying ? <Volume2 className="h-4 w-4 text-emerald-200" /> : <VolumeX className="h-4 w-4 text-slate-300" />}
                <span>{musicPlaying ? 'Music On' : 'Music Off'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleSfx}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  !sfxMuted
                    ? 'border-sky-300/75 bg-sky-800/94 text-white hover:bg-sky-700/94'
                    : 'border-white/22 bg-[#0d121c]/94 text-slate-200 hover:bg-[#192133]'
                }`}
                aria-label={sfxMuted ? 'Turn race sounds on' : 'Turn race sounds off'}
              >
                {!sfxMuted ? <Bell className="h-4 w-4 text-sky-200" /> : <BellOff className="h-4 w-4 text-slate-300" />}
                <span>{!sfxMuted ? 'Sounds On' : 'Sounds Off'}</span>
              </button>

              <button
                type="button"
                onClick={handleCycleLightingMode}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-3.5 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  state.lightingMode === 'day'
                    ? 'border-amber-300/80 bg-amber-600/90 text-white hover:bg-amber-500/90'
                    : state.lightingMode === 'night'
                      ? 'border-indigo-300/80 bg-indigo-900/94 text-indigo-100 hover:bg-indigo-800/94'
                      : 'border-white/22 bg-[#0d121c]/94 text-[#ffe7a4] hover:bg-[#192133]'
                }`}
                aria-label="Cycle Day or Night lighting"
                title="Switch Day / Night lighting (L)"
              >
                {state.lightingMode === 'day' ? (
                  <Sun className="h-4 w-4 text-amber-100" />
                ) : state.lightingMode === 'night' ? (
                  <Moon className="h-4 w-4 text-indigo-200" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#ffd97a]" />
                )}
                <span>
                  {state.lightingMode === 'day' ? 'Day' : state.lightingMode === 'night' ? 'Night' : 'Auto Sky'}
                </span>
              </button>

              <PWAInstallButton compact onNotice={flashNotice} />

              <button
                type="button"
                onClick={handleNextTrack}
                className="flex min-h-[44px] w-11 items-center justify-center rounded-xl border border-white/20 bg-[#0d121c]/94 text-[#ffe7a4] hover:bg-[#192133] transition-colors whitespace-nowrap"
                aria-label="Next song"
                title={`Skip song (${currentTrack.title})`}
              >
                <SkipForward className="h-4 w-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex min-h-[44px] w-11 items-center justify-center rounded-xl border border-white/20 bg-[#0d121c]/94 text-white hover:bg-[#192133] transition-colors whitespace-nowrap"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize className="h-5 w-5 shrink-0" /> : <Maximize className="h-5 w-5 shrink-0" />}
              </button>
            </div>
          </div>

          {/* MOBILE ACTION DOCK (< sm) — Thumb-reachable for Samsung Galaxy A12 */}
          <div className="mt-auto flex min-w-0 flex-col gap-2.5 sm:hidden">
            {/* Compact Floating Championship Badge */}
            <div className="flex items-center gap-3 rounded-2xl border border-[#ffe08a]/40 bg-[#0c101a]/94 p-2.5 shadow-[0_12px_36px_rgba(0,0,0,0.85)] backdrop-blur-md">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border-2 border-[#ffe08a] bg-[#0e131d] shadow-md">
                <img
                  src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
                  alt="Little Red's Big Races"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="font-eyebrow text-[9.5px] font-bold text-[#ffe08a]">Championship Arena</div>
                <div className="truncate font-display text-base font-black text-white">Little Red&apos;s Big Races</div>
                <div className="truncate text-[10.5px] text-slate-300">{RACE_EVENTS.length} Worlds · 60 Racers</div>
              </div>
            </div>

            {/* Quick-Switch Horizontal Scroll Strip for Mobile */}
            <div className="pointer-events-auto flex max-w-full items-stretch gap-2 overflow-x-auto pb-1 scroll-clean-x">
              {featuredEvents.slice(0, 8).map((ev) => {
                const active = ev.id === state.selectedEventId;
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev, false)}
                    className={`group relative h-[58px] w-[108px] shrink-0 overflow-hidden rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[#ffe08a] shadow-[0_0_0_2px_rgba(255,224,138,0.5)]'
                        : 'border-white/20'
                    }`}
                  >
                    <img src={EVENT_ARTWORK[ev.id]} alt={ev.name} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <span className="absolute inset-x-1.5 bottom-1 truncate font-display text-[10px] font-black text-white">
                      {ev.shortName}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Action Button (Thumb-reachable full width) */}
            <button
              type="button"
              data-start="true"
              onClick={handleEnterReady}
              className="btn-championship flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-base font-black text-[#fffaf0] shadow-[0_10px_25px_rgba(224,43,60,0.5)] active:scale-[0.98] transition-all"
            >
              <Flag className="h-5 w-5" />
              Open Starting Gate
            </button>

            {/* 4-Button Sub-Dock for Mobile */}
            <div className="pointer-events-auto grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setEventsOpen(true)}
                className="btn-gold flex min-h-[44px] flex-col items-center justify-center rounded-xl p-1 text-[10.5px] font-black"
              >
                <Sparkles className="h-3.5 w-3.5 mb-0.5" />
                <span>Worlds</span>
              </button>

              <button
                type="button"
                onClick={() => setRacerPickerOpen(true)}
                className="btn-obsidian flex min-h-[44px] flex-col items-center justify-center rounded-xl p-1 text-[10.5px] font-bold text-slate-200"
              >
                <Shuffle className="h-3.5 w-3.5 mb-0.5 text-sky-400" />
                <span>Racers</span>
              </button>

              <button
                type="button"
                onClick={() => setNamesOpen(true)}
                className="btn-obsidian flex min-h-[44px] flex-col items-center justify-center rounded-xl p-1 text-[10.5px] font-bold text-slate-200"
              >
                <Users className="h-3.5 w-3.5 mb-0.5 text-amber-300" />
                <span>Names</span>
              </button>

              <button
                type="button"
                onClick={() => setMusicOpen(true)}
                className="btn-obsidian flex min-h-[44px] flex-col items-center justify-center rounded-xl p-1 text-[10.5px] font-bold text-slate-200"
              >
                <Music className="h-3.5 w-3.5 mb-0.5 text-purple-400" />
                <span>Songs</span>
              </button>
            </div>
          </div>

          {/* DESKTOP HERO SHOWCASE (>= sm) */}
          <div className="mt-auto hidden sm:flex min-w-0 flex-col gap-3.5 pt-3">
            <div className="pointer-events-auto flex min-w-0 flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-2xl space-y-3">
                <BrandMark size="hero" className="hero-entrance" />
                <p className="max-w-lg text-sm sm:text-base font-semibold leading-snug text-[#fffaf2] text-hud-crisp">
                  {RACE_EVENTS.length} 3D championship worlds · 60 unique racers · {RACING_TRACKS.length} original anthems for streams &amp; mobile.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    data-start="true"
                    onClick={handleEnterReady}
                    className="btn-championship flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-7 text-base font-extrabold text-[#fffaf0]"
                  >
                    <Flag className="h-5 w-5" />
                    Open Starting Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => setNamesOpen(true)}
                    className="btn-obsidian flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-[#faf6ee]"
                  >
                    <Users className="h-4 w-4 text-[#ffe08a]" />
                    Names ({state.activeNames.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRacerPickerOpen(true)}
                    className="btn-obsidian flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-[#faf6ee]"
                  >
                    <Shuffle className="h-4 w-4 text-[#38bdf8]" />
                    Racers ({activeLineupLabel})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventsOpen(true)}
                    className="btn-gold flex min-h-[52px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-extrabold whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    All {RACE_EVENTS.length} Worlds
                  </button>
                </div>
              </div>

              <a
                href="https://www.youtube.com/channel/UCESaIz5i9XJ1pGk7OV_l28g"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] self-start lg:self-end items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/60 bg-[#090d16]/94 px-4 py-2 text-center text-xs sm:text-sm font-bold leading-snug text-[#ffe7a4] shadow-[0_10px_28px_rgba(0,0,0,0.72)] transition-[transform,background-color,border-color,color] duration-150 hover:-translate-y-0.5 hover:border-[#ffe08a] hover:bg-[#1e1726]"
              >
                <span aria-hidden="true">♥</span>
                <span>Show The Dev A Little Love And Check Out Her Original Music Right Here</span>
              </a>
            </div>

            {/* Quick-Switch Live 3D World Strip for Desktop */}
            <div className="pointer-events-auto space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-eyebrow text-[11px] text-[#ffe08a] text-hud-crisp">
                  Quick-Switch Live 3D World
                </div>
                <div className="text-[11px] font-bold text-[#fffaf2]/90 font-mono-tabular text-hud-crisp">
                  Space Start · R Reset · C Camera · F Fullscreen
                </div>
              </div>
              <div className="scroll-clean flex max-w-full items-stretch gap-2.5 overflow-x-auto pb-2">
                {featuredEvents.slice(0, 8).map((ev) => {
                  const active = ev.id === state.selectedEventId;
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => handleSelectEvent(ev, false)}
                      className={`group relative h-[78px] w-[148px] shrink-0 overflow-hidden rounded-xl border-2 text-left transition-[transform,border-color] duration-150 hover:-translate-y-1 ${
                        active
                          ? 'border-[#ffe08a] shadow-[0_0_0_2px_rgba(255,224,138,0.45),0_12px_28px_rgba(0,0,0,0.78)]'
                          : 'border-white/32 shadow-[0_8px_22px_rgba(0,0,0,0.65)] hover:border-[#ffe08a]/85'
                      }`}
                    >
                      <img
                        src={EVENT_ARTWORK[ev.id]}
                        alt={ev.name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-12"
                        style={{ background: 'linear-gradient(180deg, transparent 0%, rgba(8, 11, 18, 0.96) 100%)' }}
                      />
                      <div className="absolute inset-x-2.5 bottom-1.5 flex items-center justify-between gap-1.5">
                        <span className="truncate font-display text-[11.5px] font-extrabold text-[#fffaf2] text-hud-crisp">
                          {ev.shortName}
                        </span>
                        {active && (
                          <span className="text-[9px] font-extrabold uppercase tracking-[0.1em] text-[#ffe08a]">
                            Live
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ACTIVE RACE / READY HUD */}
      {phase !== 'title' && (
        <>
          {/* Top Bar */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-wrap items-start justify-between gap-2 safe-top safe-x sm:flex-nowrap">
            {/* Top-left Brand & Event */}
            <div className="pointer-events-auto order-1 min-w-0 max-w-[58%] sm:max-w-[260px] flex flex-col gap-0.5 overflow-hidden rounded-xl border border-[#f5d27a]/35 bg-[#12161f]/90 px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  setPhase('title');
                  engineRef.current?.setPhase('title');
                }}
                className="w-full min-w-0 text-left"
                title="Back to title"
              >
                <BrandMark size="compact" />
              </button>
              <div className="truncate text-[10.5px] sm:text-[11px] font-medium text-[#ffe3a3]/90">
                {currentEvent.name} · {activeRacerCount} racers
              </div>
            </div>

            {/* Top-center Broadcast Timer */}
            <div className="order-2 flex shrink-0 flex-col items-end sm:items-center">
              <div
                className={`rounded-xl border px-3 sm:px-6 py-1.5 sm:py-2 text-center shadow-xl transition-colors ${
                  isFinalWarning
                    ? 'border-[#ffbd4a] bg-[#42141b]/95'
                    : 'border-[#f5d27a]/40 bg-[#12161f]/92'
                }`}
              >
                <div
                  className={`font-mono-tabular text-xl sm:text-4xl font-bold leading-none tracking-tight ${
                    isFinalWarning ? 'text-[#ffd166]' : 'text-[#fff8ed]'
                  }`}
                >
                  {formatTimer(remainingSec)}
                </div>
                <div className="mt-1 sm:mt-1.5 h-1.5 w-20 sm:w-44 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#b8202c] via-[#f5c75d] to-[#fff2c2] transition-[width] duration-75"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
              </div>
              {phase === 'racing' && (leaderName || lapInfo) && (
                <div className="mt-1 flex items-center gap-1.5">
                  {lapInfo && (
                    <div className="rounded-md border border-[#f5d27a]/45 bg-[#291912]/92 px-2 py-0.5 text-[10px] sm:text-[11px] font-bold text-[#ffd97a] font-mono-tabular whitespace-nowrap">
                      {lapInfo.current === lapInfo.total ? 'FINAL LAP' : `LAP ${lapInfo.current}/${lapInfo.total}`}
                    </div>
                  )}
                  {leaderName && (
                    <div className="rounded-md border border-[#f5d27a]/30 bg-[#12161f]/88 px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#ffe08a] max-w-[140px] sm:max-w-[190px] truncate">
                      Front: {leaderName}
                    </div>
                  )}
                </div>
              )}
              {phase === 'paused' && (
                <div className="mt-1 rounded-md bg-[#ffe08a] px-2.5 py-0.5 text-[11px] font-bold text-[#14171f]">
                  Paused
                </div>
              )}
            </div>

            {/* Top-right Utility Controls */}
            <div className="pointer-events-auto order-3 grid w-full grid-cols-6 gap-1.5 sm:flex sm:w-auto sm:flex-nowrap sm:items-center sm:justify-end sm:gap-1.5 lg:gap-2">
              <button
                type="button"
                onClick={() => setMusicOpen(true)}
                className="flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-[#f5d27a]/55 bg-[#12161f]/92 px-2 sm:min-w-[40px] sm:px-2.5 lg:px-3 text-xs font-bold text-[#ffe08a] hover:bg-[#1e2634] transition-colors whitespace-nowrap"
                aria-label="Choose or preview music"
                title="Open Music & Preview menu"
              >
                <Music className="h-4 w-4 shrink-0" />
                <span className="hidden lg:inline">Songs</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:min-w-[40px] sm:px-2.5 lg:px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  musicPlaying
                    ? 'border-emerald-300/75 bg-emerald-700/90 text-white hover:bg-emerald-600/90'
                    : 'border-white/20 bg-[#12161f]/90 text-slate-200 hover:bg-[#1e2634]'
                }`}
                aria-label={musicPlaying ? 'Turn music off' : 'Turn music on'}
                title={musicPlaying ? `Music On (${currentTrack.title})` : 'Turn music on'}
              >
                {musicPlaying ? <Volume2 className="h-4 w-4 shrink-0 text-emerald-200" /> : <VolumeX className="h-4 w-4 shrink-0 text-slate-300" />}
                <span className="hidden xl:inline">{musicPlaying ? 'Music On' : 'Music Off'}</span>
                <span className="hidden sm:inline xl:hidden">{musicPlaying ? 'Music' : 'Muted'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:min-w-[40px] sm:px-2.5 lg:px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  !sfxMuted
                    ? 'border-sky-300/75 bg-sky-700/90 text-white hover:bg-sky-600/90'
                    : 'border-white/20 bg-[#12161f]/90 text-slate-200 hover:bg-[#1e2634]'
                }`}
                aria-label={sfxMuted ? 'Turn race sounds on' : 'Turn race sounds off'}
                title={sfxMuted ? 'Turn race sounds on (M)' : 'Turn race sounds off (M)'}
              >
                {!sfxMuted ? <Bell className="h-4 w-4 shrink-0 text-sky-200" /> : <BellOff className="h-4 w-4 shrink-0 text-slate-300" />}
                <span className="hidden sm:inline">{!sfxMuted ? 'SFX' : 'No SFX'}</span>
              </button>
              <button
                type="button"
                onClick={handleCycleLightingMode}
                className={`flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border px-2 sm:min-w-[40px] sm:px-2.5 lg:px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  state.lightingMode === 'day'
                    ? 'border-amber-300/80 bg-amber-600/90 text-white hover:bg-amber-500/90'
                    : state.lightingMode === 'night'
                      ? 'border-indigo-300/80 bg-indigo-900/92 text-indigo-100 hover:bg-indigo-800/92'
                      : 'border-white/14 bg-[#12161f]/90 text-[#ffe08a] hover:bg-[#1e2634]'
                }`}
                aria-label="Switch Day or Night lighting"
                title="Switch Day / Night lighting (L)"
              >
                {state.lightingMode === 'day' ? (
                  <Sun className="h-4 w-4 shrink-0 text-amber-100" />
                ) : state.lightingMode === 'night' ? (
                  <Moon className="h-4 w-4 shrink-0 text-indigo-200" />
                ) : (
                  <Sparkles className="h-4 w-4 shrink-0 text-[#ffe08a]" />
                )}
                <span className="hidden lg:inline">
                  {state.lightingMode === 'day' ? 'Day' : state.lightingMode === 'night' ? 'Night' : 'Auto'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCycleCamera}
                className="flex h-11 min-w-0 items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-[#12161f]/90 px-2 sm:min-w-[40px] sm:px-2.5 lg:px-3 text-xs font-semibold text-white hover:bg-[#1e2634] transition-colors whitespace-nowrap"
                aria-label="Switch camera view"
                title="Switch camera (C)"
              >
                <Camera className="h-4 w-4 shrink-0 text-[#ffe08a]" />
                <span className="hidden lg:inline">{activeCameraLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex h-11 min-w-0 items-center justify-center rounded-xl border border-white/14 bg-[#12161f]/90 text-white hover:bg-[#1e2634] transition-colors sm:w-10 lg:w-11 sm:shrink-0"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="h-5 w-5 shrink-0" /> : <Maximize className="h-5 w-5 shrink-0" />}
              </button>
            </div>
          </div>

          {/* 3-2-1-GO Countdown Overlay */}
          {countdownNum !== null && (
            <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center px-4 text-center">
              <div
                key={countdownNum}
                className="animate-countdown-beat font-display text-hero-title text-[clamp(4.8rem,22vw,10.5rem)] font-black leading-none text-[#fff8ed]"
              >
                {countdownNum === 0 ? 'GO!' : countdownNum}
              </div>
              {countdownNum === 0 && (
                <div className="mt-3 max-w-full rounded-xl border border-[#ffe08a]/55 bg-[#080c16]/90 px-4 py-2 sm:px-5 font-display text-lg sm:text-2xl font-extrabold text-[#ffe08a] text-hud-crisp shadow-2xl">
                  {currentEvent.startCallout}
                </div>
              )}
            </div>
          )}

          {/* Winner Reveal & Celebration Modal */}
          {phase === 'finished' && winnerResult && (
            <WinnerCeremony
              result={winnerResult}
              history={state.history}
              onRaceAgain={() => handleStartRace(false)}
              onShuffleAndRace={() => handleStartRace(true)}
              onChangeEvent={() => setEventsOpen(true)}
              onBackToLine={handleReset}
            />
          )}

          {/* Collapsible Bottom Control Dock (zero side-panel clutter) */}
          {phase !== 'finished' && (
            <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center safe-bottom safe-x">
              <button
                type="button"
                onClick={() => setDockCollapsed((c) => !c)}
                className="pointer-events-auto mb-1 flex min-h-[36px] sm:h-8 items-center gap-1 rounded-t-lg border border-b-0 border-white/12 bg-[#12161e]/92 px-4 text-[11px] font-medium text-slate-200 hover:bg-[#1e2634] transition-colors"
                aria-label={dockCollapsed ? 'Show race controls' : 'Hide race controls'}
              >
                {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
              </button>

              {!dockCollapsed && (
                <div className="pointer-events-auto w-full max-w-[980px] rounded-2xl border border-[#f5d27a]/30 bg-[#12161e]/95 p-2.5 sm:p-4 shadow-[0_20px_56px_rgba(0,0,0,0.62)]">
                  {/* Optional inline race duration bar: 30s, 1m, 2m, 5m, 10m, 15m, 30m + Custom */}
                  {showCustomDuration && (
                    <div className="mb-2.5 space-y-2.5 border-b border-white/10 pb-2.5">
                      <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                        {DURATION_PRESETS.map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => {
                              handleDurationSelect(sec);
                              setShowCustomInputs(false);
                            }}
                            className={`min-h-[40px] min-w-[46px] rounded-xl px-2.5 sm:px-3 text-xs font-bold font-mono-tabular active:scale-95 transition-[transform,background-color,border-color,color] duration-150 ${
                              state.durationSec === sec && !showCustomInputs
                                ? 'bg-[#f5d27a] text-[#14171f] shadow-[0_4px_12px_rgba(245,210,122,0.35)]'
                                : 'border border-white/14 bg-white/6 text-white hover:bg-white/14'
                            }`}
                          >
                            {formatDurationLabel(sec)}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setShowCustomInputs((v) => !v)}
                          className={`min-h-[40px] rounded-xl px-3 text-xs font-bold active:scale-95 transition-[transform,background-color,border-color,color] duration-150 ${
                            showCustomInputs || !DURATION_PRESETS.includes(state.durationSec)
                              ? 'border border-[#f5d27a] bg-[#362912] text-[#ffe08a]'
                              : 'border border-white/14 bg-white/6 text-slate-100 hover:bg-white/14'
                          }`}
                        >
                          Custom
                        </button>
                      </div>

                      {showCustomInputs && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const mins = Math.max(0, Math.floor(Number(customMinInput) || 0));
                            const secs = Math.max(0, Math.floor(Number(customSecInput) || 0));
                            const total = mins * 60 + secs;
                            if (total >= 5 && total <= 7200) {
                              handleDurationSelect(total);
                              setShowCustomInputs(false);
                              setShowCustomDuration(false);
                              flashNotice(`Race length set to ${formatDurationLabel(total)}`);
                            } else {
                              flashNotice('Enter between 5 seconds and 120 minutes.');
                            }
                          }}
                          className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#0b0f17] px-3 py-2"
                        >
                          <label className="flex items-center gap-1.5 text-xs text-slate-300">
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={120}
                              value={customMinInput}
                              onChange={(e) => setCustomMinInput(e.target.value)}
                              className="h-[40px] w-16 rounded-lg border border-white/18 bg-[#121723] px-2 text-center font-mono-tabular text-base sm:text-xs text-white focus:border-[#f5d27a] focus:outline-none"
                              aria-label="Custom race minutes"
                            />
                            <span>min</span>
                          </label>
                          <label className="flex items-center gap-1.5 text-xs text-slate-300">
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={59}
                              value={customSecInput}
                              onChange={(e) => setCustomSecInput(e.target.value)}
                              className="h-[40px] w-16 rounded-lg border border-white/18 bg-[#121723] px-2 text-center font-mono-tabular text-base sm:text-xs text-white focus:border-[#f5d27a] focus:outline-none"
                              aria-label="Custom race seconds"
                            />
                            <span>sec</span>
                          </label>
                          <button
                            type="submit"
                            className="btn-gold min-h-[40px] rounded-lg px-4 text-xs font-bold"
                          >
                            Set Time
                          </button>
                        </form>
                      )}

                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-0.5">
                        <span className="text-xs text-slate-300">Volume</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={state.audio.volume}
                          onChange={(e) => handleChangeVolume(Number(e.target.value))}
                          className="h-2.5 w-36 sm:w-32 accent-[#f5d27a] cursor-pointer"
                          aria-label="Master volume"
                        />
                        <span className="font-mono-tabular w-9 text-xs text-[#ffe08a]">
                          {Math.round(state.audio.volume * 100)}%
                        </span>
                      </div>

                      <div className="flex flex-col items-center gap-1.5 border-t border-white/10 pt-2.5 sm:flex-row sm:justify-center sm:gap-2">
                        <span className="text-xs font-semibold text-slate-300">
                          Graphics ({state.qualityTier === 'auto' ? `Auto: ${resolvedTier}` : state.qualityTier})
                        </span>
                        <div className="grid w-full max-w-[360px] grid-cols-4 gap-1.5 sm:flex sm:w-auto sm:max-w-none">
                          {(['auto', 'performance', 'balanced', 'high'] as QualityTier[]).map((tier) => (
                            <button
                              key={tier}
                              type="button"
                              onClick={() => handleChangeQualityTier(tier)}
                              className={`min-h-[36px] rounded-lg px-1.5 text-[11px] font-bold capitalize transition-colors whitespace-nowrap sm:px-3 sm:text-xs ${
                                state.qualityTier === tier
                                  ? 'bg-[#f5d27a] text-[#14171f]'
                                  : 'border border-white/14 bg-white/6 text-slate-200 hover:bg-white/14'
                              }`}
                            >
                              {tier === 'performance' ? 'Perf' : tier}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Spacious Main Controls Row */}
                  <div className="flex flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                    <div className="flex flex-nowrap items-center justify-center gap-1.5 sm:justify-start sm:gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEventsOpen(true)}
                        className="btn-obsidian flex min-h-[44px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#fff9ee] whitespace-nowrap sm:flex-none sm:min-h-[46px] sm:gap-2 sm:px-4 sm:text-sm"
                      >
                        <Sparkles className="h-4 w-4 shrink-0 text-[#f5d27a]" />
                        <span className="truncate">{currentEvent.shortName}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNamesOpen(true)}
                        className="btn-obsidian flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#fff9ee] whitespace-nowrap sm:min-h-[46px] sm:gap-2 sm:px-4 sm:text-sm"
                      >
                        <Users className="h-4 w-4 shrink-0 text-[#f5d27a]" />
                        <span className="font-mono-tabular">{activeRacerCount}</span>
                        <span className="hidden sm:inline">Racers</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setRacerPickerOpen(true)}
                        className="btn-obsidian flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#fff9ee] whitespace-nowrap sm:min-h-[46px] sm:gap-2 sm:px-4 sm:text-sm"
                        title="Choose racer type or Anything Goes lineup"
                      >
                        <Shuffle className="h-4 w-4 shrink-0 text-[#38bdf8]" />
                        <span className="hidden md:inline">{activeLineupLabel}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCustomDuration((s) => !s)}
                        className="btn-obsidian flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#fff9ee] whitespace-nowrap sm:min-h-[46px] sm:gap-2 sm:px-4 sm:text-sm"
                      >
                        <SlidersHorizontal className="h-4 w-4 shrink-0 text-[#f5d27a]" />
                        <span className="font-mono-tabular">{formatDurationLabel(state.durationSec)}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMusicOpen(true)}
                        className="btn-obsidian flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[#fff9ee] whitespace-nowrap sm:min-h-[46px] sm:gap-2 sm:px-4 sm:text-sm"
                        aria-label="Open songs and audio"
                      >
                        <Music className="h-4 w-4 shrink-0 text-[#f5d27a]" />
                        <span className="hidden sm:inline">Songs</span>
                      </button>
                    </div>

                    <div className="flex items-center justify-center gap-2 sm:justify-end sm:gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          raceAudio.playClick();
                          rebuildLineup(
                            stateRef.current.activeNames,
                            stateRef.current.maxParticipants,
                            stateRef.current.randomSampleFromPool,
                            stateRef.current.selectedEventId,
                            false
                          );
                          flashNotice('Lanes randomly reassigned.');
                        }}
                        disabled={phase === 'racing' || phase === 'countdown'}
                        className="btn-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#fff9ee] disabled:opacity-40"
                        aria-label="Shuffle lanes"
                        title="Randomly shuffle lanes"
                      >
                        <Shuffle className="h-4 w-4" />
                      </button>

                      {phase === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleStartRace(false)}
                          className="btn-championship flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-6 text-sm sm:text-base font-extrabold text-[#fff9ee] active:scale-[0.985] transition-[transform,opacity,filter] duration-150 whitespace-nowrap"
                        >
                          <Play className="h-4 w-4 fill-current" />
                          Start Race
                        </button>
                      )}

                      {(phase === 'racing' || phase === 'paused') && (
                        <>
                          <button
                            type="button"
                            onClick={handlePauseToggle}
                            className="btn-gold flex min-h-[46px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-[transform,opacity,filter] duration-150 whitespace-nowrap"
                          >
                            {phase === 'paused' ? (
                              <>
                                <Play className="h-4 w-4 fill-current" />
                                Resume
                              </>
                            ) : (
                              <>
                                <Pause className="h-4 w-4 fill-current" />
                                Pause
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleRestart}
                            className="flex h-11 items-center gap-1.5 rounded-xl border border-white/14 bg-white/8 px-3 text-xs font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                            title="Restart race with new random draw"
                          >
                            <RotateCcw className="h-4 w-4" />
                            <span className="hidden sm:inline">Restart</span>
                          </button>
                          <button
                            type="button"
                            onClick={handleReset}
                            className="flex h-11 items-center rounded-xl border border-white/14 bg-white/8 px-3 text-xs font-semibold text-slate-200 hover:bg-white/15 transition-colors whitespace-nowrap"
                          >
                            Reset
                          </button>
                        </>
                      )}

                      {phase === 'countdown' && (
                        <button
                          type="button"
                          onClick={handleReset}
                          className="flex min-h-[46px] items-center rounded-xl border border-white/20 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/18 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Name Manager Modal */}
      <NameManagerModal
        open={namesOpen}
        onClose={() => setNamesOpen(false)}
        names={state.activeNames}
        onChangeNames={handleChangeNames}
        maxParticipants={state.maxParticipants}
        onChangeMaxParticipants={handleChangeMaxParticipants}
        randomSampleFromPool={state.randomSampleFromPool}
        onChangeRandomSample={(next) => setState((prev) => ({ ...prev, randomSampleFromPool: next }))}
        avoidDuplicates={state.avoidDuplicates}
        onChangeAvoidDuplicates={(next) => setState((prev) => ({ ...prev, avoidDuplicates: next }))}
        savedLists={state.savedLists}
        onSaveList={handleSaveList}
        onDeleteList={handleDeleteList}
        onLoadList={handleLoadList}
        onReshuffleLineup={() => {
          rebuildLineup(
            stateRef.current.activeNames,
            stateRef.current.maxParticipants,
            stateRef.current.randomSampleFromPool,
            stateRef.current.selectedEventId,
            false
          );
        }}
      />

      {/* Racing Event Picker Modal */}
      <EventPickerModal
        open={eventsOpen}
        onClose={() => setEventsOpen(false)}
        selectedEventId={state.selectedEventId}
        onSelectEvent={(id) => {
          const ev = EVENT_MAP[id];
          if (ev) handleSelectEvent(ev, true);
        }}
      />

      {/* Racer Type & Anything Goes Lineup Picker Modal */}
      <RacerPickerModal
        open={racerPickerOpen}
        onClose={() => setRacerPickerOpen(false)}
        lineupMode={state.racerLineupMode}
        eventShortName={currentEvent.shortName}
        onSelectLineupMode={handleSelectLineupMode}
      />

      {/* Music & Live Preview Modal */}
      <MusicModal
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
        muted={!musicPlaying}
        sfxMuted={sfxMuted}
        volume={state.audio.volume}
        selectedTrackSlug={state.audio.selectedTrackId || getRecommendedTrackSlug(state.selectedEventId)}
        onToggleMute={handleToggleMusic}
        onToggleSfx={handleToggleSfx}
        onChangeVolume={handleChangeVolume}
        onSelectTrack={handleSelectMusicTrack}
      />

      {/* Opt-in diagnostics overlay (?perf=1 only; invisible in normal gameplay) */}
      {perfParam && perfSnap && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed left-2 top-2 z-[95] rounded-lg border border-emerald-400/50 bg-[#05080f]/90 px-2.5 py-1.5 font-mono text-[10px] leading-tight text-emerald-200 shadow-xl"
        >
          <div>
            {perfSnap.avgFps.toFixed(1)} FPS · {perfSnap.avgFrameMs.toFixed(1)}ms (p95 {perfSnap.p95FrameMs.toFixed(1)} / max {perfSnap.maxFrameMs.toFixed(1)}) · LF33:{perfSnap.longFrames33} LF50:{perfSnap.longFrames50}
          </div>
          <div>
            {perfSnap.qualityTier}→{perfSnap.resolvedTier} · AA:{perfSnap.antialias ? 'on' : 'off'} · Sh:{perfSnap.shadowsEnabled ? perfSnap.shadowMapSize : 'off'} · Aniso:{perfSnap.maxAnisotropy} · DPR:{perfSnap.pixelRatio.toFixed(2)} · P:{perfSnap.particleStride}x
          </div>
          <div>
            DC:{perfSnap.drawCalls} · Tri:{perfSnap.triangles} · Geo:{perfSnap.geometries} · Tex:{perfSnap.textures} · Boot:{perfSnap.bootMs}ms · Sw:{perfSnap.lastTransitionMs}ms · GLerr:{perfSnap.webglErrors}
          </div>
          <div className="truncate opacity-80">
            {perfSnap.gpuRenderer || 'GPU unknown'} · {perfSnap.adaptiveNote}
          </div>
        </div>
      )}
    </div>
  );
}
