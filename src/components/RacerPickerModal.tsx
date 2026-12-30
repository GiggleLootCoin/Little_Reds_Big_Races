import React, { useEffect, useMemo, useState } from 'react';
import { Check, Flame, Gauge, Search, Shuffle, Sparkles, X, Zap } from 'lucide-react';
import { RACER_ARCHETYPES, RACER_CATEGORY_META, type RacerArchetypeDef } from '../data/racers';
import type { RacerArchetypeId, RacerCategoryId, RacerLineupMode } from '../types/race';
import { getRacerIllustrationSvg, getRacerThumbnail } from '../three/racerThumbnailRenderer';

const RacerPortrait: React.FC<{ racer: RacerArchetypeDef; className?: string }> = ({
  racer,
  className = '',
}) => {
  const [src, setSrc] = useState<string>(() => getRacerIllustrationSvg(racer));

  useEffect(() => {
    let mounted = true;
    getRacerThumbnail(racer.id).then((url) => {
      if (mounted && url) {
        setSrc(url);
      }
    });
    return () => {
      mounted = false;
    };
  }, [racer]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-xl border border-white/20 bg-gradient-to-br from-[#182030] via-[#101624] to-[#090d16] shadow-[inset_0_1px_3px_rgba(255,255,255,0.22),0_6px_16px_rgba(0,0,0,0.55)] ${className}`}
    >
      <img
        src={src}
        alt={racer.name}
        className="h-full w-full object-contain p-1 transition-transform duration-200 hover:scale-105"
        loading="lazy"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1.5"
        style={{
          background: `linear-gradient(90deg, ${racer.accentHex}, ${racer.secondaryHex})`,
        }}
      />
    </div>
  );
};

interface RacerPickerModalProps {
  open: boolean;
  onClose: () => void;
  lineupMode: RacerLineupMode;
  eventShortName: string;
  onSelectLineupMode: (mode: RacerLineupMode) => void;
}

export const RacerPickerModal: React.FC<RacerPickerModalProps> = ({
  open,
  onClose,
  lineupMode,
  eventShortName,
  onSelectLineupMode,
}) => {
  const [category, setCategory] = useState<'all' | RacerCategoryId>('all');
  const [search, setSearch] = useState('');
  const [previewRacer, setPreviewRacer] = useState<RacerArchetypeDef>(() => {
    const found = RACER_ARCHETYPES.find((r) => r.id === lineupMode);
    return found || RACER_ARCHETYPES[0];
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const matched = RACER_ARCHETYPES.find((r) => r.id === lineupMode);
    if (matched) setPreviewRacer(matched);
  }, [lineupMode]);

  const visibleRacers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return RACER_ARCHETYPES.filter((r) => {
      if (category !== 'all' && r.category !== category) return false;
      if (!q) return true;
      return [r.name, r.shortName, r.categoryLabel, r.trait, r.gait].some((f) =>
        f.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center overflow-hidden bg-black/88 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Racer Types"
      onClick={onClose}
    >
      <section
        className="modal-glide flex h-full max-h-full w-full min-w-0 max-w-5xl flex-col overflow-hidden rounded-none border-0 border-[#f5d27a]/35 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.9)] sm:h-[92dvh] sm:max-h-[92dvh] sm:rounded-2xl sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="shrink-0 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3.5 safe-x sm:px-7 sm:py-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-eyebrow text-[10px] text-[#ffe08a] sm:text-[11px]">
                {RACER_ARCHETYPES.length} High-Definition 3D Racers · 5 Championship Divisions
              </div>
              <h2 className="mt-1 font-display text-xl font-black tracking-[-0.02em] text-[#fffaf2] sm:text-2xl">
                Choose Racer Lineup
              </h2>
              <p className="mt-0.5 text-xs text-slate-300 sm:text-sm">
                Race with {eventShortName}&apos;s arena cast, mix all {RACER_ARCHETYPES.length} racers in Anything Goes, or lock a favorite champion.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/55 hover:bg-white/15 active:scale-95 transition-[transform,background-color,border-color] duration-150"
              aria-label="Close racer picker"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                onSelectLineupMode('category_mix');
                onClose();
              }}
              aria-pressed={lineupMode === 'category_mix'}
              className={`flex min-h-[46px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-colors ${
                lineupMode === 'category_mix'
                  ? 'border-[#ffe08a] bg-[#241f14] text-[#fff8e6]'
                  : 'border-white/14 bg-[#131926] text-slate-200 hover:border-[#ffe08a]/50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                  <Sparkles className="h-4 w-4 text-[#ffd97a]" />
                  <span>Arena Default Mix</span>
                </div>
                <div className="text-[11px] text-slate-300">Auto-matches {eventShortName}&apos;s signature racers</div>
              </div>
              {lineupMode === 'category_mix' && <Check className="h-4 w-4 shrink-0 text-[#ffe08a]" />}
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectLineupMode('anything_goes');
                onClose();
              }}
              aria-pressed={lineupMode === 'anything_goes'}
              className={`flex min-h-[46px] items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-colors ${
                lineupMode === 'anything_goes'
                  ? 'border-[#ffe08a] bg-[#241f14] text-[#fff8e6]'
                  : 'border-white/14 bg-[#131926] text-slate-200 hover:border-[#ffe08a]/50'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold">
                  <Shuffle className="h-4 w-4 text-[#38bdf8]" />
                  <span>Anything Goes All-Stars</span>
                </div>
                <div className="text-[11px] text-slate-300">Camels, pirate ships, dragons, toasters &amp; monster trucks</div>
              </div>
              {lineupMode === 'anything_goes' && <Check className="h-4 w-4 shrink-0 text-[#ffe08a]" />}
            </button>
          </div>

          <label className="mt-2.5 flex min-h-10 items-center gap-2.5 rounded-xl border border-white/15 bg-[#090c14] px-3.5 focus-within:border-[#ffe08a]/75">
            <Search className="h-4 w-4 shrink-0 text-[#ffe08a]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search camels, skateboards, toasters, pirate ships, UFO…"
              aria-label="Search racer types"
              className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="px-2 text-xs font-semibold text-[#ffe08a]">
                Clear
              </button>
            )}
          </label>
        </header>

        {/* Featured Racer Inspector Preview Card */}
        {previewRacer && (
          <div className="shrink-0 border-b border-white/10 bg-gradient-to-r from-[#141b2b] via-[#101524] to-[#0c101a] px-4 py-2.5 safe-x sm:px-7">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <RacerPortrait racer={previewRacer} className="h-14 w-14 sm:h-16 sm:w-16" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm sm:text-base font-black text-[#fffaf2]">
                      {previewRacer.name}
                    </span>
                    <span className="rounded-full border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#ffe08a] uppercase tracking-wider">
                      {previewRacer.categoryLabel}
                    </span>
                  </div>
                  <div className="text-xs text-[#ffd97a] font-semibold">
                    Signature Ability: {previewRacer.trait} · Movement: {previewRacer.gait}
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-300 mt-0.5">
                    <span className="flex items-center gap-1">
                      <Gauge className="h-3 w-3 text-sky-400" />
                      Pro Handling
                    </span>
                    <span className="flex items-center gap-1">
                      <Flame className="h-3 w-3 text-amber-400" />
                      Nitro Trail: {previewRacer.trail}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onSelectLineupMode(previewRacer.id);
                  onClose();
                }}
                className="btn-gold flex min-h-[38px] w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-xs font-black"
              >
                <Zap className="h-3.5 w-3.5" />
                Lock in {previewRacer.shortName}
              </button>
            </div>
          </div>
        )}

        <nav
          className="scroll-clean-x flex shrink-0 items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#0a0e16]/90 px-3 py-2.5 safe-x sm:px-7"
          aria-label="Filter racers by division"
        >
          <button
            type="button"
            onClick={() => setCategory('all')}
            aria-pressed={category === 'all'}
            className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs sm:text-sm font-bold whitespace-nowrap ${
              category === 'all' ? 'btn-gold' : 'border border-white/14 bg-white/6 text-slate-100 hover:bg-white/12'
            }`}
          >
            All ({RACER_ARCHETYPES.length})
          </button>
          {RACER_CATEGORY_META.map((cat) => {
            const count = RACER_ARCHETYPES.filter((r) => r.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategory(cat.id)}
                aria-pressed={category === cat.id}
                className={`min-h-[36px] shrink-0 rounded-xl px-3 text-xs sm:text-sm font-bold whitespace-nowrap ${
                  category === cat.id
                    ? 'btn-gold'
                    : 'border border-white/14 bg-white/6 text-slate-100 hover:border-[#ffe08a]/45 hover:bg-white/12'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </nav>

        <div className="scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y p-3 safe-x sm:p-5">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleRacers.map((racer) => {
              const active = lineupMode === (racer.id as RacerArchetypeId);
              const isSelectedPreview = previewRacer?.id === racer.id;

              return (
                <div
                  key={racer.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelectedPreview}
                  onClick={() => setPreviewRacer(racer)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setPreviewRacer(racer);
                    }
                  }}
                  className={`group relative flex min-h-[92px] items-center justify-between gap-3 rounded-2xl border p-2.5 text-left cursor-pointer transition-all focus-visible:outline-2 focus-visible:outline-[#ffe08a] ${
                    active
                      ? 'border-[#ffe08a] bg-[#222738] shadow-[0_0_22px_rgba(255,224,138,0.22)]'
                      : isSelectedPreview
                      ? 'border-sky-400/70 bg-[#172033]'
                      : 'border-white/12 bg-[#131826] hover:border-[#ffe08a]/60 hover:bg-[#192134]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <RacerPortrait racer={racer} className="h-16 w-16 sm:h-18 sm:w-18" />
                    <div className="min-w-0">
                      <div className="truncate font-display text-sm sm:text-base font-black text-[#fffaf2] group-hover:text-[#ffe08a] transition-colors">
                        {racer.name}
                      </div>
                      <div className="truncate text-xs font-semibold text-[#ffd97a]">
                        {racer.trait}
                      </div>
                      <div className="truncate text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5">
                        {racer.categoryLabel} · {racer.gait}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    {active ? (
                      <span className="flex items-center gap-1 rounded-lg bg-[#ffe08a] px-2 py-1 text-[11px] font-black text-[#13161f]">
                        <Check className="h-3.5 w-3.5" />
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLineupMode(racer.id);
                          onClose();
                        }}
                        className="rounded-lg border border-white/20 bg-white/8 px-2.5 py-1 text-xs font-bold text-slate-200 hover:border-[#ffe08a] hover:bg-[#ffe08a] hover:text-[#13161f] transition-all"
                      >
                        Select
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {visibleRacers.length === 0 && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-8 text-center">
              <p className="font-display text-lg font-bold text-white">No matching racers</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('all');
                }}
                className="btn-gold mt-3 rounded-xl px-4 py-2 text-sm font-bold"
              >
                Show all {RACER_ARCHETYPES.length} racers
              </button>
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0a0e16]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] safe-x sm:px-7 sm:py-3">
          <div className="text-xs text-slate-300 sm:text-sm">
            Showing <span className="font-mono-tabular font-bold text-[#ffe08a]">{visibleRacers.length}</span> of {RACER_ARCHETYPES.length} racers
          </div>
          <button type="button" onClick={onClose} className="btn-obsidian min-h-[40px] rounded-xl px-5 text-xs font-bold sm:text-sm">
            Done
          </button>
        </footer>
      </section>
    </div>
  );
};
