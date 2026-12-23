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
    <div className="pointer-events-none fixed inset-0 z-30 flex items-end justify-center p-4 sm:items-center sm:p-6 safe-bottom">
      <div className="animate-winner-pop pointer-events-auto w-full max-w-lg overflow-hidden rounded-2xl border-2 border-[#f5d27a]/75 bg-[#121620] text-[#fff8ed] shadow-[0_32px_90px_rgba(0,0,0,0.8)]">
        {/* Champion Banner */}
        <div
          className="relative border-b border-[#f5d27a]/35 px-6 pt-6 pb-5 text-center sm:px-8"
          style={{
            background: `linear-gradient(135deg, ${winner.colorHex}e8 0%, #171b27 92%)`,
          }}
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#ffe08a] bg-[#121620]/85 text-[#ffe08a] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            <Award className="h-8 w-8" />
          </div>
          <div className="font-crest mt-3 text-xs font-bold uppercase tracking-[0.24em] text-[#ffe08a]">
            Race Winner
          </div>
          <h2 className="mt-1.5 font-display text-3xl sm:text-4xl font-extrabold leading-tight text-white drop-shadow-[0_3px_12px_rgba(0,0,0,0.5)] break-words">
            {winner.name}
          </h2>
          <div className="mt-2.5 text-sm text-white/90 font-mono-tabular">
            Lane {winner.displayNumber} · {result.eventName} · {result.durationSec}s
          </div>
        </div>

        {/* Podium & Actions */}
        <div className="space-y-5 px-6 py-6 sm:px-8">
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
              Switch Event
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
