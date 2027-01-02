import React from 'react';
import { Award, History, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { formatDurationLabel } from '../data/events';
import { RACER_ARCHETYPE_MAP } from '../data/racers';
import type { RaceHistoryItem, RaceWinnerResult } from '../types/race';

interface WinnerCeremonyProps {
  result: RaceWinnerResult;
  history: RaceHistoryItem[];
  onRaceAgain: () => void;
  onShuffleAndRace: () => void;
  onChangeEvent: () => void;
  onBackToLine: () => void;
}

export const WinnerCeremony: React.FC<WinnerCeremonyProps> = ({
  result,
  history,
  onRaceAgain,
  onShuffleAndRace,
  onChangeEvent,
  onBackToLine,
}) => {
  const { winner } = result;
  const podium = result.finishOrder.slice(0, 3);
  const racerLabel = RACER_ARCHETYPE_MAP[winner.archetypeId]?.name ?? '';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-end justify-center p-3 sm:items-center sm:p-6 safe-top safe-bottom safe-x"
      role="dialog"
      aria-modal="true"
      aria-label="Race Results"
    >
      <div className="animate-winner-pop scroll-clean pointer-events-auto max-h-full w-full max-w-lg overflow-y-auto rounded-2xl border-[1.5px] border-[#f5d27a]/80 bg-[#0e121b] text-[#fff8ed] shadow-[0_32px_96px_rgba(0,0,0,0.85)]">
        {/* Champion Banner */}
        <div
          className="relative border-b border-[#f5d27a]/30 px-4 pt-5 pb-4 text-center sm:px-8 sm:pt-6 sm:pb-5"
          style={{
            background: `linear-gradient(135deg, ${winner.colorHex}e8 0%, #151926 94%)`,
          }}
        >
          <div className="pointer-events-none absolute inset-0 bg-black/28" />
          <div className="relative z-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border-[1.5px] border-[#ffe08a] bg-[#0c101a]/95 text-[#ffe08a] shadow-[0_12px_30px_rgba(0,0,0,0.58)]">
              <Award className="h-8 w-8" />
            </div>
            <div className="font-eyebrow mt-3.5 text-[11px] text-[#ffe08a] text-hud-crisp">
              Race Champion
            </div>
            <h2 className="mt-1 font-display text-gold-gradient text-3xl sm:text-4xl font-black tracking-[-0.025em] leading-tight break-words">
              {winner.name}
            </h2>
            <div className="mt-2.5 text-sm font-semibold text-white/95 font-mono-tabular text-hud-crisp">
              Lane {winner.displayNumber}
              {racerLabel ? ` (${racerLabel})` : ''} · {result.eventName} · {formatDurationLabel(result.durationSec)}
            </div>
          </div>
        </div>

        {/* Podium & Actions */}
        <div className="space-y-4 sm:space-y-5 px-4 py-4 sm:px-8 sm:py-6">
          {podium.length > 1 && (
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-b border-white/10 pb-4 text-sm text-slate-200">
              {podium.map((slot, idx) => (
                <div key={`${slot.displayNumber}-${slot.name}`} className="flex items-center gap-2 min-w-0">
                  <span className="font-mono-tabular font-bold text-[#ffe08a]">
                    {idx + 1}.
                  </span>
                  <span className="truncate max-w-[120px] text-[#fffaf0] font-semibold">
                    {slot.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="text-center text-xs text-slate-300 font-mono-tabular">
            Fair random draw #{result.drawCode} · 1 of {result.totalRacers} racers
            {result.poolSize > result.totalRacers ? ` (from ${result.poolSize} saved)` : ''}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={onRaceAgain}
              className="btn-championship flex min-h-[52px] items-center justify-center gap-2.5 rounded-xl px-5 text-sm font-bold text-[#fff9ee] sm:col-span-2"
            >
              <RotateCcw className="h-4 w-4" />
              Run Another Race
            </button>
            <button
              type="button"
              onClick={onShuffleAndRace}
              className="btn-obsidian flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#fff8ed]"
            >
              <Shuffle className="h-4 w-4 text-[#ffe08a]" />
              Reshuffle Lanes
            </button>
            <button
              type="button"
              onClick={onChangeEvent}
              className="btn-obsidian flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold text-[#fff8ed]"
            >
              <Sparkles className="h-4 w-4 text-[#ffe08a]" />
              Switch Arena
            </button>
          </div>

          {history.length > 1 && (
            <div className="border-t border-white/10 pt-4">
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-slate-300">
                <History className="h-3.5 w-3.5 text-[#ffe08a]" />
                Recent Winners
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-slate-200">
                {history.slice(1, 5).map((h) => (
                  <span key={h.id} className="truncate max-w-[150px]">
                    {h.winnerName}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onBackToLine}
            className="w-full py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
          >
            Back to starting line
          </button>
        </div>
      </div>
    </div>
  );
};
