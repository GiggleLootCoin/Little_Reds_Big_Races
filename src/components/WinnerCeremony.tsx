import React from 'react';
import { Award, History, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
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

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-end sm:items-center justify-center p-3 sm:p-6 safe-bottom">
      <div className="animate-winner-pop pointer-events-auto w-full max-w-md overflow-hidden rounded-2xl border border-[#f5d27a]/60 bg-[#141923]/94 text-[#fff8ed] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
        {/* Champion Banner */}
        <div
          className="relative px-5 pt-5 pb-4 text-center"
          style={{
            background: `linear-gradient(135deg, ${winner.colorHex}dd 0%, #1a1f2b 90%)`,
          }}
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#f5d27a] bg-[#141923]/75 text-[#f5d27a]">
            <Award className="h-6 w-6" />
          </div>
          <div className="mt-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#f5d27a]">
            Race Winner
          </div>
          <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold leading-tight text-white break-words">
            {winner.name}
          </h2>
          <div className="mt-2 text-xs text-white/85 font-mono-tabular">
            Lane {winner.displayNumber} · {result.eventName} · {result.durationSec}s
          </div>
        </div>

        {/* Podium summary */}
        <div className="space-y-4 px-5 py-4">
          {podium.length > 1 && (
            <div className="flex items-center justify-center gap-4 border-b border-white/10 pb-3 text-xs text-slate-300">
              {podium.map((slot, idx) => (
                <div key={`${slot.displayNumber}-${slot.name}`} className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono-tabular font-bold text-[#f5d27a]">
                    {idx + 1}.
                  </span>
                  <span className="truncate max-w-[92px] text-[#f8f5ef] font-medium">
                    {slot.name}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Fairness line */}
          <div className="text-center text-[11px] text-slate-300 font-mono-tabular">
            Fair random draw #{result.drawCode} · 1 of {result.totalRacers} racers
            {result.poolSize > result.totalRacers ? ` (from ${result.poolSize} saved)` : ''}
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRaceAgain}
              className="col-span-2 flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#9e1b24] px-4 text-sm font-bold text-white hover:bg-[#b8232d] active:scale-[0.985] transition-all"
            >
              <RotateCcw className="h-4 w-4" />
              Run Another Race
            </button>
            <button
              type="button"
              onClick={onShuffleAndRace}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Reshuffle Lanes
            </button>
            <button
              type="button"
              onClick={onChangeEvent}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-3 text-xs font-semibold text-white hover:bg-white/15 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Switch Event
            </button>
          </div>

          {history.length > 1 && (
            <div className="border-t border-white/10 pt-3">
              <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                <History className="h-3.5 w-3.5" />
                Recent Winners
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-300">
                {history.slice(1, 5).map((h) => (
                  <span key={h.id} className="truncate max-w-[140px]">
                    {h.winnerName}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onBackToLine}
            className="w-full py-1 text-xs text-slate-400 hover:text-white transition-colors"
          >
            Back to starting line
          </button>
        </div>
      </div>
    </div>
  );
};
