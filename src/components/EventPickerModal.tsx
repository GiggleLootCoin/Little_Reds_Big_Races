import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Search, X } from 'lucide-react';
import { RACE_EVENTS } from '../data/events';
import type { EventCategory, RaceEventDef, RaceThemeId } from '../types/race';
import imgCake from '../assets/images/event_cake_vivid_1798040634002.jpg';
import imgCandy from '../assets/images/event_candy_1798039860261.jpg';
import imgCar from '../assets/images/event_car_1798039910623.jpg';
import imgCaroler from '../assets/images/event_caroler_1798039861585.jpg';
import imgDonkey from '../assets/images/event_donkey_1798039907548.jpg';
import imgDuck from '../assets/images/event_duck_derby_1798039839293.jpg';
import imgElf from '../assets/images/event_elf_1798039880413.jpg';
import imgGifts from '../assets/images/event_gifts_1798039861099.jpg';
import imgGingerbread from '../assets/images/event_gingerbread_1798039839823.jpg';
import imgMarket from '../assets/images/event_cocoa_mugs_1798040632802.jpg';
import imgNutcracker from '../assets/images/event_nutcracker_1798074391327.jpg';
import imgPenguin from '../assets/images/event_penguin_1798040630581.jpg';
import imgReindeer from '../assets/images/event_reindeer_1798039881367.jpg';
import imgSanta from '../assets/images/event_santa_1798039839564.jpg';
import imgSleigh from '../assets/images/event_sleigh_1798039860002.jpg';
import imgSnowman from '../assets/images/event_snowman_1798039840398.jpg';
import imgTrain from '../assets/images/event_train_1798039880958.jpg';
import imgTree from '../assets/images/event_tree_1798039882883.jpg';
import imgTurkey from '../assets/images/event_turkey_vivid_1798040632404.jpg';
import imgUnicorn from '../assets/images/event_unicorn_vivid_1798040634131.jpg';

export const EVENT_ARTWORK: Record<RaceThemeId, string> = {
  penguin: imgPenguin, snowman: imgSnowman, gingerbread: imgGingerbread, santa: imgSanta,
  sleigh: imgSleigh, caroler: imgCaroler, turkey: imgTurkey, gifts: imgGifts, candy: imgCandy,
  elf: imgElf, reindeer: imgReindeer, tree: imgTree, cake: imgCake, train: imgTrain,
  market: imgMarket, nutcracker: imgNutcracker, unicorn: imgUnicorn, duck: imgDuck, donkey: imgDonkey, car: imgCar,
};

interface EventPickerModalProps { open: boolean; onClose: () => void; selectedEventId: RaceThemeId; onSelectEvent: (id: RaceThemeId) => void; }
const CATEGORIES: Array<'All' | EventCategory> = ['All', 'Holiday Classics', 'Village & Sweets', 'Animal Derby', 'Fantasy & Speed'];

