import React, { useMemo, useState } from 'react';
import {
  Check,
  Edit3,
  FolderOpen,
  Plus,
  Save,
  Shuffle,
  Trash2,
  Upload,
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
  onChangeMaxParticipants: (next: number) => void;
  randomSampleFromPool: boolean;
  onChangeRandomSample: (next: boolean) => void;
  avoidDuplicates: boolean;
  onChangeAvoidDuplicates: (next: boolean) => void;
  savedLists: SavedNameList[];
  onSaveList: (title: string, names: string[]) => void;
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
  const [tab, setTab] = useState<'roster' | 'paste' | 'lists'>('roster');
  const [singleName, setSingleName] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [newListTitle, setNewListTitle] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const duplicateCount = useMemo(() => {
    const seen = new Set<string>();
    let dupes = 0;
    for (const n of names) {
      const k = n.toLowerCase();
      if (seen.has(k)) dupes++;
      else seen.add(k);
    }
    return dupes;
  }, [names]);

  if (!open) return null;

  const flash = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback((prev) => (prev === msg ? null : prev)), 2400);
  };

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = singleName.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (!cleaned) return;
    if (avoidDuplicates && names.some((n) => n.toLowerCase() === cleaned.toLowerCase())) {
      flash(`"${cleaned}" is already on the list.`);
      return;
    }
    onChangeNames([...names, cleaned]);
    setSingleName('');
  };

  const handlePasteImport = (replaceAll: boolean) => {
    const parsed = parseNamesInput(pasteText, avoidDuplicates);
    if (parsed.length === 0) {
      flash('Paste at least one name first.');
      return;
    }
    if (replaceAll) {
      onChangeNames(parsed);
      flash(`Loaded ${parsed.length} names.`);
    } else {
      const combined = avoidDuplicates ? dedupeNames([...names, ...parsed]) : [...names, ...parsed];
      const added = combined.length - names.length;
      onChangeNames(combined);
      flash(`Added ${added} new ${added === 1 ? 'name' : 'names'}.`);
    }
    setPasteText('');
    setTab('roster');
  };

  const handleSaveCurrent = (e: React.FormEvent) => {
    e.preventDefault();
    if (names.length < 2) {
      flash('Add at least 2 names before saving a list.');
      return;
    }
    const title = newListTitle.trim() || `Race List (${names.length})`;
    onSaveList(title, names);
    setNewListTitle('');
    flash(`Saved "${title}".`);
  };

  const commitEdit = () => {
    if (editingIndex === null) return;
    const clean = editingValue.replace(/\s+/g, ' ').trim().slice(0, 28);
    if (clean) {
      const next = names.slice();
      next[editingIndex] = clean;
      onChangeNames(next);
    }
    setEditingIndex(null);
    setEditingValue('');
  };

  const activeRaceCount = Math.min(names.length, maxParticipants);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/68 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Manage racers"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl border border-white/15 bg-[#161b24] text-[#f8f5ef] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#fff8ed]">Racers &amp; Saved Lists</h2>
            <p className="mt-0.5 text-xs text-slate-300 font-mono-tabular">
              {names.length} saved · {activeRaceCount} racing (up to 30 free)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-slate-200 hover:bg-white/12 transition-colors"
            aria-label="Close racers dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Participant settings bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#11151d] px-5 py-3">
          <label className="flex items-center gap-3 text-sm text-slate-200">
            <span className="whitespace-nowrap">Max racers</span>
            <input
              type="range"
              min={2}
              max={30}
              value={maxParticipants}
              onChange={(e) => onChangeMaxParticipants(Number(e.target.value))}
              className="h-2 w-28 sm:w-36 accent-[#c82d38] cursor-pointer"
            />
            <span className="font-mono-tabular font-bold text-[#f5d27a] w-6 text-right">{maxParticipants}</span>
          </label>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[32px]">
              <input
                type="checkbox"
                checked={randomSampleFromPool}
                onChange={(e) => onChangeRandomSample(e.target.checked)}
                className="h-4 w-4 accent-[#c82d38]"
              />
              <span>Random pick if &gt; {maxParticipants}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer select-none min-h-[32px]">
              <input
                type="checkbox"
                checked={avoidDuplicates}
                onChange={(e) => onChangeAvoidDuplicates(e.target.checked)}
                className="h-4 w-4 accent-[#c82d38]"
              />
              <span>Avoid duplicates</span>
            </label>
          </div>
        </div>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1 border-b border-white/10 px-5 py-2 bg-[#161b24]">
          <button
            type="button"
            onClick={() => setTab('roster')}
            className={`min-h-[40px] rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'roster' ? 'bg-[#9e1b24] text-white' : 'text-slate-300 hover:bg-white/8'
            }`}
          >
            Names ({names.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('paste')}
            className={`min-h-[40px] rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'paste' ? 'bg-[#9e1b24] text-white' : 'text-slate-300 hover:bg-white/8'
            }`}
          >
            Paste Many
          </button>
          <button
            type="button"
            onClick={() => setTab('lists')}
            className={`min-h-[40px] rounded-lg px-3.5 text-sm font-medium transition-colors whitespace-nowrap ${
              tab === 'lists' ? 'bg-[#9e1b24] text-white' : 'text-slate-300 hover:bg-white/8'
            }`}
          >
            Saved Lists ({savedLists.length})
          </button>
        </div>

        {feedback && (
          <div className="bg-[#1e3529] border-b border-[#2e6b4a] px-5 py-2 text-xs text-[#c7f2d9]">
            {feedback}
          </div>
        )}

        {/* Content body */}
        <div className="scroll-clean flex-1 overflow-y-auto px-5 py-4">
          {tab === 'roster' && (
            <div className="space-y-4">
              <form onSubmit={handleAddSingle} className="flex gap-2">
                <input
                  type="text"
                  value={singleName}
                  onChange={(e) => setSingleName(e.target.value)}
                  placeholder="Enter a racer name..."
                  maxLength={28}
                  className="min-h-[44px] flex-1 rounded-lg border border-white/15 bg-[#0f131a] px-3.5 text-sm text-white placeholder-slate-400 focus:border-[#f5d27a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-[#9e1b24] px-4 text-sm font-semibold text-white hover:bg-[#b5232d] transition-colors whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Add
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onChangeNames(secureShuffle(names));
                    onReshuffleLineup();
                    flash('Lanes shuffled randomly.');
                  }}
                  className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 text-xs font-medium text-slate-100 hover:bg-white/12 transition-colors whitespace-nowrap"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Shuffle Order
                </button>
                {duplicateCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const next = dedupeNames(names);
                      onChangeNames(next);
                      flash(`Removed ${duplicateCount} duplicate${duplicateCount === 1 ? '' : 's'}.`);
                    }}
                    className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/15 px-3 text-xs font-medium text-amber-200 hover:bg-amber-500/25 transition-colors whitespace-nowrap"
                  >
                    Remove Duplicates ({duplicateCount})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onChangeNames([]);
                    flash('List cleared.');
                  }}
                  className="ml-auto flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/5 px-3 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              </div>

              {names.length === 0 ? (
                <div className="rounded-xl border border-dashed border-white/15 py-10 text-center text-sm text-slate-400">
                  No racers yet. Add names above, paste a list, or load a saved list.
                </div>
              ) : (
                <ul className="divide-y divide-white/8 rounded-xl border border-white/10 bg-[#11151d]">
                  {names.map((name, idx) => (
                    <li key={`${idx}-${name}`} className="flex items-center gap-3 px-3.5 py-2">
                      <span className="w-7 text-right font-mono-tabular text-xs text-slate-400">
                        {idx + 1}.
                      </span>
                      {editingIndex === idx ? (
                        <input
                          type="text"
                          value={editingValue}
                          autoFocus
                          maxLength={28}
                          onChange={(e) => setEditingValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEdit();
                            if (e.key === 'Escape') setEditingIndex(null);
                          }}
                          className="min-h-[38px] flex-1 rounded-md border border-[#f5d27a] bg-[#0b0e14] px-2.5 text-sm text-white focus:outline-none"
                        />
                      ) : (
                        <span className="flex-1 truncate text-sm font-medium text-[#f8f5ef]">
                          {name}
                        </span>
                      )}

                      {editingIndex === idx ? (
                        <button
                          type="button"
                          onClick={commitEdit}
                          className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-600/80 text-white hover:bg-emerald-600"
                          aria-label="Save name edit"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingIndex(idx);
                            setEditingValue(name);
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-md text-slate-300 hover:bg-white/10 hover:text-white"
                          aria-label={`Edit ${name}`}
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onChangeNames(names.filter((_, i) => i !== idx))}
                        className="flex h-9 w-9 items-center justify-center rounded-md text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
                        aria-label={`Remove ${name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === 'paste' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-300">
                Paste names separated by new lines, commas, or tabs. Works directly from notes, chat lists, or spreadsheets.
              </p>
              <textarea
                rows={8}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder={'Maya\nLeo\nClara\nNoah\nZoe'}
                className="w-full rounded-xl border border-white/15 bg-[#0f131a] p-3.5 text-sm text-white placeholder-slate-500 focus:border-[#f5d27a] focus:outline-none"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handlePasteImport(false)}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#9e1b24] px-4 text-sm font-semibold text-white hover:bg-[#b5232d] transition-colors"
                >
                  <Upload className="h-4 w-4" />
                  Add to Current List
                </button>
                <button
                  type="button"
                  onClick={() => handlePasteImport(true)}
                  className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/15 bg-white/8 px-4 text-sm font-medium text-white hover:bg-white/15 transition-colors"
                >
                  Replace Current List
                </button>
              </div>
            </div>
          )}

          {tab === 'lists' && (
            <div className="space-y-5">
              <form onSubmit={handleSaveCurrent} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="Name this list (e.g. Friday Stream)"
                  maxLength={36}
                  className="min-h-[44px] flex-1 rounded-lg border border-white/15 bg-[#0f131a] px-3.5 text-sm text-white placeholder-slate-400 focus:border-[#f5d27a] focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#9e1b24] px-4 text-sm font-semibold text-white hover:bg-[#b5232d] transition-colors whitespace-nowrap"
                >
                  <Save className="h-4 w-4" />
                  Save Current ({names.length})
                </button>
              </form>

              <div className="space-y-2.5">
                {savedLists.map((list) => (
                  <div
                    key={list.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#11151d] px-4 py-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[#fff8ed]">{list.title}</div>
                      <div className="text-xs text-slate-400 font-mono-tabular">
                        {list.names.length} names
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onLoadList(list);
                          flash(`Loaded "${list.title}".`);
                          setTab('roster');
                        }}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 bg-white/8 px-3 text-xs font-medium text-white hover:bg-white/15 transition-colors"
                      >
                        <FolderOpen className="h-3.5 w-3.5" />
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteList(list.id);
                          flash(`Deleted "${list.title}".`);
                        }}
                        className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/20 hover:text-rose-200"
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
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#11151d] px-5 py-3.5">
          <div className="text-xs text-slate-400">
            Stored locally on this device. No account needed.
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-lg bg-[#f5d27a] px-5 text-sm font-bold text-[#14171f] hover:bg-[#ffe094] transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
