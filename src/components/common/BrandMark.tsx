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
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-11 h-11 rounded-xl'
        : 'w-9 h-9 rounded-[10px]';

  const iconSize = size === 'sm' ? 20 : size === 'lg' ? 26 : 22;

  const surface =
    tone === 'dark'
      ? 'bg-[#FAF5EB] border border-[#DFD3BE]'
      : tone === 'light'
        ? 'bg-[#2C241B] border border-white/15'
        : 'bg-[#0F6B52] border border-[#0A5440]';

  const cColor = tone === 'dark' ? '#2C241B' : '#FAF5EB';
  const hDoorColor = tone === 'dark' ? '#0F6B52' : '#6EE7B7';

  return (
    <div
      className={`${dimensions} ${surface} inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Architectural outer "C" */}
        <path
          d="M7 5.5H20V8.5H10.2V23.5H20V26.5H7V5.5Z"
          fill={cColor}
        />
        {/* Interlocking "H" + open Smart Locker door with negative-space latch */}
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M12.6 10.2H15.4V14.7H18.2V10.2L25 12.5V23.6L18.2 21.3V17.3H15.4V21.3H12.6V10.2ZM21.8 15.6H23V18.5H21.8V15.6Z"
          fill={hDoorColor}
        />
      </svg>
    </div>
  );
};
