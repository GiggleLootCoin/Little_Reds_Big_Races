import React, { useEffect, useRef } from 'react';

interface LoadingScreenProps {
  exiting: boolean;
  progress: number;
  stageLabel: string;
  worldCount: number;
  racerCount: number;
  trackCount: number;
  engineError: string | null;
  onSkip: () => void;
  onRetry: () => void;
}

interface Ember {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  hue: 'gold' | 'amber' | 'ice';
}

interface Streak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
  width: number;
}

/**
 * Full-bleed cinematic animated loading screen (zero keyboard emojis, zero boxes).
 * Uses a lightweight GPU-friendly 2D canvas for golden embers, volumetric bokeh,
 * and diagonal racing light-streaks around a precision-machined SVG telemetry crest.
 */
export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  exiting,
  progress,
  stageLabel,
  worldCount,
  racerCount,
  trackCount,
  engineError,
  onSkip,
  onRetry,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const clampedProgress = Math.max(2, Math.min(100, Math.round(progress)));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;

    const embers: Ember[] = [];
    const streaks: Streak[] = [];

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const emberCount = width < 640 ? 34 : 62;
    const streakCount = width < 640 ? 10 : 18;

    for (let i = 0; i < emberCount; i++) {
      const pick = i % 7;
      embers.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: pick === 0 ? 3.2 + Math.random() * 4.5 : 0.9 + Math.random() * 2.1,
        vx: (Math.random() - 0.5) * 14,
        vy: -(12 + Math.random() * 28),
        alpha: 0.25 + Math.random() * 0.65,
        phase: Math.random() * Math.PI * 2,
        hue: pick === 0 ? 'amber' : pick === 6 ? 'ice' : 'gold',
      });
    }

    for (let i = 0; i < streakCount; i++) {
      streaks.push({
        x: Math.random() * width * 1.4 - width * 0.2,
        y: Math.random() * height,
        len: 90 + Math.random() * 190,
        speed: 140 + Math.random() * 260,
        alpha: 0.05 + Math.random() * 0.14,
        width: 0.8 + Math.random() * 1.3,
      });
    }

    // Pre-render soft radial glow sprites once (zero per-frame gradient allocations = locked 60fps!)
    const makeGlowSprite = (rgb: string) => {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const g = c.getContext('2d');
      if (g) {
        const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        grad.addColorStop(0, `rgba(${rgb}, 0.72)`);
        grad.addColorStop(0.45, `rgba(${rgb}, 0.22)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
      }
      return c;
    };
    const glowSprites = {
      amber: makeGlowSprite('255, 166, 74'),
      ice: makeGlowSprite('185, 228, 255'),
      gold: makeGlowSprite('255, 228, 148'),
    };

    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      elapsed += dt;

      ctx.clearRect(0, 0, width, height);

      // Subtle drifting volumetric horizon glow behind the crest
      const cx = width * 0.5;
      const cy = height * 0.36;
      const pulse = 1 + Math.sin(elapsed * 1.1) * 0.05;
      const rad = Math.max(width, height) * 0.42 * pulse;
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      glow.addColorStop(0, 'rgba(245, 198, 92, 0.22)');
      glow.addColorStop(0.32, 'rgba(186, 36, 52, 0.14)');
      glow.addColorStop(1, 'rgba(5, 7, 13, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Subtle racing speed-streaks moving diagonally
      ctx.lineCap = 'round';
      for (const s of streaks) {
        if (!prefersReduced) {
          s.x += s.speed * dt;
          s.y -= s.speed * 0.26 * dt;
          if (s.x - s.len > width + 80 || s.y + s.len < -80) {
            s.x = -s.len - Math.random() * width * 0.35;
            s.y = height * (0.2 + Math.random() * 0.95);
          }
        }
        const x2 = s.x + s.len;
        const y2 = s.y - s.len * 0.26;
        ctx.strokeStyle = `rgba(255, 224, 152, ${s.alpha})`;
        ctx.lineWidth = s.width;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Luminous rising embers & pre-baked bokeh sprites
      for (const e of embers) {
        if (!prefersReduced) {
          e.x += (e.vx + Math.sin(elapsed * 0.9 + e.phase) * 8) * dt;
          e.y += e.vy * dt;
          if (e.y < -20) {
            e.y = height + 16;
            e.x = Math.random() * width;
          }
          if (e.x < -20) e.x = width + 16;
          if (e.x > width + 20) e.x = -16;
        }
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 2.4 + e.phase);
        const a = e.alpha * twinkle;

        if (e.r > 2.8) {
          const sz = e.r * 6.4;
          ctx.globalAlpha = a * 0.85;
          ctx.drawImage(glowSprites[e.hue], e.x - sz * 0.5, e.y - sz * 0.5, sz, sz);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle =
            e.hue === 'amber'
              ? `rgba(255, 166, 74, ${a})`
              : e.hue === 'ice'
                ? `rgba(185, 228, 255, ${a})`
                : `rgba(255, 228, 148, ${a})`;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#05070d] px-5 py-6 text-center transition-[opacity,transform] duration-500 ease-out safe-top safe-bottom ${
        exiting ? 'pointer-events-none scale-[1.03] opacity-0' : 'opacity-100'
      }`}
      role="status"
      aria-label="Loading Little Red's Big Races"
    >
      {/* Atmospheric blurred hero backdrop */}
      <img
        src={`${import.meta.env.BASE_URL}images/loading-hero.jpg`}
        alt=""
        aria-hidden="true"
        className="ken-burns pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.22] saturate-110"
      />

      {/* Deep cinematic obsidian vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 38%, rgba(18, 12, 20, 0.35) 0%, rgba(5, 7, 13, 0.88) 58%, rgba(3, 5, 9, 0.99) 100%)',
        }}
      />

      {/* Subtle architectural perspective light-floor */}
      <div className="cinema-floor-grid pointer-events-none absolute inset-x-0 bottom-0 h-[36vh]" />

      {/* Live Canvas Particle, Bokeh & Speed-Streak Field */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Center Stage Composition — Unboxed, Editorial, Award-Caliber */}
      <div className="hero-entrance relative z-10 flex w-full max-w-md flex-col items-center sm:max-w-xl">
        {/* Precision-Machined Championship Emblem + Animated SVG Telemetry Rings */}
        <div className="relative flex h-48 w-48 items-center justify-center sm:h-64 sm:w-64">
          {/* Ambient radial aura */}
          <div
            className="cinema-aura pointer-events-none absolute -inset-6 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255, 214, 120, 0.28) 0%, rgba(196, 36, 56, 0.12) 45%, rgba(0, 0, 0, 0) 72%)',
            }}
          />

          {/* Outer slow-rotating chamfered SVG telemetry dial */}
          <svg
            className="cinema-ring-cw pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 260 260"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="130"
              cy="130"
              r="124"
              stroke="url(#goldRingGradA)"
              strokeWidth="1.2"
              strokeOpacity="0.55"
              strokeDasharray="6 8"
            />
            <circle
              cx="130"
              cy="130"
              r="116"
              stroke="#ffe08a"
              strokeWidth="0.9"
              strokeOpacity="0.28"
            />
            {/* Precision compass tick marks */}
            <path
              d="M130 2 L130 14 M130 246 L130 258 M2 130 L14 130 M246 130 L258 130"
              stroke="#ffe6a3"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeOpacity="0.85"
            />
            <defs>
              <linearGradient id="goldRingGradA" x1="0" y1="0" x2="260" y2="260" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#fff3c4" />
                <stop offset="50%" stopColor="#d49b38" />
                <stop offset="100%" stopColor="#ff5f7e" stopOpacity="0.6" />
              </linearGradient>
            </defs>
          </svg>

          {/* Inner counter-rotating progress arc */}
          <svg
            className="cinema-ring-ccw pointer-events-none absolute inset-2.5 h-[calc(100%-20px)] w-[calc(100%-20px)]"
            viewBox="0 0 220 220"
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="105"
              stroke="url(#goldArcGradB)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="165 495"
            />
            <circle
              cx="110"
              cy="110"
              r="105"
              stroke="url(#goldArcGradC)"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeDasharray="72 588"
              strokeDashoffset="330"
            />
            <defs>
              <linearGradient id="goldArcGradB" x1="0" y1="0" x2="220" y2="0" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ffe08a" stopOpacity="0" />
                <stop offset="50%" stopColor="#fff4d1" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="goldArcGradC" x1="0" y1="0" x2="220" y2="220" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#ff6b81" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#ffe08a" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>

          {/* Emblem lens mount */}
          <div className="loading-hero-float relative h-[76%] w-[76%] overflow-hidden rounded-full border border-[#ffe08a]/75 bg-[#090d16] shadow-[0_24px_60px_rgba(0,0,0,0.92),inset_0_0_24px_rgba(255,224,138,0.16)]">
            <img
              src={`${import.meta.env.BASE_URL}images/loading-hero.jpg`}
              alt="Little Red's Big Races"
              className="h-full w-full scale-[1.03] object-cover object-center"
            />
            {/* Optical glass sheen sweep */}
            <div className="loading-sheen-sweep pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
            <div
              className="pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: 'inset 0 2px 10px rgba(255, 250, 230, 0.35), inset 0 -8px 20px rgba(0, 0, 0, 0.55)',
              }}
            />
          </div>
        </div>

        {/* Hairline eyebrow */}
        <div className="mt-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#ffe08a]/85 sm:mt-6 sm:text-[11px]">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#ffe08a]/70 sm:w-12" />
          <span>Championship Arena</span>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#ffe08a]/70 sm:w-12" />
        </div>

        {/* Display Title */}
        <h1 className="text-gold-gradient font-display mt-2 text-3xl font-black tracking-[-0.03em] sm:text-5xl">
          Little Red&apos;s Big Races
        </h1>

        <p className="mt-1.5 text-xs font-medium tracking-[0.04em] text-[#e6dcc8]/85 sm:text-sm">
          {worldCount} Sculpted 3D Worlds · {racerCount} Racers · {trackCount} Original 432 Hz Tracks
        </p>

        {engineError ? (
          <div className="mt-6 w-full max-w-sm rounded-2xl border border-rose-400/50 bg-[#1a0d12]/90 p-5 text-center shadow-2xl">
            <p className="text-xs font-semibold leading-relaxed text-rose-100 sm:text-sm">
              {engineError}
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="btn-gold mt-4 min-h-[44px] rounded-xl px-7 text-xs font-extrabold tracking-wide"
            >
              Retry Graphics
            </button>
          </div>
        ) : (
          <div className="mt-7 w-full max-w-sm sm:mt-8 sm:max-w-md">
            {/* Status header row with live harmonic visualizer bars (zero emojis!) */}
            <div className="mb-2.5 flex items-end justify-between gap-3 px-0.5">
              <div className="flex min-w-0 items-center gap-2.5 text-left">
                <div className="flex h-3.5 items-end gap-[2px]" aria-hidden="true">
                  <span className="eq-bar eq-bar-1" />
                  <span className="eq-bar eq-bar-2" />
                  <span className="eq-bar eq-bar-3" />
                  <span className="eq-bar eq-bar-4" />
                </div>
                <span className="truncate text-xs font-medium tracking-[0.02em] text-[#f5ecd8]/90 sm:text-[13px]">
                  {stageLabel}
                </span>
              </div>
              <span className="font-mono-tabular shrink-0 text-sm font-bold tracking-tight text-[#ffe396] sm:text-base">
                {clampedProgress}%
              </span>
            </div>

            {/* Machined Liquid-Gold Telemetry Progress Rail */}
            <div className="cinema-bar-rail relative h-2.5 w-full rounded-full sm:h-3">
              {/* Subtle calibration tick grid */}
              <div className="cinema-bar-ticks pointer-events-none absolute inset-0 rounded-full" />

              {/* Illuminated molten gold progress fill */}
              <div
                className="cinema-bar-fill relative h-full rounded-full transition-[width] duration-200 ease-out"
                style={{ width: `${clampedProgress}%` }}
              >
                {/* Animated diagonal light-chevron flow */}
                <div className="cinema-bar-sheen pointer-events-none absolute inset-0 rounded-full" />

                {/* Crisp geometric SVG optical flare on the leading edge (zero emoji!) */}
                <span className="pointer-events-none absolute right-0 top-1/2 flex -translate-y-1/2 translate-x-1/2 items-center justify-center">
                  <span className="cinema-tip-glow h-5 w-5 rounded-full sm:h-6 sm:w-6" />
                  <svg
                    className="absolute h-5 w-5 text-[#fff9e2] sm:h-6 sm:w-6"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M12 1 L13.6 10.4 L23 12 L13.6 13.6 L12 23 L10.4 13.6 L1 12 L10.4 10.4 Z" />
                  </svg>
                </span>
              </div>
            </div>

            {/* Minimal action button */}
            <div className="mt-7 flex justify-center">
              <button
                type="button"
                onClick={onSkip}
                className="min-h-[44px] rounded-full border border-[#ffe08a]/35 bg-[#121622]/85 px-7 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#f5ead4] transition-colors duration-200 hover:border-[#ffe08a]/75 hover:bg-[#1a2030] hover:text-white active:scale-[0.98]"
              >
                Enter Arena
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
