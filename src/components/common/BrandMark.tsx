import React from 'react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  tone?: 'emerald' | 'dark' | 'light';
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  size = 'md',
  tone = 'dark',
  className = '',
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-8 h-8 rounded-[9px]'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-9 h-9 rounded-[10px]';

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;

  const surface =
    tone === 'dark'
      ? 'bg-[#0B0D10] text-white ring-1 ring-white/15 shadow-xs'
      : tone === 'light'
        ? 'bg-white text-[#0B0D10] ring-1 ring-[#E5E1D8]'
        : 'bg-[#0f7a59] text-white shadow-xs ring-1 ring-emerald-400/30';

  const ledColor = tone === 'light' ? '#0f7a59' : '#D8FF4E';

  return (
    <div
      className={`${dimensions} ${surface} relative inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="3"
          y="4"
          width="18"
          height="16"
          rx="2.5"
          stroke="currentColor"
          strokeWidth="1.9"
        />
        <path d="M10 4V20" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M14 10H17.2"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <path
          d="M14 14H17.2"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <circle cx="6.5" cy="8.5" r="1.35" fill={ledColor} />
      </svg>
    </div>
  );
};
