import React, { useMemo, useState } from 'react';
import { ArrowRight, Check, X } from 'lucide-react';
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
  penguin: imgPenguin,
  snowman: imgSnowman,
  gingerbread: imgGingerbread,
  santa: imgSanta,
  sleigh: imgSleigh,
  caroler: imgCaroler,
  turkey: imgTurkey,
  gifts: imgGifts,
  candy: imgCandy,
  elf: imgElf,
  reindeer: imgReindeer,
  tree: imgTree,
  cake: imgCake,
  train: imgTrain,
  market: imgMarket,
  unicorn: imgUnicorn,
  duck: imgDuck,
  donkey: imgDonkey,
  car: imgCar,
};

interface EventPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedEventId: RaceThemeId;
  onSelectEvent: (id: RaceThemeId) => void;
}

const CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Holiday Classics',
  'Village & Sweets',
  'Animal Derby',
  'Fantasy & Speed',
];

export const EventPickerModal: React.FC<EventPickerModalProps> = ({
  open,
  onClose,
  selectedEventId,
  onSelectEvent,
}) => {
  const [category, setCategory] = useState<'All' | EventCategory>('All');

  const visibleEvents = useMemo(() => {
    if (category === 'All') return RACE_EVENTS;
    return RACE_EVENTS.filter((e) => e.category === category);
  }, [category]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-4 sm:p-6 safe-top safe-bottom"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Racing Event"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#f5d27a]/50 bg-[#121620] text-[#fbf7ee] shadow-[0_32px_90px_rgba(0,0,0,0.88)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spacious Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#f5d27a]/24 bg-gradient-to-r from-[#241319] via-[#191c28] to-[#121620] px-6 py-5 sm:px-8 sm:py-6">
          <div className="min-w-0">
            <div className="font-crest text-xs font-bold uppercase tracking-[0.22em] text-[#ffe08a]">
              {RACE_EVENTS.length} Ultra-HD 3D Worlds
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#fffaf0]">
              Choose Your Racing Event
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Every vivid 3D world features custom racers, unique scenery, authentic sound effects, and matched holiday or non-holiday music.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/50 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close event picker"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Category Bar */}
        <div className="scroll-clean flex items-center gap-2.5 overflow-x-auto border-b border-white/10 bg-[#0d111a]/85 px-6 py-4 sm:px-8">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[42px] shrink-0 rounded-xl px-4 text-sm font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'btn-gold'
                    : 'border border-white/16 bg-white/7 text-slate-100 hover:border-[#ffe08a]/45 hover:bg-white/14'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Spacious Ultra-HD Event Card Grid */}
        <div className="scroll-clean grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-6 sm:p-8 md:grid-cols-2 lg:grid-cols-3">
          {visibleEvents.map((ev: RaceEventDef) => {
            const isSelected = ev.id === selectedEventId;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  onSelectEvent(ev.id);
                  onClose();
                }}
                className={`group flex h-full flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                  isSelected
                    ? 'border-[#ffe08a] bg-[#202434] shadow-[0_0_0_2px_rgba(255,224,138,0.5),0_20px_42px_rgba(0,0,0,0.58)]'
                    : 'border-white/16 bg-[#171c28] hover:-translate-y-1 hover:border-[#ffe08a]/75 hover:bg-[#1d2333]'
                }`}
              >
                {/* Ultra-HD Rendered 3D Showcase Image */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/12 bg-[#0d111a]">
                  <img
                    src={EVENT_ARTWORK[ev.id]}
                    alt={`${ev.name} 3D world artwork`}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#171c28]/85 to-transparent" />
                  {isSelected && (
                    <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg border border-[#ffe08a]/80 bg-[#121620]/92 px-3 py-1 text-xs font-bold text-[#ffe08a] shadow-lg">
                      <Check className="h-3.5 w-3.5" />
                      Active
                    </div>
                  )}
                </div>

                {/* Clear Uncrowded Text & Action Footer */}
                <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                  <div className="space-y-2">
                    <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffe08a]">
                      {ev.category} · {ev.isHoliday ? 'Holiday' : 'Non-Holiday'}
                    </div>
                    <h3 className="font-display text-xl font-bold leading-snug text-[#fffaf0]">
                      {ev.name}
                    </h3>
                    <p className="text-sm leading-relaxed text-slate-300">
                      {ev.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/12 pt-3.5 text-sm font-bold">
                    <span className={isSelected ? 'text-[#ffe08a]' : 'text-white group-hover:text-[#ffe08a]'}>
                      {isSelected ? 'Selected World' : 'Enter This Track'}
                    </span>
                    <ArrowRight className={`h-4 w-4 transition-transform group-hover:translate-x-1 ${isSelected ? 'text-[#ffe08a]' : 'text-slate-300 group-hover:text-[#ffe08a]'}`} />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#0d111a]/85 px-6 py-4 sm:px-8">
          <div className="text-sm text-slate-300">
            Showing <span className="font-mono-tabular font-bold text-[#ffe08a]">{visibleEvents.length}</span> Ultra-HD worlds
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-obsidian min-h-[44px] rounded-xl px-6 text-sm font-bold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
