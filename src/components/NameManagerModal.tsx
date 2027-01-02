import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardPaste,
  Plus,
  Save,
  Shuffle,
  SlidersHorizontal,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { dedupeNames, parseNamesInput, secureShuffle } from '../lib/random';
import type { SavedNameList } from '../types/race';

interface NameManagerModalProps {
  open: boolean;
  onClose: () => void;
  names: string[];
  onChangeNames: (next: string[]) => void;
  maxParticipants: number;
  onChangeMaxParticipants: (n: number) => void;
  randomSampleFromPool: boolean;
  onChangeRandomSample: (next: boolean) => void;
  avoidDuplicates: boolean;
  onChangeAvoidDuplicates: (next: boolean) => void;
  savedLists: SavedNameList[];
  onSaveList: (title: string, listNames: string[]) => void;
  onDeleteList: (id: string) => void;
  onLoadList: (list: SavedNameList) => void;
  onReshuffleLineup: () => void;
}

export const NameManagerModal: React.FC<NameManagerModalProps> = ({
  open,
  onClose,
  names,
  onChangeNames,
  maxParticipants,
  onChangeMaxParticipants,
  randomSampleFromPool,
  onChangeRandomSample,
  avoidDuplicates,
  onChangeAvoidDuplicates,
  savedLists,
  onSaveList,
  onDeleteList,
  onLoadList,
  onReshuffleLineup,
}) => {
  const [tab, setTab] = useState<'list' | 'paste' | 'saved'>('list');
  const [singleName, setSingleName] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [listTitle, setListTitle] = useState('');
  const [editingIdx, setEditingIdx] = useState<number | null>(null);
  const [editingVal, setEditingVal] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const flashTimerRef = useRef<number>(0);

  const effectiveRacers = Math.min(names.length, maxParticipants);
  const duplicateCount = useMemo(() => {
    const unique = dedupeNames(names);
    return names.length - unique.length;
  }, [names]);

  useEffect(() => {
    if (!open) return;
    setShowScrollTop(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
    setShowScrollTop(false);
  }, [tab]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  if (!open) return null;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      flashTimerRef.current = 0;
      setStatusMsg('');
    }, 2600);
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setShowScrollTop(el.scrollTop > 180);
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = singleName.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (!cleaned) return;
    if (avoidDuplicates && names.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      flash(`"${cleaned}" is already in your list.`);
      return;
    }
    onChangeNames([...names, cleaned]);
    setSingleName('');
    flash(`Added "${cleaned}".`);
  };

  const handleImportPaste = (replaceExisting: boolean) => {
    const parsed = parseNamesInput(pasteText, avoidDuplicates);
    if (parsed.length === 0) {
      flash('Enter at least one name first.');
      return;
    }
    if (replaceExisting) {
      onChangeNames(parsed);
      flash(`Loaded ${parsed.length} names.`);
    } else {
      const merged = avoidDuplicates ? dedupeNames([...names, ...parsed]) : [...names, ...parsed];
      onChangeNames(merged);
      flash(`Added ${merged.length - names.length} new names.`);
    }
    setPasteText('');
    setTab('list');
  };

  const handleRemoveDuplicates = () => {
    const unique = dedupeNames(names);
    onChangeNames(unique);
    flash(`Removed ${names.length - unique.length} duplicates.`);
  };

  const handleSavePreset = (e: React.FormEvent) => {
    e.preventDefault();
    const title = listTitle.trim() || `My List (${names.length})`;
    if (names.length === 0) return;
    onSaveList(title, names);
    setListTitle('');
    flash(`Saved "${title}".`);
  };

  const commitEdit = (idx: number) => {
    const cleaned = editingVal.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (cleaned) {
      if (
        avoidDuplicates &&
        names.some((n, i) => i !== idx && n.toLowerCase() === cleaned.toLowerCase())
      ) {
        flash(`"${cleaned}" is already in your list.`);
        setEditingIdx(null);
        return;
      }
      const copy = names.slice();
      copy[idx] = cleaned;
      onChangeNames(copy);
    }
    setEditingIdx(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/82 p-0 sm:items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Manage Racers"
      onClick={onClose}
    >
      <div
        className="modal-glide relative flex h-[100dvh] max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-none border-0 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.9)] sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:border-[#f5d27a]/45"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Compact Sticky Header — maximizes vertical scroll room on phones */}
        <header className="shrink-0 flex items-center justify-between gap-3 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3 safe-x sm:px-7 sm:py-4">
          <div className="min-w-0">
            <div className="font-eyebrow flex items-center gap-1.5 text-[10px] text-[#ffe08a] sm:text-[11px]">
              <Users className="h-3.5 w-3.5" />
              Up to 100 Racers
            </div>
            <h2 className="mt-0.5 font-display text-xl sm:text-2xl font-black tracking-[-0.02em] text-[#fffaf2] leading-tight">
              Racer Roster
            </h2>
            <p className="text-xs text-slate-300 font-mono-tabular">
              {names.length} saved · {effectiveRacers} on track
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="btn-gold hidden sm:inline-flex min-h-[42px] items-center justify-center rounded-xl px-4 text-xs font-bold"
            >
              Done
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/50 hover:bg-white/15 active:scale-95 transition-[transform,background-color,border-color,color] duration-150"
              aria-label="Close roster menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        {/* Compact Navigation Tabs */}
        <nav className="scroll-clean-x shrink-0 flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#121620] px-4 py-2.5 safe-x sm:px-7">
          {(
            [
              { id: 'list', label: `Names (${names.length})` },
              { id: 'paste', label: 'Paste Many' },
              { id: 'saved', label: `Saved (${savedLists.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs sm:text-sm font-semibold active:scale-95 transition-[transform,background-color,border-color,color] duration-150 whitespace-nowrap ${
                tab === t.id
                  ? 'btn-gold'
                  : 'border border-white/12 bg-white/5 text-slate-200 hover:border-[#ffe08a]/40 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* Single unified smooth scroll container — lets mobile users always scroll top-to-bottom effortlessly */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="scroll-clean min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-y-contain touch-pan-y px-4 py-4 safe-x sm:px-7 sm:py-5"
        >
          {/* Collapsible Race Size & Options Accordion (saves huge space on mobile!) */}
          <div className="mb-4 rounded-xl border border-white/12 bg-[#141925]">
            <button
              type="button"
              onClick={() => setSettingsExpanded((v) => !v)}
              aria-expanded={settingsExpanded}
              className="flex min-h-[46px] w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left active:bg-white/5 transition-colors"
            >
              <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#ffe8b5]">
                <SlidersHorizontal className="h-4 w-4 text-[#ffe08a]" />
                Heat Settings · Up to {maxParticipants} racers per race
              </span>
              {settingsExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-300" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-300" />
              )}
            </button>

            {settingsExpanded && (
              <div className="space-y-4 border-t border-white/10 px-3.5 py-3.5 sm:px-4">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                  <label htmlFor="max-racers-slider" className="text-xs sm:text-sm font-semibold text-slate-100 whitespace-nowrap">
                    Racers per heat (2 to 100)
                  </label>
                  <div className="flex flex-1 items-center gap-3 sm:max-w-[320px]">
                    <input
                      id="max-racers-slider"
                      type="range"
                      min={2}
                      max={100}
                      value={maxParticipants}
                      onChange={(e) => onChangeMaxParticipants(Number(e.target.value))}
                      className="h-2.5 w-full cursor-pointer accent-[#f5cb5c]"
                    />
                    <span className="font-mono-tabular w-9 text-right text-sm font-bold text-[#ffe08a]">
                      {maxParticipants}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 text-xs sm:text-sm text-slate-200">
                  <label className="flex cursor-pointer items-center gap-2.5 py-0.5">
                    <input
                      type="checkbox"
                      checked={randomSampleFromPool}
                      onChange={(e) => onChangeRandomSample(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#f5cb5c]"
                    />
                    <span>Fairly sample when over {maxParticipants} names</span>
                  </label>
                  <label className="flex cursor-pointer items-center gap-2.5 py-0.5">
                    <input
                      type="checkbox"
                      checked={avoidDuplicates}
                      onChange={(e) => onChangeAvoidDuplicates(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#f5cb5c]"
                    />
                    <span>Prevent duplicate names</span>
                  </label>
                </div>
              </div>
            )}
          </div>

          {statusMsg && (
            <div className="mb-4 rounded-xl border border-[#f5d27a]/45 bg-[#2a2314] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#ffe699]">
              {statusMsg}
            </div>
          )}

          {tab === 'list' && (
            <div className="space-y-4 pb-10">
              {/* Add single name */}
              <form onSubmit={handleAddSingle} className="flex flex-col gap-2 sm:flex-row sm:gap-2.5">
                <input
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="Type a racer name and tap Add..."
                  maxLength={28}
                  enterKeyHint="done"
                  className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-white/18 bg-[#0b0f17] px-4 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#ffe08a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn-championship flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Name</span>
                </button>
              </form>

              {/* Quick actions */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeNames(secureShuffle(names));
                      flash('Shuffled lane order!');
                    }}
                    className="btn-obsidian flex min-h-[42px] items-center gap-2 rounded-xl px-3.5 text-xs font-semibold whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#ffe08a]" />
                    Shuffle Order
                  </button>
                  {duplicateCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRemoveDuplicates}
                      className="flex min-h-[42px] items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-950/50 px-3.5 text-xs font-semibold text-amber-100 hover:bg-amber-900/60 transition-colors whitespace-nowrap"
                    >
                      Remove {duplicateCount} Dupes
                    </button>
                  )}
                </div>

                {names.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeNames([])}
                    className="min-h-[42px] rounded-xl px-3 text-xs font-semibold text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Smooth Scrollable Names Grid */}
              {names.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/18 py-12 text-center text-sm text-slate-300">
                  No racers yet — add names above or paste up to 100 names in the Paste Many tab.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {names.map((name, idx) => (
                    <div
                      key={`${idx}-${name}`}
                      className="flex min-h-[48px] items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#171c28] px-3 py-1.5 hover:border-white/25 transition-colors"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="font-mono-tabular w-7 shrink-0 text-right text-xs font-bold text-[#ffe08a]">
                          {idx + 1}.
                        </span>
                        {editingIdx === idx ? (
                          <input
                            type="text"
                            autoFocus
                            value={editingVal}
                            onChange={(e) => setEditingVal(e.target.value)}
                            onBlur={() => commitEdit(idx)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitEdit(idx);
                              if (e.key === 'Escape') setEditingIdx(null);
                            }}
                            maxLength={28}
                            className="w-full rounded-lg border border-[#ffe08a]/65 bg-[#0b0f17] px-2.5 py-1.5 text-base sm:text-sm text-white focus:outline-none"
                          />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingIdx(idx);
                              setEditingVal(name);
                            }}
                            className="min-h-[40px] min-w-0 flex-1 truncate text-left text-sm font-medium text-[#fffaf0] hover:text-[#ffe08a]"
                            title="Tap to rename"
                          >
                            {name}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onChangeNames(names.filter((_, i) => i !== idx))}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-950/50 hover:text-rose-300 active:scale-95 transition-[transform,background-color,border-color,color] duration-150"
                        aria-label={`Remove ${name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-4 pb-8">
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                Paste up to 100 names separated by new lines, commas, semicolons, or tabs.
              </p>
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={8}
                placeholder={'Alex\nMaya\nJordan\nSam\nRiley\nTaylor\nPiper\nNoah'}
                className="scroll-clean w-full rounded-2xl border border-white/18 bg-[#0b0f17] p-4 text-base sm:text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#ffe08a] focus:outline-none"
              />
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => handleImportPaste(false)}
                  className="btn-championship flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap"
                >
                  <ClipboardPaste className="h-4 w-4" />
                  Append to List
                </button>
                <button
                  type="button"
                  onClick={() => handleImportPaste(true)}
                  className="btn-obsidian flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold whitespace-nowrap"
                >
                  Replace List
                </button>
              </div>
            </div>
          )}

          {tab === 'saved' && (
            <div className="space-y-5 pb-8">
              <form onSubmit={handleSavePreset} className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="text"
                  value={listTitle}
                  onChange={(e) => setListTitle(e.target.value)}
                  placeholder="Name this saved list (e.g. Homeroom 4B)..."
                  maxLength={32}
                  className="min-h-[48px] min-w-0 flex-1 rounded-xl border border-white/18 bg-[#0b0f17] px-4 text-base sm:text-sm text-white placeholder:text-slate-400 focus:border-[#ffe08a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn-gold flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap"
                >
                  <Save className="h-4 w-4" />
                  Save List
                </button>
              </form>

              <div className="space-y-2.5">
                {savedLists.map((list) => (
                  <div
                    key={list.id}
                    className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-[#171c28] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h3 className="font-display text-base sm:text-lg font-bold text-[#fffaf0]">
                        {list.title}
                      </h3>
                      <p className="text-xs text-slate-300 font-mono-tabular">
                        {list.names.length} racers saved
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadList(list);
                          flash(`Loaded "${list.title}".`);
                          setTab('list');
                        }}
                        className="btn-obsidian flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-bold whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5 text-[#ffe08a]" />
                        Load List
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteList(list.id)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-400 hover:border-rose-400/50 hover:bg-rose-950/40 hover:text-rose-300 active:scale-95 transition-[transform,background-color,border-color,color] duration-150"
                        aria-label={`Delete ${list.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Floating Quick Jump-to-Top button when scrolled down */}
        {showScrollTop && (
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="Scroll back to top"
            className="btn-obsidian absolute bottom-20 right-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border-[#ffe08a]/60 text-[#ffe08a] shadow-2xl sm:bottom-20 sm:right-6"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        )}

        {/* Compact Mobile Footer */}
        <footer className="shrink-0 flex items-center justify-between gap-3 border-t border-white/10 bg-[#0d111a]/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] safe-x sm:px-7 sm:py-3">
          <div className="text-[11px] sm:text-xs text-slate-300">
            Auto-saved on this device.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-gold min-h-[42px] rounded-xl px-6 text-sm font-bold whitespace-nowrap"
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
};
