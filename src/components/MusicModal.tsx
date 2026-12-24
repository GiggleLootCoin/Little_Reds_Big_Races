import React, { useEffect, useMemo, useState } from 'react';
import { Check, Music2, Play, Square, Volume2, VolumeX, X } from 'lucide-react';
import { CHRISTMAS_TRACKS, christmasMusic, type MusicTrackInfo } from '../lib/christmasMusic';

interface MusicModalProps {
  open: boolean;
  onClose: () => void;
  muted: boolean;
  sfxMuted: boolean;
  volume: number;
  selectedTrackSlug: string;
  onToggleMute: () => void;
  onToggleSfx: () => void;
  onChangeVolume: (vol: number) => void;
  onSelectTrack: (track: MusicTrackInfo) => void;
}

const CATEGORIES: Array<'All' | MusicTrackInfo['category']> = ['All', 'Non-Holiday', 'Holiday', 'Playful', 'Cozy', 'Epic'];

export const MusicModal: React.FC<MusicModalProps> = ({
  open,
  onClose,
  muted,
  sfxMuted,
  volume,
  selectedTrackSlug,
  onToggleMute,
  onToggleSfx,
  onChangeVolume,
  onSelectTrack,
}) => {
  const [category, setCategory] = useState<'All' | MusicTrackInfo['category']>('All');
  const [previewingSlug, setPreviewingSlug] = useState<string | null>(null);

  const visibleTracks = useMemo(() => {
    if (category === 'All') return CHRISTMAS_TRACKS;
    return CHRISTMAS_TRACKS.filter((t) => t.category === category);
  }, [category]);

  useEffect(() => {
    if (!open) {
      if (christmasMusic.isPreviewing()) {
        christmasMusic.stopPreview(!muted);
      }
      setPreviewingSlug(null);
    }
  }, [open, muted]);

  if (!open) return null;

  const handleTogglePreview = (track: MusicTrackInfo) => {
    if (previewingSlug === track.slug) {
      christmasMusic.stopPreview(!muted);
      setPreviewingSlug(null);
    } else {
      christmasMusic.previewTrack(track.slug);
      setPreviewingSlug(track.slug);
    }
  };

  const handleChoose = (track: MusicTrackInfo) => {
    christmasMusic.selectTrack(track.slug, true);
    setPreviewingSlug(null);
    onSelectTrack(track);
  };

  const handleClose = () => {
    if (christmasMusic.isPreviewing()) {
      christmasMusic.stopPreview(!muted);
    }
    setPreviewingSlug(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Music & Live Preview"
      onClick={handleClose}
    >
      <div
        className="flex h-[100dvh] max-h-[100dvh] w-full max-w-3xl flex-col overflow-hidden rounded-none border-0 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.88)] sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:border-[#f5d27a]/45"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Spacious Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pb-4 sm:px-8 sm:py-6 safe-top">
          <div className="min-w-0">
            <div className="font-eyebrow text-[11px] text-[#ffe08a]">
              {CHRISTMAS_TRACKS.length} Original Orchestral Tracks
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-black tracking-[-0.02em] text-[#fffaf2]">
              Music &amp; Live Preview
            </h2>
            <p className="mt-1.5 text-sm text-slate-300">
              Preview temporarily plays a song; Choose sets it as the race soundtrack. Music On/Off controls background music, while Race Sounds controls countdown and race effects.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/8 text-slate-200 hover:border-[#ffe08a]/50 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close music menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Master Music & SFX On/Off + Volume Bar */}
        <div className="flex flex-col gap-3 border-b border-white/10 bg-[#0d111a]/88 px-6 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onToggleMute}
              className={`flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2.5 rounded-xl border px-4 text-sm font-bold transition-all whitespace-nowrap ${
                muted
                  ? 'border-white/25 bg-white/10 text-slate-100 hover:bg-white/16'
                  : 'border-[#ffe08a]/80 bg-gradient-to-b from-[#00994d] to-[#006633] text-white shadow-[0_6px_18px_rgba(0,179,77,0.42)]'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-[#a8ffca]" />}
              <span>{muted ? 'Music: Off' : 'Music: On'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              className={`flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2.5 rounded-xl border px-4 text-sm font-bold transition-all whitespace-nowrap ${
                sfxMuted
                  ? 'border-white/25 bg-white/10 text-slate-100 hover:bg-white/16'
                  : 'border-[#00d4ff]/80 bg-gradient-to-b from-[#0077cc] to-[#004f99] text-white shadow-[0_6px_18px_rgba(0,136,255,0.42)]'
              }`}
            >
              {sfxMuted ? <VolumeX className="h-4 w-4 text-rose-300" /> : <Volume2 className="h-4 w-4 text-[#b3f0ff]" />}
              <span>{sfxMuted ? 'Race Sounds: Off' : 'Race Sounds: On'}</span>
            </button>

            <div className="flex flex-1 min-w-[200px] items-center gap-3 sm:ml-auto sm:max-w-[260px]">
              <label htmlFor="music-volume-slider" className="text-xs font-semibold uppercase tracking-wider text-slate-200 whitespace-nowrap">
                Volume
              </label>
              <input
                id="music-volume-slider"
                type="range"
                min={5}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
                className="h-2.5 w-full cursor-pointer accent-[#ffd23f]"
              />
              <span className="font-mono-tabular w-11 text-right text-sm font-bold text-[#ffe08a]">
                {Math.round(volume * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="scroll-clean flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#121620] px-6 py-3 sm:px-8">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[44px] shrink-0 rounded-xl px-4 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                category === cat
                  ? 'btn-gold'
                  : 'border border-white/14 bg-white/6 text-slate-200 hover:border-[#ffe08a]/40 hover:bg-white/12'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Scrollable Song List */}
        <div className="scroll-clean min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:space-y-3.5 sm:px-8 sm:py-5">
          {visibleTracks.map((track) => {
            const isSelected = track.slug === selectedTrackSlug;
            const isPreviewing = previewingSlug === track.slug;

            return (
              <div
                key={track.slug}
                className={`flex flex-col gap-4 rounded-2xl border p-4 sm:p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                  isPreviewing
                    ? 'border-emerald-300/70 bg-[#172824]'
                    : isSelected
                    ? 'border-[#ffe08a]/80 bg-[#202332]'
                    : 'border-white/12 bg-[#161b26] hover:border-white/25'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Music2 className={`h-4 w-4 shrink-0 ${isPreviewing ? 'text-[#7ef2a9]' : isSelected ? 'text-[#ffe08a]' : 'text-slate-400'}`} />
                    <h3 className="font-display text-lg font-bold text-[#fffaf0]">
                      {track.title}
                    </h3>
                    {isSelected && (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#ffe08a]">
                        Selected
                      </span>
                    )}
                    {isPreviewing && (
                      <span className="text-xs font-bold uppercase tracking-wider text-[#7ef2a9]">
                        Playing Now
                      </span>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {track.description}
                  </p>
                  <div className="text-xs font-medium text-slate-400 font-mono-tabular">
                    {track.category} · {track.feel} · {track.tempo} BPM
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePreview(track)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors whitespace-nowrap ${
                      isPreviewing
                        ? 'border-emerald-300/80 bg-emerald-700/60 text-white hover:bg-emerald-700/80'
                        : 'border-[#ffe08a]/40 bg-white/10 text-[#fffaf0] hover:border-[#ffe08a] hover:bg-white/18'
                    }`}
                  >
                    {isPreviewing ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        <span>Stop</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4 fill-current text-[#ffe08a]" />
                        <span>Preview</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleChoose(track)}
                    className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold whitespace-nowrap ${
                      isSelected ? 'btn-gold' : 'btn-championship'
                    }`}
                  >
                    {isSelected && <Check className="h-4 w-4" />}
                    <span>{isSelected ? 'Chosen' : 'Choose'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#0d111a]/85 px-4 pt-3 sm:px-8 sm:py-4 safe-bottom">
          <span className="text-xs sm:text-sm text-slate-300">
            Showing {visibleTracks.length} of {CHRISTMAS_TRACKS.length} songs
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="btn-obsidian min-h-[44px] rounded-xl px-6 text-sm font-bold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
