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
import { WinnerCeremony } from './components/WinnerCeremony';
import { DURATION_PRESETS, EVENT_MAP, RACE_EVENTS, RACER_COLORS } from './data/events';
import { raceAudio } from './lib/audio';
import { CHRISTMAS_TRACKS, christmasMusic, getRecommendedTrackSlug, type MusicTrackInfo } from './lib/christmasMusic';
import { secureShuffle } from './lib/random';
import { loadPersistedState, savePersistedState } from './lib/storage';
import { RaceEngine } from './three/RaceEngine';
import type {
  CameraMode,
  LightingMode,
  PersistedState,
  RaceEventDef,
  RaceHistoryItem,
  RacePhase,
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
  randomSampleFromPool: boolean
): RacerSlot[] {
  const capped = Math.max(2, Math.min(100, maxParticipants));
  const working = poolNames.filter((name) => typeof name === 'string' && name.trim().length > 0);
  const selected =
    randomSampleFromPool && working.length > capped
      ? secureShuffle(working).slice(0, capped)
      : working.slice(0, capped);

  // Always randomly assign names to starting lanes so position is fresh each lineup
  const assigned = secureShuffle(selected);
  const colorOrder = secureShuffle(RACER_COLORS);

  return assigned.map((name, idx) => {
    const palette = colorOrder[idx % colorOrder.length];
    return {
      laneIndex: idx,
      displayNumber: idx + 1,
      name,
      colorHex: palette.primary,
      secondaryColorHex: palette.secondary,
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
  const [state, setState] = useState<PersistedState>(() => loadPersistedState());
  const [showOpeningScreen, setShowOpeningScreen] = useState(true);
  const [loadingExiting, setLoadingExiting] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [engineReady, setEngineReady] = useState(false);
  const [engineError, setEngineError] = useState(false);
  const [christmasMusicOn, setChristmasMusicOn] = useState(false);
  const [currentTrack, setCurrentTrack] = useState<MusicTrackInfo>(() => christmasMusic.getCurrentTrack());
  const [phase, setPhase] = useState<RacePhase>('title');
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
  const [notice, setNotice] = useState<string | null>(null);
  const [showCustomDuration, setShowCustomDuration] = useState<boolean>(false);
  const [customDurInput, setCustomDurInput] = useState<string>(String(state.durationSec / 60));

  const [slots, setSlots] = useState<RacerSlot[]>(() =>
    buildRacerSlots(state.activeNames, state.maxParticipants, state.randomSampleFromPool)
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

  const dismissOpeningScreen = useCallback(() => {
    setLoadingExiting(true);
    window.setTimeout(() => setShowOpeningScreen(false), 350);
  }, []);

  // Wait for the graphics engine to report readiness before dismissing the loader.
  useEffect(() => {
    if (!showOpeningScreen) return;
    setLoadingExiting(false);
    let rafId = 0;
    let finishTimer = 0;
    let warningTimer = 0;

    if (engineReady || engineError) {
      setLoadingProgress(100);
      finishTimer = window.setTimeout(() => dismissOpeningScreen(), engineError ? 350 : 250);
      return () => window.clearTimeout(finishTimer);
    }

    setLoadingProgress(0);
    const startedAt = performance.now();
    const step = (now: number) => {
      const linear = Math.min(1, (now - startedAt) / 4500);
      const eased = 1 - Math.pow(1 - linear, 2.2);
      setLoadingProgress(Math.min(92, Math.round(eased * 92)));
      if (linear < 1) rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    warningTimer = window.setTimeout(() => {
      flashNotice('Graphics are taking longer to start. Keep this page open while the device finishes loading.');
    }, 20000);
    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(warningTimer);
    };
  }, [showOpeningScreen, engineReady, engineError, dismissOpeningScreen, flashNotice]);

  // Persist settings/lists/history to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  const sfxMuted = state.audio.sfxMuted ?? state.audio.muted;

  // Keep upgraded Holiday & Non-Holiday Symphonic Suite synced with track changes and persisted selection
  useEffect(() => {
    const savedSlug = stateRef.current.audio.selectedTrackId;
    if (savedSlug) {
      const info = christmasMusic.selectTrack(savedSlug, false);
      setCurrentTrack(info);
    } else {
      const initialEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
      const rec = getRecommendedTrackSlug(initialEv.id);
      const info = christmasMusic.selectTrack(rec, false);
      setCurrentTrack(info);
    }
    christmasMusic.setOnTrackChange((info) => {
      setCurrentTrack(info);
    });
  }, []);

  useEffect(() => {
    christmasMusic.setVolume(christmasMusicOn ? state.audio.volume : 0);
  }, [state.audio.volume, christmasMusicOn]);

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

  // Mount isolated Three.js RaceEngine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    let engine: RaceEngine | null = null;
    // Let the browser paint the lightweight loader before Three.js does heavy startup work.
    const startTimer = window.setTimeout(() => {
      const initialEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
      try {
      engine = new RaceEngine(mount, initialEv, slotsRef.current, {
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
        onTimerUpdate: (rem, prog, lead) => {
          setRemainingSec(rem);
          setProgress(prog);
          setLeaderName(lead);
        },
        onFinalSecondTick: () => {
          raceAudio.playFinalTick();
        },
        onRaceFinished: (result) => {
          setRemainingSec(0);
          setProgress(1);
          setWinnerResult(result);
          setPhase('finished');
          const finishedEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
          raceAudio.playFinishFanfare(Boolean(finishedEv.isHoliday));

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
      }, stateRef.current.lightingMode);

      engine.setCameraMode(stateRef.current.cameraMode);
      engine.setDuration(stateRef.current.durationSec);
      if (labelsMountRef.current) {
        engine.attachLabelsLayer(labelsMountRef.current);
      }
      engineRef.current = engine;
      setEngineReady(true);
    } catch (err) {
      setEngineError(true);
      console.error('3D engine failed to start:', err);
      flashNotice('3D graphics could not start on this device. Try reloading or closing extra tabs.');
      }
    }, 120);

    return () => {
      window.clearTimeout(startTimer);
      raceAudio.stopAtmosphere();
      engine?.dispose();
      engineRef.current = null;
    };
  }, [flashNotice]);

  // Apply every event selection after the 3D engine exists. Event selection can
  // happen while the canvas is still booting; never silently drop that change.
  useEffect(() => {
    if (!engineReady || !engineRef.current) return;
    const selectedEvent = EVENT_MAP[state.selectedEventId] || RACE_EVENTS[0];
    const nextSlots = slotsRef.current;
    engineRef.current.rebuildScene(selectedEvent, nextSlots);
    engineRef.current.resetToLine(nextSlots);
    engineRef.current.setPhase(phaseRef.current === 'title' ? 'ready' : phaseRef.current);
  }, [engineReady, state.selectedEventId]);

  // Update engine camera mode immediately
  useEffect(() => {
    engineRef.current?.setCameraMode(state.cameraMode);
  }, [state.cameraMode]);

  // Update engine Day/Night lighting immediately without resetting racers
  useEffect(() => {
    engineRef.current?.setLightingMode(state.lightingMode);
  }, [state.lightingMode]);

  const rebuildLineup = useCallback(
    (
      nextNames: string[] = stateRef.current.activeNames,
      nextMax: number = stateRef.current.maxParticipants,
      nextRandomSample: boolean = stateRef.current.randomSampleFromPool,
      nextEventId: RaceThemeId = stateRef.current.selectedEventId,
      rebuildWorld = false
    ) => {
      const nextSlots = buildRacerSlots(nextNames, nextMax, nextRandomSample);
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

  const handleSelectEvent = useCallback(
    (eventId: RaceThemeId) => {
      const ev = RACE_EVENTS.find((event) => event.id === eventId);
      if (!ev) return;
      raceAudio.unlock();
      raceAudio.playClick();
      raceAudio.stopAtmosphere();

      // Auto-match music vibe when switching between holiday and non-holiday worlds
      const currentSlug = stateRef.current.audio.selectedTrackId;
      const activeTrackDef = CHRISTMAS_TRACKS.find((t) => t.slug === currentSlug);
      const wantHoliday = Boolean(ev.isHoliday);
      let nextTrackSlug = currentSlug;
      if (!activeTrackDef || activeTrackDef.isHoliday !== wantHoliday) {
        nextTrackSlug = getRecommendedTrackSlug(ev.id);
        const info = christmasMusic.selectTrack(nextTrackSlug, christmasMusicOn);
        setCurrentTrack(info);
        if (christmasMusicOn) {
          christmasMusic.setVolume(stateRef.current.audio.volume || 0.72);
        }
      }

      setState((prev) => ({
        ...prev,
        selectedEventId: ev.id,
        audio: nextTrackSlug ? { ...prev.audio, selectedTrackId: nextTrackSlug } : prev.audio,
      }));
      setWinnerResult(null);
      setProgress(0);
      setRemainingSec(stateRef.current.durationSec);
      // Choosing an event enters its playable race setup instead of leaving the title screen unchanged.
      // The selected event is synchronised by the engine-ready effect below,
      // including selections made while the 3D engine is still starting.
      setPhase('ready');
    },
    [christmasMusicOn]
  );

  const handleEnterReady = useCallback(() => {
    raceAudio.unlock();
    raceAudio.playClick();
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
      if (!engineReady || !engineRef.current) {
        flashNotice('The race graphics are still loading. Please wait a moment, then start again.');
        return;
      }

      const activeSlots = reshuffle
        ? rebuildLineup(
            stateRef.current.activeNames,
            stateRef.current.maxParticipants,
            stateRef.current.randomSampleFromPool,
            stateRef.current.selectedEventId,
            true
          )
        : slotsRef.current;

      setWinnerResult(null);
      setCountdownNum(3);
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
    [engineReady, flashNotice, rebuildLineup]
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
    const clean = Math.max(1, Math.min(86400, Math.round(sec)));
    raceAudio.unlock();
    raceAudio.playClick();
    setState((prev) => ({ ...prev, durationSec: clean }));
    setCustomDurInput(String(clean / 60));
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
    const order: LightingMode[] = ['day', 'night'];
    const labels: Record<LightingMode, string> = {
      auto: 'Day',
      day: 'Day',
      night: 'Night',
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
        audio: { ...prev.audio, sfxMuted: nextMuted, muted: nextMuted },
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

  // Name management handlers
  const handleChangeNames = useCallback(
    (nextNames: string[]) => {
      // Update the ref synchronously so rapid Android taps cannot read a stale roster.
      stateRef.current = { ...stateRef.current, activeNames: nextNames };
      setState((prev) => ({ ...prev, activeNames: nextNames }));
      // Always sync the visible lineup, including when the roster is cleared.
      rebuildLineup(
        nextNames,
        stateRef.current.maxParticipants,
        stateRef.current.randomSampleFromPool,
        stateRef.current.selectedEventId,
        false
      );
    },
    [rebuildLineup]
  );

  const handleChangeMaxParticipants = useCallback(
    (nextMax: number) => {
      const safeMax = Math.max(2, Math.min(100, Math.round(nextMax)));
      // Keep the ref current during rapid slider movement on touch screens.
      stateRef.current = { ...stateRef.current, maxParticipants: safeMax };
      setState((prev) => ({ ...prev, maxParticipants: safeMax }));
      // Rebuild only the racer lineup; rebuilding the entire 3D world for
      // every slider tick made the control feel unresponsive on mobile.
      rebuildLineup(
        stateRef.current.activeNames,
        safeMax,
        stateRef.current.randomSampleFromPool,
        stateRef.current.selectedEventId,
        false
      );
    },
    [rebuildLineup]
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
      if (namesOpen || eventsOpen || musicOpen) {
        if (e.key === 'Escape') {
          setNamesOpen(false);
          setEventsOpen(false);
          setMusicOpen(false);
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
  ]);

  const activeCameraLabel =
    CAMERA_MODES.find((m) => m.id === state.cameraMode)?.label ?? 'Broadcast';
  const featuredEvents = useMemo(() => {
    const featured = RACE_EVENTS.filter((e) => e.isFeatured);
    return featured.sort((a, b) => {
      if (a.id === 'polarbear') return -1;
      if (b.id === 'polarbear') return 1;
      return 0;
    });
  }, []);
  const isFinalWarning = phase === 'racing' && remainingSec <= 5;
  const activeRacerCount = Math.min(state.activeNames.length, state.maxParticipants);
  const loadingStageLabel =
    loadingProgress < 25
      ? 'Carving curved tracks & alpine scenery…'
      : loadingProgress < 50
        ? 'Sculpting racers, polar bears & fjords…'
        : loadingProgress < 76
          ? 'Tuning holiday & everyday orchestras…'
          : loadingProgress < 96
            ? `Preparing all ${RACE_EVENTS.length} 3D race worlds…`
            : 'Waiting for your device graphics to finish…';

  const handleToggleMusic = useCallback(() => {
    raceAudio.unlock();
    if (christmasMusicOn) {
      christmasMusic.stop();
      setChristmasMusicOn(false);
      setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: true } }));
      flashNotice('Music off');
    } else {
      const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
      if (stateRef.current.audio.volume === 0) {
        setState((prev) => ({ ...prev, audio: { ...prev.audio, volume: vol, musicMuted: false } }));
      } else {
        setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: false } }));
      }
      christmasMusic.setVolume(vol);
      const started = christmasMusic.start(stateRef.current.audio.selectedTrackId || getRecommendedTrackSlug(stateRef.current.selectedEventId));
      setChristmasMusicOn(started);
      setCurrentTrack(christmasMusic.getCurrentTrack());
      flashNotice(started ? `Music on: ${christmasMusic.getCurrentTrack().title}` : 'Tap again to start music');
    }
  }, [christmasMusicOn, flashNotice]);

  const handleSelectMusicTrack = useCallback((track: MusicTrackInfo) => {
    raceAudio.unlock();
    const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, selectedTrackId: track.slug, musicMuted: false, volume: vol },
    }));
    christmasMusic.setVolume(vol);
    christmasMusic.start(track.slug);
    setChristmasMusicOn(true);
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
    christmasMusic.setVolume(christmasMusicOn ? clean : 0);
    raceAudio.setSettings(stateRef.current.audio.sfxMuted ?? stateRef.current.audio.muted, clean);
  }, [christmasMusicOn]);

  const handleNextTrack = useCallback(() => {
    raceAudio.unlock();
    const vol = stateRef.current.audio.volume > 0 ? stateRef.current.audio.volume : 0.72;
    if (!christmasMusicOn) {
      setState((prev) => ({ ...prev, audio: { ...prev.audio, musicMuted: false, volume: vol } }));
      christmasMusic.setVolume(vol);
      christmasMusic.start(stateRef.current.audio.selectedTrackId || getRecommendedTrackSlug(stateRef.current.selectedEventId));
      setChristmasMusicOn(true);
    }
    const next = christmasMusic.nextTrack();
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, selectedTrackId: next.slug },
    }));
    setCurrentTrack(next);
    flashNotice(`Now playing: ${next.title}`);
  }, [christmasMusicOn, flashNotice]);

  return (
    <div
      ref={appRootRef}
      className="fixed inset-0 h-[100dvh] w-full overflow-hidden bg-[#14171f] text-[#f8f5ef] select-none"
    >
      {/* Refined Opening Loading Screen with Smooth Eased Transition */}
      {showOpeningScreen && (
        <div
          className={`fixed inset-0 z-[100] flex min-h-[100dvh] flex-col items-center justify-center overflow-x-hidden overflow-y-auto bg-[#070a11] px-4 py-6 text-center transition-all duration-500 ease-out safe-top safe-bottom ${
            loadingExiting ? 'pointer-events-none scale-[1.02] opacity-0' : 'opacity-100'
          }`}
          role="status"
          aria-label="Loading Little Red's Big Races"
        >
          <img
            src={`${import.meta.env.BASE_URL}images/banner-sleds.jpg`}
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

          {/* Subtle ambient falling snow */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => (
              <span
                key={i}
                className="snow-flake absolute top-[-14px] rounded-full"
                style={{
                  left: `${(i * 39 + 9) % 100}%`,
                  width: `${3 + (i % 3) * 1.4}px`,
                  height: `${3 + (i % 3) * 1.4}px`,
                  animationDelay: `${(i % 7) * -0.8}s`,
                  animationDuration: `${5.8 + (i % 4) * 1.1}s`,
                }}
              />
            ))}
          </div>

          <div className="hero-entrance relative z-10 my-auto flex w-full max-w-md flex-col items-center rounded-3xl border border-[#ffe08a]/35 bg-[#090d16]/94 px-6 py-8 shadow-[0_32px_90px_rgba(0,0,0,0.9)]">
            <div className="relative h-[clamp(7.75rem,21dvh,10.5rem)] w-[clamp(7.75rem,21dvh,10.5rem)] shrink-0 overflow-hidden rounded-3xl border-[1.5px] border-[#ffe08a] bg-[#0e131e] shadow-[0_22px_58px_rgba(0,0,0,0.92),0_0_32px_rgba(245,210,122,0.24)]">
              <img
                src={`${import.meta.env.BASE_URL}images/crest-trophy.jpg`}
                alt="Little Red's Big Races crest"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="font-eyebrow mt-5 text-[11px] text-[#ffe08a] text-hud-crisp">
              Preparing the Starting Gate
            </div>
            <h1 className="mt-1.5 font-display text-gold-gradient text-3xl sm:text-4xl font-black tracking-[-0.025em]">
              Little Red&apos;s Big Races
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-semibold text-[#f3e6c8]">
              {RACE_EVENTS.length} Sculpted 3D Worlds · Up to 100 Racers · {CHRISTMAS_TRACKS.length} Orchestral Songs
            </p>

            <div className="mt-6 w-full max-w-[23rem]">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#fff2d4]">
                <span className="truncate pr-3 text-left">{loadingStageLabel}</span>
                <span className="font-mono-tabular font-bold text-[#ffe08a]">{loadingProgress}%</span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-lg border border-[#ffe08a]/40 bg-[#121723] shadow-[inset_0_1px_4px_rgba(0,0,0,0.75)]">
                <div
                  className="h-full rounded-lg transition-[width] duration-75"
                  style={{ width: `${loadingProgress}%`, background: "repeating-linear-gradient(135deg, #c51e32 0px, #c51e32 10px, #fff7e8 10px, #fff7e8 20px)", boxShadow: "0 0 12px rgba(220,35,55,.55)", minWidth: loadingProgress > 0 ? "8px" : "0" }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={dismissOpeningScreen}
              className="btn-obsidian mt-6 min-h-[44px] rounded-xl px-6 text-xs font-bold tracking-wide text-[#faf6ee]"
            >
              Skip Intro
            </button>
          </div>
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
        <div className="pointer-events-none absolute inset-0 z-20 flex min-h-0 flex-col justify-start gap-4 overflow-y-auto p-3 sm:p-5 lg:p-8 safe-top safe-bottom">
          {/* Bottom-only subtle edge legibility gradient — keeps 3D center 100% sharp & bright */}
          <div
            className="pointer-events-none fixed inset-x-0 bottom-0 h-[28vh] -z-10"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,11,18,0) 0%, rgba(8,11,18,0.22) 55%, rgba(8,11,18,0.68) 100%)',
            }}
          />

          {/* Top bar — compact crisp controls hugging the corners */}
          <div className="flex min-w-0 flex-col items-stretch gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5 rounded-xl border border-[#ffe08a]/40 bg-[#0b0f18]/92 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#ffe8b5] shadow-[0_10px_28px_rgba(0,0,0,0.5)]">
              <Sparkles className="h-4 w-4 text-[#ffd97a]" />
              <span>{currentEvent.name}</span>
              <span className="text-white/35">·</span>
              <span className="font-mono-tabular text-white">{activeRacerCount} racers</span>
            </div>
            <div className="pointer-events-auto grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2">
              <button
                type="button"
                onClick={() => setMusicOpen(true)}
                className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/55 bg-[#0d121c]/94 px-4 text-xs sm:text-sm font-bold text-[#ffe7a4] hover:bg-[#192133] transition-colors whitespace-nowrap"
                title="Preview holiday & everyday songs and choose your soundtrack"
              >
                <Music className="h-4 w-4 text-[#ffd97a]" />
                <span>Songs &amp; Preview</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMusic}
                className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap ${
                  christmasMusicOn
                    ? 'border-emerald-300/75 bg-emerald-800/94 text-white hover:bg-emerald-700/94'
                    : 'border-white/22 bg-[#0d121c]/94 text-slate-200 hover:bg-[#192133]'
                }`}
                aria-label={christmasMusicOn ? 'Turn music off' : 'Turn music on'}
              >
                {christmasMusicOn ? <Volume2 className="h-4 w-4 text-emerald-200" /> : <VolumeX className="h-4 w-4 text-slate-300" />}
                <span>{christmasMusicOn ? 'Music On' : 'Music Off'}</span>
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
                  {state.lightingMode === 'day' ? 'Day' : 'Night'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleNextTrack}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-[#0d121c]/94 text-[#ffe7a4] hover:bg-[#192133] transition-colors"
                aria-label="Next song"
                title={`Skip song (${currentTrack.title})`}
              >
                <SkipForward className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-[#0d121c]/94 text-white hover:bg-[#192133] transition-colors"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}<span className="text-[10px] font-bold">{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
              </button>
            </div>
          </div>

          {/* Unobstructed Bottom Hero Showcase: crisp unboxed editorial lockup + World Strip */}
          <div className="mt-4 flex min-w-0 flex-col gap-3.5 pt-2 sm:mt-auto sm:gap-4 sm:pt-3">
            <div className="pointer-events-auto flex min-w-0 flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div className="min-w-0 max-w-xl space-y-2.5 sm:space-y-3.5">
                <BrandMark size="hero" className="hero-entrance" />
                <p
                  className="max-w-lg text-sm sm:text-base font-semibold leading-snug text-[#fffaf2] text-hud-crisp"
                >
                  {RACE_EVENTS.length} sculpted 3D worlds · Up to 100 racers free · {CHRISTMAS_TRACKS.length} holiday &amp; everyday songs with live preview.
                </p>

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <style>{`
                    .home-action { position:relative; overflow:hidden; isolation:isolate; border:1px solid rgba(245,210,122,.3); border-radius:16px; letter-spacing:.035em; box-shadow:0 8px 20px rgba(0,0,0,.42),inset 0 1px rgba(255,255,255,.08); transition:transform .18s ease,box-shadow .18s ease,filter .18s ease; }
                    .home-action::before { content:"";position:absolute;inset:0;z-index:-1;opacity:.8;background:linear-gradient(115deg,transparent 15%,rgba(255,255,255,.13) 45%,transparent 70%); }
                    .home-action:hover { transform:translateY(-2px);filter:brightness(1.12);box-shadow:0 13px 26px rgba(0,0,0,.5),0 0 0 1px rgba(245,210,122,.18); }
                    .home-action:active { transform:translateY(1px) scale(.985); }
                    .home-action:focus-visible { outline:3px solid #ffe08a;outline-offset:3px; }
                    .home-action-label { display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;line-height:1.1; }
                    .home-action-label strong { font-size:clamp(12px,3vw,14px);font-weight:900; }
                    .home-action-label small { font-size:10px;font-weight:600;opacity:.76;letter-spacing:.01em; }
                  `}</style>
                  <button
                    type="button"
                    onClick={handleEnterReady}
                    className="home-action btn-championship flex min-h-[58px] w-full items-center justify-center gap-3 px-4 text-[#fffaf0] sm:min-h-[62px] sm:w-auto sm:px-7"
                  >
                    <Flag className="h-5 w-5 shrink-0" />
                    <span className="home-action-label"><strong>Open Starting Gate</strong><small>View racers &amp; start your race</small></span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setNamesOpen(true)}
                    className="home-action btn-obsidian flex min-h-[58px] w-full items-center justify-center gap-3 px-4 text-[#faf6ee] sm:min-h-[62px] sm:w-auto sm:px-5"
                  >
                    <Users className="h-5 w-5 shrink-0 text-[#ffe08a]" />
                    <span className="home-action-label"><strong>Racer Names ({state.activeNames.length})</strong><small>Edit your race participants</small></span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEventsOpen(true)}
                    className="home-action btn-gold flex min-h-[58px] w-full items-center justify-center gap-3 px-5 text-sm font-extrabold sm:min-h-[62px] sm:w-auto"
                  >
                    <Sparkles className="h-5 w-5 shrink-0" />
                    <span className="home-action-label"><strong>Choose Your Arena</strong><small>Browse all {RACE_EVENTS.length} racing worlds</small></span>
                  </button>
                </div>
              </div>

              <a
                href="https://www.youtube.com/channel/UCESaIz5i9XJ1pGk7OV_l28g"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] self-start lg:self-end items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/60 bg-[#090d16]/94 px-4 py-2 text-center text-xs sm:text-sm font-bold leading-snug text-[#ffe7a4] shadow-[0_10px_28px_rgba(0,0,0,0.72)] transition-all hover:-translate-y-0.5 hover:border-[#ffe08a] hover:bg-[#1e1726]"
              >
                <span aria-hidden="true">♥</span>
                <span>Show The Dev A Little Love And Check Out Her Original Music Right Here</span>
              </a>
            </div>

            {/* Quick-Switch Live 3D World Strip */}
            <div className="pointer-events-auto space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-eyebrow text-[11px] text-[#ffe08a] text-hud-crisp">
                  Quick-Switch Live 3D World
                </div>
                <div className="hidden sm:block text-[11px] font-bold text-[#fffaf2]/90 font-mono-tabular text-hud-crisp">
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
                      onClick={() => handleSelectEvent(ev.id)}
                      className={`group relative h-[74px] w-[140px] sm:h-[82px] sm:w-[158px] shrink-0 overflow-hidden rounded-xl border-2 text-left transition-all duration-200 hover:-translate-y-1 ${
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
            <div className="pointer-events-auto order-1 min-w-0 max-w-[60%] sm:max-w-[260px] flex flex-col gap-0.5 rounded-xl border border-[#f5d27a]/35 bg-[#12161f]/90 px-2.5 sm:px-3 py-1.5 sm:py-2 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  handleReset();
                  setPhase('title');
                  engineRef.current?.setPhase('title');
                }}
                className="text-left"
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
              {phase === 'racing' && leaderName && (
                <div className="mt-1 rounded-md border border-[#f5d27a]/30 bg-[#12161f]/88 px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold text-[#ffe08a] max-w-[160px] sm:max-w-[200px] truncate">
                  Front: {leaderName}
                </div>
              )}
              {phase === 'paused' && (
                <div className="mt-1 rounded-md bg-[#ffe08a] px-2.5 py-0.5 text-[11px] font-bold text-[#14171f]">
                  Paused
                </div>
              )}
            </div>

            {/* Top-right Utility Controls */}
            <div className="race-top-toolbar pointer-events-auto order-3 flex w-full items-center justify-end gap-1.5 sm:w-auto sm:gap-2">
              <button
                type="button"
                onClick={() => setMusicOpen(true)}
                className="race-top-control flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#f5d27a]/55 bg-[#12161f]/92 px-3 text-xs font-bold text-[#ffe08a] hover:bg-[#1e2634] transition-colors whitespace-nowrap"
                aria-label="Choose or preview music"
                title="Open Music & Preview menu"
              >
                <Music className="h-4 w-4" />
                <span >Songs</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMusic}
                className={`race-top-control flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  christmasMusicOn
                    ? 'border-emerald-300/75 bg-emerald-700/90 text-white hover:bg-emerald-600/90'
                    : 'border-white/20 bg-[#12161f]/90 text-slate-200 hover:bg-[#1e2634]'
                }`}
                aria-label={christmasMusicOn ? 'Turn music off' : 'Turn music on'}
                title={christmasMusicOn ? `Music On (${currentTrack.title})` : 'Turn music on'}
              >
                {christmasMusicOn ? <Volume2 className="h-4 w-4 text-emerald-200" /> : <VolumeX className="h-4 w-4 text-slate-300" />}
                <span >{christmasMusicOn ? 'Music On' : 'Music Off'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleSfx}
                className={`race-top-control flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
                  !sfxMuted
                    ? 'border-sky-300/75 bg-sky-700/90 text-white hover:bg-sky-600/90'
                    : 'border-white/20 bg-[#12161f]/90 text-slate-200 hover:bg-[#1e2634]'
                }`}
                aria-label={sfxMuted ? 'Turn race sounds on' : 'Turn race sounds off'}
                title={sfxMuted ? 'Turn race sounds on (M)' : 'Turn race sounds off (M)'}
              >
                {!sfxMuted ? <Bell className="h-4 w-4 text-sky-200" /> : <BellOff className="h-4 w-4 text-slate-300" />}
                <span >{!sfxMuted ? 'SFX On' : 'SFX Off'}</span>
              </button>
              <button
                type="button"
                onClick={handleCycleLightingMode}
                className={`race-top-control flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition-colors whitespace-nowrap ${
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
                  <Sun className="h-4 w-4 text-amber-100" />
                ) : state.lightingMode === 'night' ? (
                  <Moon className="h-4 w-4 text-indigo-200" />
                ) : (
                  <Sparkles className="h-4 w-4 text-[#ffe08a]" />
                )}
                <span className="hidden md:inline">
                  {state.lightingMode === 'day' ? 'Day' : state.lightingMode === 'night' ? 'Night' : 'Auto'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCycleCamera}
                className="race-top-control flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/14 bg-[#12161f]/90 px-3 text-xs font-semibold text-white hover:bg-[#1e2634] transition-colors whitespace-nowrap"
                aria-label="Switch camera view"
                title="Switch camera (C)"
              >
                <Camera className="h-4 w-4 text-[#ffe08a]" />
                <span >{activeCameraLabel} View</span>
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="race-top-control race-top-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/14 bg-[#12161f]/90 text-white hover:bg-[#1e2634] transition-colors"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                title="Fullscreen (F)"
              >
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* 3-2-1-GO Countdown Overlay */}
          {countdownNum !== null && (
            <div className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center">
              <div
                key={countdownNum}
                className="animate-countdown-beat font-display text-hero-title text-[7.5rem] sm:text-[10.5rem] font-black leading-none text-[#fff8ed]"
              >
                {countdownNum === 0 ? 'GO!' : countdownNum}
              </div>
              {countdownNum === 0 && (
                <div className="mt-3 rounded-xl border border-[#ffe08a]/55 bg-[#080c16]/90 px-5 py-2 font-display text-xl sm:text-2xl font-extrabold text-[#ffe08a] text-hud-crisp shadow-2xl">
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
                className="pointer-events-auto mb-1 flex h-8 items-center gap-1 rounded-t-lg border border-b-0 border-white/12 bg-[#12161e]/92 px-3 text-[11px] font-medium text-slate-200 hover:bg-[#1e2634] transition-colors"
                aria-label={dockCollapsed ? 'Show race controls' : 'Hide race controls'}
              >
                {dockCollapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
              </button>

              {!dockCollapsed && (
                <div className="pointer-events-auto w-full max-w-[980px] rounded-2xl border border-[#f5d27a]/30 bg-[#12161e]/95 p-2.5 sm:p-4 shadow-[0_20px_56px_rgba(0,0,0,0.62)]">
                  {/* Optional inline custom duration bar */}
                  {showCustomDuration && (
                    <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2 border-b border-white/10 pb-2.5">
                      <span className="text-xs text-slate-300">Preset duration:</span>
                      {DURATION_PRESETS.map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => handleDurationSelect(sec)}
                          className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold font-mono-tabular transition-colors ${
                            state.durationSec === sec
                              ? 'bg-[#f5d27a] text-[#14171f]'
                              : 'border border-white/12 bg-white/6 text-white hover:bg-white/15'
                          }`}
                        >
                          {sec < 60 ? `${sec}s` : `${sec / 60} min`}
                        </button>
                      ))}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = Number(customDurInput);
                          if (Number.isFinite(val) && val > 0 && val <= 1440) {
                            handleDurationSelect(Math.round(val * 60));
                            setShowCustomDuration(false);
                          }
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <span className="text-xs text-slate-300">Custom min</span>
                        <input
                          type="number"
                          min={0.25}
                          max={1440}
                          step={0.25}
                          value={customDurInput}
                          onChange={(e) => setCustomDurInput(e.target.value)}
                          className="h-[38px] w-16 rounded-lg border border-white/15 bg-[#0c0f15] px-2 text-center font-mono-tabular text-xs text-white focus:border-[#f5d27a] focus:outline-none"
                          aria-label="Custom race duration in minutes"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] rounded-lg bg-white/12 px-2.5 text-xs font-semibold text-white hover:bg-white/20"
                        >
                          Set
                        </button>
                      </form>
                      <div className="flex items-center gap-2 border-l border-white/15 pl-3">
                        <span className="text-xs text-slate-300">Vol</span>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={state.audio.volume}
                          onChange={(e) => handleChangeVolume(Number(e.target.value))}
                          className="h-2 w-20 accent-[#f5d27a] cursor-pointer"
                          aria-label="Master volume"
                        />
                      </div>
                    </div>
                  )}

                  {/* Main race controls */}
                  <p className="mb-1 w-full text-center text-[11px] leading-relaxed text-slate-300">Choose a race world, manage racer names, set race length and soundtrack, then press Start Race. During a race you can pause, restart with a fresh draw, or reset to the starting line.</p>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEventsOpen(true)}
                        className="btn-obsidian flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold text-[#fff9ee] whitespace-nowrap"
                      >
                        <Sparkles className="h-4 w-4 text-[#f5d27a]" />
                        <span>{currentEvent.shortName}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNamesOpen(true)}
                        className="btn-obsidian flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold text-[#fff9ee] whitespace-nowrap"
                      >
                        <Users className="h-4 w-4 text-[#f5d27a]" />
                        <span className="font-mono-tabular">{activeRacerCount}</span>
                        <span className="hidden sm:inline">Racers</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCustomDuration((s) => !s)}
                        className="btn-obsidian flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold text-[#fff9ee] whitespace-nowrap"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-[#f5d27a]" />
                        <span>Race Length</span><span className="font-mono-tabular">{state.durationSec < 60 ? `${state.durationSec}s` : `${Number((state.durationSec / 60).toFixed(2))} min`}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMusicOpen(true)}
                        className="btn-obsidian flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs sm:text-sm font-bold text-[#fff9ee] whitespace-nowrap"
                      >
                        <Music className="h-4 w-4 text-[#f5d27a]" />
                        <span className="hidden sm:inline">Songs</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          raceAudio.playClick();
                          rebuildLineup(
                            stateRef.current.activeNames,
                            stateRef.current.maxParticipants,
                            stateRef.current.randomSampleFromPool,
                            stateRef.current.selectedEventId,
                            true
                          );
                          flashNotice('Lanes randomly reassigned.');
                        }}
                        disabled={phase === 'racing' || phase === 'countdown'}
                        className="btn-obsidian flex h-11 w-11 items-center justify-center rounded-xl text-[#fff9ee] disabled:opacity-40"
                        aria-label="Shuffle lanes"
                        title="Randomly shuffle lanes"
                      >
                        <Shuffle className="h-4 w-4" />
                      </button>

                      {phase === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleStartRace(false)}
                          className="btn-championship flex min-h-[46px] items-center gap-2 rounded-xl px-6 text-sm sm:text-base font-extrabold text-[#fff9ee] active:scale-[0.985] transition-all whitespace-nowrap"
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
                            className="btn-gold flex min-h-[46px] items-center gap-1.5 rounded-xl px-4 text-sm font-bold transition-all whitespace-nowrap"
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
            true
          );
        }}
      />

      {/* Racing Event Picker Modal */}
      <EventPickerModal
        open={eventsOpen}
        onClose={() => setEventsOpen(false)}
        selectedEventId={state.selectedEventId}
        onSelectEvent={(id) => { setEventsOpen(false); window.setTimeout(() => handleSelectEvent(id), 0); }}
      />

      {/* Music & Live Preview Modal */}
      <MusicModal
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
        muted={!christmasMusicOn}
        sfxMuted={sfxMuted}
        volume={state.audio.volume}
        selectedTrackSlug={state.audio.selectedTrackId || getRecommendedTrackSlug(state.selectedEventId)}
        onToggleMute={handleToggleMusic}
        onToggleSfx={handleToggleSfx}
        onChangeVolume={handleChangeVolume}
        onSelectTrack={handleSelectMusicTrack}
      />
    </div>
  );
}
