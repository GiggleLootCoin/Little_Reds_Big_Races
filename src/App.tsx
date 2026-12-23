import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Flag,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BrandMark } from './components/BrandMark';
import { EventPickerModal } from './components/EventPickerModal';
import { NameManagerModal } from './components/NameManagerModal';
import { WinnerCeremony } from './components/WinnerCeremony';
import { DURATION_PRESETS, EVENT_MAP, RACE_EVENTS, RACER_COLORS } from './data/events';
import { raceAudio } from './lib/audio';
import { christmasMusic } from './lib/christmasMusic';
import { secureShuffle } from './lib/random';
import { loadPersistedState, savePersistedState } from './lib/storage';
import { RaceEngine } from './three/RaceEngine';
import type {
  CameraMode,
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
  const capped = Math.max(2, Math.min(30, maxParticipants));
  const working = poolNames.length > 0 ? poolNames.slice() : ['Racer 1', 'Racer 2'];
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
  const [christmasMusicOn, setChristmasMusicOn] = useState(false);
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
  const [notice, setNotice] = useState<string | null>(null);
  const [showCustomDuration, setShowCustomDuration] = useState<boolean>(false);
  const [customDurInput, setCustomDurInput] = useState<string>(String(state.durationSec));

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

  // Give the Three.js scene a moment to initialize behind the branded opening screen.
  useEffect(() => {
    const timer = window.setTimeout(() => setShowOpeningScreen(false), 4200);
    return () => window.clearTimeout(timer);
  }, []);

  // Persist settings/lists/history to localStorage
  useEffect(() => {
    savePersistedState(state);
  }, [state]);

  useEffect(() => {
    if (state.audio.muted && christmasMusicOn) {
      christmasMusic.stop();
      setChristmasMusicOn(false);
    }
  }, [state.audio.muted, christmasMusicOn]);

  // Keep Web Audio synced
  useEffect(() => {
    raceAudio.setSettings(state.audio.muted, state.audio.volume);
  }, [state.audio.muted, state.audio.volume]);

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

    const initialEv = EVENT_MAP[stateRef.current.selectedEventId] || RACE_EVENTS[0];
    const engine = new RaceEngine(mount, initialEv, slotsRef.current, {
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
    });

    engine.setCameraMode(stateRef.current.cameraMode);
    engine.setDuration(stateRef.current.durationSec);
    if (labelsMountRef.current) {
      engine.attachLabelsLayer(labelsMountRef.current);
    }
    engineRef.current = engine;

    return () => {
      raceAudio.stopAtmosphere();
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Update engine camera mode immediately
  useEffect(() => {
    engineRef.current?.setCameraMode(state.cameraMode);
  }, [state.cameraMode]);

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
    (ev: RaceEventDef) => {
      raceAudio.unlock();
      raceAudio.playClick();
      raceAudio.stopAtmosphere();
      setState((prev) => ({ ...prev, selectedEventId: ev.id }));
      setWinnerResult(null);
      setProgress(0);
      setRemainingSec(stateRef.current.durationSec);
      const nextPhase = phaseRef.current === 'title' ? 'title' : 'ready';
      setPhase(nextPhase);
      const nextSlots = slotsRef.current;
      if (engineRef.current) {
        engineRef.current.rebuildScene(ev, nextSlots);
        engineRef.current.setPhase(nextPhase);
      }
    },
    []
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
    const clean = Math.max(5, Math.min(300, Math.round(sec)));
    raceAudio.unlock();
    raceAudio.playClick();
    setState((prev) => ({ ...prev, durationSec: clean }));
    setCustomDurInput(String(clean));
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

  const handleToggleMute = useCallback(() => {
    setState((prev) => ({
      ...prev,
      audio: { ...prev.audio, muted: !prev.audio.muted },
    }));
  }, []);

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
      setState((prev) => ({ ...prev, activeNames: nextNames }));
      if (nextNames.length >= 2) {
        rebuildLineup(
          nextNames,
          stateRef.current.maxParticipants,
          stateRef.current.randomSampleFromPool,
          stateRef.current.selectedEventId,
          true
        );
      }
    },
    [rebuildLineup]
  );

  const handleChangeMaxParticipants = useCallback(
    (nextMax: number) => {
      setState((prev) => ({ ...prev, maxParticipants: nextMax }));
      rebuildLineup(
        stateRef.current.activeNames,
        nextMax,
        stateRef.current.randomSampleFromPool,
        stateRef.current.selectedEventId,
        true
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
      if (namesOpen || eventsOpen) {
        if (e.key === 'Escape') {
          setNamesOpen(false);
          setEventsOpen(false);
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    eventsOpen,
    handleCycleCamera,
    handleEnterReady,
    handlePauseToggle,
    handleReset,
    handleStartRace,
    handleToggleFullscreen,
    handleToggleMute,
    namesOpen,
  ]);

  const activeCameraLabel =
    CAMERA_MODES.find((m) => m.id === state.cameraMode)?.label ?? 'Broadcast';
  const featuredEvents = useMemo(() => RACE_EVENTS.filter((e) => e.isFeatured), []);
  const isFinalWarning = phase === 'racing' && remainingSec <= 5;
  const activeRacerCount = Math.min(state.activeNames.length, state.maxParticipants);

  return (
    <div
      ref={appRootRef}
      className="relative h-full w-full overflow-hidden bg-[#14171f] text-[#f8f5ef] select-none"
    >
      {showOpeningScreen && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#090d14] p-5 text-center" role="status" aria-label="Loading Little Red's Big Races">
          <div className="absolute inset-0 bg-gradient-to-b from-[#321018]/80 via-[#101722]/80 to-[#080b10]" />
          <img src="/file_00000000acc08212b9b34e03e1c9192e.png" alt="Little Red's Big Races" className="relative z-10 max-h-[58vh] w-auto max-w-[92vw] rounded-2xl object-contain drop-shadow-[0_18px_55px_rgba(0,0,0,0.75)]" />
          <div className="relative z-10 mt-7 font-display text-xl font-bold tracking-[0.18em] text-[#ffe7a4]">PREPARING THE STARTING GATE</div>
          <div className="relative z-10 mt-4 h-1.5 w-56 overflow-hidden rounded-full bg-white/15"><div className="h-full w-1/2 animate-pulse rounded-full bg-gradient-to-r from-[#9e1b24] to-[#f5d27a]" /></div>
          <button type="button" onClick={() => setShowOpeningScreen(false)} className="relative z-10 mt-6 rounded-lg border border-white/25 px-4 py-2 text-xs font-semibold text-white/80 hover:bg-white/10">Skip intro</button>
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

      {/* Subtle top-edge legibility scrim (never blocks center stage) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 h-24 bg-gradient-to-b from-black/55 to-transparent" />

      {/* Brief floating status toast */}
      {notice && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-40 -translate-x-1/2 rounded-lg border border-white/15 bg-[#12161e]/92 px-3.5 py-2 text-xs font-medium text-[#fff8ed] shadow-lg whitespace-nowrap">
          {notice}
        </div>
      )}

      {/* TITLE SCREEN OVERLAY */}
      {phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between bg-gradient-to-r from-[#0e121a]/82 via-[#0e121a]/36 to-transparent p-5 sm:p-10 safe-top safe-bottom">
          <div className="flex items-start justify-between gap-4">
            <div className="text-xs font-medium text-white/80">
              {currentEvent.name} · {activeRacerCount} racers ready
            </div>
            <div className="pointer-events-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (christmasMusicOn) { christmasMusic.stop(); setChristmasMusicOn(false); }
                  else { const started = christmasMusic.start(); setChristmasMusicOn(started); }
                }}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-[#f5d27a]/45 bg-[#141923]/86 px-3 text-xs font-semibold text-[#ffe7a4] hover:bg-[#1e2634] transition-colors"
                aria-label={christmasMusicOn ? 'Turn Christmas music off' : 'Turn Christmas music on'}
                title="Original Christmas instrumental — tap to toggle"
              >
                {christmasMusicOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                <span>{christmasMusicOn ? 'Music On' : 'Christmas Music'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleMute}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#141923]/86 text-white hover:bg-[#1e2634] transition-colors"
                aria-label={state.audio.muted ? 'Unmute audio' : 'Mute audio'}
              >
                {state.audio.muted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-[#141923]/86 text-white hover:bg-[#1e2634] transition-colors"
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
              >
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Center-left hero lockup */}
          <div className="max-w-lg pointer-events-auto">
            <BrandMark size="hero" />
            <p className="mt-4 max-w-md text-sm sm:text-base leading-relaxed text-[#f1ece2]/92 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              Enter up to 30 names, pick a 3D racing world, set your timer, and watch a fair, unpredictable race unfold live.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleEnterReady}
                className="flex min-h-[52px] items-center gap-2.5 rounded-xl bg-[#9e1b24] px-7 text-base font-bold text-[#fff8ed] shadow-[0_8px_28px_rgba(158,27,36,0.5)] hover:bg-[#b8232d] active:scale-[0.985] transition-all whitespace-nowrap"
              >
                <Flag className="h-5 w-5" />
                Open Starting Gate
              </button>
              <button
                type="button"
                onClick={() => setNamesOpen(true)}
                className="flex min-h-[52px] items-center gap-2 rounded-xl border border-white/25 bg-[#141923]/85 px-5 text-sm font-semibold text-[#fff8ed] hover:bg-[#1e2634] transition-colors whitespace-nowrap"
              >
                <Users className="h-4 w-4" />
                Manage Names ({state.activeNames.length})
              </button>
            </div>

              <a
                href="https://www.youtube.com/channel/UCESaIz5i9XJ1pGk7OV_l28g"
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#f5d27a]/65 bg-[#17131a]/90 px-5 py-3 text-center text-sm font-bold leading-snug text-[#ffe7a4] shadow-[0_6px_24px_rgba(0,0,0,0.4)] transition-all hover:border-[#ffe7a4] hover:bg-[#30202a] active:scale-[0.985]"
              >
                <span aria-hidden="true">♥</span>
                <span>Show The Dev A Little Love And Check Out Her Original Music Right Here</span>
              </a>

            {/* Quick featured event preview strip */}
            <div className="mt-7">
              <div className="mb-2 text-xs font-medium text-white/75">
                Preview a race world
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {featuredEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => handleSelectEvent(ev)}
                    className={`min-h-[40px] rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      ev.id === state.selectedEventId
                        ? 'border-[#f5d27a] bg-[#f5d27a] text-[#14171f]'
                        : 'border-white/20 bg-[#141923]/78 text-white hover:bg-[#1f2735]'
                    }`}
                  >
                    {ev.shortName}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setEventsOpen(true)}
                  className="min-h-[40px] rounded-lg border border-white/20 bg-[#141923]/78 px-3.5 text-xs font-semibold text-[#f5d27a] hover:bg-[#1f2735] transition-colors whitespace-nowrap"
                >
                  All 8 Events
                </button>
              </div>
            </div>
          </div>

          <div className="text-xs text-white/70">
            Space Start · R Reset · C Camera · F Fullscreen · Free for up to 30 racers
          </div>
        </div>
      )}

      {/* ACTIVE RACE / READY HUD */}
      {phase !== 'title' && (
        <>
          {/* Top Bar */}
          <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 safe-top safe-x">
            {/* Top-left Brand & Event */}
            <div className="pointer-events-auto flex flex-col gap-0.5 rounded-xl border border-white/12 bg-[#12161e]/86 px-3 py-2">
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
              <div className="text-[11px] text-slate-300 whitespace-nowrap">
                {currentEvent.name} · {activeRacerCount} racers
              </div>
            </div>

            {/* Top-center Broadcast Timer */}
            <div className="flex flex-col items-center">
              <div
                className={`rounded-xl border px-4 sm:px-6 py-1.5 sm:py-2 text-center shadow-xl transition-colors ${
                  isFinalWarning
                    ? 'border-[#f59e0b] bg-[#3b1518]/92'
                    : 'border-white/15 bg-[#12161e]/90'
                }`}
              >
                <div
                  className={`font-mono-tabular text-2xl sm:text-4xl font-bold leading-none tracking-tight ${
                    isFinalWarning ? 'text-[#ffd166]' : 'text-[#fff8ed]'
                  }`}
                >
                  {formatTimer(remainingSec)}
                </div>
                <div className="mt-1.5 h-1 w-28 sm:w-44 overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#f5d27a] transition-[width] duration-75"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
              </div>
              {phase === 'racing' && leaderName && (
                <div className="mt-1 rounded-md bg-[#12161e]/80 px-2.5 py-0.5 text-[11px] font-medium text-[#f5d27a] max-w-[200px] truncate">
                  Front: {leaderName}
                </div>
              )}
              {phase === 'paused' && (
                <div className="mt-1 rounded-md bg-amber-500/90 px-2.5 py-0.5 text-[11px] font-bold text-[#14171f]">
                  Paused
                </div>
              )}
            </div>

            {/* Top-right Utility Controls */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={handleCycleCamera}
                className="flex h-11 items-center gap-1.5 rounded-xl border border-white/12 bg-[#12161e]/86 px-3 text-xs font-semibold text-white hover:bg-[#1e2634] transition-colors whitespace-nowrap"
                aria-label="Switch camera view"
                title="Switch camera (C)"
              >
                <Camera className="h-4 w-4 text-[#f5d27a]" />
                <span className="hidden md:inline">{activeCameraLabel}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleMute}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-[#12161e]/86 text-white hover:bg-[#1e2634] transition-colors"
                aria-label={state.audio.muted ? 'Unmute audio' : 'Mute audio'}
                title="Toggle sound (M)"
              >
                {state.audio.muted ? <VolumeX className="h-5 w-5 text-rose-300" /> : <Volume2 className="h-5 w-5" />}
              </button>
              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-[#12161e]/86 text-white hover:bg-[#1e2634] transition-colors"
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
                className="animate-countdown-beat font-display text-[7rem] sm:text-[10rem] font-bold leading-none text-[#fff8ed] drop-shadow-[0_10px_35px_rgba(0,0,0,0.72)]"
              >
                {countdownNum === 0 ? 'GO!' : countdownNum}
              </div>
              {countdownNum === 0 && (
                <div className="mt-2 font-display text-xl sm:text-2xl font-semibold text-[#f5d27a] drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]">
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
                <div className="pointer-events-auto w-full max-w-[920px] rounded-2xl border border-white/14 bg-[#12161e]/94 p-2.5 sm:p-3 shadow-[0_16px_48px_rgba(0,0,0,0.55)]">
                  {/* Optional inline custom duration bar */}
                  {showCustomDuration && (
                    <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2 border-b border-white/10 pb-2.5">
                      <span className="text-xs text-slate-300">Duration:</span>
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
                          {sec}s
                        </button>
                      ))}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const val = Number(customDurInput);
                          if (!Number.isNaN(val) && val >= 5) {
                            handleDurationSelect(val);
                            setShowCustomDuration(false);
                          }
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="number"
                          min={5}
                          max={300}
                          value={customDurInput}
                          onChange={(e) => setCustomDurInput(e.target.value)}
                          className="h-[38px] w-16 rounded-lg border border-white/15 bg-[#0c0f15] px-2 text-center font-mono-tabular text-xs text-white focus:border-[#f5d27a] focus:outline-none"
                          aria-label="Custom race duration in seconds"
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
                          value={state.audio.muted ? 0 : state.audio.volume}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            raceAudio.unlock();
                            setState((prev) => ({
                              ...prev,
                              audio: { muted: v === 0, volume: v > 0 ? v : prev.audio.volume },
                            }));
                          }}
                          className="h-2 w-20 accent-[#f5d27a] cursor-pointer"
                          aria-label="Sound volume"
                        />
                      </div>
                    </div>
                  )}

                  {/* Main controls row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => setEventsOpen(true)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/14 bg-white/8 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                      >
                        <Sparkles className="h-4 w-4 text-[#f5d27a]" />
                        <span>{currentEvent.shortName}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setNamesOpen(true)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/14 bg-white/8 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                      >
                        <Users className="h-4 w-4 text-[#f5d27a]" />
                        <span className="font-mono-tabular">{activeRacerCount}</span>
                        <span className="hidden sm:inline">Names</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowCustomDuration((s) => !s)}
                        className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/14 bg-white/8 px-3 text-xs sm:text-sm font-semibold text-white hover:bg-white/15 transition-colors whitespace-nowrap"
                      >
                        <SlidersHorizontal className="h-4 w-4 text-[#f5d27a]" />
                        <span className="font-mono-tabular">{state.durationSec}s</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 sm:gap-2">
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
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/14 bg-white/8 text-white hover:bg-white/15 disabled:opacity-40 transition-colors"
                        aria-label="Shuffle lanes"
                        title="Randomly shuffle lanes"
                      >
                        <Shuffle className="h-4 w-4" />
                      </button>

                      {phase === 'ready' && (
                        <button
                          type="button"
                          onClick={() => handleStartRace(false)}
                          className="flex min-h-[46px] items-center gap-2 rounded-xl bg-[#9e1b24] px-6 text-sm sm:text-base font-bold text-[#fff8ed] shadow-[0_6px_22px_rgba(158,27,36,0.45)] hover:bg-[#b8232d] active:scale-[0.985] transition-all whitespace-nowrap"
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
                            className="flex min-h-[46px] items-center gap-1.5 rounded-xl bg-[#f5d27a] px-4 text-sm font-bold text-[#14171f] hover:bg-[#ffe094] transition-colors whitespace-nowrap"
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

      {showOpeningScreen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-[#06142d]" role="status" aria-label="Loading Little Red's Big Races">
          <img
            src="/file_00000000acc08212b9b34e03e1c9192e.png"
            alt="Little Red's Big Races festive winter race artwork"
            className="absolute inset-0 h-full w-full object-contain"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#030817]/95 via-transparent to-[#030817]/10" />
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {Array.from({ length: 28 }, (_, i) => (
              <i key={i} className="absolute top-[-12px] h-1.5 w-1.5 rounded-full bg-white/90 shadow-[0_0_9px_#c7edff] animate-[raceSnow_6s_linear_infinite]"
                style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * -0.65}s`, animationDuration: `${5 + (i % 5)}s` }} />
            ))}
          </div>
          <div className="absolute inset-x-6 bottom-[max(28px,env(safe-area-inset-bottom))] mx-auto max-w-md text-center">
            <div className="mb-3 text-xs font-black tracking-[0.24em] text-[#ffe39a] drop-shadow-lg">PREPARING THE STARTING GRID</div>
            <div className="h-2 overflow-hidden rounded-full border border-white/60 bg-black/65 shadow-xl">
              <div className="h-full w-full origin-left animate-[raceLoad_2.5s_ease-out_forwards] rounded-full bg-gradient-to-r from-[#a81422] via-[#ffcf68] to-white" />
            </div>
            <div className="mt-2 text-xs font-semibold tracking-wider text-white drop-shadow-lg">Warming up the racers…</div>
          </div>
          <style>{`
            @keyframes raceSnow { to { transform: translate3d(18px, 110vh, 0); } }
            @keyframes raceLoad { from { transform: scaleX(.04); } to { transform: scaleX(1); } }
            @media (prefers-reduced-motion: reduce) {
              .animate-\\[raceSnow_6s_linear_infinite\\] { animation: none !important; }
              .animate-\\[raceLoad_2\.5s_ease-out_forwards\\] { transform: scaleX(1); animation: none !important; }
            }
          `}</style>
        </div>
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
        onSelectEvent={handleSelectEvent}
      />
    </div>
  );
}
