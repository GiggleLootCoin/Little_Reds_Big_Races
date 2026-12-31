import React from 'react';
import { RACE_EVENTS } from '../data/events';
import { RACER_ARCHETYPES } from '../data/racers';

interface LoadingScreenProps {
  progress: number;
  stageLabel: string;
  exiting?: boolean;
  engineError?: string | null;
  worldCount?: number;
  racerCount?: number;
  trackCount?: number;
  onRetry?: () => void;
  onSkip?: () => void;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  progress,
  stageLabel,
  exiting = false,
  engineError = null,
  worldCount = RACE_EVENTS.length,
  racerCount = RACER_ARCHETYPES.length,
  trackCount = 37,
  onRetry,
  onSkip,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));
  const isReady = clamped >= 100 && !engineError;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-[#060912] px-6 text-white transition-all duration-500 ease-out ${
        exiting ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading Little Red's Big Races"
    >
      {/* Full-bleed ultra-HD twilight colosseum splash backdrop */}
      <img
        src={`${import.meta.env.BASE_URL}images/banner-hero.jpg`}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-[0.68] saturate-110"
      />

      {/* Dramatic warm-to-obsidian cinema vignette framing the logo sharply */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 60% at 50% 42%, rgba(8, 10, 18, 0.25) 0%, rgba(5, 8, 15, 0.72) 56%, rgba(3, 5, 10, 0.94) 100%)',
        }}
      />

      {/* Subtle golden floor glow */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[34vh]"
        style={{
          background: 'linear-gradient(to top, rgba(3, 5, 10, 0.92), rgba(3, 5, 10, 0))',
        }}
      />

      {/* Centered Logo-Grade Hero Card */}
      <div className="relative z-10 flex w-full max-w-md flex-col items-center text-center">
        {/* Original User Logo — preserved faithfully at crisp full quality */}
        <div className="relative mb-6 h-44 w-44 sm:h-52 sm:w-52 overflow-hidden rounded-[28px] border-2 border-[#ffe08a] bg-[#0b0f19] shadow-[0_24px_70px_rgba(0,0,0,0.92),0_0_42px_rgba(255,214,112,0.34)]">
          <img
            src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
            alt="Little Red's Big Races"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center"
          />
          <div className="pointer-events-none absolute inset-0 rounded-[26px] ring-1 ring-inset ring-white/20" />
        </div>

        <p className="font-eyebrow mb-2 text-[11px] font-bold tracking-[0.28em] text-[#ffe08a] text-hud-crisp">
          Championship Race Arena
        </p>

        <h1 className="font-display text-gold-gradient text-3xl sm:text-4xl font-black tracking-[-0.025em] leading-[1.02]">
          Little Red&apos;s Big Races
        </h1>

        <p className="mt-2.5 text-xs sm:text-sm font-semibold tracking-[0.04em] text-slate-200 text-hud-crisp">
          {worldCount} Worlds &middot; {racerCount} Racers &middot; {trackCount} Tracks
        </p>

        {/* Sleek single-line progress bar */}
        <div className="mt-7 w-full max-w-xs">
          <div className="mb-2 flex items-center justify-between text-[11px] font-bold tracking-[0.06em]">
            <span className="truncate pr-2 text-slate-200">
              {engineError ? 'Startup Error' : stageLabel}
            </span>
            <span className="shrink-0 font-display text-[#ffe08a]">{clamped}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full border border-white/15 bg-black/55 p-[1px]">
            <div
              className="h-full rounded-full transition-all duration-300 ease-out"
              style={{
                width: `${clamped}%`,
                background: 'linear-gradient(90deg, #e02b3c 0%, #f59e0b 52%, #ffe08a 100%)',
                boxShadow: '0 0 14px rgba(255, 214, 112, 0.55)',
              }}
            />
          </div>
        </div>

        {/* Ready / Error actions */}
        {engineError ? (
          <div className="mt-6 flex flex-col items-center gap-3">
            <p className="max-w-xs text-xs leading-relaxed text-rose-200">{engineError}</p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="btn-championship rounded-xl px-6 py-2.5 text-sm font-black text-white"
              >
                Try Again
              </button>
            )}
          </div>
        ) : (
          onSkip && (
            <button
              type="button"
              onClick={onSkip}
              className={`mt-6 rounded-2xl px-8 py-3 text-sm font-black tracking-[0.04em] transition-all duration-300 ${
                isReady
                  ? 'btn-championship text-white opacity-100 scale-100 shadow-[0_12px_30px_rgba(224,43,60,0.48)]'
                  : 'border border-white/25 bg-white/10 text-white/90 hover:bg-white/20'
              }`}
            >
              {isReady ? 'Enter Arena' : 'Skip to Arena'}
            </button>
          )
        )}
      </div>
    </div>
  );
};
