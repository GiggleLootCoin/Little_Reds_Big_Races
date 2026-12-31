import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import { RACE_EVENTS } from '../data/events';
import type { EventCategory, RaceEventDef, RaceThemeId } from '../types/race';
export const EVENT_ARTWORK: Record<RaceThemeId, string> = {
  safari: `${import.meta.env.BASE_URL}images/race-worlds/safari.webp`,
  lilymarsh: `${import.meta.env.BASE_URL}images/race-worlds/lilymarsh.webp`,
  dog_park: `${import.meta.env.BASE_URL}images/race-worlds/dog_park.webp`,
  dirtarena: `${import.meta.env.BASE_URL}images/race-worlds/dirtarena.webp`,
  suburbia: `${import.meta.env.BASE_URL}images/race-worlds/suburbia.webp`,
  dragonpeak: `${import.meta.env.BASE_URL}images/race-worlds/dragonpeak.webp`,
  turtle_park: `${import.meta.env.BASE_URL}images/race-worlds/turtle_park.webp`,
  skyway: `${import.meta.env.BASE_URL}images/race-worlds/skyway.webp`,
  balloon_fest: `${import.meta.env.BASE_URL}images/race-worlds/balloon_fest.webp`,
  airship_harbor: `${import.meta.env.BASE_URL}images/race-worlds/airship_harbor.webp`,
  pirate_cove: `${import.meta.env.BASE_URL}images/race-worlds/pirate_cove.webp`,
  jungle: `${import.meta.env.BASE_URL}images/race-worlds/jungle.webp`,
  laundry: `${import.meta.env.BASE_URL}images/race-worlds/laundry.webp`,
  pasture: `${import.meta.env.BASE_URL}images/race-worlds/pasture.webp`,
  cow_pasture: `${import.meta.env.BASE_URL}images/race-worlds/cow_pasture.webp`,
  fox_woods: `${import.meta.env.BASE_URL}images/race-worlds/fox_woods.webp`,
  tiger_wilds: `${import.meta.env.BASE_URL}images/race-worlds/tiger_wilds.webp`,
  uber_city: `${import.meta.env.BASE_URL}images/race-worlds/uber_city.webp`,
  speedway: `${import.meta.env.BASE_URL}images/race-worlds/speedway.webp`,
  mug_cafe: `${import.meta.env.BASE_URL}images/race-worlds/mug_cafe.webp`,
  cat_garden: `${import.meta.env.BASE_URL}images/race-worlds/cat_garden.webp`,
  unicorn_kingdom: `${import.meta.env.BASE_URL}images/race-worlds/unicorn_kingdom.webp`,
  vacuum_house: `${import.meta.env.BASE_URL}images/race-worlds/vacuum_house.webp`,
  kitchen: `${import.meta.env.BASE_URL}images/race-worlds/kitchen.webp`,
  kettle_teahouse: `${import.meta.env.BASE_URL}images/race-worlds/kettle_teahouse.webp`,
  ice_cream_coast: `${import.meta.env.BASE_URL}images/race-worlds/ice_cream_coast.webp`,
  banana_run: `${import.meta.env.BASE_URL}images/race-worlds/banana_run.webp`,
  doughnut_bakery: `${import.meta.env.BASE_URL}images/race-worlds/doughnut_bakery.webp`,
  milk_express: `${import.meta.env.BASE_URL}images/race-worlds/milk_express.webp`,
  panda_grove: `${import.meta.env.BASE_URL}images/race-worlds/panda_grove.webp`,
  wizard_spire: `${import.meta.env.BASE_URL}images/race-worlds/wizard_spire.webp`,
  detective_alley: `${import.meta.env.BASE_URL}images/race-worlds/detective_alley.webp`,
  candle_speedway: `${import.meta.env.BASE_URL}images/race-worlds/candle_speedway.webp`,
  supercar_gp: `${import.meta.env.BASE_URL}images/race-worlds/supercar_gp.webp`,
};

interface EventPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedEventId: RaceThemeId;
  onSelectEvent: (id: RaceThemeId) => void;
}

const CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Animal Racing',
  'Fantasy & Aerial Racing',
  'Vehicle & Delivery Racing',
  'Appliance & Household',
  'Sea Racing',
];

