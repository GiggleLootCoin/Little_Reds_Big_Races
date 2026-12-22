import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { RACE_EVENTS } from '../data/events';
import type { RaceEventDef, RaceThemeId } from '../types/race';

interface EventPickerModalProps {
  open: boolean;
  onClose: () => void;
  selectedEventId: RaceThemeId;
  onSelectEvent: (event: RaceEventDef) => void;
}

const EventGlyph: React.FC<{ id: RaceThemeId }> = ({ id }) => {
  switch (id) {
    case 'snowman':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <circle cx="20" cy="27" r="9" fill="#f3f7fc" />
          <circle cx="20" cy="15" r="6" fill="#f3f7fc" />
          <rect x="14" y="6" width="12" height="5" rx="1" fill="#1d222b" />
          <rect x="12" y="10" width="16" height="2" fill="#1d222b" />
          <path d="M16 20H24" stroke="#c82d38" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M22 15L29 16L22 17" fill="#e86a17" />
        </svg>
      );
    case 'gingerbread':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <circle cx="20" cy="11" r="6.5" fill="#b46331" stroke="#fff5e6" strokeWidth="1.5" />
          <path d="M10 21C10 18.8 14 18 20 18C26 18 30 18.8 30 21L26 24V33H22V27H18V33H14V24L10 21Z" fill="#b46331" stroke="#fff5e6" strokeWidth="1.5" />
          <circle cx="20" cy="22" r="1.8" fill="#e04652" />
        </svg>
      );
    case 'elf':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <path d="M10 19L24 6L29 19H10Z" fill="#1f7a4c" />
          <circle cx="25" cy="7" r="2.5" fill="#f5d27a" />
          <circle cx="20" cy="24" r="7" fill="#f2c7a5" />
          <path d="M11 20H29" stroke="#faf5eb" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 31C14 29 26 29 28 31L30 36H10L12 31Z" fill="#1f7a4c" />
        </svg>
      );
    case 'donkey':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <ellipse cx="14" cy="11" rx="2.5" ry="7" transform="rotate(-18 14 11)" fill="#8a847e" />
          <ellipse cx="26" cy="11" rx="2.5" ry="7" transform="rotate(18 26 11)" fill="#8a847e" />
          <circle cx="20" cy="22" r="8" fill="#8a847e" />
          <ellipse cx="20" cy="27" rx="6" ry="4.5" fill="#cfc6ba" />
          <circle cx="17" cy="20" r="1.3" fill="#1b1c20" />
          <circle cx="23" cy="20" r="1.3" fill="#1b1c20" />
        </svg>
      );
    case 'reindeer':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <path d="M14 15L9 7M11 10L14 8M26 15L31 7M29 10L26 8" stroke="#dfd0b8" strokeWidth="2.4" strokeLinecap="round" />
          <ellipse cx="20" cy="24" rx="7.5" ry="8" fill="#8c5a37" />
          <circle cx="20" cy="29" r="3" fill="#e32636" />
          <circle cx="17" cy="22" r="1.2" fill="#1a1a1f" />
          <circle cx="23" cy="22" r="1.2" fill="#1a1a1f" />
        </svg>
      );
    case 'unicorn':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <path d="M22 15L29 4L25 18" fill="#f5d27a" />
          <path d="M12 29C12 20 18 15 24 15C27 15 29 18 29 22L24 26L22 33H12V29Z" fill="#fff7f4" />
          <path d="M12 19C14 14 19 14 21 15" stroke="#c04f8d" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'duck':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <ellipse cx="19" cy="27" rx="11" ry="6.5" fill="#f2b824" />
          <circle cx="25" cy="17" r="6" fill="#f2b824" />
          <path d="M30 16L36 18L30 20V16Z" fill="#e67e1e" />
          <circle cx="26.5" cy="15.5" r="1.2" fill="#15181f" />
        </svg>
      );
    case 'car':
      return (
        <svg viewBox="0 0 40 40" className="h-10 w-10" fill="none" aria-hidden="true">
          <path d="M6 25L12 18H26L34 25V28H6V25Z" fill="#d9262e" />
          <path d="M14 18L17 13H23L26 18H14Z" fill="#232833" />
          <circle cx="13" cy="28" r="4" fill="#16191f" stroke="#cfd6e0" strokeWidth="1.5" />
          <circle cx="27" cy="28" r="4" fill="#16191f" stroke="#cfd6e0" strokeWidth="1.5" />
        </svg>
      );
  }
};

export const EventPickerModal: React.FC<EventPickerModalProps> = ({
  open,
  onClose,
  selectedEventId,
  onSelectEvent,
}) => {
  const [filter, setFilter] = useState<'All' | RaceEventDef['category']>('All');

  if (!open) return null;

  const visibleEvents =
    filter === 'All' ? RACE_EVENTS : RACE_EVENTS.filter((ev) => ev.category === filter);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/68 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Choose racing event"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-white/15 bg-[#161b24] text-[#f8f5ef] shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fff8ed]">Select Racing Event</h2>
            <p className="mt-0.5 text-xs text-slate-300">
              {RACE_EVENTS.length} original 3D worlds with bespoke racers and animations
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 transition-colors"
            aria-label="Close events dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Category filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/10 px-5 py-2.5">
          {(['All', 'Holiday Classic', 'Animal Derby', 'Fantasy & Speed'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`min-h-[38px] shrink-0 rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filter === cat
                  ? 'bg-[#9e1b24] text-white'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="scroll-clean grid flex-1 grid-cols-1 gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {visibleEvents.map((ev) => {
            const active = ev.id === selectedEventId;
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => {
                  onSelectEvent(ev);
                  onClose();
                }}
                className={`group relative flex flex-col justify-between overflow-hidden rounded-xl border p-4 text-left transition-transform active:scale-[0.985] ${
                  active
                    ? 'border-[#f5d27a] ring-1 ring-[#f5d27a]'
                    : 'border-white/15 hover:border-white/35'
                }`}
                style={{ background: ev.cardGradient }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-black/28">
                    <EventGlyph id={ev.id} />
                  </div>
                  {active && (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f5d27a] text-[#14171f]">
                      <Check className="h-4 w-4 stroke-[3]" />
                    </span>
                  )}
                </div>
                <div className="mt-4">
                  <div className="text-[11px] font-medium text-white/80">
                    {ev.category}
                  </div>
                  <div className="mt-0.5 font-display text-lg font-bold text-[#fff8ed]">
                    {ev.name}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/85">
                    {ev.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
