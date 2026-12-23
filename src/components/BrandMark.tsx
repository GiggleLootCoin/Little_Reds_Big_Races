import React from 'react';

interface BrandMarkProps {
  size?: 'compact' | 'hero' | 'crest';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'compact', className = '' }) => {
  if (size === 'hero') {
    return (
      <div className={`flex flex-col items-start gap-2 select-none ${className}`}>
        <div className="flex items-center gap-3.5 sm:gap-4">
          <div className="relative h-20 w-20 sm:h-24 sm:w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-[#ffe08a] shadow-[0_12px_34px_rgba(0,0,0,0.65),0_0_24px_rgba(245,210,122,0.28)] bg-[#141923]">
            <img
              src={`${import.meta.env.BASE_URL}images/logo-hero.jpg`}
              alt="Little Red's Big Races logo"
              className="h-full w-full object-cover"
              referrerPolicy="no-referrer"
            />
          </div>
          <div>
            <div className="font-crest text-xs sm:text-sm font-bold tracking-[0.24em] uppercase text-[#ffd97a] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              Little Red&apos;s
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl md:text-6xl font-black leading-[0.95] text-[#fff9ee] drop-shadow-[0_5px_22px_rgba(0,0,0,0.76)]"
              style={{ textWrap: 'balance' }}
            >
              Big Races
            </h1>
            <div className="mt-1 font-crest text-[10px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#ffe9b5]/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]">
              3D Holiday &amp; Party Race Arena
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (size === 'crest') {
    return (
      <div className={`relative overflow-hidden rounded-3xl border-[3px] border-[#ffe08a] shadow-[0_24px_70px_rgba(0,0,0,0.75),0_0_32px_rgba(245,210,122,0.3)] bg-[#141923] ${className}`}>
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
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-[#f5d27a]/90 bg-[#141923] shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
        <img
          src={`${import.meta.env.BASE_URL}images/icon-192.png`}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      </div>
      <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#fff8ed] whitespace-nowrap drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
        Little Red&apos;s Big Races
      </span>
    </div>
  );
};