export const EventPickerModal: React.FC<EventPickerModalProps> = ({
  open,
  onClose,
  selectedEventId,
  onSelectEvent,
}) => {
  const [category, setCategory] = useState<'All' | EventCategory>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);

  const visibleEvents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return RACE_EVENTS.filter(
      (event) =>
        (category === 'All' || event.category === category) &&
        (!term ||
          [event.name, event.shortName, event.category, event.tagline, event.description].some((field) =>
            field.toLowerCase().includes(term)
          ))
    );
  }, [category, search]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center overflow-hidden bg-black/88 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Racing Event"
      onClick={onClose}
    >
      <section
        className="modal-glide flex h-full max-h-full w-full min-w-0 max-w-6xl flex-col overflow-hidden rounded-none border-0 border-[#f5d27a]/35 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.9)] sm:h-[94dvh] sm:max-h-[94dvh] sm:rounded-2xl sm:border"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="shrink-0 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 safe-x sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-eyebrow text-[10px] text-[#ffe08a] sm:text-[11px]">
                {RACE_EVENTS.length} bespoke 3D racing worlds
              </div>
              <h2 className="mt-1 font-display text-xl font-black tracking-[-0.02em] text-[#fffaf2] sm:text-3xl">
                Choose Your Racing World
              </h2>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Select any arena across land, sky, kitchen, or water to transform the track, scenery, and racers.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/55 hover:bg-white/15 active:scale-95 transition-[transform,background-color,border-color] duration-150"
              aria-label="Close event picker"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <label className="mt-3.5 flex min-h-11 items-center gap-2.5 rounded-xl border border-white/15 bg-[#090c14] px-3.5 focus-within:border-[#ffe08a]/75">
            <Search className="h-4 w-4 shrink-0 text-[#ffe08a]" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find camels, frogs, dragons, UFOs, balloons, pirate ships, toasters…"
              aria-label="Search racing events"
              className="min-w-0 flex-1 bg-transparent text-base sm:text-sm text-white outline-none placeholder:text-slate-500"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="px-2 text-xs font-semibold text-[#ffe08a]">
                Clear
              </button>
            )}
          </label>
        </header>
        <nav
          className="scroll-clean-x flex shrink-0 items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#0a0e16]/90 px-3 py-3 safe-x sm:px-7"
          aria-label="Filter events by category"
        >
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              aria-pressed={category === cat}
              className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-bold active:scale-95 transition-[transform,background-color,border-color] duration-150 whitespace-nowrap sm:px-4 sm:text-sm ${
                category === cat
                  ? 'btn-gold'
                  : 'border border-white/14 bg-white/6 text-slate-100 hover:border-[#ffe08a]/45 hover:bg-white/12'
              }`}
            >
              {cat}
            </button>
          ))}
        </nav>
        <div className="scroll-clean event-grid-smooth flex min-h-0 flex-1 flex-col items-stretch gap-4 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y p-3 safe-x sm:grid sm:auto-rows-max sm:grid-cols-2 sm:content-start sm:gap-4 sm:p-6 lg:grid-cols-3">
          {visibleEvents.map((event: RaceEventDef, idx: number) => {
            const active = event.id === selectedEventId;
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => onSelectEvent(event.id)}
                aria-pressed={active}
                className={`event-card-frame group flex h-auto min-h-[256px] w-full min-w-0 shrink-0 cursor-pointer flex-col overflow-hidden rounded-xl border text-left active:scale-[0.985] sm:min-h-[282px] sm:rounded-2xl ${
                  active
                    ? 'border-[#ffe08a] bg-[#1a2030]'
                    : 'border-white/14 bg-[#141925] hover:border-[#ffe08a]/60 hover:bg-[#192030]'
                }`}
              >
                <div className="relative aspect-[16/9] h-auto w-full shrink-0 overflow-hidden bg-[#090c14]">
                  <img
                    src={EVENT_ARTWORK[event.id]}
                    alt={`${event.name} artwork`}
                    loading={idx < 9 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#141925] via-[#141925]/35 to-transparent" />
                  {active && (
                    <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md border border-[#ffe08a]/85 bg-[#0e131d]/95 px-2.5 py-1 text-[10px] font-bold text-[#ffe08a] sm:right-3 sm:top-3 sm:text-xs">
                      <Check className="h-3 w-3" /> Active
                    </span>
                  )}
                </div>
                <div className="flex min-h-[104px] min-w-0 flex-1 flex-col justify-between gap-3 p-4">
                  <div>
                    <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#ffd97a]">
                      {event.category} · {event.isWaterTrack ? 'Water Arena' : 'Track Arena'}
                    </div>
                    <h3 className="mt-1 font-display text-base font-extrabold tracking-[-0.01em] leading-snug text-[#fffaf2] sm:text-lg">
                      {event.name}
                    </h3>
                    <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-300">{event.tagline}</p>
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] font-bold sm:text-xs">
                    <span className={active ? 'text-[#ffe08a]' : 'text-white group-hover:text-[#ffe08a]'}>
                      {active ? 'Selected World' : 'Enter Arena'}
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-1 ${
                        active ? 'text-[#ffe08a]' : 'text-slate-300 group-hover:text-[#ffe08a]'
                      }`}
                    />
                  </div>
                </div>
              </button>
            );
          })}
          {visibleEvents.length === 0 && (
            <div className="col-span-full rounded-xl border border-white/10 bg-white/5 p-8 text-center">
              <p className="font-display text-lg font-bold text-white">No matching race worlds</p>
              <p className="mt-2 text-sm text-slate-400">Try another search or category.</p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategory('All');
                }}
                className="btn-gold mt-4 rounded-xl px-4 py-2 text-sm font-bold"
              >
                Show all {RACE_EVENTS.length} worlds
              </button>
            </div>
          )}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0a0e16]/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] safe-x sm:px-7 sm:py-3">
          <div className="text-xs text-slate-300 sm:text-sm">
            Showing <span className="font-mono-tabular font-bold text-[#ffe08a]">{visibleEvents.length}</span> of{' '}
            {RACE_EVENTS.length} worlds
          </div>
          <button type="button" onClick={onClose} className="btn-obsidian min-h-[42px] rounded-xl px-5 text-xs font-bold sm:text-sm">
            Close
          </button>
        </footer>
      </section>
    </div>
  );
};