export const EventPickerModal: React.FC<EventPickerModalProps> = ({ open, onClose, selectedEventId, onSelectEvent }) => {
  const [category, setCategory] = useState<'All' | EventCategory>('All');
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);

  const visibleEvents = useMemo(() => {
    const term = search.trim().toLowerCase();
    return RACE_EVENTS.filter((event) =>
      (category === 'All' || event.category === category) &&
      (!term || [event.name, event.shortName, event.category, event.tagline, event.description].some((field) => field.toLowerCase().includes(term)))
    );
  }, [category, search]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center overflow-hidden bg-black/90 p-0 sm:items-center sm:p-5 safe-top safe-bottom" role="dialog" aria-modal="true" aria-label="Choose Racing Event" onClick={onClose}>
      <section className="flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-6xl flex-col overflow-hidden rounded-none border-0 bg-[#121620] text-[#fbf7ee] shadow-[0_32px_90px_rgba(0,0,0,0.88)] sm:h-[94dvh] sm:max-h-[94dvh] sm:rounded-2xl sm:border" onClick={(event) => event.stopPropagation()}>
        <header className="shrink-0 border-b border-[#f5d27a]/24 bg-gradient-to-r from-[#241319] via-[#191c28] to-[#121620] px-4 py-3 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="font-crest text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffe08a] sm:text-xs">{RACE_EVENTS.length} distinct racing worlds</div>
              <h2 className="mt-1 font-display text-xl font-bold text-[#fffaf0] sm:text-3xl">Choose Your Racing Event</h2>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">Tap any world to switch the race, racers, scenery and event effects.</p>
            </div>
            <button type="button" onClick={onClose} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/50 hover:bg-white/15" aria-label="Close event picker"><X className="h-5 w-5" /></button>
          </div>
          <label className="mt-3 flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-[#0b0f18] px-3 focus-within:border-[#ffe08a]/70">
            <Search className="h-4 w-4 shrink-0 text-[#ffe08a]" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an event, racer type, or theme…" aria-label="Search racing events" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-slate-500" />
            {search && <button type="button" onClick={() => setSearch('')} className="px-2 text-xs text-[#ffe08a]">Clear</button>}
          </label>
        </header>
        <nav className="scroll-clean flex shrink-0 items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#0d111a]/85 px-3 py-3 sm:px-6" aria-label="Filter events by category">
          {CATEGORIES.map((cat) => <button key={cat} type="button" onClick={() => setCategory(cat)} aria-pressed={category === cat} className={`min-h-[40px] shrink-0 rounded-xl px-3 text-xs font-bold transition-all whitespace-nowrap sm:px-4 sm:text-sm ${category === cat ? 'btn-gold' : 'border border-white/16 bg-white/7 text-slate-100 hover:border-[#ffe08a]/45 hover:bg-white/14'}`}>{cat}</button>)}
        </nav>
        <div className="scroll-clean flex min-h-0 flex-1 flex-col items-stretch gap-4 overflow-x-hidden overflow-y-auto p-3 sm:grid sm:auto-rows-max sm:grid-cols-2 sm:content-start sm:gap-4 sm:p-5 lg:grid-cols-3">
          {visibleEvents.map((event: RaceEventDef) => {
            const active = event.id === selectedEventId;
            return <button key={event.id} type="button" onClick={() => { onSelectEvent(event.id); onClose(); }} aria-pressed={active} className={`group flex h-auto min-h-[250px] w-full min-w-0 shrink-0 flex-col overflow-hidden rounded-xl border text-left transition-all sm:min-h-[280px] sm:rounded-2xl ${active ? 'border-[#ffe08a] bg-[#202434] shadow-[0_0_0_2px_rgba(255,224,138,0.35),0_12px_28px_rgba(0,0,0,0.5)]' : 'border-white/16 bg-[#171c28] hover:border-[#ffe08a]/65 hover:bg-[#1d2333]'}`}>
              <div className="relative h-[150px] w-full shrink-0 overflow-hidden bg-[#0d111a] sm:h-auto sm:aspect-[16/9]">
                <img src={EVENT_ARTWORK[event.id]} alt={`${event.name} artwork`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                {active && <span className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-md border border-[#ffe08a]/80 bg-[#121620]/95 px-2 py-1 text-[10px] font-bold text-[#ffe08a] sm:right-3 sm:top-3 sm:text-xs"><Check className="h-3 w-3" /> Active</span>}
              </div>
              <div className="flex min-h-[100px] min-w-0 flex-1 flex-col justify-between gap-3 p-4 sm:p-4">
                <div><div className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#ffe08a] sm:text-[10px]">{event.category} · {event.isHoliday ? 'Holiday' : 'All-season'}</div>
                  <h3 className="mt-1 font-display text-base font-bold leading-snug text-[#fffaf0] sm:text-lg">{event.name}</h3>
                  <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-slate-300 sm:text-xs">{event.tagline}</p></div>
                <div className="flex items-center justify-between border-t border-white/10 pt-2 text-[11px] font-bold sm:text-xs"><span className={active ? 'text-[#ffe08a]' : 'text-white group-hover:text-[#ffe08a]'}>{active ? 'Selected World' : 'Choose Track'}</span><ArrowRight className={`h-3.5 w-3.5 transition-transform group-hover:translate-x-1 ${active ? 'text-[#ffe08a]' : 'text-slate-300 group-hover:text-[#ffe08a]'}`} /></div>
            </div>
          </button>;
          })}
          {visibleEvents.length === 0 && <div className="col-span-full rounded-xl border border-white/10 bg-white/5 p-8 text-center"><p className="font-display text-lg font-bold text-white">No matching race worlds</p><p className="mt-2 text-sm text-slate-400">Try another search or category.</p><button type="button" onClick={() => { setSearch(''); setCategory('All'); }} className="btn-gold mt-4 rounded-lg px-4 py-2 text-sm font-bold">Show all {RACE_EVENTS.length} events</button></div>}
        </div>
        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-[#0d111a]/90 px-4 py-3 sm:px-7"><div className="text-xs text-slate-300 sm:text-sm">Showing <span className="font-mono-tabular font-bold text-[#ffe08a]">{visibleEvents.length}</span> of {RACE_EVENTS.length} worlds</div><button type="button" onClick={onClose} className="btn-obsidian min-h-[42px] rounded-xl px-5 text-xs font-bold sm:text-sm">Close</button></footer>
      </section>
    </div>
  );
};
