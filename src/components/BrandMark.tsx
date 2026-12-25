import React from 'react';

interface BrandMarkProps {
  size?: 'compact' | 'hero' | 'crest';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'compact', className = '' }) => {
  if (size === 'hero') {
    return (
      <div className={`flex flex-col items-start gap-2 select-none ${className}`}>
        <div className="flex items-center gap-3 sm:gap-5">
          <div className="relative h-16 w-16 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#ffe08a] shadow-[0_16px_40px_rgba(0,0,0,0.78),0_0_24px_rgba(245,210,122,0.24)] bg-[#101520]">
            <img
              src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
              alt="Little Red's Big Races emblem"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="min-w-0">
            <div className="font-eyebrow text-[11px] sm:text-xs text-[#ffe08a] text-hud-crisp">
              Little Red&apos;s
            </div>
            <h1
              className="font-display text-gold-gradient text-[2.15rem] sm:text-5xl md:text-[4rem] font-black leading-[0.94] tracking-[-0.03em]"
              style={{ textWrap: 'balance' }}
            >
              Big Races
            </h1>
            <div className="mt-1 sm:mt-1.5 text-[11.5px] sm:text-[13.5px] font-bold tracking-[0.04em] text-[#fff6df] text-hud-crisp">
              3D Holiday &amp; Party Race Arena
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (size === 'crest') {
    return (
      <div className={`relative overflow-hidden rounded-3xl border-[2.5px] border-[#ffe08a] shadow-[0_24px_70px_rgba(0,0,0,0.78),0_0_32px_rgba(245,210,122,0.28)] bg-[#101520] ${className}`}>
        <img
          src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
          alt="Little Red's Big Races"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  return (
    <div className={`flex min-w-0 max-w-full items-center gap-2 sm:gap-2.5 select-none ${className}`}>
      <div className="h-8 w-8 sm:h-9 sm:w-9 shrink-0 overflow-hidden rounded-lg border border-[#ffe08a]/85 bg-[#101520] shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
        <img
          src={`${import.meta.env.BASE_URL}images/icon-192.png`}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
      <span className="min-w-0 truncate font-display text-sm sm:text-lg font-extrabold tracking-[-0.015em] text-[#fff9ef] drop-shadow-[0_1px_4px_rgba(0,0,0,0.7)]">
        Little Red&apos;s Big Races
      </span>
    </div>
  );
};
