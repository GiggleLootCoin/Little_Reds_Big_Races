import React from 'react';

interface BrandMarkProps {
  size?: 'compact' | 'hero' | 'crest';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'compact', className = '' }) => {
  if (size === 'hero') {
    return (
      <div className={`flex flex-col items-start gap-3 select-none ${className}`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-5">
          <div className="relative w-40 sm:w-52 md:w-60 aspect-square shrink-0 overflow-hidden rounded-2xl border-2 border-[#ffe08a] shadow-[0_20px_50px_rgba(0,0,0,0.85),0_0_30px_rgba(245,210,122,0.3)] bg-[#0e131d]">
            <img
              src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
              alt="Little Red's Big Races"
              className="h-full w-full object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/10" />
          </div>
          <div className="min-w-0">
            <div className="font-eyebrow text-xs sm:text-sm text-[#ffe08a] text-hud-crisp">
              Official Championship
            </div>
            <h1
              className="font-display text-gold-gradient text-3xl sm:text-5xl md:text-6xl font-black leading-[0.94] tracking-[-0.03em]"
              style={{ textWrap: 'balance' }}
            >
              Little Red&apos;s Big Races
            </h1>
            <div className="mt-1.5 text-xs sm:text-sm font-bold tracking-[0.04em] text-[#fff6df] text-hud-crisp">
              3D High-Speed Championship Race Arena
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (size === 'crest') {
    return (
      <div className={`relative overflow-hidden rounded-3xl border-[2.5px] border-[#ffe08a] shadow-[0_24px_70px_rgba(0,0,0,0.78),0_0_32px_rgba(245,210,122,0.28)] bg-[#0e131d] ${className}`}>
        <img
          src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
          alt="Little Red's Big Races"
          className="h-full w-full object-contain"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div className={`flex min-w-0 max-w-full items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <div className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 overflow-hidden rounded-xl border border-[#ffe08a]/85 bg-[#0e131d] shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
        <img
          src={`${import.meta.env.BASE_URL}images/icon-192.png`}
          alt="Little Red's Big Races"
          className="h-full w-full object-contain"
          referrerPolicy="no-referrer"
        />
      </div>
      <span className="min-w-0 truncate font-display text-sm sm:text-lg font-extrabold tracking-[-0.015em] text-[#fff9ef] drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
        Little Red&apos;s Big Races
      </span>
    </div>
  );
};
