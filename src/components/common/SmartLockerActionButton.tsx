import React, { useState } from 'react';
import { Lock, Package, Loader2, ShoppingBag, Calendar } from 'lucide-react';

interface SmartLockerActionButtonProps {
  type?: 'button' | 'submit';
  onClick?: () => void | Promise<void>;
  isLoading?: boolean;
  disabled?: boolean;
  mode?: 'PURCHASE' | 'RENTAL';
  label?: string;
  className?: string;
  variant?: 'emerald' | 'dark';
  haptic?: boolean;
  showAnimationBeforeAction?: boolean;
}

export const SmartLockerActionButton: React.FC<SmartLockerActionButtonProps> = ({
  type = 'button',
  onClick,
  isLoading = false,
  disabled = false,
  mode = 'PURCHASE',
  label,
  className = '',
  variant = 'emerald',
  haptic = true,
  showAnimationBeforeAction = true,
}) => {
  const [animStage, setAnimStage] = useState<'idle' | 'locking' | 'locked'>('idle');

  const triggerHaptic = () => {
    if (haptic && typeof window !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([15, 35, 20]);
      } catch {
        // Safe fallback if permission or platform does not support vibration
      }
    }
  };

  const handleClick = async () => {
    if (disabled || isLoading || animStage !== 'idle') return;

    if (showAnimationBeforeAction) {
      triggerHaptic();
      setAnimStage('locking');

      setTimeout(() => {
        setAnimStage('locked');
        triggerHaptic();

        setTimeout(() => {
          setAnimStage('idle');
          if (onClick) {
            onClick();
          }
        }, 350);
      }, 550);
    } else {
      triggerHaptic();
      if (onClick) {
        onClick();
      }
    }
  };

  const defaultLabel =
    label ||
    (mode === 'PURCHASE'
      ? 'Đặt mua qua Tủ Locker Thông Minh'
      : 'Chọn thời hạn & Thuê qua Locker');

  const bgStyles =
    variant === 'dark'
      ? 'bg-[#111111] hover:bg-[#2A2A2A] text-white border border-[#111111]'
      : 'bg-[#0F6B52] hover:bg-[#0A5440] text-white border border-[#0A5440]';

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={disabled || isLoading || animStage !== 'idle'}
      aria-busy={isLoading || animStage !== 'idle'}
      className={`relative overflow-hidden font-semibold rounded-none transition-colors duration-150 min-h-[44px] flex items-center justify-center gap-2 select-none disabled:opacity-50 disabled:cursor-not-allowed ${bgStyles} ${
        animStage === 'locking' ? 'animate-locker-morph' : ''
      } ${className}`}
    >
      {isLoading && (
        <div className="flex items-center gap-2">
          <Loader2 size={18} className="animate-spin" />
          <span>Đang xử lý qua Smart Locker...</span>
        </div>
      )}

      {!isLoading && animStage === 'locking' && (
        <div className="flex items-center gap-2 py-0.5">
          <div className="relative w-7 h-7 rounded-none bg-white/15 border border-white/40 flex items-center justify-center">
            <Package size={15} className="text-white animate-locker-parcel" />
          </div>
          <span className="text-xs font-mono font-bold tracking-tight">Đang kẹp khóa ngăn tủ...</span>
        </div>
      )}

      {!isLoading && animStage === 'locked' && (
        <div className="flex items-center gap-2 py-0.5">
          <div className="w-7 h-7 rounded-none bg-white text-[#111111] flex items-center justify-center">
            <Lock size={15} className="animate-locker-lock stroke-[2.5]" />
          </div>
          <span className="text-xs font-mono font-bold tracking-tight">Đã khóa ngăn & Ký quỹ!</span>
        </div>
      )}

      {!isLoading && animStage === 'idle' && (
        <div className="flex items-center gap-2">
          {mode === 'PURCHASE' ? (
            <ShoppingBag size={17} className="shrink-0" />
          ) : (
            <Calendar size={17} className="shrink-0" />
          )}
          <span>{defaultLabel}</span>
        </div>
      )}
    </button>
  );
};
