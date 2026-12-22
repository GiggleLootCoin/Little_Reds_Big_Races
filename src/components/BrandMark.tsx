import React from 'react';

interface BrandMarkProps {
  size?: 'compact' | 'hero';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 'compact', className = '' }) => {
  if (size === 'hero') {
    return (
      <div className={`flex flex-col items-start gap-2 select-none ${className}`}>
        <div className="flex items-center gap-3">
          <svg
            width="52"
            height="52"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.45)]"
          >
            <circle cx="32" cy="32" r="29" fill="#9e1b24" stroke="#f5d27a" strokeWidth="3.5" />
            <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,246,224,0.35)" strokeWidth="1.5" strokeDasharray="4 4" />
            {/* Checkered pennant */}
            <path d="M22 44V18" stroke="#fff8ed" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M23 18L47 23L23 33V18Z" fill="#f5d27a" />
            <path d="M23 18L35 20.5V28L23 33V18Z" fill="#181c24" />
            <path d="M35 20.5L47 23L35 28V20.5Z" fill="#fff8ed" />
            {/* Bottom ribbon accent */}
            <path d="M18 44H46" stroke="#f5d27a" strokeWidth="3" strokeLinecap="round" />
          </svg>
          <div>
            <div className="text-sm font-semibold tracking-[0.16em] uppercase text-[#f5d27a] drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
              Little Red&apos;s
            </div>
            <h1
              className="font-display text-4xl sm:text-5xl md:text-6xl font-bold leading-[0.98] text-[#fff8ed] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
              style={{ textWrap: 'balance' }}
            >
              Big Races
            </h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2.5 select-none ${className}`}>
      <svg width="30" height="30" viewBox="0 0 64 64" fill="none" aria-hidden="true" className="shrink-0">
        <circle cx="32" cy="32" r="29" fill="#9e1b24" stroke="#f5d27a" strokeWidth="4" />
        <path d="M22 44V18" stroke="#fff8ed" strokeWidth="4" strokeLinecap="round" />
        <path d="M23 18L47 23L23 33V18Z" fill="#f5d27a" />
        <path d="M23 18L35 20.5V28L23 33V18Z" fill="#181c24" />
        <path d="M18 44H46" stroke="#f5d27a" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
      <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#fff8ed] whitespace-nowrap">
        Little Red&apos;s Big Races
      </span>
    </div>
  );
};
