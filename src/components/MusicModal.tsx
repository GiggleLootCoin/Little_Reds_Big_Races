import React, { useEffect, useMemo, useState } from 'react';
import { Check, Music2, Play, ShieldCheck, Shuffle, Square, Volume2, VolumeX, X } from 'lucide-react';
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
  onSilenceAll: () => void;
  onChangeVolume: (vol: number) => void;
  onSelectTrack: (track: MusicTrackInfo) => void;
}

const CATEGORIES: Array<'All' | 'Holiday' | 'All-Season'> = ['All', 'Holiday', 'All-Season'];

export const MusicModal: React.FC<MusicModalProps> = ({
  open,
  onClose,
  muted,
  sfxMuted,
  volume,
  selectedTrackSlug,
  onToggleMute,
  onToggleSfx,
  onSilenceAll,
  onChangeVolume,
  onSelectTrack,
}) => {
  const [category, setCategory] = useState<'All' | 'Holiday' | 'All-Season'>('All');
  const [previewingSlug, setPreviewingSlug] = useState<string | null>(null);
  const [shuffleOn, setShuffleOn] = useState<boolean>(() => christmasMusic.isShuffleEnabled());

  const handleToggleShuffle = () => {
    const next = !shuffleOn;
    setShuffleOn(next);
    christmasMusic.setShuffleEnabled(next);
  };

  const holidayCount = useMemo(() => CHRISTMAS_TRACKS.filter((t) => t.isHoliday).length, []);
  const allSeasonCount = CHRISTMAS_TRACKS.length - holidayCount;

  const visibleTracks = useMemo(() => {
    if (category === 'Holiday') return CHRISTMAS_TRACKS.filter((t) => t.isHoliday);
    if (category === 'All-Season') return CHRISTMAS_TRACKS.filter((t) => !t.isHoliday);
    return CHRISTMAS_TRACKS;
  }, [category]);

  useEffect(() => {
    if (!open) {
      if (christmasMusic.isPreviewing()) {
        christmasMusic.stopPreview(!muted);
      }
      setPreviewingSlug(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (christmasMusic.isPreviewing()) {
          christmasMusic.stopPreview(!muted);
        }
        setPreviewingSlug(null);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, muted, onClose]);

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 p-0 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Soundtrack & Audio"
      onClick={handleClose}
    >
      <div
        className="modal-glide flex h-full max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-none border-0 bg-[#0e131d] text-[#faf6ee] shadow-[0_32px_90px_rgba(0,0,0,0.88)] sm:h-auto sm:max-h-[90dvh] sm:rounded-2xl sm:border sm:border-[#f5d27a]/45"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#f5d27a]/22 bg-gradient-to-r from-[#231218] via-[#171b27] to-[#0e131d] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4 safe-x sm:px-8 sm:py-6">
          <div className="min-w-0">
            <div className="font-eyebrow text-[11px] text-[#ffe08a]">
              {holidayCount} Holiday · {allSeasonCount} All-Season · Original Synth
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-black tracking-[-0.02em] text-[#fffaf2]">
              Soundtrack &amp; Sound Effects
            </h2>
            <p className="mt-1.5 text-sm text-slate-200">
              100% original real-time Web Audio synth compositions with Auto-DJ shuffle — zero third-party or commercial recordings.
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

        <div className="flex flex-col gap-3 border-b border-white/10 bg-[#0d111a]/88 px-4 py-3.5 safe-x sm:px-8 sm:py-4">
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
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

            <button
              type="button"
              onClick={handleToggleShuffle}
              className={`flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2.5 rounded-xl border px-4 text-sm font-bold transition-all whitespace-nowrap ${
                shuffleOn
                  ? 'border-[#ffe08a]/80 bg-gradient-to-b from-[#7a4b00] to-[#4f2e00] text-white shadow-[0_6px_18px_rgba(255,190,60,0.28)]'
                  : 'border-white/25 bg-white/10 text-slate-100 hover:bg-white/16'
              }`}
              title="Automatically plays unplayed songs in the same category without repeating"
            >
              <Shuffle className={`h-4 w-4 ${shuffleOn ? 'text-[#ffe08a]' : 'text-slate-300'}`} />
              <span>{shuffleOn ? 'Auto-DJ: On' : 'Auto-DJ: Off'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPreviewingSlug(null);
                onSilenceAll();
              }}
              className={`flex min-h-[46px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-all whitespace-nowrap ${
                muted && sfxMuted
                  ? 'border-emerald-300/75 bg-emerald-800/70 text-emerald-100'
                  : 'border-rose-300/50 bg-rose-950/65 text-rose-100 hover:bg-rose-900/75'
              }`}
              title="Mute both music and race sound effects for silent capture or adding your own YouTube track"
            >
              <VolumeX className="h-4 w-4" />
              <span>{muted && sfxMuted ? 'All Audio Off' : 'Mute All'}</span>
            </button>

            <div className="flex w-full min-w-0 items-center gap-3 sm:ml-auto sm:w-auto sm:min-w-[200px] sm:flex-1 sm:max-w-[260px]">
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

          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-[#0c1a18] px-3.5 py-2.5 text-xs leading-relaxed text-slate-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
            <div>
              <span className="font-bold text-emerald-200">YouTube Audio Rights Notice:</span>{' '}
              All 24 unverified MP3s (including the old <em>Silent Night</em> recording) were removed and logged in{' '}
              <span className="font-mono-tabular text-[#ffe08a]">AUDIO_RIGHTS_REGISTER.md</span>.
              Music here is original synthesis and SFX use original synthesis or verified CC0 1.0 files.
              Public-domain songs do not make third-party recordings safe — handle any existing YouTube claim by muting or replacing audio in YouTube Studio.
            </div>
          </div>
        </div>

        <div className="scroll-clean-x flex items-center gap-2 overflow-x-auto border-b border-white/10 bg-[#121620] px-4 py-2.5 safe-x sm:px-8 sm:py-3">
          {CATEGORIES.map((cat) => {
            const count = cat === 'All' ? CHRISTMAS_TRACKS.length : cat === 'Holiday' ? holidayCount : allSeasonCount;
            return (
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
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="scroll-clean min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-y-contain touch-pan-y px-4 py-4 sm:space-y-3.5 sm:px-8 sm:py-5">
          {visibleTracks.map((track) => {
            const isSelected = track.slug === selectedTrackSlug;
            const isPreviewing = previewingSlug === track.slug;

            return (
              <div
                key={track.slug}
                className={`flex flex-col gap-3.5 rounded-2xl border p-4 sm:p-5 transition-colors sm:flex-row sm:items-center sm:justify-between ${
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
                  <div className="text-xs font-medium text-slate-300 font-mono-tabular">
                    {track.sourceTag} · {track.durationLabel} · {track.feel}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleTogglePreview(track)}
                    className={`flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold transition-colors whitespace-nowrap ${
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
                    className={`flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold whitespace-nowrap ${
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

        <div className="flex items-center justify-between gap-4 border-t border-white/10 bg-[#0d111a]/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] safe-x sm:px-8 sm:py-4">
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
