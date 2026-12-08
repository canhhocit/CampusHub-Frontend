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
      ? 'w-8 h-8 rounded'
      : size === 'lg'
        ? 'w-10 h-10 rounded-md'
        : 'w-9 h-9 rounded';

  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 20 : 18;

  const surface =
    tone === 'dark'
      ? 'bg-[#111315] text-white border border-neutral-800'
      : tone === 'light'
        ? 'bg-white text-[#111315] border border-neutral-200'
        : 'bg-[#0f7a59] text-white border border-emerald-700';

  return (
    <div
      className={`${dimensions} ${surface} inline-flex items-center justify-center shrink-0 ${className}`}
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
          x="3.5"
          y="4.5"
          width="17"
          height="15"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M9.5 4.5V19.5" stroke="currentColor" strokeWidth="1.75" />
        <path
          d="M14 10.5H16.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M14 13.5H16.5"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};
