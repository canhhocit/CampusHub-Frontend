import { type ChangeEvent } from 'react';

interface CurrencyInputProps {
  value: number | null | undefined;
  onChange: (value: number) => void;
  placeholder?: string;
  suffix?: string;
  disabled?: boolean;
  ariaLabel?: string;
}

const formatDigits = (num: number | null | undefined): string => {
  if (!num || num <= 0 || Number.isNaN(num)) return '';
  return Math.trunc(num).toLocaleString('vi-VN');
};

export const CurrencyInput = ({
  value,
  onChange,
  placeholder = 'Ví dụ: 50.000',
  suffix = 'VNĐ',
  disabled = false,
  ariaLabel,
}: CurrencyInputProps) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const rawDigits = e.target.value.replace(/\D/g, '').replace(/^0+/, '');
    if (!rawDigits) {
      onChange(0);
      return;
    }
    const parsed = Number(rawDigits);
    if (Number.isSafeInteger(parsed)) {
      onChange(parsed);
    }
  };

  return (
    <div className="relative flex items-center">
      <span className="absolute left-3.5 text-[#7A6A55] font-semibold text-sm pointer-events-none select-none">
        ₫
      </span>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={ariaLabel}
        disabled={disabled}
        value={formatDigits(value)}
        onChange={handleChange}
        placeholder={placeholder}
        className="w-full pl-9 pr-16 h-12 border border-[#DDDDDD] hover:border-[#C1C1C1] rounded-lg text-sm font-semibold tabular-nums text-[#222222] placeholder:font-normal placeholder:text-[#929292] bg-white focus:border-[#222222] focus:outline-none disabled:opacity-50 transition"
      />
      <span className="absolute right-3.5 font-mono text-[11px] font-medium text-[#7A6A55] pointer-events-none select-none">
        {suffix}
      </span>
    </div>
  );
};
