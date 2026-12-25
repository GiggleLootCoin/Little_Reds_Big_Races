import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Plus,
  Save,
  Shuffle,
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
  const [heatDraft, setHeatDraft] = useState(String(maxParticipants));
  const [showHeatSettings, setShowHeatSettings] = useState(false);

  useEffect(() => {
    setHeatDraft(String(maxParticipants));
  }, [maxParticipants, open]);

  const commitHeatDraft = () => {
    const parsed = Number(heatDraft.trim());
    if (!/^\\d+$/.test(heatDraft.trim()) || !Number.isFinite(parsed)) {
      setHeatDraft(String(maxParticipants));
      flash('Enter a whole number from 2 to 100.');
      return;
    }
    const safe = Math.max(2, Math.min(100, parsed));
    setHeatDraft(String(safe));
    onChangeMaxParticipants(safe);
  };
  const [statusMsg, setStatusMsg] = useState('');

  const effectiveRacers = Math.min(names.length, maxParticipants);
  const duplicateCount = useMemo(() => {
    const unique = dedupeNames(names);
    return names.length - unique.length;
  }, [names]);

  if (!open) return null;

  const flash = (msg: string) => {
    setStatusMsg(msg);
    window.setTimeout(() => setStatusMsg(''), 2600);
  };

  const handleAddSingle = () => {
    const cleaned = singleName.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (!cleaned) {
      flash('Type a name first.');
      return;
    }
    if (names.length >= 100) {
      flash('The roster limit is 100 names. Remove a name before adding another.');
      return;
    }
    if (avoidDuplicates && names.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      flash(`"${cleaned}" is already in your list.`);
      return;
    }
    onChangeNames([...names, cleaned]);
    setSingleName('');
    flash(`Added ${cleaned}.`);
  };

  const handleImportPaste = (replaceExisting: boolean) => {
    const parsed = parseNamesInput(pasteText, avoidDuplicates).slice(0, 100);
    if (parsed.length === 0) {
      flash('Enter at least one name first.');
      return;
    }
    if (replaceExisting) {
      onChangeNames(parsed);
      flash(`Loaded ${parsed.length} names.`);
    } else {
      const merged = (avoidDuplicates ? dedupeNames([...names, ...parsed]) : [...names, ...parsed]).slice(0, 100);
      onChangeNames(merged);
      flash(`Added ${merged.length - names.length} new names${merged.length === 100 ? ' (100-name limit)' : ''}.`);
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
    if (!cleaned) {
      flash('A racer name cannot be blank. Enter a name or cancel the edit.');
      return;
    }
    if (avoidDuplicates && names.some((name, index) => index !== idx && name.toLowerCase() === cleaned.toLowerCase())) {
      flash(`"${cleaned}" is already in your list. Choose a different name.`);
      return;
    }
    const copy = names.slice();
    copy[idx] = cleaned;
    onChangeNames(copy);
    setEditingIdx(null);
    flash(`Updated racer ${idx + 1} to ${cleaned}.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/78 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Manage Racers"
      onClick={onClose}
    >
      <div
        className="flex h-[100dvh] max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-none border-0 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.88)] sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:border-[#f5d27a]/45"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spacious Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pb-4 sm:px-8 sm:py-6 safe-top">
          <div className="min-w-0">
            <div className="font-eyebrow flex items-center gap-2 text-[11px] text-[#ffe08a]">
              <Users className="h-4 w-4" />
              Up to 100 Racers Free
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-black tracking-[-0.02em] text-[#fffaf2]">
              Racer Roster
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">Add names one at a time or paste a whole group. Tap any name to edit it; use Remove beside a name to delete it. Your roster saves automatically.</p>
            <p className="mt-1.5 text-sm text-slate-300 font-mono-tabular">
              {names.length} saved · {effectiveRacers} racing on track right now
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/50 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close roster menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Compact, expandable race-size settings keep name entry visible on phones */}
        <div className="border-b border-white/10 bg-[#0d111a]/80 px-4 py-2 sm:px-8">
          <button
            type="button"
            onClick={() => setShowHeatSettings((shown) => !shown)}
            aria-expanded={showHeatSettings}
            className="flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg px-2 text-left text-sm font-bold text-[#ffe08a] hover:bg-white/5"
          >
            <span>Racers per heat · {maxParticipants} selected</span>
            <span>{showHeatSettings ? 'Hide settings −' : 'Change settings +'}</span>
          </button>
          {showHeatSettings && (
            <div className="space-y-4 px-2 pb-4 pt-2">
<div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="max-racers-number" className="text-base font-bold text-white">
                Racers per heat
              </label>
              <span className="rounded-lg border border-[#ffe08a]/35 bg-[#302719] px-3 py-1.5 text-sm font-bold text-[#ffe08a]">
                {maxParticipants} racers selected
              </span>
            </div>
            <div className="grid grid-cols-[48px_minmax(0,1fr)_48px] items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeMaxParticipants(Math.max(2, maxParticipants - 1))}
                disabled={maxParticipants <= 2}
                aria-label="Decrease racers per heat"
                className="min-h-[52px] rounded-xl border border-white/20 bg-[#202838] text-2xl font-black text-white disabled:opacity-35"
              >−</button>
              <input
                id="max-racers-number"
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                enterKeyHint="done"
                autoComplete="off"
                value={heatDraft}
                onChange={(e) => setHeatDraft(e.currentTarget.value.replace(/[^0-9]/g, '').slice(0, 3))}
                onBlur={commitHeatDraft}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    commitHeatDraft();
                    (e.currentTarget as HTMLInputElement).blur();
                  }
                }}
                aria-label="Racers per heat, enter a number from 2 to 100"
                className="min-h-[52px] w-full rounded-xl border-2 border-[#ffe08a]/70 bg-[#080c13] px-3 text-center font-mono-tabular text-2xl font-black text-[#ffe08a] outline-none focus:border-[#ffe08a]"
              />
              <button
                type="button"
                onClick={() => onChangeMaxParticipants(Math.min(100, maxParticipants + 1))}
                disabled={maxParticipants >= 100}
                aria-label="Increase racers per heat"
                className="min-h-[52px] rounded-xl border border-white/20 bg-[#202838] text-2xl font-black text-white disabled:opacity-35"
              >+</button>
            </div>
            <input
              id="max-racers-slider"
              type="range"
              min={2}
              max={100}
              value={maxParticipants}
              onChange={(e) => onChangeMaxParticipants(Number(e.currentTarget.value))}
              aria-label="Adjust racers per heat with slider"
              aria-valuetext={`${maxParticipants} racers per heat`}
              className="h-12 w-full cursor-pointer accent-[#f5cb5c]"
            />
            <div className="flex justify-between text-xs font-medium text-slate-400">
              <span>2 racers</span><span>100 racers</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">Enter a number, use + / −, or slide to set how many racers compete in each heat.</p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-200">
            <label className="flex cursor-pointer items-center gap-2.5">
              <input
                type="checkbox"
                checked={randomSampleFromPool}
                onChange={(e) => onChangeRandomSample(e.target.checked)}
                className="h-4 w-4 rounded accent-[#f5cb5c]"
              />
              <span>Fairly sample from full list when over {maxParticipants} names</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2.5">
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
            </div>
          )}
        </div>

        {/* Clean Tabs */}
        <div className="scroll-clean flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#121620] px-4 py-3 sm:px-8">
          {(
            [
              { id: 'list', label: `Names (${names.length})` },
              { id: 'paste', label: 'Paste Many' },
              { id: 'saved', label: `Saved Lists (${savedLists.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[42px] shrink-0 rounded-xl px-4 text-sm font-semibold transition-all whitespace-nowrap ${
                tab === t.id
                  ? 'btn-gold'
                  : 'border border-white/12 bg-white/5 text-slate-200 hover:border-[#ffe08a]/40 hover:bg-white/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="scroll-clean min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-8 sm:py-6">
          {statusMsg && (
            <div className="mb-5 rounded-xl border border-[#f5d27a]/45 bg-[#2a2314] px-4 py-3 text-sm font-medium text-[#ffe699]">
              {statusMsg}
            </div>
          )}

          {tab === 'list' && (
            <div className="space-y-5">
              {/* Add single name */}
              <form onSubmit={(e) => { e.preventDefault(); handleAddSingle(); }} className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="Type a racer name here"
                  aria-label="New racer name"
                  autoComplete="off"
                  enterKeyHint="done"
                  maxLength={28}
                  className="min-h-[56px] flex-1 rounded-xl border-2 border-white/25 bg-[#080c13] px-4 text-base font-semibold text-white placeholder:text-slate-400 focus:border-[#ffe08a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn-championship flex min-h-[48px] w-full shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap sm:w-auto"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Name</span>
                </button>
              </form>

              {/* Quick actions */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeNames(secureShuffle(names));
                      onReshuffleLineup();
                      flash('Shuffled lane order!');
                    }}
                    className="btn-obsidian flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold whitespace-nowrap"
                  >
                    <Shuffle className="h-3.5 w-3.5 text-[#ffe08a]" />
                    Shuffle Order
                  </button>
                  {duplicateCount > 0 && (
                    <button
                      type="button"
                      onClick={handleRemoveDuplicates}
                      className="flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/45 bg-amber-950/50 px-4 text-xs font-semibold text-amber-100 hover:bg-amber-900/60 transition-colors whitespace-nowrap"
                    >
                      Remove {duplicateCount} Duplicates
                    </button>
                  )}
                </div>

                {names.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeNames([])}
                    className="min-h-[44px] rounded-xl px-3 text-xs font-semibold text-rose-300 hover:bg-rose-950/40 hover:text-rose-200 transition-colors"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {/* Spacious Names List */}
              {names.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/18 py-12 text-center text-sm text-slate-300">
                  No racers yet — add names above or paste up to 100 names in the Paste Many tab.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl border border-[#f5d27a]/25 bg-[#211b12] px-4 py-3">
                    <span className="text-sm font-bold text-[#ffe08a]">YOUR RACER LIST</span>
                    <span className="rounded-lg bg-black/35 px-3 py-1 font-mono-tabular text-sm font-bold text-white">{names.length} / 100</span>
                  </div>
                  {names.map((name, idx) => (
                    <div
                      key={`${name}-${idx}`}
                      className="flex min-h-[68px] items-center gap-3 rounded-xl border border-white/15 bg-[#1b2230] px-3 py-3 shadow-sm"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#ffe08a]/35 bg-[#302719] font-mono-tabular text-sm font-black text-[#ffe08a]">
                        {idx + 1}
                      </span>
                      {editingIdx === idx ? (
                        <div className="min-w-0 flex-1 space-y-2">
                          <input
                            type="text"
                            autoFocus
                            value={editingVal}
                            onChange={(e) => setEditingVal(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') { e.preventDefault(); commitEdit(idx); }
                              if (e.key === 'Escape') setEditingIdx(null);
                            }}
                            maxLength={28}
                            aria-label={`Edit racer ${idx + 1}`}
                            className="min-h-[48px] w-full rounded-lg border-2 border-[#ffe08a] bg-[#080c13] px-3 text-base font-semibold text-white focus:outline-none"
                          />
                          <div className="flex gap-2">
                            <button type="button" onClick={() => commitEdit(idx)} className="min-h-[42px] rounded-lg bg-[#f5cb5c] px-4 text-sm font-black text-[#17120a]">Save name</button>
                            <button type="button" onClick={() => setEditingIdx(null)} className="min-h-[42px] rounded-lg border border-white/20 bg-white/5 px-4 text-sm font-semibold text-white">Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="min-w-0 flex-1">
                            <div className="break-words text-base font-bold leading-snug text-white">{name}</div>
                            <div className="mt-1 text-xs text-slate-400">Racer {idx + 1}</div>
                          </div>
                          <button
                            type="button"
                            onClick={() => { setEditingIdx(idx); setEditingVal(name); }}
                            className="min-h-[44px] shrink-0 rounded-lg border border-[#ffe08a]/45 bg-[#302719] px-3 text-sm font-bold text-[#ffe08a]"
                            aria-label={`Edit ${name}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => { onChangeNames(names.filter((_, i) => i !== idx)); setEditingIdx(null); }}
                            className="min-h-[44px] shrink-0 rounded-lg border border-rose-400/45 bg-rose-950/40 px-3 text-sm font-bold text-rose-200"
                            aria-label={`Delete ${name}`}
                          >
                            Delete
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-5">
              <p className="text-sm leading-relaxed text-slate-300">
                Paste up to 100 names separated by new lines, commas, semicolons, or tabs.
              </p>
              <textarea
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                rows={9}
                placeholder={'Alex\nMaya\nJordan\nSam\nRiley\nTaylor\nPiper\nNoah'}
                className="scroll-clean w-full rounded-2xl border border-white/18 bg-[#0b0f17] p-4 text-sm leading-relaxed text-white placeholder:text-slate-500 focus:border-[#ffe08a] focus:outline-none"
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => handleImportPaste(false)}
                  className="btn-championship flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap"
                >
                  <ClipboardPaste className="h-4 w-4" />
                  Append to List
                </button>
                <button
                  type="button"
                  onClick={() => handleImportPaste(true)}
                  className="btn-obsidian flex min-h-[48px] items-center gap-2 rounded-xl px-5 text-sm font-semibold whitespace-nowrap"
                >
                  Replace Current List
                </button>
              </div>
            </div>
          )}

          {tab === 'saved' && (
            <div className="space-y-6">
              <form onSubmit={handleSavePreset} className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={listTitle}
                  onChange={(e) => setListTitle(e.target.value)}
                  placeholder="Name this saved list (e.g. Homeroom 4B)..."
                  maxLength={32}
                  className="min-h-[48px] flex-1 rounded-xl border border-white/18 bg-[#0b0f17] px-4 text-sm text-white placeholder:text-slate-400 focus:border-[#ffe08a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="btn-gold flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold whitespace-nowrap"
                >
                  <Save className="h-4 w-4" />
                  Save Current List
                </button>
              </form>

              <div className="space-y-3">
                {savedLists.map((list) => (
                  <div
                    key={list.id}
                    className="flex flex-col gap-3 rounded-2xl border border-white/12 bg-[#171c28] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[#fffaf0]">
                        {list.title}
                      </h3>
                      <p className="text-xs text-slate-300 font-mono-tabular">
                        {list.names.length} racers saved
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadList(list);
                          flash(`Loaded "${list.title}".`);
                          setTab('list');
                        }}
                        className="btn-obsidian flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-bold whitespace-nowrap"
                      >
                        <Check className="h-3.5 w-3.5 text-[#ffe08a]" />
                        Load List
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteList(list.id)}
                        className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/12 bg-white/5 text-slate-400 hover:border-rose-400/50 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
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

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#0d111a]/80 px-4 pt-3 sm:px-8 sm:py-4 safe-bottom">
          <div className="text-xs sm:text-sm text-slate-300">
            Names update the race lineup immediately and save on this device.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-gold min-h-[44px] rounded-xl px-6 text-sm font-bold whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
